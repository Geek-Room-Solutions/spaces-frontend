"use client";

import { useState } from "react";

import { Field, Input, Select } from "@/components/console/ui";
import { graduationYears } from "@/lib/profile";
import { PARTICIPANT_ROLES } from "@/lib/validation/registration";
import type { ParticipantRole } from "@/types/program";

/**
 * "What do you do?" plus the fields that apply to it: college details, or a job title and
 * years of experience. Registration forms start from these.
 */
export function RoleFields({
  role: initial,
  organisation,
  degree,
  graduationYear,
  jobTitle,
  experienceYears,
}: {
  role?: ParticipantRole | null;
  organisation?: string | null;
  degree?: string | null;
  graduationYear?: number | null;
  jobTitle?: string | null;
  experienceYears?: number | null;
}) {
  const [role, setRole] = useState(initial ?? "");
  const student = role === "student";

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="I am a" htmlFor="role" hint="Programs can be limited to some of these.">
        <Select id="role" name="role" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Not specified</option>
          {PARTICIPANT_ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={student ? "College / university" : "Company"} htmlFor="organisation">
        <Input
          id="organisation"
          name="organisation"
          defaultValue={organisation ?? ""}
          autoComplete="organization"
          maxLength={120}
        />
      </Field>
      {student ? (
        <>
          <Field label="Degree" htmlFor="degree" hint="e.g. B.Tech Computer Science">
            <Input id="degree" name="degree" defaultValue={degree ?? ""} maxLength={120} />
          </Field>
          <Field label="Graduation year" htmlFor="graduationYear">
            <Select id="graduationYear" name="graduationYear" defaultValue={graduationYear ?? ""}>
              <option value="">Select year</option>
              {graduationYears().map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </Field>
        </>
      ) : (
        <>
          <Field label="Job title" htmlFor="jobTitle" hint="e.g. Backend engineer, Co-founder">
            <Input id="jobTitle" name="jobTitle" defaultValue={jobTitle ?? ""} maxLength={80} />
          </Field>
          <Field label="Years of experience" htmlFor="experienceYears" hint="Whole years, 0 to 60">
            <Input
              id="experienceYears"
              name="experienceYears"
              type="number"
              inputMode="numeric"
              min={0}
              max={60}
              step={1}
              defaultValue={experienceYears ?? ""}
            />
          </Field>
        </>
      )}
    </div>
  );
}
