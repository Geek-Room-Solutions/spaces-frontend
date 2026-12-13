import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarRange,
  Eye,
  Lock,
  PencilLine,
  Plus,
  Radio,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { BannerImage } from "@/components/ui/banner-image";
import Link from "next/link";

import { respondInviteAction } from "@/app/(console)/organizer/actions";
import { VerifyEmailNotice } from "@/components/auth/verify-email-notice";
import { OrgAvatar } from "@/components/console/org-sidebar";
import { ConsoleTopbar } from "@/components/console/topbar";
import { Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { requireSession } from "@/lib/auth";
import { consolePath, orgPath } from "@/lib/routes";
import { formatNumber } from "@/lib/utils";
import type { OrganizerHome as HomeData } from "@/lib/api/console/orgs";
import { consoleGet } from "@/lib/api/console/read";

export const metadata: Metadata = { title: "Organizations" };
export const dynamic = "force-dynamic";

const ROLE_LABEL = { owner: "Owner", admin: "Admin", member: "Member" } as const;

function Stat({ label, value, Icon }: { label: string; value: number; Icon: LucideIcon }) {
  return (
    <div className="border-line bg-ink/60 rounded-xl border p-4 backdrop-blur">
      <p className="text-subtle flex items-center gap-1.5 text-xs font-medium">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className="text-paper mt-2 text-2xl font-semibold tabular-nums">{formatNumber(value)}</p>
    </div>
  );
}

function SectionTitle({ title, count, hint }: { title: string; count?: number; hint?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-paper flex items-center gap-2 text-lg font-semibold">
        {title}
        {count !== undefined ? (
          <span className="text-subtle font-mono text-xs font-normal">{count}</span>
        ) : null}
      </h2>
      {hint ? <p className="text-subtle text-xs">{hint}</p> : null}
    </div>
  );
}

/** Organizer home: every organization the person runs, invitations and events shared with them. */
export default async function OrganizerHome() {
  const session = await requireSession("/organizer");
  // The API applies pending auto-accept invitations first, like the original page did.
  const {
    admin,
    invites: myInvites,
    paused,
    orgs,
    totals,
    shared,
  } = await consoleGet<HomeData>("/api/v1/orgs", { signIn: "/organizer" });
  const firstName = session.user.name.trim().split(/\s+/)[0] || "there";
  // Shared events grouped by their organization, shown with limited access.
  const sharedOrgs = Object.values(
    shared.reduce<
      Record<
        string,
        { org: HomeData["shared"][number]["organization"]; events: HomeData["shared"] }
      >
    >((acc, h) => {
      (acc[h.organization.id] ??= { org: h.organization, events: [] }).events.push(h);
      return acc;
    }, {}),
  );
  const nothingYet = !orgs.length && !shared.length && !myInvites.length;

  return (
    <>
      <ConsoleTopbar crumbs={<span className="text-paper">Organizations</span>} />
      <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Header: who you are here and what you can do next. */}
        <section className="border-line bg-ink-2 relative isolate overflow-hidden rounded-xl border p-6 sm:p-10">
          <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10 opacity-40" />
          <div
            aria-hidden="true"
            className="absolute -top-32 -right-24 -z-10 size-96 rounded-full bg-[radial-gradient(closest-side,rgb(255_90_31/0.22),transparent)]"
          />
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <p className="text-orange text-xs font-medium">Organizer console</p>
              <h1 className="text-paper mt-3 text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-[28px]">
                {orgs.length || shared.length ? "Welcome back" : "Welcome"}, {firstName}
              </h1>
              <p className="text-muted mt-3 text-sm leading-relaxed">
                Pick an organization to run its events, team and settings, or start a new one for
                your company, community or college.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <ButtonLink href="/organizer/new" variant="accent" size="sm">
                  <Plus className="size-3.5" /> New organization
                </ButtonLink>
                {admin ? (
                  <ButtonLink href="/admin" variant="ghost" size="sm">
                    <ShieldCheck className="size-3.5" /> Platform admin
                  </ButtonLink>
                ) : null}
              </div>
            </div>
            {orgs.length ? (
              <dl className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto lg:min-w-[440px]">
                <Stat label="Orgs" value={orgs.length} Icon={Building2} />
                <Stat label="Events" value={totals.events} Icon={CalendarRange} />
                <Stat label="Live" value={totals.live} Icon={Radio} />
                <Stat label="Registered" value={totals.registrations} Icon={Users} />
              </dl>
            ) : null}
          </div>
        </section>

        {session.user.emailVerified ? null : <VerifyEmailNotice email={session.user.email} />}

        {paused.length ? (
          <div className="border-line bg-ink-2 rounded-xl border p-5">
            <p className="text-paper text-sm font-medium">Access paused</p>
            <p className="text-muted mt-1 text-sm">
              Your access to {paused.map((o) => o.name).join(", ")}{" "}
              {paused.length === 1 ? "is" : "are"} paused by {paused.length === 1 ? "its" : "their"}{" "}
              admins. Ask them to resume it.
            </p>
          </div>
        ) : null}

        {myInvites.length ? (
          <Panel
            title={`Invitations · ${myInvites.length}`}
            description="Organizations that invited you to help run their events."
          >
            <ul className="divide-line divide-y">
              {myInvites.map((i) => (
                <li
                  key={i.id}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <OrgAvatar name={i.organizationName} logo={i.organizationLogo} />
                  {/* Wide enough for the name; the buttons wrap below on phones. */}
                  <span className="min-w-[11rem] flex-1">
                    <span className="text-paper block truncate text-sm font-medium">
                      {i.organizationName}
                    </span>
                    <span className="text-subtle block text-xs">
                      As {ROLE_LABEL[i.role].toLowerCase()}
                      {i.inviterName ? ` · invited by ${i.inviterName}` : ""}
                    </span>
                  </span>
                  <ActionForm action={respondInviteAction} hidden={{ inviteId: i.id }} inlineStatus>
                    <SubmitButton name="answer" value="accept" variant="accent" size="sm">
                      Accept
                    </SubmitButton>
                    <SubmitButton name="answer" value="decline" variant="ghost" size="sm">
                      Decline
                    </SubmitButton>
                  </ActionForm>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        {nothingYet ? (
          <section className="border-line-strong rounded-xl border border-dashed px-6 py-16 text-center">
            <span className="bg-orange-soft text-orange mx-auto grid size-14 place-items-center rounded-xl">
              <Building2 className="size-6" />
            </span>
            <h2 className="text-paper mt-5 text-xl font-semibold">You&apos;re not hosting yet</h2>
            <p className="text-muted mx-auto mt-2 max-w-md text-sm">
              Create an organization for your company, community or college. Then set up your first
              hackathon and invite your team.
            </p>
            <ButtonLink href="/organizer/new" variant="accent" className="mt-6">
              <Plus className="size-4" /> Create an organization
            </ButtonLink>
          </section>
        ) : null}

        {orgs.length ? (
          <section className="space-y-4">
            <SectionTitle
              title="Your organizations"
              count={orgs.length}
              hint="Members see every event in their organization."
            />
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {orgs.map((o) => (
                <li key={o.id}>
                  <Link
                    href={orgPath(o.id)}
                    className="group border-line bg-ink-2 hover:border-orange/50 flex h-full flex-col rounded-xl border p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5"
                  >
                    <span className="flex items-start gap-3.5">
                      <OrgAvatar name={o.name} logo={o.logo} />
                      <span className="min-w-0 flex-1">
                        <span className="text-paper group-hover:text-orange block truncate font-semibold transition-colors">
                          {o.name}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          <Badge tone={o.role === "member" ? "neutral" : "orange"}>
                            {ROLE_LABEL[o.role as keyof typeof ROLE_LABEL]}
                          </Badge>
                          {o.live ? (
                            <Badge tone="success">
                              <span className="bg-success size-1.5 animate-pulse rounded-full" />
                              {o.live} live
                            </Badge>
                          ) : null}
                          {o.inReview ? <Badge tone="teal">{o.inReview} in review</Badge> : null}
                        </span>
                      </span>
                    </span>
                    <span className="text-muted mt-4 line-clamp-2 min-h-[2.5rem] text-sm">
                      {o.description || "No description yet."}
                    </span>
                    <span className="border-line mt-5 grid grid-cols-3 gap-2 border-t pt-4">
                      {(
                        [
                          ["Events", o.events],
                          ["Drafts", o.drafts],
                          ["Registered", o.registrations],
                        ] as const
                      ).map(([label, value]) => (
                        <span key={label}>
                          <span className="text-paper block text-lg font-semibold tabular-nums">
                            {formatNumber(value)}
                          </span>
                          <span className="text-subtle block text-xs font-medium">{label}</span>
                        </span>
                      ))}
                    </span>
                    <span className="text-subtle group-hover:text-orange mt-5 inline-flex items-center gap-1.5 text-xs font-medium transition-colors">
                      Open console
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/organizer/new"
                  className="group border-line-strong hover:border-orange/60 text-muted hover:text-paper flex h-full min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-5 text-center transition-colors"
                >
                  <span className="bg-ink-3 group-hover:bg-orange-soft group-hover:text-orange grid size-11 place-items-center rounded-xl transition-colors">
                    <Plus className="size-5" />
                  </span>
                  <span className="text-sm font-medium">New organization</span>
                  <span className="text-subtle max-w-[220px] text-xs">
                    A separate team and set of events, e.g. for another club or company.
                  </span>
                </Link>
              </li>
            </ul>
          </section>
        ) : null}

        {sharedOrgs.length ? (
          <section className="space-y-4">
            <SectionTitle
              title="Shared with you"
              count={sharedOrgs.length}
              hint="Organizations that gave you access to some of their events. You see only those events."
            />
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {sharedOrgs.map(({ org, events }) => (
                <li
                  key={org.id}
                  className="border-line bg-ink-2 flex h-full flex-col rounded-xl border p-5"
                >
                  <Link href={orgPath(org.id)} className="group flex items-start gap-3.5">
                    <OrgAvatar name={org.name} logo={org.logo} />
                    <span className="min-w-0 flex-1">
                      <span className="text-paper group-hover:text-orange block truncate font-semibold transition-colors">
                        {org.name}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone="orange">
                          <Lock className="size-3" /> Limited access
                        </Badge>
                        <Badge tone="neutral">
                          {events.length} {events.length === 1 ? "event" : "events"}
                        </Badge>
                      </span>
                    </span>
                    <ArrowRight className="text-subtle group-hover:text-orange size-4 shrink-0 transition-[color,transform] group-hover:translate-x-0.5" />
                  </Link>
                  <ul className="border-line mt-4 space-y-2 border-t pt-4">
                    {events.map((h) => (
                      <li key={h.id}>
                        <Link
                          href={consolePath(org.id, h.id)}
                          className="group bg-ink-3/40 hover:bg-ink-3 flex items-center gap-3 rounded-lg p-2 transition-colors"
                        >
                          <span className="bg-ink-3 relative block aspect-[16/9] w-16 shrink-0 overflow-hidden rounded-md">
                            <BannerImage src={h.banner} sizes="64px" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="text-paper group-hover:text-orange block truncate text-sm font-medium">
                              {h.title}
                            </span>
                            <span className="text-subtle mt-0.5 flex items-center gap-1 text-xs">
                              {h.accessLevel === "full" ? (
                                <>
                                  <PencilLine className="size-3" /> Full access
                                </>
                              ) : (
                                <>
                                  <Eye className="size-3" /> View only
                                </>
                              )}
                            </span>
                          </span>
                          <ArrowUpRight className="text-subtle group-hover:text-orange size-4 shrink-0" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
