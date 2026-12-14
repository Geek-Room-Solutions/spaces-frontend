import {
  CalendarClock,
  GraduationCap,
  LayoutGrid,
  ListChecks,
  MessagesSquare,
  Users,
} from "lucide-react";

import type { DashboardTab } from "@/lib/api/registrations";

/** The program dashboard's tabs, in order. Each one loads only its own data. */
export const DASHBOARD_TABS = [
  { id: "overview", label: "Overview", Icon: LayoutGrid },
  { id: "team", label: "Team", Icon: Users },
  // The tab keeps its "submissions" id so links and the API's tab name stay valid.
  { id: "submissions", label: "Rounds", Icon: ListChecks },
  { id: "mentors", label: "Mentors", Icon: GraduationCap },
  { id: "events", label: "Events", Icon: CalendarClock },
  { id: "channels", label: "Channels", Icon: MessagesSquare },
] as const satisfies readonly { id: DashboardTab; label: string; Icon: unknown }[];

export function parseDashboardTab(raw: string | undefined): DashboardTab {
  return DASHBOARD_TABS.find((t) => t.id === raw)?.id ?? "overview";
}
