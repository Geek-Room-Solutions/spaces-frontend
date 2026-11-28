/**
 * Structured data for search engines. Escapes `<`, `>` and `&` so organizer-written
 * text (titles, venues…) can't close the script tag and inject markup.
 */
export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
