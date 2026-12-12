/**
 * Round results anyone may see on an event page: who advances, never ranks or scores. Each
 * team's own rank, scores and certificate are private, in its dashboard
 * (src/server/round-results).
 */
export type PublicRoundResults = {
  title: string;
  next: { title: string; date: string };
  /** Teams advancing, alphabetical so the order says nothing about rank. */
  advancing: { team: string; project: string }[];
};

export const publicRoundResults: Record<string, PublicRoundResults> = {
  "infer-a-thon-superlinked": {
    title: "Round 2 · Mentoring round",
    next: { title: "Final round", date: "20 December 2026" },
    advancing: [
      { team: "AARK", project: "Eniloop" },
      { team: "Afnaan Ayub", project: "SpecProxy" },
      { team: "batgirl", project: "RASTREA" },
      { team: "BilotaAI", project: "Surya Desk" },
      { team: "Japan 2028", project: "Verdict Live" },
      { team: "Kaarya", project: "Tagada" },
      { team: "Null Pointer", project: "LedgerFlow" },
      { team: "PII Guard", project: "PII Guard" },
      { team: "Salt & Pepper", project: "Molbhav" },
      { team: "Sandy", project: "SynapseIQ / LinkIQ" },
      { team: "Sunshine", project: "Landmark" },
      { team: "ZeroDay", project: "Tailorcut" },
    ],
  },
};
