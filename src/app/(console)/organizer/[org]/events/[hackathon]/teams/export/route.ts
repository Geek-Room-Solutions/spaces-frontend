import { csvResponse, toCsv } from "@/lib/csv";
import { can, getHackathonAccess } from "@/server/access";
import { listTeams } from "@/server/console/teams";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon: id } = await params;
  const access = await getHackathonAccess(id);
  if (!access || access.org.id !== org) return new Response("Not found", { status: 404 });
  if (!can(access, "participants")) return new Response("Forbidden", { status: 403 });

  const teams = await listTeams(id);
  const csv = toCsv(
    [
      "Team",
      "Track",
      "Members",
      "Leader",
      "Leader email",
      "Roster",
      "Submissions",
      "Invite code",
      "Created at",
    ],
    teams.map((t) => [
      t.name,
      t.track,
      t.members,
      t.leaderName,
      t.leaderEmail,
      (t.roster ?? []).map((m) => `${m.name} <${m.email}>`).join("; "),
      t.submissions,
      t.inviteCode,
      t.createdAt.toISOString(),
    ]),
  );
  return csvResponse(`${access.hackathon.slug}-teams.csv`, csv);
}
