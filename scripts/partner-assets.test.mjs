import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import ts from "typescript";

const pngSignature = Buffer.from("89504e470d0a1a0a", "hex");
const partnerPath = /^\/images\/partners\/[a-z0-9-]+\.png$/;

test("all configured partner logos on CloudFront have a valid PNG header", async (t) => {
  // Logos live in S3 behind CloudFront (src/lib/asset.ts); keep paths relative here and fetch them.
  const source = (
    await readFile(new URL("../src/content/partners.ts", import.meta.url), "utf8")
  ).replace(/^import \{ asset \} from "@\/lib\/asset";$/m, "const asset = (p) => p;");
  // Load the standalone data module without relying on Node's TypeScript support.
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  });
  const { partners } = await import(
    `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
  );

  assert.ok(partners.length, "At least one partner logo must be configured");

  for (const { name, logo } of partners) {
    await t.test(name, async () => {
      assert.match(logo, partnerPath);
      const res = await fetch(`https://d4808twzxm8g1.cloudfront.net/site/spaces${logo}`);
      assert.equal(res.status, 200, `${logo} is not on CloudFront`);
      const image = Buffer.from(await res.arrayBuffer());
      assert.ok(image.length > 33, `${logo} is too small to contain a PNG`);
      assert.deepEqual(image.subarray(0, 8), pngSignature, `${logo} has no PNG signature`);
      assert.equal(image.toString("ascii", 12, 16), "IHDR", `${logo} has no PNG header`);
      assert.ok(image.readUInt32BE(16) && image.readUInt32BE(20), `${logo} has invalid dimensions`);
    });
  }
});
