// v0.3b: marriages, missions, the spy network, adventurers and the Mind, over lives that start as a lord
process.env.LORD = 1; process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), C = require(__dirname + "/../content.js");
const N = +process.argv[2] || 40;
const A = { married: 0, royal: 0, ally: {}, marryAt: [], king: 0, kingByMarriage: 0, heirDead: 0, sent: {}, ok: {}, caught: {}, agents: [], net: [], moles: 0, assassins: 0, jobs: 0, jobsOk: 0, mind: 0, mindRank: [], spouseKnows: 0, wages: [], gold: [], susp: [] };
for (let i = 0; i < N; i++) {
  const { s } = P.life(50000 + i, true, 160); const I = s.intr; if (!I) continue;
  const p = I.spouse; if (p) { A.married++; if (p.royal) A.royal++; if (p.house) A.ally[p.house] = (A.ally[p.house] || 0) + 1; A.marryAt.push(p.since); if (p.knows) A.spouseKnows++; }
  if (s.title >= 6) A.king++; if (s.chronicle.some(c => /by right of marriage/.test(c.t))) A.kingByMarriage++; if (s.crown.heirDead) A.heirDead++;
  for (const k of ["sent", "ok", "caught"]) for (const t in I.st[k]) A[k][t] = (A[k][t] || 0) + I.st[k][t];
  A.agents.push(I.agents.length); A.net.push(Object.keys(I.net).length); A.moles += I.st.moles; A.assassins += I.st.assassins; A.jobs += I.st.jobs; A.jobsOk += I.st.jobsOk;
  if (BL.mindRank(s) >= 0) { A.mind++; A.mindRank.push(BL.mindRank(s)); }
  const ch = s.chronicle.map(c => c.t || ""); A.dom = (A.dom || 0) + ch.filter(t => /Bent the will|no one knows why|went home from your cells and House/.test(t)).length; A.woke = (A.woke || 0) + ch.filter(t => / woke/.test(t)).length; A.rem = (A.rem || 0) + ch.filter(t => /woke and remembered/.test(t)).length; A.pup = (A.pup || []).concat(BL.puppets ? BL.puppets(s).length : 0); A.byLore = (A.byLore || 0) + (ch.some(t => /the Mind \(seeking lore\)/.test(t)) ? 1 : 0); A.steps = (A.steps || 0) + ch.filter(t => /went to the cloister/.test(t)).length; A.forgot = (A.forgot || 0) + ch.filter(t => /The realm forgot/.test(t)).length; A.mrank = (A.mrank || []).concat(BL.mindRank(s));
  A.wages.push(BL.agentWages(s)); A.gold.push(Math.round(s.gold)); A.susp.push(s.suspicion);
}
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : "-"; };
console.log(`lives ${N}: married ${A.married} (median season ${med(A.marryAt)}), royal matches ${A.royal}, spouses who know the secret ${A.spouseKnows}; allies ${JSON.stringify(A.ally)}`);
console.log(`kings ${A.king} (by right of marriage ${A.kingByMarriage}); royal heirs assassinated ${A.heirDead}`);
console.log("missions (sent / succeeded / caught): " + Object.keys(C.MISSIONS).map(t => `${t} ${A.sent[t] || 0}/${A.ok[t] || 0}/${A.caught[t] || 0}`).join(", "));
console.log(`end: agents ${med(A.agents)}, network ${med(A.net)}, agent wages ${med(A.wages)}/season, gold ${med(A.gold)}, suspicion ${med(A.susp)}; enemy spies caught ${A.moles}, assassins sent at you ${A.assassins}`);
console.log(`v1.8.3 Mind: found by seeking lore in ${A.byLore} lives; dominations ${A.dom}, woke ${A.woke} (remembered ${A.rem}), stepped down ${A.steps}, forgettings ${A.forgot}; puppets at the end median ${med(A.pup)} (max ${Math.max(...A.pup)}); Mind ranks at the end ${JSON.stringify(A.mrank.reduce((o, r) => (o[r < 0 ? "-" : C.RANKS[r]] = (o[r < 0 ? "-" : C.RANKS[r]] || 0) + 1, o), {}))}`);
console.log(`adventurer jobs ${A.jobs} (${A.jobs ? Math.round(A.jobsOk / A.jobs * 100) : 0}% succeeded); Mind found in ${A.mind}/${N} lives, median rank ${med(A.mindRank) === "-" ? "-" : C.RANKS[med(A.mindRank)]}`);
