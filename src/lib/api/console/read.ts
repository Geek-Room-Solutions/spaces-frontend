import "server-only";

import { notFound, redirect } from "next/navigation";

import { safeRedirect } from "@/lib/safe-redirect";

import { apiRequest, toError, type Query } from "../client";
import { reviveDates } from "./revive";

type ReadOptions = {
  query?: Query;
  /** Where to come back after signing in (the page's own console path). */
  signIn: string;
};

const RESTRICTED = Symbol("restricted");

async function read<T>(path: string, options: ReadOptions): Promise<T | typeof RESTRICTED> {
  const response = await apiRequest(path, { query: options.query });
  // Same answers as the original page guards: sign-in redirect, then a 404 for strangers.
  if (response.status === 401)
    redirect(`/auth?redirect=${encodeURIComponent(safeRedirect(options.signIn))}`);
  if (response.status === 404) notFound();
  if (response.status === 403) return RESTRICTED;
  if (!response.ok) throw await toError(response);
  return reviveDates<T>(await response.json());
}

/**
 * A console page read: 401 → sign-in redirect, 404 → notFound(). A 403 (missing
 * responsibility) is unexpected on pages that don't render a restricted state, so it 404s too.
 */
export async function consoleGet<T>(path: string, options: ReadOptions): Promise<T> {
  const data = await read<T>(path, options);
  if (data === RESTRICTED) notFound();
  return data;
}

/**
 * Like consoleGet, but a 403 (the viewer lacks the responsibility the page needs) resolves to
 * null so the page can render its original RestrictedSection.
 */
export async function consoleGetOrRestricted<T>(
  path: string,
  options: ReadOptions,
): Promise<T | null> {
  const data = await read<T>(path, options);
  return data === RESTRICTED ? null : data;
}

/** `/api/v1/orgs/{orgId}/hackathons/{hackathonId}{sub}` — the eventcore page reads. */
export const eventPagePath = (orgId: string, hackathonId: string, sub: string) =>
  `/api/v1/orgs/${encodeURIComponent(orgId)}/hackathons/${encodeURIComponent(hackathonId)}${sub}`;

/** `/api/v1/hackathons/{hackathonId}{sub}` — console module reads (pass `?orgId=`) and mutations. */
export const hackathonApiPath = (hackathonId: string, sub = "") =>
  `/api/v1/hackathons/${encodeURIComponent(hackathonId)}${sub}`;

/** `/api/v1/orgs/{orgId}{sub}`. */
export const orgApiPath = (orgId: string, sub = "") =>
  `/api/v1/orgs/${encodeURIComponent(orgId)}${sub}`;

/**
 * CSV/file downloads: forwards the API's answer (status, type, filename) unchanged, so the
 * site URL keeps working exactly as the original route handler did.
 */
export async function streamDownload(path: string, query?: Query): Promise<Response> {
  const upstream = await apiRequest(path, { query });
  // The original routes answered strangers (signed out included) with a plain 404 and team
  // members without the responsibility with a plain 403.
  if (upstream.status === 401 || upstream.status === 404)
    return new Response("Not found", { status: 404 });
  if (upstream.status === 403) return new Response("Forbidden", { status: 403 });
  const headers = new Headers();
  for (const name of [
    "Content-Type",
    "Content-Disposition",
    "Cache-Control",
    "Content-Length",
    "X-Robots-Tag",
    "Referrer-Policy",
  ]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
