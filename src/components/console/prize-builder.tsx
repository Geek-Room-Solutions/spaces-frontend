"use client";

import { ArrowDown, ArrowUp, GripVertical, Plus, X } from "lucide-react";
import { useState } from "react";

import {
  CUSTOM_PRIZE_TYPES,
  formatPrizePool,
  isPrizeCurrency,
  MAX_PRIZES,
  rankTitle,
  type CustomPrizeType,
  type PlannedPrize,
} from "@/lib/prize-pool";
import { cn } from "@/lib/utils";

import { ChoiceCards } from "./choice-cards";
import { Input, Select } from "./ui";

type Split = "total" | "ranks";
type Row =
  | { key: string; kind: "cash"; title: string; amount: string }
  | { key: string; kind: "custom"; title: string; value: string; icon: CustomPrizeType | "" };

const SPLITS = [
  { value: "total", label: "Just the total", hint: "Show the prize pool without a breakdown" },
  { value: "ranks", label: "Split by rank", hint: "1st, 2nd, 3rd… each get a share" },
] as const;

let seq = 0;
const nextKey = () => `p${++seq}`;
const cashRow = (title: string, amount = ""): Row => ({
  key: nextKey(),
  kind: "cash",
  title,
  amount,
});

/** What the server receives: the prizes, in order. */
function toPlan(rows: Row[]): PlannedPrize[] {
  return rows.map((r) =>
    r.kind === "cash"
      ? {
          kind: "cash",
          title: r.title.trim(),
          amount: Number(r.amount || 0),
        }
      : { kind: "custom", title: r.title.trim(), value: r.value.trim(), icon: r.icon || "other" },
  );
}

/**
 * The prizes of a new hackathon: how the cash pool is shared (all to one winner, or by rank),
 * any custom prizes (swag, credits, internships…), and their order, set by dragging or arrows.
 * Posts the plan as JSON in `prizes`; the server checks it again.
 */
export function PrizeBuilder({
  currency,
  total,
  initial,
}: {
  currency: string;
  total: number | null;
  /** A saved draft's choices. */
  initial?: { split?: string; prizes?: PlannedPrize[] };
}) {
  const [split, setSplit] = useState<Split | null>(
    initial?.split === "total" || initial?.split === "ranks" ? initial.split : null,
  );
  const [rows, setRows] = useState<Row[]>(() =>
    (initial?.prizes ?? []).map((p) =>
      p.kind === "cash"
        ? cashRow(p.title, p.amount ? String(p.amount) : "")
        : { key: nextKey(), kind: "custom", title: p.title, value: p.value, icon: p.icon },
    ),
  );
  const [dragging, setDragging] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const cashPool = (total ?? 0) > 0;
  const money = (n: number) =>
    isPrizeCurrency(currency) ? (formatPrizePool(n, currency) ?? "0") : String(n);

  // Rank rows only exist while the cash pool is split by rank.
  const visible = cashPool && split === "ranks" ? rows : rows.filter((r) => r.kind === "custom");
  const plan = toPlan(visible);
  const assigned = plan.reduce((n, p) => n + (p.kind === "cash" ? p.amount : 0), 0);

  const chooseSplit = (next: Split | null) => {
    setSplit(next);
    setRows((rs) => {
      const custom = rs.filter((r) => r.kind === "custom");
      if (next === "ranks")
        return [cashRow(rankTitle(1)), cashRow(rankTitle(2)), cashRow(rankTitle(3)), ...custom];
      return custom;
    });
  };
  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? ({ ...r, ...patch } as Row) : r)));
  const remove = (key: string) => setRows((rs) => rs.filter((r) => r.key !== key));
  const move = (key: string, by: -1 | 1) =>
    setRows((rs) => {
      const from = rs.findIndex((r) => r.key === key);
      const to = from + by;
      if (from < 0 || to < 0 || to >= rs.length) return rs;
      const next = [...rs];
      [next[from], next[to]] = [next[to]!, next[from]!];
      return next;
    });
  const dragOver = (overKey: string) => {
    if (!dragging || dragging === overKey) return;
    setRows((rs) => {
      const item = rs.find((r) => r.key === dragging)!;
      const next = rs.filter((r) => r.key !== dragging);
      next.splice(
        rs.findIndex((r) => r.key === overKey),
        0,
        item,
      );
      return next;
    });
  };
  const ranks = rows.filter((r) => r.kind === "cash").length;
  const full = visible.length >= MAX_PRIZES;

  return (
    <div className="space-y-4">
      <input type="hidden" name="prizes" value={JSON.stringify(plan)} />
      {cashPool ? (
        <ChoiceCards
          name="prizeSplit"
          label="How the cash is shared"
          required
          columns={2}
          choices={SPLITS}
          value={split}
          onChange={chooseSplit}
        />
      ) : null}

      {visible.length ? (
        <ol className="space-y-2">
          {visible.map((r, i) => (
            <li
              key={r.key}
              draggable={armed === r.key}
              onDragStart={(e) => {
                setDragging(r.key);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", r.key);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                dragOver(r.key);
              }}
              onDrop={(e) => e.preventDefault()}
              onDragEnd={() => {
                setDragging(null);
                setArmed(null);
              }}
              className={cn(
                "border-line-strong bg-ink-3/40 flex items-start gap-2 rounded-xl border p-3 transition-opacity",
                dragging === r.key && "opacity-40",
              )}
            >
              <span
                aria-hidden="true"
                title="Drag to reorder"
                onPointerDown={() => setArmed(r.key)}
                onPointerUp={() => setArmed(null)}
                className="text-subtle hover:text-paper mt-2.5 cursor-grab active:cursor-grabbing"
              >
                <GripVertical className="size-4" />
              </span>
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <Input
                  aria-label="Prize name"
                  value={r.title}
                  maxLength={100}
                  placeholder={r.kind === "cash" ? "1st place" : "Best UI award"}
                  onChange={(e) => update(r.key, { title: e.target.value })}
                />
                {r.kind === "cash" ? (
                  <Input
                    aria-label={`Amount for ${r.title || "this prize"}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={r.amount}
                    placeholder="Amount"
                    onChange={(e) => update(r.key, { amount: e.target.value })}
                  />
                ) : (
                  <>
                    <Select
                      aria-label="Prize type"
                      value={r.icon}
                      onChange={(e) => update(r.key, { icon: e.target.value as CustomPrizeType })}
                    >
                      <option value="" disabled>
                        Type of prize
                      </option>
                      {CUSTOM_PRIZE_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </Select>
                    <Input
                      aria-label="What the winner gets"
                      className="sm:col-span-2"
                      value={r.value}
                      maxLength={60}
                      placeholder={
                        r.icon === "cash"
                          ? "e.g. ₹10,000 from a sponsor, for the best AI hack"
                          : "e.g. Mechanical keyboards, ₹10k cloud credits, Internship"
                      }
                      onChange={(e) => update(r.key, { value: e.target.value })}
                    />
                  </>
                )}
              </div>
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  aria-label="Move up"
                  disabled={i === 0}
                  onClick={() => move(r.key, -1)}
                  className="text-subtle hover:text-paper grid size-8 place-items-center disabled:opacity-25"
                >
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  disabled={i === visible.length - 1}
                  onClick={() => move(r.key, 1)}
                  className="text-subtle hover:text-paper grid size-8 place-items-center disabled:opacity-25"
                >
                  <ArrowDown className="size-3.5" />
                </button>
                {/* A split needs at least one rank. */}
                {r.kind === "custom" || (split === "ranks" && ranks > 1) ? (
                  <button
                    type="button"
                    aria-label={`Remove ${r.title || "prize"}`}
                    onClick={() => remove(r.key)}
                    className="text-subtle grid size-8 place-items-center hover:text-red-400"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {cashPool && split === "ranks" ? (
          <button
            type="button"
            disabled={full}
            onClick={() =>
              setRows((rs) => {
                const at = rs.reduce((last, r, i) => (r.kind === "cash" ? i : last), -1) + 1;
                const next = [...rs];
                next.splice(at, 0, cashRow(rankTitle(ranks + 1)));
                return next;
              })
            }
            className="border-line-strong hover:border-paper/40 text-paper inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40"
          >
            <Plus className="size-3.5" /> Add a rank
          </button>
        ) : null}
        <button
          type="button"
          disabled={full}
          onClick={() =>
            setRows((rs) => [
              ...rs,
              { key: nextKey(), kind: "custom", title: "", value: "", icon: "" },
            ])
          }
          className="border-line-strong hover:border-paper/40 text-paper inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40"
        >
          <Plus className="size-3.5" /> Add a custom prize
        </button>
      </div>

      {cashPool && split === "ranks" ? (
        <p
          className={cn(
            "text-xs",
            assigned === total ? "text-emerald-400" : "text-subtle",
            assigned > (total ?? 0) && "text-red-400",
          )}
        >
          {assigned === total
            ? `All ${money(total ?? 0)} assigned.`
            : assigned > (total ?? 0)
              ? `${money(assigned - (total ?? 0))} over the prize pool.`
              : `${money((total ?? 0) - assigned)} left to assign.`}
        </p>
      ) : null}
      <p className="text-subtle text-xs">
        Drag prizes or use the arrows to set the order they appear in on the event page.
      </p>
    </div>
  );
}
