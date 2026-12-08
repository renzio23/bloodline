const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = require(__dirname + "/../content.js");
const N = +process.argv[2] || 40; const A = { seats: 0, wall: 0, wallKnow: 0, wallLost: 0, pris: 0, grants: 0, wardens: 0, wages: [], gold: [], susp: [], wraith: 0, nm: 0, court: 0, secretEv: 0, spyEv: 0, fled: 0, lore: [], necro: [], king: 0, crime: [], wmen: [], wwage: [], riots: 0 };
for (let i = 0; i < N; i++) {
  const { s } = P.life(40000 + i, true, 160); const K = s.court; if (!K) continue;
  A.seats += Object.values(K.seats).filter(Boolean).length; A.wall += K.wall.length; A.wallKnow += K.wall.filter(w => w.knows).length; A.wallLost += K.roll.length - K.wall.length;
  A.grants += s.chronicle.filter(c => /^Granted/.test(c.t || c)).length; A.wardens += Object.keys(K.wardens).length;
  A.wages.push(BL.councilWages(s)); A.gold.push(Math.round(s.gold)); A.susp.push(s.suspicion); A.king += s.title >= 6 ? 1 : 0;
  A.secretEv += s.seen.wall_secret || 0; A.spyEv += s.seen.spy_knows || 0; A.court += (s.seen.court_land || 0) + (s.seen.court_thief || 0) + (s.seen.court_widow || 0) + (s.seen.court_deserter || 0) + (s.seen.court_tithe || 0) + (s.seen.court_duel || 0) + (s.seen.court_merchant || 0) + (s.seen.court_witch || 0);
  if (K.watch && BL.watchOn(s)) { A.crime.push(Math.round(K.watch.crime)); A.wmen.push(K.watch.men); A.wwage.push(BL.watchWages(s)); }
  A.fled += s.chronicle.filter(c => /betrayed the council/.test(c.t || c)).length; A.lore.push(s.hero.lore); A.necro.push(BL.artRank(s));
}
const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log(`lives ${N}: avg seats filled ${(A.seats / N).toFixed(1)}, avg Wallsworn ${(A.wall / N).toFixed(1)} (know secret ${(A.wallKnow / N).toFixed(1)}), lost from the Wall ${(A.wallLost / N).toFixed(1)}`);
console.log(`secret events ${A.secretEv}, spymaster-knows ${A.spyEv}, councillors who betrayed ${A.fled}, court cases heard ${A.court}, grants ${A.grants}, wardens ${A.wardens}, kings ${A.king}`);
console.log(`end: council wages/season median ${med(A.wages)}, gold ${med(A.gold)}, suspicion ${med(A.susp)}, lore ${med(A.lore)}, necro rank ${med(A.necro)}`);
if (A.crime.length) console.log(`the Lantern Watch (${A.crime.length} kings): crime median ${med(A.crime)} (min ${Math.min(...A.crime)}, max ${Math.max(...A.crime)}), men ${med(A.wmen)}, wages ${med(A.wwage)}/season`);
