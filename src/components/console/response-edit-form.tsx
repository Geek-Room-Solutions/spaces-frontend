"use client";

import { Loader2, Save } from "lucide-react";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";

import { FormFieldInput } from "@/components/event-form/form-field-input";
import { Button, ButtonLink } from "@/components/ui/button";
import { answerKey, type FormAnswer, type FormField } from "@/lib/forms";
import { editRoundResponseAction, type EditResponseState } from "@/server/console/actions/rounds";

type Draft = Record<string, string | string[]>;

function initialDraft(answers: FormAnswer[]): Draft {
  const out: Draft = {};
  for (const a of answers) {
    if (a.value === null) continue;
    out[answerKey(a.fieldId)] = typeof a.value === "boolean" ? (a.value ? "on" : "") : a.value;
  }
  return out;
}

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
 * An organizer's correction of a team's response: every question it answered (and any added
 * to the form since), prefilled, checked by the API like a submission.
 */
export function ResponseEditForm({
  orgId,
  hackathonId,
  formId,
  responseId,
  fields,
  answers,
  cancelHref,
}: {
  orgId: string;
  hackathonId: string;
  formId: string;
  responseId: string;
  fields: FormField[];
  answers: FormAnswer[];
  cancelHref: string;
}) {
  const [state, run, pending] = useActionState<EditResponseState, FormData>(
    editRoundResponseAction.bind(null, orgId, formId, responseId),
    {},
  );
  const [draft, setDraft] = useState<Draft>(() => initialDraft(answers));
  // Remounts the fields with the restored answers after a failed save.
  const [attempt, setAttempt] = useState(0);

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

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (pending || !form.reportValidity()) return;
    const data = new FormData(form);
    setDraft(readDraft(data));
    startTransition(() => {
      run(data);
      setAttempt((n) => n + 1);
    });
  };

  return (
    <form onSubmit={save} className="space-y-7">
      <input type="hidden" name="hackathonId" value={hackathonId} />
      <input type="hidden" name="fieldIds" value={JSON.stringify(fields.map((f) => f.id))} />
      {fields.map((f) => (
        <FormFieldInput
          key={`${f.id}-${attempt}`}
          field={f}
          error={state.fieldErrors?.[answerKey(f.id)]?.[0]}
          defaultValue={draft[answerKey(f.id)]}
          allowClear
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
        <p className="text-subtle text-[13px] leading-relaxed sm:max-w-sm">
          <span className="text-orange">*</span> Required. The response keeps its submission time
          and records that you edited it.
        </p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={cancelHref} variant="ghost" size="lg">
            Cancel
          </ButtonLink>
          <Button type="submit" variant="accent" size="lg" disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {pending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  );
}
