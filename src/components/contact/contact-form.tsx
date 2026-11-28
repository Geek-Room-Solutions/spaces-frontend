"use client";

import { CheckCircle2, Loader2, Send } from "lucide-react";
import { startTransition, useActionState, useState, type FormEvent } from "react";

import { submitContact, type ContactState } from "@/app/(site)/contact-us/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CONTACT_TOPICS, type ContactTopic } from "@/lib/validation/contact";

const inputClass =
  "border-line-strong bg-ink text-paper placeholder:text-subtle focus:border-orange focus:ring-orange/15 w-full rounded-2xl border px-4 py-3 text-[15px] outline-none transition-[border-color,box-shadow] focus:ring-4";

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors[0]}</p>;
}

export function ContactForm({
  defaultTopic,
  program,
}: {
  defaultTopic: ContactTopic;
  program?: string;
}) {
  const [state, action, pending] = useActionState<ContactState, FormData>(submitContact, {
    status: "idle",
  });
  const [topic, setTopic] = useState<ContactTopic>(defaultTopic);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  // Submit through a transition so React doesn't reset the fields on a failed attempt.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  if (state.status === "success") {
    return (
      <div className="surface flex flex-col items-center rounded-[32px] px-6 py-20 text-center">
        <CheckCircle2 className="text-success size-12" strokeWidth={1.5} />
        <p className="text-paper mt-5 text-2xl font-semibold tracking-[-0.03em]">Message sent</p>
        <p className="text-muted mt-2 max-w-sm text-sm">
          Thanks for reaching out. The Geek Room team usually replies within two working days.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="surface space-y-6 rounded-[32px] p-6 sm:p-9">
      <fieldset>
        <legend className="text-paper text-sm font-medium">I&apos;m reaching out about</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {CONTACT_TOPICS.map((t) => (
            <label
              key={t.value}
              className={cn(
                "has-[:focus-visible]:outline-orange cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors has-[:focus-visible]:outline-2",
                topic === t.value
                  ? "border-paper bg-paper text-ink"
                  : "border-line-strong text-muted hover:text-paper hover:border-paper/40",
              )}
            >
              <input
                type="radio"
                name="topic"
                value={t.value}
                checked={topic === t.value}
                onChange={() => setTopic(t.value)}
                className="sr-only"
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="text-paper text-sm font-medium">
            Name
          </label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            required
            className={cn(inputClass, "mt-2")}
          />
          <FieldError errors={errors?.name} />
        </div>
        <div>
          <label htmlFor="email" className="text-paper text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={cn(inputClass, "mt-2")}
          />
          <FieldError errors={errors?.email} />
        </div>
      </div>

      <div>
        <label htmlFor="organisation" className="text-paper text-sm font-medium">
          Organisation <span className="text-subtle font-normal">(optional)</span>
        </label>
        <input
          id="organisation"
          name="organisation"
          autoComplete="organization"
          className={cn(inputClass, "mt-2")}
        />
      </div>

      <div>
        <label htmlFor="message" className="text-paper text-sm font-medium">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          rows={6}
          required
          className={cn(inputClass, "mt-2 resize-y")}
        />
        <FieldError errors={errors?.message} />
      </div>

      {program ? <input type="hidden" name="program" value={program} /> : null}

      {/* Honeypot */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-subtle text-xs">Your message is sent securely to the Geek Room team.</p>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {pending ? "Sending" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
