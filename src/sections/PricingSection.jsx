import { useEffect, useMemo, useRef, useState } from "react";

import AlphabetFilter from "../components/pricing/AlphabetFilter";
import { PHONE_TEL, PRICING_SECTION } from "../constants";
import {
  PRICING_DEEP_LINK_IDS,
  resolvePricingDeepLink,
  scrollToPricingDeepLinkId,
} from "../utils/pricingDeepLinks";
import {
  filterPricingItems,
  getAvailableLetters,
  hasSearchQuery,
  matchesPricingSearch,
} from "../utils/pricingSearch";
import { useSchedulePickup } from "../context/SchedulePickupContext";
import { useWebsitePricing } from "../hooks/useWebsitePricing";

/** Sticky navbar clearance for hash targets (fixed header). */
const PRICING_SCROLL_MARGIN_CLASS = "scroll-mt-28";

function formatInr(amount) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

const INITIAL_VISIBLE = 12;
const SHOW_MORE_STEP = 12;

const PICKUP_SERVICE = {
  "dry-clean": ["Dry Cleaning"],
  "steam-iron": ["Steam Iron"],
};

function priceRows(items) {
  const rows = new Map();
  for (const item of items) {
    const key = [item.name.trim().toLowerCase(), item.size, item.unit].join("|");
    const row = rows.get(key);
    if (row) {
      row.price = Math.min(row.price, item.price);
      row.maxPrice = Math.max(row.maxPrice, item.price);
    } else {
      rows.set(key, { ...item, maxPrice: item.price });
    }
  }
  return [...rows.values()];
}

function listedPrice({ price, maxPrice }) {
  if (price === 0 && !maxPrice) return "Quote after inspection";
  return maxPrice > price ? `${formatInr(price)}–${formatInr(maxPrice)}` : formatInr(price);
}

function PriceItemName({ item }) {
  return (
    <>
      {item.name}
      {item.size && <span className="block text-xs font-normal text-slate-600">{item.size}</span>}
      {item.maxPrice > item.price && (
        <span className="block text-xs font-normal text-slate-600">Confirm the rate when booking</span>
      )}
    </>
  );
}

function AddonGrid({ items, searchQuery = "" }) {
  const filtered = useMemo(() => {
    if (!items?.length) return [];
    if (!hasSearchQuery(searchQuery)) return items;
    return items.filter((addon) => matchesPricingSearch(addon.name, searchQuery));
  }, [items, searchQuery]);

  if (!items?.length) return null;
  if (!filtered.length) return null;

  return (
    <div className="mt-8 border-t border-cleenzo-sky-light pt-8">
      <h4 className="text-sm font-black uppercase tracking-widest text-cleenzo-deep mb-4">
        Add-ons &amp; prices
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        {filtered.map((addon, index) => (
          <div
            key={`${addon.name}-${addon.price}-${index}`}
            className="flex items-center justify-between gap-3 bg-cleenzo-pale/40 border border-cleenzo-sky-light rounded-xl px-4 py-3"
          >
            <span className="text-sm font-semibold text-slate-800">{addon.name}</span>
            <span className="text-sm font-black text-cleenzo shrink-0">
              {formatInr(addon.price)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PriceSearchBar({ value, onChange, placeholder, resultHint }) {
  return (
    <div className="mb-5">
      <label htmlFor="pricing-search" className="sr-only">
        Search price list
      </label>
      <div className="relative">
        <span
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          aria-hidden="true"
        >
          🔍
        </span>
        <input
          id="pricing-search"
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full border border-cleenzo-sky-light rounded-2xl pl-11 pr-11 py-3.5 text-sm sm:text-base text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cleenzo/30 focus:border-cleenzo bg-white"
          autoComplete="off"
        />
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 font-bold text-lg leading-none px-2"
            aria-label="Clear search"
          >
            ×
          </button>
        ) : null}
      </div>
      {resultHint ? (
        <p className="text-xs text-slate-500 mt-2 font-medium">{resultHint}</p>
      ) : null}
    </div>
  );
}

function PriceTable({ items, unitLabel, emptyMessage }) {
  if (!items?.length) {
    return (
      <p className="text-slate-500 text-sm py-8 text-center">
        {emptyMessage ?? <>Prices are available on request. <a className="font-semibold text-cleenzo underline" href={`tel:${PHONE_TEL}`}>Call for a quote</a>.</>}
      </p>
    );
  }

  return (
    <>
      <ul className="md:hidden space-y-2">
        {items.map((item, index) => (
          <li
            key={`${item.sectionId ?? "item"}-${item.name}-${item.price}-${index}`}
            className="flex items-start justify-between gap-3 rounded-xl border border-cleenzo-sky-light bg-white px-4 py-3.5 shadow-sm"
          >
            <span className="text-sm font-semibold text-slate-800 leading-snug min-w-0">
              <PriceItemName item={item} />
            </span>
            <span className="text-sm font-black text-cleenzo shrink-0 text-right">
              {listedPrice(item)}
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                {item.unit ?? unitLabel}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <div className="hidden md:block overflow-hidden rounded-2xl border border-cleenzo-sky-light bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-left">
            <thead>
              <tr className="bg-cleenzo text-white">
                <th className="px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wide">
                  Item
                </th>
                <th className="px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wide text-right w-32 sm:w-40">
                  Price
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr
                  key={`${item.sectionId ?? "item"}-${item.name}-${item.price}-${index}`}
                  className={index % 2 === 0 ? "bg-white" : "bg-cleenzo-pale/30"}
                >
                  <td className="px-4 sm:px-6 py-3 text-sm sm:text-base font-semibold text-slate-800">
                    <PriceItemName item={item} />
                  </td>
                  <td className="px-4 sm:px-6 py-3 text-sm sm:text-base font-black text-cleenzo text-right whitespace-nowrap">
                    {listedPrice(item)}
                    <span className="block text-xs font-semibold text-slate-600">{item.unit ?? unitLabel}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

const ALL_CATEGORY_ID = "all";

function countServiceItems(pricing, serviceId) {
  const sections = pricing.items[serviceId] ?? {};
  return Object.values(sections).reduce((sum, rows) => sum + rows.length, 0);
}

function CategoryTabs({ pricing, selectedCategory, activeService, onSelectSection }) {
  const visibleTabs = pricing.sectionTabs.filter(
    (tab) => (pricing.items[activeService]?.[tab.id]?.length ?? 0) > 0,
  );
  const allCount = countServiceItems(pricing, activeService);
  const tabs =
    allCount > 0
      ? [{ id: ALL_CATEGORY_ID, label: "All", icon: "✨", count: allCount }, ...visibleTabs]
      : visibleTabs;

  return (
    <div
      className="flex gap-2 mb-6 overflow-x-auto pb-1 -mx-1 px-1 snap-x snap-mandatory flex-nowrap sm:flex-wrap sm:overflow-visible sm:mx-0 sm:px-0"
      role="tablist"
      aria-label="Garment category"
    >
      {tabs.map((tab) => {
        const isCategorySelected = selectedCategory === tab.id;
        const count =
          tab.count ?? pricing.items[activeService]?.[tab.id]?.length ?? 0;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isCategorySelected}
            onClick={() => onSelectSection(tab.id)}
            className={`inline-flex shrink-0 snap-start items-center gap-2 rounded-full px-4 py-2 text-sm font-bold border transition ${
              isCategorySelected
                ? "bg-cleenzo border-cleenzo text-white shadow-sm"
                : "bg-cleenzo-pale/50 border-cleenzo-sky-light text-slate-700 hover:border-cleenzo/30"
            }`}
          >
            <span aria-hidden="true">{tab.icon}</span>
            {tab.label}
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                isCategorySelected ? "bg-white/20" : "bg-white text-slate-500"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ShowMoreBar({ visibleCount, totalCount, onShowMore, onShowAll }) {
  const remaining = totalCount - visibleCount;
  if (remaining <= 0) return null;

  return (
    <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
      <p className="text-sm text-slate-500 font-medium">
        Showing {visibleCount} of {totalCount} items
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onShowMore}
          className="bg-cleenzo text-white font-bold text-sm px-5 py-2.5 rounded-full hover:bg-cleenzo-dark transition shadow-sm"
        >
          Show more ({Math.min(SHOW_MORE_STEP, remaining)})
        </button>
        {remaining > SHOW_MORE_STEP ? (
          <button
            type="button"
            onClick={onShowAll}
            className="border border-cleenzo-sky-light bg-white text-cleenzo-dark font-bold text-sm px-5 py-2.5 rounded-full hover:border-cleenzo/40 transition"
          >
            Show all {totalCount}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function PricingSection() {
  const { pricing, loading } = useWebsitePricing();
  const { openForPath, openSchedulePickup } = useSchedulePickup();
  const [activeService, setActiveService] = useState("dry-clean");
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY_ID);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeLetter, setActiveLetter] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  /** Category requested by hash — wins over “first section” reset on service change. */
  const pendingCategoryFromHashRef = useRef(null);

  const serviceMeta = useMemo(
    () => pricing.serviceTabs.find((tab) => tab.id === activeService),
    [activeService, pricing.serviceTabs],
  );

  const sectionTabById = useMemo(
    () => Object.fromEntries(pricing.sectionTabs.map((tab) => [tab.id, tab])),
    [pricing.sectionTabs],
  );

  const sectionItems = useMemo(() => {
    if (activeService === "kg-wash") return [];
    const sections = pricing.items[activeService] ?? {};
    if (selectedCategory === ALL_CATEGORY_ID) {
      return priceRows(Object.entries(sections).flatMap(([sectionId, rows]) =>
        rows.map((item) => ({
          ...item,
          sectionId,
          sectionLabel: sectionTabById[sectionId]?.label ?? sectionId,
        })),
      ));
    }
    return priceRows((sections[selectedCategory] ?? []).map((item) => ({
      ...item,
      sectionId: selectedCategory,
      sectionLabel: sectionTabById[selectedCategory]?.label ?? selectedCategory,
    })));
  }, [activeService, selectedCategory, sectionTabById, pricing.items]);

  const isSearching = hasSearchQuery(searchQuery);
  const isLetterFilter = Boolean(activeLetter);
  const isFiltering = isSearching || isLetterFilter;

  const letterCounts = useMemo(
    () => getAvailableLetters(sectionItems),
    [sectionItems],
  );

  const filteredItems = useMemo(
    () =>
      filterPricingItems(sectionItems, {
        searchQuery,
        letter: activeLetter,
      }),
    [sectionItems, searchQuery, activeLetter],
  );

  const displayedItems = useMemo(() => {
    if (isFiltering) return filteredItems;
    return filteredItems.slice(0, visibleCount);
  }, [filteredItems, isFiltering, visibleCount]);

  const serviceAddons = useMemo(() => {
    if (activeService === "kg-wash") {
      return [...(pricing.addons["kg-wash"] ?? [])];
    }
    return pricing.addons[activeService] ?? [];
  }, [activeService, pricing.addons]);

  const homeVisitPath = ["carpet-cleaning", "sofa-cleaning"].includes(activeService)
    ? `/${activeService}`
    : null;
  const unitLabel = `per ${serviceMeta?.unit ?? "pc"}`;
  const bookingServices = PICKUP_SERVICE[activeService];

  useEffect(() => {
    setSearchQuery("");
    setActiveLetter(null);
    setVisibleCount(INITIAL_VISIBLE);
    if (activeService === "kg-wash") return;

    if (pendingCategoryFromHashRef.current) {
      const categoryFromHash = pendingCategoryFromHashRef.current;
      pendingCategoryFromHashRef.current = null;
      setSelectedCategory(categoryFromHash);
      return;
    }

    setSelectedCategory(ALL_CATEGORY_ID);
  }, [activeService]);

  // Direct / refresh / in-page hash navigation for pricing deep links.
  useEffect(() => {
    const applyHash = ({ behavior } = {}) => {
      const link = resolvePricingDeepLink(window.location.hash);
      if (!link) return;

      if (link.category) {
        pendingCategoryFromHashRef.current = link.category;
      }
      if (link.service) {
        setActiveService(link.service);
      }
      if (link.category) {
        setSelectedCategory(link.category);
      }

      const scrollBehavior = behavior ?? "auto";
      // Wait a frame (and briefly after) so tab state can paint before scroll.
      window.requestAnimationFrame(() => {
        scrollToPricingDeepLinkId(link.scrollId, { behavior: scrollBehavior });
        window.setTimeout(() => {
          scrollToPricingDeepLinkId(link.scrollId, { behavior: scrollBehavior });
        }, 80);
        window.setTimeout(() => {
          scrollToPricingDeepLinkId(link.scrollId, { behavior: "auto" });
        }, 320);
      });
    };

    applyHash({ behavior: "auto" });

    const onHashChange = () => applyHash({ behavior: "smooth" });
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Re-scroll after catalog finishes loading (layout can shift).
  useEffect(() => {
    if (loading) return undefined;
    const link = resolvePricingDeepLink(window.location.hash);
    if (!link) return undefined;
    const timer = window.setTimeout(() => {
      scrollToPricingDeepLinkId(link.scrollId, { behavior: "auto" });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [loading, activeService, selectedCategory]);

  const handleSelectCategory = (sectionId) => {
    setSelectedCategory(sectionId);
    setSearchQuery("");
    setActiveLetter(null);
    setVisibleCount(INITIAL_VISIBLE);
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (hasSearchQuery(value)) {
      setActiveLetter(null);
    } else if (!activeLetter) {
      setVisibleCount(INITIAL_VISIBLE);
    }
  };

  const handleLetterSelect = (letter) => {
    setActiveLetter(letter);
    if (letter) setSearchQuery("");
  };

  const activeCategoryLabel =
    selectedCategory === ALL_CATEGORY_ID
      ? "All"
      : (sectionTabById[selectedCategory]?.label ?? selectedCategory);

  const searchHint = isFiltering
    ? filteredItems.length
      ? `${filteredItems.length} result${filteredItems.length === 1 ? "" : "s"} in ${activeCategoryLabel}${
          isLetterFilter ? ` starting with “${activeLetter}”` : ""
        }${isSearching ? ` matching “${searchQuery.trim()}”` : ""}`
      : isLetterFilter
          ? `No items in ${activeCategoryLabel} starting with “${activeLetter}”`
          : `No results for “${searchQuery.trim()}” in ${activeCategoryLabel}`
    : sectionItems.length > INITIAL_VISIBLE
      ? `Showing first ${Math.min(visibleCount, sectionItems.length)} of ${sectionItems.length} in ${activeCategoryLabel} — search or pick a letter to narrow`
      : `${sectionItems.length} items in ${activeCategoryLabel}`;

  return (
    <section
      id="pricing"
      className={`bg-cleenzo-pale-bg border-t border-cleenzo-sky-light ${PRICING_SCROLL_MARGIN_CLASS}`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-16">
        <div className="relative" aria-hidden="true">
          {PRICING_DEEP_LINK_IDS.filter((id) => id !== "pricing").map((id) => (
            <div key={id} id={id} className={`block h-0 ${PRICING_SCROLL_MARGIN_CLASS}`} />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,240px)_1fr] gap-3 lg:gap-8 items-start">
          <aside className="min-w-0 lg:sticky lg:top-24">
            <label htmlFor="pricing-service" className="block text-sm font-semibold text-slate-700 mb-1 lg:hidden">
              Service
            </label>
            <select
              id="pricing-service"
              value={activeService}
              onChange={(event) => setActiveService(event.target.value)}
              className="w-full rounded-xl border border-cleenzo-sky-light bg-white px-3 py-3 text-sm font-semibold text-cleenzo-deep lg:hidden"
            >
              {pricing.serviceTabs.map((tab) => (
                <option key={tab.id} value={tab.id}>{tab.label}</option>
              ))}
            </select>
            <p className="hidden lg:block text-xs font-bold uppercase tracking-widest text-slate-500 mb-3 px-1">
              Select service
            </p>
            <div className="hidden gap-2 lg:flex lg:flex-col">
              {pricing.serviceTabs.map((tab) => {
                const isActive = activeService === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveService(tab.id);
                    }}
                    className={`shrink-0 snap-start flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left font-bold text-sm transition border min-w-[11.5rem] lg:min-w-0 lg:w-full ${
                      isActive
                        ? "bg-cleenzo border-cleenzo text-white shadow-md"
                        : "bg-white border-cleenzo-sky-light text-slate-700 hover:border-cleenzo/40"
                    }`}
                  >
                    <span className="text-xl" aria-hidden="true">
                      {tab.icon}
                    </span>
                    <span>
                      {tab.label}
                      <span
                        className={`block text-[11px] font-semibold mt-0.5 ${
                          isActive ? "text-cleenzo-sky" : "text-slate-400"
                        }`}
                      >
                        {tab.turnaround}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="min-w-0">
            {activeService === "kg-wash" ? (
              <div className="bg-white border border-cleenzo-sky-light rounded-2xl p-6 sm:p-8 shadow-sm">
                <h3 className="text-xl font-black text-cleenzo-deep mb-2">Services &amp; prices</h3>
                <p className="text-slate-600 text-sm mb-2">
                  Laundry charged per kilo — stack packing, wash &amp; fold or wash &amp; iron.
                  Premium laundry includes stain removal and individual packing.
                </p>
                <p className="mb-4 text-sm text-slate-600">{serviceMeta?.turnaround} · Select a service to book</p>
                <div className="space-y-3">
                  {pricing.kgServices.map((service) => (
                    <button
                      type="button"
                      onClick={() => {
                        const name = /premium/i.test(service.name) ? "Premium Laundry"
                          : /iron/i.test(service.name) ? "Wash & Iron" : "Wash & Fold";
                        openSchedulePickup({ initialServices: [name] });
                      }}
                      aria-label={`Book ${service.name} at ${formatInr(service.price)} per kg`}
                      key={service.name}
                      className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 px-4 py-4 text-left hover:border-cleenzo"
                    >
                      <div>
                        <p className="font-black text-slate-900">{service.name}</p>
                        <p className="text-xs text-slate-500 mt-1">{service.turnaround}</p>
                      </div>
                      <p className="text-2xl font-black text-cleenzo">
                        {formatInr(service.price)}
                        <span className="text-sm text-slate-500 font-bold">/kg</span>
                      </p>
                    </button>
                  ))}
                </div>
                <PriceSearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search add-ons…"
                  resultHint={
                    searchQuery.trim()
                      ? `${serviceAddons.filter((a) => matchesPricingSearch(a.name, searchQuery)).length} add-on matches`
                      : null
                  }
                />
                <AddonGrid items={serviceAddons} searchQuery={searchQuery} />
              </div>
            ) : (
              <div className="bg-white border border-cleenzo-sky-light rounded-2xl p-4 sm:p-6 md:p-8 shadow-sm">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-xl font-black text-cleenzo-deep">Items &amp; prices</h3>
                    <p className="text-sm text-slate-500 mt-1">
                      {serviceMeta?.label} · {serviceMeta?.turnaround}
                    </p>
                  </div>
                {(homeVisitPath || bookingServices) && (
                  <button
                    type="button"
                    onClick={() => homeVisitPath
                      ? openForPath(homeVisitPath)
                      : openSchedulePickup({ initialServices: bookingServices })}
                    className="rounded-xl bg-cleenzo px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm text-white hover:bg-cleenzo-dark"
                  >
                    {homeVisitPath ? "Book a home visit" : "Book a pickup"}
                  </button>
                )}

                </div>

                <PriceSearchBar
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Search items, e.g. shirt or saree"
                  resultHint={searchHint}
                />

                {sectionItems.length > 0 && !homeVisitPath && (
                  <div className="mb-4">
                    <button
                      type="button"
                      aria-expanded={showFilters}
                      aria-controls="pricing-filters"
                      className="rounded-lg border border-cleenzo-sky-light px-3 py-2 text-sm font-semibold text-cleenzo-deep"
                      onClick={() => setShowFilters((open) => !open)}
                    >
                      Filters{selectedCategory !== ALL_CATEGORY_ID || activeLetter
                        ? ` · ${[selectedCategory !== ALL_CATEGORY_ID && activeCategoryLabel, activeLetter].filter(Boolean).join(", ")}`
                        : ""}
                    </button>
                    <div id="pricing-filters" hidden={!showFilters} className="mt-3">
                      <CategoryTabs
                        pricing={pricing}
                        selectedCategory={selectedCategory}
                        activeService={activeService}
                        onSelectSection={handleSelectCategory}
                      />
                      <AlphabetFilter
                        activeLetter={activeLetter}
                        letterCounts={letterCounts}
                        onSelectLetter={handleLetterSelect}
                        totalCount={sectionItems.length}
                      />
                    </div>
                  </div>
                )}

                <PriceTable
                  items={displayedItems}
                  unitLabel={unitLabel}
                  emptyMessage={
                    isFiltering
                      ? isSearching
                        ? `No items match “${searchQuery.trim()}” in ${activeCategoryLabel}. Try another keyword or category.`
                        : `No items in ${activeCategoryLabel} start with “${activeLetter}”.`
                      : undefined
                  }
                />

                {!isFiltering ? (
                  <ShowMoreBar
                    visibleCount={displayedItems.length}
                    totalCount={filteredItems.length}
                    onShowMore={() =>
                      setVisibleCount((count) =>
                        Math.min(count + SHOW_MORE_STEP, filteredItems.length),
                      )
                    }
                    onShowAll={() => setVisibleCount(filteredItems.length)}
                  />
                ) : null}

                <AddonGrid items={serviceAddons} searchQuery={searchQuery} />
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <p className="text-center text-xs font-semibold text-cleenzo-dark">{pricing.promoStrip}</p>
        </div>
        <p className="text-center text-slate-500 text-[11px] sm:text-xs mt-8 max-w-2xl mx-auto">
          {PRICING_SECTION.disclaimer}
        </p>
      </div>
    </section>
  );
}

export default PricingSection;
