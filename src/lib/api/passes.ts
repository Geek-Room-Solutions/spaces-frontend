import "server-only";

import { apiOrNull } from "./client";
import { toDateOrNull } from "./dates";

/** What the holder's view shows. */
export type HolderPass = {
  token: string;
  eventTitle: string;
  roundTitle: string | null;
  name: string;
  checkedInAt: Date | null;
};

/** What the check-in desk sees (console access with the participants responsibility). */
export type StaffPass = HolderPass & {
  id: string;
  roundKey: string;
  hackathonId: string;
  registrationId: string;
  registrationStatus: "registered" | "withdrawn";
  review: "pending" | "approved" | "rejected" | "waitlisted";
  email: string;
  organisation: string;
  teamName: string | null;
  eventSlug: string;
};

export type PassView =
  | { staff: true; usable: boolean; passCode: string; organizationId: string; pass: StaffPass }
  | { staff: false; usable: boolean; passCode: string; pass: HolderPass };

type Wire<T> = Omit<T, "checkedInAt"> & { checkedInAt: string | null };
type ApiPassView =
  | {
      staff: true;
      usable: boolean;
      passCode: string;
      organizationId: string;
      pass: Wire<StaffPass>;
    }
  | { staff: false; usable: boolean; passCode: string; pass: Wire<HolderPass> };

/** An entry pass by its QR token, shaped for the visitor; null when the token isn't valid. */
export async function getPass(token: string): Promise<PassView | null> {
  const data = await apiOrNull<ApiPassView>(`/api/v1/passes/${encodeURIComponent(token)}`);
  if (!data) return null;
  return data.staff
    ? { ...data, pass: { ...data.pass, checkedInAt: toDateOrNull(data.pass.checkedInAt) } }
    : { ...data, pass: { ...data.pass, checkedInAt: toDateOrNull(data.pass.checkedInAt) } };
}
