import { siteConfig } from "@/config/site";

export type NavLink = { label: string; href: string; description?: string; external?: boolean };
export type NavItem = NavLink | { label: string; children: NavLink[] };

export const mainNav: NavItem[] = [
  { label: "Events", href: "/hackathons" },
  { label: "Jobs", href: "/jobs" },
  { label: "Archive", href: siteConfig.pastEventsUrl, external: true },
  {
    label: "For Companies",
    children: [
      {
        label: "Hackathons for companies",
        href: "/for-companies",
        description: "Global online, across India or at your office",
      },
      {
        label: "Hiring challenges",
        href: "/for-companies?format=hiring#formats",
        description: "Hire on what builders ship, not on CVs",
      },
      {
        label: "Meetups & talks",
        href: "/for-companies?format=meetups#formats",
        description: "Put your engineers on stage",
      },
      {
        label: "How it runs",
        href: "/for-companies#pipeline",
        description: "From brief to report in eight weeks",
      },
      {
        label: "Case studies",
        href: "/for-companies#proof",
        description: "Real programs, real numbers",
      },
      {
        label: "Host it yourself",
        href: "/host",
        description: "Run it in the organizer console",
      },
    ],
  },
  {
    label: "Community",
    children: [
      {
        label: "About Geek Room",
        href: "/about-us",
        description: "From a group chat to 150K+ builders",
      },
      {
        label: "Where we build",
        href: "/about-us#chapters",
        description: "20+ campus chapters across India",
      },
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
      { label: "Jobs", href: "/jobs" },
      { label: "Past programs", href: siteConfig.pastEventsUrl, external: true },
      { label: "My Programs", href: "/dashboard" },
      { label: "Blogs", href: "/blog" },
    ],
  },
  {
    title: "For Companies",
    links: [
      { label: "Hackathons for companies", href: "/for-companies" },
      { label: "Hiring challenges", href: "/for-companies?format=hiring#formats" },
      { label: "Case studies", href: "/for-companies#proof" },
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
