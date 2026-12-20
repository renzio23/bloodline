/* Bloodline v1.8.38 (Renzio, 17 Dec 2026: "make ways so my lands can be prosperous and give more money if I do well, or
   increase tax too"): prosperity.
   Every holding has a prosperity from 0 to 100 (r.pros; 50 until first counted). Its rents scale with it: ×0.6 when ruined,
   ×1.05 at 50, ×1.5 when thriving. Each season it moves a tenth of the way toward a target, which says how well the land
   is run:
     your own lands: 55, taxes (Low +15, High -15, Crushing -35), levies (Light +5, Heavy -8), +4 for each building (up to
     +16), the people's favour (±10), trouble in the holding -25, its source burnt -40.
     everyone else's: 55, trouble -25, burnt -40, a cruel lord -10.
   Your sworn lords' share (12% of their rents) follows their own prosperity, so a land you leave in peace pays you more.
   The tax law already existed (Laws); prosperity is what makes over-taxing cost you in the long run. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { clamp, say, chron } = X;
root.BLPR = 1;

const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : id;
C.PROS_TIERS = [{ at: 0, name: "Ruined" }, { at: 20, name: "Poor" }, { at: 40, name: "Steady" }, { at: 60, name: "Prosperous" }, { at: 80, name: "Thriving" }];
BL.prosOf = (s, id) => { const r = s.realm && s.realm.hold[id]; return r && r.pros != null ? r.pros : 50; };
BL.prosTier = p => { let t = C.PROS_TIERS[0]; for (const x of C.PROS_TIERS) if (p >= x.at) t = x; return t.name; };
BL.prosMult = (s, id) => 0.6 + 0.9 * BL.prosOf(s, id) / 100;
const law = (s, k) => (s.realm.laws || {})[k];
const favMod = s => s.pop ? (s.pop.fav - 50) / 50 : 0;
const nBuilt = r => r.build ? Object.keys(r.build).filter(k => r.build[k] === 1).length : 0;
const burnt = (s, id) => BL.burntMult ? BL.burntMult(s, id) < 1 : false;
// where a holding's prosperity is heading, and why: [[label, points], ...]
BL.prosWhy = function (s, id) {
  const r = s.realm.hold[id], mine = BL.direct(s).includes(id), W = [["the land at peace", 55]];
  if (mine) {
    const t = { low: 15, high: -15, crushing: -35 }[law(s, "tax")]; if (t) W.push([`${C.LAWS.tax.opts[law(s, "tax")].name.toLowerCase()} taxes`, t]);
    const l = { light: 5, heavy: -8 }[law(s, "levy")]; if (l) W.push([`${law(s, "levy")} levies`, l]);
    const b = Math.min(4, nBuilt(r)); if (b) W.push([`${b} building${b === 1 ? "" : "s"}`, b * 4]);
    const f = Math.round(10 * favMod(s)); if (f) W.push([f > 0 ? "the people's love" : "the people's anger", f]);
  } else if (r.lord && (r.lord.traits || []).includes("cruel")) W.push(["a cruel lord", -10]);
  if (r.trouble) W.push([C.TROUBLES[r.trouble.kind] ? C.TROUBLES[r.trouble.kind].name.toLowerCase() : "trouble", -25]);
  if (burnt(s, id)) W.push(["its source burnt", -40]);
  return W;
};
BL.prosTarget = (s, id) => clamp(BL.prosWhy(s, id).reduce((a, w) => a + w[1], 0), 0, 100);
// v1.8.39: a lord lives on his rents now (no contracts, no hiring out), so his own lands pay more.
// v2.1.0: that patch is now a named factor, "Your demesne" (lands you hold yourself, no lord under you): x1.5.
C.RENT_MULT = 1.5;
const own = (s, id) => { const r = s.realm && s.realm.hold[id]; return r && r.liege === "you" && !r.lord; };
BL.rentFactor("prosper", (s, id) => "Prosperity (" + BL.prosTier(BL.prosOf(s, id)).toLowerCase() + ")", (s, id) => s.realm && s.realm.hold[id] ? BL.prosMult(s, id) : 1);
BL.rentFactor("demesne", "Your demesne", (s, id) => own(s, id) ? C.RENT_MULT : 1);
// v3.2.0 (Renzio: a new lord with one keep took 242 a season and paid 617): your seat is where the mill, the market dues and the
// road tolls come in. A Lord's or High Lord's seat pays three-quarters more (a King's Kingsreach has the crown's own sums).
C.SEAT_MULT = 1.75;
// The mill and the tolls are worth about the same anywhere (~180 a season), so a rich seat gains less: up to x1.75.
C.SEAT_GOLD = 180;
let seatNest = 0;
BL.rentFactor("seat", "Your seat (mill, market dues, tolls)", (s, id) => {
  if (seatNest || !(s.title >= 4 && s.title < 6 && own(s, id) && BL.seatOf && BL.seatOf(s) === id)) return 1;
  seatNest = 1; let g = 0; try { g = BL.holdingGold(s, id); } finally { seatNest = 0; }
  return Math.round(Math.min(C.SEAT_MULT, 1 + C.SEAT_GOLD / Math.max(60, g)) * 100) / 100;
});
// v2.8.28 (Renzio, 20 Dec: "make it so I do get a lot of money if I do well; make it reflect how well I manage money and run the
// kingdom"): the crown's city pays by how well the realm is run. Order = 40% how prosperous your lands are (average, from 30 up
// to 80), 35% how many of your sworn lords are content (opinion 50+), 25% the people's favour (from 30 up to 90). Kingsreach's
// rents run from x0.5 (a realm in disorder) to x1.25 (a realm run well): a badly run crown is poor, a well run one rich.
BL.crownOrder = s => {
  const mine = Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === "you"), W = BL.sworn(s);
  const pros = mine.length && BL.prosOf ? mine.reduce((a, id) => a + BL.prosOf(s, id), 0) / mine.length : 50;
  const content = W.length ? W.filter(id => s.realm.hold[id].lord && s.realm.hold[id].lord.op >= 50).length / W.length : 1, fav = s.pop ? s.pop.fav : 50;
  const parts = { pros: clamp((pros - 30) / 50, 0, 1), content, fav: clamp((fav - 30) / 60, 0, 1) };
  return { score: 0.4 * parts.pros + 0.35 * parts.content + 0.25 * parts.fav, pros: Math.round(pros), content: W.length ? `${W.filter(id => s.realm.hold[id].lord && s.realm.hold[id].lord.op >= 50).length} of ${W.length}` : "none", fav: Math.round(fav) };
};
BL.crownMult = s => 0.5 + 0.75 * BL.crownOrder(s).score;
BL.rentFactor("court", "How well the realm is run", (s, id) => id === "kingsreach" && s.title >= 6 && s.crown && s.crown.house === "you" ? BL.crownMult(s) : 1);

function prosSeason(s) {
  const R = s.realm, mine = BL.direct(s), moved = [];
  for (const id in R.hold) {
    if (!HD(id)) continue;
    const r = R.hold[id], p0 = r.pros != null ? r.pros : 50, T = BL.prosTarget(s, id);
    const p = clamp(p0 + (T - p0) * 0.1 + (X.rf ? X.rf(s, -0.5, 0.5) : 0), 0, 100);
    r.pros = Math.round(p * 10) / 10;
    if (mine.includes(id) && BL.prosTier(p) !== BL.prosTier(p0)) moved.push([id, p > p0]);
  }
  for (const [id, up] of moved.slice(0, 3)) {
    const t = BL.prosTier(BL.prosOf(s, id));
    say(s, `${hm(id)} ${up ? "grows" : "sinks"}: ${t.toLowerCase()} now. Its rents ${up ? "rise" : "fall"} with it.`);
    if (up && t === "Thriving") chron(s, `${hm(id)} thrived under your rule.`);
  }
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); if (s.realm && !s.dead) prosSeason(s); };

/* v1.8.39 (Renzio: "who could pay thousands of gold to guard merchants? skip contracts when I become lord and rely on land income,
   like Game of Thrones lords; then missions for renown, like Arryk's Kingsguard against the Brotherhood"): deeds.
   A lord's board holds his duties, made from the same jobs: outlaws (bandits), reavers (raiders), the pass, and his liege's summons
   (skirmish). No wages: outlaws and reavers carry the crown's bounty (a third of what a contract paid; a sixth before v3.2.0), the rest pay nothing but loot.
   A won deed: renown as before, the people's favour +2; outlaws and reavers make one of your holdings richer (+10, the one they
   preyed on); the pass and the summons please your liege (+4). */
BL.makeDeed = function (s, c, i) {
  const R = s.realm, K = BL.start(s), HM = BL.home(s), mine = R ? BL.direct(s) : [], lg = R && R.liege && C.HOUSES[R.liege] ? R.liege : null;
  const enemy = (c.name.match(/ against (.+)$/) || [])[1] || "a border lord", band = (c.name.match(/^Clear out (.+)'s? band$/) || [])[1] || "an outlaw";
  const near = mine.length ? mine[(s.turn + i) % mine.length] : null;
  c.deed = 1; c.near = near;
  if (c.kind === "bandits") { c.name = `Hunt ${band}'s brotherhood`; c.desc = `Outlaws prey on the roads${near ? ` near ${hm(near)}` : ""}. Hunting them is your duty.`; c.pay = Math.round(c.pay / 3); }
  else if (c.kind === "raiders") { c.name = `Run down the reavers${near ? ` burning ${hm(near)}'s farms` : ""}`; c.desc = "Your people expect their lord to come."; c.pay = Math.round(c.pay / 3); }
  else if (c.kind === "pass") { c.name = `Hold ${HM.pass} for the realm`; c.desc = lg ? `House ${C.HOUSES[lg].name} asks its lords to keep the door shut.` : "The pass is the realm's door, and yours to keep shut."; c.pay = 0; }
  else if (c.kind === "skirmish") { c.name = lg ? `Answer House ${C.HOUSES[lg].name}'s summons against ${enemy}` : `Ride against ${enemy}`; c.desc = lg ? "Your liege calls his lords. Forty days' service: no pay, but his favour." : "A lord on your border is testing you. Answer him in the field."; c.pay = 0; }
  c.name = c.name.charAt(0).toUpperCase() + c.name.slice(1);
};
// v1.8.41 (Renzio's screenshot: a lord's board still showing big-paying contracts): a board made before v1.8.39, or before you
// became a lord this season, turns into deeds at once (caravans drop off) instead of waiting for next season's board.
BL.deedCheck = function (s) {
  if (s.title < 4 || !Array.isArray(s.contracts) || !s.contracts.some(c => !c.deed)) return;
  const keep = s.contracts.filter(c => c.deed || c.kind !== "escort");
  keep.forEach((c, i) => { if (!c.deed) BL.makeDeed(s, c, i); });
  s.contracts = keep;
};
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); BL.deedCheck(s); };
const _ol = BL.onLord;
if (_ol) BL.onLord = function (s) { const r = _ol.apply(this, arguments); BL.deedCheck(s); return r; };
BL.deedPays = (s, c) => { const lg = s.realm && s.realm.liege && C.HOUSES[s.realm.liege];
  return `${c.pay ? `The crown's bounty: ${X.fmt(c.pay)} gold, plus` : "No pay:"} what you take from them, renown, your people's love${c.kind === "bandits" || c.kind === "raiders" ? (c.near ? `, and ${hm(c.near)} grows richer` : "") : lg ? `, and House ${lg.name}'s favour` : ""}.`; };
// v2.8.22 (polish): the board's short form: what it pays, and what else comes of it
BL.deedAlso = (s, c) => { const lg = s.realm && s.realm.liege && C.HOUSES[s.realm.liege]; return `Renown, your people's love${c.kind === "bandits" || c.kind === "raiders" ? (c.near ? `, and ${hm(c.near)} grows richer` : "") : lg ? `, and House ${lg.name}'s favour` : ""}.`; };
BL.deedReward = function (s, c) {
  const out = [], R = s.realm;
  if (s.pop) s.pop.fav = Math.min(100, s.pop.fav + 2);
  if ((c.kind === "bandits" || c.kind === "raiders") && c.near && R && R.hold[c.near] && BL.direct(s).includes(c.near)) { const r = R.hold[c.near]; r.pros = Math.min(100, (r.pros != null ? r.pros : 50) + 10); out.push(`The roads around ${hm(c.near)} are safe again: it grows richer`); }
  else if (R && R.liege && R.houses && R.houses[R.liege]) { R.houses[R.liege].op = Math.min(100, R.houses[R.liege].op + 4); out.push(`House ${C.HOUSES[R.liege].name} will remember it`); }
  out.push("your people speak well of you");
  const t = out.join("; ") + ".";
  return t.charAt(0).toUpperCase() + t.slice(1);
};

// the laws say what they do to prosperity
if (C.LAWS && C.LAWS.tax) {
  const T = C.LAWS.tax.opts;
  T.low.desc = "Lords and villages love you. Less gold now; your lands grow richer.";
  T.high.desc = "More gold, grumbling lords, more outlaws. Your lands slowly grow poorer.";
  T.crushing.desc = "Rich now. Rebels soon, and your lands wither.";
}

/* v3.2.0: ransoms. Beat a lord's host and some of its knights are taken; their houses buy them back. A medieval lord's windfall. */
const _obeR = BL.onBattleEnd;
BL.onBattleEnd = function (s, b) {
  if (_obeR) _obeR(s, b);
  try {
    if (!b || b.result !== "won" || s.title < 4 || b.hollowHost || b.ekind !== "host") return;
    const them = (b.start && b.start.them) || 0; if (them < 150 || !X.chance(s, 0.6)) return;
    const n = Math.min(4, X.ri(s, 1, 1 + Math.floor(them / 400))), each = X.ri(s, 90, 220) + 30 * Math.max(0, s.title - 4), g = n * each;
    s.gold += g; X.say(s, `Ransoms: ${n} of their knights were taken on the field, and their houses paid ${X.fmt(g)} gold to have them back.`);
  } catch (e) { /* never breaks a battle */ }
};
if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
