"use client";

import { Send } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Input } from "@/components/console/ui";
import { FormStatus, SubmitButton, useFormResult } from "@/components/forms/action-form";
import { Button, type ButtonVariant } from "@/components/ui/button";

const CONFIRM_WORD = "SEND";

/**
 * A send button for fixed emails (entry passes…): opens a modal where the organizer reads
 * what goes out and types SEND, then submits the enclosing ActionForm with name/value.
 */
export function ConfirmSend({
  children,
  title,
  description,
  name,
  value,
  variant = "accent",
  disabled,
}: {
  children: ReactNode;
  title: string;
  description: ReactNode;
  name?: string;
  value?: string;
  variant?: ButtonVariant;
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sending = useRef(false);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const result = useFormResult();

  useEffect(() => {
    if (!sending.current) return;
    sending.current = false;
    if (result.ok) dialog.current?.close();
  }, [result]);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size="sm"
        disabled={disabled}
        onClick={() => {
          setTyped("");
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {children}
      </Button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        className="border-line bg-ink-2 text-paper m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        {/* Only this dialog's submit carries name/value; closed, it posts nothing. */}
        <fieldset disabled={!open} className="space-y-4 p-5">
          <h2 className="text-paper font-semibold">{title}</h2>
          <div className="text-muted space-y-2 text-sm">{description}</div>
          <p className="text-muted text-sm">
            Type <span className="text-paper font-mono">SEND</span> to confirm.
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
            <Button type="button" variant="ghost" size="sm" onClick={() => dialog.current?.close()}>
              Back
            </Button>
            <SubmitButton
              name={name}
              value={value}
              variant="accent"
              size="sm"
              disabled={typed !== CONFIRM_WORD}
              onClick={() => {
                sending.current = true;
              }}
            >
              <Send className="size-3.5" /> Send
            </SubmitButton>
          </div>
        </fieldset>
      </dialog>
    </>
  );
}
