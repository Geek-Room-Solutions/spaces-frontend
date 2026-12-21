import { Search, UserPlus, Users } from "lucide-react";
import Link from "next/link";

import {
  finderInviteAction,
  finderLookingAction,
  finderRecruitingAction,
  finderRequestAction,
} from "@/app/(site)/dashboard/actions";
import { Checkbox, Input } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { SectionCard } from "@/components/hackathon/section-card";
import { getTeamFinder } from "@/lib/api/showcase";

/**
 * The team finder on the Team tab: solo builders list themselves with a pitch, team leaders list
 * their team as recruiting, and each side can invite or ask to join in one click. Only this
 * event's participants see it; emails are never shown.
 */
export async function TeamFinderPanel({ slug }: { slug: string }) {
  const board = await getTeamFinder(slug);
  if (!board) return null;
  const { me, builders, teams, teamsOpen } = board;
  const canInvite = me.isLeader && !!me.teamId && teamsOpen;

  return (
    <SectionCard id="team-finder" eyebrow="Team finder" title="Find teammates" className="sm:p-8">
      {!teamsOpen ? (
        <p className="text-muted text-sm">Teams are locked for this event.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {me.solo ? (
            <ActionForm
              action={finderLookingAction}
              hidden={{ slug }}
              className="bg-ink-3/50 space-y-3 rounded-[22px] p-5"
            >
              <Checkbox
                name="looking"
                defaultChecked={me.looking}
                label="I'm looking for a team"
                hint="Other participants of this event will see your name, headline, skills and pitch."
              />
              <Input
                name="pitch"
                maxLength={200}
                defaultValue={me.pitch}
                aria-label="Your pitch"
                placeholder="One line about you, e.g. Frontend dev, React + design"
              />
              <SubmitButton variant="ghost" size="sm">
                Save
              </SubmitButton>
            </ActionForm>
          ) : null}
          {me.isLeader && me.teamId ? (
            <ActionForm
              action={finderRecruitingAction}
              hidden={{ slug }}
              className="bg-ink-3/50 space-y-3 rounded-[22px] p-5"
            >
              <Checkbox
                name="recruiting"
                defaultChecked={me.recruiting}
                label={`${me.teamName ?? "Our team"} is looking for members`}
                hint="Your team shows up on the board so solo builders can ask to join."
              />
              <Input
                name="lookingFor"
                maxLength={200}
                defaultValue={me.lookingFor}
                aria-label="Who you're looking for"
                placeholder="Who you need, e.g. a designer and an ML engineer"
              />
              <SubmitButton variant="ghost" size="sm">
                Save
              </SubmitButton>
            </ActionForm>
          ) : null}
        </div>
      )}

      {teams.length ? (
        <div className="mt-6">
          <h3 className="text-paper flex items-center gap-2 text-sm font-semibold">
            <Users className="size-4" /> Teams looking for members
          </h3>
          <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {teams.map((t) => (
              <li key={t.id} className="bg-ink-3/50 space-y-2 rounded-[22px] p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-paper font-semibold">{t.name}</p>
                  <span className="text-subtle text-xs">
                    {t.size}/{t.max} members
                  </span>
                </div>
                {t.lookingFor ? (
                  <p className="text-muted text-sm">Looking for: {t.lookingFor}</p>
                ) : null}
                {t.track ? <p className="text-orange text-xs">{t.track}</p> : null}
                {t.members.length ? (
                  <p className="text-subtle text-xs">{t.members.join(", ")}</p>
                ) : null}
                {me.solo && teamsOpen ? (
                  <ActionForm
                    action={finderRequestAction}
                    hidden={{ slug, teamId: t.id }}
                    className="flex gap-2 pt-1"
                  >
                    <Input
                      name="note"
                      maxLength={300}
                      aria-label="Note to the team"
                      placeholder="Add a note (optional)"
                    />
                    <SubmitButton variant="accent" size="sm">
                      Ask to join
                    </SubmitButton>
                  </ActionForm>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6">
        <h3 className="text-paper flex items-center gap-2 text-sm font-semibold">
          <Search className="size-4" /> Builders looking for a team
        </h3>
        {builders.length ? (
          <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {builders.map((b) => (
              <li key={b.registrationId} className="bg-ink-3/50 space-y-2 rounded-[22px] p-5">
                <p className="text-paper font-semibold">
                  {b.handle ? (
                    <Link href={`/@${b.handle}`} className="hover:underline">
                      {b.name}
                    </Link>
                  ) : (
                    b.name
                  )}
                </p>
                {b.headline ? <p className="text-subtle text-xs">{b.headline}</p> : null}
                {b.pitch ? <p className="text-muted text-sm">{b.pitch}</p> : null}
                {b.skills.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {b.skills.slice(0, 8).map((s) => (
                      <span
                        key={s}
                        className="bg-ink-2 text-muted rounded-full px-2.5 py-0.5 text-xs"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : null}
                {canInvite ? (
                  <ActionForm
                    action={finderInviteAction}
                    hidden={{ slug, registrationId: b.registrationId }}
                    inlineStatus
                  >
                    <SubmitButton variant="accent" size="sm">
                      <UserPlus className="size-4" /> Invite to {me.teamName ?? "my team"}
                    </SubmitButton>
                  </ActionForm>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted mt-2 text-sm">
            Nobody is listed yet. {me.solo ? "Tick “I'm looking for a team” to be the first." : ""}
          </p>
        )}
      </div>
    </SectionCard>
  );
}
