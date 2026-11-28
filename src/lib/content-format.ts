import type { ProgramFaq, ProgramRule } from "@/types/program";

/**
 * Plain-text formats the organizer console edits, so content stays editable
 * without a rich-text editor. All parsers round-trip with their serializers.
 */

/** Paragraphs separated by blank lines. */
export function parseParagraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}
export const serializeParagraphs = (items: string[] = []) => items.join("\n\n");

/** One item per line; leading "-" or "•" bullets are ignored. */
export function parseLines(text: string) {
  return text
    .split("\n")
    .map((l) => l.replace(/^\s*[-•*]\s+/, "").trim())
    .filter(Boolean);
}
export const serializeLines = (items: string[] = []) => items.join("\n");

type Block = { heading: string; lines: string[] };

/**
 * Splits "## Heading" sections. Text before the first heading is kept under
 * `fallback` (when given) instead of being dropped, so free text still saves.
 */
function blocks(text: string, fallback?: string): Block[] {
  const out: Block[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const heading = line.match(/^##\s+(.+)/);
    if (heading) out.push({ heading: heading[1]!.trim(), lines: [] });
    else if (out.length) out[out.length - 1]!.lines.push(line);
    else if (fallback && line.trim()) out.push({ heading: fallback, lines: [line] });
  }
  return out;
}

/**
 * Rules:
 *   ## Team size
 *   Teams can have **1–4** members.
 *
 *   - bullet points become a list
 */
export function parseRules(text: string): ProgramRule[] {
  return blocks(text, "General rules").map(({ heading, lines }) => {
    const list = lines
      .filter((l) => /^\s*[-•*]\s+/.test(l))
      .map((l) => l.replace(/^\s*[-•*]\s+/, "").trim());
    const body = parseParagraphs(lines.filter((l) => !/^\s*[-•*]\s+/.test(l)).join("\n"));
    return list.length ? { title: heading, body, list } : { title: heading, body };
  });
}

export function serializeRules(rules: ProgramRule[] = []) {
  return rules
    .map((r) =>
      [`## ${r.title}`, serializeParagraphs(r.body), ...(r.list ?? []).map((i) => `- ${i}`)]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");
}

/** FAQs: "## Question" followed by the answer. */
export function parseFaqs(text: string): ProgramFaq[] {
  return blocks(text)
    .map(({ heading, lines }) => ({
      question: heading,
      answer: parseParagraphs(lines.join("\n")).join("\n\n"),
    }))
    .filter((f) => f.answer);
}

export function serializeFaqs(faqs: ProgramFaq[] = []) {
  return faqs.map((f) => `## ${f.question}\n${f.answer}`).join("\n\n");
}
