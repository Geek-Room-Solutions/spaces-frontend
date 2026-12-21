import "server-only";

import { cache } from "react";

import { api, apiOrNull } from "./client";

export type BuilderEvent = {
  slug: string;
  title: string;
  banner: string;
  startDate: string;
  endDate: string;
  role: "participant" | "judge" | "mentor";
  team?: string;
  project?: string;
  /** The project's showcase page id, once the event's results are out. */
  projectId?: string;
  submitted: boolean;
  wins: string[];
  certificate?: string;
};

export type BuilderBadge = { key: string; label: string; description: string };

export type BuilderProfile = {
  handle: string;
  name: string;
  image: string;
  bio: string;
  headline: string;
  city: string;
  country: string;
  skills: string[];
  links: Partial<Record<"github" | "linkedin" | "portfolio" | "twitter", string>>;
  memberSince: string;
  events: BuilderEvent[];
  badges: BuilderBadge[];
  stats: { events: number; projects: number; wins: number; certificates: number; streak: number };
};

const HANDLE = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/i;

/** A public builder profile (refreshed every 2 minutes); null when missing or hidden. */
export const getBuilder = cache(async (handle: string) => {
  if (!HANDLE.test(handle)) return null;
  return apiOrNull<BuilderProfile>(`/api/v1/builders/${encodeURIComponent(handle.toLowerCase())}`, {
    anonymous: true,
    next: { revalidate: 120, tags: [`builder:${handle.toLowerCase()}`] },
  });
});

export type PublicProfileSettings = {
  handle: string;
  bio: string;
  public: boolean;
  whatsappOptIn: boolean;
};

/** The signed-in builder's public-profile settings. */
export const getPublicProfileSettings = cache(() =>
  api<PublicProfileSettings>("/api/v1/me/public-profile"),
);
