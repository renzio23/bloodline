// v1.8.12 (Renzio: "more things I can raise for my army, different classes, not just skeletons, ghouls and knights"):
// new kinds of dead. They live in the Hollow as bound dead, beside your raised beasts (s.hollow.creatures), so every
// summon, battle, loss and the Hollow's room already count them. Companies are bound from a field of dead; a wight from
// a champion; a revenant is one of your own fallen.
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
root.BLLGN = 1;

Object.assign(C.CREATURES, {
  bonearchers: { name: "Bone archers", wild: 1, dead: 1, dom: 30, power: 34, rank: 1, units: "40 bone archers",
    desc: "Forty dead bowmen. They never lose their nerve and never run out of arrows: stronger for the room they take than skeletons." },
  graveriders: { name: "Grave riders", wild: 1, dead: 1, dom: 32, power: 40, rank: 2, units: "30 grave riders",
    desc: "Thirty dead horsemen on horses of bone. When you win, they ride down the fleeing: a fifth more dead on the field to raise." },
  wight: { name: "Wight", wild: 1, dead: 1, dom: 8, power: 6, rank: 2,
    desc: "A fallen champion bound whole, mind and all. It drives the lesser dead: each wight that goes out makes your skeletons and ghouls fight 12% harder (three at most)." },
  bonegiant: { name: "Bone giant", wild: 1, dead: 1, dom: 60, power: 70, rank: 3,
    desc: "Three hundred dead stitched into one thing as tall as a keep's wall. While it waits in your Hollow, walls you storm count one step lower." },
  revenant: { name: "Revenant", wild: 1, dead: 1, dom: 12, power: 14, rank: 2,
    desc: "One of your own fallen, raised with their name and their sword. Loyal past death. The living who knew them will know." }
});
Object.assign(C.SUMMON_MANA, { bonearchers: 6, graveriders: 7, wight: 3, bonegiant: 14, revenant: 4 });
// binding a company from a field of dead: bodies, mana, the art's rank (D = 1, C = 2, B = 3)
C.BIND = {
  bonearchers: { bodies: 40, mana: 14, rank: 1, xp: 40, one: "a company of bone archers" },
  graveriders: { bodies: 30, mana: 18, rank: 2, xp: 50, one: "a company of grave riders" },
  bonegiant: { bodies: 300, mana: 45, rank: 3, xp: 120, one: "a bone giant" }
};
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const GIANTS = ["the Gatebreaker", "Old Marrowhill", "the Ossuary", "the Long Grave", "Boneyard Tom", "the Kneeling Tower"];
BL.isDead = c => !!(c && C.CREATURES[c.key] && C.CREATURES[c.key].dead);
BL.crePow = c => c ? (c.pw || C.CREATURES[c.key].power) : 0;
const H = s => s.hollow;
function uniq(s, base) { const have = new Set(H(s).creatures.map(c => c.name)); let n = base, i = 2; const root = base.replace(/ [IVX]+$/, ""); while (have.has(n)) n = `${root} ${ROMAN[i - 1] || i}`, i++; return n; }
function nameFor(s, kind) {
  const L = H(s); L.lgN = L.lgN || {}; const n = L.lgN[kind] = (L.lgN[kind] || 0) + 1;
  if (kind === "bonegiant") return uniq(s, cap(GIANTS[(n - 1) % GIANTS.length]));
  return uniq(s, `${C.CREATURES[kind].name} ${ROMAN[(n - 1) % ROMAN.length]}`);
}

/* ---------- power: revenants carry their own strength; wights drive the lesser dead ---------- */
const _sp = BL.summonPower;
BL.summonPower = function (s, sel) {
  let p = _sp(s, sel); const cre = (sel && sel.creatures || []).map(i => H(s).creatures[i]).filter(Boolean);
  for (const c of cre) if (c.pw) p += c.pw - C.CREATURES[c.key].power;
  const w = Math.min(3, cre.filter(c => c.key === "wight").length);
  if (w) p += ((sel.skeleton || 0) * C.HOLLOW.skeleton.power + (sel.ghoul || 0) * C.HOLLOW.ghoul.power) * 0.12 * w;
  return p;
};
const _hp = BL.hollowPower;
BL.hollowPower = function (s) {
  let p = _hp(s); for (const c of H(s).creatures) if (c.pw) p += c.pw - C.CREATURES[c.key].power;
  const w = Math.min(3, H(s).creatures.filter(c => c.key === "wight").length);
  if (w) p += ((H(s).skeleton || 0) * C.HOLLOW.skeleton.power + (H(s).ghoul || 0) * C.HOLLOW.ghoul.power) * 0.12 * w;
  return p;
};

/* ---------- binding from a field of dead ---------- */
BL.bindInfo = function (s) {
  const p = s.pending; if (!p || p.type !== "raise") return [];
  const r = BL.artRank(s), room = BL.dominion(s) - BL.hollowUsed(s), out = [];
  for (const k in C.BIND) { const B = C.BIND[k], D = C.CREATURES[k]; if (r < B.rank) continue;
    const why = p.bodies < B.bodies ? `Needs ${B.bodies} dead on the field.` : room < D.dom ? `Needs ${D.dom} room in the Hollow.` : s.hero.mana < B.mana ? `Needs ${B.mana} mana.` : null;
    out.push({ k, name: D.name, one: B.one, bodies: B.bodies, mana: B.mana, dom: D.dom, why, desc: D.desc }); }
  if (r >= 2 && p.champions && p.champions.length) { const D = C.CREATURES.wight;
    out.push({ k: "wight", name: "Wight", one: "a wight", champ: p.champions[0], mana: 6, dom: D.dom, why: room < D.dom ? `Needs ${D.dom} room in the Hollow.` : s.hero.mana < 6 ? "Needs 6 mana." : null, desc: D.desc }); }
  return out;
};
BL.bindDead = function (s, kind) {
  const p = s.pending; if (!p || p.type !== "raise") return "";
  const o = BL.bindInfo(s).find(x => x.k === kind); if (!o || o.why) return o ? o.why : "";
  let nm;
  if (kind === "wight") { const ch = p.champions.shift(); BL.syncDK(s); nm = uniq(s, `${/^(an?|the) /.test(ch) ? BL.champName(s, "knight") : ch}${/ the [A-Z][a-z-]+$/.test(ch) ? "" : " the Wight"}`); s.hero.mana -= o.mana; X.addNecro(s, 35); }
  else { const B = C.BIND[kind]; p.bodies -= B.bodies; p.arm = Math.min(p.arm || 0, p.bodies); s.hero.mana -= B.mana; X.addNecro(s, B.xp); nm = nameFor(s, kind); }
  H(s).creatures.push({ key: kind, name: nm });
  sys(s, `[SYSTEM] Bound ${kind === "wight" ? nm : `${o.one}: ${nm}`}.`); chron(s, `Bound ${kind === "wight" ? nm : `${o.one}, ${nm},`} into the Hollow.`, kind === "bonegiant" || kind === "wight");
  if (p.witnesses && BL.graveWork) say(s, `It took most of the night. ${BL.graveWork(s, BL.graveOf(s, p, kind === "bonegiant" ? 120 : 10, kind === "bonegiant" ? 12 : 8))}`.trim());
  if (!p.bodies && !(p.champions || []).length) { X.pop(s); X.settle(s); }
  return nm;
};

/* ---------- grave riders ride down the fleeing ---------- */
const _bc = BL.battleContinue;
BL.battleContinue = function (s) {
  const b = s.pending;
  if (b && b.type === "battle" && b.pendingRaise && !b.ridersRan && b.summonSel && (b.summonSel.creatures || []).some(i => H(s).creatures[i] && H(s).creatures[i].key === "graveriders")) {
    b.ridersRan = 1; const n = Math.round(b.pendingRaise.bodies * 0.2); if (n > 0) { b.pendingRaise.bodies += n; say(s, `Your grave riders ran down the fleeing: ${fmt(n)} more dead on the field.`); } }
  return _bc.apply(this, arguments);
};

/* ---------- a bone giant tears down gates ---------- */
BL.hasGiant = s => !!(s.hollow && s.origin && s.hollow.creatures.some(c => c.key === "bonegiant"));
const _sm = BL.stormMult;
BL.stormMult = function (s, id) {
  const m = _sm ? _sm(s, id) : 1; if (!BL.hasGiant(s)) return m;
  const w = BL.wallsOf(s, id); if (w <= 0) return m;
  return m * C.WALLS[w - 1].storm / C.WALLS[w].storm;
};

/* ---------- v1.8.14 (Renzio): raise your fallen ----------
   Anyone of yours who falls (captains, lieutenants, Pillars, councillors, sworn lords) can be raised. On the field if you were
   there; if not, you ride out that season (it costs an action) before they're buried. Strength from sword AND command; a
   revenant who could command leads your dead. The great ones (an S sword, or a legend) rise as fallen legends: sovereign tier,
   their own ability and ranks. The price: grief, and their family's fury.
   v8.0.0 (Renzio: the dead are always yours): no loyalty, and nobody rises weaker for having hated you. Somebody who was close to you in life
   rises a little stronger. In battle you find them on the field; from age or sickness there's a last night first (bedside.js). */
BL.closeRise = f => !f ? 0 : (f.bond || 0) >= 80 ? BL.isGreatFallen(f) ? 6 : 4 : (f.bond || 0) >= 60 ? BL.isGreatFallen(f) ? 3 : 2 : 0;
BL.risePow = f => (BL.isGreatFallen(f) ? BL.legendPow(f) : BL.revenantPow(f.sword, f.cmd)) + BL.closeRise(f);
C.CREATURES.fallenlegend = { name: "Fallen legend", wild: 1, dead: 1, dom: 30, power: 60, rank: 4, desc: "One of the great ones, raised." };
C.SUMMON_MANA.fallenlegend = 6;
C.FL_KINDS = {
  duel: { name: "The challenge", text: "Before the clash he calls out their champion and kills him: everything you summon fights a fifth harder, and every battle won with him out is +2 renown." },
  terror: { name: "Terror", text: "The living break at the sight of him: everything you summon fights a fifth harder against living armies." },
  command: { name: "The old command", text: "He commands the dead as he commanded men: everything you summon fights a sixth harder." },
  plunder: { name: "The take", text: "He still knows where the money is: everything you summon fights a seventh harder, and +40 gold for every battle won with him out." }
};
BL.revenantPow = (sword, cmd) => 10 + 7 * (sword || 0) + 3 * (cmd || 0);
BL.legendPow = f => 50 + 4 * (f.cmd || 0) + ((f.sword || 0) >= 5 ? 10 : 0);
const flKind = f => f.con === "ruthless" ? "terror" : f.con === "greedy" ? "plunder" : (f.cmd || 0) >= 7 || f.con === "pragmatic" ? "command" : "duel";
BL.flRank = c => { let r = 0; (C.SOV_RANKS || [[0], [3], [8], [15]]).forEach(([n], i) => { if ((c.fl.xp || 0) >= n) r = i; }); return r; };
BL.flRankName = c => (C.SOV_RANKS ? C.SOV_RANKS[BL.flRank(c)][1] : ["Risen", "Bound", "Sworn", "Sovereign"][BL.flRank(c)]);
BL.fallenLegends = s => H(s).creatures.filter(c => c.key === "fallenlegend" && c.fl);
// who's yours right now, by name (Pillars, councillors, captains, lieutenants, sworn lords)
function roster(s) {
  const M = new Map(); const add = (p, post, x) => { if (p && p.name && !M.has(p.name)) M.set(p.name, Object.assign({ name: p.name, ...(p.flaw === "zealot" || (p.traits || []).some(t => t === "zealous" || t === "pious") ? { faith: 1 } : {}), sex: p.sex, sword: p.sword || 0, cmd: p.skill || 0, post, con: BL.temper ? BL.temper(p) : null, legend: p.legend || null, house: p.house || null, lordOf: p.fromLord || null, blade: p.blade || null, bond: Math.round(p.bond || p.op || 0) }, x || {})); };
  if (BL.household) for (const h of BL.household(s)) add(h.p, h.ref.startsWith("wall") ? (h.p.keeper ? "First Pillar" : "of the Pillars") : h.post, { kind: h.ref.split(":")[0], ref: h.ref });
  if (s.realm && BL.sworn) for (const id of BL.sworn(s)) { const L = s.realm.hold[id].lord; if (L) add(L, `lord of ${C.HOLDINGS[id] ? C.HOLDINGS[id].name : id}`, { kind: "lord", hold: id }); }
  return M;
}
const SNAP = new WeakMap(), SEEN = new WeakMap();
function snap(s) { SNAP.set(s, roster(s)); const r = s.report || []; SEEN.set(s, r.length); }
function scan(s, present) {
  const before = SNAP.get(s); if (!before || !s.origin) return; const now = roster(s), r = s.report || [];
  let from = SEEN.get(s) || 0; if (from > r.length) from = 0;
  const lines = r.slice(from).filter(l => typeof l === "string");
  for (const [n, f] of before) if (!now.has(n)) { const l = lines.find(l => l.indexOf(n) === 0 && /\bfell\b|\bwas killed\b|\bdied\b/.test(l)); if (l) fallen(s, f, present, l); }
  SNAP.set(s, now); SEEN.set(s, r.length);
}
function fallen(s, f, present, line) {
  if (!s.origin) return; if (BL.artRank(s) < 2) { if (BL.graveGreat) BL.graveGreat(s, f); return; }   // v7.9.1: the greatest of them keep a grave till you can (graves.js)
  const L = s.legion || (s.legion = { fallen: [] }); if (L.fallen.some(x => x.name === f.name)) return;
  L.fallen.push(Object.assign({}, f, { t: s.turn, present: present ? 1 : 0 }, present ? { field: 1 } : {})); if (L.fallen.length > 6) L.fallen.shift();
  if (!present && BL.lastNight && BL.lastNight(s, L.fallen[L.fallen.length - 1], line)) return;   // v8.0.0: dying slowly, there's time to go and sit with them (bedside.js)
  s.queue.push("lg_revenant:" + f.name);
}
// battles: captains and Pillars fall in captainsAfterBattle, a Pillar covering a retreat in onBattleEnd
for (const fn of ["captainsAfterBattle", "onBattleEnd"]) { const _f = BL[fn]; if (!_f) continue; BL[fn] = function (s, b) { snap(s); const r = _f.apply(this, arguments); scan(s, !(b && b.led)); return r; }; }
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { snap(s); const r = _rs ? _rs.apply(this, arguments) : undefined; scan(s, false); return r; };
BL.darkBladeOf = (s, f) => { if (f.blade) return f.blade; const l = f.legend && (s.legends || []).find(x => x.id === f.legend); return l && l.halloran && C.BLADES.embertide ? "embertide" : null; };
BL.darkBladeName = b => `${BL.bladeName ? BL.bladeName(b) : C.BLADES[b] ? C.BLADES[b].name : b}, dark`;
BL.isGreatFallen = f => (f.sword || 0) >= 5 || !!f.legend;

/* ---------- events ---------- */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const F = s => s.legion && s.legion.fallen.find(x => x.name === (s.evArg || []).join(":"));
const pro = f => f.sex === "f" ? { he: "she", him: "her", his: "her" } : { he: "he", him: "him", his: "his" };
const first = f => BL.given(f.name);
function raiseCost(f) { return BL.isGreatFallen(f) ? { mana: 40, dom: C.CREATURES.fallenlegend.dom } : { mana: 25, dom: C.CREATURES.revenant.dom }; }
function canRide(s) { return BL.slotsLeft ? BL.slotsLeft(s) > 0 : true; }
const SAW = 0.6, WHO = (f, P) => f.field ? [`Somebody counts the biers in the morning, and counts them again.`, `A boy looking for his brother saw ${P.him} get up. He's told his sergeant, and his sergeant's told him to go to bed.`] : f.bed ? [`The woman who washes the dead goes to wash ${P.him}, and comes out again with the basin still full.`, `They carry the box out, and one of the four who carry it says it's light.`] : [`The men who dug the grave say it was filled in when they came back to it, and not by anybody they know.`, `The turf's the wrong way round. The sexton's wife sees it from her kitchen.`];
BL.raiseFallen = (s, f, h) => raiseFallen(s, f, h);
function raiseFallen(s, f, h) {
  const great = BL.isGreatFallen(f), cost = raiseCost(f), P = pro(f);
  s.hero.mana -= cost.mana; X.addNecro(s, great ? 90 : 50);
  if (!f.present) { const U = BL.used(s); U.ids = U.ids || []; U.ids.push("rideout"); if (!U.hero) U.hero = "rideout"; else U.hero2 = "rideout"; U.h = Math.min(BL.heroSlots ? BL.heroSlots(s) : 2, (U.h || 0) + 1); }
  let out;
  const pw = BL.risePow(f), near = BL.closeRise(f), warm = near ? ` ${cap(P.he)} knew your step before you spoke (+${near}).` : "";
  if (great) { const kind = flKind(f);
    H(s).creatures.push({ key: "fallenlegend", name: f.name, pw, sex: f.sex, sword: f.sword, cmd: f.cmd, was: f.post, fl: { kind, xp: 0, pw0: pw, con: f.con } });
    chron(s, `Raised ${f.name}, ${f.post}, as a fallen legend.`, true);
    out = `${f.name} stands up out of death the way ${P.he} used to stand up from a fall in the lists: slowly, then all at once. Strength ${pw}.${warm} ${C.FL_KINDS[kind].name}: ${C.FL_KINDS[kind].text}${f.con === "honourable" ? ` ${cap(P.he)} looks at you for a long time. ${cap(P.he)} would never have chosen this, and you both know it. Then ${P.he} takes ${P.his} place beside you.` : ""}`;
  } else {
    H(s).creatures.push({ key: "revenant", name: f.name, pw, sex: f.sex, sword: f.sword, cmd: f.cmd, was: f.post });
    chron(s, `Raised ${f.name} as a revenant.`, true);
    out = `${f.name} opens eyes that are no colour at all, and stands, and waits for your order. Strength ${pw}.${warm}${(f.cmd || 0) >= 4 ? ` ${cap(P.he)} commanded men once: ${P.he}'ll command your dead.` : ""}`;
  }
  // v2.8.6 (Renzio: "when they are raised, they get a dark version of it"): the starfall blade they died with goes home (your armoury,
  // or their house: Embertide to Starcrest); the dead rise with its echo, remade from grave-iron in the Hollow
  const dk = BL.darkBladeOf(s, f), me = H(s).creatures[H(s).creatures.length - 1];
  if (dk && me && me.name === f.name && H(s).creatures.some(c => c !== me && c.dark === dk)) out += ` ${cap(P.he)} reaches for a blade that isn't there: ${BL.darkBladeName(dk)} already walks with another of your dead, and a blade casts only one shadow.`;   // v2.8.8 (Renzio): one dark echo of each blade
  else if (dk && me && me.name === f.name) { me.dark = dk; me.pw += 10; if (me.fl) me.fl.pw0 += 10; chron(s, `${f.name} rose carrying ${BL.darkBladeName(dk)}.`, false);
    out += ` In ${P.his} hand is ${BL.darkBladeName(dk)}: not the blade ${P.he} died with, which went home, but its shadow, grey iron out of the Hollow that remembers the shape. Strength +10.`; }
  if (s.legion) s.legion.fallen = s.legion.fallen.filter(x => x !== f);
  if (BL.judgeChoice) BL.judgeChoice(s, "cruel");
  if (BL.ariseFallen && f.field && !great) BL.ariseFallen(s, f.name, pw);
  // v8.0.0: suspicion only when somebody living really could have found out
  if (!(s.crown && s.crown.revealed)) out += h.chance(s, SAW * (!f.field && BL.nightCover ? BL.nightCover(s) : 1)) ? ` ${h.pick(s, WHO(f, P))} ${h.gain(s, { suspicion: great ? 9 : 6 })}.` : " Nobody saw.";
  // the family finds out
  const house = f.house || (f.kind === "lord" ? null : null), lordHold = f.lordOf || (f.kind === "lord" ? f.hold : null);
  if (house && s.realm && s.realm.houses[house] && h.chance(s, 0.4)) { s.realm.houses[house].op = clamp(s.realm.houses[house].op - 25, -100, 100); out += ` Word reaches House ${C.HOUSES[house].name} that ${f.name} walks again. They will never forgive it (−25 opinion).`; }
  else if (lordHold && s.realm && s.realm.hold[lordHold] && s.realm.hold[lordHold].lord && h.chance(s, 0.4)) { const L2 = s.realm.hold[lordHold].lord; L2.op = clamp((L2.op || 0) - 30, -100, 100); out += ` ${L2.name} learns what became of ${f.kind === "lord" ? "the old lord" : `${P.his} child`} (−30 opinion).`; }
  return out + (s.crown && s.crown.revealed ? ` Those who knew ${P.him} keep their distance.` : ` Nobody who knew ${P.him} can be let near ${P.him} now.`);
}
ev({ id: "lg_revenant", valid: s => !!(F(s) && s.origin && BL.artRank(s) >= 2 && s.turn <= F(s).t + 1), title: s => `${F(s).name}, cold`,
  text: s => { const f = F(s), P = pro(f), great = BL.isGreatFallen(f);
    return `${f.present ? `${BL.voice(s, "lg_revenant", [`You go out with a lantern when it's over, and you find ${f.name}, ${f.post}, about where you'd thought ${P.he}'d be: further forward than anybody else.`, `They've carried ${f.name}, ${f.post}, as far as the edge of the field, and put ${P.him} down to change hands, and nobody's picked ${P.him} up again.`, `It takes you until dark to find ${f.name}, ${f.post}. ${cap(P.he)}'s sitting against a cart with ${P.his} eyes open, and a horse is standing over ${P.him}.`])}` : `Word comes that ${f.name}, ${f.post}, is dead, a long way from you. They'll bury ${P.him} soon.`} ${BL.voice(s, "lg_revenant", [`You knew ${P.him}. The Hollow knows ${P.him} too. ${cap(P.his)} soul is still close, not yet gone where souls go.`, `They've put coins on ${P.his} eyes, and one of them has slid off. ${cap(P.he)} hasn't gone far. You can feel it, like somebody standing in the next room.`, `Somebody has folded ${P.his} hands. ${cap(P.he)} never sat like that in ${P.his} life. ${cap(P.his)} soul hasn't left yet; it's waiting to see if there's anything else.`,
      ...(f.present ? [`${cap(P.his)} soul's about a yard to the left of ${P.him}. It hasn't noticed yet.`, `There's a dog that follows the army, and it looks past you at nothing, and wags its tail. So that's where ${P.he} is.`] : [`Somebody's washed ${P.his} face, and it's the wrong face now, much too clean. ${cap(P.his)} soul's about a yard to the left of it. It hasn't noticed yet.`, `There's a dog lying across the door, and it lets you by, and then it looks past you at nothing, and wags its tail. So that's where ${P.he} is.`, `Everybody's been in, and said what they had to say, and gone. There's only the candle, and you, and ${P.him}. ${cap(P.he)} was never any good at leaving a party, either.`])])} You could bring ${P.him} back, with ${P.his} name, ${P.his} sword (${C.RANKS[f.sword || 0]}) and ${P.his} command (${f.cmd || 0}).${great ? ` And ${P.he} was one of the great ones: ${P.he} would rise as something more than a revenant.` : ""}`; },
  choices: s => { const f = F(s), c = raiseCost(f), great = BL.isGreatFallen(f); return [
    { t: `${f.present ? "Raise" : "Ride out and raise"} ${first(f)}`, hint: `${c.mana} mana, ${c.dom} room${f.present ? "" : ", and one of your actions this season"}. ${great ? `A fallen legend, strength ${BL.risePow(f)}, with ${C.FL_KINDS[flKind(f)].name.toLowerCase()}.` : `A revenant, strength ${BL.risePow(f)}${(f.cmd || 0) >= 4 ? ", who leads your dead" : ""}.`} ${s.crown && s.crown.revealed ? `The living who knew ${pro(f).him} will know${f.house || f.lordOf || f.kind === "lord" ? `, and so may ${pro(f).his} family` : ""}` : f.house || f.lordOf || f.kind === "lord" ? `${cap(pro(f).his)} family may hear of it. Suspicion, if anybody sees` : "Suspicion, if anybody sees"}.`,
      req: s2 => s2.hero.mana < c.mana ? `Needs ${c.mana} mana.` : BL.dominion(s2) - BL.hollowUsed(s2) < c.dom ? `Needs ${c.dom} room in the Hollow.` : !f.present && !canRide(s2) ? "You've used this season's actions: you can't ride out." : null,
      go(s2, h) { return raiseFallen(s2, F(s2), h); } },
    ...(great ? [{ t: "Not now", hint: "The grave will keep.", go(s2) { const f2 = F(s2); s2.legion.fallen = s2.legion.fallen.filter(x => x !== f2); BL.graveGreat(s2, f2); return `They bury ${f2.name} with everything ${pro(f2).he} is owed. You know where.`; } }] : []),
    { t: "Let them rest", go(s2) { const f2 = F(s2); s2.legion.fallen = s2.legion.fallen.filter(x => x !== f2); if (BL.judgeChoice) BL.judgeChoice(s2, "mercy"); return `You let ${f2.name} go where the dead go. It's harder than you'd thought.`; } }
  ]; } });

/* ---------- what revenant commanders and fallen legends do ---------- */
const _sp2 = BL.summonPower;
BL.summonPower = function (s, sel) {
  const p = _sp2(s, sel); const cre = (sel && sel.creatures || []).map(i => H(s).creatures[i]).filter(Boolean); if (!cre.length) return p;
  const b = s.pending && s.pending.type === "battle" ? s.pending : null; let m = 0;
  const cmdr = cre.filter(c => c.key === "revenant" && (c.cmd || 0) >= 4).reduce((a, c) => Math.max(a, c.cmd), 0); if (cmdr) m += Math.min(0.21, (cmdr - 3) * 0.03);
  for (const c of cre) if (c.fl) { const k = c.fl.kind; m += k === "duel" ? 0.2 : k === "terror" ? (b && b.chain === "gloam" ? 0 : 0.2) : k === "command" ? 0.16 : 0.14; }
  return p * (1 + m);
};
const _bc3 = BL.battleContinue;
BL.battleContinue = function (s) {
  const b = s.pending;
  if (b && b.type === "battle" && b.summoned && !b.flDone) { b.flDone = 1;
    for (const i of (b.summonSel && b.summonSel.creatures) || []) { const c = H(s).creatures[i]; if (!c || !c.fl) continue; const t = BL.flSeason(s, c); if (t) say(s, t);
      if (b.result === "won") { if (c.fl.kind === "duel") s.renown += 2; if (c.fl.kind === "plunder") s.gold += 40; } } }
  return _bc3.apply(this, arguments);
};
// a battle's worth of seasoning, in one or out of one. Says so if it makes a rank
BL.flSeason = function (s, c) { const r0 = BL.flRank(c); c.fl.xp = (c.fl.xp || 0) + 1; if (BL.flRank(c) === r0) return ""; c.pw = Math.round(c.fl.pw0 * (1 + 0.25 * BL.flRank(c))); return `${c.name} is ${BL.flRankName(c)} now.`; };
BL._evmap = null;
if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
