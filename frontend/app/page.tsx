"use client";
import { useEffect, useState } from "react";
import {
  RotateCcw,
  ArrowUpRight,
  Plus,
  ArrowRight,
  Activity,
} from "lucide-react";
import { local, empty, execute } from "./session";
import { copy } from "./copy";
import { useLanguage, useLab } from "./language";
export default function Page() {
  const language = useLanguage(),
    t = copy[language];
  const {
    recorder,
    balances: [s, set],
    activity: [events, log],
  } = useLab();
  const [v, input] = useState(""),
    [busy, wait] = useState(local),
    [msg, say] = useState("");
  useEffect(() => {
    if (local)
      execute(empty, "read")
        .then(set)
        .catch((e) => say(e.message))
        .finally(() => wait(false));
  }, [set]);
  async function act(action: "mint" | "transfer" | "reset") {
    const capture = recorder.begin(action, action === "reset" ? "" : v, s);
    wait(true);
    try {
      const result = await execute(
        s,
        action,
        action === "reset" ? "0" : v,
        capture,
      );
      set(result);
      capture?.finish(result);
      input("");
      say(action === "reset" ? "resetDone" : "");
      log(action === "reset" ? [] : [{ action, amount: v }, ...events]);
    } catch (e) {
      capture?.fail((e as Error).message);
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <section className="hero">
        <div>
          <label>{t.lab}　 /　 ERC-20</label>
          <h1>
            Indigo Lab<span>.</span>
          </h1>
          <p>{t.intro}</p>
        </div>
        <div className="art" aria-hidden>
          <i />
          <i />
          <i />
          <b>Ι</b>
        </div>
      </section>
      <div className="flex justify-between items-center mb-5">
        <h2>{t.session}</h2>
        <button disabled={busy} onClick={() => act("reset")}>
          <RotateCcw size={15} />
          {t.reset}
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <article>
          <label>{t.supply}</label>
          <h3>
            {String(BigInt(s.a) + BigInt(s.b))} <em>CINDT</em>
          </h3>
          {[s.a, s.b].map((x, i) => (
            <div className="row" key={i}>
              <span>{i ? "B" : "A"}</span>
              {t.account} {i ? "B" : "A"}
              <strong className="ml-auto">{x}</strong>
            </div>
          ))}
        </article>
        <article>
          <h2>{t.tryIt}</h2>
          <p>{t.help}</p>
          <div className="field">
            <input
              aria-label={t.quantity}
              inputMode="numeric"
              placeholder={t.quantity}
              value={v}
              disabled={busy}
              onChange={(e) => input(e.target.value)}
            />
            CINDT
          </div>
          <div className="flex gap-2">
            <button disabled={busy} onClick={() => act("mint")}>
              <Plus size={17} />
              {t.create}
            </button>
            <button
              disabled={busy}
              aria-label={
                language === "en"
                  ? "Transfer from A to B"
                  : "Transférer de A vers B"
              }
              onClick={() => act("transfer")}
            >
              A <ArrowRight size={17} /> B
            </button>
          </div>
          <p role="status">
            {busy ? t.busy : msg ? (t[msg as keyof typeof t] ?? t.offline) : ""}
          </p>
        </article>
      </div>
      <article className="mt-4">
        <h2 className="flex gap-3 items-center">
          <Activity size={19} />
          {t.history}
        </h2>
        {events.length ? (
          events.map((e, i) => (
            <div key={i} className="row">
              <ArrowUpRight size={16} />
              {t[e.action]} · {e.amount} CINDT
            </div>
          ))
        ) : (
          <p>{t.none}</p>
        )}
      </article>
    </>
  );
}
