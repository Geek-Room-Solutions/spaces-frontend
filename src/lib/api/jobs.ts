import "server-only";

import { apiOrNull } from "./client";

export type JobCategory =
  | "engineering"
  | "ai-data"
  | "product"
  | "design"
  | "devrel"
  | "marketing"
  | "solutions";
export type JobLevel = "intern" | "junior" | "mid" | "senior";

export type Job = {
  id: string;
  title: string;
  team?: string;
  location: string;
  india: boolean;
  remote: boolean;
  category: JobCategory;
  level?: JobLevel;
  salary?: { min: number; max: number; currency: string; interval: string };
  url: string;
  postedAt?: string;
  company: { id: string; name: string; website?: string; logo?: string; source: string };
};

export type JobBoard = {
  jobs: Job[];
  total: number;
  counts: {
    category: Record<string, number>;
    level: Record<string, number>;
    where: Record<string, number>;
  };
  updatedAt: string | null;
};

export const JOB_CATEGORIES: { value: JobCategory; label: string }[] = [
  { value: "engineering", label: "Engineering" },
  { value: "ai-data", label: "AI & Data" },
  { value: "product", label: "Product" },
  { value: "design", label: "Design" },
  { value: "devrel", label: "DevRel & Community" },
  { value: "marketing", label: "Marketing & Growth" },
  { value: "solutions", label: "Sales & Solutions" },
];

export const JOB_LEVELS: { value: JobLevel; label: string }[] = [
  { value: "intern", label: "Internship" },
  { value: "junior", label: "0–2 yrs" },
  { value: "mid", label: "2–5 yrs" },
  { value: "senior", label: "5+ yrs" },
];

export type JobFilters = { category?: string; level?: string; where?: string; q?: string };

/** The job board for some filters, for the signed-in builder (the API refuses anyone else). */
export async function getJobs(f: JobFilters) {
  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(f)) if (v) query[k] = v;
  const qs = new URLSearchParams(query).toString();
  return apiOrNull<JobBoard>(`/api/v1/jobs${qs ? `?${qs}` : ""}`);
}

export type JobSummary = Omit<JobBoard, "jobs"> & { companies: number };

/** What the board holds (totals only), for the signed-out teaser; refreshed every 5 minutes. */
export async function getJobSummary() {
  return apiOrNull<JobSummary>("/api/v1/jobs/summary", {
    anonymous: true,
    next: { revalidate: 300, tags: ["jobs"] },
  });
}
