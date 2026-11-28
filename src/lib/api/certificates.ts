import "server-only";

import { cache } from "react";

import type { ProgramMode } from "@/types/program";

import { apiOrNull } from "./client";
import { toDate } from "./dates";

export type Certificate = {
  /** The registration id. */
  id: string;
  name: string;
  /** Prize titles, once results are published. */
  wins: string[];
  eligible: boolean;
  issued: boolean;
  settings: {
    enabled: boolean;
    signatory?: string;
    signatoryTitle?: string;
    requireSubmission?: boolean;
  };
  hackathon: {
    id: string;
    slug: string;
    title: string;
    organizer: string;
    startDate: Date;
    endDate: Date;
    mode: ProgramMode;
    venue: string;
  };
};

export type ApiCertificate = Omit<Certificate, "hackathon"> & {
  hackathon: Omit<Certificate["hackathon"], "startDate" | "endDate"> & {
    startDate: string;
    endDate: string;
  };
  /** Only on `GET /certificates/{id}`: not issued, shown to the hackathon's team. */
  preview?: boolean;
};

export const toCertificate = ({ preview: _preview, ...c }: ApiCertificate): Certificate => ({
  ...c,
  wins: c.wins ?? [],
  hackathon: {
    ...c.hackathon,
    startDate: toDate(c.hackathon.startDate),
    endDate: toDate(c.hackathon.endDate),
  },
});

/**
 * A certificate by registration id. Issued ones are public; unissued ones only reach the
 * hackathon's team (anyone else gets null, like a missing id).
 */
export const getCertificate = cache(async (registrationId: string) => {
  const data = await apiOrNull<ApiCertificate>(
    `/api/v1/certificates/${encodeURIComponent(registrationId)}`,
  );
  return data ? toCertificate(data) : null;
});
