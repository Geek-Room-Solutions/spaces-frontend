import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { posts } from "@/content/blog";
import { getPublishedPrograms, getSitemapPrograms } from "@/lib/api/programs";
import { absoluteUrl } from "@/lib/seo";

type Entry = MetadataRoute.Sitemap[number];

const STATIC_ROUTES: {
  path: string;
  priority: number;
  changeFrequency: Entry["changeFrequency"];
}[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/hackathons", priority: 0.9, changeFrequency: "daily" },
  { path: "/jobs", priority: 0.8, changeFrequency: "daily" },
  { path: "/host", priority: 0.7, changeFrequency: "monthly" },
  { path: "/for-companies", priority: 0.8, changeFrequency: "monthly" },
  { path: "/about-us", priority: 0.6, changeFrequency: "monthly" },
  { path: "/our-partners", priority: 0.6, changeFrequency: "monthly" },
  { path: "/blog", priority: 0.6, changeFrequency: "weekly" },
  { path: "/contact-us", priority: 0.5, changeFrequency: "yearly" },
  { path: "/legal/privacy-policy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/legal/terms-and-conditions", priority: 0.2, changeFrequency: "yearly" },
];

// Published programs belong to the deployed database, never the image builder.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const [programs, published] = await Promise.all([getSitemapPrograms(), getPublishedPrograms()]);
  const banners = new Map(published.map((p) => [p.slug, p.banner]));

  return [
    ...STATIC_ROUTES.map(({ path, priority, changeFrequency }) => ({
      url: `${base}${path}`,
      changeFrequency,
      priority,
    })),
    ...programs.map((p) => ({
      url: `${base}/hackathons/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
      ...(banners.get(p.slug) ? { images: [absoluteUrl(banners.get(p.slug)!)] } : {}),
    })),
    ...posts.map((p) => ({
      url: `${base}/blog/${p.slug}`,
      lastModified: new Date(p.date),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
