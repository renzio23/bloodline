/* v7.5.0: what a battle remembers for its picture: who was there, with what in their hands, who fell and who was hurt, and which of your powers
   you used and when. It only ever writes things down. Nothing here changes a fight, spends anything or touches the game's dice, and a battle fought
   before this never gets any of it made up.
     b.there [{ r: you|spouse|pillar|cap|cmd|champ, n, id, u (which of your companies), w: [kind, quality, name], a armour, x sex, lead, big, them }]
     b.coats   { y: your banner that day, a: [[whose arms, which companies]], t: how well each company's turned out (a letter each), e: their arms, if they're anybody's }
     b.arts    [{ k: fire|wraith|dk|camp|star|march, r (which round it came before), n (fire's rank), all (their whole line), who }] */
(function (root) {
"use strict";
const B = root.BL, C = root.BLC;
const own = s => (s.companies || []);
// (asked of a copy: the first time anybody's weapon is looked at it's written on them, and a picture writes nothing on anybody)
const arms = p => { let a = null; try { a = p && B.armsOf ? B.armsOf({ ...p }) : null; } catch (e) { a = null; } return a && a.kind ? { w: [a.kind, a.q === "starfall" ? 2 : a.q === "master" ? 1 : 0, a.name || ""], a: B.armourOf ? B.armourOf(p) : 0 } : { a: B.armourOf ? B.armourOf(p) : 0 }; };
const entry = (r, p, o) => ({ r, n: p.name, ...(p.id != null ? { id: p.id } : {}), ...arms(p), ...(p.sex === "f" ? { x: "f" } : {}), ...(B.buildOf && B.buildOf({ ...p }) === "huge" ? { big: 1 } : {}), ...o });
// a captain of a house wears its colours: what the record of them says, never what their name sounds like. A house's own child, a squire a lord sent,
// somebody who once held a keep. h: a great house, "m:keep", a coat of their own, or "y" for one of yours
const ofHouse = (s, p) => { if (!p) return 0; if (p.coat && p.coat.field) return { ...p.coat }; const R = s.realm || {}; if (p.uid != null) for (const h in R.houses || {}) if ((R.houses[h].fam || []).some(f => f.uid === p.uid && f.role !== "away")) return h; const q = p.sqId != null && ((s.dyn && s.dyn.squires) || s.squires || []).find(z => z.id === p.sqId), from = String(p.house || (q && q.from) || p.from || ""), h = from.replace(/^house:/, ""); if (C.HOUSES[h]) return h; if (/^lord:/.test(from)) { const L = R.hold && R.hold[from.slice(5)] && R.hold[from.slice(5)].lord; const a = L && B.lordArms(L, s); if (a) return { ...a }; } return p.sibId != null || p.kid != null ? "y" : 0; };
B.fieldPerson = p => arms(p);
const crested = (s, p) => { const h = guard(() => ofHouse(s, p)); return h ? { h } : {}; };
const MOST = 14;
B.fieldWho = (s, b) => {
  const L = [], foot = b.you.units.filter(u => !u.hero), at = co => foot.findIndex(u => u.co === co && !u.ally), K = s.court, has = n => L.some(e => !e.them && e.n === n), add = e => { if (e.n && !has(e.n) && L.length < MOST) L.push(e); };
  if (b.you.units.some(u => u.hero)) add(entry("you", s.hero, { lead: 1, id: undefined }));
  for (const id of b.wallsworn || []) { const w = B.wallById(s, id); if (w) add(entry("pillar", w, { ...(w.keeper ? { first: 1 } : {}) })); }
  const person = m => { if (m.by) { const p = B.seatSrc && B.seatSrc(s, m.by) || B.seatLeader && B.seatLeader(s, m.by); return p && p.name === m.name ? p : null; } for (const c of own(s)) for (const k of [c.captain].concat(c.lts || [])) if (k && k.name === m.name && (m.cap == null || k.id === m.cap)) return k; return null; };
  for (const m of b.cmdrs || []) { const p = person(m); add(p ? entry("cmd", p, { ...(m.by ? { by: m.by } : { cap: 1, ...crested(s, p) }), ...(m.w === 1 ? { lead: 1 } : {}), ...(m.co != null && at(m.co) >= 0 ? { u: at(m.co) } : {}) }) : { r: "cmd", n: m.name, a: 0, ...(m.w === 1 ? { lead: 1 } : {}) }); }
  if (b.led && !L.some(e => e.lead)) add({ r: "cmd", n: b.led.name, a: 2, lead: 1 });
  for (const u of foot.slice().sort((a, c) => c.men - a.men)) { const c = u.co != null && !u.ally && own(s).find(x => x.id === u.co), k = c && c.captain; if (k && k.name && !(B.hurt && B.hurt(s, k))) add(entry("cap", k, { u: at(u.co), ...crested(s, k) })); }
  const sp = !b.led && !b.hollowHost && B.spouse && B.spouse(s); if (sp && (sp.traits || []).includes("martial")) add(entry("spouse", sp, {}));
  const ch = b.them.champion, cm = b.cmd && b.cmd.them; if (ch && ch.name) L.push(entry("champ", ch, { them: 1, id: undefined, ...(cm && cm.n === ch.name ? { lead: 1 } : {}) }));
  if (cm && cm.house && cm.n && !(ch && ch.name === cm.n)) L.push({ r: "cmd", n: cm.n, a: 2, lead: 1, them: 1 });   // their lord, when the war says it's them
  return L.map(e => { for (const k in e) if (e[k] === undefined) delete e[k]; return e; });
};
/* ---------- whose colours everybody wears, as they were that day ---------- */
const HOUSE = n => { for (const h in C.HOUSES) if (C.HOUSES[h].name === n) return h; return null; }, MINOR = n => { for (const k in C.HOLDINGS) if (C.HOLDINGS[k].minor === n && C.HOLDINGS[k].banner) return k; return null; };
// a banner by the name of whoever flies it: a great house's key, a small house's keep ("m:highgate"), their own if the game holds one, or nothing. Nobody's arms are made up here: they're all in content.js
const named = n => { const w = String(n || "").replace(/^House /, "").replace(/^(Lord|Lady|Ser|Dame|King|Queen|Prince|Princess) /, "").replace(/\s*\(.*$/, "").replace(/['\u2019]s\b.*$/, "").replace(/ (men|levies|riders|host)$/, "").trim().split(" ").pop(), h = HOUSE(w), m = !h && MINOR(w); return h || (m ? "m:" + m : null); };
const flies = (s, u) => { const h = /^House /.test(u.name || "") && named(u.name); if (h) return h; const r = s.realm && u.from && s.realm.hold && s.realm.hold[u.from], L = r && r.lord; if (r && !L && r.liege === "you") return "y"; if (yours(s, L)) { const b = L.f && B.kidArms && B.kidArms(s, L.f); return b ? { ...b } : "y"; } if (L) { if (L.banner && L.banner.field) { for (const k in C.HOUSES) if (C.HOUSES[k].banner === L.banner || C.HOUSES[k].name === L.house) return k; return MINOR(L.house) ? "m:" + MINOR(L.house) : { ...L.banner }; } return named(L.house); } return named(u.name); };
B.fieldNamed = named; B.fieldHouse = ofHouse;
// a host led by a small lord by name ("Lord Osric Bale's host") is that lord's own house. "Rook's riders" may be anybody
B.fieldFoe = n => { const k = /^(Lord|Lady) \S/.test(n || "") ? named(n) : null; return k && k.startsWith("m:") ? k : null; };
B.houseArms = n => { const k = HOUSE(n) || MINOR(n); return k ? (C.HOUSES[k] || C.HOLDINGS[k]).banner : null; };   // every great house and every small one with a keep. Anybody else has none
// a branch of your own house flies yours, whatever it is today; anybody else what they took when they got a keep, or their house's
const yours = (s, L) => !!(s && s.house && s.house.sigil && L && (L.kin || L.house === s.house.name && !(L.banner && L.banner.field) && !B.houseArms(L.house)));
B.lordArms = (L, s) => !L ? null : yours(s, L) ? L.kin && B.kidArms && L.f && B.kidArms(s, L.f) || s.house.sigil : L.banner && L.banner.field ? L.banner : B.houseArms(L.house);
/* Whoever holds a keep and comes of no house with arms takes some of their own, once (Renzio, 25 Dec 2026). They're written on the lord, so a new name
   or a new banner of yours changes nothing; an heir has them after them; and B.carry takes them along (coat) to the cells, the council and back.
   Made from the life's own seed and never from its dice. One light and one dark, so they can be read across a field, and as unlike everybody else's as can be */
const hash = t => { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const LIGHT = ["argent", "or", "bone"], DARK = ["sable", "gules", "azure", "vert", "purpure"], DULL = ["argent,bone", "purpure,sable", "azure,purpure"], NOT = new Set(["none", "crown", "falling", "skull"]);   // a crown is a king's, a falling star Starcrest's, a skull the badge of the enemy dead
const mixup = (h, n) => { h = Math.imul(h ^ (n + 1) * 0x9e3779b1, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; };
const draw = z => { const at = (L, n) => L[mixup(z, n) % L.length], dark = mixup(z, 1) % 3 > 0, A = dark ? DARK : LIGHT, field = at(["plain", "plain", "bordure", "pale", "fess", "chevron", "saltire", "quarterly", "bend"], 2), c1 = at(A, 3), c3 = at(dark ? LIGHT : DARK, 4), two = field === "bordure" ? (dark ? LIGHT : DARK) : A.filter(c => c !== c1 && !DULL.includes([c, c1].sort().join())), c2 = field === "plain" ? c3 : at(two.length ? two : A.filter(c => c !== c1), 5);
  return { field, c1, c2, charge: at(Object.keys(C.CHARGES).filter(k => !NOT.has(k)), 6), c3 }; };
const alike = (a, b) => (a.charge === b.charge ? a.c1 === b.c1 ? 40 : 4 : 0) + (a.c1 === b.c1 ? a.field === b.field && (a.field === "plain" || a.c2 === b.c2) ? 6 : 1 : 0);
B.newArms = (s, L, id) => { const T = Object.values(C.HOUSES).map(h => [h.banner, 1]).concat(Object.values(C.HOLDINGS).filter(h => h.banner).map(h => [h.banner, 1]), Object.values(s.realm.hold).filter(r => r.lord && r.lord !== L && r.lord.banner && r.lord.banner.field).map(r => [r.lord.banner, 2]), s.house && s.house.sigil ? [[s.house.sigil, 2]] : []);
  const z = hash(`${s.seed || 0}|${id}|${L.name}`); let best = null, low = 1e9; for (let i = 0; i < 48; i++) { const b = draw(mixup(z, 100 + i)), n = T.reduce((q, [t, w]) => q + alike(b, t) * w, 0); if (n < low) { low = n; best = b; } } return best; };
B.raiseArms = s => { const H = s && s.realm && s.realm.hold, out = []; if (H) for (const id in H) { const L = H[id].lord; if (!L || yours(s, L)) continue; if (!(L.banner && L.banner.field)) { if (B.houseArms(L.house) || L.head) continue; const kin = (C.MINOR_SURNAMES || []).includes(L.house) && Object.values(H).map(r => r.lord).find(o => o && o !== L && o.house === L.house && o.banner && o.banner.field);   // one family name, one coat. "Ironjaw" and "the Red" are nobody's family
    L.banner = { ...(L.coat && L.coat.field ? L.coat : kin ? kin.banner : B.newArms(s, L, id)) }; out.push(L); } if (!B.houseArms(L.house) && !L.coat) L.coat = { ...L.banner }; } return out; };
// "a gold wolf on black and red"
B.blazon = b => { const T = k => C.TINCTURES[k].name.toLowerCase(), c = T(b.c3) === "bone" ? "pale" : T(b.c3), w = C.CHARGES[b.charge].name.toLowerCase(); return `${b.charge === "none" ? "" : `${/s$/.test(w) ? "" : "a "}${c} ${w} on `}${T(b.c1)}${b.field === "plain" ? "" : b.field === "bordure" ? ` with a ${T(b.c2)} border` : ` and ${T(b.c2)}`}`; };
B.fieldCoats = (s, b) => {
  const mine = s.house && s.house.sigil || s.company && s.company.banner, foot = b.you.units.filter(u => !u.hero), A = [], o = {}, put = (k, i) => { const j = JSON.stringify(k), q = A.find(z => JSON.stringify(z[0]) === j); if (q) q[1].push(i); else A.push([k, [i]]); }; let t = "";
  if (b.hollowHost && !B.secretOut(s)) o.hid = 1; else if (mine) o.y = { ...mine };
  foot.forEach((u, i) => { const c = !u.ally && u.co != null && own(s).find(x => x.id === u.co); t += c ? c.std ? "s" : String(Math.max(0, Math.min(3, c.gear || 0))) : "l"; if (u.ally) { const k = flies(s, u); if (k !== "y") put(k || 0, i); } });   // 0: sworn to you, with no arms anybody's written down
  if (A.length) o.a = A; if (t) o.t = t;
  const cm = b.cmd && b.cmd.them, w = b.war, R = s.realm; const H = w && w.id && R && R.hold && R.hold[w.id], led = B.fieldFoe(cm && cm.house && cm.n) || B.fieldFoe(b.them && b.them.name);
  const him = !led && R && Object.keys(R.hold || {}).find(k => { const L = R.hold[k].lord; return L && L.banner && L.banner.field && !B.houseArms(L.house) && (cm && cm.n === L.name || b.them && String(b.them.name).startsWith(L.name + "'s ")); });
  if (led) o.e = led; else if (him) { o.e = { ...R.hold[him].lord.banner }; o.en = R.hold[him].lord.name; }   // the lord whose host it is
  else if (H && H.lord && (cm && cm.house ? w.kind === "storm" && H.liege !== "you" : /^(rebel|lord)$/.test((H.trouble || {}).kind || ""))) { const k = flies(s, { from: w.id }); if (k && k !== "y") { o.e = k; if (typeof k === "object") o.en = H.lord.name; } }   // the keep's own lord on the walls, or in revolt
  return o;
};
const guard = f => { try { return f(); } catch (e) { return null; } };   // a picture is never worth a battle
const _obs = B.onBattleStart;
for (const fn of ["load", "endTurn", "choose", "tidy"]) { const f = B[fn]; if (f) B[fn] = function (s) { const r = f.apply(this, arguments); guard(() => B.raiseArms(fn === "load" ? r : s)); return r; }; }
const _gl = B.grantLand;
B.grantLand = function (s, id) { let r = _gl.apply(this, arguments); const L = s.realm && s.realm.hold[id] && s.realm.hold[id].lord; if ((guard(() => B.raiseArms(s)) || []).includes(L) && typeof r === "string") r += ` ${L.sex === "f" ? "Her" : "His"} arms: ${B.blazon(L.banner)}.`; return r; };
B.onBattleStart = function (s, b) { const r = _obs ? _obs.apply(this, arguments) : undefined; if (b) { b.there = guard(() => B.fieldWho(s, b)) || []; b.coats = guard(() => B.fieldCoats(s, b)) || {}; } return r; };
/* ---------- your powers, as you use them ---------- */
const mark = (b, e) => (b.arts = b.arts || []).push(e);
const _br = B.battleRound;
B.battleRound = function (s, choice) {
  const b = s.pending, was = b && b.type === "battle" ? { fire: b.fire, wr: b.wraiths, dk: b.dkChamp, ar: b.arrows, n: b.rounds.length } : null, r = _br.apply(this, arguments);
  if (was) {
    if (b.fire && !was.fire) mark(b, { k: "fire", r: was.n + 1, n: Math.max(1, B.fireRank ? B.fireRank(s) : 1), ...(choice === "burninghost" ? { all: 1 } : {}) });
    if (b.wraiths && !was.wr) mark(b, { k: "wraith", r: was.n + 1 });
    if (b.dkChamp && !was.dk) mark(b, { k: "dk", r: was.n + 1, who: b.dkChamp });
    if (b.arrows && !was.ar) mark(b, { k: "star", r: was.n + 1 });
  }
  return r;
};
const _bs = B.battleSetup;
B.battleSetup = function (s, cmd) { const b = s.pending, m = b && b.type === "battle" && cmd === "begin" && b.tYou === "night" && !b.nightRoll && b.morale ? b.morale.them : null, r = _bs.apply(this, arguments); if (m != null && b.nightRoll && b.morale.them < m) mark(b, { k: "camp", r: 1 }); return r; };
/* ---------- who fell, and who was carried off ---------- */
const sword = (s, e) => { if (e.r === "pillar") return s.court && (s.court.wall || []).find(w => w.id === e.id); if (e.by) return B.seatSrc && B.seatSrc(s, e.by); for (const c of own(s)) for (const k of [c.captain].concat(c.lts || [])) if (k && k.id === e.id && k.name === e.n) return k; return null; };
const watch = (s, b, f) => { const W = b && b.there && b.result !== "declined" ? b.there.filter(e => !e.them && /pillar|cap|cmd/.test(e.r)).map(e => { const p = guard(() => sword(s, e)); return { e, p, h: p && p.hurt || 0 }; }).filter(q => q.p && q.p.name === q.e.n) : [], r = f(); for (const { e, p, h } of W) { const q = guard(() => sword(s, e)); if (!q || q.name !== e.n) e.out = "fell"; else if ((p.hurt || 0) > h && p.hurt > s.turn) e.out = "hurt"; } return r; };
const _cab = B.captainsAfterBattle, _obe = B.onBattleEnd;
B.captainsAfterBattle = function (s, b) { return watch(s, b, () => _cab.apply(this, arguments)); };
B.onBattleEnd = function (s, b) { return watch(s, b, () => _obe ? _obe.apply(this, arguments) : undefined); };
/* ---------- which of your creatures came ---------- */
const _ds = B.deadShow;
B.deadShow = function (s, b) { const d = _ds.apply(this, arguments); if (b.bk) return { ...d, be: Math.max(d ? d.be : 0, b.bk.length), bk: b.bk }; if (!d || !d.be) return d; const L = s.hollow && s.hollow.creatures || [], q = b.summonSel, bk = (q ? q.creatures || [] : L.map((_, i) => i)).map(i => L[i] && L[i].key).filter(Boolean).slice(0, 12); return bk.length ? { ...d, bk } : d; };
// what the record keeps of all that. Called as the battle is put away (engine.js, closeBattle)
B.fieldRec = (s, b) => { const pw = (b.arts || []).concat(b.nightMarch ? [{ k: "march", r: 1 }] : []); return { ...(b.there && b.there.length ? { there: b.there } : {}), ...(pw.length ? { arts: pw } : {}), ...(b.coats && Object.keys(b.coats).length ? { coats: b.coats } : {}) }; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
