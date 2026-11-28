import { Award, Check, Copy, QrCode, Search, Upload } from "lucide-react";

import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

function Tile({
  title,
  body,
  className,
  children,
}: {
  title: string;
  body: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <li className={cn("surface reveal flex flex-col overflow-hidden rounded-[32px]", className)}>
      <div className="p-7 pb-0 sm:p-8 sm:pb-0">
        <h3 className="text-paper text-xl font-semibold tracking-[-0.025em] sm:text-2xl">
          {title}
        </h3>
        <p className="text-muted mt-2 max-w-md text-[15px] leading-relaxed">{body}</p>
      </div>
      {/* Illustrations are plain HTML so they theme and scale with the page. */}
      <div aria-hidden="true" className="relative mt-8 flex flex-1 items-end px-7 sm:px-8">
        {children}
      </div>
    </li>
  );
}

const ROUNDS = [
  { name: "Registration", state: "done" },
  { name: "Idea submission", state: "done" },
  { name: "Prototype round", state: "now" },
  { name: "Grand finale", state: "next" },
] as const;

export function HowItWorks() {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <SectionHeading
          align="center"
          eyebrow="How it works"
          title="One account."
          highlight="Every program."
          description="Find a hackathon, form a team and ship your build: registration, rounds, results and certificates all live in My Programs."
        />

        <ul className="mt-16 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Tile
            className="lg:col-span-2"
            title="Track every round in one place"
            body="Your registrations, team, submissions and announcements sit together, so nothing gets lost in a group chat."
          >
            <div className="glass-strong w-full max-w-xl rounded-t-3xl p-5 pb-6">
              <div className="flex items-center justify-between">
                <p className="text-paper text-sm font-semibold">Global AI Hackathon</p>
                <span className="bg-success-soft text-success rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                  Approved
                </span>
              </div>
              <ol className="mt-5 space-y-3">
                {ROUNDS.map((r) => (
                  <li key={r.name} className="flex items-center gap-3">
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full",
                        r.state === "done" && "bg-paper text-ink",
                        r.state === "now" && "bg-orange text-white",
                        r.state === "next" && "border-line-strong border",
                      )}
                    >
                      {r.state === "done" ? (
                        <Check className="size-3.5" strokeWidth={3} />
                      ) : r.state === "now" ? (
                        <Upload className="size-3" strokeWidth={2.5} />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        "flex-1 text-sm",
                        r.state === "next" ? "text-subtle" : "text-paper",
                      )}
                    >
                      {r.name}
                    </span>
                    {r.state === "now" ? (
                      <span className="text-orange text-xs font-medium">Due in 2 days</span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          </Tile>

          <Tile
            title="Discover in seconds"
            body="Filter by format, city or status, and see what's open right now."
          >
            <div className="w-full space-y-2.5 pb-8">
              <div className="bg-ink-3 flex items-center gap-2 rounded-full px-4 py-2.5">
                <Search className="text-subtle size-4" />
                <span className="text-subtle text-sm">AI hackathons in Delhi</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {["Hackathons", "Online", "Open now"].map((c, i) => (
                  <span
                    key={c}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-medium",
                      i === 0 ? "bg-paper text-ink" : "bg-ink-3 text-muted",
                    )}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </Tile>

          <Tile
            title="Team up with a code"
            body="Create a team, share the invite code, pick your track."
          >
            <div className="w-full pb-8">
              <div className="border-line-strong flex items-center justify-between rounded-2xl border border-dashed px-5 py-4">
                <span className="text-paper font-mono text-xl font-medium tracking-[0.2em]">
                  GR-7Q2X
                </span>
                <span className="bg-ink-3 text-paper grid size-9 place-items-center rounded-full">
                  <Copy className="size-4" />
                </span>
              </div>
              <div className="mt-4 flex -space-x-2">
                {["bg-orange", "bg-teal", "bg-paper", "bg-ink-4"].map((c, i) => (
                  <span key={i} className={cn("ring-ink-2 size-8 rounded-full ring-2", c)} />
                ))}
              </div>
            </div>
          </Tile>

          <Tile
            title="Walk in with your pass"
            body="An entry code for in-person finales, checked in at the door."
          >
            <div className="w-full pb-8">
              <div className="bg-paper text-ink flex items-center gap-4 rounded-2xl p-4">
                <span className="bg-ink text-paper grid size-14 shrink-0 place-items-center rounded-xl">
                  <QrCode className="size-8" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">Entry pass</span>
                  <span className="block text-xs opacity-60">Team Alpha · Seat 042</span>
                </span>
              </div>
            </div>
          </Tile>

          <Tile
            title="Get results and certificates"
            body="Winners are announced on the program page and certificates land in your dashboard."
          >
            <div className="w-full pb-8">
              <div className="bg-orange-soft flex items-center gap-4 rounded-2xl p-4">
                <span className="bg-orange grid size-12 shrink-0 place-items-center rounded-xl text-white">
                  <Award className="size-6" />
                </span>
                <span>
                  <span className="text-paper block text-sm font-semibold">
                    1st place, AI track
                  </span>
                  <span className="text-muted block text-xs">Certificate ready to download</span>
                </span>
              </div>
            </div>
          </Tile>
        </ul>
      </Container>
    </section>
  );
}
