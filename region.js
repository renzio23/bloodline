/* v6.0.0: the province's word. A second road to High Lord, for a lord with one keep and no wish for anybody else's.
   The lords round you have troubles of their own. Now and then one of them asks. What you do is remembered by them, by name, and by
   whoever comes after them (at half weight). When most of a province's lords will say your name, and somebody can say it out loud
   (the Crown, or the great house that holds its seat, or all of the lords together with nobody's leave), you speak for the province. The
   family in the castle keeps the castle. A marriage to them, a trade route, a loan, a truce kept: they all count, because they're all
   reasons to answer when you call. Taking a neighbour's keep counts too.
   Nothing here is a chore. Nobody asks more than twice at once, and an ask that isn't answered goes away by itself.
   State: s.region = { p, asks: [{i, k, v, id, x, w, n, until}], deeds: [{p, id, who, k, t, n, w, d}], next, nid, named: {p, by, h, who, at, d, n}, gone }. Optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, ri, pick, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); }, arg = s => +(s.evArg || [])[0];
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^the /, "The "), HN = h => C.HOUSES[h].name, PN = p => C.PROVINCES[p].name, short = p => C.PROVINCES[p].short;
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him", He = p => cap(he(p)), first = p => p.name.replace(/^(Lord|Lady|Ser|Dame) /, "").split(" ")[0];
const Z = s => s.region || (s.region = { asks: [], deeds: [], next: s.turn + 2, nid: 1 }), Z0 = s => s.region || { asks: [], deeds: [], next: 0, nid: 1 };
const hold = (s, id) => s.realm.hold[id], list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
C.REGION = { need: 0.6, with: 54, writ: 400, crownOp: 10, houseOp: 35, fame: 300, settle: 32 };

// your province: where you live. And the lords in it who aren't you
B.homeProv = s => { const id = s.realm && s.title >= 4 && B.seatOf(s); return id ? HD(id).prov : null; };
B.regionLords = (s, p) => Object.keys(s.realm.hold).filter(id => HD(id) && HD(id).prov === p && id !== C.PROVINCES[p].seat && hold(s, id).lord && !B.isFallen(s, id));
// when you came to live here: the season you won land, or the season you moved into this province
B.regionSince = s => { const z = Z0(s), p = B.homeProv(s); if (z.since != null && z.home === p) return z.since; const e = (s.chronicle || []).find(e => e.n != null && /^(Founded House|Won |Took |Became (Lord|Lady) )/.test(e.t)); return z.home && z.home !== p ? s.turn : e ? e.n : s.turn; };
B.regionDeeds = (s, id) => Z0(s).deeds.filter(d => d.id === id);
function deed(s, id, k, w, t) { const L = hold(s, id).lord, z = Z(s); if (!L) return; z.deeds.push({ p: HD(id).prov, id, who: L.name, k, t, n: s.turn, w, d: B.date(s), by: s.hero.name }); while (z.deeds.length > 40) z.deeds.shift(); L.op = clamp((L.op || 0) + w * 4, 0, 100); }
B.regionDeed = deed;
// a deed is worth less after six years, less to a son than to the man it was done for, and never nothing
const worth = (s, L, d) => d.w * (s.turn - d.n > 24 ? 0.6 : 1) * (d.who === L.name ? 1 : 0.6);
const tookHere = (s, p) => s.grd ? s.grd.list.filter(g => g.why === "took" && g.hold && HD(g.hold) && HD(g.hold).prov === p && s.turn - g.at < 32 && hold(s, g.hold).liege === "you") : [];

/* What each lord would say if somebody asked, and why. Built only from things that happened and things anyone in the province can see. */
B.regionVoice = function (s, id) {
  const r = hold(s, id), L = r && r.lord; if (!L) return null; const p = HD(id).prov, h = r.liege, T = L.traits || [], good = [], bad = [];
  const out = (side, x) => ({ id, name: L.name, side, x: Math.round(x), good: good.sort((a, b) => b[0] - a[0]).map(g => g[1]), bad: bad.sort((a, b) => b[0] - a[0]).map(g => g[1]) });
  if (h === "you") { if (L.op >= 40) { good.push([50, "Sworn to you"]); return out("with", 60); } bad.push([50, "Sworn to you, and sorry about it"]); return out(L.op < 20 ? "against" : "unsure", L.op); }
  const W = s.realm.houses[h], tie = clamp((L.opL == null ? 50 : L.opL) / 50, 0.4, 1.6); let x = (L.op || 0) * 0.5;
  const D = B.regionDeeds(s, id).map(d => [worth(s, L, d) * 6, d]).sort((a, b) => b[0] - a[0]);
  let dd = 0; for (const [n, d] of D) { dd += n; (n >= 0 ? good : bad).push([Math.abs(n), `${d.t}${d.who === L.name ? "" : ` (in ${d.who}'s day)`}`]); } x += clamp(dd, -45, 45);
  if (s.dep && s.dep.routes && s.dep.routes["l:" + id]) { x += 9; good.push([9, "Trades with you"]); }
  const N = s.debts ? s.debts.notes.find(n => n.key === "l:" + id) : null, past = s.debts ? s.debts.past.find(n => n.of === hm(id) && ["paid", "forgiven", "gift"].includes(n.how)) : null;
  if (N && !N.war) { x += 7; good.push([7, "Your gold got them through"]); } else if (past) { x += 5; good.push([5, "Borrowed from you, and was treated fairly"]); }
  if (W) { const y = clamp(W.op * 0.22 * tie, -18, 14); x += y; if (W.op >= 25) good.push([y, `House ${HN(h)} speaks well of you`]); if (W.op <= -15) bad.push([-y, `House ${HN(h)} doesn't like you`]);
    if (W.war) { x -= 35; bad.push([35, `You're at war with House ${HN(h)}`]); } if (B.isAlly(s, h)) { x += 8; good.push([8, `You're family to House ${HN(h)}`]); } }
  const f = Math.min(9, s.renown / 40); x += f; if (f >= 6) good.push([4, "Has heard of you"]);
  if (s.infamy >= 15) { const y = Math.min(24, s.infamy * 0.5); x -= y; bad.push([y, "Has heard other things about you"]); }
  for (const g of tookHere(s, p)) { x -= 12; bad.push([13, `You took ${hm(g.hold)} by the sword`]); }
  const nw = C.REGION.settle - (s.turn - B.regionSince(s)); if (nw > 0) { x -= nw * 1.5; bad.push([nw * 1.5, nw > 8 ? "You've only just come" : "You're still the new one"]); }
  if (T.includes("proud")) x -= 4; if (T.includes("ambitious")) x -= 3; if (T.includes("coward")) x += 3;
  if (!good.length && !bad.length) bad.push([1, "Has no reason to, yet"]);
  return out(x >= C.REGION.with ? "with" : x < 12 ? "against" : "unsure", x);
};
B.regionCount = function (s, p) { const V = B.regionLords(s, p).map(id => B.regionVoice(s, id)).filter(Boolean), w = V.filter(v => v.side === "with").length; return { p, V, with: w, against: V.filter(v => v.side === "against").length, of: V.length, need: Math.min(V.length || 9, Math.max(3, Math.ceil(V.length * C.REGION.need))), all: Math.max(3, V.length - 1) }; };

/* ================= who can say it out loud ================= */
// each: { k, name, ok, why (why not), say (why they would), cost, after }
B.regionNamers = function (s, p) {
  const K = s.crown || {}, seat = C.PROVINCES[p].seat, h = hold(s, seat).liege, N = B.regionCount(s, p), out = [], R = s.realm;
  const enough = N.with >= N.need ? "" : `${N.with} of ${N.need} lords would say your name. They want to hear it from the lords first.`;
  const c = K.house, W = c && R.houses[c];
  if (c && c !== "you" && W && !K.vacant) { const nm = K.king.name, why = K.succ ? "There are three crowns this season. Come back when there's one." : W.war ? `You're at war with the Crown.` : s.infamy >= 40 ? `${nm} has heard what they call you.` : W.op < C.REGION.crownOp ? `${nm} doesn't know you well enough (opinion ${Math.round(W.op)}, needs ${C.REGION.crownOp}).` : s.renown < C.REGION.fame ? `The Crown puts its seal on names it's heard of (${fmt(s.renown)} of ${C.REGION.fame} renown).` : enough || (s.gold < C.REGION.writ ? `A royal writ costs ${fmt(C.REGION.writ)} gold in clerks.` : "");
    out.push({ k: "crown", name: nm, ok: !why, why, cost: C.REGION.writ, say: "A quiet province that pays its taxes, and somebody to write to.", after: h === c || !C.HOUSES[h] || h === "you" ? "" : `House ${HN(h)} keeps ${hm(seat)}, and wasn't asked${R.houses[h].op >= C.REGION.houseOp ? ", but likes you well enough" : " (−8)"}.` }); }
  if (C.HOUSES[h] && h !== c && B.houseStand(s, h) === "free") { const w = R.houses[h], kin = B.isAlly(s, h), liege = R.liege === h, need = kin || liege ? 15 : C.REGION.houseOp, nm = B.houseHead(s, h) || `House ${HN(h)}`, why = w.war ? `You're at war with them.` : w.op < need ? `${nm} would have to like you more (opinion ${Math.round(w.op)}, needs ${need}).` : enough;
    out.push({ k: "house", h, name: nm, ok: !why, why, cost: 0, say: kin ? "You're family. It's a way of keeping it in the family." : liege ? "You've knelt, and you've been useful. It's a way of keeping you both." : "Somebody has to sit through the quarrels, and it needn't be them.", after: `House ${HN(h)} keeps ${hm(seat)}, its lords and its rents. It asks you to keep the peace with it: break that, and this goes too.` }); }
  const why = N.with >= N.all ? "" : `All but one of them would have to say it: ${N.with} of ${N.all}.`, sour = [c && c !== "you" && W && !K.vacant ? c : null, C.HOUSES[h] && h !== c ? h : null].filter(x => x && R.houses[x].op < C.REGION.houseOp);
  out.push({ k: "lords", name: `The lords of ${PN(p)}`, ok: !why, why, cost: 0, say: "They'd be doing it anyway. This way it has a name.", sour, after: sour.length ? `Nobody gave them leave. ${list(sour.map(x => `House ${HN(x)}`))} will mind (−10).` : "Nobody will object." });
  return out;
};
B.regionOf = s => { const n = s.region && s.region.named; return n && s.region.gone == null ? n : null; };
B.regionWhy = function (s) { const p = B.homeProv(s); return !s.realm || s.title < 4 ? "Only a lord can speak for a province." : !p ? "You need a keep to speak from." : s.title >= 5 && (B.regionOf(s) || B.provincesHeld(s).includes(p)) ? "You speak for it already." : s.title >= 6 ? "You speak for all of them." : ""; };
B.regionAsk = function (s, k) {
  const bad = B.regionWhy(s); if (bad) return bad; const p = B.homeProv(s), n = B.regionNamers(s, p).find(x => x.k === k); if (!n) return "There's nobody there to ask."; if (!n.ok) return n.why;
  const R = s.realm, N = B.regionCount(s, p), seat = C.PROVINCES[p].seat, h = hold(s, seat).liege, z = Z(s), names = N.V.filter(v => v.side === "with").map(v => v.name), up = s.title < 5; s.gold -= n.cost;
  z.named = { p, by: k, h: n.h || (k === "crown" ? s.crown.house : null), who: n.name, at: s.turn, d: B.date(s), n: names.length, names: names.slice(0, 6) }; delete z.gone;
  if (k === "crown" && C.HOUSES[h] && h !== s.crown.house && R.houses[h] && R.houses[h].op < C.REGION.houseOp) R.houses[h].op = clamp(R.houses[h].op - 8, -100, 100);
  if (k === "lords") for (const x of n.sour) R.houses[x].op = clamp(R.houses[x].op - 10, -100, 100);
  if (up) { s.title = 5; X.sys(s, `[SYSTEM] Title gained: High ${s.hero.sex === "f" ? "Lady" : "Lord"}.`); s.milestones.v02a = 1; }
  const how = k === "crown" ? `by the Crown's writ, under ${n.name}'s seal` : k === "house" ? `at ${n.name}'s own table` : "by the word of its lords, and nobody's leave";
  chron(s, up ? `Became High ${s.hero.sex === "f" ? "Lady" : "Lord"} of ${short(p)}, ${how}, with ${names.length} lords behind ${s.hero.sex === "f" ? "her" : "him"}. No keep changed hands.` : `Was named to speak for ${short(p)}, ${how}.`, true);
  if (B.news) B.news(s, `${B.heroName(s)} speaks for ${PN(p)}, ${how}.`); if (B.houseHist && C.HOUSES[h]) B.houseHist(s, h, `${B.heroName(s)} was named to speak for ${PN(p)}. ${hm(seat)} stayed theirs.`);
  s.stop = s.stop || "title"; const t = `${k === "crown" ? "The writ comes with a seal the size of a saucer." : k === "house" ? `${n.name} says it at supper, between the fish and the meat, as if it had been true for a while.` : `They say it one at a time, in a barn, because nobody's hall would do.`} ${list(names.slice(0, 4))}${names.length > 4 ? ` and ${names.length - 4} more` : ""} ${names.length === 1 ? "is" : "are"} there to hear it. ${C.HOUSES[h] ? `House ${HN(h)} keeps ${hm(seat)}.` : ""} You keep ${hm(B.seatOf(s))}. And when ${PN(p)} is in trouble, it's you they'll send for.`;
  z.named.say = t; X.openEvent(s, "region_named"); return t;
};
ev({ id: "region_named", valid: s => !!(B.regionOf(s) && B.regionOf(s).say), title: s => s.title === 5 ? `High ${s.hero.sex === "f" ? "Lady" : "Lord"} of ${short(B.regionOf(s).p)}` : `You speak for ${short(B.regionOf(s).p)}`, text: s => B.regionOf(s).say,
  choices: s => { const n = B.regionOf(s), end = s2 => { delete n.say; }; return [
    { t: "Ask them all to stay for supper", hint: "The lords who came think better of you.", go: s2 => { end(s2); for (const id of B.regionLords(s2, n.p)) if (B.regionVoice(s2, id).side === "with") hold(s2, id).lord.op = clamp((hold(s2, id).lord.op || 0) + 5, 0, 100); return "There aren't enough chairs. Two lords who haven't spoken since a wedding share a bench, and by the time anyone notices they're sharing a joint of mutton."; } },
    { t: "Ask what's wrong with the roads", hint: "Straight to work. Somebody will take you at your word.", go: s2 => { end(s2); Z(s2).next = s2.turn + 1; return "There's a silence. Then everybody starts at once."; } }]; } });

/* ================= when somebody asks ================= */
// v: which telling; w: does the claim lie with the lord who sits there (heir)
const WHO = (s, a) => { const n = (a.n * 37 + a.i * 13) >>> 0, x = n % 2 ? "f" : "m", N = C.NAMES[x]; return { name: `${N[n % N.length]} ${(hold(s, a.id).lord || {}).house || C.MINOR_SURNAMES[n % C.MINOR_SURNAMES.length]}`, sex: x }; };
const L1 = (s, a) => hold(s, a.id).lord, L2 = (s, a) => hold(s, a.x).lord, grain = (s, a) => Math.max(40, Math.round(HD(a.id).levy * 0.09 / 10) * 10), bridge = (s, a) => Math.max(120, Math.round((HD(a.id).levy + (a.x ? HD(a.x).levy : 0)) * 0.08 / 10) * 10), spears = (s, a) => Math.max(60, Math.round(a.men * 0.7 / 10) * 10);
const FEUD = [["the mill", "a second mill"], ["the ford", "a bridge"], ["the bell", "a second bell"]];
const others = (s, a, n) => { for (const id of B.regionLords(s, HD(a.id).prov)) if (id !== a.id && id !== a.x) hold(s, id).lord.op = clamp((hold(s, id).lord.op || 0) + n, 0, 100); };
const done = (s, a) => { const z = Z(s); z.asks = z.asks.filter(q => q !== a); };
const sitOdds = s => clamp(0.35 + s.hero.stats.presence * 0.025 + s.hero.stats.cunning * 0.01, 0.2, 0.9);
const ASK = {
  bread: { t: (s, a) => ["The bottom of the barn", "Somebody else's rats", "A cold spring"][a.v], line: (s, a) => `${hm(a.id)} is hungry`,
    x: (s, a) => { const L = L1(s, a); return [`${L.name} of ${hm(a.id)} has written to you. It takes ${him(L)} a page to say it. The page is mostly about the weather. The last line says the barn is swept, and there are eleven weeks to go.`,
      `It was rats, says ${L.name}. ${He(L)} has come ${he(L) === "she" ? "herself" : "himself"}, to ask, and keeps saying it was rats, as if you'd said it wasn't. "It was a good harvest," ${he(L)} says. "Ask anyone. You should see the size of the rats."`,
      `The frost came back to ${hm(a.id)} in the third week of spring, and it took everything that had believed it. ${L.name} doesn't ask for anything. ${He(L)} asks if you happen to know of anybody who's selling.`][a.v]; },
    c: (s, a) => { const L = L1(s, a), f = grain(s, a); return [
      { t: "Send the carts", hint: `${fmt(f)} food, and no paper to sign.`, req: s2 => s2.food < f ? `Needs ${fmt(f)} food.` : null, go: s2 => { s2.food -= f; deed(s2, a.id, "bread", 3, "You sent bread when the barn was empty"); return `Nine carts go over the hill. Eight come back. The ninth, ${first(L)} writes, is a very good cart, and could ${he(L)} give you something for it. You let ${him(L)} have the cart.`; } },
      { t: "Sell them the grain at last year's price", hint: `${fmt(f)} food for ${fmt(Math.round(f * 0.5))} gold.`, req: s2 => s2.food < f ? `Needs ${fmt(f)} food.` : null, go: s2 => { s2.food -= f; s2.gold += Math.round(f * 0.5); deed(s2, a.id, "bread", 1, "You sold bread at a fair price in a bad year"); return `It's a fair price. It's a very fair price, in the circumstances. ${first(L)} pays it in small coins, and thanks you, and counts them twice.`; } },
      { t: "Wish them luck", go: () => `You write back about the weather.` }]; } },
  raid: { t: (s, a) => ["Smoke in the morning", "Forty men and a flag", "They took the geese"][a.v], line: (s, a) => `Riders are burning farms round ${hm(a.id)}`,
    x: (s, a) => { const L = L1(s, a), h = hold(s, a.id).liege; return [`There's smoke over ${hm(a.id)}, three mornings running. ${L.name} has men, and they're on the walls. The farms aren't on the walls.${C.HOUSES[h] ? ` House ${HN(h)} has promised to send somebody. It promised in the spring, too.` : ""}`,
      `They've got a flag, says ${L.name}'s rider. That's what's upsetting people. When they were just robbers you knew where you were. About ${fmt(a.men)} of them, and a flag with a hand on it.`,
      `${L.name} would like it understood that this isn't about the geese. But they did take the geese. Then they came back for the barn the geese had been in, and the man who'd been in the barn.`][a.v] + ` There are about ${fmt(a.men)} riders.`; },
    c: (s, a) => { const L = L1(s, a), g = spears(s, a); return [
      { t: "Ride over there", hint: `A battle: about ${fmt(a.men)} riders. ${first(L)} will bring who ${he(L)} can.`, req: s2 => B.men(s2) ? null : "You have no men.", stay: 1, go: s2 => { X.startBattle(s2, { name: `The riders at ${hm(a.id)}`, place: B.placeOf(a.id), terrainOverride: HD(a.id).terrain, att: "you", enemy: X.enemyArmy(s2, "raiders", a.men), enemyName: "the riders", allies: [{ name: `${L.house} men`, type: "host", men: Math.round(hold(s2, a.id).levy * 0.15), q: HD(a.id).q || 1 }], chain: "region", war: { kind: "region", keep: a.id, who: L.name }, intro: `${L.name} is waiting for you at the crossroads with everyone who owns a spear, and one man who's brought a rake.` }); return ""; } },
      { t: "Pay for some spears", hint: `${fmt(g)} gold. They'll hold the farms till the riders get bored.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; deed(s2, a.id, "raid", 2, "You paid for the spears that held the farms"); return `The riders look at the spears for a week and go and be somebody else's trouble. ${first(L)} has kept one of the spears. It's over the door.`; } },
      { t: "It isn't your land", go: s2 => { hold(s2, a.id).pros = clamp(B.prosOf(s2, a.id) - 6, 0, 100); return `It isn't. They stop by themselves in the end, when there's nothing left to stop at.`; } }]; } },
  heir: { t: (s, a) => ["Two wills", "The other cousin", "The seal on the letter"][a.v], line: (s, a) => `Who does ${hm(a.id)} belong to?`,
    x: (s, a) => { const L = L1(s, a), p = WHO(s, a), h = hold(s, a.id).liege; return `${[`${L.name} sits in ${hm(a.id)}. ${p.name} has come to say that ${he(p)} should. There are two wills. They'd both like somebody to read them who isn't related to anyone.`,
      `${p.name} is the old lord's elder brother's child, and has been abroad, and is back. ${L.name} is the younger brother's, and wasn't abroad. They've agreed on you. It's the only thing they have agreed on, and they've each brought their own ink.`,
      `${p.name} has a letter in the old lord's hand, giving ${him(p)} ${hm(a.id)}. ${L.name} has ${hm(a.id)}. "Only read it," says ${first(p)}. "That's all I've ever asked anybody."`][a.v]} ${a.w ? [`The second will is dated on a day the old lord spent, as everybody in the room remembers, unconscious.`, `The parish book is quite clear, once you find the page. Somebody had stuck it to the next one.`, `The wax is a fine red. The house only ever had the brown.`][a.v] : [`The first will has been scraped, and written over. You can see it if you tilt it.`, `The parish book is quite clear, once you find the page. ${first(L)} looks out of the window while you find it.`, `It's the old lord's hand. You've seen it before. So has ${first(L)}, who has gone very quiet.`][a.v]}${C.HOUSES[h] && s.realm.houses[h] ? ` House ${HN(h)} has let it be known that it would rather not have any changes.` : ""}`; },
    c: (s, a) => { const L = L1(s, a), p = WHO(s, a), h = hold(s, a.id).liege, W = s.realm.houses[h], g = 250;
      const swap = s2 => { const r = hold(s2, a.id), o = r.lord; r.lord = Object.assign({}, o, { name: `${p.sex === "f" ? "Lady" : "Lord"} ${p.name}`, sex: p.sex, traits: ["honourable"].filter(t => C.LORD_TRAITS[t]), op: 45, opL: 40 }); for (const k of ["head", "tenure", "answers", "swore", "refused", "dominated", "gift"]) delete r.lord[k]; if (s2.dep && s2.dep.routes) { /* the route belongs to the keep */ } };
      return [
      { t: `${first(L)} keeps it`, hint: `${L.name} stays.`, go: s2 => { if (a.w) { deed(s2, a.id, "heir", 4, "You read the will aloud, and read it right"); others(s2, a, 3); return `You read it out. You read out the date, and then you wait, and somebody at the back says, "But he was —" and sits down. ${first(p)} goes a long way away. ${first(L)} doesn't say anything until the door's shut.`; }
        deed(s2, a.id, "heir", 1, "You let a bad will stand"); others(s2, a, -4); return `${first(L)} keeps ${hm(a.id)}. ${He(L)} shakes your hand for rather too long. ${first(p)} folds the thing up along its old folds. By the end of the week the whole province has read it.`; } },
      { t: `It's ${first(p)}'s`, hint: `${p.name} gets ${hm(a.id)}.${W && h !== "you" ? ` House ${HN(h)} won't like it (−6).` : ""}`, go: s2 => { swap(s2); if (W && h !== "you") W.op = clamp(W.op - 6, -100, 100); if (B.news) B.news(s2, `${p.name} has ${hm(a.id)}, on ${B.heroName(s2)}'s word.`);
        if (!a.w) { deed(s2, a.id, "heir", 4, "You gave them back what was theirs"); others(s2, a, 3); chron(s2, `Gave ${hm(a.id)} back to ${p.name}, whose it was.`); return `Nobody speaks. Then ${first(L)} takes a key off ${his(L)} belt, and it takes ${him(L)} some time, because it's been there for years. ${first(p)} says ${he(L)} can stay until the spring. You hadn't told ${him(p)} to say that.`; }
        deed(s2, a.id, "heir", 1, "You gave them a keep that wasn't theirs"); others(s2, a, -4); return `${first(p)} is delighted. ${He(p)} is so delighted that several people look at the ink again. ${first(L)} leaves by the kitchen, and the cook goes too.`; } },
      { t: "See what it's worth to them", hint: `${fmt(g)} gold from whoever pays more. The others will hear.`, go: s2 => { s2.gold += g; s2.infamy += 2; others(s2, a, -6); const keep = L.op >= 30; if (!keep) swap(s2); deed(s2, a.id, "heir", -1, "You sold the verdict"); return `It's ${keep ? first(L) : first(p)}. ${fmt(g)} gold. It's a good price for a paragraph. Your clerk writes it down very neatly, and asks if he can go home. Infamy +2.`; } }]; } },
  feud: { t: (s, a) => ["The mill", "The ford", "Whose bell it is"][a.v], line: (s, a) => `${hm(a.id)} and ${hm(a.x)} aren't speaking`,
    x: (s, a) => { const L = L1(s, a), M = L2(s, a); return [`There's one mill between ${hm(a.id)} and ${hm(a.x)}, and there's a wheel on it, and last week somebody took the wheel. ${L.name} says it was ${M.name}. ${M.name} says it was ${his(M)} wheel. The miller would like you to know that he's a miller.`,
      `The ford's on ${L.name}'s side in summer and on ${M.name}'s in winter. They've each put a man there to take the toll. The men have become friends, and share a hut. It's the lords who've stopped going to the same church.`,
      `When the abbey fell down, ${L.name} got the lead and ${M.name} got the bell. Or the other way about. There were thirty men in a field on Sunday over it, with sticks, and one of them had something that wasn't a stick.`][a.v]; },
    c: (s, a) => { const L = L1(s, a), M = L2(s, a), g = bridge(s, a), q = sitOdds(s); return [
      { t: "Sit between them", hint: `A day of your life. About ${Math.round(q * 100)}% they shake hands (presence).`, go: s2 => { if (chance(s2, q)) { deed(s2, a.id, "feud", 2, `You sat between them and ${hm(a.x)}`); deed(s2, a.x, "feud", 2, `You sat between them and ${hm(a.id)}`); return `It takes until dark. Most of it's about something else: a wedding, years ago, and who wasn't asked. You don't say very much. ${first(L)} laughs first. By the time the candles are in, you could go home, and nobody would notice.`; }
        L.op = clamp((L.op || 0) + 2, 0, 100); return `By noon they're on to each other's grandfathers. You go home with a headache and a goose, which one of them gave you, and which turns out to be the other one's.`; } },
      { t: `Give them ${FEUD[a.v][1]}`, hint: `${fmt(g)} gold, and nobody has to be wrong.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; deed(s2, a.id, "feud", 2, `You built ${FEUD[a.v][1]}`); deed(s2, a.x, "feud", 2, `You built ${FEUD[a.v][1]}`); for (const id of [a.id, a.x]) hold(s2, id).pros = clamp(B.prosOf(s2, id) + 5, 0, 100); return `It's done by the autumn. They both come to see it. They stand at opposite ends, and say it's very good, and then ${first(M)} walks to the middle to look at something, and ${first(L)} goes to see what it is.`; } },
      { t: `${first(L)}'s in the right`, hint: `${hm(a.id)} will remember. So will ${hm(a.x)}.`, go: s2 => { deed(s2, a.id, "feud", 2, `You took their side against ${hm(a.x)}`); deed(s2, a.x, "feud", -2, `You took ${hm(a.id)}'s side`); return `You say so. ${first(L)} nods as if ${he(L)}'d known you would. ${first(M)} nods too. It's a different nod.`; } },
      { t: `${first(M)}'s in the right`, hint: `${hm(a.x)} will remember. So will ${hm(a.id)}.`, go: s2 => { deed(s2, a.x, "feud", 2, `You took their side against ${hm(a.id)}`); deed(s2, a.id, "feud", -2, `You took ${hm(a.x)}'s side`); return `You say so. ${first(M)} is so surprised that ${he(M)} asks you to say it again.`; } }]; } },
  road: { t: (s, a) => ["The road that isn't", "A roof for the market", "Eleven miles of mud"][a.v], line: (s, a) => `${hm(a.id)} wants to know if you'd go halves`,
    x: (s, a) => { const L = L1(s, a); return [`There's a road through ${PN(HD(a.id).prov)}, on the map. ${L.name} has been thinking about it. If everybody mended the bit outside their own door, ${he(L)} says, there'd be a road. Nobody's going first. "You could go first," says ${first(L)}.`,
      `It rains on the market at ${hm(a.id)}. It's rained on it since there was one. ${L.name} has drawn a roof. It's a good drawing, there's a little man under it, selling cheese. He's dry.`,
      `It's eleven miles from ${hm(a.id)} to anywhere, and a cart does it in two days, and an ox drowned. ${L.name} isn't asking for charity. ${He(L)}'s got the stone. It's the men, and the carts, and somebody the other lords will lend them to.`][a.v]; },
    c: (s, a) => { const L = L1(s, a), g = Math.max(250, Math.round(B.regionLords(s, HD(a.id).prov).reduce((n, id) => n + HD(id).levy, 0) * 0.03 / 10) * 10); return [
      { t: "Go first", hint: `${fmt(g)} gold. Every keep in ${PN(HD(a.id).prov)} is a little better off for it.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; for (const id of Object.keys(s2.realm.hold)) if (HD(id) && HD(id).prov === HD(a.id).prov) hold(s2, id).pros = clamp(B.prosOf(s2, id) + 4, 0, 100); deed(s2, a.id, "road", 2, "You went first"); for (const id of B.regionLords(s2, HD(a.id).prov)) if (id !== a.id) deed(s2, id, "road", 1, "Your gold is in the road outside"); Z(s2).road = s2.turn; return `You go first. ${first(L)} goes second. After that they're nearly racing. In the last week a lord you've met twice comes and stands by the edge with his sleeves rolled up, and asks if there's anything he could lift.`; } },
      { t: "Go halves", hint: `${fmt(Math.round(g / 2))} gold. It'll reach ${hm(a.id)}, and stop.`, req: s2 => s2.gold < Math.round(g / 2) ? `Needs ${fmt(Math.round(g / 2))} gold.` : null, go: s2 => { s2.gold -= Math.round(g / 2); hold(s2, a.id).pros = clamp(B.prosOf(s2, a.id) + 6, 0, 100); deed(s2, a.id, "road", 2, "You went halves"); return `It's a very good half. ${first(L)} has had both your names cut on a stone at the end of it, where it stops, in a field.`; } },
      { t: "Not this year", go: () => `"No," says ${first(L)}. "Well. I'd drawn it anyway."` }]; } }
};
C.REGION_ASKS = Object.keys(ASK);
const live = (s, a) => a && ASK[a.k] && L1(s, a) && !B.isFallen(s, a.id) && (!a.x || (L2(s, a) && !B.isFallen(s, a.x))) && a.until > s.turn;
B.regionAsks = s => !s.realm ? [] : Z0(s).asks.filter(a => live(s, a)).map(a => ({ i: a.i, k: a.k, id: a.id, t: ASK[a.k].t(s, a), line: ASK[a.k].line(s, a), left: a.until - s.turn }));
const askOf = s => Z0(s).asks.find(a => a.i === arg(s));
B.regionOpen = function (s, i) { const a = Z0(s).asks.find(a => a.i === +i); if (!live(s, a) || s.pending || s.dead) return false; X.openEvent(s, "region_ask:" + a.i); return !!s.pending; };
B._evmap = null;
ev({ id: "region_ask", valid: s => live(s, askOf(s)), title: s => { const a = askOf(s); return a ? ASK[a.k].t(s, a) : "Too late"; }, text: s => { const a = askOf(s); return a ? ASK[a.k].x(s, a) : "It's been settled without you."; },
  choices: s => { const a = askOf(s); if (!a) return [{ t: "Go on", go: () => "" }]; return ASK[a.k].c(s, a).map(c => Object.assign({}, c, { go: s2 => { const b = askOf(s2); if (!live(s2, b)) return "It's been settled without you."; done(s2, b); return c.go(s2); } })).concat([{ t: "Let me think about it", hint: `They'll wait ${a.until - s.turn} more season${a.until - s.turn === 1 ? "" : "s"}.`, go: () => "" }]); } });
X.CHAIN.region = function (s, res, b) {
  const w = b.war || {}, id = w.keep, L = id && hold(s, id) && hold(s, id).lord; if (!L) return;
  if (res === "won") { deed(s, id, "raid", 3, "You came when the farms were burning"); X.gain(s, { renown: 3 }); say(s, `The riders are gone. ${L.name} walks round the field afterwards with a lantern, looking for anyone of yours. Renown +3.`); }
  else if (res === "declined") say(s, `You turned back. From the walls of ${hm(id)}, ${L.name} watched you do it.`);
  else { L.op = clamp((L.op || 0) + 6, 0, 100); say(s, `You lost. But ${L.name} saw who came, and who didn't.`); }
};

/* ================= a season in the province ================= */
B.regionSeason = function (s) {
  if (!s.realm || s.dead || s.title < 4 || s.title >= 6) return; const p = B.homeProv(s); if (!p) return; const z = Z(s); if (z.home !== p) { z.since = B.regionSince(s); z.home = p; }
  z.asks = z.asks.filter(a => { if (live(s, a) && HD(a.id).prov === p) return true; if (live(s, Object.assign({}, a, { until: s.turn + 1 })) && a.until <= s.turn) say(s, `${hm(a.id)} didn't wait for you.`); return false; });
  if (z.named && z.gone == null) keepWord(s, z);
  if (s.turn < z.next || z.asks.length >= 2 || s.siege) return;
  const L = B.regionLords(s, p).filter(id => { const h = hold(s, id).liege; return h === "you" || !(s.realm.houses[h] && s.realm.houses[h].war); }).filter(id => !z.asks.some(a => a.id === id || a.x === id) && !hold(s, id).trouble && !B.inField(s, id)); if (!L.length) return;
  // whoever has least reason to think of you asks first: the world is mostly people you haven't met
  const W = L.map(id => ({ id, n: B.regionDeeds(s, id).length })).sort((a, b) => a.n - b.n), low = W.filter(w => w.n === W[0].n).map(w => w.id), id = pick(s, low), last = z.last, can = ["raid", "feud", "heir", "road", "bread"].filter(k => k !== last && (k !== "feud" || L.length > 1) && (k !== "heir" || (!hold(s, id).lord.head && hold(s, id).liege !== "you" && (z.heir == null || s.turn - z.heir > 16))) && (k !== "road" || s.turn - (z.road == null ? -99 : z.road) > 32) && (k !== "bread" || B.prosOf(s, id) < 55 || s.realm.harvest <= 1));
  if (!can.length) return; const k = can.includes("bread") && chance(s, 0.4) ? "bread" : pick(s, can), a = { i: z.nid++, k, v: ri(s, 0, 2), id, n: s.turn, until: s.turn + 5 };
  if (k === "feud") a.x = pick(s, L.filter(x => x !== id)); if (k === "heir") { a.w = chance(s, 0.5) ? 1 : 0; z.heir = s.turn; } if (k === "raid") a.men = Math.max(60, Math.round(HD(id).levy * X.rf(s, 0.12, 0.26) / 10) * 10);
  z.asks.push(a); z.last = k; z.next = s.turn + ri(s, 4, 7); say(s, `${ASK[k].line(s, a)}. Somebody has asked for you (Realm, Houses).`);
};
// what was given can be taken back: by whoever gave it, if you broke with them, or by the lords, if they've stopped meaning it
function keepWord(s, z) {
  const n = z.named, W = n.h && s.realm.houses[n.h], N = B.regionCount(s, n.p); let t = "";
  if (B.homeProv(s) !== n.p && !B.mineAll(s).some(id => HD(id).prov === n.p)) t = `You've left ${PN(n.p)}. Somebody else will have to be sent for.`;
  else if (n.by !== "lords" && W && W.war && (n.by === "house" || s.crown.house === n.h)) t = `${n.by === "crown" ? "The writ is read out again in Kingsreach, and torn." : `House ${HN(n.h)} says at supper that you never spoke for anyone.`} You're at war with the ones who named you.`;
  else if (N.of && N.with < Math.ceil(N.need / 2)) { z.thin = (z.thin || 0) + 1; if (z.thin === 2) say(s, `Fewer lords come when you ask, in ${PN(n.p)}: ${N.with} of ${N.of} would say your name.`); if (z.thin >= 8) t = `The lords of ${PN(n.p)} have stopped sending for you. Nobody announced it.`; } else delete z.thin;
  if (t) { z.gone = s.turn; delete z.thin; say(s, t); chron(s, `No longer spoke for ${short(n.p)}.`, true); }
}
const _rs = B.realmSeason; B.realmSeason = function (s) { _rs.apply(this, arguments); B.regionSeason(s); };

/* ================= what it is to be the one they send for ================= */
// the title carries the province's name; when you ride to a keep besieged in your province, its lords come too
const _lt = B.lordTitle; B.lordTitle = s => { const n = s.title === 5 && !B.provincesHeld(s).length && B.regionOf(s); return n ? `High ${s.hero.sex === "f" ? "Lady" : "Lord"} of ${short(n.p)}` : _lt(s); };
B.regionGuard = function (s) { const n = B.regionOf(s); if (!n || s.title !== 5) return []; const T = s.realm.threats.filter(t => HD(t.id).prov === n.p && t.rode === s.turn); if (!T.length) return [];
  return B.regionLords(s, n.p).filter(id => hold(s, id).liege !== "you" && !T.some(t => t.house === hold(s, id).liege || t.id === id) && B.regionVoice(s, id).side === "with").map(id => { return { name: `${hold(s, id).lord.name}'s men`, type: "host", men: Math.round(hold(s, id).levy * 0.35), q: HD(id).q || 1, turn: 0 }; }).filter(u => u.men > 0); };
const _cb = B.callBanners; B.callBanners = function (s) { const r = _cb.apply(this, arguments), G = B.regionGuard(s); if (G.length) { r.units = r.units.concat(G); r.lines.push(`${list(G.map(u => u.name.replace(/'s men$/, "")))} came too. Nobody had to send for them.`); } return r; };
// the other way to be High Lord, beside the seat and the three oaths
const _hp = B.highLordProgress; B.highLordProgress = function (s) { const P = _hp(s), p = B.homeProv(s); if (p) { const N = B.regionCount(s, p); if (N.of >= 2) P.reqs.push({ t: `Or: speak for ${short(p)}`, ok: N.with >= N.need, v: `${N.with}/${N.need}`, or: 1 }); } return P; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
