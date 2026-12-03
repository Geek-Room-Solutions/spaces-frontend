import { ClipboardList, UserPlus } from "lucide-react";

import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import type { EntryMode } from "@/lib/api/console/types";
import { cn } from "@/lib/utils";
import { setEntryModeAction } from "@/server/console/actions/forms";

const MODES = {
  registration: {
    title: "Registration",
    text: "Builders register on Geek Space with their profile and team, then follow along on their dashboard.",
    Icon: UserPlus,
  },
  form: {
    title: "Submission form",
    text: "Builders answer your form once. The event page shows a Submit button instead of Register.",
    Icon: ClipboardList,
  },
} as const;

/**
 * How people take part, and the switch between the two. Switching is only offered while
 * nobody has taken part the current way (the API enforces the same rule).
 */
export function EntryModeCard({
  hackathonId,
  mode,
  registrations,
  responses,
  canEdit,
}: {
  hackathonId: string;
  mode: EntryMode;
  registrations: number;
  responses: number;
  canEdit: boolean;
}) {
  const other: EntryMode = mode === "form" ? "registration" : "form";
  const locked = mode === "form" ? responses > 0 : registrations > 0;
  return (
    <div className="border-line bg-ink-2 rounded-xl border p-5">
      <p className="text-subtle text-xs font-medium">How people take part</p>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        {(["registration", "form"] as const).map((m) => {
          const { title, text, Icon } = MODES[m];
          const on = m === mode;
          return (
            <div
              key={m}
              className={cn(
                "flex items-start gap-3 rounded-xl border p-4",
                on ? "border-orange/50 bg-orange-soft" : "border-line",
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg",
                  on ? "bg-orange text-white" : "bg-ink-3 text-subtle",
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-paper flex items-center gap-2 text-sm font-semibold">
                  {title} {on ? <Badge tone="orange">Current</Badge> : null}
                </p>
                <p className="text-subtle mt-1 text-xs leading-relaxed">{text}</p>
              </div>
            </div>
          );
        })}
      </div>
      {canEdit ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {locked ? (
            <p className="text-subtle text-xs">
              {mode === "form"
                ? "People have already submitted the form, so entry stays a form."
                : "People have already registered, so entry stays registration."}
            </p>
          ) : (
            <ActionForm
              action={setEntryModeAction}
              hidden={{ hackathonId, mode: other }}
              confirm={
                other === "form"
                  ? "Switch to a submission form? The event page will show Submit instead of Register."
                  : "Switch to registration? The event page will show Register instead of Submit."
              }
              inlineStatus
            >
              <SubmitButton variant="ghost" size="sm">
                Switch to {MODES[other].title.toLowerCase()}
              </SubmitButton>
            </ActionForm>
          )}
        </div>
      ) : null}
    </div>
  );
}
