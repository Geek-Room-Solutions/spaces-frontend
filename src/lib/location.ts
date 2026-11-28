import { z } from "zod";

import type { CityCode, Program, ProgramCategory } from "@/types/program";

import { countryName, isCountryCode } from "./countries";

/** Event formats an organizer can create: every event is a hackathon of one of these types. */
export const HACKATHON_TYPES = [
  { value: "hackathon", label: "Classic hackathon", hint: "Build and ship a working product" },
  { value: "global-hackathon", label: "Global hackathon", hint: "Open to builders worldwide" },
  { value: "hiring", label: "Hiring hackathon", hint: "Companies hire from the best teams" },
  { value: "vibe-a-thon", label: "Vibe-a-thon", hint: "Build fast with AI coding tools" },
  { value: "ideathon", label: "Ideathon", hint: "Pitch ideas; no code required" },
  { value: "reimaginathon", label: "Reimaginathon", hint: "Rethink an existing product" },
] as const satisfies readonly { value: ProgramCategory; label: string; hint: string }[];

export type HackathonType = (typeof HACKATHON_TYPES)[number]["value"];
export const HACKATHON_TYPE_VALUES = HACKATHON_TYPES.map((t) => t.value) as [
  HackathonType,
  ...HackathonType[],
];

/** Formats an organizer picks first; "hackathon" then asks for its type. */
export const EVENT_FORMATS = [
  { value: "hackathon", label: "Hackathon" },
  { value: "meetup", label: "Meetup" },
  { value: "workshop", label: "Workshop" },
  { value: "session", label: "Session" },
] as const;

export type EventFormat = (typeof EVENT_FORMATS)[number]["value"];

/** Non-hackathon formats: individual attendees, no prizes or teams. */
export const GATHERING_FORMATS = ["meetup", "workshop", "session"] as const;

/** Every category a new event can be created with. */
export const CREATABLE_CATEGORIES = [...HACKATHON_TYPE_VALUES, ...GATHERING_FORMATS] as [
  ProgramCategory,
  ...ProgramCategory[],
];

export function isHackathonType(category: string): category is HackathonType {
  return (HACKATHON_TYPE_VALUES as string[]).includes(category);
}

/** Types judged on ideas rather than code: their default submission asks for a pitch. */
export const IDEA_TYPES: readonly ProgramCategory[] = ["ideathon", "reimaginathon"];

export const PLATFORM_SUGGESTIONS = [
  "Discord",
  "Zoom",
  "Google Meet",
  "Microsoft Teams",
  "YouTube Live",
  "Slack",
] as const;

/** Known Indian cities keep their old short codes so existing filters and stats stay meaningful. */
const KNOWN_CITIES: Record<string, CityCode> = {
  noida: "NOI",
  "greater noida": "NOI",
  gurugram: "GGN",
  gurgaon: "GGN",
  delhi: "DEL",
  "new delhi": "DEL",
  bengaluru: "BLR",
  bangalore: "BLR",
  hyderabad: "HYD",
};

export function cityCodeFor(
  mode: Program["mode"],
  cityName: string | null,
  country: string | null,
) {
  if (mode === "online") return "WEB" satisfies CityCode;
  const known = country === "IN" && cityName ? KNOWN_CITIES[cityName.trim().toLowerCase()] : null;
  return known ?? ("OTH" satisfies CityCode);
}

type Place = Pick<Program, "mode" | "city" | "venue" | "cityName" | "region" | "country">;

/** "Noida", "Berlin, Germany" or "Online": the short place shown on cards and badges. */
export function placeLabel(p: Place) {
  if (p.mode === "online") return "Online";
  if (p.cityName) {
    const country = p.country && p.country !== "IN" ? countryName(p.country) : null;
    return [p.cityName, country].filter(Boolean).join(", ");
  }
  return CITY_LABELS[p.city];
}

export const CITY_LABELS: Record<CityCode, string> = {
  NOI: "Noida",
  GGN: "Gurugram",
  DEL: "Delhi",
  NCR: "Delhi NCR",
  BLR: "Bengaluru",
  HYD: "Hyderabad",
  WEB: "Online",
  GLB: "Global",
  OTH: "In person",
};

/** Full postal-style address for maps, calendars and structured data. */
export function fullAddress(p: Place) {
  if (p.mode === "online") return null;
  const parts = [p.venue, p.cityName, p.region, countryName(p.country)].filter(
    (x): x is string => !!x && x.trim() !== "" && x !== "Online",
  );
  return parts.length ? [...new Set(parts)].join(", ") : p.venue || null;
}

// --- Validation shared by event creation and the Basics editor ----------------------------------

/** One line of plain text: trimmed, single-spaced, no control characters. */
const line = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length <= max, `Keep it under ${max} characters.`)
    .refine((v) => !/[\u0000-\u001f\u007f]/.test(v), "Remove special characters.");

/**
 * Where an event happens. `strict` (new events) also requires the state and the venue for
 * in-person and hybrid events; the Basics editor stays lenient so older events can be saved.
 */
export function makeLocationSchema({ strict }: { strict: boolean }) {
  return z
    .object({
      mode: z.enum(["online", "offline", "hybrid"], { message: "Choose how it runs." }),
      country: z.string().optional().default(""),
      region: line(80).optional().default(""),
      cityName: line(80).optional().default(""),
      venue: line(160).optional().default(""),
      onlinePlatform: line(80).optional().default(""),
    })
    .superRefine((d, ctx) => {
      const inPerson = d.mode !== "online";
      if (d.mode !== "offline" && !d.onlinePlatform) {
        ctx.addIssue({
          code: "custom",
          path: ["onlinePlatform"],
          message: "Say which platform it runs on, e.g. Discord or Zoom.",
        });
      }
      if (inPerson && !isCountryCode(d.country)) {
        ctx.addIssue({ code: "custom", path: ["country"], message: "Choose the country." });
      }
      if (inPerson && strict && !d.region) {
        ctx.addIssue({ code: "custom", path: ["region"], message: "Enter the state or province." });
      }
      if (inPerson && !d.cityName) {
        ctx.addIssue({ code: "custom", path: ["cityName"], message: "Enter the city." });
      }
      if (inPerson && strict && !d.venue) {
        ctx.addIssue({ code: "custom", path: ["venue"], message: "Enter the venue." });
      }
    })
    .transform((d) => {
      const inPerson = d.mode !== "online";
      const country = inPerson ? d.country : null;
      const cityName = inPerson ? d.cityName : null;
      return {
        mode: d.mode,
        country,
        region: inPerson ? d.region || null : null,
        cityName,
        venue: inPerson ? d.venue : "Online",
        onlinePlatform: d.mode === "offline" ? null : d.onlinePlatform,
        city: cityCodeFor(d.mode, cityName, country),
      };
    });
}

/** Basics editor: state and venue optional. */
export const locationSchema = makeLocationSchema({ strict: false });
/** New events: every field for the chosen mode is required. */
export const newEventLocationSchema = makeLocationSchema({ strict: true });

export type Location = z.output<typeof locationSchema>;

/**
 * Who an event is for. "global" is open to builders anywhere; "country" targets one country,
 * which changes how its analytics are laid out (world map vs that country's cities).
 */
export const audienceSchema = z
  .object({
    audience: z.enum(["global", "country"]).optional().default("global"),
    audienceCountry: z.string().optional().default(""),
  })
  .superRefine((d, ctx) => {
    if (d.audience === "country" && !isCountryCode(d.audienceCountry))
      ctx.addIssue({
        code: "custom",
        path: ["audienceCountry"],
        message: "Choose which country the event is for.",
      });
  })
  .transform((d) => ({
    audience: d.audience,
    audienceCountry: d.audience === "country" ? d.audienceCountry : null,
  }));

export type Audience = z.output<typeof audienceSchema>;
