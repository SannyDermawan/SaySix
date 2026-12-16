# Research notes

What was checked before and while building SaySix, so the choices can be traced. Read on 16 December 2026 unless a
line says otherwise.

## Hackathon rules (Stellar Hacks: Full Orbit, DoraHacks)

- Deadline: 29 December 2026, 20:00 UTC. The DoraHacks countdown is the official clock, and the repository as it is
  at the deadline is what gets judged. Only work done during the submission period counts.
- A submission needs a public repository with the full source and a README saying what it is, who it is for and how
  to run it, including anything unfinished or mocked. It must run on Stellar testnet or mainnet, with contract IDs or
  transaction hashes. A "How to run" section or AGENTS.md with setup, environment variables (no secrets) and one demo
  command is expected. A live link and a video are optional.
- Judging: working product 30, innovation 25, market fit 25, code quality 20. Anything judges cannot confirm counts
  as not done. Ties go to the working product score.
- Disqualification: hidden or misleading content meant to sway judging (AI judges included), on-chain evidence that
  is fake or borrowed, more than one account, exposed secrets or private keys.

Where these rules and the project brief disagree, the rules win. No conflict was found.

## Versions used

| Part                      | Version        | Why                                                        |
| ------------------------- | -------------- | ---------------------------------------------------------- |
| Stellar protocol          | 30             | Live on testnet since 3 November 2026                      |
| soroban-sdk (Rust)        | 30.0.0         | The hackathon's Resources tab                              |
| stellar-cli               | 30.0.1         | Same; used to build the contract                           |
| @stellar/stellar-sdk (JS) | 17.4.0, pinned | Same; needs Node 22.12 or later                            |
| @stellar-wallets-kit/kit  | 3.0.0-beta.1   | The only V3 release on npm; it is a beta (see limitations) |
| Soroban RPC (testnet)     | 30.0.1         | Read from `getVersionInfo`                                 |

Live testnet facts read from the RPC:

- Ledgers close every 5.0 seconds on average (100 consecutive ledgers measured). The 120 second code lives for about
  24 ledgers.
- State archival: maximum entry TTL 3,110,400 ledgers (about 180 days), minimum temporary TTL 720 ledgers (about one
  hour), minimum persistent TTL 120,960 ledgers (about seven days).

## Differences from the project brief

- **The deployer key was made with the JavaScript SDK, not stellar-cli.** The cloud machine used for building reaches
  the internet through a proxy that stellar-cli cannot use, so `stellar keys generate --fund` and `stellar contract
deploy` failed to connect. `scripts/deploy.ts` does the same steps with the JS SDK: it makes a testnet-only key,
  keeps it outside the repository, funds it with Friendbot, uploads the wasm, deploys with the native XLM contract as
  the token, and extends the TTL. The contract itself is still built with stellar-cli 30.0.1.
- **TTL is extended to the network maximum** (about 180 days), above the 90 day minimum in the brief.
  `npm run verify:ttl` reads both entries back from the RPC.
- **Session codes use temporary storage with a 720 ledger TTL.** The contract does not rely on old codes
  disappearing: it checks the ledger time on every call, and a code can be reused once its session is paid,
  cancelled or expired.

## Is anyone already doing this?

Checked the hackathon's Ideas tab (its "already built" list) and web searches for six-digit or BLIK-style payments
on Stellar and Soroban. No project doing pay-by-six-digit-code with on-chain buyer approval turned up. Two gaps: the
list of builds for this hackathon is private, and the Stellar ecosystem database (lumenloop/stellar-ecosystem-db)
could not be read from the build machine, so neither was checked.

The habit itself is proven elsewhere: BLIK in Poland uses a six-digit code that is valid for two minutes, and the
payer approves in their banking app. BLIK reported about 2.9 billion transactions in 2025 across all its services
(press release, 17 February 2026:
<https://www.blik.com/en/nearly-3-bn-blik-transactions-in-2025-and-over-2-m-new-users>). That is BLIK's number and
not SaySix's. SaySix is not affiliated with BLIK.

## Design references

Linear (main), Raycast and Resend were recorded on desktop and mobile for proportions, type and motion. The notes
and recordings are internal and are not in this repository. See [DESIGN.md](../DESIGN.md) for what was taken from
them.
