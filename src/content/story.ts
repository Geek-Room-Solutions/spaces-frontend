import { asset } from "@/lib/asset";
/**
 * Geek Room's story for the community pages: milestones, chapters and flagship events, as
 * published on geekroom.co.in.
 */

export const milestones = [
  {
    when: "2023",
    title: "A WhatsApp group at MSIT",
    text: "Manas, Arnav and Pratham start Geek Room.",
    image: asset("/images/home/network.jpg"),
  },
  {
    when: "Feb 2024",
    title: "Code Kshetra 1.0",
    text: "Our first hackathon, at JIMS, and our first chapter.",
    image: asset("/images/events/code-kshetra-1.jpg"),
  },
  {
    when: "May 2024",
    title: "Code Cubicle 1.0",
    text: "Our first solo hackathon, past 30,000 members.",
    image: asset("/images/events/code-cubicle-1.jpg"),
  },
  {
    when: "Aug 2024",
    title: "Code Cubicle 2.0",
    text: "Hosted at the Microsoft office.",
    image: asset("/images/events/code-cubicle-2.jpeg"),
  },
  {
    when: "Sep 2024",
    title: "First exclusive hackathon",
    text: "Code Cubicle 3.0 with Mastercard.",
    image: asset("/images/events/code-cubicle-3.jpg"),
  },
  {
    when: "Nov 2024",
    title: "First hiring hackathon",
    text: "Hire-A-Thon with InvoLead.",
    image: asset("/images/events/hire-a-thon.jpg"),
  },
  {
    when: "Feb 2025",
    title: "Code Kshetra 2.0",
    text: "14,500+ applications for 150 spots, with Groq.",
    image: asset("/images/events/code-kshetra-2.jpg"),
  },
  {
    when: "Mar 2025",
    title: "Going global",
    text: "Pears Global Hackathon: online, open to anyone.",
    image: asset("/images/events/pears-global-hackathon.jpg"),
  },
  {
    when: "May 2025",
    title: "Vibe-a-thon",
    text: "Online vibe-coding jams for builders anywhere.",
    image: asset("/images/events/vibe-a-thon-1.jpg"),
  },
  {
    when: "Sep 2025",
    title: "Code Cubicle 5.0",
    text: "3,741 registrations, finale at Microsoft Bengaluru.",
    image: asset("/images/events/code-cubicle-5.jpg"),
  },
  {
    when: "Apr 2026",
    title: "HackBLR",
    text: "1,500+ people in one room in Bengaluru.",
    image: asset("/images/events/hackblr.png"),
  },
  {
    when: "Aug 2026",
    title: "AI Race Month",
    text: "500+ teams from 175+ colleges, GrandPrix at Paytm.",
    image: asset("/images/events/grand-prix.jpg"),
  },
  {
    when: "Oct 2026",
    title: "Code Cubicle 6.0",
    text: "3,700+ builders and 1,631 teams, the biggest yet.",
    image: asset("/images/events/code-cubicle-6.webp"),
  },
] as const;

/** Cities with chapters or finales, for the map. kind: chapter, finale or both. */
export const places = [
  {
    city: "Delhi",
    lat: 28.61,
    lon: 77.21,
    kind: "both",
    note: "MSIT, JIMS, GTBIT, ADGIPS, BVIMR · Code Kshetra",
  },
  {
    city: "Gurugram",
    lat: 28.46,
    lon: 77.03,
    kind: "both",
    note: "KR Mangalam · Code Cubicle, HackSmart",
  },
  {
    city: "Noida",
    lat: 28.54,
    lon: 77.39,
    kind: "finale",
    note: "Code Cubicle 6.0, AI Race Month at Paytm",
  },
  { city: "Greater Noida", lat: 28.47, lon: 77.5, kind: "chapter", note: "JIMS-EMTC" },
  { city: "Ghaziabad", lat: 28.67, lon: 77.45, kind: "chapter", note: "KIET, SRMIST Delhi-NCR" },
  {
    city: "Mohali",
    lat: 30.7,
    lon: 76.72,
    kind: "chapter",
    note: "Plaksha University: Hack Summit",
  },
  { city: "Bengaluru", lat: 12.97, lon: 77.59, kind: "finale", note: "HackBLR, Code Cubicle 5.0" },
  { city: "Hyderabad", lat: 17.39, lon: 78.49, kind: "finale", note: "Code Cubicle 4.0" },
  { city: "Bhubaneswar", lat: 20.3, lon: 85.82, kind: "chapter", note: "Geek Room Odisha" },
] as const;

export const flagships = [
  {
    name: "Code Kshetra",
    line: "One of North India's biggest hackathons",
    stat: "14,500+ applications",
    image: asset("/images/events/code-kshetra-2.jpg"),
  },
  {
    name: "Code Cubicle",
    line: "Six editions at partner offices",
    stat: "25,000+ registrations",
    image: asset("/images/events/code-cubicle-5.jpg"),
  },
  {
    name: "HackBLR",
    line: "MLH HackDays in Bengaluru",
    stat: "1,500+ in one room",
    image: asset("/images/events/hackblr.png"),
  },
  {
    name: "AI Race Month",
    line: "GrandPrix finale at Paytm",
    stat: "500+ teams",
    image: asset("/images/events/grand-prix.jpg"),
  },
  {
    name: "Vibe-a-thon",
    line: "Online vibe-coding jams",
    stat: "Open to anyone",
    image: asset("/images/events/vibe-a-thon-2.jpg"),
  },
  {
    name: "Meetups",
    line: "Evenings with the community",
    stat: "3 editions",
    image: asset("/images/events/meetup-1.jpg"),
  },
] as const;

export const communityStats = [
  { value: 150, suffix: "K+", label: "Builders" },
  { value: 80, suffix: "+", label: "Events run" },
  { value: 20, suffix: "+", label: "Campus chapters" },
  { value: 500, suffix: "+", label: "Companies our builders work at" },
];

export const hackerReviews = [
  {
    quote:
      "Great mentoring, great food and awesome management. One of the few genuinely high-quality hackathons out there.",
    who: "Hacker at Code Cubicle 3.0",
  },
  {
    quote:
      "Everything at Code Kshetra was awesome: the food, the competition, the organisers and the mentors.",
    who: "Hacker at Code Kshetra 2.0",
  },
  {
    quote:
      "The perfect mix of learning and networking. I'm walking away with fresh ideas and valuable connections.",
    who: "Hacker at HackBLR",
  },
];
