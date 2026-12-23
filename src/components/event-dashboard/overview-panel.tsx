import { ArrowRight, ArrowUpRight, Award, Pin, Trophy, Upload } from "lucide-react";
import Link from "next/link";

import { ShowcaseSetting } from "@/components/event-dashboard/showcase-setting";

import { LocalTime } from "@/components/ui/local-time";
import { AboutText } from "@/components/hackathon/about-text";
import { SectionCard } from "@/components/hackathon/section-card";
import { Badge } from "@/components/ui/badge";
import type { ReadyDashboard } from "@/lib/api/registrations";
import { dayOf, monthOf } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** The overview tab: wins and certificate first, then announcements and the round timeline. */
export function OverviewPanel({ data, now }: { data: ReadyDashboard; now: Date }) {
  const slug = data.hackathon.slug;
  const certificate = data.certificate;

  return (
    <div className="space-y-4">
      {data.wins.length ? (
        <Link
          href={`/hackathons/${slug}#winners`}
          className="group relative block overflow-hidden rounded-[28px] bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] p-6 text-white sm:p-8"
        >
          <p className="flex items-center gap-2 text-[13px] font-semibold text-white/85">
            <Trophy className="size-4" /> Results are out
          </p>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">You won!</p>
          <ul className="mt-2 space-y-0.5 text-sm text-white/85">
            {data.wins.map((w) => (
              <li key={`${w.prize}-${w.project}`}>
                {w.prize} · {w.value} for {w.project}
              </li>
            ))}
          </ul>
          <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium">
            See all winners{" "}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      ) : null}

      {certificate?.issued ? (
        <Link
          href={`/certificates/${certificate.id}`}
          className="group surface flex items-center gap-4 rounded-[24px] p-5 transition-transform duration-300 hover:-translate-y-0.5"
        >
          <span className="bg-orange-soft text-orange grid size-12 shrink-0 place-items-center rounded-2xl">
            <Award className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-paper block font-semibold">Your certificate is ready</span>
            <span className="text-muted block text-sm">
              {certificate.wins.length ? "Achievement" : "Participation"} · download the PDF or
              share the link
            </span>
          </span>
          <ArrowUpRight className="text-subtle group-hover:text-orange size-4 shrink-0" />
        </Link>
      ) : null}

      <ShowcaseSetting slug={slug} />

      <SectionCard id="announcements" eyebrow="Updates" title="Announcements" className="sm:p-8">
        {data.announcements.length ? (
          <ul className="space-y-3">
            {data.announcements.map((a) => (
              <li
                key={a.id}
                className={cn(
                  "rounded-[22px] p-5",
                  a.pinned ? "border-orange/30 bg-orange-soft border" : "bg-ink-3/50",
                )}
              >
                <p className="text-subtle flex items-center gap-1.5 text-[12.5px]">
                  {a.pinned ? (
                    <span className="text-orange inline-flex items-center gap-1 font-medium">
                      <Pin className="size-3" /> Pinned ·
                    </span>
                  ) : null}
                  <LocalTime iso={a.createdAt.toISOString()} />
                </p>
                <p className="text-paper mt-1.5 font-semibold tracking-tight">{a.title}</p>
                <div className="text-muted mt-1.5 space-y-2 text-sm leading-relaxed">
                  <AboutText paragraphs={a.body.split(/\n\s*\n/)} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">
            No announcements yet. Updates from the organisers will show up here.
          </p>
        )}
      </SectionCard>

      {data.phases.length ? (
        <SectionCard id="timeline" eyebrow="Schedule" title="Timeline" className="sm:p-8">
          <Timeline phases={data.phases} now={now} />
        </SectionCard>
      ) : null}
    </div>
  );
}

/** The rounds on a rail, as on the program page: past ones fill, the live one glows. */
function Timeline({ phases, now }: { phases: ReadyDashboard["phases"]; now: Date }) {
  return (
    <ol>
      {phases.map((p, i) => {
        const live = now >= p.startsAt && now <= p.endsAt;
        const past = now > p.endsAt;
        const last = i === phases.length - 1;
        const start = p.startsAt.toISOString();
        return (
          <li key={p.id} className="relative grid grid-cols-[48px_1fr] gap-4">
            {last ? null : (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[56px] bottom-2 left-[23px] w-0.5 rounded-full",
                  past ? "bg-paper/60" : "bg-line-strong",
                )}
              />
            )}
            <div
              className={cn(
                "grid size-12 place-items-center rounded-2xl text-center leading-none",
                live
                  ? "bg-orange text-white shadow-[0_10px_30px_-10px_var(--gr-orange)]"
                  : past
                    ? "bg-paper text-ink"
                    : "bg-ink-3 text-paper",
              )}
            >
              <span>
                <span className="block text-lg font-semibold tracking-tight">
                  {dayOf(start).padStart(2, "0")}
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold tracking-wide opacity-75">
                  {monthOf(start)}
                </span>
              </span>
            </div>

            <div className={cn("min-w-0 pt-1", last ? "pb-1" : "pb-8")}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-paper font-semibold tracking-tight">{p.title}</h3>
                {live ? (
                  <Badge tone="orange">
                    <span className="bg-orange size-1.5 animate-pulse rounded-full" /> Live
                  </Badge>
                ) : null}
              </div>
              <p className="text-subtle mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]">
                <span className="inline-flex items-center gap-1.5">
                  <LocalTime iso={start} /> <ArrowRight className="size-3" />{" "}
                  <LocalTime iso={p.endsAt.toISOString()} />
                </span>
                {p.acceptsSubmissions ? (
                  <span className="text-paper inline-flex items-center gap-1.5 font-medium">
                    <Upload className="size-3.5" /> Submission window
                  </span>
                ) : null}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
