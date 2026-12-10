import "server-only";

import { consoleGet, eventPagePath } from "./read";
import type {
  EventPage,
  PhaseRow,
  PrizeRow,
  RegistrationQuestionRow,
  ResourceRow,
  SideEventRow,
  SponsorRow,
  TrackRow,
} from "./types";

/** `GET /orgs/{org}/hackathons/{id}/content` (basics, branding, faqs, page, rules). */
export type ContentPage = EventPage & { organization: { id: string; name: string; slug: string } };
export type PrizesPage = EventPage & { prizes: PrizeRow[] };
export type SponsorsPage = EventPage & { sponsors: SponsorRow[]; tiers: string[] };
export type RegistrationPage = EventPage & {
  questions: RegistrationQuestionRow[];
  /** Registered, not rejected. */
  seats: number;
};
export type PhasesPage = EventPage & {
  /** A round's `forms` count (its forms are on the rounds pages). */
  phases: (PhaseRow & { forms: number })[];
  submissionsIn: Record<string, number>;
};
export type TracksPage = EventPage & { tracks: TrackRow[]; teamsOn: Record<string, number> };
export type ResourcesPage = EventPage & { items: ResourceRow[] };
export type SideEventsPage = EventPage & { items: SideEventRow[] };

type Pages = {
  "/content": ContentPage;
  "/content/prizes": PrizesPage;
  "/content/sponsors": SponsorsPage;
  "/registration": RegistrationPage;
  "/phases": PhasesPage;
  "/tracks": TracksPage;
  "/resources": ResourcesPage;
  "/events": SideEventsPage;
};

/** One content/program console page's data; 401 → sign-in, 404 → notFound(). */
export function getContentPage<K extends keyof Pages>(
  orgId: string,
  hackathonId: string,
  page: K,
): Promise<Pages[K]> {
  return consoleGet<Pages[K]>(eventPagePath(orgId, hackathonId, page), {
    signIn: `/organizer/${orgId}/events/${hackathonId}`,
  });
}
