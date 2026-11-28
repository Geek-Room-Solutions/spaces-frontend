"use client";

import { Plus, X } from "lucide-react";
import { useState, type ClipboardEvent, type KeyboardEvent } from "react";

import { MAX_SKILL_LENGTH, MAX_SKILLS } from "@/lib/profile";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "React",
  "Python",
  "Node.js",
  "TypeScript",
  "UI/UX design",
  "Machine learning",
  "Flutter",
  "Web3",
];

/** Skills as removable chips; posts the same comma-separated `skills` field the action parses. */
export function SkillsInput({ defaultValue }: { defaultValue: string[] }) {
  const [skills, setSkills] = useState(defaultValue);
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const full = skills.length >= MAX_SKILLS;

  const add = (raw: string[]) => {
    setHint(null);
    const next = [...skills];
    for (const part of raw) {
      const skill = part.trim().replace(/\s+/g, " ");
      if (!skill) continue;
      if (skill.length > MAX_SKILL_LENGTH) {
        setHint(`Keep each skill under ${MAX_SKILL_LENGTH} characters.`);
        continue;
      }
      if (next.some((s) => s.toLowerCase() === skill.toLowerCase())) continue;
      if (next.length >= MAX_SKILLS) {
        setHint(`You can add up to ${MAX_SKILLS} skills.`);
        break;
      }
      next.push(skill);
    }
    setSkills(next);
    setDraft("");
  };

  const remove = (skill: string) => {
    setHint(null);
    setSkills((list) => list.filter((s) => s !== skill));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (draft.trim()) add([draft]);
    } else if (e.key === "Backspace" && !draft && skills.length) {
      remove(skills[skills.length - 1]!);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!text.includes(",")) return;
    e.preventDefault();
    add(text.split(","));
  };

  const suggestions = SUGGESTIONS.filter(
    (s) => !skills.some((k) => k.toLowerCase() === s.toLowerCase()),
  ).slice(0, 6);

  return (
    <div>
      <input type="hidden" name="skills" value={skills.join(", ")} />
      <div
        className={cn(
          "border-line-strong bg-ink-2 hover:border-paper/25 flex min-h-12 flex-wrap items-center gap-2 rounded-2xl border px-2.5 py-2 transition-[border-color,box-shadow]",
          "focus-within:border-orange focus-within:ring-orange/10 focus-within:ring-4",
        )}
      >
        {skills.map((skill) => (
          <span
            key={skill}
            className="bg-ink-3 text-paper inline-flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-[13px] font-medium"
          >
            {skill}
            <button
              type="button"
              onClick={() => remove(skill)}
              aria-label={`Remove ${skill}`}
              className="text-subtle hover:bg-ink-4 hover:text-paper grid size-5 place-items-center rounded-full transition-colors"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          id="skills"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={() => draft.trim() && add([draft])}
          disabled={full}
          maxLength={MAX_SKILL_LENGTH + 5}
          placeholder={full ? "" : skills.length ? "Add another…" : "Type a skill and press Enter"}
          aria-describedby="skills-help"
          className="text-paper placeholder:text-subtle min-w-[10rem] flex-1 bg-transparent px-1.5 py-1 text-sm outline-none disabled:hidden"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p id="skills-help" className={cn("text-xs", hint ? "text-orange" : "text-subtle")}>
          {hint ?? "Press Enter or comma to add. Organizers use these to find teammates."}
        </p>
        <p className="text-subtle font-mono text-[11px] tabular-nums">
          {skills.length}/{MAX_SKILLS}
        </p>
      </div>
      {!full && suggestions.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-subtle text-xs">Popular:</span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add([s])}
              className="border-line text-muted hover:border-orange/40 hover:text-paper inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors"
            >
              <Plus className="size-3" /> {s}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
