import { CheckCircle2, ChevronDown, Mail, QrCode, RefreshCw, Search, Undo2, X } from "lucide-react";
import Link from "next/link";

import { ConfirmSend } from "@/components/console/confirm-send";
import { Pagination } from "@/components/console/filter-bar";
import { RestrictedSection } from "@/components/console/restricted-section";
import { SelectAll } from "@/components/console/select-all";
import { SelectAllMatching } from "@/components/console/select-all-matching";
import { ConsoleHeader, EmptyState, StatCard, Table, Th } from "@/components/console/ui";
import { fieldClass } from "@/components/forms/question-field";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { formatStamp } from "@/lib/dates";
import { passCode } from "@/lib/pass";
import { consolePath } from "@/lib/routes";
import { cn, formatNumber } from "@/lib/utils";
import { can, requireHackathonAccess } from "@/server/access";
import { emailPassesAction, generatePassesAction } from "@/server/console/actions/checkin";
import { checkInAction } from "@/server/console/actions/participants";
import {
  EVENT_ROUND,
  HOLDERS_PAGE,
  inRoundSql,
  passHolders,
  passStats,
  recentPassCheckIns,
  roundCheckedInAt,
} from "@/server/console/checkin-passes";
import { checkInCounts, checkInSearch, roundSummaries } from "@/server/console/participants";

export default async function CheckInPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ q?: string; round?: string; pp?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { q = "", round: roundParam, pp } = await searchParams;
  const holdersPage = Math.max(1, Number(pp) || 1);
  const access = await requireHackathonAccess(org, id);
  if (!can(access, "participants"))
    return <RestrictedSection title={"Check-in"} permission="participants" />;
  const h = access.hackathon;
  const rounds = await roundSummaries(h.id);
  const round = rounds.find((r) => r.id === roundParam) ?? null;
  const roundKey = round?.id ?? EVENT_ROUND;
  const [eventCounts, rows, passes, scans, holders] = await Promise.all([
    checkInCounts(h.id),
    checkInSearch(
      h.id,
      q,
      round
        ? {
            checkedInAt: roundCheckedInAt(h.id, round.id),
            inRound: await inRoundSql(h.id, round.id),
          }
        : undefined,
    ),
    passStats(h.id, roundKey),
    recentPassCheckIns(h.id, roundKey),
    passHolders(h.id, roundKey, holdersPage),
  ]);
  // A round's desk counts its own passes; the whole-event desk counts arrivals.
  const counts = round ? { total: passes.eligible, arrived: passes.checkedIn } : eventCounts;
  const pct = counts.total ? Math.min(100, Math.round((counts.arrived / counts.total) * 100)) : 0;
  const base = consolePath(org, h.id, "checkin");
  const here = round ? `${base}?round=${round.id}` : base;
  const unsent = Math.max(0, passes.passes - passes.emailed);
  const missing = Math.max(0, passes.eligible - passes.passes);
  const tab = (active: boolean) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm transition-colors",
      active
        ? "border-orange bg-orange/10 text-paper"
        : "border-line-strong text-muted hover:text-paper hover:border-paper/40",
    );

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Check-in"
        description={
          h.mode === "online"
            ? "This is an online event, so check-in is optional. Use it for a kickoff call or a finale at a venue."
            : "Run the registration desk: scan a QR pass, or search a builder or the 6-character code on their pass."
        }
      />

      {rounds.length ? (
        <nav
          aria-label="Check-in round"
          className="-mx-1 flex [scrollbar-width:none] gap-2 overflow-x-auto px-1 pb-1"
        >
          <Link href={base} aria-current={!round ? "page" : undefined} className={tab(!round)}>
            Whole event
          </Link>
          {rounds.map((r) => (
            <Link
              key={r.id}
              href={`${base}?round=${r.id}`}
              aria-current={round?.id === r.id ? "page" : undefined}
              className={tab(round?.id === r.id)}
            >
              {r.title}
              <span className="text-subtle font-mono text-[11px]">{r.count}</span>
            </Link>
          ))}
        </nav>
      ) : null}

      <section className="border-line bg-ink-2 space-y-5 rounded-xl border p-5">
        <div className="flex flex-wrap items-start gap-4">
          <span className="bg-orange/10 text-orange grid size-10 shrink-0 place-items-center rounded-xl">
            <QrCode className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-paper font-semibold">
              QR entry passes{round ? ` · ${round.title}` : ""}
            </h2>
            <p className="text-subtle mt-0.5 text-sm">
              {round
                ? "One unique QR for each approved builder in this round. "
                : "One unique QR for each approved participant. "}
              Generate them when you&apos;re ready, then email them. Scanning a pass with your phone
              opens it here for check-in.
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [round ? "In this round" : "Approved", passes.eligible],
            ["Passes made", passes.passes],
            ["Emailed", passes.emailed],
            ["Scanned in", passes.checkedIn],
          ].map(([label, value]) => (
            <div key={label} className="bg-ink-3/60 rounded-xl px-3 py-2.5">
              <dt className="text-subtle text-[11px]">{label}</dt>
              <dd className="text-paper font-mono text-lg">{formatNumber(Number(value))}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <ActionForm
            action={generatePassesAction}
            hidden={{ hackathonId: h.id, roundKey }}
            inlineStatus
          >
            <SubmitButton
              variant={passes.passes ? "ghost" : "accent"}
              size="sm"
              disabled={!passes.eligible}
            >
              {passes.passes ? (
                <>
                  <RefreshCw className="size-3.5" />
                  {missing ? `Generate ${missing} new passes` : "Sync passes"}
                </>
              ) : (
                <>
                  <QrCode className="size-3.5" /> Generate {passes.eligible} QR passes
                </>
              )}
            </SubmitButton>
          </ActionForm>
          <ActionForm
            action={emailPassesAction}
            hidden={{ hackathonId: h.id, roundKey }}
            inlineStatus
          >
            <ConfirmSend
              name="scope"
              value="unsent"
              variant={unsent ? "accent" : "ghost"}
              disabled={!unsent}
              title={`Email ${unsent} ${unsent === 1 ? "pass" : "passes"}?`}
              description={
                <p>
                  Everyone in {round ? round.title : "the event"} whose pass hasn&apos;t been sent
                  yet gets it from noreply@geekroom.co.in, with their QR code and a link to the
                  pass.
                </p>
              }
            >
              <Mail className="size-3.5" />
              {passes.passes
                ? unsent
                  ? `Email ${unsent} unsent ${unsent === 1 ? "pass" : "passes"}`
                  : "All passes emailed"
                : "Email passes"}
            </ConfirmSend>
          </ActionForm>
        </div>
        {scans.length ? (
          <div className="border-line border-t pt-4">
            <h3 className="text-subtle text-xs font-medium">Latest scans</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {scans.map((s) => (
                <li
                  key={s.id}
                  className="border-line text-muted rounded-lg border px-3 py-1 text-xs"
                >
                  <span className="text-paper">{s.name}</span>
                  {s.teamName ? ` · ${s.teamName}` : ""} ·{" "}
                  {formatStamp(s.checkedInAt!.toISOString())}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {holders.length ? (
        <details className="group border-line bg-ink-2 rounded-2xl border" open={!!pp}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="text-paper font-semibold">
                People {round ? `in ${round.title}` : "with a pass"}
              </span>
              <span className="text-subtle block text-xs">
                Pick who gets their pass emailed (again), or select everyone.
              </span>
            </span>
            <ChevronDown className="text-subtle size-4 transition-transform group-open:rotate-180" />
          </summary>
          <ActionForm
            action={emailPassesAction}
            hidden={{ hackathonId: h.id, roundKey }}
            className="border-line space-y-3 border-t px-5 py-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <ConfirmSend
                name="scope"
                value="selected"
                title="Email passes to the selected people?"
                description={
                  <p>
                    Each selected person with a pass gets it from noreply@geekroom.co.in, even if it
                    was sent before. People without a pass yet are skipped; generate passes first.
                  </p>
                }
              >
                <Mail className="size-3.5" /> Email passes to selected
              </ConfirmSend>
            </div>
            <SelectAllMatching total={passes.eligible} view="" />
            <Table>
              <thead>
                <tr>
                  <Th className="w-10">
                    <SelectAll />
                  </Th>
                  <Th>Participant</Th>
                  <Th>Pass</Th>
                </tr>
              </thead>
              <tbody>
                {holders.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <input
                        type="checkbox"
                        name="ids"
                        value={p.id}
                        aria-label={`Select ${p.name}`}
                        className="accent-orange size-4"
                      />
                    </td>
                    <td>
                      <span className="text-paper block font-medium">{p.name}</span>
                      <span className="text-subtle block truncate text-xs">
                        {p.email}
                        {p.teamName ? ` · ${p.teamName}` : ""}
                      </span>
                    </td>
                    <td>
                      {!p.hasPass ? (
                        <Badge>No pass yet</Badge>
                      ) : p.checkedInAt ? (
                        <Badge tone="success">Scanned in</Badge>
                      ) : p.emailedAt ? (
                        <Badge tone="teal">Emailed</Badge>
                      ) : (
                        <Badge tone="orange">Not sent</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination
              page={holdersPage}
              total={passes.eligible}
              pageSize={HOLDERS_PAGE}
              href={(n) =>
                `${base}?${new URLSearchParams({ ...(round ? { round: round.id } : {}), pp: String(n) })}`
              }
            />
          </ActionForm>
        </details>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Arrived"
          value={formatNumber(counts.arrived)}
          hint={`${pct}% of expected`}
        />
        <StatCard
          label="Expected"
          value={formatNumber(counts.total)}
          hint={round ? `In ${round.title}` : "Approved and registered"}
        />
        <StatCard
          label="Still to come"
          value={formatNumber(Math.max(0, counts.total - counts.arrived))}
        />
      </div>
      <div className="bg-ink-3 h-2 overflow-hidden rounded-full">
        <div className="bg-success h-full rounded-full" style={{ width: `${pct}%` }} />
      </div>

      <form action={base} className="flex gap-2">
        {round ? <input type="hidden" name="round" value={round.id} /> : null}
        <label className="relative flex-1">
          <Search className="text-subtle pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
          <input
            name="q"
            defaultValue={q}
            autoFocus
            autoComplete="off"
            placeholder="Name, email, team or pass code"
            aria-label="Search participants"
            className={cn(fieldClass, "py-4 pr-12 pl-12 text-lg")}
          />
          {q ? (
            <Link
              href={here}
              aria-label="Clear search"
              className="text-subtle hover:text-paper absolute top-1/2 right-4 -translate-y-1/2"
            >
              <X className="size-5" />
            </Link>
          ) : null}
        </label>
        <button type="submit" className={buttonStyles({ variant: "accent" })}>
          Find
        </button>
      </form>

      {!q && rows.length ? (
        <h2 className="text-subtle text-xs font-medium">Latest arrivals</h2>
      ) : null}

      {rows.length ? (
        <ul className="border-line divide-line divide-y rounded-xl border">
          {rows.map((r) => {
            const inside = !!r.checkedInAt;
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span className="bg-ink-3 text-paper rounded-lg px-2.5 py-1.5 font-mono text-sm tracking-widest">
                  {passCode(r.id)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-paper font-semibold">{r.name}</p>
                  <p className="text-subtle truncate text-xs">
                    {r.email} · {r.organisation}
                    {r.teamName ? ` · ${r.teamName}` : ""}
                  </p>
                </div>
                {r.review !== "approved" ? (
                  <Badge tone={r.review === "pending" ? "teal" : "neutral"}>
                    {r.review === "pending" ? "Not approved yet" : "Rejected"}
                  </Badge>
                ) : !r.inRound ? (
                  <Badge>Not in this round</Badge>
                ) : null}
                {inside ? (
                  <span className="text-success flex items-center gap-1.5 font-mono text-xs">
                    <CheckCircle2 className="size-4" /> {formatStamp(r.checkedInAt!.toISOString())}
                  </span>
                ) : null}
                <ActionForm
                  action={checkInAction}
                  hidden={{
                    hackathonId: h.id,
                    registrationId: r.id,
                    roundKey,
                    ...(inside ? { undo: "1" } : {}),
                  }}
                  inlineStatus
                >
                  {inside ? (
                    <SubmitButton variant="link" className="text-subtle text-xs">
                      <Undo2 className="size-3.5" /> Undo
                    </SubmitButton>
                  ) : (
                    <SubmitButton
                      variant="accent"
                      size="sm"
                      disabled={r.review !== "approved" || !r.inRound}
                    >
                      Check in
                    </SubmitButton>
                  )}
                </ActionForm>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={q ? `No one matches “${q}”` : "No one has checked in yet"}>
          {q
            ? "Try their email, team name or the 6-character code on their entry pass."
            : "Search a name or entry-pass code above to check someone in."}
        </EmptyState>
      )}
    </div>
  );
}
