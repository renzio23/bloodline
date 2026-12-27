/* v7.6.0 (Renzio, 25 Dec 2026: "should i not be able to name some of my lords siblings or children a seat on the council"): a chair for one of the family.
   A great house has the family it has always had (lore.js). A smaller lord who's sworn to you has a few people of their own now, written down once
   and kept: L.folk = [{ k, name, sex, born, die, r: child|sib|unc|old }], and they pass to the heir with the keep (world.js, heirOf).
   A councillor from a family carries rel: { n: the family's name, by: whose family it was, w: what they were to them, h: a great house } and the same
   lasting number (uid) as the person on the family's own page, so it's one person in both places. Lists are worked out, never rolled. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, cap, chance } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const NEED = 40, FREE = 20, GAIN = 10, LOSS = 15, MIND = 5;
C.KIN_CHAIR = { need: NEED, free: FREE, gain: GAIN, loss: LOSS, mind: MIND };
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^The /, "the "), HN = h => C.HOUSES[h].name, he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him";
const hash = str => { let a = 2166136261; for (const c of String(str)) { a ^= c.charCodeAt(0); a = Math.imul(a, 16777619); } a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995); return (a ^ a >>> 15) >>> 0; };
const age = (s, p) => B.ageNow(s, p.born), last = n => { const b = B.bareName(n || ""); return / /.test(b) && !/ (the|of) /i.test(b) ? b.split(" ").pop() : ""; };
const great = n => Object.keys(C.HOUSES).find(h => HN(h) === n), sur = L => L.house && !/ /.test(L.house) ? L.house : last(L.name);
// your own family sits as your family, and a great house's cousin is on the great house's page
const small = (s, L) => !!L && !L.kin && !L.head && !!sur(L) && !great(sur(L)) && !(s.house && s.house.name === sur(L));
const seats = s => Object.values((s.court && s.court.seats) || {}).filter(c => c && !c.companion);

B.atTable = (s, p) => p.uid != null && seats(s).some(c => c.uid === p.uid);   // sits on your council today, so nobody else marries them off, takes them for a debt or rounds them up

/* ---------- a lord's own people, written down once ---------- */
function fill(s, id, L, name) {
  if (!small(s, L) || L.folk) return; if (L.born == null) B.ageLord(s, id, L); const A = B.lordAge(s, L); if (A == null) return; const z = hash(`${id}|${L.born}|${L.sex}|folk`), F = L.folk = [];
  const add = (r, a, i) => { const q = hash(z + "|" + i), sex = q % 100 < 45 ? "f" : "m", N = C.NAMES[sex]; F.push({ k: i, name: name()(N[(q >>> 7) % N.length], sur(L), sex), sex, born: B.bornIn(s, a), die: 62 + (q >>> 11) % 20, r }); };
  if (A < 64 && z % 100 < 75) add("sib", Math.max(16, A - 1 - (z >>> 8) % 9), 1);
  if (A >= 37 && (z >>> 3) % 100 < 80) { const a = A - 21 - (z >>> 12) % Math.min(11, A - 36); add("child", a, 2); if (a > 18 && (z >>> 5) % 100 < 45) add("child", a - 1 - (z >>> 16) % 3, 3); }
}
B.folkFor = (s, id) => { const L = s.realm.hold[id].lord; if (!L) return; let nm = null; fill(s, id, L, () => nm || (nm = B.unlikeAll(s))); for (const p of L.folk || []) if (p.uid == null) B.uid(p); };   // v8.1.0: a friend's people, for when his lord wants one of them
B.folkSeason = function (s) {
  if (!s || !s.realm || !s.realm.hold || s.title < 4 || s.dead) return; const here = new Set(seats(s).map(c => c.uid)); let nm = null; const name = () => nm || (nm = B.unlikeAll(s));
  for (const id of B.sworn(s)) { const L = s.realm.hold[id].lord; fill(s, id, L, name); if (!L.folk) continue;
    if (s.season === 1) { L.folk = L.folk.filter(p => here.has(p.uid) || age(s, p) < p.die); const A = B.lordAge(s, L);
      if (A >= 38 && L.folk.length < 4 && !L.folk.some(p => !here.has(p.uid) && p.r === "child") && hash(`${id}|${s.year}|grown`) % 6 === 0) { const q = hash(`${id}|${s.year}|who`), sex = q % 2 ? "f" : "m", N = C.NAMES[sex]; L.folk.push({ k: 1 + Math.max(3, ...L.folk.map(p => p.k)), name: B.unlike(s, `${N[(q >>> 7) % N.length]} ${sur(L)}`, sex), sex, born: B.bornIn(s, 16), die: 62 + (q >>> 11) % 20, r: "child" }); } }
    for (const p of L.folk) if (p.uid == null) B.uid(p); }
  for (const h in C.HOUSES) for (const p of (s.realm.houses[h] || {}).fam || []) if (!p.dead && p.uid == null && /child|heir/.test(p.role) && age(s, p) >= 15) B.uid(p);
};
// the keep goes to a son or daughter: the old lord's children are the new one's brothers and sisters, and whoever has the keep was the eldest (world.js)
const NEXT = { child: "sib", sib: "unc", unc: "old" };
B.folkOn = (L, n) => { if (!L.folk) return; n.folk = L.folk.filter(p => NEXT[p.r]).map(p => ({ ...p, r: NEXT[p.r] })); const kids = n.folk.filter(p => p.r === "sib").map(p => p.born); if (kids.length && n.born >= Math.min(...kids)) n.born = Math.min(...kids) - 1; };

/* ---------- what somebody is to the head of the family ---------- */
const NTH = ["eldest", "second", "third", "fourth", "fifth", "sixth"], W = (p, m, f) => p.sex === "f" ? f : m;
const smallRel = (L, p) => p.r === "child" ? W(p, "younger son", "younger daughter") : p.r === "sib" ? `${p.born > L.born ? "younger" : "elder"} ${W(p, "brother", "sister")}` : p.r === "unc" ? W(p, "uncle", "aunt") : W(p, "great-uncle", "great-aunt");
function greatRel(F, hd, p) {
  if (!hd || p === hd) return p === hd ? "head" : "kin"; const ids = p.parent != null && hd.id != null, by = x => F.find(q => q.id != null && q.id === x), gap = p.born - hd.born;
  const kid = q => q !== hd && /child|heir|head/.test(q.role) && (ids && q.parent != null ? q.parent === hd.id : q.born - hd.born >= 16);
  if (ids ? p.parent === hd.id : gap >= 16) { const L = F.filter(q => q.sex === p.sex && kid(q)).sort((a, b) => a.born - b.born), i = L.indexOf(p); return `${L.length > 1 && NTH[i] ? NTH[i] + " " : ""}${W(p, "son", "daughter")}`; }
  if (ids) { const pa = by(p.parent); if (hd.parent != null && p.parent === hd.parent) return `${gap > 0 ? "younger" : "elder"} ${W(p, "brother", "sister")}`; if (pa && pa.parent === hd.id) return W(p, "grandson", "granddaughter"); if (pa && hd.parent != null && pa.parent === hd.parent) return W(p, "nephew", "niece"); const up = by(hd.parent); if (up && up.parent != null && up.parent === p.parent) return W(p, "uncle", "aunt"); return "cousin"; }
  return gap <= -16 ? W(p, "uncle", "aunt") : `${gap > 0 ? "younger" : "elder"} ${W(p, "brother", "sister")}`;
}
B.greatRel = greatRel;   // v7.10.0: the line (claim.js)
const titled = p => /^(Lord|Lady|King|Queen|Prince|Princess|Ser|Dame) /.test(p.name) ? p.name : `${W(p, "Lord", "Lady")} ${p.name}`, plain = p => titled(p).replace(/ "[^"]*"/, "");

/* ---------- the families ---------- */
const houseF = (s, h) => { const F = (s.realm.houses[h] || {}).fam || [], hd = B.houseHeadP(s, h), at = B.headSits(s, h), L = at && s.realm.hold[at].lord, st = B.houseStand(s, h); return { key: "h:" + h, h, n: HN(h), at: at || C.HOUSES[h].seat, prov: HD(C.HOUSES[h].seat).prov, hd, by: hd ? plain(hd) : `House ${HN(h)}`, L: st === "sworn" ? L : null, st, ppl: F, W: s.realm.houses[h] }; };
const keepF = (s, id) => { const L = s.realm.hold[id].lord; return { key: "l:" + id, id, n: sur(L), at: id, prov: HD(id).prov, by: plain(L), L, st: "sworn", ppl: L.folk || [] }; };
const op = F => F.L ? F.L.op : F.W ? F.W.op : 0, need = F => F.L ? NEED : F.st === "sworn" ? 0 : FREE;
const like = (F, d) => { if (F.L) F.L.op = clamp((F.L.op || 0) + d, 0, 100); else if (F.W) F.W.op = clamp((F.W.op || 0) + d, -100, 100); };
const families = s => Object.keys(C.HOUSES).filter(h => s.realm.houses[h] && B.houseVoice(s, h) && !(s.title < 6 && B.crownHouse(s, h))).map(h => houseF(s, h)).concat(B.sworn(s).filter(id => s.realm.hold[id].lord.folk && small(s, s.realm.hold[id].lord)).map(id => keepF(s, id)));
const rising = (s, F) => F.id && (s.realm.hold[F.id].trouble || {}).kind === "rebel" || F.at && F.L && (s.realm.hold[F.at].trouble || {}).kind === "rebel";
const relOf = (F, p) => F.h ? greatRel(F.ppl, F.hd, p) : smallRel(F.L, p);
const no = (s, F) => F.W && F.W.war ? "at war with you" : rising(s, F) ? "in revolt against you" : F.h && B.headHeld(s, F.h) ? `${F.by} is your prisoner` : !(F.L && F.L.dominated) && op(F) < need(F) ? `opinion ${Math.round(op(F))}, needs ${need(F)}` : "";
// where that person is now, going by their number: whoever already works for you, is married to you or yours, or sits in your cells isn't at home to be asked
function away(s) {
  const all = B.everyone(s), at = new Map(); for (const x of all) if (x.p.uid != null && !/^(family|match|rider)/.test(x.k) && !(/^would-be/.test(x.k) && x.stranger)) at.set(x.p.uid, x.k);   /* v7.8.0: a ward who grew up in your hall and waits for a chair was asked for again as her sister's sister, and sat in two */ const D = s.dyn || {}, wed = new Set(), put = p => { if (p && typeof p === "object" && p.name) wed.add(B.bareName(p.name)); };
  put(s.intr && s.intr.spouse); for (const k of (D.kids || []).concat(D.sibs || [])) { put(k.spouse); put(k.betrothed); } return p => at.get(p.uid) || (wed.has(p.name) ? "family of yours" : "");
}
B.kinAway = away;
const free = (s, F, p, out) => p.uid != null && !p.dead && (!F.h || /child|heir/.test(p.role) && p !== F.hd && !p.kept && !p.withYou && !p.king && (!p.fate || p.fate === "free")) && age(s, p) >= 16 && age(s, p) < 66 && !out(p);

/* ---------- somebody, as they'd be at your table ---------- */
const TR = () => Object.keys(C.COUNCIL_TRAITS);
function made(s, F, p) {
  const z = hash(`${F.h || "small"}|${p.born}|${p.sex}|${p.id ?? p.k ?? ""}|seat`), t = TR(), T = [t[z % t.length]]; if ((z >>> 6) % 2) { const b = t[(z >>> 9) % t.length]; if (!T.includes(b) && !(T.concat(b).includes("honest") && T.concat(b).includes("greedy"))) T.push(b); }
  const was = p.sat || {}; return { skill: was.skill || clamp(2 + (z >>> 14) % 6 + (s.title >= 6 ? 1 : 0) - (age(s, p) < 20 ? 1 : 0), 1, 10), traits: (was.traits || T).slice(), known: (was.known || []).slice(), op: clamp(Math.round(50 + (F.L ? op(F) - 50 : op(F) / 2) * 0.3), 40, 65), z };
}
const wage = (s, k) => Math.round((10 + k * 6) * (s.title >= 6 ? 2 : 1));
const card = (s, F, p) => { const m = made(s, F, p), rel = relOf(F, p); return { id: "rel:" + p.uid, hid: m.z % 1e6, name: p.name, sex: p.sex, age: age(s, p), skill: m.skill, traits: m.traits, known: m.known, op: m.op, rel, src: `${rel} of ${F.by}`, wage: wage(s, m.skill), heir: p.role === "heir" ? 1 : 0, fam: F.n }; };
/* whose family one of your people is, by the record and never by the sound of their name: the same lasting number as somebody on a family's own page, a lord's
   child sent to be a Pillar, a councillor who came as one, or a famous knight whose house the story gives (v7.6.0, the director: a Pillar is a place too) */
const famOf = (s, c) => { if (!c) return ""; if (c.rel) return c.rel.n; if (c.uid != null) { const q = B.kinFamily(s, { uid: c.uid, rel: 1 }); if (q) return q.F.n; } if (c.fromLord) { const r = s.realm.hold[c.fromLord], L = r && r.lord; return c.fam || (L ? sur(L) : ""); } const q = c.from ? c : c.sqId != null && (s.squires || []).find(q => q.id === c.sqId), of = q && typeof q.from === "string" ? q.from.split(":") : [], L = of[0] === "lord" && (s.realm.hold[of[1]] || {}).lord; if (of[0] === "house" && C.HOUSES[of[1]]) return HN(of[1]); if (L && sur(L) === last(q.name)) return sur(L); const g = c.legend != null && (s.legends || []).find(l => l.id === c.legend || l.key === c.legend || l.id === c.poolId), d = g && (C.LEGENDS || []).find(d => d.id === g.key); if (g && g.halloran) return "Halloran"; return d ? d.from === "minor" ? d.banner : last(d.name) === (C.HOUSES[d.house] || {}).name ? last(d.name) : "" : ""; };
B.kinName = famOf;
// two places for one family, two chairs or a chair and a Pillar, and whoever is proud or ambitious counts them. as: which kind of place it would be
B.kinJealous = (s, n, as = "chair") => !n || !s.realm || !s.court || !(seats(s).some(c => famOf(s, c) === n) || as === "chair" && (s.court.wall || []).some(w => famOf(s, w) === n)) ? [] : B.sworn(s).filter(id => { const L = s.realm.hold[id].lord; return sur(L) !== n && !L.kin && !L.dominated && (L.traits || []).some(t => t === "proud" || t === "ambitious"); });
/* every family in the realm you could ask, by region: who they'd send, and who won't send anybody and why. Looking changes nothing */
B.kinChairs = function (s) {
  if (!s.realm || !s.court || s.title < 4) return []; const out = away(s), P = {};
  for (const F of families(s)) { const why = no(s, F), ppl = why ? [] : F.ppl.filter(p => free(s, F, p, out)).sort((a, b) => a.born - b.born).map(p => card(s, F, p)), sit = seats(s).filter(c => c.rel && F.ppl.some(p => p.uid != null && p.uid === c.uid)).map(c => ({ name: c.name, seat: c.seat }));
    (P[F.prov] = P[F.prov] || []).push({ key: F.key, h: F.h || null, hold: F.id || null, n: F.n, by: F.by, at: F.at, op: Math.round(op(F)), why: why || (ppl.length || sit.length ? "" : "nobody of age to spare"), ppl, sit, minds: ppl.length ? B.kinJealous(s, F.n).length : 0 }); }
  return Object.keys(C.PROVINCES).filter(p => P[p]).map(p => ({ prov: p, name: C.PROVINCES[p].name, houses: P[p].sort((a, b) => !!b.h - !!a.h || b.op - a.op) }));
};
const seek = (s, cid) => { const u = +String(cid).slice(4); for (const F of families(s)) { const p = F.ppl.find(p => p.uid === u); if (p) return { F, p }; } return null; };
B.kinCard = (s, cid) => { const q = seek(s, cid); return q ? card(s, q.F, q.p) : null; };
// whose family a councillor is, today
B.kinFamily = function (s, c) {
  if (!c || !c.rel || c.uid == null || !s.realm) return null; for (const h in C.HOUSES) { const F = (s.realm.houses[h] || {}).fam || [], p = F.find(p => p.uid === c.uid); if (p) return { F: houseF(s, h), p }; }
  for (const id in s.realm.hold) { const L = s.realm.hold[id].lord, p = L && (L.folk || []).find(p => p.uid === c.uid); if (p) return { F: keepF(s, id), p }; } return null;
};
B.kinLine = (s, c) => { const q = B.kinFamily(s, c); return q && q.F.hd !== q.p ? `${relOf(q.F, q.p)} of ${q.F.by}` : c.rel ? `${c.rel.w} of ${c.rel.by}` : c.src; };
const holds = (s, q) => q && q.F.st !== "gone" && q.F.st !== "scattered", against = (s, q) => !!q && (q.F.h ? !!q.F.W.war || rising(s, q.F) : s.realm.hold[q.F.id].liege !== "you" || rising(s, q.F));
// what it costs to send one home, for the button that does it
B.kinSack = (s, c) => { const q = B.kinFamily(s, c); return !q || !holds(s, q) || against(s, q) ? null : { by: q.F.by, n: q.F.n, d: c.caught ? 5 : LOSS, jail: c.caught ? LOSS : LOSS * 2 }; };

/* ---------- given the chair, and taken out of it ---------- */
const keep = (c, p) => { p.sat = { skill: c.skill, traits: c.traits.slice(), known: (c.known || []).slice() }; };
const _ap = B.appoint; B.appoint = function (s, seat, cid) {
  if (!String(cid).startsWith("rel:")) return _ap.apply(this, arguments); const K = s.court; if (!K || !B.seatsFor(s).includes(seat)) return "No such seat."; if (K.seats[seat]) return "Dismiss whoever holds it first.";
  const q = seek(s, cid); if (!q) return "They're no longer there to ask."; const { F, p } = q, why = no(s, F); if (why) return `${F.by} won't send anybody: ${why}.`; if (!free(s, F, p, away(s))) return `${p.name} isn't free to come.`;
  const m = made(s, F, p), w = relOf(F, p), J = B.kinJealous(s, F.n), c = { id: K.next++, name: p.name, sex: p.sex, age: age(s, p), skill: m.skill, traits: m.traits, known: m.known, op: m.op, src: `${w} of ${F.by}`, auth: "ask", since: s.turn, stolen: 0, audited: -99, seat, rel: { n: F.n, by: F.by, w, ...(F.h ? { h: F.h } : {}) } };
  B.carry(p, c); keep(c, p); K.seats[seat] = c; like(F, GAIN); for (const id of J) { const L = s.realm.hold[id].lord; L.op = clamp(L.op - MIND, 0, 100); }
  chron(s, `Gave the ${B.seatName(s, seat)}'s chair to ${p.name}, ${w} of ${F.by}.`);
  return `${p.name} is your new ${B.seatName(s, seat)}. ${F.by} is honoured (+${GAIN})${F.L ? `, and won't lightly turn on you while ${he(p)} sits at your table` : ""}.${J.length ? ` That's two places for House ${F.n}. ${J.length} proud or ambitious lord${J.length > 1 ? "s have" : " has"} counted them (−${MIND}${J.length > 1 ? " each" : ""}).` : ""}`;
};
const _di = B.dismiss; B.dismiss = function (s, seat, jail) {
  const c = s.court && s.court.seats[seat], k = c && c.rel && B.kinSack(s, c), q = k && B.kinFamily(s, c), landed = c && c.uid != null && B.sworn(s).some(h => s.realm.hold[h].lord.uid === c.uid); if (q) keep(c, q.p); let t = _di.apply(this, arguments);
  if (k && (jail || !landed)) { const d = jail ? k.jail : k.d; like(q.F, -d); t += ` ${jail ? "" : `${cap(he(c))} goes home. `}${k.by} takes it personally (−${d}).`; } return t;
};

/* the same the other way about: a Pillar, when one of the family has a chair. Every road to an oath comes through here (swear, joinWall, a squire's knighting) */
B.kinSecond = (s, w, J) => { const n = famOf(s, w); J = J || B.kinJealous(s, n, "pillar"); if (!J.length) return ""; for (const id of J) { const L = s.realm.hold[id].lord; L.op = clamp(L.op - MIND, 0, 100); } return ` That's two places for House ${n}. ${J.length} proud or ambitious lord${J.length > 1 ? "s have" : " has"} counted them (−${MIND}${J.length > 1 ? " each" : ""}).`; };
B.kinWarn = (s, w) => { const n = famOf(s, w), J = B.kinJealous(s, n, "pillar"); return J.length ? `A second place for House ${n}: ${J.length} proud or ambitious lord${J.length > 1 ? "s" : ""} would mind (−${MIND}${J.length > 1 ? " each" : ""}).` : ""; };
const _sw = B.swear; B.swear = function (s, cid) { const K = s.court, w = K && (K.wallC || []).find(x => x.id === +cid), J = w ? B.kinJealous(s, famOf(s, w), "pillar") : [], t = _sw.apply(this, arguments); return w && K.wall.includes(w) ? t + B.kinSecond(s, w, J) : t; };

/* ---------- each season ---------- */
B.chairSeason = function (s) {
  B.folkSeason(s); B.oneChair(s); const K = s.court; if (!K || !s.realm || s.dead) return;
  for (const seat in K.seats) { const c = K.seats[seat]; if (!c || !c.rel) continue; const q = B.kinFamily(s, c), R = c.rel, go = t => { K.seats[seat] = null; say(s, `${t} The ${B.seatName(s, seat)}'s chair is empty.`); chron(s, t); };
    if (!q) { if (!R.lost) { R.lost = 1; c.op = clamp(c.op - LOSS, 0, 100); say(s, `${R.by}'s family has lost its keep. ${c.name} hasn't said a word at your table since (−${LOSS}).`); } continue; }
    const { F, p } = q; c.age = age(s, p); keep(c, p); if (!holds(s, q)) { if (!R.lost) { R.lost = 1; c.op = clamp(c.op - LOSS, 0, 100); say(s, `House ${F.n} has fallen. ${c.name} hasn't said a word at your table since (−${LOSS}).`); } continue; } delete R.lost;
    if (p.dead || !F.h && c.age >= p.die) { p.dead = 1; if (!F.h) F.L.folk = F.L.folk.filter(x => x !== p); go(`${c.name}, your ${B.seatName(s, seat)}, died, aged ${c.age}.`); continue; }
    if (p === F.hd) { like(F, GAIN); go(`${c.name} went home to be head of House ${F.n}, and remembers your table (+${GAIN}).`); continue; }
    R.by = F.by; R.w = relOf(F, p); c.src = `${R.w} of ${F.by}`;
    if (against(s, q)) { if (!R.torn) { R.torn = 1; if (!s.queue.includes("rel_torn")) s.queue.push("rel_torn"); } } else { if (R.torn === 1 || R.torn === 3) delete R.torn; if (F.L && F.L.op < 30) F.L.op = 30; }   // (as with a child among the Pillars: they rarely rise while one of theirs is with you)
  }
};
// v7.8.0: whoever was in two places in an older save, by their lasting number: off the waiting list once they've a chair, and one chair a person
B.oneChair = function (s) {
  const K = s.court, S = (K && K.seats) || {}, at = new Map(); if (!K) return;
  for (const seat in S) { const c = S[seat]; if (!c || c.companion || c.uid == null) continue; const o = at.get(c.uid); if (!o) { at.set(c.uid, seat); continue; } const go = S[o].rel ? o : seat; S[go] = null; if (go === o) at.set(c.uid, seat); say(s, `${c.name} has been doing two jobs at your table, and gives one back. The ${B.seatName(s, go)}'s chair is empty.`); }
  for (const k in K.cands || {}) if (Array.isArray(K.cands[k])) K.cands[k] = K.cands[k].filter(w => !(w && w.uid != null && at.has(w.uid)));
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead) B.chairSeason(s); return r; };
const _ld = B.load; B.load = function () { const s = _ld.apply(this, arguments); try { if (s && s.realm) B.folkSeason(s); } catch (e) { /* never breaks a load */ } return s; };
const _gl = B.grantLand; B.grantLand = function (s, id) { const at = () => s.realm && s.realm.hold[id] && s.realm.hold[id].lord, was = at(), r = _gl.apply(this, arguments); if (at() && at() !== was) B.folkSeason(s); return r; };   // (a "no" changes nothing)

/* ---------- when their family and you are on two sides ---------- */
const torn = s => { for (const k in (s.court || {}).seats || {}) { const c = s.court.seats[k]; if (c && c.rel && c.rel.torn === 1) { const q = B.kinFamily(s, c); if (q && against(s, q)) return { k, c, ...q }; } } return null; };
const odds = c => clamp(0.35 + c.op / 250 + (c.traits.includes("loyal") ? 0.2 : 0) - (c.traits.includes("ambitious") ? 0.15 : 0), 0.2, 0.9);
ev({ id: "rel_torn", valid: s => !!torn(s), title: s => `${torn(s).c.name}'s empty plate`,
  text: s => { const { c, k, F } = torn(s); return `${F.by} has turned against you, and your ${B.seatName(s, k)} is ${his(F.hd || F.L)} ${relOf(F, torn(s).p)}. ${c.name} came to council anyway. Nobody has sat next to ${him(c)}. "I'll do whatever you say," ${he(c)} says. "I'd just like it if you said it soon."`; },
  choices: s => { const x = torn(s); if (!x) return [{ t: "Go on", go: () => "" }]; const { c, F, k } = x, n = B.seatName(s, k).toLowerCase(), reb = !!rising(s, F), leaks = reb ? "the revolt grows by a tenth" : "renown −10", vac = (s2, y, t) => { s2.court.seats[y.k] = null; chron(s2, t, true); }; return [
    { t: `"Your chair's where it was."`, hint: `About ${Math.round(odds(c) * 100)}% ${he(c)} stays, and is yours for good (opinion +25). Otherwise ${he(c)} goes to ${his(c)} family with what ${he(c)}'s heard here: ${leaks}.`, go: s2 => { const y = torn(s2); y.c.rel.torn = 2; if (chance(s2, odds(y.c))) { y.c.op = clamp(y.c.op + 25, 0, 100); chron(s2, `${y.c.name} kept the ${B.seatName(s2, y.k)}'s chair, against ${his(y.c)} own family.`, true); return `${cap(he(y.c))} nods for rather a long time. Then ${he(y.c)} asks what was next on the list.`; } keep(y.c, y.p); vac(s2, y, `${y.c.name} left your council in the night, for ${his(y.c)} own family.`); const T = s2.realm.hold[y.F.at] && s2.realm.hold[y.F.at].trouble; if (rising(s2, y.F) && T && T.men) T.men = Math.round(T.men * 1.1); else s2.renown = Math.max(0, s2.renown - 10); return `In the morning the chair's pushed in, neatly, and the seal is on the table. ${cap(he(y.c))} took nothing. ${cap(he(y.c))} didn't need to. ${cap(he(y.c))} has a good memory.`; } },
    { t: `Send ${him(c)} home with an escort`, hint: `You'll need a new ${n}. ${F.by} thinks better of you (+10).`, go: s2 => { const y = torn(s2); keep(y.c, y.p); like(y.F, GAIN); vac(s2, y, `Sent ${y.c.name} home to ${y.F.by} with an escort.`); return `You send six riders and a good horse. ${cap(he(y.c))} looks back once, from the bridge, where everybody does.`; } },
    { t: `Put ${him(c)} in the cells`, hint: `You'll need a new ${n}. ${F.by} won't forgive it (−30), and nor will the realm (infamy +3). Ransom ${him(c)} from Court, or don't.`, go: s2 => { const y = torn(s2); keep(y.c, y.p); like(y.F, -30); s2.infamy = (s2.infamy || 0) + 3; vac(s2, y, `${y.c.name} went from your council to your cells, for ${his(y.c)} family's quarrel.`); B.addPrisoner(s2, { name: y.c.name, sex: y.c.sex, kind: "councillor", val: 120, ...(y.F.h ? { house: y.F.h } : {}) }, y.c); return `${cap(he(y.c))} asks if ${he(y.c)} can finish ${his(y.c)} notes first. You let ${him(y.c)}. They're very good notes.`; } }]; } });
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
