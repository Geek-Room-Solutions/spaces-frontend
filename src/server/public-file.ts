import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

// Kept per server instance, so each file is read once. Failures aren't kept.
const loaded = new Map<string, Promise<Buffer>>();

/** A file from public/ (e.g. "images/doomsday/icit.png"), for server code that draws with it. */
export function readPublicFile(file: string): Promise<Buffer> {
  const key = file.replace(/^\/+/, "");
  let p = loaded.get(key);
  if (!p) {
    p = readFile(path.join(process.cwd(), "public", key));
    p.catch(() => loaded.delete(key));
    loaded.set(key, p);
  }
  return p;
}
