/* v2.8.21 polish audit (19 Dec): play smart bot lives and keep a save at each milestone (Lord, High Lord, King, the Gloam
   near, first tide, witchfinder on, 2nd and 3rd generation, the end). Usage: node tools/audit/saves.js 1,2,3 400 [outdir]
   (seeds, seasons). Saves go to /tmp/aud by default; tools/audit/walk.js walks every screen of them. */
process.env.FOCUS = "1";
const C = require(__dirname + "/../../content.js"); require(__dirname + "/../../events.js"); const BL = require(__dirname + "/../../engine.js");
const P = require(__dirname + "/../../tools/play.js"); const fs = require("fs"); const OUT = process.argv[4] || "/tmp/aud"; fs.mkdirSync(OUT, { recursive: true });
const seeds = (process.argv[2] || "1,2,3").split(",").map(Number), N = +(process.argv[3] || 320);
for (const sd of seeds) {
  let s = null, got = {}; const stamp = (k, st) => { if (got[k]) return; got[k] = 1; fs.writeFileSync(`${OUT}/s${sd}-${k}.json`, BL.serialize(st)); console.log(sd, k, "turn", st.turn, "title", st.title, "gen", st.dyn ? st.dyn.gen : 1); };
  const r = P.life(sd, true, 4); s = r.s;
  for (let t = 0; t < N && !s.dead; t += 4) {
    P.life(sd, true, 4, s);
    if (s.title >= 4) stamp("lord", s); if (s.title >= 5) stamp("highlord", s); if (s.title >= 6 || (s.crown && s.crown.house === "you")) stamp("king", s);
    if (s.dark && (s.dark.at || s.dark.pressure >= 70)) stamp("gloam", s); if (s.dark && s.dark.tide >= 1) stamp("tide1", s); if (s.dyn && s.dyn.gen >= 2) stamp("gen2", s); if (s.dyn && s.dyn.gen >= 3) stamp("gen3", s);
    if (s.wf && s.wf.on) stamp("witch", s);
    // v3.0.4 play-as-Renzio pass: the moments where options cross (busy armies, lords away, a siege, a war, the night)
    if (s.title === 1) stamp("sellsword", s); if (s.title === 3) stamp("warlord", s);
    if (s.siege) stamp(s.title >= 6 ? "siege-king" : "siege", s); if (s.realm && BL.atWar(s).length) stamp(s.title >= 5 ? "war-high" : "war", s);
    if (s.realm && s.realm.campaigns && s.realm.campaigns.length) stamp("campaign", s); if (s.realm && s.realm.threats && s.realm.threats.length) stamp("threat", s);
    if (s.night) stamp("night", s); if (s.intr && s.intr.spouse) stamp("married", s); if (s.realm && s.realm.liege && s.title >= 4) stamp("vassal", s);
  }
  stamp("end", s); console.log(sd, "end", s.dead ? s.dead.cause : "alive", "year", s.year);
}
