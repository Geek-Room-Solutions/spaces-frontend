"use client";

import { AlertTriangle } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Checkbox, ConsoleHeader, Field, Input, Panel, Select, Table, Textarea, Th } from "./ui";
import { FormatToolbar } from "./format-toolbar";

type Filters = Record<string, string>;
type Selection = {
  mode: "selected" | "all-filtered";
  registrationIds?: string[];
  expansion: "individual" | "leaders" | "all-members";
};
type Draft = {
  templateId: string;
  subject?: string;
  message?: string;
  filters: Filters;
  selection: Selection;
  scheduledAt?: string;
  acknowledgeDynamicAudience?: boolean;
  campaignId?: string;
  expectedVersion?: number;
};
type Preview = {
  confirmationToken: string;
  contentVersion: string;
  eligibleCount: number;
  excludedCount: number;
  subject: string;
  text: string;
  html?: string;
};
type Row = {
  registrationId: string;
  name: string;
  email: string;
  teamName?: string;
  review: string;
  status: string;
};
type Campaign = {
  id: string;
  status: string;
  version: number;
  input: Draft;
  outcomeCounts?: Record<string, number>;
};
type RuleInput = {
  id?: string;
  expectedVersion?: number;
  enabled: boolean;
  phaseId: string;
  trigger: "phase-start" | "phase-end" | "repeat";
  offsetMinutes: number;
  /** For "repeat": every N days after the rule is turned on, until the phase ends. */
  everyDays?: number;
  timezone: string;
  templateId: string;
  filters: Filters;
  selection: Selection;
};
type Rule = { id: string; version: number; enabled: boolean; input: RuleInput };
type Reply = {
  id: string;
  campaign_id: string;
  status: string;
  body_text: string;
  sender: string;
  created_at: string;
  attachments: { id: string; filename: string; size_bytes: number }[];
};
type Meta = {
  templates: { id: string; label: string; purpose: string }[];
  phases: { id: string; title: string }[];
  tracks: { id: string; title: string }[];
  eventTitle?: string;
  completed?: boolean;
  canComplete?: boolean;
  postalAddress?: string;
  readiness?: unknown;
};
/** Readable names for the audience filters. */
const FILTER_LABEL = {
  review: "Review status",
  status: "Registration",
  participation: "Participation",
  completeness: "Completeness",
} as const;

/** "missing-submission" → "Missing submission". */
const humanize = (value: string) =>
  value === "all" ? "All" : value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, " ");

/** The service's readiness warnings as plain sentences, whatever shape they come in. */
function readinessNotes(readiness: unknown): string[] {
  if (typeof readiness === "string") return readiness ? [readiness] : [];
  if (Array.isArray(readiness)) return readiness.map(String).filter(Boolean);
  if (readiness && typeof readiness === "object")
    return Object.values(readiness as Record<string, unknown>)
      .flatMap((v) => (Array.isArray(v) ? v : [v]))
      .filter((v): v is string => typeof v === "string" && v.length > 0);
  return [];
}

const emptySelection: Selection = {
  mode: "selected",
  registrationIds: [],
  expansion: "individual",
};
const buttonClass =
  "border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-10 items-center rounded-xl border px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";

export function CommunicationsWorkspace({
  eventId,
  section,
}: {
  eventId: string;
  section: "campaigns" | "automation" | "inbox";
}) {
  const endpoint = `/api/organizer/events/${encodeURIComponent(eventId)}/communications`;
  const repliesEndpoint = `/api/organizer/events/${encodeURIComponent(eventId)}/replies`;
  const [meta, setMeta] = useState<Meta>({ templates: [], phases: [], tracks: [] });
  const [draft, setDraft] = useState<Draft>({
    templateId: "",
    filters: {},
    selection: emptySelection,
  });
  const [rows, setRows] = useState<Row[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [nudge, setNudge] = useState({ phaseId: "", everyDays: 2 });
  const [rule, setRule] = useState<RuleInput>({
    enabled: false,
    phaseId: "",
    trigger: "phase-end",
    offsetMinutes: -60,
    timezone: "UTC",
    templateId: "",
    filters: {},
    selection: { mode: "all-filtered", expansion: "individual" },
  });
  const [preview, setPreview] = useState<Preview | null>(null);
  const messageArea = useRef<HTMLTextAreaElement>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(30);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [testNotice, setTestNotice] = useState("");
  const [testUncertain, setTestUncertain] = useState(false);
  const [revision, setRevision] = useState(0);
  const [localSchedule, setLocalSchedule] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [timezone, setTimezone] = useState("browser local timezone");
  const requestLock = useRef(false);
  const editVersion = useRef(0);
  const operational =
    meta.templates.find((t) => t.id === draft.templateId)?.purpose === "operational" ||
    meta.templates.find((t) => t.id === draft.templateId)?.purpose === "essential";
  function edit(change: Partial<Draft>) {
    editVersion.current++;
    setDraft((d) => ({ ...d, ...change }));
    setPreview(null);
    setConfirmed(false);
  }
  useEffect(() => {
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    async function get(url: string) {
      const r = await fetch(url, { signal: controller.signal, cache: "no-store" });
      if (!r.ok) throw new Error();
      return r.json();
    }
    async function load() {
      try {
        if (section === "inbox") {
          const data = await get(repliesEndpoint);
          setReplies(data.rows);
          setMeta((m) => ({ ...m, readiness: data.readiness }));
        } else {
          const [m, list] = await Promise.all([
            get(`${endpoint}?section=meta`),
            get(`${endpoint}?section=${section === "automation" ? "rules" : "campaigns"}`),
          ]);
          setMeta(m);
          if (section === "automation") setRules(Array.isArray(list) ? list : list.rows);
          else setCampaigns(Array.isArray(list) ? list : list.rows);
          if (section === "campaigns") {
            const audience = await get(
              `${endpoint}?section=audience&filters=${encodeURIComponent(JSON.stringify(draft.filters))}&offset=${offset}`,
            );
            setRows(audience.rows);
            setTotal(audience.total);
            setLimit(audience.limit);
          }
        }
      } catch {
        if (!controller.signal.aborted)
          setNotice("Could not load this workspace. Check access or connection and retry.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, repliesEndpoint, section, draft.filters, offset, revision]);
  async function send(operation: string, input: unknown, target = endpoint) {
    if (requestLock.current || (operation === "test" && testUncertain)) return;
    requestLock.current = true;
    setBusy(true);
    setNotice("");
    const version = editVersion.current;
    try {
      const response = await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(target === repliesEndpoint ? input : { operation, input }),
      });
      const data = await response.json();
      if (!response.ok) {
        setPreview(null);
        setConfirmed(false);
        setNotice(
          typeof data.error === "string"
            ? data.error
            : "Request rejected. Review setup, audience and content, then preview again.",
        );
        return;
      }
      if (operation === "preview") {
        if (version === editVersion.current) {
          setPreview(data);
          setConfirmed(false);
        }
      } else {
        if (operation === "test") {
          setTestNotice(testReceiptNotice(data));
          setTestUncertain(
            data.status !== "not-configured" &&
              !(data.status === "accepted" && data.id && data.messageId),
          );
        } else if (operation === "recommended-reminders") {
          const added = typeof data.added === "number" ? data.added : 0;
          setNotice(
            added
              ? `Added ${added} reminder${added === 1 ? "" : "s"}. They're on and listed below.`
              : "All recommended reminders are already set up.",
          );
        } else setNotice("Saved. Refreshing current status.");
        setRevision((v) => v + 1);
        if (
          operation === "save-draft" &&
          typeof data.id === "string" &&
          typeof data.version === "number"
        ) {
          edit(savedDraftIdentity(data));
        }
        if (
          operation === "save-rule" &&
          typeof data.id === "string" &&
          typeof data.version === "number"
        ) {
          setRule((current) =>
            current.id === (input as RuleInput).id
              ? { ...current, ...savedRuleIdentity(data) }
              : current,
          );
        }
        if (operation === "publish") {
          setPreview(null);
          setConfirmed(false);
        }
      }
    } catch {
      if (operation === "test") {
        setTestUncertain(true);
        setTestNotice(testReceiptNotice({ status: "uncertain" }));
      }
      setNotice(
        "Request could not be confirmed. Refresh status before retrying to avoid duplicate actions.",
      );
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }
  const disabledReason =
    scheduleError ||
    (!draft.templateId
      ? "Choose a template and generate a fresh preview."
      : publishDisabledReason(preview, confirmed, busy));
  function filter(key: string, value: string) {
    const next = { ...draft.filters };
    if (value) next[key] = value;
    else delete next[key];
    setOffset(0);
    edit({
      filters: next,
      selection: { ...draft.selection, mode: "selected", registrationIds: [] },
    });
  }
  function resume(c: Campaign) {
    edit(c.input);
    setDraft({ ...c.input, campaignId: c.id, expectedVersion: c.version });
    setLocalSchedule(
      c.input.scheduledAt
        ? new Date(
            new Date(c.input.scheduledAt).getTime() -
              new Date(c.input.scheduledAt).getTimezoneOffset() * 60000,
          )
            .toISOString()
            .slice(0, 16)
        : "",
    );
  }
  const templateSelect = (value: string, onChange: (value: string) => void) => (
    <Field label="Template">
      <Select aria-label="Template" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose a template</option>
        {meta.templates.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label} · {t.purpose}
          </option>
        ))}
      </Select>
    </Field>
  );
  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Communications"
        description="Pick an audience, send a campaign, automate reminders and read participants' replies."
        actions={
          <button className={buttonClass} onClick={() => setRevision((v) => v + 1)}>
            Refresh
          </button>
        }
      />
      <nav
        aria-label="Communications sections"
        className="border-line bg-ink-2 inline-flex flex-wrap gap-1 rounded-2xl border p-1.5"
      >
        {(
          [
            ["campaigns", "Campaigns", ""],
            ["automation", "Automation", "/automation"],
            ["inbox", "Reply inbox", "/inbox"],
          ] as const
        ).map(([key, label, suffix]) => (
          <a
            key={key}
            aria-current={section === key ? "page" : undefined}
            href={
              section === "campaigns" ? `./communications${suffix}` : `../communications${suffix}`
            }
            className={
              section === key
                ? "bg-paper text-ink rounded-xl px-4 py-2 text-sm font-medium"
                : "text-muted hover:bg-ink-3 hover:text-paper rounded-xl px-4 py-2 text-sm font-medium"
            }
          >
            {label}
          </a>
        ))}
      </nav>
      {loading && (
        <p role="status" className="text-subtle text-sm">
          Loading…
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="border-line bg-ink-2 text-paper rounded-xl border px-4 py-3 text-sm"
        >
          {notice}
        </p>
      )}
      {testNotice && (
        <p
          role="status"
          className="border-line bg-ink-2 text-paper rounded-xl border px-4 py-3 text-sm"
        >
          {testNotice}
        </p>
      )}
      {meta.readiness != null && readinessNotes(meta.readiness).length ? (
        <section className="rounded-2xl border border-amber-400/25 bg-amber-400/5 px-5 py-4">
          <h2 className="text-paper flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle className="size-4 text-amber-300" aria-hidden="true" />
            Before you send
          </h2>
          <ul className="text-muted mt-2 space-y-1 pl-6 text-sm">
            {readinessNotes(meta.readiness).map((note) => (
              <li key={note} className="list-disc">
                {note}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {section === "campaigns" && (
        <>
          <Panel
            title="Audience"
            description="Page selection and all-filtered targeting are distinct. Changing filters clears selected IDs; team expansion is always explicit."
          >
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  ["review", ["pending", "approved", "rejected"]],
                  ["status", ["registered", "withdrawn", "all"]],
                  ["participation", ["solo", "team"]],
                  [
                    "completeness",
                    [
                      "complete",
                      "incomplete",
                      "incomplete-team",
                      "missing-submission",
                      "not-submitted",
                    ],
                  ],
                ] as const
              ).map(([key, choices]) => (
                <Field key={key} label={FILTER_LABEL[key]}>
                  <Select
                    aria-label={FILTER_LABEL[key]}
                    value={draft.filters[key] || ""}
                    onChange={(e) => filter(key, e.target.value)}
                  >
                    <option value="">Any</option>
                    {choices.map((c) => (
                      <option key={c} value={c}>
                        {humanize(c)}
                      </option>
                    ))}
                  </Select>
                </Field>
              ))}
              {(
                [
                  ["phaseId", "Phase", meta.phases],
                  ["trackId", "Track", meta.tracks],
                ] as const
              ).map(([key, label, options]) => (
                <Field key={key} label={label}>
                  <Select
                    aria-label={label}
                    value={draft.filters[key] || ""}
                    onChange={(e) => filter(key, e.target.value)}
                  >
                    <option value="">Any {label.toLowerCase()}</option>
                    {options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              ))}
            </div>
            <div className="mb-4 flex flex-wrap gap-5">
              <Checkbox
                label="Select this page"
                disabled={loading || draft.selection.mode === "all-filtered"}
                checked={
                  rows.length > 0 &&
                  rows.every((r) => draft.selection.registrationIds?.includes(r.registrationId))
                }
                onChange={(e) =>
                  edit({
                    selection: {
                      ...draft.selection,
                      mode: "selected",
                      registrationIds: togglePageSelection(
                        draft.selection.registrationIds || [],
                        rows.map((r) => r.registrationId),
                        e.target.checked,
                      ),
                    },
                  })
                }
              />
              <Checkbox
                label={`Target all filtered participants (${total})`}
                checked={draft.selection.mode === "all-filtered"}
                onChange={(e) =>
                  edit({
                    selection: {
                      ...draft.selection,
                      mode: e.target.checked ? "all-filtered" : "selected",
                      registrationIds: [],
                    },
                  })
                }
              />
            </div>
            <Field label="Team expansion">
              <Select
                aria-label="Team expansion"
                value={draft.selection.expansion}
                onChange={(e) =>
                  edit({
                    selection: {
                      ...draft.selection,
                      expansion: e.target.value as Selection["expansion"],
                    },
                  })
                }
              >
                <option value="individual">Selected individuals only</option>
                <option value="leaders">Team leaders</option>
                <option value="all-members">All active team members</option>
              </Select>
            </Field>
            <div className="mt-4">
              <Table>
                <thead>
                  <tr>
                    {["Select", "Participant", "Email", "Team", "Review", "Status"].map((v) => (
                      <Th key={v}>{v}</Th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.registrationId}>
                      <td>
                        <input
                          aria-label={`Select ${r.name}`}
                          className="accent-orange size-[18px] cursor-pointer"
                          type="checkbox"
                          disabled={draft.selection.mode === "all-filtered" || loading}
                          checked={
                            draft.selection.mode === "all-filtered" ||
                            !!draft.selection.registrationIds?.includes(r.registrationId)
                          }
                          onChange={(e) =>
                            edit({
                              selection: {
                                ...draft.selection,
                                registrationIds: togglePageSelection(
                                  draft.selection.registrationIds || [],
                                  [r.registrationId],
                                  e.target.checked,
                                ),
                              },
                            })
                          }
                        />
                      </td>
                      <td>{r.name}</td>
                      <td>{r.email}</td>
                      <td>{r.teamName || "Solo"}</td>
                      <td>{r.review}</td>
                      <td>{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            {!loading && !rows.length && (
              <p className="mt-3">No participants match these filters.</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                className={buttonClass}
                disabled={!offset || loading}
                onClick={() => setOffset(Math.max(0, offset - limit))}
              >
                Previous
              </button>
              <span>
                {total
                  ? `${offset + 1}–${Math.min(offset + limit, total)} of ${total}`
                  : "0 participants"}{" "}
                ·{" "}
                {draft.selection.mode === "selected"
                  ? `${draft.selection.registrationIds?.length || 0} explicitly selected`
                  : "All filtered audience"}
              </span>
              <button
                className={buttonClass}
                disabled={offset + limit >= total || loading}
                onClick={() => setOffset(offset + limit)}
              >
                Next
              </button>
            </div>
          </Panel>
          <Panel
            title="Compose and review"
            description="Operational templates use controlled copy. Preview is not delivery; preferences and eligibility are enforced again at dispatch."
          >
            <div className="space-y-4">
              {templateSelect(draft.templateId, (templateId) =>
                edit({
                  templateId,
                  subject: undefined,
                  message: undefined,
                  ...(templateId === "registration-draft-reminder"
                    ? {
                        filters: { completeness: "not-submitted" },
                        selection: {
                          mode: "selected",
                          registrationIds: [],
                          expansion: "individual",
                        },
                      }
                    : draft.filters.completeness === "not-submitted"
                      ? { filters: {}, selection: emptySelection }
                      : {}),
                }),
              )}
              {operational ? (
                <p>Controlled operational template: subject and message cannot be edited.</p>
              ) : (
                <>
                  <Field label="Subject">
                    <Input
                      aria-label="Subject"
                      value={draft.subject || ""}
                      onChange={(e) => edit({ subject: e.target.value })}
                    />
                  </Field>
                  <Field label="Message">
                    <FormatToolbar target={messageArea} hackathonId={eventId} />
                    <Textarea
                      ref={messageArea}
                      aria-label="Message"
                      rows={7}
                      value={draft.message || ""}
                      onChange={(e) => edit({ message: e.target.value })}
                    />
                  </Field>
                </>
              )}
              <Field
                label={`Schedule (${timezone})`}
                hint="Leave blank to send now. Local time is converted to an absolute timestamp."
              >
                <Input
                  aria-label="Schedule"
                  type="datetime-local"
                  value={localSchedule}
                  onChange={(e) => {
                    setLocalSchedule(e.target.value);
                    try {
                      edit({
                        scheduledAt: scheduleISO(e.target.value),
                        acknowledgeDynamicAudience: false,
                      });
                      setScheduleError("");
                    } catch {
                      edit({ scheduledAt: undefined, acknowledgeDynamicAudience: false });
                      setScheduleError("Choose a valid local schedule or clear it to send now.");
                    }
                  }}
                />
              </Field>
              {draft.scheduledAt && draft.selection.mode === "all-filtered" && (
                <Checkbox
                  label="I acknowledge this filtered audience resolves at scheduled execution and may change."
                  checked={!!draft.acknowledgeDynamicAudience}
                  onChange={(e) => edit({ acknowledgeDynamicAudience: e.target.checked })}
                />
              )}
              <p className="text-sm">
                {meta.completed
                  ? "Event completed. Only permitted post-event purposes remain available."
                  : "Event active."}{" "}
                Platform postal address:{" "}
                {meta.postalAddress || "Not configured — publication may be blocked."}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  className={buttonClass}
                  disabled={busy || !draft.templateId || !!scheduleError}
                  onClick={() => void send("save-draft", draft)}
                >
                  Save draft
                </button>
                <button
                  className={buttonClass}
                  disabled={busy || !draft.templateId || !!scheduleError}
                  onClick={() => void send("preview", draft)}
                >
                  Generate preview
                </button>
              </div>
              {preview && (
                <div className="border-line space-y-3 rounded-lg border p-4">
                  <h3>{preview.subject}</h3>
                  <p>
                    {preview.eligibleCount} eligible · {preview.excludedCount} excluded · Content
                    version {preview.contentVersion}
                  </p>
                  <pre className="font-sans text-sm break-words whitespace-pre-wrap">
                    {preview.text}
                  </pre>
                  {preview.html && (
                    <iframe
                      title="Email HTML preview"
                      srcDoc={preview.html}
                      sandbox=""
                      referrerPolicy="no-referrer"
                      className="h-[480px] w-full rounded-lg border bg-white"
                    />
                  )}
                  <p className="text-xs">
                    Branding uses this event’s banner. Update it in event settings. Unsubscribe
                    controls in this preview are non-functional; recipient links are generated only
                    when sending.
                  </p>
                  <Checkbox
                    label="I confirm this exact content and audience preview."
                    checked={confirmed}
                    disabled={busy}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  <button
                    className={buttonClass}
                    disabled={!confirmed || busy || testUncertain}
                    onClick={() =>
                      void send("test", { ...draft, confirmationToken: preview.confirmationToken })
                    }
                  >
                    Send test to my signed-in address
                  </button>
                  <p className="text-xs">
                    Test targets only the authenticated organizer, never the participant audience.
                  </p>
                </div>
              )}
              <p id="publish-reason" className="text-sm">
                {disabledReason ||
                  (draft.scheduledAt
                    ? "Ready to schedule this reviewed version."
                    : "Ready to send this reviewed version.")}
              </p>
              <button
                aria-describedby="publish-reason"
                className={buttonClass}
                disabled={!!disabledReason}
                onClick={() =>
                  void send("publish", { ...draft, confirmationToken: preview?.confirmationToken })
                }
              >
                {draft.scheduledAt ? "Schedule campaign" : "Publish campaign"}
              </button>
            </div>
          </Panel>
          <Panel
            title="Campaign activity"
            description="Cancellation stops unsent work; it cannot recall accepted messages."
          >
            {!campaigns.length && <p>No campaigns yet.</p>}
            <div className="space-y-3">
              {campaigns.map((c) => (
                <article className="border-line rounded-lg border p-4" key={c.id}>
                  <h3>
                    {c.input.subject || c.input.templateId} · {c.status}
                  </h3>
                  <p className="text-xs">
                    {c.id} · Version {c.version}
                  </p>
                  <dl className="my-3 flex flex-wrap gap-4">
                    {Object.entries(c.outcomeCounts || {}).map(([key, value]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {c.status === "draft" && (
                    <button className={buttonClass} disabled={busy} onClick={() => resume(c)}>
                      Resume draft
                    </button>
                  )}
                  {["draft", "scheduled", "queued", "held"].includes(c.status) && (
                    <button
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Cancel unsent messages for this campaign? Accepted messages cannot be recalled.",
                          )
                        )
                          void send("cancel", { campaignId: c.id, expectedVersion: c.version });
                      }}
                    >
                      Cancel unsent
                    </button>
                  )}
                </article>
              ))}
            </div>
          </Panel>
          <Panel title="Event lifecycle">
            <p className="mb-3">
              Completing the event stops inapplicable reminders; permitted results and certificates
              remain available.
            </p>
            {!meta.canComplete && <p>Only event administrators may complete this event.</p>}
            <button
              className={buttonClass}
              disabled={busy || loading || !meta.canComplete || !!meta.completed}
              onClick={() => {
                if (window.confirm("Complete this event and stop inapplicable future reminders?"))
                  void send("complete", {});
              }}
            >
              {meta.completed ? "Event completed" : "Mark event complete"}
            </button>
          </Panel>
        </>
      )}
      {section === "automation" && (
        <>
          <Panel
            title="Recommended reminders"
            description="One click sets up the reminders most events need, for every submission round that hasn't ended: 2 days before the deadline and a last call 6 hours before to teams that haven't submitted, plus a nudge to incomplete teams when a round opens (team events). Already-added reminders are skipped."
          >
            <button
              className={buttonClass}
              disabled={busy}
              onClick={() => void send("recommended-reminders", {})}
            >
              Turn on recommended reminders
            </button>
          </Panel>
          <Panel
            title="Submission reminders"
            description="Off until you turn them on, usually when the problem statements go live. Every few days until the round's deadline, only the teams that haven't submitted get a reminder. Editing or turning a reminder back on restarts its count."
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
              <Field label="Round">
                <Select
                  aria-label="Submission round"
                  value={nudge.phaseId}
                  onChange={(e) => setNudge({ ...nudge, phaseId: e.target.value })}
                >
                  <option value="">Choose round</option>
                  {meta.phases.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Every (days)">
                <Input
                  aria-label="Every how many days"
                  type="number"
                  min={1}
                  max={30}
                  value={nudge.everyDays}
                  onChange={(e) => setNudge({ ...nudge, everyDays: Number(e.target.value) })}
                />
              </Field>
              <button
                className={buttonClass}
                disabled={
                  busy ||
                  !nudge.phaseId ||
                  !Number.isInteger(nudge.everyDays) ||
                  nudge.everyDays < 1 ||
                  nudge.everyDays > 30
                }
                onClick={() =>
                  void send("save-rule", {
                    enabled: true,
                    phaseId: nudge.phaseId,
                    trigger: "repeat",
                    everyDays: nudge.everyDays,
                    offsetMinutes: 0,
                    timezone: "Asia/Kolkata",
                    templateId: "submission-reminder",
                    filters: {},
                    selection: { mode: "all-filtered", expansion: "individual" },
                  })
                }
              >
                Turn on reminders
              </button>
            </div>
            <p className="text-subtle mt-3 text-sm">
              The first reminder goes out {nudge.everyDays || "N"} day
              {nudge.everyDays === 1 ? "" : "s"} after you turn it on. Turn it off any time under
              Saved rules.
            </p>
          </Panel>
          <Panel
            title="Automation rule"
            description="New rules are off by default. Select phase, relative offset, timezone and controlled template explicitly."
          >
            <div className="space-y-4">
              <Checkbox
                label="Enable rule"
                checked={rule.enabled}
                onChange={(e) => setRule({ ...rule, enabled: e.target.checked })}
              />
              <Field label="Phase">
                <Select
                  aria-label="Phase"
                  value={rule.phaseId}
                  onChange={(e) => setRule({ ...rule, phaseId: e.target.value })}
                >
                  <option value="">Choose phase</option>
                  {meta.phases.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Trigger">
                <Select
                  aria-label="Trigger"
                  value={rule.trigger}
                  onChange={(e) =>
                    setRule({ ...rule, trigger: e.target.value as RuleInput["trigger"] })
                  }
                >
                  <option value="phase-start">Phase start</option>
                  <option value="phase-end">Phase end</option>
                  <option value="repeat">Repeat every N days</option>
                </Select>
              </Field>
              {rule.trigger === "repeat" && (
                <Field label="Every (days)">
                  <Input
                    aria-label="Repeat every days"
                    type="number"
                    min={1}
                    max={30}
                    value={rule.everyDays ?? 2}
                    onChange={(e) => setRule({ ...rule, everyDays: Number(e.target.value) })}
                  />
                </Field>
              )}
              <Field label="Offset in minutes" hint="Negative = before; positive = after.">
                <Input
                  aria-label="Offset in minutes"
                  type="number"
                  value={rule.offsetMinutes}
                  onChange={(e) => setRule({ ...rule, offsetMinutes: Number(e.target.value) })}
                />
              </Field>
              <Field label="IANA timezone">
                <Input
                  aria-label="IANA timezone"
                  value={rule.timezone}
                  onChange={(e) => setRule({ ...rule, timezone: e.target.value })}
                />
              </Field>
              {templateSelect(rule.templateId, (templateId) => setRule({ ...rule, templateId }))}
              {(
                [
                  ["review", ["approved", "pending", "rejected", "all"]],
                  ["status", ["registered", "withdrawn", "all"]],
                  ["participation", ["solo", "team", "all"]],
                  [
                    "completeness",
                    [
                      "complete",
                      "incomplete",
                      "incomplete-team",
                      "missing-submission",
                      "not-submitted",
                    ],
                  ],
                ] as const
              ).map(([key, choices]) => (
                <Field key={key} label={`Audience: ${FILTER_LABEL[key].toLowerCase()}`}>
                  <Select
                    aria-label={`Audience ${key}`}
                    value={rule.filters[key] || ""}
                    onChange={(e) =>
                      setRule({
                        ...rule,
                        filters: updateAudienceFilter(rule.filters, key, e.target.value),
                      })
                    }
                  >
                    <option value="">Default</option>
                    {choices.map((value) => (
                      <option key={value} value={value}>
                        {humanize(value)}
                      </option>
                    ))}
                  </Select>
                </Field>
              ))}
              <Field label="Audience track">
                <Select
                  aria-label="Audience track"
                  value={rule.filters.trackId || ""}
                  onChange={(e) =>
                    setRule({
                      ...rule,
                      filters: updateAudienceFilter(rule.filters, "trackId", e.target.value),
                    })
                  }
                >
                  <option value="">Any track</option>
                  {meta.tracks.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="text-sm">
                The selected trigger phase also scopes the audience phase. Defaults exclude
                withdrawn and rejected participants.
              </p>
              <Field label="Rule team expansion">
                <Select
                  aria-label="Rule team expansion"
                  value={rule.selection.expansion}
                  onChange={(e) =>
                    setRule({
                      ...rule,
                      selection: {
                        mode: "all-filtered",
                        expansion: e.target.value as Selection["expansion"],
                      },
                    })
                  }
                >
                  <option value="individual">Individual recipients</option>
                  <option value="leaders">Team leaders</option>
                  <option value="all-members">All active team members</option>
                </Select>
              </Field>
              <p>
                Rules resolve all filtered eligible participants at execution. No overdue catch-up
                or automatic replay is implied.
              </p>
              {(!rule.phaseId || !rule.templateId || !rule.timezone) && (
                <p>Select phase, template and timezone before saving.</p>
              )}
              <button
                className={buttonClass}
                disabled={
                  busy ||
                  !rule.phaseId ||
                  !rule.templateId ||
                  !rule.timezone ||
                  !Number.isFinite(rule.offsetMinutes)
                }
                onClick={() => void send("save-rule", rule)}
              >
                Save rule
              </button>
              <button
                className={buttonClass}
                onClick={() =>
                  setRule({
                    enabled: false,
                    phaseId: "",
                    trigger: "phase-end",
                    offsetMinutes: -60,
                    timezone,
                    templateId: "",
                    filters: {},
                    selection: { mode: "all-filtered", expansion: "individual" },
                  })
                }
              >
                New disabled rule
              </button>
            </div>
          </Panel>
          <Panel title="Saved rules">
            {!rules.length && <p>No rules configured. Automation remains off.</p>}
            {rules.map((r) => (
              <article className="border-line mb-3 rounded-lg border p-3" key={r.id}>
                <p>
                  {r.input.templateId} ·{" "}
                  {r.input.trigger === "repeat"
                    ? `every ${r.input.everyDays} day${r.input.everyDays === 1 ? "" : "s"}`
                    : `${r.input.trigger} ${r.input.offsetMinutes} min`}{" "}
                  · {r.input.timezone} · {r.enabled ? "Enabled" : "Off"}
                </p>
                <button
                  className={buttonClass}
                  disabled={busy}
                  onClick={() =>
                    setRule({
                      ...r.input,
                      enabled: r.enabled,
                      id: r.id,
                      expectedVersion: r.version,
                    })
                  }
                >
                  Edit rule
                </button>
                <button
                  className={buttonClass}
                  disabled={busy}
                  onClick={() =>
                    void send("save-rule", {
                      ...r.input,
                      id: r.id,
                      expectedVersion: r.version,
                      enabled: !r.enabled,
                    })
                  }
                >
                  {r.enabled ? "Disable" : "Enable"}
                </button>
              </article>
            ))}
          </Panel>
        </>
      )}
      {section === "inbox" && (
        <Panel
          title="Participant replies"
          description="Inbound only. No outbound replies can be sent from this workspace. Attachments require authorized, safety-checked download."
        >
          {!loading && !replies.length && <p>No participant replies.</p>}
          <div className="space-y-4">
            {replies.map((r) => (
              <article key={r.id} className="border-line space-y-3 rounded-lg border p-4">
                <h3>
                  {r.sender} · {r.status}
                </h3>
                <p className="text-xs">
                  {r.created_at} · Campaign {r.campaign_id}
                </p>
                <pre className="font-sans text-sm break-words whitespace-pre-wrap">
                  {r.body_text}
                </pre>
                <ul>
                  {r.attachments.map((a) => (
                    <li key={a.id}>
                      <a
                        className="underline"
                        href={`${repliesEndpoint}/${encodeURIComponent(a.id)}`}
                        download
                        rel="noreferrer"
                      >
                        {a.filename} ({a.size_bytes} bytes)
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-3">
                  {(["read", "resolved"] as const).map((status) => (
                    <button
                      key={status}
                      className={buttonClass}
                      disabled={busy || r.status === status}
                      onClick={() =>
                        void send("reply-status", { id: r.id, status }, repliesEndpoint)
                      }
                    >
                      Mark {status}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

function updateAudienceFilter(filters: Filters, key: string, value: string): Filters {
  const next = { ...filters };
  if (value) next[key] = value;
  else delete next[key];
  return next;
}

export function testReceiptNotice(receipt: {
  id?: string;
  status?: string;
  messageId?: string | null;
  reason?: string;
}) {
  const identity = receipt.id ? ` Test ID: ${receipt.id}.` : "";
  if (receipt.status === "accepted" && receipt.id && receipt.messageId)
    return `Test accepted by provider; not a delivery confirmation.${identity} Provider message ID: ${receipt.messageId}.`;
  if (receipt.status === "not-configured")
    return `Test sending is not configured. Ask a Geek Room administrator to configure sending and verify service readiness.${identity}${receipt.reason ? ` ${receipt.reason}` : ""}`;
  return `Test outcome uncertain. Do not retry blindly; ask an administrator to reconcile the test record and provider status first.${identity}`;
}

export function savedRuleIdentity(saved: { id: string; version: number }) {
  return { id: saved.id, expectedVersion: saved.version };
}

export function savedDraftIdentity(saved: { id: string; version: number }) {
  return { campaignId: saved.id, expectedVersion: saved.version };
}

export function togglePageSelection(selected: string[], page: string[], checked: boolean) {
  return checked
    ? [...new Set([...selected, ...page])]
    : selected.filter((id) => !page.includes(id));
}
export function publishDisabledReason(
  preview: { eligibleCount: number } | null,
  confirmed: boolean,
  busy: boolean,
) {
  if (busy) return "Request in progress.";
  if (!preview) return "Generate a fresh preview first.";
  if (!preview.eligibleCount) return "No eligible recipients. Review audience and preferences.";
  if (!confirmed) return "Confirm this exact preview before publishing.";
  return "";
}
export function scheduleISO(local: string) {
  return local ? new Date(local).toISOString() : undefined;
}
