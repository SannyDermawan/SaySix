<div align="center">

<img src="docs/media/logo.svg" alt="SaySix logo: a teal-to-blue tile with six white dots" width="88" height="88" />

<h1>SaySix</h1>

<p><strong>Pay with six digits.</strong></p>

<p>The buyer's phone shows a six-digit code. The shop types it into the till with the amount. The buyer approves on
their phone, and the money moves on Stellar, in testnet USDC or XLM. No QR code, no address, and nothing moves until the buyer says yes.
The buyer can also pay with a passkey: a fingerprint, face or screen lock, with no wallet app to install.</p>

<p>
<a href="https://saysix.vercel.app"><strong>Live app</strong></a>&nbsp;|&nbsp;
<a href="https://youtu.be/HbTuW6fHuzE"><strong>Demo video</strong></a>&nbsp;|&nbsp;
<a href="https://stellar.expert/explorer/testnet/contract/CBPDTLSPEMNOLX4776OQCC2D4YFBVX3XVNH3KQCC6XQ55T7MCMIZLLH6"><strong>Contract on stellar.expert</strong></a>&nbsp;|&nbsp;
<a href="#on-chain-proof"><strong>On-chain proof</strong></a>&nbsp;|&nbsp;
<a href="#business-model"><strong>Business model</strong></a>&nbsp;|&nbsp;
<a href="contracts/saysix/src/lib.rs"><strong>Contract source</strong></a>&nbsp;|&nbsp;
<a href="#testing-guide-for-judges"><strong>Try it in two minutes</strong></a>
</p>

<p>
<img alt="Stellar testnet" src="https://img.shields.io/badge/Stellar-testnet-1F2937?style=for-the-badge&logo=stellar&logoColor=white">
<img alt="Soroban, soroban-sdk 30" src="https://img.shields.io/badge/Soroban-soroban--sdk_30-0E7490?style=for-the-badge&logo=rust&logoColor=white">
<img alt="Contract tests 37 of 37" src="https://img.shields.io/badge/contract_tests-37%2F37-15803D?style=for-the-badge">
<img alt="Unit tests 30 of 30" src="https://img.shields.io/badge/unit_tests-30%2F30-15803D?style=for-the-badge">
<img alt="Browser tests 19 of 19" src="https://img.shields.io/badge/browser_tests-19%2F19-15803D?style=for-the-badge">
<img alt="npm run demo 19 of 19" src="https://img.shields.io/badge/npm_run_demo-19%2F19-15803D?style=for-the-badge">
<br>
<img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
<img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white">
<img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white">
<img alt="stellar-sdk 17.4" src="https://img.shields.io/badge/stellar--sdk-17.4-1F2937?style=for-the-badge">
<a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-6B7280?style=for-the-badge"></a>
</p>

</div>

![The SaySix landing page: the headline "Pay with six digits." beside a window that plays a payment from code to till to approval, above the log of the real testnet run](docs/media/saysix-hero.gif)

| Live on Stellar testnet                                                                                                                                                                                        | Tested                                                                                               | Nothing moves without a yes                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| The contract is [deployed on testnet](https://stellar.expert/explorer/testnet/contract/CBPDTLSPEMNOLX4776OQCC2D4YFBVX3XVNH3KQCC6XQ55T7MCMIZLLH6), and the site at <https://saysix.vercel.app> pays through it. | 37 contract tests, 30 unit tests, 19 browser tests and a 19-check script against the live contracts. | The code is public on purpose. Money only moves when the payer signs `approve` for the exact charge their phone showed. |

## Deployment

| Field               | Value                                                                                                                                                                                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Live app            | <https://saysix.vercel.app> · phone: [/pay](https://saysix.vercel.app/pay) · shop: [/till](https://saysix.vercel.app/till)                                                                                                                                                                                                           |
| Demo video          | <https://youtu.be/HbTuW6fHuzE> (2 min 56 s)                                                                                                                                                                                                                                                                                          |
| USDC contract       | [`CD6KWGMFSOPSAT4WLQBS4D7K677AYFGGJ5T4PRMIRHJZTKNXKLNTB5EZ`](https://stellar.expert/explorer/testnet/contract/CD6KWGMFSOPSAT4WLQBS4D7K677AYFGGJ5T4PRMIRHJZTKNXKLNTB5EZ), paid in Circle's testnet USDC, [`CBIELTK6…DAMA`](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA) |
| Contract            | [`CBPDTLSPEMNOLX4776OQCC2D4YFBVX3XVNH3KQCC6XQ55T7MCMIZLLH6`](https://stellar.expert/explorer/testnet/contract/CBPDTLSPEMNOLX4776OQCC2D4YFBVX3XVNH3KQCC6XQ55T7MCMIZLLH6)                                                                                                                                                              |
| Network             | Stellar testnet, protocol 30                                                                                                                                                                                                                                                                                                         |
| Token               | Native XLM through its Stellar Asset Contract, [`CDLZFC3S…CYSC`](https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC)                                                                                                                                                          |
| Wasm hash           | `7dad88788f8e8d59f98f2cc58924d9c87bf8e6e3d1a1c542595a176f63da953e`                                                                                                                                                                                                                                                                   |
| Deploy tx           | [`80282dc8…43a4`](https://stellar.expert/explorer/testnet/tx/80282dc889a4c0cafcccf3a094c45e2f418ccebc17a470f8b476ff8fc1b243a4), 16 December 2026, 16:08 UTC                                                                                                                                                                          |
| Contract SDK        | Rust, soroban-sdk 30                                                                                                                                                                                                                                                                                                                 |
| Admin               | None. No admin, no upgrade function, and the contract never holds money                                                                                                                                                                                                                                                              |
| Passkey wallet code | Wasm hash `786a807bc1416a1138fb01682871952bc989152a81940f9de08be6d7119a0651`, uploaded in [`da9945b4…c87b`](https://stellar.expert/explorer/testnet/tx/da9945b499b8edc7e54e6035a5b14b836b7c8421a168bfaa83cd7cb983ccc87b). Each buyer's wallet is deployed from it with their own passkey's public key                                |
| Record files        | [`deployments/testnet.json`](deployments/testnet.json) (XLM), [`deployments/testnet-usdc.json`](deployments/testnet-usdc.json) (USDC), [`deployments/testnet-passkey.json`](deployments/testnet-passkey.json) (passkey wallet)                                                                                                       |

## Demo video

<a href="https://youtu.be/HbTuW6fHuzE"><img src="docs/media/video-thumbnail.jpg" alt="Demo video thumbnail: six digit tiles and the line 'This payment took six digits.'" width="100%"></a>

After a short animated opening, the video shows a real 5 XLM payment on testnet from the phone page to the till page,
that payment on stellar.expert, three cheats the contract refuses, a 2 USDC payment approved with a passkey, and
`npm run demo` in a terminal. In the passkey part, Chrome's test authenticator stands in for the fingerprint, and the
video says so. The parts where we waited for a timer are shortened and marked on screen. The XLM payment in the video is
[`5c084fe0…83e4`](https://stellar.expert/explorer/testnet/tx/5c084fe0e9ad3808735ed119fb61643fb39bcc69ad91367bd0c07d37d9fe83e4),
and the passkey payment is
[`ed064638…eba3f`](https://stellar.expert/explorer/testnet/tx/ed06463862b9f262e1a3e2655a1d7b85db50e08f2e421a12a6f399bc017eba3f).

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

## The solution

SaySix brings that habit to Stellar with one Soroban contract and no server.

| Problem                                       | How SaySix handles it                                                                                          |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A QR code needs a camera and a screen         | The buyer reads out six digits and the till types them in                                                      |
| A Stellar address is 56 characters            | A code that lasts 120 seconds stands in for the address                                                        |
| A public code could be abused                 | The code alone moves nothing. Only the payer's signature on `approve` does                                     |
| The shop could swap the charge after you look | `approve` must carry the exact `charge_id` the phone showed, or the contract refuses with `ChargeMismatch`     |
| The same charge could be paid twice           | The second `approve` is refused with `AlreadyPaid`                                                             |
| A charge could be approved much later         | After 60 seconds of ledger time, `approve` is refused with `ApprovalExpired`                                   |
| Money could get stuck in a contract           | The contract moves XLM straight from payer to shop and never holds any. The tests check its balance stays zero |
| The buyer has no wallet app                   | **Pay with a passkey** makes a small wallet contract that only the device's passkey can approve                |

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

## Business model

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

## Go-to-market

**First market: Colombia and El Salvador.** MoneyGram's app keeps a USDC balance on Stellar there, with cash-out at
MoneyGram locations ([Stellar press release](https://stellar.org/press/moneygram-and-stellar-extend-partnership-to-scale-real-world-stablecoin-utility-globally)).
The release describes receiving, holding and cashing out dollars, not paying at a shop. SaySix would let that balance
be spent at a counter, by phone or to a courier without cashing it out first.

**Wallets first, then shops.** A shop only signs up when its buyers can pay, so SaySix starts with a wallet that already
has users. The phone side is one TypeScript client, so a wallet can add "Pay with six digits" without new
infrastructure. Shops near that wallet's users then get the till for free and pay only per payment.

| Phase            | When                  | What                                                                                                                                                    | How we know it worked                                         |
| ---------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 0. Built         | December 2026         | Contract, till, phone page, USDC and passkey payments on testnet, open source, tests and demo                                                           | Done: demo 19 of 19, browser tests 19 of 19                   |
| 1. Mainnet-ready | January to March 2027 | Independent audit, the 0.25% fee in the contract, fee relayer, verified shop names, passkey recovery. Apply to the Stellar Community Fund for the audit | An audit report, and the relayer running on testnet           |
| 2. Pilot         | April to June 2027    | One wallet partner and 20 shops in one city, couriers and phone orders included                                                                         | Payments per shop each week, shops still active after 30 days |
| 3. Grow          | July to December 2027 | Open Pro, add a second wallet and a second country                                                                                                      | Paying shops, cost to sign up a shop                          |

**What we will measure.** Time from showing the code to paid, compared with scanning a QR code. Payments per shop each
week. How many shops still use SaySix after 30 days. How many payments fail, and why.

**Risks.** Buyers without a wallet: start through a wallet partner, and offer passkeys for people with no wallet app.
Payment rules: SaySix never holds money, and cash-out goes through licensed anchors. No audit yet: nothing goes to
mainnet before one.

## Screenshots

| Landing page                                                                        | Live demo on testnet                                                                                                              |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/media/screens/landing.jpg" alt="The landing page hero" width="100%"> | <img src="docs/media/screens/live-demo.jpg" alt="The live demo: a phone and a till paying on testnet on one screen" width="100%"> |
| "Pay with six digits." and the payment flow at a glance                             | Two test wallets, the real contract, one payment                                                                                  |

| Try to cheat                                                                                                              | Proof                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| <img src="docs/media/screens/try-to-cheat.jpg" alt="Three cheat buttons that run against the live contract" width="100%"> | <img src="docs/media/screens/proof.jpg" alt="The list of every testnet transaction behind the demo" width="100%"> |
| Each button sets up a real code and asks the live contract to accept a cheat                                              | Every testnet transaction behind the demo, each linked to the explorer                                            |

**Till (shop, laptop) and Pay (buyer, phone).** The shop types the amount, its name and the buyer's six digits. The
phone shows a code, then the charge to check and approve.

<img src="docs/media/screens/till-and-pay.jpg" alt="The till page on a laptop beside the pay page on a phone" width="100%">

## How it works

![The How it works section: a 3D phone showing a charge waiting for approval next to a card terminal, beside the four steps](docs/media/how-it-works.png)

1. **The phone opens a code.** `open(payer, code)` reserves a random six-digit code for 120 seconds.
2. **The till charges it.** `charge(merchant, code, amount, label, reference)` attaches one charge to the code and
   returns a `charge_id`, a hash over the contract, code, payer, merchant, amount, label, reference and ledger.
3. **Both screens show the same match mark**, a shape and a number derived from the `charge_id`. If they match, both
   sides are looking at the same charge.
4. **The phone approves.** `approve(payer, code, charge_id)` must be signed by the payer and must carry the exact
   `charge_id` the phone showed, within 60 seconds of the charge. Only then does the contract call the XLM token to
   move the amount from the payer to the merchant. The phone can also `reject` the charge or `cancel` the code.

```mermaid
sequenceDiagram
    participant Phone as Buyer's phone (/pay)
    participant C as SaySix contract
    participant Till as Shop's till (/till)
    participant XLM as XLM token contract
    Phone->>C: open(payer, code)
    Note over Phone,Till: The buyer reads out the six digits
    Till->>C: charge(merchant, code, amount, label, reference)
    C-->>Till: charge_id
    Phone->>C: session(code)
    C-->>Phone: shop name, amount, charge_id
    Note over Phone,Till: Both screens show the same match mark
    Phone->>C: approve(payer, code, charge_id)
    C->>XLM: transfer(payer, merchant, amount)
    Till->>C: session(code)
    C-->>Till: Paid
```

The phone and the till never talk to each other. Each one only talks to the contract, and the contract decides. All
time limits are checked against ledger time.

## Contract interface

| Function                                                         | Who signs | What it does                                                                    |
| ---------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------- |
| `open(payer, code) -> u64`                                       | Payer     | Reserves the code for 120 seconds and returns when it stops taking charges      |
| `charge(merchant, code, amount, label, reference) -> BytesN<32>` | Merchant  | Attaches one charge to an open code and returns its `charge_id`                 |
| `approve(payer, code, charge_id)`                                | Payer     | Within 60 seconds of the charge, moves the amount from payer to merchant        |
| `reject(payer, code)`                                            | Payer     | Throws the waiting charge away. The code stays open until it expires            |
| `cancel(payer, code)`                                            | Payer     | Closes the code. Nothing can be charged or paid on it afterwards                |
| `session(code)`                                                  | Nobody    | Reads a code's state (Open, Charged, Paid, Cancelled or Expired) at ledger time |
| `token()`                                                        | Nobody    | The token contract set at deploy time (native XLM on testnet)                   |

Every change emits an event under the `saysix` topic: `opened`, `charged`, `rejected`, `cancelled` and `paid`. Errors
are typed, from `CodeOutOfRange` to `InsufficientBalance`, so the app can say exactly why a step was refused.

## On-chain proof

Every row is a real transaction on Stellar testnet. Anyone can open it.

| Action                                               | Proof                                                                                                                                          |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Upload the contract code                             | [`cfa2105f…bb71`](https://stellar.expert/explorer/testnet/tx/cfa2105f4e8cfce8405fade6bfb94eaf5b55ec9914ef676d3e915e30b7d9bb71)                 |
| Deploy the contract                                  | [`80282dc8…43a4`](https://stellar.expert/explorer/testnet/tx/80282dc889a4c0cafcccf3a094c45e2f418ccebc17a470f8b476ff8fc1b243a4)                 |
| Keep it live on testnet for about 180 days           | [`23bcb7e6…c419`](https://stellar.expert/explorer/testnet/tx/23bcb7e645652dc40516df58541d34a924d70f34ef2bd0abcdcd02cb1d92c419)                 |
| `npm run demo`: the phone opens a code               | [`0db3a739…678f`](https://stellar.expert/explorer/testnet/tx/0db3a7395aa050e6f39c5ff48b1580e2c8eb9518a00a4e718f65eb781449678f)                 |
| `npm run demo`: the till charges 5 XLM               | [`5fcc2da5…1def`](https://stellar.expert/explorer/testnet/tx/5fcc2da5d19673eda362779df41348186790007f9a1f71b939d189ef465d1def)                 |
| `npm run demo`: the phone approves, XLM moves        | [`4f5a8e54…8a92`](https://stellar.expert/explorer/testnet/tx/4f5a8e5437591c243720496e7a253ca7365f9117d35e8681c3e99badb4128a92)                 |
| USDC instance: deploy, same code                     | [`33259f28…4386`](https://stellar.expert/explorer/testnet/tx/33259f28fb12b65bcc46ed09dff92e1af6b18006a0d0c145da1546038ad04386)                 |
| `npm run demo`: the till charges 2 USDC              | [`28f12faf…ea5e`](https://stellar.expert/explorer/testnet/tx/28f12fafdbe7037650ae0fad1016a977913729d3ed41a91188a980600b5fea5e)                 |
| `npm run demo`: the phone approves, USDC moves       | [`3e263cc6…2a18`](https://stellar.expert/explorer/testnet/tx/3e263cc69bc2f6a6fb0dd2d5697e47bf862950155d222303150d3e4343ab2a18)                 |
| Passkey wallet code uploaded                         | [`da9945b4…c87b`](https://stellar.expert/explorer/testnet/tx/da9945b499b8edc7e54e6035a5b14b836b7c8421a168bfaa83cd7cb983ccc87b)                 |
| `npm run demo`: a passkey wallet is deployed         | [`a26c9ad9…5c18`](https://stellar.expert/explorer/testnet/tx/a26c9ad96cc70f41e874615e8a9a9a08776a87d0ca639ab79dcb48a9c99e5c18)                 |
| `npm run demo`: the passkey approves, USDC moves     | [`f7cf4522…488b`](https://stellar.expert/explorer/testnet/tx/f7cf45221c7188de7b7bb4a93ac3bd16453ba3d22d6033e6571739a1fd42488b)                 |
| Browser test: passkey pays 2 USDC, `/pay` to `/till` | [`8a0874f5…179b`](https://stellar.expert/explorer/testnet/tx/8a0874f50c93610ecaf2ed6e499c0688a635fca4515f0edcd3d5b89a3240179b)                 |
| Demo video: 5 XLM paid from `/pay` to `/till`        | [`5c084fe0…83e4`](https://stellar.expert/explorer/testnet/tx/5c084fe0e9ad3808735ed119fb61643fb39bcc69ad91367bd0c07d37d9fe83e4), ledger 6293742 |

The deploy and demo hashes are also in [`deployments/testnet.json`](deployments/testnet.json),
[`deployments/testnet-usdc.json`](deployments/testnet-usdc.json) and
[`deployments/testnet-passkey.json`](deployments/testnet-passkey.json), and the landing page's
**Proof** section lists them with links.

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

## Testing guide for judges

You need Node 22.12 or later and an internet connection. No Rust, wallet, `.env` or real money.

1. `git clone https://github.com/SannyDermawan/SaySix && cd SaySix && npm install`
2. `npm run demo` makes two Friendbot accounts, pays 5 XLM from one to the other with a six-digit code, then tries
   five ways to cheat and shows the contract refusing each. It prints PASS or FAIL per check and an explorer link per
   transaction. It takes about two minutes, most of it waiting for a charge to expire; `npm run demo -- --quick`
   skips that wait. It then pays 2 USDC the same way, and 2 USDC more from a passkey wallet.
3. `npm run dev` and open <http://localhost:5173>, or use <https://saysix.vercel.app>. Press **Try it live** in the
   hero to run a real testnet payment between the phone and the till on one screen, or open `/pay` on a phone and
   `/till` on a laptop to pay between two devices. Further down, **Try to cheat** runs three cheats against the live
   contract from the page, and **Proof** lists every testnet transaction behind the demo. On `/pay`, press
   **Pay with a passkey** to pay with your device's fingerprint, face or screen lock instead of the browser wallet.

The five cheats in `npm run demo`, each checked against the live contract:

| Cheat                                 | The contract answers |
| ------------------------------------- | -------------------- |
| Pay the same charge twice             | `AlreadyPaid`        |
| Approve a charge with a different ID  | `ChargeMismatch`     |
| Someone other than the payer approves | `NotPayer`           |
| Take a code that is still live        | `CodeInUse`          |
| Approve after 60 seconds              | `ApprovalExpired`    |

The script then checks that no cheat moved any XLM beyond network fees.

## Tests

| Command                          | What it checks                                                                                                                       | Last result    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| `npm run test:contract`          | 25 SaySix tests, a randomized property test, and 11 passkey wallet tests (needs Rust)                                                | 37 of 37 pass  |
| `npm test`                       | Client and web unit tests                                                                                                            | 30 of 30 pass  |
| `npm run demo`                   | The full flow and five cheats in XLM, the same payment in USDC, then USDC from a passkey wallet, on testnet                          | 19 of 19 pass  |
| `npm run verify:ttl`             | Instance and code TTL on testnet                                                                                                     | about 180 days |
| `npm run test:e2e`               | The landing page, `/pay` and `/till` in a browser, desktop and phone, no network                                                     | 16 of 16 pass  |
| `SAYSIX_LIVE=1 npm run test:e2e` | Also pays 5 XLM through the landing page, and 2 USDC from `/pay` to `/till` twice: once with the browser wallet, once with a passkey | 3 of 3 pass    |

The browser tests need Chromium once: `npx playwright install chromium`. Add
`E2E_BASE_URL=https://saysix.vercel.app` to run them against the live site instead of a local build.
The passkey test uses Chrome's virtual authenticator, which makes a real P-256 passkey and signs real WebAuthn
answers; the wallet contract checks them on chain.

The contract tests cover expiry at exactly 120 and 60 seconds, a swapped `charge_id`, paying twice, someone other
than the payer approving, reusing codes, and the property that balances only change on a successful approve, by
exactly the amount, with the contract's own balance always zero.

## Running locally

```bash
npm install
npm run dev            # the site at http://localhost:5173, against the testnet contract
npm run demo           # the full flow and five cheats in a terminal
npm test               # unit tests
npm run test:e2e       # browser tests (after: npx playwright install chromium)
npm run test:contract  # contract tests (needs Rust)
```

`npm run deploy:testnet` deploys a fresh contract. It is for maintainers and needs Rust and stellar-cli 30.0.1.

## Repository structure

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

## Limitations

- Testnet only, with test XLM and test USDC that have no value. Not audited.
- The 0.25% fee, the fee relayer and SaySix Pro are a plan. Nothing charges a fee today.
- The shop name on a charge is whatever the till typed. It is not verified, and the phone says so.
- Anyone can send a charge to a code that is open. It only moves money if the phone approves it, but a prank charge
  cannot be prevented yet.
- Both sides need a little XLM for network fees, also when paying in USDC.
- With a passkey, a throwaway testnet account made in the browser pays the network fees and tops the wallet up with
  test money. A real version needs a fee relayer, and recovery if the device is lost. The passkey wallet is new code
  and has not been audited.
- The passkey is tied to the site's domain and the wallet's address is kept in that browser. Clearing site data
  forgets the wallet, though the passkey stays on the device.
- To take or pay USDC, a classic Stellar account needs a USDC trustline. The browser wallet adds one for you, and on
  the phone it also buys 20 test USDC on the testnet exchange with free Friendbot XLM. A wallet app needs its own
  trustline; the till checks for it before charging.
- A code opened in USDC can only be charged in USDC, and the same for XLM, because they are two separate contracts.
  The till says so if the currencies do not match.
- The browser wallet the site makes is a testnet key stored in that browser's local storage. It is for trying the
  demo, not for real funds. You can use a wallet app instead through Stellar Wallets Kit, which is still a beta
  (3.0.0-beta.1).
- The contract was deployed with the JavaScript SDK rather than stellar-cli because the build machine's network proxy
  blocks the CLI; see [docs/RESEARCH.md](docs/RESEARCH.md).

## Roadmap

Done during the hackathon:

- The contract with open, charge, approve, reject and cancel, deployed on testnet with no admin.
- A second deployment of the same code for Circle's testnet USDC, with a USDC or XLM choice on `/pay` and `/till`.
- A passkey wallet contract on testnet, with **Pay with a passkey** on `/pay`.
- One TypeScript client shared by the site and the demo script.
- The landing page with a live payment, three live cheats and a proof list, plus `/pay` and `/till` for two devices.
- `npm run demo`, contract, unit and browser tests, and the demo video.

Next, by phase (see [Go-to-market](#go-to-market)):

- **January to March 2027:** an independent audit; the 0.25% fee in the contract, fixed at deploy and shown on the
  phone; a fee relayer, so a buyer needs no XLM, also with a passkey; a verified shop name, so the phone can tell a
  real shop from a typed label; passkey recovery, such as a second passkey or a recovery key; a way for a payer to
  limit who can charge their code, to stop prank charges.
- **April to June 2027:** a pilot with one wallet partner and 20 shops in one city in Colombia or El Salvador.
- **July to December 2027:** SaySix Pro for shops, a second wallet and a second country, and stable wallet app support
  once Stellar Wallets Kit leaves beta.

## More

- [AGENTS.md](AGENTS.md): setup, commands and conventions for anyone (or any coding agent) working on the code.
- [DESIGN.md](DESIGN.md): tokens, type, motion and every screen state.
- [docs/RESEARCH.md](docs/RESEARCH.md): hackathon rules, versions and what was checked.

## License

MIT. See [LICENSE](LICENSE).

<div align="center"><sub>Built for Stellar Hacks: Full Orbit, on Stellar testnet.</sub></div>
