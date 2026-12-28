/* Bloodline v2.4.1 (Bloodline 2.0, phase 5): battles as three decisions, then why you won.
   A battle already runs as the plan (your formation and scouting), then three calls: the opening, the turning point
   (commit or hold the reserves, a feint, their champion) and the decision (press, pursue, or retreat). This adds the
   names for them and, when it's over, one line on why it went the way it did: the two biggest reasons, from numbers,
   formations, ground, generalship, morale, the Hollow, champions and turncoats.
   b.why = the line; also kept on the battle's record (s.battles) as rec.why for the Chronicle. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C;
root.BLVD = 1;
C.ROUND_NAMES = ["The plan", "The opening", "The turning point", "The decision"];

// each reason: a weight (log scale, + helps you) and how to say it either way
BL.battleReasons = function (s, b) {
  const R = [], add = (w, good, bad) => { if (Math.abs(w) > 0.04) R.push({ w, t: w > 0 ? good : bad }); };
  const st = b.start || {}, rY = st.you || 1, rT = st.them || 1;
  add(Math.log(Math.max(1, rY) / Math.max(1, rT)) * 0.8, rY >= rT * 1.5 ? "you had far more men" : "you had the numbers", rT >= rY * 1.5 ? "they had far more men" : "they had the numbers");
  const MY = C.MATCHUP[b.tYou] && C.MATCHUP[b.tYou][b.tThem] || 1, MT = C.MATCHUP[b.tThem] && C.MATCHUP[b.tThem][b.tYou] || 1;
  const fy = (C.TACTICS[b.tYou] || {}).name || "line", ft = (C.TACTICS[b.tThem] || {}).name || "line";
  add(Math.log(MY / MT) * 2, `your formation (${fy.toLowerCase()}) beat theirs (${ft.toLowerCase()})`, `their formation (${ft.toLowerCase()}) beat yours (${fy.toLowerCase()})`);
  const T = C.TERRAIN[b.terrain] || {};
  if (T.def && T.def !== 1) add(Math.log(T.def) * (b.att === "them" ? 1 : -1) * 1.5, `you held the ${T.name.toLowerCase()}`, `they held the ${T.name.toLowerCase()}`);
  if (b.you.gen && b.them.gen) add(0.05 * (b.you.gen - b.them.gen), "you were the better general", "their general was better");
  const mY = b.morale.you, mT = b.morale.them; add((mY - mT) / 180, "their nerve broke first", "your men's nerve broke first");
  if (b.summoned) add(Math.log(1 + (b.hollowShare || 0)) * 1.4, "the dead came out of the Hollow", "even the dead weren't enough");
  if (b.brk && b.bst && BL.isGreatBeast) { const g = b.bst.find(e => BL.isGreatBeast({ key: e.k })); if (g) add(-Math.log(b.brk.inf) * 1.4, `${g.n} broke their line`, `even ${g.n} wasn't enough`); }   // v8.2.1
  if (b.brk && b.summoned && !(b.bst && BL.isGreatBeast && b.bst.some(e => BL.isGreatBeast({ key: e.k }))) && b.summonSel && b.summonSel.deathknight && b.brk.inf < 0.85) add(-Math.log(b.brk.inf) * 1.2, `${b.hRole && b.hRole.lead ? `${b.hRole.lead} and the dead` : "your dead"} broke their line`, "even your dead couldn't break them");   // v9.0.0
  if (b.summoned && BL.wk && BL.wk.worst(s, b, BL.wk.shown(s, b)) === 2) add(-0.3, "", "they were ready for your dead");
  if (b.champDead) add(0.25, "their champion fell", "");
  if (b.heroDown) add(-0.25, "", "you went down on the field");
  if (b.turned && b.turned.length) add(-0.3 * b.turned.length, "", "allies turned on you");
  // the turning point itself: the round that swung it most, and what you called
  const big = (b.rounds || []).slice().sort((a, c) => Math.abs(c.x) - Math.abs(a.x))[0];
  if (big && Math.abs(big.x) > 0.8) { const nm = { loose: "your archers' opening volleys", advance: "your advance", hold: "holding your ground", commit: "committing the reserves", reserve: "holding the reserves", press: "the last push", pursue: "the last push", feign: "your feigned flight", pursue_feint: "riding after their horse", hold_line: "holding the line", summon: "opening the Hollow" }[big.you];
    const at = big.r === 1 ? "" : ` at ${C.ROUND_NAMES[big.r].toLowerCase()}`; if (nm) add(big.x * 0.12, `${nm}${at}`, `${nm}${at} went wrong`); }
  return R;
};
BL.battleWhy = function (s, b) {
  if (!b || !b.result || b.result === "declined") return "";
  const won = b.result === "won", R = BL.battleReasons(s, b).filter(r => r.t && (won ? r.w > 0 : r.w < 0)).sort((a, c) => Math.abs(c.w) - Math.abs(a.w)).slice(0, 2);
  const lead = won ? "Why you won" : b.result === "withdrew" ? "Why you fell back" : "Why you lost";
  if (!R.length) return `${lead}: a close day, and luck went ${won ? "your" : "their"} way.`;
  const t = R.map(r => r.t); return `${lead}: ${t.length > 1 ? `${t[0]}, and ${t[1]}` : t[0]}.`;
};
// stamp every battle that ended during a call (a round, or a duel that settled the field)
const stamp = (s, list) => { for (const b of list) if (b.phase === "done" && b.why == null) { b.why = BL.battleWhy(s, b); const rec = (s.battles || []).find(x => x.id === b.id); if (rec && b.why) rec.why = b.why; } };
const open = s => [s.pending].concat(s.stack || []).filter(p => p && p.type === "battle");
for (const k of ["battleRound", "fightContinue"]) { const _f = BL[k]; if (!_f) continue; BL[k] = function (s) { const L = open(s); const r = _f.apply(this, arguments); stamp(s, L.concat(open(s))); return r; }; }

if (typeof module !== "undefined" && module.exports) module.exports = BL;   // v2.5.0
})(typeof window !== "undefined" ? window : globalThis);
