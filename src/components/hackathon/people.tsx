import { Linkedin } from "lucide-react";

import { safeHref } from "@/lib/safe-href";
import { initials } from "@/lib/utils";
import type { PublicPerson } from "@/lib/api/programs";

const GROUPS = [
  { kind: "judge", label: "Judges" },
  { kind: "mentor", label: "Mentors" },
] as const;

/** Judges and mentors in their own groups, each a card with photo (or initials), role and LinkedIn. */
export function People({ people }: { people: PublicPerson[] }) {
  const groups = GROUPS.map((g) => ({
    ...g,
    list: people.filter((p) => p.kind === g.kind),
  })).filter((g) => g.list.length);
  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <section key={g.kind} aria-label={g.label}>
          {groups.length > 1 ? (
            <h3 className="text-subtle mb-3 flex items-center gap-3 text-[12.5px] font-semibold">
              {g.label}
              <span aria-hidden="true" className="bg-line h-px flex-1" />
            </h3>
          ) : null}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {g.list.map((p) => {
              const linkedin = safeHref(p.linkedinUrl);
              const photo = p.image && /^(https:\/\/|\/uploads\/)/i.test(p.image) ? p.image : null;
              return (
                <li
                  key={`${p.kind}-${p.name}`}
                  className="bg-ink-3/50 flex items-start gap-4 rounded-[20px] p-5"
                >
                  {photo ? (
                    // Organizer photos are served from the uploads CDN.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt=""
                      loading="lazy"
                      className="size-14 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] text-sm font-semibold text-white">
                      {initials(p.name)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-paper font-semibold tracking-tight">{p.name}</p>
                    {p.role ? <p className="text-orange text-[13px]">{p.role}</p> : null}
                    {p.about ? (
                      <p className="text-muted mt-2 line-clamp-3 text-sm">{p.about}</p>
                    ) : null}
                  </div>
                  {linkedin ? (
                    <a
                      href={linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${p.name} on LinkedIn`}
                      className="bg-ink-2 text-subtle hover:text-paper grid size-8 shrink-0 place-items-center rounded-full transition-colors"
                    >
                      <Linkedin className="size-4" />
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
