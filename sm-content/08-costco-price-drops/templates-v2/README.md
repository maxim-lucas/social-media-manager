# Weekly price-drop carousels: template family v2 (Maxim, 2026-12-03)

**From the week of 2026-12-07, the weekly price-drop carousels use these templates** instead of the Costco
red/blue look of `../STYLE.md`. Everything else in `../STYLE.md` and `../../../RULES-README.md` §1 still applies
(real numbers only, one item per slide, claim never get, no Costco logo, plain cover, end card last, EN + FR).

![overview](overview.jpg)

## What Maxim asked for (2026-12-03, 18:25–18:37 ET)

- A new weekly-drops design at the level of the new feature posts, **not the same template every time**: several
  templates, each with its own colours and style, so a week or a category gets its own look.
- **Never dark.** All four templates are light.
- An out-of-the-box replacement for the province chips.
- Copy: the app is **free to download**, some tools are free to use, the **price-drop tracker is free to try**.
  No plan, credits or "free week" talk on the drop carousels.
- Design only for now: the next weekly build follows it.

## The four templates

| Id | Name | Look | Type | Province map |
|---|---|---|---|---|
| `fresh` | A Fresh | mint-white gradient, lime glow, dark green ink, lime sticker | Inter Tight + Plus Jakarta Sans | dark tiles, lime letters |
| `pop` | B Pop | sunny yellow, black ink, product on a white disc with a hard black offset shadow, coral sticker | Inter Tight + Plus Jakarta Sans | outlined tiles with hard shadows |
| `receipt` | C Receipt | warm receipt paper, product on a taped photo, red ink stamp, the price as receipt lines with dotted leaders | IBM Plex Mono | ink squares |
| `sky` | D Sky | pale blue sky, frosted-glass product card, electric blue sticker | DM Serif Display + Plus Jakarta Sans | blue tiles |

Fonts are in `fonts/` (all SIL Open Font License, from google/fonts), loaded by the renderer, so a cloud run looks
the same as a local one.

**Rotation** (`templateFor()` in `render-v2.js`): carousel *i* of ISO week *w* gets
`["fresh", "pop", "receipt", "sky"][(w + i) % 4]`. Two carousels of one week never share a look, and the same
category moves to the next look the week after. `--template=<id>` forces one.

## Slides

1. **Cover (plain, as `cover.test.js` requires):** category · "Costco Canada drops" pill, "New price drops",
   "Ending first <date>" (earliest `exp` of the carousel), "Every slide shows its own end date", the drop count,
   "Bought these in the last 30 days? Claim up to $X back · Swipe", the legal line. Never a product, a product name,
   a "biggest drop" line or a province summary.
2. **One item per slide**, biggest saving first (the order of the week file): category · n/N pill, "Costco · Ends <date>",
   the packshot (white removed with `mix-blend-mode: multiply`, so no cut-out step), the price-drop sticker
   (shape per template), brand / name / size · item #, regular price struck through and the price at the register
   (`receipt`: three receipt lines), the **province map**, "Paid $X in the last 30 days? Claim $Y back", the download
   row (mark, pitch, "Free to download · price-drop tracker free to try", Apple's and Google's unaltered badges),
   the fine print (where and when seen, retailer's terms, not affiliated).
3. **End card:** "Don't miss the next one", "New drops every week.", Follow @priceback.ca,
   "+ hundreds more hidden savings, only in the PriceBack app", the PriceBack mark, the free line, both badges.

## The province map (replaces the chip strip)

Canada as a **tile cartogram**: ten tiles placed roughly where the provinces are (BC → QC west to east, the four
Atlantic provinces as a small cluster on the right). Filled tile = the saving was seen there; dashed, faded tile =
not seen; yellow hatched tile = seen only at Costco Business Centres (with a key line). Under it: "Seen in 9 of 10
provinces" (FR "Vu dans 9 provinces sur 10"). A shopper finds their own province at a glance, without reading ten
labels. `provinceMap()` in `render-v2.js`.

## Running it

```bash
# needs playwright (npm i playwright, or NODE_PATH to an install); CHROME_PATH=/usr/bin/google-chrome to use a system Chrome
node sm-content/08-costco-price-drops/templates-v2/render-v2.js 2026-12-07-en-grocery.json            # rotation picks the template
node sm-content/08-costco-price-drops/templates-v2/render-v2.js 2026-12-07-fr-grocery.json --lang=fr
node sm-content/08-costco-price-drops/templates-v2/render-v2.js <week>.json --template=receipt --max=18 --out=<dir>
```

Input = the same week files as `scenes/render.js` (`scenes/weeks/<week>.json`), photos = `scenes/.cache/<item #>.jpg`
(fetched exactly as today: `scripts/weekly/fetch-photos.js`). Output: `posts/<week>/<lang>/<carousel id>-v2-<template>/`,
`00-cover.png`, `01-<item #>.png` … `NN-end.png`, 1080×1350.

**Still to do before it replaces `scenes/render.js` in the automated build:** point `scripts/weekly/build-week.js` /
`make-media.js` at `render-v2.js` (same week file, same output order), give the cover test a `render-v2.js` case, and
render the reels' item frames from the same template. Until then, run it by hand on the week file.

## Previews

`previews/` holds the four templates rendered on the **Nov 23 week** (real numbers from `scenes/weeks/2026-11-23-*.json`;
those savings have ended, so these are design references, never posts). The packshots in the previews were cut from
that week's published slides, so they are smaller than the real cache photos.
