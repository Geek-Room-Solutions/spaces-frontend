import { FileText, Github, Globe, Linkedin, Twitter } from "lucide-react";
import type { ReactNode } from "react";

import { ROUND_RESULT_LABEL, ROUND_RESULT_TONE } from "@/components/console/round-filter";
import { Badge } from "@/components/ui/badge";
import type { ParticipantRow } from "@/lib/api/console/participants";
import type { RegistrationQuestionRow } from "@/lib/api/console/types";
import { countryName } from "@/lib/countries";
import { formatStamp } from "@/lib/dates";
import { isIncomplete } from "@/lib/console/participants";
import { splitChoices } from "@/lib/registration-logic";
import { GENDERS, PARTICIPANT_ROLES } from "@/lib/validation/registration";

const ROLE_LABEL: Record<string, string> = Object.fromEntries(
  PARTICIPANT_ROLES.map((r) => [r.value, r.label]),
);
const GENDER_LABEL: Record<string, string> = Object.fromEntries(
  GENDERS.map((g) => [g.value, g.label]),
);
const REVIEW = {
  approved: { label: "Selected", tone: "success" },
  pending: { label: "Pending", tone: "teal" },
  waitlisted: { label: "Waitlisted", tone: "teal" },
  rejected: { label: "Rejected", tone: "neutral" },
  incomplete: { label: "Incomplete", tone: "neutral" },
} as const;

const SAFE_URL = /^https?:\/\/[^\s<>"']+$/i;
/** Photos: web URLs, or /uploads/ paths when development stores uploads on disk. */
const SAFE_IMAGE = /^(https?:\/\/|\/uploads\/)[^\s<>"']+$/i;

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** The person's photo, or their initials. */
export function Avatar({
  name,
  image,
  size = 8,
}: {
  name: string;
  image?: string | null;
  size?: 8 | 14;
}) {
  const box = size === 14 ? "size-14 text-base" : "size-8 text-[11px]";
  if (image && SAFE_IMAGE.test(image))
    return (
      // Profile photos come from sign-in providers and uploads on several hosts.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        className={`${box} shrink-0 rounded-full object-cover`}
      />
    );
  return (
    <span
      aria-hidden="true"
      className={`bg-ink-3 text-muted grid ${box} shrink-0 place-items-center rounded-full font-mono`}
    >
      {initials(name)}
    </span>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-line border-t pt-4">
      <h3 className="text-subtle mb-3 text-[11px] font-semibold tracking-wider uppercase">
        {title}
      </h3>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Item({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-subtle text-xs">{label}</dt>
      <dd className={empty ? "text-subtle" : "text-paper break-words whitespace-pre-line"}>
        {empty ? "Not provided" : children}
      </dd>
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return SAFE_URL.test(href) ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="text-orange underline-offset-4 hover:underline"
    >
      {children}
    </a>
  ) : (
    <>{href}</>
  );
}

/**
 * Everything a participant gave us: their profile, their registration and every answer to
 * this event's registration form (unanswered questions are listed too).
 */
const IMPORT_KEY = "_import";
const IMPORT_LABELS: [string, string][] = [
  ["participation", "Solo or team"],
  ["teamName", "Team name"],
  ["teamLead", "Team lead"],
  ["teamLeadEmail", "Team lead's email"],
];

/** The labelled details an imported registration carried, in a fixed order. */
function importedDetails(value: unknown): [string, string][] {
  if (!value || typeof value !== "object") return [];
  const v = value as Record<string, unknown>;
  return IMPORT_LABELS.flatMap(([key, label]) =>
    typeof v[key] === "string" && v[key] ? [[label, v[key] as string] as [string, string]] : [],
  );
}

export function ParticipantProfile({
  r,
  questions,
  hackathonId,
}: {
  r: ParticipantRow;
  questions: RegistrationQuestionRow[];
  hackathonId: string;
}) {
  const review = REVIEW[isIncomplete(r) ? "incomplete" : r.review];
  const links = [
    r.githubUrl ? { href: r.githubUrl, label: "GitHub", Icon: Github } : null,
    r.linkedinUrl ? { href: r.linkedinUrl, label: "LinkedIn", Icon: Linkedin } : null,
    r.twitterUrl ? { href: r.twitterUrl, label: "X / Twitter", Icon: Twitter } : null,
    r.portfolioUrl ? { href: r.portfolioUrl, label: "Portfolio", Icon: Globe } : null,
  ].filter((l) => l !== null);
  // Answers to questions that were removed after they registered still belong to them.
  const known = new Set(questions.map((q) => q.id));
  // Answers are text; `_import` holds what another platform's list said (Luma team details).
  const answers = r.answers;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const orphans = Object.entries(answers).filter(
    ([id, v]) => id !== IMPORT_KEY && !known.has(id) && text(v),
  ) as [string, string][];
  const imported = importedDetails(answers[IMPORT_KEY]);

  return (
    <div className="space-y-5">
      <header className="flex items-start gap-4 pr-8">
        <Avatar name={r.name} image={r.image} size={14} />
        <div className="min-w-0 space-y-1">
          <h2 className="text-paper text-lg font-semibold tracking-tight">{r.name}</h2>
          <p className="text-muted text-sm break-all">
            <a href={`mailto:${r.email}`} className="hover:text-paper">
              {r.email}
            </a>
            {r.phone ? (
              <>
                {" · "}
                <a href={`tel:${r.phone}`} className="hover:text-paper">
                  {r.phone}
                </a>
              </>
            ) : null}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {r.status === "withdrawn" ? (
              <Badge>Withdrawn</Badge>
            ) : (
              <Badge tone={review.tone}>{review.label}</Badge>
            )}
            {r.teamName ? <Badge>Team {r.teamName}</Badge> : null}
            {r.round ? (
              <Badge tone={r.roundStatus ? ROUND_RESULT_TONE[r.roundStatus] : "neutral"}>
                {r.round.title}
                {r.roundStatus ? ` · ${ROUND_RESULT_LABEL[r.roundStatus]}` : " · Not submitted"}
              </Badge>
            ) : null}
            {r.checkedInAt ? <Badge tone="success">Checked in</Badge> : null}
          </div>
        </div>
      </header>

      {links.length || r.hasResume ? (
        <div className="flex flex-wrap gap-2">
          {links.map(({ href, label, Icon }) =>
            SAFE_URL.test(href) ? (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="border-line text-muted hover:text-paper inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs"
              >
                <Icon className="size-3.5" /> {label}
              </a>
            ) : null,
          )}
          {r.hasResume ? (
            <a
              href={`/api/resumes/${r.userId}?event=${hackathonId}`}
              target="_blank"
              rel="noopener"
              className="border-line text-muted hover:text-paper inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs"
            >
              <FileText className="size-3.5" /> Resume
            </a>
          ) : null}
        </div>
      ) : null}

      <Section title="Profile">
        <Item label="Describes themselves as">{ROLE_LABEL[r.role] ?? r.role}</Item>
        <Item label="Gender">{r.gender ? (GENDER_LABEL[r.gender] ?? r.gender) : null}</Item>
        <Item label="College / company">{r.organisation}</Item>
        <Item label="Designation">{r.jobTitle}</Item>
        <Item label="Experience">
          {r.experienceYears == null
            ? null
            : `${r.experienceYears} ${r.experienceYears === 1 ? "year" : "years"}`}
        </Item>
        <Item label="Degree">{r.degree}</Item>
        <Item label="Graduation year">{r.graduationYear}</Item>
        <Item label="City">{r.city}</Item>
        <Item label="Country">{countryName(r.country) ?? r.country}</Item>
        <Item label="Skills" wide>
          {r.skills.length ? (
            <span className="flex flex-wrap gap-1.5">
              {r.skills.map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </span>
          ) : null}
        </Item>
      </Section>

      <Section title="Registration">
        <Item label="Registered">{formatStamp(r.createdAt.toISOString())}</Item>
        <Item label="Team">{r.teamName ?? "Solo"}</Item>
        <Item label="Heard about it from">{r.referral}</Item>
        <Item label="Checked in">
          {r.checkedInAt ? formatStamp(r.checkedInAt.toISOString()) : "Not yet"}
        </Item>
        <Item label="What they want to build" wide>
          {r.motivation}
        </Item>
      </Section>

      {imported.length ? (
        <Section title="Imported registration">
          {imported.map(([label, value]) => (
            <Item key={label} label={label}>
              {value}
            </Item>
          ))}
        </Section>
      ) : null}

      <Section title="Registration form">
        {questions.length || orphans.length ? (
          <>
            {questions.map((q) => {
              const answer = text(answers[q.id]);
              return (
                <Item key={q.id} label={q.label} wide>
                  {answer ? (
                    q.type === "url" ? (
                      <ExternalLink href={answer}>{answer}</ExternalLink>
                    ) : q.type === "multiselect" ? (
                      splitChoices(answer).join(", ")
                    ) : (
                      answer
                    )
                  ) : null}
                </Item>
              );
            })}
            {orphans.map(([id, answer]) => (
              <Item key={id} label="Removed question" wide>
                {answer}
              </Item>
            ))}
          </>
        ) : (
          <p className="text-subtle text-sm sm:col-span-2">
            This event&apos;s form has no extra questions.
          </p>
        )}
      </Section>
    </div>
  );
}
