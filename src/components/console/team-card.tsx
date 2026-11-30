import { Avatar } from "@/components/console/participant-profile";
import { Badge } from "@/components/ui/badge";
import type { TeamRow } from "@/lib/api/console/participants";
import { formatStamp } from "@/lib/dates";

/** A team at a glance: members, track, invite code and where it stands. */
export function TeamCard({
  team: t,
  max,
  roundTitle,
  status,
}: {
  team: TeamRow;
  max: number;
  /** The round shown on the Teams page, and the team's result in it. */
  roundTitle: string | null;
  status: string | null;
}) {
  const roster = t.roster ?? [];
  return (
    <div className="space-y-5">
      <header className="flex items-start gap-4 pr-8">
        <Avatar name={t.name} size={14} />
        <div className="min-w-0 space-y-1">
          <h2 className="text-paper text-lg font-semibold tracking-tight">{t.name}</h2>
          <p className="text-muted text-sm">
            Led by {t.leaderName} ·{" "}
            <a href={`mailto:${t.leaderEmail}`} className="hover:text-paper">
              {t.leaderEmail}
            </a>
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Badge>
              {t.members} / {max} members
            </Badge>
            {t.track ? <Badge tone="teal">{t.track}</Badge> : null}
            {roundTitle ? (
              <Badge tone={status ? "orange" : "neutral"}>
                {roundTitle} · {status ?? "Not submitted"}
              </Badge>
            ) : null}
          </div>
        </div>
      </header>

      <section className="border-line border-t pt-4">
        <h3 className="text-subtle mb-3 text-[11px] font-semibold tracking-wider uppercase">
          Members
        </h3>
        {roster.length ? (
          <ul className="divide-line divide-y">
            {roster.map((m) => (
              <li key={m.email} className="flex items-center gap-3 py-2.5">
                <Avatar name={m.name} />
                <div className="min-w-0 flex-1">
                  <p className="text-paper truncate text-sm font-medium">
                    {m.name}
                    {m.email === t.leaderEmail ? (
                      <span className="text-orange ml-2 text-xs font-normal">Leader</span>
                    ) : null}
                  </p>
                  <p className="text-subtle truncate text-xs">
                    <a href={`mailto:${m.email}`} className="hover:text-paper">
                      {m.email}
                    </a>
                    {m.organisation ? ` · ${m.organisation}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-subtle text-sm">No active members.</p>
        )}
      </section>

      <section className="border-line grid grid-cols-2 gap-4 border-t pt-4 text-sm sm:grid-cols-3">
        <div>
          <p className="text-subtle text-xs">Invite code</p>
          <p className="text-paper font-mono">{t.inviteCode}</p>
        </div>
        <div>
          <p className="text-subtle text-xs">Submissions</p>
          <p className="text-paper">{t.submissions}</p>
        </div>
        <div>
          <p className="text-subtle text-xs">Created</p>
          <p className="text-paper">{formatStamp(t.createdAt.toISOString())}</p>
        </div>
      </section>
    </div>
  );
}
