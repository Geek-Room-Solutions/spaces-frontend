import { ArrowLeft, Clock, Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AnswerList } from "@/components/event-form/answer-list";
import { RestrictedSection } from "@/components/console/restricted-section";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { getFormResponse } from "@/lib/api/console/forms";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";

export const metadata: Metadata = { title: "Response" };

/** One response: who sent it, when, and every question as it was asked with the answer. */
export default async function FormResponsePage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string; response: string }>;
}) {
  const { org, hackathon: id, response: responseId } = await params;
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
      <ConsoleHeader title={response.user.name} />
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
      </div>
      <Panel>
        <AnswerList answers={response.answers} />
      </Panel>
    </div>
  );
}
