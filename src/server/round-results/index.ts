import "server-only";

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { fillTeamCertificate } from "@/lib/certificates/fill-team-certificate";

import { inferathonRound2 } from "./infer-a-thon-round-2";
import type { PrivateRoundResults, PrivateTeamResult } from "./types";

export type { PrivateRoundResults, PrivateTeamResult } from "./types";

const BY_SLUG: Record<string, PrivateRoundResults> = { [inferathonRound2.slug]: inferathonRound2 };

const hash = (email: string) =>
  createHash("sha256").update(email.trim().toLowerCase()).digest("hex");

/**
 * The published round results for an event, narrowed to the rows of one builder's team: those
 * listing the builder's email or a teammate's. Null when the event has none.
 */
export function teamRoundResults(
  slug: string,
  emails: string[],
): { round: PrivateRoundResults; mine: PrivateTeamResult[] } | null {
  const round = BY_SLUG[slug];
  if (!round) return null;
  const ours = new Set(emails.filter(Boolean).map(hash));
  return { round, mine: round.teams.filter((t) => t.contacts.some((c) => ours.has(c))) };
}

/** Every team's result in an event's published round, for its organizers. */
export function roundResultsFor(slug: string): PrivateRoundResults | null {
  return BY_SLUG[slug] ?? null;
}

const ASSETS = path.join(process.cwd(), "src/assets/certificates");
const toArrayBuffer = (b: Buffer) =>
  b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

/** A team's certificate as a PDF download response. Callers check who may have it. */
export async function certificateResponse(round: PrivateRoundResults, row: PrivateTeamResult) {
  if (!row.rank) return new Response("Not found.", { status: 404 });
  const spec = round.certificate;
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
