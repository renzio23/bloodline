/* Bloodline v1.8.3 (Renzio's calls, 15 Dec 2026):
   - The Mind and Fire go to S: Mind A Iron will, S The forgetting; Fire A Burning host, S Holy fire.
   - Domination is earned: groundwork first (read, memories, then suggestions, one touch a target a season), then it
     always works. The price rises with every puppet you hold (25 mana, +5 each), paid once; nothing to keep up.
   - Puppets: the funeral storm (an heir without the Mind loses them all, and they remember), kin who notice,
     inquisitors who find them. Three ways to release one (gently, let go, a last order), with a preview.
   - Household knights are your own people: grants and castellans come from those you knighted (and your kin),
     with a stranger as the fallback. New lords have no roots at first; a lord who steps down leaves a claimant;
     too many convenient ends bring questions. Battlefield knightings after a battle you won and led.
   Loaded after army.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLFE = 1;
const ev = o => { o.manual = 1; E.push(o); };
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : id;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const FE = s => { s.fe = s.fe || { ends: 0, field: null }; return s.fe; };
const isSer = p => !!(p && /^(Ser|Dame) /.test(p.name || ""));
const bare = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady) /, "");

/* ================= the Mind and Fire to S ================= */
C.MIND_XP = [0, 100, 300, 700, 1500, 3000];
C.MIND[3].desc = "Their will, gone, once you've done the groundwork (read them, walk their memories, then plant suggestions, one touch a season). The price rises with every puppet you hold.";
C.MIND[4] = { rank: "A", name: "Iron will", mana: 0, passive: 1, desc: "Domination takes one less touch, and your puppets can go on missions like agents. They never talk." };
C.MIND[5] = { rank: "S", name: "The forgetting", mana: 40, desc: "Once a generation: the realm forgets what you are. Suspicion falls to nothing and the inquisitors lose the trail." };
C.FIRE_XP = [0, 100, 300, 700, 1500, 3000];
C.FIRE[4] = { rank: "A", name: "Burning host", mana: 30, desc: "Replaces Firestorm: fire along their whole line. Far more burn, and their nerve breaks. Double against the Gloam." };
C.FIRE[5] = { rank: "S", name: "Holy fire", mana: 30, desc: "The fire the old smiths used on the star. You burn starfall clean and forge it yourself: no smith, no one to see, and +2 on every blade you forge." };
BL.fireArcanaFor = BL.fireArcanaFor || (r => 4 + 3 * r);

// Fire A: Burning host replaces Firestorm
const _rc = BL.roundChoices;
BL.roundChoices = function (s) {
  const A = _rc(s), b = s.pending;
  if (b && b.type === "battle" && BL.fireRank && BL.fireRank(s) >= 4) { const i = A.findIndex(a => a.id === "firestorm"); if (i >= 0) A[i] = { id: "burninghost", name: "Burning host", desc: `${BL.fireCost(s, 4)} mana. Fire runs along their whole line: many burn, the rest break.${b.gloam ? " The Gloamed burn twice as well." : ""} Doesn't use the round.${s.crown && s.crown.revealed ? "" : " Everyone will see."}`, ok: s.hero.mana >= BL.fireCost(s, 4) }; }
  return A;
};
const _br = BL.battleRound;
BL.battleRound = function (s, choice, arg) {
  const b = s.pending;
  if (choice === "burninghost") {
    if (!b || b.type !== "battle" || b.fire || BL.fireRank(s) < 4 || s.hero.mana < BL.fireCost(s, 4)) return;
    s.hero.mana -= BL.fireCost(s, 4); b.fire = 1;
    const frac = (0.04 + BL.fireRank(s) * 0.015 + s.hero.stats.arcana * 0.002) * 1.6 * (b.gloam ? 2 : 1) * (BL.mPow ? BL.mPow(s, "fire", 4) : 1);
    let killed = 0; for (const u of b.them.units) { const k = Math.round(u.men * frac); u.men -= k; killed += k; }
    b.morale.them -= b.gloam ? 20 : 36; b.mom = (b.mom || 0) + 0.5; if (BL.addFire) BL.addFire(s, 10);
    b.log.push(`You open your hands and their whole line goes up. ${fmt(killed)} of them burn${b.gloam ? ", and the Gloamed burn like tallow" : ""}. The rest throw down their shields and run from the heat.`);
    if (!(s.crown && s.crown.revealed)) b.log.push(gain(s, { suspicion: b.gloam ? 6 : 12 }) + ".");
    return;
  }
  return _br(s, choice, arg);
};

// Fire S: Holy fire. You are your own smith, nobody sees, and the blades come out stronger.
const holy = s => !!(BL.fireRank && BL.fireRank(s) >= 5);
BL.forgeReady = s => !!(BL.sf && (BL.sf(s).lore >= 100 || holy(s)));
const _ss = BL.starSmith;
if (_ss) BL.starSmith = s => _ss(s) || (holy(s) ? "you" : null);
const _fw = BL.forgeWays;
if (_fw) BL.forgeWays = s => { const w = _fw(s); if (holy(s) && BL.sf(s).raw > 0) { const i = w.indexOf("fire"); if (i >= 0) w.splice(i, 1, "holy"); else w.unshift("holy"); } return w; };
const _cf = BL.canForge;
if (_cf) BL.canForge = function (s, from, how, kind) {
  if (!holy(s)) return _cf(s, from, how, kind);
  const F = BL.sf(s), old = F.lore; F.lore = Math.max(F.lore, 100);
  try {
    if (how === "holy") { const K = C.FORGE_KINDS[kind || "sword1"]; if (!K) return "Unknown weapon."; if (F.raw < K.m) return `Needs ${K.m} measure${K.m > 1 ? "s" : ""} of raw iron (you have ${F.raw}).`;
      const need = 30 + (F.store === "hollow" ? 10 : 0); if (s.hero.mana < need) return `Needs ${need} mana.`;
      const cost = BL.forgeCost(s, kind); if (s.gold < cost) return "Not enough gold."; return ""; }
    return _cf(s, from, how, kind);
  } finally { F.lore = old; }
};
const _fb = BL.forgeBlade;
if (_fb) BL.forgeBlade = function (s, name, from, how, kind) {
  if (!holy(s)) return _fb(s, name, from, how, kind, arguments[5]);
  const F = BL.sf(s), old = F.lore, keys = Object.keys(F.forged || {}); let pre = "";
  if (how === "holy") { const why = BL.canForge(s, null, "holy", kind); if (why) return why; const K = C.FORGE_KINDS[kind || "sword1"];
    s.hero.mana -= 30; if (F.store === "hollow") { s.hero.mana -= 10; pre = "You bring the ore up out of the Hollow yourself. "; }
    F.raw -= K.m; F.iron += K.m; if (BL.addFire) BL.addFire(s, 20); how = "iron";
    pre += "You light the fire the old smiths lit, and it is white, and quiet. The black iron burns clean in a night, and you work it yourself. "; }
  F.lore = Math.max(F.lore, 100);
  let t; try { t = _fb(s, name, from, how, kind, arguments[5]); } finally { F.lore = old; }
  for (const k of Object.keys(F.forged || {})) if (!keys.includes(k) && F.forged[k].pow != null) { F.forged[k].pow += 2; F.forged[k].holy = 1; F.forged[k].desc += " Forged in holy fire by your own hands."; if (C.BLADES[k]) Object.assign(C.BLADES[k], { pow: F.forged[k].pow, holy: 1, desc: F.forged[k].desc }); t += " Holy fire: +2 on the blade."; }
  return pre + t;
};

/* ================= Domination, earned ================= */
BL.puppets = s => s.realm ? Object.keys(s.realm.hold).filter(id => { const r = s.realm.hold[id]; return r.lord && r.lord.dominated && (r.liege === "you" || quietly(r)); }) : [];
const quietly = r => !!(r && r.lord && r.lord.fr && r.lord.fr.k === "mind" && r.lord.dominated);   // v8.1.0: yours, under somebody else's banner
BL.domCost = s => { const b = 25 + 5 * BL.puppets(s).length; return BL.mCost ? BL.mCost(s, "mind", 3, b) : b; };   // v1.8.4: mastery makes it cheaper too
BL.mindCost = (s, p) => p === 3 ? BL.domCost(s) : C.MIND[p] ? (BL.mCost && C.MIND[p].mana ? BL.mCost(s, "mind", p, C.MIND[p].mana) : C.MIND[p].mana) : 0;
BL.domNeed = (s, will) => Math.max(2, (will >= 13 ? 4 : 3) - (BL.mindRank(s) >= 4 ? 1 : 0));
function mindObj(s, key) {
  const [k, v] = String(key).split(":");
  if ((k === "lord" || k === "foe" || k === "pup") && s.realm) { const r = s.realm.hold[v]; return r && r.lord; }
  if (k === "pr") return s.court && s.court.prisoners.find(p => p.id === +v);
  return null;
}
BL.domState = function (s, T) {
  const o = mindObj(s, T.key); if (!o) return null;
  const g = o.mg || { n: 0, t: -1 }, need = BL.domNeed(s, T.will), pr = T.key.startsWith("pr:");
  const cellWait = pr ? Math.max(0, 2 - (s.turn - (o.since || 0))) : 0;
  return { n: Math.min(g.n, need), need, ready: g.n >= need && !cellWait, cellWait, next: Math.min(g.n, 2), today: g.t === s.turn };
};
const _mt = BL.mindTargets;
BL.mindTargets = function (s) {
  const T = _mt(s), r = BL.mindRank(s); if (r < 0) return T;
  for (const t of T) { const [k] = t.key.split(":"), o = mindObj(s, t.key);
    if (k === "lord" || k === "foe" || (k === "pr" && o && o.kind === "head")) { t.powers = [0, 1, 2, 3].filter(p => p <= r); t.dom = BL.domState(s, t); } }
  return T;
};
const _um = BL.useMind;
BL.useMind = function (s, key, power) {
  const [k, v] = String(key).split(":");
  if (k === "pup") return BL.renewPuppet(s, v);
  const T = BL.mindTargets(s).find(x => x.key === key);
  if (!T || !T.dom) return _um(s, key, power);
  if (!T.powers.includes(power)) return "That won't work on them.";
  const D = T.dom, o = mindObj(s, key), R = s.realm, I = s.intr;
  if (power === 3 && D.cellWait) return `Needs ${D.cellWait} more season${D.cellWait > 1 ? "s" : ""} in your cells first.`;
  if (power === 3 && !D.ready) return `Needs groundwork first: ${D.n}/${D.need} touches. Next: ${C.MIND[D.next].name}${D.today ? ", next season" : ""}.`;
  const cost = BL.mindCost(s, power); if (s.hero.mana < cost) return `Needs ${cost} mana for ${C.MIND[power].name}.`;
  s.hero.mana -= cost; if (BL.addMind) BL.addMind(s, 6 + power * 6);
  const felt = chance(s, BL.mindChance(s, T.will) + (power === 3 ? 0.1 : 0));
  const who = bare(o.name).split(" ")[0];
  let t = "", gw = "";
  if (power < 3) {
    if (power === D.next && !D.today && D.n < D.need) { o.mg = { n: (o.mg ? o.mg.n : 0) + 1, t: s.turn }; const n2 = o.mg.n; gw = n2 >= D.need ? (D.cellWait ? ` The groundwork is done (${n2}/${D.need}); ${D.cellWait} more season${D.cellWait > 1 ? "s" : ""} in your cells.` : ` The groundwork is done (${n2}/${D.need}). ${cap(he(o))} is ready.`) : ` Groundwork ${n2}/${D.need}. Next: ${C.MIND[Math.min(n2, 2)].name}, next season.`; }
    else if (D.n < D.need) gw = D.today ? " (One touch a season counts toward the groundwork.)" : ` (Groundwork needs ${C.MIND[D.next].name} next.)`;
  }
  if (k === "lord") {
    const L = o;
    if (power === 0) { L.read = s.turn; if (L.op < 30) L.watched = s.turn + 4; t = `${L.name} smiles at you and thinks ${L.op >= 60 ? "well of you, mostly" : L.op >= 40 ? "about his harvest, his debts, and how far you can be trusted" : L.op >= 25 ? "about the lords who'd pay more for his sword" : "about your death"}.`.replace(/\bhis\b/g, his(L)); }
    else if (power === 1) { const ln = R.lean && R.lean[v]; if (ln) L.leanSeen = ln; t = `You walk through ${L.name}'s memories.${ln && C.HOUSES[ln] ? ` ${cap(his(L))} heart was never yours: it's with House ${HN(ln)}.` : ` ${cap(he(L))} is what ${he(L)} seems.`}`; }
    else if (power === 2) { const SG = Math.round(20 * (BL.mPow ? BL.mPow(s, "mind", 2) : 1)); L.op = clamp(L.op + SG, 0, 100); t = `${L.name} leaves your hall thinking it was ${his(L)} own idea to love you. Opinion +${SG}.`; }
    else { L.opB = L.op; L.dominated = 1; L.domT = s.turn; L.domKind = "sworn"; L.op = 100; if (!L.traits.includes("loyal")) { L.traits.push("loyal"); L.addedLoyal = 1; } delete L.mg;
      t = `${L.name}'s will folds like wet paper. ${cap(he(L))} will never turn against you, and ${his(L)} eyes are a little empty now.`; chron(s, `Bent the will of ${L.name}.`); }
  } else if (k === "foe") {
    const r2 = R.hold[v], L = o, h = r2.liege;
    if (power === 0) { L.read = s.turn; t = `At a parley, ${L.name} smiles at you and thinks ${L.op >= 50 ? "you'd make a better liege than his own" : L.op >= 30 ? `about what you'd pay ${him(L)}` : "that you're a jumped-up sellsword"}.`.replace(/\bhis\b/g, his(L)); }
    else if (power === 1) { if (I && h && C.HOUSES[h]) I.intel[h] = s.turn + 8; t = `You walk through ${L.name}'s memories: House ${HN(h)}'s councils, its strength, its plans. You'll know how they fight for a while.`; }
    else if (power === 2) { const SG = Math.round(20 * (BL.mPow ? BL.mPow(s, "mind", 2) : 1)); L.op = clamp(L.op + SG, 0, 100); L.sugT = s.turn; t = `${L.name} rides home thinking better of you than ${he(L)} can explain. Opinion +${SG}.`; }
    else if (BL.oathNow && !BL.oathNow(s, v)) { L.opB = L.op; L.op = 100; L.dominated = 1; L.domT = s.turn; L.domKind = "foe"; L.domFrom = h; delete L.mg; delete L.fr; BL.winOver(s, v, { op: 100, k: "mind", how: "mind" });   // v8.1.0: his lord still has his oath, and you have everything else
      t = `${L.name} rides home from a parley and goes on exactly as before: the same lord, the same rent, the same chair by the fire. ${cap(he(L))} belongs to you now. Nobody can tell, and ${he(L)} can't either.`; }
    else { L.opB = L.op; r2.liege = "you"; L.op = 100; L.dominated = 1; L.domT = s.turn; L.domKind = "foe"; L.domFrom = h; delete L.mg; if (R.houses[h]) R.houses[h].op -= 20;
      t = `${L.name} rides home from a parley and tells ${his(L)} household they serve you now. ${hm(v)} is yours.`; chron(s, `${L.name} of ${hm(v)} swore to you, and no one knows why.`, true); BL.checkHighLord(s); }
  } else if (k === "pr") {
    const p = o, h = p.house;
    if (power === 0) t = `${p.name} sits in your cells thinking of House ${HN(h)}, and of how long you'll keep ${him(p)}.`;
    else if (power === 1) { if (h && I) { I.intel[h] = s.turn + 12; I.secrets[h] = (I.secrets[h] || 0) + 1; } t = `You walk through ${p.name}'s memories: House ${HN(h)}'s councils, its plans, and one thing they'd pay to keep buried.`; }
    else if (power === 2) t = `${p.name} wakes in your cells thinking you've been fair to ${him(p)}. ${cap(he(p))} can't say why.`;
    else t = dominateHead(s, p);
  }
  if (felt) {
    const n = s.suspicion >= 60 ? 9 : 5, knows = BL.mindKnows ? BL.mindKnows(s, o, k) : true;   // v1.8.4: only those who know what it is can name it
    t += knows ? ` ${cap(who)} felt something cold in ${power >= 2 ? "their head" : "the room"}, and knew what it was. ${gain(s, { suspicion: n })}.` : ` ${cap(who)} felt uneasy around you, and couldn't say why.`;
    if ((k === "lord" || k === "foe") && power < 3) o.op = clamp(o.op - 12, 0, 100);
    if (k === "foe" && power === 3) t += " The Church hears of a lord who changed sides with no price paid.";
  }
  return t + gw;
};
function dominateHead(s, p) {
  const R = s.realm, h = p.house; s.court.prisoners = s.court.prisoners.filter(x => x !== p);
  const hs = h ? BL.houseHoldings(s, h) : [];
  if (!hs.length) return `${p.name} walks out of your cells, empty-eyed. It was a waste.`;
  for (const id of hs) { const r2 = R.hold[id]; r2.liege = "you"; if (!r2.lord) r2.lord = { name: p.name, sex: p.sex || "m", traits: [], gen: 4, op: 70, opL: 0, house: HN(h), banner: C.HOUSES[h].banner }; r2.lord.op = Math.max(r2.lord.op, 55); r2.lord.kneeled = h; }
  const seat = hs.find(id => HD(id).seat) || hs[0], S = R.hold[seat];
  S.lord = Object.assign(S.lord || {}, { name: p.name, sex: p.sex || "m", head: h, house: HN(h), banner: C.HOUSES[h].banner, opL: 0 }); S.lord.traits = S.lord.traits || []; S.lord.gen = S.lord.gen || 4;
  Object.assign(S.lord, { dominated: 1, domT: s.turn, domKind: "head", domFrom: h, opB: 20, op: 100, kneeled: h });
  BL.endWar(R.houses[h]); chron(s, `${p.name} went home from your cells and House ${HN(h)} knelt.`, true); BL.checkHighLord(s);
  return `You send ${p.name} home with your will where ${his(p)} own used to be. Within the month, House ${HN(h)} kneels to you.`;
}

/* ================= waking a puppet ================= */
function clearDom(L) { delete L.dominated; delete L.domT; delete L.renewBy; if (L.addedLoyal) { L.traits = L.traits.filter(x => x !== "loyal"); delete L.addedLoyal; } }
const kindOf = L => L.domKind || "sworn";
function landsLine(s, ids) { const lev = ids.reduce((a, id) => a + (s.realm.hold[id].levy || 0), 0); return `${ids.length > 1 ? `${ids.length} holdings` : hm(ids[0])} and ${fmt(lev)} levies`; }
// what softens the waking: warmth planted under the chains (opB), a ward from his house at your table, kin by marriage
function wakeBonus(s, id) {
  const L = s.realm.hold[id].lord, h = L.domFrom; let b = 0;
  const ids = L.domKind === "head" && h ? BL.sworn(s).filter(x => s.realm.hold[x].lord.kneeled === h).concat(id) : [id];
  if (s.dyn && s.dyn.wards.some(w => ids.includes(w.from))) b += 15;
  if (h && BL.spouseHouse && BL.spouseHouse(s) === h) b += 20;
  return b;
}
const baseOp = (s, id) => { const L = s.realm.hold[id].lord; return (L.opB != null ? L.opB : 45) + wakeBonus(s, id); };
// v1.8.3: Suggestion on a puppet plants real warmth under the chains (once a season): his opinion after waking +10
BL.warmPuppet = function (s, id) {
  const r = s.realm.hold[id], L = r && r.lord; if (!L || !L.dominated) return "No one there.";
  if (BL.mindRank(s) < 2) return "Needs the Mind at C."; if (L.warmT === s.turn) return "Once a season.";
  if ((L.opB != null ? L.opB : 45) >= 90) return "Nothing more to plant there."; if (s.hero.mana < 12) return "Needs 12 mana.";
  s.hero.mana -= 12; if (BL.addMind) BL.addMind(s, 12); L.warmT = s.turn; L.opB = Math.min(90, (L.opB != null ? L.opB : 45) + 10);
  return `Under the chains, you plant something real: ${L.name} will think well of you when ${he(L)} wakes. Opinion after waking +10 (about ${Math.round(baseOp(s, id))}).`;
};
// where a lord lands after waking with a given opinion (and whether he remembers)
function landing(s, id, op, rem) {
  const L = s.realm.hold[id].lord, K = kindOf(L), h = L.domFrom;
  if (quietly(s.realm.hold[id])) return rem ? { go: "tell", t: `tells House ${HN(s.realm.hold[id].liege)} everything` } : op >= 40 ? { go: "friend", t: "stays your friend" } : { go: "part", t: "owes you nothing" };
  if (K === "head" && C.HOUSES[h]) { const ids = BL.sworn(s).filter(x => s.realm.hold[x].lord.kneeled === h); return rem || op < 35 ? { go: "house", t: `House ${HN(h)} breaks its oath: ${landsLine(s, ids)}${rem ? ", and war" : ""}` } : { go: "stay", t: `House ${HN(h)} stays knelt` }; }
  if (K === "foe" && C.HOUSES[h] && !BL.houseEnded(s, h)) return rem || op < 35 ? { go: "home", t: `goes back to House ${HN(h)} with ${landsLine(s, [id])}` } : { go: "stay", t: `stays sworn (House ${HN(h)} may call him back)`.replace(/\bhim\b/, him(L)) };
  return { go: "stay", t: op >= 35 ? "stays sworn" : op >= 15 ? "stays sworn, sullen: may hold back his levies".replace(/\bhis\b/, his(L)) : "may rise against you" };
}
BL.wakePreview = function (s, id) {
  const ob = baseOp(s, id);
  const g = clamp(Math.round(ob + 15), 0, 100), l = clamp(Math.round(ob - 10), 0, 100);
  return { gentle: { op: g, t: landing(s, id, g, false).t }, let: { op: l, t: landing(s, id, l, false).t, rem: landing(s, id, 10, true).t } };
};
// mode: gentle | let | funeral | found
BL.wakePuppet = function (s, id, mode) {
  const R = s.realm, r = R.hold[id], L = r && r.lord; if (!L || !L.dominated) return "";
  const ob = baseOp(s, id), rem = mode === "funeral" || mode === "found" || (mode === "let" && chance(s, 1 / 3));
  const op = rem ? 10 : clamp(Math.round(ob + (mode === "gentle" ? 15 : -10)), 0, 100);
  const where = landing(s, id, op, rem), h = L.domFrom, K = kindOf(L);
  clearDom(L); L.op = op;
  let t = rem ? `${L.name} wakes, and remembers: your voice in ${his(L)} head, the years that weren't ${his(L)} own.` : `${L.name} wakes as if from a long fever${mode === "gentle" ? ", and thinks all of it was " + his(L) + " own choice" : ", and doesn't quite know where the years went"}.`;
  if (mode === "gentle" && chance(s, 0.1)) t += ` ${cap(he(L))} feels the seam. ${gain(s, { suspicion: 5 })}.`;
  if (rem && mode === "let") t += ` ${gain(s, { suspicion: 8 })}.`;
  if (where.go === "friend") { L.fr = { k: "friend", t: s.turn, how: "woke" }; t += ` ${cap(he(L))} ${where.t}.`; }
  else if (where.go === "part" || where.go === "tell") { delete L.fr; t += ` ${cap(he(L))} ${where.t}.${where.go === "tell" ? BL.courtFound(s, r.liege, id, 20) : ""}`; }
  else if (where.go === "home") { r.liege = h; L.op = rem ? 5 : op; delete L.wokeFrom; if (R.houses[h]) R.houses[h].op = clamp(R.houses[h].op - (rem ? 25 : 8), -100, 100);
    t += ` ${cap(he(L))} ${where.t}.`; BL.news && BL.news(s, `${L.name} goes back to House ${HN(h)}.`);
    if (rem && R.houses[h] && !R.houses[h].war && !(BL.isAlly && BL.isAlly(s, h)) && chance(s, 0.5)) t += " " + BL.declareWar(s, h, 0, { k: "woke", who: L.name }); }
  else if (where.go === "house") { const ids = BL.sworn(s).filter(x => R.hold[x].lord.kneeled === h).concat(id);
    for (const x of ids) { R.hold[x].liege = h; R.hold[x].lord.kneeled = 0; } L.head = h; R.houses[h].op = rem ? -50 : clamp(R.houses[h].op - 30, -100, 100);
    if (!BL.bound(s, h) && (rem || chance(s, 0.6))) { BL.blame(s, h, "woke", { who: L.name }); R.houses[h].war = 1; R.houses[h].weary = 0; }
    t += ` ${where.t}.`; chron(s, `House ${HN(h)} broke its oath when ${L.name} woke.`, true); s.stop = s.stop || "war"; }
  else { if (K === "foe" && C.HOUSES[h]) L.wokeFrom = h; t += ` ${cap(he(L))} ${where.t}.`; }
  chron(s, `${L.name} woke${rem ? " and remembered" : ""}.`, rem);
  return t;
};
// renewing a puppet after a succession: any touch of the new ruler's Mind
BL.renewPuppet = function (s, id) {
  const r = s.realm && s.realm.hold[id], L = r && r.lord; if (!L || !L.dominated) return "No one there.";
  if (BL.mindRank(s) < 0) return "You don't have the Mind.";
  if (s.hero.mana < BL.mindCost(s, 0)) return `Needs ${BL.mindCost(s, 0)} mana.`;
  s.hero.mana -= BL.mindCost(s, 0); if (BL.addMind) BL.addMind(s, 6); delete L.renewBy;
  let t = `You find ${L.name}'s will where your parent left it, and put your own hand on it. ${cap(he(L))} is yours now.`;
  if (chance(s, BL.mindChance(s, 10))) t += ` ${gain(s, { suspicion: 3 })}.`;
  return t;
};

/* ================= releasing a puppet ================= */
BL.releaseOk = (s, how, order) => order && BL.mindRank(s) < 3 ? "Needs the Mind at B for a last order." : how === "gentle" && BL.mindRank(s) < 2 ? "Needs the Mind at C to wake them gently." : how === "gentle" && s.hero.mana < 12 ? "Needs 12 mana." : "";
BL.releasePuppet = function (s, id, how, order) {
  const R = s.realm, r = R.hold[id], L = r && r.lord; if (!L || !L.dominated || r.liege !== "you" && !quietly(r)) return "No one there.";
  const why = BL.releaseOk(s, how, order); if (why) return why;
  if (order === "ward" && quietly(r)) return `House ${HN(r.liege)} would ask why.`;
  if (order === "ward" && s.dyn && s.dyn.wards.some(w => w.from === id)) return "You already hold one of theirs.";
  if (how === "gentle") s.hero.mana -= 12;
  let pre = "";
  if (order === "rent") { const g = Math.round((BL.holdingGold ? BL.holdingGold(s, id) : 40) * 4); s.gold += g; pre = `On your last order ${L.name} empties ${his(L)} treasury into yours: ${fmt(g)} gold, a year's rents. `; }
  if (order === "ward" && BL.takeWard) pre = `On your last order: ${BL.takeWard(s, id)} `;
  if (order === "keep") return stepDown(s, id, how);
  return pre + BL.wakePuppet(s, id, how);
};
// "Step down": he names you his heir and goes to the cloister; the keep is yours. His son becomes a claimant.
function stepDown(s, id, how) {
  const R = s.realm, r = R.hold[id], L = r.lord, rem = how === "let" && chance(s, 1 / 3), h = L.domFrom;
  const heirSex = chance(s, 0.75) ? "m" : "f", heir = BL.unlike(s, `${pick(s, C.NAMES[heirSex])} ${L.house || bare(L.name).split(" ").slice(-1)[0]}`, heirSex);
  let t = `On your last order ${L.name} names you heir to ${hm(id)} before ${his(L)} lords and goes to the cloister. ${hm(id)} is yours to rule, or to grant.`;
  if (L.head && C.HOUSES[L.head]) t += ` The rest of House ${HN(L.head)} stays knelt, for now, with no head.`;
  if (quietly(r)) { const o = r.liege; r.was = o; r.liege = "you"; delete r.refusedSeat; if (R.houses[o]) { R.houses[o].op = clamp(R.houses[o].op - 20, -100, 100); t += ` House ${HN(o)} has lost a keep to a signature (−20).`; } }   // v8.1.0: everybody sees this one
  r.lord = null; r.cast = null; r.gar = Math.max(r.gar || 0, 60);
  if (rem) t += ` In the cloister, ${he(L)} remembers. ${gain(s, { suspicion: 8 })}.`;
  if (BL.addRival) { BL.addRival(s, { name: heir, sex: heirSex, from: "dispossessed", knows: rem ? 1 : 0, grudge: 70 }); t += ` ${heir}, ${his(L)} ${heirSex === "f" ? "daughter" : "son"}, rides away from the keep that should have been ${heirSex === "f" ? "hers" : "his"}.`; }
  chron(s, `${L.name} gave ${hm(id)} to you and went to the cloister.`, true);
  return t + convenient(s);
}
C.RIVAL_FROM = C.RIVAL_FROM || {}; C.RIVAL_FROM.dispossessed = "lost the family keep to you";
// D: a pattern of convenient ends
function convenient(s) { const F = FE(s); F.ends++; if (F.ends >= 3 && !s.queue.some(q => /^fe_questions/.test(q))) { s.queue.push("fe_questions"); return " People are starting to count how many of your lords have stepped down."; } return ""; }

/* ================= household knights, grants and new lords ================= */
const bondT = b => BL.bondTier ? BL.bondTier(b || 0) : `bond ${Math.round(b || 0)}`;
// v3.2.7 (Renzio: "when I give a seat, those who already have one shouldn't be among the options"): a councillor keeps his
// chair when given land, so he showed up again for the next keep. Someone who already holds a keep of yours isn't offered.
BL.hasLand = (s, p) => { const r = p && p.landed && s.realm && s.realm.hold[p.landed]; return !!(r && r.lord && r.liege === "you"); };
const gone = (s, id, p) => BL.absent(p) || (/^wall:/.test(id) && BL.postOf(s, p) === "away");
BL.householdKnights = function (s) {
  const out = [], K = s.court;
  for (const c of s.companies) { if (c.captain && isSer(c.captain)) out.push({ id: "cap:" + c.id, p: c.captain, post: `Captain of ${(C.UNITS[c.type] ? C.UNITS[c.type].plural : c.name).toLowerCase()}`, leave: (c.lts || []).length ? "a lieutenant steps up" : "the men need a new captain" });
    (c.lts || []).forEach((l, i) => { if (isSer(l)) out.push({ id: `lt:${c.id}:${i}`, p: l, post: `Lieutenant, ${(C.UNITS[c.type] ? C.UNITS[c.type].plural : c.name).toLowerCase()}`, leave: "" }); }); }
  for (const v of (s.realm && s.realm.standouts) || []) if (isSer(v)) out.push({ id: "vet:" + v.id, p: v, post: "Veteran who stood out", leave: "" });
  if (K) { for (const k in K.seats) { const c = K.seats[k]; if (c && !c.companion && isSer(c) && !BL.hasLand(s, c)) out.push({ id: "cou:" + k, p: c, post: `Your ${BL.seatName(s, k)}`, leave: "keeps the seat", bondOf: c.op }); }
    for (const w of K.wall) out.push({ id: "wall:" + w.id, p: w, post: "Of the Pillars", leave: "leaves the Pillars (a Pillar holds no land)" }); }
  if (s.realm) for (const id of BL.direct(s)) { const c = s.realm.hold[id].cast; if (c && isSer(c)) out.push({ id: "cst:" + id, p: c, post: `Castellan of ${hm(id)}`, leave: "", hold: id }); }
  return out.filter(g => !gone(s, g.id, g.p));
};
BL.kinGrantees = function (s) {
  const out = [], D = s.dyn; if (!D) return out;
  for (const k of BL.kids(s)) if (BL.kidAge(s, k) >= C.ADULT && !k.out && !k.landed && !k.ward && !(BL.heir && BL.heir(s) === k)) out.push({ id: "kid:" + k.id, p: k, post: `Your ${k.sex === "f" ? "daughter" : "son"}, ${BL.kidAge(s, k)}` });
  for (const x of D.sibs || []) if (x.alive && !x.exiled && !x.landed && !x.out) out.push({ id: "sib:" + x.id, p: x, post: `Your ${x.sex === "f" ? "sister" : "brother"}` });
  return out.filter(g => !gone(s, g.id, g.p));
};
const lordOp = p => clamp(Math.round(60 + (p.bond != null ? p.bond : 30) * 0.35), 60, 95);
BL.grantees = function (s) {
  const out = [];
  for (const g of BL.householdKnights(s)) { const b = g.bondOf != null ? g.bondOf : g.p.bond;
    out.push({ id: g.id, name: g.p.name, kind: "knight", desc: `${g.post}. Command ${g.p.skill || 1}, ${g.p.battles || 0} battle${(g.p.battles || 0) === 1 ? "" : "s"}, ${bondT(b)}: opinion about ${lordOp({ bond: b })}.${g.leave ? ` ${cap(g.leave)}.` : ""}` }); }
  for (const g of BL.kinGrantees(s)) out.push({ id: g.id, name: g.p.name + (s.house ? ` ${s.house.name}` : ""), kind: "kin", desc: `${g.post}. A cadet branch of your house: opinion about 88, and loyal.` });
  out.push({ id: "stranger", name: "A stranger with a sword", kind: "stranger", desc: "A hedge knight who needs land. Opinion about 60, and you can't know his loyalty." });
  return out;
};
const _gl = BL.grantLand;
BL.grantLand = function (s, hid, who) {
  const R = s.realm, r = R.hold[hid]; if (!BL.grantables(s).includes(hid)) return "You can't grant that.";
  const K = s.court, [k, a, b] = String(who).split(":");
  if (!BL.grantees(s).some(g => g.id === who)) return "They can't take land now.";
  let p = null, kin = 0, roots = 0, note = "";
  if (k === "cap") { const c = s.companies.find(x => x.id === +a); if (!c || !c.captain) return "No one there."; p = c.captain; c.captain = BL.takeLt(c) || (BL.ownCo(c) ? null : BL.newCaptain(s, { traits: 1, bond: 25 })); if (c.captain) { c.captain.since = s.turn; delete c.captain.acting; note = ` ${c.captain.name} takes ${p.sex === "f" ? "her" : "his"} place.`; } else { c.raise = 1; note = " The men need a new captain."; } }
  else if (k === "lt") { const c = s.companies.find(x => x.id === +a); p = c && (c.lts || [])[+b]; if (!p) return "No one there."; c.lts.splice(+b, 1); }
  else if (k === "vet") { p = R.standouts.find(x => x.id === +a); if (!p) return "No one there."; R.standouts = R.standouts.filter(x => x !== p); }
  else if (k === "cou") { p = K && K.seats[a]; if (!p) return "No one there."; p.landed = hid; }
  else if (k === "wall") { p = K && K.wall.find(x => x.id === +a); if (!p) return "No one there."; K.wall = K.wall.filter(x => x !== p); if (s.dep) (s.dep.fell = s.dep.fell || []).push(p.id);
    chron(s, `${p.name} left the Pillars, given lands at ${hm(hid)}.`); if (BL.bookSync) { const B = BL.bookSync(s), pg = B.find(x => x.id === p.id); if (pg) pg.end = { d: BL.date(s), t: `Given lands at ${hm(hid)}.`, died: 0 }; } if (BL.arrangePosts) BL.arrangePosts(s); note = " The Pillars have a seat open."; }
  else if (k === "cst") { const r2 = R.hold[a]; p = r2 && r2.cast; if (!p) return "No one there."; r2.cast = null; if (a === hid) roots = 1; }
  else if (k === "kid") { p = BL.kidById(s, +a); if (!p) return "No one there."; p.landed = hid; kin = 1; }
  else if (k === "sib") { p = BL.sibById(s, +a); if (!p) return "No one there."; p.landed = hid; kin = 1; }
  else if (k === "stranger") p = { name: BL.unlike(s, `Ser ${pick(s, C.NAMES.m)} ${pick(s, C.MINOR_SURNAMES)}`, "m"), sex: "m", skill: ri(s, 2, 4), bond: 0, stranger: 1 };
  else return _gl(s, hid, who);
  const sex = p.sex || "m", nm = kin ? `${bare(p.name).split(" ")[0]} ${s.house ? s.house.name : bare(BL.heroName(s)).split(" ").slice(-1)[0]}` : bare(p.name);
  const op = kin ? 88 : p.stranger ? 60 : lordOp({ bond: k === "cou" ? p.op : p.bond });
  const loyal = kin || (p.traits && p.traits.includes("loyal")) || (!p.stranger && (k === "cou" ? p.op : p.bond || 0) >= 60) || (p.stranger && chance(s, 0.25));
  r.lord = { name: `${sex === "f" ? "Lady" : "Lord"} ${nm}`, sex, traits: loyal ? ["loyal"] : [], gen: clamp(Math.round((p.skill || 3) * 0.7), 1, 7), op, opL: 0, house: kin && s.house ? s.house.name : nm.split(" ").slice(-1)[0], banner: kin && s.house ? s.house.banner || null : null, granted: 1 };
  if (!p.stranger) { BL.carry(p, r.lord); if (!kin) BL.landed(p, r.lord); if (p.sword != null) r.lord.sword = p.sword; const a = kin ? BL.kidAge(s, p) : p.age; if (a) { r.lord.born = BL.bornIn(s, a); r.lord.die = Math.max(a + 6, 56 + (a * 7 + nm.length * 5) % 26); } }   // v7.0.0: the same person, the same years
  if(k==="cap") BL.landedService(s,p,r.lord,s.companies.find(c=>c.id===+a).name);
  if (kin) r.lord.kin = 1;
  r.cast = null;
  // A: a new lord has no roots: half the levies at first, full in about two years
  if (!roots) { const gap = Math.round(r.levy * 0.5); r.rootGap = (r.rootGap || 0) + gap; r.rootFull = gap; r.levy -= gap; }
  for (const id of BL.sworn(s)) if (id !== hid) { const L = R.hold[id].lord; if (L.traits.includes("proud")) L.op = clamp(L.op - 3, 0, 100); }
  chron(s, `Granted ${hm(hid)} to ${r.lord.name}.`, true);
  return `${r.lord.name} kneels as lord of ${hm(hid)}${kin ? ", a branch of your own house" : ""}. You lose its rents but gain a lord who owes you everything.${roots ? " The people already know " + him(p) + ": the levies come at once." : " The people don't know " + him(p) + " yet: half the levies answer at first, all of them in about two years."}${note}`;
};
// castellans: your knights first, then veterans, then a hedge knight for hire
const _co = BL.castellanOptions;
BL.castellanOptions = function (s, id) {
  const out = _co(s, id).map(o => o.key[0] === "k" ? Object.assign(o, { label: `${o.who.name}, a hedge knight for hire`, desc: `A stranger. Command ${o.who.skill}. ${fmt(o.who.cost)} gold, then 10 a season.` }) : o);
  const mine = [];
  for (const c of s.companies) (c.lts || []).forEach((l, i) => { if (isSer(l)) mine.push({ key: `L${c.id}:${i}`, who: l, label: `${l.name}, your knight`, desc: `Lieutenant of ${(C.UNITS[c.type] ? C.UNITS[c.type].plural : c.name).toLowerCase()}. Command ${l.skill || 1}, ${bondT(l.bond)}. Leaves the company.` }); });
  return mine.concat(out.filter(o => o.key[0] === "v" && isSer(o.who)), out.filter(o => !(o.key[0] === "v" && isSer(o.who))));
};
const _sc = BL.setCastellan;
BL.setCastellan = function (s, id, key) {
  if (key[0] !== "L") return _sc(s, id, key);
  const [a, b] = key.slice(1).split(":"), c = s.companies.find(x => x.id === +a), l = c && (c.lts || [])[+b]; if (!l) return "";
  c.lts.splice(+b, 1); s.realm.hold[id].cast = { kind: "knight", name: l.name, skill: l.skill || 1, greedy: l.traits && l.traits.includes("greedy") ? 1 : 0, bond: l.bond || 30 };
  return `${l.name} now holds ${hm(id)} for you.`;
};

/* ================= battlefield knightings ================= */
// a job's battle is kept under the job's own name ("Run down the reavers"): in a sentence it's the fight to run them down
BL.fightName = n => { n = String(n || "the battle"); const low = n.charAt(0).toLowerCase() + n.slice(1);
  return /^(The|A|An) /.test(n) ? low : /^Battle /.test(n) ? `the ${low}` : /^Fight /.test(n) ? `the ${low}` : /^Hunt /.test(n) ? `the hunt for ${n.slice(5)}` : /^(Run|Clear|Break|Hold|Take|Guard|Escort|Burn|Raid|Relieve|Drive|Kill|Defend|Ride|Put|Storm|Bring|Win|Stop|Scatter|Catch|Lift|Free|Save|Slay|Bury|Follow|Find) /.test(n) ? `the fight to ${low}` : /^(Raiders|Bandits|Beasts|Reavers|Wolves|Rebels) /.test(n) ? `the fight with ${low}` : n; };
// v7.0.0: lives from before that was true still say "fell at Run down the reavers", and "0 against 1,373" for a field only your dead stood on. The words are put right as they open; the deeds are the same
const OLDJOB = / at ((?:Run|Clear|Break|Hold|Take|Guard|Escort|Burn|Raid|Relieve|Drive|Kill|Defend|Put|Storm|Bring|Win|Stop|Scatter|Catch|Lift|Free|Save|Slay|Bury|Follow|Find|Fight|Hunt|Raiders|Bandits|Beasts|Reavers|Wolves|Rebels) [^.]+)\./;
const oldWords = t => t.replace(OLDJOB, (m, n) => ` at ${BL.fightName(n)}.`).replace(/^((?:Won|Lost) the battle at .*: )0 against /, "$1nobody but the dead against ");
const _ldF = BL.load; if (_ldF) BL.load = function () { const s = _ldF.apply(this, arguments); if (!s) return s; for (const id in (s.realm || {}).hold || {}) { const T = s.realm.hold[id].trouble; if (T && C.HOLDINGS[id] && T.men > BL.troubleMost(id)) T.men = BL.troubleMost(id); } for (const e of s.chronicle || []) if (e && typeof e.t === "string") e.t = oldWords(e.t); if (Array.isArray(s.report)) s.report = s.report.map(t => typeof t === "string" ? oldWords(t) : t); return s; };
const _cab = BL.captainsAfterBattle;
BL.captainsAfterBattle = function (s, b) {
  const before = new Set(((s.realm && s.realm.standouts) || []).map(v => v.id));
  if (_cab) _cab(s, b);
  if (!b || b.result !== "won" || b.led || b.hollowHost || !(BL.isKnight && BL.isKnight(s))) return;
  const cos = new Set(((b.you && b.you.units) || []).map(u => u.co)), list = [];
  for (const c of s.companies) if (cos.has(c.id)) { if (c.captain && !isSer(c.captain)) list.push("cap:" + c.id); (c.lts || []).forEach((l, i) => { if (!isSer(l)) list.push(`lt:${c.id}:${i}`); }); }
  for (const v of (s.realm && s.realm.standouts) || []) if (!before.has(v.id) && !isSer(v)) list.push("vet:" + v.id);
  if (!list.length) return;
  if (FE(s).fieldT != null && s.turn - FE(s).fieldT < 12) return;   // v2.7.5 (Renzio: fewer repeats): a field knighting at most every three years (v5.4.0; was two)
  FE(s).fieldT = s.turn; FE(s).field = { t: s.turn, name: BL.fightName(b.name), list: list.slice(0, 8), n: 0 };
  if (!s.queue.includes("fe_field")) s.queue.push("fe_field");
};
const fieldWho = (s, ref) => BL.dubTarget ? BL.dubTarget(s, ref) : null;
ev({ id: "fe_field", valid: s => { const F = FE(s).field; return !!(F && F.n < 2 && BL.isKnight(s) && F.list.some(r => { const p = fieldWho(s, r); return p && !isSer(p); })); },
  title: "Knighted on the field",
  text: s => { const F = FE(s).field; const O = [`After ${F.name}, with the dead still being counted, your men stand in a ring and wait.`, `It's quiet at last, after ${F.name}. Someone has stuck a banner in the mud, and your men gather round it.`, `Rain on the dead after ${F.name}. Your men won't go to their fires yet; they're waiting to see if you'll say anything.`, `After ${F.name}, a sergeant you barely know clears his throat and says what the camp is thinking: some of them earned more than pay today.`][F.t % 4];   // v2.7.5: four ways in
    return `${O} A knight may make knights on the field where they earned it.${F.n ? " One has risen already. You may raise one more." : " You may raise up to two."}`; },
  choices: s => { const F = FE(s).field, L = F.list.map(r => ({ r, p: fieldWho(s, r) })).filter(x => x.p && !isSer(x.p)).slice(0, 4);
    return L.map(x => ({ t: `Knight ${x.p.name}`, hint: `${x.r.startsWith("cap") ? "Captain" : x.r.startsWith("lt") ? "Lieutenant" : "Stood out today"} · command ${x.p.skill || 1} · ${(x.p.battles || 0)} battle${(x.p.battles || 0) === 1 ? "" : "s"}`, go(s2) { const t = BL.dub(s2, x.r, true); F.n++; if (F.n < 2) s2.queue.unshift("fe_field"); return t; } }))
      .concat([{ t: F.n ? "That's enough for one day" : "Not today", go: () => { F.n = 2; return "Your men go back to burying the dead."; } }]); } });

/* ================= the forgetting (Mind S) ================= */
const gen = s => s.dyn ? s.dyn.gen : 1;
BL.canForget = s => BL.mindRank(s) < 5 ? "Needs the Mind at S." : s.crown && s.crown.revealed ? "You can't make the realm forget what it has seen in daylight." : FE(s).forgot === gen(s) ? "Once a generation. You've used it." : s.hero.mana < C.MIND[5].mana ? `Needs ${C.MIND[5].mana} mana.` : "";
BL.forget = function (s) {
  const why = BL.canForget(s); if (why) return why;
  s.hero.mana -= C.MIND[5].mana; FE(s).forgot = gen(s); if (BL.addMind) BL.addMind(s, 40);
  const was = Math.round(s.suspicion); s.suspicion = 0;
  s.queue = s.queue.filter(q => !/^(inquisitor|accused|trial)/.test(q));
  if (s.night && s.night.trail != null) s.night.trail = 0;
  chron(s, "The realm forgot.", true);
  return `You sit very still for a night and a day, and reach out over the whole realm at once. Clerks lose their papers. Witnesses lose the thread of what they saw. An inquisitor stops on the road and can't remember where he was riding. Suspicion ${was} → 0.`;
};

/* ================= succession: the funeral storm ================= */
BL.onSucceed = function (s, lines) {
  const P = BL.puppets(s); if (!P.length) return;
  if (s.hero.mind >= 0) { for (const id of P) s.realm.hold[id].lord.renewBy = s.turn + 8; const whose = s.dyn && s.dyn.rulers.at(-1).sib ? `${s.dyn.rulers.at(-2).name}'s` : "your parent's"; lines.push(`${P.length} of ${whose} puppets wait for ${s.hero.name}'s touch. Renew each with the Mind within two years, or they wake.`); return; }
  const mine = new Set(BL.sworn(s).concat(BL.direct(s))); let n = 0;
  for (const id of P) { BL.wakePuppet(s, id, "funeral"); n++; }
  const lost = [...mine].filter(id => s.realm.hold[id].liege !== "you").length;
  lines.push(`At the funeral, ${n} lord${n > 1 ? "s" : ""} wake${n > 1 ? "" : "s"} from ${s.dyn && s.dyn.rulers.at(-1).sib ? `${s.dyn.rulers.at(-2).name}'s` : "your parent's"} grip, and remember${n > 1 ? "" : "s"}${lost ? `. ${lost} holding${lost > 1 ? "s go" : " goes"} back to ${lost > 1 ? "their old houses" : "its old house"}` : ""}.`);
};

/* ================= each season ================= */
function feSeason(s) {
  if (!s.realm || s.dead) return; const R = s.realm, F = FE(s);
  for (const id in R.hold) { const r = R.hold[id]; if (r.lord && r.lord.dominated && r.liege !== "you" && !quietly(r)) clearDom(r.lord); }
  for (const id of BL.puppets(s)) { const L = R.hold[id].lord; L.op = 100;
    if (L.renewBy != null && s.turn > L.renewBy) say(s, `Nobody renewed ${L.name}'s chains. ${BL.wakePuppet(s, id, "let")}`); }
  // kin notice a head of house who isn't himself
  for (const id of BL.puppets(s)) { const L = R.hold[id].lord; if (L.domKind === "head" && s.turn - (L.domT || 0) >= 4 && chance(s, 0.03) && !s.queue.some(q => /^fe_kin/.test(q))) s.queue.push("fe_kin:" + id); }
  // inquisitors find a puppet
  const P = BL.puppets(s);
  if (s.suspicion >= 60 && P.length && !(s.crown && s.crown.revealed) && chance(s, Math.min(0.2, 0.03 * P.length))) { const id = pick(s, P), nm = R.hold[id].lord.name; const t = BL.wakePuppet(s, id, "found"); s.suspicion = clamp(s.suspicion + 12, 0, 100); say(s, `An inquisitor sits with ${nm} for an evening and asks the right questions. ${t} Suspicion +12.`); chron(s, `The inquisitors woke ${nm}.`, true); }
  // lords you took from another house may go home once they've woken
  for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (!L.wokeFrom) continue; const h = L.wokeFrom;
    if (!C.HOUSES[h] || L.op >= 60 || BL.houseEnded(s, h)) { delete L.wokeFrom; continue; }
    if (L.op < 35 && chance(s, 0.15)) { R.hold[id].liege = h; delete L.wokeFrom; say(s, `${L.name} of ${hm(id)} goes back to House ${HN(h)}, and takes ${his(L)} levies.`); BL.news && BL.news(s, `${L.name} returns to House ${HN(h)}.`); } }
  // new lords put down roots
  for (const id in R.hold) { const r = R.hold[id]; if (!(r.rootGap > 0)) continue;
    const d = Math.min(r.rootGap, Math.max(1, Math.ceil((r.rootFull || r.rootGap) / 8))); r.levy += d; r.rootGap -= d;
    if (r.liege === "you" && r.lord && !r.trouble && chance(s, 0.03) && BL.startTrouble) BL.startTrouble(s, id, "bandits"); }
  if (F.field && s.turn - F.field.t > 1) F.field = null;
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); feSeason(s); };
BL.feSeason = feSeason;

/* ================= events ================= */
const kinId = s => s.evArg && s.evArg[0];
ev({ id: "fe_kin", valid: s => { const r = s.realm && s.realm.hold[kinId(s)]; return !!(r && r.lord && r.lord.dominated && r.liege === "you"); }, title: "He isn't himself",
  text: s => { const L = s.realm.hold[kinId(s)].lord, h = L.domFrom; return `${L.name}'s ${pick(s, ["brother", "eldest son", "wife", "sister"])} has written to every lord of House ${HN(h)}: since ${he(L)} came home from your cells, ${he(L)} hasn't been ${him(L)}self. ${cap(he(L))} signs what ${he(L)}'s given, and smiles at nothing. They want ${him(L)} set aside.`; },
  choices: s => { const id = kinId(s), L = s.realm.hold[id].lord, h = L.domFrom; return [
    { t: "Touch their mind too", hint: "Suggestion (the Mind, C). 12 mana. They might feel it.", req: s2 => BL.mindRank(s2) < 2 ? "Needs the Mind at C." : s2.hero.mana < 12 ? "Needs 12 mana." : null, go(s2) { s2.hero.mana -= 12; if (BL.addMind) BL.addMind(s2, 12); if (chance(s2, 0.8)) return "A week later the letters stop. They're sure now that it was grief talking."; return `It holds, but they felt you. ${gain(s2, { suspicion: 8 })}.`; } },
    { t: "Take one of them as your ward", hint: "A hostage at your table keeps the family quiet.", req: s2 => s2.dyn && s2.dyn.wards.some(w => w.from === id) ? "You already hold one of theirs." : null, go(s2) { return BL.takeWard ? BL.takeWard(s2, id) : ""; } },
    { t: "Let them talk", hint: `House ${HN(h)} may break with you.`, go(s2) { if (chance(s2, 0.5)) return `The other lords of House ${HN(h)} decide it's grief, and do nothing. ${gain(s2, { suspicion: 4 })}.`; return `They set ${L.name} aside. ${BL.wakePuppet(s2, id, "found")}`; } }]; } });
ev({ id: "fe_questions", valid: s => FE(s).ends >= 3 && !(s.crown && s.crown.revealed), title: "Questions at court",
  text: s => `A clerk of the Hierarch has come with a list. ${FE(s).ends} of your lords have handed their keeps to you and gone to the cloister, and every one of those keeps went to your own people. He is polite. He would like to understand.`,
  choices: [
    { t: "Answer him yourself", hint: "Presence.", go(s, h) { if (chance(s, 0.35 + s.hero.stats.presence * 0.03)) return "You talk about piety, and old men tired of ruling. He goes away satisfied, mostly."; return `He writes down everything you say. ${gain(s, { suspicion: 10 })}.`; } },
    { t: "Make a gift to his chapter", hint: "300 gold.", req: s => s.gold < 300 ? "Not enough gold." : null, go(s) { s.gold -= 300; return "His chapter gets a new roof. His list gets lost."; } },
    { t: "Make him forget the list", hint: "Suggestion (the Mind, C). 12 mana.", req: s => BL.mindRank(s) < 2 ? "Needs the Mind at C." : s.hero.mana < 12 ? "Needs 12 mana." : null, go(s) { s.hero.mana -= 12; if (chance(s, 0.85)) return "He leaves without the list, and without knowing he had one."; return `He leaves without it, and with a headache he'll remember. ${gain(s, { suspicion: 6 })}.`; } },
    { t: "Send him away", go(s) { for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op - 3, 0, 100); return `He goes, and talks. ${gain(s, { suspicion: 15 })}. Your lords hear about it too.`; } }] });

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
