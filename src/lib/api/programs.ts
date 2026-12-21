import "server-only";

import { cache } from "react";

import type { Spotlight } from "@/lib/homepage";
import type { Program } from "@/types/program";

import { api, apiOrNull, apiRequest } from "./client";

/** Matches the API's own slug check; anything else can't be a published program. */
const SLUG = /^[a-z0-9-]{1,80}$/;
const path = (slug: string) => `/api/v1/programs/${encodeURIComponent(slug)}`;

/** Must stay equal to the page's `revalidate` (hackathons/[slug]/page.tsx). */
export const PROGRAM_PAGE_REVALIDATE = 600;
export const programTag = (slug: string) => `program:${slug}`;

export type ReviewState = "pending" | "approved" | "rejected" | "waitlisted";

export type PublicWinner = {
  prize: string;
  value: string;
  project: string;
  team: string;
  note: string | null;
};

export type PublicPerson = {
  kind: "judge" | "mentor";
  name: string;
  role: string | null;
  about: string | null;
  linkedinUrl: string | null;
  /** Photo URL, when the organizer added one. */
  image?: string | null;
};

/** `GET /programs/{slug}`: everything the public event page renders. */
export type ProgramPage = {
  program: Program;
  /** Imported baseline plus sign-ups here, when the page shows a count (else null). */
  registrations: number | null;
  more: Program[];
  winners: PublicWinner[];
  people: PublicPerson[];
  resultsPublished: boolean;
};

/** Published programs, live and upcoming first (`getPublishedPrograms`). Fresh per request. */
export const getPublishedPrograms = cache(async () => {
  const data = await api<{ programs: Program[] }>("/api/v1/programs", { anonymous: true });
  return data.programs;
});

/**
 * The explore list for the current visitor: published programs plus, when signed in, their
 * review state per program id (`getPublishedPrograms` + `getUserReviewStates`).
 */
export const getProgramListing = cache(async () => {
  const data = await api<{ programs: Program[]; reviews: Record<string, ReviewState> }>(
    "/api/v1/programs",
  );
  return { programs: data.programs, reviews: new Map(Object.entries(data.reviews ?? {})) };
});

/**
 * The public event page, cached like the page itself (ISR, 10 minutes). `revalidatePath`
 * of `/hackathons/<slug>` also drops this entry, so registrations and edits show up at once.
 */
export const getProgramPage = cache(async (slug: string) => {
  if (!SLUG.test(slug)) return null;
  return apiOrNull<ProgramPage>(path(slug), {
    anonymous: true,
    next: { revalidate: PROGRAM_PAGE_REVALIDATE, tags: ["programs", programTag(slug)] },
  });
});

/** One published program, read fresh (`getPublishedProgram`); null when missing or a draft. */
export const getPublishedProgram = cache(async (slug: string) => {
  if (!SLUG.test(slug)) return null;
  const data = await apiOrNull<ProgramPage>(path(slug), { anonymous: true });
  return data?.program ?? null;
});

/** The homepage hero slides and featured cards, resolved from the admin's settings. */
export const getHomepage = cache(() =>
  api<{ spotlights: Spotlight[]; featured: Program[] }>("/api/v1/home", { anonymous: true }),
);

/** Published programs with their last edit, for the sitemap. */
export async function getSitemapPrograms() {
  const rows = await api<{ slug: string; updatedAt: string }[]>("/api/v1/sitemap/programs", {
    anonymous: true,
  });
  return rows.map((row) => ({ slug: row.slug, updatedAt: new Date(row.updatedAt) }));
}

/**
 * Draft preview for the hackathon's team (`GET /previews/{id}`): any status, winners always.
 * Null when the visitor has no console access to it (or it doesn't exist).
 */
export async function getProgramPreview(hackathonId: string) {
  return apiOrNull<{
    program: Program;
    more: Program[];
    people: PublicPerson[];
    winners: PublicWinner[];
    resultsPublished: boolean;
    organizationId: string;
  }>(`/api/v1/previews/${encodeURIComponent(hackathonId)}`);
}

/** The program's `.ics` file as the API renders it, cached like the original route. */
export async function getProgramCalendar(slug: string) {
  if (!SLUG.test(slug)) return null;
  const response = await apiRequest(`${path(slug)}/calendar.ics`, {
    anonymous: true,
    next: { revalidate: PROGRAM_PAGE_REVALIDATE, tags: ["programs", programTag(slug)] },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Calendar request failed (${response.status})`);
  return response.text();
}

export type ReferralLeaderboard = {
  program: { title: string; slug: string };
  leaderboard: { label: string; registrations: number; clicks: number }[];
};

/** An event's public referral leaderboard (refreshed every minute); null unless published. */
export const getReferralLeaderboard = cache(async (slug: string) => {
  if (!SLUG.test(slug)) return null;
  return apiOrNull<ReferralLeaderboard>(`${path(slug)}/referrals`, {
    anonymous: true,
    next: { revalidate: 60, tags: ["programs", programTag(slug)] },
  });
});
