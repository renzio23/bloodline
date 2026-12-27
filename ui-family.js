/* v7.0.0: the family tree and one page a life. The places come from BL.famTree (keepsake.js) at one size of text; the sheet scrolls under a thumb
   rather than shrinking. The dead are in ink. The living are in red. */
"use strict";
const famName = n => BL.given(n || "");
const famYears = r => { const y = r.years.replace(/about /g, "c. ").replace(/^\?$/, "").replace(/–\?$/, "–").replace(/^\??–(?=\d)/, "d. "); return y && !r.dead && !/–/.test(y) ? (/^c/.test(y) ? y : "b. " + y) : y; };
function famTreeBox(s) {
  const T = BL.famTree(s), by = {}, W = T.nw, H = T.nh, l = []; for (const n of T.n) by[n.id] = n;
  const wob = (x, y) => ((x * 13 + y * 7) % 5) - 2;   // a pen, not a ruler
  const kids = {}; for (const [a, b] of T.e) (kids[a] = kids[a] || []).push(by[b]);
  for (const a in kids) { const n = by[a], K = kids[a], x = n.x + W / 2, y0 = n.y + H * (1 + n.sp.length) - 5, ym = K[0].y - 13, xs = K.map(k => k.x + W / 2), lo = Math.min(x, ...xs), hi = Math.max(x, ...xs); l.push(`M${x} ${y0}L${x + wob(x, y0) / 3} ${ym}`); if (hi > lo) l.push(`M${lo} ${ym}Q${(lo + hi) / 2} ${ym + wob(lo, hi)} ${hi} ${ym}`); for (const q of xs) l.push(`M${q} ${ym}L${q + wob(q, ym) / 4} ${K[0].y + 3}`); }
  for (const id of T.sib) { const n = by[id], b = T.n.filter(m => m.d === n.d && m.x < n.x).sort((p, q) => q.x - p.x)[0]; if (b) l.push(`M${b.x + W - 4} ${n.y + 14}L${n.x + 4} ${n.y + 14}`); }
  const lies = id => { const p = BL.famOf(s, id); return p && p.tomb ? ` tomb t${p.tomb.z}` : ""; }, card = (id, x, y, mate) => { const r = BL.famRow(s, id); return `<button class="fp${r.dead ? " dead" : ""}${r.ruled ? " rule" : ""}${r.now ? " now" : ""}${mate ? " mate" : ""}${lies(id)}" data-a="life" data-f="${id}" style="left:${x}px;top:${y}px" aria-label="${esc(r.name)}, ${esc(r.years)}${r.dead ? ", dead" : ""}"><b>${esc(famName(r.name))}</b><i>${(b => b ? `<em class="two">${bannerSVG(b, 13)}</em>` : "")(BL.kidArms(s, id))}${esc(famYears(r))}</i></button>`; };
  const at = by[s.hero.f] || T.n.find(n => n.sp.includes(s.hero.f)) || T.n[0];
  return `<div class="ftwrap"><div class="ftree" data-x="${at.x + W / 2}" data-y="${at.y + H}" tabindex="0" role="group" aria-label="The family tree"><div style="width:${T.w}px;height:${T.h}px">${T.rows.map(r => `<span class="fgen" style="top:${r.y + 12}px"><i>${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"][r.g - 1] || r.g}</i></span>`).join("")}<svg width="${T.w}" height="${T.h}" aria-hidden="true"><path d="${l.join("")}"/></svg>${T.n.map(n => card(n.id, n.x, n.y) + n.sp.map((w, i) => card(w, n.x, n.y + H * (i + 1), 1)).join("")).join("")}</div></div></div>`;
}
function treeCard(s) {
  if (!s.fam || BL.famIds(s).length < 3) return "";
  return `<div class="card famcard" data-keep="1"><h2>${s.house ? `House ${esc(s.house.name)}` : "The family"}</h2>${famTreeBox(s)}<div class="ftside"><button class="chip" data-a="treeside" data-d="-1" hidden></button><p class="tiny dim">Red for the living. Tap a name.</p><button class="chip" data-a="treeside" data-d="1" hidden></button></div></div>`;
}
// opened on whoever rules now, unless you'd moved it
function seatTree() {
  const b = document.querySelector(".ftree"); if (!b || b.dataset.set) return; b.dataset.set = 1; const p = V.treeAt; b.scrollLeft = p ? p[0] : +b.dataset.x - b.clientWidth / 2; b.scrollTop = p ? p[1] : +b.dataset.y - b.clientHeight / 2; treeSides(b);
  b.addEventListener("scroll", () => { V.treeAt = [b.scrollLeft, b.scrollTop]; treeSides(b); }, { passive: true }); b.addEventListener("pointerdown", () => { b.goingTo = null; }, { passive: true }); }
/* v7.0.0 (the review: the fourth child was cut off, and nothing said there was one): the edge of the page is in shadow while there's more past it, and
   under the tree it says who, or how many. A tap goes there */
addEventListener("resize", () => { const b = document.querySelector(".ftree"); if (b && b.dataset.set) treeSides(b); });   // v7.11.0: a turned phone
function treeOut(b, side) { const L = b.goingTo != null ? b.goingTo : b.scrollLeft, R = L + b.clientWidth; return [...b.querySelectorAll(".fp")].filter(f => side < 0 ? f.offsetLeft + f.offsetWidth * 0.35 < L : f.offsetLeft + f.offsetWidth * 0.65 > R); }
function treeSides(b) {
  const w = b.parentNode, C2 = w.parentNode; for (const side of [-1, 1]) { const O = treeOut(b, side), q = C2.querySelector(`[data-a="treeside"][data-d="${side}"]`), n = O.length; w.classList.toggle(side < 0 ? "ml" : "mr", n > 0); if (!q) continue;
    const who = n === 1 ? O[0].querySelector("b").textContent : `${n} more`, t = !n ? "" : side < 0 ? `‹ ${who}` : `${who} ›`; if (q.textContent !== t) { q.textContent = t; q.hidden = !n; if (n) q.setAttribute("aria-label", `${who}, to the ${side < 0 ? "left" : "right"}`); } }
  w.classList.toggle("mt", b.scrollTop > 12); w.classList.toggle("mb", b.scrollTop + b.clientHeight < b.scrollHeight - 12); }
// to the nearest one you can't see, and as many after as fit
function treeGo(side) { const b = document.querySelector(".ftree"); if (!b) return; const O = treeOut(b, side); if (!O.length) return; const f = O.sort((x, y) => side * (x.offsetLeft - y.offsetLeft))[0], far = side < 0 ? f.offsetLeft + f.offsetWidth + 10 - b.clientWidth : f.offsetLeft - 10, x = side < 0 ? Math.max(0, far) : Math.min(b.scrollWidth - b.clientWidth, far); b.goingTo = x; treeSides(b); b.scrollTo({ left: x, behavior: SET.motion ? "smooth" : "auto" }); setTimeout(() => { b.goingTo = null; if (b.isConnected) treeSides(b); }, 700); }   // what it says is where you're going, not every step on the way
/* one life: who they were in a sentence, what they left, and the rest folded under it */
function sheetLife(s) {
  const id = V.lifeF, p = BL.famPage(s, id); if (!p) return `<h2>Not recorded</h2><button class="btn center" data-a="close"><b>Back</b></button>`;
  const r = BL.famRow(s, id), L = BL.famLeft(s, id), chip = x => { const q = BL.famRow(s, x); return q ? bit(() => `<button class="chip fam${q.dead ? " dead" : ""}" data-a="life" data-f="${x}">${esc(famName(q.name))}</button>`) : ""; }, row = (n, ids) => ids.length ? `<div class="famrow"><span class="tiny dim">${n}</span>${ids.map(chip).join("")}</div>` : "";
  const did = p.did.filter(d => d.t), B2 = BL.famBattles(s, id).length, isMe = s.hero.f === id && !s.dead;
  const tb = BL.twoBloods(s, id), ka = tb && BL.kidArms(s, id);   // v7.10.0: both bloods, on one shield
  return `<h2>${esc(p.name)}${p.st ? ` <span class="dim">${esc(p.st)}</span>` : ""}</h2>${tb ? `<div class="hrow" data-bloods="1" style="margin:0 0 8px">${ka ? bannerSVG(ka, 30) : ""}${bit(() => `<p class="small muted grow" style="margin:0">Of House ${esc(s.house.name)} and House ${esc(C.HOUSES[tb.h].name)}</p>`)}</div>` : ""}${bit(() => `<p class="small dim" style="margin:-4px 0 8px">${esc(r.years && !/^\?/.test(r.years) ? `${r.dead && !/^–/.test(r.years) ? "Years " : r.dead ? "Died in year " : "Born in year "}${r.years.replace(/^–/, "").replace(/–\?$/, "")}` : "")}</p>`)}
    ${bit(() => `<p class="famsaid">${esc(BL.famSaid(s, id))}</p>`)}
    ${L.length ? `<label class="lab">${p.dead ? `What ${esc(famName(p.name))} left` : isMe ? "Yours, so far" : "So far"}</label>${L.filter(x => x.k !== "kids").map(x => bit(() => `<p class="small" style="margin:3px 0">${esc(x.t)}</p>`)).join("")}` : ""}
    ${row("Parents", p.pa)}${row("Married", p.m)}${row("Children", p.kids)}
    ${did.length ? fold("lifedid", `What ${esc(famName(p.name))} did <span class="dim small">${did.length}</span>`, `${did.map(d => bit(() => `<p class="small" style="margin:4px 0">${esc(d.t)} <span class="dim">Year ${d.y}</span></p>`)).join("")}${B2 ? bit(() => `<p class="tiny dim" style="margin:6px 0 0">${B2} battle${B2 === 1 ? "" : "s"} in all.</p>`) : ""}`) : ""}
    ${fold("lifefacts", "The record", `<dl class="kv">${p.facts.map(([k, v]) => kv(`${esc(k)}`, () => `${esc(v)}`)).join("")}</dl>`)}
    <button class="btn center" data-a="famtree" style="margin-top:12px"><b>The family tree</b></button><button class="btn center" data-a="close" style="margin-top:8px"><b>Back</b></button>`;
}
/* v7.0.0: what lasts: somewhere for the gold to go, if you like. One page, nothing to keep up */
const LAST_G = [["feast", "A feast"], ["art", "A picture of a battle"], ["talent", "Somebody with a gift"], ["dig", "An old grave"], ["place", "A place, in new stone"], ["field", "A field you won"], ["grave", "Somebody's grave"], ["blade", "An old blade"], ["child", "A child"], ["hall", "Where it started"]];
function sheetLasting(s) {
  const W = BL.lastWays(s), D = BL.lastDone(s), y = BL.yearIn(s), yrs = y > 0 ? s.gold / y : 0, P = V.lastP || "";
  const row = o => { const k = `${o.g}|${o.id}|${o.z}`, on = P === k; return `<button class="btn lastrow${on ? " on" : ""}" data-a="lastpick" data-k="${esc(k)}" ${o.why && !on ? 'data-poor="1"' : ""}><b>${esc(o.n)}</b><span>${fmt(o.c)} gold</span></button>${on ? `<div class="lastask"><p class="small" style="margin:0 0 4px">${esc(o.d)}</p><p class="tiny dim" style="margin:0 0 8px">${esc(o.gain)}</p>${o.why ? `<p class="small" style="margin:0;color:var(--warn)">${esc(o.why)}</p>` : `<button class="btn primary center" data-a="lastdo" data-k="${esc(k)}"><b>Pay ${fmt(o.c)}</b></button>`}</div>` : ""}`; };
  const group = ([g, n]) => { const L = W.filter(o => o.g === g), can = {}; for (const o of L) if (!o.why) can[o.id] = 1; if (!L.length) return ""; const by = []; for (const o of L) { let b = by.find(b => b.id === o.id); if (!b) by.push(b = { id: o.id, name: o.name, L: [] }); b.L.push(o); } by.sort((a, b) => (can[b.id] || 0) - (can[a.id] || 0)); const most = V.lastMore === g ? by.length : 4, cheap = Math.min(...L.map(o => o.c));
    return fold("last-" + g, `<b>${esc(n)}</b> <span class="dim small">from ${fmt(cheap)}</span>`, by.slice(0, most).map(b => `<div class="lastone"><p class="small" style="margin:8px 0 4px"><b>${esc(b.name)}</b></p>${b.L.map(row).join("")}</div>`).join("") + (by.length > most ? `<button class="btn center" data-a="lastmore" data-k="${g}"><b>${by.length - most} more</b></button>` : ""), "row-fold"); };
  return `<h2>What lasts</h2><p class="small muted" style="margin:0 0 8px">You've ${fmt(Math.floor(s.gold))} gold${yrs >= 1.5 ? `, about ${yrs >= 10 ? Math.round(yrs) : yrs.toFixed(1).replace(/\.0$/, "")} years of what comes in` : ""}. None of this is needed. It's paid for once, and it stays.</p>${LAST_G.map(group).join("") || `<p class="small">Nothing yet. Win a field, or bury somebody.</p>`}${D.length ? fold("last-done", `Standing already <span class="dim small">${D.length}</span>`, D.slice(0, 14).map(d => `<p class="small" style="margin:4px 0">${esc(d.t)} <span class="dim">${esc([d.w, d.d].filter(Boolean).join(" · "))}</span></p>`).join("")) : ""}<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
}
// where it's offered: the Treasury and the hearth, and only once there's something to spend
const lastLink = (s, small) => { if (!BL.lastOpen(s)) return ""; if (small) return `<button class="btn hlink" data-a="sheet" data-s="lasting">What lasts</button>`; const y = BL.yearIn(s), n = y > 0 ? Math.floor(s.gold / y) : 0; return `<button class="btn" data-a="sheet" data-s="lasting"><b>What lasts</b><span>${n >= 2 ? `There's ${n} years' income doing nothing` : "Stone, graves, a gift to a child"}</span></button>`; };
