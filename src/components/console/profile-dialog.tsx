"use client";

import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";

/**
 * A button (the person's name) that opens their full profile card in a modal. The card is
 * rendered on the server and passed in as children.
 */
export function ProfileDialog({
  trigger,
  label,
  children,
}: {
  trigger: ReactNode;
  /** Accessible name, e.g. the person's name. */
  label: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="group flex w-full cursor-pointer items-start gap-3 text-left"
        aria-haspopup="dialog"
        data-row-open=""
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        aria-label={`${label}'s profile`}
        // A click on the backdrop (the dialog itself, outside the card) closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="border-line bg-ink-2 text-paper m-auto max-h-[calc(100dvh-2rem)] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-5 sm:p-6">
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
            className="text-subtle hover:text-paper absolute top-4 right-4"
          >
            <X className="size-5" />
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}
