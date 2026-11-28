import { z } from "zod";

import type { Program } from "@/types/program";

import { currentPrograms } from "./explore";
import { isOpen } from "./programs";
import { formatNumber } from "./utils";

const chip = z.object({
  show: z.boolean(),
  /** Empty = worked out from the spotlight event. */
  value: z.string().trim().max(24),
  label: z.string().trim().min(1).max(40),
});

/** What platform admins control on the homepage. Validated on every read and write. */
export const homepageSchema = z.object({
  spotlight: z.object({
    mode: z.enum(["auto", "manual"]),
    hackathonId: z.string().max(64).nullable(),
  }),
  teamsChip: chip,
  prizeChip: chip,
  featured: z.object({
    mode: z.enum(["auto", "manual"]),
    ids: z.array(z.string().max(64)).max(24),
    count: z.number().int().min(1).max(12),
  }),
});

export type HomepageConfig = z.infer<typeof homepageSchema>;

export const DEFAULT_HOMEPAGE: HomepageConfig = {
  spotlight: { mode: "auto", hackathonId: null },
  teamsChip: { show: true, value: "1000+", label: "teams registered" },
  prizeChip: { show: true, value: "", label: "in prizes" },
  featured: { mode: "auto", ids: [], count: 8 },
};

/** A stored value, or the defaults when it's missing or no longer valid. */
export function parseHomepage(value: unknown): HomepageConfig {
  const parsed = homepageSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_HOMEPAGE;
}

export type Chip = { value: string; label: string };

/** One slide of the hero spotlight: an event and the two facts floating beside its banner. */
export type Spotlight = { program: Program; teamsChip: Chip | null; prizeChip: Chip | null };

/** Most slides the automatic spotlight rotates through. */
export const MAX_SPOTLIGHTS = 6;

/** Registered plus carried-over participants, the same total the event page shows. */
function teamsTotal(p: Program) {
  return (p.participants ?? 0) + (p.registered ?? 0);
}

/**
 * The automatic spotlight: every live or upcoming featured event, in display order, or the first
 * program when none is featured.
 */
function autoSpotlights(programs: Program[], now: Date) {
  const featured = programs.filter((p) => p.featured && isOpen(p, now));
  return featured.length
    ? featured.slice(0, MAX_SPOTLIGHTS)
    : currentPrograms(programs, now).slice(0, 1);
}

/**
 * Turns the config into what the homepage renders. `programs` must be the published list (in
 * display order); anything the config names that isn't in it (unpublished, deleted) is skipped.
 */
export function resolveHomepage(programs: Program[], config: HomepageConfig, now = new Date()) {
  const byId = new Map(programs.filter((p) => p.id).map((p) => [p.id!, p]));

  const picked =
    config.spotlight.mode === "manual" && config.spotlight.hackathonId
      ? byId.get(config.spotlight.hackathonId)
      : undefined;
  const events = picked ? [picked] : autoSpotlights(programs, now);
  // A typed chip value describes one event, so it only applies when a single event is shown.
  const single = events.length === 1;

  const chipsFor = (p: Program) => {
    const teamsValue =
      (single && config.teamsChip.value) || (teamsTotal(p) > 0 ? formatNumber(teamsTotal(p)) : "");
    const prizeValue = (single && config.prizeChip.value) || p.prizePool || "";
    return {
      teamsChip:
        config.teamsChip.show && teamsValue
          ? { value: teamsValue, label: config.teamsChip.label }
          : null,
      prizeChip:
        config.prizeChip.show && prizeValue
          ? { value: prizeValue, label: config.prizeChip.label }
          : null,
    };
  };
  const spotlights: Spotlight[] = events.map((program) => ({ program, ...chipsFor(program) }));

  const featured =
    config.featured.mode === "manual"
      ? config.featured.ids.flatMap((id) => byId.get(id) ?? [])
      : // Automatic mode lists only live and upcoming events, never ones that have ended.
        currentPrograms(programs, now);

  return {
    spotlights,
    /** The first slide, kept for callers that show a single event. */
    spotlight: spotlights[0]?.program,
    teamsChip: spotlights[0]?.teamsChip ?? null,
    prizeChip: spotlights[0]?.prizeChip ?? null,
    featured: featured.slice(0, config.featured.count),
  };
}
