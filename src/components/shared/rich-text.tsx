import { Fragment } from "react";

import type { RichText as RichTextValue } from "@/types/program";

/** Link targets organizers may use: web pages and email addresses only. */
export const SAFE_LINK = /^(https?:\/\/|mailto:)[^\s<>"']+$/i;

/**
 * Renders content strings with **bold**, _italic_ and [link text](https://…) markers.
 * Everything renders as text nodes; links are limited to http(s) and mailto URLs.
 */
export function RichText({ text }: { text: RichTextValue }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]\n]+\]\([^)\s]+\)|_[^_]+_)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        const link = part.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)$/);
        if (link) {
          const [, label, href] = link;
          if (!SAFE_LINK.test(href!)) return <Fragment key={i}>{part}</Fragment>;
          return (
            <a key={i} href={href} target="_blank" rel="noopener noreferrer nofollow">
              {label}
            </a>
          );
        }
        if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
          return <em key={i}>{part.slice(1, -1)}</em>;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
