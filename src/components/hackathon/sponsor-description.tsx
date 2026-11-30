"use client";

import { useState } from "react";

/** A sponsor's blurb, clamped to two lines with a "Read more" toggle when it's longer. */
export function SponsorDescription({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 90;
  return (
    <div className="mt-3 text-left">
      <p
        className={
          open
            ? "text-muted text-sm leading-relaxed"
            : "text-muted line-clamp-2 text-sm leading-relaxed"
        }
      >
        {text}
      </p>
      {long ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-paper mt-1 text-[13px] font-semibold underline underline-offset-4 hover:no-underline"
        >
          {open ? "Show less" : "Read more"}
        </button>
      ) : null}
    </div>
  );
}
