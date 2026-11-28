"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Shows `code`; copies `value` when given (e.g. a full URL). */
export function CopyCode({ code, value }: { code: string; value?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value ?? code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className="border-orange/40 bg-orange-soft text-orange hover:bg-orange hover:text-ink inline-flex max-w-full min-w-0 items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-sm tracking-[0.25em] transition-colors"
      aria-label={`Copy ${value ? "link" : "code"} ${code}`}
    >
      {/* Long links truncate on narrow screens; the full value is still copied. */}
      <span className="min-w-0 truncate">{code}</span>
      {copied ? <Check className="size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}
    </button>
  );
}
