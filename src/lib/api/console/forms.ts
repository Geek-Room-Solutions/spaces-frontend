import "server-only";

import type { FormField, FormResponse, Respondent } from "@/lib/forms";

import { consoleGet, consoleGetOrRestricted, eventPagePath } from "./read";
import type { EventPage } from "./types";

/** `GET …/form`: the builder, plus the counts that decide whether entry can switch modes. */
export type FormBuilderPage = EventPage & {
  fields: FormField[];
  registrations: number;
  responses: number;
};

/** `GET …/form/responses?q&page`: one page of responses, newest first. */
export type FormResponsesPage = EventPage & {
  responses: { id: string; submittedAt: Date; user: Respondent }[];
  total: number;
  page: number;
  pageSize: number;
  questions: number;
};

/**
 * `GET …/form/responses/{id}`: one response with the respondent, and `fields`: the questions
 * an organizer edits it against (those it answered, as asked, then questions added since).
 */
export type FormResponsePage = EventPage & {
  response: Omit<FormResponse, "submittedAt" | "editedAt"> & {
    submittedAt: Date;
    editedAt: Date | null;
    user: Respondent;
  };
  fields: FormField[];
};

const signIn = (orgId: string, hackathonId: string, sub: string) =>
  `/organizer/${orgId}/events/${hackathonId}${sub}`;

export function getFormBuilder(orgId: string, hackathonId: string) {
  return consoleGet<FormBuilderPage>(eventPagePath(orgId, hackathonId, "/form"), {
    signIn: signIn(orgId, hackathonId, "/form"),
  });
}

/** Null when the viewer lacks the participants responsibility (responses hold contact details). */
export function getFormResponses(
  orgId: string,
  hackathonId: string,
  query: { q?: string; page?: string },
) {
  return consoleGetOrRestricted<FormResponsesPage>(
    eventPagePath(orgId, hackathonId, "/form/responses"),
    {
      signIn: signIn(orgId, hackathonId, "/form/responses"),
      query: { ...(query.q ? { q: query.q } : {}), ...(query.page ? { page: query.page } : {}) },
    },
  );
}

export function getFormResponse(orgId: string, hackathonId: string, responseId: string) {
  return consoleGetOrRestricted<FormResponsePage>(
    eventPagePath(orgId, hackathonId, `/form/responses/${encodeURIComponent(responseId)}`),
    { signIn: signIn(orgId, hackathonId, `/form/responses/${responseId}`) },
  );
}
