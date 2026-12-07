/* Battle calibration: does skill beat size only within the limits in the design doc?
   node tools/battlesim.js */
const path = require("path");
const C = require(path.join(__dirname, "../content.js"));
require(path.join(__dirname, "../events.js"));
const BL = require(path.join(__dirname, "../engine.js"));

function setup(seed, myMen, theirMen, o) {
  const s = BL.newGame({ seed, name: "Sim", background: "squire" });
  while (s.pending) { if (s.pending.result != null) BL.eventContinue(s); else BL.choose(s, 0); }
  s.title = 3; s.hero.gen = o.gen ? C.GEN_XP[o.gen - 1] : 0;
  for (const t of Object.keys(C.TACTICS)) s.tactics[t] = { uses: 0, m: o.mastered ? 1 : 0 };
  s.companies = [];
  const add = (type, men) => s.companies.push({ id: s.nextCo++, name: type, type, men, gear: 1, xp: 0, captain: { name: "x" }, drills: Object.fromEntries(Object.keys(C.TACTICS).map(t => [t, 1])) });
  const mix = o.mix || [0.75, 0.1, 0.15];
  add("infantry", Math.round(myMen * mix[0])); add("archers", Math.round(myMen * mix[1])); add("cavalry", Math.round(myMen * mix[2]));
  const enemy = { kind: "host", units: [{ type: "infantry", men: Math.round(theirMen * 0.75) }, { type: "archers", men: Math.round(theirMen * 0.1) }, { type: "cavalry", men: Math.round(theirMen * 0.15) }],
    gen: o.theirGen || 3, tactics: o.theirTactics || ["line"], champion: null };
  BL.startBattle(s, { name: "Sim", place: o.place || "harrowgate", att: o.att || "you", enemy, intro: "" });
  const b = s.pending;
  if (o.theirTactic) b.tThem = o.theirTactic;
  return s;
}
function play(s, o) {
  const b = s.pending;
  if (o.scout) BL.battleSetup(s, "scout");
  let t = o.tactic;
  if (t === "best") {
    const ok = BL.tacticOptions(s).filter(x => x.ok).map(x => x.id);
    let best = "line", bv = 0; for (const x of ok) { const v = C.MATCHUP[x][b.tThem]; if (v > bv) { bv = v; best = x; } } t = best;
  }
  BL.battleSetup(s, "tactic", t || "line"); BL.battleSetup(s, "begin");
  let g = 0;
  while (s.pending && s.pending.type === "battle" && s.pending.phase !== "done" && g++ < 20) {
    const ids = BL.roundChoices(s).filter(c => c.ok).map(c => c.id);
    let c = ids[0];
    if (o.good) {
      if (b.round === 1) c = ids.includes("loose") ? "loose" : b.att === "them" ? "hold" : "advance";
      else if (b.round === 2) c = ids.includes("pursue_feint") ? (b.known && b.tThem === "feigned" ? "hold_line" : "pursue_feint") : ids.includes("feign") ? "feign" : "reserve";
      else c = ids.includes("pursue") ? "pursue" : "press";
    } else c = ids.filter(x => x !== "summon" && x !== "withdraw")[Math.floor(Math.random() * ids.filter(x => x !== "summon" && x !== "withdraw").length)];
    BL.battleRound(s, c);
  }
  return s.pending.result === "won";
}
function rate(n, my, their, o) { let w = 0; for (let i = 0; i < n; i++) { const s = setup(1 + i * 7919, my, their, o); if (play(s, o)) w++; } return Math.round(w / n * 100); }

const N = 1500;
console.log("Target (design doc) vs actual win % for the smaller or better side");
console.log("equal, both plain line, same generals:", rate(N, 1000, 1000, { tactic: "line", theirTactic: "line", gen: 3, theirGen: 3 }), "% (target ~50)");
console.log("equal, you outplay (best counter, mastered, scouted, good choices, gen 6 vs 2):", rate(N, 1000, 1000, { tactic: "best", theirTactic: "line", gen: 6, theirGen: 2, mastered: 1, scout: 1, good: 1 }), "% (target 75-85)");
console.log("1:2, excellent play, defending a pass:", rate(N, 1000, 2000, { tactic: "best", theirTactic: "line", gen: 6, theirGen: 3, mastered: 1, scout: 1, good: 1, place: "wolfgap", att: "them" }), "% (target 40-50)");
console.log("1:2, excellent play, open field attacking:", rate(N, 1000, 2000, { tactic: "best", theirTactic: "shieldwall", theirTactics: ["shieldwall"], gen: 6, theirGen: 3, mastered: 1, scout: 1, good: 1 }), "% (target 35-50)");
console.log("1:3, excellent play, pass:", rate(N, 1000, 3000, { tactic: "best", theirTactic: "line", gen: 7, theirGen: 3, mastered: 1, scout: 1, good: 1, place: "wolfgap", att: "them" }), "% (target 15-25)");
console.log("1:3, excellent play, open field:", rate(N, 1000, 3000, { tactic: "best", theirTactic: "line", gen: 7, theirGen: 3, mastered: 1, scout: 1, good: 1 }), "% (target ~10-20)");
console.log("1:5, excellent play, pass:", rate(N, 1000, 5000, { tactic: "best", theirTactic: "line", gen: 8, theirGen: 3, mastered: 1, scout: 1, good: 1, place: "wolfgap", att: "them" }), "% (target <8)");
console.log("2:1, you play badly (random choices, plain line vs their hammer):", rate(N, 2000, 1000, { tactic: "line", theirTactic: "hammer", gen: 1, theirGen: 5 }), "% (bigger side should still usually win, ~65-80)");
if (process.env.TAC) {
  // each of your tactics against each of theirs, equal numbers and generals, mastered, good play: win %
  const T = Object.keys(C.TACTICS), n = 300;
  console.log("\nyou \\ them".padEnd(14) + T.map(t => t.slice(0, 7).padStart(8)).join(""));
  const extra = { pass: { place: "wolfgap", att: "them" }, longbow: { att: "them", mix: [0.6, 0.3, 0.1] } };
  for (const a of T) console.log(a.padEnd(13) + T.map(t => String(rate(n, 1000, 1000, Object.assign({ tactic: a, theirTactic: t, theirTactics: [t], gen: 3, theirGen: 3, mastered: 1, good: 1 }, extra[a] || {}))).padStart(8)).join(""));
  console.log("(pass rows: defending Wolfgap; longbow rows: defending with 30% archers)");
}
