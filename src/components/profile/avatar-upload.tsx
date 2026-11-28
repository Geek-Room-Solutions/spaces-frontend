"use client";

import { Camera, Loader2 } from "lucide-react";
import Image from "next/image";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";

import type { FormState } from "@/components/forms/action-form";
import { cn, initials } from "@/lib/utils";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp"];

/** The profile photo itself is the upload control: click it, pick a file, it saves. */
export function AvatarUpload({
  action,
  name,
  image,
  className,
}: {
  action: Action;
  name: string;
  image: string | null;
  className?: string;
}) {
  const [state, run, pending] = useActionState<FormState, FormData>(action, {});
  const [preview, setPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // A new photo from the server replaces the local preview.
  useEffect(() => setPreview(null), [image]);
  useEffect(() => {
    if (state.error) setPreview(null);
  }, [state]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const upload = (file: File) => {
    setLocalError(null);
    if (!TYPES.includes(file.type)) return setLocalError("Use a PNG, JPG or WebP image.");
    if (file.size > MAX_BYTES) return setLocalError("Keep the photo under 4 MB.");
    setPreview(URL.createObjectURL(file));
    const data = new FormData();
    data.set("file", file);
    startTransition(() => run(data));
  };

  const remove = () => {
    if (!window.confirm("Remove your profile photo?")) return;
    const data = new FormData();
    data.set("clear", "1");
    startTransition(() => run(data));
  };

  const src = preview ?? image;
  const error = localError ?? state.error;

  return (
    <div className={cn("flex flex-col items-start gap-2", className)}>
      <button
        id="photo"
        type="button"
        onClick={() => input.current?.click()}
        disabled={pending}
        aria-label={image ? "Change profile photo" : "Add a profile photo"}
        className="group ring-ink-2 focus-visible:ring-orange/60 relative size-24 shrink-0 scroll-mt-32 overflow-hidden rounded-full ring-4 outline-none focus-visible:ring-4 sm:size-28"
      >
        {src ? (
          <Image
            src={src}
            alt=""
            width={112}
            height={112}
            unoptimized={Boolean(preview)}
            className="size-full object-cover"
          />
        ) : (
          <span className="from-orange to-orange-deep grid size-full place-items-center bg-gradient-to-br text-3xl font-semibold text-white">
            {initials(name)}
          </span>
        )}
        <span
          className={cn(
            "absolute inset-0 grid place-items-center bg-black/45 text-white transition-opacity duration-200",
            pending
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
          )}
        >
          {pending ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file);
        }}
      />
      {image && !pending ? (
        <button
          type="button"
          onClick={remove}
          className="text-subtle text-xs transition-colors hover:text-red-600 dark:hover:text-red-300"
        >
          Remove photo
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
