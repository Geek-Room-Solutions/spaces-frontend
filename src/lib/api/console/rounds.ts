import "server-only";

import type { FormField, FormResponse, Respondent } from "@/lib/forms";

import { consoleGet, consoleGetOrRestricted, eventPagePath } from "./read";
import type { EventPage } from "./types";

/** A round (a phase that takes forms) as the console reads it. */
export type ConsoleRound = {
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  elimination: boolean;
  position: number;
  resultsPublishedAt: Date | null;
};

/**
 * A round form. `opensAt`/`closesAt` are the organizer's own window (null: the round's
 * dates); `windowStart`/`windowEnd` the window that applies (ISO strings: reviveDates only
 * turns *At/*Date keys into dates).
 */
export type ConsoleRoundForm = {
  id: string;
  phaseId: string;
  title: string;
  description: string;
  required: boolean;
  opensAt: Date | null;
  closesAt: Date | null;
  windowStart: string;
  windowEnd: string;
  position: number;
  questions: number;
  responses: number;
};

/** `GET …/rounds`: every round with its forms, entries and decisions. */
export type RoundsPage = EventPage & {
  rounds: (ConsoleRound & {
    forms: ConsoleRoundForm[];
    counts: { entries: number; shortlisted: number; waitlisted: number; rejected: number };
  })[];
};

/** `GET …/rounds/forms/{formId}`: the form builder. */
export type RoundFormBuilderPage = EventPage & {
  round: ConsoleRound;
  form: ConsoleRoundForm;
  fields: FormField[];
};

type ConsoleResponse = Omit<FormResponse, "submittedAt" | "updatedAt" | "editedAt"> & {
  submittedAt: Date;
  updatedAt: Date;
  editedAt: Date | null;
};

/** `GET …/rounds/forms/{formId}/responses?q&page`: one page of a form's responses. */
export type RoundResponsesPage = EventPage & {
  round: ConsoleRound;
  form: ConsoleRoundForm;
  responses: {
    id: string;
    submittedAt: Date;
    updatedAt: Date;
    teamName: string | null;
    submittedBy: Respondent | null;
  }[];
  total: number;
  page: number;
  pageSize: number;
};

/**
 * `GET …/rounds/forms/{formId}/responses/{id}`: one response, and `fields`, the questions an
 * organizer edits it against (those it answered as they were asked, then questions added since).
 */
export type RoundResponsePage = EventPage & {
  round: ConsoleRound;
  form: ConsoleRoundForm;
  response: ConsoleResponse;
  fields: FormField[];
};

const signIn = (orgId: string, hackathonId: string, sub: string) =>
  `/organizer/${orgId}/events/${hackathonId}${sub}`;

export function getRoundsPage(orgId: string, hackathonId: string) {
  return consoleGet<RoundsPage>(eventPagePath(orgId, hackathonId, "/rounds"), {
    signIn: signIn(orgId, hackathonId, "/rounds"),
  });
}

export function getRoundFormBuilder(orgId: string, hackathonId: string, formId: string) {
  const sub = `/rounds/forms/${encodeURIComponent(formId)}`;
  return consoleGet<RoundFormBuilderPage>(eventPagePath(orgId, hackathonId, sub), {
    signIn: signIn(orgId, hackathonId, sub),
  });
}

/** Null when the viewer lacks the participants responsibility (responses hold contact details). */
export function getRoundResponses(
  orgId: string,
  hackathonId: string,
  formId: string,
  query: { q?: string; page?: string },
) {
  const sub = `/rounds/forms/${encodeURIComponent(formId)}/responses`;
  return consoleGetOrRestricted<RoundResponsesPage>(eventPagePath(orgId, hackathonId, sub), {
    signIn: signIn(orgId, hackathonId, sub),
    query: { ...(query.q ? { q: query.q } : {}), ...(query.page ? { page: query.page } : {}) },
  });
}

export function getRoundResponse(
  orgId: string,
  hackathonId: string,
  formId: string,
  responseId: string,
) {
  const sub = `/rounds/forms/${encodeURIComponent(formId)}/responses/${encodeURIComponent(responseId)}`;
  return consoleGetOrRestricted<RoundResponsePage>(eventPagePath(orgId, hackathonId, sub), {
    signIn: signIn(orgId, hackathonId, sub),
  });
}
