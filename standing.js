/* v6.0.0: a house that kneels is still a house.
   When a great house swore to you its keeps became yours to command, and every system that asked "does this house hold anything?"
   answered no: a crowned king had nobody to foster with, marry into, lend to, trade with, judge between or frighten with the Gloam.
   Four different questions, kept apart:
     who commands and collects        r.liege, B.houseHoldings, B.houseStrength: land OUTSIDE your rule. War, raids and targets ask this. Never widen them.
     whose people are they            B.houseKeeps, B.houseMen: a house's own land; or, if the whole house knelt, the keeps that knelt with it.
     how does the house stand         B.houseStand: "free" (land of its own), "sworn" (all of it kneels, and its head sits in a keep and can speak),
                                      "scattered" (its old lords kneel, but nobody can speak for it), "gone".
     may it be spoken to              B.houseVoice: free or sworn.
   A house is only ever one of these, so its men are never counted for it and for you. A rising moves its keeps back to its own liege first
   (crown.js), and only then is it anybody's enemy. Asking writes nothing and rolls nothing. docs/shared/HOUSE_USES.md lists who asks what. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C } = X;
const R = s => s.realm, hold = (s, id) => s.realm.hold[id];
// the keeps that knelt with a house, not lords who swore to you one by one (those left it: r.was remembers)
B.kneltKeeps = (s, h) => !R(s) || !C.HOUSES[h] ? [] : Object.keys(R(s).hold).filter(id => { const r = hold(s, id), L = r.lord; return r.liege === "you" && !!L && (L.kneeled === h || L.head === h); });
// the family's head, from the living family; null only when it's known that nobody is left. Never made up, never rolled (houseFamily would).
const headOf = (s, h) => { const F = R(s).houses[h] && R(s).houses[h].fam; return F ? F.find(p => p.role === "head" && !p.dead) || null : { name: C.HOUSES[h].head }; };
const captive = (s, h, p) => ["cells", "exile"].includes(p.fate) || !!(s.court && (s.court.prisoners || []).some(q => q.kind === "head" && q.house === h));
// the keep a sworn house speaks from: where its head sits; else its old seat; else a keep one of the family holds
// v6.0.0: and a head whose own hall went with the crown lives as a guest at one of the keeps that knelt with them (hold.guest), and still speaks for the family
B.headSits = function (s, h) {
  const K = B.kneltKeeps(s, h); if (!K.length) return null; const seat = C.HOUSES[h].seat;
  return K.find(id => hold(s, id).lord.head === h) || K.find(id => id === seat) || K.find(id => hold(s, id).lord.house === C.HOUSES[h].name) || null;
};
B.headGuest = (s, h) => B.kneltKeeps(s, h).find(id => hold(s, id).guest === h) || null;
B.headAt = (s, h) => B.headSits(s, h) || B.headGuest(s, h);
B.lodge = function (s, h) {   // nobody displaced, nobody made up: a living, free head, and lords who knelt with that house
  const p = headOf(s, h), K = B.kneltKeeps(s, h); if (!R(s) || !p || !K.length || B.houseHoldings(s, h).length || captive(s, h, p) || B.headAt(s, h)) return null;
  const id = K.slice().sort((a, b) => (hold(s, b).lord.op || 0) - (hold(s, a).lord.op || 0) || (a < b ? -1 : 1))[0]; hold(s, id).guest = h; return id;
};
B.headLord = (s, h) => { const id = B.headSits(s, h); return id ? hold(s, id).lord : null; };
B.houseStand = function (s, h) {
  if (!R(s) || !C.HOUSES[h] || !R(s).houses[h]) return "gone";
  if (B.houseHoldings(s, h).length) return "free";
  if (!B.kneltKeeps(s, h).length) return "gone";
  const p = headOf(s, h); return p && !captive(s, h, p) && B.headAt(s, h) ? "sworn" : "scattered";
};
B.houseHeadP = (s, h) => R(s) && C.HOUSES[h] ? headOf(s, h) : null;
B.houseHead = (s, h) => { const p = R(s) && C.HOUSES[h] ? headOf(s, h) : null; return p ? p.name : ""; };   // the living head's name, or nothing
/* v7.0.0 (the review, 24 Dec 2026: "Lord Aldwin Caddoc is in your cells and will hear terms"): while you hold the head, somebody else sits in the
   chair. The heir if they're grown and free, then whoever's left of the family, then their steward */
B.headHeld = (s, h) => { const p = R(s) && C.HOUSES[h] ? headOf(s, h) : null; return p && (p.fate === "cells" || (s.court && (s.court.prisoners || []).some(q => q.kind === "head" && q.house === h && (q.headBorn != null ? q.headBorn === p.born : bare(q.name) === bare(p.name))))) ? p : null; };
B.speaker = (s, h) => {
  const p = R(s) && C.HOUSES[h] ? headOf(s, h) : null; if (!p || !B.headHeld(s, h)) return p; const W = R(s).houses[h], ok = q => q !== p && !q.dead && q.role !== "away" && !q.kept && !["cells", "exile", "ward", "hostage", "holy"].includes(q.fate) && B.ageNow(s, q.born) >= 16, F = (W.fam || []).filter(ok), O = ["heir", "spouse", "child", "widow", "elder"];
  const q = F.sort((a, b) => (O.indexOf(a.role) + 9) % 9 - (O.indexOf(b.role) + 9) % 9 || a.born - b.born)[0], st = (W.staff || {}).steward; return q || (st ? { name: st.name, sex: st.sex, born: st.born, steward: 1 } : p);
};
B.houseVoice = (s, h) => { const st = B.houseStand(s, h); return st === "free" || st === "sworn"; };
B.houseEnded = (s, h) => { const F = R(s) && R(s).houses[h] && R(s).houses[h].fam || []; return !C.HOUSES[h] || F.length > 0 && F.every(f => f.dead || f.role === "away") && !B.houseHoldings(s, h).length; };   // v7.0.0: nobody left to go back to
B.houseSworn = (s, h) => B.houseStand(s, h) === "sworn";
B.voices = s => !R(s) ? [] : Object.keys(C.HOUSES).filter(h => B.houseVoice(s, h));
B.houseKeeps = (s, h) => { const out = R(s) ? B.houseHoldings(s, h) : []; return out.length ? out : B.kneltKeeps(s, h); };
B.houseMen = (s, h) => B.houseKeeps(s, h).reduce((a, id) => a + (hold(s, id).levy || 0), 0);
// Who sits where: marked only when the lord in the chair is the family's own living head by name. Used at a coronation and on old saves.
const bare = n => String(n || "").replace(/^(Lord|Lady|King|Queen) /, "");
B.markHead = function (s, h) {
  const K = B.kneltKeeps(s, h), p = headOf(s, h); if (!K.length || !p || K.some(id => hold(s, id).lord.head === h)) return;
  const id = K.find(id => { const L = hold(s, id).lord; return L.house === C.HOUSES[h].name && bare(L.name) === bare(p.name); }); if (id) hold(s, id).lord.head = h;
};
/* Old saves: say whose a keep was only when two records agree, and otherwise leave it unknown. The crown's three keeps changed hands at a
   coronation without a mark until 5.7: the map says whose they were first, and that house's own history says when it lost the crown.
   No lord, head or family is ever made here, and running it again changes nothing. */
B.mendStanding = function (s) {
  if (!R(s) || !R(s).hold) return;
  for (const h in C.HOUSES) if (R(s).houses[h]) B.markHead(s, h);
  if (s.title >= 6 && !R(s).lodged) { R(s).lodged = 1; for (const h in C.HOUSES) if (R(s).houses[h] && B.houseStand(s, h) === "scattered") B.lodge(s, h); }   // once: a crown taken before 6.0
  if (s.title >= 6 && s.crown && s.crown.house === "you") for (const id of ["kingsreach", "brindle", "hollin"]) {
    const r = hold(s, id), h = C.HOLDINGS[id].liege, W = R(s).houses[h]; if (!r || r.liege !== "you" || r.was || (r.lord && (r.lord.kneeled || r.lord.head)) || !W) continue;
    const last = (W.hist || []).filter(e => /^(Took|Lost) the crown/.test(e.t)).pop(); if (last && /^Lost/.test(last.t)) r.was = h;
  }
};
const _bk = B.becomeKing; B.becomeKing = function (s) {
  const spoke = B.voices(s), r = _bk.apply(this, arguments);
  for (const h of spoke) if (!B.houseVoice(s, h)) { const id = B.lodge(s, h), p = id && headOf(s, h); if (id && B.news) B.news(s, `${p.name} of House ${C.HOUSES[h].name} has gone to live at ${C.HOLDINGS[id].name.replace(/^the /, "the ")}, where the lord still stands up for ${p.sex === "f" ? "her" : "him"}.`); }
  return r;
};
const _mig = B.migrate; B.migrate = function (s) { const r = _mig ? _mig.apply(this, arguments) : undefined; B.mendStanding(s); return r; };
B.standText = (s, h) => ({ free: "", sworn: "Sworn to you", scattered: "Its lords kneel; nobody speaks for it", gone: "No lands" })[B.houseStand(s, h)];
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
