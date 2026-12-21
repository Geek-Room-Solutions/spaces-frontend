"use client";

import { ArrowLeft, ArrowRight, Check, Loader2, Save } from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { createHackathonAction } from "@/app/(console)/organizer/actions";
import type { FormState } from "@/components/forms/action-form";
import { Button } from "@/components/ui/button";
import { countryName } from "@/lib/countries";
import {
  deleteEventDraft,
  loadEventDraft,
  saveEventDraft,
  type EventDraft,
} from "@/lib/event-draft-store";
import { CATEGORY_LABELS } from "@/lib/programs";
import {
  EVENT_FORMATS,
  HACKATHON_TYPES,
  HACKATHON_TYPE_VALUES,
  type EventFormat,
  type HackathonType,
} from "@/lib/location";
import type { EventTemplate } from "@/lib/api/console/orgs";
import {
  formatPrizePool,
  isPrizeCurrency,
  PRIZE_CURRENCIES,
  PRIZE_POOL_MAX,
  prizePlanProblem,
  type PlannedPrize,
} from "@/lib/prize-pool";
import { cn, toLocalInput } from "@/lib/utils";

import { ChoiceCards } from "./choice-cards";
import { ImageField } from "./image-field";
import { PrizeBuilder } from "./prize-builder";
import { AudienceFields } from "./audience-fields";
import { LocationFields, MODES, type Mode } from "./location-fields";
import { Checkbox, Field, Input, Select } from "./ui";
import { DateCheck } from "@/components/console/date-check";

const STEPS = [
  { id: "basics", title: "Basics", hint: "Name, format, logo and banner" },
  { id: "place", title: "Where", hint: "Online, in person or hybrid" },
  { id: "dates", title: "When", hint: "Dates and deadline" },
  { id: "people", title: "Who", hint: "Teams, seats and approvals" },
  { id: "review", title: "Review", hint: "Create the draft" },
] as const;

type Participation = "team" | "individual";
type Approval = "auto" | "review";

const PARTICIPATION = [
  { value: "team", label: "Teams", hint: "Builders form teams with invite codes" },
  { value: "individual", label: "Individuals", hint: "Everyone participates solo" },
] as const;

const APPROVAL = [
  { value: "auto", label: "Accept automatically", hint: "Everyone who registers is in" },
  { value: "review", label: "Review each registration", hint: "You approve them in Participants" },
] as const;

/** What each field needs, in the order it appears; the first gap is reported. */
const MESSAGES: Record<string, string> = {
  title: "Give the hackathon a name.",
  tagline: "Add a tagline.",
  format: "Choose the format.",
  category: "Choose the type of hackathon.",
  logo: "Upload the event logo.",
  banner: "Upload the event banner.",
  mode: "Choose how it runs: online, in person or hybrid.",
  onlinePlatform: "Say which platform it runs on, e.g. Discord or Zoom.",
  country: "Choose the country.",
  region: "Enter the state or province.",
  cityName: "Enter the city.",
  venue: "Enter the venue.",
  startDate: "Pick when it starts.",
  endDate: "Pick when it ends.",
  registrationDeadline: "Pick when registrations close.",
  participation: "Choose who takes part.",
  teamMin: "Set the minimum team size.",
  teamMax: "Set the maximum team size.",
  capacity: "Set a seat limit, or tick “No seat limit”.",
  prizeCurrency: "Choose the prize pool's currency.",
  prizeAmount: "Enter the prize pool, or 0 if there's no cash prize.",
  contactEmail: "Add a support email.",
  approval: "Choose how registrations are accepted.",
};

function requiredFor(step: number, d: FormData): string[] {
  const mode = d.get("mode");
  const hackathon = d.get("format") === "hackathon";
  if (step === 0) return ["title", "tagline", "format", "category", "logo", "banner"];
  if (step === 1) {
    return [
      "mode",
      ...(mode === "online" || mode === "hybrid" ? ["onlinePlatform"] : []),
      ...(mode === "offline" || mode === "hybrid"
        ? ["country", "region", "cityName", "venue"]
        : []),
    ];
  }
  if (step === 2) return ["startDate", "endDate", "registrationDeadline"];
  if (step === 3) {
    return [
      ...(hackathon ? ["participation"] : []),
      ...(hackathon && d.get("participation") === "team" ? ["teamMin", "teamMax"] : []),
      ...(d.get("unlimitedSeats") ? [] : ["capacity"]),
      ...(hackathon ? ["prizeCurrency", "prizeAmount"] : []),
      "contactEmail",
      "approval",
    ];
  }
  return [];
}

/** A text field with content, or a chosen file. */
function filled(d: FormData, name: string) {
  const v = d.get(name);
  return v instanceof File ? v.size > 0 : String(v ?? "").trim() !== "";
}

/** Checks beyond "is it filled", so mistakes surface on the step that has them. */
function problemIn(step: number, d: FormData): string | null {
  const text = (k: string) => String(d.get(k) ?? "").trim();
  if (step === 0 && text("title").length < 3) return "The name needs at least 3 characters.";
  if (step === 0 && text("tagline").length < 3) return "The tagline needs at least 3 characters.";
  if (step === 2) {
    const [start, end, close] = ["startDate", "endDate", "registrationDeadline"].map(text);
    // Inputs hold India time as "YYYY-MM-DDTHH:mm", so they compare as text.
    const now = toLocalInput(new Date());
    if (end <= now) return "The end can't be in the past.";
    if (close <= now) return "Registrations can't close in the past.";
    if (end <= start) return "The end must be after the start.";
    if (close < start || close > end)
      return "Registrations must close between the start and the end.";
  }
  if (step === 3) {
    if (
      d.get("format") === "hackathon" &&
      d.get("participation") === "team" &&
      Number(text("teamMin")) > Number(text("teamMax"))
    ) {
      return "The minimum team size can't be larger than the maximum.";
    }
    if (
      d.get("format") === "hackathon" &&
      (!/^\d+$/.test(text("prizeAmount")) || Number(text("prizeAmount")) > PRIZE_POOL_MAX)
    ) {
      return "Enter the prize pool as a whole number, without commas.";
    }
    if (d.get("format") === "hackathon") {
      if (Number(text("prizeAmount")) > 0 && !text("prizeSplit"))
        return "Choose whether to show just the total or split it by rank.";
      const problem = prizePlanProblem(Number(text("prizeAmount")), readPlan(d.get("prizes")));
      if (problem) return problem;
    }
    if (!d.get("unlimitedSeats") && !(Number(text("capacity")) >= 1)) {
      return MESSAGES.capacity!;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text("contactEmail"))) {
      return "Enter a valid support email.";
    }
  }
  return null;
}

function prizeSummary(amount?: string, currency?: string) {
  if (!amount || !isPrizeCurrency(currency)) return "—";
  return formatPrizePool(Number(amount), currency) ?? "No cash prize";
}

/** The builder's JSON; anything unreadable counts as no prizes. */
function readPlan(raw: FormDataEntryValue | null | undefined): PlannedPrize[] {
  try {
    const value = JSON.parse(String(raw ?? "[]"));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function prizeLines(raw: string | undefined, currency: string | undefined) {
  return readPlan(raw)
    .map((p) =>
      p.kind === "cash"
        ? `${p.title}: ${isPrizeCurrency(currency) ? formatPrizePool(p.amount, currency) : p.amount}`
        : `${p.title}: ${p.value}`,
    )
    .join(" · ");
}

const TYPE_LABEL: Record<string, string> = Object.fromEntries(
  HACKATHON_TYPES.map((t) => [t.value, t.label]),
);

/** Fields that say nothing on their own; a draft needs more than these. */
const PREFILLED = new Set(["orgId", "contactEmail"]);

function snapshot(form: HTMLFormElement, step: number): EventDraft | null {
  const fields: Record<string, string> = {};
  const files: Record<string, File> = {};
  for (const [k, v] of new FormData(form).entries()) {
    if (k === "orgId") continue;
    if (v instanceof File) {
      if (v.size) files[k] = v;
    } else fields[k] = v;
  }
  const meaningful =
    Object.keys(files).length > 0 ||
    Object.entries(fields).some(([k, v]) => v.trim() && !PREFILLED.has(k));
  return meaningful ? { savedAt: Date.now(), step, fields, files } : null;
}

const signature = (d: EventDraft | null) =>
  d
    ? JSON.stringify([
        d.step,
        d.fields,
        Object.entries(d.files).map(([k, f]) => [k, f.name, f.size, f.lastModified]),
      ])
    : "";

const savedTime = (at: number) =>
  new Date(at).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/**
 * The new-event wizard. Progress is saved in this browser as the organizer types (and on
 * "Save draft"), so leaving or refreshing doesn't lose it; an unfinished event is offered back
 * next time. The draft is removed once the event is created.
 */
/** A local "YYYY-MM-DDTHH:mm" value, `days` from today at the given hour. */
function localInput(days: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Wizard fields pre-filled from a template; the organizer still reviews every step. */
function fieldsFromTemplate(t: EventTemplate): Record<string, string> {
  const hackathon = (HACKATHON_TYPE_VALUES as readonly string[]).includes(t.category);
  // Starts tomorrow; registrations close after registrationDays, always before the end.
  const end = 1 + Math.max(1, t.durationDays);
  const closes = Math.min(t.registrationDays, end - 1);
  return {
    template: t.id,
    tagline: t.tagline,
    format: hackathon ? "hackathon" : t.category,
    category: t.category,
    mode: t.mode,
    participation: t.participation,
    teamMin: String(t.teamMin),
    teamMax: String(t.teamMax),
    approval: t.requireApproval ? "review" : "auto",
    startDate: localInput(1, 10),
    endDate: localInput(end, 18),
    registrationDeadline: localInput(closes, 23),
  };
}

export function NewHackathonWizard({
  orgId,
  userId,
  defaultEmail,
  templates = [],
}: {
  orgId: string;
  userId: string;
  defaultEmail: string;
  templates?: EventTemplate[];
}) {
  const draftKey = `${userId}:${orgId}`;
  const [found, setFound] = useState<EventDraft | null | undefined>(undefined);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [formKey, setFormKey] = useState(0);
  // Until a found draft is resumed or discarded, autosave would overwrite it, so it waits.
  const [decided, setDecided] = useState(false);

  useEffect(() => {
    let live = true;
    void loadEventDraft(draftKey).then((d) => {
      if (!live) return;
      setFound(d);
      if (!d) setDecided(true);
    });
    return () => {
      live = false;
    };
  }, [draftKey]);

  const chosen = templates.find((t) => t.id === draft?.fields.template);

  return (
    <div className="space-y-6">
      {templates.length && !(found && !decided) ? (
        <div className="border-line bg-ink-2 rounded-xl border p-5">
          <p className="text-paper text-sm font-semibold">
            {chosen ? `Template: ${chosen.name}` : "Start from a template"}
          </p>
          <p className="text-subtle mt-0.5 text-xs">
            {chosen
              ? `Rounds: ${chosen.rounds.join(" → ") || "one session"}. The wizard is pre-filled; review each step and change anything.`
              : "Pre-fills the format, team size, dates and approval, and sets up the rounds, submission forms and FAQs. Everything stays editable."}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setDraft({
                    savedAt: Date.now(),
                    step: 0,
                    fields: fieldsFromTemplate(t),
                    files: {},
                  });
                  setFormKey((k) => k + 1);
                  setDecided(true);
                }}
                className={cn(
                  "rounded-lg border p-3 text-left transition-colors",
                  chosen?.id === t.id
                    ? "border-orange bg-orange-soft"
                    : "border-line hover:border-line-strong hover:bg-ink-3",
                )}
              >
                <span className="text-paper block text-sm font-medium">{t.name}</span>
                <span className="text-subtle mt-1 block text-xs">{t.description}</span>
              </button>
            ))}
          </div>
          {chosen ? (
            <button
              type="button"
              className="text-orange mt-3 text-xs font-medium hover:underline"
              onClick={() => {
                setDraft(null);
                setFormKey((k) => k + 1);
              }}
            >
              Start without a template
            </button>
          ) : null}
        </div>
      ) : null}
      {found && !decided ? (
        <div className="border-orange/40 bg-orange-soft flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-4">
          <div>
            <p className="text-paper text-sm font-semibold">
              You have an unfinished event{found.fields.title ? `: ${found.fields.title}` : ""}
            </p>
            <p className="text-subtle mt-0.5 text-xs">
              Saved {savedTime(found.savedAt)} in this browser.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                void deleteEventDraft(draftKey);
                setFound(null);
                setDecided(true);
              }}
            >
              Start fresh
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => {
                setDraft(found);
                setFormKey((k) => k + 1);
                setDecided(true);
              }}
            >
              Continue where I left off
            </Button>
          </div>
        </div>
      ) : null}
      <WizardForm
        key={formKey}
        orgId={orgId}
        defaultEmail={defaultEmail}
        draft={draft}
        draftKey={draftKey}
        autosave={decided}
      />
    </div>
  );
}

function WizardForm({
  orgId,
  defaultEmail,
  draft,
  draftKey,
  autosave,
}: {
  orgId: string;
  defaultEmail: string;
  draft: EventDraft | null;
  draftKey: string;
  autosave: boolean;
}) {
  const d = draft?.fields ?? {};
  const [state, run, pending] = useActionState<FormState, FormData>(createHackathonAction, {});
  // A draft saved on the review step resumes on the step before it, which rebuilds the summary.
  const [step, setStep] = useState(draft ? Math.min(draft.step, STEPS.length - 2) : 0);
  // Nothing is pre-chosen: the organizer picks every option themselves.
  const [mode, setMode] = useState<Mode | null>((d.mode as Mode) || null);
  const [format, setFormat] = useState<EventFormat | "">((d.format as EventFormat) || "");
  const [type, setType] = useState<HackathonType | null>(
    (d.format === "hackathon" && (d.category as HackathonType)) || null,
  );
  const [participation, setParticipation] = useState<Participation | null>(
    (d.participation as Participation) || null,
  );
  const [approval, setApproval] = useState<Approval | null>((d.approval as Approval) || null);
  const [unlimited, setUnlimited] = useState(Boolean(d.unlimitedSeats));
  const [prizeCurrency, setPrizeCurrency] = useState(d.prizeCurrency ?? "");
  const [prizeAmount, setPrizeAmount] = useState(d.prizeAmount ?? "");
  const [savedAt, setSavedAt] = useState<number | null>(draft?.savedAt ?? null);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const lastSaved = useRef(signature(draft));
  const submitted = useRef(false);
  const [summary, setSummary] = useState<Record<string, string>>({});
  const [stepError, setStepError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  // Earliest allowed end / close time; set after mount so server and client markup match.
  const [minDate, setMinDate] = useState<string>();
  useEffect(() => setMinDate(toLocalInput(new Date())), []);
  // The chosen start and end bound the end and registration-close calendars.
  const [startAt, setStartAt] = useState(d.startDate ?? "");
  const [endAt, setEndAt] = useState(d.endDate ?? "");
  const later = (a?: string, b?: string) => (!a ? b : !b ? a : a > b ? a : b);

  const saveDraft = async (manual: boolean) => {
    const el = form.current;
    if (!el || submitted.current) return;
    const snap = snapshot(el, step);
    if (!snap) {
      if (manual) setSaveNote("Fill in something first.");
      return;
    }
    const sig = signature({ ...snap, savedAt: 0 });
    if (!manual && sig === lastSaved.current) return;
    if (await saveEventDraft(draftKey, snap)) {
      lastSaved.current = sig;
      setSavedAt(snap.savedAt);
      setSaveNote(null);
    } else if (manual) {
      setSaveNote("This browser blocked saving. Keep the tab open to finish.");
    }
  };

  // Autosave every few seconds while something changed, and when the tab is hidden.
  useEffect(() => {
    if (!autosave) return;
    const tick = () => void saveDraft(false);
    const timer = setInterval(tick, 2500);
    const onHide = () => document.visibilityState === "hidden" && tick();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
    };
    // saveDraft reads the latest step through its closure on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autosave, step]);

  // A failed create keeps the draft; leaving after a successful one (the redirect) clears it.
  useEffect(() => {
    if (state.error) submitted.current = false;
  }, [state]);
  useEffect(
    () => () => {
      if (submitted.current) void deleteEventDraft(draftKey);
    },
    [draftKey],
  );

  const next = () => {
    const data = new FormData(form.current!);
    const missing = requiredFor(step, data).find((name) => !filled(data, name));
    const problem = missing
      ? (MESSAGES[missing] ?? "Fill in every field to continue.")
      : problemIn(step, data);
    if (problem) {
      setStepError(problem);
      return;
    }
    setStepError(null);
    setSummary(
      Object.fromEntries(
        [...data.entries()].map(([k, v]) => [k, v instanceof File ? v.name : String(v)]),
      ),
    );
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step < STEPS.length - 1) return next();
    // Re-check every step: the summary may have been reached, then a field emptied.
    const data = new FormData(e.currentTarget);
    for (let i = 0; i < STEPS.length - 1; i++) {
      const missing = requiredFor(i, data).find((name) => !filled(data, name));
      const problem = missing ? MESSAGES[missing] : problemIn(i, data);
      if (problem) {
        setStep(i);
        setStepError(problem ?? "Fill in every field to continue.");
        return;
      }
    }
    submitted.current = true;
    startTransition(() => run(data));
  };

  const show = (i: number) => (i === step ? undefined : true);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <ol className="flex gap-2 overflow-x-auto lg:flex-col">
        {STEPS.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left whitespace-nowrap transition-colors",
                i === step ? "bg-ink-2" : "",
                i > step && "opacity-50",
              )}
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs",
                  i < step
                    ? "bg-success text-ink"
                    : i === step
                      ? "bg-orange text-ink"
                      : "border-line-strong text-subtle border",
                )}
              >
                {i < step ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span>
                <span className="text-paper block text-sm font-semibold">{s.title}</span>
                <span className="text-subtle hidden text-[11px] lg:block">{s.hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <form
        ref={form}
        onSubmit={onSubmit}
        noValidate
        className="border-line bg-ink-2 rounded-xl border p-6 sm:p-8"
      >
        <input type="hidden" name="orgId" value={orgId} />
        {d.template ? <input type="hidden" name="template" value={d.template} /> : null}

        <fieldset hidden={show(0)} className="space-y-5">
          <legend className="text-paper mb-2 text-base font-semibold">The basics</legend>
          <p className="text-subtle -mt-2 text-xs">Every field is required.</p>
          <Field label="Event name" htmlFor="title" required>
            <Input
              id="title"
              name="title"
              required
              minLength={3}
              maxLength={100}
              defaultValue={d.title}
              placeholder="Build for Bharat 2026"
            />
          </Field>
          <Field
            label="Tagline"
            htmlFor="tagline"
            required
            hint="One line under the title on the program page."
          >
            <Input
              id="tagline"
              name="tagline"
              required
              minLength={3}
              maxLength={140}
              defaultValue={d.tagline}
              placeholder="Ship AI that works for a billion people"
            />
          </Field>
          <Field label="Format" htmlFor="format" required>
            <Select
              id="format"
              name="format"
              value={format}
              onChange={(e) => {
                setFormat(e.target.value as EventFormat | "");
                // The hackathon type only applies to hackathons.
                setType(null);
                setStepError(null);
              }}
            >
              <option value="" disabled>
                Choose a format
              </option>
              {EVENT_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </Field>
          {format === "hackathon" ? (
            <ChoiceCards
              name="category"
              label="Type of hackathon"
              required
              choices={HACKATHON_TYPES}
              value={type}
              onChange={(v) => {
                setType(v);
                setStepError(null);
              }}
            />
          ) : format ? (
            <input type="hidden" name="category" value={format} />
          ) : null}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
            <ImageField
              name="logo"
              label="Logo"
              hint="Square."
              maxMB={1}
              initialFile={draft?.files.logo}
            />
            <ImageField
              name="banner"
              label="Banner"
              hint="Wide, around 1600 × 900. Shown on the event page and cards."
              maxMB={4}
              shape="wide"
              initialFile={draft?.files.banner}
            />
          </div>
        </fieldset>

        <fieldset hidden={show(1)} className="space-y-5">
          <legend className="text-paper mb-2 text-base font-semibold">Where it happens</legend>
          <LocationFields
            strict
            defaults={{
              country: d.country,
              region: d.region,
              cityName: d.cityName,
              venue: d.venue,
              onlinePlatform: d.onlinePlatform,
            }}
            mode={mode}
            onModeChange={(m) => {
              setMode(m);
              setStepError(null);
            }}
          />
          <div className="border-line border-t pt-5">
            <p className="text-paper mb-3 text-sm font-medium">Who can join</p>
            <AudienceFields
              defaults={{
                audience: d.audience === "country" ? "country" : "global",
                audienceCountry: d.audienceCountry,
              }}
            />
          </div>
        </fieldset>

        <fieldset hidden={show(2)} className="space-y-5">
          <legend className="text-paper mb-2 text-base font-semibold">When it runs</legend>
          <p className="text-subtle -mt-2 text-xs">Times are in India Standard Time.</p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Starts" htmlFor="startDate" required>
              <Input
                id="startDate"
                name="startDate"
                type="datetime-local"
                defaultValue={d.startDate}
                onChange={(e) => setStartAt(e.currentTarget.value)}
                required
              />
            </Field>
            <Field label="Ends" htmlFor="endDate" required>
              <Input
                id="endDate"
                name="endDate"
                type="datetime-local"
                min={later(minDate, startAt)}
                defaultValue={d.endDate}
                onChange={(e) => setEndAt(e.currentTarget.value)}
                required
              />
            </Field>
          </div>
          <Field
            label="Registrations close"
            htmlFor="registrationDeadline"
            required
            hint="Pick a day between the start and the end."
          >
            <Input
              id="registrationDeadline"
              name="registrationDeadline"
              type="datetime-local"
              min={later(minDate, startAt)}
              max={endAt || undefined}
              defaultValue={d.registrationDeadline}
              required
            />
          </Field>
          <DateCheck start="startDate" end="endDate" deadline="registrationDeadline" />
        </fieldset>

        <fieldset hidden={show(3)} className="space-y-6">
          <legend className="text-paper mb-2 text-base font-semibold">Who takes part</legend>
          {format === "hackathon" ? (
            <ChoiceCards
              name="participation"
              label="Participants"
              required
              columns={2}
              choices={PARTICIPATION}
              value={participation}
              onChange={(v) => {
                setParticipation(v);
                setStepError(null);
              }}
            />
          ) : null}
          {format === "hackathon" && participation === "team" ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Min team size" htmlFor="teamMin" required>
                <Input
                  id="teamMin"
                  name="teamMin"
                  type="number"
                  min={1}
                  max={10}
                  defaultValue={d.teamMin || "1"}
                  required
                />
              </Field>
              <Field label="Max team size" htmlFor="teamMax" required>
                <Input
                  id="teamMax"
                  name="teamMax"
                  type="number"
                  min={1}
                  max={10}
                  defaultValue={d.teamMax}
                  required
                />
              </Field>
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Seat limit" htmlFor="capacity" required={!unlimited}>
              <Input
                id="capacity"
                name="capacity"
                type="number"
                min={1}
                max={1000000}
                required={!unlimited}
                disabled={unlimited}
                defaultValue={d.capacity}
                placeholder={unlimited ? "No limit" : "e.g. 500"}
              />
              <div className="mt-2.5">
                <Checkbox
                  name="unlimitedSeats"
                  label="No seat limit"
                  checked={unlimited}
                  onChange={(e) => {
                    const on = e.currentTarget.checked;
                    setUnlimited(on);
                    // Ticking "No seat limit" clears any number already typed.
                    const seats = form.current?.elements.namedItem("capacity");
                    if (on && seats instanceof HTMLInputElement) seats.value = "";
                  }}
                />
              </div>
            </Field>
          </div>
          {format === "hackathon" ? (
            <section className="border-line space-y-4 rounded-xl border p-4">
              <Field
                label="Prize pool"
                htmlFor="prizeAmount"
                required
                hint="Total cash prizes, 0 if there's no cash. Once published it can only go up."
              >
                <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
                  <Select
                    id="prizeCurrency"
                    name="prizeCurrency"
                    aria-label="Currency"
                    value={prizeCurrency}
                    onChange={(e) => setPrizeCurrency(e.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Currency
                    </option>
                    {PRIZE_CURRENCIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                  <Input
                    id="prizeAmount"
                    name="prizeAmount"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={PRIZE_POOL_MAX}
                    step={1}
                    required
                    placeholder="200000"
                    value={prizeAmount}
                    onChange={(e) => setPrizeAmount(e.target.value)}
                  />
                </div>
              </Field>
              {prizeCurrency && /^\d+$/.test(prizeAmount) ? (
                <PrizeBuilder
                  currency={prizeCurrency}
                  total={Number(prizeAmount)}
                  initial={{ split: d.prizeSplit, prizes: readPlan(d.prizes) }}
                />
              ) : (
                <p className="text-subtle text-xs">
                  Set the currency and the pool to choose how it&apos;s shared and add custom
                  prizes.
                </p>
              )}
            </section>
          ) : null}
          <Field label="Support email" htmlFor="contactEmail" required>
            <Input
              id="contactEmail"
              name="contactEmail"
              type="email"
              required
              defaultValue={d.contactEmail ?? defaultEmail}
            />
          </Field>
          <ChoiceCards
            name="approval"
            label="Registrations"
            required
            columns={2}
            choices={APPROVAL}
            value={approval}
            onChange={(v) => {
              setApproval(v);
              setStepError(null);
            }}
          />
        </fieldset>

        <fieldset hidden={show(4)} className="space-y-5">
          <legend className="text-paper mb-2 text-base font-semibold">Ready to create</legend>
          <dl className="border-line divide-line divide-y rounded-xl border">
            {[
              ["Name", summary.title],
              [
                "Format",
                summary.format === "hackathon"
                  ? `Hackathon · ${TYPE_LABEL[summary.category] ?? "—"}`
                  : (CATEGORY_LABELS[summary.category as keyof typeof CATEGORY_LABELS] ?? "—"),
              ],
              ["Logo", summary.logo || "—"],
              ["Banner", summary.banner || "—"],
              ["Mode", MODES.find((m) => m.value === summary.mode)?.label ?? "—"],
              ...(summary.mode === "online" || summary.mode === "hybrid"
                ? [["Platform", summary.onlinePlatform || "—"]]
                : []),
              ...(summary.mode === "offline" || summary.mode === "hybrid"
                ? [
                    [
                      "Where",
                      // A city-state (Berlin, Berlin) is shown once.
                      [
                        ...new Set(
                          [
                            summary.venue,
                            summary.cityName,
                            summary.region,
                            countryName(summary.country),
                          ].filter(Boolean),
                        ),
                      ].join(", ") || "—",
                    ],
                  ]
                : []),
              ["Starts", summary.startDate?.replace("T", " ")],
              ["Ends", summary.endDate?.replace("T", " ")],
              ["Registrations close", summary.registrationDeadline?.replace("T", " ")],
              [
                "Participation",
                summary.format === "hackathon" && summary.participation === "team"
                  ? `Teams of ${summary.teamMin}–${summary.teamMax}`
                  : "Individuals",
              ],
              ["Seats", summary.unlimitedSeats ? "No limit" : summary.capacity || "—"],
              ...(summary.format === "hackathon"
                ? [
                    ["Prize pool", prizeSummary(summary.prizeAmount, summary.prizeCurrency)],
                    ["Prizes", prizeLines(summary.prizes, summary.prizeCurrency) || "—"],
                  ]
                : []),
              ["Support email", summary.contactEmail || "—"],
              [
                "Registrations",
                summary.approval === "review" ? "Reviewed one by one" : "Accepted automatically",
              ],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm">
                <dt className="text-subtle">{k}</dt>
                <dd className="text-paper text-right">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted text-sm">
            It starts as a <strong className="text-paper">draft</strong> with a registration phase,
            and a final submission round with standard questions. Edit everything, then submit it
            for review. It&apos;s listed once the Spaces team approves it.
          </p>
        </fieldset>

        {stepError || state.error ? (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300"
          >
            {stepError ?? state.error}
          </p>
        ) : null}

        <div className="border-line mt-8 flex items-center justify-between border-t pt-6">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
          >
            <ArrowLeft className="size-3.5" /> Back
          </Button>
          <div className="mr-3 ml-auto flex items-center gap-3">
            <span className="text-subtle hidden text-xs sm:inline" aria-live="polite">
              {saveNote ?? (savedAt ? `Draft saved ${savedTime(savedAt)}` : "")}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void saveDraft(true)}
              disabled={pending}
            >
              <Save className="size-3.5" /> Save draft
            </Button>
          </div>
          {step < STEPS.length - 1 ? (
            // Distinct keys: reusing one <button> and flipping it to type="submit" mid-click
            // would submit the form before the review step is shown.
            <Button key="next" type="button" variant="primary" onClick={next}>
              Continue <ArrowRight className="size-3.5" />
            </Button>
          ) : (
            <Button key="submit" type="submit" variant="accent" disabled={pending}>
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : null} Create draft
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
