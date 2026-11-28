import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { SubmissionReview } from "@/components/console/submission-review";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { consolePath } from "@/lib/routes";
import type { SubmissionPage, SubmissionsPage } from "@/lib/api/console/judging";
import { consoleGet, eventPagePath } from "@/lib/api/console/read";
import { setSubmissionStatusAction } from "@/server/console/actions/submissions";

export default async function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string; submission: string }>;
}) {
  const { org, hackathon: id, submission: submissionId } = await params;
  const signIn = consolePath(org, id, `submissions/${submissionId}`);
  const page = await consoleGet<SubmissionPage>(
    eventPagePath(org, id, `/submissions/${encodeURIComponent(submissionId)}`),
    { signIn },
  );
  const { hackathon: h, submission } = page;
  // Rounds without questions come back without the list.
  const s = {
    ...submission,
    phase: { ...submission.phase, questions: submission.phase.questions ?? [] },
  };
  const base = consolePath(org, h.id, "submissions");
  // Same order as the list, so previous/next walks the round (the detail read has no count).
  const { all: round } = await consoleGet<SubmissionsPage>(eventPagePath(org, id, "/submissions"), {
    query: { phase: s.phaseId },
    signIn,
  });
  const at = round.findIndex((r) => r.id === s.id);
  const prev = page.prev ?? undefined;
  const next = page.next ?? undefined;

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
      <SubmissionReview s={s} showContacts={page.showContacts} />
    </div>
  );
}
