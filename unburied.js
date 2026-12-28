/* Bloodline v0.7.0: the Unburied (Renzio's design). Your army of the dead gets a name, ranks and a marshal; you choose
   how many come when you summon; in the Hollow itself they come free; you can explore the deep Hollow, and post
   Unburied patrols there that bring back finds and warnings. Plus taming: a dire wolf of your own, and war wolves.
   Loaded after lore.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, wpick, clamp, fmt, gain, say, sys, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLUB = 1;
const ev = o => E.push(o);

C.ARMY_NAME = "the Unburied";
/* ================= ranks: named champions who earn their titles ================= */
C.UB_RANKS = [[0, "Raised"], [3, "Bound Blade"], [8, "Grave Captain"]];
const UB = s => { const H = s.hollow; H.dkXp = H.dkXp || []; while (H.dkXp.length < (H.dkNames || []).length) H.dkXp.push(0); while (H.dkXp.length > (H.dkNames || []).length) H.dkXp.pop(); if (H.patrol == null) H.patrol = 0; return H; };
BL.ub = UB;
BL.ubRank = xp => { let r = 0; C.UB_RANKS.forEach(([n], i) => { if (xp >= n) r = i; }); return r; };
BL.ubTitle = xp => C.UB_RANKS[BL.ubRank(xp)][1];
BL.marshal = s => { const H = UB(s); return H.marshal && (H.dkNames || []).includes(H.marshal) ? H.marshal : null; };
BL.setMarshal = function (s, name) {
  const H = UB(s); BL.syncDK(s); if (!H.dkNames.includes(name)) return "No such knight.";
  H.marshal = name; chron(s, `Named ${name} Marshal of ${BL.armyName(s)}.`, true);
  return `${name} kneels, and rises Marshal of ${BL.armyName(s)}. Your dead fight harder with them at the front.`;
};
// keep the record lined up when knights are bound or lost (the engine adds and drops names at the end)
const _sync = BL.syncDK;
BL.syncDK = function (s) { _sync(s); UB(s); const H0 = s.hollow; if (H0.armSk > (H0.skeleton || 0)) H0.armSk = H0.skeleton || 0; if (H0.armGh > (H0.ghoul || 0)) H0.armGh = H0.ghoul || 0; if (s.hollow.marshal && !s.hollow.dkNames.includes(s.hollow.marshal)) { say(s, `${s.hollow.marshal} isn't in the Hollow any more. Your dead have no marshal.`); s.hollow.marshal = null; } };
// how much stronger a summon is: knights' ranks, and the marshal
// v1.5: which knights ride out. The one you pick to lead, then the ones beside them, then the marshal, then the most blooded.
BL.dkLeadDefault = s => { const H = UB(s); if (!H.dkNames.length) return null; const m = H.dkNames.indexOf(BL.marshal(s)); if (m >= 0) return m;
  let best = 0; H.dkNames.forEach((n, i) => { if ((H.dkXp[i] || 0) > (H.dkXp[best] || 0)) best = i; }); return best; };
BL.summonDKs = function (s, sel) {
  const H = UB(s), n = Math.min((sel && sel.deathknight) || 0, H.dkNames.length), m = H.dkNames.indexOf(BL.marshal(s)), ok = i => Number.isInteger(i) && i >= 0 && i < H.dkNames.length;
  const rest = H.dkNames.map((x, i) => i).sort((a, b) => (b === m) - (a === m) || (H.dkXp[b] || 0) - (H.dkXp[a] || 0) || a - b);
  return [...new Set([sel && sel.lead, ...((sel && sel.co) || [])].filter(ok).concat(rest))].slice(0, n);
};
BL.ubBonus = function (s, sel) {
  const H = UB(s), list = sel ? BL.summonDKs(s, sel) : H.dkNames.map((x, i) => i); let b = 1;
  for (const i of list) b += BL.ubRank(H.dkXp[i] || 0) * 0.04;
  if (BL.marshal(s) && list.includes(H.dkNames.indexOf(H.marshal))) b += 0.1;
  return Math.min(b, 1.6);
};
function blooded(s, sel) { const H = UB(s); for (const i of BL.summonDKs(s, sel)) { const before = BL.ubRank(H.dkXp[i] || 0); H.dkXp[i] = (H.dkXp[i] || 0) + 1; if (BL.ubRank(H.dkXp[i]) > before) { sys(s, `[SYSTEM] ${H.dkNames[i]} is now a ${BL.ubTitle(H.dkXp[i])} of ${BL.armyName(s)}.`); } } }
const _sp = BL.summonPower;
BL.summonPower = (s, sel) => _sp(s, sel) * BL.ubBonus(s, sel) * (1 + (sel && sel.deathknight ? BL.dkCommand(s, sel).pow : 0));
/* v1.5: a death knight leads the dead, the way a captain leads the living. What they bring depends on their rank;
   the marshal brings it twice over; up to two more ride beside them and bring half of theirs. */
C.DK_LEAD = [
  { keep: 0, fear: 0, pow: 0, text: "No gift yet. Blood them and they'll earn one." },
  { keep: 0.3, fear: 0, pow: 0, text: "The dead hold: a third fewer of them are destroyed." },
  { keep: 0.3, fear: 10, pow: 0.08, text: "The dead hold, hit harder (+8%), and the enemy's nerve breaks when they rise." }
];
BL.dkCommand = function (s, sel) {
  const H = UB(s), list = BL.summonDKs(s, sel), out = { keep: 0, fear: 0, pow: 0, lead: null, name: null, rank: 0, marshal: 0, co: [] };
  if (!list.length || sel.lead == null) return out;
  const add = (i, k) => { const P = C.DK_LEAD[BL.ubRank(H.dkXp[i] || 0)]; out.keep += P.keep * k; out.fear += P.fear * k; out.pow += P.pow * k; };
  const L = list[0]; out.lead = L; out.name = H.dkNames[L]; out.rank = BL.ubRank(H.dkXp[L] || 0); out.marshal = H.dkNames[L] === BL.marshal(s) ? 1 : 0;
  add(L, out.marshal ? 2 : 1); out.co = list.slice(1, 1 + ((sel.co || []).length)); for (const i of out.co) add(i, 0.5);
  out.keep = Math.min(0.7, out.keep); out.fear = Math.min(25, out.fear); out.pow = Math.min(0.25, out.pow);
  return out;
};
// the picks survive the slider and the presets: a lead is always named when knights ride
const _cs2 = BL.clampSummon;
BL.clampSummon = function (s, sel, where) {
  const out = _cs2(s, sel, where), H = UB(s), ok = i => Number.isInteger(i) && i >= 0 && i < H.dkNames.length;
  if (!out.deathknight) return out;
  const lead = ok(sel.lead) ? sel.lead : BL.dkLeadDefault(s), co = [...new Set((sel.co || []).filter(i => ok(i) && i !== lead))].slice(0, 2);
  const list = [lead, ...co].slice(0, out.deathknight); out.lead = list[0]; out.co = list.slice(1);
  return out;
};
// when the dead rise on a field: who leads them, and the knights go for their champion
BL.hollowRise = function (s, b, notes) {
  const sel = b.summonSel; if (!sel) return;
  const H = UB(s), cmd = BL.dkCommand(s, sel), only = o => BL.summonPower(s, Object.assign({ skeleton: 0, ghoul: 0, deathknight: 0, creatures: [] }, o)) * 0.85;
  const sk = only({ skeleton: sel.skeleton || 0 }), gh = only({ ghoul: sel.ghoul || 0 }), all = Math.max(1, b.summonPow || 1);
  b.hRole = { sk, gh, ghShare: (b.hollowShare || 0) * gh / all, keep: cmd.keep, lead: cmd.name };
  if (cmd.name) notes.push(`${cmd.name} leads them${cmd.marshal ? ", your marshal at their head" : ""}.`);
  if (cmd.fear) b.morale.them -= cmd.fear;
  // the death knights ride straight for their champion
  const ch = b.them.champion;
  if (ch && ch.name && !b.champDead && b.duel == null) for (const i of BL.summonDKs(s, sel).slice(0, 3)) {
    if (!chance(s, 0.2 + 0.08 * BL.ubRank(H.dkXp[i] || 0) + (H.dkNames[i] === BL.marshal(s) ? 0.1 : 0))) continue;
    b.champDead = 1; b.dkChamp = H.dkNames[i]; b.morale.them -= 15; H.dkXp[i] = (H.dkXp[i] || 0) + 1;
    notes.push(`${H.dkNames[i]} rides straight through their line and cuts down ${ch.name}.`); chron(s, `${H.dkNames[i]} slew ${ch.name} on the field.`, false); break;
  }
};
const _f = BL.fight;
BL.fight = function (s, move, arg) {
  const f = s.pending, had = f && f.allies; const r = _f.apply(this, arguments);
  if (move === "summon" && f && f.allies && !had) { const b = BL.ubBonus(s, s.lastSummon); f.allies.dmg *= b; f.allies.hp *= b; f.allies.max = f.allies.hp; blooded(s, s.lastSummon || {}); }
  return r;
};
const _br = BL.battleRound;
BL.battleRound = function (s, choice, arg) { const b = s.pending, had = b && b.summonSel; const r = _br.apply(this, arguments); if (choice === "summon" && b && b.summonSel && !had) blooded(s, b.summonSel); return r; };

/* ================= in the Hollow itself, your dead come free ================= */
BL.inHollow = function (s) {
  const p = s.pending; if (!p || p.type !== "fight") return false;
  if (p.ctx.hollow || (p.ctx.data && p.ctx.data.ev === "hollow_call")) return true;
  const g = s.stack[s.stack.length - 1]; return !!(g && g.type === "dungeon" && C.DUNGEONS[g.site] && C.DUNGEONS[g.site].hollow);
};
const _sc = BL.summonCost;
BL.summonCost = (s, sel, where) => where === "fight" && BL.inHollow(s) ? 0 : _sc(s, sel, where);
// in the Hollow nobody living can see, and there's no cap on how many come: it's their home
const _cs = BL.clampSummon;
BL.clampSummon = (s, sel, where) => _cs(s, sel, where === "fight" && BL.inHollow(s) ? "hollow" : where);
// choose how many come: a share of everything you'd send
// v1.5.1 (Renzio): the slider goes down to 0 (no dead, beasts only); pass the beasts you picked and they stay as picked
BL.summonShare = function (s, share, where, cres, keep) {
  const all = BL.summonPreset(s, "all", where), k = clamp(share, 0, 1);
  return BL.clampSummon(s, Object.assign({}, keep || {}, { skeleton: Math.round((all.skeleton || 0) * k), ghoul: Math.round((all.ghoul || 0) * k), deathknight: Math.round((all.deathknight || 0) * k), creatures: cres ? cres : k >= 1 ? all.creatures : all.creatures.slice(0, Math.round(all.creatures.length * k)) }), where);
};

/* ================= exploring the deep Hollow ================= */
C.DUNGEONS.deephollow = { name: "the deep Hollow", place: "ashreach", tier: 2, floors: [4, 6], foes: ["hollowthing", "hollowshade", "hollowthing", "hollowhound"], boss: "firstknight", gold: [10, 30], hollow: 1,
  desc: "Under the grey where your dead rest. Your dead come free here, and nothing down here has a soul to raise." };
Object.assign(C.FOES, {
  hollowshade: { name: "a shade with no face", hp: 55, atk: 13, def: 1, undead: 1, deceit: 0.3 },
  hollowhound: { name: "a hound of the deep Hollow", hp: 60, atk: 15, def: 2, undead: 1 },
  firstknight: { name: "a knight of the First Dark", hp: 150, atk: 19, def: 5, undead: 1, boss: 1, deceit: 0.2 }
});
const ROOM = {
  fight: null, trap: "The grey floor gives way here into something darker. A wrong step and you'd fall forever.",
  shrine: "A cairn of black stones, and offerings on it: rings, a child's shoe. Someone living came here, long ago.",
  treasure: "Things the dead brought down with them: purses, rings, a sword hilt.", door: "A gate of black iron set into nothing, carved with the old smiths' marks.",
  rest: "A quiet place. Your own dead stand around you without being asked.", bones: "Souls that never found rest drift here like fog. They could be bound.",
  inscription: "Words scratched into the black stone by someone living: names, and a warning about the north."
};
function hollowRoom(s) { const g = s.pending; if (!g || g.type !== "dungeon" || g.site !== "deephollow" || !g.room || g.room.hk === g.floor) return; g.room.hk = g.floor; g.corpses = 0;
  if (g.room.kind === "boss") g.room.text = "At the bottom of the deep Hollow a knight in old black armour sits on a cairn of swords. He has been waiting since the First Dark, and he stands.";
  else if (ROOM[g.room.kind]) g.room.text = ROOM[g.room.kind]; }
const _dg = BL.dungeon;
BL.dungeon = function (s, id) { const r = _dg.apply(this, arguments); hollowRoom(s); const g = s.pending; if (g && g.type === "dungeon" && g.site === "deephollow") g.corpses = 0; return r; };
const _dgDone = X.DONE.dgFight;
X.DONE.dgFight = function (s, r, d, f) { _dgDone.call(this, s, r, d, f); const g = s.pending; if (g && g.type === "dungeon" && g.site === "deephollow") { g.corpses = 0; if (f.foe.boss && r === "won") { const H = UB(s); H.deepCleared = (H.deepCleared || 0) + 1; if (chance(s, 0.4) && s.hero.stats.arcana < 20) { s.hero.stats.arcana++; sys(s, `[SYSTEM] Something of the deep stays in you. Arcana ${s.hero.stats.arcana - 1} → ${s.hero.stats.arcana}.`); }
    if ((H.firstKnights || 0) < 3) { H.firstKnights = (H.firstKnights || 0) + 1; g.room.text = "The knight of the First Dark goes down on one knee, and stays there. He has a soul, and it's tired. You could bind him."; }
    else { g.champions = []; g.room.text = "The knight crumbles to grey dust. There was nothing left in him to bind: the deep Hollow had worn him away."; } } } };
BL.canExplore = s => !s.origin ? "Only a necromancer can go down there." : BL.artRankRaw(s) < 1 ? "You'd need D rank necromancy to go that deep." : s.hero.hp < BL.maxHp(s) * 0.5 ? "You're too hurt." : s.hero.mana < 20 ? "Needs 20 mana to open the way down." : UB(s).lastDeep != null && s.turn - UB(s).lastDeep < 4 ? "The deep Hollow is still stirred up from your last visit. Give it a year." : "";
X.ACT.hollowexplore = function (s) { const why = BL.canExplore(s); if (why) { say(s, why); return; } s.hero.mana -= 20; UB(s).lastDeep = s.turn; X.ACT.delve(s, { site: "deephollow" }); hollowRoom(s); };

/* ================= patrols of the Unburied in the deep Hollow ================= */
BL.postPatrol = function (s, n) {
  const H = UB(s); n = Math.round(n);
  if (n > 0) { n = Math.min(n, H.skeleton || 0); H.skeleton -= n; H.patrol += n; return n ? `${n} ${n === 1 ? "skeleton walks" : "skeletons walk"} down into the deep Hollow to keep watch.` : "You have no skeletons to spare."; }
  n = Math.min(-n, H.patrol); H.patrol -= n; H.skeleton += n; return `${n} ${n === 1 ? "skeleton comes" : "skeletons come"} back up out of the deep.`;
};
const _hu = BL.hollowUsed;
BL.hollowUsed = s => _hu(s) + (s.hollow.patrol || 0);
function patrolSeason(s) {
  const H = UB(s); if (!s.origin || H.patrol < 10) return;
  const p = clamp(H.patrol / 300, 0.05, 0.45) * (BL.marshal(s) ? 1.25 : 1);
  if (!chance(s, p)) return;
  const k = wpick(s, [["souls", 30], ["goods", 25], ["lore", 15], ["warn", s.dark && !BL.gloamActive(s) ? 12 : 0], ["attack", 18], ["knight", (H.firstKnights || 0) < 3 ? 4 : 0]]);
  if (k === "souls") { const n = ri(s, 6, 20); H.skeleton += n; say(s, `Your patrol in the deep Hollow came back with ${n} lost souls, bound and willing.`); }
  else if (k === "goods") { const g = ri(s, 40, 140); s.gold += g; say(s, `Your patrol found what the dead brought down with them: rings and coin. +${g} gold.`); }
  else if (k === "lore" && BL.bindOldSmith && s.title >= 4 && s.crown && (BL.smiths(s).dead || 0) < 3 && chance(s, 0.12)) say(s, "Your patrol comes back with someone new walking among them. " + BL.bindOldSmith(s));
  else if (k === "lore") { X.addNecro(s, 25); const F = BL.sf && BL.sf(s); if (F && F.lore < 100 && chance(s, 0.4)) { F.lore = Math.min(100, F.lore + 8); say(s, "Your patrol found the old smiths' marks on the black stone and brought you rubbings. +8% on the old way of starfall iron."); } else say(s, "Your patrol found writing in the deep, older than any house. +25 necromancy."); }
  else if (k === "warn") { s.dark.pressure = Math.max(0, s.dark.pressure - 4); say(s, "Your patrol felt the deep Hollow pull north, like a tide, and followed it until they saw something grey gathering beyond the Teeth. You know where it's coming from, now, and you can be ready."); chron(s, "Your patrols in the deep Hollow saw the Gloam gathering.", true); }
  else if (k === "attack") { const n = Math.max(1, Math.round(H.patrol * rf(s, 0.1, 0.25))); H.patrol -= n; say(s, `Something in the deep Hollow fell on your patrol. ${n} of them didn't come back.`); }
  else if (k === "knight") { H.firstKnights = (H.firstKnights || 0) + 1; BL.syncDK(s); H.deathknight = (H.deathknight || 0) + 1; const nm = BL.dkUnique(s, `${pick(s, C.NAMES.m)} of the First Dark`); H.dkNames.push(nm); UB(s); H.dkXp[H.dkXp.length - 1] = 3; sys(s, `[SYSTEM] ${nm} joins ${BL.armyName(s)} as a Bound Blade.`); chron(s, `Your patrol brought back ${nm}, a knight who fell in the First Dark.`, true); say(s, `Your patrol brought someone back: a knight in old black armour who fell in the First Dark and has walked the deep Hollow ever since. He kneels to you.`); }
}
// starfall iron burns the dead: your patrols can't carry it, so they never bring it back

/* ================= taming: a dire wolf of your own, and war wolves ================= */
C.UNITS.warwolves = { name: "War wolves", plural: "war wolves", cls: "cav", power: 1.7, hire: 0, wage: 0.6, min: 0 };
/* v1.2: each start region has a beast you can raise from young (Renzio: regional beasts). s.wolf keeps its name for old
   saves; s.wolf.kind says which beast it is (none: a dire wolf). */
C.UNITS.warbears = { name: "War bears", plural: "war bears", cls: "inf", power: 2.6, hire: 0, wage: 1.2, min: 0 };
C.UNITS.huntcats = { name: "Hunting cats", plural: "hunting cats", cls: "cav", power: 1.5, hire: 0, wage: 0.5, min: 0 };
C.UNITS.wardrakes = { name: "War drakes", plural: "war drakes", cls: "inf", power: 2.0, hire: 0, wage: 0.8, min: 0 };
C.TAMES = {
  direwolves: { one: "dire wolf", young: "pup", unit: "warwolves", pack: "Pack", grow: 8, pow: 2, cap: 20, size: "the size of a pony", what: "goes for their throat",
    names: ["Ash", "Thorn", "Grey", "Smoke", "Fang", "Winter", "Shade", "Bram"] },
  snowbears: { one: "snow bear", young: "cub", unit: "warbears", pack: "Bears", grow: 12, pow: 3, cap: 10, size: "taller than a man when it stands", what: "breaks shields with one blow",
    names: ["Frost", "Bruna", "Hob", "Birch", "Rime", "Old Snow", "Moss", "Tor"], title: "A cub in the den",
    text: "The bears are dead. Behind the den's hanging icicles something small and white is crying: a cub, all paws and fury.",
    take: "Raise it yourself. A snow bear grows slowly and never forgets who fed it.",
    took: n => `You wrap it in your cloak and it bites you twice on the way home. You call it ${n}. In three years it will stand taller than you.` },
  dunecats: { one: "dune cat", young: "kitten", unit: "huntcats", pack: "Pride", grow: 6, pow: 1.5, cap: 24, size: "long as a hound and twice as quick", what: "takes the hamstring",
    names: ["Saffron", "Ember", "Dust", "Sable", "Cinder", "Honey", "Ochre", "Whisper"], title: "A kitten in the rocks",
    text: "The pride is dead. In a hollow under the rocks a kitten spits at you, ears flat, the colour of sand.",
    take: "Raise it yourself. A dune cat is grown in a year and a half, and hunts at your side.",
    took: n => `It rides home inside your shirt, growling. You call it ${n}. By next summer it will outrun your horse.` },
  bogdrakes: { one: "bog drake", young: "egg", unit: "wardrakes", pack: "Drakes", grow: 10, pow: 2.5, cap: 16, size: "the length of a boat", what: "drags them down into the mud",
    names: ["Mire", "Silt", "Gloam", "Reed", "Old Jaw", "Peat", "Murk", "Slick"], title: "An egg in the reeds",
    text: "The drakes are dead. In the reeds is a nest, and one egg in it, warm and leathery, rocking a little.",
    take: "Hatch it yourself. A bog drake grows for years and only ever knows one master.",
    took: n => `You keep it by the fire. Three nights later it hatches and bites the dog. You call it ${n}.` }
};
const W = s => s.wolf;
BL.wolf = W;
BL.tameOf = s => C.TAMES[(s.wolf && s.wolf.kind) || "direwolves"];
const _hd = X.DONE.huntDone;
// v1.8.8 (Renzio: "weird that I kill the pack and then adopt one of them"): a hunt brings loot and renown only. The beast
// comes by its own story in each land (below). The old den events stay for saves that already have one queued.
X.DONE.huntDone = function (s, r, d) { _hd.call(this, s, r, d); };
// taking a young beast: it has a name only once you give it one (the event's result asks; the bot keeps the suggestion)
function takeBeast(s, k, older) {
  const T = C.TAMES[k]; s.wolf = { kind: k === "direwolves" ? undefined : k, name: pick(s, T.names), born: s.turn - (older || 0), alive: 1, pack: 0, unnamed: 1 };
  if (!s.wolf.kind) delete s.wolf.kind; return s.wolf;
}
BL.nameBeast = function (s, name) {
  const w = s.wolf; if (!w) return ""; const nm = String(name || "").replace(/\s+/g, " ").trim().slice(0, 24); if (nm) w.name = nm;
  const T = BL.tameOf(s), first = w.unnamed; w.unnamed = 0;
  if (first) chron(s, `Took in a ${T.one} ${T.young === "egg" ? "hatchling" : T.young} and named it ${w.name}.`, true);
  return first ? "" : `Your ${T.one} is ${w.name} now.`;
};
const _evc = BL.eventContinue;
BL.eventContinue = function (s) { if (s.wolf && s.wolf.unnamed) BL.nameBeast(s, ""); return _evc.apply(this, arguments); };
const land = k => s => !s.wolf && BL.start(s).tame === k && s.turn >= 4 && !s.flags.tameGate;
const NAMEIT = " It needs a name.";
ev({ id: "tame_snare", cd: 24, w: 2, when: land("direwolves"), title: "A wolf in a snare",
  text: "Your huntsman finds a she-wolf in {forest} with a poacher's iron on her leg, three days caught and too weak to snarl. A pup lies against her belly, grey and too big for its age, and it growls at you with everything it has.",
  choices: [
    { t: "End her pain and take the pup", hint: "Raise it yourself. A dire wolf grows fast, and only ever has one master.", go(s) { takeBeast(s, "direwolves"); return "You make it quick. The pup chews your glove all the way home, then sleeps by your fire as if it always had." + NAMEIT; } },
    { t: "Free her", hint: "She might live, if she can still hunt.", go(s) { s.flags.tameGate = s.turn + ri(s, 3, 5); if (BL.judgeChoice) BL.judgeChoice(s, "mercy"); return "The iron comes off. She drags herself into the pines, and the pup goes with her without looking back."; } },
    { t: "Leave them", go: () => "The poacher can come back for his iron. Some things aren't yours to mend." }
  ] });
ev({ id: "tame_slide", cd: 24, w: 2, when: land("snowbears"), title: "Under the snow",
  text: "A slide came off {forest} in the night and buried the bears' den. Your men dig out the old sow, dead, and under her, alive and furious, a white cub no bigger than a hound.",
  choices: [
    { t: "Take the cub home", hint: "Raise it yourself. A snow bear grows slowly and never forgets who fed it.", go(s) { takeBeast(s, "snowbears"); return "It bites you twice on the way home. In three years it will stand taller than you." + NAMEIT; } },
    { t: "Give it to the shepherds", go: () => "The shepherds take it, uneasily. By spring they've sold it south to someone's menagerie." }
  ] });
ev({ id: "tame_cage", cd: 24, w: 2, when: land("dunecats"), title: "A kitten in a cage",
  text: "A beast-seller in {town}'s market has a dune cat kitten in a wicker cage too small to turn round in. It's stopped eating. He wants 60 gold, and says it'll be dead by Sunday otherwise.",
  choices: [
    { t: "Buy it", hint: "60 gold. A dune cat is grown in a year and a half, and hunts at your side.", req: s => s.gold < 60 ? "Needs 60 gold." : null, go(s, h) { s.gold -= 60; takeBeast(s, "dunecats"); return "It rides home inside your shirt, growling. By next summer it will outrun your horse." + NAMEIT; } },
    { t: "Buy it and let it go", hint: "60 gold. Back to the hills where it belongs.", req: s => s.gold < 60 ? "Needs 60 gold." : null, go(s) { s.gold -= 60; s.flags.tameGate = s.turn + ri(s, 3, 5); if (BL.judgeChoice) BL.judgeChoice(s, "mercy"); return "In {hills} it's gone before the cage door is fully open."; } },
    // v3.1.1 (Renzio): short of gold, ask him to hold it one season
    { t: "Ask him to hold it a season", show: s => s.gold < 60, hint: "Bring 60 gold next season, or he sells it on.", go(s) { s.flags.cageHold = s.turn; return "He spits and shakes your hand. Bring 60 gold by the end of next season. After that it goes to whoever's buying, if it's still alive."; } },
    { t: "Walk on", go: () => "The market is full of small cruelties. You can't buy them all." }
  ] });
// v3.1.1: back at the market a season later
ev({ id: "tame_cage_back", manual: 1, valid: s => !s.wolf, title: "The kitten in the cage",
  text: "The beast-seller in {town}'s market sees you coming and lifts the cage. The dune cat kitten is thinner, but alive, and it hisses at you. \"Sixty gold, like I said.\"",
  choices: [
    { t: "Buy it", hint: "60 gold. A dune cat is grown in a year and a half, and hunts at your side.", req: s => s.gold < 60 ? "Needs 60 gold." : null, go(s) { s.gold -= 60; takeBeast(s, "dunecats"); return "It rides home inside your shirt, growling. By next summer it will outrun your horse." + NAMEIT; } },
    { t: "Buy it and let it go", hint: "60 gold. Back to the hills where it belongs.", req: s => s.gold < 60 ? "Needs 60 gold." : null, go(s) { s.gold -= 60; s.flags.tameGate = s.turn + ri(s, 3, 5); if (BL.judgeChoice) BL.judgeChoice(s, "mercy"); return "In {hills} it's gone before the cage door is fully open."; } },
    { t: "Let him sell it", go: () => "A spice merchant from the south buys it that afternoon. You don't see it again." }
  ] });
ev({ id: "tame_egg", cd: 24, w: 2, when: s => land("bogdrakes")(s) && s.renown >= 10, title: "A gift from the fen",
  text: "Fen-folk from {fen} come to your door with something wrapped in wet moss: a drake's egg, warm and leathery. The water is rising in the nesting reeds and this one would have drowned. A drake raised by hand, they say, is a drake that won't take their children.",
  choices: [
    { t: "Accept it", hint: "Hatch it yourself. A bog drake grows for years and only ever knows one master.", go(s) { takeBeast(s, "bogdrakes"); return "You keep it by the fire. Three nights later it hatches and bites the dog." + NAMEIT; } },
    { t: "Send it back with thanks", go: () => "They carry it back into the reeds, disappointed. Something will hatch out there, one day." }
  ] });
/* v3.1.3 (Renzio): the beast market. A travelling beast-seller now and then brings a young beast from another land: buy it,
   ask him to hold it a season while you find the gold, or walk on. Only while you have no beast of your own. */
const BM = { direwolves: { price: 90, from: "the northern pines", how: "a dire wolf pup on a chain, all paws and teeth" },
  snowbears: { price: 140, from: "the Wintermarch", how: "a white bear cub in a crate lined with snow that's long since melted" },
  dunecats: { price: 70, from: "the southern dunes", how: "a dune cat kitten in a wicker cage, ears flat" },
  bogdrakes: { price: 160, from: "the Dusk fens", how: "a bog drake's egg in a tub of black mud, warm to the touch" } };
const bmKind = s => { const home = BL.start(s).tame || "direwolves", ks = Object.keys(BM).filter(k => k !== home && C.TAMES[k]); return ks[(s.turn * 7 + 3) % ks.length]; };
const bmBuy = (s, k) => { const B = BM[k], T = C.TAMES[k]; s.gold -= B.price; takeBeast(s, k);
  return `You count out ${B.price} gold. ${T.young === "egg" ? "The egg rides home wrapped in your cloak, and hatches in a week." : `It rides home ${k === "snowbears" ? "in its crate, roaring at every rut" : "at your feet, growling at everything"}.`} Grown, it will be ${T.size}.` + NAMEIT; };
const bmHint = k => { const T = C.TAMES[k]; return `${BM[k].price} gold. A ${T.one} from ${BM[k].from}: grown in ${Math.round(T.grow / 4 * 10) / 10 > 2 ? Math.round(T.grow / 4) + " years" : "about two years"}, ${T.size}.`; };
ev({ id: "beast_market", cd: 20, w: 1.5, when: s => !s.wolf && s.turn >= 8 && !s.flags.tameGate && s.flags.beastHold == null && s.flags.cageHold == null,
  title: "A beast-seller from far off",
  text: s => { const k = bmKind(s); return `A trader has come to {town} with a cart of cages, and in the last one, ${BM[k].how}. He swears it came from ${BM[k].from}, and wants ${BM[k].price} gold for it. "Nobody here's seen one," he says. "Nobody here will again."`; },
  choices: [
    { t: s => `Buy the ${C.TAMES[bmKind(s)].one}`, hint: s => bmHint(bmKind(s)), req: s => s.gold < BM[bmKind(s)].price ? `Needs ${BM[bmKind(s)].price} gold.` : null, go(s) { return bmBuy(s, bmKind(s)); } },
    { t: "Ask him to hold it a season", show: s => s.gold < BM[bmKind(s)].price, hint: s => `Bring ${BM[bmKind(s)].price} gold next season, or he moves on with it.`, go(s) { s.flags.beastHold = { k: bmKind(s), at: s.turn }; return `He looks you up and down, and decides your name is good for it. Bring ${BM[s.flags.beastHold.k].price} gold by the end of next season; after that his cart moves on.`; } },
    { t: "Walk on", go: () => "Beasts from far off cost more than gold. You leave it to someone with a bigger hall." }
  ] });
ev({ id: "beast_market_back", manual: 1, valid: s => !s.wolf && s.flags.beastHold && BM[s.flags.beastHold.k], title: "The beast-seller's back",
  text: s => { const k = s.flags.beastHold.k; return `The trader's cart is back in {town}, and he's kept his word: ${BM[k].how}, a little bigger than last time. "${BM[k].price} gold, my lord. Today, or I'm off down the road."`; },
  choices: [
    { t: s => `Buy the ${C.TAMES[s.flags.beastHold.k].one}`, hint: s => bmHint(s.flags.beastHold.k), req: s => s.gold < BM[s.flags.beastHold.k].price ? `Needs ${BM[s.flags.beastHold.k].price} gold.` : null, go(s) { const k = s.flags.beastHold.k; s.flags.beastHold = null; return bmBuy(s, k); } },
    { t: "Let him go", go(s) { s.flags.beastHold = null; return "His cart rolls off down the road with it. Some other lord's hall will have it."; } }
  ] });
// the one you set free comes back, a year older, and won't leave
ev({ id: "tame_gate", w: 50, when: s => !s.wolf && s.flags.tameGate && s.turn >= s.flags.tameGate,
  title: s => BL.start(s).tame === "dunecats" ? "A cat on the wall" : "A wolf at your gate",
  text: s => BL.start(s).tame === "dunecats" ? "A young dune cat has taken to sleeping on your wall in the sun, one ear notched where the cage wire caught it. The kitchens are missing a ham a day, and it watches your door like it's waiting for someone."
    : "A half-grown dire wolf has sat outside your gate for three days. Your huntsman swears it's the pup from the snare: the mother must be dead. It won't eat what the kennelmen throw it, and it won't leave.",
  choices: [
    { t: "Let it in", hint: "It chose you. It's a year grown already.", go(s) { const k = BL.start(s).tame; s.flags.tameGate = 0; takeBeast(s, k, 4); return (k === "dunecats" ? "It walks in like it owns the place, and sleeps on your bed that night." : "It walks past the kennelmen and lies down at your feet.") + NAMEIT; } },
    { t: "Drive it off", go(s) { s.flags.tameGate = 0; return "It goes, slowly, looking back. You don't see it again."; } }
  ] });
ev({ id: "tame_young", manual: 1, valid: s => !!C.TAMES[(s.evArg || [])[0]] && !s.wolf,
  title: s => C.TAMES[s.evArg[0]].title, text: s => C.TAMES[s.evArg[0]].text,
  choices: [
    { t: "Take it home", hint: s => C.TAMES[s.evArg[0]].take, go(s) { const k = s.evArg[0], T = C.TAMES[k]; s.wolf = { kind: k, name: pick(s, T.names), born: s.turn, alive: 1, pack: 0 }; chron(s, `Took a ${T.one} ${T.young}, ${s.wolf.name}, from the ${k === "bogdrakes" ? "nest" : "den"}.`, true); return T.took(s.wolf.name); } },
    { t: "Leave it", go: () => "You leave it. Something else will find it, or it will find something else." }
  ] });
ev({ id: "wolf_pup", manual: 1, title: "A pup in the den",
  text: "The pack is dead. In the back of the den something whimpers: a pup, grey and too big for its age, growling at you with everything it has.",
  choices: [
    { t: "Take it home", hint: "Raise it yourself. A dire wolf grows fast, and only ever has one master.", go(s) { s.wolf = { name: pick(s, ["Ash", "Thorn", "Grey", "Smoke", "Fang", "Winter", "Shade", "Bram"]), born: s.turn, alive: 1, pack: 0 }; chron(s, `Took a dire wolf pup, ${s.wolf.name}, from the den.`, true); return `You carry it out under your cloak. You call it ${s.wolf.name}. By spring it will be the size of a dog; in two years, the size of a pony.`; } },
    { t: "Leave it", go: () => "You leave it. Something else will find it, or it will find something else." }
  ] });
BL.wolfGrown = s => !!(s.wolf && s.wolf.alive && s.turn - s.wolf.born >= BL.tameOf(s).grow);
const _swp = BL.swordPow;
BL.swordPow = s => _swp(s) + (BL.wolfGrown(s) ? BL.tameOf(s).pow : 0);
function wolfSeason(s) {
  const w = s.wolf; if (!w || !w.alive) return;
  if (w.unnamed) BL.nameBeast(s, "");
  const age = (s.turn - w.born) / 4;
  const T = BL.tameOf(s);
  if (age >= 12 && chance(s, 0.15)) { w.alive = 0; chron(s, `${w.name}, your ${T.one}, died old, by the fire.`, true); say(s, `${w.name} died in the night, old and grey, at the foot of your bed.`); return; }
  if (BL.wolfGrown(s) && !w.grownSaid) { w.grownSaid = 1; say(s, `${w.name} is grown: ${T.size}, and goes everywhere you go. In a fight, ${w.name} ${T.what}.`); }
  // with a grown wolf and your own lands, a pack grows around it: war wolves
  if (BL.wolfGrown(s) && s.title >= 4 && s.season === 1) {
    let co = s.companies.find(c => c.type === T.unit);
    const cap0 = T.cap + (BL.hasBuilding && BL.hasBuilding(s, "barracks") ? T.cap : 0);
    if (!co) { co = X.newCompany(s, T.unit, 0, `${w.name}'s ${T.pack}`); co.house = 1; co.trained = 1; co.gear = 1; }
    BL.beastFix(s);
    if (co.men < cap0) { const n = Math.min(cap0 - co.men, ri(s, Math.max(1, Math.round(T.cap / 6)), Math.max(2, Math.round(T.cap / 3.5)))); co.men += n; if (n) say(s, `${n} more ${C.UNITS[T.unit].plural} have joined ${w.name}'s ${T.pack.toLowerCase()}. Your beast-masters are learning to fight with them.`); }
  }
}

// v1.8.2 (Renzio: "isn't war wolves just wolves? their alpha would be my dire wolf"): beast packs take no captain or lieutenants
BL.beastCo = c => !!c && Object.values(C.TAMES).some(T => T.unit === c.type);
BL.beastFix = function (s) {
  const w = s.wolf, alive = !!(w && w.alive);
  for (const c of s.companies) if (BL.beastCo(c)) {
    if (c.captain && BL.toStandouts) { BL.toStandouts(s, c.captain, c); c.captain = null; }
    for (const l of c.lts || []) if (BL.toStandouts) BL.toStandouts(s, l, c);
    delete c.vacant; c.lts = []; c.raise = 0; c.alpha = alive ? 1 : 0;
  }
};
const _ldB = BL.load; if (_ldB) BL.load = function () { const s = _ldB.apply(this, arguments); if (s && s.companies) BL.beastFix(s); return s; };
/* ================= the season and actions ================= */
const _ext = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext) _ext(s, add);
  if (s.origin) { const why = BL.canExplore(s); add("hollowexplore", "Explore the deep Hollow", `Down past where your dead rest. 20 mana to open the way; once a year. Your dead come free there. ${C.DUNGEONS.deephollow.floors.join(" to ")} floors.`, !why, why); }
};
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); patrolSeason(s); wolfSeason(s); cageSeason(s); beastHoldSeason(s); };
// v3.1.1: the held kitten comes back to you a season later
function cageSeason(s) {
  const f = s.flags; if (f.cageHold == null || s.turn < f.cageHold) return;   // held during the events after season T (turn T+1): back at the end of the next season
  f.cageHold = null; if (!s.wolf && !s.dead) s.queue.push("tame_cage_back");
}
function beastHoldSeason(s) {
  const f = s.flags, h = f.beastHold; if (!h || s.turn < h.at) return;
  if (s.wolf || s.dead) { f.beastHold = null; return; }
  if (h.sent) { f.beastHold = null; return; }   // one try: never left hanging
  h.sent = 1; s.queue.push("beast_market_back");
}
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); if (s.hollow) { UB(s); fixNames(s); } };
/* v1.1.3 (Renzio): risen champions have real names, and you can rename them */
function fixNames(s) { const H = s.hollow; (H.dkNames || []).forEach((n, i) => { if (/, risen at (the battle|the deep)$/.test(n)) { const nn = BL.champName(s, /bandit/i.test(n) ? "banditchief" : "knight"); if (H.marshal === n) H.marshal = nn; H.dkNames[i] = nn; } });
  // v1.3.7: old saves may hold two knights with one name; the later one gets told apart (the marshal keeps the first)
  (H.dkNames || []).forEach((n, i) => { if (H.dkNames.indexOf(n) < i) { const keep = H.dkNames.slice(); H.dkNames[i] = null; H.dkNames[i] = BL.dkUnique({ hollow: { dkNames: keep } }, n); } }); }
BL.renameDK = function (s, i, name) {
  const H = UB(s); name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 32); if (!name || H.dkNames[i] == null) return "";
  if (H.dkNames.some((n, j) => j !== i && n === name)) return "Another of your champions already has that name.";
  const old = H.dkNames[i]; if (H.marshal === old) H.marshal = name; H.dkNames[i] = name; return `${old} answers to ${name} now.`;
};

/* ================= v1.6.8 (Renzio's pick): Hollow warbands ================= */
// Free summons against single foes made the Hollow a sure win. Now hosts of the deep Hollow meet you army to army,
// and they grow with your dead. Only you and your dead go down there: no living company follows.
Object.assign(C.UNITS, {
  shades: { name: "Shades of the Hollow", plural: "shades", cls: "inf", power: 1.0, hire: 0, wage: 0, min: 0 },
  deephounds: { name: "Hounds of the deep", plural: "hounds", cls: "cav", power: 2.2, hire: 0, wage: 0, min: 0 }
});
C.TERRAIN.hollow = { name: "The grey", cav: 1, inf: 1, arch: 0.9, def: 1, note: "No sun, no wind, no sound. Grey to every horizon." };
// v1.6.8 (Renzio): the dead fight in their own formations down here, chosen by which dead you bring
Object.assign(C.TACTICS, {
  bonewall: { name: "Wall of bones", hollow: 1, inspo: "", desc: "Your skeletons lock the shields they were buried with. The hounds break on it.", needs: "Skeletons at least half the dead you bring." },
  gravetide: { name: "Grave tide", hollow: 1, inspo: "", desc: "The line holds while your ghouls pour round both flanks. Crushes a plain line; a charge can catch them spread out.", needs: "Ghouls a fifth of your dead or more." },
  spearhead: { name: "Knights' spearhead", hollow: 1, inspo: "", desc: "Your death knights drive straight for the heart of the host, and the rest follow them in.", needs: "Three death knights or more." }
});
Object.assign(C.MATCHUP, { bonewall: { line: 1.1, hammer: 1.14 }, gravetide: { line: 1.2, hammer: 0.95 }, spearhead: { line: 1.12, hammer: 1.1 } });
for (const a of Object.keys(C.MATCHUP)) for (const t of ["bonewall", "gravetide", "spearhead"]) if (C.MATCHUP[a][t] == null) C.MATCHUP[a][t] = 1;
for (const t of Object.keys(C.TACTICS)) for (const h of ["bonewall", "gravetide", "spearhead"]) if (C.MATCHUP[h][t] == null) C.MATCHUP[h][t] = 1;
Object.assign(C.MATCHUP.line, { bonewall: 0.92, gravetide: 0.85, spearhead: 0.9 }); Object.assign(C.MATCHUP.hammer, { bonewall: 0.88, gravetide: 1.05, spearhead: 0.93 });
const _to = BL.tacticOptions;
BL.tacticOptions = function (s) {
  const b = s.pending, all = _to.apply(this, arguments);
  if (!b || b.type !== "battle" || !b.hollowHost) return all.filter(o => !C.TACTICS[o.id].hollow);
  const q = s.hollow, n = (q.skeleton || 0) + (q.ghoul || 0) + (q.deathknight || 0) || 1;
  const why = { bonewall: (q.skeleton || 0) / n < 0.5 ? "Needs skeletons to be at least half your dead." : "", gravetide: (q.ghoul || 0) / n < 0.2 ? "Needs ghouls to be a fifth of your dead." : "", spearhead: (q.deathknight || 0) < 3 ? "Needs three death knights or more." : "" };
  return all.filter(o => o.id === "line" || C.TACTICS[o.id].hollow).map(o => o.id === "line" ? o : { ...o, ok: !why[o.id], why: why[o.id], mastered: s.tactics[o.id] && s.tactics[o.id].m });
};
X.ENEMY.hollowhost = { mix: [["shades", 0.85], ["deephounds", 0.15]], tactics: ["line", "hammer"], pay: 0, champ: "hollowhound" };
C.HOST_SIZE = [1.2, 3.2];   // their strength against everything you could summon
BL.hostArmy = function (s, sel) {
  const H = s.hollow, all = { skeleton: H.skeleton || 0, ghoul: H.ghoul || 0, deathknight: H.deathknight || 0, creatures: (H.creatures || []).map((c, i) => i) }, full = BL.summonPower(s, all) * 0.85 + BL.heroWorth(s) * 0.5;   // everything you have: it all comes free
  // v1.7.2 (Renzio's pick): when your dead hunt without you, the host matches what you send, and so do the spoils
  const mine = sel ? BL.summonPower(s, sel) * 0.85 + 20 : full; UB(s).hostFrac = sel ? clamp(mine / Math.max(1, full), 0.05, 1) : 1;
  const pow = Math.max(60, mine) * rf(s, C.HOST_SIZE[0], C.HOST_SIZE[1]), per = 0.85 * 1.0 + 0.15 * 2.2;
  const e = X.enemyArmy(s, "hollowhost", Math.round(pow / per)); e.gen = clamp(e.gen, 2, 6); return e;
};
BL.hostBattle = function (s, where, lead, sel) {
  const H = UB(s); H.hosts = (H.hosts || 0) + 1;
  for (const t of ["bonewall", "gravetide", "spearhead"]) s.tactics[t] = s.tactics[t] || { uses: 0 };
  s._hostNext = 1;   // read by onBattleStart, before a led battle fights itself out
  s._hostSel = sel || null;   // v1.7.1 (Renzio): the sliders choose who goes when your dead hunt without you
  const enemy = BL.hostArmy(s, sel ? BL.clampSummon(s, sel, "host") : null);
  const led = lead ? { id: null, captain: { name: lead.name, skill: lead.skill, traits: [] } } : null;
  X.startBattle(s, { name: "A host of the deep Hollow", place: "ashreach", att: "them", enemy, enemyName: "a Hollow host", send: {}, chain: "hollowhost", war: { kind: "hollowhost", where }, led,
    intro: lead ? `${lead.name} leads your dead down into the grey. The host is waiting: shades with no faces, and hounds that were never pups.` : "The grey ahead is full of them: shades with no faces, and hounds that were never pups, more than you can count. Nothing living followed you down here. Only your dead can stand with you." });
  s._hostNext = 0; s._hostSel = null;
};
const _obs = BL.onBattleStart;
BL.onBattleStart = function (s, b) {
  if (s._hostNext) { b.hollowHost = 1; b.soulless = 1; b.terrain = "hollow"; if (b.cmd && b.led && b.cmd.you && b.cmd.you.sym === "helm") b.cmd.you.sym = "deathknight"; else if (b.cmd && b.cmd.you && !b.led && !(s.crown && s.crown.revealed)) { b.cmd.you.sym = "deathknight"; delete b.cmd.you.crest; delete b.cmd.you.crown; } }
  if (_obs) return _obs.apply(this, arguments);
};
/* v1.6.8 (Renzio's pick): the Unburied get their own job each season, like your companies. Your marshal leads them
   when you don't go yourself; your own trips down stay hero actions, shown with them. */
BL.deadLeader = function (s, pick) {
  // v1.7.1 (Renzio): you can pick any death knight to lead; default is the marshal, else the most blooded
  const H = UB(s), m = BL.marshal(s); if (!(H.deathknight > 0) || !(H.dkNames || []).length) return { name: "Your dead", skill: 2, dk: 0 };
  const best = H.dkXp.reduce((bi, x, j) => (x || 0) > (H.dkXp[bi] || 0) ? j : bi, 0), mi = m ? H.dkNames.indexOf(m) : -1, pi = pick ? H.dkNames.indexOf(pick) : -1;
  const i = pi >= 0 ? pi : mi >= 0 ? mi : best, nm = H.dkNames[i];
  return { name: nm, skill: clamp(3 + BL.ubRank(H.dkXp[i] || 0) * 2 + (nm === m ? 1 : 0), 1, 9), dk: 1, marshal: nm === m };
};
// v1.7.3 (Renzio's idea): dead sent on a hunt are busy for the season; the rest can hunt again
BL.deadBusy = s => { const H = UB(s); if (!H.busy || H.busy.turn !== s.turn) H.busy = { turn: s.turn, skeleton: 0, ghoul: 0, dks: [], cre: [] }; return H.busy; };
BL.deadFree = s => { const H = UB(s), B = BL.deadBusy(s); return Math.max(0, (H.skeleton || 0) - B.skeleton) + Math.max(0, (H.ghoul || 0) - B.ghoul) + Math.max(0, (H.deathknight || 0) - B.dks.length) + Math.max(0, (H.creatures || []).length - B.cre.length); };
BL.deadJobs = function (s) {
  if (!s.origin || !s.hollow) return [];
  const H = UB(s), n = BL.deadFree(s), L = BL.deadLeader(s), room = BL.dominion(s) - BL.hollowUsed(s), gathered = H.gatherAt === s.turn ? "They've gathered this season." : "";
  return [
    { id: "host", name: "Hunt a host", desc: `${L.dk || L.greater ? `${L.name} leads them` : "They go without a leader"} into the deep Hollow to break a host. You stay up here: none of your actions. They come free down there, but losses are real. Those you send are spent for the season; the rest can hunt again.`, ok: n >= 20, why: BL.hollowCount(s) >= 20 ? "Your free dead are all out this season." : "Needs at least 20 dead." },
    { id: "gather", name: "Gather the restless", desc: !BL.hollowCount(s) ? "Call the first souls yourself. Free once a season. No knight needed. With 20 dead you can hunt a host." : "Free once a season. A knight is optional. They walk the shallow grey and bring back souls that never found rest: more skeletons, if there's room. Something may notice them. Once a season.", ok: !gathered && room > 0, why: gathered || "The Hollow can hold no more. Raise your necromancy." }];
};
BL.deadJob = function (s, id, pick, sel) {
  const J = BL.deadJobs(s).find(j => j.id === id); if (!J || !J.ok) return J ? J.why : "";
  const H = UB(s); if (id === "gather") H.gatherAt = s.turn; const L = BL.deadLeader(s, pick);
  if (id === "host") { const w0 = UB(s).hostsWon || 0;
    if (sel) { sel = BL.clampSummon(s, sel, "host"); const i = L.dk ? H.dkNames.indexOf(L.name) : -1; if (i >= 0) { sel.deathknight = Math.max(1, sel.deathknight || 0); sel.lead = i; sel.co = (sel.co || []).filter(x => x !== i); } }
    if (!sel) sel = BL.summonPreset(s, "all", "host");
    { const B = BL.deadBusy(s); B.skeleton += sel.skeleton || 0; B.ghoul += sel.ghoul || 0; for (const i of [sel.lead, ...(sel.co || [])].filter(i => i != null)) if (H.dkNames[i] && !B.dks.includes(H.dkNames[i])) B.dks.push(H.dkNames[i]); for (const i of sel.creatures || []) if (!B.cre.includes(i)) B.cre.push(i); }
    BL.hostBattle(s, "sent", L, sel); return (UB(s).hostsWon || 0) > w0 ? "The host is broken." : "The host held."; }
  const room = BL.dominion(s) - BL.hollowUsed(s), k = Math.max(0, BL.artRankRaw(s));
  const got = Math.max(1, Math.min(room, Math.round(ri(s, 12, 30) * (1 + k * 0.35))));
  H.skeleton = (H.skeleton || 0) + got; X.addNecro(s, Math.round(got / 2));
  let t = BL.hollowCount(s) === got ? `You call into the grey. ${got === 1 ? "One answers" : `${got} answer`}.` : `Your dead come back up out of the grey with ${got} more of their own: souls that never found rest, now bound to you.`;
  if (chance(s, 0.2) && n20(s)) { t += " Something followed them back."; s.report.push(t); BL.hostBattle(s, "gather", L); return "They brought back more of their own, and something followed."; }
  say(s, t); return `${got} more skeleton${got === 1 ? "" : "s"}.`;
};
const n20 = s => BL.hollowCount(s) >= 20;
// in a host battle the dead come free and uncapped, as in any Hollow fight
const _ih = BL.inHollow;
BL.inHollow = s => { const p = s.pending; return p && p.type === "battle" && p.hollowHost ? true : _ih(s); };
const _sc2 = BL.summonCost;
BL.summonCost = (s, sel, where) => where === "battle" && s.pending && s.pending.hollowHost ? 0 : _sc2(s, sel, where);
const _csHost = BL.clampSummon;
BL.clampSummon = (s, sel, where) => _csHost(s, sel, where === "battle" && s.pending && s.pending.hollowHost ? "hollow" : where);
X.CHAIN.hollowhost = function (s, res, b) {
  const H = UB(s), g = s.pending && s.pending.type === "dungeon" ? s.pending : null, won = res === "won";
  let t;
  if (won) {
    const sent = !!b.led, f = H.hostFrac == null ? 1 : H.hostFrac, nx = Math.max(1, Math.round((sent ? 6 : 20) * (0.4 + 0.6 * f)));   // sent without you: a smaller share of what's learned; a small host teaches less
    H.hostsWon = (H.hostsWon || 0) + 1; X.addNecro(s, nx); if (b.summonSel && !sent) blooded(s, b.summonSel);
    const gold = Math.max(5, Math.round(ri(s, 30, 80) * (0.25 + 0.75 * f))); if (g) g.loot.gold += gold; else s.gold += gold;
    t = `The host breaks apart into grey fog. Your dead stand in what's left. Your knights are blooded, and the art comes easier (+${nx} necromancy). Among the fog: ${gold} gold the dead once carried.`;
    const F = s.starfall;
    if (F && F.stars > 0 && s.title >= 4 && !(BL.ironThisGen && BL.ironThisGen(s)) && !sent && chance(s, 0.06)) {
      const n = BL.foundOre(s, BL.oreFind(s)); chron(s, `Found raw starfall iron where a Hollow host fell (${n} measure${n > 1 ? "s" : ""}).`, true);
      t += ` Where they stood thickest, the grey has worn through to black: raw star iron, ${n} measure${n > 1 ? "s" : ""}.`;
    }
  } else t = b.led ? (res === "withdrew" ? `${b.led.name} pulls your dead back up through the grey. The host doesn't follow.` : `The host rolls over your dead. What's left of them crawls back up to you.`)
    : res === "withdrew" ? "You pull your dead back up through the grey. The host doesn't follow. Not this time." : "The host rolls over your dead. You run, and the Hollow lets you, barely.";
  H.hostFrac = 1;
  if (g) { if (won) { g.room.text = t; g.room.resolved = 1; } else g.room = { kind: "done", text: t }; }
  else say(s, t);
};
// where hosts are met: the deep Hollow (at most one a trip, from floor 2) and the long walks for iron
const _dg2 = BL.dungeon;
BL.dungeon = function (s, id) {
  const g0 = s.pending;
  if (id === "host" && g0 && g0.type === "dungeon" && g0.room && g0.room.kind === "host") { g0.room.met = 1; BL.hostBattle(s, "deep"); return; }
  const r = _dg2.apply(this, arguments); const g = s.pending;
  if (g && g.type === "dungeon" && g.site === "deephollow" && g.room && g.room.kind === "fight" && !g.room.hostChk) { g.room.hostChk = 1;
    if (!g.hostMet && g.floor >= 2 && chance(s, 0.45)) { g.hostMet = 1; g.room = { kind: "host", text: "The grey ahead moves all at once. Not one thing: a host of them, shades and hounds, filling the way down. They've seen you." }; } }
  return r;
};
const _dc = BL.dungeonChoices;
BL.dungeonChoices = function (s) {
  const g = s.pending;
  if (g && g.type === "dungeon" && g.room && g.room.kind === "host" && !g.room.resolved) return [
    { id: "host", name: "Meet them with your dead", desc: `Army against army. Your dead come free here (${fmt(BL.hollowCount(s))} wait).`, ok: true },
    { id: "leave", name: "Climb out now", desc: `Leave with what you have.`, ok: true }];
  return _dc.apply(this, arguments);
};
const _hi = X.ACT.hollowiron;
X.ACT.hollowiron = function (s) {
  const before = s.pending; _hi.apply(this, arguments);
  // a walk that didn't end in a fight can still meet a host coming the other way
  if (s.pending === before && !s.dead && chance(s, 0.2)) { say(s, "On the way back, the grey thickens behind you."); BL.hostBattle(s, "walk"); }
};

// v1.7.1: "host" = choosing who goes before your dead hunt a host without you: free, uncapped, like the Hollow
{ const _scH = BL.summonCost, _ccH = BL.clampSummon;
  BL.summonCost = (s, sel, where) => where === "host" ? 0 : _scH(s, sel, where);
  BL.clampSummon = (s, sel, where) => _ccH(s, sel, where === "host" ? "hollow" : where); }
// v1.7.3: only the dead not already out this season answer a host hunt's call
{ const _ccF = BL.clampSummon;
  BL.clampSummon = function (s, sel, where) {
    const out = _ccF(s, sel, where); if (where !== "host" || !s.hollow) return out;
    const H = s.hollow, B = BL.deadBusy(s);
    out.skeleton = Math.min(out.skeleton, Math.max(0, (H.skeleton || 0) - B.skeleton)); out.ghoul = Math.min(out.ghoul, Math.max(0, (H.ghoul || 0) - B.ghoul));
    out.creatures = (out.creatures || []).filter(i => !B.cre.includes(i));
    const freeDk = H.dkNames.map((n, i) => i).filter(i => i < (H.deathknight || 0) && !B.dks.includes(H.dkNames[i]));
    out.deathknight = Math.min(out.deathknight || 0, freeDk.length);
    if (out.deathknight) { const pickL = freeDk.includes(out.lead) ? out.lead : freeDk[0]; out.lead = pickL; out.co = (out.co || []).filter(i => freeDk.includes(i) && i !== pickL).slice(0, out.deathknight - 1); } else { delete out.lead; out.co = []; }
    return out;
  }; }

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
