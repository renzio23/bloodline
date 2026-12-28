/* Bloodline v0.5 part 2: court depth. Lords' agendas and factions, council feuds, the Pillars' red lines,
   the favours and secrets ledger, rivals who come back, feasts, tourneys and hunts, trade, guilds and the
   bank, rival witches and the cult, the last missions and tactics. Extends the engine like the other modules. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
root.BLDP = 1;
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id).name.replace(/^the /, "The ");
const HN = h => C.HOUSES[h].name;
const he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him", his = p => p.sex === "f" ? "her" : "his";

/* ================= data ================= */
C.AGENDAS = {
  war: { name: "War on a rival house", desc: h => `wants you to make war on House ${HN(h)}. An old grudge over grazing and a dead cousin.` },
  peace: { name: "Peace", desc: h => `wants peace with House ${HN(h)}. ${"His"} fields are burning.` },
  lowtax: { name: "Lower taxes", desc: () => "wants your taxes back down to what people expect." },
  harsh: { name: "Hard justice", desc: () => "wants harsh justice: gallows on the roads, and outlaws hanged." },
  match: { name: "A match for the heir", desc: () => "wants you to arrange a good marriage for his heir, into a great house." },
  honour: { name: "Recognition", desc: () => "wants to be seen: a gift, a place at your table, your thanks in front of the others." }
};
C.FACTIONS = {
  liberty: { name: "the Liberty faction", demand: "Lower taxes and lighter levies." },
  war: { name: "the War party", demand: h => `War on House ${HN(h)}.` },
  peace: { name: "the Peace party", demand: h => `Peace with House ${HN(h)}, whatever it costs.` },
  claimant: { name: "the Claimant's faction", demand: k => `Name ${k.name} your heir.` }
};
C.RIVAL_FROM = { wall: "left the Pillars", council: "was thrown off your council", sibling: "was sent into exile", prisoner: "walked out of your cells", lord: "lost his lands to you" };

/* ================= state ================= */
function initDepth(s) {
  if (!s.dep) s.dep = { factions: [], ledger: [], rivals: [], snap: null, lastInf: s.infamy || 0, routes: {}, guilds: {}, loans: [], credit: 50, defaults: 0, witches: [], cult: null, last: {}, next: 1, log: [], st: { agendas: 0, kept: 0, broken: 0, factions: 0, revolts: 0, granted: 0, feuds: 0, redlines: 0, rivals: 0, back: 0, favours: 0, called: 0, feasts: 0, tourneys: 0, hunts: 0, plots: 0 } };
}
BL.initDepth = initDepth;
const _ic = BL.initCrown;
BL.initCrown = function (s) { if (_ic) _ic(s); initDepth(s); };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); initDepth(s); };
const nid = s => s.dep.next++;
const plog = (s, t) => { s.dep.log.unshift({ t, d: BL.date(s) }); if (s.dep.log.length > 14) s.dep.log.pop(); };
const LORD = (s, id) => s.realm && s.realm.hold[id] && s.realm.hold[id].liege === "you" && s.realm.hold[id].lord;
// v6.0.0: a house may be spoken to while it has a voice (standing.js); only one with land of its own can be marched on or march
const houseOk = (s, h) => BL.houseVoice(s, h), houseFree = (s, h) => BL.houseStand(s, h) === "free";

/* ================= lords' agendas ================= */
function agendaFor(s, id) {
  const L = LORD(s, id), R = s.realm, T = L.traits, out = [];
  const near = Object.keys(C.HOUSES).filter(h => houseFree(s, h) && !BL.crownHouse(s, h) && h !== R.liege);
  const war = BL.atWar(s);
  if ((T.includes("glory") || T.includes("ambitious") || T.includes("cruel")) && near.length) { const h = near.filter(x => !R.houses[x].war && !(R.houses[x].truce > s.turn)); if (h.length) out.push(["war", pick(s, h)]); }
  if ((T.includes("coward") || T.includes("honest")) && war.length) out.push(["peace", pick(s, war)]);
  if (["high", "crushing"].includes(R.laws.tax)) out.push(["lowtax", null], ["lowtax", null]);
  if ((T.includes("cruel") || T.includes("proud")) && R.laws.justice !== "harsh") out.push(["harsh", null]);
  if (s.intr && !(s.intr.matched[id] > s.turn - 8) && s.title >= 4) out.push(["match", null]);
  out.push(["honour", null]);
  return pick(s, out);
}
function agendaMet(s, id) {
  const L = LORD(s, id), A = L && L.agenda; if (!A) return false; const R = s.realm;
  if (A.kind === "war") return !!(R.houses[A.h] && R.houses[A.h].war);
  if (A.kind === "peace") return !(R.houses[A.h] && R.houses[A.h].war);
  if (A.kind === "lowtax") return !["high", "crushing"].includes(R.laws.tax);
  if (A.kind === "harsh") return R.laws.justice === "harsh";
  if (A.kind === "match") return !!(s.intr && s.intr.matched[id] >= A.at);
  if (A.kind === "honour") return (L.gift || -99) >= A.at || (s.dep.last.feastGuests || []).includes(id) && s.dep.last.feast >= A.at;
  return false;
}
BL.agendaMet = agendaMet;
BL.agendaText = (s, id) => { const L = LORD(s, id), A = L && L.agenda; if (!A) return ""; const d = C.AGENDAS[A.kind].desc(A.h); return `${L.name} ${L.sex === "f" ? d.replace(/\bHis\b/g, "Her").replace(/\bhis\b/g, "her") : d}`; };
function agendasSeason(s) {
  const D = s.dep;
  for (const id of BL.sworn(s)) {
    const L = LORD(s, id); if (!L) continue;
    if (L.agenda) {
      if (agendaMet(s, id)) { L.op = clamp(L.op + 12, 0, 100); L.grudge = Math.max(0, (L.grudge || 0) - 1); D.st.kept++; plog(s, `${L.name} got what ${he(L)} wanted.`); L.agenda = null; L.agendaCd = s.turn + 8; continue; }
      if (s.turn >= L.agenda.until) { L.op = clamp(L.op - 10, 0, 100); L.grudge = (L.grudge || 0) + 1; D.st.broken++; plog(s, `${L.name} gave up asking. ${cap(he(L))} won't forget.`); L.agenda = null; L.agendaCd = s.turn + 6; }
      continue;
    }
    if ((L.agendaCd || 0) > s.turn || calm(s, L) || !chance(s, 0.025)) continue;
    const [kind, h] = agendaFor(s, id); L.agenda = { kind, h, at: s.turn, until: s.turn + 12 }; D.st.agendas++;
    plog(s, `${L.name} has asked for something: ${C.AGENDAS[kind].name.toLowerCase()}.`);
  }
}

/* ================= factions ================= */
const calm = (s, L) => BL.quiet(s, L);   // v5.2.1: "won't plot against you" means it
const disc = (s, L) => !calm(s, L) && (L.op < 42 || (L.grudge || 0) >= 2);
function factionPower(s, F) {
  const mine = BL.men(s) + BL.sworn(s).filter(id => !F.members.includes(id)).reduce((a, id) => a + (LORD(s, id).op >= 50 ? s.realm.hold[id].levy : 0), 0);
  const theirs = F.members.reduce((a, id) => a + (s.realm.hold[id] ? s.realm.hold[id].levy : 0), 0);
  return theirs / Math.max(200, mine);
}
BL.factionPower = factionPower;
BL.factionDemand = (s, F) => { const D = C.FACTIONS[F.kind].demand; return typeof D === "function" ? D(F.kind === "claimant" ? BL.kidById(s, F.kid) || { name: "your child" } : F.h) : D; };
function factionsSeason(s) {
  const D = s.dep, R = s.realm;
  for (const F of D.factions.slice()) if (gotIt(s, F)) { const who = LORD(s, F.leader), n = C.FACTIONS[F.kind].name; grantFaction(s, F, 1); say(s, `${cap(n)} has stopped meeting. ${who ? who.name : "Its leader"} got what ${who ? he(who) : "they"} wanted, and has gone home to be difficult about something else. Its lords think better of you.`); plog(s, `${cap(n)} got what it wanted.`); }   // v6.0.0: they notice when you do it before they ask
  const were = D.factions.slice();
  D.factions = D.factions.filter(F => { F.members = F.members.filter(id => LORD(s, id) && (disc(s, LORD(s, id)) || F.leader === id && !calm(s, LORD(s, id)))); return F.members.length >= 2 && F.members.includes(F.leader); });
  for (const F of were) if (!D.factions.includes(F) && C.FACTIONS[F.kind]) { say(s, `${cap(C.FACTIONS[F.kind].name)} has come to nothing. There weren't enough of them left who were angry.`); plog(s, `${cap(C.FACTIONS[F.kind].name)} came to nothing.`); }
  const unhappy = BL.sworn(s).filter(id => disc(s, LORD(s, id)) && !D.factions.some(F => F.members.includes(id)));
  if (unhappy.length >= 2 && D.factions.length < 2 && chance(s, 0.12)) {
    const kinds = [];
    if (["high", "crushing"].includes(R.laws.tax) || R.laws.levy === "heavy") kinds.push("liberty");
    const wars = unhappy.map(id => LORD(s, id).agenda).filter(a => a && (a.kind === "war" || a.kind === "peace"));
    if (wars.length) kinds.push(wars[0].kind);
    const ad = BL.adults ? BL.adults(s) : [], heir = BL.heir ? BL.heir(s) : null, rival = ad.find(k => k !== heir && BL.ability(k) > (heir ? BL.ability(heir) : 0) + 2);
    if (rival) kinds.push("claimant");
    if (!kinds.length) kinds.push("liberty");
    const kind = pick(s, kinds.filter(k => !D.factions.some(F => F.kind === k)).concat([]) || kinds);
    if (kind && !D.factions.some(F => F.kind === kind)) {
      const leader = unhappy.slice().sort((a, b) => (LORD(s, b).traits.includes("ambitious") ? 30 : 0) + R.hold[b].levy / 100 - (LORD(s, a).traits.includes("ambitious") ? 30 : 0) - R.hold[a].levy / 100)[0];
      const F = { id: nid(s), kind, leader, members: unhappy.slice(0, 4), since: s.turn, law: `${R.laws.tax}|${R.laws.levy}`, h: kind === "war" || kind === "peace" ? wars[0].h : null, kid: kind === "claimant" ? rival.id : null, warned: 0 };
      D.factions.push(F); D.st.factions++; plog(s, `${cap(C.FACTIONS[kind].name)} has formed around ${LORD(s, leader).name}.`);
    }
  }
  for (const F of D.factions) {
    for (const id of BL.sworn(s)) if (!F.members.includes(id) && disc(s, LORD(s, id)) && chance(s, 0.2) && !D.factions.some(G => G !== F && G.members.includes(id))) F.members.push(id);
    for (const id of F.members) if (id !== F.leader) LORD(s, id).op = clamp(LORD(s, id).op - 0.5, 0, 100);
    if (factionPower(s, F) >= 0.5 && s.turn - F.since >= 4 && !(F.cool > s.turn) && !s.queue.some(q => /^faction_ultimatum/.test(q))) { F.cool = s.turn + 8; s.queue.push("faction_ultimatum:" + F.id); }
  }
}
BL.factionById = (s, id) => s.dep && s.dep.factions.find(F => F.id === +id);
BL.factionsKnown = s => !!(s.court && s.court.seats.spymaster) || (s.hero.mind >= 0 && BL.mindRank && BL.mindRank(s) >= 0);
// done already, by your own hand, since they began to meet
function gotIt(s, F) {
  const R = s.realm, W = F.h && R.houses[F.h];
  if (F.kind === "liberty") return R.laws.tax === "low" && R.laws.levy !== "heavy" && F.law !== `${R.laws.tax}|${R.laws.levy}`;
  if (F.kind === "war") return !!(W && W.war); if (F.kind === "peace") return !!W && !W.war;
  return F.kind === "claimant" && !!(BL.heir && BL.heir(s) && BL.heir(s).id === F.kid);
}
function grantFaction(s, F, done) {
  const R = s.realm, D = s.dep;
  if (!done) {
  if (F.kind === "liberty") { R.laws.tax = ["high", "crushing"].includes(R.laws.tax) ? "normal" : "low"; if (R.laws.levy === "heavy") R.laws.levy = "normal"; }
  if (F.kind === "war" && houseFree(s, F.h) && !R.houses[F.h].war) BL.declareWar(s, F.h, 1, { k: "lords" });
  if (F.kind === "peace" && R.houses[F.h] && R.houses[F.h].war) { BL.endWar(R.houses[F.h]); R.houses[F.h].truce = s.turn + 8; }
  if (F.kind === "claimant" && BL.kidById(s, F.kid)) BL.nameHeir(s, F.kid);
  }
  for (const id of F.members) { const L = LORD(s, id); if (L) { L.op = clamp(L.op + 15, 0, 100); L.grudge = 0; } }
  D.factions = D.factions.filter(x => x !== F); D.st.granted++;
}
function breakFaction(s, F, revolt) {
  const D = s.dep; D.factions = D.factions.filter(x => x !== F);
  const rose = [], H = revolt && BL.riseHope ? BL.riseHope(s, F.leader, { with: F.members }) : { ok: true }; if (revolt && !H.ok && !chance(s, C.HOPE.fool)) { revolt = 0; if (BL.smartMove) BL.smartMove(s, F.leader); }   // v7.12.1: together or not at all
  for (const id of F.members) { const L = LORD(s, id); if (!L) continue; if (revolt && (id === F.leader || chance(s, 0.55)) && !s.realm.hold[id].trouble) { BL.startTrouble(s, id, "rebel"); rose.push(L.name); } else L.op = clamp(L.op - 8, 0, 100); }
  if (rose.length) { D.st.revolts++; chron(s, `${cap(C.FACTIONS[F.kind].name)} rose against you: ${rose.join(", ")}.`, true); }
  return rose;
}

/* ================= council feuds and the Wall's red lines ================= */
function courtSeason2(s) {
  const D = s.dep, K = s.court; if (!K) return;
  const seated = Object.keys(K.seats).filter(k => K.seats[k] && !K.seats[k].companion);
  // v5.4.0: a quarrel grows out of arguments they've really had in front of you (council.js); out of nothing, it's rare
  const feud = BL.feudPair && BL.feudPair(s);
  if (feud && chance(s, 0.12) && !s.queue.some(q => /^council_feud/.test(q))) { s.feudAt = s.turn; s.queue.push(`council_feud:${feud[0]}:${feud[1]}`); }
  else if (!feud && seated.length >= 2 && chance(s, 0.005) && !s.queue.some(q => /^council_feud/.test(q))) { const a = pick(s, seated), b = pick(s, seated.filter(x => x !== a)); s.queue.push(`council_feud:${a}:${b}`); }
  // what you did this season, as the Wall sees it
  const dInf = s.infamy - D.lastInf; D.lastInf = s.infamy;
  if (dInf >= 4) for (const w of K.wall) {
    const loss = w.con === "honourable" ? dInf * 1.6 : w.con === "pragmatic" ? dInf * 0.6 : 0;
    w.bond = clamp(w.bond - loss, 0, 100);
  }
  /* v8.2.1 (Renzio: they kneel "for life", so mean it): nobody walks out over what you did, or over never being asked. An honourable one comes to you alone,
     says what it was, and stays. Somebody with nothing left for you may ask to be let go, and goes only if you say yes */
  const R = s.dyn && s.dyn.rulers, here = w => !BL.absent(w) && !(BL.postOf && BL.postOf(s, w) === "away");
  if (s.turn - (D.redAt ?? -99) < 8 || R && R.length > 1 && s.turn - (R[R.length - 1].from ?? -99) < 4 || s.queue.some(q => /^wall_redline/.test(q))) return;
  const send = (w, k) => { D.redAt = s.turn; D.foul = k ? "" : foulDeed(s); w.redT = s.turn; s.queue.push(`wall_redline:${w.id}${k ? ":" + k : ""}`); };
  const cold = K.wall.filter(w => here(w) && w.bond < COLD && s.turn - (w.redT ?? -99) >= 16), hon = K.wall.filter(w => here(w) && w.con === "honourable");
  if (dInf >= FOUL && hon.length) return send(hon.sort((a, b) => (a.redT ?? -99) - (b.redT ?? -99) || b.bond - a.bond)[0]);
  if (dInf >= 4 && s.infamy >= 20) { const w = cold.find(w => w.con === "honourable"); if (w) return send(w); }
  const w = cold.find(w => w.flaw === "bitter" && s.turn - w.since > 8); if (w && chance(s, 0.2)) send(w, "n");
}
const COLD = 15, FOUL = 6;   // no bond left to speak of; a season's worth of something terrible
/* what you did, in their mouth: only a thing that's in your own Chronicle this season, or that the whole army stood and watched. "" when it isn't */
const FOULS = [[/^Executed (.+?)(?: at .+)?\.$/, "had $1 put to death"], [/^Made an example of (.+?)\. The singers/, "made an example of $1, and of everybody who had the same blood"], [/^Broke the terms given at (.+)\.$/, "gave your word at $1, and then you broke it"],
  [/^Had (.+?), heir of (House .+), killed\.$/, "had $1 of $2 killed"], [/^Broke your oath to (House .+)\.$/, "swore an oath to $1, and broke it"], [/^Broke (House .+?): every keep taken/, "took every roof $1 had, and put them on the road"], [/^Hanged (.+?)(?:, .*| for .*)?\.$/, "hanged $1"], [/^Took the crown from (.+), whom you had sworn to guard/, "swore to guard $1, and took the crown"]];
function foulDeed(s) {
  for (const c of (s.chronicle || []).slice(-60).reverse()) if (c && c.n === s.turn && c.t) for (const [re, t] of FOULS) { const m = re.exec(c.t); if (m) return t.replace(/\$(\d)/g, (_, i) => m[i]); }
  for (const l of s.report || []) { const m = typeof l === "string" && /Put ([\d,]+) prisoners to the sword/.exec(l); if (m) return `had ${m[1]} prisoners put to the sword`; } return "";
}
BL.foulDeed = foulDeed;

/* ================= the ledger ================= */
function ledger(s, o) { initDepth(s); const e = Object.assign({ id: nid(s), at: s.turn, size: 1 }, o); s.dep.ledger.push(e); if (s.dep.ledger.length > 30) s.dep.ledger.shift(); return e; }
BL.ledger = ledger;
BL.favoursOwed = s => s.dep ? s.dep.ledger.filter(e => e.kind === "favour" && !e.used) : [];
BL.debts = s => s.dep ? s.dep.ledger.filter(e => e.kind === "debt" && !e.used) : [];
// v7.0.0: a secret is somebody's. When they die or lose the keep it goes with them, and the next lord hasn't done anything yet
const itsHis = (e, L) => !!L && (BL.bareName ? BL.bareName(e.desc).startsWith(BL.bareName(L.name)) : 1);
BL.lordSecrets = s => s.dep ? s.dep.ledger.filter(e => e.kind === "secret" && !e.used && itsHis(e, LORD(s, e.hold))) : [];
BL.callOptions = (s, e) => { const h = e.house; if (!h || !houseOk(s, h)) return []; const W = s.realm.houses[h]; const out = [{ id: "gold", name: "Gold", desc: `${fmt(BL.favourGold(s, h))} gold from their treasury.` }, { id: "men", name: "Men", desc: BL.houseSworn(s, h) ? "Every lord of theirs answers your banners for a year." : "Their levies march with you for a year." }];
  if (W.war) out.unshift({ id: "peace", name: "Peace", desc: "They end the war, and keep a truce." }); else if (s.title < 6) out.push({ id: "acclaim", name: "Their voice", desc: "They'll speak for you when the realm picks a king." }); return out; };
BL.favourGold = (s, h) => Math.round(150 + BL.houseMen(s, h) * 0.02);
BL.callFavour = function (s, eid, how) {
  const e = s.dep.ledger.find(x => x.id === +eid && x.kind === "favour" && !x.used); if (!e || !houseOk(s, e.house)) return "";
  const h = e.house, W = s.realm.houses[h]; e.used = 1; s.dep.st.called++;
  if (how === "gold") { const g = BL.favourGold(s, h); s.gold += g; return `House ${HN(h)} pays what it owes: ${fmt(g)} gold.`; }
  if (how === "men" && BL.houseSworn(s, h)) { for (const id of BL.kneltKeeps(s, h)) s.realm.hold[id].lord.answers = s.turn + 4; return `Every lord of House ${HN(h)} will answer your banners for a year, whatever they think of you.`; }
  if (how === "men") { s.dep.lent = s.dep.lent || {}; s.dep.lent[h] = s.turn + 4; return `House ${HN(h)} will send men to your banners for a year.`; }
  if (how === "peace" && W.war) { BL.endWar(W); W.truce = s.turn + 8; return `House ${HN(h)} honours the debt and makes peace.`; }
  if (how === "acclaim") { s.dep.acclaim = s.dep.acclaim || {}; s.dep.acclaim[h] = 1; return `House ${HN(h)} will name you, when the time comes.`; }
  e.used = 0; return "";
};
BL.useSecret2 = function (s, eid, how) {
  const e = s.dep.ledger.find(x => x.id === +eid && x.kind === "secret" && !x.used), L = e && LORD(s, e.hold); if (!L) return "";
  e.used = 1;
  if (how === "silence") { L.agenda = null; L.grudge = 0; L.op = Math.max(L.op, 45); L.held = s.turn + 12; for (const F of s.dep.factions) F.members = F.members.filter(x => x !== e.hold); return `You tell ${L.name} what you know, quietly. ${cap(he(L))} goes pale, and stops asking for anything.`; }
  const g = ri(s, 120, 320); s.gold += g; L.op = clamp(L.op - 20, 0, 100); return `${L.name} pays ${fmt(g)} gold to keep it buried, and hates you for it.`;
};
// houses that owe you, and whom you've called on, show up in the muster and the acclamation
const _mu = BL.muster;
BL.muster = function (s) {
  const out = _mu(s); const L = s.dep && s.dep.lent;
  if (L) for (const h in L) if (L[h] > s.turn && houseFree(s, h) && !s.realm.houses[h].war) { const n = Math.round(BL.houseStrength(s, h) * 0.06); if (n > 0) out.push({ from: C.HOUSES[h].seat, name: `House ${HN(h)} (a debt paid)`, lord: null, men: n, full: n, q: C.HOUSES[h].q || 1, op: 100, answer: "comes", cost: 0, turn: 0, harvest: false, ally: 1 }); }
  return out;
};
const _ac = BL.acclaimers;
BL.acclaimers = s => { const a = _ac(s); const A = s.dep && s.dep.acclaim; if (A) for (const h in A) if (!a.includes(h) && houseOk(s, h) && !BL.crownHouse(s, h)) a.push(h); return a; };
// favours come from mercy and help; debts from help you took
const _jd = BL.judge;
BL.judge = function (s, id, how) {
  const p = s.court && s.court.prisoners.find(x => x.id === id), t = _jd(s, id, how);
  if (p && t) {
    if (how === "release" && p.house && houseOk(s, p.house)) { ledger(s, { kind: "favour", house: p.house, desc: `You freed ${p.name} without ransom.` }); s.dep.st.favours++; }
    if (how === "release" && (p.kind === "councillor" || p.kind === "lord" || p.kind === "knight") && !p.house) addRival(s, { name: p.name, sex: p.sex, from: "prisoner", grudge: 30 }, p);
  }
  return t;
};
function houseAsksSeason(s) {
  if (s.title < 4 || !chance(s, 0.025) || s.queue.some(q => /^house_asks|^debt_called/.test(q))) return;
  const debts = BL.debts(s).filter(e => houseOk(s, e.house));
  if (debts.length && chance(s, 0.5)) { s.queue.push("debt_called:" + debts[0].id); return; }
  const hs = Object.keys(C.HOUSES).filter(h => houseOk(s, h) && !s.realm.houses[h].war && s.realm.houses[h].op >= -10 && !BL.crownHouse(s, h)); if (hs.length) s.queue.push("house_asks:" + pick(s, hs) + ":" + pick(s, ["gold", "men", "grain"]));
}
// v6.0.0: only when they fight. This used to be written down whenever the North page was opened: looking at it put you in debt
BL.gloamOwed = function (s, B) { if (s.dep) for (const u of B.units) { const h = Object.keys(C.HOUSES).find(x => u.name === `House ${HN(x)}`); if (h && !s.dep.ledger.some(e => e.kind === "debt" && e.house === h && !e.used)) ledger(s, { kind: "debt", house: h, desc: `House ${HN(h)} sent levies against ${C.DARK_NAME || "the north"}.` }); } };
function lordSecretsSeason(s) {
  const K = s.court; if (!K || !K.seats.spymaster) return;
  if (!chance(s, 0.04 + BL.seatWork(s, "spymaster") * 0.01)) return;
  const L = BL.sworn(s).filter(id => !BL.lordSecrets(s).some(e => e.hold === id)); if (!L.length) return;
  const id = pick(s, L), lord = LORD(s, id);
  const what = pick(s, ["has been skimming the King's tolls", "keeps a second family in Harrowgate", "wrote to House " + HN(pick(s, Object.keys(C.HOUSES))) + " about changing sides", "killed his brother on a hunt, and called it an accident", "owes the moneylenders more than his lands are worth"]);
  ledger(s, { kind: "secret", hold: id, desc: `${lord.name} ${lord.sex === "f" ? what.replace(/\bhis\b/g, "her") : what}.` });
  plog(s, `Your spymaster learned something about ${lord.name}.`);
}

/* ================= rivals who come back ================= */
// v6.0.0: your own daughter, let go from the council, isn't a stranger who comes back to the gate on foot
const ofHouse = (s, n) => !!s.house && String(n || "").endsWith(" " + s.house.name);
// p: whoever they were until now. They keep their number, so they're the same person when they come back
function addRival(s, o, p, age) {
  initDepth(s); if (s.dep.rivals.some(r => !r.done && (r.name === o.name || p && p.uid != null && r.uid === p.uid))) return;
  s.dep.rivals.push(BL.goes(s, p, Object.assign({ id: nid(s), at: s.turn, back: s.turn + ri(s, 8, 24), grudge: 50, knows: 0, done: 0 }, o), age)); s.dep.st.rivals++;
}
BL.addRival = addRival;
function rivalsSeason(s) {
  const D = s.dep, K = s.court;
  // who has left since last season, and how
  const snap = { wall: K ? K.wall.map(w => ({ id: w.id, name: w.name, sex: w.sex, knows: w.knows, bond: w.bond, con: w.con, who: BL.goes(s, w, {}) })) : [], seats: K ? Object.values(K.seats).filter(c => c && !c.companion && !c.rel).map(c => ({ id: c.id, name: c.name, sex: c.sex, knows: c.knows, op: c.op, who: BL.goes(s, c, {}) })) : [] }, here = x => x.who && BL.placesOf(s, x.who.uid).length > 0;   // a new chair isn't a grudge
  if (D.snap) {
    for (const w of D.snap.wall) if (!snap.wall.some(x => x.id === w.id) && !(D.fell || []).includes(w.id) && !(s.hollow.dkNames || []).includes(w.name) && !here(w)) addRival(s, { name: w.name, sex: w.sex, from: "wall", knows: w.knows ? 1 : 0, grudge: clamp(70 - w.bond, 10, 90) }, w.who || w.was && { ...w.was, name: w.name, sex: w.sex, born: w.was.age && w.was.t - w.was.age });
    for (const c of D.snap.seats) if (!ofHouse(s, c.name) && !snap.seats.some(x => x.id === c.id) && !(K.prisoners || []).some(p => p.name === c.name) && !here(c)) addRival(s, { name: c.name, sex: c.sex, from: "council", knows: c.knows ? 1 : 0, grudge: clamp(80 - c.op, 10, 90) }, c.who);
  }
  D.snap = snap;
  for (const x of (s.dyn && s.dyn.sibs) || []) if (x.exiled && !x.rivalled) { x.rivalled = 1; addRival(s, { name: x.name, sex: x.sex, from: "sibling", knows: x.knows ? 1 : 0, grudge: 60 + (x.resent || 0) / 4, sibId: x.id }); }
  for (const r of D.rivals) if (!r.done && s.turn >= r.back && !s.queue.some(q => /^rival_back/.test(q)) && s.title >= 1) { r.as = r.grudge >= 55 ? (r.knows ? "church" : pick(s, ["sword", "house"])) : r.grudge >= 30 ? pick(s, ["sword", "house", "humble"]) : "humble"; if (r.as === "house") r.house = pick(s, Object.keys(C.HOUSES).filter(h => houseOk(s, h) && !BL.crownHouse(s, h)) .concat(["caddoc"])); s.queue.push("rival_back:" + r.id); break; }
}
const _wf = BL.wallFall;
BL.wallFall = function (s, w, where) { initDepth(s); (s.dep.fell = s.dep.fell || []).push(w.id); return _wf(s, w, where); };
BL.rivalById = (s, id) => s.dep && s.dep.rivals.find(r => r.id === +id);

/* ================= each season ================= */
function depthSeason(s) {
  initDepth(s); if (!s.realm) return;
  if (s.title >= 4) { agendasSeason(s); factionsSeason(s); lordSecretsSeason(s); houseAsksSeason(s); }
  courtSeason2(s); rivalsSeason(s);
  if (BL.depthSeason2) BL.depthSeason2(s);
  // the Gloam's fallen holdings stay empty (levies don't grow back under it)
  if (s.dark && s.dark.fallen) for (const id of s.dark.fallen) if (s.realm.hold[id]) s.realm.hold[id].levy = 0;
}
BL.depthSeason = depthSeason;
const _cs = BL.courtSeason;
BL.courtSeason = function (s) { if (_cs) _cs(s); depthSeason(s); };

/* ================= feasts, tourneys and hunts ================= */
C.FOES.boar = { name: "a great boar", hp: 40, atk: 9, def: 1 };
C.FOES.lists = { name: "a champion in the lists", hp: 44, atk: 9, def: 3, deceit: 0.1 };
BL.feastCost = s => s.title >= 6 ? 500 : s.title >= 5 ? 280 : 160;
BL.tourneyCost = s => s.title >= 6 ? 700 : s.title >= 5 ? 420 : 300;
BL.huntCost = s => 60;
BL.huntGuests = s => { const out = BL.sworn(s).filter(id => !(BL.inField && BL.inField(s, id)) && !s.realm.threats.some(t => t.id === id)).map(id => ({ key: "x:" + id, name: `${LORD(s, id).name} of ${hm(id)}` })); for (const h of Object.keys(C.HOUSES).filter(h => houseFree(s, h) && !(BL.headHeld && BL.headHeld(s, h)) && !s.realm.houses[h].war && s.realm.houses[h].op >= -30)) out.push({ key: "h:" + h, name: C.HOUSES[h].head }); return out; };
const plotHeat = s => { const D = s.dep; return clamp(0.08 + D.factions.length * 0.08 + BL.atWar(s).length * 0.05 + (s.intr ? s.intr.moles.length * 0.06 : 0) + D.rivals.filter(r => !r.done && r.grudge >= 55).length * 0.04, 0, 0.5); };
BL.plotHeat = plotHeat;
X.ACT.feast = function (s) {
  initDepth(s); const c = BL.feastCost(s); if (s.gold < c) { say(s, "You can't afford a feast."); return; }
  s.gold -= c; const D = s.dep; D.st.feasts++; D.last.feast = s.turn; D.last.feastGuests = BL.sworn(s).slice();
  for (const id of BL.sworn(s)) LORD(s, id).op = clamp(LORD(s, id).op + 5, 0, 100);
  for (const h in C.HOUSES) if (houseOk(s, h) && !s.realm.houses[h].war) s.realm.houses[h].op = clamp(s.realm.houses[h].op + 2, -100, 100);
  const lines = [`A feast in your hall: ${fmt(c)} gold of meat, wine and music. Your lords drink your health (+5 each). ${gain(s, { renown: 2 })}.`];
  const ag = BL.sworn(s).filter(id => LORD(s, id).agenda);
  if (ag.length) lines.push(`Over the wine, ${ag.length === 1 ? BL.agendaText(s, ag[0]) : `${ag.length} of your lords tell you what they want`}`.replace(/\.*$/, "."));
  say(s, lines.join(" "));
  if (chance(s, plotHeat(s))) { D.st.plots++; s.queue.unshift("feast_plot:" + pick(s, ["poison", "insult", "whisper"])); }
};
// v6.0.0: X.ACT.tourney is in lists.js
X.ACT.hunt_guest = function (s, o) {
  initDepth(s); if (s.gold < BL.huntCost(s)) { say(s, "You can't afford a hunt."); return; }
  const g = BL.huntGuests(s).find(x => x.key === o.guest) || BL.huntGuests(s)[0]; if (!g) { say(s, "No one to invite."); return; }
  s.gold -= BL.huntCost(s); s.dep.st.hunts++; s.dep.last.hunt = s.turn;
  const [k, v] = g.key.split(":");
  if (k === "x") { const L = LORD(s, v); L.op = clamp(L.op + 10, 0, 100); L.gift = s.turn; }
  else s.realm.houses[v].op = clamp(s.realm.houses[v].op + 8, -100, 100);
  say(s, `You ride to hounds with ${g.name}. ${k === "x" ? "+10 opinion." : `House ${HN(v)} +8.`}`);
  if (o.accident && k === "x") { s.queue.unshift("hunt_accident:" + v); return; }
  if (chance(s, plotHeat(s) * 0.8)) { s.dep.st.plots++; s.queue.unshift("hunt_arrow:" + g.key); }
  else if (chance(s, 0.35)) s.queue.unshift(root.BL.evenings ? "hh_hunt:" + g.key.replace(/:/g, "~") : "hunt_boar");   // v6.0.0: it isn't always a boar
};

if (C.ALIBI) { C.ALIBI.feast = 1; C.ALIBI.tourney = 1; C.ALIBI.hunt_guest = 0.9; C.ALIBI.root_cult = 0.8; }

/* ================= trade, guilds and the bank ================= */
C.BANK = { name: "the Ferrant House", from: "across the Narrow Sea", rate: 0.06, term: 8 };
C.GUILDS = {
  merchants: { name: "Merchants' guild", desc: "Rents from the town +25%, and every trade route pays more." },
  smiths: { name: "Smiths' guild", desc: "Arms and armour for your companies cost a fifth less." },
  masons: { name: "Masons' guild", desc: "Every building costs a fifth less." },
  weavers: { name: "Weavers' guild", desc: "Rents from the town +15%; the town's lord and people love you." }
};
// v3.0.1 (Renzio: "Only 3?"): more routes, and the count explains itself: by rank (Lord 3, High Lord 4, King 6) and one more
// for each town or city you hold yourself, their markets (up to 2 more)
BL.routeBase = s => s.title >= 6 ? 6 : s.title >= 5 ? 4 : s.title >= 4 ? 3 : 0;
BL.routeTowns = s => Math.min(2, BL.direct(s).filter(id => ["town", "city"].includes(C.HOLDINGS[id].kind)).length);
BL.routeCap = s => BL.routeBase(s) ? BL.routeBase(s) + BL.routeTowns(s) : 0;
BL.routeCost = (s, h) => Math.round(200 + BL.houseMen(s, h) * 0.006);
BL.routeIncome = (s, h) => Math.round(Math.min(420, 50 + BL.houseMen(s, h) * 0.004) * (Object.values(s.dep.guilds).includes("merchants") ? 1.25 : 1));
BL.routeTargets = s => Object.keys(C.HOUSES).filter(h => houseOk(s, h) && !s.realm.houses[h].war && !s.dep.routes[h]);
BL.openRoute = function (s, h) {
  initDepth(s); if (!BL.routeTargets(s).includes(h)) return "";
  if (Object.keys(s.dep.routes).length >= BL.routeCap(s)) return `You can keep ${BL.routeCap(s)} trade routes at your rank.`;
  if (s.realm.houses[h].op < 10) return `House ${HN(h)} won't trade with you (opinion 10 needed).`;
  const c = BL.routeCost(s, h); if (s.gold < c) return `Opening the route costs ${fmt(c)} gold.`;
  s.gold -= c; s.dep.routes[h] = { since: s.turn };
  return `Wagons and barges start moving between your lands and House ${HN(h)}'s. About ${fmt(BL.routeIncome(s, h))} gold a season, and they'll like you better.`;
};
BL.closeRoute = (s, h) => { delete s.dep.routes[h]; return `The route to House ${HN(h)} is closed.`; };
/* v2.8.15 (Renzio: "how come none of the great houses want to trade when I hold a province seat? when I'm just a lord I can only
   trade with houses in my region, and as High Lord with the great houses"): a Lord trades with the lords of the provinces he holds
   land in; the great houses open up at High Lord, or to whoever holds a province seat, and then only need not to dislike you. */
const lordKey = id => "l:" + id, isLordKey = k => /^l:/.test(k);
BL.myProvs = s => [...new Set(Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === "you" && C.HOLDINGS[id]).map(id => C.HOLDINGS[id].prov))];
BL.holdsProvSeat = s => Object.keys(s.realm.hold).some(id => s.realm.hold[id].liege === "you" && C.HOLDINGS[id] && C.HOLDINGS[id].seat);
BL.greatTrade = s => s.title >= 5 || BL.holdsProvSeat(s);
BL.routeNeed = (s, k) => isLordKey(k) ? 0 : BL.greatTrade(s) ? 0 : 10;
const lordWar = (s, id) => { const r = s.realm.hold[id], h = r && r.liege; return !r || !r.lord || (h && h !== "you" && s.realm.houses[h] && s.realm.houses[h].war); };
BL.routeOp = (s, k) => isLordKey(k) ? Math.round((s.realm.hold[k.slice(2)].lord || {}).op || 0) : Math.round(s.realm.houses[k].op);
BL.routeName = (s, k) => isLordKey(k) ? (s.realm.hold[k.slice(2)] && s.realm.hold[k.slice(2)].lord ? `${s.realm.hold[k.slice(2)].lord.name} of ${C.HOLDINGS[k.slice(2)].name}` : C.HOLDINGS[k.slice(2)].name) : `House ${HN(k)}`;
const _rc = BL.routeCost, _ri = BL.routeIncome;
BL.routeCost = (s, k) => isLordKey(k) ? Math.round(80 + s.realm.hold[k.slice(2)].levy * 0.08) : _rc(s, k);
BL.routeIncome = (s, k) => isLordKey(k) ? BL.isFallen && BL.isFallen(s, k.slice(2)) ? 0 : Math.round(Math.min(160, 25 + s.realm.hold[k.slice(2)].levy * 0.03) * (Object.values(s.dep.guilds).includes("merchants") ? 1.25 : 1)) : _ri(s, k);
BL.routeTargets = s => { const P = BL.myProvs(s), out = [];
  if (BL.greatTrade(s)) for (const h of Object.keys(C.HOUSES)) if (houseOk(s, h) && !s.realm.houses[h].war && !s.dep.routes[h]) out.push(h);
  for (const id of Object.keys(s.realm.hold)) if (C.HOLDINGS[id] && P.includes(C.HOLDINGS[id].prov) && s.realm.hold[id].lord && !lordWar(s, id) && !s.dep.routes[lordKey(id)] && !BL.voices(s).some(h => BL.houseSworn(s, h) && BL.headSits(s, h) === id)) out.push(lordKey(id));
  return out; };
BL.openRoute = function (s, h) {
  initDepth(s); if (!BL.routeTargets(s).includes(h)) return BL.greatTrade(s) || isLordKey(h) ? "" : "The great houses trade with High Lords, or whoever holds or speaks for a province.";
  if (Object.keys(s.dep.routes).length >= BL.routeCap(s)) return `You can keep ${BL.routeCap(s)} trade routes at your rank.`;
  if (BL.routeOp(s, h) < BL.routeNeed(s, h)) return `${BL.routeName(s, h)} won't trade with you (opinion ${BL.routeOp(s, h)} of ${BL.routeNeed(s, h)}).`;
  const c = BL.routeCost(s, h); if (s.gold < c) return `Opening the route costs ${fmt(c)} gold.`;
  s.gold -= c; s.dep.routes[h] = { since: s.turn };
  return `Wagons and barges start moving between your lands and ${BL.routeName(s, h)}'s. About ${fmt(BL.routeIncome(s, h))} gold a season, and they'll like you better.`;
};
BL.closeRoute = (s, h) => { delete s.dep.routes[h]; return `The route to ${BL.routeName(s, h)} is closed.`; };

BL.guildTowns = s => BL.direct(s).filter(id => ["town", "city"].includes(HD(id).kind));
BL.guildCost = s => 250;
BL.charter = function (s, id, g) {
  initDepth(s); if (!BL.guildTowns(s).includes(id) || !C.GUILDS[g] || s.dep.guilds[id]) return "";
  if (s.gold < BL.guildCost(s)) return `A charter costs ${BL.guildCost(s)} gold.`;
  s.gold -= BL.guildCost(s); s.dep.guilds[id] = g; chron(s, `Chartered the ${C.GUILDS[g].name.toLowerCase()} of ${hm(id)}.`);
  return `${hm(id)} has a ${C.GUILDS[g].name.toLowerCase()} now. ${C.GUILDS[g].desc}`;
};
const hasGuild = (s, g) => !!(s.dep && Object.values(s.dep.guilds).includes(g));
BL.rentFactor("guild", (s, id) => s.dep && s.dep.strike === id ? "Guild strike" : "Guild", (s, id) => { const g = s.dep && s.dep.guilds[id]; if (s.dep && s.dep.strike === id) return 0; return g === "merchants" ? 1.25 : g === "weavers" ? 1.15 : 1; });
BL.rentFactor("pledged", "Pledged to the bank", (s, id) => s.dep && s.dep.pledged && s.dep.pledged.id === id && s.dep.pledged.until > s.turn ? 0 : 1);
const _gc = BL.gearCost;
BL.gearCost = (c, tier, s) => Math.ceil(_gc(c, tier, s) * (s && hasGuild(s, "smiths") ? 0.8 : 1));
const _bc = BL.buildCost;
if (_bc) BL.buildCost = (s, id, k) => Math.round(_bc(s, id, k) * (hasGuild(s, "masons") ? 0.8 : 1));
BL.loanMax = s => { const inc = BL.realmIncome ? BL.realmIncome(s).gold || 0 : 0; return Math.max(0, Math.round((Math.max(300, inc) * 4) * (s.dep.credit / 50) - BL.loanOwed(s))); };
BL.loanOwed = s => s.dep ? s.dep.loans.reduce((a, l) => a + l.owed, 0) : 0;
BL.borrow = function (s, n) {
  initDepth(s); n = Math.round(n); if (n <= 0 || n > BL.loanMax(s)) return `${cap(C.BANK.name)} won't lend you that much.`;
  if (s.dep.credit < 15) return `${cap(C.BANK.name)} won't lend to you again.`;
  s.gold += n; s.dep.loans.push({ id: nid(s), amt: n, owed: n, due: s.turn + C.BANK.term });
  return `${cap(C.BANK.name)}'s factor counts out ${fmt(n)} gold. Interest is ${Math.round(C.BANK.rate * 100)}% a season; it's due in two years.`;
};
BL.repay = function (s, lid) {
  const l = s.dep.loans.find(x => x.id === +lid); if (!l) return ""; const n = Math.min(s.gold, l.owed); if (n <= 0) return "You have no gold.";
  s.gold -= n; l.owed -= n; if (l.owed <= 0) { s.dep.loans = s.dep.loans.filter(x => x !== l); s.dep.credit = clamp(s.dep.credit + 6, 0, 100); return `Paid in full. ${cap(C.BANK.name)} thinks better of you.`; }
  return `You pay ${fmt(n)} gold. ${fmt(l.owed)} still owed.`;
};
function tradeSeason(s) {
  const D = s.dep; let g = 0;
  for (const h of Object.keys(D.routes)) { if (/^l:/.test(h)) { const id = h.slice(2), r = s.realm.hold[id];   // v2.8.15: a route to a lord of your region
      if (!r || !r.lord || (r.liege !== "you" && s.realm.houses[r.liege] && s.realm.houses[r.liege].war)) { delete D.routes[h]; say(s, `The trade route to ${C.HOLDINGS[id] ? C.HOLDINGS[id].name : id} is closed: ${r && r.lord ? "war" : "its lord is gone"}.`); continue; }
      g += BL.routeIncome(s, h); r.lord.op = clamp((r.lord.op || 0) + 0.4, 0, 100); continue; }
    if (!houseOk(s, h) || s.realm.houses[h].war) { delete D.routes[h]; say(s, s.realm.houses[h] && s.realm.houses[h].war ? `War closed the trade route to House ${HN(h)}.` : `The trade route to House ${C.HOUSES[h] ? HN(h) : h} is closed: there's nobody left there to trade with.`); continue; } g += BL.routeIncome(s, h); s.realm.houses[h].op = clamp(s.realm.houses[h].op + 0.4, -100, 100); }
  if (g) { s.gold += g; s.report && s.report.push && null; say(s, `Trade brought in ${fmt(g)} gold.`); }
  for (const id of Object.keys(D.guilds)) if (s.realm.hold[id].liege !== "you") delete D.guilds[id];
  D.strike = null;
  if (Object.keys(D.guilds).length && chance(s, 0.03) && !s.queue.some(q => /^guild_demand/.test(q))) s.queue.push("guild_demand:" + pick(s, Object.keys(D.guilds)));
  for (const id of Object.keys(D.guilds)) if (D.guilds[id] === "weavers" && LORD(s, id)) LORD(s, id).op = clamp(LORD(s, id).op + 0.3, 0, 100);
  for (const l of D.loans.slice()) {
    l.owed = Math.round(l.owed + l.amt * C.BANK.rate);
    if (s.turn >= l.due) { if (s.gold >= l.owed) { s.gold -= l.owed; D.loans = D.loans.filter(x => x !== l); D.credit = clamp(D.credit + 4, 0, 100); say(s, `${cap(C.BANK.name)} collected ${fmt(l.owed)} gold, as agreed.`); } else if (!s.queue.some(q => /^bank_default/.test(q))) s.queue.unshift("bank_default:" + l.id); }
  }
}

/* ================= rival witches and the cult ================= */
C.WITCH_ARTS = { bones: "the grave-craft", fire: "fire", mind: "the Mind", blood: "blood" };
C.WITCH_NAMES = ["Old Hesk", "Maudlin of the Fen", "Grey Agathe", "the Widow Corran", "Brother Tallis", "Sallow Jenet", "Mother Brisk", "the Ashwife", "Wenna Crowe", "Ivo the Quiet"];
C.CULT = { name: "the Grey Choir", desc: "They sing to what's coming out of the north, and they want to let it in." };
BL.seekWitch = (s, id) => { const w = BL.witchById(s, id); if (!w || w.status !== "free" || !w.known) return ""; X.openEvent(s, "witch_meet:" + w.id); return ""; };
BL.witchById = (s, id) => s.dep && s.dep.witches.find(w => w.id === +id);
BL.knownWitches = s => s.dep ? s.dep.witches.filter(w => w.known && w.status !== "dead") : [];
function witchesSeason(s) {
  const D = s.dep, live = D.witches.filter(w => w.status === "free");
  if (live.length < 2 && s.title >= 1 && s.season === 2 && chance(s, 0.07)) {
    const used = D.witches.map(w => w.name); const name = pick(s, C.WITCH_NAMES.filter(n => !used.includes(n)).concat(["a nameless witch"]));
    const w = { id: nid(s), name, sex: /Brother|Ivo/.test(name) ? "m" : "f", art: pick(s, Object.keys(C.WITCH_ARTS)), where: pick(s, Object.keys(s.realm.hold)), power: ri(s, 1, 5), att: ri(s, -40, 40), known: 0, status: "free", knowsYou: 0 };
    D.witches.push(w);
  }
  for (const w of D.witches) {
    if (w.status !== "free") continue;
    if (!w.known && chance(s, 0.05 + (s.court && s.court.seats.spymaster ? 0.04 : 0) + (s.origin ? 0.03 : 0))) { w.known = 1; s.queue.push("witch_found:" + w.id); continue; }
    if (s.origin && !w.knowsYou && chance(s, 0.04 * w.power)) w.knowsYou = 1;
    if (w.att < -20 && w.knowsYou && chance(s, 0.04)) { const t = pick(s, ["denounce", "raise", "steal"]); if (t === "denounce") say(s, `Someone has been telling the witchfinders about you: a letter in a hand nobody knows. ${gain(s, { suspicion: 8 })}.`); else if (t === "raise" && BL.mineAll(s).length) say(s, `The dead walked near ${hm(pick(s, BL.mineAll(s)))}, and not yours. They blame you anyway. ${gain(s, { suspicion: 5 })}.`); else if (s.hollow.skeleton > 20) { const n = Math.round(s.hollow.skeleton * 0.05); s.hollow.skeleton -= n; say(s, `${n} of your skeletons walked off in the night, toward someone else's call.`); } }
    if (chance(s, 0.008)) { w.status = "dead"; if (w.known) plog(s, `The Church burned ${w.name}.`); }
  }
}
function cultSeason(s) {
  const D = s.dep, dk = s.dark;
  if (!D.cult && dk && (dk.signs >= 2 || dk.come)) { D.cult = { str: 4, known: 0, rooted: 0, prophet: 0 }; }
  const K = D.cult; if (!K || K.gone) return;
  if (dk && dk.broken) { K.str = Math.max(0, K.str - 4); if (K.str <= 0) { K.gone = 1; plog(s, `${cap(C.CULT.name)} fell silent when the Gloam broke.`); } return; }
  const grow = (dk && dk.come ? 2.2 : 0.8) * (s.realm.laws.justice === "harsh" ? 0.6 : 1) * (s.realm.laws.witch === "allowed" ? 0.8 : 1);
  K.str = clamp(K.str + grow - (s.court && s.court.seats.justice ? BL.seatWork(s, "justice") * 0.08 : 0), 0, 100);
  if (!K.known && K.str >= 15) { K.known = 1; s.queue.push("cult_found"); }
  if (K.str >= 30) for (const id of BL.sworn(s)) LORD(s, id).op = clamp(LORD(s, id).op - 0.2, 0, 100);
  if (K.str >= 50 && dk && BL.gloamActive(s) && chance(s, (K.str - 40) / 200)) { const T = BL.gloamFront(s); if (T.length && BL.gloamFall) { const id = T[0]; BL.gloamFall(s, id); say(s, `${cap(C.CULT.name)} opened the gates of ${hm(id)} in the night.`); } }
}
BL.rootCultOdds = s => clamp(0.35 + s.hero.stats.cunning * 0.02 + BL.seatWork(s, "spymaster") * 0.03 + (s.realm.laws.justice === "harsh" ? 0.1 : 0), 0.1, 0.9);
X.ACT.root_cult = function (s) {
  const K = s.dep.cult; if (!K || !K.known || K.gone) return;
  if (chance(s, BL.rootCultOdds(s))) { const n = ri(s, 18, 35); K.str = Math.max(0, K.str - n); s.infamy += 1; say(s, `You hunted the Grey Choir through cellars and chapels for a season. ${n >= 25 ? "Their singers hang at the crossroads." : "Some of them got away."} Its strength −${n}.`); if (K.str <= 0) { K.gone = 1; chron(s, `Rooted ${C.CULT.name} out of your lands.`, true); } }
  else say(s, "A season of raids on empty cellars. Someone warned them.");
};

/* ================= the last missions ================= */
Object.assign(C.MISSIONS, {
  discord: { cost: 140, name: "Sow discord", kind: "envoy", base: 0.42, left: 2, desc: "Letters, lies and an insult at the right table: two great houses go to war with each other.", tgt: "house", blame: 22 },
  incite: { cost: 100, name: "Stir a revolt", kind: "blade", base: 0.45, left: 1, desc: "Gold and grievances in one of their holdings. It rises against them: a third of its levies lost, and their lords distracted.", tgt: "house", blame: 15 }
});
BL.missionEffect = function (s, m, h, nm) {
  const R = s.realm;
  if (m.type === "discord") {
    const others = Object.keys(C.HOUSES).filter(x => x !== h && houseFree(s, x) && !BL.crownHouse(s, x) && !R.aiwars.some(w => w.includes(x) || w.includes(h)));
    if (!others.length || BL.crownHouse(s, h) || BL.realmPeace && BL.realmPeace(s)) return `${nm} tried, but nobody would quarrel.`;
    const b = others.sort((a, c) => (C.PROVINCES[C.HOUSES[h].prov].adj.includes(C.HOUSES[c].prov) ? 1 : 0) - (C.PROVINCES[C.HOUSES[h].prov].adj.includes(C.HOUSES[a].prov) ? 1 : 0))[0];
    R.aiwars.push([h, b, ri(s, 4, 8), { k: "letter", t: "a letter neither of them wrote", by: h, hid: 1 }]); BL.news(s, `War: House ${HN(h)} against House ${HN(b)}, over an insult.`);
    return `${nm} did it. House ${HN(h)} and House ${HN(b)} are at war, and neither knows why it started.`;
  }
  if (m.type === "incite") {
    const hs = BL.houseHoldings(s, h).filter(id => !HD(id).seat); if (!hs.length) return `${nm} found nobody who'd rise.`;
    const id = pick(s, hs); R.hold[id].levy = Math.round(R.hold[id].levy * 0.66);
    BL.news(s, `${hm(id)} rose against House ${HN(h)}.`);
    return `${hm(id)} rose against House ${HN(h)}. They put it down, but a third of its levies are dead or gone.`;
  }
  return "";
};

/* ================= the last tactics ================= */
Object.assign(C.TACTICS, {
  oblique: { name: "Oblique order", inspo: "Epaminondas at Leuctra", desc: "Stack one wing deep and refuse the other: smash their best flank before the rest can help. Beats lines, shield walls and rotations; weak to fast horse.", needs: "Drilled infantry, half your army or more. Not in a pass." },
  pikering: { name: "Pike ring", inspo: "the Scots at Bannockburn", desc: "Rings of long spears that horses won't charge. Breaks cavalry tactics; archers shred it.", needs: "Drilled spearmen, three fifths of your army or more." },
  fabian: { name: "Avoid battle", inspo: "Fabius against Hannibal", desc: "Refuse the fight. Shadow them, cut their foragers, bleed them without ever standing to fight.", needs: "A tenth of your army on horse, or woods or hills to hide in." },
  night: { name: "Night attack", inspo: "Vlad at Târgoviște", desc: "Fall on their camp in the dark. Nearly everything breaks; but in the dark your own men can panic too.", needs: "Attacking, drilled spearmen or cavalry, and scouted (or a Night March)." }
});
const NEWT = ["oblique", "pikering", "fabian", "night"];
const MU = { // rows: you; columns: them
  oblique: { line: 1.2, shieldwall: 1.15, hammer: 0.9, feigned: 0.88, pass: 0.9, envelop: 1.02, rotation: 1.16, longbow: 1, oblique: 1, pikering: 1.05, fabian: 1, night: 0.9 },
  pikering: { line: 1.02, shieldwall: 1, hammer: 1.3, feigned: 1.18, pass: 0.95, envelop: 1.15, rotation: 0.9, longbow: 0.72, oblique: 0.95, pikering: 1, fabian: 1, night: 0.95 },
  fabian: { line: 1, shieldwall: 1, hammer: 1, feigned: 1, pass: 1, envelop: 1, rotation: 1, longbow: 1, oblique: 1, pikering: 1, fabian: 1, night: 1 },
  night: { line: 1.22, shieldwall: 1.2, hammer: 1.18, feigned: 1.15, pass: 1.02, envelop: 1.15, rotation: 1.18, longbow: 1.1, oblique: 1.15, pikering: 1.12, fabian: 1, night: 1 }
};
for (const t of NEWT) C.MATCHUP[t] = MU[t];
for (const t in C.MATCHUP) if (!NEWT.includes(t)) for (const n of NEWT) C.MATCHUP[t][n] = n === "fabian" ? 1 : n === "night" ? clamp(2 - MU.night[t], 0.7, 1) : n === "oblique" ? clamp(2 - MU.oblique[t], 0.75, 1.2) : clamp(2 - MU.pikering[t], 0.7, 1.3);
Object.assign(C.BOOKS, {
  xenophon: { name: "Xenophon, Hellenica", tactic: "oblique", price: 130, blurb: "Leuctra, where the Thebans broke Sparta with one deep wing." },
  barbour: { name: "John Barbour, The Brus", tactic: "pikering", price: 90, blurb: "Bannockburn, and the schiltrons the English knights couldn't break." },
  plutarch: { name: "Plutarch, Life of Fabius Maximus", tactic: "fabian", price: 70, blurb: "The Delayer, who beat Hannibal by never fighting him." },
  chalkokondyles: { name: "Laonikos Chalkokondyles, Histories", tactic: "night", price: 150, blurb: "The night Vlad Dracula rode into the Sultan's camp." }
});
const _to = BL.tacticOptions;
BL.tacticOptions = function (s) {
  const out = _to(s), b = s.pending; if (!b || b.type !== "battle") return out;
  const sh = cls => { let a = 0, n = 0; for (const u of b.you.units) { if (u.hero) continue; n += u.men; if (C.UNITS[u.type] && C.UNITS[u.type].cls === cls) a += u.men; } return n ? a / n : 0; };
  const drilled = (t, cls) => s.companies.some(c => c.men > 0 && C.UNITS[c.type].cls === cls && c.drills[t]), def = b.att === "them";
  for (const o of out) {
    if (!NEWT.includes(o.id) || !s.tactics[o.id]) continue;
    let why = "";
    if (o.id === "oblique") { if (b.terrain === "pass") why = "No room to stack a wing in a pass."; else if (sh("inf") < 0.5) why = "Needs spearmen to be half your army."; else if (!drilled("oblique", "inf")) why = "Drill your spearmen in it first."; }
    if (o.id === "pikering") { if (sh("inf") < 0.6) why = "Needs spearmen to be three fifths of your army."; else if (!drilled("pikering", "inf")) why = "Drill your spearmen in it first."; }
    if (o.id === "fabian") { if (b.war?.kind === "storm") why = "A garrison stays inside its walls. Starve them out instead."; else if (sh("cav") < 0.1 && !["forest", "hills"].includes(b.terrain)) why = "Needs horse, or woods or hills to hide in."; }
    if (o.id === "night") { if (def) why = "Only when you're attacking."; else if (!b.scouted && !b.nightMarch) why = "Scout them first."; else if (!drilled("night", "inf") && !drilled("night", "cav")) why = "Drill your men in it first."; }
    o.ok = !why; o.why = why;
  }
  return out;
};
const _bs = BL.battleSetup;
BL.battleSetup = function (s, cmd, val) {
  const b = s.pending;
  if (b && b.type === "battle" && b.phase === "setup" && cmd === "begin" && b.tYou === "fabian") {
    const cut = rf(s, 0.08, 0.16) * (b.gloam ? 0.7 : 1); let lost = 0;
    for (const u of b.them.units) { const k = Math.round(u.men * cut); u.men -= k; lost += k; }
    for (const u of b.you.units) if (!u.hero) u.men = Math.round(u.men * 0.98);
    if (s.tactics.fabian) s.tactics.fabian.uses = (s.tactics.fabian.uses || 0) + 1;
    b.log.push(`You won't give them a battle. For weeks you shadow them, cut down their foragers and burn their fodder. ${fmt(lost)} of them are gone by the time they give up the chase.`);
    b.fabian = 1; return _bs(s, "withdraw");
  }
  if (b && b.type === "battle" && b.phase === "setup" && cmd === "begin" && b.tYou === "night" && !b.nightRoll) {
    b.nightRoll = 1; if (chance(s, 0.22 - BL.genLevel(s) * 0.015)) { b.morale.you -= 20; b.log.push("In the dark, one of your companies runs into another and they fight each other for a while before anyone knows."); } else { b.morale.them -= 15; b.log.push("You fall on their camp in the dark. Tents burn; men run in their shirts."); }
  }
  return _bs(s, cmd, val);
};

/* ================= the command box ================= */
C.COMMANDS = [["train", "train_sword"], ["practise", "train_art"], ["rest", "rest"], ["study", "study"], ["seek", "seek"], ["feast", "feast"], ["tourney", "tourney"], ["court", "hold_court"], ["drill", "drill"], ["contract", "contracts"], ["delve", "delve"], ["wilds", "wilds"], ["dig", "dig"], ["fire", "train_fire"], ["mind", "train_mind"], ["root", "root_cult"], ["gloam", "gloam"], ["trouble", "trouble"]];
BL.parseCommand = function (s, text) {
  const w = String(text || "").toLowerCase().trim().split(/\s+/).filter(Boolean); if (!w.length) return { err: "Type a command, like: train, feast, hunt with talbrook, march on redford, end." };
  const v = w[0], rest = w.slice(1).filter(x => !["on", "with", "the", "a", "to", "into", "at"].includes(x)).join(" ");
  if (["end", "next", "sleep"].includes(v)) return { end: 1 };
  if (v === "help" || v === "?") return { help: 1 };
  const A = BL.actions(s), find = id => A.find(a => a.id === id);
  const near = (list, f) => list.find(x => f(x).toLowerCase().includes(rest)) || null;
  if (v === "hunt" && rest) {
    if (find("hunt_guest")) { const g = near(BL.huntGuests(s), x => x.name); if (g) return { id: "hunt_guest", o: { guest: g.key } }; }
    const l = near(Object.keys(s.lairs).filter(k => s.lairs[k] === 1), k => C.CREATURES[k].name); if (l) return { id: "hunt", o: { lair: l } };
  }
  if (v === "hunt") return { id: find("hunt") ? "hunt" : "hunt_guest", o: {} };
  if (["march", "attack", "war"].includes(v) && rest) { const id = near(BL.warTargets(s), x => C.HOLDINGS[x].name); if (id) return { id: "war", o: { target: id, supply: "haul" } }; return { err: `No holding you can march on called "${rest}".` }; }
  if (v === "wilds" && rest) { const k = Object.keys(C.WILDLANDS).find(x => C.WILDLANDS[x].name.toLowerCase().includes(rest)); if (k) return { id: "wilds", o: { land: k } }; }
  const m = C.COMMANDS.find(c => c[0].startsWith(v) || v.startsWith(c[0])); if (m) return { id: m[1], o: {} };
  return { err: `I don't know "${v}". Try: ${C.COMMANDS.map(c => c[0]).slice(0, 8).join(", ")}, hunt, march, end.` };
};

/* ================= each season (part 2) ================= */
BL.depthSeason2 = function (s) {
  if (s.title >= 4) tradeSeason(s);
  witchesSeason(s); cultSeason(s);
};

const _ext2 = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext2) _ext2(s, add); initDepth(s);
  if (s.title >= 4) {
    add("feast", "Hold a feast", `${fmt(BL.feastCost(s))} gold. Every sworn lord +5; they'll tell you what they want. Plots like a crowded hall.`, s.gold >= BL.feastCost(s), `Needs ${fmt(BL.feastCost(s))} gold.`);
    { const royal = s.title >= 6 && s.crown && s.crown.house === "you", on = BL.listsOn && BL.listsOn(s), y = on && on.kind === "own" ? on : null, c = y ? BL.listsCost(s, y) : BL.tourneyCost(s); add("tourney", y ? y.name : royal ? "Hold a royal tourney" : "Hold a tourney", `${fmt(c)} gold. ${royal ? "Sixteen riders, and" : "People come from all over, and"} ${s.turn - ((s.dep.last || {}).tourney ?? -99) >= 4 ? `every great house thinks better of you (+${royal ? 8 : 4}, once a year)` : "it hasn't been a year since the last one, so the houses only send their regards"}. Ride in it, send somebody, or sit and watch.`, s.gold >= c, `Needs ${fmt(c)} gold.`); }
    add("hunt_guest", "Ride to hounds", "Invite a lord or the head of a house: their opinion rises. Hunts are where accidents happen.", s.gold >= BL.huntCost(s) && BL.huntGuests(s).length > 0, "No one to invite, or no gold.");
  }
  if (s.dep.cult && s.dep.cult.known && !s.dep.cult.gone) add("root_cult", `Root out ${C.CULT.name}`, `A season of raids and questions. About ${Math.round(BL.rootCultOdds(s) * 100)}%. Its strength: ${Math.round(s.dep.cult.str)}.`);
};

/* ================= events ================= */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const arg = (s, i = 0) => s.evArg && s.evArg[i];
const FA = s => BL.factionById(s, arg(s));
ev({ id: "house_asks", valid: s => houseOk(s, arg(s, 0)) && !s.realm.houses[arg(s, 0)].war, title: s => `A letter from House ${HN(arg(s, 0))}`,
  text: s => { const h = arg(s, 0), k = arg(s, 1); return `${C.HOUSES[h].head} writes to you as a friend. ${k === "gold" ? "Their harvest failed and their treasury is empty: could you lend them 250 gold?" : k === "men" ? "Outlaws are burning their villages and their levies are away: could you spare men for a season?" : "Their granaries are empty after a bad winter: could you send 120 food?"} They'll owe you.`; },
  choices: s => { const h = arg(s, 0), k = arg(s, 1); const fav = s2 => { ledger(s2, { kind: "favour", house: h, desc: `You helped House ${HN(h)} when ${k === "gold" ? "their treasury was empty" : k === "men" ? "outlaws burned their lands" : "their granaries were empty"}.` }); s2.dep.st.favours++; s2.realm.houses[h].op = clamp(s2.realm.houses[h].op + 6, -100, 100); };
    return [{ t: k === "gold" ? "Send 250 gold" : k === "men" ? "Send a tenth of your men" : "Send 120 food", req: s2 => k === "gold" && s2.gold < 250 ? "Not enough gold." : k === "grain" && s2.food < 120 ? "Not enough food." : k === "men" && BL.men(s2) < 50 ? "Not enough men." : null,
        go(s2) { if (k === "gold") s2.gold -= 250; else if (k === "grain") s2.food -= 120; else for (const c of s2.companies) c.men = Math.round(c.men * 0.97); fav(s2); return `House ${HN(h)} thanks you, and owes you. It's in your ledger. +6 opinion.${k === "men" ? " A few of your men don't come back." : ""}`; } },
      { t: "Refuse politely", go(s2) { s2.realm.houses[h].op = clamp(s2.realm.houses[h].op - 6, -100, 100); return `House ${HN(h)} −6.`; } }]; } });
const DEBT = s => s.dep && s.dep.ledger.find(e => e.id === +arg(s) && e.kind === "debt" && !e.used);
ev({ id: "debt_called", valid: s => !!(DEBT(s) && houseOk(s, DEBT(s).house)), title: s => `House ${HN(DEBT(s).house)} calls in a debt`,
  text: s => `${C.HOUSES[DEBT(s).house].head} reminds you: ${DEBT(s).desc.replace(/^House \w+ /, "they ")} Now they need ${pick(s, ["gold for a wedding", "your voice at the King's court", "men to escort a bride", "silver to pay their own debts"])}.`,
  choices: s => { const e = DEBT(s), h = e.house; return [{ t: "Honour it", hint: "300 gold.", req: s2 => s2.gold < 300 ? "Not enough gold." : null, go(s2) { s2.gold -= 300; e.used = 1; s2.realm.houses[h].op = clamp(s2.realm.houses[h].op + 8, -100, 100); s2.renown += 2; return `You pay. House ${HN(h)} +8, and word gets around that you pay your debts.`; } },
    { t: "Refuse", go(s2) { e.used = 1; s2.realm.houses[h].op = clamp(s2.realm.houses[h].op - 20, -100, 100); for (const k in C.HOUSES) if (k !== h && s2.realm.houses[k]) s2.realm.houses[k].op = clamp(s2.realm.houses[k].op - 3, -100, 100); return `House ${HN(h)} −20, and every other house hears you don't pay what you owe (−3).`; } }]; } });
ev({ id: "faction_ultimatum", valid: s => !!(FA(s) && LORD(s, FA(s).leader)), title: s => `${cap(C.FACTIONS[FA(s).kind].name)} comes to you`,
  text: s => { const F = FA(s), L = LORD(s, F.leader), M = F.members.filter(x => x !== F.leader && LORD(s, x)); /* v7.10.1: one of them may have died since */ return `${L.name} comes into your hall${M.length ? ` with ${M.length} other lord${M.length > 1 ? "s" : ""} behind ${him(L)}: ${M.map(x => LORD(s, x).name).join(", ")}` : ""}. Their demand: ${BL.factionDemand(s, F)} Together they hold about ${fmt(F.members.reduce((a, id) => a + s.realm.hold[id].levy, 0))} levies.`; },
  choices: s => { const F = FA(s), L = LORD(s, F.leader), sec = BL.lordSecrets(s).find(e => F.members.includes(e.hold)); return [
    { t: "Give them what they want", go(s2) { grantFaction(s2, F); return `It's done. ${L.name} and ${his(L)} friends go home satisfied, for now. +15 opinion with each of them.`; } },
    { t: `Arrest ${L.name}`, hint: "Cunning and your Marshal. If it fails, they rise.", go(s2, h) {
        const p = clamp(0.3 + s2.hero.stats.cunning * 0.02 + BL.seatWork(s2, "marshal") * 0.03 + (s2.title >= 6 ? 0.1 : 0), 0.1, 0.85);
        if (h.chance(s2, p)) { const id = F.leader; BL.addPrisoner(s2, { name: L.name, sex: L.sex, kind: "lord", val: 120 }, L); s2.realm.hold[id].lord = Object.assign(BL.anew(L), { name: BL.unlike(s2, `${L.sex === "f" ? "Lord" : "Lady"} ${pick(s2, C.NAMES[L.sex === "f" ? "m" : "f"])} ${L.house}`, L.sex === "f" ? "m" : "f"), sex: L.sex === "f" ? "m" : "f", op: 45, grudge: 0, agenda: null, traits: L.traits.filter(t => t !== "ambitious") });
          s2.dep.factions = s2.dep.factions.filter(x => x !== F); for (const id2 of F.members) if (id2 !== id && LORD(s2, id2)) LORD(s2, id2).op = clamp(LORD(s2, id2).op - 5, 0, 100);
          chron(s2, `Arrested ${L.name}, who led ${C.FACTIONS[F.kind].name}.`, true); return `Your guards take ${L.name} at the door. The rest scatter. ${cap(his(L))} kin holds ${hm(id)} now, and kneels quickly.`; }
        const rose = breakFaction(s2, F, true); return `${L.name} sees it coming and gets out. ${rose.length ? `${rose.join(", ")} rise against you.` : ""}`; } },
    ...(sec ? [{ t: `Remind ${LORD(s, sec.hold).name} of a secret`, hint: "From your ledger. It breaks the faction.", go(s2) { sec.used = 1; const L2 = LORD(s2, sec.hold); s2.dep.factions = s2.dep.factions.filter(x => x !== F); for (const id of F.members) { const M = LORD(s2, id); if (M) M.op = clamp(M.op + (id === sec.hold ? -10 : 0), 0, 100); } return `A quiet word with ${L2.name} before the hall fills. When ${L.name} speaks, ${L2.name} speaks against ${him(L)}, and the rest lose their nerve.`; } }] : []),
    { t: "Refuse", hint: "They may rise.", go(s2) { const rose = breakFaction(s2, F, true); return rose.length ? `You send them away. Within the month ${rose.join(", ")} call up their men.` : "You send them away. They go, angry, and nothing comes of it yet."; } }]; } });
ev({ id: "council_feud", valid: s => !!(s.court && s.court.seats[arg(s, 0)] && s.court.seats[arg(s, 1)]) && ![0, 1].some(i => BL.absent(s.court.seats[arg(s, i)])), title: "Your council at each other's throats",
  text: s => { const a = s.court.seats[arg(s, 0)], b = s.court.seats[arg(s, 1)]; return `Your ${BL.seatName(s, arg(s, 0))}, ${a.name}, and your ${BL.seatName(s, arg(s, 1))}, ${b.name}, have stopped speaking, except to accuse each other. ${(BL.feudWhy && BL.feudWhy(s, a, b)) || pick(s, ["It began over the accounts.", "It began over a seat at table.", "Something about a horse, and then about everything."])} The whole court is taking sides.`; },
  choices: s => { const a = s.court.seats[arg(s, 0)], b = s.court.seats[arg(s, 1)]; const side = (w, l) => (s2) => { w.op = clamp(w.op + 8, 0, 100); l.op = clamp(l.op - 18, 0, 100); s2.dep.st.feuds++; return `You side with ${w.name}. ${l.name} bows stiffly${l.traits.includes("ambitious") && l.op < 35 ? `, and you hear later ${he(l)}'s been writing letters` : ""}.`; };
    return [{ t: `Side with ${a.name}`, go: side(a, b) }, { t: `Side with ${b.name}`, go: side(b, a) },
      { t: "Knock their heads together", hint: "Presence.", go(s2, h) { s2.dep.st.feuds++; if (h.chance(s2, 0.3 + s2.hero.stats.presence * 0.025)) { a.op = clamp(a.op + 4, 0, 100); b.op = clamp(b.op + 4, 0, 100); return "You make them shake hands in front of the whole court. Somehow, it holds."; } a.op -= 6; b.op -= 6; return "They shake hands and go on hating each other. Now they both resent you too."; } }]; } });
const WW = s => BL.wallById(s, +arg(s));
// v8.2.1: they come alone, they say it, and they stay. Asked to go (nothing left between you, or never once asked what they thought), it's yours to say
const redN = s => arg(s, 1) === "n", redGo = s => { const w = WW(s); return redN(s) || w.bond < COLD; }, redOut = s2 => { const w = WW(s2); BL.wallLeaves(s2, w, "released"); (s2.dep.fell = s2.dep.fell || []).push(w.id); chron(s2, `Released ${w.name} from the Pillars, at ${his(w)} own asking.`, true); return w; };
ev({ id: "wall_redline", valid: s => !!WW(s), title: s => redGo(s) ? `${WW(s).name} asks to be let go` : `${WW(s).name} comes to you alone`,
  text: s => { const w = WW(s), H = cap(he(w)), d = s.dep && s.dep.foul;
    if (redN(s)) return BL.voice(s, "wall_redline", [`${w.name} has waited for the hall to empty. "I've stood behind that chair for ${Math.max(2, Math.floor((s.turn - w.since) / 4))} years," ${he(w)} says, "and you've never once turned round and asked me what I thought." ${H} isn't angry. "I swore for life. I'm asking if you'd let me off."`,
      `"I don't say it'd have been worth much," says ${w.name}, "what I think. I'd have liked to be asked." ${H} has the cloak over ${his(w)} arm, folded. "I won't go without your word. So I'm asking for it."`]);
    const say1 = d ? BL.voice(s, "wall_redline", [`"You ${d}," ${he(w)} says. ${H} doesn't raise ${his(w)} voice. "I wanted to say it to you once, out loud. I didn't think anybody else was going to."`,
        `${H} shuts the door first. "You ${d}." ${H} waits a little, in case you're going to say it wasn't so. "I've been trying all week to find a way of putting that where it sounds better."`,
        `"They say you find out about people when nobody can stop them," ${he(w)} says. "You ${d}. So that's me told."`])
      : BL.voice(s, "wall_redline", [`"You know what I've come about," ${he(w)} says. "So does everybody at the well."`, `It takes ${him(w)} some time to begin. "I stand behind you," ${he(w)} says. "All day. I can see their faces, you know. You can't."`, `"I've been trying to think how I'd put it to my mother," ${he(w)} says. "What it is we've been doing. I can't."`]);
    return `${w.name} asks to speak to you alone. ${say1} ${redGo(s) ? `${H}'s brought the cloak, folded. "I swore for life, and I'll keep it if you hold me to it. I'm asking you not to."` : BL.voice(s, "wall_redline", [`${H} puts ${his(w)} hand on the door. "I swore for life. So I'll be outside your door tonight, the same as always. I won't be whistling, that's all."`, `${H} gets as far as the stairs, and comes back. "I'm not going anywhere," ${he(w)} says. "I only want you to know there's somebody in the house who thinks so."`, `${H} looks at the floor, and then at you. "That's it. I'm on at midnight."`])}`; },
  choices: s => { const w = WW(s), go = redGo(s), H = cap(he(w)), p = clamp(0.35 + s.hero.stats.presence * 0.025, 0.1, 0.95), b = n => { w.bond = clamp(w.bond + n, 0, 100); }, out = { t: "Release them, with your thanks", hint: `${H} goes home. No grudge${w.knows ? ", and your secret goes no further" : ""}.`, go(s2) { const q = redOut(s2); return `${q.name} puts the cloak on the back of your chair, and straightens it. "Thank you," ${he(q)} says, and means it, which is worse.${q.knows ? ` At the door ${he(q)} says, "I never saw anything. I'll be saying so when I'm ninety."` : ""} The seat stands empty.`; } }, no = { t: "No. An oath is an oath", hint: `${H} stays, and keeps it. Bond −5.`, go() { b(-5); return `"Then it is," says ${w.name}. ${H} puts the cloak back on in front of you, and does up every button. ${H}'s at the door at midnight, looking straight ahead.`; } };
    if (redN(s)) return [{ t: "Ask now, and listen", hint: "Bond +12.", go() { b(12); return `It takes until the candles have gone, and some of it's about you. ${w.name} was right about the horses, it turns out, and about two of your friends. ${H} takes the cloak away again without either of you mentioning it.`; } }, out, no];
    return [{ t: "Say it was wrong", hint: "Bond +8.", go() { b(8); return `You say so. It's a short word, and ${w.name} looks as if ${he(w)}'d come ready for a longer one. "Well," ${he(w)} says. "That's something." ${H} stays where ${he(w)} is a moment, and then goes and stands ${his(w)} watch.`; } },
      { t: "Do something about it", hint: `200 gold to the temples, and barefoot. ${Math.round(p * 100)}% that ${he(w)} believes you: infamy −3, bond +15.`, req: s2 => s2.gold < 200 ? "Not enough gold." : null, go(s2, h) { s2.gold -= 200; if (h.chance(s2, p)) { b(15); const i0 = s2.infamy; s2.infamy = Math.max(0, i0 - 3); return `You pay for masses and walk barefoot to the temple. ${w.name} walks beside you, and carries your boots.${i0 > 0 ? " Infamy −3." : ""}`; } return `${w.name} walks behind you the whole way there and doesn't believe a word. ${H} doesn't say so. ${H}'s outside your door that night all the same.`; } },
      ...(go ? [out, no] : [{ t: "Tell them it had to be done", hint: `${H} stays. Bond −8.`, go() { b(-8); return `"Had to," says ${w.name}, the way you'd say the name of a town you didn't much like. ${H} bows, and it's a very good bow. "Will that be all?"`; } }])]; } });
const RV = s => BL.rivalById(s, arg(s));
ev({ id: "rival_back", valid: s => !!(RV(s) && !RV(s).done && !(RV(s).from === "council" && ofHouse(s, RV(s).name))), title: s => `${RV(s).name} is back`,
  text: s => { const r = RV(s), met = s.rn && s.rn.who && s.rn.who[r.name] != null, was = `${r.name}, who ${C.RIVAL_FROM[r.from] || "left"} ${(n => n < 1 ? "this year" : n === 1 ? "a year ago" : `${n} years ago`)(Math.round((s.turn - r.at) / 4))}${met ? " and has sat in a room with you since" : ""},`;
    return r.as === "sword" ? `${was} comes back with a company of sellswords at ${pick(s, ["Redford", "the Greywood", "the edge of your lands"])}, and a grudge. They're burning farms and waiting for you.` :
      r.as === "house" ? `${was} sits at the right hand of House ${HN(r.house)} now, and pours poison in their ear about you.` :
      r.as === "church" ? `${was} has taken the Church's grey and rides with the witchfinders. ${cap(he(r))} tells anyone who'll listen what ${he(r)} saw in your service.` :
      met ? `${r.name} is at your gate again, on foot, in the same coat. "I went away and thought about it," ${he(r)} says. "I'd sooner be in there with you than out here with me. Let me serve you again."` :
      [`${was} comes to your gate thinner and older, on foot, and kneels. "I was wrong," ${he(r)} says. "Let me serve you again."`,   // v6.0.0: they don't all come back with the same words
        `${was} has been in the yard since the morning. ${cap(he(r))} wouldn't give a name at the gate. The cook knew ${r.sex === "f" ? "her" : "him"}, and has been sending out soup. "I'm not asking for the old job," ${he(r)} says. "Any job."`,
        `${was} has written. It's a long letter, and there's a line through most of it. What's left says that ${he(r)}'d like to come home, and ${he(r)} has walked here behind the letter in case it was lost.`,
        `${was} is mending your gate. Nobody asked. "It always stuck," ${he(r)} says, and doesn't get up. "I used to say so at council. I said a lot of things at council."`][r.from === "council" || r.id % 4 !== 3 ? r.id % 4 : 0]; },
  choices: s => { const r = RV(s), done = () => { r.done = 1; s.dep.st.back++; };
    if (r.as === "sword") return [{ t: "Ride out and finish it", hint: s2 => BL.men(s2) ? "" : "Nobody will be with you.", go(s2, h) { done(); const n = Math.max(60, Math.round(BL.men(s2) * h.rf(s2, 0.35, 0.6))); h.battle(s2, { name: `${r.name}'s return`, place: "redford", att: "them", enemy: h.enemy(s2, "raiders", n), enemyName: `${r.name}'s sellswords`, chain: "event", intro: `${r.name} waits for you with ${fmt(n)} hired swords.` }); return "You ride out."; } },
      { t: "Pay them to go away", hint: "300 gold. They may come again.", req: s2 => s2.gold < 300 ? "Not enough gold." : null, go(s2) { s2.gold -= 300; r.back = s2.turn + ri(s2, 12, 24); r.grudge = Math.max(0, r.grudge - 20); return `${r.name}'s men take your gold. ${r.name} doesn't.`; } },
      { t: "Let them burn", hint: "About a fifth of your food, and your lords think less of you.", go(s2, h) { done(); const f = Math.round(s2.food * 0.2); s2.food -= f; for (const id of BL.sworn(s2)) LORD(s2, id).op = clamp(LORD(s2, id).op - 4, 0, 100); return `They burn what they can reach and ride off laughing. ${f ? `${fmt(f)} food lost. ` : ""}Your lords think less of you.`; } }];
    if (r.as === "house") return [{ t: "Send an envoy with your side of it", hint: "120 gold. House opinion.", req: s2 => s2.gold < 120 ? "Not enough gold." : null, go(s2, h) { done(); s2.gold -= 120; if (h.chance(s2, 0.55)) return `House ${HN(r.house)} hears you out. ${r.name}'s star falls.`; s2.realm.houses[r.house].op = clamp(s2.realm.houses[r.house].op - 15, -100, 100); return `They listen to ${r.name}, not you. House ${HN(r.house)} −15.`; } },
      { t: "Have them killed", hint: "If it's traced, it's war.", go(s2, h) { done(); if (h.chance(s2, 0.6)) { s2.infamy += 4; return `${r.name} falls down a stair in ${HN(r.house)}'s hall. Nobody says the word murder. Infamy +4.`; } s2.realm.houses[r.house].op = clamp(s2.realm.houses[r.house].op - 35, -100, 100); s2.infamy += 8; return `The killer is caught and talks. House ${HN(r.house)} −35. Infamy +8.`; } },
      { t: "Ignore it", go(s2) { done(); s2.realm.houses[r.house].op = clamp(s2.realm.houses[r.house].op - 12, -100, 100); return `House ${HN(r.house)} −12.`; } }];
    if (r.as === "church") return [{ t: "Discredit them", hint: "Cunning. 150 gold for witnesses.", req: s2 => s2.gold < 150 ? "Not enough gold." : null, go(s2, h) { done(); s2.gold -= 150; if (h.chance(s2, 0.35 + s2.hero.stats.cunning * 0.025)) return `Three witnesses swear ${r.name} was dismissed for theft. The witchfinders stop listening.`; return `It doesn't stick. ${h.gain(s2, { suspicion: 12 })}.`; } },
      { t: "Silence them", hint: "Murder a witchfinder. Infamy.", go(s2, h) { done(); s2.infamy += 6; if (h.chance(s2, 0.7)) { s2.hollow.skeleton++; return `${r.name} goes out one night and doesn't come back. Infamy +6.`; } return `${r.name} survives it, and now ${he(r)} has proof. ${h.gain(s2, { suspicion: 20 })}.`; } },
      { t: "Let them talk", hint: `Suspicion, about +${r.knows ? 15 : 6}.`, go(s2, h) { done(); return `Talk is talk. ${h.gain(s2, { suspicion: r.knows ? 15 : 6 })}.`; } }];
    const K0 = s.court, to = K0 && (r.from === "wall" || r.sword >= 3) ? "wall" : K0 && (r.from === "council" || r.seat) && BL.seatsFor(s).length ? "seat" : r.uid != null && r.skill && s.realm ? "officer" : "";
    return [{ t: "Take them back", hint: to === "wall" ? `Back among the Pillars (${C.SWEAR_COST} gold for the arms), or waiting at court for the next seat.` : to === "seat" ? "They'd wait at court for a chair on your council." : to ? "Among your veterans, ready to lead a company." : "Into your household.", go(s2, h) { done(); if (to) return `${r.name} won't fail you twice. ${BL.comesBack(s2, r, to)}`; return `${r.name} serves in your household again. ${h.gain(s2, { renown: 2 })}.`; } },
      { t: "Send them away", go(s2) { r.grudge += 20; r.back = s2.turn + ri(s2, 10, 20); r.as = null; return `${r.name} goes, and doesn't kneel again.`; } }]; } });

ev({ id: "feast_plot", valid: s => !!s.dep, title: s => ({ poison: "The cup", insult: "An insult at your table", whisper: "Whispers over the wine" })[arg(s)] || "At the feast",
  text: s => { const k = arg(s), F = s.dep.factions[0], who = F && LORD(s, F.leader) ? LORD(s, F.leader).name : "a guest nobody can name";
    return k === "poison" ? `Halfway through the night, your cupbearer goes white and won't meet your eye. The wine in your cup smells faintly of almonds.` :
      k === "insult" ? `${who} raises a cup "to the ${s.hero.sex === "f" ? "lady" : "lord"} who forgets ${s.hero.sex === "f" ? "her" : "his"} friends", loud enough for the whole hall. Nobody laughs. Everyone looks at you.` :
      `Your steward pulls you aside: ${who} has been going from table to table, talking low, and lords stop smiling when ${F && LORD(s, F.leader) ? LORD(s, F.leader).sex === "f" ? "she" : "he" : "they"} ${F && LORD(s, F.leader) ? "leaves" : "leave"} them.`; },
  choices: s => { const k = arg(s), F = s.dep.factions[0];
    if (k === "poison") return [{ t: "Swap the cups", hint: "Cunning. Find out who.", go(s2, h) { if (h.chance(s2, 0.4 + s2.hero.stats.cunning * 0.025)) { const w = F && LORD(s2, F.leader); if (w) { w.op = clamp(w.op - 15, 0, 100); s2.dep.ledger.push({ id: nid(s2), at: s2.turn, kind: "secret", hold: F.leader, desc: `${w.name} tried to poison you at your own feast.` }); return `The cupbearer breaks under questioning and names ${w.name}. You keep it to yourself, for now: it's in your ledger.`; } return "The cupbearer hangs himself before he can say who paid him. You live."; } return `You drink from the wrong cup after all. ${h.gain(s2, { hp: -Math.round(BL.maxHp(s2) * 0.45) })}. You live, barely.`; } },
      { t: "Refuse the wine and end the feast", go(s2) { for (const id of BL.sworn(s2)) LORD(s2, id).op = clamp(LORD(s2, id).op - 3, 0, 100); return "You set the cup down and send everyone home. The lords grumble; you're alive."; } }];
    if (k === "insult") return [{ t: "Answer with wit", hint: "Presence.", go(s2, h) { if (h.chance(s2, 0.3 + s2.hero.stats.presence * 0.03)) { s2.renown += 3; return "Your answer has the whole hall roaring, and the toast falls flat. Renown +3."; } for (const id of BL.sworn(s2)) LORD(s2, id).op = clamp(LORD(s2, id).op - 2, 0, 100); return "Your answer comes out wrong. The hall remembers the toast."; } },
      { t: "Have them thrown out", go(s2) { if (F) for (const id of F.members) if (LORD(s2, id)) LORD(s2, id).op = clamp(LORD(s2, id).op - 8, 0, 100); s2.renown += 1; return "Your guards drag them out. The rest of the hall goes very quiet, and very polite."; } },
      { t: "Laugh it off", go: () => "You raise your own cup to them. It costs you nothing, tonight." }];
    return [{ t: "Let your spymaster follow it", show: s2 => !!(s2.court && s2.court.seats.spymaster), go(s2) { if (F) F.known = 1; return F ? `By morning you know exactly who's in ${C.FACTIONS[F.kind].name}, and what they want.` : "It comes to nothing: old men grumbling."; } },
      { t: "Walk over and join the conversation", hint: "Presence. Wins some back.", go(s2, h) { if (F && h.chance(s2, 0.3 + s2.hero.stats.presence * 0.025)) { const M = F.members.filter(x => LORD(s2, x)); if (!M.length) return "They've gone home early, all of them."; const id = pick(s2, M); F.members = F.members.filter(x => x !== id || x === F.leader); LORD(s2, id).op = clamp(LORD(s2, id).op + 12, 0, 100); return `${LORD(s2, id).name} decides you're better company. One fewer in the faction.`; } return "They change the subject when you sit down, and smile too much."; } }]; } });
// v6.0.0: only for saves that were closed on it; the lists are in lists.js
ev({ id: "tourney_lists", valid: s => !!s.dep, title: "The lists",
  text: s => arg(s) === "plot" ? `Lances, banners and a crowd of thousands. As you arm for the joust, a squire you don't know is checking your saddle girth. ${BL.heir && BL.heir(s) ? "Your heir is riding too." : ""}` : "Lances, banners and a crowd of thousands. The heralds call for any lord who'll ride.",
  choices: s => [{ t: "Ride in the lists yourself", hint: "Three champions. Glory, or a broken neck.", req: s2 => s2.hero.hp < BL.maxHp(s2) * 0.5 ? "You're too hurt to ride." : null, go(s2, h) { if (arg(s2) === "plot" && !h.chance(s2, 0.4 + s2.hero.stats.cunning * 0.02)) { const d = Math.round(BL.maxHp(s2) * 0.35); s2.hero.hp = Math.max(1, s2.hero.hp - d); return `Your girth was cut. You go down in the first pass and the crowd screams. −${d} health. Nobody can find the squire.`; } h.fight(s2, "lists", 1.1, "The first champion lowers his lance. Blunted lances, mostly: a fall breaks bones, rarely necks.", "tourney_lists", { risk: 0.03 }); return ""; } },
    { t: "Watch from the stands", go(s2, h) { if (arg(s2) === "plot") { const k = BL.heir && BL.heir(s2); if (k && h.chance(s2, 0.5)) { k.love = Math.max(0, k.love - 0); return `A lance that should have been blunted wasn't. ${k.name} is carried off the field, and lives. Someone wanted it to look like an accident.`; } return "A knight dies in the melee: a sharp blade where there should have been a blunt one. It might have been meant for someone else."; } return `A good tourney. ${h.gain(s2, { renown: 2 })}.`; } }],
  after: (s, h, r) => r === "won" ? `You unhorse all three. The crowd chants your name. ${h.gain(s, { renown: 8, gold: 150 })}.${BL.knightDeed ? BL.knightDeed(s, 3, "tourney") || "" : ""}` : `You're unhorsed, and the crowd groans. ${h.gain(s, { hp: -8 })}.` });
ev({ id: "hunt_accident", valid: s => !!LORD(s, arg(s)), title: "An accident in the woods",
  text: s => `Deep in the woods, ${LORD(s, arg(s)).name} rides ahead of the hunt with only your huntsman beside ${him(LORD(s, arg(s)))}. It would be easy.`,
  choices: s => [{ t: "Let it happen", hint: "Murder. If anyone suspects, every lord fears you.", go(s2, h) { const id = arg(s2), L = LORD(s2, id), heirN = BL.unlike(s2, `${L.sex === "f" ? "Lord" : "Lady"} ${pick(s2, C.NAMES[L.sex === "f" ? "m" : "f"])} ${L.house}`, L.sex === "f" ? "m" : "f");
      s2.realm.hold[id].lord = Object.assign(BL.anew(L), { name: heirN, sex: L.sex === "f" ? "m" : "f", op: 40, grudge: 0, agenda: null, born: s2.year - 20, die: 62 }); s2.dep.factions.forEach(F => { F.members = F.members.filter(x => x !== id); }); chron(s2, `${L.name} died in a hunting accident.`);
      if (h.chance(s2, 0.3)) { s2.infamy += 8; for (const x of BL.sworn(s2)) LORD(s2, x).op = clamp(LORD(s2, x).op - 8, 0, 100); return `${L.name} is found under ${his(L)} horse. But a groom saw your huntsman. Whispers everywhere: −8 with every lord, infamy +8.`; }
      return `${L.name} is found under ${his(L)} horse, neck broken. A terrible accident. ${heirN} inherits, young and eager to please.`; } },
    { t: "Call them back", go: () => "You shout, and they wait for the rest of the hunt. Some other day, or never." }] });
ev({ id: "hunt_arrow", valid: s => !!s.dep, title: "An arrow from the trees",
  text: "Something hums past your ear and thuds into the tree behind you: a black-fletched arrow, from nowhere. Your guest is staring at you, white-faced.",
  choices: [{ t: "Ride the archer down", hint: "Agility.", go(s, h) { if (h.chance(s, 0.35 + s.hero.stats.agility * 0.025)) { const F = s.dep.factions[0]; return F && LORD(s, F.leader) ? `You catch him in a gully. Before he dies he names ${LORD(s, F.leader).name}. You'll remember.` : "You catch him in a gully. He dies without a name, but with foreign silver in his purse."; } const d = Math.round(BL.maxHp(s) * 0.2); s.hero.hp = Math.max(1, s.hero.hp - d); return `The second arrow takes you in the shoulder. −${d} health. He gets away.`; } },
    { t: "Get down and get home", go: () => "You ride home with shields on every side. The hunt is over." }] });
ev({ id: "hunt_boar", valid: s => !!s.dep, title: "The boar",
  text: "The hounds bay, and a boar the size of a pony comes crashing out of the bracken, straight at you.",
  choices: [{ t: "Take it on the spear", go(s, h) { h.fight(s, "boar", 1, "It comes at you, tusks first.", "hunt_boar"); return ""; } }, { t: "Let your huntsmen take it", go: () => "They kill it, and you get the tusks anyway." }],
  after: (s, h, r) => r === "won" ? `The boar dies on your spear. Your guest won't stop talking about it. ${h.gain(s, { renown: 3 })}.` : `It gores your horse and you go down hard. ${h.gain(s, { hp: -10 })}.` });
ev({ id: "guild_demand", valid: s => !!(s.dep && s.dep.guilds[arg(s)]), title: s => `The ${C.GUILDS[s.dep.guilds[arg(s)]].name.toLowerCase()} of ${hm(arg(s))}`,
  text: s => `The masters of the ${C.GUILDS[s.dep.guilds[arg(s)]].name.toLowerCase()} come to you in their best robes. They want ${pick(s, ["a monopoly on the river trade", "their dues halved", "the right to try their own in their own court", "a seat at your table"])}. If not, they'll close their workshops.`,
  choices: s => [{ t: "Grant it", hint: `${Math.min(150, s.gold)} gold in lost dues, once, and the workshops stay open.`, go(s2) { s2.gold = Math.max(0, s2.gold - 150); return "They thank you and go back to work, richer."; } },
    { t: "Refuse", go(s2) { s2.dep.strike = arg(s2); return `${hm(arg(s2))}'s workshops close for a season. No rents from it this time.`; } },
    { t: "Revoke their charter", go(s2) { delete s2.dep.guilds[arg(s2)]; return "You take back the charter. They'll remember."; } }] });
const LOAN = s => s.dep.loans.find(l => l.id === +arg(s));
ev({ id: "bank_default", valid: s => !!LOAN(s), title: s => `${cap(C.BANK.name)}'s factor`,
  text: s => `A thin man in black from ${C.BANK.from} arrives with a ledger. ${cap(C.BANK.name)} wants its ${fmt(LOAN(s).owed)} gold, now. You have ${fmt(s.gold)}.`,
  choices: s => [{ t: "Pay what you have, and ask for time", hint: "Your credit suffers.", go(s2) { const l = LOAN(s2), p = Math.min(s2.gold, l.owed); s2.gold -= p; l.owed -= p; l.due = s2.turn + 4; s2.dep.credit = clamp(s2.dep.credit - 15, 0, 100); if (l.owed <= 0) s2.dep.loans = s2.dep.loans.filter(x => x !== l); return `They take ${fmt(p)} gold and give you a year for the rest, at the same interest.`; } },
    { t: "Pledge a holding's rents", show: s2 => BL.direct(s2).length > 1, hint: "Two years of one holding's rents go to them.", go(s2) { const l = LOAN(s2); s2.dep.loans = s2.dep.loans.filter(x => x !== l); const id = BL.direct(s2).slice(-1)[0]; s2.dep.pledged = { id, until: s2.turn + 8 }; s2.dep.credit = clamp(s2.dep.credit - 8, 0, 100); return `${hm(id)}'s rents go across the sea for two years. The debt is paid.`; } },
    { t: "Refuse to pay", hint: "They'll lend to your enemies instead.", go(s2) { const l = LOAN(s2); s2.dep.loans = s2.dep.loans.filter(x => x !== l); s2.dep.credit = 0; s2.dep.defaults++; const foes = Object.keys(C.HOUSES).filter(h => houseFree(s2, h) && s2.realm.houses[h].op < 20); for (const h of foes) s2.realm.houses[h].op = clamp(s2.realm.houses[h].op - 10, -100, 100); chron(s2, `Defaulted on a debt to ${C.BANK.name}.`, true); return `The factor writes one line in his ledger and leaves. Soon every house that hates you has new money. They like you even less (−10).`; } }] });
const WI = s => BL.witchById(s, arg(s));
ev({ id: "witch_found", news: 1, valid: s => !!(WI(s) && WI(s).status === "free"), title: "Another witch",
  text: s => { const w = WI(s); return `Word comes of ${w.name}, near ${hm(w.where)}: ${w.art === "bones" ? "graves found empty and a light in the old barrow" : w.art === "fire" ? "a barn that burned with no spark, and a woman who walked out of it" : w.art === "mind" ? "a village that does whatever one old woman says" : "cattle bled white in the fields"}. ${s.origin ? `Someone with ${C.WITCH_ARTS[w.art]}, like you, or near enough.` : "The Church will want to know."}`; },
  choices: s => [{ t: "Remember it", go: () => "You'll deal with it when you choose." }] });
ev({ id: "witch_meet", valid: s => !!(WI(s) && WI(s).status === "free"), title: s => WI(s).name,
  text: s => { const w = WI(s), He = cap(he(w)); return `${BL.voice(s, "witch_meet", [`You find ${w.name} where the rumours said.`, `There's a path, and it's been swept. ${w.name} is at the end of it, with the broom.`, `Your horse won't go any nearer. So you walk, and ${w.name} watches you do it, all the way, from the step.`, `There are two cups out. ${w.name} has got the other one.`, `You'd been told a hut. It's quite a nice house. ${w.name} is up a ladder, seeing to the thatch, and doesn't come down at once.`])} ${w.att >= 10 ? `${cap(he(w))} isn't afraid of you. ${BL.voice(s, "witch_meet", ['"I wondered when you\'d come."', '"Wipe your feet."', '"You\'re thinner than they said."'])}` : w.att <= -20 ? `${cap(he(w))} knows what you are, and hates you for being stronger.` : `${cap(he(w))} watches you like a cat watches a dog.`} ${cap(his(w))} art is ${C.WITCH_ARTS[w.art]}.`; },
  choices: s => { const w = WI(s); return [
    { t: "Make an ally of them", hint: s.origin ? "Presence. They could teach you." : "Presence.", go(s2, h) { if (h.chance(s2, clamp(0.3 + w.att / 100 + s2.hero.stats.presence * 0.02, 0.05, 0.9))) { w.status = "ally"; w.att = 50; let t = `${w.name} agrees to stand with you.`; if (s2.origin) { if (w.art === "fire" && s2.hero.fire < 0 && BL.unlockFire) { BL.unlockFire(s2, w.name); t += " And teaches you Fire."; } else if (w.art === "mind" && s2.hero.mind < 0 && BL.unlockMind) { BL.unlockMind(s2, w.name); t += " And opens the Mind to you."; } else { h.gain(s2, { lore: 1 }); t += " And shares old pages. Lore +1."; } } s2.dep.allyWitch = (s2.dep.allyWitch || 0) + 1; return t; } w.att -= 15; return `${w.name} laughs at you and is gone by morning.`; } },
    { t: "Take them captive", hint: "A fight. Captives can be questioned.", go(s2, h) { h.fight(s2, "wight", 0.6 + w.power * 0.15, `${w.name} stops pretending to be an old ${w.sex === "f" ? "woman" : "man"}.`, "witch_meet", { as: w.name }); s2.dep.witchFight = w.id; return ""; } },
    { t: "Denounce them to the Church", hint: "The Church loves you for it. They may name you on the pyre.", go(s2, h) { w.status = "dead"; if (s2.crown) s2.crown.church.op = clamp(s2.crown.church.op + 12, -100, 100); s2.suspicion = Math.max(0, s2.suspicion - 8); if (w.knowsYou && h.chance(s2, 0.4)) return `They burn ${w.name} at the crossroads. From the fire, ${he(w)} screams your name. ${h.gain(s2, { suspicion: 18 })}.`; return `They burn ${w.name} at the crossroads. The Church thanks you. Suspicion −8.`; } },
    { t: "Leave them be", go: () => "You leave. Live and let live, for now." }]; },
  after: (s, h, r) => { const w = BL.witchById(s, s.dep.witchFight); if (!w) return ""; if (r === "won") { w.status = "captive"; BL.addPrisoner(s, { name: w.name, sex: w.sex, kind: "witch", val: 0 }); if (s.origin) h.gain(s, { lore: 1 }); return `${w.name} is in your cells, in iron.${s.origin ? " What they know is yours: lore +1." : ""}`; } w.att -= 30; return `${w.name} gets away, and won't forget.`; } });
ev({ id: "cult_found", valid: s => !!(s.dep && s.dep.cult), title: C.CULT.name.replace(/^the /, "The "),
  text: `Your people find a cellar under a chapel in Harrowgate, painted grey from floor to ceiling, and forty people in it singing to the north. ${C.CULT.desc} They're in every town now.`,
  choices: [{ t: "Root them out", hint: "Root them out as your season's action from now on.", go: () => "You'll hunt them. They'll fight back in their way." },
    { t: "Let the Church deal with it", go(s, h) { if (s.crown) s.crown.church.op = clamp(s.crown.church.op + 5, -100, 100); s.dep.cult.str = Math.max(0, s.dep.cult.str - 6); return "The Hierarch sends witchfinders, who find some of them, and look at everyone else too."; } }] });

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
