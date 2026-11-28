"use client";

import { Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { SubmitButton } from "@/components/forms/action-form";
import { cn } from "@/lib/utils";

/**
 * Email toggle and publish button for the new-announcement form. Shows how many people
 * the chosen audience reaches, and gives each form one publish token (renewed when the
 * form resets) so a double click or retry can't publish or email twice.
 */
export function AnnouncementPublish({
  sizes,
}: {
  sizes: { tracks: Record<string, number>; rounds: Record<string, number> } & Partial<
    Record<"everyone" | "approved" | "pending" | "shortlisted", number>
  >;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState(false);
  const [reach, setReach] = useState<number | null>(null);

  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    const read = () => {
      const data = new FormData(form);
      const audience = String(data.get("audience") ?? "everyone");
      const track = String(data.get("audienceTrackId") ?? "");
      const round = String(data.get("audienceRoundId") ?? "");
      setReach(
        audience === "track"
          ? track
            ? (sizes.tracks[track] ?? 0)
            : null
          : audience === "round"
            ? round
              ? (sizes.rounds[round] ?? 0)
              : null
            : (sizes[audience as "everyone"] ?? 0),
      );
    };
    const reset = () => {
      setToken(crypto.randomUUID());
      setEmail(false);
      // Reset fires before the fields hold their defaults again.
      setTimeout(read);
    };
    reset();
    form.addEventListener("change", read);
    form.addEventListener("reset", reset);
    return () => {
      form.removeEventListener("change", read);
      form.removeEventListener("reset", reset);
    };
  }, [sizes]);

  const people =
    reach === null ? "the chosen group" : `${reach} ${reach === 1 ? "person" : "people"}`;
  return (
    <div ref={root} className="space-y-4">
      <input type="hidden" name="draftToken" value={token} />
      <label
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
          email ? "border-orange/60 bg-orange/5" : "border-line hover:border-line-strong",
        )}
      >
        <input
          type="checkbox"
          name="email"
          checked={email}
          onChange={(e) => setEmail(e.target.checked)}
          className="accent-orange mt-0.5 size-4 shrink-0"
        />
        <span className="min-w-0">
          <span className="text-paper flex items-center gap-2 text-sm font-medium">
            <Mail className="size-4" /> Also email it to everyone in this audience
          </span>
          <span className="text-subtle mt-1 block text-xs leading-relaxed">
            Goes to {people} from noreply@geekroom.co.in, with a link to their dashboard. Sent once;
            editing the announcement later won&apos;t email again.
          </span>
        </span>
      </label>
      <SubmitButton variant="accent" disabled={!token || (email && reach === 0)}>
        {email ? `Publish and email ${reach === null ? "" : people}`.trim() : "Publish"}
      </SubmitButton>
    </div>
  );
}
