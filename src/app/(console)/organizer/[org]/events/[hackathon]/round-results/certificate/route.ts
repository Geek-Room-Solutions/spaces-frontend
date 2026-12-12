import { can, getHackathonAccess } from "@/server/access";
import { certificateResponse, roundResultsFor } from "@/server/round-results";

/** Any team's round certificate, for organizers with the participants responsibility. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon } = await params;
  const access = await getHackathonAccess(hackathon, org);
  if (!access || access.org.id !== org || !can(access, "participants"))
    return new Response("Not found.", { status: 404 });
  const round = roundResultsFor(access.hackathon.slug);
  const row = round?.teams.find((t) => t.id === new URL(request.url).searchParams.get("team"));
  if (!round || !row) return new Response("Not found.", { status: 404 });
  return certificateResponse(round, row);
}
