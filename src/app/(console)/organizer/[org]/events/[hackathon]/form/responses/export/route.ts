import { hackathonApiPath, streamDownload } from "@/lib/api/console/read";

/**
 * Responses CSV (`GET /api/v1/hackathons/{id}/form/responses/export`). Contact details leave
 * the platform here, so the API requires the participants responsibility.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon: id } = await params;
  return streamDownload(hackathonApiPath(id, "/form/responses/export"), { orgId: [org] });
}
