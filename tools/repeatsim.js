// v2.7.5: how often events come back. For N smart lives of T seasons, every event that opens is logged by season; a repeat
// is the same event again within WIN seasons (default 12, three years). Usage: node tools/repeatsim.js [lives] [seasons]
const C = require("../content.js"); require("../events.js");
const BL = require("../engine.js"); const P = require("./play.js");
const N = +process.argv[2] || 20, T = +process.argv[3] || 160, WIN = +process.env.WIN || 12;
const LOG = new WeakMap();
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  const before = LOG.get(s) || { seen: {}, hist: [] };
  const r = _rs.apply(this, arguments);
  for (const id in s.seen) { const d = s.seen[id] - (before.seen[id] || 0); for (let i = 0; i < d; i++) before.hist.push([s.turn, id]); }
  before.seen = Object.assign({}, s.seen); LOG.set(s, before); return r;
};
let tot = 0, rep = 0; const by = {}, fired = {};
for (let i = 1; i <= N; i++) {
  const { s } = P.life(i, true, T); const L = LOG.get(s); if (!L) continue;
  const last = {};
  for (const [t, id] of L.hist) { tot++; fired[id] = (fired[id] || 0) + 1; if (last[id] != null && t - last[id] <= WIN) { rep++; by[id] = (by[id] || 0) + 1; } last[id] = t; }
}
console.log(`${N} lives x ${T} seasons: ${tot} events, ${rep} repeats within ${WIN} seasons (${(100 * rep / Math.max(1, tot)).toFixed(1)}%), ${(tot / N).toFixed(0)} a life`);
console.log("top repeaters (repeats / fired):", Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, +process.env.TOP || 15).map(([k, v]) => `${k} ${v}/${fired[k]}`).join(", "));
