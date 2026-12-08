// v0.6: how often the tales fire in real lives. node tools/talesim.js [lives] [seasons]
process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js");
const N = +process.argv[2] || 20, T = +process.argv[3] || 240;
const E = global.BLE.filter(e => !e.manual), tales = new Set(E.filter(e => e.tale).map(e => e.id));
const seen = {}, per = [], old = [];
for (let i = 0; i < N; i++) {
  if (i % 2) process.env.LORD = 1; else delete process.env.LORD;
  const { s } = P.life(71000 + i, true, T); let t = 0, o = 0;
  for (const [id, n] of Object.entries(s.seen)) { if (tales.has(id)) { seen[id] = (seen[id] || 0) + n; t += n; } else if (E.some(e => e.id === id)) o += n; }
  per.push(t); old.push(o);
}
const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const never = [...tales].filter(id => !seen[id]);
const top = Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(", ");
console.log(`lives ${N} x ${T / 4} years (half from Lord): tales per life median ${med(per)}, older random events per life median ${med(old)}`);
console.log(`tales seen at least once: ${tales.size - never.length}/${tales.size}; most common per life: ${top}`);
console.log(`never fired: ${never.join(", ") || "none"}`);
