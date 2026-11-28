import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { hackathonPerson } from "@/db/schema";
import { csvResponse, toCsv } from "@/lib/csv";
import { can, getHackathonAccess } from "@/server/access";

const KINDS = { judge: "judges", mentor: "mentors", contact: "contacts" } as const;

/** Judges, mentors or contacts on record, with their contact details. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string; kind: string }> },
) {
  const { org, hackathon: id, kind } = await params;
  if (!(kind in KINDS)) return new Response("Not found", { status: 404 });
  const k = kind as keyof typeof KINDS;
  const access = await getHackathonAccess(id);
  if (!access || access.org.id !== org) return new Response("Not found", { status: 404 });
  // Phone numbers and emails leave the platform here.
  if (!can(access, "program")) return new Response("Forbidden", { status: 403 });

  const rows = await db.query.hackathonPerson.findMany({
    where: and(eq(hackathonPerson.hackathonId, id), eq(hackathonPerson.kind, k)),
    orderBy: [asc(hackathonPerson.createdAt)],
  });
  const csv = toCsv(
    ["Name", "Email", "Phone", "Role / company", "LinkedIn", "About", "On public page", "Added"],
    rows.map((p) => [
      p.name,
      p.email,
      p.phone,
      p.industry,
      p.linkedinUrl,
      p.about,
      p.showOnPage ? "Yes" : "No",
      p.createdAt.toISOString(),
    ]),
  );
  return csvResponse(`${access.hackathon.slug}-${KINDS[k]}.csv`, csv);
}
