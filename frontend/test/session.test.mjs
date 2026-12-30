import { test } from "node:test";
import assert from "node:assert/strict";

// Never contact a running lab, even when the developer uses local mode.
process.env.NEXT_PUBLIC_LAB = "simulation";
const { empty, execute, local } = await import("../app/session.ts");
assert.equal(local, false);

test("invalid inputs cannot create negative balances or reverse a transfer", async () => {
  for (const action of ["mint", "transfer"]) {
    for (const value of ["-1", "0", "1.5", "", "1e2", "0x10", "9".repeat(79)]) {
      await assert.rejects(execute(empty, action, value), /^Error: invalid$/);
    }
  }
});

test("mint and transfer preserve the total", async () => {
  const start = await execute(empty, "mint", "12");
  assert.deepEqual(await execute(start, "transfer", "5"), { a: "7", b: "5" });
  assert.deepEqual(start, { a: "12", b: "0" });
});

test("insufficient funds leave state unchanged", async () => {
  const state = { a: "3", b: "4" };
  await assert.rejects(execute(state, "transfer", "4"), /^Error: balance$/);
  assert.deepEqual(state, { a: "3", b: "4" });
});

test("uint256 limit applies to both balances combined", async () => {
  const max = 2n ** 256n - 1n;
  const state = await execute(empty, "mint", String(max));
  const split = await execute(state, "transfer", "1");
  assert.equal(split.a, String(max - 1n));
  await assert.rejects(execute(split, "mint", "1"), /^Error: limit$/);
});

test("reset clears both accounts", async () => {
  assert.deepEqual(await execute({ a: "7", b: "5" }, "reset"), {
    a: "0",
    b: "0",
  });
});
