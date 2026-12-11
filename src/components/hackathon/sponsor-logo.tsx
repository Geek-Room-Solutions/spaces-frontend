import Image from "next/image";

import { cn } from "@/lib/utils";

const plates = {
  sm: { box: "h-16", pad: "p-2.5", sizes: "220px" },
  md: { box: "h-24", pad: "p-3.5", sizes: "240px" },
  lg: { box: "h-32", pad: "p-4", sizes: "340px" },
} as const;

/**
 * A sponsor's logo on a white plate, so its own colours read in both themes. The plate has a
 * fixed height per size and the logo is scaled to fit inside it without cropping or stretching:
 * wide wordmarks fill the width, square marks fill the height, every logo keeps its own ratio.
 */
export function SponsorLogo({
  src,
  alt,
  size = "md",
  className,
}: {
  src: string;
  alt: string;
  size?: keyof typeof plates;
  className?: string;
}) {
  const p = plates[size];
  return (
    <span
      className={cn(
        "relative block w-full overflow-hidden rounded-xl bg-white ring-1 ring-black/5",
        p.box,
        className,
      )}
    >
      <Image src={src} alt={alt} fill sizes={p.sizes} className={cn("object-contain", p.pad)} />
    </span>
  );
}
