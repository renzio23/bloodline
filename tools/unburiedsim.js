// v0.7.0: the Unburied (ranks, marshal, patrols, the deep Hollow) and taming. node tools/unburiedsim.js 30 240
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = BL._.C;
const N = +process.argv[2] || 30, TURNS = +process.argv[3] || 240;
const A = { n: 0, nec: 0, knights: [], ranks: [0, 0, 0], marshal: 0, patrol: [], first: 0, explores: 0, cleared: 0, wolf: 0, pack: [], tamedSeen: 0 };
const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : "-";
for (let i = 0; i < N; i++) {
  const { s } = P.life(42000 + i, true, TURNS); A.n++;
  if (s.origin) { A.nec++; const H = BL.ub(s); A.knights.push(H.dkNames.length); for (const x of H.dkXp) A.ranks[BL.ubRank(x)]++; if (BL.marshal(s)) A.marshal++; A.patrol.push(H.patrol); A.first += H.firstKnights || 0;
    A.explores += s.sys.filter(t => /deep Hollow/.test(t)).length; A.cleared += s.chronicle.filter(c => /knight of the First Dark in the deep Hollow/.test(c.t || c)).length; }
  if (s.wolf) A.wolf++; const co = s.companies.find(c => c.type === "warwolves"); if (co) A.pack.push(co.men);
}
console.log(`${A.n} lives (${A.nec} necromancers) over ${TURNS} seasons`);
console.log(`death knights at the end median ${med(A.knights)}; ranks Risen/Bound Blade/Grave Captain ${A.ranks.join("/")}; marshal named in ${A.marshal}`);
console.log(`patrol median ${med(A.patrol)}; knights of the First Dark brought back ${A.first}; deep Hollow cleared ${A.cleared}`);
console.log(`dire wolves tamed ${A.wolf}; war wolf packs ${A.pack.length} (median ${med(A.pack)} wolves)`);
