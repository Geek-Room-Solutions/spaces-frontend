import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** A tab's empty or locked state: a soft card with an icon, a short title and one line. */
export function PanelNotice({
  Icon,
  title,
  children,
}: {
  Icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="surface flex flex-col items-center rounded-[28px] px-6 py-12 text-center sm:py-16">
      <span className="bg-orange-soft text-orange grid size-12 place-items-center rounded-2xl">
        <Icon className="size-5" />
      </span>
      <p className="text-paper mt-4 text-lg font-semibold tracking-tight">{title}</p>
      <div className="text-muted mt-1.5 max-w-md text-sm leading-relaxed">{children}</div>
    </div>
  );
}
