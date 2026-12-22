/* Bloodline v0.6.8 (Renzio's ideas): household men, the barracks, a cap on your household, and tourneys for the Pillars.
   Loaded after trials.js. Sellswords are hired for pay; household men are sworn to your house.
   Only two ways in: a company that served you before you were a Lord (or one that asks, after long loyal service),
   or men trained from your own levies in a barracks. New sellswords stay sellswords. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLHH = 1;

C.BUILDINGS.barracks.desc = "+20% levies, more men for hire, and it trains up to a fifth of the holding's levies a season (150 at most) into household men, by the mix you choose.";
const NAMES = { infantry: "Guard", archers: "Bows", cavalry: "Horse" };
const houseName = s => (s.house && s.house.name) || "House";
BL.isHousehold = c => !!c.house;
BL.householdMen = s => s.companies.filter(c => c.house).reduce((a, c) => a + c.men, 0);
// how many household men your lands can keep: by title, and by the holdings you rule yourself
// v1.5.1 (Renzio chose 5x: "we have way fewer houses, so scale it"): Lord 2,000, High Lord 5,000, King 12,500, +600 per holding you rule yourself
C.HOUSEHOLD_CAP = { 4: 2000, 5: 5000, 6: 12500 }; C.HOUSEHOLD_PER_HOLD = 600; C.BARRACKS_TRAIN = 150;
// v1.5.3 (Renzio: "base it on the lands, and which land"): each holding you rule yourself adds a share of its normal levies by kind
// (castle 60%, keep 50%, town and city 40%; at least 300), in place of the flat +600. Sworn lords' lands are theirs.
C.HOUSEHOLD_LAND = { castle: 0.6, keep: 0.5, town: 0.4, city: 0.4 }; C.HOUSEHOLD_LAND_MIN = 300;
BL.holdHousehold = id => { const H = C.HOLDINGS[id]; return H ? Math.max(C.HOUSEHOLD_LAND_MIN, Math.round((H.levy || 0) * (C.HOUSEHOLD_LAND[H.kind] || 0.4) / 10) * 10) : 0; };
BL.householdCap = s => s.title < 4 ? 0 : (C.HOUSEHOLD_CAP[Math.min(6, s.title)] || 0) + BL.direct(s).reduce((a, id) => a + BL.holdHousehold(id), 0);
const lordAt = s => s.flags.lordAt != null ? s.flags.lordAt : (s.title >= 4 ? -1 : Infinity);
// may this company be taken into service?
BL.canSwear = function (s, c) {
  if (s.title < 4 || c.house) return null;
  if (!(c.born == null || c.born <= lordAt(s) || c.offer)) return "Sellswords hired since you became a lord stay sellswords.";
  // v1.3.8 (Renzio): if they don't all fit, take in as many as your lands can keep; the rest stay sellswords
  if (BL.swearRoom(s, c) <= 0) return `Your lands can keep ${fmt(BL.householdCap(s))} household men, and you have ${fmt(BL.householdMen(s))}.`;
  if (s.gold < BL.swearCost(s, c)) return "Not enough gold for the bounty.";
  return "";
};
BL.swearRoom = (s, c) => Math.max(0, Math.min(c.men, BL.householdCap(s) - BL.householdMen(s)));
BL.swearCost = (s, c) => Math.round(BL.swearRoom(s, c) * (2 + c.gear));
BL.takeIntoService = function (s, id) {
  const c = s.companies.find(x => x.id === +id); if (!c) return "";
  const why = BL.canSwear(s, c); if (why) return why || "";
  const cost = BL.swearCost(s, c), n = BL.swearRoom(s, c); s.gold -= cost;
  let rest = null;
  if (n < c.men) {   // split: the sworn part keeps the captain; a sergeant takes the rest
    const f = n / c.men; rest = X.newCompany(s, c.type, c.men - n, c.name);
    Object.assign(rest, { gear: c.gear, xp: c.xp, drills: Object.assign({}, c.drills), born: c.born, fresh: Math.round((c.fresh || 0) * (1 - f)), offer: 0 });
    rest.captain = BL.newCaptain(s, { traits: 1, bond: 20 }); c.men = n; c.fresh = Math.round((c.fresh || 0) * f);
  }
  const old = c.name; c.house = 1; c.offer = 0;
  c.name = `the ${houseName(s)} ${NAMES[c.type] || "Guard"}`.replace(/^the the /, "the ");
  if (s.companies.filter(x => x.house && x.name === c.name).length > 1) c.name += ` ${["II", "III", "IV", "V", "VI"][s.companies.filter(x => x.house && x.type === c.type).length - 2] || ""}`.trimEnd();
  if (c.captain) c.captain.bond = clamp((c.captain.bond || 0) + 15, 0, 100);
  if (s.pop) s.pop.bond = clamp(s.pop.bond + 3, -100, 100);
  chron(s, `${old} swore to House ${houseName(s)} and became ${c.name}.`);
  return `${rest ? `${fmt(n)} of ${old}` : old} kneel and take the oath: they are ${c.name} now (-${fmt(cost)} gold). Wages drop by about a third, and they no longer hire out.${rest ? ` The other ${fmt(rest.men)} stay sellswords as ${rest.name}, under a new captain.` : ""}`;
};
// recruits never join a household company: they're sellswords
const _rec = BL.recruit;
BL.recruit = function (s, type, n, coId, force) {
  const co = coId && s.companies.find(c => c.id === coId);
  if (co && co.house) { const sell = s.companies.find(c => !c.house && c.type === type); return _rec(s, type, n, sell ? sell.id : null, force); }
  return _rec(s, type, n, coId, force);
};
// v1.5.2 (Renzio chose "mix + faster small holdings"): each barracks trains up to 20% of its holding's levies a season (max 150),
// split by your mix; a trained archer costs 1.5 gold, a rider 3 (horses), a spearman 1
C.BARRACKS_RATE = 0.2; C.BARRACKS_COST = { infantry: 1, archers: 1.5, cavalry: 3 };
BL.barMix = s => { const m = s.barMix || {}, a = clamp(Math.round(m.archers || 0), 0, 100), c = clamp(Math.round(m.cavalry || 0), 0, 100 - a); return { infantry: 100 - a - c, archers: a, cavalry: c }; };
BL.setBarMix = (s, archers, cavalry) => { s.barMix = { archers: +archers || 0, cavalry: +cavalry || 0 }; s.barMix = BL.barMix(s); return s.barMix; };
const splitMix = (s, n) => { const m = BL.barMix(s), a = Math.floor(n * m.archers / 100), c = Math.floor(n * m.cavalry / 100); return { infantry: n - a - c, archers: a, cavalry: c }; };
const mixCost = sp => Math.ceil(sp.infantry * C.BARRACKS_COST.infantry + sp.archers * C.BARRACKS_COST.archers + sp.cavalry * C.BARRACKS_COST.cavalry);
BL.barracksCost = (s, n) => mixCost(splitMix(s, n));
// Quote each site in execution order. Gold, capacity and rounding carry forward.
BL.intakeOrder=function(s,id,values){
  if(!BL.direct(s).includes(id)||!BL.hasBuilt(s,id,"barracks"))return false;
  const r=s.realm.hold[id];
  if(!values){delete r.intake;return true}
  const n=k=>clamp(Math.floor(Number(values[k])||0),0,999999);
  r.intake={pause:!!values.pause,floor:n("floor"),limit:n("limit"),reserve:n("reserve"),target:n("target"),gar:n("gar"),
    mix:values.local?BL.barMix({barMix:{archers:n("archers"),cavalry:n("cavalry")}}):null};
  return true;
};
BL.barracksInfo=function(s){
  if(s.title<4||!s.realm)return null;
  const sites=[],got={infantry:0,archers:0,cavalry:0}, _g={v:0}, base=BL.householdMen(s),room=Math.max(0,BL.householdCap(s)-base);
  let cost=0,next=0,can=0;
  for(const id of BL.direct(s)){
    if(!BL.hasBuilt(s,id,"barracks"))continue;
    const r=s.realm.hold[id], o=r.intake||{}, mix=o.mix||BL.barMix(s);
    const max0=Math.min(C.BARRACKS_TRAIN,Math.floor(r.levy*C.BARRACKS_RATE));
    // v5.3.1: the garrison first, if you've asked for it (a gold a man)
    const purse=Math.min(o.limit||Infinity,s.gold-cost-(o.floor||0)),spare=Math.max(0,Math.floor(r.levy)-(o.reserve||0));
    const guard=o.pause||!o.gar?0:Math.max(0,Math.min(max0,Math.min(o.gar,Math.round(C.HOLDINGS[id].levy*0.5))-r.gar,spare,purse));
    const max=max0-guard,budget=purse-guard;
    const available=spare-guard,target=o.target?Math.max(0,o.target-base-next):Infinity;
    let n=o.pause?0:Math.min(room-next,available,max,target);
    can+=max;cost+=guard;_g.v+=guard;
    const reason=o.pause?"Paused":n===target?"Stop target":n===room-next?"Household cap":n===available?"Levy reserve":"Training rate";
    const start=n;
    while(n>0&&BL.barracksCost({barMix:mix},n)>budget)n--;
    const split=splitMix({barMix:mix},n),paid=mixCost(split);
    sites.push({id,n,guard,paid:paid+guard,split,mix,reason:start>n?"Gold or spending limit":reason});
    next+=n;cost+=paid;
    for(const k in got)got[k]+=split[k];
  }
  return sites.length?{sites,n:sites.length,can,room,next,cost,got,guard:_g.v,mix:BL.barMix(s)}:null;
};
const BAR_NAMES = { infantry: "Guard", archers: "Bows", cavalry: "Horse" };
function barracksSeason(s) {
  if(s.realm)for(const r of Object.values(s.realm.hold))if(r.intake&&(r.liege!=="you"||r.lord||r.build?.barracks!==1))delete r.intake;
  if (s.title < 4 || !s.realm) return;
  if (s.flags.lordAt == null) s.flags.lordAt = s.turn;
  const plan=BL.barracksInfo(s);
  if(!plan||!(plan.next||plan.guard))return;
  if(plan.guard)say(s,`${plan.sites.filter(x=>x.guard).map(x=>`${fmt(x.guard)} new men stay on the walls at ${C.HOLDINGS[x.id].name}`).join("; ")} (-${fmt(plan.guard)} gold).`);
  const {got,next:trained,cost:paid}=plan;
  for(const site of plan.sites){const r=s.realm.hold[site.id];r.levy-=site.n+site.guard;r.gar+=site.guard;}
  s.gold-=paid;
  if (!trained) return;
  s.trainedNow = (s.trainedNow || 0) + trained;   // v1.5.1: for the season ledger
  const parts = [];
  for (const t of ["infantry", "archers", "cavalry"]) {
    const k = got[t]; if (!k) continue;
    // v1.5.4 (Renzio saw "Archers 1, Archers 2"): new men join a household company of that kind you already have, the biggest
    let co = (BL.fillTo && BL.fillTo(s, t)) || s.companies.filter(c => c.house && c.type === t && !c.band && !c.levy).sort((a, b) => (b.trained ? 1 : 0) - (a.trained ? 1 : 0) || b.men - a.men)[0];
    if (!co) { co = X.newCompany(s, t, 0, `the ${houseName(s)} ${BAR_NAMES[t]}`.replace(/^the the /, "the ")); co.house = 1; co.trained = 1; co.gear = 1; }
    const old = co.men; co.men += k; co.xp = co.xp * old / Math.max(1, co.men);
    parts.push(`${fmt(k)} ${C.UNITS[t].plural.toLowerCase()} into ${co.name}`);
  }
  say(s, `Your barracks trained ${fmt(trained)} levies: ${parts.join(", ")} (-${fmt(paid-plan.guard)} gold).`);
}
// a sellsword company that has served long and loyally may ask to swear to your house
function offerSeason(s) {
  if (s.title < 4) return;
  for (const c of s.companies) {
    if (c.house || c.offer || c.born == null || c.born <= lordAt(s)) continue;
    if (s.turn - c.born >= 12 && c.captain && (c.captain.bond || 0) >= 70 && chance(s, 0.04)) {
      c.offer = 1; say(s, `Captain ${c.captain.name} asks that ${c.name} be taken into your house's service. They've fought for you long enough to want it.`); break;
    }
  }
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); barracksSeason(s); offerSeason(s); };

/* ---------- a tourney for the Pillars ---------- */
// hold a tourney with a seat open on the Pillars and its champion is offered the seat: skill proven, the rest unknown
C.TOURNEY_CHAMPS = ["a hedge knight from the Spine nobody had heard of", "a younger son of a minor house", "a sellsword who fought under a borrowed name", "a knight from across the Narrows", "a squire who won his spurs that day", "a woman in plain grey armour"];
const _tour = X.ACT.tourney;
X.ACT.tourney = function (s, o) {
  const r = _tour ? _tour(s, o) : undefined;
  const K = s.court;
  if (K && BL.wallSeats(s) > K.wall.length && !s.dead) {
    const sex = chance(s, 0.25) ? "f" : "m";
    K.tchamp = { id: K.next++, name: `${sex === "f" ? "Dame" : "Ser"} ${pick(s, C.NAMES[sex])} ${pick(s, C.MINOR_SURNAMES)}`, sex, age: ri(s, 20, 34), sword: ri(s, 4, 5), skill: ri(s, 3, 6),
      con: pick(s, ["honourable", "honourable", "pragmatic", "pragmatic", "ruthless"]), flaw: chance(s, 0.35) ? pick(s, ["greedy", "zealot", "bitter"]) : "none",
      conKnown: 0, flawKnown: 0, bond: ri(s, 15, 28), knows: 0, since: s.turn, src: `champion of your tourney: ${pick(s, C.TOURNEY_CHAMPS)}`, capId: null, battles: 0 };
    s.queue.unshift("tourney_wall");
  }
  return r;
};
E.push({ id: "tourney_wall", manual: 1, title: "The tourney's champion",
  text: s => { const c = s.court && s.court.tchamp; return c ? `${c.name}, ${c.src.replace(/^champion of your tourney: /, "")}, unhorsed every rider in the lists. The crowd wants to know if you'll offer ${c.sex === "f" ? "her" : "him"} the open seat among the Pillars. The sword is proven. What's under the armour, nobody knows yet.` : "The lists are empty."; },
  choices: [
    { t: "Offer the seat among the Pillars", hint: "Their conscience and flaws stay hidden until you look into them.", go(s) {
      const K = s.court, c = K && K.tchamp; if (!c) return ""; K.tchamp = null;
      if (K.wall.length >= BL.wallSeats(s)) return "The seat was filled before you could offer it.";
      K.wall.push(c); K.roll.push(c.name); if (s.title >= 6 && !K.wall.some(x => x.keeper)) c.keeper = 1;
      if (s.pop) s.pop.fav = clamp(s.pop.fav + 3, 0, 100);
      chron(s, `${c.name}, champion of the lists, swore to the Pillars.`);
      return `${c.name} kneels in the dust of the lists and swears. The crowd roars. ${gain(s, { renown: 2 })}.`; } },
    { t: "Give a purse and a handshake instead", go(s) { const K = s.court; if (K) K.tchamp = null; return "The champion rides away richer, and a little disappointed."; } }
  ] });

const _mig = BL.migrate;
// v1.5.9 (Renzio: "Ser Gwen", "Ser Odette"): women knights are Dame, in old saves too
function dameFix(s) {
  const fix = p => { if (p && p.sex === "f" && typeof p.name === "string" && /^Ser /.test(p.name)) p.name = p.name.replace(/^Ser /, "Dame "); };
  const K = s.court; if (K) { (K.wall || []).forEach(fix); (K.wallC || []).forEach(fix); fix(K.tchamp); }
  (s.legends || []).forEach(fix);
}
BL.migrate = function (s) { if (_mig) _mig(s); dameFix(s); if (s.title >= 4 && s.flags && s.flags.lordAt == null) s.flags.lordAt = s.turn; trimHousehold(s); };
// v1.5.1 (Renzio chose this): before v1.4.0 "Merge into" could pour sellswords into a household company past the cap.
// Once, on load, household men over the cap go back to sellswords (full wages), biggest merged companies first (barracks men last); the captain stays with the sworn part.
function trimHousehold(s) {
  if (!s.flags || s.flags.hhTrim || s.title < 4 || !s.realm) return; s.flags.hhTrim = 1;
  let over = BL.householdMen(s) - BL.householdCap(s); if (over <= Math.max(20, BL.householdCap(s) * 0.05)) return;   // a holding lost can tip you a little over: leave that be
  const H = s.companies.filter(c => c.house && !c.trained).sort((a, b) => b.men - a.men).concat(s.companies.filter(c => c.house && c.trained)); let moved = 0;
  for (const c of H) {
    if (over <= 0) break; const n = Math.min(over, c.men); if (n <= 0) continue;
    const r = X.newCompany(s, c.type, n); Object.assign(r, { gear: c.gear, xp: c.xp, drills: Object.assign({}, c.drills || {}), born: s.turn, offer: 0 });
    r.captain = BL.newCaptain(s, { traits: 1, bond: 20 });
    c.men -= n; over -= n; moved += n; if (!c.men) c._gone = 1;
  }
  s.companies = s.companies.filter(c => !c._gone);
  if (moved) say(s, `Your stewards counted the household: your lands can keep ${fmt(BL.householdCap(s))} sworn men. ${fmt(moved)} who were merged in past that are sellswords again, on full wages.`);
}

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
