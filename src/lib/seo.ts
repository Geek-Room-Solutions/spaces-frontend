import type { Metadata } from "next";

import { siteConfig } from "@/config/site";

/** Headline used for the home page and the default social card. */
export const HOME_TITLE = "Where builders ship what's next.";

/** Absolute URL for a site path, or the URL itself when it is already absolute (uploads). */
export function absoluteUrl(pathOrUrl: string) {
  return new URL(pathOrUrl, siteConfig.url).toString();
}

/** Branded social card rendered by /og; used wherever a page has no photo of its own. */
export function ogImageUrl(title: string, eyebrow?: string) {
  const params = new URLSearchParams({ title });
  if (eyebrow) params.set("eyebrow", eyebrow);
  return `/og?${params.toString()}`;
}

type PageMetadataInput = {
  /** Page title; the layout template appends " | Spaces". */
  title: string;
  description: string;
  /** Path of the canonical URL, e.g. "/about-us". */
  path: string;
  /** Photo for link previews; defaults to a generated card with the title. */
  image?: string;
  /** Small label above the title on the generated card. */
  eyebrow?: string;
  type?: "website" | "article";
  publishedTime?: string;
  /** Path of a Markdown version of the page, announced to agents as rel=alternate. */
  markdown?: string;
};

/**
 * Complete metadata for an indexable page. Next replaces (not merges) the `openGraph` and
 * `twitter` objects from the layout, so every page sets all of them: canonical, title,
 * description, URL and image stay consistent wherever the link is shared.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  eyebrow,
  type = "website",
  publishedTime,
  markdown,
}: PageMetadataInput): Metadata {
  const images = [
    image
      ? { url: image, alt: title }
      : { url: ogImageUrl(title, eyebrow), width: 1200, height: 630, alt: title },
  ];
  const shareTitle = `${title} | ${siteConfig.name}`;
  return {
    title,
    description,
    alternates: {
      canonical: path,
      ...(markdown ? { types: { "text/markdown": markdown } } : {}),
    },
    openGraph: {
      type,
      siteName: siteConfig.name,
      locale: "en_IN",
      url: path,
      title: shareTitle,
      description,
      images,
      ...(publishedTime ? { publishedTime } : {}),
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}

type Crumb = { name: string; path: string };

/** BreadcrumbList structured data, Home first. */
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...crumbs].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}
