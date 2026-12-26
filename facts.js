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
F.NAMED = { embertide: "flame", riverglass: "wave", greyveil: "frost", crownfire: "crown", highwatch: "hawk", mourncall: "raven", zenith: "star", saltgrief: "salt", redthorn: "thorn", lastlight: "star", "pale mercy": "moon", goldtongue: "sun", vigil: "frost", "long vigil": "knight", talon: "hawk", hedgeborn: "thorn", widowmaker: "raven", saltwife: "salt", riverwind: "wave" };
F.STYLES = ["flame", "wave", "frost", "sun", "raven", "thorn", "wolf", "bone", "star", "hawk", "knight", "nameless", "crown", "salt", "moon"];
F.motif = label => { const L = String(label || "").toLowerCase(), k = Object.keys(F.NAMED).find(k => L.replace(/^the /, "").startsWith(k)); if (k) return F.NAMED[k]; const hit = F.MOTIFS.find(([, re]) => re.test(L)), keys = F.STYLES.filter(k => k !== "nameless"); return hit ? hit[0] : keys[hash(L) % keys.length]; };
F.shape = kind => B.armsShape(kind);
// a banner, as paint: the field, three colours and the charge
F.arms = b => { if (!b) return null; const T = k => (C.TINCTURES[k] || C.TINCTURES.sable).hex, H = C.CHARGES[b.charge] || {}; return { f: b.field || "plain", c: [T(b.c1), T(b.c2), T(b.c3)], ...(H.d ? { d: H.d } : {}), ...(H.s ? { s: H.s, sw: H.sw || 6 } : {}), ...(H.rule ? { r: H.rule } : {}) }; };
const OWN = { lastlight: "lastlight", "pale mercy": "palemercy", embertide: "embertide" };
// somebody's own arms: { name, kind, q } and whose banner is on the shield, if there's a shield
F.weapon = (a, banner, sign = banner) => { if (!a) return null; const D = a.blade && C.BLADES[a.blade]; if (D) return D.forged ? F.lk({ ...F.study(a.kind, (D.design && D.design.seed) || a.blade, D.design && D.design.motif, D.tainted), ...F.sign(sign) }, D.design && { g: D.design.grip, k: D.design.mark }, sign) : { k: a.blade, q: "star" }; const n = String(a.name || "").toLowerCase(), lance = /lance/i.test(a.kind || ""); return { ...F.lk({ k: !a.ds && OWN[n] || F.shape(a.kind), q: a.q === "starfall" ? "star" : a.q === "master" ? a.g === 3 ? "best" : "master" : a.q === "good" ? "good" : "common", ...(a.ds ? { ds: a.ds } : {}), m: a.q === "common" || a.sw && !F.MOTIFS.some(([, re]) => re.test(n)) ? "knight" : F.motif(a.name || a.kind), sd: a.sw ? a.sk : hash(a.name || a.kind + (a.seed || "")) % 997 }, a.lk, sign), ...(/gilded/.test(a.kind || "") ? { gd: 1 } : {}), ...(/shield/.test(a.kind || "") && !lance ? { a: F.arms(banner) || { f: "" } } : {}) }; };
// a blade being planned at the forge, or one that's been made
F.study = (kind, name, motif, taint) => ({ k: F.shape(kind), q: taint ? "taint" : "star", m: F.STYLES.includes(motif) ? motif : F.motif(name), sd: hash(name) % 997 });
// v7.8.0: your own sword by how good it is (it had two looks for four grades), and your sign in star-metal made for your house
F.GRADES = ["common", "good", "master", "best"];
F.sign = b => { const a = F.arms(b); return a && (a.d || a.s) ? { sg: a } : {}; };
// what was chosen for it at the smith's (looks.js). Nothing chosen: the look its name and its kind always gave it
F.lk = (f, L, sign) => { if (!L) return f; const a = L.k && L.k !== "none" && F.arms(sign), o = { ...f, ...(L.m ? { m: L.m, ch: 1 } : {}), ...(L.g ? { gp: L.g } : {}), ...(a && (a.d || a.s) ? { sg: a, sm: L.k === "sigil" ? "full" : "beast" } : {}) }; if (L.k === "none") delete o.sg; return o; };
// a sword of yours that isn't starfall, wherever it is: { g, k, n, sk, lk }
F.own = (s, w) => { const g = Math.max(0, Math.min(3, w.g || 0)), k = { short: "arming", great: "great", axe: "axe", spear: "spear" }[w.k] || "long"; return F.lk({ k: w.n && (k === "axe" || k === "spear") ? "long" : k, q: F.GRADES[g], m: w.n && F.MOTIFS.some(([, re]) => re.test(w.n.toLowerCase())) ? F.motif(w.n) : "knight", sd: g ? w.sk : 2 }, g > 1 && w.lk, s.house && s.house.sigil); };
F.hero = s => { const h = s.hero, w = B.ownSword ? B.ownSword(s) : { g: h.weapon, k: "sword1", sk: hash(h.name) % 97 }; if (B.wkind && !h.blade) w.k = B.moveKind && B.wkind(s) === "two" ? w.k : B.wkind(s); return { ...F.own(s, w), ...(h.shield && (!B.shieldOn || B.shieldOn(s)) ? { a: F.arms(s.house && s.house.sigil) || { f: "" } } : {}) }; };
F.sword = (s, w) => w.star ? F.blade(s, w.blade) : F.own(s, w);
// both of them, if you fight with two: the one that leads on top
F.pair = (s, down) => { const o = B.offHand && B.offHand(s), P = o ? { r: F.sword(s, B.swordAt(s, B.inHand(s))), l: F.sword(s, o) } : null; if (P && down) for (const k in P) P[k] = { k: P[k].k === "arming" ? "arming" : "long", q: "common", m: "knight", sd: 3 }; return P; };
/* what you wear, on its stand. down: the way it looks when you go masked or walk the Hollow. Nothing there says whose it is until everybody knows */
F.armour = (s, o = {}) => { const h = s.hero, q = Math.max(0, Math.min(4, h.armour || 0)), L = q > 3 ? { ...(B.lookOf ? B.lookOf(s, "armour") : {}), ...(o.look || {}) } : {}, a = F.arms(s.house && s.house.sigil), g = o.down && B.hollowGrade ? B.hollowGrade(s) : 0;
  if (g) { const out = B.secretOut(s); return { q, hol: g, ...(q > 3 ? { h: !out && L.h === "crown" ? "barbute" : L.h, s: !out && L.s === "star" ? "black" : L.s } : {}), ...(out && a && (a.d || a.s) ? { a } : {}) }; } return { q, ...L, ...(q > 3 && a ? { a } : {}) }; };
// somebody of yours. Plain gear looks like anybody's; what a master made has their house on the front, or yours
F.wears = (s, p) => { const q = Math.min(4, (B.armourOf ? B.armourOf(p) : 0) + 1); if (q < 4) return { q }; const z = hash(B.given ? B.given(p.name) : p.name); return { q, h: ["visor", "barbute", "great", "crest"][z % 4], s: ["gilt", "bright", "black"][(z >> 3) % 3], c: "house", a: F.arms(B.wornArms(s, p)) }; };
F.blade = (s, b) => { const D = C.BLADES[b]; if (!D) return null; const own = !D.forged, d = D.design; return { ...(own ? { k: b, q: "star" } : { ...F.lk({ ...F.study(B.bladeKind(b), (d && d.seed) || b, d && d.motif, D.tainted), ...F.sign(s && s.house && s.house.sigil) }, d && { g: d.grip, k: d.mark }, s && s.house && s.house.sigil) }), ...F.wear(s, b) }; };
// only what its own page says about it, and only while it's yours to look at
const YOURS = /^(you|grave|cap:.*|pil:.*)$/;
F.wear = (s, b) => { const at = s && s.crown && s.crown.blades && s.crown.blades[b] && s.crown.blades[b].at; if (!at || !YOURS.test(at) || !B.bladePage) return {}; const L = B.bladePage(s, b).log, has = k => L.some(x => x.k === k), M = L.filter(x => x.k === "mark").map(x => x.h); return { ...(has("wrap") ? { w: 1 } : {}), ...(has("mend") ? { g: 1 } : {}), ...(has("gems") ? { gd: 2 } : has("gilt") ? { gd: 1 } : {}), ...(L.some(x => x.k === "grave" || /^Taken up out of .*grave/.test(x.t)) ? { d: 1 } : {}), ...(M.length ? { n: M } : {}) }; };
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
    if (W && W.done) q.g = 1; if (camp.includes(id)) q.t = 1; if (r.restoration || r.stone) q.r = 1; if (r.raised && r.raised.n) q.rs = r.raised.n; if (r.raised && r.raised.go && r.liege === "you") q.b = 1;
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
/* ================= home: where you live tonight, and what's really in it =================
   What the place is comes from what you hold and where you are. What's in it comes from the purse, how the keep is doing and what's been built, and
   never from the title. The Hollow, a crypt and the pact aren't here, and nor is anybody the household doesn't talk about */
F.COMFORT = ["bare", "plain", "comfortable", "well kept", "rich", "splendid"];
F.wealth = (s, id) => { const g = s.gold, r = id && s.realm && s.realm.hold[id], P = r && B.prosOf ? B.prosOf(s, id) : 50, W = s.hh && s.hh.works || {}; let w = g < 40 ? 0 : g < 300 ? 1 : g < 1500 ? 2 : g < 7000 ? 3 : g < 35000 ? 4 : 5; w += (P >= 80 ? 0.4 : P < 25 ? -0.4 : 0) + (r && r.hall ? 0.3 : 0) + (r && r.raised && r.raised.n ? 0.2 + r.raised.n * 0.1 : 0) + (Object.keys(W).length > 2 ? 0.3 : 0); return Math.max(0, Math.min(5, Math.floor(w + 0.35))); };
// somebody close who died, and how many seasons ago. A year of it, and then the chair's just a chair
F.grief = s => {
  if (!s.fam || !B.famOf || !s.hero.f) return null; const me = B.famOf(s, s.hero.f), out = [], R = s.dyn && s.dyn.rulers || [], add = (id, k) => { const p = id && B.famOf(s, id); if (p && p.d != null && s.turn - p.d < 4 && s.turn >= p.d) out.push({ k, n: p.n, ago: s.turn - p.d, f: id }); }; if (!me) return null;
  if (R.length > 1) { const p = R[R.length - 2]; if (p.died !== "Stepped down") add(p.f, "ruler"); } for (const m of me.m || []) add(m.w, "spouse"); for (const k of B.famKids(s, s.hero.f)) add(k, "child"); for (const p of me.pa || []) if (!out.some(o => o.f === p)) add(p, "parent"); return out.sort((a, b) => a.ago - b.ago || ["ruler", "spouse", "child", "parent"].indexOf(a.k) - ["ruler", "spouse", "child", "parent"].indexOf(b.k))[0] || null;
};
const TROPHY = (s, z) => {
  const L = [], f = s.found || {}, W = z.works || {}, roll = (s.ty && s.ty.roll || []).filter(x => x.me || x.m).length; if (f.vill) L.push("beam"); else if (f.road === "heir") L.push("keys"); else if (f.road === "paper") L.push("paper"); else if (f.road === "champion") L.push("lance");
  if ((s.thr && s.thr.won || []).some(x => C.THREATS && C.THREATS[x.id])) L.push("tooth"); if (roll) L.push("ribbon"); if ((z.game || []).some(g => /stag|antler|boar|tusk|horn/.test(g.t || ""))) L.push("antler"); if (W.music) L.push("fiddle"); if ((s.gc && s.gc.past || []).some(p => p.came.length) && !L.includes("paper")) L.push("paper"); if (roll > 1) L.push("ribbon"); return L;
};
// where: "seat" is where the court sits (the top of Home). "hearth" is the first keep, where the family lives
F.home = (s, colour, where = "seat") => {
  const K = B.start(s), Hh = B.hearth && B.hearth(s), seat = s.realm && B.seatOf ? B.seatOf(s) : null, held = !!seat && s.title >= 4, at = where === "hearth" ? Hh && Hh.id : seat, own = held || where === "hearth" && Hh, field = where !== "hearth" && s.siege && s.siege.target && s.siege.you !== 0 ? s.siege.target : null, lost = !own && s.seals && s.seals.exile, H = own && !field ? C.HOLDINGS[at] : null, z = s.hh || {};
  const k = field ? "camp" : own ? (at === "kingsreach" ? "throne" : H.kind === "castle" || H.kind === "city" || H.seat ? "great" : "keep") : lost ? "exile" : s.title < 1 ? (s.gold < 25 ? "road" : "room") : s.gold < 40 ? "camp" : "quarters", from = field || (own ? at : K.grant), L = F.land(s, colour), g = F.ground(L, from, { bare: 1 }), r = H && s.realm.hold[at];
  const sees = F.inSight(g.at, from).filter(q => L.h[q.id]).slice(0, 3).map(q => ({ c: L.h[q.id].c, ...(L.h[q.id].f ? { f: 1 } : {}), ...(C.HOLDINGS[q.id].kind === "castle" || C.HOLDINGS[q.id].kind === "city" ? { big: 1 } : {}) })); if (field) sees.unshift({ c: L.h[field].c, big: 1 });
  const D = F.grief(s), lived = own && !field && Hh && Hh.id === at, W = lived ? z.works || {} : {}, sp = B.spouse && B.spouse(s), home = !field && (own || lost), two = home && (sp && !sp.dead && !B.absent(sp) || D && D.k === "spouse"), kid = home && B.kids && s.dyn && B.kids(s).some(q => q.alive !== false && !q.out && !q.ward && !q.held && !q.exiled && B.kidAge(s, q) > 1 && B.kidAge(s, q) < 10), b = s.hero.blade;
  const bare = !!(D && D.k === "ruler" && !b && D.ago < 2), crest = s.house ? s.house.sigil : s.company ? s.company.banner : null, wk = W.books && s.year - W.books.y, cu = r && r.hall && r.hall.custom && r.hall.custom.k, T = lived ? TROPHY(s, z) : [];
  return { k, w: Math.max(F.wealth(s, at), where === "hearth" && z.kept ? 4 : 0), p: g.p, t: g.t, se: g.se, at: g.at, ...(k === "road" ? { h: g.h } : {}), ...(sees.length ? { sees } : {}), ...(L.dark ? { dark: 1 } : {}), ...(!field && own && L.h[at].si ? { war: 1, fo: L.h[at].fo } : {}), ...(own && !field && L.h[at].sc ? { sc: 1 } : {}), ...(crest ? { a: F.arms(crest) } : {}),
    g: b ? F.blade(s, b) || { k: b, q: "star" } : { ...F.hero(s), a: undefined }, ...(T.length ? { tr: T } : {}), ...(cu ? { cu } : {}), ...(lived && (z.marks || []).length ? { mk: Math.min(9, z.marks.length) } : {}), ...(W.books ? { bk: Math.min(7, 3 + Math.floor(wk / 3)) } : {}), ...(W.window ? { wb: 1 } : {}), ...(W.glass ? { gl: 1 } : {}), ...(two ? { two: 1 } : {}), ...(kid ? { kid: 1 } : {}), ...(!own && s.title > 0 || own && s.realm && Object.values(s.realm.houses || {}).some(h => h.war) ? { map: 1 } : {}),
    ...(D ? { m: { ...(D.ago < 2 ? { cold: 1 } : {}), chair: D.k, ...(bare ? { bare: 1 } : {}) } } : {}), c: B.chest && (where === "seat" || seat === at) ? B.chest(s).map(x => x.k) : B.chest ? null : [] };
};
F.homeName = (s, f, where = "seat") => { const H = B.home(s), Hh = B.hearth && B.hearth(s); return f.k === "road" ? `By the road, outside ${H.town}` : f.k === "room" ? `A rented room in ${H.town}` : f.k === "quarters" ? `${s.company ? s.company.name : "The company"}, in ${H.town}` : f.k === "camp" ? (s.siege && s.siege.target ? `The camp before ${C.HOLDINGS[s.siege.target].name}` : `A tent outside ${H.town}`) : f.k === "exile" ? "Somebody else's house" : C.HOLDINGS[where === "hearth" ? Hh.id : B.seatOf(s)].name.replace(/^the /, "The "); };
/* ================= a moment: the picture of one (art-rites.js), only from what's true tonight. m: what B.momentOf said =================
   r which, and then what it needs: h the room, g the ground, a your arms, b the weapon at your side, who came (their arms), and how it was */
const armsOf = h => C.HOUSES[h] && F.arms(C.HOUSES[h].banner), few = (L, n) => L.filter(Boolean).slice(0, n);
F.rite = (s, colour, m) => {
  const H = F.home(s, colour), L = () => F.land(s, colour), crest = s.house ? s.house.sigil : s.company ? s.company.banner : null, a = crest ? { a: F.arms(crest) } : {}, b = { b: H.g }, R = s.realm, friends = R && B.isAlly ? Object.keys(C.HOUSES).filter(h => R.houses[h] && B.isAlly(s, h)) : [], lords = R && s.title >= 4 && B.sworn ? B.sworn(s).length : 0, k = m.k, out = { r: k, w: H.w, ...a };
  const { m: grief, ...room } = H, spot = id => F.ground(L(), id);
  if (k === "lord") { const id = B.seatOf(s), by = s.flags || {}; return { ...out, ...b, g: spot(id), how: by.landWon === "conquest" ? "war" : by.landRoad ? "peace" : "service" }; }
  if (k === "seat") return { ...out, ...b, r: "lord", a: armsOf(m.h), g: spot(m.id), how: "peace" };   // v7.10.0: their keep, and still their banner on it
  if (k === "wed") { const p = B.spouse(s), hd = p.lord && R.hold[p.lord] && R.hold[p.lord].lord; return { ...out, ...b, h: { ...room, m: undefined }, ...(p.house ? { sp: armsOf(p.house) } : hd && B.lordArms(hd, s) ? { sp: F.arms(B.lordArms(hd, s)) } : {}), ...(p.royal ? { ro: 1 } : {}), gs: few(friends.filter(h => h !== p.house).map(armsOf), 4), n: s.title >= 4 ? Math.min(6, lords) : Math.min(4, (s.companies || []).filter(B.ownCo || Boolean).length) }; }
  if (k === "crown") return { ...out, ...b, h: { ...room, m: undefined, k: "throne" }, self: m.self ? 1 : 0, gs: few(Object.keys(C.HOUSES).filter(h => R.houses[h] && B.houseHoldings(s, h).length === 0 && B.sworn(s).some(id => (R.hold[id].lord || {}).kneeled === h || (R.hold[id].lord || {}).head === h) || friends.includes(h)).map(armsOf), 6), ...(B.spouse(s) && !B.spouse(s).dead ? { two: 1 } : {}) };
  if (k === "heir") { const S = s.dyn.lastSucc, c = B.chest(s); return { ...out, ...b, h: { ...room, m: undefined }, ...(B.minor(s) ? { young: 1 } : {}), ...(S.sib ? { sib: 1 } : {}), ...(/steps down/.test(S.lines[0]) ? { alive: 1 } : {}), ...(c.length ? { left: c[c.length - 1].k } : {}), n: Math.min(5, lords) }; }
  if (k === "death") { const p = B.famOf(s, m.f), me = B.famOf(s, s.hero.f), who = (me.m || []).some(x => x.w === m.f) ? "spouse" : (me.pa || []).includes(m.f) ? "parent" : "child"; const grown = who === "child" && p.b != null && p.d - p.b >= 56; return { ...out, h: { ...room, m: { cold: 1, ...(grown ? {} : { chair: who }) } }, who, ...(grown ? { grown: 1 } : {}) }; }
  if (k === "victory") { const r = s.battles.find(q => q.id === m.id), D = F.film(r), gl = D.you && r.them && (r.them.units || r.them).some && (r.them.units || r.them).some(u => GLOAM.test(u.type)), cmd = r.cmd || {}, foe = cmd.them && cmd.them.house, st = r.start, en = r.end || {}; return { ...out, ...b, g: { ...F.ground(L(), B.markPlace(r.place), { t: r.terrain }), id: undefined }, ...(armsOf(foe) ? { foe: armsOf(foe) } : {}), ...(gl ? { gl: 1 } : {}), n: Math.max(4, Math.min(14, Math.round(Math.log2(Math.max(2, (st.you - (en.you || 0)) + (st.them - (en.them || 0))) / 40) * 2))), dear: st.you && (st.you - (en.you || 0)) / st.you > 0.4 ? 1 : 0 }; }
  if (k === "secret") return { r: k, bg: s.hero.bg, o: s.origin, se: s.season };
  const T = B.tideOf(s), here = s.title >= 4 && B.seatOf(s), at = T.south ? C.HOUSES.vael.seat : T.anywhere && here ? here : C.HOUSES.garrow.seat, P = (s.gc && s.gc.past || [])[0];
  if (k === "gloam") return { ...out, g: { ...spot(at), dark: 1, war: undefined }, ...(T.kin ? { kin: 1 } : {}), se: s.season };
  return { ...out, g: { ...spot(at), dark: undefined }, n: Math.min(9, (s.dark && s.dark.fallen || []).length), ...(s.dark && (s.dark.warden || s.dark.credit >= 20) ? { led: 1 } : {}), gs: few(P && P.t === (s.dark.tide || 0) ? P.came.map(c => armsOf(c.h)) : [], 6) };
};
/* ================= a battle: what its record says (film.js tells it, art-war.js paints it) =================
   A saved one, or one still being fought (live). While it's fought, a plan nobody has scouted looks like a plain line and their numbers are only
   a guess, as on the page beside it. An old record without a fact goes without it: no pursuit, no reserve, nothing made up */
const GLOAM = /^(gloamed|horrors)$/, BEAST = /^(wildbeasts|warwolves|huntcats|deephounds|horrors)$/, SEASON = d => { const i = (C.SEASONS || []).findIndex(n => String(d || "").startsWith(n)); return i < 0 ? null : i; };
F.film = (r, o = {}) => {
  const live = !!o.live, open = live && r.phase === "setup" && !r.known, list = L => ((L && L.units) || L || []).filter(u => !u.hero), Y = list(r.you), T = list(r.them), R0 = r.rounds || [], n0 = u => u.m0 || u.men, guess = n => open ? Math.max(10, Math.round(n / 10) * 10) : n, done = !live || r.phase === "done", tot = L => L.reduce((a, u) => a + n0(u), 0);
  const turned = [], rem = (R0[0] && R0[0].uY || Y).map((_, i) => i); let base = R0[0] && R0[0].uT ? R0[0].uT.length : T.length; R0.forEach((q, ri) => { for (const i of q.turn || []) turned.push({ i, ri }); }); for (const q of turned) { const j = rem.indexOf(q.i); if (j >= 0) rem.splice(j, 1); }
  // men left in a unit after round ri. A record that doesn't say (before v1.1, or turncoats it didn't note) shares the loss out evenly
  const st = r.start || { you: tot(Y), them: tot(T) }, en = r.end || { you: list(r.you).reduce((a, u) => a + u.men, 0), them: T.reduce((a, u) => a + u.men, 0) }, even = (u, q, s0, e0, now) => { const p = s0 > e0 ? Math.min(1, Math.max(0, (s0 - now) / (s0 - e0))) : 1; return Math.round(n0(u) - (n0(u) - u.men) * p); };
  const fit = rem.length === Y.length && base + turned.length === T.length, U = (u, side, i) => { const D = C.UNITS[u.type] || C.UNITS.infantry, tc = side === "T" && fit && i >= base ? turned[i - base] : null, m = R0.map((q, ri) => { const L = tc ? (ri < tc.ri ? q.uY && q.uY[tc.i] : q.uT && q.uT[i]) : !fit ? null : side === "Y" ? q.uY && q.uY[ri < Math.min(99, ...turned.map(z => z.ri)) ? rem[i] : i] : q.uT && q.uT[i]; return L != null ? L : side === "Y" ? even(u, q, st.you, en.you, q.menYou) : even(u, q, st.them, en.them, q.menThem); });
    return { c: BEAST.test(u.type) ? "beast" : u.type === "horsearch" ? "harch" : D.cls || "inf", k: u.type, n0: side === "T" ? guess(n0(u)) : n0(u), n1: u.men, m, ...(u.ally ? { al: 1 } : {}), ...(tc ? { tc: tc.ri } : {}) }; };
  const you = Y.map((u, i) => U(u, "Y", i)), them = T.map((u, i) => U(u, "T", i)), P = r.post || {}, at = id => Y.findIndex(u => u.co === id && !u.ally), van = live ? at(P.van) : r.van, res = live ? at(P.res) : r.res, horse = (L) => L.some(u => /cav|harch/.test(u.c)), ch = live ? (done ? r.chase : 0) : r.pursue, won = r.result === "won" ? you : them;
  /* whose arms. An older record holds your crest when you led it yourself, and the name of any great house that came; where it holds nothing, your banner is the one you have now */
  const K = r.coats || {}, armsBy = k => { if (!k) return null; if (typeof k === "object") return F.arms(k); const H = k.startsWith("m:") ? C.HOLDINGS[k.slice(2)] : C.HOUSES[k]; return H && H.banner ? F.arms(H.banner) : null; }, al = [], lvs = new Map(), order = Y.map((_, i) => rem.length === Y.length ? rem[i] : i), S0 = o.s; let mine = K.y || (r.cmd && r.cmd.you && r.cmd.you.crest) || (S0 && (S0.house && S0.house.sigil || S0.company && S0.company.banner)) || null, hid = r.terrain === "hollow" && !!((r.coats || {}).hid || S0 && S0.crown !== undefined && B.secretOut && !B.secretOut(S0)); if (hid) mine = null;   // v7.9.0: nobody carries your banner down there while it's a secret
  const coat = (u, i0) => { let k = null, lv = 0; if (u && (u.ally || !u.name && i0 != null)) { const q = (K.a || []).find(z => z[1].includes(i0)); if (q) k = q[0] || 0; else if (r.coats) return { lv: 0, tr: 0 }; else k = u.name && B.fieldNamed ? B.fieldNamed(u.name) || (/levies$/.test(u.name) ? null : 0) : null; if (k == null) return { lv: 0, tr: 0 }; const j = JSON.stringify(k); if (!lvs.has(j)) { lvs.set(j, lvs.size + 1); al.push(armsBy(k)); } lv = lvs.get(j); } const t = (K.t || "")[i0]; return { lv, tr: t === "l" || lv ? (t === "l" || !t ? 1 : 2) : t === "s" ? 4 : t == null ? 2 : +t, ...(t === "s" ? { own: 1 } : {}), ...(u && u.ally && u.name ? { nm: u.name } : {}) }; };
  Y.forEach((u, i) => Object.assign(you[i], coat(u, order[i]))); them.forEach((u, i) => { if (u.tc != null) { const L = Array.from({ length: Y.length + turned.length }, (_, j) => j); let at = null; turned.forEach((z, j) => { const q = L.splice(z.i, 1)[0]; if (j === i - base) at = q; }); const c = (K.a || []).some(z => z[1].includes(at)) ? coat({ ally: 1 }, at) : { lv: 0, tr: 1 }; Object.assign(u, c, { was: "you" }); } });
  const gloam = T.some(u => GLOAM.test(u.type)), dead = r.summoned ? (live ? B.deadShow(o.s, r) : r.dead) : null, walls = live ? (r.war && r.war.kind === "storm" && B.wallsOf ? B.wallsOf(o.s, r.war.id) : 0) : r.walls || 0, cmd = r.cmd || {}, house = cmd.them && cmd.them.house && C.HOUSES[cmd.them.house], foe = live ? r.them.name : r.foe, E = K.e || (B.fieldFoe ? B.fieldFoe((cmd.them && cmd.them.house && cmd.them.n) || "") || B.fieldFoe(foe) : null), EH = typeof E === "string" ? C.HOUSES[E] || C.HOLDINGS[E.slice(2)] : null, ofE = E ? K.en || EH && `House ${C.HOUSES[E] ? EH.name : EH.minor}` : house ? `House ${house.name}` : "";
  return { t: r.terrain, att: r.att, ...(done && /^(won|lost|withdrew)$/.test(r.result || "") ? { res: r.result, end: [en.you, en.them] } : {}), start: [st.you, open ? them.reduce((a, u) => a + u.n0, 0) : st.them], you, them, tY: r.tYou || "line", tT: live && !r.known && R0.length < 1 ? "line" : r.tThem || "line",
    R: R0.map(q => ({ you: q.you, them: q.them, x: q.x, mom: q.mom, nY: q.menYou, nT: q.menThem, mY: q.mY == null ? 80 : q.mY, mT: q.mT == null ? 80 : q.mT, ...(q.sum ? { sum: 1 } : {}), ...(q.duel != null ? { duel: q.duel } : {}), ...(q.fake != null ? { fake: q.fake } : {}), ...(q.fg ? { fg: q.fg } : {}), ...(q.turn ? { turned: 1 } : {}) })),
    ...(van >= 0 ? { van } : {}), ...(res >= 0 ? { res2: res, resIn: (live ? P.used : r.resIn) || 0 } : {}), ...(ch ? { chase: ch.by === "horse" && !horse(won) ? { by: "beast" } : { by: ch.by } } : {}), ...(walls ? { walls } : {}), ...(dead ? { dead: { sk: dead.sk || 0, gh: dead.gh || 0, dk: dead.dk || 0, be: dead.be || 0, ...(dead.lead ? { lead: dead.lead } : {}), ...(dead.bk ? { bk: dead.bk } : {}) }, sumAt: R0.some(q => q.sum) ? 1 : null } : {}),
    ...(gloam ? { gloam: 1 } : {}), ...(!gloam && r.terrain === "hollow" ? { under: 1 } : {}), ...(r.big ? { big: 1 } : {}), sd: hash(r.id) % 997, arms: { you: F.arms(mine), them: gloam ? null : E ? armsBy(E) : house ? F.arms(house.banner) : null, ...(al.length ? { al } : {}), ...(!gloam && ofE ? { of: ofE } : {}) }, names: { you: (cmd.you && cmd.you.n) || (o.s && o.s.hero.name) || "You", them: (cmd.them && cmd.them.n) || String(foe || "The enemy").replace(/^./, c => c.toUpperCase()) }, foe: String(foe || ""),
    // v7.5.0: who was there and which of your powers you used, where the record says (field.js). An older one says only who led
    ...(r.there && r.there.length ? { who: (open ? r.there.filter(e => !e.them || e.n === (cmd.them && cmd.them.n)) : r.there).map(e => e.h ? { ...e, arms: e.h === "y" ? F.arms(mine) : armsBy(e.h) } : e) } : {}), ...(r.arts && r.arts.length || live && r.nightMarch ? { pw: (r.arts || []).concat(live && r.nightMarch ? [{ k: "march", r: 1 }] : []) } : {}), ...(r.heroDown ? { heroDown: 1 } : {}), ...(r.champDead ? { champDead: 1 } : {}), ...(cmd.you && (cmd.you.sym === "crest" || cmd.you.crown) ? { self: 1 } : {}), ...(cmd.you && cmd.you.crown && !hid ? { crown: 1 } : {}), ...(house && cmd.them.n ? { lord: 1 } : {}), ...(open ? { open: 1 } : {}) };
};
// where it's fought and what the sky was doing. A battle of this season shows the country as it stands; an older one doesn't guess at how the keeps looked
F.stage = (s, r, colour, o = {}) => {
  const id = String(r.place || "").replace(/^h:/, ""), now = o.live || r.date === B.date(s), se = now ? s.season : r.season != null ? r.season : SEASON(r.date), D = o.film || F.film(r, { ...o, s }), wild = r.terrain === "hollow", L = wild ? { se: 1, h: {} } : now ? F.land(s, colour) : { se: se == null ? 1 : se, h: Object.fromEntries(Object.keys(C.HOLDINGS).map(k => [k, { c: "#8d8579", p: 60, wl: C.HOLDINGS[k].walls }])) }; if (!now) { delete L.dark; delete L.w; }
  const known = C.HOLDINGS[id] || geo().places[id], night = (o.live ? r.nightMarch || r.tYou === "night" && r.phase !== "setup" : r.dark) || D.gloam, g = wild || !known ? { t: r.terrain, p: "wilds", se: L.se, h: {} } : F.ground(L, id, { t: r.terrain, bare: D.walls > 0 }), { dark, ...G2 } = g; delete G2.war;
  return { ...G2, ...(night && !wild ? { dark: 1 } : {}), ...(D.walls ? { wall: Math.min(3, D.walls) } : {}) };
};
// rain, snow or mist, from the season and the country: only ever a picture, and never snow in summer
F.weather = (g, sd) => { if (g.t === "hollow") return ""; const k = (sd * 7919 + g.se * 131) % 100; return g.se === 3 ? (g.p === "sun" ? (k < 30 ? "rain" : "") : k < (g.p === "winter" || g.t === "pass" ? 65 : 40) ? "snow" : "") : g.se === 1 ? (k < 10 ? "rain" : "") : k < (g.p === "dusk" || g.p === "salt" ? 45 : 28) ? "rain" : k > 86 ? "mist" : ""; };
if (typeof module !== "undefined" && module.exports) module.exports = F;
})(typeof window !== "undefined" ? window : globalThis);
