import { Check, ExternalLink, Minus } from "lucide-react";

import { answerText, type FormAnswer } from "@/lib/forms";
import { safeHref } from "@/lib/safe-href";
import { cn } from "@/lib/utils";

/**
 * A submitted response, read-only: every question as it was asked, with its answer. Shared
 * by the builder's own preview and the organizer's response view.
 */
export function AnswerList({ answers, className }: { answers: FormAnswer[]; className?: string }) {
  return (
    <dl className={cn("divide-line divide-y", className)}>
      {answers.map((a) => (
        <div key={a.fieldId} className="py-4 first:pt-0 last:pb-0">
          <dt className="text-subtle text-[13px] font-medium">{a.label}</dt>
          <dd className="text-paper mt-1 text-[15px] leading-relaxed break-words whitespace-pre-wrap">
            <AnswerValue answer={a} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function AnswerValue({ answer }: { answer: FormAnswer }) {
  const { value, type } = answer;
  if (value === null || value === "" || (Array.isArray(value) && !value.length)) {
    return <span className="text-subtle">No answer</span>;
  }
  if (type === "checkbox") {
    return value ? (
      <span className="text-success inline-flex items-center gap-1.5">
        <Check className="size-4" /> Yes
      </span>
    ) : (
      <span className="text-subtle inline-flex items-center gap-1.5">
        <Minus className="size-4" /> No
      </span>
    );
  }
  if (Array.isArray(value)) {
    return (
      <span className="flex flex-wrap gap-1.5">
        {value.map((v) => (
          <span key={v} className="bg-ink-3 rounded-full px-2.5 py-0.5 text-[13px]">
            {v}
          </span>
        ))}
      </span>
    );
  }
  const text = answerText(value);
  if (type === "url") {
    const href = safeHref(text);
    return href ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="text-orange hover:text-orange-deep inline-flex items-center gap-1 break-all"
      >
        {text} <ExternalLink className="size-3.5 shrink-0" />
      </a>
    ) : (
      text
    );
  }
  if (type === "email") {
    return (
      <a href={`mailto:${text}`} className="text-orange hover:text-orange-deep break-all">
        {text}
      </a>
    );
  }
  return text;
}
