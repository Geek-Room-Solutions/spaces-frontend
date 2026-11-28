import { z } from "zod";

export const CONTACT_TOPICS = [
  { value: "partnership", label: "Partnership" },
  { value: "host", label: "Host a hackathon" },
  { value: "speaker", label: "Speaker session" },
  { value: "hiring", label: "Hiring challenge" },
  { value: "notify", label: "Notify me about a program" },
  { value: "hello", label: "Just saying hi" },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];

const topicValues = CONTACT_TOPICS.map((t) => t.value) as [ContactTopic, ...ContactTopic[]];

/** Map offering slugs and legacy query values onto a contact topic. */
export function resolveTopic(value: string | undefined): ContactTopic {
  if (!value) return "partnership";
  if ((topicValues as string[]).includes(value)) return value as ContactTopic;
  if (value === "hiring-challenges") return "hiring";
  if (value === "speaker-sessions") return "speaker";
  if (value.includes("hackathon")) return "host";
  return "partnership";
}

export const contactSchema = z.object({
  topic: z.enum(topicValues),
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Please enter a valid email").max(120),
  organisation: z.string().trim().max(120).optional().or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters)")
    .max(4000, "Please keep it under 4000 characters"),
  program: z.string().trim().max(80).optional().or(z.literal("")),
  /** Honeypot: real users never fill this. */
  website: z.string().max(0).optional().or(z.literal("")),
});

export type ContactInput = z.infer<typeof contactSchema>;
