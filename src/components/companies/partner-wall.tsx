import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { partnerStories } from "@/content/companies";
import { partners } from "@/content/partners";
import { cn } from "@/lib/utils";

/**
 * Partner logos; hovering (or focusing) a tile with a story flips it to what we built together.
 */
export function PartnerWall({ className }: { className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4", className)}>
      {partners.map((p) => {
        const story = partnerStories[p.name];
        return (
          <li key={p.name}>
            <div
              tabIndex={story ? 0 : -1}
              className="group surface relative grid h-[112px] place-items-center overflow-hidden rounded-[22px] px-5 outline-none"
            >
              <Image
                src={p.logo}
                alt={p.name}
                width={160}
                height={48}
                className={cn(
                  "logo-mono h-10 w-auto max-w-[140px] object-contain transition-all duration-500",
                  story &&
                    "group-hover:-translate-y-6 group-hover:opacity-0 group-focus:-translate-y-6 group-focus:opacity-0",
                )}
              />
              {story ? (
                <>
                  <span
                    aria-hidden="true"
                    className="bg-orange absolute top-3 right-3 size-1.5 rounded-full"
                  />
                  <p className="text-paper absolute inset-x-4 translate-y-6 text-center text-[13px] leading-snug font-medium opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus:translate-y-0 group-focus:opacity-100">
                    <span className="text-orange block text-[11px] font-semibold">{p.name}</span>
                    {story}
                  </p>
                </>
              ) : null}
            </div>
          </li>
        );
      })}
      {/* Fills the last row and doubles as the ask. */}
      <li>
        <Link
          href="/contact-us?topic=partnership"
          className="group border-line-strong hover:border-orange text-muted hover:text-orange grid h-[112px] place-items-center rounded-[22px] border border-dashed transition-colors"
        >
          <span className="flex items-center gap-2 text-[14px] font-medium">
            <Plus className="size-4 transition-transform group-hover:rotate-90" /> Your logo here
          </span>
        </Link>
      </li>
    </ul>
  );
}
