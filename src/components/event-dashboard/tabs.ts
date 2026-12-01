import { CalendarClock, FileText, GraduationCap, LayoutGrid, Users } from "lucide-react";

import type { DashboardTab } from "@/lib/api/registrations";

/** The program dashboard's tabs, in order. Each one loads only its own data. */
export const DASHBOARD_TABS = [
  { id: "overview", label: "Overview", Icon: LayoutGrid },
  { id: "team", label: "Team", Icon: Users },
  { id: "submissions", label: "Submissions", Icon: FileText },
  { id: "mentors", label: "Mentors", Icon: GraduationCap },
  { id: "events", label: "Events", Icon: CalendarClock },
] as const satisfies readonly { id: DashboardTab; label: string; Icon: unknown }[];

export function parseDashboardTab(raw: string | undefined): DashboardTab {
  return DASHBOARD_TABS.find((t) => t.id === raw)?.id ?? "overview";
}
