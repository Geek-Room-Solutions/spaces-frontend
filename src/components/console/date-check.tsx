"use client";

import { AlertCircle, AlertTriangle, CalendarCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Line = { severity: "error" | "warning" | "ok"; text: string };

const DAY = 86_400_000;

function parse(value: string | undefined | null) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

const fmt = (d: Date, withYear = true) =>
  d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
  });

function span(start: Date, end: Date) {
  const ms = end.getTime() - start.getTime();
  if (ms < DAY) {
    const hours = Math.round(ms / 3_600_000);
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const days = Math.round(ms / DAY);
  return `${days} day${days === 1 ? "" : "s"}`;
}

/** Plain-language verdict on a start / end (and optional deadline) entered in a form. */
export function describeDates(
  values: { start: Date | null; end: Date | null; deadline?: Date | null },
  within?: { start: Date; end: Date } | null,
  now = new Date(),
): Line[] {
  const { start, end, deadline } = values;
  const lines: Line[] = [];
  // Deadline on its own (registration settings): compare it with the event's dates.
  if ((!start || !end) && deadline && within) {
    if (deadline > within.end)
      return [{ severity: "error", text: `Closes after the event ends (${fmt(within.end)}).` }];
    if (deadline < now && within.end > now)
      return [
        { severity: "warning", text: "This deadline has passed, so registrations are closed." },
      ];
    const days = Math.round((within.end.getTime() - deadline.getTime()) / DAY);
    return [
      {
        severity: "ok",
        text:
          days > 0
            ? `Closes ${days} day${days === 1 ? "" : "s"} before the event ends.`
            : "Closes as the event ends.",
      },
    ];
  }
  if (!start || !end) return lines;
  if (end <= start)
    return [{ severity: "error", text: "Ends before it starts. Check the end date." }];

  const sameYear = start.getFullYear() === end.getFullYear();
  lines.push({
    severity: "ok",
    text: `Runs ${span(start, end)}: ${fmt(start, !sameYear)} – ${fmt(end)}.`,
  });
  if (end.getTime() - start.getTime() > 180 * DAY)
    lines.push({ severity: "warning", text: "That's over six months long. Check the year." });
  if (start.getTime() - now.getTime() > 400 * DAY)
    lines.push({ severity: "warning", text: "Starts more than a year from now. Check the year." });
  if (end < now) lines.push({ severity: "warning", text: "These dates are already in the past." });
  if (deadline) {
    if (deadline > end)
      lines.push({ severity: "error", text: "Registrations would close after the event ends." });
    else if (deadline < now && end > now)
      lines.push({ severity: "warning", text: "The registration deadline has already passed." });
  }
  if (
    within &&
    (start.getTime() < within.start.getTime() - 60 * DAY ||
      end.getTime() > within.end.getTime() + DAY)
  )
    lines.push({
      severity: "warning",
      text: `Falls outside the event (${fmt(within.start)} – ${fmt(within.end)}).`,
    });
  return lines;
}

/**
 * Drop inside a form next to its date fields. Reads them by name as they change (the date
 * picker fires input events) and explains problems before anyone hits Save.
 */
export function DateCheck({
  start,
  end,
  deadline,
  within,
  className,
}: {
  /** Field names. Leave out start/end to check a deadline against `within`. */
  start?: string;
  end?: string;
  deadline?: string;
  /** The event's own dates, for phases and sessions. ISO strings. */
  within?: { start: string; end: string };
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const withinStart = within?.start;
  const withinEnd = within?.end;

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    // By name only: the picker's trigger button carries the field's id.
    const field = (name: string) =>
      form.querySelector<HTMLInputElement>(`input[name="${CSS.escape(name)}"]`)?.value ?? null;
    const update = () =>
      setLines(
        describeDates(
          {
            start: start ? parse(field(start)) : null,
            end: end ? parse(field(end)) : null,
            deadline: deadline ? parse(field(deadline)) : null,
          },
          withinStart && withinEnd
            ? { start: new Date(withinStart), end: new Date(withinEnd) }
            : null,
        ),
      );
    update();
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    const onReset = () => queueMicrotask(update);
    form.addEventListener("reset", onReset);
    return () => {
      form.removeEventListener("input", update);
      form.removeEventListener("change", update);
      form.removeEventListener("reset", onReset);
    };
  }, [start, end, deadline, withinStart, withinEnd]);

  return (
    <div
      ref={ref}
      aria-live="polite"
      className={cn("space-y-1", !lines.length && "hidden", className)}
    >
      {lines.map((l) => {
        const Icon =
          l.severity === "error"
            ? AlertCircle
            : l.severity === "warning"
              ? AlertTriangle
              : CalendarCheck;
        return (
          <p
            key={l.text}
            className={cn(
              "flex items-start gap-1.5 text-xs",
              l.severity === "error" && "text-red-400",
              l.severity === "warning" && "text-amber-300",
              l.severity === "ok" && "text-subtle",
            )}
          >
            <Icon className="mt-px size-3.5 shrink-0" />
            {l.text}
          </p>
        );
      })}
    </div>
  );
}
