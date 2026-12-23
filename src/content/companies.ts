import { asset } from "@/lib/asset";
/**
 * "For Companies": the formats Geek Room runs, how a program runs from brief to report, and the
 * proof. Numbers come from Geek Room's own event pages and case studies (geekroom.co.in).
 */

export type FormatKey = "global" | "india" | "virtual" | "office" | "hiring" | "meetups";

export type Example = {
  name: string;
  partner?: string;
  where: string;
  image: string;
  stats: { value: string; label: string }[];
};

export type Format = {
  key: FormatKey;
  label: string;
  title: string;
  line: string;
  gets: string[];
  examples: Example[];
};

export const formats: Format[] = [
  {
    key: "global",
    label: "Global online",
    title: "A global hackathon on your stack",
    line: "Fully online and open to builders anywhere, with every project built on your product.",
    gets: [
      "Tracks designed around your SDK, API or platform",
      "Builders from every time zone, judged on a shared rubric",
      "Every submission link, plus a usage report",
    ],
    examples: [
      {
        name: "Infer-a-thon",
        partner: "Superlinked",
        where: "Online · worldwide",
        image: asset("/images/programs/infer-a-thon-superlinked/banner.webp"),
        stats: [
          { value: "1,267", label: "Registrations" },
          { value: "175", label: "Projects submitted" },
        ],
      },
      {
        name: "Global AI Hackathon",
        partner: "Bifrost by Maxim AI",
        where: "Online · worldwide",
        image: asset("/images/events/global-ai-hackathon.webp"),
        stats: [
          { value: "$11.5K", label: "Prize pool" },
          { value: "Worldwide", label: "Any country, teams of 1–4" },
        ],
      },
      {
        name: "Pears Global Hackathon",
        partner: "Pears Technology",
        where: "Online · worldwide",
        image: asset("/images/events/pears-global-hackathon.jpg"),
        stats: [
          { value: "$5,000", label: "Prize pool" },
          { value: "Free", label: "Open to anyone" },
        ],
      },
    ],
  },
  {
    key: "india",
    label: "India in person",
    title: "A flagship finale in an Indian city",
    line: "Thousands apply, the best teams build in one room, and your engineers are there with them.",
    gets: [
      "Your track at a flagship, or a hackathon of your own",
      "Profile-based shortlisting of every team",
      "Venue, food, stage and run of show handled",
    ],
    examples: [
      {
        name: "Code Kshetra 2.0",
        partner: "Groq · Pathway",
        where: "Delhi · Feb 2025",
        image: asset("/images/events/code-kshetra-2.jpg"),
        stats: [
          { value: "14,500+", label: "Applications" },
          { value: "150", label: "Spots in the room" },
        ],
      },
      {
        name: "HackBLR",
        partner: "Vapi · Qdrant · MLH",
        where: "Bengaluru · Apr 2026",
        image: asset("/images/events/hackblr.png"),
        stats: [
          { value: "1,500+", label: "People in one room" },
          { value: "100+", label: "Companies" },
        ],
      },
    ],
  },
  {
    key: "virtual",
    label: "India virtual",
    title: "Online rounds across India",
    line: "Online rounds reach every campus, and an in-person finale can follow if you want one.",
    gets: [
      "Reach students and professionals across India",
      "Live coding jams with surprise problem statements",
      "Online rounds, then an optional on-site finale",
    ],
    examples: [
      {
        name: "AI Race Month",
        partner: "GrandPrix at Paytm",
        where: "Online → Noida · Aug 2026",
        image: asset("/images/events/grand-prix.jpg"),
        stats: [
          { value: "500+", label: "Teams" },
          { value: "175+", label: "Colleges" },
        ],
      },
      {
        name: "Vibe-a-thon 2.0",
        partner: "OmniDimension",
        where: "Online · Jun 2025",
        image: asset("/images/events/vibe-a-thon-2.jpg"),
        stats: [
          { value: "10 h", label: "Live vibe-coding jam" },
          { value: "Online", label: "Open to builders anywhere" },
        ],
      },
    ],
  },
  {
    key: "office",
    label: "At your office",
    title: "An exclusive hackathon on your floor",
    line: "Your brand, your problem statements, and the sharpest builders we know in your office.",
    gets: [
      "Problem statements on your product",
      "Your engineers mentor and judge with our network",
      "Recap content across our channels",
    ],
    examples: [
      {
        name: "Code Cubicle 3.0",
        partner: "Mastercard",
        where: "Gurugram · Sep 2024",
        image: asset("/images/events/code-cubicle-3.jpg"),
        stats: [
          { value: "1st", label: "Exclusive hackathon" },
          { value: "On site", label: "At the Mastercard office" },
        ],
      },
      {
        name: "Code Cubicle 6.0",
        partner: "Finale at Paytm",
        where: "Noida · Oct 2026",
        image: asset("/images/events/code-cubicle-6.webp"),
        stats: [
          { value: "3,700+", label: "Builders registered" },
          { value: "1,631", label: "Teams formed" },
        ],
      },
    ],
  },
  {
    key: "hiring",
    label: "Hiring challenge",
    title: "Hire on what builders ship",
    line: "Candidates solve your real problems and your panel judges the work, not the CV.",
    gets: [
      "Profile shortlisting before the build",
      "Your tech panel scores every project",
      "Pre-placement interviews for the best",
    ],
    examples: [
      {
        name: "HackSmart",
        partner: "Battery Smart",
        where: "Gurugram · 2 editions",
        image: asset("/images/events/hacksmart.png"),
        stats: [
          { value: "2", label: "Editions" },
          { value: "PPIs", label: "Pre-placement interviews" },
        ],
      },
      {
        name: "Hire-A-Thon",
        partner: "InvoLead",
        where: "Gurugram · Nov 2024",
        image: asset("/images/events/hire-a-thon.jpg"),
        stats: [
          { value: "1st", label: "Hiring hackathon" },
          { value: "On site", label: "Real problem statements" },
        ],
      },
    ],
  },
  {
    key: "meetups",
    label: "Meetups & talks",
    title: "Meetups, talks and sessions",
    line: "Put your engineers on stage in front of builders who actually use the tools.",
    gets: [
      "Speaker slots at Geek Room meetups",
      "Workshops and sessions on your tech",
      "Campaigns across our community channels",
    ],
    examples: [
      {
        name: "Geek Room Meetups",
        partner: "Three editions",
        where: "Noida · Gurugram",
        image: asset("/images/events/meetup-3.jpg"),
        stats: [
          { value: "3", label: "Meetups" },
          { value: "35+", label: "Speakers and mentors" },
        ],
      },
      {
        name: "Speaker sessions",
        partner: "Engineers, founders, data scientists",
        where: "Online and in person",
        image: asset("/images/events/meetup-1.jpg"),
        stats: [
          { value: "35+", label: "Speakers so far" },
          { value: "150K+", label: "Builders to reach" },
        ],
      },
    ],
  },
];

/** From brief to report: how a program runs, in weeks. */
export const pipeline = [
  {
    key: "brief",
    title: "Brief",
    week: "Week 0",
    line: "Tracks and problem statements built around your product.",
  },
  {
    key: "launch",
    title: "Launch",
    week: "Week 1–2",
    line: "Your event page goes live and the campaign starts.",
  },
  {
    key: "reach",
    title: "Reach",
    week: "Week 2–5",
    line: "Promotion to 150K+ builders, chapters and socials.",
  },
  {
    key: "shortlist",
    title: "Shortlist",
    week: "Week 5–6",
    line: "We review every profile and team.",
  },
  {
    key: "build",
    title: "Build",
    week: "Week 6–7",
    line: "Teams build, with your engineers as mentors.",
  },
  {
    key: "judge",
    title: "Judge",
    week: "Week 7–8",
    line: "Your panel and ours, on a rubric agreed up front.",
  },
  {
    key: "report",
    title: "Report",
    week: "Week 8",
    line: "Winners, recap content and every project link.",
  },
] as const;

/** Code Cubicle 5.0, as published: who applied, who was shortlisted, who reached the finale. */
export const funnel = {
  event: "Code Cubicle 5.0 · Microsoft Bengaluru",
  steps: [
    { value: 3741, label: "Registrations" },
    { value: 250, label: "Teams shortlisted" },
    { value: 15, label: "Teams in the finale" },
  ],
};

export const includes = [
  "Problem statements on your product",
  "Mentors and judges",
  "Promotion to 150K+ builders",
  "Winner showcase and content",
  "Post-event usage report",
  "Talent shortlist on request",
  "Judging and prize ops",
  "Social and video coverage",
];

export const companyStats = [
  { value: 150, suffix: "K+", label: "Builders in the community" },
  { value: 25, suffix: "K+", label: "Hackathon registrations" },
  { value: 80, suffix: "+", label: "Events run" },
  { value: 500, suffix: "+", label: "Companies our builders work at" },
];

/** What a partner built with Geek Room, for the partner wall. */
export const partnerStories: Record<string, string> = {
  Vapi: "HackBLR: tracks across voice AI",
  Groq: "Code Kshetra 2.0: 14,500+ applications for 150 spots",
  Mastercard: "Code Cubicle 3.0: our first exclusive hackathon",
  Qdrant: "HackBLR: 1,500+ builders in one room",
  Omnidimension: "Vibe-a-thon 2.0: live surprise problem statements",
  Pathway: "Code Kshetra 2.0: one of North India's biggest hackathons",
  "Battery Smart": "HackSmart: two hiring hackathons with PPIs",
  MLH: "HackBLR ran as MLH HackDays",
};
