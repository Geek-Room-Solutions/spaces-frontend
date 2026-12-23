"use client";

import { Eye, Mail, PencilLine, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { FormatToolbar } from "@/components/console/format-toolbar";
import { Field, Input, Textarea } from "@/components/console/ui";
import {
  FormStatus,
  SubmitButton,
  useFormResult,
  type FormState,
} from "@/components/forms/action-form";
import { Button } from "@/components/ui/button";
import { confirmationBlockReason, type ComposerPreview } from "@/lib/console/email-composer";
import { cn } from "@/lib/utils";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

/** A ready-made email (selection, rejection…) the organizer can still edit before sending. */
export type EmailTemplate = {
  key: string;
  /** Button text, e.g. "Send selection email". */
  label: string;
  subject: string;
  message: string;
};

const CONFIRM_WORD = "SEND";

const dialogClass =
  "border-line bg-ink-2 text-paper m-auto w-[min(40rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm";

/**
 * Email the people selected in the caller's ActionForm: a modal to write (or adjust a
 * template), a preview tab, then a second modal where the organizer types SEND. Lives
 * inside the caller's form and never nests one; its fields only post while it is open.
 */
export function EmailComposer({
  hackathonId,
  previewAction,
  submitName,
  submitValue,
  templates,
  selectionName,
  triggerLabel = "Email selected",
}: {
  /** For image uploads from the formatting toolbar. */
  hackathonId: string;
  previewAction: Action;
  submitName?: string;
  submitValue?: string;
  /** Ready-made emails; each gets its own button. Without them, one blank "Email" button. */
  templates?: EmailTemplate[];
  /** Checkbox name of the selection, to show how many are picked. */
  selectionName?: string;
  triggerLabel?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDialogElement>(null);
  const messageArea = useRef<HTMLTextAreaElement>(null);
  const confirmer = useRef<HTMLDialogElement>(null);
  const revision = useRef(0);
  const sending = useRef(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [title, setTitle] = useState(triggerLabel);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [draftToken, setDraftToken] = useState("");
  const [preview, setPreview] = useState<ComposerPreview>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [typed, setTyped] = useState("");
  const result = useFormResult();
  const blockReason = confirmationBlockReason(preview);

  // A new subject or message makes the preview stale.
  function staleDraft() {
    revision.current++;
    setPreview(undefined);
    setTyped("");
    setDraftToken(crypto.randomUUID());
    setError("");
  }

  // Any other change to the form (the selection) makes the preview stale too.
  useEffect(() => {
    const form = root.current?.closest("form");
    const invalidate = (event?: Event) => {
      // The composer's own fields handle this in their onChange: setting state here,
      // before React reads the keystroke, re-renders the controlled field and drops it.
      if (event?.target instanceof Node && root.current?.contains(event.target)) return;
      revision.current++;
      setPreview(undefined);
      setTyped("");
      setDraftToken(crypto.randomUUID());
      setError("");
    };
    invalidate();
    form?.addEventListener("input", invalidate);
    form?.addEventListener("change", invalidate);
    form?.addEventListener("reset", invalidate);
    return () => {
      form?.removeEventListener("input", invalidate);
      form?.removeEventListener("change", invalidate);
      form?.removeEventListener("reset", invalidate);
    };
  }, []);

  // Close everything once the send went through; errors stay visible in the confirm modal.
  useEffect(() => {
    if (!sending.current) return;
    sending.current = false;
    if (result.ok) {
      confirmer.current?.close();
      editor.current?.close();
    }
  }, [result]);

  function count() {
    if (!selectionName) return null;
    const form = root.current?.closest("form");
    // "Select all in this view" covers rows on other pages too.
    const all = form?.querySelector<HTMLInputElement>('input[name="allMatching"][data-total]');
    if (all) return Number(all.dataset.total);
    return (
      form?.querySelectorAll(`input[type=checkbox][name="${selectionName}"]:checked`).length ?? 0
    );
  }

  function start(template?: EmailTemplate) {
    setTitle(template?.label ?? triggerLabel);
    setSubject(template?.subject ?? "");
    setMessage(template?.message ?? "");
    setTab("edit");
    setPreview(undefined);
    setError("");
    setTyped("");
    setDraftToken(crypto.randomUUID());
    setPicked(count());
    setOpen(true);
    editor.current?.showModal();
  }

  async function showPreview() {
    setTab("preview");
    const form = root.current?.closest("form");
    if (!form || pending) return;
    const currentRevision = revision.current;
    setPending(true);
    setError("");
    setPreview(undefined);
    try {
      const data = new FormData(form);
      data.set("draftToken", draftToken);
      data.set("subject", subject);
      data.set("message", message);
      data.delete("confirmationToken");
      data.delete("confirmEmail");
      const res = await previewAction({}, data);
      if (currentRevision !== revision.current) return;
      if (res.error || !res.message) {
        setError(res.error ?? "Preview unavailable.");
        return;
      }
      setPreview(JSON.parse(res.message) as ComposerPreview);
    } catch {
      setError("Preview unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const tabClass = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
      active ? "bg-paper text-ink" : "text-muted hover:text-paper",
    );
  const ready = !!preview && !blockReason && preview.eligible > 0 && !pending;

  return (
    <div ref={root} className="contents">
      {(templates?.length ? templates : [undefined]).map((t, i) => (
        <Button
          key={t?.key ?? "blank"}
          type="button"
          variant={i === 0 && templates?.length ? "accent" : "ghost"}
          size="sm"
          onClick={() => start(t)}
        >
          <Mail className="size-3.5" /> {t?.label ?? triggerLabel}
        </Button>
      ))}
      {templates?.length ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => start()}>
          <Mail className="size-3.5" /> Custom email
        </Button>
      ) : null}

      <dialog
        ref={editor}
        className={dialogClass}
        aria-labelledby="composer-title"
        onClose={() => setOpen(false)}
      >
        {/* Disabled while closed, so other buttons in the form never post these fields. */}
        <fieldset disabled={!open} className="contents">
          <input type="hidden" name="emailPurpose" value="event_update" />
          <input type="hidden" name="draftToken" value={draftToken} />
          <input type="hidden" name="confirmationToken" value={preview?.confirmationToken ?? ""} />
          <input type="hidden" name="subject" value={subject} />
          <input type="hidden" name="message" value={message} />

          <div className="border-line flex items-center justify-between gap-3 border-b px-5 py-4">
            <div className="min-w-0">
              <h2 id="composer-title" className="text-paper font-semibold">
                {title}
              </h2>
              <p className="text-subtle text-xs">
                From Geek Room &lt;noreply@geekroom.co.in&gt;
                {picked !== null ? ` · ${picked} selected` : ""}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => editor.current?.close()}
              className="text-subtle hover:text-paper"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="space-y-4 px-5 py-4">
            <div className="bg-ink-3/60 inline-flex gap-1 rounded-full p-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "edit"}
                className={tabClass(tab === "edit")}
                onClick={() => setTab("edit")}
              >
                <PencilLine className="size-3.5" /> Edit
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "preview"}
                className={tabClass(tab === "preview")}
                onClick={showPreview}
              >
                <Eye className="size-3.5" /> Preview
              </button>
            </div>

            {tab === "edit" ? (
              <div className="space-y-4">
                <Field label="Subject" htmlFor="email-subject">
                  <Input
                    id="email-subject"
                    maxLength={140}
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      staleDraft();
                    }}
                  />
                </Field>
                <Field label="Message" htmlFor="email-message">
                  <FormatToolbar target={messageArea} hackathonId={hackathonId} />
                  <Textarea
                    ref={messageArea}
                    id="email-message"
                    rows={9}
                    maxLength={5000}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      staleDraft();
                    }}
                  />
                </Field>
              </div>
            ) : (
              <div className="space-y-3" aria-live="polite">
                {pending ? <p className="text-subtle text-sm">Preparing preview…</p> : null}
                {error ? (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                    {error}
                  </p>
                ) : null}
                {preview ? (
                  <>
                    <p className="text-muted text-sm">
                      Goes to <span className="text-paper font-medium">{preview.eligible}</span> of{" "}
                      {preview.selected} selected
                      {preview.excluded && !blockReason
                        ? ` · ${preview.excluded} opted out of this event's email`
                        : ""}
                    </p>
                    {blockReason ? (
                      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                        {blockReason}
                      </p>
                    ) : null}
                    {preview.previews.slice(0, 1).map((item) => (
                      <iframe
                        key={item.relationship}
                        title="Email preview"
                        srcDoc={item.html}
                        sandbox=""
                        referrerPolicy="no-referrer"
                        className="border-line h-96 w-full rounded-xl border bg-white"
                      />
                    ))}
                  </>
                ) : null}
              </div>
            )}
          </div>

          <div className="border-line flex flex-wrap items-center justify-end gap-2 border-t px-5 py-4">
            <Button type="button" variant="ghost" size="sm" onClick={() => editor.current?.close()}>
              Cancel
            </Button>
            {tab === "edit" ? (
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={subject.trim().length < 3 || message.trim().length < 5}
                onClick={showPreview}
              >
                <Eye className="size-3.5" /> Preview
              </Button>
            ) : (
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={!ready}
                onClick={() => {
                  setTyped("");
                  confirmer.current?.showModal();
                }}
              >
                <Send className="size-3.5" /> Send
              </Button>
            )}
          </div>

          <dialog
            ref={confirmer}
            data-composer-confirm
            className={cn(dialogClass, "w-[min(26rem,calc(100vw-2rem))]")}
            aria-labelledby="composer-confirm-title"
          >
            {typed === CONFIRM_WORD ? <input type="hidden" name="confirmEmail" value="on" /> : null}
            <div className="space-y-4 p-5">
              <h2 id="composer-confirm-title" className="text-paper font-semibold">
                Send to {preview?.eligible ?? 0} {preview?.eligible === 1 ? "person" : "people"}?
              </h2>
              <p className="text-muted text-sm">
                This can&apos;t be undone. Type <span className="text-paper font-mono">SEND</span>{" "}
                to confirm.
              </p>
              <Input
                aria-label="Type SEND to confirm"
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={CONFIRM_WORD}
              />
              <FormStatus />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => confirmer.current?.close()}
                >
                  Back
                </Button>
                <SubmitButton
                  name={submitName}
                  value={submitValue}
                  variant="accent"
                  size="sm"
                  disabled={typed !== CONFIRM_WORD || !ready}
                  onClick={() => {
                    sending.current = true;
                  }}
                >
                  <Send className="size-3.5" /> Send email
                </SubmitButton>
              </div>
            </div>
          </dialog>
        </fieldset>
      </dialog>
    </div>
  );
}
