// v0.4: children, education, succession, the secret passed on, the Lich's door. Long lives that start as a lord.
process.env.LORD = 1; process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = require(__dirname + "/../content.js");
const N = +process.argv[2] || 30, T = +process.argv[3] || 400;
const A = { gens: [], kids: [], ended: 0, minors: 0, knew: 0, succ: 0, lich: 0, titles: {}, sibClaims: 0, wards: 0, fost: 0, heirAge: [], kingEnd: 0, years: [] };
for (let i = 0; i < N; i++) {
  const { s } = P.life(60000 + i, true, T); const D = s.dyn; if (!D) continue;
  A.gens.push(D.gen); A.succ += D.gen - 1; if (s.dead) A.ended++; A.years.push(Math.round(s.turn / 4));
  A.kids.push(D.kids.length + (D.sibs || []).length);
  for (const r of D.rulers) if (r.title) A.titles[r.title] = (A.titles[r.title] || 0) + 1;
  if (s.hero.lich) A.lich++; if (s.title >= 6) A.kingEnd++;
  A.sibClaims += s.seen.sibling_claim || 0; A.wards += D.wards.length; A.fost += s.chronicle.filter(c => /to be fostered/.test(c.t)).length;
  A.knew += s.chronicle.filter(c => /became head of House/.test(c.t)).length && s.origin ? 1 : 0;
  for (let g = 1; g < D.rulers.length; g++) { const r = D.rulers[g]; const prev = D.rulers[g - 1]; if (prev.to != null) A.heirAge.push(0); }
}
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : "-"; };
console.log(`lives ${N} x ${T / 4} years: generations median ${med(A.gens)} (max ${Math.max(...A.gens)}), successions ${A.succ}, lines that ended ${A.ended}, years played median ${med(A.years)}`);
console.log(`children of the last ruler median ${med(A.kids)}; heirs who kept the secret (line still has the art) ${A.knew}; liches ${A.lich}; kings at the end ${A.kingEnd}`);
console.log(`sibling claims ${A.sibClaims}; wards held at the end ${A.wards}; children fostered ${A.fost}`);
console.log("death titles: " + Object.entries(A.titles).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(", "));
