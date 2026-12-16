import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { api } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import { toAppUser, type ApiUser, type AppUser, type Membership } from "@/lib/api/users";
import { safeRedirect } from "@/lib/safe-redirect";

export type Session = {
  session: { id: string };
  user: AppUser;
  isPlatformAdmin: boolean;
  isSuperAdmin: boolean;
  /** Active organization memberships, for nav and the host page. */
  memberships: Membership[];
};

type ApiSession = Omit<Session, "user"> & { user: ApiUser };

/** Better Auth's cookie (`__Secure-` prefixed on HTTPS). */
const hasSessionCookie = (names: string[]) =>
  names.some(
    (name) => name === "better-auth.session_token" || name.endsWith("-better-auth.session_token"),
  );

/**
 * Request-scoped: the API resolves the opaque cookie to a verified, enrolled app user
 * (`GET /api/v1/me/session`), or null. Visitors without a session cookie skip the call.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const jar = await cookies();
  if (!hasSessionCookie(jar.getAll().map((c) => c.name))) return null;
  let data: ApiSession | null;
  try {
    data = await api<ApiSession | null>("/api/v1/me/session");
  } catch (error) {
    if (isApiError(error) && error.status === 401) return null;
    throw error;
  }
  if (!data) return null;
  return { ...data, memberships: data.memberships ?? [], user: toAppUser(data.user) };
});

export async function requireSession(redirectTo: string) {
  const session = await getSession();
  const next = encodeURIComponent(safeRedirect(redirectTo));
  if (!session) redirect(`/auth?redirect=${next}`);
  // Everyone, new or existing, finishes the one-time onboarding before using signed-in pages.
  if (!session.user.onboardedAt) redirect(`/welcome?next=${next}`);
  return session;
}
