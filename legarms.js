/* v7.10.3 (Renzio, 26 Dec 2026: "every legend's weapon is their own"). The look of a legend's weapon, and whose arms are on the shield.
   The first legends of the realm have theirs drawn by hand (art-legends.js). Everybody after them, and anybody you raise, is given one put together
   from a blade, a guard, a pommel and a colour, or a head, a collar and a shaft, as unlike every living legend's as it can be.
     arms.ds   "saltwife", or "long:2.7.4.1" (the kind, then which of each part). It's written on the weapon, so it goes wherever the weapon goes
     arms.q    "good": a named weapon of good steel. What used to be plain: the rules count it as they always did, and a master can still forge it again
     l.coat    the arms of a legend who comes of no house that has any
   Only looks and names: nothing here changes a fight or touches the game's dice. */
(function (root) {
"use strict";
const B = root.BL, C = root.BLC;
B.armsShape = kind => { const k = String(kind || "").toLowerCase(); return /dagger/.test(k) ? "dagger" : /lance/.test(k) ? "lance" : /spear/.test(k) ? "spear" : /morningstar|mace/.test(k) ? "star" : /hammer/.test(k) ? "hammer" : /two-handed axe|great ?axe/.test(k) ? "greataxe" : /axe/.test(k) ? "axe" : /falchion/.test(k) ? "falchion" : /greatsword/.test(k) ? "great" : /arming/.test(k) ? "arming" : /bastard|two-handed longsword/.test(k) ? "bastard" : /\bbow\b/.test(k) ? "bow" : "long"; };
// how many of each part there are to choose from (the art file has exactly these): blade, guard, pommel, colour; or head, collar, dress, colour
C.LEGEND_PARTS = { long: [6, 14, 14, 10], arming: [6, 14, 14, 10], bastard: [6, 14, 14, 10], great: [6, 14, 14, 10], falchion: [5, 14, 14, 10], axe: [6, 5, 5, 8], greataxe: [6, 5, 5, 8], hammer: [5, 1, 5, 8], star: [5, 1, 5, 8], spear: [6, 5, 6, 8], lance: [4, 3, 5, 8] };
// the ones drawn by hand: whose, and the shape it has to be
const HAND = [["saltwife", l => l.key === "widow", "long"], ["lastlight", l => l.key === "starcrest", "great"], ["widowmaker", l => l.key === "ox", "greataxe"], ["vigil", l => l.key === "needle", "bastard"], ["riverwind", l => l.key === "lance", "lance"], ["goldtongue", l => l.key === "gilded", "long"], ["palemercy", l => l.key === "pale", "bastard"], ["longvigil", l => l.key === "oldshield", "arming"], ["talon", l => l.key === "hawk", "arming"], ["hedgeborn", l => l.key === "tall", "long"],
  ["redspear", l => l.epithet === "the Red Spear" && /Goldenfield/.test(l.deed || "") || l.epithet === "the Red Lance" && /Harrowgate/.test(l.deed || ""), "spear lance"], ["longshadow", l => l.epithet === "the Long Shadow" && /beyond the Teeth/.test(l.deed || ""), "spear"], ["unbroken", l => !!l.lc, "arming"]];
C.LEGEND_HAND = HAND.map(h => h[0]).concat("starbearer");
const hash = t => { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }, mix = (h, n) => { h = Math.imul(h ^ (n + 1) * 0x9e3779b1, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; };
const kin = { long: "sword", arming: "sword", bastard: "sword", great: "sword", falchion: "sword", axe: "axe", greataxe: "axe" }, fam = k => kin[k] || k, read = d => { const [k, p] = String(d).split(":"); return p && p.includes(".") ? { k, p: p.split(".").map(Number) } : null; };
// how unlike two of them are: 0 the same, 11 nothing in common
B.designGap = (a, b) => { const x = read(a), y = read(b); if (!x || !y) return a === b ? 0 : 11; if (fam(x.k) !== fam(y.k)) return 11; return (x.k !== y.k || x.p[0] !== y.p[0] ? 3 : 0) + (x.p[1] !== y.p[1] ? 3 : 0) + (x.p[2] !== y.p[2] ? 2 : 0) + (x.p[3] !== y.p[3] ? 3 : 0); };
// what everybody else alive and known is carrying
const taken = (s, l, w) => { const T = new Set(), mine = p => p === l || p === w || p.uid != null && (p.uid === l.uid || w && p.uid === w.uid), add = p => { if (p && !mine(p) && p.arms && p.arms.ds) T.add(p.arms.ds); }; for (const o of s.legends || []) if (o.alive && o.at !== "hero") add(o); const K = s.court; if (K) (K.wall || []).concat(K.wallC || []).forEach(p => { if (p.poolId == null || p.poolId !== l.id) add(p); }); for (const c of s.companies || []) add(c.captain); return T; };
B.designFor = function (s, l, w) {
  const k = B.armsShape(l.arms.kind), T = taken(s, l, w), h = HAND.find(h => h[1](l) && h[2].split(" ").includes(k)); if (h && !T.has(h[0])) return h[0];
  if (l.epithet === "the Starbearer" && fam(k) === "sword" && ![...T].some(d => d.startsWith("starbearer"))) return "starbearer:" + k;
  const N = C.LEGEND_PARTS[k]; if (!N) return ""; const z = hash("design:" + B.nameKey(l) + (l.arms.name || "")); let best = "", far = -1;
  for (let i = 0; i < 80 && far < 11; i++) { const d = `${k}:${N.map((n, j) => mix(z, i * 7 + j) % n).join(".")}`, q = Math.min(11, ...[...T].map(t => B.designGap(d, t))); if (q > far) { far = q; best = d; } }
  return best;
};
const fits = a => { if (!a.ds) return false; const k = B.armsShape(a.kind), h = HAND.find(h => h[0] === a.ds); return h ? h[2].split(" ").includes(k) : a.ds.split(":")[1] === k || a.ds.startsWith(k + ":"); };
const _lk = B.legendKit; B.legendKit = function (s, l, w) {
  const r = _lk.apply(this, arguments); if (!l || l.at === "hero" || !l.arms) return r; const a = l.arms; let put = 0;
  if (a.q === "common") { let n = B.armsCalled({ name: B.nameKey(l) }); if (s.hero && B.bladeCalled(s, n)) n = B.armsNamed(n, x => B.bladeCalled(s, x)); l.arms = { ...a, name: a.name || n, q: "good" }; put = 1; }
  if (l.arms.sw == null && !l.arms.lk && !fits(l.arms)) { const d = B.designFor(s, l, w); if (d) { l.arms = { ...l.arms, ds: d }; put = 1; } }
  if (put && w) w.arms = { ...l.arms }; if (!l.coat) { const c = coat(s, l); if (c) l.coat = c; } return r;
};

/* ---------- whose arms are on the shield ---------- */
const last = l => l.halloran ? "Halloran" : l.banner && typeof l.banner === "string" ? l.banner : B.nameKey(l).split(" ").pop();
function coat(s, l) {   // only for somebody whose house has none written down: their family's, if one of them holds a keep, or their own
  const n = last(l), H = s.realm && s.realm.hold; if (!H || B.houseArms(n) || s.house && s.house.name === n) return null;
  const L = (C.MINOR_SURNAMES || []).includes(n) && Object.values(H).map(r => r.lord).find(o => o && o.house === n && o.banner && o.banner.field); return { ...(L ? L.banner : B.newArms(s, l, "legend:" + l.id)) };
}
B.legendArms = (s, l) => { if (!l) return null; const n = last(l); return B.houseArms(n) || (l.coat && l.coat.field ? l.coat : s.house && s.house.name === n && s.house.sigil) || null; };
// a Pillar's shield: a legend's own, anybody else's is yours
B.pillarArms = (s, w) => { const l = w && w.poolId != null && (s.legends || []).find(l => l.id === w.poolId); return l && B.legendArms(s, l) || s.house && s.house.sigil || null; };
})(typeof window !== "undefined" ? window : globalThis);
