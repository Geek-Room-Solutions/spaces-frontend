"use client";

import { useCallback, useEffect, useState } from "react";

import { doomsdayPassUrl } from "@/lib/doomsday";

export type DoomsdayPassState =
  | { status: "loading" }
  | { status: "ready"; blob: Blob; url: string }
  | { status: "error"; message: string };

const FALLBACK = "We couldn't load your pass. Please try again.";

/**
 * Fetches the holder's pass once. The route answers 401/404/410 with a short sentence meant for
 * people ("Sign in to get your pass."), so that is shown as is; anything else gets the fallback.
 */
async function loadPass(slug: string, signal: AbortSignal): Promise<Blob> {
  const res = await fetch(doomsdayPassUrl(slug), { cache: "no-store", signal });
  if (!res.ok) {
    const plain = res.headers.get("content-type")?.startsWith("text/plain");
    const text = res.status < 500 && plain ? (await res.text()).trim() : "";
    throw new Error(text && text.length <= 160 ? text : FALLBACK);
  }
  const blob = await res.blob();
  if (!blob.type.startsWith("image/")) throw new Error(FALLBACK);
  return blob;
}

/**
 * The signed-in holder's Doomsday pass for one event, rendered once and kept as a blob, so the
 * preview, the download and the share sheet all use the same image without rendering it again.
 */
export function useDoomsdayPass(slug: string, enabled: boolean) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DoomsdayPassState>({ status: "loading" });

  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    let url: string | null = null;
    setState({ status: "loading" });
    loadPass(slug, ctrl.signal).then(
      (blob) => {
        if (ctrl.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setState({ status: "ready", blob, url });
      },
      (err: unknown) => {
        if (ctrl.signal.aborted) return;
        setState({ status: "error", message: err instanceof Error ? err.message : FALLBACK });
      },
    );
    return () => {
      ctrl.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [slug, enabled, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}

/** Saves a loaded pass under the given file name. */
export function savePass(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** The pass as a file the device's share sheet accepts, or null where sharing files isn't supported. */
export function shareablePass(blob: Blob, filename: string): File | null {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return null;
  const file = new File([blob], filename, { type: blob.type || "image/png" });
  try {
    return navigator.canShare({ files: [file] }) ? file : null;
  } catch {
    return null;
  }
}
