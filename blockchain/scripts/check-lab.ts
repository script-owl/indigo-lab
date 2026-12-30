import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { origin, run, runCollection, tokenURI } from "./state.js";
import { inspect } from "./trace.js";

const initial = await runCollection("read", "", "");
assert.ok(initial.length && initial.every((x) => x === "A"));
const manifest = JSON.parse(
  await readFile(
    new URL("../../frontend/app/collection.json", import.meta.url),
    "utf8",
  ),
);
assert.equal(initial.length, manifest.length);
for (const item of manifest) {
  const uri = await tokenURI(item.id);
  assert.equal(uri, origin + "/collection/" + item.id + ".json");
  const path = new URL(uri).pathname;
  const metadata = JSON.parse(
    await readFile(
      new URL("../../frontend/public" + path, import.meta.url),
      "utf8",
    ),
  );
  assert.equal(metadata.name, item.name);
  assert.equal(new URL(metadata.image, uri).href, origin + item.image);
}
const mint = await inspect(() => run("mint", "12"));
assert.ok(mint.trace.gas && mint.trace.block);
assert.match(mint.trace.events[0], /A, 12\)$/);
assert.ok(mint.trace.calls.some((x) => x.name === "eth_sendTransaction"));
const transfer = await inspect(() => runCollection("transfer", "1", "A"));
const moved = transfer.data;
assert.deepEqual(transfer.trace.events, ["Transfer(A, B, 1)"]);
assert.equal(
  transfer.trace.calls.filter((x) => x.name === "ownerOf").length,
  initial.length,
);
assert.deepEqual(moved, ["B", ...initial.slice(1)]);
await assert.rejects(runCollection("transfer", "1", "A"));
await assert.rejects(runCollection("transfer", "0", "B"));
assert.deepEqual(await runCollection("transfer", "1", "B"), initial);
await runCollection("transfer", "1", "A");
assert.deepEqual(await runCollection("reset", "", ""), initial);
assert.deepEqual(await run("read", ""), { a: "12", b: "0" });
console.log("Hardhat integration passed for", initial.length, "NFTs");
