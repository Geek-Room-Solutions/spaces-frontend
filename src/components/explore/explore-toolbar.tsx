"use client";

import { ArrowDownUp, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";

import {
  EXPLORE_ENTRY,
  EXPLORE_MODES,
  EXPLORE_SORTS,
  EXPLORE_TYPES,
  exploreHref,
  parseExploreFilters,
  type ExploreFilters,
} from "@/lib/explore";
import { GlassSelect } from "@/components/ui/glass-select";
import { cn } from "@/lib/utils";

const pill =
  "bg-ink-3/80 text-paper hover:bg-ink-4 cursor-pointer appearance-none rounded-full py-2 pr-3 pl-4 text-[13px] font-medium tracking-tight outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange/50";

function Picker({
  name,
  label,
  value,
  any,
  options,
}: {
  name: string;
  label: string;
  value?: string;
  any?: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <div className="relative shrink-0">
      <GlassSelect
        variant="plain"
        name={name}
        aria-label={label}
        defaultValue={value ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className={cn(pill, value && "bg-orange-soft text-orange hover:bg-orange-soft")}
      >
        {any ? <option value="">{any}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </GlassSelect>
    </div>
  );
}

/**
 * Search, filters and sort for /hackathons. It's a plain GET form, so it works without
 * JavaScript; with it, changes navigate in place and defaults stay out of the URL.
 */
export function ExploreToolbar({ filters }: { filters: ExploreFilters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const next = parseExploreFilters({ ...data, status: filters.status });
    startTransition(() => router.push(exploreHref(next), { scroll: false }));
  };

  return (
    <form
      action="/hackathons"
      onSubmit={onSubmit}
      aria-busy={pending}
      className={cn(
        "flex flex-col gap-2 transition-opacity md:flex-row md:items-center",
        pending && "opacity-60",
      )}
    >
      {filters.status !== "all" ? (
        <input type="hidden" name="status" value={filters.status} />
      ) : null}
      <label className="bg-ink-3/80 focus-within:bg-ink-2 focus-within:ring-orange/40 flex min-w-0 flex-1 items-center gap-2 rounded-full px-4 py-2 transition-[background-color,box-shadow] focus-within:ring-2 md:max-w-sm">
        <Search className="text-subtle size-4 shrink-0" />
        <span className="sr-only">Search hackathons</span>
        <input
          key={filters.q}
          type="search"
          name="q"
          defaultValue={filters.q}
          maxLength={80}
          placeholder="Search by name, city or organizer"
          className="text-paper placeholder:text-subtle w-full bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {filters.q ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => router.push(exploreHref(filters, { q: "" }), { scroll: false })}
            className="bg-ink-4 text-muted hover:text-paper grid size-5 place-items-center rounded-full"
          >
            <X className="size-3" />
          </button>
        ) : null}
      </label>

      <div className="-mx-1 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-1 md:mx-0 md:flex-1 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        <Picker
          name="mode"
          label="Mode"
          any="Any mode"
          value={filters.mode}
          options={EXPLORE_MODES}
        />
        <Picker
          name="type"
          label="Type"
          any="Any type"
          value={filters.type}
          options={EXPLORE_TYPES}
        />
        <Picker
          name="entry"
          label="Participation"
          any="Teams or solo"
          value={filters.entry}
          options={EXPLORE_ENTRY}
        />

        <div className="text-muted hover:text-paper relative ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full py-2 pr-3 pl-3 text-[13px] font-medium transition-colors">
          <ArrowDownUp className="size-3.5" />
          <GlassSelect
            variant="plain"
            name="sort"
            aria-label="Sort"
            defaultValue={filters.sort}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          >
            {EXPLORE_SORTS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </GlassSelect>
        </div>
      </div>
      <noscript>
        <button type="submit" className="bg-paper text-ink rounded-full px-4 py-2 text-sm">
          Apply
        </button>
      </noscript>
    </form>
  );
}
