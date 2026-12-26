/* v5.3.0: each war is its own story. A house at war with you has a page (W.book): when it began, what each side took, what it cost you,
   what you've said it's for, and how you fight it.
   Aim: a keep, or "nobody loses a gate". Say it out loud and your captains hold you to it: when it's met, war_aim asks whether you go
   home. Going home wipes one hard thing off every captain's count and buys an easier peace; one more keep costs the tired ones.
   Stance: hold (as wars always were), press (gold each season, they tire faster), pull back (fewer sieges and longer ones, but the war
   drags, and marching on them ends it).
   hold.war.book { at, d, how, aim {k,id,n,more}, took[], lost[], fights, won, dead, slain, wait, chg } is gone when the war is. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, cap } = X;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, hm = id => C.HOLDINGS[id] ? C.HOLDINGS[id].name : id, his = p => p.sex === "f" ? "her" : "his";
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), arg = s => (s.evArg || [])[0], live = (s, h) => !!(s.realm && s.realm.houses[h] && s.realm.houses[h].war);
const list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
C.WAR_HOW = {
  hold: { name: "Hold", desc: "Keep what you have, march when you choose." },
  press: { name: "Press", desc: "Riders burn their stores every season. They tire nearly twice as fast." },
  back: { name: "Pull back", desc: "Everyone behind the walls. A third fewer sieges, and each lasts a season longer. They barely tire." }
};
const blank = () => ({ how: "hold", took: [], lost: [], fights: 0, won: 0, dead: 0, slain: 0 });
B.warBook = (s, h) => (live(s, h) && s.realm.houses[h].book) || blank();
const open = (s, h) => { const W = s.realm.houses[h]; if (!W.book) { const re = new RegExp(`House ${HN(h)}\\b`), e = (s.chronicle || []).slice().reverse().find(e => re.test(e.t) && /^(Went to war with|House .+ declared war on you)/.test(e.t)); W.book = Object.assign(blank(), { at: e && e.n != null ? e.n : s.turn, d: e ? e.d : B.date(s) }); if (e && e.n != null && s.turn - e.n > 1) W.book.late = 1; } return W.book; };
B.warPressCost = (s, h) => Math.round((60 + B.houseStrength(s, h) * 0.03) / 10) * 10;
B.warWear = (s, h) => ({ press: 1.1, back: 0.2 })[B.warBook(s, h).how] || 0.6;        // realm.js, each season
B.warRaid = (s, h) => B.warBook(s, h).how === "back" ? 0.65 : 1;                        // realm.js, the chance of a new siege
const reach = (s, id, h) => { const p = C.HOLDINGS[id].prov, hp = C.HOUSES[h].prov; return p === hp || C.PROVINCES[p].adj.includes(hp); };
const _hb = B.holdoutBonus; B.holdoutBonus = (s, id) => _hb(s, id) + (s.realm && s.realm.hold[id].liege === "you" && B.atWar(s).some(h => B.warBook(s, h).how === "back" && reach(s, id, h)) ? 1 : 0);
B.warHowWhy = function (s, h, how) {
  if (!live(s, h)) return "You're not at war with them.";
  if (how === "press" && s.gold < B.warPressCost(s, h)) return `Needs ${fmt(B.warPressCost(s, h))} gold a season.`;
  if (how === "press" && B.men(s) < 60) return "You need 60 men of your own to send riders.";
  if (how === "back" && s.siege && s.realm.hold[s.siege.target].liege === h) return "Lift your siege first.";
  if (how === "back" && s.realm.campaigns.some(c => c.target.kind === "holding" && s.realm.hold[c.target.id].liege === h)) return "Your lords are still out there.";
  return ""; };
B.warHow = function (s, h, how) { const why = B.warHowWhy(s, h, how); if (why || !C.WAR_HOW[how]) return why; open(s, h).how = how; return how === "press" ? `Riders go out against House ${HN(h)} at the end of the season.` : how === "back" ? "The carts come in, the bridges come up." : "The line holds where it is."; };
// where they'd come next: the same choice realm.js makes, from what anyone on the border can see
B.warEyes = function (s, h) { if (!live(s, h) || s.realm.threats.some(t => t.house === h) || B.houseStrength(s, h) < 500) return null; return B.mineAll(s).filter(id => reach(s, id, h) || C.PROVINCES[C.HOUSES[h].prov].adj.includes(C.HOLDINGS[id].prov)).sort((a, b) => (s.realm.hold[a].gar + B.wallsOf(s, a) * 100) - (s.realm.hold[b].gar + B.wallsOf(s, b) * 100))[0] || null; };

/* ================= what it's for ================= */
B.warAims = function (s, h) {
  if (!live(s, h)) return []; const K = B.warBook(s, h), T = B.warTargets(s).filter(id => s.realm.hold[id].liege === h), f = id => B.defenders(s, id).field;
  const back = T.filter(id => K.lost.includes(id)), rest = T.filter(id => !back.includes(id)).sort((a, b) => f(a) - f(b));
  return [...back.map(id => ({ k: "back", id, t: `Take back ${hm(id)}` })), { k: "keep", t: "Nobody loses a gate" }, ...rest.map(id => ({ k: "take", id, t: `Take ${hm(id)}` }))]; };
B.aimText = a => !a ? "" : a.k === "keep" ? "two years, and nobody loses a gate" : a.k === "back" ? `${hm(a.id)}, back where it belongs` : hm(a.id);
B.warAimWhy = (s, h) => { const K = B.warBook(s, h); return !live(s, h) ? "You're not at war with them." : K.chg != null && s.turn - K.chg < 4 ? `You've told everyone already. Ask again in ${4 - (s.turn - K.chg)} season${4 - (s.turn - K.chg) === 1 ? "" : "s"}.` : ""; };
B.setWarAim = function (s, h, k, id) {
  const why = B.warAimWhy(s, h); if (why) return why; const a = B.warAims(s, h).find(a => a.k === k && (a.id || "") === (id || "")); if (!a) return "That can't be what it's for any more.";
  const K = open(s, h); K.aim = { k, id: id || null, n: s.turn }; K.chg = s.turn; delete K.wait; return `You say it in front of everyone: ${B.aimText(K.aim)}. Then we go home.`; };
B.aimMet = (s, h) => { const K = B.warBook(s, h), a = K.aim; if (!a || !live(s, h)) return false; return a.k === "keep" ? s.turn - a.n >= 8 && !s.realm.threats.some(t => t.house === h) : s.realm.hold[a.id].liege === "you"; };
B.aimPrice = (s, h) => { const W = s.realm.houses[h]; return W.weary >= 3 || B.houseStrength(s, h) < B.yourStrength(s) * 0.6 ? 0 : Math.round(B.peaceCost(s, h) / 2); };
const captains = s => s.companies.filter(c => c.captain && B.ownCo(c)).map(c => c.captain), tired = s => captains(s).filter(k => B.officerHard(k) >= 2);
B._evmap = null;
E.push({ id: "war_aim", manual: 1, valid: s => B.aimMet(s, arg(s)), title: s => { const a = B.warBook(s, arg(s)).aim; return a && a.id ? `You have ${hm(a.id)}` : "Two years, and not one gate"; },
  text: s => { const h = arg(s), K = B.warBook(s, h), a = K.aim || {}, t = tired(s), k = t[0] || captains(s)[0]; return `${a.id ? `You said this was about ${hm(a.id)}, and then you'd go home. ${hm(a.id)} is yours.` : `You said nobody would lose a gate, and nobody has.`} ${K.fights ? `It took ${K.fights} battle${K.fights === 1 ? "" : "s"}${K.dead ? ` and ${fmt(K.dead)} of your own men${K.lent > 99 ? `, and ${fmt(K.lent)} of other people's` : ""}` : ""}. ` : ""}${k ? `${k.name} has already had ${his(k)} horse shod for the road. Nobody told ${k.sex === "f" ? "her" : "him"} to.` : "The camp has gone quiet, the way it does when people are listening."}`; },
  choices: s => { const h = arg(s); if (!live(s, h)) return [{ t: "Not now", go: () => "" }]; const p = B.aimPrice(s, h), t = tired(s), next = B.warAims(s, h).find(a => a.k !== "keep");
    return [
      { t: "We said we'd go home. We go home.", hint: `Peace and three years' truce${p ? `, for ${fmt(p)} gold (half their price)` : ", for nothing"}. Every captain has one hard thing less to hold against you, and your men love you for it.`, req: s2 => s2.gold >= p ? null : `Needs ${fmt(p)} gold.`, go: s2 => { s2.gold -= p; const a = B.warBook(s2, h).aim; for (const k of captains(s2)) { k.bond = clamp((k.bond || 0) + 5, 0, 100); const x = Object.keys(k.asks || {}).filter(x => x !== "with" && k.asks[x] > 0).sort((a, b) => k.asks[b] - k.asks[a])[0]; if (x) k.asks[x]--; } if (s2.pop) s2.pop.bond = clamp(s2.pop.bond + 6, -100, 100); B.peaceDone(s2, h, "aim"); chron(s2, `Went to war for ${B.aimText(a)}, and stopped when it was done.`); return `You say it, and for a moment nobody believes you. Then somebody at the back starts taking down a tent. House ${HN(h)} signs within the week.`; } },
      ...(next ? [{ t: `${hm(next.id)} next`, hint: `The war goes on, with a new aim.${t.length ? ` ${t.length > 3 ? `${t.slice(0, 3).map(k => k.name).join(", ")} and ${t.length - 3} more` : list(t.map(k => k.name))} will think less of you (−8).` : " Your captains haven't been asked for much yet. They'll follow."}`, go: s2 => { for (const k of tired(s2)) k.bond = clamp((k.bond || 0) - 8, 0, 100); const K = open(s2, h); K.aim = { k: next.k, id: next.id, n: s2.turn, more: ((K.aim && K.aim.more) || 0) + 1 }; K.chg = s2.turn; return `"${hm(next.id)}," you say. ${t.length ? `${t[0].name} looks at the map for a long time and then has the horse unshod.` : "Somebody cheers. It's early in the evening."}`; } }] : []),
      { t: "Not yet. Let them wonder.", hint: "The war goes on. You'll be asked again in a year.", go: s2 => { open(s2, h).wait = s2.turn + 4; return "You tell them soon. They've heard soon before."; } }]; } });

/* ================= what a march risks ================= */
// measured with tools/marchsim.js: strength against theirs, the field won, the share of everyone you brought who falls
C.MARCH = [[0.2, 4, 0.27], [0.36, 10, 0.233], [1, 55, 0.142], [1.46, 72, 0.108], [2.3, 94, 0.062], [4.1, 97, 0.041], [8, 99, 0.029], [20, 99, 0.026]];
const curve = (r, i) => { const T = C.MARCH; if (r <= T[0][0]) return T[0][i]; for (let j = 1; j < T.length; j++) if (r <= T[j][0]) { const a = T[j - 1], b = T[j], q = (r - a[0]) / (b[0] - a[0]); return a[i] + (b[i] - a[i]) * q; } return T[T.length - 1][i]; };
B.marchForecast = function (s, id, o = {}) {
  const r = s.realm && s.realm.hold[id]; if (!r || r.liege === "you") return null; const D = B.defenders(s, id), skip = (o.skip || []).concat(B.swordsStay ? B.swordsStay(s, r.liege) : []);
  const M = B.muster(s).filter(m => !skip.includes(m.from)).map(m => ({ n: m.answer === "comes" || m.answer === "half" ? m.men : m.answer === "price" && o.pay ? m.full : 0, q: m.q || 1 })), men = B.men(s) + M.reduce((a, m) => a + m.n, 0);
  const mine = X.armyPower(s) + (B.knackExtra ? B.knackExtra(s, B.knackKinds({ att: "you", terrain: C.HOLDINGS[id].terrain })) : 0) + M.reduce((a, m) => a + m.n * 0.85 * m.q, 0), x = mine / Math.max(1, D.field * D.q), out = D.field <= 0 ? 0 : D.field * 0.9 * D.q > mine / 3 ? 100 : 50, dead = men * curve(x, 2);
  return { win: Math.round(curve(x, 1)), out, lo: Math.round(dead * 0.6), hi: Math.round(dead * 1.5), men, gar: D.gar, hold: B.holdout(s, id) }; };

/* ================= the record, and the season ================= */
const _after = B.captainsAfterBattle;
B.captainsAfterBattle = function (s, b) {
  const w = b.war, h = w && s.realm ? w.house || (w.id && s.realm.hold[w.id] && s.realm.hold[w.id].liege) : null;
  if (h && live(s, h) && b.result !== "declined") { const K = open(s, h), gone = L => L.reduce((a, u) => a + Math.max(0, (u.m0 || u.men) - u.men), 0); K.fights++; if (b.result === "won") K.won++; K.dead += gone(b.you.units.filter(u => !u.ally)); K.lent = (K.lent || 0) + gone(b.you.units.filter(u => u.ally)); K.slain += gone(b.them.units); }
  return _after.apply(this, arguments); };
const owners = s => Object.fromEntries(Object.keys(s.realm.hold).map(id => [id, s.realm.hold[id].liege]));
B.warSeason = function (s) {
  if (!s.realm) return;
  for (const h in s.realm.houses) { const W = s.realm.houses[h]; if (!W.war) { delete W.book; continue; } const K = open(s, h), now = owners(s), was = K.own;
    if (was) for (const id in now) if (was[id] !== now[id]) { if (now[id] === "you" && was[id] === h) { K.took = K.took.filter(x => x !== id).concat(id); K.lost = K.lost.filter(x => x !== id); } else if (now[id] === h && was[id] === "you") { K.lost = K.lost.filter(x => x !== id).concat(id); K.took = K.took.filter(x => x !== id); if (K.aim && K.aim.k === "keep") { say(s, `You'd said nobody would lose a gate. ${hm(id)} is gone.`); delete K.aim; delete K.chg; } } }
    K.own = Object.fromEntries(Object.entries(now).filter(([, l]) => l === "you" || l === h));
    if (K.aim && K.aim.id && ![h, "you"].includes(now[K.aim.id])) { say(s, `${hm(K.aim.id)} has gone to someone else. The war with House ${HN(h)} needs another reason.`); delete K.aim; delete K.chg; }
    if (K.how === "press") { const c = B.warPressCost(s, h); if (B.warHowWhy(s, h, "press")) { K.how = "hold"; say(s, `There's nothing left to pay the riders with. You hold the line against House ${HN(h)}.`); } else { s.gold -= c; say(s, `Your riders burnt House ${HN(h)}'s stores. −${fmt(c)} gold.`); } }
    const q = `war_aim:${h}`; if (B.aimMet(s, h) && !(K.wait > s.turn) && !s.queue.includes(q)) { K.wait = s.turn + 4; s.queue.push(q); } }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { _rs.apply(this, arguments); if (!s.dead && s.title >= 4) B.warSeason(s); };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
