import { ArrowLeft, CheckCircle2, Clock, Mail, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AnswerList } from "@/components/event-form/answer-list";
import { RestrictedSection } from "@/components/console/restricted-section";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { ButtonLink } from "@/components/ui/button";
import { getFormResponse } from "@/lib/api/console/forms";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";

export const metadata: Metadata = { title: "Response" };

/**
 * One response: who sent it, when, and every question as it was asked with the answer.
 * Organizers can correct the answers from here.
 */
export default async function FormResponsePage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string; response: string }>;
  searchParams: Promise<{ updated?: string }>;
}) {
  const { org, hackathon: id, response: responseId } = await params;
  const { updated } = await searchParams;
  const data = await getFormResponse(org, id, responseId);
  if (!data) return <RestrictedSection title="Response" permission="participants" />;
  const { response } = data;

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        href={consolePath(org, id, "form/responses")}
        className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft className="size-4" /> All responses
      </Link>
      <ConsoleHeader
        title={response.user.name}
        actions={
          <ButtonLink
            href={consolePath(org, id, `form/responses/${response.id}/edit`)}
            variant="ghost"
          >
            <Pencil className="size-4" /> Edit answers
          </ButtonLink>
        }
      />
      <div className="text-muted -mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        <a
          href={`mailto:${response.user.email}`}
          className="hover:text-paper inline-flex items-center gap-1.5"
        >
          <Mail className="size-3.5" /> {response.user.email}
        </a>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" /> Submitted {formatStamp(response.submittedAt.toISOString())}{" "}
          IST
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
