import { siteConfig } from "@/config/site";
import type { Program } from "@/types/program";

import { toDate, toEndDate } from "./dates";
import { fullAddress } from "./location";

type CalendarEvent = {
  uid: string;
  title: string;
  description: string;
  location: string;
  url: string;
  start: Date;
  end: Date;
};

/** The program as one calendar entry, from the start to the end of the event. */
export function programEvent(program: Program): CalendarEvent {
  const url = `${siteConfig.url}/hackathons/${program.slug}`;
  return {
    uid: `${program.slug}@${new URL(siteConfig.url).hostname}`,
    title: program.title,
    description: `${program.tagline}\n\n${url}`.trim(),
    location: fullAddress(program) ?? url,
    url,
    start: toDate(program.startDate),
    end: toEndDate(program.endDate),
  };
}

/** 2026-10-19T09:30:00.000Z → 20261019T093000Z */
const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

export function calendarLinks(e: CalendarEvent) {
  const google = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(e.start)}/${stamp(e.end)}`,
    details: e.description,
    location: e.location,
  });
  const outlook = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: e.title,
    startdt: e.start.toISOString(),
    enddt: e.end.toISOString(),
    body: e.description,
    location: e.location,
  });
  const yahoo = new URLSearchParams({
    v: "60",
    title: e.title,
    st: stamp(e.start),
    et: stamp(e.end),
    desc: e.description,
    in_loc: e.location,
  });
  return {
    google: `https://calendar.google.com/calendar/render?${google}`,
    outlook: `https://outlook.live.com/calendar/0/deeplink/compose?${outlook}`,
    yahoo: `https://calendar.yahoo.com/?${yahoo}`,
  };
}

/** RFC 5545 text: escape specials, then fold lines at 75 octets. */
function icsText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function fold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  for (const char of line) {
    if (new TextEncoder().encode(current + char).length > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = char;
    } else current += char;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function toIcs(e: CalendarEvent, now = new Date()) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${siteConfig.name}//Programs//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(e.start)}`,
    `DTEND:${stamp(e.end)}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(e.description)}`,
    `LOCATION:${icsText(e.location)}`,
    `URL:${e.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n");
}

/** Google Maps search for a venue, which also opens the Maps app on phones. */
export function mapsUrl(venue: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;
}
