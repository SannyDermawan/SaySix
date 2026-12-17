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
4. **Mobile is designed, not shrunk.** `/pay` is built for a phone first. On the landing page the phone pane comes
   first and the till pane stacks under it.
5. **Show the real product, not a picture of it.** The hero is the working app in one frame: the phone and the
   till, nothing else. No glows behind elements, no gradient text, no device mockups, no grids of identical cards.
6. **One thing at a time.** The headline is the first thing anyone sees (112 px on desktop, checked by blurring a
   screenshot), the product frame the second, and everything else is quieter. The first screen holds a headline,
   one line, two buttons and the product. Everything
   else (the contract's calls, the cheat attempts, the proof) waits further down the page.

## Tokens

### Colour

| Token         | Value                    | Use                                        |
| ------------- | ------------------------ | ------------------------------------------ |
| `bg`          | `#08090A`                | Page background                            |
| `surface-1`   | `#0D0E0F`                | Windows and panels                         |
| `surface-2`   | `#131415`                | Raised areas inside a window               |
| `surface-3`   | `#1B1C1E`                | Keys, inputs                               |
| `line`        | `rgb(255 255 255 / 8%)`  | Hairlines, borders                         |
| `line-soft`   | `rgb(255 255 255 / 5%)`  | Dividers inside a window                   |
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

Geist (variable) for all text, headlines, amounts and the six digits; Geist Mono only for contract calls, addresses
and hashes. Geist is the font the owner's agenteco.web.id uses, and the hero headline copies its setting: weight 600,
tracking -0.04em, line height 1.04. Both are bundled locally through Fontsource; no font is loaded from a third-party
server. Digits always use tabular figures.

| Token     | Size / line height | Weight | Tracking | Use                                                         |
| --------- | ------------------ | ------ | -------- | ----------------------------------------------------------- |
| `display` | 68 / 1.04          | 600    | -0.04em  | Hero and closing headline (44 px on mobile)                 |
| `h2`      | 40 / 1.1           | 600    | -0.035em | Section headings, two tones: claim in white, reason in grey |
| `body`    | 16 / 24            | 400    | 0        | Body text                                                   |
| `small`   | 13 / 20            | 400    | 0        | Labels, secondary lines                                     |
| `micro`   | 12 / 16            | 500    | 0        | Badges, mode label                                          |

### Space, radius, layout

- 4 px base grid. Section padding 80 px on mobile, 112 px on desktop.
- The `page` column is 1280 px wide and lines up with the nav's logo and button (20 / 32 / 8 px gutters).
- Everything is left-aligned. Headings sit on the left; a short paragraph and the buttons sit on the right.
- Radius: app buttons and inputs 8 px, marketing buttons and the nav fully round, keypad keys 10 px, windows and
  grouped lists 14 px.

### Motion

| Token      | Value                            | Use                                         |
| ---------- | -------------------------------- | ------------------------------------------- |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Everything that enters or changes           |
| `fast`     | 100 ms                           | Key press down                              |
| `base`     | 150 ms                           | Hover colour, button state                  |
| `enter`    | 220 ms                           | A digit lighting up, the match mark, toasts |
| `slow`     | 600 ms                           | The receipt sliding out                     |

Hover is a colour or background change only (no movement), in line with the reference sites' nav and button hovers
(100 to 160 ms). The hero text and window rise 12 to 24 px and fade in once on load (700 to 900 ms,
`cubic-bezier(0.25, 0.46, 0.45, 0.94)`); with reduced motion they are simply there.

## Components

- **Digits.** Two groups of three. On the phone: large plain numerals with no boxes, like a code in a bank app; each
  digit rises in as it lights. On the till: one segmented field per group, with a caret in the next cell.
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
- **Window.** The app frame used for the hero, /pay and /till: 14 px radius, hairline border, a 48 px title bar.
- **Mode line.** One quiet line under the hero frame says which data you are looking at: the preview's made-up
  data, or real testnet transactions from two wallets made in this browser, with the contract link and a way back
  to the preview. Never both. The "Try it live" button turns into a "Live on testnet" label with a green dot.
- **Footer.** Brand mark, one line on what SaySix is and a "Live on Stellar testnet" chip on the left; three link
  columns (Product, Use it, Developers) on the right; a hairline, then the licence and "testnet only, not
  audited" in small faint text.

## Screens and states

### Landing `/`

1. **Hero.** On a backdrop of a fine 64 px grid that fades out from the top centre, under a soft pool of white light
   with a trace of the brand yellow. A centred 112 px headline (84 px on tablets, 56 px on phones), the tagline and two buttons ("Try it live", "Use two devices"). Under them one
   920 px frame with two panes, phone and till, fully visible at 1440 × 900. The hero till keeps only the amount,
   the code and the keypad; the shop name field lives on /till. A 14 second preview loops until the visitor
   clicks inside it or presses "Try it live". Then two Friendbot accounts are made and the same panes run a real
   payment on testnet, with the transaction link on both receipts. Under 768 px the panes stack, phone first.
2. **How it works.** Four steps in one bordered row, each with a small piece of the real UI above a one-line
   caption. Two columns on tablets, one on phones. (The sticky scroll panel was cut, as the prompt's cut order
   allows.)
3. **Try to cheat.** A list of three attempts (swap the charge, pay twice, pay too late), each with a Run button,
   checked against the live contract and showing the contract's real error and the setup transactions.
4. **Where it fits.** Three text columns split by hairlines. The BLIK figure is labelled as BLIK's own number with
   its source.
5. **Proof.** A table of real transactions (upload, deploy, TTL extension, and the demo's open, charge and
   approve), the `npm run demo` command with a copy button, and what SaySix is not.
6. **Closing.** A two-tone headline with the till and phone buttons.
7. **Footer.** As described under Components.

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
