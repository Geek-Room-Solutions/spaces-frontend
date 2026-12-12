import { readFile } from "node:fs/promises";
import path from "node:path";

import { getEventDashboard } from "@/lib/api/registrations";
import { getSession } from "@/lib/auth";
import { fillTeamCertificate } from "@/lib/certificates/fill-team-certificate";
import { teamRoundResults } from "@/server/round-results";

const ASSETS = path.join(process.cwd(), "src/assets/certificates");

const toArrayBuffer = (b: Buffer) =>
  b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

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
  const row = results?.mine.find((t) => t.id === id && t.rank);
  if (!results || !row?.rank) return new Response("Not found.", { status: 404 });

  const spec = results.round.certificate;
  const [template, display, mono] = await Promise.all([
    readFile(path.join(ASSETS, spec.template)),
    readFile(path.join(ASSETS, "fonts/inter-semibold.ttf")),
    readFile(path.join(ASSETS, "fonts/jetbrains-mono-medium.ttf")),
  ]);
  const pdf = await fillTeamCertificate(
    {
      template: toArrayBuffer(template),
      display: toArrayBuffer(display),
      mono: toArrayBuffer(mono),
    },
    spec.layout,
    { team: row.team, rank: row.rank },
  );
  const name = `${spec.file} - ${row.team}.pdf`;
  return new Response(pdf as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
