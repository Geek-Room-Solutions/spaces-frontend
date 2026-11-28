import { hackathonApiPath, streamDownload } from "@/lib/api/console/read";

const KINDS = ["judge", "mentor", "contact"];

/**
 * Judges, mentors or contacts on record, with their contact details
 * (`GET /api/v1/hackathons/{id}/people/{kind}/export`; needs the program responsibility).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string; kind: string }> },
) {
  const { org, hackathon: id, kind } = await params;
  if (!KINDS.includes(kind)) return new Response("Not found", { status: 404 });
  return streamDownload(hackathonApiPath(id, `/people/${kind}/export`), { orgId: org });
}
