"use client";

import { FileUp, Upload, X } from "lucide-react";
import { useRef, useState } from "react";

import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { buttonStyles } from "@/components/ui/button";
import { parseCsv } from "@/lib/csv-parse";
import { mapImportRows, type ImportRow } from "@/lib/console/import-participants";
import { importParticipantsAction } from "@/server/console/actions/participants";

const MAX_ROWS = 2500;

/**
 * Import participants who registered somewhere else (a Luma guest export, or any CSV with
 * name and email columns). The file is read in the browser; only the mapped fields are sent.
 * Everyone becomes an approved participant; people already registered are skipped, so the
 * same file can be imported again safely.
 */
export function ImportParticipants({ hackathonId }: { hackathonId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  const read = async (file: File | undefined) => {
    setRows(null);
    setError("");
    if (!file) return;
    setFileName(file.name);
    try {
      const table = parseCsv(await file.text());
      const result = mapImportRows(table);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if (result.rows.length > MAX_ROWS) {
        setError(
          `This file has ${result.rows.length.toLocaleString("en-IN")} people. Import at most ${MAX_ROWS.toLocaleString("en-IN")} at a time: split the file and import each part.`,
        );
        return;
      }
      setRows(result.rows);
      setMatched(result.matched);
    } catch {
      setError("Couldn't read that file. Export it again as CSV and try once more.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={buttonStyles({ variant: "ghost", size: "sm" })}
        aria-haspopup="dialog"
      >
        <Upload className="size-3.5" /> Import CSV
      </button>
      <dialog
        ref={dialog}
        aria-label="Import participants"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="border-line bg-ink-2 text-paper m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Import participants</h2>
              <p className="text-muted mt-1 text-sm">
                Add people who registered somewhere else, such as a Luma guest export. Each becomes
                an approved participant and can sign in with the same email (Google or an email
                code) to see their registration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="text-subtle hover:text-paper rounded-lg p-1"
            >
              <X className="size-4" />
            </button>
          </div>

          <label className="border-line-strong hover:border-orange mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center transition-colors">
            <FileUp className="text-orange size-6" />
            <span className="text-sm font-medium">{fileName || "Choose a CSV file"}</span>
            <span className="text-subtle text-xs">
              Needs a name and an email column. Phone, city, LinkedIn, company and team are picked
              up when present.
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => read(e.target.files?.[0])}
            />
          </label>

          {error ? <p className="mt-4 text-sm text-red-500">{error}</p> : null}

          {rows ? (
            <div className="mt-5 space-y-4">
              <div className="bg-ink-3 rounded-xl p-4 text-sm">
                <p>
                  <span className="font-semibold">
                    {rows.length.toLocaleString("en-IN")} people
                  </span>{" "}
                  found. Columns used: {matched.join(", ")}.
                </p>
                <ul className="text-muted mt-2 space-y-0.5 text-xs">
                  {rows.slice(0, 3).map((r) => (
                    <li key={r.email} className="truncate">
                      {r.name || "No name"} · {r.email}
                      {r.organisation ? ` · ${r.organisation}` : ""}
                    </li>
                  ))}
                  {rows.length > 3 ? (
                    <li>and {(rows.length - 3).toLocaleString("en-IN")} more</li>
                  ) : null}
                </ul>
              </div>
              <ActionForm
                action={importParticipantsAction}
                hidden={{ hackathonId, rows: JSON.stringify(rows) }}
                confirm={`Add ${rows.length.toLocaleString("en-IN")} people as approved participants?`}
              >
                <SubmitButton>Import {rows.length.toLocaleString("en-IN")} people</SubmitButton>
              </ActionForm>
            </div>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
