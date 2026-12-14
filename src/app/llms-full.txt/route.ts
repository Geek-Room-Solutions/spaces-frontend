import { llmsFullTxt, markdownResponse } from "@/lib/llms";

// Events belong to the deployed database, never the image builder.
export const dynamic = "force-dynamic";

export async function GET() {
  return markdownResponse(await llmsFullTxt());
}
