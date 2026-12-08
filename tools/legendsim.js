// v0.7.5: legendary knights and the King's court over long lives. node tools/legendsim.js 20 400
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = BL._.C;
const N = +process.argv[2] || 20, TURNS = +process.argv[3] || 400;
const A = { n: 0, alive: [], risen: 0, died: 0, mine: 0, hero: 0, hall: 0, slain: 0, stewards: 0, kneel: 0, sq: 0, knighted: 0, wallsq: 0, fostered: 0 };
const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : "-";
for (let i = 0; i < N; i++) {
  const { s } = P.life(61000 + i, true, TURNS); if (!s.legends) continue; A.n++;
  const L = s.legends; A.alive.push(L.filter(l => l.alive).length); A.risen += Math.max(0, L.length - 4); A.died += L.filter(l => !l.alive).length;
  A.mine += L.filter(l => l.at === "you").length; A.hero += L.filter(l => l.at === "hero").length; A.hall += L.filter(l => l.halloran).length;
  A.slain += s.chronicle.filter(c => /a legend of the realm, in single combat/.test(c.t || c)).length; A.kneel += s.seen.kw_kneel || 0; A.sq += (s.squires || []).length; A.knighted += s.chronicle.filter(c => /^Knighted /.test(c.t || c)).length; A.wallsq += s.chronicle.filter(c => /^Knighted .*Last Wall/.test(c.t || c)).length; A.fostered += s.chronicle.filter(c => /once your squire, now rules/.test(c.t || c)).length;
  for (const k in C.HOUSES) if (s.realm.houses[k].staff && s.realm.houses[k].staff.steward.yours) A.stewards++;
}
console.log(`${A.n} lives over ${TURNS} seasons: legends alive at the end median ${med(A.alive)}; risen ${A.risen} (${(A.risen / A.n).toFixed(1)} a life), died or gone ${A.died}`);
console.log(`won to your Wall ${A.mine}; you or your heirs became legends ${A.hero}; Halloran starbearers ${A.hall}; legends you slew in duels ${A.slain}; King's Wall knelt to you ${A.kneel}; stewards turned ${A.stewards}`);
console.log(`squires taken ${A.sq} (${(A.sq / A.n).toFixed(1)} a life), knighted ${A.knighted}, to your Last Wall ${A.wallsq}; fostered children who came to rule their house ${A.fostered}`);
