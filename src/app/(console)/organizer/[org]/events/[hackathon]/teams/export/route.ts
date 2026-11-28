import { hackathonApiPath, streamDownload } from "@/lib/api/console/read";

/** Teams CSV (`GET /api/v1/hackathons/{id}/teams/export`); needs the participants responsibility. */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon: id } = await params;
  return streamDownload(hackathonApiPath(id, "/teams/export"), { orgId: org });
}
