import { getSession } from "@/lib/auth";
import { teamRoundResults } from "@/server/round-results";

/** Whether the signed-in builder has a result in this event's published round (yes or no only). */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  const result = session ? Boolean(teamRoundResults(slug, session.user.email)?.mine.length) : false;
  return Response.json({ result }, { headers: { "Cache-Control": "private, no-store" } });
}
