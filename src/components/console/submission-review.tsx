import { AnswerList } from "@/components/event-form/answer-list";
import { Badge } from "@/components/ui/badge";
import { formatStamp } from "@/lib/dates";
import type { SubmissionDetail } from "@/lib/api/console/judging";

import { Panel } from "./ui";

export const SUBMISSION_STATUS = {
  submitted: { tone: "teal", label: "Submitted" },
  under_review: { tone: "orange", label: "Under review" },
  shortlisted: { tone: "success", label: "Shortlisted" },
  rejected: { tone: "neutral", label: "Rejected" },
  waitlisted: { tone: "teal", label: "Waitlisted" },
} as const;

/** A team's round entry: its answers to each of the round's forms, and the team. */
export function SubmissionReview({
  s,
  showContacts,
}: {
  s: SubmissionDetail;
  /** Member emails are shown to reviewers and participant managers only. */
  showContacts: boolean;
}) {
  const status = SUBMISSION_STATUS[s.status];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-subtle text-xs font-medium">{s.phase.title}</p>
            <h2 className="text-paper mt-1 text-xl font-semibold tracking-[-0.02em]">{s.title}</h2>
            <p className="text-muted mt-1 text-sm">
              {s.team ? `Team ${s.team.name}` : s.author.name} · updated{" "}
              {formatStamp(s.updatedAt.toISOString())}
            </p>
          </div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <div className="mt-6 space-y-6">
          {s.forms.length ? (
            s.forms.map((f) => (
              <section key={f.id} className="border-line border-t pt-5 first:border-t-0 first:pt-0">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-paper text-sm font-semibold">
                    {f.title}
                    {f.required ? null : (
                      <span className="text-subtle font-normal"> · optional</span>
                    )}
                  </h3>
                  <span className="text-subtle text-xs">
                    {f.submittedAt
                      ? `submitted ${formatStamp(f.submittedAt.toISOString())}`
                      : "not answered"}
                  </span>
                </div>
                {f.answers ? (
                  <AnswerList answers={f.answers} />
                ) : (
                  <p className="text-subtle text-sm">The team hasn&apos;t answered this form.</p>
                )}
              </section>
            ))
          ) : (
            <p className="text-subtle text-sm">This round has no forms.</p>
          )}
        </div>
      </Panel>
      <Panel
        title="Team"
        description={`${s.members.length} ${s.members.length === 1 ? "member" : "members"}`}
      >
        <ul className="space-y-3 text-sm">
          {s.members.map((m) => (
            <li key={m.email}>
              <span className="text-paper block">{m.name}</span>
              {showContacts ? (
                <a
                  href={`mailto:${m.email}`}
                  className="text-subtle hover:text-paper block truncate"
                >
                  {m.email}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
