# DROP TRACE

[![make.fun](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/SC0d3r/makefun-bf-deal-signal/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/SC0d3r/makefun-bf-deal-signal/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

DROP TRACE is a Black Friday deal board that shows its work. It holds 77 real listings read from
[eBay Deals](https://www.ebay.com/deals), and every card carries the store, the sale price, the usual price,
the discount, the time the price was checked, and a link to the deal's own page. Nothing is estimated and
nothing loads over the network at runtime: the deals live in `app/data.js`, the site is plain static files
in `app/`, and it runs without a build step.

The board has full-text search, category, store and minimum-discount filters, four sort orders (deal score,
biggest discount, price low to high, recently checked), and a phone layout. Each deal also gets a deal score
that compares its discount with the median discount of its category, plus a plain verdict, so a routine sale
does not read like an exceptional one. Filters are kept in the URL hash, so any view can be linked or
screenshotted.

## Run it

Requires Node 22 (standard library only, no packages to install).

```sh
node serve.ts
```

Then open <http://localhost:8080>. Use `node serve.ts --port 3000` for another port.

To produce the hand-in output — a copy of `app/` and `screenshots/` plus `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How the deals were checked

The 77 deals were parsed from the live eBay Deals page on **2026-11-27 at 13:03 UTC**. For each listing the
sale price and usual price were read directly from the deal tile — never inferred from a category, a coupon,
or a previous roundup — and the listing id, title, store, category, image and deal URL were recorded alongside
them. `checked` is the moment the eBay Deals page was read, and `source` names the section the deal appeared
in (Spotlight, Trending, Featured, a store promotion, and so on), including any promo code shown on the tile.
Deals sold by a named store (EcoFlow, quickshipelectronics, official_shoebacca, perfume-empire, Wolverine, CAT,
rebag) keep that store name; the rest are listed as eBay. The board is a snapshot of that check, so prices and
availability can change after it — follow the deal link for the current price.

## Layout

- `app/` — the site: `index.html`, `app.js`, `views.js`, `format.js`, `data.js`, `icons.js`, `style.css`, and deal images.
- `screenshots/` — the hand-in screenshots (desktop board, a deal page, and a 390 × 844 phone view).
- `serve.ts` — a small static server for local viewing.
- `main.ts` — copies the site and screenshots into the output directory and writes `dossier.json`.
- `vendor/makefun-frontend.ts` — the vendored make.fun dossier builder, left unchanged.
