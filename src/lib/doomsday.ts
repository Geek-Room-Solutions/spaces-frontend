/**
 * The Doomsday limited edition: a site-wide theme and a free pass for registered participants,
 * until the end of 25 December 2026 (IST). Everything keys off this date, checked in the visitor's
 * browser, so the theme turns itself off without a deploy.
 */
export const DOOMSDAY_ENDS_AT = Date.parse("2026-12-25T23:59:59+05:30");

export function doomsdayActive(now: number = Date.now()): boolean {
  return now < DOOMSDAY_ENDS_AT;
}

/** A stable pass number for a registration: DD-XXXXXX from its id. */
export function doomsdayPassNumber(registrationId: string): string {
  let h = 2166136261;
  for (const c of registrationId) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return `DD-${((h >>> 0) % 1_000_000).toString().padStart(6, "0")}`;
}

/** The three hackathons with a Doomsday pass, each with its own artwork, accent and line. */
export const DOOMSDAY_PASSES: Record<string, { accent: string; line: string }> = {
  "bombay-hacks": { accent: "#f5b941", line: "The city holds the line" },
  "future-agi-hacks": { accent: "#2ee07e", line: "The machines are watching" },
  "graft-hacks": { accent: "#ff3d8b", line: "Forged before the end" },
};
