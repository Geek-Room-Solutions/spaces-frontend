"use client";

import { ExternalLink, FileText, Loader2, UploadCloud } from "lucide-react";
import { startTransition, useActionState, useRef, useState, type DragEvent } from "react";

import type { FormState } from "@/components/forms/action-form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const MAX_BYTES = 5 * 1024 * 1024;

/** Drop or pick a PDF and it uploads straight away; an uploaded resume shows as a file row. */
export function ResumeUpload({ action, viewUrl }: { action: Action; viewUrl: string | null }) {
  const [state, run, pending] = useActionState<FormState, FormData>(action, {});
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const upload = (file: File) => {
    setLocalError(null);
    if (file.type !== "application/pdf") return setLocalError("Upload your resume as a PDF.");
    if (file.size > MAX_BYTES) return setLocalError("Keep the PDF under 5 MB.");
    const data = new FormData();
    data.set("file", file);
    startTransition(() => run(data));
  };

  const remove = () => {
    if (!window.confirm("Remove your resume? Organizers will no longer be able to open it."))
      return;
    const data = new FormData();
    data.set("clear", "1");
    startTransition(() => run(data));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  };

  const error = localError ?? state.error;
  const picker = (
    <input
      ref={input}
      type="file"
      accept="application/pdf"
      aria-label="Resume PDF"
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) upload(file);
      }}
    />
  );

  return (
    <div>
      {viewUrl ? (
        <div className="border-line bg-ink flex flex-wrap items-center gap-4 rounded-2xl border p-4">
          <span className="bg-orange-soft text-orange grid size-11 shrink-0 place-items-center rounded-xl">
            <FileText className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-paper text-sm font-medium">Resume.pdf</p>
            <p className="text-subtle text-xs">Shared with organizers of programs you join</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={viewUrl}
              target="_blank"
              rel="noopener"
              className="text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors"
            >
              View <ExternalLink className="size-3.5" />
            </a>
            <Button
              type="button"
              variant="subtle"
              size="sm"
              disabled={pending}
              onClick={() => input.current?.click()}
            >
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
              Replace
            </Button>
            <Button
              type="button"
              variant="link"
              disabled={pending}
              onClick={remove}
              className="text-subtle px-2 text-[13px] hover:text-red-600 dark:hover:text-red-300"
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "group flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors outline-none",
            "focus-visible:border-orange/60",
            dragging
              ? "border-orange bg-orange-soft"
              : "border-line-strong hover:border-orange/50 hover:bg-ink-3/40",
          )}
        >
          <span className="bg-ink-3 text-muted group-hover:text-orange grid size-12 place-items-center rounded-full transition-colors">
            {pending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <UploadCloud className="size-5" />
            )}
          </span>
          <span>
            <span className="text-paper block text-sm font-medium">
              {pending ? "Uploading…" : "Drop your resume here, or click to browse"}
            </span>
            <span className="text-subtle mt-1 block text-xs">PDF, up to 5 MB</span>
          </span>
        </button>
      )}
      {picker}
      {error ? (
        <p role="alert" className="mt-3 text-[13px] text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : state.ok && state.message ? (
        <p role="status" className="text-success mt-3 text-[13px]">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
