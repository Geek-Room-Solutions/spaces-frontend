"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { hackathon } from "@/db/schema";
import { enqueueEmails } from "@/lib/server/email-outbox";
import { certificateRecipients } from "@/server/certificates";

import { assertBulkEmailQuota, ConsoleError, hackathonAction } from "../action";

const checkbox = z
  .literal("on")
  .optional()
  .transform((v) => v === "on");

export const saveCertificateSettingsAction = hackathonAction(
  "content",
  z.object({
    enabled: checkbox,
    requireSubmission: checkbox,
    signatory: z.string().trim().max(80).optional(),
    signatoryTitle: z.string().trim().max(80).optional(),
  }),
  async (d, { hackathon: h }) => {
    await db
      .update(hackathon)
      .set({
        certificates: {
          enabled: d.enabled,
          requireSubmission: d.requireSubmission,
          signatory: d.signatory || undefined,
          signatoryTitle: d.signatoryTitle || undefined,
        },
      })
      .where(eq(hackathon.id, h.id));
    return d.enabled ? "Certificates on" : "Certificate settings saved";
  },
);

export const emailCertificatesAction = hackathonAction(
  "content",
  z.object({}),
  async (_d, { hackathon: h }) => {
    if (!h.certificates.enabled) throw new ConsoleError("Turn certificates on first.");
    if (h.endDate > new Date())
      throw new ConsoleError("Certificates are issued once the event ends.");
    await assertBulkEmailQuota(`${h.id}:certificates`, 3);
    const people = await certificateRecipients(h.id);
    const queued = await enqueueEmails(
      people.map((p) => ({
        to: p.email,
        context: {
          purpose: "service" as const,
          template: "certificate-issued" as const,
          eventId: h.id,
          eventTitle: h.title,
          eventSlug: h.slug,
          relationship: "registered" as const,
        },
        deduplicationKey: `certificate:${h.id}:${p.id}`,
        subject: `Your ${h.title} certificate`,
        text: `Hi ${p.name},\n\nThank you for being part of ${h.title}. Your certificate is ready:\n\n${siteConfig.url}/certificates/${p.id}\n\nDownload it as a PDF or share the link; anyone can verify it there.\n\n${h.title} team`,
      })),
    );
    return `Queued ${queued} certificate ${queued === 1 ? "email" : "emails"}`;
  },
);
