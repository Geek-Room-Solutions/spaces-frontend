"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="flex min-h-[80dvh] items-center pt-36 pb-24">
      <Container className="flex flex-col items-center text-center">
        <span className="bg-orange-soft text-orange grid size-14 place-items-center rounded-2xl">
          <TriangleAlert className="size-6" />
        </span>
        <h1 className="text-paper mt-6 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
          Something went wrong.
        </h1>
        <p className="text-muted mt-4 max-w-md text-lg leading-relaxed">
          Try again, and if it keeps happening, let us know at team@geekroom.co.in.
        </p>
        {error.digest ? (
          <p className="bg-ink-3 text-subtle mt-5 rounded-full px-3 py-1 font-mono text-xs">
            Ref {error.digest}
          </p>
        ) : null}
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Button onClick={reset} size="lg">
            <RotateCcw className="size-4" /> Try again
          </Button>
          <ButtonLink href="/" variant="ghost" size="lg">
            Back home
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
