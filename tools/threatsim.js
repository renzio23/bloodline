// v2.5.1: calibrates the threat ladder's strength numbers and odds (threat.js C.THR_K, C.THR_P).
// For each rung, heroes from weak to strong fight it to the end (reading tells as the smart bot does, using momentum
// techniques, never fleeing); prints shown odds against the real win rate. Usage: node tools/threatsim.js [fights per row]
const C = require("../content.js"); require("../events.js");
const BL = require("../engine.js"); require("./play.js"); const X = BL._;
const N = +process.argv[2] || 120;
const xpFor = r => r <= 0 ? 0 : C.SWORD_XP[r];
function shownOf(t) { return /reels/.test(t) ? "reel" : /guard|waits|defensive|watching|hunkers|coils|crouches behind|paces|beats its wings/i.test(t) ? "guard" : /heavy|crush|winds|high|rears|rises|lifts|arches|glow|spring|everything/i.test(t) ? "heavy" : "attack"; }
const rows = [];
for (const id of Object.keys(C.THREATS)) for (const [rank, might, weapon, armour] of [[0, 8, 0, 0], [1, 10, 1, 1], [2, 11, 1, 1], [2, 13, 2, 2], [3, 13, 2, 2], [4, 15, 3, 2], [5, 17, 3, 3]]) {
  let won = 0, shown = 0, you = 0, them = 0;
  for (let seed = 1; seed <= N; seed++) {
    const s = BL.newGame({ seed, name: "T", background: C.BACKGROUNDS[0].id, start: "kess" });
    s.pending = null; s.stack = []; s.queue = [];
    Object.assign(s.hero.stats, { might, agility: might - 1 }); s.hero.weapon = weapon; s.hero.armour = armour; s.hero.sword = xpFor(rank); s.hero.wounds = 0; s.hero.hp = BL.maxHp(s);
    const foe = BL.threatFoe(s, id); shown += BL.threatOdds(s, foe); you += BL.strength(s); them += BL.foeStrength(s, foe);
    X.H.fight(s, "thr_" + id, 1, "x", "t", { risk: 0, warned: 1 }); const f = s.pending; let n = 0;
    while (f && !f.over && n++ < 80) { const M = BL.fightMoves(s).filter(m => m.ok); const T = M.filter(x => x.tech);
      let m = { guard: "feint", reel: "strike", attack: "parry", heavy: "parry" }[shownOf(f.tell)];
      if (T.find(x => x.id === "t_finish")) m = "t_finish"; else { const w = T.find(x => x.id !== "t_read" && x.id !== "t_finish"); if (w) m = w.id; }
      BL.fight(s, m); }
    if (f && f.over === "won") won++;
  }
  rows.push({ id, rank, might, you: Math.round(you / N), them: Math.round(them / N), shown: Math.round(shown / N), real: Math.round(100 * won / N) });
}
let err = 0; for (const r of rows) { err += Math.abs(r.shown - r.real); console.log(`${r.id.padEnd(10)} ${C.RANKS[r.rank]} might ${String(r.might).padStart(2)}  you ${String(r.you).padStart(3)} them ${String(r.them).padStart(3)}  shown ${String(r.shown).padStart(3)}%  real ${String(r.real).padStart(3)}%`); }
console.log("mean miss", (err / rows.length).toFixed(1), "points");
if (process.env.DUMP) require("fs").writeFileSync(process.env.DUMP, JSON.stringify(rows));
