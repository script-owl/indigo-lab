import { AsyncLocalStorage } from "node:async_hooks";
import { decodeEventLog, parseAbi, type TransactionReceipt } from "viem";

type Call = { name: string; start: number; ms: number; failed: boolean };
type Trace = {
  start: number;
  calls: Call[];
  block?: string;
  gas?: string;
  events: string[];
};
const scope = new AsyncLocalStorage<Trace>();

export async function inspect<T>(work: () => Promise<T>) {
  const trace: Trace = { start: performance.now(), calls: [], events: [] };
  try {
    const data = await scope.run(trace, work);
    return { data, trace };
  } catch {
    return { data: null, trace };
  }
}

// Keep method names and elapsed times only. Never log RPC parameters.
export async function measure<T>(name: string, work: () => Promise<T>) {
  const trace = scope.getStore();
  if (!trace) return work();
  const start = performance.now();
  const call = { name, start: start - trace.start, ms: 0, failed: false };
  trace.calls.push(call);
  try {
    return await work();
  } catch (error) {
    call.failed = true;
    throw error;
  } finally {
    call.ms = performance.now() - start;
  }
}

const events20 = parseAbi([
  "event Transfer(address indexed from,address indexed to,uint256 value)",
]);
const events721 = parseAbi([
  "event Transfer(address indexed from,address indexed to,uint256 indexed tokenId)",
  "event MetadataUpdate(uint256 tokenId)",
]);
export function recordReceipt(
  receipt: TransactionReceipt,
  a: string,
  b: string,
) {
  const trace = scope.getStore();
  if (!trace) return;
  trace.block = String(receipt.blockNumber);
  trace.gas = String(receipt.gasUsed);
  const alias = (addr: string) =>
    addr.toLowerCase() === a.toLowerCase()
      ? "A"
      : addr.toLowerCase() === b.toLowerCase()
        ? "B"
        : addr;
  for (const { data, topics } of receipt.logs) {
    try {
      const { eventName, args } = decodeEventLog({
        data,
        topics,
        abi: topics.length === 3 ? events20 : events721,
      });
      trace.events.push(
        eventName +
          "(" +
          Object.values(args)
            .map((x) => (typeof x === "string" ? alias(x) : String(x)))
            .join(", ") +
          ")",
      );
    } catch {
      trace.events.push("Log " + topics[0]);
    }
  }
}
