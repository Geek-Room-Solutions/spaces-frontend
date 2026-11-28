"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";

/** "Copy link" button that confirms for a moment after copying. */
export function CopyLink({ value, label = "Copy link" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {}
      }}
      title={value}
      className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] transition-colors"
    >
      {copied ? <Check className="text-success size-3.5" /> : <Link2 className="size-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}
