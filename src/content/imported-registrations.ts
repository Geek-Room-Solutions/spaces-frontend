/**
 * Registrations that happened off this platform, by event slug. For these events the platform's
 * own entries are projects submitted, so pages show this number as "registered" and the
 * platform count as "projects submitted".
 */
export const importedRegistrations: Record<string, number> = {
  // Infer-a-thon took registrations on Luma; entries on Spaces were project submissions.
  "infer-a-thon-superlinked": 1267,
};
