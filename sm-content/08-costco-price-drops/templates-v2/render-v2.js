#!/usr/bin/env node
// Weekly price-drop carousels, template family v2 (Maxim, 2026-12-03).
//
//   node sm-content/08-costco-price-drops/templates-v2/render-v2.js <week file> [--template=auto|fresh|receipt|pop|sky]
//        [--lang=en|fr] [--carousel=<id>] [--max=18] [--out=<dir>] [--cache=<photo dir>]
//
// Same week files as scenes/render.js (scenes/weeks/<week>.json): every number comes from there, nothing is typed here.
// Four light templates, never a dark one (Maxim 2026-12-03 18:37: "dont do dark at all"). Each carousel of a week gets
// a different template and the set rotates every week (templateFor() below), so two posts in a row never look the same.
// One item per slide, the cover stays plain (no product, no province summary: scripts/weekly/lib/cover.test.js),
// the end card is last. Provinces are shown as a small tile map of Canada instead of a row of chips.
// Product photos: scenes/.cache/<item #>.jpg (white-background packshots; the white disappears with mix-blend-mode).
"use strict";
const fs = require("fs");
const path = require("path");

const HERE = __dirname;
const PACK = path.join(HERE, "..");
const FONTS = path.join(HERE, "fonts");
const BADGES = path.join(PACK, "..", "06-launch", "badges");
const MARK = path.join(PACK, "scenes", "mark.png");

const args = Object.fromEntries(process.argv.slice(3).map((a) => a.replace(/^--/, "").split("=")));
const weekFile = process.argv[2];
if (!weekFile) { console.error("usage: render-v2.js <week file> [--template=…] [--lang=en|fr] [--carousel=id] [--max=n] [--out=dir]"); process.exit(2); }
const WEEK = JSON.parse(fs.readFileSync(path.isAbsolute(weekFile) ? weekFile : path.join(PACK, "scenes", "weeks", weekFile), "utf8"));
const LANG = args.lang || WEEK.audience || "en";
const CACHE = args.cache || path.join(PACK, "scenes", ".cache");
const MAX = +(args.max || 18);

// ---------------------------------------------------------------- copy (EN / FR, localised, never translated word for word)
const T = {
  en: {
    brandTop: "Costco Canada drops", newDrops: "New price drops", endingFirst: "Ending first", eachSlide: "Every slide shows its own end date.",
    drops: (n) => `${n} price drops`, bought: "Bought these in the last 30 days?", claimUpTo: (x) => `Claim up to ${x} back`,
    paid: (x) => `Paid ${x} in the last 30 days?`, claim: (x) => `Claim ${x} back`, was: "Regular", now: "Price at register", off: "Instant savings",
    ends: (d) => `Ends ${d}`, item: "Item", seenIn: (k, n) => `Seen in ${k} of ${n} provinces`, bizKey: "Business Centres only",
    pitch: "Scan your Costco receipt. We tell you when the price drops.", free: "Free to download · price-drop tracker free to try",
    follow: "Follow @priceback.ca", every: "New drops every week.", more: "+ hundreds more hidden savings, only in the PriceBack app",
    dontMiss: "Don't miss the next one", swipe: "Swipe",
    fine: (where, d) => `Price seen at Costco in ${where} on ${d}. Adjustment terms are set by the retailer. PriceBack is an independent app, not affiliated with Costco.`,
    fineCover: (d) => `Prices seen at Costco on ${d}. Each slide names its own end date and provinces. Adjustment terms are set by the retailer. PriceBack is an independent app, not affiliated with Costco.`,
    fineEnd: "PriceBack is an independent app, not affiliated with Costco. Adjustment terms are set by the retailer.",
    money: (v) => "$" + Number(v).toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), whole: (v) => "$" + Number(v).toLocaleString("en-CA", { minimumFractionDigits: Number.isInteger(+v) ? 0 : 2, maximumFractionDigits: 2 }),
    date: (s) => { const [y, m, d] = s.split("-").map(Number); return `${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][m - 1]} ${d}`; },
    dateLong: (s) => { const [y, m, d] = s.split("-").map(Number); return `${["January","February","March","April","May","June","July","August","September","October","November","December"][m - 1]} ${d}, ${y}`; },
  },
  fr: {
    brandTop: "Baisses Costco Canada", newDrops: "Nouvelles baisses de prix", endingFirst: "Premières fins", eachSlide: "Chaque image indique sa propre date de fin.",
    drops: (n) => `${n} baisses de prix`, bought: "Acheté dans les 30 derniers jours?", claimUpTo: (x) => `Réclamez jusqu'à ${x}`,
    paid: (x) => `Payé ${x} dans les 30 derniers jours?`, claim: (x) => `Réclamez ${x}`, was: "Prix régulier", now: "Prix à la caisse", off: "Économies instantanées",
    ends: (d) => `Fin le ${d}`, item: "Article", seenIn: (k, n) => `Vu dans ${k} provinces sur ${n}`, bizKey: "Centres Costco Entreprise seulement",
    pitch: "Scannez votre reçu Costco. On vous avertit si le prix baisse.", free: "Téléchargement gratuit · suivi des baisses à essayer gratuitement",
    follow: "Suivez @priceback.ca", every: "De nouvelles baisses chaque semaine.", more: "+ des centaines de rabais cachés, exclusivement dans l'app PriceBack",
    dontMiss: "Ne manquez pas la prochaine", swipe: "Glissez",
    fine: (where, d) => `Prix vu chez Costco en ${where} le ${d}. Les conditions d'ajustement sont fixées par le détaillant. PriceBack est une app indépendante, non affiliée à Costco.`,
    fineCover: (d) => `Prix vus chez Costco le ${d}. Chaque image indique sa date de fin et ses provinces. Les conditions d'ajustement sont fixées par le détaillant. PriceBack est une app indépendante, non affiliée à Costco.`,
    fineEnd: "PriceBack est une app indépendante, non affiliée à Costco. Les conditions d'ajustement sont fixées par le détaillant.",
    money: (v) => Number(v).toLocaleString("fr-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " $", whole: (v) => Number(v).toLocaleString("fr-CA", { minimumFractionDigits: Number.isInteger(+v) ? 0 : 2, maximumFractionDigits: 2 }) + " $",
    date: (s) => { const [y, m, d] = s.split("-").map(Number); return `${d} ${["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."][m - 1]}`; },
    dateLong: (s) => { const [y, m, d] = s.split("-").map(Number); return `${d} ${["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"][m - 1]} ${y}`; },
  },
}[LANG];

// ---------------------------------------------------------------- the four templates (all light)
const TEMPLATES = {
  fresh:   { name: "Fresh",   bg: "radial-gradient(55% 30% at 50% 30%,rgba(190,242,100,.55),transparent 70%),linear-gradient(180deg,#fbfff7,#e6f5e6)", ink: "#062016", muted: "#4b6358", accent: "#16a34a", pill: "#062016", pillInk: "#bef264", sticker: "#bef264", stickerInk: "#062016", tileOn: "#062016", tileOnInk: "#bef264", head: "IT", body: "PJ" },
  receipt: { name: "Receipt", bg: "repeating-linear-gradient(0deg,rgba(0,0,0,.018) 0 1px,transparent 1px 4px),linear-gradient(180deg,#fdfaf3,#f4eddf)", ink: "#1d1b17", muted: "#6b645a", accent: "#d7263d", pill: "#1d1b17", pillInk: "#fdfaf3", sticker: "#d7263d", stickerInk: "#ffffff", tileOn: "#1d1b17", tileOnInk: "#fdfaf3", head: "MONO", body: "MONO" },
  pop:     { name: "Pop",     bg: "radial-gradient(50% 35% at 70% 25%,rgba(255,255,255,.55),transparent 70%),linear-gradient(160deg,#fff06a,#ffd43b)", ink: "#111111", muted: "#4a4426", accent: "#ff4d3d", pill: "#111111", pillInk: "#fff06a", sticker: "#ff4d3d", stickerInk: "#ffffff", tileOn: "#111111", tileOnInk: "#fff06a", head: "IT", body: "PJ" },
  sky:     { name: "Sky",     bg: "radial-gradient(60% 35% at 30% 20%,rgba(255,255,255,.9),transparent 70%),linear-gradient(170deg,#eef5ff,#d4e5ff)", ink: "#0b1f44", muted: "#4a5d80", accent: "#2563eb", pill: "#0b1f44", pillInk: "#cfe1ff", sticker: "#2563eb", stickerInk: "#ffffff", tileOn: "#2563eb", tileOnInk: "#ffffff", head: "SERIF", body: "PJ" },
};
const ORDER = ["fresh", "pop", "receipt", "sky"];
function isoWeek(s) { const d = new Date(s + "T12:00:00Z"); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 86400000 + 1) / 7); }
// Rotation: carousel i of ISO week w gets ORDER[(w + i) % 4]. Same week, different categories = different looks;
// the same category moves to the next look the week after.
function templateFor(weekDate, i) { return ORDER[(isoWeek(weekDate) + i) % ORDER.length]; }

// ---------------------------------------------------------------- province tile map (Canada as a cartogram)
const ALL = ["BC", "AB", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];
const TILE = { BC: [0, 1], AB: [1, 1], SK: [2, 1], MB: [3, 1], ON: [4, 1], QC: [5, 1], NL: [6.25, 0.1], PE: [6.65, 1.2], NB: [5.7, 2.15], NS: [6.75, 2.3] };
function provinceMap(t, provinces, bizOnly = [], unit = 54) {
  const w = 7.75 * unit, h = 3.3 * unit, s = unit - 6;
  const cell = (p) => {
    const [x, y] = TILE[p]; const on = provinces.includes(p), bz = !on && bizOnly.includes(p);
    const st = on ? `background:${t.tileOn};color:${t.tileOnInk};` : bz ? `background:repeating-linear-gradient(135deg,#ffe14d 0 6px,#fff3a6 6px 12px);color:#111;` : `background:transparent;color:${t.muted};opacity:.45;border:2px dashed ${t.muted};`;
    return `<div style="position:absolute;left:${x * unit}px;top:${y * unit}px;width:${s}px;height:${s}px;border-radius:${t === TEMPLATES.receipt ? 4 : t === TEMPLATES.pop ? 10 : 14}px;${st}display:flex;align-items:center;justify-content:center;font-family:${t === TEMPLATES.receipt ? "MONO" : "PJ"};font-weight:800;font-size:${unit * 0.33}px;${t === TEMPLATES.pop && on ? "box-shadow:4px 4px 0 #111;border:2px solid #111;" : ""}">${p}</div>`;
  };
  const k = ALL.filter((p) => provinces.includes(p)).length;
  return `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:8px"><div style="position:relative;width:${w}px;height:${h}px">${ALL.map(cell).join("")}</div>
    <div style="font-family:PJ;font-weight:800;font-size:21px;line-height:1.25;color:${t.ink}">${T.seenIn(k, ALL.length)}${bizOnly.length ? `<div style="font-weight:600;font-size:18px;color:${t.muted};margin-top:6px"><span style="display:inline-block;width:16px;height:16px;vertical-align:-2px;background:repeating-linear-gradient(135deg,#ffe14d 0 4px,#fff3a6 4px 8px);border-radius:3px"></span> ${T.bizKey}</div>` : ""}</div></div>`;
}

// ---------------------------------------------------------------- shared bits
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const file = (p) => "file://" + p;
const fontCSS = `@font-face{font-family:IT;src:url(${file(path.join(FONTS, "InterTight[wght].ttf"))});font-weight:100 900}
@font-face{font-family:PJ;src:url(${file(path.join(FONTS, "PlusJakartaSans[wght].ttf"))});font-weight:200 800}
@font-face{font-family:MONO;src:url(${file(path.join(FONTS, "IBMPlexMono-Regular.ttf"))});font-weight:400}
@font-face{font-family:MONO;src:url(${file(path.join(FONTS, "IBMPlexMono-Bold.ttf"))});font-weight:700}
@font-face{font-family:SERIF;src:url(${file(path.join(FONTS, "DMSerifDisplay-Regular.ttf"))})}
*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden}`;
const badges = () => ({ apple: file(path.join(BADGES, "app-store-en.svg")), google: file(path.join(BADGES, LANG === "fr" ? "google-play-fr.png" : "google-play-en.png")) });
const dots = (t, i, n) => `<div style="position:absolute;left:0;right:0;bottom:14px;text-align:center">${Array.from({ length: n }, (_, k) => `<i style="display:inline-block;height:9px;border-radius:5px;margin:0 4px;width:${k === i ? 26 : 9}px;background:${k === i ? t.accent : "rgba(0,0,0,.18)"}"></i>`).join("")}</div>`;
const H = (t) => (t.head === "SERIF" ? "font-family:SERIF;font-weight:400;letter-spacing:-1px" : t.head === "MONO" ? "font-family:MONO;font-weight:700;letter-spacing:-2px" : "font-family:IT;font-weight:800;letter-spacing:-3px");
const B = (t) => (t.body === "MONO" ? "font-family:MONO" : "font-family:PJ");
const pill = (t, txt) => `<span style="display:inline-block;${B(t)};font-weight:800;font-size:23px;letter-spacing:4px;text-transform:uppercase;color:${t.pillInk};background:${t.pill};padding:9px 20px;border-radius:${t === TEMPLATES.receipt ? 4 : 999}px">${txt}</span>`;
const download = (t, bottom = 104) => { const b = badges(); return `<div style="position:absolute;left:56px;right:56px;bottom:${bottom}px;display:flex;align-items:center;gap:18px">
  <img src="${file(MARK)}" style="width:64px;height:64px;border-radius:16px"/>
  <div style="flex:1;color:${t.ink}"><div style="font-family:PJ;font-weight:700;font-size:${LANG === "fr" ? 19 : 21}px;line-height:1.22">${T.pitch}</div><div style="font-family:PJ;font-weight:700;font-size:${LANG === "fr" ? 17 : 19}px;color:${t.accent};margin-top:3px">${T.free}</div></div>
  <img src="${b.apple}" style="height:54px"/><img src="${b.google}" style="height:54px"/></div>`; };
const fine = (t, txt, bottom = 38) => `<div style="position:absolute;left:56px;right:56px;bottom:${bottom}px;${B(t)};font-weight:500;font-size:16px;line-height:1.35;color:${t.muted}">${txt}</div>`;
const frame = (t, inner) => `<div style="position:relative;width:1080px;height:1350px;overflow:hidden;background:${t.bg};color:${t.ink}">${inner}</div>`;

// ---------------------------------------------------------------- cover (plain: hook, date, count, total, legal line; never a product)
function claimCover(t, c, n, slides) {
  const tot = c.total, first = c.firstEnd, seen = c.seen;
  const receiptTop = t === TEMPLATES.receipt ? `<div style="position:absolute;left:0;right:0;top:0;height:22px;background:radial-gradient(circle at 11px -2px,transparent 12px,#fdfaf3 13px) 0 0/22px 22px repeat-x;filter:drop-shadow(0 2px 0 rgba(0,0,0,.08))"></div>` : "";
  return frame(t, `${receiptTop}
  <div style="position:absolute;top:70px;left:64px;right:64px">${pill(t, `${esc(c.category)} · ${T.brandTop}`)}
   <div style="${H(t)};font-size:${t.head === "SERIF" ? 120 : 112}px;line-height:.98;margin-top:34px">${T.newDrops}</div>
   <div style="${B(t)};font-weight:700;font-size:38px;margin-top:34px;color:${t.muted}">${T.endingFirst}</div>
   <div style="${H(t)};font-size:150px;line-height:1;color:${t.accent};margin-top:4px">${T.date(first)}</div>
   <div style="${B(t)};font-weight:600;font-size:26px;margin-top:14px;color:${t.muted}">${T.eachSlide}</div></div>
  <div style="position:absolute;left:64px;right:64px;top:800px;${t === TEMPLATES.pop ? "background:#fff;border:4px solid #111;box-shadow:10px 10px 0 #111;" : t === TEMPLATES.receipt ? "background:#fff;border:2px dashed #1d1b17;" : "background:rgba(255,255,255,.75);box-shadow:0 20px 50px rgba(0,0,0,.08);"}border-radius:${t === TEMPLATES.receipt ? 6 : 34}px;padding:34px 40px;text-align:center">
   <div style="${H(t)};font-size:124px;line-height:1">${n}</div><div style="${B(t)};font-weight:800;font-size:40px;margin-top:6px">${T.drops(n).replace(/^\d+ /, "")}</div></div>
  <div style="position:absolute;left:64px;right:64px;bottom:150px;display:flex;align-items:center;justify-content:space-between;background:${t.pill};color:${t.pillInk};border-radius:${t === TEMPLATES.receipt ? 6 : 28}px;padding:22px 30px">
   <div><div style="${B(t)};font-weight:700;font-size:25px">${T.bought}</div><div style="${H(t)};font-size:50px;line-height:1.1">${T.claimUpTo(T.whole(tot))}</div></div>
   <div style="${B(t)};font-weight:800;font-size:30px">${T.swipe} &rarr;</div></div>
  ${fine(t, T.fineCover(T.dateLong(seen)), 50)}${dots(t, 0, slides)}`);
}

// ---------------------------------------------------------------- one item per slide
function itemSlide(t, c, it, i, n, slides) {
  const [brand, name, size] = it.tag[LANG] || it.tag.en;
  const photo = path.join(CACHE, `${it.sku}.jpg`);
  if (!fs.existsSync(photo)) throw new Error(`no photo for ${it.sku}: ${photo} (no clean photo, no post)`);
  const where = (it.provinces || []).join(", ");
  const stage = t === TEMPLATES.pop
    ? `<div style="position:absolute;left:250px;top:120px;width:580px;height:580px;border-radius:50%;background:#fff;border:5px solid #111;box-shadow:14px 14px 0 #111"></div>`
    : t === TEMPLATES.receipt
      ? `<div style="position:absolute;left:190px;top:128px;width:700px;height:520px;background:#fff;box-shadow:0 14px 30px rgba(0,0,0,.12);transform:rotate(-1.2deg)"></div><div style="position:absolute;left:470px;top:110px;width:140px;height:40px;background:rgba(240,220,150,.75);transform:rotate(-3deg)"></div>`
      : t === TEMPLATES.sky
        ? `<div style="position:absolute;left:150px;top:126px;width:780px;height:540px;border-radius:44px;background:rgba(255,255,255,.65);border:2px solid rgba(255,255,255,.9);box-shadow:0 30px 60px rgba(37,99,235,.12)"></div>`
        : `<div style="position:absolute;left:290px;top:560px;width:500px;height:80px;border-radius:50%;background:radial-gradient(closest-side,rgba(6,32,22,.22),transparent)"></div>`;
  const stickerShape = t === TEMPLATES.receipt
    ? `border:5px double ${t.sticker};color:${t.sticker};background:transparent;border-radius:50%;width:250px;height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-14deg);opacity:.92`
    : t === TEMPLATES.pop
      ? `background:${t.sticker};color:${t.stickerInk};border:4px solid #111;box-shadow:8px 8px 0 #111;border-radius:26px;padding:16px 26px;transform:rotate(-7deg)`
      : `background:${t.sticker};color:${t.stickerInk};border-radius:36px;padding:16px 28px;transform:rotate(-7deg);box-shadow:0 14px 30px rgba(0,0,0,.18)`;
  const priceBlock = t === TEMPLATES.receipt
    ? `<div style="font-family:MONO;font-size:30px;line-height:1.6;margin-top:18px;width:560px">
        <div style="display:flex"><span>${T.was.toUpperCase()}</span><span style="flex:1;border-bottom:3px dotted ${t.muted};margin:0 10px 12px"></span><span>${T.money(it.regular)}</span></div>
        <div style="display:flex;color:${t.accent}"><span>${T.off.toUpperCase()}</span><span style="flex:1;border-bottom:3px dotted ${t.accent};margin:0 10px 12px"></span><span>-${T.money(it.off)}</span></div>
        <div style="display:flex;font-weight:700;font-size:50px;border-top:3px solid ${t.ink};margin-top:6px;padding-top:4px"><span style="font-size:30px;align-self:center">${T.now.toUpperCase()}</span><span style="flex:1"></span><span>${T.money(it.price)}</span></div></div>`
    : `<div style="display:flex;align-items:flex-end;gap:28px;margin-top:20px">
        <div><div style="${B(t)};font-weight:700;font-size:19px;letter-spacing:2px;text-transform:uppercase;color:${t.muted}">${T.was}</div><div style="font-family:IT;font-weight:700;font-size:${T.money(it.regular).length > 8 ? 36 : 44}px;color:${t.muted};text-decoration:line-through;text-decoration-thickness:4px">${T.money(it.regular)}</div></div>
        <div><div style="${B(t)};font-weight:700;font-size:19px;letter-spacing:2px;text-transform:uppercase;color:${t.accent}">${T.now}</div><div style="${t.head === "SERIF" ? "font-family:SERIF;font-weight:400" : "font-family:IT;font-weight:800;letter-spacing:-3px"};font-size:${T.money(it.price).length > 8 ? 76 : 96}px;line-height:.95">${T.money(it.price)}</div></div></div>`;
  return frame(t, `
  <div style="position:absolute;top:50px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center">${pill(t, `${esc(c.category)} · ${i + 1}/${n}`)}
   <span style="${B(t)};font-weight:700;font-size:23px;color:${t.ink};background:rgba(255,255,255,.7);border:2px solid rgba(0,0,0,.08);padding:7px 18px;border-radius:${t === TEMPLATES.receipt ? 4 : 999}px">Costco · ${T.ends(T.date(it.exp))}</span></div>
  ${stage}
  <div style="position:absolute;left:0;right:0;top:${t === TEMPLATES.pop ? 160 : 150}px;height:${t === TEMPLATES.pop ? 500 : 470}px;display:flex;align-items:center;justify-content:center">
   <img src="${file(photo)}" style="max-width:${t === TEMPLATES.pop ? 420 : 600}px;max-height:${t === TEMPLATES.pop ? 400 : 430}px;object-fit:contain;mix-blend-mode:multiply"/></div>
  <div style="position:absolute;right:60px;top:${t === TEMPLATES.receipt ? 110 : 132}px;text-align:center;${stickerShape}">
   <div style="${B(t)};font-weight:800;font-size:21px;letter-spacing:3px">${LANG === "fr" ? "BAISSE DE PRIX" : "PRICE DROP"}</div>
   <div style="${t.head === "MONO" ? "font-family:MONO;font-weight:700" : "font-family:IT;font-weight:800"};font-size:${t === TEMPLATES.receipt ? 72 : 100}px;line-height:.95;letter-spacing:-3px">-${T.whole(it.off)}</div></div>
  <div style="position:absolute;left:56px;right:56px;top:${t === TEMPLATES.pop ? 720 : 690}px">
   <div style="${B(t)};font-weight:800;font-size:23px;letter-spacing:3px;text-transform:uppercase;color:${t.accent}">${esc(brand)}</div>
   <div style="${t.head === "SERIF" ? "font-family:SERIF;font-weight:400;letter-spacing:-.5px" : t.head === "MONO" ? "font-family:MONO;font-weight:700;letter-spacing:-1px" : "font-family:IT;font-weight:800;letter-spacing:-1.5px"};font-size:${t.head === "SERIF" ? 54 : 48}px;line-height:1.05;margin-top:4px">${esc(name)}</div>
   <div style="${B(t)};font-weight:500;font-size:24px;color:${t.muted};margin-top:6px">${esc(size)} · ${T.item} ${it.sku}</div>
   <div style="display:flex;justify-content:space-between;align-items:flex-end">${priceBlock}
   <div style="flex:none;margin-left:16px">${provinceMap(t, it.provinces || [], it.bizOnly || [], 47)}</div></div></div>
  <div style="position:absolute;left:56px;right:56px;bottom:186px;display:flex;align-items:center;justify-content:space-between;background:${t.pill};color:${t.pillInk};border-radius:${t === TEMPLATES.receipt ? 6 : 24}px;padding:14px 16px 14px 26px">
   <div style="${B(t)};font-weight:700;font-size:27px">${T.paid(T.money(it.regular))}</div>
   <div style="${t.head === "MONO" ? "font-family:MONO;font-weight:700" : "font-family:IT;font-weight:800"};font-size:38px;color:${t.stickerInk};background:${t.sticker};border-radius:${t === TEMPLATES.receipt ? 4 : 16}px;padding:4px 18px">${T.claim(T.whole(it.off))}</div></div>
  ${download(t, 96)}${fine(t, T.fine(where, T.dateLong(it.seen)), 30)}${dots(t, i + 1, slides)}`);
}

// ---------------------------------------------------------------- end card
function endCard(t, slides) {
  const b = badges();
  return frame(t, `<div style="position:absolute;top:150px;left:64px;right:64px;text-align:center">${pill(t, T.dontMiss)}
   <div style="${H(t)};font-size:${t.head === "SERIF" ? 116 : 104}px;line-height:1;margin-top:36px">${T.every}</div>
   <div style="${B(t)};font-weight:800;font-size:44px;margin-top:40px;color:${t.accent}">${T.follow}</div>
   <div style="${B(t)};font-weight:700;font-size:28px;margin-top:26px;display:inline-block;background:${t.pill};color:${t.pillInk};border-radius:${t === TEMPLATES.receipt ? 4 : 999}px;padding:12px 26px">${T.more}</div></div>
  <div style="position:absolute;left:0;right:0;bottom:200px;display:flex;flex-direction:column;align-items:center;gap:24px">
   <div style="display:flex;align-items:center;gap:24px"><img src="${file(MARK)}" style="width:130px;height:130px;border-radius:32px"/><div style="font-family:IT;font-weight:800;font-size:84px;letter-spacing:-2px">PriceBack</div></div>
   <div style="${B(t)};font-weight:700;font-size:28px;color:${t.accent}">${T.free}</div>
   <div style="display:flex;gap:16px"><img src="${b.apple}" style="height:74px"/><img src="${b.google}" style="height:74px"/></div></div>
  ${fine(t, T.fineEnd, 50)}${dots(t, slides - 1, slides)}`);
}

// ---------------------------------------------------------------- render
(async () => {
  const { chromium } = require("playwright");
  const weekDate = (WEEK.week || path.basename(weekFile).slice(0, 10));
  const carousels = (WEEK.carousels || []).filter((c) => !args.carousel || c.id === args.carousel);
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}); const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [ci, car] of carousels.entries()) {
    const tplId = !args.template || args.template === "auto" ? templateFor(weekDate, ci) : args.template;
    const t = TEMPLATES[tplId]; if (!t) throw new Error(`unknown template ${tplId}`);
    const items = car.items.slice(0, MAX).map((sku) => ({ sku, ...WEEK.items[sku] }));
    const c = { category: (car.category && (car.category[LANG] || car.category.en)) || "", total: items.reduce((a, it) => a + Number(it.off), 0),
      firstEnd: items.map((it) => it.exp).sort()[0], seen: items.map((it) => it.seen).sort().slice(-1)[0] };
    const slides = items.length + 2;
    const pages = [claimCover(t, c, items.length, slides), ...items.map((it, i) => itemSlide(t, c, it, i, items.length, slides)), endCard(t, slides)];
    const out = path.resolve(args.out || path.join(PACK, "posts", weekDate, LANG, `${car.id}-v2-${tplId}`));
    fs.mkdirSync(out, { recursive: true });
    for (const [k, html] of pages.entries()) {
      const tmp = path.join(out, "_slide.html");
      fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${fontCSS}</style></head><body>${html}</body></html>`);
      await page.goto(file(tmp)); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
      const name = k === 0 ? "00-cover.png" : k === pages.length - 1 ? `${String(k).padStart(2, "0")}-end.png` : `${String(k).padStart(2, "0")}-${items[k - 1].sku}.png`;
      await page.screenshot({ path: path.join(out, name) }); fs.unlinkSync(tmp);
      console.log(`${tplId}: ${path.relative(process.cwd(), path.join(out, name))}`);
    }
  }
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });


