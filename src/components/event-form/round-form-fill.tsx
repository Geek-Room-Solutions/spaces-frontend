"use client";

import { AlertTriangle, Loader2, Save, Send } from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  saveRoundFormAction,
  type RoundFormState,
} from "@/app/(site)/dashboard/[slug]/forms/[form]/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { answerKey, type FormField, type FormResponse } from "@/lib/forms";

import { FormFieldInput } from "./form-field-input";

/** What the team filled in, so a failed save can put it back. */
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
 * A round form for the team to answer, or to change while it is open. The first submission
 * asks for a confirmation that names the team; edits save directly.
 */
export function RoundFormFill({
  slug,
  formId,
  formTitle,
  fields,
  response,
  teamName,
  solo,
  cancelHref,
}: {
  slug: string;
  formId: string;
  formTitle: string;
  fields: FormField[];
  response?: FormResponse | null;
  teamName: string;
  solo: boolean;
  cancelHref: string;
}) {
  const [state, run, pending] = useActionState<RoundFormState, FormData>(
    saveRoundFormAction.bind(null, slug, formId),
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Draft>(() => {
    const values: Draft = {};
    const answers = new Map(response?.answers.map((answer) => [answer.fieldId, answer]));
    for (const field of fields) {
      const answer = answers.get(field.id);
      if (answer?.type !== field.type || answer.value === null) continue;
      values[answerKey(field.id)] =
        typeof answer.value === "boolean" ? (answer.value ? "on" : "") : answer.value;
    }
    return values;
  });
  // Remounts the fields with the restored answers after a failed save.
  const [attempt, setAttempt] = useState(0);
  const editing = !!response;

  // Bring the first problem into view after a failed save.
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
    if (!e.currentTarget.reportValidity()) return;
    if (editing) confirm();
    else dialogRef.current?.showModal();
  };

  const confirm = () => {
    const form = formRef.current;
    if (!form || pending) return;
    const data = new FormData(form);
    dialogRef.current?.close();
    setDraft(readDraft(data));
    startTransition(() => {
      run(data);
      setAttempt((n) => n + 1);
    });
  };

  const who = solo ? "you" : `team ${teamName}`;

  return (
    <>
      <form ref={formRef} onSubmit={review} className="space-y-7" aria-describedby="form-note">
        {fields.map((f) => (
          <FormFieldInput
            key={`${f.id}-${attempt}`}
            field={f}
            error={state.fieldErrors?.[answerKey(f.id)]?.[0]}
            defaultValue={draft[answerKey(f.id)]}
            allowClear={editing}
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
            <span className="text-orange">*</span> Required.{" "}
            {solo
              ? "You can edit your answers while the form is open."
              : "One response for the whole team: any member can submit it, everyone sees it, and you can edit it while the form is open."}
          </p>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={cancelHref} variant="ghost" size="lg">
              Cancel
            </ButtonLink>
            <Button type="submit" variant="accent" size="lg" disabled={pending}>
              {pending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : editing ? (
                <Save className="size-4" />
              ) : (
                <Send className="size-4" />
              )}
              {editing
                ? pending
                  ? "Saving…"
                  : "Save changes"
                : pending
                  ? "Submitting…"
                  : "Submit"}
            </Button>
          </div>
        </div>
      </form>

      {!editing ? (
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
            Submit {formTitle}?
          </h2>
          <p id="confirm-body" className="text-muted mt-2 text-[15px] leading-relaxed">
            This is the response for {who}. {solo ? "" : "Your teammates will see it too. "}You can
            edit it while the form is open.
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
      ) : null}
    </>
  );
}
