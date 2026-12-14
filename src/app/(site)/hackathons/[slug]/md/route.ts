import { siteConfig } from "@/config/site";
import { getProgramPage } from "@/lib/api/programs";
import { programMarkdown } from "@/lib/program-facts";

// Same freshness as the event page.
export const revalidate = 600;

/**
 * The event as Markdown (served at /hackathons/<slug>.md): the facts, schedule, tracks,
 * prizes, rules and FAQs the page shows, for AI assistants and agents that read Markdown.
 */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getProgramPage(slug);
  if (!page) return new Response("Not found\n", { status: 404 });
  return new Response(programMarkdown(page.program), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // The HTML page is the original; this is a reading copy for agents.
      Link: `<${siteConfig.url}/hackathons/${slug}>; rel="canonical"`,
    },
  });
}
