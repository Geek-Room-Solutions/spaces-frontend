import { Fragment } from "react";

import type { RichText as RichTextValue } from "@/types/program";

/**
 * Renders trusted content strings with **bold** and _italic_ markers.
 * Content is authored in-repo, so no HTML is ever injected.
 */
export function RichText({ text }: { text: RichTextValue }) {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
          return <em key={i}>{part.slice(1, -1)}</em>;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
