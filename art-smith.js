/* v7.0.0: the smithy. Every weapon in the game that isn't Embertide or Mourncall (those are in art-arms.js), put together from parts a smith
   could make: a blade, a guard, a grip and a pommel, or a head on a haft. All of it lies along y, point towards +y, light from the left.
   build(facts) says what a weapon is made of; its own outline gives its size, so nothing can be cut off by the strip it lies in.
   Quality changes metal and finish, never size and never a glow. */
(function (G) {
"use strict";
const BLP = G.BLP, K = BLP.K, A = BLP.arms, { cr, mir, mix } = K, PI = Math.PI, INK = A.INK, { prof, side, body } = A, M = BLP.smith = {};

/* ================= metals and leathers ================= */
const met = (d, s, m, l, h) => ({ d, s, m, l, h });
const METAL = { bronze: A.M.BRONZE, iron: A.M.IRON, black: A.M.BLACK, gold: met("#5a2f14", "#935a1e", "#cf9330", "#f0c352", "#fff0b0"), pale: met("#54421f", "#8c7238", "#c3a45a", "#e6cd86", "#fff6d2"), brass: met("#2f2018", "#5a4426", "#8a6c38", "#b99a58", "#ead8a0"),
  silver: met("#2a2d38", "#525a68", "#8590a0", "#b7c1cb", "#f2f5f4"), sea: met("#17262b", "#2f4a50", "#56797c", "#8bacaa", "#dcebe2"), moss: met("#22241a", "#43462c", "#6d6c40", "#9b965c", "#dcd6a0"), copper: met("#331a14", "#66381f", "#a0603a", "#cc8c5c", "#f4cfa4"), bone: met("#4b3b2a", "#84704f", "#b8a47a", "#dccba2", "#fbf2d8"), steel: met("#26242d", "#4b4953", "#7a7881", "#aaa7ab", "#ebe5da") };
const LEATHER = { red: { s: "#40141c", m: "#76232b", l: "#ad4438" }, brown: { s: "#2f1f1c", m: "#5a3c2a", l: "#8d6240" }, dark: { s: "#1d181d", m: "#37303a", l: "#655766" }, black: { s: "#15111b", m: "#2b2632", l: "#554d62" }, hide: { s: "#4a3f38", m: "#85786a", l: "#bdb09c" }, blue: { s: "#17232f", m: "#2c4354", l: "#557488" }, green: { s: "#1d261c", m: "#3c4a30", l: "#6f7a50" }, white: { s: "#5b5348", m: "#a89d88", l: "#e6dcc4" }, plum: { s: "#26162a", m: "#4a2c50", l: "#7d567f" } };
const STEEL = {
  common: { d: "#3b3a45", s: "#62626c", m: "#86858b", l: "#b3afac", h: "#d9d2c6", e: "#f3ead6", e2: "#aaa39f" },
  master: { d: "#31343f", s: "#59606d", m: "#828a94", l: "#b8bfc2", h: "#ecebe2", e: "#fffaf0", e2: "#bbbdbd" },
  star: { d: "#1b1a26", s: "#343443", m: "#585a69", l: "#8b8d9a", h: "#c9c9d1", e: "#fbf4e4", e2: "#a8a2a6" },
  taint: { d: "#0d0a13", s: "#1c1725", m: "#322a3f", l: "#554868", h: "#8f7cb4", e: "#a996cf", e2: "#54457a" } };
// what a name or a chosen fitting looks like: metal, grip, guard, pommel, what's cut in the steel, the stone, the tint of starfall
M.STYLE = {
  flame: { m: "bronze", g: "red", guard: "flame", pom: "drop", mark: "flame", gem: "#a4231d", tint: "#a05038" }, wave: { m: "silver", g: "blue", guard: "wave", pom: "shell", mark: "wave", gem: "#2c7f9c", tint: "#4c8aa0" },
  frost: { m: "silver", g: "hide", guard: "frost", pom: "disc", mark: "frost", gem: "#9fc4dc", tint: "#9cb4c8" }, sun: { m: "gold", g: "white", guard: "sun", pom: "sun", mark: "rune", gem: "#e0a52a", tint: "#c0a468" },
  raven: { m: "black", g: "black", guard: "wings", pom: "raven", mark: "feather", gem: "#5b45a0", tint: "#5a4c78" }, thorn: { m: "moss", g: "green", guard: "thorn", pom: "bud", mark: "vine", gem: "#9b2433", tint: "#8c5058" },
  wolf: { m: "steel", g: "dark", guard: "down", pom: "wolf", mark: "rune", gem: "#cfd8e2", tint: "#7c8894" }, bone: { m: "bone", g: "bone", guard: "up", pom: "crescent", mark: "rune", gem: "#84704f", tint: "#a89c80" },
  star: { m: "pale", g: "plum", guard: "crescent", pom: "star", mark: "stars", gem: "#9c86d8", tint: "#8478b0" }, hawk: { m: "copper", g: "brown", guard: "swept", pom: "hawk", mark: "rune", gem: "#c0702a", tint: "#a08468" },
  knight: { m: "brass", g: "brown", guard: "cross", pom: "wheel", mark: "rune", gem: "#a02830", tint: "#7c8490" }, nameless: { m: "black", g: "dark", guard: "cross", pom: "disc", mark: "", gem: "", tint: "#50505c" },
  crown: { m: "gold", g: "red", guard: "flame", pom: "crown", mark: "flame", gem: "#a02830", tint: "#a8704c" }, salt: { m: "sea", g: "blue", guard: "crescent", pom: "shell", mark: "wave", gem: "#1f6f80", tint: "#4c8484" },
  moon: { m: "silver", g: "dark", guard: "crescent", pom: "crescent", mark: "frost", gem: "#cfd8f4", tint: "#9ca4c0" } };

/* ================= a piece of metal: dark rim away from the light, bright rim towards it ================= */
const box = L => { const b = [1e9, 1e9, -1e9, -1e9]; for (const P of L) for (const p of P) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); } return b; };
const move = (P, dx, dy) => P.map(p => [p[0] + dx, p[1] + dy]);
M.box = box;
const fit = (T, P, m, o = {}) => {
  const b = box([P]), w = b[2] - b[0], h = b[3] - b[1], t = o.t || Math.min(9, 2 + Math.min(w, h) * 0.16), dir = o.dir == null ? (w > h * 1.4 ? 0.12 : PI / 2) : o.dir;
  T.fill(P, m.s); T.within(P, () => { T.tone(move(P, -t * 0.9, -t * 0.8), m.l, { dir, len: 14, w: 1.8, d: 5 }); T.within(move(P, -t * 0.9, -t * 0.8), () => T.tone(move(P, t * 0.9, t * 0.7), m.m, { dir, len: 14, w: 1.8, d: 4 })); T.streak(b, [m.d, m.h, m.l], { dir, n: Math.min(90, 8 + w * h / 160), len: Math.min(34, 8 + Math.max(w, h) * 0.2), w: 1.2, a: 0.26, j: 0.2 }); if (o.on) o.on(b, m); });
  // the few places where it shines
  const n = P.length, A2 = P.reduce((q, p, i) => q + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0) > 0 ? 1 : -1; let run = []; const flush = () => { if (run.length > 4 && o.shine !== 0) { const c = run.slice(run.length * 0.15 | 0, Math.ceil(run.length * 0.8)); T.ink(c, o.sw || Math.min(4, 1.2 + t * 0.3), m.h, { a0: 0.05, a1: 0.05 }); } run = []; };
  for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], c = P[(i + 1) % n], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l * A2, ny = -dx / l * A2; if (nx * -0.78 + ny * -0.62 > 0.72) run.push([P[i][0] - nx * t * 0.62, P[i][1] - ny * t * 0.62]); else flush(); } flush();
  T.edge(P, o.w || 5, INK);
};
M.fit = fit;
const gemAt = (T, x, y, r, col, m) => { if (!col) return; const D = q => cr([[x - r * q, y], [x, y - r * 1.25 * q], [x + r * q, y], [x, y + r * 1.25 * q]]), S = D(1); T.fill(D(1.35), m.d); T.fill(S, mix(col, INK, 0.45)); T.within(S, () => { T.tone([[x - r, y - r * 1.3], [x + r * 0.15, y - r * 1.3], [x - r * 0.2, y + r * 1.3], [x - r, y + r]], col, { len: 7, w: 1.3, d: 3 }); T.curve([[x - r * 0.5, y - r * 0.5], [x - r * 0.1, y - r * 0.8]], r * 0.34, "#ffe9d0"); }); T.edge(S, 2.4, INK); };

/* ================= pommels: [polygons at the origin, what goes on them]. The grip ends at y=0 and the pommel hangs towards -y ================= */
const ring = (x, y, r, n = 16, sq = 1) => cr(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * PI) * r, y + Math.sin(i / n * 2 * PI) * r * sq]));
const spikes = (x, y, r, q, n, a0 = -PI / 2, sharp = 1) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i * PI / n, z = i % 2 ? r * q : r; return [x + Math.cos(a) * z, y + Math.sin(a) * z, sharp]; });
const POM = {
  drop: { p: [cr(mir([[0, -88, 1], [16, -68], [30, -44], [29, -20], [14, -2], [0, 0]]))], gem: [0, -36, 10] },
  shell: { p: [cr(mir([[0, -72], [16, -76], [22, -66], [36, -62], [38, -48], [48, -36], [40, -22], [20, -4], [12, 0], [0, 0]]))], on: (T, m) => { for (const x of [-32, -17, 0, 17, 32]) T.curve([[x * 0.2, -4], [x * 0.7, -36], [x, -70 + Math.abs(x) * 0.6]], 2.6, m.d); } },
  disc: { p: [ring(0, -36, 36)], on: (T, m) => { T.edge(ring(0, -36, 22), 4, m.d, { sh: [-0.6, -0.8], min: 0.35 }); } },
  wheel: { p: [ring(0, -36, 37)], on: (T, m) => { T.edge(ring(0, -36, 26), 4, m.d, { sh: [-0.6, -0.8], min: 0.35 }); for (let i = 0; i < 4; i++) { const a = i * PI / 4 + PI / 8; T.curve([[Math.cos(a) * 24, -36 + Math.sin(a) * 24], [-Math.cos(a) * 24, -36 - Math.sin(a) * 24]], 3.4, m.d); } }, gem: [0, -36, 7] },
  sun: { p: [cr(spikes(0, -44, 44, 0.66, 11))], on: (T, m) => { T.edge(ring(0, -44, 25), 4, m.d, { sh: [-0.6, -0.8], min: 0.4 }); }, gem: [0, -44, 9] },
  raven: { p: [cr([[14, 0], [20, -20], [24, -44], [16, -66], [0, -78], [-18, -80], [-36, -72], [-60, -66], [-84, -54], [-98, -34, 1], [-74, -42], [-46, -40], [-38, -30], [-18, 0]])], on: (T, m) => { T.curve([[-94, -36], [-70, -48], [-42, -44]], 2.6, m.d); T.fill(cr([[-28, -60], [-21, -65], [-13, -59], [-21, -54]]), "#0b0810"); T.curve([[-24, -61], [-20, -62]], 2.8, m.h); for (let i = 0; i < 3; i++) T.curve([[-6 + i * 8, -58 + i * 10], [0 + i * 7, -40 + i * 8], [-4 + i * 7, -24 + i * 6]], 2.1, m.d); } },
  hawk: { p: [cr([[14, 0], [22, -22], [27, -44], [20, -66], [2, -80], [-20, -78], [-40, -66], [-54, -48], [-56, -28, 1], [-44, -40], [-34, -38], [-22, -20], [-16, 0]])], on: (T, m) => { T.curve([[-52, -40], [-38, -48], [-26, -44]], 2.6, m.d); T.fill(cr([[-26, -58], [-18, -64], [-9, -58], [-18, -52]]), "#1a0e0a"); T.curve([[-36, -66], [-18, -70], [0, -62]], 3.2, m.d); for (let i = 0; i < 3; i++) T.curve([[4 + i * 5, -56 + i * 12], [12 + i * 4, -44 + i * 11], [6 + i * 4, -32 + i * 10]], 2.1, m.d); } },
  bud: { p: [cr(mir([[0, -80, 1], [9, -62], [27, -44], [31, -22], [22, -6], [34, 6, 1], [12, 2], [0, 4]]))], on: (T, m) => { T.curve([[0, -76], [-6, -44], [0, -10]], 2.6, m.d); T.curve([[2, -74], [20, -44], [14, -10]], 2.4, m.d); T.curve([[-2, -74], [-22, -40], [-14, -8]], 2.4, m.d); } },
  wolf: { p: [cr(mir([[0, -74], [10, -72], [15, -54], [30, -38], [42, -6, 1], [24, -14], [13, 2], [0, 2]]))], on: (T, m) => { for (const s of [-1, 1]) { T.fill(cr([[s * 8, -38], [s * 15, -40], [s * 20, -34], [s * 12, -33]]), "#0d0a10"); T.curve([[s * 34, -10], [s * 24, -26], [s * 8, -30]], 2.2, m.d); } T.fill(cr([[-7, -70], [7, -70], [4, -60], [-4, -60]]), m.d); T.curve([[0, -60], [0, -40], [0, -14]], 2.2, m.d); } },
  crescent: { p: [cr([[-13, 0, 1], [-14, -18], [-34, -28], [-48, -54], [-46, -84, 1], [-32, -56], [-14, -44], [0, -42], [14, -44], [32, -56], [46, -84, 1], [48, -54], [34, -28], [14, -18], [13, 0, 1]])], gem: [0, -28, 7] },
  star: { p: [cr(spikes(0, -44, 46, 0.46, 6))], gem: [0, -44, 9] },
  crown: { p: [cr(mir([[0, -72, 1], [9, -44], [26, -76, 1], [27, -42], [46, -62, 1], [36, -22], [24, 0], [0, 2]]))], on: (T, m) => { T.curve([[-32, -20], [0, -13], [32, -20]], 3, m.d); T.curve([[-30, -28], [0, -21], [30, -28]], 2, m.d); }, gem: [0, -30, 6] },
  lobes: { p: [cr([[-18, 2, 1], [-44, -4], [-54, -22], [-42, -38], [-30, -38], [-24, -58], [0, -68], [24, -58], [30, -38], [42, -38], [54, -22], [44, -4], [18, 2, 1]])], on: (T, m) => { T.curve([[-28, -40], [-20, -20], [-22, 0]], 3, m.d); T.curve([[28, -40], [20, -20], [22, 0]], 3, m.d); T.curve([[-48, -6], [0, 0], [48, -6]], 3.4, m.d); } },
  orb: { p: [ring(0, -36, 34), cr([[-6, -68, 1], [6, -68, 1], [6, -78, 1], [17, -78, 1], [17, -89, 1], [6, -89, 1], [6, -101, 1], [-6, -101, 1], [-6, -89, 1], [-17, -89, 1], [-17, -78, 1], [-6, -78, 1]], true, 3)], on: (T, m) => { T.curve([[-34, -38], [0, -29], [34, -38]], 5, m.d); T.curve([[-34, -41], [0, -33], [34, -41]], 2, m.h); T.curve([[0, -70], [5, -52], [4, -34]], 4, m.d); }, gem: [0, -31, 6] },
  facet: { p: [[[0, -84], [24, -52], [20, -14], [9, 0], [-9, 0], [-20, -14], [-24, -52]]], on: (T, m) => { T.curve([[0, -82], [0, -44], [0, -4]], 2.8, m.d); T.curve([[-23, -50], [0, -42], [23, -50]], 2.6, m.d); } },
  knob: { p: [cr(mir([[0, -40], [18, -36], [26, -20], [18, -4], [0, 0]]))] }
};

/* ================= guards, about y=0, the blade towards +y ================= */
const GUARD = {
  cross: { p: [cr([[-122, -13, 1], [-60, -10], [0, -13], [60, -10], [122, -14, 1], [126, 0], [122, 14, 1], [60, 11], [0, 14], [-60, 11], [-122, 13, 1], [-126, 0]])] },
  knob: { p: [cr([[-124, -8], [0, -11], [124, -8], [140, -17], [154, -6], [154, 6], [140, 17], [124, 8], [0, 12], [-124, 8], [-140, 17], [-154, 6], [-154, -6], [-140, -17]])] },
  short: { p: [cr([[-78, -14, 1], [-40, -17], [0, -14], [40, -17], [78, -14, 1], [88, 2], [74, 20, 1], [0, 18], [-74, 20, 1], [-88, 2]])] },
  down: { p: [cr(mir([[0, -15], [52, -16], [92, -4], [126, 34, 1], [106, 34], [72, 16], [34, 15], [0, 18]]))] },
  up: { p: [cr(mir([[0, -16], [46, -13], [88, -24], [122, -62, 1], [120, -28], [92, 2], [46, 14], [0, 16]]))] },
  flame: { p: [cr(mir([[0, -16], [44, -18], [78, -36], [104, -74, 1], [104, -38], [92, -14], [122, -32, 1], [118, -2], [92, 20], [66, 24], [92, 38, 1], [62, 40], [32, 24], [0, 22]]))], on: (T, m) => { for (const s of [-1, 1]) { T.curve([[s * 24, 0], [s * 62, -10], [s * 98, -58]], 4, m.d); T.curve([[s * 34, 10], [s * 80, 6], [s * 114, -20]], 4, m.d); } } },
  wave: { p: [cr(mir([[0, -15], [40, -18], [76, -8], [102, -16], [118, -38], [108, -54], [94, -50], [90, -38, 1], [84, -58], [106, -74], [132, -58], [136, -24], [112, 10], [76, 18], [38, 12], [0, 18]]))], on: (T, m) => { for (const s of [-1, 1]) T.curve([[s * 8, 4], [s * 60, 4], [s * 106, 0], [s * 126, -34]], 3.4, m.d); } },
  frost: { p: [mir([[0, -18], [36, -14], [58, -34], [66, -12], [92, -28], [98, -8], [134, -4], [98, 8], [92, 30], [66, 14], [56, 46], [38, 16], [0, 20]])], on: (T, m) => { for (const s of [-1, 1]) T.curve([[s * 10, 1], [s * 70, 0], [s * 126, -3]], 3, m.d); } },
  sun: { p: [cr(mir([[0, -18], [40, -16], [92, -14, 1], [116, 6, 1], [84, 14], [100, 44, 1], [66, 28], [62, 62, 1], [36, 34], [22, 58, 1], [10, 32], [0, 34]]))], on: (T, m) => { T.curve([[-60, 10], [-30, 24], [0, 28], [30, 24], [60, 10]], 3.4, m.d); T.curve([[-96, -6], [0, -9], [96, -6]], 3, m.d); } },
  wings: { p: [cr(mir([[0, -18], [48, -22], [90, -10], [112, 18], [110, 86, 1], [96, 54], [92, 74, 1], [78, 46], [72, 62, 1], [58, 36], [50, 48, 1], [36, 24], [0, 24]]))], on: (T, m) => { for (const s of [-1, 1]) for (const [x, y] of [[104, 70], [87, 60], [68, 50]]) T.curve([[s * (x - 22), 4], [s * (x - 6), 26], [s * x, y]], 2.6, m.d); } },
  thorn: { p: [cr(mir([[0, -12], [28, -13], [42, -38, 1], [48, -12], [76, -12], [96, -40, 1], [94, -10], [132, -22, 1], [102, 8], [84, 12], [72, 34, 1], [64, 13], [34, 13], [22, 36, 1], [16, 14], [0, 15]]))], on: (T, m) => { for (const s of [-1, 1]) T.curve([[s * 4, 2], [s * 50, 0], [s * 98, -4], [s * 124, -18]], 2.8, m.d); } },
  crescent: { p: [cr(mir([[0, -14], [44, -12], [84, 2], [112, 32], [120, 72, 1], [92, 42], [62, 24], [30, 17], [0, 18]]))] },
  swept: { p: [cr([[-10, -16], [-52, -22], [-92, -44], [-124, -46], [-134, -30], [-116, -22], [-84, -10], [-48, 10], [0, 17], [48, 20], [88, 42], [120, 48], [134, 32], [118, 22], [84, 8], [50, -12]])] },
  // the great blades' own
  block: { p: [cr([[-96, -20, 1], [96, -20, 1], [104, 0], [96, 22, 1], [-96, 22, 1], [-104, 0]], true, 4)], on: (T, m) => { for (const x of [-76, -52, 52, 76]) T.curve([[x, -18], [x + 3, 0], [x, 20]], 3.4, m.d); for (const s of [-1, 1]) T.curve([[s * 34, -10], [s * 18, 8], [s * 2, -10], [-s * 14, 8]], 3, m.d); } },
  crownpoints: { p: [cr(mir([[0, -18], [60, -20], [118, -14, 1], [126, 74, 1], [104, 24], [88, 62, 1], [72, 20], [52, 72, 1], [36, 26], [0, 26]]))], on: (T, m) => { T.curve([[-112, 4], [0, 8], [112, 4]], 3, m.d); T.curve([[-112, -8], [0, -9], [112, -8]], 2, m.h); }, gems: [[-74, -2, 7], [74, -2, 7]] },
  ridge: { p: [[[-128, -12], [128, -12], [130, 6], [112, 22], [100, 14], [84, 48], [72, 26], [60, 40], [44, 12], [0, 20], [-34, 14], [-50, 36], [-60, 22], [-80, 66], [-96, 28], [-106, 36], [-130, 6]]], on: (T, m) => { for (const [x, y] of [[84, 48], [60, 40], [-50, 36], [-80, 66]]) { T.fill([[x, y + 2], [x + 11, y - 22], [x + 2, y - 17], [x - 5, y - 24], [x - 10, y - 18]], "#e8edf0"); T.curve([[x, y], [x + 4, y - 26], [x - 2, 2]], 2.4, m.d); } } },
  sliver: { p: [cr([[-40, -7, 1], [40, -7, 1], [44, 0], [40, 8, 1], [-40, 8, 1], [-44, 0]], true, 4)] },
  tide: { p: [cr(mir([[0, -15], [40, -18], [72, -30], [98, -58], [92, -76], [112, -78], [122, -52], [104, -18], [70, 6], [34, 16], [0, 18]]))], on: (T, m) => { for (const s of [-1, 1]) { T.curve([[s * 6, 4], [s * 60, -6], [s * 108, -48]], 3, m.d); T.curve([[s * 14, -8], [s * 60, -18], [s * 100, -56]], 2, m.h); } } }
};

/* ================= what's cut into the steel near the guard ================= */
const carve = (T, mk, y, c, r, w = 2.6) => {
  const line = (P, q = w) => T.curve(P, q, c, { a0: 0.5, a1: 0.4, al: 0.95 });
  if (mk === "rune") for (let i = 0; i < 6; i++) { const v = 1 + (r() * 14 | 0), Y = y + i * 27; line([[0, Y], [0.5, Y + 9], [0, Y + 18]]); if (v & 1) line([[0, Y + 1], [6, Y + 4], [9, Y + 8]]); if (v & 2) line([[0, Y + 9], [5, Y + 12], [9, Y + 17]]); if (v & 4) line([[0, Y + 7], [-5, Y + 4], [-8, Y]]); if (v & 8) line([[0, Y + 17], [-5, Y + 13], [-8, Y + 10]]); }
  else if (mk === "flame") { line([[0, y], [-7, y + 30], [6, y + 62], [-5, y + 100], [2, y + 150]], w * 1.3); line([[4, y + 14], [9, y + 40], [-3, y + 74], [5, y + 112]]); line([[-4, y + 24], [-10, y + 50], [0, y + 84]]); }
  else if (mk === "wave") for (const x of [-6, 5]) line(Array.from({ length: 13 }, (_, i) => [x + (i % 2 ? 5 : -5), y + i * 13]));
  else if (mk === "frost") for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const a = k * PI / 3 + 0.2, Y = y + 14 + i * 40, q = i % 2 ? 8 : 12; line([[-Math.cos(a) * q, Y - Math.sin(a) * q], [0, Y], [Math.cos(a) * q, Y + Math.sin(a) * q]], w * 0.85); }
  else if (mk === "feather") { line([[0, y], [2, y + 80], [0, y + 160]]); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) line([[0, y + 26 + i * 14], [s * 6, y + 14 + i * 14], [s * 11, y + 8 + i * 14]], w * 0.8); }
  else if (mk === "vine") { line(Array.from({ length: 9 }, (_, i) => [i % 2 ? 6 : -6, y + i * 19])); for (let i = 0; i < 7; i++) { const s = i % 2 ? -1 : 1, Y = y + 12 + i * 21; T.fill(cr([[s * 3, Y], [s * 9, Y - 6], [s * 15, Y - 2, 1], [s * 9, Y + 4]]), c); } }
  else if (mk === "stars") for (let i = 0; i < 5; i++) { const x = [0, 7, -6, 5, -4][i], Y = y + 10 + i * 34, q = i % 2 ? 7 : 11; T.fill(spikes(x, Y, q, 0.32, 4), c); }
};

/* ================= a blade ================= */
// sp: S half-widths along the length (or L and R for the two sides), st steel, rip folded pattern, fl grooves [x, half-width, from, to], mk what's cut in it, gild, on(T, f)
const blade = (T, sp) => {
  const { st } = sp, fL = sp.fL, fR = sp.fR, y0 = sp.y0, y1 = sp.y1, O = sp.O, wide = box([O]);
  const col = (f, s, a, b, k = 1) => side(f, a, b, s, k, 40);
  T.fill(O, st.s); T.within(O, () => {
    T.tone(col(fL, -1, y0, y1).concat([[0, y1], [0, y0]]), st.m, { dir: PI / 2, len: 46, w: 2.2, d: 5 }); T.streak([wide[0], y0, wide[2], y1], [st.d, st.l, st.s], { n: (y1 - y0) * 0.5, len: 80, w: 1.4, a: 0.28, j: 0.03 });
    // hard reflections, cut across the flats
    const n = Math.round((y1 - y0) / 95); for (let i = 0; i < n; i++) { const y = y0 + 40 + (i + T.r() * 0.7) * (y1 - y0 - 60) / n, h = T.rr(24, 90), s = i % 5 === 4 || i % 5 === 2 ? 1 : -1, w = (s < 0 ? fL : fR)(y) + 4; T.tone(s < 0 ? [[-w, y + 14], [-4, y - 5], [-4, y + h - 9], [-w, y + h + 15]] : [[4, y], [w, y - 16], [w, y + h - 20], [4, y + h]], s < 0 ? st.l : st.m, { dir: PI / 2, len: 46, w: 2.1, d: 3.4, a: s < 0 ? 0.95 : 0.65 }); }
    if (sp.rip) for (let k = 0; k < 11; k++) { const u = -0.84 + k * 0.168, ph = k * 0.6 + sp.ph; let y = y0 + T.rr(6, 40); while (y < y1 - 25) { const L = T.rr(80, 200), P = []; for (let v = y; v < Math.min(y + L, y1 - 14); v += 8) { const w = u < 0 ? fL(v) : fR(v); P.push([u * w + Math.sin(v / 25 + ph) * 3.6 * (w / 34) + Math.sin(v / 11.5 + ph * 2) * 1.6, v]); } if (P.length > 3) T.ink(P, k % 2 ? 2.4 : 1.8, k % 2 ? st.d : u < 0 ? st.h : st.l, { al: k % 2 ? 0.7 : 0.5, jit: 0.4 }); y += L + T.rr(6, 30); } }
    for (const [x, w, a, b, tip = 1] of sp.fl || []) { T.tone([[x - w, a], [x + w, a], [x + w * 0.7, b - 26 * tip], [x, b], [x - w * 0.7, b - 26 * tip]], st.d, { dir: PI / 2, len: 28, w: 1.7, d: 4 }); T.curve([[x + w * 0.9, a + 14], [x + w * 0.8, (a + b) / 2], [x + w * 0.6, b - 34]], 2.2, st.h, { al: 0.7 }); }
    if (sp.on) sp.on(T, st);
    if (sp.grind) { for (let i = 0; i < 40; i++) { const y = T.rr(y0 + 30, y1 - 40), s = T.r() < 0.5 ? -1 : 1, f = s < 0 ? fL : fR, X = s * T.rr(12, Math.max(13, f(y) - 6)); T.curve([[X - 5, y + 3], [X + 5, y - 3]], 1, i % 2 ? st.h : st.d, { al: 0.5 }); } const y = y0 + 66, x = -fL(y) * 0.52; T.edge(ring(x, y, 7, 8), 2.4, st.d, { min: 0.6 }); T.curve([[x, y - 6], [x, y + 6]], 2, st.d); }
    if (sp.mk) carve(T, sp.mk, y0 + (sp.mky || 40), sp.mkc || st.h, sp.r);
    // honed edges
    const E = (f, s, w, c) => T.tone(col(f, s, y0 + (sp.ric || 10), y1 - 1).concat(col(f, s, y0 + (sp.ric || 10), y1 - 12).map(p => [s < 0 ? Math.min(p[0] + w, 0) : Math.max(p[0] - w, 0), p[1]]).reverse()), c, { dir: PI / 2, len: 16, w: 1.2, d: 8 });
    E(fL, -1, sp.one ? 7.5 : 5, st.e); if (!sp.one) E(fR, 1, 3.6, st.e2);
    T.fill([[wide[0] - 9, y0 - 9], [wide[2] + 9, y0 - 9], [wide[2] + 9, y0 + 20], [0, y0 + 30], [wide[0] - 9, y0 + 26]], "rgba(20,12,24,.5)");
  });
  T.edge(O, 5.5, INK);
};

/* ================= what each kind is ================= */
const S = {
  long: { S: [[8, 39], [300, 34], [520, 28], [600, 18], [650, 0.4]], grip: 150, gw: 16, fl: [[0, 9, 16, 410]] },
  arming: { S: [[8, 45], [200, 40], [400, 32], [490, 20], [540, 0.4]], grip: 122, gw: 16, fl: [[0, 12, 16, 300]] },
  bastard: { S: [[8, 37], [300, 32], [560, 25], [670, 16], [730, 0.4]], grip: 214, gw: 16, fl: [[0, 7, 16, 330]], waist: 1 },
  great: { S: [[8, 34], [90, 33], [118, 45], [420, 39], [760, 30], [850, 19], [920, 0.4]], grip: 268, gw: 17, fl: [[0, 10, 16, 430]], lugs: 96, waist: 1 },
  dagger: { S: [[8, 27], [110, 24], [230, 15], [330, 0.4]], grip: 112, gw: 14, fl: [[0, 5, 14, 170]], gk: 0.62 },
  falchion: { L: [[8, 32], [150, 36], [330, 52], [450, 62], [520, 48], [580, 0.4]], R: [[8, 24], [420, 23], [500, 14], [580, 0.4]], one: 1, grip: 130, gw: 16, fl: [[14, 5, 20, 400]], gk: 0.72 }
};
const GREAT = {
  greyveil: { S: [[8, 54], [260, 51], [560, 47], [680, 40], [732, 24], [752, 0.6]], grip: 232, gw: 21, guard: "block", pom: "lobes", waist: 1, m: "silver", g: "hide", st: { d: "#4a525c", s: "#7b858f", m: "#a2abb2", l: "#c9cfd1", h: "#eef0ec", e: "#fffdf6", e2: "#d2d5d4" }, fl: [[-20, 5, 20, 540], [0, 5, 20, 600], [20, 5, 20, 540]], rip: 1, turns: 9 },
  crownfire: { S: [[8, 34], [500, 32], [640, 28], [700, 18], [748, 0.4]], grip: 160, gw: 16, guard: "crownpoints", pom: "orb", m: "gold", g: "plum", wire: "#f0c352", rip: 1, st: { d: "#26222b", s: "#4a4650", m: "#76727a", l: "#aaa5a6", h: "#e4dccb", e: "#fffaf0", e2: "#b8aea4" },
    on: (T, st) => { T.tone([[-6, 14], [6, 14], [5, 560], [0, 600], [-5, 560]], st.d, { dir: PI / 2, len: 26, w: 1.7, d: 4 }); T.curve([[0, 30], [1, 300], [0, 570]], 5.4, "#cf9330", { a0: 1, a1: 0.05 }); T.curve([[-1.5, 34], [-0.6, 280], [-1, 520]], 1.8, "#fff0b0", { a0: 1, a1: 0.05 }); for (let i = 0; i < 9; i++) { const y = 70 + i * 52; T.fill(cr([[0, y - 13, 1], [8, y], [0, y + 13, 1], [-8, y]]), "#f0c352"); T.fill(cr([[-14, y + 20], [-9, y + 26], [-14, y + 32], [-19, y + 26]]), "#cf9330"); T.fill(cr([[14, y + 20], [19, y + 26], [14, y + 32], [9, y + 26]]), "#935a1e"); } } },
  highwatch: { S: [[8, 21], [120, 17], [620, 14.5], [860, 9], [980, 0.4]], grip: 168, gw: 14, guard: "ridge", pom: "facet", m: "steel", g: "dark", wire: "#aab2bc", rip: 1, st: { d: "#2c3340", s: "#515c6c", m: "#7f8c9b", l: "#b6c1ca", h: "#eef3f4", e: "#ffffff", e2: "#bcc4ca" }, fl: [[0, 3, 16, 780]] },
  riverglass: { S: [[8, 26], [200, 22], [420, 25], [600, 21], [760, 11], [840, 0.4]], grip: 146, gw: 14, guard: "tide", pom: "shell", m: "silver", g: "blue", st: { d: "#5a8494", s: "#86acb8", m: "#aecbd2", l: "#d4e6e8", h: "#f8fdfb", e: "#ffffff", e2: "#dcebec" }, mk: "wave" },
  saltgrief: { S: [[8, 46], [180, 41], [400, 38], [540, 30], [600, 0.6]], grip: 128, gw: 17, guard: "crescent", pom: "knob", m: "sea", g: "blue", st: { d: "#22373a", s: "#3f5a5c", m: "#66807e", l: "#94aaa4", h: "#cfdcd0", e: "#eef3e4", e2: "#8fa39c" }, notch: 1, on: (T, st) => { for (let i = 0; i < 70; i++) { const x = T.rr(-40, 40), y = T.rr(20, 560), q = T.rr(2, 6); T.fill(ring(x, y, q, 6, 0.8), i % 3 ? st.d : "#7fa394"); if (i % 3) T.curve([[x - q, y + q], [x, y + q * 1.2]], 1.4, st.h); } T.curve([[0, 30], [3, 240], [-2, 480]], 4, st.d); } },
  redthorn: { S: [[8, 27], [300, 24], [620, 19], [770, 11], [860, 0.4]], grip: 152, gw: 14, guard: "thorn", pom: "bud", m: "moss", g: "green", rip: 1, st: { d: "#3a1a20", s: "#5e3438", m: "#8c5c5a", l: "#bb8f86", h: "#eccdbd", e: "#fff0e4", e2: "#b99288" }, mk: "vine", mkc: "#7c1f2a", barbs: 1 },
  nameless: { S: [[8, 24], [140, 21], [380, 38], [500, 40], [610, 26], [700, 0.4]], grip: 176, gw: 14, guard: "sliver", pom: "knob", m: "black", g: "dark", st: { d: "#17151c", s: "#2e2b34", m: "#4d4954", l: "#767079", h: "#b0a8ab", e: "#e9e2d8", e2: "#8d868a" }, fl: [[0, 5, 16, 560]] },
  // the legends' own
  lastlight: { k: "great", guard: "sun", pom: "star", m: "pale", g: "white", tint: "#c8b888", mk: "stars", wire: "#e6cd86" }, palemercy: { k: "bastard", guard: "crescent", pom: "disc", m: "silver", g: "dark", st: { d: "#4c4e58", s: "#6c6e78", m: "#84868e", l: "#9c9da3", h: "#b8b8ba", e: "#d6d4d0", e2: "#96969a" } }
};
M.GREAT = GREAT;

const swordOf = f => {
  const N = GREAT[f.k] || {}, B = S[N.k || f.k] || (N.S ? {} : S.long), sty = M.STYLE[f.m] || M.STYLE.knight, r = K.rng((f.sd || 1) * 7919 + 13), plain = f.q === "common", pick = L => L[(r() * L.length) | 0];
  const D = { ...B, ...N }, S0 = D.S; let fL, fR, y0, y1; if (S0) { fL = fR = prof(S0); y0 = S0[0][0]; y1 = S0[S0.length - 1][0]; } else { fL = prof(D.L); fR = prof(D.R); y0 = D.L[0][0]; y1 = D.L[D.L.length - 1][0]; }
  let O = side(fL, y0, y1, -1).concat(side(fR, y0, y1, 1).reverse());
  if (D.notch) O = O.map((p, i) => i % 7 === 3 && p[1] > 90 && p[1] < 500 ? [p[0] * 0.87, p[1]] : p);
  if (D.barbs) { const L = []; for (let i = 0; i < O.length; i++) { L.push(O[i]); const p = O[i]; for (const [y, s] of [[60, 1], [104, -1], [150, 1]]) if (Math.sign(p[0]) === s && Math.abs(p[1] - y) < 7) L.push([p[0] + s * 15, p[1] - 13]); } O = L; }
  const tint = N.tint || sty.tint, base = f.q === "taint" ? STEEL.taint : N.st || (f.q === "star" ? STEEL.star : f.q === "master" ? STEEL.master : STEEL.common), st = f.q === "star" && !N.st ? Object.fromEntries(Object.entries(base).map(([k, c]) => [k, k === "e" ? c : mix(c, tint, 0.25)])) : base;
  const m = f.q === "taint" ? METAL.black : f.gd ? METAL.gold : METAL[N.m || (plain ? pick(["iron", "iron", "iron", "black", "brass"]) : sty.m)];
  const gk = D.gk || 1, guard = GUARD[N.guard || (plain ? pick(["cross", "down", "short", "knob", "cross"]) : sty.guard)], pom = POM[N.pom || (plain ? pick(["wheel", "disc", "knob", "facet"]) : sty.pom)], g = LEATHER[N.g || (plain ? pick(["brown", "brown", "dark", "green", "red", "hide"]) : sty.g)] || LEATHER.hide;
  const gl = -(D.grip + 14), gf = prof([[gl, D.gw - 2], [gl * 0.62, D.gw + 1], [gl * 0.3, D.gw + (D.waist ? -1 : 1)], [-10, D.gw - 2]]), sc = P => P.map(p => [p[0] * gk, p[1] * (gk < 1 ? 0.85 : 1), p[2]]);
  const GP = guard.p.map(sc), PP = pom.p.map(P => move(P, 0, gl + 2)), GR = body(gf, gl, -6, 1, 16), lug = D.lugs ? cr(mir([[0, D.lugs - 14], [30, D.lugs - 10], [66, D.lugs + 26, 1], [50, D.lugs + 26], [30, D.lugs + 18], [0, D.lugs + 20]])) : null;
  const polys = [O, ...GP, ...PP, GR, ...(lug ? [lug] : [])], bone = !plain && sty.g === "bone" && !N.g, wire = N.wire || (f.q === "common" ? null : f.q === "taint" ? "#8f7cb4" : m.l);
  return { polys, sheath: { fL, fR, y0, y1, m, g: LEATHER[g === LEATHER.white ? "brown" : Object.keys(LEATHER).find(k => LEATHER[k] === g) || "brown"] }, grip: [gl, -8, D.gw], mark: [-fL(y0 + 220) * 0.55, y0 + (D.lugs ? 230 : f.q === "common" ? 120 : 236)], mend: [58 * gk, 0, 15], steel: st, metal: m, draw: T => {
    blade(T, { fL, fR, y0, y1, O, st, rip: D.rip || f.q === "star" || f.q === "taint", ph: (f.sd || 0) % 7, fl: D.fl, on: D.on, one: D.one, grind: plain, ric: D.lugs ? D.lugs + 24 : 10, mk: N.S ? N.mk : N.mk || (plain ? "" : sty.mark), mky: D.lugs ? 150 : 44, mkc: N.mkc || (f.q === "master" ? mix(m.l, st.d, 0.15) : f.q === "taint" ? "#b9a2ea" : mix(st.h, sty.tint, 0.2)), r: K.rng((f.sd || 5) + 77) });
    if (lug) fit(T, lug, { d: st.d, s: st.s, m: st.m, l: st.l, h: st.h }, { w: 4 });
    if (bone) { T.fill(GR, METAL.bone.s); fit(T, GR, METAL.bone, { w: 4.5 }); for (let i = 1; i < 6; i++) T.curve([[-20, gl + i * (-gl) / 6 + 2], [0, gl + i * (-gl) / 6 - 3], [20, gl + i * (-gl) / 6 + 2]], 4, INK); }
    else A.grip(T, gf, gl, -6, { ...g, wire: f.w ? null : wire }, { turns: D.turns || Math.round(-gl / (plain ? 19 : 14)), sl: plain ? 13 : 9 });
    for (const y of [gl + 5, -17]) fit(T, cr([[-D.gw - 3, y - 6, 1], [D.gw + 3, y - 6, 1], [D.gw + 4, y + 6, 1], [-D.gw - 4, y + 6, 1]], true, 3), m, { w: 3, t: 4, shine: 0 });
    GP.forEach((P, i) => fit(T, P, m, { on: guard.on && !i ? () => { T.x.save(); T.x.scale(gk, gk < 1 ? 0.85 : 1); guard.on(T, m); T.x.restore(); } : plain ? b => { for (let k = 0; k < 14; k++) { const X = T.rr(b[0] + 6, b[2] - 6), Y = T.rr(b[1] + 4, b[3] - 4); T.curve([[X - 5, Y], [X, Y + 2.4], [X + 5, Y]], 1.7, k % 2 ? m.d : m.l, { al: 0.7 }); } } : null }));
    if (!plain && sty.gem && !N.guard) gemAt(T, 0, 1, 9 * gk, sty.gem, m); for (const q of guard.gems || []) gemAt(T, q[0], q[1], q[2], "#a02830", m);
    T.at(0, gl + 2, 0, 1, () => { pom.p.forEach((P, i) => fit(T, P, m, { on: pom.on && !i ? () => pom.on(T, m) : null })); if (pom.gem && !plain) gemAt(T, ...pom.gem, f.gd > 1 ? "#b3202c" : sty.gem, m); else if (f.gd > 1) gemAt(T, 0, -16, 10, "#b3202c", m); });
    if (f.gd > 1) for (const q of [-44, 0, 44]) gemAt(T, q * gk, 1, (q ? 6.5 : 10) * gk, "#b3202c", m);   // garnets
  } };
};

/* ================= hafted ================= */
const WOOD = { ash: { d: "#2f1c18", s: "#5d3b26", m: "#8a5d36", l: "#bd8b52", h: "#e6c088" }, dark: { d: "#1c1418", s: "#3a2a28", m: "#5e443a", l: "#8b6a56", h: "#c4a284" }, pale: { d: "#5a4a34", s: "#97835e", m: "#c4b088", l: "#e6d6b0", h: "#fffaea" } };
const haftOf = (a, b, w0, w1) => { const f = prof([[a, w0 * 0.8], [a + 16, w0 + 3], [a + 90, w0], [(a + b) / 2, w1], [b, w1]]); return { f, P: body(f, a, b, 1, 24) }; };
const haft = (T, H, a, b, w) => { T.fill(H.P, w.s); T.within(H.P, () => { T.tone(H.P.map(p => [p[0] * 0.95 - 6, p[1]]), w.m, { dir: PI / 2, len: 70, w: 2.2, d: 6 }); T.tone([[-H.f(0) * 0.8, a + 30], [-H.f(0) * 0.25, a + 30], [-H.f(0) * 0.25, b - 20], [-H.f(0) * 0.8, b]], w.l, { dir: PI / 2, len: 80, w: 1.8, d: 5 }); T.streak([-24, a, 24, b], [w.d, w.h, w.l], { n: (b - a) * 0.3, len: 100, w: 1.2, a: 0.35, j: 0.02 }); for (let y = a + 210; y < b - 80; y += 210) { T.curve([[-4, y - 26], [-1, y], [-4, y + 26]], 1.9, w.d); T.curve([[6, y - 22], [4, y], [6, y + 26]], 1.9, w.d); } }); T.edge(H.P, 4.6, INK); };
const HEAD = {
  axe: { a: -560, edge: [[-104, 150, 1], [-140, 124], [-168, 66], [-172, -10], [-150, -104, 1]], p: [cr([[22, 0, 1], [26, 34], [22, 68, 1], [-24, 66], [-58, 76], [-92, 116], [-112, 160, 1], [-160, 116], [-184, 40], [-180, -46], [-154, -118, 1], [-122, -66], [-84, -26], [-24, -4]])] },
  greataxe: { a: -760, edge: [[-92, 208, 1], [-138, 168], [-170, 80], [-170, -10], [-136, -116, 1]], p: [cr([[24, 0, 1], [28, 44], [24, 92, 1], [-20, 92], [-48, 104], [-72, 150], [-96, 218, 1], [-152, 168], [-184, 84], [-184, -10], [-140, -128, 1], [-108, -58], [-60, -12], [-20, 0]]), cr([[20, 26, 1], [56, 30], [128, 14, 1], [96, 50], [60, 66], [20, 68, 1]])] },
  hammer: { a: -640, p: [cr([[-26, 4, 1], [-58, 8], [-84, -8, 1], [-120, -12, 1], [-124, 36], [-120, 84, 1], [-84, 80, 1], [-58, 64], [-26, 68, 1], [26, 68, 1], [66, 62], [112, 34], [150, -14, 1], [98, 6], [62, 8], [26, 4, 1]], true, 6), cr(mir([[0, 142, 1], [11, 92], [15, 66], [0, 64]]))] },
  star: { a: -560, ball: [0, 62, 58], p: [spikes(0, 62, 104, 0.52, 10, PI / 2 + PI / 10).map(p => [p[0], p[1]])] },
  spear: { a: -860, S: [[-6, 11], [20, 15], [58, 42], [92, 45], [160, 31], [240, 13], [300, 0.4]], butt: 1 },
  lance: { a: -1080, S: [[-6, 11], [24, 14], [70, 27], [110, 26], [190, 12], [236, 0.4]], vam: -760 }
};
const haftedOf = f => {
  const zen = f.k === "sunder", kind = zen ? "spear" : f.k, H0 = HEAD[kind], plain = f.q === "common", sty = zen ? M.STYLE.sun : M.STYLE[f.m] || M.STYLE.knight, a = H0.a, thrust = !!H0.S, H = haftOf(a, thrust ? 6 : 100, thrust ? 10 : 15, thrust ? 10 : 16), wd = zen ? WOOD.pale : plain ? WOOD.ash : f.q === "taint" ? WOOD.dark : (f.sd || 0) % 2 ? WOOD.ash : WOOD.dark;
  const tint = zen ? "#d0b878" : sty.tint, b0 = f.q === "taint" ? STEEL.taint : f.q === "star" ? STEEL.star : plain ? STEEL.common : STEEL.master, st = f.q === "star" ? Object.fromEntries(Object.entries(b0).map(([k, c]) => [k, k === "e" ? c : mix(c, tint, zen ? 0.4 : 0.25)])) : b0, sm = { d: st.d, s: st.s, m: st.m, l: st.l, h: st.h }, m = f.q === "taint" ? METAL.black : zen ? METAL.gold : plain ? METAL.iron : METAL[sty.m], g = plain ? LEATHER.brown : LEATHER[zen ? "white" : sty.g] || LEATHER.hide;
  let heads, sf, sun = null; if (thrust) { const Z = zen ? [[-6, 12], [30, 14], [96, 30], [150, 34], [260, 22], [360, 10], [430, 0.4]] : H0.S; sf = prof(Z); const y1 = Z[Z.length - 1][0]; heads = [body(sf, -6, y1)]; if (zen) sun = cr(mir([[0, -34], [22, -40], [44, -70, 1], [46, -34], [84, -46, 1], [66, -14], [112, 0, 1], [68, 14], [90, 48, 1], [48, 36], [44, 76, 1], [22, 42], [0, 40]])); } else heads = H0.p;
  const butt = thrust ? body(prof([[a - 62, 0.4], [a - 24, 10], [a + 14, 12.5]]), a - 62, a + 14, 1, 14) : null, vam = H0.vam ? cr(mir([[0, H0.vam + 118], [15, H0.vam + 114], [34, H0.vam + 40], [66, H0.vam, 1], [40, H0.vam - 4], [0, H0.vam + 4]])) : null, top = thrust ? null : cr(mir([[0, 116], [13, 110], [18, 96], [18, 60], [0, 60]]));
  const polys = [H.P, ...heads, ...(H0.ball ? [ring(...H0.ball)] : []), ...(sun ? [sun] : []), ...(butt ? [butt] : []), ...(vam ? [vam] : []), ...(top && kind !== "star" ? [top] : [])], hold = thrust ? [[-560, -470], [-400, -310]] : kind === "greataxe" ? [[a + 40, a + 190], [a + 330, a + 440]] : [[a + 34, a + 180]];
  return { polys, spear: thrust ? { sf, y1: heads[0].reduce((q, p) => Math.max(q, p[1]), 0), m, g } : null, axe: H0.edge, grip: [hold[0][0], hold[0][1], thrust ? 12 : 18], mark: thrust ? [0, zen ? 110 : 96] : kind === "star" ? [0, -70] : [kind === "hammer" ? -100 : -104, kind === "hammer" ? 18 : 2], mend: [0, thrust ? -120 : -90, 15], haft: 1, steel: st, metal: m, draw: T => {
    haft(T, H, a, thrust ? 6 : 100, wd); for (const [y, z] of hold) A.grip(T, () => thrust ? 12.5 : H.f((y + z) / 2) + 2.5, y, z, { ...g, wire: plain ? null : m.l }, { turns: Math.round((z - y) / 13), sl: thrust ? 5 : 10 });
    if (butt) fit(T, butt, m, { w: 3.6 }); if (vam) fit(T, vam, m, { on: () => T.curve([[-40, H0.vam + 22], [0, H0.vam + 32], [40, H0.vam + 22]], 3, m.d) });
    const cut = () => { if (f.q === "star" || f.q === "taint") for (let i = 0; i < 9; i++) T.curve(Array.from({ length: 8 }, (_, k) => [-190 + k * 34 + T.rr(-4, 4), -90 + i * 34 + Math.sin(k * 1.1 + i) * 9 + (k - 4) * (k - 4) * 1.6]), 2.2, i % 2 ? st.d : st.h, { al: 0.55 }); };
    if (thrust) { // a leaf of steel with a ridge down it
      const P = heads[0], y1 = polys[1].reduce((q, p) => Math.max(q, p[1]), 0); if (sun) fit(T, sun, m, { on: () => { T.edge(ring(0, 0, 30), 4, m.d, { min: 0.4 }); for (let i = 0; i < 10; i++) { const q = i * PI / 5 + 0.3; T.curve([[Math.cos(q) * 34, Math.sin(q) * 34], [Math.cos(q) * 56, Math.sin(q) * 52]], 2.6, m.d); } } });
      T.fill(P, st.s); T.within(P, () => { T.tone([[-60, -10], [-1, -10], [-1, y1], [-60, y1]], st.l, { dir: PI / 2, len: 34, w: 1.8, d: 4 }); T.tone([[2, 40], [50, 60], [20, y1 * 0.7], [2, y1 * 0.9]], st.m, { dir: PI / 2, len: 28, w: 1.7, d: 4 }); T.streak([-46, -6, 46, y1], [st.d, st.h, st.s], { n: 150, len: 44, w: 1.1, a: 0.3, j: 0.04 }); if (f.q !== "common" && f.q !== "master") for (const u of [-0.7, -0.4, 0.4, 0.7]) T.ink(Array.from({ length: 24 }, (_, i) => { const v = 20 + i * (y1 - 40) / 24; return [u * sf(v) + Math.sin(v / 16 + u * 5) * 2.6, v]; }), 1.9, u < 0 ? st.m : st.h, { al: 0.6 }); T.curve([[0, 10], [0, y1 * 0.5], [0, y1 - 8]], 3.6, st.d); T.curve([[-3.4, 14], [-3.4, y1 * 0.5], [-2, y1 - 18]], 1.8, st.h); T.tone(side(sf, 34, y1 - 1, -1).concat(side(sf, 34, y1 - 8, -1).map(p => [Math.min(0, p[0] + 5), p[1]]).reverse()), st.e, { dir: PI / 2, len: 12, w: 1.1, d: 7 }); if (f.q === "master") carve(T, sty.mark, 40, m.l, K.rng((f.sd || 1) + 9), 2); }); T.edge(P, 5, INK);
      if (sun) { const q = ring(0, 0, 25); fit(T, q, m, { w: 4 }); gemAt(T, 0, 0, 10, "#e8a52c", m); } fit(T, cr([[-14, -66, 1], [14, -66, 1], [15, 14, 1], [-15, 14, 1]], true, 4), sun ? m : sm, { w: 3.8 }); if (sun) { fit(T, ring(0, 0, 24), m, { w: 4 }); gemAt(T, 0, 0, 10, "#e8a52c", m); } if (!plain) for (const y of [-58, 2]) if (!sun || y < 0) fit(T, cr([[-17, y - 5, 1], [17, y - 5, 1], [17, y + 5, 1], [-17, y + 5, 1]], true, 3), m, { w: 3, t: 3, shine: 0 });
    } else {
      if (kind !== "star") fit(T, top, sm, { w: 4 });
      if (H0.ball) { const [x, y, r] = H0.ball; for (let i = 0; i < 10; i++) { const q = PI / 2 + PI / 10 + i * PI / 5, P = [[x + Math.cos(q - 0.24) * r * 0.9, y + Math.sin(q - 0.24) * r * 0.9], [x + Math.cos(q) * 104, y + Math.sin(q) * 104], [x + Math.cos(q + 0.24) * r * 0.9, y + Math.sin(q + 0.24) * r * 0.9]]; T.fill(P, st.s); T.within(P, () => T.fill([P[0], P[1], [x, y]], st.h)); T.edge(P, 4, INK, { min: 0.4 }); }
        fit(T, ring(x, y, r), sm, { t: 13, w: 5.5, on: () => { cut(); for (const [u, v] of [[-22, -14], [14, -24], [22, 16], [-10, 22]]) { T.fill([[x + u - 9, y + v], [x + u, y + v - 11], [x + u + 9, y + v], [x + u, y + v + 9]], st.d); T.fill([[x + u - 9, y + v], [x + u, y + v - 11], [x + u, y + v]], st.h); } } }); fit(T, cr([[-19, -34, 1], [19, -34, 1], [22, 12, 1], [-22, 12, 1]], true, 4), plain ? sm : m, { w: 4 }); }
      else heads.forEach((P, i) => fit(T, P, sm, { t: 12, w: 5.6, dir: 0.4, on: i ? null : b => { cut(); if (H0.edge) { const E = cr(H0.edge, false, 10), q = E.map(p => [p[0] + 34, p[1] * 0.9 + 3]); T.tone(E.map(p => [p[0] - 30, p[1] * 1.15]).concat(q.slice().reverse()), st.l, { dir: PI / 2, len: 22, w: 2, d: 3.6 }); T.tone(E.map(p => [p[0] - 30, p[1] * 1.15]).concat(E.map(p => [p[0] + 9, p[1] * 0.97]).reverse()), st.e, { dir: PI / 2, len: 14, w: 1.6, d: 4 }); T.curve([[-26, -2], [-23, 32], [-26, 68]], 3.6, st.d); } else { T.curve([[-84, -8], [-82, 36], [-84, 80]], 4, st.d); T.curve([[-26, 4], [-24, 36], [-26, 68]], 3.4, st.d); T.curve([[26, 4], [24, 36], [26, 68]], 3.4, st.d); T.tone([[-126, -12], [-112, -12], [-112, 84], [-126, 84]], st.e, { dir: PI / 2, len: 10, w: 1.5, d: 4 }); } if (plain) for (let k = 0; k < 26; k++) { const X = T.rr(b[0] + 30, 20), Y = T.rr(-10, 80); T.curve([[X - 6, Y], [X, Y + 4], [X + 6, Y]], 2, k % 2 ? st.d : st.h, { al: 0.55 }); } else if (H0.edge) T.at(-64, 36, PI / 2, 0.6, () => carve(T, sty.mark === "rune" ? "rune" : sty.mark, -50, m.l, K.rng((f.sd || 1) + 9), 4)); } }));
      if (!plain) for (const y of [-20, -44]) fit(T, cr([[-20, y - 7, 1], [20, y - 7, 1], [20, y + 7, 1], [-20, y + 7, 1]], true, 3), m, { w: 3.4, t: 4 }); if (!plain && kind !== "star" && sty.gem) gemAt(T, 0, 34, 10, sty.gem, m); } } };
};

/* ================= what's been done to it since ================= */
// n marks of those who carried it, w a grip wrapped again, g a guard mended, d a grave
const wear = (T, B, f) => {
  if (f.w) { const [a, b, w] = B.grip, c = a + (b - a) * 0.3, d = a + (b - a) * 0.74; for (let y = c, i = 0; y < d; y += 7.5, i++) T.curve([[-w - 3, y + 4], [0, y], [w + 3, y - 3]], 7, i % 2 ? "#b9a271" : "#e2d0a0", { a0: 1, a1: 1 }); T.curve([[w - 2, d - 8], [w + 12, d + 6], [w + 7, d + 24]], 4, "#e2d0a0"); T.curve([[-w - 3, c - 3], [0, c - 6], [w + 3, c - 9]], 3, INK); T.curve([[-w - 3, d + 2], [0, d - 1], [w + 3, d - 4]], 3, INK); }
  if (f.g) { const [x, y, h] = B.mend, P = cr([[x - 17, y - h - 4, 1], [x + 15, y - h - 6, 1], [x + 17, y + h + 5, 1], [x - 15, y + h + 6, 1]], true, 3); fit(T, P, METAL[B.metal === METAL.iron || B.metal === METAL.black || B.metal === METAL.steel ? "brass" : "steel"], { w: 4, t: 4 }); for (const s of [-1, 1]) { T.fill(ring(x + s * 8, y + s * 6, 3.6, 8), INK); T.curve([[x + s * 8 - 2, y + s * 6 - 1], [x + s * 8 + 1, y + s * 6 - 3]], 1.8, "#fff6dc"); } }
  if (f.d) for (const Q of B.polys.slice(1)) { const b = box([Q]), n = Math.min(26, 6 + (b[2] - b[0]) * (Math.min(b[3], 40) - b[1]) / 700 | 0); T.within(Q, () => { for (let i = 0; i < n; i++) T.tone(ring(T.rr(b[0], b[2]), T.rr(b[1], Math.min(b[3], 40)), T.rr(5, 14), 7, 0.7), i % 3 ? "#38281e" : "#6d5338", { len: 9, w: 2, d: 3.5, a: 0.85 }); }); }
  if (f.n) f.n.forEach((h, i) => { const r = K.rng(h), [x, y0] = B.mark, y = y0 + i * 40, c = mix(B.steel.d, INK, 0.5), hi = B.steel.h, k = 11, v = h % 5, L = []; if (v === 0) L.push([[-k, k], [0, -k], [k, k]], [[-k * 0.5, 0], [k * 0.5, 0]]); else if (v === 1) L.push([[-k, -k], [k, k]], [[k, -k], [-k, k]]); else if (v === 2) L.push([[0, -k], [0, k]], [[-k * 0.8, -k * 0.2], [k * 0.8, -k * 0.2]]); else if (v === 3) L.push([[-k * 0.7, -k], [-k * 0.7, k], [k * 0.8, 0], [-k * 0.7, -k]]); else L.push([[0, -k], [k * 0.8, 0], [0, k], [-k * 0.8, 0], [0, -k]]); if (r() < 0.5) L.push([[-k * 0.4, k * 1.5], [k * 0.4, k * 1.5]]); for (const P of L) { const Q = P.length > 2 ? P : [P[0], [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], P[1]]; T.ink(Q.map(p => [x + p[0] + 1.5, y + p[1] + 1.5]), 5.4, hi, { a0: 1, a1: 1, al: 0.8 }); T.ink(Q.map(p => [x + p[0], y + p[1]]), 4.2, c, { a0: 1, a1: 1 }); } });
};

/* ================= any weapon, from its facts ================= */
// f: k kind or great blade, q common | master | star | taint, m style, sd a number from its name, gd gilded (2: and set with garnets), n w g d what's happened to it, a the arms on its shield
const EB = () => { const o = A.embertideOutline(); return [o, ...A.embertideHilt.map(h => h())]; }, KIT = {
  embertide: f => ({ polys: EB(), grip: [-172, -16, 18], mark: [-17, 150], mend: [74, 2, 15], steel: { d: "#191520", h: "#b9b0b4" }, metal: A.M.BRONZE, draw: T => A.embertide(T, { age: "new" }), kit: "embertide" }),
  mourncall: f => ({ polys: A.mourncallPolys(), shade: (T, a, b, o) => A.mourncallShade(T, a, b, o), grip: [-198, -16, 16], mark: [0, 548], mend: [58, -2, 17], steel: { d: "#0f0c15", h: "#a79fb8" }, metal: A.M.BLACK, draw: T => A.mourncall(T), sheath: { fL: A.MC, fR: A.MC, y0: 8, y1: 800, m: met("#120e18", "#26212f", "#443d52", "#7a7189", "#d6cede"), g: LEATHER.black } }),
  bow: f => ({ polys: [A.bowPoly()], grip: [-60, 60, 16], mark: [0, 0], mend: [118, 200, 14], steel: STEEL.common, metal: A.M.IRON, haft: 1, draw: T => A.bow(T) }) };
M.of = f => { const B = KIT[f.k] ? KIT[f.k](f) : HEAD[f.k] || f.k === "sunder" ? haftedOf(f) : swordOf(f); B.box = box(B.polys); return B; };
M.kinds = () => ["embertide", "greyveil", "crownfire", "highwatch", "mourncall", "sunder"]; M.old = () => ["riverglass", "saltgrief", "redthorn", "nameless"]; M.plain = () => [...Object.keys(S), ...Object.keys(HEAD), "bow"];
M.shade = (T, B, dx, dy, al, col = "#0c070e") => { if (B.shade) return B.shade(T, dx, dy, al); T.x.save(); T.x.translate(dx, dy); T.x.globalAlpha = al; const p = new Path2D(); for (const P of B.polys) { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } p.addPath(K.path(a < 0 ? P.slice().reverse() : P)); } T.x.fillStyle = col; T.x.fill(p); T.x.restore(); };
M.put = (T, f, B = M.of(f)) => { B.draw(T); wear(T, B, f); };

/* ================= heraldry: the game's own banners, painted ================= */
// a: { f field, c: [three colours], d, s, sw, r } as facts.js gives it
const HEATER = cr([[90, 92, 1], [300, 70], [510, 92, 1], [512, 300], [452, 470], [300, 610, 1], [148, 470], [88, 300]]), inX = x => 78 + x * 4.44, inY = y => 62 + y * 4.58, Q = L => L.map(p => [inX(p[0]), inY(p[1])]);
M.field = (T, a) => { const [c1, c2] = a.c, F = P => T.tone(Q(P), c2, { dir: 1.2, len: 34, w: 4, d: 4 }); T.fill(Q([[0, 0], [100, 0], [100, 120], [0, 120]]), a.f === "bordure" ? c2 : c1);
  if (a.f === "pale") F([[50, 0], [100, 0], [100, 120], [50, 120]]); else if (a.f === "fess") F([[0, 60], [100, 60], [100, 120], [0, 120]]); else if (a.f === "chevron") F([[0, 96], [50, 52], [100, 96], [100, 118], [50, 74], [0, 118]]); else if (a.f === "saltire") { F([[0, 0], [14, 0], [100, 106], [100, 120], [86, 120], [0, 14]]); F([[100, 0], [100, 14], [14, 120], [0, 120], [0, 106], [86, 0]]); } else if (a.f === "quarterly") { F([[50, 0], [100, 0], [100, 60], [50, 60]]); F([[0, 60], [50, 60], [50, 120], [0, 120]]); } else if (a.f === "bend") F([[0, 0], [22, 0], [100, 98], [100, 120], [78, 120], [0, 22]]); else if (a.f === "bordure") T.tone(HEATER.map(p => [300 + (p[0] - 300) * 0.78, 316 + (p[1] - 316) * 0.78]), c1, { dir: 1.2, len: 30, w: 4, d: 4 }); };
M.charge = (T, a) => { const c = a.c[2], x = T.x; T.at(inX(50), inY(58), 0, 1, () => { x.scale(4.44 * 0.74, 4.58 * 0.74); x.translate(-50, -58); for (const [dx, dy, col] of [[1.4, 1.8, "rgba(14,8,18,.55)"], [0, 0, c]]) { x.save(); x.translate(dx, dy); if (a.d) { x.fillStyle = col; x.fill(new Path2D(a.d), a.r || "nonzero"); } if (a.s) { x.strokeStyle = col; x.lineWidth = a.sw || 6; x.lineCap = x.lineJoin = "round"; x.stroke(new Path2D(a.s)); } x.restore(); }
    if (a.d) { const p = new Path2D(a.d); T.within(p, () => { T.tone([[70, 20], [100, 20], [100, 100], [30, 100], [56, 70]], mix(c, INK, 0.3), { dir: 1.1, len: 9, w: 1, d: 0.9, a: 0.8 }); T.streak([18, 18, 84, 94], [mix(c, "#ffffff", 0.45), mix(c, INK, 0.3)], { dir: 1.1, n: 90, len: 12, w: 0.7, a: 0.35, j: 0.2 }); }, a.r); x.strokeStyle = INK; x.lineWidth = 1.1; x.lineJoin = "round"; x.stroke(p); } }); };
M.shield = (T, a, worn) => { const I = q => HEATER.map(p => [300 + (p[0] - 300) * q, 320 + (p[1] - 320) * q]), f = I(0.92), rim = METAL.brass; T.fill(HEATER, rim.s); T.within(HEATER, () => { T.tone([[60, 60], [330, 60], [270, 620], [60, 620]], rim.m, { dir: PI / 2, len: 40, w: 4, d: 4 }); T.tone([[60, 60], [530, 60], [530, 84], [60, 96]], rim.l, { dir: 0, len: 40, w: 3, d: 4 }); });
  T.within(f, () => { M.field(T, a); T.streak([90, 70, 510, 610], ["#ffffff", "#140a18"], { dir: 1.3, n: 260, len: 70, w: 3, a: 0.13, j: 0.2 }); M.charge(T, a); if (worn) for (let i = 0; i < 6; i++) { const x = T.rr(130, 460), y = T.rr(110, 460); T.curve([[x, y], [x + T.rr(20, 50), y + T.rr(-24, 24)], [x + T.rr(60, 90), y + T.rr(-20, 20)]], 4.5, "#8b7a5e", { al: 0.8 }); } T.tone([[410, 60], [530, 60], [530, 620], [300, 620], [430, 380]], "#140a18", { dir: 1.2, len: 60, w: 5, d: 4, a: 0.28 }); T.tone([[90, 70], [230, 70], [130, 330], [80, 330]], "#ffe9c4", { dir: 1.2, len: 60, w: 5, d: 4, a: 0.13 }); });
  T.edge(f, 6, INK); T.edge(HEATER, 9, INK); for (let i = 0; i < 16; i++) { const p = HEATER[i * 5], q = [300 + (p[0] - 300) * 0.96, 320 + (p[1] - 320) * 0.96]; T.fill(ring(q[0], q[1], 6, 6), rim.l); T.curve([[q[0] - 3, q[1] - 2], [q[0] + 1, q[1] - 4]], 2.4, rim.h); } };
// nobody's shield: boards and an iron boss
M.boards = (T, sd = 1) => { const P = ring(300, 340, 250, 24), w = WOOD.dark, c = ["#5c2a2c", "#2f4256", "#3f4a30", "#6a5330"][sd % 4], i = METAL.iron; T.fill(P, w.s); T.within(P, () => { for (let k = 0; k < 7; k++) { const x = 60 + k * 72; T.tone([[x, 60], [x + 68, 60], [x + 68, 620], [x, 620]], mix(c, k % 2 ? "#ffffff" : INK, k % 2 ? 0.08 : 0.12), { dir: PI / 2, len: 60, w: 3, d: 6 }); T.curve([[x - 2, 80], [x, 340], [x - 2, 600]], 5, w.d); } T.streak([50, 90, 550, 590], [w.d, w.l], { n: 260, len: 90, w: 2.4, a: 0.3, j: 0.04 }); T.tone([[420, 60], [560, 60], [560, 620], [320, 620]], "#140a18", { dir: 1.3, len: 60, w: 5, d: 4, a: 0.3 }); }); T.edge(P, 22, i.s, { min: 1 }); T.edge(ring(298, 337, 249, 24), 6, i.l, { sh: [-0.6, -0.8], min: 0 }); T.edge(ring(300, 340, 262, 24), 6, INK, { min: 0.6 }); fit(T, ring(300, 340, 74), i, { t: 16, w: 7 }); fit(T, ring(300, 340, 40), i, { t: 10, w: 4 }); for (let k = 0; k < 8; k++) { const a = k * PI / 4 + 0.2; T.fill(ring(300 + Math.cos(a) * 58, 340 + Math.sin(a) * 58, 6, 6), i.h); } };

/* ================= the strip: the whole weapon, end to end, lying down ================= */
const GROUND = { flame: ["#2b1a22", "#3a222b"], crown: ["#2b1a22", "#3a222b"], raven: ["#3a3a4e", "#4b4b62"], nameless: ["#4a4a58", "#5b5b6a"], thorn: ["#262a26", "#343a32"], bone: ["#2a2022", "#382b2a"], sun: ["#262329", "#35302f"], star: ["#26243a", "#33304a"], wave: ["#1d2831", "#273742"], salt: ["#1d2831", "#273742"], frost: ["#23252d", "#30333d"], moon: ["#22232f", "#2f3140"], hawk: ["#262329", "#35302f"], wolf: ["#23252d", "#30333d"], knight: ["#24262a", "#33353a"] };
const OWN = { embertide: "flame", mourncall: "raven", greyveil: "wolf", crownfire: "star", highwatch: "wave", sunder: "sun", riverglass: "wave", saltgrief: "salt", redthorn: "thorn", nameless: "nameless" };
M.strip = (T, f, W, H, o = {}) => {
  const B = M.of(f), g = GROUND[OWN[f.k] || (f.q === "taint" ? "nameless" : f.q === "common" ? "knight" : f.m)] || GROUND.knight, x = T.x, R = [[0, 0], [W, 0], [W, H], [0, H]];
  if (!o.bare) { T.fill(R, g[0]); T.within(R, () => { T.tone(cr([[W * 0.1, H * 0.12], [W * 0.5, -H * 0.1], [W * 0.93, H * 0.1], [W * 0.88, H * 0.8], [W * 0.45, H * 1.05], [W * 0.08, H * 0.8]]), g[1], { dir: 0.05, len: W * 0.09, w: H * 0.03, d: H * 0.03 }); T.streak([0, 0, W, H], [g[0], g[1]], { dir: 0.04, n: 60, len: W * 0.2, w: H * 0.02, a: 0.35 }); }); }
  const sh = f.a ? H * 0.84 * 0.86 : 0, room = W - (sh ? sh + W * 0.02 : 0), b = B.box, L = b[3] - b[1], D = b[2] - b[0], k = Math.min(room * 0.93 / Math.max(L, f.k === "dagger" ? 700 : 0), H * 0.86 / D), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  const put = fn => { x.save(); x.translate(room / 2, H / 2); x.scale(k, k); x.rotate(-PI / 2); x.translate(-cx, -cy); fn(); x.restore(); };
  put(() => M.shade(T, B, -H * 0.045 / k, H * 0.022 / k, 0.55)); put(() => M.put(T, f, B));
  if (sh) T.at(W - sh * 0.56 - W * 0.012, H * 0.5, 0, H * 0.86 / 560, () => { x.translate(-300, -340); T.fill((f.a.f ? HEATER : ring(300, 340, 256)).map(p => [p[0] + 16, p[1] + 26]), "rgba(12,6,16,.55)"); if (f.a.f) M.shield(T, f.a, f.q === "common"); else M.boards(T, f.sd); });
};
BLP.P.art("weapon", (T, f, W, H, o) => M.strip(T, f, W, H, o));
// what the tests try: every great blade, every kind plain, and a few forged
BLP.P.kinds.weapon.samples = () => [...M.kinds(), ...M.old()].map(k => ({ k, q: "star" })).concat(M.plain().map((k, i) => ({ k, q: "common", m: "knight", sd: i + 3 })), Object.keys(M.STYLE).map((m, i) => ({ k: M.plain()[i % 11], q: ["star", "master", "taint"][i % 3], m, sd: i, w: 1, g: 1, d: 1, n: [3, 14, 15, 92] })), [{ k: "arming", q: "common", m: "knight", sd: 2, a: { f: "" } }]).map(f => ({ f, w: 720, h: 200 }));
BLP.P.art("arms", (T, f, W, H) => { const k = Math.min(W / 460, H / 570); T.at(W / 2, H / 2, 0, k, () => { T.x.translate(-300, -340); M.shield(T, f); }); });
BLP.P.kinds.arms.samples = () => ["plain", "pale", "chevron", "saltire", "quarterly", "bordure", "bend", "fess"].map(f => ({ f: { f, c: ["#8e1f2c", "#d8c48a", "#f0d890"], d: "M50 30 L57 50 L78 50 L61 62 L67 83 L50 70 L33 83 L39 62 L22 50 L43 50Z" }, w: 192, h: 230 }));
})(window);
