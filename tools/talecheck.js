// v0.6: every tale event, every choice, from many states. Fails on a throw, "undefined"/"NaN" in text, or a stuck event.
// node tools/talecheck.js [lives]   (also prints how many states each tale can fire in)
const SLIP = /undefined|NaN|\[object|\{[a-zA-Z]+\}|,\s*,[^"]|,\.(?!\.)| [,.;](?!\.)|\b0 of (your|the|its|their)\b/;   // v5.5.0: and unfilled names, doubled stops, "0 of your men"
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js");
const X = BL._, E = global.BLE.filter(e => e.tale);
const N = +process.argv[2] || 6, FROM = +process.env.FROM || 0;   // FROM=1 talecheck 1 is the second of talecheck 3's sets of lives: run them side by side
const snaps = [];
// a second copy of each lord's state with the rarer conditions switched on: harsh laws, buildings, a town, a family, the dark
function twist(s0) {
  const s = BL.load(BL.serialize(s0)), R = s.realm;
  Object.assign(R.laws, { tax: "high", levy: "heavy", witch: "banned", justice: "harsh" }); R.lawAt = {};
  const mine = BL.direct(s); if (!mine.includes("harrowgate") && R.hold.harrowgate.liege !== "you") { R.hold.harrowgate.liege = "you"; R.hold.harrowgate.lord = null; }
  for (const id of BL.direct(s)) { R.hold[id].build = Object.assign(R.hold[id].build || {}, { mine: 1, market: 1 }); }
  R.harvest = Math.floor(s.turn / 4) % 2 ? 0 : 4; s.season = (s.turn + 1) % 4; s.suspicion = 50; s.gold += 20000; s.hero.age = 55;
  if (s.dark) { s.dark.pressure = 60; }
  return s;
}
for (let i = FROM; i < FROM + N; i++) {
  for (const [lord, turns] of [[0, 6], [0, 31], [0, 40], [0, 81], [1, 62], [1, 203], [1, 401], [1, 120]]) {
    if (lord) process.env.LORD = 1; else delete process.env.LORD; process.env.FOCUS = 1;
    try { const { s } = P.life(31000 + i * 17 + turns, true, turns); if (!s.dead) { snaps.push(BL.serialize(s)); if (s.title >= 4) snaps.push(BL.serialize(twist(s))); } } catch (e) { console.log("life failed", e.stack.split("\n").slice(0, 4).join(" | ")); }
  }
}
const bad = [], fires = {};
const txt = s => JSON.stringify([s.pending, s.report, s.sys].map(x => x || ""));
for (const e of E) {
  fires[e.id] = 0;
  for (const json of snaps) {
    const s0 = BL.load(json);
    let ok = false; try { ok = !e.when || e.when(s0, BL.H); } catch (er) { bad.push(`${e.id} when: ${er.message}`); break; }
    if (!ok) continue; fires[e.id]++;
    s0.stack = []; s0.pending = null; s0.queue = [];
    X.openEvent(s0, e.id);
    if (!s0.pending || s0.pending.id !== e.id) { bad.push(`${e.id}: didn't open`); continue; }
    const n = s0.pending.choices.length;
    if (SLIP.test(txt(s0))) bad.push(`${e.id}: bad text "${txt(s0).slice(Math.max(0, txt(s0).search(SLIP) - 40)).slice(0, 80)}"`);
    for (let i = 0; i < n; i++) {
      const s = BL.load(json); s.stack = []; s.pending = null; s.queue = [];
      X.openEvent(s, e.id); const c = s.pending.choices[i];
      try {
        BL.choose(s, c.i);
        const r = s.pending && s.pending.result; if (r != null && SLIP.test(String(r))) bad.push(`${e.id}#${i}: ${r}`); if (r && /\d/.test(r) && !/[a-z]/i.test(String(r).replace(/[+\u2212-]\d[\d,]* [a-z ]+/gi, ""))) bad.push(`${e.id}#${i}: only a number: ${r}`);   // v7.8.0
        P.resolvePending(s, true);
        if (s.pending && !s.dead) bad.push(`${e.id}#${i}: stuck on ${s.pending.type} ${s.pending.id || ""}`);
        if (SLIP.test(JSON.stringify(s.report || []) + JSON.stringify(s.chronicle.slice(-3)))) bad.push(`${e.id}#${i}: bad report`);
        JSON.parse(BL.serialize(s));
      } catch (er) { bad.push(`${e.id}#${i}: ${er.stack.split("\n").slice(0, 2).join(" ")}`); }
    }
  }
}
const never = Object.keys(fires).filter(k => !fires[k]);
console.log(`${E.length} tales, ${snaps.length} states. Never eligible: ${never.join(", ") || "none"}`);
console.log(bad.length ? "PROBLEMS:\n" + [...new Set(bad)].slice(0, 40).join("\n") : "talecheck clean.");
process.exit(bad.length ? 1 : 0);
