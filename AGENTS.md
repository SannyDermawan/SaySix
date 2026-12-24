# AGENTS.md

Notes for anyone, human or coding agent, working on SaySix.

## Setup

- Node 22.12 or later. `npm install` at the root installs every workspace.
- One line to run the demo: `git clone https://github.com/SannyDermawan/SaySix && cd SaySix && npm install && npm run demo`.
- No environment variables are needed. There is no `.env`, backend, database or API key. The contract ID comes from
  `deployments/testnet.json`.
- Rust and stellar-cli 30.0.1 are only needed to change or redeploy the contract.

## Commands

| Command                  | Does                                                                        |
| ------------------------ | --------------------------------------------------------------------------- |
| `npm run demo`           | Full flow and cheat checks on testnet. Add `-- --quick` to skip a 66 s wait |
| `npm run dev`            | Web app at http://localhost:5173                                            |
| `npm run build`          | Static build of the web app into `apps/web/dist`                            |
| `npm test`               | Client and web unit tests (vitest)                                          |
| `npm run test:contract`  | Contract tests (`cargo test -p saysix -p passkey-account`)                  |
| `npm run typecheck`      | TypeScript for client, scripts and web                                      |
| `npm run lint`           | ESLint                                                                      |
| `npm run format:check`   | Prettier                                                                    |
| `npm run verify:ttl`     | Checks the contract instance and code stay live for at least 90 days        |
| `npm run deploy:testnet` | Builds and deploys a new contract, then extends its TTL (maintainers)       |

Behind a corporate proxy, Node needs `NODE_USE_ENV_PROXY=1` for the network scripts to use `HTTPS_PROXY`.

## Layout

- `contracts/saysix/src/lib.rs`: the contract. Errors are numbered 1 to 16; `packages/client/src/errors.ts` must list
  the same numbers (a unit test enforces this).
- `packages/client`: the only code that talks to Stellar. Pages and scripts import from `@saysix/client`; the package
  exports its TypeScript source directly, so there is no build step.
- `apps/web`: Vite, React 19, Tailwind v4, motion. Pages in `src/pages`, landing sections in `src/sections`, flow
  state machines in `src/flows`.

## Rules that must not break

- The contract never holds funds, has no admin and no upgrade. `approve` must take the `charge_id` the buyer saw.
- Codes last 60 seconds (300 seconds for a Bayarin code), a code takes one charge, and approval is allowed for 60
  seconds after a charge, all by ledger time.
- The UI never shows "Paid" before the approve transaction is confirmed, and never mixes preview data with live data.
- Testnet only. Never commit keys; the deployer key lives in `~/.config/saysix/`, outside the repository.
- Keep UI copy plain English. Follow [DESIGN.md](DESIGN.md) for tokens and motion.
