"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Account screens have their own focused header and footer. */
export function SiteFrame({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const accountPage = pathname === "/auth" || pathname.startsWith("/auth/");
  return (
    <>
      {!accountPage && header}
      {children}
      {!accountPage && footer}
    </>
  );
}
