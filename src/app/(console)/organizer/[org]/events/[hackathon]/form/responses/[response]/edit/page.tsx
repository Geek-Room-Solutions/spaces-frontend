import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RestrictedSection } from "@/components/console/restricted-section";
import { ResponseEditForm } from "@/components/console/response-edit-form";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { getFormResponse } from "@/lib/api/console/forms";
import { consolePath } from "@/lib/routes";

export const metadata: Metadata = { title: "Edit response" };

/** An organizer corrects someone's answers (a wrong link, a typo…). */
export default async function EditFormResponsePage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string; response: string }>;
}) {
  const { org, hackathon: id, response: responseId } = await params;
  const data = await getFormResponse(org, id, responseId);
  if (!data) return <RestrictedSection title="Edit response" permission="participants" />;
  const { response, fields } = data;
  const back = consolePath(org, id, `form/responses/${responseId}`);

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        href={back}
        className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft className="size-4" /> Back to response
      </Link>
      <ConsoleHeader title={`Edit ${response.user.name}'s response`} />
      <p className="text-muted -mt-3 text-[13px]">{response.user.email}</p>
      <Panel>
        <ResponseEditForm
          orgId={org}
          hackathonId={id}
          responseId={response.id}
          fields={fields}
          answers={response.answers}
          cancelHref={back}
        />
      </Panel>
    </div>
  );
}
