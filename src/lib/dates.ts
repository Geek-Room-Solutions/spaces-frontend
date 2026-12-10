const TZ = "Asia/Kolkata";

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", timeZone: TZ });
const month = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: TZ });
const year = new Intl.DateTimeFormat("en-IN", { year: "numeric", timeZone: TZ });
const full = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: TZ,
});
const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: TZ,
});

/** Parse a date-only string as IST midnight so it never shifts a day across timezones. */
export function toDate(value: string) {
  return new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value);
}

/** End-of-day for date-only strings, so a one-day event stays live through that day. */
export function toEndDate(value: string) {
  return new Date(value.length === 10 ? `${value}T23:59:59+05:30` : value);
}

export function dayOf(value: string) {
  return day.format(toDate(value));
}

export function monthOf(value: string) {
  return month.format(toDate(value)).toUpperCase();
}

export function yearOf(value: string) {
  return year.format(toDate(value));
}

const dayMonth = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: TZ });

/** "10 Dec", for an IST calendar day (`YYYY-MM-DD`) or a timestamp. */
export function formatDay(value: string) {
  return dayMonth.format(toDate(value));
}

/** "Oct 8 - Oct 31" (same as card chips on the reference platform). */
export function formatShortRange(start: string, end: string) {
  const s = toDate(start);
  const e = toDate(end);
  const from = `${month.format(s)} ${day.format(s)}`;
  const to = `${month.format(e)} ${day.format(e)}`;
  return from === to ? from : `${from} - ${to}`;
}

/** "Oct 9, 2026 – Nov 29, 2026" */
export function formatLongRange(start: string, end: string) {
  const s = full.format(toDate(start));
  const e = full.format(toDate(end));
  return s === e ? s : `${s} – ${e}`;
}

/** "08 Oct 2026, 11:43 AM" */
export function formatStamp(value: string) {
  return stamp.format(toDate(value)).replace(/\b(am|pm)\b/, (m) => m.toUpperCase());
}

export function daysUntil(value: string, now = new Date()) {
  return Math.ceil((toEndDate(value).getTime() - now.getTime()) / 86_400_000);
}

/** "Closes in 3 days", "Closes in 5 hours", "Closes in 20 min". */
export function closesIn(iso: string, now = new Date()) {
  const ms = new Date(iso).getTime() - now.getTime();
  const hours = ms / 3_600_000;
  if (hours >= 48) return `Closes in ${Math.floor(hours / 24)} days`;
  if (hours >= 1)
    return `Closes in ${Math.floor(hours)} ${Math.floor(hours) === 1 ? "hour" : "hours"}`;
  return `Closes in ${Math.max(1, Math.ceil(ms / 60_000))} min`;
}
