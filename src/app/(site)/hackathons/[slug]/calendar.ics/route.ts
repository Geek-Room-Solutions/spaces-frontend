import { getProgramCalendar } from "@/lib/api/programs";

const SLUG = /^[a-z0-9-]{1,80}$/;

export const revalidate = 600;

/**
 * One-click "Add to calendar" for Apple Calendar, Outlook desktop and anything else.
 * The API renders the file (same bytes as before); this route keeps it on the site's URL.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ics = SLUG.test(slug) ? await getProgramCalendar(slug) : null;
  if (ics === null) return new Response("Not found", { status: 404 });
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.ics"`,
    },
  });
}
