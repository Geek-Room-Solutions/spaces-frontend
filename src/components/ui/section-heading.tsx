import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  title: ReactNode;
  /** Word(s) after the title, set in the accent gradient. */
  highlight?: ReactNode;
  description?: ReactNode;
  /** Small accent line above the title. */
  eyebrow?: ReactNode;
  /** @deprecated Section numbers belonged to the previous design; ignored. */
  index?: number | string;
  /** Optional slot on the right (a link or button). */
  action?: ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
  className?: string;
};

/** Section header: eyebrow, large tight headline with a gradient accent, calm description. */
export function SectionHeading({
  title,
  highlight,
  description,
  eyebrow,
  action,
  align = "left",
  as: Tag = "h2",
  className,
}: SectionHeadingProps) {
  const center = align === "center";
  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-x-10 gap-y-6",
        center ? "justify-center text-center" : "justify-between",
        className,
      )}
    >
      <div className={cn("max-w-3xl", center && "mx-auto")}>
        {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
        <Tag className="font-display text-paper text-[2.4rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance sm:text-5xl lg:text-[3.6rem]">
          {title}
          {highlight ? (
            <>
              {" "}
              <span className="text-gradient">{highlight}</span>
            </>
          ) : null}
        </Tag>
        {description ? (
          <p
            className={cn(
              "text-muted mt-5 max-w-xl text-[17px] leading-relaxed tracking-[-0.01em] text-pretty",
              center && "mx-auto",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
