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
  const pick = ["#1c1a20", "#24508c", "#2f6b40", "#5c2c78"].includes(hex) ? (b && C.TINCTURES[b.c3] && b.c3 !== b.c1 ? C.TINCTURES[b.c3].hex : YOU_FALLBACK) : hex;
  // v2.8.26 (polish): never a colour a great house already wears (a violet banner looked like House Vael's lands)
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = h => Object.values(C.HOUSES).every(H => { const a = rgb(h), c = rgb(H.color); return Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) > 45; });
  const own = b ? [b.c1, b.c3, b.c2].map(k => C.TINCTURES[k] && C.TINCTURES[k].hex).filter(h => h && !["#1c1a20", "#24508c", "#2f6b40", "#5c2c78"].includes(h)) : [];
  return [pick].concat(own, ["#e8e2d0", "#3fa7b5"]).find(h => /^#[0-9a-f]{6}$/i.test(h) && far(h)) || pick;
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
    // v1.8.30: a gold mine always shows a gold diamond; a selected province names each keep's source under it
    const src = BL.srcOf ? BL.srcOf(id) : C.HOLDING_RES[id];
    if (src === "gold") m += `<path d="M${H.x + 6},${H.y + 2} l2.6,2.6 l-2.6,2.6 l-2.6,-2.6 z" fill="#e8c35a" stroke="#0b0a0d" stroke-width=".6" pointer-events="none"/>`;
    const lab = sel && C.HOLDINGS[id].prov === sel ? `<text x="${H.x}" y="${H.y + 12}" class="mhold" text-anchor="middle">${esc(H.name.replace(/^the /, ""))}</text><text x="${H.x}" y="${H.y + 19}" class="msrc" text-anchor="middle" data-msrc="${src}">${esc((C.RESOURCES[src] || { name: src }).name)}</text>` : "";
    return `<g data-a="keep" data-id="${id}" style="cursor:pointer">${m}${lab}</g>`;   // v1.8.20: a keep opens its own page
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
const FIELD = { hollow: "#25222d", plains: "#36442b", forest: "#28392a", hills: "#46412f", marsh: "#2c3934", ford: "#36442b", pass: "#3b3833", coast: "#3c4434" };
function terrainArt(t) {
  let a = "";
  if (t === "forest") for (let i = 0; i < 26; i++) { const x = (i * 53) % 340 + 10, y = (i * 37) % 70 + (i % 2 ? 8 : 128); a += `<circle cx="${x}" cy="${y}" r="${4 + (i % 3)}" fill="#1d2b1f"/>`; }
  if (t === "hills") for (let i = 0; i < 5; i++) a += `<path d="M0 ${30 + i * 34} Q90 ${14 + i * 34} 180 ${30 + i * 34} T360 ${30 + i * 34}" fill="none" stroke="#5a523b" stroke-width="1"/>`;
  if (t === "marsh") for (let i = 0; i < 40; i++) { const x = (i * 29) % 340 + 8, y = (i * 47) % 180 + 10; a += `<path d="M${x} ${y} l2 -6 M${x + 3} ${y} l0 -7 M${x + 6} ${y} l-2 -6" stroke="#4d6a55" stroke-width="1"/>`; }
  if (t === "ford") a += `<path d="M0 92 C90 84 270 108 360 98 L360 118 C270 126 90 104 0 112Z" fill="#355e7c" opacity=".8"/>`;
  if (t === "pass") a += `<path d="M0 0 H360 V54 C280 70 230 86 180 86 C130 86 80 70 0 54Z" fill="#2a2724"/><path d="M0 200 H360 V146 C280 130 230 114 180 114 C130 114 80 130 0 146Z" fill="#2a2724"/>`;
  if (t === "coast") a += `<path d="M300 0 C320 60 330 140 315 200 H360 V0Z" fill="#244a63"/>`;
  if (t === "hollow") for (let i = 0; i < 9; i++) a += `<ellipse cx="${(i * 71) % 340 + 10}" cy="${(i * 43) % 170 + 15}" rx="${28 + (i % 3) * 12}" ry="5" fill="#cfc4ff" opacity=".05"/>`;   // v1.6.8: the grey of the Hollow
  return a;
}
function blocks(units, per, side, tactic, terrain, col) { return layout(units, per, side, tactic, terrain).map(b => block(b, col, side === "them")); }
// where each block stands (v1.1: shared with the replays; ui = the unit it belongs to)
function layout(units, per, side, tactic, terrain) {
  // one block per `per` men (at least one per unit, at most 6)
  const B = [];
  units.forEach((u, ui) => {
    if (u.hero) return;
    const U = C.UNITS[u.type] || C.UNITS.infantry, n = Math.max(1, Math.min(6, Math.round((u.m0 || u.men) / per)));
    const frac = (u.m0 || u.men) ? u.men / (u.m0 || u.men) : 1;
    for (let i = 0; i < n; i++) B.push({ cls: U.cls, frac, ally: u.ally, host: u.type === "host" || u.type === "levy", ui });
  });
  const inf = B.filter(b => b.cls !== "cav"), cav = B.filter(b => b.cls === "cav");
  const out = [], top = side === "them", baseY = top ? 58 : 132, dir = top ? 1 : -1, narrow = terrain === "pass" && tactic === "pass";
  const row = (list, y, gap, cx = 180) => { const w = 22 + gap, x0 = cx - (list.length * w - gap) / 2; list.forEach((b, i) => out.push({ ...b, x: x0 + i * w, y })); };
  if (narrow) { const all = inf.concat(cav); for (let i = 0; i < all.length; i++) out.push({ ...all[i], x: 158 + (i % 2) * 24, y: baseY - dir * Math.floor(i / 2) * 15 * (top ? -1 : 1) }); }
  else if (tactic === "hammer") { row(inf, baseY, 4, 160); row(cav, baseY + dir * 16, 3, 290); }
  else if (tactic === "feigned") { row(cav, baseY + dir * 16, 4); row(inf, baseY - dir * 4, 4); }
  else if (tactic === "shieldwall") { row(inf, baseY, 0); row(cav, baseY - dir * 16, 4); }
  else { const all = inf.concat(cav); if (all.length > 9) { row(all.slice(0, 9), baseY, 4); row(all.slice(9), baseY - dir * 16, 4); } else row(all, baseY, 4); }
  return out;
}
function block(b, col, top) {
  const w = 22, h = 12, f = b.frac, fill = b.ally ? col + "bb" : col;
  const state = b.crack != null ? b.crack : f >= 0.85 ? 0 : f >= 0.6 ? 1 : f >= 0.35 ? 2 : 3;
  // map-style markers (v1.1): foot an X, horse a single slash, bows a dot; levies and hosts a bar under the X
  const X1 = b.x + 2.5, X2 = b.x + w - 2.5, Y1 = b.y + 2, Y2 = b.y + h - 2;
  const mark = b.cls === "cav" ? `<path d="M${X1} ${Y2} L${X2} ${Y1}" stroke="#0009" stroke-width="1.6"/>` : b.cls === "arch" ? `<circle cx="${b.x + w / 2}" cy="${b.y + h / 2}" r="2.3" fill="#0009"/>`
    : `<path d="M${X1} ${Y1} L${X2} ${Y2} M${X1} ${Y2} L${X2} ${Y1}" stroke="#0009" stroke-width="1.3"/>${b.host ? `<line x1="${X1}" y1="${Y2 + 0.5}" x2="${X2}" y2="${Y2 + 0.5}" stroke="#0009" stroke-width="1.2"/>` : ""}`;
  if (state === 3) { // scattered
    return [[2, 1], [10, 6], [16, 0], [5, 8]].map(([dx, dy]) => `<rect x="${b.x + dx}" y="${b.y + dy + (top ? -6 : 6)}" width="5" height="4" fill="${fill}" opacity=".55"/>`).join("");
  }
  const crack = state >= 1 ? `<path d="M${b.x + 9} ${b.y} l3 5 l-3 3 l4 4" stroke="#0b0a0d" stroke-width="1.3" fill="none"/>${state >= 2 ? `<path d="M${b.x + w} ${b.y + 3} l-5 2 l2 3 l-6 3" stroke="#0b0a0d" stroke-width="1.1" fill="none"/>` : ""}` : "";
  const broken = state === 2 ? `<path d="M${b.x + w - 6} ${b.y} L${b.x + w} ${b.y} L${b.x + w} ${b.y + 5}Z" fill="${FIELD.plains}"/><path d="M${b.x} ${b.y + h - 4} L${b.x} ${b.y + h} L${b.x + 5} ${b.y + h}Z" fill="${FIELD.plains}"/>` : "";
  return `<g opacity="${state === 2 ? 0.75 : 1}"><rect x="${b.x}" y="${b.y}" width="${w}" height="${h}" rx="1.5" fill="${fill}" stroke="#0b0a0d" stroke-width="1"/>${mark}${crack}${broken}</g>`;
}
/* v1.6.8 (Renzio): your dead get their own blocks, one look per kind, and a death knight at their head gets a medal */
const DEADLOOK = { sk: { fill: "#d9d2bf", mark: (x, y) => `<path d="M${x + 3} ${y + 2} L${x + 19} ${y + 10} M${x + 3} ${y + 10} L${x + 19} ${y + 2}" stroke="#2a2530" stroke-width="1.3"/>` },
  gh: { fill: "#7d8c58", mark: (x, y) => `<path d="M${x + 3} ${y + 9} l3 -6 l3 6 l3 -6 l3 6 l3 -6" fill="none" stroke="#1d2414" stroke-width="1.3"/>` },
  dk: { fill: "#3b2f55", stroke: "#cfc4ff", mark: (x, y) => `<path d="M${x + 11} ${y + 1.5} l3 3.2 l-3 3.2 l-3 -3.2z" fill="#cfc4ff"/>` },
  be: { fill: "#8a5a3a", mark: (x, y) => `<circle cx="${x + 7}" cy="${y + 4}" r="1.6" fill="#1d140d"/><circle cx="${x + 11}" cy="${y + 3}" r="1.6" fill="#1d140d"/><circle cx="${x + 15}" cy="${y + 4}" r="1.6" fill="#1d140d"/><circle cx="${x + 11}" cy="${y + 8.5}" r="2.2" fill="#1d140d"/>` } };
function deadBlocks(d, x0, y0) {
  if (!d) return "";
  const K = ["dk", "gh", "sk", "be"].filter(k => d[k] > 0), tot = K.reduce((a, k) => a + d[k], 0) || 1, n = Math.min(6, Math.max(K.length, Math.round(tot / 150) + 1));
  const B = []; for (const k of K) { const m = Math.max(1, Math.round(n * d[k] / tot)); for (let i = 0; i < m && B.length < 6; i++) B.push(k); }
  let h = B.map((k, i) => { const x = x0 + (i % 3) * 26, y = y0 + Math.floor(i / 3) * 16, L = DEADLOOK[k];
    const st = `fill="${L.fill}" stroke="${L.stroke || "#0b0a0d"}" stroke-width="1"`;
    // v1.6.8 (Renzio): each kind its own shape, not only rectangles
    const shape = k === "be" ? `<ellipse cx="${x + 11}" cy="${y + 6}" rx="11" ry="6.5" ${st}/>`
      : k === "dk" ? `<path d="M${x} ${y} h22 v5 l-11 7.5 l-11 -7.5z" ${st}/>`
      : k === "gh" ? `<path d="M${x} ${y + 1} l3.7 -1.5 l3.7 1.5 l3.6 -1.5 l3.7 1.5 l3.7 -1.5 l3.6 1.5 v11 h-22z" ${st}/>`
      : `<rect x="${x}" y="${y}" width="22" height="12" rx="1.5" ${st}/>`;
    return shape + L.mark(x, y); }).join("");
  if (d.lead) h += `<g transform="translate(${x0 - 16} ${y0 + 6})"><circle r="10" fill="#1d1a22" stroke="#a796ff" stroke-width="2.2"/><path d="${SYMDK}" transform="translate(-7.2 -7.2) scale(.6)" fill="none" stroke="#f1ecf5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g><text x="${x0 - 16}" y="${y0 + 26}" text-anchor="middle" font-size="7" font-weight="700" font-family="Georgia,serif" fill="#cfc4ff" stroke="#0b0a0d" stroke-width="2" paint-order="stroke">${esc(String(d.lead).replace(/^(Ser|Dame) /, "").split(" ")[0])}</text>`;
  return h;
}
const SYMDK = "M5 20V11a7 7 0 0 1 14 0v9z M8 12.5h8 M12 12.5V19 M5 11L2.5 5.5L6.5 8 M19 11l2.5-5.5L17.5 8";
function badge(x, y, txt, dead, col) {
  return `<g><circle cx="${x}" cy="${y}" r="8" fill="${dead ? "#1a171d" : col}" stroke="#efe8ef" stroke-width="1.2"/>${dead ? `<path d="M${x} ${y - 5} c-3.5 0 -5 2.6 -5 5 c0 2 1 3 2.2 3.5 l0 2 h5.6 l0 -2 c1.2 -.5 2.2 -1.5 2.2 -3.5 c0 -2.4 -1.5 -5 -5 -5z" fill="#e9dfc9"/><circle cx="${x - 2}" cy="${y}" r="1.2" fill="#1a171d"/><circle cx="${x + 2}" cy="${y}" r="1.2" fill="#1a171d"/>` : `<text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#0b0a0d">${esc(txt)}</text>`}</g>`;
}
// rec: { terrain, tYou, tThem, you:[units], them:[units], heroDown, champDead, result, yourColor }
function battle(rec, s) {
  const yc = s ? youColor(s) : YOU_FALLBACK, tc = rec.terrain === "hollow" ? "#8e8aa3" : "#b0384c";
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
  ${T.join("")}${Y.join("")}${deadBlocks(rec.dead, 272, 146)}
  ${badge(28, 40, "E", rec.champDead, tc)}${badge(28, 160, s ? s.hero.name.charAt(0) : "Y", rec.heroDown, yc)}
  <text x="44" y="43" class="bcap" font-size="9">1 block ≈ ${BL.fmt(per)} men</text>
</svg>`;
}

/* ---------- v1.1: animated battle replays ----------
   The same field and blocks as the still diagram. Each block keeps its place (laid out from the men at the start)
   and only its damage changes; the sides close in round by round, lean with the momentum, and the loser breaks.
   rec is a saved battle (s.battles); rounds carry each unit's men (uY/uT) from v1.1 on, older battles are estimated. */
const RP = { done: {}, timers: {} };
const ROUND = ["The armies form up", "The opening", "The turning point", "The decision"];   // v2.4.1: the three calls
function unitMenAt(units, r, key, startTot, endTot, menNow) {
  if (r && r[key] && r[key].length === units.length) return r[key];
  const p = !r ? 0 : startTot > endTot ? Math.min(1, Math.max(0, (startTot - menNow) / (startTot - endTot))) : 1;
  return units.map(u => Math.round((u.m0 || u.men) - ((u.m0 || u.men) - u.men) * p));
}
function frames(rec) {
  const R = rec.rounds || [], sY = rec.start ? rec.start.you : 0, sT = rec.start ? rec.start.them : 0, eY = rec.end ? rec.end.you : 0, eT = rec.end ? rec.end.them : 0;
  const F = [{ cap: `${ROUND[0]}: ${BL.fmt(sY)} against ${BL.fmt(sT)}.`, y: rec.you.map(u => u.m0 || u.men), t: rec.them.map(u => u.m0 || u.men), adv: 0, push: 0 }];
  R.forEach((r, i) => F.push({ cap: `${ROUND[Math.min(3, r.r || i + 1)]}: ${r.x > 0.6 ? "you get much the better of it" : r.x > 0.1 ? "you edge it" : r.x > -0.1 ? "neither side gives" : r.x > -0.6 ? "they edge it" : "they get much the better of it"} (${BL.fmt(r.menYou)} v ${BL.fmt(r.menThem)}).`,
    y: unitMenAt(rec.you, r, "uY", sY, eY, r.menYou), t: unitMenAt(rec.them, r, "uT", sT, eT, r.menThem), adv: [0, 12, 20, 24][Math.min(3, i + 1)], push: Math.max(-14, Math.min(14, (r.mom || 0) * 5)) }));
  const res = rec.result;
  F.push({ cap: `${res === "won" ? "Victory" : res === "lost" ? "Defeat" : res === "withdrew" ? "You fall back" : "It ends"}: ${BL.fmt(eY)} of yours and ${BL.fmt(eT)} of theirs still stand.`,
    y: rec.you.map(u => u.men), t: rec.them.map(u => u.men), adv: res === "withdrew" ? 0 : 22, push: res === "won" ? 10 : res === "lost" ? -10 : 0, end: res });
  return F;
}
/* ---------- v1.3 (Renzio): commanders, a zoom, and real melee ----------
   The replay opens zoomed out on the field like a war map: each side's commander as a symbol in a ring (your crest,
   a seat's symbol, a helm, a house crest), a name banner, and one square per unit (half shaded when hurt, crossed out
   when broken). Then it zooms in to the blocks. Foot and horse march until the lines actually meet; only then do
   blocks crack. Horse swings round the flanks where the ground allows, and archers hang back and loose volleys. */
const SEG = 2600, OVER = 1500, ZOOM = 1100, ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, lerp = (a, b, p) => a + (b - a) * p;
const GAP = 62;   // between the two front lines at the start (them: y 58..70, you: y 132..)
const SYM = {   // 24-box stroke icons, same style as the council seats
  helm: "M5.5 20V11.5a6.5 6.5 0 0 1 13 0V20z M7.5 12.5h9 M12 12.5V19 M9 16h1.5 M13.5 16H15 M12 5V2.5",
  claw: "M6 3.5c2.5 5 2.6 10.5-.5 17 M11.5 3c2.6 5.5 2.7 11-.4 17.5 M17 3.5c2.5 5 2.6 10.5-.5 17",
  deathknight: "M5 20V11a7 7 0 0 1 14 0v9z M8 12.5h8 M12 12.5V19 M5 11L2.5 5.5L6.5 8 M19 11l2.5-5.5L17.5 8",
  skull: "M12 3.5c-4.4 0-7 3-7 7 0 2.6 1.2 4.2 2.7 5.1V19h8.6v-3.4c1.5-.9 2.7-2.5 2.7-5.1 0-4-2.6-7-7-7z M9.3 11.2h.1 M14.6 11.2h.1 M10.5 19v-2 M13.5 19v-2"
};
function cmdOf(rec, s) {
  const c = rec.cmd || {};
  const you = c.you || { n: s ? s.hero.name : "You", sym: "crest", crest: s ? ((s.house && s.house.sigil) || (s.company && s.company.banner)) : null, crown: s && s.title >= 6 ? 1 : 0 };
  const them = c.them || { n: String(rec.foe || "The enemy").replace(/^./, x => x.toUpperCase()), sym: "helm" };
  return { you, them };
}
function medalInner(m, side, dead) {
  const A = window.BLM && window.BLM.art, stroke = '#f1ecf5';
  const icon = d => `<path d="${d}" transform="translate(-13.8 -13.8) scale(1.15)" fill="none" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (dead) return icon(SYM.skull);
  if (m.sym === "crest" && A && A.bannerSVG) {
    const b = m.house && C.HOUSES[m.house] ? C.HOUSES[m.house].banner : m.crest;
    if (b) return `<g transform="translate(-12 -14.5)">${A.bannerSVG(b, 24)}</g>`;
  }
  if (A && A.SEAT_ICON && A.SEAT_ICON[m.sym]) return icon(A.SEAT_ICON[m.sym]);
  return icon(SYM[m.sym] || SYM.helm);
}
function medal(m, side, col, dead) {   // drawn at 0,0 with radius 20
  const crown = m.crown ? `<path d="M-9 -16.5l1.6-8 3.6 4.4 3.8-6.6 3.8 6.6 3.6-4.4 1.6 8z" fill="#e2b84a" stroke="#0b0a0d" stroke-width=".9"/>` : "";
  return `<circle r="20" fill="#1d1a22" stroke="${col}" stroke-width="3.2"/><circle r="16.6" fill="none" stroke="#0b0a0d" stroke-width="1"/>${medalInner(m, side, dead)}${crown}`;
}
// one square per unit: whole, half shaded (hurt), or crossed out (broken)
function squares(fr, col, x0, y0, w, h, gap, perRow, rightAlign) {
  const n = fr.length, rows = Math.ceil(n / perRow);
  return fr.map((f, i) => {
    const r = Math.floor(i / perRow), inRow = r < rows - 1 ? perRow : n - r * perRow, c = i % perRow;
    const x = rightAlign ? x0 - (inRow - c) * (w + gap) + gap : x0 + c * (w + gap), y = y0 + r * (h + gap);
    const box = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${f === 2 ? "#2a2530" : f === 1 ? "#2a2530" : col}" stroke="#0b0a0d" stroke-width=".8"/>`;
    if (f === 1) return box + `<path d="M${x + 0.5} ${y + h - 0.5} L${x + w - 0.5} ${y + 0.5} L${x + w - 0.5} ${y + h - 0.5}Z" fill="${col}"/>`;
    if (f === 2) return box + `<path d="M${x + 1.5} ${y + 1.5} L${x + w - 1.5} ${y + h - 1.5} M${x + 1.5} ${y + h - 1.5} L${x + w - 1.5} ${y + 1.5}" stroke="${col}" stroke-width="1.1"/>`;
    return box;
  }).join("");
}
const sqState = (fr, broke) => fr < 0.35 || (broke && fr < 0.6) ? 2 : fr < 0.7 || broke ? 1 : 0;
const MAXSQ = 10;
function sqFracs(units, menNow) {   // up to 10 squares; extra units share the last one
  const out = [];
  units.forEach((u, i) => { const j = Math.min(MAXSQ - 1, i), f = (menNow[i] || 0); (out[j] = out[j] || [0, 0]); out[j][0] += f; out[j][1] += (u.m0 || u.men || 1); });
  return out.map(([a, b]) => a / Math.max(1, b));
}
function replaySvg(rec, s, id) {
  const yc = s ? youColor(s) : YOU_FALLBACK, tc = rec.terrain === "hollow" ? "#8e8aa3" : "#b0384c";
  const tot = Math.max(1, ...[rec.you, rec.them].map(L => L.reduce((a, u) => a + (u.m0 || u.men), 0)));
  const per = Math.max(1, Math.ceil(tot / 9));
  const LY = layout(rec.you, per, "you", rec.tYou, rec.terrain), LT = layout(rec.them, per, "them", rec.tThem, rec.terrain);
  const g = (L, side) => L.map((b, i) => `<g class="rp-b" data-s="${side}" data-i="${i}">${block({ ...b, frac: 1 }, side === "you" ? yc : tc, side === "them")}</g>`).join("");
  const dead = rec.summoned ? `<g class="rp-dead" style="opacity:0;transform:translate(90px,0)">${rec.dead ? deadBlocks(rec.dead, 272, 140) : [0, 1, 2].map(i => `<rect x="${292 + (i % 2) * 26}" y="${140 + Math.floor(i / 2) * 16 - (i % 2) * 4}" width="22" height="12" rx="1.5" fill="#a796ff" fill-opacity=".55" stroke="#cfc4ff" stroke-width=".8"/>`).join("")}</g>` : "";   // v1.6.8: one look per kind of dead
  const P = C.PLACES[rec.place], place = P ? String(BL.htext ? BL.htext(s, P.name) : P.name).replace(/^the /i, "").toUpperCase() : "";
  const M = cmdOf(rec, s);
  const contours = [0, 1, 2, 3, 4].map(i => `<path d="M${-10 + i * 6} ${30 + i * 38} C80 ${10 + i * 40} 150 ${60 + i * 30} 220 ${40 + i * 36} S330 ${20 + i * 40} 380 ${36 + i * 34}" fill="none" stroke="#3a3a2c" stroke-width="1"/>`).join("");
  const panel = (side, m, col) => { const top = side === "them";
    const big = top ? { bx: 4, by: 60, lx: 88, ly: 67 } : { bx: 272, by: 162, lx: 272, ly: 169 };
    const nm = esc(String(m.n).length > 24 ? String(m.n).slice(0, 23) + "…" : m.n), fs = Math.min(8.4, 150 / Math.max(1, nm.length)).toFixed(1);
    return `<g class="rp-over" data-s="${side}"><line x1="${big.lx}" y1="${big.ly}" x2="180" y2="${top ? 82 : 118}" stroke="#0b0a0d" stroke-width="1.6" opacity=".7"/><circle cx="180" cy="${top ? 82 : 118}" r="2.6" fill="${col}" stroke="#0b0a0d"/>
      <rect x="${big.bx}" y="${big.by}" width="84" height="15" rx="2" fill="#24212a" stroke="${col}" stroke-width="1.3"/><text x="${big.bx + 42}" y="${big.by + 10.5}" text-anchor="middle" font-size="${fs}" font-weight="700" font-family="Georgia,serif" fill="#f1ece2">${nm}</text>
      <g class="rp-sq-big" data-s="${side}"></g></g>
      <g class="rp-small" data-s="${side}" style="opacity:0"><text x="324" y="${top ? 15 : 177}" text-anchor="end" font-size="8.5" font-weight="700" font-family="Georgia,serif" fill="#f1ece2" stroke="#0b0a0d" stroke-width="2.4" paint-order="stroke">${nm}</text><g class="rp-sq-small" data-s="${side}"></g></g>
      <g class="rp-medal" data-s="${side}">${medal(m, side, col, 0)}</g>`; };
  return `<svg class="battle-map rp-svg" viewBox="0 0 360 200" role="img" aria-label="Battle replay">
  <rect width="360" height="200" fill="#23261d"/>${contours}<text x="180" y="196" text-anchor="middle" font-size="9" letter-spacing="2" font-family="Georgia,serif" fill="#8d8a74" class="rp-place">${esc(place)}</text>
  <g class="rp-field"><rect width="360" height="200" fill="${FIELD[rec.terrain] || FIELD.plains}"/>${terrainArt(rec.terrain)}
  <text x="8" y="14" class="bcap">${esc(C.TACTICS[rec.tThem] ? C.TACTICS[rec.tThem].name : "")}</text>
  <text x="8" y="194" class="bcap">${esc(C.TACTICS[rec.tYou] ? C.TACTICS[rec.tYou].name : "")}</text>
  <g class="rp-side" data-s="them">${g(LT, "them")}</g><g class="rp-side" data-s="you">${g(LY, "you")}</g><g class="rp-fx"></g>${dead}
  ${(() => { const e = rec.result; if (!["won", "lost", "withdrew"].includes(e)) return ""; const mine = e !== "won", x = 262, y = mine ? 128 : 70, ty = mine ? y + 22 : y - 22;
    return `<g class="rp-bubble" style="opacity:0"><path d="M${x - 14} ${y + (mine ? 8 : -8)} L${x - 26} ${ty} L${x - 2} ${y + (mine ? 8 : -8)}Z" fill="#f1ece2" stroke="#0b0a0d" stroke-width="1"/><rect x="${x - 38}" y="${y - 10}" width="76" height="20" rx="10" fill="#f1ece2" stroke="#0b0a0d" stroke-width="1"/><rect x="${x - 20}" y="${y + (mine ? 7 : -9)}" width="16" height="3" fill="#f1ece2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" font-family="Georgia,serif" fill="#1a171d">${e === "withdrew" ? "Fall back!" : "Retreat!"}</text></g>`; })()}
  <text x="8" y="26" class="bcap rp-per" font-size="8">1 block ≈ ${BL.fmt(per)} men</text>
  <rect class="rp-frame" width="360" height="200" fill="none" stroke="#0b0a0d" stroke-width="3"/></g>
  ${panel("them", M.them, tc)}${panel("you", M.you, yc)}
</svg>`;
}
// v1.5.3 (Renzio): replays can run at 2x; the choice is remembered
let SPEED = (() => { try { return +localStorage.getItem("bl-rpspeed") === 2 ? 2 : 1; } catch (e) { return 1; } })();
function rpSpeed() { return SPEED; }
function toggleSpeed() { const v = SPEED = SPEED > 1 ? 1 : 2; try { localStorage.setItem("bl-rpspeed", String(v)); } catch (e) {} document.querySelectorAll(".rp-speed b").forEach(b => { b.textContent = v > 1 ? "2×" : "1×"; }); return v; }
// the HTML for a replay box; startReplays (after every render) sets it moving
function replay(rec, s, auto) {
  return `<div class="replay" data-id="${esc(rec.id)}"${auto ? " data-auto=\"1\"" : ""}>${replaySvg(rec, s)}<div class="rp-bar"><p class="tiny rp-cap" aria-live="polite"></p><button class="btn rp-skip rp-speed" data-a="rpspeed" aria-label="Replay speed"><b>${rpSpeed() > 1 ? "2×" : "1×"}</b></button><button class="btn rp-skip" data-a="rpskip" data-id="${esc(rec.id)}"><b>Skip</b></button></div></div>`;
}
function keys(rec, F) {
  const tot = Math.max(1, ...[rec.you, rec.them].map(L => L.reduce((a, u) => a + (u.m0 || u.men), 0))), per = Math.max(1, Math.ceil(tot / 9));
  const L = { you: layout(rec.you, per, "you", rec.tYou, rec.terrain), them: layout(rec.them, per, "them", rec.tThem, rec.terrain) }, U = { you: rec.you, them: rec.them };
  const m0 = side => Math.max(1, U[side].reduce((a, u) => a + (u.m0 || u.men), 0));
  const share = { you: rec.att === "you" ? 0.62 : rec.att === "them" ? 0.38 : 0.5 }; share.them = 1 - share.you;
  const nR = F.length - 2, tight = ["pass", "forest", "marsh"].includes(rec.terrain) || rec.tYou === "pass" || rec.tThem === "pass";
  // how far into the gap the foot has come at each frame: 0 formed up, about half on the first round, locked after
  const reach = F.map((f, k) => k === 0 ? 0 : f.end ? 1 : (nR === 1 || k >= 2) ? 1 : 0.55);
  const K = { L, loss: { you: [], them: [] }, b: { you: [], them: [] }, sq: { you: [], them: [] }, lock: [], yc: [], reach, share, nR };
  const ext = side => { const xs = L[side].filter(b => b.cls !== "cav" && b.cls !== "arch").map(b => b.x); return xs.length ? [Math.min(...xs), Math.max(...xs) + 22] : [150, 210]; };
  const flankN = { you: {}, them: {} };
  F.forEach((f, k) => {
    const M = { you: f.y, them: f.t }, push = reach[k] >= 1 ? f.push * 0.6 : 0;
    const Yc = 70 + GAP * share.them * reach[k] - push;   // where the two front lines meet (moves with the shove)
    K.lock[k] = !f.end && reach[k] >= 1 ? 1 : 0; K.yc[k] = Yc;
    for (const side of ["you", "them"]) {
      K.loss[side][k] = 1 - M[side].reduce((a, x) => a + (x || 0), 0) / m0(side);
      const dir = side === "them" ? 1 : -1, other = side === "you" ? "them" : "you", broke = f.end && ((f.end === "won" && side === "them") || ((f.end === "lost" || f.end === "withdrew") && side === "you"));
      const won = f.end && !broke && f.end !== "withdrew";
      K.sq[side][k] = sqFracs(U[side], M[side]).map(x => sqState(x, broke));
      const [ex0, ex1] = ext(other); flankN[side] = { l: 0, r: 0 };
      L[side].forEach((b, i) => {
        const u = U[side][b.ui], frac = (M[side][b.ui] || 0) / (u.m0 || u.men || 1);
        const r = (i * 37 + (side === "you" ? 11 : 0)) % 25 - 12;
        let st;
        if (broke) st = { dy: dir * GAP * share[side] * reach[Math.max(0, k - 1)] - dir * (f.end === "withdrew" ? 24 : 38 + (i % 3) * 9), dx: f.end === "withdrew" ? 0 : ((i % 5) - 2) * 5, rot: f.end === "withdrew" ? 0 : r, op: f.end === "withdrew" ? 0.85 : frac < 0.6 ? 0.35 : 0.6 };
        else if (b.cls === "arch") st = { dy: dir * (GAP * share[side] * Math.min(reach[k], 0.55) * 0.25) - dir * 14 + (won ? dir * 10 : 0), dx: 0, rot: 0, op: 1 };
        else if (b.cls === "cav" && !tight && reach[k] >= 1 && k > 0) {   // round the flank
          const left = b.x + 11 < 180, j = left ? flankN[side].l++ : flankN[side].r++;
          const tx = Math.max(2, Math.min(336, left ? ex0 - 25 : ex1 + 3)), ty = side === "them" ? Yc + 1 + j * 14 : Yc - 13 - j * 14;
          st = { dy: ty - b.y + (won ? dir * 8 : 0), dx: tx - b.x, rot: 0, op: 1 };
        } else {
          const a = b.cls === "cav" && k > 0 && reach[k] < 1 ? 0.35 : reach[k];
          st = { dy: dir * GAP * share[side] * a - push + (won ? dir * 10 : 0), dx: 0, rot: 0, op: 1 };
        }
        (K.b[side][i] = K.b[side][i] || [])[k] = { ...st, frac, broke: broke ? 1 : 0, arch: b.cls === "arch" ? 1 : 0 };
      });
    }
  });
  return K;
}
function zoomTo(el, z) {
  const e = ease(Math.max(0, Math.min(1, z))), sc = lerp(0.5, 1, e);
  const f = el.querySelector(".rp-field"); if (f) f.setAttribute("transform", `translate(${(180 * (1 - sc)).toFixed(2)} ${(100 * (1 - sc)).toFixed(2)}) scale(${sc.toFixed(4)})`);
  const fr = el.querySelector(".rp-frame"); if (fr) fr.style.opacity = (1 - e).toFixed(2);
  for (const side of ["them", "you"]) {
    const top = side === "them", A = top ? { x: 46, y: 38, r: 1 } : { x: 314, y: 138, r: 1 }, B = top ? { x: 342, y: 18, r: 0.62 } : { x: 342, y: 182, r: 0.62 };
    const m = el.querySelector(`.rp-medal[data-s="${side}"]`); if (m) m.setAttribute("transform", `translate(${lerp(A.x, B.x, e).toFixed(2)} ${lerp(A.y, B.y, e).toFixed(2)}) scale(${lerp(A.r, B.r, e).toFixed(3)})`);
    const o = el.querySelector(`.rp-over[data-s="${side}"]`); if (o) o.style.opacity = Math.max(0, 1 - e * 1.6).toFixed(2);
    const sm = el.querySelector(`.rp-small[data-s="${side}"]`); if (sm) sm.style.opacity = Math.max(0, e * 1.6 - 0.6).toFixed(2);
  }
  const pl = el.querySelector(".rp-place"); if (pl) pl.style.opacity = (1 - e).toFixed(2);
}
function drawSquares(el, K, k, p, col) {
  for (const side of ["them", "you"]) {
    const st = (p > 0.5 ? K.sq[side][Math.min(K.sq[side].length - 1, k + 1)] : K.sq[side][k]) || [], key = st.join("");
    const g1 = el.querySelector(`.rp-sq-big[data-s="${side}"]`), g2 = el.querySelector(`.rp-sq-small[data-s="${side}"]`);
    if (g1 && g1._k !== key) { g1._k = key; g1.innerHTML = side === "them" ? squares(st, col[side], 6, 78, 14, 9, 2, 5, false) : squares(st, col[side], 356, 179, 14, 9, 2, 5, true); }
    if (g2 && g2._k !== key) { g2._k = key; g2.innerHTML = squares(st, col[side], 326, side === "them" ? 19 : 181, 7, 5, 1.5, 10, true); }
  }
}
function draw(el, rec, s, F, K, T) {   // T: time along the timeline in segments (0 .. F.length-1)
  const k = Math.min(F.length - 2, Math.floor(T)), p = ease(Math.min(1, Math.max(0, T - k))), yc = s ? youColor(s) : YOU_FALLBACK, tc = "#b0384c";
  const loss = side => lerp(K.loss[side][k], K.loss[side][k + 1], p);
  const lY = loss("you"), lT = loss("them"), lock = lerp(K.lock[k], K.lock[k + 1], p), now = performance.now() / 1000;
  const pos = {};
  el.querySelectorAll(".rp-b").forEach(n => {
    const side = n.dataset.s, i = +n.dataset.i, b = K.L[side][i], A = K.b[side][i][k], B = K.b[side][i][k + 1]; if (!b || !A || !B) return;
    const frac = lerp(A.frac, B.frac, p), mine = side === "you" ? lY : lT, theirs = side === "you" ? lT : lY, gap = mine - theirs;
    const breaking = B.broke && p > 0.25, inMelee = lock > 0.85 && !A.arch;
    // no cracks until the lines have met: then only the side losing more, growing with the gap
    const crack = breaking ? 2 : inMelee && gap > 0.03 && mine > 0.04 ? (gap > 0.12 || frac < 0.6 ? 2 : 1) : 0;
    const state = frac < 0.35 && (crack || breaking) ? 3 : crack;
    if (n._st !== state) { n._st = state; n.innerHTML = block({ ...b, frac: 1, crack: state }, side === "you" ? yc : tc, side === "them"); }
    const jit = A.arch ? 0 : lock * 1.1 * Math.sin(now * 9 + i * 1.7);   // push and shove while the lines are locked
    const dx = lerp(A.dx, B.dx, p) + jit, dy = lerp(A.dy, B.dy, p) + (A.arch ? 0 : lock * 0.8 * Math.sin(now * 6.3 + i * 2.1)), rot = lerp(A.rot, B.rot, p);
    n.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(1)} ${b.x + 11} ${b.y + 6})`);
    n.style.opacity = lerp(A.op, B.op, p).toFixed(2);
    (pos[side] = pos[side] || []).push({ x: b.x + dx + 11, y: b.y + dy + 6, arch: A.arch, live: frac > 0.15 && !B.broke, cav: b.cls === "cav" });
  });
  // volleys and the clash
  const fx = el.querySelector(".rp-fx");
  if (fx) {
    let h = "";
    const fight = T > 0.15 && T < F.length - 1.6;
    if (fight) for (const side of ["them", "you"]) {
      const other = side === "them" ? "you" : "them", dir = side === "them" ? 1 : -1, foes = (pos[other] || []).filter(q => !q.arch && q.live);
      (pos[side] || []).forEach((a, i) => {
        if (!a.arch || !a.live || !foes.length) return;
        for (let j = 0; j < 3; j++) {
          const ph = (now * 0.8 + i * 0.37 + j / 3) % 1, t = foes[(i * 3 + j) % foes.length];
          const tx = t.x + (j - 1) * 5, ty = t.y + dir * (lock > 0.5 ? 6 : 0), x = lerp(a.x, tx, ph), y = lerp(a.y, ty, ph) - Math.sin(Math.PI * ph) * 10;
          const vx = tx - a.x, vy = ty - a.y, L = Math.max(1, Math.hypot(vx, vy)), ux = vx / L * 6.5, uy = vy / L * 6.5;
          h += `<line x1="${(x - ux).toFixed(1)}" y1="${(y - uy).toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#f3ead2" stroke-width="1.2" opacity="${Math.sin(Math.PI * ph).toFixed(2)}"/>`;
        }
      });
    }
    if (lock > 0.6 && pos.you && pos.them) {   // sparks along the line where the foot meets
      const front = (pos.them.concat(pos.you)).filter(q => !q.arch && q.live && !q.cav), xs = front.map(q => q.x);
      if (xs.length) { const x0 = Math.min(...xs), x1 = Math.max(...xs), yc0 = lerp(K.yc[k], K.yc[k + 1], p);
        for (let i = 0; i < 7; i++) { const fl = Math.sin(now * 13 + i * 2.7); if (fl < 0.2) continue; const x = lerp(x0, x1, (i + 0.5) / 7) + Math.sin(now * 5 + i) * 4, y = yc0 + Math.sin(now * 11 + i * 1.3) * 1.5;
          h += `<path d="M${(x - 2).toFixed(1)} ${(y - 2).toFixed(1)}l4 4m0 -4l-4 4" stroke="#f5e9c8" stroke-width=".9" opacity="${(fl * lock * 0.8).toFixed(2)}"/>`; } }
    }
    fx.innerHTML = h;
  }
  const d = el.querySelector(".rp-dead"); if (d) { const q = T >= 1 ? 1 : ease(Math.max(0, T)); d.setAttribute("transform", `translate(${(90 * (1 - q)).toFixed(1)} ${(-GAP * 0.4 * q).toFixed(1)})`); d.style.opacity = q.toFixed(2); }
  const last = F[F.length - 1], fin = T >= F.length - 2 ? p : 0;
  const bub = el.querySelector(".rp-bubble"); if (bub) bub.style.opacity = (last.end && last.end !== "won" && last.end !== "lost" && last.end !== "withdrew" ? 0 : Math.max(0, (fin - 0.45) / 0.55)).toFixed(2);
  drawSquares(el, K, k, p, { you: yc, them: tc });
  if (fin > 0.6 && !el._badged) { el._badged = 1; const M = cmdOf(rec, s);
    const mT = el.querySelector('.rp-medal[data-s="them"]'), mY = el.querySelector('.rp-medal[data-s="you"]');
    if (mT && rec.champDead && M.them.sym !== "crest") mT.innerHTML = medal(M.them, "them", tc, 1);
    if (mY && rec.heroDown) mY.innerHTML = medal(M.you, "you", yc, 1); }
  const cap = el.querySelector(".rp-cap"), c = T <= 0 ? F[0].cap : (F[k + 1] || last).cap; if (cap && cap.textContent !== c) cap.textContent = c;
  const sk = el.querySelector(".rp-skip"); if (sk) sk.style.visibility = T >= F.length - 1 ? "hidden" : "visible";
}
// after each render: start any replay box on the page (motion off, or seen before: show the end at once)
function startReplays(s, motion) {
  document.querySelectorAll(".replay:not([data-run])").forEach(el => {
    el.dataset.run = "1";
    const id = el.dataset.id, rec = s && s.battles.find(b => b.id === id); if (!rec) return;
    const F = frames(rec), K = keys(rec, F), end = F.length - 1;
    cancelAnimationFrame(RP.timers[id]);
    if (!motion || RP.done[id] || !el.dataset.auto) { el._badged = 0; zoomTo(el, 1); draw(el, rec, s, F, K, end); return; }
    let last = performance.now(), t = 0; el._badged = 0;
    const step = () => {
      if (!el.isConnected || el.dataset.stop) return;
      const now = performance.now(); t += (now - last) * rpSpeed(); last = now;
      const z = Math.min(1, Math.max(0, (t - OVER) / ZOOM)), T = Math.min(end, Math.max(0, (t - OVER - ZOOM) / SEG));
      zoomTo(el, z); draw(el, rec, s, F, K, T);
      if (T >= end) { RP.done[id] = 1; return; }
      RP.timers[id] = requestAnimationFrame(step);
    };
    zoomTo(el, 0); draw(el, rec, s, F, K, 0); RP.timers[id] = requestAnimationFrame(step);
  });
}
function skipReplay(id) { RP.done[id] = 1; cancelAnimationFrame(RP.timers[id]); document.querySelectorAll(`.replay[data-id="${id}"]`).forEach(el => { el.removeAttribute("data-run"); el.removeAttribute("data-auto"); }); }
function replayAgain(id) { delete RP.done[id]; }
window.BLM = { realm, battle, youColor, replay, startReplays, skipReplay, replayAgain, frames, toggleSpeed, rpSpeed };
})();
