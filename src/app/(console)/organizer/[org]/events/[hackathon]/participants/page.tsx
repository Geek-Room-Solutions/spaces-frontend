import { Download, Search, X } from "lucide-react";
import Link from "next/link";

import { EmailComposer, type EmailTemplate } from "@/components/console/email-composer";
import { Avatar, ParticipantProfile } from "@/components/console/participant-profile";
import { ProfileDialog } from "@/components/console/profile-dialog";
import { ClickableRows } from "@/components/console/clickable-rows";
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
import { can, canView, requireHackathonAccess } from "@/server/access";
import {
  participantsBulkAction,
  previewParticipantsEmailAction,
} from "@/server/console/actions/participants";
import type { ParticipantsData } from "@/lib/api/console/participants";
import { consoleGetOrRestricted, hackathonApiPath } from "@/lib/api/console/read";
import { SORTS, TEAM_STATES, isIncomplete } from "@/lib/console/participants";

const REVIEW_TONE = {
  approved: "success",
  pending: "teal",
  waitlisted: "teal",
  rejected: "neutral",
  incomplete: "neutral",
} as const;
const REVIEW_LABEL = {
  approved: "Selected",
  pending: "Pending",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
  incomplete: "Incomplete",
} as const;
const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Selected" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "rejected", label: "Rejected" },
  { value: "incomplete", label: "Incomplete" },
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
  { value: "incomplete", label: "Forms incomplete" },
  { value: "eligible", label: "Eligible" },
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
  if (!canView(access, "participants"))
    return <RestrictedSection title={"Participants"} permission="participants" />;
  // The API parses the filters like the original (round view: everyone in that round, review
  // status doesn't apply; the all view ignores round-only filters) and returns the view.
  const data = await consoleGetOrRestricted<ParticipantsData>(
    hackathonApiPath(id, "/participants"),
    {
      query: {
        ...Object.fromEntries(Object.entries(sp).filter(([k]) => k !== "orgId")),
        orgId: org,
      },
      signIn: consolePath(org, id, "participants"),
    },
  );
  if (!data) return <RestrictedSection title={"Participants"} permission="participants" />;
  const {
    hackathon: h,
    rounds,
    round,
    filters,
    rows,
    total,
    page,
    pageSize,
    tracks,
    questions,
    counts,
    results,
  } = data;
  const roundIndex = round ? rounds.findIndex((r) => r.id === round.id) : -1;
  const base = consolePath(org, h.id, "participants");
  const query = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams(
      Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][],
    );
    return u.size ? `?${u}` : "";
  };
  const venue = h.mode !== "online";
  const active = data.activeFilters;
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
            ? `Select registrations under All participants to move them into ${rounds[0]!.title}; in each round, select who moves on from the eligible teams (they answered the round's required forms). Participants see a round's decisions once you publish its results in Rounds & forms. Deciding never emails anyone: open the Selected, Waitlisted or Rejected tab and send the matching email.`
            : "Select, waitlist or reject registrations. Deciding never emails anyone: open the Selected, Waitlisted or Rejected tab and send the matching email."
        }
        actions={
          access.viewOnly ? null : (
            <a
              href={`${base}/export${query({ page: undefined })}`}
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              <Download className="size-3.5" /> Export {filtered || round ? "this view" : "all"} CSV
            </a>
          )
        }
      />

      <div className="space-y-5">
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
                      : `Selected in ${rounds[roundIndex - 1]!.title}`}{" "}
                    ·{" "}
                    {round.requiredForms
                      ? `Eligible once a team answers ${round.requiredForms === 1 ? "the required form" : `all ${round.requiredForms} required forms`}`
                      : "No required form: every team here is eligible"}
                  </p>
                  <p
                    className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      round.resultsPublishedAt
                        ? "text-success bg-emerald-500/10"
                        : "bg-ink-3 text-muted"
                    }`}
                  >
                    {round.resultsPublishedAt
                      ? "Results published: participants see their result"
                      : "Results not published: participants don't see decisions yet"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={consolePath(org, h.id, "rounds")}
                    className={buttonStyles({ variant: "ghost", size: "sm" })}
                  >
                    Forms &amp; publish results
                  </Link>
                  {can(access, "submissions") ? (
                    <Link
                      href={`${consolePath(org, h.id, "submissions")}?phase=${round.id}`}
                      className={buttonStyles({ variant: "ghost", size: "sm" })}
                    >
                      Review entries
                    </Link>
                  ) : null}
                </div>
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
                ...(counts.incomplete
                  ? [
                      {
                        value: "incomplete",
                        label: "Incomplete",
                        count: counts.incomplete,
                        href: `${base}${query({ review: "incomplete", page: undefined })}`,
                      },
                    ]
                  : []),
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
              {/* Stays in view while scrolling the table, so actions are always one click away. */}
              <div className="border-line bg-ink-2/90 sticky top-16 z-20 rounded-2xl border px-5 py-4 shadow-[0_12px_32px_-20px_rgb(0_0_0/0.8)] backdrop-blur">
                {/* Team events decide whole teams on the Teams page. */}
                {h.participation === "team" ? (
                  <p className="text-subtle text-xs">
                    Select, waitlist or reject whole teams on{" "}
                    <Link
                      href={consolePath(org, h.id, "teams")}
                      className="text-orange font-semibold"
                    >
                      Teams
                    </Link>
                    .
                  </p>
                ) : (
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
                      </>
                    )}
                  </div>
                )}
                <div className="border-line mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                  <EmailComposer
                    hackathonId={h.id}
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

              <ClickableRows>
                <Table>
                  <thead>
                    <tr>
                      <Th className="w-12">
                        <SelectAll />
                      </Th>
                      <Th>Participant</Th>
                      <Th>College / company</Th>
                      <Th>Team</Th>
                      {rounds.length ? <Th>{round ? "Result here" : "Current round"}</Th> : null}
                      {round ? null : <Th>Profile</Th>}
                      <Th>Status</Th>
                      <Th>Registered</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="align-middle">
                        <td className="w-12">
                          <label className="hover:bg-ink-4 -m-2 grid size-9 cursor-pointer place-items-center rounded-lg">
                            <input
                              type="checkbox"
                              name="ids"
                              value={r.id}
                              aria-label={`Select ${r.name}`}
                              className="accent-orange size-[18px] cursor-pointer"
                            />
                          </label>
                        </td>
                        <td>
                          <ProfileDialog
                            label={r.name}
                            trigger={
                              <>
                                <Avatar name={r.name} image={r.image} />
                                <span className="min-w-0">
                                  <span className="text-paper block font-medium group-hover:underline">
                                    {r.name}
                                  </span>
                                  <span className="text-subtle block truncate text-xs">
                                    {r.email}
                                  </span>
                                  <span className="text-orange text-[11px]">View profile</span>
                                </span>
                              </>
                            }
                          >
                            <ParticipantProfile r={r} questions={questions} hackathonId={h.id} />
                          </ProfileDialog>
                        </td>
                        <td className="text-muted max-w-64">
                          <span className="line-clamp-2">{r.organisation}</span>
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
                                  <span className="text-subtle block">
                                    {r.eligible ? "Eligible" : "Not eligible yet"}
                                  </span>
                                )}
                                {r.round.requiredForms ? (
                                  <span
                                    className={`block text-[11px] ${r.eligible ? "text-success" : "text-subtle"}`}
                                  >
                                    {r.formsDone}/{r.round.requiredForms} required forms
                                  </span>
                                ) : null}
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
                          ) : isIncomplete(r) ? (
                            <>
                              <Badge>Incomplete</Badge>
                              <span className="text-subtle block text-[11px]">
                                {r.status === "draft" ? "Didn't finish the form" : "On Unstop"}
                              </span>
                            </>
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
              </ClickableRows>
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
            pageSize={pageSize}
            href={(p) => `${base}${query({ page: String(p) })}`}
          />
        </div>
      </div>
    </div>
  );
}
