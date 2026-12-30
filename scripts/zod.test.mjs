import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

// Exercise the exact dependency used by Hardhat until it supports patched Zod 4.
const workspace = createRequire(
  new URL("../blockchain/package.json", import.meta.url),
);
const hardhat = createRequire(workspace.resolve("hardhat"));
const esm = await import(
  pathToFileURL(hardhat.resolve("zod").replace(/\.cjs$/, ".js"))
);

for (const [format, { z }] of [
  ["ESM", esm],
  ["CJS", hardhat("zod")],
]) {
  test(`Zod ${format} rejects oversized collections before visiting elements`, async () => {
    let visits = 0;
    const item = z.string().refine(() => ++visits > 0);
    for (const [schema, input] of [
      [z.array(item).max(1), ["a", "b"]],
      [z.array(item).length(1), ["a", "b"]],
      [z.set(item).max(1), new Set(["a", "b"])],
    ]) {
      visits = 0;
      for (const result of [
        schema.safeParse(input),
        await schema.safeParseAsync(input),
      ]) {
        assert.equal(result.success, false);
        assert.equal(result.error.issues[0].code, "too_big");
        assert.equal(visits, 0);
      }
      const valid = Array.isArray(input) ? ["a"] : new Set(["a"]);
      assert.deepEqual(schema.parse(valid), valid);
      assert.equal(visits, 1);
    }
    assert.equal(z.array(item).length(1).safeParse([]).success, false);
  });
}
