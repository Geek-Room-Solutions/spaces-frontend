import { ArrowUpRight, Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EntryModeCard } from "@/components/console/entry-mode-card";
import { FormBuilder } from "@/components/console/form-builder";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { ViewOnPage } from "@/components/console/view-on-page";
import { getFormBuilder } from "@/lib/api/console/forms";
import { consolePath } from "@/lib/routes";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Submission form" };

/** Build the entry form of a form event, and choose how people take part. */
export default async function FormBuilderPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { created } = await searchParams;
  const { hackathon: h, viewer, fields, registrations, responses } = await getFormBuilder(org, id);
  const canEdit = viewer.isAdmin || viewer.permissions.includes("program");
  const isForm = h.entryMode === "form";

  return (
    <div className="space-y-6 pb-16 xl:pb-0">
      <ConsoleHeader
        title="Submission form"
        description="The questions builders answer to take part. Each account submits once."
        actions={
          <>
            {isForm ? (
              <Link
                href={consolePath(org, id, "form/responses")}
                className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
              >
                <Inbox className="size-3.5" /> Responses · {formatNumber(responses)}
              </Link>
            ) : null}
            {h.status === "published" && isForm ? (
              <Link
                href={`/hackathons/${h.slug}/submit`}
                target="_blank"
                className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
              >
                Open the form <ArrowUpRight className="size-3" />
              </Link>
            ) : (
              <ViewOnPage hackathon={h} />
            )}
          </>
        }
      />

      {created ? (
        <p className="border-orange/30 bg-orange-soft text-paper rounded-xl border px-4 py-3 text-sm">
          Draft created. Add the questions you want to ask, save the form, then publish the event
          from{" "}
          <Link href={consolePath(org, id, "settings")} className="text-orange hover:underline">
            Publish &amp; access
          </Link>
          .
        </p>
      ) : null}

      <EntryModeCard
        hackathonId={h.id}
        mode={h.entryMode}
        registrations={registrations}
        responses={responses}
        canEdit={canEdit}
      />

      {isForm ? (
        <Panel
          title="Questions"
          description="Add questions, choose what each one takes and mark the required ones. The preview shows the form as builders see it."
        >
          <FormBuilder hackathonId={h.id} fields={fields} responses={responses} />
        </Panel>
      ) : (
        <p className="text-subtle text-sm">
          This event takes registrations. Switch to a submission form above to build one, or edit
          the{" "}
          <Link href={consolePath(org, id, "registration")} className="text-orange hover:underline">
            registration form
          </Link>
          .
        </p>
      )}
    </div>
  );
}
