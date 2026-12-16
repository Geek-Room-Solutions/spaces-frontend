import "server-only";

import type { Permission } from "@/lib/permissions";
import type { Gender } from "@/lib/validation/registration";
import type { ParticipantRole } from "@/types/program";

import { toDate } from "./dates";

export type OrgRole = "owner" | "admin" | "member";

/** The builder's own profile, exactly the columns the app used to read from `user`. */
export type AppUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  organisation: string | null;
  gender: Gender | null;
  city: string | null;
  /** ISO 3166-1 alpha-2. */
  country: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  role: ParticipantRole | null;
  phone: string | null;
  degree: string | null;
  graduationYear: number | null;
  jobTitle: string | null;
  /** A working professional's years of experience. */
  experienceYears: number | null;
  skills: string[];
  portfolioUrl: string | null;
  twitterUrl: string | null;
  /** Storage key of the resume PDF; served only through /api/resumes. */
  resumeKey: string | null;
  marketingEmails: boolean;
  /** When the one-time onboarding (details, terms, newsletter choice) was done; null until then. */
  onboardedAt: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ApiUser = Omit<AppUser, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

/** An active organization membership (`getMemberships`). */
export type Membership = {
  role: OrgRole;
  permissions: Permission[];
  id: string;
  slug: string;
  name: string;
  logo: string | null;
};

export const toAppUser = (u: ApiUser): AppUser => ({
  ...u,
  skills: u.skills ?? [],
  createdAt: toDate(u.createdAt),
  updatedAt: toDate(u.updatedAt),
});
