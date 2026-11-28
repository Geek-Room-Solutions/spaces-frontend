import { PERMISSION_LABEL, type Permission } from "@/lib/permissions";

import { ConsoleHeader, EmptyState } from "./ui";

/**
 * Stands in for console pages that list people's contact details, for team members
 * without the responsibility that covers them. The CSV exports apply the same rule.
 */
export function RestrictedSection({
  title,
  permission,
}: {
  title: string;
  permission: Permission;
}) {
  return (
    <div className="space-y-8">
      <ConsoleHeader title={title} />
      <EmptyState title="Contact details are restricted">
        <p>
          Only people with the &ldquo;{PERMISSION_LABEL[permission]}&rdquo; responsibility can see
          this list. Ask an organization admin if you need it.
        </p>
      </EmptyState>
    </div>
  );
}
