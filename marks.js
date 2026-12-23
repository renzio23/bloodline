/* v7.0.0: what happened where. A great battle, a keep the Gloam took, a place burned and built again: each leaves its mark on the map, for
   good, or until forty more important things have happened. Written down from what the save already records (the battles, the fallen, the
   burned fields), never from chance, never invented for an old save. One small list, s.marks:
   { k: "battle", at, n (season), d (its date), id, t (its name), r (won|lost), us, them, eu, et (standing at the end), fell: [names] }
   { k: "fell", at, n, d, up, ud (when it was taken back) }   { k: "burned", at, n, d, up, ud (when it was whole again) } */
(function (G) {
"use strict";
const B = G.BL || (typeof require !== "undefined" ? require("./engine.js") : null), C = G.BLC || B._.C, MOST = 40, GREAT = 1200, LEAST = 300, HERE = 3;
const place = at => { const k = String(at || "").replace(/^h:/, ""); return C.HOLDINGS[k] || C.PLACES[k] ? k : null; }, name = k => (C.HOLDINGS[k] || C.PLACES[k] || {}).name || k, num = n => Math.round(n).toLocaleString("en-US");
B.markPlace = place;
// what it weighs: the size of a battle, the seat of a province. A hundred seasons make anything a little lighter
const open = m => m.k !== "battle" && m.up == null;   // still fallen, still burnt: that comes before any battle
const weigh = (s, m) => (open(m) ? 7 : m.k === "battle" ? 2 + Math.log2(Math.max(0.5, 2 * Math.min(m.us, m.them) / GREAT)) + (m.fell ? 1 : 0) : m.k === "fell" ? 5 : m.up != null ? 4 : 3) + (C.HOLDINGS[m.at] && C.HOLDINGS[m.at].seat ? 1 : 0) + (m.at === "kingsreach" ? 1 : 0) + (m.mon ? 4 + m.mon.z * 2 : 0) - (s.turn - m.n) * 0.01;
B.markWeight = weigh;
// the named dead of one battle, as the chronicle has them
const names = (s, n, at) => { const nm = name(at).replace(/^the /, ""), L = []; for (const e of s.chronicle || []) { if (!e || e.n !== n || typeof e.t !== "string" || !e.t.includes(nm)) continue; const m = /^(?:Captain )?(.+?)(?: of [^,]+?)? fell (?:at|during|in|before) /.exec(e.t); if (m && !L.includes(m[1])) L.push(m[1]); } return L.slice(0, 3); };
B.markSync = s => {
  if (!s || !s.realm && !s.battles) return; const M = s.marks || [], n0 = M.length; let ch = 0; const add = m => { M.push(m); ch = 1; };
  for (const b of s.battles || []) { const at = place(b.place), st = b.start || {}, tot = (st.you || 0) + (st.them || 0); if (!at || tot < GREAT || Math.min(st.you || 0, st.them || 0) < LEAST || !/^(won|lost)$/.test(b.result) || s.markd && s.markd >= ord(b.id) || M.some(m => m.id === b.id)) continue; const n = +String(b.id).slice(1).split("-")[0], f = names(s, n, at); add({ k: "battle", at, n, d: b.date, id: b.id, t: b.name, r: b.result, us: st.you || 0, them: st.them || 0, ...(b.end ? { eu: b.end.you, et: b.end.them } : {}), ...(f.length ? { fell: f } : {}) }); }
  const last = (s.battles || [])[(s.battles || []).length - 1]; if (last) s.markd = Math.max(s.markd || 0, ord(last.id));   // the newest battle looked at: one that was let go doesn't come back
  if (s.realm) for (const id in s.realm.hold) {
    const r = s.realm.hold[id], f = !!(B.isFallen && B.isFallen(s, id)), now = k => M.find(m => m.k === k && m.at === id && m.up == null), F = now("fell"), Q = now("burned");
    if (f && !F) add({ k: "fell", at: id, n: s.turn, d: B.date(s) }); if (!f && F) { F.up = s.turn; F.ud = B.date(s); }
    if (!f && !Q && !F && (r.scar || 0) >= 0.4) add({ k: "burned", at: id, n: s.turn, d: B.date(s) }); if (Q && (r.scar || 0) < 0.08) { Q.up = s.turn; Q.ud = B.date(s); }
  }
  if (!ch) return; for (const at of new Set(M.map(m => m.at))) { const L = M.filter(m => m.at === at).sort((a, b) => weigh(s, b) - weigh(s, a)); for (const m of L.slice(HERE)) if (!open(m)) M.splice(M.indexOf(m), 1); }   // three at one place
  if (M.length > MOST) { const L = M.slice().sort((a, b) => weigh(s, b) - weigh(s, a) || b.n - a.n).slice(0, MOST); for (let i = M.length - 1; i >= 0; i--) if (!L.includes(M[i])) M.splice(i, 1); }
  if (M.length) s.marks = M;
};
const ord = id => { const [a, b] = String(id || "").slice(1).split("-").map(Number); return (a || 0) * 100 + (b || 0); };
// what the place says: a title, when, and the few lines there are
B.markText = (s, m) => {
  const P = name(m.at), cap = P[0].toUpperCase() + P.slice(1);
  if (m.k === "fell") return { t: `${cap} fell to the Gloam`, d: m.d, L: [m.up != null ? `Taken back in ${m.ud[0].toLowerCase() + m.ud.slice(1)}.` : "The dead still hold it."] };
  if (m.k === "burned") return { t: `${cap} burned`, d: m.d, L: [m.up != null ? `Built up again by ${m.ud[0].toLowerCase() + m.ud.slice(1)}.` : "The fields haven't come back yet."] };
  const kept = (s.battles || []).some(b => b.id === m.id); return { t: m.t, d: m.d, r: m.r, kept: kept ? m.id : null, L: [`${num(m.us)} of yours against ${num(m.them)}.${m.eu == null ? "" : `${m.et > m.them ? " The fallen got up again on their side." : ""} At the end ${num(m.eu)} of yours were standing, and ${num(m.et)} of theirs.`}`].concat(m.mon ? [`${C.LASTING.field[m.mon.z - 1].x}, set up by ${m.mon.w} in ${m.mon.d[0].toLowerCase() + m.mon.d.slice(1)}.`] : []).concat(m.fell ? [`${m.fell.join(", ").replace(/, ([^,]+)$/, " and $1")} fell here.`] : []) };
};
B.marksAt = (s, at) => (s.marks || []).filter(m => m.at === place(at)).sort((a, b) => b.n - a.n);
// the ones worth showing first, one to a place
B.marksTop = (s, n) => { const seen = {}, L = []; for (const m of (s.marks || []).slice().sort((a, b) => weigh(s, b) - weigh(s, a))) if (!seen[m.at]) { seen[m.at] = 1; L.push(m); } return L.slice(0, n || MOST); };
const safe = s => { try { B.markSync(s); } catch (e) { if (typeof console !== "undefined") console.error("Marks:", e); } };
const _mg = B.migrate; B.migrate = function (s) { const r = _mg ? _mg.apply(this, arguments) : undefined; safe(s); return r; };
const _et = B.endTurn; B.endTurn = function (s) { safe(s); const r = _et.apply(this, arguments); safe(s); return r; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
