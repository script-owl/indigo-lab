import { useState, useRef } from "react";
import { local, type State } from "./session";

type Snapshot = State | string[];
type Operation = "mint" | "transfer" | "reset" | "nft" | "collection";
type Remote = {
  block?: string;
  gas?: string;
  events: string[];
  calls: { name: string; start: number; ms: number; failed: boolean }[];
};
type Stage = "input" | "validation" | "request" | "memory" | "update";
type Entry = {
  id: number;
  time: number;
  op: Operation;
  input: string;
  before: Snapshot;
  after?: Snapshot;
  error?: string;
  remote?: Remote;
  total: number;
  steps: { stage: Stage; ms: number }[];
};
export type Recording = Entry;
export function useRecorder() {
  const [enabled, toggle] = useState(false);
  const [history, saveToken] = useState<Entry[]>([]);
  const [nftHistory, saveNFT] = useState<Entry[]>([]);
  const serial = useRef(0);
  function begin(op: Operation, input: string, before: Snapshot) {
    if (!enabled) return;
    const save = op === "nft" || op === "collection" ? saveNFT : saveToken;
    const start = performance.now();
    let last = start;
    const trace: Entry = {
      id: ++serial.current,
      time: Date.now(),
      op,
      input: input.slice(0, 80),
      before,
      total: 0,
      steps: [{ stage: "input", ms: 0 }],
    };
    function publish() {
      const snapshot = { ...trace, steps: trace.steps.map((x) => ({ ...x })) };
      save((prev) =>
        [snapshot, ...prev.filter((x) => x.id !== snapshot.id)]
          .sort((a, b) => b.id - a.id)
          .slice(0, 20),
      );
    }
    function mark(next?: Stage) {
      const now = performance.now();
      trace.total = now - start;
      trace.steps[trace.steps.length - 1].ms = now - last;
      last = now;
      if (next) trace.steps.push({ stage: next, ms: 0 });
      if (!next || next === "request") publish();
    }
    mark("validation");
    return {
      validated: () => mark(local ? "request" : "memory"),
      remote: (data: Remote) => {
        trace.remote = data;
      },
      updating: () => mark("update"),
      finish: (after: Snapshot) => {
        trace.after = after;
        mark();
      },
      fail: (message: string) => {
        trace.error = message;
        mark();
      },
    };
  }
  return { enabled, toggle, history, nftHistory, begin };
}
export type Capture = ReturnType<ReturnType<typeof useRecorder>["begin"]>;
