"use client";

import { useEffect, useState } from "react";

import { useSession } from "@/lib/auth-client";

/**
 * For events with published round results: whether the signed-in builder has one (they
 * submitted, or are named on a submission), so builders who never registered still get a way
 * to their dashboard. Always false elsewhere, without a request.
 */
export function useMyResult(slug: string, enabled: boolean) {
  const { data: session } = useSession();
  const userId = session?.user.id;
  const [result, setResult] = useState<{ user: string; has: boolean } | null>(null);
  useEffect(() => {
    if (!enabled || !userId) return;
    let live = true;
    fetch(`/dashboard/${encodeURIComponent(slug)}/result`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { result: false }))
      .then(
        (d: { result?: boolean }) => live && setResult({ user: userId, has: Boolean(d.result) }),
      )
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [enabled, slug, userId]);
  return Boolean(enabled && userId && result?.user === userId && result.has);
}
