/**
 * Bombay Hacks: Geek Room × ICIT's in-person hackathon in Mumbai, with a Bombay street-poster
 * landing (kaali-peeli yellow, local-train boards, the Gateway of India). Event data (dates,
 * tracks, prizes, schedule, FAQs) comes from the API like any program; this file holds the
 * city story the page tells around it.
 */

export const BOMBAY_HACKS_SLUG = "bombay-hacks";

/** Neighbourhoods and stations from Colaba to Borivali, for the tilted ticker (as on the poster). */
export const stations = [
  "Colaba",
  "Fort",
  "Churchgate",
  "Marine Lines",
  "Dadar",
  "Bandra",
  "Juhu",
  "Andheri",
  "Goregaon",
  "Powai",
  "Worli",
  "Borivali",
] as const;

/** LED board messages, as a Mumbai local's platform indicator would show them. */
export const boardMessages = [
  "BOMBAY HACKS · 4 FEB 2027",
  "NEXT STOP: GOREGAON EAST",
  "CODE KAR, BHIDU.",
  "ALL BUILDERS WELCOME · ENTRY FREE",
  "PLATFORM 1 · GATEWAY TO CODE",
] as const;

/** "Aamchi Mumbai": what the city is, and what each tradition teaches a builder. */
export const traditions = [
  {
    key: "local",
    name: "The Mumbai Local",
    tag: "Scale",
    body: "The city's lifeline moves millions of people every day, on time, through the busiest rail network in the country.",
    lesson: "Build systems that never stop running.",
  },
  {
    key: "dabba",
    name: "The Dabbawalas",
    tag: "Reliability",
    body: "For over a century, they've carried hot lunches from home to office across the city with a hand-written code and almost no mistakes.",
    lesson: "Simple systems, run perfectly, beat clever ones.",
  },
  {
    key: "vadapav",
    name: "Vada Pav & Cutting Chai",
    tag: "Fuel",
    body: "Bombay runs on a ten-rupee burger and half a glass of tea, shared at every street corner, at any hour.",
    lesson: "Great ideas start small and cheap. Ship the MVP.",
  },
  {
    key: "ganesh",
    name: "Ganeshotsav",
    tag: "Community",
    body: "Ten days when every neighbourhood builds something together, and the whole city turns out to celebrate it.",
    lesson: "Nothing big gets built alone.",
  },
  {
    key: "marine",
    name: "Marine Drive",
    tag: "Vision",
    body: "The Queen's Necklace: a curve of lights along the Arabian Sea where the city goes to think, talk and dream.",
    lesson: "Step back, look at the big picture, then build.",
  },
  {
    key: "dream",
    name: "City of Dreams",
    tag: "Hustle",
    body: "From Dalal Street to film sets to startups in Powai, people come here with nothing but an idea and make it happen.",
    lesson: "Jugaad, grit and showing up every day.",
  },
] as const;

/** Who it's for. */
export const audiences = [
  {
    who: "Students",
    line: "Your first real build, with people who ship for a living.",
    points: [
      "Build alongside working engineers, founders and mentors",
      "A project for your portfolio and a certificate",
      "Meet teams that hire, and get noticed for your work",
    ],
  },
  {
    who: "Working professionals",
    line: "One day to build the thing your day job doesn't let you.",
    points: [
      "Ship a side project in a day, end to end",
      "Network with founders, hiring managers and the Mumbai tech crowd",
      "Mentor students, or team up with them",
    ],
  },
] as const;

export const perks = [
  { label: "Free entry", note: "No fees, ever" },
  { label: "Meals & chai", note: "We keep you fuelled" },
  { label: "Mentors on the floor", note: "Industry engineers & founders" },
  { label: "Swag & certificates", note: "For every builder" },
  { label: "Networking", note: "Students meet professionals" },
  { label: "Prizes", note: "Announcing soon" },
] as const;

/** ICIT's numbers, shown on its co-organiser card like Geek Room's impact stats. */
export const icitStats = [
  { value: "1L+", label: "Students" },
  { value: "30+", label: "Branches" },
  { value: "5", label: "University tie-ups" },
] as const;

export const venue = {
  name: "BLA Business Park",
  area: "Goregaon East, Mumbai",
  nearest: "Goregaon station · Western line",
  maps: "https://www.google.com/maps/search/?api=1&query=BLA+Business+Park+Goregaon+East+Mumbai",
} as const;

/** Section shortcuts, styled as local-train station codes. */
export const bombaySections = [
  { key: "M", id: "mumbai", label: "Aamchi Mumbai" },
  { key: "W", id: "why", label: "Why join" },
  { key: "T", id: "tracks", label: "Tracks" },
  { key: "S", id: "schedule", label: "Route" },
  { key: "V", id: "venue", label: "Venue" },
  { key: "F", id: "faqs", label: "FAQ" },
] as const;

/**
 * The 3D auto tour: one Mumbai landmark per page section, in the order the auto reaches them.
 * `section` matches an id in `bombaySections`; stops whose section isn't on the page are skipped.
 */
export const tourStops = [
  {
    monument: "gateway",
    name: "Gateway of India",
    where: "Apollo Bunder, Colaba",
    section: "mumbai",
    blurb:
      "Where every Bombay story begins. Meet the city, its local trains, dabbawalas and cutting chai.",
  },
  {
    monument: "cst",
    name: "Chhatrapati Shivaji Terminus",
    where: "Fort",
    section: "why",
    blurb:
      "The busiest station in the city, where students and professionals cross paths every day. Just like at Bombay Hacks.",
  },
  {
    monument: "marine",
    name: "Marine Drive",
    where: "The Queen's Necklace",
    section: "tracks",
    blurb: "A string of lights along the sea, one for every idea. Pick your track.",
  },
  {
    monument: "sealink",
    name: "Bandra–Worli Sea Link",
    where: "Over the Mahim Bay",
    section: "schedule",
    blurb: "From kickoff to demos in one smooth ride. Here's the route for the day.",
  },
  {
    monument: "venue",
    name: "BLA Business Park",
    where: "Goregaon East",
    section: "venue",
    blurb: "Last stop: the venue. Take the Western line to Goregaon and head east.",
  },
  {
    monument: "tapri",
    name: "The chai tapri",
    where: "Every street corner",
    section: "faqs",
    blurb: "Questions? Every Bombay plan gets sorted over cutting chai.",
  },
] as const;
