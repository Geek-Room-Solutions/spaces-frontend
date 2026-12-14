import { siteConfig } from "@/config/site";
import { formatLongRange, formatStamp, formatShortRange, toDate, toEndDate } from "@/lib/dates";
import { placeLabel } from "@/lib/location";
import {
  CATEGORY_LABELS,
  getProgramStatus,
  getRegistrationTarget,
  registrationClosesAt,
} from "@/lib/programs";
import type { Program } from "@/types/program";

/*
 * One set of plain facts about an event, shared by its page title and description, its
 * structured data, its Markdown version (/hackathons/<slug>.md) and llms.txt, so search engines
 * and AI assistants read the same facts the page shows.
 */

/** Markdown and HTML-ish rich text as plain words. */
export function plain(text: string) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export const programUrl = (p: Pick<Program, "slug">) => `${siteConfig.url}/hackathons/${p.slug}`;

/** "Global Hackathon", "Hackathon", "Workshop": the event's kind, from its first category. */
export function kindLabel(p: Program) {
  const c = p.categories.find((x) => x !== "global-hackathon") ?? p.categories[0];
  return c ? CATEGORY_LABELS[c].replace(/^Global /, "") : "Event";
}

export const isGlobal = (p: Program) => p.categories.includes("global-hackathon");

/** "Online", "In person in Mumbai", "Hybrid, Bengaluru". */
export function formatLabel(p: Program) {
  if (p.mode === "online") return "Online";
  const place = placeLabel(p);
  return p.mode === "hybrid" ? `Hybrid, ${place}` : `In person in ${place}`;
}

export function venueLabel(p: Program) {
  if (p.mode === "online") return p.onlinePlatform ? `Online on ${p.onlinePlatform}` : "Online";
  const place = placeLabel(p);
  return p.venue && p.venue !== "Online" ? `${p.venue}, ${place}` : place;
}

export const isFree = (p: Program) => getRegistrationTarget(p).kind !== "external";

export function teamLabel(p: Program) {
  if (p.participation === "individual" || !p.teamSize) return "Individual participants";
  const { min, max } = p.teamSize;
  return min === max
    ? `Teams of ${max}`
    : min <= 1
      ? `Solo or teams of up to ${max}`
      : `Teams of ${min} to ${max}`;
}

/** "online global hackathon", "in-person hackathon in Mumbai": the event in a phrase. */
export function phrase(p: Program) {
  const kind = kindLabel(p).toLowerCase();
  if (p.mode === "online") return `online ${isGlobal(p) ? "global " : ""}${kind}`;
  return `${p.mode === "hybrid" ? "hybrid" : "in-person"} ${kind} in ${placeLabel(p)}`;
}

/** "Online Global Hackathon" or "Hackathon in Mumbai", for titles. */
function headline(p: Program) {
  const kind = kindLabel(p);
  if (p.mode === "online") return `Online ${isGlobal(p) ? "Global " : ""}${kind}`;
  return `${kind} in ${placeLabel(p)}`;
}

/**
 * The page title: the event name plus what and when, the words people search with ("Future
 * AGI Hacks: Online Global Hackathon, Dec 20 - Jan 16"). The layout appends " | Spaces".
 */
export function seoTitle(p: Program) {
  const base = `${p.title}: ${headline(p)}`;
  const dated = `${base}, ${p.dateLabel ?? formatShortRange(p.startDate, p.endDate)}`;
  // Search results cut titles near 60 characters (" | Spaces" follows).
  return dated.length <= 62 ? dated : base.length <= 62 ? base : p.title;
}

function sentence(s: string) {
  const t = plain(s);
  return !t ? "" : /[.!?…]$/.test(t) ? t : `${t}.`;
}

/**
 * The meta description: the tagline, then the facts an answer needs (kind, format, organizer,
 * dates, team size, cost, deadline), around 160 characters where it can be.
 */
export function seoDescription(p: Program) {
  const lead = sentence(p.tagline);
  const facts = `${isFree(p) ? "Free" : /^[aeiou]/.test(phrase(p)) ? "An" : "A"} ${phrase(p)} by ${p.organizer}, ${p.dateLabel ?? formatLongRange(p.startDate, p.endDate)}.`;
  const open = getRegistrationTarget(p).kind !== "closed" && getProgramStatus(p) !== "ended";
  const extra = open
    ? `${teamLabel(p)}. Register by ${formatStamp(registrationClosesAt(p).toISOString())} IST.`
    : `${teamLabel(p)}. Registrations are closed.`;
  const full = `${lead} ${facts} ${extra}`.trim();
  return full.length <= 300 ? full : `${full.slice(0, 297).trimEnd()}…`;
}

/** The event as plain sentences: what it is, who runs it, when and where. */
export function summary(p: Program) {
  const when = p.dateLabel ?? formatLongRange(p.startDate, p.endDate);
  const verb = getProgramStatus(p) === "ended" ? "was" : "is";
  const reach = isGlobal(p) ? ", open to participants worldwide" : "";
  const article = isFree(p) ? "a free" : /^[aeiou]/.test(phrase(p)) ? "an" : "a";
  return `${p.title} ${verb} ${article} ${phrase(p)}${reach}, organised by ${p.organizer} on ${siteConfig.name} (${when}).`;
}

const ist = (iso: string) => `${formatStamp(iso)} IST`;

/** The full event as Markdown, for /hackathons/<slug>.md and /llms-full.txt. */
export function programMarkdown(p: Program, opts: { heading?: "#" | "##" } = {}) {
  const h = opts.heading ?? "#";
  const sub = h === "#" ? "##" : "###";
  const status = getProgramStatus(p);
  const out: string[] = [];
  out.push(`${h} ${p.title}`, "");
  if (p.tagline) out.push(`> ${plain(p.tagline)}`, "");
  out.push(summary(p), "");

  const facts: [string, string | undefined][] = [
    ["Status", status === "ended" ? "Ended" : status === "live" ? "Live now" : "Upcoming"],
    ["Type", isGlobal(p) ? `Global ${kindLabel(p).toLowerCase()}` : kindLabel(p)],
    ["Format", formatLabel(p)],
    ["Where", venueLabel(p)],
    [
      "Dates",
      `${p.dateLabel ?? formatLongRange(p.startDate, p.endDate)} (${toDate(p.startDate).toISOString()} to ${toEndDate(p.endDate).toISOString()})`,
    ],
    [
      "Registration",
      getRegistrationTarget(p).kind === "external"
        ? `On the organizer's site: ${p.externalUrl ?? ""}`
        : status === "ended"
          ? "Closed"
          : `Free on Spaces${p.registrationOpensAt ? `, opens ${ist(p.registrationOpensAt)}` : ""}, closes ${ist(registrationClosesAt(p).toISOString())}`,
    ],
    ["Participation", teamLabel(p)],
    ["Prize pool", p.prizePool],
    ["Organizer", p.organizer],
    [
      "Partners",
      p.sponsors?.length
        ? p.sponsors.map((s) => `${s.name}${s.tier ? ` (${s.tier})` : ""}`).join(", ")
        : undefined,
    ],
    ["Registered", p.registered ? `${(p.participants ?? 0) + p.registered}` : undefined],
    ["Page", programUrl(p)],
    ["Contact", p.contactEmail ?? siteConfig.email],
  ];
  out.push(
    `${sub} Key facts`,
    "",
    ...facts.filter(([, v]) => v).map(([k, v]) => `- **${k}:** ${v}`),
    "",
  );

  if (p.overview?.length)
    out.push(`${sub} About`, "", ...p.overview.flatMap((x) => [x.trim(), ""]));
  if (p.schedule?.length) {
    out.push(`${sub} Schedule (IST)`, "");
    for (const s of p.schedule) {
      const desc = s.description ? `: ${s.description.trim()}` : "";
      out.push(`- **${s.title}**, ${ist(s.start)} to ${ist(s.end)}${desc}`);
    }
    out.push("");
  }
  if (p.themes?.length) {
    out.push(
      `${sub} Tracks / problem statements`,
      "",
      ...p.themes.map((t) => `- **${t.title}**${t.description ? `: ${t.description.trim()}` : ""}`),
      "",
    );
  }
  if (p.prizes?.length) {
    out.push(
      `${sub} Prizes`,
      "",
      ...p.prizes.map(
        (x) => `- **${x.title}**: ${x.value}${x.description ? `. ${x.description.trim()}` : ""}`,
      ),
      "",
    );
  }
  if (p.eligibility?.length)
    out.push(`${sub} Eligibility`, "", ...p.eligibility.map((e) => `- ${e.trim()}`), "");
  if (p.rules?.length) {
    out.push(`${sub} Rules`, "");
    for (const r of p.rules)
      out.push(`- **${r.title}**: ${plain([...r.body, ...(r.list ?? [])].join(" "))}`);
    out.push("");
  }
  if (p.faqs?.length) {
    out.push(`${sub} FAQ`, "");
    for (const f of p.faqs) out.push(`**${plain(f.question)}**`, f.answer.trim(), "");
  }
  return (
    out
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() + "\n"
  );
}
