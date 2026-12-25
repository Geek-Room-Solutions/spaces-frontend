import assert from "node:assert/strict";
import { test } from "node:test";

import { cacheableRequest, cacheableResponse } from "../cloudflare-worker.ts";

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
