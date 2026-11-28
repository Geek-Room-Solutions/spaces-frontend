"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

/** Values are local wall-clock text, exactly like a native datetime-local: "2026-12-03T14:17". */
type Parts = { y: number; m: number; d: number; h: number; min: number };

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const pad = (n: number) => String(n).padStart(2, "0");

function parse(value: string | undefined): Parts | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value ?? "");
  if (!m) return null;
  return { y: +m[1]!, m: +m[2]! - 1, d: +m[3]!, h: +m[4]!, min: +m[5]! };
}
const format = (p: Parts) => `${p.y}-${pad(p.m + 1)}-${pad(p.d)}T${pad(p.h)}:${pad(p.min)}`;
const dayKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

function label(p: Parts) {
  const h12 = p.h % 12 || 12;
  return `${p.d} ${MONTHS[p.m]!.slice(0, 3)} ${p.y}, ${h12}:${pad(p.min)} ${p.h < 12 ? "AM" : "PM"}`;
}

function nowParts(): Parts {
  const n = new Date();
  return {
    y: n.getFullYear(),
    m: n.getMonth(),
    d: n.getDate(),
    h: n.getHours(),
    min: n.getMinutes(),
  };
}

export type DateTimePickerProps = {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  /** Earliest selectable day, as datetime-local text. */
  min?: string;
  /** Latest selectable day, as datetime-local text. */
  max?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
};

/**
 * The platform's date and time picker: a glass panel matching the dropdowns, with a month
 * calendar and hour / minute / AM-PM columns. A hidden input carries the value, so it posts and
 * resets with its form like a native datetime-local.
 */
export function DateTimePicker({
  id,
  name,
  value: controlled,
  defaultValue,
  onChange,
  min,
  max,
  required,
  disabled,
  placeholder = "Pick a date and time",
  className,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
}: DateTimePickerProps) {
  const [own, setOwn] = useState(defaultValue ?? "");
  const value = controlled !== undefined ? controlled : own;
  const picked = parse(value);
  const minDay = parse(min);
  const minKey = minDay ? dayKey(minDay.y, minDay.m, minDay.d) : null;
  const maxDay = parse(max);
  const maxKey = maxDay ? dayKey(maxDay.y, maxDay.m, maxDay.d) : null;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<{ y: number; m: number }>(() => {
    const p = picked ?? nowParts();
    return { y: p.y, m: p.m };
  });
  const [rect, setRect] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const [theme, setTheme] = useState<{ dark: boolean; font: string }>({ dark: false, font: "" });
  const trigger = useRef<HTMLButtonElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const autoId = useId();
  const triggerId = id ?? autoId;
  const dialogId = useId();

  // Form reset restores the default, like a native input.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form || controlled !== undefined) return;
    const onReset = () => setOwn(defaultValue ?? "");
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultValue, controlled]);

  const emit = (next: string) => {
    if (controlled === undefined) setOwn(next);
    const el = hidden.current;
    if (el) {
      el.value = next;
      onChange?.({ target: el, currentTarget: el } as ChangeEvent<HTMLInputElement>);
      // Let form-level listeners (unsaved-changes tracking, date checks) see the new value.
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
  };

  const place = useCallback(() => {
    const t = trigger.current;
    if (!t) return;
    const r = t.getBoundingClientRect();
    const width = Math.min(window.innerWidth - 24, 460);
    const left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12));
    const below = window.innerHeight - r.bottom;
    const up = below < 380 && r.top > below;
    setRect(up ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const t = trigger.current;
    if (t) setTheme({ dark: !!t.closest(".dark"), font: getComputedStyle(t).fontFamily });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  const close = useCallback((focus = true) => {
    setOpen(false);
    if (focus) trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (trigger.current?.contains(target) || panelRef.current?.contains(target)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  // Bring the chosen hour and minute into view when the panel opens.
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() =>
      panelRef.current
        ?.querySelectorAll<HTMLElement>("[data-on='true']")
        .forEach((el) => el.scrollIntoView({ block: "center" })),
    );
  }, [open]);

  const openPanel = () => {
    if (disabled) return;
    const p = picked ?? minDay ?? nowParts();
    setView({ y: p.y, m: p.m });
    setOpen(true);
  };

  // Choosing a day keeps the time (10:00 AM when there's none yet); choosing a time keeps the day.
  const base = (): Parts => picked ?? { ...(minDay ?? nowParts()), h: 10, min: 0 };
  const pickDay = (y: number, m: number, d: number) => emit(format({ ...base(), y, m, d }));
  const pickTime = (patch: Partial<Parts>) => emit(format({ ...base(), ...patch }));

  const shiftMonth = (by: number) =>
    setView((v) => {
      const t = v.m + by;
      return { y: v.y + Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
    });

  // Six weeks, starting on the Sunday on or before the 1st.
  const first = new Date(view.y, view.m, 1);
  const start = new Date(view.y, view.m, 1 - first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() };
  });
  const today = nowParts();
  const todayKey = dayKey(today.y, today.m, today.d);
  const pickedKey = picked ? dayKey(picked.y, picked.m, picked.d) : null;
  const pm = (picked?.h ?? 10) >= 12;
  const hour12 = picked ? picked.h % 12 || 12 : null;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    }
  };

  const cell =
    "grid place-items-center rounded-lg text-[13px] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30";
  const timeCell = (on: boolean) =>
    cn(
      "w-full cursor-pointer rounded-lg px-2 py-1.5 text-center text-[13px] tabular-nums transition-colors",
      on ? "bg-orange text-white font-semibold" : "text-paper hover:bg-ink-3",
    );

  const panel =
    open && rect
      ? createPortal(
          <div
            className={cn(theme.dark && "dark", "fixed z-[100]")}
            style={{
              left: rect.left,
              top: rect.top,
              bottom: rect.bottom,
              fontFamily: theme.font || undefined,
            }}
          >
            <div
              ref={panelRef}
              id={dialogId}
              role="dialog"
              aria-label="Choose date and time"
              onKeyDown={onKeyDown}
              className="glass-strong glass-menu text-paper w-[min(460px,calc(100vw-24px))] animate-[fade-up_0.3s_var(--ease-out-expo)_both] overflow-hidden rounded-[20px] p-3 in-data-[console]:rounded-xl"
            >
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <p className="text-sm font-semibold">
                      {MONTHS[view.m]} {view.y}
                    </p>
                    <div className="flex">
                      <button
                        type="button"
                        aria-label="Previous month"
                        onClick={() => shiftMonth(-1)}
                        className="text-subtle hover:text-paper hover:bg-ink-3 grid size-7 cursor-pointer place-items-center rounded-full"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next month"
                        onClick={() => shiftMonth(1)}
                        className="text-subtle hover:text-paper hover:bg-ink-3 grid size-7 cursor-pointer place-items-center rounded-full"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-0.5">
                    {WEEKDAYS.map((w, i) => (
                      <span
                        key={i}
                        className="text-subtle grid h-7 place-items-center text-[11px] font-medium"
                      >
                        {w}
                      </span>
                    ))}
                    {days.map(({ y, m, d }) => {
                      const key = dayKey(y, m, d);
                      const on = key === pickedKey;
                      const outside = m !== view.m;
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={
                            (minKey !== null && key < minKey) || (maxKey !== null && key > maxKey)
                          }
                          aria-pressed={on}
                          aria-label={`${d} ${MONTHS[m]} ${y}`}
                          onClick={() => {
                            pickDay(y, m, d);
                            if (outside) setView({ y, m });
                          }}
                          className={cn(
                            cell,
                            "h-8",
                            on
                              ? "bg-orange font-semibold text-white"
                              : key === todayKey
                                ? "text-orange ring-orange/40 hover:bg-ink-3 ring-1 ring-inset"
                                : outside
                                  ? "text-subtle/60 hover:bg-ink-3"
                                  : "hover:bg-ink-3",
                          )}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="border-line flex gap-1 border-t pt-3 sm:w-[150px] sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
                  {[
                    {
                      label: "Hour",
                      items: Array.from({ length: 12 }, (_, i) => i + 1),
                      on: (n: number) => n === hour12,
                      pick: (n: number) => pickTime({ h: (n % 12) + (pm ? 12 : 0) }),
                      text: (n: number) => pad(n),
                    },
                    {
                      label: "Minute",
                      items: Array.from({ length: 60 }, (_, i) => i),
                      on: (n: number) => picked?.min === n,
                      pick: (n: number) => pickTime({ min: n }),
                      text: (n: number) => pad(n),
                    },
                  ].map((col) => (
                    <div key={col.label} className="flex min-w-0 flex-1 flex-col">
                      <p className="text-subtle pb-1 text-center text-[11px] font-medium">
                        {col.label}
                      </p>
                      <div
                        role="listbox"
                        aria-label={col.label}
                        className="max-h-[232px] [scrollbar-width:none] space-y-0.5 overflow-y-auto overscroll-contain"
                      >
                        {col.items.map((n) => (
                          <button
                            key={n}
                            type="button"
                            role="option"
                            aria-selected={col.on(n)}
                            data-on={col.on(n)}
                            onClick={() => col.pick(n)}
                            className={timeCell(col.on(n))}
                          >
                            {col.text(n)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="flex flex-col">
                    <p className="text-subtle pb-1 text-center text-[11px] font-medium">&nbsp;</p>
                    {(["AM", "PM"] as const).map((half) => {
                      const on = picked ? (half === "PM") === pm : false;
                      return (
                        <button
                          key={half}
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            const h = base().h % 12;
                            pickTime({ h: half === "PM" ? h + 12 : h });
                          }}
                          className={cn(timeCell(on), "mb-0.5")}
                        >
                          {half}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="border-line mt-3 flex items-center justify-between border-t pt-2.5">
                <button
                  type="button"
                  onClick={() => emit("")}
                  className="text-subtle hover:text-paper cursor-pointer rounded-full px-2 py-1 text-xs"
                >
                  Clear
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const n = nowParts();
                      setView({ y: n.y, m: n.m });
                      pickDay(n.y, n.m, n.d);
                    }}
                    className="text-subtle hover:text-paper cursor-pointer rounded-full px-2 py-1 text-xs"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => close()}
                    className="bg-paper text-ink cursor-pointer rounded-full px-3.5 py-1 text-xs font-medium"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="relative">
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={ariaLabel}
        data-invalid={ariaInvalid === true || ariaInvalid === "true" || undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openPanel())}
        onKeyDown={onKeyDown}
        className={cn(
          "border-line-strong bg-ink-2 text-paper hover:border-paper/25 focus-visible:border-orange focus-visible:ring-orange/15 disabled:bg-ink-3 disabled:text-muted in-data-[console]:bg-ink flex w-full cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2.5 text-left text-[15px] transition-[border-color,box-shadow] duration-200 outline-none focus-visible:ring-4 disabled:cursor-not-allowed in-data-[console]:rounded-lg in-data-[console]:py-2 in-data-[console]:text-sm in-data-[console]:focus:ring-2 in-data-[console]:focus-visible:ring-2 data-[invalid=true]:border-red-500",
          open && "border-orange ring-orange/15 ring-4",
          className,
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", !picked && "text-subtle")}>
          {picked ? label(picked) : placeholder}
          {required ? <span className="sr-only"> (required)</span> : null}
        </span>
        <CalendarDays className="size-4 shrink-0 opacity-60" />
      </button>
      <input ref={hidden} type="hidden" name={name} value={value} />
      {panel}
    </div>
  );
}
