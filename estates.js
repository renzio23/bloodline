/* v5.2.0: running an estate.
   1. The forecast: next season's gold and food under today's orders, a plausible bad season beside it, and the way out.
   2. Works that multiply rents (market, mine, customs house, wool hall, two guilds) are priced by the town they serve: about
      six seasons of what they add. The price used to be fixed, so a rich keep had a deep mine back in ten days.
   3. A grant has terms. Custom, by the sword, by the purse or by the blood. They follow the family that holds the land.
   State: lord.tenure = {k, maker, date, at, aid}. Everything here is optional on old saves. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt } = X;
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^the /, "The ");
const round10 = n => Math.round(n / 10) * 10;

/* ================= prices that grow with the town ================= */
C.WORK_YEARS = 1.5;   // how long a rent-multiplying work takes to pay for itself, wherever it stands
C.RENT_WORKS = { market: 0.2, mine: 0.4, customs: 0.25, woolhall: 0.25 };
C.RENT_GUILDS = { merchants: 0.25, weavers: 0.15 };
// What the place earns in an ordinary year. War, fire, strikes and a bad harvest don't make masons cheaper.
const PASSING = ["harvest", "scar", "burnt", "fallen", "pledged"];
// Your seat's mill and tolls are a flat sum (C.SEAT_GOLD), so its multiplier moves with war and harvest: add the sum itself, last.
const steady = function (s, id, more) {
  const H = HD(id), base = H.gold || Math.round(H.levy * (H.kind === "town" || H.kind === "city" ? 0.4 : 0.3));
  let seat = 0; const g = B.rentParts({ ...s }, id).reduce((a, p) => { if (p.key === "seat") { seat = p.x > 1; return a; } return PASSING.includes(p.key) || (p.key === "guild" && !p.x) ? a : a * p.x; }, base * (1 + (more || 0)));
  return g + (seat ? Math.min(C.SEAT_GOLD, g * (C.SEAT_MULT - 1)) : 0);
};
B.steadyRent = (s, id) => Math.round(steady(s, id));
B.rentWork = (s, id, rate) => round10((steady(s, id, rate) - steady(s, id)) * 4 * C.WORK_YEARS);
const _bc = B.buildCost;
B.buildCost = function (s, id, k) {
  const c = _bc(s, id, k), rate = C.RENT_WORKS[k];
  return rate ? Math.max(c, round10(B.rentWork(s, id, rate) * c / C.BUILDINGS[k].cost)) : c;
};
const _gc = B.guildCost;
B.guildCost = (s, id, g) => Math.max(_gc(s), id && C.RENT_GUILDS[g] ? B.rentWork(s, id, C.RENT_GUILDS[g]) : 0);
const _ch = B.charter;
B.charter = function (s, id, g) {
  if (!s.dep || !B.guildTowns(s).includes(id) || !C.GUILDS[g] || s.dep.guilds[id]) return _ch(s, id, g);
  const c = B.guildCost(s, id, g); if (s.gold < c) return `A charter costs ${fmt(c)} gold.`;
  const before = s.gold, out = _ch(s, id, g);
  if (s.dep.guilds[id] === g) s.gold = before - c;
  return out;
};

/* ================= the terms of a grant ================= */
C.TENURES = {
  custom: { name: "By custom", desc: "The usual dues, 12% of the rents. Men according to how well the lord likes you." },
  sword: { name: "By the sword", desc: "No dues. Every man, whenever you call, from 25 opinion up. The richer the land, the better they're armed." },
  purse: { name: "By the purse", desc: "A third of the rents every season, from 25 opinion up. Half the men at best." },
  blood: { name: "By the blood", desc: "The usual dues and men. The family swears to your children too: when your heir rules, they stand by them first." }
};
const lordAt = (s, id) => { const r = s.realm && s.realm.hold[id]; return r && r.liege === "you" ? r.lord : null; };
B.tenureOf = (s, id) => { const L = lordAt(s, id); return (L && L.tenure && L.tenure.k) || "custom"; };
B.duesRate = (s, id) => { const L = lordAt(s, id); return !L || L.op < 25 ? 0 : { sword: 0, purse: 1 / 3 }[B.tenureOf(s, id)] ?? 0.12; };
B.duesOf = (s, id) => Math.round(B.holdingGold(s, id) * B.duesRate(s, id));
const _ri = B.realmIncome;
B.realmIncome = function (s) {
  const I = _ri(s); if (!s.realm) return I;
  for (const id of B.sworn(s)) if (B.tenureOf(s, id) !== "custom" && lordAt(s, id).op >= 25) I.gold += B.duesOf(s, id) - Math.round(B.holdingGold(s, id) * 0.12);
  return I;
};
// Sworn by the sword: in full from 25 opinion. By the purse: never more than half.
const _mu = B.muster;
B.muster = function (s) {
  const out = _mu(s);
  for (const m of out) {
    const L = m.lord && lordAt(s, m.from); if (!L || !["comes", "half", "price", "refuses"].includes(m.answer)) continue;
    const k = B.tenureOf(s, m.from); if (k === "sword") m.q *= B.swordArms(L.tenure.worth || 0);
    if (L.answers > s.turn || (L.op >= 25 && k === "sword")) Object.assign(m, { men: m.full, answer: "comes", turn: 0 });
    else if (k === "purse" && m.men > m.full / 2) Object.assign(m, { men: Math.round(m.full / 2), answer: "half" });
  }
  return out;
};
const _gl = B.grantLand;
B.grantLand = function (s, id, who, terms) {
  const worth = s.realm && s.realm.hold[id] && !s.realm.hold[id].lord ? B.steadyRent(s, id) : 0;
  let out = _gl(s, id, who); const L = lordAt(s, id);
  if (!L || !L.granted || L.tenure) return out;
  L.tenure = { k: C.TENURES[terms] ? terms : "custom", maker: s.hero.name, date: B.date(s), at: s.turn, worth };
  // Everyone who carries a sword for you watches what service earns. A rich keep given away is talked about for years.
  const n = B.openHand(worth);
  if (n) {
    s.renown += n;
    for (const c of s.companies) for (const k of [c.captain].concat(c.lts || [])) if (k) k.bond = clamp((k.bond || 0) + n, 0, 100);
    for (const w of (s.court && s.court.wall) || []) w.bond = clamp((w.bond || 0) + n, 0, 100);
    out += ` Every sword in your service hears what loyalty earns here: +${n} renown, and your captains and Pillars think more of you (+${n}).`;
  }
  return out;
};
// Rents that stay with the lord turn into mail, horses and drill: up to 40% stronger, man for man, from the richest keeps
B.swordArms = worth => 1 + 0.04 * B.openHand(worth);
B.openHand = worth => clamp(Math.round(Math.sqrt(worth / 100)) - 1, 0, 10);
// Once in each lord's life: the aid of the land. A knighted heir, a daughter's wedding, a ransom, a war.
B.aidOf = function (s, id) {
  const L = lordAt(s, id); if (!L || !L.tenure) return null;
  const gold = Math.round(B.steadyRent(s, id) * 0.8);
  return { gold, why: L.tenure.aid ? `${L.name} has paid it once. The next lord will owe it again.` : L.op < 40 ? "Needs opinion 40." : s.realm.hold[id].trouble ? "Not while there's trouble there." : B.isFallen(s, id) ? "The keep has fallen." : "" };
};
B.askAid = function (s, id) {
  const A = B.aidOf(s, id); if (!A) return ""; if (A.why) return A.why;
  const L = lordAt(s, id); L.tenure.aid = s.turn; s.gold += A.gold; L.op = clamp(L.op - 6, 0, 100);
  chron(s, `${L.name} paid the aid of ${hm(id)}: ${fmt(A.gold)} gold.`);
  return `${L.name} empties the strongboxes of ${hm(id)} for you, as the grant demands: +${fmt(A.gold)} gold. It won't be owed again in this lord's life.`;
};
B.tenureLine = (s, id) => {
  const L = lordAt(s, id), T = L && L.tenure; if (!T) return "";
  return `Held ${C.TENURES[T.k].name.toLowerCase()} · granted by ${T.maker}`;
};
const _os = B.onSucceed;
B.onSucceed = function (s, lines) {
  if (_os) _os.apply(this, arguments);
  if (!s.realm) return;
  const kept = B.sworn(s).filter(id => B.tenureOf(s, id) === "blood" && lordAt(s, id).tenure.maker !== s.hero.name);
  for (const id of kept) { const L = lordAt(s, id); L.op = Math.max(L.op, 72); L.held = Math.max(L.held || 0, s.turn + 20); }
  if (kept.length) lines.push(`${lordAt(s, kept[0]).name}${kept.length > 1 ? ` and ${kept.length - 1} other${kept.length > 2 ? "s" : ""}` : ""} hold${kept.length > 1 ? "" : "s"} land by the blood. They were the first to kneel to ${s.hero.name}.`);
};

/* ================= the people who earned it ================= */
// Rule a rich keep yourself for long enough and someone with scars will ask who it's for. Refusing is free, once.
const RICH = 1400;   // v5.2.1: was 2,500, which only a quarter of rulers with a keep to spare ever held
const claimantFor = (s, who) => { const g = B.householdKnights(s).find(g => g.id === who); return g ? { id: g.id, name: g.p.name, sex: g.p.sex, p: g.p } : null; };
B.landAsk = function (s) {
  if (!s.realm || s.title < 4 || (s.landVow && s.landVow.by >= s.turn)) return null;
  const id = B.grantables(s).filter(id => !s.realm.hold[id].trouble && !B.isFallen(s, id)).map(id => [id, B.steadyRent(s, id)]).filter(x => x[1] >= RICH).sort((a, b) => b[1] - a[1])[0];
  const ok = new Set(B.grantees(s).map(g => g.id)), g = id && B.householdKnights(s).filter(g => ok.has(g.id) && !g.id.startsWith("wall:") && (g.p.battles || 0) >= 5 && (g.p.bond || 0) >= 45 && !(g.p.landNo > s.turn)).sort((a, b) => (b.p.battles || 0) * (b.p.bond || 0) - (a.p.battles || 0) * (a.p.bond || 0))[0];
  return g ? { id: id[0], who: g.id } : null;
};
// the promise was made to a person, wherever they serve by now
const vowed = (s, V) => { const g = B.householdKnights(s).find(g => g.p.name === V.name); return g ? { id: g.id, name: g.p.name, sex: g.p.sex, p: g.p } : null; };
const warm = (p, n) => { if (p) p.bond = clamp((p.bond || 0) + n, 0, 100); };
const _rs = B.realmSeason;
B.realmSeason = function (s) {
  _rs.apply(this, arguments); if (!s.realm || s.title < 4 || s.dead) return;
  const V = s.landVow; if (V && s.turn >= V.by) { delete s.landVow; const c = vowed(s, V); if (c) { warm(c.p, -35); s.renown = Math.max(0, s.renown - 6); say(s, `You promised ${V.name} land, and the day has come and gone. ${c.sex === "f" ? "She" : "He"} doesn't mention it. Everyone else does. (Bond −35, renown −6.)`); } }
  if (s.turn - (s.landAsked ?? -99) < 16 || s.queue.some(q => /^(land_|debt_|kept_)/.test(q)) || !B._.chance(s, 0.2)) return;   // one asker at a time, four years apart
  const a = B.landAsk(s); if (a) { s.landAsked = s.turn; s.queue.push(`land_ask:${a.id}:${a.who}`); }
};
const EV = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const LA = s => { const [id, ...w] = s.evArg || [], c = claimantFor(s, w.join(":")); return c && B.grantables(s).includes(id) && B.grantees(s).some(g => g.id === c.id) ? { ...c, id, who: c.id } : null; };
EV.push({ id: "land_ask", manual: 1, valid: s => !!LA(s), title: s => `Who is ${hm(LA(s).id)} for?`,
  text: s => { const a = LA(s); return `${a.name} waits until the others have gone, and then doesn't sit down. "${a.p.battles} battle${a.p.battles === 1 ? "" : "s"}," ${a.sex === "f" ? "she" : "he"} says. "I'm not complaining. But ${hm(a.id)} ${B.start(s).grant === a.id ? "is yours, and you're never in it" : "has had no lord since you took it"}, and people ask me who it's for. I'd like to know what to tell them." The door isn't quite shut. Somebody is listening behind it.`; },
  choices: s => { const a = LA(s); if (!a) return [{ t: "Not now", go: () => "" }]; const gold = Math.round(B.steadyRent(s, a.id) / 10) * 10, give = k => s2 => { delete s2.landVow; return B.grantLand(s2, a.id, a.who, k); }; return [
    { t: `"It's yours. Hold it by the sword."`, hint: C.TENURES.sword.desc, go: give("sword") }, { t: `"It's yours. Hold it by the purse."`, hint: C.TENURES.purse.desc, go: give("purse") }, { t: `"It's yours, and your children's."`, hint: C.TENURES.blood.desc, go: give("blood") },
    { t: `"You'll have land within two years."`, hint: "Any keep will do. A promise like that is worth something, until it isn't.", go: s2 => { s2.landVow = { who: a.who, name: a.name, by: s2.turn + 8 }; warm(claimantFor(s2, a.who).p, 8); return `${a.name} nods, once. By supper everyone knows the date.`; } },
    { t: `A season's rent from ${hm(a.id)}: ${fmt(gold)} gold`, hint: "Generous, and not what was asked.", req: s2 => s2.gold < gold ? "Not enough gold." : null, go: s2 => { s2.gold -= gold; const me = claimantFor(s2, a.who).p; warm(me, 5); me.landNo = s2.turn + 24; return `${a.name} looks at it for a while. "That's a great deal of money," ${a.sex === "f" ? "she" : "he"} says, and it isn't quite thanks.`; } },
    { t: `"It's mine."`, hint: "True. The one behind the door will tell the others.", go: s2 => { const me = claimantFor(s2, a.who).p; warm(me, -14); me.landNo = s2.turn + 32; for (const g of B.householdKnights(s2)) if (g.p !== me) warm(g.p, -3); return `"Then that's what I'll tell them," says ${a.name}.`; } }]; } });
B._evmap = null;
const _gl2 = B.grantLand;
B.grantLand = function (s, id, who, terms) { const V = s.landVow, c = V && vowed(s, V), out = _gl2(s, id, who, terms); if (c && c.id === who && lordAt(s, id)) delete s.landVow; return out; };

/* ================= the forecast ================= */
const tradeOf = s => s.dep && s.dep.routes && B.routeIncome ? Object.keys(s.dep.routes).map(h => [h, B.routeIncome(s, h)]) : [];
B.forecastExtras = [];   // debts.js and works.js add [label, gold] lines
// Pure: works on shallow copies only, never on the game's dice.
B.coinForecast = function (s0) {
  const s = { ...s0 }, lord = s.title >= 4 && s.realm, I = lord ? B.realmIncome(s) : { gold: 0, food: 0, wages: 0 };
  const inn = [], out = [], put = (L, k, n) => { n = Math.round(n); if (n) L.push([k, n]); };
  put(inn, "Your lands", I.gold);
  const trade = lord ? tradeOf(s) : []; put(inn, "Trade routes", trade.reduce((a, t) => a + t[1], 0));
  put(out, "Army wages", B.wages(s)); put(out, "Garrisons", I.wages);
  if (lord) { put(out, "Buildings", B.upkeep(s)); put(out, "Council", B.councilWages(s)); if (B.watchWages) put(out, "The Lantern Watch", B.watchWages(s)); }
  if (s.dep) put(out, "Loans due", s.dep.loans.filter(l => l.due <= s.turn).reduce((a, l) => a + l.owed + Math.round(l.amt * C.BANK.rate), 0));
  if (lord) for (const f of B.forecastExtras) for (const [k, n] of f(s)) put(n < 0 ? out : inn, k, Math.abs(n));
  const need = B.foodNeed(s), auto = s.orders && s.orders.autobuy && s.food < need * 2 ? Math.max(0, need * 2 - s.food) : 0;
  const meals = Math.max(0, need - s.food) * B.foodPrice(s); put(out, "Food bought", Math.min(auto * B.foodPrice(s), Math.max(0, s.gold, lord && B.foodOnRents(s) >= B.wages(s) ? meals : 0)));
  const sum = L => L.reduce((a, x) => a + x[1], 0), bought = sum(out.filter(x => x[0] === "Food bought")) / B.foodPrice(s);
  const net = sum(inn) - sum(out), food = Math.round(I.food - need + bought);
  // A bad season, not the worst: outlaws at your richest keep, your best route shut, and a poor harvest if one is due.
  const why = [], hit = { gold: 0, food: 0 };
  if (lord) {
    const rich = B.direct(s).filter(id => !s.realm.hold[id].trouble).map(id => [id, B.holdingGold(s, id)]).sort((a, b) => b[1] - a[1])[0];
    if (rich && rich[1]) { const cut = (C.TROUBLES.bandits || { cut: 0.3 }).cut; hit.gold += rich[1] * cut; hit.food += B.holdingFood(s, rich[0]) * 0.25; why.push(`outlaws at ${hm(rich[0])}`); }
    const best = trade.slice().sort((a, b) => b[1] - a[1])[0]; if (best) { hit.gold += best[1]; why.push(`the road to ${B.routeName(s, best[0])} closed`); }
    if (s.season === 2) {
      const now = C.HARVESTS[s.realm.harvest == null ? 2 : s.realm.harvest].m, poor = Math.min(now, ...C.HARVESTS.map(h => h.m).filter(m => m >= 0.6 && m < 1));
      hit.gold += I.gold * (1 - (0.85 + 0.15 * poor) / (0.85 + 0.15 * now)); hit.food += I.food * (1 - poor / now); why.push("a thin harvest");
    }
  }
  const badNet = Math.round(net - hit.gold), badFood = Math.round(food - hit.food);
  const runs = (have, n) => n >= 0 ? 99 : Math.max(0, Math.floor(have / -n));
  return { inn, out, net, food, gold: Math.floor(s.gold + net), store: Math.max(0, Math.floor(s.food + food)), need,
    bad: { net: badNet, food: badFood, gold: Math.floor(s.gold + badNet), store: Math.max(0, Math.floor(s.food + badFood)), why },
    goldRuns: runs(s.gold, net), foodRuns: runs(s.food, food), short: s.food + food + need < need };
};
// What would fix it: only things that can be done now, best first. Each: [title, what it brings, the tap that does it].
B.remedies = function (s, kind) {
  const R = [], lord = s.title >= 4 && s.realm, add = (n, title, line, tap) => R.push({ n, title, line, tap });
  if (kind === "food") {
    if (s.gold >= 10) add(5, "Buy food", `${B.foodPrice(s) > 1 ? "Dear in this season" : "At today's price"}: ${+B.foodPrice(s).toFixed(1)} gold each`, { a: "sheet", s: "market" });
    if (lord) for (const id of B.direct(s).filter(id => s.realm.hold[id].trouble).slice(0, 1)) add(4, `Clear ${hm(id)}`, "Its harvest is cut by a quarter until you do", { a: "keep", id });
    if (lord && s.realm.laws.levy === "heavy") add(3, "Ease the levies", "Heavy levies leave fields short", { a: "goto", t: "court", v: "rule" });
    return R.sort((a, b) => b.n - a.n).slice(0, 3);
  }
  if (lord) {
    const aid = B.sworn(s).map(id => [id, B.aidOf(s, id)]).filter(x => x[1] && !x[1].why).sort((a, b) => b[1].gold - a[1].gold)[0];
    if (aid) add(aid[1].gold, `Ask the aid of ${hm(aid[0])}`, `${fmt(aid[1].gold)} gold, once in this lord's life`, { a: "keep", id: aid[0] });
    if (B.debtRemedy) { const d = B.debtRemedy(s); if (d) add(d.n, d.title, d.line, d.tap); }
    const free = s.dep && Object.keys(s.dep.routes).length < B.routeCap(s) && B.routeTargets(s).filter(h => B.routeOp(s, h) >= B.routeNeed(s, h) && s.gold >= B.routeCost(s, h)).map(h => [h, B.routeIncome(s, h)]).sort((a, b) => b[1] - a[1])[0];
    if (free) add(free[1] * 4, "Open a trade route", `${B.routeName(s, free[0])}: about ${fmt(free[1])} a season`, { a: "goto", t: "realm", v: "trade" });
    const bad = B.direct(s).filter(id => s.realm.hold[id].trouble).sort((a, b) => B.steadyRent(s, b) - B.steadyRent(s, a))[0];
    if (bad) add(B.steadyRent(s, bad), `Clear ${hm(bad)}`, "Trouble there is eating its rents", { a: "keep", id: bad });
    if (s.dep && s.dep.credit >= 15 && B.loanMax(s) >= 100) add(60, `Borrow from ${C.BANK.name}`, `Up to ${fmt(B.loanMax(s))} gold at ${Math.round(C.BANK.rate * 100)}% a season`, { a: "goto", t: "realm", v: "trade" });
  }
  const hired = B.onWages(s).filter(c => !B.letGoWhy(s, c)).reduce((a, c) => a + B.letGoSaves(c, B.letGoMax(c)).gold, 0);   // v5.7.0: only what that page can save (it counted brotherhoods who serve for nothing: "yours cost 7,414" of 7,125 in wages)
  if (hired > 0) add(hired, "Let sellswords go", `Up to ${fmt(hired)} gold a season saved`, { a: "sheet", s: "letgo" });
  return R.sort((a, b) => b.n - a.n).slice(0, 3);
};

if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
