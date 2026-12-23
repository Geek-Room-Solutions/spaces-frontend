import { Fragment } from "react";

import { RichText } from "@/components/shared/rich-text";

/** A line that is only an image: ![alt](https://…). */
const IMAGE_LINE = /^!\[([^\]\n]*)\]\(((?:https:\/\/|\/uploads\/)[^\s)<>"']+)\)$/i;
const HEADING_LINE = /^#{1,3} +(.+)$/;
const BULLET_LINE = /^[-•] +(.+)$/;
const NUMBER_LINE = /^\d{1,3}[.)] +(.+)$/;

type Group =
  | { image: { alt: string; src: string } }
  | { heading: string }
  | { list: "ul" | "ol"; items: string[] }
  | { lines: string[] };

/**
 * The event page's About text (and announcements): paragraphs (blank-line separated) whose
 * lines keep their breaks, with ## headings, - and 1. lists, **bold**, _italic_,
 * [links](https://…) and images on their own line. The backend's email richHTML matches it.
 */
export function AboutText({ paragraphs }: { paragraphs: string[] }) {
  return (
    <>
      {paragraphs.map((paragraph, i) => {
        const groups: Group[] = [];
        for (const line of paragraph.split("\n")) {
          const t = line.trim();
          const last = groups[groups.length - 1];
          const image = t.match(IMAGE_LINE);
          const heading = t.match(HEADING_LINE);
          const bullet = t.match(BULLET_LINE);
          const number = bullet ? null : t.match(NUMBER_LINE);
          if (image) groups.push({ image: { alt: image[1]!, src: image[2]! } });
          else if (heading) groups.push({ heading: heading[1]! });
          else if (bullet || number) {
            const list = bullet ? "ul" : "ol";
            const item = (bullet ?? number)![1]!;
            if (last && "list" in last && last.list === list) last.items.push(item);
            else groups.push({ list, items: [item] });
          } else if (last && "lines" in last) last.lines.push(line);
          else groups.push({ lines: [line] });
        }
        return (
          <Fragment key={i}>
            {groups.map((g, j) => {
              if ("image" in g) {
                return (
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
                );
              }
              if ("heading" in g) {
                return (
                  <h3 key={j} className="text-paper pt-2 text-lg font-semibold tracking-tight">
                    <RichText text={g.heading} />
                  </h3>
                );
              }
              if ("list" in g) {
                const List = g.list;
                return (
                  <List
                    key={j}
                    className={`space-y-1.5 pl-5 ${List === "ul" ? "list-disc" : "list-decimal"}`}
                  >
                    {g.items.map((item, k) => (
                      <li key={k}>
                        <RichText text={item} />
                      </li>
                    ))}
                  </List>
                );
              }
              return (
                <p key={j}>
                  {g.lines.map((line, k) => (
                    <Fragment key={k}>
                      {k > 0 ? <br /> : null}
                      <RichText text={line} />
                    </Fragment>
                  ))}
                </p>
              );
            })}
          </Fragment>
        );
      })}
    </>
  );
}
