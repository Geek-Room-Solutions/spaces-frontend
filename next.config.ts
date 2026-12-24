import path from "node:path";

import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Pages are statically cached, so the policy can't carry a per-request nonce; inline
 * scripts stay allowed for Next's bootstrap. It still blocks scripts and connections to
 * other origins, plugins, framing and form posts elsewhere.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-src 'none'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Skipped for plain-http hosts such as a local production build.
  ...(process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")
    ? ["upgrade-insecure-requests"]
    : []),
].join("; ");

/**
 * Bombay Hacks plays its anthem through YouTube's privacy-enhanced embed (loaded only when the
 * visitor presses play), so that one page may frame youtube-nocookie.com. Everything else in
 * the policy is unchanged, and every other page keeps `frame-src 'none'`.
 */
const bombayHacksPolicy = contentSecurityPolicy.replace(
  "frame-src 'none'",
  "frame-src https://www.youtube-nocookie.com",
);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

/** Allow next/image to optimise uploads served from the storage bucket. */
const storageHost = (() => {
  try {
    return process.env.STORAGE_PUBLIC_URL ? new URL(process.env.STORAGE_PUBLIC_URL).hostname : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  output: "standalone",
  // Preserve the original loopback origin behind TLS termination; no external self-rewrites.
  skipMiddlewareUrlNormalize: true,
  // Prevent an unrelated ancestor lockfile from widening the standalone trace.
  outputFileTracingRoot: path.resolve(__dirname),
  // Read from disk by the private download routes (see server/public-file).
  outputFileTracingIncludes: {
    "/dashboard/[slug]/certificate": ["./src/assets/certificates/**/*"],
    "/organizer/[org]/events/[hackathon]/round-results/certificate": [
      "./src/assets/certificates/**/*",
    ],
  },
  poweredByHeader: false,
  reactStrictMode: true,
  // One-process launch: regenerated data stays in bounded RAM, never in compiled source.
  cacheMaxMemorySize: 50 * 1024 * 1024,
  experimental: {
    isrFlushToDisk: false,
    // Includes multipart overhead above the separately enforced 5 MiB PDF cap.
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    // Vercel Hobby allows 5,000 image transformations a month; images are already sized on CloudFront.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // OAuth profile pictures
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },

      ...(storageHost ? [{ protocol: "https" as const, hostname: storageHost }] : []),
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The default policy everywhere except Bombay Hacks, which gets its own. The rules don't
      // overlap, so the result doesn't depend on how the host orders duplicate headers.
      // The home page is listed on its own: the pattern below needs at least one character.
      { source: "/", headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] },
      {
        source: "/:path((?!hackathons/bombay-hacks$).+)",
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
      },
      {
        source: "/hackathons/bombay-hacks",
        headers: [{ key: "Content-Security-Policy", value: bombayHacksPolicy }],
      },
      // Next config headers otherwise override the token route's stricter response headers.
      {
        source: "/email/unsubscribe",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
          },
        ],
      },
      // Uploaded PDFs can carry scripts: never let them run with this origin's privileges.
      {
        source: "/api/resumes/:path*",
        headers: [{ key: "Content-Security-Policy", value: "sandbox" }],
      },
    ];
  },
  async rewrites() {
    // Markdown versions of event pages for AI agents (/hackathons/<slug>.md).
    return [
      { source: "/hackathons/:slug([a-z0-9-]+).md", destination: "/hackathons/:slug/md" },
      // Builder profiles live at /@handle.
      { source: "/@:handle([a-zA-Z0-9-]+)", destination: "/builders/:handle" },
    ];
  },
  async redirects() {
    // Past events live on the main site (siteConfig.pastEventsUrl), not on the platform.
    const pastEvents = "https://www.geekroom.co.in/event";
    // Static artwork and video moved to S3 behind CloudFront (src/lib/asset.ts); old links,
    // cached previews and emails that still point here follow it.
    const assets = "https://d4808twzxm8g1.cloudfront.net/site/spaces";
    return [
      { source: "/images/:path*", destination: `${assets}/images/:path*`, permanent: true },
      { source: "/videos/:path*", destination: `${assets}/videos/:path*`, permanent: true },
      { source: "/programs", destination: pastEvents, permanent: false },
      { source: "/event", destination: pastEvents, permanent: false },
      { source: "/our-clientele", destination: "/our-partners", permanent: true },
      // Every format now lives on one page; old offering links open the matching one.
      { source: "/offerings", destination: "/for-companies", permanent: true },
      {
        source: "/offerings/exclusive-hackathons",
        destination: "/for-companies?format=office#formats",
        permanent: true,
      },
      {
        source: "/offerings/global-hackathons",
        destination: "/for-companies?format=global#formats",
        permanent: true,
      },
      {
        source: "/offerings/hiring-challenges",
        destination: "/for-companies?format=hiring#formats",
        permanent: true,
      },
      {
        source: "/offerings/speaker-sessions",
        destination: "/for-companies?format=meetups#formats",
        permanent: true,
      },
      {
        source: "/offerings/meetups-and-campaigns",
        destination: "/for-companies?format=meetups#formats",
        permanent: true,
      },
      { source: "/offerings/campus-chapters", destination: "/about-us#chapters", permanent: true },
    ];
  },
};

export default nextConfig;
