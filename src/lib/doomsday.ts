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
export const DOOMSDAY_PASSES: Record<string, { title: string; accent: string; line: string }> = {
  "bombay-hacks": { title: "Bombay Hacks", accent: "#f5b941", line: "The city holds the line" },
  "future-agi-hacks": {
    title: "Future AGI Hacks",
    accent: "#2ee07e",
    line: "The machines are watching",
  },
  "graft-hacks": { title: "Graft Hacks", accent: "#ff3d8b", line: "Forged before the end" },
};

/** The signed-in holder's pass for an event, as a PNG (see the doomsday-pass route). */
export function doomsdayPassUrl(slug: string): string {
  return `/dashboard/${encodeURIComponent(slug)}/doomsday-pass`;
}

/**
 * The saved file's name, e.g. Doomsday-Pass-Graft-Hacks-Asha-Rao.png. ASCII letters and digits
 * only, so it is safe in a Content-Disposition header and on every file system.
 */
export function doomsdayPassFilename(event: string, holder?: string | null): string {
  const part = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "") // accents off: José → Jose
      .replace(/[^A-Za-z0-9]+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join("-");
  return ["Doomsday-Pass", part(event), part(holder ?? "")].filter(Boolean).join("-") + ".png";
}

/** The line people post with their pass. */
export function doomsdayShareText(event: string): string {
  return `Got my limited-edition Doomsday pass for ${event} on Spaces by Geek Room. Building before the clock runs out.`;
}
