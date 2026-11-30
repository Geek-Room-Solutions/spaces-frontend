import { ArrowUpRight, Rocket } from "lucide-react";
import Link from "next/link";

import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { ConsoleThemeToggle } from "@/components/console/console-theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { setStatusAction } from "@/server/console/actions/settings";

const STATUS = {
  draft: { dot: "bg-amber-400", label: "Draft" },
  published: { dot: "bg-success", label: "Published" },
  archived: { dot: "bg-subtle", label: "Archived" },
} as const;

export function HackathonTopbar({
  hackathon,
  canPublish,
  platformAdmin = false,
  settingsHref,
  orgName,
  orgHref,
}: {
  hackathon: {
    id: string;
    slug: string;
    title: string;
    status: keyof typeof STATUS;
    review: "not_submitted" | "pending" | "changes_requested" | "approved" | "rejected";
  };
  canPublish: boolean;
  /** Platform admins publish without review. */
  platformAdmin?: boolean;
  /** Publish & access page, where hosts submit for review. */
  settingsHref: string;
  orgName?: string;
  orgHref?: string;
}) {
  const listable = hackathon.review === "approved" || platformAdmin;
  const status = STATUS[hackathon.status];
  const viewHref =
    hackathon.status === "published" ? `/hackathons/${hackathon.slug}` : `/preview/${hackathon.id}`;
  return (
    <header className="border-line bg-ink/95 sticky top-0 z-30 border-b backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
          {orgName && orgHref ? (
            <>
              <Link
                href={orgHref}
                className="text-subtle hover:text-paper hidden truncate sm:block"
              >
                {orgName}
              </Link>
              <span className="text-line-strong hidden sm:block">/</span>
            </>
          ) : null}
          <span className="text-paper truncate font-medium">{hackathon.title}</span>
        </nav>
        <span className="text-muted hidden shrink-0 items-center gap-1.5 text-xs sm:inline-flex">
          <span className={`size-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href={viewHref}
            target="_blank"
            className="text-muted hover:text-paper hover:bg-ink-3 hidden items-center gap-1 rounded-md px-2.5 py-1.5 text-[13px] sm:inline-flex"
          >
            {hackathon.status === "published" ? "View page" : "Preview"}
            <ArrowUpRight className="size-3.5" />
          </Link>
          {hackathon.status === "draft" && canPublish && !listable ? (
            hackathon.review === "pending" ? (
              <span className="text-teal text-[13px]">In review</span>
            ) : hackathon.review === "rejected" ? (
              <span className="text-orange text-[13px]">Not approved</span>
            ) : (
              <Link
                href={settingsHref}
                className="bg-orange hover:bg-orange-deep inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-white transition-colors"
              >
                <Rocket className="size-3.5" /> Submit for review
              </Link>
            )
          ) : null}
          {hackathon.status === "draft" && canPublish && listable ? (
            <ActionForm
              action={setStatusAction}
              hidden={{ hackathonId: hackathon.id, status: "published" }}
              inlineStatus
            >
              <SubmitButton variant="accent" size="sm">
                <Rocket className="size-3.5" /> Publish
              </SubmitButton>
            </ActionForm>
          ) : null}
          <ConsoleThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
