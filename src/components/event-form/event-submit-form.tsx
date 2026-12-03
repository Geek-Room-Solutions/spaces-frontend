"use client";

import { AlertTriangle, Loader2, Send } from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  submitEventFormAction,
  type SubmitFormState,
} from "@/app/(site)/hackathons/[slug]/submit/actions";
import { Button } from "@/components/ui/button";
import { answerKey, type FormField } from "@/lib/forms";

import { FormFieldInput } from "./form-field-input";

/** What the builder filled in, so a failed submit can put it back. */
type Draft = Record<string, string | string[]>;

function readDraft(data: FormData): Draft {
  const out: Draft = {};
  for (const key of new Set(data.keys())) {
    if (!key.startsWith("f_")) continue;
    const values = data.getAll(key).filter((v): v is string => typeof v === "string");
    out[key] = values.length > 1 ? values : (values[0] ?? "");
  }
  return out;
}

/**
 * The entry form. Answers are final, so submitting asks once more in a dialog; the browser
 * checks required answers first and the API checks everything again. After a failed submit
 * every answer stays in place and each problem shows under its question.
 */
export function EventSubmitForm({
  slug,
  fields,
  eventTitle,
}: {
  slug: string;
  fields: FormField[];
  eventTitle: string;
}) {
  const [state, run, pending] = useActionState<SubmitFormState, FormData>(
    submitEventFormAction,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Draft>({});
  // Remounts the fields with the restored answers after a failed submit.
  const [attempt, setAttempt] = useState(0);

  // Bring the first problem into view after a failed submit.
  useEffect(() => {
    if (!state.fieldErrors) return;
    const first = fields.find((f) => state.fieldErrors?.[answerKey(f.id)]?.length);
    if (!first) return;
    const el =
      document.getElementById(answerKey(first.id)) ??
      document.getElementsByName(answerKey(first.id))[0];
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (el instanceof HTMLElement) el.focus({ preventScroll: true });
  }, [state, fields]);

  const review = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    dialogRef.current?.showModal();
  };

  const confirm = () => {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    dialogRef.current?.close();
    setDraft(readDraft(data));
    startTransition(() => {
      run(data);
      setAttempt((n) => n + 1);
    });
  };

  return (
    <>
      <form ref={formRef} onSubmit={review} className="space-y-7" aria-describedby="form-note">
        <input type="hidden" name="programSlug" value={slug} />
        {fields.map((f) => (
          <FormFieldInput
            key={`${f.id}-${attempt}`}
            field={f}
            error={state.fieldErrors?.[answerKey(f.id)]?.[0]}
            defaultValue={draft[answerKey(f.id)]}
          />
        ))}

        {state.error ? (
          <p
            role="alert"
            className="rounded-2xl bg-red-500/10 px-4 py-3 text-[14px] text-red-600 dark:text-red-400"
          >
            {state.error}
          </p>
        ) : null}

        <div className="border-line flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p id="form-note" className="text-subtle text-[13px] leading-relaxed sm:max-w-sm">
            <span className="text-orange">*</span> Required. You can submit this form once, and you
            won&apos;t be able to change your answers afterwards.
          </p>
          <Button type="submit" variant="accent" size="lg" disabled={pending} className="sm:w-auto">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            {pending ? "Submitting…" : "Submit response"}
          </Button>
        </div>
      </form>

      <dialog
        ref={dialogRef}
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        className="surface text-paper m-auto w-[min(92vw,440px)] rounded-[28px] p-6 backdrop:bg-black/60 backdrop:backdrop-blur-sm sm:p-7"
      >
        <span className="bg-orange-soft text-orange grid size-11 place-items-center rounded-2xl">
          <AlertTriangle className="size-5" />
        </span>
        <h2 id="confirm-title" className="mt-5 text-xl font-semibold tracking-[-0.025em]">
          Submit your response?
        </h2>
        <p id="confirm-body" className="text-muted mt-2 text-[15px] leading-relaxed">
          This is your only submission for {eventTitle}. Once it&apos;s sent, your answers
          can&apos;t be edited, but you can come back to view them anytime.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => dialogRef.current?.close()}>
            Keep editing
          </Button>
          <Button type="button" variant="accent" onClick={confirm} autoFocus>
            <Send className="size-4" /> Yes, submit
          </Button>
        </div>
      </dialog>
    </>
  );
}
