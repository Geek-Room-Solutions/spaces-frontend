import { ArrowLeft } from "lucide-react";

import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <>
      <div aria-hidden="true" className="ambient pointer-events-none fixed inset-0 -z-10" />
      <Navbar />
      <main className="flex min-h-[80dvh] items-center pt-36 pb-24">
        <Container className="flex flex-col items-center text-center">
          <p className="text-gradient text-[clamp(6rem,24vw,12rem)] leading-none font-semibold tracking-[-0.07em]">
            404
          </p>
          <h1 className="text-paper mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            This page went offline.
          </h1>
          <p className="text-muted mt-4 max-w-md text-lg leading-relaxed">
            The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you
            back to building.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/" size="lg">
              <ArrowLeft className="size-4" /> Back home
            </ButtonLink>
            <ButtonLink href="/hackathons" variant="ghost" size="lg">
              Browse hackathons
            </ButtonLink>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
