# SaySix design

How SaySix looks and moves. The tokens live in `apps/web/src/styles.css` (Tailwind v4 `@theme`); this file explains
them and lists every screen state. If the two disagree, the CSS wins and this file is out of date.

The overall feel takes its proportions, quiet type and motion from well-made dark product sites: a single stream of
light behind the page, a live product window in the hero, mono labels and one serif-italic word per headline. Nothing
is copied from any of them: no logos, text, illustrations, fonts, code or assets.

## Principles

1. **The six digits are the product.** Colour is spent on the stream of light, the solid accent of the one primary
   action, the digits' underlines and small status dots. Text is white and greys; a headline's key words are set in
   the serif italic rather than in colour.
2. **Honest state.** A screen never shows "Paid" until the approve transaction is confirmed on chain. Preview data is
   always labelled as preview and never mixed with live data.
3. **Calm motion.** Short, eased, and only where it explains a change of state. No scroll hijacking, no custom
   cursor. `prefers-reduced-motion` turns movement into plain fades.
4. **Mobile is designed, not shrunk.** `/pay` is built for a phone first. On the landing page the phone pane comes
   first and the till pane stacks under it.
5. **Show the flow, then let them use it.** The hero shows the payment as a small flow in a glass window (code, till,
   ask for a yes, paid or nothing moves), labelled as an example, above the log of the real testnet run. The real
   product sits one section lower under "Try it live", where it runs on testnet. The realistic phone and terminal
   explain each step in How it works.
6. **One thing at a time.** The headline reads first, the flow window second. The first screen holds a mono label,
   the headline, one line, two buttons and the window. Everything else waits further down.

## Tokens

### Colour

| Token             | Value                    | Use                                       |
| ----------------- | ------------------------ | ----------------------------------------- |
| `bg`              | `#08090A`                | Page background                           |
| `surface-1`       | `#0D0E0F`                | Windows and panels                        |
| `surface-2`       | `#131415`                | Raised areas inside a window              |
| `surface-3`       | `#1B1C1E`                | Keys, inputs                              |
| `line`            | `rgb(255 255 255 / 8%)`  | Hairlines, borders                        |
| `line-soft`       | `rgb(255 255 255 / 5%)`  | Dividers inside a window                  |
| `line-strong`     | `rgb(255 255 255 / 14%)` | Hover borders, underlines                 |
| `text`            | `#F7F8F8`                | Main text                                 |
| `muted`           | `#8A8F98`                | Secondary text                            |
| `faint`           | `#6A6B6C`                | Captions, disabled                        |
| `accent`          | `#38BDF8`                | Match mark, dots, borders; used sparingly |
| `accent-from`     | `#2DD4BF`                | Start of the brand gradient (teal)        |
| `accent-to`       | `#3B82F6`                | End of the brand gradient (blue)          |
| `on-accent`       | `#FFFFFF`                | Text on the gradient                      |
| `accent-solid`    | `#5FD4F4`                | Primary marketing button, closing plate   |
| `on-accent-solid` | `#031016`                | Text on `accent-solid`                    |
| `primary`         | `#E5E5E6`                | Primary buttons and nav pill, hover white |
| `on-primary`      | `#08090A`                | Text on primary                           |
| `paid`            | `#3DD68C`                | Confirmed on chain only                   |
| `error`           | `#FF6B6B`                | Errors and refusals                       |

Not allowed: cream, beige or off-white backgrounds, and purple gradients.

### Type

Geist (variable) for all text, headlines, amounts and the six digits; Geist Mono for labels, contract calls,
addresses and hashes; Instrument Serif italic for one accent word or phrase in each headline. Geist is the font the owner's agenteco.web.id uses, and the hero headline copies its setting: weight 600,
tracking -0.04em, line height 1.04. Both are bundled locally through Fontsource; no font is loaded from a third-party
server. Digits always use tabular figures.

| Token     | Size / line height | Weight | Tracking | Use                                                         |
| --------- | ------------------ | ------ | -------- | ----------------------------------------------------------- |
| `display` | 68 / 1.04          | 600    | -0.04em  | Closing headline (the hero headline is 96 px, 52 on phones) |
| `h2`      | 52 / 1.06          | 600    | -0.04em  | Section headings, with one serif-italic accent phrase       |
| `body`    | 16 / 24            | 400    | 0        | Body text                                                   |
| `small`   | 13 / 20            | 400    | 0        | Labels, secondary lines                                     |
| `micro`   | 12 / 16            | 500    | 0        | Badges, mode label                                          |

### Space, radius, layout

- 4 px base grid. Section padding 64 px on mobile, 96 px on desktop.
- The `page` column is 1280 px wide and lines up with the nav's logo and button (20 / 32 / 8 px gutters).
- Everything is left-aligned. Headings sit on the left; a short paragraph and the buttons sit on the right.
- Radius: app buttons and inputs 8 px, marketing buttons and the nav fully round, keypad keys 10 px, cards 18 px,
  glass windows 20 to 24 px.

### Motion

| Token      | Value                            | Use                                         |
| ---------- | -------------------------------- | ------------------------------------------- |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Everything that enters or changes           |
| `fast`     | 100 ms                           | Key press down                              |
| `base`     | 150 ms                           | Hover colour, button state                  |
| `enter`    | 220 ms                           | A digit lighting up, the match mark, toasts |
| `slow`     | 600 ms                           | The receipt sliding out                     |

Hover is a colour or background change only (no movement), in line with the reference sites' nav and button hovers
(100 to 160 ms). The hero text and window rise 14 to 28 px out of an 8 px blur once on load (900 ms). Each section's
heading and cards come into focus the same way the first time they scroll into view. Scrolling is always native;
nothing is pinned or hijacked. With reduced motion everything is simply there.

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
- **Window.** The app frame used for "Try it live", /pay and /till: 14 px radius, hairline border, a 48 px title bar.
- **Mode line.** One quiet line under the "Try it live" frame says which data you are looking at: the preview's
  made-up data, or real testnet transactions from two wallets made in this browser, with the contract link and a
  way back to the preview. Never both. The "Start on testnet" button turns into a "Live on testnet" label with a
  green dot.
- **Light stream.** One canvas fixed behind the whole page: about 70 thin strands of teal-to-blue light in a curl,
  drawn with additive blending, with a soft glow and slow dust. On about 4 in 10 strands a short comet of light (a
  faint tail and a bright head, 90 to 230 px a second) flows forward along the line on its own clock, whether the page
  is idle or scrolling. In the hero it is sharp; past it the stream changes
  shape with the scroll and goes blurred and dimmer behind the text. It pauses when the tab is hidden, draws at half
  rate behind the blur, and holds one still frame under reduced motion.
- **Flow window.** The hero's glass window: a header with the example's name and a live status, a small graph of
  nodes (phone shows a code, till types it in, ask for your yes, nothing moves) with a dot travelling along the
  active edge, and the log of the real testnet run with links. It tilts a few degrees towards the pointer on desktop
  and steps forward on click.
- **Section heading.** A mono label chip with a dot, the headline with one serif-italic phrase, and a short grey
  paragraph on the right on desktop.
- **Card.** 18 px radius, a faint top light on near-black, a hairline inset ring, mono micro-labels.
- **Devices.** From 1024 px wide, How it works shows the phone and card terminal as a small real-time 3D scene (three.js
  through react-three-fiber): a titanium phone frame with a glass front and side buttons, a matte terminal with a
  3D keypad whose keys press in, a studio light rig made of local light panels (nothing is fetched) and a soft
  contact shadow. The screens are the same React components as the flat version, placed on the glass with CSS 3D
  transforms. The scene is drawn 100 times larger than modelled so those CSS screens stay on the glass wherever the
  layout puts the canvas. The scene turns a few degrees towards the pointer and floats gently. It is lazy-loaded (about 270 kB
  gzipped) and never loads on phones, without WebGL or under reduced motion, where the same devices are drawn
  flat in CSS. Both are hidden from screen readers; the step list beside them says the same thing in words.
- **Step list.** Four steps beside the devices. The current one is lit, with an accent rail that slides between
  them; pressing one jumps the devices there.
- **Footer.** Brand mark, one line on what SaySix is and a "live on stellar testnet" chip on the left; three link
  columns (product, use it, developers) under mono labels on the right; a hairline, then the licence and "testnet
  only, not audited" in small mono text.

## Screens and states

### Landing `/`

1. **Hero.** Split in two on desktop. Left: a mono label, the headline "Pay with / _six digits._" (68 to 76 px,
   the second line in the serif italic), one line, an accent "Try it live" button and a ghost "See it pay, step by
   step" pill, then a mono line. Right: the flow window. On phones the text comes first and the window sits under
   it with the graph in two rows. The light stream curls behind both.
2. **Try it live.** The working app in one glass frame with two panes, phone and till. A 14 second preview loops
   until the visitor clicks inside it or presses "Start on testnet" (the hero's "Try it live" scrolls here and
   starts it too). Then two Friendbot accounts are made and the same panes run a real payment on testnet, with the
   transaction link on both receipts. Under 768 px the panes stack, phone first.
3. **How it works.** One card: the devices on the left, the step list on the right. Stacked on phones.
4. **Try to cheat.** Three cards (swap the charge, pay twice, approve too late), each with a Run button, checked
   against the live contract and showing the contract's real error and the setup transactions.
5. **Where it fits.** Three cards with an icon each, then a row of four numbers that count up once: three from the
   contract's rules, and BLIK's figure labelled as BLIK's own with its source.
6. **Proof.** A card with the table of real transactions (upload, deploy, TTL extension, and the demo's open, charge
   and approve), a card with the `npm run demo` command and a copy button, and a card with what SaySix is not.
7. **Closing.** A plate in the solid accent that opens out to full width as it scrolls in while one mono line types
   itself, with the headline "Six digits. _Your yes._" and the till and phone buttons.
8. **Footer.** As described under Components.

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

Every screen still explains itself without RPC. The hero flow, the devices and the "Try it live" preview run
offline. Live actions show a plain error with
the reason and a retry; nothing claims success.
