/* v9.0.0 (Renzio): what only a king can do. A Warden fights the thing when it comes. A king decides how ready the realm is before it does: walls, bread, the old fires, a peace
   between the houses, and money. He can call off the Grey Candle as well. It all stands where it's put, whoever put it, and it's drawn on the map.
   And a good king is worth serving. While you're his lord you can tell him about the north, and if he listens he does it himself, one thing a year, out of his own chest.
   When he dies what's built stays built. Whether it goes on is up to whoever's next: an heir you'd brought up, or sworn to, or who'd sat in the room, goes on with it.
   s.rdy = { w: {id: turn}, g: {id: turn}, f: turn, p: {u: until, by}, m: turn (a penny for the north, for three years), c: the Candle's called off until, last, list: 1 (the old king's list), log: [{ y, t, by }] }
   s.crown.nw = { n: king, at, by, did, h: the heir who was taught } . told: last turn somebody asked. All optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, hm = id => C.HOLDINGS[id].name.replace(/^The /, "the "), W = (s, h) => s.realm.houses[h], hold = (s, id) => s.realm.hold[id], Z0 = s => s.rdy || {}, Z = s => { const z = s.rdy || (s.rdy = {}); z.w = z.w || {}; z.g = z.g || {}; z.log = z.log || []; return z; };
const isKing = s => s.title >= 6 && s.crown && s.crown.house === "you", fem = n => /^(Queen|Lady|Dame|Princess) /.test(n || ""), pro = f => f ? { he: "she", him: "her", his: "her" } : { he: "he", him: "him", his: "his" }, kn = s => s.crown.king.name, first = n => B.given(n), news = (s, t) => B.news && B.news(s, t);
const fallen = (s, id) => B.isFallen && B.isFallen(s, id), north = s => B.nthKeeps ? B.nthKeeps(s) : [], free = s => Object.keys(C.HOUSES).filter(h => W(s, h) && B.houseHoldings(s, h).length && !(s.crown && s.crown.house === h)), top = C.WALLS.length - 1;
B.realmPeace = s => !!(s.rdy && s.rdy.p && s.rdy.p.u > s.turn);
const penny = s => Z0(s).m != null && s.turn - Z0(s).m < 12;

/* ================= the five things ================= */
C.READY = {
  wall: { name: "New walls", pick: 1, gold: 500, food: 0, d: "The walls there are a step better, for good. It's harder for anybody to take: them, or you.", t: id => `new walls at ${hm(id)}` },
  grain: { name: "A full barn", pick: 1, gold: 0, food: 400, d: "Whatever comes at a keep with bread in it comes a quarter weaker.", t: id => `bread behind the walls of ${hm(id)}` },
  fires: { name: "The old fires", gold: 300, food: 0, d: "Nine hills, from Wolfgap to Kingsreach. Help sets out a season sooner, and it strikes a sixth less often.", t: () => "the old fires, on nine hills" },
  peace: { name: "The King's peace", gold: 0, food: 0, d: "Every war between the great houses stops, and none starts for three years. They don't like being told: each −4. If you break it yourself: renown −15.", t: () => "a peace between the great houses" },
  penny: { name: "A penny for the north", gold: 0, food: 0, d: "Every house pays, and it goes on men for the walls. For three years every lord fights a tenth harder for his own. Each great house −4.", t: () => "a penny for the north" } };
const KEYS = Object.keys(C.READY);
B.readyAt = s => s.realm && s.dark ? { walls: Object.keys(Z0(s).w || {}).filter(id => !fallen(s, id)), grain: Object.keys(Z0(s).g || {}).filter(id => !fallen(s, id)), fires: Z0(s).f != null, peace: B.realmPeace(s), penny: penny(s) } : { walls: [], grain: [], fires: false, peace: false, penny: false };
B.readyN = s => { const r = B.readyAt(s); return r.walls.length + r.grain.length + (r.fires ? 1 : 0) + (r.peace ? 1 : 0) + (r.penny ? 1 : 0); };
C.READYW = ["fast asleep", "turning over", "half awake", "awake", "as ready as it'll ever be"];
B.readyWord = s => { const n = B.readyN(s); return C.READYW[n <= 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 7 ? 3 : 4]; };
B.readyKeeps = (s, k) => north(s).filter(id => k === "wall" ? !(Z0(s).w || {})[id] && B.wallsOf(s, id) < top : !(Z0(s).g || {})[id]);
B.readyWhy = function (s, k, id) {
  if (!s.realm || !s.dark) return "Not now."; if (B.gloamActive(s)) return "It's here. There's no time now."; if (k === "fires" && Z0(s).f != null) return "They're lit."; if (k === "peace" && B.realmPeace(s)) return `It holds until ${B.dateAt(s, Z0(s).p.u)}.`; if (k === "penny" && penny(s)) return "They're paying it already.";
  if (C.READY[k].pick && !B.readyKeeps(s, k).length) return k === "wall" ? "There isn't a wall up there you could better." : "Every barn up there's full."; if (C.READY[k].pick && id && !B.readyKeeps(s, k).includes(id)) return "Not there."; return ""; };
function put(s, k, id, by) {
  const z = Z(s); if (k === "wall") { hold(s, id).walls = Math.min(top, B.wallsOf(s, id) + 1); z.w[id] = s.turn; } if (k === "grain") z.g[id] = s.turn; if (k === "fires") z.f = s.turn;
  if (k === "peace") { z.p = { u: s.turn + 12, by }; for (const w of s.realm.aiwars.slice()) if (!(w[3] && w[3].k === "crown")) s.realm.aiwars.splice(s.realm.aiwars.indexOf(w), 1); }
  if (k === "penny") z.m = s.turn; if (k === "peace" || k === "penny") for (const h of free(s)) W(s, h).op = clamp(W(s, h).op - 4, -100, 100);
  const t = C.READY[k].t(id); z.log.unshift({ y: s.year, t, by }); if (z.log.length > 16) z.log.pop(); news(s, `${cap(t)}: ${by} has ordered it.`); if (B.believe && id && C.HOUSES[hold(s, id).liege]) B.believe(s, hold(s, id).liege, 1, `${by} built there for it`);
}
// yours to order, when it's you: one a season
B.readyCost = (s, k) => { const J = C.READY[k], m = Z0(s).list ? 0.75 : 1; return { gold: Math.round(J.gold * m / 10) * 10, food: Math.round(J.food * m / 10) * 10 }; };
B.readyGoWhy = (s, k, id) => { if (!isKing(s)) return "Only a king can."; if (Z0(s).last === s.turn) return "One order a season. People have to hear it."; const c = B.readyCost(s, k); return B.readyWhy(s, k, id) || (s.gold < c.gold ? `Needs ${fmt(c.gold)} gold.` : s.food < c.food ? `Needs ${fmt(c.food)} food.` : ""); };
B.readyGo = function (s, k, id) {
  const w = B.readyGoWhy(s, k, id); if (w) return w; if (C.READY[k].pick && !id) return "Where?"; const c = B.readyCost(s, k); s.gold -= c.gold; s.food -= c.food; Z(s).last = s.turn; put(s, k, id, B.heroName(s)); chron(s, `Ordered ${C.READY[k].t(id)}.`, false);
  return { wall: `The masons at ${id ? hm(id) : ""} ask which way it ought to face. You tell them. They look at each other, and start digging on the north side.`, grain: `It goes up in nine days, with the harvest carts, and nobody's allowed to say what for. By the time it gets to ${id ? hm(id) : ""} everybody has a different idea, and all of them are cheerful.`, fires: `There's an old man at the third hill who's kept the wood dry for thirty-one years. Nobody told him to stop. The night they try it, you stand on the roof at Kingsreach and count: one, two, and then a long wait, and then all the rest at once.`,
    peace: `It's read out at every market cross on the same day. "By order" is in it four times. The odd thing is that it works. You can see them all sitting on their hands.`, penny: `They call it all sorts of things. It comes in, though, in little bags, and it goes out again the same week, on boots.` }[k];
};

/* ================= the Grey Candle ================= */
B.candleOff = s => !!(s.rdy && s.rdy.c > s.turn);
const asks = s => B.kfOn && B.kfOn(s) && B.kfN(s) >= 55;
B.candleWhy = function (s) { if (!s.origin) return "They've never looked at you."; if (B.candleOff(s)) return `They've been told, until ${B.dateAt(s, s.rdy.c)}.`; if (isKing(s)) return ""; return asks(s) ? "" : B.kfOn && B.kfOn(s) ? "You'd need the ear of whoever's on the throne: a standing of 55." : "Only a king can."; };
B.candleGo = function (s) {
  const w = B.candleWhy(s); if (w) return w; const me = isKing(s), p = me ? null : pro(fem(kn(s))), had = B.wf && B.wf(s); Z(s).c = s.turn + 20; if (had) { s.wf.hist.push({ name: s.wf.name, sex: s.wf.sex, end: "recalled", year: s.year }); s.wf.on = 0; s.wf.waitTo = s.turn + 20; } s.queue = s.queue.filter(q => !/^wf_/.test(q));
  s.crown.church.op = clamp(s.crown.church.op - (me ? 20 : 10), -100, 100); if (!me) B.kfGain(s, -10, "You asked for a great deal"); chron(s, me ? "Called the Grey Candle off." : `Asked ${kn(s)} to call the Grey Candle off, and it was done.`, true);
  return `${me ? "You write it yourself, so that there's nobody who can say that they were told why." : `"Whatever do you want that for?" says ${kn(s)}, and then holds up a hand. "No. Don't. I'm sure I'd only have to remember it." ${cap(p.he)} signs.`} ${had ? `${s.wf.name} is gone from the inn by Friday, and has left the room very clean.` : "It's one line. Nobody in grey is to come down any road of yours for five years."} The Hierarch would like it known that this was not discussed.`;
};
const _rsW = B.realmSeason; B.realmSeason = function (s) { const f = s.wf; if (B.candleOff(s)) { const w = s.wf || (s.wf = { n: 0, hist: [], mem: 0 }); w.on = 0; w.waitTo = Math.max(w.waitTo || 0, s.rdy.c); } const r = _rsW.apply(this, arguments); if (!s.dead && s.realm && s.crown && s.dark) B.readySeason(s); return r; };

/* ================= a king worth serving ================= */
B.kingBuilds = s => s.crown && s.crown.nw && s.crown.king && !s.crown.vacant && s.crown.nw.n === s.crown.king.name ? s.crown.nw : null;
B.tellOdds = s => { const t = B.kingTemper(s), h = s.crown.house; return clamp(({ just: 0.4, weak: 0.4, grasping: 0.15, cruel: 0.2, mad: 0.45 }[t] || 0.3) + B.kfN(s) / 250 + (B.belief && C.HOUSES[h] ? B.belief(s, h) * 0.12 : 0) + s.hero.stats.presence * 0.008, 0.05, 0.92); };
B.tellWhy = s => !B.kfOn(s) ? "There's nobody there to tell." : B.kingBuilds(s) ? "It's being done." : B.protector && B.protector(s) ? "" : !(B.nthOpen(s)) ? "You've nothing to tell yet." : s.crown.told != null && s.turn - s.crown.told < 4 ? `Not again before ${B.dateAt(s, s.crown.told + 4)}.` : "";
B.tellKing = function (s) {
  const w = B.tellWhy(s); if (w) return w; const K = s.crown, p = pro(fem(kn(s))), t = B.kingTemper(s); K.told = s.turn;
  if (!(B.protector && B.protector(s)) && !chance(s, B.tellOdds(s))) return ({ just: `${cap(p.he)} hears all of it, and asks good questions, and there's one that you can't answer. "Then I can't ask them for it," ${p.he} says. "Come back when you can."`, weak: `${cap(p.he)} agrees with every word. ${cap(p.he)} agrees with the next person, too, who's come about the swans.`, grasping: `"And what would it cost?" says ${kn(s)}. You tell ${p.him}. ${cap(p.he)} laughs until somebody has to fetch ${p.him} some water.`, cruel: `"Are you frightened?" says ${kn(s)}. ${cap(p.he)}'s really interested. You say that you are. "Good," ${p.he} says, and that's the end of it.`, mad: `"I know," says ${kn(s)}. "It writes to me." ${cap(p.he)} won't say anything else about it.` }[t] || `${kn(s)} thanks you for coming all this way.`) + " (You can try again in a year.)";
  K.nw = { n: kn(s), at: s.turn, by: s.hero.name, did: 0 }; if (B.kfGain) B.kfGain(s, 6, "You told the truth about the north"); if (B.believe && C.HOUSES[K.house]) B.believe(s, K.house, 2, "you sat them down and told them"); chron(s, `Told ${kn(s)} about the north, and was believed.`, true);
  return ({ just: `${cap(p.he)} doesn't say anything for a while. Then ${p.he} sends for the map, the big one, and it takes four people to unroll it. "Show me," ${p.he} says.`, weak: `"What do you want me to do?" says ${kn(s)}. You tell ${p.him}. "And you'd stand there?" ${p.he} says. "When I said it to them?" You say that you'd stand there.`, grasping: `"It'd take all of it?" says ${kn(s)}. "The mines? The tolls?" You say that it wouldn't leave so much as a spoon. You watch it go in.`, cruel: `"So it can't be frightened," says ${kn(s)}, slowly. You don't think that ${p.he}'s ever met one before.`, mad: `"There," says ${kn(s)}, to somebody who isn't in the room. "I told you that somebody would come." Then ${p.he} asks you, quite sensibly, how many masons.` }[t] || `${kn(s)} sends for a map.`) + ` There'll be something done about it every spring, while ${p.he} reigns.`;
};
const ORDER = { just: ["wall", "grain", "fires", "wall", "peace", "grain", "penny", "wall", "grain"], weak: ["grain", "fires", "wall", "grain", "wall", "penny"], grasping: ["penny", "wall", "wall", "fires", "grain", "penny"], cruel: ["wall", "peace", "wall", "penny", "fires", "wall"], mad: ["fires", "wall", "wall", "grain", "peace", "wall"] };
B.readyNext = function (s) { const t = B.kingTemper(s), L = (ORDER[t] || ORDER.just).filter(k => !B.readyWhy(s, k)), cnt = k => k === "wall" ? Object.keys(Z0(s).w || {}).length : k === "grain" ? Object.keys(Z0(s).g || {}).length : 0; const k = L.sort((a, b) => cnt(a) - cnt(b))[0]; return k ? { k, id: C.READY[k].pick ? B.readyKeeps(s, k)[0] : null } : null; };
B.readySeason = function (s) {
  const K = s.crown, N = K.nw; if (s.rdy && s.rdy.p && s.rdy.p.u === s.turn) news(s, "The King's peace has run out. Everybody's very polite about it, for a week.");
  if (N && K.king && N.n !== K.king.name && !K.vacant && !K.succ && s.title < 6) { const h = N.h, good = h && K.king.name.includes(first(h)), t = B.kingTemper(s), on = good || t === "just" && chance(s, 0.5); if (on) { K.nw = { n: K.king.name, at: s.turn, by: s.hero.name, did: 0 }; say(s, `${K.king.name} has gone on with it. ${good ? "There's a map on the wall at Kingsreach with your thumb-mark on it." : "Nobody had expected that."}`); } else { delete K.nw; if (N.did) say(s, `${K.king.name} has other things to pay for. What was built in the north stays built.`); } return; }
  // he's dying, or dead: what he leaves you
  if (N && N.did >= 2 && !N.last && (K.vacant || K.king && K.king.dies - s.turn <= 2) && s.title >= 4 && s.title < 6) { N.last = 1; s.queue.unshift("rd_list"); return; }
  if (!N || !B.kingBuilds(s) || s.season !== 0 || B.gloamActive(s) || K.rebel || B.kingTemper(s) === "weak" && chance(s, 0.35)) return;
  const n = B.readyNext(s); if (!n) return; put(s, n.k, n.id, kn(s)); N.did++; if (N.did === 1 || n.id) say(s, `${kn(s)} has kept ${pro(fem(kn(s))).his} word: ${C.READY[n.k].t(n.id)}.`);
};
ev({ id: "rd_list", valid: s => !!(s.crown && s.crown.nw && s.crown.nw.last === 1 && s.title >= 4 && s.title < 6), title: "A list",
  text: s => { const N = s.crown.nw, p = pro(fem(N.n)), L = Z0(s).log.filter(l => l.by === N.n), H = B.kingHeir && B.kingHeir(s), left = B.readyNext(s), wait = !s.crown.vacant; return `${wait ? `${N.n} has sent for you, and it's late, and they let you straight up. ${cap(p.he)}'s smaller than ${p.he} was. ${cap(p.he)} has something under the pillow, and it takes ${p.him} some time to find it.` : `It comes with a rider, two days after the news. ${N.n} had left it under the pillow, with your name on the outside.`}\n\nIt's a list. Most of it's been crossed out, very neatly, with a ruler: ${L.slice(0, 4).map(l => l.t).join("; ")}. ${left ? `There's one at the bottom that hasn't: ${C.READY[left.k].t(left.id)}.` : "There isn't one that hasn't."}${wait ? `\n\n"I did think that they'd laugh," ${p.he} says. "Nobody ever told me that they wouldn't."` : ""}${H ? `\n\n${H.name} is ${wait ? "on the stairs" : "in your hall by the end of the week, still in black"}, and wants to know what it's a list of.` : ""}`; },
  choices: s => { const N = s.crown.nw, H = B.kingHeir && B.kingHeir(s); return [
    ...(H ? [{ t: `Sit down with ${first(H.name)} and go through it`, hint: `If it's ${H.name} who's next, it goes on every spring, as it did.`, go: s2 => { const x = B.kingHeir(s2); s2.crown.nw.last = 2; s2.crown.nw.h = x.name; if (B.kfGain) B.kfGain(s2, 8, `You taught ${x.name} what the list was`); chron(s2, `Went through ${s2.crown.nw.n}'s list with ${x.name}, line by line.`, true); return `It takes most of the night. ${first(x.name)} asks about every one. At the end of it ${x.sex === "f" ? "she" : "he"} takes the ruler, and doesn't cross anything out, and puts it back where it was.`; } }] : []),
    { t: "Keep it", hint: "If it's ever you, you'll know what things cost: a quarter less for all of it.", go: s2 => { s2.crown.nw.last = 2; Z(s2).list = 1; chron(s2, `Was left a list by ${s2.crown.nw.n}.`, true); return `You put it in the book, at the back, where the washing used to be. It's got the price of nails in it.`; } },
    { t: "Have it read out, in the north", hint: "Renown +8. Every house up there believes it a step more.", go: s2 => { s2.crown.nw.last = 2; s2.renown += 8; for (const h of B.voices(s2)) if (B.houseHoldings(s2, h).some(id => C.NORTH.includes(C.HOLDINGS[id].prov))) B.believe(s2, h, 1, `${s2.crown.nw.n}'s list`); chron(s2, `Had ${s2.crown.nw.n}'s list read out in every keep in the north.`, true); return `They stand in the snow and listen to it. It's mostly about nails. An old woman at the back has got her hood off.`; } }]; } });

/* ================= what it's all worth, when it comes ================= */
const _br = B.nthBread; B.nthBread = (s, id) => Math.min(_br(s, id), Z0(s).g && Z0(s).g[id] != null ? 0.75 : 1);
const _sl = B.nthSlow; B.nthSlow = s => _sl(s) * (Z0(s).f != null ? 0.84 : 1);
const _ft = B.nthFight; B.nthFight = s => _ft(s) * (1 + (penny(s) ? 0.1 : 0) + Math.min(0.15, B.readyN(s) * 0.02));
const _dy = B.gcDays; if (_dy) B.gcDays = function (s, h, id) { return Math.max(0, _dy.apply(this, arguments) - (Z0(s).f != null ? 1 : 0)); };
const _eb = B.nthEbb; B.nthEbb = function (s) { const r = _eb.apply(this, arguments); if (s.rdy) { s.rdy.g = {}; } return r; };   // the bread's been eaten
const _od = B.onDeclareWar; B.onDeclareWar = function (s, h) { const r = _od ? _od.apply(this, arguments) : undefined; if (isKing(s) && B.realmPeace(s) && s.rdy.p.by === B.heroName(s)) { s.rdy.p.u = s.turn; s.renown = Math.max(0, s.renown - 15); say(s, "It was your peace. You've broken it yourself, and everybody's noticed (renown −15)."); } return r; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
