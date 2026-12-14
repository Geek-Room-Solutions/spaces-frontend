import { ArrowUpRight, CalendarClock, Link2 } from "lucide-react";

import { LocalTime } from "@/components/ui/local-time";
import { SectionCard } from "@/components/hackathon/section-card";
import type { Resource, SideEvent } from "@/lib/api/registrations";
import { dayOf, monthOf } from "@/lib/dates";

/** The events tab: scheduled sessions with join links, then shared resources. */
export function SessionsPanel({
  events,
  resources,
}: {
  events: SideEvent[];
  resources: Resource[];
}) {
  return (
    <div className="space-y-4">
      <SectionCard id="sessions" eyebrow="Live" title="Sessions" className="sm:p-8">
        {events.length ? (
          <ul className="space-y-3">
            {events.map((e) => {
              const start = e.startsAt.toISOString();
              return (
                <li key={e.id} className="bg-ink-3/50 flex items-center gap-4 rounded-[22px] p-4">
                  <span className="bg-ink-2 text-paper grid size-12 shrink-0 place-items-center rounded-2xl text-center leading-none">
                    <span>
                      <span className="block text-lg font-semibold tracking-tight">
                        {dayOf(start).padStart(2, "0")}
                      </span>
                      <span className="mt-0.5 block text-[10px] font-semibold tracking-wide opacity-75">
                        {monthOf(start)}
                      </span>
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-paper block font-semibold tracking-tight">{e.title}</span>
                    {e.description ? (
                      <span className="text-muted block text-sm">{e.description}</span>
                    ) : null}
                    <span className="text-subtle mt-0.5 block text-[12.5px]">
                      <LocalTime iso={start} />
                    </span>
                  </span>
                  {e.link ? (
                    <a
                      href={e.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-orange hover:bg-orange-deep inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-2 text-[13px] font-medium text-white transition-colors"
                    >
                      Join <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted flex items-center gap-2 text-sm">
            <CalendarClock className="text-subtle size-4" /> No sessions scheduled yet.
          </p>
        )}
      </SectionCard>

      <SectionCard id="resources" eyebrow="Toolkit" title="Resources" className="sm:p-8">
        {resources.length ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {resources.map((r) => (
              <li key={r.id}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-ink-3/50 hover:bg-ink-3 flex h-full items-start gap-3 rounded-[22px] p-5 transition-colors"
                >
                  <span className="bg-orange-soft text-orange grid size-9 shrink-0 place-items-center rounded-xl">
                    <Link2 className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-paper group-hover:text-orange block text-sm font-semibold transition-colors">
                      {r.title}
                    </span>
                    {r.description ? (
                      <span className="text-muted mt-1 block text-[13px] leading-snug">
                        {r.description}
                      </span>
                    ) : null}
                  </span>
                  <ArrowUpRight className="text-subtle group-hover:text-orange size-4 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">No resources shared yet.</p>
        )}
      </SectionCard>
    </div>
  );
}
