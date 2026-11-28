import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SubmissionReview } from "@/components/console/submission-review";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { consolePath } from "@/lib/routes";
import { can, requireHackathonAccess } from "@/server/access";
import { setSubmissionStatusAction } from "@/server/console/actions/submissions";
import { getSubmissionDetail, listSubmissions } from "@/server/console/submissions";

export default async function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string; submission: string }>;
}) {
  const { org, hackathon: id, submission: submissionId } = await params;
  const access = await requireHackathonAccess(org, id);
  const h = access.hackathon;
  const s = await getSubmissionDetail(h.id, submissionId);
  if (!s) notFound();
  const base = consolePath(org, h.id, "submissions");
  // Same order as the list, so previous/next walks the round.
  const round = await listSubmissions(h.id, { phaseId: s.phaseId });
  const at = round.findIndex((r) => r.id === s.id);
  const prev = round[at - 1];
  const next = round[at + 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <Link
            href={`${base}?phase=${s.phaseId}`}
            className="text-muted hover:text-orange inline-flex items-center gap-2"
          >
            <ArrowLeft className="size-4" /> All submissions
          </Link>
          <span className="text-subtle font-mono text-[11px]">
            {at + 1} of {round.length} in {s.phase.title}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionForm
            action={setSubmissionStatusAction}
            hidden={{ hackathonId: h.id, ids: s.id }}
            inlineStatus
          >
            <SubmitButton name="status" value="shortlisted" variant="accent" size="sm">
              Shortlist
            </SubmitButton>
            <SubmitButton name="status" value="under_review" variant="ghost" size="sm">
              Under review
            </SubmitButton>
            <SubmitButton name="status" value="waitlisted" variant="ghost" size="sm">
              Waitlist
            </SubmitButton>
            <SubmitButton name="status" value="rejected" variant="subtle" size="sm">
              Reject
            </SubmitButton>
          </ActionForm>
          <span className="flex">
            {prev ? (
              <Link
                href={`${base}/${prev.id}`}
                aria-label={`Previous: ${prev.title}`}
                className="border-line-strong text-muted hover:text-paper grid size-8 place-items-center rounded-full border"
              >
                <ArrowLeft className="size-4" />
              </Link>
            ) : null}
            {next ? (
              <Link
                href={`${base}/${next.id}`}
                aria-label={`Next: ${next.title}`}
                className="border-line-strong text-muted hover:text-paper ml-1 grid size-8 place-items-center rounded-full border"
              >
                <ArrowRight className="size-4" />
              </Link>
            ) : null}
          </span>
        </div>
      </div>
      <SubmissionReview
        s={s}
        showContacts={can(access, "submissions") || can(access, "participants")}
      />
    </div>
  );
}
