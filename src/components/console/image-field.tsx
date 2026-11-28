"use client";

import { ImagePlus } from "lucide-react";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";

import { cn } from "@/lib/utils";

import { FieldLabel } from "./ui";

const TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * A required image upload with an instant preview. Type and size are checked here so mistakes
 * show up before submitting; the server checks the file's real contents again.
 */
export function ImageField({
  name,
  label,
  hint,
  maxMB,
  shape = "square",
  required = true,
  initialFile,
}: {
  name: string;
  label: string;
  hint?: string;
  maxMB: number;
  /** "square" for logos, "wide" for banners. */
  shape?: "square" | "wide";
  required?: boolean;
  /** A file to start with, e.g. from a saved draft. */
  initialFile?: File;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Put a restored file back into the real input, so it posts with the form.
  useEffect(() => {
    const el = input.current;
    if (!initialFile || !el) return;
    try {
      const dt = new DataTransfer();
      dt.items.add(initialFile);
      el.files = dt.files;
      setPreview(URL.createObjectURL(initialFile));
    } catch {
      // Older browsers can't set files; the organizer picks the image again.
    }
  }, [initialFile]);

  // Free the preview's memory when it changes or the field goes away.
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    setError(null);
    if (!file) return setPreview(null);
    if (!TYPES.includes(file.type)) {
      setError("Use a PNG, JPG or WebP image.");
      e.currentTarget.value = "";
      return setPreview(null);
    }
    if (file.size > maxMB * 1024 * 1024) {
      setError(`That image is over ${maxMB} MB. Choose a smaller one.`);
      e.currentTarget.value = "";
      return setPreview(null);
    }
    setPreview(URL.createObjectURL(file));
  };

  return (
    <div>
      <FieldLabel label={label} hint={hint} htmlFor={id} required={required} />
      <label
        htmlFor={id}
        className={cn(
          "group border-line-strong hover:border-orange/60 bg-ink-3/40 relative mt-2 flex cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed transition-colors",
          shape === "square" ? "size-28" : "aspect-[16/7] w-full",
          error && "border-red-400/70",
        )}
      >
        {preview ? (
          // A local blob preview; next/image can't optimise object URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            // A file named .png that isn't really an image: catch it before the server does.
            onError={() => {
              setPreview(null);
              setError("That file isn't a valid image. Choose a PNG, JPG or WebP.");
              if (input.current) input.current.value = "";
            }}
            className={cn("size-full", shape === "square" ? "object-contain p-2" : "object-cover")}
          />
        ) : (
          <span className="text-subtle group-hover:text-paper flex flex-col items-center gap-1.5 px-3 text-center text-xs transition-colors">
            <ImagePlus className="size-5" />
            Choose image
          </span>
        )}
        <input
          ref={input}
          id={id}
          name={name}
          type="file"
          accept={TYPES.join(",")}
          required={required}
          onChange={onChange}
          className="sr-only"
        />
      </label>
      {preview ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="text-orange hover:text-paper mt-2 text-xs"
        >
          Change image
        </button>
      ) : null}
      <p className={cn("mt-1.5 text-xs", error ? "text-red-400" : "text-subtle")}>
        {error ?? `PNG, JPG or WebP, up to ${maxMB} MB.`}
      </p>
    </div>
  );
}
