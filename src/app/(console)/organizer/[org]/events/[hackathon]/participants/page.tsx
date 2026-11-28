import {
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  Github,
  Globe,
  Linkedin,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";

import { EmailComposer, type EmailTemplate } from "@/components/console/email-composer";
import { Pagination } from "@/components/console/filter-bar";
import { FilterMenu, SortSelect, type FilterSection } from "@/components/console/filter-menu";
import { RestrictedSection } from "@/components/console/restricted-section";
import { ROUND_RESULT_LABEL, ROUND_RESULT_TONE } from "@/components/console/round-filter";
import { RoundNav } from "@/components/console/round-nav";
import { SelectAllMatching } from "@/components/console/select-all-matching";
import { SelectAll } from "@/components/console/select-all";
import { StatusTabs } from "@/components/console/status-tabs";
import { ConsoleHeader, EmptyState, Table, Th } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { fieldClass } from "@/components/forms/question-field";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { formatShortRange, formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { GENDERS, PARTICIPANT_ROLES } from "@/lib/validation/registration";
import { can, requireHackathonAccess } from "@/server/access";
import {
  participantsBulkAction,
  previewParticipantsEmailAction,
} from "@/server/console/actions/participants";
import {
  activeFilterCount,
  listParticipants,
  PAGE_SIZE,
  parseParticipantFilters,
  reviewCounts,
  roundResultCounts,
  roundSummaries,
  SORTS,
  TEAM_STATES,
  viewFilters,
} from "@/server/console/participants";
import { getRegistrationQuestions } from "@/server/registrations";

const REVIEW_TONE = {
  approved: "success",
  pending: "teal",
  waitlisted: "teal",
  rejected: "neutral",
} as const;
const REVIEW_LABEL = {
  approved: "Selected",
  pending: "Pending",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
} as const;
const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Selected" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
];
const GENDER_OPTIONS = [
  ...GENDERS.map((g) => ({ value: g.value, label: g.label })),
  { value: "unspecified", label: "Not specified" },
];
const GENDER_LABEL = Object.fromEntries(GENDERS.map((g) => [g.value, g.label]));
const ROLE_LABEL = {
  student: "Student",
  professional: "Working professional",
  founder: "Founder",
  other: "Other",
};
/** Result tabs inside a round; "everyone" clears the result filter. */
const ROUND_TABS = [
  { value: "not_submitted", label: "Not submitted" },
  { value: "awaiting", label: "Under review" },
  { value: "shortlisted", label: "Selected" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "rejected", label: "Rejected" },
] as const;

/**
 * The email that goes with a decision tab (selected, waitlisted, rejected), ready to edit.
 * `stage` is the round being decided in (none for all participants), `next` where
 * selected people go.
 */
function decisionTemplates({
  event,
  link,
  stage,
  next,
  tab,
}: {
  event: string;
  link: string;
  stage?: string;
  next?: string;
  tab?: string;
}): EmailTemplate[] {
  const sign = `\n\nThe ${event} team`;
  const what = stage ? `taking part in ${stage}` : `registering for ${event}`;
  switch (tab) {
    case "approved":
    case "shortlisted":
      return [
        {
          key: "selected",
          label: "Send selection email",
          subject: next ? `You're through to ${next}` : "You've been selected",
          message: `Hi there,\n\nGreat news: you've been selected${next ? ` for ${next}` : ""} at ${event}.\n\nEverything you need is on your program dashboard: ${link}\n\nSee you there!${sign}`,
        },
      ];
    case "waitlisted":
      return [
        {
          key: "waitlisted",
          label: "Send waitlist email",
          subject: "You're on the waitlist",
          message: `Hi there,\n\nThank you for ${what}. You're on the waitlist${next ? ` for ${next}` : ""}, and we'll email you as soon as a spot opens up.\n\nYou can follow your status on your program dashboard: ${link}${sign}`,
        },
      ];
    case "rejected":
      return [
        {
          key: "rejected",
          label: "Send rejection email",
          subject: `An update on ${stage ? stage : "your registration"}`,
          message: `Hi there,\n\nThank you for ${what}. We weren't able to offer you a spot${next ? ` in ${next}` : ""} this time. We'd love to see you at the next one.${sign}`,
        },
      ];
    default:
      return [];
  }
}

type Row = Awaited<ReturnType<typeof listParticipants>>["rows"][number];
type Question = Awaited<ReturnType<typeof getRegistrationQuestions>>[number];

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** Everything else they told us, behind one disclosure so the table stays scannable. */
function ParticipantDetails({
  r,
  questions,
  hackathonId,
}: {
  r: Row;
  questions: Question[];
  hackathonId: string;
}) {
  const h = { id: hackathonId };
  return (
    <dl className="border-line bg-ink-2/60 text-muted mt-3 max-w-xl space-y-2.5 rounded-xl border p-3 text-xs">
      <div>
        <dt className="text-subtle">College / company</dt>
        <dd>{r.organisation}</dd>
      </div>
      {r.city ? (
        <div>
          <dt className="text-subtle">City</dt>
          <dd>{r.city}</dd>
        </div>
      ) : null}
      {r.phone ? (
        <div>
          <dt className="text-subtle">Phone</dt>
          <dd>
            <a href={`tel:${r.phone}`} className="hover:text-paper">
              {r.phone}
            </a>
          </dd>
        </div>
      ) : null}
      {r.graduationYear || r.jobTitle ? (
        <div>
          <dt className="text-subtle">{r.graduationYear ? "Graduates" : "Job title"}</dt>
          <dd>{r.graduationYear ?? r.jobTitle}</dd>
        </div>
      ) : null}
      {r.skills.length ? (
        <div>
          <dt className="text-subtle">Skills</dt>
          <dd>{r.skills.join(", ")}</dd>
        </div>
      ) : null}
      {r.githubUrl || r.linkedinUrl || r.portfolioUrl || r.hasResume ? (
        <div className="flex flex-wrap gap-3">
          {r.githubUrl ? (
            <a
              href={r.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-paper inline-flex items-center gap-1"
            >
              <Github className="size-3.5" /> GitHub
            </a>
          ) : null}
          {r.linkedinUrl ? (
            <a
              href={r.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-paper inline-flex items-center gap-1"
            >
              <Linkedin className="size-3.5" /> LinkedIn
            </a>
          ) : null}
          {r.portfolioUrl ? (
            <a
              href={r.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-paper inline-flex items-center gap-1"
            >
              <Globe className="size-3.5" /> Portfolio
            </a>
          ) : null}
          {r.hasResume ? (
            <a
              href={`/api/resumes/${r.userId}?event=${h.id}`}
              target="_blank"
              rel="noopener"
              className="hover:text-paper inline-flex items-center gap-1"
            >
              <FileText className="size-3.5" /> Resume
            </a>
          ) : null}
        </div>
      ) : null}
      {r.motivation ? (
        <div>
          <dt className="text-subtle">Wants to build</dt>
          <dd className="whitespace-pre-line">{r.motivation}</dd>
        </div>
      ) : null}
      {questions.map((q) =>
        r.answers[q.id] ? (
          <div key={q.id}>
            <dt className="text-subtle">{q.label}</dt>
            <dd className="break-words whitespace-pre-line">{r.answers[q.id]}</dd>
          </div>
        ) : null,
      )}
      {r.referral ? (
        <div>
          <dt className="text-subtle">Referral</dt>
          <dd>{r.referral}</dd>
        </div>
      ) : null}
    </dl>
  );
}

export default async function ParticipantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { org, hackathon: id } = await params;
  const sp = await searchParams;
  const access = await requireHackathonAccess(org, id);
  if (!can(access, "participants"))
    return <RestrictedSection title={"Participants"} permission="participants" />;
  const h = access.hackathon;
  const parsed = parseParticipantFilters(
    new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => !!e[1])),
  );
  const rounds = await roundSummaries(h.id);
  const roundIndex = rounds.findIndex((r) => r.id === parsed.round);
  const round = roundIndex >= 0 ? rounds[roundIndex]! : null;
  // A round view lists who is in that round; review status doesn't apply there.
  const filters = viewFilters(parsed, round?.id);
  const [{ rows, total, page, tracks }, questions, counts, results] = await Promise.all([
    listParticipants(h.id, filters),
    getRegistrationQuestions(h.id),
    reviewCounts(h.id),
    round
      ? roundResultCounts(h.id, round.id, { ...filters, progressState: undefined })
      : Promise.resolve(null),
  ]);
  const base = consolePath(org, h.id, "participants");
  const query = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams(
      Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][],
    );
    return u.size ? `?${u}` : "";
  };
  const venue = h.mode !== "online";
  const active = activeFilterCount(filters);
  const filtered = active > 0 || !!filters.q;
  const decides = !!round && can(access, "submissions");
  // Selecting in the all-participants view moves people into the first round; selecting in
  // a round moves them into the next one.
  const nextRound = round ? rounds[roundIndex + 1] : rounds[0];
  const templates = decisionTemplates({
    event: h.title,
    link: `${siteConfig.url}/dashboard/${h.slug}`,
    stage: round?.title,
    next: nextRound?.title,
    tab: round ? filters.progressState : filters.review,
  });

  const sections: FilterSection[] = [
    ...(round
      ? []
      : [
          {
            label: "Status",
            fields: [
              {
                name: "review",
                value: filters.review,
                any: "All statuses",
                options: STATUS_OPTIONS,
              },
            ],
          },
        ]),
    ...(h.participation === "team"
      ? [
          {
            label: "Team status",
            fields: [
              {
                name: "team",
                value: filters.team,
                any: "All participants",
                options: [...TEAM_STATES],
              },
            ],
          },
        ]
      : []),
    ...(tracks.length
      ? [
          {
            label: "Track",
            fields: [
              {
                name: "track",
                value: filters.track,
                any: "All tracks",
                options: [
                  ...tracks.map((t) => ({ value: t.id, label: t.title })),
                  { value: "none", label: "No track yet" },
                ],
              },
            ],
          },
        ]
      : []),
    {
      label: "Profile type",
      fields: [
        {
          name: "role",
          value: filters.role,
          any: "All profile types",
          options: PARTICIPANT_ROLES.map((r) => ({ value: r.value, label: r.label })),
        },
      ],
    },
    {
      label: "Gender",
      fields: [
        { name: "gender", value: filters.gender, any: "All genders", options: GENDER_OPTIONS },
      ],
    },
    ...(venue
      ? [
          {
            label: "Check-in",
            fields: [
              {
                name: "checkedIn",
                value: filters.checkedIn,
                any: "Everyone",
                options: [
                  { value: "yes", label: "Checked in" },
                  { value: "no", label: "Not checked in" },
                ],
              },
            ],
          },
        ]
      : []),
  ];

  // Removable chips for what's applied, labelled from the same options as the menu.
  const labelOf = (name: string, value: string) =>
    sections
      .flatMap((sec) => sec.fields)
      .find((f) => f.name === name)
      ?.options.find((o) => o.value === value)?.label ?? value;
  const chips = (
    [
      ["review", "Status"],
      ["team", "Team"],
      ["track", "Track"],
      ["role", "Profile"],
      ["gender", "Gender"],
      ["checkedIn", "Check-in"],
    ] as const
  )
    .filter(([key]) => filters[key])
    .map(([key, label]) => ({
      key,
      text: `${label}: ${labelOf(key, filters[key]!)}`,
      href: `${base}${query({ [key]: undefined, page: undefined })}`,
    }));

  const tab = (activeTab: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors",
      activeTab
        ? "border-orange bg-orange/10 text-paper"
        : "border-line-strong text-muted hover:text-paper hover:border-paper/40",
    );

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Participants"
        description={
          rounds.length
            ? `Select registrations under All participants to move them into ${rounds[0]!.title}; in each round, select who moves on. Deciding never emails anyone: open the Selected, Waitlisted or Rejected tab and send the matching email.`
            : "Select, waitlist or reject registrations. Deciding never emails anyone: open the Selected, Waitlisted or Rejected tab and send the matching email."
        }
        actions={
          <a
            href={`${base}/export${query({ page: undefined })}`}
            className={buttonStyles({ variant: "ghost", size: "sm" })}
          >
            <Download className="size-3.5" /> Export {filtered || round ? "this view" : "all"} CSV
          </a>
        }
      />

      <div
        className={cn(
          "grid grid-cols-1 gap-6",
          rounds.length ? "lg:grid-cols-[15rem_minmax(0,1fr)]" : "",
        )}
      >
        {rounds.length ? (
          <RoundNav
            rounds={rounds}
            current={round?.id}
            allCount={counts.all}
            href={(r) => `${base}${r ? `?round=${r}` : ""}`}
          />
        ) : null}

        <div className="min-w-0 space-y-4">
          {round && results ? (
            <section className="border-line bg-ink-2 space-y-4 rounded-xl border p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-subtle text-xs font-medium">
                    Round {roundIndex + 1} of {rounds.length}
                    {round.elimination ? " · Elimination" : ""}
                  </p>
                  <h2 className="text-paper mt-1 text-lg font-semibold">{round.title}</h2>
                  <p className="text-subtle mt-0.5 text-xs">
                    {formatShortRange(round.startsAt.toISOString(), round.endsAt.toISOString())} ·{" "}
                    {roundIndex === 0
                      ? "Selected under All participants"
                      : `Selected in ${rounds[roundIndex - 1]!.title}`}
                  </p>
                </div>
                {can(access, "submissions") ? (
                  <Link
                    href={`${consolePath(org, h.id, "submissions")}?phase=${round.id}`}
                    className={buttonStyles({ variant: "ghost", size: "sm" })}
                  >
                    Review submissions
                  </Link>
                ) : null}
              </div>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Result in this round"
              >
                <Link
                  href={`${base}${query({ progressState: undefined, page: undefined })}`}
                  aria-current={!filters.progressState ? "true" : undefined}
                  className={tab(!filters.progressState)}
                >
                  Everyone
                  <span className="text-subtle font-mono text-[11px]">{round.count}</span>
                </Link>
                {ROUND_TABS.map((t) => (
                  <Link
                    key={t.value}
                    href={`${base}${query({ progressState: t.value, page: undefined })}`}
                    aria-current={filters.progressState === t.value ? "true" : undefined}
                    className={tab(filters.progressState === t.value)}
                  >
                    {t.label}
                    <span className="text-subtle font-mono text-[11px]">{results[t.value]}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : (
            <StatusTabs
              label="Filter by review"
              current={filters.review ?? "all"}
              tabs={[
                {
                  value: "all",
                  label: "All",
                  count: counts.all,
                  href: `${base}${query({ review: undefined, page: undefined })}`,
                },
                ...(["pending", "approved", "waitlisted", "rejected"] as const).map((r) => ({
                  value: r,
                  label: REVIEW_LABEL[r],
                  count: counts[r] ?? 0,
                  href: `${base}${query({ review: r, page: undefined })}`,
                })),
                ...(counts.withdrawn
                  ? [
                      {
                        value: "withdrawn",
                        label: "Withdrawn",
                        count: counts.withdrawn,
                        href: `${base}${query({ review: "withdrawn", page: undefined })}`,
                      },
                    ]
                  : []),
              ]}
            />
          )}

          <form action={base} className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[220px] flex-1">
              <span className="sr-only">Search</span>
              <Search className="text-subtle pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <input
                name="q"
                defaultValue={filters.q}
                placeholder="Search name, email, college or team"
                className={cn(fieldClass, "py-2 pl-9")}
              />
            </label>
            <SortSelect value={filters.sort ?? "newest"} options={SORTS} />
            <FilterMenu title="Participant filters" sections={sections} active={active} />
            {/* Searching keeps the round and its result tab. */}
            {round ? <input type="hidden" name="round" value={round.id} /> : null}
            {round && filters.progressState ? (
              <input type="hidden" name="progressState" value={filters.progressState} />
            ) : null}
          </form>

          {chips.length ? (
            <div className="flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <Link
                  key={c.key}
                  href={c.href}
                  className="border-line-strong text-muted hover:text-paper hover:border-paper/40 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs"
                >
                  {c.text} <X className="size-3" aria-label="Remove filter" />
                </Link>
              ))}
              <Link
                href={`${base}${query({
                  ...Object.fromEntries(chips.map((c) => [c.key, undefined])),
                  page: undefined,
                })}`}
                className="text-subtle hover:text-paper px-1 text-xs"
              >
                Clear all
              </Link>
              <span className="text-subtle ml-auto text-xs">
                {total} {total === 1 ? "match" : "matches"}
              </span>
            </div>
          ) : null}

          {rows.length ? (
            <ActionForm
              action={participantsBulkAction}
              hidden={{ hackathonId: h.id, ...(round ? { roundId: round.id } : {}) }}
              className="space-y-4"
            >
              <div className="border-line bg-ink-2 rounded-xl border px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-subtle text-xs">With selected:</span>
                  {round ? (
                    decides ? (
                      <>
                        <SubmitButton name="intent" value="advance" variant="accent" size="sm">
                          {nextRound ? `Select for ${nextRound.title}` : "Select"}
                        </SubmitButton>
                        <SubmitButton name="intent" value="waitlist" variant="ghost" size="sm">
                          Waitlist
                        </SubmitButton>
                        <SubmitButton name="intent" value="eliminate" variant="ghost" size="sm">
                          Reject
                        </SubmitButton>
                      </>
                    ) : null
                  ) : (
                    <>
                      <SubmitButton name="intent" value="approved" variant="accent" size="sm">
                        {nextRound ? `Select for ${nextRound.title}` : "Select"}
                      </SubmitButton>
                      <SubmitButton name="intent" value="waitlisted" variant="ghost" size="sm">
                        Waitlist
                      </SubmitButton>
                      <SubmitButton name="intent" value="rejected" variant="ghost" size="sm">
                        Reject
                      </SubmitButton>
                      <SubmitButton name="intent" value="pending" variant="subtle" size="sm">
                        Mark pending
                      </SubmitButton>
                    </>
                  )}
                  {venue ? (
                    <SubmitButton name="intent" value="checkin" variant="ghost" size="sm">
                      <CheckCircle2 className="size-3.5" /> Check in
                    </SubmitButton>
                  ) : null}
                </div>
                <div className="border-line mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                  <EmailComposer
                    previewAction={previewParticipantsEmailAction}
                    submitName="intent"
                    submitValue="email"
                    selectionName="ids"
                    triggerLabel="Email selected"
                    templates={templates}
                  />
                </div>
                <div className="mt-3 empty:hidden">
                  <SelectAllMatching total={total} view={query({ page: undefined }).slice(1)} />
                </div>
              </div>

              <Table>
                <thead>
                  <tr>
                    <Th className="w-10">
                      <SelectAll />
                    </Th>
                    <Th>Participant</Th>
                    <Th>Team</Th>
                    {rounds.length ? <Th>{round ? "Result here" : "Current round"}</Th> : null}
                    {round ? null : <Th>Profile</Th>}
                    <Th>Status</Th>
                    <Th>Registered</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td>
                        <input
                          type="checkbox"
                          name="ids"
                          value={r.id}
                          aria-label={`Select ${r.name}`}
                          className="accent-orange mt-2 size-4"
                        />
                      </td>
                      <td>
                        <details className="group">
                          <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
                            <span
                              aria-hidden="true"
                              className="bg-ink-3 text-muted grid size-8 shrink-0 place-items-center rounded-full font-mono text-[11px]"
                            >
                              {initials(r.name)}
                            </span>
                            <span className="min-w-0">
                              <span className="text-paper block font-medium">{r.name}</span>
                              <span className="text-subtle block truncate text-xs">{r.email}</span>
                              <span className="text-orange inline-flex items-center gap-1 text-[11px]">
                                Details
                                <ChevronDown className="size-3 transition-transform group-open:rotate-180" />
                              </span>
                            </span>
                          </summary>
                          <ParticipantDetails r={r} questions={questions} hackathonId={h.id} />
                        </details>
                      </td>
                      <td>
                        {r.teamName ? (
                          <Badge>{r.teamName}</Badge>
                        ) : (
                          <span className="text-subtle text-xs">No team</span>
                        )}
                      </td>
                      {rounds.length ? (
                        <td className="text-xs">
                          {r.round ? (
                            <>
                              {round ? null : (
                                <span className="text-paper block">{r.round.title}</span>
                              )}
                              {r.roundStatus ? (
                                <Badge
                                  tone={ROUND_RESULT_TONE[r.roundStatus]}
                                  className={round ? undefined : "mt-1"}
                                >
                                  {ROUND_RESULT_LABEL[r.roundStatus]}
                                </Badge>
                              ) : (
                                <span className="text-subtle block">Not submitted</span>
                              )}
                            </>
                          ) : null}
                        </td>
                      ) : null}
                      {round ? null : (
                        <td className="text-muted text-xs">
                          {ROLE_LABEL[r.role]}
                          {r.gender ? (
                            <span className="text-subtle block">{GENDER_LABEL[r.gender]}</span>
                          ) : null}
                        </td>
                      )}
                      <td className="space-y-1.5">
                        {r.status === "withdrawn" ? (
                          <Badge>Withdrawn</Badge>
                        ) : (
                          <Badge tone={REVIEW_TONE[r.review]}>{REVIEW_LABEL[r.review]}</Badge>
                        )}
                        {r.checkedInAt ? (
                          <span className="text-success block font-mono text-[10px]">
                            In · {formatStamp(r.checkedInAt.toISOString())}
                          </span>
                        ) : null}
                      </td>
                      <td className="text-subtle font-mono text-[11px] whitespace-nowrap">
                        {formatStamp(r.createdAt.toISOString())}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </ActionForm>
          ) : (
            <EmptyState
              title={
                filtered || filters.progressState
                  ? "No one matches these filters"
                  : round
                    ? roundIndex === 0
                      ? "No one selected yet"
                      : `No one has been selected in ${rounds[roundIndex - 1]!.title} yet`
                    : "No registrations yet"
              }
            >
              {filtered || filters.progressState
                ? null
                : round
                  ? roundIndex === 0
                    ? "Select registrations under All participants and they'll appear here."
                    : `Select teams in ${rounds[roundIndex - 1]!.title} and they'll move here.`
                  : "Share the program page and registrations will show up here."}
            </EmptyState>
          )}

          <Pagination
            page={page}
            total={total}
            pageSize={PAGE_SIZE}
            href={(p) => `${base}${query({ page: String(p) })}`}
          />
        </div>
      </div>
    </div>
  );
}
