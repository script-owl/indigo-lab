"use client";

import Image from "next/image";
import { ArrowRight, ArrowUpRight, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage, useLab } from "../language";
import { useCollection } from "./useCollection";
import styles from "./nft.module.css";

const labels = {
  fr: {
    title: "Galerie NFT",
    intro:
      "Chaque NFT a un seul propriétaire. Ouvrez une œuvre pour la transférer entre les deux comptes fictifs.",
    all: "Tout",
    account: "Compte",
    owner: "Propriétaire",
    transfer: "Transférer vers",
    reset: "Réinitialiser",
    resetDone: "Collection réinitialisée.",
    close: "Fermer",
    empty: "Aucune œuvre à afficher.",
    busy: "En cours…",
    open: "Ouvrir",
    unique: "Édition unique",
  },
  en: {
    title: "NFT gallery",
    intro:
      "Each NFT has one owner. Open an artwork to transfer it between the two demo accounts.",
    all: "All",
    account: "Account",
    owner: "Owner",
    transfer: "Transfer to",
    reset: "Reset",
    resetDone: "Collection reset.",
    close: "Close",
    empty: "No artworks to display.",
    busy: "Processing…",
    open: "Open",
    unique: "Unique edition",
  },
};

const filters = ["all", "A", "B"] as const;
const number = (id: number) => "#" + String(id).padStart(3, "0");

export default function NFTPage() {
  const { recorder } = useLab();
  const t = labels[useLanguage()];
  const { items, busy, error, transfer, reset } = useCollection();
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState<number>();
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [didReset, setDidReset] = useState(false);
  const work = items.find((item) => item.id === selected);
  const target = work?.owner === "A" ? "B" : "A";
  const visible = items.filter(
    (item) => filter === "all" || item.owner === filter,
  );
  const countA = items.filter((item) => item.owner === "A").length;
  const counts = { all: items.length, A: countA, B: items.length - countA };
  const pending = busy || !!error;
  useEffect(() => {
    if (selected !== undefined) dialog.current?.showModal();
  }, [selected]);

  return (
    <section className={styles.gallery}>
      <div className={styles.intro}>
        <div className={styles.meta}>ERC-721　/　INFT</div>
        <h1>
          {t.title}
          <span>.</span>
        </h1>
        <p>{t.intro}</p>
      </div>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label={t.owner}>
          {filters.map((key) => (
            <button
              key={key}
              aria-pressed={key === filter}
              disabled={pending && key !== "all"}
              onClick={() => {
                setFilter(key);
                setDidReset(false);
              }}
            >
              {key === "all" ? t.all : t.account + " " + key}
              <span>{pending && key !== "all" ? "—" : counts[key]}</span>
            </button>
          ))}
        </div>
        <button
          className={styles.reset}
          disabled={busy}
          onClick={async () => {
            setDidReset(false);
            await reset();
            setFilter("all");
            setDidReset(true);
          }}
        >
          <RotateCcw size={15} />
          {t.reset}
        </button>
      </div>
      <div role="status" className={styles.status}>
        {busy ? t.busy : error || (didReset && t.resetDone)}
      </div>
      {!visible.length && !busy && !error && <p>{t.empty}</p>}
      <ul className={styles.grid} aria-busy={busy}>
        {visible.map((item) => (
          <li key={item.id}>
            <button
              className={styles.card}
              data-testid={"nft-" + item.id}
              data-owner={pending ? undefined : item.owner}
              aria-haspopup="dialog"
              aria-label={[
                t.open,
                item.name,
                number(item.id),
                pending ? "" : t.account + " " + item.owner,
              ].join(" ")}
              onClick={() => {
                select(item.id);
                setDidReset(false);
              }}
            >
              <span className={styles.art}>
                <Image
                  src={item.image}
                  alt=""
                  width={512}
                  height={512}
                  unoptimized
                />
                <span className={styles.edition}>{number(item.id)}</span>
              </span>
              <span className={styles.caption}>
                <strong>{item.name}</strong>
                <span
                  className={styles.owner}
                  data-owner={pending ? undefined : item.owner}
                >
                  {pending ? "—" : t.account + " " + item.owner}
                </span>
                <ArrowUpRight size={18} />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-labelledby="nft-title"
        onClose={() => select(undefined)}
      >
        <button
          className={styles.close}
          aria-label={t.close}
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
        {work && (
          <div className={styles.details}>
            <Image
              src={work.image}
              width={640}
              height={640}
              alt={work.name}
              unoptimized
            />
            <div className={styles.info}>
              <div className={styles.meta}>INFT　/　{number(work.id)}</div>
              <h2 id="nft-title">{work.name}</h2>
              <p>{t.unique} · 1 / 1</p>
              <div className={styles.ownership} aria-live="polite">
                {t.owner}
                <span
                  className={styles.owner}
                  data-owner={pending ? undefined : work.owner}
                >
                  {pending ? "—" : t.account + " " + work.owner}
                </span>
              </div>
              <button
                className={styles.transfer}
                disabled={pending}
                onClick={() => {
                  if (recorder.enabled) dialog.current?.close();
                  void transfer(work.id);
                }}
              >
                {busy ? t.busy : t.transfer + " " + (error ? "—" : target)}
                <ArrowRight size={17} />
              </button>
              {error && <p role="alert">{error}</p>}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
