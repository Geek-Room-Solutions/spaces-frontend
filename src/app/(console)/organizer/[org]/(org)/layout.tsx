import Link from "next/link";

import { OrgSidebar } from "@/components/console/org-sidebar";
import { ConsoleTopbar } from "@/components/console/topbar";
import { orgPath } from "@/lib/routes";
import { requireOrgAccess } from "@/server/access";

export const dynamic = "force-dynamic";

export default async function OrganizationLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ org: string }>;
}) {
  const { org: orgId } = await params;
  const { org, role, limited } = await requireOrgAccess(orgId, "collaborator");

  return (
    <>
      <ConsoleTopbar
        crumbs={
          <>
            <Link href="/organizer" className="hover:text-paper">
              Organizations
            </Link>
            <span>/</span>
            <span className="text-paper truncate">{org.name}</span>
          </>
        }
      />
      <div className="lg:flex">
        <OrgSidebar
          base={orgPath(org.id)}
          name={org.name}
          logo={org.logo}
          role={role}
          limited={!!limited}
        />
        <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10">{children}</main>
      </div>
    </>
  );
}
