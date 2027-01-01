# SaySix

**Pay a shop by saying six digits. Nothing moves until you say yes.**

SaySix is a payment app on Stellar. The buyer's phone shows a six-digit code, the shop types it into the till with the amount, and the buyer approves on their phone. No QR code, no camera and no 56-character address. A family member far away can also pay the shop with **Bayarin**, and a buyer with no wallet app can pay with a **passkey**: a fingerprint, face or screen lock.

**What that looks like:** the phone shows a code, the till types it and charges 5 XLM, the buyer picks the number the till shows and approves. In `npm run demo` the till receives exactly 5 XLM. If someone charges the same code again, the contract refuses with `CodeUsed`.

**Demo video (2:49):** https://youtu.be/xmfPmE90uLA · **Live app:** https://saysix.vercel.app · **Phone:** [/pay](https://saysix.vercel.app/pay) · **Till:** [/till](https://saysix.vercel.app/till) · **Try to cheat:** [/#cheat](https://saysix.vercel.app/#cheat) · **Proof:** [On-chain proof](#on-chain-proof) · **Contract source:** [lib.rs](contracts/saysix/src/lib.rs)

**Contracts on testnet:** XLM [`CAY5MKSB…JJNV`](https://stellar.expert/explorer/testnet/contract/CAY5MKSBQYBTGBAV3QRUQANWJNG7JW3ZST5FTNIEI3HFJUWX4Y3PJJNV) · USDC [`CBFGOJEV…SV7G`](https://stellar.expert/explorer/testnet/contract/CBFGOJEVPCG6YINJTXZDQ4VFZI2PJYZODO2V2CLZ4UU5QAD7M62WSV7G) · a paid approve: [`3bc6f0f3…fe45`](https://stellar.expert/explorer/testnet/tx/3bc6f0f3b423bc323c4796f8b3f7cce67f7e10e71d38d8ddb87441b6875cfe45)

Built for Stellar Hacks: Full Orbit. It runs on Stellar testnet with test money, has not been audited and has no real shops yet.

![The SaySix landing page: the headline "Pay with six digits." beside a window that plays a payment from code to till to approval, above the log of the real testnet run](docs/media/saysix-hero.gif)

## Contents

[What works today](#what-works-today) · [For judges](#for-judges-where-each-criterion-lives) · [Try it in 4 steps](#check-it-yourself-in-4-steps-no-money-no-keys) · [How to run](#how-to-run) · [Demo video](#demo-video) · [On-chain proof](#on-chain-proof) · [The problem](#the-problem) · [Who it is for](#who-it-is-for) · [The solution](#the-solution) · [What is new here](#what-is-new-here) · [Why not just send to an address?](#why-not-just-send-to-an-address) · [Bayarin](#bayarin-pay-a-code-from-far-away) · [How it works](#how-it-works) · [Screenshots](#screenshots) · [How Stellar is used](#how-stellar-is-used) · [Architecture](#architecture) · [Contract interface](#contract-interface) · [Deployment](#deployment) · [Safety and trust](#safety-and-trust) · [Code quality](#code-quality) · [Tests](#tests) · [Testing guide for judges](#testing-guide-for-judges) · [Limitations](#limitations) · [Business model](#business-model) · [Go-to-market](#go-to-market) · [Roadmap](#roadmap) · [Repository structure](#repository-structure)

## What works today

|                                           |                                                            |
| ----------------------------------------- | ---------------------------------------------------------- |
| Contracts live on testnet                 | 2, the same code for XLM and for Circle's testnet USDC     |
| Ways to pay                               | At the till, from far away with Bayarin, or with a passkey |
| Cheats you can try on the site            | 4, each refused by the contract                            |
| Contract tests                            | 41 of 41, including a fuzz test of random call sequences   |
| Unit tests                                | 33 of 33                                                   |
| Browser tests                             | 39 of 39, 3 of them real testnet payments                  |
| `npm run demo` against the live contracts | 21 of 21 checks                                            |
| Money the contract holds                  | None. It moves straight from buyer to shop                 |

## For judges: where each criterion lives

| Criterion            | Where it is                                                                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Working product (30) | [Live app](https://saysix.vercel.app), [demo video](https://youtu.be/xmfPmE90uLA), [How to run](#how-to-run), [On-chain proof](#on-chain-proof), [testing guide](#testing-guide-for-judges)          |
| Innovation (25)      | [What is new here](#what-is-new-here), [The solution](#the-solution), [Bayarin](#bayarin-pay-a-code-from-far-away)                                                                                   |
| Market fit (25)      | [The problem](#the-problem), [Who it is for](#who-it-is-for), [Why not just send to an address?](#why-not-just-send-to-an-address), [Business model](#business-model), [Go-to-market](#go-to-market) |
| Code quality (20)    | [Code quality](#code-quality), [Tests](#tests), [Safety and trust](#safety-and-trust), [Architecture](#architecture)                                                                                 |
| What is not done yet | [Limitations](#limitations), [Roadmap](#roadmap)                                                                                                                                                     |

## Check it yourself in 4 steps, no money, no keys

1. Open [saysix.vercel.app/pay](https://saysix.vercel.app/pay) on your phone and tap **Use a demo wallet**. A fresh
   testnet wallet is made in the browser and filled with test money in one tap: the loader ticks **Making the
   wallet**, **Adding test money** and **Ready to pay**, then shows the balance. Tap **Show my code**.
2. Open [saysix.vercel.app/till](https://saysix.vercel.app/till) on a laptop and tap **Use a demo wallet** for the
   shop. Type the six digits and an amount, and press **Charge**.
3. On the phone, pick the number the till shows, then **Approve**.
4. Press **View transaction** to see the payment on stellar.expert.

## How to run

You need Node 22.12 or later. No environment variables and no keys are needed: the demo makes its own testnet accounts
with Friendbot. One command line starts the demo against the live testnet contracts:

```bash
git clone https://github.com/SannyDermawan/SaySix && cd SaySix && npm install && npm run demo
```

Other commands:

```bash
npm install
npm run dev            # the site at http://localhost:5173, against the testnet contract
npm run demo           # the full flow and six cheats in a terminal
npm test               # unit tests
npm run test:e2e       # browser tests (after: npx playwright install chromium)
npm run test:contract  # contract tests (needs Rust)
```

`npm run deploy:testnet` deploys a fresh contract. It is for maintainers and needs Rust and stellar-cli 30.0.1.

## Demo video

<a href="https://youtu.be/xmfPmE90uLA"><img src="docs/media/video-thumbnail.jpg" alt="Demo video thumbnail: six digit tiles and the line 'This payment took six digits.'" width="100%"></a>

The video opens with 40 seconds of real news about the problems SaySix works on, with a countdown to the real demo.
Then it shows real recordings on Stellar testnet: a 5 XLM payment from the phone page to the till page with the check
number, a Bayarin payment approved from a phone that is not at the shop, the four cheats on the landing page, a 2 USDC
payment approved with a passkey, and `npm run demo` in a terminal. In the passkey part, Chrome's test authenticator
stands in for the fingerprint, and the video says so. Waits are shortened and marked on screen. The payments in the video
are [`bc431bf0…49f2`](https://stellar.expert/explorer/testnet/tx/bc431bf0d0409a42f6d589a324a740434dbba64438f4fa42056491b1266049f2) (XLM),
[`f5aa0c81…9257`](https://stellar.expert/explorer/testnet/tx/f5aa0c816e1400f3f55c3b1f7cd221013e4215b01dee08786a889af0784c9257) (Bayarin) and
[`fad1d5d1…d520`](https://stellar.expert/explorer/testnet/tx/fad1d5d150c20a7204da312eab92455e5f3a22a6f474b5e72e5d428c2e17d520) (passkey).

The app now shows the wallet step first. The video was recorded before that, and the payment flow after it is the same.

## On-chain proof

Every step in the demo is a real transaction on Stellar testnet that anyone can open.

<details>
<summary>Open the full list of testnet transactions</summary>

Every row is a real transaction on Stellar testnet. Anyone can open it.

| Action                                                                 | Proof                                                                                                                          |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Upload the contract code (24 Dec redeploy)                             | [`84ae694d…0b5e`](https://stellar.expert/explorer/testnet/tx/84ae694d1263ba9a0e8924c260fdb00c0f065ef58286888cf000cc79e3480b5e) |
| Deploy the XLM contract                                                | [`2421a95c…d1e0`](https://stellar.expert/explorer/testnet/tx/2421a95caad083508678d08fb18fb55c6f12164b1fae5c4c6750f0192780d1e0) |
| Keep it live on testnet for about 180 days                             | [`8891b016…b5a8`](https://stellar.expert/explorer/testnet/tx/8891b016a63df6a8f6357457992beb3cb8e9937bedeff7c46b6c670d986cb5a8) |
| `npm run demo`: the phone opens a code                                 | [`418f4376…ca8b`](https://stellar.expert/explorer/testnet/tx/418f437690368f900899a73921e57abd35bd006766baaa2e72bc9b432f58ca8b) |
| `npm run demo`: the till charges 5 XLM                                 | [`fc6aa613…a418`](https://stellar.expert/explorer/testnet/tx/fc6aa613d5e120c926b55117d2fc4b7cb9118c717cb9c82ffa2e57b271d9a418) |
| `npm run demo`: the phone approves, XLM moves                          | [`3bc6f0f3…fe45`](https://stellar.expert/explorer/testnet/tx/3bc6f0f3b423bc323c4796f8b3f7cce67f7e10e71d38d8ddb87441b6875cfe45) |
| `npm run demo`: the phone rejects a charge, so the code takes no other | [`ab9b5b2c…65de`](https://stellar.expert/explorer/testnet/tx/ab9b5b2c31948dfa9d03fc5c16aba9eb29cf1665178cd0f16c73fff56a0b65de) |
| `npm run demo`: a Bayarin code opens for 5 minutes                     | [`c58caaee…02ca`](https://stellar.expert/explorer/testnet/tx/c58caaee2da4652d5411530629565e66dcb731c37d8fa9f6dd80c7121edd02ca) |
| Deploy the USDC contract, same code                                    | [`490a8641…49c1`](https://stellar.expert/explorer/testnet/tx/490a8641b8be39b2e1255f09e9401d16f4d404b8a31f6d99350876ce8c8f49c1) |
| `npm run demo`: the till charges 2 USDC                                | [`f1f97944…34af`](https://stellar.expert/explorer/testnet/tx/f1f97944f1327bec5167729ba629cb2190f83cb0706056c4a69538a2cd9534af) |
| `npm run demo`: the phone approves, USDC moves                         | [`11cde753…819b`](https://stellar.expert/explorer/testnet/tx/11cde7533a11909a7862a1a98bd23ce35fd6547758d03772db7dd1ff23dc819b) |
| Passkey wallet code uploaded                                           | [`da9945b4…c87b`](https://stellar.expert/explorer/testnet/tx/da9945b499b8edc7e54e6035a5b14b836b7c8421a168bfaa83cd7cb983ccc87b) |
| `npm run demo`: a passkey wallet is deployed                           | [`07c99c32…d0be`](https://stellar.expert/explorer/testnet/tx/07c99c328013ee9e1430904e3ca7f246ff9ebdc19af08819e20c1df1fdd4d0be) |
| `npm run demo`: the passkey approves, USDC moves                       | [`37bc3bab…2e25`](https://stellar.expert/explorer/testnet/tx/37bc3babf7bbf8120bf42e43d4837350de1e6801e7f396df52a8f3bfaeec2e25) |
| Demo video: 5 XLM paid from `/pay` to `/till`                          | [`bc431bf0…49f2`](https://stellar.expert/explorer/testnet/tx/bc431bf0d0409a42f6d589a324a740434dbba64438f4fa42056491b1266049f2) |
| Demo video: Bayarin, paid from a phone not at the shop                 | [`f5aa0c81…9257`](https://stellar.expert/explorer/testnet/tx/f5aa0c816e1400f3f55c3b1f7cd221013e4215b01dee08786a889af0784c9257) |
| Demo video: 2 USDC approved with a passkey                             | [`fad1d5d1…d520`](https://stellar.expert/explorer/testnet/tx/fad1d5d150c20a7204da312eab92455e5f3a22a6f474b5e72e5d428c2e17d520) |

The contract was redeployed on 24 December 2026 to add one charge per code, 60-second codes and Bayarin. The earlier
deployments, [`CBPDTLSP…LLH6`](https://stellar.expert/explorer/testnet/contract/CBPDTLSPEMNOLX4776OQCC2D4YFBVX3XVNH3KQCC6XQ55T7MCMIZLLH6) (XLM) and
[`CD6KWGMF…B5EZ`](https://stellar.expert/explorer/testnet/contract/CD6KWGMFSOPSAT4WLQBS4D7K677AYFGGJ5T4PRMIRHJZTKNXKLNTB5EZ) (USDC), stay on testnet with their
own payments, including those in the earlier video.

The deploy and demo hashes are also in [`deployments/testnet.json`](deployments/testnet.json),
[`deployments/testnet-usdc.json`](deployments/testnet-usdc.json) and
[`deployments/testnet-passkey.json`](deployments/testnet-passkey.json), and the landing page's
**Proof** section lists them with links.

</details>

## The problem

Paying a shop in crypto today usually means one of two things. Either the shop shows a QR code and the buyer scans it,
which needs a camera, a code on display and a phone that is out and unlocked. Or someone copies a 56-character
address, which nobody does at a counter. Neither works well at a market stall, over the phone, or at a till with no
screen facing the buyer.

Scanning also depends on the hardware. If the buyer's camera is broken or will not focus, they cannot scan the shop's
code. If the code is on the buyer's phone and the shop scans it, a cracked screen or glare can hide part of the
pattern. QR codes carry error correction that can restore about 7% to 30% of a damaged code, depending on the level
chosen ([Keyence, QR code basics](https://www.keyence.com/ss/products/auto_id/codereader/basic_2d/qr.jsp)), so many
of these scans still work, but damage past that point stops the payment. Six digits need no camera on either side,
and the shop types them, so a crack only matters if the buyer cannot read the numbers themselves.

Six-digit codes that the payer approves in an app are already an everyday habit elsewhere: BLIK in Poland reported
about 2.9 billion transactions in 2025
([BLIK press release, 17 February 2026](https://www.blik.com/en/nearly-3-bn-blik-transactions-in-2025-and-over-2-m-new-users)).
That is BLIK's figure, not ours, and SaySix has no link to BLIK.

### In the news

These are the stories shown in the first 40 seconds of the demo video. None of them is about SaySix.

| Story                                                                                                                                                                     | The problem it reports                                                                                                                                          | How SaySix answers it                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [Katadata, 16 October 2025](https://katadata.co.id/digital/fintech/68efdcb9e8f66/viral-pedagang-di-bandung-jadi-korban-penipuan-qris-palsu-ini-ciri-cirinya) (Indonesian) | Merchants in Bandung suspect someone stuck fake QRIS codes over their real ones. Stall owners are estimated to have lost tens to hundreds of millions of rupiah | There is no printed code at the shop to cover. The buyer reads out six digits that last one minute |
| [Which?, 25 June 2025](https://www.which.co.uk/news/article/quishing-scams-warning-how-to-spot-and-avoid-dodgy-qr-codes-asYsH0h6jjP1)                                     | £3.5m was lost to QR code scams in the UK in a year, according to Action Fraud data                                                                             | The buyer scans nothing, and checks the amount and the till's number before approving              |
| [World Bank Blogs, 1 July 2026](https://blogs.worldbank.org/en/psd/cutting-the-cost-of-sending-money-home--fast-payment-systems--di)                                      | Sending money home costs around 4% on average for digital services and around 7% for cash-based ones                                                            | With Bayarin, family far away pays the shop directly, with no cash-out step                        |
| [NBC News, 4 January 2025](https://www.nbcnews.com/business/business-news/fight-credit-card-swipe-fees-enters-new-year-no-end-sight-rcna184729)                           | A restaurant owner says 3% of all sales goes to credit card processing                                                                                          | The plan is a 0.25% fee for the shop. The testnet version takes no fee                             |

## Who it is for

SaySix is for a payment where the buyer already holds money on Stellar and showing a QR code is awkward:

- **A counter or market stall** with no screen facing the buyer. The buyer reads out six digits and the shop types
  them.
- **An order by phone or a courier at the door.** Six digits can be said out loud. A QR code or a 56-character
  address cannot.
- **People who keep dollars on Stellar.** MoneyGram's app holds a USDC balance on Stellar in Colombia and
  El Salvador, with cash-out at MoneyGram's retail locations
  ([Stellar press release](https://stellar.org/press/moneygram-and-stellar-extend-partnership-to-scale-real-world-stablecoin-utility-globally)).
  SaySix is a way to spend a balance like that at a shop without cashing it out first.

**Cost.** Card payments typically cost a business 1.5% to 3.5% of each sale
([NerdWallet, updated 6 March 2026](https://www.nerdwallet.com/article/small-business/credit-card-processing-fees)).
On testnet today the shop receives exactly the amount it charged, and the buyer pays the network fee. The planned
mainnet version takes a 0.25% fee from the shop; see [Business model](#business-model). In the
`npm run demo` run on 18 December 2026, the till received exactly 5 XLM, and the network fee for the buyer's approval,
the step that moved the money, was 0.0011366 XLM. In the USDC part of the same run, the till received exactly 2 USDC,
and the buyer's USDC went down by exactly 2, because the network fee is paid in XLM.

**Where it does not try to compete.** In Indonesia, QRIS has been free for micro merchants on payments up to
Rp500,000 since 1 October 2026, and free for other merchants up to Rp100,000
([Bank Indonesia](https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-QRIS.aspx)). SaySix is not
cheaper than that for local rupiah payments. It is for money that already lives on Stellar.

**What is not proven yet.** No shop has used SaySix, and both deployments are on testnet only. The contract takes any
SEP-41 token, set once at deploy, so the USDC version is the same code deployed a second time with Circle's testnet
USDC as its token. Real USDC would need a mainnet deployment and an audit first. The passkey wallet works on testnet,
but in this demo a throwaway testnet account in the browser pays its network fees; a real version needs a fee relayer.

## The solution

SaySix brings six-digit codes to Stellar with one Soroban contract and no server.

| Problem                                       | How SaySix handles it                                                                                                              |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| A QR code needs a camera and a screen         | The buyer reads out six digits and the till types them in                                                                          |
| A Stellar address is 56 characters            | A code that lasts 60 seconds stands in for the address                                                                             |
| A public code could be abused                 | The code alone moves nothing. Only the payer's signature on `approve` does                                                         |
| The shop could swap the charge after you look | `approve` must carry the exact `charge_id` the phone showed, or the contract refuses with `ChargeMismatch`                         |
| The same charge could be paid twice           | The second `approve` is refused with `AlreadyPaid`                                                                                 |
| A charge could be approved much later         | After 60 seconds of ledger time, `approve` is refused with `ApprovalExpired`                                                       |
| Money could get stuck in a contract           | The contract moves the token (XLM or USDC) straight from payer to shop and never holds any. The tests check its balance stays zero |
| The buyer has no wallet app                   | **Pay with a passkey** makes a small wallet contract that only the device's passkey can approve                                    |
| Someone sends a prank charge to a live code   | A code takes **one charge only**. After the buyer rejects it, any new charge fails with `CodeUsed`                                 |
| A buyer approves the wrong charge in a hurry  | The phone asks **which number the till shows**, and Approve stays off until the buyer picks it                                     |
| The shop name could be made up                | The phone marks it **Shop name not verified**                                                                                      |
| The person paying is not at the shop          | **Bayarin**: a 5-minute code that family far away can approve; see [Bayarin](#bayarin-pay-a-code-from-far-away)                    |

## What is new here

Six-digit payment codes that you approve in an app are already a habit in Poland with BLIK, inside banking apps.
SaySix brings the idea to Stellar with a public contract instead of a server, and adds:

- **Bayarin:** the person who pays does not have to be at the shop.
- **One charge per code:** once the buyer rejects a prank charge, that code is closed and no other charge can follow.
- **A check number:** Approve stays off until the buyer picks the number the till shows.

**SaySix is not a wallet.** It is a payment flow that works with Stellar wallets: **Connect wallet** links a wallet app
through Stellar Wallets Kit. **Use a demo wallet** exists only so anyone can try it on testnet with no setup, and
**Pay with a passkey** is for buyers with no wallet app. Wallet apps are how SaySix plans to reach buyers, through the
open TypeScript client; see [Business model](#business-model).

## Why not just send to an address?

If you already have the shop's address and there is no hurry, a normal wallet transfer is easier, and SaySix does not
replace it. A till is a different job:

- **An address cannot be read out.** A Stellar address is 56 characters. The usual fix is a QR code, and a printed one
  can be covered by a fake sticker. Six digits that last one minute can be said out loud, and there is nothing printed
  to cover.
- **The shop sets the amount.** The till types the amount, and the buyer only checks it and approves, instead of typing
  both an address and an amount. A payment request QR code can also carry the amount, so this is not new on its own.
  The difference is that nothing has to be scanned or displayed.
- **The till sees that this exact charge is paid.** The contract marks the charge Paid, so the shop does not have to
  match an incoming transfer to the customer in front of it.
- **With Bayarin the payer never needs the shop's address.** The payer far away sends six digits by chat to a
  relative at the shop, the shop charges them, and the payer approves on their own phone.

## Bayarin: pay a code from far away

Bayarin lets a family member far away pay at a shop back home, like a migrant worker abroad paying for a parent's groceries.

1. The payer opens a SaySix code on their own phone. A Bayarin code lasts 5 minutes instead of the usual 1 minute.
2. They send the six digits by chat to their relative at the shop.
3. The shop types the code and charges.
4. The payer approves on their phone.

The money moves from the payer's Stellar balance straight to the shop in one transaction. Nobody has to send money first and then cash it out.

**Why it matters.** The World Bank puts the global average cost of sending US$200 home at [6.36 percent in Q3 2025](https://remittanceprices.worldbank.org/sites/default/files/2026-04/RPW_main_report_and_annex_Q325.pdf). The same report gives 5.13 percent for sending to Indonesia, and a UN and G20 target of 3 percent by 2030.

**Safety.** A code sent by chat could be seen by other people. Seeing it does not move money. Money moves only if the payer approves on their own phone, and each code accepts only one charge.

**Honest limits.** This runs on Stellar testnet only. It has no real users and has not been audited. A real payment across borders on mainnet would also need licensed on and off ramps (Stellar anchors) and must follow local rules in each country. SaySix never holds money.

## How it works

![The How it works section: a 3D phone showing a charge waiting for approval next to a card terminal, beside the four steps](docs/media/how-it-works.png)

1. **The phone opens a code.** `open(payer, code)` reserves a random six-digit code for 60 seconds, or `open_remote` for 300 seconds with Bayarin.
2. **The till charges it.** `charge(merchant, code, amount, label, reference)` attaches one charge to the code and
   returns a `charge_id`, a hash over the contract, code, payer, merchant, amount, label, reference and ledger.
3. **Both screens show the same match mark**, a shape and a number derived from the `charge_id`. If they match, both
   sides are looking at the same charge.
4. **The phone approves.** `approve(payer, code, charge_id)` must be signed by the payer and must carry the exact
   `charge_id` the phone showed, within 60 seconds of the charge. Only then does the contract call the token (XLM or USDC)
   to move the amount from the payer to the merchant. The phone can also `reject` the charge or `cancel` the code.

```mermaid
sequenceDiagram
    participant Phone as Buyer's phone (/pay)
    participant C as SaySix contract
    participant Till as Shop's till (/till)
    participant Token as Token contract (XLM or USDC)
    Phone->>C: open(payer, code)
    Note over Phone,Till: The buyer reads out the six digits
    Till->>C: charge(merchant, code, amount, label, reference)
    C-->>Till: charge_id
    Phone->>C: session(code)
    C-->>Phone: shop name, amount, charge_id
    Note over Phone,Till: Both screens show the same match mark
    Phone->>C: approve(payer, code, charge_id)
    C->>Token: transfer(payer, merchant, amount)
    Till->>C: session(code)
    C-->>Till: Paid
```

The phone and the till never talk to each other. Each one only talks to the contract, and the contract decides. All
time limits are checked against ledger time.

## Screenshots

| Landing page                                                                        | Live demo on testnet                                                                                                              |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/media/screens/landing.jpg" alt="The landing page hero" width="100%"> | <img src="docs/media/screens/live-demo.jpg" alt="The live demo: a phone and a till paying on testnet on one screen" width="100%"> |
| "Pay with six digits." and the payment flow at a glance                             | Two test wallets, the real contract, one payment                                                                                  |

| Try to cheat                                                                                                                                                                              | Proof                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| <img src="docs/media/screens/try-to-cheat.jpg" alt="All four cheats refused by the live contract: swap the charge, pay twice, approve too late, charge the same code again" width="100%"> | <img src="docs/media/screens/proof.jpg" alt="The list of every testnet transaction behind the demo" width="100%"> |
| Each button sets up a real code and asks the live contract to accept a cheat                                                                                                              | Every testnet transaction behind the demo, each linked to the explorer                                            |

**Till (shop, laptop) and Pay (buyer, phone), on a first visit.** Each side picks a wallet first: Connect wallet or
Use a demo wallet, and on the phone also Pay with a passkey. Then the shop types the amount, its name and the buyer's
six digits, and the phone shows a code, then the charge to check and approve.

<img src="docs/media/screens/till-and-pay.jpg" alt="The till page on a laptop and the pay page on a phone, each asking to pick a wallet first" width="100%">

## How Stellar is used

- **Soroban contract:** one contract holds the codes and charges, checks every rule, and moves the token from payer to shop inside `approve`. It has no admin and never holds money.
- **Tokens:** native XLM and Circle's testnet USDC, through their Stellar Asset Contracts, with the same contract code deployed twice.
- **Passkeys:** a small Soroban custom account checks WebAuthn P-256 signatures, so a buyer can pay with a fingerprint, face or screen lock. It is custom and does one job in about 170 lines with comments, with no dependency beyond soroban-sdk: it stores one passkey's public key and checks one WebAuthn P-256 signature over the exact authorization. Each check in it has its own test among its 11 contract tests here. It is not audited, and a mainnet version should use an audited smart account library instead.
- **Wallets:** **Connect wallet** works with Stellar wallet apps through Stellar Wallets Kit.
- **Friendbot and the testnet exchange:** the demo wallet is funded by Friendbot and buys test USDC on the testnet exchange.

## Architecture

```mermaid
flowchart LR
    subgraph Site["Static site on Vercel, no backend"]
        Pay["/pay<br>buyer's phone"]
        Till["/till<br>shop's laptop"]
        Landing["Landing page<br>live demo, cheats, proof"]
    end
    Client["packages/client<br>one TypeScript client"]
    Demo["scripts/demo.ts<br>npm run demo"]
    RPC["Stellar testnet RPC"]
    Contract["SaySix contract<br>Soroban, Rust"]
    Token["Token contract<br>XLM or USDC"]
    Wallet["Passkey wallet<br>optional, Soroban custom account"]
    Pay --> Client
    Till --> Client
    Landing --> Client
    Demo --> Client
    Client --> RPC --> Contract --> Token
    Contract -. "require_auth checks the passkey" .-> Wallet
```

There is no server, database, API key or login. The pages and the demo script use the same client, which builds,
simulates, signs and sends each call over Stellar RPC.

## Contract interface

The buyer signs `open`, `approve`, `reject` and `cancel`. The shop signs `charge`.

<details>
<summary>Open every contract function</summary>

| Function                                                         | Who signs | What it does                                                                    |
| ---------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------- |
| `open(payer, code) -> u64`                                       | Payer     | Reserves the code for 60 seconds and returns when it stops taking charges       |
| `open_remote(payer, code) -> u64`                                | Payer     | Bayarin: reserves the code for 300 seconds, so someone far away can approve     |
| `charge(merchant, code, amount, label, reference) -> BytesN<32>` | Merchant  | Attaches one charge to an open code and returns its `charge_id`                 |
| `approve(payer, code, charge_id)`                                | Payer     | Within 60 seconds of the charge, moves the amount from payer to merchant        |
| `reject(payer, code)`                                            | Payer     | Refuses the waiting charge and closes the code. It takes no other charge        |
| `cancel(payer, code)`                                            | Payer     | Closes the code. Nothing can be charged or paid on it afterwards                |
| `session(code)`                                                  | Nobody    | Reads a code's state (Open, Charged, Paid, Cancelled or Expired) at ledger time |
| `token()`                                                        | Nobody    | The token set at deploy time: native XLM or Circle's testnet USDC               |

Every change emits an event under the `saysix` topic: `opened`, `charged`, `rejected`, `cancelled` and `paid`. Errors
are typed, from `CodeOutOfRange` to `InsufficientBalance`, so the app can say exactly why a step was refused.

</details>

## Deployment

Two contracts on Stellar testnet, with no admin and no upgrade function.

<details>
<summary>Open contract addresses, hashes and deploy transactions</summary>

| Field               | Value                                                                                                                                                                                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Live app            | <https://saysix.vercel.app> · phone: [/pay](https://saysix.vercel.app/pay) · shop: [/till](https://saysix.vercel.app/till)                                                                                                                                                                                                           |
| Demo video          | <https://youtu.be/xmfPmE90uLA> (2 min 49 s)                                                                                                                                                                                                                                                                                          |
| XLM contract        | [`CAY5MKSBQYBTGBAV3QRUQANWJNG7JW3ZST5FTNIEI3HFJUWX4Y3PJJNV`](https://stellar.expert/explorer/testnet/contract/CAY5MKSBQYBTGBAV3QRUQANWJNG7JW3ZST5FTNIEI3HFJUWX4Y3PJJNV)                                                                                                                                                              |
| USDC contract       | [`CBFGOJEVPCG6YINJTXZDQ4VFZI2PJYZODO2V2CLZ4UU5QAD7M62WSV7G`](https://stellar.expert/explorer/testnet/contract/CBFGOJEVPCG6YINJTXZDQ4VFZI2PJYZODO2V2CLZ4UU5QAD7M62WSV7G), paid in Circle's testnet USDC, [`CBIELTK6…DAMA`](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA) |
| Network             | Stellar testnet, protocol 30                                                                                                                                                                                                                                                                                                         |
| Token               | Native XLM through its Stellar Asset Contract, [`CDLZFC3S…CYSC`](https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC)                                                                                                                                                          |
| Wasm hash           | `eb892a32b3d3c5183170f6522757261ee268f21e28adf0f8e2b8e08f7fae1174`                                                                                                                                                                                                                                                                   |
| Deploy tx           | [`2421a95c…d1e0`](https://stellar.expert/explorer/testnet/tx/2421a95caad083508678d08fb18fb55c6f12164b1fae5c4c6750f0192780d1e0), 24 December 2026, 15:52 UTC                                                                                                                                                                          |
| Contract SDK        | Rust, soroban-sdk 30                                                                                                                                                                                                                                                                                                                 |
| Admin               | None. No admin, no upgrade function, and the contract never holds money                                                                                                                                                                                                                                                              |
| Passkey wallet code | Wasm hash `786a807bc1416a1138fb01682871952bc989152a81940f9de08be6d7119a0651`, uploaded in [`da9945b4…c87b`](https://stellar.expert/explorer/testnet/tx/da9945b499b8edc7e54e6035a5b14b836b7c8421a168bfaa83cd7cb983ccc87b). Each buyer's wallet is deployed from it with their own passkey's public key                                |
| Record files        | [`deployments/testnet.json`](deployments/testnet.json) (XLM), [`deployments/testnet-usdc.json`](deployments/testnet-usdc.json) (USDC), [`deployments/testnet-passkey.json`](deployments/testnet-passkey.json) (passkey wallet)                                                                                                       |

</details>

## Safety and trust

- The payer signs every step on their code (`open`, `approve`, `reject`, `cancel`) and the merchant signs `charge`,
  checked with `require_auth` in the contract.
- `charge_id` binds an approval to one exact charge: contract, code, payer, merchant, amount, label, reference and
  ledger. Change any of them and the approval is refused.
- One charge per code at a time, and a paid charge cannot be paid again.
- No admin, no upgrade function, no fee, and the contract never holds a balance.
- The code is public by design. Someone who overhears it can send a charge, but cannot make it move money.
- A passkey wallet approves only a WebAuthn answer from its own passkey, over the exact authorization the contract
  asked for, with the user-present flag set. Its 11 contract tests try another key, another payload, a tampered
  answer, a creation answer instead of a sign-in answer, a high-S signature and a contract-deploy request.

## Code quality

- **Tests:** 41 contract tests, including a fuzz test of random call sequences, 33 unit tests and 39 browser tests, 3 of them real testnet payments, plus `npm run demo`
  with 21 checks against the live contracts. CI on GitHub runs format, lint, typecheck, unit and contract tests.
- **No admin, no upgrade:** the contract has no admin and no upgrade function, and it never holds money.
- **Open source** under the MIT license.

## Tests

| Command                          | What it checks                                                                                                                                        | Last result    |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `npm run test:contract`          | 28 SaySix tests, a randomized property test, a fuzz test of random call sequences, and 11 passkey wallet tests (needs Rust)                           | 41 of 41 pass  |
| `npm test`                       | Client and web unit tests                                                                                                                             | 33 of 33 pass  |
| `npm run demo`                   | The full flow and six cheats in XLM, a Bayarin code, the same payment in USDC, then USDC from a passkey wallet, on testnet                            | 21 of 21 pass  |
| `npm run verify:ttl`             | Instance and code TTL on testnet                                                                                                                      | about 180 days |
| `npm run test:e2e`               | The landing page, `/pay`, `/till` and the wallet step (first visit, return visit, slow and failed faucet, low balance), desktop and phone, no network | 36 of 36 pass  |
| `SAYSIX_LIVE=1 npm run test:e2e` | Also pays 5 XLM through the landing page, and 2 USDC from `/pay` to `/till` twice: once with the browser wallet, once with a passkey                  | 3 of 3 pass    |

The browser tests need Chromium once: `npx playwright install chromium`. Add
`E2E_BASE_URL=https://saysix.vercel.app` to run them against the live site instead of a local build.
The passkey test uses Chrome's virtual authenticator, which makes a real P-256 passkey and signs real WebAuthn
answers; the wallet contract checks them on chain.

The contract tests cover expiry at exactly 60 and 300 seconds, one charge per code, a swapped `charge_id`, paying twice, someone other
than the payer approving, reusing codes, and the property that balances only change on a successful approve, by
exactly the amount, with the contract's own balance always zero.

## Testing guide for judges

Run the whole flow from a clone, with Node only: no Rust, wallet, `.env` or real money.

<details>
<summary>Open the step-by-step guide</summary>

1. Clone and install as in [How to run](#how-to-run).
2. `npm run demo` makes two Friendbot accounts, pays 5 XLM from one to the other with a six-digit code, then tries
   six ways to cheat and shows the contract refusing each, and opens a 5-minute Bayarin code. It prints PASS or FAIL per check and an explorer link per
   transaction. It takes about three minutes, most of it waiting for a charge to expire; `npm run demo -- --quick`
   skips that wait. It then pays 2 USDC the same way, and 2 USDC more from a passkey wallet.
3. `npm run dev` and open <http://localhost:5173>, or use <https://saysix.vercel.app>. Press **Try it live** in the
   hero to run a real testnet payment between the phone and the till on one screen, or open `/pay` on a phone and
   `/till` on a laptop to pay between two devices. Further down, **Try to cheat** runs four cheats against the live
   contract from the page, and **Proof** lists every testnet transaction behind the demo.
4. On `/pay`, the buyer first picks **Connect wallet**, **Use a demo wallet** (testnet only) or **Pay with a
   passkey**. **Use a demo wallet** makes a fresh testnet wallet in the browser and fills it with test money in one
   tap, with a loader that ticks **Making the wallet**, **Adding test money** and **Ready to pay**, then shows the
   balance. Then press **Show my code**. **Pay with a passkey** pays with your device's fingerprint, face or screen
   lock instead.
5. On `/till`, the shop first picks **Connect wallet** or **Use a demo wallet**, because that is where the money
   arrives and it signs each charge. Then type the code and the amount, and press **Charge**.

The six cheats in `npm run demo`, each checked against the live contract:

| Cheat                                                  | The contract answers |
| ------------------------------------------------------ | -------------------- |
| Pay the same charge twice                              | `AlreadyPaid`        |
| Approve a charge with a different ID                   | `ChargeMismatch`     |
| Someone other than the payer approves                  | `NotPayer`           |
| Take a code that is still live                         | `CodeInUse`          |
| Approve after 60 seconds                               | `ApprovalExpired`    |
| Charge the same code again after the phone rejected it | `CodeUsed`           |

The script then checks that no cheat moved any XLM beyond network fees.

</details>

## Limitations

- Testnet only, with test XLM and test USDC that have no value. Not audited.
- The 0.25% fee, the fee relayer and SaySix Pro are a plan. Nothing charges a fee today.
- The shop name on a charge is whatever the till typed. It is not verified, and the phone says so.
- Someone who sees or guesses a live code can still send its first charge. It only moves money if the buyer picks the
  till's number and approves, and after the buyer rejects it the code takes no other charge.
- Bayarin is testnet only. A real payment across borders would also need licensed Stellar anchors and local rules.
- Both sides need a little XLM for network fees, also when paying in USDC.
- With a passkey, a throwaway testnet account made in the browser pays the network fees and tops the wallet up with
  test money. A real version needs a fee relayer, and recovery if the device is lost. The passkey wallet is new code
  and has not been audited.
- The passkey is tied to the site's domain and the wallet's address is kept in that browser. Clearing site data
  forgets the wallet, though the passkey stays on the device.
- To take or pay USDC, a classic Stellar account needs a USDC trustline. The demo wallet adds one for you, and on
  the phone it also buys 20 test USDC on the testnet exchange with free Friendbot XLM. A wallet app needs its own
  trustline; the till checks for it before charging.
- A code opened in USDC can only be charged in USDC, and the same for XLM, because they are two separate contracts.
  The till says so if the currencies do not match.
- The demo wallet is a testnet key kept in that browser. It is for trying SaySix, not for real funds, and it is
  offered on testnet only. **Connect wallet** uses a wallet app through Stellar Wallets Kit, which is still a beta
  (3.0.0-beta.1).
- The contracts are built with stellar-cli 30.0.1, then uploaded and deployed with the Stellar JavaScript SDK; see
  [docs/RESEARCH.md](docs/RESEARCH.md).

## Business model

A plan, not a running business: buyers pay nothing extra, and shops would pay 0.25% per payment, at most US$0.50. The testnet contract takes no fee.

<details>
<summary>Open the full plan: prices, fee and what it could add up to</summary>

This is a plan, not a running business. No shop uses SaySix yet, and the testnet contract takes no fee.

| Who            | Pays                                   | What they get                                                                                                      |
| -------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Buyer          | Nothing beyond the price               | Pays from a Stellar balance with six digits. A fee relayer covers the network fee, so no XLM is needed             |
| Shop           | **0.25% per payment**, at most US$0.50 | Takes USDC with no card terminal and no camera. Network fees are included. 0.15% for shops above US$20,000 a month |
| Shop, optional | **SaySix Pro, US$9 a month**           | A verified shop name on the phone, tills for several staff, sales export and refunds on record                     |
| Wallet apps    | Nothing                                | A ready "pay at a shop" feature through the open TypeScript client. Wallets are how SaySix reaches buyers          |

**How the fee would work.** On mainnet the contract would split each payment inside the buyer's `approve`: 99.75% to
the shop and 0.25% to SaySix, in the same transaction. The rate is fixed when the contract is deployed, there is still
no admin who could raise it, the contract still never holds money, and the phone shows the fee before the buyer says
yes. A fee relayer, for example one built on [OpenZeppelin's fee abstraction for Stellar](https://docs.openzeppelin.com/stellar-contracts/fee-abstraction),
pays the network fee out of that 0.25%, so neither side needs XLM.

**Why shops would pay it.** Cards typically cost a business 1.5% to 3.5% of each sale (NerdWallet, above). A small shop
taking 300 payments of US$10 a month, US$3,000 in all, would pay SaySix US$7.50 instead of US$75 at a 2.5% card rate.
A payment above US$200 hits the US$0.50 cap.

**What it could add up to.** 1,000 shops like that would move US$3 million a month and pay about US$7,500 in fees,
plus about US$1,800 if one in five took Pro. These are targets to show scale, not tested projections.

**Later, not counted.** Referring shops that want local cash to licensed Stellar anchors. No anchor has been asked yet.

</details>

## Go-to-market

The plan starts with one wallet partner in Colombia and El Salvador, then the shops near its users.

<details>
<summary>Open the full plan: phases, measures and risks</summary>

**First market: Colombia and El Salvador.** MoneyGram's app keeps a USDC balance on Stellar there, with cash-out at
MoneyGram locations ([Stellar press release](https://stellar.org/press/moneygram-and-stellar-extend-partnership-to-scale-real-world-stablecoin-utility-globally)).
The release describes receiving, holding and cashing out dollars, not paying at a shop. SaySix would let that balance
be spent at a counter, by phone or to a courier without cashing it out first.

**Wallets first, then shops.** A shop only signs up when its buyers can pay, so SaySix starts with a wallet that already
has users. The phone side is one TypeScript client, so a wallet can add "Pay with six digits" without new
infrastructure. Shops near that wallet's users then get the till for free and pay only per payment.

| Phase            | When                  | What                                                                                                                                                    | How we know it worked                                         |
| ---------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 0. Built         | December 2026         | Contract, till, phone page, USDC and passkey payments on testnet, open source, tests and demo                                                           | Done: demo 21 of 21, browser tests 39 of 39                   |
| 1. Mainnet-ready | January to March 2027 | Independent audit, the 0.25% fee in the contract, fee relayer, verified shop names, passkey recovery. Apply to the Stellar Community Fund for the audit | An audit report, and the relayer running on testnet           |
| 2. Pilot         | April to June 2027    | One wallet partner and 20 shops in one city, couriers and phone orders included                                                                         | Payments per shop each week, shops still active after 30 days |
| 3. Grow          | July to December 2027 | Open Pro, add a second wallet and a second country                                                                                                      | Paying shops, cost to sign up a shop                          |

**What we will measure.** Time from showing the code to paid, compared with scanning a QR code. Payments per shop each
week. How many shops still use SaySix after 30 days. How many payments fail, and why.

**Risks.** Buyers without a wallet: start through a wallet partner, and offer passkeys for people with no wallet app.
Payment rules: SaySix never holds money, and cash-out goes through licensed anchors. No audit yet: nothing goes to
mainnet before one.

</details>

## Roadmap

Done during the hackathon:

- The contract with open, charge, approve, reject and cancel, deployed on testnet with no admin.
- A second deployment of the same code for Circle's testnet USDC, with a USDC or XLM choice on `/pay` and `/till`.
- A passkey wallet contract on testnet, with **Pay with a passkey** on `/pay`.
- One charge per code, a check number the buyer must pick before approving, and a Shop name not verified badge.
- Bayarin: a 5-minute code that family far away can approve, with a WhatsApp link on `/pay`.
- One TypeScript client shared by the site and the demo script.
- The landing page with a live payment, four live cheats and a proof list, plus `/pay` and `/till` for two devices.
- `npm run demo`, contract, unit and browser tests, and the demo video.

Next, by phase (see [Go-to-market](#go-to-market)):

- **January to March 2027:** an independent audit; the 0.25% fee in the contract, fixed at deploy and shown on the
  phone; a fee relayer, so a buyer needs no XLM, also with a passkey; a verified shop name, so the phone can tell a
  real shop from a typed label; passkey recovery, such as a second passkey or a recovery key.
- **April to June 2027:** a pilot with one wallet partner and 20 shops in one city in Colombia or El Salvador.
- **July to December 2027:** SaySix Pro for shops, a second wallet and a second country, and stable wallet app support
  once Stellar Wallets Kit leaves beta.

## Repository structure

The contract, the TypeScript client, the web app and the demo script.

<details>
<summary>Open the folder list</summary>

| Path                        | What it is                                                                    |
| --------------------------- | ----------------------------------------------------------------------------- |
| `contracts/saysix`          | The Soroban contract (Rust, soroban-sdk 30) and its tests                     |
| `contracts/passkey-account` | The passkey wallet: a custom account that checks WebAuthn signatures          |
| `packages/client`           | One TypeScript client used by the demo script and every page                  |
| `apps/web`                  | The static site: landing page, `/pay` (phone) and `/till` (shop)              |
| `scripts/demo.ts`           | `npm run demo`                                                                |
| `scripts/deploy.ts`         | `npm run deploy:testnet`, for maintainers (needs Rust and stellar-cli 30.0.1) |
| `scripts/verify-ttl.ts`     | `npm run verify:ttl`, checks the contract will stay live on testnet           |
| `deployments/testnet.json`  | Contract ID, wasm hash and the transactions above                             |
| `docs/`                     | Research notes, plus the screenshots and media in this README                 |

</details>

## More

- [AGENTS.md](AGENTS.md): setup, commands and conventions for anyone (or any coding agent) working on the code.
- [DESIGN.md](DESIGN.md): tokens, type, motion and every screen state.
- [docs/RESEARCH.md](docs/RESEARCH.md): hackathon rules, versions and what was checked.

## License

MIT. See [LICENSE](LICENSE).

<div align="center"><sub>Built for Stellar Hacks: Full Orbit, on Stellar testnet.</sub></div>
