/* v7.7.0: the war table. A battle's ground from straight above, painted once, and the pieces that lie on it (table.js says where they are).
   The ground is a height at every point, lit from the upper left, so a cliff throws a shadow and a dry bed shows. Then paint is laid over it in short
   strokes that follow the slope. Quiet on purpose: the pieces are what you're meant to see. Nothing here reads the save.
     T.ground({ t, p, se, at, id, dark }, W, H, r)   → a canvas, W by H in table points, r pixels to a point
     T.set(cols, w, r)                               → every piece this battle needs, painted once
   A table point is one pixel on a phone 390 wide. T.x, T.y turn the script's ground (film.js: u across, v away from you) into them. */
(function (G) {
"use strict";
const M = G.BLG, { mix } = G.BLP.K, { hash, noise, fbm, sm, clamp } = M, R = G.BLR, T = G.BLT = {}, PI = Math.PI;
const W = T.W = 390, H = T.H = 316, KX = T.KX = 146, KY = T.KY = KX * 1.55;
T.x = u => W / 2 + u * KX; T.y = v => H - 16 - v * KY; T.u = x => (x - W / 2) / KX; T.v = y => (H - 16 - y) / KY;
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const lerp = (a, b, t) => a + (b - a) * t;
/* ================= the ground ================= */
// five shades of the country's earth, dark to light, a little greyed so that no piece is lost on it
const EARTH = { sun: ["#4a3226", "#6d4d37", "#8e6c4a", "#a98659", "#c6a878"], spine: ["#3c3a3e", "#55514f", "#736d66", "#918a7e", "#b5ad9e"] };
const ROCK = { sun: ["#2c1a19", "#562c24", "#7d4231", "#a05a3c", "#c98a5e"], spine: ["#24242a", "#403e43", "#5e5a5b", "#807a76", "#aaa399"] };
const LIE = {
  /* a gorge: a floor men can stand on (R.floor, the same numbers the script keeps them inside), and walls that go up from it in broken steps */
  pass: S => { const e = (y, k) => { const v = T.v(y), f = R.floor("pass", v); return T.x(f[k > 0 ? 1 : 0]) + k * 7 + k * 9 * (fbm(y / 34, k * 3 + 5, 61) - 0.42) + k * 3.5 * (noise(y / 7, k * 7, 62) - 0.5); };
    const L = [], Q = []; for (let y = -4; y <= H + 4; y += 1) { L.push(e(y, -1)); Q.push(e(y, 1)); }
    return { h: (x, y) => { const j = clamp(Math.round(y) + 4, 0, L.length - 1), a = L[j] - x, b = x - Q[j], d = Math.max(a, b) + 9 * (fbm((x * 0.8 + y * 0.6) / 16, (y * 0.8 - x * 0.6) / 16, 63) - 0.5); let z = 2.2 * fbm(x / 46, y / 46, 64) + 0.5 * noise(x / 5, y / 5, 65);
        if (d > 0) { const s = Math.max(0, d < 16 ? d / 22 : (d + 34 * sm(16, 40, d) * (fbm(x / 34, y / 34, 80) - 0.5)) / 22), n = Math.floor(s), f = s - n; const a1 = x * 0.83 + y * 0.56, b1 = y * 0.83 - x * 0.56; z += (n ? 11 + 5 * (n - 1 + sm(0, 0.8, f)) : 11 * sm(0.05, 0.6, f)) + 7 * fbm(a1 / 24, b1 / 24, 66) * Math.min(1, d / 10) + 2.5 * noise(a1 / 6, b1 / 9, 67) * Math.min(1, d / 6); }
        else z += 5 * sm(-20, 0, d) * (0.5 + noise(x / 13, y / 13, 68)) - 0.12 * Math.min(0, d + 40) * 0; const bed = Math.abs(x - bedAt(y)); z -= 2.4 * (1 - sm(4, 11, bed + 3 * noise(x / 8, y / 8, 69))); return z; },
      rock: (x, y) => { const j = clamp(Math.round(y) + 4, 0, L.length - 1); return Math.max(L[j] - x, x - Q[j]); } }; }
};
const bedAt = T.bed = y => T.x(-0.3 + 0.13 * Math.sin(y / 47 + 0.8) + 0.05 * Math.sin(y / 19)), roadAt = T.road = y => T.x(0.12 + 0.1 * Math.sin(y / 62 + 2.1) + 0.03 * Math.sin(y / 21));
T.ground = (g, r) => {
  const S = { ...g, p: EARTH[g.p] ? g.p : "sun" }, lie = (LIE[g.t] || LIE.pass)(S), q = Math.min(1.5, r), w = Math.round(W * q), h = Math.round(H * q), Z = new Float32Array((w + 2) * (h + 2)), c = canvas(w, h), x = c.getContext("2d"), I = x.createImageData(w, h), D = I.data, st = w + 2;
  for (let j = 0; j < h + 2; j++) for (let i = 0; i < w + 2; i++) Z[j * st + i] = lie.h((i - 1) / q, (j - 1) / q);
  const E = EARTH[S.p].map(rgb), K = ROCK[S.p].map(rgb), ramp = (P, t, o) => { t = clamp(t) * 3.999; const n = Math.floor(t), f = t - n; for (let k = 0; k < 3; k++) o[k] = lerp(P[n][k], P[n + 1][k], f); }, o = [0, 0, 0], o2 = [0, 0, 0], cx = w / 2, cy = h * 0.52;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = (j + 1) * st + i + 1, X = i / q, Y = j / q, zx = (Z[p + 1] - Z[p - 1]) * q / 2, zy = (Z[p + st] - Z[p - st]) * q / 2, n = 1 / Math.sqrt(1 + zx * zx * 0.5 + zy * zy * 0.5), lit = (0.62 - (-zx * 0.62 - zy * 0.5) * -0.42) * n;
    // shade: how far the light has to climb to get here from the upper left
    let sh = 0; for (let k = 1; k < 9; k++) { const s = k * 3.2 * q, a = Math.round(i + 1 - s * 0.78), b = Math.round(j + 1 - s * 0.62); if (a < 0 || b < 0) break; const e = Z[b * st + a] - Z[p] - s / q * 0.9; if (e > sh) sh = e; } sh = Math.min(1, sh / 9);
    // short strokes of the brush, lying across the slope
    const ru = 0.5 + 0.5 * Math.sin(1), br = noise(X / 7 + Y / 21, Y / 3.2 - X / 30, 71) * 0.5 + noise(X / 2.6 + Y / 9, Y / 1.7, 72) * 0.5 - 0.5, d = lie.rock ? lie.rock(X, Y) + 3 * (noise(X / 6, Y / 6, 73) - 0.5) : -9, m = sm(-1.5, 2.5, d);
    const f = fbm(X / 60, Y / 60, 74); ramp(E, 0.46 + (lit - 0.62) * 0.9 + br * 0.13 + (f - 0.5) * 0.34, o); if (m > 0) { ramp(K, 0.4 + (lit - 0.62) * 0.75 + br * 0.22 + (fbm(X / 12, Y / 26, 75) - 0.5) * 0.4 + 0.004 * Math.min(40, d), o2); for (let k = 0; k < 3; k++) o[k] = lerp(o[k], o2[k], m); }
    // cinders: black sand, blown into the hollows
    const ash = sm(0.56, 0.74, fbm(X / 38 + 9, Y / 30, 76)) * 0.34 * (1 - m) + 0.4 * (1 - sm(2, 9, Math.abs(X - bedAt(Y)) + 5 * noise(X / 6, Y / 6, 77))) * (1 - m); for (let k = 0; k < 3; k++) o[k] = lerp(o[k], [62, 52, 50][k], ash);
    const rd = Math.abs(X - roadAt(Y)) + 2.4 * (noise(X / 5, Y / 5, 78) - 0.5), way = (1 - sm(2.6, 5, rd)) * (1 - m); if (way > 0) for (let k = 0; k < 3; k++) o[k] = lerp(o[k], [150, 118, 82][k] - (Math.abs(rd - 1.7) < 0.7 ? 26 : 0), way * 0.55);
    const vx = (i - cx) / cx, vy = (j - cy) / (h * 0.55), vg = 1 - 0.3 * sm(0.55, 1.35, Math.hypot(vx * 0.85, vy)), g2 = (1 - (0.56 - 0.26 * sm(4, 20, d)) * sh) * vg * (0.97 + 0.06 * hash(i, j, 79)), P = (j * w + i) * 4; D[P] = o[0] * g2 * (1 - 0.02 * sh); D[P + 1] = o[1] * g2; D[P + 2] = o[2] * g2 * (1 + 0.12 * sh); D[P + 3] = 255;
  }
  x.putImageData(I, 0, 0); const out = canvas(W * r, H * r), y = out.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(c, 0, 0, out.width, out.height); grain(y, out.width, out.height, r); y.scale(r, r); bits(y, S, lie); return out;
};
// the tooth of the paper: fine, sharp, the same whatever the size of the screen
const grain = (x, w, h, r) => { const n = 160, c = canvas(n, n), y = c.getContext("2d"), I = y.createImageData(n, n); for (let i = 0; i < n * n; i++) { const a = hash(i % n, Math.floor(i / n), 121), s = a > 0.5 ? 255 : 0; I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = s; I.data[i * 4 + 3] = Math.pow(Math.abs(a - 0.5) * 2, 3) * 26; } y.putImageData(I, 0, 0); x.fillStyle = x.createPattern(c, "repeat"); x.save(); x.scale(r / 2, r / 2); x.fillRect(0, 0, w * 2 / r, h * 2 / r); x.restore(); };
// boulders, scrub and a few thin pines on the tops, each with its own small shadow
const bits = (x, S, lie) => {
  const rr = (i, k) => hash(i, k, 91), K = ROCK[S.p], E = EARTH[S.p];
  for (let i = 0; i < 190; i++) { const X = rr(i, 1) * W, Y = rr(i, 2) * H, d = lie.rock ? lie.rock(X, Y) : -99, by = d > -30 && d < 3; if (!by && rr(i, 3) > 0.16) continue; const s = (by ? 0.6 : 0.4) + rr(i, 4) * rr(i, 5) * (by ? 2.6 : 1); x.fillStyle = "#1a0f1266"; x.beginPath(); x.ellipse(X + s * 0.7, Y + s * 0.7, s * 1.25, s, 0.5, 0, 7); x.fill(); x.fillStyle = mix(K[1], E[1], 0.45); blob(x, X, Y, s, i); x.fill(); x.fillStyle = mix(K[3], E[3], 0.5) + "b0"; blob(x, X - s * 0.25, Y - s * 0.3, s * 0.55, i + 7); x.fill(); }
  for (let i = 0; i < 120; i++) { const X = rr(i, 11) * W, Y = rr(i, 12) * H, d = lie.rock ? lie.rock(X, Y) : 0; if (d < 6 && rr(i, 13) > 0.3) continue; const top = d > 24, s = top ? 1.8 + rr(i, 14) * 2.4 : 0.7 + rr(i, 14) * 0.9, c = top ? ["#2b2a20", "#45432d", "#66603f"] : ["#3a3526", "#5e5838", "#7d754a"]; x.fillStyle = "#120b1080"; x.beginPath(); x.ellipse(X + s * 0.8, Y + s * 0.8, s * 1.15, s, 0.6, 0, 7); x.fill(); x.fillStyle = c[0]; blob(x, X, Y, s, i); x.fill(); x.fillStyle = c[1]; blob(x, X - s * 0.15, Y - s * 0.18, s * 0.74, i + 3); x.fill(); x.fillStyle = c[2]; blob(x, X - s * 0.34, Y - s * 0.38, s * 0.34, i + 5); x.fill(); }
};
const blob = (x, X, Y, s, n) => { x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * PI, q = s * (0.78 + 0.42 * hash(n, k, 93)); k ? x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q) : x.moveTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); };
/* ================= the pieces ================= */
const INK = "#0e0a0c", hatch = (x, w, h, n) => { x.lineWidth = Math.max(0.5, h * 0.028); for (let i = 0; i < 46; i++) { const y = hash(i, n, 95) * h, a = hash(i, n, 96) * w * 0.8 - w * 0.1, l = w * (0.15 + 0.5 * hash(i, n, 97)), up = hash(i, n, 98) > 0.5; x.strokeStyle = up ? "#fff6dd" : "#170c0c"; x.globalAlpha = 0.05 + 0.1 * hash(i, n, 99); x.beginPath(); x.moveTo(a, y); x.lineTo(a + l, y + (hash(i, n, 94) - 0.5) * h * 0.05); x.stroke(); } x.globalAlpha = 1; };
/* what is drawn on each. k: inf, arch, cav, harch, beast, and the dead: sk bones, gh ghouls, dk their knights, be creatures */
const SIGN = {
  inf: (x, w, h, L) => { x.lineWidth = L; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke(); },
  arch: (x, w, h) => { x.beginPath(); x.arc(w / 2, h / 2, h * 0.23, 0, 7); x.fill(); },
  cav: (x, w, h, L) => { x.lineWidth = L; x.beginPath(); x.moveTo(w, 0); x.lineTo(0, h); x.stroke(); },
  harch: (x, w, h, L) => { SIGN.cav(x, w, h, L); x.beginPath(); x.arc(w / 2, h / 2, h * 0.2, 0, 7); x.fill(); },
  beast: (x, w, h) => { x.beginPath(); x.moveTo(w * 0.24, h * 0.8); x.lineTo(w * 0.5, h * 0.16); x.lineTo(w * 0.76, h * 0.8); x.closePath(); x.fill(); },
  sk: (x, w, h) => { x.lineWidth = h * 0.11; for (const k of [0.3, 0.5, 0.7]) { x.beginPath(); x.moveTo(w * (k - 0.06), h * 0.16); x.lineTo(w * (k + 0.06), h * 0.84); x.stroke(); } x.beginPath(); x.moveTo(w * 0.16, h * 0.5); x.lineTo(w * 0.84, h * 0.5); x.stroke(); },
  gh: (x, w, h) => { x.fillStyle = INK; for (const k of [0.3, 0.52, 0.74]) { x.beginPath(); x.moveTo(w * (k + 0.1), h * 0.1); x.quadraticCurveTo(w * (k + 0.03), h * 0.5, w * (k - 0.12), h * 0.92); x.quadraticCurveTo(w * (k - 0.07), h * 0.45, w * (k + 0.1), h * 0.1); x.fill(); } },
  dk: (x, w, h, L) => { SIGN.cav(x, w, h, L * 1.1); x.beginPath(); x.moveTo(w * 0.5, h * 0.14); x.lineTo(w * 0.68, h * 0.5); x.lineTo(w * 0.5, h * 0.86); x.lineTo(w * 0.32, h * 0.5); x.closePath(); x.fill(); },
  be: (x, w, h) => { SIGN.beast(x, w, h); x.lineWidth = h * 0.09; x.beginPath(); x.moveTo(w * 0.12, h * 0.3); x.lineTo(w * 0.27, h * 0.14); x.moveTo(w * 0.88, h * 0.3); x.lineTo(w * 0.73, h * 0.14); x.stroke(); }
};
const PALE = { cav: 1, harch: 1, dk: 1 };
// one piece, w by h, r pixels to a point, with a margin round it. hurt 0 to 3: how cracked. n: which of a few, so that no two neighbours are twins
const tile = (o, w, h, r) => {
  const m = 2, c = canvas((w + 2 * m) * r, (h + 2 * m) * r), x = c.getContext("2d"), b = Math.max(1, h * 0.105); x.scale(r, r); x.translate(m, m); x.lineJoin = "round"; x.save(); x.beginPath(); x.roundRect(0, 0, w, h, h * 0.07); x.clip();
  const c0 = o.risen ? "#b3a98c" : o.col, [r0, g0, b0] = rgb(c0), col = PALE[o.k] && r0 * 0.3 + g0 * 0.59 + b0 * 0.11 > 150 ? mix(c0, "#6e5a3c", 0.38) : c0; x.fillStyle = col; x.fillRect(0, 0, w, h); if (PALE[o.k]) { x.fillStyle = mix(col, "#fff4e2", o.pale || 0.52); x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(0, h); x.closePath(); x.fill(); }
  hatch(x, w, h, o.n); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#fff6e030"); g.addColorStop(0.35, "#fff6e000"); g.addColorStop(0.7, "#12080800"); g.addColorStop(1, "#1208083a"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = x.fillStyle = INK; x.lineCap = "butt"; (SIGN[o.k] || SIGN.inf)(x, w, h, h * (o.thick ? 0.2 : 0.085)); x.fillStyle = "#fff6e0"; x.globalAlpha = 0.5; x.fillRect(b, b, w - 2 * b, Math.max(0.5, h * 0.055)); x.globalAlpha = 1; x.restore();
  x.strokeStyle = INK; x.lineWidth = b; x.beginPath(); x.roundRect(b / 2, b / 2, w - b, h - b, h * 0.07); x.stroke(); x.strokeStyle = "#ffffff2e"; x.lineWidth = 0.4; x.beginPath(); x.moveTo(h * 0.08, 0.3); x.lineTo(w - h * 0.08, 0.3); x.stroke(); if (o.hurt) crack(x, w, h, o.hurt, o.n + 1, col); return c;
};
const crack = (x, w, h, k, n, col) => { x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.lineCap = "round"; for (let i = 0; i < k * 2; i++) { let e = Math.floor(hash(i, n, 101) * 4), X = e < 2 ? hash(i, n, 102) * w : e === 2 ? 0 : w, Y = e < 2 ? e * h : hash(i, n, 102) * h, a = Math.atan2(h * (0.3 + 0.4 * hash(i, n, 103)) - Y, w * (0.25 + 0.5 * hash(i, n, 104)) - X); const pts = [[X, Y]], N = 2 + k; for (let j = 0; j < N; j++) { a += (hash(i * 9 + j, n, 105) - 0.5) * 1.5; const l = h * (0.2 + 0.26 * hash(i * 9 + j, n, 106)); X += Math.cos(a) * l; Y += Math.sin(a) * l; pts.push([X, Y]); if (hash(i * 9 + j, n, 107) > 0.55) { x.strokeStyle = "#120808"; x.lineWidth = h * 0.045; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a + 1) * h * 0.26, Y + Math.sin(a + 1) * h * 0.26); x.stroke(); } }
    for (const [s, dx, c2] of [[0.07, h * 0.035, "#fff0d855"], [0.1, 0, "#120808"]]) { x.strokeStyle = c2; x.lineWidth = h * s * (1 - 0.02 * i); x.beginPath(); pts.forEach(([a2, b2], j) => j ? x.lineTo(a2 + dx, b2 + dx) : x.moveTo(a2 + dx, b2 + dx)); x.stroke(); } }
  for (let i = 0; i < k * 5; i++) { x.fillStyle = hash(i, n, 111) > 0.6 ? "#1a0d0dcc" : "#2c1512aa"; blob(x, hash(i, n, 112) * w, hash(i, n, 113) * h, h * (0.02 + 0.055 * hash(i, n, 114)), i + n); x.fill(); } if (k > 1) for (let i = 0; i < k; i++) { x.fillStyle = mix(col, "#1a1010", 0.72); const e = hash(i, n, 115) > 0.5; blob(x, hash(i, n, 116) * w, e ? 0 : h, h * 0.13, i + 3 * n); x.fill(); } x.restore(); };
T.set = (w, h, r) => { const memo = {}; return { w, h, r, get: o => { const k = `${o.k}|${o.col}|${o.thick ? 1 : 0}|${o.risen ? 1 : 0}|${o.hurt}|${o.n}`; return memo[k] || (memo[k] = tile(o, w, h, r)); }, shade: (() => { const m = 5, c = canvas((w + 2 * m) * r, (h + 2 * m) * r), x = c.getContext("2d"); x.scale(r, r); for (let i = 5; i > 0; i--) { x.fillStyle = `rgba(14,7,8,${0.115})`; x.beginPath(); x.roundRect(m - i * 0.62, m - i * 0.62, w + i * 1.24, h + i * 1.24, 1 + i * 0.6); x.fill(); } return c; })() }; };
/* ================= whoever leads a piece: a small round crest on it =================
   Yours has a crown and your own arms. A Pillar: gold and white, a sword upright. A captain: a steel ring in their own colour with a chevron. A lieutenant: a
   plain bronze stud. Theirs: iron, a helm. big: how it looks on the plaque */
const CLOAK = ["#7d3b34", "#3d5c78", "#4a6a46", "#8a6a34", "#64486f", "#3f6b6c", "#8c8372", "#4a4650", "#7a4a2c"];
const coat = (x, a, s) => { if (!a) return; const q = k => a.c[+k[1] - 1]; x.fillStyle = q("c1"); x.fillRect(-s, -s, 2 * s, 2 * s); if (a.f === "bordure") { x.strokeStyle = q("c2"); x.lineWidth = s * 0.42; x.beginPath(); x.arc(0, 0, s * 0.9, 0, 7); x.stroke(); } const ch = a.d || a.s ? { ...a, rule: a.r } : null; if (ch) { x.save(); x.scale(s / 46, s / 46); x.translate(-50, -56); x.fillStyle = x.strokeStyle = q("c3"); if (ch.d) x.fill(new Path2D(ch.d), ch.rule || "nonzero"); if (ch.s) { x.lineWidth = ch.sw || 6; x.lineCap = "round"; x.lineJoin = "round"; x.stroke(new Path2D(ch.s)); } x.restore(); } };
T.crest = (x, z, s, big) => {
  const e = z.e, k = z.k; x.save(); x.lineJoin = "round"; x.fillStyle = "#0d070a90"; x.beginPath(); x.arc(s * 0.12, s * 0.16, s * 1.1, 0, 7); x.fill();
  const ring = k === "you" ? ["#e7bd57", "#7d541c"] : k === "pillar" ? ["#efe3c2", "#8f7840"] : k === "cap" ? ["#b9bec4", "#50565e"] : k === "lt" ? ["#b98a52", "#5b3c1f"] : k === "dead" ? ["#a9c9bd", "#34524c"] : ["#6c6460", "#231d1f"]; const g = x.createLinearGradient(-s, -s, s, s); g.addColorStop(0, ring[0]); g.addColorStop(1, ring[1]); x.fillStyle = INK; x.beginPath(); x.arc(0, 0, s * 1.07, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s, 0, 7); x.fill();
  const i = s * (k === "lt" ? 0.66 : 0.76); x.save(); x.beginPath(); x.arc(0, 0, i, 0, 7); x.fillStyle = k === "you" ? "#6d1f2a" : k === "pillar" ? "#8c2530" : k === "cap" ? CLOAK[R.capLook(e).cloak % 9] : k === "lt" ? "#4b3626" : k === "dead" ? "#1d2f30" : "#3a2b2b"; x.fill(); x.clip(); const w = "#f3e8cd"; x.fillStyle = x.strokeStyle = w; x.lineCap = "round";
  if (k === "you" && z.arms) coat(x, z.arms, i); else if (k === "cap" && e.arms && (e.arms.d || e.arms.s)) coat(x, e.arms, i); else if (k === "pillar") { x.lineWidth = s * 0.2; x.beginPath(); x.moveTo(0, -i * 0.8); x.lineTo(0, i * 0.72); x.stroke(); x.beginPath(); x.moveTo(-i * 0.44, i * 0.24); x.lineTo(i * 0.44, i * 0.24); x.stroke(); }
  else if (k === "cap") { x.lineWidth = s * 0.24; x.lineCap = "butt"; x.lineJoin = "miter"; x.beginPath(); x.moveTo(-i * 0.7, i * 0.36); x.lineTo(0, -i * 0.34); x.lineTo(i * 0.7, i * 0.36); x.stroke(); }
  else if (k === "lt") { x.beginPath(); x.arc(0, 0, i * 0.34, 0, 7); x.fill(); } else { x.fillStyle = k === "dead" ? "#cfe0d2" : "#d8cbb4"; x.beginPath(); x.moveTo(-i * 0.52, i * 0.62); x.lineTo(-i * 0.52, -i * 0.1); x.quadraticCurveTo(-i * 0.5, -i * 0.72, 0, -i * 0.74); x.quadraticCurveTo(i * 0.5, -i * 0.72, i * 0.52, -i * 0.1); x.lineTo(i * 0.52, i * 0.62); x.lineTo(i * 0.16, i * 0.5); x.lineTo(i * 0.16, i * 0.02); x.lineTo(-i * 0.16, i * 0.02); x.lineTo(-i * 0.16, i * 0.5); x.closePath(); x.fill(); x.fillStyle = "#17100f"; x.fillRect(-i * 0.4, -i * 0.2, i * 0.8, i * 0.15); }
  x.restore(); x.strokeStyle = "#0e0a0ccc"; x.lineWidth = Math.max(0.4, s * 0.08); x.beginPath(); x.arc(0, 0, i, 0, 7); x.stroke();
  if (k === "you") { x.translate(0, -s * 0.98); x.beginPath(); x.moveTo(-s * 0.74, s * 0.16); x.lineTo(-s * 0.86, -s * 0.52); x.lineTo(-s * 0.4, -s * 0.18); x.lineTo(0, -s * 0.74); x.lineTo(s * 0.4, -s * 0.18); x.lineTo(s * 0.86, -s * 0.52); x.lineTo(s * 0.74, s * 0.16); x.closePath(); x.strokeStyle = INK; x.lineWidth = s * 0.26; x.stroke(); x.fillStyle = "#f2c95c"; x.fill(); }
  x.restore();
};
if (typeof module !== "undefined" && module.exports) module.exports = T;
})(typeof window !== "undefined" ? window : globalThis);
