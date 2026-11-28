import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** One settings card: an icon, title and description up top, the controls below. */
export function SettingsSection({
  id,
  icon: Icon,
  title,
  description,
  aside,
  children,
  className,
}: {
  id: string;
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  /** Small element on the header's right, e.g. a status badge. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("surface min-w-0 scroll-mt-28 rounded-[28px]", className)}
    >
      <header className="border-line flex items-start gap-4 border-b px-6 py-5 sm:px-7">
        {Icon ? (
          <span className="bg-ink-3 text-paper grid size-10 shrink-0 place-items-center rounded-xl">
            <Icon className="size-[18px]" strokeWidth={1.75} />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2
            id={`${id}-title`}
            className="text-paper text-[17px] font-semibold tracking-[-0.02em]"
          >
            {title}
          </h2>
          {description ? (
            <p className="text-muted mt-0.5 text-sm leading-relaxed">{description}</p>
          ) : null}
        </div>
        {aside ? <div className="shrink-0 self-center">{aside}</div> : null}
      </header>
      <div className="px-6 py-6 sm:px-7">{children}</div>
    </section>
  );
}
