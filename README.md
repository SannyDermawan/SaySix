# SaySix

**Pay with six digits.** The buyer's phone shows a six-digit code, the shop types it into the till with the amount,
the buyer approves on their phone, and the XLM moves on Stellar. No QR code, no address, and nothing moves until the
buyer says yes.

![The SaySix landing page: the headline "Pay with six digits." beside a window that plays a payment from code to till to approval, above the log of the real testnet run](docs/media/saysix-hero.gif)

- **Contract on testnet:** [`CBPDTLSPEMNOLX4776OQCC2D4YFBVX3XVNH3KQCC6XQ55T7MCMIZLLH6`](https://stellar.expert/explorer/testnet/contract/CBPDTLSPEMNOLX4776OQCC2D4YFBVX3XVNH3KQCC6XQ55T7MCMIZLLH6)
- **A real payment made by `npm run demo`:**
  [open a code](https://stellar.expert/explorer/testnet/tx/0db3a7395aa050e6f39c5ff48b1580e2c8eb9518a00a4e718f65eb781449678f) ·
  [charge 5 XLM](https://stellar.expert/explorer/testnet/tx/5fcc2da5d19673eda362779df41348186790007f9a1f71b939d189ef465d1def) ·
  [approve, XLM moves](https://stellar.expert/explorer/testnet/tx/4f5a8e5437591c243720496e7a253ca7365f9117d35e8681c3e99badb4128a92)
- **Live site:** <https://saysix.vercel.app> · phone: [/pay](https://saysix.vercel.app/pay) · shop: [/till](https://saysix.vercel.app/till)

## For judges

You need Node 22.12 or later and an internet connection. No Rust, wallet, `.env` or real money.

1. `git clone https://github.com/SannyDermawan/SaySix && cd SaySix && npm install`
2. `npm run demo` makes two Friendbot accounts, pays 5 XLM from one to the other with a six-digit code, then tries
   five ways to cheat and shows the contract refusing each. It prints PASS or FAIL per check and an explorer link per
   transaction. It takes about two minutes, most of it waiting for a charge to expire; `npm run demo -- --quick`
   skips that wait.
3. `npm run dev` and open <http://localhost:5173>. Press **Try it live** in the hero to run a real testnet payment
   between the phone and the till on one screen, or open `/pay` on a phone and `/till` on a laptop to pay between two
   devices. Further down, **Try to cheat** runs three cheats against the live contract from the page, and **Proof**
   lists every testnet transaction behind the demo.

## Who it is for

Small shops and market stalls that want to take a Stellar payment at a counter, and buyers who don't want to scan a
QR code or read out a long address. Six-digit codes that the payer approves in an app are already an everyday habit
elsewhere: BLIK in Poland reported about 2.9 billion transactions in 2025
([BLIK press release, 17 February 2026](https://www.blik.com/en/nearly-3-bn-blik-transactions-in-2025-and-over-2-m-new-users)).
That is BLIK's figure, not ours, and SaySix has no link to BLIK.

## How it works

![The How it works section: a 3D phone showing a charge waiting for approval next to a card terminal, beside the four steps](docs/media/how-it-works.png)

1. **The phone opens a code.** `open(payer, code)` reserves a random six-digit code for 120 seconds.
2. **The till charges it.** `charge(merchant, code, amount, label, reference)` attaches one charge to the code and
   returns a `charge_id`, a hash over the contract, code, payer, merchant, amount, label, reference and ledger.
3. **Both screens show the same match mark**, a shape and a number derived from the `charge_id`. If they match, both
   sides are looking at the same charge.
4. **The phone approves.** `approve(payer, code, charge_id)` must be signed by the payer and must carry the exact
   `charge_id` the phone showed, within 60 seconds of the charge. Only then does the contract call the XLM token to
   move the amount from the payer to the merchant. The phone can also `reject` or `cancel`.

The code is public by design. What keeps the buyer safe is that nothing moves without their signature on the charge
they saw. The contract never holds money and has no admin and no upgrade function. All time limits are checked
against ledger time.

## What is in the repository

| Path                       | What it is                                                                    |
| -------------------------- | ----------------------------------------------------------------------------- |
| `contracts/saysix`         | The Soroban contract (Rust, soroban-sdk 30) and its tests                     |
| `packages/client`          | One TypeScript client used by the demo script and every page                  |
| `apps/web`                 | The static site: landing page, `/pay` (phone) and `/till` (shop)              |
| `scripts/demo.ts`          | `npm run demo`                                                                |
| `scripts/deploy.ts`        | `npm run deploy:testnet`, for maintainers (needs Rust and stellar-cli 30.0.1) |
| `scripts/verify-ttl.ts`    | `npm run verify:ttl`, checks the contract will stay live on testnet           |
| `deployments/testnet.json` | Contract ID, wasm hash and the transactions above                             |

## Tests

| Command                          | What it checks                                                                   | Last result    |
| -------------------------------- | -------------------------------------------------------------------------------- | -------------- |
| `npm run test:contract`          | 25 contract tests and a randomized property test (needs Rust)                    | 26 of 26 pass  |
| `npm test`                       | Client and web unit tests                                                        | 25 of 25 pass  |
| `npm run demo`                   | The full flow and five cheats against the live testnet contract                  | 12 of 12 pass  |
| `npm run verify:ttl`             | Instance and code TTL on testnet                                                 | about 180 days |
| `npm run test:e2e`               | The landing page, `/pay` and `/till` in a browser, desktop and phone, no network | 12 of 12 pass  |
| `SAYSIX_LIVE=1 npm run test:e2e` | Also pays 5 XLM in the browser on testnet, through the landing page              | 1 of 1 pass    |

The browser tests need Chromium once: `npx playwright install chromium`. Add
`E2E_BASE_URL=https://saysix.vercel.app` to run them against the live site instead of a local build; all 13 pass there.

The contract tests cover expiry at exactly 120 and 60 seconds, a swapped `charge_id`, paying twice, someone other
than the payer approving, reusing codes, and the property that balances only change on a successful approve, by
exactly the amount, with the contract's own balance always zero.

## Limitations

- Testnet only, with test XLM that has no value. Not audited.
- The shop name on a charge is whatever the till typed. It is not verified, and the phone says so.
- Anyone can send a charge to a code that is open. It only moves money if the phone approves it, but a prank charge
  cannot be prevented yet.
- Both sides need a little XLM for network fees.
- The browser wallet the site makes is a testnet key stored in that browser's local storage. It is for trying the
  demo, not for real funds. You can use a wallet app instead through Stellar Wallets Kit, which is still a beta
  (3.0.0-beta.1).
- The contract was deployed with the JavaScript SDK rather than stellar-cli because the build machine's network proxy
  blocks the CLI; see [docs/RESEARCH.md](docs/RESEARCH.md).

## More

- [AGENTS.md](AGENTS.md): setup, commands and conventions for anyone (or any coding agent) working on the code.
- [DESIGN.md](DESIGN.md): tokens, type, motion and every screen state.
- [docs/RESEARCH.md](docs/RESEARCH.md): hackathon rules, versions and what was checked.

MIT licensed.
