import { ArrowRight, CalendarPlus, Globe2, MapPin, Swords, Upload } from "lucide-react";

import { LocalTime } from "@/components/ui/local-time";
import { RichText } from "@/components/shared/rich-text";
import { Badge } from "@/components/ui/badge";
import { dayOf, monthOf, toDate, toEndDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ProgramStage } from "@/types/program";

/** Google Calendar link for a stage, so builders can save deadlines in one click. */
function calendarUrl(programTitle: string, stage: ProgramStage) {
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const sp = new URLSearchParams({
    action: "TEMPLATE",
    text: `${programTitle}: ${stage.title}`,
    dates: `${fmt(toDate(stage.start))}/${fmt(toEndDate(stage.end))}`,
    details: stage.description.replace(/\*\*/g, ""),
  });
  return `https://calendar.google.com/calendar/render?${sp.toString()}`;
}

/** Vertical timeline: a date tile per stage on a rail; past stages fill, the live one glows. */
export function Schedule({
  programTitle,
  stages,
  now = new Date(),
}: {
  programTitle: string;
  stages: ProgramStage[];
  now?: Date;
}) {
  // With nothing live, flag the next stage so participants see what's coming.
  const anyLive = stages.some((s) => now >= toDate(s.start) && now <= toEndDate(s.end));
  const nextIndex = anyLive ? -1 : stages.findIndex((s) => now < toDate(s.start));
  return (
    <ol>
      {stages.map((stage, i) => {
        const live = now >= toDate(stage.start) && now <= toEndDate(stage.end);
        const past = now > toEndDate(stage.end);
        const last = i === stages.length - 1;
        return (
          <li
            key={stage.id ?? `${stage.title}-${i}`}
            className="relative grid grid-cols-[56px_1fr] gap-4 sm:gap-6"
          >
            {last ? null : (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[64px] bottom-2 left-[27px] w-0.5 rounded-full",
                  past ? "bg-paper/60" : "bg-line-strong",
                )}
              />
            )}
            <div
              className={cn(
                "grid size-14 place-items-center rounded-2xl text-center leading-none",
                live
                  ? "bg-orange text-white shadow-[0_10px_30px_-10px_var(--gr-orange)]"
                  : past
                    ? "bg-paper text-ink"
                    : "bg-ink-3 text-paper",
              )}
            >
              <span>
                <span className="block text-xl font-semibold tracking-tight">
                  {dayOf(stage.start).padStart(2, "0")}
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold tracking-wide opacity-75">
                  {monthOf(stage.start)}
                </span>
              </span>
            </div>

            <div className={cn("min-w-0 pt-1", last ? "pb-1" : "pb-10")}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-paper text-lg font-semibold tracking-tight">{stage.title}</h3>
                {live ? (
                  <Badge tone="orange">
                    <span className="bg-orange size-1.5 animate-pulse rounded-full" /> Live
                  </Badge>
                ) : null}
                {i === nextIndex ? <Badge tone="teal">Up next</Badge> : null}
                {stage.elimination ? (
                  <Badge>
                    <Swords className="size-3" /> Elimination
                  </Badge>
                ) : null}
              </div>
              <p className="prose-gr mt-1.5 !text-sm !leading-6">
                <RichText text={stage.description} />
              </p>
              <div className="text-subtle mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px]">
                <span className="inline-flex items-center gap-1.5 capitalize">
                  {stage.mode === "online" ? (
                    <Globe2 className="size-3.5" />
                  ) : (
                    <MapPin className="size-3.5" />
                  )}
                  {stage.mode}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <LocalTime iso={stage.start} /> <ArrowRight className="size-3" />{" "}
                  <LocalTime iso={stage.end} />
                </span>
                {stage.acceptsSubmissions ? (
                  <span className="text-paper inline-flex items-center gap-1.5 font-medium">
                    <Upload className="size-3.5" /> Submission window
                  </span>
                ) : null}
                {past ? null : (
                  <a
                    href={calendarUrl(programTitle, stage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange hover:text-orange-deep inline-flex items-center gap-1.5 font-medium"
                  >
                    <CalendarPlus className="size-3.5" /> Add to calendar
                  </a>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
