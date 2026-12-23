// v6.0.0: does it matter who came? The same realm, the same winter, asked for different things.  node tools/pledgesim.js [saves] [seasons] [seeds]
// Each row: the tide's size when it came, seasons until it broke, keeps lost at the worst, times the realm broke, who came, who didn't.
const fs = require("fs"), z = require("zlib"), path = require("path"), P = require("./play.js"), BL = require("../engine.js"), C = require("../content.js");
const SAVES = (process.argv[2] || "v1.5.0-4,v1.8.2-22,v1.8.2-19,v2.1.1-lord-2,v3.2.9-lord-1,v1.4.3-6").split(","), T = +process.argv[3] || 48, N = +process.argv[4] || 3;
const MODES = { "nobody asked": { NOGC: "1" }, "to ride with you": { GC: "ride" }, "to hold the north": { GC: "hold" }, "bread, roofs, ships": { GC: "other" } };
const seed = n => { let a = n >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : "-"; };
for (const [name, env] of Object.entries(MODES)) {
  delete process.env.NOGC; delete process.env.GC; Object.assign(process.env, env); const A = { host: [], len: [], fell: [], lost: 0, broke: 0, came: 0, not: 0, why: {}, dead: 0, st: 0, b: 0, w: 0, open: 0 };
  for (const f of SAVES) for (let i = 0; i < N; i++) {
    seed(900 + i * 77 + f.length); const s = BL.load(z.gunzipSync(fs.readFileSync(path.join(__dirname, "../saves", f + ".json.gz"))).toString()); if (s.rng != null) s.rng = (s.rng + i * 7919) >>> 0;
    const D = s.dark; if (!D.come) { D.at = s.turn + 6; } const t0 = D.tide || 0; let max = 0, came = null, worst = 0, b0 = D.st.battles, w0 = D.st.won, end = 0;
    const step = x => P.life(0, true, 1, x); for (let t = 0; t < T && !s.dead; t++) { step(s); if (D.come && came == null) { came = s.turn; A.host.push(D.host0); } worst = Math.max(worst, D.fallen.length); if ((D.tide || 0) > t0 || came != null && !D.come) { end = 1; break; } }
    A.fell.push(worst); A.b += D.st.battles - b0; A.w += D.st.won - w0; if (s.dead) A.dead++; if (D.brokeRealm != null) A.lost++; else if (end) { A.broke++; A.len.push(s.turn - came); } else A.open++;
    const G = s.gc && (s.gc.next && s.gc.next.length ? { came: s.gc.next.filter(p => p.st === "here"), not: s.gc.next.filter(p => p.st === "no").map(p => ({ w: p.why })) } : (s.gc.past || [])[0]); if (G) { A.came += G.came.length; A.not += G.not.length; for (const c of G.not) { const k = c.w.replace(/[A-Z][a-z]+/g, "X"); A.why[k] = (A.why[k] || 0) + 1; } }
    if (process.env.V) console.log(name, f, i, "host0", D.host0, "host", D.host, "worst", worst, end ? "ended" : "open", "tide", D.tide, "lost", D.brokeRealm != null, s.dead ? s.dead.cause : "", "battles", D.st.won - w0 + "/" + (D.st.battles - b0), G ? `${G.came.length} came ${G.not.length} not` : "");
  }
  console.log(`${name.padEnd(20)} host ${med(A.host)} | broken ${A.broke} (median ${med(A.len)} seasons) | realm broke ${A.lost} | still on ${A.open} | worst fallen ${med(A.fell)} | battles ${A.w}/${A.b} | came ${A.came}, not ${A.not} ${JSON.stringify(A.why)}${A.dead ? ` | lives over ${A.dead}` : ""}`);
}
