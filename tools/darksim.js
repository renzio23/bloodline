// v0.5 part 1: the darkness. Long lives that start as a lord: raids, the Wilds, fossils, Fire, the Gloam.
process.env.LORD = 1; process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = require(__dirname + "/../content.js");
const N = +process.argv[2] || 20, T = +process.argv[3] || 400;
const A = { tides: [], kinds: {}, first: [], came: 0, broken: 0, lost: 0, cameYear: [], cameGen: [], brokeYears: [], maxFallen: [], warden: 0, saviour: 0, raids: 0, battles: 0, won: 0, turned: 0, retaken: 0, fire: [], fossils: 0, legends: 0, signs: [], kings: 0, ended: 0, host0: [], revealed: 0 };
const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : "-"; };
for (let i = 0; i < N; i++) {
  const t0 = Date.now();
  const { s } = P.life(70000 + i, true, T); const D = s.dark; if (!D) continue;
  A.raids += D.st.raids; A.battles += D.st.battles; A.won += D.st.won; A.turned += D.st.turned; A.retaken += D.st.retaken; A.signs.push(D.signs);
  A.tides.push(D.tide || 0); A.bands = (A.bands || 0) + (D.st.bands || 0); for (const k of D.seen || []) A.kinds[k] = (A.kinds[k] || 0) + 1; if (D.firstAt != null) A.first.push(Math.round(D.firstAt / 4));
  if (D.come) { A.came++; A.cameYear.push(Math.round(D.at / 4)); A.cameGen.push(D.gen); A.host0.push(D.host0); }
  if (D.broken) A.broken++; if (D.lost) A.lost++; if (D.warden) A.warden++; if (D.saviour) A.saviour++;
  if (D.brokeAt && D.comeAt != null && D.brokeAt >= D.comeAt) A.brokeYears.push(Math.round((D.brokeAt - D.comeAt) / 4)); A.overruns = (A.overruns || 0) + (D.overruns || 0); if (D.overruns) A.overLives = (A.overLives || 0) + 1; if (s.dead) (A.causes = A.causes || {})[s.dead.cause] = (A.causes[s.dead.cause] || 0) + 1;
  A.maxFallen.push(D.maxFallen || D.fallen.length);
  A.fire.push(D.fireFound ? Math.max(0, BL.fireRank(s)) : -1); A.fossils += s.hollow.creatures.filter(c => C.CREATURES[c.key].fossil).length; A.legends += s.hollow.creatures.filter(c => C.CREATURES[c.key].legend).length + Object.keys(s.lairs).filter(k => C.CREATURES[k].legend && s.lairs[k] === 2).length;
  if (s.title >= 6) A.kings++; if (s.dead) A.ended++; if (s.crown && s.crown.revealed) A.revealed++;
  if (process.env.V) console.log(i, "gen", s.dyn && s.dyn.gen, "came", D.come, "at y", D.at && Math.round(D.at / 4), "host0", D.host0, "host", D.host, "fallen", D.fallen.length, "max", D.maxFallen, "broken", D.broken, "lost", D.lost, "tide", D.tide, "kind", D.kind, "seen", (D.seen || []).join("/"), "fallen", D.fallen.join(","), "warden", D.warden, "won", D.st.won + "/" + D.st.battles, "credit", D.credit, (Date.now() - t0) + "ms");
}
console.log(`v1.8.11 tides: broken per life median ${median(A.tides)} (max ${Math.max(0, ...A.tides)}); first tide in year median ${median(A.first)} (${A.first.length}/${N} lives); kinds ${JSON.stringify(A.kinds)}; grey bands ${A.bands}`);
console.log(`lives ${N} x ${T / 4} years: a tide active at the end in ${A.came} (median year ${median(A.cameYear)}, generation ${median(A.cameGen)}, host ${median(A.host0)}); broken ${A.broken}, realm lost ${A.lost}; years to break it median ${median(A.brokeYears)}`);
console.log(`most holdings fallen at once (median) ${median(A.maxFallen)}; Warden ${A.warden}; crowned as saviour ${A.saviour}; kings at the end ${A.kings}; revealed ${A.revealed}; lines ended ${A.ended}`);
console.log(`v2.8.22: the realm broke ${A.overruns || 0} times in ${A.overLives || 0} lives; ended lines by cause ${JSON.stringify(A.causes || {})}`);
console.log(`Gloam battles ${A.battles} (won ${A.won}); holdings retaken ${A.retaken}; your dead turned ${A.turned}; beast raids ${A.raids}`);
console.log(`Fire found in ${A.fire.filter(x => x >= 0).length}/${N} (ranks ${JSON.stringify(A.fire.filter(x => x >= 0).reduce((o, r) => (o[C.RANKS[r]] = (o[C.RANKS[r]] || 0) + 1, o), {}))}); fossils raised ${A.fossils}; legendary beasts slain or raised ${A.legends}; signs seen median ${median(A.signs)}`);
