import {
  BarChart3,
  Briefcase,
  Globe2,
  GraduationCap,
  LayoutTemplate,
  Megaphone,
  Mic2,
  Settings2,
  Sparkles,
  Target,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { OfferingIcon as OfferingIconName } from "@/content/offerings";
import { cn } from "@/lib/utils";

const ICONS: Record<OfferingIconName, LucideIcon> = {
  trophy: Trophy,
  briefcase: Briefcase,
  globe: Globe2,
  mic: Mic2,
  megaphone: Megaphone,
  graduation: GraduationCap,
  target: Target,
  layout: LayoutTemplate,
  users: Users,
  settings: Settings2,
  chart: BarChart3,
  sparkles: Sparkles,
};

export function OfferingIcon({
  name,
  className,
  variant = "tile",
}: {
  name: OfferingIconName;
  className?: string;
  /** "line": bare outline glyph; "tile": glyph in a tinted square. */
  variant?: "tile" | "line";
}) {
  const Icon = ICONS[name];
  if (variant === "line") {
    return <Icon className={cn("text-paper size-10", className)} strokeWidth={1.5} />;
  }
  return (
    <span
      className={cn(
        "bg-orange-soft text-orange grid size-12 shrink-0 place-items-center rounded-2xl",
        className,
      )}
    >
      <Icon className="size-[22px]" strokeWidth={1.75} />
    </span>
  );
}
