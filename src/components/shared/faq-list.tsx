import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

type Faq = { question: string; answer: string };

/**
 * Smooth open/close for a <details>: where the browser can animate `::details-content`, the
 * answer slides open; elsewhere it simply appears. Shared by FAQs and program rules.
 */
export const accordionItem =
  "group bg-ink-3/50 open:bg-ink-3/80 rounded-[20px] transition-colors duration-300 [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:transition-[height,content-visibility] details-content:transition-discrete details-content:duration-500 details-content:ease-[var(--ease-spring)] open:details-content:h-auto";

export const accordionSummary =
  "flex cursor-pointer list-none items-center gap-4 px-5 py-4 sm:px-6 [&::-webkit-details-marker]:hidden";

export function AccordionIcon() {
  return (
    <span className="bg-ink-2 text-paper grid size-8 shrink-0 place-items-center rounded-full transition-transform duration-300 group-open:rotate-45">
      <Plus className="size-4" />
    </span>
  );
}

/** Accessible accordion built on <details>, so it works without JavaScript. */
export function FaqList({ faqs, numbered }: { faqs: Faq[]; numbered?: boolean }) {
  return (
    <ul className="space-y-2">
      {faqs.map((faq, i) => (
        <li key={faq.question}>
          <details className={accordionItem} name="faq">
            <summary className={accordionSummary}>
              {numbered ? (
                <span className="text-subtle w-5 shrink-0 text-[13px] font-medium tabular-nums">
                  {i + 1}
                </span>
              ) : null}
              <span className="text-paper flex-1 text-[15px] font-medium tracking-tight">
                {faq.question}
              </span>
              <AccordionIcon />
            </summary>
            <p
              className={cn(
                "text-muted pr-14 pb-5 text-[15px] leading-relaxed",
                numbered ? "pl-14 sm:pl-15" : "pl-5 sm:pl-6",
              )}
            >
              {faq.answer}
            </p>
          </details>
        </li>
      ))}
    </ul>
  );
}
