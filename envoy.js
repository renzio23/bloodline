/* Bloodline v2.3.1 (Bloodline 2.0, phase 4): the Envoy's arc, across generations.
   Renzio's pick (17 Dec) for the twist: "a king beneath the Gloam". The shadow realm's ruler wants a door into Thalmere,
   and your dead are his doorway. It ties the tides, starfall ore and the sovereigns into one threat.
   It has to sit with what the game already says (v1.8.11, Renzio: "the voice is truly on your side"): the master
   did watch the Gloam, and does want it broken. What the Envoy never said is why. The Gloam is the hungry grey between
   his realm and yours; it guards the only way through. Break it, and the way is open, and every dead you've raised in
   Thalmere is a thread of his realm's own stuff: a stair. Starfall iron is his realm's ore; the sovereigns were his lords.
   Four beats, each when the state is ready (not on a timer), then a choice that the last phase (the threat ladder) uses:
   open the door for him, or keep it shut. The Envoy himself has a side to choose too.
   State: s.arc = { b: beats seen, door: 0..100, side: null|"open"|"shut", envoy: null|"yours"|"his", at } */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { clamp, chron, say, cap } = X;
root.BLEN = 1;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };

C.KING_BENEATH = "the King Beneath";
const A = s => s.arc || (s.arc = { b: 0, door: 0, side: null, envoy: null, at: 0 });
const gen = s => (s.dyn && s.dyn.rulers ? s.dyn.rulers.length : 1);
const art = s => BL.artRank ? BL.artRank(s) : -1;
const dead = s => BL.hollowCount ? BL.hollowCount(s) : 0;
const sovs = s => BL.sovOwned ? BL.sovOwned(s).length : 0;
BL.arc = s => s.arc || null;
BL.doorOf = s => Math.round((s.arc && s.arc.door) || 0);

/* v7.0.0: when he goes back to his master, he goes. He used to say so and then keep his chair on the council, teach in it, and be at the door at every funeral.
   The shadows stay: they're the Hollow's, and it's yours. An old save where he'd already gone is put right as it opens (guide.js's load, below) */
BL.envoyGone = s => !!(s.arc && s.arc.envoy === "his");
const off = s => { const c = s.companion; if (!BL.envoyGone(s) || !c || !c.alive || c.name !== "the Pale Envoy") return; c.alive = false; c.went = s.turn; const K = s.court; if (K) for (const k in K.seats) if (K.seats[k] && K.seats[k].companion) { K.seats[k] = null; X.say(s, `The Pale Envoy went back to his master, and his chair's empty. You need a new ${BL.seatName(s, k).toLowerCase()}.`); } };
const _ld = BL.load; if (_ld) BL.load = function () { const s = _ld.apply(this, arguments); if (s && s.arc && !s.dead) off(s); return s; };

// when each beat is ready: never two in one year
const READY = [
  s => s.seen && s.seen.gloam_vision && art(s) >= 1 && s.title >= 2,
  s => dead(s) >= 150 || (s.sov && s.sov.deep),
  s => (s.dark && s.dark.tide >= 1) || gen(s) >= 2 || (s.title >= 5 && dead(s) >= 300),
  s => s.arc.side != null && (gen(s) > (s.arc.gen3 || 1) || s.turn - s.arc.at >= 16)
];
const IDS = ["env_patience", "env_stair", "env_king", "env_choice"];

const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rs) _rs.apply(this, arguments);
  if (!s.origin || s.dead) return;
  const R = A(s);
  // after the twist, the door opens a little each season with every dead in Thalmere and every sovereign raised;
  // keeping it shut holds it, slowly; opening it for him speeds it
  if (R.b >= 3) { const push = dead(s) / 4000 + sovs(s) * 0.15; R.door = clamp(R.door + (R.side === "open" ? push * 2 : R.side === "shut" ? push * 0.5 - 0.1 : push), 0, 100); }
  if (BL.minor && BL.minor(s)) return;   // v5.7.0: he has waited a thousand years; he can wait for a child to grow
  if (R.b >= 4 || s.queue.some(q => /^env_/.test(q)) || (R.at && s.turn - R.at < 4)) return;
  let ok = false; try { ok = READY[R.b](s); } catch (e) { ok = false; }
  if (ok) s.queue.push(IDS[R.b]);
};
const beat = s => { const R = A(s); R.b++; R.at = s.turn; };

ev({ id: "env_patience", valid: s => !!s.origin && A(s).b === 0, title: "My master is patient",
  text: s => `The Pale Envoy watches you count the dead in the Hollow, the way a steward watches a granary fill. "My master keeps a hall," he says, when you ask who he means. "Beneath the grey. Older than your Church's oldest stone. He has been patient a very long time." He doesn't say for what.`,
  choices: [
    { t: "Ask what the hall is", go(s, h) { beat(s); h.bond(s, 4); return `"A hall like any other," he says. "Lords in it. Iron in it. And a door, long shut." He smiles. "You ask the right questions. Most never do."`; } },
    { t: "Don't ask", go(s, h) { beat(s); return "He seems almost relieved. The fire cracks; when you look up, his chair is empty."; } }] });
ev({ id: "env_stair", valid: s => !!s.origin && A(s).b === 1, title: "A hall has doors",
  text: s => `In the deepest part of the Hollow your dead stand in rows, and for a moment you see it the way the Envoy must: not rows. Steps. "Every one you raise is a step," he says behind you. "The starfall iron your lords kill each other for was dug from his hall. ${sovs(s) ? "The great dead who kneel to you were his lords, once." : "The great dead sleeping in the deep were his lords, once."} You're building something. You always were."`,
  choices: [
    { t: "Building what?", go(s, h) { beat(s); return `"A stair," he says, "and a stair goes somewhere." He won't say more tonight.`; } },
    { t: "Then I'll build it", hint: "+20 necromancy xp.", go(s, h) { beat(s); X.addNecro(s, 20); return "He bows lower than he ever has. Something in the Hollow shifts, as if a great weight leaned forward to listen."; } }] });
ev({ id: "env_king", valid: s => !!s.origin && A(s).b === 2, title: C.KING_BENEATH,
  text: s => `The Envoy comes in his true face for the first time: grey as ash, eyes like the bottom of a well. "You've earned the truth. My master is ${C.KING_BENEATH}, lord of the realm under the grey. The Gloam is the hunger between his realm and yours: it eats both, and it guards the only way through. He wants it broken. He always did. I never lied to you." A pause. "Once it's broken, the way is open. Your dead are made of his realm's stuff. Every one in Thalmere is a thread, and enough threads make a door. He wants to come through it."`,
  choices: [
    { t: "Swear to open the door", hint: "Power now: +60 necromancy xp, full mana. He'll come, and he'll remember who let him in.", go(s, h) { beat(s); const R = A(s); R.side = "open"; R.gen3 = gen(s); X.addNecro(s, 60); s.hero.mana = BL.maxMana(s); chron(s, `${BL.heroName(s)} swore to open the door for ${C.KING_BENEATH}.`, true); return `"He'll be glad," says the Envoy, and for a moment he doesn't look glad at all.`; } },
    { t: "Keep the door shut", hint: "The Envoy grieves; his master is your enemy from now on. Slows the door.", go(s, h) { beat(s); const R = A(s); R.side = "shut"; R.gen3 = gen(s); h.bond(s, -20); chron(s, `${BL.heroName(s)} refused ${C.KING_BENEATH}: the door stays shut.`, true); return `"Then he'll come anyway," the Envoy says quietly, "and you'll have to be strong enough to stop him. I'll tell him myself."`; } },
    { t: "Say nothing yet", hint: "He waits. The door opens at its own pace.", go(s, h) { beat(s); const R = A(s); R.side = "wait"; R.gen3 = gen(s); chron(s, `The Pale Envoy told ${BL.heroName(s)} who his master is: ${C.KING_BENEATH}.`, true); return "\"Take your time,\" he says. \"He has more of it than you.\""; } }] });
ev({ id: "env_choice", valid: s => !!s.origin && A(s).b === 3, title: "The Envoy's choice",
  text: s => `The Pale Envoy has served your house for ${s.dyn && s.dyn.gen > 1 ? `${s.dyn.gen} generations` : "longer than he meant to"}. Tonight he sits by your fire without being asked. "I was sent to make you strong enough to break the Gloam and open the door. ${s.seen && s.seen.gloam_broken ? "I did the first." : "I haven't finished the first."} ${A(s).side === "open" ? "You promised him the second." : A(s).side === "shut" ? "You've refused him the second." : "You've never answered him on the second."}" He turns his hands over, grey and old. "I've been in Thalmere too long. I've watched your children learn to walk. When he comes, I can stand at his side, or at yours. Not both."`,
  choices: [
    { t: "Stand with us", hint: "Presence and your bond with him. If he says no, he goes.", go(s, h) { beat(s); const R = A(s), b = s.companion && s.companion.alive ? s.companion.bond : 30; if (h.chance(s, clamp(0.25 + b / 150 + s.hero.stats.presence * 0.015, 0.1, 0.9))) { R.envoy = "yours"; chron(s, "The Pale Envoy chose your house over his master.", true); return `He's quiet for a long time. "Yours, then," he says. "He'll know by morning. Be ready."`; } R.envoy = "his"; off(s); chron(s, "The Pale Envoy went back to his master.", true); return "\"I'm sorry,\" he says, and means it, and goes."; } },
    { t: "Go back to him", hint: "You let him go. He'll owe you.", go(s, h) { beat(s); A(s).envoy = "his"; A(s).owed = 1; off(s); chron(s, "The Pale Envoy went back to his master, owing your house a debt.", true); return "\"I won't forget this,\" he says. \"When it matters, I'll remember.\""; } }] });

if (typeof module !== "undefined" && module.exports) module.exports = BL;   // v2.3.2
})(typeof window !== "undefined" ? window : globalThis);
