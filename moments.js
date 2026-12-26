/* v7.0.0: the moments. Nine times in a life the page stops and there's a picture: a lordship, a marriage, a crown, a house changing hands, a death
   close to you, a great victory, the night the secret found you, the Gloam coming, and the Gloam broken. The first time in a life it has the whole
   page, and one tap goes on. After that it's a strip over the words. This file only knows which moment a page is telling, and what's been shown.
   Nothing in the rules reads it. State: s.cer = { t0 when we started looking, seen {kind: which ruler}, q [{ k, n, at|f|id }], d [who's been mourned here] } */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, fmt, cap } = X;
const gen = s => s.dyn && s.dyn.rulers ? s.dyn.rulers.length - 1 : 0, Z = s => s.cer || (s.cer = { t0: s.turn }), GREAT = 1200, first = n => B.given(n);
const put = (s, m) => { const z = Z(s); z.q = (z.q || []).filter(q => s.turn - q.n < 2 && q.k !== m.k).concat({ n: s.turn, ...m }).slice(-3); };
B.momentSeen = (s, k) => !!(s.cer && s.cer.seen && s.cer.seen[k] === gen(s));
B.momentShown = (s, m) => { const z = Z(s); (z.seen = z.seen || {})[m.k] = gen(s); if (m.q && !s.pending) z.q = (z.q || []).filter(q => !(q.k === m.k && q.n === m.n)); return ""; };
// somebody close died since we last looked: a husband or wife, a child, a parent. Whoever ruled before you is the other moment
const close = s => { const me = s.hero && s.hero.f && B.famOf(s, s.hero.f), R = s.dyn && s.dyn.rulers || []; if (!me) return []; const L = [...(me.m || []).map(m => m.w), ...B.famKids(s, s.hero.f), ...(me.pa || [])], last = R.length > 1 ? R[R.length - 2] : null; return L.filter(id => !(last && last.f === id && last.died !== "Stepped down")).map(id => [id, B.famOf(s, id)]).filter(x => x[1] && x[1].d != null); };
B.momentLook = s => { if (!s || !s.fam || !s.hero || s.dead) return; const z = Z(s); for (const [id, p] of close(s)) if (p.d > z.t0 && s.turn - p.d < 2 && !(z.d || []).includes(id)) { z.d = (z.d || []).concat(id).slice(-6); put(s, { k: "death", f: id }); } };
const _sync = B.famSync; B.famSync = function (s) { const r = _sync.apply(this, arguments); B.momentLook(s); return r; };
const _found = B.foundHouse; B.foundHouse = function (s) { const r = _found.apply(this, arguments); put(s, { k: "lord" }); return r; };
const _king = B.becomeKing; B.becomeKing = function (s, self) { const was = s.title, r = _king.apply(this, arguments); if (was < 6 && s.title >= 6) put(s, { k: "crown", self: self ? 1 : 0 }); return r; };   // every road to it, and whose hand it was
// won with a host against a host, on a field you were on. The first one, in each life
const _bc = B.battleContinue; B.battleContinue = function (s) {
  const n = (s.battles || []).length, last = n && s.battles[n - 1].id, r = _bc.apply(this, arguments), b = (s.battles || [])[(s.battles || []).length - 1];
  if (b && b.id !== last && b.result === "won" && b.start && b.start.you + b.start.them >= GREAT && b.start.them >= 300 && B.markPlace(b.place) && !B.momentSeen(s, "victory") && !s.dead) put(s, { k: "victory", id: b.id }); return r;
};
/* which moment is this page telling? page: "ev" a scene that's open, "wed" the day you married, "" nothing open: whatever's waiting */
const EV = { succeeded: "heir", gloam_comes: "gloam", gloam_broken: "broken", claim_seat: "seat" };   // v7.10.0: a great house's chair, come by blood (claim.js)
B.momentOf = (s, page) => {
  const p = s.pending, q = s.cer && s.cer.q || [], w = k => { const m = q.find(m => m.k === k && s.turn - m.n < 2); return m ? { ...m, q: 1 } : null; };
  if (p) { if (p.type !== "event") return null; if (EV[p.id]) { const d = p.id === "claim_seat" && B.claimSeat(s, String((s.evArg || [])[0] || "")); return p.result == null ? { k: EV[p.id], ...(d ? { h: d.h, id: d.id } : {}) } : null; } if (p.id === "origin" && p.result != null && s.origin) return { k: "secret" }; if (p.result != null && s.title >= 6 && w("crown")) return w("crown"); return p.id === "spouse_died" ? w("death") : null; }
  if (page === "wed") return B.spouse(s) && B.spouse(s).since === s.turn ? { k: "wed" } : null; return w("crown") || w("lord") || w("victory") || w("death");
};
/* what it's called, and one sentence. Never anything the save doesn't say */
const num = n => fmt(Math.round(n)), hm = id => (C.HOLDINGS[id] || C.PLACES[id] || {}).name || "", lady = s => s.hero.sex === "f";
const DEAD = { spouse: ["There are two chairs. You've only moved yours.", "Somebody's still set two places. Nobody says anything about it."], child: ["Nobody's touched the small things. Nobody's going to be the one.", "The house has never been this tidy."], parent: ["You keep thinking of things to ask.", "There's a coat by the door that nobody's moved."] };
B.momentText = (s, m) => {
  const w = s.cer && s.cer.seen && s.cer.seen[m.k] != null ? 1 : 0;
  if (m.k === "lord") { const g = B.seatOf(s), by = s.flags && s.flags.landWon, r = s.flags && s.flags.landRoad; return { t: `${lady(s) ? "Lady" : "Lord"} of ${hm(g).replace(/^the /, "")}`, x: by === "conquest" ? "There's nobody left to hand you the key. You pick it up." : r === "heir" ? "They call it coming home. You've never lived here." : "The key's bigger than you'd thought, and it doesn't quite turn." }; }
  if (m.k === "wed") { const p = B.spouse(s); return { t: `You and ${first(p.name)}`, x: s.title < 4 ? "Somebody's found a cloth. Somebody's found a second cup." : s.title >= 6 ? "There are a great many people. For about a minute, there are two." : p.house ? `Half the hall's yours and half's House ${C.HOUSES[p.house].name}'s, and they've all been told to mix.` : "It's a small hall, and everybody in it is pleased." }; }
  if (m.k === "crown") return { t: lady(s) ? "The Queen" : "The King", x: m.self ? "There's nobody else's hand on it. Everybody saw." : "It's cold, and it's heavier than it looks, and it doesn't fit yet." };
  if (m.k === "heir") { const L = s.dyn.lastSucc, y = B.minor && B.minor(s); return { t: `${s.hero.name}`, x: y ? "Your feet don't reach the floor." : /steps down/.test(L.lines[0]) ? `${first(L.from)} gets up, and you sit down, and neither of you knows where to look.` : L.sib ? `It was your ${L.sib}'s chair. It's still set to ${L.sib === "sister" ? "her" : "his"} height.` : "It's been worn to the shape of somebody else." }; }
  if (m.k === "death") { const p = B.famOf(s, m.f), me = B.famOf(s, s.hero.f), k = (me.m || []).some(x => x.w === m.f) ? "spouse" : (me.pa || []).includes(m.f) ? "parent" : "child"; const L = DEAD[k]; return { t: p.n, x: k === "child" && p.b != null && p.d - p.b >= 64 ? "It's meant to go the other way round." : L[(s.cer.d || []).indexOf(m.f) % L.length] || L[0], kind: k }; }
  if (m.k === "victory") { const b = s.battles.find(b => b.id === m.id) || {}, st = b.start || {}, en = b.end || {}; return { t: b.name || "The field", x: en.them != null ? en.them > 0 ? `${num(st.them)} of them stood here this morning. ${num(en.them)} got away.` : `${num(st.them)} of them stood here this morning.` : "It's yours. It's very quiet." }; }
  if (m.k === "seat") return { t: hm(m.id).replace(/^the /, "The "), x: w ? "Another gate, standing open." : "The gate's open. Nobody's been told to shut it." };
  if (m.k === "secret") return { t: "The first night", x: "One of the candles goes out, and it's easier to see." };
  if (m.k === "gloam") return { t: cap(C.DARK_NAME), x: w ? "The birds have stopped again." : "It was the birds that stopped first." };
  return { t: "Morning", x: s.dark && s.dark.fallen && s.dark.fallen.length ? "It's only snow. It's only fog. Somebody starts ringing a bell." : "A dog's barking somewhere, and nobody minds." };
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
