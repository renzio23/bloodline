// v0.6.9: starfall theft and forging over long lives. node tools/starsim.js 30 240 (LORD=1 FOCUS=1)
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js");
const N = +process.argv[2] || 30, TURNS = +process.argv[3] || 240;
const A = { stars: 0, iron: 0, walks: 0, raw: 0, taint: 0, great: 0, smith: 0, gens: [], forged: 0, lore: [], stolenFrom: 0, stoleMission: 0, thieves: 0, n: 0, master: 0, hall: 0, dead: 0 };
const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : "-";
for (let i = 0; i < N; i++) {
  const { s } = P.life(90000 + i, true, TURNS); if (!s.crown || s.title < 4) continue; A.n++;
  const F = BL.sf(s); A.stars += F.stars; A.forged += F.n; A.lore.push(Math.round(F.lore)); A.iron += F.iron; A.smith += F.smith ? 1 : 0; if (s.origin) A.gens.push(`${F.stars}/${(s.dyn && s.dyn.gen) || 1}`); A.walks += F.walks || 0; const M = s.smiths || {}; A.master += M.master ? 1 : 0; A.hall += M.halloran ? 1 : 0; A.dead += M.dead || 0; A.raw += F.raw; A.taint += Object.values(F.forged).filter(b => b.tainted).length; A.great += s.chronicle.filter(c => /Melted down (Sunder|Greyveil)/.test(c.t || c)).length;
  A.stolenFrom += s.chronicle.filter(c => /was stolen from you/.test(c.t || c)).length;
  A.stoleMission += s.chronicle.filter(c => /^Stole /.test(c.t || c)).length; A.thieves += s.seen.blade_thief || 0;
}
console.log(`${A.n} lords over ${TURNS} seasons: Hollow walks ${A.walks}, raw iron found ${A.stars} (left unforged ${A.raw}), clean iron left ${A.iron}, great blades melted ${A.great}, tainted forged ${A.taint}, blades forged ${A.forged}, forge lore median ${med(A.lore)}%`);
console.log(`smith raised ${A.smith}; master smiths ${A.master}, Halloran smiths ${A.hall}, old smiths bound in the deep ${A.dead}; necromancer finds/generations: ${A.gens.join(' ')}`);
console.log(`thieves in your hall ${A.thieves}, blades lost to them ${A.stolenFrom}, blades you stole ${A.stoleMission}`);
