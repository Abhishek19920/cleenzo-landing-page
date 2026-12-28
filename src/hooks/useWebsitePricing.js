import { useEffect, useState } from "react";
import { getPublicApiBase } from "../api/apiBase";

import { GHAZIABAD_PRICING } from "../data/ghaziabadPricing";
import { SERVICE_PAGES } from "../data/servicePages";

const HOME_RATES = {
  "carpet-cleaning": { rates: SERVICE_PAGES["/carpet-cleaning"].rates },
  "sofa-cleaning": { rates: SERVICE_PAGES["/sofa-cleaning"].rates },
};

function withHomeRates(pricing) {
  const items = { ...pricing.items };
  for (const [serviceId, { rates }] of Object.entries(HOME_RATES)) {
    const sections = items[serviceId];
    if (!Object.values(sections ?? {}).some((rows) => rows.length)) {
      items[serviceId] = GHAZIABAD_PRICING.items[serviceId] ?? {};
      continue;
    }
    const byCode = new Map(rates.rows.map(({ sku, size, unit }) => [sku, { size, unit }]));
    items[serviceId] = Object.fromEntries(
      Object.entries(sections).map(([section, rows]) => [
        section,
        rows.map((item) => {
          const details = byCode.get(item.code?.toUpperCase());
          const unit = item.unit ?? item.name.match(/\(per ([^)]+)\)/i)?.[1];
          const name = item.name.replace(/\s*\(per [^)]+\)$/i, "");
          return { ...details, ...item, name, unit: unit ? `Per ${unit.replace(/^per /i, "")}` : details?.unit };
        }),
      ]),
    );
  }
  return { ...pricing, items };
}

const PUBLISHED_PRICING = withHomeRates(GHAZIABAD_PRICING);

const REFRESH_INTERVAL_MS = 60_000;

export function useWebsitePricing() {
  const [state, setState] = useState({ pricing: PUBLISHED_PRICING, loading: true });

  useEffect(() => {
    const base = process.env.REACT_APP_WEBSITE_PRICING_SOURCE === "published"
      ? null
      : getPublicApiBase();
    if (!base) {
      setState({ pricing: PUBLISHED_PRICING, loading: false });
      return undefined;
    }

    let active = true;
    let pending = false;
    let controller;
    async function refresh() {
      if (pending || document.visibilityState === "hidden") return;
      pending = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      try {
        const url = process.env.REACT_APP_WEBSITE_PRICING_SOURCE === "snapshot"
          ? "/website-pricing.json"
          : `${base}/public/website/pricing`;
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Live price list request failed");
        const body = await response.json();
        const pricing = body?.data ?? body;
        if (
          !Array.isArray(pricing?.serviceTabs) ||
          !Array.isArray(pricing.sectionTabs) ||
          !Array.isArray(pricing.kgServices) ||
          !pricing.items ||
          !pricing.addons
        ) {
          throw new Error("Live price list response is incomplete");
        }
        if (active) setState({ pricing: withHomeRates(pricing), loading: false });
      } catch {
        if (active) setState((current) => ({ ...current, loading: false }));
      } finally {
        clearTimeout(timeout);
        pending = false;
      }
    }
    void refresh();
    const interval = setInterval(refresh, REFRESH_INTERVAL_MS);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      controller?.abort();
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return state;
}
