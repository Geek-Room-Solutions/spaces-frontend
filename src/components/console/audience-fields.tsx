"use client";

import { Flag, Globe2 } from "lucide-react";
import { useState } from "react";

import { Field, Select } from "@/components/console/ui";
import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";

const OPTIONS = [
  {
    value: "global",
    label: "Global",
    hint: "Open to builders anywhere. Analytics show a world map.",
    Icon: Globe2,
  },
  {
    value: "country",
    label: "One country",
    hint: "For builders in a single country. Analytics focus on its cities.",
    Icon: Flag,
  },
] as const;

type Audience = (typeof OPTIONS)[number]["value"];

/** "Who can join": global or a single country. Posts `audience` and `audienceCountry`. */
export function AudienceFields({
  defaults,
}: {
  defaults?: { audience?: Audience | null; audienceCountry?: string | null };
}) {
  const [audience, setAudience] = useState<Audience>(defaults?.audience ?? "global");
  return (
    <div className="space-y-4">
      <input type="hidden" name="audience" value={audience} />
      <div role="radiogroup" aria-label="Who can join" className="grid gap-3 sm:grid-cols-2">
        {OPTIONS.map(({ value, label, hint, Icon }) => {
          const on = audience === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setAudience(value)}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
                on
                  ? "border-orange/60 bg-orange-soft"
                  : "border-line-strong hover:border-paper/30 hover:bg-ink-3/40",
              )}
            >
              <Icon
                className={cn("mt-0.5 size-5 shrink-0", on ? "text-orange" : "text-subtle")}
                strokeWidth={1.75}
              />
              <span>
                <span className="text-paper block text-sm font-medium">{label}</span>
                <span className="text-subtle mt-0.5 block text-xs leading-snug">{hint}</span>
              </span>
            </button>
          );
        })}
      </div>
      {audience === "country" ? (
        <Field label="Country" htmlFor="audienceCountry" required>
          <Select
            id="audienceCountry"
            name="audienceCountry"
            searchable
            defaultValue={defaults?.audienceCountry ?? ""}
          >
            <option value="">Select country</option>
            {COUNTRIES.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
    </div>
  );
}
