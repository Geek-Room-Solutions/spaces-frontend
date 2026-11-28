import Link from "next/link";

import { Container } from "@/components/ui/container";
import type { LegalDoc } from "@/content/legal";

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" });

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const DOCS = [
  { href: "/legal/privacy-policy", label: "Privacy Policy" },
  { href: "/legal/terms-and-conditions", label: "Terms & Conditions" },
];

/** Readable legal document with a sticky table of contents on wide screens. */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article className="pt-36 pb-24 sm:pt-44">
      <Container>
        <header className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">Legal</p>
          <h1 className="text-paper mt-3 text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.045em] sm:text-6xl">
            {doc.title}
          </h1>
          <p className="text-subtle mt-4 text-sm">
            Last updated <time dateTime={doc.updated}>{fmt.format(new Date(doc.updated))}</time>
          </p>
        </header>

        <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr] lg:gap-16">
          <aside className="hidden lg:block">
            <nav aria-label="On this page" className="sticky top-28">
              <p className="text-paper text-sm font-semibold">On this page</p>
              <ol className="border-line mt-4 space-y-1 border-l">
                {doc.sections.map((s) => (
                  <li key={s.title}>
                    <a
                      href={`#${slug(s.title)}`}
                      className="text-muted hover:text-paper hover:border-paper -ml-px block border-l border-transparent py-1.5 pl-4 text-[13.5px] leading-snug transition-colors"
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ol>
              <div className="border-line mt-8 space-y-2 border-t pt-6">
                {DOCS.filter((d) => d.label !== doc.title).map((d) => (
                  <Link
                    key={d.href}
                    href={d.href}
                    className="text-orange hover:text-orange-deep block text-sm font-medium"
                  >
                    {d.label} →
                  </Link>
                ))}
              </div>
            </nav>
          </aside>

          <div className="surface max-w-3xl rounded-[32px] p-7 sm:p-12">
            <p className="text-paper text-lg leading-relaxed tracking-[-0.01em]">{doc.intro}</p>
            <ol className="mt-12 space-y-12">
              {doc.sections.map((s, i) => (
                <li
                  key={s.title}
                  id={slug(s.title)}
                  className="prose-gr !text-base !leading-[1.75]"
                >
                  <h2 className="text-paper flex items-baseline gap-3 text-xl font-semibold tracking-[-0.025em]">
                    <span className="text-subtle text-sm font-medium tabular-nums">{i + 1}.</span>
                    {s.title}
                  </h2>
                  {s.body.map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                  {s.list ? (
                    <ul>
                      {s.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Container>
    </article>
  );
}
