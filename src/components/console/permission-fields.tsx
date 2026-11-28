import { Badge } from "@/components/ui/badge";
import { PERMISSIONS, PERMISSION_LABEL, type Permission } from "@/lib/permissions";

import { Checkbox } from "./ui";

/** Checkbox group posting `permissions` (repeated). */
export function PermissionFields({
  defaults,
  disabled,
  idPrefix = "perm",
}: {
  defaults: readonly Permission[];
  disabled?: boolean;
  idPrefix?: string;
}) {
  return (
    <fieldset disabled={disabled} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <legend className="sr-only">Responsibilities</legend>
      {PERMISSIONS.map((p) => (
        <Checkbox
          key={p.key}
          id={`${idPrefix}-${p.key}`}
          name="permissions"
          value={p.key}
          defaultChecked={defaults.includes(p.key)}
          label={p.label}
          hint={p.description}
        />
      ))}
    </fieldset>
  );
}

/** Compact summary of what someone can do. */
export function PermissionChips({
  role,
  permissions,
}: {
  role: string;
  permissions: readonly Permission[];
}) {
  const full = role === "owner" || role === "admin";
  return (
    <span className="flex flex-wrap gap-1.5">
      {full ? <Badge tone="orange">Full access</Badge> : null}
      {!full && !permissions.length ? <Badge>View only</Badge> : null}
      {!full ? permissions.map((p) => <Badge key={p}>{PERMISSION_LABEL[p]}</Badge>) : null}
    </span>
  );
}
