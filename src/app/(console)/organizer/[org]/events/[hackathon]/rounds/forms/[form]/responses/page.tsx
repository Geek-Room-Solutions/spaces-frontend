import { ArrowLeft, ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ClickableRows } from "@/components/console/clickable-rows";
import { RestrictedSection } from "@/components/console/restricted-section";
import { ConsoleHeader, EmptyState, Input, Table, Th } from "@/components/console/ui";
import { getRoundResponses } from "@/lib/api/console/rounds";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { formatNumber } from "@/lib/utils";
import { requireHackathonAccess } from "@/server/access";

export const metadata: Metadata = { title: "Responses" };

/** Every team's answers to one round form, newest first, searchable by team, name or email. */
export default async function RoundResponsesPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string; form: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { org, hackathon: id, form: formId } = await params;
  const { q, page: rawPage } = await searchParams;
  const data = await getRoundResponses(org, id, formId, { q, page: rawPage });
  if (!data) return <RestrictedSection title="Responses" permission="participants" />;
  const { round, form, responses, total, page, pageSize } = data;
  const { viewOnly } = await requireHackathonAccess(org, id);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const builder = consolePath(org, id, `rounds/forms/${form.id}`);
  const base = `${builder}/responses`;
  const pageHref = (n: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (n > 1) sp.set("page", String(n));
    const s = sp.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <div className="space-y-6">
      <Link
        href={consolePath(org, id, "rounds")}
        className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft className="size-4" /> Rounds &amp; forms
      </Link>
      <ConsoleHeader
        title={`${form.title} · Responses`}
        description={`${round.title} · ${formatNumber(total)} ${q ? "matching" : total === 1 ? "team answered" : "teams answered"} · ${form.questions} ${
          form.questions === 1 ? "question" : "questions"
        } on the form`}
        actions={
          <>
            <Link
              href={builder}
              className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
            >
              {viewOnly ? "View form" : "Edit form"}
            </Link>
            {viewOnly ? null : (
              <a
                href={`${base}/export`}
                className="bg-paper text-ink inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium transition-opacity hover:opacity-90"
              >
                <Download className="size-3.5" /> Export CSV
              </a>
            )}
          </>
        }
      />

      <form action={base} className="flex max-w-md items-center gap-2" role="search">
        <div className="relative flex-1">
          <Search className="text-subtle pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search by team, name or email"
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
                <Th>Team</Th>
                <Th>Submitted by</Th>
                <Th>Submitted</Th>
                <Th>Last changed</Th>
                <Th className="text-right">
                  <span className="sr-only">Open</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {responses.map((r) => (
                <tr key={r.id}>
                  <td className="text-paper font-medium">
                    {r.teamName ?? r.submittedBy?.name ?? "Solo"}
                  </td>
                  <td className="text-muted">
                    {r.submittedBy ? (
                      <>
                        {r.submittedBy.name}
                        <span className="text-subtle block text-xs">{r.submittedBy.email}</span>
                      </>
                    ) : (
                      "Account deleted"
                    )}
                  </td>
                  <td className="text-muted whitespace-nowrap tabular-nums">
                    {formatStamp(r.submittedAt.toISOString())}
                  </td>
                  <td className="text-muted whitespace-nowrap tabular-nums">
                    {r.updatedAt.getTime() - r.submittedAt.getTime() > 1000
                      ? formatStamp(r.updatedAt.toISOString())
                      : "—"}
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
            <p>Try another team, name or email.</p>
          ) : (
            <p>Responses show up here as soon as teams submit the form.</p>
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
