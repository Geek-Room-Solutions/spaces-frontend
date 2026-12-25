import { NextResponse, type NextRequest } from "next/server";

import { edgeProxyHeaders } from "./lib/api/edge-proxy-headers.mjs";

/**
 * Same-origin gateway to the API. The browser only ever talks to this site, so session
 * cookies stay first-party and host-only; requests under these prefixes are forwarded to the
 * API with this web server's edge key and the visitor's IP (which the API trusts only
 * alongside a valid key, for rate limits). Authorization itself lives in the API.
 */
const PROXIED = ["/api/", "/email/unsubscribe"];
/**
 * Development without S3: the API stores and serves uploaded images itself at /uploads/*
 * (the URLs the old app wrote to public/uploads). In production images come from the CDN.
 */
const DEV_PROXIED = process.env.NODE_ENV === "development" ? ["/uploads/"] : [];

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const prefixes = [...PROXIED, ...DEV_PROXIED];
  if (
    !prefixes.some(
      (prefix) => pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix),
    )
  )
    return NextResponse.next();

  const api = process.env.API_URL;
  if (!api)
    return NextResponse.json(
      { error: { code: "unavailable", message: "Service unavailable." } },
      { status: 503 },
    );

  const headers = edgeProxyHeaders(request.headers, process.env.EDGE_PROXY_SECRET);
  return NextResponse.rewrite(new URL(pathname + search, api), { request: { headers } });
}

export const config = {
  matcher: ["/api/:path*", "/email/unsubscribe", "/uploads/:path*"],
};
