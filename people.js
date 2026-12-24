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
/* Everybody alive you could meet, wherever they are: k what they are to you, r whose name comes first when two share one (the lowest keeps it), id what
   makes them the same person in two places, a stranger is somebody nobody's been introduced to yet */
const low = x => String(x || "").toLowerCase().split(" ").pop(), KIN = new Set(["lord", "head of a house", "family", "spouse", "match", "squire", "prisoner", "rival", "ward", "in-law"]);
B.everyone = function (s) {
  const L = [], K = s.court || {}, R = s.realm, I = s.intr || {}, D = s.dyn || {}, add = (k, r, p, id = [], o = {}) => { if (p && typeof p === "object" && p.name && !p.companion && !p.dead) L.push({ k, r, p, id: [].concat(id).filter(x => !/(null|undefined)$/.test(x)), h: low(o.h || p.house || B.bareName(p.name)), age: p.age != null ? p.age : p.born != null && p.born <= s.year ? s.year - p.born : null, ...o }); };
  const wk = w => ["w:" + w.id, "c:" + (w.capId != null ? w.capId : w.ownId), "l:" + w.poolId, "q:" + w.sqId, "k:" + w.sibId], ck = c => ["c:" + c.id, "q:" + c.sqId, "k:" + c.sibId];
  add("you", 0, s.hero); if (I.spouse) add("spouse", 1, I.spouse, "p:" + I.spouse.id); const sur = s.house && s.house.name || "";
  for (const k of (D.kids || []).concat(D.sibs || [])) if (k.alive) { L.push({ k: "child", r: 1, p: k, id: ["k:" + k.id], h: low(sur), age: null, full: / /.test(k.name) ? k.name : `${k.name} ${sur}`.trim() }); add("in-law", 6, k.spouse && typeof k.spouse === "object" ? k.spouse : null, "p:" + (k.spouse || {}).id); add("in-law", 6, k.betrothed, "b:" + k.id); }
  for (const w of D.wards || []) add("ward", 5, w, "p:" + w.id);
  if (R) { for (const h in R.hold) { const r = R.hold[h]; add("lord", 2, r.lord); add("knight in a keep", 6, r.cast, [], { at: h, stranger: 1 }); if (r.town && r.town.name) add("townsman", 6, r.town, [], { stranger: 1 }); }
    for (const h in R.houses) { const W = R.houses[h]; for (const f of W.fam || []) add(f.role === "head" ? "head of a house" : "family", f.role === "head" ? 2 : 6, f, [], { h, house: h, stranger: f.role === "head" ? 0 : 1 }); if (B.houseHoldings(s, h).length) for (const k in W.staff || {}) add("knight of a great house", 7, W.staff[k], [], { house: h, stranger: 1 }); }
    for (const v of R.standouts || []) add("officer", 5, v, ck(v)); }
  for (const c of s.companies || []) { const mine = !B.ownCo || B.ownCo(c); add("captain", mine ? 3 : 6, c.captain, ck(c.captain || {}), { co: c.name }); for (const l of c.lts || []) add("lieutenant", mine ? 3 : 6, l, ck(l), { co: c.name }); for (const k of c.cands || []) add("would-be captain", 8, k, ck(k), { stranger: 1 }); }
  for (const w of K.wall || []) add("Pillar", 3, w, wk(w)); for (const w of K.wallC || []) { const y = B.waits && B.waits(w); add("would-be Pillar", y ? 5 : 8, w, wk(w), { stranger: y ? 0 : 1 }); }
  for (const k in K.seats || {}) add("councillor", 3, K.seats[k], ["s:" + (K.seats[k] || {}).id, "k:" + (K.seats[k] || {}).sibId, "k:" + (K.seats[k] || {}).kin].concat((D.kids || []).concat(D.sibs || []).filter(x => x.seated === k && x.alive).map(x => "k:" + x.id))); for (const k in K.cands || {}) for (const w of K.cands[k] || []) { const y = B.waits && B.waits(w); add("would-be councillor", y ? 5 : 8, w, ["s:" + w.id, "k:" + w.sibId, "c:" + (w.capId != null ? w.capId : w.ownId)], { stranger: y ? 0 : 1 }); }
  for (const p of K.prisoners || []) add("prisoner", 4, p, "x:" + p.id); if (K.watch) add("watch commander", 3, K.watch.cmd);
  for (const a of I.agents || []) add("agent", 3, a, "a:" + a.id); for (const a of I.recruits || []) add("would-be agent", 8, a, "a:" + a.id, { stranger: 1 }); for (const m of I.matches || []) add("match", 8, m, "p:" + m.id, { stranger: 1 });
  for (const l of s.legends || []) if (l.alive && l.at !== "hero") add("legend", 4, l, ["l:" + l.id, "w:" + l.wallId]); for (const q of s.squires || []) if (!q.done && !q.dead) add("squire", 5, q, ["q:" + q.id]);
  for (const v of (s.dep && s.dep.rivals) || []) if (!v.done && !v.dead) add("rival", 5, v, "v:" + v.id); if (s.knightPool) for (const k of s.knightPool.list || []) add("would-be knight", 8, k, [], { stranger: 1 });
  if (s.smiths) { add("smith", 4, s.smiths.master); add("smith", 4, s.smiths.halloran); } if (s.kc) { for (const w of s.kc.wall || []) add("King's guard", 7, w, [], { stranger: 1 }); if (s.title < 6) for (const k in s.kc.council || {}) add("King's councillor", 7, s.kc.council[k], [], { stranger: 1 }); }
  for (const r of B.listsRiders ? B.listsRiders(s) : []) add("rider in the lists", 6, r);
  for (const q of s.squires || []) if (q.done && /^house:/.test(q.from || "")) for (const x of L) if (!x.stranger && x.r <= 6 || x.k === "family") if (B.bareName(x.p.name) === B.bareName(q.name) && (x.k !== "family" || q.from === "house:" + x.house)) x.qf = q.id;
  return L;
};
// one person in two places? The same object, the same number, or two of one house with one name and the same years
// (a squire of a great house who became your captain is still their son)
const BORN = new Set(["family", "squire", "ward"]), near = (a, b, n) => a.age != null && b.age != null && Math.abs(a.age - b.age) <= n;
B.sameOne = (a, b) => a.p === b.p || a.id.some(i => b.id.includes(i)) || a.h === b.h && (BORN.has(a.k) && b.r <= 6 && !(b.stranger && b.k !== "family") || BORN.has(b.k) && a.r <= 6 && !(a.stranger && a.k !== "family")) && a.k !== b.k && near(a, b, 1) || a.qf != null && a.qf === b.qf && (a.k === "family") !== (b.k === "family") || KIN.has(a.k) && KIN.has(b.k) && a.h === b.h && !(a.k === b.k && a.k !== "family") && (a.age == null || b.age == null || Math.abs(a.age - b.age) <= 2);
// two of your Pillars can't both be Ser Berold Quill. If the name's taken by somebody you know of, the next first name along; no dice
const known = s => { const S = new Set(); for (const x of B.everyone(s)) S.add(B.bareName(x.full || x.p.name)); if (s.court) for (const p of s.court.book || []) if (p && p.name) S.add(B.bareName(p.name)); for (const l of s.legends || []) S.add(B.bareName(l.name)); for (const n of (s.met || []).concat(Object.keys(s.crew || {}))) S.add(B.bareName(n)); return S; };   // the dead legends too: nobody turns up next season with a name the whole realm is still talking about
B.unlike = (s, name, sex, not) => { const S = not ? new Set([...known(s)].filter(n => !not.includes(n))) : known(s), b = B.bareName(name); if (!S.has(b)) return name; const f = b.split(" ")[0], rest = b.slice(f.length), N = C.NAMES[sex === "f" ? "f" : "m"], i = Math.max(0, N.indexOf(f)); for (let n = 1; n < N.length; n++) { const x = N[(i + n) % N.length]; if (!S.has(x + rest)) return name.replace(f, x); } return name; };
B.asTheyAre = p => { if (!p || !p.name) return p; if (B.armsOwn) B.armsOwn(p); if (B.buildOf) { B.buildOf(p); B.heightOf(p); } return p; };
B.rename = (p, name) => { if (!p || p.name === name) return p; B.asTheyAre(p); p.nk = B.nameKey(p); p.name = name; return p; };
const OWN = ["nk", "arms", "armour", "build", "cm", "before", "knighted", "sqId", "sibId", "f", "giftT", "ranks", "wounds"];
// from one job to the next: whatever the new place didn't set for itself comes along
B.carry = (from, to) => { if (!from || !to || from === to) return to; B.asTheyAre(from); to.nk = B.nameKey(from); for (const k of OWN) if (k !== "nk" && from[k] != null) to[k] = k === "arms" ? { ...from[k] } : from[k]; if (to.sex == null) to.sex = from.sex; return to; };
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
  if (w) { w.nk = B.nameKey(l); w.arms = { ...l.arms }; w.build = l.build; w.cm = l.cm; if (B.armourOf && B.armourOf(w) > (l.armour || 0)) l.armour = B.armourOf(w); else if (l.armour) w.armour = l.armour; bearer(s, l, w); } return l;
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
// one person, two pages: rank, wits and years are the same on both. Once at a load, then every season
B.onePerson = function (s) {
  // the man you sent home from your council is still your lord at Cragmoor: he isn't a stranger who'll be back at the gate one day with a grudge
  const mine = new Set(); for (const h in (s.realm || {}).hold || {}) { const r = s.realm.hold[h]; if (r.liege === "you" && r.lord) mine.add(B.bareName(r.lord.name)); } for (const v of (s.dep && s.dep.rivals) || []) if (!v.done && mine.has(B.bareName(v.name))) v.done = 1;
  const K = s.court; for (const l of s.legends || []) { let w = l.at === "you" && K ? K.wall.find(w => w.poolId === l.id || w.legend === l.id || l.wallId != null && w.id === l.wallId) : null; if (!w && l.at !== "hero") w = waiter(s, l); if (w) l.alive = 1; if (!l.alive || l.at === "hero") continue;
    if (w) { B.asTheyAre(w); w.poolId = l.id; if (w.sword) l.sword = w.sword; if (w.skill) l.skill = w.skill; if (w.con) l.con = w.con; if (w.flaw) l.flaw = w.flaw; if (w.age) l.born = s.year - w.age; l.wallId = w.id; } B.legendKit(s, l, w); }
};
const _sw = B.swear; B.swear = function (s, id) { const w = (s.court.wallC || []).find(x => x.id === +id), t = _sw.apply(this, arguments), l = w && w.poolId != null && s.court.wall.includes(w) && (s.legends || []).find(l => l.id === w.poolId); if (l) B.legendKit(s, l, w); return t; };
const _mg = B.migrate; B.migrate = function (s) { const r = _mg.apply(this, arguments); for (const a of s.intr ? (s.intr.agents || []).concat(s.intr.recruits || []) : []) if (a.cover && a.sex) a.cover = B.coverFor(a.cover, a.sex); try { if (B.lordless) B.lordless(s); } catch (e) { /* never breaks a load */ } try { B.onePerson(s); } catch (e) { /* never breaks a load */ } try { B.sameFolk(s); } catch (e) { /* never breaks a load */ } try { B.candSync(s); } catch (e) { /* never breaks a load */ } try { B.trueAge(s); } catch (e) { /* never breaks a load */ } try { B.cells(s); if (B.teachHeads) B.teachHeads(s); } catch (e) { /* never breaks a load */ } try { B.oneOfEach(s, 1); } catch (e) { /* never breaks a load */ } return r; };

/* v7.0.0: an officer from before officers aged. If a great house's own family page says when they were born, that's how old they are (a squire of House
   Talbrook was 36 at home and 18 at the head of your company). Nothing else says, so nobody else changes */
B.trueAge = function (s) {
  // and a lord of a great house who was written down without a title, and as a man whoever they were
  for (const id in (s.realm || {}).hold || {}) { const L = s.realm.hold[id].lord, h = L && (L.head || L.kneeled), W = h && s.realm.houses[h]; if (!L || !W || /^(Lord|Lady|King|Queen|Prince|Princess|Ser|Dame) /.test(L.name)) continue; const p = (W.fam || []).find(f => f.name === L.name && f.sex); if (p) { L.sex = p.sex; L.name = `${p.sex === "f" ? "Lady" : "Lord"} ${L.name}`; } }
  const L = B.everyone(s); for (const f of L) if (f.k === "family" && f.qf != null && f.p.born != null && f.p.sex) { const a = s.year - f.p.born; for (const x of L) if (x !== f && x.qf === f.qf && x.k !== "family" && x.p.sex === f.p.sex && x.p.age != null && Math.abs(x.p.age - a) > 1) x.p.age = a; }
};

/* ================= who's really in the cells =================
   (the review, 24 Dec 2026: a king his own house had buried three years before could still be ransomed). The family's page knows who was taken by the year they
   were born. If the cells have another name on the door, it's the name that's wrong; and somebody who dies down there is gone from there too */
B.cells = function (s) {
  const K = s.court; if (!K || !s.realm) return; for (const P of (K.prisoners || []).slice()) {
    if (P.kind !== "head" || !P.house || !s.realm.houses[P.house]) continue; const F = s.realm.houses[P.house].fam || [], is = f => B.bareName(f.name) === B.bareName(P.name), q = (P.headBorn != null ? F.filter(f => f.born === P.headBorn).sort((a, b) => is(b) - is(a))[0] : null) || F.find(is), r = q && !q.dead ? q : F.find(f => !f.dead && f.role === "head" && f.fate === "cells");
    if (r && !is(r)) { const was = P.name, heir = s.crown && String(s.crown.heir || ""), prince = P.house === "caddoc" && heir.split(" ")[1] === r.name.split(" ")[0], to = prince ? `${heir.split(" ")[0]} ${r.name}` : `${r.sex === "f" ? "Lady" : "Lord"} ${r.name}`, fix = o => { for (const k in o) if (o[k] === was) o[k] = to; else if (typeof o[k] === "string" && o[k].includes(was)) o[k] = o[k].split(was).join(to); };
      P.name = to; P.sex = r.sex; P.headBorn = r.born; for (const b in (s.steel && s.steel.p) || {}) { const g = s.steel.p[b]; if (g.from && g.from.lord === was && g.from.at >= P.since - 1) { fix(g.from); (g.log || []).forEach(l => typeof l === "object" && fix(l)); } } if (s.steel && s.steel.ln) fix(s.steel.ln); for (const g of (s.grd && s.grd.list) || []) if (g.house === P.house && g.at >= P.since - 1) fix(g);
      chron(s, `The one in your cells isn't ${was}, who was dead by then. It's ${to}.`); continue; }
    if (q && q.dead && !r) { K.prisoners = K.prisoners.filter(x => x !== P); const t = `${P.name} died in your cells.`; say(s, t); chron(s, t); }
  }
};

/* ================= nobody shares a name, and no two hands hold one named weapon =================
   New people are named so it can't happen; this is for what an old save already has, and for whatever slips past. The one you know keeps the name.
   A stranger is simply somebody else; anybody you've dealt with keeps their own and is called the Younger or the Elder, and the Chronicle says so.
   A child keeps the name you gave them, whoever else has it */
const AGES = ["the Younger", "the Elder", "the Third"];
function called(s, x, to) {   // a new name, everywhere the old one was kept
  const p = x.p, was = p.name, name = was.includes(",") ? was.replace(/^[^,]+/, to) : to, W = [p], K = s.court || {}; for (const w of (K.wall || []).concat(K.wallC || [], s.legends || [], s.squires || [])) if (w !== p && B.bareName(w.name) === B.bareName(was) && B.everyone(s).some(y => y.p === w && B.sameOne(x, y))) W.push(w);
  if (x.house && s.realm) for (const f of s.realm.fallen || []) if (f.h === x.house) for (const q of f.ppl || []) if (q.name === was && q.born === p.born) W.push(q);
  for (const w of W) B.rename(w, w === p ? name : w.name.replace(B.bareName(was), B.bareName(to))); for (const w of W) { const g = w.f && s.fam && s.fam.p[w.f]; if (g) g.n = w.name; } const pg = (K.book || []).find(b => !b.end && b.name === was && W.some(w => w.id === b.id)); if (pg) pg.name = name; if (s.crew && s.crew[bare(was)] && !B.everyone(s).some(y => bare(y.p.name) === bare(was) && y.r === 3)) { s.crew[bare(name)] = s.crew[bare(was)]; delete s.crew[bare(was)]; }
}
B.oneName = function (s, tell) {
  if (!s || !s.hero || !s.court) return []; const by = new Map(), out = []; for (const x of B.everyone(s)) { const n = B.bareName(x.full || x.p.name); if (!/ /.test(n)) continue; const G = by.get(n) || []; if (!G.length) by.set(n, G); G.push(x); }
  for (const [n, G0] of by) { const G = G0.slice().sort((a, b) => (b.k === "child") - (a.k === "child") || a.r - b.r), kept = [G[0]]; for (const x of G.slice(1)) { if (x.k === "child" || kept.some(y => B.sameOne(x, y))) { kept.push(x); continue; }
    const was = x.p.name, plain = was.replace(/,.*$/, ""); let to = x.stranger ? B.unlike(s, plain, x.p.sex) : ""; const old = kept[0]; if (!to || to === plain) { const S = known(s), nick = C.NAMES.by.find(b => /^the /.test(b) && plain.endsWith(" " + b)), L = x.age != null && old.age != null && x.age > old.age ? [AGES[1], AGES[0], AGES[2]] : AGES; to = nick ? C.NAMES.by.filter(b => b !== nick && !/^of /.test(b)).map(b => plain.slice(0, -nick.length) + b).find(n => !S.has(B.bareName(n))) : L.map(a => `${plain} ${a}`).find(a => !S.has(B.bareName(a))) || `${plain} the Fourth`; }
    called(s, x, to); out.push({ k: x.k, was, to, st: x.stranger ? 1 : 0, by: old.k }); } }
  for (const o of out) if (!o.st) chron(s, `Two people answered to ${bare(o.was)}. The ${o.k} is called ${o.to} now.`);
  const T = out.filter(o => o.st); if (tell && T.length) chron(s, `Some people shared a name with somebody else, and don't now: ${T.map(o => `${o.was}, a ${o.k}, is ${o.to}`.replace(", a family,", ", of a great house,").replace("King's", "royal").replace(/ a (officer|agent)/, " an $1")).join("; ")}.`);
  return out;
};
const HAD = new WeakMap();   // who carried what the last time round; never saved, because a load settles it again
B.oneBlade = function (s, tell) {
  if (!s || !s.hero || !s.court) return []; const by = new Map(), out = [], hands = x => { const p = x.p; if (p.sword == null || x.k === "you") return null; return p.arms || B.armsOwn({ ...p, ...(x.k === "legend" ? B.legendLook(s, p) : {}), blade: null }); };
  const rank = x => !tell && x.k === "legend" ? 2.5 : x.r;   // a captain who has just earned a blade with a name finds another name, not the legend who's had theirs for years;
  const had = x => { const a = !tell && hands(x); return a && a.name && HAD.get(x.p) === a.name ? 0 : 1; };   // and whoever carried it last time this was asked keeps it from anybody new
  const all = B.everyone(s); for (const x of all.slice().sort((a, b) => (b.p.giftT != null) - (a.p.giftT != null) || had(a) - had(b) || rank(a) - rank(b))) { const a = hands(x); if (!a || !a.name) continue; HAD.set(x.p, a.name); const G = by.get(a.name) || []; if (G.some(y => B.sameOne(x, y))) { G.push(x); continue; } if (!G.length) { by.set(a.name, [x]); continue; }
    const n = B.armsNamed(a.name, z => by.has(z) || Object.keys(C.BLADES).some(b => B.bladeName(b) === z)), was = a.name; if (n === was) continue; x.p.arms = { ...a, name: n }; HAD.set(x.p, n); for (const y of all) if (y.p !== x.p && y.p.sword != null && B.sameOne(x, y)) { y.p.arms = { ...x.p.arms }; HAD.set(y.p, n); }   // an officer who's also waiting for a seat is one person, with one blade
     by.set(n, [x]); out.push({ k: x.k, n: x.p.name, was, to: n }); if (x.r <= 5 && s.court.wall.concat(s.court.wallC || []).includes(x.p)) { const l = (s.legends || []).find(l => l.id === x.p.poolId); if (l) l.arms = { ...x.p.arms }; }
    if (x.r <= 5 && (tell || x.r === 3)) chron(s, `Two people carried a blade called ${was}. ${bare(x.p.name)}'s is ${n}.`); }
  return out;
};
// a Halloran fights with a sword, so nobody calls one the Red Lance
B.swordName = function (s) { for (const l of s.legends || []) if (l.alive && HAL(l) && SPEAR.test(l.epithet || "")) { const was = l.epithet, to = was.replace(/spear|lance/i, "Blade"); l.epithet = to; for (const w of (s.court ? s.court.wall.concat(s.court.wallC || []) : [])) if (w.poolId === l.id && w.name.includes(was)) B.rename(w, w.name.replace(was, to)); if (l.name.includes(was)) B.rename(l, l.name.replace(was, to)); chron(s, `Nobody calls ${bare(l.name)} ${was} any more. A Halloran fights with a sword: it's ${to} now.`); } };
// (and on the first morning of a life too: people.js loads last, so this is after the whole realm has been named)
const _ng = B.newGame; B.newGame = function () { const s = _ng.apply(this, arguments); if (s && s.hero) B.oneOfEach(s); return s; };
B.oneOfEach = (s, tell) => { B.swordName(s); return B.oneName(s, tell).concat(B.oneBlade(s, tell)); };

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

/* ================= nobody goes without a word, and the word is written down =================
   s.crew: who was yours when we last looked, by post. When somebody isn't anywhere any more, the Chronicle has a line about it: the one you were
   told, or, if nobody told you anything, that they're gone. s.crew is only names, so an old save simply starts looking now */
const bare = B.bareName = n => String(n || "").replace(/,.*$/, "").replace(/^((Ser|Dame|Lord|Lady|King|Queen|Prince|Princess|Captain) )+/, "").trim(), POST = { w: "of the Pillars", c: "of your council", o: "an officer of yours", a: "in your pay", s: "your spouse" };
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
const _et = B.endTurn; B.endTurn = function (s) { B.sameFolk(s); B.whoLeft(s); const r = _et.apply(this, arguments); if (s.legends && s.realm && !s.dead && B.lordless) B.lordless(s); if (!s.dead) B.oneOfEach(s); B.whoLeft(s); return r; };
const _ch = B.choose; B.choose = function (s) { const r = _ch.apply(this, arguments); if (s && s.pending && s.pending.result) hear(s, String(s.pending.result)); if (s && s.crew) { if (s.legends && s.realm && !s.dead) B.lordless(s); if (!s.dead) B.oneOfEach(s); B.whoLeft(s); if (s.legends) B.legendsLeft(s); } return r; };
// a season stopped by a scene or a battle goes on from there, and Spring's new faces come in then
B.tidy = s => { if (s && s.hero && !s.dead && s.court && s.realm) B.oneOfEach(s); };
const _rl = B.release; B.release = function (s) { const r = _rl.apply(this, arguments); B.bladesHome(s); if (s.legends) B.legendsLeft(s); return r; };

if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
