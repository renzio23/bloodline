/* Bloodline v2.4.0 (Bloodline 2.0, phase 5): fights you have to read.
   - Momentum: a clean read builds it (parry an attack, parry a heavy blow, feint a guard), a hard hit knocks it
     away (max 3). You spend it on techniques, so a rank gives you moves, not just numbers.
   - Techniques: Read them (D rank, 1: see their true move, free), your weapon's own move (C rank, 2), Finishing cut
     (B rank, 3, when they're below 40%). Weapons as movesets: the longsword binds, the arming sword chains feints, the
     axe hooks the guard away, the spear keeps them off, the greatsword staggers.
   - Bosses with phases: a boss (or any foe with 90+ health) changes at half health: harder blows, more heavy swings,
     and the tells lie more.
   State on the fight: f.mo (momentum), f.read (true move shown this exchange), f.phase (2 after the change),
   f.noGuard (an axe hooked their guard), f.reel (a greatsword staggered them: their next move is lost). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { rf, chance, pick, wpick } = X;
root.BLDU = 1;
C.MO_MAX = 3;
C.TECH = {
  read: { name: "Read them", cost: 1, rank: 1, desc: "See what they truly mean to do. Free." },
  sword1: { name: "Bind and cut", cost: 2, rank: 2, desc: "Catch any blow on your blade and cut back. Into a guard, a plain cut." },
  sword2: { name: "Bind and cut", cost: 2, rank: 2, desc: "Catch any blow on your blade and cut back. Into a guard, a plain cut." },
  short: { name: "Chain of feints", cost: 2, rank: 2, desc: "A feint that works against anything; deepest into a guard." },
  axe: { name: "Hook the guard", cost: 2, rank: 2, desc: "Smash a guard open, hard; and next exchange they can't guard." },
  spear: { name: "Keep them off", cost: 2, rank: 2, desc: "Back to the spear's length: hit, take nothing, reach fresh again." },
  great: { name: "Staggering blow", cost: 2, rank: 2, desc: "A huge cut. Whatever they do, they reel and lose their next move." },
  finish: { name: "Finishing cut", cost: 3, rank: 3, desc: "They're below 40%: a blow that ends it. You take half of theirs." }
};
// v2.6.3 (Renzio: "starfall weapons should have their own special moves"): carry a starfall blade and your weapon's move
// becomes its starfall form: same cost, harder, and the blade still cuts the dead at 1.5x
C.STAR_TECH = {
  sword1: { name: "Starlit bind", cost: 2, rank: 2, desc: "Bind any blow and cut back down your blade in a line of light. Even into a guard, a full cut." },
  sword2: { name: "Starlit bind", cost: 2, rank: 2, desc: "Bind any blow and cut back down your blade in a line of light. Even into a guard, a full cut." },
  short: { name: "Shadowstep", cost: 2, rank: 2, desc: "The blade seems to be in two places. Into a guard, a killing cut; against anything else, in and out untouched." },
  axe: { name: "Star-hook", cost: 2, rank: 2, desc: "Rip their guard away, hard, and barely take a blow; next exchange they can't guard." },
  spear: { name: "Falling star", cost: 2, rank: 2, desc: "From the spear's full length, a thrust like a dropped star: hit hard, take nothing, stay out of reach." },
  great: { name: "Star-cleave", cost: 2, rank: 2, desc: "Through the guard and through what's under it. They reel and lose their next move." }
};
C.WK_A = k => /^[aeiou]/.test(C.WK_NAMES[k]) ? `an ${C.WK_NAMES[k]}` : `a ${C.WK_NAMES[k]}`;
C.WK_NAMES = { sword1: "longsword", sword2: "two-handed longsword", short: "arming sword", axe: "axe", spear: "spear", great: "greatsword" };
// your weapon's kind: a starfall or forged blade's, else the steel you carry (a longsword unless you chose otherwise)
// v2.8.3: the fighting kind of any blade (for its page), whoever carries it
BL.bladeWk = b => { const B = C.BLADES[b]; if (!B) return "sword1"; return B.spear ? "spear" : B.great ? "great" : B.axe ? "axe" : B.short ? "short" : B.two ? "sword2" : (B.kind && C.TECH[B.kind] ? B.kind : "sword1"); };
BL.wkind = s => {
  const B = s.hero.blade && C.BLADES[s.hero.blade];
  if (B) return B.spear ? "spear" : B.great ? "great" : B.axe ? "axe" : B.short ? "short" : B.two ? "sword2" : (B.kind && C.TECH[B.kind] ? B.kind : "sword1");
  return C.TECH[s.hero.wk] && s.hero.wk !== "read" && s.hero.wk !== "finish" ? s.hero.wk : "sword1";
};
BL.moveKind = s => BL.twoOn && BL.twoOn(s) ? "two" : BL.wkind(s);   // v7.9.0: which special move is yours
BL.isBossFoe = foe => !!(foe && (foe.boss || foe.max >= 90));
const nameOf = f => f.foe.name.replace(/^an? /, "The ").replace(/^the /, "The ");
const tellFor = (s, f, shown) => f.foe.tells && f.foe.tells[shown] ? f.foe.tells[shown] : pick(s, C.TELLS[shown]).replace("{n}", nameOf(f));
// a new move for them, by our own weights (second phase, a hooked guard)
function reroll(s, f, w) {
  f.intent = wpick(s, w); let shown = f.intent;
  const dec = f.foe.deceit * (1 - s.hero.stats.cunning / 30) * (X.has(s, "paranoid") ? 0.5 : 1);
  if (chance(s, dec)) shown = pick(s, ["attack", "heavy", "guard"].filter(x => x !== f.intent));
  f.tell = tellFor(s, f, shown);
}
const W2 = [["attack", 0.4], ["heavy", 0.45], ["guard", 0.15]], NOGUARD = [["attack", 0.75], ["heavy", 0.25]];
// after any exchange that didn't end it: the boss's second phase, a hooked guard, a stagger
function afterIntent(s, f) {
  f.read = 0;
  if (f.over) return;
  if (f.reel) { f.reel = 0; f.intent = "reel"; f.tell = `${nameOf(f)} reels, wide open.`; return; }
  if (f.phase === 2) reroll(s, f, f.noGuard ? NOGUARD : W2);
  else if (f.noGuard && f.intent === "guard") reroll(s, f, NOGUARD);
  f.noGuard = 0;
}
function checkPhase(s, f) {
  if (f.over || f.phase || !BL.isBossFoe(f.foe) || f.foe.hp > f.foe.max / 2) return;
  f.phase = 2; f.foe.deceit = Math.min(0.6, (f.foe.deceit || 0) + 0.15); f.foe.atk *= 1.1;
  f.log.push(`${nameOf(f)} changes. No more testing you: the blows come harder, and the tells lie more.`);
}
const armour = s => [0, 1.5, 3, 4.5, 5.25][s.hero.armour] * (BL.swordRank(s) >= 3 ? 1.25 : 1);
function blowOf(s, f, i) {   // what their move would do to you, as the engine reckons it
  if (i !== "attack" && i !== "heavy") return 0;
  const KB = (s.hero.blade && C.BLADES[s.hero.blade]) || {}, SH = BL.shieldOn ? BL.shieldOn(s) : !!KB.shield;
  const reach = (f.ex || 0) <= 2 ? 1.25 : 0.9, fa = f.foe.spear ? f.foe.atk * reach : f.foe.atk;
  const x = fa * (i === "heavy" ? 1.8 : 1) * rf(s, 0.85, 1.15);
  return Math.max(1, x - armour(s)) * (BL.buildTaken ? BL.buildTaken(s) : 1) * (SH && C.SHIELD ? C.SHIELD.take : BL.twoOn && BL.twoOn(s) ? C.TWO.take : 1);
}
const gainMo = (s, f, n) => { f.mo = Math.max(0, Math.min(C.MO_MAX, (f.mo || 0) + n)); };

const starOn = s => !!(s.hero.blade && C.BLADES[s.hero.blade] || BL.twoOn && BL.twoOn(s) && BL.offHand(s).star);
// v3.3.4 (Renzio: "if I keep parrying I kill them before my momentum is ever enough for a special move"): a trained sword comes
// in ready (1 at C rank and up), catching a heavy blow is worth 2, and a parry cuts back a little less (engine.js)
const moStart = (s, f) => { if (f.mo == null) f.mo = BL.swordRank(s) >= 2 ? 1 : 0; };
BL.techMoves = function (s) {
  const f = s.pending; if (!f || f.type !== "fight" || f.over) return []; moStart(s, f);
  const R = BL.swordRank(s), mo = f.mo || 0, out = [], wk = BL.moveKind(s);
  const add = (id, T, extra) => out.push({ id: "t_" + id, name: `${T.name} · ${T.cost}◆`, desc: T.desc, ok: mo >= T.cost && (extra == null || extra), tech: 1 });
  if (R >= C.TECH.read.rank && !f.read && f.intent !== "reel") add("read", C.TECH.read);
  if (R >= C.TECH[wk].rank) add(wk, (starOn(s) && C.STAR_TECH[wk]) || C.TECH[wk]);
  if (R >= C.TECH.finish.rank && f.foe.hp <= f.foe.max * 0.4) add("finish", C.TECH.finish);
  return out;
};
const _fm = BL.fightMoves;
BL.fightMoves = function (s) {
  const M = _fm.apply(this, arguments), T = BL.techMoves(s);
  if (!T.length) return M;
  const at = M.findIndex(m => m.id === "spell" || m.id === "fire" || m.id === "summon" || m.id === "front" || m.id === "side" || m.id === "flee" || m.id === "yield");
  M.splice(at < 0 ? M.length : at, 0, ...T); return M;
};

// one exchange done here (a technique, or any blow into a reeling foe)
function exchange(s, f, dealt, taken, line) {
  const foe = f.foe;
  if (dealt) dealt = Math.max(1, dealt - foe.def * 0.5);
  if (f.allies && f.allies.hp > 0) { const ad = f.allies.dmg * rf(s, 0.85, 1.15) * (f.stance !== "side" ? 0.6 : 1); dealt += ad; line += ` Your dead hack at them (${Math.round(ad)}).`; }
  foe.hp = Math.max(0, foe.hp - dealt); s.hero.hp = Math.max(0, s.hero.hp - taken);
  f.turn++; f.ex = (f.ex || 0) + 1;
  f.log.push(`${line}${dealt ? ` You deal ${Math.round(dealt)}.` : ""}${taken ? ` You take ${Math.round(taken)}.` : ""}`);
  if (foe.hp <= 0) return X.endFight(s, f, "won");
  if (s.hero.hp <= 0) return X.endFight(s, f, "lost", taken);
  checkPhase(s, f);
  X.nextIntent(s, f); afterIntent(s, f);
}
const pow = (s, f) => { const KB = (s.hero.blade && C.BLADES[s.hero.blade]) || {}; return BL.swordPow(s) * rf(s, 0.85, 1.15) * (s.hero.blade && f.foe.undead && !KB.tainted ? 1.5 : 1); };

const _fi = BL.fight;
BL.fight = function (s, move, arg) {
  const f = s.pending;
  if (!f || f.type !== "fight" || f.over) return _fi.apply(this, arguments);
  const i = f.intent;
  // a technique
  if (/^t_/.test(move)) {
    const k = move.slice(2), T = C.TECH[k], M = BL.techMoves(s).find(m => m.id === move);
    if (!T || !M || !M.ok) return;
    f.mo -= T.cost;
    if (k === "read") { f.read = 1; f.tell = `You read them: ${i === "attack" ? "an attack is coming" : i === "heavy" ? "a heavy blow is coming" : "they mean to guard"}.`; f.log.push("You stop, and watch their feet and shoulders. You see it."); return; }
    const P = pow(s, f), b = blowOf(s, f, i);
    if (k === "two") { const o = BL.offHand(s), me = BL.swordAt(s, BL.inHand(s)), nm = w => w.n || (w.g > 3 ? "the starfall blade" : "your sword"), st = starOn(s) ? 1.12 : 1, L = i === "guard" ? `${nm(me)} pulls their guard high, and ${o.n || "the other one"} goes in under it.` : `${nm(me)} takes theirs, and ${o.n || "the other one"} doesn't wait.`;
      return exchange(s, f, P * st * (i === "guard" ? C.TWO.deep : C.TWO.cut), i === "heavy" ? b * C.TWO.through : 0, L.replace(/^./, c => c.toUpperCase())); }
    if (starOn(s) && C.STAR_TECH[k]) {   // v2.6.3: the starfall forms
      const nm = C.BLADES[s.hero.blade].name;
      if (k === "sword1" || k === "sword2") return exchange(s, f, P * (i === "guard" ? 1.3 : 1.6), 0, `${nm} binds their blade and runs down it like light down water.`);
      if (k === "short") return exchange(s, f, P * (i === "guard" ? 3.0 : 1.3), 0, `${nm} is there, then it isn't, then it's in them.`);
      if (k === "axe") { f.noGuard = 1; return exchange(s, f, P * (i === "guard" ? 2.4 : 1.4), i === "guard" ? 0 : b * 0.1, `${nm} tears their guard away like a door off its hinges.`); }
      if (k === "spear") { f.ex = -1; return exchange(s, f, P * 1.2, 0, `${nm} comes down from its full length like a falling star. They never get close.`); }
      if (k === "great") { f.reel = 1; return exchange(s, f, P * 2.0, i === "guard" ? 0 : b * 0.4, `${nm} goes through their guard and through what was under it.`); }
    }
    if (k === "sword1" || k === "sword2") return i === "guard" ? exchange(s, f, P * 0.8, 0, "They guard; your blade finds the gap anyway.") : exchange(s, f, P * 1.3, 0, "You bind their blade on yours and cut back down it.");
    if (k === "short") return i === "guard" ? exchange(s, f, P * 2.4, 0, "Feint, feint, and in: their guard is everywhere but where you cut.") : exchange(s, f, P * (i === "heavy" ? 1.1 : 1.0), i === "attack" ? b * 0.3 : 0, "Your feints pull them off line; you're inside before they know it.");
    if (k === "axe") { f.noGuard = 1; return exchange(s, f, P * (i === "guard" ? 2.0 : 1.2), i === "guard" ? 0 : b * 0.25, "Your axe hooks their guard and rips it wide. They won't block the next one."); }
    if (k === "spear") { f.ex = -1; return exchange(s, f, P * 0.8, 0, "You give ground to the spear's length and stab as they come on. They can't reach you."); }
    if (k === "great") { f.reel = 1; return exchange(s, f, P * 1.5, i === "guard" ? 0 : b * 0.8, "A blow like a falling tree. Whatever they meant to do, they stagger."); }
    if (k === "finish") return exchange(s, f, P * 2.5, b * 0.5, "You see the opening you've been making all fight, and take it.");
    return;
  }
  // a reeling foe does nothing this exchange
  if (i === "reel" && (move === "strike" || move === "parry" || move === "feint")) {
    const P = pow(s, f);
    if (move === "strike") { gainMo(s, f, 1); return exchange(s, f, P * 1.3, 0, "You cut into them while they reel."); }
    if (move === "feint") return exchange(s, f, P * 0.8, 0, "You feint at a foe who can't answer it, then cut.");
    return exchange(s, f, 0, 0, "You wait on your guard while they find their feet.");
  }
  if (i === "reel") f.intent = "guard";   // magic, fire, the dead: they can't hurt you while they reel
  moStart(s, f); const hp0 = s.hero.hp, mo0 = f.mo || 0, t0 = f.turn;
  const r = _fi.apply(this, arguments);
  if (f.over || s.pending !== f) return r;
  if (move === "strike" || move === "parry" || move === "feint") {
    if ((move === "parry" && (i === "attack" || i === "heavy")) || (move === "feint" && i === "guard")) gainMo(s, f, move === "parry" && i === "heavy" || move === "feint" && BL.twoOn && BL.twoOn(s) ? 2 : 1);
    if (hp0 - s.hero.hp >= BL.maxHp(s) * 0.12) gainMo(s, f, -1);
    if ((f.mo || 0) > mo0) f.log[f.log.length - 1] += " ◆";
  }
  if (f.turn !== t0) { checkPhase(s, f); afterIntent(s, f); }
  return r;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;   // v2.4.1
})(typeof window !== "undefined" ? window : globalThis);
