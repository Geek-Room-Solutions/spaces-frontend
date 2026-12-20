"use client";

import { AlertTriangle, Download, LoaderCircle, RotateCw, Share2 } from "lucide-react";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import { type DoomsdayPassState, savePass, shareablePass } from "./use-doomsday-pass";

const GREEN = "#2ee07e";

/** The pass image at 16:9, with a skeleton while it renders and a retry if it fails. */
export function DoomsdayPassPreview({
  state,
  retry,
  alt,
  className,
}: {
  state: DoomsdayPassState;
  retry: () => void;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[rgb(46_224_126/0.2)] bg-black/40",
        className,
      )}
      aria-busy={state.status === "loading"}
    >
      {state.status === "ready" ? (
        // eslint-disable-next-line @next/next/no-img-element -- a per-user PNG held as a blob URL
        <img
          src={state.url}
          alt={alt}
          width={1200}
          height={675}
          className="size-full object-cover"
        />
      ) : null}

      {state.status === "loading" ? (
        <div className="absolute inset-0 grid place-items-center">
          <div className="absolute inset-0 animate-pulse bg-[linear-gradient(110deg,rgb(46_224_126/0.04),rgb(46_224_126/0.12),rgb(46_224_126/0.04))]" />
          <span className="relative flex items-center gap-2 text-sm text-[#e4ece6]/75">
            <LoaderCircle className="size-4 animate-spin" style={{ color: GREEN }} />
            Printing your pass…
          </span>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <AlertTriangle className="size-6 text-[#f5b941]" aria-hidden="true" />
          <p className="max-w-sm text-sm text-[#e4ece6]/85">{state.message}</p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 rounded-full border border-[rgb(46_224_126/0.4)] px-4 py-1.5 text-[13px] font-semibold text-[#e4ece6] hover:bg-[rgb(46_224_126/0.1)]"
          >
            <RotateCw className="size-3.5" /> Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Download, plus the device's share sheet with the image attached where it is supported
 * (most phones), so the pass can go straight to LinkedIn, Instagram or WhatsApp.
 */
export function DoomsdayPassButtons({
  state,
  filename,
  shareText,
  size = "md",
}: {
  state: DoomsdayPassState;
  filename: string;
  shareText: string;
  size?: "sm" | "md";
}) {
  const ready = state.status === "ready" ? state : null;
  const file = useMemo(
    () => (ready ? shareablePass(ready.blob, filename) : null),
    [ready, filename],
  );
  const [sharing, setSharing] = useState(false);
  const pad = size === "sm" ? "px-3.5 py-1.5 text-[13px]" : "px-4 py-2 text-sm";

  async function share() {
    if (!ready || !file) return;
    setSharing(true);
    try {
      await navigator.share({ files: [file], text: shareText });
    } catch (err) {
      // Closing the share sheet is not an error; anything else falls back to saving the file.
      if (!(err instanceof DOMException && err.name === "AbortError"))
        savePass(ready.url, filename);
    } finally {
      setSharing(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={!ready}
        onClick={() => ready && savePass(ready.url, filename)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full bg-[#2ee07e] font-semibold text-[#03140a] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
          pad,
        )}
      >
        {state.status === "loading" ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="size-4" aria-hidden="true" />
        )}
        Download pass
      </button>
      {file ? (
        <button
          type="button"
          disabled={sharing}
          onClick={share}
          className={cn(
            "text-paper border-line-strong inline-flex items-center gap-2 rounded-full border font-semibold disabled:opacity-60",
            pad,
          )}
        >
          <Share2 className="size-4" aria-hidden="true" /> Share image
        </button>
      ) : null}
    </>
  );
}
