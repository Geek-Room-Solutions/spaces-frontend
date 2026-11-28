import { eventPagePath, streamDownload } from "@/lib/api/console/read";

/** One round's submissions with every answer, for offline judging. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon: id } = await params;
  const phase = new URL(request.url).searchParams.get("phase") ?? "";
  return streamDownload(eventPagePath(org, id, "/submissions/export"), { phase });
}
