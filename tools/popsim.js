// v0.6.7: the people's favour and your men's love or fear. HABITS=love|fear sets the hero's habits (default: the middle).
// node tools/popsim.js 40 160   (LORD=1 FOCUS=1 recommended)
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js");
const N = +process.argv[2] || 30, TURNS = +process.argv[3] || 160;
const A = { fav: [], bond: [], win: 0, fights: 0, turned: 0, desert: 0, riots: 0, king: 0, trials: 0 };
const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : "-";
for (let i = 0; i < N; i++) {
  const { s } = P.life(70000 + i, true, TURNS); if (!s.pop) continue;
  A.fav.push(Math.round(s.pop.fav)); A.bond.push(Math.round(s.pop.bond)); A.win += s.wins; A.fights += s.wins + s.losses;
  A.turned += s.chronicle.filter(c => /betrayed you in battle/.test(c.t || c)).length;
  A.king += s.title >= 6 ? 1 : 0;
}
console.log(`habits ${process.env.HABITS || "middle"}, ${N} lives: favour median ${med(A.fav)} (min ${Math.min(...A.fav)}, max ${Math.max(...A.fav)}), men's bond median ${med(A.bond)}`);
console.log(`battles won ${(A.win / Math.max(1, A.fights) * 100).toFixed(1)}% of ${A.fights}, lords who turned in battle ${A.turned}, kings ${A.king}`);
