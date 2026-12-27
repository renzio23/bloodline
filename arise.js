/* Bloodline v2.5.0 (Bloodline 2.0, phase 6: the Jinwoo feeling, earned). "Arise" moments.
   When you jump in power (a sword or necromancy rank, a new title, your first death knight, a great beast or a
   sovereign raised to your side) the game stops for a moment: a full pop-up with what changed, before → after.
   Also: your strength as one number (sword and body), kept season by season, so a later win can say
   "a year ago this would have killed you".
   State: s.ar = { sw, nr, title, dk, cre, sov, str: [strength by season, last 12] }, s.arise = [moments waiting]. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
root.BLRISE = 1;
// one number for how dangerous you are in a fight: blows × body
// v6.0.0: a shield counts for what it stops too (measured with tools/threatsim.js: it wins 2 more fights in 100, and used to read as four points weaker)
BL.strength = s => Math.round(Math.sqrt(Math.max(1, BL.swordPow(s)) * Math.max(1, BL.maxHp(s))) * 2 * (BL.shieldOn && BL.shieldOn(s) ? 1.08 : 1));
const great = c => !c.sov && C.CREATURES[c.key] && (c.pw || C.CREATURES[c.key].power) >= 50;   // a great beast (a wyvern, not a wolf pack)
// who (v7.0.0): which ruler this is about. An heir starts with her own ranks, not her father's unread ones ("Sword: A, from A to A")
const snap = s => ({ who: ((s.dyn || {}).rulers || []).length, sw: BL.swordRank(s), nr: BL.artRank(s), title: s.title, dk: (s.hollow && s.hollow.deathknight) || 0,
  cre: (s.hollow && s.hollow.creatures || []).filter(great).length, sov: (s.hollow && s.hollow.creatures || []).filter(c => c.sov).length });
const R = () => C.RANKS;
BL.ariseCheck = function (s) {
  if (!s || s.dead || !s.hero) return;
  const now = snap(s), A = s.ar;
  if (!A || A.who != null && A.who !== now.who) { s.ar = Object.assign(now, { str: [BL.strength(s)] }); s.arise = []; return; }   // old saves and new lives start quiet
  const Q = s.arise = s.arise || [], str = BL.strength(s), last = A.str[A.str.length - 1] || str;
  const add = (kind, title, line, from, to) => { if (kind === "sword" || kind === "necro") { const i = Q.findIndex(q => q.kind === kind); if (i >= 0) { from = Q[i].from; Q.splice(i, 1); } }   // v5.6.0: two ranks before you look are one card, not the same line twice
    Q.push({ kind, title, line, from, to, at: s.turn, str0: last, str }); };
  if (now.sw > A.sw && now.sw >= 1) add("sword", `Sword: ${R()[now.sw]}`, now.sw >= 5 ? "There is no one left in Thalmere who can teach you anything." : now.sw >= 3 ? "Men who used to frighten you look slow now." : "Your hands know things your head hasn't caught up with.", R()[A.sw], R()[now.sw]);
  if (now.nr > A.nr && now.nr >= 0) add("necro", now.nr === 0 ? "The Hollow answers" : `Necromancy: ${R()[now.nr]}`, now.nr >= 5 ? "There's nobody left to ask how it's done." : now.nr >= 4 ? "The dead don't obey you any more. They agree with you." : now.nr >= 2 ? "The cold in your hands has a voice now, and it's yours." : "Something below the world turns its head toward you.", A.nr >= 0 ? R()[A.nr] : "none", R()[now.nr]);
  if (now.title > A.title && now.title >= 3) add("title", C.TITLES[now.title].name, now.title >= 6 ? "Every bell in Kingsreach rings for you." : now.title >= 4 ? "Land under your feet that is yours, and men who kneel on it." : "The companies talk about you now, and they lower their voices.", C.TITLES[A.title].name, C.TITLES[now.title].name);
  if (now.dk > A.dk && A.dk === 0) add("dk", "Arise", "Your first death knight stands up out of the dark, and waits for your word.", "0", "1");
  // v2.8.22 (polish): one card for the beasts, and only for ones that matter (the first great beast, legendary ones), not a
  // pop-up per beast raised (a late reign raised three bone giants in one season, stacked three deep)
  if (now.cre > A.cre) {
    const fresh = (s.hollow.creatures || []).filter(great).slice(-(now.cre - A.cre)), big = fresh.filter(c => { const K = C.CREATURES[c.key] || {}; return A.cre === 0 || K.legend || K.fossil || c.key === "fallenlegend"; });   // legendary beasts, ancient bones, fallen legends; not every bone giant or wyvern
    if (big.length) {
      const old = Q.find(q => q.kind === "beast" && q.names), names = (old ? old.names : []).concat(big.map(c => c.name)), cap = x => String(x).charAt(0).toUpperCase() + String(x).slice(1);
      const list = names.length === 1 ? cap(names[0]) : `${cap(names.slice(0, -1).join(", "))} and ${names[names.length - 1]}`;
      const line = `${list} ${names.length === 1 ? "rises, and kneels" : "rise, and kneel"}.`;
      if (old) { old.names = names; old.line = line; old.to = String(now.cre); } else { add("beast", "Arise", line, String(A.cre), String(now.cre)); Q[Q.length - 1].names = names; }
    }
  }
  if (now.sov > A.sov) { const c = (s.hollow.creatures || []).filter(x => x.sov).slice(-1)[0]; add("sov", "A sovereign kneels", `${c ? c.name : "A lord of the Hollow"} bends to you. It hasn't bent to anyone in a thousand years.`, String(A.sov), String(now.sov)); }
  Object.assign(A, now);
  while (Q.length > 3) Q.shift();   // a flood of moments (an old save catching up) shows only the last few
};
// v8.0.0: somebody of yours, found on the field, and got up again. The great ones have a card already
BL.ariseFallen = function (s, name, pw) { const Q = s.arise = s.arise || [], old = Q.find(q => q.kind === "beast" && q.names), n = (old ? old.names : []).concat(name), str = BL.strength(s), line = `${n.length === 1 ? n[0] : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`} ${n.length === 1 ? "gets" : "get"} up, and ${n.length === 1 ? "stands" : "stand"} where ${n.length === 1 ? "your sword arm is" : "you can see them"}.`; const to = n.length === 1 ? `Revenant, strength ${pw}` : `${n.length} of yours`; if (old) { old.names = n; old.line = line; old.to = to; } else Q.push({ kind: "beast", title: "Arise", line, names: n, from: "Fallen", to, at: s.turn, str0: str, str }); };
// once a season: remember your strength (for "a year ago")
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rs) _rs.apply(this, arguments);
  if (!s.hero || s.dead) return;
  BL.ariseCheck(s);
  s.ar.str = (s.ar.str || []).concat(BL.strength(s)).slice(-12);
};
BL.strengthAgo = (s, n) => { const L = (s.ar && s.ar.str) || []; return L.length > n ? L[L.length - 1 - n] : L[0] || BL.strength(s); };
BL.ariseNext = s => (s.arise && s.arise[0]) || null;
BL.ariseDone = s => { if (s.arise) s.arise.shift(); };

if (typeof module !== "undefined" && module.exports) module.exports = BL;   // v2.5.1
})(typeof window !== "undefined" ? window : globalThis);
