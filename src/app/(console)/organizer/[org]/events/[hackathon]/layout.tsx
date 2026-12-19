import type { Metadata } from "next";

import { AccessNotice } from "@/components/console/access-notice";
import { HackathonTopbar } from "@/components/console/hackathon-topbar";
import { ConsoleSidebar } from "@/components/console/sidebar";
import { roundResultsFor } from "@/server/round-results";
import { consolePath, orgPath } from "@/lib/routes";
import { requireHackathonAccess } from "@/server/access";

type Params = { org: string; hackathon: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { org, hackathon } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, hackathon);
  return { title: h.title };
}

export default async function HackathonConsoleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) {
  const { org, hackathon } = await params;
  const access = await requireHackathonAccess(org, hackathon);
  // One read (`GET /hackathons/{id}/console`): role, responsibilities and sidebar counts.
  const { isAdmin, counts } = access;

  return (
    <div className="flex min-h-dvh">
      <div className="contents print:hidden">
        <ConsoleSidebar
          base={consolePath(access.org.id, access.hackathon.id)}
          orgHref={orgPath(access.org.id, "events")}
          title={access.hackathon.title}
          orgName={access.org.name}
          permissions={access.permissions}
          isAdmin={isAdmin}
          counts={counts}
          roundResults={Boolean(roundResultsFor(access.hackathon.slug))}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="contents print:hidden">
          <HackathonTopbar
            hackathon={access.hackathon}
            canPublish={isAdmin}
            platformAdmin={access.publishesDirectly ?? access.platformAdmin}
            settingsHref={consolePath(access.org.id, access.hackathon.id, "settings")}
            orgName={access.org.name}
            orgHref={orgPath(access.org.id, "events")}
          />
        </div>
        <main className="mx-auto w-full max-w-[1760px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:px-12 print:max-w-none print:p-0">
          <div className="contents print:hidden">
            <AccessNotice
              base={consolePath(access.org.id, access.hackathon.id)}
              permissions={access.permissions}
              isAdmin={isAdmin}
              collaborator={access.role === "collaborator"}
              viewOnly={!!access.viewOnly}
            />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
