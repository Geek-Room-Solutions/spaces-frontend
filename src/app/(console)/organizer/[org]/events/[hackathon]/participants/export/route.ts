import { hackathonApiPath, streamDownload } from "@/lib/api/console/read";

/**
 * Participants CSV (`GET /api/v1/hackathons/{id}/participants/export`) with the page's filters.
 * Contact details leave the platform here, so the API requires the participants responsibility.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon: id } = await params;
  const query: Record<string, string[]> = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    if (key === "orgId") continue;
    (query[key] ??= []).push(value);
  }
  return streamDownload(hackathonApiPath(id, "/participants/export"), { ...query, orgId: [org] });
}
