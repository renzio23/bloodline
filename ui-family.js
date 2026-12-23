/* v7.0.0: the family tree and one page a life. The places come from BL.famTree (keepsake.js) at one size of text; the sheet scrolls under a thumb
   rather than shrinking. The dead are in ink. The living are in red. */
"use strict";
const famName = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady|King|Queen) /, "").split(" ")[0];
const famYears = r => { const y = r.years.replace(/about /g, "c. ").replace(/^\?$/, "").replace(/–\?$/, "–").replace(/^\??–(?=\d)/, "d. "); return y && !r.dead && !/–/.test(y) ? (/^c/.test(y) ? y : "b. " + y) : y; };
function famTreeBox(s) {
  const T = BL.famTree(s), by = {}, W = T.nw, H = T.nh, l = []; for (const n of T.n) by[n.id] = n;
  const wob = (x, y) => ((x * 13 + y * 7) % 5) - 2;   // a pen, not a ruler
  const kids = {}; for (const [a, b] of T.e) (kids[a] = kids[a] || []).push(by[b]);
  for (const a in kids) { const n = by[a], K = kids[a], x = n.x + W / 2, y0 = n.y + H * (1 + n.sp.length) - 5, ym = K[0].y - 13, xs = K.map(k => k.x + W / 2), lo = Math.min(x, ...xs), hi = Math.max(x, ...xs); l.push(`M${x} ${y0}L${x + wob(x, y0) / 3} ${ym}`); if (hi > lo) l.push(`M${lo} ${ym}Q${(lo + hi) / 2} ${ym + wob(lo, hi)} ${hi} ${ym}`); for (const q of xs) l.push(`M${q} ${ym}L${q + wob(q, ym) / 4} ${K[0].y + 3}`); }
  for (const id of T.sib) { const n = by[id], b = T.n.filter(m => m.d === n.d && m.x < n.x).sort((p, q) => q.x - p.x)[0]; if (b) l.push(`M${b.x + W - 4} ${n.y + 14}L${n.x + 4} ${n.y + 14}`); }
  const card = (id, x, y, mate) => { const r = BL.famRow(s, id); return `<button class="fp${r.dead ? " dead" : ""}${r.ruled ? " rule" : ""}${r.now ? " now" : ""}${mate ? " mate" : ""}" data-a="life" data-f="${id}" style="left:${x}px;top:${y}px" aria-label="${esc(r.name)}, ${esc(r.years)}${r.dead ? ", dead" : ""}"><b>${esc(famName(r.name))}</b><i>${esc(famYears(r))}</i></button>`; };
  const at = by[s.hero.f] || T.n.find(n => n.sp.includes(s.hero.f)) || T.n[0];
  return `<div class="ftree" data-x="${at.x + W / 2}" data-y="${at.y + H}" tabindex="0" role="group" aria-label="The family tree"><div style="width:${T.w}px;height:${T.h}px">${T.rows.map(r => `<span class="fgen" style="top:${r.y + 12}px"><i>${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"][r.g - 1] || r.g}</i></span>`).join("")}<svg width="${T.w}" height="${T.h}" aria-hidden="true"><path d="${l.join("")}"/></svg>${T.n.map(n => card(n.id, n.x, n.y) + n.sp.map((w, i) => card(w, n.x, n.y + H * (i + 1), 1)).join("")).join("")}</div></div>`;
}
function treeCard(s) {
  if (!s.fam || BL.famIds(s).length < 3) return "";
  return `<div class="card famcard" data-keep="1"><h2>${s.house ? `House ${esc(s.house.name)}` : "The family"}</h2>${famTreeBox(s)}<p class="tiny dim" style="margin:6px 0 0">Red for the living. Tap a name.</p></div>`;
}
// opened on whoever rules now, unless you'd moved it
function seatTree() { const b = document.querySelector(".ftree"); if (!b || b.dataset.set) return; b.dataset.set = 1; const p = V.treeAt; b.scrollLeft = p ? p[0] : +b.dataset.x - b.clientWidth / 2; b.scrollTop = p ? p[1] : +b.dataset.y - b.clientHeight / 2; b.addEventListener("scroll", () => { V.treeAt = [b.scrollLeft, b.scrollTop]; }, { passive: true }); }
/* one life: who they were in a sentence, what they left, and the rest folded under it */
function sheetLife(s) {
  const id = V.lifeF, p = BL.famPage(s, id); if (!p) return `<h2>Not recorded</h2><button class="btn center" data-a="close"><b>Back</b></button>`;
  const r = BL.famRow(s, id), L = BL.famLeft(s, id), chip = x => { const q = BL.famRow(s, x); return q ? `<button class="chip fam${q.dead ? " dead" : ""}" data-a="life" data-f="${x}">${esc(famName(q.name))}</button>` : ""; }, row = (n, ids) => ids.length ? `<div class="famrow"><span class="tiny dim">${n}</span>${ids.map(chip).join("")}</div>` : "";
  const did = p.did.filter(d => d.t), B2 = BL.famBattles(s, id).length, isMe = s.hero.f === id && !s.dead;
  return `<h2>${esc(p.name)}${p.st ? ` <span class="dim">${esc(p.st)}</span>` : ""}</h2><p class="small dim" style="margin:-4px 0 8px">${esc(r.years && !/^\?/.test(r.years) ? `${r.dead && !/^–/.test(r.years) ? "Years " : r.dead ? "Died in year " : "Born in year "}${r.years.replace(/^–/, "").replace(/–\?$/, "")}` : "")}</p>
    <p class="famsaid">${esc(BL.famSaid(s, id))}</p>
    ${L.length ? `<label class="lab">${p.dead ? `What ${esc(famName(p.name))} left` : isMe ? "Yours, so far" : "So far"}</label>${L.filter(x => x.k !== "kids").map(x => `<p class="small" style="margin:3px 0">${esc(x.t)}</p>`).join("")}` : ""}
    ${row("Parents", p.pa)}${row("Married", p.m)}${row("Children", p.kids)}
    ${did.length ? fold("lifedid", `What ${esc(famName(p.name))} did <span class="dim small">${did.length}</span>`, `${did.map(d => `<p class="small" style="margin:4px 0">${esc(d.t)} <span class="dim">Year ${d.y}</span></p>`).join("")}${B2 ? `<p class="tiny dim" style="margin:6px 0 0">${B2} battle${B2 === 1 ? "" : "s"} in all.</p>` : ""}`) : ""}
    ${fold("lifefacts", "The record", `<dl class="kv">${p.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`)}
    <button class="btn center" data-a="famtree" style="margin-top:12px"><b>The family tree</b></button><button class="btn center" data-a="close" style="margin-top:8px"><b>Back</b></button>`;
}
