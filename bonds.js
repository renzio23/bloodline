/* Bloodline v1.8.6 (Renzio's calls, 15 Dec 2026): bonds you build, and Pillars you choose.
   - Sparring: train your sword with a Pillar, captain, lieutenant or your master-at-arms. Bond +4. If you're the better
     sword they learn from you (up to your rank); if they're better, you learn faster.
   - Your choices count: people react to what you do by who they are (mercy, hard calls, wins, a good haul).
   - Honour someone at a feast. One personal request a year across your household. First Pillar at any title.
   - Pillars from your own people (any captain, lieutenant, knight or veteran with sword B+), a sworn lord's son or
     daughter, or a house's legendary knight (ask their house, or beat them in a duel).
   Loaded after siege.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLBD = 1;
const ev = o => { o.manual = 1; E.push(o); };
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const BD = s => { s.bd = s.bd || { leg: {}, reqT: -99, said: [] }; return s.bd; };
const first = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady) /, "").split(" ")[0];

/* ================= people you have, and their temper ================= */
// everyone whose bond (or opinion) you can build: Pillars, captains, lieutenants, councillors
BL.household = function (s) {
  const out = [], K = s.court;
  if (K) { for (const w of K.wall) out.push({ ref: "wall:" + w.id, p: w, post: w.keeper ? "First Pillar" : "Pillar", key: "bond" });
    for (const k in K.seats) { const c = K.seats[k]; if (c && !c.companion) out.push({ ref: "cou:" + k, p: c, post: BL.seatName(s, k), key: "op" }); } }
  for (const c of s.companies) { if (!BL.ownCo(c)) continue; const kn = (C.UNITS[c.type] ? C.UNITS[c.type].plural : c.name).toLowerCase();
    if (c.captain) out.push({ ref: "cap:" + c.id, p: c.captain, post: `captain, ${kn}`, key: "bond" });
    (c.lts || []).forEach((l, i) => out.push({ ref: `lt:${c.id}:${i}`, p: l, post: `lieutenant, ${kn}`, key: "bond" })); }
  return out;
};
const bump = (H, n) => { H.p[H.key] = clamp((H.p[H.key] || 0) + n, 0, 100); };
// honourable | ruthless | pragmatic | greedy
BL.temper = function (p) {
  if (!p) return null; if (p.con) return p.flaw === "greedy" && p.con === "pragmatic" ? "greedy" : p.con;
  const T = (p.traits || []);
  if (T.includes("butcher") || T.includes("cruel")) return "ruthless";
  if (T.includes("greedy")) return "greedy";
  if (T.includes("honest") || T.includes("loyal") || T.includes("steady")) return "honourable";
  if (T.includes("ambitious") || T.includes("bold") || T.includes("veteran")) return "pragmatic";
  return null;
};
// kind: mercy | cruel | win | loot | broke
const LIKES = { mercy: { honourable: 3, ruthless: -1 }, cruel: { ruthless: 3, honourable: -2 }, win: { pragmatic: 2, ruthless: 1, greedy: 1 }, broke: { honourable: -6, pragmatic: -2 } };
const WHY = { mercy: "your mercy", cruel: "the hard call", win: "the victory", broke: "your broken word" };
BL.judgeChoice = function (s, kind) {
  const L = LIKES[kind]; if (!L) return; const up = [], down = [];
  for (const H of BL.household(s)) { const t = BL.temper(H.p), n = t && L[t]; if (!n) continue; bump(H, n); (n > 0 ? up : down).push(first(H.p.name)); }
  const t = [];
  if (up.length) t.push(`${up.slice(0, 2).join(" and ")}${up.length > 2 ? ` and ${up.length - 2} more` : ""} approved of ${WHY[kind]}.`);
  if (down.length) t.push(`${down.slice(0, 2).join(" and ")}${down.length > 2 ? ` and ${down.length - 2} more` : ""} did not.`);
  if (t.length) say(s, t.join(" "));
};
// hooks: what you do with the fallen and the captive, terms, threats, victories
const _fch = BL.fallChoose;
BL.fallChoose = function (s, choice) {
  const T = s.pendingTerms, p = s.pending, id = p && p.id, broke = T && id === T.id && T.kind !== "yield" && !({ generous: ["oath", "kneel"], hard: ["hold", "oath", "kneel"] }[T.kind] || []).includes(choice);
  _fch(s, choice);
  BL.judgeChoice(s, broke ? "broke" : choice === "execute" ? "cruel" : choice === "oath" || choice === "kneel" ? "mercy" : choice === "cells" ? null : null);
};
const _jd = BL.judge;
BL.judge = function (s, id, how) { const t = _jd(s, id, how); if (t) BL.judgeChoice(s, how === "execute" ? "cruel" : how === "release" ? "mercy" : null); return t; };
const _cab = BL.captainsAfterBattle;
BL.captainsAfterBattle = function (s, b) { if (_cab) _cab(s, b); if (b && b.result === "won" && !b.hollowHost && (b.start && b.start.them || 0) >= 200) BL.judgeChoice(s, "win"); };
const _sch = X.ACT.scheme;
X.ACT.scheme = function (s, o) { _sch(s, o); if (o && o.how === "threat") BL.judgeChoice(s, "cruel"); };

/* ================= sparring ================= */
BL.sparPartners = function (s) {
  return BL.household(s).filter(H => (H.ref.startsWith("wall") || H.ref.startsWith("cap") || H.ref.startsWith("lt") || H.ref === "cou:marshal") && !(BL.hurt && BL.hurt(s, H.p)))
    .map(H => Object.assign(H, { rank: H.p.sword != null ? H.p.sword : 1 }));
};
const SPAR_NEED = r => 60 + r * 40;   // sparring points a partner needs to rise from rank r
BL.sparPreview = function (s, ref) {
  const P = BL.sparPartners(s).find(x => x.ref === ref); if (!P) return null; const my = BL.swordRank(s);
  return { name: P.p.name, rank: P.rank, my, teach: my > P.rank, learn: P.rank > my, pts: my > P.rank ? 10 * (my - P.rank) : 0, need: SPAR_NEED(P.rank), have: P.p.spx || 0 };
};
const _ts = X.ACT.train_sword;
X.ACT.train_sword = function (s, o) {
  const ref = (o && o.spar) || s.sparWith; s.sparWith = null;
  const P = ref && BL.sparPartners(s).find(x => x.ref === ref);
  if (!P) return _ts(s, o);
  const before = s.hero.sword, my = BL.swordRank(s);
  _ts(s, o);
  const base = Math.max(1, s.hero.sword - before);
  let t = `You sparred with ${P.p.name}.`;
  bump(P, 4);
  if (P.rank > my) { const x = Math.round(base * 0.35 * (P.rank - my)); t += ` ${cap(he(P.p))} is the better sword, and you learn faster for it. ${gain(s, { sword: x })}.`; }
  else if (my > P.rank) { P.p.spx = (P.p.spx || 0) + 10 * (my - P.rank); if (P.p.spx >= SPAR_NEED(P.p.sword || 0)) { P.p.spx = 0; P.p.sword = Math.min(my, (P.p.sword || 0) + 1); t += ` ${cap(he(P.p))} has learned enough from you: sword ${C.RANKS[P.p.sword]} now!`; chron(s, `${P.p.name} reached ${C.RANKS[P.p.sword]} with the sword, sparring with you.`); if (BL.wallCapSync) BL.wallCapSync(s); }
    else t += ` ${cap(he(P.p))} learns from you (${P.p.spx}/${SPAR_NEED(P.p.sword || 0)} toward ${C.RANKS[(P.p.sword || 0) + 1]}).`; }
  else t += " You're evenly matched: good for you both.";
  say(s, t + ` Bond +4.`);
};

/* ================= honour at a feast ================= */
const _fe = X.ACT.feast;
X.ACT.feast = function (s, o) { const g = s.gold; _fe(s, o); if (s.gold < g && !(BD(s).honT != null && s.turn - BD(s).honT < 4) && BL.household(s).some(H => !H.p.honT || s.turn - H.p.honT >= 4) && !s.queue.includes("bd_honour")) s.queue.unshift("bd_honour"); };
ev({ id: "bd_honour", valid: s => BL.household(s).some(H => !H.p.honT || s.turn - H.p.honT >= 4), title: "A toast before your court",
  text: "The hall goes quiet when you stand with your cup. Whoever you name tonight, every lord in the room will remember it.",
  choices: s => BL.household(s).filter(H => !H.p.honT || s.turn - H.p.honT >= 4).sort((a, b) => (a.p[a.key] || 0) - (b.p[b.key] || 0)).slice(0, 5)
    .map(H => ({ t: `Honour ${H.p.name}`, hint: `${cap(H.post)} · ${H.key === "op" ? "opinion" : "bond"} ${Math.round(H.p[H.key] || 0)}`, go(s2) { bump(H, 8); H.p.honT = s2.turn; BD(s2).honT = s2.turn; return `You name ${H.p.name} before the whole hall: ${pick(s2, ["for courage", "for loyalty", "for a debt you'll never repay", "for being there when it counted"])}. ${cap(he(H.p))} doesn't say much, but ${he(H.p)} won't forget it. ${H.key === "op" ? "Opinion" : "Bond"} +8. ${gain(s2, { renown: 1 })}.`; } }))
    .concat([{ t: "Toast the whole hall instead", go: () => "You toast everyone, and no one in particular. The wine is good." }]) });

/* ================= First Pillar ================= */
const _mk = BL.makeKeeper;
BL.makeKeeper = function (s, id) {
  const K = s.court, prev = K.wall.find(w => w.keeper), t = _mk(s, id), w = BL.wallById(s, +id);
  if (w && prev !== w) { w.bond = clamp(w.bond + 15, 0, 100); for (const x of K.wall) if (x !== w) x.bond = clamp(x.bond - (x.flaw === "bitter" ? 6 : 3), 0, 100); }
  return t + (w && prev !== w ? ` Bond +15.${K.wall.length > 1 ? ` The other Pillars notice (−3${K.wall.some(x => x !== w && x.flaw === "bitter") ? ", more for the bitter ones" : ""}).` : ""}` : "");
};

/* ================= one request a year ================= */
const REQ = {
  cut: { who: p => BL.temper(p) === "greedy" || (p.traits || []).includes("greedy") || p.flaw === "greedy", ask: (s, p) => `${p.name} asks for a share of what the last campaigns brought in.`, cost: s => Math.round(clamp((s.gold || 0) * 0.05, 50, 300)), give: "Give them their cut" },
  first: { who: p => p.flaw === "bitter" && !p.keeper && p.con != null, ask: (s, p) => `${p.name} has stood among your Pillars long enough to think ${he(p)} should lead them. ${cap(he(p))} asks to be named First Pillar.`, cost: () => 0, give: "Name them First Pillar" },
  shrine: { who: p => p.flaw === "zealot" || (p.traits || []).includes("zealous"), ask: (s, p) => `${p.name} asks for a shrine in your keep, to pray where ${he(p)} serves.`, cost: () => 150, give: "Build the shrine" },
  family: { who: () => true, ask: (s, p) => { const V = [`${p.name} asks for leave to ride home and see ${his(p)} family, and a good horse for the road.`, `${p.name}'s sister is to be married. ${cap(he(p))} asks for leave, and something fit to give the couple.`, `${p.name}'s father is dying. ${cap(he(p))} asks for leave to be there at the end, and for a priest to go with ${him(p)}.`, `${p.name} has debts from before ${he(p)} came to you, and the man who holds them has started writing letters. ${cap(he(p))} asks you to settle them.`, `${p.name} asks for leave to walk the pilgrim road to the old shrine at Ashford, for a vow made long ago.`]; return V[(s.turn + (p.id || 0)) % V.length]; }, cost: () => 40, give: "Grant it" }
};
function reqSeason(s) {
  const F = BD(s); if (s.turn - F.reqT < 8 || !chance(s, 0.25) || s.queue.some(q => /^bd_req/.test(q))) return;
  const H = BL.household(s).filter(x => x.ref.startsWith("wall") || x.ref.startsWith("cou") || x.ref.startsWith("cap")); if (!H.length) return;
  const cands = []; for (const x of H) for (const k of ["first", "cut", "shrine"]) if (REQ[k].who(x.p)) cands.push([x, k]);
  const [x, k] = cands.length ? pick(s, cands) : [pick(s, H), "family"];
  F.reqT = s.turn; s.queue.push(`bd_req:${x.ref.replace(/:/g, "~")}:${k}`);
}
const reqWho = s => { const ref = (s.evArg && s.evArg[0] || "").replace(/~/g, ":"); return BL.household(s).find(H => H.ref === ref); };
ev({ id: "bd_req", valid: s => !!reqWho(s), title: "A request",
  text: s => { const H = reqWho(s), k = s.evArg[1]; return REQ[k].ask(s, H.p); },
  choices: s => { const H = reqWho(s), k = s.evArg[1], R = REQ[k], c = R.cost(s), big = k === "first" ? 15 : 12; return [
    { t: R.give + (c ? ` (${fmt(c)} gold)` : ""), hint: `${H.key === "op" ? "Opinion" : "Bond"} +${big}.${k === "first" ? " The other Pillars notice." : ""}`, req: s2 => s2.gold < c ? "Not enough gold." : null, go(s2) {
      s2.gold -= c; if (k === "first") { BL.makeKeeper(s2, H.p.id); return `${H.p.name} is First Pillar. ${cap(he(H.p))} kneels a little longer than the oath requires.`; }
      bump(H, big);
      return `${H.p.name} thanks you, and means it. ${H.key === "op" ? "Opinion" : "Bond"} +${big}.`; } },
    { t: "Refuse", hint: `${H.key === "op" ? "Opinion" : "Bond"} −8.`, go(s2) { bump(H, -8); return `${H.p.name} takes the refusal without a word. You can see it land.`; } }]; } });

/* ================= Pillars from your own people and your lords' families ================= */
const nid = s => s.court.next++;
function pillarOf(s, p, o) {
  return Object.assign({ id: nid(s), name: p.name, sex: p.sex || "m", age: p.age || ri(s, 22, 36), sword: p.sword || 3, skill: p.skill || 3, con: o.con || pick(s, ["honourable", "honourable", "pragmatic", "pragmatic", "ruthless"]), flaw: o.flaw || (chance(s, 0.3) ? pick(s, ["greedy", "zealot", "bitter"]) : "none"),
    conKnown: 0, flawKnown: 0, bond: p.bond != null ? p.bond : 20, knows: 0, since: s.turn, src: o.src, capId: null, battles: p.battles || 0 }, o.extra || {});
}
// your own people with sword B+ join the candidates (lieutenants, knighted veterans); service of 2 years means you know them
const _wcs = BL.wallCapSync;
BL.wallCapSync = function (s) {
  if (_wcs) _wcs(s); const K = s.court; if (!K || !BL.wallSeats(s)) return;
  const has = id => K.wall.concat(K.wallC).some(w => w.ownId === id || w.capId === id);
  for (const c of s.companies) { if (!BL.ownCo(c)) continue; for (const l of c.lts || []) if ((l.sword || 0) >= 3 && l.id != null && !has(l.id)) K.wallC.push(pillarOf(s, l, { src: `your lieutenant in ${c.name}`, extra: { ownId: l.id, ownKind: "lt", ownCo: c.id } })); }
  for (const v of (s.realm && s.realm.standouts) || []) if ((v.sword || 0) >= 3 && v.id != null && !has(v.id)) K.wallC.push(pillarOf(s, v, { src: "a veteran who stood out in your service", extra: { ownId: v.id, ownKind: "vet" } }));
  // you know the people who've served you: a bond of 30+ means their conscience and flaw are no secret
  for (const w of K.wallC) if ((w.capId || w.ownId) && w.bond >= 30) { w.conKnown = 1; w.flawKnown = 1; }
};
// swearing your own: their post empties (you choose the next captain); a lord's child or a legend has their own price
const _sw = BL.swear;
BL.swear = function (s, cid) {
  const K = s.court, w = K.wallC.find(x => x.id === +cid); if (!w) return _sw(s, cid);
  if (K.wall.length >= BL.wallSeats(s)) return "Every seat among the Pillars is taken.";
  const capId = w.capId; let co = null;
  if (capId) { co = s.companies.find(c => c.captain && c.captain.id === capId); w.capId = null; }
  if (w.ownKind === "lt") { const c = s.companies.find(x => x.id === w.ownCo); if (c) c.lts = (c.lts || []).filter(l => l.id !== w.ownId); }
  if (w.ownKind === "vet" && s.realm) s.realm.standouts = s.realm.standouts.filter(v => v.id !== w.ownId);
  const t = _sw(s, cid);
  if (co) { co.captain = null; co.raise = 1; co.vacant = 1; }
  if (w.legend) { BD(s).leg[w.legend].status = "yours"; chron(s, `${w.name}, ${w.house && C.HOUSES[w.house] ? `the legend of House ${HN(w.house)}` : w.src || "a legend"}, swore to your Pillars.`, true); }
  return t.replace(" A new captain takes the company.", co ? ` The captain's post in ${co.name} is yours to fill.` : "");
};
// ask a sworn lord for their best sword
BL.lordSwordAsk = function (s, id) {
  const K = s.court, r = s.realm && s.realm.hold[id], L = r && r.lord; if (!L || r.liege !== "you") return "No one there.";
  if (L.childPillar) return `${L.name} already has a child among your Pillars.`;
  if (L.op < 40) return `${L.name} doesn't trust you with ${his(L)} children.`;
  if (K.wallC.some(w => w.fromLord === id)) return "They're already among the candidates.";
  const sex = chance(s, 0.3) ? "f" : "m", p = { name: `${sex === "f" ? "Dame" : "Ser"} ${pick(s, C.NAMES[sex])} ${L.house || first(L.name)}`, sex, sword: chance(s, 0.25) ? 4 : 3, skill: ri(s, 2, 6), bond: 15, age: ri(s, 18, 28) };
  K.wallC.unshift(pillarOf(s, p, { src: `${sex === "f" ? "a daughter" : "a son"} of ${L.name} of ${C.HOLDINGS[id].name}`, extra: { fromLord: id } }));
  return `${L.name} sends ${p.name} to your court, proud to be asked. Swear ${him(p)} in from the Pillars' candidates.`;
};
function lordChildSeason(s) {
  const K = s.court; if (!K || !s.realm) return;
  for (const w of K.wall) { if (!w.fromLord) continue; const r = s.realm.hold[w.fromLord], L = r && r.lord;
    if (!L || r.liege !== "you") continue; L.childPillar = w.id; if (L.op < 30) L.op = 30;   // they rarely rebel while their child guards you
    if (L.op < 40) w.bond = clamp(w.bond - 2, 0, 100); }   // split loyalty
}
const _sw2 = BL.swear;
BL.swear = function (s, cid) { const w = s.court.wallC.find(x => x.id === +cid), t = _sw2(s, cid); if (w && w.fromLord && s.court.wall.includes(w)) { const L = s.realm.hold[w.fromLord] && s.realm.hold[w.fromLord].lord; if (L) { L.op = clamp(L.op + 10, 0, 100); L.childPillar = w.id; } return t + ` ${L ? L.name : "The family"} is honoured (+10).`; } return t; };

/* ================= legendary knights ================= */
C.LEGENDS = [
  { id: "starcrest", house: "aurel", from: "minor", hold: "starcrest", banner: "Halloran", name: "Ser Corran Halloran", sex: "m", title: "the Sword of Starcrest", sword: 5, skill: 6, con: "honourable", flaw: "none", hp: 95, atk: 17, def: 5, desc: "The finest blade of the finest sword-house in Thalmere. Courteous, unbeaten, and bored. He has said he'd follow anyone who could beat him fairly." },
  { id: "ox", house: "garrow", name: "Ser Gorm Hallas", sex: "m", title: "the Ox of the Wintermarch", sword: 4, skill: 4, con: "ruthless", flaw: "bitter", hp: 110, atk: 16, def: 3, desc: "A giant who fights with a two-handed axe and no mercy. House Garrow keeps him on a short chain. He serves whoever lets him off it." },
  { id: "widow", house: "skarde", name: "Dame Hrafna Skarde", sex: "f", title: "the Salt Widow", sword: 4, skill: 7, con: "pragmatic", flaw: "none", hp: 80, atk: 15, def: 4, desc: "Raider captain of the Saltreach, widowed three times by her own hand, they say. She respects strength and gold, in that order." },
  { id: "needle", house: "orrin", from: "minor", hold: "gravenrock", banner: "Vorn", name: "Ser Tobias Vorn", sex: "m", title: "the Warden of the Needle", sword: 4, skill: 8, con: "honourable", flaw: "zealot", hp: 85, atk: 14, def: 6, desc: "Held the Needle pass for eleven days with forty men. A second son of a small mountain house. Pious, stubborn, and loyal to his lord unless it shames him." },
  { id: "lance", house: "talbrook", from: "hedge", name: "Dame Isra Wells", sex: "f", title: "the River Lance", sword: 4, skill: 6, con: "pragmatic", flaw: "none", hp: 80, atk: 15, def: 4, desc: "Unhorsed every champion of the river lords in a single tourney. Born in a ferryman's hut, she owns her horse and her lance and nothing else, and rides for whoever pays." },
  { id: "gilded", house: "aurel", name: "Ser Lucan Aurel", sex: "m", title: "the Gilded", sword: 4, skill: 5, con: "pragmatic", flaw: "greedy", hp: 82, atk: 15, def: 5, desc: "A Sunvale cousin with golden armour and expensive habits. He has never refused a better offer." },
  { id: "pale", house: "vael", name: "Ser Mordaunt Vael", sex: "m", title: "the Pale Knight", sword: 4, skill: 5, con: "ruthless", flaw: "none", hp: 88, atk: 16, def: 4, desc: "Old blood of Duskmere. They say he can tell when something is wrong with a man. Something is wrong with him too." },
  // v3.2.8 (Renzio: "some from houses, and some from others too, like Selmy"): a knight of a small house, a lady of another, a hedge giant
  { id: "oldshield", house: "talbrook", from: "minor", hold: "sallowford", banner: "Pell", name: "Ser Edric Pell", sex: "m", title: "the Old Shield", sword: 5, skill: 7, con: "honourable", flaw: "none", hp: 90, atk: 16, def: 6, desc: "Third son of a small house on the river. Forty years of tourneys and three wars, and no one has seen him lose his temper or his seat. He has outlived two lords he swore to, and buried both with honour." },
  { id: "hawk", house: "orrin", from: "minor", hold: "hawkcliff", banner: "Crane", name: "Dame Wren Crane", sex: "f", title: "the Hawk of Hawkcliff", sword: 4, skill: 6, con: "pragmatic", flaw: "none", hp: 80, atk: 15, def: 5, desc: "A lord's younger daughter who wanted the yard, not a match. Quick, patient, and never where you swing. She'd leave the mountains for a lord worth following." },
  { id: "tall", house: null, from: "hedge", name: "Ser Tam Barrow", sex: "m", title: "the Tall", sword: 4, skill: 4, con: "honourable", flaw: "none", hp: 115, atk: 16, def: 3, desc: "Born in the alleys behind the Kingsreach fishmarket and knighted by an old hedge knight he buried by the road. A head taller than anyone in the hall, and every inch of it honest. He owes no lord, and goes where he's treated well and the cause is just." },
];
const LEG = id => C.LEGENDS.find(l => l.id === id);
for (const l of C.LEGENDS) C.FOES["leg_" + l.id] = { name: `${l.name}, ${l.title}`, hp: l.hp, atk: l.atk, def: l.def, deceit: 0.15 };
// v3.2.8: where a legend comes from. A great house (ask the house), a small house (ask its lord, whoever he serves), or no lord
// at all (ask the knight: your name and your conduct, not a house's goodwill).
const legFrom = l => l.from || "house";
BL.legendOrigin = function (s, l) {
  if (legFrom(l) === "hedge") return { kind: "hedge", line: "A hedge knight: no lord", ask: `Ask ${l.sex === "f" ? "her" : "him"}` };
  if (legFrom(l) === "minor") { const r = s.realm && s.realm.hold[l.hold], L = r && r.lord, hn = C.HOLDINGS[l.hold] ? C.HOLDINGS[l.hold].name : l.hold;
    return { kind: "minor", r, L, line: `House ${l.banner} of ${hn}${r ? r.liege === "you" ? ", sworn to you" : C.HOUSES[r.liege] ? `, sworn to House ${C.HOUSES[r.liege].name}` : "" : ""}`, ask: L ? `Ask ${L.name}` : `Call ${l.sex === "f" ? "her" : "him"} to ${hn}`, who: L ? L.name : hn }; }
  return { kind: "house", line: `House ${C.HOUSES[l.house].name}`, ask: `Ask House ${C.HOUSES[l.house].name}` };
};
BL.legendKnights = s => C.LEGENDS.map(l => Object.assign({}, l, { st: BD(s).leg[l.id] || {} })).filter(l => (legFrom(l) === "hedge" || (legFrom(l) === "minor" ? !!(s.realm && s.realm.hold[l.hold]) : C.HOUSES[l.house])) && l.st.status !== "dead");
BL.legendAskOdds = function (s, id, mind) {
  const l = LEG(id), mk = p => clamp(p + (mind ? 0.2 * (BL.mPow ? BL.mPow(s, "mind", 2) : 1) : 0), 0.02, 0.85);
  if (legFrom(l) === "hedge") return mk(0.3 + Math.min(0.2, s.renown / 3000) - Math.min(0.35, (s.infamy || 0) / 200) * (l.con === "honourable" ? 1 : 0.3) + (BL.isKnight && BL.isKnight(s) ? 0.1 : 0) + (l.con === "pragmatic" ? 0.1 : 0));
  if (legFrom(l) === "minor") { const r = s.realm && s.realm.hold[l.hold]; if (!r) return 0; const L = r.lord, W = C.HOUSES[r.liege] && s.realm.houses[r.liege];
    if (!L) return mk(r.liege === "you" ? 0.65 : 0.25);
    return mk((L.op - 20) / 100 + (r.liege === "you" ? 0.25 : 0) + (W && W.war ? -0.4 : 0) - (l.con === "honourable" ? 0.1 : 0) + (BL.isKnight && BL.isKnight(s) ? 0.05 : 0) + Math.min(0.1, s.renown / 5000)); }
  const H = s.realm && s.realm.houses[l.house]; if (!H) return 0;
  let p = (H.op - 20) / 120 + (BL.spouseHouse && BL.spouseHouse(s) === l.house ? 0.3 : 0) + (H.war ? -0.5 : 0) + (l.flaw === "greedy" ? 0.15 : 0) - (l.con === "honourable" ? 0.15 : 0) + (BL.isKnight && BL.isKnight(s) ? 0.05 : 0) + Math.min(0.1, s.renown / 5000);
  if (mind) p += 0.2 * (BL.mPow ? BL.mPow(s, "mind", 2) : 1);
  return clamp(p, 0.02, 0.85);
};
BL.legendCost = (s, id) => { const l = LEG(id), f = legFrom(l); return f === "hedge" ? (l.con === "pragmatic" ? 450 : 200) : (l.sword >= 5 ? 900 : 500) * (f === "minor" ? 0.7 : 1) + (l.flaw === "greedy" ? 300 : 0); };
function joinLegend(s, l) {
  const K = s.court, w = pillarOf(s, { name: l.name, sex: l.sex, sword: l.sword, skill: l.skill, bond: 15, age: ri(s, 26, 40) }, { con: l.con, flaw: l.flaw, src: legFrom(l) === "house" ? `${l.title} of House ${HN(l.house)}` : legFrom(l) === "minor" ? `${l.title}, of House ${l.banner}` : `${l.title}, a hedge knight`, extra: { legend: l.id, house: legFrom(l) === "house" ? l.house : null, conKnown: 1, flawKnown: 1 } });
  K.wallC.unshift(w); BD(s).leg[l.id] = Object.assign(BD(s).leg[l.id] || {}, { status: "waiting" });
  return BL.swear(s, w.id);
}
BL.legendAsk = function (s, id, mind) {
  const l = LEG(id), F = BD(s), st = F.leg[id] = F.leg[id] || {}, K = s.court;
  if (!K || K.wall.length >= BL.wallSeats(s)) return "Every seat among the Pillars is taken.";
  if (st.status === "yours") return "Already yours."; if (st.askT != null && s.turn - st.askT < 4) return "You asked within the year.";
  const cost = BL.legendCost(s, id); if (s.gold < cost) return `Needs ${fmt(cost)} gold.`;
  if (mind) { const mc = BL.mindCost(s, 2); if (BL.mindRank(s) < 2 || s.hero.mana < mc) return "Not enough for the Mind."; s.hero.mana -= mc; }
  st.askT = s.turn; const p = BL.legendAskOdds(s, id, mind), H = s.realm.houses[l.house], O = BL.legendOrigin(s, l);
  if (O.kind === "hedge") { if (!chance(s, p)) return `${l.name} hears you out, and shakes ${l.sex === "f" ? "her" : "his"} head. "Not yet." (${Math.round(p * 100)}% it was.) ${s.infamy > 40 && l.con === "honourable" ? "Your name for cruelty reached them first." : "A bigger name, or a cleaner one, might do it."}`;
    s.gold -= cost; return `${l.name}, ${l.title}, takes your hand${l.con === "pragmatic" ? ` and your ${fmt(cost)} gold` : `, and ${fmt(cost)} gold for horse and harness`}. ` + joinLegend(s, l); }
  if (O.kind === "minor") { const L = O.L; if (!chance(s, p)) { if (L) L.op = clamp(L.op - 4, 0, 100); return `${O.who} won't part with ${l.name}. (${Math.round(p * 100)}% it was.)`; }
    s.gold -= cost; if (L) L.op = clamp(L.op + (O.r.liege === "you" ? 4 : -2), 0, 100); return `${O.who} lets ${l.name}, ${l.title}, go to you, for ${fmt(cost)} gold. ${O.r.liege === "you" ? "An honour for a sworn house." : ""} ` + joinLegend(s, l); }
  if (!chance(s, p)) { H.op = clamp(H.op - 5, -100, 100); return `House ${HN(l.house)} won't part with ${l.name}. (${Math.round(p * 100)}% it was.) They're a little insulted you asked.`; }
  s.gold -= cost; H.op = clamp(H.op - (BL.spouseHouse && BL.spouseHouse(s) === l.house ? 0 : 8), -100, 100);
  return `House ${HN(l.house)} lets ${l.name}, ${l.title}, go to you, for ${fmt(cost)} gold and a debt they'll remember. ` + joinLegend(s, l);
};
BL.legendWins = (s, id) => { const x = ((BD(s).leg || {})[id] || {}); return x.wins || (x.won ? 1 : 0); };   // a win before v2.8.7 counts
BL.legendDuel = function (s, id) {
  const l = LEG(id), F = BD(s), st = F.leg[id] = F.leg[id] || {};
  if (st.status === "yours") return "Already yours."; if (st.duelT != null && s.turn - st.duelT < 4) return `${l.name} won't face you again within the year.`;
  if (s.hero.hp < BL.maxHp(s) * 0.6) return "You're too hurt to fight a legend.";
  st.duelT = s.turn;
  X.H.fight(s, "leg_" + id, 1, `${l.name}, ${l.title}, meets you on the field before a crowd. To the yield, not the death.`, "legend", { leg: id, risk: 0.05 });
  return "";
};
// the duel's ending: read the data the fight carried
const _ef = X.DONE.eventFight;
X.DONE.eventFight = function (s, r, d, f) {
  if (!d || !d.leg) return _ef(s, r, d, f);
  const l = LEG(d.leg);
  const prior = r === "won" && !((BD(s).leg[l.id] || {}).wins) && ((BD(s).leg[l.id] || {}).won) ? 1 : 0;   // v2.8.7: a win from before counts
  if (r === "won") { s.renown += 8; BD(s).leg[l.id] = Object.assign(BD(s).leg[l.id] || {}, { won: 1 }); chron(s, `Beat ${l.name}, ${l.title}, in single combat.`, true); if (BL.knightDeed) BL.knightDeed(s, 3, "a legend");
    const swears = l.con !== "ruthless" || (BD(s).leg[l.id].wins || 0) >= 1 || prior || chance(s, 0.5), K = s.court;   // v2.8.7 (Renzio): beat a ruthless one twice and he always swears
    if (swears && K && K.wall.length < BL.wallSeats(s)) { say(s, `${l.name} yields, and laughs, and kneels. "I said I'd follow whoever beat me." ${joinLegend(s, l)} +8 renown.`); return; }
    BD(s).leg[l.id].wins = Math.max(BD(s).leg[l.id].wins || 0, prior) + 1;
    say(s, `${l.name} yields. ${swears ? "There's no open seat among your Pillars, or he'd have sworn to you." : `${cap(he(l))} respects you now, and goes home.`} +8 renown.`); return; }
  say(s, `${l.name} beats you, and helps you up. ${gain(s, { renown: -1 })}. You can try again next year.`);
};

/* ================= each season ================= */
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); if (s.dead) return; reqSeason(s); lordChildSeason(s); if (BL.wallCapSync) BL.wallCapSync(s); legendSeason(s); };
function legendSeason(s) {   // a legend who joined from another house talks to them until the bond grows
  const K = s.court; if (!K) return;
  for (const w of K.wall) if (w.legend && w.bond < 40 && C.HOUSES[w.house] && chance(s, 0.04) && !(s.crown && s.crown.revealed)) { s.suspicion = clamp(s.suspicion + 3, 0, 100); say(s, `Word of your affairs reaches House ${HN(w.house)}. ${w.name} still writes home. Suspicion +3.`); }
}

BL._evmap = null;
/* ================= v3.0.5 (Renzio: "it shouldn't be easy as pie to swear anyone into my Pillars when I'm not even King") =================
   Seats: a Lord keeps 1 Pillar, a High Lord 3, a King 7 (Pillars sworn before keep their seats). Swearing is a ceremony: arms
   and armour (100 gold) and one oath a season. And they must be willing: your own captains, lieutenants and veterans once
   their bond is 40+, a lord's son or daughter once that lord's opinion of you is 50+, knights you raised or kin at once,
   a legend as before (their vow, or beaten), and a stranger (a tourney champion, a younger son) only to a name with 150 renown. */
C.SWEAR_COST = 100;
const liveBond = (s, w) => { if (w.capId) { const co = s.companies.find(c => c.captain && c.captain.id === w.capId); if (co) return co.captain.bond || 0; }
  if (w.ownKind === "lt") { const c = s.companies.find(x => x.id === w.ownCo), l = c && (c.lts || []).find(x => x.id === w.ownId); if (l) return l.bond || 0; }
  if (w.ownKind === "vet") { const v = ((s.realm && s.realm.standouts) || []).find(x => x.id === w.ownId); if (v) return v.bond || 0; }
  return w.bond || 0; };
BL.wallWilling = function (s, w) {
  const K = s.court; if (!w) return "They're gone.";
  if (K.wall.length >= BL.wallSeats(s)) return `Every seat is taken (${BL.wallSeats(s)}). ${s.title < 5 ? "A High Lord keeps three Pillars, a King seven." : s.title < 6 ? "A King keeps seven." : ""}`.trim();
  if (K.sworeAt === s.turn) return "One oath a season: the vigil takes the night, the oath the morning.";
  if (s.gold < C.SWEAR_COST) return `The arms and armour for the oath cost ${C.SWEAR_COST} gold.`;
  if (w.legend || w.kin || w.squire || w.back || w.champ) return "";
  if (w.capId || w.ownId) { const b = Math.round(liveBond(s, w)); return b >= 40 ? "" : `Not ready to give you their life (bond ${b} of 40).`; }
  if (w.fromLord) { const r = s.realm && s.realm.hold[w.fromLord], L = r && r.lord; if (!L || r.liege !== "you") return "Their father is no longer sworn to you."; const o = Math.round(L.op); return o >= 50 ? "" : `${L.name} won't give a child to your service yet (opinion ${o} of 50).`; }
  if (/squire|your heir|your (son|daughter)|your kin/i.test(w.src || "")) return "";
  return s.renown >= 150 ? "" : `They'll swear only to a name with more renown (${Math.floor(s.renown)} of 150).`;
};
const _sw5 = BL.swear;
BL.swear = function (s, cid) {
  const K = s.court, w = K.wallC.find(x => x.id === +cid), why = BL.wallWilling(s, w); if (why) return why;
  const t = _sw5(s, cid); if (K.wall.includes(w)) { s.gold -= C.SWEAR_COST; K.sworeAt = s.turn; return `${t} (${C.SWEAR_COST} gold for arms and armour.)`; } return t;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
