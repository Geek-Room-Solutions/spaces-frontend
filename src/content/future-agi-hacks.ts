/**
 * Future AGI Hacks: the Future AGI-branded landing for the online hackathon Geek Room runs with
 * Future AGI for builders everywhere. Event data (dates, problem statements, prizes, schedule,
 * FAQs) comes from the API like any program; this file only holds the little the page says
 * about Future AGI itself, taken from futureagi.com.
 */

export const FUTURE_AGI_HACKS_SLUG = "future-agi-hacks";

export const futureAgi = {
  name: "Future AGI",
  url: "https://futureagi.com",
  line: "The open-source platform to simulate, evaluate, guard, observe and optimize AI agents.",
  links: [
    { label: "Docs", href: "https://docs.futureagi.com/" },
    { label: "GitHub", href: "https://github.com/future-agi/future-agi" },
    { label: "Discord", href: "https://discord.com/invite/n2tCUKBkAw" },
  ],
} as const;

/** Future AGI's loop, drawn as the hero orbit and listed once in the "built with" strip. */
export const loopStages = [
  { key: "SIM", title: "Simulate" },
  { key: "EVAL", title: "Evaluate" },
  { key: "GUARD", title: "Guard" },
  { key: "OBS", title: "Observe" },
  { key: "OPT", title: "Optimize" },
] as const;

/** Section shortcuts, styled as mission-control keys. */
export const launchSections = [
  { key: "A", id: "about", label: "About" },
  { key: "P", id: "problems", label: "Problem statements" },
  { key: "H", id: "how", label: "How it works" },
  { key: "R", id: "prizes", label: "Prizes" },
  { key: "S", id: "schedule", label: "Schedule" },
  { key: "Q", id: "faqs", label: "FAQ" },
] as const;
