export const siteConfig = {
  /** The platform. */
  name: "Spaces",
  shortName: "Spaces",
  /** The community and company that runs it. */
  organization: "Geek Room",
  tagline: "Learn. Connect. Grow.",
  description:
    "Spaces is Geek Room's home for hackathons, meetups, workshops, sessions and hiring challenges. Find your next event and join a community of 150K+ developers.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://platform.geekroom.co.in",
  // The canonical host (geekroom.co.in redirects here); also the Organization @id the main site uses.
  mainSite: "https://www.geekroom.co.in",
  email: "team@geekroom.co.in",
  communityUrl: "https://linktr.ee/geekroom",
  /** Past events live on the main site; /programs and /event redirect here. */
  pastEventsUrl: "https://www.geekroom.co.in/event",
  social: {
    linkedin: "https://www.linkedin.com/company/geekr00m/",
    instagram: "https://www.instagram.com/geekroom__/",
    linktree: "https://linktr.ee/geekroom",
  },
} as const;

export type SiteConfig = typeof siteConfig;
