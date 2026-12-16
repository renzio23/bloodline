// v1.8.23: how often your people are taken, and how they come home. node tools/heldsim.js [lives] [seasons]
process.env.LORD = 1; process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js");
const N = +process.argv[2] || 30, T = +process.argv[3] || 240;
const A = { taken: {}, home: {}, died: 0, lives: 0, stillHeld: 0, stopped: 0 };
const _t = BL.takeCaptive; BL.takeCaptive = function (s, o) { const r = _t.apply(this, arguments); if (r) A.taken[o.kind] = (A.taken[o.kind] || 0) + 1; return r; };
const _f = BL.freeCaptive; BL.freeCaptive = function (s, c, why) { A.home[why || "?"] = (A.home[why || "?"] || 0) + 1; return _f.apply(this, arguments); };
for (let i = 0; i < N; i++) {
  const { s } = P.life(71000 + i, true, T); const ch = s.chronicle.map(c => c.t || "");
  if ((s.held || []).length) A.lives++; A.stillHeld += (s.held || []).length;
  A.died += ch.filter(t => /cells\.$|died in House .*cells/.test(t) || /fell in House .*cells/.test(t)).length; A.stopped += ch.filter(t => /The Pillars stopped House/.test(t)).length;
}
console.log(`lives ${N} x ${T} seasons: taken ${JSON.stringify(A.taken)}; home ${JSON.stringify(A.home)}; died held ${A.died}; snatches stopped by the Pillars ${A.stopped}; still held at the end ${A.stillHeld} (in ${A.lives} lives)`);
