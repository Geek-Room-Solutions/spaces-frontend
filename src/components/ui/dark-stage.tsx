import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Full-bleed rounded section that is always dark. The `dark` class re-scopes the colour tokens,
 * so everything inside renders with the dark palette on a light page too.
 */
export function DarkStage({
  children,
  className,
  ...props
}: { children: ReactNode; className?: string } & React.ComponentProps<"section">) {
  return (
    <section className="px-3 sm:px-4" {...props}>
      <div
        className={cn(
          "dark bg-ink text-paper relative isolate mx-auto max-w-[1920px] overflow-hidden rounded-[40px] py-24 sm:py-28",
          className,
        )}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(45%_60%_at_100%_0%,rgb(255_90_31/0.26),transparent_70%),radial-gradient(40%_50%_at_0%_100%,rgb(25_179_191/0.15),transparent_70%)]"
        />
        {children}
      </div>
    </section>
  );
}
