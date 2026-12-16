/* v1.8.32: the living world over 100 years.  node tools/worldsim.js [lives] [seasons]
   Lives start as a lord (LORD=1 FOCUS=1, the sensible bot; SEATFALL=1: a great seat it takes is held or its head executed 65% of the time, so families are taken). Per life, how often: lords die and heirs take over (yours and the
   houses'), houses marry and ally, allies join wars, the houses' lords rise (backed by you, won, brought to you), a great house
   falls into your hands and what becomes of its family, a claimant raises the old banners, a house rises again. */
process.env.LORD = process.env.LORD || 1; process.env.FOCUS = process.env.FOCUS || 1; process.env.SEATFALL = process.env.SEATFALL || 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js");
const N = +process.argv[2] || 20, T = +process.argv[3] || 400;
const A = {}, F = {}; let lives = 0, err = 0, forced = 0;
for (let i = 0; i < N; i++) {
  let s; try {
    // the bot rarely storms a great seat itself, so 30 years in each life a seat falls to it (FORCE=0 turns this off): held or its head executed
    s = P.life(61000 + i, true, Math.min(T, 120)).s;
    if (process.env.FORCE !== "0" && !s.dead && s.realm && s.title >= 4 && !s.pending) {
      const h = Object.keys(BL._.C.HOUSES).find(k => { const st = BL._.C.HOUSES[k].seat, r = st && s.realm.hold[st]; return r && r.liege === k && !r.lord && !BL.crownHouse(s, k); });
      if (h) { const id = BL._.C.HOUSES[h].seat; BL._.push(s, { type: "fall", id, from: h, how: "storm", seat: true }); BL.fallChoose(s, Math.random() < 0.7 ? "hold" : "execute"); BL._.settle(s); P.resolvePending(s, true); forced++; }
    }
    if (T > 120 && !s.dead) s = P.life(62000 + i, true, T - 120, s).s;
  } catch (e) { err++; console.log("seed", 61000 + i, e.stack.split("\n").slice(0, 3).join(" | ")); continue; }
  lives++; const W = BL.worldStats(s); if (!W) continue;
  for (const k in W) if (k !== "fates") A[k] = (A[k] || 0) + W[k];
  for (const k in W.fates) F[k] = (F[k] || 0) + W.fates[k];
}
const per = k => `${A[k] || 0} (${((A[k] || 0) / Math.max(1, lives)).toFixed(1)} a life)`;
const yrs = Math.round(T / 4);
console.log(`lives ${lives} x ${yrs} years${err ? `, ${err} errors` : ""}`);
console.log(`lords died: ${per("deaths")}; of them your own sworn lords: ${per("yours")}`);
console.log(`house marriages and alliances: ${per("weds")}; allies joining a war: ${per("joins")}; alliances soured or ended: ${per("broke")}`);
console.log(`the houses' lords rose: ${per("risings")}; you backed: ${per("backed")}; risings won: ${per("won")}; keeps that came over to you: ${per("toYou")}`);
console.log(`fallen houses' families taken: ${F.taken || 0} (${forced} seats given to the bot); claimant risings: ${per("claims")}; houses that rose again: ${per("restored")}`);
console.log(`their fates: ${Object.entries(F).filter(([k]) => k !== "taken").sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}`);
