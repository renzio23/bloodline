/* v6.0.0: who saw. Whispers come from people, so somebody has to have seen something. Until now every raising after a battle was
   witnessed, by nobody in particular. Now it depends on how many of the living were camped near, how many dead got up and how careful
   you are. If you're seen, it has a name. If you aren't, what you left behind can still be found: open graves, a wet ford, a man with
   a hole in his memory. Found later, it comes to your door, and you can do something about it.
   State: s.trace = [{ i, k, n, w, at, place }] (w 1 to 3: how much there is to find). Optional. Nothing is ever guessed from it on screen. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, fmt, chance, ri, pick, cap, gain } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const open = s => !!(s.crown && s.crown.revealed);
const LAST = 8;   // seasons before the grass has it

// the chance that somebody living sees grave work, and what it costs if they do. men: how many of the living are camped near
B.graveOdds = function (s, o) {
  const men = Math.max(0, o.men || 0), n = o.n || 0; if (!men || open(s)) return { pct: 0, sus: 0 };
  let x = 0.15 + 0.35 * men / (men + 2500) + 0.3 * n / (n + 600) - s.hero.stats.cunning * 0.006; if (B.sovHas && B.sovHas(s, "sexton")) x *= 0.5;
  return { pct: Math.round(clamp(x, 0.04, 0.6) * 100), sus: Math.round(clamp((o.base || 8) + n / 20, 6, 26)) };
};
const SAW = [c => `A sentry of ${c} saw a lantern where there shouldn't have been one, and went to look. He's told his tent.`, c => `One of ${c} went back for his brother's boots. He's not talking to anybody, and everybody's noticed.`, c => `A cook with ${c} counted the dead at dusk and again at dawn. She's asked three people about it.`];
// do it, and say who saw or that nobody did
B.graveWork = function (s, o) {
  const G = B.graveOdds(s, o); if (!G.pct) return "";
  if (chance(s, G.pct / 100)) { const c = s.companies.filter(c => c.men > 0).sort((a, b) => b.men - a.men)[0]; return `${pick(s, SAW)(c ? c.name : "the camp")} ${gain(s, { suspicion: G.sus })}.`; }
  if ((o.n || 0) >= 15) B.leaveTrace(s, { k: "graves", n: o.n, w: o.n >= 200 ? 2 : 1, place: o.place }); return "Nobody saw.";
};
B.leaveTrace = function (s, o) { if (open(s)) return; const L = s.trace || (s.trace = []); L.push(Object.assign({ i: (L.length ? Math.max(...L.map(t => t.i)) : 0) + 1, at: s.turn, w: 1 }, o)); while (L.length > 12) L.shift(); };

/* ================= found later ================= */
const T0 = s => (s.trace || []).find(t => t.i === +(s.evArg || [])[0]) || null, at = t => t.place ? ` ${t.place}` : "";
const FOUND = {
  graves: t => `A ploughman${at(t)} has turned up ${t.n >= 100 ? "a whole field of graves" : `${fmt(t.n)} graves`} with nobody in ${t.n === 1 ? "it" : "them"}. He's a careful man. He dug a few more, to be sure.`,
  ford: () => "A ferryman's boy says the men who stood in the river that winter never got out to get warm. He says he waited all night for one of them to cough.",
  village: t => `Somebody${at(t)} has had too much to drink at a wedding, and told the other side of the church what came over the ridge that morning, and who it stopped for.`,
  beast: () => "A tanner bought the hide. He's found the marks on it, and none of them were made by anything with a grip.",
  mind: () => "There's a man in the market who can't remember one evening of his life. He's started asking people whether they can.",
  road: t => `Something with too many fingers has come down with the river${at(t)}, and it wasn't drowned. The miller fished it out of the wheel. He's put it in a jar.`,
  asked: () => "A shepherd was up late with a ewe. She heard two people talking at the old battlefield, and only one of them was standing up."
};
C.TRACES = FOUND;
const drop = (s, t) => { s.trace = (s.trace || []).filter(x => x !== t); };
const done = f => (s, h) => { const t = T0(s), r = f(s, h, t); drop(s, t); return r; };
ev({ id: "trace_found", valid: s => !!T0(s) && !open(s), title: "Somebody found something",
  text: s => { const t = T0(s), n = s.turn - t.at; return `${(FOUND[t.k] || FOUND.graves)(t)}\n\n${n < 2 ? "It was last season." : n < 5 ? "It was most of a year ago." : "It was so long ago you'd nearly stopped thinking about it."} Nobody's said your name. They've said where you were.`; },
  choices: s => { const t = T0(s), pay = Math.round((30 + 25 * s.title * s.title) * t.w); return [
    { t: "Buy the man a cow", hint: `${fmt(pay)} gold. People with a new cow talk about the cow.`, req: s2 => s2.gold < pay ? `Needs ${fmt(pay)} gold.` : null, go: done(s2 => { s2.gold -= pay; return "It's a very good cow."; }) },
    { t: "Give them a better story", hint: "Cunning. If it doesn't hold, they'll wonder why you bothered.", go: done((s2, h, t2) => h.chance(s2, clamp(0.35 + s2.hero.stats.cunning * 0.03, 0.4, 0.9)) ? "Grave robbers, you say. From the next valley. Everybody nods. They've always said so about the next valley." : `You explain it twice, which is once too often. ${h.gain(s2, { suspicion: 6 + 3 * t2.w })}.`) },
    { t: "Take the evening out of his head", hint: "The Mind, 8 mana. It's gone, and so is a little of what was next to it.", show: s2 => !!(s2.origin && B.mindRank && B.mindRank(s2) >= 0), req: s2 => s2.hero.mana < 8 ? "Needs 8 mana." : null, go: done((s2, h, t2) => { s2.hero.mana -= 8; if (t2.k !== "mind" && h.chance(s2, 0.25)) B.leaveTrace(s2, { k: "mind", w: 1 }); return "He looks at you, and at his hat, and says he only came in to ask the way. He's lived here all his life."; }) },
    { t: s2 => `Let them think it was ${s2.night.name}`, hint: "No suspicion on you. They'll look for him harder.", show: s2 => !!(s2.night && s2.night.unlocked && s2.night.name), go: done(s2 => { s2.night.trail = clamp(s2.night.trail + 12, 0, 100); s2.night.legend = clamp(s2.night.legend + 3, 0, 100); if (B.maskSeen) B.maskSeen(s2, "dead", 6); return "By the end of the week there's a song. It isn't good, but it isn't about you."; }) },
    { t: "Let them talk", hint: `Suspicion, about +${6 + 2 * t.w}.`, go: done((s2, h, t2) => `They do. ${h.gain(s2, { suspicion: 6 + 2 * t2.w })}.`) }]; } });
B.traceSeason = function (s) {
  if (!s.trace || !s.trace.length) return; s.trace = s.trace.filter(t => s.turn - t.at <= LAST); if (open(s)) { s.trace = []; return; }
  if (s.queue.some(q => /^trace_found/.test(q))) return;
  for (const t of s.trace) if (t.at < s.turn && chance(s, 0.022 * t.w * (1 + s.suspicion / 60))) { s.queue.push("trace_found:" + t.i); break; }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead && s.origin) B.traceSeason(s); return r; };

// alone with somebody who isn't going to tell: grave work in a fight nobody watches costs nothing, unless he walks away from it
const _ef = X.DONE.eventFight; X.DONE.eventFight = function (s, r, d) { const t = _ef.apply(this, arguments); if (d && d.unseen && d.shown && r !== "won" && !s.dead) say(s, `He saw what your hands did, and he's still alive to say so. ${gain(s, { suspicion: 9 })}.`); return t; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
