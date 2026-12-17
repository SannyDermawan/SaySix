# SaySix design

How SaySix looks and moves. The tokens live in `apps/web/src/styles.css` (Tailwind v4 `@theme`); this file explains
them and lists every screen state. If the two disagree, the CSS wins and this file is out of date.

The overall feel takes its proportions, quiet type and restrained motion from well-made dark product sites (Linear
first, then Raycast and Resend). Nothing is copied from them: no logos, text, illustrations, fonts, code or assets.

## Principles

1. **The six digits are the product.** Yellow is spent only on the digits, focus rings and the one primary action on
   a screen. Everything else is greyscale.
2. **Honest state.** A screen never shows "Paid" until the approve transaction is confirmed on chain. Preview data is
   always labelled as preview and never mixed with live data.
3. **Calm motion.** Short, eased, and only where it explains a change of state. No scroll hijacking, no custom
   cursor. `prefers-reduced-motion` turns movement into plain fades.
4. **Mobile is designed, not shrunk.** `/pay` is built for a phone first. On the landing page the phone comes first
   and the till stacks under it.

## Tokens

### Colour

| Token         | Value                    | Use                                        |
| ------------- | ------------------------ | ------------------------------------------ |
| `bg`          | `#000000`                | Page background                            |
| `surface-1`   | `#0A0A0B`                | Cards, device screens                      |
| `surface-2`   | `#101112`                | Raised areas inside a card                 |
| `surface-3`   | `#18191B`                | Keys, inputs                               |
| `line`        | `rgb(255 255 255 / 8%)`  | Hairlines, borders                         |
| `line-strong` | `rgb(255 255 255 / 14%)` | Hover borders, underlines                  |
| `text`        | `#F7F8F8`                | Main text                                  |
| `muted`       | `#8A8F98`                | Secondary text                             |
| `faint`       | `#6A6B6C`                | Captions, disabled                         |
| `accent`      | `#FFD21F`                | Logo, match mark, live dot; used sparingly |
| `on-accent`   | `#0A0A0B`                | Text on the accent                         |
| `primary`     | `#E5E5E6`                | Primary buttons and nav pill, hover white  |
| `on-primary`  | `#08090A`                | Text on primary                            |
| `paid`        | `#3DD68C`                | Confirmed on chain only                    |
| `error`       | `#FF6B6B`                | Errors and refusals                        |

Not allowed: cream, beige or off-white backgrounds, and purple gradients.

### Type

Inter Variable for text and amounts, Geist Mono for the six digits, keys, addresses and hashes. Both are bundled locally through
Fontsource; no font is loaded from a third-party server. Digits always use tabular figures.

| Token   | Size / line height | Weight | Tracking | Use                     |
| ------- | ------------------ | ------ | -------- | ----------------------- |
| `h1`    | 56 / 60            | 590    | -1.6px   | Hero headline, desktop  |
| `h1-sm` | 40 / 44            | 590    | -1px     | Hero headline, mobile   |
| `h2`    | 32 / 40            | 590    | -0.5px   | Section headings        |
| `body`  | 16 / 24            | 400    | 0        | Body text               |
| `small` | 13 / 20            | 400    | 0        | Labels, secondary lines |
| `micro` | 12 / 16            | 500    | 0        | Badges, mode label      |

### Space, radius, layout

- 4 px base grid. Section padding 96 px on mobile, 160 px on desktop.
- Content width 1280 px with 20 px (mobile) or 32 px (desktop) gutters.
- Radius: app buttons 8 px, marketing buttons and the nav fully round, keypad keys 10 px, panels 16 px, the phone
  body 42 px, the till body 22 px.

### Motion

| Token      | Value                            | Use                                         |
| ---------- | -------------------------------- | ------------------------------------------- |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Everything that enters or changes           |
| `fast`     | 100 ms                           | Key press down                              |
| `base`     | 150 ms                           | Hover colour, button state                  |
| `enter`    | 220 ms                           | A digit lighting up, the match mark, toasts |
| `slow`     | 600 ms                           | The receipt sliding out                     |

Hover is a colour or background change only (no movement), in line with the reference sites' nav and button hovers
(100 to 160 ms). Device tilt follows the pointer by at most 4°, is off over interactive areas, and is off entirely
with reduced motion.

## Components

- **Digits.** Six cells with a gap after the third, white figures on a 4% white fill. Empty cells show a dim dash. A cell lights up with a 220 ms
  rise and fade. The same component shows the code on the phone and the typed code on the till.
- **Keypad.** 3 × 4 keys (1 to 9, clear, 0, backspace). Flat keys: 3% white fill, a hairline border and a faint
  top light; hover lifts the fill to 6%, a press scales to 97%. Works with the keyboard (0 to 9, Backspace,
  Escape).
- **Match mark.** A shape (one of eight) and a two-digit number, both taken from the charge ID. Both screens draw it
  from the same ID, so a match means both sides are looking at the same charge. It appears on both screens at once.
- **Countdown.** Seconds left, corrected by the ledger time the contract reports, so a fast or slow device clock does
  not change the answer.
- **Transaction steps.** Preparing, waiting for signature, sent, confirmed. Each step shows the transaction link as
  soon as there is a hash.
- **Buttons.** Primary (light grey, white on hover), secondary (5% white with a hairline), ghost and danger. One
  primary per screen. Marketing buttons are pills; buttons inside the phone and till are 8 px rounded.
- **Nav.** A floating pill bar adapted from the owner's AgentEco site. Transparent over the hero; after 10 px of
  scroll it shrinks into a glass bar (15% white border, blur) and a light pill slides to the section in view
  (spring 480 / 36). /pay and /till use the same bar in its scrolled look.
- **Wallet bar.** Says plainly that the wallet is a testnet wallet made in this browser, with the address, balance,
  a reset and a way to use a wallet app instead.
- **Mode badge.** "Preview · made-up data, nothing is sent" or "Live on testnet · two test wallets made in this
  browser". Never both.

## Screens and states

### Landing `/`

1. **Hero.** Headline left; phone and till right, both fully visible at 1440 × 900. A 14 second preview loops until
   the visitor touches either device or presses "Try it live". Then two Friendbot accounts are made and the same
   devices run a real payment on testnet. On screens under 640 px the phone comes first and the till stacks below.
2. **How it works.** Four steps. From 1024 px the visual stays put while the steps scroll past it; on smaller screens
   it is a plain numbered list.
3. **Try to cheat.** Three attempts (swap the charge, pay twice, pay too late), each checked against the live
   contract, showing the contract's real error.
4. **Where it fits.** Three short cards. The BLIK figure is labelled as BLIK's own number with its source.
5. **Proof.** Contract ID, real transaction links from `npm run demo`, and what SaySix is not.
6. **Closing.** Open the till, open the phone, view the code.

### Phone `/pay`

| State     | Shows                                                                    |
| --------- | ------------------------------------------------------------------------ |
| start     | What will happen, and one primary button to get a code                   |
| wallet    | Making or loading the testnet wallet                                     |
| opening   | Transaction steps for `open`                                             |
| open      | The six digits, the countdown, cancel                                    |
| charged   | Shop name (marked unverified), amount, match mark, approve and decline   |
| approving | Transaction steps for `approve`                                          |
| rejecting | Transaction steps for `reject`                                           |
| paid      | Receipt with the real transaction link, only after confirmation          |
| ended     | Expired, cancelled or declined, with the reason and a way to start again |

### Till `/till`

| State    | Shows                                                                           |
| -------- | ------------------------------------------------------------------------------- |
| form     | Amount, shop name, six-digit entry with keypad; `?amount&label&ref` can prefill |
| wallet   | Making or loading the testnet wallet                                            |
| charging | Transaction steps for `charge`                                                  |
| waiting  | Match mark, amount and the 60 second countdown                                  |
| paid     | "Paid on chain" with the transaction link, only once the session reads Paid     |
| declined | The reason (declined, expired, cancelled) and a way to start again              |

### When the network is down

Every screen still explains itself without RPC. The hero preview runs offline. Live actions show a plain error with
the reason and a retry; nothing claims success.
