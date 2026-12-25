import { edgeProxyHeaders } from "./src/lib/api/edge-proxy-headers.mjs";

type PreviewEnv = {
  API_URL: string;
  EDGE_PROXY_SECRET?: string;
  PREVIEW_VERSION: { id: string };
};
type WorkerContext = { waitUntil(promise: Promise<unknown>): void };

const ttlSeconds = 60;
const publicPath =
  /^\/(?:hackathons(?:\/[a-z0-9-]+)?|about-us|for-companies|our-partners|blog|legal\/(?:privacy-policy|terms-and-conditions))?$/;
const staticAssetPath = /^\/(?:_next\/static|images|videos)\//;
const varyHeaders = new Set([
  "accept-encoding",
  "rsc",
  "next-router-state-tree",
  "next-router-prefetch",
  "next-router-segment-prefetch",
  "next-url",
]);

export function cacheableRequest(request: Request, url: URL) {
  const { headers } = request;
  return (
    request.method === "GET" &&
    !url.search &&
    publicPath.test(url.pathname) &&
    headers.get("accept")?.includes("text/html") &&
    !headers.has("cookie") &&
    !headers.has("authorization") &&
    !headers.has("range") &&
    !headers.has("if-none-match") &&
    !headers.has("if-modified-since") &&
    !headers.has("next-action") &&
    ![...varyHeaders].some((name) => name !== "accept-encoding" && headers.has(name))
  );
}

export function cacheableResponse(response: Response) {
  const { headers } = response;
  const vary =
    headers
      .get("vary")
      ?.toLowerCase()
      .split(/\s*,\s*/) ?? [];
  return (
    response.status === 200 &&
    headers.get("content-type")?.startsWith("text/html") &&
    !headers.has("set-cookie") &&
    vary.every((name) => varyHeaders.has(name))
  );
}

function previewResponse(response: Response, state: string) {
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  headers.set("X-Spaces-Preview-Cache", state);
  if (state !== "BYPASS") headers.set("Cache-Control", "private, no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function render(request: Request, env: PreviewEnv, context: WorkerContext) {
  // @ts-expect-error OpenNext generates this JavaScript entry point during the Cloudflare build.
  const { default: next } = await import("./.open-next/worker.js");
  return next.fetch(request, env, context) as Promise<Response>;
}

const googleCallbackPath = "/api/auth/callback/google";
const sessionPath = "/api/auth/get-session";

export function isDirectAuthRequest(path: string, method: string) {
  return (
    (path === googleCallbackPath && (method === "GET" || method === "POST")) ||
    (path === sessionPath && method === "GET")
  );
}

export function authUpstreamRequest(request: Request, apiUrl: string, edgeKey?: string) {
  const url = new URL(request.url);
  const upstream = new URL(apiUrl);
  upstream.pathname = url.pathname;
  upstream.search = url.search;
  const headers = edgeProxyHeaders(request.headers, edgeKey);
  headers.delete("host");
  headers.delete("x-forwarded-host");
  return new Request(new Request(upstream, request), { headers, redirect: "manual" });
}

const worker = {
  async fetch(request: Request, env: PreviewEnv, context: WorkerContext) {
    const url = new URL(request.url);
    if (isDirectAuthRequest(url.pathname, request.method)) {
      // Keep session reads out of Next.js and let the browser handle OAuth redirects and cookies.
      const upstream = await fetch(
        authUpstreamRequest(request, env.API_URL, env.EDGE_PROXY_SECRET),
      );
      const response = previewResponse(upstream, "BYPASS");
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    if (
      staticAssetPath.test(url.pathname) &&
      (request.method === "GET" || request.method === "HEAD")
    ) {
      // The Workers asset router already looked for a matching file.
      return previewResponse(new Response(null, { status: 404 }), "BYPASS");
    }
    if (!cacheableRequest(request, url)) {
      return previewResponse(await render(request, env, context), "BYPASS");
    }

    const cache = (caches as CacheStorage & { default: Cache }).default;
    const key = new URL(url);
    key.searchParams.set("spaces-preview-version", env.PREVIEW_VERSION.id);
    const cached = await cache.match(key.href);
    if (cached) return previewResponse(cached, "HIT");

    // Cache exactly one anonymous HTML representation per page and deployment.
    const canonical = new Request(url, {
      headers: { Accept: "text/html" },
      signal: request.signal,
    });
    const response = previewResponse(await render(canonical, env, context), "MISS");
    if (cacheableResponse(response)) {
      const copy = response.clone();
      copy.headers.set("Cache-Control", `public, max-age=${ttlSeconds}`);
      context.waitUntil(cache.put(key.href, copy).catch(console.error));
    }
    return response;
  },
};

export default worker;
