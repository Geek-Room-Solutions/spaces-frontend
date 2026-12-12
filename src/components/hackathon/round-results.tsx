"use client";

import {
  ArrowRight,
  ChevronDown,
  Download,
  ExternalLink,
  Loader2,
  Search,
  Trophy,
} from "lucide-react";
import { useMemo, useState } from "react";

import type { RoundResults as Results, RoundTeam } from "@/content/round-results";
import { cn } from "@/lib/utils";

const SHOWN = 12;

/** Builds the team's certificate in the browser (the template and fonts load on first use). */
async function downloadCertificate(results: Results, team: RoundTeam) {
  const [{ fillTeamCertificate }, template, display, mono] = await Promise.all([
    import("@/lib/certificates/fill-team-certificate"),
    fetch(results.certificate.template).then((r) => r.arrayBuffer()),
    fetch("/certificates/fonts/inter-semibold.ttf").then((r) => r.arrayBuffer()),
    fetch("/certificates/fonts/jetbrains-mono-medium.ttf").then((r) => r.arrayBuffer()),
  ]);
  const bytes = await fillTeamCertificate({ template, display, mono }, results.certificate.layout, {
    team: team.team,
    rank: team.rank!,
  });
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${results.certificate.file} - ${team.team.replace(/[\\/:*?"<>|]/g, "")}.pdf`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function CertificateButton({
  results,
  team,
  light,
  compact,
}: {
  results: Results;
  team: RoundTeam;
  light?: boolean;
  /** Icon only, for table rows. */
  compact?: boolean;
}) {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        try {
          await downloadCertificate(results, team);
          setState("idle");
        } catch {
          setState("error");
        }
      }}
      aria-label={compact ? `Download ${team.team}'s certificate` : undefined}
      title={compact ? "Download certificate" : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full text-[12.5px] font-medium transition-colors disabled:opacity-60",
        compact ? "size-8 justify-center" : "px-3 py-1.5",
        light
          ? "bg-white/15 text-white hover:bg-white/25"
          : "border-line-strong text-paper hover:border-orange hover:text-orange border",
      )}
    >
      {state === "busy" ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Download className="size-3.5" />
      )}
      {compact ? null : state === "error" ? "Try again" : "Certificate"}
    </button>
  );
}

const match = (t: RoundTeam, q: string) =>
  !q || `${t.team} ${t.project}`.toLowerCase().includes(q.toLowerCase());

/**
 * A round's published results on the event page: the teams advancing, a search to find your
 * team, the full ranking with every criterion, and a certificate download per evaluated team.
 */
export function RoundResults({ results }: { results: Results }) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const evaluated = useMemo(() => results.teams.filter((t) => t.scores), [results]);
  const missing = useMemo(() => results.teams.filter((t) => !t.scores), [results]);
  const finalists = evaluated.filter((t) => (t.rank ?? Infinity) <= results.advancing);
  const rows = evaluated.filter((t) => match(t, query));
  const shown = query || all ? rows : rows.slice(0, SHOWN);
  const absent = missing.filter((t) => match(t, query));

  return (
    <div className="space-y-6">
      <div className="bg-orange/10 border-orange/30 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border px-4 py-3 text-sm">
        <span className="text-paper font-semibold">{results.title} results are out</span>
        <span className="text-muted">
          Top {results.advancing} go to the {results.next.title.toLowerCase()} on{" "}
          {results.next.date}. Every team that presented can download its certificate.
        </span>
      </div>

      {/* Finalists */}
      <div>
        <p className="text-subtle flex items-center gap-2 text-[12px] font-semibold tracking-[0.12em] uppercase">
          <Trophy className="text-orange size-3.5" /> Advancing to the{" "}
          {results.next.title.toLowerCase()}
        </p>
        <ol className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {finalists.map((t, i) => (
            <li
              key={t.id}
              className={cn(
                "flex items-center gap-3 rounded-2xl p-3.5",
                i === 0
                  ? "bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] text-white sm:col-span-2"
                  : "bg-ink-3/60",
              )}
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl font-mono text-sm font-semibold",
                  i === 0 ? "bg-white/20" : "bg-orange/15 text-orange",
                )}
              >
                #{t.rank}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "truncate font-semibold tracking-tight",
                    i === 0 ? "text-lg" : "text-paper",
                  )}
                >
                  {t.team}
                </p>
                <p
                  className={cn("truncate text-[12.5px]", i === 0 ? "text-white/80" : "text-muted")}
                >
                  {t.project} · {t.scores!.total}/{results.maxScore}
                </p>
              </div>
              <CertificateButton results={results} team={t} light={i === 0} />
            </li>
          ))}
        </ol>
      </div>

      {/* Full ranking */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-subtle text-[12px] font-semibold tracking-[0.12em] uppercase">
            Full ranking · {evaluated.length} teams evaluated
          </p>
          <label className="border-line-strong focus-within:border-orange flex w-full items-center gap-2 rounded-full border px-3 py-1.5 sm:w-64">
            <Search className="text-subtle size-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find your team or project"
              aria-label="Find your team or project"
              className="text-paper placeholder:text-subtle w-full bg-transparent text-sm outline-none"
            />
          </label>
        </div>

        <div className="border-line mt-3 overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[600px] text-left text-[13px]">
            <thead className="bg-ink-3/60 text-subtle text-[11.5px]">
              <tr>
                <th className="px-3 py-2.5 font-medium">Rank</th>
                <th className="px-3 py-2.5 font-medium">Team · project</th>
                {results.criteria.map((c) => (
                  <th key={c.key} className="px-1.5 py-2 text-right leading-tight font-medium">
                    {c.label}
                    <span className="block opacity-60">/{c.max}</span>
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right font-medium">Total</th>
                <th className="px-3 py-2.5 font-medium">
                  <span className="sr-only">Certificate</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {shown.map((t) => {
                const advancing = (t.rank ?? Infinity) <= results.advancing;
                return (
                  <tr key={t.id} className={advancing ? "bg-orange/[0.06]" : undefined}>
                    <td className="px-3 py-2.5 font-mono font-semibold">
                      <span className={advancing ? "text-orange" : "text-paper"}>#{t.rank}</span>
                    </td>
                    <td className="max-w-[220px] px-3 py-2.5">
                      <p className="text-paper truncate font-medium">
                        {t.team}
                        {advancing ? (
                          <span className="text-orange ml-2 text-[11px] font-semibold">
                            Finalist
                          </span>
                        ) : null}
                      </p>
                      <a
                        href={t.repo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted hover:text-orange inline-flex max-w-full items-center gap-1 truncate text-[12px]"
                      >
                        <span className="truncate">{t.project}</span>
                        <ExternalLink className="size-3 shrink-0" />
                      </a>
                    </td>
                    {results.criteria.map((c) => (
                      <td key={c.key} className="text-muted px-2 py-2.5 text-right tabular-nums">
                        {t.scores![c.key]}
                      </td>
                    ))}
                    <td className="text-paper px-3 py-2.5 text-right font-semibold tabular-nums">
                      {t.scores!.total}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <CertificateButton results={results} team={t} compact />
                    </td>
                  </tr>
                );
              })}
              {!shown.length ? (
                <tr>
                  <td
                    colSpan={results.criteria.length + 4}
                    className="text-muted px-3 py-6 text-center"
                  >
                    No evaluated team matches &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {!query && rows.length > SHOWN ? (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="text-orange mt-3 inline-flex items-center gap-1 text-sm font-medium"
          >
            {all ? "Show fewer" : `Show all ${rows.length} teams`}
            <ChevronDown className={cn("size-4 transition-transform", all && "rotate-180")} />
          </button>
        ) : null}
      </div>

      {/* Did not present */}
      {absent.length ? (
        <details className="group" open={Boolean(query)}>
          <summary className="text-muted hover:text-paper flex cursor-pointer list-none items-center gap-1 text-sm">
            Not evaluated ({absent.length}): did not present in this round
            <ArrowRight className="size-3.5 transition-transform group-open:rotate-90" />
          </summary>
          <ul className="text-muted mt-3 flex flex-wrap gap-2 text-[12.5px]">
            {absent.map((t) => (
              <li key={t.id} className="bg-ink-3/60 rounded-full px-3 py-1">
                {t.team} · {t.project}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
