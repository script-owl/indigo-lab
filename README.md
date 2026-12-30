# Indigo Lab

[![CI](https://github.com/script-owl/indigo-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/script-owl/indigo-lab/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![Hardhat](https://img.shields.io/badge/Hardhat-3-yellow)
![Solidity](https://img.shields.io/badge/Solidity-0.8.30-6550cc)

Explore an ERC-20 contract with two fictional accounts. Mint 12 whole CINDT units to A, move 5 to B, and watch the balances change to 7 and 5 while the total stays at 12. Switch between English and French without losing the session.

## NFT gallery

Open [the local gallery](http://127.0.0.1:3000/nft/) after starting the frontend. Browse the artwork, open a card and move the unique edition between A and B. Filter by owner or reset the collection independently of the ERC-20 balances. Language and session state survive tab navigation.

The [generator](scripts/generate-nfts.mjs) creates eight original SVG illustrations by default. From the repository root, choose a size between 1 and 32 before starting the lab or building the export.

```sh
pnpm generate:nfts --count 8
node --test scripts/generate-nfts.test.mjs
pnpm --filter blockchain exec hardhat run scripts/check-lab.ts
```

The generated manifest in `frontend/app/collection.json` controls the active collection. Higher numbered files from an earlier larger set are preserved. IDs, names and artwork are deterministic. Commit the manifest and matching files in `frontend/public/collection` together.

Restart the local service after generation. It deploys [IndigoNFT](blockchain/contracts/IndigoNFT.sol) with the metadata URLs served by the frontend on loopback. Account A receives one token per URL, starting at ID 1. The contract stores ownership and metadata references. The images and JSON remain off-chain. The static export uses the same manifest without contacting Hardhat.

## Quick start

Use Node.js 24 and pnpm 11.25.0. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm --filter frontend dev
```

Open [Indigo Lab](http://127.0.0.1:3000). The default mode runs in browser memory. Reload to clear the session. The static production build always uses this simulation.

## Execution inspector

The ERC-20 and ERC-721 pages each keep 20 independent recordings. The NFT inspector shows the selected artwork and ownership change. Selecting a past transfer does not affect the current owner. New transfers return the NFT inspector to live mode.

Turn on Developer mode on either lab page before an operation. Select one of the last 20 actions to inspect validation, the displayed state before and after the operation, events and Solidity excerpts. Replay and the step arrows only move through an in-memory recording. Reloading clears recordings.

The browser measures elapsed time through the React update request, excluding paint. Local mode additionally reports nested Viem and RPC timings, block number, gas used and decoded receipt logs. Nested calls can overlap and should not be added together. The Solidity call diagram illustrates the code path and is not an EVM trace. The static demo only measures browser work and labels illustrative events. The Architecture page explains both paths.

## Run the Solidity version locally

Stop the previous frontend process. In one terminal, run

```sh
pnpm --filter blockchain exec hardhat run scripts/lab.ts
```

In a second terminal, start the frontend in local mode.

```powershell
# PowerShell
$env:NEXT_PUBLIC_LAB='local'
pnpm --filter frontend dev
```

On macOS or Linux, use `NEXT_PUBLIC_LAB=local pnpm --filter frontend dev`. Open the exact address above. The badge should read **Local Hardhat** in English.

The [session adapter](frontend/app/session.ts) sends requests to a [loopback service](blockchain/scripts/lab.ts) on port 8546. Viem reads the compiled ABI and interacts with [Indigo](blockchain/contracts/Indigo.sol) on an in-memory Hardhat network. Reset deploys a fresh contract. Tabs share contract state but keep separate activity logs. Stop both processes to end the session.

## Scope and limitations

CINDT has no monetary value. No wallet, secrets or public network are needed. Keep both services local. The chain ID check is a guard against mistakes, not a security boundary.

Anyone on the simulated chain can mint to themselves. At the uint256 supply limit, further positive minting fails until reset. This intentional demonstration of unrestricted issuance is covered by a regression test. The contract has not been independently audited.

## Deployment workflow

Push changes to `develop` to update the private Vercel Preview. Merge a reviewed release into `main` to update production. Both environments require Vercel authentication and serve the static simulation from `frontend/out`.

## Verification

The `verify` job runs on pushes, pull requests and manual dispatch. It checks formatting, coverage, types, lint, the static build and Chromium on desktop and mobile. CodeQL uses GitHub's default setup for Actions and JavaScript/TypeScript. It does not analyze Solidity.

To run [browser tests](frontend/e2e/demo.spec.mjs) locally, build the export and let Playwright start its own server on loopback port 4173.

```sh
pnpm --filter frontend exec playwright install chromium --only-shell
pnpm --filter frontend build
pnpm --filter frontend e2e
```

Run `pnpm test` from the root without starting either server.

| Suite | Coverage |
| --- | --- |
| [Contract behavior](blockchain/test/Indigo.t.sol) | Metadata, initial state and transfers |
| [Contract security](blockchain/test/IndigoSecurity.t.sol) | Delegation, revocation, supply limits and fuzzing |
| [Simulation](frontend/test/session.test.mjs) | Input validation, balance conservation, limits and reset |

Add Solidity tests in `blockchain/test/*.t.sol` and Node tests in `frontend/test/*.test.mjs`. CI also runs the following checks.

```sh
pnpm --filter frontend check
pnpm --filter frontend lint
pnpm --filter frontend build
```

The static output is written to `frontend/out`.

## Origins

A new edition of [Codename Indigo](https://github.com/script-owl/codename-indigo) and [Indigo ERC-20](https://github.com/script-owl/indigo-erc20). Released under the [MIT license](LICENSE).
