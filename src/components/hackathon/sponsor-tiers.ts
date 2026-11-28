import type { ProgramSponsor } from "@/types/program";

/** Sponsors grouped by tier, keeping the organizer's order of first appearance. */
export function groupByTier(sponsors: ProgramSponsor[]) {
  const groups = new Map<string, ProgramSponsor[]>();
  for (const s of sponsors) {
    const tier = s.tier.trim() || "Partners";
    groups.set(tier, [...(groups.get(tier) ?? []), s]);
  }
  return [...groups].map(([tier, list]) => ({ tier, sponsors: list }));
}
