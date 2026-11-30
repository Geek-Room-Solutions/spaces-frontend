import { Crown, Mail, UserMinus } from "lucide-react";

import { TrackLinks } from "@/components/hackathon/track-links";

import {
  chooseTrackAction,
  createTeamAction,
  inviteMemberAction,
  joinTeamAction,
  leaveTeamAction,
  removeMemberAction,
} from "@/app/(site)/dashboard/actions";
import { CopyCode } from "@/components/dashboard/copy-code";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { fieldClass } from "@/components/forms/question-field";
import { Badge } from "@/components/ui/badge";
import { GlassSelect } from "@/components/ui/glass-select";
import { cn, initials } from "@/lib/utils";
import type { UserRegistration } from "@/lib/api/registrations";

export function TeamPanel({
  slug,
  registration,
  userId,
  teamMax,
  individual,
  tracks = [],
  inviteCode,
  locked = false,
}: {
  slug: string;
  registration: UserRegistration;
  userId: string;
  teamMax: number;
  individual: boolean;
  tracks?: {
    id: string;
    title: string;
    description: string;
    links?: { label: string; url: string }[];
  }[];
  /** From an invite link opened after registering solo. */
  inviteCode?: string;
  /** The program is over: teams are read-only (the server enforces the same rule). */
  locked?: boolean;
}) {
  const team = registration.team;
  const hidden = { programSlug: slug };

  if (individual) {
    return (
      <p className="text-muted text-sm">
        This program is for individual participants, so there are no teams.
      </p>
    );
  }

  if (!team && locked) {
    return <p className="text-muted text-sm">You took part solo. Teams are locked now.</p>;
  }

  if (!team) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="border-line rounded-[20px] border p-6">
          <h3 className="font-display text-paper text-lg font-extrabold uppercase">Start a team</h3>
          <p className="text-muted mt-1 text-sm">
            You&apos;ll get an invite code to share. Up to {teamMax} members.
          </p>
          <ActionForm action={createTeamAction} hidden={hidden} className="mt-5 space-y-3">
            <input
              name="teamName"
              maxLength={40}
              placeholder="Team name"
              aria-label="Team name"
              className={fieldClass}
            />
            <SubmitButton variant="accent" size="sm">
              Create team
            </SubmitButton>
          </ActionForm>
        </div>
        <div className="border-line rounded-[20px] border p-6">
          <h3 className="font-display text-paper text-lg font-extrabold uppercase">Join a team</h3>
          <p className="text-muted mt-1 text-sm">Ask your leader for their 6-character code.</p>
          <ActionForm action={joinTeamAction} hidden={hidden} className="mt-5 space-y-3">
            <input
              name="inviteCode"
              defaultValue={inviteCode}
              maxLength={6}
              placeholder="ABC123"
              aria-label="Invite code"
              autoComplete="off"
              className={cn(fieldClass, "font-mono tracking-[0.3em] uppercase")}
            />
            <SubmitButton variant="ghost" size="sm">
              Join team
            </SubmitButton>
          </ActionForm>
        </div>
      </div>
    );
  }

  const isLeader = team.leaderId === userId && !locked;
  const full = team.members.length >= teamMax;
  const pendingInvites = team.invites.filter(
    (i) => !team.members.some((m) => m.email.toLowerCase() === i.email),
  );

  return (
    <div className="space-y-6">
      <div className="border-line flex flex-wrap items-end justify-between gap-6 rounded-[20px] border p-6">
        <div>
          <p className="text-subtle font-mono text-[11px] uppercase">Team</p>
          <p className="font-display text-paper mt-1 text-3xl font-extrabold uppercase [font-stretch:110%]">
            {team.name}
          </p>
          <p className="text-muted mt-1 text-sm">
            {team.members.length} / {teamMax} members
          </p>
        </div>
        <div className="text-right">
          <p className="text-subtle mb-1.5 font-mono text-[11px] uppercase">Invite code</p>
          <CopyCode code={team.inviteCode} />
        </div>
      </div>

      {tracks.length ? (
        <div className="border-line rounded-[20px] border p-6">
          <p className="text-paper text-sm font-semibold">Track</p>
          <p className="text-subtle mt-0.5 text-xs">
            {isLeader
              ? "Pick the problem statement your team is building for. You can change it until submissions close."
              : "Your team leader picks the track."}
          </p>
          {isLeader ? (
            <ActionForm
              action={chooseTrackAction}
              hidden={hidden}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <GlassSelect name="trackId" defaultValue={team.trackId ?? ""} aria-label="Track">
                <option value="">Not decided yet</option>
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </GlassSelect>
              <SubmitButton variant="ghost">Save track</SubmitButton>
            </ActionForm>
          ) : (
            <p className="text-paper mt-3 text-sm">
              {tracks.find((t) => t.id === team.trackId)?.title ?? "Not decided yet"}
            </p>
          )}
          {/* Every problem statement with its briefs, so teams can read before they pick. */}
          <ul className="border-line mt-5 space-y-4 border-t pt-5">
            {tracks.map((t) => (
              <li key={t.id}>
                <p className="text-paper text-sm font-semibold">
                  {t.title}
                  {t.id === team.trackId ? (
                    <span className="text-orange ml-2 text-xs font-medium">Your track</span>
                  ) : null}
                </p>
                {t.description ? (
                  <p className="text-muted mt-1 text-sm whitespace-pre-line">{t.description}</p>
                ) : null}
                <TrackLinks links={t.links} className="mt-2.5" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {team.members.map((m) => (
          <li key={m.id} className="border-line flex items-center gap-3 rounded-2xl border p-4">
            <span className="bg-orange text-ink grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold">
              {initials(m.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-paper flex items-center gap-1.5 truncate text-sm font-semibold">
                {m.id === userId ? "You" : m.name}
                {m.id === team.leaderId ? <Crown className="text-orange size-3.5" /> : null}
              </span>
              <span className="text-subtle block truncate text-xs">{m.email}</span>
            </span>
            {isLeader && m.id !== userId ? (
              <ActionForm
                action={removeMemberAction}
                hidden={{ ...hidden, memberId: m.id }}
                confirm={`Remove ${m.name} from the team?`}
              >
                <SubmitButton
                  variant="link"
                  aria-label={`Remove ${m.name}`}
                  className="text-subtle hover:text-red-300"
                >
                  <UserMinus className="size-4" />
                </SubmitButton>
              </ActionForm>
            ) : null}
          </li>
        ))}
        {pendingInvites.map((i) => (
          <li
            key={i.id}
            className="border-line-strong flex items-center gap-3 rounded-2xl border border-dashed p-4"
          >
            <Mail className="text-subtle size-5" />
            <span className="text-muted min-w-0 flex-1 truncate text-sm">{i.email}</span>
            <Badge>Invited</Badge>
          </li>
        ))}
      </ul>

      {isLeader && !full ? (
        <div className="border-line rounded-[20px] border p-6">
          <p className="text-paper text-sm font-semibold">Invite by email</p>
          <p className="text-subtle mt-0.5 text-xs">
            They get a link that drops them straight into your team.
          </p>
          <ActionForm action={inviteMemberAction} hidden={hidden} resetOnSuccess className="mt-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                name="email"
                type="email"
                placeholder="teammate@college.edu"
                aria-label="Email"
                className={fieldClass}
              />
              <SubmitButton variant="accent">Send invite</SubmitButton>
            </div>
          </ActionForm>
        </div>
      ) : null}

      {locked ? null : (
        <ActionForm
          action={leaveTeamAction}
          hidden={hidden}
          confirm={
            isLeader
              ? "Leave this team? Leadership passes to the next member, or the team is removed if you're alone."
              : "Leave this team?"
          }
        >
          <SubmitButton variant="ghost" size="sm">
            Leave team
          </SubmitButton>
        </ActionForm>
      )}
    </div>
  );
}
