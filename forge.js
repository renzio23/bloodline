/* Bloodline v1.1.2: the starfall forge grows up, the Vorns of Gravenrock, nicknames, the headsman's blade (Renzio's calls).
   Iron comes in measures: a find from the deep Hollow is 3, a sword takes 2. You choose what to forge: a dagger, a spear,
   a longsword (one-handed with a shield, or two-handed), an axe, a greatsword, or a quiver of arrowheads. Ore you don't
   forge is kept in a vault in your castle or down in the Hollow, each with its own risk. The Vorns are a family of huge
   men sworn to House Orrin; their champions fight with greatswords and their blood can come into your line by marriage.
   Loaded after legends.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, gain, say, chron } = X;
root.BLFG = 1;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const SF = s => BL.sf(s);

/* ================= what you can forge ================= */
// m: measures of iron. pow: sword power when you carry it (a plain starfall blade was +8).
C.FORGE_KINDS = {
  // v1.8.44 (Renzio: a shield with any one-handed weapon; a short sword no worse than a longsword, each its own way)
  short: { name: "Arming sword", short: "arming sword", m: 1, pow: 7, quick: 1, desc: "+7, one hand. Quick: feints cut deeper and your agility counts double. Light against a guard." },
  sword1: { name: "Longsword, one-handed", short: "longsword", m: 2, pow: 9, desc: "+9, one hand. Good at everything. Carry a shield if you like." },
  sword2: { name: "Longsword, two-handed", short: "two-handed longsword", m: 2, pow: 11, two: 1, headsman: 1, desc: "+11, two hands: no shield. The headsman's cut." },
  great: { name: "Greatsword", short: "greatsword", m: 3, pow: 12, two: 1, great: 1, headsman: 1, desc: "+12, two hands: no shield. The hardest blows; slow to parry. Melts back into three measures." },
  axe: { name: "War axe", short: "axe", m: 2, pow: 9, axe: 1, desc: "+9, one hand. Smashes through a guard; parries worse." },
  spear: { name: "Spear", short: "spear", m: 1, pow: 7, spear: 1, desc: "+7, one hand. Reach: strikes first and hardest, weaker up close. A captain with one holds horse." },
  dagger: { name: "Dagger", short: "dagger", m: 1, pow: 4, dagger: 1, desc: "+4, or +3 worn beside another blade. Your agents use it: +15% to assassinations and thefts." },
  arrows: { name: "Arrowheads", short: "quiver", m: 1, arrows: 1, desc: "A dozen arrows: your first shot at the dead or a great beast hits twice as hard, or your bows ×1.3 in one battle against the Gloam." }
};
BL.forgeKinds = () => Object.keys(C.FORGE_KINDS);
// v7.9.1 (Renzio): the iron stays as it was; the gold goes by how much work it is. Without a kind, what a one-handed longsword costs
const WORK = { short: 0.85, dagger: 0.8, sword2: 1.25, great: 1.4, arrows: 0.5 }, _gold = BL.forgeCost;
BL.forgeCost = (s, kind) => WORK[kind] ? Math.round(_gold(s) * WORK[kind] / 5) * 5 : _gold(s);
const an = w => (/^[aeiou]/.test(w) ? "an " : "a ") + w;   // v7.0.0: "an axe". (An arming sword was called "1": its kind had two values called short.)
const blade = b => (b && C.BLADES[b]) || {};
const measures = b => blade(b).m || (blade(b).great ? 3 : 2);

/* ================= the forge ================= */
BL.forgeWays = s => { const F = SF(s), w = []; if (F.iron > 0) w.push("iron"); if (F.raw > 0) w.push("fire", "church", "taint"); return w; };
BL.canForge = (s, from, how, kind) => {
  const F = SF(s), K = C.FORGE_KINDS[kind || "sword1"]; if (!K) return "Unknown weapon.";
  if (from) return BL.canMelt(s, from);
  how = how || (F.iron >= K.m ? "iron" : "fire");
  if (how === "iron") { if (F.iron < K.m) return `Needs ${K.m} measure${K.m > 1 ? "s" : ""} of clean iron (you have ${F.iron}).`; }
  else if (F.raw < K.m) return F.raw ? `Needs ${K.m} measures of raw iron (you have ${F.raw}).` : "You have no star iron. Only the deep Hollow holds more, or an old blade you could melt down.";
  if (how === "fire" && BL.fireRank && BL.fireRank(s) < 1) return "Burning it clean takes your own Fire, at D rank or better.";   // v1.5.4: this check was lost when forge.js took over
  if (F.lore < 100) return `Your smiths don't know the old way yet (${Math.round(F.lore)}%).`;
  if (!BL.starSmith(s)) return "No smith of yours can work starfall iron. Hire a master smith, a Halloran, or bind one of the old smiths.";
  if (how !== "iron" && F.store === "hollow" && s.hero.mana < 10 + (how === "fire" ? 30 : 0)) return how === "fire" ? "Needs 40 mana (10 to bring the ore up out of the Hollow)." : "Needs 10 mana to bring the ore up out of the Hollow.";
  const extra = how === "church" ? 600 : 0, cost = BL.forgeCost(s, kind);
  if (s.gold < cost + extra) return "Not enough gold.";
  if (how === "fire" && BL.fireRank(s) < 1) return "Burning it clean takes Fire at D rank.";
  if (how === "fire" && s.hero.mana < 30) return "Needs 30 mana.";
  return "";
};
// melting an old blade gives its iron back as clean measures (a great blade 3, a dagger or spear 1, others 2)
BL.canMelt = (s, b) => !(s.crown && s.crown.blades[b] && s.crown.blades[b].at === "you") ? "You don't hold that blade." : SF(s).lore < 100 ? "Your smiths don't know the old way yet." : "";
BL.meltBlade = function (s, b) {
  const why = BL.canMelt(s, b); if (why) return why;
  const F = SF(s), B = s.crown.blades[b], n = measures(b), nm = BL.bladeName(b);
  B.at = "nowhere"; if (s.hero.blade === b) s.hero.blade = null;
  if (B.from && s.realm && s.realm.houses[B.from]) s.realm.houses[B.from].op = clamp(s.realm.houses[B.from].op - 15, -100, 100);
  if (!blade(b).forged) { for (const h in s.realm.houses) if (h !== "you" && chance(s, 0.3)) s.realm.houses[h].op = clamp(s.realm.houses[h].op - 3, -100, 100); }
  F.iron += n; chron(s, `Melted down ${nm}.`, !blade(b).forged);
  return `${nm} goes into the fire and doesn't come out. ${n} measure${n > 1 ? "s" : ""} of clean starfall iron are left in the crucible.`;
};
const FORGE_LINES = ["Dark as a winter night, with a white thread in the grain.", "It rings like a bell when drawn.", "In the right light the steel looks full of stars.", "It is lighter than it looks, and colder."];
BL.forgeBlade = function (s, name, from, how, kind, design) {
  kind = kind || "sword1";
  if (from) { const m = BL.meltBlade(s, from); if (/^You|^Your/.test(m)) return m; const f2 = BL.forgeBlade(s, name, null, "iron", kind, design); return /^Needs|^Not|^Your|^You /.test(f2) ? m : `${m} ${f2}`; }
  const F = SF(s), K = C.FORGE_KINDS[kind]; how = how || (F.iron >= K.m ? "iron" : "fire");
  const why = BL.canForge(s, null, how, kind); if (why) return why;
  s.gold -= BL.forgeCost(s, kind);
  let pre = "", post = "";
  if (how === "iron") F.iron -= K.m;
  else {
    F.raw -= K.m;
    if (F.store === "hollow") { s.hero.mana -= 10; pre = "You go down and bring the ore up out of the Hollow. "; }
    if (BL.starSmith(s) === "halloran" && how !== "fire" && !(s.crown && s.crown.revealed) && chance(s, 0.5)) post += ` Your Halloran smith turns the raw ore over and asks where it came from. ${gain(s, { suspicion: 6 })}.`;
    if (how === "fire") { s.hero.mana -= 30; BL.addFire && BL.addFire(s, 20); pre += "Three nights, alone with the forge and your own fire. The black iron screams as it burns clean. ";
      if (!(s.crown && s.crown.revealed) && chance(s, clamp(0.22 - s.hero.stats.cunning * 0.012, 0.06, 0.22))) { post += ` A smith's boy saw the fire come from your hands. ${gain(s, { suspicion: 8 })}.`; if (BL.callTrial && s.title >= 3 && chance(s, 0.4)) s.sfTrial = 1; } }
    else if (how === "church") { s.gold -= 600; pre += "A priest blesses the fire and sings over the iron for three nights. He asks, more than once, where it came from. "; post += ` ${gain(s, { suspicion: 10 })}.`; }
    else { pre += "You forge it raw, unburned. It comes out black, and cold, and it never warms in your hand. "; post += " It cuts harder than any clean steel. Somewhere in the north, something turns its head."; }
  }
  if (kind === "arrows") { F.arrows++; chron(s, "Forged a quiver of starfall arrowheads."); if (s.sfTrial) { s.sfTrial = 0; BL.callTrial(s, { kind: "magic", stakes: "yield" }); post += " The Church demands a trial."; }
    return `${pre}A dozen arrowheads, each no bigger than a thumbnail, come out of the fire glittering. You have ${F.arrows} quiver${F.arrows > 1 ? "s" : ""}.${post}`; }
  F.n++;
  const taint = how === "taint", nm = String(name || "").trim().slice(0, 28) || `${s.house ? s.house.name : s.hero.name.split(" ")[0]}'s ${K.short === "longsword" ? "Star" : K.short === "quiver" ? "Quiver" : cap2(K.short)}`;
  const key = `forged${F.n}_${s.turn}`;
  F.forged[key] = { name: nm, design:{seed:nm,maker:s.hero.name,date:BL.date(s),motif:String(design?.motif||"").slice(0,16),words:String(design?.words||"").trim().slice(0,48),...(C.LOOK&&C.LOOK.g.includes(design?.grip)?{grip:design.grip}:{}),...(C.LOOK&&C.LOOK.k.includes(design?.mark)?{mark:design.mark}:{})}, forged: 1, tainted: taint ? 1 : 0, kind, m: K.m, pow: K.pow, spear: K.spear || 0, great: K.great || 0, axe: K.axe || 0, short: K.quick || 0, two: K.two || 0, dagger: K.dagger || 0, headsman: K.headsman || 0,
    desc: `${an(K.short).replace("a", "A")} of starfall iron. ${taint ? "Forged raw out of Hollow iron, never burned clean. It cuts like nothing else, and the dead turn toward it." : `Forged in your own hall, the first in an age. ${pick(s, FORGE_LINES)}`}` };
  for (const k in F.forged) C.BLADES[k] = Object.assign({ at: "nowhere" }, F.forged[k]);
  s.crown.blades[key] = { at: "you" };
  if (!K.dagger && (!s.hero.blade || blade(s.hero.blade).dagger)) s.hero.blade = key; else if (K.dagger && !s.hero.blade) s.hero.blade = key;
  gain(s, { renown: K.dagger ? 10 : 25 }); if (s.pop) s.pop.fav = clamp(s.pop.fav + (K.dagger ? 1 : 4), 0, 100);
  if (s.realm && !K.dagger) for (const id of BL.sworn(s)) { const L = s.realm.hold[id].lord; L.op = clamp(L.op + 4, 0, 100); }
  chron(s, `Forged ${nm}, ${an(K.short)} of starfall iron${taint ? ", never cleansed" : ""}.`, !K.dagger);
  if (s.sfTrial) { s.sfTrial = 0; BL.callTrial(s, { kind: "magic", stakes: "yield" }); post += " The Church demands a trial."; }
  return `${pre}${nm} comes out of the slow fire on the third night, ${an(K.short)} of starfall iron. ${K.dagger ? "Small enough to hide. +10 renown." : "Smiths from three houses come to see it. +25 renown, and your lords are proud to serve you."}${post}`;
};
const cap2 = t => t.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

// what each weapon is worth in your hand (replaces the flat +8; a dagger beside another blade adds 3)
const _sp = BL.swordPow;
BL.swordPow = s => {
  let p = _sp(s); const b = s.hero.blade;
  if (b) p += (blade(b).pow != null ? blade(b).pow : 8) - 8;
  if (b && !blade(b).dagger && s.crown && BL.bladesAt(s, "you").some(x => blade(x).dagger)) p += 3;
  if (s.hero.traits.includes("giant")) p += 2.5;
  if (b && blade(b).short) p += s.hero.stats.agility * 0.25;   // v1.8.44: a short blade lives on quickness
  if (BL.shieldOn(s)) p -= C.SHIELD.pow;
  return p;
};
/* v1.8.44: hands and the shield. Your own gear: s.hero.shield (owned), s.hero.useShield (carried). A shield fits any one-handed
   weapon, your ordinary steel included; two-handed blades (two-handed longsword, greatsword) leave no hand for it. With it (C.SHIELD):
   blows ×0.92, a parried heavy blow costs 42% (not half); feints ×0.85, fleeing 8 points harder, sword power −2. */
C.SHIELD_COST = 30;
C.SHIELD = { take: 0.92, heavy: 0.42, feint: 0.85, flee: 0.08, pow: 2 };   // tuned with tools/armsim.js: one hand + shield a few points safer than two hands against bosses, no more
BL.twoHanded = s => { const B = blade(s.hero.blade); return !!(s.hero.blade && (B.two || B.great || (B.kind && C.FORGE_KINDS[B.kind] && C.FORGE_KINDS[B.kind].two)) || !s.hero.blade && BL.wkind && BL.wkind(s) === "great"); };   // v7.8.0: a plain greatsword is a greatsword too
BL.shieldOn = s => !!(s.hero.shield && s.hero.useShield !== false && !BL.twoHanded(s));
BL.buyShield = function (s) { if (s.hero.shield) return ""; if (s.gold < C.SHIELD_COST) return `A good shield costs ${C.SHIELD_COST} gold.`; s.gold -= C.SHIELD_COST; s.hero.shield = 1; s.hero.useShield = true; return "A shield, iron-rimmed and painted with your colours."; };
BL.setShield = function (s, on) { if (!s.hero.shield) return ""; s.hero.useShield = !!on; return on ? (BL.twoHanded(s) ? "Your blade needs both hands: the shield stays on your back until you carry a one-handed weapon." : "You take up your shield.") : "You leave the shield behind: lighter, quicker, and every blow lands on you."; };
// old saves: a one-handed starfall longsword came with a shield; it still does, now as your own
const _migSh = BL.migrate;
BL.migrate = function (s) { if (_migSh) _migSh(s); const h = s.hero; if (h && !h.shieldMig) { h.shieldMig = 1; const B = blade(h.blade); if (B.shield || B.kind === "sword1") { h.shield = 1; h.useShield = true; } } };
BL.bladeKind = b => blade(b).kind ? C.FORGE_KINDS[blade(b).kind].short : blade(b).spear ? "spear" : blade(b).great ? "greatsword" : "sword";

// a starfall dagger in your armoury goes with your agents
const _mo = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key) {
  let p = _mo(s, type, ref, key); if (!p || !s.crown) return p;
  if ((type === "assassinate" || type === "stealblade" || type === "steal") && BL.bladesAt(s, "you").some(x => blade(x).dagger)) p = clamp(p + 0.15, 0, 0.95);
  return p;
};

/* ================= smiths (Renzio: outsource the smithing) ================= */
// A master smith works ordinary steel (cheaper re-equipping and gear; cheaper still with an iron mine). Starfall iron needs a
// smith who knows the old way: your master smith once your people have learned it, a Halloran of Starcrest, or one of the
// old smiths, whose dead are still down in the deep Hollow where they followed the star's road. The dead can't make holy
// fire, so raw ore still has to be burned clean by your Fire or a priest, or forged raw.
// old saves that already learned the old way keep it: their own forge's smith counts (legacy)
const SM = s => { if (!s.smiths) { s.smiths = { master: null, halloran: null, dead: 0 }; if (s.sf && s.sf.ready) s.smiths.legacy = 1; } return s.smiths; };
BL.smiths = SM;
BL.starSmith = s => { const M = SM(s), F = SF(s); return M.dead > 0 || F.smith ? "dead" : M.halloran ? "halloran" : (M.master || M.legacy) && F.lore >= 100 ? "master" : null; };
BL.masterCost = s => 300;
BL.canHireMaster = s => SM(s).master ? "You already have a master smith." : s.title < 4 ? "A master smith works for a lord with a forge of their own." : s.gold < 300 ? "It costs 300 gold." : "";
BL.hireMaster = function (s) {
  const why = BL.canHireMaster(s); if (why) return why;
  s.gold -= 300; const sex = chance(s, 0.2) ? "f" : "m"; SM(s).master = { name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${pick(s, ["Hammerhand", "Smith", "Anvil", "Forgewright", "Coalbrook", "Tongs"])}`, sex), sex, since: s.turn };
  chron(s, `Took ${SM(s).master.name} on as master smith.`);
  return `${SM(s).master.name} moves into the forge with three apprentices and a great deal of opinion. Re-equipping companies and your own gear cost less now${BL.direct(s).some(id => C.HOLDING_RES[id] === "iron") ? ", and less again with your iron mine" : ""}.`;
};
BL.canHireHalloran = s => { const M = SM(s), r = s.realm && s.realm.hold.starcrest; if (M.halloran) return "A Halloran already works your forge."; if (s.title < 4) return "Only a lord could ask."; if (!r) return "Starcrest is out of reach.";
  const ok = r.liege === "you" || BL.direct(s).includes("starcrest") || (r.lord && r.lord.op >= 50) || (s.crown && BL.bladesAt(s, "you").includes("embertide")); return !ok ? "The Hallorans of Starcrest would need to think well of you (their lord's opinion 50+)." : s.gold < 500 ? "It costs 500 gold." : ""; };
BL.hireHalloran = function (s) {
  const why = BL.canHireHalloran(s); if (why) return why;
  s.gold -= 500; const F = SF(s); F.lore = 100; F.ready = 1; SM(s).halloran = { name: BL.unlike(s, `${pick(s, C.NAMES.m)} Halloran`, "m"), since: s.turn };
  chron(s, `${SM(s).halloran.name} of Starcrest came to work your forge.`);
  return `${SM(s).halloran.name}, a younger son of Starcrest who knows the old way, comes to work your forge. He knows starfall iron when he sees it, and he will want to know where yours comes from.`;
};
// the old smiths' dead: found in the deep Hollow, bound to your forge
BL.bindOldSmith = function (s) { const M = SM(s), F = SF(s); M.dead++; F.lore = 100; F.ready = 1; chron(s, "Bound one of the old starfall smiths, found dead in the deep Hollow.", true);
  return "Down in the black, a dead man in a leather apron is still working at a forge that went out an age ago. One of the old smiths, who followed the star's road down and never came back. He looks up when you bind him, and asks for ore."; };
const _hi = X.ACT.hollowiron;
if (_hi) X.ACT.hollowiron = function (s) { const before = SM(s).dead; _hi(s); if (!s.pending && s.origin && SM(s).dead === before && SM(s).dead < 3 && chance(s, 0.05)) say(s, BL.bindOldSmith(s)); };
const _wage = BL.realmSeason;
BL.realmSeason = function (s) { if (_wage) _wage(s); const M = s.smiths; if (!M || s.dead) return; const w = (M.master ? 15 : 0) + (M.halloran ? 20 : 0); if (w) s.gold = Math.max(0, s.gold - w); };
// a master smith: ordinary steel costs less
const _gc = BL.gearCost;
BL.gearCost = (c, tier, s) => { const v = _gc(c, tier, s); return s && s.smiths && s.smiths.master ? Math.ceil(v * 0.85) : v; };
const _hg = BL.heroGearCost;
BL.heroGearCost = (slot, tier, s) => { const v = _hg(slot, tier); return s && s.smiths && s.smiths.master ? Math.round(v * 0.8) : v; };

/* ================= keeping the ore: a vault, or the Hollow ================= */
BL.oreStores = s => s.origin ? ["vault", "hollow"] : ["vault"];
BL.setOreStore = function (s, where) {
  const F = SF(s); if (!BL.oreStores(s).includes(where) || F.store === where) return "";
  if (s.hero.mana < 10 && (F.raw + F.iron) > 0) return "Moving the ore through the Hollow takes 10 mana.";
  if (F.raw + F.iron > 0) s.hero.mana -= 10;
  F.store = where;
  return where === "hollow" ? "You carry the ore down past where your dead rest and leave it in the grey. No thief alive can reach it there. It pulls at the dark, though." : "You bring the ore up and wall it into a vault under your keep. Only you and the mason know, and the mason is old.";
};
function oreSeason(s) {
  const F = s.sf; if (!F || !F.mv || F.raw + F.iron <= 0 || s.dead) return;
  if (F.store === "hollow") {
    if (!s.origin) { F.store = "vault"; return; }
    if (F.raw > 0 && s.dark) s.dark.pressure = clamp(s.dark.pressure + 0.2 * Math.ceil(F.raw / 3), 0, 100);   // raw ore pulls the dead toward it
    if (chance(s, s.hollow && s.hollow.patrol > 0 ? 0.005 : 0.015)) { const w = F.raw > 0 ? "raw" : "iron"; F[w]--; say(s, "Something in the deep Hollow came for your ore in the night. One measure is gone, dragged down into the black." + (s.hollow && s.hollow.patrol ? "" : " Skeletons on patrol down there would have stopped it.")); }
    return;
  }
  let p = 0.008 * (s.court && s.court.seats.spymaster ? 0.5 : 1) * (s.title >= 4 ? 1 : 1.5);
  if (!chance(s, p)) return;
  const take = Math.min(3, F.raw + F.iron), fromRaw = Math.min(F.raw, take); F.raw -= fromRaw; F.iron -= take - fromRaw;
  let t = `Your vault has been opened. ${take} measure${take > 1 ? "s" : ""} of starfall iron are gone, and the mason swears he told no one.`;
  if (fromRaw && chance(s, 0.4) && !(s.crown && s.crown.revealed)) t += ` Worse, it was a spy, and someone now knows you had raw Hollow ore. ${gain(s, { suspicion: 6 })}.`;
  chron(s, `Starfall iron stolen from your vault.`); say(s, t);
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); oreSeason(s); };
// ore in the Hollow is lost to an heir who can't walk there
const _od = BL.onDeath;
BL.onDeath = function (s, cause) {
  const F = s.sf, had = F && F.store === "hollow" ? F.raw + F.iron : 0;
  const r = _od.apply(this, arguments);
  if (r && had && !s.origin) { F.raw = 0; F.iron = 0; F.store = "vault"; chron(s, "The starfall ore hidden in the Hollow was lost with the old ruler's secret."); }
  return r;
};

/* ================= the Vorns of Gravenrock (an addition: nothing replaced) ================= */
C.TRAITS.giant = { name: "Giant-blooded", desc: "Huge, like the Vorns. Hits much harder.", good: 1 };
if (C.SPOUSE_TRAITS) C.SPOUSE_TRAITS.giant = { name: "Giant-blooded", desc: "A Vorn: huge, and so may your children be." };
if (C.SPOUSE_TO_TRAIT) C.SPOUSE_TO_TRAIT.giant = "giant";
if (C.SPOUSE_STATS) C.SPOUSE_STATS.giant = { might: 4, agility: -1 };
C.VORN_NICKS = ["the Landslide", "Oxbreaker", "the Boulder", "Gatecrusher", "the Tall Death", "Two-Hands", "the Anvil", "Hillshaker"];
const _sb = X.startBattle;
X.startBattle = function (s, o) {
  const r = _sb.apply(this, arguments); const b = s.pending;
  if (b && b.type === "battle" && !b.closed && o.war && o.war.id && s.realm && s.realm.hold.gravenrock) {
    const g = s.realm.hold.gravenrock, id = o.war.id, h = s.realm.hold[id] && s.realm.hold[id].liege;
    if (g.liege !== "you" && g.lord && (id === "gravenrock" ? chance(s, 0.6) : h === g.liege && h !== "you" && chance(s, 0.25))) {
      const son = chance(s, 0.5), nm = son ? `Ser ${pick(s, C.NAMES.m)} Vorn, ${pick(s, C.VORN_NICKS)}` : g.lord.name;
      const f = X.foeFrom(s, "knight", 1);
      b.them.champion = Object.assign(f, { name: nm, hp: 140, max: 140, atk: 17, def: 3, deceit: 0.1, great: 1, giant: 1 });
    }
  }
  return r;
};

/* ================= nicknames (lords, masters-at-arms) ================= */
C.NICKNAMES = {
  cruel: ["the Butcher", "Blackheart", "the Flail", "Grimjaw"], glory: ["the Bold", "Firstcharge", "the Charger", "Highhelm"], greedy: ["Goldfist", "the Miser", "Tollpenny"],
  coward: ["the Hare", "Backfoot"], honest: ["the Just", "Truehand", "the Plain"], able: ["the Wise", "Steadyhand", "the Fox"], proud: ["the Haughty", "Peacock"],
  loyal: ["the Faithful", "Oathkeeper"], ambitious: ["the Climber", "Longreach"],
  any: ["Ironjaw", "the Grey", "Longstride", "Oakarm", "the Quiet", "Redbeard", "One-Eye", "Half-Ear", "the Hammer", "Stonefist", "the Old Bear", "Flintjaw", "Ashbeard", "the Tall"]
};
BL.nickFor = (s, traits, sex) => { const T = (traits || []).filter(t => C.NICKNAMES[t]); const L = T.length && chance(s, 0.6) ? C.NICKNAMES[pick(s, T)] : C.NICKNAMES.any; return pick(s, sex === "f" ? L.filter(n => !/beard|Bear/.test(n)).concat(L.some(n => !/beard|Bear/.test(n)) ? [] : ["the Grey"]) : L); };
// a "nick" goes in the middle of a name: Lord Osric "Ironjaw" Bale
BL.withNick = (name, nick) => { const p = name.split(" "); return p.length >= 3 ? `${p.slice(0, -1).join(" ")} "${nick}" ${p[p.length - 1]}` : `${name} "${nick}"`; };
// v7.11.0: two people with one name from an old life don't get the same nickname on top of it. The second one goes without
function nickIt(s, p, nick) {
  if (BL.everyone && BL.everyone(s).some(x => x.p !== p && String(x.p.name).includes(`"${nick}"`) && BL.bareName(x.p.name) === BL.bareName(p.name))) return;
  p.nick = nick; p.name = BL.withNick(p.name, nick);
}
function nickRealm(s) {
  const R = s.realm; if (!R || R.nicked) return; R.nicked = 1;
  for (const id in R.hold) { const L = R.hold[id].lord; if (!L || L.nick || /"/.test(L.name)) continue;
    if (id === "gravenrock") { L.nick = pick(s, C.VORN_NICKS); L.name = BL.withNick(L.name, L.nick); L.giant = 1; continue; }
    if (!C.HOLDINGS[id].lord && chance(s, 0.25)) nickIt(s, L, BL.nickFor(s, L.traits, L.sex)); }
  for (const k in R.houses) { const W = R.houses[k]; if (W.staff && W.staff.arms && !W.staff.arms.nick && chance(s, 0.4)) nickIt(s, W.staff.arms, BL.nickFor(s, [], W.staff.arms.sex)); }
}
// new lords and masters-at-arms later on get nicknames too
function nickSeason(s) {
  const R = s.realm; if (!R) return;
  for (const id in R.hold) { const L = R.hold[id].lord; if (!L || L.nickTried) continue; L.nickTried = 1; if (L.nick || /"/.test(L.name) || L.mine) continue;
    if (id === "gravenrock" && /Vorn$/.test(L.name)) { L.nick = pick(s, C.VORN_NICKS); L.name = BL.withNick(L.name, L.nick); L.giant = 1; }
    else if (!C.HOLDINGS[id].lord && chance(s, 0.2)) nickIt(s, L, BL.nickFor(s, L.traits, L.sex)); }
  for (const k in R.houses) { const a = R.houses[k].staff && R.houses[k].staff.arms; if (a && !a.nickTried) { a.nickTried = 1; if (!a.nick && chance(s, 0.4)) nickIt(s, a, BL.nickFor(s, [], a.sex)); } }
}
const _rs2 = BL.realmSeason;
BL.realmSeason = function (s) { nickRealm(s); if (_rs2) _rs2(s); nickSeason(s); };

/* ================= the headsman's blade ================= */
// carry a greatsword or a two-handed sword and you can take a head yourself
function headsman(s) {
  const b = s.hero.blade, B = blade(b); if (!b || !(B.headsman || B.great)) return "";
  if (s.crown && s.crown.church) s.crown.church.op = clamp(s.crown.church.op - 2, -100, 100);
  if (s.realm) for (const id of BL.sworn(s)) { const L = s.realm.hold[id].lord; if (L.traits.includes("cruel") || L.traits.includes("glory")) L.op = clamp(L.op + 3, 0, 100); }
  if (s.pop && s.pop.bond != null) s.pop.bond = clamp(s.pop.bond - 2, -100, 100);   // your men fear you a little more
  return ` You do it yourself, with ${BL.bladeName(b)}: one stroke. The hard men in your hall respect it; the priests do not.`;
}
const _jg = BL.judge;
if (_jg) BL.judge = function (s, id, how) { const r = _jg.apply(this, arguments); return how === "execute" && r ? r + headsman(s) : r; };
const _fc = BL.fallChoose;
if (_fc) BL.fallChoose = function (s, choice) { const r = _fc.apply(this, arguments); if (choice === "execute") { const t = headsman(s); if (t) say(s, t.trim()); } return r; };

// 16 Dec (Renzio): rename a blade you forged; take a blade back from a captain
BL.renameBlade = function (s, b, name) {
  const F = SF(s), B = s.crown && s.crown.blades[b]; if (!B || B.at !== "you" || !F.forged[b]) return "Only a blade you forged, in your hands, can take a new name.";
  const nm = String(name || "").replace(/\s+/g, " ").trim().slice(0, 28); if (!nm) return "Give it a name.";
  const old = F.forged[b].name; if (nm === old) return "That's already its name.";
  F.forged[b].name = nm; if (C.BLADES[b]) C.BLADES[b].name = nm; chron(s, `Renamed ${old} to ${nm}.`);
  return `${old} is ${nm} now. The smiths cut the new name into the tang.`;
};
BL.takeBlade = function (s, b) {
  const B = s.crown && s.crown.blades[b]; if (!B || !/^cap:/.test(B.at)) return "";
  const k = s.companies.map(c => c.captain).find(x => x && "cap:" + x.id === B.at);
  if (BL.absent(k)) return `${k.name} isn't here to hand it over.`;
  B.at = "you"; if (!s.hero.blade) s.hero.blade = b;
  if (k) { k.blade = null; k.bond = clamp((k.bond || 0) - 15, 0, 100); }
  chron(s, `Took ${BL.bladeName(b)} back${k ? ` from ${k.name}` : ""}.`);
  return k ? `${k.name} hands ${BL.bladeName(b)} back without a word. It stings (-15 bond).` : `${BL.bladeName(b)} is back in your armoury.`;
};
// v2.6.3 (Renzio: "I should be able to give starfall weapons to my Pillars too, unless they already use one")
BL.pillarAt = (s, at) => /^pil:/.test(at || "") && s.court && (s.court.wall || []).find(w => "pil:" + w.id === at) || null;
BL.givePillar = function (s, b, wid) {
  const B = s.crown && s.crown.blades[b], w = s.court && (s.court.wall || []).find(x => x.id === +wid);
  if (!B || B.at !== "you" || !w || w.blade || BL.absent(w)) return "";
  B.at = "pil:" + w.id; w.blade = b; w.bond = clamp((w.bond || 50) + 25, 0, 100);
  if (s.hero.blade === b) s.hero.blade = BL.bladesAt(s, "you").find(x => x !== b) || null;
  chron(s, `Gave ${BL.bladeName(b)} to ${w.name}, of the Pillars.`);
  return `${w.name} kneels on the stones of the Wall and takes ${BL.bladeName(b)}. The other Pillars watch in silence; then they cheer.`;
};
const _tb = BL.takeBlade;
BL.takeBlade = function (s, b) {
  const B = s.crown && s.crown.blades[b]; if (!B || !/^pil:/.test(B.at)) return _tb.apply(this, arguments);
  const w = BL.pillarAt(s, B.at); if (BL.absent(w)) return `${w.name} isn't here to hand it over.`; B.at = "you"; if (!s.hero.blade) s.hero.blade = b;
  if (w) { w.blade = null; w.bond = clamp((w.bond || 50) - 15, 0, 100); }
  chron(s, `Took ${BL.bladeName(b)} back${w ? ` from ${w.name}` : ""}.`);
  return w ? `${w.name} hands ${BL.bladeName(b)} back and says nothing. It stings (-15 bond).` : `${BL.bladeName(b)} is back in your armoury.`;
};
const _mb = BL.myBlades;
BL.myBlades = s => _mb(s).concat(Object.keys(s.crown.blades).filter(b => /^pil:/.test(s.crown.blades[b].at)));
// a Pillar who falls, retires or leaves: the blade goes home, that day (BL.bladesHome, people.js)
BL._forge = { headsman, nickRealm };
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
