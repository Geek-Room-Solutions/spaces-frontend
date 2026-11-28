"use client";

import { useEffect } from "react";

/**
 * Counts one view per browser session and remembers a `?ref=` code so the
 * registration can be attributed to the referral link that brought the builder in.
 */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    const key = `gr:viewed:${slug}`;
    let seen = false;
    try {
      seen = sessionStorage.getItem(key) === "1";
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage can be blocked; counting the view anyway is fine.
    }
    if (seen && !ref) return;
    const body = JSON.stringify({ ref });
    if (
      !navigator.sendBeacon?.(
        `/api/v1/programs/${encodeURIComponent(slug)}/view`,
        new Blob([body], { type: "application/json" }),
      )
    ) {
      void fetch(`/api/v1/programs/${encodeURIComponent(slug)}/view`, {
        method: "POST",
        body,
        keepalive: true,
      });
    }
  }, [slug]);
  return null;
}
