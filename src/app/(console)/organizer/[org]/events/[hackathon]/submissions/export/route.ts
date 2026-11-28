import { csvResponse, toCsv } from "@/lib/csv";
import { slugify } from "@/lib/utils";
import { can, getHackathonAccess } from "@/server/access";
import { exportSubmissions } from "@/server/console/submissions";

/** One round's submissions with every answer, for offline judging. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon: id } = await params;
  const access = await getHackathonAccess(id);
  if (!access || access.org.id !== org) return new Response("Not found", { status: 404 });
  if (!can(access, "submissions")) return new Response("Forbidden", { status: 403 });

  const phaseId = new URL(request.url).searchParams.get("phase") ?? "";
  const data = await exportSubmissions(id, phaseId);
  if (!data) return new Response("Not found", { status: 404 });
  const { phase, rows } = data;

  const csv = toCsv(
    [
      "Project",
      "Team",
      "Submitted by",
      "Email",
      "Status",
      "Submitted at",
      ...phase.questions.map((q) => q.label),
    ],
    rows.map((r) => [
      r.title,
      r.team?.name ?? "",
      r.author.name,
      r.author.email,
      r.status,
      r.updatedAt.toISOString(),
      ...phase.questions.map((q) => r.answers[q.id]),
    ]),
  );
  return csvResponse(`${access.hackathon.slug}-${slugify(phase.title)}-submissions.csv`, csv);
}
