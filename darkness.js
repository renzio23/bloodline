/* Bloodline v0.5 part 1: the darkness. The monster lands beyond the Teeth and their raids, legendary beasts and
   fossils you can dig up and raise, the Fire art, and the old evil (working name: the Gloam), which comes in the
   second to fourth generation. Saving the realm from it is the last road to the throne.
   Extends the engine like court.js, intrigue.js and dynasty.js do. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
root.BLDK = 1;
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id).name.replace(/^the /, "The ");
const HN = h => C.HOUSES[h].name;

/* ================= data ================= */
C.SAVIOUR = 120;   // v5.5.0: what it takes to be offered the crown for it: most of a war, about ten battles won (was 30, when battles won counted for nothing)
C.DARK_NAME = "the Gloam";   // working name; Renzio may rename it
C.WILDLANDS = {
  fangwood: { name: "the Fangwood", terrain: "forest", danger: 1, beast: "fangmother", desc: "Pines so old the light gives up halfway down. The wolves here are the size of horses, and one of them is older than your house." },
  ashreach: { name: "the Ashen Reach", terrain: "plains", danger: 2, fossil: 1, desc: "A grey plain where nothing grows. The bones of things bigger than castles stick up out of the ash, and there's a ring of burnt stones nobody built." },
  sorrowmere: { name: "the Sorrowmere", terrain: "marsh", danger: 2, beast: "mereserpent", desc: "A black lake under the mountains. Fishermen don't go out on it. The ones who did are still out there, under the water." },
  whitespires: { name: "the White Spires", terrain: "pass", danger: 3, beast: "spirewalker", desc: "Peaks of ice at the top of the world. In winter something walks between them, taller than their shadows." }
};
for (const k in C.WILDLANDS) { const W = C.WILDLANDS[k]; C.PLACES[k] = { name: W.name, kind: "The Wilds", terrain: W.terrain, desc: W.desc, wild: 1 }; }
// legendary beasts of the Wilds: found only by going there (or sending adventurers)
Object.assign(C.CREATURES, {
  fangmother: { name: "the Old Mother of the Fangwood", place: "fangwood", hp: 130, atk: 16, def: 2, rank: 3, dom: 30, power: 50, reward: 80, renown: 14, raised: "the Old Mother", wild: 1, legend: 1,
    tells: { attack: "The great wolf snaps, fast as a dog half her size.", heavy: "The Old Mother drops her head and gathers herself to spring.", guard: "She circles, grey and patient, out of reach." } },
  mereserpent: { name: "the Serpent of the Sorrowmere", place: "sorrowmere", hp: 200, atk: 21, def: 4, rank: 4, dom: 70, power: 105, reward: 130, renown: 22, deceit: 0.2, raised: "the Sorrowmere Serpent", wild: 1, legend: 1,
    tells: { attack: "The serpent strikes out of the black water.", heavy: "The serpent rears up, its whole length coming out of the lake.", guard: "The serpent sinks until only its eyes show." } },
  spirewalker: { name: "the Spirewalker", place: "whitespires", hp: 260, atk: 26, def: 5, rank: 4, dom: 100, power: 150, reward: 180, renown: 30, deceit: 0.25, raised: "the Spirewalker", wild: 1, legend: 1,
    tells: { attack: "A fist of blue ice comes down at you.", heavy: "The Spirewalker raises both arms, and the wind screams.", guard: "It stands still as a peak, and frost runs over its skin." } }
});
// fossils: ancient bones from the Ashen Reach. Dug up, then raised (they have no hunt and no lair)
C.FOSSILS = {
  hornback: { name: "Hornback bones", raised: "the Hornback", rank: 2, dom: 35, power: 55, mana: 30, desc: "A beast like a walking wall, with a crest of horns. Old as the mountains." },
  tusker: { name: "the bones of a tusked giant", raised: "the Old Tusker", rank: 3, dom: 55, power: 85, mana: 40, desc: "Tusks longer than a lance. It must have shaken the ground." },
  ashdrake: { name: "the skull of an ash drake", raised: "the Ash Drake", rank: 4, dom: 90, power: 150, mana: 60, desc: "Wings of bone forty paces wide. Whatever burned the Reach, this may have been there." }
};
for (const k in C.FOSSILS) { const F = C.FOSSILS[k]; C.CREATURES[k] = { name: F.name, hp: 1, atk: 0, def: 0, rank: F.rank, dom: F.dom, power: F.power, reward: 0, renown: 0, raised: F.raised, fossil: 1 }; }
Object.assign(C.SUMMON_MANA, { fangmother: 10, mereserpent: 20, spirewalker: 26, hornback: 9, tusker: 14, ashdrake: 24 });
Object.assign(C.UNITS, {
  wildbeasts: { name: "Beasts of the Wilds", plural: "beasts", cls: "cav", power: 1.4, hire: 0, wage: 0, min: 0 },
  gloamed: { name: "The Gloamed", plural: "gloamed", cls: "inf", power: 1.1, hire: 0, wage: 0, min: 0 },
  horrors: { name: "Horrors", plural: "horrors", cls: "cav", power: 2.6, hire: 0, wage: 0, min: 0 }
});
Object.assign(C.FOES, {
  wildalpha: { name: "a wolf as big as a horse", hp: 50, atk: 11, def: 1 },
  gloamcaptain: { name: "a Gloam-captain", hp: 75, atk: 15, def: 3, undead: 1, deceit: 0.2 }
});
X.ENEMY.beasts = { mix: [["wildbeasts", 1]], tactics: ["line"], pay: 3, champ: "wildalpha" };
X.ENEMY.gloam = { mix: [["gloamed", 0.88], ["horrors", 0.12]], tactics: ["line", "hammer"], pay: 0, champ: "gloamcaptain" };
C.TROUBLES.beasts = { name: "Beasts from the Wilds", text: "Things out of the Wilds are taking sheep and shepherds around {h}.", enemy: "beasts", size: [0.12, 0.3], cut: 0.3 };
C.NORTH = ["kess", "winter"];
// the Fire art: found at the burnt ring in the Ashen Reach (or in the Glass Watchtower)
C.FIRE_XP = [0, 100, 300, 700];
C.FIRE = [
  { rank: "E", name: "Kindle", mana: 5, desc: "Fire from your hand in a fight. It burns through guards, and the dead and the Gloamed burn twice as well." },
  { rank: "D", name: "Firestorm", mana: 18, desc: "In battle, fire falls on their line: men die, the rest lose heart. Double against the Gloam. Doesn't use the round." },
  { rank: "C", name: "Wall of flame", mana: 25, desc: "Burn the approaches when the Gloam comes for your holdings: a better chance they hold." },
  { rank: "B", name: "The pyre", mana: 40, desc: "Burn the Gloamed out of a fallen holding and take it back, without a battle." }
];
C.GLOAM_SIGNS = [
  "Traders from beyond the Teeth stop coming. The last one says the villages up there are empty: doors open, fires cold.",
  "The snow comes early in the north and stays late. The Garrows write to every house: something is moving in the Wilds, and the beasts are running from it.",
  "A man walks out of the Teeth into Wolfgap with no eyes, and says one word before he dies. Nobody agrees on what it was.",
  "Your dead are restless. At night the Hollow pulls north, like a tide."
];

/* v1.8.11 (Renzio: "no ending, a continuous progression like BitLife"): the Gloam never dies. It comes in tides: break one
   and it ebbs for a generation or so, then rises again, bigger, and each tide is its own kind. Between tides the realm forgets. */
C.TIDES = {
  grey:    { name: "the grey tide", host: 1, come: "a grey host with no banners and no fires", note: "The first and plainest: it walks down out of the north and takes what it touches." },
  winter:  { name: "the winter tide", host: 1.2, cold: 1, come: "a host that walks inside a blizzard that never ends", note: "Bigger. In winter the cold kills your men in the north while it lasts." },
  drowned: { name: "the drowned tide", host: 1.1, south: 1, come: "a host that rises out of the fens and walks up the rivers, dripping and silent", note: "It comes from the south and the rivers, not the Teeth." },
  plague:  { name: "the restless tide", host: 0.8, anywhere: 1, grow: 1.6, come: "the dead getting up out of every churchyard at once", note: "Smaller, but everywhere at once, and it grows fast." },
  kin:     { name: "the tide of your blood", host: 1.15, turn: 2, kin: 1, come: "a host with your own dead at its head", note: "Your ancestors walk in it. It pulls on your dead twice as hard." }
};
BL.tideOf = s => C.TIDES[(s.dark && s.dark.kind) || "grey"] || C.TIDES.grey;
const TIDE_NO = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
BL.tideNo = n => TIDE_NO[n] || `${n + 1}th`;
function nextKind(s) {
  const D = s.dark; if (!D.tide) return "grey";
  const k = Object.keys(C.TIDES).filter(x => x !== "grey" && x !== D.last && (!C.TIDES[x].kin || (s.dyn && s.dyn.gen >= 2 && (s.dyn.rulers || []).some(r => r.to))));
  return k.length ? pick(s, k) : "winter";
}
BL.nextTide = nextKind;
function kinName(s) { const R = (s.dyn && s.dyn.rulers || []).filter(r => r.to); return R.length ? R[0].name : "the first of your line"; }
BL.tideKin = kinName;

/* ================= state ================= */
function initDark(s) {
  if (!s.dark) s.dark = { pressure: 8, watch: 0, scouted: {}, bones: [], digs: 0, signs: 0, gen: chance(s, 0.65) ? 1 : 2, at: null, tide: 0, kind: null, come: 0, host: 0, fallen: [], warden: 0, credit: 0, council: 0, broken: 0, lost: 0, st: { raids: 0, battles: 0, won: 0, turned: 0, retaken: 0 }, log: [] };
  if (s.hero.fire == null) s.hero.fire = -1;
  const D = s.dark; if (D.tide == null) D.tide = 0;
  // an old save where the Gloam was broken for good: it ebbs instead, and rises again
  if (D.broken && !D.lost && !(s.queue || []).some(q => /^gloam_broken/.test(q)) && !(s.pending && s.pending.id === "gloam_broken") && !(s.stack || []).some(p => p && p.id === "gloam_broken")) ebb(s, 1);
}
// v1.8.11: a broken tide ebbs. The next one comes in 10 to 22 years
function ebb(s, old) {
  if (BL.nthEbb) BL.nthEbb(s);
  const D = s.dark; D.tide = (D.tide || 0) + 1; D.last = D.kind || "grey"; D.kind = null;
  D.broken = 0; D.come = 0; D.host = 0; D.host0 = 0; D.share = 0; D.council = 0; D.turnWarned = 0; D.credit = Math.round((D.credit || 0) * 0.3);
  D.quiet = s.turn; D.at = s.turn + (old ? ri(s, 16, 60) : ri(s, 40, 88)); D.risen = 0; D.grumble = 0; D.brink = 0; D.lost = 0;
}
BL.gloamEbb = ebb;
// v6.0.0: whose war it was. Battles won, and the share of the host you broke yourself: counting battles alone, whoever brought the realm together and won in two years was never offered its crown
BL.northPart = s => (s.dark.credit || 0) + Math.round(C.SAVIOUR * 1.35 * Math.min(1, s.dark.share || 0));
BL.initDark = initDark;
const _ic = BL.initCrown;
BL.initCrown = function (s) { if (_ic) _ic(s); initDark(s); };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); initDark(s); };
const dlog = (s, t) => { s.dark.log.unshift({ t, d: BL.date(s) }); if (s.dark.log.length > 12) s.dark.log.pop(); };
BL.gloamActive = s => !!(s.dark && s.dark.come && !s.dark.broken && !s.dark.lost);
BL.isFallen = (s, id) => !!(s.dark && s.dark.fallen.includes(id));

/* ================= the Wilds ================= */
BL.raidChance = function (s) {
  const D = s.dark; const watch = D.watch / (D.watch + 150);
  return clamp((0.003 + D.pressure / 5000) * (1 - watch * 0.7), 0.001, 0.025);
};
function wildsSeason(s) {
  const D = s.dark;
  D.pressure = clamp(D.pressure + 0.4 + D.signs * 0.35 + (BL.gloamActive(s) ? 2 : 0) - D.watch / 400, 0, 100);
  if (s.title >= 4 && s.realm) {
    for (const id of BL.mineAll(s)) {
      const r = s.realm.hold[id]; if (r.trouble || BL.isFallen(s, id) || !C.NORTH.includes(HD(id).prov)) continue;
      if (chance(s, BL.raidChance(s))) { D.st.raids++; BL.startTrouble(s, id, "beasts"); break; }
    }
  }
  // the dead on watch on the Teeth
  if (D.watch > 0) {
    if (BL.gloamActive(s)) { const lost = Math.ceil(D.watch * rf(s, 0.03, 0.08)); D.watch -= lost; }
    if (chance(s, 0.03) && !(s.crown && s.crown.revealed)) say(s, `A shepherd on the Teeth saw your dead walking the ridge at dusk. ${gain(s, { suspicion: 3 })}.`);
  }
}
// v1.8.11: the low tide. Between tides, small grey bands still come down on the north (on any of your lands after a restless tide)
C.TROUBLES.greyband = { name: "A grey band", text: "A band of the Gloamed, left over from the last tide, is walking the roads around {h}. The villages are emptying.", enemy: "gloam", size: [0.1, 0.25], cut: 0.35 };
function lowTide(s) {
  const D = s.dark; if (!D.tide || BL.gloamActive(s) || s.title < 4 || !s.realm) return;
  const p = clamp(0.012 + D.tide * 0.004 - D.watch / 20000, 0.004, 0.03) * (BL.sovHas && BL.sovHas(s, "greyherald") ? 0.5 : 1), wide = D.last === "plague";
  for (const id of BL.mineAll(s)) { const r = s.realm.hold[id]; if (r.trouble || BL.isFallen(s, id) || (!wide && !C.NORTH.includes(HD(id).prov))) continue;
    if (chance(s, p)) { D.st.bands = (D.st.bands || 0) + 1; BL.startTrouble(s, id, "greyband"); break; } }
}
// the Hollow counts the dead on watch
const _hu = BL.hollowUsed;
BL.hollowUsed = s => _hu(s) + (s.dark ? s.dark.watch : 0);
BL.postWatch = function (s, n) {
  initDark(s); n = Math.round(n);
  if (n > 0) { n = Math.min(n, s.hollow.skeleton); if (!n) return "No skeletons to send."; s.hollow.skeleton -= n; s.dark.watch += n; return `${fmt(n)} of your dead climb into the Teeth by night to watch the passes. Fewer raids; the Wilds press less.`; }
  const back = Math.min(-n, s.dark.watch); s.dark.watch -= back; s.hollow.skeleton += back; return `${fmt(back)} of your dead come down from the Teeth.`;
};
// ride into the Wilds yourself
BL.wildsOdds = (s, land) => clamp(0.75 - C.WILDLANDS[land].danger * 0.12 + BL.swordRank(s) * 0.04 + s.hero.stats.cunning * 0.01, 0.2, 0.92);
X.ACT.wilds = function (s, o) {
  initDark(s); const land = C.WILDLANDS[o.land] ? o.land : "fangwood", W = C.WILDLANDS[land], D = s.dark;
  const ok = chance(s, BL.wildsOdds(s, land)), out = [];
  D.scouted[land] = (D.scouted[land] || 0) + 1;
  out.push(`You rode into ${W.name} for a season.`);
  if (!ok) { const dmg = Math.round(BL.maxHp(s) * rf(s, 0.2, 0.45)); s.hero.hp = Math.max(1, s.hero.hp - dmg); if (chance(s, 0.25)) s.hero.wounds = Math.min(3, (s.hero.wounds || 0) + 1); out.push(`It nearly killed you: −${dmg} health. You came back with little.`); }
  else {
    D.pressure = Math.max(0, D.pressure - 10 - W.danger * 3);
    out.push(`You broke up what was gathering there. The Wilds press less on your lands. ${gain(s, { renown: 2 + W.danger, gold: ri(s, 20, 60) * W.danger })}.`);
    if (W.beast && !s.lairs[W.beast]) { s.lairs[W.beast] = 1; out.push(`And you found where ${C.CREATURES[W.beast].name} lairs. It's a hunt now.`); }
    if (W.fossil) {
      if (!D.bed) { D.bed = 1; out.push("Huge bones stick out of the ash everywhere. You could dig them up: men by day, or your dead by night."); }
      if (!D.ring && D.scouted[land] >= 1) { D.ring = 1; if (s.origin && s.hero.fire < 0) s.queue.push("fire_found:ring"); else out.push("A ring of burnt stones stands in the middle of the Reach. Nothing grows inside it."); }
    }
    if (D.come || D.signs >= 2) out.push(chance(s, 0.5) ? "Further north, the sky is the wrong colour." : "Tracks everywhere, all going south.");
  }
  say(s, out.join(" "));
};
if (C.ALIBI) { C.ALIBI.wilds = 0.7; C.ALIBI.dig = 0.6; C.ALIBI.train_fire = 0.9; C.ALIBI.gloam = 1; }
// dig for fossils in the Ashen Reach
X.ACT.dig = function (s, o) {
  initDark(s); const D = s.dark, dead = !!o.dead;
  if (dead) { if (s.hero.mana < 15 || !s.hollow.skeleton) { say(s, "You need 15 mana and some skeletons to dig by night."); return; } s.hero.mana -= 15; }
  else if (BL.men(s) < 40 || s.gold < 60) { say(s, "You need 40 men and 60 gold to dig."); return; } else s.gold -= 60;
  D.digs++;
  const p = dead ? 0.6 : 0.45;
  if (!chance(s, p)) { say(s, `A season of digging in the ash${dead ? " by your dead" : ""}. Bones, but nothing whole.${dead ? "" : " Your men grumble."}`); return; }
  const have = D.bones.concat(s.hollow.creatures.map(c => c.key));
  const pool = Object.keys(C.FOSSILS).filter(k => !have.includes(k) || chance(s, 0.2));
  const k = pool.length ? (chance(s, 0.55) ? pool[0] : pick(s, pool)) : "hornback";
  D.bones.push(k);
  let t = `They found ${C.FOSSILS[k].name}, whole. ${C.FOSSILS[k].desc}`;
  if (!dead && chance(s, 0.35) && !(s.crown && s.crown.revealed)) t += ` Talk spreads about the lord who digs up monsters. ${gain(s, { suspicion: 3 })}.`;
  chron(s, `Dug ${C.FOSSILS[k].name} out of the Ashen Reach.`); say(s, t);
};
BL.raiseFossil = function (s, i) {
  initDark(s); const D = s.dark, k = D.bones[i]; if (!k) return "";
  const F = C.FOSSILS[k], room = BL.dominion(s) - BL.hollowUsed(s);
  if (!s.origin) return "You have no art to raise them.";
  if (BL.artRank(s) < F.rank) return `Needs ${C.RANKS[F.rank]} rank necromancy.`;
  if (room < F.dom) return `Needs ${F.dom} free dominion (you have ${room}).`;
  if (s.hero.mana < F.mana) return `Needs ${F.mana} mana.`;
  s.hero.mana -= F.mana; D.bones.splice(i, 1);
  s.hollow.creatures.push({ key: k, name: F.raised }); X.addNecro(s, 40 * F.rank);
  sys(s, `[SYSTEM] Raised ${F.raised}.`); chron(s, `Raised ${F.raised} from bones older than the kingdom.`, true);
  return `The bones knit, and something that hasn't moved in ten thousand years stands up for you: ${F.raised}.`;
};

/* ================= the Fire art ================= */
BL.fireRank = s => !s.origin || s.hero.fire == null || s.hero.fire < 0 ? -1 : Math.min(C.FIRE_XP.filter(x => s.hero.fire >= x).length - 1, Math.max(0, Math.floor((s.hero.stats.arcana - 4) / 3)));
// v1.6.4: arcana needed for a Fire rank, and whether your xp is waiting on it
BL.fireArcanaFor = r => 4 + 3 * r;
BL.fireCapped = s => BL.fireRank(s) >= 0 && C.FIRE_XP.filter(x => s.hero.fire >= x).length - 1 > BL.fireRank(s);
function addFire(s, n) {
  if (BL.fireRank(s) < 0) return;
  const b = BL.fireRank(s); s.hero.fire += n; const a = BL.fireRank(s);
  if (a > b) { sys(s, `[SYSTEM] Fire: ${C.RANKS[a]} rank. ${C.FIRE[a].name}.`); s.stop = s.stop || "rank"; }
}
BL.addFire = addFire;
BL.unlockFire = function (s, from) { if (s.hero.fire >= 0) return; s.hero.fire = 0; s.dark.fireFound = 1; sys(s, "[SYSTEM] A new art: Fire. E rank, Kindle."); chron(s, `Learned the Fire art from ${from}.`, true); s.milestones.v05 = 1; };
X.ACT.train_fire = function (s) {
  const x = ri(s, 24, 38); addFire(s, x); s.hero.mana = Math.max(0, s.hero.mana - 3);
  let t = `You burned a field of stubble down to the stones, alone, at night. +${x} Fire.`;
  // v1.6.4: Fire rank is capped by arcana, so practising it also grows arcana a little, like the art does
  const st = s.hero.stats, k = chance(s, 0.7) ? "arcana" : "will";
  if (chance(s, BL.fireCapped && BL.fireCapped(s) ? 0.2 : 0.1) && st[k] < 20) { st[k]++; sys(s, `[SYSTEM] ${C.STAT_NAMES[k]} ${st[k] - 1} → ${st[k]}.`); }
  if (chance(s, 0.1) && !(s.crown && s.crown.revealed)) t += ` Someone saw the fire come from your hands. ${gain(s, { suspicion: 5 })}.`;
  say(s, t);
};
const fireSeen = (s, n) => s.crown && s.crown.revealed ? "" : ` ${gain(s, { suspicion: n })}.`;
// in a fight: Kindle
const _fm = BL.fightMoves;
BL.fightMoves = function (s) {
  const M = _fm(s), f = s.pending;
  if (f && f.type === "fight" && BL.fireRank(s) >= 0) M.splice(M.findIndex(m => m.id === "flee" || m.id === "yield") < 0 ? M.length : M.findIndex(m => m.id === "flee" || m.id === "yield"), 0, { id: "fire", name: "Kindle", desc: `Fire from your hand (${FC(s, 0)} mana). Burns through guards; the dead burn twice.${f.ctx.witnesses ? " Witnesses will see." : ""}`, ok: s.hero.mana >= 5 });
  return M;
};
const _fi = BL.fight;
BL.fight = function (s, move, arg) {
  const f = s.pending;
  if (move === "fire") {
    if (!f || f.type !== "fight" || f.over || s.hero.mana < FC(s, 0) || BL.fireRank(s) < 0) return;
    s.hero.mana -= FC(s, 0);
    const dmg = Math.round((6 + s.hero.stats.arcana * 0.6 + BL.fireRank(s) * 4) * rf(s, 0.85, 1.15) * (f.foe.undead ? 2 : 1));
    f.foe.hp = Math.max(0, f.foe.hp - dmg); addFire(s, 3);
    const taken = f.intent === "guard" ? 0 : Math.max(1, Math.round(f.foe.atk * (f.intent === "heavy" ? 1.8 : 1) * 0.7 - 2));
    s.hero.hp = Math.max(0, s.hero.hp - taken);
    let line = `Fire leaps from your hand${f.foe.undead ? " and they go up like dry thatch" : ""}. You deal ${dmg}.${taken ? ` You take ${taken}.` : ""}`;
    if (f.ctx.witnesses) line += fireSeen(s, 6); else if (f.ctx.data) f.ctx.data.shown = 1;
    f.log.push(line); f.turn++;
    if (f.foe.hp <= 0) return X.endFight(s, f, "won");
    if (s.hero.hp <= 0) return X.endFight(s, f, "lost", taken);
    return X.nextIntent(s, f);
  }
  return _fi(s, move, arg);
};
// v1.8.4 (Renzio): mastery: each rank above a spell's own makes it stronger and cheaper
const FC = (s, i) => BL.mCost ? BL.mCost(s, "fire", i, C.FIRE[i].mana) : C.FIRE[i].mana, FP = (s, i) => BL.mPow ? BL.mPow(s, "fire", i) : 1;
BL.fireCost = FC;
// in battle: Firestorm (D)
const _rc = BL.roundChoices;
BL.roundChoices = function (s) {
  const A = _rc(s), b = s.pending;
  if (b && b.type === "battle" && !b.led && !b.fire && BL.fireRank(s) >= 1) A.unshift({ id: "firestorm", name: "Call down fire", desc: `${FC(s, 1)} mana. Fire falls on their line: some die, the rest waver.${b.gloam ? " The Gloamed burn twice as well." : ""} Doesn't use the round.${s.crown && s.crown.revealed ? "" : " Everyone will see."}`, ok: s.hero.mana >= FC(s, 1) });
  return A;
};
const _br = BL.battleRound;
BL.battleRound = function (s, choice, arg) {
  const b = s.pending;
  if (choice === "firestorm") {
    if (!b || b.type !== "battle" || b.fire || BL.fireRank(s) < 1 || s.hero.mana < FC(s, 1)) return;
    s.hero.mana -= FC(s, 1); b.fire = 1;
    const frac = (0.04 + BL.fireRank(s) * 0.015 + s.hero.stats.arcana * 0.002) * (b.gloam ? 2 : 1) * FP(s, 1);
    let killed = 0; for (const u of b.them.units) { const k = Math.round(u.men * frac); u.men -= k; killed += k; }
    b.morale.them -= b.gloam ? 12 : 22; b.mom = (b.mom || 0) + 0.3; addFire(s, 8);
    b.log.push(`You raise your hands and the sky over their line catches fire. ${fmt(killed)} of them burn${b.gloam ? ", and the Gloamed burn like tallow" : ""}.${b.gloam ? "" : " The rest scream and break ranks."}`);
    if (!(s.crown && s.crown.revealed) && !b.unv) b.log.push(gain(s, { suspicion: b.gloam ? 5 : 10 }) + ".");
    return;
  }
  return _br(s, choice, arg);
};

/* ================= the Gloam ================= */
function signsSeason(s) {
  const D = s.dark, gen = s.dyn ? s.dyn.gen : 1, yrs = s.turn / 4;
  const own = !!s.gt && !D.tide, want = own ? BL.gloamSigns(s) : D.at ? 4 : gen >= D.gen ? 3 : gen >= 2 || yrs >= 30 ? 2 : yrs >= 8 && s.title >= 3 ? 1 : 0;
  if (want > D.signs && s.season === 1 && !s.queue.some(q => /^gloam_sign/.test(q))) { D.signs++; s.queue.push("gloam_sign:" + D.signs); }
  if (own) { if (!D.at && !D.come) { const at = BL.gloamDue(s); if (at != null) D.at = at; } }   // v9.0.0: in years, not in generations (years.js)
  else if (!D.at && !D.tide && gen >= D.gen && s.title >= 4 && (gen > 1 || yrs >= 12)) D.at = s.turn + ri(s, 6, 20);
  // v1.8.11: a year before a later tide, the signs
  if (D.tide && D.at && !D.come && !D.risen && s.turn >= D.at - 4) { D.risen = 1; D.kind = nextKind(s); s.queue.push("tide_rising"); }
  if (D.at && !D.come && s.turn >= D.at) { D.come = 1; D.kind = D.kind || nextKind(s); const T = BL.tideOf(s);
    const total = BL.gloamBase();   // v9.0.0: as big as the realm on the maps, whoever you are by now. It used to count your own men in (doors.js)
    D.host = Math.round((total * rf(s, 0.13, 0.18) + 1000 * Math.min(3, gen)) * T.host * (1 + 0.1 * Math.min(6, D.tide)) * (!D.tide && gen === 1 && yrs < 40 ? 0.6 : 1));   /* v1.8.11: a first tide in your own lifetime is a first stirring, smaller */ /* v0.6.5: was 0.11-0.16; v1.8.11: each tide bigger */ D.host0 = D.host; D.comeAt = s.turn; D.fallen = D.fallen || []; if (D.firstAt == null) D.firstAt = s.turn; (D.seen = D.seen || []).push(D.kind); dlog(s, `${cap(T.name)} came.`); s.queue.unshift("gloam_comes"); if (BL.gloamCame) BL.gloamCame(s); }
}
// where it strikes next: the northernmost holdings that still stand
const frontTargets = s => frontOrder(s).slice(0, 4);
function frontOrder(s) {
  const D = s.dark, all = Object.keys(s.realm.hold).filter(id => !D.fallen.includes(id)), T = BL.tideOf(s);
  if (T.anywhere) { const h = id => { let x = (D.tide + 7) * 2654435761 >>> 0; for (const ch of id) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0; return x; }; return all.filter(id => id !== "kingsreach").sort((a, b) => h(a) - h(b)); }   // the same everywhere-at-once order all tide
  return all.sort((a, b) => T.south ? HD(b).y - HD(a).y : HD(a).y - HD(b).y);
}
BL.gloamFront = s => s.dark && BL.gloamActive(s) ? frontTargets(s) : [];
function fall(s, id) {
  const D = s.dark, r = s.realm.hold[id];
  (D.fell = D.fell || []).push({ id, h: r.liege }); if (BL.onGloamFall) BL.onGloamFall(s, id);
  D.fallen.push(id); D.host += Math.round(r.levy * 0.2); D.maxFallen = Math.max(D.maxFallen || 0, D.fallen.length);
  const mine = r.liege === "you";
  r.gloamLevy = r.levy; r.levy = 0; r.gar = 0; r.trouble = null;
  if (s.realm.threats) s.realm.threats = s.realm.threats.filter(t => t.id !== id);
  if (s.siege && s.siege.target === id) s.siege = null;
  BL.news(s, `${hm(id)} has fallen to ${C.DARK_NAME}.`);
  chron(s, `${hm(id)} fell to ${C.DARK_NAME}.`, mine);
  dlog(s, `${hm(id)} fell.`);
  if (mine) { say(s, `${hm(id)} has fallen to ${C.DARK_NAME}. Its people walk with them now.`); s.stop = s.stop || "war"; for (const x of BL.sworn(s)) s.realm.hold[x].lord.op = clamp(s.realm.hold[x].lord.op - 3, 0, 100); }
  if (!D.council && D.fallen.length >= 1) { D.council = 1; if (!D.warden) s.queue.push("gloam_council"); }   // v1.8.11: a Warden who kept the Watch needn't be named again
}
BL.gloamFall = (s, id) => fall(s, id);
BL.retake = function (s, id, how) {
  const D = s.dark, r = s.realm.hold[id]; if (!D.fallen.includes(id)) return;
  D.fallen = D.fallen.filter(x => x !== id); r.levy = Math.round((r.gloamLevy || HD(id).levy) * 0.35); r.gar = r.liege === "you" ? 100 : 0;
  D.st.retaken++; D.credit += 10;
  BL.news(s, `${hm(id)} is free of ${C.DARK_NAME}${how ? ` ${how}` : ""}.`); chron(s, `Took ${hm(id)} back from ${C.DARK_NAME}.`, true); dlog(s, `${hm(id)} retaken.`);
  for (const h in C.HOUSES) if (s.realm.houses[h]) s.realm.houses[h].op = clamp(s.realm.houses[h].op + (r.liege === h ? 15 : 3), -100, 100);
};
const bread = (s, id) => BL.nthBread ? BL.nthBread(s, id) : 1;   // v5.5.0: a keep that was made ready
function gloamSeason(s) {
  const D = s.dark, R = s.realm;
  // it grows: the dead of the fallen, and the dead it takes from you
  const T = BL.tideOf(s);
  D.host += Math.round((250 + D.host * 0.01 + D.fallen.length * 70) * (T.grow || 1) * (BL.nthGrow ? BL.nthGrow(s) : 1));
  if (T.cold && s.season === 3 && !(BL.sovHas && BL.sovHas(s, "shepherd"))) { let lost = 0; for (const c of s.companies) if (c.men > 0 && !c.away) { const n = Math.floor(c.men * rf(s, 0.01, 0.03)); c.men -= n; lost += n; } if (lost) say(s, `The winter tide's cold reached your camps: ${fmt(lost)} men lost to frost.`); }
  if (s.origin && s.hollow.skeleton > 0 && BL.artRank(s) < 3) {
    const n = Math.round(s.hollow.skeleton * (0.04 - BL.artRank(s) * 0.01) * (T.turn || 1)); if (n > 0) { s.hollow.skeleton -= n; D.host += n; D.st.turned += n; if (!D.turnWarned) { D.turnWarned = 1; s.queue.push("gloam_turns"); } }
  }
  // the realm fights it with or without you
  const realmStr = Object.keys(R.hold).reduce((a, id) => a + (R.hold[id].liege === "you" && !R.hold[id].lord ? 0 : R.hold[id].levy), 0);   // every lord fights for his own walls
  D.host -= Math.round(realmStr * 0.0018 * (D.warden || D.led ? 1.3 : 1) * (BL.nthFight ? BL.nthFight(s) : 1));   // v5.5.0: lords who believe in it fight harder
  if (D.watch > 0) D.host -= Math.round(D.watch * 0.5);
  if (D.host <= 0) { D.host = 0; D.broken = 1; D.brokeAt = s.turn; s.queue.unshift("gloam_broken"); return; }
  // it strikes
  const adv = clamp(0.4 + D.host / 80000 - D.watch / 2000, 0.15, 0.8) * (BL.nthSlow ? BL.nthSlow(s) : 1);
  if (chance(s, adv)) {
    const T = frontTargets(s); if (!T.length) return;
    // v6.0.0: it makes up its mind a season ahead, so there's something to find out, and somewhere to stand
    const id = D.next && T.slice(0, 3).includes(D.next) ? D.next : pick(s, T.slice(0, 3)), W = [id, ...(D.also || []).filter(x => x !== id && !D.fallen.includes(x))].slice(0, BL.doorsAt(s)), n = W.length, sh = C.DOORS.share[n], you = W.filter(x => R.hold[x].liege === "you"); D.next = null; D.also = null;
    // v9.0.0: at more than one door on the same night, a part of it at each (doors.js)
    if (you.length && !s.queue.some(q => /^gloam_(assault|doors|who)/.test(q))) s.queue.unshift(you.length > 1 ? "gloam_doors:" + you.join(":") : "gloam_assault:" + you[0]);
    for (const id of W) if (R.hold[id].liege !== "you") { const r = R.hold[id];
      const def = (Math.max(r.levy, 200) + (BL.gcAt ? BL.gcAt(s, id) : 0)) * 0.55 * (1 + BL.wallsOf(s, id) * 0.3), att = D.host * rf(s, 0.12, 0.3) * bread(s, id) * sh;
      if (att > def) { fall(s, id); if (BL.gcMark) BL.gcMark(s, id, 0); } else { D.host -= Math.round(att * 0.25 / (n * sh)); const w = BL.gcMark ? BL.gcMark(s, id, 1) : ""; BL.news(s, `${hm(id)} threw back ${C.DARK_NAME}.${w}`); if (w) dlog(s, `${hm(id)} held.${w}`); }
    }
  }
  if (!D.next) { const T = frontTargets(s).slice(0, 3); D.next = T.length ? pick(s, T) : null; D.also = D.next ? BL.doorsNext(s, frontOrder(s), D.next) : null; }
  // overrun (v2.8.22, Renzio's pick: survivable; the realm breaks, the house goes on)
  if (D.fallen.includes("kingsreach") || D.fallen.length >= 14) { D.lost = 1; s.queue.unshift("gloam_overrun"); return; }
  // v2.8.22: a clear warning first, once a tide: Kingsreach is in its path, or 9 of 14 have fallen
  if (!D.brink && (D.fallen.length >= 9 || frontTargets(s).slice(0, 3).includes("kingsreach"))) { D.brink = 1; s.queue.push("gloam_brink"); }
}
// your battles against it
BL.gloamArmy = function (s, share) {
  const D = s.dark, men = Math.max(400, Math.round(D.host * (share || rf(s, 0.2, 0.32))));
  const e = X.enemyArmy(s, "gloam", men); e.gen = clamp(4 + Math.floor(D.host / 15000), 4, 8); return e;
};
function gloamAllies(s, at) {
  const B = BL.callBanners(s, false), D = s.dark;
  if (BL.gcUnits) B.units.push(...BL.gcUnits(s, at));   // v6.0.0: whoever said they'd be here, and is
  for (const h in C.HOUSES) {   // v5.5.0: a Warden is sent levies by everyone, more by those who believe in it; without the office, only believers come
    const W = s.realm.houses[h]; if (!W || W.war || W.op < -10 || BL.crownHouse(s, h) && s.title < 6 && W.op < 20 || !D.warden && BL.belief(s, h) < 2 || BL.gcSpoken && BL.gcSpoken(s, h)) continue;
    const n = Math.round(BL.houseStrength(s, h) * BL.nthLevy(s, h)); if (n > 50) B.units.push({ name: `House ${HN(h)}`, type: "host", men: n, q: C.HOUSES[h].q || 1, from: C.HOUSES[h].seat, turn: 0 });
  }
  // v6.0.0: a house that knelt rides under your banner. A lord of theirs who wouldn't come for you still sends what his house would
  // have sent as your neighbour, if it believes in this (or you're Warden): kneeling to you can't make a believer stay at home.
  for (const h of BL.voices(s)) if (BL.houseSworn(s, h) && !(BL.gcSpoken && BL.gcSpoken(s, h)) && (D.warden || BL.belief(s, h) >= 2)) for (const id of BL.kneltKeeps(s, h)) {
    const r = s.realm.hold[id]; if (B.units.some(u => u.from === id) || r.trouble || BL.inField(s, id) || s.realm.threats.some(t => t.id === id)) continue;
    const n = Math.round(r.levy * BL.nthLevy(s, h)); if (n > 50) B.units.push({ name: `${r.lord.name}'s men`, type: "host", men: n, q: HD(id).q || 1, from: id, turn: 0 });
  }
  if (BL.trained) BL.trained(s, B);   // v9.0.0
  return B;
}
BL.gloamAllies = gloamAllies;
function gloamBattle(s, id, kind, led) {
  const D = s.dark, B = gloamAllies(s, id), e = BL.gloamArmy(s, kind === "all" ? 0.92 : kind === "defend" ? rf(s, 0.34, 0.46) * bread(s, id) : rf(s, 0.22, 0.32));   // v0.6.5: it comes in strength
  D.st.battles++; if (BL.gloamOwed) BL.gloamOwed(s, { units: B.units.filter(u => { const h = Object.keys(C.HOUSES).find(x => u.name === `House ${HN(x)}`); return !(h && BL.gcSpoken && BL.gcSpoken(s, h)); }) });   // what was promised was agreed already
  X.startBattle(s, { name: kind === "retake" ? `The taking back of ${hm(id)}` : kind === "defend" ? `The Gloam at ${hm(id)}` : kind === "all" ? `The whole of it, near ${hm(id)}` : `Battle against ${C.DARK_NAME} near ${hm(id)}`, place: BL.placeOf(id), terrainOverride: HD(id).terrain,
    att: kind === "defend" ? "them" : "you", enemy: e, enemyName: C.DARK_NAME, allies: B.units, chain: "gloam", big: 1, war: { kind: "gloam", id, how: kind }, led,
    intro: `${kind === "defend" ? `${cap(C.DARK_NAME)} comes for ${hm(id)}.` : `You march north to meet ${C.DARK_NAME}.`} Grey shapes fill the valley, silent, in no hurry. ${B.lines.join(" ")}`.trim() });
  const b = s.pending; if (b && b.type === "battle") { b.gloam = 1; b.soulless = 1; if (BL.fireRank(s) >= 0) b.morale.you += 4; }
}
X.CHAIN.gloam = function (s, res, b) {
  const D = s.dark, w = b.war || {}, killed = Math.max(0, b.start.them - (b.them.units || []).reduce((a, u) => a + u.men, 0));
  if (res === "won") {
    // v6.0.0: what breaks lies down. A win used to count only the ones cut down, and 98,000 men who beat 3,600 took 240 off it.
    // Of what you met, a fifth of what was still standing when its line went lies down where it stood. Meet all of it, and win, and that's the end of it
    const met = b.start.them, H0 = D.host, iron = BL.gcIron && BL.gcIron(s); D.st.won++; D.host = w.how === "all" ? 0 : Math.max(0, D.host - Math.round(killed * (b.fire ? 1 : iron ? 0.8 : 0.6) + Math.max(0, met - killed) * 0.2 + D.host * 0.02));
    say(s, w.how === "all" ? `There isn't any more of it.` : `That's ${fmt(H0 - D.host)} fewer. There are ${fmt(D.host)} left${D.host0 ? `, of the ${fmt(D.host0)} that came` : ""}.`); if (w.id) dlog(s, `Won at ${hm(w.id)}: ${fmt(H0)} down to ${fmt(D.host)}.`);
    D.credit += 3 + Math.min(9, Math.round(killed / 500));   // v5.5.0: this line had been swallowed by the comment above it since v2.8.30: winning battles earned no name
    if (D.host0) D.share = (D.share || 0) + (H0 - D.host) / D.host0;   // v6.0.0: how much of it you broke yourself (see BL.northPart)
    if (w.how === "retake" && D.fallen.includes(w.id)) BL.retake(s, w.id, "by your hand");
    if (w.how === "defend") say(s, `${hm(w.id)} stands. ${cap(C.DARK_NAME)} pulls back into the north to gather again.`);
    if (b.summoned && !(s.crown && s.crown.revealed) && !D.revealAsked && D.credit >= 12) { D.revealAsked = 1; s.queue.push("gloam_reveal"); }
  } else {
    const yours = Math.max(0, b.start.you - (b.you.units || []).filter(u => !u.hero).reduce((a, u) => a + u.men, 0));
    D.host += Math.round(yours * 0.5);   // your dead rise for them
    if (w.how === "defend" && !D.fallen.includes(w.id)) fall(s, w.id);
  }
  if (BL.gcFought) BL.gcFought(s, b, res);
  if (D.host <= 0 && !D.broken) { D.broken = 1; D.brokeAt = s.turn; s.queue.unshift("gloam_broken"); }
};
X.TRACK.BOTH.gloam = 1;
X.ACT.gloam = function (s, o) {
  if (!BL.gloamActive(s)) return;
  const D = s.dark, id = o.id && (D.fallen.includes(o.id) || BL.gloamFront(s).includes(o.id)) ? o.id : (D.fallen.slice(-1)[0] || BL.gloamFront(s)[0]);
  if (o.all && !(BL.gcAllWhy && BL.gcAllWhy(s) === "")) { say(s, "It won't all come out for that."); return; }
  gloamBattle(s, o.all && !D.fallen.includes(BL.gloamFront(s)[0]) ? BL.gloamFront(s)[0] : id, o.all ? "all" : D.fallen.includes(id) ? "retake" : "field", o.captain ? (BL.leaderOf ? BL.leaderOf(s, s.companies.find(c => c.id === o.captain)) : s.companies.find(c => c.id === o.captain)) : null);
};
// the pyre (Fire B): take a fallen holding back without a battle
BL.pyre = function (s, id) {
  const D = s.dark; if (!D.fallen.includes(id) || BL.fireRank(s) < 3 || s.hero.mana < FC(s, 3)) return "";
  s.hero.mana -= FC(s, 3); addFire(s, 20); D.host = Math.max(0, D.host - Math.round(D.host * 0.06 * FP(s, 3)));
  BL.retake(s, id, "in fire");
  return `You walk into ${hm(id)} alone at night and set it burning from the inside. In the morning the Gloamed are ash, and the people who hid in the cellars come out.${fireSeen(s, 14)}`;
};
/* v2.8.22 (Renzio, 19 Dec: "survivable"): the realm breaks instead of the game ending. The tide has fed; it goes back
   north with what it took. The fallen keeps come back nearly empty, a third of your men and a quarter of your lesser dead and
   your gold are gone, and a King's great houses go their own way (win them back as before). Then it ebbs like a broken tide. */
BL.breakCost = function (s) {
  const king = s.title >= 6 && !!(s.crown && s.crown.house === "you");
  const houses = king ? Object.keys(C.HOUSES).filter(h => s.realm.houses[h] && BL.kneltKeeps(s, h).length) : [];
  return { men: Math.round(BL.men(s) * 0.3), dead: Math.round(((s.hollow && s.hollow.skeleton) || 0) * 0.25 + ((s.hollow && s.hollow.ghoul) || 0) * 0.25), gold: Math.round(Math.max(0, s.gold) * 0.25), king, houses };
};
BL.realmBreaks = function (s) {
  const D = s.dark, R = s.realm, K = BL.breakCost(s), kr = D.fallen.includes("kingsreach"), n = D.fallen.length;
  for (const id of D.fallen.slice()) { const r = R.hold[id]; r.levy = Math.round((r.gloamLevy || HD(id).levy) * 0.15); r.pros = Math.min(r.pros != null ? r.pros : 50, 15); }
  D.fallen = [];
  for (const c of s.companies) if (c.men > 0) c.men -= Math.round(c.men * 0.3);
  if (s.hollow) for (const k of ["skeleton", "ghoul"]) s.hollow[k] = Math.max(0, Math.round((s.hollow[k] || 0) * 0.75));
  s.gold -= K.gold;
  const ren = Math.min(60, Math.round(Math.max(0, s.renown) * 0.1)); s.renown -= ren;
  for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (L) L.op = clamp(L.op - 10, 0, 100); }
  for (const h of K.houses) for (const id of BL.kneltKeeps(s, h)) { const r = R.hold[id]; r.liege = h; delete r.lord.kneeled; }
  for (const h of K.houses) if (R.houses[h]) R.houses[h].op = clamp(R.houses[h].op - 15, -100, 100);
  D.overruns = (D.overruns || 0) + 1; D.brokeRealm = s.turn; D.st.overrun = (D.st.overrun || 0) + 1;
  chron(s, `The realm broke under ${C.DARK_NAME}: ${kr ? "Kingsreach fell" : `${n} holdings fell`}. The house survived it.`, true);
  dlog(s, "The realm broke."); D.lost = 0; ebb(s);
  return `${fmt(K.men)} of your men, ${K.dead ? `${fmt(K.dead)} of your lesser dead, ` : ""}${fmt(K.gold)} gold and ${ren} renown are gone. The fallen keeps come back nearly empty, and your sworn lords blame you (−10).${K.houses.length ? ` ${K.houses.length === 1 ? `House ${HN(K.houses[0])} no longer kneels` : `${K.houses.length} great houses no longer kneel`} to the crown: you are still crowned, but you'll have to win ${K.houses.length === 1 ? "it" : "them"} back.` : ""} It will rise again, as it always does.`;
};
BL.fallenTargets = s => s.dark ? s.dark.fallen.slice() : [];
// a fallen holding gives nothing
BL.rentFactor("fallen", "Fallen to the dark", (s, id) => BL.isFallen(s, id) ? 0 : 1);
const _fm2 = BL.foodMult;
if (_fm2) BL.foodMult = function (s, id) { return BL.isFallen(s, id) ? 0 : _fm2(s, id); };
const _lm = BL.levyMult;
if (_lm) BL.levyMult = function (s, id) { return BL.isFallen(s, id) ? 0 : _lm(s, id); };
/* ================= each season ================= */
function darkSeason(s) {
  initDark(s);
  const D = s.dark;
  // v1.8.11 (Renzio: the voice is truly on your side): half a year after the pact, the Envoy shows you why
  if (s.origin && !D.vision && s.turn >= 2 && !s.queue.includes("gloam_vision")) { D.vision = 1; s.queue.push("gloam_vision"); }
  if (!s.realm) return;
  // long quiet: the houses forget why they keep the Watch
  if (D.tide && !D.come && !D.grumble && D.quiet != null && s.turn - D.quiet >= 24 && (D.warden || s.title >= 6)) { D.grumble = 1; s.queue.push("quiet_years"); }
  wildsSeason(s); signsSeason(s); lowTide(s);
  if (BL.gloamActive(s)) gloamSeason(s);
  // the Glass Watchtower held the Fire too
  if (s.origin && s.hero.fire < 0 && s.intr && s.intr.ruins && s.intr.ruins.glasswatch === 1 && !s.dark.towerFire) { s.dark.towerFire = 1; s.queue.push("fire_found:tower"); }
}
BL.darkSeason = darkSeason;
const _cs = BL.courtSeason;
BL.courtSeason = function (s) { if (_cs) _cs(s); darkSeason(s); };
// an heir taught the art keeps the fire (v2.8.22: an overrun realm no longer ends the line)
const _od = BL.onDeath;
BL.onDeath = function (s, cause) {
  const fire = s.hero.fire, r = _od ? _od(s, cause) : false;
  if (r && fire >= 0 && s.origin && s.hero.necro > 0 && !(s.dyn.lastSucc || {}).sib) s.hero.fire = 0;   // an heir taught the art keeps the fire, from the start
  return r;
};

/* ================= actions ================= */
const _ext = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext) _ext(s, add);
  initDark(s);
  if (s.title >= 1) add("wilds", "Ride into the Wilds", "A season beyond the Teeth: break up what's gathering, find lairs, bones and older things. Dangerous.");
  if (s.dark.bed) add("dig", "Dig in the Ashen Reach", "Dig up the bones of ancient beasts: 40 men and 60 gold, or your dead by night (15 mana).");
  if (BL.fireRank(s) >= 0) add("train_fire", "Practise Fire", `Alone, at night, somewhere that can burn. Rank ${C.RANKS[BL.fireRank(s)]}.`);
  if (BL.gloamActive(s)) add("gloam", `Fight ${C.DARK_NAME}`, `Take the war to it, or take a fallen holding back. Its host: about ${fmt(s.dark.host)}.`, BL.men(s) > 0, "You have no men.");
};

/* ================= events ================= */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const arg = s => s.evArg && s.evArg[0];
ev({ id: "gloam_sign", valid: s => !!s.dark, title: s => +arg(s) >= 4 ? "The Hollow pulls north" : "News from the north",
  text: s => C.GLOAM_SIGNS[clamp(+arg(s) - 1, 0, 3)] + (+arg(s) === 4 && !s.origin ? " Your hounds won't stop howling at the north." : ""),
  choices: s => [{ t: "Listen", go(s2) { chron(s2, ["Heard that the villages beyond the Teeth are empty.", "The Garrows warned every house that something moves in the Wilds.", "A blind man came out of the Teeth and died at Wolfgap.", "The dead pulled north. Something is coming."][clamp(+arg(s2) - 1, 0, 3)]); s2.dark.pressure += 5; return "You keep it in mind. The Wilds press harder on the north."; } },
    { t: "Send riders to look", hint: "40 gold.", req: s2 => s2.gold < 40 ? "Not enough gold." : null, go(s2) { s2.gold -= 40; s2.dark.pressure = Math.max(0, s2.dark.pressure - 4); return +arg(s2) >= 3 ? `Two of the five come back. They saw a grey army with no fires, far in the north. ${s2.dark.at ? "It's coming." : "Not yet coming. Waiting."}` : "They come back with furs and stories, and a sense that something is wrong."; } }] });
ev({ id: "gloam_comes", valid: s => BL.gloamActive(s), title: s => s.dark.tide ? `${cap(BL.tideOf(s).name)}` : `${cap(C.DARK_NAME)} crosses the Teeth`,
  text: s => `${s.dark.tide ? `The ${BL.tideNo(s.dark.tide)} tide. ` : ""}It comes ${BL.tideOf(s).south ? "out of the fens" : BL.tideOf(s).anywhere ? "from everywhere at once" : "down out of the north"}: ${BL.tideOf(s).kin ? `a host with ${BL.tideKin(s)} walking at its head, your own blood, grey-eyed and silent` : BL.tideOf(s).come}, about ${fmt(s.dark.host)} strong, and every village it passes walks on with it.\n\n${BL.tideOf(s).south ? "The river lords ride out to meet it." : BL.tideOf(s).anywhere ? "Every lord rides out to his own churchyards." : "The Garrows ride out to meet it."} Every house in Thalmere looks to its walls.${s.origin ? " Your own dead turn their heads to it, and listen to something you can't hear." : ""}`,
  choices: [{ t: s => BL.tideOf(s).south || BL.tideOf(s).anywhere ? "Ride against it" : "Ride north", hint: "You'll be remembered for it.", go(s, h) { s.dark.credit += 4; return `You send word to every house: ${BL.heroName(s)} rides against it. ${h.gain(s, { renown: 6 })}.`; } },
    { t: "Look to your own walls", go: s => "You double the watch and wait to see where it strikes." }] });
ev({ id: "gloam_turns", valid: s => BL.gloamActive(s), title: "Your dead hear another voice",
  text: s => `Some of your skeletons walked north in the night, out of the Hollow, toward ${C.DARK_NAME}. The weakly bound ones answer it now. Stronger necromancy (B rank) holds them; until then you lose a few each season.`,
  choices: [{ t: "Hold them tighter", go: s => "You'll have to grow stronger, or lose them." }] });
ev({ id: "gloam_council", valid: s => BL.gloamActive(s), title: "The great council",
  text: s => `With ${hm(s.dark.fallen[0])} fallen, ${s.title >= 6 && s.crown && s.crown.house === "you" ? `the great houses have come to Kingsreach, and they're sitting at your table. Old enemies have to pass each other the bread. Nobody has said it yet, but they've all looked at you. A crown's one thing. Somebody has to lead this, and every house will send men to whoever does.` : `the great houses meet at Kingsreach under the ${s.crown && s.crown.king && s.crown.king.sex === "f" ? "Queen" : "King"}'s eye. Old enemies sit at one table. Someone has to lead the defence of the realm, and every house will send men to whoever does.`}`,
  choices: [{ t: "Claim the command", hint: "Renown and presence. The houses send you their levies against the Gloam.", show: s => s.title >= 4, go(s, h) {
      const p = clamp(0.25 + s.renown / 1500 + s.hero.stats.presence * 0.02 + s.title * 0.06 + s.dark.credit * 0.01, 0.1, 0.9);
      if (h.chance(s, p)) { s.dark.warden = 1; s.dark.credit += 8; h.chron(s, `Named Warden of the North by the great council, against ${C.DARK_NAME}.`, true); return `${s.title >= 6 ? "They put it in your hands, and it isn't because of the chair." : "They name you Warden of the North."} The great houses will send levies when you march against ${C.DARK_NAME}. ${BL.minor(s) ? `You're ${s.hero.age}. It's your house they're giving it to, and ${s.dyn.regent.who} signs. But it's you they look at while the ink dries.` : "The realm is watching."}`; }
      return "They argue for three days and name no one. Each house will fight it alone."; } },
    { t: "Pledge your men to the defence", go(s) { s.dark.credit += 5; for (const k in C.HOUSES) if (s.realm.houses[k]) s.realm.houses[k].op = clamp(s.realm.houses[k].op + 5, -100, 100); return "The houses think better of you for it. +5 opinion with every great house."; } },
    { t: "Stay home", go(s) { for (const k in C.HOUSES) if (s.realm.houses[k]) s.realm.houses[k].op = clamp(s.realm.houses[k].op - 8, -100, 100); return "The houses remember who stayed home. −8 opinion with every great house."; } }] });
ev({ id: "gloam_assault", valid: s => BL.gloamActive(s) && s.realm.hold[arg(s)] && s.realm.hold[arg(s)].liege === "you" && !BL.isFallen(s, arg(s)), title: s => `${cap(C.DARK_NAME)} comes for ${hm(arg(s))}`,
  text: s => { const id = arg(s), r = s.realm.hold[id]; return `A grey host, maybe ${fmt(Math.round(s.dark.host * 0.3 * bread(s, id)))} strong, comes down on ${hm(id)}. Behind its ${C.WALLS[BL.wallsOf(s, id)].name.toLowerCase()}: ${r.gar ? `${fmt(r.gar)} men and ` : ""}${fmt(r.levy)} levies${BL.gcAt && BL.gcAt(s, id) ? `, and ${fmt(BL.gcAt(s, id))} who said they'd be there` : ""}. If it falls, its people join them.`; },
  choices: s => { const id = arg(s); return [
    { t: "Ride to meet them", hint: s => s.crown && s.crown.house === "you" ? "Your army, your lords, and whoever promised to come." : "Your army, your banners, and the council's levies if you're Warden.", req: s2 => BL.men(s2) ? null : "You have no men.", go(s2) { gloamBattle(s2, id, "defend"); return "You ride to meet it."; } },
    { t: "Send the dead by night", hint: "Your Hollow against theirs, out of sight. Some of yours won't come back.", show: s2 => s2.origin && BL.hollowPower(s2) > 0, req: s2 => s2.hero.mana < 20 ? "Needs 20 mana." : null, go(s2, h) {
        s2.hero.mana -= 20; const pw = BL.hollowPower(s2), need = s2.dark.host * 0.3 * 1.1 * bread(s2, id), ok = h.chance(s2, clamp(pw / need, 0.1, 0.85));
        for (const k of ["skeleton", "ghoul"]) s2.hollow[k] = Math.max(0, Math.round(s2.hollow[k] * h.rf(s2, 0.7, 0.9)));
        X.addNecro(s2, 15);
        if (ok) { s2.dark.host = Math.max(0, Math.round(s2.dark.host - pw * 0.8)); s2.dark.credit += 3; return `Your dead meet theirs in the dark below ${hm(id)}. By dawn the valley is full of bones that don't move, and the grey host has gone back north.${h.chance(s2, 0.3) ? fireSeen(s2, 5) : ""}`; }
        fall(s2, id); return `Your dead weren't enough. ${hm(id)} falls before morning.`; } },
    { t: "Burn the approaches", hint: `Wall of flame (Fire C, ${FC(s, 2)} mana). Much better odds for the walls.`, show: s2 => BL.fireRank(s2) >= 2, req: s2 => s2.hero.mana < FC(s2, 2) ? "Not enough mana." : null, go(s2, h) {
        s2.hero.mana -= FC(s2, 2); addFire(s2, 12); s2.dark.host = Math.max(0, Math.round(s2.dark.host * 0.93));
        if (h.chance(s2, Math.min(0.97, 0.75 + BL.wallsOf(s2, id) * 0.05 + (FP(s2, 2) - 1) * 0.4))) { s2.dark.credit += 3; return `You ring ${hm(id)} with fire for three nights. The Gloamed walk into it and burn, and in the end they stop coming.${fireSeen(s2, 8)}`; }
        fall(s2, id); return `The fire burned for two nights. On the third it went out, and so did ${hm(id)}.`; } },
    { t: "Trust the walls", go(s2, h) {
        const r = s2.realm.hold[id], def = ((Math.max(r.levy, 100) + (BL.gcAt ? BL.gcAt(s2, id) : 0)) * 0.5 + (r.gar || 0) * 2) * (1 + BL.wallsOf(s2, id) * 0.35), att = s2.dark.host * h.rf(s2, 0.15, 0.32) * bread(s2, id);
        if (att > def) { fall(s2, id); return `${hm(id)} falls.${BL.gcMark ? BL.gcMark(s2, id, 0) : ""}`; }
        s2.dark.host -= Math.round(att * 0.3); const w = BL.gcMark ? BL.gcMark(s2, id, 1) : ""; return `${hm(id)}'s walls hold. ${cap(C.DARK_NAME)} leaves its dead under them and goes looking for something softer.${w}`; } }]; } });
ev({ id: "gloam_reveal", valid: s => BL.gloamActive(s) && BL.canReveal && BL.canReveal(s), title: "They saw your dead save them",
  text: s => `Everyone on that field saw your dead fight ${C.DARK_NAME}, and everyone knows whose they are. The men are saying it at every fire: the dead fought for us. This is the moment, if there is one. While ${C.DARK_NAME} is at the gates, most houses won't turn on you for it.`,
  choices: [{ t: "Say it: they're mine", hint: "Everybody knows, from today. While the Gloam is here, hardly anybody will turn on you for it. You can never take it back.", go(s) { return BL.unveil(s, "gloam"); } },
    { t: "Let it be a rumour", go(s, h) { return `Your captains tell the men they saw a miracle. Some believe it. ${h.gain(s, { suspicion: 6 })}.`; } }] });
ev({ id: "gloam_broken", valid: s => !!(s.dark && s.dark.broken), title: s => `${cap(BL.tideOf(s).name)} is broken`,
  text: s => `The host comes apart. What's left of it walks back into the north and lies down in the snow, and the dead in it are only dead again. ${s.dark.fallen.length ? `${s.dark.fallen.length} holding${s.dark.fallen.length > 1 ? "s" : ""} still lie empty and grey; they'll come back slowly.` : ""} ${s.dark.warden ? `The realm knows who led it.` : s.dark.credit >= 20 ? "The realm knows who fought it." : "The great houses claim the victory."}${BL.nthAfter ? BL.nthAfter(s) : ""}`,
  choices: s => [{ t: "Bury the dead", go(s2) {
      const D = s2.dark; for (const id of D.fallen.slice()) { D.fallen = D.fallen.filter(x => x !== id); s2.realm.hold[id].levy = Math.round((s2.realm.hold[id].gloamLevy || HD(id).levy) * 0.3); }
      chron(s2, `${cap(C.DARK_NAME)} was broken.`, true);
      const credit = D.credit; s2.renown += Math.min(80, Math.round(credit));
      for (const k in C.HOUSES) if (s2.realm.houses[k]) s2.realm.houses[k].op = clamp(s2.realm.houses[k].op + Math.min(30, Math.round(credit / 2)), -100, 100);
      if (BL.northPart(s2) >= C.SAVIOUR && s2.title >= 4 && s2.title < 6 && s2.crown && !D.crownOffered) { D.crownOffered = 1; s2.queue.unshift("saviour_crown"); }
      BL.afterBurial(s2);
      if(s2.seals?.aid?.tide===D.tide)s2.seals.aid.due=true;
      const n = D.tide; ebb(s2); if (BL.tideGeneral) BL.tideGeneral(s2, D.last);   // v1.8.13: its general can be faced, and raised
      return `+${Math.min(80, Math.round(credit))} renown. Every great house thinks better of you (+${Math.min(30, Math.round(credit / 2))}). But it isn't dead; it never is. ${n ? `This was the ${BL.tideNo(n)} tide.` : "It will rise again."} The Watch goes on.`; } }] });
ev({ id: "gloam_vision", valid: s => !!(s.dark && s.origin), title: "What the master saw",
  text: s => `The Pale Envoy comes on a night with no moon and sits by your fire like an old friend. "You've wondered why my master answered you," he says. "Look." And you see it: the north gone grey, a host with no fires walking down out of the Teeth, and every village it passes getting up and walking with it. ${s.dark.come ? "It's here already." : `"It's coming, in your time or your children's. It never dies, it only sleeps. The houses will each fight it alone and each fall alone. Only a crown makes them stand together."`} He looks at you. "My master has watched it for longer than this realm has had a name. You're what it chose to stand against it. The dead listen to you. When it comes, they're the only army that won't run."`,
  choices: [
    { t: "Then I'll be ready", hint: "You start tonight (+30 necromancy xp).", go(s, h) { h.chron(s, `The Pale Envoy showed ${BL.heroName(s)} the Gloam, and why the pact was made. ${BL.heroName(s)} promised to be ready.`, true); X.addNecro(s, 30); return "He nods as if that settles something very old. He's gone when you look up, and the fire's ash, and you're still at it: calling them up and laying them down, over and over, till your hands stop shaking. (+30 necromancy xp)"; } },
    { t: "Why me?", hint: s => `You learn what's in your blood (${s.hero.stats.arcana < 20 ? "+1 arcana" : "+30 necromancy xp"}).`, go(s, h) { h.chron(s, `The Pale Envoy showed ${BL.heroName(s)} the Gloam, and why the pact was made. ${BL.heroName(s)} asked why, and was told.`, true); const full = s.hero.stats.arcana >= 20; if (full) X.addNecro(s, 30); else s.hero.stats.arcana++; return `"Because you said yes," he says, "and because you'd have said it for the right reasons, if you'd known them. Now hold still." He puts one cold finger on the inside of your wrist, where the blood goes past. It's like hearing your own name in the next room. It was always there. You'd never listened. (${full ? "+30 necromancy xp" : "+1 arcana"})`; } }
  ] });
ev({ id: "tide_rising", valid: s => !!(s.dark && s.dark.kind && !s.dark.come), title: "The tide is rising",
  text: s => { const k = s.dark.kind; return ({
    winter: "The snow comes in autumn and doesn't stop. Shepherds on the Teeth hear marching in the blizzard, slow and endless, and nothing living marches like that.",
    drowned: "The fens are rising, and the fen-folk are leaving them. They say the drowned are standing up under the water, all of them facing the rivers.",
    plague: "In a dozen villages the same week, graves are found open from the inside. The priests say it's grave-robbers. The gravediggers won't dig.",
    kin: `Your dead are uneasy. At night in the Hollow they turn to face a figure you can't quite see, who wears ${BL.tideKin(s)}'s face.`
  }[k] || "Traders stop coming down from the Teeth. The north has gone quiet in a way you've learned to hate.") + ` ${s.origin && s.companion && s.companion.alive ? `${s.companion.name.replace(/^the Pale Envoy$/, "The Envoy")} says only: "It's waking."` : ""} ${cap(BL.tideOf(s).name)} will come within the year.`; },
  choices: [
    { t: "Warn every house", hint: "They'll think better of you when it comes true.", go(s) { s.dark.credit += 3; for (const k in C.HOUSES) if (s.realm.houses[k]) s.realm.houses[k].op = clamp(s.realm.houses[k].op + 2, -100, 100); if (BL.nthWarn) BL.nthWarn(s); return "Some laugh. Most don't. +2 opinion with every great house. (When it comes true they'll believe it a step more.)"; } },
    { t: "Ready your own walls", go: () => "You double the watch and fill the granaries. Let them laugh." }
  ] });
ev({ id: "quiet_years", valid: s => !!(s.dark && s.dark.tide && !s.dark.come), title: "Six quiet years",
  text: s => `Six years and no grey host. ${s.dark.warden ? "The great houses still send levies to their Warden of the North" : "The great houses still pay for the King's Watch"}, and now they're asking why. "The Gloam is broken," says Lord Garrow at council, "and we're still paying for a war that's over." Nobody who was on the Teeth says it's over.`,
  choices: [
    { t: "Remind them", hint: "Presence. Fail, and they resent it.", go(s, h) { if (h.chance(s, clamp(0.35 + s.hero.stats.presence * 0.03 + s.renown / 2000, 0.2, 0.85))) { if (BL.believe) for (const k in C.HOUSES) if (s.realm.houses[k]) BL.believe(s, k, 1, "you told them again"); return "You tell them about the last tide, house by house, by name. Nobody asks again for a while. (They all believe it a step more.)"; } for (const k in C.HOUSES) if (s.realm.houses[k]) s.realm.houses[k].op = clamp(s.realm.houses[k].op - 5, -100, 100); return "They hear you out and don't believe you. −5 opinion with every great house."; } },
    { t: "Let the Watch lapse", hint: "Gratitude now. The next time it comes, you start again.", go(s) { s.dark.warden = 0; for (const k in C.HOUSES) if (s.realm.houses[k]) s.realm.houses[k].op = clamp(s.realm.houses[k].op + 6, -100, 100); return "The levies go home. The houses toast you. +6 opinion with every great house. You're not Warden of the North any more."; } },
    { t: "Pay for the Watch yourself", hint: "400 gold. Nobody can complain about what they don't pay for.", req: s => s.gold < 400 ? "Needs 400 gold." : null, go(s) { s.gold -= 400; return "You pay the Watch out of your own coffers. The houses go quiet, and the Teeth stay watched."; } }
  ] });
ev({ id: "saviour_crown", valid: s => s.title >= 4 && s.title < 6 && !!s.crown, title: "The realm's saviour",
  text: s => `The great houses come to you, one after another, and then the Hierarch, on foot. You held the north when the realm was breaking. "The realm needs a ${s.hero.sex === "f" ? "queen" : "king"} who fought for it," they say. "Take the crown."`,
  choices: [{ t: "Take the crown", hint: "Crowned by the Hierarch, with the great houses kneeling.", go(s) { BL.becomeKing(s, false); s.dark.saviour = 1; chron(s, `Crowned for saving the realm from ${C.DARK_NAME}.`, true); return `You are crowned in Kingsreach, and for once nobody argues.`; } },
    { t: "Kneel to the King", hint: "Refuse it. Renown, royal favour and a pledge of wagons against the next tide.", go(s, h) { const W = s.realm.houses[s.crown.house]; BL.peaceOfNorth(s); if (W) W.op = clamp(W.op + 40, -100, 100); return `You kneel. The crown pledges wagons for the next tide. ${h.gain(s, { renown: 25 })}.`; } }] });
ev({ id: "gloam_brink", valid: s => BL.gloamActive(s), title: "The realm is close to breaking",
  text: s => { const D = s.dark, K = BL.breakCost(s), kr = BL.gloamFront(s).slice(0, 3).includes("kingsreach"); return `${kr ? "Kingsreach is in its path." : `${D.fallen.length} holding${D.fallen.length === 1 ? " has" : "s have"} fallen.`} If Kingsreach falls, or fourteen holdings (${D.fallen.length} now), the realm breaks. Your house would live, but it would cost about ${fmt(K.men)} men${K.dead ? `, ${fmt(K.dead)} lesser dead` : ""} and ${fmt(K.gold)} gold, the fallen keeps would come back nearly empty${K.houses.length ? `, and the great houses that knelt to you would go their own way` : ""}.`; },
  choices: s => [{ t: "March against it", hint: "A battle at the front now, with your banners.", req: s2 => BL.men(s2) ? null : "You have no men.", go(s2) { const f = BL.gloamFront(s2), id = f.includes("kingsreach") ? "kingsreach" : f[0]; s2.dark.credit += 2; gloamBattle(s2, id, "field"); return "You ride for the front."; } },
    { t: "Hold where you are", hint: "Fight it later from the Realm tab (The North).", go: () => "You send word to every keep to hold, and keep your men close." }] });
ev({ id: "gloam_overrun", valid: s => !!(s.dark && s.dark.lost), title: "The realm breaks",
  text: s => `${s.dark.fallen.includes("kingsreach") ? "Kingsreach falls" : "Too much of the realm has fallen"}. The grey host walks south through empty towns, and the living go with it, or under it. Then, fed, it stops, and turns back north with what it took. Your house is still standing. Not much else is.`,
  choices: [{ t: "Gather what's left", go(s) { return BL.realmBreaks(s); } }] });
ev({ id: "fire_found", valid: s => s.origin && s.hero.fire < 0, title: "A door made of fire",
  text: s => arg(s) === "tower" ? "At the top of the Glass Watchtower, where the stones ran like wax, the heat is still in the walls. You put your hand on them and it goes into you, and stays." :
    "Inside the ring of burnt stones the ash is warm, though there's been no fire here for a thousand years. You step in. The heat comes up through your boots and into your hands, and when you open them, they're burning, and it doesn't hurt.",
  choices: [{ t: "Take the fire", go(s) { BL.unlockFire(s, arg(s) === "tower" ? "the Glass Watchtower" : "the burnt ring in the Ashen Reach"); return "A new art: Fire. Practise it as your season's action. It's strong against the dead, and against what's coming."; } },
    { t: "Step out of the ring", hint: "The Church burns witches. Fire is their art.", go: () => "You step back out. The heat fades from your hands, slowly." }] });

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
