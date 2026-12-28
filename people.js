/* v7.0.0 (Renzio, 23 Dec 2026): people stay who they are.
   A name isn't a person. A knight is dubbed "Ser", a legend's name grows "the Red Spear", a captain becomes a Pillar or a lord; and until now
   the weapon, the build, the height and the past were read off the name each time, so the same man had a sword in one chair and a hammer in the
   next. What belongs to somebody is settled once, here, and goes with them through every door: B.rename when the name changes, B.carry when the
   job does, B.anew when it's truly somebody else. No dice are thrown, so nothing in an old save moves by itself.
   (24 Dec 2026, the recheck) And everybody has one number of their own, p.uid. B.carry hands it on with the job, so your Right Hand and your lord at
   Brightwater, a legend and a Pillar, a Pillar you released and the rival at the gate are known to be one person, and never by the look of a name. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), { C } = B._, X = B._, { cap, chron, say } = X;
root.BLPEOPLE = 1;

/* ================= what's yours is yours ================= */
B.nameKey = p => p.nk || p.name;   // the name they had when their weapon and build were settled
/* Everybody alive you could meet, wherever they are: k what they are to you, r whose name comes first when two share one (the lowest keeps it), id what
   makes them the same person in two places, a stranger is somebody nobody's been introduced to yet
   (25 Dec 2026, the director's recheck) Every number belongs to a counter, and every counter has a letter of its own: your matches (m) are counted in one
   book, your children (k), their husbands and wives (i, by whose they are) and your wards (d) in another. Your spouse needs none: there's one of them.
   All of these used to be "p", so your wife and your son's could both be p:8, and one of them was given the other's birthday */
const low = x => String(x || "").toLowerCase().split(" ").pop();
B.everyone = function (s) {
  const L = [], K = s.court || {}, R = s.realm, I = s.intr || {}, D = s.dyn || {}, add = (k, r, p, id = [], o = {}) => { if (p && typeof p === "object" && p.name && !p.companion && !p.dead) L.push({ k, r, p, id: [].concat(id, "u:" + p.uid).filter(x => !/(null|undefined)$/.test(x)), h: low(o.h || p.house || B.bareName(p.name)), age: p.age != null ? p.age : p.born != null && p.born <= s.year ? B.ageNow(s, p.born) : null, ...o }); };
  const wk = w => ["w:" + w.id, "c:" + (w.capId != null ? w.capId : w.ownId), "l:" + w.poolId, "q:" + w.sqId, "k:" + w.sibId], ck = c => ["c:" + c.id, "q:" + c.sqId, "k:" + c.sibId];
  add("you", 0, s.hero); if (I.spouse) add("spouse", 1, I.spouse); const sur = s.house && s.house.name || "";
  for (const k of (D.kids || []).concat(D.sibs || [])) if (k.alive) { L.push({ k: "child", r: 1, p: k, id: ["k:" + k.id].concat(k.uid != null ? "u:" + k.uid : []), h: low(sur), age: null, full: / /.test(k.name) ? k.name : `${k.name} ${sur}`.trim() }); add("in-law", 6, k.spouse && typeof k.spouse === "object" ? k.spouse : null, "i:" + k.id); add("in-law", 6, k.betrothed, "b:" + k.id); }
  for (const w of D.wards || []) add("ward", 5, w, "d:" + w.id);
  if (R) { for (const h in R.hold) { const r = R.hold[h]; add("lord", 2, r.lord, r.lord && (r.lord.head || r.lord.kneeled) && B.houseHeadP && B.bareName((B.houseHeadP(s, r.lord.head || r.lord.kneeled) || {}).name) === B.bareName(r.lord.name) ? "h:" + (r.lord.head || r.lord.kneeled) : []); for (const f of (r.lord && r.lord.folk) || []) add("family", 6, f, [], { h: r.lord.house, stranger: 1 }); add("knight in a keep", 6, r.cast, [], { at: h, stranger: 1 }); if (r.town && r.town.name) add("townsman", 6, r.town, [], { stranger: 1 }); }
    for (const h in R.houses) { const W = R.houses[h]; for (const f of W.fam || []) add(f.role === "head" ? "head of a house" : "family", f.role === "head" ? 2 : 6, f, f.role === "head" ? "h:" + h : [], { h, house: h, stranger: f.role === "head" ? 0 : 1 }); if (B.houseHoldings(s, h).length) for (const k in W.staff || {}) add("knight of a great house", 7, W.staff[k], [], { house: h, stranger: 1 }); }
    for (const v of R.standouts || []) add("officer", 5, v, ck(v)); }
  for (const c of s.companies || []) { const mine = !B.ownCo || B.ownCo(c); add("captain", mine ? 3 : 6, c.captain, ck(c.captain || {}), { co: c.name }); for (const l of c.lts || []) add("lieutenant", mine ? 3 : 6, l, ck(l), { co: c.name }); for (const k of c.cands || []) add("would-be captain", 8, k, ck(k), { stranger: 1 }); }
  for (const w of K.wall || []) add("Pillar", 3, w, wk(w)); for (const w of K.wallC || []) { const y = B.waits && B.waits(w); add("would-be Pillar", y ? 5 : 8, w, wk(w), { stranger: y ? 0 : 1 }); }
  for (const k in K.seats || {}) add("councillor", 3, K.seats[k], ["s:" + (K.seats[k] || {}).id, "q:" + (K.seats[k] || {}).sqId, "k:" + (K.seats[k] || {}).sibId, "k:" + (K.seats[k] || {}).kin].concat((D.kids || []).concat(D.sibs || []).filter(x => x.seated === k && x.alive).map(x => "k:" + x.id))); for (const k in K.cands || {}) for (const w of K.cands[k] || []) { const y = B.waits && B.waits(w); add("would-be councillor", y ? 5 : 8, w, ["s:" + w.id, "k:" + w.sibId, "c:" + (w.capId != null ? w.capId : w.ownId)], { stranger: y ? 0 : 1 }); }
  for (const p of K.prisoners || []) add("prisoner", 4, p, "x:" + p.id); if (K.watch) add("watch commander", 3, K.watch.cmd);
  for (const a of I.agents || []) add("agent", 3, a, "a:" + a.id); for (const a of I.recruits || []) add("would-be agent", 8, a, "a:" + a.id, { stranger: 1 }); for (const m of I.matches || []) add("match", 8, m, "m:" + m.id, { stranger: 1 });
  for (const l of s.legends || []) if (l.alive && l.at !== "hero") add("legend", 4, l, ["l:" + l.id, "w:" + l.wallId]); for (const q of s.squires || []) if (!q.done && !q.dead) add("squire", 5, q, ["q:" + q.id]);
  for (const v of (s.dep && s.dep.rivals) || []) if (!v.done && !v.dead) add("rival", 5, v, ["v:" + v.id, "k:" + v.sibId]); if (s.knightPool) for (const k of s.knightPool.list || []) add("would-be knight", 8, k, [], { stranger: 1 }); if (s.capPool && s.capPool.t === s.turn) for (const k of s.capPool.list || []) add("would-be captain", 8, k, ck(k), { stranger: 1 });
  for (const x of B.swordLeads ? B.swordLeads(s) : []) add("leading their men", 5, x.p, [], { house: x.h });   // v7.11.0 (allies.js)
  if (s.smiths) { add("smith", 4, s.smiths.master); add("smith", 4, s.smiths.halloran); } if (s.kc) { for (const w of s.kc.wall || []) add("King's guard", 7, w, [], { stranger: 1 }); if (s.title < 6) for (const k in s.kc.council || {}) add("King's councillor", 7, s.kc.council[k], [], { stranger: 1 }); }
  for (const r of B.listsRiders ? B.listsRiders(s) : []) add("rider in the lists", 6, r);
  for (const q of s.squires || []) if (q.done && /^house:/.test(q.from || "")) for (const x of L) if (!x.stranger && x.r <= 6 || x.k === "family") if (B.bareName(x.p.name) === B.bareName(q.name) && (x.k !== "family" || q.from === "house:" + x.house)) x.qf = q.id;
  return L;
};
// one person in two places? The same record, or the same number. Never the same name, house or age: that was a guess, and it guessed wrong
// (a squire of a great house who became your captain is still their son: the squire's own record says so)
B.sameOne = (a, b) => a.p === b.p || a.id.some(i => b.id.includes(i)) || a.qf != null && a.qf === b.qf && (a.k === "family") !== (b.k === "family");
let UID = 0; B.uid = p => p.uid != null ? p.uid : (p.uid = ++UID);
// two records turn out to be one person's: one number for both, and for everybody who had the other
B.link = function (s, a, b) {
  if (!a || !b || a === b) return b; const u = B.uid(a), was = b.uid; b.uid = u; if (was == null || was === u) return b; const K = s.court || {};
  for (const p of B.everyone(s).map(x => x.p).concat(s.legends || [], s.squires || [], (s.dep && s.dep.rivals) || [], (K.book || []).map(p => p.snap && p.snap.kit), Object.values(K.seats || {}).map(c => c && c.capWas))) if (p && p.uid === was) p.uid = u; return b;
};
// where in your service, your lands or your cells somebody is now
const PLACE = new Set(["captain", "lieutenant", "officer", "Pillar", "would-be Pillar", "councillor", "would-be councillor", "prisoner", "spouse", "child", "agent", "squire", "watch commander"]);
B.placesOf = (s, uid) => uid == null ? [] : B.everyone(s).filter(x => x.p.uid === uid && (PLACE.has(x.k) || x.k === "lord" && Object.values(s.realm.hold).some(r => r.lord === x.p && r.liege === "you")));
/* Two of your Pillars can't both be Ser Berold Quill, so somebody new never gets a name that's taken: by anybody alive, by anybody who was yours or was ever
   in the Book, by the dead legends the realm still talks about, or by the Chronicle. The next first name along; no dice */
const known = s => { const S = new Set(), K = s.court || {}, add = n => { if (n) S.add(B.bareName(n)); }; for (const x of B.everyone(s)) add(x.full || x.p.name); for (const L of [K.book, s.legends, s.squires, s.dep && s.dep.rivals, K.prisoners]) for (const p of L || []) add(p && p.name); for (const L of [K.roll, s.met, Object.keys(s.crew || {})]) for (const n of L || []) add(n); for (const p of coming(s)) add(p.name); for (const x of (s.roll && s.roll.hirers) || []) add(x.name); return S; };   // whoever hired you once may be back (service.js)
// named already, and not here yet: whoever's on the road to ask about a sword, and the one you've paid to take a keep
const coming = s => Object.values((s.steel && s.steel.p) || {}).map(p => p && p.ask).concat((s.debts && s.debts.claims) || [], s.sqOffer || []).filter(p => p && p.name);   // (v9.1.0: and the child you've been asked to take as a squire)
const written = (s, n) => / /.test(n) && (s.chronicle || []).some(c => c && String(c.t || c).includes(n));
B.unlike = (s, name, sex, not) => { const S = known(s); if (not) for (const n of not) S.delete(n); const b = B.bareName(name), free = n => !S.has(n) && (not && not.includes(n) || !written(s, n)); if (free(b)) return name; const f = b.split(" ")[0], rest = b.slice(f.length), N = C.NAMES[sex === "f" ? "f" : "m"], i = Math.max(0, N.indexOf(f)); let ok = null; for (let n = 1; n < N.length; n++) { const x = N[(i + n) % N.length]; if (free(x + rest)) return name.replace(f, x); if (!ok && !S.has(x + rest)) ok = name.replace(f, x); } return ok || name; };
// the same rule for a whole family at once, with who's known looked up a single time (v7.6.0: chairs.js, when an old save opens)
B.unlikeAll = s => { const S = known(s), T = (s.chronicle || []).map(c => String(c && (c.t || c))).join("\n"), free = n => !S.has(n) && !T.includes(n); return (first, rest, sex) => { const N = C.NAMES[sex], i = Math.max(0, N.indexOf(first)); let n = 0; while (n < N.length - 1 && !free(`${N[(i + n) % N.length]} ${rest}`)) n++; const x = `${N[(i + n) % N.length]} ${rest}`; S.add(x); return x; }; };
// a champion, a bandit or a new captain, too
const _fn = B.freshName; B.freshName = (s, sex) => { const n = _fn(s, sex), b = B.bareName(n); return SEEN && !SEEN.has(b) && !written(s, b) ? n : B.unlike(s, n, sex); };
let SEEN = null, KEPT = {}; const _fb = B.freshBandit; B.freshBandit = s => { const n0 = (s.chronicle || []).length; if (KEPT.s !== s || KEPT.t !== s.turn || KEPT.n !== n0) KEPT = { s, t: s.turn, n: n0, S: known(s) };   // (a dozen a season: who's known is looked up once)
  SEEN = KEPT.S; try { const n = _fb(s), b = B.bareName(n); return SEEN.has(b) || written(s, b) ? B.freshName(s, "m") : n; } finally { SEEN = null; } };
B.asTheyAre = p => { if (!p || !p.name) return p; if (B.armsOwn) B.armsOwn(p); if (B.buildOf) { B.buildOf(p); B.heightOf(p); } return p; };
B.rename = (p, name) => { if (!p || p.name === name) return p; B.asTheyAre(p); p.nk = B.nameKey(p); p.name = name; return p; };
const OWN = ["uid", "nk", "coat", "arms", "armour", "build", "cm", "before", "knighted", "sqId", "sibId", "f", "giftT", "ranks", "wounds"];
// from one job to the next: whatever the new place didn't set for itself comes along
B.carry = (from, to) => { if (!from || !to || from === to) return to; B.asTheyAre(from); if (from.uid == null) from.uid = to.uid; B.uid(from); to.nk = B.nameKey(from); for (const k of OWN) if (k !== "nk" && from[k] != null) to[k] = k === "arms" ? { ...from[k] } : from[k]; if (to.sex == null) to.sex = from.sex; return to; };
// years: some of your people carry an age, everybody else a year of birth. From one to the other nobody gains or loses a year
// (7.0.1: everybody's is then, on every page: B.ageNow and B.bornIn, in engine.js)
// somebody goes out of your sight, to your cells or down the road: everything it takes to know them again goes along
B.goes = (s, from, to, age) => { if (!from) return to; B.carry(from, to); const a = age != null ? age : from.age; if (a != null) to.born = B.bornIn(s, a); else if (from.born != null && from.born <= s.year) to.born = from.born; const was = from.was && typeof from.was === "object" ? from.was : {}; for (const k of PAST) { const v = was[k] != null ? was[k] : from[k]; if (v != null && to[k] == null) to[k] = Array.isArray(v) ? v.slice() : v; } return to; };
const PAST = ["sword", "skill", "con", "flaw", "battles", "traits", "seat"];
// a lord has a lord's traits and a lord's worries. What they were before is kept for the day they aren't one
B.landed = (p, L) => { const w = {}; for (const k of PAST) if (p[k] != null) w[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; for (const k in p.was || {}) if (w[k] == null) w[k] = p.was[k]; if (Object.keys(w).length) L.was = w; return L; };
// a successor built on the old one's chair: the chair passes on, the body doesn't
B.anew = o => { const n = { ...o }; for (const k of OWN) delete n[k]; delete n.blade; delete n.born; delete n.die; return n; };

/* ================= legends: one weapon, that fits the name, the deed and how they fight ================= */
const SPEAR = /spear|lance/i, SWORD = /sword|falchion/i, HAL = l => !!l.halloran || /\bHalloran\b/.test(l.name || "");
B.armsFit = (l, kind) => { const e = String(l.epithet || ""); return HAL(l) ? SWORD.test(kind) : /\blance\b/i.test(e) ? /lance/i.test(kind) : /spear/i.test(e) || /with a spear/.test(l.deed || "") ? /spear/i.test(kind) : /blade|sword/i.test(e) ? SWORD.test(kind) : l.spear ? SPEAR.test(kind) : true; };
const ghost = l => ({ name: B.nameKey(l), sex: l.sex, sword: l.sword, legend: l.key || l.id, ...(HAL(l) ? { banner: "Halloran" } : {}) }), pickOf = (l, L) => L[[...B.nameKey(l)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % L.length];
function forged(l) {
  const a = { ...B.armsOwn(ghost(l)) }, e = String(l.epithet || ""); if (C.LEGEND_ARMS[l.key]) return a;
  if (!B.armsFit(l, a.kind)) a.kind = /\blance\b/i.test(e) ? "lance and arming sword" : HAL(l) || /blade|sword/i.test(e) ? pickOf(l, C.SWORDS) : "spear and shield";
  else if (/broken arm/.test(l.deed || "") && /two-handed|greatsword|warhammer/.test(a.kind)) a.kind = pickOf(l, ["one-handed longsword", "falchion", "morningstar"].filter(k => B.armsFit(l, k)));
  return a;
}
// a gift from your purse: a name nobody's own smith would have given it
B.armsGiven = (w, l) => { const a = w && w.arms; if (!a || a.q !== "master" || !a.name) return false; const N = [B.nameKey(w), w.name, l && l.name, l && `${l.name}, ${l.epithet}`].filter(Boolean); return !N.some(name => { const n = B.armsOwn({ name, sword: 5, ...(l && l.key ? { legend: l.key } : {}) }); return n.name === a.name; }); };
// the realm's page and your Pillar's page are about one person. w: the Pillar, if they're yours
B.legendKit = function (s, l, w) {
  if (!l || l.at === "hero") return l;
  if (w && w.arms && (B.armsGiven(w, l) || B.armsFit(l, w.arms.kind))) l.arms = { ...w.arms }; else if (!l.arms || !B.armsFit(l, l.arms.kind)) l.arms = forged(l);
  l.spear = SPEAR.test(l.arms.kind) ? 1 : 0; const g = w && w.build && !l.key ? w : ghost(l); B.buildOf(g); B.heightOf(g); if (!l.build) { l.build = g.build; l.cm = g.cm; }
  if (w) { if (l.uid == null) l.uid = w.uid; B.link(s, l, w); w.nk = B.nameKey(l); w.arms = { ...l.arms }; w.build = l.build; w.cm = l.cm; if (B.armourOf && B.armourOf(w) > (l.armour || 0)) l.armour = B.armourOf(w); else if (l.armour) w.armour = l.armour; bearer(s, l, w); } return l;
};
// what they carry, as any page should show it
B.legendLook = (s, l) => ({ ...ghost(l), nk: B.nameKey(l), arms: l.arms, build: l.build, cm: l.cm, ...(l.armour ? { armour: l.armour } : {}), ...(() => { const w = l.at === "you" && s.court && s.court.wall.concat(s.court.wallC || []).find(w => w.poolId === l.id || w.id === l.wallId); if (w && (w.blade || s.court.wall.includes(w))) return w.blade ? { blade: w.blade } : {}; return l.epithet === "the Starbearer" && s.crown && (s.crown.blades.embertide || {}).at === "starcrest" ? { blade: "embertide" } : {}; })() });
// the Starbearer brings Embertide, and it's Starcrest's: when they're gone from your side, so is it
function bearer(s, l, w) { const E = s.crown && s.crown.blades && s.crown.blades.embertide; if (l.epithet !== "the Starbearer" || !E || E.at !== "starcrest" || w.blade || ((s.court || {}).wallC || []).includes(w)) return; E.at = "pil:" + w.id; E.own = "starcrest"; w.blade = "embertide"; }
const KEEPS = b => `${B.bladeName(b)} is Starcrest's. It came with its Starbearer, and it goes when they go.`;
const _tb = B.takeBlade; B.takeBlade = function (s, b) { const E = s.crown && s.crown.blades[b]; return E && E.own && /^pil:/.test(E.at) ? KEEPS(b) : _tb.apply(this, arguments); };
B.bladeKept = (s, b) => { const E = s.crown && s.crown.blades[b]; return E && E.own && /^pil:/.test(E.at) ? KEEPS(b) : ""; };
// whoever carried it is gone: it goes where it belongs, that day and not next season
B.bladesHome = function (s) {
  if (!s.crown || !s.crown.blades) return; for (const b in s.crown.blades) { const E = s.crown.blades[b], at = String(E.at || ""); if (!/^(pil|cap):/.test(at)) { delete E.own; delete E.who; continue; }
    const id = at.slice(4), w = at[0] === "p" ? s.court && (s.court.wall || []).find(w => String(w.id) === id) : [...own(s).values()].map(o => o.p).find(p => String(p.id) === id); if (w && (w.blade === b || !w.blade)) { w.blade = b; E.who = bare(w.name); continue; }
    // a new job, not a grave: a captain who swore to the Pillars wears it there, and anybody else hands it in
    const P = E.who && s.court && (s.court.wall || []).find(w => bare(w.name) === E.who && !w.blade); if (P) { E.at = `pil:${P.id}`; P.blade = b; continue; }
    const now = E.who && !E.own && (B.household(s).find(H => bare(H.p.name) === E.who) || Object.values((s.realm && s.realm.hold) || {}).map(r => ({ p: r.lord })).find(H => H.p && bare(H.p.name) === E.who)); delete E.who; if (now) { E.at = "you"; delete now.p.blade; const t = `${now.p.name} handed ${B.bladeName(b)} back to your armoury.`; say(s, t); chron(s, t); continue; }
    if (E.own) { E.at = E.own; delete E.own; say(s, `${B.bladeName(b)} went home to Starcrest.`); chron(s, `${B.bladeName(b)} went home to Starcrest.`, true); } else { E.at = "you"; say(s, `${B.bladeName(b)} came home to your armoury.`); chron(s, `${B.bladeName(b)} came home to your armoury: whoever carried it is gone.`); } }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); B.onePerson(s); B.cells(s); if (B.teachHeads) B.teachHeads(s); return r; };
for (const fn of ["fallChoose", "judge"]) { const f = B[fn]; if (f) B[fn] = function (s) { const r = f.apply(this, arguments); if (s.realm && B.teachHeads) B.teachHeads(s); return r; }; }
for (const fn of ["onBattleEnd", "captainsAfterBattle", "realmSeason", "choose", "giveBlade", "givePillarBlade", "swear", "appoint", "grantLand"]) { const f = B[fn]; if (f) B[fn] = function (s) { const r = f.apply(this, arguments); B.bladesHome(s); return r; }; }

/* v7.0.0 (Renzio, 24 Dec 2026: the Red Spear in his own save): a legend who gave you their hand and is waiting for a seat isn't gone, whatever the
   legends' page was told. They're alive, they're yours, they carry what they always carried, and the Chronicle has the day they said so */
function waiter(s, l) {
  const K = s.court, w = K && (K.wallC || []).find(w => w.poolId === l.id || w.legend === "p" + l.id || l.key && w.legend === l.key); if (!w) return null;
  if (l.at !== "you" || !l.alive) { l.at = "you"; l.alive = 1; l.wallId = w.id; const own = /^(your own|once of)/.test(w.src || ""); if (!own) w.vow = 1;
    if (!(s.chronicle || []).some(c => c && c.n >= w.since && String(c.t).includes(l.name) && /(waits? for a seat|swore to your|swore to the)/.test(c.t))) { const t = `${l.name}, ${l.epithet}, gave you ${l.sex === "f" ? "her" : "his"} word, and waits for a seat among your Pillars.`, L = s.chronicle; let i = -1; for (let n = L.length - 1; n >= 0; n--) if (L[n] && L[n].n === w.since) { i = n; if (String(L[n].t).includes(l.name)) break; }
      const beat = L.findIndex(c => c && c.n === w.since && String(c.t).includes(l.name)); if (beat >= 0) i = beat; if (i >= 0) L.splice(i + 1, 0, { ...L[i], t, big: 1 }); else chron(s, t, true); } }
  w.poolId = l.id; return w;
}
/* what the save itself proves, and nothing it doesn't: a number that's written on both records; a chair whose holder was given that keep; the page in the
   Book that ends "Given lands at Brightwater"; a head of a house who holds a keep as its head; a bride, a squire or a prisoner with the house, the name and
   the year of birth of somebody in that house's own family record */
const pageGone = pg => pg && pg.end && !pg.end.died;
B.proven = function (s) {
  const K = s.court, R = s.realm, D = s.dyn || {}, bn = p => B.bareName(p && p.name), kids = (D.kids || []).concat(D.sibs || []), W = K ? (K.wall || []).concat(K.wallC || []) : [], S = K ? Object.values(K.seats || {}).filter(c => c && !c.companion) : [], ld = id => { const r = R && R.hold[id]; return r && r.lord; };
  for (const w of W.concat(S, K ? Object.values(K.cands || {}).flat() : [])) { const k = w && w.sibId != null && kids.find(k => k.id === w.sibId); if (k) B.link(s, k, w); const q = w && w.sqId != null && (s.squires || []).find(q => q.id === w.sqId); if (q) B.link(s, q, w); }
  { const L = B.everyone(s).filter(x => x.qf != null); for (const f of L) if (f.k === "family") for (const x of L) if (x.qf === f.qf && x.k !== "family") B.link(s, f.p, x.p); }   // a child of that house, fostered with you, and what became of them
  for (const o of own(s).values()) { const q = o.p.sqId != null && (s.squires || []).find(q => q.id === o.p.sqId); if (q) B.link(s, q, o.p); }
  for (const k in (K && K.seats) || {}) { const c = K.seats[k], x = c && kids.find(x => x.alive && x.seated === k); if (x) B.link(s, x, c); }
  for (const c of S) { const L = c.landed && ld(c.landed); if (L && L.granted && bn(L) === bn(c)) B.link(s, c, L); } for (const k of kids) { const L = k.landed && ld(k.landed); if (L && L.kin && bn(L).split(" ")[0] === String(k.name).split(" ")[0]) B.link(s, k, L); }
  if (K && K.book) { const lords = {}; for (const h in (R || {}).hold || {}) { const r = R.hold[h]; if (r.lord && r.lord.granted) lords[C.HOLDINGS[h].name] = r.lord; }
    for (const pg of K.book) { const kit = pg.snap && pg.snap.kit; if (!pg.end) { const w = kit && K.wall.find(w => w.id === pg.id); if (w) B.link(s, w, kit); continue; } if (!pageGone(pg)) continue; const me = kit || pg; const m = /^Given lands at (.+)\.$/.exec(pg.end.t || ""), L = m && lords[m[1]]; if (L && bn(L) === bn(pg)) B.link(s, me, L);
      const l = (s.legends || []).find(l => l.at !== "hero" && (l.wallId != null && l.wallId === pg.id || bn(l) === bn(pg) && l.epithet && `${pg.name} ${pg.src}`.includes(l.epithet))); if (l) B.link(s, me, l);
      const v = ((s.dep && s.dep.rivals) || []).find(v => v.from === "wall" && v.uid == null && bn(v) === bn(pg)); if (v && K.book.filter(p => bn(p) === bn(pg)).length === 1) { if (kit && v.born == null) B.goes(s, { ...pg.snap, ...kit, kit: undefined }, v); B.link(s, me, v); } } }
  for (const h in (R && R.houses) || {}) { const F = (R.houses[h].fam || []).filter(f => !f.dead); if (!F.length) continue; const same = (p, by) => p && by != null && F.find(f => bn(f) === bn(p) && f.born === by), hd = F.find(f => f.role === "head");
    if (hd) for (const id in R.hold) { const L = R.hold[id].lord; if (L && (L.head === h || L.kneeled === h) && bn(L) === bn(hd)) B.link(s, hd, L); }
    const sp = s.intr && s.intr.spouse; for (const p of [sp].concat(kids.map(k => k.spouse))) if (p && typeof p === "object" && p.house === h) { const f = p.age != null && (same(p, B.bornIn(s, p.age)) || same(p, s.year - p.age) || same(p, s.year - p.age - 1) || same(p, s.year - p.age + 1)); if (f) B.link(s, f, p); }
    for (const q of s.squires || []) if (q.from === "house:" + h) { const f = same(q, q.born); if (f) B.link(s, f, q); } for (const p of (K && K.prisoners) || []) if (p.house === h && p.headBorn != null) { const f = same(p, p.headBorn); if (f) B.link(s, f, p); } }
};
/* One seat, one Pillar (the recheck: a veteran who'd put himself forward was sent to lead a company, and in Spring he was on the list twice). Two entries
   with one number are one person: whoever's sworn stays, and whatever the other one had is theirs */
const keysOf = w => [["w", w.id], ["u", w.uid], ["c", w.capId], ["c", w.ownId], ["q", w.sqId], ["k", w.sibId], ["l", w.poolId]].filter(x => x[1] != null).map(x => x.join(":"));
const twins = (a, b) => { const A = keysOf(a); return keysOf(b).some(k => A.includes(k)); };
B.onePlace = function (s) {
  const K = s.court; if (!K || !K.wall || !K.wallC) return; const L = K.wall.concat(K.wallC), kept = [];
  for (const w of L) { const a = kept.find(a => twins(a, w)); if (!a) { kept.push(w); continue; } const sworn = K.wall.includes(w);
    for (const k in w) if (a[k] == null && !["capId", "ownId", "ownKind", "ownCo", "vow", "keeper", "post"].includes(k) && !(k === "blade")) a[k] = w[k]; if (w.giftT != null && !(a.giftT >= w.giftT)) { a.giftT = w.giftT; a.arms = w.arms; } if (sworn) { a.battles = Math.max(a.battles || 0, w.battles || 0); a.bond = Math.max(a.bond || 0, w.bond || 0); a.since = Math.min(a.since, w.since); }
    if (!K.wall.includes(a) && w.capId != null && a.capId == null) { a.capId = w.capId; delete a.ownId; delete a.ownKind; }
    const E = w.blade && s.crown && s.crown.blades[w.blade]; if (E && sworn) { if (!a.blade) { a.blade = w.blade; E.at = "pil:" + a.id; } else E.at = "you"; }
    for (const l of s.legends || []) if (l.wallId === w.id) l.wallId = a.id; for (const q of s.squires || []) if (q.knight === w.id) q.knight = a.id; K.wall = K.wall.filter(x => x !== w); K.wallC = K.wallC.filter(x => x !== w); B.link(s, a, w);
    if (sworn) { if (w.keeper) a.keeper = 1; if (K.book) { const pg = K.book.find(p => p.id === w.id && !p.end), pa = K.book.find(p => p.id === a.id && !p.end); if (pg && pa) K.book = K.book.filter(p => p !== pg); else if (pg) pg.id = a.id; } const i = (K.roll || []).lastIndexOf(w.name); if (i >= 0 && K.roll.filter(n => B.bareName(n) === B.bareName(a.name)).length > 1) K.roll.splice(i, 1); if (B.arrangePosts) B.arrangePosts(s);
      const t = `${a.name} was down twice among your Pillars. There's one of ${a.sex === "f" ? "her" : "him"}, with one seat; the other is free.`; say(s, t); chron(s, t); } }
};
// somebody who's back with you, or gone into another lord's service, isn't also out there with a grudge
B.settled = function (s) {
  for (const v of (s.dep && s.dep.rivals) || []) if (!v.done && v.uid != null) { const l = (s.legends || []).find(l => l.uid === v.uid); if (B.placesOf(s, v.uid).length || l && l.alive && (l.at === "king" || /^[hm]:/.test(l.at))) v.done = 1; }
};
// one person, two pages: rank, wits and years are the same on both. Once at a load, then every season
B.onePerson = function (s) {
  B.onePlace(s);
  // the man you sent home from your council is still your lord at Cragmoor: he isn't a stranger who'll be back at the gate one day with a grudge
  const mine = new Set(); for (const h in (s.realm || {}).hold || {}) { const r = s.realm.hold[h]; if (r.liege === "you" && r.lord) mine.add(B.bareName(r.lord.name)); } for (const v of (s.dep && s.dep.rivals) || []) if (!v.done && mine.has(B.bareName(v.name))) v.done = 1;
  const K = s.court; for (const l of s.legends || []) { B.legendWhole(l); let w = l.at === "you" && K ? K.wall.find(w => w.poolId === l.id || w.legend === l.id || l.wallId != null && w.id === l.wallId) : null; if (!w && l.at !== "hero") w = waiter(s, l); if (w) l.alive = 1; if (!l.alive || l.at === "hero") continue;
    if (w) { B.asTheyAre(w); w.poolId = l.id; if (w.sword) l.sword = w.sword; if (w.skill) l.skill = w.skill; if (w.con) l.con = w.con; if (w.flaw) l.flaw = w.flaw; if (w.age) l.born = B.bornIn(s, w.age); l.wallId = w.id; } B.legendKit(s, l, w); }
  B.proven(s); B.settled(s);
};
const _sw = B.swear; B.swear = function (s, id) { const w = (s.court.wallC || []).find(x => x.id === +id), t = _sw.apply(this, arguments), l = w && w.poolId != null && s.court.wall.includes(w) && (s.legends || []).find(l => l.id === w.poolId); if (l) B.legendKit(s, l, w); return t; };
const _mg = B.migrate; B.migrate = function (s) { for (const m of JSON.stringify(s).matchAll(/"uid":(\d+)/g)) UID = Math.max(UID, +m[1]);
  for (const v of (s && s.dep && s.dep.rivals) || []) if (v.was && v.born == null) { const { t, age, ...q } = v.was; for (const k in q) if (v[k] == null) v[k] = q[k]; if (age) v.born = t - age; delete v.was; }
  const r = _mg.apply(this, arguments); for (const a of s.intr ? (s.intr.agents || []).concat(s.intr.recruits || []) : []) if (a.cover && a.sex) a.cover = B.coverFor(a.cover, a.sex); try { if (B.lordless) B.lordless(s); } catch (e) { /* never breaks a load */ } try { B.onePerson(s); } catch (e) { /* never breaks a load */ } try { B.sameFolk(s); } catch (e) { /* never breaks a load */ } try { B.candSync(s); } catch (e) { /* never breaks a load */ } try { B.trueAge(s); B.birthdays(s); } catch (e) { /* never breaks a load */ } try { B.cells(s); if (B.teachHeads) B.teachHeads(s); } catch (e) { /* never breaks a load */ } try { B.oneOfEach(s, 1); } catch (e) { /* never breaks a load */ } if (s) remember(s); return r; };

/* v7.0.0: an officer from before officers aged. If a great house's own family page says when they were born, that's how old they are (a squire of House
   Talbrook was 36 at home and 18 at the head of your company). Nothing else says, so nobody else changes */
B.trueAge = function (s) {
  // and a lord of a great house who was written down without a title, and as a man whoever they were
  for (const id in (s.realm || {}).hold || {}) { const L = s.realm.hold[id].lord, h = L && (L.head || L.kneeled), W = h && s.realm.houses[h]; if (!L || !W || /^(Lord|Lady|King|Queen|Prince|Princess|Ser|Dame) /.test(L.name)) continue; const p = (W.fam || []).find(f => f.name === L.name && f.sex); if (p) { L.sex = p.sex; L.name = `${p.sex === "f" ? "Lady" : "Lord"} ${L.name}`; } }
  const L = B.everyone(s); for (const f of L) if (f.k === "family" && f.qf != null && f.p.born != null && f.p.sex) { const a = B.ageNow(s, f.p.born); for (const x of L) if (x !== f && x.qf === f.qf && x.k !== "family" && x.p.sex === f.p.sex && x.p.age != null && x.p.age !== a) x.p.age = a; }
};
// (7.0.1) one person, one age, on every page. A child's husband or wife never got any older; a Pillar's page in the list of legends had its birthday early; an old ruler in the hall had two
B.birthdays = function (s) {
  if (!s || !s.hero) return; const D = s.dyn || {}, K = s.court || {}, h = s.hero, me = B.famOf && B.famOf(s, h.f);
  if (h.born == null && !s.dead && me && me.b != null && !me.ab && Math.abs(B.famAge(s, h.f) - h.age) <= 1) { h.born = me.b; h.age = B.famAge(s, h.f); }   // born in the house: the day is written down
  for (const k of (D.kids || []).concat(D.sibs || [])) { const p = k.spouse; if (!p || typeof p !== "object" || p.dead || p.age == null) continue; if (p.day == null) { const t = (p.since ?? s.turn) - 1; p.day = t - ((t % 4) + 4) % 4 + 1 - p.age * 4; } p.age = Math.floor((s.turn - p.day) / 4); }
  for (const e of [D.elder].concat(D.olders || [])) if (e && !e.dead && e.f && B.famAge) { const a = B.famAge(s, e.f); if (a != null && Math.abs(a - e.age) <= 1) e.age = a; }
  // whoever holds two places at once (a child with a keep or a chair, a Pillar on the page of legends) has one birthday: the most exact one we know
  const at = new Map(), G = new Set(); for (const x of B.everyone(s)) { let g = [x]; for (const i of x.id) { const o = at.get(i); if (o && o !== g) { G.delete(o); for (const y of o) if (!g.includes(y)) g.push(y); } } G.add(g); for (const y of g) for (const i of y.id) at.set(i, g); }
  for (const L of G) { if (L.length < 2) continue; const kid = L.find(x => x.k === "child"), me = L.find(x => x.k === "you" || x.k === "spouse" || x.k === "in-law"), o = kid || me || L.filter(x => x.p.age != null).sort((a, b) => a.r - b.r)[0]; if (!o) continue; const a = o === kid ? B.kidAge(s, o.p) : o.p.age; if (a == null) continue; for (const { p, k } of L) if (p !== o.p && k !== "child") { if (p.age != null) p.age = a; if (p.born != null && p !== h) p.born = B.bornIn(s, a); } }
  // and one of your blood in a chair is who they were at home: a weapon you gave them last, or else their own
  for (const c of Object.values(K.seats || {})) { const k = c && c.kin != null && B.kidById(s, c.kin); if (k) { const g = c.giftT != null && !(k.giftT >= c.giftT); if (g) { k.arms = { ...c.arms }; k.giftT = c.giftT; } B.carry(k, c); } }
  if (B.famSync) B.famSync(s);
};

/* ================= who's really in the cells =================
   (the review, 24 Dec 2026: a king his own house had buried three years before could still be ransomed). The family's page knows who was taken by the year they
   were born. If the cells have another name on the door, it's the name that's wrong; and somebody who dies down there is gone from there too */
B.cells = function (s) {
  const K = s.court; if (!K || !s.realm) return; for (const P of (K.prisoners || []).slice()) {
    if (P.kind === "head" && P.house === "caddoc" && s.crown && (s.crown.house !== "caddoc" || s.title >= 6)) P.name = P.name.replace(/^Prince /, "Lord ").replace(/^Princess /, "Lady ");   // (the recheck: a prince in your cells, a lord in every letter.) A prince is a king's child, and the crown's somebody else's now
    if (P.kind !== "head" || !P.house || !s.realm.houses[P.house]) continue; const F = s.realm.houses[P.house].fam || [], is = f => B.bareName(f.name) === B.bareName(P.name), q = (P.headBorn != null ? F.filter(f => f.born === P.headBorn).sort((a, b) => is(b) - is(a))[0] : null) || F.find(is), r = q && !q.dead ? q : F.find(f => !f.dead && f.role === "head" && f.fate === "cells");
    if (r && !is(r)) { const was = P.name, heir = s.crown && String(s.crown.heir || ""), prince = P.house === "caddoc" && s.crown.house === "caddoc" && s.title < 6 && heir.split(" ")[1] === r.name.split(" ")[0], to = prince ? `${heir.split(" ")[0]} ${r.name}` : `${r.sex === "f" ? "Lady" : "Lord"} ${r.name}`, fix = o => { for (const k in o) if (o[k] === was) o[k] = to; else if (typeof o[k] === "string" && o[k].includes(was)) o[k] = o[k].split(was).join(to); };
      P.name = to; P.sex = r.sex; P.headBorn = r.born; B.link(s, r, P); for (const b in (s.steel && s.steel.p) || {}) { const g = s.steel.p[b]; if (g.from && g.from.lord === was && g.from.at >= P.since - 1) { fix(g.from); (g.log || []).forEach(l => typeof l === "object" && fix(l)); } } if (s.steel && s.steel.ln) fix(s.steel.ln); for (const g of (s.grd && s.grd.list) || []) if (g.house === P.house && g.at >= P.since - 1) fix(g);
      chron(s, `The one in your cells isn't ${was}, who was dead by then. It's ${to}.`); continue; }
    if (q && q.dead && !r) { K.prisoners = K.prisoners.filter(x => x !== P); const t = `${P.name} died in your cells.`; say(s, t); chron(s, t); }
  }
};

/* ================= nobody you know is ever renamed =================
   (Renzio, 24 Dec 2026: his Right Hand, made a lord, became "the Younger" at the next load.) A clash is stopped when somebody new gets a name (B.unlike).
   This is for what still slips past: a stranger on one of your lists, whom nobody has met, who never served or sat or was written about. If there's any
   doubt, nothing happens; and if two people you know really have one name, so they do. On the first morning of a life everybody's still a stranger */
const LISTS = new Set(["would-be captain", "would-be Pillar", "would-be councillor", "would-be agent", "would-be knight", "match"]), MARKS = ["capId", "ownId", "poolId", "legend", "sibId", "sqId", "kin", "back", "vow", "fromLord", "ward", "squire", "champ", "capWas", "f", "giftT"];
const nobody = (s, x, G) => { if (!LISTS.has(x.k) || !x.stranger || MARKS.some(k => x.p[k] != null && x.p[k] !== 0) || x.p.battles) return false; const n = B.bareName(x.p.name), K = s.court || {};
  if ((s.chronicle || []).some(c => c && c.n >= s.turn - 5 && String(c.t).includes(n)) || G.some(y => y !== x && y.p.uid != null && y.p.uid === x.p.uid)) return false;   // (these lists are new every Spring: older lines are about somebody else)
  if (x.k === "match" && G.some(y => y !== x && x.p.house && (y.house === x.p.house || y.p.house === x.p.house))) return false;   // that may well be the same daughter of the same house
  return G.some(y => !y.stranger) || ![].concat(K.roll || [], s.met || [], Object.keys(s.crew || {}), (K.book || []).map(p => p.name)).some(m => B.bareName(m) === n); };
B.oneName = function (s, tell, first) {
  if (!s || !s.hero || !s.court && !first) return []; const by = new Map(), out = []; for (const x of B.everyone(s)) { const n = B.bareName(x.full || x.p.name); if (!/ /.test(n)) continue; const G = by.get(n) || []; if (!G.length) by.set(n, G); G.push(x); }
  for (const G0 of by.values()) { if (G0.length < 2) continue; const G = G0.slice().sort((a, b) => a.r - b.r), kept = []; for (const x of G) { if (!kept.length || kept.some(y => B.sameOne(x, y)) || !(first ? x.stranger : nobody(s, x, G))) { kept.push(x); continue; }
    const was = x.p.name, plain = was.replace(/,.*$/, ""), to = B.unlike(s, plain, x.p.sex); if (to === plain) { kept.push(x); continue; } B.rename(x.p, was.replace(plain, to)); out.push({ k: x.k, was, to, by: kept[0].k }); } }
  if (tell && out.length) chron(s, `Some strangers at your gate shared a name with somebody else, and don't now: ${out.map(o => `${o.was}, a ${o.k}, is ${o.to}`.replace(/ a (officer|agent)/, " an $1")).join("; ")}.`);
  return out;
};
const HAD = new WeakMap();   // who carried what the last time round; never saved, because a load settles it again
B.oneBlade = function (s, tell) {
  if (!s || !s.hero || !s.court) return []; const by = new Map(), out = [], hands = x => { const p = x.p; if (p.sword == null || x.k === "you") return null; return p.arms || B.armsOwn({ ...p, ...(x.k === "legend" ? B.legendLook(s, p) : {}), blade: null }); };
  const rank = x => !tell && x.k === "legend" ? 2.5 : x.r;   // a captain who has just earned a blade with a name finds another name, not the legend who's had theirs for years;
  const had = x => { const a = !tell && hands(x); return a && a.name && HAD.get(x.p) === a.name ? 0 : 1; };   // and whoever carried it last time this was asked keeps it from anybody new
  const all = B.everyone(s), mine = B.swordsNamed ? B.swordsNamed(s) : []; for (const n of mine) by.set(n, [{ p: s.hero, k: "you", id: [], full: s.hero.name }]);   /* v7.7.1: nobody new turns up with your sword's name */ for (const x of all.slice().sort((a, b) => (b.p.giftT != null) - (a.p.giftT != null) || had(a) - had(b) || rank(a) - rank(b))) { const a = hands(x); if (!a || !a.name) continue; HAD.set(x.p, a.name); const G = by.get(a.name) || []; if (G.some(y => B.sameOne(x, y) || !x.stranger && B.bareName(y.full || y.p.name) === B.bareName(x.full || x.p.name))) { G.push(x); continue; } if (!G.length) { by.set(a.name, [x]); continue; }
    const n = B.armsNamed(a.name, z => by.has(z) || Object.keys(C.BLADES).some(b => B.bladeName(b) === z)), was = a.name; if (n === was) continue; x.p.arms = { ...a, name: n }; HAD.set(x.p, n); for (const y of all) if (y.p !== x.p && y.p.sword != null && B.sameOne(x, y)) { y.p.arms = { ...x.p.arms }; HAD.set(y.p, n); }   // an officer who's also waiting for a seat is one person, with one blade
     by.set(n, [x]); out.push({ k: x.k, n: x.p.name, was, to: n }); if (x.r <= 5 && s.court.wall.concat(s.court.wallC || []).includes(x.p)) { const l = (s.legends || []).find(l => l.id === x.p.poolId); if (l) l.arms = { ...x.p.arms }; }
    if (x.r <= 5 && (tell || x.r === 3)) chron(s, `Two people carried a blade called ${was}. ${bare(x.p.name)}'s is ${n}.`); }
  return out;
};
// a Halloran fights with a sword, so nobody calls one the Red Lance
B.swordName = function (s) { for (const l of s.legends || []) if (l.alive && HAL(l) && SPEAR.test(l.epithet || "")) { const was = l.epithet, to = was.replace(/spear|lance/i, "Blade"); l.epithet = to; for (const w of (s.court ? s.court.wall.concat(s.court.wallC || []) : [])) if (w.poolId === l.id && w.name.includes(was)) B.rename(w, w.name.replace(was, to)); if (l.name.includes(was)) B.rename(l, l.name.replace(was, to)); chron(s, `Nobody calls ${bare(l.name)} ${was} any more. A Halloran fights with a sword: it's ${to} now.`); } };
// (and on the first morning of a life too: people.js loads last, so this is after the whole realm has been named)
const _ng = B.newGame; B.newGame = function () { const s = _ng.apply(this, arguments); if (s && s.hero) B.oneOfEach(s, 0, 1); return s; };
// an old save where the one on the road has the name of somebody who's here: nobody's met them until they're at the gate, so they're the one who has another
const onRoad = s => { for (const b in (s.steel && s.steel.p) || {}) { const p = s.steel.p[b], c = p && p.ask; if (!c || !c.name || !(s.queue || []).concat(s.later || []).includes("st_claim:" + b)) continue; const n = B.bareName(c.name); if (!B.everyone(s).some(x => B.bareName(x.full || x.p.name) === n)) continue; p.ask = null; c.name = B.unlike(s, c.name, c.sex); p.ask = c; } };
B.oneOfEach = (s, tell, first) => { B.swordName(s); onRoad(s); return B.oneName(s, tell, first).concat(B.oneBlade(s, tell)); };

/* ================= your own men, waiting to be Pillars: read from the men themselves, never from an old copy ================= */
const own = s => { const M = new Map(); for (const c of s.companies || []) { if (c.captain && c.captain.id != null) M.set(c.captain.id, { p: c.captain, k: "cap", c }); for (const l of c.lts || []) if (l.id != null) M.set(l.id, { p: l, k: "lt", c }); } for (const v of (s.realm && s.realm.standouts) || []) if (v.id != null) M.set(v.id, { p: v, k: "vet" }); return M; };
B.ownMan = (s, id) => own(s).get(id);
B.candSync = function (s) {
  const K = s.court; if (!K || !K.wallC) return; const M = own(s); B.onePlace(s);
  K.wallC = K.wallC.filter(w => { const id = w.capId != null ? w.capId : w.ownId; if (id == null || id < 0) return true; const o = M.get(id); if (!o || K.wall.some(x => x.ownId === id)) return false;
    const p = o.p; w.name = p.name; w.sex = p.sex; if (p.sword != null) w.sword = p.sword; if (p.skill != null) w.skill = p.skill; if (p.age) w.age = p.age; if (p.bond != null) w.bond = p.bond; B.carry(p, w);
    if (o.k === "cap") { w.capId = id; w.src = `captain of ${o.c.name}`; delete w.ownId; delete w.ownKind; delete w.ownCo; } else { w.capId = null; w.ownId = id; w.ownKind = o.k; if (o.k === "lt") { w.ownCo = o.c.id; w.src = `your lieutenant in ${o.c.name}`; } else { delete w.ownCo; w.src = "a veteran who stood out in your service"; } } return true; });
};
// (sworn already, under another line of the list? Then there's nothing to swear)
const _sw1 = B.swear; B.swear = function (s, id) { B.onePlace(s); return _sw1.apply(this, arguments); };
const _wcs = B.wallCapSync; B.wallCapSync = function (s) { B.candSync(s); _wcs(s); B.candSync(s); };

/* ================= nobody goes without a word, and the word is written down =================
   s.crew: who was yours when we last looked, by post. When somebody isn't anywhere any more, the Chronicle has a line about it: the one you were
   told, or, if nobody told you anything, that they're gone. s.crew is only names, so an old save simply starts looking now */
const BARE = new Map(), bare = B.bareName = n => { let b = BARE.get(n); if (b === undefined) { if (BARE.size > 4000) BARE.clear(); BARE.set(n, b = strip(n)); } return b; }, strip = n => String(n || "").replace(/,.*$/, "").replace(/ "[^"]*"/, "").replace(/^((Ser|Dame|Lord|Lady|King|Queen|Prince|Princess|Captain) )+/, "").trim(), POST = { w: "of the Pillars", c: "of your council", o: "an officer of yours", a: "in your pay", s: "your spouse" };
const crew = s => { const L = {}, add = (k, p) => { if (p && p.name) { const n = bare(p.name); if (!L[n]) L[n] = k; } }, K = s.court; if (s.intr && s.intr.spouse && !s.intr.spouse.dead) add("s", s.intr.spouse); if (K) { K.wall.forEach(w => add("w", w)); for (const k in K.seats) if (K.seats[k] && !K.seats[k].companion) add("c", K.seats[k]); }
  for (const c of s.companies || []) if (B.ownCo(c)) { add("o", c.captain); (c.lts || []).forEach(l => add("o", l)); } ((s.realm && s.realm.standouts) || []).forEach(v => add("o", v)); ((s.intr && s.intr.agents) || []).forEach(a => add("a", a)); return L; };
// still about somewhere, in another chair: a lord of a keep, one of the family, your cells
const about = (s, n, k) => { const K = s.court, has = p => p && bare(p.name) === n || p && p.name && n.split(" ")[0] === bare(p.name).split(" ")[0] && p.kin; return !!(k !== "a" && s.realm && Object.values(s.realm.hold).some(r => has(r.lord) || has(r.cast)) || s.dyn && (s.dyn.kids || []).concat(s.dyn.sibs || []).some(has) || bare(s.hero.name) === n || (K && K.prisoners || []).some(has)); };
const HEARD = new WeakMap(), hear = (s, t) => { if (typeof t !== "string" || t.length < 12) return; const L = HEARD.get(s) || []; L.push(t); if (L.length > 60) L.shift(); HEARD.set(s, L); };
const plain = t => String(t).replace(/<[^>]*>/g, "").replace(/ ?\((?:[+−-]|\d+% it was)[^)]*\)/g, "").trim();
B.whoLeft = function (s) {
  if (!s || !s.hero || s.dead) return; const was = s.crew, now = crew(s); if (was) for (const n in was) {
    if (now[n]) continue; s.met = s.met || []; if (!s.met.includes(n)) { s.met.push(n); if (s.met.length > 300) s.met.shift(); }   // the name goes with them: nobody new is given it
    if (about(s, n, was[n])) continue; const f = n.split(" ")[0], re = new RegExp("(^|[^\\w])" + f.replace(/[^\w' -]/g, ".") + "([^\\w]|$)"), recent = (s.chronicle || []).slice(-40).filter(e => e && e.n >= s.turn - 1);
    if (recent.some(e => re.test(e.t))) continue; const said = (s.report || []).filter(t => typeof t === "string").concat(HEARD.get(s) || []).map(plain).filter(t => re.test(t)).pop();
    if (said) { const S = said.replace(/\n+/g, " ").match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || [said], i = S.findIndex(x => re.test(x)); let t = S.slice(i, i + 2).join("").trim(); if (t.length > 190) t = S[i].trim(); chron(s, t.slice(0, 220)); }
    else { say(s, `${n}, ${POST[was[n]]}, is gone from your service.`); chron(s, `${n}, ${POST[was[n]]}, left your service.`); }
  }
  s.crew = now;
};
/* a dubbing changes a name, and some things are still kept by name: who's married to whom, who was there, who beat whom in the yard. Everything
   kept under the old name moves to the new one, once. "Cerys the Fair" was married; "Dame Cerys the Fair" was free, and her husband wed again */
B.sameFolk = function (s) {
  const now = new Map(), K = s.court || {}, add = p => { if (p && p.name) now.set(bare(p.name), now.has(bare(p.name)) && now.get(bare(p.name)) !== p.name ? null : p.name); };
  for (const c of s.companies || []) { add(c.captain); (c.lts || []).forEach(add); } ((s.realm && s.realm.standouts) || []).forEach(add); (K.wall || []).forEach(add); Object.values(K.seats || {}).forEach(add); (s.squires || []).forEach(add);
  const to = n => { const x = now.get(bare(n)); return x && x !== n && !/^(King|Queen|Lord|Lady) /.test(n) ? x : null; };
  for (const M of [s.hh && s.hh.mates, s.ty && s.ty.mem, s.yard && s.yard.rec]) if (M) for (const k of Object.keys(M)) { const x = to(k); if (x) { if (M[x] === undefined) M[x] = M[k]; delete M[k]; } if (M === (s.hh && s.hh.mates)) { const y = x || k; if (M[y]) { const z = to(M[y]); if (z) M[y] = z; } } }
};
// (and a keep can change hands after the legends were asked who they serve)
// what each of them was like when you last saw them, at the end of the season and not in the middle of it: that's who comes back
const remember = s => { const N = s.dep && s.dep.snap, K = s.court; if (N && K) for (const [L, now] of [[N.wall, K.wall], [N.seats, Object.values(K.seats || {})]]) for (const x of L || []) { const w = (now || []).find(w => w && w.id === x.id); if (w) x.who = B.goes(s, w, {}); } };
const _et = B.endTurn; B.endTurn = function (s) { B.sameFolk(s); B.whoLeft(s); const r = _et.apply(this, arguments); B.birthdays(s); remember(s); if (s.legends && s.realm && !s.dead && B.lordless) B.lordless(s); if (!s.dead) B.oneOfEach(s); B.whoLeft(s); return r; };
const _ch = B.choose; B.choose = function (s) { const r = _ch.apply(this, arguments); if (s && s.pending && s.pending.result) hear(s, String(s.pending.result)); if (s && s.crew) { if (s.legends && s.realm && !s.dead) B.lordless(s); if (!s.dead) B.oneOfEach(s); B.whoLeft(s); if (s.legends) B.legendsLeft(s); } return r; };
// a season stopped by a scene or a battle goes on from there, and Spring's new faces come in then
B.tidy = s => { if (s && s.hero && !s.dead && s.court && s.realm) B.oneOfEach(s); };
for (const fn of ["release", "grantLand"]) { const f = B[fn]; B[fn] = function (s, id, who) { if (fn === "release" ? !(s.court && s.court.wall.some(w => w.id === id)) : !B.grantables(s).includes(id) || !B.grantees(s).some(g => g.id === who)) return f.apply(this, arguments);   // (a "no" changes nothing)
  if (s.court && B.bookSync) B.bookSync(s); const mine = (s.legends || []).filter(l => l.alive && l.at === "you"), r = f.apply(this, arguments); B.bladesHome(s); if (s.legends) B.legendsLeft(s); if (s.season === 0) for (const l of mine) if (l.at !== "you" && l.born != null) l.born--; return r; }; }

if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
