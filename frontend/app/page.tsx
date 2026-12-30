"use client";
import { useEffect, useState } from "react";
import {
  Layers,
  RotateCcw,
  ArrowUpRight,
  Plus,
  ArrowRight,
  Activity,
} from "lucide-react";
import { local, empty, execute } from "./session";
import { copy } from "./copy";
export default function Page() {
  const [language, choose] = useState<"fr" | "en">("fr");
  const t = copy[language];
  useEffect(() => {
    try {
      if (localStorage.getItem("indigo-language") === "en") {
        const frame = requestAnimationFrame(() => choose("en"));
        return () => cancelAnimationFrame(frame);
      }
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.title;
  }, [language, t]);
  const [s, set] = useState(empty),
    [v, input] = useState(""),
    [busy, wait] = useState(local),
    [msg, say] = useState(""),
    [events, log] = useState<{ action: "mint" | "transfer"; amount: string }[]>(
      [],
    );
  useEffect(() => {
    if (local)
      execute(empty, "read")
        .then(set)
        .catch((e) => say(e.message))
        .finally(() => wait(false));
  }, []);
  async function act(action: "mint" | "transfer" | "reset") {
    if (action !== "reset" && !/^[1-9][0-9]{0,77}$/.test(v)) {
      say("invalid");
      return;
    }
    wait(true);
    try {
      const result = await execute(s, action, action === "reset" ? "0" : v);
      set(result);
      input("");
      say(action === "reset" ? "resetDone" : "");
      log(action === "reset" ? [] : [{ action, amount: v }, ...events]);
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <main>
      <header>
        <strong className="flex items-center gap-3">
          <Layers color="#a898ff" />
          Indigo Lab
        </strong>
        <small>●　{local ? t.network : t.demo}</small>
        <div className="languages">
          {(["fr", "en"] as const).map((code) => (
            <button
              key={code}
              lang={code}
              aria-label={code === "fr" ? "Français" : "English"}
              aria-pressed={language === code}
              onClick={() => {
                choose(code);
                try {
                  localStorage.setItem("indigo-language", code);
                } catch {}
              }}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </header>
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
      <footer>
        Indigo Lab　 /　 {local ? t.chain : t.memory}　 /　 {t.value}
      </footer>
    </main>
  );
}
