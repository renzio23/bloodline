/* Bloodline v1.4 (Renzio's army overhaul): named sellsword companies on contracts, who commands, and what it costs them.
   After you become a lord, sellswords come as named free companies with all three kinds of men and their own commander.
   You sign them for a season, a year or two years, paid up front (longer is cheaper); no wages while the contract runs.
   When it ends they leave unless you renew. Sellswords you hired on wages before keep their wages.
   In battle, one commander leads (you, your Marshal, the First Pillar, or any captain) and others can ride as
   co-commanders: the leader's captain traits work for the whole army, co-commanders' at half (the same trait at most
   1.5 times), and every commander on the field fights as a champion. Commanders can be wounded (out a year) or killed.
   Loaded after forge.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, say, chron } = X;
root.BLAR = 1;

/* ---------- names: original free companies ---------- */
C.BAND_ADJ = ["Ashen", "Iron", "Gilded", "Grey", "Red", "Saltborn", "Broken", "Hollow", "Thorn", "Lantern", "Ninth", "Copper", "Silent", "Pale", "Black", "Long", "Weeping", "Wandering", "Seventh", "Bitter", "Ember", "Rook", "Antler", "Kestrel"];
C.BAND_NOUN = ["Company", "Oath", "Spears", "Banner", "Hounds", "Crowns", "Watch", "Lances", "Brotherhood", "Free Company", "Shields", "Host", "Pennants", "Mantles", "Wolves", "Harrows"];
C.BAND_FAMED = ["the Company of the Lantern", "the Merriwind Lances", "the Sons of Carrow Ford", "the Thornwall Free Company", "the Twelve Bells", "the Last Toll", "the Brotherhood of the Ash Road", "the Widow's Pennant", "the Unpaid Debt", "the Ferrymen"];
C.BAND_TERMS = [{ k: "season", name: "A season", n: 1, mult: 1 }, { k: "year", name: "A year", n: 4, mult: 0.85 }, { k: "two", name: "Two years", n: 8, mult: 0.75 }];
C.BAND_BLURB = ["Fought for three houses and never broke a contract.", "Came over the Narrows last spring.", "Mostly hill men, paid in silver and kept in line by their captain.", "Old soldiers of a war nobody remembers the cause of.",
  "Known for holding their ground and drinking a town dry.", "Their banner has more patches than cloth.", "They've never lost a commander. They're proud of it.", "Expensive, and they know it.", "Hungry, and cheap because of it.", "Hard men from the Spine."];

const KINDS = ["infantry", "archers", "cavalry"];
BL.bands = s => s.bands || (s.bands = {});
BL.bandCos = (s, id) => s.companies.filter(c => c.band === id);
BL.bandLead = (s, id) => { const L = BL.bandCos(s, id); return L.find(c => c.lead) || L[0] || null; };
BL.bandLeft = (s, id) => { const B = BL.bands(s)[id]; return B ? Math.max(0, B.until - s.turn) : 0; };
const wageOf = (type, gear) => C.UNITS[type].wage + C.GEAR[gear].wage;
// what a company of this size and gear costs a season; sellswords charge a little more than wages for being on call
BL.bandPrice = (men, gear) => Math.round(KINDS.reduce((a, t) => a + (men[t] || 0) * wageOf(t, gear), 0) * 1.2);
BL.bandCost = (price, term) => { const T = C.BAND_TERMS.find(x => x.k === term) || C.BAND_TERMS[0]; return Math.round(price * T.n * T.mult); };
const usedNames = s => Object.values(BL.bands(s)).map(b => b.name).concat((s.bandPool && s.bandPool.list || []).map(o => o.name));
function bandName(s) {
  const used = usedNames(s);
  for (let g = 0; g < 20; g++) { const n = chance(s, 0.3) ? pick(s, C.BAND_FAMED) : `the ${pick(s, C.BAND_ADJ)} ${pick(s, C.BAND_NOUN)}`; if (!used.includes(n)) return n; }
  return `the ${pick(s, C.BAND_ADJ)} ${pick(s, C.BAND_NOUN)} ${ri(s, 2, 9)}`;
}
// Westeros scale: a free company is hundreds for a lord, a few thousand for a king
const SIZE = { 4: [250, 900], 5: [600, 2000], 6: [1200, 4000] };
function newOffer(s, i) {
  const [lo, hi] = SIZE[clamp(s.title, 4, 6)], tot = ri(s, lo, hi);
  const fi = ri(s, 52, 72) / 100, fc = ri(s, 8, 20) / 100, men = { infantry: Math.round(tot * fi), cavalry: Math.round(tot * fc) };
  men.archers = Math.max(0, tot - men.infantry - men.cavalry);
  const gear = chance(s, 0.35) ? 2 : 1, xp = pick(s, [2, 3, 5, 6, 7]);
  const cap = BL.newCaptain(s, { skill: ri(s, 3, 8), sword: ri(s, 1, 3), traits: chance(s, 0.6) ? 1 : 2, bond: ri(s, 10, 25) });
  return { id: `b${s.turn}-${i}`, name: bandName(s), men, gear, xp, cap, blurb: pick(s, C.BAND_BLURB), price: BL.bandPrice(men, gear) };
}
BL.bandOffers = function (s) {
  if (s.title < 4) return [];
  if (!s.bandPool || s.bandPool.t !== s.turn) { s.bandPool = { t: s.turn, list: [] }; const n = s.title >= 5 ? 3 : 2; for (let i = 0; i < n; i++) s.bandPool.list.push(newOffer(s, i)); }
  return s.bandPool.list;
};
BL.canHireBand = function (s, oid, term) {
  if (s.title < 4) return "Free companies only sign with lords.";
  const o = BL.bandOffers(s).find(x => x.id === oid); if (!o) return "They've gone.";
  return s.gold >= BL.bandCost(o.price, term) ? "" : "Not enough gold.";
};
BL.hireBand = function (s, oid, term) {
  const why = BL.canHireBand(s, oid, term); if (why) return why;
  const o = BL.bandOffers(s).find(x => x.id === oid), T = C.BAND_TERMS.find(x => x.k === term) || C.BAND_TERMS[0], cost = BL.bandCost(o.price, T.k);
  s.gold -= cost; s.bandPool.list = s.bandPool.list.filter(x => x !== o);
  const id = "B" + (s.nextBand = (s.nextBand || 0) + 1);
  BL.bands(s)[id] = { id, name: o.name, until: s.turn + T.n, term: T.k, price: o.price, since: s.turn };
  const lead = KINDS.filter(t => o.men[t] > 0).sort((a, b) => o.men[b] - o.men[a])[0];
  for (const t of KINDS) {
    if (!(o.men[t] > 0)) continue;
    const c = X.newCompany(s, t, o.men[t], t === lead ? o.name : `${o.name}${/s$/.test(o.name) ? "'" : "'s"} ${C.UNITS[t].plural.toLowerCase()}`);   // v2.8.22: "the Saltborn Pennants' cavalry", not "Pennants's"
    Object.assign(c, { band: id, gear: o.gear, xp: o.xp, born: s.turn, raise: 0 }); c.captain = BL.newCaptain(s);   // free companies bring their own captains
    if (t === lead) { c.lead = 1; o.cap.since = s.turn; c.captain = o.cap; }
  }
  if (s.report) s.report.push(`Signed ${o.name} for ${T.name.toLowerCase()} (${fmt(cost)} gold).`);
  chron(s, `Signed ${o.name}, ${fmt(KINDS.reduce((a, t) => a + o.men[t], 0))} strong.`);
  return `${o.name.replace(/^./, c => c.toUpperCase())} march in under ${o.cap.name}: ${KINDS.filter(t => o.men[t]).map(t => `${fmt(o.men[t])} ${C.UNITS[t].plural.toLowerCase()}`).join(", ")}. Paid ${fmt(cost)} gold until ${BL.dateAt ? BL.dateAt(s, s.turn + T.n) : `${T.n} season${T.n === 1 ? "" : "s"} from now`}.`;
};
// renewing: priced on the men they have now
BL.bandRenewPrice = (s, id) => { const L = BL.bandCos(s, id), men = {}, g = L.length ? Math.round(L.reduce((a, c) => a + c.gear * c.men, 0) / Math.max(1, L.reduce((a, c) => a + c.men, 0))) : 1; for (const c of L) men[c.type] = (men[c.type] || 0) + c.men; return BL.bandPrice(men, clamp(g, 0, 3)); };
BL.canRenewBand = (s, id, term) => { const B = BL.bands(s)[id]; if (!B) return "They've gone."; if (BL.bandLeft(s, id) > 2) return "Too early: renew in the last two seasons."; return s.gold >= BL.bandCost(BL.bandRenewPrice(s, id), term) ? "" : "Not enough gold."; };
BL.renewBand = function (s, id, term) {
  const why = BL.canRenewBand(s, id, term); if (why) return why;
  const B = BL.bands(s)[id], T = C.BAND_TERMS.find(x => x.k === term) || C.BAND_TERMS[0], cost = BL.bandCost(BL.bandRenewPrice(s, id), T.k);
  s.gold -= cost; B.until += T.n; B.term = T.k; B.renewed = (B.renewed || 0) + 1;
  const L = BL.bandLead(s, id); if (L && L.captain) L.captain.bond = clamp((L.captain.bond || 0) + 5, 0, 100);
  return `${B.name.replace(/^./, c => c.toUpperCase())} stay on for ${T.name.toLowerCase()} more (-${fmt(cost)} gold).`;
};
BL.releaseBand = function (s, id) {
  const B = BL.bands(s)[id]; if (!B) return "";
  s.companies = s.companies.filter(c => c.band !== id); delete BL.bands(s)[id];
  chron(s, `Released ${B.name} from their contract.`);
  return `${B.name.replace(/^./, c => c.toUpperCase())} take their pay and go.`;
};
// each season: tell you a contract is ending; when it ends, they leave
function bandSeason(s) {
  const Bs = BL.bands(s);
  for (const id of Object.keys(Bs)) {
    const B = Bs[id], L = BL.bandCos(s, id);
    if (!L.length) { delete Bs[id]; continue; }
    const left = B.until - s.turn;
    if (left === 1) say(s, `${B.name.replace(/^./, c => c.toUpperCase())}'s contract ends next season. Their captain asks if you'll renew (Army tab).`);
    if (left <= 0) {
      s.companies = s.companies.filter(c => c.band !== id); delete Bs[id];
      say(s, `${B.name.replace(/^./, c => c.toUpperCase())}'s contract is over. They take ${fmt(L.reduce((a, c) => a + c.men, 0))} men and ride off to find other work.`);
      chron(s, `${B.name.replace(/^./, c => c.toUpperCase())} left at the end of their contract.`);
    }
  }
}
/* ---------- v1.4.1 (Renzio): muster your own levies for a season ----------
   Farmers and townsmen from the holdings you rule yourself: up to a quarter of each holding's levies, once a season.
   About 85% spears and farm tools, 15% hunters with their own bows; no horse. Green, in rags. Their keep is paid up
   front (half a gold a man); while they're away their holdings pay less rent and grow less food, and the people grumble
   (worse at harvest). They go home when the season ends; the dead don't. */
BL.musterRoom = s => s.title < 4 || !s.realm ? 0 : BL.direct(s).reduce((a, id) => a + Math.floor(s.realm.hold[id].levy * 0.25), 0);
BL.musterCost = n => Math.ceil(n * 0.5);
BL.levyCos = s => s.companies.filter(c => c.levy);
BL.canMuster = function (s, n) {
  if (s.title < 4) return "Only a lord can call up his own levies.";
  if (!BL.direct(s).length) return "You rule no holding yourself.";
  if (BL.levyCos(s).length || s.musterT === s.turn) return "Your levies are already called this season.";
  if (s.pending || s.dead) return "Not now.";
  if (n != null && s.gold < BL.musterCost(n)) return "Not enough gold for their keep.";
  return "";
};
BL.musterLevies = function (s, n) {
  n = Math.min(Math.floor(+n || 0), BL.musterRoom(s)); const why = BL.canMuster(s, n); if (why) return why; if (n <= 0) return "";
  const D = BL.direct(s), room = BL.musterRoom(s), from = {}; let got = 0;
  for (const id of D) { const r = s.realm.hold[id], k = Math.min(n - got, Math.round(Math.floor(r.levy * 0.25) * n / room)); if (k > 0) { r.levy -= k; from[id] = k; got += k; } }
  if (got <= 0) return "";
  s.gold -= BL.musterCost(got); s.musterT = s.turn;
  const arch = Math.round(got * 0.15), inf = got - arch;
  const mk = (type, men) => { if (men <= 0) return; const c = X.newCompany(s, type, men, `the ${s.house ? s.house.name : "house"} levy${type === "archers" ? " bows" : ""}`);
    Object.assign(c, { levy: 1, gear: 0, xp: 0, born: s.turn, from: Object.assign({}, from), share: men / got }); c.captain = BL.newCaptain(s, { skill: ri(s, 1, 3), sword: ri(s, 0, 1), traits: 0, bond: 30 }); };
  mk("infantry", inf); mk("archers", arch);
  const P = s.pop; if (P) P.fav = clamp(P.fav - Math.min(8, Math.ceil(got / Math.max(1, room) * 6)) - (s.season === 2 ? 2 : 0), 0, 100);
  chron(s, `Called up ${fmt(got)} of your own levies.`);
  return `${fmt(got)} of your folk answer the call: ${fmt(inf)} with spears and ${fmt(arch)} with their own bows (-${fmt(BL.musterCost(got))} gold for their keep). They go home at the end of the season.`;
};
// while they're away, their holdings grow less food (the rents already fall with the levies)
const _fm = BL.foodMult;
BL.foodMult = function (s, id) { const m = _fm ? _fm(s, id) : 1, away = BL.levyCos(s).reduce((a, c) => a + ((c.from || {})[id] || 0) * (c.share || 0), 0), H = C.HOLDINGS[id]; return away && H ? m * clamp(1 - 0.6 * away / Math.max(1, H.levy), 0.4, 1) : m; };
// the season ends: the living go home, back into their holdings' levies
function levySeason(s) {
  const L = BL.levyCos(s); if (!L.length) return;
  let home = 0;
  const tot0 = L.reduce((a, c) => a + Object.values(c.from || {}).reduce((x, y) => x + y, 0) * (c.share || 0), 0), alive = L.reduce((a, c) => a + c.men, 0), f = tot0 ? alive / tot0 : 0;
  const back = {}; for (const c of L) for (const id in c.from || {}) back[id] = (back[id] || 0) + c.from[id] * (c.share || 0) * f;
  for (const id in back) { const r = s.realm && s.realm.hold[id]; if (r) { r.levy += Math.round(back[id]); home += Math.round(back[id]); } }
  s.companies = s.companies.filter(c => !c.levy);
  say(s, `Your levies go home to their fields: ${fmt(home)} of them${tot0 - alive > 1 ? `; ${fmt(Math.round(tot0 - alive))} won't` : ""}.`);
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); bandSeason(s); levySeason(s); };
// new hires never join a contracted company
const _rec = BL.recruit;
BL.recruit = function (s, type, n, coId, force) {
  const co = coId && s.companies.find(c => c.id === coId);
  if (co && (co.band || co.levy)) { const sell = s.companies.find(c => !c.house && !c.band && !c.levy && c.type === type); return _rec(s, type, n, sell ? sell.id : null, force); }
  return _rec(s, type, n, coId, force);
};
const _merge = BL.mergeCompany;
BL.mergeCompany = (s, from, into) => { const a = s.companies.find(c => c.id === from), b = s.companies.find(c => c.id === into); if (!a || !b || (a.band || "") !== (b.band || "") || !!a.house !== !!b.house || !!a.levy !== !!b.levy) return false; return _merge(s, from, into); };

/* ---------- commanders ---------- */
BL.hurt = (s, k) => !!(k && k.hurt && k.hurt > s.turn);
// a commander on the field fights as a champion: worth ~5 to 15 by sword rank
BL.champWorth = k => Math.round(5 + 2.5 * clamp(k && k.sword != null ? k.sword : 1, 0, 4) + (k && k.blade ? 5 : 0));   // v2.6.3: a starfall blade, +5
C.COMMAND_PERKS = {
  steady: "the army holds its nerve (+8 morale)", bold: "the army fights harder (+5%)", cautious: "fewer of your men die (15% of losses come back)",
  drillmaster: "formations work better (+4%)", scout: "often knows their formation before the fight", loyal: "the men fight for them (+4 morale)",
  butcher: "more dead in a rout, more infamy", veteran: "+1 generalship", proud: "fights to be seen (+3%)", greedy: "pushes for plunder (+10% loot)"
};
// who commands this battle and what their traits give: the leader at full strength, co-commanders at half, capped at 1.5
BL.armySetup = function (s, b, o) {
  const A = o.army || s._army || {}, cm = [], body = p => BL.buildOf ? { build: BL.buildOf(p) } : {};   // v7.0.0: how big they are, from the person, not from what they're called today
  if (o.led && o.led.captain) { const k = o.led.captain; cm.push({ w: 1, name: k.name, cap: k.by ? null : k.id, by: k.by || null, co: k.by ? null : o.led.id, traits: (k.traits || []).slice(), sword: k.sword, ...body(k) }); }
  for (const id of A.co2 || []) {
    const c = s.companies.find(x => x.id === +id); if (!c || !c.captain || BL.hurt(s, c.captain) || cm.some(m => m.cap === c.captain.id)) continue;
    cm.push({ w: 0.5, name: c.captain.name, cap: c.captain.id, co: c.id, traits: (c.captain.traits || []).slice(), sword: c.captain.sword, blade: c.captain.blade || null, ...body(c.captain) });
  }
  for (const x of A.lt2 || []) {   // v1.7.8: lieutenants ride as co-commanders
    const l = x && x.l; if (!l || BL.hurt(s, l) || cm.some(m => m.cap && m.cap === l.id)) continue;
    cm.push({ w: 0.5, name: l.name, cap: l.id || null, co: x.co, traits: (l.traits || []).slice(), sword: l.sword, ...body(l) });
  }
  for (const by of A.seat2 || []) {
    const p = BL.seatLeader(s, by); if (!p || cm.some(m => m.by === by) || BL.hurt(s, p)) continue;
    (s.ledBy = s.ledBy || {})[by] = s.turn; cm.push({ w: 0.5, name: p.name, by, traits: [], sword: p.sword, blade: p.blade || null, ...body(p) });
  }
  const P = {};
  for (const m of cm) for (const t of m.traits) P[t] = Math.min(1.5, (P[t] || 0) + m.w);
  b.cmdrs = cm.map(m => ({ w: m.w, name: m.name, cap: m.cap || null, by: m.by || null, co: m.co || null, ...(m.build === "huge" ? { build: "huge" } : {}) }));
  b.perks = P; b.champPow = cm.reduce((a, m) => a + BL.champWorth(m), 0);
  b.morale.you += Math.round(8 * (P.steady || 0) + 4 * (P.loyal || 0));
  if (P.veteran) b.you.gen = Math.min(10, b.you.gen + Math.round(P.veteran));
  if (P.scout && !b.known && chance(s, Math.min(0.9, 0.5 * P.scout))) { b.known = 1; b.scouted = 1; b.log.push(`Your scouts got close. ${b.tThem === "fabian" ? "They mean to keep out of your reach" : `They'll fight in ${C.TACTICS[b.tThem] ? (/^[AEIOU]/.test(C.TACTICS[b.tThem].name) ? "an " : "a ") + C.TACTICS[b.tThem].name.toLowerCase() : "a line"}`}. True numbers: ${fmt(b.start.them)}.`); }
  const co2 = cm.filter(m => m.w < 1);
  if (co2.length) b.log.push(`${co2.map(m => m.name).join(" and ")} ride${co2.length === 1 ? "s" : ""} with the army.`);
};
// after the battle: every captain whose men fought; commanders run the bigger risk
const RISK = { cmd: { won: 0.01, lost: 0.04, rout: 0.08 }, cap: { won: 0.005, lost: 0.02, rout: 0.04 } };
BL.captainsAfterBattle = function (s, b) {
  const won = b.result === "won", big = b.start.them >= 300, rout = !won && b.start.you > 0 && X.sumMen(b.you) < b.start.you * 0.7;
  const at = `at ${C.PLACES[b.place] ? C.PLACES[b.place].name.replace(/^The /, "the ") : b.name}`, key = won ? "won" : rout ? "rout" : "lost", cmdrs = b.cmdrs || [];
  const roll = (k, tbl, m = 1) => { const T = k && k.traits || []; const d = tbl[key] * (T.includes("bold") ? 1.5 : 1) * (T.includes("cautious") ? 0.5 : 1) * (big ? 1.4 : 1) * m; return chance(s, d * BL.swordGuard(k)) ? "dead" : chance(s, d * 3) ? "hurt" : ""; };   // v3.3.0: a better sword lives longer
  for (const c of s.companies.slice()) {
    let fell = null; const k = c.captain; if (!k || !k.traits) continue;
    const isCmd = cmdrs.some(m => m.cap === k.id), fought = b.you.units.some(u => u.co === c.id);
    if (!fought && !isCmd) continue;
    BL.recordService(s,c,k,b);
    k.battles = (k.battles || 0) + 1; k.bond = clamp((k.bond || 0) + (won ? 3 : 1), 0, 100);
    if (k.traits.includes("greedy") && !k.known.includes("greedy") && chance(s, 0.12)) { k.known.push("greedy"); say(s, `You catch ${k.name} with a hand in the pay chest. Greedy, it turns out.`); }
    const r = b.result === "declined" ? "" : roll(k, isCmd ? RISK.cmd : RISK.cap, BL.postRisk ? BL.postRisk(b, c) : 1);
    if (r === "dead") {
      say(s, `${k.name}, captain of ${c.name}, fell ${at}.`); chron(s, `Captain ${k.name} of ${c.name} fell ${at}.`, k.bond >= 60 || isCmd); fell = k;
      const w = s.court && (s.court.wall || []).find(x => x.capId === k.id); if (w && BL.wallFall) BL.wallFall(s, w, at);
      const st = c.lts && c.lts.length ? BL.takeLt(c) : null;   // v7.0.0: your own veteran isn't handed to a hired company, to ride off with it when the contract ends. v1.7.4: a lieutenant steps up first
      c.captain = st ? Object.assign(st, { since: s.turn }) : BL.ownCo(c) ? null : BL.newCaptain(s, { bond: 20 });   // v1.7.5: your own men wait for you to raise one
      // v1.8.5 (Renzio): a lieutenant who takes over in the field leads only until they're home; then the post is yours to fill
      if (c.captain && BL.ownCo(c) && st) { c.captain.fieldUp = 1; c.raise = 1; }
      if (c.captain) say(s, `${c.captain.name} takes command of ${c.name}${c.captain.fieldUp ? " for now. Back home, the captain's post is yours to fill" : ""}.`); else { c.raise = 1; say(s, `${c.name} has no captain now. Raise one from the ranks.`); }
      if (BL.officerFell) BL.officerFell(s, c, fell, at);   // v5.3.0
    } else if (r === "hurt") {
      k.hurt = s.turn + 4; say(s, `${k.name} was badly wounded ${at}. Out for a year: a sergeant keeps ${c.name} in order.`);
    } else if (k.skill < 10 && chance(s, won ? 0.12 : 0.06)) k.skill++;
  }
  // your Marshal or First Pillar, if they rode
  for (const m of cmdrs) {
    if (!m.by || b.result === "declined") continue;
    const K = s.court; if (!K) continue;
    const p = BL.seatSrc(s, m.by);
    if (!p || p.name !== m.name) continue;
    const r = roll(p, RISK.cmd);
    if (r === "dead") {
      if (m.by !== "marshal" && BL.wallFall) { say(s, `${p.name}, ${m.by === "keeper" ? "First Pillar" : "of the Pillars"}, fell ${at}.`); BL.wallFall(s, p, at); }
      else { say(s, `${p.name}, your ${BL.seatName ? BL.seatName(s, "marshal") : "Marshal"}, fell ${at}. The seat is empty.`); chron(s, `${p.name} fell ${at}.`, true); K.seats.marshal = null; }
    } else if (r === "hurt") { p.hurt = s.turn + 4; say(s, `${p.name} was badly wounded ${at}. Out for a year.`); }
  }
  if (won && s.realm && s.realm.standouts && chance(s, 0.35) && s.realm.standouts.length < 4) {
    const v = BL.newCaptain(s, { bond: ri(s, 35, 55), skill: ri(s, 3, 7) }); v.from = BL.fieldName(b); s.realm.standouts.push(v);
    say(s, `${v.name} stood out at ${BL.fieldName(b)}. Someone to remember when a company needs a captain.`);
  }
};
// a wounded seat holder can't lead
const _seat = BL.seatLeader;
BL.seatLeader = function (s, by) {
  const p = _seat(s, by); if (!p) return p; const K = s.court;
  const src = BL.seatSrc(s, by);
  if (src && BL.hurt(s, src)) return null;
  p.sword = src && src.sword != null ? src.sword : 2; return p;
};
BL.bestCaptain = (s, short) => BL.freeCos(s, short).filter(c => c.captain && !BL.hurt(s, c.captain)).sort(BL.capCmp)[0] || null;

/* ---------- the contract board: who goes, how many of each ---------- */
// send = { companyId: men }; the odds by the numbers (your tactics and scouts move them)
BL.sendPower = (s, send) => s.companies.reduce((a, c) => a + Math.min(c.men, Math.max(0, +(send[c.id] || 0))) * C.UNITS[c.type].power * C.GEAR[c.gear].mult * C.VETERANCY[BL.vet(c)].mult * BL.capMult(c), 0);
BL.sendOdds = function (s, c, send, heroLeads, champs = 0) {
  const PPM = { bandits: 0.78, raiders: 1.05, clansmen: 1, host: 0.95 };
  // v2.6.2 (Renzio's bug: "872 sent, the battle said 187"): a long job leaves drilled men at home, so the odds count only who really goes
  const U = BL.used(s), TI = U.tired || {}, long = BL.shortJob && !BL.shortJob(s, "contracts", { id: c.id });
  send = Object.fromEntries(Object.entries(send).filter(([id]) => !(long && U.cos && U.cos[id] === "drill")));
  const men = s.companies.reduce((a, x) => a + Math.min(x.men, Math.max(0, +(send[x.id] || 0))), 0);
  // v5.3.0: the ground and their spears count here too, as they do in the battle (the board used to leave them out)
  const T = C.TERRAIN[(C.PLACES[c.place] || {}).terrain] || {}, n = x => Math.min(x.men, Math.max(0, +(send[x.id] || 0))), cls = x => C.UNITS[x.type].cls, cav = s.companies.filter(x => cls(x) === "cav").reduce((a, x) => a + n(x), 0) / Math.max(1, men);
  const kn = BL.jobKinds ? BL.jobKinds(c, men) : null;   // v5.3.1: what they've learned counts here too
  const pw = s.companies.reduce((a, x) => a + BL.sendPower(s, { [x.id]: send[x.id] || 0 }) * (T[cls(x)] || 1) * (TI[x.id] ? 0.9 : 1) * (kn ? BL.knackMult(x, kn) * BL.stdMult(x) : 1), 0) + (heroLeads ? BL.heroWorth(s) : 0) + champs, ratio = pw / Math.max(1, c.est * (PPM[c.enemy.kind] || 1) * (1 + 0.1 * Math.min(1, cav / 0.3)));
  const fight = BL.jobWin(ratio, !heroLeads), win = BL.jobDoneOdds(c, fight), diff = BL.oddsLabel(win);
  return { diff, ratio, win, fight, men };
};

/* v1.7.3 (Renzio's pick, "like Rise of Kingdoms"): healers' tents. Four in ten of your fallen are only wounded.
   They lie in your tents if there's room (more room as you rise, and you can pay for bigger tents); the rest die.
   Each season the tents heal everyone you can pay for (half a gold and half a measure of food a man) and send them
   back to their company. Those you can't pay for wait a season; after two they're lost. Levies go home to heal. */
C.WOUND_SHARE = 0.4; C.TENT_BASE = [20, 40, 80, 150, 400, 700, 1200]; C.TENT_UP = [150, 400, 900];
const T = s => { if (!s.tents) s.tents = { lvl: 0, w: [] }; return s.tents; };
BL.tentCap = s => Math.round(C.TENT_BASE[clamp(s.title, 0, 6)] * (1 + 0.75 * T(s).lvl));
BL.tentsUsed = s => T(s).w.reduce((a, x) => a + x.n, 0);
BL.healCost = (s, n) => ({ gold: Math.ceil((n == null ? BL.tentsUsed(s) : n) * 0.5), food: Math.ceil((n == null ? BL.tentsUsed(s) : n) * 0.5) });
BL.woundMen = function (s, co, lost) {
  const w = Math.round(lost * C.WOUND_SHARE); if (!w) return { held: 0, died: 0 };
  const held = Math.max(0, Math.min(w, BL.tentCap(s) - BL.tentsUsed(s)));
  if (held) { const W = T(s).w, e = W.find(x => x.co === co.id && !x.age); if (e) e.n += held; else W.push({ co: co.id, type: co.type, n: held, age: 0 }); }
  return { held, died: w - held };
};
BL.tentsUpCost = s => T(s).lvl < C.TENT_UP.length ? C.TENT_UP[T(s).lvl] : 0;
BL.tentsUp = function (s) {
  const c = BL.tentsUpCost(s); if (!c) return "Your tents are as big as they get.";
  if (s.gold < c) return `Needs ${fmt(c)} gold.`;
  s.gold -= c; T(s).lvl++; say(s, `You pay ${fmt(c)} gold for more healers and bigger tents. They can hold ${fmt(BL.tentCap(s))} wounded now.`); return "";
};
function tentSeason(s) {
  const W = T(s).w; if (!W.length) return;
  let back = 0, lost = 0;
  const per = 0.5; let canG = Math.floor(s.gold / per), canF = Math.floor(s.food / per), room = Math.max(0, Math.min(canG, canF));
  for (const x of W.slice().sort((a, b) => b.age - a.age)) {
    const n = Math.min(x.n, room); room -= n;
    if (n) { const k = BL.healCost(s, n); s.gold = Math.max(0, s.gold - k.gold); s.food = Math.max(0, s.food - k.food);
      const co = s.companies.find(c => c.id === x.co && c.type === x.type) || s.companies.find(c => c.type === x.type && !c.splitOff && !c.levy);
      if (co) co.men += n; else X.newCompany(s, x.type, n); back += n; x.n -= n; }
    if (x.n) { x.age++; if (x.age >= 2) { lost += x.n; x.n = 0; } }
  }
  T(s).w = W.filter(x => x.n > 0);
  if (back || lost) say(s, `Healers' tents: ${back ? `${fmt(back)} wounded healed and back in the ranks` : ""}${back && lost ? "; " : ""}${lost ? `${fmt(lost)} waited too long for care and died` : ""}.${BL.tentsUsed(s) ? ` ${fmt(BL.tentsUsed(s))} still waiting: you couldn't pay for them all.` : ""}`);
}
{ const _rsT = BL.realmSeason; BL.realmSeason = function (s) { if (_rsT) _rsT(s); tentSeason(s); }; }   // v5.7.0: the healers are paid once the rents are in; before, wounded men died for want of gold that was on the road

/* ---------- v5.7.0: letting sellswords on wages go ----------
   The Treasury advised it and nothing did it. Free, and at once; hiring them back costs four seasons' wages, so it's no way to dodge a payday.
   A company with officers keeps ten men, its name, its standard and everyone you've raised in it. */
C.CADRE = 10;
const officered = c => !!(c.captain || (c.lts || []).length);
BL.onWages = s => s.companies.filter(c => c.men > 0 && !c.house && !c.band && !c.levy && C.UNITS[c.type] && !(BL.beastCo && BL.beastCo(c)));
BL.letGoMax = c => Math.max(0, c.men - (officered(c) ? C.CADRE : 0));
BL.letGoWhy = function (s, c) {
  if (!c || !BL.onWages(s).includes(c)) return "They're not on wages.";
  if (s.dead || s.pending) return "Not now."; if (s.siege) return "Not in the middle of a siege.";
  if (c.splitOff || c.rejoin || s.companies.some(x => x.splitOff && x.rejoin === c.id) || (BL.awayCompanies ? BL.awayCompanies(s) : []).includes(c.id)) return "Not while they're away.";
  return BL.letGoMax(c) < 1 ? "Only the captain's own few are left." : ""; };
BL.letGoSaves = (c, n) => ({ gold: Math.round(n * wageOf(c.type, c.gear)), food: Math.round(n / 10) });
BL.letGo = function (s, id, n) {
  const c = s.companies.find(x => x.id === +id), why = BL.letGoWhy(s, c); if (why) return why;
  n = Math.min(BL.letGoMax(c), Math.floor(+n || 0)); if (n < 1) return "";
  const v = BL.letGoSaves(c, n), who = c.captain ? c.captain.name : (c.lts || [])[0] ? c.lts[0].name : ""; c.men -= n; if (c.men < 1) s.companies = s.companies.filter(x => x !== c);
  if (n >= 100) chron(s, `Let ${fmt(n)} sellswords go.`);
  return `${fmt(n)} ${n === 1 ? "sellsword takes his pay and goes" : `${C.UNITS[c.type].plural} take their pay and go`}. ${c.men < 1 ? "" : who && c.men === C.CADRE ? `${who} keeps ten, and the standard. ` : `${fmt(c.men)} stay. `}That's ${fmt(v.gold)} gold a season you won't be paying.`; };

// v2.8.22: old saves' free company kinds named "the X Pennants's cavalry"
{ const _mg = BL.migrate; BL.migrate = function (s) { if (_mg) _mg(s); for (const c of s.companies || []) if (c && typeof c.name === "string") c.name = c.name.replace(/s's /, "s' "); }; }
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
