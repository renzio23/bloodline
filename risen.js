/* v8.0.0 (Renzio: Arise, in the middle of a battle). Once a battle, from B rank and for a great deal of mana, everybody who has fallen so far gets up,
   theirs and yours, and fights for you; and so does everybody who falls after that. Their strength is only their number, which is never huge. What wins
   it is what it does to the men standing next to them. When it's over they lie down again where they fell, so there are still bodies to raise.
   Nothing that was already dead can be asked twice: not the Gloam's, not the Hollow's.
   b.aro = { r: which round, n: how many the first time } (field.js writes it down as "arise", film.js and art-powers.js show it). */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, fmt, cap } = X;
C.ARISE = { rank: 3, mana: 60, least: 12, nerve: 40, cap: { 3: 600, 4: 2500, 5: 1e9 } };
const men = L => L.reduce((a, u) => a + (u.hero ? 0 : u.men), 0), was = L => L.reduce((a, u) => a + (u.hero ? 0 : u.m0 || u.men), 0);
B.ariseMana = s => B.mCost ? B.mCost(s, "necro", C.ARISE.rank, C.ARISE.mana) : C.ARISE.mana;
B.fallenNow = b => Math.max(0, was(b.you.units) - men(b.you.units)) + Math.max(0, b.start.them + (b.turnMen || 0) - men(b.them.units));
B.ariseCan = (s, b) => !!(s.origin && b && b.type === "battle" && !b.led && !b.gloam && !b.soulless && !b.hollowHost && !b.aro && B.artRank(s) >= C.ARISE.rank && !(B.minor && B.minor(s)));
B.ariseCount = (s, b) => Math.min(B.fallenNow(b), C.ARISE.cap[Math.min(5, B.artRank(s))] || 0);
B.arisePow = (s, b) => b.aro ? B.ariseCount(s, b) * (1 + 0.12 * (B.artRank(s) - 3)) : 0;
// how frightening it is: a few hundred of them, in front of thirty thousand, is a story they'll hear about later
B.ariseFear = (b, n) => clamp(8 + 420 * n / Math.max(1, men(b.them.units)), 10, C.ARISE.nerve);
const open = s => !!(s.crown && s.crown.revealed), _rc = B.roundChoices, _br = B.battleRound;
B.roundChoices = function (s) { const A = _rc.apply(this, arguments), b = s.pending; if (!B.ariseCan(s, b) || !/^r/.test(b.phase) || b.round < 2) return A; const n = B.ariseCount(s, b), m = B.ariseMana(s); if (n < C.ARISE.least) return A; A.unshift({ id: "arise", name: "Arise", desc: `${m} mana. ${fmt(n)} have fallen so far, theirs and yours. They get up. Once a battle, and it doesn't use the round.${open(s) ? "" : " Anyone who lives will tell."}`, ok: s.hero.mana >= m }); return A; };
B.battleRound = function (s, choice) { const b = s.pending; if (choice !== "arise") return _br.apply(this, arguments); if (!B.ariseCan(s, b) || !/^r/.test(b.phase) || b.round < 2) return; const n = B.ariseCount(s, b), m = B.ariseMana(s); if (n < C.ARISE.least || s.hero.mana < m) return;
  s.hero.mana -= m; b.aro = { r: b.rounds.length + 1, n }; const k = B.ariseFear(b, n); b.morale.them -= Math.round(k * (B.mPow ? B.mPow(s, "necro", 3) : 1)); b.mom = (b.mom || 0) + k / 90; (b.arts = b.arts || []).push({ k: "arise", r: b.rounds.length + 1, n });
  const own = Math.max(0, was(b.you.units) - men(b.you.units)); if (!open(s) && !(B.armyKnows && B.armyKnows(s)) && men(b.you.units)) b.morale.you -= 6;
  b.log.push(`You say one word, and it carries to both ends of the field. ${fmt(n)} of the fallen get up. They don't look for their shields.${own > 5 ? " Some of them were yours this morning, and still are." : ""} Over there, somebody's shouting a name at one of them, again and again.`); X.addNecro(s, 8); };
if (typeof module !== "undefined") module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
