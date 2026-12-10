/**
 * Conditional registration questions: an organizer can ask a question only for some answers to
 * an earlier one ("Bringing a laptop?" → "Which OS?") or for some kinds of builder ("Who they
 * are" → students only). The API applies the same rules (eventcore.Visible) and never stores
 * answers to questions a builder wasn't asked, so the form only has to hide them.
 */

/** `field` is "role" or "q_<questionId>" (a dropdown question); `values` show the question. */
export type QuestionCondition = { field: string; values: string[] };

export const ROLE_FIELD = "role";

/** The question a condition depends on, or null for the role. */
export function parentQuestion(c: QuestionCondition | null | undefined) {
  return c?.field.startsWith("q_") ? c.field.slice(2) : null;
}

/**
 * Which questions the builder is asked, for who they are and what they've answered so far
 * (answers keyed by question id). A question is asked when it has no condition, or when the
 * question it depends on is asked and answered with one of the listed values. A condition on a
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
    if (c?.field === ROLE_FIELD) v = c.values.includes(role);
    else if (c) {
      const parent = parentQuestion(c);
      if (parent && byId.has(parent))
        v = visible(parent) && c.values.includes((answers[parent] ?? "").trim());
    }
    visiting.delete(id);
    out.set(id, v);
    return v;
  };
  return new Set(questions.filter((q) => visible(q.id)).map((q) => q.id));
}
