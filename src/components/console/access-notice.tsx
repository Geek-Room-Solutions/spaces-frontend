"use client";

import { Lock } from "lucide-react";
import { usePathname } from "next/navigation";

import { PERMISSION_LABEL, permissionForPath, type Permission } from "@/lib/permissions";

/** Tells view-only users why the forms on this console page won't save. */
export function AccessNotice({
  base,
  permissions,
  isAdmin,
}: {
  base: string;
  permissions: Permission[];
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const path = pathname.startsWith(base) ? pathname.slice(base.length).replace(/^\//, "") : "";
  const needed = permissionForPath(path);
  if (!needed) return null;
  if (needed === "admin" ? isAdmin : permissions.includes(needed)) return null;

  return (
    <p className="border-line-strong bg-ink-2 text-muted mb-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm">
      <Lock className="text-orange size-4 shrink-0" />
      {needed === "admin"
        ? "View only. Organization owners and admins manage publishing and access."
        : `View only. Ask an organization admin for the "${PERMISSION_LABEL[needed]}" responsibility to make changes here.`}
    </p>
  );
}
