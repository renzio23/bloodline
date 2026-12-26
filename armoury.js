/* v7.9.0 (Renzio, 27 Dec 2026: "my old sword stays mine"): the swords you own that aren't starfall.
   Your own steel used to be a number (hero.weapon) that vanished behind a starfall blade. It's still that number, so nothing about
   strength moves, but it's a sword now:
   - "own" is the steel you'd draw if you had nothing better: hero.weapon (how good), hero.swordName, hero.wk (what kind), hero.sk (how it looks,
     once it has passed to somebody). Behind a starfall blade it's in the armoury, which is also where an old save finds it.
   - s.arm.rack: other swords worth keeping, master-forged and better: { id, g, k, n?, sk, t }. They belong to the house, so an heir has them.
   - s.arm.out: swords you've given away, by the number written on the weapon (arms.sw). When nobody carries it any more it comes home, and says so.
   - hero.under: how good the steel was that you gave away. A starfall blade is as strong in your hand as it was before (the better of the two, never both).
   A sword is asked for by a ref: "own", "r:<id>" or "b:<starfall key>". Two swords at once are in twoswords.js. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, chron, say, clamp } = X; root.BLAR = 1;
const KEEP = 2, KIND = { sword1: "one-handed longsword", short: "arming sword", axe: "war axe", spear: "spear", great: "two-handed greatsword" }, SHORT = { sword1: "sword", short: "arming sword", axe: "axe", spear: "spear", great: "greatsword" };
const hash = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }, arm = s => s.arm || (s.arm = { n: 1, rack: [], out: [] }), rack = s => (s.arm && s.arm.rack) || [], out = s => (s.arm && s.arm.out) || [];
const kindOf = h => KIND[h.wk] ? h.wk : "sword1", skOf = h => h.sk != null ? h.sk : hash(h.name) % 97, first = p => B.bareName ? B.bareName(p.name).split(" ")[0] : p.name.split(" ")[0], he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him";

/* ---------- what you have ---------- */
B.ownSword = s => ({ ref: "own", g: s.hero.weapon || 0, k: kindOf(s.hero), n: (s.hero.weapon >= 3 && s.hero.swordName) || "", sk: skOf(s.hero), t: s.hero.got, ...(s.hero.lk && s.hero.weapon >= 2 ? { lk: s.hero.lk } : {}) });
B.swordAt = (s, ref) => { if (ref === "own") return B.ownSword(s); if (/^r:/.test(ref || "")) { const w = rack(s).find(w => "r:" + w.id === ref); return w ? { ...w, ref } : null; }
  const b = String(ref || "").slice(2), E = s.crown && s.crown.blades[b]; return /^b:/.test(ref || "") && E && E.at === "you" && C.BLADES[b] ? { ref, g: 4, k: B.bladeWk(b), n: B.bladeName(b), blade: b, star: 1 } : null; };
B.inHand = s => s.hero.blade ? "b:" + s.hero.blade : "own";
// "Hard Winter", or "Master-forged blade", "Master-forged axe"
B.swordText = w => w.n || (/^(axe|spear|great)$/.test(w.k) ? `${["Plain", "Good steel", "Master-forged", "A smith's best"][w.g]} ${SHORT[w.k]}` : B.swordGrade(w.g));
B.swordKind = w => w.star ? `starfall ${B.bladeKind(w.blade)}` : w.n ? `${B.swordGrade(w.g).toLowerCase()}, ${/^(sword1|short)$/.test(w.k) ? "one hand" : SHORT[w.k]}` : SHORT[w.k];
// your steel that's worth a line: what's in your hand if it isn't starfall, and everything master-forged and better
B.mySwords = s => (!s.hero.blade || s.hero.weapon >= KEEP ? [B.ownSword(s)] : []).concat(rack(s).map(w => ({ ...w, ref: "r:" + w.id })));
B.swordsNamed = s => B.mySwords(s).map(w => w.n).filter(Boolean).concat(s.hero.weapon >= 3 && s.hero.swordName ? [s.hero.swordName] : []);

/* ---------- in and out of your hand ---------- */
const put = (s, w) => { const A = arm(s), r = { id: A.n++, g: w.g, k: w.k, sk: w.sk != null ? w.sk : skOf(s.hero), ...(w.n ? { n: w.n } : {}), ...(w.t != null ? { t: w.t } : {}), ...(w.lk ? { lk: { ...w.lk } } : {}) }; A.rack.push(r); return r; };
const make = (s, w) => { const h = s.hero; h.weapon = w.g; if (w.k === "sword1") delete h.wk; else h.wk = w.k; h.sk = w.sk; if (w.n) h.swordName = w.n; else delete h.swordName; if (w.t != null) h.got = w.t; else delete h.got; if (w.lk) h.lk = { ...w.lk }; else delete h.lk; };
const stow = s => { const w = B.ownSword(s); if (w.g >= KEEP) put(s, w); };
const pull = (s, id) => { const A = arm(s), w = A.rack.find(w => w.id === id); A.rack = A.rack.filter(x => x !== w); return w; };
const best = s => rack(s).slice().sort((a, b) => b.g - a.g || (b.n ? 1 : 0) - (a.n ? 1 : 0) || a.id - b.id)[0];
B.carrySword = function (s, ref) {
  const w = B.swordAt(s, ref); if (!w) return ""; if (B.inHand(s) === ref) return "It's in your hand."; if (w.star) return B.wieldBlade(s, w.blade);
  if (ref !== "own") { stow(s); make(s, pull(s, w.id)); } s.hero.blade = null; return `You carry ${w.n || `your ${B.swordText(w).replace(/^A smith's best$/, "best sword").replace(/^./, c => c.toLowerCase())}`}.`;
};
// a sword comes to you: into your hand if you've nothing as good, into the armoury if you have
B.takeSword = (s, w) => { if (s.hero.weapon < KEEP) make(s, w); else put(s, w); };
// Bram's best is a new sword. The master-forged one you came with is still yours
B.smithBest = s => { stow(s); const h = s.hero; h.weapon = 3; h.sk = hash("best:" + h.name + s.turn) % 97; h.got = s.turn; delete h.swordName; delete h.lk; };
const _bh = B.buyHeroGear; B.buyHeroGear = function (s, slot) { const r = _bh.apply(this, arguments); if (r && slot === "weapon") s.hero.got = s.turn; return r; };
// lost or broken, with you holding it: the next best you own, or something a grade worse off the rack in the hall
B.steelGone = s => { const h = s.hero, was = B.ownSword(s), b = best(s), now = b && b.g >= was.g - 1 ? b : null; if (now) make(s, pull(s, now.id)); else { h.weapon = Math.max(0, was.g - 1); delete h.swordName; delete h.lk; h.got = s.turn; } return { was, now }; };
B.steelCalled = s => { const w = B.ownSword(s), more = rack(s).length || s.crown && B.bladesAt(s, "you").length; return w.n || (more && w.g >= 3 ? "your best sword" : more && w.g === 2 ? `your master-forged ${SHORT[w.k]}` : "your sword"); };

/* ---------- a name ---------- */
const _ns = B.nameSword; B.nameSword = function (s, name, ref) {
  if (!ref || ref === "own") return _ns.apply(this, arguments); const w = rack(s).find(w => "r:" + w.id === ref); if (!w) return ""; if (w.g < 3) return "Only a smith's best can carry a name.";
  const nm = String(name || "").replace(/\s+/g, " ").trim().slice(0, 28).trim(); if (!nm) return "Give it a name."; if (nm === w.n) return "That's already its name."; if (B.bladeCalled(s, nm)) return `There's a ${nm} already, and somebody would mind.`;
  const old = w.n; w.n = nm; chron(s, old ? `Renamed ${old} to ${nm}.` : `Named a sword: ${nm}.`); return old ? `${old} is ${nm} now.` : `It's ${nm} now.`;
};

/* ---------- giving one away ---------- */
C.SWORD_GIFT = { 2: 10, 3: 18 };
const grown = s => (B.kids ? B.kids(s) : []).filter(k => k.alive && B.kidAge(s, k) >= C.ADULT && !k.out && !k.ward && !k.held && !k.taken && !k.exiled);
B.swordTakers = function (s, ref) {
  const w = B.swordAt(s, ref); if (!w || w.star || w.g < KEEP) return []; const H = B.household(s).filter(H => /^(wall|cap|lt):/.test(H.ref) && !B.absent(H.p)), posts = new Set(B.household(s).flatMap(H => [H.p.kin, H.p.sibId]).filter(x => x != null)), L = H.map(H => ({ ref: H.ref, p: H.p, post: H.post, key: H.key }));
  for (const k of grown(s)) if (!posts.has(k.id)) L.push({ ref: "kid:" + k.id, p: k, post: k.sex === "f" ? "your daughter" : "your son", key: "love" });
  return L.map(o => { const p = o.p, a = o.key === "love" ? p.arms : B.armsOf(p), n = a && a.name, tied = p.legend || p.poolId != null, q = !a || a.q === "common" || a.q === "good" ? 1 : a.q === "starfall" ? 9 : a.g || 2;
    return { ...o, now: !a ? "" : a.q === "common" ? String(a.kind).replace(/^[A-Z]/, c => c.toLowerCase()) : B.armsText(a), up: C.SWORD_GIFT[w.g], why: p.blade || q === 9 ? `Carries ${n}.` : tied ? `Won't lay down ${n || "their own"}.` : q >= w.g ? `Carries ${n}, as good.` : B.isHalloran(p) && /^(axe|spear)$/.test(w.k) ? "A Halloran fights with a sword." : "" }; });
};
B.canGiveSword = (s, ref) => { const w = B.swordAt(s, ref); if (!w || w.star) return "That isn't yours to give."; if (w.g < KEEP) return "Only a master-forged sword or better is a gift."; if (w.t != null && s.turn - w.t < 4) return "You've had it less than a year. Carry it first."; return ""; };
B.giveSword = function (s, ref, to) {
  const no = B.canGiveSword(s, ref); if (no) return no; const T = B.swordTakers(s, ref).find(o => o.ref === to); if (!T) return "They're not here."; if (T.why) return T.why;
  const w = B.swordAt(s, ref), p = T.p, h = s.hero, A = arm(s), carried = B.inHand(s) === ref; let nm = w.n, own = "";
  if (!nm) { nm = B.armsNamed("Heartkeeper", x => B.bladeCalled(s, x) || hash(x + p.name) % 7 !== 0); own = ` ${X.cap(he(p))} calls it ${nm}.`; }
  if (ref === "own") { h.under = Math.max(h.under || 0, w.g); const b = best(s); if (b) make(s, pull(s, b.id)); else make(s, { g: 0, k: "sword1", sk: 2 }); if (carried && !b && s.crown && B.bladesAt(s, "you").some(x => !(C.BLADES[x] || {}).dagger)) h.blade = B.bladesAt(s, "you").find(x => !(C.BLADES[x] || {}).dagger); } else pull(s, w.id);
  const id = A.n++, arms = { name: nm, kind: KIND[w.k], q: "master", sw: id, sk: w.sk, ...(w.g >= 3 ? { g: 3 } : {}), ...(w.lk ? { lk: { ...w.lk } } : {}) }; const E = B.everyone ? B.everyone(s) : [], me = E.filter(x => x.p === p); p.arms = arms; for (const y of E) if (y.p !== p && me.some(x => B.sameOne(x, y))) y.p.arms = { ...arms };
  A.out.push({ id, g: w.g, k: w.k, n: nm, sk: w.sk, ...(w.lk ? { lk: { ...w.lk } } : {}), to: p.name, at: s.turn, sv: 1 }); const was = p[T.key] == null ? 60 : p[T.key]; p[T.key] = clamp(was + T.up, 0, 100); if (T.key !== "love") p.giftT = s.turn;
  chron(s, `Gave ${nm} to ${p.name}. ${B.heroName(s)} had carried it.`); if (B.bookDeed && /^wall:/.test(to)) B.bookDeed(s, p, `Given ${nm}, ${B.heroName(s)}'s own sword.`);
  return `${w.g >= 3 ? `${p.name} doesn't take it at first. "This is yours," ${he(p)} says. Not any more.` : `${p.name} draws it halfway, looks along it, and stops talking.`}${own} ${T.key === "love" ? "Love" : "Bond"} ${Math.round(was)} → ${Math.round(p[T.key])}.${carried && !h.blade && h.weapon < KEEP ? " You've a plain sword now." : ""}`;
};
B.armsBest = a => !!a && a.g === 3;
const _tag = B.armsTag; B.armsTag = a => B.armsBest(a) ? "A smith's best" : _tag(a);
// whoever had it is dead or gone: it comes home that season, and you're told. Somebody who left your service with it keeps it
B.swordsHome = function (s) {
  if (!out(s).length || !B.everyone) return; const E = B.everyone(s), mine = new Set(B.household(s).map(H => H.p).concat(B.kids ? B.kids(s) : [], (s.dyn && s.dyn.sibs) || [], Object.values((s.realm && s.realm.hold) || {}).filter(r => r.liege === "you").map(r => r.lord))), rest = [];
  for (const o of out(s)) { const L = E.filter(x => x.p.arms && x.p.arms.sw === o.id); if (L.length) { const x = L[0]; o.n = x.p.arms.name; o.to = x.p.name; o.sv = L.some(x => mine.has(x.p)) ? 1 : 0; rest.push(o); continue; }
    if (o.sv) { B.takeSword(s, o); const t = `${o.n} came home to your armoury. ${o.to} doesn't need it now.`; say(s, t); chron(s, t); } else { const t = `Nobody knows where ${o.n} went after ${o.to}.`; say(s, t); chron(s, t); } }
  s.arm.out = rest;
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead) B.swordsHome(s); return r; };
// your heir has what you had, and keeps the one you gave them (dynasty.js asks)
B.swordsPass = function (s, k, lines) { const a = k.arms, o = a && out(s).find(o => o.id === a.sw); if (!o) return; s.arm.out = out(s).filter(x => x !== o); const w = { ...o, n: a.name }; if (w.g >= s.hero.weapon) { stow(s); make(s, w); } else put(s, w); delete k.arms; if (s.hero.arms && s.hero.arms.sw === o.id) delete s.hero.arms; lines.push(`${a.name} was ${k.name}'s already.`); };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
