# Indigo Lab

[![CI](https://github.com/script-owl/indigo-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/script-owl/indigo-lab/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![Hardhat](https://img.shields.io/badge/Hardhat-3-yellow)
![Solidity](https://img.shields.io/badge/Solidity-0.8.30-6550cc)

Explore an ERC-20 contract with two fictional accounts. Mint 12 whole CINDT units to A, move 5 to B, and watch the balances change to 7 and 5 while the total stays at 12. Switch between English and French without losing the session.

## Quick start

Use Node.js 24 and pnpm 11.25.0. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm --filter frontend dev
```

Open [Indigo Lab](http://127.0.0.1:3000). The default mode runs in browser memory. Reload to clear the session. The static production build always uses this simulation.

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
