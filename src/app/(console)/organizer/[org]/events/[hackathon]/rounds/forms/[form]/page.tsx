import { ArrowLeft, Inbox, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FormBuilder } from "@/components/console/form-builder";
import { RoundFormFields } from "@/components/console/round-form-fields";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getRoundFormBuilder } from "@/lib/api/console/rounds";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { formatNumber } from "@/lib/utils";
import { deleteRoundFormAction, updateRoundFormAction } from "@/server/console/actions/rounds";

export const metadata: Metadata = { title: "Round form" };

/** One round form: its settings (required, when it's open) and its questions. */
export default async function RoundFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string; form: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { org, hackathon: id, form: formId } = await params;
  const { created } = await searchParams;
  const { hackathon: h, viewer, round, form, fields } = await getRoundFormBuilder(org, id, formId);
  const canEdit = viewer.isAdmin || viewer.permissions.includes("program");
  const canSeeResponses =
    viewer.isAdmin || viewer.permissions.includes("participants") || !!viewer.viewOnly;
  const hidden = { hackathonId: h.id, formId: form.id, orgId: org };

  return (
    <div className="space-y-6 pb-16 xl:pb-0">
      <Link
        href={consolePath(org, id, "rounds")}
        className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft className="size-4" /> Rounds &amp; forms
      </Link>
      <ConsoleHeader
        title={form.title}
        description={`${round.title} · open ${formatStamp(form.windowStart)} → ${formatStamp(form.windowEnd)} IST`}
        actions={
          <>
            <Badge tone={form.required ? "orange" : "neutral"}>
              {form.required ? "Required for eligibility" : "Optional"}
            </Badge>
            {canSeeResponses ? (
              <Link
                href={consolePath(org, id, `rounds/forms/${form.id}/responses`)}
                className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
              >
                <Inbox className="size-3.5" /> Responses · {formatNumber(form.responses)}
              </Link>
            ) : null}
          </>
        }
      />

      {created ? (
        <p className="border-orange/30 bg-orange-soft text-paper rounded-xl border px-4 py-3 text-sm">
          Form added to {round.title}. Add its questions below and save them; teams see the form on
          their dashboard while it is open.
        </p>
      ) : null}

      <Panel
        title="Questions"
        description="Add questions, choose what each one takes and mark the required ones. The preview shows the form as teams see it."
      >
        <FormBuilder
          hackathonId={h.id}
          formId={form.id}
          fields={fields}
          responses={form.responses}
        />
      </Panel>

      {canEdit ? (
        <Panel
          title="Settings"
          description="A required form must be answered for a team to be eligible in this round. By default the form is open for the round's dates."
        >
          <ActionForm action={updateRoundFormAction} hidden={hidden} className="space-y-4">
            <RoundFormFields idPrefix={form.id} form={form} round={round} />
            <SubmitButton variant="ghost">Save settings</SubmitButton>
          </ActionForm>
          <div className="border-line mt-6 border-t pt-5">
            {form.responses ? (
              <p className="text-subtle text-[13px]">
                Teams have answered this form, so it can&apos;t be deleted. To stop taking answers,
                set when it closes.
              </p>
            ) : (
              <ActionForm
                action={deleteRoundFormAction}
                hidden={hidden}
                confirm={`Delete "${form.title}"? Its questions are removed too.`}
              >
                <SubmitButton variant="ghost" className="text-red-500 hover:text-red-400">
                  <Trash2 className="size-4" /> Delete form
                </SubmitButton>
              </ActionForm>
            )}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
