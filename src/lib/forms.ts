/**
 * Round forms: the question types an organizer can use and what teams answer. Shared by the
 * console builder, the participant's form and the response views; the API repeats every rule
 * (internal/modules/roundforms).
 */

export const FIELD_TYPES = [
  "short_text",
  "long_text",
  "email",
  "phone",
  "url",
  "number",
  "date",
  "single_choice",
  "multi_choice",
  "checkbox",
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export type FormField = {
  id: string;
  label: string;
  helpText: string | null;
  type: FieldType;
  required: boolean;
  options: string[];
  position: number;
};

/** One question as it was asked, with the answer (null when left blank). */
export type FormAnswer = {
  fieldId: string;
  label: string;
  type: FieldType;
  value: string | string[] | boolean | null;
};

/** A team's answers to a round form. The console also gets who sent it and who edited it. */
export type FormResponse = {
  id: string;
  formId: string;
  phaseId: string;
  submittedAt: string;
  updatedAt: string;
  /** When an organizer last corrected the answers (null: never). */
  editedAt: string | null;
  answers: FormAnswer[];
  teamName?: string | null;
  submittedBy?: Respondent | null;
  /** The organizer who last corrected it (console only). */
  editedBy?: string | null;
};

export type Respondent = { id: string; name: string; email: string; image: string | null };

/** Builder limits (the API's). */
export const FORM_LIMITS = {
  fields: 50,
  label: 200,
  helpText: 500,
  options: 30,
  option: 120,
  shortText: 300,
  longText: 5000,
} as const;

export const FIELD_TYPE_LABEL: Record<FieldType, string> = {
  short_text: "Short answer",
  long_text: "Paragraph",
  email: "Email",
  phone: "Phone number",
  url: "Link",
  number: "Number",
  date: "Date",
  single_choice: "Single choice",
  multi_choice: "Multiple choice",
  checkbox: "Checkbox",
};

export const FIELD_TYPE_HINT: Record<FieldType, string> = {
  short_text: "One line of text",
  long_text: "A few sentences",
  email: "A valid email address",
  phone: "A phone number",
  url: "A full https:// link",
  number: "Digits only",
  date: "A calendar date",
  single_choice: "Pick one option",
  multi_choice: "Pick any options",
  checkbox: "One box to tick",
};

/** Whether a type answers with its options. */
export const hasOptions = (type: FieldType) => type === "single_choice" || type === "multi_choice";

/** The form key an answer is posted under. */
export const answerKey = (fieldId: string) => `f_${fieldId}`;

/** An answer as plain text (CSV-like): lists joined, booleans as Yes/No. */
export function answerText(value: FormAnswer["value"]): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ");
  return value;
}
