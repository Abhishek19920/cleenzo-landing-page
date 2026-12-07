import {
  SEO,
  SEO_ABOUT,
  SEO_BLOG,
  SEO_COMMERCIAL,
  SEO_NOT_FOUND,
  SITE_OG_IMAGE,
  SITE_URL,
  canonicalUrl,
  getArticleJsonLd,
  getBreadcrumbJsonLd,
  getCommercialJsonLd,
  getFaqJsonLd,
  getLocalBusinessJsonLd,
  getPageFaqJsonLd,
  getServicePageJsonLd,
  getWebSiteJsonLd,
} from "./seo";
import { BUSINESS_GEO } from "./seo/business";
import { getBlogPostByPath } from "./data/blogPosts";
import {
  DRY_CLEANERS_RNE_CONTENT,
  DRY_CLEANERS_RNE_PATH,
  DRY_CLEANERS_RNE_SEO,
} from "./data/dryCleanersRajNagarExtension";
import {
  BEST_DRY_CLEANERS_GHAZIABAD_CONTENT,
  BEST_DRY_CLEANERS_GHAZIABAD_PATH,
  BEST_DRY_CLEANERS_GHAZIABAD_SEO,
} from "./data/bestDryCleanersGhaziabad";
import { getServicePageByPath } from "./data/servicePages";
import { getLocationPageByPath } from "./data/locationPages";
import { getStaticRouteSeo } from "./seo/routes";

export function upsertMeta(name, content, property = false) {
  const attr = property ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function upsertLink(rel, href) {
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function upsertJsonLd(id, data) {
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }

  let el = existing;
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export function applyPageMeta({
  title,
  description,
  keywords,
  url,
  image = SITE_OG_IMAGE,
  locale = SEO.locale,
  siteName = SEO.siteName,
  robots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  twitterCard = SEO.twitterCard,
  ogType = "website",
  jsonLd = [],
}) {
  document.documentElement.lang = locale.split("_")[0];
  document.title = title;

  upsertMeta("description", description);
  if (keywords) upsertMeta("keywords", keywords);
  upsertMeta("robots", robots);
  upsertMeta("author", siteName);
  upsertMeta("geo.region", BUSINESS_GEO.region);
  upsertMeta("geo.placename", BUSINESS_GEO.placename);
  upsertMeta("ICBM", `${BUSINESS_GEO.latitude}, ${BUSINESS_GEO.longitude}`);

  upsertMeta("og:title", title, true);
  upsertMeta("og:description", description, true);
  upsertMeta("og:type", ogType, true);
  upsertMeta("og:site_name", siteName, true);
  upsertMeta("og:locale", locale, true);
  if (url) {
    upsertMeta("og:url", url, true);
  } else {
    document.querySelector('meta[property="og:url"]')?.remove();
  }
  upsertMeta("og:image", image, true);
  upsertMeta("og:image:width", "1200", true);
  upsertMeta("og:image:height", "630", true);
  upsertMeta("og:image:alt", `${siteName} — laundry & dry cleaning in Ghaziabad`, true);

  upsertMeta("twitter:card", twitterCard);
  upsertMeta("twitter:title", title);
  upsertMeta("twitter:description", description);
  upsertMeta("twitter:image", image);

  if (url) {
    upsertLink("canonical", url);
  } else {
    document.querySelector('link[rel="canonical"]')?.remove();
  }

  upsertJsonLd("cleenzo-local-business-jsonld", jsonLd.find((j) => j.id === "local")?.data ?? null);
  upsertJsonLd("cleenzo-faq-jsonld", jsonLd.find((j) => j.id === "faq")?.data ?? null);
  upsertJsonLd("cleenzo-website-jsonld", jsonLd.find((j) => j.id === "website")?.data ?? null);
  upsertJsonLd("cleenzo-commercial-jsonld", jsonLd.find((j) => j.id === "commercial")?.data ?? null);
  upsertJsonLd("cleenzo-service-jsonld", jsonLd.find((j) => j.id === "service")?.data ?? null);
  upsertJsonLd("cleenzo-breadcrumb-jsonld", jsonLd.find((j) => j.id === "breadcrumb")?.data ?? null);
  upsertJsonLd("cleenzo-article-jsonld", jsonLd.find((j) => j.id === "article")?.data ?? null);
  upsertJsonLd("cleenzo-reviews-jsonld", jsonLd.find((j) => j.id === "reviews")?.data ?? null);
}

function buildBlogPostMeta(post) {
  const url = canonicalUrl(post.path);
  return {
    title: post.seo.title,
    description: post.seo.description,
    keywords: post.seo.keywords,
    url,
    image: `${SITE_URL}${post.heroImage}`,
    ogType: "article",
    jsonLd: [
      { id: "local", data: getLocalBusinessJsonLd() },
      { id: "article", data: getArticleJsonLd(post) },
      {
        id: "breadcrumb",
        data: getBreadcrumbJsonLd([
          { name: "Home", url: canonicalUrl("/") },
          { name: "Blog", url: canonicalUrl(SEO_BLOG.path) },
          { name: post.title, url },
        ]),
      },
    ],
  };
}

function buildServicePageMeta(page) {
  const url = canonicalUrl(page.path);
  const jsonLd = [
    { id: "local", data: getLocalBusinessJsonLd() },
    { id: "service", data: getServicePageJsonLd(page) },
    {
      id: "breadcrumb",
      data: getBreadcrumbJsonLd([
        { name: "Home", url: canonicalUrl("/") },
        { name: page.serviceType, url },
      ]),
    },
  ];
  const faqLd = getPageFaqJsonLd(page.faqs);
  if (faqLd) jsonLd.push({ id: "faq", data: faqLd });

  return {
    title: page.seo.title,
    description: page.seo.description,
    keywords: page.seo.keywords,
    url,
    jsonLd,
  };
}

export function getMetaForPathname(pathname) {
  const pathKey = pathname.replace(/\/$/, "") || "/";

  if (pathKey === "/order" || pathKey.startsWith("/order/") || pathKey.startsWith("/invoice/")) {
    return {
      ...SEO_NOT_FOUND,
      title: pathKey.startsWith("/invoice/") ? "Your invoice | Cleenzo" : "Track your order | Cleenzo",
      description: "View your Cleenzo order status and invoice.",
      url: null,
    };
  }

  if (pathKey === SEO.path || pathKey === "/") {
    return {
      ...SEO,
      url: canonicalUrl("/"),
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        { id: "faq", data: getFaqJsonLd() },
        { id: "website", data: getWebSiteJsonLd() },
      ],
    };
  }

  if (pathKey === SEO_COMMERCIAL.path) {
    return {
      ...SEO_COMMERCIAL,
      url: canonicalUrl(SEO_COMMERCIAL.path),
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        { id: "commercial", data: getCommercialJsonLd() },
        {
          id: "breadcrumb",
          data: getBreadcrumbJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Commercial Laundry", url: canonicalUrl(SEO_COMMERCIAL.path) },
          ]),
        },
      ],
    };
  }

  if (pathKey === SEO_ABOUT.path) {
    return {
      ...SEO_ABOUT,
      url: canonicalUrl(SEO_ABOUT.path),
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        {
          id: "breadcrumb",
          data: getBreadcrumbJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "About Cleenzo", url: canonicalUrl(SEO_ABOUT.path) },
          ]),
        },
      ],
    };
  }

  if (pathKey === "/offers-terms") {
    const route = getStaticRouteSeo("/offers-terms");
    return {
      siteName: SEO.siteName,
      title: route?.title || "Offer Terms | Cleenzo",
      description: route?.description || "",
      locale: SEO.locale,
      twitterCard: SEO.twitterCard,
      url: canonicalUrl("/offers-terms"),
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        {
          id: "breadcrumb",
          data: getBreadcrumbJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Offer Terms", url: canonicalUrl("/offers-terms") },
          ]),
        },
      ],
    };
  }

  if (pathKey === SEO_BLOG.path) {
    return {
      ...SEO_BLOG,
      url: canonicalUrl(SEO_BLOG.path),
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        {
          id: "breadcrumb",
          data: getBreadcrumbJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Blog", url: canonicalUrl(SEO_BLOG.path) },
          ]),
        },
      ],
    };
  }

  const blogPost = getBlogPostByPath(pathKey);
  if (blogPost) {
    return buildBlogPostMeta(blogPost);
  }

  const normalizedPath = pathKey;
  if (normalizedPath === DRY_CLEANERS_RNE_PATH) {
    const url = canonicalUrl(DRY_CLEANERS_RNE_PATH);
    const ogImage = `${SITE_URL}${DRY_CLEANERS_RNE_SEO.ogImage}`;
    return {
      ...DRY_CLEANERS_RNE_SEO,
      url,
      image: ogImage,
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        { id: "faq", data: getPageFaqJsonLd(DRY_CLEANERS_RNE_CONTENT.faqs) },
        {
          id: "breadcrumb",
          data: getBreadcrumbJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Dry Cleaning", url: canonicalUrl("/dry-cleaning-ghaziabad") },
            { name: "Dry Cleaners Raj Nagar Extension", url },
          ]),
        },
      ],
    };
  }

  if (normalizedPath === BEST_DRY_CLEANERS_GHAZIABAD_PATH) {
    const url = canonicalUrl(BEST_DRY_CLEANERS_GHAZIABAD_PATH);
    const ogImage = `${SITE_URL}${BEST_DRY_CLEANERS_GHAZIABAD_SEO.ogImage}`;
    return {
      ...BEST_DRY_CLEANERS_GHAZIABAD_SEO,
      url,
      image: ogImage,
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        {
          id: "service",
          data: getServicePageJsonLd({
            h1: BEST_DRY_CLEANERS_GHAZIABAD_CONTENT.h1,
            seo: { description: BEST_DRY_CLEANERS_GHAZIABAD_SEO.description },
            path: BEST_DRY_CLEANERS_GHAZIABAD_PATH,
            serviceType: "Dry Cleaning Service",
          }),
        },
        { id: "faq", data: getPageFaqJsonLd(BEST_DRY_CLEANERS_GHAZIABAD_CONTENT.faqs) },
        {
          id: "breadcrumb",
          data: getBreadcrumbJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Dry Cleaning", url: canonicalUrl("/dry-cleaning-ghaziabad") },
            { name: "Best Dry Cleaners in Ghaziabad", url },
          ]),
        },
      ],
    };
  }

  const servicePage = getServicePageByPath(pathKey);
  if (servicePage) {
    return buildServicePageMeta(servicePage);
  }

  const locationPage = getLocationPageByPath(pathKey);
  if (locationPage) {
    const url = canonicalUrl(locationPage.path);
    return {
      siteName: SEO.siteName,
      title: locationPage.seo.title,
      description: locationPage.seo.description,
      keywords: locationPage.seo.keywords,
      locale: SEO.locale,
      twitterCard: SEO.twitterCard,
      url,
      jsonLd: [
        { id: "local", data: getLocalBusinessJsonLd() },
        { id: "faq", data: getPageFaqJsonLd(locationPage.faqs) },
        {
          id: "breadcrumb",
          data: getBreadcrumbJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: locationPage.name, url },
          ]),
        },
      ],
    };
  }

  return {
    ...SEO_NOT_FOUND,
    url: "",
    jsonLd: [],
  };
}
