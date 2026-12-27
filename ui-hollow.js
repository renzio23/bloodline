/* v8.2.0 (Renzio's plan, part A): the Hollow as somewhere you go. One door on the Night page, one page behind it. */
function hollowDoor(s) {
  if (!s.origin || !s.hollow || !BL.theFirst) return ""; const o = BL.theFirst(s);
  return `<button class="orowbtn" data-a="sheet" data-s="hollow" data-hollow="1" style="margin:0 0 12px"><span class="grow"><b>Go down to the Hollow</b><br><span class="small dim">${esc(o ? `${BL.firstGiven(o)}'s there.` : "There's nobody down there who'd know you.")}</span></span><span class="dim">›</span></button>`;
}
function firstRow(s) {
  const o = BL.theFirst(s); if (!o) return `<button class="btn hollow" data-a="firstask"><b>Ask somebody to get up</b><span>One person, by name. They won't fight. They'd be company.</span></button>`;
  const g = BL.firstGift(s), L = BL.dbLife(s, BL.dbUniques(s).find(u => u.first) || {});
  return fold("hol-first", `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(o.n)}</b> <span class="small dim">${esc(o.k ? C.FIRST[o.k].what : o.kind)}</span></span><span class="pill hollow">The First</span></span>`,
    `${L.life ? `<p class="small" style="margin:4px 0">${esc(L.life)}</p>` : ""}${L.temper ? `<p class="small muted" style="margin:2px 0"><i>${esc(L.temper)}</i></p>` : ""}<p class="small" style="margin:6px 0 0">${esc(g.t)}: ${esc(g.say)}. <span class="dim">${esc(g.word)}.</span></p>`, "row-fold");
}
function sheetHollow(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back up</b></button>`; if (!s.origin || !s.hollow) return `<h2>The Hollow</h2>${close}`;
  return `<h2>The Hollow</h2>${firstRow(s)}${close}`;
}
