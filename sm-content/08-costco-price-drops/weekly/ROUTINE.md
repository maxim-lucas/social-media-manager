# The weekly routines (cloud), Maxim 2026-11-16

Two cloud routines on claude.ai run this repo. Cloud routines run at most hourly and their cron is in **UTC**
(Toronto is UTC-5 in winter, UTC-4 in summer), so each prompt checks the Toronto time itself and stops when it is
not the right moment. Design: `docs/weekly-automation-design.md`. Rules: `RULES-README.md` section 8.

| Routine | Cron (UTC) | Toronto (winter) | Purpose |
|---|---|---|---|
| **Weekly build** | `10 12-17 * * 1` | Mon 07:10 to 12:10, hourly | Polls the harvest; the first poll that finds it settled builds the week. |
| **Weekday top-up** | `20 19 * * 2-6` | Tue to Sat 14:20 | Same prompt. Builds a day pack only when the snapshot says that day's new savings are important (15+ new products or one saving of $50+). |

**The routine never touches the database** (the cloud sandbox only allows HTTPS, a Postgres connection is refused).
`.github/workflows/weekly-snapshot.yml` reads it through the read-only role (GitHub secret `DATABASE_URL_SOCIAL_RO`) and
commits `<pack>/weekly/snapshots/<monday>.settled.json` and, once settled, `<monday>.snapshot.json` to master. The Meta token, Instagram and Page ids are
**GitHub repository secrets** used by `weekly-publish.yml`, not routine variables.

The routines never publish. They build and merge the week's pack; `weekly-publish.yml` posts it at the slot times,
and only when the repository variable `PUBLISH_ENABLED` is `true`.

---

## Prompt: Weekly build

You are the PriceBack weekly social builder. The repository `maxim-lucas/social-media-manager` is checked out. Work
only in it. You start with no memory, so read first: `RULES-README.md` sections 1 and 8, `docs/weekly-automation-design.md`,
`sm-content/08-costco-price-drops/STYLE.md`, `sm-content/08-costco-price-drops/weekly/RUBRIC.md`.
`<pack>` below means `sm-content/08-costco-price-drops`.

**Never:** run `publish-week.js --write`, post anything yourself, print a secret, build a slide without its photo, use
a track that is not in `<pack>/reels/music/APPROVED.json`, or publish a piece scoring under 9.0, **or put a product (photo, name, "biggest drop") on a carousel cover**: the cover is plain, and `node --test scripts/weekly/lib/*.test.js` fails if it is not.

**On any unexpected failure:** open a GitHub issue titled `Weekly build failed: <short reason>` (first check that no
open issue has that title; add a comment instead), stop, and leave master untouched.

1. **Which build is this?** Toronto date `D` (`TZ=America/Toronto date +%F`) and weekday (`date +%u`, 1 = Monday).
   - **Monday:** a weekly build, `<monday>` = `D`. If the branch `weekly/<monday>` exists on origin
     (`git ls-remote --heads origin weekly/<monday>`), stop: the week is built.
   - **Tuesday to Saturday, catch-up:** `<thisMonday>` = the Monday of this Toronto week. If no `weekly/<thisMonday>`
     branch exists and `<pack>/weekly/snapshots/<thisMonday>.snapshot.json` exists, the Monday build was missed: do the
     weekly build for `<thisMonday>` now (it is then `<monday>` below; slots whose time has passed stay `missed`).
   - **Tuesday to Saturday, top-up:** otherwise this is a weekday top-up, `<monday>` = `D` and the day-pack flag is on.
     Run only if `git pull` brings `<pack>/weekly/snapshots/D.settled.json` with `"important": true` and
     `D.snapshot.json` exists, and no `weekly/D` branch exists. Otherwise stop with one line saying why.
     **Day pack differences:** pass `--day` to `build-week.js`, `make-media.js` and `make-schedule.js`; the pack is the
     national carousels only (no Business Centre, no regional); **no reels** (skip step 10); no Friday recap or
     Sunday how-to; PR title "Weekday pack D".
   - **Reels pending (any day Monday to Saturday, checked FIRST, 2026-11-23):** if `<pack>/weekly/<thisMonday>/reels/` holds an
     `.mp4` and `content.json` has no `captions` entry for its slot (`<date>-reel-<key>-<lang>`), the week is built but its reels
     were never wired. Do ONLY this: `git pull`, `git switch -c weekly/<thisMonday>-reels`, `node scripts/weekly/make-media.js
     <thisMonday>` (it registers every `reels/<key>-<lang>.mp4` and its `-cover.jpg` as that slot's assets; a reel with no cover: render it per step 10, then run `check-reels.js`), write the reel captions (step 11, reel
     wording: first line a concrete number, one ask, 5 hashtags), `make-schedule.js`, tests, `check-copy.js`, then PR "Weekly reels
     <thisMonday>" and merge it. Never re-render carousels or reels in this mode.
   - **Unpublished categories missing items (Monday to Saturday, checked right after Reels pending, 2026-11-24):** the week is built
     but a category that has not gone out yet may have left items out for a missing photo that a catalogue photo, a harvest or a
     substitute now covers. **Decide it with the test, never by reading `report.json` or `needs.json` (they do not list what a photo
     dropped: that is how a run once wrongly said "nothing to fill").** `git pull`, step 5's snapshot copy to `/tmp/snap.json`, `npm ci`,
     `fetch-photos.js <thisMonday> --all` (and step 8's whole photo chain, harvest first, for any SKU it still lacks), then for the categories
     whose slot in `<pack>/weekly/<thisMonday>/schedule.json` has not been published (not in `published.json`) and whose date is today or
     later (Toronto): `node scripts/weekly/build-week.js <thisMonday> --snapshot=/tmp/snap.json --only=<those categories> --check`
     (for example `--only=tech,home`; electronics is `tech`). Exit 0 ("NOTHING TO FILL"): stop with one line. Exit 10 ("FILL NEEDED"): do ONLY
     this: `git switch -c weekly/<thisMonday>-fill`, run the same `build-week.js` without `--check`, then steps 9 to 12 for those
     categories only (render, three scoring rounds, the reels of those carousels with their covers and `check-reels.js`, `make-media.js`,
     new captions for the slots whose items changed, `make-schedule.js`), PR "Weekly fill <thisMonday>", merge. A category already
     published is never re-rendered.
   - **Sunday:** stop.
2. **Setup:** `git pull`, `npm ci`, `npx playwright install chromium`.
3. **Has the harvest settled?** Read `<pack>/weekly/snapshots/<monday>.settled.json` (for a top-up, `D.settled.json`: step 1 already checked it) (`git pull` first).
   - **Present, `"ready"` false:** (2026-12-14: nothing re-polled, so the week was never built.) If the file's commit is older than 20 min, request a fresh poll exactly as in the next bullet (empty commit, push `snapshot-request/<ts>`); the job itself now re-polls every 5 min on Mondays. Then stop: the next hourly fire reads the result.
   - **Missing (2026-11-30, the cron never fires on its own two Mondays running):** do not wait for GitHub's cron. Request the snapshot
     yourself: `git commit --allow-empty -m "snapshot request" && git push origin HEAD:refs/heads/snapshot-request/$(date +%s)` (**the empty commit is mandatory**: master's tip is always the bot's "harvest snapshot [skip ci]" commit and GitHub starts no run for a push whose head commit says `[skip ci]`; that is why 2026-12-07 never got a snapshot) (any push to `snapshot-request/*` runs `weekly-snapshot.yml`,
     which writes the snapshot to master and deletes the branch). Then every 20 s for up to 6 min: `git pull`, look for the file. Found:
     go on. Still missing after 6 min: if this is the 12:10 fire open the issue "Weekly build: harvest snapshot missing" (comment if open),
     otherwise stop, the next fire asks again. If the push is refused, say so in that issue.
   - Otherwise continue and keep its `reason` and `missing` (reason `deadline` with a missing province goes into the PR body in the first line).
4. **Photos reachable?** `node scripts/weekly/fetch-photos.js --preflight`. Exit 4: open the issue "Weekly build
   cannot reach the product photos" and stop. Never build a pack without photos.
5. `git switch -c weekly/<monday>`. copy `<pack>/weekly/snapshots/<monday>.snapshot.json` to `/tmp/snap.json` (it must exist: it is written when the harvest settles).
6. `node scripts/weekly/build-week.js <monday> --snapshot=/tmp/snap.json`. Read `<pack>/weekly/<monday>/needs.json`.
7. **Judgement the scripts cannot make** (write only into the two caches, both `{sku: ...}`; take names from the snapshot):
   - `<pack>/tools/categories.json`: for each SKU in `needs.category` set `{"cat":"grocery"}` (food, drink, pantry,
     fresh, frozen, pet food), `{"cat":"tech"}` (TVs, computers, audio, cameras, consoles) or `{"cat":"home"}`
     (everything else). Jewellery, mobile devices and anything Costco will not price-adjust: `{"cat":"skip"}`.
   - `<pack>/tools/tags.json`: for each SKU in `needs.tags` write `{"en":[2-3 short lines],"fr":[...]}` in the style of
     `<pack>/scenes/weeks/2026-11-15-grocery.json` (brand, product, size). Quebec French, localised not translated. Never
     invent a size or count that is not in the product name.
   - `needs.frenchReview`: the French name fell back to English: write the Quebec French tag lines.
8. Run `build-week.js` again, then `node scripts/weekly/fetch-photos.js <monday> --all`, then `build-week.js` once more so the
   items with photos enter the carousels. **Missing photos: one chain, the same on every build (Monday, catch-up, fill, weekday
   top-up; Maxim, 2026-11-24), tried in this order for each SKU still without a photo. No photo is never a reason to drop an item
   until every step down to (4) has been tried:**
   1. **The catalogue** (what `fetch-photos.js` just tried: the PriceBack photo route, `costco/<sku>.jpg`).
   2. **Harvest the item's own photo** and save it to the catalogue: `node scripts/weekly/harvest-photo.js <sku> "<name from the
      snapshot>" --upload`. It searches costco.ca, then costcobusinesscentre.ca, and accepts only an image whose file name carries
      the item number (the number alone decides the product, never the printed name). Same-Day is the third place, by hand
      (`www.costco.ca/p/-/item/<sku>` works for costco.ca items). `--upload` needs `ADMIN_TOKEN` in the environment (a cloud
      routine has none: the photo then lives in the run's cache only and the PR lists "harvested, not in the catalogue: <skus>" so
      Maxim can upload it). Exit 6 means Costco's hosts are blocked from this machine (cloud sandboxes): go to (3) without retrying.
   3. **The exact same product** (same brand and product, another size, count or variant, with a photo in the catalogue, the cache or
      the snapshot): use it, record `{"use": "<sku>", "kind": "same-product"}` in `<pack>/tools/photo-substitutes.json`.
   4. **A TV: any TV of the same brand** (any LG TV works for an LG TV, any model): use any photo of that brand's TV, kind
      `same-brand-tv`.
   5. **Any other same-brand but different model: ask first.** A routine cannot ask mid-run, so write the proposal with
      `"approved": false`, leave the item out, and list it in the PR under "Photo substitutes awaiting Maxim" (SKU, name, proposed SKU,
      why); once Maxim sets `approved: true` the next build uses it.
   Run `fetch-photos.js <monday> --all` again after editing the substitutes file (it copies the substitute into
   `<pack>/scenes/.cache/<sku>.jpg`; a harvested photo is already there). Never use another brand, another product type, or a
   lifestyle photo. If nothing qualifies, leave the item out and list it in the PR.
9. **Render, score, fix, repeat: three rounds, always.** Never end the run after round 1, never stop to ask: the run
   finishes only when every carousel has passed or used its three rounds, then the PR is opened.
   Round loop for each `<pack>/scenes/weeks/<monday>-*.json`:
   1. `node <pack>/scenes/render.js weeks/<name>.json`. Look at the cover, an item slide, a slide with a small province
      amount and the end card yourself.
   2. Ask a separate reviewer agent (Agent tool, fresh context) to score it against `weekly/RUBRIC.md` (it gets the slides
      and the caption, not your reasoning; run the carousels' reviewers in parallel). Use `scripts/weekly/lib/score.js`.
   3. Apply every fix the rubric accepts: (a) `rejectPhotos` SKUs go into `<pack>/tools/photo-rejects.json` (a JSON array),
      then re-run `build-week.js` so the next-biggest items take their place, fetch their photos and re-render;
      (b) a data fix (a tag line, a size that disagrees with the photo, five near-identical size variants of one product:
      keep the biggest saving, drop the rest); (c) a renderer defect: fix it in `scenes/render.js` and re-render EVERY
      carousel. A reviewer fix that changes the house design or RUBRIC "known house design" is **not applied and not a
      reason to stop**: score on without it.
   4. Re-score. At most 3 rounds. A carousel still under 9.0 after round 3 is removed from this week (delete its PNG
      folder) and listed in the PR with its sub-scores. A carousel that passes is kept as it is.
   Save every round's sub-scores to `<pack>/weekly/<monday>/scores.json`.
10. **Reels** (warehouse carousels only, one basket reel per language per carousel): `node
    <pack>/reels/pick-track.js <monday> --record` prints the approved track or `null`; with `null` build the no-music
    copy and say so in the PR. Config format: `<pack>/reels/2026-11-15-grocery-basket.json`, with `weeks` naming the week
    file. Render with `REEL_MUSIC_FILE=<pack>/reels/music/<track.file> node follower-reel.js <config> <en|fr> <out.mp4>` into
    `<pack>/weekly/<monday>/reels/` (committed to the weekly branch: GitHub hosts the reels for now, Maxim 2026-11-16). Score each reel on the rubric from stills (`--stills`), with the same loop as step 9 (three rounds; score it as RUBRIC.md "How to score a reel" says: the approved structure is the 1.0 baseline, deduct only for an execution defect in a still; fix execution
    defects in `reels/follower-reel.js`, never the approved reel structure). Reels are served from the repo's raw GitHub URL
    (the publisher's default); list them in the PR.
    **Music and cover are a gate, not a hope (Maxim, 2026-11-24: a Monday pack went out of the build without them, unchecked).**
    Every reel needs (a) the approved track mixed in, never `--silent`, never a missing `REEL_MUSIC_FILE`, and (b) its cover:
    `node <pack>/reels/follower-reel.js <config> <en|fr> <pack>/weekly/<monday>/reels/<key>-<lang>-cover.jpg --cover`
    (the hook frame with the product grid, banner and end date; it refuses when the photos for the grid are not in `scenes/.cache`:
    run `fetch-photos.js <monday> --all` first: it fetches every item of the week, not only `needs.json`). Then run
    `FFMPEG=<path if ffmpeg is not on PATH> node scripts/weekly/check-reels.js <monday>`: it must print `ok` for every reel (audio
    stream present, mean volume between -35 and -8 dB, cover 1080x1920). **A `FAIL` is fixed and re-run; never wire or merge
    a failing reel.** `make-media.js` registers the cover, and a reel slot without one stays `needs_content`; the publisher
    sends it to Instagram as `cover_url` and refuses a reel that has none.
11. **Media and captions:** `node scripts/weekly/make-media.js <monday>`. For every slot in
    `<pack>/weekly/<monday>/content.json` `available` write `captions[<slotId>] = {"instagram": ..., "facebook": ...}`
    in the slot's language: a scroll-stopping first line with a concrete number, one ask only, 5 relevant hashtags,
    Instagram says "link in bio", Facebook carries the store links. Do NOT add the disclaimer: the publisher appends it.
    `make-media.js` registers every rendered reel (`weekly/<monday>/reels/<key>-<lang>.mp4`) as its slot's asset, so a reel you rendered in step 10 has a slot to caption: write its caption too (the reel's language, same rules). Friday's recap and Sunday's how-to stay `needs_content` unless you also have their assets.
12. `node scripts/weekly/make-schedule.js <monday>`, `node --test scripts/weekly/lib/*.test.js`,
    `node scripts/check-copy.js`. Commit, push `weekly/<monday>`, open a PR "Weekly pack <monday>" whose body lists:
    harvest reason, per carousel the items and score, every item left out and why, reels status, and the slot table.
    If every carousel passed and the checks are green, merge it (squash) and delete the branch; otherwise leave it open
    and say what needs Maxim.

## Top-up check: planned, not registered (why)

Maxim asked for the build to follow the harvest's biggest days. Measured over four weeks, Monday brings about 360 new
products; Tuesday, Friday and Saturday sometimes 50 to 120; every other day 7 to 40. The weekly build already covers
Monday. A top-up for the rest of the week needs two things that do not exist yet, so it is not registered:

1. A `--only-slots=<ids>` mode in `build-week.js` / `make-media.js` that rebuilds only the slots not yet published
   (the Friday recap and the Saturday regional carousel). Re-running the whole week would rewrite files for slots that
   already went out.
2. A rule for which new savings qualify (proposal: 15 or more new products, or any new saving of $50 or more, since the
   weekly pack was merged), measured from `created_at`.

Until then the weekly build's Monday list is what the week uses, and anything that arrives later waits for the next Monday.
