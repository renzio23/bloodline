/* v7.5.0: whose men are whose. Every house's own colours, worn and muted as cloth would be; what a man of each standing wears of them; and the banners.
   Metal, mail and leather stay what they are. Two armies must never be mistaken for each other, by anybody: if their colours are too alike, seen by
   ordinary or by colour-blind eyes, the other side wears its second colour, or a darker or paler shade of its first.
     A.dress(E, D)      works that out once for a battle: E.lv[side][n] = { m: the coat, s: the second colour, t: the badge, arms }
     A.banner(E, ...)   one flag, as cloth in the wind: painted a few times over, then only ever put down
     A.wear(look, L, tier, n)   a man's look with those colours on him. tier 0 rough, 1 plain with a sash, 2-3 more of the coat, 4 all of it */
(function (G) {
"use strict";
const F = G.BLR, A = F.army, M = F.men, { mix } = G.BLP.K, { clamp, sm } = G.BLG, { hs } = F, NIGHT = "#160e18";
/* ---------- colours, as they come out of a dyer's vat and then a wet spring ---------- */
const VAT = { "#1c1a20": "#37343c", "#ece6da": "#cdc7b8", "#d1a12e": "#ab8a42", "#9b1d2c": "#86333a", "#24508c": "#3d5c84", "#2f6b40": "#456648", "#5c2c78": "#5f4672", "#c8bca4": "#a2967c" };
const cloth = A.dye = c => VAT[c] || mix(c, "#6f665a", 0.28), rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const LIN = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
// how it looks to somebody who can't tell red from green (two kinds), as well as to everybody else
const EYES = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [0.367, 0.861, -0.228, 0.28, 0.673, 0.047, -0.012, 0.043, 0.969], [0.152, 1.053, -0.205, 0.115, 0.786, 0.099, -0.004, -0.048, 1.052]];
const lab = (c, e) => { const [r, g, b] = rgb(c).map(LIN), K = EYES[e], q = [clamp(K[0] * r + K[1] * g + K[2] * b), clamp(K[3] * r + K[4] * g + K[5] * b), clamp(K[6] * r + K[7] * g + K[8] * b)], f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, X = f((0.4124 * q[0] + 0.3576 * q[1] + 0.1805 * q[2]) / 0.9505), Y = f(0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]), Z = f((0.0193 * q[0] + 0.1192 * q[1] + 0.9505 * q[2]) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
A.apart = (a, b) => Math.min(...EYES.map((_, e) => { const p = lab(a, e), q = lab(b, e); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }));
const ALIKE = A.ALIKE = 24, GROUND = 15;
const livery = a => { const [p, q, r] = a.c, plain = a.f === "plain", s = plain ? r : q; return { m: cloth(p), s: cloth(s === p ? q : s), t: cloth(r === p ? q : r), arms: a }; };
const ROUGH = { you: { m: "#56657a", s: "#8d8672", t: "#a89f88", none: 1 }, them: { m: "#6d4a3e", s: "#8a7a5c", t: "#8d5a48", none: 1 } };
A.dress = (E, D) => {
  const P = D.arms || {}, g = E.S && E.S.g ? E.S.g[1][2] : "#807044", you = [P.you ? livery(P.you) : { ...ROUGH.you }], them = [P.them ? livery(P.them) : { ...ROUGH.them }];
  for (const a of P.al || []) you.push(a ? livery(a) : { ...you[0], sworn: 1 });
  // a coat the colour of the ground is worn a shade darker or paler, till it can be seen
  const seen = L => { if (A.apart(L.m, g) >= GROUND) return; const up = lab(L.m, 0)[0] >= lab(g, 0)[0]; for (const k of [0.14, 0.26, 0.38, 0.5]) for (const z of up ? ["#efe8d8", "#1d1a22"] : ["#1d1a22", "#efe8d8"]) { const c = mix(L.m, z, k); if (A.apart(c, g) >= GROUND) { L.m = c; return; } } };
  you.forEach(seen); const T = them[0], mine = you.filter((L, i) => i === 0 || !L.sworn).slice(0, 5), own = you[0], far = c => Math.min(...mine.map((L, i) => A.apart(c, L.m) + (i ? 5 : 0)));
  if (!T.none || far(T.m) < ALIKE) { const C = [T.m, T.s, T.t, mix(T.m, "#17131b", 0.42), mix(T.m, "#efe6d2", 0.42), mix(T.s, "#17131b", 0.45), mix(T.s, "#efe6d2", 0.45), mix(T.m, "#17131b", 0.62), "#2b272e", "#b7ae9a"], ok = C.find(c => far(c) >= ALIKE && A.apart(c, g) >= 11) || C.slice().sort((a, b) => far(b) - far(a))[0]; if (ok !== T.m) { T.was = T.m; if (ok === T.s) T.s = T.m; T.m = ok; T.other = 1; } }
  if (A.apart(T.m, T.s) < 10) T.s = mix(T.m, "#efe6d2", 0.4); for (const L of you) if (A.apart(L.m, L.s) < 10) L.s = mix(L.m, "#efe6d2", 0.4);
  E.lv = { you, them }; return E.lv;
};
A.clothe = (P, E) => { if (!E.lv) A.dress(E, P.D); if (P.lv !== E.lv) { P.lv = E.lv; P.F = null; E.todo = null; } };
/* ---------- what somebody wears of it ---------- */
const EARTH = ["#75654e", "#675845", "#80704f", "#5b5146", "#6f6658", "#5f5a4c"];
A.wear = (o, L, tier, n, ty) => {
  if (!L) return o; const R = k => hs(n, k, 129), pk = (Q, k) => Q[Math.floor(R(k) * Q.length)], share = [0, 0.32, 0.72, 0.9, 1][tier] || 0, rough = /bandits|raiders|clansmen/.test(ty) || L.none && tier < 2 && !L.sworn, full = !rough && !L.sworn && (n % 10 + 0.5) / 10 < share, m = [L.m, mix(L.m, "#f2e6cc", 0.09), mix(L.m, "#17131b", 0.14), mix(L.m, "#6f6455", 0.16)][n % 4], q = { ...o, tint: L.m };
  if (rough) { const c = mix(pk(["#5b4b3c", "#4d4238", "#665540", "#54504a", "#6a5a44", "#463c35"], 1), L.m, 0.1); return { ...q, col: c, sc: mix(c, "#8a7a5c", 0.3), dev: null, scarf: R(2) > 0.55 ? L.m : null, sleeve: "#4a3f35", tint: mix(c, L.m, 0.35) }; }
  const sh = R(3) > 0.35 || L.other ? L.m : L.s; q.sc = sh; q.dev = [Math.floor(R(4) * 5), sh === L.m ? L.s : L.m]; if (R(11) > 0.3) q.slung = 1;   // carried painted side out, so their colours are seen from behind as well
  if (o.saddle) q.saddle = mix(L.m, NIGHT, 0.12);
  if (o.trap) { q.trap = n % 4 === 3 ? mix(L.s, NIGHT, 0.08) : m; q.trapb = n % 4 === 3 ? L.m : L.t; q.crest = o.crest ? pk([L.m, L.t, L.s], 5) : null; }
  if (full || o.trap) { q.full = 1; q.col = m; if (o.hood) q.hood = mix(L.m, NIGHT, 0.22); q.scarf = o.coat === "mail" ? L.m : null; if (o.split || n % 5 === 2 && o.coat === "tabard") { q.split = 1; q.half = L.s; } if (tier > 2 && o.helm !== 4 && R(6) > 0.72 && !o.crest) q.crest = pk([L.m, L.t], 7); return q; }
  // plain clothes: undyed cloth and leather, with a sash of the house's colour and its shield
  const c = mix(pk(EARTH, 8), L.m, L.sworn ? 0.12 : L.other ? 0.62 : 0.4); q.col = c; if (o.coat === "tabard") q.coat = R(9) > 0.5 ? "gamb" : "tunic"; q.scarf = L.m; q.hood = pk(["#5d5144", "#4f463c", L.m], 10); q.sleeve = mix(c, "#4b4038", 0.35); return q;
};
/* ---------- the banners ---------- */
const poly = (x, P, c) => { x.beginPath(); P.forEach((z, i) => i ? x.lineTo(z[0], z[1]) : x.moveTo(z[0], z[1])); x.closePath(); if (c) { x.fillStyle = c; x.fill(); } };
// the design on flat cloth: 120 by 96. With no arms, plain rough stuff, patched, and that's all it says
const flat = (a, L, side) => { const c = document.createElement("canvas"); c.width = 120; c.height = 96; const x = c.getContext("2d"), W = 120, H = 96;
  if (!a || !a.c) { const b = side === "you" ? "#8b8371" : "#6b5443"; x.fillStyle = b; x.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? "rgba(30,20,20,.16)" : "rgba(235,215,175,.1)"; x.fillRect(hs(i, 1, 61) * W, hs(i, 2, 61) * H, 8 + 30 * hs(i, 3, 61), 3 + 5 * hs(i, 4, 61)); } x.fillStyle = mix(b, "#241a18", 0.4); x.fillRect(66, 40, 26, 24); x.strokeStyle = "rgba(230,214,180,.5)"; x.lineWidth = 2; x.setLineDash([5, 4]); x.strokeRect(68, 42, 22, 20); return c; }
  const [p, q, r] = a.c, w = z => mix(z, "#7a6c58", 0.12), B = (P, f) => poly(x, P, f), P0 = w(p), Q0 = w(q), R0 = w(r); x.fillStyle = a.f === "bordure" ? Q0 : P0; x.fillRect(0, 0, W, H); if (a.f === "bordure") { x.fillStyle = P0; x.fillRect(12, 12, W - 24, H - 24); } if (a.f === "pale") B([[60, 0], [120, 0], [120, 96], [60, 96]], Q0); if (a.f === "fess") B([[0, 48], [120, 48], [120, 96], [0, 96]], Q0); if (a.f === "quarterly") { B([[60, 0], [120, 0], [120, 48], [60, 48]], Q0); B([[0, 48], [60, 48], [60, 96], [0, 96]], Q0); } if (a.f === "chevron") B([[0, 84], [60, 40], [120, 84], [120, 108], [60, 64], [0, 108]], Q0); if (a.f === "bend" || a.f === "saltire") B([[0, 0], [24, 0], [120, 76], [120, 96], [96, 96], [0, 20]], Q0); if (a.f === "saltire") B([[120, 0], [96, 0], [0, 76], [0, 96], [24, 96], [120, 20]], Q0);
  x.save(); x.translate(60, 48); x.scale(1.34, 1.34); x.translate(-50, -58); try { if (a.d) { const Z = new Path2D(a.d); x.strokeStyle = "rgba(20,12,18,.35)"; x.lineWidth = 2.4; x.stroke(Z); x.fillStyle = R0; x.fill(Z, a.r || "nonzero"); } if (a.s) { x.strokeStyle = R0; x.lineWidth = a.sw; x.lineCap = x.lineJoin = "round"; x.stroke(new Path2D(a.s)); } } catch (e) {} x.restore();
  x.lineCap = "round"; for (let i = 0; i < 60; i++) { x.strokeStyle = i % 2 ? "rgba(255,240,210,.07)" : "rgba(20,10,18,.09)"; x.lineWidth = 1 + 3 * hs(i, 5, 62); const u = hs(i, 1, 62) * W, v = hs(i, 2, 62) * H; x.beginPath(); x.moveTo(u, v); x.lineTo(u + 14 * hs(i, 3, 62), v + 9 * (hs(i, 4, 62) - 0.3)); x.stroke(); } return c; };   // brushed, not printed
A.livery = livery; A.flat = flat;
const BEATS = 8;
// kind: big (the main standard) or a company's. fast: how hard it's flying. Eight moments of it, side by side, with its pole
A.banner = (E, side, lv, big, fast, own) => {
  const key = `${side}${lv}${big ? "B" : "c"}${fast ? 1 : 0}${own ? "g" : ""}`, K = E.flags || (E.flags = new Map()), had = K.get(key); if (had) return had; const L = E.lv[side][lv] || E.lv[side][0], a = L.sworn ? E.lv.you[0].arms : L.arms, fk = `${side}${lv}`, FL = E.flat || (E.flat = new Map()); let f = FL.get(fk); if (!f) FL.set(fk, f = flat(a, L, side));
  const z = E.flagpx || 1, CW = (big ? 58 : 38), CH = (big ? 47 : 30), pole = big ? 96 : 66, w = Math.ceil((CW + 14) * z), h = Math.ceil((pole + 10) * z), c = document.createElement("canvas"); c.width = w * BEATS; c.height = h; const x = c.getContext("2d"), n = big ? 14 : 10, amp = (fast ? 4.4 : 2.7) * (big ? 1.25 : 0.9), rough = !a; let S = rough ? 1 : 0;
  for (let b = 0; b < BEATS; b++) { x.setTransform(z, 0, 0, z, b * w + 6 * z, h - 3 * z); const ph = b / BEATS * Math.PI * 2, top = -pole + 5, dy = i => Math.sin(i / n * (fast ? 5.4 : 4.4) - ph) * amp * (0.12 + 0.88 * i / n) + (fast ? 0 : 3.2 * Math.pow(i / n, 1.6)), X = i => 1 + CW * i / n * (fast ? 1 : 0.965) + Math.sin(i / n * 5 - ph + 1.2) * 0.8 * i / n;
    x.lineCap = "round"; x.strokeStyle = "#1a1115"; x.lineWidth = big ? 4.4 : 3.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -pole); x.stroke(); x.strokeStyle = "#7d5f42"; x.lineWidth = big ? 2.3 : 1.7; x.beginPath(); x.moveTo(-0.5, 0); x.lineTo(-0.5, -pole); x.stroke(); poly(x, [[-2.4, -pole], [0, -pole - 6.5], [2.4, -pole]], own || big && !rough ? "#c9a24e" : "#8b8d95");
    const edge = o => { x.beginPath(); for (let i = 0; i <= n; i++) x[i ? "lineTo" : "moveTo"](X(i) + (i === n ? o : 0), top + dy(i) - o); for (let i = n; i >= 0; i--) x.lineTo(X(i) + (i === n ? o : 0), top + dy(i) + CH + o - (S ? 5 * hs(i, 7, 63) : 0)); x.closePath(); }; edge(1.1); x.fillStyle = "rgba(22,13,19,.72)"; x.fill(); x.save(); edge(0); x.clip();
    for (let i = 0; i < n; i++) { const s0 = i / n * 120, x0 = X(i), x1 = X(i + 1), y0 = dy(i), y1 = dy(i + 1); x.save(); x.transform((x1 - x0) / (120 / n), (y1 - y0) / (120 / n), 0, CH / 96, x0, top + y0); x.drawImage(f, s0, 0, 120 / n + (i < n - 1 ? 0.8 : 0), 96, 0, 0, 120 / n + 0.8, 96); x.restore(); const sl = (y1 - y0) / (CW / n); x.fillStyle = sl > 0 ? `rgba(18,9,20,${Math.min(0.42, sl * 0.75).toFixed(3)})` : `rgba(255,240,208,${Math.min(0.3, -sl * 0.5).toFixed(3)})`; x.fillRect(x0 - 0.3, top - 14, x1 - x0 + 0.6, CH + 30); }
    if (own) { x.strokeStyle = "#c9a24e"; x.lineWidth = 1.5; edge(-0.8); x.stroke(); } if (rough) { for (const [u, v] of [[0.98, 0.3], [0.99, 0.72]]) { x.globalCompositeOperation = "destination-out"; poly(x, [[X(n) + 2, top + dy(n) + CH * (v - 0.12)], [X(n) * 0.8, top + dy(n - 2) + CH * v], [X(n) + 2, top + dy(n) + CH * (v + 0.1)]], "#000"); x.globalCompositeOperation = "source-over"; } } x.restore(); }
  const r = { c, w, h, ox: 6 * z, oy: h - 3 * z, z, CW, CH, pole }; K.set(key, r); return r;
};
A.furl = E => { for (const M2 of [E.flags, E.flat]) if (M2) { for (const v of M2.values()) { const c = v.c || v; c.width = c.height = 0; } M2.clear(); } };
// how big a flag must be to be read on a phone, whatever the size of the men under it
A.flagZ = (P, E) => { const u = 1200 / Math.max(300, E.cw || 390) / 1.45, need = 38 * u / 58; return clamp(P.size.h * 1.5 / 96, need, 2.2); };
// it streams away from the wind, or behind whoever's running with it. How it falls: with the men under it
A.flag = (x, p, U, E, c, P, o) => {
  const b = U.b, big = o.big, side = U.side, fast = /charge|ride|rout/.test(U.g) ? 1 : 0, B = A.banner(E, side, o.lv, big, fast, o.own), fall = o.fall || 0; if (fall >= 1) return; const k = p[2] * o.z / B.z, n = Math.floor(c * (fast ? 11 : 6) + b.h * 8) % BEATS, tilt = fall * 1.45 * (b.h > 0.5 ? 1 : -1) + (U.g === "rout" ? 0.32 * Math.sin(c * 5 + b.id) : 0.02 * Math.sin(c * 1.3 + b.id));
  x.globalAlpha = (o.a == null ? 1 : o.a) * (fall > 0.7 ? 1 - (fall - 0.7) / 0.3 : 1); if (Math.abs(tilt) > 0.015) { x.save(); x.translate(p[0], p[1]); x.rotate(tilt); x.drawImage(B.c, n * B.w, 0, B.w, B.h, -B.ox * k, -B.oy * k, B.w * k, B.h * k); x.restore(); } else x.drawImage(B.c, n * B.w, 0, B.w, B.h, p[0] - B.ox * k, p[1] - B.oy * k, B.w * k, B.h * k); x.globalAlpha = 1;
};
// the quiet mark under each body of men that has nothing to do with clothes: a pale blue edge on yours, a broken red one on theirs
A.mark = (x, U, E, P) => { const b = U.b, L = G.BLP.ground, BW = b.wd || P.bw, BD = b.dp || P.bd; if (U.lift > 0.3 || U.up * U.sink < 0.5 || U.g === "rout" && U.side !== "you") return; const S = E.S, d = b.side === "you" ? 1 : -1, cs = Math.cos(U.r), sn = Math.sin(U.r), hw = b.host ? BW * 0.5 : BW * 0.5 * clamp(Math.sqrt(b.share || 1), 0.5, 1) + 0.012, at = (u, y) => { const Y = y * F.ASP; let a = U.u + u * cs + Y * sn, z = U.v + (Y * cs - u * sn) / F.ASP; const tt = U.t == null ? P.now || 0 : U.t, s0 = A.stand(P, b, u, y * d, tt, U), m = P.F && P.F.B[b.id]; if (b.host) [a, z] = P.warp(b, a, z, tt, U.v); a += s0[0]; z += s0[1]; if (m && m.mom && P.mo) { a += m.mom[0] * (1 - P.mo.k); z += m.mom[1] * (1 - P.mo.k); } [a, z] = P.fit(a, z); return L.P(S, a, z); }, y = -d * (BD * 0.5 + 0.012), A0 = [], n = 6; for (let i = 0; i <= n; i++) { const q = i / n * 2 - 1; A0.push(at(q * hw, y + d * 0.022 * q * q * q * q)); } const s = A0[3][2], loose = clamp(U.order * 1.4 - 0.2); if (loose <= 0) return;
  for (const [c, w, a] of side(b.side)) { x.globalAlpha = a * loose; x.strokeStyle = c; x.lineWidth = w * Math.max(0.75, s) * (P.size.h > 60 ? 1.25 : 1); x.lineCap = "round"; x.beginPath(); for (let i = 0; i < n; i++) if ((b.side === "you" || i % 2 === 0) && Math.abs(A0[i + 1][0] - A0[i][0]) < hw * 640 * 0.9 * A0[i][2]) { x.moveTo(A0[i][0], A0[i][1]); x.lineTo(A0[i + 1][0], A0[i + 1][1]); } x.stroke(); } x.globalAlpha = 1; };
const side = s => s === "you" ? [["#7fb8ea", 8, 0.16], ["#9ccbf2", 2.4, 0.4]] : [["#c8443a", 9, 0.26], ["#e0604f", 3, 0.72]];
})(window);
