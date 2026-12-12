import "server-only";

import { createHash } from "node:crypto";

import { inferathonRound2 } from "./infer-a-thon-round-2";
import type { PrivateRoundResults, PrivateTeamResult } from "./types";

export type { PrivateRoundResults, PrivateTeamResult } from "./types";

const BY_SLUG: Record<string, PrivateRoundResults> = { [inferathonRound2.slug]: inferathonRound2 };

const hash = (email: string) =>
  createHash("sha256").update(email.trim().toLowerCase()).digest("hex");

/**
 * The published round results for an event, narrowed to the rows of one builder's team: those
 * listing the builder's email or a teammate's. Null when the event has none.
 */
export function teamRoundResults(
  slug: string,
  emails: string[],
): { round: PrivateRoundResults; mine: PrivateTeamResult[] } | null {
  const round = BY_SLUG[slug];
  if (!round) return null;
  const ours = new Set(emails.filter(Boolean).map(hash));
  return { round, mine: round.teams.filter((t) => t.contacts.some((c) => ours.has(c))) };
}
