process.env.LORD = 1; process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = require(__dirname + "/../content.js");
const N = +process.argv[2] || 60, r = { king: [], hl: [], kingDied: 0, succ: 0, backed: 0, revealed: 0, built: [], gold: [], income: [], harvest: {}, blades: 0, rebels: 0, church: [] };
for (let i = 0; i < N; i++) {
  const { s, T } = P.life(30000 + i, true, 160);
  r.hl.push(T.title[5]); r.king.push(T.title[6]); if (s.crown.vacant || s.chronicle.some(e => /took the throne|Crowned/.test(e.t))) r.kingDied++;
  r.succ += s.chronicle.some(e => /took the throne of Thalmere/.test(e.t)) ? 1 : 0; r.backed += s.chronicle.some(e => /Declared for|Pressed your own/.test(e.t)) ? 1 : 0;
  r.revealed += s.crown.revealed; r.built.push(s.chronicle.filter(e => /^Built /.test(e.t)).length); r.gold.push(s.gold); r.blades += BL.myBlades(s).length;
  r.rebels += s.chronicle.filter(e => /rose in rebellion/.test(e.t)).length; r.church.push(Math.round(s.crown.church.op));
  if (s.title >= 4) r.income.push(BL.realmIncome(s).gold);
}
const med = a => { const b = a.filter(x => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : "-"; };
console.log(`High Lord ${r.hl.filter(x => x != null).length}/${N} (median season ${med(r.hl)}); King ${r.king.filter(x => x != null).length}/${N} (median season ${med(r.king)})`);
console.log(`old king died in ${r.kingDied} lives; successions decided ${r.succ}; took a side ${r.backed}`);
console.log(`buildings finished per life ${med(r.built)}; end gold ${med(r.gold)}; realm income/season ${med(r.income)}; blades held ${r.blades}; house rebellions ${r.rebels}; church opinion ${med(r.church)}`);
