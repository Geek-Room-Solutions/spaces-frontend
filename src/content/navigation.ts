import { siteConfig } from "@/config/site";

export type NavLink = { label: string; href: string; description?: string; external?: boolean };
export type NavItem = NavLink | { label: string; children: NavLink[] };

export const mainNav: NavItem[] = [
  { label: "Events", href: "/hackathons" },
  { label: "Archive", href: siteConfig.pastEventsUrl, external: true },
  {
    label: "For Companies",
    children: [
      {
        label: "Exclusive Hackathons",
        href: "/offerings/exclusive-hackathons",
        description: "Branded hackathons at your office, end to end",
      },
      {
        label: "Hiring Challenges",
        href: "/offerings/hiring-challenges",
        description: "Hire on what builders ship, not on CVs",
      },
      {
        label: "Global Hackathons",
        href: "/offerings/global-hackathons",
        description: "Online hackathons open to builders worldwide",
      },
      {
        label: "Speaker Sessions",
        href: "/offerings/speaker-sessions",
        description: "Put your tech in front of 150K+ builders",
      },
      {
        label: "Meetups & Campaigns",
        href: "/offerings/meetups-and-campaigns",
        description: "Meetups, roadshows and dedicated promotions",
      },
      {
        label: "Campus Chapters",
        href: "/offerings/campus-chapters",
        description: "Reach builders across 1000+ colleges globally",
      },
      {
        label: "Host an event",
        href: "/host",
        description: "Run it yourself in the organizer console",
      },
    ],
  },
  {
    label: "Community",
    children: [
      { label: "About Us", href: "/about-us", description: "From a group chat to 150K+ builders" },
      {
        label: "Our Partners",
        href: "/our-partners",
        description: "Companies that back the build",
      },
      { label: "Blogs", href: "/blog", description: "Recaps, stories and community updates" },
      {
        label: "Join Community",
        href: siteConfig.communityUrl,
        description: "WhatsApp, Discord and socials",
        external: true,
      },
      { label: "Contact Us", href: "/contact-us", description: "Partner, host or just say hi" },
    ],
  },
];

export const footerNav: { title: string; links: NavLink[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Home", href: "/" },
      { label: "Events", href: "/hackathons" },
      { label: "Past programs", href: siteConfig.pastEventsUrl, external: true },
      { label: "My Programs", href: "/dashboard" },
      { label: "Blogs", href: "/blog" },
    ],
  },
  {
    title: "For Companies",
    links: [
      { label: "Exclusive Hackathons", href: "/offerings/exclusive-hackathons" },
      { label: "Hiring Challenges", href: "/offerings/hiring-challenges" },
      { label: "Global Hackathons", href: "/offerings/global-hackathons" },
      { label: "Host an event", href: "/host" },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "About us", href: "/about-us" },
      { label: "The team", href: "/about-us#team" },
      { label: "Partners", href: "/our-partners" },
      { label: "Join the community", href: siteConfig.communityUrl, external: true },
    ],
  },
];
