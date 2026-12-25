import assert from "node:assert/strict";
import { test } from "node:test";

import {
  cacheableRequest,
  cacheableResponse,
  googleCallbackRequest,
} from "../cloudflare-worker.ts";

function request(path, headers, method) {
  const url = new URL(path, "https://preview.example");
  return cacheableRequest(
    new Request(url, { headers: { accept: "text/html", ...headers }, method }),
    url,
  );
}

test("only anonymous public HTML navigations can use the cache", () => {
  assert.ok(request("/"));
  assert.ok(request("/hackathons"));
  assert.ok(request("/hackathons/bombay-hacks"));
  assert.ok(!request("/hackathons?status=upcoming"));
  assert.ok(!request("/hackathons/bombay-hacks/register"));
  assert.ok(!request("/api/auth/get-session"));
  assert.ok(!request("/dashboard/bombay-hacks"));
  for (const name of ["cookie", "authorization", "rsc", "next-action", "next-router-prefetch"]) {
    assert.ok(!request("/hackathons", { [name]: "test" }), name);
  }
  assert.ok(!request("/", { accept: "*/*" }));
  assert.ok(!request("/", {}, "POST"));
});

test("only successful HTML responses without cookies or unexpected variants are stored", () => {
  function response(status = 200, headers = {}) {
    return new Response("example", {
      status,
      headers: { "content-type": "text/html", ...headers },
    });
  }
  assert.ok(
    cacheableResponse(response(200, { vary: "rsc, next-router-prefetch, Accept-Encoding" })),
  );
  assert.ok(!cacheableResponse(response(503)));
  assert.ok(!cacheableResponse(response(200, { "set-cookie": "session=test" })));
  assert.ok(!cacheableResponse(response(200, { vary: "Cookie" })));
  assert.ok(!cacheableResponse(response(200, { "content-type": "text/x-component" })));
});

test("the OAuth callback goes to the API and returns redirects to the browser", () => {
  const request = new Request("https://preview.example/api/auth/callback/google?state=test", {
    headers: {
      cookie: "session=test",
      "x-gr-edge-key": "untrusted",
      "x-forwarded-host": "untrusted.example",
    },
  });
  const upstream = googleCallbackRequest(request, "https://api.example.com");
  assert.equal(upstream.url, "https://api.example.com/api/auth/callback/google?state=test");
  assert.equal(upstream.redirect, "manual");
  assert.equal(upstream.headers.get("cookie"), "session=test");
  assert.ok(!upstream.headers.has("x-gr-edge-key"));
  assert.ok(!upstream.headers.has("x-forwarded-host"));
});
