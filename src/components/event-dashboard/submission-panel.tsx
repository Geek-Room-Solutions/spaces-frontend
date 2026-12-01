import { FileText, Lock } from "lucide-react";
import Link from "next/link";

import { submitAction } from "@/app/(site)/dashboard/actions";
import { PanelNotice } from "@/components/event-dashboard/panel-notice";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { fieldClass, QuestionField } from "@/components/forms/question-field";
import { Badge } from "@/components/ui/badge";
import { formatStamp } from "@/lib/dates";
import { blockingRound } from "@/lib/rounds";
import type { EventDashboard } from "@/lib/api/registrations";

type Ready = Extract<EventDashboard, { phases: unknown }>;

const STATUS = {
  submitted: { tone: "teal", label: "Submitted" },
  under_review: { tone: "orange", label: "Under review" },
  shortlisted: { tone: "success", label: "Shortlisted" },
  rejected: { tone: "neutral", label: "Not shortlisted" },
  waitlisted: { tone: "teal", label: "Waitlisted" },
} as const;

export function SubmissionPanel({ data, now = new Date() }: { data: Ready; now?: Date }) {
  const rounds = data.phases.filter((p) => p.acceptsSubmissions);
  const slug = data.hackathon.slug;

  if (!rounds.length) {
    return (
      <PanelNotice Icon={FileText} title="No submission rounds yet">
        Check back once the organisers publish them.
      </PanelNotice>
    );
  }
  if (data.registration.review !== "approved") {
    return (
      <PanelNotice Icon={Lock} title="Submissions are locked">
        Submissions unlock once the organisers approve your registration.
      </PanelNotice>
    );
  }

  const shortlisted = new Set(
    data.submissions.filter((s) => s.status === "shortlisted").map((s) => s.phaseId),
  );
  const { participation, teamMin } = data.hackathon;
  const size = data.registration.team?.members.length ?? 1;
  const shortTeam = participation === "team" && teamMin > 1 && size < teamMin;

  return (
    <div className="space-y-4">
      {shortTeam ? (
        <p className="border-orange/30 bg-orange-soft text-paper rounded-2xl border px-4 py-3 text-sm">
          Teams need at least {teamMin} members to submit; yours has {size}.{" "}
          <Link
            href={`/dashboard/${slug}?tab=team`}
            className="text-orange underline underline-offset-4"
          >
            Invite teammates
          </Link>
        </p>
      ) : null}
      {rounds.map((round) => {
        const existing = data.submissions.find((s) => s.phaseId === round.id);
        const gate = blockingRound(data.phases, round.id, shortlisted);
        const open = !gate && now >= round.startsAt && now <= round.endsAt;
        const state = now < round.startsAt ? "Opens" : now > round.endsAt ? "Closed" : "Closes";
        return (
          <section key={round.id} className="surface rounded-[28px] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-paper text-xl font-semibold tracking-[-0.03em]">
                  {round.title}
                </h3>
                <p className="text-subtle mt-1 text-[12.5px]">
                  {state}{" "}
                  {formatStamp(
                    state === "Opens" ? round.startsAt.toISOString() : round.endsAt.toISOString(),
                  )}
                </p>
              </div>
              {existing ? (
                <Badge tone={STATUS[existing.status].tone}>{STATUS[existing.status].label}</Badge>
              ) : gate ? (
                <Badge>Shortlisted teams only</Badge>
              ) : open ? (
                <Badge tone="orange">Open</Badge>
              ) : (
                <Badge>{state === "Opens" ? "Not open yet" : "Closed"}</Badge>
              )}
            </div>

            {gate && !existing ? (
              <p className="text-muted mt-4 text-sm">
                {round.title} is open to teams shortlisted in {gate.title}.{" "}
                {now < round.endsAt
                  ? "Results for that round decide who moves on."
                  : "Thanks for taking part."}
              </p>
            ) : null}
            {open ? (
              <ActionForm
                action={submitAction}
                hidden={{ programSlug: slug, phaseId: round.id }}
                className="mt-6 space-y-5"
              >
                <div>
                  <label htmlFor={`title-${round.id}`} className="text-paper text-sm font-medium">
                    Project title <span className="text-orange">*</span>
                  </label>
                  <input
                    id={`title-${round.id}`}
                    name="title"
                    maxLength={120}
                    defaultValue={existing?.title}
                    className={`${fieldClass} mt-2`}
                  />
                </div>
                {round.questions.map((q) => (
                  <QuestionField key={q.id} question={q} defaultValue={existing?.answers[q.id]} />
                ))}
                <div className="flex flex-wrap items-center gap-4">
                  <SubmitButton variant="accent">
                    {existing ? "Update submission" : "Submit"}
                  </SubmitButton>
                  {existing ? (
                    <span className="text-subtle text-xs">
                      Last saved {formatStamp(existing.updatedAt.toISOString())}
                    </span>
                  ) : null}
                </div>
              </ActionForm>
            ) : existing ? (
              <dl className="bg-ink-3/50 mt-5 space-y-3 rounded-[22px] p-5 text-sm">
                <div>
                  <dt className="text-subtle text-[12px]">Title</dt>
                  <dd className="text-paper">{existing.title}</dd>
                </div>
                {round.questions.map((q) =>
                  existing.answers[q.id] ? (
                    <div key={q.id}>
                      <dt className="text-subtle text-[12px]">{q.label}</dt>
                      <dd className="text-muted break-words whitespace-pre-line">
                        {existing.answers[q.id]}
                      </dd>
                    </div>
                  ) : null,
                )}
              </dl>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
