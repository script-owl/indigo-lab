"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { Layers, Coins, Images, Workflow, SquareTerminal } from "lucide-react";
import { useRecorder } from "./trace";
import { Inspector } from "./inspector";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { copy } from "./copy";
import { local, empty } from "./session";
const Language = createContext<"fr" | "en">("fr");
export const useLanguage = () => useContext(Language);
function useLabState() {
  const balances = useState(empty);
  const activity = useState<{ action: "mint" | "transfer"; amount: string }[]>(
    [],
  );
  const owners = useState<("A" | "B")[]>([]);
  const recorder = useRecorder();
  return { balances, activity, owners, recorder };
}
const Lab = createContext<ReturnType<typeof useLabState> | null>(null);
export function useLab() {
  const lab = useContext(Lab);
  if (!lab) throw Error("Missing Lab provider");
  return lab;
}
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const nft = path.startsWith("/nft");
  const architecture = path.startsWith("/architecture");
  const state = useLabState();
  const { enabled, toggle, history, nftHistory } = state.recorder;
  const records = nft ? nftHistory : history;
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
    document.title = architecture
      ? "Indigo Lab · Architecture"
      : nft
        ? "Indigo Lab · NFT · ERC-721"
        : t.title;
  }, [language, t, nft, architecture]);

  return (
    <Language.Provider value={language}>
      <Lab.Provider value={state}>
        <main className={enabled && !architecture ? "debug-lab" : ""}>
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

          <nav
            className="lab-nav"
            aria-label={language === "fr" ? "Laboratoires" : "Labs"}
          >
            <Link href="/" aria-current={path === "/" ? "page" : undefined}>
              <Coins size={16} />
              {language === "fr" ? "Jeton" : "Token"} ERC-20
            </Link>
            <Link href="/nft/" aria-current={nft ? "page" : undefined}>
              <Images size={16} />
              {language === "fr" ? "Galerie NFT" : "NFT gallery"}
            </Link>
            <Link
              href="/architecture/"
              aria-current={architecture ? "page" : undefined}
            >
              <Workflow size={16} />
              Architecture
            </Link>
            {!architecture && (
              <button
                className="dev-switch"
                aria-pressed={enabled}
                onClick={() => toggle(!enabled)}
              >
                <SquareTerminal size={16} />
                {language === "fr" ? "Mode développeur" : "Developer mode"}
                <span />
              </button>
            )}
          </nav>
          <div className="lab-body">
            <div className="lab-content">{children}</div>
            {enabled && !architecture && (
              <>
                <a className="jump-trace" href="#trace-panel">
                  {language === "fr" ? "Inspecteur" : "Inspector"} ↓
                </a>
                <Inspector
                  key={nft ? "gallery-" + (records[0]?.id ?? 0) : "token"}
                  nft={nft}
                  history={records}
                  lang={language}
                />
              </>
            )}
          </div>
          <footer>
            Indigo Lab　 /　 {local ? t.chain : t.memory}　 /　 {t.value}
          </footer>
        </main>
      </Lab.Provider>
    </Language.Provider>
  );
}
