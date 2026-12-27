/* Bloodline v0.2b: the land and the crown. Harvests, holding wealth, war scars, laws, buildings, the Church,
   the reveal, the king's death and the war of succession, usurpation, acclamation, coronation, starfall blades,
   and the new standing orders. Extends engine.js and realm.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, wpick, clamp, fmt, has, gain, say, sys, chron, cap } = X;
root.BLK = 1;
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id).name.replace(/^the /, "The ");

/* ================= setup ================= */
BL.initCrown = function (s) {
  const R = s.realm; if (!R) return;
  R.laws = R.laws || { tax: "normal", levy: "normal", justice: "fair", witch: "allowed" };
  R.lawAt = R.lawAt || {};
  if (R.harvest == null) R.harvest = 2;
  for (const id in R.hold) { const r = R.hold[id]; if (r.scar == null) r.scar = 0; if (!r.build) r.build = {}; if (!r.walls) r.walls = HD(id).walls; }
  if (!s.crown) {
    const base = 10 + (s.hero.bg === "acolyte" ? 10 : 0) + (has(s, "pious") ? 10 : 0);
    s.crown = { king: { name: C.KING.name, dies: (s.turn || 0) + ri(s, 70, 150) }, heir: C.KING.heir, house: "caddoc", vacant: 0, succ: null,
      church: { op: base, gift: 0 }, blades: {}, revealed: 0, claim: s.hero.bg === "bastard" ? 1 : 0, backing: null, offered: 0 };
  }
  for (const b in C.BLADES) if (!s.crown.blades[b] && !C.BLADES[b].cut) s.crown.blades[b] = { at: C.BLADES[b].at };
  if (s.orders.relieve == null) s.orders.relieve = "ask";
  if (s.orders.troubles == null) s.orders.troubles = "ask";
};
BL.acclaimNeed = (s, n) => n;   // the marriage road (intrigue.js) lowers it
BL.wallsOf = (s, id) => (s.realm && s.realm.hold[id] && s.realm.hold[id].walls) || HD(id).walls;
BL.crownHouse = (s, h) => s.crown ? s.crown.house === h : !!(C.HOUSES[h] && C.HOUSES[h].crown);
BL.hasBuilt = (s, id, k) => s.realm.hold[id].build && s.realm.hold[id].build[k] === 1;
BL.hasBuilding = (s, k) => BL.direct(s).some(id => BL.hasBuilt(s, id, k));
const lawFor = (s, id, law) => BL.letOff && id && BL.letOff(s, id, law) ? C.LAWS[law].opts[law === "justice" ? "fair" : "normal"] : lawOpt(s, law);   // v5.4.0: a keep let off a law goes by the ordinary one
const lawOpt = (s, law) => C.LAWS[law].opts[(s.realm && s.realm.laws && s.realm.laws[law]) || Object.keys(C.LAWS[law].opts)[1]] || {};

/* ================= multipliers used by realm.js ================= */
/* v2.1.0: rents are one visible formula. Every module adds a named factor with BL.rentFactor(key, name, f);
   goldMult is their product and BL.rentParts lists them (name, x) for the treasury breakdown. */
BL.RENT = [];
BL.rentFactor = (key, name, f) => { BL.RENT = BL.RENT.filter(x => x.key !== key).concat([{ key, name, f }]); };
BL.rentParts = (s, id) => BL.RENT.map(x => ({ key: x.key, name: typeof x.name === "function" ? x.name(s, id) : x.name, x: x.f(s, id) }));
BL.goldMult = function (s, id) { let m = 1; for (const x of BL.RENT) { m *= x.f(s, id); if (!m) return 0; } return m; };
const youHold = (s, id) => s.realm.hold[id].liege === "you" && !s.realm.hold[id].lord;
BL.rentFactor("land", (s, id) => "The land (" + (C.HOLDING_RES[id] || "plain") + ")", (s, id) => (C.RESOURCES[C.HOLDING_RES[id]] || { gold: 1 }).gold);
BL.rentFactor("harvest", "The harvest", s => 0.85 + 0.15 * C.HARVESTS[s.realm.harvest == null ? 2 : s.realm.harvest].m);
BL.rentFactor("scar", "War scars", (s, id) => 1 - (s.realm.hold[id].scar || 0));
BL.rentFactor("tax", "Your tax law", (s, id) => youHold(s, id) ? lawFor(s, id, "tax").gold || 1 : 1);
BL.rentFactor("market", "Market", (s, id) => BL.hasBuilt(s, id, "market") ? 1.2 : 1);
BL.rentFactor("mine", "Mine", (s, id) => BL.hasBuilt(s, id, "mine") ? 1.4 : 1);
BL.foodMult = function (s, id) {
  const R = s.realm, r = R.hold[id], res = C.RESOURCES[C.HOLDING_RES[id]] || { food: 1 };
  let m = res.food * C.HARVESTS[R.harvest == null ? 2 : R.harvest].m * (1 - (r.scar || 0)) * (lawFor(s, id, "levy").food || 1);
  if (BL.hasBuilt(s, id, "granary")) m *= 1.3;
  return m;
};
BL.levyMult = (s, id) => (s.realm.hold[id].liege === "you" ? (lawFor(s, id, "levy").levy || 1) : 1) * (BL.hasBuilt(s, id, "barracks") ? 1.2 : 1);
BL.holdoutBonus = (s, id) => BL.hasBuilt(s, id, "granary") ? 1 : 0;
BL.lawOp = (s, id) => (lawFor(s, id, "tax").op || 0) + (lawFor(s, id, "levy").op || 0) + (lawFor(s, id, "justice").op || 0) + (s.hero.blade ? 3 : 0) + (s.title >= 6 ? 5 : 0);
BL.outlawMult = s => (lawOpt(s, "justice").outlaw || 1) * ({ high: 1.3, crushing: 2 }[s.realm.laws.tax] || 1);
BL.poolMult = s => BL.hasBuilding(s, "barracks") ? 1.2 : 1;
BL.haulMult = s => BL.hasBuilding(s, "road") ? 0.67 : 1;
BL.scar = (s, id, n) => { const r = s.realm.hold[id]; if (r) r.scar = clamp((r.scar || 0) + n, 0, 0.7); };

/* ================= laws ================= */
BL.lawLocked = (s, law) => s.realm.lawAt[law] != null && s.turn - s.realm.lawAt[law] < 4;
BL.setLaw = function (s, law, opt) {
  if (s.title < 4 || !C.LAWS[law] || !C.LAWS[law].opts[opt]) return "";
  if (BL.lawLocked(s, law)) return "Laws can't change more than once a year.";
  if (s.realm.laws[law] === opt) return "";
  s.realm.laws[law] = opt; s.realm.lawAt[law] = s.turn;
  chron(s, `Proclaimed: ${C.LAWS[law].name.toLowerCase()}, ${C.LAWS[law].opts[opt].name.toLowerCase()}.`);
  return `${C.LAWS[law].name}: ${C.LAWS[law].opts[opt].name}.`;
};

/* ================= buildings ================= */
BL.buildCost = (s, id, k) => Math.round(C.BUILDINGS[k].cost * (k === "walls" ? BL.wallsOf(s, id) : 1) * (C.HOLDING_RES[id] === "timber" ? 0.85 : 1));
BL.buildLimit=(s,id)=>C.BUILD_SLOTS[HD(id).kind]+(s.realm.hold[id].hall?1:0);
BL.estate=function(s,id,k){
  if(!BL.direct(s).includes(id))return "";
  const r=s.realm.hold[id];
  if(k==="hall"){
    if(r.hall||BL.seatOf(s)!==id||s.gold<800||BL.prosOf(s,id)<70)return "";
    s.gold-=800;r.hall={name:s.hero.name,date:BL.date(s)};
    const line=`${s.hero.name} raised the ancestral hall at ${hm(id)}. A new plot lies behind it.`;
    chron(s,line,true);return line;
  }
  if(k==="walls"||r.build[k]!==1||!C.BUILDINGS[k]||s.gold<50)return "";
  delete r.build[k];s.gold-=50;
  if(k==="barracks")delete r.intake;
  return `Cleared ${C.BUILDINGS[k].name} at ${hm(id)}. One plot is free.`;
};
BL.slotsUsed = (s, id) => Object.keys(s.realm.hold[id].build || {}).filter(k => k !== "walls").length;
BL.buildOptions = function (s, id) {
  const r = s.realm.hold[id], H = HD(id), out = [];
  for (const k in C.BUILDINGS) {
    const B = C.BUILDINGS[k], st = r.build[k]; let why = "";
    if (k === "walls") { if (st && st.left) why = `Building: ${st.left} season${st.left === 1 ? "" : "s"} left.`; else if (BL.wallsOf(s, id) >= 3) why = "As strong as walls get."; }
    else if (st === 1) why = "Built.";
    else if (st && st.left) why = `Building: ${st.left} season${st.left === 1 ? "" : "s"} left.`;
    else if (B.needs && !B.needs.includes(C.HOLDING_RES[id])) why = B.needsTxt || "Needs iron or silver here.";
    else if (BL.slotsUsed(s, id) >= BL.buildLimit(s,id)) why = `No room: a ${C.KIND_NAMES[H.kind].toLowerCase()} has ${BL.buildLimit(s,id)} building slots.`;
    out.push({ id: k, ...B, cost: BL.buildCost(s, id, k), built: st === 1, ok: !why && s.gold >= BL.buildCost(s, id, k), why: why || (s.gold < BL.buildCost(s, id, k) ? "Not enough gold." : "") });
  }
  return out;
};
BL.build = function (s, id, k) {
  const site=s.realm?.hold[id];
  if (s.title<4 || !site || site.liege!=="you" || site.lord || BL.isFallen(s,id)) return "";
  const o = BL.buildOptions(s, id).find(x => x.id === k); if (!o || !o.ok) return o ? o.why : "";
  s.gold -= o.cost; s.realm.hold[id].build[k] = { left: C.BUILDINGS[k].seasons };
  return `Work begins on ${C.BUILDINGS[k].name.toLowerCase()} at ${hm(id)}: ${C.BUILDINGS[k].seasons} seasons.`;
};
BL.upkeep = s => BL.direct(s).reduce((a, id) => a + Object.keys(s.realm.hold[id].build).reduce((b, k) => b + (s.realm.hold[id].build[k] === 1 ? C.BUILDINGS[k].upkeep : 0), 0) + (BL.wallsOf(s, id) > HD(id).walls ? 8 * (BL.wallsOf(s, id) - HD(id).walls) : 0), 0);

/* ================= the Church ================= */
BL.churchOp = s => Math.round(s.crown.church.op);
BL.tithe = function (s, n) {
  if (s.gold < n) return "Not enough gold.";
  s.gold -= n; s.crown.church.gift += n / 15;
  return `${fmt(n)} gold to the Church. ${BL.hierarch ? BL.hierarch(s) : C.CHURCH.head} blesses your name.`;
};

/* ================= each season ================= */
BL.crownSeason = function (s) {
  const R = s.realm, K = s.crown; if (!K) return;
  BL.syncDK(s);
  // harvest, at the end of autumn
  if (s.season === 2) {
    R.harvest = C.HARVESTS.indexOf(wpick(s, C.HARVESTS.map(h => [h, h.w])));
    const H = C.HARVESTS[R.harvest];
    if (s.title >= 4) say(s, `The harvest is in: ${H.name.toLowerCase()}. ${H.m >= 1.2 ? "Full barns and fat rents this year." : H.m <= 0.8 ? "Thin barns and thinner rents this year." : ""}`.trim());
    BL.news(s, `${H.name} harvest across Thalmere.`);
  }
  // war scars heal slowly
  for (const id in R.hold) if (R.hold[id].scar) R.hold[id].scar = Math.max(0, R.hold[id].scar - 0.03);
  // buildings
  if (s.title >= 4) {
    // v5.3.0: masons who've been paid go on working when the keep changes hands: for the lord you gave it to, or for whoever took it
    for (const id in R.hold) {
      const r = R.hold[id], ours = r.liege === "you"; if (BL.isFallen && BL.isFallen(s, id)) continue;
      for (const k in r.build) { const b = r.build[k]; if (b && b.left) { b.left--; if (b.left <= 0) { if (k === "walls") { r.walls = Math.min(3, BL.wallsOf(s, id) + 1); delete r.build.walls; } else r.build[k] = 1; if (ours) { say(s, r.lord ? `${C.BUILDINGS[k].name} finished at ${hm(id)}. You'd paid for it, and ${r.lord.name} knows it.` : `${C.BUILDINGS[k].name} finished at ${hm(id)}.`); if (r.lord) r.lord.op = clamp(r.lord.op + 3, 0, 100); chron(s, k === "walls" ? `Raised the walls at ${hm(id)}.` : `Built ${C.BUILDINGS[k].name.toLowerCase()} at ${hm(id)}.`); } else say(s, `${C.BUILDINGS[k].name} finished at ${hm(id)}, with your gold, for House ${C.HOUSES[r.liege] ? C.HOUSES[r.liege].name : "nobody"}.`); } } }
    }
    const up = BL.upkeep(s); if (up) { s.gold = Math.max(0, s.gold - up); }
    if (BL.hasBuilding(s, "crypt")) { s.suspicion = Math.max(0, s.suspicion - 1); if (s.suspicion >= 40 && !K.revealed && chance(s, 0.03)) s.queue.push("crypt_found"); }
    if (s.season === 0 && s.origin && BL.hasBuilding(s, "library")) X.gain(s, { lore: 1 });
    if (s.season === 0 && R.laws.justice === "harsh") s.infamy += 1;
  }
  // the Church
  const ch = K.church;
  if (K.revealed) ch.op = -100;
  else {
    const base = 10 + (s.hero.bg === "acolyte" ? 10 : 0) + (has(s, "pious") ? 10 : 0) - s.suspicion / 3 - Math.min(40, s.infamy / 4) + (R.laws.witch === "banned" ? -25 : 0) + ch.gift;
    ch.op = clamp(ch.op + (base - ch.op) * 0.12, -100, 100); ch.gift *= 0.96;
  }
  // great houses that knelt can rise again. v7.12.0: under a king who's had a long peace, one that's merely cool to him may think of it too (never one that likes him: 30 is enough)
  const cool = 15 + (s.title >= 6 && BL.itch ? 6 * (BL.itch(s) - 1) : 0);
  for (const h in C.HOUSES) {
    if (BL.crownHouse(s, h) && s.title < 6) continue;
    const mine = BL.sworn(s).filter(id => R.hold[id].lord.kneeled === h);
    const head = mine.find(id => R.hold[id].lord.head === h);
    // v7.12.0: you hear about it first, two seasons before, and it can still be stopped
    const HL = head && R.hold[head].lord; if (HL && HL.brew != null && HL.op >= cool) delete HL.brew;
    if (HL && HL.op < cool && !BL.bound(s, h) && !BL.quiet(s, HL)) {
      if (HL.brew == null) { if (chance(s, 0.12)) { HL.brew = s.turn + 2; say(s, `${HL.name} has been having the old banner mended, House ${C.HOUSES[h].name}'s own. "It's only for the moths," ${HL.sex === "f" ? "she" : "he"} says. If ${HL.sex === "f" ? "she" : "he"} thinks no better of you by next year, there'll be a rising.`); } }
      else if (s.turn >= HL.brew && BL.warRoom(s, h)) {   // v7.12.1: not without hope. The banner goes back in the chest, or the gates are shut
        const H = BL.riseHope ? BL.riseHope(s, head) : { ok: true }; if (H.ok || chance(s, C.HOPE.fool)) { if (H.why) say(s, H.why); BL.houseRises(s, head); }
        else { HL.brew = s.turn + 6; if (!BL.smartMove(s, head)) say(s, `${HL.name} has counted your men, and put the old banner back in its chest.`); } }
    }
  }
  throneSeason(s);
};
// v7.12.0: a great house that knelt to you gets up again. Its own lords who don't love you go with it
BL.houseRises = function (s, head, why) {
  const R = s.realm, r = R.hold[head], h = r && r.lord && (r.lord.kneeled || r.lord.head); if (!C.HOUSES[h] || BL.bound(s, h)) return false; const mine = BL.sworn(s).filter(id => R.hold[id].lord.kneeled === h || id === head); delete r.lord.brew;
  for (const id of mine) if (id === head || R.hold[id].lord.op < 35) { R.hold[id].liege = h; R.hold[id].lord.kneeled = 0; }
  R.hold[head].lord.head = h; BL.blame(s, h, why ? why.k : "rising", why || { who: R.hold[head].lord.name }); R.houses[h].war = 1; R.houses[h].weary = 0; R.houses[h].op = -50;
  say(s, `House ${C.HOUSES[h].name} has risen against you. ${R.hold[head].lord.name} takes back what was theirs.`); chron(s, `House ${C.HOUSES[h].name} rose in rebellion.`, true); BL.news(s, `House ${C.HOUSES[h].name} rebels.`); s.stop = s.stop || "war";
  return true;
};

/* ================= the throne ================= */
function throneSeason(s) {
  const K = s.crown, R = s.realm;
  if (s.title >= 6) return;
  if (!K.vacant && s.turn >= K.king.dies) { K.vacant = 1; (K.past = K.past || []).push({ n: K.king.name, h: C.HOUSES[K.house] ? K.house : null, at: s.turn }); if (BL.teachHeads) BL.teachHeads(s); s.queue.unshift("king_dies"); }
  const S = K.succ;
  if (S) {
    S.left--;
    // claimants' strength
    for (const c in S.claims) S.claims[c].str = (c === "you" ? BL.yourStrength(s) : BL.houseStrength(s, S.claims[c].house)) + Object.keys(S.backers).filter(h => S.backers[h] === c).reduce((a, h) => a + BL.houseStrength(s, h) * 0.5, 0) + (K.backing === c && c !== "you" ? BL.yourStrength(s) * 0.7 : 0);
    if (K.backing === "you" && R.hold.kingsreach.liege === "you" && BL.acclaimers(s).length >= BL.acclaimNeed(s, 2) && !K.offered) { K.offered = 1; s.queue.unshift("coronation"); return; }
    if (S.left <= 0) {
      // v0.6.5: when the war ends, the strongest claim wins, and that can be yours
      const roll = {}; for (const c in S.claims) roll[c] = S.claims[c].str * rf(s, 0.7, 1.3);
      const win = Object.keys(S.claims).sort((a, b) => roll[b] - roll[a])[0];
      if (win === "you") { BL.afterContest(s,S,win); K.succ = null; K.wonWar = 1; K.offered = 1; BL.news(s, "The war of succession ends. The great houses bow to the strongest claim: yours."); chron(s, "Won the war of succession.", true); s.queue.unshift("coronation"); return; }
      endSuccession(s, win);
    }
  }
  if (K.vacant && !S && s.title >= 5 && !K.offered && !(K.offerAt > s.turn) && BL.acclaimers(s).length >= BL.acclaimNeed(s, 4)) { K.offered = 1; s.queue.unshift("acclamation"); }
  if (K.vacant && (R.hold.kingsreach.liege === "you" || K.wonWar) && !K.offered && !(K.offerAt > s.turn)) { K.offered = 1; s.queue.unshift("coronation"); }
  emptyThrone(s);
}
/* v7.0.1: a throne nobody sits in doesn't stay empty for ever. While Kingsreach is yours, or the crown is yours to take, nobody else asks for it. Otherwise,
   after a year somebody with a claim says so, you're told who and when, and a year after that they raise their banner: a war for the crown like any other,
   and you're asked whose side you're on, your own included. s.crown.emp = { t: since when, w: the season you were warned } */
const THRONE = /^(king_dies|throne_claimed|coronation|acclamation|royal_inherit|kf_protect|lent_again)/;
BL.throneWait = 4;
function emptyThrone(s) {
  const K = s.crown; if (!K.vacant || K.succ || K.wonWar || K.offered || s.title >= 6 || BL.heldThrone(s) || (s.queue || []).some(q => THRONE.test(q)) || s.pending && THRONE.test(s.pending.id || "")) { delete K.emp; return; }
  const E = K.emp || (K.emp = { t: s.turn }), c = claimsNow(s)[0]; if (!c || s.turn - E.t < BL.throneWait) return;
  if (E.w == null || E.who !== c.name) { E.w = s.turn; E.who = c.name; const t = `${c.name} means to have the empty throne. The banners go up in ${dateAt(s, E.w + BL.throneWait)}`; BL.news(s, `${t}.`); say(s, `${t}, unless somebody sits in it first.${s.title >= 4 ? " You can take Kingsreach before then, or press your own claim when the others do." : ""}`); chron(s, `${c.name} laid claim to the empty throne of Thalmere.`, true); return; }
  if (s.turn - E.w < BL.throneWait) return;
  if (K.backing === "you") K.claim = Math.max(K.claim || 0, 1);   // you held the city once: nobody can say you've no business asking
  K.backing = null; delete K.emp; s.queue.unshift("throne_claimed");
}
const dateAt = (s, t) => { const x = s.season + (t - s.turn); return `${C.SEASONS[((x % 4) + 4) % 4]}, year ${s.year + Math.floor(x / 4)}`; };
BL.dateAt = dateAt;
BL.heldThrone = s => !!(s.realm && s.realm.hold.kingsreach && s.realm.hold.kingsreach.liege === "you");
// a king who was driven out, and not carried out: alive, and with a better claim than anybody. (Dead by now, in your cells, or on his knees to you? Then not)
BL.castDown = function (s) { const K = s.crown; return !!(K && K.king && !K.king.dead && (K.vacant || s.title >= 6 && K.house === "you") && s.turn < K.king.dies); };
const exile = s => { const K = s.crown, W = s.realm.houses[K.house]; if (!K.vacant || !BL.castDown(s) || !W) return null; const n = BL.bareName(K.king.name), p = (W.fam || []).find(p => !p.dead && BL.bareName(p.name) === n); return p && !p.fate && !p.kept && !BL.sworn(s).some(id => BL.bareName(s.realm.hold[id].lord.name) === n) ? p : null; };
// who would ask for it, if anybody did: the blood first, then the strongest great house. Nothing is rolled for here
function claimsNow(s) {
  const K = s.crown, F = (s.realm.houses[K.house] || {}).fam || [], out = [], x = exile(s), kin = BL.nextKin(F.filter(p => !p.dead && !p.fate));
  if (x) out.push({ name: K.king.name, house: K.house }); else if (!K.crownedHeir && K.house === "caddoc" && !K.heirDead && K.heir) out.push({ name: `${K.heir}, the royal heir`, house: K.house }); else if (kin && (K.house !== "caddoc" || !K.heirDead)) out.push({ name: kin.name, house: K.house });
  const h = Object.keys(C.HOUSES).filter(h => !BL.crownHouse(s, h) && BL.houseHoldings(s, h).length).sort((a, b) => BL.houseStrength(s, b) - BL.houseStrength(s, a))[0]; if (h) out.push({ name: C.HOUSES[h].head, house: h });
  return out;
}
// houses that would name you king: knelt to you, or think well of you
BL.acclaimers = s => Object.keys(C.HOUSES).filter(h => !BL.crownHouse(s, h) && ((s.realm.houses[h].op >= 50 && BL.houseStand(s, h) !== "gone") || (BL.houseHoldings(s, h).length === 0 && BL.sworn(s).some(id => s.realm.hold[id].lord.kneeled === h && s.realm.hold[id].lord.op >= 30))));
BL.startSuccession = function (s) {
  const K = s.crown, houses = Object.keys(C.HOUSES).filter(h => !BL.crownHouse(s, h) && BL.houseStrength(s, h) > 5000).sort((a, b) => BL.houseStrength(s, b) - BL.houseStrength(s, a));
  const family=s.realm.houses[K.house]?.fam||[];
  const next=BL.nextKin(family);
  const claims={}, out=exile(s);
  if(out)claims.heir={name:K.king.name,house:K.house,royalName:K.king.name,king:1};
  else if(!K.crownedHeir&&K.house==="caddoc"&&!K.heirDead&&K.heir){
    claims.heir={name:`${K.heir}, the royal heir`,house:K.house};
  }else if(next&&(K.house!=="caddoc"||!K.heirDead)){
    claims.heir={name:next.name,house:K.house,royalName:(next.sex==="f"?"Queen ":"King ")+next.name};
  }
  for (const h of houses.slice(0, chance(s, 0.5) ? 2 : 1)) claims[h] = { name: `${C.HOUSES[h].head}`, house: h };
  if(!Object.keys(claims).length&&!houses.length){const c=claimsNow(s)[0];if(c&&c.house!==K.house)claims[c.house]=c;}   // v7.0.1: the war's worn them all down, but somebody still asks
  if(!Object.keys(claims).length){BL.news(s,"No claimant has raised a banner. The throne stands empty.");return;}
  const backers = {};
  const why = {}; for (const h of houses) if (!claims[h]) { const x = BL.sideFor(s, h, claims); backers[h] = x.c; if (x.t) why[h] = x.t; }   // v7.12.0: for a reason
  K.succ = { claims, backers, why, left: ri(s, 8, 14) };
  BL.news(s, `War of succession: ${Object.values(claims).map(c => c.name).join(", ")} claim the throne.`);
};
// v7.12.0: who a house stands with, and why: a marriage, a keep they took from each other, a war, the law, or whoever's nearest
BL.sideFor = function (s, h, claims) {
  const R = s.realm, lost = R.lostk || [], hm = id => C.HOLDINGS[id].name.replace(/^The /, "the "), disc = s.crown.disc == null ? 40 : s.crown.disc; let best = null;
  for (const c in claims) { const x = claims[c].house; if (!C.HOUSES[x] || x === h) continue; let v = rf(s, 0, 1), t = ""; const add = (n, w) => { v += n; if (n >= 1 && !t) t = w; };
    if ((BL.alliesOf(s, h) || []).includes(x)) add(4, "by marriage"); if (R.aiwars.some(w => w.includes(h) && w.includes(x))) add(-4);
    if (lost.some(l => l.h === h && l.to === x)) add(-3); for (const o in claims) if (o !== c) { const y = claims[o].house, l = lost.find(l => l.h === h && l.to === y); if (l) add(2, `against whoever took ${hm(l.id)}`); else if (R.aiwars.some(w => w.includes(h) && w.includes(y))) add(2, "against their own enemy"); }
    if (c === "heir") { if (disc < 45) add(1.1, "for the old King's blood"); else if (disc >= 60) add(-1.2); } if (C.HOUSES[x].prov && C.HOUSES[h].prov && C.PROVINCES[C.HOUSES[x].prov].adj.includes(C.HOUSES[h].prov)) v += 0.4;
    if (!best || v > best.v) best = { c, v, t }; }
  return best || { c: Object.keys(claims)[0], t: "" };
};
BL.endSuccession = (s, win) => endSuccession(s, win);
BL.backClaimant = function (s, c) {
  const K = s.crown, S = K.succ; if (!S) return "";
  K.backing = c;
  if (c === "you") { S.claims.you = { name: BL.heroName(s), house: "you" }; for (const h in C.HOUSES) s.realm.houses[h].op -= 10; chron(s, "Pressed your own claim to the throne of Thalmere.", true); return "You press your own claim. Take Kingsreach and win the great houses, and the crown is yours."; }
  const h = S.claims[c].house; s.realm.houses[h].op += 30; for (const o in S.claims) if (o !== c && S.claims[o].house !== h && s.realm.houses[S.claims[o].house]) s.realm.houses[S.claims[o].house].op -= 20;
  chron(s, `Declared for ${S.claims[c].name} in the war of succession.`, true);
  return `You declare for ${S.claims[c].name}. Your strength counts for them now.`;
};
function endSuccession(s, win) {
  const K = s.crown, S = K.succ, c = S.claims[win], h = c.house; if (BL.coldCrown) BL.coldCrown(s, h, c);   // v8.0.0
  BL.afterContest(s,S,win);
  K.succ = null; K.vacant = 0; K.house = h;
  if(win==="heir"&&c.king){const p=(s.realm.houses[h]?.fam||[]).find(p=>!p.dead&&BL.bareName(p.name)===BL.bareName(c.name));if(p&&h==="caddoc"){p.king=c.name;p.die=999;}}   // v7.0.1: the old king, home again
  else if(win==="heir"){
    K.crownedHeir=true;
    const F=s.realm.houses[h]?.fam;
    if(F){
      const heir=c.royalName?F.find(p=>!p.dead&&p.name===c.name):F.find(p=>!p.dead&&p.name===K.heir.replace(/^Prince /,"")+" Caddoc");
      if(heir){
        for(const p of F)if(p!==heir&&p.role==="head"&&!p.dead)p.role="elder";
        heir.role="head";
        if(h==="caddoc")heir.king=c.royalName||"King "+K.heir.replace(/^Prince /,"");
      }
    }
  }
  K.king = win === "heir" && c.king ? { ...K.king, dies: Math.max(K.king.dies, s.turn + 8) } : { name: win === "heir" ? c.royalName || `King ${K.heir.replace(/^Prince /, "")}` : (C.HOUSES[h].head.replace(/^(Lord|Lady) /, (m) => m === "Lady " ? "Queen " : "King ")), dies: s.turn + ri(s, 80, 200) };
  for (const id of ["kingsreach", "brindle", "hollin"]) if (s.realm.hold[id].liege !== "you") s.realm.hold[id].liege = h;
  BL.news(s, `${K.king.name} is crowned.`); chron(s, `${K.king.name} took the throne of Thalmere.`, true);
  if (K.backing === win) { s.queue.unshift("claimant_wins"); }
  else if (K.backing === "you" && BL.bound(s, h)) { s.realm.houses[h].op = -60; say(s, `${K.king.name} is crowned, and you are a pretender. ${BL.boundText(s, h)}`); }
  else if (K.backing === "you") { BL.blame(s, h, "throne", { who: K.king.name }); s.realm.houses[h].war = 1; s.realm.houses[h].op = -60; say(s, `${K.king.name} is crowned, and you are a pretender. House ${C.HOUSES[h].name} is at war with you.`); }
  else if (K.backing) { s.realm.houses[h].op -= 40; say(s, `${K.king.name} is crowned. You backed the wrong claimant, and the new king remembers.`); }
  else say(s, `${K.king.name} is crowned. You kept out of it.`);
  K.backing = null; K.offered = 0;
}
BL.becomeKing = function (s, self) {
  const K = s.crown, R = s.realm;
  if(K.succ)BL.afterContest(s,K.succ,"you");
  s.title = 6; K.house = "you"; K.vacant = 0; K.succ = null; K.wonWar = 0; R.liege = null;  // a king kneels to no one
  for (const id of ["kingsreach", "brindle", "hollin"]) { const r = R.hold[id]; if (r.liege !== "you") { if (C.HOUSES[r.liege]) r.was = r.liege; r.liege = "you"; if (HD(id).seat || !r.lord) r.lord = null; else r.lord.op = 40; r.gar = Math.max(r.gar || 0, 300); } }
  for (const h in C.HOUSES) {
    const W = R.houses[h]; const hs = BL.houseHoldings(s, h); if (!hs.length) continue;
    if (W.war && W.op < -20) continue;  // still in arms against you
    for (const id of hs) { const r = R.hold[id]; r.liege = "you"; if (!r.lord) { const nm = C.HOUSES[h].head.replace(/^(King|Prince) /, "Lord ").replace(/^(Queen|Princess) /, "Lady ").replace(/^(\w+ \w+)$/, `$1 ${C.HOUSES[h].name}`); r.lord = { name: nm, sex: /^Lady /.test(nm) ? "f" : "m", traits: ["proud"], gen: 5, op: 0, opL: 0, house: C.HOUSES[h].name, banner: C.HOUSES[h].banner, head: h }; } r.lord.op = clamp(40 + W.op / 2, 10, 70); r.lord.kneeled = h; }
    BL.markHead(s, h); BL.endWar(W); W.truce = s.turn + 8;
  }
  const lady = s.hero.sex === "f";
  sys(s, `[SYSTEM] Title gained: ${lady ? "Queen" : "King"} of Thalmere.`);
  chron(s, `Crowned ${lady ? "Queen" : "King"} of Thalmere ${self ? `by ${lady ? "her" : "his"} own hand` : `by ${BL.hierarch ? BL.hierarch(s) : C.CHURCH.head}`}.`, true);
  BL.news(s, `${BL.heroName(s)} is crowned.`); s.milestones.v02b = 1; s.stop = s.stop || "title";
};

/* ================= the reveal ================= */
BL.canReveal = s => !!s.origin && !s.crown.revealed && s.title >= 1;
BL.reveal = function (s, why) {
  const K = s.crown, R = s.realm; if (!BL.canReveal(s)) return "";
  K.revealed = 1; s.suspicion = 0; K.church.op = -100;
  const atWar = BL.atWar(s).length > 0, inf = why === "forced" ? 15 : atWar ? 20 : 12;
  s.infamy += inf;
  const lines = [`You stand before the realm with the dead at your back. ${s.title >= 4 ? "Every lord in Thalmere hears of it within the month." : "The March will never forget it."} +${inf} infamy.`];
  if (s.title >= 4) {
    for (const id of BL.sworn(s)) { const L = R.hold[id].lord; L.op = clamp(L.op + (L.traits.some(t => t === "cruel" || t === "ambitious") ? 4 : -12), 0, 100); }
    const mine = BL.yourStrength(s) + BL.hollowPower(s);
    for (const h in C.HOUSES) {
      const W = R.houses[h], str = BL.houseStrength(s, h); if (!str || W.war) continue;
      if (str < mine * 0.6 && W.op > -40) s.queue.push("kneel_offer:" + h);
      else if (W.op < 30 && !BL.bound(s, h) && chance(s, 0.55)) { BL.blame(s, h, "church"); W.war = 1; W.weary = 0; W.op = Math.min(W.op, -40); lines.push(`House ${C.HOUSES[h].name} answers the Church's call to holy war.`); }
    }
  }
  if (s.infamy < 30 && BL.men(s)) { for (const c of s.companies) c.men = Math.round(c.men * 0.9); lines.push("A tenth of your own men deserted rather than fight beside the dead."); }
  const N = s.night; if (N && N.unlocked) { chron(s, `${cap(N.name)} was ${BL.heroName(s)} all along.`, true); N.trail = 0; }
  sys(s, "[SYSTEM] The reveal. Your power is no longer secret.");
  chron(s, why === "forced" ? "Was forced to reveal the power of the dead." : `Revealed ${s.hero.sex === "f" ? "her" : "his"} power over the dead to the realm.`, true);
  BL.news(s, `${BL.heroName(s)} commands the dead. The Church calls a holy war.`);
  s.stop = s.stop || "reveal";
  return lines.join(" ");
};

/* ================= starfall blades ================= */
BL.bladesAt = (s, where) => Object.keys(s.crown.blades).filter(b => s.crown.blades[b].at === where);
BL.myBlades = s => BL.bladesAt(s, "you").concat(Object.keys(s.crown.blades).filter(b => /^cap:/.test(s.crown.blades[b].at)));
BL.onFall = function (s, id, choice) {
  const out = [];
  for (const b of BL.bladesAt(s, id)) {
    const B = C.BLADES[b];
    if (B.halloran) { out.push(`The Hallorans hid ${B.name} before the gates opened. It goes only to one of their own.`); continue; }
    if (choice === "oath" || choice === "kneel") { out.push(`${BL.lordName(s, id)} keeps ${B.name}.`); continue; }
    if (choice === "oathblade" && b !== BL.bladesAt(s, id).filter(x => !C.BLADES[x].halloran)[0]) continue;
    s.crown.blades[b].at = "you"; if (!s.hero.blade) s.hero.blade = b; s.renown += 10;
    out.push(`${B.name}, a blade of starfall iron, is yours now.`); chron(s, `Claimed ${B.name}, a starfall blade, at ${hm(id)}.`, true);
  }
  return out.join(" ");
};
BL.findBlade = function (s, site) {
  if (site !== "deephalls") return "";
  const b = BL.bladesAt(s, "lost")[0]; if (!b || !chance(s, 0.15)) return "";
  s.crown.blades[b].at = "you"; if (!s.hero.blade) s.hero.blade = b; s.renown += 10;
  chron(s, `Found ${C.BLADES[b].name} in the drowned dark of Wolfgap.`, true); sys(s, `[SYSTEM] Found ${C.BLADES[b].name}, a blade of starfall iron.`);
  return ` In the Thane's hand: ${C.BLADES[b].name}, a blade of starfall iron.`;
};
BL.wieldBlade = function (s, b) { if (s.crown.blades[b] && s.crown.blades[b].at === "you") { s.hero.blade = b; return `You carry ${C.BLADES[b].name}.`; } return ""; };
BL.giveBlade = function (s, b, coId) {
  const c = s.companies.find(x => x.id === coId), B = s.crown.blades[b]; if (!c || !c.captain || BL.absent(c.captain) || !B || B.at !== "you") return "";
  B.at = "cap:" + c.captain.id; c.captain.blade = b; c.captain.bond = clamp((c.captain.bond || 0) + 25, 0, 100);
  if (s.hero.blade === b) s.hero.blade = BL.bladesAt(s, "you")[0] || null;
  chron(s, `Gave ${C.BLADES[b].name} to ${c.captain.name}.`);
  return `${c.captain.name} kneels and takes ${C.BLADES[b].name}. ${c.captain.sex === "f" ? "She" : "He"} would die for you now.`;
};

/* ================= standing orders for your lands ================= */
// v6.0.0: one lord for each thing that's wrong, all at once: the smallest host that's likely to win, so the big ones stay free. Looking sends nobody
BL.sendPlan = function (s) {
  if (!s.realm) return []; const R = s.realm, on = t => R.campaigns.some(c => c.target.kind === t.kind && c.target.id === t.id) || (t.kind === "trouble" && BL.lordOwnFight && BL.lordOwnFight(s, t.id));
  const free = BL.sworn(s).filter(id => R.hold[id].lord.op >= 25 && !BL.inField(s, id) && !R.hold[id].trouble && !R.threats.some(t => t.id === id)), out = [];
  const T = R.threats.map(t => ({ kind: "threat", id: t.id, men: t.men, left: t.left })).concat(BL.troubles(s).map(id => ({ kind: "trouble", id, men: R.hold[id].trouble.men, left: 9 }))).filter(t => !on(t)).sort((a, b) => a.left - b.left || b.men - a.men);
  for (const t of T) { let best = null;
    for (const id of free.slice().sort((a, b) => R.hold[a].levy - R.hold[b].levy)) { const A = BL.campaignOdds(s, { lord: id, target: { kind: t.kind, id: t.id }, orders: "careful" }); if (!A || A.wait || A.coward) continue; if (A.win >= 75) { best = { lord: id, win: A.win }; break; } if (A.win >= 60 && (!best || A.win > best.win)) best = { lord: id, win: A.win }; }
    if (best) { free.splice(free.indexOf(best.lord), 1); out.push({ lord: best.lord, win: best.win, target: { kind: t.kind, id: t.id } }); } }
  return out;
};
BL.sendAll = function (s) { const P = BL.sendPlan(s); for (const p of P) BL.sendCampaign(s, { lord: p.lord, target: p.target, orders: "careful" }); return P.length ? `${P.length === 1 ? "One lord rides" : `${P.length} lords ride`} out. They'll write.` : "Nobody you could spare is likely to win."; };
BL.autoSend = function (s, target) {
  const R = s.realm, id = BL.sworn(s).filter(x => R.hold[x].lord.op >= 25 && !R.campaigns.some(c => c.lord === x)).sort((a, b) => R.hold[b].levy - R.hold[a].levy)[0];
  if (!id) return false;
  const t = BL.sendCampaign(s, { lord: id, target, orders: "careful" }); say(s, `Standing orders: ${t}`); return true;
};

/* ================= v3.1.0 (Renzio: "F. Summon a house to kneel") =================
   The throne card says the houses that hold out can be won "by war or terms". Terms: as King, summon a house to bend the knee.
   They kneel if they think well of you (opinion 50+ is likely) or if you're far stronger; otherwise they refuse, think less of you
   (-10), and a proud house (their opinion under -20 and strong enough) may take it as a declaration. Once a year a house. */
BL.kneelOdds = function (s, h) {
  const W = s.realm.houses[h], ratio = BL.yourStrength(s) / Math.max(1, BL.houseStrength(s, h));
  return clamp(0.05 + Math.max(0, W.op) / 80 + Math.max(0, ratio - 1) * 0.12 + (BL.isAlly && BL.isAlly(s, h) ? 0.15 : 0), 0.03, 0.95);
};
BL.canSummonKneel = function (s, h) {
  const K = s.crown, W = s.realm && s.realm.houses[h];
  if (!(s.title >= 6 && K && K.house === "you")) return "Only a King can summon a house to kneel.";
  if (!W || !BL.houseHoldings(s, h).length) return "They hold nothing.";
  if (W.war) return "You're at war with them: win it, or make peace first.";
  if (W.kneelAsk && s.turn - W.kneelAsk < 4) return "You summoned them this year. They're still deciding how to refuse.";
  return "";
};
BL.summonKneel = function (s, h) {
  const why = BL.canSummonKneel(s, h); if (why) return why;
  const W = s.realm.houses[h], H = C.HOUSES[h]; W.kneelAsk = s.turn; const p = BL.kneelOdds(s, h);
  if (chance(s, p)) {
    for (const id of BL.houseHoldings(s, h)) { const r = s.realm.hold[id]; r.liege = "you"; if (!r.lord) r.lord = { name: H.head, sex: /^Lady /.test(H.head) ? "f" : "m", traits: ["proud"], gen: 5, op: 0, opL: 0, house: H.name, banner: H.banner, head: h }; r.lord.op = clamp(35 + W.op / 4, 15, 70); r.lord.kneeled = h; }
    BL.markHead(s, h);
    chron(s, `House ${H.name} bent the knee to your summons.`, true); if (BL.news) BL.news(s, `House ${H.name} kneels to the crown.`); if (BL.checkHighLord) BL.checkHighLord(s);
    return `${H.head} comes to Kingsreach and kneels before the throne. House ${H.name} and every lord sworn to it are yours.`;
  }
  W.op = clamp(W.op - 10, -100, 100);
  if (W.op < -20 && BL.houseStrength(s, h) > BL.yourStrength(s) * 0.5 && !BL.bound(s, h) && chance(s, 0.35)) { const t = BL.declareWar ? BL.declareWar(s, h, 0, { k: "summons" }) : ""; W.war = 1; return `${H.head} sends your herald back with an answer in iron: House ${H.name} will not kneel, and calls its banners. ${t}`.trim(); }
  return `${H.head} sends regrets, and a gift too small to be anything but an answer. House ${H.name} won't kneel yet (-10).`;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
