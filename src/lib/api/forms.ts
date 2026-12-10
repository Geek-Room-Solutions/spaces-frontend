import "server-only";

import { cache } from "react";

import type { FormField, FormResponse } from "@/lib/forms";
import type { RoundFormView, RoundProgress, RoundRef } from "@/lib/rounds";

import { apiOrNull } from "./client";

const programPath = (slug: string, sub: string) =>
  `/api/v1/me/programs/${encodeURIComponent(slug)}${sub}`;

/**
 * `GET /api/v1/me/programs/{slug}/rounds`: every round with the team's progress. Null when the
 * builder isn't registered for the program.
 */
export const getRoundProgress = cache((slug: string) =>
  apiOrNull<RoundProgress>(programPath(slug, "/rounds")),
);

/** `GET /api/v1/me/programs/{slug}/forms/{formId}`: one round form to answer. */
export type RoundFormPage = {
  program: { slug: string; title: string };
  round: RoundRef;
  form: RoundFormView;
  fields: FormField[];
  /** The team's answers so far (without who sent them). */
  response: FormResponse | null;
  canSubmit: boolean;
  /** Why the team can't answer now, when it can't. */
  blocked: string | null;
  team: { name: string; solo: boolean };
};

/** One form of the program's rounds; null when the builder isn't registered or it's not there. */
export const getRoundForm = cache((slug: string, formId: string) =>
  apiOrNull<RoundFormPage>(programPath(slug, `/forms/${encodeURIComponent(formId)}`)),
);
