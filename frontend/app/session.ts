export type State = { a: string; b: string };
export const empty = { a: "0", b: "0" };
export const local =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_LAB === "local";
export async function execute(
  s: State,
  action: "mint" | "transfer" | "reset" | "read",
  value = "0",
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
  if (local) {
    const r = await fetch("http://127.0.0.1:8546/" + action + "/" + value, {
      method: "POST",
      headers: { "X-Indigo": "1" },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!r?.ok) throw Error("offline");
    return (await r.json()) as State;
  }
  if (action === "reset") return empty;
  if (action === "read") return s;
  return {
    a: String(action === "mint" ? a + n : a - n),
    b: String(action === "mint" ? b : b + n),
  };
}
