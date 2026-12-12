import "server-only";

export type Scores = {
  problem: number;
  innovation: number;
  technical: number;
  superlinked: number;
  demo: number;
  total: number;
};

export type PrivateTeamResult = {
  id: string;
  team: string;
  project: string;
  /** SHA-256 of each lower-cased email on the team's submissions. */
  contacts: string[];
  rank?: number;
  scores?: Scores;
};

export type CertificateSpec = {
  /** File name under src/assets/certificates. */
  template: string;
  /** Download name, before the team name. */
  file: string;
  layout: {
    name: { x: number; y: number; maxWidth: number; size: number; minSize: number };
    rank: { x: number; y: number; size: number };
  };
};

export type PrivateRoundResults = {
  slug: string;
  title: string;
  date: string;
  advancing: number;
  evaluated: number;
  next: { title: string; date: string };
  criteria: { key: Exclude<keyof Scores, "total">; label: string; max: number }[];
  maxScore: number;
  certificate: CertificateSpec;
  teams: PrivateTeamResult[];
};
