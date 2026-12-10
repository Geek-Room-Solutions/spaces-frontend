import type { ComponentType } from "react";

import { BombayHacksView } from "@/components/bombay-hacks/bombay-hacks-view";
import { BOMBAY_HACKS_SLUG } from "@/content/bombay-hacks";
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
};

export function partnerLanding(slug: string): ComponentType<PartnerLandingProps> | null {
  return LANDINGS[slug] ?? null;
}
