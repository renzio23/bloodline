/* v7.0.0: the lie of the land, for drawing only. The coast, the borders and the roads come from the game's own tables, wobble and all. What this
   file adds are the rivers the game's words and fords already speak of, and one fixed spot for every wild place.
   No rule reads it: no holding, road, border or travel time knows it's here. tests/geography.js keeps it honest. */
(function (root) {
"use strict";
const C = root.BLC || require("./content.js"), M = root.BLG = {}, PI = Math.PI;
M.W = 360; M.H = 440;
/* ================= names and lines on paper ================= name null: a detail, never a label. w: width against an ordinary river. at: where its name stands (x, y, tilt) */
M.waters = {
  rime: { name: "the Rime", at: [262, 142, -4], pts: [[322, 62], [312, 84], [306, 104], [304, 121], [290, 143], [264, 145], [240, 148], [214, 147], [198, 150], [186, 146], [178, 140]] },
  sallow: { name: "the Sallow", at: [186, 188, 74], pts: [[172, 160], [175, 176], [183, 198], [181, 214], [170, 230], [159, 247], [150, 260]] },
  crownwater: { name: "the Crownwater", at: [262, 206, -20], pts: [[279, 196], [266, 207], [248, 212], [241, 219], [227, 219], [211, 220], [197, 214], [183, 207]] },
  dusk: { name: "the Dusk", at: [114, 318, -14], pts: [[150, 260], [138, 270], [130, 284], [116, 294], [111, 309], [96, 317], [76, 316], [58, 306], [44, 300]] },
  amber: { name: "the Amber", at: [268, 332, 84], pts: [[283, 262], [276, 282], [272, 304], [262, 322], [262, 346], [277, 366], [280, 382], [270, 396], [264, 418]] },
  millstream: { name: null, w: 0.5, pts: [[95, 161], [102, 159], [109, 156], [117, 156], [127, 154], [136, 151], [143, 152]] }
};
M.kess = { name: "the Kess", at: [146, 172, 86] };   // its line is the game's own (C.RIVER)
M.lake = { name: "the Rimewater", at: [171, 140] };
M.places = {
  barrowdowns: [143, 86], kessfen: [88, 163], ravencrags: [53, 83], wolfgap: [122, 66],
  whitepines: [286, 78], frostbarrows: [240, 124], rimewater: [171, 140], rimeford: [200, 150], icesteps: [312, 62], hoarfells: [322, 100],
  amberwood: [246, 334], ochrehills: [304, 354], reedpans: [262, 402], cinderford: [272, 303], cindergorge: [290, 292], lionrocks: [184, 350],
  hagwood: [82, 288], drownedbarrows: [122, 334], blackmire: [142, 284], heronford: [78, 316], eelcauseway: [62, 304], eelstones: [106, 346],
  fangwood: [78, 34], ashreach: [150, 30], sorrowmere: [216, 34], whitespires: [288, 30]
};
M.spot = id => { const k = String(id || "").replace(/^h:/, ""), h = C.HOLDINGS[k]; return h ? [h.x, h.y] : M.places[k] || null; };
/* ================= sums ================= */
const clamp = M.clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x; M.sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = M.hash = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = M.noise = (x, y, s = 1) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; };
M.fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;
// deterministic edge jitter: both provinces sharing a border get the same wobble, the coast wobbles more, nothing moves between visits
const H32 = M.H32 = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
const PTS = M.PTS = str => str.trim().split(/\s+/).map(p => p.split(",").map(Number)), EK = M.EK = (a, b) => { const A = a.join(","), B = b.join(","); return A < B ? A + "|" + B : B + "|" + A; };
M.jitter = (a, b, amp) => {   // the same wobble whichever side draws the edge
  const sw = a.join(",") > b.join(","), p = sw ? b : a, q = sw ? a : b, len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = Math.max(1, Math.round(len / 5)), nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len, out = [];
  for (let i = 1; i < n; i++) { const t = i / n, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, d = amp * (H32(Math.round(x), Math.round(y), 1) * 0.65 + H32(Math.round(x / 4), Math.round(y / 4), 2) * 0.35) * Math.min(1, Math.sin(PI * t) * 2.2); out.push([x + nx * d, y + ny * d]); }
  return sw ? out.reverse() : out;
};
/* ================= the coast and the borders: each shape once, with its wobble, and which province any spot is in ================= */
const once = f => { let v; return () => v === undefined ? (v = f()) : v; };
M.shapes = once(() => {
  const L = []; for (const p in C.PROVINCES) for (const s of C.PROVINCES[p].pts.split("|")) L.push({ p, P: PTS(s) }); L.push({ p: "wilds", P: PTS(C.WILDS.pts) });
  const n = {}, each = (S, f) => S.P.forEach((a, i) => f(a, S.P[(i + 1) % S.P.length])); for (const S of L) each(S, (a, b) => { n[EK(a, b)] = (n[EK(a, b)] || 0) + 1; });
  for (const S of L) { S.Q = []; each(S, (a, b) => S.Q.push(a, ...M.jitter(a, b, n[EK(a, b)] > 1 ? 1.6 : 3.2))); S.d = S.Q.map((q, i) => (i ? "L" : "M") + q[0].toFixed(1) + "," + q[1].toFixed(1)).join("") + "Z"; } return L;
});
M.KEYS = ["kess", "winter", "river", "crown", "spine", "dusk", "sun", "salt", "wilds"]; const GW = 361, GH = 441;
// one row at a time: where each coast crosses it, and what lies between
let G0 = null; function* rows() { if (G0) return; const g = new Int8Array(GW * GH).fill(-1), L = M.shapes(); yield; for (let s = L.length - 1; s >= 0; s--) { const Q = L[s].Q, k = M.KEYS.indexOf(L[s].p), Y = Q.map(q => q[1]), lo = Math.max(0, Math.floor(Math.min(...Y))), hi = Math.min(GH - 1, Math.ceil(Math.max(...Y))); for (let y = lo; y <= hi; y++) { const X = []; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [a, b] = Q[i], [d, e] = Q[j]; if ((b > y) !== (e > y)) X.push((d - a) * (y - b) / (e - b) + a); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i])); x < Math.min(GW, X[i + 1]); x++) g[y * GW + x] = k; if (y % 40 === 39) yield; } } G0 = g; }
const grid = () => { if (!G0) for (const _ of rows()); return G0; };
// the same work in small parts, for the painter: nothing here should hold up a phone
M.prepare = function* () { yield* rows(); M.rivers(); yield; M.roads(); yield; };
M.at = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= GW || y >= GH ? -1 : grid()[y * GW + x]; };
M.provAt = (x, y) => { const k = M.at(x, y); return k < 0 ? null : M.KEYS[k]; };
M.holds = once(() => Object.keys(C.HOLDINGS).map(id => { const h = C.HOLDINGS[id]; return { id, name: h.name, prov: h.prov, x: h.x, y: h.y, kind: h.kind, terrain: h.terrain, walls: h.walls, seat: h.seat ? 1 : 0, src: C.HOLDING_RES[id] }; }));
/* ================= rivers ================= */
const kess = () => {   // the game's own line, a little less straight, and bent round the keeps that stand on it. Never move the keep
  const n = C.RIVER.match(/-?\d+(\.\d+)?/g).map(Number), o = []; let p = [n[0], n[1]];
  for (let i = 2; i < n.length; i += 6) { const [a, b, c, d, e, f] = n.slice(i, i + 6); for (let k = 0; k < 26; k++) { const t = k / 26, u = 1 - t; o.push([u * u * u * p[0] + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * e, u * u * u * p[1] + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * f]); } p = [e, f]; } o.push(p);
  const V = o.map((q, i) => { const w = Math.min(1, i / 8) * Math.min(1, (o.length - 1 - i) / 6); return [q[0] + (noise(i / 5, 3, 91) - 0.5) * 3.2 * w, q[1] + (noise(i / 5, 9, 92) - 0.5) * 3 * w]; });
  for (let k = 0; k < 3; k++) for (const p of V) for (const h of M.holds()) { const dx = p[0] - h.x, dy = p[1] - h.y - 1, d = Math.hypot(dx, dy); if (d < 7.6) p[0] += (dx >= 0 && h.x > 100 && Math.abs(dx) > 0.4 && d > 3.9 ? 1 : -1) * (7.6 - d) * 0.62; }
  for (let k = 0; k < 4; k++) for (let i = 1; i < V.length - 1; i++) { V[i][0] = (V[i - 1][0] + V[i][0] * 2 + V[i + 1][0]) / 4; V[i][1] = (V[i - 1][1] + V[i][1] * 2 + V[i + 1][1]) / 4; } return V;
};
const smooth = pts => { const o = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.max(4, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2)); for (let k = 0; k < n; k++) { const t = k / n, q = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([q(0), q(1)]); } } o.push(pts[pts.length - 1]); return o.map((p, i) => { const w = Math.min(1, i / 6) * Math.min(1, (o.length - 1 - i) / 6); return [p[0] + (noise(i / 5, pts[0][0], 91) - 0.5) * 2.2 * w, p[1] + (noise(i / 5, pts[0][1], 92) - 0.5) * 2 * w]; }); };
// a river never runs under a wall: where the game's own line, or one of these, comes too close to a keep, the water bends round it. The keep never moves
const round = L => { for (let k = 0; k < 3; k++) for (const h of M.holds()) { const R = h.terrain === "ford" ? (h.id === "brightwater" ? 4.4 : 0) : 7.4; if (!R || C.HOLDINGS[h.id].cut) continue; let n = 0, m = 1e9; L.forEach((p, i) => { const d = Math.hypot(p[0] - h.x, p[1] - h.y - 1); if (d < m) { m = d; n = i; } }); if (m >= R) continue;
  const a = L[Math.max(0, n - 2)], b = L[Math.min(L.length - 1, n + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let x = -(b[1] - a[1]) / l, y = (b[0] - a[0]) / l; if (x * (L[n][0] - h.x) + y * (L[n][1] - h.y - 1) < 0) { x = -x; y = -y; } const [ox, oy] = L[n], g = R - m + 0.3; for (const p of L) { const q = g * Math.exp(-((Math.hypot(p[0] - ox, p[1] - oy) / 13) ** 2)); p[0] += x * q; p[1] += y * q; } } return L; };
M.rivers = once(() => [Object.assign(round(kess()), { k: "kess", name: M.kess.name })].concat(Object.keys(M.waters).map(k => Object.assign(round(smooth(M.waters[k].pts)), { k, w: M.waters[k].w, name: M.waters[k].name }))));
const near = (L, x, y) => { let m = 1e9; for (const V of L) for (const p of V.P || V) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
M.dRiver = (x, y) => near(M.rivers(), x, y); M.dRoad = (x, y) => near(M.roads(), x, y); M.dHold = (x, y) => { let m = 1e9; for (const h of M.holds()) m = Math.min(m, Math.hypot(h.x - x, (h.y - y) * 1.15)); return m; };
// where a ford's road goes through the water: the nearest bend of a river, and which way across is
M.fordAt = h => { let b = null, m = 12; for (const V of M.rivers()) for (let i = 2; i < V.length - 2; i++) { const p = V[i], d = Math.hypot(p[0] - h.x, (p[1] - h.y - 3.4) * 1.1); if (d < m) { m = d; const q = V[i + 1], o = V[i - 1], l = Math.hypot(q[0] - o[0], q[1] - o[1]); b = { rv: V, i, x: p[0], y: p[1], nx: -(q[1] - o[1]) / l, ny: (q[0] - o[0]) / l }; } } return b; };
/* ================= roads: the same rule the map has always used, each mainland keep to its two nearest ================= */
M.roads = once(() => { const main = M.holds().filter(o => o.prov !== "salt"), seen = {}, out = []; for (const o of main) for (const { q } of main.filter(q => q !== o).map(q => ({ q, d: Math.hypot(q.x - o.x, q.y - o.y) })).filter(z => z.d < 58).sort((a, b) => a.d - b.d).slice(0, 2)) { const k = [o.id, q.id].sort().join("|"); if (seen[k]) continue; seen[k] = 1; const mx = (o.x + q.x) / 2 + H32(o.x, q.y, 7) * 5, my = (o.y + q.y) / 2 + H32(q.x, o.y, 8) * 5, P = []; for (let i = 0; i <= 18; i++) { const t = i / 18, u = 1 - t, w = Math.sin(t * PI); P.push([u * u * o.x + 2 * u * t * mx + t * t * q.x + (noise(o.x + t * 6, o.y, 5) - 0.5) * 2.4 * w, u * u * o.y + 2 * u * t * my + t * t * q.y + (noise(o.y + t * 6, o.x, 6) - 0.5) * 2.4 * w]); } out.push({ P, a: o.id, b: q.id }); } return out; });
if (typeof module !== "undefined" && module.exports) module.exports = M;
})(typeof window !== "undefined" ? window : globalThis);
