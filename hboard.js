/* v3.5.0 (Renzio, 21 Dec 2026: "I like the Hollow board"): a board of work in the Hollow, for a necromancer.
   Proposed 17 Dec: missions against bigger and bigger things, up to the sovereigns; they pay in bodies, Hollow iron and
   sovereign chances, never gold.
   - The ladder: six rungs. Each year the board holds the next rung you haven't beaten, and up to two you have (to go back
     for bodies). Beat the top one and the next opens.
   - Each contract: 20 mana and one of your actions; a fight in the Hollow (your dead may come, as in any Hollow fight;
     no witnesses; not a warned fight, so it can wound you but not kill you).
   - Pay: bodies (skeletons, as many as your dominion has room for), a ghoul or two, a death knight bound (rung 5), a
     shard of raw star iron (rungs 4-5: at most two shards a generation, on top of what you find walking; only once your
     dead have shown you the way to the iron), and the sovereign's trail (rung 6): it leads to Old Ferrus or the
     Gravemother, if you're B rank and haven't met them, and then their own fight and one chance to raise them.
   State: s.hb = { L (top rung open), yr, list: [{ r, done }], shards: { gen, n }, won }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { chance, clamp, fmt, say, chron, ri } = X;
root.BLHB = 1;

C.HB_RUNGS = [
  null,
  { name: "The barrow's heir", fname: "the barrow-king's heir", foe: "barrowking", sc: 0.9, art: 1, pay: "About ten bodies (mana, if your dominion is full)",
    d: "A barrow-king's get has woken under the Kess downs and calls the old dead to him. Put him down and his court is yours.",
    intro: "The barrow door is open from the inside. Something in a rusted crown sits on a throne of its own bones, and stands." },
  { name: "A ghast of the deep halls", foe: "ghast", sc: 1.6, art: 2, pay: "About fifteen bodies and a few ghouls",
    d: "A ghast has made a larder of an old mine. It's fat with what it has eaten, and so are the halls around it.",
    intro: "The smell reaches you a mile before the mine does. The ghast comes out of the dark on all fours, still chewing." },
  { name: "The hound-mother", fname: "the hound-mother", foe: "hollowhound", sc: 1.6, art: 2, pay: "About twenty bodies, and what she teaches you",
    d: "Something whelps the hounds of the deep Hollow. Your patrols have found her den, and what's left of what she's fed them.",
    intro: "The den is a pit of bones. She rises out of it, bigger than a horse, and her pups scatter into the grey." },
  { name: "The thing that guards black iron", fname: "the guardian of the black seam", foe: "hollowthing", sc: 1.7, art: 3, pay: "A shard of raw star iron, or thirty bodies",
    d: "Far down, your dead have seen something coiled around a seam of black iron. It doesn't sleep. It doesn't leave.",
    intro: "The grey turns black. The thing uncoils from the seam, slowly, as if it's been waiting a thousand years for you specifically." },
  { name: "A knight of the First Dark", foe: "firstknight", sc: 1.0, art: 3, pay: "A death knight bound, bodies, maybe iron",
    d: "One of the First Dark's knights still walks his post at the bottom of the world. Beat him and bind him: he'll serve you.",
    intro: "He stands where he has stood since before your kingdom had a name, in black plate no forge you know could make. He lifts his blade in salute." },
  { name: "A sovereign's trail", fname: "the keeper of the road", foe: "hollowthing", sc: 2.2, art: 3, pay: "The way to a sovereign: their fight, and one chance to raise them",
    d: "Your dead have found the trail of something older than the Hollow's knights. Its keeper stands at the start of the road.",
    intro: "At the start of the road stands its keeper, huge and patient, and behind it the dark goes down further than you've ever been." }
];
const HB = s => { if (!s.hb) s.hb = { L: 1, yr: -1, list: [], shards: { gen: 0, n: 0 }, won: 0 }; return s.hb; };
const gen = s => (s.dyn && s.dyn.gen) || 1;
// the sovereign the trail leads to, if any (B rank; Ferrus or the Gravemother, not met yet)
BL.hbSov = s => { if (!s.origin || BL.artRankRaw(s) < 3 || !BL.sovMet) return null; if (!BL.sovMet(s, "ferrus")) return "ferrus"; if (s.sov && s.sov.deep && !BL.sovMet(s, "gravemother")) return "gravemother"; return null; };
BL.hbOpen = s => !!(s.origin && BL.artRankRaw(s) >= 1 && s.hollow);
BL.hbWhy = s => !s.origin ? "Only someone who walks the Hollow can take this work." : BL.artRankRaw(s) < 1 ? "Needs D rank necromancy." : s.hero.mana < 20 ? "Needs 20 mana." : "";
// this year's board
BL.hbList = function (s) {
  const H = HB(s), yr = Math.floor(s.turn / 4);
  if (H.yr !== yr) {
    H.yr = yr; const top = Math.min(H.L, BL.hbSov(s) ? 6 : 5), L = [{ r: top, done: 0 }];
    const low = []; for (let r = 1; r < top; r++) low.push(r);
    while (low.length && L.length < 3) { const i = ri(s, 0, low.length - 1); L.push({ r: low.splice(i, 1)[0], done: 0 }); }
    H.list = L.sort((a, b) => a.r - b.r);
  }
  return H.list;
};
BL.hbFoe = (s, r) => { const R = C.HB_RUNGS[r], f = X.foeFrom(s, R.foe, R.sc); if (R.fname) f.name = R.fname; return f; };
BL.hbOdds = (s, r) => BL.threatOdds ? BL.threatOdds(s, BL.hbFoe(s, r)) : null;   // your sword alone; your dead help on top
BL.hbOk = (s, r) => { const R = C.HB_RUNGS[r], c = HB(s).list.find(x => x.r === r); if (!R || !c) return "Not on the board."; if (c.done) return "Done this year."; if (BL.artRankRaw(s) < R.art) return `Needs ${C.RANKS[R.art]} rank necromancy.`; return BL.hbWhy(s); };

// the action: Fight and explore
BL.POOLS.venture.push("hboard");
const _ext = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext) _ext(s, add);
  if (!s.origin || !s.hollow) return;
  const L = BL.hbList(s), open = L.filter(c => !c.done).length, why = BL.hbWhy(s) || (open ? "" : "Nothing left on the board this year.");
  add("hboard", "The Hollow board", `Work in the Hollow for your dead: ${open} of ${L.length} open this year. Pays in bodies, iron and the way to sovereigns, never gold. 20 mana.`, !why, why);
};
X.ACT.hboard = function (s, o) {
  const r = +(o && o.id), why = BL.hbOk(s, r); if (why) { say(s, why); return; }
  const R = C.HB_RUNGS[r], c = HB(s).list.find(x => x.r === r);
  s.hero.mana -= 20; c.done = 1; X.addNecro(s, 3 + r);
  BL.startFight(s, BL.hbFoe(s, r), { kind: "hollow", hollow: 1, witnesses: false, flee: true, yield: false, summon: true, risk: 0.05, done: "hbDone", data: { r } }, R.intro);
};
const room = s => Math.max(0, BL.dominion(s) - BL.hollowUsed(s));
function bodies(s, n) {   // as many rise as your dominion has room for; the rest feed you (a mana for every two)
  const k = Math.min(n, room(s)); s.hollow.skeleton = (s.hollow.skeleton || 0) + k;
  if (k >= n) return `${k} rise for you.`;
  const m = Math.min(Math.ceil((n - k) / 2), Math.max(0, BL.maxMana(s) - s.hero.mana)); s.hero.mana += m;
  return k ? `${k} rise for you; your dominion holds no more, and the rest feed you instead (+${m} mana).` : `your dominion is full, so they feed you instead (+${m} mana).`;
}
function shard(s) {
  const H = HB(s), F = BL.sf ? BL.sf(s) : null; if (!F || !F.stars) return null;
  if (H.shards.gen !== gen(s)) H.shards = { gen: gen(s), n: 0 };
  if (H.shards.n >= 2) return null;
  H.shards.n++; F.raw += 1; chron(s, "Took a shard of raw star iron from the deep Hollow.", true);
  return "A shard of raw star iron, one measure, black and cold. It has to be burned clean before anyone can work it.";
}
X.DONE.hbDone = function (s, r, d) {
  const n = d && d.r, H = HB(s); if (!n || r !== "won") { if (n && r !== "won") say(s, "You come back from the Hollow with nothing but the wound. The contract stays undone for the year."); return; }
  const out = []; H.won++;
  if (n === H.L && H.L < 6) { H.L++; out.push(`The board has something bigger for you: ${C.HB_RUNGS[Math.min(H.L, 6)].name.replace(/^./, c => c.toLowerCase())}.`); }
  if (n === 1) out.unshift(`His court is yours: ${bodies(s, ri(s, 8, 12))}`);
  if (n === 2) { const g = Math.min(ri(s, 3, 5), Math.floor(room(s) / 2)); s.hollow.ghoul = (s.hollow.ghoul || 0) + g; out.unshift(`${g ? `${g} ghoul${g === 1 ? "" : "s"} crawl out of its larder for you. ` : ""}The bodies: ${bodies(s, ri(s, 13, 17))}`); }
  if (n === 3) { X.addNecro(s, 12); out.unshift(`You learn more from her death than from a season of practice. Her kills: ${bodies(s, ri(s, 18, 22))}`); }
  if (n === 4) { const t = shard(s); out.unshift(t || `The seam is worked out, or you can't yet see it. Its guard's victims: ${bodies(s, 30)}`); }
  if (n === 5) { let t = "";
    if (room(s) >= C.HOLLOW.deathknight.dom) { s.hollow.deathknight = (s.hollow.deathknight || 0) + 1; if (BL.syncDK) BL.syncDK(s); t = "He kneels, and rises a death knight of yours. "; chron(s, "Bound a knight of the First Dark from the Hollow board.", true); }
    else t = "He kneels, but your dominion has no room to hold him, and he goes back to his post. ";
    const sh = chance(s, 0.4) ? shard(s) : null; const b5 = bodies(s, ri(s, 20, 30)); out.unshift(`${t}${b5.replace(/^./, c => c.toUpperCase())}${sh ? ` ${sh}` : ""}`); }
  if (n === 6) { const id = BL.hbSov(s);
    if (id && BL.sovOffer) { BL.sovOffer(s, id, "sov_found"); out.unshift(`The keeper falls, and the road goes on down. At the end of it: ${C.SOVS[id].name}.`); }
    else out.unshift(`The keeper falls, but the trail has gone cold. Its dead are yours: ${bodies(s, 30)}`); }
  say(s, out.join(" "));
};
})(typeof window !== "undefined" ? window : globalThis);
