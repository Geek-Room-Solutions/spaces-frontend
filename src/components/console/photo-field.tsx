"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { initials } from "@/components/console/participant-profile";
import { uploadPersonImageAction } from "@/server/console/actions/collections";

/**
 * Photo picker for judges, mentors and contacts: uploads straight away and keeps the stored
 * URL in a hidden `image` field that the person form posts. Clearing it removes the photo.
 */
export function PhotoField({
  hackathonId,
  defaultValue,
  name,
}: {
  hackathonId: string;
  defaultValue?: string | null;
  /** The person's name, for the placeholder initials. */
  name?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // A form reset (after adding someone) clears the picked photo too.
  useEffect(() => {
    const form = root.current?.closest("form");
    const reset = () => {
      setUrl(defaultValue ?? "");
      setError("");
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);

  async function upload(picked: File) {
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.set("hackathonId", hackathonId);
      data.set("file", picked);
      const res = await uploadPersonImageAction(data);
      if (res.url) setUrl(res.url);
      else setError(res.error ?? "Upload failed. Please try again.");
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }

  const changed = () =>
    root.current?.closest("form")?.dispatchEvent(new Event("input", { bubbles: true }));

  return (
    <div ref={root} className="flex items-center gap-4">
      <input type="hidden" name="image" value={url} />
      <button
        type="button"
        onClick={() => file.current?.click()}
        disabled={busy}
        className="group border-line-strong bg-ink-3 hover:border-orange/60 relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border transition-colors"
        aria-label={url ? "Change photo" : "Upload photo"}
      >
        {url ? (
          // Stored photos are served from the uploads CDN.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="size-full object-cover" />
        ) : (
          <span className="text-subtle font-mono text-lg">{name ? initials(name) : ""}</span>
        )}
        <span className="bg-ink/60 absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover:opacity-100">
          {busy ? (
            <Loader2 className="text-paper size-5 animate-spin" />
          ) : (
            <Camera className="text-paper size-5" />
          )}
        </span>
      </button>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => file.current?.click()}
            className="border-line-strong text-paper hover:bg-ink-3 inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
            {busy ? "Uploading…" : url ? "Change photo" : "Upload photo"}
          </button>
          {url ? (
            <button
              type="button"
              onClick={() => {
                setUrl("");
                changed();
              }}
              className="border-line text-subtle inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[13px] transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
            >
              <Trash2 className="size-3.5" /> Remove
            </button>
          ) : null}
        </div>
        <p className="text-subtle text-xs">
          {error ? (
            <span role="alert" className="text-red-400">
              {error}
            </span>
          ) : (
            "Square works best. PNG, JPG or WebP, up to 4 MB."
          )}
        </p>
      </div>
      {/* Not named: the picked file never posts with the person form. */}
      <input
        ref={file}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) void upload(picked).then(changed);
        }}
      />
    </div>
  );
}
