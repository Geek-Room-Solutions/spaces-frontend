"use server";

import { z } from "zod";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { announcement } from "@/db/schema";
import { enqueueEmails } from "@/lib/server/email-outbox";

import { assertBulkEmailQuota, hackathonAction } from "../action";
import { addAward, removeAward, setResultsPublished, winnerRecipients } from "../results";

const checkbox = z
  .literal("on")
  .optional()
  .transform((v) => v === "on");

export const addAwardAction = hackathonAction(
  "submissions",
  z.object({
    prizeId: z.string().min(1),
    submissionId: z.string().min(1, "Pick the winning submission"),
    note: z.string().trim().max(140).optional(),
  }),
  async ({ prizeId, submissionId, note }, { hackathon: h }) => {
    const title = await addAward(h.id, prizeId, submissionId, note);
    return `${title} added as a winner`;
  },
);

export const removeAwardAction = hackathonAction(
  "submissions",
  z.object({ awardId: z.string().min(1) }),
  async ({ awardId }, { hackathon: h }) => {
    await removeAward(h.id, awardId);
    return "Winner removed";
  },
);

export const publishResultsAction = hackathonAction(
  "admin",
  z.object({ publish: z.enum(["1", "0"]), notify: checkbox, announce: checkbox }),
  async ({ publish, notify, announce }, { hackathon: h, session }) => {
    if (publish === "0") {
      await setResultsPublished(h.id, false);
      return "Results hidden from the public page";
    }
    if (notify) await assertBulkEmailQuota(`${h.id}:results`, 3);
    await setResultsPublished(h.id, true);
    const pageUrl = `${siteConfig.url}/hackathons/${h.slug}#winners`;
    if (announce) {
      await db.insert(announcement).values({
        hackathonId: h.id,
        title: "Results are out",
        body: `Thank you for building with us. The winners of ${h.title} are now on the event page: ${pageUrl}`,
        pinned: true,
        createdBy: session.user.id,
      });
    }
    let notification = "";
    if (notify) {
      try {
        const people = await winnerRecipients(h.id);
        const queued = await enqueueEmails(
          people.map((p) => ({
            to: p.email,
            context: {
              purpose: "service" as const,
              template: "results-published" as const,
              eventId: h.id,
              eventTitle: h.title,
              eventSlug: h.slug,
              relationship: "registered" as const,
            },
            subject: `You won at ${h.title}!`,
            text: `Hi ${p.name},\n\nCongratulations! You won ${p.wins.join(" and ")} at ${h.title}.\n\nThe organisers will reach out about next steps. See the results: ${pageUrl}\n\n${h.title} team`,
          })),
        );
        notification = `; queued ${queued} winner emails`;
      } catch {
        // Publication was saved separately; don't imply it rolled back or emails sent.
        notification = "; winner emails could not be queued";
      }
    }
    return `Results published${notification}`;
  },
);
