import type { ParticipantRole } from "@/types/program";

export const MAX_SKILLS = 10;
export const MAX_SKILL_LENGTH = 25;

/** Graduation years offered in forms: a few years back for recent grads, six ahead. */
export function graduationYears(now = new Date()) {
  const year = now.getFullYear();
  return Array.from({ length: 15 }, (_, i) => year - 8 + i);
}

/** "React, node.js ,  React" → ["React", "node.js"]; throws on anything over the limits. */
export function parseSkills(raw: string) {
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const part of raw.split(",")) {
    const skill = part.trim().replace(/\s+/g, " ");
    if (!skill || seen.has(skill.toLowerCase())) continue;
    if (skill.length > MAX_SKILL_LENGTH) {
      throw new Error(`Keep each skill under ${MAX_SKILL_LENGTH} characters ("${skill}").`);
    }
    seen.add(skill.toLowerCase());
    skills.push(skill);
  }
  if (skills.length > MAX_SKILLS) throw new Error(`Add up to ${MAX_SKILLS} skills.`);
  return skills;
}

type ProfileFields = {
  image?: string | null;
  role?: ParticipantRole | null;
  organisation?: string | null;
  city?: string | null;
  phone?: string | null;
  graduationYear?: number | null;
  jobTitle?: string | null;
  skills?: string[];
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  resumeKey?: string | null;
};

export type ChecklistItem = {
  /** Short phrase for "Still missing: …" copy. */
  label: string;
  done: boolean;
  /** Element id on /profile where it's filled in. */
  anchor: string;
};

/** Everything a complete builder profile has, most useful first. */
export function profileChecklist(u: ProfileFields): ChecklistItem[] {
  const student = u.role === "student";
  return [
    { label: "what you do", done: Boolean(u.role), anchor: "role" },
    {
      label: student ? "your college" : "your company",
      done: Boolean(u.organisation),
      anchor: "organisation",
    },
    student
      ? { label: "graduation year", done: Boolean(u.graduationYear), anchor: "graduationYear" }
      : { label: "your job title", done: Boolean(u.jobTitle), anchor: "jobTitle" },
    { label: "phone number", done: Boolean(u.phone), anchor: "phone" },
    { label: "city", done: Boolean(u.city), anchor: "city" },
    { label: "skills", done: Boolean(u.skills?.length), anchor: "skills" },
    {
      label: "GitHub or LinkedIn",
      done: Boolean(u.githubUrl || u.linkedinUrl),
      anchor: "githubUrl",
    },
    { label: "resume", done: Boolean(u.resumeKey), anchor: "resume" },
    { label: "photo", done: Boolean(u.image), anchor: "photo" },
  ];
}

/** What's still missing from a builder's profile, most useful first. */
export function profileGaps(u: ProfileFields) {
  return profileChecklist(u)
    .filter((item) => !item.done)
    .map((item) => item.label);
}

/** 0–100, from the same checklist as profileGaps. */
export function profileCompleteness(u: ProfileFields) {
  const items = profileChecklist(u);
  return Math.round((items.filter((item) => item.done).length / items.length) * 100);
}
