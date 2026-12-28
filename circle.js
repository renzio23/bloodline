/* v8.2.0 (Renzio's plan, part A3): the ones you keep close. Up to five of your dead who have names. They're the ones who speak first, ask for things, fall out
   with each other, and turn up at home. Change them whenever you like; it costs nothing, and nobody minds. The First is always about, and doesn't take a place.
   Everybody else is still there, still talks, and still does what you ask. They come up now and then.
   And raising somebody with a name shows you who they were, there and then: the Book of the Dead's page, on the night it's written.
   s.hollow.near = { L: [their keys in the Book], set: 1 once you've chosen for yourself }. (hearth.js has a B.circle of its own: the living you'd miss.) */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, cap } = X; B.NEAR = 5;
const hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, others = s => B.deadTalk(s).filter(u => !u.first);
const deeds = (s, k) => { const p = (s.hollow.dbook && s.hollow.dbook.pages || []).find(p => p.k === k && !p.end); return p ? p.deeds.length : 0; };
// nobody chosen yet: whoever's done most beside you
const guess = s => others(s).map((u, i) => [u, deeds(s, u.k), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, B.NEAR).map(x => x[0].k);
B.near = s => { if (!s.origin || !s.hollow) return []; const n = s.hollow.near, L = others(s), K = n && n.L || guess(s); return K.map(k => L.find(u => u.k === k)).filter(Boolean).slice(0, B.NEAR); };
B.isNear = (s, k) => B.near(s).some(u => u.k === k);
B.farDead = s => { const K = new Set(B.near(s).map(u => u.k)); return others(s).filter(u => !K.has(u.k)); };
B.setNear = function (s, k, on) {
  const L = B.near(s).map(u => u.k), u = others(s).find(u => u.k === k); if (!u) return "They aren't here."; const n = B.deadFirst(u);
  if (on) { if (L.includes(k)) return ""; if (L.length >= B.NEAR) return `The Order is five. Let one of them go back down first.`; L.push(k); } else if (!L.includes(k)) return ""; else L.splice(L.indexOf(k), 1);
  s.hollow.near = { L, set: 1 }; return on ? `${cap(n)} moves up nearer the fire, with the Order. It isn't for the heat.` : `${cap(n)} goes and stands with the others. ${cap(n)}'s still yours. ${B.deadSex(u) === "f" ? "She" : "He"}'ll come if you call.`;
};
// left to itself, it settles once, fills up as people with names arrive, and forgets whoever's gone
function settle(s) { const h = s.hollow; if (!s.origin || !h) return; const L = others(s); if (!h.near) { if (L.length) h.near = { L: guess(s) }; return; } h.near.L = h.near.L.filter(k => L.some(u => u.k === k)); if (!h.near.set) for (const u of L.slice().reverse()) { if (h.near.L.length >= B.NEAR) break; if (!h.near.L.includes(u.k)) h.near.L.push(u.k); } }
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs ? _rs.apply(this, arguments) : undefined; settle(s); return r; };

/* ================= who they were, on the night ================= */
const seen = s => { const b = s.hollow && s.hollow.dbook; return b && b.init ? new Set(b.pages.map(p => p.name)) : null; };
const _ac = B.ariseCheck; if (_ac) B.ariseCheck = function (s) {
  const K = s && s.origin && s.hollow && !s.dead ? seen(s) : null, r = _ac.apply(this, arguments); if (!s || s.dead || !s.origin || !s.hollow || !B.dbSync) return r; if (!K) { B.dbSync(s); return r; }
  const fresh = B.dbUniques(s).filter(u => u.kind !== "the First" && u.kind !== "bone giant" && !K.has(u.name)); if (!fresh.length) return r; B.dbSync(s); const Q = s.arise = s.arise || [];
  // the old card said only that somebody rose. This one says who
  for (let i = Q.length - 1; i >= 0; i--) if (Q[i].at === s.turn && (Q[i].kind === "dk" || Q[i].kind === "beast" && (Q[i].names || []).every(n => fresh.some(u => u.name === cap(n) || u.name === n)))) Q.splice(i, 1);
  const str = B.strength ? B.strength(s) : 0, top = fresh.slice(0, 2); for (const u of top) { const L = B.dbLife(s, u); Q.push({ kind: "who", k: u.k, title: "Arise", name: u.name, what: u.kind, line: L.life, temper: L.temper, at: s.turn, str0: str, str }); }
  if (fresh.length > 2) Q[Q.length - 1].more = fresh.slice(2).map(u => u.name); return r;
};

/* ================= the others, now and then ================= */
// one of the ones you don't keep close, different each season; for the Hollow's page
B.farOne = s => { const L = B.farDead(s); return L.length ? L[hash("far" + s.turn) % L.length] : null; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
