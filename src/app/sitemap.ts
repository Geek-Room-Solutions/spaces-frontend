import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { posts } from "@/content/blog";
import { offerings } from "@/content/offerings";
import { getSitemapPrograms } from "@/lib/api/programs";

type Entry = MetadataRoute.Sitemap[number];

const STATIC_ROUTES: {
  path: string;
  priority: number;
  changeFrequency: Entry["changeFrequency"];
}[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/hackathons", priority: 0.9, changeFrequency: "daily" },
  { path: "/host", priority: 0.7, changeFrequency: "monthly" },
  { path: "/offerings", priority: 0.7, changeFrequency: "monthly" },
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
  const programs = await getSitemapPrograms();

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
    })),
    ...offerings.map((o) => ({
      url: `${base}/offerings/${o.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...posts.map((p) => ({
      url: `${base}/blog/${p.slug}`,
      lastModified: new Date(p.date),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
