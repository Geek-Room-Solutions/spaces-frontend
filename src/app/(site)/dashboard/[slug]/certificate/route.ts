import { getEventDashboard } from "@/lib/api/registrations";
import { getSession } from "@/lib/auth";
import { certificateResponse, teamRoundResults } from "@/server/round-results";

/**
 * A team's round certificate (`?team=<result id>`), built on the server for a signed-in builder
 * on that team only; nobody else can download it.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) return new Response("Sign in to download your certificate.", { status: 401 });
  const data = await getEventDashboard(slug, "submissions");
  if (!data?.registration) return new Response("Not found.", { status: 404 });

  const emails = [
    session.user.email,
    ...(data.registration.team?.members.map((m) => m.email) ?? []),
  ];
  const results = teamRoundResults(slug, emails);
  const id = new URL(request.url).searchParams.get("team");
  const row = results?.mine.find((t) => t.id === id);
  if (!results || !row) return new Response("Not found.", { status: 404 });
  return certificateResponse(results.round, row);
}
