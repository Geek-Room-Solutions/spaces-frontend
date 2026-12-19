"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Saves the page's [data-report] as a PDF through the browser's print dialog ("Save as PDF").
 * Every collapsed list opens first, and the document title becomes the file name.
 */
export function ReportPdfButton({ fileName }: { fileName: string }) {
  function download() {
    document.querySelectorAll<HTMLDetailsElement>("[data-report] details").forEach((d) => {
      d.open = true;
    });
    const title = document.title;
    document.title = fileName;
    window.addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  }
  return (
    <Button type="button" variant="ghost" size="sm" onClick={download} className="print:hidden">
      <Download className="size-4" aria-hidden="true" />
      Download PDF
    </Button>
  );
}
