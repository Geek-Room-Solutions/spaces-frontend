"use client";

import {
  getCountryCallingCode,
  isSupportedCountry,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode as PhoneCountry,
} from "libphonenumber-js";
import { useState } from "react";

import { fieldClass } from "@/components/forms/field-class";
import { GlassSelect } from "@/components/ui/glass-select";
import { COUNTRIES, countryName } from "@/lib/countries";
import { cn } from "@/lib/utils";

const flag = (code: string) =>
  String.fromCodePoint(...[...code].map((ch) => 0x1f1a5 + ch.charCodeAt(0)));

/** Every country with a dialling code, A–Z by name. */
const DIAL = COUNTRIES.filter(([code]) => isSupportedCountry(code)).map(([code, name]) => ({
  code: code as PhoneCountry,
  name,
  dial: getCountryCallingCode(code as PhoneCountry),
}));

const supported = (c: string | null | undefined): c is PhoneCountry => !!c && isSupportedCountry(c);

/** The number in international form (+919876543210) when it parses, else what was typed. */
function international(typed: string, country: PhoneCountry) {
  const t = typed.trim();
  if (!t) return "";
  const parsed = parsePhoneNumberFromString(t, country);
  if (parsed) return parsed.number;
  return t.startsWith("+") ? t : `+${getCountryCallingCode(country)}${t}`;
}

/**
 * A phone field with a country-code picker (every country, searchable). It posts one value,
 * `name`, in international form (+919876543210); the API checks it with the same
 * libphonenumber rules and stores that form. A saved number opens on its own country.
 */
export function PhoneInput({
  id,
  name = "phone",
  defaultValue,
  defaultCountry,
  required,
  invalid,
  className,
}: {
  id: string;
  name?: string;
  defaultValue?: string | null;
  /** The person's country, if known; India otherwise. */
  defaultCountry?: string | null;
  required?: boolean;
  /** An error from the server for this field. */
  invalid?: boolean;
  className?: string;
}) {
  const fallback: PhoneCountry = supported(defaultCountry) ? defaultCountry : "IN";
  const saved = defaultValue ? parsePhoneNumberFromString(defaultValue, fallback) : undefined;
  const [country, setCountry] = useState<PhoneCountry>(
    saved?.country && supported(saved.country) ? saved.country : fallback,
  );
  const [typed, setTyped] = useState(
    saved?.country ? saved.formatNational() : (defaultValue ?? ""),
  );
  const [touched, setTouched] = useState(false);

  const value = international(typed, country);
  const bad = !!typed.trim() && !isValidPhoneNumber(value);
  const showError = (touched && bad) || invalid;

  function onBlur() {
    setTouched(true);
    // A pasted "+44 …" switches the picker to that country.
    const parsed = parsePhoneNumberFromString(typed.trim(), country);
    if (parsed?.country && parsed.country !== country && supported(parsed.country)) {
      setCountry(parsed.country);
      setTyped(parsed.formatNational());
    }
  }

  return (
    <div className={className}>
      <div className="flex gap-2">
        <div className="w-32 shrink-0 sm:w-36">
          <GlassSelect
            aria-label="Country code"
            searchable
            value={country}
            onChange={(e) => setCountry(e.currentTarget.value as PhoneCountry)}
          >
            {DIAL.map((c) => (
              <option key={c.code} value={c.code}>
                {`${flag(c.code)} +${c.dial} ${c.name}`}
              </option>
            ))}
          </GlassSelect>
        </div>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={onBlur}
          placeholder={country === "IN" ? "98765 43210" : "Phone number"}
          aria-invalid={showError || undefined}
          aria-describedby={showError ? `${id}-error` : undefined}
          className={cn(fieldClass, "min-w-0 flex-1")}
        />
      </div>
      <input type="hidden" name={name} value={value} />
      {touched && bad ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-500">
          Enter a valid phone number for {countryName(country) ?? country}
        </p>
      ) : null}
    </div>
  );
}
