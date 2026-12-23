/* v7.0.0 (Renzio, 23 Dec 2026): people stay who they are.
   A name isn't a person. A knight is dubbed "Ser", a legend's name grows "the Red Spear", a captain becomes a Pillar or a lord; and until now
   the weapon, the build, the height and the past were read off the name each time, so the same man had a sword in one chair and a hammer in the
   next. What belongs to somebody is settled once, here, and goes with them through every door: B.rename when the name changes, B.carry when the
   job does, B.anew when it's truly somebody else. No dice are thrown, so nothing in an old save moves by itself. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), { C } = B._, X = B._, { cap, chron, say } = X;
root.BLPEOPLE = 1;

/* ================= what's yours is yours ================= */
B.nameKey = p => p.nk || p.name;   // the name they had when their weapon and build were settled
B.settle = p => { if (!p || !p.name) return p; if (B.armsOwn) B.armsOwn(p); if (B.buildOf) { B.buildOf(p); B.heightOf(p); } return p; };
B.rename = (p, name) => { if (!p || p.name === name) return p; B.settle(p); p.nk = B.nameKey(p); p.name = name; return p; };
const OWN = ["nk", "arms", "armour", "build", "cm", "before", "knighted", "sqId", "sibId", "f", "giftT", "ranks", "wounds"];
// from one job to the next: whatever the new place didn't set for itself comes along
B.carry = (from, to) => { if (!from || !to || from === to) return to; B.settle(from); to.nk = B.nameKey(from); for (const k of OWN) if (k !== "nk" && from[k] != null) to[k] = k === "arms" ? { ...from[k] } : from[k]; if (to.sex == null) to.sex = from.sex; return to; };
// a successor built on the old one's chair: the chair passes on, the body doesn't
B.anew = o => { const n = { ...o }; for (const k of OWN) delete n[k]; delete n.blade; delete n.born; delete n.die; return n; };

/* ================= legends: one weapon, that fits the name, the deed and how they fight ================= */
const SPEAR = /spear|lance/i, SWORD = /sword|falchion/i, HAL = l => !!l.halloran || /\bHalloran\b/.test(l.name || "");
B.armsFit = (l, kind) => { const e = String(l.epithet || ""); return HAL(l) ? SWORD.test(kind) : /\blance\b/i.test(e) ? /lance/i.test(kind) : /spear/i.test(e) || /with a spear/.test(l.deed || "") ? /spear/i.test(kind) : /blade|sword/i.test(e) ? SWORD.test(kind) : l.spear ? SPEAR.test(kind) : true; };
const ghost = l => ({ name: B.nameKey(l), sex: l.sex, sword: l.sword, legend: l.key || l.id, ...(HAL(l) ? { banner: "Halloran" } : {}) }), pickOf = (l, L) => L[[...B.nameKey(l)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % L.length];
function forged(l) {
  const a = { ...B.armsOwn(ghost(l)) }, e = String(l.epithet || ""); if (C.LEGEND_ARMS[l.key]) return a;
  if (!B.armsFit(l, a.kind)) a.kind = /\blance\b/i.test(e) ? "lance and arming sword" : HAL(l) || /blade|sword/i.test(e) ? pickOf(l, C.SWORDS) : "spear and shield";
  else if (/broken arm/.test(l.deed || "") && /two-handed|greatsword|warhammer/.test(a.kind)) a.kind = pickOf(l, ["one-handed longsword", "falchion", "morningstar"]);
  return a;
}
// a gift from your purse: a name nobody's own smith would have given it
B.armsGiven = (w, l) => { const a = w && w.arms; if (!a || a.q !== "master" || !a.name) return false; const N = [B.nameKey(w), w.name, l && l.name, l && `${l.name}, ${l.epithet}`].filter(Boolean); return !N.some(name => { const n = B.armsOwn({ name, sword: 5, ...(l && l.key ? { legend: l.key } : {}) }); return n.name === a.name; }); };
// the realm's page and your Pillar's page are about one person. w: the Pillar, if they're yours
B.legendKit = function (s, l, w) {
  if (!l || l.at === "hero") return l;
  if (w && w.arms && (B.armsGiven(w, l) || B.armsFit(l, w.arms.kind))) l.arms = { ...w.arms }; else if (!l.arms || !B.armsFit(l, l.arms.kind)) l.arms = forged(l);
  l.spear = SPEAR.test(l.arms.kind) ? 1 : 0; const g = w && w.build && !l.key ? w : ghost(l); B.buildOf(g); B.heightOf(g); if (!l.build) { l.build = g.build; l.cm = g.cm; }
  if (w) { w.nk = B.nameKey(l); w.arms = { ...l.arms }; w.build = l.build; w.cm = l.cm; bearer(s, l, w); } return l;
};
// what they carry, as any page should show it
B.legendLook = (s, l) => ({ ...ghost(l), nk: B.nameKey(l), arms: l.arms, build: l.build, cm: l.cm, ...(l.epithet === "the Starbearer" && s.crown && (s.crown.blades.embertide || {}).at === "starcrest" ? { blade: "embertide" } : {}) });
// the Starbearer brings Embertide, and it's Starcrest's: when they're gone from your side, so is it
function bearer(s, l, w) { const E = s.crown && s.crown.blades && s.crown.blades.embertide; if (l.epithet !== "the Starbearer" || !E || E.at !== "starcrest" || w.blade) return; E.at = "pil:" + w.id; E.own = "starcrest"; w.blade = "embertide"; }
const KEEPS = b => `${B.bladeName(b)} is Starcrest's. It came with its Starbearer, and it goes when they go.`;
const _tb = B.takeBlade; B.takeBlade = function (s, b) { const E = s.crown && s.crown.blades[b]; return E && E.own && /^pil:/.test(E.at) ? KEEPS(b) : _tb.apply(this, arguments); };
B.bladeKept = (s, b) => { const E = s.crown && s.crown.blades[b]; return E && E.own && /^pil:/.test(E.at) ? KEEPS(b) : ""; };
// whoever carried it is gone: it goes where it belongs, that day and not next season
B.bladesHome = function (s) {
  if (!s.crown || !s.crown.blades) return; for (const b in s.crown.blades) { const E = s.crown.blades[b], at = String(E.at || ""); if (!/^(pil|cap):/.test(at)) { delete E.own; continue; }
    const id = at.slice(4), w = at[0] === "p" ? s.court && (s.court.wall || []).find(w => String(w.id) === id) : [...own(s).values()].map(o => o.p).find(p => String(p.id) === id); if (w && (w.blade === b || !w.blade)) { w.blade = b; continue; }
    if (E.own) { E.at = E.own; delete E.own; say(s, `${B.bladeName(b)} went home to Starcrest.`); chron(s, `${B.bladeName(b)} went home to Starcrest.`, true); } else { E.at = "you"; say(s, `${B.bladeName(b)} came home to your armoury.`); chron(s, `${B.bladeName(b)} came home to your armoury: whoever carried it is gone.`); } }
};
for (const fn of ["onBattleEnd", "captainsAfterBattle", "realmSeason", "choose"]) { const f = B[fn]; if (f) B[fn] = function (s) { const r = f.apply(this, arguments); B.bladesHome(s); return r; }; }

/* ================= your own men, waiting to be Pillars: read from the men themselves, never from an old copy ================= */
const own = s => { const M = new Map(); for (const c of s.companies || []) { if (c.captain && c.captain.id != null) M.set(c.captain.id, { p: c.captain, k: "cap", c }); for (const l of c.lts || []) if (l.id != null) M.set(l.id, { p: l, k: "lt", c }); } for (const v of (s.realm && s.realm.standouts) || []) if (v.id != null) M.set(v.id, { p: v, k: "vet" }); return M; };
B.ownMan = (s, id) => own(s).get(id);
B.candSync = function (s) {
  const K = s.court; if (!K || !K.wallC) return; const M = own(s);
  K.wallC = K.wallC.filter(w => { const id = w.capId != null ? w.capId : w.ownId; if (id == null || id < 0) return true; const o = M.get(id); if (!o || K.wall.some(x => x.ownId === id)) return false;
    const p = o.p; w.name = p.name; w.sex = p.sex; if (p.sword != null) w.sword = p.sword; if (p.skill != null) w.skill = p.skill; if (p.age) w.age = p.age; if (p.bond != null) w.bond = p.bond; B.carry(p, w);
    if (o.k === "cap") { w.capId = id; w.src = `captain of ${o.c.name}`; delete w.ownId; delete w.ownKind; delete w.ownCo; } else { w.capId = null; w.ownId = id; w.ownKind = o.k; if (o.k === "lt") { w.ownCo = o.c.id; w.src = `your lieutenant in ${o.c.name}`; } else { delete w.ownCo; w.src = "a veteran who stood out in your service"; } } return true; });
};
const _wcs = B.wallCapSync; B.wallCapSync = function (s) { B.candSync(s); _wcs(s); B.candSync(s); };

if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
