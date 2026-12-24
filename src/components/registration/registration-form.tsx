"use client";

import { Check, Info, Loader2, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  registerAction,
  type RegisterState,
} from "@/app/(site)/hackathons/[slug]/register/actions";
import {
  errorClass,
  fieldClass,
  labelClass,
  QuestionField,
  type QuestionView,
} from "@/components/forms/question-field";
import { PhoneInput } from "@/components/forms/phone-input";
import { Button } from "@/components/ui/button";
import { COUNTRIES } from "@/lib/countries";
import { graduationYears } from "@/lib/profile";
import { profileLinkFor, visibleQuestions, type ProfileLinks } from "@/lib/registration-logic";
import { GlassSelect } from "@/components/ui/glass-select";
import { cn } from "@/lib/utils";
import { GENDERS, PARTICIPANT_ROLES } from "@/lib/validation/registration";
import type { ParticipantRole } from "@/types/program";

type TeamMode = "solo" | "create" | "join";

const input = cn(fieldClass, "mt-2");

function FieldError({ errors }: { errors?: string[] }) {
  return errors?.length ? <p className={errorClass}>{errors[0]}</p> : null;
}

const invalid = (errors?: string[]) => (errors?.length ? true : undefined);

/** A short aside after a label, like "(for event-day updates)". */
function Note({ children }: { children: ReactNode }) {
  return <span className="text-subtle font-normal">({children})</span>;
}

/** One step of the form: numbered card with a title and an optional line under it. */
function Step({
  n,
  title,
  hint,
  children,
}: {
  n: number;
  title: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="surface rounded-[28px] p-6 sm:p-8">
      <div className="flex items-start gap-3.5">
        <span className="bg-paper text-ink grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold">
          {n}
        </span>
        <div className="min-w-0">
          <h2 className="text-paper text-xl font-semibold tracking-[-0.025em]">{title}</h2>
          {hint ? <p className="text-muted mt-1 text-sm leading-relaxed">{hint}</p> : null}
        </div>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

const TEAM_OPTIONS: { value: TeamMode; label: string; hint: string; Icon: typeof Users }[] = [
  // No "go solo" in team events: building alone is a team of one, and teammates can join it
  // with its invite code until registrations close.
  {
    value: "create",
    label: "Create a team",
    hint: "Just you, or invite teammates with a code",
    Icon: UserPlus,
  },
  { value: "join", label: "Join a team", hint: "Use your teammate's code", Icon: Users },
];

/** Marks a detail the API requires, like a required custom question. */
function Required() {
  return (
    <span aria-hidden="true" className="text-orange">
      *
    </span>
  );
}

export function RegistrationForm({
  programSlug,
  programTitle,
  maxTeamSize,
  minTeamSize = 1,
  teams = true,
  inviteCode,
  requireApproval = false,
  hasRules = true,
  questions = [],
  roles,
  user,
}: {
  programSlug: string;
  programTitle: string;
  maxTeamSize: number;
  minTeamSize?: number;
  /** False for individual-participation programs. */
  teams?: boolean;
  /** Prefills "Join a team" when the builder arrives from an email invite. */
  inviteCode?: string;
  requireApproval?: boolean;
  /** Whether the program page has a Rules section to link to. */
  hasRules?: boolean;
  questions?: QuestionView[];
  /** Roles the program accepts; all of them when omitted. */
  roles?: ParticipantRole[];
  user: {
    name: string;
    email: string;
    role?: ParticipantRole | null;
    organisation?: string | null;
    country?: string | null;
    gender?: string | null;
    phone?: string | null;
    graduationYear?: number | null;
    jobTitle?: string | null;
    experienceYears?: number | null;
    /** Saved profile links, filled into matching link questions. */
    links?: ProfileLinks;
  };
}) {
  const roleOptions = PARTICIPANT_ROLES.filter((r) => !roles || roles.includes(r.value));
  const [role, setRole] = useState<string>(
    user.role && roleOptions.some((r) => r.value === user.role) ? user.role : "",
  );
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerAction, {});
  const [teamMode, setTeamMode] = useState<TeamMode>(
    !teams ? "solo" : inviteCode ? "join" : "create",
  );
  const formRef = useRef<HTMLFormElement>(null);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  const [draftFields, setDraftFields] = useState<Record<string, string>>({});
  const [draftReady, setDraftReady] = useState(false);
  const [draftRevision, setDraftRevision] = useState(0);
  const [draftStatus, setDraftStatus] = useState("Loading saved draft…");
  const [remind, setRemind] = useState(false);
  const draftUrl = `/api/v1/programs/${encodeURIComponent(programSlug)}/registration-draft`;
  // Answers to the organisers' questions, so conditional ones appear as soon as they apply.
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const answer = (id: string) => (value: string) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    setDraftRevision((n) => n + 1);
  };
  const asked = visibleQuestions(questions, role, answers);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(draftUrl, {
      cache: "no-store",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Draft unavailable");
        const { draft } = await response.json();
        if (draft) {
          setDraftFields(draft.fields);
          setRemind(Boolean(draft.reminderPermission));
          setAnswers(
            Object.fromEntries(
              Object.entries(draft.fields as Record<string, string>)
                .filter(([k]) => k.startsWith("q_"))
                .map(([k, v]) => [k.slice(2), v]),
            ),
          );
          if (draft.fields.role) setRole(draft.fields.role);
          // Older drafts may say "solo": that is a team of one now.
          if (teams && ["solo", "create", "join"].includes(draft.fields.teamMode))
            setTeamMode(draft.fields.teamMode === "solo" ? "create" : draft.fields.teamMode);
          setDraftStatus("Saved draft restored. This is not a completed registration.");
        } else setDraftStatus("Your progress is saved privately after you make a change.");
        setDraftReady(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDraftStatus("Could not load your draft. You can still complete registration.");
          setDraftReady(true);
        }
      });
    return () => controller.abort();
  }, [draftUrl, teams]);

  useEffect(() => {
    if (!draftReady || !draftRevision || pending) return;
    let active = true;
    const timer = setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      const fields: Record<string, string> = {};
      for (const [key, value] of new FormData(form)) {
        if (
          typeof value === "string" &&
          ([
            "role",
            "organisation",
            "country",
            "graduationYear",
            "jobTitle",
            "experienceYears",
            "gender",
            "phone",
            "teamMode",
            "teamName",
            "motivation",
          ].includes(key) ||
            key.startsWith("q_"))
        )
          fields[key] = value;
      }
      const body = JSON.stringify({ fields, reminderPermission: remind });
      if (new TextEncoder().encode(body).byteLength > 16384) {
        setDraftStatus("Draft is too large to save. You can still complete registration.");
        return;
      }
      setDraftStatus("Saving draft…");
      // Serialize writes so a slow older request cannot overwrite a newer choice.
      writeQueue.current = writeQueue.current
        .catch(() => {})
        .then(async () => {
          try {
            const response = await fetch(draftUrl, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body,
            });
            if (!response.ok) throw new Error("Draft save failed");
            if (active)
              setDraftStatus("Draft saved. Registration is not complete until you submit.");
          } catch {
            if (active)
              setDraftStatus("Draft could not be saved. You can still complete registration.");
          }
        });
    }, 1200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draftReady, draftRevision, draftUrl, pending, remind, role, teamMode]);

  const errors = state.fieldErrors;
  // Steps are numbered in the order they appear, so skipped ones leave no gap.
  let step = 0;
  const next = () => ++step;

  // Submit through a transition instead of `action={...}` so React doesn't reset
  // the form (and wipe what the builder typed) when validation fails.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={() => setDraftRevision((n) => n + 1)}
      noValidate
      // A flex gap, not space-y: the steps sit in a `display: contents` fieldset, which
      // space-y can't reach, so they would touch.
      className="flex flex-col gap-4"
    >
      <p role="status" className="text-subtle text-sm">
        {draftStatus}
      </p>
      <p className="text-subtle text-sm">
        Drafts are saved to your account for 30 days. Team invite codes and the agreement checkbox
        are not saved in drafts.
      </p>
      <label className="text-muted flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        {/* Not named: it never posts with the registration, only with the draft. */}
        <input
          type="checkbox"
          checked={remind}
          disabled={!draftReady}
          onChange={(e) => setRemind(e.target.checked)}
          className="accent-orange mt-0.5 size-[18px] shrink-0 cursor-pointer"
        />
        <span>Email me a weekly reminder to finish if I leave before registering.</span>
      </label>
      <fieldset key={draftReady ? "ready" : "loading"} disabled={!draftReady} className="contents">
        <input type="hidden" name="programSlug" value={programSlug} />
        <input type="hidden" name="teamMode" value={teamMode} />

        <Step n={next()} title="Your details" hint="From your account; edit the rest if needed.">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="reg-name">
                Name
              </label>
              <input id="reg-name" value={user.name} disabled className={input} />
            </div>
            <div>
              <label className={labelClass} htmlFor="reg-email">
                Email
              </label>
              <input id="reg-email" value={user.email} disabled className={input} />
            </div>
            <div>
              <label className={labelClass} htmlFor="role">
                I am a <Required />
              </label>
              <GlassSelect
                className="mt-2"
                id="role"
                name="role"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                aria-invalid={invalid(errors?.role)}
              >
                <option value="" disabled>
                  Select one
                </option>
                {roleOptions.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </GlassSelect>
              <FieldError errors={errors?.role} />
              {roles ? (
                <p className="text-subtle mt-1.5 text-[13px]">
                  This program is open to {roleOptions.map((r) => r.label.toLowerCase()).join(", ")}
                  .
                </p>
              ) : null}
            </div>
            <div>
              <label className={labelClass} htmlFor="organisation">
                {role === "student"
                  ? "College / University"
                  : role === "professional"
                    ? "Company"
                    : "College / Company"}{" "}
                <Required />
              </label>
              <input
                id="organisation"
                name="organisation"
                required
                defaultValue={draftFields.organisation ?? user.organisation ?? ""}
                autoComplete="organization"
                aria-invalid={invalid(errors?.organisation)}
                className={input}
              />
              <FieldError errors={errors?.organisation} />
            </div>
            <div>
              <label className={labelClass} htmlFor="country">
                Country you&apos;re based in <Required />
              </label>
              <GlassSelect
                className="mt-2"
                id="country"
                name="country"
                required
                searchable
                defaultValue={draftFields.country ?? user.country ?? ""}
                aria-invalid={invalid(errors?.country)}
              >
                <option value="">Select country</option>
                {COUNTRIES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </GlassSelect>
              <FieldError errors={errors?.country} />
            </div>
            {role === "student" ? (
              <div className="animate-[fade-up_0.4s_var(--ease-out-expo)_both]">
                <label className={labelClass} htmlFor="graduationYear">
                  Year you graduate <Required />
                </label>
                <GlassSelect
                  className="mt-2"
                  id="graduationYear"
                  name="graduationYear"
                  required
                  defaultValue={draftFields.graduationYear ?? user.graduationYear ?? ""}
                  aria-invalid={invalid(errors?.graduationYear)}
                >
                  <option value="">Select year</option>
                  {graduationYears().map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </GlassSelect>
                <FieldError errors={errors?.graduationYear} />
              </div>
            ) : null}
            {role === "professional" ? (
              <>
                <div className="animate-[fade-up_0.4s_var(--ease-out-expo)_both]">
                  <label className={labelClass} htmlFor="jobTitle">
                    Designation <Required />
                  </label>
                  <input
                    id="jobTitle"
                    name="jobTitle"
                    required
                    defaultValue={draftFields.jobTitle ?? user.jobTitle ?? ""}
                    maxLength={80}
                    autoComplete="organization-title"
                    placeholder="e.g. Backend Engineer"
                    aria-invalid={invalid(errors?.jobTitle)}
                    className={input}
                  />
                  <FieldError errors={errors?.jobTitle} />
                </div>
                <div className="animate-[fade-up_0.4s_var(--ease-out-expo)_both]">
                  <label className={labelClass} htmlFor="experienceYears">
                    Years of experience <Required />
                  </label>
                  <input
                    id="experienceYears"
                    name="experienceYears"
                    required
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={60}
                    step={1}
                    defaultValue={draftFields.experienceYears ?? user.experienceYears ?? ""}
                    placeholder="e.g. 3"
                    aria-invalid={invalid(errors?.experienceYears)}
                    className={input}
                  />
                  <FieldError errors={errors?.experienceYears} />
                </div>
              </>
            ) : null}
            <div>
              <label className={labelClass} htmlFor="gender">
                Gender <Required />
              </label>
              <GlassSelect
                className="mt-2"
                id="gender"
                name="gender"
                required
                defaultValue={draftFields.gender ?? user.gender ?? ""}
                aria-invalid={invalid(errors?.gender)}
              >
                <option value="" disabled>
                  Select one
                </option>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </GlassSelect>
              <FieldError errors={errors?.gender} />
            </div>
            <div>
              <label className={labelClass} htmlFor="phone">
                Phone <Required /> <Note>for event-day updates</Note>
              </label>
              <PhoneInput
                id="phone"
                required
                defaultValue={draftFields.phone ?? user.phone}
                defaultCountry={user.country}
                invalid={!!invalid(errors?.phone)}
              />
              <FieldError errors={errors?.phone} />
            </div>
          </div>
        </Step>

        {teams ? (
          <Step
            n={next()}
            title="Team"
            hint={
              <>
                {minTeamSize > 1
                  ? `Teams need ${minTeamSize}–${maxTeamSize} members by the first submission.`
                  : `Teams can have up to ${maxTeamSize} members.`}{" "}
                You can invite teammates from your dashboard until registrations close, when teams
                lock.
              </>
            }
          >
            <div
              role="radiogroup"
              aria-label="Team option"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {TEAM_OPTIONS.map(({ value, label, hint, Icon }) => {
                const on = teamMode === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => {
                      setTeamMode(value);
                      setDraftRevision((n) => n + 1);
                    }}
                    className={cn(
                      // Top-aligned, so every card's icon and title line up whatever its hint's length.
                      "relative flex flex-col items-start rounded-[20px] border p-4 text-left transition-[border-color,background-color,box-shadow] duration-300",
                      on
                        ? "border-orange bg-orange-soft ring-orange/15 ring-4"
                        : "border-line-strong hover:border-paper/30 hover:bg-ink-3/50",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-xl transition-colors",
                        on ? "bg-orange text-white" : "bg-ink-3 text-paper",
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="text-paper mt-3 block text-sm font-semibold">{label}</span>
                    <span className="text-subtle mt-0.5 block text-[13px]">{hint}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "bg-orange absolute top-4 right-4 grid size-5 place-items-center rounded-full text-white transition-[opacity,transform] duration-300",
                        on ? "scale-100 opacity-100" : "scale-50 opacity-0",
                      )}
                    >
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>

            {teamMode === "create" ? (
              <div className="mt-5 animate-[fade-up_0.4s_var(--ease-out-expo)_both]">
                <label className={labelClass} htmlFor="teamName">
                  Team name
                </label>
                <p className="text-subtle -mt-1 mb-2 text-[13px]">
                  Building alone? You&apos;re a team of one. Your team is as big as the people you
                  add.
                </p>
                <input
                  id="teamName"
                  name="teamName"
                  defaultValue={draftFields.teamName ?? ""}
                  maxLength={40}
                  placeholder="e.g. Null Pointers"
                  aria-invalid={invalid(errors?.teamName)}
                  className={input}
                />
                <FieldError errors={errors?.teamName} />
              </div>
            ) : null}
            {teamMode === "join" ? (
              <div className="mt-5 animate-[fade-up_0.4s_var(--ease-out-expo)_both]">
                <label className={labelClass} htmlFor="inviteCode">
                  Invite code
                </label>
                <input
                  id="inviteCode"
                  name="inviteCode"
                  defaultValue={inviteCode}
                  maxLength={6}
                  placeholder="ABC123"
                  autoComplete="off"
                  aria-invalid={invalid(errors?.inviteCode)}
                  className={cn(input, "font-mono tracking-[0.3em] uppercase")}
                />
                <FieldError errors={errors?.inviteCode} />
              </div>
            ) : null}
          </Step>
        ) : null}

        {asked.size ? (
          <Step n={next()} title="A few more questions" hint="Asked by the organisers.">
            <div className="space-y-5">
              {/* Conditional questions appear (and vanish) with the answers they depend on. */}
              {questions
                .filter((q) => asked.has(q.id))
                .map((q) => (
                  <div
                    key={q.id}
                    className={
                      q.showIf ? "animate-[fade-up_0.4s_var(--ease-out-expo)_both]" : undefined
                    }
                  >
                    <QuestionField
                      question={q}
                      defaultValue={
                        answers[q.id] ??
                        draftFields[`q_${q.id}`] ??
                        profileLinkFor(q, user.links ?? {})
                      }
                      onAnswer={answer(q.id)}
                    />
                  </div>
                ))}
            </div>
          </Step>
        ) : null}

        <Step n={next()} title="Confirm">
          <label className="bg-ink-3/50 text-muted flex cursor-pointer items-start gap-3 rounded-2xl p-4 text-sm leading-relaxed">
            <input
              type="checkbox"
              name="acceptRules"
              required
              aria-invalid={invalid(errors?.acceptRules)}
              className="accent-orange mt-0.5 size-[18px] shrink-0 cursor-pointer"
            />
            <span>
              I&apos;ve read the{" "}
              <Link
                href={`/hackathons/${programSlug}${hasRules ? "#rules" : ""}`}
                target="_blank"
                className="text-orange font-medium underline-offset-4 hover:underline"
              >
                {hasRules ? `rules of ${programTitle}` : `${programTitle} program page`}
              </Link>
              , agree to the{" "}
              <Link
                href="/legal/terms-and-conditions"
                className="text-orange font-medium underline-offset-4 hover:underline"
              >
                terms and code of conduct
              </Link>
              , and agree to get emails from {programTitle} about my registration, updates,
              announcements and results.
            </span>
          </label>
          <FieldError errors={errors?.acceptRules} />
        </Step>

        {requireApproval ? (
          <p className="bg-teal-soft text-paper flex items-start gap-2.5 rounded-[20px] px-4 py-3.5 text-sm leading-relaxed">
            <Info className="text-teal mt-0.5 size-4 shrink-0" />
            The organisers review every registration. You&apos;ll see your status on the program
            dashboard once they&apos;ve had a look.
          </p>
        ) : null}

        {state.error ? (
          <p
            role="alert"
            className="animate-[fade-up_0.35s_var(--ease-out-expo)_both] rounded-[20px] border border-red-500/25 bg-red-500/10 px-4 py-3.5 text-sm text-red-700 dark:text-red-300"
          >
            {state.error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse items-stretch gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-subtle text-center text-[13px] sm:text-left">
            You can manage your team later from My Programs.
          </p>
          <Button
            type="submit"
            variant="accent"
            size="lg"
            disabled={pending}
            className="w-full sm:w-auto"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {pending ? "Registering" : "Complete registration"}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
