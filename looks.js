/* v7.9.0 (Renzio, 27 Dec 2026): master plate for you, and how your best gear looks.
   Master plate is hero.armour 4: made by a master smith of your own, dear, and a small step better than plate.
   A look is only ever a look: nothing here touches strength, and the pictures are the only thing that asks.
     hero.look = { h helm, s finish, c cape }        the armour you wear (only master plate has one)
     hero.lk, a sword in the rack's lk, arms.lk = { m metalwork, g grip, k mark }        a master-forged sword or better; only what was chosen is written
     design.motif, design.grip, design.mark        the same three, on starfall
   Nothing written means the smith chose, and the smith always chooses well. An old weapon has nothing written and looks as it always did. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, chron } = X; root.BLLK = 1;
C.HERO_ARMOUR = ["Rags", "Leather", "Mail", "Plate", "Master plate"]; C.MASTER_PLATE = 1500; C.RESTYLE = 60;   // a master smith's fifth comes off the first, as off everything else of yours
C.LOOK = {
  m: ["flame", "wave", "frost", "sun", "raven", "thorn", "wolf", "bone", "star", "hawk", "knight", "nameless", "crown", "salt", "moon"], g: ["red", "brown", "dark", "black", "hide", "blue", "green", "white", "plum"], k: ["sigil", "beast", "none"],
  h: ["visor", "barbute", "great", "crest", "crown"], s: ["gilt", "bright", "black", "star"], c: ["house", "dark", "none"]
};
B.armourName = s => C.HERO_ARMOUR[s.hero.armour] || "Plate";
const WENDRIC = "Wendric Halloran", king = s => s.title >= 6 && !!s.crown && s.crown.house === "you", sig = s => s.house && s.house.sigil, charge = s => { const b = sig(s), H = b && C.CHARGES[b.charge]; return !!H && !!(H.d || H.s); };
/* v7.9.1 (Renzio: "the old smiths can make armour"): a master smith, a Halloran, or the first smith of them all, all at a master's price.
   hero.look.by = { k, n } says whose work it is. Nobody but you hears the first smith's name while your secret's safe. */
B.plateMakers = s => { const M = s.smiths || {}; return [M.master && { k: "master", n: M.master.name }, M.halloran && { k: "halloran", n: M.halloran.name }, s.sf && s.sf.smith && { k: "first", n: WENDRIC }].filter(Boolean); };
B.plateBy = s => (s.hero.armour === 4 && s.hero.look && s.hero.look.by) || null;
const smith = s => B.plateMakers(s).length > 0, first = s => !!(s.sf && s.sf.smith);

/* ---------- master plate ---------- */
const _gc = B.heroGearCost; B.heroGearCost = function (slot, tier, s) { return slot === "armour" && tier === 4 ? Math.round(C.MASTER_PLATE * (smith(s || {}) ? 0.8 : 1)) : _gc.apply(this, arguments); };
B.plateWhy = s => s.hero.armour > 3 ? "You wear it." : s.hero.armour < 3 ? "Plate first." : !smith(s) ? "It takes a master smith. Hire one for your forge." : s.gold < B.heroGearCost("armour", 4, s) ? `Needs ${X.fmt(B.heroGearCost("armour", 4, s))} gold.` : "";
// what the smith does if you say nothing: your colours on your back, gold on the edges, and a crown on it if you've one to wear
B.smithLook = s => ({ h: king(s) ? "crown" : "visor", s: ((s.hero.look || {}).by || {}).k === "first" ? "star" : "gilt", c: sig(s) ? "house" : "dark" });
const _bh = B.buyHeroGear; B.buyHeroGear = function (s, slot, by) {
  if (slot !== "armour" || s.hero.armour !== 3) return _bh.apply(this, arguments); if (B.plateWhy(s)) return false;
  s.gold -= B.heroGearCost("armour", 4, s); s.hero.armour = 4; const L = B.plateMakers(s), m = L.find(x => x.k === by) || L[0]; s.hero.look = { by: m }; s.hero.look = { ...B.smithLook(s), by: m }; s.hero.fit = s.turn;
  chron(s, m.k === "first" && !B.secretOut(s) ? `${B.heroName(s)} had new armour made. It took all season.` : `${m.n}${m.k === "first" ? ", the first of the starfall smiths," : ""} made ${B.heroName(s)}'s armour. It took all season.`); return true;
};

/* ---------- choosing ---------- */
const fig = s => B.swordAt && (ref => ref === "armour" ? null : B.swordAt(s, ref));
B.lookOf = (s, ref) => { if (ref === "armour") { const { by, ...L } = s.hero.look || {}; return { ...B.smithLook(s), ...L }; } const w = fig(s)(ref); if (!w) return {}; if (w.star) { const d = (C.BLADES[w.blade] || {}).design || {}; return { m: d.motif || "", g: d.grip || "", k: d.mark || "" }; } return { m: "", g: "", k: "", ...(w.lk || {}) }; };
B.lookParts = (s, ref) => ref === "armour" ? { h: C.LOOK.h.filter(k => k !== "crown" || king(s) || (s.hero.look || {}).h === "crown"), s: C.LOOK.s.filter(k => k !== "star" || (s.hero.look || {}).s === "star" || (B.plateBy(s) || {}).k === "first" || (first(s) && !B.lookFree(s, "armour"))), c: C.LOOK.c.filter(k => k !== "house" || sig(s)) } : { m: [""].concat(C.LOOK.m), g: [""].concat(C.LOOK.g), k: charge(s) ? [""].concat(C.LOOK.k) : [] };
// a relic is its own thing: nobody takes a file to it
B.canLook = (s, ref) => { if (ref === "armour") return s.hero.armour === 4; const w = fig(s)(ref); return !!w && (w.star ? !!C.BLADES[w.blade].forged : w.g >= 2); };
// while it's still on the bench it's part of the price
B.lookFree = (s, ref) => { if (ref === "armour") return s.hero.fit === s.turn; const w = fig(s)(ref); return !!w && !w.star && w.t === s.turn; };
B.lookCost = (s, ref) => B.lookFree(s, ref) ? 0 : C.RESTYLE;
B.lookWhy = (s, ref) => !B.canLook(s, ref) ? "Only for master-forged and better." : B.lookFree(s, ref) ? "" : !smith(s) ? "Needs a master smith at your forge." : s.gold < C.RESTYLE ? `Needs ${C.RESTYLE} gold.` : "";
const clean = (s, ref, L) => { const P = B.lookParts(s, ref), o = {}; for (const k in P) if (L[k] && P[k].includes(L[k])) o[k] = L[k]; return o; }, same = (a, b) => ["m", "g", "k", "h", "s", "c"].every(k => (a[k] || "") === (b[k] || ""));
B.setLook = function (s, ref, L) {
  const why = B.lookWhy(s, ref); if (why) return why; const n = clean(s, ref, L || {}), was = B.lookOf(s, ref); if (same(was, ref === "armour" ? { ...was, ...n } : n)) return ""; s.gold -= B.lookCost(s, ref);
  if (ref === "armour") { const by = (s.hero.look || {}).by; s.hero.look = { ...B.smithLook(s), ...n, ...(by ? { by } : {}) }; return "Your armour's as you wanted it."; } const w = fig(s)(ref);
  if (w.star) { for (const D of new Set([C.BLADES[w.blade], s.sf && s.sf.forged && s.sf.forged[w.blade]].filter(Boolean))) { const d = { ...(D.design || { seed: w.blade }), motif: n.m || "" }; delete d.grip; delete d.mark; if (n.g) d.grip = n.g; if (n.k) d.mark = n.k; D.design = d; } }
  else { const o = ref === "own" ? s.hero : s.arm.rack.find(r => "r:" + r.id === ref); if (Object.keys(n).length) o.lk = n; else delete o.lk; }
  return `${w.n || "Your sword"} is as you wanted it.`;
};

/* ---------- the way it goes down there ---------- */
// 0 for a life that never had the dark arts. Grander as you are
B.hollowGrade = s => { if (!s.origin) return 0; const r = s.hero.lich ? 5 : B.artRank(s); return r >= 4 ? 4 : r >= 3 ? 3 : r >= 2 ? 2 : 1; };
B.secretOut = s => !!(s.crown && s.crown.revealed);
// a fight where nobody may know it's you: down in the Hollow, or as the rider. The sword's yours, but nothing about it says so
B.masked = (s, f) => !!(s.origin && f && f.ctx && (f.ctx.hollow || f.ctx.evId === "rider_hunter" || (f.ctx.data || {}).ev === "rider_hunter") && !B.secretOut(s));

/* ---------- whose arms somebody wears ---------- */
B.wornArms = (s, p) => { const h = B.fieldHouse && B.fieldHouse(s, p); return (h && (typeof h === "object" ? h : (C.HOUSES[h] || C.HOLDINGS[String(h).replace(/^m:/, "")] || {}).banner)) || sig(s) || (s.company && s.company.banner) || null; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
