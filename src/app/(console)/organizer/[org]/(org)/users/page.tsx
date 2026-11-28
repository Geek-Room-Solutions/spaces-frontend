import { Pause, Play, ShieldCheck, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  inviteMemberAction,
  resendInviteAction,
  revokeInviteAction,
  setMemberPausedAction,
  removeMemberAction,
  setMemberAccessAction,
} from "@/app/(console)/organizer/actions";
import { PermissionChips } from "@/components/console/permission-fields";
import { ConsoleHeader, Input, Panel, Table, Th } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import type { OrgUsers } from "@/lib/api/console/orgs";
import { consoleGet, orgApiPath } from "@/lib/api/console/read";
import { consolePath, orgPath } from "@/lib/routes";
import { initials } from "@/lib/utils";
import { atLeast, requireOrgAccess } from "@/server/access";

export const metadata: Metadata = { title: "Users" };

const INVITE_STATE = {
  pending: { label: "Pending", tone: "teal" },
  accepted: { label: "Accepted", tone: "success" },
  declined: { label: "Declined", tone: "neutral" },
  revoked: { label: "Revoked", tone: "neutral" },
} as const;

const joined = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function UsersPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: orgId } = await params;
  const { org, role } = await requireOrgAccess(orgId);
  const { members, invites, collaborators, selfId } = await consoleGet<OrgUsers>(
    orgApiPath(org.id, "/users"),
    { signIn: orgPath(org.id, "users") },
  );
  const canAdmin = atLeast(role, "admin");
  const hidden = { orgId: org.id };
  const now = Date.now();

  return (
    <div className="space-y-8">
      <ConsoleHeader
        title="Users"
        description={`Everyone on ${org.name}'s team has full admin access to its events. You can pause or remove anyone you've added.`}
      />

      <Panel title={`Members · ${members.length}`}>
        <div className="hidden grid-cols-[minmax(0,1fr)_6rem_8rem_minmax(0,16rem)] gap-4 px-4 pb-2 md:grid">
          {["Member", "Status", "Joined", ""].map((h) => (
            <span key={h} className="text-subtle text-xs font-medium">
              {h}
            </span>
          ))}
        </div>
        <ul className="border-line divide-line divide-y rounded-xl border">
          {members.map((m) => {
            const self = m.userId === selfId;
            // The owner is untouchable; nobody manages themselves from here.
            const manageable = canAdmin && !self && m.role !== "owner";
            return (
              <li
                key={m.userId}
                className="grid grid-cols-1 gap-3 px-4 py-3.5 md:grid-cols-[minmax(0,1fr)_6rem_8rem_minmax(0,16rem)] md:items-center md:gap-4"
              >
                <span className="flex min-w-0 items-center gap-3">
                  {m.image ? (
                    <Image
                      src={m.image}
                      alt=""
                      width={36}
                      height={36}
                      className="size-9 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="bg-orange text-ink grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold">
                      {initials(m.name)}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="text-paper block truncate text-sm font-medium">
                      {m.name} {self ? <span className="text-subtle">(you)</span> : null}
                    </span>
                    <span className="text-subtle block truncate text-xs">{m.email}</span>
                  </span>
                </span>
                <span>
                  {m.pausedAt ? (
                    <Badge tone="teal">Paused</Badge>
                  ) : (
                    <Badge tone="success">Active</Badge>
                  )}
                </span>
                <span className="text-muted text-xs">
                  {joined(m.joinedAt)}
                  {m.addedByName ? (
                    <span className="text-subtle block truncate">by {m.addedByName}</span>
                  ) : null}
                </span>
                <span className="flex flex-wrap items-center gap-2 md:justify-end">
                  {manageable ? (
                    <>
                      {m.role === "member" ? (
                        <ActionForm
                          action={setMemberAccessAction}
                          hidden={{ ...hidden, userId: m.userId, role: "admin" }}
                          inlineStatus
                        >
                          {ALL_PERMISSIONS.map((p) => (
                            <input key={p} type="hidden" name="permissions" value={p} />
                          ))}
                          <SubmitButton variant="ghost" size="sm">
                            <ShieldCheck className="size-3.5" /> Give full access
                          </SubmitButton>
                        </ActionForm>
                      ) : null}
                      <ActionForm
                        action={setMemberPausedAction}
                        hidden={{ ...hidden, userId: m.userId, paused: m.pausedAt ? "0" : "1" }}
                        confirm={
                          m.pausedAt
                            ? undefined
                            : `Pause ${m.name}? They can't open ${org.name} or its events until you resume them.`
                        }
                        inlineStatus
                      >
                        <SubmitButton variant="ghost" size="sm">
                          {m.pausedAt ? (
                            <>
                              <Play className="size-3.5" /> Resume
                            </>
                          ) : (
                            <>
                              <Pause className="size-3.5" /> Pause
                            </>
                          )}
                        </SubmitButton>
                      </ActionForm>
                      <ActionForm
                        action={removeMemberAction}
                        hidden={{ ...hidden, userId: m.userId }}
                        confirm={`Remove ${m.name} from ${org.name}? To bring them back you'll need to invite them again.`}
                        inlineStatus
                      >
                        <SubmitButton variant="subtle" size="sm" className="text-red-300">
                          <Trash2 className="size-3.5" /> Remove
                        </SubmitButton>
                      </ActionForm>
                    </>
                  ) : (
                    <span className="text-subtle text-xs">—</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {canAdmin ? (
          <Panel
            title="Invite a member"
            description="They get full admin access once they accept, signed in with this address. Links expire after 7 days."
          >
            <ActionForm
              action={inviteMemberAction}
              hidden={hidden}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <Input
                name="email"
                type="email"
                required
                placeholder="teammate@company.com"
                aria-label="Email"
                className="flex-1"
              />
              <SubmitButton variant="accent">Send invite</SubmitButton>
            </ActionForm>
          </Panel>
        ) : null}

        <Panel
          title={`Invitations · ${invites.length}`}
          description="Everyone you've invited and what happened. Revoking stops the link at once; resending emails a fresh link valid for 7 days."
        >
          {invites.length ? (
            <ul className="divide-line divide-y">
              {invites.map((i) => {
                const expired =
                  i.status === "pending" && !i.autoAccept && i.expiresAt.getTime() <= now;
                const state =
                  i.autoAccept && i.status === "pending"
                    ? { label: "Applies on sign-up", tone: "teal" as const }
                    : expired
                      ? { label: "Expired", tone: "orange" as const }
                      : INVITE_STATE[i.status];
                const canTouch = canAdmin;
                return (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="text-paper block truncate text-sm">{i.email}</span>
                      <span className="text-subtle block text-xs">
                        {i.invitedByName ? `Invited by ${i.invitedByName} · ` : ""}
                        {joined(i.lastSentAt ?? i.createdAt)}
                        {i.respondedAt && i.status !== "pending"
                          ? ` · ${INVITE_STATE[i.status].label.toLowerCase()} ${joined(i.respondedAt)}`
                          : i.status === "pending" && !i.autoAccept && !expired
                            ? ` · link valid until ${joined(i.expiresAt)}`
                            : ""}
                      </span>
                    </span>
                    <Badge tone={state.tone}>{state.label}</Badge>
                    {canTouch && i.status !== "accepted" && !i.autoAccept ? (
                      <ActionForm
                        action={resendInviteAction}
                        hidden={{ ...hidden, inviteId: i.id }}
                        inlineStatus
                      >
                        <SubmitButton variant="link" className="text-xs">
                          {i.status === "pending" && !expired ? "Resend" : "Invite again"}
                        </SubmitButton>
                      </ActionForm>
                    ) : null}
                    {canTouch && i.status === "pending" ? (
                      <ActionForm
                        action={revokeInviteAction}
                        hidden={{ ...hidden, inviteId: i.id }}
                        confirm={`Revoke the invitation for ${i.email}? Their link stops working.`}
                        inlineStatus
                      >
                        <SubmitButton variant="link" className="text-xs text-red-300">
                          Revoke
                        </SubmitButton>
                      </ActionForm>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-subtle text-sm">No invitations yet.</p>
          )}
        </Panel>
      </div>

      <Panel
        title={`Event-only access · ${collaborators.length}`}
        description="Outside people (agencies, college fest teams) who can open a single event. Manage them from that event's Publish & access page."
      >
        {collaborators.length ? (
          <Table className="-mx-1">
            <thead>
              <tr>
                <Th>Email</Th>
                <Th>Event</Th>
                <Th>Responsibilities</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {collaborators.map((c) => (
                <tr key={c.id}>
                  <td className="text-paper">{c.email}</td>
                  <td>
                    <Link
                      href={consolePath(org.id, c.hackathonId, "settings")}
                      className="text-orange hover:text-paper"
                    >
                      {c.hackathonTitle}
                    </Link>
                  </td>
                  <td>
                    <PermissionChips role="collaborator" permissions={c.permissions} />
                  </td>
                  <td>
                    <Badge tone={c.joined ? "success" : "teal"}>
                      {c.joined ? "Joined" : "Invited"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="text-subtle text-sm">Nobody outside the organization has access yet.</p>
        )}
      </Panel>
    </div>
  );
}
