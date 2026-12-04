import "server-only";

import { cache } from "react";

import type { FormField, FormResponse } from "@/lib/forms";
import type { RegistrationTarget } from "@/lib/programs";
import type { Program } from "@/types/program";

import { apiOrNull } from "./client";

/** `GET /api/v1/programs/{slug}/form`: a published form event, its questions and my response. */
export type EventForm = {
  program: Program;
  target: RegistrationTarget;
  fields: FormField[];
  signedIn: boolean;
  allowsResponseEdits: boolean;
  /** The signed-in builder's own response, without their account details. */
  response: FormResponse | null;
};

/** The entry form of a published form event; null when there is none (or it isn't published). */
export const getEventForm = cache((slug: string) =>
  apiOrNull<EventForm>(`/api/v1/programs/${encodeURIComponent(slug)}/form`),
);
