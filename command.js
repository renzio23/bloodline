/* v5.3.1: who stands where, and what they've learned by standing there.
   The line: before a battle you lead you may give one company the van (it hits a quarter harder in the first two rounds and bleeds nearly
   twice as much, and so may its captain) and hold one back in reserve (out of the fight and safe until you send it in; if the day is
   lost first, it covers everyone else's retreat). Naming nobody is the battle as it always was.
   Knacks: officers get good at what they've actually done (walls, holding, high ground, outlaws, long odds, the van). Two at most, the first
   two they earn, so they come out different. A knack counts for the men they lead, there, in the battle and in the odds.
   Standards: a veteran company carries one. In a beating it can be taken, and someone will want to go back for it. Beat them again and it
   comes home. Take a great house's and you say where it ends up.
   Rosters: up to three orders of march by name. Recalling one says who isn't there and why. It never puts anybody else in their place.
   State, all optional: battle.post {van,res}, unit.back / fresh / van, officer.did {kind:n}, officer.knack [], company.std {n,at},
   company.stdLost {to,h,at,n}, company.prize [{h,at,d}], house.std turn, s.taken [{h,at,d,how,by}], s.line, s.rosters [], company.fill. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him";
const bare = n => String(n || "").replace(/^(Ser|Dame) /, ""), first = n => B.given(n), plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`;
const HN = h => C.HOUSES[h] ? `House ${C.HOUSES[h].name}` : "", warm = (k, n) => { if (k) k.bond = clamp((k.bond || 0) + n, 0, 100); };
const dateIn = B.dateIn = (s, n) => { const q = s.season + n; return `${C.SEASONS[q % 4].toLowerCase()}, year ${s.year + Math.floor(q / 4)}`; };
const own = c => B.ownCo(c), co = (s, id) => s.companies.find(c => c.id === +id), list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];

/* ================= knacks: earned by doing ================= */
C.KNACKS = {
  walls: { n: 3, name: "Knows walls", did: ["storm", "storms"], when: "storming a wall" },
  stand: { n: 5, name: "Hard to move", did: ["stand", "stands"], when: "holding ground" },
  hills: { n: 4, name: "At home on high ground", did: ["fight in the hills", "fights in the hills"], when: "in hills and passes" },
  hunt: { n: 6, name: "Knows how outlaws think", did: ["fight with outlaws", "fights with outlaws"], when: "against outlaws and raiders" },
  odds: { n: 4, name: "Used to worse", did: ["fight against more men", "fights against more men"], when: "outnumbered" },
  van: { n: 3, name: "Born to the van", did: ["time in the van", "times in the van"], when: "leading the van" }
};
C.KNACK = 0.08; C.KNACKS_MAX = 2;
const HIGH = ["mountain", "pass", "hills"];
B.knackKinds = o => [o.storm && "walls", !o.storm && o.att === "them" && "stand", HIGH.includes(o.terrain) && "hills", ["bandits", "raiders"].includes(o.foe) && "hunt", o.more && "odds"].filter(Boolean);
// one number for the battle and for every forecast: 1, 1.08 or 1.16
B.knackMult = (c, kinds) => { const k = c && c.captain; return 1 + C.KNACK * ((k && k.knack) || []).filter(x => kinds.includes(x)).length; };
B.battleKinds = b => B.knackKinds({ storm: b.war && b.war.kind === "storm", att: b.att, terrain: b.terrain, foe: b.ekind, more: b.start && b.start.them > b.start.you * 1.15 });
B.jobKinds = (c, men) => B.knackKinds({ att: c.att, terrain: (C.PLACES[c.place] || {}).terrain, foe: c.enemy && c.enemy.kind, more: c.est > men * 1.15 });
// what knacks add to an army's strength before the numbers are known (marches)
B.knackExtra = (s, kinds, skip) => s.companies.reduce((a, c) => a + (skip && skip.includes(c.id) ? 0 : c.men * C.UNITS[c.type].power * C.GEAR[c.gear].mult * C.VETERANCY[B.vet(c)].mult * B.capMult(c) * (B.knackMult(c, kinds) * B.stdMult(c) - 1)), 0);
B.knackLines = k => ((k && k.knack) || []).map(x => { const K = C.KNACKS[x], n = (k.did || {})[x] || K.n; return `${K.name}: ${fmt(n)} ${K.did[n === 1 ? 0 : 1]}. ${cap(his(k))} men fight 8% better ${K.when}.`; });
B.knackShort = k => ((k && k.knack) || []).map(x => C.KNACKS[x].name.toLowerCase()).join(", ");
function learn(s, c, o, kinds) {
  o.did = o.did || {}; for (const x of kinds) { o.did[x] = (o.did[x] || 0) + 1; o.knack = o.knack || [];
    if (!o.knack.includes(x) && o.knack.length < C.KNACKS_MAX && o.did[x] >= C.KNACKS[x].n) { o.knack.push(x); say(s, `${o.name} has done enough of it now: ${C.KNACKS[x].name.toLowerCase()}. ${c.captain === o ? `${cap(c.name)} fight 8% better ${C.KNACKS[x].when}.` : `The day ${he(o)} leads a company, it will show ${C.KNACKS[x].when}.`}`); } }
}

/* ================= the line ================= */
C.VAN = 1.25; C.VAN_LOSS = 1.8; C.FRESH_SOON = 1.1; C.FRESH = 1.8; C.FRESH_FEAR = 15;
const setup = s => { const b = s.pending; return b && b.type === "battle" && b.phase === "setup" && !b.led && !b.hollowHost ? b : null; };
const line = (s, b) => b.you.units.filter(u => u.co && !u.ally && !u.hero && u.men >= 5).map(u => ({ u, c: co(s, u.co) })).filter(x => x.c && (own(x.c) || x.c.band));
B.lineOpen = s => { const b = setup(s); return !!(b && line(s, b).length >= 2); };
B.lineWhy = function (s, post, id) {
  const b = setup(s); if (!b) return "The battle has begun."; const x = line(s, b).find(x => x.c.id === +id); if (!x) return "They're not here.";
  if (post === "van" && !x.c.captain) return "Nobody to lead them forward."; if (post === "van" && B.hurt(s, x.c.captain)) return `${x.c.captain.name} is hurt.`;
  if (post === "van" && C.UNITS[x.c.type].cls === "arch") return "Archers don't lead a charge.";
  if (post === "res" && x.u.men > B._.sumMen(b.you) * 0.6) return "That's most of your army.";
  return ""; };
const wants = k => (k.traits || []).some(t => ["proud", "bold"].includes(t));
const known = k => (k.known || []).some(t => ["proud", "bold"].includes(t));
B.lineRows = (s, post) => { const b = setup(s); return b ? line(s, b).map(({ u, c }) => ({ id: c.id, name: c.name, men: u.men, who: c.captain ? c.captain.name : "", why: B.lineWhy(s, post, c.id), on: !!(b.post && b.post[post] === c.id), proud: post === "van" && !!c.captain && known(c.captain), knack: !!(c.captain && (c.captain.knack || []).includes("van")) })) : []; };
B.setLine = function (s, post, id) {
  const b = setup(s); if (!b || !["van", "res"].includes(post)) return ""; const P = b.post = b.post || {};
  if (id == null || id === "" || P[post] === +id) { delete P[post]; } else { const why = B.lineWhy(s, post, id); if (why) return why; P[post] = +id; const o = post === "van" ? "res" : "van"; if (P[o] === +id) delete P[o]; }
  if (P.van == null && P.res == null) delete b.post; return ""; };
B.lineLast = function (s) { const b = setup(s), L = s.line; if (!b || !L || !B.lineOpen(s)) return null; const r = { use: {}, miss: [] };
  for (const p of ["van", "res"]) { if (!L[p]) continue; const why = B.lineWhy(s, p, L[p].id); if (why) r.miss.push(`${L[p].name}: ${why.replace(/\.$/, "").replace(/^T/, "t")}`); else r.use[p] = L[p].id; }
  return r.use.van || r.use.res ? r : null; };
B.sameLine = function (s) { const r = B.lineLast(s); if (!r) return ""; const b = setup(s); delete b.post; for (const p in r.use) B.setLine(s, p, r.use[p]); return r.miss.length ? `Not as last time. ${r.miss.join(". ")}.` : ""; };
const _bs = B.battleSetup;
B.battleSetup = function (s, cmd) {
  const b = setup(s), r = _bs.apply(this, arguments); if (!b || cmd !== "begin" || b.phase !== "r1") return r;
  if (!b.post) return r; const P = b.post, u = id => b.you.units.find(u => u.co === id && !u.ally), v = P.van && u(P.van), q = P.res && u(P.res), n = id => ({ id, name: co(s, id).name });
  s.line = {}; if (v) { s.line.van = n(P.van); v.van = 1; const k = co(s, P.van).captain; b.log.push(`${k.name} takes the van.`); } if (q) { s.line.res = n(P.res); q.back = 1; b.log.push(`${cap(co(s, P.res).name)} wait behind the hill with their backs to it.`); }
  return r; };
B.sendReserve = function (s, b, why) { const u = b.you.units.find(u => u.back); if (!u) return; delete u.back; u.fresh = why === "late" ? C.FRESH : C.FRESH_SOON; b.post.used = b.round; if (why === "late") { b.morale.them -= C.FRESH_FEAR; b.morale.you += C.FRESH_FEAR; } const c = co(s, u.co); b.log.push(why === "late" ? `${cap(c ? c.name : u.name)} come over the hill, dry and rested.` : `You send for ${c ? c.name : u.name}, and they come at a run.`); };
B.lineMult = (s, b, u) => (u.van && b.round <= 2 ? C.VAN + (B.knackHas(co(s, u.co), "van") ? C.KNACK : 0) : 1) * (u.fresh || 1);
B.knackHas = (c, x) => !!(c && c.captain && (c.captain.knack || []).includes(x));
// a captain's danger in this battle: more in the van and when covering a retreat, none if they never left the hill
B.postRisk = function (b, c) { const P = b.post; if (!P || !c) return 1; if (P.van === c.id) return 1.6; if (P.res === c.id) return b.cover ? 1.6 : P.used ? 1 : 0; return 1; };

/* ================= after the battle ================= */
const human = b => !b.gloam && !b.hollowHost && !["gloam", "beasts"].includes(b.ekind);
const foeHouse = (s, b) => { const w = b.war; return w && s.realm ? (w.house || (w.id && (b._liege || (s.realm.hold[w.id] && s.realm.hold[w.id].liege)))) : null; };
const _after = B.captainsAfterBattle;
B.captainsAfterBattle = function (s, b) {
  if (b.result === "declined") return _after.apply(this, arguments);
  const kinds = B.battleKinds(b), won = b.result === "won", h0 = foeHouse(s, b), h = C.HOUSES[h0] ? h0 : null, at = String(C.PLACES[b.place] ? C.PLACES[b.place].name : b.name).replace(/^The /, "the ");
  const was = s.companies.filter(own).map(c => ({ c, k: c.captain, lts: (c.lts || []).slice(), u: b.you.units.find(u => u.co === c.id && !u.ally) })).filter(x => x.u && !(x.u.back));
  _after.apply(this, arguments); if (!human(b)) return;
  for (const { c, k, lts } of was) for (const o of [k, ...lts]) if (o && !o.acting && (c.captain === o || (c.lts || []).includes(o))) learn(s, c, o, kinds.concat(b.post && b.post.van === c.id && o === k ? ["van"] : []));
  if (b.post && b.post.van) { const v = was.find(x => x.c.id === b.post.van), k = v && v.k; if (k && v.c.captain === k) { if (won) { warm(k, 5); if (b.start.them >= 60) say(s, `${k.name} had the van at ${at}, and will mention it.`); }
      const sore = was.find(x => x.c !== v.c && x.k && x.c.captain === x.k && wants(x.k) && (x.k.battles || 0) >= 5 && B.cmdOf(x.k) > B.cmdOf(k)); if (sore) { warm(sore.k, -3); say(s, `${sore.k.name} says ${he(sore.k)} doesn't mind who had the van. Twice. (Bond −3.)`); } } }
  standards(s, b, won, h, at, was);
};

/* ================= standards ================= */
const STD_XP = 5;
function standards(s, b, won, h, at, was) {
  const big = b.start.them >= 60;
  for (const { c, u } of was) { if (!s.companies.includes(c)) continue;
    if (c.stdLost && won && (c.stdLost.h ? c.stdLost.h === h : b.start.them >= 60 && b.start.them >= b.start.you * 0.8)) { const L = c.stdLost; delete c.stdLost; c.std = { n: s.turn, at }; c.xp += 1; warm(c.captain, 6); say(s, `${cap(c.name)} found their standard in ${L.h ? `${HN(L.h)}'s baggage` : "the baggage"} after ${at}. Somebody had been using it as a tablecloth. (Bond +6.)`); chron(s, `${cap(c.name)} won back the standard they lost at ${L.at}.`, true); continue; }
    if (!c.std && !c.stdLost && won && c.xp >= STD_XP && c.men >= 20) { c.std = { n: s.turn, at }; say(s, `${cap(c.name)} carry their own standard now. Nobody remembers giving the order.`); }
  }
  if (won) spoil(s, b, h, at, was);
  else if (b.result === "lost" && big && !s.companies.some(c => c.stdLost && s.turn - c.stdLost.n < 16)) {
    const x = was.filter(x => x.c.std && s.companies.includes(x.c) && x.u.m0 >= 20 && x.u.men < x.u.m0 * 0.85).sort((a, b) => a.u.men / a.u.m0 - b.u.men / b.u.m0)[0];
    if (x && chance(s, 0.45)) { delete x.c.std; x.c.stdLost = { to: h ? HN(h) : String((b.them && b.them.name) || "them"), h: h || null, at, n: s.turn }; s.queue.push(`std_lost:${x.c.id}`); } }
}
B.stdMult = c => c && c.stdLost ? 0.95 : 1;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const SL = s => { const c = co(s, (s.evArg || [])[0]); return c && c.stdLost ? c : null; };
const party = c => Math.max(6, Math.min(40, Math.round(c.men * 0.15)));
B.stdChance = (c, k) => clamp(35 + 5 * B.cmdOf(k) + ((k.known || []).includes("scout") ? 15 : 0) + (k.blade ? 5 : 0), 40, 80);
B.stdPrice = c => Math.round((60 + c.men * 0.4) / 10) * 10;
const campOf = L => L.h ? `${L.to}'s camp` : `${/s$/.test(L.to) ? `${L.to}'` : `${L.to}'s`} camp`.replace(/^(?=[a-z])(?!the |a |an )/, "the ");   // v7.11.0: "bandits's camp"
const goer = c => (c.captain && !c.captain.acting ? [c.captain] : []).concat(c.lts || []);
ev({ id: "std_lost", valid: s => !!SL(s), title: s => "The pole is empty",
  text: s => { const c = SL(s), k = goer(c).find(k => !B.hurt(s, k)), L = c.stdLost; return `${B.voice(s, "std_lost", [`${cap(c.name)} came away from ${L.at} without their standard. ${cap(L.to)} ${L.h ? "has" : "have"} it.`, `Nobody has told you yet, so everybody has gone quiet when you walk past. ${cap(c.name)} lost their standard at ${L.at}. ${cap(L.to)} ${L.h ? "has" : "have"} it.`, `${cap(c.name)} have a new pole, cut this morning, and nothing to put on it. ${cap(L.to)} took the rest at ${L.at}.`])}${k ? ` ${k.name} ${B.voice(s, "std_lost", ["hasn't sat down since", "has already picked who's going", "has been looking at the map upside down for an hour"])}. "Give me ${party(c)} men and we'd be there and back by morning," ${he(k)} says. ${cap(he(k))} doesn't say how many back.` : " The men have propped the pole up outside the tent anyway, with nothing on it."}`; },
  choices: s => { const c = SL(s); if (!c) return [{ t: "Not now", go: () => "" }]; const k = goer(c).find(k => !B.hurt(s, k)), L = c.stdLost, n = party(c), price = B.stdPrice(c);
    return [...(k ? [{ t: `Let ${first(k.name)} go and get it`, hint: `${B.stdChance(c, k)} in 100, with ${plural(n, "man").replace("mans", "men")}. If it goes wrong most of them don't come back, and ${he(k)} may not.`, go: s2 => { const c2 = SL(s2), k2 = goer(c2).find(x => x.name === k.name && !B.hurt(s2, x)); if (!k2) return ""; const m = party(c2), ok = chance(s2, B.stdChance(c2, k2) / 100), dead = Math.min(c2.men - 1, Math.round(m * (ok ? 0.2 : 0.65)));
          c2.men -= dead; if (ok) { delete c2.stdLost; c2.std = { n: s2.turn, at: L.at }; c2.xp += 1; warm(k2, 12); for (const o of goer(c2)) if (o !== k2) warm(o, 4); chron(s2, `${k2.name} went back into ${campOf(L)} and brought the standard of ${c2.name} home.`, true); return `They come in at first light, ${plural(m - dead, "man").replace("mans", "men")} of ${m}, soaked to the neck. ${first(k2.name)} has it wound round ${him(k2)} under the mail. It's the only dry thing any of them is wearing. (Bond +12.)`; }
          if (chance(s2, 0.45)) { if (c2.captain === k2) { c2.captain = null; c2.raise = 1; } else c2.lts = (c2.lts || []).filter(x => x !== k2); chron(s2, `${k2.name} died trying to bring back the standard of ${c2.name}.`, true); if (B.officerFell && !k2.acting) B.officerFell(s2, c2, k2, bare(campOf(L))); return `${plural(m - dead, "man").replace("mans", "men")} come back. ${first(k2.name)} isn't one of them. They say ${he(k2)} got a hand on it.`; }
          k2.hurt = s2.turn + 4; warm(k2, 6); return `${plural(m - dead, "man").replace("mans", "men")} come back, carrying ${first(k2.name)}. ${cap(he(k2))}'ll be a year on ${his(k2)} back. ${cap(he(k2))} got close enough to see they'd hung it upside down.`; } }] : []),
      { t: "Leave it. Men before cloth", hint: `They fight 5% worse until ${L.h ? `they beat ${L.to} in the field` : "they win a real fight"}. Then it comes home.${k && known(k) ? ` ${first(k.name)} won't like it (−4).` : ""}`, go: s2 => { const c2 = SL(s2); for (const o of goer(c2)) if (known(o)) warm(o, -4); if (s2.pop) s2.pop.bond = clamp(s2.pop.bond + 2, -100, 100); return B.voice(s2, "std_lost", [`Nobody argues. In the morning the pole is still standing outside the tent, and somebody has cleaned it.`, `They take it better than you thought. That night they sing the song about it anyway, all nine verses, and leave the last line off.`, `"Men before cloth," somebody says, trying it out. By the end of the week it's painted on a cart.`]); } },
      ...(L.h ? [{ t: "Buy it back", hint: `${fmt(price)} gold and 6 renown. They'll tell everyone what you paid.`, req: s.gold >= price ? "" : `Needs ${fmt(price)} gold`, show: () => s.gold >= price, go: s2 => { const c2 = SL(s2); if (s2.gold < price) return "You haven't the gold."; s2.gold -= price; s2.renown = Math.max(0, s2.renown - 6); delete c2.stdLost; c2.std = { n: s2.turn, at: L.at }; return `It comes back washed and folded, which is somehow worse. (−${fmt(price)} gold, renown −6.)`; } }] : [])]; } });

/* what you take from a great house, and where it ends up */
function spoil(s, b, h, at, was) {
  if (!h || b.war.kind === "relief_lost" || b.start.them < 300 || s.turn - (s.spoilAt ?? -99) < 10 || s.queue.some(q => /^std_/.test(q))) return;
  const in_ = was.filter(x => s.companies.includes(x.c) && x.c.men > 0 && x.u.men >= 20).sort((x, y) => (b.post && b.post.van === y.c.id) - (b.post && b.post.van === x.c.id) || y.u.men - x.u.men)[0]; if (!in_ || !chance(s, 0.5)) return;
  s.spoilAt = s.turn; s.queue.push(`std_won:${h}:${in_.c.id}`); s.spoilFrom = at;
}
const SW = s => { const [h, id] = s.evArg || [], c = co(s, id); return C.HOUSES[h] && s.realm && s.realm.houses[h] ? { h, c, at: s.spoilFrom || "the field" } : null; };
B.takenFrom = (s, h) => (s.taken || []).filter(t => t.h === h);
const keep = (s, o) => { s.taken = (s.taken || []).concat(Object.assign({ d: B.date(s) }, o)).slice(-12); };
ev({ id: "std_won", valid: s => !!(SW(s) && SW(s).c), title: s => `${HN(SW(s).h)}'s colours`,
  text: s => { const { h, c, at } = SW(s); return `${cap(c.name)} have carried ${HN(h)}'s standard out of ${at}${B.voice(s, "std_won", [", or most of it. It's bigger than it looks from the other side.", ". The boy who took it is about fifteen, and won't put it down, and is being held up by the elbows.", ". It has been mended before, by somebody good at it. You can see all the other battles.", ". There's an argument about who got to it first, and both of them are bleeding, so nobody likes to rule on it."])} ${c.captain ? `${c.captain.name} would like to know where you want it.` : "They'd like to know where you want it."}`; },
  choices: s => { const z = SW(s); if (!z || !z.c) return [{ t: "Not now", go: () => "" }]; const { h, c, at } = z, W = s.realm.houses[h];
    return [{ t: `It belongs to ${c.name}`, hint: `They carry it beside their own. The men fight a little better for good${c.captain ? `, and ${first(c.captain.name)} won't forget it (+10)` : ""}.`, go: s2 => { const z2 = SW(s2); z2.c.xp += 2; z2.c.prize = (z2.c.prize || []).concat({ h, at, d: B.date(s2) }).slice(-3); warm(z2.c.captain, 10); keep(s2, { h, at, how: "men", by: z2.c.name }); chron(s2, `${cap(z2.c.name)} took ${HN(h)}'s standard at ${at}, and kept it.`, true); return B.voice(s2, "std_won", [`It goes up beside theirs, a hand's width lower. That argument took them the whole evening.`, `They walk it round every fire in the camp, and then round again for the ones who say they weren't looking.`, `They want to know if they can write on it. You ask what. It turns out to be names.`]); } },
      { t: s.title >= 4 ? "Hang it in the hall" : "Carry it through the next town", hint: `Renown +10. ${HN(h)} will hear about it (−8).`, go: s2 => { s2.renown += 10; s2.realm.houses[h].op = clamp(s2.realm.houses[h].op - 8, -100, 100); keep(s2, { h, at, how: "hall", by: z.c.name }); chron(s2, `${HN(h)}'s standard from ${at} ${s2.title >= 4 ? "hangs in the hall" : "was carried through the streets"}.`, true); return s2.title >= 4 ? `It hangs over the far door, where guests have to walk under it. Some of them stop first.` : `Children run behind it. Somebody's grandmother spits.`; } },
      { t: "Send it home with their dead", hint: `${HN(h)} thinks better of you (+12)${W.war ? ", and peace with them costs a quarter less for two years" : ""}. Your own men won't see why.`, go: s2 => { const W2 = s2.realm.houses[h]; W2.op = clamp(W2.op + 12, -100, 100); W2.std = s2.turn; warm(z.c.captain, -3); keep(s2, { h, at, how: "home", by: z.c.name }); chron(s2, `Sent ${HN(h)}'s standard home with their dead after ${at}.`, true); return B.voice(s2, "std_won", [`The cart goes out under a white cloth. Two weeks later it comes back with a cask of something, and no letter.`, `An old woman comes to meet the cart, on foot, and folds it herself. She asks your driver his name, so she can say who brought it.`, `They send back a list of who's buried where, so that nobody has to come looking. Somebody has added your own missing to the bottom.`]); } }]; } });
const _pc = B.peaceCost; B.peaceCost = (s, h) => { const n = _pc(s, h), t = s.realm.houses[h].std; return t != null && s.turn - t <= 8 ? Math.round(n * 0.75) : n; };

/* ================= orders of march, by name ================= */
const MAXR = 3;
B.rosters = s => s.rosters || (s.roster && s.roster.length ? [{ n: 1, name: "Saved", cos: s.roster, lead: null, with: [] }] : []);
B.saveRoster = function (s, o) { const L = B.rosters(s).slice(), n = o.n && L.some(r => r.n === o.n) ? o.n : Math.max(0, ...L.map(r => r.n)) + 1, r = { n, name: String(o.name || "").trim().slice(0, 24) || `Order ${n}`, cos: o.cos, lead: o.lead || null, with: o.with || [] }, i = L.findIndex(x => x.n === n);
  if (!o.cos.length) return "Nobody is going."; if (i < 0 && L.length >= MAXR) return `You keep ${MAXR} orders of march. Drop one first.`; if (i < 0) L.push(r); else L[i] = r; s.rosters = L; delete s.roster; return ""; };
B.dropRoster = (s, n) => { s.rosters = B.rosters(s).filter(r => r.n !== n); delete s.roster; if (!s.rosters.length) delete s.rosters; };
// who can go, and who can't and why. Nobody is ever put in anyone's place.
B.rosterCheck = function (s, n, free, leaders) {
  const R = B.rosters(s).find(r => r.n === n); if (!R) return null; const send = {}, miss = [], away = B.awayCompanies ? B.awayCompanies(s) : [], tents = id => ((s.tents && s.tents.w) || []).filter(w => w.co === id).reduce((a, w) => a + w.n, 0);
  for (const f of free) send[f.id] = 0;
  for (const r of R.cos) { const c = co(s, r.id), f = free.find(x => x.id === r.id);
    if (!c) { miss.push(`${r.name} are gone`); continue; } const nm = c.name === r.name ? c.name : `${c.name} (once ${r.name})`;
    if (!f) { miss.push(`${nm} ${away.includes(c.id) ? "are away with a lord, home at the season's end" : "have a job already this season"}`); continue; }
    send[c.id] = Math.min(c.men, r.n); if (c.men < r.n) miss.push(`${nm}: ${fmt(c.men)} of ${fmt(r.n)}${tents(c.id) ? `, ${fmt(tents(c.id))} in the tents` : ""}`); }
  const find = x => x && leaders.find(l => l.k === x.k && (x.k === "you" || l.full === x.name)), out = x => { if (!x || x.k === "you") return ""; for (const c of s.companies) for (const o of goer(c)) if (o.name === x.name) return o.held ? "a prisoner" : B.hurt(s, o) ? `hurt until ${dateIn(s, o.hurt - s.turn)}` : `${c.captain === o ? "" : "no longer leading; "}with ${c.name}`; return "not with you any more"; };
  const lead = R.lead ? find(R.lead) : null, w = (R.with || []).map(x => ({ x, l: find(x) }));
  if (R.lead && !lead) miss.push(`${R.lead.name} is ${out(R.lead)}: choose who leads`); for (const { x, l } of w) if (!l) miss.push(`${x.name} is ${out(x)}`);
  return { name: R.name, send, miss, lead: lead ? lead.k : null, co2: w.filter(z => z.l).map(z => z.l.k), men: Object.values(send).reduce((a, n) => a + n, 0) }; };

/* ================= where new men go, and who's home when ================= */
B.fillTo = (s, type) => s.companies.find(c => c.house && c.fill && c.type === type && !c.band && !c.levy && c.men > 0) || null;
B.setFill = function (s, id) { const c = co(s, id); if (!c || !c.house || c.band || c.levy) return ""; const on = !c.fill; for (const x of s.companies) if (x.type === c.type) delete x.fill; if (on) c.fill = 1; return on ? `New ${C.UNITS[c.type].plural.toLowerCase()} from the barracks go to ${c.name} from now on.` : `New ${C.UNITS[c.type].plural.toLowerCase()} go wherever there are most already, as before.`; };
B.homeWhen = function (s, c) { const k = s.realm && s.realm.campaigns.find(k => (k.cos || []).includes(c.id)); if (!k) return ""; const L = s.realm.hold[k.lord] && s.realm.hold[k.lord].lord, w = L ? L.name : "a lord", t = k.target;
  if (k.stage !== "siege") return t.kind === "holding" ? `With ${w}. If the field is won they sit down to besiege ${C.HOLDINGS[t.id].name}: about ${plural(Math.max(1, B.holdout(s, t.id) - 1), "season")} more.` : `With ${w}. Home at the end of the season.`;
  return `With ${w}, outside ${C.HOLDINGS[t.id].name}. About ${plural(Math.max(1, k.food || 1), "season")} to go.`; };
const _ol = B.officerLines; B.officerLines = k => _ol(k).concat(B.knackLines(k));
B.stdLine = c => c.stdLost ? `Their standard is with ${c.stdLost.to}, since ${c.stdLost.at}. They fight 5% worse until it's home.` : c.std ? `Carry their own standard${(c.prize || []).length ? `, and ${list(c.prize.map(p => `${HN(p.h)}'s from ${p.at}`))}` : ""}.` : "";
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
