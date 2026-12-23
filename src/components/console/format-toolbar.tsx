"use client";

import { Bold, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Loader2 } from "lucide-react";
import { type ComponentProps, type RefObject, useRef, useState } from "react";

import { Textarea } from "@/components/console/ui";
import { Button } from "@/components/ui/button";
import { uploadAboutImageAction } from "@/server/console/actions/content";

/**
 * Formatting buttons for a console textarea: **bold**, _italic_, ## headings, - and 1. lists,
 * [links](https://…) and uploaded images on their own line. The text stays plain and
 * editable; the event page and emails render it (AboutText, the backend's richHTML).
 */
export function FormatToolbar({
  target,
  hackathonId,
}: {
  target: RefObject<HTMLTextAreaElement | null>;
  hackathonId: string;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  /** Replaces the selection with `text`, selects `select` (a range inside it), and tells the form. */
  function insert(text: string, select?: [number, number]) {
    const el = target.current;
    if (!el) return;
    const start = el.selectionStart;
    el.focus();
    el.setRangeText(text, start, el.selectionEnd, "end");
    if (select) el.setSelectionRange(start + select[0], start + select[1]);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /** Text on its own line(s), so image lines render as images. */
  function ownLine(text: string) {
    const el = target.current;
    if (!el) return text;
    const before = el.value.slice(0, el.selectionStart);
    const after = el.value.slice(el.selectionEnd);
    return `${before && !before.endsWith("\n") ? "\n" : ""}${text}${after && !after.startsWith("\n") ? "\n" : ""}`;
  }

  function selected(fallback: string) {
    const el = target.current;
    return el?.value.slice(el.selectionStart, el.selectionEnd).trim() || fallback;
  }

  /** Wraps the selection in `mark`, leaving the wrapped words selected. */
  function wrap(mark: string, fallback: string) {
    const label = selected(fallback);
    insert(`${mark}${label}${mark}`, [mark.length, mark.length + label.length]);
  }

  /** Starts every selected line with `prefix` (n. for numbered lists). */
  function prefixLines(prefix: (i: number) => string, fallback: string) {
    const lines = selected(fallback).split("\n");
    insert(
      ownLine(
        lines.map((l, i) => prefix(i) + l.replace(/^(#{1,3}|[-•]|\d{1,3}[.)]) +/, "")).join("\n"),
      ),
    );
  }

  function addLink() {
    const text = `[${selected("link text")}](https://)`;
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

  const tools = [
    { label: "Bold", icon: Bold, run: () => wrap("**", "bold text") },
    { label: "Italic", icon: Italic, run: () => wrap("_", "italic text") },
    { label: "Heading", icon: Heading2, run: () => prefixLines(() => "## ", "Heading") },
    { label: "Bulleted list", icon: List, run: () => prefixLines(() => "- ", "List item") },
    {
      label: "Numbered list",
      icon: ListOrdered,
      run: () => prefixLines((i) => `${i + 1}. `, "List item"),
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1">
      {tools.map(({ label, icon: Icon, run }) => (
        <Button
          key={label}
          type="button"
          variant="ghost"
          size="sm"
          title={label}
          aria-label={label}
          onClick={run}
        >
          <Icon className="size-3.5" />
        </Button>
      ))}
      <Button type="button" variant="ghost" size="sm" onClick={addLink}>
        <Link2 className="size-3.5" /> Link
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
        {uploading ? "Uploading…" : "Image"}
      </Button>
      {/* Not named: the picked file never posts with the surrounding form. */}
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
  );
}

/** A console textarea with the formatting toolbar above it (uncontrolled; posts with its form). */
export function FormattedTextarea({
  hackathonId,
  ...props
}: { hackathonId: string } & ComponentProps<"textarea">) {
  const area = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="space-y-2">
      <FormatToolbar target={area} hackathonId={hackathonId} />
      <Textarea ref={area} {...props} />
    </div>
  );
}
