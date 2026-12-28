/* Bloodline v0.2a: the realm. Great houses, holdings, sworn lords, war and sieges, campaigns, garrisons, captains,
   the night identity and covering your tracks. Extends the engine (engine.js) through BL._ internals and hooks. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C;
const X = BL._;
const { rnd, ri, rf, chance, pick, wpick, gauss, clamp, sig, fmt, has, gain, say, sys, chron, cap, push, pop, settle } = X;
root.BLR = 1;
// every holding is a place a battle can happen
for (const id in C.HOLDINGS) if (!C.PLACES["h:" + id]) { const H = C.HOLDINGS[id]; C.PLACES["h:" + id] = { name: H.name, kind: C.KIND_NAMES[H.kind], terrain: H.terrain, desc: "" }; }

/* ================= setup ================= */
// v1.1.3 (Renzio): fewer repeated names. A new lord's first name is one no living lord or house head already has, where it can be.
const firstOf = n => BL.given(n || "");
BL.freshFirst = function (s, sex) {
  const used = new Set([firstOf(s.hero && s.hero.name)]);
  if (s.realm) for (const id in s.realm.hold) { const L = s.realm.hold[id].lord; if (L) used.add(firstOf(L.name)); }
  for (const h in C.HOUSES) used.add(firstOf(C.HOUSES[h].head));
  for (const id in C.HOLDINGS) if (C.HOLDINGS[id].lord) used.add(firstOf(C.HOLDINGS[id].lord));
  const pool = C.NAMES[sex].filter(n => !used.has(n)); return pick(s, pool.length ? pool : C.NAMES[sex]);
};
function genLord(s, hid, H) {
  const sex = H.lord ? (/^Lady /.test(H.lord) ? "f" : "m") : (chance(s, 0.25) ? "f" : "m");
  let name = H.lord || `${sex === "f" ? "Lady" : "Lord"} ${BL.freshFirst(s, sex)} ${H.minor || pick(s, C.MINOR_SURNAMES)}`;
  if (s.realm && s.realm.hold[hid]) name = BL.unlike(s, name, sex);   // v7.0.0: the first lord of a keep may live somewhere else by now, or be dead
  const T = Object.keys(C.LORD_TRAITS), traits = H.traits ? H.traits.slice() : [];
  while (!H.traits && traits.length < (chance(s, 0.6) ? 1 : 2)) { const t = pick(s, T); if (!traits.includes(t)) traits.push(t); }
  return { name, sex, traits, gen: clamp(ri(s, 1, 4) + (traits.includes("able") ? 2 : 0), 1, 7), op: ri(s, 25, 45), opL: ri(s, 45, 80),
    house: H.minor || name.split(" ").slice(-1)[0], banner: H.banner || null };
}
BL.initRealm = function (s) {
  const R = { houses: {}, hold: {}, liege: null, campaigns: [], threats: [], aiwars: [], news: [], standouts: [], knights: [], next: 1 };
  for (const h in C.HOUSES) R.houses[h] = { op: 0, war: 0, weary: 0, truce: 0 };
  s.realm = R;   // v1.1.3: set early so each new lord's name can avoid the ones already given
  for (const id in C.HOLDINGS) {
    const H = C.HOLDINGS[id]; if (H.cut) continue;
    R.hold[id] = { liege: H.liege, lord: H.seat ? null : (id === BL.start(s).grant ? null : genLord(s, id, H)), levy: H.levy, gar: 0, cast: null, haunt: 0, trouble: null, fled: 0 };
  }
  s.realm = R;
  s.night = s.night || { unlocked: 0, name: "", legend: 0, trail: 0, creed: 0, fatigue: 0, last: null, plan: null, deeds: 0 };
  s.siege = s.siege || null;
  if (BL.initCrown) BL.initCrown(s);
};
BL.migrate = function (s) {
  const noRealm=!s.realm;
  if (noRealm) BL.initRealm(s);
  try { if (BL.settleWars) BL.settleWars(s); } catch (e) { /* never breaks a load */ }   // v3.2.7
  if (!s.night) s.night = { unlocked: 0, name: "", legend: 0, trail: 0, creed: 0, fatigue: 0, last: null, plan: null, deeds: 0 };
  for (const c of s.companies) if (!BL.beastCo(c) && !c.raise && (c.captain ? c.captain.skill == null : !BL.ownCo(c))) { const old = c.captain; c.captain = BL.newCaptain(s); if (old && old.name) { c.captain.name = old.name; c.captain.sex = old.sex; BL.carry(old, c.captain); } }
  // holdings added in later versions (v0.7.7: ten more sworn lords): they swear to whoever holds their province's seat
  for (const id in C.HOLDINGS) if (!s.realm.hold[id] && !C.HOLDINGS[id].cut) {
    const H = C.HOLDINGS[id], seat = C.PROVINCES[H.prov] && s.realm.hold[C.PROVINCES[H.prov].seat];
    s.realm.hold[id] = { liege: seat ? seat.liege : H.liege, lord: genLord(s, id, H), levy: H.levy, gar: 0, cast: null, haunt: 0, trouble: null, fled: 0 };
  }
  // Only backfill a grant when introducing the realm. Lost land stays lost on reload.
  if (noRealm && s.title >= 4 && s.realm.hold[BL.start(s).grant].liege !== "you") BL.onLord(s);
  if (BL.initCrown) BL.initCrown(s);
  BL.syncDK(s);
  s.v = BL.SAVE_V; s.ver = BL.VERSION;
};
// Becoming a lord: the start region's lordless keep (Ashford in Kessmoor) is yours. How you got it decides who loves you.
BL.onLord = function (s) {
  const R = s.realm; if (!R) return; const K = BL.start(s), eh = R.hold[K.enemy] && R.hold[K.enemy].liege;
  const A = R.hold[K.grant]; A.liege = "you"; A.lord = null; A.gar = Math.max(A.gar, 60); A.cast = A.cast || { kind: "knight", name: K.grant === "ashford" ? "Ser Wendel Ashe" : BL.unlike(s, `Ser ${pick(s, C.NAMES.m)} ${pick(s, C.MINOR_SURNAMES)}`, "m"), skill: 3, greedy: 0, bond: 40 };
  const patron = R.hold[K.patron].lord;
  if (s.flags.landWon === "service") { R.liege = K.house; R.houses[K.house].op = 25; if (patron) patron.op = 70; if (eh && R.houses[eh]) R.houses[eh].op = -15; if (R.hold[K.enemy].lord) R.hold[K.enemy].lord.op = 5; }
  else if (s.flags.landWon === "conquest") { R.liege = null; R.houses[K.house].op = -20; if (patron) patron.op = 5; }
  news(s, `${BL.heroName(s)} holds ${HD(K.grant).name}.`);
};

/* ================= queries ================= */
const HD = id => C.HOLDINGS[id];
BL.hold = (s, id) => s.realm.hold[id];
BL.isMine = (s, id) => s.realm.hold[id].liege === "you";
BL.direct = s => Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === "you" && !s.realm.hold[id].lord);
BL.sworn = s => Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === "you" && s.realm.hold[id].lord);
BL.mineAll = s => Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === "you");
BL.provOwner = (s, p) => s.realm.hold[C.PROVINCES[p].seat].liege;
BL.provincesHeld = s => Object.keys(C.PROVINCES).filter(p => BL.provOwner(s, p) === "you");
BL.houseStrength = (s, h) => Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === h).reduce((a, id) => a + s.realm.hold[id].levy, 0);
BL.houseHoldings = (s, h) => Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === h);
// Every end to hostilities retires the messengers, including forced peace and fealty.
BL.endWar = W => { if (W.why) W.last = Object.assign({}, W.why, { end: 1 }); delete W.why; W.war = 0; delete W.whiteFlag; delete W.book; };   // v6.0.0: why it began is kept
BL.atWar = s => Object.keys(s.realm.houses).filter(h => s.realm.houses[h].war);
// v3.2.7 (Renzio: "the war with House Vael is still there though I took their seat"): a house with no keeps or no swords left
// can't fight on. Its war ends at once (after a seat falls, each season, and on load), its head still yours to judge.
BL.settleWars = function (s) {
  if (!s.realm) return [];
  const out = [];
  for (const h of BL.atWar(s)) { if (C.HOUSES[h] && C.HOUSES[h].crown) continue; if (BL.houseHoldings(s, h).length && BL.houseStrength(s, h) > 0) continue;
    const W = s.realm.houses[h]; BL.endWar(W); W.weary = 0; W.truce = s.turn + 12; out.push(h);
    say(s, `House ${C.HOUSES[h].name} has nothing left to fight with. The war is over.`); chron(s, `The war with House ${C.HOUSES[h].name} ended: they had nothing left to fight with.`); }
  return out;
};
BL.lordName = (s, id) => { const r = s.realm.hold[id]; if (r.lord) return r.lord.name; if (r.liege === "you") return BL.heroName(s); const H = C.HOUSES[r.liege]; return H ? H.head : "no one"; };
BL.ownerName = (s, id) => { const l = s.realm.hold[id].liege; return l === "you" ? `House ${s.house ? s.house.name : BL.heroName(s)}` : `House ${C.HOUSES[l].name}`; };
/* v2.1.1 (2.0 plan: tiers you can feel): a sworn lord's opinion is four tiers, and each tier is what it does.
   The banners (BL.muster), tribute, turning in battle and trading keeps all step at these same lines. */
C.OP_TIERS = [
  { at: 80, name: "True friend", cls: "good", does: "Brings every man, never turns, and never quarrels with you." },   // v8.1.0: one scale for everybody (friends.js)
  { at: 60, name: "Close", cls: "good", does: "Brings every man and never turns in battle. Would sell or trade their keep." },
  { at: 40, name: "Warm", cls: "", does: "Brings half their men and pays tribute. Rarely turns in battle (1 in 14)." },
  { at: 25, name: "Wary", cls: "warn", does: "Comes only for pay, still pays tribute, may turn in battle (1 in 4)." },
  { at: 15, name: "Cold", cls: "bad", does: "Refuses your call and pays nothing." },
  { at: -999, name: "Hostile", cls: "bad", does: "Refuses your call, pays nothing, and may rise against you." }];
BL.opTierOf = op => C.OP_TIERS.find(t => op >= t.at);
BL.opTier = op => BL.opTierOf(op).name;
BL.lordTitle = s => {
  const lady = s.hero.sex === "f";
  if (s.title >= 6) return `${lady ? "Queen" : "King"} of ${C.KINGDOM.name}`;
  if (s.title >= 5) { const p = BL.provincesHeld(s)[0]; return `High ${lady ? "Lady" : "Lord"} of ${p ? C.PROVINCES[p].short : BL.start(s).short}`; }
  const d = BL.direct(s).sort((a, b) => HD(b).levy - HD(a).levy)[0] || BL.mineAll(s).sort((a, b) => HD(b).levy - HD(a).levy)[0];
  return d ? `${lady ? "Lady" : "Lord"} of ${HD(d).name.replace(/^the /, "the ")}` : `Landless ${lady ? "lady" : "lord"}`;
};
function news(s, t) { s.realm.news.unshift(`${BL.date(s)}: ${t}`); if (s.realm.news.length > 14) s.realm.news.pop(); }
BL.news = news;
function hm(id) { return HD(id).name.replace(/^the /, "The "); }
const bond = (k, n) => { if (k) k.bond = clamp((k.bond || 0) + n * (k.traits && k.traits.includes("loyal") && n > 0 ? 1.5 : 1), 0, 100); };
BL.bondTier = b => { let t = C.BOND_TIERS[0]; for (const x of C.BOND_TIERS) if (b >= x.at) t = x; return t.name; };

/* ================= income, levies, opinions (each season) ================= */
BL.holdingGold = (s, id) => { const H = HD(id), r = s.realm.hold[id]; const base = H.gold || Math.round(H.levy * (H.kind === "town" || H.kind === "city" ? 0.4 : 0.3)); return Math.round(base * Math.sqrt(clamp(r.levy / H.levy, 0.2, 1)) * (r.trouble ? 1 - C.TROUBLES[r.trouble.kind].cut : 1) * (BL.goldMult ? BL.goldMult(s, id) : 1)); };
/* v2.1.0: the same sum as holdingGold, spelled out: base x levies x trouble x every named rent factor */
BL.rentBreak = (s, id) => { const H = HD(id), r = s.realm.hold[id]; const base = H.gold || Math.round(H.levy * (H.kind === "town" || H.kind === "city" ? 0.4 : 0.3));
  const rows = [{ key: "levy", name: "Its people (levies " + Math.round(clamp(r.levy / H.levy, 0.2, 1) * 100) + "% of full)", x: Math.sqrt(clamp(r.levy / H.levy, 0.2, 1)) }];
  if (r.trouble) rows.push({ key: "trouble", name: "Trouble: " + (C.TROUBLES[r.trouble.kind].name || r.trouble.kind), x: 1 - C.TROUBLES[r.trouble.kind].cut });
  return { base, rows: rows.concat(BL.rentParts ? BL.rentParts(s, id) : []), total: BL.holdingGold(s, id) }; };
BL.holdingFood = (s, id) => { const H = HD(id); return Math.round((H.food || H.levy * 0.04) * (s.realm.hold[id].trouble ? 0.75 : 1) * (BL.foodMult ? BL.foodMult(s, id) : 1)); };
BL.garrisonWages = s => BL.direct(s).reduce((a, id) => a + s.realm.hold[id].gar * 0.6 + (s.realm.hold[id].cast && s.realm.hold[id].cast.kind === "knight" ? 10 : 0), 0);
BL.realmIncome = s => {
  let gold = 0, food = 0;
  for (const id of BL.direct(s)) { gold += BL.holdingGold(s, id); food += BL.holdingFood(s, id); }
  for (const id of BL.sworn(s)) if (s.realm.hold[id].lord.op >= 25) gold += Math.round(BL.holdingGold(s, id) * 0.12);
  const N = s.night; if (N && N.legend >= 35 && N.creed >= 30) gold *= 1.05;
  if (N && N.boost) gold *= 1.15;
  return { gold: Math.round(gold), food: Math.round(food), wages: Math.round(BL.garrisonWages(s)) };
};
BL.realmSeason = function (s) {
  const R = s.realm;
  if (s.title >= 4) {
    const I = BL.realmIncome(s);
    say(s, `Rents and dues from your lands: ${gain(s, { gold: I.gold - I.wages, food: I.food }) || "nothing this season"}${I.wages ? ` (after ${fmt(I.wages)} for garrisons)` : ""}.`);
    if (s.night) s.night.boost = 0;
  }
  // greedy captains skim (you only notice once you know the trait)
  for (const c of s.companies) if (BL.ctr(c, "greedy")) s.gold = Math.max(0, s.gold - Math.round(c.men * 0.05));
  // levies grow back, lords drift
  for (const id in R.hold) {
    const r = R.hold[id], H = HD(id);
    r.levy = Math.min(H.levy, Math.round(r.levy + H.levy * 0.07));
    if (r.trouble) { r.trouble.men = BL.troubleGrown(id, r.trouble.men); if (r.liege === "you" && r.lord) r.lord.op -= 2; }
    if (r.lord && r.liege === "you") {
      const L = r.lord; let t = 48 + BL.lawOp(s, id) + Math.min(18, s.renown / 25) - Math.min(30, s.infamy / 3) + (L.traits.includes("loyal") ? 15 : 0) - (L.traits.includes("ambitious") ? 10 : 0) - (L.traits.includes("proud") ? 5 : 0);
      L.op = clamp(L.op + (t - L.op) * 0.08, 0, 100);
      if (L.kneeled) L.op -= BL.kneelSore(s, L);
      if (L.op < 15 && !r.trouble && !BL.quiet(s, L) && chance(s, L.kneeled ? 0.3 : 0.2)) (BL.lordMove || ((a, b) => BL.startTrouble(a, b, "rebel")))(s, id);   // v7.12.1: he rises if there's any hope in it, and does something cleverer if there isn't (feuds.js)
    }
  }
  // great houses drift toward neutral; wars wear them down
  BL.settleWars(s);   // v3.2.7
  for (const h in R.houses) {
    const X2 = R.houses[h]; X2.op = clamp(X2.op * 0.97 + (X2.war ? -0.5 : 0), -100, 100);
    if (X2.war) { X2.weary += BL.warWear ? BL.warWear(s, h) : 0.6; if (X2.weary >= 9 && chance(s, 0.3)) s.queue.push("peace_offer:" + h); }
    else X2.weary = Math.max(0, X2.weary - 0.5);
  }
  BL.quarrelSeason(s);   // v6.0.0: nobody marches on you for being big. They march about something (cause.js)
  troublesTick(s); aiWars(s); threatsTick(s); campaignsTick(s); captainsSeason(s);
  if (BL.crownSeason) BL.crownSeason(s);
  if (BL.courtSeason) BL.courtSeason(s);
  if (s.flags.bribeTalks && s.turn >= s.flags.bribeTalks) { s.flags.bribeTalks = 0; say(s, `A clerk you bribed got drunk and talked. ${gain(s, { suspicion: 12 })}.`); }
  if (s.deferRaise && s.origin) { const n = s.deferRaise; s.deferRaise = 0; push(s, X.raisePending(s, { bodies: n, champions: [], where: "dungeon", witnesses: 0 })); }
  if (s.siege) siegeSupply(s);
  // the night: trail cools when you stay in
  const N = s.night; if (N && N.unlocked) { if (!N.rode) { N.trail = Math.max(0, N.trail - 4); N.fatigue = Math.max(0, N.fatigue - 1); N.legend = Math.max(0, N.legend - 0.6); } N.rode = 0; if (N.trail >= 100) s.queue.unshift("unmasked"); }
};

/* ================= troubles in your lands ================= */
// v7.0.0: a band grows 8% a season, and used to do it for ever: a keep nobody had ridden to in sixty years had a trillion rebels in front of it, and no
// army could ever win it back. A place feeds three times the men it could raise (and never 20,000 more than that levy), and no more (twenty to thirty seasons of being left alone)
BL.troubleMost = id => Math.min(HD(id).levy * 3, HD(id).levy + 20000);
BL.troubleGrown = (id, n) => Math.max(n, Math.min(BL.troubleMost(id), Math.round(n * 1.08)));
function startTrouble(s, id, kind) {
  const r = s.realm.hold[id], T = C.TROUBLES[kind];
  const men = kind === "rebel" ? Math.round(r.levy * rf(s, ...T.size)) : Math.max(30, Math.round(HD(id).levy * rf(s, ...T.size)));
  r.trouble = { kind, men, since: s.turn };
  const tx = Array.isArray(T.text) ? T.text[(s.turn + Object.keys(s.realm.hold).indexOf(id)) % T.text.length] : T.text;
  say(s, tx.replace("{h}", hm(id)).replace("{l}", r.lord ? r.lord.name : "A lord").replace(/\{his\}/g, r.lord && r.lord.sex === "f" ? "her" : "his"));
  news(s, `${T.name} at ${hm(id)}.`);
  if (r.liege === "you" && s.orders.troubles === "lord" && BL.autoSend(s, { kind: "trouble", id })) return;
  s.stop = s.stop || "trouble";
}
BL.startTrouble = startTrouble;
// v5.2.1: a lord who gave their word to keep quiet (court, table, tombs, silence bought) asks for nothing, joins nothing and doesn't rise
BL.quiet = (s, L) => !!L && L.held > s.turn;
// ...and a house that promised never to go to war with you (kept.js fills this in)
BL.bound = () => false; BL.boundText = () => "";
// v2.8.24 (polish; a King with 40 sworn keeps had 7-20 troubles open at once, each waiting on him): a sworn lord rides against
// bandits and raiders on his own land. About a third of the time a season he breaks them (sooner with more levies than they have);
// you can still ride or send a lord to help (his opinion +6). Risings against you stay yours.
// v3.3.2 (Renzio: "make it so a lord doesn't go to deal with trouble automatically; wait for my command so I choose who goes"):
// only when you allow it (Orders: "Sworn lords fight trouble on their own land"); off unless you turn it on
BL.lordOwnFight = (s, id) => { const r = s.realm.hold[id]; return !!(s.orders && s.orders.ownFight && r && r.trouble && r.lord && r.liege === "you" && r.trouble.kind !== "rebel" && !(r.lord.op < 25)); };
function lordsClear(s) {
  for (const id of BL.mineAll(s)) { const r = s.realm.hold[id]; if (!BL.lordOwnFight(s, id) || r.trouble.since === s.turn || s.realm.campaigns.some(c => c.target.kind === "trouble" && c.target.id === id)) continue;
    const p = clamp(0.22 + 0.15 * (r.levy / Math.max(1, r.trouble.men) - 1), 0.12, 0.5);
    if (chance(s, p)) { const kind = r.trouble.kind; r.trouble = null; news(s, `${r.lord.name} broke the ${C.TROUBLES[kind].name.toLowerCase().replace(/^an? /, "")} at ${hm(id)} with ${r.lord.sex === "f" ? "her" : "his"} own men.`); } }
}
function troublesTick(s) {
  if (s.title < 4) return;
  lordsClear(s);
  const N = s.night, protector = N && N.legend >= 35 && N.creed >= 30;
  for (const id of BL.mineAll(s)) {
    const r = s.realm.hold[id]; if (r.trouble) continue;
    if (chance(s, 0.035 * (protector ? 0.5 : 1) * BL.outlawMult(s))) startTrouble(s, id, "bandits");
    else if (chance(s, (HD(id).terrain === "coast" || HD(id).prov === BL.start(s).prov ? 0.025 : 0.015))) startTrouble(s, id, "raiders");
  }
}
BL.clearTrouble = (s, id, how) => clearTrouble(s, id, how);
BL.troubles = s => BL.mineAll(s).filter(id => s.realm.hold[id].trouble);
// v2.8.24: the ones that need you: not a sworn lord fighting on his own land, and no lord sent
BL.openTroubles = s => BL.troubles(s).filter(id => !(BL.lordOwnFight && BL.lordOwnFight(s, id)) && !s.realm.campaigns.some(c => c.target.kind === "trouble" && c.target.id === id));
function troubleArmy(s, id) {
  const t = s.realm.hold[id].trouble, k = C.TROUBLES[t.kind].enemy;
  const e = X.enemyArmy(s, k, t.men); if (t.kind === "rebel") { const L = s.realm.hold[id].lord; e.gen = L ? L.gen : 3; e.units = [{ type: "host", men: t.men, q: 1, xp: 0 }]; }
  return e;
}
BL.troubleArmy = troubleArmy;
function clearTrouble(s, id, how) {
  const r = s.realm.hold[id]; if (!r.trouble) return;
  const kind = r.trouble.kind; r.trouble = null;
  if (r.lord) r.lord.op = clamp(r.lord.op + (kind === "rebel" ? 0 : 6), 0, 100);
  news(s, `${C.TROUBLES[kind].name} at ${hm(id)} dealt with${how ? ` ${how}` : ""}.`);
}
BL.clearTrouble = clearTrouble;

/* ================= the AI: wars between houses ================= */
const aiWars = s => BL.houseWars(s);   // v6.0.0: cause.js

/* ================= war against you: sieges of your holdings ================= */
BL.holdout = (s, id) => { const r = s.realm.hold[id], H = HD(id); return C.WALLS[BL.wallsOf(s, id)].hold + BL.holdoutBonus(s, id) + Math.floor((r.gar || 0) / 150) + (r.cast ? Math.floor((r.cast.skill || 2) / 3) : 0) + (H.seat ? 1 : 0); };
function threatsTick(s) {
  const R = s.realm;
  for (const h of BL.atWar(s)) {
    const W = R.houses[h]; if (R.threats.some(t => t.house === h)) continue;
    const str = BL.houseStrength(s, h); if (str < 500) continue;
    if (!chance(s, 0.35 * (1 - Math.min(0.8, W.weary / 14)) * (BL.warRaid ? BL.warRaid(s, h) : 1))) continue;
    const hp = C.HOUSES[h].prov, near = BL.mineAll(s).filter(id => HD(id).prov === hp || C.PROVINCES[HD(id).prov].adj.includes(hp) || C.PROVINCES[hp].adj.includes(HD(id).prov));
    if (!near.length) continue;
    const id = near.sort((a, b) => (R.hold[a].gar + BL.wallsOf(s, a) * 100) - (R.hold[b].gar + BL.wallsOf(s, b) * 100))[0];
    const men = Math.round(str * rf(s, 0.08, 0.18));
    R.threats.push({ id, house: h, men, left: BL.holdout(s, id), warned: 0, fresh: 1 });
    if (!(s.orders.relieve === "lord" && BL.autoSend(s, { kind: "threat", id }))) s.queue.unshift("besieged:" + id);
  }
  R.threats = R.threats.filter(t => {
    const r = R.hold[t.id];
    if (r.liege !== "you" || !R.houses[t.house].war) return false;
    if (t.fresh) { t.fresh = 0; return true; }
    t.left--; BL.scar(s, t.id, 0.08);
    const c = r.cast;
    if (c && c.greedy && (c.bond || 0) < 45 && chance(s, 0.25)) { loseHolding(s, t.id, t.house, `${c.name} opened the gates of ${hm(t.id)} to House ${C.HOUSES[t.house].name}. You should have looked closer at your castellan.`); return false; }
    if (t.left <= 0) { loseHolding(s, t.id, t.house, `${hm(t.id)} fell to House ${C.HOUSES[t.house].name} after a siege.`); return false; }
    say(s, `${hm(t.id)} is under siege by House ${C.HOUSES[t.house].name} (${fmt(t.men)} men). It can hold ${t.left} more season${t.left === 1 ? "" : "s"}.`);
    return true;
  });
}
function loseHolding(s, id, h, text) {
  const r = s.realm.hold[id], ours=r.liege==="you";
  say(s, text); chron(s, text.split(".")[0] + ".", true); news(s, `${hm(id)} falls to House ${C.HOUSES[h].name}.`);
  r.liege = h; r.gar = 0; r.cast = null; r.trouble = null;
  if (!r.lord) r.lord = genLord(s, id, HD(id).seat ? {} : HD(id));
  r.lord.op = 10;
  if(ours)BL.noteExile(s,id,h);
  s.realm.houses[h].weary = Math.max(0, s.realm.houses[h].weary - 2);
  s.stop = s.stop || "war";
}
BL.loseHolding = loseHolding; BL.genLord = genLord;

/* ================= calling the banners ================= */
BL.muster = function (s) {
  const out = [], R = s.realm, harvest = s.season === 2;
  // v3.0.2 (Renzio: "the march should exclude those who are busy besieging"): levies already at your siege or on a lord's campaign stay where they are
  const atSiege = id => !!(s.siege && (s.siege.levies || []).some(u => u.from === id)) || R.threats.some(t => t.id === id);   // v3.0.4: or shut in, besieged themselves
  for (const id of BL.direct(s)) { const n = Math.round(R.hold[id].levy * 0.8 * BL.levyMult(s, id)); if (n > 0) out.push(atSiege(id) ? { from: id, name: `${hm(id)} levies`, men: 0, q: 1, op: 100, answer: R.threats.some(t => t.id === id) ? "shut" : "away" } : { from: id, name: `${hm(id)} levies`, men: n, q: 1, op: 100, answer: "comes" }); }
  for (const id of BL.sworn(s)) {
    const L = R.hold[id].lord, full = Math.round(R.hold[id].levy * BL.levyMult(s, id)), op = L.op + (L.traits.includes("loyal") ? 15 : 0) + (BL.dread ? BL.dread(s, L) : 0);   // v8.0.0: once they know what you are, they don't keep you waiting (known.js)
    let men = 0, answer;
    if (BL.inField(s, id) || R.threats.some(t => t.id === id)) { answer = R.threats.some(t => t.id === id) ? "shut" : "away"; }
    else if (r_trouble(s, id)) { answer = "busy"; }
    else if (op >= 60) { men = full; answer = "comes"; }
    else if (op >= 40) { men = Math.round(full * 0.5); answer = "half"; }
    else if (op >= 25) { men = 0; answer = "price"; }
    else answer = "refuses";
    out.push({ from: id, name: `${L.house} men`, lord: L.name, men, full, q: HD(id).q || 1, op: L.op, answer, cost: Math.round(full * 0.8), turn: L.op < 40 ? 0.25 : L.op < 60 ? 0.07 : 0, harvest });
  }
  return out;
};
const r_trouble = (s, id) => !!s.realm.hold[id].trouble;
BL.musterTotal = s => BL.muster(s).reduce((a, m) => a + m.men, 0);
function callBanners(s, pay, skip, foe) {
  { const L = foe && BL.swordsStay ? BL.swordsStay(s, foe) : []; if (L.length) skip = (skip || []).concat(L); }   // v7.11.0: nobody marches on their own friends
  const M = BL.muster(s), lines = [], unpaid = [], same = { no: [], half: [], away: [], busy: [], shut: [], paid: [], cost: 0 }, some = (L, one, many) => { if (L.length === 1) lines.push(one(L[0])); else if (L.length) lines.push(`${L.length < 4 ? `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}` : `${L[0]}, ${L[1]} and ${L.length - 2} more`} ${many}`); };   // v6.0.0: twenty lords refusing is one line
  for (const m of M) {
    if (skip && skip.includes(m.from)) { m.men = 0; m.answer = "home"; continue; }   // v2.8.10 (Renzio: "I should be able to choose which banners i want to call"): left home, no goodwill spent
    if (m.answer === "price" && pay && s.gold >= m.cost) { s.gold -= m.cost; m.men = m.full; m.answer = "paid"; same.paid.push(m.lord); same.cost += m.cost; }
    const L = m.lord && s.realm.hold[m.from].lord;
    if (m.harvest && m.men > 0) BL.scar(s, m.from, 0.06);
    if (L) L.op = clamp(L.op - (m.harvest ? 6 : 3), 0, 100);
    if (m.answer === "refuses") { same.no.push(m.lord); if (L) L.refused = s.turn; }   // v1.8.19: a cause to unseat him
    else if (m.answer === "half") same.half.push(m.lord);
    else if (m.answer === "away") { if (m.lord) same.away.push(m.lord); }
    else if (m.answer === "shut" && m.lord) same.shut.push(m.lord);
    else if (m.answer === "shut") lines.push(`${hm(m.from)}'s levies are shut in behind its walls, besieged.`);
    else if (m.answer === "busy") { if ((s.realm.hold[m.from].trouble || {}).kind === "rebel") lines.push(`${m.lord} is in revolt, and isn't coming.`); else same.busy.push(m.lord); }
    else if (m.answer === "price" && !pay) unpaid.push(m);
  }
  if (same.paid.length) lines.push(`${same.paid.length < 3 ? same.paid.join(" and ") : `${same.paid[0]}, ${same.paid[1]} and ${same.paid.length - 2} more`} came once paid (${fmt(same.cost)} gold).`);
  some(same.no, n => `${n} refused your summons.`, "refused your summons."); some(same.half, n => `${n} sent half ${/^Lady /.test(n) ? "her" : "his"} strength.`, "sent half their strength.");
  some(same.away, n => `${n} is already in the field.`, "are already in the field."); some(same.shut, n => `${n} is shut in at home, besieged.`, "are shut in at home, besieged."); some(same.busy, n => `${n} is fighting troubles at home.`, "are fighting troubles at home.");
  if (unpaid.length) lines.push(unpaid.length < 3 ? `${unpaid.map(m => m.lord).join(" and ")} won't march without silver first, and stayed at home.` : `${unpaid[0].lord}, ${unpaid[1].lord} and ${unpaid.length - 2} more won't march without silver first (${fmt(unpaid.reduce((a, m) => a + m.cost, 0))} gold between them), and stayed at home.`);
  return { units: M.filter(m => m.men > 0).map(m => ({ name: m.name, type: "host", men: m.men, q: m.q, from: m.from, turn: m.op >= 100 ? 0 : m.turn })), lines };
}
BL.callBanners = callBanners;

/* ================= targets and defenders ================= */
BL.warTargets = function (s) {
  const mine = BL.mineAll(s), provs = new Set(mine.length ? [] : [BL.start(s).prov]);
  for (const id of mine) { const p = HD(id).prov; provs.add(p); for (const q of C.PROVINCES[p].adj) provs.add(q); }
  return Object.keys(s.realm.hold).filter(id => { const l = s.realm.hold[id].liege; return l !== "you" && !(BL.isFallen && BL.isFallen(s, id)) && (provs.has(HD(id).prov) || (!mine.length && s.seals?.exile?.id===id)) && !(BL.crownHouse(s, l) && s.title < 5 && !(s.crown && s.crown.vacant)) && !(s.realm.houses[l].truce > s.turn); });
};
BL.defenders = function (s, id) {
  const r = s.realm.hold[id], H = HD(id), house = C.HOUSES[r.liege];
  const terror = s.night && s.night.legend >= 35 && s.night.creed <= -30 ? 0.9 : 1;
  const rest = H.seat && house ? BL.houseStrength(s, r.liege) - r.levy : 0;
  // v0.6.5: in a war of succession the crown's host is out fighting the claimants, and its seat is thinly held
  const away = id === "kingsreach" && s.crown && s.crown.succ ? 0.55 : 1;
  const field = r.fled ? 0 : Math.round((r.levy * 0.85 + rest * 0.5) * terror * away);
  const gar = Math.max(40 * BL.wallsOf(s, id), Math.round(r.levy * (r.fled ? 0.15 : H.seat ? 0.4 : 0.25)));
  return { field, gar, q: (house ? house.q : 1) * (H.q || 1), gen: r.lord ? r.lord.gen : 5 };
};
BL.yourStrength = s => BL.men(s) + BL.musterTotal(s);
// yours: you chose this war. Without it the house is answering something, and a house bound to you doesn't (v5.2.1)
function declareWar(s, h, yours, o) {
  const W = s.realm.houses[h]; if (W.war) { if (yours && W.book && W.book.how === "back") W.book.how = "hold"; return ""; }   // v5.3.0: marching ends "pull back"
  if (!BL.houseHoldings(s, h).length) return "";   // v6.0.0: nobody marches on a house that kneels, or is gone
  if (!yours && BL.bound(s, h)) return " " + BL.boundText(s, h);
  if (!yours && o && o.k === "lure" && BL.warRoom && !BL.warRoom(s, h)) { W.op = clamp(W.op - 6, -100, 100); return ` House ${C.HOUSES[h].name} doesn't come for it this year. It's written down somewhere.`; }   // v7.12.0: never two new wars in a year
  const y = BL.blame(s, h, (o && o.k) || (yours ? "march" : "answer"), Object.assign({ yours: yours ? 1 : 0 }, o));   // v6.0.0: said out loud before the first horse is saddled
  W.war = 1; W.weary = 0; W.op = Math.min(W.op, -30);
  if (s.realm.liege === h) { s.realm.liege = null; chron(s, `Broke your oath to House ${C.HOUSES[h].name}.`, true); s.infamy += 5; }
  chron(s, `Went to war with House ${C.HOUSES[h].name}. ${y.t}`, true); news(s, `${BL.heroName(s)} goes to war with House ${C.HOUSES[h].name}.`);
  if (BL.onDeclareWar) BL.onDeclareWar(s, h);   // v1.8.4: the King's peace
  return ` House ${C.HOUSES[h].name} is now at war with you${y.k === "none" ? ", and nobody can say what they did" : ""}.`;
}
BL.declareWar = declareWar;
BL.siegeFall = (s, id, how) => fall(s, id, how);   // v1.8.4: terms of surrender
BL.endSiege = (s, won) => endSiege(s, won);

/* ================= actions: war, troubles, scheming, cover ================= */
const ACT = X.ACT;
X.PLANNABLE.siege_starve = 1;
BL.extActions = function (s, add) {
  const T = s.title;
  if (T >= 4) {
    const tr = BL.troubles(s);
    if (tr.length) add("trouble", "Deal with trouble", `${tr.map(id => `${C.TROUBLES[s.realm.hold[id].trouble.kind].name} at ${hm(id)}`).join("; ")}.${BL.men(s) ? "" : " Nobody will be with you."}`, true, "", BL.men(s) ? {} : { alone: 1 });
    add("war", "March to war", !BL.men(s) ? "Ride up to somebody's gate. Nobody will be with you." : `Take a holding by force. Your men${BL.sworn(s).length || BL.direct(s).length > 1 ? " and your banners" : BL.direct(s).length ? " and "+hm(BL.direct(s)[0])+"’s levies" : " in exile"}.`, BL.warTargets(s).length > 0, "No targets within reach.", BL.men(s) ? {} : { alone: 1 });
    add("scheme", "Request an audience", "A private word with another house's lord: an offer, gold or a threat. Win him, and he's your friend: men when you ask, and his oath when he can give it.", BL.schemeTargets(s).length > 0, s.title >= 5 && !BL.schemeTargets(s).length ? "No other house's lord is close enough to talk to. Your own lords are under Court." : "No lords within reach.");
  }
  if (s.suspicion >= 8 || (s.night && s.night.trail >= 8)) add("cover", "Cover your tracks", "Rumours, bribes or an alibi. More than resting can do, at a cost.");
};
BL.schemeTargets = s => BL.warTargets(s).filter(id => s.realm.hold[id].lord && !HD(id).seat);
// v1.8.33 (Renzio): why a lord can't be approached, so an audience never opens empty
BL.schemeWhy = function (s, id) {
  const r = s.realm.hold[id]; if (!r) return "Unknown keep."; if (BL.schemeTargets(s).includes(id)) return "";
  const l = r.liege, W = s.realm.houses[l];
  if (l === "you") return BL.asThem(r.lord, "He's already sworn to you."); if (!r.lord) return "No lord holds it."; if (HD(id).seat) return "A great house's seat: it can only be taken by war.";
  if (s.title < 4) return "Only a lord can turn another lord.";
  if (W && W.truce > s.turn) return `You have a truce with House ${C.HOUSES[l].name} for ${W.truce - s.turn} more season${W.truce - s.turn === 1 ? "" : "s"}.`;
  if (BL.crownHouse(s, l) && s.title < 5 && !(s.crown && s.crown.vacant)) return "The Crown's lords are beyond you until you're High Lord.";
  return `Too far: you can reach lords in your own provinces and the ones next to them, and ${C.PROVINCES[HD(id).prov].name.replace(/^the /, "")} isn't one yet.`;
};

ACT.trouble = function (s, o) {
  const id = o.id || BL.troubles(s)[0]; const r = s.realm.hold[id]; if (!r || !r.trouble) return;
  const t = r.trouble, T = C.TROUBLES[t.kind];
  if (o.captain) { const k = s.companies.find(c => c.id === o.captain); if (k) say(s, `${k.captain.name} rode to ${hm(id)} with the company to put an end to it.`); }
  // v3.0.1 (Renzio): trouble in your own lands isn't a solo deed; your banners can ride with you
  const B = o.banners ? callBanners(s, false, o.skip || null) : { units: [], lines: [] };   // v3.3.1: the ones you left home stay home
  if (B.units.length) say(s, `You called your banners: ${fmt(B.units.reduce((a, u) => a + u.men, 0))} men rode with you.${B.lines.length ? " " + B.lines.join(" ") : ""}`);
  // v3.3.1 (Renzio: "I retreated helping a lord deal with trouble: shouldn't my numbers add on top of his?"): a lord already in
  // the field against this trouble (and any riding with him) fights beside you, with the men he has out
  const R0 = s.realm, joined = [];
  for (const c of (R0.campaigns || []).filter(c => c.target && c.target.kind === "trouble" && c.target.id === id))
    for (const hid of [c.lord].concat(c.with || [])) { const h = R0.hold[hid]; if (!h || !h.lord || h.liege !== "you" || B.units.some(u => u.from === hid) || joined.some(u => u.from === hid)) continue;
      const n = Math.round(h.levy * 0.85 * (BL.levyMult ? BL.levyMult(s, hid) : 1)); if (n > 0) joined.push({ name: `${h.lord.name}'s men`, type: "host", men: n, q: HD(hid).q || 1, from: hid, turn: 0, lord: h.lord.name }); }
  if (joined.length) { B.units = B.units.concat(joined); say(s, `${joined.map(u => u.lord).join(" and ")}, already in the field against it, ${joined.length > 1 ? "join" : "joins"} you: ${fmt(joined.reduce((a, u) => a + u.men, 0))} men.`); }
  X.startBattle(s, { name: `${T.name} at ${hm(id)}`, place: placeOf(id), terrainOverride: HD(id).terrain, att: "you", enemy: troubleArmy(s, id), allies: B.units, enemyName: t.kind === "rebel" && r.lord ? `${r.lord.name}'s men` : T.name.toLowerCase(), chain: "trouble", war: { kind: "trouble", id }, led: o.captain ? s.companies.find(c => c.id === o.captain) : null,
    intro: `You ride to ${hm(id)} to put an end to it.` });
};
ACT.war = function (s, o) {
  const id = o.target; const r = s.realm.hold[id]; if (!r || r.liege === "you") return;
  let txt = declareWar(s, r.liege, 1, { id }); const did = o.tonight && o.tonight.length && BL.goTonight ? BL.goTonight(s, id, o.tonight) : null;   // v8.0.0: your dead went first (nightwork.js)
  const B = callBanners(s, !!o.pay, o.skip || null, r.liege), D = BL.defenders(s, id);
  if (B.lines.length) txt += " " + B.lines.join(" ");
  if (r.lord) r.lord.op = clamp(r.lord.op - 20, 0, 100);
  const mine = X.armyPower(s) + B.units.reduce((a, u) => a + u.men * 0.85 * (u.q || 1), 0);
  const nm = o.night && BL.canNightMarch && BL.canNightMarch(s);
  if (nm) s.hero.mana -= BL.mCost ? BL.mCost(s, "necro", 3, C.NIGHT_MARCH_MANA) : C.NIGHT_MARCH_MANA;
  s.warp = { target: id, levies: B.units, supply: o.supply || "haul", night: nm ? 1 : 0 };
  say(s, `You marched on ${hm(id)}${nm ? " by the dead's roads, at night, unseen" : ""}.${txt}`);
  if (D.field > 0 && (D.field * 0.9 * D.q > mine / 3 || chance(s, 0.5))) {
    const e = X.enemyArmy(s, "host", D.field); e.gen = D.gen; e.q = D.q;
    X.startBattle(s, { name: `The battle for ${hm(id)}`, place: placeOf(id), terrainOverride: HD(id).terrain, att: "you", enemy: e, enemyName: `${BL.lordName(s, id)}'s host`, allies: B.units, chain: "warfield", big: D.field >= 3000 ? 1 : 0, war: { kind: "field", id },
      intro: nm ? `You come out of the dark before ${hm(id)}. ${BL.lordName(s, id)} scrambles to form a line.` : `${BL.lordName(s, id)} rides out to meet you before ${hm(id)}.` });
    if (nm && s.pending && s.pending.type === "battle") { const b = s.pending; b.known = 1; b.scouted = 1; b.morale.them -= Math.round(15 * (BL.mPow ? BL.mPow(s, "necro", 3) : 1)); b.nightMarch = 1; }
    if (did) BL.showTonight(s, did);
  } else { say(s, `${BL.lordName(s, id)} shut the gates and waits behind ${C.WALLS[BL.wallsOf(s, id)].name.toLowerCase()}.`); beginSiege(s, id, D.gar); }
};
function placeOf(id) { const map = { highgate: "highgate", ashford: "ashford", harrowgate: "harrowgate", redford: "redford", greywood: "greywood" }; return map[id] || ("h:" + id); }
BL.placeOf = placeOf;
function beginSiege(s, id, gar) {
  const W = s.warp || { levies: [], supply: "haul" };
  s.siege = { target: id, gar: Math.max(20, Math.round(gar)), food: BL.holdout(s, id) + (s.realm.hold[id].fled ? -1 : 0) + ri(s, 0, 1), seasons: 0, levies: W.levies.map(u => ({ ...u })), supply: W.supply, burned: 0, night: W.night ? 2 : 0 };
  s.warp = null;
  chron(s, `Laid siege to ${hm(id)}.`);
}
BL.siegeActions = function (s) {
  const S2 = s.siege, A = [], id = S2.target;
  const add = (id2, name, desc, ok = true, why = "", extra = {}) => A.push({ id: id2, name, desc, ok, why, plan: !!X.PLANNABLE[id2], ...extra });
  add("siege_starve", "Starve them out", `They can hold about ${Math.max(0, S2.food)} more season${S2.food === 1 ? "" : "s"}. Your ${S2.supply === "haul" ? "wagons feed" : "foragers feed"} the camp.`);
  add("siege_storm", "Storm the walls", `${fmt(S2.gar)} defenders behind ${C.WALLS[BL.wallsOf(s, id)].name.toLowerCase()}. Bloody, and fast.`);
  if (s.origin && BL.hollowCount(s) >= 25) add("siege_night", "Send the dead over the walls", "Tonight, while your own camp sleeps. If it works, no defender lives to talk. Your men will wonder.", s.hero.mana >= 12, "Needs 12 mana.");
  const supply=BL.campSupply(s);
  add("siege_supply", S2.supply === "haul" ? "Switch to foraging" : "Switch to hauling supplies", S2.supply === "haul" ? `At current strength, lose ${fmt(supply.menLost)} men and scar the land. Saves ${fmt(supply.need)} extra food.${supply.winter?" Winter losses apply.":""}` : `${fmt(supply.need)} extra food for the banners. Avoid foraging losses if supplied.`);
  add("siege_lift", "Lift the siege", "March home. Your banners go back to their fields.");
  return A;
};
ACT.siege_supply = function (s) { s.siege.supply = s.siege.supply === "haul" ? "forage" : "haul"; say(s, `The camp now ${s.siege.supply === "haul" ? "lives off wagons from home" : "lives off the land"}.`); siegeSeason(s); };
ACT.siege_starve = function (s) { say(s, `The siege of ${hm(s.siege.target)} goes on.`); siegeSeason(s); };
ACT.siege_lift = function (s) { const id = s.siege.target; say(s, `You lifted the siege of ${hm(id)}. ${gain(s, { renown: -2 })}.`); endSiege(s, false); };
ACT.siege_storm = function (s) {
  const S2 = s.siege, id = S2.target, D = BL.defenders(s, id);
  const e = X.enemyArmy(s, "host", S2.gar); e.q = D.q * C.WALLS[BL.wallsOf(s, id)].storm * (BL.stormMult ? BL.stormMult(s, id) : 1); e.gen = D.gen;   // v1.8.4: their spirit, the stronghold, a hidden gate
  X.startBattle(s, { name: `The storming of ${hm(id)}`, place: placeOf(id), terrainOverride: HD(id).terrain, att: "you", enemy: e, enemyName: `the garrison of ${hm(id)}`, allies: S2.levies, chain: "storm", war: { kind: "storm", id },
    intro: `Ladders up. ${fmt(S2.gar)} defenders wait on the walls of ${hm(id)}.` });
};
ACT.siege_night = function (s) {
  const S2 = s.siege, id = S2.target, D = BL.defenders(s, id);
  s.hero.mana -= 12;
  const mine = BL.hollowPower(s) * 0.85, theirs = S2.gar * 0.9 * D.q * C.WALLS[BL.wallsOf(s, id)].storm * 0.55;
  const p = clamp(sig(1.7 * Math.log(mine * (BL.nightMult ? BL.nightMult(s, id) : 1) / Math.max(1, theirs))), 0.05, 0.95);
  if (chance(s, p)) {
    const g = gain(s, { suspicion: 8 + Math.min(14, S2.gar / 80) });
    say(s, `At midnight the dead went over the walls of ${hm(id)}. By dawn the gates stood open and no defender was left alive. Your own men whisper about what they found inside. ${g}.`);
    X.addNecro(s, 20);
    s.siegeBodies = S2.gar; fall(s, id, "night");
  } else {
    for (const k in C.HOLLOW) s.hollow[k] = Math.round((s.hollow[k] || 0) * 0.7);
    say(s, `The dead went over the walls of ${hm(id)} and were thrown back with fire and holy water. Defenders lived to talk. ${gain(s, { suspicion: 20 })}.`);
    siegeSeason(s);
  }
};
function siegeSeason(s) {
  const S2 = s.siege; if (!S2) return;
  if (S2.scouts) { if (s.gold >= 20) s.gold -= 20; else { S2.scouts = 0; say(s, "You can't pay your scouts. They ride home."); } }
  BL.siegeEat(s, S2); S2.seasons++;
  if (S2.food <= 0) { say(s, `${hm(S2.target)} has eaten its last horse. The gates open.`); return fall(s, S2.target, "starved"); }
  if (BL.onSiegeSeason && BL.onSiegeSeason(s)) return;   // v1.8.4: spirit, sickness, sallies and terms
  // relief army? (not while a Night March keeps them guessing)
  if (S2.relief) { const Rf = S2.relief; S2.relief = null; return reliefBattle(s, S2, Rf); }   // v3.0.3: the army your scouts saw
  if (S2.night > 0) { S2.night--; return; }
  // v3.4.0 (Renzio: "is there a chance the region's lords ride out to lift the siege?"): the keep's own house, as before,
  // and now its allies at war with you, each by its own weariness; when two come they come together
  const riders = BL.reliefRiders(s, S2.target).filter(r => chance(s, r.p));
  if (riders.length) {
    const men = riders.reduce((a, r) => a + Math.round(BL.houseStrength(s, r.h) * rf(s, 0.14, 0.28) * (r.own ? 1 : 0.7)), 0); if (men < 100) return;
    const Rf = { h: riders[0].h, with: riders.slice(1).map(r => r.h), men, gen: ri(s, 3, 6) + (riders.length > 1 ? 1 : 0) };
    if (S2.scouts) { Rf.plan = "hold"; S2.relief = Rf; say(s, `Your scouts ride in hard: ${reliefWho(Rf)} ${Rf.with.length ? "are" : "is"} sending ${fmt(men)} men to break your siege of ${hm(S2.target)}. They'll be here next season. Meet them in the field, hold your lines, or lift the siege.`); return; }
    reliefBattle(s, S2, Rf);
  }
}
// who may ride to break your siege of a keep: its own house (40%) and that house's allies already at war with you (20%), less as they tire
BL.reliefRiders = function (s, id) {
  const R = s.realm, r = R.hold[id], h = r && r.liege, out = [];
  const can = x => { const W = R.houses[x]; return W && W.war && x !== "you" && BL.houseStrength(s, x) > 0; };
  if (h && C.HOUSES[h] && can(h)) out.push({ h, own: 1, p: 0.4 * (1 - Math.min(0.85, R.houses[h].weary / 14)) });
  if (h && C.HOUSES[h] && BL.alliesOf) for (const al of BL.alliesOf(s, h)) if (can(al)) out.push({ h: al, p: 0.2 * (1 - Math.min(0.85, R.houses[al].weary / 14)) });
  return out;
};
const reliefWho = Rf => [Rf.h].concat(Rf.with || []).map(x => `House ${C.HOUSES[x].name}`).join(" and ");
BL.reliefWho = reliefWho;
BL.campSupply = function(s) {
  const S2=s.siege;
  if(!S2)return null;
  const winter=s.season===3, T=HD(S2.target).terrain;
  const need=Math.ceil(S2.levies.reduce((a,u)=>a+u.men,0)/10*(BL.direct(s).length>2?1:1.2)*BL.haulMult(s));
  const loss=((winter ? .07 : .03)+(T==="marsh" ? .02 : 0))*(BL.forageMult?BL.forageMult(s,S2.target):1);
  const menLost=s.companies.concat(S2.levies).reduce((n,c)=>n+c.men-Math.floor(c.men*(1-loss)),0);
  return {need,loss,menLost,winter};
};
function siegeSupply(s) {
  const S2 = s.siege, {need,loss,winter} = BL.campSupply(s);
  if (S2.supply === "haul") {
    if (s.food >= need) { s.food -= need; say(s, `Supply wagons fed the siege camp: -${fmt(need)} food.`); return; }
    say(s, "Your stores ran dry; the camp had to forage."); S2.supply = "forage";
  }

  BL.scar(s, S2.target, 0.12);
  for (const c of s.companies) c.men = Math.floor(c.men * (1 - loss));
  for (const u of S2.levies) u.men = Math.floor(u.men * (1 - loss));
  s.companies = s.companies.filter(c => c.men > 0);
  say(s, `Foraging fed the camp, but ${Math.round(loss * 100)}% of the men were lost to sickness and desertion${winter ? " in the cold" : ""}.`);
  if (chance(s, 0.4)) s.infamy += 1;
}
function endSiege(s, won) {
  const S2 = s.siege; if (!S2) return;
  for (const u of S2.levies) { const r = s.realm.hold[u.from]; if (r) { r.levy = Math.max(0, Math.min(HD(u.from).levy, r.levy - Math.max(0, (u.m0 || u.men) - u.men))); if (r.lord) r.lord.op = clamp(r.lord.op + (won ? 5 : -4) - Math.max(0, S2.seasons - (u.since || 0) - 4) * 2, 0, 100); } }
  s.siege = null;
}
/* v3.0.3 (Renzio: "switch or reassign lords who are sieging, like swapping shifts"): send a lord's men home, call a fresh one in.
   A lord only minds a siege past its first year (-2 a season after four, counted from when HE came, not the siege). */
BL.siegeServed = (s, u) => s.siege ? s.siege.seasons - (u.since || 0) : 0;
BL.siegeSendHome = function (s, from) {
  const S2 = s.siege; if (!S2) return "No siege."; const u = S2.levies.find(x => x.from === from); if (!u) return "";
  const r = s.realm.hold[from], L = r && r.lord;
  if (r) { r.levy = Math.min(HD(from).levy, r.levy - Math.max(0, (u.m0 || u.men) - u.men)); if (L) L.op = clamp(L.op + 3 - Math.max(0, BL.siegeServed(s, u) - 4) * 2, 0, 100); }
  S2.levies = S2.levies.filter(x => x !== u);
  return `${L ? L.name : u.name} march${L ? "es" : ""} home${L ? ", glad of it" : ""}. ${fmt(u.men)} fewer in your camp before ${hm(S2.target)}.`;
};
BL.siegeCallable = s => s.siege ? BL.muster(s).filter(m => ["comes", "half", "price"].includes(m.answer) && !s.siege.levies.some(u => u.from === m.from)) : [];
BL.siegeCall = function (s, from) {
  const S2 = s.siege; if (!S2) return "No siege."; const m = BL.siegeCallable(s).find(x => x.from === from); if (!m) return "They can't come now.";
  if (m.answer === "price") { if (s.gold < m.cost) return `${m.lord} wants ${fmt(m.cost)} gold first.`; s.gold -= m.cost; m.men = m.full; }
  if (!m.men) return "";
  const L = m.lord && s.realm.hold[from].lord; if (L) L.op = clamp(L.op - (m.harvest ? 6 : 3), 0, 100);
  if (m.harvest) BL.scar(s, from, 0.06);
  S2.levies.push({ name: m.name, type: "host", men: m.men, m0: m.men, q: m.q, from, turn: m.op >= 100 ? 0 : m.turn, since: S2.seasons });
  return `${m.lord || m.name} ${m.answer === "half" ? `sends half ${L && L.sex === "f" ? "her" : "his"} strength` : m.answer === "price" ? "comes, paid" : m.lord ? "comes" : "come"}: ${fmt(m.men)} men join the siege of ${hm(S2.target)}.`;
};
/* v3.0.3 (Renzio: "set up scouts to see if anyone tries to help them, and send more bannermen to meet them in the field"):
   scouts on the roads (20 gold a season) give a season's warning of a relief army; then meet them in the field with fresh
   banners, or hold your siege lines (they fight at 80%). Without scouts, relief comes blind, as before. */
BL.siegeScouts = function (s) { const S2 = s.siege; if (!S2) return ""; S2.scouts = S2.scouts ? 0 : 1; if (!S2.scouts && S2.relief) S2.relief.plan = "hold";
  return S2.scouts ? "Riders watch every road into " + hm(S2.target) + ": 20 gold a season." : "You call your scouts in."; };
BL.siegePlan = function (s, plan) { const S2 = s.siege; if (!S2 || !S2.relief || !["field", "hold"].includes(plan)) return ""; S2.relief.plan = plan;
  return plan === "field" ? "When they come, you'll ride out to meet them with every free banner." : "When they come, they'll find ditches and stakes."; };
function reliefBattle(s, S2, Rf) {
  const can = BL.reliefRiders(s, S2.target).map(r => r.h);
  Rf.with = (Rf.with || []).filter(x => can.includes(x)); if (!can.includes(Rf.h)) { if (!Rf.with.length) return; Rf.h = Rf.with.shift(); }   // a house that made peace stays home
  const h = Rf.h, who = reliefWho(Rf), pl = Rf.with.length ? "send" : "sends";
  const e = X.enemyArmy(s, "host", Rf.men); e.q = C.HOUSES[h].q * (Rf.plan === "hold" ? 0.8 : 1); e.gen = Rf.gen;
  let allies = S2.levies, intro = `${who} ${pl} ${fmt(Rf.men)} men to break your siege.`;
  if (Rf.plan === "field") { const B = callBanners(s, false, null, h); allies = S2.levies.concat(B.units); if (B.lines.length) say(s, B.lines.join(" "));
    const fresh = B.units.reduce((a, u) => a + u.men, 0); intro = `You ride out to meet the ${fmt(Rf.men)} of ${who} on ground you chose${fresh ? `, with ${fmt(fresh)} fresh men from your banners` : ""}.`; }
  else if (Rf.plan === "hold") intro = `The ${fmt(Rf.men)} of ${who} come at your siege lines. Your scouts saw them coming: the ditches are dug and the stakes are set.`;
  X.startBattle(s, { name: `The relief of ${hm(S2.target)}`, place: placeOf(S2.target), terrainOverride: HD(S2.target).terrain, att: "them", enemy: e, enemyName: Rf.with.length ? `${who}'s relief army` : `House ${C.HOUSES[h].name}'s relief army`, allies, chain: "relief", big: Rf.men >= 3000 ? 1 : 0, war: { kind: "relief", id: S2.target, riders: [h].concat(Rf.with) }, intro });
  if (Rf.plan && s.pending && s.pending.type === "battle") { s.pending.known = 1; s.pending.scouted = 1; }
}
function fall(s, id, how) {
  const S2 = s.siege, r = s.realm.hold[id], H = HD(id), old = r.liege;
  if (BL.onFallLevy && S2) BL.onFallLevy(s, id, how, S2);   // v1.8.4: who survives decides the levies the holding keeps
  endSiege(s, true);
  if (old === "you" || !C.HOUSES[old]) { say(s, `${hm(id)} had already come to you by the time the gates opened.`); return; }   // knelt or crowned mid-siege
  const ren = BL.wallsOf(s, id) * 3 + Math.round(H.levy / 800) + (H.seat ? 15 : 0);
  say(s, `${hm(id)} is yours. ${gain(s, { renown: ren, gold: Math.round(H.levy * 0.15) })}.`);
  chron(s, `Took ${hm(id)} from House ${C.HOUSES[old].name}.`, true);
  news(s, `${hm(id)} falls to ${BL.heroName(s)}.`);
  s.realm.houses[old].weary += 3;
  for (const id2 of BL.sworn(s)) s.realm.hold[id2].lord.op = clamp(s.realm.hold[id2].lord.op + BL.wonOp(s, id2, old), 0, 100);   // v6.0.0: not everybody cheers
  const bodies = s.siegeBodies || 0; s.siegeBodies = 0;
  push(s, { type: "fall", id, from: old, how, witness:S2?.witness, seat: !!H.seat });
  if (s.origin && bodies > 0) s.pendingAfterFall = bodies;
}
BL.fallChoices = function (s) {
  const p = s.pending; if (!p || p.type !== "fall") return [];
  const r = s.realm.hold[p.id], L = r.lord, H = HD(p.id), out = [];
  if (p.seat && !L) {
    const hn = C.HOUSES[p.from].name, head = C.HOUSES[p.from].head;
    out.push({ id: "kneel", name: `Make House ${hn} kneel`, desc: `${head} swears to you, and every lord still sworn to ${hn} with them. They will hate it.` });
    out.push({ id: "hold", name: "Take the seat yourself", desc: `${head} goes to your cells; the rest of House ${hn} fights on.` });
    out.push({ id: "execute", name: `Execute ${head}`, desc: "The realm will remember. So will every lord who serves you." });
  } else if (L) {
    out.push({ id: "oath", name: `Take ${L.name}'s oath`, desc: `${L.name} keeps ${hm(p.id)} as your sworn lord. Wary at first.` });
    const bl = BL.bladesAt ? BL.bladesAt(s, p.id).filter(b => !C.BLADES[b].halloran) : [];
    if (bl.length) out.push({ id: "oathblade", name: `Take ${L.name}’s oath and ${C.BLADES[bl[0]].name}`, desc: `${L.name} keeps ${hm(p.id)} but will resent losing the house’s starfall blade.` });
    out.push({ id: "hold", name: `Hold ${hm(p.id)} yourself`, desc: `${L.name} is ransomed back to House ${C.HOUSES[p.from].name} for about ${fmt(H.levy * 0.4)} gold. The rents and levies are yours.` });
    if (BL.addPrisoner) out.push({ id: "cells", name: `Hold it, and throw ${L.name} in your cells`, desc: `Judge ${L.sex === "f" ? "her" : "him"} later: ransom, release or the block. House ${C.HOUSES[p.from].name} won't forget it.` });
    out.push({ id: "execute", name: `Execute ${L.name}`, desc: "Infamy, and fear. The holding is yours." });
  } else out.push({ id: "hold", name: `Hold ${hm(p.id)} yourself`, desc: "Install a castellan and take the rents." });
  return out;
};
BL.fallChoose = function (s, choice) {
  const p = s.pending; if (!p || p.type !== "fall") return;
  const id = p.id, r = s.realm.hold[id], H = HD(id); let L = r.lord, kingly = null;   // kingly: it was the King himself inside, and this is what you did with him
  if (p.seat && !L) {
    const h = p.from, hn = C.HOUSES[h].name, K = s.crown, king = !!(K && K.king && K.house === h && s.title < 6 && !K.vacant && BL.bareName(K.king.name) === BL.bareName(C.HOUSES[h].head)), head = king ? K.king.name : C.HOUSES[h].head;
    if (king) kingly = choice;
    if (choice === "kneel") {
      r.liege = "you"; r.lord = { name: king ? BL.uncrowned(head) : head, sex: /^(Lady|Queen) /.test(head) ? "f" : "m", traits: ["proud"], gen: 5, op: 18, opL: 0, house: hn, banner: C.HOUSES[h].banner, head: h };
      r.lord.kneeled = h; r.lord.knAt = s.turn;   // v6.0.0: the head remembers too, and can rise
      for (const id2 of BL.houseHoldings(s, h)) { const r2 = s.realm.hold[id2]; r2.liege = "you"; if (!r2.lord) r2.lord = genLord(s, id2, HD(id2)); r2.lord.op = ri(s, 8, 28); r2.lord.kneeled = h; }
      BL.endWar(s.realm.houses[h]); s.realm.houses[h].op = -40;
      say(s, `${head} kneels in the ashes of ${hm(id)}. House ${hn} and all its lords are sworn to you now. Watch them.`); chron(s, `Made House ${hn} kneel.`, true);
    } else {
      r.liege = "you"; r.lord = null; r.gar = Math.max(r.gar, 150);
      if (choice === "execute") { s.infamy += 15; s.renown += 8; for (const id2 of BL.sworn(s)) s.realm.hold[id2].lord.op -= 8; say(s, `${head} dies on the block. Every lord in Thalmere hears of it. +15 infamy, +8 renown`); chron(s, `Executed ${head}.`, true); }
      else { if (BL.addPrisoner) BL.addPrisoner(s, { name: head, sex: /^(Lady|Queen) /.test(head) ? "f" : "m", kind: "head", house: h, val: Math.round(BL.houseStrength(s, h) * 0.1 + 800), from: id }, [BL.houseHeadP(s, h)].find(p => p && BL.bareName(p.name) === BL.bareName(head))); say(s, `${head} goes to your cells. House ${hn} fights on without its seat.`); }
    }
    BL.settleWars(s);   // v3.2.7: a house left with nothing stops fighting now
  } else if (L) {
    if (choice === "oath" || choice === "oathblade") { L.op = clamp((choice === "oathblade" ? -15 : 0) + 25 + s.hero.stats.presence + (L.traits.includes("coward") ? 10 : 0) - (L.traits.includes("proud") ? 10 : 0), 5, 60); r.liege = "you"; say(s, `${L.name} kneels and swears to you. ${BL.opTier(L.op)} for now.`); }
    else if (choice === "hold") { r.liege = "you"; r.lord = null; r.gar = Math.max(r.gar, 80); say(s, `${L.name} is ransomed home. ${gain(s, { gold: Math.round(H.levy * 0.4) })}.`); }
    else if (choice === "cells") { r.liege = "you"; r.lord = null; r.gar = Math.max(r.gar, 80); BL.addPrisoner(s, { name: L.name, sex: L.sex, kind: "lord", house: p.from, val: Math.round(H.levy * 0.55), from: id }, L); s.realm.houses[p.from].op -= 6; say(s, `${L.name} goes to your cells in chains.`); }
    else { if (BL.bodyLies) BL.bodyLies(s, { k: "lord", n: L.name, sex: L.sex, h: C.HOUSES[p.from] ? p.from : null, hold: id, by: "you" }); r.liege = "you"; r.lord = null; r.gar = Math.max(r.gar, 80); s.infamy += 6; for (const id2 of BL.sworn(s)) s.realm.hold[id2].lord.op -= 4; say(s, `${L.name} is put to death. ${gain(s, { renown: 2 })}. Your own lords watch, and remember.`); chron(s, `Executed ${L.name} at ${hm(id)}.`, true); }
  } else { r.liege = "you"; r.lord = null; r.gar = Math.max(r.gar, 80); }
  if (r.liege === "you" && !r.lord && !r.cast) r.cast = { kind: "knight", name: BL.unlike(s, `Ser ${pick(s, C.NAMES.m)} ${pick(s, C.MINOR_SURNAMES)}`, "m"), skill: ri(s, 2, 5), greedy: chance(s, 0.2) ? 1 : 0, bond: 30 };
  if (kingly === "execute") { s.crown.king.dead = 1; if (id !== "kingsreach") s.crown.king.dies = Math.min(s.crown.king.dies, s.turn); }   // v7.0.1: he was the King wherever you caught him, and the throne's empty now
  r.trouble = null; r.haunt = 0; r.fled = 0;
  const bt = BL.onFall(s, id, choice); if (bt) say(s, bt);
  pop(s);
  if ((id === "kingsreach" || kingly === "kneel") && BL.heldThrone(s) && s.title < 6) { const K = s.crown; if (!K.vacant) { const n = K.king.name, near = "The throne stands empty, and you are sitting nearest to it."; if (kingly) { say(s, near); if (kingly !== "execute") chron(s, kingly === "kneel" ? `${n} took off the crown at Kingsreach and knelt to you.` : `Took ${n} alive at Kingsreach.`, true); } else { say(s, `${n} has fled Kingsreach. ${near}`); chron(s, `${n} fled Kingsreach before you.`, true); } } K.vacant = 1; K.succ = null; K.backing = "you"; K.offered = 1; s.queue.unshift("coronation"); }
  const bodies = s.pendingAfterFall; s.pendingAfterFall = 0;
  if (bodies) push(s, X.raisePending(s, { bodies, champions: [], where: "dungeon", witnesses: 0 }));
  BL.checkHighLord(s); settle(s);
};

ACT.scheme = function (s, o) {
  const id = o.id, r = s.realm.hold[id]; if (!r || !r.lord) return;
  const L = r.lord, h = r.liege, st = s.hero.stats;
  if (!s.realm.houses[h]) { say(s, `${L.name} is no longer sworn to a great house you can turn him from.`); return; }   // v1.4.2: a stale target
  if (o.how === "bribe") {
    const cost = BL.bribeCost(s, id); if (s.gold < cost) { say(s, "You couldn't afford the bribe."); return; }
    s.gold -= cost;
    const p = BL.turnChance(s, id, "bribe");
    if (chance(s, p)) turned(s, id, 35, `${L.name} took your ${fmt(cost)} gold and your offer. ${hm(id)} is sworn to you now.`);
    else { L.op -= 10; s.realm.houses[h].op -= 10; say(s, `${L.name} took the gold and told his liege everything.`); if (chance(s, 0.35)) say(s, declareWar(s, h, 0, { k: "lure" }).trim()); }
  } else {
    const p = BL.turnChance(s, id, "threat");
    if (chance(s, p)) { turned(s, id, 15, `${L.name} looked at your army and bent the knee. ${hm(id)} is sworn to you, out of fear.`); s.infamy += 3; }
    else { L.op -= 20; s.realm.houses[h].op -= 15; say(s, `${L.name} laughed at your threats and sent word to House ${C.HOUSES[h].name}.`); if (chance(s, 0.5)) say(s, declareWar(s, h, 0, { k: "lure" }).trim()); }
  }
};
BL.bribeCost = (s, id) => Math.round(150 + HD(id).levy * 0.25);
BL.turnChance = function (s, id, how) {
  const r = s.realm.hold[id], L = r.lord, st = s.hero.stats;
  if (how === "bribe") return clamp(0.2 + (60 - L.opL) / 120 + st.presence * 0.012 + st.cunning * 0.008 + (L.traits.includes("greedy") ? 0.2 : 0) - (L.traits.includes("loyal") ? 0.3 : 0) - (L.traits.includes("honest") ? 0.1 : 0), 0.03, 0.85);
  const ratio = BL.yourStrength(s) / Math.max(50, r.levy);
  if (ratio < 3) return 0;
  return clamp(0.25 + Math.min(0.4, ratio / 25) + (60 - L.opL) / 200 + (L.traits.includes("coward") ? 0.2 : 0) - (L.traits.includes("proud") ? 0.25 : 0) - (L.traits.includes("glory") ? 0.15 : 0), 0.03, 0.85);
};
function turned(s, id, op, text) {
  const r = s.realm.hold[id], h = r.liege; r.liege = "you"; r.lord.op = op;
  const H = s.realm.houses[h];   // v1.4.1: a lord with no great house above him (or already yours) has no one to anger
  if (H) H.op -= 25;
  say(s, text); chron(s, `${r.lord.name} of ${hm(id)} swore to you.`, true); if (C.HOUSES[h]) news(s, `${r.lord.name} abandons House ${C.HOUSES[h].name}.`);
  if (H && H.op < -20 && chance(s, 0.45)) say(s, declareWar(s, h, 0, { k: "lure" }).trim());
  BL.checkHighLord(s);
}
ACT.cover = function (s, o) {
  const how = o.how || "rumours", st = s.hero.stats, N = s.night;
  if (how === "rumours") {
    const cost = Math.round(15 + s.suspicion / 2); s.gold = Math.max(0, s.gold - cost);
    if (chance(s, 0.35 + st.cunning * 0.03)) { const d = ri(s, 18, 24); s.suspicion = clamp(s.suspicion - d, 0, 100); if (N) N.trail = Math.max(0, N.trail - 10); say(s, `For ${fmt(cost)} gold the talk in the taverns turned to someone else. -${d} suspicion${N && N.unlocked ? ", -10 trail" : ""}.`); }
    else { let t = `The rumours didn't take. ${gain(s, { suspicion: 6 })}.`; if (chance(s, 0.3)) t += ` One was traced back to you. ${gain(s, { infamy: 3 })}.`; say(s, `You spent ${fmt(cost)} gold on rumours. ${t}`); }
  } else if (how === "bribe") {
    const cost = Math.max(25, Math.round(s.suspicion * 5)); s.gold = Math.max(0, s.gold - cost);
    const d = ri(s, 20, 25); s.suspicion = clamp(s.suspicion - d, 0, 100);
    say(s, `${fmt(cost)} gold went to a clerk, a priest and the watch captain. -${d} suspicion.`);
    if (chance(s, 0.15)) s.flags.bribeTalks = s.turn + ri(s, 2, 5);
  } else {
    const cost = 30; s.gold = Math.max(0, s.gold - cost);
    const d = ri(s, 12, 16); s.suspicion = clamp(s.suspicion - d, 0, 100);
    if (N) { N.trail = Math.max(0, N.trail - 25); N.alibi = 1; }
    say(s, `You were seen everywhere a decent ${s.title >= 4 ? "lord" : "soul"} should be: chapel, market, a wedding feast. -${d} suspicion${N && N.unlocked ? ", -25 trail, and an iron alibi tonight" : ""}. -${cost} gold.`);
  }
};
BL.coverInfo = function (s) {
  const st = s.hero.stats;
  return {
    rumours: { cost: Math.round(15 + s.suspicion / 2), odds: Math.round(clamp(0.35 + st.cunning * 0.03, 0, 1) * 100), gain: "-18 to -24 suspicion", risk: "If it fails, you're the rumour: more suspicion, sometimes infamy." },
    bribe: { cost: Math.max(25, Math.round(s.suspicion * 5)), odds: 100, gain: "-20 to -25 suspicion", risk: "One in seven talks later, and it comes back." },
    alibi: { cost: 30, odds: 100, gain: "-12 to -16 suspicion, -25 trail", risk: "No risk. The rider's trail loses 25, and tonight's night deed gets an iron alibi.", ok: s.renown >= 10 || st.presence >= 10, why: "Needs 10 renown or 10 Presence: nobody notices a nobody." }
  };
};

/* ================= battle results that matter to the realm ================= */
const CHAIN = X.CHAIN;
CHAIN.trouble = function (s, res, b) {
  const id = b.war && b.war.id; if (!id) return;
  const r = s.realm.hold[id];
  if (res === "won") {
    const kind = r.trouble && r.trouble.kind;
    if (kind === "rebel" && r.lord) { r.lord.op = 30; say(s, `${r.lord.name} kneels again, bloodied and sullen.`); }
    clearTrouble(s, id, "by your own hand"); s.renown += 2;
  } else if (r.trouble) r.trouble.men = Math.round(r.trouble.men * 0.85);
};
CHAIN.warfield = function (s, res, b) {
  const W = s.warp; if (!W) return;
  const id = W.target;
  for (const u of W.levies) { const bu = b.you.units.find(x => x.from === u.from); u.m0 = u.men; u.men = bu ? bu.men : 0; }
  W.levies = W.levies.filter(u => !(b.turned || []).includes(u.from));
  s.realm.hold[id].levy = Math.max(0, Math.round(b.them.units.reduce((a, u) => a + u.men, 0)));
  if (res === "won") { say(s, `The road to ${hm(id).replace(/^The /, "the ")} is open.`); beginSiege(s, id, BL.defenders(s, id).gar * 0.7); }
  else { s.siege = { target: id, gar: 0, food: 0, seasons: 0, levies: W.levies, supply: "haul" }; endSiege(s, false); s.warp = null; say(s, "Your banners scatter home."); }
};
CHAIN.storm = function (s, res, b) {
  const S2 = s.siege; if (!S2) return;
  S2.gar = Math.max(0, b.them.units.reduce((a, u) => a + u.men, 0));
  for (const u of S2.levies) { const bu = b.you.units.find(x => x.from === u.from); u.men = bu ? bu.men : 0; }
  if (res === "won") { s.siegeBodies = (s.siegeBodies || 0); fall(s, S2.target, "storm"); }
  else { say(s, `The assault on ${hm(S2.target)} failed. The siege goes on.`); BL.siegeTake(s, S2, 1); S2.seasons++; S2.mor = Math.min(100, (S2.mor || 60) + 8); if (S2.food <= 0) fall(s, S2.target, "starved"); }
};
CHAIN.relief = function (s, res, b) {
  const S2 = s.siege; if (!S2) return;
  for (const u of S2.levies) { const bu = b.you.units.find(x => x.from === u.from); u.men = bu ? bu.men : 0; }
  for (const bu of b.you.units) if (bu.ally && bu.from && s.realm.hold[bu.from] && !S2.levies.some(u => u.from === bu.from)) { const r = s.realm.hold[bu.from]; r.levy = Math.max(0, r.levy - Math.max(0, (bu.m0 || bu.men) - bu.men)); }   // v3.0.3
  const h = s.realm.hold[S2.target].liege, rid = (b.war && b.war.riders) || [h];
  if (res === "won") { for (const x of rid) if (s.realm.houses[x]) s.realm.houses[x].weary += 2; S2.mor = Math.max(0, (S2.mor || 60) - 12); say(s, "The relief army is broken. The siege goes on, and the walls saw it."); }
  else { say(s, `The relief army broke your siege of ${hm(S2.target)}.`); endSiege(s, false); }
};
CHAIN.relieve = function (s, res, b) {
  const id = b.war && b.war.id, h = b.war && b.war.house; const R = s.realm;
  if (res === "won") { R.threats = R.threats.filter(t => !(t.id === id && t.house === h)); if (R.houses[h]) R.houses[h].weary += 2.5; say(s, `The siege of ${hm(id)} is broken.`); chron(s, `Broke House ${C.HOUSES[h].name}'s siege of ${hm(id)}.`, true); }
  else { const t = R.threats.find(x => x.id === id); if (t) t.left = Math.max(1, t.left - 1); say(s, `You couldn't break the siege of ${hm(id)}.`); }
};
// after any battle: banner losses go home with the levies, turncoats change sides
BL.onBattleEnd = function (s, b) {
  if (!s.realm) return;
  for (const id of b.turned || []) {
    const r = s.realm.hold[id]; if (!r || !r.lord || r.liege !== "you") continue;
    const enemyHouse = b.war && b.war.id ? s.realm.hold[b.war.id].liege : null;
    if (enemyHouse && enemyHouse !== "you") { r.liege = enemyHouse; r.lord.op = 0; chron(s, `${r.lord.name} betrayed you in battle and went over to House ${C.HOUSES[enemyHouse].name}.`, true); news(s, `${r.lord.name} turns ${r.lord.sex === "f" ? "her" : "his"} cloak.`); say(s, `${hm(id)} is lost: ${r.lord.name} betrayed you in the battle, and has taken it over to House ${C.HOUSES[enemyHouse].name}.`); }
    else { r.lord.op = 0; startTrouble(s, id, "rebel"); }
  }
  { const T = (b.turned || []).filter(id => s.realm.hold[id] && s.realm.hold[id].lord); if (T.length && s.title >= 4 && !s.queue.some(q => /^lord_turned/.test(q))) s.queue.unshift("lord_turned:" + T[0] + ":" + (T[1] || "")); }   // v6.0.0: it was one line in a battle report
  if (!s.siege && !s.warp) for (const u of b.you.units) if (u.ally && u.from && s.realm.hold[u.from]) { const r = s.realm.hold[u.from]; r.levy = Math.max(0, r.levy - Math.max(0, (u.m0 || u.men) - u.men)); }
  const won = b.result === "won";
  for (const id of BL.sworn(s)) if (b.you.units.some(u => u.from === id)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op + (won ? 4 : -4), 0, 100);
  if (b.war && b.war.id && !won && b.result !== "declined") { const h = s.realm.hold[b.war.id].liege; if (h !== "you" && s.realm.houses[h]) s.realm.houses[h].weary = Math.max(0, s.realm.houses[h].weary - 1); }
  if (b.war && b.war.id && won) { const h = s.realm.hold[b.war.id].liege; if (h !== "you" && s.realm.houses[h]) s.realm.houses[h].weary += 1.5; }
};

/* ================= peace, fealty, gifts ================= */
BL.peaceCost = (s, h) => Math.max(80, Math.round(200 + BL.houseStrength(s, h) * 0.02 - s.realm.houses[h].weary * 60));
BL.suePeace = function (s, h) {
  const W = s.realm.houses[h]; if (!W.war) return "";
  const cost = BL.peaceCost(s, h); if (s.gold < cost) return "You can't afford their price.";
  s.gold -= cost; peaceDone(s, h, "gold");
  return `Peace with House ${C.HOUSES[h].name}, for ${fmt(cost)} gold.`;
};
function peaceDone(s, h, how) {
  const W = s.realm.houses[h]; BL.endWar(W); W.truce = s.turn + 12; W.op = Math.max(W.op, -20);
  const relieved = new Set(s.realm.threats.filter(t=>t.house===h).map(t=>t.id));
  s.realm.threats = s.realm.threats.filter(t => t.house !== h);
  for (const t of s.realm.threats) relieved.delete(t.id); // Another house still besieges this keep.
  if (s.siege && s.realm.hold[s.siege.target].liege === h) endSiege(s, false);
  s.realm.campaigns = s.realm.campaigns.filter(c => !(c.target.kind === "holding" && s.realm.hold[c.target.id] && s.realm.hold[c.target.id].liege === h) && !(c.target.kind === "threat" && relieved.has(c.target.id)));
  chron(s, `Made peace with House ${C.HOUSES[h].name}${how === "keep" ? ", at the price of a keep" : how === "hostage" ? ", and gave a hostage" : how === "wed" ? ", sealed by a marriage" : ""}.`); news(s, `Peace between ${BL.heroName(s)} and House ${C.HOUSES[h].name}.`);
}
/* v3.0.7 (Renzio OK'd, 20 Dec: "peace on terms"): suing for peace offers four prices. Gold (as before); a keep on the border
   (the cheapest one of yours near their lands: they like you better for it); a hostage (a child of yours, 6-15, goes to their hall
   as a ward until grown: if you break the peace, their life is in House X's hands); or a marriage (a grown child or a sibling
   marries into their house, no dowry: kin from then on). */
BL.peaceKeep = function (s, h) {
  const near = new Set(BL.houseHoldings(s, h).flatMap(id => [HD(id).prov].concat(C.PROVINCES[HD(id).prov].adj)));
  const seat = BL.seatOf ? BL.seatOf(s) : null;
  return BL.mineAll(s).filter(id => id !== seat && !HD(id).seat && id !== "kingsreach" && near.has(HD(id).prov) && !s.realm.threats.some(t => t.id === id)).sort((a, b) => HD(a).levy - HD(b).levy)[0] || null;
};
BL.peaceHostages = s => s.dyn ? BL.kids(s).filter(k => k.id!=null && !k.held && !k.betrothed && !k.ward && !k.out && !k.spouse && BL.heir(s) !== k && BL.kidAge(s, k) >= 6 && BL.kidAge(s, k) < C.ADULT) : [];
BL.peaceWeds = s => {
  if (!s.dyn) return [];
  const eligible=k=>k?.alive && k.id!=null && !k.held && !k.ward && !k.out && !k.spouse && !k.betrothed && BL.kidAge(s,k)>=C.WED_AGE;
  return BL.kids(s).filter(k=>eligible(k)&&BL.heir(s)!==k).concat((s.dyn.sibs||[]).filter(k=>eligible(k)&&!k.landed));
};
// The messengers who carried the white flag will reopen talks for one year.
// Nobody is released until all terms have been checked again at signature.
BL.whitePeace = function(s,h) {
  const W=s.realm?.houses[h], a=W?.whiteFlag;
  if (!W?.war || !a || !(a.until>s.turn) || !BL.houseHoldings(s,h).length || s.pending || s.tbc || s.tbcAsk) return null;
  const ours=(s.held||[]).filter(c=>c.house===h && BL.heldWho(s,c)?.held===c.id);
  const theirs=(s.court?.prisoners||[]).filter(p=>p.house===h);
  return {a,ours,theirs,cost:Math.ceil(BL.peaceCost(s,h)*.75)};
};
BL.peaceTerm = function (s, h, kind, ref) {
  const W = s.realm.houses[h]; if (!W || !W.war) return "";
  if (kind === "gold") return BL.suePeace(s, h);
  if (kind === "white") {
    const pact=BL.whitePeace(s,h);
    if (!pact || String(pact.a.cid)!==String(ref) || s.gold<pact.cost) return "";
    s.gold-=pact.cost;
    for (const p of pact.theirs) BL.judge(s,p.id,"exchange");
    for (const c of pact.ours) BL.freeCaptive(s,c,"the peace of the white flag");
    peaceDone(s,h,"white");
    const freed=pact.ours.length+pact.theirs.length;
    const t=`The white flag that brought ${pact.a.name} and ${pact.a.other} home now hangs in the rafters at ${hm(pact.a.at)}. House ${C.HOUSES[h].name} has made peace.${freed?` ${freed} more freed.`:""} −${fmt(pact.cost)} gold.`;
    chron(s,t,true);return t;
  }
  if (kind === "keep") { const id = BL.peaceKeep(s, h); if (!id || id !== ref) return "That keep can't be given now.";
    peaceDone(s, h, "keep"); const r = s.realm.hold[id]; loseHolding(s, id, h, `${hm(id)} passes to House ${C.HOUSES[h].name} as the price of peace.`); r.lord.op = 30; W.op = clamp(W.op + 10, -100, 100);
    return `Peace with House ${C.HOUSES[h].name}. ${hm(id)} is theirs now; they think better of you for it (+10).`; }
  if (kind === "hostage") { const k = BL.peaceHostages(s).find(x => x.id === +ref); if (!k) return "";
    peaceDone(s, h, "hostage"); k.ward = h; k.hostage = 1; k.edu = null; k.tutor = null; W.op = clamp(W.op + 5, -100, 100);
    return `Peace with House ${C.HOUSES[h].name}. ${k.name} rides to ${C.HOUSES[h].head}'s hall as a hostage, to come home grown. Keep the peace.`; }
  if (kind === "wed") { const k = BL.peaceWeds(s).find(x => x.id === +ref); if (!k) return "";
    const t = BL.peaceMarry(s,k,h); if (!t) return "";
    peaceDone(s,h,"wed");
    return `Peace with House ${C.HOUSES[h].name}, sealed by a marriage. ${t}`; }
  return "";
};
BL.peaceDone = peaceDone;
// v7.12.1 (Renzio): bending the knee in a war is a surrender, and it says so, with what goes with it. A crowned head never does it
BL.canYield = (s, h) => s.title >= 6 || (s.crown && s.crown.house === "you") ? "A crown kneels to nobody." : !s.realm.houses[h] || BL.houseStand && BL.houseStand(s, h) !== "free" ? "There's nobody there to kneel to." : "";
BL.yieldLine = (s, h) => { const L = s.realm.liege, was = L && L !== h && C.HOUSES[L] ? ` Your oath to House ${C.HOUSES[L].name} ends.` : ""; return `The war ends and you keep your lands, but you lose your freedom. House ${C.HOUSES[h].name} becomes your liege and calls you to its wars.${was} Breaking the oath later costs you your good name.`; };
BL.swearFealty = function (s, h) {
  const W = s.realm.houses[h], no = BL.canYield(s, h); if (no) return no;
  BL.endWar(W); W.op = Math.max(W.op, 10); W.truce = s.turn + 12; s.realm.liege = h;
  s.realm.threats = s.realm.threats.filter(t => t.house !== h);
  if (s.siege && s.realm.hold[s.siege.target].liege === h) endSiege(s, false);
  chron(s, `Swore fealty to House ${C.HOUSES[h].name}.`, true); news(s, `${BL.heroName(s)} kneels to House ${C.HOUSES[h].name}.`);
  return `You bent the knee to House ${C.HOUSES[h].name}. You keep what you hold, as their sworn ${s.hero.sex === "f" ? "lady" : "lord"}.`;
};
BL.renounce = function (s) { const h = s.realm.liege; if (!h) return ""; s.realm.liege = null; s.realm.houses[h].op -= 30; s.infamy += 3; chron(s, `Renounced your oath to House ${C.HOUSES[h].name}.`, true); return `You are no longer sworn to House ${C.HOUSES[h].name}.`; };
BL.giftCost = (s, id) => Math.round(30 + s.realm.hold[id].levy * 0.02);
BL.gift = function (s, id) {
  const r = s.realm.hold[id]; if (!r.lord || r.liege !== "you") return "";
  if (r.lord.gift === s.turn) return "You've sent a gift this season already.";
  const cost = BL.giftCost(s, id); if (s.gold < cost) return "Not enough gold.";
  s.gold -= cost; r.lord.gift = s.turn; r.lord.op = clamp(r.lord.op + (r.lord.traits.includes("greedy") ? 12 : 8), 0, 100);
  return `${r.lord.name} thanks you for the gift (${fmt(cost)} gold).`;
};

/* ================= sending lords on campaign ================= */
BL.awayCompanies = s => s.realm ? [].concat(...s.realm.campaigns.map(c => c.cos || [])) : [];
// v1.5.9 (Renzio): several lords can ride together; a target already being fought leaves the list
BL.inField = (s, id) => s.realm.campaigns.some(c => c.lord === id || (c.with || []).includes(id)) || !!(s.siege && (s.siege.levies || []).some(u => u.from === id));   // v3.0.2: or at your siege
BL.campaignTargets = s => _campT(s).filter(t => !s.realm.campaigns.some(c => c.target.kind === t.kind && c.target.id === t.id) && !(t.kind === "holding" && s.siege && s.siege.target === t.id));   // v3.0.3: not the keep your own army sits before
const _campT = s => [...s.realm.threats.map(t => ({ kind: "threat", id: t.id, men: t.men })), ...BL.troubles(s).map(id => ({ kind: "trouble", id, men: s.realm.hold[id].trouble.men })),
  ...BL.warTargets(s).filter(id => !BL.crownHouse(s, s.realm.hold[id].liege)).map(id => ({ kind: "holding", id, men: BL.defenders(s, id).field })).sort((a, b) => a.men - b.men)];
BL.sendCampaign = function (s, o) {
  const R = s.realm, L = R.hold[o.lord] && R.hold[o.lord].lord; if (!L || R.hold[o.lord].liege !== "you") return "Choose a sworn lord.";
  if (BL.inField(s, o.lord)) return `${L.name} is already in the field.`;
  const withL = (o.with || []).filter(id => id !== o.lord && R.hold[id] && R.hold[id].lord && R.hold[id].liege === "you" && !BL.inField(s, id));
  if (R.campaigns.some(c => c.target.kind === o.target.kind && c.target.id === o.target.id)) return "Someone is already on that task.";
  if (o.target.kind === "holding") { const h = R.hold[o.target.id].liege; say(s, declareWar(s, h, 1, { id: o.target.id }).trim()); }
  const co = o.co ? s.companies.find(c => c.id === o.co && c.captain) : null;
  const ward = o.wall && BL.wallById ? BL.wallById(s, o.wall) : null;
  if (ward && R.campaigns.some(c => c.wall === ward.id)) return `${ward.name} is already in the field.`;
  R.campaigns.push({ lord: o.lord, target: o.target, orders: o.orders || "careful", wall: ward ? ward.id : null, with: withL, co: co ? co.id : null, cos: (o.cos || []).filter(id => s.companies.some(c => c.id === id)), left: 1, stage: "march" });
  L.op = clamp(L.op + (L.traits.includes("glory") ? 6 : 3) - (co && L.traits.includes("proud") ? 10 : 0), 0, 100);
  if (ward) L.op = clamp(L.op + (L.traits.includes("proud") ? -4 : 4), 0, 100);
  for (const id of withL) { const L2 = R.hold[id].lord; L2.op = clamp(L2.op + (L2.traits.includes("glory") ? 6 : 3), 0, 100); }
  return `${L.name}${withL.length ? ` and ${withL.map(id => R.hold[id].lord.name).join(" and ")}` : ""} ride${withL.length ? "" : "s"} out${ward ? ` with ${ward.name} of the Pillars` : ""}${co ? ` ${ward ? "and" : "with"} ${co.captain.name} at ${L.sex === "f" ? "her" : "his"} side` : ""}.`;
};
/* v1.8.29: one place for a campaign's strengths, used by the season's roll and by the odds Send a lord shows.
   c: a campaign ({ lord, with, cos, co, wall, target, stage }). gone: the task is already over. */
function campPower(s, c) {
  const R = s.realm, r = R.hold[c.lord], L = r.lord, co = c.co ? s.companies.find(x => x.id === c.co) : null, ward = c.wall && BL.wallById ? BL.wallById(s, c.wall) : null, minder = ward || (co && co.captain);
  let enemy = 0, terrain = "plains", tname = "", gone = "";
  const t = c.target;
  if (t.kind === "trouble") { const tr = R.hold[t.id].trouble; if (!tr) gone = "trouble"; else { enemy = tr.men * (tr.kind === "bandits" ? 0.75 : tr.kind === "raiders" ? 0.9 : 0.85); tname = `${C.TROUBLES[tr.kind].name.toLowerCase()} at ${hm(t.id)}`; terrain = HD(t.id).terrain; } }
  else if (t.kind === "threat") { const th = R.threats.find(x => x.id === t.id); if (!th) gone = "threat"; else { enemy = th.men * 0.95 * C.HOUSES[th.house].q; tname = `House ${C.HOUSES[th.house].name}'s siege of ${hm(t.id)}`; terrain = HD(t.id).terrain; } }
  else { const tr = R.hold[t.id]; if (tr.liege === "you") gone = "mine"; else { const D = BL.defenders(s, t.id); enemy = (c.stage === "siege" ? 0 : D.field * 0.9 * D.q); tname = hm(t.id); terrain = HD(t.id).terrain; } }
  const lent = (c.cos || []).map(id => s.companies.find(x => x.id === id)).filter(Boolean);
  const withIds = (c.with || []).filter(id => R.hold[id] && R.hold[id].lord && R.hold[id].liege === "you"), allies = withIds.map(id => R.hold[id]);
  const mine = r.levy * 0.85 * (HD(c.lord).q || 1) + withIds.reduce((a, id) => a + R.hold[id].levy * 0.85 * (HD(id).q || 1), 0) + lent.reduce((a, x) => a + x.men * C.UNITS[x.type].power * C.GEAR[x.gear].mult * BL.capMult(x) * (BL.knackMult ? BL.knackMult(x, BL.knackKinds({ att: "you", terrain, foe: t.kind === "trouble" && R.hold[t.id].trouble ? R.hold[t.id].trouble.kind : "host" })) * BL.stdMult(x) : 1), 0);
  const ratio = mine / Math.max(1, enemy), glory = L.traits.includes("glory");
  const gen = (L.gen + (minder ? (minder.skill || 0) / 3 : 0)) * 0.04;
  const mu = Math.log(Math.max(1e-6, ratio)) * 1.6 + gen + (glory ? 0.1 : 0);
  return { gone, co, ward, minder, enemy, tname, terrain, lent, withIds, allies, mine, ratio, mu };
}
const phi = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x / 2); return x >= 0 ? (1 + y) / 2 : (1 - y) / 2; };
/* v1.8.29 (Renzio): the odds Send a lord shows, worked out the way the season rolls it. o: { lord, with, co, cos, wall, target, orders }.
   win: chance of winning the fight (the field battle before a siege); wait: careful orders and too weak, so he holds back instead;
   siege: seasons of siege after the field (holdings); coward: a coward may hold back anyway (60% while under 1.6 to 1, no minder). */
BL.campaignOdds = function (s, o) {
  const R = s.realm; if (!R.hold[o.lord] || !R.hold[o.lord].lord) return null;
  const c = { lord: o.lord, with: o.with || [], cos: o.cos || (o.co ? [o.co] : []), co: o.co || null, wall: o.wall || null, target: o.target, stage: "march" };
  // the roll comes at the end of the season, after levies grow back (+7% of full) and trouble grows (+8%): look ahead to then
  const keep = [];
  for (const id in R.hold) { const r = R.hold[id], H = HD(id); keep.push([r, r.levy, r.trouble ? r.trouble.men : null]); r.levy = Math.min(H.levy, Math.round(r.levy + H.levy * 0.07)); if (r.trouble) r.trouble.men = BL.troubleGrown(id, r.trouble.men); }
  let P; try { P = campPower(s, c); } finally { for (const [r, lv, tm] of keep) { r.levy = lv; if (tm != null && r.trouble) r.trouble.men = tm; } }
  if (P.gone) return null; const L = R.hold[o.lord].lord;
  const win = P.enemy > 0 ? clamp(Math.round(phi(P.mu / 0.8) * 100), 1, 99) : 100;
  const diff = BL.oddsLabel(win);
  const wait = P.enemy > 0 && (o.orders || "careful") === "careful" && P.ratio < 1.3 && !L.traits.includes("glory");
  const coward = P.enemy > 0 && L.traits.includes("coward") && P.ratio < 1.6 && !P.minder;
  return { win, diff, wait, coward, ratio: P.ratio, mine: Math.round(P.mine), enemy: Math.round(P.enemy), siege: o.target.kind === "holding" ? Math.max(0, BL.holdout(s, o.target.id) - 1) : 0 };
};
function campaignsTick(s) {
  const R = s.realm;
  R.campaigns = R.campaigns.filter(c => {
    const r = R.hold[c.lord]; if (!r || !r.lord || r.liege !== "you") return false;
    const L = r.lord, P = campPower(s, c), t = c.target;
    if (P.gone === "trouble") { say(s, `${L.name} found the trouble at ${hm(t.id)} already over and rode home.`); return false; }
    if (P.gone === "threat") { say(s, `${L.name} arrived at ${hm(t.id)} to find the siege already over.`); return false; }
    if (P.gone) return false;
    const { co, ward, minder, enemy, tname, lent, allies, ratio } = P; c.with = P.withIds;
    const glory = L.traits.includes("glory"), coward = L.traits.includes("coward"), honest = L.traits.includes("honest") || !!minder;
    // talking a rebel down
    if (t.kind === "trouble" && R.hold[t.id].trouble.kind === "rebel" && c.orders === "talk" && chance(s, 0.35 + s.hero.stats.presence * 0.02)) {
      clearTrouble(s, t.id, `by ${L.name}'s words`); R.hold[t.id].lord.op = 30; say(s, `Dispatch from ${L.name}: the rebel at ${hm(t.id)} was talked down without a blow.`); return false;
    }
    const holdBack = (c.orders === "careful" && ratio < 1.3 && !glory) || (coward && ratio < 1.6 && !minder && chance(s, 0.6));
    if (enemy > 0 && holdBack) { say(s, `Dispatch from ${L.name}: "There are too many of them for me: ${tname}. I hold my ground and await your word."`); c.wait = (c.wait || 0) + 1; return c.wait < 3; }
    let won = true, lossY = 0, lossT = 0;
    if (enemy > 0) {
      const x = P.mu + gauss(s) * 0.8;   // v1.8.29: BL.campaignOdds shows exactly this roll
      won = x > 0; lossY = clamp(0.06 + 0.12 * sig(-x * 1.5), 0.04, 0.35); lossT = clamp(0.1 + 0.25 * sig(x * 1.5), 0.05, 0.5);
      r.levy = Math.round(r.levy * (1 - lossY)); for (const h of allies) h.levy = Math.round(h.levy * (1 - lossY)); for (const x2 of lent) x2.men = Math.round(x2.men * (1 - lossY));
      s.companies = s.companies.filter(x2 => x2.men > 0);
    }
    const realLoss = Math.round((r.levy / Math.max(0.01, 1 - lossY)) * lossY);
    const reported = honest ? realLoss : Math.round(realLoss * 0.55);
    const lossTxt = `${fmt(reported)} men lost${honest ? "" : ` (${L.sex === "f" ? "her" : "his"} count)`}`;
    if (minder && !ward && chance(s, won ? 0.03 : 0.1)) { say(s, `${minder.name}, captain of ${co.name}, fell at ${L.name}'s side.`); chron(s, `${minder.name} fell beside ${L.name}.`); co.captain = BL.ownCo(co) && BL.weighty && BL.weighty(minder) ? null : BL.newCaptain(s, { traits: 1, bond: 25 }); if (!co.captain) { co.raise = 1; co.vacant = 1; } if (BL.officerFell) BL.officerFell(s, co, minder, `beside ${L.name}`); }
    else if (ward && chance(s, (won ? 0.02 : 0.06) * BL.swordGuard(ward))) { say(s, `${ward.name} of the Pillars fell at ${L.name}'s side.`); BL.wallFall(s, ward, `beside ${L.name}`); }
    else if (minder) bond(minder, won ? 5 : 2);
    let loot = won && enemy > 0 ? Math.round(enemy * rf(s, 0.2, 0.45)) : 0;
    const greedy = L.traits.includes("greedy") && !minder, cruel = L.traits.includes("cruel") && !minder;
    for (const h of allies) h.lord.op = clamp(h.lord.op + (won ? 3 : -4), 0, 100);
    if (!won) { L.op = clamp(L.op - 6, 0, 100); say(s, `Dispatch from ${L.name}: beaten ${t.kind === "holding" ? "at" : "by"} ${tname}. ${lossTxt}.`); return false; }
    if (t.kind === "trouble") { clearTrouble(s, t.id, `by ${L.name}`); }
    if (t.kind === "threat") { const th = R.threats.find(x2 => x2.id === t.id); if (th) { R.houses[th.house].weary += 2; R.threats = R.threats.filter(x2 => x2 !== th); } }
    if (t.kind === "holding") {
      const tr = R.hold[t.id];
      if (c.stage !== "siege") { tr.levy = Math.round(tr.levy * (1 - lossT)); c.stage = "siege"; c.food = BL.holdout(s, t.id) - 1; say(s, `Dispatch from ${L.name}: won the field before ${tname} (${lossTxt}). Siege begun.`); return true; }
      if (--c.food > 0) { say(s, `Dispatch from ${L.name}: the siege of ${tname} goes on.`); return true; }
      const old = tr.liege; R.houses[old].weary += 3;
      if (L.traits.includes("ambitious") && !minder && chance(s, 0.45)) {
        tr.liege = "you"; tr.lord = genLord(s, t.id, {}); tr.lord.name = BL.unlike(s, `${L.sex === "f" ? "Lady" : "Lord"} ${BL.freshFirst(s, L.sex === "f" ? "f" : "m")} ${L.house}`, L.sex); tr.lord.house = L.house; if (L.banner) tr.lord.banner = { ...L.banner }; tr.lord.traits = ["ambitious"]; tr.lord.op = clamp(L.op - 15, 0, 100);
        say(s, `Dispatch from ${L.name}: ${tname} has fallen, and ${L.sex === "f" ? "she" : "he"} has given it to ${L.sex === "f" ? "her" : "his"} own kin. It's sworn to you, but House ${L.house} grows strong.`);
      } else {
        tr.liege = "you"; if (tr.lord) tr.lord.op = 25; else { tr.lord = null; tr.gar = 80; tr.cast = { kind: "knight", name: BL.unlike(s, `Ser ${pick(s, C.NAMES.m)} ${pick(s, C.MINOR_SURNAMES)}`, "m"), skill: ri(s, 2, 5), greedy: chance(s, 0.2) ? 1 : 0, bond: 30 }; }
        say(s, `Dispatch from ${L.name}: ${tname} has fallen and is yours.`);
      }
      chron(s, `${L.name} took ${tname} in your name.`, true); news(s, `${tname} falls to ${BL.heroName(s)}'s banners.`);
      s.renown += 3; L.op = clamp(L.op + 8, 0, 100); BL.checkHighLord(s);
    } else say(s, `Dispatch from ${L.name}: victory over ${tname}. ${lossTxt}.`);
    if (loot) { if (greedy) say(s, `He reports little loot. (He's greedy and no one was watching.)`.replace(/He's greedy and no one was watching\./, "Nobody was there to count it.")); else say(s, `Your share of the loot: ${gain(s, { gold: Math.round(loot * 0.5) })}.`); }
    if (cruel) { s.infamy += 3; say(s, `Word comes back that ${L.name}'s men burned villages along the way, in your name. +3 infamy.`); }
    L.op = clamp(L.op + 4, 0, 100); s.renown += 1;
    return false;
  });
}

/* ================= garrisons and castellans ================= */
BL.setGarrison = function (s, id, n) {
  const r = s.realm.hold[id]; if (r.liege !== "you" || r.lord) return "";
  const max = Math.round(HD(id).levy * 0.5); n = clamp(Math.round(n), 0, max);
  const add = n - r.gar; if (add > 0) { const cost = add * 2; if (cost > s.gold) { n = r.gar + Math.floor(s.gold / 2); s.gold -= (n - r.gar) * 2; } else s.gold -= cost; }
  r.gar = n; return `${hm(id)} garrison: ${fmt(n)} men.`;
};
BL.knightCandidates = s => { if (!s.knightPool || s.knightPool.t !== s.turn) { s.knightPool = { t: s.turn, list: [] }; for (const _ of [0, 1]) s.knightPool.list.push({ kind: "knight", name: BL.unlike(s, `Ser ${pick(s, C.NAMES.m)} ${pick(s, C.MINOR_SURNAMES)}`, "m"), skill: ri(s, 2, 7), greedy: chance(s, 0.22) ? 1 : 0, bond: ri(s, 15, 35), cost: 0 }); s.knightPool.list.forEach(k => k.cost = 25 + k.skill * 10); } return s.knightPool.list; };
BL.castellanOptions = function (s, id) {
  const out = BL.knightCandidates(s).map((k, i) => ({ key: "k" + i, who: k, label: `${k.name}, household knight`, desc: `Command ${k.skill}. ${fmt(k.cost)} gold, then 10 a season. You know little else about him.` }));
  for (const st of s.realm.standouts) out.push({ key: "v" + st.id, who: st, label: `${st.name}, veteran`, desc: `Command ${st.skill}, ${BL.bondTier(st.bond)}. Promoted from the ranks.` });
  if (s.companion && s.companion.alive && !BL.mineAll(s).some(i => s.realm.hold[i].cast && s.realm.hold[i].cast.kind === "companion")) out.push({ key: "c", who: { kind: "companion", name: s.companion.name, skill: 4, greedy: 0, bond: s.companion.bond }, label: X.cap ? X.cap(s.companion.name) : s.companion.name, desc: "Has always known what you are. Never betrays you." });
  return out;
};
BL.setCastellan = function (s, id, key) {
  const r = s.realm.hold[id], o = BL.castellanOptions(s, id).find(x => x.key === key); if (!o) return "";
  if (key[0] === "k") { if (s.gold < o.who.cost) return "Not enough gold."; s.gold -= o.who.cost; s.knightPool.list = s.knightPool.list.filter(k => k !== o.who); }
  if (key[0] === "v") s.realm.standouts = s.realm.standouts.filter(x => x !== o.who);
  r.cast = { kind: o.who.kind || "veteran", name: o.who.name, skill: o.who.skill, greedy: o.who.greedy || (o.who.traits && o.who.traits.includes("greedy")) ? 1 : 0, bond: o.who.bond || 30 };
  return `${r.cast.name} now holds ${hm(id)} for you.`;
};

/* ================= captains ================= */
BL.captainsAfterBattle = function (s, b) {
  const won = b.result === "won", big = b.start.them >= 300;
  for (const c of s.companies) {
    const k = c.captain; if (!k || !k.traits || !b.you.units.some(u => u.co === c.id)) continue;
    k.battles++; bond(k, won ? 3 : 1);
    if (k.traits.includes("greedy") && !k.known.includes("greedy") && chance(s, 0.12)) { k.known.push("greedy"); say(s, `You catch ${k.name} with a hand in the pay chest. Greedy, it turns out.`); }
    const die = (won ? 0.015 : 0.05) * (k.traits.includes("bold") ? 2 : 1) * (big ? 1.4 : 1) * (k.traits.includes("cautious") ? 0.6 : 1);
    if (chance(s, die)) {
      say(s, `${k.name}, captain of ${c.name}, fell during the fighting at ${C.PLACES[b.place]?.name || b.name}.`); chron(s, `Captain ${k.name} of ${c.name} fell during the fighting at ${C.PLACES[b.place]?.name || b.name}.`, k.bond >= 60);
      const st = BL.ownCo(c) && s.realm && s.realm.standouts.shift();
      c.captain = st ? Object.assign(st, { since: s.turn }) : BL.newCaptain(s, { bond: 20 });
      say(s, `${c.captain.name} takes command of ${c.name}.`);
    } else if (k.skill < 10 && chance(s, won ? 0.12 : 0.06)) { k.skill++; }
  }
  if (won && s.realm && chance(s, 0.35) && s.realm.standouts.length < 4) {
    const v = BL.newCaptain(s, { bond: ri(s, 35, 55), skill: ri(s, 3, 7) }); v.from = BL.fieldName(b); s.realm.standouts.push(v);
    say(s, `${v.name} stood out at ${BL.fieldName(b)}. Someone to remember when a company needs a captain.`);
  }
};
function captainsSeason(s) {
  for (const c of s.companies) {
    const k = c.captain; if (!k || !k.traits) continue;
    if (k.traits.includes("loyal")) bond(k, 1);
    if (s.season === 0) { k.age++; if (k.age > 58 && chance(s, 0.25) && !(BL.capRetires && BL.capRetires(s, c, k))) { say(s, `${k.name} is too old for the saddle and retires from ${c.name}.`); chron(s, `${k.name} retired from ${c.name}.`); const v = BL.ownCo(c) && s.realm.standouts.shift(); c.captain = v || BL.newCaptain(s, { bond: 20 }); say(s, `${c.captain.name} takes ${k.sex === "f" ? "her" : "his"} place${v ? ", from the veterans who stood out" : ""}.`); } }
    if (k.traits.includes("greedy") && !k.known.includes("greedy") && s.turn - k.since >= 8 && chance(s, 0.15)) { k.known.push("greedy"); say(s, `The pay chest of ${c.name} keeps coming up short. ${k.name} is greedy.`); }
  }
  // v7.0.0: a lieutenant of 14 was still 14 twenty-four years later. Everybody's birthday comes round, and the very old go home
  if (s.season === 0) {
    const home = (k, from) => { if (k.age == null) return false; k.age++; if (k.age <= 64 || !chance(s, 0.25)) return false; say(s, `${k.name}, ${k.age}, is too old for the saddle, and goes home from ${from} with your thanks.`); chron(s, `${k.name} went home from ${from}, at ${k.age}.`); return true; };
    for (const c of s.companies) if (BL.ownCo(c) && c.lts) c.lts = c.lts.filter(k => !home(k, c.name)); if (s.realm.standouts) s.realm.standouts = s.realm.standouts.filter(k => !home(k, "your service"));
    const S = s.court && s.court.seats; for (const x in S || {}) { const c = S[x]; if (!c || c.companion || c.age == null) continue; c.age++; if (c.age <= 72 || !chance(s, 0.25)) continue; S[x] = null; say(s, `${c.name}, ${c.age}, gives back the ${BL.seatName(s, x)}'s seal, and goes home to sleep in the mornings. The seat is empty.`); chron(s, `${c.name} gave back the ${BL.seatName(s, x)}'s seal, at ${c.age}.`); }
  }
}
BL.captainHires = function (s) {
  if (!s.capPool || s.capPool.t !== s.turn) { s.capPool = { t: s.turn, list: [] }; for (const _ of [0, 1]) { const k = BL.newCaptain(s, { bond: ri(s, 10, 25) }); k.cost = 20 + k.skill * 18; k.hire = 1; s.capPool.list.push(k); } }
  return s.capPool.list;
};
BL.vetToLt = function (s, coId, key) {
  const c = s.companies.find(x => x.id === coId), k = s.realm.standouts.find(x => "v" + x.id === key); if (!c || !k) return "";
  if ((c.lts || []).length >= 4) return "Four lieutenants already.";
  s.realm.standouts = s.realm.standouts.filter(x => x !== k); delete k.back; k.since = s.turn; c.lts = (c.lts || []).concat(k);
  return `${k.name} is a lieutenant of ${c.name} now.`;
};
BL.replaceCaptain = function (s, coId, key) {
  const c = s.companies.find(x => x.id === coId); if (!c) return "";
  let k = null;
  if (key[0] === "v") { k = s.realm.standouts.find(x => "v" + x.id === key); if (!k) return ""; s.realm.standouts = s.realm.standouts.filter(x => x !== k); }
  else { k = BL.captainHires(s).find(x => "h" + x.id === key); if (!k) return ""; if (s.gold < k.cost) return "Not enough gold."; s.gold -= k.cost; s.capPool.list = s.capPool.list.filter(x => x !== k); }
  const old = c.captain;
  if (old) { if (old.traits.includes("proud")) say(s, `${old.name} takes being replaced badly and leaves the company.`); else if (s.realm.standouts.length < 4) { old.bond = Math.max(0, old.bond - 15); s.realm.standouts.push(old); } }
  k.since = s.turn; c.captain = k; c.raise = 0; delete k.cost; delete k.hire; delete k.back;
  return `${k.name} now captains ${c.name}.`;
};

/* ================= titles ================= */
BL.highLordProgress = function (s) {
  const p = BL.provincesHeld(s).length, n = BL.sworn(s).length, f = n < 3 && BL.friendsReady ? BL.friendsReady(s) : 0;   // v8.1.0: friends who'd swear the day you take their seat
  return { next: "High Lord", reqs: [{ t: "Hold a province seat", ok: p >= 1, v: p >= 1 ? C.PROVINCES[BL.provincesHeld(s)[0]].short : "none yet" }, { t: "3 sworn lords", ok: n >= 3, v: `${n}/3${f ? `, ${f} would` : ""}` }] };
};
BL.checkHighLord = function (s, up) {
  if (s.title !== 4) return;
  if (BL.provincesHeld(s).length >= 1 && BL.sworn(s).length >= 3) {
    s.title = 5; sys(s, `[SYSTEM] Title gained: High ${s.hero.sex === "f" ? "Lady" : "Lord"}.`);
    chron(s, `Became High ${s.hero.sex === "f" ? "Lady" : "Lord"} of ${C.PROVINCES[BL.provincesHeld(s)[0]].short}, with ${BL.sworn(s).length} lords sworn.`, true);
    s.stop = s.stop || "title"; s.milestones.v02a = 1;
  }
};

/* ================= the night identity ================= */
BL.nightOpen = s => !!(s.night && s.night.unlocked && s.origin);
BL.nightDeeds = function (s) {
  const N = s.night, out = [];
  for (const k in C.NIGHT_DEEDS) {
    const D = C.NIGHT_DEEDS[k]; let why = "";
    if (s.hero.mana < D.mana) why = `Needs ${D.mana} mana.`;
    else if (k === "bandits" && BL.hollowCount(s) < 6) why = "Needs at least 6 dead in the Hollow.";
    else if (D.needs === "siege" && !s.siege) why = "Only while you besiege a holding.";
    else if (D.needs === "war" && !BL.atWar(s).length) why = "Only while a house is at war with you.";
    else if (k === "camp" && BL.hollowCount(s) < 40) why = "Needs at least 40 dead.";
    out.push({ id: k, ...D, ok: !why, why });
  }
  return out;
};
BL.nightTargets = function (s, deed) {
  const D = C.NIGHT_DEEDS[deed]; if (!D.target) return [];
  const sp = BL.start(s).prov, near = new Set([sp, ...C.PROVINCES[sp].adj]); for (const id of BL.mineAll(s)) { near.add(HD(id).prov); for (const p of C.PROVINCES[HD(id).prov].adj) near.add(p); }
  return Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege !== "you" && near.has(HD(id).prov) && (D.target !== "enemy" || true));
};
BL.setNight = function (s, deed, target) { if (!BL.nightOpen(s)) return; s.night.plan = deed ? { deed, target: target || null } : null; };
BL.alibi = (s, dayId) => s.night && s.night.alibi ? 0.15 : (C.ALIBI[dayId] != null ? C.ALIBI[dayId] : (/^siege_/.test(dayId) ? 0.5 : 0.8));
BL.alibiName = a => C.ALIBI_NAMES.find(x => a <= x[0])[1];
BL.afterDay = function (s, dayId) {
  const N = s.night; if (!N || !N.unlocked) return;
  const plan = N.plan; N.plan = null;
  if (!plan) { N.alibi = 0; return; }
  const D = C.NIGHT_DEEDS[plan.deed]; if (!D) return;
  const ok = BL.nightDeeds(s).find(d => d.id === plan.deed);
  if (!ok || !ok.ok) { say(s, `Night: you meant to ride as ${N.name}, but ${ok ? ok.why.toLowerCase().replace(/\.$/, "") : "it couldn't be done"}. You stayed in.`); N.alibi = 0; return; }
  s.hero.mana -= D.mana; N.rode = 1; N.deeds++;
  const loc = s.siege ? HD(s.siege.target).prov : BL.start(s).prov, tprov = plan.target ? HD(plan.target).prov : loc;
  const a = BL.alibi(s, dayId), near = tprov === loc ? 1.3 : 1, pattern = N.last === plan.deed ? 1.4 : 1;
  const tr = Math.round(D.trail * a * near * pattern * (1 - s.hero.stats.cunning / 60) * (N.legend > 60 ? 1.2 : 1) * 10) / 10;
  N.trail = clamp(N.trail + tr, 0, 100); N.legend = clamp(N.legend + D.legend * (1 - N.legend / 120), 0, 100); N.creed = clamp(N.creed + D.creed, -100, 100);
  N.fatigue = Math.min(3, (N.last_t === s.turn - 1 ? N.fatigue : 0) + 1); N.last = plan.deed; N.last_t = s.turn; N.alibi = 0;
  const t = plan.target, r = t ? s.realm.hold[t] : null, who = N.name;
  let txt = "";
  switch (plan.deed) {
    case "bandits": {
      const g = ri(s, 20, 60); s.gold += g; const bodies = ri(s, 8, 24);
      const tr2 = BL.troubles(s).find(id => s.realm.hold[id].trouble.kind === "bandits");
      if (tr2) clearTrouble(s, tr2, `by ${who}`);
      txt = `${cap(who)} and the dead fell on an outlaw camp${tr2 ? ` near ${hm(tr2)}` : ` in ${BL.home(s).forest}`}. By morning the roads were safe. +${g} gold.`;
      if (s.origin) s.nightRaise = bodies;
      break;
    }
    case "wagon": {
      const g = Math.min(300, 40 + Math.round((r ? HD(t).levy : 500) * 0.012)); s.gold += g; if (r) r.levy = Math.round(r.levy * 0.98);
      const cruel = r && r.lord && (r.lord.traits.includes("cruel") || r.lord.traits.includes("greedy")); if (cruel) N.creed = clamp(N.creed + 5, -100, 100);
      txt = `${cap(who)} stopped ${r ? `${BL.lordName(s, t)}'s` : "a lord's"} tax wagon on a dark road. +${g} gold${cruel ? ", and the villages he squeezed cheered" : ""}.`;
      break;
    }
    case "haunt": {
      if (!r) break; r.haunt = (r.haunt || 0) + 1; r.levy = Math.round(r.levy * 0.95);
      if (r.haunt >= 3 && !r.fled) { r.fled = 1; txt = `${cap(who)} came to ${hm(t)} a third night. ${BL.lordName(s, t)} has fled, leaving a frightened garrison behind. It won't hold long against an army.`; news(s, `${BL.lordName(s, t)} flees ${hm(t)} in terror.`); }
      else txt = `${cap(who)} walked the halls of ${hm(t)} with the dead behind. ${BL.lordName(s, t)} hasn't slept since. (${r.haunt} of 3)`;
      break;
    }
    case "official": { N.boost = 1; if (s.title < 4) { const g = ri(s, 15, 40); s.gold += g; } txt = `A reeve who robbed the poor woke to find ${who} and the dead around his bed. He confessed everything${s.title >= 4 ? ". Your rents run higher this season" : ", and paid back what he stole to the village, and something to you"}.`; break; }
    case "terror": {
      if (!r) break; r.levy = Math.round(r.levy - HD(t).levy * 0.08); BL.scar(s, t, 0.25);
      txt = `A village of ${hm(t)} was found empty at dawn. ${cap(who)}'s name is whispered with fear. ${BL.lordName(s, t)} loses men and rents.`;
      break;
    }
    case "supply": { if (s.siege) { s.siege.burned = 1; txt = `${cap(who)} set ${hm(s.siege.target)}'s granary burning. They'll starve faster.`; } break; }
    case "camp": {
      const h = pick(s, BL.atWar(s)); let lost = 0;
      for (const id of BL.houseHoldings(s, h)) { const d = Math.round(s.realm.hold[id].levy * rf(s, 0.02, 0.04)); s.realm.hold[id].levy -= d; lost += d; }
      for (const k in C.HOLLOW) s.hollow[k] = Math.round((s.hollow[k] || 0) * 0.95);
      s.realm.houses[h].weary += 1;
      txt = `${cap(who)} led the dead into a sleeping camp of House ${C.HOUSES[h].name}. About ${fmt(lost)} of their men will never wake.`;
      if (s.origin) s.nightRaise = Math.round(lost * 0.3);
      break;
    }
  }
  say(s, `Night: ${txt} Legend ${Math.round(N.legend)}, trail +${tr} (${BL.alibiName(a)} alibi).`);
  if (N.fatigue >= 2) say(s, N.fatigue >= 3 ? "You are exhausted. Your days are suffering for your nights." : "Too many nights in the saddle. You're tired.");
  if (s.nightRaise) { const n = s.nightRaise; s.nightRaise = 0; if (s.pending) s.deferRaise = (s.deferRaise || 0) + n; else push(s, X.raisePending(s, { bodies: n, champions: [], where: "dungeon", witnesses: 0 })); }
};
BL.legendTier = n => { let t = C.LEGEND_TIERS[0]; for (const x of C.LEGEND_TIERS) if (n >= x.at) t = x; return t.name; };
BL.trailTier = n => { let t = C.TRAIL_TIERS[0]; for (const x of C.TRAIL_TIERS) if (n >= x.at) t = x; return t.name; };
BL.creedName = c => c >= 30 ? "protector of the poor" : c <= -30 ? "terror in the dark" : "neither saint nor demon yet";
BL.creedLine = c => c >= 30 ? "The March calls the rider a protector of the poor." : c <= -30 ? "The March calls the rider a terror in the dark." : "The March doesn't yet know what to make of the rider.";
BL.maskDone = function (s, name) {
  if (!s.pending || s.pending.type !== "mask") return;
  const N = s.night; N.unlocked = 1; N.name = (name || C.MASK_NAMES[0]).replace(/^\s+|\s+$/g, "").slice(0, 28);
  if (!/^the /i.test(N.name) && N.name.split(" ").length > 1 && /^(grey|night|black|hooded|pale|lantern|widow)/i.test(N.name)) N.name = "the " + N.name;
  sys(s, `[SYSTEM] A second life: ${N.name}.`); chron(s, `First rode out at night as ${N.name}.`, true);
  pop(s); settle(s);
};
X.H.mask = s => push(s, { type: "mask" });
X.H.realm = BL;

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
