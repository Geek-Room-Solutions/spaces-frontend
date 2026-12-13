import { Eye, PencilLine, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { AccessLevel } from "@/lib/api/console/types";

/** What each per-event access level allows, in the words the access email uses. */
export const ACCESS_LEVELS: {
  value: AccessLevel;
  label: string;
  description: string;
  Icon: LucideIcon;
}[] = [
  {
    value: "view",
    label: "View only",
    description:
      "Can open everything in this event: participants, teams, rounds, submissions, judges and emails. Can't change anything, export data or send emails.",
    Icon: Eye,
  },
  {
    value: "full",
    label: "Full access",
    description:
      "Can run everything in this event, emails included. Publishing, deleting and sharing the event stay with your organization's admins.",
    Icon: PencilLine,
  },
];

/** Radio cards posting `access` ("view" | "full"). */
export function AccessLevelFields({
  defaultValue = "view",
  idPrefix = "access",
}: {
  defaultValue?: AccessLevel;
  idPrefix?: string;
}) {
  return (
    <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <legend className="text-paper mb-2 text-sm font-medium">Access</legend>
      {ACCESS_LEVELS.map(({ value, label, description, Icon }) => (
        <label
          key={value}
          htmlFor={`${idPrefix}-${value}`}
          className="border-line-strong hover:border-paper/40 has-[:checked]:border-orange has-[:checked]:bg-orange-soft has-[:focus-visible]:outline-orange flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:outline-2"
        >
          <input
            id={`${idPrefix}-${value}`}
            type="radio"
            name="access"
            value={value}
            defaultChecked={value === defaultValue}
            required
            className="accent-orange mt-1 size-4 shrink-0"
          />
          <span className="min-w-0">
            <span className="text-paper flex items-center gap-1.5 text-sm font-semibold">
              <Icon className="size-4" /> {label}
            </span>
            <span className="text-muted mt-1 block text-xs leading-relaxed">{description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** A collaborator's access level as a chip. */
export function AccessLevelBadge({ level }: { level: AccessLevel }) {
  return level === "full" ? (
    <Badge tone="orange">
      <PencilLine className="size-3" /> Full access
    </Badge>
  ) : (
    <Badge>
      <Eye className="size-3" /> View only
    </Badge>
  );
}
