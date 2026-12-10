import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RestrictedSection } from "@/components/console/restricted-section";
import { ResponseEditForm } from "@/components/console/response-edit-form";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { getRoundResponse } from "@/lib/api/console/rounds";
import { consolePath } from "@/lib/routes";

export const metadata: Metadata = { title: "Edit response" };

/** An organizer corrects a team's answers (a wrong link, a typo…). */
export default async function EditRoundResponsePage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string; form: string; response: string }>;
}) {
  const { org, hackathon: id, form: formId, response: responseId } = await params;
  const data = await getRoundResponse(org, id, formId, responseId);
  if (!data) return <RestrictedSection title="Edit response" permission="participants" />;
  const { form, response, fields } = data;
  const back = consolePath(org, id, `rounds/forms/${form.id}/responses/${response.id}`);
  const who = response.teamName ?? response.submittedBy?.name ?? "this team";

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        href={back}
        className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft className="size-4" /> Back to response
      </Link>
      <ConsoleHeader title={`Edit ${who}'s answers`} description={form.title} />
      {response.submittedBy ? (
        <p className="text-muted -mt-3 text-[13px]">
          Submitted by {response.submittedBy.name} · {response.submittedBy.email}
        </p>
      ) : null}
      <Panel>
        <ResponseEditForm
          orgId={org}
          hackathonId={id}
          formId={form.id}
          responseId={response.id}
          fields={fields}
          answers={response.answers}
          cancelHref={back}
        />
      </Panel>
    </div>
  );
}
