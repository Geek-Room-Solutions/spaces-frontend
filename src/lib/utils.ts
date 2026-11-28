import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number, locale = "en-IN") {
  return new Intl.NumberFormat(locale).format(value);
}

/** "Asha Builder" → "AB" for avatar fallbacks. */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** "Code Cubicle 6.0!" → "code-cubicle-6-0" */
export function slugify(value: string, max = 60) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

/** Interprets a `datetime-local` value ("2026-11-01T10:00") as India time. */
export function fromLocalInput(value: string) {
  return new Date(`${value}${value.length === 16 ? ":00" : ""}+05:30`);
}

/** Formats a Date for a `datetime-local` input, in India time. */
export function toLocalInput(date: Date | null | undefined) {
  if (!date) return "";
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 16);
}
