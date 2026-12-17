// v1.8.44 (Renzio: a shield with any one-handed weapon; a short sword no worse than a longsword): one-on-one fights by weapon.
// A hero with sword rank B (or SWORD=n), might 14, agility 12, reads tells well (Cunning 12), never flees.
// Each row: a starfall weapon kind, with and without a shield; columns: win % against each foe (FOES=a,b,c; AGI=n; SWORD=n).
const C = require("../content.js"); require("../events.js");
const BL = require("../engine.js"); const P = require("./play.js"); const X = BL._;
const N = +process.argv[2] || 400, RANK = +(process.env.SWORD || 3), FOES = (process.env.FOES || "knight,leg_starcrest,firstknight").split(",");
const xp = C.SWORD_XP[RANK] + 1;
function fight(kind, sh, foe, seed) {
  const s = BL.newGame({ seed, name: "T", background: C.BACKGROUNDS[0].id, start: "kess" }); P.resolvePending(s, true);
  Object.assign(s.hero.stats, { might: 14, agility: +(process.env.AGI || 12), cunning: 12 }); s.hero.weapon = 2; s.hero.armour = 2; s.hero.sword = xp; s.hero.wounds = 0; s.hero.hp = BL.maxHp(s);
  if (kind !== "plain") { const K = C.FORGE_KINDS[kind]; C.BLADES.__test = Object.assign({ name: "Test", at: "you", kind }, K); s.hero.blade = "__test"; } else s.hero.blade = null;
  s.hero.shield = sh ? 1 : 0; s.hero.useShield = !!sh;
  BL.startFight(s, X.foeFrom(s, foe, 1), { kind: "event", witnesses: false, flee: true, yield: true, done: "eventFight", data: {} }, "x");
  const f = s.pending; let n = 0;
  while (!f.over && n < 80) { n++; const i = f.intent; BL.fight(s, i === "attack" ? "parry" : i === "guard" ? "feint" : "parry"); }
  return f.over === "won";
}
const kinds = ["plain", "short", "sword1", "sword2", "great", "axe", "spear"];
console.log(`sword rank ${C.RANKS[RANK]}, ${N} fights each; parry attacks and heavies, feint guards`);
console.log("weapon".padEnd(14) + FOES.map(f => f.padStart(14)).join(""));
for (const k of kinds) for (const sh of [0, 1]) {
  if (sh && C.FORGE_KINDS[k] && C.FORGE_KINDS[k].two) continue;
  const row = FOES.map(foe => { let w = 0; for (let i = 1; i <= N; i++) if (fight(k, sh, foe, i)) w++; return (Math.round(100 * w / N) + "%").padStart(14); });
  console.log(`${k}${sh ? "+shield" : ""}`.padEnd(14) + row.join(""));
}
