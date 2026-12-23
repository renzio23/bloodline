/* Bloodline v1.8.30 (Renzio's plan, 16 Dec 2026): every keep's source, seen and used.
   Every holding already had a source (C.HOLDING_RES: grain, market, tolls, timber, iron, silver, wine, fish, salt, sheep) that only
   moved its rents and food. Now each has its own effect while you rule the keep yourself, and its own building:
     grain: food-rich; Mill (+25% food)                     market / tolls: trade routes +8% each (max 40%); Fair grounds / Customs house
     timber: buildings cheaper; Sawmill (all buildings)      iron: re-equipping cheaper; Armoury (cheaper again)
     silver: rich rents; Mint (steady gold)                   wine: cheaper feasts; Winery (cheaper again, lords warm to you)
     fish: holds out a season longer; Fishing fleet           salt: siege supplies go further; Salt works (salt trade)
     sheep: wool trade; Wool hall (+25% rents)               gold (new, two keeps): rents more than double, every house covets it; Deep mine
     horses (new, three keeps): riders cheaper and easier to find; Stud farm (your cavalry fight 6% better)
   Effects count only keeps you rule yourself (no sworn lord in them), like the old iron and timber bonuses.
   Loaded after ops.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { chance, clamp, fmt, say, chron, pick } = X;
root.BLSRC = 1;
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : id;

/* ---------- gold mines and horse pastures ---------- */
C.RESOURCES.gold = { name: "Gold mine", gold: 2.2, food: 0.6 };
C.RESOURCES.horses = { name: "Horse pastures", gold: 1.1, food: 1.15 };
Object.assign(C.HOLDING_RES, { hawkcliff: "gold", coldbarrow: "gold", dustford: "horses", wexley: "horses", millbrook: "horses" });

/* ---------- what each source does, and its building ---------- */
C.SOURCES = {
  grain: { eff: "Grain: food-rich (+40% food).", b: "mill" },
  market: { eff: "Trade: each market or toll keep you rule adds 8% to your trade routes (up to +40%).", b: "fair" },
  tolls: { eff: "Trade: each market or toll keep you rule adds 8% to your trade routes (up to +40%).", b: "customs" },
  timber: { eff: "Timber: buildings here cost 15% less, and each timber keep takes 5% off buildings everywhere (up to 15%).", b: "sawmill" },
  iron: { eff: "Iron: re-equipping your companies costs 15% less.", b: "armoury" },
  silver: { eff: "Silver: rents half again as rich.", b: "mint" },
  wine: { eff: "Wine: feasts cost 20% less.", b: "winery" },
  fish: { eff: "Fish: under siege it holds out a season longer.", b: "fleet" },
  salt: { eff: "Salt: salted stores; hauling food to a siege costs 15% less.", b: "saltworks" },
  sheep: { eff: "Wool: your trade routes bring 5% more for each wool keep (up to 15%).", b: "woolhall" },
  gold: { eff: "Gold: rents more than double. Every great house covets it: they think less of you each season, and one may come for it.", b: "mine" },
  horses: { eff: "Horses: riders cost 20% less to hire, and half again as many come looking for work.", b: "stud" }
};
Object.assign(C.BUILDINGS, {
  mill: { name: "Mill", desc: "+25% food here.", cost: 200, seasons: 2, upkeep: 3, needs: ["grain"] },
  fair: { name: "Fair grounds", desc: "+40 gold a season, and trade routes bring 10% more.", cost: 350, seasons: 2, upkeep: 5, needs: ["market"] },
  customs: { name: "Customs house", desc: "+25% rents here, and trade routes bring 10% more.", cost: 320, seasons: 2, upkeep: 5, needs: ["tolls"] },
  sawmill: { name: "Sawmill", desc: "Every building in your lands costs 10% less.", cost: 250, seasons: 2, upkeep: 4, needs: ["timber"] },
  armoury: { name: "Armoury", desc: "Re-equipping your companies costs 10% less again.", cost: 300, seasons: 2, upkeep: 5, needs: ["iron"] },
  mint: { name: "Mint", desc: "+90 gold a season, whatever the harvest.", cost: 600, seasons: 3, upkeep: 10, needs: ["silver"] },
  winery: { name: "Winery", desc: "Feasts cost 20% less again, and your sworn lords warm to you a little every season.", cost: 300, seasons: 2, upkeep: 5, needs: ["wine"] },
  fleet: { name: "Fishing fleet", desc: "+25% food here, and under siege it holds out another season.", cost: 300, seasons: 2, upkeep: 5, needs: ["fish"] },
  saltworks: { name: "Salt works", desc: "+50 gold a season from the salt trade, and siege hauling costs 15% less again.", cost: 300, seasons: 2, upkeep: 4, needs: ["salt"] },
  woolhall: { name: "Wool hall", desc: "+25% rents here.", cost: 280, seasons: 2, upkeep: 4, needs: ["sheep"] },
  stud: { name: "Stud farm", desc: "Your cavalry fight 6% better, and now and then it breeds a horse worth giving someone.", cost: 400, seasons: 3, upkeep: 8, needs: ["horses"] }
});
C.BUILDINGS.mine.needs = ["iron", "silver", "gold"]; C.BUILDINGS.mine.desc = "+40% rents. Needs iron, silver or gold.";
const RN = k => (C.RESOURCES[k] ? C.RESOURCES[k].name.toLowerCase() : k);
C.BUILDINGS.mine.needsTxt = "Needs iron, silver or gold here.";
for (const k in C.BUILDINGS) if (C.BUILDINGS[k].needs && !C.BUILDINGS[k].needsTxt) C.BUILDINGS[k].needsTxt = `Needs ${C.BUILDINGS[k].needs.map(RN).join(" or ")} here.`;

BL.srcOf = id => C.HOLDING_RES[id] || "grain";
const R0 = s => s && s.realm;
const held = (s, k) => R0(s) ? BL.direct(s).filter(id => BL.srcOf(id) === k).length : 0;
const built = (s, k) => R0(s) ? BL.direct(s).filter(id => BL.hasBuilt(s, id, k)).length : 0;
BL.srcHeld = held; BL.srcBuilt = built;
// the one-line summary of a keep's source, for the keep page, Garrisons and the build sheet
BL.srcText = id => (C.SOURCES[BL.srcOf(id)] || {}).eff || "";
BL.srcBuilding = id => { const b = (C.SOURCES[BL.srcOf(id)] || {}).b; return b && C.BUILDINGS[b] ? b : null; };

// the build list shows only the source's own building (other sources' buildings would only say "needs ...")
const _bo = BL.buildOptions; BL.buildOptions = function (s, id) { const src = BL.srcOf(id), own = BL.srcBuilding(id);
  const A = _bo(s, id).filter(o => !o.needs || o.needs.includes(src)); for (const o of A) if (o.id === own) o.own = 1;
  return A.filter(o => o.own).concat(A.filter(o => !o.own)); };   // its own building first

/* ---------- the effects ---------- */
// rents and food at the keep itself
BL.rentFactor("trade", (s, id) => BL.hasBuilt(s, id, "customs") ? "Customs house" : "Wool hall", (s, id) => BL.hasBuilt(s, id, "customs") || BL.hasBuilt(s, id, "woolhall") ? 1.25 : 1);
const _fm = BL.foodMult; BL.foodMult = function (s, id) { return _fm(s, id) * (BL.hasBuilt(s, id, "mill") || BL.hasBuilt(s, id, "fleet") ? 1.25 : 1); };
// steady gold: the mint, the fair, the salt trade
BL.srcFlatGold = s => 90 * built(s, "mint") + 40 * built(s, "fair") + 50 * built(s, "saltworks");
const _ri = BL.realmIncome; BL.realmIncome = function (s) { const I = _ri(s); if (s.title >= 4) I.gold += BL.srcFlatGold(s); return I; };
// trade routes
BL.srcTrade = s => Math.min(0.4, 0.08 * (held(s, "market") + held(s, "tolls"))) + Math.min(0.15, 0.05 * held(s, "sheep")) + 0.1 * (built(s, "fair") + built(s, "customs"));
const _rt = BL.routeIncome; if (_rt) BL.routeIncome = function (s, h) { return Math.round(_rt(s, h) * (1 + BL.srcTrade(s))); };
// buildings: timber here, timber anywhere, the sawmill
const _bc = BL.buildCost; BL.buildCost = function (s, id, k) { return Math.round(_bc(s, id, k) * (1 - Math.min(0.15, 0.05 * held(s, "timber"))) * (built(s, "sawmill") ? 0.9 : 1)); };
// re-equipping: iron (engine.js already takes 15% off), the armoury
const _gc = BL.gearCost; BL.gearCost = function (c, tier, s) { return Math.ceil(_gc(c, tier, s) * (s && built(s, "armoury") ? 0.9 : 1)); };
// feasts: wine, the winery
const _fc = BL.feastCost; if (_fc) BL.feastCost = function (s) { return Math.round(_fc(s) * (held(s, "wine") ? 0.8 : 1) * (built(s, "winery") ? 0.8 : 1)); };
// sieges: fish keeps hold out longer; salt makes your hauling go further
const _hb = BL.holdoutBonus; BL.holdoutBonus = function (s, id) { const r = R0(s) && s.realm.hold[id]; return _hb(s, id) + (BL.srcOf(id) === "fish" ? 1 : 0) + (r && r.liege === "you" && BL.hasBuilt(s, id, "fleet") ? 1 : 0); };
const _hm = BL.haulMult; BL.haulMult = function (s) { return _hm(s) * (held(s, "salt") ? 0.85 : 1) * (built(s, "saltworks") ? 0.85 : 1); };
// horses: cheaper riders, more of them, and a stud farm's better mounts
BL.srcHire = (s, type) => type === "cavalry" && held(s, "horses") ? 0.8 : 1;
BL.srcCavPool = s => held(s, "horses") ? 1.5 : 1;
BL.srcUnitQ = (s, c) => c.type === "cavalry" && built(s, "stud") ? 1.06 : 1;

/* ---------- a season: the winery warms your lords; a gold mine draws envy ---------- */
BL.goldMines = s => R0(s) ? BL.mineAll(s).filter(id => BL.srcOf(id) === "gold") : [];
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  _rs(s);
  if (!R0(s) || s.title < 4) return;
  const R = s.realm, w = built(s, "winery");
  if (w) for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (L) L.op = clamp(L.op + 0.3 * w, 0, 100); }
  const G = BL.goldMines(s); if (!G.length) return;
  for (const h in R.houses) { const W = R.houses[h]; if (R.liege === h) continue; W.op = clamp(W.op - 0.25 * G.length, -100, 100); }
  for (const id of G) {
    if (!chance(s, 0.015)) continue;
    const p = HD(id).prov, near = Object.keys(C.HOUSES).filter(h => { const W = R.houses[h], hp = C.HOUSES[h].prov; return W && !W.war && !(W.truce > s.turn) && !BL.bound(s, h) && R.liege !== h && !BL.crownHouse(s, h) && W.op < 10 && BL.houseStrength(s, h) > 3000 && (hp === p || (C.PROVINCES[hp] && C.PROVINCES[hp].adj.includes(p))); });
    if (!near.length) continue;
    const h = near.sort((a, b) => BL.houseStrength(s, b) - BL.houseStrength(s, a))[0], W = R.houses[h];
    if (BL.goldAsk) { BL.goldAsk(s, h, id); break; }   // v6.0.0: they ask first (cause.js)
    BL.blame(s, h, "gold", { id }); W.war = 1; W.weary = 0; W.op = Math.min(W.op, -30);
    say(s, `House ${C.HOUSES[h].name} wants the gold of ${hm(id)}. They have declared war on you.`);
    chron(s, `House ${C.HOUSES[h].name} went to war for the gold mine at ${hm(id)}.`, true);
    if (BL.news) BL.news(s, `House ${C.HOUSES[h].name} goes to war with ${BL.heroName(s)} over the gold of ${hm(id)}.`);
    s.stop = s.stop || "war";
    break;
  }
};

/* ================= v1.8.31 (Renzio's plan): seize or burn their source in a siege =================
   Seize it: your men work their fields (or mines, boats, herds); each season of the siege you take 60% of its rents and food,
   and the defenders lose heart watching (spirit -3 a season).
   Burn it: they starve faster (their stores run down half a season faster each season; burning the fields three quarters;
   burning a sea gate's boats also ends the boats' night runs), their spirit falls once (-6), +2 infamy, and the keep earns
   half for three years, even once it's yours. You can burn what you seized, not the other way round.
   Both take your army's season, like waiting them out, and the siege goes on. */
const VERB = { grain: ["Reap their fields", "Burn their fields"], market: ["Take over their market", "Burn the market"], tolls: ["Take their tolls", "Burn the toll bridges"],
  timber: ["Fell their woods", "Fire their woods"], iron: ["Work their mines", "Flood their mines"], silver: ["Work their silver mines", "Flood their mines"], gold: ["Work their gold mine", "Flood the gold mine"],
  wine: ["Take the vintage", "Burn the vines"], fish: ["Take their boats", "Burn their boats"], salt: ["Work their salt pans", "Spoil the salt pans"], sheep: ["Drive off their flocks", "Slaughter their flocks"],
  horses: ["Take their herds", "Burn the pastures"] };
BL.srcVerb = (id, i) => (VERB[BL.srcOf(id)] || ["Seize their land", "Burn their land"])[i];
BL.burntMult = (s, id) => { const r = R0(s) && s.realm.hold[id]; return r && r.burnt > s.turn ? 0.5 : 1; };
BL.rentFactor("burnt", "Burnt", (s, id) => BL.burntMult(s, id));
const _fm2 = BL.foodMult; BL.foodMult = function (s, id) { return _fm2(s, id) * BL.burntMult(s, id); };
BL.seizeTake = (s, id) => ({ gold: Math.round(BL.holdingGold(s, id) * 0.6), food: Math.round((BL.holdingFood ? BL.holdingFood(s, id) : 0) * 0.6) });
// their stores: a burnt source drains faster (the outlook reads the same drain, so it stays exact)
const _sd = BL.siegeDrain;
if (_sd) BL.siegeDrain = function (s, S2) { let d = _sd(s, S2); if (S2.src === "burned") { if (d < 1) d = 1; d += BL.srcOf(S2.target) === "grain" ? 0.75 : 0.5; } return d; };
// their spirit: a seized source costs them 3 a season (applied before their own check for terms, as the outlook counts it)
BL.srcMorLoss = (s, S2) => S2 && S2.src === "seized" ? 3 : 0;
const _os = BL.onSiegeSeason;
if (_os) BL.onSiegeSeason = function (s) {
  const S2 = s.siege; if (S2 && BL.siegeInfo) BL.siegeInfo(s);   // sets their spirit on a siege that hasn't had a season yet
  if (S2 && S2.src === "seized" && S2.mor != null) {
    S2.mor = Math.max(0, S2.mor - BL.srcMorLoss(s, S2));
    const T = BL.seizeTake(s, S2.target); s.gold += T.gold; s.food += T.food;
    say(s, `Your men work the ${(C.RESOURCES[BL.srcOf(S2.target)] || { name: "land" }).name.toLowerCase()} of ${hm(S2.target)}: +${fmt(T.gold)} gold, +${fmt(T.food)} food. On the walls they watch you take it.`);
  }
  return _os(s);
};
const TR = X.TRACK; if (TR && TR.CO_ONLY) { TR.CO_ONLY.siege_seize = 1; TR.CO_ONLY.siege_burn = 1; }
const _sa = BL.siegeActions;
BL.siegeActions = function (s) {
  const A = _sa(s), S2 = s.siege; if (!S2) return A; const id = S2.target, T = BL.seizeTake(s, id), at = A.findIndex(a => a.id === "siege_supply"), add = [];
  const res = (C.RESOURCES[BL.srcOf(id)] || { name: "land" }).name.toLowerCase();
  if (!S2.src) add.push({ id: "siege_seize", name: BL.srcVerb(id, 0), desc: `Their ${res} works for you while the siege lasts: about +${fmt(T.gold)} gold and +${fmt(T.food)} food a season, and their spirit falls faster. The siege goes on.`, ok: true, why: "", plan: false });
  if (S2.src !== "burned") add.push({ id: "siege_burn", name: BL.srcVerb(id, 1), desc: `They starve faster${BL.keepTrait && BL.keepTrait(id) === "sea" && BL.srcOf(id) === "fish" ? " and their boats stop coming at night" : ""}, and their spirit drops. +2 infamy, and ${hm(id)} earns half for three years, even once it's yours.${S2.src === "seized" ? " Ends what you seized." : ""}`, ok: true, why: "", plan: false });
  A.splice(at >= 0 ? at : A.length, 0, ...add);
  return A;
};
X.ACT.siege_seize = function (s) {
  const S2 = s.siege; if (!S2 || S2.src) return X.ACT.siege_starve(s);
  S2.src = "seized"; say(s, `${BL.srcVerb(S2.target, 0)}: your men go out into the ${(C.RESOURCES[BL.srcOf(S2.target)] || { name: "land" }).name.toLowerCase()} of ${hm(S2.target)}, and what it yields is yours now.`);
  X.ACT.siege_starve(s);
};
X.ACT.siege_burn = function (s) {
  const S2 = s.siege; if (!S2 || S2.src === "burned") return X.ACT.siege_starve(s);
  const id = S2.target, r = s.realm.hold[id]; S2.src = "burned"; if (S2.mor != null) S2.mor = Math.max(0, S2.mor - 6);
  r.burnt = s.turn + 12; BL.scar(s, id, 0.1); s.infamy = (s.infamy || 0) + 2;
  say(s, `${BL.srcVerb(id, 1)}: the smoke over ${hm(id)} can be seen for miles. They'll go hungry sooner. +2 infamy.`);
  chron(s, `${BL.srcVerb(id, 1)} at ${hm(id)} during the siege.`);
  X.ACT.siege_starve(s);
};

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
