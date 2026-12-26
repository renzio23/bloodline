/* v7.9.2 (Renzio, 26 Dec 2026: "I can't find the castles on the realm map"): the places on the painted map, drawn crisp on top of the paint and not in it.
   Pale stone, a dark ink line, a dark roof, and the shield fixed to the foot of the wall with a bone or gold rim, so they show on any land in any season.
   Every glyph stands on y = 0 with x = 0 in the middle, in screen pixels at 2.4x; atlas.js scales it. Only ink, no paint: they cost the map next to nothing. */
(function (G) {
"use strict";
const K = G.BLK = {}, INK = "#17100f", n1 = n => +n.toFixed(1);
// stone in the light, stone in the shade, roof in the light, roof in the shade
const PAL = K.PAL = { mine: ["#fffaf0", "#d3bf9a", "#5d6f8f", "#36425c"], other: ["#efe6d3", "#b9a887", "#6b6470", "#433d49"], gone: ["#9aa0ac", "#646a78", "#454957", "#2d303c"] };
// how wide, and how tall, each kind stands
const BOX = K.BOX = { city: [50, 45], seat: [44, 40], castle: [33, 31], town: [32, 23], keep: [21, 24] };
const crown = (x0, x1, y, n, h) => { const w = (x1 - x0) / (n * 2 - 1); let d = `M${n1(x0)},${y + 1}`; for (let i = 0; i < n; i++) d += `V${n1(y - h)}h${n1(w)}V${n1(y)}${i < n - 1 ? `h${n1(w)}` : ""}`; return d + `V${y + 1}`; };
function glyph(kind, pal) {
  const [L, S, R, r] = PAL[pal]; const h = []; let bag = {};
  // everything in one row of buildings goes down as one shape a colour: a dozen paths for a castle, and not forty (tests/mapspeed.js)
  const ORDER = [L + "|1.7", S, L + "|1.4", R + "|1.7", R, r, INK], ink = (d, f, w = 1.7) => { bag[f + "|" + w] = (bag[f + "|" + w] || "") + d; }, flat = (d, f) => { bag[f] = (bag[f] || "") + d; }, row = () => { for (const k of ORDER) if (bag[k]) { const [f, w] = k.split("|"); h.push([new Path2D(bag[k]), f, +w || 0]); } bag = {}; };
  const tower = (x, y, w, t, roof) => { const a = x - w / 2, top = y - t, over = w * 0.14;
    if (roof) { ink(`M${n1(a)},${y}V${top}h${w}V${y}z`, L); flat(`M${n1(x + w * 0.1)},${y - 0.6}V${top}h${n1(w * 0.36)}V${y - 0.6}z`, S); ink(`M${n1(a - over)},${top}L${x},${n1(top - roof)}L${n1(x + w / 2 + over)},${top}z`, R); flat(`M${n1(x + 0.6)},${n1(top - roof + 3)}L${n1(x + w / 2 + over - 1.6)},${top - 0.8}H${n1(x + 0.6)}z`, r); }
    else { const d = crown(a - over, x + w / 2 + over, top, w > 10 ? 4 : 3, 3.2); ink(`${d}H${n1(x + w / 2)}V${y}H${n1(a)}V${top + 1}z`, L); flat(`M${n1(x + w * 0.1)},${y - 0.6}V${top + 1}h${n1(w * 0.36)}V${y - 0.6}z`, S); }
    if (t > 14) flat(`M${n1(x - w * 0.18)},${n1(top + 4.5)}h1.9v3.8h-1.9z`, INK); };
  const wall = (x0, x1, y, t, n) => { ink(`${crown(x0, x1, y - t, n, 2.8)}V${y}H${x0}z`, L); flat(`M${n1(x0 + (x1 - x0) * 0.62)},${y - 0.7}V${n1(y - t + 1)}H${x1 - 0.8}V${y - 0.7}z`, S); };
  const house = (x, y, w, t) => { ink(`M${n1(x - w / 2)},${y}V${y - t}L${x},${n1(y - t - w * 0.55)}L${n1(x + w / 2)},${y - t}V${y}z`, L, 1.4); flat(`M${x + 0.5},${n1(y - t - w * 0.55 + 1.2)}L${n1(x + w / 2 - 0.6)},${y - t}V${n1(y - t + 1.6)}H${x + 0.5}z`, R); };
  const gate = (x, y, w) => flat(`M${n1(x - w / 2)},${y}v${n1(-w * 0.8)}q0,${n1(-w * 0.6)} ${n1(w / 2)},${n1(-w * 0.6)}q${n1(w / 2)},0 ${n1(w / 2)},${n1(w * 0.6)}V${y}z`, INK);
  if (kind === "city") { tower(-13, -4, 8, 22, 10); tower(13, -4, 8, 22, 10); tower(0, -4, 13, 27, 13); row(); house(-7, -5, 9, 6); house(8, -5, 9, 6); row(); wall(-21, 21, 0, 11, 9); tower(-21, 0, 8, 16); tower(21, 0, 8, 16); }
  else if (kind === "seat") { tower(-9, -3, 8, 22, 9); tower(10, -3, 7, 18, 8); tower(1, -3, 13, 31); row(); wall(-17, 17, 0, 11, 7); tower(-17, 0, 9, 17); tower(17, 0, 9, 17); }
  else if (kind === "castle") { tower(1, -2, 11, 24); tower(9, -2, 6, 15, 7); row(); wall(-12, 12, 0, 8.5, 5); tower(-12.5, 0, 7.5, 14, 7); tower(12.5, 0, 7.5, 12); }
  else if (kind === "town") { house(-6, -4, 9, 7); house(6, -4, 9, 6); tower(0, -4, 6, 11, 7); row(); wall(-12, 12, 0, 7, 6); tower(-12.5, 0, 6.5, 11); tower(12.5, 0, 6.5, 11); gate(0, 0, 5); }
  else { tower(-1.5, 0, 12, 20); wall(3, 10, 0, 7.5, 2); gate(-3, 0, 4); }
  row(); return h;
}
const made = {};
K.kind = H => H.kind === "city" ? "city" : H.seat ? "seat" : H.kind === "castle" ? "castle" : H.kind === "town" ? "town" : "keep";
/* the shield at the foot of the wall: w wide, its top at y = 0. An outer dark edge, the rim, a hairline, then the colour or the arms */
const D = "M-5,-5H5V.8C5,3.8 2.7,5.6 0,6.5C-2.7,5.6 -5,3.8 -5,.8Z";
K.rims = { gold: "#ffcf5a", bone: "#f3e7c9", red: "#ff6f63", gone: "#a9b0bd" };
// a house's own arms on that shield, as ui.js's bannerSVG draws them: the field, then the charge
const PATHS = {}, path = d => PATHS[d] || (PATHS[d] = new Path2D(d)), FIELDS = { pale: "M50 0H100V120H50z", fess: "M0 60H100V120H0z", chevron: "M0 96L50 52L100 96V118L50 74L0 118z", saltire: "M0 0H14L100 106V120H86L0 14zM100 0V14L14 120H0V106L86 0z", quarterly: "M50 0H100V60H50zM0 60H50V120H0z", bend: "M0 0H22L100 98V120H78L0 22z" };
const coat = (x, b) => { const T = k => (G.BLC.TINCTURES[k] || G.BLC.TINCTURES.sable).hex, H = G.BLC.CHARGES[b.charge], c = T(b.c3); x.save(); x.clip(path(D)); x.translate(-5, -5); x.scale(10 / 90, 11.5 / 110); x.translate(-5, -5);
  x.fillStyle = T(b.field === "bordure" ? b.c2 : b.c1); x.fillRect(0, 0, 100, 120); if (b.field === "bordure") { x.save(); x.translate(50, 60); x.scale(0.8, 0.8); x.translate(-50, -60); x.fillStyle = T(b.c1); x.fill(path("M5 5H95V58C95 88 72 106 50 115C28 106 5 88 5 58Z")); x.restore(); } else if (FIELDS[b.field]) { x.fillStyle = T(b.c2); x.fill(path(FIELDS[b.field])); }
  if (H) { x.translate(50, 58); x.scale(0.8, 0.8); x.translate(-50, -58); if (H.d) { x.fillStyle = c; x.fill(path(H.d), H.rule || "nonzero"); } if (H.s) { x.strokeStyle = c; x.lineWidth = H.sw || 6; x.stroke(path(H.s)); } } x.restore(); };
// crossed swords, over a place at war with you
K.swords = `<g id="kx">${[[INK, 5], ["#ff8478", 2.2]].map(([c, w]) => `<path d="M-5,-5l10,10m0,-10l-10,10" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join("")}</g>`;
/* the castle, its pennant and the rim of its shield are one small picture a place, kept from one look at the page to the next: a page full of ink lines
   took the map a third longer to draw (tests/mapspeed.js). p: { id, kind, pal, k, foot, sy, sw, rim, own, tall, lean, dim } in pixels, x and y from the map's corner */
const PICS = new Map(); K.made = 0;
// a phone that was elsewhere for a while may have thrown the little pictures away
K.check = blank => { let n = 0; for (const [k, e] of [...PICS]) if (blank(e.c)) { PICS.delete(k); n++; } return n; };
const pen = (c, d, f, s, w) => { const p = typeof d === "string" ? path(d) : d; if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(p); } if (f) { c.fillStyle = f; c.fill(p); } };
K.picture = p => {
  const R = Math.min(3, G.devicePixelRatio || 1), box = p.kind ? BOX[p.kind] : [30, 0], w = Math.ceil(Math.max(box[0] * p.k + 8, p.sw + 10, p.lean * 2 + 40)), up = Math.ceil(p.tall + 20 * Math.max(1, p.k)), h = up + Math.ceil(p.sy - p.foot + p.sw * 0.65 + 6), L = Math.floor(p.x - w / 2), T = Math.floor(p.foot - up), dx = p.x - L, dy = p.foot - T;
  const key = [R, p.kind, p.pal, p.k, p.sw, p.rim, p.fill, p.coat ? Object.values(p.coat).join() : "", p.own, p.lean, dx.toFixed(2), dy.toFixed(2), (p.sy - p.foot).toFixed(2), p.tall].join("|"); let e = PICS.get(p.id); if (!e || e.key !== key) {
    const c = e ? e.c : document.createElement("canvas"); c.width = w * R; c.height = h * R; const x = c.getContext("2d"); if (!x) return null; x.lineJoin = x.lineCap = "round"; x.scale(R, R); x.translate(dx, dy); K.made++;
    if (p.kind) { x.save(); x.globalAlpha = 0.34; x.fillStyle = INK; x.beginPath(); x.ellipse(0, 1, box[0] * p.k * 0.56, box[0] * p.k * 0.15, 0, 0, 7); x.fill(); x.globalAlpha = 1; x.scale(p.k, p.k); const m = p.kind + "-" + p.pal; for (const [d, f, s] of made[m] || (made[m] = glyph(p.kind, p.pal))) { pen(x, d, f); if (s) pen(x, d, 0, INK, s); } x.restore(); }
    // a pennant from the highest tower: long and split for your own, short for a lord sworn to you
    if (p.own) { x.save(); x.translate(-p.lean, -p.tall); const q = p.kind ? p.k : 1.2; x.scale(q, q); if (p.own === "mine") { pen(x, "M0,2V-12", 0, INK, 2.4); pen(x, "M0,-12h13l-3.6,3.6l3.6,3.6h-13z", "#ffd257", INK, 3); } else { pen(x, "M0,2V-9", 0, INK, 2.2); pen(x, "M0,-9.4l8,3l-8,3z", "#ffd257", INK, 2.8); } x.restore(); }
    x.save(); x.translate(0, p.sy - p.foot); x.scale(p.sw / 10, p.sw / 10); pen(x, D, INK, INK, 4.2); pen(x, D, K.rims[p.rim], K.rims[p.rim], 2.2); pen(x, D, p.fill); if (p.coat) coat(x, p.coat); pen(x, D, 0, INK, 0.7); x.restore();
    PICS.set(p.id, e = { key, c }); c.dataset.id = p.id; c.dataset.flag = p.own; c.dataset.rim = p.rim; { const q = p.kind ? p.k : 1.2, h = p.own === "mine" ? 12 : 9.4, n = p.own === "mine" ? 13 : 8; if (p.own) c.dataset.pennant = [dx - p.lean, dy - p.tall - h * q, n * q, 7 * q].map(v => v.toFixed(1)).join(); else delete c.dataset.pennant; } c.dataset.shield = [dx - p.sw / 2, dy + p.sy - p.foot - p.sw / 2, p.sw, p.sw * 1.15].map(n => n.toFixed(1)).join(); }
  /* v7.11.0 (Renzio's iPhone: "every castle has slid up and left; the painting stays right"): where it stands is a share of the map, like the painting, and never
     a count of pixels, so whatever size the map becomes they're still together. Only the last little step to its corner is in pixels */
  e.c.style.cssText = `position:absolute;left:calc(${(p.fx * 100).toFixed(4)}% - ${dx.toFixed(2)}px);top:calc(${(p.fy * 100).toFixed(4)}% - ${dy.toFixed(2)}px);width:${w}px;height:${h}px${p.dim ? ";opacity:.34" : ""}`; return e.c; };
})(window);
