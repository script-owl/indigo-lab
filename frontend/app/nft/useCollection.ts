"use client";
import { useCallback, useEffect, useState } from "react";
import { useLab, useLanguage } from "../language";
import { local } from "../session";
import collection from "../collection.json";
import type { Capture } from "../trace";

type Owner = "A" | "B";
const initial = collection.map((): Owner => "A");
export function useCollection() {
  const {
    recorder,
    owners: [owners, setOwners],
  } = useLab();
  const lang = useLanguage();
  const [busy, setBusy] = useState(local);
  const [failed, setFailed] = useState(false);
  const send = useCallback(
    async (action: string, capture?: Capture) => {
      setBusy(true);
      setFailed(false);
      try {
        const response = await fetch("http://127.0.0.1:8546/nft/" + action, {
          method: "POST",
          headers: { "X-Indigo": capture ? "2" : "1" },
          signal: AbortSignal.timeout(15000),
        });
        const body = await response.json();
        if (capture && body?.trace) capture.remote(body.trace);
        if (!response.ok) throw Error();
        const data = body.data ?? body;
        if (
          !Array.isArray(data) ||
          data.length !== initial.length ||
          !data.every((x) => x === "A" || x === "B")
        )
          throw Error();
        capture?.updating();
        setOwners(data);
        capture?.finish(data);
      } catch {
        capture?.fail("offline");
        setFailed(true);
      } finally {
        setBusy(false);
      }
    },
    [setOwners],
  );
  useEffect(() => {
    if (!local) return;
    const timer = setTimeout(() => void send("read"), 0);
    return () => clearTimeout(timer);
  }, [send]);
  const current = owners.length === initial.length ? owners : initial;
  return {
    items: collection.map((item, i) => ({ ...item, owner: current[i] })),
    busy,
    error: failed
      ? lang === "fr"
        ? "Impossible de confirmer les propriétaires. Vérifiez le service local et rechargez la page."
        : "Could not confirm ownership. Check the local service and reload."
      : "",
    async transfer(id: number) {
      const capture = recorder.begin("nft", String(id), current);
      if (busy || !collection.some((item) => item.id === id))
        return capture?.fail("invalid");
      capture?.validated();
      if (local) return send("transfer/" + id + "/" + current[id - 1], capture);
      const next = current.map((owner, i): Owner =>
        i === id - 1 ? (owner === "A" ? "B" : "A") : owner,
      );
      capture?.updating();
      setOwners(next);
      capture?.finish(next);
    },
    async reset() {
      if (busy) return;
      const capture = recorder.begin("collection", "", current);
      capture?.validated();
      if (local) return send("reset", capture);
      capture?.updating();
      setOwners(initial);
      capture?.finish(initial);
    },
  };
}
