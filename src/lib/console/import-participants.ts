/** One person to import, as the API's participants/import endpoint takes it. */
export type ImportRow = {
  name: string;
  email: string;
  phone: string;
  city: string;
  linkedinUrl: string;
  organisation: string;
  participation: string;
  teamName: string;
  teamLead: string;
  teamLeadEmail: string;
  registeredAt: string;
};

type Field = keyof ImportRow;

/**
 * Header patterns per field, tried in order: Luma's own columns first, then its registration
 * questions as Geek Room writes them, then generic names, so other exports work too.
 */
const FIELDS: { field: Field; label: string; match: RegExp[] }[] = [
  { field: "email", label: "email", match: [/^email$/i, /^email address$/i, /e-?mail/i] },
  { field: "name", label: "name", match: [/^name$/i, /^full name$/i, /\bname\b/i] },
  {
    field: "phone",
    label: "phone",
    match: [/^contact number/i, /^phone_number$/i, /phone|mobile|contact number/i],
  },
  { field: "city", label: "city", match: [/where do you stay/i, /^city$/i, /city|location/i] },
  { field: "linkedinUrl", label: "LinkedIn", match: [/linkedin/i] },
  {
    field: "organisation",
    label: "company",
    match: [/company|organi[sz]ation|college|university/i],
  },
  { field: "participation", label: "solo or team", match: [/how are you participating/i] },
  { field: "teamName", label: "team name", match: [/^team name/i] },
  { field: "teamLeadEmail", label: "team lead email", match: [/team lead.*email/i] },
  { field: "teamLead", label: "team lead", match: [/^team lead name/i] },
  {
    field: "registeredAt",
    label: "registration date",
    match: [/^created_at$/i, /registered at|registration date/i],
  },
];

/** Fields whose patterns are broad; they pick from what the specific fields left. */
const GENERIC: Field[] = ["phone", "city", "email", "name"];

/** Name columns Luma splits that should never be read as the full name. */
const SKIP = /^(first_name|last_name)$/i;

/**
 * Maps a parsed CSV (header row first) to import rows. Each field takes the first header that
 * matches; a value is read from the first matching column that is filled in for that row, so
 * Luma's `name` falls back to the "Full name" answer and `email` to "Email address".
 */
export function mapImportRows(
  table: string[][],
): { rows: ImportRow[]; matched: string[] } | { error: string } {
  const [header, ...body] = table;
  if (!header || !body.length) return { error: "That file has no rows to import." };
  const columns = new Map<Field, number[]>();
  const claimed = new Set<number>();
  // Specific columns claim first, so "Team lead's email" never becomes the email or
  // "Company Name" the name.
  const specificFirst = [...FIELDS].sort(
    (a, b) => GENERIC.indexOf(a.field) - GENERIC.indexOf(b.field),
  );
  for (const { field, match } of specificFirst) {
    const idx: number[] = [];
    for (const re of match) {
      header.forEach((h, i) => {
        const name = h.trim();
        if (!claimed.has(i) && !SKIP.test(name) && re.test(name) && !idx.includes(i)) idx.push(i);
      });
    }
    if (idx.length) {
      columns.set(field, idx);
      idx.forEach((i) => claimed.add(i));
    }
  }
  if (!columns.has("email")) return { error: "Couldn't find an email column in that file." };
  const read = (cells: string[], field: Field) => {
    for (const i of columns.get(field) ?? []) {
      const v = cells[i]?.trim();
      if (v) return v;
    }
    return "";
  };
  const rows = body
    .map((cells) => {
      const row = {} as ImportRow;
      for (const { field } of FIELDS) row[field] = read(cells, field);
      return row;
    })
    .filter((r) => r.email);
  if (!rows.length) return { error: "None of the rows in that file has an email." };
  const matched = FIELDS.filter((f) => columns.has(f.field)).map((f) => f.label);
  return { rows, matched };
}
