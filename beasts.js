/* v8.2.1 (Renzio: "a zombie basilisk, attacking them"): what comes out of the Hollow onto a field matters as much as how many.
   - Fear is of what came. One skeleton is a story; five hundred are a rout; a great beast is terror.
   - Great beasts do something of their own: they break a line, scatter horses, come over a wall. It counts for less against a bigger host, and hardly at all
     against the Gloam, which isn't afraid of anything. Fallen legends, sovereigns and death knights break a piece of the line too.
   - Never free: more mana for the biggest, everybody who lives has seen it, a beast gets hurt (out for a year), and a host that has heard of yours comes ready.
   s.bst = { n: battles they've been seen in, t: the last, k: { key: times } } . In a battle: b.brk {inf, arch, cav} what's left of theirs, b.bst [{n, k}] who came, b.bk, b.rdy */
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

/* ---------- a host that's heard of them ---------- */
B.beastReady = function (s, b) {
  const z = s.bst; if (!z || !b || !/^(host|knights|levy|levies)$/.test(b.ekind || b.them.kind || "host") || b.gloam || b.soulless || b.hollowHost) return 0;
  return clamp(0.2 * z.n + (open(s) ? 0.2 : 0) - 0.05 * Math.floor((s.turn - z.t) / 4), 0, 1);   // it's talked about for years, and then less
};
const talked = s => { const k = Object.entries((s.bst || {}).k || {}).filter(([k]) => s.hollow.creatures.some(c => c.key === k)).sort((a, b) => b[1] - a[1])[0]; return k ? k[0] : null; }, KIND = { basilisk: "basilisk", wyvern: "wyvern", ashdrake: "ash drake", troll: "troll", icetroll: "troll", hornback: "hornback", tusker: "tusked giant", fangmother: "wolf the size of a barn", bonegiant: "giant made of bones", spirewalker: "thing that walks as high as the towers", sandwyrm: "wyrm", eelmother: "eel", mereserpent: "serpent" };
const _obs = B.onBattleStart;
B.onBattleStart = function (s, b) { const r = _obs ? _obs.apply(this, arguments) : undefined;
  if (b && s.origin) { const q = B.beastReady(s, b), k = q >= 0.2 && talked(s); if (k) { b.rdy = Math.round(q * 100) / 100; b.log.push(`They've heard about the ${KIND[k]}. ${q >= 0.6 ? "There are stakes along the whole front as long as wagons, and pitch burning, and big bows on wheels." : "There are long stakes in the front rank that weren't cut for horses."}`); } }
  return r; };

/* ---------- fear ---------- */
// 0 to 1: how much of the old terror (−20 to their nerve, a fifth off their strength) what you called up is worth against this host
B.deadFear = function (s, b) {
  const sel = b.summonSel || { skeleton: s.hollow.skeleton, ghoul: s.hollow.ghoul, deathknight: s.hollow.deathknight, creatures: s.hollow.creatures.map((_, i) => i) }, n = Math.max(1, men(b.them));
  if (b.gloam || b.soulless) return clamp(4 * (b.summonPow || 0) / n, 0, 1);   // it isn't fear, there. It's something standing in the way
  let q = 1 - clamp(((sel.skeleton || 0) + 2 * (sel.ghoul || 0)) / (0.15 * n), 0, 1); const less = x => { q *= 1 - x; };
  const L = B.summonDKs ? B.summonDKs(s, sel) : []; for (let i = 0; i < (sel.deathknight || 0) && i < 12; i++) less((0.15 + 0.05 * (L[i] != null ? rankOf(s, L[i]) : 0)) * clamp(Math.sqrt(5000 / n), 0.35, 1));
  for (const c of came(s, sel)) less(C.BEASTS[c.key] ? 0.97 : /^sov_/.test(c.key) ? 0.7 : c.fl ? c.fl.kind === "terror" ? 0.85 : 0.6 : c.key === "fallenlegend" ? 0.6 : c.key === "bonearchers" || c.key === "graveriders" ? 0.35 : ({ revenant: 0.12, wight: 0.06 })[c.key] || 0.15);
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
const _hr = B.hollowRise;
B.hollowRise = function (s, b, notes) {
  const r = _hr ? _hr.apply(this, arguments) : undefined, sel = b.summonSel; if (!sel || b.hollowHost) return r;
  const n = Math.max(1, men(b.them)), k = clamp(Math.sqrt(5000 / n), 0.35, 1.15), cold = b.gloam || b.soulless ? 0.2 : 1, rdy = b.rdy || 0, K = { inf: 1, arch: 1, cav: 1 }, less = (e, m) => { for (const c in K) K[c] *= 1 - clamp((e[c] || 0) * m, 0, 0.75); }, L = came(s, sel), G = L.filter(B.isGreatBeast); let nerve = 0;
  G.sort((x, y) => C.BEASTS[y.key].nerve - C.BEASTS[x.key].nerve);
  G.forEach((c, i) => { const e = C.BEASTS[c.key], m = [1, 0.7, 0.5][Math.min(2, i)] * k * cold * (1 - 0.4 * rdy) * (storm(b) ? /air|giant/.test(e.how) ? 0.7 : 0.5 : 1) * (e.how === "water" ? wet(b) ? 1.1 : 0.65 : 1); less(e, m); nerve += e.nerve * m; });   // there's only so much line to break: the second finds some of it broken already
  for (const c of L) if (/^sov_/.test(c.key)) { const w = clamp((c.pw || C.CREATURES[c.key].power) / 70, 0.6, 1.4); less({ inf: 0.16, arch: 0.12, cav: 0.16 }, k * cold * w); nerve += 6 * k * cold * w; } else if (c.fl || c.key === "fallenlegend") { less({ inf: 0.12, arch: 0.08, cav: 0.12 }, k * cold); nerve += 5 * k * cold; }
  if (sel.deathknight) { const D = B.summonDKs ? B.summonDKs(s, sel) : [], w = Math.min(0.3, D.reduce((a, i) => a + 0.018 * (1 + 0.35 * rankOf(s, i)), 0)); less({ inf: w, arch: w, cav: w }, k * cold); }
  b.brk = K; b.morale.them -= Math.round(nerve);
  if (L.length) { b.bk = L.map(c => c.key).slice(0, 12); b.bst = L.map(c => ({ n: c.name, k: c.key })); }
  if (cold === 1) for (const c of G.slice(0, 3)) { notes.push(SAY[C.BEASTS[c.key].how](c, b)); (b.arts = b.arts || []).push({ k: "beast", r: b.round, who: c.name, key: c.key }); }
  else if (G.length) { notes.push(`${he(G[0])} goes into the grey. Nothing in there is afraid of it.`); (b.arts = b.arts || []).push({ k: "beast", r: b.round, who: G[0].name, key: G[0].key }); }
  return r;
};

/* ---------- after ---------- */
// what it cost them: hurt (a year in the Hollow), or gone for good. Worse if you lost, much worse against people who'd got ready
const HURT = (b, won) => (won ? 0.12 : 0.3) + 0.35 * (b.rdy || 0), GONE = (b, won) => (won ? 0 : 0.04) + 0.1 * (b.rdy || 0);
B.beastRisk = (b, won) => ({ hurt: HURT(b, won), gone: GONE(b, won) });
const _ob = B.openBattle;
B.openBattle = function (s, b) {
  const H = s.hollow, sel = b.summonSel, won = b.result === "won"; let t = "";
  if (b.summoned && !b.hollowHost && sel && b.bst && !b.bstDone) { b.bstDone = 1;
    for (const e of b.bst) { if (!C.BEASTS[e.k]) continue; const i = H.creatures.findIndex(c => c.name === e.n && c.key === e.k), c = H.creatures[i]; if (!c) continue;
      if (chance(s, GONE(b, won))) { H.creatures.splice(i, 1); sel.creatures = (sel.creatures || []).filter(x => x !== i).map(x => x > i ? x - 1 : x); t += ` They'd got ready for ${N(c)}, and it's gone for good.`; chron(s, `Lost ${N(c)} at ${C.PLACES[b.place] ? C.PLACES[b.place].name : "the field"}. They'd got ready for it.`, true); }
      else if (chance(s, HURT(b, won))) { c.hurt = s.turn + 4; t += ` ${he(c)} is hurt, and won't come out again for a year.`; } }
    if (t) { t = t.trim(); say(s, t); b.summary = `${b.summary || ""} ${t}`.trim(); }
    if (!b.gloam && men(b.them) > 0 && b.bst.some(e => C.BEASTS[e.k])) { const z = s.bst = s.bst || { n: 0, t: s.turn, k: {} }; z.n = Math.min(6, Math.max(0, z.n - Math.floor((s.turn - z.t) / 16)) + 1); z.t = s.turn; for (const e of b.bst) if (C.BEASTS[e.k]) z.k[e.k] = (z.k[e.k] || 0) + 1; } }
  return _ob ? _ob.apply(this, arguments) : undefined;
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
