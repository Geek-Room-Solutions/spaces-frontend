"use server";

import { z } from "zod";

import { hackathonAction } from "../action";
import { setSubmissionStatus } from "../submissions";

const list = z.preprocess(
  (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
  z.array(z.string().min(1).max(64)).max(1000, "Select fewer items at a time."),
);

const status = z.enum(["submitted", "under_review", "shortlisted", "waitlisted", "rejected"]);

export const setSubmissionStatusAction = hackathonAction(
  "submissions",
  z.object({ ids: list, status }),
  async ({ ids, status }, { hackathon: h }) => {
    const n = await setSubmissionStatus(h.id, ids, status);
    return `Updated ${n} ${n === 1 ? "submission" : "submissions"}`;
  },
);

/** Bulk bar on the submissions table. */
export const bulkSubmissionsAction = hackathonAction(
  "submissions",
  z.object({ ids: list, intent: status }),
  async ({ ids, intent }, { hackathon: h }) => {
    const n = await setSubmissionStatus(h.id, ids, intent);
    return `Updated ${n} ${n === 1 ? "submission" : "submissions"}`;
  },
);
