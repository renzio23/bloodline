/* Bloodline v0.6.9: starfall theft and forging. Loaded after household.js.
   Theft: send a spy to lift a house's blade, and thieves come for yours. A stolen blade is a blade they want back.
   Forging (Renzio's design): starfall iron came out of the Hollow long ago and was burned clean. A necromancer can walk
   the deep Hollow for more (rare), then burn it clean with Fire, a priest's blessing, or forge it raw (tainted). Any lord
   can melt down an old blade; the two great blades hold iron for two. Learn the old way from the Hallorans or your scholar. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLSF = 1;
const ev = o => E.push(o);
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^the /, "The ");
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;

/* ---------- forged blades live in the save; the content table learns them on load ---------- */
// v1.1.2: iron is counted in measures (a find is 3, a sword takes 2); older saves counted whole blades
const SF = s => { if (!s.sf) s.sf = { iron: 0, raw: 0, lore: 0, forged: {}, n: 0, taught: 0, stars: 0, walks: 0, mv: 1, arrows: 0, store: "vault" }; const F = s.sf; if (F.raw == null) F.raw = 0;
  if (!F.mv) { F.mv = 1; F.raw *= 3; F.iron *= 2; } if (F.arrows == null) F.arrows = 0; if (!F.store) F.store = "vault"; return F; };
BL.sf = SF;
function teach(s) { for (const k in SF(s).forged) { const D = SF(s).forged[k]; if (typeof D.short === "string") D.short = D.kind === "short" ? 1 : 0; if (D.desc) D.desc = D.desc.replace(/^A 1 of/, "An arming sword of").replace(/^A axe/, "An axe"); }   // v7.0.0: how older saves wrote it down
  for (const k in SF(s).forged) C.BLADES[k] = Object.assign({ at: "nowhere" }, SF(s).forged[k]); }
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); if (s.sf) teach(s); };
BL.bladeName = b => C.BLADES[b] ? C.BLADES[b].name : b;

/* ================= theft ================= */
// steal a house's blade: a hard spy mission. The holding's liege is the house you rob.
C.MISSIONS.stealblade = { cost: 200, name: "Steal a starfall blade", kind: "spy", base: 0.3, left: 2, desc: "Lift a named blade from a great hall. If it works, it's yours; they'll know someone took it, and want it back.", tgt: "blade", blame: 30 };
const _mt = BL.missionTargets;
BL.missionTargets = function (s, type) {
  if (type !== "stealblade") return _mt(s, type);
  const out = []; if (!s.crown || !s.realm) return out;
  for (const b in s.crown.blades) {
    const at = s.crown.blades[b].at, r = s.realm.hold[at]; if (!r || r.liege === "you") continue;
    out.push({ key: "x:" + at, name: `${BL.bladeName(b)}, at ${hm(at)}`, house: r.liege, hard: C.BLADES[b].halloran || at === "kingsreach" ? 0.12 : 0 });
  }
  return out;
};
const _mo = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key) {
  let p = _mo(s, type, ref, key); if (type !== "stealblade" || !p) return p;
  const t = BL.missionTargets(s, "stealblade").find(x => x.key === key); return clamp(p - (t ? t.hard : 0), 0.05, 0.9);
};
const _me = BL.missionEffect;
BL.missionEffect = function (s, m, h, nm) {
  if (m.type !== "stealblade") return _me ? _me(s, m, h, nm) : "";
  const at = m.key.slice(2), b = Object.keys(s.crown.blades).find(x => s.crown.blades[x].at === at);
  if (!b) return `${nm} found the rack empty: the blade had already gone.`;
  const B = s.crown.blades[b]; B.at = "you"; B.from = h || at; if (!s.hero.blade) s.hero.blade = b;
  if (h && s.realm.houses[h]) s.realm.houses[h].op = clamp(s.realm.houses[h].op - 20, -100, 100);
  chron(s, `Stole ${BL.bladeName(b)} from ${hm(at)}.`, true);
  BL.news && BL.news(s, `${BL.bladeName(b)} has been stolen from ${hm(at)}. Nobody knows by whom.`);
  return `${nm} came back with ${BL.bladeName(b)} wrapped in sacking. ${h ? `House ${HN(h)} will tear the realm apart looking for it.` : ""} It cuts the dead, and now it's yours.`;
};
// thieves come for yours: more often for a stolen blade, less with a spymaster and a full set of Pillars
function theftSeason(s) {
  if (!s.crown || s.pending && s.pending.id === "blade_thief") return;
  const mine = BL.bladesAt(s, "you"); if (!mine.length || s.title < 3) return;
  for (const b of mine) {
    let p = 0.006 * (s.crown.blades[b].from ? 2.5 : 1);
    if (s.court && s.court.seats.spymaster) p *= 0.6;
    if (s.court && s.court.wall.length >= 3) p *= 0.7;
    if (chance(s, p)) { s.sfThief = b; s.queue.unshift("blade_thief"); return; }
  }
}
function loseBlade(s, b) {
  const B = s.crown.blades[b]; if (!B) return;
  const back = B.from && C.HOUSES[B.from] ? BL.houseKeeps(s, B.from)[0] : null;
  B.at = back || (B.from && s.realm && s.realm.hold[B.from] ? B.from : "lost"); B.from = null;
  if (s.hero.blade === b) s.hero.blade = BL.bladesAt(s, "you")[0] || null;
  chron(s, `${BL.bladeName(b)} was stolen from you.`, true);
}
ev({ id: "blade_thief", manual: 1, title: "A thief in the hall",
  text: s => { const b = s.sfThief; return b ? `A shout in the night: someone has been in your armoury. ${BL.bladeName(b)} is gone from its rack, and a shadow is going over the wall${s.crown.blades[b] && s.crown.blades[b].from ? ". Whoever sent them knew exactly where it would be" : ""}.` : "Nothing was taken."; },
  choices: [
    { t: "Go after them yourself", hint: "A fight in the dark.", go(s, h) { h.fight(s, "knight", 0.8, "You catch the thief on the river stair. They drop the bundle and draw a knife.", "blade_thief", { risk: 0.08 }); return ""; } },
    { t: "Send the Pillars", hint: "Your best sword gives chase.", show: s => s.court && s.court.wall.length > 0, go(s) {
      const b = s.sfThief; s.sfThief = null; const w = s.court.wall.slice().sort((a, c) => c.sword - a.sword)[0];
      if (chance(s, clamp(0.35 + w.sword * 0.1, 0.4, 0.85))) { w.bond = clamp(w.bond + 6, 0, 100); return `${w.name} comes back at dawn with ${BL.bladeName(b)} and a cut on ${w.sex === "f" ? "her" : "his"} cheek. The thief won't steal again.`; }
      loseBlade(s, b); return `${w.name} lost them in the alleys. ${BL.bladeName(b)} is gone.`; } },
    { t: "Let it go", hint: s => `You'd not see ${BL.bladeName(s.sfThief)} again.`, go(s) { const b = s.sfThief; s.sfThief = null; loseBlade(s, b); return `${BL.bladeName(b)} is gone. ${gain(s, { renown: -3 })}.`; } }
  ],
  after(s, h, r) { const b = s.sfThief; s.sfThief = null; if (!b) return ""; if (r === "won") return `You walk home with ${BL.bladeName(b)} in your hand. ${h.gain(s, { renown: 2 })}.`; loseBlade(s, b); return `The thief is over the wall with ${BL.bladeName(b)}.`; } });

/* ================= forging ================= */
/* The lore (Renzio's design, corrected v0.7.7): a star did fall, but not from heaven. In the First Dark, an age ago,
   when the dead came out of the north, a star of black shadow ore fell out of the Hollow and came down at Starcrest.
   The old smiths burned it clean in holy fire and forged the blades; when it ran out, they followed its road down into
   the Hollow for more. Raw, the ore pulls toward the dead; burned clean, it became the only steel that cuts them. The common folk think all of it,
   the Hollow, the First Dark, the walking dead, is a tale for children. Only someone who can walk the Hollow can find more. */
// great blades: enough iron for two swords when melted
// v1.1.1: Aurel's blade is a spear now (Zenith); only Greyveil is a great blade
C.BLADES.greyveil.great = 1; C.BLADES.greyveil.desc = "A huge northern greatsword that never rusts in the snow. Melted down, it would make two swords.";
// 1. iron out of the Hollow: only a necromancer can walk there, and the deep places hold little
const gen = s => (s.dyn && s.dyn.gen) || 1;
// rarity (Renzio's call): your first find comes soon after you're a Lord; after that, at most two finds in a generation
// v1.1.2 (Renzio): a find is random, 1 measure half the time, 2 a third, 3 rarely, so a greatsword means saving up
BL.ironThisGen = s => SF(s).foundGen === gen(s) && (SF(s).genN || 1) >= 2;
BL.oreFind = s => { const r = X.rnd(s); return r < 0.5 ? 1 : r < 0.85 ? 2 : 3; };
BL.foundOre = (s, n) => found(s, n);   // v1.6.8: Hollow warbands can turn up iron
const found = (s, n) => { const F = SF(s); F.genN = F.foundGen === gen(s) ? (F.genN || 1) + 1 : 1; F.foundGen = gen(s); F.raw += n; F.stars++; return n; };
BL.canSeekIron = s => !s.origin ? "Only someone who can walk the Hollow can look there." : BL.artRankRaw(s) < 2 ? "You'd need C rank necromancy to go that deep." : s.hero.mana < 30 ? "Needs 30 mana." : !SF(s).stars ? "Your dead haven't shown you the way yet." : BL.ironThisGen(s) ? "You've found iron twice this lifetime. The deep Hollow gives up no more to you." : "";
const _ext = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext) _ext(s, add);
  // v3.1.2: once your dead have shown you the way, go down after the first iron whenever you like
  if (s.origin && s.title >= 4 && s.crown && !SF(s).stars && SF(s).calledAt != null) add("hollowcall", "Follow your dead down", "They know where the old smiths found black iron, past the grey where they rest. 30 mana and a season's walk. Something will be waiting.", s.hero.mana >= 30, s.hero.mana < 30 ? "Needs 30 mana." : "");
  if (s.origin && s.title >= 4 && s.crown && SF(s).stars > 0) { const why = BL.canSeekIron(s); add("hollowiron", "Seek star iron below", "Walk the deep Hollow looking for black iron where the old smiths found it. 30 mana. Rare, and things live down there.", !why, why); }
};
X.ACT.hollowcall = function (s) {
  if (SF(s).stars || s.hero.mana < 30) { say(s, s.hero.mana < 30 ? "Needs 30 mana." : "You've found the way already."); return; }
  goDown(s, BL.H);
};
X.ACT.hollowiron = function (s) {
  const why = BL.canSeekIron(s); if (why) { say(s, why); return; }
  const F = SF(s); s.hero.mana -= 30; F.walks = (F.walks || 0) + 1; X.addNecro(s, 6);
  const first = F.walks === 1 ? " The nursery tales say the first smiths came this way. Down here, they don't sound like tales." : "";
  const p = clamp(0.02 + (BL.artRankRaw(s) - 2) * 0.004, 0.02, 0.03);
  if (chance(s, p)) {
    const n = found(s, BL.oreFind(s)); chron(s, `Found raw starfall iron in the deep Hollow (${n} measure${n > 1 ? "s" : ""}).`, true);
    say(s, `Far down, past where your dead rest, the grey gives way to black. Something lies there half sunk in it, heavy as a millstone and cold enough to burn: raw star iron, the stuff of the old blades: ${n} measure${n > 1 ? "s" : ""}. It pulls at you as you carry it out.${first} It has to be burned clean before it's forged, or it stays the Hollow's.`); return;
  }
  if (chance(s, 0.25)) { BL.startFight(s, X.foeFrom(s, "hollowthing", 1), { kind: "hollow", hollow: 1, witnesses: false, flee: true, yield: false, summon: true, risk: 0.06, done: "hollowThing", data: {} }, "Something that was never alive comes up out of the grey and puts itself between you and the way out."); return; }
  say(s, pick(s, ["Grey, and more grey. The deep Hollow goes on further than you can walk in a season.", "You find the marks of tools in the black stone, older than any house. Someone dug here once, and took it all.", "You walk until your mana runs thin. Nothing but the dead, and the cold."]) + first);
};
function goDown(s, h) { const F = SF(s); s.hero.mana -= 30; F.calls = (F.calls || 0) + 1; F.walks = (F.walks || 0) + 1; X.addNecro(s, 10);
      h.fight(s, "hollowthing", 0.9, "Far below where your dead rest, the grey turns black. Something that was never alive is curled around a lump of dark iron, and it uncurls as you come.", "hollow_call", { risk: 0.05 }); if (s.pending && s.pending.type === "fight") Object.assign(s.pending.ctx, { hollow: 1, summon: true, witnesses: false });
}
// your first iron: once you're a Lord, your dead show you the way down, as a mission of its own (Renzio's call)
function callSeason(s) {
  const F = SF(s); if (!s.origin || s.title < 4 || !s.crown || F.stars || s.dead) return;
  if (F.calledAt != null) return;   // v3.1.2: shown once; after that you go down when you choose (Follow your dead down)
  if (s.queue.includes("hollow_call") || (s.pending && s.pending.id === "hollow_call")) return;
  F.calledAt = s.turn; s.queue.push("hollow_call");
}
ev({ id: "hollow_call", manual: 1, valid: s => s.origin && !SF(s).stars, title: "Black iron in the deep Hollow",
  text: s => `${SF(s).calls ? "Your dead are at it again." : "Since you took your seat, your dead have been restless."} At night they turn their empty faces downward, past the grey where they rest, toward something deep and cold. In the nursery tales, when the fallen star's iron ran out, the first smiths went down into a land under the world for more. Your dead seem to know the way.`,
  choices: [
    { t: "Go down after it", hint: "30 mana and a season's walk through the deep Hollow. Something will be waiting.", req: s => s.hero.mana < 30 ? "Needs 30 mana." : null, go(s, h) { goDown(s, h); return ""; } },
    // v3.1.2 (Renzio): go down when you choose, not when they next nag: a night action waits for you
    { t: "Not yet", hint: "Go down whenever you're ready: Follow your dead down, with your night's work. 30 mana.", go(s) { SF(s).calls = (SF(s).calls || 0) + 1; return "You hold your dead still. They'll take you down whenever you ask: Follow your dead down, with your night's work."; } }
  ],
  after(s, h, r) {
    if (r !== "won") return "You climb back out with nothing but cold hands. The iron is still down there; your dead will show you the way again.";
    found(s, 2); chron(s, "Brought raw starfall iron up out of the deep Hollow (2 measures).", true);
    return "The thing comes apart into grey dust. The lump it guarded is heavy as a millstone and cold enough to burn: raw star iron, the stuff of the old blades. It has to be burned clean before it's forged, or it stays the Hollow's. The rest of the deep Hollow won't give up its iron so easily again.";
  } });
X.DONE.hollowThing = function (s, r) { if (r === "won") { X.addNecro(s, 10); say(s, "It comes apart into grey dust. Whatever it was guarding, it was not iron, this time."); } };
C.FOES.hollowthing = { name: "a thing of the deep Hollow", hp: 70, atk: 14, def: 3, undead: 1, deceit: 0.2 };
// 2. the old way: the Hallorans teach it, or your scholar works it out over years
BL.forgeLore = s => Math.round(SF(s).lore);
function loreSeason(s) {
  const F = SF(s); if (F.lore >= 100 || s.title < 4 || !s.crown) return;
  const hall = s.realm && s.realm.hold.starcrest && (s.realm.hold.starcrest.liege === "you" || BL.bladesAt(s, "you").includes("embertide"));
  if (hall && !F.taught) { F.taught = 1; F.lore = Math.max(F.lore, 60); say(s, "The Halloran smiths of Starcrest have shown you how starfall iron is worked: the slow fire, the salt, the songs, and a family story even they half-believe: that the star which fell at Starcrest came not from heaven but out of a grey land under the world, in the First Dark, and had to be burned clean in holy fire before it could be worked. Your own smiths could finish learning it."); chron(s, "Learned the old way of starfall iron from the Hallorans.", true); }
  const sch = s.court && s.court.seats.scholar ? BL.seatWork(s, "scholar") : 0, lib = BL.hasBuilding && BL.hasBuilding(s, "library");
  if ((F.iron > 0 || F.raw > 0 || BL.bladesAt(s, "you").length) && (sch || hall)) F.lore = clamp(F.lore + (sch ? 0.25 + sch * 0.12 : 0) * (lib ? 2 : 1) + (hall ? 1 : 0), 0, 100);
  if (F.lore >= 100 && !F.ready) { F.ready = 1; say(s, "Your smiths think they have it: the way to work starfall iron. You could forge a blade."); }
}
// 3. the forge. how: "iron" (clean iron left from a great blade), "fire" (burn raw Hollow iron clean with your own Fire),
// "church" (have a priest bless the fire: they will ask where the iron came from), "taint" (forge it raw), or melt a blade (from)
BL.forgeCost = s => Math.round(400 + 300 * Math.max(0, s.title - 3));
BL.forgeWays = s => { const F = SF(s), w = []; if (F.iron > 0) w.push("iron"); if (F.raw > 0) { w.push("fire", "church", "taint"); } return w; };
BL.canForge = (s, from, how) => {
  const F = SF(s); how = how || (from ? "melt" : F.iron > 0 ? "iron" : "fire");
  if (from) { if (!(s.crown.blades[from] && s.crown.blades[from].at === "you")) return "You don't hold that blade."; }
  else if (how === "iron") { if (F.iron < 1) return "You have no clean star iron."; }
  else if (!F.raw) return "You have no star iron. Only the deep Hollow holds more, or an old blade you could melt down.";
  if (F.lore < 100) return `Your smiths don't know the old way yet (${Math.round(F.lore)}%).`;
  const extra = how === "church" ? 600 : 0;
  if (s.gold < BL.forgeCost(s) + extra) return "Not enough gold.";
  if (how === "fire" && BL.fireRank(s) < 1) return "Burning it clean takes Fire at D rank.";
  if (how === "fire" && s.hero.mana < 30) return "Needs 30 mana.";
  return "";
};
BL.forgeBlade = function (s, name, from, how) {
  const F = SF(s); how = from ? "melt" : how || (F.iron > 0 ? "iron" : "fire");
  const why = BL.canForge(s, from, how); if (why) return why;
  s.gold -= BL.forgeCost(s); F.n++;
  let pre = "", post = "";
  if (from) { const B = s.crown.blades[from], great = C.BLADES[from].great; pre = `${BL.bladeName(from)} goes into the fire and doesn't come out. `; B.at = "nowhere"; if (s.hero.blade === from) s.hero.blade = null;
    if (B.from && s.realm && s.realm.houses[B.from]) s.realm.houses[B.from].op = clamp(s.realm.houses[B.from].op - 15, -100, 100);
    if (great) { F.iron++; post = " There's iron enough left over for a second blade."; }
    chron(s, `Melted down ${BL.bladeName(from)} to forge a new blade.`, true); }
  else if (how === "iron") F.iron--;
  else {
    F.raw--;
    if (how === "fire") { s.hero.mana -= 30; BL.addFire && BL.addFire(s, 20); pre = "Three nights, alone with the forge and your own fire. The black iron screams as it burns clean. ";
      if (!(s.crown && s.crown.revealed) && chance(s, clamp(0.22 - s.hero.stats.cunning * 0.012, 0.06, 0.22))) {
        post = ` A smith's boy saw the fire come from your hands. ${gain(s, { suspicion: 8 })}.`;
        if (BL.callTrial && s.title >= 3 && chance(s, 0.4)) { s.sfTrial = 1; } } }
    else if (how === "church") { s.gold -= 600; pre = "A priest blesses the fire and sings over the iron for three nights. He asks, more than once, where it came from. "; post = ` ${gain(s, { suspicion: 10 })}.`; }
    else { pre = "You forge it raw, unburned. It comes out black, and cold, and it never warms in your hand. "; post = " It cuts harder than any clean blade. Somewhere in the north, something turns its head."; }
  }
  const nm = String(name || "").trim().slice(0, 28) || `${s.house ? s.house.name : s.hero.name.split(" ")[0]}'s Star`;
  const key = `forged${F.n}_${s.turn}`, taint = how === "taint";
  F.forged[key] = { name: nm, desc: taint ? "Forged raw out of Hollow iron, never burned clean. It cuts like nothing else, and the dead turn toward it." : `Forged in your own hall from starfall iron, the first in an age. ${pick(s, ["Dark as a winter night, with a white thread in the grain.", "It rings like a bell when drawn.", "Lighter than it should be, and never quite cold.", "Faint stars glitter in the steel when the light is low."])}`, forged: 1, tainted: taint ? 1 : 0, maker: s.hero.name };
  teach(s); s.crown.blades[key] = { at: "you" }; if (!s.hero.blade) s.hero.blade = key;
  gain(s, { renown: 25 }); if (s.pop) s.pop.fav = clamp(s.pop.fav + 4, 0, 100);
  if (s.realm) for (const id of BL.sworn(s)) { const L = s.realm.hold[id].lord; L.op = clamp(L.op + 4, 0, 100); }
  chron(s, `Forged ${nm}, a new blade of starfall iron, the first in an age${taint ? ", and never cleansed" : ""}.`, true);
  if (s.sfTrial) { s.sfTrial = 0; BL.callTrial(s, { kind: "magic", stakes: "yield" }); post += " The Church demands a trial."; }
  return `${pre}${nm} comes out of the slow fire on the third night. Smiths from three houses come to see it. +25 renown, and your lords are proud to serve you.${post}`;
};
// a raw blade cuts harder, and draws the Gloam on
const _sp = BL.swordPow;
BL.swordPow = s => _sp(s) + (s.hero.blade && C.BLADES[s.hero.blade] && C.BLADES[s.hero.blade].tainted ? 2.5 : 0);
function taintSeason(s) {
  if (!s.crown || !s.dark) return;
  const n = BL.bladesAt(s, "you").filter(b => C.BLADES[b] && C.BLADES[b].tainted).length;
  if (n) s.dark.pressure = clamp(s.dark.pressure + 0.6 * n, 0, 100);
}

/* ---------- the first smith: raise him and he knows the old way ---------- */
// Wendric, first of the Hallorans, lies under the burnt ring in the Ashen Reach, where he burned the Hollow's iron clean.
BL.canRaiseSmith = s => SF(s).smith ? "He already works your forge." : !s.origin ? "Only a necromancer can raise him." : !(s.dark && s.dark.ring) ? "You'd have to find the burnt ring in the Ashen Reach first." : BL.artRankRaw(s) < 2 ? "You'd need C rank necromancy to raise a man that old." : s.hero.mana < 40 ? "Needs 40 mana." : "";
const _ext2 = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext2) _ext2(s, add);
  const F = SF(s);
  if (s.origin && s.title >= 4 && s.crown && s.dark && s.dark.ring && !F.smith) { const why = BL.canRaiseSmith(s); add("raisesmith", "Raise the first smith", "Wendric Halloran lies under the burnt ring. Raised, he knows the old way of starfall iron. 40 mana, by night.", !why, why); }
};
X.ACT.raisesmith = function (s) {
  const why = BL.canRaiseSmith(s); if (why) { say(s, why); return; }
  const F = SF(s); s.hero.mana -= 40; X.addNecro(s, 12);
  F.smith = 1; F.lore = 100; F.ready = 1;
  let t = "Under the ring of burnt stones there's a barrow nobody remembers, and in it a big man with burnt hands. He sits up. He looks at the black stones, then at you, and asks for his hammer. Wendric Halloran, first of the starfall smiths, knows the old way better than anyone alive, because nobody alive knows it. He'll work your forge by night. He can't make fire any more; that part is yours.";
  if (!(s.crown && s.crown.revealed) && chance(s, 0.2)) t += ` A shepherd saw lights at the ring. ${gain(s, { suspicion: 4 })}.`;
  chron(s, "Raised Wendric Halloran, the first starfall smith, from under the burnt ring.", true); say(s, t);
};

/* ---------- a new blade raises questions ---------- */
const _gb = BL.giveBlade;
BL.giveBlade = function (s, b, coId) {
  const c = s.companies.find(x => x.id === coId), cap0 = c && c.captain, r = _gb(s, b, coId);
  if (!r || !cap0 || !C.BLADES[b] || !C.BLADES[b].forged || !s.origin || cap0.knows || (s.crown && s.crown.revealed)) return r;
  const loyal = (cap0.bond || 0) >= 70;
  if (loyal && chance(s, 0.7)) return `${r} ${cap0.name} doesn't ask where a new starfall blade came from. ${cap0.sex === "f" ? "She" : "He"} just kneels.`;
  if (chance(s, 0.6)) return `${r} The whole camp wants to know where a new starfall blade came from, when there hasn't been one in an age. ${gain(s, { suspicion: 6 })}.`;
  cap0.suspects = 1; cap0.bond = clamp((cap0.bond || 0) - 10, 0, 100);
  return `${r} ${cap0.name} turns it in the firelight a long time, and looks at you differently after. ${cap0.sex === "f" ? "She" : "He"} has started to wonder.`;
};

/* ---------- lore glue (Renzio's OK, v0.6.9) ---------- */
// the burnt ring is where the old smiths burned the Hollow's iron clean
if (C.WILDLANDS && C.WILDLANDS.ashreach) { C.WILDLANDS.ashreach.desc += " The old songs say smiths worked there once, in a fire that burned for a hundred years."; if (C.PLACES.ashreach) C.PLACES.ashreach.desc = C.WILDLANDS.ashreach.desc; }
const evById = id => E.find(e => e.id === id);
const ff = evById("fire_found");
if (ff) { const t0 = ff.text; ff.text = s => { const t = typeof t0 === "function" ? t0(s) : t0; return s.evArg && s.evArg[0] === "tower" ? t : t + " This was a forge, once. The fire that burned here was kept burning on purpose."; }; }
// when the Gloam comes, the nursery tales turn out to be true
const gc = evById("gloam_comes");
if (gc) { const t0 = gc.text; gc.text = s => (typeof t0 === "function" ? t0(s) : t0) + (s.dark && s.dark.tide ? "" : " In every village they're saying the same thing: the old tales were true. The First Dark has come back."); const ch0 = gc.choices;
  gc.choices = ch0.map(c => Object.assign({}, c, { go(s, h) { const r = c.go(s, h); if (!SF(s).talesTrue) { SF(s).talesTrue = 1; if (s.origin && !(s.crown && s.crown.revealed)) { s.suspicion = Math.max(0, s.suspicion - 8); return `${r} With the dead walking in the north, nobody has time to wonder about you. (−8 suspicion)`; } } return r; } })); }

const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); theftSeason(s); loreSeason(s); taintSeason(s); callSeason(s); };

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
