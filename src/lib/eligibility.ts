import type { ParticipantRole, Program } from "@/types/program";

import { isEmailAllowed } from "./programs";

/** Labels for each participant role, in the order forms list them. */
export const ROLE_LABELS: Record<ParticipantRole, string> = {
  student: "Students",
  professional: "Working professionals",
  founder: "Founders",
  other: "Others",
};

export type EligibilityInput = {
  email: string;
  role?: ParticipantRole | null;
  graduationYear?: number | null;
};

export type Eligibility = { ok: true } | { ok: false; reason: string };

type Rules = Pick<Program, "eligibleRoles" | "graduationYears" | "allowedDomains">;

const list = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");

/** "2026–2028", "2027 or later", "2025 or earlier". */
export function graduationRange({ min, max }: { min?: number; max?: number }) {
  if (min && max) return min === max ? `${min}` : `${min}–${max}`;
  return min ? `${min} or later` : `${max} or earlier`;
}

/** Roles a builder may register as; every role when the program doesn't restrict them. */
export function allowedRoles(program: Rules): ParticipantRole[] {
  return program.eligibleRoles?.length
    ? program.eligibleRoles
    : (Object.keys(ROLE_LABELS) as ParticipantRole[]);
}

/** Plain-language rules for the program page; empty when anyone can join. */
export function eligibilityRules(program: Rules) {
  const rules: string[] = [];
  if (program.eligibleRoles?.length) {
    rules.push(`Open to ${list(program.eligibleRoles.map((r) => ROLE_LABELS[r].toLowerCase()))}`);
  }
  if (program.graduationYears) {
    rules.push(`Students graduating in ${graduationRange(program.graduationYears)}`);
  }
  if (program.allowedDomains?.length) {
    rules.push(`Sign in with an ${list(program.allowedDomains.map((d) => `@${d}`))} email`);
  }
  return rules;
}

/**
 * Checks a builder against the program's rules. The registration form and the server
 * both call this, so the reason shown is the reason enforced.
 */
export function checkEligibility(program: Rules, who: EligibilityInput): Eligibility {
  if (!isEmailAllowed(who.email, program.allowedDomains)) {
    return {
      ok: false,
      reason: `Only ${list(program.allowedDomains!.map((d) => `@${d}`))} emails can register.`,
    };
  }
  if (who.role && !allowedRoles(program).includes(who.role)) {
    return {
      ok: false,
      reason: `Open to ${list(allowedRoles(program).map((r) => ROLE_LABELS[r].toLowerCase()))} only.`,
    };
  }
  const years = program.graduationYears;
  if (who.role === "student" && years) {
    const year = who.graduationYear;
    if (!year) return { ok: false, reason: "Add your graduation year to check eligibility." };
    if ((years.min && year < years.min) || (years.max && year > years.max)) {
      return {
        ok: false,
        reason: `Open to students graduating in ${graduationRange(years)}.`,
      };
    }
  }
  return { ok: true };
}

/**
 * Like checkEligibility, but for a saved profile rather than a filled-in form: returns
 * null instead of guessing when the profile doesn't say what the rules need.
 */
export function profileEligibility(program: Rules, who: EligibilityInput): Eligibility | null {
  if (!eligibilityRules(program).length) return null;
  const byEmail = checkEligibility({ allowedDomains: program.allowedDomains }, who);
  if (!byEmail.ok) return byEmail;
  const roleRules = !!program.eligibleRoles?.length || !!program.graduationYears;
  if (roleRules && !who.role) return null;
  return checkEligibility(program, who);
}
