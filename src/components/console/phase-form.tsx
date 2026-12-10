import { Checkbox, Field, Input, Select, Textarea } from "@/components/console/ui";
import { toLocalInput } from "@/lib/utils";
import { DateCheck } from "@/components/console/date-check";

type PhaseDefaults = {
  title?: string;
  description?: string;
  startsAt?: Date;
  endsAt?: Date;
  mode?: "online" | "offline" | "hybrid";
  position?: number;
  elimination?: boolean;
  showInTimeline?: boolean;
  acceptsSubmissions?: boolean;
};

/** Shared phase fields for the create and edit forms. */
export function PhaseFields({
  p = {},
  idPrefix,
  within,
}: {
  p?: PhaseDefaults;
  idPrefix: string;
  /** The event's dates (ISO), so a phase outside them is flagged while editing. */
  within?: { start: string; end: string };
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_120px]">
        <Field label="Phase name" htmlFor={id("title")} required>
          <Input id={id("title")} name="title" defaultValue={p.title} maxLength={100} />
        </Field>
        <Field label="Order" htmlFor={id("position")}>
          <Input
            id={id("position")}
            name="position"
            type="number"
            min={0}
            max={100}
            defaultValue={p.position ?? 0}
          />
        </Field>
      </div>
      <Field label="Description" htmlFor={id("description")} hint="Use **bold** for emphasis.">
        <Textarea
          id={id("description")}
          name="description"
          rows={3}
          maxLength={2000}
          defaultValue={p.description}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Starts (IST)" htmlFor={id("startsAt")} required>
          <Input
            id={id("startsAt")}
            name="startsAt"
            type="datetime-local"
            defaultValue={toLocalInput(p.startsAt)}
          />
        </Field>
        <Field label="Ends (IST)" htmlFor={id("endsAt")} required>
          <Input
            id={id("endsAt")}
            name="endsAt"
            type="datetime-local"
            defaultValue={toLocalInput(p.endsAt)}
          />
        </Field>
        <Field label="Mode" htmlFor={id("mode")}>
          <Select id={id("mode")} name="mode" defaultValue={p.mode ?? "online"}>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="hybrid">Hybrid</option>
          </Select>
        </Field>
      </div>
      <DateCheck start="startsAt" end="endsAt" within={within} />
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <Checkbox
          name="acceptsSubmissions"
          label="Round"
          hint="Teams fill this phase's forms and you select who moves on"
          defaultChecked={p.acceptsSubmissions}
        />
        <Checkbox
          name="elimination"
          label="Elimination round"
          hint="Only teams you select here take part in the next round"
          defaultChecked={p.elimination}
        />
        <Checkbox
          name="showInTimeline"
          label="Show on public timeline"
          defaultChecked={p.showInTimeline ?? true}
        />
      </div>
    </div>
  );
}
