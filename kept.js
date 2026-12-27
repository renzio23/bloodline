/* v5.2.1: a child kept for a debt, and the promises that come with one.
   Keeping a pledged child said two things: they grow up yours, and their house never goes to war with you while you both live.
   Both are true now. BL.bound(s, h) is asked everywhere a house can choose a war (realm, world, crown, kingeye, rule, sources,
   fealty, debts), so the promise holds in every one of them. You can still march on them: then the child has a choice to make.
   They live in your household and grow: a shield, a desk or a place at the family table; a marriage into your line; a claim on
   their own family's seat. It ends when they die, leave, or the ruler who kept them does and the heir lets them go.
   State: the s.debts.raised entry with kept:1 = { name, born, sex, h, by, at, owed, bond, path, sq, wed, post, torn, sided, claim,
   seat, over }. Everything but name, born, sex, h and kept is optional: 5.2.0 saves have only those. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^the /, "The "), HN = h => C.HOUSES[h].name;
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him";
const bare = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady|King|Queen|Prince|Princess) /, "").replace(/,.*$/, ""), first = n => B.given(n);
const list = s => ((s.debts && s.debts.raised) || []).filter(c => c.kept && c.h && C.HOUSES[c.h]);
const kinOf = (s, c) => { const W = s.realm && s.realm.houses[c.h]; return ((W && W.fam) || []).find(p => p.name === c.name && p.born === c.born) || null; };
const lives = (s, c) => { const p = kinOf(s, c); return !!p && !p.dead; };
const age = (s, c) => B.ageNow(s, c.born), heart = c => c.bond ?? 35, warm = (c, n) => { c.bond = clamp(heart(c) + n, 0, 100); };
const W = (s, c) => s.realm.houses[c.h], hop = (s, c, n) => { W(s, c).op = clamp(W(s, c).op + n, -100, 100); };
const landed = (s, c) => Object.values(s.realm.hold).some(r => r.liege === "you" && r.lord && bare(r.lord.name) === c.name);
const home = c => !c.over && !c.seat, hist = (s, c, t) => { if (B.houseHist) B.houseHist(s, c.h, t); };
const spouseHere = (s, c) => !!c.wed && !!(s.intr && s.intr.spouse && s.intr.spouse.name === c.name || (s.dyn && s.dyn.kids.concat(s.dyn.sibs || []).some(k => k.alive && k.spouse && k.spouse.name === c.name)));

/* ================= the promise ================= */
// Their house won't go to war with you: while they and the ruler who kept them live, or for as long as they're married into yours.
B.boundBy = (s, h) => s.realm && list(s).find(c => c.h === h && !c.over && lives(s, c) && ((c.by || s.hero.name) === s.hero.name || spouseHere(s, c))) || null;
B.bound = (s, h) => !!B.boundBy(s, h);
B.boundText = (s, h) => { const c = B.boundBy(s, h); return !c ? "" : c.seat ? `${C.HOUSES[h].head} has every reason to go to war with you, and won't.` : `House ${HN(h)} would ride for this, if ${c.name} weren't at your table.`; };

/* ================= where they are ================= */
B.keptPlace = function (s, c) {
  if (!home(c)) return null; const me = p => p && bare(p.name) === c.name, hit = (p, t, more) => ({ p, t, ...more });
  const q = c.sq && (s.squires || []).find(q => q.id === c.sq); if (q && !q.done) return hit(q, "Squire", { squire: 1 });
  for (const co of s.companies || []) { if (me(co.captain)) return hit(co.captain, `Captain of ${co.name}`); const l = (co.lts || []).find(me); if (l) return hit(l, `Lieutenant of ${co.name}`); }
  const v = ((s.realm && s.realm.standouts) || []).find(me); if (v) return hit(v, "Waiting for a command");
  const K = s.court; if (K) {
    const w = K.wall.find(me); if (w) return hit(w, "One of your Pillars");
    for (const k in K.seats) if (me(K.seats[k])) return hit(K.seats[k], `Your ${B.seatName(s, k)}`);
    for (const k in K.cands) if ((K.cands[k] || []).some(me)) return hit(K.cands[k].find(me), `Hopes to be your ${B.seatName(s, k)}`);
  }
  for (const id in s.realm.hold) { const r = s.realm.hold[id]; if (r.liege === "you" && me(r.lord)) return hit(r.lord, `Lord of ${hm(id)}`.replace("Lord", c.sex === "f" ? "Lady" : "Lord")); if (r.liege === "you" && me(r.cast)) return hit(r.cast, `Castellan of ${hm(id)}`); }
  return null;
};
B.keptHeart = c => { const b = heart(c); return b >= 75 ? "Calls this home, and means it" : b >= 55 ? "Fond of you" : b >= 35 ? "Polite, and counting the years" : "Hasn't forgiven you"; };
B.keptLine = function (s, c) {
  if (c.over) return ""; const at = B.keptPlace(s, c), a = age(s, c);
  return at ? at.t : spouseHere(s, c) ? "Married into your family" : a < 16 ? ({ letters: "Learning with your clerks", table: "Eats at the family table" }[c.path] || (a < 9 ? "Under everyone's feet" : "Lives in your hall")) : "Lives in your hall";
};
B.keptKin = s => s.realm ? list(s).filter(c => home(c) && lives(s, c)) : [];
B.keptOf = (s, h, name) => list(s).find(c => c.h === h && c.name === name) || null;

/* ================= what they can become ================= */
// one person, one number: whoever they become is still their family's child (v8.2.0)
const same = (s, c) => { const p = kinOf(s, c); if (p) c.uid = B.uid(p); return c; };
const swordOf = (s, c) => Object.assign(B.newCaptain(s, { traits: 0, bond: Math.max(40, heart(c)), skill: 3 + (c.born % 3) }), { name: c.name, sex: c.sex, age: age(s, c), sword: 2, from: "your own hall" }, B.carry(same(s, c), {}));
function toSquire(s, c) {
  const q = { id: (s.sqN = (s.sqN || 0) + 1), name: c.name, sex: c.sex, born: c.born, rank: 0.3, habits: [], knight: null, deed: 0, from: "house:" + c.h, heir: (kinOf(s, c) || {}).role === "heir", ward: 1, kept: 1 }; if (kinOf(s, c)) B.link(s, kinOf(s, c), q);
  B.sqTalent(s, q); (s.squires = s.squires || []).push(q); c.sq = q.id;
}
const deskFor = s => ["treasurer", "scholar", "spymaster", "hand"].filter(k => B.seatsFor(s).includes(k)).sort((a, b) => !!s.court.seats[a] - !!s.court.seats[b])[0] || null;
function toDesk(s, c) {
  const k = s.court && deskFor(s); if (!k) return ""; const K = s.court;
  const o = { id: K.next++, name: c.name, sex: c.sex, age: age(s, c), skill: clamp(5 + (c.born % 4), 2, 10), traits: ["loyal"], known: ["loyal"], op: Math.max(50, heart(c)), src: "raised in your own hall", auth: "ask", since: s.turn, stolen: 0, audited: -99, seat: k }; B.carry(same(s, c), o);
  if (!K.seats[k]) { K.seats[k] = o; return `${c.name} takes the ${B.seatName(s, k)}'s chair.`; }
  K.cands[k] = [o].concat(K.cands[k] || []); return `${c.name} waits at court for the ${B.seatName(s, k)}'s chair.`;
}
B.keptMatches = (s, c) => home(c) && !c.wed && age(s, c) >= C.WED_AGE && s.dyn ? B.kids(s).filter(k => k.alive && !k.out && !k.spouse && !k.ward && !k.betrothed && !k.held && k.sex !== c.sex && B.kidAge(s, k) >= C.WED_AGE && Math.abs(B.kidAge(s, k) - age(s, c)) <= 18) : [];
B.keptWed = function (s, name, h, kid) {
  const c = B.keptOf(s, h, name), k = c && B.keptMatches(s, c).find(k => k.id === +kid); if (!k) return "That match is off the table.";
  k.mx = null; k.spouse = { id: s.dyn.next++, name: c.name, sex: c.sex, age: age(s, c), house: c.h, traits: [X.pick(s, C.KID_SPOUSE_TRAITS)], skill: 4 + (c.born % 4), bond: clamp(heart(c), 25, 70), knows: 0, known: [], since: s.turn, focus: "court" };
  c.wed = k.id; const p = kinOf(s, c); if (p) p.wed = p.wed || "you"; warm(c, 15); hop(s, c, 20);
  const D = s.dyn; D.ties = D.ties || []; if (!D.ties.includes(c.h)) D.ties.push(c.h);
  chron(s, `${k.name} married ${c.name} of House ${HN(c.h)}, who grew up in the same hall.`, true); hist(s, c, `${c.name} married ${k.name} of ${B.heroName(s)}'s house.`); if (B.news) B.news(s, `${c.name}, once taken for a debt, marries ${k.name} of ${B.heroName(s)}'s house.`);
  return `No dowry changes hands. ${c.name} walks from one side of the hall to the other, and that's the whole journey. House ${HN(c.h)} is kin now, and their promise no longer ends with your life.`;
};
// Their own family's high seat. It takes gold and most of a year, and it can kill them.
B.keptClaimCost = (s, c) => Math.round((300 + B.houseStrength(s, c.h) * 0.06 + B.debtRents(s, { h: c.h }) * 0.8) / 50) * 50;
B.keptClaimOdds = function (s, c) { const p = kinOf(s, c); return clamp(0.3 + (p && p.role === "heir" ? 0.2 : 0) + (W(s, c).war ? 0.12 : 0) + (heart(c) - 40) / 300 + Math.min(0.2, B.yourStrength(s) / Math.max(1, B.houseStrength(s, c.h)) * 0.08), 0.1, 0.85); };
B.keptClaimWhy = function (s, c) {
  const p = kinOf(s, c); return landed(s, c) ? "They hold land from you now." : age(s, c) < C.ADULT ? "At sixteen." : c.wed ? "They're family here now." : !p || !/child|heir/.test(p.role) ? "They have no claim." : !B.houseHoldings(s, c.h).length ? (B.houseSworn(s, c.h) ? `House ${HN(c.h)} kneels to you already.` : `House ${HN(c.h)} has nothing left to rule.`) : B.crownHouse(s, c.h) ? "Their house wears the crown." : c.claim ? "" : heart(c) < 35 ? `${cap(he(c))} won't take a seat from your hand.` : s.gold < B.keptClaimCost(s, c) ? "Not enough gold." : ""; };
B.keptClaim = function (s, name, h) {
  const c = B.keptOf(s, h, name); if (!c || !home(c) || c.claim) return ""; const why = B.keptClaimWhy(s, c); if (why) return why;
  const cost = B.keptClaimCost(s, c); s.gold -= cost; c.claim = { ripe: s.turn + 3, cost };
  chron(s, `Paid for ${c.name}'s claim to House ${HN(h)}.`); return `${c.name} rides out before light with your gold and forty good men. You'll know within the year.`;
};
// Somewhere to serve, whenever you decide: a sword among your likely officers, or a chair at the council
B.keptPosts = (s, c) => home(c) && age(s, c) >= C.ADULT && !B.keptPlace(s, c) && !c.claim ? [["sword", "A place among my officers", "They join your likely officers, and you choose where they serve."]].concat(s.court && deskFor(s) ? [["letters", "A chair at my council", s.court.seats[deskFor(s)] ? `They'll wait for the ${B.seatName(s, deskFor(s))}'s seat.` : `${B.seatName(s, deskFor(s))}: the seat is empty.`]] : []) : [];
B.keptPost = function (s, name, h, k) {
  const c = B.keptOf(s, h, name); if (!c || !B.keptPosts(s, c).some(p => p[0] === k)) return ""; c.path = k; c.grown = 1; warm(c, 3);
  if (k === "letters") return toDesk(s, c); s.realm.standouts.push(swordOf(s, c)); return `${c.name} is among your likely officers. Give ${him(c)} a company on the Army tab.`;
};
B.keptHome = function (s, name, h) {
  const c = B.keptOf(s, h, name); if (!c || !home(c)) return ""; if (c.wed) return "They're married into your house. This is home."; if (landed(s, c)) return "They have land of their own from you, and people on it. They won't leave.";
  leave(s, c, "home"); hop(s, c, 25); if (B.houseVoice(s, h)) chron(s, `Sent ${c.name} home to House ${HN(h)}.`, true);
  return `You give ${c.name} a horse, and the one chest ${he(c)} came with. ${heart(c) >= 55 ? `${cap(he(c))} gets as far as the gate, comes back, and holds on to you longer than either of you expected.` : `${cap(he(c))} doesn't look back, and you watch to make sure.`} House ${HN(h)} thinks better of you (+25). Nothing holds them to peace now but manners.`;
};
// They stop being anyone's officer, squire or councillor here
function leave(s, c, how) {
  c.over = how; const at = B.keptPlace(s, { ...c, over: 0 }), me = p => p && bare(p.name) === c.name; const p = kinOf(s, c); if (p) delete p.kept;
  if (!at || how === "dead") return; const q = (s.squires || []).find(q => q.id === c.sq); if (q) q.done = 1;
  for (const co of s.companies) { if (me(co.captain)) { co.captain = null; co.raise = 1; } if (co.lts) co.lts = co.lts.filter(l => !me(l)); }
  s.realm.standouts = s.realm.standouts.filter(v => !me(v));
  if (s.court) { s.court.wall = s.court.wall.filter(w => !me(w)); for (const k in s.court.seats) if (me(s.court.seats[k])) s.court.seats[k] = null; for (const k in s.court.cands) s.court.cands[k] = (s.court.cands[k] || []).filter(x => !me(x)); }
  for (const id in s.realm.hold) { const r = s.realm.hold[id]; if (r.liege === "you" && me(r.cast)) r.cast = null; }
}
const seatThem = (s, c) => { const F = W(s, c).fam || [], old = F.find(p => p.role === "head" && !p.dead), p = kinOf(s, c); if (old && old !== p) old.role = "elder"; if (p) p.role = "head"; const n = B.nextKin(F, p); if (n && n !== p) n.role = "heir"; C.HOUSES[c.h].head = `${c.sex === "f" ? "Lady" : "Lord"} ${c.name}`; return old; };

/* ================= the season ================= */
// 5.2.0 forgot a child kept within a year of the loan. The chronicle remembers.
function recall(s) {
  const K = s.debts; if (K.recalled) return; K.recalled = 1;
  for (const e of s.chronicle || []) { const m = /^Kept (.+) of House (.+) for an unpaid debt\.$/.exec(e.t || ""); if (!m) continue; const h = Object.keys(C.HOUSES).find(h => HN(h) === m[2]), p = h && ((s.realm.houses[h].fam) || []).find(p => p.name === m[1] && !p.dead); if (!p) continue;
    const old = K.raised.find(c => c.h === h && c.name === p.name && c.born === p.born); if (old) old.kept = 1; else K.raised.push({ name: p.name, born: p.born, sex: p.sex, h, kept: 1, by: s.hero.name, at: e.n }); }
}
const DIED = /\b(fell|died|killed|dead|did not come back|executed)\b/;
function death(s, c) { const p = kinOf(s, c), want = c.name, hit = (s.chronicle || []).slice(-40).find(e => e.n >= s.turn - 1 && e.t.includes(want) && DIED.test(e.t)); if (hit && p && !p.dead) { p.dead = 1; c.post = null; } return hit; }
function keptSeason(s) {
  const K = s.debts; if (!K) return; recall(s);
  for (const c of list(s)) {
    if (c.over) continue; if (c.by == null) c.by = s.hero.name; const p = kinOf(s, c); if (p) p.kept = 1;
    const at = B.keptPlace(s, c); if (c.post && !at && home(c)) death(s, c); c.post = at ? 1 : 0;
    if (!lives(s, c)) {
      const was = B.boundBy(s, c.h), here = home(c); c.over = "dead"; if (!here) continue;
      if (c.claim) { c.claim = null; }
      hop(s, c, -20); say(s, `${c.name} is dead, and House ${HN(c.h)} sends for the body. ${was ? "Nothing keeps them from your walls now." : "They blame you for that too."} (Opinion −20.)`); hist(s, c, `${c.name} died in ${B.heroName(s)}'s keeping.`); continue;
    }
    if (c.seat) continue;
    if (p.role === "head") { if (!asked(s, "kept_seat", c)) push(s, "kept_seat", c); continue; }   // the family's seat has come to them
    const a = age(s, c); if (heart(c) < 85) warm(c, a < 16 ? 0.8 : 0.25);
    if (c.claim) { if (s.turn >= c.claim.ripe) claimSeason(s, c); continue; }
    if (c.sq && !at) { const q = (s.squires || []).find(q => q.id === c.sq); if (q && q.done) c.grown = 1; if (q && q.done && (s.chronicle || []).slice(-60).some(e => e.t === `Knighted ${c.name} and sent them home.`)) { leave(s, c, "home"); hop(s, c, 10); say(s, `${c.name} has gone home to House ${HN(c.h)} with your knighthood. The promise went with ${him(c)}.`); continue; } }
    if (c.path === "letters" && a >= 16 && !at && !spouseHere(s, c)) toDesk(s, c);
    if (W(s, c).war) { if (!c.torn && a >= 10 && !asked(s, "kept_torn", c)) push(s, "kept_torn", c); } else { if (c.torn) c.torn = 0; if (c.sided) c.sided = 0; }
    if (s.queue.some(x => /^kept_/.test(x))) continue;
    if (!c.path && a >= 9 && a < 16) push(s, "kept_place", c);
    else if (a >= 16 && !c.grown && !at && !spouseHere(s, c)) push(s, "kept_grown", c);
  }
}
function claimSeason(s, c) {
  const ok = chance(s, B.keptClaimOdds(s, c)); c.claim = null;
  if (ok) { const old = seatThem(s, c), w = W(s, c); leave(s, { ...c }, "seat"); c.seat = 1; c.post = 0; const p = kinOf(s, c); if (p) p.kept = 1; if (w.war) B.endWar(w); w.truce = Math.max(w.truce || 0, s.turn + 8); w.op = Math.max(w.op, 70);
    chron(s, `Put ${c.name} in the high seat of House ${HN(c.h)}.`, true); hist(s, c, `${c.name} took the seat with ${B.heroName(s)}'s gold.`); if (B.news) B.news(s, `${c.name} rules House ${HN(c.h)}. The gold came from ${B.heroName(s)}.`);
    say(s, `${c.name} sits in ${hm(C.HOUSES[c.h].seat)}. ${old ? `${old.name} has been given a warm room with no stairs to climb, and no visitors. ` : ""}The first letter under the new seal is to you, in the hand your own clerks taught ${him(c)}.`); return; }
  hop(s, c, -25);
  if (chance(s, 0.35)) { const p = kinOf(s, c); if (p) p.dead = 1; c.over = "dead"; leave(s, c, "dead"); chron(s, `${c.name} died claiming the seat of House ${HN(c.h)}.`, true); hist(s, c, `${c.name} came for the seat with ${B.heroName(s)}'s gold, and died in the yard.`); say(s, `${c.name} got as far as the yard. House ${HN(c.h)} sends you the horse. Nothing holds them to peace now. (Opinion −25.)`); }
  else { warm(c, 5); say(s, `${c.name} comes back with eleven of the forty, and won't talk about it until the wine. House ${HN(c.h)} knows who paid. (Opinion −25.)`); }
}
const key = c => `${c.h}:${c.born}:${c.name.replace(/ /g, "_")}`, push = (s, ev, c) => s.queue.push(`${ev}:${key(c)}`), asked = (s, ev, c) => s.queue.includes(`${ev}:${key(c)}`);
const _rs = B.realmSeason;
B.realmSeason = function (s) { _rs.apply(this, arguments); if (s.realm && s.debts && !s.dead) keptSeason(s); };
// Someone who grew up inside those walls is showing you where they're thin
const _def = B.defenders;
B.defenders = function (s, id) { const d = _def(s, id), r = s.realm.hold[id]; if (r && C.HOUSES[r.liege] && list(s).some(c => c.sided && c.h === r.liege && !c.over)) { d.gar = Math.max(20, Math.round(d.gar * 0.8)); d.told = 1; } return d; };
const _os = B.onSucceed;
B.onSucceed = function (s, lines) { if (_os) _os.apply(this, arguments); if (!s.realm) return; const c = B.keptKin(s).find(c => c.by && c.by !== s.hero.name && !spouseHere(s, c)); if (c) push(s, "kept_heir", c); };

/* ================= the scenes ================= */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const ME = s => { const [h, born, name] = s.evArg || [], c = name && B.keptOf(s, h, name.replace(/_/g, " ")); return c && c.born === +born && !c.over && lives(s, c) ? c : null; };
ev({ id: "kept_place", valid: s => { const c = ME(s); return !!c && home(c) && !c.path && age(s, c) < 16; }, title: s => `What is ${first(ME(s).name)} to be?`,
  text: s => { const c = ME(s); return `${c.name} is ${age(s, c)}, and has been found asleep in the hayloft, the armoury and, once, the oven. "It isn't bad behaviour," says your steward. "It's nothing to do." The whole household has an opinion about what a child taken for a debt should be taught.`; },
  choices: [
    { t: "Give them a shield to carry", hint: "They join your squires, on top of the ones you already keep.", go: s => { const c = ME(s); c.path = "sword"; warm(c, 6); toSquire(s, c); return `${cap(he(c))} drops it twice on the way across the yard, and won't let anyone help. Put ${him(c)} with a knight on the Army tab.`; } },
    { t: "Put them with the clerks", hint: "At sixteen they'll be ready for a chair at your council.", go: s => { const c = ME(s); c.path = "letters"; warm(c, 4); return `Within a month the cellar accounts are in ${his(c)} hand, and for the first time they add up.`; } },
    { t: "Sit them at the family table", hint: "No trade, and no use to you. They'll love you for it.", go: s => { const c = ME(s); c.path = "table"; warm(c, 20); return `A chair is found, and a cushion for the chair. ${first(c.name)} watches how everyone holds a knife, and then does it the same way.`; } }] });
ev({ id: "kept_grown", valid: s => { const c = ME(s); return !!c && home(c) && !c.grown && age(s, c) >= 16; }, title: s => `${first(ME(s).name)} is grown`,
  text: s => { const c = ME(s); return `${c.name} is ${age(s, c)}. ${heart(c) >= 55 ? `"I keep being asked whose I am," ${he(c)} says. "I'd like to have something to tell them."` : `"I'm old enough to be told what I'm for," ${he(c)} says, and it isn't rude, quite.`} By law ${he(c)} could ride home tomorrow and nobody would stop ${him(c)} but you.`; },
  choices: s => { const c = ME(s); if (!c) return [{ t: "Not now", go: () => "" }]; const done = f => s2 => { const x = ME(s2); x.grown = 1; return f(s2, x); };
    return [{ t: "A sword, and a place among my officers", hint: "You'll find them among your likely officers, and choose where they serve.", go: done((s2, x) => { x.path = "sword"; warm(x, 5); s2.realm.standouts.push(swordOf(s2, x)); return `${cap(he(x))} tests the edge, and then the balance, as if you might have forgotten to.`; }) },
      ...(s.court && deskFor(s) ? [{ t: "A chair at my council", hint: s.court.seats[deskFor(s)] ? `They'll wait for the ${B.seatName(s, deskFor(s))}'s seat.` : `${B.seatName(s, deskFor(s))}: the seat is empty.`, go: done((s2, x) => { x.path = "letters"; return `${toDesk(s2, x)} The others stop talking when ${he(x)} comes in, and then, after a week, they don't.`; }) }] : []),
      ...B.keptMatches(s, c).slice(0, 2).map(k => ({ t: `A marriage, to ${k.name}`, hint: "Into your family, for life. Their house's promise will outlive you.", go: done((s2, x) => B.keptWed(s2, x.name, x.h, k.id)) })),
      { t: "Nothing yet. You live here", hint: "There's a page for them under your family, whenever you decide.", go: done((s2, x) => { warm(x, 6); return `"All right," ${he(x)} says, and goes to see what's for supper.`; }) },
      { t: "Go home", hint: `House ${HN(c.h)} will thank you, and nothing will bind them after.`, go: done((s2, x) => B.keptHome(s2, x.name, x.h)) }]; } });
B.keptRideOdds = c => clamp((heart(c) - 25) / 60, 0.05, 0.95);
ev({ id: "kept_torn", valid: s => { const c = ME(s); return !!c && home(c) && !c.torn && !!W(s, c).war; }, title: s => `${first(ME(s).name)} at the map table`,
  text: s => { const c = ME(s); return `You're at war with House ${HN(c.h)}. Everyone has gone to bed except ${c.name}, who is standing over the map with one finger on ${hm(C.HOUSES[c.h].seat)}. "My window was on this side," ${he(c)} says. "You could see the road from it."`; },
  choices: s => { const c = ME(s); if (!c) return [{ t: "Not now", go: () => "" }]; const o = B.keptRideOdds(c), set = f => (s2, h) => { const x = ME(s2); x.torn = s2.turn; return f(s2, x, h); };
    return [...(age(s, c) >= 14 ? [{ t: "Ask where the walls are thin", hint: `${o >= 0.8 ? "They'll tell you." : o >= 0.5 ? "They'll probably tell you." : o >= 0.25 ? "They may be gone by morning." : "They'll be gone by morning."} If they do, a fifth fewer men hold every wall of that house against you, for this war.`, go: set((s2, x, h) => { if (h.chance(s2, B.keptRideOdds(x))) { x.sided = 1; warm(x, -6); chron(s2, `${x.name} chose this house over ${his(x)} own.`, true); return `It takes ${him(x)} an hour. Postern, drain, the sergeant who drinks. When it's done ${he(x)} washes ${his(x)} hands, though there's nothing on them.`; }
        leave(s2, x, "fled"); hop(s2, x, 5); chron(s2, `${x.name} went back to House ${HN(x.h)} in the night.`, true); return `"I'll think about it," ${he(x)} says. In the morning the bed is made, and a horse is gone. ${cap(he(x))} has left the money for it.`; }) }] : []),
      { t: "Send them to bed. This isn't theirs", hint: "Nobody asks them anything, and they'll remember that nobody did.", go: set((s2, x) => { warm(x, 10); return `You roll up the map yourself. Neither of you mentions it again, and ${he(x)} is kinder to you than usual for a week.`; }) },
      { t: "Lock the door, and write to their family", hint: "The house will tire of the war sooner. The child won't forgive it.", go: set((s2, x) => { warm(x, -35); W(s2, x).weary = Math.min(9, (W(s2, x).weary || 0) + 5); s2.infamy += 2; return `You don't write anything that could be called a threat. You mention ${his(x)} health. (+2 infamy)`; }) },
      ...(c.wed ? [] : [{ t: "Give them a horse", hint: "Home, to the other side. The house thinks better of you, and the promise ends.", go: set((s2, x) => { x.torn = 0; return B.keptHome(s2, x.name, x.h); }) }])]; } });
ev({ id: "kept_seat", valid: s => { const c = ME(s), p = c && kinOf(s, c); return !!c && home(c) && p.role === "head"; }, title: s => `A rider in black for ${first(ME(s).name)}`,
  text: s => { const c = ME(s), v = c.owed || (((s.debts.past || []).find(p => p.how === "kept" && bare(p.of) === `House ${HN(c.h)}`)) || {}).amt; return `House ${HN(c.h)} has no head but the one in your hall. ${c.name}, taken for a debt${v ? ` of ${fmt(v)} gold` : ""}, is ${c.sex === "f" ? "lady" : "lord"} of all of it, and ${age(s, c)} years old. ${cap(he(c))} reads the letter standing up. Then ${he(c)} looks at you, because ${he(c)} still needs your leave to go.`; },
  choices: s => { const c = ME(s); if (!c) return [{ t: "Not now", go: () => "" }]; const go = f => s2 => { const x = ME(s2), w = W(s2, x); const p = kinOf(s2, x); leave(s2, { ...x }, "seat"); if (p) p.kept = 1; x.seat = 1; x.post = 0; x.claim = null; if (w.war) B.endWar(w); w.truce = Math.max(w.truce || 0, s2.turn + 8); C.HOUSES[x.h].head = `${x.sex === "f" ? "Lady" : "Lord"} ${x.name}`; chron(s2, `${x.name}, raised in this house for a debt, went home to rule House ${HN(x.h)}.`, true); hist(s2, x, `${x.name} came home from ${B.heroName(s2)}'s hall to rule.`); return f(s2, x, w); }, gold = c.owed ? c.owed : 0;
    return [{ t: "Go home. You owe me nothing", hint: "Any war with them ends. They'll be the best friend you have among the great houses.", go: go((s2, x, w) => { w.op = clamp(Math.max(w.op, 40) + 35, -100, 100); return `${cap(he(x))} goes down on one knee, which a head of House ${HN(x.h)} hasn't done in anybody's memory, and then rides very fast so nobody will see ${his(x)} face.`; }) },
      ...(s.title < 6 && s.dep && !B.crownHouse(s, c.h) ? [{ t: "Swear me your voice first", hint: "They'll name you when the realm picks a king. They'll keep the promise, and remember being asked.", go: go((s2, x, w) => { s2.dep.acclaim = s2.dep.acclaim || {}; s2.dep.acclaim[x.h] = 1; w.op = clamp(Math.max(w.op, 15) + 10, -100, 100); return `"I'd have given you that," ${he(x)} says, and signs it.`; }) }] : []),
      ...(gold ? [{ t: `There was a debt: ${fmt(gold)} gold`, hint: "Paid from their own strongbox, the week they get home.", go: go((s2, x, w) => { s2.gold += gold; w.op = clamp(Math.max(w.op, 0) + 5, -100, 100); return `The gold arrives in nine days, counted twice, with a note: "For my keep." (+${fmt(gold)} gold.)`; }) }] : [])]; } });
ev({ id: "kept_heir", valid: s => { const c = ME(s); return !!c && home(c) && c.by !== s.hero.name; }, title: s => `${first(ME(s).name)}, at the back of the funeral`,
  text: s => { const c = ME(s); return `"I was ${c.by}'s," says ${c.name}. "${c.by} took me for a debt, and House ${HN(c.h)} kept the peace for as long as we both lived. That's over now, I suppose." ${cap(he(c))} is ${age(s, c)}, and has slept under your roof for ${Math.max(1, Math.floor((s.turn - (c.at || s.turn)) / 4))} year${Math.floor((s.turn - (c.at || s.turn)) / 4) > 1 ? "s" : ""}. "So what am I to you?"`; },
  choices: s => { const c = ME(s); if (!c) return [{ t: "Not now", go: () => "" }]; const all = s2 => B.keptKin(s2).filter(x => x.by !== s2.hero.name), more = all(s).length > 1 ? " The same goes for the others." : ""; return [
    { t: "The same as before", hint: `The bargain stands, in your name now: they stay, and their house keeps the peace while you both live.${more}`, go: s2 => { for (const x of all(s2)) { x.by = s2.hero.name; warm(x, -4); hop(s2, x, -8); } return `${cap(he(c))} nods slowly. "House ${HN(c.h)} won't like it," ${he(c)} says. "I'll write to them. They take it better from me."`; } },
    { t: "Family", hint: `They're free to go, and you'd rather they didn't.${more}`, go: (s2, h) => { const L = all(s2), out = []; for (const x of L) { if (h.chance(s2, clamp((heart(x) - 20) / 50, 0.1, 0.97))) { x.by = s2.hero.name; warm(x, 25); hop(s2, x, 12); out.push(`${x.name} stays. "I'd only have come back for the food," ${he(x)} says.`); } else { leave(s2, x, "home"); hop(s2, x, 25); out.push(`${x.name} thanks you, and means it, and is gone by the weekend.`); } } return out.join(" "); } },
    ...(c.wed ? [] : [{ t: "Free. Take a horse", hint: `Their house will thank you. Nothing will bind it after.${more}`, go: s2 => { for (const x of all(s2)) B.keptHome(s2, x.name, x.h); return `By noon the chest ${he(c)} came with is on a cart. It still has the label on it, in ${c.by}'s clerk's hand.`; } }])]; } });
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
