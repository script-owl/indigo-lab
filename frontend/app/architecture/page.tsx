"use client";
import { useLanguage } from "../language";
import { local } from "../session";
import { ArrowDown } from "lucide-react";
export default function Architecture() {
  const fr = useLanguage() === "fr";
  const steps = [
    [
      "React",
      fr
        ? "Un clic lance une action sur la quantité ou sur un NFT unique."
        : "A click starts an action on a quantity or a unique NFT.",
    ],
    [
      "TypeScript",
      fr
        ? "L’interface vérifie le montant et le solde affiché ou sélectionne l’identifiant du NFT."
        : "The UI checks the amount and displayed balance or selects the NFT ID.",
    ],
    ...(local
      ? [
          [
            "Viem → Hardhat",
            fr
              ? "Le service local appelle le contrat et attend le reçu de la transaction."
              : "The local service calls the contract and waits for the transaction receipt.",
          ],
          [
            "Solidity · OpenZeppelin",
            fr
              ? "Le contrat vérifie les droits et met à jour les soldes ou le propriétaire. Une opération refusée annule ses changements."
              : "The contract checks permissions and updates balances or ownership. Reverting rolls back changes.",
          ],
          [
            "balanceOf / ownerOf",
            fr
              ? "Viem relit les soldes ou les propriétaires après confirmation."
              : "Viem reads balances or owners after confirmation.",
          ],
        ]
      : [
          [
            "JavaScript · " + (fr ? "Mémoire" : "Memory"),
            fr
              ? "Le navigateur calcule les nouveaux soldes ou remplace le propriétaire dans une liste. Aucun appel réseau, bloc ni gas."
              : "The browser computes balances or replaces an owner in a list. No network request, block or gas.",
          ],
        ]),
    [
      "React",
      fr
        ? "La page affiche le nouvel état. La relecture de l’inspecteur ne modifie aucune donnée."
        : "The UI shows the new state. Replaying a trace does not change any data.",
    ],
  ];
  return (
    <section className="architecture">
      <h1>
        Architecture<span>.</span>
      </h1>
      <p>
        {fr
          ? "Activez le mode développeur sur un onglet pour suivre une opération."
          : "Enable developer mode on a lab tab to follow an operation."}
      </p>
      <div className="grid gap-6 md:grid-cols-2 mt-7">
        <div>
          {steps.map(([name, detail], i) => (
            <div key={i}>
              {i > 0 && (
                <ArrowDown className="my-2 mx-6 text-violet-400" size={18} />
              )}
              <article>
                <label>
                  0{i + 1}　/　{name}
                </label>
                <p>{detail}</p>
              </article>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <article>
            <h2>ERC-20 · CINDT</h2>
            <p>
              {fr
                ? "Créer augmente le solde A et la quantité totale. Un transfert de A vers B conserve le total."
                : "Minting increases A and the total supply. A transfer from A to B preserves the total."}
            </p>
          </article>
          <article>
            <h2>ERC-721 · INFT</h2>
            <p>
              {fr
                ? "Un identifiant correspond à un propriétaire. Le générateur produit les images SVG et les métadonnées JSON. En local, tokenURI renvoie une référence vers ce fichier."
                : "Each ID has one owner. The generator produces SVG artwork and JSON metadata. Locally, tokenURI returns a reference to that file."}
            </p>
          </article>
          <article>
            <h2>{fr ? "Deux environnements" : "Two environments"}</h2>
            <p>
              {fr
                ? "Vercel sert la simulation statique. Seul le laboratoire local exécute Solidity sur la chaîne éphémère Hardhat 31337."
                : "Vercel serves the static simulation. Only the local lab runs Solidity on ephemeral Hardhat chain 31337."}
            </p>
          </article>
          <article>
            <h2>GitHub Actions → Vercel</h2>
            <p>
              {fr
                ? "Les tests Solidity, la couverture et les parcours Playwright sont vérifiés en CI. Les prévisualisations de develop restent privées."
                : "CI checks Solidity tests, coverage and Playwright journeys. Previews from develop stay private."}
            </p>
            <a
              className="inline-block mt-4 text-violet-300 underline"
              href="https://github.com/script-owl/indigo-lab/actions"
            >
              {fr ? "Voir les exécutions" : "View runs"} ↗
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
