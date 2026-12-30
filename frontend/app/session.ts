import type { Capture } from "./trace";
export type State = { a: string; b: string };
export const empty = { a: "0", b: "0" };
export const local =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_LAB === "local";
export async function execute(
  s: State,
  action: "mint" | "transfer" | "reset" | "read",
  value = "0",
  capture?: Capture,
) {
  if (
    (action === "mint" || action === "transfer") &&
    !/^[1-9][0-9]{0,77}$/.test(value)
  )
    throw Error("invalid");
  const n = BigInt(value),
    a = BigInt(s.a),
    b = BigInt(s.b);
  if (action === "transfer" && n > a) throw Error("balance");
  if (action === "mint" && a + b + n >= 2n ** 256n) throw Error("limit");
  capture?.validated();
  if (local) {
    const r = await fetch("http://127.0.0.1:8546/" + action + "/" + value, {
      method: "POST",
      headers: { "X-Indigo": capture ? "2" : "1" },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!r) throw Error("offline");
    const body = await r.json().catch(() => null);
    if (capture && body?.trace) capture.remote(body.trace);
    const data = body?.data ?? body;
    if (!r.ok || typeof data?.a !== "string" || typeof data?.b !== "string")
      throw Error("offline");
    capture?.updating();
    return data as State;
  }
  const result =
    action === "reset"
      ? empty
      : action === "read"
        ? s
        : {
            a: String(action === "mint" ? a + n : a - n),
            b: String(action === "mint" ? b : b + n),
          };
  capture?.updating();
  return result;
}
