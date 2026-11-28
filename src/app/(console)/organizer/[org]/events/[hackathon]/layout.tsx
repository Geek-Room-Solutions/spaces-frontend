import type { Metadata } from "next";

import { AccessNotice } from "@/components/console/access-notice";
import { HackathonTopbar } from "@/components/console/hackathon-topbar";
import { ConsoleSidebar } from "@/components/console/sidebar";
import { consolePath, orgPath } from "@/lib/routes";
import { isHackathonAdmin, isPlatformAdmin, requireHackathonAccess } from "@/server/access";
import { getSidebarCounts } from "@/server/console/stats";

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
  const isAdmin = isHackathonAdmin(access);
  const counts = await getSidebarCounts(access.hackathon.id);

  return (
    <div className="flex min-h-dvh">
      <ConsoleSidebar
        base={consolePath(access.org.id, access.hackathon.id)}
        orgHref={access.role === "collaborator" ? "/organizer" : orgPath(access.org.id, "events")}
        title={access.hackathon.title}
        orgName={access.org.name}
        permissions={access.permissions}
        isAdmin={isAdmin}
        counts={counts}
      />
      <div className="min-w-0 flex-1">
        <HackathonTopbar
          hackathon={access.hackathon}
          canPublish={isAdmin}
          platformAdmin={await isPlatformAdmin(access.session.user)}
          settingsHref={consolePath(access.org.id, access.hackathon.id, "settings")}
          orgName={access.org.name}
          orgHref={access.role === "collaborator" ? "/organizer" : orgPath(access.org.id, "events")}
        />
        <main className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <AccessNotice
            base={consolePath(access.org.id, access.hackathon.id)}
            permissions={access.permissions}
            isAdmin={isAdmin}
          />
          {children}
        </main>
      </div>
    </div>
  );
}
