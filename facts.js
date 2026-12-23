/* v7.0.0: facts. What a picture is told, and nothing else. A painter never sees the save: it gets a few plain words and numbers from here,
   so this is the one place where a picture could give something away. It never says what the player doesn't know, never changes the game, and
   never touches its dice. tests/facts.js has a test for each secret. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), { C } = B._, F = root.BLF = {};
const hash = str => { let h = 2166136261; for (const ch of String(str || "")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
F.hash = hash;

/* ================= weapons ================= */
// a name says what somebody would've had made for it. The same name, the same look, always
F.MOTIFS = [
  ["nameless", /nameless/], ["flame", /ember|fire|blaze|red|ash|heart|crown/], ["wave", /river|salt|storm|sea|tide|wind|glass/], ["frost", /frost|grey|gray|pale|ice|winter|veil|mercy/],
  ["sun", /gold|gild|sun|dawn|light|zenith|high/], ["raven", /raven|crow|night|black|dusk|mourn|sorrow|widow|grief/], ["thorn", /thorn|rose|bramble/],
  ["wolf", /wolf|fang|bite|tooth|thirst/], ["bone", /bone|skull|kin|maker/], ["star", /star|last/], ["hawk", /hawk|watch|vigil|wake/], ["knight", /oath|iron|keeper|brand|bane/]
];
F.NAMED = { embertide: "flame", riverglass: "wave", greyveil: "frost", crownfire: "crown", highwatch: "hawk", mourncall: "raven", zenith: "star", saltgrief: "salt", redthorn: "thorn", lastlight: "star", "pale mercy": "moon", goldtongue: "sun", vigil: "hawk", widowmaker: "raven", saltwife: "wave", riverwind: "wave" };
F.STYLES = ["flame", "wave", "frost", "sun", "raven", "thorn", "wolf", "bone", "star", "hawk", "knight", "nameless", "crown", "salt", "moon"];
F.motif = label => { const L = String(label || "").toLowerCase(), k = Object.keys(F.NAMED).find(k => L.replace(/^the /, "").startsWith(k)); if (k) return F.NAMED[k]; const hit = F.MOTIFS.find(([, re]) => re.test(L)), keys = F.STYLES.filter(k => k !== "nameless"); return hit ? hit[0] : keys[hash(L) % keys.length]; };
F.shape = kind => { const k = String(kind || "").toLowerCase(); return /dagger/.test(k) ? "dagger" : /lance/.test(k) ? "lance" : /spear/.test(k) ? "spear" : /morningstar|mace/.test(k) ? "star" : /hammer/.test(k) ? "hammer" : /two-handed axe|great ?axe/.test(k) ? "greataxe" : /axe/.test(k) ? "axe" : /falchion/.test(k) ? "falchion" : /greatsword/.test(k) ? "great" : /arming/.test(k) ? "arming" : /bastard|two-handed longsword/.test(k) ? "bastard" : /\bbow\b/.test(k) ? "bow" : "long"; };
// a banner, as paint: the field, three colours and the charge
F.arms = b => { if (!b) return null; const T = k => (C.TINCTURES[k] || C.TINCTURES.sable).hex, H = C.CHARGES[b.charge] || {}; return { f: b.field || "plain", c: [T(b.c1), T(b.c2), T(b.c3)], ...(H.d ? { d: H.d } : {}), ...(H.s ? { s: H.s, sw: H.sw || 6 } : {}), ...(H.rule ? { r: H.rule } : {}) }; };
const OWN = { lastlight: "lastlight", "pale mercy": "palemercy", embertide: "embertide" };
// somebody's own arms: { name, kind, q } and whose banner is on the shield, if there's a shield
F.weapon = (a, banner) => { if (!a) return null; const n = String(a.name || "").toLowerCase(), lance = /lance/i.test(a.kind || ""); return { k: OWN[n] || F.shape(a.kind), q: a.q === "starfall" ? "star" : a.q === "master" ? "master" : "common", m: a.q === "common" ? "knight" : F.motif(a.name || a.kind), sd: hash(a.name || a.kind + (a.seed || "")) % 997, ...(/gilded/.test(a.kind || "") ? { gd: 1 } : {}), ...(/shield/.test(a.kind || "") && !lance ? { a: F.arms(banner) || { f: "" } } : {}) }; };
// a blade being planned at the forge, or one that's been made
F.study = (kind, name, motif, taint) => ({ k: F.shape(kind), q: taint ? "taint" : "star", m: F.STYLES.includes(motif) ? motif : F.motif(name), sd: hash(name) % 997 });
F.blade = (s, b) => { const D = C.BLADES[b]; if (!D) return null; const own = !D.forged, d = D.design; return { ...(own ? { k: b, q: "star" } : F.study(B.bladeKind(b), (d && d.seed) || b, d && d.motif, D.tainted)), ...F.wear(s, b) }; };
// only what its own page says about it, and only while it's yours to look at
const YOURS = /^(you|grave|cap:.*|pil:.*)$/;
F.wear = (s, b) => { const at = s && s.crown && s.crown.blades && s.crown.blades[b] && s.crown.blades[b].at; if (!at || !YOURS.test(at) || !B.bladePage) return {}; const L = B.bladePage(s, b).log, has = k => L.some(x => x.k === k), M = L.filter(x => x.k === "mark").map(x => x.h); return { ...(has("wrap") ? { w: 1 } : {}), ...(has("mend") ? { g: 1 } : {}), ...(L.some(x => x.k === "grave" || /^Taken up out of .*grave/.test(x.t)) ? { d: 1 } : {}), ...(M.length ? { n: M } : {}) }; };
/* where its owner would lay it down tonight. The purse and the roof decide, never the title: a king with nothing in the chest has one candle,
   and a captain with a good year behind them has good cloth */
F.place = (s, who) => { if (who === "grave") return "tomb"; if (who === "cap") return "camp"; if (who === "pil") return "board"; const roof = !!(s.realm && B.direct && B.direct(s).length); if (s.siege && s.siege.you !== 0 && roof && s.gold < 1500 || roof && s.gold < 200) return "candle"; return !roof ? "camp" : s.gold >= 3000 ? "cloth" : "board"; };
F.PLACES = { camp: "On a camp blanket, in the straw.", candle: "By one candle. There's no money for a second.", board: "On the table, with the letters pushed back.", cloth: "On good cloth. There's money for it.", tomb: "On the lid of a tomb, where it was left." };

/* ================= the realm: only what the ruler can already read on a keep's page or in the news ================= */
// colour(liege) gives the banner's colour. What a neighbour is building is the neighbour's business and isn't here
F.land = (s, colour) => {
  const h = {}, R = s.realm, N = s.nth || {}, camp = B.gcList ? B.gcList(s).filter(p => p.st === "here").map(p => p.id) : [];
  for (const id in R.hold) {
    const r = R.hold[id], W = r.work, f = !!(B.isFallen && B.isFallen(s, id)), T = R.threats.find(t => t.id === id), us = s.siege && s.siege.target === id, q = h[id] = { c: f ? "#5c636b" : colour(r.liege), p: Math.round((B.prosOf ? B.prosOf(s, id) : 50) / 20) * 20, wl: B.wallsOf(s, id) };
    const sc = Math.round((r.scar || 0) * 10) / 10; if ((r.scar || 0) >= 0.08) q.sc = Math.max(0.1, sc); if (f) { q.f = 1; continue; }
    if (us || T) { q.si = 1; q.fo = colour(us ? "you" : T.house); } if (r.liege === "you" && ((W && !W.done && !W.hold) || Object.values(r.build || {}).some(b => b && b.left))) q.b = 1;
    if (W && W.done) q.g = 1; if (camp.includes(id)) q.t = 1; if (r.restoration || r.stone) q.r = 1;
  }
  const w = (N.shut ? ["rocks"] : []).concat(N.light && (N.light.st === "left" || N.light.st === "sent") ? ["light"] : []);
  return { se: s.season, h, ...(s.dark && s.dark.come && !s.dark.broken ? { dark: 1 } : {}), ...(w.length ? { w } : {}) };
};
// what one stretch of it needs to know: the places near enough to show in it, so a change at one keep repaints only its own country
F.tile = (L, v, z) => { const h = {}; for (const id in L.h) { const H = C.HOLDINGS[id], m = L.h[id].f ? 36 : 26; if (H.x > v[0] - m && H.x < v[0] + v[2] + m && H.y > v[1] - m && H.y < v[1] + v[3] + m) h[id] = L.h[id]; } return { ...L, h, v, z }; };
/* ================= standing somewhere and looking out. Which way, and what's really on the skyline, come off the map ================= */
const geo = () => root.BLG || require("./geo.js"), PI = Math.PI, DIR = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"], LOOKED = {};
F.way = a => DIR[Math.round(a / (PI / 4)) % 8];
// d: how far off. x: where it stands across a picture 1200 wide
F.sees = (at, X, Y) => { const [x, y, a] = at, f = [Math.sin(a), -Math.cos(a)], r = [Math.cos(a), Math.sin(a)], dx = X - x, dy = Y - y, d = dx * f[0] + dy * f[1]; return d > 5 ? { d, x: 600 + (dx * r[0] + dy * r[1]) / d * 640 } : null; };
F.inSight = (at, id0) => Object.keys(C.HOLDINGS).filter(id => id !== id0).map(id => { const h = C.HOLDINGS[id], p = F.sees(at, h.x, h.y); return p && p.x > 20 && p.x < 1180 && p.d < 74 && p.d > 8 ? { id, ...p } : null; }).filter(Boolean).sort((a, b) => a.d - b.d);
// towards the most there is to see: other places, high country, and the open sea from a coast
F.look = (x, y, t) => {
  const key = x + "," + y + t; if (LOOKED[key] != null) return LOOKED[key]; const M = geo(); let best = 0, bs = -1e9;
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, f = [Math.sin(a), -Math.cos(a)]; let q = t === "coast" ? 0 : -f[1] * 0.7;
    for (const id in C.HOLDINGS) { const h = C.HOLDINGS[id], dx = h.x - x, dy = h.y - y, d = dx * f[0] + dy * f[1], s = Math.abs(dx * f[1] - dy * f[0]); if (d > 14 && d < 74 && s < d * 0.75) q += 1.1 / (1 + d / 40); }
    for (const d of [18, 34, 60, 90]) { const p = M.provAt(x + f[0] * d, y + f[1] * d); q += t === "coast" ? (p ? -2 : 2.4) * (d < 40 ? 1 : 0.4) : p ? (p === "wilds" || p === "spine" ? 0.8 : 0.2) : -0.5; } if (q > bs) { bs = q; best = a; } }
  return LOOKED[key] = +best.toFixed(3);
};
// L: what F.land said. A holding, or a wild place. o.t: fought on other ground than its own. o.bare: without the place itself
const GROUND = { whitespires: "pass", sorrowmere: "marsh", fangwood: "forest", ashreach: "hills" };
F.ground = (L, id, o = {}) => {
  const M = geo(), H = C.HOLDINGS[id], W = C.PLACES[id] || {}, [x, y] = M.spot(id), t = o.t || (H ? H.terrain : C.TERRAIN[W.terrain] ? W.terrain : GROUND[id] || "hills"), at = [x, y, F.look(x, y, t)], h = {};
  for (const q of F.inSight(at, id).map(q => q.id).concat(H ? id : [])) if (L.h[q]) h[q] = L.h[q];
  return { t, p: H ? H.prov : W.prov || "wilds", se: L.se, at, h, ...(H && !o.bare ? { id } : {}), ...(L.dark ? { dark: 1 } : {}), ...(L.w ? { w: L.w } : {}), ...(H && L.h[id] && L.h[id].si ? { war: 1 } : {}) };
};
if (typeof module !== "undefined" && module.exports) module.exports = F;
})(typeof window !== "undefined" ? window : globalThis);
