/**
 * Rounds as participants see them (`GET /api/v1/me/programs/{slug}/rounds`). A round is a
 * phase that takes forms; a team (a solo builder is a team of one) answers each form once and
 * can edit it while it is open. Answering every required form makes the team eligible; the
 * organizer then selects it, and the team sees the result once the round's results are
 * published. The API applies every rule (internal/modules/roundforms); this file only names
 * what it returns and how the pages word it.
 */

/** Why a team can't take part in a round (yet). */
export type LockReason = "approval" | "results_pending" | "not_selected" | "incomplete";

export type RoundRef = { id: string; title: string };

export type RoundLock = { reason: LockReason; round: RoundRef | null };

/** A form's window at the time of the read. */
export type FormState = "upcoming" | "open" | "closed";

/** The team's status on a form. */
export type FormStatus = "submitted" | "todo" | "upcoming" | "missed" | "locked";

export type RoundResult = "selected" | "waitlisted" | "not_selected";

export type RoundFormView = {
  id: string;
  title: string;
  description: string;
  required: boolean;
  windowStart: string;
  windowEnd: string;
  state: FormState;
  status: FormStatus;
  submittedAt: string | null;
  updatedAt: string | null;
  editedAt: string | null;
};

export type RoundView = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  elimination: boolean;
  /** The round's own dates at the time of the read. */
  state: "upcoming" | "active" | "ended";
  forms: RoundFormView[];
  requiredTotal: number;
  requiredDone: number;
  eligible: boolean;
  reached: boolean;
  lock: RoundLock | null;
  current: boolean;
  resultsPublished: boolean;
  result: RoundResult | null;
};

export type RoundProgress = { rounds: RoundView[]; currentRoundId: string | null };

/** Why a locked round is locked, in words. */
export function lockText(lock: RoundLock): string {
  const name = lock.round?.title ?? "the previous round";
  switch (lock.reason) {
    case "approval":
      return "Opens once your registration is approved.";
    case "results_pending":
      return `Opens for teams selected in ${name}. Results aren't out yet.`;
    case "not_selected":
      return `Only teams selected in ${name} take part in this round.`;
    case "incomplete":
      return `Complete the required forms of ${name} to take part.`;
  }
}

export const RESULT_LABEL: Record<RoundResult, string> = {
  selected: "Selected",
  waitlisted: "Waitlisted",
  not_selected: "Not selected",
};

export const FORM_STATUS_LABEL: Record<FormStatus, string> = {
  submitted: "Submitted",
  todo: "To do",
  upcoming: "Opens soon",
  missed: "Missed",
  locked: "Locked",
};

/** The forms the team still has to answer in a round (required, open, not answered). */
export const formsToDo = (round: RoundView) =>
  round.forms.filter((f) => f.required && f.status === "todo");
