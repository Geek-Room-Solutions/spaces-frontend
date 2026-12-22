/**
 * Dependent registration questions: an organizer can ask a question only for some answers to an
 * earlier choice question ("Bringing a laptop?" → "Which OS?") or for some kinds of builder
 * ("Who they are" → students only). The API applies the same rules (eventcore.Visible) and never
 * stores answers to questions a builder wasn't asked, so the form only has to hide them.
 */

export type QuestionType =
  | "text"
  | "textarea"
  | "url"
  | "number"
  | "select"
  | "radio"
  | "multiselect";

/** Types that answer with their options; only these can drive a dependent question. */
export const CHOICE_TYPES: readonly QuestionType[] = ["select", "radio", "multiselect"];

export const isChoice = (type: QuestionType) => CHOICE_TYPES.includes(type);

/**
 * A multiple choice answer is its picked options joined by a newline. Options are entered one
 * per line, so none can contain it, and every answer stays a plain string (eventcore.ChoiceSeparator).
 */
export const CHOICE_SEPARATOR = "\n";

/** The options picked in an answer (one for single-answer questions). */
export function splitChoices(answer: string | null | undefined) {
  return [
    ...new Set(
      (answer ?? "")
        .split(CHOICE_SEPARATOR)
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  ];
}

/**
 * `field` is "role" or "q_<questionId>" (a choice question); the question is shown when the
 * answer includes any (default) or, for multiple choice, all of `values`.
 */
export type QuestionCondition = { field: string; values: string[]; match?: "any" | "all" };

export const ROLE_FIELD = "role";

/** The question a condition depends on, or null for the role. */
export function parentQuestion(c: QuestionCondition | null | undefined) {
  return c?.field.startsWith("q_") ? c.field.slice(2) : null;
}

/** Whether the picked options satisfy the condition. */
export function conditionHolds(c: QuestionCondition, picked: string[]) {
  return c.match === "all"
    ? c.values.every((v) => picked.includes(v))
    : c.values.some((v) => picked.includes(v));
}

/**
 * Which questions the builder is asked, for who they are and what they've answered so far
 * (answers keyed by question id). A question is asked when it has no condition, or when the
 * question it depends on is asked and its answer satisfies the condition. A condition on a
 * question that no longer exists is ignored; a loop hides the questions in it.
 */
export function visibleQuestions(
  questions: { id: string; showIf?: QuestionCondition | null }[],
  role: string,
  answers: Record<string, string | undefined>,
) {
  const byId = new Map(questions.map((q) => [q.id, q.showIf ?? null]));
  const out = new Map<string, boolean>();
  const visiting = new Set<string>();
  const visible = (id: string): boolean => {
    const done = out.get(id);
    if (done !== undefined) return done;
    if (visiting.has(id)) return false;
    visiting.add(id);
    const c = byId.get(id) ?? null;
    let v = true;
    if (c?.field === ROLE_FIELD) v = conditionHolds(c, [role]);
    else if (c) {
      const parent = parentQuestion(c);
      if (parent && byId.has(parent))
        v = visible(parent) && conditionHolds(c, splitChoices(answers[parent]));
    }
    visiting.delete(id);
    out.set(id, v);
    return v;
  };
  return new Set(questions.filter((q) => visible(q.id)).map((q) => q.id));
}

export type ProfileLinks = {
  github?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  portfolio?: string | null;
};

/**
 * The builder's saved profile link for a link question, so "LinkedIn profile" or "GitHub" comes
 * filled in. Matched by the site the organizer requires (options hold allowed hosts) or the label.
 */
export function profileLinkFor(
  q: { type: QuestionType; label: string; options?: string[] | null },
  links: ProfileLinks,
): string | undefined {
  if (q.type !== "url") return undefined;
  const hosts = (q.options ?? []).join(" ").toLowerCase();
  const label = q.label.toLowerCase();
  const asks = (...keys: string[]) => keys.some((k) => hosts.includes(k) || label.includes(k));
  const pick = asks("linkedin")
    ? links.linkedin
    : asks("github")
      ? links.github
      : asks("x.com", "twitter")
        ? links.twitter
        : asks("portfolio", "website")
          ? links.portfolio
          : null;
  return pick || undefined;
}
