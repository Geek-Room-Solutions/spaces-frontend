import { CalendarPlus, ChevronDown } from "lucide-react";

import { calendarLinks, programEvent } from "@/lib/calendar";
import { cn } from "@/lib/utils";
import type { Program } from "@/types/program";

/** Calendar picker built on <details>, so it works before (and without) JavaScript. */
export function AddToCalendar({ program, className }: { program: Program; className?: string }) {
  const links = calendarLinks(programEvent(program));
  const options = [
    { label: "Google Calendar", href: links.google, external: true },
    { label: "Outlook", href: links.outlook, external: true },
    { label: "Yahoo Calendar", href: links.yahoo, external: true },
    { label: "Apple / other (.ics)", href: `/hackathons/${program.slug}/calendar.ics` },
  ];

  return (
    <details className={cn("group relative", className)}>
      <summary className="surface text-paper hover:bg-ink-3/60 flex cursor-pointer list-none items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-medium transition-colors [&::-webkit-details-marker]:hidden">
        <CalendarPlus className="size-4" /> Add to calendar
        <ChevronDown className="text-subtle size-4 transition-transform duration-300 group-open:rotate-180" />
      </summary>
      <ul className="border-line bg-ink-2 absolute inset-x-0 top-full z-20 mt-2 animate-[fade-up_0.35s_var(--ease-out-expo)_both] rounded-2xl border p-1.5 shadow-[var(--glass-shadow)]">
        {options.map((o) => (
          <li key={o.label}>
            <a
              href={o.href}
              {...(o.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="text-paper hover:bg-ink-3 block rounded-xl px-3.5 py-2.5 text-sm transition-colors"
            >
              {o.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
