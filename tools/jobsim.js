/* v5.3.0: what contracts really cost. node tools/jobsim.js [lives] [tries]
   Early lives' boards, each job fought [tries] times by you (the bot's sensible choices) and by a captain. By strength ratio: the men
   who die (the healers' share taken off), the chance to win against the chance shown, and the gold cleared once the dead are replaced
   against BL.jobForecast. Exits 1 if the forecast's range misses the average losses in any band with 60 fights. */
const P = require(__dirname + "/play.js"), B = require(__dirname + "/../engine.js"), C = B._.C, N = +process.argv[2] || 14, K = +process.argv[3] || 4, snaps = [], bySeed = 61000;
const _e = B.endTurn; B.endTurn = function (s) { if (!s.pending && s.title >= 1 && s.title < 4 && s.contracts.length && s.companies.some(c => c.captain) && Math.random() < 0.4 && snaps.length < 150) snaps.push(B.serialize(s)); return _e.apply(this, arguments); };
for (let i = 0; i < N; i++) try { P.life(bySeed + i, true, 44); } catch (e) { console.log("life error", e.message); }
B.endTurn = _e;
const fresh = (j, k) => { const s = B.load(j); s.pending = null; s.queue = []; s.flow = "act"; s.used = null; B.used(s); s.orders.retreat = 0; s.rng = (k * 104729 + j.length) >>> 0; return s; };
function fight(s) { const b = s.pending; for (let g = 0; g < 60 && s.pending === b && b.phase !== "done"; g++) {
  if (b.phase === "setup") { const T = B.tacticOptions(s).filter(t => t.ok).map(t => t.id); B.battleSetup(s, "tactic", ["hammer", "feigned", "pass", "shieldwall", "line"].find(t => T.includes(t)) || T[0]); B.battleSetup(s, "begin"); continue; }
  const L = B.roundChoices(s).filter(c => c.ok).map(c => c.id), w = b.round === 1 ? (L.includes("loose") ? "loose" : "advance") : b.round === 2 ? "reserve" : L.includes("pursue") ? "pursue" : "press"; B.battleRound(s, L.includes(w) ? w : L.find(x => !["summon", "duel", "withdraw"].includes(x)) || L[0]); } }
const T = {}, band = r => r < 0.8 ? "under 0.8" : r < 1.2 ? "0.8 to 1.2" : r < 1.8 ? "1.2 to 1.8" : r < 3 ? "1.8 to 3" : "over 3";
let t = 0; for (const j of snaps) { const s0 = B.load(j); for (const c0 of s0.contracts) for (const led of [0, 1]) for (let k = 0; k < K; k++) {
  const s = fresh(j, ++t), c = s.contracts.find(c => c.id === c0.id); c.ambush = true; const lead = led && s.companies.find(c => c.captain && !B.hurt(s, c.captain)); if (led && !lead) continue;
  const send = Object.fromEntries(s.companies.map(c => [c.id, c.men])), A = { send, lead: lead ? { k: "co:" + lead.id, co: lead } : { k: "you" } }, F = B.jobForecast(s, c, A), o = B.contractOdds(s, c, 1, !!lead, s.companies.map(c => c.id)); if (!F) continue;
  const m0 = B.men(s), g0 = s.gold; B.startBattle(s, { name: c.name, place: c.place, att: c.att, enemy: c.enemy, contract: c, led: lead || null, share: 1, intro: "" }); const b = s.pending && s.pending.type === "battle" ? s.pending : null; if (b) fight(s);
  const r = s.battles[s.battles.length - 1] || {}, res = b ? b.result : r.result, gone = m0 - B.men(s), w = (s.tents && s.tents.w || []).reduce((a, x) => a + x.n, 0) - (s0.tents && s0.tents.w || []).reduce((a, x) => a + x.n, 0), dead = Math.max(0, gone - Math.max(0, w));
  const e = T[band(o.ratio)] = T[band(o.ratio)] || { n: 0, dead: 0, men: 0, win: 0, shown: 0, lo: 0, hi: 0, gold: 0, net: 0 }; e.n++; e.dead += dead; e.men += m0; e.win += res === "won" ? 1 : 0; e.shown += F.win; e.lo += F.lo; e.hi += F.hi; e.ratio = (e.ratio || 0) + o.ratio; e.gold += s.gold - g0 - dead * C.UNITS.infantry.hire; e.net += F.net; } }
let bad = 0; console.log(`${snaps.length} boards, ${t} fights`); for (const k of ["under 0.8", "0.8 to 1.2", "1.2 to 1.8", "1.8 to 3", "over 3"]) { const e = T[k]; if (!e) continue; const d = e.dead / e.n, off = d < e.lo / e.n || d > e.hi / e.n; if (off && e.n >= 60) bad++;
  console.log(`${k.padEnd(11)} ratio ${(e.ratio / e.n).toFixed(2)} n ${e.n} · won ${Math.round(e.win / e.n * 100)}% (shown ${Math.round(e.shown / e.n)}%) · dead ${(e.dead / e.men * 100).toFixed(1)}% of ${Math.round(e.men / e.n)}: ${d.toFixed(1)} (says ${(e.lo / e.n).toFixed(1)} to ${(e.hi / e.n).toFixed(1)})${off ? " OFF" : ""} · cleared ${Math.round(e.gold / e.n)} (says ${Math.round(e.net / e.n)})`); }
process.exit(bad ? 1 : 0);
