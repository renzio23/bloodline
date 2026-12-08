// v0.6: how often events fire in real lives, by rank. node tools/talesim.js [lives] [seasons]
process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = BL._.C;
const N = +process.argv[2] || 20, T = +process.argv[3] || 240;
const E = global.BLE.filter(e => !e.manual), tales = new Set(E.filter(e => e.tale).map(e => e.id));
const seen = {}, per = [], old = [], byT = C.TITLES.map(() => ({ seasons: 0, tale: 0, old: 0, st: [0, 0, 0, 0, 0, 0, 0] })), gold = {}, inc = {}, wag = {};
let cur = null;
for (const e of E) { const t0 = e.title; e.title = (s, h) => { if (cur === s) { const b = byT[s.title]; if (e.tale) { b.tale++; b.st[e.stage]++; } else b.old++; } return typeof t0 === "function" ? t0(s, h) : t0; }; }
const _end = BL.endTurn; BL.endTurn = function (s) { cur = s; byT[s.title].seasons++; if (s.season === 0) { (gold[s.title] = gold[s.title] || []).push(s.gold); (inc[s.title] = inc[s.title] || []).push(s.realm && s.title >= 4 ? Math.round(BL.realmIncome(s).gold || BL.realmIncome(s) || 0) : 0); (wag[s.title] = wag[s.title] || []).push(Math.round(BL.wages(s))); } return _end.apply(this, arguments); };
for (let i = 0; i < N; i++) {
  if (i % 2) process.env.LORD = 1; else delete process.env.LORD;
  const { s } = P.life(71000 + i, true, T); let t = 0, o = 0;
  for (const [id, n] of Object.entries(s.seen)) { if (tales.has(id)) { seen[id] = (seen[id] || 0) + n; t += n; } else if (E.some(e => e.id === id)) o += n; }
  per.push(t); old.push(o);
}
const med = a => a && a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : "-";
const never = [...tales].filter(id => !seen[id]);
console.log(`lives ${N} x ${T / 4} years (half from Lord): tales per life median ${med(per)}, older random events per life median ${med(old)}`);
console.log(`tales seen at least once: ${tales.size - never.length}/${tales.size}; never fired: ${never.join(", ") || "none"}`);
console.log("per season, by rank: tales / older events (tales from parts 1 road, 2 land, 3 court, 4 family, 5 art, 6 dark+crown); median gold");
byT.forEach((b, t) => { if (b.seasons) console.log(`  ${C.TITLES[t].name.padEnd(10)} ${String(b.seasons).padStart(5)} seasons: ${(b.tale / b.seasons).toFixed(2)} / ${(b.old / b.seasons).toFixed(2)}  [${b.st.slice(1).map(x => (x / b.seasons).toFixed(2)).join(" ")}]  gold ${med(gold[t])}, realm income ${med(inc[t])}, wages ${med(wag[t])}`); });
