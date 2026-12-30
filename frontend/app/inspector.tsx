"use client";
import type { Recording } from "./trace";
import { Activity, ChevronRight, RotateCcw, ChevronLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { copy } from "./copy";
import { local } from "./session";
import Image from "next/image";
import { Images, ArrowRight } from "lucide-react";
import collection from "./collection.json";

type Props = { lang: "fr" | "en"; history: Recording[]; nft: boolean };
const ms = (n: number) => (n < 0.01 ? "<0.01 ms" : n.toFixed(2) + " ms");
const names = {
  mint: "publicMint",
  transfer: "transfer",
  nft: "safeTransferFrom",
  reset: "ERC-20 · reset",
  collection: "ERC-721 · reset",
};
const code = {
  mint: "function publicMint(uint256 amount) external {\n    _mint(msg.sender, amount);\n}",
  transfer:
    "address owner = _msgSender();\n_transfer(owner, to, value);\nreturn true;",
  nft: "transferFrom(from, to, tokenId);\nERC721Utils.checkOnERC721Received(_msgSender(), from, to, tokenId, data);",
  reset:
    'constructor() ERC20("Indigo Lab", "CINDT") {\n    require(block.chainid == 31337, "Local demo only");\n}',
  collection: "_safeMint(msg.sender, id);\n_setTokenURI(id, uris[i]);",
};
function compare(s: Recording["before"], id: string) {
  if (Array.isArray(s)) {
    const a = s.filter((x) => x === "A").length;
    return [a, s.length - a, s.length, ...(id ? [s[Number(id) - 1]] : [])];
  }
  return [s.a, s.b, String(BigInt(s.a) + BigInt(s.b))];
}
function artwork(entry: Recording) {
  return collection.find((item) => item.id === Number(entry.input));
}
function NFTSummary({
  entry,
  fr,
  reached,
}: {
  entry: Recording;
  fr: boolean;
  reached: boolean;
}) {
  const item = artwork(entry);
  if (!item || !Array.isArray(entry.before)) return null;
  const owner = entry.before[item.id - 1];
  const destination = Array.isArray(entry.after)
    ? entry.after[item.id - 1]
    : undefined;
  const account = fr ? "Compte" : "Account";
  const complete = reached && destination;
  return (
    <div className="nft-summary">
      <Image unoptimized src={item.image} alt="" width={68} height={68} />
      <div>
        <code>INFT · #{String(item.id).padStart(3, "0")}</code>
        <strong>{item.name}</strong>
        <div className="owner-path" aria-live="polite">
          <span>
            {account} {owner}
          </span>
          <ArrowRight size={16} />
          <span className={complete ? "arrived" : ""}>
            {complete
              ? account + " " + destination
              : entry.error && reached
                ? fr
                  ? "Échec"
                  : "Failed"
                : "…"}
          </span>
        </div>
      </div>
    </div>
  );
}
export function Inspector({ lang, history, nft }: Props) {
  const fr = lang === "fr";
  const title = nft
    ? fr
      ? "Inspecteur NFT"
      : "NFT inspector"
    : fr
      ? "Inspecteur"
      : "Inspector";
  const [selected, select] = useState<number>();
  const latest = history[0];
  const entry = history.find((x) => x.id === selected) ?? latest;
  return (
    <aside id="trace-panel" className="inspector" aria-label={title}>
      <h2 className="flex items-center gap-2">
        {nft ? <Images size={18} /> : <Activity size={18} />}
        {title}
        {nft && <code className="trace-standard">ERC-721</code>}
      </h2>
      <p>
        {local
          ? "Hardhat · 31337"
          : fr
            ? "Simulation dans le navigateur"
            : "Browser simulation"}
      </p>
      {!entry ? (
        <>
          <p>
            {nft
              ? fr
                ? "Ouvrez une œuvre et transférez-la pour suivre son changement de propriétaire."
                : "Open an artwork and transfer it to follow the change of ownership."
              : fr
                ? "Effectuez une opération pour visualiser les appels et les changements d’état."
                : "Perform an operation to see calls and state changes."}
          </p>
          <div className="standby">
            {nft
              ? fr
                ? "Compte A ⇄ Compte B"
                : "Account A ⇄ Account B"
              : `React → ${local ? "Viem → Hardhat" : "JS"} → React`}
          </div>
        </>
      ) : (
        <>
          <select
            aria-label={fr ? "Historique" : "History"}
            value={entry.id}
            onChange={(e) =>
              select(
                Number(e.target.value) === latest.id
                  ? undefined
                  : Number(e.target.value),
              )
            }
          >
            {history.map((x) => (
              <option key={x.id} value={x.id}>
                {new Date(x.time).toLocaleTimeString(lang)} ·{" "}
                {x.op === "nft" && Array.isArray(x.before)
                  ? `#${x.input} ${artwork(x)?.name} · ${x.before[Number(x.input) - 1]} → ${Array.isArray(x.after) ? x.after[Number(x.input) - 1] : "—"}`
                  : x.op === "collection"
                    ? fr
                      ? "Réinitialisation NFT"
                      : "NFT reset"
                    : names[x.op] + " " + x.input}{" "}
                {x.error ? "×" : ""}
              </option>
            ))}
          </select>
          {entry !== latest && (
            <button onClick={() => select(undefined)}>
              {fr ? "Retour au direct" : "Back to live"}
            </button>
          )}
          <Details key={entry.id} entry={entry} lang={lang} />
        </>
      )}
    </aside>
  );
}

function Details({
  entry: e,
  lang,
}: {
  entry: Recording;
  lang: Props["lang"];
}) {
  const fr = lang === "fr";
  const [tab, setTab] = useState(0);
  const [pos, seek] = useState<number | null>(null);
  const [playing, play] = useState(false);
  const last = e.steps.length - 1,
    active = pos ?? last;
  const done = !!(e.after || e.error);
  const remote = e.remote;
  const calls = remote?.calls ?? [];
  const transfer = e.op === "nft";
  const labels = fr
    ? ["Appels", "État", "Événements", "Code"]
    : ["Calls", "State", "Events", "Code"];
  const stages = {
    input: [
      transfer ? (fr ? "Transfert NFT" : "NFT transfer") : "React",
      fr
        ? "Le clic lance le gestionnaire de la page."
        : "A click starts the page handler.",
    ],
    validation: [
      transfer ? (fr ? "Identifiant NFT" : "Token ID") : "Validation",
      e.op === "nft"
        ? fr
          ? "Vérification de l’identifiant sélectionné."
          : "Check the selected ID."
        : e.op === "reset" || e.op === "collection"
          ? fr
            ? "Sélection de la session à réinitialiser."
            : "Choose which session to reset."
          : fr
            ? "Contrôle du nombre entier et des limites de solde."
            : "Check the whole number and balance limits.",
    ],
    request: [
      transfer ? "safeTransferFrom" : "Viem → Hardhat",
      fr
        ? "Aller-retour HTTP, traitement du service et lecture de la réponse inclus."
        : "HTTP round trip including service work and reading the response.",
    ],
    memory: [
      transfer
        ? fr
          ? "Propriétaire"
          : "Ownership"
        : fr
          ? "Calcul en mémoire"
          : "In-memory calculation",
      transfer
        ? fr
          ? "Seul le propriétaire de cette œuvre change dans la simulation."
          : "Only this artwork’s owner changes in memory."
        : fr
          ? "JavaScript calcule le prochain état dans cet onglet. Aucun RPC."
          : "JavaScript computes the next state in this tab. No RPC.",
    ],
    update: [
      transfer
        ? fr
          ? "Mise à jour galerie"
          : "Gallery update"
        : "React · setState",
      fr
        ? "Mise à jour demandée à React. Le temps de rendu est exclu."
        : "React state update requested. Paint time excluded.",
    ],
  };
  useEffect(() => {
    if (!playing || pos === null) return;
    const timer = setTimeout(() => {
      if (pos >= last) play(false);
      else seek(pos + 1);
    }, 950);
    return () => clearTimeout(timer);
  }, [pos, playing, last]);
  const before = compare(e.before, e.input);
  const after = e.after ? compare(e.after, e.input) : null;
  const step = e.steps[active];
  const reached = active === last;
  const failure = e.error && reached;
  const [elapsed, tick] = useState(0);
  useEffect(() => {
    if (done) return;
    const timer = setInterval(() => tick(Date.now() - e.time), 100);
    return () => clearInterval(timer);
  }, [done, e.time]);
  const event =
    e.op === "nft" && Array.isArray(e.before)
      ? "Transfer(" +
        e.before[Number(e.input) - 1] +
        ", " +
        after?.[3] +
        ", " +
        e.input +
        ")"
      : e.op === "mint"
        ? "Transfer(0x0, A, " + e.input + ")"
        : e.op === "transfer"
          ? "Transfer(A, B, " + e.input + ")"
          : null;
  const hint = {
    mint: fr
      ? "La création augmente le total et le solde de A."
      : "Minting increases total supply and A’s balance.",
    transfer: fr
      ? "Le transfert déplace des unités sans changer le total."
      : "Moving units preserves total supply.",
    nft: fr
      ? "Le contrat vérifie les droits, change le propriétaire et contrôle le destinataire."
      : "The contract checks authorization, changes ownership and checks the receiver.",
    reset: fr
      ? "Un contrat local neuf démarre sans unités."
      : "A fresh local contract starts with no units.",
    collection: fr
      ? "Chaque identifiant reçoit un propriétaire et une URI."
      : "Each ID receives an owner and a URI.",
  };
  return (
    <>
      {transfer && <NFTSummary entry={e} fr={fr} reached={reached} />}
      <div className="trace-meta">
        <span className={failure ? "rejected" : ""}>
          {pos !== null
            ? fr
              ? "Relecture"
              : "Replay"
            : !done
              ? fr
                ? "En cours…"
                : "Pending…"
              : failure
                ? fr
                  ? "Échec"
                  : "Failed"
                : local
                  ? fr
                    ? "Confirmé"
                    : "Confirmed"
                  : fr
                    ? "Simulé"
                    : "Simulated"}
        </span>
        <b>{ms(done ? e.total : Math.max(elapsed, e.total))}</b>
      </div>
      <div className="flow">
        {e.steps.map(({ stage, ms: duration }, i) => (
          <button
            key={stage}
            className={i === active ? "current" : i < active ? "passed" : ""}
            onClick={() => {
              if (done) {
                play(false);
                seek(i);
              }
            }}
          >
            <span>{i + 1}</span>
            <strong>{stages[stage][0]}</strong>
            <code>{!done && i === last ? "…" : ms(duration)}</code>
            <div
              style={{
                left:
                  (100 *
                    e.steps.slice(0, i).reduce((sum, s) => sum + s.ms, 0)) /
                    (e.total || 1) +
                  "%",
                width: Math.max(1, (100 * duration) / (e.total || 1)) + "%",
              }}
            />
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {failure
          ? (copy[lang][
              e.error as "invalid" | "balance" | "limit" | "offline"
            ] ?? copy[lang].offline)
          : stages[step.stage][1]}
      </p>
      <div className="trace-tools">
        <button
          disabled={!done}
          onClick={() => {
            seek(0);
            play(true);
          }}
        >
          <RotateCcw size={14} />
          {fr ? "Rejouer" : "Replay"}
        </button>
        <button
          disabled={!done || active === 0}
          aria-label={fr ? "Précédent" : "Previous"}
          onClick={() => {
            play(false);
            seek(active - 1);
          }}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          disabled={!done || active === last}
          aria-label={fr ? "Suivant" : "Next"}
          onClick={() => {
            play(false);
            seek(active + 1);
          }}
        >
          <ChevronRight size={16} />
        </button>
        <button
          aria-pressed={pos === null}
          onClick={() => {
            play(false);
            seek(null);
          }}
        >
          {fr ? "Direct" : "Live"}
        </button>
      </div>
      <div className="trace-tabs">
        {labels.map((name, i) => (
          <button key={name} aria-pressed={tab === i} onClick={() => setTab(i)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <div className="trace-code">
            React →{" "}
            {e.op === "collection" || e.op === "nft"
              ? "useCollection"
              : "execute"}
            ()
          </div>
          {local && calls.length > 0 && active >= 2 ? (
            <>
              <p>
                {calls.length}{" "}
                {fr
                  ? "appels mesurés · durées imbriquées"
                  : "measured calls · nested timings"}
              </p>
              {calls.map((call, i) => (
                <div
                  className={"rpc " + (call.failed ? "rejected" : "")}
                  key={i}
                >
                  <code>
                    {/^(eth|net|web3)_/.test(call.name) ? "↳ " : ""}
                    {call.name}
                  </code>
                  <span>{ms(call.ms)}</span>
                  <div
                    style={{
                      left: (100 * call.start) / e.total + "%",
                      width: Math.max(1, (100 * call.ms) / e.total) + "%",
                    }}
                  />
                </div>
              ))}
            </>
          ) : (
            <p>
              {local
                ? fr
                  ? "Aucun appel enregistré à cette étape."
                  : "No call recorded at this step."
                : fr
                  ? "Simulation JavaScript · aucun appel à un contrat."
                  : "JavaScript simulation · no contract calls."}
            </p>
          )}
          {e.after && active >= 2 && (
            <>
              <p>
                {fr
                  ? "Logique Solidity expliquée · schéma"
                  : "Solidity logic · illustration"}
              </p>
              <pre className="trace-code">
                {
                  {
                    mint: "publicMint(amount)\n  ↳ _mint(sender, amount)\n     ↳ _update(0x0, A, amount)",
                    transfer:
                      "transfer(B, amount)\n  ↳ _transfer(A, B, amount)\n     ↳ _update(A, B, amount)",
                    nft: `safeTransferFrom(${before[3]}, ${after?.[3]}, ${e.input})\n  ↳ transferFrom(from, to, id)\n     ↳ _update(to, id, sender)\n  ↳ checkOnERC721Received(…)`,
                    collection:
                      "constructor(uris)\n  ↳ _safeMint(sender, id)\n  ↳ _setTokenURI(id, uri)",
                    reset: 'constructor()\n  ↳ ERC20("Indigo Lab", "CINDT")',
                  }[e.op]
                }
              </pre>
              <p>{hint[e.op]}</p>
            </>
          )}
        </>
      )}
      {tab === 1 && (
        <table>
          <thead>
            <tr>
              <th>{fr ? "Donnée" : "Field"}</th>
              <th>{fr ? "Avant" : "Before"}</th>
              <th>{fr ? "Après" : "After"}</th>
            </tr>
          </thead>
          <tbody>
            {before.map((v, i) => (
              <tr key={i}>
                <td>{["A", "B", "Total", "#" + e.input][i]}</td>
                <td>{v}</td>
                <td
                  className={
                    reached && after && v !== after[i] ? "changed" : ""
                  }
                >
                  {reached && after ? after[i] : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {tab === 2 &&
        (!reached ? (
          <p>…</p>
        ) : remote?.block ? (
          <>
            <p>
              {fr ? "Bloc" : "Block"} #{remote.block} · Gas {remote.gas}
            </p>
            {remote.events.map((x, i) => (
              <div className="trace-code" key={i}>
                {x}
              </div>
            ))}
          </>
        ) : (
          <>
            <p>
              {fr
                ? "Aucun événement blockchain observé."
                : "No blockchain event observed."}
            </p>
            {!local && event && e.after && (
              <div className="trace-code">
                {fr ? "Exemple théorique" : "Illustrative example"}
                <br />
                {event}
              </div>
            )}
          </>
        ))}
      {tab === 3 && (
        <>
          <p>
            {fr ? "Référence Solidity" : "Solidity reference"} ·{" "}
            {e.op === "transfer"
              ? "OpenZeppelin ERC20"
              : e.op === "nft"
                ? "OpenZeppelin ERC721"
                : e.op === "collection"
                  ? "IndigoNFT.sol"
                  : "Indigo.sol"}
          </p>
          <pre className="trace-code">
            {code[e.op].split("\n").map((line, i) => (
              <span
                key={i}
                style={{
                  color: /_mint|_transfer|transferFrom|_safeMint|require/.test(
                    line,
                  )
                    ? "#83e3d2"
                    : "#d4c7ff",
                }}
              >
                {line}
                {"\n"}
              </span>
            ))}
          </pre>
          <p>{hint[e.op]}</p>
        </>
      )}
    </>
  );
}
