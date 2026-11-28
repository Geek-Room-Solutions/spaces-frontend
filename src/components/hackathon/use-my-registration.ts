"use client";

import { useSession } from "@/lib/auth-client";
import { useEffect, useState } from "react";

import type { MyRegistration } from "@/types/program";

import { createRegistrationRequest } from "./registration-request";

// Shared by the hero, sidebar and mobile bar only while the request is pending.
const fetchMine = createRegistrationRequest(fetch);

type RegistrationState = { key: string | null; data: MyRegistration | null };

/** Live state for `slug` and the current database-backed auth session, once loaded. */
export function useMyRegistration(slug: string) {
  const { data: session, isPending, error } = useSession();
  const isLoaded = !isPending && !error;
  const userId = session?.user.id;
  const sessionId = session?.session.id;
  const identity = JSON.stringify([userId ?? null, sessionId ?? null]);
  const key = isLoaded ? JSON.stringify([identity, slug]) : null;
  const [mine, setMine] = useState<RegistrationState>({ key, data: null });
  // Forget on render, not after fetching: A → B → A must not revive A's old data.
  if (mine.key !== key) setMine({ key, data: null });
  useEffect(() => {
    if (!isLoaded) return;
    let live = true;
    fetchMine(identity, slug).then((data) => {
      if (live) setMine((current) => (current.key === key ? { key, data } : current));
    });
    return () => {
      live = false;
    };
  }, [isLoaded, identity, key, slug]);
  // Effects run after render: do not expose the last user's result in that gap.
  return isLoaded && mine.key === key ? mine.data : null;
}
