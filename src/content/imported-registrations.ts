/**
 * Final counts for events that registered people off this platform, by event slug. The
 * platform's own registration count means nothing for these (their entries came in as project
 * submissions), so pages show these numbers as registered and projects submitted.
 */
export const importedCounts: Record<string, { registered: number; submitted: number }> = {
  // Infer-a-thon took registrations on Luma; projects were submitted on Spaces (closed 9 Dec).
  "infer-a-thon-superlinked": { registered: 1267, submitted: 175 },
};
