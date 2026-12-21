// v3.4.0: the King's Eye over whole lives. How long a lord spends in each tier, how high it peaks, envoys, demands.
// LORD=1 FOCUS=1 node tools/keyesim.js 30 240
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js");
const C = BL._.C;
const N = +process.argv[2] || 20, TURNS = +process.argv[3] || 240;
const TEMP = {}, T = C.KEYE_TIERS.map(() => 0), peak = [], ratio = [], ev = {}, lives = { watched: 0, wary: 0, alarm: 0, summon: 0 };
const _rs = BL.realmSeason;
let cur = null;
BL.realmSeason = function (s) {
  _rs.apply(this, arguments);
  const K0 = s.crown, tp = K0 && K0.king && K0.king.temper; if (tp && K0.house !== "you") { const key = K0.king.name + K0.house; if (!cur.kings.has(key)) { cur.kings.add(key); (TEMP[tp] = TEMP[tp] || { kings: 0, rises: 0, won: 0, disc: [] }).kings++; cur.tp = tp; } TEMP[tp].disc.push(K0.disc); }
  if (K0 && K0.rebel && K0.rebel.at === s.turn && cur.tp) TEMP[cur.tp].rises++;
  if (!BL.keyeOn(s) || !s.keye) return;
  const t = BL.keyeTier(s); T[t]++; cur.peak = Math.max(cur.peak, s.keye.v); cur.tmax = Math.max(cur.tmax, t);
  const k = BL.kingPower(s); if (k) cur.r = Math.max(cur.r, BL.yourStrength(s) / Math.max(1, k.str));
  for (const q of s.queue) if (/^keye_/.test(q) && !cur.seen.has(q + s.turn)) { cur.seen.add(q + s.turn); const id = q.split(":")[0]; ev[id] = (ev[id] || 0) + 1; }
};
const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : "-";
for (let i = 0; i < N; i++) {
  cur = { peak: 0, tmax: 0, r: 0, seen: new Set(), kings: new Set(), tp: null };
  P.life(91000 + i, true, TURNS);
  if (cur.peak > 0) { peak.push(Math.round(cur.peak)); ratio.push(Math.round(cur.r * 100)); if (cur.tmax >= 1) lives.watched++; if (cur.tmax >= 2) lives.wary++; if (cur.tmax >= 3) lives.alarm++; if (cur.tmax >= 4) lives.summon++; }
}
const tot = T.reduce((a, b) => a + b, 0) || 1;
console.log(`${N} lives, ${peak.length} watched by a King. Seasons in each tier: ${C.KEYE_TIERS.map((x, i) => `${x.name} ${Math.round(T[i] / tot * 100)}%`).join(", ")}`);
console.log(`peak median ${med(peak)} (max ${Math.max(0, ...peak)}); strength vs crown at its highest: median ${med(ratio)}% (max ${Math.max(0, ...ratio)}%)`);
console.log(`lives reaching: Watchful ${lives.watched}, Wary ${lives.wary}, Alarmed ${lives.alarm}, Summoning ${lives.summon}; events queued: ${JSON.stringify(ev)}`);
console.log("Kings by temperament: " + Object.keys(TEMP).map(k => `${k} ${TEMP[k].kings} (realm ${med(TEMP[k].disc.map(Math.round))}, risings ${TEMP[k].rises})`).join("; "));
