import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "./generate-nfts.mjs";

test("expanding the collection preserves identities and unique artwork", () => {
  const all = generate(32);
  assert.equal(all.length, 32);
  assert.equal(new Set(all.map(({ entry }) => entry.name)).size, 32);
  assert.equal(new Set(all.map(({ svg }) => svg)).size, 32);
  assert.deepEqual(all.slice(0, 8), generate());
  assert.deepEqual(all.slice(0, 1), generate(1));
});

test("invalid collection sizes are rejected", () => {
  for (const n of [-1, 0, 1.5, 33, "8", null, NaN]) {
    assert.throws(() => generate(n), RangeError);
  }
});

test("the manifest, ERC-721 metadata and generated images agree", async () => {
  const text = (path) =>
    readFile(new URL("../frontend/" + path, import.meta.url), "utf8");
  const manifest = JSON.parse(await text("app/collection.json"));
  const items = generate(manifest.length);
  assert.deepEqual(
    manifest,
    items.map(({ entry }) => entry),
  );
  for (const [i, { entry, metadata, svg }] of items.entries()) {
    assert.equal(entry.id, i + 1);
    const metadataPath = `public/collection/${entry.id}.json`;
    assert.deepEqual(JSON.parse(await text(metadataPath)), metadata);
    assert.equal(metadata.image, `./${entry.id}.svg`);
    const actual = await text("public" + entry.image);
    assert.equal(actual.replaceAll("\r\n", "\n"), svg);
    assert.doesNotMatch(svg, /<script|<foreignObject|href="(?!#)/i);
  }
});
