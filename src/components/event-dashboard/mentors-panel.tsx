import { GraduationCap, Mail } from "lucide-react";

import { SectionCard } from "@/components/hackathon/section-card";
import type { DashboardPerson } from "@/lib/api/registrations";
import { initials } from "@/lib/utils";

import { PanelNotice } from "./panel-notice";

/** The mentors tab: who to ask for help, as soft cards with a photo or initials. */
export function MentorsPanel({ mentors }: { mentors: DashboardPerson[] }) {
  if (!mentors.length) {
    return (
      <PanelNotice Icon={GraduationCap} title="No mentors yet">
        Mentors will appear here once the organisers add them.
      </PanelNotice>
    );
  }

  return (
    <SectionCard
      id="mentors"
      eyebrow="Get unstuck"
      title="Mentors"
      description="Reach out when you're blocked on an idea, a stack choice or your pitch."
      className="sm:p-8"
    >
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {mentors.map((m) => (
          <li key={m.id} className="bg-ink-3/50 flex flex-col rounded-[22px] p-5">
            <div className="flex items-center gap-3">
              {m.image && /^(https:\/\/|\/uploads\/)/i.test(m.image) ? (
                // Organizer photos are served from the uploads CDN.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.image}
                  alt=""
                  loading="lazy"
                  className="size-12 shrink-0 rounded-2xl object-cover"
                />
              ) : (
                <span className="bg-orange-soft text-orange grid size-12 shrink-0 place-items-center rounded-2xl font-semibold">
                  {initials(m.name)}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-paper truncate font-semibold tracking-tight">{m.name}</p>
                {m.industry ? (
                  <p className="text-orange truncate text-[12.5px] font-medium">{m.industry}</p>
                ) : null}
              </div>
            </div>
            {m.about ? <p className="text-muted mt-3 text-sm leading-relaxed">{m.about}</p> : null}
            <a
              href={`mailto:${m.email}`}
              className="border-line-strong text-paper hover:border-orange/50 hover:bg-orange-soft mt-4 flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition-colors"
            >
              <Mail className="text-orange size-4 shrink-0" />
              <span className="min-w-0 truncate">{m.email}</span>
            </a>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
