/* v8.2.0 (Renzio's plan, part A): the Hollow as somewhere you go. One door on the Night page, one page behind it, and a page for each of them. */
const deadKey = o => o.k ? "first:" + o.n : (o.own.dk ? "dk:" : "cr:") + (o.own.dk || o.own.cr);
const hall0 = s => s.title >= 4;
function hollowDoor(s) {
  if (!s.origin || !s.hollow || !BL.near) return ""; const o = BL.theFirst(s), N = BL.near(s), who = [o && BL.firstGiven(o)].concat(N.map(BL.deadFirst)).filter(Boolean), L = who.slice(0, 3);
  return `<button class="orowbtn" data-a="sheet" data-s="hollow" data-hollow="1" style="margin:0 0 12px"><span class="grow"><b>${hall0(s) ? "Go down to the Hollow" : "Go out past the last tent"}</b><br><span class="small dim">${esc(!L.length ? "There's nobody there who'd know you. Yet." : `${L.length === 1 ? L[0] : `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}`}${who.length > 3 ? ", and the rest" : ""}`)}</span></span><span class="dim">›</span></button>`;
}
// one of them, as a row you can tap: what they're doing tonight (idle.js)
const deadRow = (s, u, T, pill) => `<button class="orowbtn" data-a="dead" data-k="${esc(u.k)}"><span class="grow"><b>${esc(u.name.split(",")[0])}</b>${pill ? ` <span class="pill hollow">${pill}</span>` : ""}<br><span class="small dim">${esc(T[u.k] || cap1(u.kind))}</span></span><span class="dim">›</span></button>`;
const trickChips = (s, not) => { const L = BL.tricks(s).filter(x => x.k !== not); return L.length ? `<div class="row" style="flex-wrap:wrap;gap:6px;margin:8px 0 0">${L.map(x => `<button class="chip" data-a="trick" data-k="${x.k}">${esc(x.t)}</button>`).join("")}</div>` : ""; };
function sheetHollow(s) {
  const close = t => `<button class="btn center" data-a="close" style="margin-top:12px"><b>${t || (hall0(s) ? "Back up" : "Back to the fire")}</b></button>`; if (!s.origin || !s.hollow) return `<h2>The Hollow</h2>${close()}`;
  if (V.trick) return `<h2>${esc(C.TRICKS[V.trick.k].t)}</h2>${V.trick.t.split("\n\n").map(t => `<p style="margin:8px 0">${esc(t)}</p>`).join("")}<button class="btn center" data-a="trick" data-k="${V.trick.k}" style="margin-top:12px"><b>Again</b></button>${trickChips(s, V.trick.k)}${close("Back")}`;
  const o = BL.theFirst(s), f = o && BL.dbUniques(s).find(u => u.first), T = BL.hollowTonight(s), N = BL.near(s).filter(u => !u.first), far = BL.farDead(s), K = new Set(BL.deadTalk(s).map(t => t.k)), rest = far.concat(BL.dbUniques(s).filter(u => !u.first && !K.has(u.k))), one = BL.farOne(s);
  const E = BL.belowEvenings(s), why = BL.belowWhy(s), M = BL.maskWaits(s), trk = trickChips(s);
  return `<h2>${esc(BL.hollowPlace(s))}</h2>${f ? deadRow(s, f, T, "The First") : `<button class="btn hollow" data-a="firstask"><b>Ask somebody to get up</b><span>One person, by name. They won't fight. They'd be company.</span></button>`}
    ${N.length ? `<h3 class="sub" style="margin-top:12px">The Order</h3>${N.map(u => deadRow(s, u, T)).join("")}` : ""}
    ${rest.length ? fold("hol-rest", `<span class="hrow" style="width:100%"><span class="grow"><b>Everybody else</b></span><span class="pill">${rest.length}</span></span>`, more("holrest", (one ? [one] : []).concat(rest.filter(u => u !== one)).map(u => deadRow(s, u, T)), 8), "row-fold") : ""}
    ${E.length ? `<h3 class="sub" style="margin-top:12px">This evening</h3>${E.map(e => `<button class="orowbtn" data-a="below" data-k="${esc(e.k)}"><span class="grow"><b>${esc(e.t)}</b><br><span class="small dim">${esc(e.d)}</span></span><span class="dim">›</span></button>`).join("")}` : why === "You've had your evening." ? `<p class="small dim" style="margin:10px 0 0">You've had your evening.</p>` : ""}
    ${M ? `<button class="btn hollow" ${M.ready ? 'data-a="below" data-k="be_mask"' : "disabled"}><b>The box under the stair</b><span>${M.ready ? `Take up ${esc(M.n.replace(/^The /, "the "))}'s mask.` : "Too soon. People would put two and two together."}</span></button>` : ""}
    ${trk ? `<h3 class="sub" style="margin-top:12px">For nothing</h3>${trk}` : ""}${close()}`;
}
// v8.2.0: somebody's page. Who they were, what they're for, and what they remember
function sheetDead(s) {
  const u = BL.deadBy(s, V.dead), close = t => `<button class="btn center" data-a="close" style="margin-top:12px"><b>${t || "Back"}</b></button>`; if (!u) return `<p class="small muted">There's nobody by that name down here now.</p>${close()}`;
  const nm = BL.deadFirst(u), talk = BL.deadTalk(s).some(t => t.k === u.k), A = V.ask;
  if (A && talk) return askPage(s, u, nm, A) + close();
  const L = BL.dbLife(s, u), H = s.hollow, p = (BL.dbSync(s) || []).find(p => p.k === u.k && !p.end), near = BL.isNear(s, u.k), M = BL.marshal && BL.marshal(s) === u.name, g = u.first && BL.firstGift(s), past = talk ? BL.pastRulers(s) : [];
  const can = !u.f && !M && (u.kind === "death knight" ? "marshal" : u.c && BL.marshalCands && BL.marshalCands(s).includes(u.c) ? "flmarshal" : ""), full = !near && BL.near(s).length >= BL.NEAR;
  return `<h2>${esc(u.name.split(",")[0])} ${u.first ? '<span class="pill hollow">The First</span>' : M ? '<span class="pill gold">Marshal</span>' : ""}</h2><p class="small dim" style="margin:0 0 6px">${esc(cap1(u.f ? C.FIRST[u.f.k].what : u.kind))}</p>
    ${L.life ? `<p class="small" style="margin:4px 0">${esc(L.life)}</p>` : ""}${L.temper ? `<p class="small muted" style="margin:4px 0"><i>${esc(L.temper)}</i></p>` : ""}
    ${g ? `<p class="small" style="margin:6px 0">${esc(g.t)}: ${esc(g.say)}. <span class="dim">${esc(g.word)}.</span></p>` : L.want ? `<p class="small muted" style="margin:4px 0">${esc(L.want)}</p>` : ""}
    ${u.kind === "death knight" && !u.first ? dkGiftLine(s, u.name) : ""}
    ${talk && !BL.belowWhy(s) ? `<button class="btn" data-a="below" data-k="be_sit:${esc(u.k.replace(/:/g, "~"))}"><b>Spend the evening with ${BL.deadSex(u) === "f" ? "her" : "him"}</b><span>You've one a season.</span></button>` : ""}
    ${talk ? bit(() => { const o = BL.lessonOf(s, u), w = o && BL.lessonWhy(s, u); return o ? `<button class="btn" data-a="below" data-k="le_son:${esc(u.k.replace(/:/g, "~"))}" ${w ? "disabled" : ""}><b>Ask for a lesson</b><span>${esc(w || o.say)}</span></button>` : ""; }) : ""}
    ${past.length ? `<h3 class="sub" style="margin-top:12px">Ask ${BL.deadSex(u) === "f" ? "her" : "him"} about</h3>${more("deadpast", past.map(r => `<button class="orowbtn" data-a="deadask" data-i="${r.i}"><span class="grow"><b>${esc(r.now ? "You" : r.name)}</b> <span class="small dim">${esc(r.now ? "when you were younger" : BL.rulerRel(s, r))}</span></span><span class="dim">›</span></button>`), 3)}` : ""}
    ${p && p.deeds.length ? fold("dead-deeds", `<b>What ${BL.deadSex(u) === "f" ? "she" : "he"}'s done</b>`, `<ul class="small" style="margin:4px 0 4px 16px;padding:0">${p.deeds.slice(-8).map(d => `<li style="margin:2px 0">${esc(d)}</li>`).join("")}</ul>`, "row-fold") : ""}
    ${u.first || !talk ? "" : `<button class="btn" data-a="deadnear" data-k="${esc(u.k)}" data-on="${near ? 0 : 1}" ${full ? "disabled" : ""}><b>${near ? "Let them go back down" : "Bring them into the Order"}</b><span>${near ? "They're still yours." : full ? "There are five already." : "The five who speak first, and who are there when you come down."}</span></button>`}
    ${can ? `<button class="btn" data-a="${can}" data-n="${esc(u.name)}"><b>Make ${esc(nm)} Marshal</b><span>Of ${esc(BL.armyName(s))}</span></button>` : ""}${close()}`;
}
function askPage(s, u, nm, A) {
  const r = BL.pastRulers(s).find(r => r.i === A.i); if (!r) return ""; const Q = BL.askWhat(s, u, A.i), a = A.q ? BL.askPast(s, u, A.i, A.q, A.n) : null, q = Q.find(q => q.k === A.q);
  const btn = x => `<button class="btn" data-a="deadask" data-i="${A.i}" data-q="${x.k}"><b>${esc(x.t)}</b></button>`;
  return `<h2>${esc(r.now ? "You" : r.name)}</h2>${a ? `<p class="small dim" style="margin:0 0 6px">${esc(q ? q.t : "")}</p>${a.t.split("\n\n").map(t => `<p style="margin:8px 0">${esc(t)}</p>`).join("")}${a.more ? `<button class="btn primary center" data-a="deadask" data-i="${A.i}" data-q="${A.q}" data-n="${A.n + 1}"><b>What else?</b></button>` : ""}` : Q.length ? "" : `<p class="small muted">${esc(cap1(nm))} waits, and you can't think how to ask it.</p>`}${Q.filter(x => x.k !== A.q).map(btn).join("")}`;
}
// who they were, on the night they got up (circle.js)
const whoCard = (s, m) => `<h1 class="arise-t">${esc(m.title)}</h1><p class="arise-ft"><b class="gold">${esc(m.name)}</b></p><p>${esc(m.line)}</p>${m.temper ? `<p class="small muted"><i>${esc(m.temper)}</i></p>` : ""}${m.more ? `<p class="small dim">${esc(m.more.length === 1 ? m.more[0] : `${m.more.slice(0, 3).join(", ")}${m.more.length > 3 ? `, and ${m.more.length - 3} more`: ""}`)} got up too.</p>` : ""}`;
