"use client";

import { useState } from "react";

import { COUNTRIES } from "@/lib/countries";
import { PLATFORM_SUGGESTIONS } from "@/lib/location";

import { ChoiceCards, type Choice } from "./choice-cards";
import { Field, Input, Select } from "./ui";

export type Mode = "online" | "offline" | "hybrid";

export const MODES: readonly Choice<Mode>[] = [
  { value: "online", label: "Online", hint: "Fully virtual" },
  { value: "offline", label: "In person", hint: "At a venue" },
  { value: "hybrid", label: "Hybrid", hint: "Online rounds, in-person finale" },
];

/**
 * Where an event happens. Online asks only for the platform; in person asks for the country
 * (list), state and city (free text) and an optional venue; hybrid asks for both. Fields that
 * don't apply aren't rendered, so they're never submitted.
 */
export function LocationFields({
  defaults = {},
  mode: controlled,
  onModeChange,
  strict = false,
  platformOptional = false,
}: {
  defaults?: {
    mode?: Mode;
    country?: string | null;
    region?: string | null;
    cityName?: string | null;
    venue?: string | null;
    onlinePlatform?: string | null;
  };
  /** Pass to control the mode from a parent (the wizard validates per mode). */
  mode?: Mode | null;
  onModeChange?: (mode: Mode | null) => void;
  /** New events: state and venue are required too. */
  strict?: boolean;
  /** Imported events may not have announced their online platform yet. */
  platformOptional?: boolean;
}) {
  const [own, setOwn] = useState<Mode | null>(defaults.mode ?? null);
  const mode = controlled !== undefined ? controlled : own;
  const setMode = (m: Mode | null) => {
    setOwn(m);
    onModeChange?.(m);
  };
  const venue = defaults.venue && defaults.venue !== "Online" ? defaults.venue : "";

  return (
    <div className="space-y-5">
      <ChoiceCards
        name="mode"
        label="How it runs"
        required
        choices={MODES}
        value={mode}
        onChange={setMode}
      />

      {mode === "online" || mode === "hybrid" ? (
        <Field
          label="Online platform"
          htmlFor="onlinePlatform"
          required={!platformOptional}
          hint={
            mode === "hybrid"
              ? "Where the online rounds run."
              : "Where participants meet, e.g. Discord or Zoom."
          }
        >
          <Input
            id="onlinePlatform"
            name="onlinePlatform"
            list="platform-suggestions"
            maxLength={80}
            required={!platformOptional}
            defaultValue={defaults.onlinePlatform ?? ""}
            placeholder="Discord"
          />
          <datalist id="platform-suggestions">
            {PLATFORM_SUGGESTIONS.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </Field>
      ) : null}

      {mode === "offline" || mode === "hybrid" ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Country" htmlFor="country" required>
            <Select id="country" name="country" defaultValue={defaults.country ?? "IN"} required>
              {COUNTRIES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="State / province" htmlFor="region" required={strict}>
            <Input
              id="region"
              name="region"
              maxLength={80}
              required={strict}
              autoComplete="address-level1"
              defaultValue={defaults.region ?? ""}
              placeholder="Uttar Pradesh"
            />
          </Field>
          <Field label="City" htmlFor="cityName" required>
            <Input
              id="cityName"
              name="cityName"
              maxLength={80}
              required
              autoComplete="address-level2"
              defaultValue={defaults.cityName ?? ""}
              placeholder="Noida"
            />
          </Field>
          <Field
            label="Venue"
            htmlFor="venue"
            required={strict}
            hint={strict ? "Campus, office or hall." : "Campus, office or hall. Optional."}
          >
            <Input
              id="venue"
              name="venue"
              maxLength={160}
              required={strict}
              defaultValue={venue}
              placeholder="Partner office, Sector 62"
            />
          </Field>
        </div>
      ) : null}
    </div>
  );
}
