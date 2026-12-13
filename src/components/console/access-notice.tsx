"use client";

import { Eye, Lock } from "lucide-react";
import { usePathname } from "next/navigation";

import { PERMISSION_LABEL, permissionForPath, type Permission } from "@/lib/permissions";

/** Tells view-only users why the forms on this console page won't save. */
export function AccessNotice({
  base,
  permissions,
  isAdmin,
  collaborator = false,
  viewOnly = false,
}: {
  base: string;
  permissions: Permission[];
  isAdmin: boolean;
  /** Access to this one event, given by its organization. */
  collaborator?: boolean;
  /** A view-only collaborator: one notice on every page, nothing saves. */
  viewOnly?: boolean;
}) {
  const pathname = usePathname();
  if (viewOnly) {
    return (
      <p className="border-line-strong bg-ink-2 text-muted mb-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm">
        <Eye className="text-orange size-4 shrink-0" />
        <span>
          <span className="text-paper font-medium">View-only access.</span> You can open everything
          in this event, but you can&apos;t make changes, export data or send emails.
        </span>
      </p>
    );
  }
  const path = pathname.startsWith(base) ? pathname.slice(base.length).replace(/^\//, "") : "";
  const needed = permissionForPath(path);
  if (!needed) return null;
  if (needed === "admin" ? isAdmin : permissions.includes(needed)) return null;

  return (
    <p className="border-line-strong bg-ink-2 text-muted mb-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm">
      <Lock className="text-orange size-4 shrink-0" />
      {needed === "admin"
        ? collaborator
          ? "Publishing, access and deleting this event are managed by the organization's admins."
          : "View only. Organization owners and admins manage publishing and access."
        : `View only. Ask an organization admin for the "${PERMISSION_LABEL[needed]}" responsibility to make changes here.`}
    </p>
  );
}
