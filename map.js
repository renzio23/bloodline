/* Bloodline drawings: the realm map and still battle diagrams, drawn in code (SVG). */
(function () {
"use strict";
const C = window.BLC, BL = window.BL;
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const YOU_FALLBACK = "#d8ac3c";
function youColor(s) {
  const b = s.house ? s.house.sigil : s.company ? s.company.banner : null;
  const hex = b && C.TINCTURES[b.c1] ? C.TINCTURES[b.c1].hex : YOU_FALLBACK;
  // keep it visible on a dark map
  return ["#1c1a20", "#24508c", "#2f6b40", "#5c2c78"].includes(hex) ? (b && C.TINCTURES[b.c3] && b.c3 !== b.c1 ? C.TINCTURES[b.c3].hex : YOU_FALLBACK) : hex;
}
const colorOf = (s, liege) => liege === "you" ? youColor(s) : (C.HOUSES[liege] ? C.HOUSES[liege].color : "#666");

/* ---------- the realm ---------- */
function realm(s, sel) {
  const R = s.realm, you = youColor(s);
  const teeth = [[40, 70], [150, 62], [300, 55], [335, 80]];
  let peaks = "";
  for (let i = 0; i < teeth.length - 1; i++) {
    const [x1, y1] = teeth[i], [x2, y2] = teeth[i + 1], n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 11);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; peaks += `M${(x - 5).toFixed(1)},${(y + 1).toFixed(1)} L${x.toFixed(1)},${(y - 7).toFixed(1)} L${(x + 5).toFixed(1)},${(y + 1).toFixed(1)}`; }
  }
  const polys = Object.keys(C.PROVINCES).map(p => {
    const P = C.PROVINCES[p], own = BL.provOwner(s, p), col = colorOf(s, own), on = sel === p, mine = own === "you";
    return P.pts.split("|").map(pts => `<polygon points="${pts}" fill="${col}" fill-opacity="${on ? 0.62 : 0.4}" stroke="${on ? "#fff" : mine ? you : "#0b0a0d"}" stroke-width="${on ? 2.2 : mine ? 2 : 1.1}" stroke-linejoin="round" data-a="prov" data-id="${p}" style="cursor:pointer"/>`).join("");
  }).join("");
  const labels = Object.keys(C.PROVINCES).map(p => { const P = C.PROVINCES[p]; return `<text x="${P.lab[0]}" y="${P.lab[1]}" class="mlab" text-anchor="middle" pointer-events="none">${esc(P.short)}</text>`; }).join("");
  const marks = Object.keys(R.hold).map(id => {
    const H = C.HOLDINGS[id], r = R.hold[id], fallen = BL.isFallen && BL.isFallen(s, id), col = fallen ? "#5c636b" : colorOf(s, r.liege), mine = r.liege === "you";
    const stroke = mine ? "#fff" : "#0b0a0d", sw = mine ? 1.4 : 0.9;
    let m = H.kind === "city" ? `<circle cx="${H.x}" cy="${H.y}" r="5.2" fill="${col}" stroke="${stroke}" stroke-width="${sw}"/><circle cx="${H.x}" cy="${H.y}" r="2" fill="#0b0a0d"/>`
      : H.kind === "town" ? `<circle cx="${H.x}" cy="${H.y}" r="3.6" fill="${col}" stroke="${stroke}" stroke-width="${sw}"/>`
      : `<rect x="${H.x - (H.seat ? 4.5 : 3.4)}" y="${H.y - (H.seat ? 4.5 : 3.4)}" width="${H.seat ? 9 : 6.8}" height="${H.seat ? 9 : 6.8}" fill="${col}" stroke="${stroke}" stroke-width="${sw}"${H.seat ? ' rx="1"' : ""}/>`;
    if (r.trouble) m += `<text x="${H.x + 5}" y="${H.y - 3}" class="mwarn">!</text>`;
    if (R.threats.some(t => t.id === id) || (s.siege && s.siege.target === id)) m += `<circle cx="${H.x}" cy="${H.y}" r="8" fill="none" stroke="#ea6767" stroke-width="1.3" stroke-dasharray="2 2"/>`;
    if (fallen) m += `<circle cx="${H.x}" cy="${H.y}" r="7.5" fill="#9aa4ad" fill-opacity=".18" stroke="#9aa4ad" stroke-width=".8"/>`;
    if (r.fled) m += `<circle cx="${H.x - 5}" cy="${H.y - 5}" r="1.8" fill="#a796ff"/>`;
    const lab = sel && C.HOLDINGS[id].prov === sel ? `<text x="${H.x}" y="${H.y + 12}" class="mhold" text-anchor="middle">${esc(H.name.replace(/^the /, ""))}</text>` : "";
    return `<g data-a="prov" data-id="${H.prov}" style="cursor:pointer">${m}${lab}</g>`;
  }).join("");
  return `<svg class="realm-map" viewBox="0 0 360 440" role="img" aria-label="Map of Thalmere">
  <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff14" stroke-width="2"/></pattern>
  <radialGradient id="sea" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#16222d"/><stop offset="1" stop-color="#0b1117"/></radialGradient></defs>
  <rect width="360" height="440" fill="url(#sea)"/>
  <polygon points="${C.WILDS.pts}" fill="#2a2730"/><polygon points="${C.WILDS.pts}" fill="url(#hatch)"/>
  <text x="190" y="32" class="mwild" text-anchor="middle">Beyond the Teeth</text>
  ${s.dark && s.dark.come && !s.dark.broken ? `<text x="190" y="48" class="mwild" text-anchor="middle" fill="#b9c2ca">${esc(C.DARK_NAME.replace(/^the /, "The "))} ${s.dark.lost ? "holds the realm" : "comes south"}</text>` : ""}
  ${polys}
  <path d="${C.RIVER}" fill="none" stroke="#5f8fb4" stroke-width="2" stroke-linecap="round" opacity=".85" pointer-events="none"/>
  <path d="${peaks}" fill="#6f6875" stroke="#1a171d" stroke-width=".6" pointer-events="none"/>
  ${labels}${marks}
  <text x="352" y="434" class="mwild" text-anchor="end">Thalmere</text>
</svg>`;
}

/* ---------- still battle diagrams ---------- */
const FIELD = { plains: "#36442b", forest: "#28392a", hills: "#46412f", marsh: "#2c3934", ford: "#36442b", pass: "#3b3833", coast: "#3c4434" };
function terrainArt(t) {
  let a = "";
  if (t === "forest") for (let i = 0; i < 26; i++) { const x = (i * 53) % 340 + 10, y = (i * 37) % 70 + (i % 2 ? 8 : 128); a += `<circle cx="${x}" cy="${y}" r="${4 + (i % 3)}" fill="#1d2b1f"/>`; }
  if (t === "hills") for (let i = 0; i < 5; i++) a += `<path d="M0 ${30 + i * 34} Q90 ${14 + i * 34} 180 ${30 + i * 34} T360 ${30 + i * 34}" fill="none" stroke="#5a523b" stroke-width="1"/>`;
  if (t === "marsh") for (let i = 0; i < 40; i++) { const x = (i * 29) % 340 + 8, y = (i * 47) % 180 + 10; a += `<path d="M${x} ${y} l2 -6 M${x + 3} ${y} l0 -7 M${x + 6} ${y} l-2 -6" stroke="#4d6a55" stroke-width="1"/>`; }
  if (t === "ford") a += `<path d="M0 92 C90 84 270 108 360 98 L360 118 C270 126 90 104 0 112Z" fill="#355e7c" opacity=".8"/>`;
  if (t === "pass") a += `<path d="M0 0 H360 V54 C280 70 230 86 180 86 C130 86 80 70 0 54Z" fill="#2a2724"/><path d="M0 200 H360 V146 C280 130 230 114 180 114 C130 114 80 130 0 146Z" fill="#2a2724"/>`;
  if (t === "coast") a += `<path d="M300 0 C320 60 330 140 315 200 H360 V0Z" fill="#244a63"/>`;
  return a;
}
function blocks(units, per, side, tactic, terrain, col, ally) {
  // one block per `per` men (at least one per unit, at most 6)
  const B = [];
  for (const u of units) {
    if (u.hero) continue;
    const U = C.UNITS[u.type] || C.UNITS.infantry, n = Math.max(1, Math.min(6, Math.round((u.m0 || u.men) / per)));
    const frac = (u.m0 || u.men) ? u.men / (u.m0 || u.men) : 1;
    for (let i = 0; i < n; i++) B.push({ cls: U.cls, frac, ally: u.ally, host: u.type === "host" || u.type === "levy" });
  }
  const inf = B.filter(b => b.cls !== "cav"), cav = B.filter(b => b.cls === "cav");
  const out = [], top = side === "them", baseY = top ? 58 : 132, dir = top ? 1 : -1, narrow = terrain === "pass" && tactic === "pass";
  const row = (list, y, gap, cx = 180) => { const w = 22 + gap, x0 = cx - (list.length * w - gap) / 2; list.forEach((b, i) => out.push({ ...b, x: x0 + i * w, y })); };
  if (narrow) { const all = inf.concat(cav); for (let i = 0; i < all.length; i++) out.push({ ...all[i], x: 158 + (i % 2) * 24, y: baseY - dir * Math.floor(i / 2) * 15 * (top ? -1 : 1) }); }
  else if (tactic === "hammer") { row(inf, baseY, 4, 160); row(cav, baseY + dir * 16, 3, 290); }
  else if (tactic === "feigned") { row(cav, baseY + dir * 16, 4); row(inf, baseY - dir * 4, 4); }
  else if (tactic === "shieldwall") { row(inf, baseY, 0); row(cav, baseY - dir * 16, 4); }
  else { const all = inf.concat(cav); if (all.length > 9) { row(all.slice(0, 9), baseY, 4); row(all.slice(9), baseY - dir * 16, 4); } else row(all, baseY, 4); }
  return out.map(b => block(b, col, top));
}
function block(b, col, top) {
  const w = 22, h = 12, f = b.frac, fill = b.ally ? col + "bb" : col;
  const state = f >= 0.85 ? 0 : f >= 0.6 ? 1 : f >= 0.35 ? 2 : 3;
  const mark = b.cls === "cav" ? `<path d="M${b.x + 3} ${b.y + h - 2} L${b.x + w - 3} ${b.y + 2}" stroke="#0008" stroke-width="2"/>` : b.cls === "arch" ? `<circle cx="${b.x + 7}" cy="${b.y + 6}" r="1.3" fill="#0008"/><circle cx="${b.x + 11}" cy="${b.y + 6}" r="1.3" fill="#0008"/><circle cx="${b.x + 15}" cy="${b.y + 6}" r="1.3" fill="#0008"/>` : b.host ? `<line x1="${b.x + 4}" y1="${b.y + 6}" x2="${b.x + w - 4}" y2="${b.y + 6}" stroke="#0006" stroke-width="1.5"/>` : "";
  if (state === 3) { // scattered
    return [[2, 1], [10, 6], [16, 0], [5, 8]].map(([dx, dy]) => `<rect x="${b.x + dx}" y="${b.y + dy + (top ? -6 : 6)}" width="5" height="4" fill="${fill}" opacity=".55"/>`).join("");
  }
  const crack = state >= 1 ? `<path d="M${b.x + 9} ${b.y} l3 5 l-3 3 l4 4" stroke="#0b0a0d" stroke-width="1.3" fill="none"/>` : "";
  const broken = state === 2 ? `<path d="M${b.x + w - 6} ${b.y} L${b.x + w} ${b.y} L${b.x + w} ${b.y + 5}Z" fill="${FIELD.plains}"/><path d="M${b.x} ${b.y + h - 4} L${b.x} ${b.y + h} L${b.x + 5} ${b.y + h}Z" fill="${FIELD.plains}"/>` : "";
  return `<g opacity="${state === 2 ? 0.75 : 1}"><rect x="${b.x}" y="${b.y}" width="${w}" height="${h}" rx="1.5" fill="${fill}" stroke="#0b0a0d" stroke-width="1"/>${mark}${crack}${broken}</g>`;
}
function badge(x, y, txt, dead, col) {
  return `<g><circle cx="${x}" cy="${y}" r="8" fill="${dead ? "#1a171d" : col}" stroke="#efe8ef" stroke-width="1.2"/>${dead ? `<path d="M${x} ${y - 5} c-3.5 0 -5 2.6 -5 5 c0 2 1 3 2.2 3.5 l0 2 h5.6 l0 -2 c1.2 -.5 2.2 -1.5 2.2 -3.5 c0 -2.4 -1.5 -5 -5 -5z" fill="#e9dfc9"/><circle cx="${x - 2}" cy="${y}" r="1.2" fill="#1a171d"/><circle cx="${x + 2}" cy="${y}" r="1.2" fill="#1a171d"/>` : `<text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#0b0a0d">${esc(txt)}</text>`}</g>`;
}
// rec: { terrain, tYou, tThem, you:[units], them:[units], heroDown, champDead, result, yourColor }
function battle(rec, s) {
  const yc = s ? youColor(s) : YOU_FALLBACK, tc = "#b0384c";
  const tot = Math.max(1, ...[rec.you, rec.them].map(L => L.reduce((a, u) => a + (u.hero ? 0 : (u.m0 || u.men)), 0)));
  const per = Math.max(1, Math.ceil(tot / 9));
  const field = FIELD[rec.terrain] || FIELD.plains;
  const art = terrainArt(rec.terrain);
  const Y = blocks(rec.you, per, "you", rec.tYou, rec.terrain, yc), T = blocks(rec.them, per, "them", rec.tThem, rec.terrain, tc);
  const res = rec.result ? `<text x="352" y="194" text-anchor="end" class="bcap">${rec.result === "won" ? "Victory" : rec.result === "lost" ? "Defeat" : rec.result === "withdrew" ? "Retreat" : ""}</text>` : "";
  return `<svg class="battle-map" viewBox="0 0 360 200" role="img" aria-label="Battle diagram">
  <rect width="360" height="200" fill="${field}"/>${art}
  <text x="8" y="14" class="bcap">${esc(C.TACTICS[rec.tThem] ? C.TACTICS[rec.tThem].name : "")}</text>
  <text x="8" y="194" class="bcap">${esc(C.TACTICS[rec.tYou] ? C.TACTICS[rec.tYou].name : "")}</text>${res}
  ${T.join("")}${Y.join("")}
  ${badge(28, 40, "E", rec.champDead, tc)}${badge(28, 160, s ? s.hero.name.charAt(0) : "Y", rec.heroDown, yc)}
  <text x="44" y="43" class="bcap" font-size="9">1 block ≈ ${BL.fmt(per)} men</text>
</svg>`;
}
window.BLM = { realm, battle, youColor };
})();
