import { Download } from "lucide-react";
import { EmailComposer } from "@/components/console/email-composer";

import { RestrictedSection } from "@/components/console/restricted-section";
import {
  ROUND_RESULT_LABEL,
  ROUND_RESULT_TONE,
  RoundFilter,
  type RoundResult,
} from "@/components/console/round-filter";
import { FilterBar } from "@/components/console/filter-bar";
import { SelectAll } from "@/components/console/select-all";
import { StatusTabs } from "@/components/console/status-tabs";
import { ConsoleHeader, EmptyState, Select, Table, Th } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import type { TeamsData } from "@/lib/api/console/participants";
import { consoleGetOrRestricted, hackathonApiPath } from "@/lib/api/console/read";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { can, requireHackathonAccess } from "@/server/access";
import { teamsBulkAction, previewTeamsEmailAction } from "@/server/console/actions/manage";

export default async function TeamsPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{
    q?: string;
    track?: string;
    size?: string;
    progressPhase?: string;
    progressState?: string;
  }>;
}) {
  const { org, hackathon: id } = await params;
  const sp = await searchParams;
  const access = await requireHackathonAccess(org, id);
  if (!can(access, "participants"))
    return <RestrictedSection title={"Teams"} permission="participants" />;
  // The API groups and filters like the original page did in memory.
  const data = await consoleGetOrRestricted<TeamsData>(hackathonApiPath(id, "/teams"), {
    query: {
      q: sp.q,
      track: sp.track,
      size: sp.size,
      progressPhase: sp.progressPhase,
      progressState: sp.progressState,
      orgId: org,
    },
    signIn: consolePath(org, id, "teams"),
  });
  if (!data) return <RestrictedSection title={"Teams"} permission="participants" />;
  const { hackathon: h, teams, tracks, rounds, roundCounts, counts } = data;
  const round = data.round ?? undefined;
  const result: RoundResult | undefined = data.result || undefined;
  const size = data.size || undefined;
  const statusIn = (t: (typeof teams)[number]) => (round ? t.results?.[round.id] : undefined);
  // Like participants: inside an opened round, decide that round's results (needs the
  // submissions permission); otherwise selecting moves whole teams into the first round.
  const inRound = sp.progressPhase && round ? round : undefined;
  const decides = !inRound || can(access, "submissions");
  const roundIndex = inRound ? rounds.findIndex((r) => r.id === inRound.id) : -1;
  const nextRound = inRound ? rounds[roundIndex + 1] : rounds[0];
  const base = consolePath(org, h.id, "teams");
  const href = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams(
      Object.entries({
        q: sp.q,
        track: sp.track,
        size,
        progressPhase: sp.progressPhase,
        progressState: result,
        ...patch,
      }).filter(([, v]) => v) as [string, string][],
    );
    return u.size ? `${base}?${u}` : base;
  };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Teams"
        description={`Teams of ${h.teamMin}–${h.teamMax}. Nudge incomplete or silent teams, set tracks, or email anyone.`}
        actions={
          <a href={`${base}/export`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
            <Download className="size-3.5" /> Export CSV
          </a>
        }
      />

      <StatusTabs
        label="Filter teams"
        current={size ?? "all"}
        tabs={[
          { value: "all", label: "All", count: counts.all, href: href({ size: undefined }) },
          {
            value: "incomplete",
            label: `Below ${h.teamMin}`,
            count: counts.incomplete,
            href: href({ size: "incomplete" }),
          },
          { value: "full", label: "Full", count: counts.full, href: href({ size: "full" }) },
          {
            value: "submitted",
            label: "Submitted",
            count: counts.submitted,
            href: href({ size: "submitted" }),
          },
          {
            value: "silent",
            label: "No submission",
            count: counts.silent,
            href: href({ size: "silent" }),
          },
        ]}
      />

      <FilterBar action={base} q={sp.q} placeholder="Search team or leader" resetHref={base}>
        {size ? <input type="hidden" name="size" value={size} /> : null}
        {sp.progressPhase ? (
          <input type="hidden" name="progressPhase" value={sp.progressPhase} />
        ) : null}
        {result ? <input type="hidden" name="progressState" value={result} /> : null}
        {tracks.length ? (
          <Select
            name="track"
            defaultValue={sp.track ?? ""}
            aria-label="Track"
            className="w-48 py-2"
          >
            <option value="">Any track</option>
            <option value="none">No track</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>
        ) : null}
      </FilterBar>

      {round ? (
        <RoundFilter
          rounds={rounds}
          round={round.id}
          result={result}
          counts={roundCounts}
          href={(patch) => href(patch)}
        />
      ) : null}

      {teams.length ? (
        <ActionForm
          action={teamsBulkAction}
          hidden={{ hackathonId: h.id, ...(inRound ? { roundId: inRound.id } : {}) }}
          className="space-y-4"
        >
          <div className="border-line bg-ink-2 space-y-3 rounded-xl border px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-subtle text-xs">With selected:</span>
              {decides ? (
                <>
                  <SubmitButton
                    name="intent"
                    value={inRound ? "advance" : "approved"}
                    variant="accent"
                    size="sm"
                  >
                    {nextRound ? `Select for ${nextRound.title}` : "Select"}
                  </SubmitButton>
                  <SubmitButton
                    name="intent"
                    value={inRound ? "waitlist" : "waitlisted"}
                    variant="ghost"
                    size="sm"
                  >
                    Waitlist
                  </SubmitButton>
                  <SubmitButton
                    name="intent"
                    value={inRound ? "eliminate" : "rejected"}
                    variant="ghost"
                    size="sm"
                  >
                    Reject
                  </SubmitButton>
                </>
              ) : null}
              {tracks.length ? (
                <>
                  <Select
                    name="trackId"
                    defaultValue=""
                    aria-label="Track"
                    className="w-48 py-1.5 text-xs"
                  >
                    <option value="">Set track…</option>
                    <option value="none">No track</option>
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </Select>
                  <SubmitButton name="intent" value="track" variant="ghost" size="sm">
                    Apply track
                  </SubmitButton>
                </>
              ) : null}
            </div>
            <div className="border-line flex flex-wrap items-center gap-2 border-t pt-3">
              <EmailComposer
                previewAction={previewTeamsEmailAction}
                submitName="intent"
                submitValue="email"
                selectionName="teamIds"
                triggerLabel="Email selected teams"
              />
            </div>
          </div>

          <Table>
            <thead>
              <tr>
                <Th className="w-10">
                  <SelectAll name="teamIds" />
                </Th>
                <Th>Team</Th>
                <Th>Leader</Th>
                <Th>Members</Th>
                {round ? <Th>{rounds.length > 1 ? round.title : "Round"}</Th> : null}
                <Th>Submissions</Th>
                <Th>Code</Th>
                <Th>Created</Th>
              </tr>
            </thead>
            <tbody>
              {teams.map((t) => (
                <tr key={t.id} className="align-top">
                  <td>
                    <input
                      type="checkbox"
                      name="teamIds"
                      value={t.id}
                      aria-label={`Select ${t.name}`}
                      className="accent-orange mt-1 size-4"
                    />
                  </td>
                  <td>
                    <details>
                      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                        <span className="text-paper font-medium">{t.name}</span>
                        <span className="text-subtle block text-xs">
                          {t.track ?? (tracks.length ? "No track" : "")}
                        </span>
                      </summary>
                      <ul className="mt-3 space-y-1.5">
                        {(t.roster ?? []).map((m) => (
                          <li key={m.email} className="text-xs">
                            <span className="text-paper">{m.name}</span>{" "}
                            <span className="text-subtle">
                              · {m.email} · {m.organisation}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                  <td>
                    <span className="text-paper block text-sm">{t.leaderName}</span>
                    <span className="text-subtle block text-xs">{t.leaderEmail}</span>
                  </td>
                  <td>
                    <Badge tone={t.members >= h.teamMin ? "neutral" : "orange"}>
                      {t.members} / {h.teamMax}
                    </Badge>
                  </td>
                  {round ? (
                    <td>
                      {statusIn(t) ? (
                        <Badge tone={ROUND_RESULT_TONE[statusIn(t)!]}>
                          {ROUND_RESULT_LABEL[statusIn(t)!]}
                        </Badge>
                      ) : (
                        <span className="text-subtle text-xs">Not submitted</span>
                      )}
                    </td>
                  ) : null}
                  <td className="text-muted">{t.submissions}</td>
                  <td className="text-subtle font-mono text-xs">{t.inviteCode}</td>
                  <td className="text-subtle font-mono text-[11px] whitespace-nowrap">
                    {formatStamp(t.createdAt.toISOString())}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </ActionForm>
      ) : (
        <EmptyState title={counts.all ? "No teams match" : "No teams yet"}>
          {counts.all ? null : "Teams appear here as builders register and form them."}
        </EmptyState>
      )}
    </div>
  );
}
