import { Crown, Lock, Mail, User, UserMinus, UserPlus, Users } from "lucide-react";

import { TrackLinks } from "@/components/hackathon/track-links";

import {
  chooseTrackAction,
  createTeamAction,
  inviteMemberAction,
  joinTeamAction,
  leaveTeamAction,
  removeMemberAction,
  renameTeamAction,
} from "@/app/(site)/dashboard/actions";
import { CopyCode } from "@/components/dashboard/copy-code";
import { PanelNotice } from "@/components/event-dashboard/panel-notice";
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
  tracksRevealed = true,
  tracksLocked = false,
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
  /** Registrations closed or the program is over: members are final (the server agrees). */
  locked?: boolean;
  /** False until the organizers announce the problem statements. */
  tracksRevealed?: boolean;
  /** The first round's submissions closed: the track choice is final. */
  tracksLocked?: boolean;
}) {
  const team = registration.team;
  const hidden = { programSlug: slug };

  if (individual) {
    return (
      <PanelNotice Icon={User} title="Solo program">
        This program is for individual participants, so there are no teams.
      </PanelNotice>
    );
  }

  if (!team && locked) {
    return (
      <PanelNotice Icon={Lock} title="Teams are locked">
        You aren&apos;t in a team, and teams are locked now that registrations have closed.
      </PanelNotice>
    );
  }

  if (!team) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="surface rounded-[28px] p-6 sm:p-8">
          <span className="bg-orange-soft text-orange grid size-10 place-items-center rounded-xl">
            <UserPlus className="size-4" />
          </span>
          <h3 className="text-paper mt-4 text-xl font-semibold tracking-[-0.03em]">Start a team</h3>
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
        <div className="surface rounded-[28px] p-6 sm:p-8">
          <span className="bg-ink-3 text-paper grid size-10 place-items-center rounded-xl">
            <Users className="size-4" />
          </span>
          <h3 className="text-paper mt-4 text-xl font-semibold tracking-[-0.03em]">Join a team</h3>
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
  const picksTrack = team.leaderId === userId && !tracksLocked;
  const full = team.members.length >= teamMax;
  const pendingInvites = team.invites.filter(
    (i) => !team.members.some((m) => m.email.toLowerCase() === i.email),
  );

  return (
    <div className="space-y-4">
      <div className="surface relative flex flex-wrap items-end justify-between gap-6 overflow-hidden rounded-[28px] p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="absolute -top-20 -right-16 size-48 rounded-full bg-[radial-gradient(closest-side,var(--glow-a),transparent)]"
        />
        <div className="relative min-w-0">
          <p className="eyebrow">Your team</p>
          <p className="text-paper mt-1 text-[1.75rem] leading-tight font-semibold tracking-[-0.035em] break-words sm:text-[2.1rem]">
            {team.name}
          </p>
          <p className="text-muted mt-1 text-sm">
            {team.members.length} / {teamMax} members
          </p>
        </div>
        <div className="relative">
          <p className="text-subtle mb-1.5 text-[12px]">Invite code</p>
          <CopyCode code={team.inviteCode} />
        </div>
      </div>

      {locked ? (
        <PanelNotice Icon={Lock} title="Your team is locked">
          Registrations have closed, so the team name and members can&apos;t change now.
        </PanelNotice>
      ) : null}

      {isLeader ? (
        <div className="surface rounded-[28px] p-6 sm:p-8">
          <p className="text-paper text-lg font-semibold tracking-tight">Team name</p>
          <p className="text-muted mt-1 text-sm">You can change it until registrations close.</p>
          <ActionForm
            action={renameTeamAction}
            hidden={hidden}
            className="mt-4 flex flex-col gap-2 sm:flex-row"
          >
            <input
              name="teamName"
              defaultValue={team.name}
              maxLength={40}
              aria-label="Team name"
              className={fieldClass}
            />
            <SubmitButton variant="ghost">Save name</SubmitButton>
          </ActionForm>
        </div>
      ) : null}

      {!tracksRevealed ? (
        <div className="surface rounded-[28px] p-6 sm:p-8">
          <p className="text-paper text-lg font-semibold tracking-tight">Problem statement</p>
          <p className="text-muted mt-1 text-sm">
            To be announced soon. Your team leader picks one once they&apos;re out.
          </p>
        </div>
      ) : tracks.length ? (
        <div className="surface rounded-[28px] p-6 sm:p-8">
          <p className="text-paper text-lg font-semibold tracking-tight">Track</p>
          <p className="text-muted mt-1 text-sm">
            {picksTrack
              ? "Pick the problem statement your team is building for. You can change it until submissions close."
              : tracksLocked
                ? "Tracks are locked now that submissions have closed."
                : "Your team leader picks the track."}
          </p>
          {picksTrack ? (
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

      <div className="surface rounded-[28px] p-6 sm:p-8">
        <p className="text-paper text-lg font-semibold tracking-tight">Members</p>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {team.members.map((m) => (
            <li key={m.id} className="bg-ink-3/50 flex items-center gap-3 rounded-[20px] p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] text-xs font-semibold text-white">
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
                  confirm={`Remove ${m.name} from the team? They will no longer be registered and have to sign up again to take part.`}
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
              className="border-line-strong flex items-center gap-3 rounded-[20px] border border-dashed p-4"
            >
              <Mail className="text-subtle size-5" />
              <span className="text-muted min-w-0 flex-1 truncate text-sm">{i.email}</span>
              <Badge>Invited</Badge>
            </li>
          ))}
        </ul>
      </div>

      {isLeader && !full ? (
        <div className="surface rounded-[28px] p-6 sm:p-8">
          <p className="text-paper text-lg font-semibold tracking-tight">Invite by email</p>
          <p className="text-muted mt-1 text-sm">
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
              ? "Leave this team? You will no longer be registered: to take part, sign up again and create or join a team before registrations close. Leadership passes to the next member, or the team is removed if you're alone."
              : "Leave this team? You will no longer be registered: to take part, sign up again and create or join a team before registrations close."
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
