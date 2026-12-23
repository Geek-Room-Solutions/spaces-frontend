import { ClickableRows } from "@/components/console/clickable-rows";
import { EmailComposer } from "@/components/console/email-composer";
import { Download, Trophy } from "lucide-react";
import Link from "next/link";

import { FilterBar } from "@/components/console/filter-bar";
import { SelectAll } from "@/components/console/select-all";
import { StatusTabs } from "@/components/console/status-tabs";
import { SUBMISSION_STATUS } from "@/components/console/submission-review";
import { ConsoleHeader, EmptyState, Table, Th } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SubmissionStatus, SubmissionsPage } from "@/lib/api/console/judging";
import { consoleGet, eventPagePath } from "@/lib/api/console/read";
import { can, requireHackathonAccess } from "@/server/access";
import {
  bulkSubmissionsAction,
  previewSubmissionsEmailAction,
} from "@/server/console/actions/submissions";

const STATUSES = Object.keys(SUBMISSION_STATUS) as SubmissionStatus[];

export default async function SubmissionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ phase?: string; status?: string; q?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const sp = await searchParams;
  const data = await consoleGet<SubmissionsPage>(eventPagePath(org, id, "/submissions"), {
    query: { phase: sp.phase, status: sp.status, q: sp.q },
    signIn: consolePath(org, id, "submissions"),
  });
  const { hackathon: h, phases, all, rows } = data;
  // View-only collaborators read submissions here but can't take them off the platform.
  const hackathonAccess = await requireHackathonAccess(org, id);
  const { viewOnly } = hackathonAccess;
  // Emailing teams uses the participants permission, as on the Participants and Teams pages.
  const canEmail = can(hackathonAccess, "participants");
  const active = data.active ?? undefined;
  const status = data.status ?? undefined;
  const base = consolePath(org, h.id, "submissions");
  const href = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams(
      Object.entries({
        phase: active?.id,
        q: sp.q,
        status,
        ...patch,
      }).filter(([, v]) => v) as [string, string][],
    );
    return `${base}?${u}`;
  };
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Submissions"
        description={
          active
            ? "Projects teams submitted to this round. Export them for your judges, then shortlist or reject here."
            : "Projects teams submit to each round."
        }
        actions={
          active ? (
            <>
              <Link
                href={consolePath(org, h.id, "results")}
                className={buttonStyles({ variant: "ghost", size: "sm" })}
              >
                <Trophy className="size-3.5" /> Results
              </Link>
              {viewOnly ? null : (
                <a
                  href={`${base}/export?phase=${active.id}`}
                  className={buttonStyles({ variant: "ghost", size: "sm" })}
                >
                  <Download className="size-3.5" /> Export CSV
                </a>
              )}
            </>
          ) : null
        }
      />

      {phases.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {phases.map((p) => (
            <Link
              key={p.id}
              href={`${base}?phase=${p.id}`}
              className={cn(
                "rounded-lg px-4 py-2 text-xs font-medium",
                p.id === active?.id
                  ? "bg-orange text-ink"
                  : "border-line-strong text-muted hover:text-paper border",
              )}
            >
              {p.title}
            </Link>
          ))}
        </div>
      ) : null}

      {!active ? (
        <EmptyState title="No submission rounds">
          Mark a phase as a submission round in Phases & Timeline to start collecting projects.
        </EmptyState>
      ) : (
        <>
          <StatusTabs
            label="Filter by status"
            current={status ?? "all"}
            tabs={[
              { value: "all", label: "All", count: all.length, href: href({ status: undefined }) },
              ...STATUSES.map((s) => ({
                value: s,
                label: SUBMISSION_STATUS[s].label,
                count: all.filter((r) => r.status === s).length,
                href: href({ status: s }),
              })),
            ]}
          />

          <FilterBar
            action={base}
            q={sp.q}
            placeholder="Search project, team or builder"
            resetHref={`${base}?phase=${active.id}`}
          >
            <input type="hidden" name="phase" value={active.id} />
            {status ? <input type="hidden" name="status" value={status} /> : null}
          </FilterBar>

          {rows.length ? (
            <ActionForm action={bulkSubmissionsAction} hidden={hid} className="space-y-4">
              <div className="border-line bg-ink-2 flex flex-wrap items-center gap-2 rounded-xl border px-4 py-3">
                <span className="text-subtle text-xs">With selected:</span>
                <SubmitButton name="intent" value="shortlisted" variant="accent" size="sm">
                  Shortlist
                </SubmitButton>
                <SubmitButton name="intent" value="under_review" variant="ghost" size="sm">
                  Under review
                </SubmitButton>
                <SubmitButton name="intent" value="waitlisted" variant="ghost" size="sm">
                  Waitlist
                </SubmitButton>
                <SubmitButton name="intent" value="rejected" variant="subtle" size="sm">
                  Reject
                </SubmitButton>
                {canEmail ? (
                  <>
                    <span className="bg-line mx-1 h-5 w-px" aria-hidden="true" />
                    <EmailComposer
                      hackathonId={h.id}
                      previewAction={previewSubmissionsEmailAction}
                      submitName="intent"
                      submitValue="email"
                      selectionName="ids"
                      triggerLabel="Email teams"
                    />
                    <span className="text-subtle text-xs">Reaches every member of each team</span>
                  </>
                ) : null}
              </div>
              <ClickableRows>
                <Table>
                  <thead>
                    <tr>
                      <Th className="w-12">
                        <SelectAll />
                      </Th>
                      <Th>#</Th>
                      <Th>Project</Th>
                      <Th>Team</Th>
                      <Th>Status</Th>
                      <Th>Submitted</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.id} data-href={`${base}/${r.id}`}>
                        <td className="w-12">
                          <label className="hover:bg-ink-4 -m-2 grid size-9 cursor-pointer place-items-center rounded-lg">
                            <input
                              type="checkbox"
                              name="ids"
                              value={r.id}
                              aria-label={`Select ${r.title}`}
                              className="accent-orange size-[18px] cursor-pointer"
                            />
                          </label>
                        </td>
                        <td className="text-subtle font-mono text-xs">{i + 1}</td>
                        <td>
                          <Link
                            href={`${base}/${r.id}`}
                            className="text-paper hover:text-orange font-medium"
                          >
                            {r.title}
                          </Link>
                        </td>
                        <td className="text-muted text-sm">{r.teamName ?? r.author}</td>
                        <td>
                          <Badge tone={SUBMISSION_STATUS[r.status].tone}>
                            {SUBMISSION_STATUS[r.status].label}
                          </Badge>
                        </td>
                        <td className="text-subtle font-mono text-[11px] whitespace-nowrap">
                          {formatStamp(r.updatedAt.toISOString())}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </ClickableRows>
            </ActionForm>
          ) : (
            <EmptyState title={all.length ? "Nothing matches these filters" : "No submissions yet"}>
              {all.length ? null : `Projects show up here as teams submit to ${active.title}.`}
            </EmptyState>
          )}
        </>
      )}
    </div>
  );
}
