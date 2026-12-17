/* Bloodline v2.3.0 (Bloodline 2.0, phase 4: the story gets faces). The witchfinder order.
   Renzio's pick (17 Dec): "an order that passes it on". Suspicion stays the meter, but now it has a face:
   a named witchfinder of the Order of the Grey Candle comes for your house once the whispers start, and works
   toward you in steps: questions, a close call, then a confrontation in your own hall. However it ends (killed,
   recalled in disgrace, or paid off with someone else's life), the apprentice who took his notes takes his place and
   remembers your house: each one after the first comes sooner. The feud passes to your heirs.
   The trial at 100 suspicion (events.js) is unchanged: it's still where your hero can die, after all these warnings. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { chance, clamp, pick, fmt, chron, say, cap } = X;
root.BLWF = 1;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };

C.WF_ORDER = "the Order of the Grey Candle";
C.WF_NAMES = {
  m: ["Brother Aldous Venn", "Brother Corwin Lisle", "Brother Edric Thale", "Brother Osric Penn", "Brother Hale Marrow", "Brother Tobin Grey", "Brother Garret Rook", "Brother Wystan Cole"],
  f: ["Sister Maud Harrow", "Sister Ilse Varne", "Sister Agnes Wold", "Sister Petra Lusk", "Sister Joan Ferrow", "Sister Bryony Stace", "Sister Wenna Holt", "Sister Clemence Dray"]
};
const GS = [1, 2, 5, 14, 25, 70, 180];
const g = (s, n) => Math.max(1, Math.round(n * GS[Math.max(0, Math.min(6, s.title))]));
const st = (s, k) => s.hero.stats[k];
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him";

const ord = n => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
function person(s, not) {
  const sex = chance(s, 0.5) ? "f" : "m", used = new Set([].concat((s.wf && s.wf.hist || []).map(h => h.name), not || []));
  const L = C.WF_NAMES[sex].filter(n => !used.has(n));
  return { name: L.length ? pick(s, L) : pick(s, C.WF_NAMES[sex]), sex };
}
// the steps of the hunt: at these suspicions he questions, finds something, then comes to your hall; each successor
// remembers your house and starts 10 lower (at most 20)
const STEPS = [40, 60, 80];
BL.wfSteps = s => { const m = Math.min(2, (s.wf && s.wf.mem) || 0); return STEPS.map(x => x - 10 * m); };
BL.wfArrive = s => 20 - 5 * Math.min(2, (s.wf && s.wf.mem) || 0);
BL.wf = s => s.wf && s.wf.on ? s.wf : null;

function begin(s, mem) {
  const W = s.wf || (s.wf = { n: 0, hist: [], mem: 0 });
  const p = W.next || person(s);
  Object.assign(W, { on: 1, n: (W.n || 0) + 1, name: p.name, sex: p.sex, step: 0, since: s.turn, mem: mem == null ? W.mem || 0 : mem });
  W.next = person(s, p.name);   // the apprentice, named from the start: they're in the room, taking notes
  chron(s, W.n === 1 ? `${W.name} of ${C.WF_ORDER} came to hunt for the necromancer.` : `${W.name}, once an apprentice, took up the hunt for your house (the ${ord(W.n)} of ${C.WF_ORDER}).`, true);
}
function end(s, how) {
  const W = s.wf; if (!W || !W.on) return;
  W.hist.push({ name: W.name, sex: W.sex, end: how, year: s.year });
  if (W.hist.length > 12) W.hist.shift();
  W.on = 0; W.waitTo = s.turn + 4;   // a year before the apprentice takes the road
  if (how !== "paid") W.mem = (W.mem || 0) + 1;
}

/* ---------- the season: he arrives, he takes steps ---------- */
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rs) _rs.apply(this, arguments);
  if (!s.origin || (s.crown && s.crown.revealed) || s.dead) return;
  const W = s.wf;
  if (!W || !W.on) {
    if (W && W.waitTo > s.turn) return;
    if (s.suspicion >= BL.wfArrive(s) && !s.queue.some(q => /^wf_/.test(q))) { begin(s); s.queue.push(W && W.hist.length ? "wf_heir" : "wf_arrive"); }
    return;
  }
  const S = BL.wfSteps(s);
  if (W.step < 3 && s.suspicion >= S[W.step] && !s.queue.some(q => /^wf_/.test(q))) { s.queue.push(["wf_ask", "wf_find", "wf_face"][W.step]); W.step++; }
  // a witchfinder with nothing to find for three years is recalled; the apprentice waits
  else if (W.step === 0 && s.suspicion < 10 && s.turn - W.since >= 12) { say(s, `${W.name} has been called back to the Order's house at Greyhallow. Nothing to find here, the report says.`); end(s, "recalled_quiet"); s.wf.mem = Math.max(0, s.wf.mem - 1); }
};

/* ---------- the events ---------- */
const W = s => s.wf;
const nm = s => W(s).name, nx = s => W(s).next;
ev({ id: "wf_arrive", valid: s => !!BL.wf(s), title: "A witchfinder",
  text: s => `A grey-robed ${W(s).sex === "f" ? "woman" : "man"} has taken a room at the inn: ${nm(s)}, of ${C.WF_ORDER}. ${cap(he(W(s)))} isn't here for a witch. ${cap(he(W(s)))} asks where certain people were on certain nights, and writes the answers down. A young ${nx(s).sex === "f" ? "woman" : "man"} sits beside ${him(W(s))} with the ink: ${nx(s).name}, an apprentice.`,
  choices: [
    { t: "Welcome them", hint: "Presence. A friendly face is hard to suspect.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) return `${nm(s)} drinks your wine and writes nothing down. For now. ${h.gain(s, { suspicion: -4 })}.`; return `${nm(s)} thanks you, and writes something down anyway.`; } },
    { t: "Keep away", go: s => `You keep to your own business. ${cap(nm(s))} will find you soon enough.` }],
})
ev({ id: "wf_heir", valid: s => !!BL.wf(s), title: "The apprentice",
  text: s => { const last = W(s).hist[W(s).hist.length - 1]; return `${W(s).name} has come, in the grey now. You remember the face: the apprentice who sat beside ${last ? last.name : "the last one"} with the ink. ${cap(he(W(s)))} hasn't forgotten your house, and the Order has given ${him(W(s))} ${last && last.end === "killed" ? "a grave to avenge" : "a name to clear"}. This one will come sooner.`; },
  choices: [{ t: "Let them come", go: s => `${cap(nm(s))} takes the same room at the same inn. A new apprentice holds the ink: ${nx(s).name}.` }],
})
ev({ id: "wf_ask", valid: s => !!BL.wf(s), title: s => `${nm(s)} asks questions`,
  text: s => `${nm(s)} has been talking to your servants, one at a time, in the chapel. ${nx(s).name} writes it all down. Your steward says ${he(W(s))} asked about the nights you rode out alone.`,
  choices: [
    { t: "Answer the questions yourself", hint: "Presence.", go(s, h) { if (h.chance(s, 0.3 + st(s, "presence") * 0.03)) return `You give ${him(W(s))} an hour and a dull, honest-sounding life. ${h.gain(s, { suspicion: -6 })}.`; return `You say too much. ${cap(he(W(s)))} smiles. ${h.gain(s, { suspicion: 4 })}.`; } },
    { t: "A gift to the Order's chapel", hint: s => `${fmt(g(s, 12))} gold.`, req: s => s.gold < g(s, 12) ? "Not enough gold." : null, go(s, h) { s.gold -= g(s, 12); return `The Order thanks you for your piety. ${nm(s)} notes the size of the gift. ${h.gain(s, { suspicion: -4 })}.`; } },
    { t: "Say nothing", go: (s, h) => `Your servants say what they say. ${h.gain(s, { suspicion: 2 })}.` }] });
ev({ id: "wf_find", valid: s => !!BL.wf(s), title: "A close call",
  text: s => `${nm(s)} has found a grave that was opened from the inside. ${cap(he(W(s)))} sits beside it all day with ${nx(s).name}, and asks the sexton who paid for the funeral. It was you.`,
  choices: [
    { t: "Lay a false trail", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.3 + st(s, "cunning") * 0.03)) return `A hedge-witch two valleys over is found with grave-dirt in her cottage. ${nm(s)} rides off after her. ${h.gain(s, { suspicion: -10 })}.`; return `${cap(nm(s))} doesn't take the bait, and now ${he(W(s))} knows someone laid it. ${h.gain(s, { suspicion: 6 })}.`; } },
    { t: "Fill the grave with a body", hint: "One of your dead goes back in the ground.", req: s => BL.hollowCount && BL.hollowCount(s) > 0 ? null : "You have no dead to spare.", go(s, h) { const H = s.hollow; if (H.skeleton > 0) H.skeleton--; else if (H.ghoul > 0) H.ghoul--; return `By morning the grave holds a body again, a little fresher than it should. ${nm(s)} frowns at it for a long time. ${h.gain(s, { suspicion: -6 })}.`; } },
    { t: "Do nothing", go: (s, h) => `${cap(nm(s))} adds a page to the file. ${h.gain(s, { suspicion: 4 })}.` }] });
ev({ id: "wf_face", valid: s => !!BL.wf(s), title: s => `${nm(s)} at your door`,
  text: s => `${nm(s)} comes to your hall with two clerks and a writ from ${C.WF_ORDER}. ${cap(he(W(s)))} has enough for a hearing, ${he(W(s))} says, not yet for a pyre. ${nx(s).name} holds the file: it's thick. This is the warning. Next time it's chains.`,
  choices: [
    { t: "Kill them quietly", hint: "The road home is long and dark. Infamy, and the apprentice will remember.", go(s, h) { const n = nm(s); if (h.chance(s, 0.55 + (BL.hollowCount && BL.hollowCount(s) > 20 ? 0.15 : 0) + st(s, "cunning") * 0.01)) { end(s, "killed"); chron(s, `${n} of ${C.WF_ORDER} never reached the Order's house. The road was dark.`, true); return `${n} never reaches Greyhallow. ${cap(he(W(s)))} only went missing, the Order says; but ${nxOld(s).name} has stopped writing and started praying. ${h.gain(s, { suspicion: -25, infamy: 6 })}.`; } return `${n} survives the road, barely, and now ${he(W(s))} knows. ${h.gain(s, { suspicion: 15, infamy: 3 })}.`; } },
    { t: "Discredit them", hint: s => `Presence and ${fmt(g(s, 25))} gold for witnesses and a bishop's ear.`, req: s => s.gold < g(s, 25) ? "Not enough gold." : null, go(s, h) { s.gold -= g(s, 25); const n = nm(s); if (h.chance(s, 0.35 + st(s, "presence") * 0.025 + (s.crown ? BL.churchOp(s) / 400 : 0))) { end(s, "recalled"); chron(s, `${n} was recalled to Greyhallow in disgrace.`, true); return `Witnesses swear ${n} took bribes; a bishop agrees. ${cap(he(W(s)))} is recalled in disgrace, and ${nxOld(s).name} looks back at you from the cart. ${h.gain(s, { suspicion: -20 })}.`; } return `The bishop takes your gold and does nothing. ${h.gain(s, { suspicion: 8 })}.`; } },
    { t: "Give them someone else", hint: "An innocent burns in your place. The Order is satisfied and doesn't come back angry. Infamy, and the people talk.", go(s, h) { const n = nm(s); end(s, "paid"); chron(s, `An innocent was burned in your place, and ${n} went home satisfied.`, true); if (s.pop) s.pop.fav = clamp(s.pop.fav - 6, 0, 100); return `A miller's widow with a herb garden. ${n} lights the pyre ${him(W(s))}self and rides home pleased. You watch from the back of the crowd. ${h.gain(s, { suspicion: -30, infamy: 10 })}.`; } },
    { t: "Let the hearing come", hint: "Say nothing and wait. The file is thick.", go: (s, h) => `The hearing is set. ${h.gain(s, { suspicion: 12 })}.` }] });
// the apprentice as they were when the old one fell (end() has already moved them up)
const nxOld = s => { const W2 = s.wf; return W2.on ? W2.next : W2.next || { name: "the apprentice", sex: "m" }; };
BL.wfOrd = ord;

if (typeof module !== "undefined" && module.exports) { module.exports = BL; if (!root.BLEN) require("./envoy.js"); }   // v2.3.1
})(typeof window !== "undefined" ? window : globalThis);
