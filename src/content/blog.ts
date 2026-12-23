import type { RichText } from "@/types/program";
import { asset } from "@/lib/asset";

export const BLOG_CATEGORIES = ["Hackathons", "Community", "Featured"] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export type BlogBlock =
  | { type: "p"; text: RichText }
  | { type: "h2"; text: string }
  | { type: "ul"; items: RichText[] }
  | { type: "quote"; text: string; cite?: string };

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  cover: string;
  date: string;
  category: BlogCategory;
  author: string;
  readMinutes: number;
  /** Program this post recaps, linked at the end of the article. */
  program?: string;
  body: BlogBlock[];
}

export const posts: BlogPost[] = [
  {
    slug: "code-cubicle-6-recap",
    title: "Code Cubicle 6.0: 3,700+ builders and our biggest edition yet",
    excerpt:
      "Registrations closed with 3,700+ builders across 1,631 teams from 180+ colleges, before the finale at the Paytm office in Noida.",
    cover: asset("/images/events/code-cubicle-6.webp"),
    date: "2026-10-14",
    category: "Hackathons",
    author: "Geek Room Team",
    readMinutes: 3,
    program: "code-cubicle-6",
    body: [
      {
        type: "p",
        text: "Code Cubicle started in 2024 as **Geek Room's first solo hackathon** in a coworking space in Noida. Six editions later, it's the flagship series, and the sixth edition was the biggest one yet.",
      },
      { type: "h2", text: "By the numbers" },
      {
        type: "ul",
        items: [
          "**3,700+ builders** registered",
          "**1,631 teams** from **180+ colleges**",
          "Working professionals from **100+ companies**",
          "A prize pool above **$20,000**",
        ],
      },
      { type: "h2", text: "Two rounds, one finale" },
      {
        type: "p",
        text: "Teams pitched in the online round on 3 October, and the shortlist built through the offline finale at the **Paytm office in Noida** on 11 October.",
      },
      {
        type: "p",
        text: "Across six editions the series has moved through Eccosphere Noida, Microsoft Gurugram, the Mastercard AI Garage, Microsoft Hyderabad, Microsoft Bengaluru and now Paytm Noida.",
      },
    ],
  },
  {
    slug: "hackblr-2026-recap",
    title: "HackBLR 2026: 1,500+ people, one room in Bengaluru",
    excerpt:
      "551 teams registered for our national-level AI hackathon; the top 50 built production-ready AI apps at the offline finale.",
    cover: asset("/images/events/hackblr.png"),
    date: "2026-05-02",
    category: "Hackathons",
    author: "Geek Room Team",
    readMinutes: 3,
    program: "hackblr",
    body: [
      {
        type: "p",
        text: "HackBLR 2026 was a **national-level AI hackathon** for developers, AI engineers, founders and builders who want to turn bold ideas into working AI-powered products.",
      },
      { type: "h2", text: "Themes" },
      {
        type: "p",
        text: "AI agents, voice AI, LLM applications and real-world AI systems, with tracks across fintech, healthcare, legal, developer tools and voice AI.",
      },
      { type: "h2", text: "The room" },
      {
        type: "ul",
        items: [
          "**551 teams** registered, with the **top 50** in the offline finale",
          "**1,500+ people** in the room",
          "Professionals from **100+ companies** and students from **50+ colleges**",
          "**40K+** Luma page views before the event",
        ],
      },
      {
        type: "p",
        text: "Builders travelled in from Delhi, Punjab, Mumbai, Kolkata, Chennai and Bengaluru. Partners included Qdrant, Vapi, TRAE, MiniMax, Bump.fm, Plaksha University and HiDevs.",
      },
      {
        type: "quote",
        text: "The perfect mix of learning and networking. I'm walking away with fresh ideas and valuable connections.",
        cite: "Hacker at HackBLR",
      },
    ],
  },
  {
    slug: "code-kshetra-2-recap",
    title: "Code Kshetra 2.0: 14,500+ applications for 150 spots",
    excerpt:
      "How a 36-hour hackathon at JIMS Rohini became one of North India's biggest, with under 5% of applicants accepted.",
    cover: asset("/images/events/code-kshetra-2.jpg"),
    date: "2025-02-20",
    category: "Featured",
    author: "Geek Room Team",
    readMinutes: 4,
    program: "code-kshetra-2",
    body: [
      {
        type: "p",
        text: "Code Kshetra is a **36-hour hackathon** hosted by JIMS Sector-5 Rohini together with Geek Room. The first edition in 2024 also set up the Geek Room JIMS chapter.",
      },
      { type: "h2", text: "A selective room" },
      {
        type: "ul",
        items: [
          "**14,500+ applications**, under **5%** accepted",
          "Top **150 teams** on site, from IITs, IIITs, NITs, DTU and IGDTUW",
          "~30% of hackers from outside Delhi, ~17% industry professionals",
          "An **MLH 2025 Season** hackathon with a prize pool of **5 Lakhs+**",
        ],
      },
      {
        type: "p",
        text: "The edition was powered by Groq, Pathway, Reactive Network and AI Hello.",
      },
      {
        type: "quote",
        text: "Everything at Code Kshetra was awesome: the food, the competition, the organisers and the mentors.",
        cite: "Hacker at Code Kshetra 2.0",
      },
    ],
  },
  {
    slug: "vibe-a-thon-online-coding-jam",
    title: "Vibe-a-thon: the online coding jam where the only rule is vibe",
    excerpt:
      "Surprise problem statements, any AI tool you like and a music-driven room: how Vibe-a-thon brought builders worldwide together.",
    cover: asset("/images/events/vibe-a-thon-2.jpg"),
    date: "2025-07-05",
    category: "Community",
    author: "Geek Room Team",
    readMinutes: 2,
    program: "vibe-a-thon-2",
    body: [
      {
        type: "p",
        text: "Vibe-a-thon is Geek Room's **signature online coding jam**, open to builders anywhere in the world. Less a regular hackathon, more a vibe-coding session where the rhythm of creativity takes over.",
      },
      { type: "h2", text: "How it works" },
      {
        type: "ul",
        items: [
          "Problem statements are **revealed live**",
          "Everyone builds **solo**, with any AI tool: Trae, Cursor, Windsurf, Copilot",
          "Music, caffeine and code in a high-energy room",
        ],
      },
      {
        type: "p",
        text: "The first edition in May 2025 had ₹10K+ in cash prizes. The second, in June with voice AI platform **Omnidimension** setting the surprise problems, stretched to **ten hours** of real-time building.",
      },
    ],
  },
  {
    slug: "from-a-whatsapp-group-to-150k-builders",
    title: "From a WhatsApp group to 150K+ builders",
    excerpt:
      "Geek Room started at MSIT in 2023. Here's how it grew into a global builder community with 80+ partners and builders from 500+ companies and 1000+ colleges.",
    cover: asset("/images/home/network.jpg"),
    date: "2026-09-01",
    category: "Community",
    author: "Geek Room Team",
    readMinutes: 4,
    body: [
      {
        type: "p",
        text: "Geek Room started in 2023 with one goal: bring together everyone in tech who thinks alike. **Manas, Arnav and Pratham** started it as a WhatsApp group for students at MSIT.",
      },
      { type: "h2", text: "Milestones" },
      {
        type: "ul",
        items: [
          "**Feb 2024**: Code Kshetra 1 at JIMS, and the first campus chapter",
          "**May 2024**: Code Cubicle 1, our first solo hackathon, while crossing 30,000 members",
          "**Sept 2024**: our first exclusive hackathon, with Mastercard",
          "**Nov 2024**: our first hiring hackathon, with InvoLead, and the launch of Geek Suite",
          "**Mar 2025**: our first global hackathon, with Pears Technology",
          "**Oct 2026**: Code Cubicle 6.0 closes at 3,700+ builders and 1,631 teams",
        ],
      },
      { type: "h2", text: "What's next" },
      {
        type: "p",
        text: "This platform is the next step: one place to discover every Geek Room program, register with your team and follow the schedule, built by the community for the community.",
      },
    ],
  },
];

export function getPost(slug: string) {
  return posts.find((p) => p.slug === slug);
}

export function getPosts() {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}
