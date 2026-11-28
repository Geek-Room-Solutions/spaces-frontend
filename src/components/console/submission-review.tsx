import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatStamp } from "@/lib/dates";
import type { SubmissionDetail } from "@/server/console/submissions";

import { Panel } from "./ui";

export const SUBMISSION_STATUS = {
  submitted: { tone: "teal", label: "Submitted" },
  under_review: { tone: "orange", label: "Under review" },
  shortlisted: { tone: "success", label: "Shortlisted" },
  rejected: { tone: "neutral", label: "Rejected" },
  waitlisted: { tone: "teal", label: "Waitlisted" },
} as const;

function Answer({ value }: { value: string }) {
  if (/^https?:\/\/\S+$/.test(value)) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="text-orange inline-flex items-center gap-1 break-all underline underline-offset-4"
      >
        {value} <ArrowUpRight className="size-3 shrink-0" />
      </a>
    );
  }
  return <span className="break-words whitespace-pre-line">{value}</span>;
}

/** A submission's answers and team, for reviewing in the console. */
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
        <dl className="mt-6 space-y-5 text-sm">
          {s.phase.questions.map((q) => (
            <div key={q.id}>
              <dt className="text-subtle text-xs font-medium">{q.label}</dt>
              <dd className="text-paper mt-1">
                {s.answers[q.id] ? (
                  <Answer value={s.answers[q.id]!} />
                ) : (
                  <span className="text-subtle">—</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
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
