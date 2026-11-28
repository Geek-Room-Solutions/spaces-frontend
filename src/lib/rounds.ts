type Round = { id: string; acceptsSubmissions: boolean; elimination: boolean };

/**
 * Whether a builder is in a submission round: approved, and cleared every earlier round
 * (shortlisted in elimination rounds; submitted and not rejected or waitlisted in others).
 * Mirrors the console's round lists. `rounds` must be in timeline order.
 */
export function inRound<R extends Round>(
  rounds: R[],
  roundId: string,
  approved: boolean,
  statusByPhase: ReadonlyMap<string, string>,
) {
  const submissionRounds = rounds.filter((r) => r.acceptsSubmissions);
  const index = submissionRounds.findIndex((r) => r.id === roundId);
  if (!approved || index < 0) return false;
  return submissionRounds.slice(0, index).every((r) => {
    const status = statusByPhase.get(r.id);
    return r.elimination
      ? status === "shortlisted"
      : !!status && status !== "rejected" && status !== "waitlisted";
  });
}

/**
 * The elimination round that keeps a team out of `roundId`, if any: after an elimination
 * round, only teams shortlisted there can submit to the next submission round.
 * `rounds` must be in timeline order.
 */
export function blockingRound<R extends Round>(
  rounds: R[],
  roundId: string,
  shortlistedIn: ReadonlySet<string>,
): R | null {
  const submissionRounds = rounds.filter((r) => r.acceptsSubmissions);
  const index = submissionRounds.findIndex((r) => r.id === roundId);
  const previous = index > 0 ? submissionRounds[index - 1] : undefined;
  return previous?.elimination && !shortlistedIn.has(previous.id) ? previous : null;
}
