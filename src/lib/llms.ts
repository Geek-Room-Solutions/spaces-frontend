import { siteConfig } from "@/config/site";
import { posts } from "@/content/blog";
import { communityStats } from "@/content/story";
import { getProgramPage, getPublishedPrograms } from "@/lib/api/programs";
import { formatLongRange, formatStamp } from "@/lib/dates";
import { phrase, programMarkdown, summary } from "@/lib/program-facts";
import {
  getProgramStatus,
  getRegistrationTarget,
  registrationClosesAt,
  sortPrograms,
} from "@/lib/programs";
import type { Program } from "@/types/program";

/*
 * llms.txt (llmstxt.org): a Markdown map of the site for AI assistants and agents, with links
 * to the Markdown version of every event. Google Search ignores it; agents that read it get
 * the same facts the pages show.
 */

const RECENT_PAST = 10;

const stats = communityStats
  .map((s) => `${s.value}${s.suffix} ${s.label.toLowerCase()}`)
  .join(", ");

function line(p: Program) {
  const when = p.dateLabel ?? formatLongRange(p.startDate, p.endDate);
  const what = phrase(p);
  const open =
    getProgramStatus(p) !== "ended" && getRegistrationTarget(p).kind !== "closed"
      ? `; register by ${formatStamp(registrationClosesAt(p).toISOString())} IST`
      : "";
  return `- [${p.title}](${siteConfig.url}/hackathons/${p.slug}.md): ${what[0].toUpperCase()}${what.slice(1)} by ${p.organizer}, ${when}${open}.`;
}

async function programs() {
  const all = sortPrograms(await getPublishedPrograms());
  const current = all.filter((p) => getProgramStatus(p) !== "ended");
  const past = all
    .filter((p) => getProgramStatus(p) === "ended")
    .sort((a, b) => b.endDate.localeCompare(a.endDate))
    .slice(0, RECENT_PAST);
  return { current, past };
}

const intro = () => `# ${siteConfig.name} by ${siteConfig.organization}

> ${siteConfig.name} (${siteConfig.url.replace(/^https?:\/\//, "")}) is ${siteConfig.organization}'s platform for hackathons, meetups, workshops and hiring challenges. Builders find events and register for free; companies and communities host events on it, with registrations, teams, round submissions, judging and results in one place.

Base URL: ${siteConfig.url}/

${siteConfig.organization} is a builder community founded in 2023 in Delhi, India: ${stats}. It runs global online hackathons, in-person hackathons in Indian cities, hiring challenges and meetups with partner companies. Main site: ${siteConfig.mainSite}. Contact: ${siteConfig.email}.

All times on event pages are in Indian Standard Time (IST, UTC+5:30) unless stated otherwise.`;

const PAGES = `## Pages

- [All live and upcoming events](${siteConfig.url}/hackathons): browse and register for events.
- [For companies](${siteConfig.url}/for-companies): run a hackathon, hiring challenge or meetup with Geek Room, with past programs and numbers.
- [Host an event](${siteConfig.url}/host): host your own event on Spaces.
- [About Geek Room](${siteConfig.url}/about-us): the community, its story, chapters and team.
- [Partners](${siteConfig.url}/our-partners): companies that have run programs with Geek Room.
- [Contact](${siteConfig.url}/contact-us)`;

/** /llms.txt: the site, its live and upcoming events, recent past events and key pages. */
export async function llmsTxt() {
  const { current, past } = await programs();
  return [
    intro(),
    "",
    "## Live and upcoming events",
    "",
    ...(current.length
      ? current.map(line)
      : ["- No events are open right now. See the past events below."]),
    "",
    ...(past.length ? ["## Recent past events", "", ...past.map(line), ""] : []),
    PAGES,
    "",
    "## Optional",
    "",
    `- [Full details of every live and upcoming event](${siteConfig.url}/llms-full.txt): dates, schedule, eligibility, rules and FAQs in one file.`,
    ...posts.map((p) => `- [${p.title}](${siteConfig.url}/blog/${p.slug}): ${p.excerpt}`),
    "",
  ].join("\n");
}

/** /llms-full.txt: the intro plus every live and upcoming event in full. */
export async function llmsFullTxt() {
  const { current, past } = await programs();
  const pages = await Promise.all(current.map((p) => getProgramPage(p.slug)));
  const full = pages.flatMap((page) =>
    page ? [programMarkdown(page.program, { heading: "##" })] : [],
  );
  return [
    intro(),
    "",
    ...full,
    ...(past.length
      ? [
          "## Recent past events",
          "",
          ...past.map((p) => `- ${summary(p)} ${siteConfig.url}/hackathons/${p.slug}`),
          "",
        ]
      : []),
  ].join("\n");
}

export function markdownResponse(body: string) {
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
