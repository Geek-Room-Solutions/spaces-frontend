"use client";

import { useEffect, useState } from "react";

import { formatStamp } from "@/lib/dates";

/** "GMT+8", "PST", "IST": the short name of a time zone at a moment. */
function zoneName(date: Date, timeZone: string) {
  if (timeZone === "Asia/Kolkata" || timeZone === "Asia/Calcutta") return "IST";
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? timeZone;
}

const local = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone,
  })
    .format(date)
    .replace(/\b(am|pm)\b/, (m) => m.toUpperCase());

/**
 * A date and time in the visitor's own time zone, with the zone named ("08 Jan 2027, 02:29 AM
 * GMT+8"). The server doesn't know the visitor's zone, so it renders IST and the browser swaps in
 * local time after loading; the full IST time stays in the tooltip.
 */
export function LocalTime({ iso, className }: { iso: string; className?: string }) {
  const ist = `${formatStamp(iso)} IST`;
  const [text, setText] = useState(ist);
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const date = new Date(iso);
    if (!zone || Number.isNaN(date.getTime())) return;
    setText(`${local(date, zone)} ${zoneName(date, zone)}`);
  }, [iso]);
  return (
    <time dateTime={iso} title={ist} className={className} suppressHydrationWarning>
      {text}
    </time>
  );
}
