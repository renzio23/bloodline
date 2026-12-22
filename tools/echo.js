/* v5.3.0: which scenes say the same thing twice? node tools/echo.js [lives] [seasons] [seed]
   Bots' lives; every scene's words with the names and numbers taken out. For each scene: how often one life hears it, and how many of those
   times it was word for word what they'd heard before. Sorted by repeats a life. */
process.env.FOCUS = 1; const P = require(__dirname + "/play.js"), B = require(__dirname + "/../engine.js"), E = require(__dirname + "/../events.js");
const N = +process.argv[2] || 8, T = +process.argv[3] || 160, S = +process.argv[4] || 500, all = {}; let heard = {}, cur = "";
const bare = t => String(t).replace(/\b[A-Z][\w'’-]*(?: (?:the |of )?[A-Z][\w'’-]*)*/g, "N").replace(/\b(she|he|her|his|him)\b/gi, "h").replace(/[\d,]+/g, "0");
for (const e of E) { const t = e.text; e.text = function (s) { const x = typeof t === "function" ? t.apply(this, arguments) : t, k = e.id + s.turn + (s.evArg || []).join(); if (k !== cur) { cur = k; const b = bare(x), a = all[e.id] = all[e.id] || { n: 0, same: 0, x }; a.n++; const h = heard[e.id] = heard[e.id] || {}; if (h[b]) { a.same++; a.x = x; } h[b] = 1; } return x; }; }
let years = 0; for (let i = 0; i < N; i++) { heard = {}; let s; for (let q = 0; q < Math.ceil(T / 40) && !(s && s.dead); q++) s = P.life(S + i + q * 997, true, 40, s).s; years += s.turn / 4; }
const L = Object.entries(all).sort((a, b) => b[1].same - a[1].same), n = L.reduce((a, x) => a + x[1].n, 0), r = L.reduce((a, x) => a + x[1].same, 0);
console.log(`${N} lives, ${Math.round(years)} years: ${n} scenes, ${Math.round(r / n * 100)}% word for word heard before`); for (const [id, a] of L.slice(0, +process.env.TOP || 30)) if (a.same) console.log(`${(a.same / N).toFixed(1)} a life of ${(a.n / N).toFixed(1)}  ${id}: ${a.x.slice(0, 110)}`);
