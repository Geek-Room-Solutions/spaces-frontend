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
 * The published round results for an event, narrowed to the signed-in builder's own rows. The
 * list comes from the event's submissions: a row lists the account that submitted the project
 * and the teammates named in the submission form, so registering (or being on a Spaces team)
 * is neither needed nor enough. Null when the event has no round results.
 */
export function teamRoundResults(
  slug: string,
  email: string,
): { round: PrivateRoundResults; mine: PrivateTeamResult[] } | null {
  const round = BY_SLUG[slug];
  if (!round) return null;
  const me = hash(email);
  return { round, mine: round.teams.filter((t) => t.contacts.includes(me)) };
}

/** Events where the builder has a published round result, with that round's title. */
export function eventsWithMyResults(email: string): { slug: string; title: string }[] {
  return Object.values(BY_SLUG)
    .filter((r) => teamRoundResults(r.slug, email)?.mine.length)
    .map((r) => ({ slug: r.slug, title: r.title }));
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
