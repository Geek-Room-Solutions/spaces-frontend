import "server-only";

import { cache } from "react";

import { api } from "./client";
import { toAppUser, type ApiUser, type AppUser, type Membership } from "./users";

export type EmailPreferences = {
  /** False when the server can't key preferences (missing secrets): the form is disabled. */
  configured: boolean;
  marketingEnabled: boolean;
  preferences: { scope: string; enabled: boolean; source: string }[];
};

export type Profile = {
  user: AppUser;
  memberships: Membership[];
  emailPreferences: EmailPreferences;
  /** Programs the builder is registered for, for the per-event email switches. */
  emailEvents: { id: string; title: string }[];
  /** Where the uploaded resume can be viewed, or null without one. */
  resumeUrl: string | null;
};

/** The /profile page's data (`GET /api/v1/me`). Throws ApiError 401 when signed out. */
export const getProfile = cache(async (): Promise<Profile> => {
  const data = await api<Omit<Profile, "user"> & { user: ApiUser }>("/api/v1/me");
  return { ...data, user: toAppUser(data.user) };
});
