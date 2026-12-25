import "server-only";

import { cache } from "react";

import { apiOrNull } from "./client";

export type ProjectLink = {
  kind: "repo" | "demo" | "live" | "deck" | "link";
  label: string;
  url: string;
};

export type ShowcaseProject = {
  id: string;
  title: string;
  team?: string;
  track?: string;
  problem?: string;
  description?: string;
  links: ProjectLink[];
  prizes: string[];
  members: { name: string; handle?: string }[];
};

type Program = { title: string; slug: string };

const SLUG = /^[a-z0-9-]{1,80}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** An event's public project showcase (after results); null before then. */
export const getShowcase = cache(async (slug: string) => {
  if (!SLUG.test(slug)) return null;
  return apiOrNull<{ program: Program; projects: ShowcaseProject[] }>(
    `/api/v1/programs/${slug}/projects`,
    { anonymous: true, next: { revalidate: 300, tags: ["programs", `program:${slug}`] } },
  );
});

/** One project on the showcase; null when missing, hidden or before results. */
export const getShowcaseProject = cache(async (slug: string, id: string) => {
  if (!SLUG.test(slug) || !ID.test(id)) return null;
  return apiOrNull<{ program: Program; project: ShowcaseProject }>(
    `/api/v1/programs/${slug}/projects/${id}`,
    { anonymous: true, next: { revalidate: 300, tags: ["programs", `program:${slug}`] } },
  );
});

/** Whether the signed-in builder's project is shown; null when they have none. */
export const getMyShowcaseVisibility = cache(async (slug: string) => {
  if (!SLUG.test(slug)) return null;
  return apiOrNull<{ projectId: string; hidden: boolean }>(
    `/api/v1/me/programs/${slug}/project/visibility`,
  );
});

export type TeamFinder = {
  teamsOpen: boolean;
  teamMax: number;
  me: {
    registrationId: string;
    teamId?: string;
    teamName?: string;
    isLeader: boolean;
    solo: boolean;
    looking: boolean;
    pitch: string;
    recruiting: boolean;
    lookingFor: string;
  };
  builders: {
    registrationId: string;
    name: string;
    handle?: string;
    headline?: string;
    skills: string[];
    pitch?: string;
  }[];
  teams: {
    id: string;
    name: string;
    size: number;
    max: number;
    lookingFor?: string;
    track?: string;
    members: string[];
  }[];
  /** Pending requests to join the caller's team (leaders only); requesters agreed to share their email. */
  requests: {
    id: string;
    name: string;
    email: string;
    handle?: string;
    note?: string;
    createdAt: string;
  }[];
  /** Teams the caller has asked to join and not heard back from. */
  requested: string[];
};

/** The team finder board for the signed-in participant; null when it doesn't apply. */
export const getTeamFinder = cache(async (slug: string) => {
  if (!SLUG.test(slug)) return null;
  return apiOrNull<TeamFinder>(`/api/v1/me/programs/${slug}/team-finder`).catch(() => null);
});
