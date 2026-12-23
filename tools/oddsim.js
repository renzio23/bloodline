/* v1.8.29: do the odds the game shows match what it then rolls?  node tools/oddsim.js [lives] [tries]
   - Storming the walls (BL.stormOdds): siege states from bot lives, the garrison scaled to set ratios, each storm fought
     [tries] times with sensible play (the bot's battle choices). Shown % vs won %, per ratio.
   - Send a lord (BL.campaignOdds): the same states' lords sent against trouble at set ratios, the season's roll run
     [tries] times. Shown % vs won %.
   - Waiting them out (BL.siegeOutlook): with their stores known, seasons until they starve vs the estimate.
   Exits 1 if a ratio's storm or campaign is off by more than 8 points, or a starve estimate is ever wrong. */
process.env.LORD = 1; process.env.FOCUS = 1;
const P = require(__dirname + "/play.js"), BL = require(__dirname + "/../engine.js"), X = BL._, C = X.C;
const N = +process.argv[2] || 12, K = +process.argv[3] || 20;
const snaps = [];
const _e = BL.endTurn; BL.endTurn = function (s) { if (s.siege && !s.pending && snaps.length < 120 && Math.random() < 0.5) snaps.push(BL.serialize(s)); return _e.apply(this, arguments); };
if (process.env.SNAPS) snaps.push(...JSON.parse(require("fs").readFileSync(process.env.SNAPS))); else for (let i = 0; i < N && snaps.length < 60; i++) { try { P.life(81000 + i, true, 200); } catch (e) { /* the sims report their own errors */ } }
BL.endTurn = _e;
console.log(`siege states: ${snaps.length}`); if (process.env.DUMP) require("fs").writeFileSync(process.env.DUMP, JSON.stringify(snaps));
const fresh = (js, k) => { const s = BL.load(js); s.pending = null; s.queue = []; s.flow = "act"; s.used = null; BL.used(s); s.rng = (777 + k * 104729 + js.length) >>> 0; return s; };
function fight(s, b) {
  for (let g = 0; g < 60 && s.pending === b && b.phase !== "done"; g++) {
    if (b.phase === "setup") { const T = BL.tacticOptions(s).filter(t => t.ok), pref = ["spearhead", "gravetide", "bonewall", "hammer", "feigned", "pass", "shieldwall", "line"]; BL.battleSetup(s, "tactic", pref.map(x => T.find(y => y.id === x)).find(Boolean).id); BL.battleSetup(s, "scout"); BL.battleSetup(s, "begin"); continue; }
    const ids = BL.roundChoices(s).filter(c => c.ok).map(c => c.id); let c;
    if (b.round === 1) c = ids.includes("loose") ? "loose" : "advance";
    else if (b.round === 2) c = ids.includes("pursue_feint") ? (b.known && b.tThem === "feigned" ? "hold_line" : "pursue_feint") : ids.includes("feign") ? "feign" : "reserve";
    else c = ids.includes("pursue") ? "pursue" : "press";
    if (!ids.includes(c)) c = ids.find(x => !["summon", "duel", "withdraw"].includes(x)) || ids[0];
    BL.battleRound(s, c);
  }
  return b.result === "won";
}
let bad = 0;
// storming
const RAT = [0.4, 0.6, 0.8, 1, 1.25, 1.6, 2.2];
console.log("\nStorming the walls (shown vs won, sensible play):");
for (const t of RAT) {
  let shown = 0, won = 0, n = 0;
  for (const js of snaps) {
    const s0 = fresh(js, 0), O = BL.stormOdds(s0); if (!O) continue;
    const gar = Math.max(20, Math.round(s0.siege.gar * O.ratio / t));
    for (let k = 0; k < K; k++) { const s = fresh(js, k); s.siege.gar = gar; const o = BL.stormOdds(s); BL.act(s, "siege_storm", {}); const b = s.pending; if (!b || b.type !== "battle") continue; shown += o.win; won += fight(s, b) ? 100 : 0; n++; }
  }
  if (!n) continue; const d = won / n - shown / n; if (Math.abs(d) > 8) bad++;
  console.log(`  ratio ${t}: shown ${Math.round(shown / n)}%, won ${Math.round(won / n)}% (${n} storms)${Math.abs(d) > 8 ? "  <-- off" : ""}`);
}
// Send a lord: a lord against trouble at his keep, the season's roll
console.log("\nSend a lord (shown vs won):");
for (const t of [0.5, 0.8, 1, 1.3, 2]) {
  let shown = 0, won = 0, n = 0;
  for (const js of snaps.slice(0, 30)) {
    const s0 = fresh(js, 0), L = BL.sworn(s0); if (!L.length) continue;
    const lord = L[0], at = BL.direct(s0)[0] || lord, r0 = s0.realm.hold[lord];
    for (let k = 0; k < K; k++) {
      const s = fresh(js, k), R = s.realm; R.campaigns = []; R.threats = []; s.siege = null;
      const tr = { kind: "raiders", men: 0, since: s.turn }; R.hold[at].trouble = tr;
      const o = { lord, target: { kind: "trouble", id: at }, orders: "bold" }; const pre = BL.campaignOdds(s, o); if (!pre) break;
      tr.men = Math.max(10, Math.round(pre.mine / 0.9 / t)); const a = BL.campaignOdds(s, o);
      BL.sendCampaign(s, o); s.report = []; BL.realmSeason(s);
      const nm = R.hold[lord].lord && R.hold[lord].lord.name, rep = s.report.join(" | ");
      const w = new RegExp(`Dispatch from ${nm}: victory over`).test(rep), l = new RegExp(`Dispatch from ${nm}: beaten (at|by)`).test(rep);
      if (!w && !l) continue; shown += a.win; won += w ? 100 : 0; n++;
    }
  }
  if (!n) continue; const d = won / n - shown / n; if (Math.abs(d) > 8) bad++;
  console.log(`  ratio ${t}: shown ${Math.round(shown / n)}%, won ${Math.round(won / n)}% (${n} rides)${Math.abs(d) > 8 ? "  <-- off" : ""}`);
}
// waiting them out
let ok = 0, off = 0;
for (const js of snaps) {
  const s = fresh(js, 1); if (!s.siege) continue; s.siege.kn = s.siege.kn || {}; BL.siegeInfo(s); s.siege.kn.food = 1; s.siege.night = 999;
  const W = BL.siegeOutlook(s), want = W.starve[0]; let n = 0;
  while (s.siege && n < 40) { n++; s.queue = []; X.ACT.siege_starve(s); s.pending = null; }
  if (n === want) ok++; else { off++; if (off < 4) console.log(`  starve: estimated ${want}, took ${n}`); }
}
// v1.8.31: the same with their source seized or burned
let ok2 = 0, off2 = 0;
for (const js of snaps) for (const how of ["siege_seize", "siege_burn"]) {
  const s = fresh(js, 2); if (!s.siege) continue; BL.siegeInfo(s); s.siege.kn.food = 1; s.siege.kn.mor = 1; s.siege.night = 999; s.siege.src = how === "siege_seize" ? "seized" : "burned";
  const W = BL.siegeOutlook(s), want = W.starve[0]; let n = 0, tAt = null;
  while (s.siege && n < 40) { n++; s.queue = []; X.ACT.siege_starve(s); s.pending = null; if (tAt == null && s.siege && s.siege.mor < 30) tAt = n; }
  const tOk = W.terms == null || tAt == null || tAt <= W.terms || n < W.terms;   // sickness can only bring it sooner
  if (n === want && tOk) ok2++; else { off2++; if (off2 < 4) console.log(`  ${how}: estimated ${want} (terms ${W.terms}), took ${n} (terms ${tAt})`); }
}
if (off || off2) bad++;
console.log(`\nWaiting them out: ${ok} estimates right, ${off} wrong; with their source seized or burned: ${ok2} right, ${off2} wrong`);
console.log(bad ? `\nODDS OFF in ${bad} place(s)` : "\nodds match");
process.exit(bad ? 1 : 0);
