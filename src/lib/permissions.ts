/**
 * Responsibilities an organization member can be given. Owners and admins hold all of
 * them; members only the ones assigned (none = view only). Shared by server checks and UI.
 */
export const PERMISSIONS = [
  {
    key: "communications",
    label: "Event communications",
    description: "Compose, review, schedule and monitor participant email campaigns",
  },
  {
    key: "communications_automation",
    label: "Communication automation",
    description: "Configure and enable event email reminder rules",
  },
  {
    key: "communications_inbox",
    label: "Participant reply inbox",
    description: "Read event email replies and access private participant attachments",
  },
  {
    key: "content",
    label: "Page & content",
    description: "Basics, branding, page copy, rules, prizes, sponsors and FAQs",
  },
  {
    key: "program",
    label: "Program setup",
    description: "Phases, tracks, registration form, judges, mentors, resources and events",
  },
  {
    key: "participants",
    label: "Participants & teams",
    description: "Approve or reject registrations, email teams, export CSV, referral links",
  },
  {
    key: "submissions",
    label: "Submissions",
    description: "Review, shortlist and reject submissions",
  },
  {
    key: "announcements",
    label: "Announcements",
    description: "Post updates to participants and email them",
  },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["key"];

export const ALL_PERMISSIONS: Permission[] = PERMISSIONS.map((p) => p.key);

export function isPermission(value: unknown): value is Permission {
  return typeof value === "string" && (ALL_PERMISSIONS as string[]).includes(value);
}

export const PERMISSION_LABEL = Object.fromEntries(
  PERMISSIONS.map((p) => [p.key, p.label]),
) as Record<Permission, string>;

/** Which responsibility unlocks each console section (paths relative to the hackathon). */
export function permissionForPath(path: string): Permission | "admin" | null {
  if (path === "communications/inbox" || path.startsWith("communications/inbox/"))
    return "communications_inbox";
  if (path === "communications/automation" || path.startsWith("communications/automation/"))
    return "communications_automation";
  if (path === "communications" || path.startsWith("communications/")) return "communications";
  // Responses carry people's details; the forms themselves are program setup.
  if (/^rounds\/forms\/[^/]+\/responses(\/|$)/.test(path)) return "participants";
  const first = path.split("/")[0] ?? "";
  if (first === "content" || first === "certificates") return "content";
  if (
    ["phases", "rounds", "tracks", "resources", "events", "people", "registration"].includes(first)
  )
    return "program";
  if (["participants", "teams", "referrals", "checkin"].includes(first)) return "participants";
  if (first === "submissions" || first === "results") return "submissions";
  if (first === "announcements") return "announcements";
  if (first === "settings") return "admin";
  return null;
}

export const ROLE_SUMMARY = {
  owner: "Everything, including managing owners and deleting the organization",
  admin: "Every responsibility, plus team, publishing, access and organization settings",
  member: "Only the responsibilities assigned below; with none, view-only access",
} as const;
