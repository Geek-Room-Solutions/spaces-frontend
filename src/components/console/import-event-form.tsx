"use client";

import { ArrowLeft, ArrowRight, ClipboardList, Download, Loader2, UserPlus } from "lucide-react";
import { startTransition, useActionState, useRef, useState, type FormEvent } from "react";

import { importEventAction } from "@/app/(console)/organizer/actions";
import type { FormState } from "@/components/forms/action-form";
import { Button } from "@/components/ui/button";
import {
  EVENT_FORMATS,
  HACKATHON_TYPES,
  type EventFormat,
  type HackathonType,
} from "@/lib/location";
import { cn } from "@/lib/utils";

import { ChoiceCards } from "./choice-cards";
import { ImageField } from "./image-field";
import { LocationFields, type Mode } from "./location-fields";
import { Checkbox, Field, Input, Select, Textarea } from "./ui";
import { DateCheck } from "./date-check";

type Entry = "registration" | "form";
type Participation = "team" | "individual";

const PARTICIPATION = [
  { value: "team", label: "Teams", hint: "People take part in teams" },
  { value: "individual", label: "Individuals", hint: "Everyone takes part alone" },
] as const;

const ENTRY: { value: Entry; title: string; text: string; Icon: typeof UserPlus }[] = [
  {
    value: "registration",
    title: "Start registration",
    text: "Anyone can register on Geek Space with their profile and team. You review, email and check them in from the console.",
    Icon: UserPlus,
  },
  {
    value: "form",
    title: "Registration + a form",
    text: "People register, then fill the entry form on their dashboard (one response per team, editable while open). You build its questions next.",
    Icon: ClipboardList,
  },
];

/**
 * Imports an event that's already announced elsewhere, in two steps: its details, then how
 * people take part here. The draft stays unlisted until it's published.
 */
export function ImportEventForm({ orgId, defaultEmail }: { orgId: string; defaultEmail: string }) {
  const [state, run, pending] = useActionState<FormState, FormData>(importEventAction, {});
  const form = useRef<HTMLFormElement>(null);
  const details = useRef<HTMLFieldSetElement>(null);
  const [step, setStep] = useState<0 | 1>(0);
  const [format, setFormat] = useState<EventFormat | "">("");
  const [type, setType] = useState<HackathonType | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [participation, setParticipation] = useState<Participation | null>(null);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [unlimited, setUnlimited] = useState(true);
  const [stepError, setStepError] = useState<string | null>(null);
  const hackathon = format === "hackathon";

  /** Step one is complete: the browser's checks plus the choices that aren't inputs. */
  const detailsProblem = (): string | null => {
    const fields = details.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input, textarea, select",
    );
    for (const el of fields ?? []) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return "Fill in the highlighted field to continue.";
      }
    }
    if (!format) return "Choose the format.";
    if (hackathon && !type) return "Choose the type of hackathon.";
    if (!mode) return "Choose how it runs.";
    if (hackathon && !participation) return "Choose who takes part.";
    return null;
  };

  const next = () => {
    const problem = detailsProblem();
    setStepError(problem);
    if (problem) return;
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === 0) return next();
    if (!entry) return setStepError("Choose how people take part.");
    setStepError(null);
    const data = new FormData(e.currentTarget);
    startTransition(() => run(data));
  };

  const error = stepError ?? state.error;

  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      noValidate
      className="border-line bg-ink-2 rounded-xl border p-6 sm:p-8"
    >
      <input type="hidden" name="orgId" value={orgId} />

      <ol className="mb-8 flex items-center gap-3 text-sm" aria-label="Steps">
        {["Event details", "How people take part"].map((label, i) => (
          <li key={label} className="flex items-center gap-3">
            {i > 0 ? <span className="bg-line h-px w-8" aria-hidden="true" /> : null}
            <span
              aria-current={step === i ? "step" : undefined}
              className={cn(
                "flex items-center gap-2",
                step === i ? "text-paper font-semibold" : "text-subtle",
              )}
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full text-xs tabular-nums",
                  step === i ? "bg-orange text-white" : "bg-ink-3",
                )}
              >
                {i + 1}
              </span>
              {label}
            </span>
          </li>
        ))}
      </ol>

      <fieldset ref={details} hidden={step !== 0} className="space-y-6">
        <legend className="sr-only">Event details</legend>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Event name" htmlFor="title" required className="sm:col-span-2">
            <Input
              id="title"
              name="title"
              required
              minLength={3}
              maxLength={100}
              placeholder="HackSmart 2.0"
            />
          </Field>
          <Field label="Tagline" htmlFor="tagline" hint="One line under the title.">
            <Input
              id="tagline"
              name="tagline"
              maxLength={140}
              placeholder="An opportunity to reimagine mobility"
            />
          </Field>
          <Field
            label="Organized by"
            htmlFor="organizerLabel"
            hint="Shown as the organizer, e.g. with a partner. Leave empty to show your organization."
          >
            <Input
              id="organizerLabel"
              name="organizerLabel"
              maxLength={80}
              placeholder="Battery Smart × Geek Room"
            />
          </Field>
        </div>

        <Field label="Format" htmlFor="format" required>
          <Select
            id="format"
            value={format}
            onChange={(e) => {
              setFormat(e.target.value as EventFormat | "");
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
        {hackathon ? (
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

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          <ImageField
            name="banner"
            label="Banner"
            hint="Wide, around 1600 × 900. Shown on the event page, cards and the form."
            maxMB={4}
            shape="wide"
          />
          <ImageField
            name="logo"
            label="Poster or logo"
            hint="Optional. Square."
            maxMB={1}
            required={false}
          />
        </div>

        <div className="border-line border-t pt-6">
          <p className="text-paper mb-3 text-sm font-semibold">Where it happens</p>
          <LocationFields
            platformOptional
            mode={mode}
            onModeChange={(m) => {
              setMode(m);
              setStepError(null);
            }}
          />
        </div>

        <div className="border-line space-y-5 border-t pt-6">
          <div>
            <p className="text-paper text-sm font-semibold">When it runs</p>
            <p className="text-subtle mt-0.5 text-xs">
              India Standard Time. An event that has already started can be imported too.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Field label="Starts" htmlFor="startDate" required>
              <Input id="startDate" name="startDate" type="datetime-local" required />
            </Field>
            <Field label="Ends" htmlFor="endDate" required>
              <Input id="endDate" name="endDate" type="datetime-local" required />
            </Field>
            <Field
              label="Entries close"
              htmlFor="closesAt"
              required
              hint="Registrations and the entry form close at this time. It can be before the event starts."
            >
              <Input id="closesAt" name="closesAt" type="datetime-local" required />
            </Field>
          </div>
          <DateCheck start="startDate" end="endDate" />
        </div>

        {hackathon ? (
          <div className="border-line space-y-5 border-t pt-6">
            <ChoiceCards
              name="participation"
              label="Who takes part"
              required
              columns={2}
              choices={PARTICIPATION}
              value={participation}
              onChange={(v) => {
                setParticipation(v);
                setStepError(null);
              }}
            />
            {participation === "team" ? (
              <div className="grid grid-cols-2 gap-5">
                <Field label="Min team size" htmlFor="teamMin" required>
                  <Input
                    id="teamMin"
                    name="teamMin"
                    type="number"
                    min={1}
                    max={10}
                    defaultValue="1"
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
                    defaultValue="4"
                    required
                  />
                </Field>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="border-line grid grid-cols-1 gap-5 border-t pt-6 sm:grid-cols-2">
          <Field label="Prize pool" htmlFor="prizePool" hint="As it should read, e.g. ₹1,00,000.">
            <Input id="prizePool" name="prizePool" maxLength={60} placeholder="₹1,00,000" />
          </Field>
          <Field label="Support email" htmlFor="contactEmail">
            <Input
              id="contactEmail"
              name="contactEmail"
              type="email"
              maxLength={254}
              defaultValue={defaultEmail}
            />
          </Field>
          <Field
            label="About"
            htmlFor="about"
            className="sm:col-span-2"
            hint="Paste the event description. Blank lines start a new paragraph; **bold** and [links](https://…) work."
          >
            <Textarea id="about" name="about" rows={10} maxLength={10000} />
          </Field>
        </div>
      </fieldset>

      <fieldset hidden={step !== 1} className="space-y-6">
        <legend className="text-paper text-base font-semibold">How should people take part?</legend>
        <p className="text-subtle -mt-3 text-sm">You can change this later, until someone joins.</p>
        <div
          role="radiogroup"
          aria-label="How people take part"
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
        >
          {ENTRY.map(({ value, title, text, Icon }) => {
            const on = entry === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setEntry(value);
                  setStepError(null);
                }}
                className={cn(
                  "flex items-start gap-4 rounded-xl border p-5 text-left transition-colors",
                  on ? "border-orange bg-orange-soft" : "border-line-strong hover:border-paper/40",
                )}
              >
                <span
                  className={cn(
                    "grid size-11 shrink-0 place-items-center rounded-xl",
                    on ? "bg-orange text-white" : "bg-ink-3 text-paper",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="text-paper block text-[15px] font-semibold">{title}</span>
                  <span className="text-subtle mt-1 block text-[13px] leading-relaxed">{text}</span>
                </span>
              </button>
            );
          })}
        </div>
        {entry ? <input type="hidden" name="entryMode" value={entry} /> : null}

        {entry ? (
          <div className="border-line grid grid-cols-1 gap-5 border-t pt-6 sm:grid-cols-2">
            <Field label="Seat limit" htmlFor="capacity" hint="Leave empty for no limit.">
              <Input
                id="capacity"
                name="capacity"
                type="number"
                min={1}
                max={1000000}
                disabled={unlimited}
                placeholder={unlimited ? "No limit" : "e.g. 500"}
              />
              <div className="mt-2.5">
                <Checkbox
                  label="No seat limit"
                  checked={unlimited}
                  onChange={(e) => {
                    const on = e.currentTarget.checked;
                    setUnlimited(on);
                    const seats = form.current?.elements.namedItem("capacity");
                    if (on && seats instanceof HTMLInputElement) seats.value = "";
                  }}
                />
              </div>
            </Field>
            <div>
              <p className="text-paper text-sm font-medium">Approvals</p>
              <div className="mt-2">
                <Checkbox
                  name="approval"
                  value="review"
                  label="Review each registration"
                  hint="You approve people in Participants before they're in."
                />
              </div>
            </div>
          </div>
        ) : null}
        {entry === "form" ? (
          <p className="bg-ink-3/50 text-muted mt-5 rounded-xl px-4 py-3 text-sm leading-relaxed">
            The registration phase becomes a round with an empty &ldquo;Submission form&rdquo;; next
            you&apos;ll add its questions. The event stays a draft until you publish it, so nobody
            sees the form before it&apos;s ready.
          </p>
        ) : null}
      </fieldset>

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-500 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}

      <div className="border-line mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        {step === 1 ? (
          <Button type="button" variant="ghost" onClick={() => setStep(0)} disabled={pending}>
            <ArrowLeft className="size-4" /> Back to details
          </Button>
        ) : (
          <span />
        )}
        {step === 0 ? (
          <Button type="submit" variant="accent">
            Continue <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button type="submit" variant="accent" disabled={pending || !entry}>
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            {entry === "form" ? "Import and build the form" : "Import event"}
          </Button>
        )}
      </div>
    </form>
  );
}
