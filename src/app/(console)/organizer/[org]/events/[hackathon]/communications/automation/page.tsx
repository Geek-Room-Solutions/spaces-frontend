import { notFound } from "next/navigation";
import { CommunicationsWorkspace } from "@/components/console/communications-workspace";
import { can, requireHackathonAccess } from "@/server/access";

export default async function CommunicationsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon } = await params;
  const access = await requireHackathonAccess(org, hackathon);
  if (!can(access, "communications_automation")) notFound();
  return <CommunicationsWorkspace eventId={access.hackathon.id} section="automation" />;
}
