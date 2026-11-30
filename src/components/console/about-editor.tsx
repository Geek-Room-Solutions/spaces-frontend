"use client";

import { ImagePlus, Link2, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

import { Textarea } from "@/components/console/ui";
import { Button } from "@/components/ui/button";
import { uploadAboutImageAction } from "@/server/console/actions/content";

/**
 * The About textarea with helpers that insert a [link](https://…) or upload an image and
 * insert ![alt](https://…) on its own line. Everything stays plain text the organizer can edit.
 */
export function AboutEditor({
  hackathonId,
  defaultValue,
}: {
  hackathonId: string;
  defaultValue: string;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  /** Replaces the selection with `text`, selects `select` (a range inside it), and tells the form. */
  function insert(text: string, select?: [number, number]) {
    const el = area.current;
    if (!el) return;
    const start = el.selectionStart;
    el.focus();
    el.setRangeText(text, start, el.selectionEnd, "end");
    if (select) el.setSelectionRange(start + select[0], start + select[1]);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /** Text on its own line(s), so image lines render as images. */
  function ownLine(text: string) {
    const el = area.current;
    if (!el) return text;
    const before = el.value.slice(0, el.selectionStart);
    const after = el.value.slice(el.selectionEnd);
    return `${before && !before.endsWith("\n") ? "\n" : ""}${text}${after && !after.startsWith("\n") ? "\n" : ""}`;
  }

  function addLink() {
    const el = area.current;
    if (!el) return;
    const label = el.value.slice(el.selectionStart, el.selectionEnd).trim() || "link text";
    const text = `[${label}](https://)`;
    // Leave the cursor where the address goes.
    insert(text, [text.length - 1, text.length - 1]);
  }

  async function upload(picked: File) {
    setUploading(true);
    setError("");
    try {
      const data = new FormData();
      data.set("hackathonId", hackathonId);
      data.set("file", picked);
      const res = await uploadAboutImageAction(data);
      if (!res.url) {
        setError(res.error ?? "Upload failed. Please try again.");
        return;
      }
      const alt =
        picked.name
          .replace(/\.[^.]+$/, "")
          .replace(/[[\]\n]/g, " ")
          .trim() || "Image";
      insert(ownLine(`![${alt}](${res.url})`));
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={addLink}>
          <Link2 className="size-3.5" /> Add link
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={uploading}
          onClick={() => file.current?.click()}
        >
          {uploading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <ImagePlus className="size-3.5" />
          )}
          {uploading ? "Uploading…" : "Add image"}
        </Button>
        {/* Not named: the picked file never posts with the content form. */}
        <input
          ref={file}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            if (picked) void upload(picked);
          }}
        />
        {error ? (
          <span role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </span>
        ) : null}
      </div>
      <Textarea
        ref={area}
        name="overview"
        rows={16}
        defaultValue={defaultValue}
        aria-label="About"
      />
    </div>
  );
}
