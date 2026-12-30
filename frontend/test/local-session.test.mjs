import { test } from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "development";
process.env.NEXT_PUBLIC_LAB = "local";
const { empty, execute, local } = await import("../app/session.ts");
assert.equal(local, true);

test("local mode uses the loopback lab and returns its confirmed balances", async (t) => {
  const balances = { a: "9", b: "3" };
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json(balances),
  );
  assert.deepEqual(await execute(empty, "mint", "9"), balances);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "http://127.0.0.1:8546/mint/9");
  assert.equal(options.method, "POST");
  assert.equal(options.headers["X-Indigo"], "1");
});

test("a missing or rejecting lab never falls back to simulated success", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("unreachable");
  });
  await assert.rejects(execute(empty, "read"), /^Error: offline$/);
  request.mock.mockImplementation(
    async () => new Response(null, { status: 400 }),
  );
  await assert.rejects(execute(empty, "mint", "2"), /^Error: offline$/);
});
