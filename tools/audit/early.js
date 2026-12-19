/* v2.8.23 polish audit: the early game. One smart life per start region (and background), saved at years 1, 3, 6 and 8,
   so tools/audit/walk.js and deep.js can look at the sellsword and captain screens.
   Usage: node tools/audit/early.js [seed] [outdir]  (writes <outdir>/e-<region>-y<N>.json; default /tmp/aud) */
process.env.FOCUS = "1";
const C = require(__dirname + "/../../content.js"); require(__dirname + "/../../events.js"); const BL = require(__dirname + "/../../engine.js");
const P = require(__dirname + "/../../tools/play.js"), fs = require("fs");
const seed = +(process.argv[2] || 11), OUT = process.argv[3] || "/tmp/aud"; fs.mkdirSync(OUT, { recursive: true });
for (const st of Object.keys(C.STARTS)) {
  process.env.START = st; let s = P.life(seed, true, 4).s;
  for (const y of [1, 3, 6, 8]) { while (s.turn < y * 4 && !s.dead) P.life(seed, true, 1, s); fs.writeFileSync(`${OUT}/e-${st}-y${y}.json`, BL.serialize(s)); console.log(st, "year", s.year, "title", C.TITLES[s.title].name, "men", BL.men(s), "gold", Math.round(s.gold)); }
}
