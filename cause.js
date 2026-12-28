/* v6.0.0: what it's about. Every war has a cause, said out loud before it begins: who started it, over what, and what would end it.
   Nobody marches on you for being big. They march about something: a keep of theirs you hold, what's said about you, gold, an ally, a
   promise. And they ask first. Give it back, pay for it, talk it over, or tell them no. A house that can't win looks for another way:
   a stronger friend, not a brave end. Take three keeps in four years without a reason and the others will have one between them.
   The same goes for you. March without a cause and the war says so. The great houses fight each other over particular gates, and stop
   when they have them.
   State: houses[h].why = {k, t, id, who, by, at, d, yours, hid} while the war lasts, .last = the same when it's over (+ how, on).
   s.cz = { own, lost: [{id,h,at,d}], asks: {h: {at, k, id, ans}}, lg: {at, lead, with, id, until, st}, t, bow: {h: turn} }. aiwars[i][3] = {k, t, id, by}. All optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, ri, pick, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); }, arg = (s, i = 0) => (s.evArg || [])[i];
const HD = id => C.HOLDINGS[id], hm = id => HD(id) ? HD(id).name : "a keep", Hm = id => cap(hm(id)), HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1], news = (s, t) => B.news && B.news(s, t), hist = (s, h, t) => B.houseHist && B.houseHist(s, h, t);
const Z = s => s.cz || (s.cz = { lost: [], asks: {} }), Z0 = s => s.cz || { lost: [], asks: {} }, W = (s, h) => s.realm && s.realm.houses[h], hold = (s, id) => s.realm.hold[id], mine = (s, id) => !!id && !!hold(s, id) && hold(s, id).liege === "you";
const near = (s, h, id) => { const p = HD(id).prov; return B.houseHoldings(s, h).some(x => HD(x).prov === p || C.PROVINCES[HD(x).prov].adj.includes(p)); };
// v7.0.0: the family's own page knows the head by a bare name, so a woman who knelt was put down as a man
const titled = (s, h) => { const p = B.houseHeadP && B.houseHeadP(s, h), n = (p && p.name) || C.HOUSES[h].head, sex = (p && p.sex) || (/^(Lady|Queen) /.test(n) ? "f" : "m"); return { name: /^(Lord|Lady|King|Queen|Prince|Princess) /.test(n) ? n : `${sex === "f" ? "Lady" : "Lord"} ${n}`, sex }; };
const head = (s, h) => (B.houseHead && B.houseHead(s, h)) || C.HOUSES[h].head;

/* ================= the reason ================= */
// t: what everyone is told. Who gains by it in secret isn't in t, and isn't shown until it comes out some other way (hid)
const WHY = {
  back: (s, h, o) => `You hold ${hm(o.id)}, and it was theirs.`,
  league: (s, h, o) => `You've taken too much too quickly, and ${hm(o.id)} was the last of it.`,
  name: () => "They've heard what's done in your name, and they won't live next to it.",
  edge: (s, h, o) => `They want ${hm(o.id)}, and they don't think you can hold it.`,
  gold: (s, h, o) => `There's gold under ${hm(o.id)}.`,
  ally: (s, h, o) => `House ${HN(o.who)} is their friend, and House ${HN(o.who)} is at war with you.`,
  rising: (s, h, o) => `They knelt to you, and ${o.who} never got used to it.`,
  church: () => "The Church called for it, and they came.",
  dead: (s, h, o) => `${o.who || "Somebody"} wants your dead back in the ground, and wrote to everybody who agreed.`,   // v8.0.0 (known.js)
  throne: (s, h, o) => `You said the throne was yours. ${o.who} is sitting on it.`,
  traitor: (s, h, o) => `${o.who || "The King"} has named you a traitor.`,
  pledge: (s, h, o) => `${Hm(o.id)} was pledged to you, in ink, and they've shut the gate.`,
  paper: () => "You owed them money, and you burnt the paper.",
  purse: (s, h, o) => `It was your gold behind the rising at ${hm(o.id)}.`,
  claim: (s, h, o) => `${o.who} has come back for what was House ${HN(h)}'s.`,
  push: () => "They say you've slighted them once too often.",
  blood: (s, h, o) => `They say you killed ${o.who || "their own"}, and you told them to prove it.`,   // v7.10.0
  knife: () => "You sent a knife to their table.",
  insult: () => "You promised them a marriage, and then you didn't.",
  woke: (s, h, o) => `${o.who} woke up, and remembered.`,
  lure: () => "You went behind their back to one of their lords.",
  summons: () => "You told them to kneel.",
  answer: () => "They'd had enough of being answered like that.",
  feud: (s, h, o) => o.yours ? `It began over ${o.over || "something small"}, and you'd had enough.` : `It began over ${o.over || "something small"}, and ${o.who} never let it go.`,   // v7.12.0 (feuds.js)
  grain: () => "They're hungry, and you aren't.",   // v7.12.0 (sparks.js)
  murder: (s, h, o) => `You killed ${o.who}, and you've said so.`,
  hand: (s, h, o) => `You had ${o.who} sign a paper. ${o.sex === "f" ? "She" : "He"} was dead at the time.`,   // v9.0.0 (signed.js)
  shelter: (s, h, o) => `${o.who} had gone to them for help, and you marched on ${o.who} anyway.`,   // v7.12.1
  drag: (s, h, o) => `You helped House ${HN(o.who)} against them.`,
  // yours
  lost: (s, h, o) => `You want ${hm(o.id)} back. It was yours until ${o.d}.`,
  asked: (s, h, o) => `They'd told you they were coming for ${hm(o.id)}. You didn't wait.`,
  friend: (s, h, o) => `House ${HN(o.who)} is family, and they're at war with it.`,
  liege: (s, h, o) => `You're sworn to House ${HN(o.who)}, and it's House ${HN(o.who)}'s war.`,
  writ: () => "You had the King's leave, in writing.",
  beside: (s, h, o) => `You stood up beside House ${HN(o.who)}.`,
  lords: () => "Your own lords asked for this one.",
  empty: (s, h, o) => `The throne's empty. You've claimed it, and they're for ${o.who}.`,
  side: (s, h, o) => `You've declared for ${o.who}, and they haven't.`,
  ashes: (s, h, o) => `They came to ${hm(o.id)} in the night, and left nobody.`,   // v7.12.0
  ward: (s, h, o) => `${o.who} died in their care.`,
  none: (s, h, o) => o.id ? `You wanted ${hm(o.id)}. They hadn't done anything.` : "They hadn't done anything."
};
C.WAR_WHY = Object.keys(WHY);
// reasons other people would call a reason
const FAIR = ["lost", "asked", "friend", "liege", "writ", "beside", "lords", "pledge", "empty", "side", "feud", "ashes", "ward"];
B.whyFair = y => !y || !y.yours || FAIR.includes(y.k);
// what could fairly be said for marching on them today, if anything
B.yourCause = function (s, h, id) {
  const z = Z0(s), L = z.lost.filter(l => l.h === h && hold(s, l.id).liege === h), l = L.find(l => l.id === id) || L[L.length - 1]; if (l) return { k: "lost", id: l.id, d: l.d };
  const n = s.debts && s.debts.notes.find(n => n.h === h && n.war && n.keep); if (n) return { k: "pledge", id: n.keep };
  if (B.hasLeave && B.hasLeave(s, h)) return { k: "writ" };
  const a = z.asks[h]; if (a && a.ans === "no" && a.id && s.turn - a.at <= 12) return { k: "asked", id: a.id };
  const w = s.realm.aiwars.filter(w => w.includes(h)).map(w => w[0] === h ? w[1] : w[0]); if (w.includes(s.realm.liege)) return { k: "liege", who: s.realm.liege };
  const f = w.find(x => C.HOUSES[x] && B.isAlly(s, x)); if (f) return { k: "friend", who: f };
  // v6.0.0: an empty throne, and you've said who should have it (a claimant's march used to be put down to wanting the keep)
  const K = s.crown, S = K && K.vacant ? K.succ : null, on = S && K.backing && S.claims[K.backing] ? Object.keys(S.claims).find(c => c !== "you" && S.claims[c].house === h) || S.backers[h] : null;
  if (on && on !== K.backing && S.claims[on]) return { k: K.backing === "you" ? "empty" : "side", who: S.claims[K.backing === "you" ? on : K.backing].name.replace(/,.*$/, "") };
  return { k: "none", id: id || null };
};
B.blame = function (s, h, k, o) {
  const w = W(s, h); if (!w) return { t: "" }; if (w.war && w.why) return w.why; o = o || {};
  if (k === "march") o = Object.assign({}, o, B.yourCause(s, h, o.id)); else o = Object.assign({}, o, { k });
  if (!WHY[o.k]) o.k = "answer"; const y = { k: o.k, by: o.yours ? "you" : h, at: s.turn, d: B.date(s) }; for (const f of ["id", "who", "yours", "over"]) if (o[f]) y[f] = o[f];
  y.t = WHY[o.k](s, h, o); if (o.k === "push") y.hid = "crown"; w.why = y; return y;
};
// a war from before anyone wrote these down: say what the chronicle says, or say nobody remembers
B.warWhy = function (s, h) { const w = W(s, h); if (!w || !w.war) return null; if (w.why) return w.why;
  const e = (s.chronicle || []).slice().reverse().find(e => new RegExp(`House ${HN(h)}\\b`).test(e.t) && /^(Went to war with|House .+ (declared war|went to war|rose in rebellion))|: at war with you|held a grudge into war/.test(e.t)); return { k: "old", t: e ? e.t.replace(/^([^.]*)$/, "$1.") : "It began before anybody here was writing things down.", at: null }; };
B.warWant = function (s, h) { const y = B.warWhy(s, h); if (!y) return ""; if (y.yours) return "To be left alone.";
  return y.id && mine(s, y.id) ? `${Hm(y.id)}.` : y.k === "ally" ? (W(s, y.who) && W(s, y.who).war ? `They'll go home when House ${HN(y.who)} does.` : "To go home.") : y.k === "rising" ? "Never to kneel again." : y.k === "name" ? "You, answering for it." : y.k === "throne" || y.k === "traitor" ? "Your knee, or your head." : y.k === "church" ? "What the Church wants." : y.k === "grain" ? "Bread." : y.k === "dead" ? "Your dead, out of their sight." : ["insult", "lure", "paper", "purse", "summons", "push", "answer", "feud", "drag", "shelter"].includes(y.k) ? "Something that sounds like sorry." : y.k === "murder" ? "You, answering for it." : "Whatever they can get."; };

/* ================= what's between you ================= */
// open quarrels, worst first: {k, id, w}. A keep taken from a family is argued about for twelve years, less once it's sworn or its lord is content
B.quarrels = function (s, h) {
  if (!s.realm || !W(s, h) || !C.HOUSES[h]) return []; const out = [], G = B.grudges(s).filter(g => g.house === h && g.why === "took" && mine(s, g.hold) && !g.paid && s.turn - g.at <= 48), seen = {};
  for (const g of G) { if (seen[g.hold]) continue; seen[g.hold] = 1; const L = hold(s, g.hold).lord; out.push({ k: "back", id: g.hold, w: (HD(g.hold).seat ? 3 : 1.6) * (1 - (s.turn - g.at) / 72) * (L && L.op >= 50 ? 0.6 : 1) }); }
  if (s.infamy >= 45) out.push({ k: "name", w: (s.infamy - 30) / 25 });
  const a = Z0(s).asks[h]; if (a && a.k === "edge" && a.ans === "no" && mine(s, a.id) && s.turn - a.at < 12) out.push({ k: "edge", id: a.id, w: 1 });
  if (a && a.k === "gold" && a.ans === "no" && mine(s, a.id) && s.turn - a.at < 12) out.push({ k: "gold", id: a.id, w: 1.5 });
  return out.sort((x, y) => y.w - x.w);
};
// gold under a hill of yours: the biggest house that can see the smoke wants to talk about it
B.goldAsk = function (s, h, id) { const z = Z(s), a = z.asks[h]; if (queued(s, /^quarrel_ask/) || (a && s.turn - a.at < 16)) return false; z.asks[h] = { at: s.turn, k: "gold", id }; z.t = s.turn; s.queue.push("quarrel_ask:" + h); return true; };
B.quarrelText = (s, h, q) => q.k === "back" ? `You hold ${hm(q.id)}, and it was theirs.` : q.k === "name" ? "They don't like what's done in your name." : q.k === "gold" ? `They want a share of the gold at ${hm(q.id)}, and you've said no.` : `They've asked for ${hm(q.id)}, and you've said no.`;
// why it's quiet, and why it might not stay so
B.peaceWhy = function (s, h) {
  const w = W(s, h); if (!w || w.war || B.houseStand(s, h) !== "free") return null; const on = [], off = B.quarrels(s, h).map(q => B.quarrelText(s, h, q)), l = w.last;
  if (s.realm.liege === h) on.push("You're sworn to them."); if (B.isAlly(s, h)) on.push("You're family."); if (w.truce > s.turn) on.push(`There's a truce, for ${w.truce - s.turn} more season${w.truce - s.turn === 1 ? "" : "s"}.`);
  if (s.dep && s.dep.routes && s.dep.routes[h]) on.push("There's trade."); if (l && l.how) on.push(l.how); if (!off.length && !on.length) on.push(w.op <= -30 ? "They don't like you, but there's nothing to fight about." : "There's nothing between you."); return { on, off, l };
};
const eligible = (s, h) => { const w = W(s, h); return !!w && !w.war && !(w.truce > s.turn) && s.realm.liege !== h && !B.crownHouse(s, h) && !B.bound(s, h) && !B.isAlly(s, h) && B.houseHoldings(s, h).length > 0; };
const bigness = s => B.provincesHeld(s).length + B.mineAll(s).length / 8, free = s => Object.keys(C.HOUSES).filter(h => eligible(s, h));
const friendsOf = (s, h) => (B.alliesOf(s, h) || []).filter(x => x !== "you" && W(s, x) && !B.isAlly(s, x) && B.houseHoldings(s, x).length).reduce((a, x) => a + B.houseStrength(s, x) * 0.5, 0);
// who'd come for you if somebody bigger did
B.shield = s => { const R = s.realm, K = s.crown || {}, n = B.regionOf && B.regionOf(s), L = [R.liege, ...Object.keys(C.HOUSES).filter(h => B.isAlly(s, h)), n && n.h, K.house && W(s, K.house) && W(s, K.house).op >= 25 && !K.vacant ? K.house : null].filter(h => h && h !== "you" && W(s, h) && !W(s, h).war && B.houseHoldings(s, h).length); return [...new Set(L)]; };
const queued = (s, re) => s.queue.some(q => re.test(q)) || (s.pending && re.test(s.pending.id || ""));

B.quarrelSeason = function (s) {
  if (!s.realm || s.title < 4 || s.dead) return; const z = Z(s), own = Object.keys(s.realm.hold).filter(id => mine(s, id));
  if (z.own) for (const id of z.own) { const h = hold(s, id).liege; if (h !== "you" && C.HOUSES[h] && !z.lost.some(l => l.id === id)) z.lost.push({ id, h, at: s.turn, d: B.date(s) }); }
  z.lost = z.lost.filter(l => !mine(s, l.id) && !l.gave && s.turn - l.at < 80).slice(-12); z.own = own;
  // allies who came for somebody else's war go home with it
  for (const h of B.atWar(s)) { const y = W(s, h).why; if (y && y.k === "ally" && W(s, y.who) && !W(s, y.who).war && s.turn - y.at >= 1) { quiet(s, h, 12, `They'd come for House ${HN(y.who)}, and House ${HN(y.who)} went home.`); say(s, `House ${HN(h)} came for House ${HN(y.who)}. House ${HN(y.who)} has gone home, and so have they.`); } }
  leagueSeason(s, z);
  const big = Math.max(1, bigness(s)), you = B.yourStrength(s); let asked = queued(s, /^quarrel_ask/) || s.turn - (z.t == null ? -99 : z.t) < 5;
  for (const h of free(s)) {
    const w = W(s, h), Q = B.quarrels(s, h), str = B.houseStrength(s, h);
    if (Q.length) { const pull = Q.reduce((a, q) => a + q.w, 0); w.op = clamp(w.op - Math.min(2.6, 0.3 * pull * (0.7 + 0.45 * big)), -100, 100); }
    const a = z.asks[h], q = Q[0];
    if (!q) { // somebody ambitious, somebody small, and a border
      if (a && s.turn - a.at < 24 || asked || w.op > 5 || str < 3000 || str < you * 1.15 || B.itch(s) < 1.3 && !chance(s, 0.4) || !chance(s, 0.026 * B.itch(s))) continue; const id = own.filter(id => id !== B.seatOf(s) && near(s, h, id))[0]; if (!id) continue;
      z.asks[h] = { at: s.turn, k: "edge", id }; z.t = s.turn; s.queue.push("quarrel_ask:" + h); asked = 1; continue; }
    if (w.op >= -30 + 5 * B.itch(s)) continue;
    if (!a || s.turn - a.at >= 24 || (a.k !== q.k && s.turn - a.at >= 8)) { if (!asked && chance(s, 0.3 * B.itch(s))) { z.asks[h] = { at: s.turn, k: q.k, id: q.id || null }; z.t = s.turn; s.queue.push("quarrel_ask:" + h); asked = 1; } continue; }
    if (a.ans !== "no" || s.turn - a.at < 2 || w.op >= -50 + 10 * B.itch(s)) continue;
    const pow = str + friendsOf(s, h), hope = pow >= you * 0.3;
    if (hope) { if (str > 1500 && B.warRoom(s, h) && chance(s, 0.12 * big * B.itch(s))) { B.blame(s, h, q.k, { id: q.id }); w.war = 1; w.weary = 0; const y = w.why; news(s, `House ${HN(h)} declares war on ${B.heroName(s)}. ${q.id ? `It wants ${hm(q.id)}.` : "It says somebody had to."}`); chron(s, `House ${HN(h)} declared war on you. ${y.t}`, true); say(s, `House ${HN(h)} has declared war on you. ${y.t} They did ask.`); s.stop = s.stop || "war"; } }
    else if (!(z.bow && s.turn - z.bow[h] < 32) && chance(s, 0.12)) bow(s, h, z);
  }
};
// a house that can't win doesn't have to lose: it finds somebody big to stand behind
function bow(s, h, z) {
  z.bow = z.bow || {}; const to = Object.keys(C.HOUSES).filter(x => x !== h && B.houseStand(s, x) === "free" && !B.isAlly(s, x) && !(B.alliesOf(s, h) || []).includes(x) && B.houseStrength(s, x) > B.houseStrength(s, h) && !s.realm.aiwars.some(w => w.includes(h) && w.includes(x))).sort((a, b) => B.houseStrength(s, b) - B.houseStrength(s, a))[0]; z.bow[h] = s.turn; if (!to) return; B.alliesOf(s, h);
  s.realm.alliances.push({ a: h, b: to, since: s.turn, why: "you" }); news(s, `House ${HN(h)} and House ${HN(to)} are allies now. Nobody says who it's about.`); say(s, `House ${HN(h)} can't fight you, and knows it. It has gone to House ${HN(to)} instead, and House ${HN(to)} has said yes.`); hist(s, h, `Looked for a friend against ${B.heroName(s)}, and found House ${HN(to)}.`);
}
// peace, with what made it written down
function quiet(s, h, truce, how) { const w = W(s, h); if (!w.war) return; B.peaceDone(s, h, "gold"); w.truce = Math.max(w.truce || 0, s.turn + truce); w.last = Object.assign(w.last || {}, { how, on: s.turn }); }
const pay = (s, id) => Math.max(200, Math.round((HD(id).levy * 0.35 + (HD(id).seat ? 1200 : 0)) / 10) * 10), settleG = (s, h, id) => { for (const g of B.grudges(s)) if (g.house === h && (!id || g.hold === id) && g.why === "took") { g.paid = 1; g.done = 1; } };
const giveBack = (s, h, id) => { const r = hold(s, id); r.liege = h; r.cast = null; r.trouble = null; if (!r.lord) r.lord = B.genLord(s, id, HD(id).seat ? {} : HD(id)); if (r.lord) { r.lord.op = Math.max(r.lord.op || 0, 35); r.lord.opL = 60; delete r.lord.kneeled; } settleG(s, h, id); const z = Z(s); if (z.own) z.own = z.own.filter(x => x !== id); if (s.region) for (const v of B.regionLords(s, HD(id).prov)) if (hold(s, v).liege !== "you") hold(s, v).lord.op = clamp((hold(s, v).lord.op || 0) + 4, 0, 100); };
const canGive = (s, id) => !mine(s, id) ? "It isn't yours to give." : id === B.seatOf(s) ? "You live there." : s.realm.threats.some(t => t.id === id) ? "It's under siege." : "";
const talkOdds = (s, h) => clamp(0.18 + s.hero.stats.presence * 0.025 + (W(s, h).op + 40) / 250 + Math.min(0.12, s.renown / 6000) - s.infamy / 250, 0.08, 0.85);
const ask = (s, h) => Z(s).asks[h] || {};

const canTrust = (s, h) => W(s, h).trust && W(s, h).trust.broken ? "They wouldn't send their miners to somebody who breaks promises." : s.infamy >= 45 ? "They've heard what happens to people near you." : null;
/* What a gift could do about it. The Mind learns what they came for, which isn't always what they've asked for. The dead can be a thing
   somebody saw in the fog: it stops the asking, and it's the kind of thing people talk about. */
const mindful = s => s.origin && B.mindRank ? B.mindRank(s) : -1, bones = s => (s.hollow ? (s.hollow.skeleton || 0) + (s.hollow.ghoul || 0) : 0);
function gifts(s, h, a, end) {
  if (!s.origin) return []; const H = head(s, h), out = [], z = Z0(s).asks[h] || {}, id = a.id;
  if (mindful(s) >= 0 && !z.know) out.push({ t: a.k === "name" || !arg(s, 1) ? "Look at the envoy" : `Look at ${H}`, hint: "The Mind, 4 mana. What they've been told to say is on top. What it's about is underneath.", req: s2 => s2.hero.mana < 4 ? "Needs 4 mana." : null, go: s2 => { s2.hero.mana -= 4; const q = Z(s2); q.asks[h].know = 1; q.again = `quarrel_ask:${h}${arg(s2, 1) ? ":1" : ""}`;
    return a.k === "back" ? `It isn't the keep. There's a grave behind the kitchen at ${hm(id)}, a small one, with a wooden horse on it. Somebody goes every spring. Nobody went this spring.` : a.k === "name" ? "One of the names on the list is the envoy's own. It's a sister's. The envoy was going to read it out like the others." : a.k === "gold" ? `They're broke. It's all on ${H}'s back: the wages are two seasons late, and there's a wedding. They don't want your hill. They want to get to the end of the year without anybody noticing.` : `They haven't got the men for it. Half of what ${H} says is in the field is in bed, with something going round the camp. If you said no, today, it would stay no.`; } });
  if (z.know && a.k === "back") out.push({ t: "Open the kitchen gate", hint: "Every spring, for whoever wants to come. It costs nothing, and the claim goes.", go: s2 => { settleG(s2, h, id); const x = W(s2, h); x.op = clamp(x.op + 25, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 12); end(s2, "grave", `You opened the kitchen gate at ${hm(id)}.`); chron(s2, `Let House ${HN(h)} come to ${hm(id)} every spring, to a grave.`); return `Nobody has said anything about a grave. You see that being noticed, and put away. "That would be," says ${arg(s2, 1) ? H : "the envoy"}, and doesn't finish. In April two women come with a brush and a pot of blue paint, and do the horse.`; } });
  if (z.know && a.k === "name") out.push({ t: "Say her name before they do", hint: "And tell the envoy what happened to her. All of it. Infamy −6.", go: s2 => { s2.infamy = Math.max(0, s2.infamy - 6); const x = W(s2, h); x.op = clamp(x.op + 22, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 8); end(s2, "told", "You told the envoy the truth."); return "It takes some time. The envoy doesn't write any of it down. The rest of the list stays rolled up, and at the end the envoy says thank you, which neither of you was ready for."; } });
  if (z.know && a.k === "gold") { const g = Math.max(100, Math.round(HD(id).levy * 0.1 / 10) * 10); out.push({ t: "Send a wedding present", hint: `${fmt(g)} gold, in a box with a ribbon. Nobody will have to have asked.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; const x = W(s2, h); x.op = clamp(x.op + 28, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 12); end(s2, "wedding", "You sent a wedding present."); return `"How did you know there was a wedding?" says the envoy. You say there's always a wedding. The wages are paid by the end of the week. You're sent a slice of the cake. It's survived the journey better than the envoy.`; } }); }
  if (z.know && a.k === "edge") out.push({ t: "\"How's everybody's chest?\"", hint: "They haven't got the men, and now they know you know. No cost, and no quarrel.", go: s2 => { const x = W(s2, h); x.truce = Math.max(x.truce || 0, s2.turn + 10); end(s2, "bluff", "They hadn't the men, and you knew."); return `The envoy goes a very interesting colour. "Improving," says the envoy, after a bit. You send a barrel of honey back with the horses. It isn't the sort of thing anybody could be offended by.`; } });
  if (a.k !== "name" && bones(s) >= 30) out.push({ t: "Let them see something in the fog", hint: "60 of the dead or as many as you have, on their side of the hill, going home. They'll stop asking. They won't like you, and there'll be talk.", go: s2 => { const x = W(s2, h); x.truce = Math.max(x.truce || 0, s2.turn + 12); x.op = clamp(x.op - 10, -100, 100); end(s2, "fog", "Something was seen in the fog, and they stopped asking."); if (B.leaveTrace) B.leaveTrace(s2, { k: "village", w: 3, place: `near ${hm(a.id)}` }); return `The envoy's party camps by the road. At about two in the morning a lot of people go past, very quietly, all in step, and one of them's wearing the envoy's grandfather's helmet. Nobody at House ${HN(h)} can say exactly why they've stopped writing to you about ${hm(a.id)}.`; } });
  return out;
}
for (const k of ["choose", "eventContinue"]) { const f = B[k]; B[k] = function (s) { const r = f.apply(this, arguments), z = s.cz; if (z && z.again && !s.pending && !s.dead) { const q = z.again; delete z.again; X.openEvent(s, q); } return r; }; }

/* ================= they ask first ================= */
B.quarrelOpen = function (s, h) { if (s.pending || s.dead || !B.quarrels(s, h).length || !W(s, h) || W(s, h).war) return false; const q = B.quarrels(s, h)[0], z = Z(s), a = z.asks[h]; if (!a || a.ans || a.k !== q.k) z.asks[h] = { at: s.turn, k: q.k, id: q.id || null }; X.openEvent(s, `quarrel_ask:${h}:1`); return !!s.pending; };
B._evmap = null;
ev({ id: "quarrel_ask", valid: s => { const h = arg(s), a = s.realm && Z0(s).asks[h]; return !!a && !!W(s, h) && !W(s, h).war && B.houseHoldings(s, h).length > 0 && (!a.id || mine(s, a.id)); },
  title: s => { const a = ask(s, arg(s)); return arg(s, 1) ? "You went to them first" : a.k === "name" ? "They'd like a word" : `About ${hm(a.id)}`; },
  text: s => { const h = arg(s), a = ask(s, h), H = head(s, h), str = B.houseStrength(s, h), you = B.yourStrength(s);
    const n = `House ${HN(h)} can put ${fmt(str)} men in a field. You can put ${fmt(you)}.`;
    if (a.k === "name") return `${arg(s, 1) ? `${H} hears you out in the yard.` : `${H}'s envoy won't sit down.`} ${B.voice(s, "quarrel_ask", [`There's a list. It's names, mostly, and a village. "I was told to read it to you," the envoy says, "and then to see what you did with your face."`, `There's a list, and it's longer than the last time anybody had a list. The envoy reads it without looking up. It takes until the candles want changing. "That's this side of the page," the envoy says.`, `The envoy has a small box, and doesn't open it. "It's what was left," the envoy says. "I'm to leave it with you or bring it home, depending." There's a list as well. It's names.`, `"I knew two of these," says the envoy, before the list's even unrolled. "I thought that I'd tell you, so you'd know why I was reading it like this."`])} ${n}`;
    if (a.k === "gold") return `${H}'s envoy has brought a stone, wrapped in a handkerchief. There's a thread of yellow in it. "It was in a stream," the envoy says. "On our side. It came from ${hm(a.id)}." The stone goes on the table. "It seems to be coming to us anyway. We thought it might like some help." ${n}`;
    if (a.k === "edge") return `${H} would like ${hm(a.id)}. The envoy says so quite pleasantly. It's nearer to them than to you, and there's been some thought given to who'd come if they simply took it. ${n}`;
    return `${arg(s, 1) ? `Nobody expected you. ${H} has you given a chair, and some soup, and doesn't have any.` : `${H}'s envoy has brought a map. It's an old one. ${Hm(a.id)} is on it, in House ${HN(h)}'s colours.`} "${hm(a.id).replace(/^./, c => c.toUpperCase())}," says ${arg(s, 1) ? H : "the envoy"}. "We'd like it back. We thought we'd ask." ${n}`; },
  choices: s => { const h = arg(s), a = ask(s, h), w = W(s, h), id = a.id, out = []; if (!w) return [{ t: "Go on", go: () => "" }];
    const end = (s2, ans, how) => { const z = Z(s2); z.asks[h] = Object.assign({}, a, { at: s2.turn, ans }); if (how) W(s2, h).last = { k: a.k, how, on: s2.turn }; }, q = Math.min(0.9, talkOdds(s, h) + (arg(s, 1) ? 0.1 : 0));
    if (a.k === "back") { const g = pay(s, id), no = canGive(s, id);
      out.push({ t: `Give ${hm(id)} back`, hint: "Four years' truce, and nothing left between you.", req: s2 => canGive(s2, id) || null, go: s2 => { giveBack(s2, h, id); const x = W(s2, h); x.op = clamp(x.op + 35, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 16); end(s2, "gave", `You gave ${hm(id)} back.`); chron(s2, `Gave ${hm(id)} back to House ${HN(h)}. They'd asked.`, true); news(s2, `${B.heroName(s2)} gives ${hm(id)} back to House ${HN(h)}.`); return `You take the banner down yourself. It's folded, and somebody finds a box for it. In ${hm(id)} an old man who has served both houses goes up to the wall and stands there, and then goes back in, because it's cold.`; } },
        { t: "Pay them for it", hint: `${fmt(g)} gold. They give up the claim, and two years' truce.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; settleG(s2, h, id); const x = W(s2, h); x.op = clamp(x.op + 18, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 8); end(s2, "paid", `You paid them for ${hm(id)}.`); chron(s2, `Paid House ${HN(h)} for ${hm(id)}.`); return `It takes a morning to count. Nobody says what it's for. At the end the envoy rolls up the map, and leaves it on your table.`; } });
    }
    if (a.k === "name") { const g = Math.round((300 + s.infamy * 12) / 10) * 10;
      out.push({ t: "Pay what's owed to the people on the list", hint: `${fmt(g)} gold. Infamy −12.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; s2.infamy = Math.max(0, s2.infamy - 12); const x = W(s2, h); x.op = clamp(x.op + 20, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 6); end(s2, "paid", "You paid the people on their list."); return `It goes out in small bags, with a clerk, who comes back in a fortnight and asks if he could do something else. "They were all very polite," he says.`; } }); }
    if (a.k === "gold") { const g = Math.max(240, Math.round(HD(id).levy * 0.25 / 10) * 10);
      out.push({ t: "Give them a share of this year's", hint: `${fmt(g)} gold. Three years' truce.`, req: s2 => s2.gold < g ? `Needs ${fmt(g)} gold.` : null, go: s2 => { s2.gold -= g; const x = W(s2, h); x.op = clamp(x.op + 15, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 12); end(s2, "paid", `They had a share of the gold at ${hm(id)}.`); return "The envoy leaves the stone behind. It turns out to be worth about four pence."; } },
        { t: "Dig it together", hint: `Their miners and yours. ${fmt(Math.round(g / 2))} gold for a second shaft, and they'll think much better of you.`, req: s2 => s2.gold < Math.round(g / 2) ? `Needs ${fmt(Math.round(g / 2))} gold.` : canTrust(s2, h), go: s2 => { s2.gold -= Math.round(g / 2); const x = W(s2, h), r = hold(s2, id); x.op = clamp(x.op + 30, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 16); r.pros = clamp(B.prosOf(s2, id) - 8, 0, 100); end(s2, "shared", `Their miners dig with yours at ${hm(id)}.`); chron(s2, `Shared the gold at ${hm(id)} with House ${HN(h)}.`); return `There's less of it for ${hm(id)}, and the town says so. But the two sets of miners have the same cough, and the same song about it, with different words. By the spring they've agreed on the words.`; } }); }
    if (a.k === "edge" || a.k === "gold") { const S = B.shield(s).filter(x => x !== h), T = S.reduce((n, x) => n + B.houseStrength(s, x), 0), str = B.houseStrength(s, h), p = clamp(0.35 + 0.35 * T / Math.max(1, str), 0.2, 0.95);
      if (S.length) out.push({ t: `"You'd have to ask ${head(s, S[0])} about that"`, hint: `House ${HN(S[0])} would come. About ${Math.round(p * 100)}% that's enough.`, go: s2 => { if (chance(s2, p)) { W(s2, h).truce = Math.max(W(s2, h).truce || 0, s2.turn + 12); end(s2, "shield", `House ${HN(S[0])} would have come for you.`); return `"Ah," says the envoy, and has some more of the cheese. They talk about the weather for a while. It's never mentioned again.`; } end(s2, "no"); return `"We did ask," says the envoy. "They said they'd be very sorry to hear about it."`; } });
      if (a.k === "edge") out.push({ t: `Let them have ${hm(id)}`, hint: "Four years' truce.", req: s2 => canGive(s2, id) || null, go: s2 => { giveBack(s2, h, id); W(s2, h).op = clamp(W(s2, h).op + 15, -100, 100); W(s2, h).truce = Math.max(W(s2, h).truce || 0, s2.turn + 16); end(s2, "gave", `You let them have ${hm(id)}.`); chron(s2, `Let House ${HN(h)} have ${hm(id)}, without a blow.`, true); return "They're very good about it. They let your people keep the dogs."; } }); }
    out.push(...gifts(s, h, a, end));
    out.push({ t: a.k === "name" ? "Tell them how it was" : "Sit down and talk it through", hint: `About ${Math.round(q * 100)}% it's left where it lies, for a year and a half (presence).`, go: s2 => { if (chance(s2, q)) { if (a.k === "back") settleG(s2, h, id); const x = W(s2, h); x.op = clamp(x.op + 12, -100, 100); x.truce = Math.max(x.truce || 0, s2.turn + 6); end(s2, "talked", "You sat down and talked."); return `It goes on past supper. At some point the map gets used to wedge the window. ${a.k === "back" ? `Nobody says you can keep ${hm(id)}. It's just that by the end nobody's asking.` : "By the end it isn't friendly, but it's a different sort of quiet."}`; } W(s2, h).op = clamp(W(s2, h).op - 4, -100, 100); end(s2, "no"); return `You talk for an hour. The envoy says everything twice, the same way, like somebody who's been told to. "I'll tell them what you said," the envoy says. It doesn't sound like much.`; } },
      { t: a.k === "name" ? "Tell them to mind their own village" : a.k === "gold" ? `"It's my hill"` : a.k === "edge" ? `"Come and get it"` : `"It's mine now"`, hint: B.houseStrength(s, h) + friendsOf(s, h) >= B.yourStrength(s) * 0.3 ? "They may come for it. They'd have some chance." : "They can't come for it alone. They'll look for somebody who can.", go: s2 => { W(s2, h).op = clamp(W(s2, h).op - 8, -100, 100); if (a.k === "gold") W(s2, h).op = Math.min(W(s2, h).op, -42); if (a.k === "edge") W(s2, h).op = Math.min(W(s2, h).op, -36); end(s2, "no"); return a.k === "gold" ? `"Of course," says the envoy, and wraps the stone up again, and takes it home.` : a.k === "name" ? "The envoy folds the list up small, and thanks you, and puts it somewhere safe." : `"I see," says the envoy, and looks round your hall, slowly, as if there might be a question about it later.`; } });
    return out; } });

/* ================= enough of them ================= */
// three keeps in four years, by a lord who gave no reason: the neighbours find each other
const grabs = s => (s.grd ? s.grd.list : []).filter(g => g.why === "took" && !g.paid && g.house && !g.fair && mine(s, g.hold) && s.turn - g.at < 16);
B.league = s => { const l = s.cz && s.cz.lg; return l && l.st ? l : null; };
// v7.12.0: or by nothing you did lately: only by how much of it is yours. A keep somebody else had once, near one of them, never a seat
const grownKeep = s => { const F = free(s), L = B.mineAll(s).filter(id => id !== B.seatOf(s) && !HD(id).seat && F.some(h => near(s, h, id)) && !canGive(s, id)); return L.find(id => C.HOUSES[hold(s, id).was]) || L.sort((a, b) => HD(b).levy - HD(a).levy)[0] || null; };
function leagueSeason(s, z) {
  const l = z.lg;
  if (l && l.st === "war") { l.with = l.with.filter(h => W(s, h).war && W(s, h).why && W(s, h).why.k === "league"); if (!l.with.length || !mine(s, l.id)) { for (const h of l.with) quiet(s, h, 12, `${Hm(l.id)} went back, and they'd only come for that.`); if (l.with.length) say(s, `${Hm(l.id)} isn't yours any more. The houses that came for it have gone home.`); l.st = 0; } return; }
  if (l && l.st === "talk") { l.with = l.with.filter(h => eligible(s, h)); if (l.with.length < 2 || !mine(s, l.id)) { l.st = 0; say(s, "The houses that were talking have stopped. Nobody sends to tell you."); return; }
    if (s.turn >= l.until && B.warRoom(s)) { l.st = "war"; for (const h of l.with) { B.blame(s, h, "league", { id: l.id }); const w = W(s, h); w.war = 1; w.weary = 0; w.op = Math.min(w.op, -40); } const T = `${list(l.with.map(h => `House ${HN(h)}`))} went to war with you together. They want ${hm(l.id)} back where it was.`; say(s, T); chron(s, T, true); news(s, `${list(l.with.map(h => `House ${HN(h)}`))} march on ${B.heroName(s)} together.`); s.stop = s.stop || "war"; } return; }
  if (l && s.turn - l.at < 28 || queued(s, /^league_ask/) || !B.warRoom(s)) return; const G = grabs(s), top = Math.max(0, ...free(s).map(h => B.houseStrength(s, h))), many = G.length >= (B.yourStrength(s) > top * 1.5 ? 2 : 3), grown = !many && s.title < 6 && B.itch(s) >= 1.5 && B.mineAll(s).length >= 10 && B.yourStrength(s) > top * 0.7; if (!(many && chance(s, 0.2 * B.itch(s))) && !(grown && chance(s, 0.09 * B.itch(s)))) return;   // v7.12.0: sooner, once you've outgrown them all
  const id = many ? G[G.length - 1].hold : grownKeep(s); if (!id) return; const you = B.yourStrength(s), F = free(s).filter(h => W(s, h).op < 15 && (B.quarrels(s, h).length || B.mineAll(s).some(x => near(s, h, x)))).sort((a, b) => (B.quarrels(s, b).length ? 1 : 0) - (B.quarrels(s, a).length ? 1 : 0) || B.houseStrength(s, b) - B.houseStrength(s, a)).slice(0, 4);
  if (!many) { F.sort((a, b) => B.houseStrength(s, a) - B.houseStrength(s, b)); let n = 0; const L = F.splice(0); for (const h of L) { n += B.houseStrength(s, h); if (F.length > 1 && n > you * 1.3) break; F.push(h); } F.reverse(); if (F.reduce((a, h) => a + B.houseStrength(s, h), 0) > you * 1.6) return; }   // only as many as it takes, and never more than you could stand against
  if (F.length < 2 || F.reduce((a, h) => a + B.houseStrength(s, h), 0) < you * 0.4) return;
  z.lg = { at: s.turn, lead: F[0], with: F, id, until: s.turn + 3, st: "talk", ...(many ? {} : { big: 1 }) }; s.queue.push("league_ask");
}
ev({ id: "league_ask", valid: s => { const l = B.league(s); return !!l && l.st === "talk" && mine(s, l.id); }, title: "They've been writing to each other",
  text: s => { const l = B.league(s), T = l.with.reduce((a, h) => a + B.houseStrength(s, h), 0), G = grabs(s); return `A carter tells you, because he thinks you know. ${list(l.with.map(h => `House ${HN(h)}`))} have had riders on the same road all month. Then a letter comes, with all their seals along the bottom, crowded, as if they hadn't left enough room. ${l.big ? `It isn't about anything you've done, it says. It's ${B.mineAll(s).length} keeps, and counting. Somebody has drawn a map, and coloured yours in, and run out of ink.` : `${list(G.slice(-4).map(g => Hm(g.hold)))}, it says, in less than four years.`} They'd like ${hm(l.id)} to go ${G.some(g => g.hold === l.id) || C.HOUSES[hold(s, l.id).was] ? "back " : ""}to House ${HN(hold(s, l.id).was && C.HOUSES[hold(s, l.id).was] ? hold(s, l.id).was : (G[G.length - 1] || { house: l.lead }).house)}. They've each got their own reasons, but that's the one they've agreed on. Together: ${fmt(T)} men. You: ${fmt(B.yourStrength(s))}.`; },
  choices: s => { const l = B.league(s); if (!l) return [{ t: "Go on", go: () => "" }]; const G = grabs(s), g = G.find(g => g.hold === l.id) || G[G.length - 1] || { house: l.lead }, to = B.houseHoldings(s, g.house).length ? g.house : l.lead, soft = l.with.slice().sort((a, b) => W(s, b).op - W(s, a).op)[0], bribe = Math.round((400 + B.houseStrength(s, soft) * 0.12) / 10) * 10;
    const calm = (s2, how, n) => { for (const h of l.with) { const w = W(s2, h); w.op = clamp(w.op + n, -100, 100); w.truce = Math.max(w.truce || 0, s2.turn + 8); w.last = { k: "league", how, on: s2.turn }; } Z(s2).lg.st = 0; };
    return [
      { t: `Give ${hm(l.id)} back`, hint: "It ends there, with all of them.", req: s2 => canGive(s2, l.id) || null, go: s2 => { giveBack(s2, to, l.id); calm(s2, `You gave ${hm(l.id)} back when they asked together.`, 15); chron(s2, `Gave ${hm(l.id)} back, because ${l.with.length} houses asked at once.`, true); return "You send it back with a letter of your own. It's quite short. By the end of the month there's nobody on the road but the carter."; } },
      { t: `Write to House ${HN(soft)} alone`, hint: `${fmt(bribe)} gold, and they stay at home. The others may think again.`, req: s2 => s2.gold < bribe ? `Needs ${fmt(bribe)} gold.` : null, go: s2 => { s2.gold -= bribe; const w = W(s2, soft); w.op = clamp(w.op + 15, -100, 100); w.truce = Math.max(w.truce || 0, s2.turn + 12); w.last = { k: "league", how: "You paid them to stay at home.", on: s2.turn }; const z = Z(s2); z.lg.with = z.lg.with.filter(h => h !== soft); if (z.lg.with.length < 2 || z.lg.with.reduce((a, h) => a + B.houseStrength(s2, h), 0) < B.yourStrength(s2) * 0.4) { z.lg.st = 0; return `House ${HN(soft)} finds it has a great deal to do at home. After that the others find they have, too. Nobody ever says it was off.`; } return `House ${HN(soft)} finds it has a great deal to do at home. The others are still writing.`; } },
      { t: "Let them come", hint: "They'll march within the year. All of them.", go: () => "You have the letter pinned up in the yard, where the men can read the seals. Somebody draws a pig on it." }]; } });

/* ================= ending it ================= */
// settlements that go with this war and no other. {k, t, hint, why}
B.warSettle = function (s, h) {
  const y = B.warWhy(s, h), w = W(s, h); if (!y || !w.war) return []; const out = [], id = y.id && mine(s, y.id) ? y.id : null, add = (k, t, hint, why) => out.push({ k, t, hint, why: why || "" });
  if (id && !y.yours) { add("give", `Give them ${hm(id)}`, `It's what they came for. Four years' truce.${y.k === "league" ? " All of them go home." : ""}`, canGive(s, id)); if (y.k !== "claim" || HD(id).seat) { const g = Math.round(pay(s, id) * 1.4 / 10) * 10; if (y.k === "back") add("pay", `Pay them for ${hm(id)}`, `${fmt(g)} gold. You keep it, and they stop saying it's theirs.`, s.gold < g ? `Needs ${fmt(g)} gold.` : ""); } }
  if (y.k === "rising") add("free", `Let House ${HN(h)} go`, "They never kneel to you again. Four years' truce, and they've no reason to hate you for it.");
  if (y.k === "name") { const g = Math.round((500 + s.infamy * 15) / 10) * 10; add("answer", "Answer for it", `${fmt(g)} gold to the people it was done to. Infamy −15.`, s.gold < g ? `Needs ${fmt(g)} gold.` : ""); }
  if (y.k === "grain") { const f = Math.round((120 + B.houseStrength(s, h) * 0.02) / 10) * 10; add("feed", "Send them grain", `${fmt(f)} food. It's what they came for.`, s.food < f ? `Needs ${fmt(f)} food.` : ""); }   // v7.12.0
  if (y.k === "dead") add("unseen", "Keep your dead out of sight", "It's what they came for. The law on your dead becomes \"Out of sight\". All of them go home.", w.weary >= 1 ? "" : "Too soon. They've only just got their boots on.");   // v8.0.0
  if (["insult", "lure", "paper", "purse", "summons", "push", "answer", "knife", "feud", "drag", "shelter", "murder", "hand"].includes(y.k) && !y.yours && w.weary >= 2) { const g = Math.round(B.peaceCost(s, h) * 0.6); add("sorry", "Say you're sorry", `${fmt(g)} gold and 10 renown. You have to go there and say it.`, s.gold < g ? `Needs ${fmt(g)} gold.` : s.renown < 10 ? "Nobody would notice." : ""); }
  if (y.yours && y.k === "none" && !B.houseHoldings(s, h).some(x => s.siege && s.siege.target === x)) { const took = B.warBook(s, h).took.filter(x => mine(s, x)); if (!took.length && w.weary >= 1) add("wrong", "Go home, and say it was a mistake", "15 renown. No gold changes hands.", s.renown < 15 ? "Nobody would notice." : ""); }
  return out;
};
B.settleWar = function (s, h, k) {
  const o = B.warSettle(s, h).find(x => x.k === k); if (!o) return "That's not on the table any more."; if (o.why) return o.why; const y = B.warWhy(s, h), w = W(s, h), id = y.id, lg = B.league(s), up = n => { w.op = clamp(w.op + n, -100, 100); };
  if (k === "give") { const all = y.k === "league" && lg ? lg.with.slice() : [h], g = B.grudges(s).find(g => g.hold === id && g.house && B.houseHoldings(s, g.house).length), to = y.k === "league" && g ? g.house : h; giveBack(s, to, id); for (const x of all) if (W(s, x).war) quiet(s, x, 16, `You gave ${hm(id)} back.`); up(25); if (lg) Z(s).lg.st = 0; chron(s, `Gave ${hm(id)} to House ${HN(to)}, and the war was over.`, true); return `${Hm(id)} was what it was about. Now it isn't about anything. ${all.length > 1 ? "They go home, all of them," : "They go home"} by the road they came on.`; }
  if (k === "pay") { s.gold -= Math.round(pay(s, id) * 1.4 / 10) * 10; settleG(s, h, id); quiet(s, h, 12, `You paid them for ${hm(id)}.`); up(12); return `They count it twice. ${Hm(id)} is yours, and there's a paper to say so, with House ${HN(h)}'s name on it.`; }
  if (k === "free") { quiet(s, h, 16, "You let them go."); up(30); chron(s, `Let House ${HN(h)} go free.`, true); return `You send back the oath they swore you. It's only a piece of paper. ${head(s, h)} is said to have read it three times, looking for the rest.`; }
  if (k === "answer") { s.gold -= Math.round((500 + s.infamy * 15) / 10) * 10; s.infamy = Math.max(0, s.infamy - 15); quiet(s, h, 12, "You answered for what was done."); up(20); return "It's read out in the square, all of it, with you standing there. It takes longer than you'd have thought. Infamy −15."; }
  if (k === "unseen") { const L = Object.keys(C.HOUSES).filter(x => W(s, x) && W(s, x).war && W(s, x).why && W(s, x).why.k === "dead"); for (const x of L) { quiet(s, x, 12, "You put your dead out of sight."); W(s, x).op = clamp(W(s, x).op + 15, -100, 100); } B.deadUnseen(s, L); chron(s, "Put the dead out of sight, and the war was over.", true); return `You put it in writing. ${y.who || "Somebody"} reads it out to the others, in a field, in the rain, and then they all go home.`; }
  if (k === "feed") { s.food -= Math.round((120 + B.houseStrength(s, h) * 0.02) / 10) * 10; quiet(s, h, 12, "You sent them grain."); up(25); return "The carts go through both armies with their lamps lit. By the time the last one's across, nobody on their side is standing in a line any more."; }
  if (k === "sorry") { s.gold -= Math.round(B.peaceCost(s, h) * 0.6); s.renown -= 10; quiet(s, h, 12, "You said you were sorry."); up(15); return `You practise it on the way. When you get there ${head(s, h)} says, "Well. You came, anyway," and it turns out that was most of it.`; }
  if (k === "wrong") { s.renown -= 15; quiet(s, h, 12, "You went home, and said it was a mistake."); up(10); return "You go home. You say it was a mistake. Nobody argues."; }
  return "";
};

/* ================= the host in the valley ================= */
// what an army can get without being used. Needs far more men than they have, and a season's nerve. They can say no
C.HOST = { sign: 2, pay: 2.5, back: 2, keep: 3.5, kneel: 5 };
// a war that's going badly for them lowers what it takes: you can say how it ends, sooner the more they've lost
B.hostNeed = (s, h, k) => { const w = W(s, h); return w && w.war ? Math.max(1.2, Math.round((C.HOST[k] - Math.min(1.6, (w.weary || 0) * 0.2)) * 10) / 10) : C.HOST[k]; };
B.warDue = (s, h) => Math.round((300 + B.houseStrength(s, h) * 0.05 + (W(s, h).weary || 0) * 80) / 10) * 10;
B.hostRatio = (s, h) => B.yourStrength(s) / Math.max(1, B.houseStrength(s, h) + friendsOf(s, h));
B.hostTerms = function (s, h) {
  const w = W(s, h); if (!s.realm || s.title < 4 || !w || B.houseStand(s, h) !== "free" || B.crownHouse(s, h)) return []; const r = B.hostRatio(s, h), out = [], z = Z0(s), lost = z.lost.find(l => l.h === h && hold(s, l.id).liege === h), T = B.warTargets(s).filter(id => hold(s, id).liege === h && !HD(id).seat), keep = T.sort((a, b) => HD(a).levy - HD(b).levy)[0];
  const no = z.host && s.turn - (z.host[h] || -99) < 8 ? `You've tried that lately. Ask again in ${8 - (s.turn - z.host[h])} season${8 - (s.turn - z.host[h]) === 1 ? "" : "s"}.` : B.men(s) < 200 ? "You need 200 men of your own at the front of it." : s.siege ? "Your army is at a siege." : s.realm.liege === h ? "You're sworn to them." : B.isAlly(s, h) ? "They're family." : !w.war && w.truce > s.turn ? "You've signed a truce." : B.bound(s, h) ? "You've promised not to." : "";
  const add = (k, id, t, hint) => { const need = B.hostNeed(s, h, k); out.push({ k, id, t, hint, need, why: no || (r < need ? `You'd want ${need} times their men. You have ${r.toFixed(1)}.` : ""), q: clamp(0.3 + 0.13 * (r - need) + w.op / 500 + (w.war ? w.weary / 40 : 0) + Math.min(0.1, s.renown / 8000), 0.12, 0.92) }); };
  if (w.war) add("sign", null, "Go home, and stay there", "The war ends as it stands. Three years' truce."); if (w.war && (w.weary >= 2 || B.warBook(s, h).took.some(x => mine(s, x)))) add("pay", null, "Pay for the war", `${fmt(B.warDue(s, h))} gold, from them to you. The war ends as it stands. Three years' truce.`); if (lost) add("back", lost.id, `Give ${hm(lost.id)} back`, "It was yours.");
  if (keep) add("keep", keep, `Hand over ${hm(keep)}`, w.war ? "And the war's over." : `They haven't done anything. Everyone will see that.`); add("kneel", null, "Kneel", `House ${HN(h)} keeps its keeps, and holds them from you. They'll remember how you asked.`); return out;
};
B.hostAsk = function (s, h, k) {
  const o = B.hostTerms(s, h).find(x => x.k === k); if (!o) return "There's nobody to ask."; if (o.why) return o.why; const z = Z(s), w = W(s, h), H = head(s, h); (z.host = z.host || {})[h] = s.turn;
  const line = `You don't send a letter. You bring ${fmt(B.yourStrength(s))} men over the hill on a clear morning and let them have their breakfast there.`;
  if (!w.war && k !== "back") { w.op = clamp(w.op - 12, -100, 100); if (k === "keep") s.infamy += 2; }
  if (!chance(s, o.q)) { s.renown = Math.max(0, s.renown - 4); return `${line} ${H} comes out on the wall and looks at it for some time. Then ${H} goes back in, and somebody pulls up the bridge. You can go in after them, or you can go home. Renown −4.`; }
  s.renown += 6;
  if (k === "sign") { quiet(s, h, 12, "They saw your host, and signed."); chron(s, `House ${HN(h)} saw the host, and made peace.`, true); return `${line} The gate opens before the porridge is done. ${H} has brought a pen. Renown +6.`; }
  if (k === "pay") { const g = B.warDue(s, h); s.gold += g; quiet(s, h, 12, "They paid you for the war."); w.op = clamp(w.op - 6, -100, 100); chron(s, `House ${HN(h)} paid for the war, and it ended.`, true); return `${line} Three carts come out, and a man with a list. ${H} counts it in front of you, out loud, so that everybody will know who's been honest about it. +${fmt(g)} gold. Renown +6.`; }
  if (k === "kneel") { if (w.war) quiet(s, h, 12, "They knelt."); for (const id of B.houseHoldings(s, h)) { const r = hold(s, id); r.liege = "you"; if (!r.was) r.was = h; if (!r.lord) r.lord = { ...titled(s, h),  traits: ["proud"], gen: 5, op: 0, opL: 0, house: HN(h), banner: C.HOUSES[h].banner, head: h }; r.lord.op = clamp(30 + w.op / 5, 15, 60); r.lord.kneeled = h; r.lord.knAt = s.turn; } B.markHead(s, h); chron(s, `House ${HN(h)} knelt without a blow struck.`, true); news(s, `House ${HN(h)} kneels to ${B.heroName(s)}. There was no battle.`); if (B.checkHighLord) B.checkHighLord(s); return `${line} ${H} walks out alone. It's a long way across a field, with that many people watching. Renown +6.`; }
  const id = o.id, r = hold(s, id); if (!r.was) r.was = h; r.liege = "you"; if (r.lord) { r.lord.op = k === "back" ? 45 : 22; } else r.gar = Math.max(r.gar || 0, 80); if (k === "keep") B.addGrudge(s, { house: h, fam: HN(h), lord: titled(s, h).name, sex: titled(s, h).sex, hold: id, why: "took", g: 45 }); z.lost = z.lost.filter(l => l.id !== id); if (z.own) z.own.push(id);
  if (w.war) quiet(s, h, 12, `They gave you ${hm(id)}.`); chron(s, `House ${HN(h)} gave up ${hm(id)} without a blow struck.`, true); news(s, `House ${HN(h)} hands ${hm(id)} to ${B.heroName(s)}.`); if (B.checkHighLord) B.checkHighLord(s);
  return `${line} The key to ${hm(id)} comes out on a cushion. It's an ordinary cushion, somebody's sat on it. Renown +6.`;
};
// v8.3.0: a legend whose house has just given you its last keep is free that day, not next season (the gate, 27 Dec 2026)
const _ha = B.hostAsk; B.hostAsk = function (s) { const r = _ha.apply(this, arguments); if (s.legends && s.realm && B.lordless) B.lordless(s); return r; };

/* ================= a thing that happened, on its own page ================= */
// a result too long for a toast. Kept in the save, so closing the game halfway loses nothing
B.tell = function (s, title, t) { if (!t) return; if (s.pending) return say(s, t); s.told = { title, t }; X.openEvent(s, "told"); };
ev({ id: "told", valid: s => !!s.told, title: s => s.told ? s.told.title : "", text: s => s.told ? s.told.t : "", choices: () => [{ t: "Go on", go: s2 => { delete s2.told; return ""; } }] });

/* ================= what the lords think of it, and how long a knee stays sore ================= */
// a won keep pleases the ones who like winning; the rest want to know what it was for
B.wonOp = function (s, id, from) { const y = s.realm.houses[from] && (W(s, from).why || W(s, from).last), T = (hold(s, id).lord || {}).traits || [], keen = T.some(t => ["ambitious", "cruel", "greedy"].includes(t)); if (B.whyFair(y)) return 3; const n = grabs(s).length; return keen ? 3 : T.includes("honourable") || T.includes("pious") ? (n > 1 ? -2 : 0) : n > 2 ? 0 : 1; };
B.kneelSore = function (s, L) { if (L.knAt == null) L.knAt = s.turn - 8; const y = (s.turn - L.knAt) / 4, own = !L.knBy || L.knBy === L.name; if (!L.knBy) L.knBy = L.name; const heal = clamp(y / 12, 0, 1) * (s.infamy >= 45 ? 0.3 : 1); return 0.8 * (1 - heal) * (own ? 1 : 0.4); };
const _ofl = B.onFallLevy; B.onFallLevy = function (s, id, how) { const n = s.grd ? s.grd.list.length : 0, h = hold(s, id).liege, y = W(s, h) && W(s, h).why, r = _ofl.apply(this, arguments); if (s.grd) for (const g of s.grd.list) if (g.hold === id && g.at === s.turn && B.whyFair(y)) g.fair = 1; return r; };

/* ================= the great houses, and each other ================= */
const OVER = [id => `the tolls at ${hm(id)}`, id => `whose river it is at ${hm(id)}`, id => `a dowry nobody paid, which was ${hm(id)}`, id => `a boundary stone at ${hm(id)} that moved`, id => `the woods behind ${hm(id)}, and who was found in them`, id => `a will, and ${hm(id)}, which was in it`];
B.houseWars = function (s) {
  const R = s.realm, border = (a, b) => B.houseHoldings(s, b).filter(id => !HD(id).seat && C.PROVINCES[HD(id).prov].adj.some(p => B.provOwner(s, p) === a || C.PROVINCES[p].house === a)); R.lostk = (R.lostk || []).filter(l => s.turn - l.at < 100 && hold(s, l.id).liege === l.to).slice(-16);
  R.aiwars = R.aiwars.filter(w => {
    // v7.0.0: a house with no hall left can't take one. (House Skarde died to the last child in Gullrock, and six seasons later took Sallowford)
    const out = [w[0], w[1]].find(h => !B.houseHoldings(s, h).length); if (out) { const o = out === w[0] ? w[1] : w[0]; news(s, `House ${HN(out)} has nothing left to fight for, or with. House ${HN(o)} goes home.`); return false; }
    w[2]--; const y = w[3]; if (w[2] <= 0) { const got = y && y.id && C.HOUSES[y.by] && hold(s, y.id).liege === y.by; news(s, `House ${HN(w[0])} and House ${HN(w[1])} make peace.${y && y.id ? got ? ` ${Hm(y.id)} stays with House ${HN(y.by)}.` : ` ${Hm(y.id)} is where it was.` : ""}`); return false; }
    if (!chance(s, 0.18)) return true; const [a, b] = chance(s, y && y.back ? y.back === w[0] ? 0.75 : 0.25 : 0.5) ? [w[0], w[1]] : [w[1], w[0]], L = border(a, b); if (!L.length) return true;
    const aim = y && y.id && y.by === a && L.includes(y.id), id = aim ? y.id : pick(s, L), r = hold(s, id); r.liege = a; r.levy = Math.round(r.levy * 0.7); R.lostk.push({ h: b, to: a, id, at: s.turn, d: B.date(s), w: 1 }); news(s, `${Hm(id)} falls to House ${HN(a)}.${aim ? " It's what they came for." : ""}`); if (aim) w[2] = Math.min(w[2], ri(s, 1, 3)); return true; });
  if (B.realmPeace && B.realmPeace(s) || R.aiwars.length >= 2 || !chance(s, 0.024)) return; const hs = Object.keys(C.HOUSES).filter(h => !C.HOUSES[h].crown && B.houseHoldings(s, h).length); if (hs.length < 2) return; const P = [];
  for (const a of hs) for (const b of hs) { if (a === b || !C.PROVINCES[C.HOUSES[a].prov].adj.includes(C.HOUSES[b].prov) || R.aiwars.some(w => w.includes(a) || w.includes(b)) || (B.alliesOf(s, a) || []).includes(b)) continue; const x = B.houseStrength(s, a) / Math.max(1, B.houseStrength(s, b)), L = border(a, b), l = R.lostk.find(l => l.h === a && l.to === b); if (!L.length || x < 0.55) continue; P.push({ a, b, id: l ? l.id : pick(s, L), l, n: (l ? 4 : 1) * clamp(x, 0.6, 1.8) }); }
  if (!P.length) return; let t = P.reduce((a, p) => a + p.n, 0) * X.rf(s, 0, 1), p = P[P.length - 1]; for (const q of P) { t -= q.n; if (t <= 0) { p = q; break; } }
  const y = { k: p.l ? "lost" : "over", id: p.id, by: p.a, t: p.l ? `${hm(p.id)}, which it lost in ${p.l.d.replace(/^./, c => c.toLowerCase())}` : pick(s, OVER)(p.id) };
  R.aiwars.push([p.a, p.b, ri(s, 4, 10), y]); news(s, `War: House ${HN(p.a)} against House ${HN(p.b)}, over ${y.t}.`); if (R.liege === p.a || R.liege === p.b) s.queue.push("liege_call:" + R.liege + ":" + (R.liege === p.a ? p.b : p.a));
};
/* ================= a lord turns round in the line ================= */
// v6.0.0: it used to be one line in the report. Now somebody tells you, while it can still be answered. evArg: the lord's keep, and a second one
const he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him", his = p => p.sex === "f" ? "her" : "his";
const TL = (s, id) => id && s.realm && hold(s, id) && hold(s, id).lord, inRev = (s, id) => mine(s, id) && (hold(s, id).trouble || {}).kind === "rebel";
B.turnBack = (s, id) => clamp(0.2 + s.hero.stats.presence * 0.025 + (s.infamy < 30 ? 0.1 : -0.1) - (TL(s, id).kneeled ? 0.1 : 0), 0.1, 0.85);
ev({ id: "lord_turned", valid: s => !!TL(s, arg(s)), title: "The end of the line",
  text: s => { const id = arg(s), L = TL(s, id), two = TL(s, arg(s, 1)); return `${two ? `The ${L.house} men and the ${two.house} men` : `The ${L.house} men`} had been put next to yours, because you'd thought they could be. In the second hour they turned round.\n\n${inRev(s, id) ? `${L.name} is home by now, at ${hm(id)}, with the gate shut.` : `${L.name} is at somebody else's table by now, and ${hm(id)} with ${him(L)}.`} Your captain has the banner that ${he(L)} left in the mud. ${cap(he(L))}'d been asked to carry it at the front, and ${he(L)}'d said that it was an honour.`; },
  choices: s => { const id = arg(s), rev = inRev(s, id), home = (s2, op) => { const r = hold(s2, id); delete r.trouble; r.lord.op = op; r.lord.grudge = 0; chron(s2, `${r.lord.name} turned on you in battle, and was let come home.`, true); };
    return [
      { t: "Write tonight, before there's time to be proud", show: () => rev, hint: `About ${Math.round(B.turnBack(s, id) * 100)} in 100 that it ends here. If it doesn't, you've lost a stamp.`, go: s2 => { const L = TL(s2, id); if (chance(s2, B.turnBack(s2, id))) { home(s2, 32); return `You don't say you forgive ${him(L)}. You say that you've got ${his(L)} banner, and it wants washing, and when would ${he(L)} like it.\n\n${cap(he(L))} comes for it ${his(L)}self. Nobody says anything in the yard. ${cap(he(L))} takes it from you with both hands, and can't seem to find where to look, and then says that ${he(L)} heard somebody shout.`; } return `It comes back with the seal unbroken. On the outside, in ${his(L)} own hand, it says NOT KNOWN HERE.`; } },
      { t: "Say it was the smoke", show: () => rev, hint: "Renown −8. Half of them would sooner believe it, and go home.", req: s2 => s2.renown < 8 ? "You haven't the name to spare." : null, go: s2 => { const r = hold(s2, id), L = r.lord; s2.renown -= 8; r.trouble.men = Math.round(r.trouble.men / 2); L.op = Math.max(L.op, 12); return `You let it be known that nobody could see a thing. It's a clear, bright day, and has been all week. By the end of the month half the men at ${hm(id)} have remembered the smoke, and gone home to get the hay in. ${L.name} is left on the wall with the ones who can't pretend.`; } },
      { t: `Tell ${him(TL(s, id))} what ${he(TL(s, id))} was afraid of`, show: s2 => rev && s2.origin && B.mindRank && B.mindRank(s2) >= 0, hint: "The Mind, 4 mana. You were near enough to feel it. It ends here, but they'll know that you knew.", req: s2 => s2.hero.mana < 4 ? "Not enough mana." : null, go: s2 => { const L = TL(s2, id); s2.hero.mana -= 4; home(s2, 38); if (B.leaveTrace) B.leaveTrace(s2, { k: "asked", w: 1, place: `at ${hm(id)}` }); return `It wasn't you. It was the sound of it, and being sixty yards from ${his(L)} brother the last time ${he(L)} heard one like it. You write that down, and nothing else, and send it.\n\nThe gate at ${hm(id)} is open by the evening. ${L.name} hasn't got a brother that anybody's heard of. You find that out afterwards. ${cap(he(L))}'d never told a soul.`; } },
      { t: "Let everybody hear about it", hint: rev ? "Renown +4. Loyal lords think better of themselves. You'll have cause to unseat them." : "Renown +4. Loyal lords think better of themselves.", go: s2 => { const L = TL(s2, id); s2.renown += 4; if (rev) L.refused = s2.turn; let n = 0; for (const x of B.sworn(s2)) if (x !== id && hold(s2, x).lord.op >= 50) { hold(s2, x).lord.op = clamp(hold(s2, x).lord.op + 3, 0, 100); n++; } return `The banner goes up in the hall as it is, mud and all, with ${his(L)} name under it. People stop to read it on the way in to dinner.${n ? ` ${n === 1 ? "One lord asks" : `${n} lords ask`} to be moved to that end of the line next time.` : ""}`; } }]; } });
B.aiWhy = w => w[3] && w[3].t ? `over ${w[3].t}` : "";
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
