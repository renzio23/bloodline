/* v8.2.1 (Renzio: "a zombie basilisk, attacking them"): what comes out of the Hollow onto a field matters as much as how many.
   - Fear is of what came. One skeleton is a story; five hundred are a rout; a great beast is terror.
   - Great beasts do something of their own: they break a line, scatter horses, come over a wall. It counts for less against a bigger host, and hardly at all
     against the Gloam, which isn't afraid of anything. Fallen legends, sovereigns and death knights break a piece of the line too.
   - Never free: more mana for the biggest, everybody who lives has seen it, and a beast gets hurt (out for a year).
   v9.0.0: how much it does depends on what they know (learned.js: B.wk.at: 0 they don't, 1 they've heard, 2 they're ready), on how many of them there are, and
   the second does less than the first, and the tenth less than that.
   In a battle: b.brk {inf, arch, cav} what's left of theirs, b.bst [{n, k}] who came, b.bk . s.bst in old saves: read once, by learned.js */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, chance, chron, say, cap, fmt, ri } = X;
// what each does to foot, bows and horse, to their nerve, and how it does it
C.BEASTS = {
  basilisk: { inf: 0.34, arch: 0.25, cav: 0.4, nerve: 13, how: "gaze" }, wyvern: { inf: 0.3, arch: 0.45, cav: 0.62, nerve: 11, how: "air" }, ashdrake: { inf: 0.36, arch: 0.48, cav: 0.62, nerve: 16, how: "air" },
  troll: { inf: 0.22, arch: 0.15, cav: 0.25, nerve: 8, how: "ram" }, icetroll: { inf: 0.22, arch: 0.15, cav: 0.25, nerve: 8, how: "ram" }, hornback: { inf: 0.2, arch: 0.12, cav: 0.28, nerve: 7, how: "ram" }, tusker: { inf: 0.3, arch: 0.2, cav: 0.5, nerve: 10, how: "ram" }, fangmother: { inf: 0.16, arch: 0.2, cav: 0.45, nerve: 8, how: "pack" },
  bonegiant: { inf: 0.28, arch: 0.15, cav: 0.42, nerve: 10, how: "giant" }, spirewalker: { inf: 0.42, arch: 0.3, cav: 0.55, nerve: 16, how: "giant" },
  sandwyrm: { inf: 0.32, arch: 0.3, cav: 0.45, nerve: 12, how: "under" }, eelmother: { inf: 0.4, arch: 0.25, cav: 0.45, nerve: 14, how: "water" }, mereserpent: { inf: 0.38, arch: 0.25, cav: 0.45, nerve: 13, how: "water" }
};
// for a field, the biggest cost what they're worth. (In a fight or a cellar they cost what they always did.)
C.FIELD_MANA = { sandwyrm: 18, eelmother: 23, mereserpent: 21, icetroll: 10 };
const _sc = B.summonCost; B.summonCost = function (s, sel, where) { const c = _sc.apply(this, arguments); if (where !== "battle") return c; return c + (sel.creatures || []).reduce((a, i) => { const q = s.hollow.creatures[i], m = q && C.FIELD_MANA[q.key]; return a + (m ? Math.max(0, m - (C.SUMMON_MANA[q.key] || 10)) : 0); }, 0); };
B.isGreatBeast = c => !!(c && C.BEASTS[c.key]);
const wet = b => ["marsh", "ford", "coast"].includes(b.terrain), storm = b => !!(b.war && b.war.kind === "storm"), men = side => side.units.reduce((a, u) => a + (u.hero ? 0 : u.men), 0), open = s => !!(s.crown && s.crown.revealed);
const came = (s, sel) => (sel && sel.creatures || []).map(i => s.hollow.creatures[i]).filter(Boolean), rankOf = (s, i) => B.ubRank ? B.ubRank((s.hollow.dkXp || [])[i] || 0) : 0;

/* ---------- fear ---------- */
// what's left of it when they've heard, and when they're ready. Never nothing
C.KNOWS = [1, 0.58, 0.25];
const F = (s, b, k) => C.KNOWS[B.wk ? B.wk.at(s, b, k) : 0], kindOf = c => C.BEASTS[c.key] ? "b:" + c.key : /^sov_/.test(c.key) || c.fl || c.key === "fallenlegend" ? "fl" : "sk";
// one knight turns four hundred men. Fifteen thousand mostly haven't seen him
const spread = n => clamp(Math.pow(4500 / Math.max(1, n), 0.45), 0.25, 1.6);
// 0 to 1: how much of the old terror (−20 to their nerve, a fifth off their strength) what you called up is worth against this host
B.deadFear = function (s, b) {
  const sel = b.summonSel || { skeleton: s.hollow.skeleton, ghoul: s.hollow.ghoul, deathknight: s.hollow.deathknight, creatures: s.hollow.creatures.map((_, i) => i) }, n = Math.max(1, men(b.them));
  if (b.gloam || b.soulless) return clamp(4 * (b.summonPow || 0) / n, 0, 1);   // it isn't fear, there. It's something standing in the way
  let q = 1 - clamp(((sel.skeleton || 0) + 2 * (sel.ghoul || 0)) / (0.15 * n), 0, 1) * F(s, b, "sk"); const less = x => { q *= 1 - x; };
  const L = B.summonDKs ? B.summonDKs(s, sel) : [], fk = F(s, b, "dk"); for (let i = 0; i < (sel.deathknight || 0) && i < 12; i++) less(Math.min(0.9, (0.15 + 0.05 * (L[i] != null ? rankOf(s, L[i]) : 0)) * spread(n)) * fk);
  for (const c of came(s, sel)) less((C.BEASTS[c.key] ? 0.97 : /^sov_/.test(c.key) ? 0.7 : c.fl ? c.fl.kind === "terror" ? 0.85 : 0.6 : c.key === "fallenlegend" ? 0.6 : c.key === "bonearchers" || c.key === "graveriders" ? 0.35 : ({ revenant: 0.12, wight: 0.06 })[c.key] || 0.15) * F(s, b, kindOf(c)));
  return clamp(1 - q, 0, 1);
};

/* ---------- what each of them does ---------- */
const N = c => String(c.name).replace(/^the /, "the "), he = c => cap(N(c)), SAY = {
  gaze: c => `${he(c)} comes over the ground without hurrying, and nobody in their front rank will look up. The line opens where it walks.`,
  air: c => `${he(c)} comes down out of the cloud behind them. Every horse they have goes a different way.`,
  ram: c => `${he(c)} walks into their shields and out of the other side, and turns round, and does it again.`,
  pack: c => `${he(c)} goes in along the horse lines, low, where the riders can't reach.`,
  giant: c => `${he(c)} steps over their front rank. The second one was ready for spears.`,
  under: c => `The ground in the middle of them lifts like a blanket, and ${N(c)} is under it.`,
  water: (c, b) => wet(b) ? `The water stands up, and it's ${N(c)}. Their whole flank goes into it.` : `${he(c)} is slow on dry ground. It gets there. They have to give it the room.` };
/* What a line has left is e to the minus "break". Every one of yours that comes adds to it: the best in full, the next a bit less, and so on (0.75 each time), so
   three are much more than one and forty aren't four times ten. The common dead do it by how many there are of them against how many there are of the living. */
const _hr = B.hollowRise, STEP = 0.75, COLD = 0.055;
C.BREAK = { knight: [0.2, 0.42, 0.56], beast: 2.8, sov: 0.72, legend: 0.5, line: 0.95 };
B.hollowRise = function (s, b, notes) {
  const r = _hr ? _hr.apply(this, arguments) : undefined, sel = b.summonSel; if (!sel || b.hollowHost) return r;
  const n = Math.max(1, men(b.them)), sp = spread(n), grey = b.gloam || b.soulless, cold = grey ? COLD : 1, wall = storm(b), P = [], L = came(s, sel), G = L.filter(B.isGreatBeast); let nerve = 0;
  G.sort((x, y) => C.BEASTS[y.key].nerve - C.BEASTS[x.key].nerve);
  G.forEach((c, i) => { const e = C.BEASTS[c.key], f = F(s, b, "b:" + c.key), m = (wall ? /air|giant/.test(e.how) ? 0.7 : 0.5 : 1) * (e.how === "water" ? wet(b) ? 1.1 : 0.65 : 1) * f; P.push({ g: 1, v: [e.inf, e.arch, e.cav].map(x => x * C.BREAK.beast * m) }); nerve += e.nerve * [1, 0.7, 0.5][Math.min(2, i)] * m * Math.min(1.15, sp) * (grey ? 0.2 : 1); });
  for (const c of L) if (/^sov_/.test(c.key)) { const w = clamp((c.pw || C.CREATURES[c.key].power) / 70, 0.6, 1.4) * F(s, b, "fl"); P.push({ v: [1, 0.8, 1].map(x => x * C.BREAK.sov * w) }); nerve += 6 * cold * w; } else if (c.fl || c.key === "fallenlegend") { const w = F(s, b, "fl"); P.push({ v: [1, 0.7, 1].map(x => x * C.BREAK.legend * w) }); nerve += 5 * cold * w; }
  if (sel.deathknight) { const D = B.summonDKs ? B.summonDKs(s, sel) : [], w = F(s, b, "dk") * (wall ? 0.7 : 1); for (const i of D) P.push({ v: [1, 1, 1].map(x => x * C.BREAK.knight[rankOf(s, i)] * w * (B.giftBreak ? B.giftBreak(s, b, i) : 1)) }); }
  const line = ((sel.skeleton || 0) + 1.6 * (sel.ghoul || 0)) / n, E = [0, 0, 0]; if (line > 0) { const x = C.BREAK.line * (1 - Math.exp(-2.4 * line)) * F(s, b, "sk") * (wall ? 0.5 : 1); P.push({ line: 1, v: [x, x, x * 1.2] }); }
  P.sort((x, y) => y.v[0] - x.v[0]); let j = 0; for (const x of P) { const k = x.line ? 1 : sp * Math.pow(STEP, j++); for (let i = 0; i < 3; i++) E[i] += x.v[i] * k * cold; }
  const K = { inf: Math.exp(-Math.min(2.4, E[0])), arch: Math.exp(-Math.min(2.4, E[1])), cav: Math.exp(-Math.min(2.6, E[2])) };
  b.brk = K; b.morale.them -= Math.round(nerve);
  if (L.length) { b.bk = L.map(c => c.key).slice(0, 12); b.bst = L.map(c => ({ n: c.name, k: c.key, ...(c.fl ? { fl: 1 } : {}) })); }
  if (!grey) for (const c of G.slice(0, 3)) { const st = B.wk ? B.wk.at(s, b, "b:" + c.key) : 0; notes.push(st === 2 ? `${he(c)} comes on, and they've got stakes out as long as wagons, and a big bow on wheels for it. It has to go round.` : SAY[C.BEASTS[c.key].how](c, b)); (b.arts = b.arts || []).push({ k: "beast", r: b.round, who: c.name, key: c.key }); }
  else if (G.length) { notes.push(`${he(G[0])} goes into the grey. Nothing in there is afraid of it.`); (b.arts = b.arts || []).push({ k: "beast", r: b.round, who: G[0].name, key: G[0].key }); }
  return r;
};

/* ---------- after ---------- */
// what it cost them: hurt (a year in the Hollow), or gone for good. Worse if you lost, much worse against people who'd got ready
const ready = (s, b, k) => [0, 0.3, 1][B.wk ? B.wk.at(s, b, "b:" + k) : 0], HURT = (s, b, won, k) => (won ? 0.12 : 0.3) + 0.35 * ready(s, b, k), GONE = (s, b, won, k) => (won ? 0 : 0.04) + 0.1 * (B.wk && B.wk.at(s, b, "b:" + k) === 2 ? 1 : 0);
B.beastRisk = (s, b, won, k) => ({ hurt: HURT(s, b, won, k), gone: GONE(s, b, won, k) });
const _ob = B.openBattle;
B.openBattle = function (s, b) {
  const H = s.hollow, sel = b.summonSel, won = b.result === "won"; let t = "";
  if (b.summoned && !b.hollowHost && sel && b.bst && !b.bstDone) { b.bstDone = 1;
    for (const e of b.bst) { if (!C.BEASTS[e.k]) continue; const i = H.creatures.findIndex(c => c.name === e.n && c.key === e.k), c = H.creatures[i]; if (!c) continue;
      if (chance(s, GONE(s, b, won, e.k))) { H.creatures.splice(i, 1); sel.creatures = (sel.creatures || []).filter(x => x !== i).map(x => x > i ? x - 1 : x); { const q = ready(s, b, e.k) === 1; t += q ? ` They'd got ready for ${N(c)}, and it's gone for good.` : ` ${he(c)} went down in the rout, and it's gone for good.`; chron(s, `Lost ${N(c)} at ${C.PLACES[b.place] ? C.PLACES[b.place].name : "the field"}.${q ? " They'd got ready for it." : ""}`, true); } }
      else if (chance(s, HURT(s, b, won, e.k))) { c.hurt = s.turn + 4; t += ` ${he(c)} is hurt, and won't come out again for a year.`; } }
    if (t) { t = t.trim(); say(s, t); b.summary = `${b.summary || ""} ${t}`.trim(); } }
  return _ob ? _ob.apply(this, arguments) : undefined;
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
