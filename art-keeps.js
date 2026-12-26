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
  const [L, S, R, r] = PAL[pal]; let h = "";
  const ink = (d, f, w = 1.7) => { h += `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`; }, flat = (d, f) => { h += `<path d="${d}" fill="${f}"/>`; };
  const tower = (x, y, w, t, roof) => { const a = x - w / 2, top = y - t, over = w * 0.14;
    if (roof) { ink(`M${n1(a)},${y}V${top}h${w}V${y}z`, L); flat(`M${n1(x + w * 0.1)},${y - 0.6}V${top}h${n1(w * 0.36)}V${y - 0.6}z`, S); ink(`M${n1(a - over)},${top}L${x},${n1(top - roof)}L${n1(x + w / 2 + over)},${top}z`, R); flat(`M${n1(x + 0.6)},${n1(top - roof + 3)}L${n1(x + w / 2 + over - 1.6)},${top - 0.8}H${n1(x + 0.6)}z`, r); }
    else { const d = crown(a - over, x + w / 2 + over, top, w > 10 ? 4 : 3, 3.2); ink(`${d}H${n1(x + w / 2)}V${y}H${n1(a)}V${top + 1}z`, L); flat(`M${n1(x + w * 0.1)},${y - 0.6}V${top + 1}h${n1(w * 0.36)}V${y - 0.6}z`, S); }
    if (t > 14) flat(`M${n1(x - w * 0.18)},${n1(top + 4.5)}h1.9v3.8h-1.9z`, INK); };
  const wall = (x0, x1, y, t, n) => { ink(`${crown(x0, x1, y - t, n, 2.8)}V${y}H${x0}z`, L); flat(`M${n1(x0 + (x1 - x0) * 0.62)},${y - 0.7}V${n1(y - t + 1)}H${x1 - 0.8}V${y - 0.7}z`, S); };
  const house = (x, y, w, t) => { ink(`M${n1(x - w / 2)},${y}V${y - t}L${x},${n1(y - t - w * 0.55)}L${n1(x + w / 2)},${y - t}V${y}z`, L, 1.4); flat(`M${x + 0.5},${n1(y - t - w * 0.55 + 1.2)}L${n1(x + w / 2 - 0.6)},${y - t}V${n1(y - t + 1.6)}H${x + 0.5}z`, R); };
  const gate = (x, y, w) => flat(`M${n1(x - w / 2)},${y}v${n1(-w * 0.8)}q0,${n1(-w * 0.6)} ${n1(w / 2)},${n1(-w * 0.6)}q${n1(w / 2)},0 ${n1(w / 2)},${n1(w * 0.6)}V${y}z`, INK);
  if (kind === "city") { tower(-13, -4, 8, 22, 10); tower(13, -4, 8, 22, 10); tower(0, -4, 13, 27, 13); house(-7, -5, 9, 6); house(8, -5, 9, 6); wall(-21, 21, 0, 11, 9); tower(-21, 0, 8, 16); tower(21, 0, 8, 16); }
  else if (kind === "seat") { tower(-9, -3, 8, 22, 9); tower(10, -3, 7, 18, 8); tower(1, -3, 13, 31); wall(-17, 17, 0, 11, 7); tower(-17, 0, 9, 17); tower(17, 0, 9, 17); }
  else if (kind === "castle") { tower(1, -2, 11, 24); tower(9, -2, 6, 15, 7); wall(-12, 12, 0, 8.5, 5); tower(-12.5, 0, 7.5, 14, 7); tower(12.5, 0, 7.5, 12); }
  else if (kind === "town") { house(-6, -4, 9, 7); house(6, -4, 9, 6); tower(0, -4, 6, 11, 7); wall(-12, 12, 0, 7, 6); tower(-12.5, 0, 6.5, 11); tower(12.5, 0, 6.5, 11); gate(0, 0, 5); }
  else { tower(-1.5, 0, 12, 20); wall(3, 10, 0, 7.5, 2); gate(-3, 0, 4); }
  return h;
}
const made = {};
K.kind = H => H.kind === "city" ? "city" : H.seat ? "seat" : H.kind === "castle" ? "castle" : H.kind === "town" ? "town" : "keep";
/* the shield at the foot of the wall: w wide, its top at y = 0. An outer dark edge, the rim, a hairline, then the colour or the arms */
const D = "M-5,-5H5V.8C5,3.8 2.7,5.6 0,6.5C-2.7,5.6 -5,3.8 -5,.8Z";
K.rims = { gold: "#ffcf5a", bone: "#f3e7c9", red: "#ff6f63", gone: "#a9b0bd" };
const FRAME = Object.entries(K.rims).map(([k, c]) => `<g id="ks-${k}"><path d="${D}" fill="${INK}" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/><path d="${D}" fill="${c}" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/></g>`).join("");
K.shield = (x, y, w, fill, rim, arms, u) => `<g data-shield="1" transform="translate(${x} ${y}) scale(${+u(w / 10).toFixed(4)})"><use href="#ks-${rim}"/><path d="${D}" fill="${fill}" stroke="${INK}" stroke-width=".7"/>${arms ? `<use href="#${arms}"/>` : ""}</g>`;
// a house's own arms, laid in that shield. bannerSVG's drawing without its own gold edge
let count = 0; const arms = new Map(); K.arms = b => { const k = JSON.stringify(b); if (!arms.has(k)) { if (arms.size > 90) arms.clear(); arms.set(k, [`ka-${++count}`, G.bannerSVG ? G.bannerSVG(b, 10).replace(/<svg [^>]*>/, `<svg x="-5" y="-5" width="10" height="11.5" viewBox="5 5 90 110" preserveAspectRatio="none">`).replace(/<path d="[^"]*" fill="none" stroke="#d8ae68"[\s\S]*?<\/svg>/, "</svg>") : ""]); } return arms.get(k); };
// a pennant from the highest tower: long and split for your own, short for a lord sworn to you, two points of a sword for an enemy
const PENNANT = `<g id="kf-mine"><path d="M0,2V-12" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M0,-12h13l-3.6,3.6l3.6,3.6h-13z" fill="#ffd257" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/></g><g id="kf-sworn"><path d="M0,2V-9" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M0,-9.4l8,3l-8,3z" fill="#ffd257" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/></g>`;
const SWORDS = `<g id="kx">${[[INK, 5], ["#ff8478", 2.2]].map(([c, w]) => `<path d="M-5,-5l10,10m0,-10l-10,10" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join("")}</g>`;
// the drawings this map needs, once each; every place is a <use> of them
K.defs = (kinds, coats) => FRAME + PENNANT + SWORDS + kinds.map(k => { const [kind, pal] = k.split("-"); return `<g id="kp-${k}">${made[k] = made[k] || glyph(kind, pal)}</g>`; }).join("") + coats.map(([id, d]) => `<g id="${id}">${d}</g>`).join("");
})(window);
