import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A program-page section: a soft card with an eyebrow, a tight headline and its content. */
export function SectionCard({
  id,
  title,
  eyebrow,
  description,
  children,
  className,
}: {
  id: string;
  /** @deprecated Section numbers belonged to the previous design; ignored. */
  index?: number;
  title: string;
  eyebrow?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn("surface reveal scroll-mt-36 rounded-[32px] p-6 sm:p-10", className)}
    >
      {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
      <h2 className="text-paper text-[1.75rem] leading-tight font-semibold tracking-[-0.035em] sm:text-[2.1rem]">
        {title}
      </h2>
      {description ? (
        <p className="text-muted mt-2 max-w-2xl text-[15px] leading-relaxed">{description}</p>
      ) : null}
      <div className="mt-7 sm:mt-8">{children}</div>
    </section>
  );
}
