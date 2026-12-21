import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  FileText,
  Github,
  Globe,
  KeyRound,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
  Twitter,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ComponentProps } from "react";

import { PhoneInput } from "@/components/forms/phone-input";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/console/ui";
import { ActionForm, FormStatus, SubmitButton } from "@/components/forms/action-form";
import { getPublicProfileSettings } from "@/lib/api/builders";
import { AvatarUpload } from "@/components/profile/avatar-upload";
import { ProfileNav } from "@/components/profile/profile-nav";
import { ResumeUpload } from "@/components/profile/resume-upload";
import { RoleFields } from "@/components/profile/role-fields";
import { SettingsSection } from "@/components/profile/settings-section";
import { SkillsInput } from "@/components/profile/skills-input";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { isApiError } from "@/lib/api/errors";
import { getProfile } from "@/lib/api/profile";
import { COUNTRIES, countryName } from "@/lib/countries";
import { profileChecklist } from "@/lib/profile";
import { orgPath } from "@/lib/routes";
import { cn, initials } from "@/lib/utils";
import { GENDERS, PARTICIPANT_ROLES } from "@/lib/validation/registration";

import {
  updatePublicProfileAction,
  updateAvatarAction,
  updateProfileAction,
  updateResumeAction,
  updateEmailPreferencesAction,
} from "./actions";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };
export const dynamic = "force-dynamic";

const SECTIONS = [
  { id: "personal", label: "Personal info" },
  { id: "work", label: "Education & work" },
  { id: "expertise", label: "Skills" },
  { id: "links", label: "Links" },
  { id: "public-profile", label: "Public profile" },
  { id: "resume", label: "Resume" },
  { id: "notifications", label: "Notifications" },
  { id: "organizations", label: "Organizations" },
  { id: "security", label: "Security" },
];

/** "B.Tech CSE · DTU · Class of 2027" or "Backend engineer at Acme". */
function headline(u: {
  role: string | null;
  organisation: string | null;
  degree: string | null;
  graduationYear: number | null;
  jobTitle: string | null;
}) {
  if (u.role === "student") {
    const parts = [u.degree ?? "Student", u.organisation];
    if (u.graduationYear) parts.push(`Class of ${u.graduationYear}`);
    return parts.filter(Boolean).join(" · ");
  }
  if (u.jobTitle && u.organisation) return `${u.jobTitle} at ${u.organisation}`;
  return (
    u.jobTitle ?? u.organisation ?? PARTICIPANT_ROLES.find((r) => r.value === u.role)?.label ?? null
  );
}

/** Text input with a leading icon, for the social links. */
function IconInput({ icon: Icon, ...props }: { icon: LucideIcon } & ComponentProps<"input">) {
  return (
    <div className="relative">
      <Icon
        className="text-subtle pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
        aria-hidden="true"
      />
      <Input {...props} className="pl-11" />
    </div>
  );
}

/** Ring showing how much of the profile is filled in. */
function CompletionRing({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-16 shrink-0">
      <svg viewBox="0 0 64 64" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-ink-3" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          className={cn(
            "transition-[stroke-dashoffset] duration-1000",
            value === 100 ? "stroke-success" : "stroke-orange",
          )}
        />
      </svg>
      <span className="text-paper absolute inset-0 grid place-items-center text-sm font-semibold tabular-nums">
        {value}%
      </span>
    </div>
  );
}

export default async function ProfilePage() {
  const profile = await getProfile().catch((error: unknown) => {
    if (isApiError(error) && error.status === 401) return null;
    throw error;
  });
  if (!profile) redirect(`/auth?redirect=${encodeURIComponent("/profile")}`);
  const { user, memberships, emailPreferences, emailEvents, resumeUrl } = profile;
  const publicProfile = await getPublicProfileSettings().catch(() => null);
  const checklist = profileChecklist(user);
  const done = checklist.filter((item) => item.done).length;
  const complete = Math.round((done / checklist.length) * 100);
  const missing = checklist.filter((item) => !item.done);
  const title = headline(user);

  const links = [
    { href: user.githubUrl, label: "GitHub", icon: Github },
    { href: user.linkedinUrl, label: "LinkedIn", icon: Linkedin },
    { href: user.portfolioUrl, label: "Portfolio", icon: Globe },
    { href: user.twitterUrl, label: "X", icon: Twitter },
  ].filter((l): l is typeof l & { href: string } => Boolean(l.href));

  return (
    <section className="pt-28 pb-24 sm:pt-36">
      <Container className="max-w-6xl">
        {/* Profile header: cover, photo, who they are */}
        <div className="surface overflow-hidden rounded-[32px]">
          <div
            aria-hidden="true"
            className="relative h-28 overflow-hidden sm:h-36"
            style={{
              background:
                "radial-gradient(80% 140% at 0% 0%, color-mix(in oklab, var(--gr-orange) 55%, transparent), transparent 60%), radial-gradient(70% 140% at 100% 100%, color-mix(in oklab, var(--gr-teal) 45%, transparent), transparent 60%), var(--gr-ink-3)",
            }}
          >
            <div className="absolute inset-0 [background-image:radial-gradient(var(--gr-line-strong)_1px,transparent_1px)] [background-size:18px_18px] opacity-60" />
          </div>
          <div className="px-6 pb-7 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <AvatarUpload
                action={updateAvatarAction}
                name={user.name}
                image={user.image}
                className="-mt-12 sm:-mt-14"
              />
              <div className="flex flex-wrap gap-2">
                <ButtonLink href="/dashboard" variant="subtle" size="sm">
                  My programs <ArrowRight className="size-3.5" />
                </ButtonLink>
                <ButtonLink href="/hackathons" variant="primary" size="sm">
                  Explore hackathons
                </ButtonLink>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div className="min-w-0">
                <h1 className="text-paper flex flex-wrap items-center gap-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                  <span className="min-w-0 break-words">{user.name}</span>
                  {user.emailVerified ? (
                    <BadgeCheck
                      className="text-orange size-6 shrink-0"
                      aria-label="Verified email"
                    />
                  ) : null}
                </h1>
                {title ? (
                  <p className="text-paper/80 mt-1.5 text-[15px] sm:text-base">{title}</p>
                ) : (
                  <a
                    href="#work"
                    className="text-orange hover:text-orange-deep mt-1.5 inline-block text-[15px]"
                  >
                    + Add what you do
                  </a>
                )}
                <p className="text-muted mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                  {user.city || user.country ? (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="size-3.5" />{" "}
                      {[user.city, countryName(user.country)].filter(Boolean).join(", ")}
                    </span>
                  ) : null}
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Mail className="size-3.5 shrink-0" />
                    <span className="truncate">{user.email}</span>
                    {user.emailVerified ? null : <Badge tone="orange">Not verified</Badge>}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-3.5" /> Joined{" "}
                    {user.createdAt.toLocaleDateString("en-IN", {
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </p>
                {user.skills.length ? (
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Skills">
                    {user.skills.map((skill) => (
                      <li
                        key={skill}
                        className="border-line bg-ink text-paper/90 rounded-full border px-3 py-1 text-xs font-medium"
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              {links.length ? (
                <ul className="flex gap-2" aria-label="Links">
                  {links.map(({ href, label, icon: Icon }) => (
                    <li key={label}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        title={label}
                        className="border-line bg-ink text-muted hover:text-paper hover:border-line-strong grid size-10 place-items-center rounded-full border transition-colors"
                      >
                        <Icon className="size-4" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>

        <ProfileNav
          items={SECTIONS}
          orientation="horizontal"
          className="sticky top-20 z-20 mt-6 lg:hidden"
        />

        <div className="mt-6 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 [&_[id]]:scroll-mt-32">
          {/* Sidebar: completeness + section nav */}
          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="surface rounded-[24px] p-5">
              <div className="flex items-center gap-4">
                <CompletionRing value={complete} />
                <div>
                  <p className="text-paper text-sm font-semibold">
                    {complete === 100 ? "Profile complete" : "Complete your profile"}
                  </p>
                  <p className="text-subtle mt-0.5 text-xs leading-relaxed">
                    {complete === 100
                      ? "Registrations fill themselves in."
                      : `${done} of ${checklist.length} done. Registrations prefill from this.`}
                  </p>
                </div>
              </div>
              {missing.length ? (
                <ul className="border-line mt-4 space-y-0.5 border-t pt-3">
                  {missing.slice(0, 4).map((item) => (
                    <li key={item.anchor}>
                      <a
                        href={`#${item.anchor}`}
                        className="group text-muted hover:bg-ink-3/60 hover:text-paper -mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] transition-colors"
                      >
                        <span className="border-line-strong size-3.5 shrink-0 rounded-full border border-dashed" />
                        <span className="flex-1 first-letter:uppercase">Add {item.label}</span>
                        <ArrowRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                      </a>
                    </li>
                  ))}
                  {missing.length > 4 ? (
                    <li className="text-subtle px-0 pt-1 text-xs">+{missing.length - 4} more</li>
                  ) : null}
                </ul>
              ) : (
                <p className="text-success border-line mt-4 flex items-center gap-2 border-t pt-3 text-[13px]">
                  <Check className="size-4" /> Organizers see your full profile
                </p>
              )}
            </div>
            <ProfileNav items={SECTIONS} className="hidden lg:flex" />
          </aside>

          <div className="min-w-0 space-y-6">
            {/* One form across the four profile cards, saved from the floating bar. */}
            <ActionForm action={updateProfileAction} manualStatus className="space-y-6">
              <SettingsSection
                id="personal"
                icon={UserRound}
                title="Personal info"
                description="Prefills program registrations. Organizers you register with see it."
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="name" required>
                    <Input id="name" name="name" defaultValue={user.name} autoComplete="name" />
                  </Field>
                  <Field label="Gender" htmlFor="gender" hint="Optional">
                    <Select id="gender" name="gender" defaultValue={user.gender ?? ""}>
                      <option value="">Not specified</option>
                      {GENDERS.map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field
                    label="Phone"
                    htmlFor="phone"
                    hint="Shared with organizers you register with"
                  >
                    <PhoneInput
                      id="phone"
                      defaultValue={user.phone}
                      defaultCountry={user.country}
                    />
                  </Field>
                  <Field label="Country" htmlFor="country" hint="Where you're based">
                    <Select
                      id="country"
                      name="country"
                      searchable
                      defaultValue={user.country ?? ""}
                    >
                      <option value="">Select country</option>
                      {COUNTRIES.map(([code, name]) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="City" htmlFor="city">
                    <Input
                      id="city"
                      name="city"
                      placeholder="New Delhi"
                      autoComplete="address-level2"
                      defaultValue={user.city ?? ""}
                    />
                  </Field>
                  <Field
                    label="Email"
                    htmlFor="email"
                    hint="Your sign-in email can't be changed here."
                    className="sm:col-span-2"
                  >
                    <Input id="email" value={user.email} disabled readOnly />
                  </Field>
                </div>
              </SettingsSection>

              <SettingsSection
                id="work"
                icon={Briefcase}
                title="Education & work"
                description="Some programs are open only to students or professionals."
              >
                <RoleFields
                  role={user.role}
                  organisation={user.organisation}
                  degree={user.degree}
                  graduationYear={user.graduationYear}
                  jobTitle={user.jobTitle}
                  experienceYears={user.experienceYears}
                />
              </SettingsSection>

              <SettingsSection
                id="expertise"
                icon={Sparkles}
                title="Skills"
                description="What you're good at, so teams and organizers can find you."
              >
                <SkillsInput defaultValue={user.skills} />
              </SettingsSection>

              <SettingsSection
                id="links"
                icon={Link2}
                title="Links"
                description="Where organizers can see your work."
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="GitHub" htmlFor="githubUrl">
                    <IconInput
                      icon={Github}
                      id="githubUrl"
                      name="githubUrl"
                      type="url"
                      placeholder="https://github.com/you"
                      defaultValue={user.githubUrl ?? ""}
                    />
                  </Field>
                  <Field label="LinkedIn" htmlFor="linkedinUrl">
                    <IconInput
                      icon={Linkedin}
                      id="linkedinUrl"
                      name="linkedinUrl"
                      type="url"
                      placeholder="https://linkedin.com/in/you"
                      defaultValue={user.linkedinUrl ?? ""}
                    />
                  </Field>
                  <Field label="Portfolio" htmlFor="portfolioUrl">
                    <IconInput
                      icon={Globe}
                      id="portfolioUrl"
                      name="portfolioUrl"
                      type="url"
                      placeholder="https://you.dev"
                      defaultValue={user.portfolioUrl ?? ""}
                    />
                  </Field>
                  <Field label="X (Twitter)" htmlFor="twitterUrl">
                    <IconInput
                      icon={Twitter}
                      id="twitterUrl"
                      name="twitterUrl"
                      type="url"
                      placeholder="https://x.com/you"
                      defaultValue={user.twitterUrl ?? ""}
                    />
                  </Field>
                </div>
              </SettingsSection>

              <div className="glass sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-full py-2 pr-2 pl-5">
                <div className="min-w-0 flex-1 text-[13px]">
                  <FormStatus
                    fallback={
                      <span className="text-muted hidden sm:inline">
                        Personal info, work, skills and links save together.
                      </span>
                    }
                  />
                </div>
                <SubmitButton variant="accent">Save changes</SubmitButton>
              </div>
            </ActionForm>

            {publicProfile ? (
              <SettingsSection
                id="public-profile"
                icon={Globe}
                title="Public profile"
                description="Your proof of work: events, projects, wins, badges and certificates, built automatically. Never shows your email or phone."
              >
                <ActionForm action={updatePublicProfileAction} className="space-y-4">
                  <Field
                    label="Username"
                    htmlFor="handle"
                    required
                    hint="3–30 lower-case letters, numbers or hyphens. Changing it changes your profile link."
                  >
                    <Input
                      id="handle"
                      name="handle"
                      required
                      minLength={3}
                      maxLength={30}
                      pattern="[a-z0-9][a-z0-9-]{1,28}[a-z0-9]"
                      defaultValue={publicProfile.handle}
                    />
                  </Field>
                  <Field label="Bio" htmlFor="bio" hint="Optional, up to 280 characters.">
                    <Textarea
                      id="bio"
                      name="bio"
                      rows={3}
                      maxLength={280}
                      defaultValue={publicProfile.bio}
                      placeholder="What you build and what you're curious about"
                    />
                  </Field>
                  <Checkbox
                    name="public"
                    defaultChecked={publicProfile.public}
                    label="Show my public profile"
                    hint="Turn off to hide it. Organizers of your events still see your registration."
                  />
                  <Checkbox
                    name="whatsappOptIn"
                    defaultChecked={publicProfile.whatsappOptIn}
                    label="Send me event reminders on WhatsApp"
                    hint="Optional. Coming soon: we'll use the phone number above. Turn off any time."
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {publicProfile.public ? (
                      <Link
                        href={`/@${publicProfile.handle}`}
                        className="text-orange inline-flex items-center gap-1 text-sm font-medium hover:underline"
                      >
                        View my profile <ArrowUpRight className="size-3.5" />
                      </Link>
                    ) : (
                      <span className="text-subtle text-sm">Your profile is hidden.</span>
                    )}
                    <SubmitButton variant="accent">Save public profile</SubmitButton>
                  </div>
                </ActionForm>
              </SettingsSection>
            ) : null}

            <SettingsSection
              id="resume"
              icon={FileText}
              title="Resume"
              description="Private. Only you and organizers of programs you join can open it."
            >
              <ResumeUpload action={updateResumeAction} viewUrl={resumeUrl} />
            </SettingsSection>

            <SettingsSection
              id="notifications"
              icon={Bell}
              title="Notifications"
              description="Optional updates are your choice. Registration decisions, certificates and other essential messages always reach you."
            >
              {!emailPreferences.configured ? (
                <p role="status" className="bg-ink-3 text-muted mb-5 rounded-xl px-4 py-3 text-sm">
                  Optional email settings aren&apos;t set up on this deployment yet. You
                  haven&apos;t been opted in to anything.
                </p>
              ) : null}
              <ActionForm action={updateEmailPreferencesAction}>
                <fieldset disabled={!emailPreferences.configured} className="disabled:opacity-60">
                  <div className="border-line divide-line divide-y rounded-2xl border">
                    <div className="p-4">
                      <Checkbox
                        name="marketingConsent"
                        defaultChecked={emailPreferences.marketingEnabled}
                        label="New Geek Room programs and announcements"
                        hint="Off unless you turn it on. Unsubscribe any time."
                      />
                    </div>
                    {emailEvents.map((event) => (
                      <div key={event.id} className="p-4">
                        <input type="hidden" name="eventId" value={event.id} />
                        <Checkbox
                          name={`eventEmail:${event.id}`}
                          defaultChecked={emailPreferences.preferences.some(
                            (p) => p.scope === `event:${event.id}` && p.enabled,
                          )}
                          label={`Reminders and updates: ${event.title}`}
                          hint="Only this event's optional updates. Turning it off doesn't cancel your registration."
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex justify-end">
                    <SubmitButton variant="subtle">Save preferences</SubmitButton>
                  </div>
                </fieldset>
              </ActionForm>
            </SettingsSection>

            <SettingsSection
              id="organizations"
              icon={Building2}
              title="Organizations"
              description="Teams you host hackathons with."
              aside={memberships.length ? <Badge>{memberships.length}</Badge> : null}
            >
              {memberships.length ? (
                <ul className="-my-2">
                  {memberships.map((m) => (
                    <li key={m.id}>
                      <Link
                        href={orgPath(m.id)}
                        className="group hover:bg-ink-3/50 -mx-3 flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors"
                      >
                        <span className="bg-ink-3 text-paper grid size-10 shrink-0 place-items-center rounded-xl text-sm font-semibold">
                          {initials(m.name)}
                        </span>
                        <span className="text-paper flex-1 truncate text-[15px] font-medium">
                          {m.name}
                        </span>
                        <Badge className="capitalize">{m.role}</Badge>
                        <ArrowUpRight className="text-subtle group-hover:text-paper size-4 transition-colors" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-muted text-sm">You&apos;re not part of an organization yet.</p>
                  <ButtonLink href="/host" variant="subtle" size="sm">
                    Host a hackathon <ArrowRight className="size-3.5" />
                  </ButtonLink>
                </div>
              )}
            </SettingsSection>

            <SettingsSection
              id="security"
              icon={KeyRound}
              title="Security"
              description="Change the password you sign in with."
            >
              <ChangePasswordForm />
            </SettingsSection>
          </div>
        </div>
      </Container>
    </section>
  );
}
