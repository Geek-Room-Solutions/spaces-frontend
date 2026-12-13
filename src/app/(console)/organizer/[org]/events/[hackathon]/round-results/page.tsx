import { Download, Eye } from "lucide-react";
import Link from "next/link";

import { ConsoleHeader, EmptyState } from "@/components/console/ui";
import { RestrictedSection } from "@/components/console/restricted-section";
import { RoundResultCard } from "@/components/event-dashboard/round-result-card";
import { consolePath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { canView, requireHackathonAccess } from "@/server/access";
import { roundResultsFor } from "@/server/round-results";

/**
 * Organizers' view of a published round's results: every team's rank and scores, a preview of
 * exactly what each team sees in its dashboard, and any team's certificate.
 */
export default async function RoundResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ team?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { team } = await searchParams;
  const access = await requireHackathonAccess(org, id);
  if (!canView(access, "participants"))
    return <RestrictedSection title="Round results" permission="participants" />;
  const round = roundResultsFor(access.hackathon.slug);
  const base = consolePath(org, id, "round-results");
  const certificate = (t: string) => `${base}/certificate?team=${encodeURIComponent(t)}`;

  if (!round)
    return (
      <div className="space-y-6">
        <ConsoleHeader title="Round results" description="Ranked results published for a round." />
        <EmptyState title="No round results for this event" />
      </div>
    );

  const preview = round.teams.find((t) => t.id === team);

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title={`Round results · ${round.title}`}
        description={`Each team sees only its own rank, scores and certificate in its dashboard, matched by any email on its submissions. The event page shows only the ${round.advancing} teams advancing, without ranks. Preview a team to see exactly what they see.`}
      />

      {preview ? (
        <div className="space-y-2">
          <p className="text-subtle text-xs">
            Preview: what <span className="text-paper font-medium">{preview.team}</span> sees in
            their dashboard ·{" "}
            <Link href={base} className="text-orange underline underline-offset-4">
              close
            </Link>
          </p>
          <div className="max-w-2xl">
            <RoundResultCard
              slug={access.hackathon.slug}
              round={round}
              mine={[preview]}
              certificateHref={certificate}
            />
          </div>
        </div>
      ) : null}

      <div className="border-line overflow-x-auto rounded-2xl border">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead className="bg-ink-3/60 text-subtle text-[11.5px]">
            <tr>
              <th className="px-3 py-2.5 font-medium">Rank</th>
              <th className="px-3 py-2.5 font-medium">Team · project</th>
              {round.criteria.map((c) => (
                <th key={c.key} className="px-2 py-2.5 text-right font-medium">
                  {c.label} <span className="opacity-60">/{c.max}</span>
                </th>
              ))}
              <th className="px-3 py-2.5 text-right font-medium">Total</th>
              <th className="px-3 py-2.5 font-medium">Emails</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {round.teams.map((t) => {
              const advancing = (t.rank ?? Infinity) <= round.advancing;
              return (
                <tr
                  key={t.id}
                  className={cn(
                    advancing && "bg-orange/[0.06]",
                    t.id === team && "outline-orange outline",
                  )}
                >
                  <td className="px-3 py-2.5 font-mono font-semibold">
                    {t.rank ? (
                      <span className={advancing ? "text-orange" : "text-paper"}>#{t.rank}</span>
                    ) : (
                      <span className="text-subtle">-</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="text-paper font-medium">
                      {t.team}
                      {advancing ? (
                        <span className="text-orange ml-2 text-[11px] font-semibold">
                          Advancing
                        </span>
                      ) : null}
                      {!t.scores ? (
                        <span className="text-subtle ml-2 text-[11px]">Not evaluated</span>
                      ) : null}
                    </p>
                    <p className="text-muted text-[12px]">{t.project}</p>
                  </td>
                  {round.criteria.map((c) => (
                    <td key={c.key} className="text-muted px-2 py-2.5 text-right tabular-nums">
                      {t.scores?.[c.key] ?? ""}
                    </td>
                  ))}
                  <td className="text-paper px-3 py-2.5 text-right font-semibold tabular-nums">
                    {t.scores?.total ?? ""}
                  </td>
                  <td
                    className="text-muted px-3 py-2.5 tabular-nums"
                    title="Accounts that will see this result"
                  >
                    {t.contacts.length}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <Link
                        href={`${base}?team=${encodeURIComponent(t.id)}`}
                        aria-label={`Preview ${t.team}'s result`}
                        title="Preview what they see"
                        className="border-line-strong hover:border-orange hover:text-orange grid size-8 place-items-center rounded-full border"
                      >
                        <Eye className="size-3.5" />
                      </Link>
                      {t.rank ? (
                        <a
                          href={certificate(t.id)}
                          aria-label={`Download ${t.team}'s certificate`}
                          title="Download certificate"
                          className="border-line-strong hover:border-orange hover:text-orange grid size-8 place-items-center rounded-full border"
                        >
                          <Download className="size-3.5" />
                        </a>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
