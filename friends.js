/* v8.1.0 (Renzio, 27 Dec 2026): a bond you can read, and friends before vassals.
   A lesser lord doesn't swear to you while you aren't his high lord or his king. Won over by talk, gold, an agent, a debt or a claim, he's your
   friend: he keeps his lord, pays him, and sends you men when you ask. Won by a threat he's afraid, for as long as you're the stronger. Held by the
   Mind he's yours, and nobody can tell. He swears out loud the day you hold his region's seat, or the crown, or his lord's house is gone, or in a war
   between the two of you. And his lord, if he finds out, has something to say.
   State: lord.fr = { k: "friend"|"afraid"|"mind", t, how, known (his lord knows, since), ok (and lets it be), home (house: sitting out your war with it), host: {n, uid, until} }.
   s.frn.seat = { [keep]: the turn he may ask again }: the lord of a region's own seat, offering to open it.
   houses[h].ct = { a (answers so far), at, prom (your word to stop, until), k (which answer) }. s.frn = { news: turn }. All optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); }, arg = (s, i = 0) => (s.evArg || [])[i];
const HD = id => C.HOLDINGS[id], hm = id => HD(id) ? HD(id).name.replace(/^The /, "the ") : "", HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, W = (s, h) => s.realm.houses[h], hold = (s, id) => s.realm.hold[id];
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him", first = n => B.given(n);
const nick = n => { const m = /^(Lord|Lady|King|Queen|Prince|Princess|Ser|Dame) (\S+)/.exec(n || ""); return m ? `${m[1]} ${m[2]}` : B.given(n || ""); };
const news = (s, t) => B.news && B.news(s, t), hist = (s, h, t) => B.houseHist && B.houseHist(s, h, t), list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
const hash = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ h >>> 13) >>> 0; };
const like = (s, h, n) => { if (W(s, h)) W(s, h).op = clamp(W(s, h).op + n, -100, 100); };
C.FRIEND = { join: 60, home: 40, afraid: 3, rest: 4, word: 12 };

/* ================= who may swear, and who's a friend ================= */
const lordOf = (s, id) => { const r = s.realm && hold(s, id); return r && r.liege !== "you" && r.lord && !HD(id).seat && !B.isFallen(s, id) ? r.lord : null; };
B.friendOf = (s, id) => { const L = lordOf(s, id); return L && L.fr ? L.fr : null; };
B.friendsOf = (s, h) => !s.realm ? [] : Object.keys(s.realm.hold).filter(id => B.friendOf(s, id) && (!h || hold(s, id).liege === h));
const throne = s => s.title >= 6 && s.crown && s.crown.house === "you";
// why he could kneel today: "seat" | "king" | "fallen" | "war", or "" when he has a lord and it isn't you
B.oathNow = function (s, id) { const r = hold(s, id), h = r && r.liege; if (!r) return ""; if (h === "you") return "sworn"; return B.provOwner(s, HD(id).prov) === "you" ? "seat" : throne(s) ? "king" : !C.HOUSES[h] || B.houseEnded(s, h) ? "fallen" : W(s, h) && W(s, h).war ? "war" : ""; };
/* he's come round. o: { op, k, how }. Returns true if he swore, false if he's a friend with a lord of his own */
// when he'll swear, in words. Whoever sits in a region's own seat can't wait for you to take it from him
B.oathWhen = (s, id, war) => { const p = C.PROVINCES[HD(id).prov], L = lordOf(s, id), j = war && L && L.fr && B.friendWar(s, id) === "join" ? `, or you're at war with House ${HN(hold(s, id).liege)}` : ""; return p.seat === id ? s.title >= 5 ? `you say the word${j}` : `${B.seatNeeds(s, id) ? "one more lord there is" : "the others there are"} with you, or the crown's yours${j}` : `you hold ${hm(p.seat)}, or the crown${j}`; };
// the lord who sits in a region's own seat is a different matter: he can open it, and then you're the one the others there answer to.
// How many more of them must be with you first (yours already, or friends there), so that it's the region's word and not one man's
const nearSeat = (s, id) => B.friendsOf(s).filter(x => x !== id && HD(x).prov === HD(id).prov && B.friendOf(s, x).k !== "afraid");
B.seatNeeds = (s, id) => s.title >= 5 ? 0 : Math.max(0, 1 - B.sworn(s).length - nearSeat(s, id).length);
B.seatReady = (s, id) => { const f = B.friendOf(s, id); return !!f && f.k !== "afraid" && !f.host && C.PROVINCES[HD(id).prov].seat === id && s.title >= 4 && !B.oathNow(s, id) && !B.seatNeeds(s, id); };
B.winOver = function (s, id, o) {
  const r = hold(s, id), L = r.lord, h = r.liege; L.op = clamp(Math.max(L.op || 0, o.op), 0, 100); const w0 = B.oathNow(s, id); if (w0) { swear(s, id); if (w0 === "named" && C.HOUSES[h]) like(s, h, -8); return true; }
  L.fr = { k: o.k || "friend", t: s.turn, how: o.how }; if (B.folkFor) B.folkFor(s, id); chron(s, L.fr.k === "afraid" ? `${L.name} of ${hm(id)} does what you ask, out of fear.` : `${L.name} of ${hm(id)} became your friend. House ${HN(h)} is still ${his(L)} lord.`);
  if (B.tellPage && L.fr.k === "friend") B.tellPage(s, { k: "friend", big: 1, t: `${nick(L.name)} is your friend`, ep: hm(id), x: `House ${HN(h)} is still ${his(L)} lord, and gets ${his(L)} rent. You get ${his(L)} letters, and ${his(L)} men when you ask. ${cap(he(L))}'ll swear to you the day ${he(L)} can: when ${B.oathWhen(s, id, 1)}.` });
  return false;
};
function swear(s, id) { const r = hold(s, id), L = r.lord, h = r.liege; r.was = h; r.liege = "you"; L.swore = s.turn; delete L.fr; delete r.refusedSeat; if (C.HOUSES[h]) hist(s, h, `${L.name} of ${hm(id)} swore to ${B.heroName(s)}.`); }
// what a lord who won't be your man yet is worth on the page
B.friendWord = L => !L || !L.fr ? "" : L.fr.k === "mind" ? "Yours" : L.fr.k === "afraid" ? "Afraid of you" : "Your friend";
// in a war between you and his lord: join | home | fight. The page says it first, and it's what happens
B.friendWar = function (s, id) { const L = lordOf(s, id), f = L && L.fr, h = L && hold(s, id).liege; if (!f) return "fight"; if (f.host) return "home"; if (f.k === "mind") return "join"; if (f.k === "afraid") return B.yourStrength(s) >= B.houseStrength(s, h) ? "home" : "fight"; return L.op >= C.FRIEND.join ? "join" : L.op >= C.FRIEND.home ? "home" : "fight"; };
B.friendSends = (s, id) => { const f = B.friendOf(s, id); return !!f && !f.host; };
// a friend's son or daughter: half of what the old lord felt, and the letters are still in the box
B.friendOn = function (s, id, L, n) { if (!L.fr || hold(s, id).liege === "you") return; if (L.fr.k === "friend" && n.op >= C.FRIEND.home) { n.fr = { k: "friend", t: s.turn, how: "heir" }; if (L.fr.known != null) n.fr.known = L.fr.known; } say(s, `${L.name} of ${hm(id)} is dead. ${n.name} has the keep, and ${n.fr ? `has found your letters, and written one` : L.fr.k === "friend" ? `doesn't write` : `owes you nothing`}.`); };

/* their men stay at home: they don't count for the lord you're fighting */
const _hs = B.houseStrength; B.houseStrength = (s, h) => { let n = _hs(s, h); if (n && W(s, h) && W(s, h).war) for (const id in s.realm.hold) { const r = hold(s, id); if (r.liege === h && r.lord && r.lord.fr && r.lord.fr.home === h) n -= r.levy; } return Math.max(0, n); };
const _so = B.seatSwearOdds; B.seatSwearOdds = function (s, id) { return B.friendOf(s, id) ? 1 : _so.apply(this, arguments); };
const _rv = B.regionVoice; if (_rv) B.regionVoice = function (s, id) {
  const v = _rv.apply(this, arguments), f = v && B.friendOf(s, id); if (!f) return v; const n = f.k === "mind" ? 80 : f.k === "afraid" ? 20 : 30; v.x += n; v.good.unshift(f.k === "mind" ? "Says whatever you'd like said" : f.k === "afraid" ? "Is afraid of you" : "Your friend"); v.side = v.x >= C.REGION.with ? "with" : v.x < 12 ? "against" : "unsure"; return v; };

// the most of them who'd swear on one day: friends under one seat
B.friendsReady = s => { const N = {}; for (const id of B.friendsOf(s)) { const p = HD(id).prov; N[p] = (N[p] || 0) + 1; } return Math.max(0, ...Object.values(N)); };
/* somebody who's your friend already isn't on the list of people to talk round. (A frightened one is. The Mind can still have any of them) */
const won = (s, id) => { const f = B.friendOf(s, id); return !!f && f.k !== "afraid"; }; let deep = 0;
const _st = B.schemeTargets; B.schemeTargets = s => deep ? _st(s).filter(id => (B.friendOf(s, id) || {}).k !== "mind") : _st(s).filter(id => !won(s, id));
// a friend breaks no oath and keeps his lord, so it's a smaller thing to ask than kneeling was: it costs less, and more of them say yes
C.FRIEND.ease = 0.15; C.FRIEND.cheap = 0.6;
const small = (s, id) => !!lordOf(s, id) && !B.oathNow(s, id);
const _tch = B.turnChance; B.turnChance = function (s, id, how) { const p = _tch.apply(this, arguments); return p && how !== "threat" && small(s, id) ? clamp(p + C.FRIEND.ease, 0.02, 0.95) : p; };
const _bc = B.bribeCost; B.bribeCost = (s, id) => { const n = _bc(s, id); return s && s.realm && small(s, id) ? Math.round(n * C.FRIEND.cheap / 5) * 5 : n; };
const _sw = B.schemeWhy; B.schemeWhy = function (s, id) { return won(s, id) ? "You're friends already." : _sw.apply(this, arguments); };
const _mt = B.mindTargets; B.mindTargets = function (s) { deep++; try { return _mt.apply(this, arguments); } finally { deep--; } };
const _cw = B.canWin; B.canWin = (s, id) => _cw(s, id) && !won(s, id);
const _ms = B.missionTargets; B.missionTargets = function (s, type) { const L = _ms.apply(this, arguments); return type === "turn" ? L.filter(t => t.key.slice(0, 2) !== "x:" || !won(s, t.key.slice(2))) : L; };
const _ct = B.claimTargets; if (_ct) B.claimTargets = s => _ct(s).filter(c => !won(s, c.id));

/* ================= the day they swear ================= */
const nm = (s, id) => `${hold(s, id).lord.name} of ${hm(id)}`;
// one page for all of them together. why: seat | king | fallen
const NUM = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
B.swearScene = function (s, ids, why, p) {
  if (!ids.length || !B.tellPage) return; const L = ids.map(id => hold(s, id).lord), n = ids.length, a = nick(L[0].name), z = n > 1 ? nick(L[n - 1].name) : "", mind = L.filter(l => l.dominated || l.cold).length;
  const keys = why === "keys"; if (keys) why = "seat"; const at = why === "seat" ? `the hall at ${hm(C.PROVINCES[p].seat)}` : why === "king" ? "the long room under the throne" : why === "named" && B.seatOf(s) ? `your own hall at ${hm(B.seatOf(s))}, which is a good deal smaller than the one at ${hm(C.PROVINCES[p].seat)}` : "the yard, because it's a fine day";
  const x = keys ? n === 1 ? `${L[0].name} has put out every chair in ${hm(C.PROVINCES[p].seat)}, and there's nobody to sit on them. "I thought more people would come," ${he(L[0])} says, and kneels anyway.`
    : `${a} has put out every chair in ${hm(C.PROVINCES[p].seat)}, and nobody's sitting. ${z} has brought a cheese, and can't find anywhere to put it. "Are we doing it now?" ${he(L[n - 1])} says. "I thought there'd be a bell." So they do it now, all of them at once, round the cheese.`
    : n === 1 ? `${L[0].name} comes to ${at} with ${his(L[0])} hat in ${his(L[0])} hand. "I've been wanting to do this sitting down for years," ${he(L[0])} says, and kneels.`
    : `They've come to ${at}, ${(NUM[n] || String(n)).toLowerCase()} of them, and it turns out each of them thought there was only one. ${a} looks at ${z}. "You too?" ${he(L[0])} says. "Since when?" Then they kneel, all at once, and somebody's knee cracks, and nobody says whose.`;
  B.tellPage(s, { k: "swear", big: 1, t: n === 1 ? `${a} swears to you` : `${NUM[n] || n} friends swear together`, ep: why === "seat" || why === "named" ? C.PROVINCES[p].name.replace(/^the /, "The ") : why === "king" ? "Your lords" : "Their lord is gone", x: `${x}${mind && n > 1 ? ` ${mind === 1 ? "One of them hasn't" : `${NUM[mind] || mind} of them haven't`} blinked in a while.` : ""}\n\nSworn to you now: ${list(ids.map(id => nm(s, id)))}.` });
};
/* a war between you and their lord: everybody picks, and it's all told at once */
function choose(s, h) {
  const join = [], home = [], fight = []; for (const id of B.friendsOf(s, h)) { const L = hold(s, id).lord, was = L.fr.home === h, c = B.friendWar(s, id); if (was && c !== "join") continue; (c === "join" ? join : c === "home" ? home : fight).push(id); }
  if (!join.length && !home.length && !fight.length) return; const J = join.map(id => nm(s, id)), H = home.map(id => nm(s, id)), F = fight.map(id => nm(s, id)), men = join.reduce((a, id) => a + hold(s, id).levy, 0);
  for (const id of join) { swear(s, id); hold(s, id).lord.op = Math.max(hold(s, id).lord.op, 60); } for (const id of home) hold(s, id).lord.fr.home = h; for (const id of fight) { const L = hold(s, id).lord; delete L.fr; L.op = clamp(L.op - 10, 0, 100); }
  if (join.length) { chron(s, `${list(J)} broke with House ${HN(h)} and swore to you.`, true); news(s, `${list(J)} ${J.length === 1 ? "has" : "have"} broken with House ${HN(h)}.`); }
  const t = [join.length ? `${list(J)} ${J.length === 1 ? "swears" : "swear"} to you, in front of everybody, and ${J.length === 1 ? "brings" : "bring"} about ${fmt(Math.round(men / 50) * 50)} men.` : "", home.length ? `${list(H)} ${H.length === 1 ? "has" : "have"} shut the gates and gone to bed. ${H.length === 1 ? "That's a friend" : "They're friends"} too, in ${H.length === 1 ? "a" : "their"} way: House ${HN(h)} won't have the men either.` : "", fight.length ? `${list(F)} ${F.length === 1 ? "is" : "are"} sorry, and will be on the other side.` : ""].filter(Boolean).join("\n\n");
  if (B.tellPage) B.tellPage(s, { k: "choose", big: 1, bad: join.length ? 0 : home.length ? 0 : 1, t: "Your friends choose", ep: `War with House ${HN(h)}`, x: t }); else say(s, t); if (B.checkHighLord) B.checkHighLord(s);
}
const warNow = s => { if (s.realm) for (const h of B.atWar(s)) choose(s, h); };
const _dw = B.declareWar; B.declareWar = function (s, h) { const r = _dw.apply(this, arguments); if (s.realm && W(s, h) && W(s, h).war) choose(s, h); return r; };
const _aw = X.ACT.war; if (_aw) X.ACT.war = function (s, o) { const id = o && (o.target || o.id), f = id && B.friendOf(s, id); if (f) { const L = hold(s, id).lord; delete L.fr; L.op = clamp(L.op - 30, 0, 100); say(s, `${L.name} sees your banners from the wall, and waves, and then stops waving.`); } const r = _aw.apply(this, arguments); warNow(s); return r; };

/* ================= his lord finds out ================= */
// who: the house. id: which of its lords. n: what it costs you with them. Returns the line that says so
B.courtFound = function (s, h, id, n) {
  const w = W(s, h), L = id && hold(s, id).lord; if (!w || !C.HOUSES[h] || w.war) return ""; const c = w.ct || (w.ct = { a: 0 }), f = L && L.fr; if (f && f.ok) return ""; const old = f && f.known != null; if (f) f.known = s.turn; if (old) n = Math.round(n / 2);
  const lied = c.prom > s.turn; if (lied) { n += 12; delete c.prom; } like(s, h, -n); c.last = id;
  if (!old && !s.queue.some(q => /^fr_ans/.test(q)) && s.turn - (c.at == null ? -99 : c.at) >= C.FRIEND.rest && B.houseStand(s, h) === "free" && s.title < 6) s.queue.push(`fr_ans:${h}:${id || ""}`);
  return ` House ${HN(h)} has heard (−${n}).${lied ? " You'd given your word you'd stop." : ""}`;
};
const headOf = (s, h) => B.headTitled ? B.headTitled(s, h) : { name: C.HOUSES[h].head, sex: "m" }, temper = (s, h) => { const p = B.houseHeadP(s, h); return B.bloodTemper(headOf(s, h).name, p && p.sat && p.sat.traits); };
const known = (s, h) => B.friendsOf(s, h).filter(id => hold(s, id).lord.fr.known != null), kinFor = (s, id) => { const L = id && lordOf(s, id); return L && (L.folk || []).filter(p => /child|sib/.test(p.r) && B.ageNow(s, p.born) < 60).sort((a, b) => b.born - a.born)[0] || null; };
// does he think he'd win? his men, and half his friends', against what you have at hand
B.courtHope = (s, h) => { const n = B.houseStrength(s, h) + (B.alliesOf(s, h) || []).filter(x => W(s, x) && !B.isAlly(s, x)).reduce((a, x) => a + B.houseStrength(s, x) * 0.5, 0); return n / Math.max(1, B.atHand(s) * (B.losingTo(s) && B.losingTo(s) !== h ? 0.5 : 1)); };
B.courtMay = (s, h) => B.courtHope(s, h) >= 0.9 && B.warRoom(s, h) && !B.bound(s, h) && !B.isAlly(s, h) && !(W(s, h).truce > s.turn);
const POOL = { proud: ["warn", "demand", "hostage"], hot: ["demand", "hostage", "warn"], cold: ["offer", "hostage", "warn"], merry: ["warn", "offer", "demand"] };
B.courtKind = function (s, h, id) {
  const w = W(s, h), c = w.ct || { a: 0 }, T = temper(s, h), n = known(s, h).length; if (w.op >= 40 || B.isAlly(s, h) || B.spouseHouse(s) === h) return "face";
  if (c.a >= 2 && (T === "hot" || T === "proud" || n >= 3) && B.courtMay(s, h)) return "war";
  const P = POOL[T].filter(k => (k !== "hostage" || kinFor(s, id) && B.friendOf(s, id)) && (k !== "warn" || n < 3) && k !== c.k && (k !== "offer" && k !== "demand" || B.friendOf(s, id))); return P[c.a % Math.max(1, P.length)] || "warn";
};
const ansOf = s => { const h = arg(s), id = arg(s, 1), w = W(s, h); if (!w.ct) w.ct = { a: 0 }; if (w.ct.on == null) { w.ct.on = B.courtKind(s, h, id); } return { h, id, w, c: w.ct, k: w.ct.on, H: headOf(s, h), L: id && lordOf(s, id), T: temper(s, h) }; };
const fine = (s, id) => Math.max(120, Math.round(hold(s, id).levy * 0.18 / 10) * 10), done = (s, q) => { q.c.k = q.k; q.c.a++; q.c.at = s.turn; delete q.c.on; }, letGo = (s, id) => { const L = lordOf(s, id); if (L) { delete L.fr; L.op = clamp(L.op - 15, 0, 100); } }, stop = (s, q) => { q.c.prom = s.turn + C.FRIEND.word; };
const TXT = {
  face: (s, q, a, b) => ({ proud: `${q.H.name} has ridden here to ask you, and won't sit. "I'd sooner hear it from you than from a cook," ${a} says. "Is ${b} yours or mine?" There's a pause. "I thought we were friends. It's a stupid thing to have to say out loud."`,
    hot: `${q.H.name} comes in shouting, stops, and looks at the bread. "You could have asked me," ${a} says. "I'd have lent you ${b}. I'd have lent you all of them. I don't like finding out." ${cap(a)}'s gone red, and it isn't anger.`,
    cold: `${q.H.name} waits until the plates have gone. "I count things," ${a} says. "It's a habit. I counted ${b}'s letters, and there were more to you than to me." ${cap(a)} folds the cloth in four. "I'd like you to tell me I've counted wrong."`,
    merry: `${q.H.name} tells the one about the priest and the ladder, and everybody laughs, and ${a} doesn't. Afterwards, on the stairs: "About ${b}. Is it true?" ${cap(a)} still has the face on from the joke, and can't seem to get it off.` }),
  warn: (s, q, a, b) => ({ proud: `A letter from ${q.H.name}. It's four lines long and two of them are titles. "${b} has a lord," it says. "I'm told you've forgotten who."`,
    hot: `${q.H.name}'s rider doesn't get down. "I'm to say this loudly," he says, and does. It's about ${b}, and your nose, and whose business it's in. Then he asks if there's any soup.`,
    cold: `${q.H.name} has sent you a list. It has every day on it that you wrote to ${b} this year, and what the weather was. There's nothing else. At the bottom, in very small letters, it says: thank you for your attention.`,
    merry: `${q.H.name} has sent you a puppy. There's a label round its neck. "This one's yours," it says. "${b} is mine. You see how easy it is, when things have labels."` }),
  demand: (s, q, a, b) => ({ proud: `${q.H.name} wants ${b} back, and ${fmt(fine(s, q.id))} gold for the insult. It's written as one sentence. The insult comes first.`,
    hot: `${q.H.name} has come as far as your gate, with forty riders, and won't come further. "Give me ${b} back!" ${a} shouts up. "And ${fmt(fine(s, q.id))} gold! For the horses!" Nobody knows what's wrong with the horses.`,
    cold: `${q.H.name} has drawn up a bill. Friendship of ${b}, one, used. ${fmt(fine(s, q.id))} gold. Goods to be returned.`,
    merry: `"I've had an idea," writes ${q.H.name}. "You stop writing to ${b}, and give me ${fmt(fine(s, q.id))} gold, and I'll tell everybody it was a bet. I'll say you lost. You did, a bit."` }),
  hostage: (s, q, a, b, k) => ({ proud: `${q.H.name} has sent for ${k.name}, ${b}'s ${rel(q.L, k)}, "to learn the manners of a great house." There were twelve men with the letter. ${b} has asked if you know when it ends, and you don't.`,
    hot: `They came to ${hm(q.id)} at dinner and took ${k.name} away on somebody else's horse. "${cap(he(k))}'s a guest," ${q.H.name} says, to anyone who'll listen. "I like guests. I've put a man on ${his(k)} door so ${he(k)} doesn't get lost."`,
    cold: `${k.name} is living with ${q.H.name} now. It's a good room. It's very high up. ${b}'s had a letter to say ${his(q.L)} ${rel(q.L, k)} is eating well, and that everybody hopes it goes on.`,
    merry: `"I've borrowed ${k.name}," writes ${q.H.name}. "${cap(he(k))} laughs at my jokes. ${b} can have ${him(k)} back when ${he(q.L)}'s stopped laughing at yours."` }),
  offer: (s, q, a, b) => ({ proud: `${q.H.name} has given ${b} the seat on ${his(q.H)} right hand, and a gold cup, and a pension. "I should have done it years ago," ${a} says, in front of everybody, looking at your end of the table.`,
    hot: `${q.H.name} has thrown a purse at ${b}. It was meant kindly. "There! What did the other one give you? There's more in that!" There is, too.`,
    cold: `${q.H.name} hasn't said a word to you. ${cap(a)} has let ${b} off two years' rent, and paid ${his(q.L)} mason, and found ${him(q.L)} a better doctor. "I'd no idea ${he(q.H)} knew my name," ${b} writes to you.`,
    merry: `${q.H.name} has started having ${b} to stay. There's hunting, and a bear that can count. "I'm being bribed," ${b} writes to you. "It's lovely."` }),
  war: (s, q, a, b) => ({ proud: `This time it's a herald, and he's reading. It takes him a while. ${q.H.name} has written to you, and been polite, and been poor company for it. Now ${a}'s bringing ${fmt(B.houseStrength(s, q.h))} men to ask in person.`,
    hot: `${q.H.name} hasn't written. There are fires on the hill, a long line of them, and somebody's beating a drum who isn't very good at it. ${cap(a)}'s come about ${b}.`,
    cold: `${q.H.name}'s last letter is a receipt. It says what you've taken from ${him(q.H)}, name by name, starting with ${b}, and what it comes to. It comes to a war.`,
    merry: `"I did ask nicely," says ${q.H.name}'s letter. "I've run out of nicely." There's a drawing at the bottom, of a lot of little men with spears. Somebody's gone to some trouble over it.` }) };
const rel = (L, p) => { const f = p.sex === "f"; return p.r === "child" ? f ? "daughter" : "son" : f ? "sister" : "brother"; };
const TITLE = { face: "Is it true?", warn: "A word about your letters", demand: "He wants him back", hostage: "A guest", offer: "A better offer", war: "They've come about it" };
ev({ id: "fr_ans", valid: s => { const h = arg(s); return !!(s.realm && C.HOUSES[h] && W(s, h) && !W(s, h).war && B.houseStand(s, h) === "free" && lordOf(s, arg(s, 1)) && hold(s, arg(s, 1)).liege === h); },
  title: s => { const q = ansOf(s); return q.k === "demand" ? `${cap(he(q.H))} wants ${him(q.L)} back` : TITLE[q.k]; },
  text: s => { const q = ansOf(s), f = TXT[q.k](s, q, he(q.H), nick(q.L.name), q.k === "hostage" ? kinFor(s, q.id) : null); return f[q.T] || f.proud; },
  choices: s => {
    const q = ansOf(s), { h, id, L, H, k } = q, b = nick(L.name), f = !!L.fr, g = fine(s, id), pres = s.hero.stats.presence, Hh = `House ${HN(h)}`, may = B.courtMay(s, h), men = fmt(B.houseStrength(s, h));
    const give = { t: `Let ${b} go`, hint: `${f ? `${cap(he(L))}'s nobody's friend but ${his(L)} lord's now. ` : ""}${Hh} +10.`, go: s2 => { letGo(s2, id); like(s2, h, 10); done(s2, q); return `You write to ${b}. You say it's been good. It comes back unopened, with a thumbprint on it.`; } };
    const word = { t: "Give your word you'll stop", hint: `${Hh} +5. ${f ? `${b} stays your friend. ` : ""}Be caught at it again within three years, and it's −12 on top.`, go: s2 => { stop(s2, q); like(s2, h, 5); done(s2, q); return `You put it in writing. ${H.name} has it framed, and hung where visitors sit.`; } };
    if (k === "war") return [{ t: "Send for your captains", hint: `War with ${Hh}: ${men} men.`, go: s2 => { done(s2, q); return B.declareWar(s2, h, 0, { k: "lure" }).trim() || "They think better of it, on the road."; } },
      { t: `Give ${b} back, and pay for the candles`, hint: `${fmt(g * 2)} gold. ${b} goes home. ${Hh} +5, and no war.`, req: s2 => s2.gold < g * 2 ? `Needs ${fmt(g * 2)} gold.` : null, go: s2 => { s2.gold -= g * 2; letGo(s2, id); like(s2, h, 5); stop(s2, q); done(s2, q); return `They count it on a drum. It's the first useful thing the drum has done. By evening the hill's dark again.`; } }];
    if (k === "face") { const p = clamp(0.3 + pres * 0.03, 0.2, 0.85); return [
      { t: "Tell the truth", hint: `${Hh} −8. ${f ? `${cap(he(H))}'ll know, and ${b} stays your friend.` : "And that's the end of it."}`, go: s2 => { like(s2, h, -8); if (L.fr) L.fr.ok = 1; done(s2, q); return `You tell ${him(H)}. All of it, in order. ${cap(he(H))} listens the way people listen to a doctor. "Well," ${he(H)} says. "Thank you." At the door ${he(H)} says it again, as if the first one hadn't worked.`; } },
      { ...give, hint: `${f ? `${b} won't be your friend any more. ` : ""}${Hh} +10.` },
      { t: "Say there's nothing in it", hint: `${Math.round(p * 100)}% ${he(H)} believes you. If not, ${Hh} −20.`, go: s2 => { done(s2, q); if (chance(s2, p)) { if (L.fr) delete L.fr.known; return `"Good," ${he(H)} says, and laughs, and has some of the bread. ${cap(he(H))} wanted so much for it to be nothing. You find you don't want any bread.`; } like(s2, h, -20); return `${cap(he(H))} takes a letter out of ${his(H)} coat. It's in your writing. ${cap(he(H))} doesn't open it. ${cap(he(H))} just lets you look at the outside of it for a while.`; } }]; }
    if (k === "hostage") { const kin = kinFor(s, id), hold1 = s2 => { L.fr && (L.fr.host = { n: kin.name, uid: B.uid(kin), sex: kin.sex, h, until: s2.turn + 12 }); }; return [
      { t: `Pay for ${first(kin.name)}`, hint: `${fmt(g)} gold. ${cap(he(kin))} goes home, and ${b} won't forget it (+12).`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; L.op = clamp(L.op + 12, 0, 100); done(s2, q); return `It's called a gift, and so is ${first(kin.name)}. ${cap(he(kin))} comes home fatter, with a cough, and a very low opinion of the beds.`; } },
      { t: `Tell ${b} to sit still`, hint: `No men from ${him(L)} while they've got ${him(kin)}: three years, or until you're ${his(L)} lord. ${b} −8.`, go: s2 => { hold1(s2); L.op = clamp(L.op - 8, 0, 100); done(s2, q); return `"I'll sit," ${b} writes. "I'm getting good at it." There's a mark on the paper where a cup's been put down, and picked up, and put down.`; } }, give]; }
    if (k === "offer") { const p = clamp(0.35 + (L.op - 40) / 100 + pres * 0.02, 0.15, 0.9), stay = L.op - 12 >= 45; return [
      { t: "Offer more", hint: `${fmt(g)} gold. ${b} +10.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; L.op = clamp(L.op + 10, 0, 100); done(s2, q); return `"I'm going to be the richest poor man in the realm," ${b} writes, "if you two keep this up."`.replace("poor man", L.sex === "f" ? "poor woman" : "poor man"); } },
      { t: `Go and see ${him(L)}`, hint: `Free. ${Math.round(p * 100)}% ${he(L)} stays (+8). If not, ${he(L)}'s ${his(H)} lord's again.`.replace(`${his(H)} lord's`, `House ${HN(h)}'s`), go: s2 => { done(s2, q); if (chance(s2, p)) { L.op = clamp(L.op + 8, 0, 100); return `You don't mention it. You ask about the mason. On the way out ${b} says, "It's a nice cup, though," and that's the only time it comes up.`; } letGo(s2, id); return `There's a new roof, and a doctor in the hall. ${b} can't quite look at you. "${cap(he(H))} remembered my birthday," ${he(L)} says. "I'm sorry. It's just that nobody does."`; } },
      { t: "Leave it", hint: `${b} −12. ${stay ? `${cap(he(L))}'ll stay your friend, all the same.` : `${cap(he(L))}'ll go back to them.`}`, go: s2 => { done(s2, q); if (stay) { L.op = clamp(L.op - 12, 0, 100); return `The letters get a little shorter. They still come.`; } letGo(s2, id); return `The letters stop. There's one more, at the new year, about the weather.`; } }]; }
    if (k === "demand") return [{ t: "Pay, and let him go".replace("him", him(L)), hint: `${fmt(g)} gold. ${f ? `${b} won't be your friend any more. ` : ""}${Hh} +12.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; letGo(s2, id); like(s2, h, 12); done(s2, q); return `${H.name} counts it, and is so pleased about the counting that ${he(H)} forgets to be rude.`; } }, word,
      { t: "Say no", hint: `${Hh} −12. ${may ? `${cap(he(H))} has ${men} men and a reason. ${cap(he(H))} may use both.` : `${cap(he(H))}'s in no state to do anything about it.`}`, go: s2 => { like(s2, h, -12); done(s2, q); if (B.courtMay(s2, h) && chance(s2, q.T === "hot" ? 0.5 : 0.3)) return `You say no. It's a short word, and it carries.${B.declareWar(s2, h, 0, { k: "lure" })}`; return `You say no. ${H.name} says ${he(H)} thought you'd say that. Nobody moves for a bit. Then it starts to rain, which helps.`; } }];
    return [word, { t: `Send ${him(H)} something nice`, hint: `${fmt(Math.round(g * 0.6 / 10) * 10)} gold. ${Hh} +6. It doesn't say you'll stop.`, req: s2 => s2.gold < Math.round(g * 0.6 / 10) * 10 ? `Needs ${fmt(Math.round(g * 0.6 / 10) * 10)} gold.` : null, go: s2 => { s2.gold -= Math.round(g * 0.6 / 10) * 10; like(s2, h, 6); done(s2, q); return `You send a horse. It's better than any of ${H.sex === "f" ? "hers" : "his"}. ${cap(he(H))} rides it everywhere, and tells people it means nothing.`; } },
      { t: "Don't answer", hint: `${Hh} −5.`, go: s2 => { like(s2, h, -5); done(s2, q); return `You put it in the drawer with the others. The drawer's getting hard to shut.`; } }];
  } });

/* ================= the lord who can open a region =================
   He asks once a year for as long as it's true. His old lord always hears, and the page says what he may do about it */
const seatOdds = (s, h) => B.courtMay(s, h) ? { proud: 0.6, hot: 0.7, cold: 0.4, merry: 0.35 }[temper(s, h)] || 0.5 : 0;
ev({ id: "fr_seat", valid: s => !!(s.realm && C.HOLDINGS[arg(s)] && B.seatReady(s, arg(s))),
  title: s => `${cap(hm(arg(s)))} is open`,
  text: s => { const id = arg(s), L = lordOf(s, id), N = nearSeat(s, id), p = C.PROVINCES[HD(id).prov].name.replace(/^the /, "the "), n = nick(L.name);
    return `${n} has asked you up to see the view. You can see most of ${p} from here. ${cap(he(L))} points at things. "${N.length ? `That's ${list(N.slice(0, 2).map(x => nick(hold(s, x).lord.name)))}. I had a feeling about ${N.length > 1 ? "them" : him(hold(s, N[0]).lord)}, so I asked.` : "They talk about you down there. I listen at my own table, it's a terrible habit."}" ${cap(he(L))} has a ring of keys with ${him(L)}, and keeps moving it from one hand to the other. "I'm tired of holding this for somebody who's never once come to look at it," ${he(L)} says. "Say when."`; },
  choices: s => { const id = arg(s), L = lordOf(s, id), h = hold(s, id).liege, N = nearSeat(s, id), o = seatOdds(s, h), Hh = `House ${HN(h)}`, all = [id].concat(N), up = s.title === 4;
    return [{ t: "Take the keys", hint: `${N.length ? `${cap(he(L))} and ${N.length === 1 ? "your friend" : `your ${N.length} friends`} there swear to you` : `${cap(he(L))} swears to you`}${up && B.sworn(s).length + all.length >= 3 ? `, and you're High ${s.hero.sex === "f" ? "Lady" : "Lord"}` : up ? ". The other lords there will have to answer too" : ""}. ${Hh} −${Math.min(30, 10 + all.length * 5)}${o ? `, and ${Math.round(o * 100)}% they march.` : `. They're in no state to march.`}`,
      go: s2 => { const p = HD(id).prov; for (const x of all) swear(s2, x); like(s2, h, -Math.min(30, 10 + all.length * 5)); chron(s2, `${list(all.map(x => nm(s2, x)))} opened ${C.PROVINCES[p].name} to you.`, true); news(s2, `${hm(id)} has opened its gates to ${B.heroName(s2)}.`);
        B.swearScene(s2, all, "keys", p); if (B.seatCheck) B.seatCheck(s2); if (B.checkHighLord) B.checkHighLord(s2); const w = o && chance(s2, o) ? B.declareWar(s2, h, 0, { k: "lure" }).trim() : "";
        return `They're heavier than they look. ${nick(L.name)} watches you hold them. "There's one that doesn't fit anything," ${he(L)} says. "We've never found out."${w ? `\n\n${w}` : ""}`; } },
      { t: "Not yet", hint: `${cap(he(L))}'ll ask again next year. Nobody hears about it.`, go: s2 => { (s2.frn = s2.frn || {}).seat = { ...(s2.frn.seat || {}), [id]: s2.turn + 4 }; return `"No hurry," ${he(L)} says, and hangs them back on the nail. It takes ${him(L)} two goes.`; } }]; } });
function seats(s) { for (const p in C.PROVINCES) { const id = C.PROVINCES[p].seat; if (B.seatReady(s, id) && !(((s.frn || {}).seat || {})[id] > s.turn) && !s.queue.includes(`fr_seat:${id}`)) s.queue.push(`fr_seat:${id}`); } }

/* ================= what a friend hears ================= */
// one true thing about his own lord. Nothing's made up: if there's nothing to tell, he doesn't write
B.friendNews = function (s, id) {
  const r = hold(s, id), h = r.liege, w = W(s, h), H = headOf(s, h), out = [], F = s.bb && s.bb.on, z = hash(`${id}|${s.year}|news`);
  const war = s.realm.aiwars.find(x => x.includes(h)); if (war) out.push(`"We've ${fmt(B.houseStrength(s, h))} men left, all told, and House ${HN(war[0] === h ? war[1] : war[0])} knows it. I wouldn't start anything with us this year. I'd wait."`);
  if (F && F.h === h) out.push(`"${nick(H.name)} talks about you at supper. Then ${he(H)} talks about you at breakfast. I'd mend it, or I'd mend a wall."`);
  const sour = B.houseHoldings(s, h).filter(x => x !== id && lordOf(s, x) && !B.friendOf(s, x) && hold(s, x).lord.opL != null && hold(s, x).lord.opL < 38)[0]; if (sour) out.push({ t: `"I'm not the only one who's had enough. Ask ${hold(s, sour).lord.name} of ${hm(sour)} how ${he(hold(s, sour).lord)}'s sleeping."`, go: () => { hold(s, sour).lord.read = s.turn; } });
  const hr = (w.fam || []).find(p => p.role === "heir" && !p.dead && !p.ours), hd = B.houseHeadP(s, h); if (hr && hd && B.ageNow(s, hd.born) >= 58) out.push(`"The old one's coughing. It'll be ${hr.name} next, whatever they tell you, and I'd be nice to ${him(hr)} now, while it's cheap."`);
  const al = (B.alliesOf(s, h) || [])[0]; if (al) out.push(`"If you ever fall out with us, you fall out with House ${HN(al)} as well. I thought somebody should say."`);
  out.push(`"They're saying ${fmt(B.houseStrength(s, h))} men in the hall, and it's true, I've seen the lists. ${w.op >= 40 ? "They speak well of you" : w.op >= 0 ? "They don't say much about you" : "They don't say your name, they say 'our neighbour'"}."`); return out[z % out.length];
};
function letters(s) {
  if (s.season !== 0) return; const L = B.friendsOf(s).filter(id => B.friendSends(s, id) && hold(s, id).lord.fr.k !== "afraid" && C.HOUSES[hold(s, id).liege] && !W(s, hold(s, id).liege).war && s.turn - hold(s, id).lord.fr.t >= 2); if (!L.length) return;
  const id = L[hash(`${s.year}|letters`) % L.length], h = hold(s, id).liege, n = B.friendNews(s, id), t = typeof n === "string" ? n : n.t; if (n.go) n.go(); if (s.intr) { s.intr.intel = s.intr.intel || {}; s.intr.intel[h] = Math.max(s.intr.intel[h] || 0, s.turn + 4); } say(s, `A letter from ${nick(hold(s, id).lord.name)}, about House ${HN(h)}, with no name at the bottom. ${t}`);
}

/* ================= each season ================= */
B.friendsSeason = function (s) {
  if (!s.realm || s.dead) return; const by = {};
  for (const id in s.realm.hold) { const r = hold(s, id), L = r.lord, f = L && L.fr; if (!f) continue; if (r.liege === "you" || !lordOf(s, id)) { delete L.fr; continue; }
    const h = r.liege, w = W(s, h); if (f.home && !(W(s, f.home) || {}).war) delete f.home; if (f.host && (f.host.until <= s.turn || f.host.h !== h || !w || B.houseStand(s, h) !== "free")) { say(s, `${f.host.n} is home again at ${hm(id)}. ${nick(L.name)} has written to you twice about it, and both letters are mostly blots.`); delete f.host; }
    if (f.k === "afraid" && !(w && w.war) && B.yourStrength(s) < r.levy * C.FRIEND.afraid) { delete L.fr; L.op = Math.min(L.op, 10); say(s, `${L.name} of ${hm(id)} has counted your men again, and isn't afraid of you any more.${C.HOUSES[h] ? B.courtFound(s, h, id, 8) : ""}`); continue; }
    const why = B.oathNow(s, id); if (why && why !== "war") { const g = why === "seat" || why === "named" ? `${why}:${HD(id).prov}` : why; (by[g] = by[g] || []).push(id); } }
  for (const k in by) { const [why, p] = k.split(":"), cost = {}; for (const id of by[k]) { const h = hold(s, id).liege; if ((why === "king" || why === "named") && C.HOUSES[h]) cost[h] = Math.min(20, (cost[h] || 0) + 8); swear(s, id); } for (const h in cost) like(s, h, -cost[h]);
    chron(s, `${list(by[k].map(id => nm(s, id)))} swore to you.`, true); B.swearScene(s, by[k], why, p); const C1 = Object.keys(cost); if (C1.length) say(s, `${list(C1.map(h => `House ${HN(h)} (−${cost[h]})`))} would rather your friends had asked first.`); if (B.checkHighLord) B.checkHighLord(s); }
  warNow(s); seats(s); letters(s);
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); B.friendsSeason(s); return r; };

/* ================= a bond you can read =================
   One scale for everybody. The steps are the rules' own: what a sworn lord brings (realm.js), when a friend can be asked and when they want nothing for it (allies.js) */
C.BOND = [["Hostile", "bad"], ["Cold", "bad"], ["Wary", "warn"], ["Warm", ""], ["Close", "good"], ["True friend", "good"]];
const AT = { sworn: [15, 25, 40, 60, 80], lord: [15, 30, 50, 65, 80], house: [-40, 0, 40, 65, 90] };
const DOES = { sworn: ["Refuses your call, pays nothing, and may rise against you.", "Refuses your call and pays nothing.", "Pays dues. Marches only for gold, and may turn in battle (1 in 4).", "Pays dues. Brings half the men, and rarely turns (1 in 14).", "Brings every man, and never turns in battle.", "Brings every man, never turns, and never quarrels with you."],
  lord: ["Would be glad to see you gone.", "Won't send you anybody.", "Won't send you anybody yet.", "Might send men, for a price.", "Likes you. Might send men, for a price.", "Comes when you ask, and wants nothing for it."],
  house: ["Would be glad of a reason.", "Would believe the worst of you.", "Won't send you anybody yet.", "Won't pick a quarrel. Might send men, for a price.", "Fond of you. Might send men, for a price.", "Comes when you ask, and wants nothing for it."] };
// your own lords: what the muster does with them (a loyal man, or a frightened one, comes sooner than he likes you) and how often they turn
const sworn = (s, L) => { const o = L.op || 0, e = o + ((L.traits || []).includes("loyal") ? 15 : 0) + (B.dread ? B.dread(s, L) : 0), pays = o >= 25 ? "Pays dues" : "Pays nothing", t = o < 40 ? "may turn in battle (1 in 4)" : o < 60 ? "rarely turns in battle (1 in 14)" : "never turns in battle";
  if (o >= 80) return DOES.sworn[5]; if (e < 25) return o < 15 ? DOES.sworn[0] : DOES.sworn[1]; return `${o >= 60 ? "" : pays + ". "}${e >= 60 ? "Brings every man" : e >= 40 ? "Brings half the men" : "Marches only for gold"}, and ${t}.`; };
const al = (s, h) => s.realm.alliances ? B.alliesOf(s, h) : [];
B.bondStep = (T, op) => { let n = 0; for (const x of T) if (op >= x) n++; return n; };
// the quick part: which step, and the word for it. k: "h:house" or "l:keep"
B.bondOf = function (s, k) {
  if (!s.realm || !k) return null; const x = k.slice(2);
  if (k[0] === "h") { const w = W(s, x); if (!w || !C.HOUSES[x]) return null; const top = B.wantsNothing ? B.wantsNothing(s, x) : 90, T = AT.house.slice(0, 4).concat(top); let n = B.bondStep(T, w.op); if (w.war) n = 0; return { k, kind: "house", op: Math.round(w.op), v: clamp((w.op + 100) / 2, 0, 100), n, at: T, word: C.BOND[n][0], cls: C.BOND[n][1], does: w.war ? "At war with you." : DOES.house[n] }; }
  const r = hold(s, x), L = r && r.lord; if (!L) return null; const mine = r.liege === "you", kind = mine ? "sworn" : "lord", n = L.fr && L.fr.k === "mind" ? 5 : B.bondStep(AT[kind], L.op || 0), f = mine ? null : L.fr, wd = f ? B.friendWord(L) : "";
  return { k, kind, op: Math.round(L.op || 0), v: clamp(L.op || 0, 0, 100), n, at: AT[kind], word: wd || C.BOND[n][0], cls: f ? f.k === "afraid" ? "warn" : "good" : C.BOND[n][1], fr: f ? f.k : "", does: f && f.k !== "friend" ? f.k === "mind" ? "Does whatever you want, and thinks it was a good idea." : "Does what you ask, for as long as you're the stronger." : f ? n >= 2 ? "Sends men when you ask. Tells you what the high lord's up to." : "Still your friend, just. Sends men when you ask." : mine ? sworn(s, L) : DOES[kind][n] };
};
/* the rest of it, for the page: { b, fight: { w: "yes"|"maybe"|"no", lo, hi, why }, never: [..], way: [..], near: [..], war } */
B.bondCard = function (s, k) {
  const b = B.bondOf(s, k); if (!b) return null; const x = k.slice(2), house = b.kind === "house", L = house ? null : hold(s, x).lord, h = house ? x : hold(s, x).liege, w = C.HOUSES[h] ? W(s, h) : null, P = house ? headOf(s, h) : L, never = [], way = [], near = []; let fight;
  if (b.kind === "sworn") {
    const m = B.muster(s).find(m => m.from === x && !m.ally) || { answer: "refuses" }, full = m.full || Math.round(hold(s, x).levy * B.levyMult(s, x)), A = { comes: ["yes", full], half: ["yes", Math.round(full / 2)], price: ["maybe", full, `Only for ${fmt(m.cost || Math.round(full * 0.8))} gold.`], refuses: ["no", 0, `Not until ${he(P)} thinks better of you.`], away: ["yes", full, "In the field already."], shut: ["no", 0, "Shut in: somebody's at the walls."], busy: ["no", 0, "There's trouble at home."] }[m.answer] || ["no", 0, ""];
    fight = { w: A[0], lo: A[1], hi: A[1], why: A[2] || "" }; never.push("Nobody. You say who."); const tr = hold(s, x).trouble; if (tr) way.push(`Trouble at ${hm(x)}.`); if (L.grudge) way.push(`${cap(he(P))} holds something against you.`); if (hold(s, x).tax === "hard" || L.tax === "hard") way.push("What you take in rent.");
    if (L.dominated) way.push("Nothing. Not even what they think.".replace("they think", `${he(P)} thinks`)); else if (b.n < 5) { if (tr) near.push("Settle the trouble"); near.push("A gift"); if (s.dyn && !s.dyn.wards.some(q => q.from === x)) near.push("A son or daughter at your court"); if (B.isUp) near.push("Work on the keep"); }
  } else {
    const c = B.swordCard(s, k, null); if (c && c.on) fight = { w: "yes", lo: c.on.m, hi: c.on.m, why: `Marching with you now, under ${c.lead.name}.` };
    else if (c && !c.no) fight = { w: c.p >= 0.85 ? "yes" : "maybe", lo: c.lo, hi: c.hi, p: c.p, why: c.want.k === "none" || c.want.k === "owed" ? "" : `For ${B.swordWant(s, c.want).replace(/^./, q => /^[AY]/.test(q) ? q.toLowerCase() : q)}.` };
    else fight = { w: "no", lo: 0, hi: 0, why: c ? c.no : s.title < 4 ? "You'd need land of your own to ask from." : b.kind === "house" && B.crownHouse(s, h) ? "The Crown's men march for the Crown." : w && w.war ? house ? "At war with you." : `${cap(his(P))} lord is at war with you.` : b.n < 3 ? `Not until ${house ? "they think" : `${he(P)} thinks`} better of you.` : "Not now." };
    if (house) { for (const a of al(s, h)) if (a !== "you" && C.HOUSES[a]) never.push(`House ${HN(a)}`); for (const p of (w.fam || [])) if (!p.dead && p.wed && C.HOUSES[p.wed] && !never.includes(`House ${HN(p.wed)}`)) never.push(`House ${HN(p.wed)}`); if (!never.length) never.push("Nobody comes to mind."); }
    else { if (C.HOUSES[h]) never.push(b.fr === "mind" ? "Nobody. You say who." : b.fr === "friend" && B.friendWar(s, x) === "join" ? `House ${HN(h)}, until you do` : `House ${HN(h)}, ${his(P)} own lord`); for (const a of al(s, h)) if (C.HOUSES[a] && b.fr !== "mind") never.push(`House ${HN(a)}`); }
    if (w && w.war) way.push("The war."); else if (house && w.op < 0) { const q = B.peaceWhy && B.peaceWhy(s, h), t = q && q.on && q.on[0]; way.push(t || "Something between you."); }
    if (!house && C.HOUSES[h]) { const F = L.read != null && s.turn - L.read <= 4 ? L.opL : null; if (b.fr !== "mind") way.push(F != null && F < 40 ? `Not much: ${he(P)}'s tired of House ${HN(h)}.` : `${cap(he(P))}'s sworn to House ${HN(h)}.`); if (L.fr && L.fr.host) way.push(`House ${HN(h)} has ${L.fr.host.n}.`); if (L.fr && L.fr.known != null && !L.fr.ok) way.push(`House ${HN(h)} knows.`); }
    if (s.infamy >= 30) way.push("What people say about you."); if (house && w.trust && w.trust.broken) way.push("You broke your word.");
    if (b.n < 5 && !(w && w.war && house)) { if (house) { const cap2 = B.isAlly(s, h) ? 60 : 40; if (s.intr && w.op < cap2) near.push("An envoy"); if (s.intr && !s.intr.spouse) near.push("A marriage"); if (s.dep && !(s.dep.routes || {})[h]) near.push("A trade route"); near.push("Swords, when they ask"); near.push("A loan"); } else { if (!L.fr) near.push("An audience"); near.push("Help when they write to you".replace("they write", `${he(P)} writes`)); near.push("A loan"); if (L.fr) near.push("Winning a fight together"); } }
  }
  const war = !house && b.kind === "lord" && C.HOUSES[h] && L.fr ? { join: `In a war with House ${HN(h)}, ${he(P)}'d join you.`, home: `In a war with House ${HN(h)}, ${he(P)}'d stay at home.`, fight: `In a war with House ${HN(h)}, ${he(P)}'d be on the other side.` }[B.friendWar(s, x)] : "";
  const oath = !house && L && L.fr && C.HOUSES[h] ? `${cap(he(P))}'ll swear to you when ${B.oathWhen(s, x)}.` : "";
  return { b, house, h, name: house ? `House ${HN(h)}` : L.name, by: P, id: house ? null : x, fight, never: never.slice(0, 3), way: way.slice(0, 2), near: near.slice(0, 3), war, oath };
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
