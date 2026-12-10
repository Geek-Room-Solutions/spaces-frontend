import { ArrowLeft, CheckCircle2, Clock, Mail, Pencil, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AnswerList } from "@/components/event-form/answer-list";
import { RestrictedSection } from "@/components/console/restricted-section";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { ButtonLink } from "@/components/ui/button";
import { getRoundResponse } from "@/lib/api/console/rounds";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";

export const metadata: Metadata = { title: "Response" };

/**
 * One team's answers to a round form: who sent it, when, and every question as it was asked
 * with the answer. Organizers can correct the answers from here.
 */
export default async function RoundResponsePage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string; form: string; response: string }>;
  searchParams: Promise<{ updated?: string }>;
}) {
  const { org, hackathon: id, form: formId, response: responseId } = await params;
  const { updated } = await searchParams;
  const data = await getRoundResponse(org, id, formId, responseId);
  if (!data) return <RestrictedSection title="Response" permission="participants" />;
  const { round, form, response } = data;
  const list = consolePath(org, id, `rounds/forms/${form.id}/responses`);
  const who = response.teamName ?? response.submittedBy?.name ?? "Response";
  const changed = response.updatedAt.getTime() - response.submittedAt.getTime() > 1000;

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        href={list}
        className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft className="size-4" /> {form.title} · all responses
      </Link>
      <ConsoleHeader
        title={who}
        description={`${round.title} · ${form.title}`}
        actions={
          <ButtonLink href={`${list}/${response.id}/edit`} variant="ghost">
            <Pencil className="size-4" /> Edit answers
          </ButtonLink>
        }
      />
      <div className="text-muted -mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        {response.teamName ? (
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5" /> Team {response.teamName}
          </span>
        ) : null}
        {response.submittedBy ? (
          <a
            href={`mailto:${response.submittedBy.email}`}
            className="hover:text-paper inline-flex items-center gap-1.5"
          >
            <Mail className="size-3.5" /> {response.submittedBy.name} · {response.submittedBy.email}
          </a>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" /> Submitted {formatStamp(response.submittedAt.toISOString())}{" "}
          IST
          {changed ? ` · last changed ${formatStamp(response.updatedAt.toISOString())} IST` : ""}
        </span>
        {response.editedAt ? (
          <span className="inline-flex items-center gap-1.5">
            <Pencil className="size-3.5" /> Edited
            {response.editedBy ? ` by ${response.editedBy}` : ""}{" "}
            {formatStamp(response.editedAt.toISOString())} IST
          </span>
        ) : null}
      </div>
      {updated ? (
        <p
          role="status"
          className="text-success inline-flex items-center gap-2 rounded-2xl bg-emerald-500/10 px-4 py-3 text-[14px]"
        >
          <CheckCircle2 className="size-4" /> Response updated.
        </p>
      ) : null}
      <Panel>
        <AnswerList answers={response.answers} />
      </Panel>
    </div>
  );
}
