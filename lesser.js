/* v7.10.2 (Renzio, 26 Dec 2026: "the great houses are easy to find on Realm → Houses, but the smaller ones are very hard to find"): every keep held by a
   family that isn't a great house on its own seat, region by region. Your region first, then the realm's own order. Worked out from the land each time it's
   shown, so it's never behind a death, a grant or a war. Changes nothing, rolls nothing, and says nothing his own page wouldn't tell you. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C } = X;
const HD = id => C.HOLDINGS[id], last = n => { const b = B.bareName(n || ""); return / /.test(b) ? b.split(" ").pop() : b; }, sur = L => L.house || last(L.name);
const great = n => Object.keys(C.HOUSES).find(h => C.HOUSES[h].name === n);
// yours outright, nobody's, the Gloam's, or a great house at home: none of those is a lesser house
const lesser = (s, id) => { const r = s.realm.hold[id], L = r && r.lord; return !!L && !B.isFallen(s, id) && !L.head && !(HD(id).seat && great(sur(L)) && C.PROVINCES[HD(id).prov].house === great(sur(L))); };
// family: one of your own house, or the people you, or one of your children, married into. Only what the marriage itself wrote down
const kin = (s, L) => {
  const n = sur(L), g = great(n); if (L.kin || (s.house && s.house.name === n)) return true;
  const D = s.dyn || {}, I = s.intr || {}, from = p => !!p && (g ? p.house === g : !p.house && !!(p.lord || p.vorn || p.lordId) && (p.surname || last(p.name)) === n);
  return from(I.spouse) || (D.kids || []).concat(D.sibs || []).some(k => k.alive !== false && (from(k.married) || from(k.spouse)));
};
const learned = (s, L) => L.read != null && s.turn - L.read <= 4 && L.opL != null;   // the same rule as "Win him over"
B.lesserTag = function (s, id) {
  const r = s.realm.hold[id], L = r.lord, mine = r.liege === "you", W = s.realm.houses[r.liege];
  if (!mine && W && W.war) return { k: "war", t: "At war", c: "bad" };
  if (B.risingAt && B.risingAt(s, id) || mine && r.trouble && r.trouble.kind === "rebel") return { k: "rebel", t: "Rebelling", c: "bad" };
  if (kin(s, L)) return { k: "kin", t: "Your kin", c: "gold" };
  if (mine) return L.op < 40 ? { k: "cold", t: "Unhappy", c: "warn" } : { k: "sworn", t: "Sworn", c: "good" };
  { const f = B.friendOf && B.friendOf(s, id); if (f) return f.k === "mind" ? { k: "sworn", t: "Yours", c: "hollow" } : f.k === "afraid" ? { k: "cold", t: "Afraid", c: "warn" } : { k: "friend", t: "Friend", c: "good" }; }   // v8.1.0
  return learned(s, L) && L.opL < 40 ? { k: "cold", t: "Unhappy", c: "warn" } : null;
};
// somebody there needs you: trouble or a siege at a sworn lord's, or a neighbour who has asked
B.lesserNeeds = (s, id) => { const r = s.realm.hold[id]; return r.liege === "you" && !!(r.trouble || (s.realm.threats || []).some(t => t.id === id)) || !!(B.regionAsks && B.regionAsks(s).some(a => a.id === id)); };
B.lesserHouses = function (s) {
  if (!s.realm) return [];
  const own = B.lesserHome(s), P = Object.keys(C.PROVINCES);
  return [own].concat(P.filter(p => p !== own)).map(p => {
    const list = Object.keys(s.realm.hold).filter(id => HD(id) && HD(id).prov === p && lesser(s, id)).map(id => { const r = s.realm.hold[id]; return { id, name: sur(r.lord), keep: HD(id).name, arms: B.lordArms ? B.lordArms(r.lord, s) : r.lord.banner, men: Math.round(r.levy || 0), liege: r.liege, tag: B.lesserTag(s, id), need: B.lesserNeeds(s, id) }; });
    return { p, name: C.PROVINCES[p].name, own: p === own, list, war: list.some(x => x.tag && x.tag.k === "war"), need: list.some(x => x.need) };
  });
};
B.lesserHome = s => { const m = B.homeProv(s) || (s.title >= 4 && B.mineAll(s)[0] ? HD(B.mineAll(s)[0]).prov : null); return m || B.start(s).prov; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
