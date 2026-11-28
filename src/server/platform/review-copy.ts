/** Audience options a host picks when submitting an event (pure: safe to import anywhere). */
export const AUDIENCES = ["students", "professionals", "founders", "everyone"] as const;

export const AUDIENCE_LABEL: Record<(typeof AUDIENCES)[number], string> = {
  students: "Students",
  professionals: "Professionals",
  founders: "Founders",
  everyone: "Everyone",
};
