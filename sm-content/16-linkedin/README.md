# 16-linkedin: the PriceBack LinkedIn page

Page: https://www.linkedin.com/company/priceback/ (id 144330914). Created 2026-12-30 from Maxim's personal account, which is
its admin. **Goal: bring people to the app**, and show how professional it is.

| File | What |
|---|---|
| `copy.json` | Every text on the page, EN + FR, the button link, the specialties, the details. Change it here first, then on LinkedIn |
| `scenes/cover.html`, `scenes/render.js` | The cover source. `node sm-content/16-linkedin/scenes/render.js` (needs Google Chrome) |
| `ready-to-upload/` | Cover 4512x764 (4x) and logo 800x800 |
| `POST-DRAFTS.md` | First posts, **drafts: nothing is posted without Maxim's yes** |

## Rules for this page

- **Bright, never dark**; brand greens; real app screens (from `Marketing-Plan/app-renders-4.0.2`) in a real phone.
- **The logo hides part of the cover.** LinkedIn shows the cover about 650 px wide and lays the logo over x 38-258, from y 76
  down (of 1128x191). Keep every word right of x 275 and readable at 57 %. Check with "View as member" after each upload.
- "Claim", never "get". Costco is named, never its logo, with the not-affiliated line on the art and in the description.
- Only stores that are live for shoppers are named (Costco, 2026-12-30). Add a store when it opens.
- The button link carries `utm_source=linkedin` so visits can be counted.
- No Premium page trial (free tools first).

## Editing on LinkedIn (what cost time)

- Save one section at a time: the other tabs are locked while a section has unsaved changes.
- Type the tagline by hand (keyboard): a value set by script is not saved.
- LinkedIn saved the size as "2-10 employees" at creation although "0-1" was chosen: check it under Details.
