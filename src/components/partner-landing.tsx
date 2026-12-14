import type { ComponentType } from "react";

import { BombayHacksView } from "@/components/bombay-hacks/bombay-hacks-view";
import { BOMBAY_HACKS_SLUG } from "@/content/bombay-hacks";
import { GraftHacksView } from "@/components/graft-hacks/graft-hacks-view";
import { GRAFT_HACKS_SLUG } from "@/content/graft-hacks";
import { FutureAgiHacksView } from "@/components/future-agi-hacks/future-agi-hacks-view";
import { FUTURE_AGI_HACKS_SLUG } from "@/content/future-agi-hacks";
import type { PublicPerson, PublicWinner } from "@/lib/api/programs";
import type { Program } from "@/types/program";

export type PartnerLandingProps = {
  program: Program;
  registrations?: number;
  more: Program[];
  winners?: PublicWinner[];
  people?: PublicPerson[];
  preview?: boolean;
};

/**
 * Events with their own branded landing, by slug. Every other event uses the standard
 * HackathonView. Both the public page and the organizer's draft preview read this.
 */
const LANDINGS: Record<string, ComponentType<PartnerLandingProps>> = {
  [BOMBAY_HACKS_SLUG]: BombayHacksView,
  [FUTURE_AGI_HACKS_SLUG]: FutureAgiHacksView,
  [GRAFT_HACKS_SLUG]: GraftHacksView,
};

export function partnerLanding(slug: string): ComponentType<PartnerLandingProps> | null {
  return LANDINGS[slug] ?? null;
}
