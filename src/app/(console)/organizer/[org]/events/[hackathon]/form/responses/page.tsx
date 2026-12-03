import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ClickableRows } from "@/components/console/clickable-rows";
import { RestrictedSection } from "@/components/console/restricted-section";
import { ConsoleHeader, EmptyState, Input, Table, Th } from "@/components/console/ui";
import { getFormResponses } from "@/lib/api/console/forms";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Responses" };

/** Everyone who submitted the entry form, newest first, searchable by name or email. */
export default async function FormResponsesPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { q, page: rawPage } = await searchParams;
  const data = await getFormResponses(org, id, { q, page: rawPage });
  if (!data) return <RestrictedSection title="Responses" permission="participants" />;
  const { responses, total, page, pageSize, questions } = data;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const base = consolePath(org, id, "form/responses");
  const pageHref = (n: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (n > 1) sp.set("page", String(n));
    const s = sp.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Responses"
        description={`${formatNumber(total)} ${q ? "matching" : "submitted"} · ${questions} ${
          questions === 1 ? "question" : "questions"
        } on the form`}
        actions={
          <>
            <Link
              href={consolePath(org, id, "form")}
              className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
            >
              Edit form
            </Link>
            <a
              href={`${base}/export`}
              className="bg-paper text-ink inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium transition-opacity hover:opacity-90"
            >
              <Download className="size-3.5" /> Export CSV
            </a>
          </>
        }
      />

      <form action={base} className="flex max-w-md items-center gap-2" role="search">
        <div className="relative flex-1">
          <Search className="text-subtle pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search by name or email"
            aria-label="Search responses"
            className="pl-9"
            maxLength={200}
          />
        </div>
      </form>

      {responses.length ? (
        <ClickableRows>
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Submitted</Th>
                <Th className="text-right">
                  <span className="sr-only">Open</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {responses.map((r) => (
                <tr key={r.id}>
                  <td className="text-paper font-medium">{r.user.name}</td>
                  <td className="text-muted">{r.user.email}</td>
                  <td className="text-muted whitespace-nowrap tabular-nums">
                    {formatStamp(r.submittedAt.toISOString())}
                  </td>
                  <td className="text-right">
                    <Link
                      data-row-open
                      href={`${base}/${r.id}`}
                      className="text-orange hover:text-paper text-[13px] font-medium"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </ClickableRows>
      ) : (
        <EmptyState title={q ? "No responses match" : "No responses yet"}>
          {q ? (
            <p>Try another name or email.</p>
          ) : (
            <p>Responses show up here as soon as builders submit the form.</p>
          )}
        </EmptyState>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          <p className="text-subtle">
            Page {page} of {pages}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link
                href={pageHref(page - 1)}
                className="border-line-strong text-paper hover:bg-ink-3 inline-flex items-center gap-1 rounded-xl border px-3 py-1.5"
              >
                <ChevronLeft className="size-4" /> Newer
              </Link>
            ) : null}
            {page < pages ? (
              <Link
                href={pageHref(page + 1)}
                className="border-line-strong text-paper hover:bg-ink-3 inline-flex items-center gap-1 rounded-xl border px-3 py-1.5"
              >
                Older <ChevronRight className="size-4" />
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
