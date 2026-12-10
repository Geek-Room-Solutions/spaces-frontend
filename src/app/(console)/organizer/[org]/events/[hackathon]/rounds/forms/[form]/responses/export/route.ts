import { hackathonApiPath, streamDownload } from "@/lib/api/console/read";

/**
 * One round form's responses as CSV (`GET /api/v1/hackathons/{id}/rounds/forms/{formId}/
 * responses/export`). Contact details leave the platform here, so the API requires the
 * participants responsibility.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string; form: string }> },
) {
  const { org, hackathon: id, form } = await params;
  return streamDownload(
    hackathonApiPath(id, `/rounds/forms/${encodeURIComponent(form)}/responses/export`),
    { orgId: [org] },
  );
}
