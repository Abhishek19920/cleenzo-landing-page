import { act } from "react";
import { createRoot } from "react-dom/client";
import { useWebsitePricing } from "./useWebsitePricing";

jest.mock("../api/apiBase", () => ({
  getPublicApiBase: () => "https://example.test/api/v1",
}));

describe("useWebsitePricing", () => {
  const originalFetch = global.fetch;
  let container;
  let root;

  beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true;
    global.fetch = jest.fn();
    jest.useFakeTimers();
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.useRealTimers();
    global.fetch = originalFetch;
    delete global.IS_REACT_ACT_ENVIRONMENT;
  });

  function Rate() {
    const { pricing, loading } = useWebsitePricing();
    if (loading) return "Loading";
    return pricing ? pricing.kgServices[0].price : "Unavailable";
  }

  function responseAt(price) {
    return {
      ok: true,
      json: async () => ({
        data: {
          serviceTabs: [],
          sectionTabs: [],
          kgServices: [{ name: "Wash & Fold", price }],
          items: {},
          addons: {},
        },
      }),
    };
  }

  it("uses published rates without requesting the retired production endpoint", async () => {
    const previous = process.env.REACT_APP_WEBSITE_PRICING_SOURCE;
    process.env.REACT_APP_WEBSITE_PRICING_SOURCE = "published";
    try {
      await act(async () => root.render(<Rate />));
      act(() => {
        window.dispatchEvent(new Event("focus"));
        jest.advanceTimersByTime(120000);
      });
      expect(container.textContent).toMatch(/^\d/);
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      if (previous === undefined) delete process.env.REACT_APP_WEBSITE_PRICING_SOURCE;
      else process.env.REACT_APP_WEBSITE_PRICING_SOURCE = previous;
    }
  });

  it("reads the same-origin ERP snapshot and refreshes after a price edit", async () => {
    const previous = process.env.REACT_APP_WEBSITE_PRICING_SOURCE;
    process.env.REACT_APP_WEBSITE_PRICING_SOURCE = "snapshot";
    try {
      fetch.mockResolvedValueOnce(responseAt(99)).mockResolvedValueOnce(responseAt(101));
      await act(async () => root.render(<Rate />));
      expect(fetch).toHaveBeenCalledWith("/website-pricing.json", expect.objectContaining({ cache: "no-store" }));
      expect(container.textContent).toBe("99");
      await act(async () => jest.advanceTimersByTime(60000));
      expect(container.textContent).toBe("101");
    } finally {
      if (previous === undefined) delete process.env.REACT_APP_WEBSITE_PRICING_SOURCE;
      else process.env.REACT_APP_WEBSITE_PRICING_SOURCE = previous;
    }
  });

  it("refreshes an open page after a catalog price changes", async () => {
    fetch.mockResolvedValueOnce(responseAt(99)).mockResolvedValueOnce(responseAt(120));

    await act(async () => root.render(<Rate />));
    expect(container.textContent).toBe("99");
    expect(fetch).toHaveBeenCalledWith(
      "https://example.test/api/v1/public/website/pricing",
      expect.objectContaining({ cache: "no-store" }),
    );

    await act(async () => jest.advanceTimersByTime(60_000));
    expect(container.textContent).toBe("120");
  });

  it("shows published prices on failure and reloads prices when the page regains focus", async () => {
    fetch.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce(responseAt(120));

    await act(async () => root.render(<Rate />));
    expect(container.textContent).toMatch(/^\d+$/);

    await act(async () => window.dispatchEvent(new Event("focus")));
    expect(container.textContent).toBe("120");
  });
});
