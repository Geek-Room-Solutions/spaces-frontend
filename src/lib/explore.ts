import type { Program, ProgramCategory, ProgramMode } from "@/types/program";

import { toDate } from "./dates";
import { placeLabel } from "./location";
import {
  CATEGORY_LABELS,
  getProgramStatus,
  getRegistrationTarget,
  registrationClosesAt,
} from "./programs";

/** Filters on /hackathons. Everything comes from the URL, so links can be shared. */

export const EXPLORE_STATUSES = [
  { value: "all", label: "All" },
  { value: "open", label: "Open for registration" },
  { value: "live", label: "Live now" },
  { value: "upcoming", label: "Upcoming" },
] as const;

export const EXPLORE_MODES = [
  { value: "online", label: "Online" },
  { value: "offline", label: "In person" },
  { value: "hybrid", label: "Hybrid" },
] as const satisfies readonly { value: ProgramMode; label: string }[];

export const EXPLORE_ENTRY = [
  { value: "team", label: "Teams" },
  { value: "individual", label: "Individual" },
] as const;

export const EXPLORE_SORTS = [
  { value: "closing", label: "Closing soon" },
  { value: "starting", label: "Starting soon" },
  { value: "newest", label: "Recently added" },
  { value: "popular", label: "Most registered" },
] as const;

export const EXPLORE_TYPES = (Object.keys(CATEGORY_LABELS) as ProgramCategory[]).map((value) => ({
  value,
  label: CATEGORY_LABELS[value],
}));

type ValueOf<T extends readonly { value: string }[]> = T[number]["value"];

export type ExploreFilters = {
  status: ValueOf<typeof EXPLORE_STATUSES>;
  mode?: ValueOf<typeof EXPLORE_MODES>;
  type?: ProgramCategory;
  entry?: ValueOf<typeof EXPLORE_ENTRY>;
  sort: ValueOf<typeof EXPLORE_SORTS>;
  q: string;
};

function pick<T extends readonly { value: string }[]>(list: T, raw: unknown) {
  return list.find((o) => o.value === raw)?.value as ValueOf<T> | undefined;
}

/** Search params → filters; anything unknown falls back to the default. */
export function parseExploreFilters(params: Record<string, string | string[] | undefined>) {
  const one = (key: string) => {
    const v = params[key];
    return Array.isArray(v) ? v[0] : v;
  };
  return {
    status: pick(EXPLORE_STATUSES, one("status")) ?? "all",
    mode: pick(EXPLORE_MODES, one("mode")),
    type: pick(EXPLORE_TYPES, one("type")),
    entry: pick(EXPLORE_ENTRY, one("entry")),
    sort: pick(EXPLORE_SORTS, one("sort")) ?? "closing",
    q: (one("q") ?? "").trim().slice(0, 80),
  } satisfies ExploreFilters;
}

/** Live and upcoming programs only; past editions live on the main site. */
export function currentPrograms(programs: Program[], now = new Date()) {
  return programs.filter((p) => getProgramStatus(p, now) !== "ended");
}

export function matchesStatus(p: Program, status: ExploreFilters["status"], now = new Date()) {
  if (status === "all") return true;
  if (status === "open") return getRegistrationTarget(p, now).kind !== "closed";
  return getProgramStatus(p, now) === status;
}

const entryOf = (p: Program) => (p.participation === "individual" ? "individual" : "team");

export function applyExploreFilters(list: Program[], f: ExploreFilters, now = new Date()) {
  const q = f.q.toLowerCase();
  const out = list.filter(
    (p) =>
      matchesStatus(p, f.status, now) &&
      (!f.mode || p.mode === f.mode) &&
      (!f.type || p.categories.includes(f.type)) &&
      (!f.entry || entryOf(p) === f.entry) &&
      (!q ||
        [p.title, p.tagline, p.organizer, p.venue, placeLabel(p), p.region ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );

  const time = (iso: string) => toDate(iso).getTime();
  // Programs that still take registrations come before ones that don't, whatever the sort.
  const closed = (p: Program) => (getRegistrationTarget(p, now).kind === "closed" ? 1 : 0);
  const by: Record<ExploreFilters["sort"], (a: Program, b: Program) => number> = {
    closing: (a, b) => registrationClosesAt(a).getTime() - registrationClosesAt(b).getTime(),
    starting: (a, b) => time(a.startDate) - time(b.startDate),
    newest: (a, b) => time(b.startDate) - time(a.startDate),
    popular: (a, b) =>
      (b.participants ?? 0) + (b.registered ?? 0) - ((a.participants ?? 0) + (a.registered ?? 0)),
  };
  return out.sort((a, b) => closed(a) - closed(b) || by[f.sort](a, b));
}

/** How many filters beyond the defaults are applied (for "Clear filters"). */
export function activeExploreFilters(f: ExploreFilters) {
  return [f.status !== "all", f.mode, f.type, f.entry, f.q].filter(Boolean).length;
}

/** Query string for `f` with `patch` applied, leaving defaults out of the URL. */
export function exploreHref(f: ExploreFilters, patch: Partial<ExploreFilters> = {}) {
  const next = { ...f, ...patch };
  const sp = new URLSearchParams();
  if (next.status !== "all") sp.set("status", next.status);
  if (next.mode) sp.set("mode", next.mode);
  if (next.type) sp.set("type", next.type);
  if (next.entry) sp.set("entry", next.entry);
  if (next.q) sp.set("q", next.q);
  if (next.sort !== "closing") sp.set("sort", next.sort);
  const qs = sp.toString();
  return qs ? `/hackathons?${qs}` : "/hackathons";
}
