import assert from "node:assert/strict";
import { test } from "node:test";

import worker from "../cloudflare-worker.ts";

import {
  cacheableRequest,
  cacheableResponse,
  isDirectAuthRequest,
  isDirectReadRequest,
  authUpstreamRequest,
} from "../cloudflare-worker.ts";

function request(path, headers, method) {
  const url = new URL(path, "https://preview.example");
  return cacheableRequest(
    new Request(url, { headers: { accept: "text/html", ...headers }, method }),
    url,
  );
}

test("only allowlisted public HTML navigations can use the cache", () => {
  assert.ok(request("/"));
  assert.ok(request("/hackathons"));
  assert.ok(request("/for-companies"));
  assert.ok(!request("/for-companies", { cookie: "test" }));
  assert.ok(request("/hackathons/bombay-hacks"));
  assert.ok(request("/hackathons/bombay-hacks", { cookie: "session=test" }));
  assert.ok(!request("/hackathons/bombay-hacks", { authorization: "Bearer test" }));
  assert.ok(!request("/hackathons/bombay-hacks?ref=test", { cookie: "session=test" }));
  assert.ok(request("/hackathons?status=upcoming"));
  assert.ok(!request("/hackathons?status=upcoming", { cookie: "session=test" }));
  assert.ok(!request("/hackathons?status=invalid"));
  assert.ok(!request("/hackathons?status=open&status=live"));
  assert.ok(!request("/hackathons?status=open&q=Bombay"));
  assert.ok(!request("/hackathons?status=%6fpen"));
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
  const upstream = authUpstreamRequest(request, "https://api.example.com");
  assert.equal(upstream.url, "https://api.example.com/api/auth/callback/google?state=test");
  assert.equal(upstream.redirect, "manual");
  assert.equal(upstream.headers.get("cookie"), "session=test");
  assert.ok(!upstream.headers.has("x-gr-edge-key"));
  assert.ok(!upstream.headers.has("x-forwarded-host"));
});

test("the direct session gateway is limited to the read endpoint", () => {
  assert.ok(isDirectAuthRequest("/api/auth/get-session", "GET"));
  assert.ok(!isDirectAuthRequest("/api/auth/get-session", "POST"));
  assert.ok(!isDirectAuthRequest("/api/auth/sign-out", "POST"));
  const upstream = authUpstreamRequest(
    new Request("https://preview.example/api/auth/get-session?disableCookieCache=true", {
      headers: { cookie: "session=test" },
    }),
    "https://api.example.com",
  );
  assert.equal(
    upstream.url,
    "https://api.example.com/api/auth/get-session?disableCookieCache=true",
  );
  assert.equal(upstream.headers.get("cookie"), "session=test");
});

test("a missing hashed static asset is a cheap empty 404", async () => {
  const request = new Request("https://preview.example/_next/static/chunks/missing.js");
  const response = await worker.fetch(request, {}, {});
  assert.equal(response.status, 404);
  assert.equal(await response.text(), "");
});

test("only the live registration-state read bypasses Next for program APIs", () => {
  assert.ok(isDirectReadRequest("/api/v1/programs/bombay-hacks/me", "GET"));
  assert.ok(!isDirectReadRequest("/api/v1/programs/bombay-hacks/me", "POST"));
  assert.ok(!isDirectReadRequest("/api/v1/programs/bombay-hacks/registration-form", "GET"));
});

test("legacy media keeps its CloudFront redirect", async () => {
  const response = await worker.fetch(
    new Request("https://preview.example/videos/event.mp4?version=2"),
    {},
    {},
  );
  assert.equal(response.status, 308);
  assert.equal(
    response.headers.get("location"),
    "https://d4808twzxm8g1.cloudfront.net/site/spaces/videos/event.mp4?version=2",
  );
});
