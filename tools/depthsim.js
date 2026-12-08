// v0.5 part 2: court depth. Lives that start as a lord: agendas, factions, the ledger, rivals, feasts, trade, the bank, witches, the cult.
process.env.LORD = 1; process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = require(__dirname + "/../content.js");
const N = +process.argv[2] || 30, T = +process.argv[3] || 240;
const A = { st: {}, routes: [], guilds: [], loans: 0, defaults: 0, witches: 0, known: 0, allies: 0, cultMax: [], cultGone: 0, kings: 0, gold: [], rebels: 0, ledger: [] };
const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : "-"; };
for (let i = 0; i < N; i++) {
  let cmax = 0; const _ds = BL.depthSeason2; BL.depthSeason2 = function (s) { _ds(s); if (s.dep.cult) cmax = Math.max(cmax, s.dep.cult.str); };
  const { s } = P.life(80000 + i, true, T); BL.depthSeason2 = _ds; const D = s.dep; if (!D) continue;
  for (const k in D.st) A.st[k] = (A.st[k] || 0) + D.st[k];
  A.routes.push(Object.keys(D.routes).length); A.guilds.push(Object.keys(D.guilds).length); A.loans += D.loans.length; A.defaults += D.defaults;
  A.witches += D.witches.length; A.known += D.witches.filter(w => w.known).length; A.allies += D.allyWitch || 0; A.cultMax.push(Math.round(cmax)); if (D.cult && D.cult.gone) A.cultGone++;
  if (s.title >= 6) A.kings++; A.gold.push(s.gold); A.ledger.push(D.ledger.length);
}
const S = A.st, per = k => ((S[k] || 0) / N).toFixed(1);
console.log(`lives ${N} x ${T / 4} years. Per life: agendas ${per("agendas")} (kept ${per("kept")}, ignored ${per("broken")}); factions ${per("factions")} (granted ${per("granted")}, revolts ${per("revolts")}); council feuds ${per("feuds")}; Wall red lines ${per("redlines")}`);
console.log(`ledger entries at the end median ${median(A.ledger)}; favours earned ${per("favours")}, called ${per("called")}; rivals made ${per("rivals")}, came back ${per("back")}`);
console.log(`feasts ${per("feasts")}, tourneys ${per("tourneys")}, hunts ${per("hunts")}, plots ${per("plots")}; trade routes at the end median ${median(A.routes)}, guilds ${median(A.guilds)}; loans open ${A.loans}, defaults ${A.defaults}`);
console.log(`witches ${A.witches} (known ${A.known}, allies ${A.allies}); cult peak median ${median(A.cultMax)}, rooted out or faded ${A.cultGone}; kings ${A.kings}/${N}; end gold median ${median(A.gold)}`);
