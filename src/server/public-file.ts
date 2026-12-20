import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { getCloudflareContext } from "@opennextjs/cloudflare";

type AssetsBinding = { fetch(input: URL | string): Promise<Response> };

/** The Worker's static assets (wrangler.jsonc `assets.binding`), or null when not on Cloudflare. */
function cloudflareAssets(): AssetsBinding | null {
  try {
    return (getCloudflareContext().env as { ASSETS?: AssetsBinding }).ASSETS ?? null;
  } catch {
    // `next dev` and Node hosting have no Cloudflare context.
    return null;
  }
}

async function load(file: string, origin: string): Promise<Buffer> {
  const assets = cloudflareAssets();
  if (!assets) return readFile(path.join(process.cwd(), "public", file));
  const res = await assets.fetch(new URL(file, origin));
  if (!res.ok) throw new Error(`Static asset /${file} answered ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Kept per isolate, so a warm Worker reads each file once. Failures aren't kept.
const loaded = new Map<string, Promise<Buffer>>();

/**
 * A file from public/ (e.g. "images/doomsday/icit.png"), for server code that draws with it.
 * Cloudflare Workers have no project file system, so there it comes from the static assets
 * binding; under `next dev` or Node it is read from disk.
 */
export function readPublicFile(file: string, request: Request): Promise<Buffer> {
  const key = file.replace(/^\/+/, "");
  let p = loaded.get(key);
  if (!p) {
    p = load(key, new URL(request.url).origin);
    p.catch(() => loaded.delete(key));
    loaded.set(key, p);
  }
  return p;
}
