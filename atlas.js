/* v7.0.0: the painted realm on the Realm page. Paint underneath, the game's own markings on top, always the same size to the eye.
   The whole realm is nine pieces, a closer look is cut into tiles, painted only where you're looking; until they're there you see the map
   from before 7.0, or the pieces of the whole realm stretched. One keep changes, and only the pieces near it are painted again.
   What may be shown is decided in facts.js and by the page's own rules, never here. Pictures: Simple, and none of this runs. */
(function (G) {
"use strict";
const C = G.BLC, B = G.BL, M = G.BLG, F = G.BLF, P = G.BLP.P, A = G.BLA = {}, esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
A.ZOOMS = [1, 1.6, 2.4, 5]; const CUT = { 1.6: [2, 2], 2.4: [3, 4], 5: [6, 7] }, PXW = 360, NAMES = 2.4;
A.on = () => P.level() > 0 && !(P.kinds.land.bad > 2);
let st = null, whole = null;   // what the page last asked for; and which whole realm is finished, so the old map needn't be drawn behind it
const colour = s => l => l === "you" ? G.BLM.youColor(s) : C.HOUSES[l] ? C.HOUSES[l].color : "#666666";
const slot = (L, v, z, box, o) => P.slot("land", F.tile(L, v, z), { w: v[2], h: v[3], cls: "mpiece", style: `left:${box[0]}%;top:${box[1]}%;width:calc(${box[2]}% + .6px);height:calc(${box[3]}% + .6px)`, ...o });
const under = L => { let h = ""; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) h += slot(L, [i * 120, +(j * 440 / 3).toFixed(1), 120, 146.7], 0, [i * 33.333, j * 33.333, 33.333, 33.333], { px: PXW / 3 }); return h; };
A.html = (s, sel, keep, lens, lit, z) => {
  const land = F.land(s, colour(s)), key = JSON.stringify(land); st = { s, sel, keep, lens, lit, z, land, key };
  return `<div id="atlas" class="painted${z === 1 ? " fit" : ""}"><div class="mapbox" style="${z === 1 ? "" : `width:${z * 100}%`}">${whole === key ? "" : `<div class="oldmap" aria-hidden="true">${G.BLM.realm(s, null, null, null).replace(/ data-(a|id)="[^"]*"/g, "").replace(/ role="img" aria-label="[^"]*"/, "").replace(/<text[\s\S]*?<\/text>/g, "")}</div>`}<div class="pieces">${under(land)}</div><div class="pieces near"></div><div class="over"></div></div></div>`;
};
/* the whole realm, painted quietly while you're on another page, so it's there when you open this one */
let asked = ""; A.ahead = s => { if (!A.on() || !s || !s.realm || el()) return; const L = F.land(s, colour(s)), k = JSON.stringify(L) + P.level(); if (k === asked && P.kept()) return; asked = k; P.ahead(under(L).match(/<div class="pnt[^>]*>/g) || []); };
/* ---- after it's on the page: how wide is it, where were we looking, which tiles ---- */
const el = () => document.querySelector("#atlas.painted");
A.leave = () => { const e = el(); if (!e || !st || st.z === 1 || !e.clientWidth) return; const pu = e.firstElementChild.clientWidth / 360; A.at = [(e.scrollLeft + e.clientWidth / 2) / pu, (e.scrollTop + e.clientHeight / 2) / pu]; };
A.reset = () => { A.at = null; asked = ""; whole = null; st = null; };
A.mount = () => {
  const e = el(); if (!e || !st) return; const box = e.firstElementChild, w = box.clientWidth; if (!w) return; st.pu = w / 360; box.querySelector(".over").innerHTML = marks(st);
  if (st.z > 1) { const h = st.keep && C.HOLDINGS[st.keep], c = A.at || (h ? [h.x, h.y] : st.sel ? C.PROVINCES[st.sel].lab : [180, 220]); e.scrollLeft = c[0] * st.pu - e.clientWidth / 2; e.scrollTop = c[1] * st.pu - e.clientHeight / 2; tiles(e); let t = 0; e.addEventListener("scroll", () => { if (!t) t = requestAnimationFrame(() => { t = 0; if (e.isConnected) { tiles(e); P.mount(); } }); }, { passive: true }); }
};
P.onPlace = (el, kind) => { if (kind !== "land" || !st) return; const o = document.querySelector("#atlas .oldmap"); if (o && !document.querySelector("#atlas .pieces:not(.near)>.pnt:not(.on)")) { o.remove(); whole = st.key; } };
function tiles(e) {
  const [n, m] = CUT[st.z], near = e.querySelector(".near"), w = 360 / n, h = 440 / m, pu = st.pu, x0 = e.scrollLeft / pu, y0 = e.scrollTop / pu, x1 = x0 + e.clientWidth / pu, y1 = y0 + e.clientHeight / pu, want = {};
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (i * w < x1 && (i + 1) * w > x0 && j * h < y1 && (j + 1) * h > y0) want[i + "," + j] = [i, j];
  for (const t of [...near.children]) if (want[t.dataset.t]) delete want[t.dataset.t]; else t.remove();
  for (const k in want) { const [i, j] = want[k], d = document.createElement("div"); d.innerHTML = slot(st.land, [+(i * w).toFixed(2), +(j * h).toFixed(2), +w.toFixed(2), +h.toFixed(2)], st.z >= 4 ? 2 : 1, [i * 100 / n, j * 100 / m, 100 / n, 100 / m]); const t = d.firstElementChild; if (t && t.classList.contains("pnt")) { t.dataset.t = k; near.appendChild(t); } }
}
/* ---- what the ruler reads off it ---- */
const wildsKnown = s => !!(s.dark && s.title >= 1);   // as on the North page
A.wild = s => Object.keys(M.places).filter(k => C.PLACES[k] && (!C.PLACES[k].wild || wildsKnown(s)));   // the ones a page may name
const stone = (k, x, y, u) => k === "battle" ? `<path d="M${x - u(6)},${y + u(5)} q${u(6)},${-u(7)} ${u(12)},0z" fill="#8d8478" stroke="#120e14" stroke-width="${u(1.2)}"/><path d="M${x},${y + u(1)} v${-u(11)} M${x - u(3)},${y - u(7)} h${u(6)}" stroke="#120e14" stroke-width="${u(3.6)}" stroke-linecap="round"/><path d="M${x},${y + u(1)} v${-u(11)} M${x - u(3)},${y - u(7)} h${u(6)}" stroke="#efe6cf" stroke-width="${u(1.6)}" stroke-linecap="round"/>`
  : k === "fell" ? `<path d="M${x - u(5)},${y + u(5)} v${-u(9)} l${u(2.4)},${u(2.4)} l${u(1.8)},${-u(5)} l${u(2.4)},${u(3.6)} l${u(3)},${-u(1.6)} v${u(9.6)}z" fill="#aeb9c8" stroke="#120e14" stroke-width="${u(1.3)}" stroke-linejoin="round"/>`
  : `<path d="M${x - u(6)},${y + u(5)} l${u(3)},${-u(10)} l${u(2.4)},${u(1)} l${-u(2)},${u(9)}z M${x + u(1)},${y + u(5)} l${u(4)},${-u(7)} l${u(2)},${u(1)} l${-u(3)},${u(6)}z" fill="#463730" stroke="#120e14" stroke-width="${u(1.1)}" stroke-linejoin="round"/><path d="M${x - u(1)},${y + u(5)} q${-u(1)},${-u(6)} ${u(4)},${-u(8)} q${u(1)},${u(5)} ${-u(4)},${u(8)}z" fill="#8fd07e" stroke="#120e14" stroke-width="${u(0.8)}"/>`;
function marks(o) {
  const { s, sel, keep, lens, lit, z, pu } = o, u = n => +(n / pu).toFixed(2), f = n => +n.toFixed(1), col = colour(s), R = s.realm, plain = lens === "land", houses = lens === "realm", shp = M.shapes().filter(q => q.p !== "wilds"), own = p => B.provOwner(s, p); let h = "", lab = ""; o.hot = [];
  h += `<defs>${shp.map((q, i) => `<clipPath id="ac${i}"><path d="${q.d}"/></clipPath>`).join("")}</defs>`;
  // who rules what: a tint, and a border in their colour laid along the inside of the line
  shp.forEach((q, i) => { const c = col(own(q.p)); h += `<path d="${q.d}" fill="${c}" fill-opacity="${houses ? (z === 1 ? 0.3 : 0.2) : plain ? (z === 1 ? 0.14 : z < 2 ? 0.07 : 0.03) : 0.03}" data-a="prov" data-id="${q.p}" style="cursor:pointer"/><path d="${q.d}" clip-path="url(#ac${i})" fill="none" stroke="${c}" stroke-opacity="${plain || houses ? 0.66 : 0.3}" stroke-width="${u(z === 1 ? 6 : 8)}" stroke-linejoin="round" pointer-events="none"/>`; });
  h += shp.map(q => `<path d="${q.d}" fill="none" stroke="#efe2c2" stroke-opacity=".5" stroke-width="${u(1)}" stroke-dasharray="${u(5)} ${u(3.4)}" pointer-events="none"/>`).join("");
  if (lit) { h += `<mask id="amk"><rect width="360" height="440" fill="#fff"/>${[...lit].map(id => C.HOLDINGS[id]).filter(Boolean).map(H => `<circle cx="${H.x}" cy="${H.y - 1}" r="${Math.max(9, u(20))}" fill="#000"/>`).join("")}</mask><rect width="360" height="440" fill="#0d0a12" opacity=".56" mask="url(#amk)" pointer-events="none"/>`; }
  h += shp.filter(q => q.p === sel).map(q => `<path d="${q.d}" fill="none" stroke="#fff" stroke-width="${u(1.8)}" stroke-linejoin="round" pointer-events="none"/>`).join("");
  // words that fit, the ones that matter first; a word that would sit on another waits for a closer look
  const taken = [], say = (x, y, t, px, cls, must, x2 = "") => { const w = t.length * px * (cls === "pv" ? 0.82 : 0.56) / 2 / pu + u(2), H = px / 2 / pu; x = Math.max(w + 1, Math.min(359 - w, x)); if (!must && taken.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < q[3] + H)) return false; taken.push([x, y, w, H]); lab += `<text x="${f(x)}" y="${f(y + px * 0.34 / pu)}" font-size="${u(px)}" class="${cls}" stroke-width="${u(3.4)}" ${x2}>${esc(t)}</text>`; return true; };
  // each place: its shield where it's wanted, and what's the matter there. At the whole realm only the four most pressing
  const ids = Object.keys(R.hold), sieged = id => s.siege && s.siege.target === id || R.threats.some(t => t.id === id), signs = id => G.BLM.holdSigns(s, id);
  const need = id => { const r = R.hold[id], L = signs(id); return s.siege && s.siege.target === id ? 9 : sieged(id) ? (r.liege === "you" ? 8 : 5) : r.trouble && r.liege === "you" ? 6 : L.includes("frost") ? 4 : r.trouble ? 2 : L.includes("war") ? 3 : 0; }, press = z === 1 && plain ? new Set(ids.filter(id => need(id) > 0).sort((a, b) => need(b) - need(a) || (a < b ? -1 : 1)).slice(0, 4)) : null, show = id => !press || press.has(id);
  for (const id of ids.sort((a, b) => (a === keep) - (b === keep) || C.HOLDINGS[a].y - C.HOLDINGS[b].y)) {
    const H = C.HOLDINGS[id], r = R.hold[id], x = H.x, y = H.y, mine = r.liege === "you", fallen = B.isFallen(s, id), dim = lit && !lit.has(id), L = signs(id), q = u(z === 1 ? 3.6 : z < 2 ? 4.4 : 5.6), sx = f(x - Math.max(6, u(z < 2 ? 8 : 12))), sy = f(y + u(z === 1 ? 1 : 2)), ax = f(x + Math.max(6, u(12))), ay = f(y - Math.max(6, u(11))); let m = `<circle cx="${x}" cy="${y - 1}" r="${f(Math.max(7, u(15)))}" fill="transparent"/>`;
    if (mine && z > 1) m += `<ellipse cx="${x}" cy="${y + 1.5}" rx="${f(Math.max(8.4, u(11)))}" ry="${f(Math.max(5.6, u(8)))}" fill="none" stroke="#ffe09b" stroke-width="${u(1.7)}" ${r.lord ? `stroke-dasharray="${u(4)} ${u(3)}"` : ""}/>`;
    if (!plain || z > 1 || mine || H.seat || show(id) && need(id)) m += `<path d="M${sx - q},${sy - q} h${f(2 * q)} v${f(q * 1.1)} q0,${f(q * 1.1)} ${-q},${f(q * 1.7)} q${-q},${f(-q * 0.6)} ${-q},${f(-q * 1.7)}z" fill="${fallen ? "#5c636b" : col(r.liege)}" stroke="${mine ? "#ffcf5a" : "#120e14"}" stroke-width="${u(mine ? 1.6 : 1.2)}"/>` + (H.seat ? `<path d="M${sx - q},${f(sy - q * 1.25)} l${f(q * 0.5)},${f(-q * 0.7)} l${f(q * 0.5)},${f(q * 0.5)} l${f(q * 0.5)},${f(-q * 0.5)} l${f(q * 0.5)},${f(q * 0.7)}z" fill="#f3d98a" stroke="#120e14" stroke-width="${u(0.9)}"/>` : "");
    let g = ""; if (sieged(id) && show(id)) g += `<ellipse cx="${x}" cy="${y + 1}" rx="${f(Math.max(9.6, u(13)))}" ry="${f(Math.max(7, u(10)))}" fill="none" stroke="#120e14" stroke-width="${u(4)}" stroke-opacity=".5"/><ellipse cx="${x}" cy="${y + 1}" rx="${f(Math.max(9.6, u(13)))}" ry="${f(Math.max(7, u(10)))}" fill="none" stroke="#ff7a70" stroke-width="${u(2.2)}" stroke-dasharray="${u(4)} ${u(3.4)}"/>`;
    if (r.trouble && show(id)) g += `<text x="${ax}" y="${f(ay + u(5))}" font-size="${u(18)}" class="bang" stroke-width="${u(3)}">!</text>`;
    else if (L.includes("war") && show(id)) g += [["#120e14", 4.4], ["#ff7a70", 2]].map(([c, w]) => `<path d="M${f(ax - u(5))},${f(ay - u(5))} l${u(10)},${u(10)} m0,${-u(10)} l${-u(10)},${u(10)}" stroke="${c}" stroke-width="${u(w)}" stroke-linecap="round"/>`).join("");
    else if (L.includes("ally") && (z > 1 || !plain)) g += [["#120e14", 3.4], ["#8fd19a", 1.7]].map(([c, w]) => `<path d="M${f(ax - u(3))},${ay} m${-u(3.4)},0 a${u(3.4)},${u(3.4)} 0 1,0 ${u(6.8)},0 a${u(3.4)},${u(3.4)} 0 1,0 ${-u(6.8)},0 m${u(5)},0 a${u(3.4)},${u(3.4)} 0 1,0 ${u(6.8)},0 a${u(3.4)},${u(3.4)} 0 1,0 ${-u(6.8)},0" fill="none" stroke="${c}" stroke-width="${u(w)}"/>`).join("");
    if (r.fled && z > 1) g += `<circle cx="${f(x - u(9))}" cy="${f(y - u(12))}" r="${u(3)}" fill="#a796ff" stroke="#120e14" stroke-width="${u(1)}"/>`;
    if (id === keep) g += `<ellipse cx="${x}" cy="${y}" rx="${f(Math.max(11.5, u(17)))}" ry="${f(Math.max(9.6, u(14)))}" fill="none" stroke="#fff5d7" stroke-width="${u(2.4)}"/>`;
    h += `<g data-a="keep" data-id="${id}" style="cursor:pointer" ${dim ? 'opacity=".34"' : ""}>${m}<g pointer-events="none"${L.length ? ` data-sign="${L.join(" ")}"` : ""}>${g}</g></g>`; o.hot.push({ a: "keep", id, x, y: y - 1, n: H.name });
  }
  // who rules each province, by name, where the whole realm fits
  if (z < 4) for (const p in C.PROVINCES) { const Q = C.PROVINCES[p], [x, y] = p === "kess" ? [92, 118] : Q.lab, me = own(p) === "you"; if (z > 2 && p !== sel) { say(x, y, Q.short.toUpperCase(), 13, "pv", 0, `letter-spacing="${u(1.4)}"`); continue; } say(x, y, Q.short.toUpperCase(), z === 1 ? 10 : 13, "pv", 1, `letter-spacing="${u(1.2)}"`); const lost = B.isFallen(s, Q.seat), t = lost ? "Fallen" : me ? "Yours" : C.HOUSES[own(p)] ? C.HOUSES[own(p)].name : ""; if (t) say(x, y + u(z === 1 ? 11.5 : 15), t, z === 1 ? 10 : 12.5, me && !lost ? "by me" : "by", 1); }
  if (keep && C.HOLDINGS[keep]) { const H = C.HOLDINGS[keep]; say(H.x, H.y + Math.max(9, u(20)), H.name.replace(/^the /, ""), 13, "nm on", 1); }
  // what happened: a small stone. The whole realm shows three, a closer look shows them all
  for (const m of B.marksTop ? B.marksTop(s, z === 1 ? 3 : 40) : []) { const c = M.spot(m.at); if (!c || lit) continue; const X = f(c[0] + (C.HOLDINGS[m.at] ? Math.max(5, u(z === 1 ? 9 : 17)) : 0)), Y = f(c[1] + (C.HOLDINGS[m.at] ? Math.max(3, u(z === 1 ? 5 : 9)) : 0)); h += `<g data-a="place" data-id="${m.at}" data-mark="${m.k}" style="cursor:pointer">${stone(m.k, X, Y, n => u(n * (z === 1 ? 0.72 : z < 2 ? 0.86 : 1.05)))}</g>`; if (z > 1) o.hot.push({ a: "place", id: m.at, x: X, y: Y, n: `What happened at ${(C.HOLDINGS[m.at] || C.PLACES[m.at]).name}`, m: 1 }); }
  if (z >= NAMES) for (const k of A.wild(s)) { const c = M.places[k]; h += `<g data-a="place" data-id="${k}" style="cursor:pointer"><circle cx="${c[0]}" cy="${c[1]}" r="${u(18)}" fill="transparent"/><path d="M${f(c[0] - u(3.4))},${c[1]} l${u(3.4)},${-u(3.4)} l${u(3.4)},${u(3.4)} l${-u(3.4)},${u(3.4)}z" fill="#e9dcbc" stroke="#120e14" stroke-width="${u(1.4)}"/></g>`; o.hot.push({ a: "place", id: k, x: c[0], y: c[1], n: C.PLACES[k].name }); if (k !== "rimewater") say(c[0], c[1] + u(12), C.PLACES[k].name.replace(/^the /, ""), z >= 4 ? 12.5 : 11.5, "wd", 1); }
  if (z > 1) { const L = ids.filter(id => id !== keep && (!lit || lit.has(id)) && (z >= 2 || lit || C.HOLDINGS[id].prov === sel || C.HOLDINGS[id].seat)).sort((a, b) => (C.HOLDINGS[b].seat ? 2 : 0) + (R.hold[b].liege === "you" ? 1 : 0) - (C.HOLDINGS[a].seat ? 2 : 0) - (R.hold[a].liege === "you" ? 1 : 0)); for (const id of L) { const H = C.HOLDINGS[id], y = H.y + Math.max(8.6, u(19)); if (say(H.x, y, H.name.replace(/^the /, ""), z < 2 ? 11.5 : 12.5, "nm", z >= 4) && z >= 4) { const src = B.srcOf(id); say(H.x, y + u(13.5), (C.RESOURCES[src] || { name: src }).name, 11, "src", 1, `data-msrc="${src}"`); } } }
  if (z > 1) for (const k in M.waters) { const W = M.waters[k]; if (W.name && W.at) lab += water(W.name, W.at, u(z < 2 ? 11 : 13), u); } if (z > 1) lab += water(M.lake.name, [...M.lake.at, 0], u(z < 2 ? 10.5 : 13), u);
  if (!A.wild(s).includes("fangwood") || z < NAMES) say(190, 22, "Beyond the Teeth", z === 1 ? 11 : 15, "wd", 1); if (s.dark && s.dark.come && !s.dark.broken) say(190, 38, `${C.DARK_NAME.replace(/^the /, "The ")} ${s.dark.lost ? "holds the realm" : "comes south"}`, z === 1 ? 11 : 14, "dk", 1);
  if (z === 1) lab += `<g transform="translate(340 404) scale(.85)" opacity=".8"><path d="M0,-11 L2.4,0 L0,11 L-2.4,0Z" fill="#d8cfb2"/><path d="M-11,0 L0,-2.4 L11,0 L0,2.4Z" fill="#8d8594"/><text x="0" y="-13" font-size="${u(8)}" class="wd" stroke-width="${u(2)}">N</text></g>`;
  const wide = G.BLM.wideSigns(s); return `<svg class="realm-map" viewBox="0 0 360 440" role="img" aria-label="Map of Thalmere">${h}${wide.map(k => `<g data-sign="${k}" pointer-events="none"></g>`).join("")}<g class="lab" pointer-events="none">${lab}</g></svg>`;
}
const water = (n, [x, y, a], px, u) => `<text x="${x}" y="${y}" font-size="${px}" class="wa" stroke-width="${u(3)}" ${a ? `transform="rotate(${a} ${x} ${y})"` : ""}>${esc(n.replace(/^the /, ""))}</text>`;
/* ---- a finger: the nearest place to it, at any zoom. Two too close to tell apart, and the page asks ---- */
A.pick = (cx, cy) => {
  const e = el(); if (!e || !st || !st.hot) return null; const r = e.firstElementChild.getBoundingClientRect(), x = (cx - r.left) / st.pu, y = (cy - r.top) / st.pu, L = st.hot.map(h => ({ ...h, d: Math.hypot(h.x - x, h.y - y) * st.pu + (h.m ? 3 : 0) })).filter(h => h.d < 26).sort((a, b) => a.d - b.d);
  if (L.length) { const two = L.filter(h => h.d - L[0].d < 6 && (h.a !== L[0].a || h.id !== L[0].id)).slice(0, 2); if (st.z < 5 && two.length && L[0].d > 5) return { a: "which", d: { ids: [L[0], ...two].map(h => h.a + ":" + h.id).join(",") } }; return { a: L[0].a, d: { id: L[0].id } }; }
  const p = M.provAt(x, y); return p && p !== "wilds" ? { a: "prov", d: { id: p } } : null;
};
})(window);
