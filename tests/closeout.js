// v5.1.1 closeout: what a preview promises is what the order does. Run: node tests/closeout.js
const assert = require("node:assert/strict"), B = require("../engine"), P = require("../tools/play"), C = B._.C;
const clone = s => JSON.parse(JSON.stringify(s)), reload = s => B.load(B.serialize(s));
const fresh = () => { const s = B.newGame({ seed: 702, background: "acolyte", name: "Aster", start: "kess" }); P.resolvePending(s, true); s.title = 4; s.gold = 5000; s.food = 5000; s.queue = []; s.pending = null; return s; };
const pure = (s, f) => { const a = B.serialize(s), r = f(); assert(B.serialize(s) === a, "a preview changed the game"); return r; };

/* Their stores: the real number of seasons is always inside the range shown, whatever is done to them. */
const camp = (id, food) => { const s = fresh(); s.siege = { target: id, gar: 200, food, seasons: 0, levies: [], supply: "haul", burned: 0, night: 0 }; B.siegeInfo(s); return s; };
const real = s => { const c = clone(s), S = c.siege; let n = 0; while (S.food > 0) { B.siegeEat(c, S); n++; } return n; };
let seen = 0;
for (const id of Object.keys(fresh().realm.hold)) for (const food of [3, 5, 8]) for (const act of ["", "source", "granary", "assault"]) {
  const s = camp(id, food), S = s.siege;
  B.siegeEat(s, S); S.seasons++;
  if (S.food <= 1) continue;
  if (act === "source") S.src = "burned"; if (act === "granary") S.burned = 1; if (act === "assault") { B.siegeTake(s, S, 1); S.seasons++; }
  if (S.food <= 0) continue;
  for (const known of [0, 1]) {
    S.kn.food = known;
    const n = real(s), w = pure(s, () => B.siegeOutlook(s)).starve, note = `${id} ${food} ${act} known ${known}: ${n} not in ${w}`;
    assert(n >= w[0] && n <= w.at(-1), note);
    assert(!known || w.length === 1, note);
    assert(B.siegeInfo(s).foodTxt.includes(String(w[0])), note);
    assert.equal(real(reload(s)), n); seen++;
  }
}
{ const s = camp("ashford", 5), S = s.siege; delete S.eaten; S.seasons = 2; S.food = 3; assert(real(s) >= B.siegeOutlook(s).starve[0]); B.siegeEat(s, S); assert.equal(S.eaten, 3 * B.siegeDrain(s, S)); }   // a siege begun before v5.1.1
console.log(`Siege stores: ${seen} forecasts hold after burning, raids, assaults and reload`);

/* Surrender terms: the label and the settlement agree, at the caps too. */
const taken = (kind, seat, set = {}) => {
  const s = fresh(), id = Object.keys(s.realm.hold).find(k => k !== "kingsreach" && C.HOUSES[s.realm.hold[k].liege] && !!C.HOLDINGS[k].seat === seat && (seat ? !s.realm.hold[k].lord : s.realm.hold[k].lord));
  assert(id, "no holding to take"); const from = s.realm.hold[id].liege, ally = Object.keys(s.realm.hold).find(k => k !== id && s.realm.hold[k].lord && s.realm.hold[k].liege !== from);
  s.realm.hold[ally].liege = "you"; Object.assign(s.realm.hold[ally].lord, { op: 60, traits: [] });
  s.realm.houses[from].war = 1; Object.assign(s, set);
  s.siege = { target: id, gar: 200, food: 2, seasons: 1, levies: [], supply: "haul", burned: 0, night: 0 }; B.siegeInfo(s);
  s.pendingTerms = kind && { id, kind }; B.siegeFall(s, id, "terms");
  assert.equal(s.pending?.type, "fall"); return { s, id, ally };
};
let settled = 0;
for (const seat of [false, true]) for (const kind of ["generous", "hard", "yield", null]) {
  const { s, id, ally } = taken(kind, seat), base = taken(null, seat);
  for (const o of B.fallChoices(s)) { if (o.no) continue;
    const kept = /^Keeps your word/.test(o.desc), broken = /^Breaks your word/.test(o.desc), a = clone(s), b = clone(base.s);
    assert.equal(kept || broken, !!kind && kind !== "yield", `${kind} ${o.id}`);
    b.rng = a.rng; B.fallChoose(a, o.id); B.fallChoose(b, o.id);   // the same choice with no promise behind it
    const tag = `${seat ? "seat" : "keep"} ${kind} ${o.id}`, d = k => +(a[k] - b[k]).toFixed(6), op = x => x.realm.hold[ally].lord.op;
    assert.equal(d("renown"), kept ? 2 : 0, tag); assert.equal(d("infamy"), broken ? 8 : 0, tag); assert.equal(op(a) - op(b), broken ? -5 : 0, tag);
    assert(!a.pendingTerms, tag); settled++;
  }
}
console.log(`Surrender: ${settled} choices match their labels`);

/* Land, gifts and blades reach only people who are here, and every order checks again when it runs. */
const lineS = () => { const s = fresh(); for (const k of Object.keys(s.realm.hold).filter(k => k !== "kingsreach").slice(0, 4)) { s.realm.hold[k].liege = "you"; s.realm.hold[k].lord = null; }
  const kin = (id, o) => ({ id, born: s.turn - 80, alive: 1, name: "Ash" + id, sex: "m", ...o });
  Object.assign(s.dyn, { heir: 41, kids: [kin(41), kin(42), kin(43)], sibs: [kin(47, { sib: 1 }), kin(48, { sib: 1 })] });
  s.court.wall = [1, 2, 3].map(id => ({ id, name: "Ser W" + id, sex: "m", sword: 3, skill: 3, post: "yard", postSet: 1, bond: 50, con: "honourable" })); s.court.next = 9;
  const co = s.companies[0] || (s.companies.push({ id: 71, name: "Test Company", type: "levy", gear: 0, men: 40, xp: 0, own: 1, lts: [] }), s.companies[0]);
  co.captain = { id: 81, name: "Ser Cap", sex: "m", skill: 4, bond: 40, traits: [], ser: 1 }; co.lts = [];
  s.intr.spouse = { name: "Lady Mae", sex: "f", bond: 40, traits: [], house: null }; return s; };
const s = lineS(), keep = B.grantables(s)[0], enemy = Object.keys(s.realm.houses).find(h => B.houseHoldings(s, h).length), co = s.companies[0];
const ids = () => B.grantees(s).map(g => g.id), blade = Object.keys(s.crown.blades)[0]; s.crown.blades[blade].at = "you"; s.hero.blade = null;
for (const w of ["kid:42", "wall:1", "sib:47", "cap:" + co.id]) assert(ids().includes(w), w);
assert(!ids().includes("kid:41"), "the heir is not granted away");
assert(B.takeCaptive(s, { kind: "kid", id: 42, house: enemy }) && B.takeCaptive(s, { kind: "wall", id: 1, house: enemy }) && B.takeCaptive(s, { kind: "cap", id: 81, house: enemy }) && B.takeCaptive(s, { kind: "spouse", id: 0, house: enemy }));
s.court.wall[1].away = 7;
const still = f => { const a = B.serialize(s); f(); assert.equal(B.serialize(s), a); };
for (const w of ["kid:42", "wall:1", "wall:2", "cap:" + co.id, "kid:41", "kid:999", ""]) { assert(!ids().includes(w), w); still(() => B.grantLand(s, keep, w)); assert.equal(B.landTerms(s, keep, w, true), null); }
still(() => { B.kitGift(s, "wall:1", "armour"); B.wallGift(s, 1); B.kitGift(s, "wall:2", "blade"); B.kitGift(s, "cap:" + co.id, "armour"); B.spouseGift(s, "fine"); B.giveBlade(s, blade, co.id); B.givePillar(s, blade, 1); B.givePillar(s, blade, 2); });
B.givePillar(s, blade, 3); s.court.wall[2].away = 7; { const a = s.crown.blades[blade].at; B.takeBlade(s, blade); assert.equal(s.crown.blades[blade].at, a); } s.court.wall[2].away = null; B.takeBlade(s, blade); assert.equal(s.crown.blades[blade].at, "you");
for (const c of [...s.held]) B.freeCaptive(s, c); s.court.wall[1].away = null;
for (const w of ["kid:42", "wall:1", "wall:2", "sib:47", "cap:" + co.id]) { assert(ids().includes(w), w);   // home again: each grant matches its preview, once
  const t = pure(s, () => B.landTerms(s, keep, w, true)), a = reload(s); B.grantLand(a, keep, w); assert(a.realm.hold[keep].lord, w); assert.equal(B.landYield(a).net, t.after.net, w); assert.equal(a.realm.hold[keep].levy, t.after.local, w);
  const once = B.serialize(a); B.grantLand(a, keep, w); assert.equal(B.serialize(a), once); }
{ const before = B.wallById(s, 1), a = clone(s); a.court.wall.forEach(w => { w.postSet = 0; }); B.arrangePosts(a); const guard = B.onPost(a, "you")[0]; B.grantLand(a, keep, "wall:" + guard.id); assert(B.onPost(a, "you").length, "another Pillar takes the post at once"); assert(before); }
{ const a = clone(s); a.realm.hold[keep].cast = { name: "Ser Cast", skill: 3, ser: 1, bond: 60 }; const c = "cst:" + keep; if (B.grantees(a).some(g => g.id === c)) { a.realm.hold[keep].cast = null; const x = B.serialize(a); B.grantLand(a, keep, c); assert.equal(B.serialize(a), x); } }   // the castellan died between the choice and the seal
console.log("Grants, gifts and blades: held, away, stale and repeated orders refused");

/* A keep from an old save has no prosperity counted yet: it is 50, not nothing. */
{ const s = fresh(), id = B.seatOf(s) || Object.keys(s.realm.hold)[0]; Object.assign(s.realm.hold[id], { liege: "you", lord: null }); delete s.realm.hold[id].pros; s.realm.seat = s.realm.seat || id;
  const seat = B.seatOf(s); if (seat) { delete s.realm.hold[seat].pros; const a = B.serialize(s); B.estate(s, seat, "hall"); assert.equal(B.serialize(s), a, "the ancestral hall needs 70 prosperity"); s.realm.hold[seat].pros = 70; assert(B.estate(s, seat, "hall")); } }
console.log("Uncounted prosperity reads as 50");

/* Captives: one homecoming, whoever sets out for them. */
{ const s = lineS(), W = s.realm.houses, enemy = Object.keys(W).find(h => B.houseHoldings(s, h).length > 1); s.gold = 9000;
  s.intr.agents = [1, 2].map(id => ({ id, name: "Agent " + id, kind: "spy", skill: 6, sex: "f", loyal: 80, done: 0, cover: "a pedlar" })); s.intr.nid = 50;
  assert(B.takeCaptive(s, { kind: "kid", id: 42, house: enemy })); const c = s.held[0], key = B.missionTargets(s, "rescue")[0].key;
  for (const id of [1, 2]) assert(B.sendMission(s, "rescue", "ag:" + id, key), "sent"); assert.equal(s.intr.missions.length, 2);
  const x = reload(s), k = () => x.dyn.kids.find(k => k.id === 42), paid = x.gold - B.ransomCost(x, x.held[0]);
  assert(B.ransom(x, c.id)); assert.equal(x.gold, paid); assert(!k().held); const love = k().love;
  for (let i = 0; i < 4; i++) { const g = x.gold; assert.equal(B.ransom(x, c.id), ""); assert.equal(B.exchangeCaptive(x, c.id, 1), ""); assert.equal(x.gold, g); }
  const op = W[enemy].op; for (const m of x.intr.missions) m.left = 1; const op0 = x.realm.houses[enemy].op, war = x.realm.houses[enemy].war;
  B.intrigueSeason(x); assert.equal(x.intr.missions.length, 0); assert(x.intr.agents.every(a => !a.away) && x.intr.agents.length === 2, "both come home from an empty cell");
  assert.equal(k().love, love); assert.equal(x.realm.houses[enemy].war, war);
  const y = reload(s); for (const h of B.houseHoldings(y, enemy)) y.realm.hold[h].liege = "you"; const g = y.gold;   // the captor has no keep left
  assert.equal(B.ransom(y, c.id), ""); assert.deepEqual(B.exchangeOffers(y, c.id), []); assert.equal(B.missionTargets(y, "rescue").length, 0); assert.equal(y.gold, g); }
console.log("Captives: paid once, rescuers turned back, a captor without a keep can't be paid");
