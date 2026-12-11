export type OfferingIcon =
  | "trophy"
  | "briefcase"
  | "globe"
  | "mic"
  | "megaphone"
  | "graduation"
  | "target"
  | "layout"
  | "users"
  | "settings"
  | "chart"
  | "sparkles";

export interface OfferingFeature {
  eyebrow: string;
  title: string;
  points: string[];
  image: string;
  imageAlt: string;
}

export interface Offering {
  slug: string;
  title: string;
  /** Short card copy on the home page and /offerings */
  summary: string;
  icon: OfferingIcon;
  hero: {
    title: string;
    highlight: string;
    description: string;
    cta: string;
  };
  showcase: { label: string; value: string }[];
  features: OfferingFeature[];
  /** Programs on this platform that are examples of this offering */
  caseStudies: string[];
}

/** How every engagement runs, shown as numbered steps on offering pages. */
export const processSteps: { title: string; description: string }[] = [
  {
    title: "Scope",
    description:
      "We turn your business priority into tracks and problem statements builders actually want to solve.",
  },
  {
    title: "Launch",
    description:
      "Your program page goes live with schedule, prizes, rules and registrations, usually within a day.",
  },
  {
    title: "Reach",
    description:
      "Campaigns across 10+ media channels, 1000+ colleges and a 150K+ builder community.",
  },
  {
    title: "Run the room",
    description:
      "Judging, mentors, venue ops, food and the finale stage, handled end to end by our team.",
  },
];

export const offerings: Offering[] = [
  {
    slug: "exclusive-hackathons",
    title: "Exclusive Hackathons",
    summary:
      "Host an exclusive hackathon with Geek Room, like our finales at Microsoft, Mastercard and Paytm, with strong branding across 10+ media channels.",
    icon: "trophy",
    hero: {
      title: "Your office. Your problem.",
      highlight: "Our builders.",
      description:
        "We've run finales at Microsoft, Mastercard and Paytm. Bring a real problem statement and we'll fill the room with people who want to crack it, while your team just shows up to mentor and judge.",
      cta: "Host your hackathon",
    },
    showcase: [
      { label: "Registrations", value: "3,700+" },
      { label: "Teams", value: "1,631" },
      { label: "Colleges", value: "180+" },
      { label: "Companies", value: "100+" },
    ],
    features: [
      {
        eyebrow: "Program page",
        title: "A page builders actually read",
        points: [
          "Schedule, tracks, prizes and rules on one Geek Room program page",
          "Registrations, teams and invite codes handled on the platform",
        ],
        image: "/images/events/code-cubicle-6.webp",
        imageAlt: "Code Cubicle 6.0 banner",
      },
      {
        eyebrow: "Community reach",
        title: "Straight into a 150K+ builder feed",
        points: [
          "Tap into a global network of developers, founders and engineers",
          "Targeted outreach across 1000+ colleges and 10+ media channels",
        ],
        image: "/images/home/developers.jpg",
        imageAlt: "Developers at a Geek Room hackathon",
      },
      {
        eyebrow: "Finale at your office",
        title: "Bring the best teams to your floor",
        points: [
          "We've hosted finales at Microsoft, Mastercard and Paytm offices",
          "Your engineers mentor and judge, your brand owns the room",
        ],
        image: "/images/events/code-cubicle-3.jpg",
        imageAlt: "Code Cubicle 3.0 finale at Mastercard",
      },
      {
        eyebrow: "After the finale",
        title: "Numbers you can take upstairs",
        points: [
          "Registrations, shortlists, submissions and reach, round by round",
          "A recap report plus content your brand team can reuse",
        ],
        image: "/images/events/grand-prix.jpg",
        imageAlt: "AI Race Month GrandPrix finale",
      },
    ],
    caseStudies: ["code-cubicle-6", "code-cubicle-3", "ai-race-month-grandprix"],
  },
  {
    slug: "hiring-challenges",
    title: "Hiring Challenges",
    summary:
      "Move past old-school recruitment and evaluate candidates on the real skills that matter, like our Hire-A-Thon with InvoLead and HackSmart with Battery Smart.",
    icon: "briefcase",
    hero: {
      title: "Hire on what builders",
      highlight: "actually ship",
      description:
        "Run skills-first hiring challenges where candidates solve your real problem statements. Your tech panel judges the work, not the CV.",
      cta: "Run a hiring challenge",
    },
    showcase: [
      { label: "Registrations", value: "1,000+" },
      { label: "Shortlisted", value: "200+" },
      { label: "Build sprint", value: "24h" },
      { label: "Top teams", value: "5" },
    ],
    features: [
      {
        eyebrow: "Skills-first evaluation",
        title: "Skip the interview loop",
        points: [
          "Candidates prove themselves on real-world problem statements",
          "Your tech panel judges projects and gives direct feedback",
        ],
        image: "/images/events/hacksmart.png",
        imageAlt: "HackSmart 2026",
      },
      {
        eyebrow: "Quality talent pool",
        title: "Students from IITs, BITS, NITs and beyond",
        points: [
          "Reach final-year students and working professionals in one program",
          "Profile-based shortlisting so only serious builders make the cut",
        ],
        image: "/images/events/hire-a-thon.jpg",
        imageAlt: "Hire-A-Thon with InvoLead",
      },
      {
        eyebrow: "Employer branding",
        title: "Become a place builders want to work",
        points: [
          "Your mentors, your problems and your culture, in front of the community",
          "Content and campaigns that keep your brand top of mind after the event",
        ],
        image: "/images/home/network.jpg",
        imageAlt: "Builders networking at a Geek Room event",
      },
    ],
    caseStudies: ["hacksmart-2026", "hire-a-thon-involead"],
  },
  {
    slug: "global-hackathons",
    title: "Global Hackathons",
    summary:
      "Online hackathons and vibe-a-thons open to builders anywhere in the world, built around your SDK, API or platform.",
    icon: "globe",
    hero: {
      title: "One idea. One team.",
      highlight: "One global stage.",
      description:
        "Run a fully virtual hackathon on your technology and get builders from every time zone shipping projects on top of it.",
      cta: "Launch a global hackathon",
    },
    showcase: [
      { label: "Prize pool", value: "$5,000" },
      { label: "Format", value: "100% online" },
      { label: "Reach", value: "Worldwide" },
      { label: "Team size", value: "1–4" },
    ],
    features: [
      {
        eyebrow: "Built on your tech",
        title: "Every project uses your platform",
        points: [
          "Tracks designed around your SDK, API or developer tool",
          "Builders adopt your tools natively while they hack",
        ],
        image: "/images/programs/global-ai-hackathon/overview.webp",
        imageAlt: "Global AI Hackathon",
      },
      {
        eyebrow: "Vibe-a-thons",
        title: "High-energy online coding jams",
        points: [
          "Surprise problem statements revealed live",
          "Solo builds with any AI tool, in a music-driven room",
        ],
        image: "/images/events/vibe-a-thon-2.jpg",
        imageAlt: "Vibe-a-thon 2.0",
      },
      {
        eyebrow: "Two-round judging",
        title: "Fair, structured evaluation",
        points: [
          "Online submission rounds with clear judging criteria",
          "Expert mentorship and support on Discord throughout",
        ],
        image: "/images/events/pears-global-hackathon.jpg",
        imageAlt: "Pears Global Hackathon",
      },
    ],
    caseStudies: ["global-ai-hackathon", "pears-global-hackathon", "vibe-a-thon-2"],
  },
  {
    slug: "speaker-sessions",
    title: "Speaker Sessions",
    summary:
      "Showcase your brand and tech through talks, and help grow the open-source and build-in-public culture as hackers adopt your tools natively.",
    icon: "mic",
    hero: {
      title: "Put your tech in front of",
      highlight: "150K+ builders",
      description:
        "Engineers, founders and data scientists have given 35+ talks at Geek Room. Bring your team on stage and turn listeners into users.",
      cta: "Pitch a session",
    },
    showcase: [
      { label: "Speakers so far", value: "35+" },
      { label: "Community", value: "150K+" },
      { label: "Partner companies", value: "80+" },
      { label: "Avg. rating", value: "4.5★" },
    ],
    features: [
      {
        eyebrow: "Developer relations",
        title: "Talks that drive real adoption",
        points: [
          "Workshops and tech talks at hackathons, meetups and campuses",
          "Hackers try your tools on the spot and keep using them",
        ],
        image: "/images/events/meetup-3.jpg",
        imageAlt: "Geek Room Meetup #3",
      },
      {
        eyebrow: "Build in public",
        title: "Grow the open-source culture",
        points: [
          "Showcase your open-source projects to contributors",
          "Recordings and content that live on across our channels",
        ],
        image: "/images/home/safe-space.jpg",
        imageAlt: "Builders learning at a Geek Room session",
      },
    ],
    caseStudies: ["geek-room-meetup-3", "geek-room-meetup-2"],
  },
  {
    slug: "meetups-and-campaigns",
    title: "Meetups & Campaigns",
    summary:
      "Meetups, roadshows, campaigns and dedicated promotions that put your brand in front of the world's sharpest builders.",
    icon: "megaphone",
    hero: {
      title: "Meet the",
      highlight: "smarter community",
      description:
        "From evening meetups at partner offices to multi-city roadshows and dedicated promotions, we handle it all.",
      cta: "Plan a campaign",
    },
    showcase: [
      { label: "Meetup editions", value: "3" },
      { label: "Host offices", value: "3" },
      { label: "Media channels", value: "10+" },
      { label: "Events run", value: "80+" },
    ],
    features: [
      {
        eyebrow: "Meetups",
        title: "Evenings that build real connections",
        points: [
          "Tech talks, product showcases and networking at your office",
          "Developers, designers, students and founders in one room",
        ],
        image: "/images/events/meetup-2.jpg",
        imageAlt: "Geek Room Meetup #2",
      },
      {
        eyebrow: "Dedicated promotions",
        title: "Campaigns across every channel",
        points: [
          "Newsletters, socials and community channels reaching 150K+ builders",
          "Roadshows that take your brand campus to campus",
        ],
        image: "/images/events/meetup-1.jpg",
        imageAlt: "Geek Room Meetup #1",
      },
    ],
    caseStudies: ["geek-room-meetup-3", "geek-room-meetup-2", "geek-room-meetup-1"],
  },
  {
    slug: "campus-chapters",
    title: "Campus Chapters",
    summary:
      "Reach students where they are, across 1000+ colleges globally, through local chapters that host their own hackathons, workshops and talks.",
    icon: "graduation",
    hero: {
      title: "1000+ colleges,",
      highlight: "one network",
      description:
        "Online, Geek Room is open to builders anywhere. Offline, local chapters host their own hackathons, workshops and talks, and plug into the wider network.",
      cta: "Partner with chapters",
    },
    showcase: [
      { label: "Colleges", value: "1000+" },
      { label: "States", value: "5+" },
      { label: "Since", value: "2023" },
      { label: "Builders", value: "150K+" },
    ],
    features: [
      {
        eyebrow: "Where it started",
        title: "From MSIT to campuses across India",
        points: [
          "MSIT, JIMS, GTBIT, ADGIPS, BVIMR, Plaksha, KIET, SRMIST and more",
          "Each chapter runs its own hackathons, workshops and talks",
        ],
        image: "/images/events/code-kshetra-1.jpg",
        imageAlt: "Code Kshetra 1.0 at JIMS",
      },
      {
        eyebrow: "Campus hackathons",
        title: "North India's biggest student hacks",
        points: [
          "Code Kshetra 2.0 drew 14,500+ applications for 150 spots",
          "Bring your brand to campus with workshops and tracks",
        ],
        image: "/images/events/code-kshetra-2.jpg",
        imageAlt: "Code Kshetra 2.0",
      },
    ],
    caseStudies: ["code-kshetra-2", "code-kshetra-1"],
  },
];

export function getOffering(slug: string) {
  return offerings.find((o) => o.slug === slug);
}
