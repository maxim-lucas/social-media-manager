#!/usr/bin/env node
// Weekly price-drop carousels, template family v2 (Maxim, 2026-12-03).
//
//   node sm-content/08-costco-price-drops/templates-v2/render-v2.js <week file> [--template=auto|spotlight|receipt|ticket|bignumber]
//        [--lang=en|fr] [--carousel=<id>] [--max=18] [--out=<dir>] [--cache=<photo dir>]
//
// Same week files as scenes/render.js (scenes/weeks/<week>.json): every number comes from there, nothing is typed here.
// FOUR DIFFERENT LAYOUTS (not one layout in four colours), all in the PriceBack brand palette
// (sm-content/00-brand/palette.js: thermal paper, ink, emerald, the leaf red), all light and calm on the eye
// (Maxim 2026-12-03 19:19: "follow the brand colors always", "too heavy on the eye", "create few template designs").
// Each carousel of a week gets a different layout and the set rotates every week (templateFor()).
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
const { C } = require(path.join(PACK, "..", "00-brand", "palette.js"));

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


// ---------------------------------------------------------------- brand palette (00-brand/palette.js) + two light tints of it
const P = {
  paper: C.paperTop, paper2: C.paper, paper3: C.paperBottom, edge: C.paperEdge, ink: C.ink,
  emerald: C.emerald, emeraldDeep: C.emeraldDeep, glow: C.emeraldGlow, leaf: C.leaf,
  mint: "#e9f7f0", mintLine: "#cdeedd", muted: "#6b6253", white: "#fffdf8",
};
const ORDER = ["spotlight", "ticket", "receipt", "bignumber"];
function isoWeek(s) { const d = new Date(s + "T12:00:00Z"); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 86400000 + 1) / 7); }
// Rotation: carousel i of ISO week w gets ORDER[(w + i) % 4]. Same week, different categories = different layouts;
// the same category moves to the next layout the week after.
function templateFor(weekDate, i) { return ORDER[(isoWeek(weekDate) + i) % ORDER.length]; }

// ---------------------------------------------------------------- province tile map (Canada as a cartogram)
const ALL = ["BC", "AB", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];
const TILE = { BC: [0, 1], AB: [1, 1], SK: [2, 1], MB: [3, 1], ON: [4, 1], QC: [5, 1], NL: [6.25, 0.1], PE: [6.65, 1.2], NB: [5.7, 2.15], NS: [6.75, 2.3] };
function provinceMap(provinces, bizOnly = [], unit = 46, o = {}) {
  const on = o.on || P.emerald, onInk = o.onInk || "#fff", off = o.off || P.edge, radius = o.radius ?? 12, font = o.font || "PJ";
  const w = 7.75 * unit, h = 3.3 * unit, s = unit - 6;
  const cell = (p) => {
    const [x, y] = TILE[p]; const seen = provinces.includes(p), bz = !seen && bizOnly.includes(p);
    const st = seen ? `background:${on};color:${onInk};` : bz ? `background:repeating-linear-gradient(135deg,#f5d35c 0 6px,#fbe9a8 6px 12px);color:${P.ink};` : `color:${off};border:2px dashed ${off};`;
    return `<div style="position:absolute;left:${x * unit}px;top:${y * unit}px;width:${s}px;height:${s}px;border-radius:${radius}px;${st}display:flex;align-items:center;justify-content:center;font-family:${font};font-weight:800;font-size:${Math.round(unit * 0.32)}px">${p}</div>`;
  };
  const k = ALL.filter((p) => provinces.includes(p)).length;
  return `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:8px"><div style="position:relative;width:${w}px;height:${h}px">${ALL.map(cell).join("")}</div>
    <div style="font-family:PJ;font-weight:700;font-size:20px;color:${P.muted}">${T.seenIn(k, ALL.length)}${bizOnly.length ? ` · <span style="display:inline-block;width:14px;height:14px;vertical-align:-1px;background:repeating-linear-gradient(135deg,#f5d35c 0 4px,#fbe9a8 4px 8px);border-radius:3px"></span> ${T.bizKey}` : ""}</div></div>`;
}

// ---------------------------------------------------------------- shared bits
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const file = (p) => "file://" + p;
const fontCSS = `@font-face{font-family:IT;src:url(${file(path.join(FONTS, "InterTight[wght].ttf"))});font-weight:100 900}
@font-face{font-family:PJ;src:url(${file(path.join(FONTS, "PlusJakartaSans[wght].ttf"))});font-weight:200 800}
@font-face{font-family:MONO;src:url(${file(path.join(FONTS, "IBMPlexMono-Regular.ttf"))});font-weight:400}
@font-face{font-family:MONO;src:url(${file(path.join(FONTS, "IBMPlexMono-Bold.ttf"))});font-weight:700}
@font-face{font-family:SERIF;src:url(${file(path.join(FONTS, "DMSerifDisplay-Regular.ttf"))})}
*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden;color:${P.ink}}`;
const badges = () => ({ apple: file(path.join(BADGES, "app-store-en.svg")), google: file(path.join(BADGES, LANG === "fr" ? "google-play-fr.png" : "google-play-en.png")) });
const dots = (i, n, on = P.emerald) => `<div style="position:absolute;left:0;right:0;bottom:14px;text-align:center">${Array.from({ length: n }, (_, k) => `<i style="display:inline-block;height:8px;border-radius:4px;margin:0 4px;width:${k === i ? 24 : 8}px;background:${k === i ? on : "rgba(23,21,18,.16)"}"></i>`).join("")}</div>`;
const frame = (bg, inner) => `<div style="position:relative;width:1080px;height:1350px;overflow:hidden;background:${bg}">${inner}</div>`;
const paperBg = `radial-gradient(70% 40% at 50% 28%,${P.white},transparent 70%),linear-gradient(180deg,${P.paper},${P.paper2})`;
const grain = `<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(23,21,18,.012) 0 1px,transparent 1px 3px)"></div>`;
// The download row: one calm line, the mark, the free line, Apple's and Google's unaltered badges.
const download = (bottom, color = P.ink) => { const b = badges(); return `<div style="position:absolute;left:56px;right:56px;bottom:${bottom}px;display:flex;align-items:center;gap:16px">
  <img src="${file(MARK)}" style="width:58px;height:58px;border-radius:14px"/>
  <div style="flex:1;color:${color}"><div style="font-family:PJ;font-weight:700;font-size:${LANG === "fr" ? 18 : 20}px;line-height:1.22">${T.pitch}</div><div style="font-family:PJ;font-weight:700;font-size:${LANG === "fr" ? 16 : 18}px;color:${P.emeraldDeep};margin-top:2px">${T.free}</div></div>
  <img src="${b.apple}" style="height:50px"/><img src="${b.google}" style="height:50px"/></div>`; };
const fine = (txt, bottom = 32, color = P.muted) => `<div style="position:absolute;left:56px;right:56px;bottom:${bottom}px;font-family:PJ;font-weight:500;font-size:15px;line-height:1.35;color:${color};opacity:.85">${txt}</div>`;
const photo = (it) => { const f = path.join(CACHE, `${it.sku}.jpg`); if (!fs.existsSync(f)) throw new Error(`no photo for ${it.sku}: ${f} (no clean photo, no post)`); return file(f); };
const nameOf = (it) => it.tag[LANG] || it.tag.en;
const bigPrice = (v, base) => (T.money(v).length > 8 ? Math.round(base * 0.8) : base);

// ================================================================ LAYOUT 1 · SPOTLIGHT
// Warm thermal-paper field, the product floating in a soft light, an emerald sticker. Calm, lots of air.
const spotlight = {
  cover(c, n, slides) { return frame(paperBg, `${grain}
    <div style="position:absolute;top:80px;left:70px;right:70px">
     <div style="font-family:PJ;font-weight:800;font-size:24px;letter-spacing:5px;text-transform:uppercase;color:${P.emeraldDeep}">${esc(c.category)} · ${T.brandTop}</div>
     <div style="font-family:IT;font-weight:800;font-size:118px;line-height:.96;letter-spacing:-4px;margin-top:30px">${T.newDrops}</div>
     <div style="font-family:PJ;font-weight:700;font-size:36px;margin-top:44px;color:${P.muted}">${T.endingFirst}</div>
     <div style="font-family:IT;font-weight:800;font-size:150px;line-height:1;letter-spacing:-5px;color:${P.emerald}">${T.date(c.firstEnd)}</div>
     <div style="font-family:PJ;font-weight:600;font-size:24px;margin-top:12px;color:${P.muted}">${T.eachSlide}</div></div>
    <div style="position:absolute;left:70px;right:70px;top:820px;display:flex;align-items:baseline;gap:20px">
     <div style="font-family:IT;font-weight:800;font-size:150px;line-height:1;letter-spacing:-5px">${n}</div><div style="font-family:PJ;font-weight:800;font-size:40px">${T.drops(n).replace(/^\d+ /, "")}</div></div>
    <div style="position:absolute;left:70px;right:70px;bottom:150px;display:flex;align-items:center;justify-content:space-between;background:${P.mint};border:2px solid ${P.mintLine};border-radius:28px;padding:22px 30px">
     <div><div style="font-family:PJ;font-weight:700;font-size:24px;color:${P.muted}">${T.bought}</div><div style="font-family:IT;font-weight:800;font-size:50px;letter-spacing:-1px;color:${P.emeraldDeep}">${T.claimUpTo(T.whole(c.total))}</div></div>
     <div style="font-family:PJ;font-weight:800;font-size:28px;color:${P.emeraldDeep}">${T.swipe} &rarr;</div></div>
    ${fine(T.fineCover(T.dateLong(c.seen)), 46)}${dots(0, slides)}`); },
  item(c, it, i, n, slides) { const [brand, name, size] = nameOf(it); return frame(paperBg, `${grain}
    <div style="position:absolute;top:52px;left:56px;right:56px;display:flex;justify-content:space-between;font-family:PJ;font-weight:800;font-size:22px;letter-spacing:3px;text-transform:uppercase;color:${P.emeraldDeep}"><span>${esc(c.category)} · ${i + 1}/${n}</span><span style="color:${P.muted};letter-spacing:1px;text-transform:none;font-weight:700">Costco · ${T.ends(T.date(it.exp))}</span></div>
    <div style="position:absolute;left:250px;top:560px;width:580px;height:70px;border-radius:50%;background:radial-gradient(closest-side,rgba(23,21,18,.16),transparent)"></div>
    <div style="position:absolute;left:0;right:0;top:120px;height:460px;display:flex;align-items:center;justify-content:center"><img src="${photo(it)}" style="max-width:600px;max-height:420px;object-fit:contain;mix-blend-mode:multiply"/></div>
    <div style="position:absolute;right:64px;top:118px;width:210px;height:210px;border-radius:50%;background:${P.emerald};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-8deg);box-shadow:0 12px 28px rgba(4,120,87,.25)">
     <div style="font-family:PJ;font-weight:800;font-size:18px;letter-spacing:2px">${LANG === "fr" ? "BAISSE" : "PRICE DROP"}</div><div style="font-family:IT;font-weight:800;font-size:76px;line-height:1;letter-spacing:-3px">-${T.whole(it.off)}</div></div>
    <div style="position:absolute;left:56px;right:56px;top:650px">
     <div style="font-family:PJ;font-weight:800;font-size:22px;letter-spacing:3px;text-transform:uppercase;color:${P.emeraldDeep}">${esc(brand)}</div>
     <div style="font-family:IT;font-weight:800;font-size:48px;line-height:1.05;letter-spacing:-1.5px;margin-top:4px">${esc(name)}</div>
     <div style="font-family:PJ;font-weight:500;font-size:23px;color:${P.muted};margin-top:6px">${esc(size)} · ${T.item} ${it.sku}</div>
     <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:22px">
      <div style="display:flex;align-items:flex-end;gap:26px">
       <div><div style="font-family:PJ;font-weight:700;font-size:18px;letter-spacing:2px;text-transform:uppercase;color:${P.muted}">${T.was}</div><div style="font-family:IT;font-weight:700;font-size:${bigPrice(it.regular, 42)}px;color:${P.muted};text-decoration:line-through;text-decoration-thickness:3px">${T.money(it.regular)}</div></div>
       <div><div style="font-family:PJ;font-weight:700;font-size:18px;letter-spacing:2px;text-transform:uppercase;color:${P.emeraldDeep}">${T.now}</div><div style="font-family:IT;font-weight:800;font-size:${bigPrice(it.price, 92)}px;line-height:.95;letter-spacing:-3px">${T.money(it.price)}</div></div></div>
      ${provinceMap(it.provinces || [], it.bizOnly || [], 42)}</div></div>
    <div style="position:absolute;left:56px;right:56px;bottom:182px;display:flex;align-items:center;justify-content:space-between;background:${P.mint};border:2px solid ${P.mintLine};border-radius:22px;padding:12px 14px 12px 24px">
     <div style="font-family:PJ;font-weight:700;font-size:26px">${T.paid(T.money(it.regular))}</div><div style="font-family:IT;font-weight:800;font-size:34px;color:#fff;background:${P.emeraldDeep};border-radius:14px;padding:6px 18px">${T.claim(T.whole(it.off))}</div></div>
    ${download(98)}${fine(T.fine((it.provinces || []).join(", "), T.dateLong(it.seen)), 28)}${dots(i + 1, slides)}`); },
};

// ================================================================ LAYOUT 2 · TICKET
// A white product stage on top, a mint data band below, and the price as a perforated coupon ticket.
const ticket = {
  cover(c, n, slides) { return frame(P.mint, `
    <div style="position:absolute;left:0;right:0;top:0;height:690px;background:${P.white};border-bottom:2px dashed ${P.mintLine}"></div>
    <div style="position:absolute;top:90px;left:70px;right:70px">
     <div style="display:inline-block;font-family:PJ;font-weight:800;font-size:22px;letter-spacing:4px;text-transform:uppercase;color:${P.emeraldDeep};border:2px solid ${P.emerald};border-radius:999px;padding:8px 20px">${esc(c.category)} · ${T.brandTop}</div>
     <div style="font-family:SERIF;font-size:132px;line-height:.98;margin-top:34px">${T.newDrops}</div>
     <div style="font-family:PJ;font-weight:600;font-size:26px;margin-top:22px;color:${P.muted}">${T.eachSlide}</div></div>
    <div style="position:absolute;left:70px;right:70px;top:760px;display:flex;gap:24px">
     <div style="flex:1;background:${P.white};border-radius:28px;padding:28px 30px"><div style="font-family:PJ;font-weight:700;font-size:24px;color:${P.muted}">${T.endingFirst}</div><div style="font-family:SERIF;font-size:86px;line-height:1.05;color:${P.emeraldDeep}">${T.date(c.firstEnd)}</div></div>
     <div style="flex:1;background:${P.white};border-radius:28px;padding:28px 30px"><div style="font-family:PJ;font-weight:700;font-size:24px;color:${P.muted}">${T.drops(n).replace(/^\d+ /, "")}</div><div style="font-family:SERIF;font-size:86px;line-height:1.05">${n}</div></div></div>
    <div style="position:absolute;left:70px;right:70px;bottom:150px;display:flex;align-items:center;justify-content:space-between;background:${P.emeraldDeep};color:#fff;border-radius:28px;padding:22px 30px">
     <div><div style="font-family:PJ;font-weight:700;font-size:24px;opacity:.85">${T.bought}</div><div style="font-family:SERIF;font-size:54px;line-height:1.1">${T.claimUpTo(T.whole(c.total))}</div></div><div style="font-family:PJ;font-weight:800;font-size:28px">${T.swipe} &rarr;</div></div>
    ${fine(T.fineCover(T.dateLong(c.seen)), 46)}${dots(0, slides)}`); },
  item(c, it, i, n, slides) { const [brand, name, size] = nameOf(it); return frame(P.mint, `
    <div style="position:absolute;left:0;right:0;top:0;height:600px;background:${P.white}"></div>
    <div style="position:absolute;top:48px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center">
     <span style="font-family:PJ;font-weight:800;font-size:21px;letter-spacing:3px;text-transform:uppercase;color:${P.emeraldDeep};border:2px solid ${P.emerald};border-radius:999px;padding:7px 18px">${esc(c.category)} · ${i + 1}/${n}</span>
     <span style="font-family:PJ;font-weight:700;font-size:22px;color:${P.muted}">Costco · ${T.ends(T.date(it.exp))}</span></div>
    <div style="position:absolute;left:0;right:0;top:110px;height:470px;display:flex;align-items:center;justify-content:center"><img src="${photo(it)}" style="max-width:640px;max-height:440px;object-fit:contain;mix-blend-mode:multiply"/></div>
    <div style="position:absolute;left:56px;right:56px;top:632px">
     <div style="font-family:PJ;font-weight:800;font-size:21px;letter-spacing:3px;text-transform:uppercase;color:${P.emeraldDeep}">${esc(brand)}</div>
     <div style="font-family:SERIF;font-size:54px;line-height:1.04;margin-top:4px">${esc(name)}</div>
     <div style="font-family:PJ;font-weight:500;font-size:22px;color:${P.muted};margin-top:6px">${esc(size)} · ${T.item} ${it.sku}</div></div>
    <div style="position:absolute;left:56px;top:${it.tag.en[1].length > 34 ? 830 : 790}px;display:flex;align-items:stretch;filter:drop-shadow(0 10px 20px rgba(4,120,87,.14))">
     <div style="background:${P.emerald};color:#fff;border-radius:22px 0 0 22px;padding:20px 28px;display:flex;flex-direction:column;justify-content:center"><div style="font-family:PJ;font-weight:800;font-size:17px;letter-spacing:2px">${LANG === "fr" ? "BAISSE" : "PRICE DROP"}</div><div style="font-family:IT;font-weight:800;font-size:72px;line-height:1;letter-spacing:-3px">-${T.whole(it.off)}</div></div>
     <div style="width:0;border-left:4px dotted ${P.white}"></div>
     <div style="background:${P.white};border-radius:0 22px 22px 0;padding:18px 28px;display:flex;flex-direction:column;justify-content:center">
      <div style="font-family:PJ;font-weight:700;font-size:18px;color:${P.muted}">${T.was} <s>${T.money(it.regular)}</s></div>
      <div style="font-family:PJ;font-weight:700;font-size:17px;letter-spacing:2px;text-transform:uppercase;color:${P.emeraldDeep};margin-top:4px">${T.now}</div>
      <div style="font-family:IT;font-weight:800;font-size:${bigPrice(it.price, 64)}px;line-height:1;letter-spacing:-2px">${T.money(it.price)}</div></div></div>
    <div style="position:absolute;right:56px;top:${it.tag.en[1].length > 34 ? 838 : 798}px">${provinceMap(it.provinces || [], it.bizOnly || [], 40, { on: P.emeraldDeep })}</div>
    <div style="position:absolute;left:56px;right:56px;bottom:182px;display:flex;align-items:center;justify-content:space-between;background:${P.white};border-radius:22px;padding:12px 14px 12px 24px">
     <div style="font-family:PJ;font-weight:700;font-size:26px">${T.paid(T.money(it.regular))}</div><div style="font-family:IT;font-weight:800;font-size:34px;color:#fff;background:${P.emeraldDeep};border-radius:14px;padding:6px 18px">${T.claim(T.whole(it.off))}</div></div>
    ${download(98)}${fine(T.fine((it.provinces || []).join(", "), T.dateLong(it.seen)), 28)}${dots(i + 1, slides, P.emeraldDeep)}`); },
};

// ================================================================ LAYOUT 3 · RECEIPT
// The thermal receipt the app reads: paper, mono type, the price as receipt lines, a red maple-leaf-red stamp.
const torn = (top) => `<div style="position:absolute;left:0;right:0;${top ? "top:0" : "bottom:0"};height:18px;background:radial-gradient(circle at 9px ${top ? "-1px" : "19px"},transparent 10px,${P.paper} 11px) 0 0/18px 18px repeat-x"></div>`;
const receipt = {
  cover(c, n, slides) { return frame(P.paper3, `<div style="position:absolute;left:60px;right:60px;top:40px;bottom:120px;background:linear-gradient(180deg,${P.paper},${P.paper2});box-shadow:0 18px 40px rgba(23,21,18,.12)">${torn(true)}${torn(false)}
     <div style="position:absolute;left:56px;right:56px;top:70px;font-family:MONO;color:${P.ink}">
      <div style="text-align:center;font-weight:700;font-size:26px;letter-spacing:6px">*** ${esc(c.category).toUpperCase()} ***</div>
      <div style="text-align:center;font-size:20px;letter-spacing:3px;color:${P.muted};margin-top:6px">${T.brandTop.toUpperCase()}</div>
      <div style="font-weight:700;font-size:96px;line-height:1;letter-spacing:-4px;margin-top:60px">${T.newDrops}</div>
      <div style="border-top:3px dashed ${P.edge};margin:46px 0 26px"></div>
      <div style="display:flex;font-size:30px"><span>${T.endingFirst.toUpperCase()}</span><span style="flex:1;border-bottom:3px dotted ${P.edge};margin:0 12px 10px"></span><span style="font-weight:700">${T.date(c.firstEnd).toUpperCase()}</span></div>
      <div style="display:flex;font-size:30px;margin-top:10px"><span>${T.drops(n).replace(/^\d+ /, "").toUpperCase()}</span><span style="flex:1;border-bottom:3px dotted ${P.edge};margin:0 12px 10px"></span><span style="font-weight:700">${n}</span></div>
      <div style="font-size:22px;color:${P.muted};margin-top:14px">${T.eachSlide}</div>
      <div style="border-top:3px solid ${P.ink};margin:40px 0 18px"></div>
      <div style="font-size:26px">${T.bought.toUpperCase()}</div>
      <div style="display:flex;align-items:baseline;font-weight:700;font-size:56px;letter-spacing:-2px;margin-top:6px;color:${P.leaf}"><span>${T.claimUpTo(T.whole(c.total))}</span></div>
      <div style="text-align:center;font-size:24px;letter-spacing:4px;margin-top:40px;color:${P.muted}">${T.swipe.toUpperCase()} &rarr;</div></div></div>
    ${fine(T.fineCover(T.dateLong(c.seen)), 46)}${dots(0, slides, P.leaf)}`); },
  item(c, it, i, n, slides) { const [brand, name, size] = nameOf(it); return frame(P.paper3, `<div style="position:absolute;left:40px;right:40px;top:30px;bottom:150px;background:linear-gradient(180deg,${P.paper},${P.paper2});box-shadow:0 18px 40px rgba(23,21,18,.12)">${torn(true)}${torn(false)}</div>
    <div style="position:absolute;top:62px;left:80px;right:80px;display:flex;justify-content:space-between;font-family:MONO;font-weight:700;font-size:21px;letter-spacing:2px;color:${P.ink}"><span>${esc(c.category).toUpperCase()} ${i + 1}/${n}</span><span style="font-weight:400;color:${P.muted}">COSTCO · ${T.ends(T.date(it.exp)).toUpperCase()}</span></div>
    <div style="position:absolute;left:0;right:0;top:110px;height:440px;display:flex;align-items:center;justify-content:center"><img src="${photo(it)}" style="max-width:560px;max-height:400px;object-fit:contain;mix-blend-mode:multiply"/></div>
    <div style="position:absolute;right:90px;top:120px;width:230px;height:230px;border:6px double ${P.leaf};border-radius:50%;color:${P.leaf};display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-14deg);opacity:.9;font-family:MONO">
     <div style="font-weight:700;font-size:20px;letter-spacing:3px">${LANG === "fr" ? "BAISSE" : "PRICE DROP"}</div><div style="font-weight:700;font-size:62px;letter-spacing:-2px">-${T.whole(it.off)}</div></div>
    <div style="position:absolute;left:80px;right:80px;top:585px;font-family:MONO;color:${P.ink}">
     <div style="font-weight:700;font-size:22px;letter-spacing:3px;color:${P.leaf}">${esc(brand).toUpperCase()}</div>
     <div style="font-weight:700;font-size:40px;line-height:1.1;letter-spacing:-1px;margin-top:4px">${esc(name)}</div>
     <div style="font-size:21px;color:${P.muted};margin-top:6px">${esc(size)} · ${T.item} ${it.sku}</div>
     <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:14px">
      <div style="width:520px;font-size:27px;line-height:1.6">
       <div style="display:flex"><span>${T.was.toUpperCase()}</span><span style="flex:1;border-bottom:3px dotted ${P.edge};margin:0 10px 11px"></span><span>${T.money(it.regular)}</span></div>
       <div style="display:flex;color:${P.leaf}"><span>${T.off.toUpperCase()}</span><span style="flex:1;border-bottom:3px dotted ${P.leaf};margin:0 10px 11px;opacity:.5"></span><span>-${T.money(it.off)}</span></div>
       <div style="display:flex;align-items:baseline;font-weight:700;border-top:3px solid ${P.ink};margin-top:6px;padding-top:4px"><span style="font-size:24px">${T.now.toUpperCase()}</span><span style="flex:1"></span><span style="font-size:${bigPrice(it.price, 50)}px">${T.money(it.price)}</span></div></div>
      ${provinceMap(it.provinces || [], it.bizOnly || [], 38, { on: P.ink, onInk: P.paper, radius: 3, font: "MONO" })}</div></div>
    <div style="position:absolute;left:80px;right:80px;bottom:200px;display:flex;align-items:center;justify-content:space-between;border:2px dashed ${P.ink};padding:12px 14px 12px 22px;font-family:MONO">
     <div style="font-size:24px">${T.paid(T.money(it.regular))}</div><div style="font-weight:700;font-size:30px;color:${P.paper};background:${P.leaf};padding:4px 16px">${T.claim(T.whole(it.off))}</div></div>
    ${download(70)}${fine(T.fine((it.provinces || []).join(", "), T.dateLong(it.seen)), 18)}${dots(i + 1, slides, P.leaf)}`); },
};

// ================================================================ LAYOUT 4 · BIG NUMBER
// Typography first: the saving is the hero, huge and emerald; the product sits smaller on a soft round stage.
const bignumber = {
  cover(c, n, slides) { return frame(`linear-gradient(180deg,${P.white},${P.paper})`, `
    <div style="position:absolute;top:80px;left:70px;right:70px">
     <div style="font-family:PJ;font-weight:800;font-size:24px;letter-spacing:5px;text-transform:uppercase;color:${P.muted}">${esc(c.category)} · ${T.brandTop}</div>
     <div style="font-family:IT;font-weight:800;font-size:330px;line-height:.85;letter-spacing:-16px;color:${P.emerald};margin-top:40px">${n}</div>
     <div style="font-family:IT;font-weight:800;font-size:92px;line-height:1;letter-spacing:-3px;margin-top:10px">${T.drops(n).replace(/^\d+ /, "")}</div>
     <div style="font-family:PJ;font-weight:700;font-size:34px;margin-top:36px;color:${P.muted}">${T.endingFirst} <span style="color:${P.ink}">${T.date(c.firstEnd)}</span></div>
     <div style="font-family:PJ;font-weight:600;font-size:24px;margin-top:10px;color:${P.muted}">${T.eachSlide}</div></div>
    <div style="position:absolute;left:70px;right:70px;bottom:150px;border-top:3px solid ${P.ink};padding-top:22px;display:flex;align-items:flex-end;justify-content:space-between">
     <div><div style="font-family:PJ;font-weight:700;font-size:24px;color:${P.muted}">${T.bought}</div><div style="font-family:IT;font-weight:800;font-size:58px;letter-spacing:-2px;color:${P.emeraldDeep}">${T.claimUpTo(T.whole(c.total))}</div></div>
     <div style="font-family:PJ;font-weight:800;font-size:28px">${T.swipe} &rarr;</div></div>
    ${fine(T.fineCover(T.dateLong(c.seen)), 46)}${dots(0, slides)}`); },
  item(c, it, i, n, slides) { const [brand, name, size] = nameOf(it); return frame(`linear-gradient(180deg,${P.white},${P.paper})`, `
    <div style="position:absolute;top:52px;left:60px;right:60px;display:flex;justify-content:space-between;font-family:PJ;font-weight:800;font-size:22px;letter-spacing:3px;text-transform:uppercase;color:${P.muted}"><span>${esc(c.category)} · ${i + 1}/${n}</span><span style="letter-spacing:1px;text-transform:none;font-weight:700">Costco · ${T.ends(T.date(it.exp))}</span></div>
    <div style="position:absolute;left:60px;top:110px;font-family:PJ;font-weight:800;font-size:26px;letter-spacing:4px;color:${P.emeraldDeep}">${LANG === "fr" ? "BAISSE DE PRIX" : "PRICE DROP"}</div>
    <div style="position:absolute;left:52px;top:140px;font-family:IT;font-weight:800;font-size:${T.whole(it.off).length > 5 ? 210 : 260}px;line-height:1;letter-spacing:-12px;color:${P.emerald}">-${T.whole(it.off)}</div>
    <div style="position:absolute;right:50px;top:330px;width:440px;height:440px;border-radius:50%;background:radial-gradient(circle,${P.white} 58%,${P.mint} 100%);border:2px solid ${P.mintLine}"></div>
    <div style="position:absolute;right:50px;top:330px;width:440px;height:440px;display:flex;align-items:center;justify-content:center"><img src="${photo(it)}" style="max-width:330px;max-height:300px;object-fit:contain;mix-blend-mode:multiply"/></div>
    <div style="position:absolute;left:60px;top:440px;width:500px">
     <div style="font-family:PJ;font-weight:800;font-size:22px;letter-spacing:3px;text-transform:uppercase;color:${P.emeraldDeep}">${esc(brand)}</div>
     <div style="font-family:IT;font-weight:800;font-size:46px;line-height:1.05;letter-spacing:-1.5px;margin-top:6px">${esc(name)}</div>
     <div style="font-family:PJ;font-weight:500;font-size:22px;color:${P.muted};margin-top:8px">${esc(size)} · ${T.item} ${it.sku}</div>
     <div style="font-family:PJ;font-weight:700;font-size:20px;color:${P.muted};margin-top:26px">${T.was} <s>${T.money(it.regular)}</s></div>
     <div style="font-family:PJ;font-weight:700;font-size:18px;letter-spacing:2px;text-transform:uppercase;color:${P.emeraldDeep};margin-top:8px">${T.now}</div>
     <div style="font-family:IT;font-weight:800;font-size:${bigPrice(it.price, 84)}px;line-height:1;letter-spacing:-3px">${T.money(it.price)}</div></div>
    <div style="position:absolute;left:60px;top:860px">${provinceMap(it.provinces || [], it.bizOnly || [], 44)}</div>
    <div style="position:absolute;left:60px;right:60px;bottom:182px;border-top:3px solid ${P.ink};padding-top:14px;display:flex;align-items:center;justify-content:space-between">
     <div style="font-family:PJ;font-weight:700;font-size:26px">${T.paid(T.money(it.regular))}</div><div style="font-family:IT;font-weight:800;font-size:36px;color:${P.emeraldDeep}">${T.claim(T.whole(it.off))} &rarr;</div></div>
    ${download(98)}${fine(T.fine((it.provinces || []).join(", "), T.dateLong(it.seen)), 28)}${dots(i + 1, slides)}`); },
};

// ---------------------------------------------------------------- end card (one per layout family, same content)
function endCard(id, slides) {
  const b = badges(); const recv = id === "receipt";
  const bg = id === "ticket" ? P.mint : id === "receipt" ? P.paper2 : paperBg; const head = id === "ticket" ? "font-family:SERIF;font-size:112px" : recv ? "font-family:MONO;font-weight:700;font-size:92px;letter-spacing:-4px" : "font-family:IT;font-weight:800;font-size:104px;letter-spacing:-3px";
  return frame(bg, `<div style="position:absolute;top:150px;left:70px;right:70px;text-align:center">
   <div style="font-family:PJ;font-weight:800;font-size:22px;letter-spacing:4px;text-transform:uppercase;color:${recv ? P.leaf : P.emeraldDeep}">${T.dontMiss}</div>
   <div style="${head};line-height:1;margin-top:30px">${T.every}</div>
   <div style="font-family:PJ;font-weight:800;font-size:44px;margin-top:40px;color:${recv ? P.leaf : P.emeraldDeep}">${T.follow}</div>
   <div style="font-family:PJ;font-weight:700;font-size:27px;margin-top:24px;display:inline-block;background:${P.mint};border:2px solid ${P.mintLine};color:${P.emeraldDeep};border-radius:999px;padding:12px 26px">${T.more}</div></div>
  <div style="position:absolute;left:0;right:0;bottom:200px;display:flex;flex-direction:column;align-items:center;gap:22px">
   <div style="display:flex;align-items:center;gap:24px"><img src="${file(MARK)}" style="width:120px;height:120px;border-radius:30px"/><div style="font-family:IT;font-weight:800;font-size:80px;letter-spacing:-2px">PriceBack</div></div>
   <div style="font-family:PJ;font-weight:700;font-size:27px;color:${P.emeraldDeep}">${T.free}</div>
   <div style="display:flex;gap:16px"><img src="${b.apple}" style="height:70px"/><img src="${b.google}" style="height:70px"/></div></div>
  ${fine(T.fineEnd, 46)}${dots(slides - 1, slides, recv ? P.leaf : P.emerald)}`);
}
const LAYOUTS = { spotlight, ticket, receipt, bignumber };

// ---------------------------------------------------------------- render
(async () => {
  const { chromium } = require("playwright");
  const weekDate = (WEEK.week || path.basename(weekFile).slice(0, 10));
  const carousels = (WEEK.carousels || []).filter((c) => !args.carousel || c.id === args.carousel);
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [ci, car] of carousels.entries()) {
    const id = !args.template || args.template === "auto" ? templateFor(weekDate, ci) : args.template;
    const L = LAYOUTS[id]; if (!L) throw new Error(`unknown template ${id} (${ORDER.join(", ")})`);
    const items = car.items.slice(0, MAX).map((sku) => ({ sku, ...WEEK.items[sku] }));
    const c = { category: (car.category && (car.category[LANG] || car.category.en)) || "", total: items.reduce((a, it) => a + Number(it.off), 0),
      firstEnd: items.map((it) => it.exp).sort()[0], seen: items.map((it) => it.seen).sort().slice(-1)[0] };
    const slides = items.length + 2;
    const pages = [L.cover(c, items.length, slides), ...items.map((it, i) => L.item(c, it, i, items.length, slides)), endCard(id, slides)];
    const out = path.resolve(args.out || path.join(PACK, "posts", weekDate, LANG, `${car.id}-v2-${id}`));
    fs.mkdirSync(out, { recursive: true });
    for (const [k, html] of pages.entries()) {
      const tmp = path.join(out, "_slide.html");
      fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${fontCSS}</style></head><body>${html}</body></html>`);
      await page.goto(file(tmp)); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
      const name = k === 0 ? "00-cover.png" : k === pages.length - 1 ? `${String(k).padStart(2, "0")}-end.png` : `${String(k).padStart(2, "0")}-${items[k - 1].sku}.png`;
      await page.screenshot({ path: path.join(out, name) }); fs.unlinkSync(tmp);
      console.log(`${id}: ${path.relative(process.cwd(), path.join(out, name))}`);
    }
  }
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
