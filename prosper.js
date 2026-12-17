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
const _gm = BL.goldMult;
BL.goldMult = (s, id) => (_gm ? _gm(s, id) : 1) * (s.realm && s.realm.hold[id] ? BL.prosMult(s, id) : 1);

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

// the laws say what they do to prosperity
if (C.LAWS && C.LAWS.tax) {
  const T = C.LAWS.tax.opts;
  T.low.desc = "Lords and villages love you. Less gold now; your lands grow richer.";
  T.high.desc = "More gold, grumbling lords, more outlaws. Your lands slowly grow poorer.";
  T.crushing.desc = "Rich now. Rebels soon, and your lands wither.";
}

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
