/* v7.0.0: the brushes. Everything the game paints is flat paint: a shape, a dry ragged edge, streaks of the brush, a dark line, paper grain.
   No models and no worked-out light: every highlight and shadow is a shape somebody decided on.
   A painter asks for marks (T.tone, T.ink ...) and nothing is drawn yet: the marks go on a list, and painter.js puts them on the canvas a few
   at a time, so the phone never waits for a picture. Each mark carries its own seed, worked out from the picture's, so the same facts always
   give the same picture, however it was cut up. Never Math.random here, never the game's dice.
   A painter that has a lot to work out can be a generator (function*) and yield between parts: that's cut up too. */
(function (G) {
"use strict";
const K = {}, BLP = G.BLP = G.BLP || {}; BLP.K = K;

/* ================= numbers and colours ================= */
K.rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
K.hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], mixed = {};
K.mix = (a, b, t) => { t = Math.round(t * 20) / 20; const k = a + b + t; if (mixed[k]) return mixed[k]; const A = rgb(a), B = rgb(b); return mixed[k] = "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// living colour turned to ink: six values of brown-black on old paper, nothing else. For the dead, and for the Chronicle
K.inkMap = (paper = "#d9c6a0", ink = "#241a1e") => { const seen = {}; return c => { if (seen[c]) return seen[c]; if (c[0] !== "#") return c; const a = rgb(c), l = (a[0] * 0.35 + a[1] * 0.5 + a[2] * 0.15) / 255, q = Math.min(1, Math.round(Math.pow(l, 0.72) * 1.25 * 6) / 6); return seen[c] = K.mix(ink, paper, q); }; };

/* ================= shapes ================= */
// a smooth curve through points. A third value of 1 on a point makes a sharp corner
K.cr = (P, closed = true, n = 10) => {
  const out = [], m = P.length, at = i => closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const p1 = at(i), p2 = at(i + 1), p0 = p1[2] ? p1 : at(i - 1), p3 = p2[2] ? p2 : at(i + 2);
    for (let k = 0; k < n; k++) { const t = k / n, a = t * t, b = a * t; out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * a + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * b))); }
  }
  if (!closed) out.push(P[m - 1].slice(0, 2));
  return out;
};
K.mir = (P, ox = 0) => P.concat(P.slice().reverse().filter(p => Math.abs(p[0] - ox) > 0.01).map(p => [2 * ox - p[0], p[1], p[2]]));   // the other half of a shape drawn once
K.path = P => { if (typeof Path2D !== "undefined" && P instanceof Path2D) return P; const p = new Path2D(); P.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };

/* ================= the marks themselves: (canvas, dice of their own, quality, what was asked) ================= */
const MARK = {
  fill(x, r, q, P, col) { x.fillStyle = col; x.fill(K.path(P)); },
  // flat paint whose edge breaks up along the brush
  tone(x, r, q, P, col, { dir = Math.PI / 2, len = 22, w = 2.4, d = 5, j = 0.12, a = 1 }) {
    const rr = (a, b) => a + (b - a) * r(), step = d / q; x.globalAlpha = a; x.fillStyle = col; x.fill(K.path(P)); x.strokeStyle = col; x.lineCap = "round";
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      for (let k = rr(0, step); k < L; k += step * rr(0.5, 1.5)) { const t = k / L, cx = A[0] + (B[0] - A[0]) * t, cy = A[1] + (B[1] - A[1]) * t, g = dir + rr(-j, j), l = (len * r() * r() + 2) * 0.6, c = Math.cos(g) * l, s = Math.sin(g) * l; x.lineWidth = w * rr(0.4, 1.1); x.beginPath(); x.moveTo(cx - c, cy - s); x.lineTo(cx + c, cy + s); x.stroke(); } }
    x.globalAlpha = 1;
  },
  // the mark of the bristles across an area (inside a within). from, to: a long one is cut into parts
  streak(x, r, q, b, cols, { dir = Math.PI / 2, len = 60, w = 1.6, a = 0.22, j = 0.08, bend = 0 }, count) {
    const rr = (a, b) => a + (b - a) * r(); x.lineCap = "round";
    for (let i = 0; i < count; i++) { const cx = rr(b[0], b[2]), cy = rr(b[1], b[3]), g = dir + rr(-j, j), l = len * rr(0.3, 1), c = Math.cos(g), s = Math.sin(g); x.strokeStyle = cols[(r() * cols.length) | 0]; x.globalAlpha = Math.min(1, a * rr(0.4, 1.2)); x.lineWidth = w * rr(0.4, 1.5); x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + c * l * 0.5 - s * bend, cy + s * l * 0.5 + c * bend, cx + c * l, cy + s * l); x.stroke(); }
    x.globalAlpha = 1;
  },
  // a tapered stroke of ink or paint
  ink(x, r, q, P, w, col, { a0 = 0.15, a1 = 0.1, jit = 0.12, al = 1 }) {
    const n = P.length, L = [], R = []; if (n < 2) return;
    for (let i = 0; i < n; i++) { const p = P[Math.max(0, i - 1)], p2 = P[Math.min(n - 1, i + 1)], dx = p2[0] - p[0], dy = p2[1] - p[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1), k = w / 2 * (Math.min(1, a0 + t / 0.25) * Math.min(1, a1 + (1 - t) / 0.35)) * (1 - jit + 2 * jit * r()); L.push([P[i][0] - dy / l * k, P[i][1] + dx / l * k]); R.push([P[i][0] + dy / l * k, P[i][1] - dx / l * k]); }
    x.globalAlpha = al; x.fillStyle = col; x.fill(K.path(L.concat(R.reverse()))); x.globalAlpha = 1;
  },
  // light or shade falling across what's already painted: made apart, so its ragged edge isn't laid on twice
  over(x, r, q, P, col, al, mode) {
    const m = x.getTransform(), k = 0.5, o = document.createElement("canvas"); o.width = Math.ceil(x.canvas.width * k); o.height = Math.ceil(x.canvas.height * k); const y = o.getContext("2d"); y.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k); MARK.tone(y, r, q, P, col, { dir: 0.9, len: 90, w: 5, d: 3.2 });
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = mode; x.globalAlpha = al; x.drawImage(o, 0, 0, x.canvas.width, x.canvas.height); x.restore(); o.width = o.height = 0;
  },
  // a contour that is heavy on the shadow side and nearly gone on the lit side
  edge(x, r, q, P, w, col, { sh = [0.6, 0.8], min = 0.18 }) {
    const n = P.length; let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const s = area > 0 ? 1 : -1, wd = P.map((p, i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l * s, ny = -dx / l * s; return [nx, ny, w * (min + (1 - min) * Math.max(0, nx * sh[0] + ny * sh[1])) * (0.8 + 0.4 * r())]; });
    x.fillStyle = col; x.beginPath();
    for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = P[i], b = P[k], u = wd[i], v = wd[k]; x.moveTo(a[0] + u[0] * u[2] * 0.6, a[1] + u[1] * u[2] * 0.6); x.lineTo(b[0] + v[0] * v[2] * 0.6, b[1] + v[1] * v[2] * 0.6); x.lineTo(b[0] - v[0] * v[2] * 0.5, b[1] - v[1] * v[2] * 0.5); x.lineTo(a[0] - u[0] * u[2] * 0.5, a[1] - u[1] * u[2] * 0.5); x.closePath(); }
    x.fill("nonzero");
  }
};

/* ================= the list. T is what a painter holds; T.x stands in for a canvas context, and writes everything down ================= */
let spare; const spareCtx = () => spare || (spare = document.createElement("canvas").getContext("2d"));
const CALLS = ["beginPath", "closePath", "moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "arc", "ellipse", "rect", "stroke", "fillRect", "clearRect", "strokeRect", "drawImage"], SETS = ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "globalAlpha", "globalCompositeOperation", "imageSmoothingQuality", "imageSmoothingEnabled", "filter"];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function recorder(L, W, H) {
  const x = { canvas: { width: W, height: H } }, st = []; let m = [1, 0, 0, 1, 0, 0]; const val = {};
  for (const k of CALLS) x[k] = (...a) => { L.push(c => c[k](...a)); };
  for (const k of SETS) Object.defineProperty(x, k, { get: () => val[k] == null ? (k === "globalAlpha" ? 1 : "") : val[k], set: v => { val[k] = v; L.push(c => { c[k] = v; }); } });
  x.save = () => { st.push([m, { ...val }]); L.push(c => c.save()); }; x.restore = () => { const t = st.pop(); if (t) { m = t[0]; for (const k of SETS) val[k] = t[1][k]; } L.push(c => c.restore()); };
  x.translate = (a, b) => { m = mul(m, [1, 0, 0, 1, a, b]); L.push(c => c.translate(a, b)); }; x.scale = (a, b) => { m = mul(m, [a, 0, 0, b, 0, 0]); L.push(c => c.scale(a, b)); };
  x.rotate = a => { m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); L.push(c => c.rotate(a)); }; x.transform = (...a) => { m = mul(m, a); L.push(c => c.transform(...a)); };
  x.setTransform = (...a) => { m = a.length === 1 ? [a[0].a, a[0].b, a[0].c, a[0].d, a[0].e, a[0].f] : a; const n = m; L.push(c => c.setTransform(...n)); }; x.getTransform = () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] });
  x.fill = (P, rule) => { if (P == null || typeof P === "string") L.push(c => c.fill(P || "nonzero")); else L.push(c => c.fill(K.path(P), rule || "nonzero")); };
  x.clip = (P, rule) => { if (P == null || typeof P === "string") L.push(c => c.clip(P || "nonzero")); else L.push(c => c.clip(K.path(P), rule || "nonzero")); };
  x.createLinearGradient = (...a) => spareCtx().createLinearGradient(...a); x.createRadialGradient = (...a) => spareCtx().createRadialGradient(...a); x.createPattern = (...a) => spareCtx().createPattern(...a);
  return x;
}
K.open = (seed, W, H, q = 1) => {
  const L = []; let body = K.rng(seed), n = 0; const r = () => body(), T = { L, r, q, W, H, map: null, keep: 0, x: null, get n() { return n; } };
  T.x = recorder(L, W, H); T.rr = (a, b) => a + (b - a) * r(); T.seed = s => { body = K.rng(s); seed = s; n = 0; };
  const C = T.C = c => T.map && !T.keep ? T.map(c) : c, mark = (k, ...a) => { const s = (Math.imul(seed ^ 0x5bd1e995, 0x9E3779B1) + Math.imul(++n, 0x85EBCA6B)) >>> 0; L.push(c => MARK[k](c, K.rng(s), q, ...a)); };
  T.fill = (P, col) => mark("fill", P, C(col));
  T.tone = (P, col, o = {}) => mark("tone", P, C(col), o);
  T.streak = (b, cols, o = {}) => { const all = cols.map(C); let left = Math.round((o.n || 200) * q); while (left > 0) { mark("streak", b, all, o, Math.min(left, 120)); left -= 120; } };
  T.ink = (P, w, col, o = {}) => mark("ink", P, w, C(col), o);
  T.curve = (P, w, col, o) => T.ink(K.cr(P, false, 8), w, col, o);
  T.edge = (P, w, col, o = {}) => mark("edge", P, w, C(col), o);
  T.over = (P, col, a, mode) => { mark("over", P, C(col), a, mode); if (P.length < 9) { const X = P.map(p => p[0]), Y = P.map(p => p[1]); if ((Math.max(...X) - Math.min(...X)) * (Math.max(...Y) - Math.min(...Y)) > 2e5) L[L.length - 1].big = 1; } };   // a wash over the whole picture is the slowest thing there is: it starts a step of its own (below)
  T.within = (P, f, rule) => { T.x.save(); T.x.clip(P, rule || "nonzero"); f(); T.x.restore(); };
  T.at = (tx, ty, rot, s, f) => { T.x.save(); T.x.translate(tx, ty); T.x.rotate(rot); T.x.scale(s, s); f(); T.x.restore(); };
  T.do = f => L.push(f);   // anything else, straight on the canvas when its turn comes
  // many small strokes at once, a whole field of them: [x, y, x, y, x, y, width, colour], from one end through the middle to the other. No dice of their own
  T.dabs = D => { const D2 = T.map ? D.map(d => [...d.slice(0, 7), C(d[7])]) : D; for (let i = 0; i < D2.length; i += 48) { const P = D2.slice(i, i + 48); L.push(c => { for (const [a, b, m, n, e, f, w, col] of P) { const dx = e - a, dy = f - b, l = Math.hypot(dx, dy) || 1, u = -dy / l * w / 2, v = dx / l * w / 2; c.fillStyle = col; c.beginPath(); c.moveTo(a - u * 0.5, b - v * 0.5); c.lineTo(m - u, n - v); c.lineTo(e - u * 0.42, f - v * 0.42); c.lineTo(e + u * 0.42, f + v * 0.42); c.lineTo(m + u, n + v); c.lineTo(a + u * 0.5, b + v * 0.5); c.fill(); } }); } };
  T.grain = (a = 0.5) => L.push(c => K.grain(c, W, H, a));
  return T;
};

/* ================= paper ================= */
let tile;
K.grain = (x, W, H, a = 0.5) => {
  if (!tile) { tile = document.createElement("canvas"); tile.width = tile.height = 192; const t = tile.getContext("2d"), d = t.createImageData(192, 192), r = K.rng(77), row = Array.from({ length: 192 }, r), col = Array.from({ length: 192 }, r);
    for (let j = 0; j < 192; j++) for (let i = 0; i < 192; i++) { const v = 128 + ((r() - 0.5) * 84 + (row[j] - 0.5) * 11 + (col[i] - 0.5) * 11), k = (j * 192 + i) * 4; d.data[k] = v + 3; d.data[k + 1] = v; d.data[k + 2] = v - 4; d.data[k + 3] = 255; } t.putImageData(d, 0, 0); }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "soft-light"; x.globalAlpha = a; x.fillStyle = x.createPattern(tile, "repeat"); x.fillRect(0, 0, W, H); x.restore();
};

/* ================= work: a picture, cut into steps. step(until) paints till the clock says stop, and says if there's more ================= */
K.work = (ctx, draw, facts, W, H, o = {}) => {
  const T = K.open(o.seed == null ? 11 : o.seed, W, H, o.q || 1), L = T.L; let i = 0, since = 0, gen = null, begun = 0, done = 0; const now = () => performance.now();
  return { T, get done() { return !!done; }, marks: () => T.n,
    step(until) { let k = 0; do { if (i < L.length) { if (L[i].big && k > 6 && until < Infinity) break; k++; L[i++](ctx); if (o.flush && !(++since % o.flush)) ctx.getImageData(0, 0, 1, 1); if (i > 4000) { L.splice(0, i); i = 0; } continue; } L.length = 0; i = 0;
      if (!begun) { begun = 1; const g = draw(T, facts, W, H, o); gen = g && typeof g.next === "function" ? g : null; if (!gen && !L.length) done = 1; } else if (gen) { if (gen.next().done) gen = null; } else done = 1;
    } while (!done && now() < until); if (o.flush) ctx.getImageData(0, 0, 1, 1); return !done; } };   // flush: a browser may save marks up and paint them all at once, later, in one long wait. Reading a point makes it paint them now
};
K.all = (ctx, draw, facts, W, H, o) => { const w = K.work(ctx, draw, facts, W, H, o); while (w.step(Infinity)); return w; };   // at one go: small icons, and tests
if (typeof module !== "undefined" && module.exports) module.exports = BLP;
})(typeof window !== "undefined" ? window : globalThis);
