import { Fragment } from "react";

import { RichText } from "@/components/shared/rich-text";

/** A line that is only an image: ![alt](https://…). */
const IMAGE_LINE = /^!\[([^\]\n]*)\]\(((?:https:\/\/|\/uploads\/)[^\s)<>"']+)\)$/i;

/**
 * The event page's About text: paragraphs (blank-line separated) whose lines keep their
 * breaks, with **bold**, _italic_, [links](https://…) and images on their own line.
 */
export function AboutText({ paragraphs }: { paragraphs: string[] }) {
  return (
    <>
      {paragraphs.map((paragraph, i) => {
        // Group consecutive text lines into one <p>; each image line becomes its own figure.
        const groups: ({ image: { alt: string; src: string } } | { lines: string[] })[] = [];
        for (const line of paragraph.split("\n")) {
          const image = line.trim().match(IMAGE_LINE);
          if (image) groups.push({ image: { alt: image[1]!, src: image[2]! } });
          else {
            const last = groups[groups.length - 1];
            if (last && "lines" in last) last.lines.push(line);
            else groups.push({ lines: [line] });
          }
        }
        return (
          <Fragment key={i}>
            {groups.map((g, j) =>
              "image" in g ? (
                // Organizer images come from any https host, so next/image can't optimise them.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={j}
                  src={g.image.src}
                  alt={g.image.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="border-line w-full rounded-[20px] border"
                />
              ) : (
                <p key={j}>
                  {g.lines.map((line, k) => (
                    <Fragment key={k}>
                      {k > 0 ? <br /> : null}
                      <RichText text={line} />
                    </Fragment>
                  ))}
                </p>
              ),
            )}
          </Fragment>
        );
      })}
    </>
  );
}

/** About text as plain words, for meta descriptions. */
export function aboutPlainText(paragraphs: string[]) {
  return paragraphs
    .join(" ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
