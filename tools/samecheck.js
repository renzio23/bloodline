// v2.8.0: proves a change plays exactly the same. Plays N seeded lives (half normal, half smart; LORD=1 also honoured) and
// hashes every life's saved state each 20 seasons. "record" writes the hashes to a file; "check" plays again and compares.
// usage: node tools/samecheck.js record /tmp/same.json [lives] [seasons]   then, after the change:   node tools/samecheck.js check /tmp/same.json
const crypto = require("crypto"), fs = require("fs");
require("../content.js"); require("../events.js"); const BL = require("../engine.js"); const P = require("./play.js");
const [mode, file, nArg, tArg] = process.argv.slice(2);
if (!/^(record|check)$/.test(mode || "") || !file) { console.log("usage: node tools/samecheck.js record|check FILE [lives] [seasons]"); process.exit(2); }
const old = mode === "check" ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
const N = old ? old.n : +(nArg || 16), T = old ? old.t : +(tArg || 120), out = { n: N, t: T, v: BL.VERSION, lives: [] };
// v7.0.0: IGNORE=fam,f leaves those keys out, so a version with a new record in the save can still be shown to play the same; FROM=n starts at another life (parts side by side)
const IG = new Set((process.env.IGNORE || "").split(",").filter(Boolean)), FROM = +(process.env.FROM || 0), text = s => IG.size ? JSON.stringify(s, (k, v) => IG.has(k) ? undefined : v) : BL.serialize(s);
const hash = s => crypto.createHash("sha1").update(text(s).split(BL.VERSION).join("?")).digest("hex").slice(0, 12);
let bad = 0;
for (let i = 0; i < N; i++) {
  const marks = []; let r;
  let m = 0x9e3779b9 ^ (i + 1 + FROM); Math.random = () => { m |= 0; m = (m + 0x6d2b79f5) | 0; let x = Math.imul(m ^ (m >>> 15), 1 | m); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };   // the bots roll Math.random: seed it per life
  try { r = P.life(7000 + FROM + i, i % 2 === 1, T); } catch (e) { marks.push("error: " + e.message); }
  if (r) marks.push(hash(r.s));
  out.lives.push(marks);
  if (old && JSON.stringify(old.lives[i]) !== JSON.stringify(marks)) { bad++; if (bad < 6) console.log(`life ${i} differs: ${old.lives[i]} -> ${marks}`); }
}
if (old) { console.log(bad ? `DIFFERENT: ${bad} of ${N} lives play differently from ${old.v}` : `SAME: all ${N} lives play exactly as in ${old.v}`); process.exit(bad ? 1 : 0); }
fs.writeFileSync(file, JSON.stringify(out)); console.log(`recorded ${N} lives x ${T} seasons (v${BL.VERSION}) to ${file}`);
