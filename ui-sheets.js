/* Bloodline UI, pop-ups (sheets) and pickers: renderSheet, the contract board, Send a lord, the treasury, recruiting.
   v2.0.3: ui.js split by tab. These files share one scope with ui.js (plain scripts, no wrapper: their top-level names are
   visible to each other), hold only function declarations, and load before ui.js, which runs everything else. */
"use strict";
/* v2.7.12 (Renzio's pick from my list): find anyone. One search over everyone the game names: your family, council,
   Pillars, captains and lieutenants, wards and prisoners, your sworn lords and the realm's lords, the great houses' families
   and staff, and the named dead. Tap a result to go where they live. */
function findPeople(s) {
  const out = [], add = (name, role, a) => { if (name) out.push({ name: String(name), role, a }); };
  const go = (t, v) => `data-a="goto" data-t="${t}" data-v="${v}"`;
  const HNm2 = h => C.HOUSES[h] ? `House ${C.HOUSES[h].name}` : "";
  const sp = BL.spouse && BL.spouse(s); if (sp) add(sp.name, "your spouse", go("court", "family"));
  for (const k of (s.dyn && s.dyn.kids) || []) add(k.name, `your ${k.sex === "f" ? "daughter" : "son"}${k.dead ? " (dead)" : ""}`, go("court", "family"));
  for (const k of (s.dyn && s.dyn.sibs) || []) add(k.name, `your ${k.sex === "f" ? "sister" : "brother"}`, go("court", "family"));
  for (const w of (s.dyn && s.dyn.wards) || []) add(w.name, w.hostage ? "a hostage at your court" : "your ward", go("court", "family"));
  if (s.realm && BL.atWar(s).length) add("Your wars", BL.atWar(s).map(HNm2).join(", "), `data-a="warsopen"`);
  if (s.roll && s.roll.fell.length + s.roll.done.length) add("The roll", "captains who fell, and who followed", `data-a="rollopen"`);
  for (const c of BL.keptKin(s)) add(c.name, "raised in your hall for a debt", `data-a="keptopen" data-h="${c.h}" data-n="${esc(c.name)}"`);
  const K = s.court;
  if (K) {
    for (const [k, c] of Object.entries(K.seats || {})) if (c && c.name) add(c.name, `your council: ${(C.SEATS && C.SEATS[k] && C.SEATS[k].name) || k}`, `data-a="councilopen" data-k="${k}"`);
    for (const w of K.wall || []) add(w.name, w.keeper ? "First Pillar" : "one of your Pillars", `data-a="pillar" data-id="${w.id}"`);
    for (const p of K.prisoners || []) add(p.name, "in your cells", go("court", "council"));
    // v3.2.4: those waiting at court for a council seat, and the veterans who stood out
    for (const [k, L] of Object.entries(K.cands || {})) for (const c of L || []) if (c && c.name) add(c.name, `waiting at court for the ${(C.SEATS && C.SEATS[k] && C.SEATS[k].name) || k}'s seat`, `data-a="councilopen" data-k="${k}"`);
  }
  for (const x of (s.realm && s.realm.standouts) || []) if (x && x.name) add(x.name, "a veteran who stood out (Army, officers)", go("army", ""));
  for (const c of s.companies || []) {
    if (c.captain) add(c.captain.name, `captain of ${c.name || "a company"}`, `data-a="capopen" data-id="${c.id}"`);
    for (const l of c.lts || []) add(l.name, `lieutenant in ${c.name || "a company"}`, `data-a="capopen" data-id="${c.id}"`);
  }
  for (const [id, r] of Object.entries((s.realm && s.realm.hold) || {})) {
    if (C.HOLDINGS[id]) add(C.HOLDINGS[id].name, `${(C.KIND_NAMES[C.HOLDINGS[id].kind] || "keep").toLowerCase()}, ${C.PROVINCES[C.HOLDINGS[id].prov].short} · ${r.liege === "you" ? "yours" : C.HOUSES[r.liege] ? HNm2(r.liege) : "nobody's"}`, `data-a="keep" data-id="${id}"`);   // v5.6.0: places too
    const L = r.lord; if (!L || !L.name) continue; const where = C.HOLDINGS[id] ? C.HOLDINGS[id].name : id;
    add(L.name, r.liege === "you" ? `your sworn lord, ${where}` : `lord of ${where}${C.HOUSES[r.liege] ? `, sworn to ${HNm2(r.liege)}` : ""}`, r.liege === "you" ? go("court", "lords") : C.HOUSES[r.liege] ? `data-a="lore" data-h="${r.liege}"` : go("realm", "map"));
  }
  if (window.BLA && s.realm) for (const k of BLA.wild(s)) add(C.PLACES[k].name.replace(/^the /, "The "), `${C.PLACES[k].kind.toLowerCase()}, ${C.PLACES[k].wild ? "beyond the Teeth" : C.PROVINCES[C.PLACES[k].prov].short}`, `data-a="place" data-id="${k}"`);   // v7.0.0
  for (const [h, H] of Object.entries((s.realm && s.realm.houses) || {})) {
    for (const f of H.fam || []) if (!f.dead && f.role !== "away") add(f.name, `${f.role || "kin"}, ${HNm2(h)}`, `data-a="lore" data-h="${h}"`);
    for (const [k, p] of Object.entries(H.staff || {})) if (p && p.name && !p.dead) add(p.name, `${k === "arms" ? "master-at-arms" : k}, ${HNm2(h)}`, `data-a="lore" data-h="${h}"`);
  }
  for (const u of (BL.dbUniques ? BL.dbUniques(s) : [])) add(u.name, `${u.kind}, one of your dead`, `data-a="sheet" data-s="deadbook"`);
  // v3.0.4 (Renzio: "Tobias Orrin was not in Find anyone"): the Pillars who left, and your rivals
  if (BL.bookSync && s.court) for (const pg of BL.bookSync(s)) if (pg.end && !(s.court.wall || []).some(w => w.id === pg.id)) add(pg.name, `once of your Pillars: ${(pg.end.t || "gone").replace(/\.$/, "").toLowerCase()}`, `data-a="sheet" data-s="book"`);
  for (const w of (s.dep && s.dep.witches) || []) if (w.known && w.status === "free") add(w.name, `a witch, near ${HNm(w.where)}`, go("court", "shadows"));   // v7.0.0
  for (const r of (s.dep && s.dep.rivals) || []) if (!r.done) add(r.name, "your rival (the ledger)", go("court", "shadows"));
  const seen = new Set(); return out.filter(x => { const k = x.name + "|" + x.role; if (seen.has(k)) return false; seen.add(k); return true; });
}
// v5.6.0: when this life last left the phone. Kept in the life itself, so it's still true after an import
function bkpLine(s) {
  const n = s.bkp ? s.turn - s.bkp.t : 0; if (!s.bkp) return "This life has never been backed up outside the game.";
  return `Last ${s.bkp.how === "copy" ? "copied" : "exported"} ${n < 1 ? "this season" : n < 8 ? `${n} season${n === 1 ? "" : "s"} ago` : `${Math.floor(n / 4)} years ago`} (${esc(s.bkp.d)}).`;
}
function findRows(s, q) {
  q = String(q || "").trim().toLowerCase(); if (q.length < 2) return `<p class="tiny dim">Type two letters or more of a name.</p>`;
  const L = findPeople(s).filter(x => x.name.toLowerCase().includes(q) || x.role.toLowerCase().includes(q));
  if (!L.length) return `<p class="small dim">Nobody and nowhere by that name.</p>`;
  return L.slice(0, 25).map(x => `<button class="btn" ${x.a}><b>${esc(x.name)}</b><span>${esc(x.role)}</span></button>`).join("") + (L.length > 25 ? `<p class="tiny dim">${L.length - 25} more: type more of the name.</p>` : "");
}
// v3.0.7 (Renzio OK'd: "peace on terms"): gold, a keep, a hostage or a marriage
// v5.3.0: your wars. One page each: how it stands, what it's for, how you fight it, and the two ways it ends
function sheetWars(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, L = s.realm ? BL.atWar(s).sort((a, b) => BL.houseStrength(s, b) - BL.houseStrength(s, a)) : [];
  if (!L.length) return `<h2>Your wars</h2><p class="small muted">Nobody is at war with you.</p>${close}`;
  const you = BL.yourStrength(s), page = h => { const W = s.realm.houses[h], K = BL.warBook(s, h), str = BL.houseStrength(s, h), wy = W.weary || 0, eyes = BL.warEyes(s, h), T = s.realm.threats.filter(t => t.house === h), A = BL.warAims(s, h), why = BL.warAimWhy(s, h), white = BL.whitePeace(s, h), names = l => l.map(id => esc(HNm(id))).join(", ");
    const aim = a => `<button class="btn" data-a="waraim" data-h="${h}" data-k="${a.k}" data-id="${a.id || ""}" ${why ? "disabled" : ""}><b>${esc(a.t)}</b><span>${a.id ? `${fmt(BL.defenders(s, a.id).field)} in the field, ${fmt(BL.defenders(s, a.id).gar)} on the walls` : "Hold every keep for two years"}</span></button>`;
    const yw = BL.warWhy(s, h);
    return `<p class="small" style="margin:0 0 6px"><b>${esc(yw.t)}</b></p><dl class="kv">${yw.k === "old" ? "" : `<dt>${yw.yours ? "Begun by" : "They want"}</dt><dd>${yw.yours ? "You" : esc(BL.warWant(s, h))}</dd>`}<dt>Swords</dt><dd>${fmt(str)} against your ${fmt(you)}</dd><dt>They are</dt><dd>${wy < 3 ? "fresh" : wy < 7 ? "tiring" : wy < 11 ? "weary of it" : "close to breaking"}</dd>${K.d ? `<dt>Since</dt><dd>${esc(K.d)}${K.fights ? ` · won ${K.won} of ${K.fights} battle${K.fights === 1 ? "" : "s"}${K.late ? " since we began counting" : ""}` : ""}</dd>` : ""}${K.dead || K.slain || K.lent ? `<dt>Cost</dt><dd>${fmt(K.dead)} of your men down${K.lent ? `, ${fmt(K.lent)} of your lords' and friends'` : ""}, ${fmt(K.slain)} of theirs</dd>` : ""}${K.took.length ? `<dt>Taken</dt><dd>${names(K.took)}</dd>` : ""}${K.lost.length ? `<dt>Lost</dt><dd>${names(K.lost)}</dd>` : ""}</dl>
      ${T.map(t => `<button class="btn" data-a="keep" data-id="${t.id}"><b>${esc(HNm(t.id))} is besieged</b><span>${fmt(t.men)} men. It can hold ${t.left} more season${t.left === 1 ? "" : "s"}.</span></button>`).join("")}${eyes ? `<button class="btn" data-a="keep" data-id="${eyes}"><b>They'd come for ${esc(HNm(eyes))}</b><span>Your weakest gate within their reach: ${fmt(s.realm.hold[eyes].gar || 0)} men on the walls.</span></button>` : ""}
      <label class="lab">What it's for</label>${K.aim ? `<p class="small" style="margin:0 0 6px;color:var(--gold)">${esc(cap1(BL.aimText(K.aim)))}. Then you go home.</p>` : `<p class="small muted" style="margin:0 0 6px">You haven't said. Name it, stop when you have it, and your captains will remember that you did.</p>`}
      ${why ? `<p class="tiny dim" style="margin:0 0 6px">${esc(why)}</p>` : fold("waraim-" + h, K.aim ? "Change it" : "Say what it's for", more("wara" + h, A.map(aim), 4), "row-fold")}
      <label class="lab">How you fight it</label><div class="seg">${Object.entries(C.WAR_HOW).map(([k, o]) => `<button data-a="warhow" data-h="${h}" data-k="${k}" class="${K.how === k ? "on" : ""}" ${K.how !== k && BL.warHowWhy(s, h, k) ? "disabled" : ""}>${o.name}</button>`).join("")}</div>
      <p class="tiny dim" style="margin:6px 0 10px">${C.WAR_HOW[K.how].desc}${K.how === "press" ? ` ${fmt(BL.warPressCost(s, h))} gold a season.` : ""}${Object.keys(C.WAR_HOW).filter(k => k !== K.how && BL.warHowWhy(s, h, k)).map(k => ` ${C.WAR_HOW[k].name}: ${esc(BL.warHowWhy(s, h, k).replace(/^./, c => c.toLowerCase()))}`).join("")}</p>
      <div class="row">${A.some(a => a.id) && !s.siege ? `<button class="btn center" data-a="waropen" data-id="${K.aim && K.aim.id && A.some(a => a.id === K.aim.id) ? K.aim.id : ""}"><b>March</b><span>${K.aim && K.aim.id && A.some(a => a.id === K.aim.id) ? `On ${esc(HNm(K.aim.id))}` : "Choose a keep"}</span></button>` : ""}<button class="btn center" data-a="peace" data-h="${h}"><b>Make peace</b><span>From ${fmt(white ? white.cost : BL.peaceCost(s, h))} gold</span></button></div>`; };
  return `<h2>${L.length > 1 ? "Your wars" : `War with House ${esc(C.HOUSES[L[0]].name)}`}</h2>${L.length > 1 ? ptabs("wars", L.map(h => [h, esc(C.HOUSES[h].name), page(h)])) : page(L[0])}${close}`;
}
// v6.0.0: the empty keep, who'd speak for you, and every way to it
// v6.0.0: home. Tonight, the people you'd miss, and the house itself
function sheetHearth(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, H = BL.hearth(s); if (!H) return `<h2>Home</h2><p class="small muted">You haven't got one yet.</p>${close}`;
  const w = BL.eveningWhy(s), C1 = BL.callers(s), E1 = BL.evenings(s), N = BL.hearthNews(s), P = BL.circle(s), F = BL.hearthFolk(s), T = BL.hearthThings(s), M = BL.hearthMarks(s), D = BL.hearthDays(s);
  const night = `${C1.length ? `<h3 class="sub" style="margin-top:0">Waiting for a word</h3>${C1.map(c => `<button class="btn" data-a="caller" data-q="${esc(c.q)}"><b>${esc(c.t)}</b><span>${c.left > 1 ? `Will wait ${c.left} seasons.` : c.fade ? "Goes home after this season." : "Will come and find you after this season."}</span></button>`).join("")}` : ""}
    ${w ? `<p class="small muted" style="margin:8px 0">${esc(w)}${s.hh && s.hh.last === s.turn ? " There's one a season." : ""}</p>` : `<h3 class="sub" style="margin-top:${C1.length ? 14 : 0}px">This evening</h3>${E1.map(e => `<button class="btn" data-a="evening" data-k="${e.k}"><b>${esc(e.t)}</b><span>${esc(e.d)}</span></button>`).join("")}<p class="tiny dim" style="margin:6px 0 0">One a season. It isn't an action, and it doesn't use one.</p>`}`;
  const people = `${N.length ? `<p class="small" style="margin:0 0 8px">${esc(N[0].t)}</p>` : ""}${more("hhppl", P.map(p => `<div style="padding:7px 0;border-top:1px solid rgba(255,255,255,.06)"><div class="hrow"><b class="grow">${esc(p.name)}</b><span class="tiny dim">${esc(p.bond)}</span></div><p class="tiny muted" style="margin:1px 0 0">${esc(p.who)}${p.now ? `. ${esc(p.now)}` : ""}</p>${p.want === "?" ? `<p class="tiny dim" style="margin:1px 0 0">You haven't asked what they want.</p>` : p.want ? `<p class="tiny" style="margin:1px 0 0;color:var(--gold)">Wants: ${esc(p.want.charAt(0).toLowerCase() + p.want.slice(1))}</p>` : ""}</div>`), 7)}`;
  const li = t => `<p class="small" style="margin:5px 0">${t}</p>`, kids = [...new Set(M.map(m => m.n))];
  const house = `${F.length ? `<h3 class="sub" style="margin-top:0">Who's in</h3>${more("hhfolk", F.map(f => li(`<b>${esc(f.n)}.</b> <span class="muted">${esc(f.d)}</span>`)), 4)}` : ""}
    ${T.length ? fold("hhwall", `<span class="hrow" style="width:100%"><span class="grow"><b>On the wall, and about the place</b></span><span class="pill">${T.length}</span></span>`, more("hhthings", T.map(t => li(`${esc(t.t)}.${t.y ? ` <span class="dim">Year ${t.y}</span>` : ""}`)), 8), "row-fold") : `<p class="small muted">There's nothing on the walls yet. It's quite a good wall.</p>`}
    ${kids.length ? fold("hhdoor", `<span class="hrow" style="width:100%"><span class="grow"><b>The kitchen door</b></span><span class="pill">${M.length} mark${M.length === 1 ? "" : "s"}</span></span>`, kids.slice(-8).map(n => li(`<b>${esc(n)}</b> <span class="muted">${M.filter(m => m.n === n).map(m => `at ${m.a}`).join(", ")}</span>`)).join(""), "row-fold") : ""}
    ${D.length ? fold("hhdays", `<span class="hrow" style="width:100%"><span class="grow"><b>Nights people still talk about</b></span><span class="pill">${D.length}</span></span>`, D.slice(0, 8).map(d => li(`${esc(d.t.replace(/\.$/, ""))}: ${esc(d.how)}. <span class="dim">Year ${d.y}</span>`)).join(""), "row-fold") : ""}${lastLink(s)}`;
  return `<h2>${esc(H.name)}</h2>${H.mine && !H.dead ? `<div class="room in">${roomPic(s, homeFacts(s, "hearth"), H.name)}</div>` : ""}<p class="small muted" style="margin:0 0 8px">${esc(BL.hearthLine(s))}</p>${ptabs("hearth", [["night", C1.length ? `Tonight · ${C1.length}` : "Tonight", night], ["people", "People", people], ["house", "The house", house]], { first: "night" })}${close}`;
}
// v6.0.0: the lists. What's on, how you've done, who you keep meeting, and the roll of your own
function sheetLists(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, c = BL.listsOn(s), A = BL.actions(s), a = A.find(x => x.id === "lists"), t = A.find(x => x.id === "tourney"), R = BL.listsRec(s), K = BL.listsKnown(s), o = s.ty && s.ty.own, roll = (s.ty && s.ty.roll) || [];
  const now = `${c && c.kind !== "own" ? `<h3 class="sub" style="margin-top:0">${esc(c.name)}</h3><p class="small" style="margin:0 0 6px">${esc(BL.listsWord(s, c))}</p><p class="small muted" style="margin:0 0 8px"><b>${esc(C.LISTS[c.disc].name)}.</b> ${esc(C.LISTS[c.disc].d)}</p><button class="btn primary" data-a="listsgo" data-k="lists" ${a && a.ok ? "" : "disabled"}><b>Go and see</b><span>${esc(a && a.ok ? "An action. Ride, send somebody, or watch. You can choose when you're there." : (a && a.why) || c.why)}</span></button>` : c ? "" : `<p class="small muted" style="margin:0 0 8px">${s.title >= 6 && s.crown && s.crown.house === "you" ? "Nothing's on. A great house holds one most springs. The rest of the year, it's on if you say it's on." : `Nothing's on. There's a lord's lists in the spring, the long meadow in the summer, and a melee in ${esc(BL.home(s).town)} when the harvest's in.`}</p>`}
    ${t ? `<button class="btn${c && c.kind === "own" ? " primary" : ""}" data-a="listsgo" data-k="tourney" ${t.ok ? "" : "disabled"}><b>${esc(t.name)}</b><span>${esc(t.desc)}${t.ok ? "" : ` <span class="dim">${esc(t.why)}</span>`}</span></button>` : ""}`;
  const you = R || K.length ? `${R ? `<p class="small" style="margin:0 0 8px">Entered ${R.in}, won ${R.won}. ${R.w} bout${R.w === 1 ? "" : "s"} won, ${R.l} lost.</p>` : ""}${more("listsk", K.map(k => `<div class="hrow small" style="margin:5px 0"><span class="grow">${esc(k.name)}${k.last ? `<br><span class="dim">${k.last[0] === "w" ? "Beaten" : "Beat you"} at ${esc(k.last[1])}, year ${k.last[2]}</span>` : ""}</span><span class="${k.w > k.l ? "good" : k.l > k.w ? "bad" : "dim"}">${k.w}–${k.l}</span></div>`), 8)}` : "";
  const mine = o ? `<h3 class="sub" style="margin-top:0">${esc(o.n)}</h3><p class="small muted" style="margin:0 0 6px">Every ${C.SEASONS[o.se].toLowerCase()}, since ${esc(o.by)} said yes to a child in year ${o.y0}.</p>${more("listsr", BL.listsRoll(s).map(r => `<div class="hrow small" style="margin:4px 0"><span class="dim" style="min-width:56px">Year ${r.y}</span><span class="grow">${r.none ? `<span class="dim">Not held</span>` : `${esc(r.c)}${r.by !== s.hero.name ? ` <span class="dim">(${esc(r.by.split(" ")[0])}'s day)</span>` : ""}`}</span></div>`), 10)}` : roll.length ? more("listsr", roll.map(r => `<div class="hrow small" style="margin:4px 0"><span class="dim" style="min-width:56px">Year ${r.y}</span><span class="grow">${esc(r.c)}<br><span class="dim">${esc(r.o)}</span></span></div>`), 8) : "";
  return `<h2>The lists</h2>${ptabs("lists", [["now", "What's on", now], ["you", "You", you], ["roll", o ? "The roll" : "Who won", mine]], { first: "now" })}${close}`;
}
function sheetLand(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, H = BL.home(s), W = BL.landWays(s); if (!W.length) return `<h2>${esc(H.grant)}</h2><p class="small muted">${s.title >= 4 ? "It has a lord." : "It isn't to be had just now."}</p>${close}`;
  const L = BL.landWords(s), n = BL.landCount(s);
  return `<h2>${esc(H.grant)}</h2><p class="small muted" style="margin:0 0 6px">A keep with no lord, in ${esc(H.patronShort)}'s gift. None of these ways needs a war.${s.title === 3 ? " The war's another way, and so is a ladder." : ""}</p>
    ${fold("landwords", `<span class="hrow" style="width:100%"><span class="grow"><b>Words said for you</b></span><span class="pill ${n >= C.LAND.words ? "good" : ""}">${BL.landSaid(n)}</span></span>`, L.length ? L.map(x => `<p class="small${x.w < 0 ? " muted" : ""}" style="margin:3px 0">${x.w < 0 ? "−" : "+"} ${esc(x.t)}${Math.abs(x.w) > 1 ? ` <span class="dim">(counts for ${x.w})</span>` : x.w === 0.5 ? ` <span class="dim">(half)</span>` : ""}</p>`).join("") : `<p class="small muted" style="margin:0">Nobody's said anything yet, good or bad.</p>`, "row-fold")}
    ${W.map(w => `<button class="btn${w.why ? "" : w.k === "ask" ? " primary" : ""}" data-a="landgo" data-k="${w.k}" ${w.why ? "disabled" : ""}><b>${esc(w.t)}</b><span>${esc(w.line)}${w.why ? ` <span class="dim">${esc(w.why)}</span>` : ""}</span></button>`).join("")}${close}`;
}
// v6.0.0: your word. Who you could send for, what's coming back, and what you've promised
function sheetWord(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!BL.reignOpen(s)) return `<h2>Your word</h2><p class="small muted">You need a crown first.</p>${close}`;
  const W = BL.reignWords(s), why = BL.reignWhy(s), D = BL.reignComing(s), O = BL.reignOwed(s), L = BL.reignLog(s);
  const see = `<p class="small muted" style="margin:0 0 6px">${why ? "You've sent for somebody this season. There'll be another." : "Once a season, somebody comes because you asked. It doesn't use an action. Nobody minds if you don't."}</p>${W.map(w => `<button class="btn" data-a="word" data-k="${w.k}" ${why ? "disabled" : ""}><b>${esc(w.t)}</b><span>${esc(w.line)}</span></button>`).join("")}`;
  const top = BL.direct(s).filter(id => !BL.isFallen(s, id)).map(id => ({ id, r: s.realm.hold[id], c: BL.workOpts(s, id).filter(o => !o.why).length })), wk = top.find(x => x.r.work && !x.r.work.done) || top.find(x => x.c && !x.r.work) || top.sort((a, b) => BL.prosOf(s, b.id) - BL.prosOf(s, a.id)).find(x => !x.r.work);
  const last = wk ? `<h3 class="sub">To outlast you</h3><button class="btn" data-a="greatopen" data-id="${wk.id}"><b>Great works at ${esc(HNm(wk.id))}</b><span>${esc(wk.r.work ? BL.workText(s, wk.id) : wk.c ? "A hall of judgment, a fair, a school. One to a town, and people come to it for a hundred years." : BL.prosOf(s, wk.id) < 60 ? `The town needs 60 prosperity first. It has ${Math.floor(BL.prosOf(s, wk.id))}.` : "Not this season. What each would need is inside.")}</span></button>` : "";
  const coming = D.length || L.length ? `${D.length ? D.map(d => `<div class="hrow small" style="margin:6px 0"><span class="grow">${esc(d.t)}</span><span class="dim">${esc(d.when)}</span></div>`).join("") : `<p class="small muted" style="margin:0">Nothing's on its way that you know of.</p>`}${L.length ? fold("wordlog", `<span class="small">What you've started</span>`, L.slice(0, 8).map(l => `<p class="small muted" style="margin:3px 0">${esc(l.t)} <span class="dim">${esc(l.d)}</span></p>`).join("")) : ""}` : "";
  const owed = O.length ? O.map(o => `<button class="btn" data-a="goto" data-t="court" data-v="${o.go}"><b>${esc(o.t)}</b><span>${esc(o.who)}</span></button>`).join("") : "";
  return `<h2>Your word</h2>${ptabs("word", [["see", "Send for", see + last], ["coming", "Coming", coming, D.length], ["owed", "Promised", owed, O.length]], { first: "see" })}${close}`;
}
// v6.0.0: your province. What its lords would say if they were asked, who can say it out loud, and who's waiting for an answer
function sheetRegion(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, p = BL.homeProv(s); if (!p) return `<h2>Your province</h2><p class="small muted">You need a keep first.</p>${close}`;
  const P = C.PROVINCES[p], seat = P.seat, h = s.realm.hold[seat].liege, N = BL.regionCount(s, p), n = BL.regionOf(s), A = BL.regionAsks(s), why = BL.regionWhy(s), cl = { with: "good", unsure: "", against: "bad" }, wd = { with: "Would say your name", unsure: "Not yet", against: "Wouldn't" };
  const row = v => fold("voice-" + v.id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(v.name)}</b> <span class="small dim">${esc(HNm(v.id))}</span></span><span class="pill ${cl[v.side]}">${wd[v.side]}</span></span>`, `${v.good.slice(0, 3).map(t => `<p class="small" style="margin:3px 0">+ ${esc(t)}</p>`).join("")}${v.bad.slice(0, 3).map(t => `<p class="small muted" style="margin:3px 0">− ${esc(t)}</p>`).join("")}<button class="btn" data-a="keep" data-id="${v.id}"><b>${esc(HNm(v.id))}</b></button>`, "row-fold");
  const voices = `<p class="small muted" style="margin:0 0 8px">${N.with} of ${N.of} lords would say your name${n || s.title >= 5 ? "" : `; ${N.need >= N.of ? `it takes all ${N.need}` : `${N.need} is enough`}`}. They go by what you've done for them. Trade, loans and a good word from their house count too.</p>${more("voices", N.V.sort((a, b) => b.x - a.x).map(row), 6)}`;
  const asks = A.length ? A.map(a => `<button class="btn" data-a="regionask" data-i="${a.i}"><b>${esc(a.t)}</b><span>${esc(a.line.replace(/([^.?!])$/, "$1."))} ${a.left} season${a.left === 1 ? "" : "s"} left.</span></button>`).join("") : `<p class="small muted" style="margin:0">Nobody is asking for anything. It happens.</p>`;
  const say = why ? "" : `<p class="small muted" style="margin:0 0 8px">${h !== "you" && C.HOUSES[h] ? `House ${esc(C.HOUSES[h].name)} holds ${esc(HNm(seat))}, and would go on holding it.` : ""} High Lord is a word. Somebody has to say it.</p>${BL.regionNamers(s, p).map(x => `<button class="btn${x.ok ? " primary" : ""}" data-a="regionname" data-k="${x.k}" ${x.ok ? "" : "disabled"}><b>${esc(x.name)}${x.cost && x.ok ? ` · ${fmt(x.cost)} gold` : ""}</b><span>${esc(x.ok ? `${x.say} ${x.after}` : x.why)}</span></button>`).join("")}`;
  const cur = n ? `<p class="small" style="margin:0 0 8px;color:var(--gold)">You speak for ${esc(P.name)}, by ${n.by === "crown" ? `${esc(n.who)}'s writ` : n.by === "house" ? `${esc(n.who)}'s leave` : n.by === "sword" ? "holding most of it" : n.by === "kin" ? "the family's own asking" : n.by === "north" ? "the word of everyone who came back" : "the word of its lords"}, since ${esc(n.d)}.</p>` : "", four = s.title >= 4 ? `<dl class="kv" data-four>${BL.regionFour(s, p).map(([t, x]) => `<dt>${esc(t)}</dt><dd>${esc(x)}</dd>`).join("")}</dl>${BL.oathAsk(s, p) ? `<button class="btn primary" data-a="oathsay" data-p="${p}"><b>Let your friends here swear to you</b><span>${esc(BL.oathAskLine(s, p))}</span></button>` : ""}` : "";
  return `<h2>${esc(P.name.replace(/^the /, "The "))}</h2>${four || cur}${ptabs("region", [["asks", "Asking", asks, A.length], ["voices", "The lords", voices, N.with], say ? ["name", "Who says it", say] : null], { always: 1, first: A.length ? "asks" : "voices" })}${close}`;
}
// v6.0.0: you and one great house. Why it's quiet, what could change that, and what an army on a hill might get without being used
function sheetBetween(s) {
  const h = V.betweenH, H = C.HOUSES[h], W = s.realm && s.realm.houses[h], close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!H || !W) return close;
  const P = BL.peaceWhy(s, h), Q = BL.quarrels(s, h), T = BL.hostTerms(s, h), line = (t, c) => `<p class="small${c}" style="margin:3px 0">${t}</p>`;
  const quiet = W.war ? line(esc(BL.warWhy(s, h).t), "") : P ? `${P.on.map(t => line(esc(t), "")).join("")}${P.off.length ? `${P.on.length ? `<label class="lab">But</label>` : ""}${P.off.map(t => line(esc(t), "")).join("")}` : ""}` : line("They have no banner of their own to raise.", " muted");
  return `<h2>You and House ${esc(H.name)}</h2>${quiet}${Q.length && !W.war ? `<button class="btn primary" data-a="quarrelopen" data-h="${h}"><b>Go and see them about it</b><span>Before they come and see you.</span></button>` : ""}
    ${T.length ? `<label class="lab">The host in the valley</label><p class="small muted" style="margin:0 0 6px">Bring everyone, and don't fight. ${fmt(BL.yourStrength(s))} against ${fmt(BL.houseStrength(s, h))}${BL.alliesOf(s, h).length ? ", and half of whoever would come for them" : ""}. If they shut the gate you'll look foolish.</p>${T.map(o => `<button class="btn" data-a="hostask" data-h="${h}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.t)}${o.why ? "" : ` · about ${Math.round(o.q * 100)}%`}</b><span>${esc(o.why || o.hint)}</span></button>`).join("")}` : ""}${close}`;
}
function sheetPeace(s) {
  const h = V.peaceH, H = C.HOUSES[h], W = s.realm && s.realm.houses[h], close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!H || !W || !W.war) return `<h2>Peace</h2><p class="small muted">You're not at war with them.</p>${close}`;
  const white=BL.whitePeace(s,h);
  const cost = BL.peaceCost(s, h), keep = BL.peaceKeep(s, h), hs = BL.peaceHostages(s), ws = BL.peaceWeds(s), age = k => BL.kidAge(s, k);
  const who = k => k.sib ? (k.sex === "f" ? "your sister" : "your brother") : (k.sex === "f" ? "your daughter" : "your son");
  const kin = (title,list,description,render) => {
    if (!list.length) return "";
    const body=`<p class="small muted">${description}</p>${list.map(render).join("")}`;
    return list.length>2 ? `<details class="fold"><summary>${title} · ${list.length}</summary>${body}</details>` : `<label class="lab">${title}</label>${body}`;
  };
  const opt = (k, ref, title, line, ok = true) => `<button class="btn" style="overflow-wrap:anywhere" data-a="peaceterm" data-k="${k}" data-ref="${ref}" ${ok ? "" : "disabled"}><b>${title}</b><span>${line}</span></button>`;
  return `<h2>Peace with House ${esc(H.name)}</h2><p class="small muted" style="margin:0 0 8px">${esc(H.head)} will hear terms. Each side keeps what it holds, and a truce of three years follows. Choose the price.</p>
    ${(L => L.length ? `<label class="lab">What it's about</label><p class="small muted" style="margin:0 0 6px">${esc(BL.warWhy(s, h).t)}</p>${L.map(o => `<button class="btn${o.why ? "" : " primary"}" data-a="warsettle" data-h="${h}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.t)}</b><span>${esc(o.hint)}${o.why ? ` ${esc(o.why)}` : ""}</span></button>`).join("")}<label class="lab">Or the usual</label>` : "")(BL.warSettle(s, h))}
    ${white?opt("white",white.a.cid,`The white flag · ${fmt(white.cost)} gold`,`${esc(white.a.name)} met ${esc(white.a.other)} at ${esc(HNm(white.a.at))} · ${white.a.until-s.turn} season${white.a.until-s.turn===1?"":"s"} left. ${white.ours.length?"Bring home "+esc(white.ours.map(x=>x.name).join(", "))+". ":""}${white.theirs.length?"Release "+esc(white.theirs.map(x=>x.name).join(", "))+" without ransom.":"No one of theirs in your cells."}${s.gold<white.cost?` You need ${fmt(Math.ceil(white.cost-s.gold))} more gold.`:""}`,s.gold>=white.cost):""}
    ${opt("gold", "", `Gold · ${fmt(cost)}`, s.gold >= cost ? "Paid now. Nothing else changes." : `You have ${fmt(Math.floor(s.gold))}.`, s.gold >= cost)}
    ${keep ? opt("keep", keep, `A keep · ${esc(HNm(keep))}`, `Theirs from now on, its lord and levies with it (${fmt(s.realm.hold[keep].levy)}). They think better of you for it.`) : `<p class="tiny dim" style="margin:6px 0">No keep of yours near their lands to give.</p>`}
    ${kin("A hostage",hs,`They return at sixteen. Break the peace and their life is in House ${esc(H.name)}’s hands.`,k=>opt("hostage",k.id,esc(k.name),`${who(k)}, ${age(k)}`))}
    ${kin("A marriage",ws,`House ${esc(H.name)} becomes kin. No dowry.`,k=>opt("wed",k.id,esc(k.name),`${who(k)}, ${age(k)} · ${k.sex==="f"?"leaves for their hall":"the bride comes to your hall"}`))}
    ${close}`;
}
function sheetFind(s) {
  return `<h2>Find anyone, anywhere</h2><input id="findq" type="search" autocomplete="off" placeholder="A name, a keep, or a word like captain" value="${esc(V.findQ || "")}" style="width:100%;box-sizing:border-box;font-size:16px;padding:10px;border-radius:10px;border:1px solid #ffffff22;background:#ffffff0d;color:inherit">
  <div id="findres" style="margin-top:8px">${findRows(s, V.findQ)}</div><button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
}

// v7.8.0 (tidings.js): what you'd be upset to miss, told when it happens, once. Taken out of the save as it's shown, so a reload never says it twice
function tellTake(s, sheet) {
  const q = BL.tidings(s); if (V.tellOn !== sheet) V.tell = null; V.tellOn = sheet;
  if (q.length) { V.tell = (V.tell || []).concat(q); BL.tidingsSeen(s); autosave(); } return V.tell || [];
}
const tellCrest = (s, m, n) => { const L = m.h && String(m.h).slice(0, 2) === "x:" ? ((s.realm || { hold: {} }).hold[m.h.slice(2)] || {}).lord : null, b = !m.h ? null : m.h === "me" ? (s.house ? s.house.sigil : s.company ? s.company.banner : null) : L ? (BL.lordArms ? BL.lordArms(L, s) : null) : (C.HOUSES[m.h] || {}).banner || null; return b ? bannerSVG(b, n) : ""; };
function tellCards(s, L) {
  return L.map(m => {
    if (m.big) { const l = (s.legends || []).find(l => l.id === m.lid), pic = l && BL.armsOf ? armsPic(BL.armsOf(l), BL.legendArms(s, l) || (C.HOUSES[m.h] || {}).banner, m.end === "sworn" ? "wall" : "legend", l.name) : "";
      return `<div class="tell-big${m.bad ? " bad" : ""}">${tellCrest(s, m, 54)}<h1>${esc(m.t)}</h1><p class="ep">${esc(m.ep || "")}</p>${pic}<p class="say">${esc(m.x)}</p><p class="to">${esc(m.to)}</p>${m.ren ? `<p class="ren"><b class="${m.ren > 0 ? "pos" : "neg"}">${m.ren > 0 ? "+" : "−"}${Math.abs(m.ren)} renown</b></p>` : ""}</div>`; }
    return `<div class="tell-one${m.bad ? " bad" : ""}">${tellCrest(s, m, 30)}<div><h2>${esc(m.t)}</h2><p>${esc(m.x)}</p>${m.to ? `<p class="to">${esc(m.to)}</p>` : ""}</div></div>`; }).join("");
}

function renderSheet(name) {
  const s = S, sh = $("#sheet"); let h = "";
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Done</b></button>`;
  if (name === "siege") h = sheetSiege(s);
  else if (name === "seal") h = sealPage(s) + close;
  else if (name === "found") {
    if (!V.banner) V.banner = BL.randomBanner(s);
    h = `<h2>Found your company</h2><p class="muted">Every company needs a name to shout and a banner to follow. 15 gold buys the cloth and the first round of drinks.</p>
    <label class="lab" for="fname">Company name</label><input ${NAMEBOX} id="fname" maxlength="32" placeholder="the Grey Lances" value="${esc(V.found.name)}">
    <label class="lab">Banner</label>${bannerEditor()}
    <button class="btn primary center" data-a="founddo"><b>Raise the banner</b></button><button class="btn center" data-a="close"><b>Not yet</b></button>`;
  } else if (name === "endwarn") {   // v1.5.7 (Renzio): are you sure? you still have actions
    const n = BL.slotsLeft(s);
    h = `<div class="lt-head"><h2>End the season?</h2></div><p style="text-align:center;margin:4px 0 14px">You still have <b class="gold">${n} action${n === 1 ? "" : "s"}</b> left this season.</p>
      <button class="btn primary center" data-a="endforce"><b>End the season</b></button><button class="btn center" data-a="close" style="margin-top:8px"><b>Go back</b></button>
      <p class="tiny dim" style="margin:8px 0 0;text-align:center">Turn this check off in Settings, or hold Next season to end it at once.</p>`;
  } else if (name === "cresult") {   // v1.5.7 (Renzio): what came of the contract
    const R = V.cres || {}, lastB = s.battles[s.battles.length - 1] || null, b = lastB && ("lb" in R ? lastB !== R.lb : s.battles.length > (R.nb || 0)) ? lastB : null;   // v1.6.8: the list holds 40, so a full list never grows
    const newLines = (arr, old) => { const o = old || []; let i = 0; while (i < o.length && i < arr.length && o[i] === arr[i]) i++; return arr.slice(i); };
    const lines = (R.msg ? [R.msg] : []).concat(newLines(s.sys, R.sys).concat(newLines(s.report.filter(Boolean), (R.rep || []).filter(Boolean)))).slice(0, 6);
    const fightsNew = (s.fightN || 0) > (R.nf || 0);
    // v1.5.8 (Renzio: "it went badly" after he killed and raised the bear): a fight you won is a win, whatever it cost in health
    const dug = !b && R.sg === "" && !!s.siege;   // v6.0.0: they shut the gates, as the march page said they would. That isn't a failure
    const won = b ? b.result === "won" : dug ? true : fightsNew ? s.lastFight === "won" : !lines.some(x => /defeat|beaten|failed|fled|lost the|retreat|nearly killed|you lost|limped|nothing to show|told (his|her) liege|refuse|(?:was|were|been|got|get|is|are) caught|caught (?:you|him|her|them)\b|exposed|turned you down|rejected|spurn/i.test(String(x).replace(/feigned retreat/gi, "")));
    const head = dug ? "The siege begins" : b ? (b.result === "won" ? "Victory" : b.result === "withdrew" ? "Withdrew" : b.result === "declined" ? "No battle" : "Defeat") : R.kind === "venture" ? (won ? (fightsNew ? "Victory" : "Back safely") : fightsNew ? "Defeat" : "It went badly") : R.kind === "court" || R.kind === "deed" ? (won ? "Done" : "It went badly") : won ? "Job done" : "It went badly";
    const chip = (a, z, inv) => { const d0 = z - a; return `<span class="lt-d ${d0 > 0 ? (inv ? "down" : "up") : d0 < 0 ? (inv ? "up" : "down") : ""}">${d0 > 0 ? `▲ ${fmt(d0)}` : d0 < 0 ? `▼ ${fmt(-d0)}` : "–"}</span>`; };
    const row = (k, a, z, cls) => a === z ? "" : `<div class="lt-row lt-line ${cls || ""}"><span class="lt-k" style="flex:1">${k}</span><span class="lt-v">${fmt(z)}</span>${chip(a, z)}</div>`;
    const paint = paintLine;   // v7.11.0: one rule for every number in the news (it called more suspicion good, and cut 3.8 in two)
    const TL = tellTake(s, "cresult"), srcs = TL.map(m => m.src); if (srcs.length) for (let i = lines.length; i--;) if (srcs.includes(lines[i])) lines.splice(i, 1);
    h = momentStrip(s, "cresult") + `<div class="lt-head"><div class="tiny dim">${esc(R.name || (R.kind === "venture" ? "Your venture" : R.kind === "court" ? "At court" : R.kind === "deed" ? "Done" : "The contract"))}</div><h2 class="cr-${won ? "won" : "lost"}">${head}</h2>${b ? `<p class="small muted" style="margin:4px 0 0">At ${esc(C.PLACES[b.place] ? C.PLACES[b.place].name : b.name)} · ${b.start.dead ? (b.start.you ? `${fmt(b.start.you)} men and ${fmt(b.start.dead)} dead` : `${fmt(b.start.dead)} dead`) : fmt(b.start.you)} against ${fmt(b.start.them)}</p>` : ""}${R.why && BL.whyLine ? (() => { const w = BL.whyLine(s, R.why, R.pv, R.kind); return w ? `<p class="whyl">${esc(w)}</p>` : ""; })() : ""}</div>
      <div class="lt ${won ? "cw" : "cl"}">${R.kind === "court" || R.kind === "deed" ? [["Gold", R.gold, Math.floor(s.gold)], ["Renown", R.renown, Math.floor(s.renown)], ["Men", R.men, BL.men(s)], ["Mana", R.mana, Math.round(s.hero.mana || 0)], ["Infamy", R.inf, Math.floor(s.infamy || 0)], ["Suspicion", R.sus, Math.floor(s.suspicion || 0)]].filter(x => x[1] != null && x[1] !== x[2]).map(x => row(x[0], x[1], x[2])).join("") || (R.kind === "deed" ? "" : `<div class="lt-row lt-line"><span class="lt-k dim" style="flex:1">Nothing in your counts changed.</span></div>`) : `${row("Gold", R.gold || 0, Math.floor(s.gold), "")}${row("Men", R.men || 0, BL.men(s))}${row("Renown", R.renown || 0, Math.floor(s.renown))}`}${R.kind === "venture" && R.hp != null && Math.round(s.hero.hp) !== R.hp ? row("Health", R.hp, Math.round(s.hero.hp)) : ""}${b ? `<div class="lt-row lt-line"><span class="lt-k" style="flex:1">Enemy lost</span><span class="lt-v">${fmt(Math.max(0, b.start.them - b.end.them))}</span></div>` : ""}</div>
      ${TL.length ? `<div class="tdn in">${tellCards(s, TL)}</div>` : ""}
      ${b && b.you && b.you[0] && b.you[0].m0 != null && b.rounds.length && window.BLM ? `<div class="lt-sec">The battle</div>${window.BLS.can(b) ? window.BLS.box(b, { auto: 1 }) : window.BLM.replay(b, s, SET.motion)}` : ""}
      ${lines.length ? `<div class="lt-sec">What happened</div><ul class="lt-log">${lines.map(x => `<li>${paint(x)}</li>`).join("")}</ul>` : ""}
      ${(() => { const nb = s.crown && BL.bladesAt ? BL.bladesAt(s, "you").filter(b => !(R.blades || []).includes(b) && s.hero.blade !== b) : []; return nb.map(b => `<button class="btn center" data-a="wield" data-b="${b}" style="margin-top:10px"><b>Carry ${esc(C.BLADES[b] ? C.BLADES[b].name : "it")} now</b></button>`).join(""); })()}
      ${(() => { const g = R.again, A = g && BL.actions(s).find(x => x.id === g.d.id); if (!A || s.pending || s.dead) return ""; return `<button class="btn center" data-a="cresagain" style="margin-top:14px" ${A.ok ? "" : "disabled"}><b>Do it again</b><span>${A.ok ? esc(A.name) : esc(A.why || "Not now")}</span></button>`; })()}
      ${spent(s) ? `<button class="btn primary center" data-a="cresend" style="margin-top:14px"><b>Next season →</b></button>` : ""}
      <button class="btn ${spent(s) ? "" : "primary "}center" data-a="close" style="margin-top:${R.again || spent(s) ? 8 : 14}px"><b>${R.back || R.again ? "Back" : "Continue"}</b></button>`;
  } else if (name === "raisecap") {   // v1.7.5: three of the men step forward
    const c = s.companies.find(x => x.id === V.raiseCo), L = c ? BL.captainChoices(s, c.id) : [], R0 = C.RANKS;
    h = `<div class="tiny dim">${c ? esc(kindName(c)) : ""}</div><h2>${V.raiseLt ? "Raise a lieutenant" : "Raise a captain"}</h2><p class="small muted" style="margin:0 0 8px">Three of the men step forward.${c && BL.vet(c) >= 2 ? " Seasoned men make better leaders." : " Green men give green leaders; seasoned companies offer better."}${V.raiseLt ? " A lieutenant steps up if the captain falls." : ""}</p>
      ${(s.realm.standouts || []).length ? `<label class="lab">Veterans who stood out <span class="dim">(free)</span></label>${s.realm.standouts.map(v => `<button class="btn" data-a="${V.raiseLt ? "vetlt" : "vetcap"}" data-k="v${v.id}"><b>${esc(v.name)}</b><span>Command ${v.skill} · sword ${R0[v.sword || 0]}${v.back ? ` · once with your ${esc(v.back.toLowerCase())}` : ""}</span></button>`).join("")}<label class="lab">Or one of these men</label>` : ""}
      ${L.map((k, i) => `<div class="co"><div class="top"><b>${esc(k.name)}</b><span class="small muted">age ${k.age}</span></div><div class="small muted">Command ${k.skill} · sword ${R0[k.sword || 0]}${(k.traits || []).length ? ` · ${esc(k.traits.map(x => C.CAPTAIN_TRAITS[x].name).join(", "))}` : ""}</div><div class="tiny dim">${esc((k.traits || []).map(x => C.CAPTAIN_TRAITS[x].desc || "").filter(Boolean).join(" "))}</div><button class="btn center" data-a="capchoose" data-i="${i}" style="margin-top:6px"><b>Choose ${esc(k.name.split(" ")[0])}</b></button></div>`).join("") || `<p class="small muted">No one else steps forward this season.</p>`}
      <button class="btn center" data-a="close" style="margin-top:10px"><b>Not now</b></button>`;
  } else if (name === "reqhow") {   // v1.5.9 (Renzio): tap a goal on the way to the next title to see how to reach it
    const tp = BL.titleProgress(s), r = (tp.reqs || [])[V.reqI] || { t: "", v: "" };
    h = `<div class="tiny dim">Next title: ${esc(tp.next || "")}</div><h2>${esc(r.t)}</h2><p class="small"><b>${r.ok ? "Done" : "Now"}: ${esc(r.v)}</b></p>${reqHow(s, r)}<button class="btn center" data-a="close" style="margin-top:14px"><b>Got it</b></button>`;
  } else if (name === "arise") {   // v2.5.0 (2.0 phase 6): Arise moments, all of a season's on one card
    const A0 = s.arise || [], first = A0[0], last = A0[A0.length - 1], L = [];
    for (const m of A0) { const p = L[L.length - 1], k = t => String(t).replace(/: .*$/, ""); if (p && p.to === m.from && k(p.title) === k(m.title)) L[L.length - 1] = Object.assign({}, m, { from: p.from }); else L.push(m); }   // v7.0.0: two ranks in one season is one climb, told once
    if (!first) h = `<button class="btn center" data-a="close"><b>Continue</b></button>`;
    else { const up = last.str > first.str0 && !L.every(m => m.kind === "who") ? `<p class="small" style="margin:12px 0 0">Your strength <b>${fmt(first.str0)} → <span class="gold">${fmt(last.str)}</span></b></p>` : "";
      h = `<div class="arise"><div class="tiny dim">${esc(BL.date(s))}</div>${L.map(m => m.kind === "who" ? whoCard(s, m) : `<h1 class="arise-t">${esc(m.title)}</h1><p class="arise-ft"><span class="dim">${esc(m.from)}</span> → <b class="gold">${esc(m.to)}</b></p><p>${esc(m.line)}</p>`).join("")}${up}</div>
      <button class="btn primary center" data-a="close" style="margin-top:14px"><b>Rise</b></button>`; }
  } else if (name === "born") {   // v1.5.9 (Renzio): a birth gets its own announcement, and you choose the name
    const K = (S.newborns || []).map(id => ((s.dyn && s.dyn.kids) || []).find(k => k.id === id)).filter(Boolean), p = BL.spouse ? BL.spouse(s) : null;
    if (!K.length) { S.newborns = null; h = `<button class="btn center" data-a="close"><b>Continue</b></button>`; }
    else h = `<div class="lt-head"><div class="tiny dim">${esc(BL.date(s))}</div><h2 class="cr-won">${K.length > 2 ? `${["Three", "Four"][K.length - 3] || K.length} to name` : K.length > 1 ? "Twins!" : K[0].sex === "f" ? "A daughter" : "A son"}</h2><p class="small muted" style="margin:4px 0 0">${K.length > 2 ? "They've been called \"the baby\" for some time, all of them, and it's getting confusing." : p ? `${esc(p.name)} has given you ${K.length > 1 ? "two children" : `a ${K[0].sex === "f" ? "daughter" : "son"}`}.` : ""} Choose ${K.length > 1 ? "their names" : `${K[0].sex === "f" ? "her" : "his"} name`}, or keep the ${K.length > 1 ? "ones" : "one"} the family suggests.</p></div>
      ${K.map(k => `<label class="lab">${k.sex === "f" ? "Daughter" : "Son"}${k.blood ? ` <span class="dim">· something of the dark in ${k.sex === "f" ? "her" : "him"}</span>` : ""}</label><input ${NAMEBOX} id="kidname_${k.id}" value="${esc(k.name)}" maxlength="24" style="width:100%">`).join("")}
      <button class="btn primary center" data-a="nameborn" style="margin-top:14px"><b>Name ${K.length > 1 ? "them" : K[0].sex === "f" ? "her" : "him"}</b></button><button class="btn center" data-a="close" style="margin-top:8px"><b>Keep the suggested name${K.length > 1 ? "s" : ""}</b></button>`;
  } else if (name === "tidings") {   // on its own: a duel with a legend, or whatever a scene or a fight changed
    const L = tellTake(s, "tidings"); h = `<div class="tdn only">${L.some(m => m.big) ? "" : `<div class="tiny dim">${esc(BL.date(s))}</div>`}${tellCards(s, L)}</div><button class="btn primary center" data-a="close" style="margin-top:14px"><b>Go on</b></button>`;
  } else if (name === "season") {   // v2.0.0 (Bloodline 2.0, rule 6): a digest: the numbers in one strip, the 3 lines that matter, the rest folded by topic
    const L = tellTake(s, "season"); h = momentStrip(s, "season") + (L.length ? `<div class="tdn"><div class="tiny dim">${esc((s.ledger || {}).date || s.repDate || "")}</div>${tellCards(s, L)}</div><details class="grp dg-t tellrest"><summary><b>The rest of the season</b></summary>${seasonDigest(s, L.map(m => m.src))}</details>` : seasonDigest(s)) + `<button class="btn primary center" data-a="close" style="margin-top:14px"><b>Continue</b></button>${L.length ? "" : `<p class="tiny dim" style="margin:8px 0 0;text-align:center">Turn this pop-up off in Settings</p>`}`;
  } else if (name === "yard") {   // v3.2.0: the proving ground
    h = yardSheet(s);
  } else if (name === "year") {   // v3.1.3 (Renzio): once a year, what went on without you
    h = yearSheet(s);
  } else if (name === "watchpick") {
    h = watchPick(s) + close;
  } else if (name === "watch") {
    h = watchSheet(s) + close;
  } else if (name === "acts") {
    h = actsSheet(s) + close;
  } else if (name === "menrules") {   // v2.7.4: your men's rules, from the row on Army
    h = menCard(s).replace('<div class="card">', '<div>') + close;
  } else if (name === "squires") {
    h = squiresSheet(s) + close;
  } else if (name === "seat") {
    h = seatDetail(s, V.seatK) + close;
  } else if (name === "recruit") {
    h = `<h2>Recruit</h2>${(() => { const loose = `
    ${(() => { const T = ["infantry", "archers", "cavalry"], cur = T.includes(V.rtype) ? V.rtype : "infantry";   // v1.3.9 (Renzio): switch between kinds
      return `<div class="seg" style="margin-bottom:10px">${T.map(t => `<button data-a="rtype" data-t="${t}" class="${cur === t ? "on" : ""}">${esc(C.UNITS[t].name)}</button>`).join("")}</div>`; })()}
    ${["infantry", "archers", "cavalry"].filter(t => t === (["infantry", "archers", "cavalry"].includes(V.rtype) ? V.rtype : "infantry")).map(t => { const u = C.UNITS[t], pool = s.pool[t], cos = s.companies.filter(c => c.type === t && (s.title < 4 || (!c.house && !c.band && !c.levy)));   // v1.4: new hires only join sellswords on wages
      if (t === "cavalry" && s.title < 2) return `<div class="card"><h2>Cavalry</h2><p class="small muted" style="margin:0">From Captain rank.</p></div>`;
      const cash = Math.min(pool, Math.floor(s.gold / (u.hire * BL.hireMult(s, t)))), max = BL.recruitMax(s, t);
      return `<div class="card"><h2>${u.name} <span class="pill">${fmt(pool)} available</span></h2><p class="small muted" style="margin:0 0 6px">${u.hire} gold each, ${u.wage} a season${cos.length ? ` · you have ${fmt(cos.reduce((a, c) => a + c.men, 0))}` : ""}</p><div class="seg"${oneCo(s) ? ' style="display:none"' : ""}>${[["new", "A new company"], ...cos.map(c => [String(c.id), coLabel(s, c)])].slice(0, 4).map(([id, n]) => `<button data-a="rinto" data-t="${t}" data-id="${id}" class="${(V["into_" + t] || (cos[0] ? String(cos[0].id) : "new")) === id ? "on" : ""}">${esc(n)}</button>`).join("")}</div>
      ${(() => { const n = Math.max(0, Math.min(cash, V["n_" + t] == null ? Math.min(10, max) : V["n_" + t]));
        return `<div class="stepper" style="margin-top:10px"><button class="btn center" data-a="nstep" data-t="${t}" data-d="-10" aria-label="10 fewer">−10</button><button class="btn center" data-a="nstep" data-t="${t}" data-d="-1" aria-label="One fewer">−</button>
        <input type="text" inputmode="numeric" pattern="[0-9]*" id="n_${t}" data-max="${cash}" value="${n}" aria-label="How many ${esc(u.plural)}">
        <button class="btn center" data-a="nstep" data-t="${t}" data-d="1" aria-label="One more">+</button><button class="btn center" data-a="nstep" data-t="${t}" data-d="10" aria-label="10 more">+10</button></div>
        <div id="rprev_${t}">${recruitPreview(s, t, n)}</div>
        <div class="row"><button class="btn primary center" data-a="hire" data-t="${t}" data-n="${n}" ${n > 0 ? "" : "disabled"}><b>${n > 0 ? `Hire ${fmt(n)}` : "Hire"}</b><span>${n > 0 ? `${fmt(Math.ceil(n * u.hire * BL.hireMult(s, t)))} gold` : "pick how many"}</span></button><button class="btn center" data-a="hire" data-t="${t}" data-n="${max}" ${max > 0 ? "" : "disabled"}><b>${max > 0 ? `Max you can keep (${fmt(max)})` : pool > 0 ? "Can't keep more" : "Nobody to hire"}</b><span>${max > 0 ? `${fmt(Math.ceil(max * u.hire * BL.hireMult(s, t)))} gold` : pool > 0 ? "too little gold" : "try next season"}</span></button></div>`; })()}</div>`; }).join("")}`;   // v2.0.2: a lord's Recruit in two pages: free companies, loose sellswords
      return s.title >= 4 && BL.bandOffers ? ptabs("recruit", [["bands", "Free companies", bandOffersHtml(s), (BL.bandOffers(s) || []).length], ["loose", "Sellswords on wages", loose]], { first: "loose" }) : loose; })()}${close}`;
  } else if (name === "vetres") {   // v1.3.8: what your spymaster, the gossip or their mind turned up
    const R = V.vetRes || { title: "", text: "" };
    h = `<h2>${esc(R.title)}</h2><p style="font-size:16px">${esc(R.text)}</p><p class="tiny dim">Kept in their file under About them.</p><div class="row"><button class="btn center" data-a="cand" data-kind="wall" data-id="${R.id}"><b>About them</b></button><button class="btn primary center" data-a="vetback"><b>Back</b></button></div>`;
  } else if (name === "letgo") {
    h = letGoSheet(s) + close;
  } else if (name === "treasury") {
    h = treasurySheet(s) + close;
  } else if (name === "trainok") {   // v1.3.4 (Renzio): what training gives, before you commit the season
    h = trainSheet(s, V.trainAsk);
  } else if (name === "hireok") {   // v1.3.3: past the safe limit, ask before hiring
    const A = V.hireAsk || { t: "infantry", n: 0 }, u = C.UNITS[A.t], K = BL.upkeepAfter(s, A.t, A.n), cost = Math.ceil(A.n * u.hire * BL.hireMult(s, A.t));
    h = `<h2>Hire anyway?</h2><p class="small">Need <b>${fmt(K.due)}</b> gold to pay and feed everyone this season and next. After hiring you'll have <b style="color:var(--bad,#e05a5a)">${fmt(Math.max(0, s.gold - cost))}</b> gold${K.have > s.gold - cost ? `, plus ${fmt(K.have - (s.gold - cost))} from your lands by then: <b style="color:var(--bad,#e05a5a)">${fmt(K.have)}</b>` : ""}.</p>
      <p class="small muted">If the gold runs out, unpaid men lose heart and some walk away. A contract or a good season can cover it.</p>
      <div class="row"><button class="btn primary center" data-a="hire" data-t="${A.t}" data-n="${A.n}" data-force="1"><b>Hire ${fmt(A.n)} anyway</b><span>${fmt(cost)} gold</span></button><button class="btn center" data-a="sheet" data-s="recruit"><b>Back</b></button></div>`;
  } else if (name === "market") {
    const fp = BL.foodPrice(s), need = BL.foodNeed(s);
    h = `<h2>${s.title >= 6 && s.crown && s.crown.house === "you" ? "The king's buyer".replace("king", s.hero.sex === "f" ? "queen" : "king") : `${esc(BL.home(s).town)} market`}</h2><p class="muted small">Gold: <b style="color:var(--ink)">${fmt(s.gold)}</b></p>
    <div class="card"><h2>Food <span class="pill">${fmt(s.food)} in store</span></h2><p class="small muted" style="margin:0">You eat ${fmt(need)} a season. ${+fp.toFixed(2)} gold each${s.season === 3 ? " (winter prices)" : ""}.</p>
      <div class="row">${[1, 2, 4].map(n => `<button class="btn center" data-a="food" data-n="${need * n}"><b>${n} season${n > 1 ? "s" : ""}</b><span>${fmt(Math.ceil(need * n * fp))} gold</span></button>`).join("")}</div></div>
    <div class="card"><h2>Your arms</h2>
      ${s.hero.weapon < 2 ? `<button class="btn" data-a="buyhero" data-k="weapon" ${s.gold >= BL.heroGearCost("weapon", s.hero.weapon + 1, s) ? "" : "disabled"}>${geared("sword", s.hero.weapon + 1, `<b>${esc(BL.swordGrade(s.hero.weapon + 1))}</b><span>${fmt(BL.heroGearCost("weapon", s.hero.weapon + 1, s))} gold. Hits harder.</span>`)}</button>` : `<p class="small muted">Your blade is as good as ${s.title >= 5 ? "anybody" : "anybody round here"} can make.</p>`}
      ${BL.buyShield && !s.hero.shield ? `<button class="btn" data-a="buyshield" ${s.gold >= C.SHIELD_COST ? "" : "disabled"}>${geared("shield", 0, `<b>A shield</b><span>${fmt(C.SHIELD_COST)} gold. Carry it with any one-handed weapon: you take less from every blow, but you're slower.</span>`)}</button>` : ""}
      ${s.hero.armour < 3 ? `<button class="btn" data-a="buyhero" data-k="armour" ${s.gold >= BL.heroGearCost("armour", s.hero.armour + 1, s) ? "" : "disabled"}>${geared("coat", s.hero.armour + 1, `<b>${C.GEAR[s.hero.armour + 1].name} armour</b><span>${fmt(BL.heroGearCost("armour", s.hero.armour + 1, s))} gold. Blunts every blow.</span>`)}</button>` : s.hero.armour === 3 && s.title >= 4 ? plateBtn(s) : `<p class="small muted">You wear the best plate ${s.title >= 5 ? "there is" : "there is round here"}.</p>`}${BL.needsSecond && BL.needsSecond(s) ? `<button class="btn" data-a="buysecond" ${s.gold >= BL.secondCost(s) ? "" : "disabled"}><b>A second sword</b><span>${fmt(BL.secondCost(s))} gold. Master-forged, for your other hand.</span></button>` : ""}</div>
    <div class="card"><h2>War books</h2>${s.market.books.length ? s.market.books.map(b => `<button class="btn" data-a="buybook" data-b="${b}" ${s.gold >= C.BOOKS[b].price ? "" : "disabled"}><b>${esc(C.BOOKS[b].name)}</b><span>${fmt(C.BOOKS[b].price)} gold. ${esc(C.BOOKS[b].blurb)} Teaches the ${esc(C.TACTICS[C.BOOKS[b].tactic].name.toLowerCase())}.</span></button>`).join("") : `<p class="small muted" style="margin:0">No war books for sale this season. Booksellers come and go.</p>`}</div>${close}`;
  } else if (name === "orders") {
    const o = s.orders, tog = (k, on, label, desc) => `<button class="btn" data-a="order" data-k="${k}" data-v="${on ? 0 : 1}"><b>${label}: ${on ? "On" : "Off"}</b><span>${desc}</span></button>`;
    h = `<h2>Standing orders</h2><p class="muted small">What your captains do without asking you.</p>
    ${tog("pursue", o.pursue, "Pursue the routed", "Ride down a broken enemy: more dead, more bodies, fewer witnesses.")}
    ${s.title >= 4 ? "" : tog("idlework", o.idlework, "Hire out when idle", "In seasons you give your company no work, it guards walls and caravans for coin, and its employers feed it. A lord doesn't hire his men out.")}
    ${tog("autobuy", o.autobuy, "Buy food automatically", "Keep two seasons of food in store.")}
    <label class="lab">Prisoners</label><div class="seg">${[["ransom", "Ransom"], ["release", "Release"], ["execute", "Execute"]].map(([v, n]) => `<button data-a="order" data-k="prisoners" data-v="${v}" class="${o.prisoners === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <p class="tiny dim">Ransom pays. Release earns renown. Execution earns infamy, and leaves more bodies.</p>
    ${s.title >= 4 ? `<label class="lab">When your holdings are besieged</label><div class="seg">${[["ask", "Ask me"], ["lord", "Send a lord"]].map(([v, n]) => `<button data-a="order" data-k="relieve" data-v="${v}" class="${o.relieve === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <label class="lab">When trouble starts in your lands</label><div class="seg">${[["ask", "Leave it to me"], ["lord", "Send a lord"]].map(([v, n]) => `<button data-a="order" data-k="troubles" data-v="${v}" class="${o.troubles === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <label class="lab">A sworn lord with trouble on his own land</label><div class="seg">${[["0", "Waits for your word"], ["1", "Fights it himself"]].map(([v, n]) => `<button data-a="order" data-k="ownFight" data-v="${v}" class="${(o.ownFight ? "1" : "0") === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <p class="tiny dim">"Send a lord" sends your strongest willing sworn lord, with orders to avoid needless risks.</p>` : ""}
    ${s.origin && BL.hollowCount(s) > 0 ? `<label class="lab">When they run, and they've seen your dead, who gets home?</label>${walkSeg(s)}` : ""}
    <label class="lab">Refuse contracts when outnumbered</label><div class="seg">${[[0, "Never"], [2, "2 to 1"], [3, "3 to 1"]].map(([v, n]) => `<button data-a="order" data-k="retreat" data-v="${v}" class="${o.retreat === v ? "on" : ""}">${n}</button>`).join("")}</div>${close}`;
  } else if (name === "settings") {
    h = `<h2>Menu</h2>
    ${S ? `<button class="btn" data-a="sheet" data-s="find"><b>Find anyone</b></button>` : ""}
    <div class="card"><h2>Settings</h2>
      <div class="seg">${[["sound", "Sound"], ["haptics", "Vibrate"], ["motion", "Motion"]].map(([k, n]) => `<button data-a="set" data-k="${k}" class="${SET[k] ? "on" : ""}">${n} ${SET[k] ? "on" : "off"}</button>`).join("")}</div>
      <p class="tiny dim" style="margin:2px 0 6px">Vibrate works only in some iOS versions. Motion is fades and pulses.</p>
      <label class="lab">Pictures</label><div class="seg">${[["auto", "Automatic"], ["painted", "Painted"], ["simple", "Simple"]].map(([k, n]) => `<button data-a="paintset" data-v="${k}" class="${(SET.paint || "auto") === k ? "on" : ""}" aria-pressed="${(SET.paint || "auto") === k}">${n}</button>`).join("")}</div>
      <p class="tiny dim" style="margin:2px 0 6px">${(SET.paint || "auto") === "auto" ? `Painted, and plainer by itself if this phone finds it slow.${PT.level() < 2 ? ` Now: ${PT.level() ? "lighter paint" : "simple drawings"}.` : ""}` : SET.paint === "painted" ? "Always painted, however long it takes." : "The drawings from before 7.0."}</p>
      <button class="btn" data-a="set" data-k="endwarn"><b>Ask before ending a season with actions left: ${SET.endwarn ? "On" : "Off"}</b></button>
      <button class="btn" data-a="set" data-k="exact"><b>Exact odds: ${SET.exact ? "On" : "Off"}</b><span>Adds the number to Likely, Even and Risky. Tapping a chance word does it too.</span></button>
      ${fold("set-home", "<b>What Home shows</b>", `<button class="btn" data-a="set" data-k="sugg"><b>Suggested actions on Home: ${SET.sugg ? "On" : "Off"}</b></button><button class="btn" data-a="set" data-k="seasonpop"><b>Season report pop-up: ${SET.seasonpop ? "On" : "Off"}</b><span>When a season turns: gold, food, men, the barracks, renown and the dead, before and after.</span></button><button class="btn" data-a="set" data-k="cmdline"><b>Command line on Home: ${SET.cmdline ? "On" : "Off"}</b></button>`, "row-fold")}</div>
    ${S ? `<div class="card"><h2>This life</h2><button class="btn" data-a="sheet" data-s="saves"><b>Saves and backups</b><span>Save to a slot, export a backup file, import one.</span></button><button class="btn" data-a="totitle"><b>Back to the title screen</b><span>Your progress is autosaved every season.</span></button></div>` : ""}
    <div class="card"><h2>About</h2><p class="small muted" style="margin:0">Bloodline ${APP_VERSION}. A free, unofficial game, told in words and painted in code. Install it to your home screen from your browser's share menu to play offline.${glassLine() ? ` <span class="dim">${glassLine()}.</span>` : ""}</p></div>${close}`;
  } else if (name === "saves") {
    h = `<h2>Saves</h2><p class="muted small">The game autosaves as you play. A slot is a copy to go back to. Phones can clear their storage: export a backup now and then.</p>
    ${[1, 2, 3].map(n => { const m = V.slots?.[n]; return `<div class="card"><h2>Slot ${n}</h2><p class="small muted" style="margin:0 0 4px">${m ? `${esc(m.name)}, ${esc(m.title)} · ${esc(m.date)}${m.dead ? " · dead" : ""}` : "Empty"}</p><div class="row">${S ? `<button class="btn center" data-a="slotsave" data-n="${n}"><b>${m?"Replace slot "+n:"Save here"}</b></button>` : ""}${m ? `<button class="btn center" data-a="slotload" data-n="${n}"><b>Load</b></button>` : ""}</div></div>`; }).join("")}
    <div class="card"><h2>Backup file</h2>
      ${S ? `<p class="small" data-bkp="1" style="margin:0 0 6px">${bkpLine(S)}</p>` : ""}
      ${S ? `<button class="btn" data-a="export"><b>Export this life</b><span>Downloads a .json file you can import later.</span></button><button class="btn" data-a="copysave"><b>Copy save to clipboard</b><span>Paste it into notes as a backup.</span></button>` : ""}
      <label class="lab" for="impfile">Import a backup file</label><input type="file" id="impfile" accept=".json,application/json,text/plain">
      <label class="lab" for="imptext">Or paste a save</label><textarea id="imptext" rows="3" placeholder="Paste the save text here">${esc(V.importText)}</textarea>
      <button class="btn" data-a="importtext"><b>Import pasted save</b></button></div>${close}`;
  } else if (name === "pick") h = renderPick(s);
  else if (name === "night") h = sheetNight(s);
  else if (name === "dark") h = sheetDark(s);
  else if (name === "battles") h = sheetBattles(s);
  else if (name === "send") h = sheetSend(s);
  else if (name === "captain") h = sheetCaptain(s);
  else if (name === "officers") h = officersSheet(s) + close;
  else if (name === "capone") h = capOneSheet(s) + close;
  else if (name === "lts") h = ltsSheet(s) + close;
  else if (name === "post") h = postSheet(s) + close;
  else if (name === "gift") h = sheetGift(s);
  else if (name === "jewels") h = sheetJewels(s);
  else if (name === "keye") h = sheetKeye(s);
  else if (name === "kf") h = sheetKf(s);
  else if (name === "ready") h = sheetReady(s);
  else if (name === "north") h = sheetNorth(s);
  else if (name === "lent") h = sheetLent(s);
  else if (name === "dks") h = dksSheet(s) + close;
  else if (name === "forgeok") h = forgeOkSheet(s);
  else if (name === "castellan") h = sheetCastellan(s);
  else if (name === "build") h = sheetBuild(s);
  else if (name === "council") h = sheetCouncil(s);
  else if (name === "cand") h = candFile(s);
  else if (name === "lore") h = loreSheet(s);
  else if (name === "swords") h = sheetSwords(s);   // v7.11.0
  else if (name === "bond") h = sheetBond(s);   // v8.1.0
  else if (name === "holds") h = sheetHolds(s);   // v8.3.0
  else if (name === "win") h = sheetWin(s);   // v7.9.2
  else if (name === "debts") h = debtSheet(s) + close;
  else if (name === "debt") h = debtPage(s);
  else if (name === "great") h = greatSheet(s);
  else if (name === "custom") h = customSheet(s);
  else if (name === "claim") h = claimPage(s);
  else if (name === "match") h = sheetMatch(s);
  else if (name === "arrange") h = sheetArrange(s);
  else if (name === "agents") h = sheetAgents(s);
  else if (name === "mission") h = sheetMission(s);
  else if (name === "adv") h = sheetAdv(s);
  else if (name === "errands") h = sheetErrands(s);
  else if (name === "mind") h = sheetMind(s);
  else if (name === "puppet") h = sheetPuppet(s);
  else if (name === "edu") h = sheetEdu(s);
  else if (name === "foster") h = sheetFoster(s);
  else if (name === "ward") h = sheetWard(s);
  else if (name === "kept") h = sheetKept(s);   // v5.2.1
  else if (name === "roll") h = sheetRoll(s);   // v5.3.0
  else if (name === "wall") h = sheetWall(s);
  else if (name === "book") h = sheetBook(s);
  else if (name === "firstp") h = firstPillarSheet(s);
  else if (name === "deadbook") h = sheetDeadBook(s);   // v2.7.3
  else if (name === "dead") h = sheetDead(s);
  else if (name === "hollow") h = sheetHollow(s);   // v8.2.0
  else if (name === "knows") h = sheetKnows(s);   // v9.0.0
  else if (name === "find") h = sheetFind(s);   // v2.7.12
  else if (name === "wars") h = sheetWars(s);
  else if (name === "region") h = sheetRegion(s);
  else if (name === "land") h = sheetLand(s);
  else if (name === "lists") h = sheetLists(s);
  else if (name === "hearth") h = sheetHearth(s);
  else if (name === "chest") h = sheetChest(s);
  else if (name === "life") h = sheetLife(s);
  else if (name === "lasting") h = sheetLasting(s);
  else if (name === "table") h = sheetTable(s);
  else if (name === "word") h = sheetWord(s);
  else if (name === "between") h = sheetBetween(s);
  else if (name === "peace") h = sheetPeace(s);   // v3.0.7
  else if (name === "greatw") h = sheetGreatWarden(s);   // v3.1.0
  else if (name === "recap") h = sheetRecap(s);   // v2.7.7
  else if (name === "pillar") h = sheetPillar(s);
  else if (name === "legend") h = sheetLegend(s);
  else if (name === "blade") h = sheetBlade(s);
  else if (name === "lay") h = sheetLay(s);
  else if (name === "sword") h = sheetSword(s);
  else if (name === "worn") h = sheetWorn(s);
  else if (name === "look") h = sheetLook(s);
  else if (name === "grant") h = sheetGrant(s);
  else if (name === "landfor") h = sheetLandFor(s);
  else if (name === "claimkin") h = sheetClaimKin(s);
  else if (name === "unseat") h = sheetUnseat(s);
  else if (name === "keep") h = sheetKeep(s);
  else if (name === "place") h = sheetPlace(s);
  else if (name === "which") h = sheetWhich(s);
  if (!/^(life|book|battles|bladehist|deadbook)$/.test(name)) h = BL.crownWord(s, h, 1);   // v7.0.0: while a Queen reigns. Not in the books: there was a King then
  sh.innerHTML = `<div class="wrap fade"><div class="pop">${name === "siege" ? "" : popBar(h)}${h}</div></div>`; sh.classList.toggle("fit", name === "siege"); sh.hidden = false; lockScroll();
}
function renderPick(s) {
  const id = V.pick, close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  if (id === "contracts") return contractBoard(s) + close;
  if (id === "delve") return `<h2>Delve</h2>${Object.keys(C.DUNGEONS).filter(k => !C.DUNGEONS[k].hollow).map(k => `<button class="btn" data-a="go" data-id="delve" data-o="${k}"><b>${esc(C.DUNGEONS[k].name.replace(/^the /, "The "))}</b><span>${esc(C.DUNGEONS[k].desc)}</span></button>`).join("")}${close}`;
  if (id === "hunt") {
    const lairs = Object.keys(s.lairs).filter(k => s.lairs[k] === 1), men = BL.men(s);
    return `<h2>Hunt</h2><p class="muted small">${s.origin ? "Alone, no one sees what you do with the body. With men, the hunt is safer but they're witnesses." : "Alone, or with men at your back. It's safer with men."}</p>${lairs.map(k => { const c = C.CREATURES[k]; return `<div class="card"><h2>${esc(cap1(c.name))}</h2><p class="small muted" style="margin:0">Near ${esc(C.PLACES[c.place].name)}.${s.origin ? raiseLine(s, k) : ""}</p>
      <div class="row"><button class="btn center" data-a="go" data-id="hunt" data-o="${k}" data-p="0"><b>Alone</b></button>${men >= 5 ? `<button class="btn center" data-a="go" data-id="hunt" data-o="${k}" data-p="${Math.min(men, 30)}"><b>With ${Math.min(men, 30)} men</b></button>` : ""}</div></div>`; }).join("")}${close}`;
  }
  if (id === "drill") return `<h2>Drill ${ibtn("drillhelp")}</h2><p class="muted small">0.3 gold a man. Drilled men can still take a short job this season, a little tired.</p>${itxt("drillhelp", "Only the companies that can learn the formation drill; the rest stay free. A short job is an escort, bandits, raiders or trouble, fought at -10%; not a long contract, a war or a siege.")}${coPicker(s)}${(() => {   // v7.0.0: what each one costs and who learns it, in a line; the ones nobody can learn in one line at the end
    const L = Object.keys(s.tactics).filter(t => t !== "line").map(t => [t, selCos(s).filter(c => BL.drillable(c, t))]), no = L.filter(x => !x[1].length);
    const say = (cos, t) => { const need = cos.filter(c => !c.drills[t]), n = need.length, k = cos.length - n, one = cos.length <= 3; return !n ? "they know it; again, for practice" : `${one ? need.map(c => esc(c.name)).join(", ") : `${n} companies`} ${n === 1 ? "learns" : "learn"} it${k ? `, ${k} know${k === 1 ? "s" : ""} it` : ""}`.replace("1 companies", "one company"); };
    return more("drill", L.filter(x => x[1].length).map(([t, cos]) => `<button class="btn" data-a="go" data-id="drill" data-o="${t}"><b>${esc(C.TACTICS[t].name)}</b><span>${fmt(BL.drillCost(s, cos))} gold · ${say(cos, t)}</span></button>`)) + (no.length ? `<p class="small dim" style="margin:10px 0 0">None of ${L.length > no.length ? "these companies" : "your companies"} can learn: ${esc(no.map(x => C.TACTICS[x[0]].name).join(", "))}.</p>` : "");
  })()}${close}`;
  if (id === "war") return pickWar(s);
  if (id === "scheme") return pickScheme(s);
  if (id === "trouble") {   // v1.8.34: with several troubles, a list first, then who rides against the one you pick
    const TR = BL.troubles(s), one = tid => { const t = s.realm.hold[tid].trouble; return `<div class="co"><div class="top"><b>${esc(C.TROUBLES[t.kind].name)} at ${esc(HNm(tid))}</b></div><p class="small muted" style="margin:2px 0 6px">About ${fmt(t.men)} of them, on ${esc(C.TERRAIN[C.HOLDINGS[tid].terrain].name.toLowerCase())}.${(() => { const c = s.realm.campaigns.find(c => c.target.kind === "trouble" && c.target.id === tid), L = c && s.realm.hold[c.lord] && s.realm.hold[c.lord].lord; return L ? ` <span style="color:var(--ok)">${esc(L.name)} is already riding against them; you'd go as well.</span>` : ""; })()}</p>${leadButtons(s, "trouble", tid)}</div>`; };
    const pick = V.trT && TR.includes(V.trT) ? V.trT : TR.length === 1 ? TR[0] : null;
    // v3.0.1 (Renzio: "when I deal with trouble myself I should be able to call my banners; it isn't a solo deed"): a toggle
    const ban = BL.sworn(s).length || BL.direct(s).length > 1 ? (() => { const n = BL.musterTotal(s) - BL.muster(s).filter(m => (V.trSkip || []).includes(m.from)).reduce((a, m) => a + m.men, 0); return BL.musterTotal(s) > 0 ? `<button class="btn${V.trBan ? " primary" : ""}" data-a="trban"><b>${V.trBan ? "Banners called" : "Call your banners"} · about ${fmt(n)} men</b><span>${V.trBan ? "Tap to ride without them." : "Your lords' and keeps' levies ride with you. Each lord likes it a little less (-3), and a lord with trouble of his own stays home."}</span></button>` : ""; })() : "";
    // v3.3.1 (Renzio: "calling banners for trouble should have toggles like it usually does, not ALL the banners; exclude the busy ones"): the same rows as the march
    const SKt = V.trSkip || [], banRows = !V.trBan ? "" : (() => { const all = BL.muster(s), M = all.filter(m => ["comes", "half"].includes(m.answer) && m.men > 0); if (!M.length) return "";
      const why = { busy: "busy with trouble", away: "already in the field", shut: "besieged", price: "want paying", refuses: "won't come" }, home = Object.keys(why).map(k => [k, all.filter(m => m.answer === k).length]).filter(x => x[1]).map(([k, n]) => `${n} ${why[k]}`);
      return `<div class="card" style="margin-top:6px">${more("trban", canFirst(M, ["comes", "half"]).map(m => { const can = ["comes", "half"].includes(m.answer), off = can && SKt.includes(m.from);
        return `<${can ? `button data-a="trbanrow" data-id="${esc(m.from)}" class="banrow${off ? " off" : ""}"` : `div class="banrow"`}><span class="grow">${can ? (off ? "\u25CB " : "\u25CF ") : ""}${esc(m.lord || m.name)}</span><span style="color:${off ? "var(--soft)" : m.answer === "comes" ? "var(--ok)" : m.answer === "half" ? "var(--gold)" : "var(--soft)"}">${off ? "stays home" : m.answer === "comes" ? `${fmt(m.men)} men` : m.answer === "half" ? `${fmt(m.men)} (half)` : m.answer === "busy" ? "busy with trouble" : m.answer === "away" ? "already in the field" : m.answer === "shut" ? "besieged" : m.answer === "price" ? "wants paying: stays" : "won't come"}</span></${can ? "button" : "div"}>`; }), 6)}${allNone("tr", M, SKt)}<p class="tiny dim" style="margin:6px 0 0">Tap a lord to leave them home.${home.length ? ` Staying home anyway: ${home.join(", ")}.` : ""} A lord already riding against this trouble joins you without being called.</p></div>`; })();
    if (pick) return `<h2>Trouble in your lands</h2>${leadNote(s)}${ban}${banRows}${one(pick)}${close}`;
    // v2.8.22 (polish; 20 troubles made a 1,800px list): the ones no lord is on first, biggest first; past six, "N more"
    const onIt = tid => s.realm.campaigns.some(c => c.target.kind === "trouble" && c.target.id === tid) || (BL.lordOwnFight && BL.lordOwnFight(s, tid)), size = tid => s.realm.hold[tid].trouble.men;
    const L = TR.slice().sort((a, b) => (onIt(a) - onIt(b)) || size(b) - size(a)), btn = tid => { const t = s.realm.hold[tid].trouble; return `<button class="btn" data-a="trpick" data-id="${tid}"><b>${esc(C.TROUBLES[t.kind].name)} at ${esc(HNm(tid))}</b><span>About ${fmt(t.men)} of them${onIt(tid) ? (BL.lordOwnFight && BL.lordOwnFight(s, tid) ? ` · ${esc(s.realm.hold[tid].lord.name)} is fighting it (help: +6 opinion)` : " · a lord is on it") : ""}.</span></button>`; };
    return `<h2>Trouble in your lands</h2><p class="tiny dim" style="margin:0 0 6px">Pick one to choose who rides.${TR.length > 2 && BL.sworn(s).length ? " Or send a lord (Home → Your lands)." : ""}</p>${L.slice(0, 6).map(btn).join("") || `<p class="small muted">No trouble right now.</p>`}${L.length > 6 ? fold("tr-more", `<span class="small">${L.length - 6} more</span>`, L.slice(6).map(btn).join(""), "row-fold") : ""}${close}`;
  }
  if (id === "cover") { const I2 = BL.coverInfo(s); return `<h2>Cover your tracks</h2><p class="muted small">Suspicion ${Math.round(s.suspicion)}%${BL.nightOpen(s) ? `, the rider's trail ${Math.round(s.night.trail)}%` : ""}. Resting takes off about 10 a season; these take off about 20, at a price.</p>${Object.keys(C.COVER).map(k => { const c = C.COVER[k], i = I2[k], ok = i.ok !== false && s.gold >= i.cost; return `<button class="btn" data-a="go" data-id="cover" data-o="${k}" ${ok ? "" : "disabled"}><b>${esc(c.name)} · ${fmt(i.cost)} gold</b><span>${(i.ok === false ? esc(i.why) : `${esc(c.desc)}${i.odds < 100 ? ` The odds: ${chW(i.odds, 1)}.` : ""} ${esc(i.risk)}`)}</span></button>`; }).join("")}${close}`; }
  if (id === "adventure") return pickAdventure(s);
  if (id === "wilds") return pickWilds(s);
  if (id === "hunt_guest") return pickHuntGuest(s);
  if (id === "dig") return pickDig(s);
  if (id === "hboard") return pickHboard(s);
  if (id === "gloam") return pickGloam(s);
  if (id === "study") return `<h2>Study</h2>${more("study", s.books.filter(b => !s.tactics[C.BOOKS[b].tactic]).map(b => `<button class="btn" data-a="go" data-id="study" data-o="${b}"><b>${esc(C.BOOKS[b].name)}</b><span>${esc(C.BOOKS[b].blurb)} Teaches the ${esc(C.TACTICS[C.BOOKS[b].tactic].name.toLowerCase())}.${s.study && s.study.book === b ? " Half read." : ""}</span></button>`))}${close}`;
  return close;
}
// v3.5.0: the Hollow board, this year's contracts
function pickHboard(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, L = BL.hbList(s), H = s.hb;
  return `<h2>The Hollow board</h2><p class="tiny dim" style="margin:0 0 6px">Work for your dead, not for gold. 20 mana and an action each. Beat the hardest and something bigger comes next year. Odds are your sword alone: your dead fight beside you.</p>
    ${L.map(c => { const R = C.HB_RUNGS[c.r], why = BL.hbOk(s, c.r), od = BL.hbOdds(s, c.r);
      return `<button class="btn${c.r === H.L ? " gold" : ""}" data-a="go" data-id="hboard" data-o="${c.r}" ${why ? "disabled" : ""}><b>${esc(R.name)}${c.r === H.L ? " · the top of the ladder" : ""}</b><span>${esc(R.d)} Pays: ${esc(R.pay)}.${od != null ? ` Alone: ${od}%.` : ""}${why ? ` ${esc(why)}` : ""}</span></button>`; }).join("")}
    <p class="tiny dim" style="margin:6px 0 0">Ladder: rung ${Math.min(H.L, 6)} of 6. Won ${H.won || 0}.</p>${close}`;
}
// v8.0.0: one plan: what the dead could do the night before, beside the living army (nightwork.js), and the dead's roads
function tonightCard(s, t) {
  if (!s.origin) return ""; const nm = BL.artRank(s) >= 3, cost = nm ? BL.mCost(s, "necro", 3, C.NIGHT_MARCH_MANA) : 0, on = V.warWork || [], L = BL.nightWork(s, t, on), used = L.filter(w => w.on).reduce((a, w) => a + w.mana, 0) + (V.warNight ? cost : 0), left = s.hero.mana - used;
  if (!nm && !L.length) return "";
  const row = (a, k, sel, name, note, m) => { const no = !sel && left < m; return `<${no ? "div" : `button data-a="${a}" data-v="${k}"`} class="banrow"><span class="grow">${sel ? "\u25CF " : "\u25CB "}${esc(name)}</span><span style="white-space:nowrap;color:${sel ? "var(--ok)" : "var(--soft)"}">${no ? `needs ${m} mana` : `${note ? note + " · " : ""}${m} mana`}</span></${no ? "div" : "button"}>`; };
  return `<div class="card"><h2>Tonight</h2>${L.map(w => row("warwork", w.k, w.on, C.TONIGHT[w.k], `${esc(/^A /.test(w.who) ? "Shadow" : BL.given(w.who))} ${Math.round(w.p * 100)}%`, w.mana)).join("")}${nm ? row("warnight", V.warNight ? 0 : 1, V.warNight, "March by the dead's roads", "", cost) : ""}${!on.length && !V.warNight ? "" : `<p class="tiny dim" style="margin:6px 0 0">${V.warNight ? "You arrive unseen: their line is shaken, you know their formation, and no relief comes for two seasons." : on.includes("assassinate") ? "They'll know something wasn't natural about it." : "Whoever goes won't be in the battle."}</p>`}</div>`;
}
function pickWar(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  const T = BL.warTargets(s), t = V.warT && T.includes(V.warT) ? V.warT : null;
  // v3.0.2 (Renzio): your army can't march while it sits before a castle; say so here, not after the picking
  if (s.siege) return `<h2>March to war</h2><p class="small">Your army is besieging ${esc(HNm(s.siege.target))} (season ${s.siege.seasons + 1}). Take it or lift the siege before you march again. Your lords can still ride out for you.</p>
    <button class="btn" data-a="keep" data-id="${s.siege.target}"><b>To the siege</b><span>Starve, storm, offer terms or lift it.</span></button>${t && BL.sworn(s).length ? `<button class="btn" data-a="sendopen" data-target="holding:${t}"><b>Send a lord against ${esc(HNm(t))}</b><span>With their own levies. Doesn't use your season.</span></button>` : ""}${close}`;
  if (BL.comeWays && !BL.minor(s) && (V.warLone || !BL.men(s))) return pickLone(s);   // v9.1.0
  if (!t) {
    // v1.6.3: your strength against each target; province seats marked and listed first
    const own = BL.men(s), ban = BL.muster(s).reduce((a, m) => a + (m.answer === "comes" || m.answer === "half" ? m.men : 0), 0), you = own + ban;
    const odds = id => { const w = BL.oddsLabel(BL.marchForecast(s, id).win); return [w, /easy|likely/i.test(w) ? "var(--ok)" : w === "Even" ? "var(--gold)" : w === "Hard" ? "#d98a3a" : "var(--bad)"]; };   // v5.3.0: the same chance the next page shows
    const L = T.filter(id => !s.realm.campaigns.some(c => c.target.kind === "holding" && c.target.id === id)).sort((a, b) => (isProvSeat(b) - isProvSeat(a)) || (BL.defenders(s, a).field - BL.defenders(s, b).field));   // v3.0.4: not one your lord is already on
    return `<h2>March to war</h2><p class="muted small">Taking a holding starts a war with its house.</p><div class="card"><div class="hrow small"><span class="grow">Your men</span><b>${fmt(own)}</b></div><div class="hrow small"><span class="grow">Levies and banners likely to come</span><b>${fmt(ban)}</b></div><div class="hrow small"><span class="grow">You march with about</span><b>${fmt(you)}</b></div></div>${(() => { const oneHouse = new Set(L.map(id => s.realm.hold[id].liege)).size === 1;   // v2.8.22: the tab already names the house
      const row = id => { const r = s.realm.hold[id], D = BL.defenders(s, id), [ol, oc] = odds(id); return `<button class="btn" data-a="warpick" data-id="${id}"><b>${esc(HNm(id))} ${BL.keepTrait && C.KEEP_TRAITS[BL.keepTrait(id)] ? `<span class="pill">${esc(C.KEEP_TRAITS[BL.keepTrait(id)].name)}</span> ` : ""}${isProvSeat(id) ? `<span class="pill" style="border-color:var(--gold);color:var(--gold)">Province seat</span> ` : ""}${oneHouse ? `<span class="pill">House ${esc(C.HOUSES[r.liege].name)}</span>` : ""}</b><span><i style="font-style:normal;font-weight:600;color:${oc}">${ol}</i> · ~${fmt(D.field)} in the field, then ${fmt(D.gar)} on ${esc(C.WALLS[BL.wallsOf(s, id)].name.toLowerCase())}.</span></button>`; };
      // v1.8.34: one house at a time (tabs); the seats-first, easiest-first order stays inside each
      const hs = [...new Set(L.map(id => s.realm.hold[id].liege))];
      return ptabs("war", hs.map(h => { const M2 = L.filter(id => s.realm.hold[id].liege === h); return [h, C.HOUSES[h] ? C.HOUSES[h].name : h, M2.slice(0, 6).map(row).join("") + (M2.length > 6 ? fold("war-more-" + h, `<span class="small">${M2.length - 6} more</span>`, M2.slice(6).map(row).join(""), "row-fold") : ""), M2.length]; })); })()}${BL.comeWays && !BL.minor(s) ? `<button class="btn" data-a="warlone" data-v="1"><b>Go by yourself</b><span>Ride up to a gate, and see what they say.</span></button>` : ""}${close}`;
  }
  const STAY = BL.swordsStay ? BL.swordsStay(s, s.realm.hold[t].liege) : [], SK = (V.warSkip || []).concat(STAY), r = s.realm.hold[t], D = BL.defenders(s, t), M = BL.muster(s), price = M.filter(m => m.answer === "price" && !SK.includes(m.from)).reduce((a, m) => a + m.cost, 0);
  const oath = s.realm.liege === r.liege, night = tonightCard(s, t);
  const KT = BL.keepTrait && C.KEEP_TRAITS[BL.keepTrait(t)];
  return `<h2>March on ${esc(HNm(t))}</h2>${KT ? `<p class="small" style="margin:0 0 6px"><b>${esc(KT.name)}.</b> <span class="muted">${esc(KT.desc)}</span></p>` : ""}${BL.kingPower && BL.kingPower(s) && !BL.kingPower(s).weak && !(s.realm.houses[r.liege] && s.realm.houses[r.liege].war) ? BL.hasLeave && BL.hasLeave(s, r.liege) ? `<p class="tiny dim" style="margin:0 0 6px">${esc(BL.kingPower(s).name)} has called this war lawful. No herald will come.</p>` : `<p class="tiny dim" style="margin:0 0 6px">${esc(BL.kingPower(s).name)} keeps the King's peace: a new war may bring his herald.</p>` : ""}${(() => {   // v7.0.0: who's there and what it risks, once, at the top; it moves as you choose your banners below
    const F = BL.marchForecast(s, t, { skip: SK, pay: V.warPay }), K = BL.warBook(s, r.liege).aim, n = v => fmt(v < 20 ? v : Math.round(v / 10) * 10), gar = F ? F.gar : D.gar;
    return `<p class="small" data-marchf="1">${esc(BL.lordName(s, t))} holds it for House ${esc(C.HOUSES[r.liege].name)}. ${!F ? `Expect about ${fmt(D.field)} men in the field.` : F.out ? `${F.out === 100 ? "They'll ride out to meet you" : "They may ride out, or shut the gates"}, about ${fmt(D.field)} men${C.HOLDINGS[t].seat ? ", the whole house" : ""}. You win about <b>${F.win} times in 100</b> and lose <b>${n(F.lo)} to ${n(F.hi)}</b> of ${fmt(F.men)}.` : "Nobody is left to ride out."} Then ${fmt(gar)} on ${esc(C.WALLS[BL.wallsOf(s, t)].name.toLowerCase())}${F ? `, with food for about ${F.hold} season${F.hold === 1 ? "" : "s"}` : ""}. Their house may send relief.${K && K.id === t ? ` <span style="color:var(--gold)">This is what the war is for.</span>` : ""}</p>`; })()}
  ${BL.cause && BL.kingTemper && BL.kingTemper(s) && s.crown.house === r.liege && !(s.realm.houses[r.liege] && s.realm.houses[r.liege].war) ? (() => { const c = BL.cause(s); return `<div class="card alert"><p class="small" style="margin:0">This is war with the crown. The realm will judge your cause: <b>${c.word}</b> (${c.n}). ${c.word === "Righteous" ? "Houses that like you may rise with you." : c.word === "Arguable" ? "A little infamy." : "Infamy, every house thinks less of you, and lords who don't love you go over to the King."} The why is on the King's eye page.</p></div>`; })() : ""}
  ${oath ? `<div class="card alert"><p class="small" style="margin:0">You are sworn to House ${esc(C.HOUSES[r.liege].name)}. Marching on their lord breaks your oath, and they will come for your lands.</p></div>` : ""}
  <div class="card"><h2>Your banners</h2>${M.length ? more("warban", canFirst(M, ["comes", "half", "price"]).map(m => { const no = STAY.includes(m.from), can = !no && ["comes", "half", "price"].includes(m.answer), off = can && SK.includes(m.from);
    return `<${can ? `button data-a="warban" data-id="${esc(m.from)}" class="banrow${off ? " off" : ""}"` : `div class="banrow"`}><span class="grow">${can ? (off ? "\u25CB " : "\u25CF ") : ""}${esc(m.lord || m.name)}</span><span style="color:${off || no ? "var(--soft)" : m.answer === "comes" ? "var(--ok)" : m.answer === "half" ? "var(--gold)" : "var(--bad)"}">${no ? "won't fight friends" : off ? "stays home" : m.answer === "comes" ? fmt(m.men) : m.answer === "half" ? `${fmt(m.men)} (half)` : m.answer === "price" ? `wants ${fmt(m.cost)} gold` : m.answer === "busy" ? "busy at home" : m.answer === "away" ? "already in the field" : m.answer === "shut" ? "besieged at home" : "refuses"}</span></${can ? "button" : "div"}>`; }), night ? 3 : 5) : `<p class="small muted" style="margin:0">No banners to call.</p>`}
    ${allNone("war", M.filter(m => ["comes", "half", "price"].includes(m.answer)), SK, BL.swordCards(s, r.liege).some(c => c.liege !== r.liege && c.h !== r.liege && (!c.no || c.on)) ? `<button class="btn center${M.length > 2 ? "" : " grow"}" data-a="swords" data-foe="${r.liege}" style="margin:0;padding:6px 10px;min-height:44px;width:auto"><b style="font-size:14px;white-space:nowrap">Ask for swords</b></button>` : "")}<p class="tiny dim" style="margin:6px 0 0">Tap to leave a lord home. Coming costs goodwill${s.season === 2 ? ", more at harvest" : ""}.</p></div>
  <label class="lab">Feeding the army</label><div class="seg"><button data-a="warsup" data-v="haul" class="${V.warSup !== "forage" ? "on" : ""}">Haul supplies</button><button data-a="warsup" data-v="forage" class="${V.warSup === "forage" ? "on" : ""}">Forage</button></div>
  <p class="tiny dim">${V.warSup === "forage" ? "Free, but costs men to sickness and desertion, worse in winter." : "Eats your stores during a siege."}</p>
  ${price ? `<label class="lab">Resentful lords, who may turn on you</label><div class="seg"><button data-a="warpay" data-v="0" class="${!V.warPay ? "on" : ""}">Leave them</button><button data-a="warpay" data-v="1" class="${V.warPay ? "on" : ""}">Pay them (${fmt(price)} gold)</button></div>` : ""}
  ${night}
  <button class="btn primary center" data-a="wargo" style="margin-top:12px"><b>Sound the march</b><span>${fmt(BL.men(s))} of your men + ${fmt(M.filter(m => !SK.includes(m.from)).reduce((a, m) => a + m.men, 0) + (V.warPay ? M.filter(m => m.answer === "price" && !SK.includes(m.from)).reduce((a, m) => a + m.full, 0) : 0))} from your banners</span></button>
  <div class="row"><button class="btn center" data-a="warpick" data-id=""><b>Another target</b></button>${close}</div>`;
}
function pickScheme(s) {
  // v1.8.4 (Renzio): request an audience: an honest offer, gold or a threat, with the Mind's help; read him first to know the odds and whether he'd talk
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, rk = BL.mindRank(s), mc = rk >= 2 ? BL.mindCost(s, 2) : 0, mind = !!(V.audMind && rk >= 2 && s.hero.mana >= mc);
  const pc = (i) => i.exact ? `${Math.round(i.p * 100)}%` : `${Math.round(i.lo * 100)}–${Math.round(i.hi * 100)}%`;
  // v1.8.33 (Renzio: "pressing just changes the states but I don't know if the action is commenced"): the Mind switch is labelled as a setting,
  // the offers below are what you tap, and an empty list or a used court action says why
  const T = BL.schemeTargets(s).filter(id => !V.audOnly || id === V.audOnly), A = BL.actions(s).find(a => a.id === "scheme"), shut = !A || !A.ok;
  const none = T.length ? "" : `<p class="small" style="color:var(--warn);margin:8px 0">${esc(V.audOnly && BL.schemeWhy ? `${s.realm.hold[V.audOnly] && s.realm.hold[V.audOnly].lord ? s.realm.hold[V.audOnly].lord.name : "That lord"} can't be approached. ${BL.schemeWhy(s, V.audOnly)}` : "No lord you can reach right now. You can approach the lords of other houses in your own provinces and the ones next to them (not a great house's seat).")}</p>`;
  // v1.8.34: the list first (lords by house, best odds), then one lord's page with the offers
  if (!V.audOnly && T.length > 1) {
    const best = id => { const i = BL.audienceInfo(s, id, "bribe", mind), j = BL.audienceInfo(s, id, "promise", mind); return Math.round(Math.max(i.exact ? i.p : i.hi, j.exact ? j.p : j.hi) * 100); };
    const row = id => { const r = s.realm.hold[id], L = r.lord; return `<button class="btn" data-a="audpick" data-id="${id}"><b>${esc(L.name)} · up to ${chW(best(id), 1)}</b><span>${esc(HNm(id))} · ${fmt(r.levy)} levies · ${esc(L.traits.map(t => C.LORD_TRAITS[t].name).join(", "))}</span></button>`; };
    const hs = [...new Set(T.map(id => s.realm.hold[id].liege))];
    return `<h2>Request an audience ${ibtn("i-aud")}</h2>${itxt("i-aud", "A private word with another house's lord. Win him and he's your friend: men when you ask, and his oath the day you hold his region's seat, or the crown. A loyal one who refuses tells his liege; others keep it to themselves. Uses your court action. Reading him first (the Mind) shows the exact odds and whether he'd talk.")}
      ${shut ? `<p class="small" style="color:var(--warn);margin:4px 0 8px">${esc(A ? A.why || "You can't hold an audience this season." : "You can't hold an audience this season.")}</p>` : ""}
      <p class="tiny dim" style="margin:0 0 6px">Pick a lord to see the offers.</p>${ptabs("aud", hs.map(h => { const M = T.filter(id => s.realm.hold[id].liege === h).sort((a, b) => best(b) - best(a)); return [h, C.HOUSES[h].name, more("aud-" + h, M.map(row)), M.length]; }))}${close}`;
  }
  return `<h2>Request an audience ${ibtn("i-aud")}</h2>${itxt("i-aud", "A private word with another house's lord. Win him and he's your friend: men when you ask, and his oath the day you hold his region's seat, or the crown. A loyal one who refuses tells his liege; others keep it to themselves. Uses your court action.")}
  ${shut && T.length ? `<p class="small" style="color:var(--warn);margin:4px 0 8px">${esc(A ? A.why || "You can't hold an audience this season." : "You can't hold an audience this season.")}</p>` : ""}${none}
  ${rk >= 2 && T.length ? `<label class="lab">How you speak <span class="dim">· a setting, then pick an offer below</span></label><div class="seg" style="margin-bottom:8px"><button data-a="audmind" data-v="0" class="${mind ? "" : "on"}">Words only</button><button data-a="audmind" data-v="1" class="${mind ? "on" : ""}" ${s.hero.mana >= mc ? "" : "disabled"}>Lean on ${T.length === 1 && s.realm.hold[T[0]].lord.sex === "f" ? "her" : "his"} mind (${mc} mana)</button></div>` : ""}
  ${T.map(id => { const r = s.realm.hold[id], L = r.lord, th = t => BL.asThem(L, t), cost = BL.bribeCost(s, id), I = k => BL.audienceInfo(s, id, k, mind), ip = I("promise"), ib = I("bribe"), it = I("threat");
    return `<div class="card"><h2>${esc(L.name)}</h2><p class="small muted" style="margin:0">${esc(HNm(id))}, sworn to House ${esc(C.HOUSES[r.liege].name)}. ${fmt(r.levy)} levies. ${L.traits.map(t => C.LORD_TRAITS[t].name).join(", ")}.</p>
    <p class="tiny" style="margin:4px 0;color:${ip.exact ? "var(--soft)" : "var(--dim)"}">${ip.exact ? `${th("You've read him. If he refuses")}: <b>${Math.round(ip.risk * 100)}%</b> ${th("he tells")} House ${esc(C.HOUSES[r.liege].name)}.${ip.lean ? ` ${th("His")} heart is with House ${esc(C.HOUSES[ip.lean].name)}.` : ""}` : "Odds are a guess, and you can't tell if " + th("he'd talk.")}${!ip.exact && rk >= 0 ? ` <button class="chip" data-a="audread" data-id="${id}" ${s.hero.mana >= BL.mindCost(s, 0) ? "" : "disabled"}>${th("Read him first")} (${BL.mindCost(s, 0)} mana)</button>` : ""}</p>
    <div class="row"><button class="btn center" data-a="go" data-id="scheme" data-o="${id}" data-how="promise" ${shut ? "disabled" : ""}><b>An honest offer · ${pc(ip)}</b><span>Protection and a place at your court. Free.</span></button><button class="btn center" data-a="go" data-id="scheme" data-o="${id}" data-how="bribe" ${s.gold >= cost && !shut ? "" : "disabled"}><b>Gold · ${pc(ib)}</b><span>${fmt(cost)} gold</span></button>${it.p ? `<button class="btn center" data-a="go" data-id="scheme" data-o="${id}" data-how="threat" ${shut ? "disabled" : ""}><b>Threaten · ${pc(it)}</b><span>${th("Infamy. He'll hate you.")}</span></button>` : ""}</div></div>`; }).join("")}${close}`;
}
function sheetNight(s) {
  const N = s.night, D = BL.nightDeeds(s), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Done</b></button>`;
  const sel = V.nightDeed && C.NIGHT_DEEDS[V.nightDeed] ? V.nightDeed : null;
  if (sel && C.NIGHT_DEEDS[sel].target) {
    const rk = id => { const h = s.realm.hold[id].liege, H = h && s.realm.houses[h]; return H && H.war ? 0 : BL.isAlly && BL.isAlly(s, h) || BL.spouseHouse && BL.spouseHouse(s) === h ? 2 : 1; }, T = BL.nightTargets(s, sel).sort((a, b) => rk(a) - rk(b));   // v7.6.0: whoever you're at war with first, your allies last
    return `<h2>${esc(C.NIGHT_DEEDS[sel].name)}</h2><p class="muted small">Whose halls? The trail shown is before your alibi.</p>${more("nighthall", T.map(id => nightRow(s, sel, id)), 5)}<button class="btn center" data-a="nightdeed" data-d=""><b>Back</b></button>`;
  }
  const a = BL.alibi(s, s.siege ? "siege" : "rest");
  return `<h2>Tonight ${ibtn("i-night")}</h2><p class="muted small">${esc(N.name.replace(/^./, c => c.toUpperCase()))} rides after your day.</p>${itxt("i-night", "A good day alibi (contracts, drilling, the pits, the siege camp) keeps the trail cold; resting or practising alone doesn't. Repeating the same deed, or striking close to where you are, leaves a clearer trail.")}
  <button class="btn ${N.plan ? "" : "primary"}" data-a="nightset" data-d=""><b>Stay in</b><span>The trail cools and you rest.</span></button>
  ${(() => { const nb = d => `<button class="btn hollow ${N.plan && N.plan.deed === d.id ? "primary" : ""}" data-a="${d.target ? "nightdeed" : "nightset"}" data-d="${d.id}" ${d.ok ? "" : "disabled"}><b>${esc(d.name)} · ${d.mana} mana</b><span>${esc(d.ok ? d.desc : d.why)}</span></button>`, no = D.filter(d => !d.ok);   // v2.8.29: deeds you can't do tonight fold away
    return D.filter(d => d.ok).map(nb).join("") + (no.length ? fold("night-no", `<span class="small dim">${no.length} you can't do tonight</span>`, no.map(nb).join(""), "row-fold") : ""); })()}${close}`;
}
function reqHow(s, r) {
  const T = r.t, P = x => `<p class="small">${x}</p>`;
  if (/renown$/.test(T)) return P("Renown comes from fighting and from being seen: contracts and battles you lead yourself (half if a captain leads), pit fights, hunts, tourneys, beasts slain, feasts and holding court. Every action after your first in a season gives half.");
  if (/gold to found/.test(T)) return P("Earn gold with labour, pit fights and small jobs, then found your company from the Home tab.");
  if (/ men$/.test(T)) return P(s.title >= 4 ? "Hire sellswords on the Army tab, sign free companies, raise household men in your barracks, or muster your levies." : "Recruit on the Army tab (Recruit). Watch the wages and food: you need to pay them through next season. Winning contracts brings in the gold.");
  if (/Win a battle/.test(T)) return P("Take a contract with 200 or more enemies and win it. The contract board shows each job's size and odds; lead it yourself or send a captain.");
  if (/Win land/.test(T)) return P(`Around 120 renown and 500 men, a summons comes: ${esc(BL.home(s).patronShort)}'s war. Win it for them and ${esc(BL.home(s).grant)} is yours, or take ${esc(BL.home(s).grant)} by storm. If you lose, another chance comes later. It isn't the only way: the keep can also be given, inherited, married into or built up from nothing.`);
  if (/^Or: another way to/.test(T)) return P(`${esc(BL.home(s).grant)} has had no lord for eleven years, and ${esc(BL.home(s).patronShort)} can give it to anybody ${esc(BL.home(s).he)} likes. You can be useful to ${esc(BL.home(s).him)}, or go round ${esc(BL.home(s).him)}: the old family, the summer lists, a debt, a village nobody lives in. No army needed, at any title from Sellsword up.`) + `<button class="btn primary center" data-a="sheet" data-s="land"><b>Ways to ${esc(BL.home(s).grant)}</b></button>`;
  if (/^Or: speak for/.test(T)) return P("There's a way to be High Lord with one keep. When most of a province's lords would say your name, the Crown can put it in writing, or the great house that holds the castle can say it for you. If nearly all of them say it, they don't need anybody's leave. Nobody loses a gate.") + P("The lords go by what you've done for them: bread in a bad year, a ride when the farms are burning, a fair answer over somebody's will. Trade routes, loans, a marriage into their house and a clean name help. Taking keeps nearby doesn't.") + `<button class="btn primary center" data-a="sheet" data-s="region"><b>Your province</b></button>`;
  if (/province seat/.test(T)) {
    const seats = (BL.warTargets ? BL.warTargets(s) : []).filter(id => isProvSeat(id)), D = id => BL.defenders(s, id);
    return P("Each of the 8 provinces has one seat, the great house's castle (Highgate for Kessmoor, Greyhelm for the Wintermarch and so on). Take one and you hold that province.") +
      P("How: <b>Fight and explore → March to war</b> and pick the seat, or <b>Realm → Send a lord</b> against it (several lords can ride together). You win the field battle, then hold the siege until they starve or you storm it. Seats are strong, so bring your banners, the Hollow, and a full purse for wages.") +
      // v3.2.6 (Renzio, from Sunvale: "every other house has way more levies than me"): weakest first, your own strength beside
      // them, why a seat is so strong, and the kneel that makes you High Lord in one stroke
      (seats.length ? P(`In reach now, weakest first: ${seats.slice().sort((a, b) => D(a).field - D(b).field).map(id => `<b>${esc(C.HOLDINGS[id].name)}</b> (${esc(C.PROVINCES[C.HOLDINGS[id].prov].short)}, ~${fmt(D(id).field)} in the field)`).join(", ")}. You: about ${fmt(Math.round(BL.yourStrength(s) / 100) * 100)} with your banners.`) +
        P("A great house defends its seat with half of everything else it holds, so the richest house's seat is the hardest, even next door. Its war with another house, or keeps of its taken first, thin the host.") +
        P("When a great house's seat falls, choose <b>Make the house kneel</b>: its head and every lord still sworn to it swear to you. That is the seat and your sworn lords in one stroke.") : P("No seat is in reach yet. You can march on holdings in your own provinces and the ones next to them, so take holdings toward a seat first. The crown's seat can't be taken until you're High Lord."));
  }
  if (/sworn lords/.test(T)) return P("A lord is sworn to you when their holding's liege is you. Take a holding that has a lord (war or a lord you send) and keep them, or make friends first: a lord you win over with <b>Request an audience</b>, an agent or a loan swears to you the day you take his region's seat. A great house that kneels brings all its lords at once. Keep their opinion above 25 or they may rebel.");
  return P("Keep playing toward it; the number fills as you go.");
}
function sheetSend(s) {
  const R = s.realm, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const lords = BL.sworn(s).filter(id => !BL.inField(s, id) && R.hold[id].lord.op >= 25 && !BL.isFallen(s, id)).sort((a, b) => R.hold[b].levy - R.hold[a].levy);   // v7.0.0: the most men first; nobody rides out of a hall the Gloam has
  const T = BL.campaignTargets(s), O = V.send;
  if (!lords.length) return `<h2>Send a lord</h2><p class="muted">No sworn lord is both free and willing (opinion 25+).</p>${close}`;
  O.lords = (O.lords || (O.lord ? [O.lord] : [])).filter(id => lords.includes(id)); if (!O.lords.length) O.lords = [lords[0]]; O.lord = O.lords[0];
  const many = O.lords.length > 1, brings = O.lords.reduce((a, id) => a + R.hold[id].levy, 0);
  if (!O.target || !T.some(t => t.kind + ":" + t.id === O.target)) O.target = T.length ? T[0].kind + ":" + T[0].id : null;
  if (O.co && !s.companies.some(c => c.id === +O.co && c.captain && c.men > 0 && !BL.awayCompanies(s).includes(c.id))) O.co = null;   // v1.8.10: an empty captain's post (v1.8.5) can't go
  const L = R.hold[O.lord].lord, Fm = L.sex === "f", label = t => t.kind === "trouble" ? `${C.TROUBLES[R.hold[t.id].trouble.kind].name} at ${HNm(t.id)}` : t.kind === "threat" ? `Break the siege of ${HNm(t.id)}` : `Take ${HNm(t.id)}${isProvSeat(t.id) ? " (province seat)" : ""}`;
  // v1.8.34: three pages (who rides, against what, how), with the odds and Send always under them
  const tgt = T.find(t => O.target === t.kind + ":" + t.id);
  const pWho = `<p class="tiny dim" style="margin:0 0 6px">Tap more than one to ride together.</p>${(R => { const on = (_, i) => i < 7 || O.lords.includes(lords[i]), up = R.filter(on), rest = R.filter((x, i) => !on(x, i)); return up.join("") + (rest.length ? fold("sendwho", `${rest.length} more lords`, rest.join("")) : ""); })(lords.map(id => `<button class="btn ${O.lords.includes(id) ? "primary" : ""}" data-a="sendset" data-k="lord" data-v="${id}"><b>${esc(R.hold[id].lord.name)}</b><span>${fmt(R.hold[id].levy)} levies · ${BL.opTier(R.hold[id].lord.op)} · ${esc(R.hold[id].lord.traits.map(t => C.LORD_TRAITS[t].name).join(", "))}</span></button>`))}`;   // v7.6.0: a king has thirty of them: the seven with most men, whoever's chosen, and the rest behind a line
  const PL = BL.sendPlan(s), all = PL.length > 1 ? `<button class="btn primary" data-a="sendall"><b>One lord each, ${PL.length} at once</b><span>Careful orders · ${(L => Math.min(...L) === Math.max(...L) ? L[0] : `${Math.min(...L)} to ${Math.max(...L)}`)(PL.map(p => p.win))} in 100 to win</span></button>` : "";   // v6.0.0
  const pAgainst = `${all}${T.length ? more("send", T.filter((t, i) => i < 6 || (t.kind === "holding" && isProvSeat(t.id))).map(t => `<button class="btn ${O.target === t.kind + ":" + t.id ? "primary" : ""}" data-a="sendset" data-k="target" data-v="${t.kind}:${t.id}"><b>${esc(label(t))} ${sendPill(s, O, t)}</b><span>${fmt(t.men)} ${t.kind === "holding" ? "in the field, then a siege." : "of them"}${t.kind === "holding" ? ` ${esc(keepDist(s, t.id))}` : ""}</span></button>${t.kind === "holding" ? `<button class="chip" data-a="keep" data-id="${t.id}" style="margin:-4px 0 8px">Details: ${esc(HNm(t.id))}</button>` : ""}`), 4) : `<p class="small muted">Nothing to send ${Fm ? "her" : "him"} against.</p>`}`;   // v2.0.2: past four, the rest fold
  const pHow = `<label class="lab" style="margin-top:0">Orders</label><div class="seg">${Object.keys(C.ORDERS).map(k => `<button data-a="sendset" data-k="orders" data-v="${k}" class="${(O.orders || "careful") === k ? "on" : ""}">${esc(C.ORDERS[k].name)}</button>`).join("")}</div>
  <p class="tiny dim">${esc(C.ORDERS[O.orders || "careful"].desc)}</p>
  <label class="lab">A captain at ${Fm ? "her" : "his"} side</label><div class="seg"><button data-a="sendset" data-k="co" data-v="" class="${!O.co ? "on" : ""}">None</button>${s.companies.filter(c => c.captain && c.men > 0 && !BL.awayCompanies(s).includes(c.id)).slice(0, 3).map(c => `<button data-a="sendset" data-k="co" data-v="${c.id}" class="${+O.co === c.id ? "on" : ""}">${esc(BL.given(c.captain.name))}</button>`).join("")}</div>
  <p class="tiny dim">${O.co ? `${esc(s.companies.find(c => c.id === +O.co).captain.name)} and ${esc(s.companies.find(c => c.id === +O.co).name)} go too: honest reports, a restrained lord, more strength. ${L.traits.includes("proud") ? `${esc(L.name)} is proud and will resent the minder.` : ""}` : Fm ? "She goes alone with her levies." : "He goes alone with his levies."}</p>
  ${s.court && s.court.wall.length ? `<label class="lab">One of the Pillars at ${Fm ? "her" : "his"} side</label><div class="seg"><button data-a="sendset" data-k="wall" data-v="" class="${!O.wall ? "on" : ""}">None</button>${s.court.wall.filter(w => !w.away && !w.held && !R.campaigns.some(c => c.wall === w.id)).slice(0, 3).map(w => `<button data-a="sendset" data-k="wall" data-v="${w.id}" class="${+O.wall === w.id ? "on" : ""}">${esc(BL.given(w.name))}</button>`).join("")}</div><p class="tiny dim">A Pillar keeps the lord honest like a captain does, and doesn't take a company away from you.</p>` : ""}`;
  return `<h2>Send a lord ${ibtn("i-send")}</h2>${itxt("i-send", "A sworn lord rides with his own levies. It doesn't use your season. Without one of your captains or Pillars at his side, he may lie about losses, pocket the loot, or burn villages in your name.")}
  <p class="small" style="margin:0 0 6px"><b>${esc(many ? `${L.name} and ${O.lords.length - 1} more` : L.name)}</b> <span class="muted">· ${fmt(brings)} men · ${esc(C.ORDERS[O.orders || "careful"].name.toLowerCase())}${O.co || O.wall ? ", with a minder" : ""}</span></p>
  ${ptabs("send", [["who", "Who", pWho, O.lords.length], ["against", "Against", pAgainst, null], ["how", "How", pHow, null]], { first: "against" })}
  ${sendOddsLine(s, O)}<button class="btn primary center" data-a="senddo" ${O.target ? "" : "disabled"}><b>Send ${many ? `${O.lords.length} lords` : esc(L.name)}</b></button>${close}`;
}
function sendOddsLine(s, O) {
  if (!O.target) return ""; const [kind, id] = O.target.split(":"), A = BL.campaignOdds && BL.campaignOdds(s, sendArgs(O, { kind, id })); if (!A) return "";
  const many = (O.lords || []).length > 1, he = many ? "they" : "he";
  const bits = [`Winning${kind === "holding" ? " the field" : ""}: ${chW(A.win, 1)}. ${fmt(A.mine)} against ${fmt(A.enemy)}.`];
  if (kind === "holding") bits.push(`Then about ${A.siege} season${A.siege === 1 ? "" : "s"} of siege before it falls.`);
  if (A.wait) bits.push(`Careful orders: ${he}'ll hold back and wait for your word while under 1.3 to 1.`);
  if (A.coward) bits.push(`A coward with no minder: he may hold back anyway.`);
  return `<p class="small" data-sendodds="${A.win}" style="margin:10px 0 4px"><b>Odds</b> ${sendPill(s, O, { kind, id })} <span class="muted">${bits.join(" ")}</span></p>`;   // v2.8.29: chW is HTML; escaping it showed the markup as text
}
function sheetCaptain(s) {
  const c = s.companies.find(x => x.id === V.capCo), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!c) return close;
  const vets = s.realm.standouts, hires = BL.captainHires(s), line = k => `command ${k.skill}, sword ${R[k.sword || 0]}${(k.known || []).length ? `, ${(k.known || []).map(t => C.CAPTAIN_TRAITS[t].name).join(", ")}` : ""}${(k.traits || []).length > (k.known || []).length ? ", ?" : ""}`;
  return `<h2>Captain of ${esc(c.name)}</h2><p class="muted small">Now: ${esc(c.captain.name)} (${esc(line(c.captain))}). A captain's command makes his company fight better; his traits colour how.</p>
  ${vets.length ? `<label class="lab">Veterans who stood out</label>${vets.map(v => `<button class="btn" data-a="capset" data-k="v${v.id}"><b>${esc(v.name)}</b><span>${esc(line(v))}. ${esc(BL.bondTier(v.bond))}. Free.</span></button>`).join("")}` : ""}
  <label class="lab">Sellsword captains for hire</label>${hires.map(k => `<button class="btn" data-a="capset" data-k="h${k.id}" ${s.gold >= k.cost ? "" : "disabled"}><b>${esc(k.name)} · ${fmt(k.cost)} gold</b><span>${esc(line(k))}. A stranger.</span></button>`).join("")}${close}`;
}
function selCos(s) { const F = freeC(s), off = V.coOff || [], p = F.filter(c => !off.includes(c.id)); return p.length ? p : F; }
function twinTag(s, c, same) {
  if (same.length < 2) return "";
  if (ROWSUB && (c.splitOff || c.rejoin || same.some(x => x.rejoin === c.id))) return "";
  const U = BL.used(s), job = U.cos && U.cos[c.id];
  if (c.splitOff || c.rejoin) return " (stayed home)";
  if (job && same.some(x => x.rejoin === c.id)) return " (on a job)";
  return ` ${same.indexOf(c) + 1}`;
}
function coPicker(s) {
  const F = freeC(s); if (F.length < 2) return "";
  const on = selCos(s).map(c => c.id);
  // v2.8.2: the company chips fold under one line (the drill and other pickers were 1.7 screens)
  return fold("co-pick", `<span>Who goes: <b>${on.length} of ${plural(F.length, "company", "companies")}</b> <span class="dim">· the rest can take another job</span></span>`, `<div class="chips">${F.map(c => `<button class="pill${on.includes(c.id) ? " good" : ""}" data-a="cosel" data-id="${c.id}">${on.includes(c.id) ? "✓ " : ""}${esc(coLabel(s, c))} · ${fmt(c.men)}${drilledFree(s, c) ? " · drilled" : ""}</button>`).join(" ")}</div>`, "bdfold");
}
function trainSheet(s, id) {
  const A = BL.actions(s).find(x => x.id === id);
  return `<h2>${esc(A ? A.name : "Train")}</h2>${trainKV(s, id) || `<p class="small muted">${esc(A ? A.desc : "")}</p>`}
    <div class="row" style="margin-top:12px"><button class="btn primary center" data-a="act" data-id="${id}" data-ok="1"><b>Confirm</b><span>${V.repeat>1&&A?.plan?"Repeat up to "+V.repeat+" seasons":"Now · 1 action"}</span></button><button class="btn center" data-a="trainno"><b>Cancel</b></button></div>
    ${id==="train_art"&&BL.artRankRaw(s)>BL.artRank(s)?`<button class="btn" data-a="act" data-id="seek">Seek lore<span>The next rank is blocked by lore. Review the expedition.</span></button>`:
      ["train_sword","train_art"].includes(id)&&(id==="train_sword"?BL.swordRank(s):BL.artRank(s))<5?`<button class="btn" data-a="act" data-id="${id}" data-ok="1" data-rank="1">Until next rank<span>Up to 8 seasons · stops for decisions, danger or rank</span></button>`:""}`;
}
// v1.8.6 (Renzio): spar with one of your people while you train
function sparBlock(s, id) {
  const SP = id === "train_sword" && BL.sparPartners ? BL.sparPartners(s) : [], cur = SP.find(x => x.ref === s.sparWith), pv = cur && BL.sparPreview(s, cur.ref);
  return SP.length ? `<label class="lab" style="margin-top:8px">Spar with <span class="dim">(bond +4)</span></label><div class="row" style="flex-wrap:wrap;gap:6px"><button class="chip${cur ? "" : " on"}" data-a="spar" data-r="">Train alone</button>${SP.slice(0, 10).map(x => `<button class="chip${cur === x ? " on" : ""}" data-a="spar" data-r="${x.ref}">${esc(BL.given(x.p.name))} <span class="dim">${esc(x.post.split(",")[0])} · ${C.RANKS[x.rank]}</span></button>`).join("")}${(() => { const W = BL.household(s).filter(H => (H.ref.startsWith("wall") || H.ref.startsWith("cap") || H.ref.startsWith("lt") || H.ref === "cou:marshal") && BL.hurt && BL.hurt(s, H.p)).slice(0, 4);   // v3.2.2: the wounded shown, not hidden
    return W.map(H => `<button class="chip no" disabled>${esc(BL.given(H.p.name))} <span class="dim">wounded, ${Math.max(1, H.p.hurt - s.turn)} season${H.p.hurt - s.turn > 1 ? "s" : ""}</span></button>`).join(""); })()}</div>${pv ? `<p class="tiny" style="margin:4px 0 0;color:var(--soft)">${pv.learn ? `${esc(pv.name)} is the better sword: you learn faster.` : pv.teach ? `${esc(pv.name)} learns from you: ${pv.have}/${pv.need} toward ${C.RANKS[pv.rank + 1]} (+${pv.pts} a session).` : "Evenly matched: good for you both."}</p>` : ""}` : "";
}
// v1.8.9 (Renzio): spar from the person's own card too (Pillars, captains, lieutenants); it's your sword training for the season
function sparBtn(s, ref) {
  if (!BL.sparPartners) return ""; const P = BL.sparPartners(s).find(x => x.ref === ref); if (!P) return "";
  const A = BL.actions(s).find(x => x.id === "train_sword"), pv = BL.sparPreview(s, ref), first = esc(BL.given(P.p.name));
  const what = pv.learn ? `${first} is the better sword: you learn faster.` : pv.teach ? `${first} learns from you: ${pv.have}/${pv.need} toward ${C.RANKS[pv.rank + 1]} (+${pv.pts}).` : "An even match: good for you both.";
  return `<button class="btn" data-a="sparnow" data-r="${esc(ref)}" ${A && A.ok ? "" : "disabled"}><b>Spar with ${first}</b><span>${A && A.ok ? `Trains your sword. Bond +4. ${what}` : esc((A && A.why) || "You can't train this season.")}</span></button>`;
}
// v1.3.5 (Renzio): the training tiles show where you stand and this season's gain, without a tap
function tileXP(s, id) {
  const P = BL.trainPreview(s, id), H = s.hero, R = C.RANKS; if (!P) return "";
  const r = { train_sword: [BL.swordRank(s), H.sword, P.sword, C.SWORD_XP], train_art: [BL.artRankRaw(s), H.necro, P.necro, C.ART_XP], train_mind: [BL.mindRank(s), H.mind || 0, P.mind, C.MIND_XP], train_fire: [BL.fireRank(s), H.fire || 0, P.fire, C.FIRE_XP] }[id];
  // v1.3.6 (Renzio): out of how much, e.g. 875/1,000
  if (id === "train_fire" && BL.fireCapped(s)) return `<i class="txp">${R[r[0]]} · needs Arcana ${BL.fireArcanaFor(r[0] + 1)} <em>(you ${H.stats.arcana})</em></i>`;   // v1.6.4
  if (id === "train_art" && BL.artRankRaw(s) > BL.artRank(s)) return `<i class="txp">${R[Math.max(0, BL.artRank(s))]} · needs Lore ${BL.artRankRaw(s)} <em>(you ${H.lore})</em></i>`;   // v7.11.0: the same for necromancy, which your lore holds back
  if (r) { const nx = r[3][r[0] + 1], from = r[3][r[0]] || 0; return `<i class="txp">${R[Math.max(0, r[0])]} · ${fmt(r[1] - from)}${nx != null ? `/${fmt(nx - from)}` : ""} xp <em>+${fmt(r[2])}</em></i>`; }
  if (id === "seek") { const nx = C.LORE_NEED[H.lore + 1], from = nx != null ? C.LORE_NEED[H.lore] : 0; return `<i class="txp">Lore ${H.lore} · ${fmt(H.lorePts - from)}${nx != null ? `/${fmt(nx - from)}` : ""} pts <em>+${P.lore}</em></i>`; }
  return "";
}
function trainKV(s, id) {
  const A = BL.actions(s).find(x => x.id === id), P = BL.trainPreview(s, id), H = s.hero, R = C.RANKS;
  const line = (label, xp, T, rank, gainN, held) => { const nx = T[rank + 1];
    return `<dt>${label}</dt><dd><b>${R[Math.max(0, rank)]}</b> · ${fmt(xp)} xp${nx != null ? `<br><span class="tiny dim">${R[rank + 1]} at ${fmt(nx)} (${fmt(Math.max(0, nx - xp))} to go)</span>` : `<br><span class="tiny dim">The highest rank</span>`}</dd>
      <dt>This season</dt><dd><b style="color:var(--good,#74c487)">+${fmt(gainN)} xp</b>${nx != null && xp + gainN >= nx && !held ? ` <span class="pill gold">rank up</span>` : ""}</dd>`; };
  let kv = "";
  if (P) {
    if (id === "train_sword") kv = line("Sword", H.sword, C.SWORD_XP, BL.swordRank(s), P.sword);
    else if (id === "train_art") { const held = BL.artRankRaw(s) > BL.artRank(s); kv = line("Necromancy", H.necro, C.ART_XP, held ? BL.artRank(s) : BL.artRankRaw(s), P.necro, held); if (held) kv += `<dt>Held back</dt><dd><b style="color:var(--warn)">Needs Lore ${BL.artRankRaw(s)}</b> (you have ${H.lore}). Your xp is enough; the rank comes with the lore.</dd>`; }
    else if (id === "train_mind") kv = line("The Mind", H.mind || 0, C.MIND_XP, BL.mindRank(s), P.mind);
    else if (id === "train_fire") { kv = line("Fire", H.fire || 0, C.FIRE_XP, BL.fireRank(s), P.fire, BL.fireCapped(s)); if (BL.fireCapped(s)) kv += `<dt>Held back</dt><dd><b style="color:var(--warn)">Needs Arcana ${BL.fireArcanaFor(BL.fireRank(s) + 1)}</b> (you have ${H.stats.arcana}). Your xp is enough; the rank comes when your arcana does. Practising Fire or the art can raise it.</dd>`; }
    else if (id === "seek") { const nx = C.LORE_NEED[H.lore + 1]; kv = `<dt>Lore</dt><dd><b>Level ${H.lore}</b> · ${plural(H.lorePts, "point")}${nx != null ? `<br><span class="tiny dim">Level ${H.lore + 1} at ${nx} (${Math.max(0, nx - H.lorePts)} to go)</span>` : ""}</dd><dt>This season</dt><dd><b style="color:var(--good,#74c487)">+${P.lore} lore</b>${P.necro ? ` and +${fmt(P.necro)} necromancy xp` : ""}</dd>`; }
    if (P.gold < 0) kv += `<dt>Cost</dt><dd>${fmt(-P.gold)} gold</dd>`;
  }
  const risk = { train_art: "A small chance someone sees.", train_fire: "A small chance someone sees.", train_mind: "People sometimes feel you there." }[id] || "";
  const rep = A && A.plan && V.repeat > 1 ? `<p class="tiny dim" style="margin:6px 0 0">Set to repeat for ${V.repeat} seasons: about this much each season.</p>` : "";
  return P ? `<dl class="kv" style="margin:6px 0 0">${kv}</dl>${risk ? `<p class="tiny dim" style="margin:6px 0 0">${risk}</p>` : ""}${rep}${sparBlock(s, id)}` : "";
}
/* v5.2.0: what next season does to gold and food, a bad one beside it, and what to do about it */
function coinCard(s) {
  const F = BL.coinForecast(s), sg = n => `<b style="color:var(--${n >= 0 ? "ok" : "bad"})">${n >= 0 ? "+" : "−"}${fmt(Math.abs(n))}</b>`, lord = F.bad.why.length;
  const goldBad = F.net < 0 && F.goldRuns < 8, foodBad = F.foodRuns < 3, thin = !goldBad && s.gold + F.bad.net < 0;
  const big = F.out.slice().sort((a, b) => b[1] - a[1])[0];
  const say = goldBad ? `${F.goldRuns < 1 ? "Your gold won't last the season" : `Gold lasts about ${F.goldRuns} season${F.goldRuns === 1 ? "" : "s"}`}. ${big ? `${big[0]} take${/s$/.test(big[0]) && big[0] !== "The Lantern Watch" ? "" : "s"} ${fmt(big[1])}.` : ""}` : thin ? "One bad season would empty the chest." : F.net < 0 ? `Gold for about ${F.goldRuns} seasons.` : "";
  const R = (goldBad || thin ? BL.remedies(s, "gold").slice(0, 2) : []).concat(foodBad ? BL.remedies(s, "food").slice(0, 1) : []);
  const tap = r => `<button class="btn" ${Object.entries(r.tap).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")}><b>${esc(r.title)}</b><span>${esc(r.line)}</span></button>`;
  return `<div class="card" data-coin="${F.net}"><h2>Next season${lord ? ` ${ibtn("i-coin")}` : ""}</h2>${lord ? itxt("i-coin", `A bad one: ${esc(F.bad.why.join(", "))}. Not counting war or loot.${BL.lastGold(s) != null ? ` Last season: ${BL.lastGold(s) >= 0 ? "+" : "−"}${fmt(Math.abs(BL.lastGold(s)))} all in.` : ""}`) : ""}
    <table class="estate"><thead><tr><th></th><th>Now</th><th>Likely</th>${lord ? "<th>A bad one</th>" : ""}</tr></thead><tbody>
      <tr><th scope="row">Gold</th><td>${fmt(s.gold)}</td><td>${sg(F.net)}</td>${lord ? `<td>${sg(F.bad.net)}</td>` : ""}</tr><tr><th scope="row">Food</th><td>${fmt(s.food)}</td><td>${sg(F.food)}</td>${lord ? `<td>${sg(F.bad.food)}</td>` : ""}</tr></tbody></table>
    <p class="small coinsay" style="margin:6px 0 0">${esc(say)}${foodBad ? ` Food lasts ${F.foodRuns < 1 ? "less than a season" : `${F.foodRuns} season${F.foodRuns === 1 ? "" : "s"}`}.` : ""}</p>
    ${R.length ? `<div style="margin-top:8px">${R.map(tap).join("")}</div>` : ""}</div>`;
}
/* v1.3.8 (Renzio: "how do I check the income my lands bring in?"): every coin in and out, per season */
function treasurySheet(s) {
  const I = s.title >= 4 && BL.realmIncome ? BL.realmIncome(s) : null, HN = id => C.HOLDINGS[id] ? C.HOLDINGS[id].name : id;
  const inc = [], out = [], row = (L, label, v, sub) => L.push({ label, v: Math.round(v), sub });
  let landRows = "";
  if (I) {
    const dir = BL.direct(s), sw = BL.sworn(s).filter(id => s.realm.hold[id].lord.op >= 25), swNo = BL.sworn(s).length - sw.length;
    landRows = dir.map(id => `<dt><a data-a="keep" data-id="${id}" role="button">${esc(HN(id))} ›</a></dt><dd>+${fmt(BL.holdingGold(s, id))} gold · +${fmt(BL.holdingFood(s, id))} food${BL.prosOf ? ` <span class="tiny dim">${esc(BL.prosTier(BL.prosOf(s, id)).toLowerCase())}</span>` : ""}</dd>`).join("")
      + sw.map(id => `<dt>${esc(HN(id))}</dt><dd>+${fmt(BL.duesOf(s, id))} gold <span class="tiny dim">tribute from ${esc(s.realm.hold[id].lord.name)}</span></dd>`).join("")
      + (swNo ? `<dt>Unhappy lords</dt><dd class="tiny dim">${swNo} sworn lord${swNo === 1 ? " pays" : "s pay"} nothing until they like you more</dd>` : "");
    row(inc, "Your lands", I.gold);
    // v7.8.0: how it's made up is under Each holding, not in the total
    landRows += (t => t ? `</dl><p class="small muted" style="margin:6px 0 0">${esc(t)}</p><dl class="kv">` : "")(`${dir.length} held${sw.length ? `, ${sw.length} paying tribute` : ""}${s.title >= 6 && BL.crownOrder && s.crown && s.crown.house === "you" ? (() => { const o = BL.crownOrder(s); return `. How well the realm is run: ${Math.round(o.score * 100)}% (prosperity ${o.pros}, content lords ${o.content}, the people ${o.fav}), so Kingsreach pays x${BL.crownMult(s).toFixed(2)} (x0.5 in disorder, x1.25 run well).`; })() : "."}`);   // v2.8.28
    if (I.wages) row(out, "Garrisons", I.wages);
    if (BL.upkeep(s)) row(out, "Buildings", BL.upkeep(s));   // v5.2.0: it was taken but never listed
    for (const f of BL.forecastExtras) for (const [k, n] of f(s)) row(n < 0 ? out : inc, k, Math.abs(n));
  }
  const R = s.dep && s.dep.routes ? Object.keys(s.dep.routes) : []; if (R.length && BL.routeIncome) row(inc, "Trade routes", R.reduce((a, h) => a + BL.routeIncome(s, h), 0), R.map(h => BL.routeName ? BL.routeName(s, h) : "House " + (C.HOUSES[h] ? C.HOUSES[h].name : h)).join(", "));
  const army = s.companies.filter(c => c.men > 0);
  // v3.2.0: household men at home cost 60%; the line says what a fighting season costs
  const hw = c => BL.homeWage ? BL.homeWage(s, c) : 1, full = BL.wagesFull ? BL.wagesFull(s) : BL.wages(s), atHome = BL.wages(s);
  if (army.length) row(out, "Army wages", atHome, (army.length < 3 ? army.filter(c => !c.band).map(c => `${coLabel(s, c)} ${fmt(Math.round(c.men * (C.UNITS[c.type] ? C.UNITS[c.type].wage + C.GEAR[c.gear].wage : 0) * (c.house ? 0.8 : 1) * hw(c)))}`).slice(0, 6).join(" · ") : "") + (full - atHome > 1 ? `${army.length < 3 ? " · " : ""}household at home; ${fmt(Math.round(full))} in a season they fight` : ""));
  if (BL.councilWages && BL.councilWages(s)) row(out, "Council", BL.councilWages(s));
  if (BL.watchWages && BL.watchWages(s)) row(out, "The Lantern Watch", BL.watchWages(s));
  const need = BL.foodNeed(s), grow = I ? I.food : 0, buy = (BL.coinForecast(s).out.find(x => x[0] === "Food bought") || [0, 0])[1];
  if (buy) row(out, "Food to buy", buy, `you eat ${fmt(need)} a season${grow ? `, your lands grow ${fmt(grow)}` : ""}`);
  const tin = inc.reduce((a, r) => a + r.v, 0), tout = out.reduce((a, r) => a + r.v, 0), net = tin - tout;
  const L = r => `<dt>${esc(r.label)}</dt><dd>${fmt(r.v)}${r.sub ? `<br><span class="tiny dim">${esc(r.sub)}</span>` : ""}</dd>`;
  // v2.8.4 (Renzio: "how is it that im supposed to gain money if wages is higher than income?"): lands pay for part of an army; the rest is earned
  let gap = "";
  if (net < 0 && army.length) {
    const wOf = c => c.men * (C.UNITS[c.type] && C.UNITS[c.type].wage ? C.UNITS[c.type].wage + C.GEAR[c.gear].wage : 0) * (c.house ? 0.8 : 1);
    const paid = army.filter(c => wOf(c) > 0), menP = paid.reduce((a, c) => a + c.men, 0), aw = paid.reduce((a, c) => a + wOf(c), 0);
    const per = menP ? aw / menP : 1, spare = Math.max(0, tin - (tout - aw)), cover = Math.min(menP, Math.floor(spare / per));
    const cav = paid.filter(c => c.type === "cavalry"), cavMen = cav.reduce((a, c) => a + c.men, 0), cavW = cav.reduce((a, c) => a + wOf(c), 0);
    const gearW = paid.reduce((a, c) => a + c.men * C.GEAR[c.gear].wage * (c.house ? 0.8 : 1), 0);
    const sell = paid.filter(c => !c.house), sellMen = sell.reduce((a, c) => a + c.men, 0);
    const tips = [
      `Your steady income pays for about <b>${fmt(cover)}</b> of your ${fmt(menP)} paid men. The rest are paid by what they earn: contracts, loot, wars and bounties. `,
      cavMen ? `Cavalry cost 3 gold a man, three times a spearman. Your ${fmt(cavMen)} riders cost ${fmt(Math.round(cavW))} a season.` : "",
      gearW >= 20 ? `Mail and plate add ${fmt(Math.round(gearW))} a season to wages.` : "",
      sellMen && s.title >= 1 ? `${fmt(sellMen)} of your men are sellswords. Your own household men cost a fifth less.` : "",
      I && BL.sworn(s).some(id => s.realm.hold[id].lord.op < 25) ? "Some sworn lords pay you nothing until they like you more." : "",
      s.title >= 4 && !R.length ? "Trade routes (Realm, then Trade) bring steady gold." : "",
      I ? "More holdings, and more prosperous ones, raise your rents." : ""
    ].filter(Boolean);
    const [t0, ...rest] = tips;
    gap = fold("tr-gap", "<b>Why your wages are high</b>", [t0, ...rest].map(x => `<p class="small" style="margin:0 0 6px">${x}</p>`).join(""), "row-fold");
  }
  return `<div class="hrow"><h2 class="grow">Treasury</h2>${lastLink(s, 1)}</div>${(t => t ? `<p class="small muted" style="margin:0 0 6px">${esc(t)}</p>` : "")(BL.goldLine(s))}${coinCard(s)}
    <div class="card"><h2>Coming in <span class="pill good">+${fmt(tin)}</span></h2>${inc.length ? `<dl class="kv">${inc.map(L).join("")}</dl>` : '<p class="small muted" style="margin:0">Nothing steady yet. Lands come with a lordship; trade routes later.</p>'}
    ${landRows ? fold("tr-lands", "<b>Each holding</b>", `<dl class="kv">${landRows}</dl>`) : ""}</div>
    <div class="card"><h2>Going out <span class="pill bad">−${fmt(tout)}</span></h2>${out.length ? `<dl class="kv">${out.map(L).join("")}</dl>${army.length > 2 ? fold("tr-army", "<b>Each company</b>", `<p class="small muted" style="margin:0">${army.filter(c => !c.band).map(c => `${esc(coLabel(s, c))} ${fmt(Math.round(c.men * (C.UNITS[c.type] ? C.UNITS[c.type].wage + C.GEAR[c.gear].wage : 0) * (c.house ? 0.8 : 1) * hw(c)))}`).join(" · ")}</p>`) : ""}` : '<p class="small muted" style="margin:0">Nothing.</p>'}</div>
    ${gap}`;
}
function recruitPreview(s, t, n) {
  const K0 = BL.upkeepAfter(s, t, 0), K = BL.upkeepAfter(s, t, n), max = BL.recruitMax(s, t);
  const I = s.title >= 4 && BL.realmIncome ? BL.realmIncome(s) : null, net = I ? Math.max(0, I.gold - I.wages) : 0;
  const cost = Math.ceil(n * C.UNITS[t].hire * BL.hireMult(s, t));
  const bad = n > max, tight = !bad && n && K.seasons < 3, col = bad ? "var(--bad,#e05a5a)" : tight ? "var(--warn,#e0a050)" : "var(--ink)";
  const up0 = Math.round(K0.wage + K0.foodGold), up1 = Math.round(K.wage + K.foodGold);
  // v1.3.3 (Renzio): say the numbers; past the safe limit Hire still works, after a warning
  const inc2 = Math.max(0, K.have - (s.gold - cost)), short = `Need ${fmt(K.due)} to pay everyone this season and next. You have ${fmt(Math.max(0, K.have))}${inc2 ? ` (with ${fmt(inc2)} from your lands)` : ""}.`;
  const note = bad ? `${short} ${max ? `Safe up to ${fmt(max)}.` : "You're already short without hiring."}` : !max && (s.pool[t] || 0) > 0 ? `${short.replace(/^Need/, "You need")}` : tight ? "Tight: you'll need work or income soon." : "";
  // v1.3.5 (Renzio): how many you have, and where the new men go
  const cos = s.companies.filter(c => c.type === t && (s.title < 4 || (!c.house && !c.band && !c.levy))), into = V["into_" + t] || (cos[0] ? String(cos[0].id) : "new"), co = cos.find(c => String(c.id) === into);
  const tot = cos.reduce((a, c) => a + c.men, 0), add = Math.min(n, s.pool[t] || 0), pl = C.UNITS[t].plural.toLowerCase();
  const menRow = `<dt>Men</dt><dd>${co ? `${esc(coLabel(s, co))} ${fmt(co.men)} → <b>${fmt(co.men + add)}</b>` : oneCo(s) ? `${esc(C.UNITS[t].name)} 0 → <b>${fmt(add)}</b>` : `A new company of <b>${fmt(add)}</b>`}${cos.length > 1 && co ? `<br><span class="tiny dim">all ${esc(pl)} ${fmt(tot)} → ${fmt(tot + add)}</span>` : ""}</dd>`;
  return `<dl class="kv" style="margin:8px 0 0">${menRow}<dt>Gold</dt><dd>${fmt(s.gold)} → <b style="color:${col}">${fmt(s.gold - cost)}</b></dd>
    <dt>Upkeep</dt><dd>${fmt(up0)} → <b style="color:${col}">${fmt(up1)}</b> a season</dd>
    ${I ? `<dt>Income</dt><dd>+${fmt(net)}</dd>` : ""}
    <dt>Lasts</dt><dd><b style="color:${col}">${K.seasons >= 99 ? "paid for by your lands" : `~${K.seasons} season${K.seasons === 1 ? "" : "s"}`}</b></dd></dl>
    ${note ? `<p class="tiny" style="margin:4px 0 0;color:${bad || !max ? "var(--bad,#e05a5a)" : "var(--warn,#e0a050)"}">${note}</p>` : ""}`;
}
function nightRow(s, sel, id) {
  const r = s.realm.hold[id], h = r.liege, H = h && h !== "you" ? s.realm.houses[h] : null, D = C.NIGHT_DEEDS[sel], N = s.night || {};
  const loc = s.siege ? C.HOLDINGS[s.siege.target].prov : BL.start(s).prov, near = C.HOLDINGS[id].prov === loc ? 1.3 : 1;
  const tr = Math.round(D.trail * near * (N.last === sel ? 1.4 : 1) * (1 - s.hero.stats.cunning / 60) * ((N.legend || 0) > 60 ? 1.2 : 1));
  const cruel = r.lord && r.lord.traits.some(t => t === "cruel" || t === "greedy");
  const tags = [];
  if (H && H.war) tags.push(["at war with you", "bad"]);
  if (h && BL.spouseHouse && BL.spouseHouse(s) === h) tags.push(["your spouse's kin", "bad"]);
  else if (h && BL.isAlly && BL.isAlly(s, h)) tags.push(["your ally", "bad"]);
  if (s.dyn && (s.dyn.wards || []).some(w => w.from === id)) tags.push(["you hold their child", "bad"]);
  if (cruel) tags.push(["squeezes his people", "good"]);
  if (r.fled) tags.push(["lord fled", ""]);
  const effect = sel === "wagon" ? `+~${fmt(Math.min(300, 40 + Math.round(C.HOLDINGS[id].levy * 0.012)))} gold` : sel === "haunt" ? `They lose ~${fmt(Math.round(r.levy * 0.05))} men${r.haunt ? `; haunted ${r.haunt} of 3` : ""}` : sel === "terror" ? `They lose ~${fmt(Math.round(C.HOLDINGS[id].levy * 0.08))} men and rents` : "";
  return `<button class="btn hollow" data-a="nightset" data-d="${sel}" data-t="${id}"><b>${esc(HNm(id))}</b>
    <span>${esc(BL.lordName(s, id))}. ${H ? `House ${esc(C.HOUSES[h].name)}, ${bwd(s, "h:" + h)}. ` : ""}~${fmt(Math.round(r.levy))} men. ${effect ? `${esc(effect)}. ` : ""}Trail about +${tr}.</span>
    ${tags.length ? `<span style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${tags.map(([t, c]) => `<span class="pill ${c}">${esc(t)}</span>`).join("")}</span>` : ""}</button>`;
}
function leadNote(s) {
  if (BL.comeWays && !BL.minor(s) && noMen(s)) return comeCard(s);   // v9.1.0
  const k = selCos(s).filter(c => c.captain).sort((a, b) => (b.captain.skill || 1) - (a.captain.skill || 1))[0], left = BL.slotsLeft(s);
  return `${coPicker(s)}<p class="tiny dim" style="margin:0 0 8px">${BL.ledThisSeason(s) ? "You've already led a job this season, so a captain must lead." : !left ? "You've used your season, so a captain must lead." : "Lead it yourself (a short job takes one action, a long one both: full renown, generalship, and you can use the dead), or send a captain (your actions stay free: half the renown, no generalship, nobody raised)."}${k ? ` Your best captain: ${esc(k.captain.name)}, command ${k.captain.skill || 1}.` : ""}</p>`;
}
// v6.0: everybody or nobody in one tap, so that calling one lord is two taps and not thirty-two
const canFirst = (L, ok) => L.filter(m => ok.includes(m.answer)).concat(L.filter(m => !ok.includes(m.answer)));   // the ones you can choose, before the ones you can't
const allNone = (k, L, SK, more) => { const g = L.length > 2 ? `<div class="seg grow" style="margin:0"><button data-a="banall" data-k="${k}" data-v="1" class="${L.some(m => SK.includes(m.from)) ? "" : "on"}">${more ? "All" : "Everybody"}</button><button data-a="banall" data-k="${k}" data-v="0" class="${L.every(m => SK.includes(m.from)) ? "on" : ""}">${more ? "None" : "Nobody"}</button></div>` : ""; return g || more ? `<div class="hrow" style="margin-top:8px;gap:8px;align-items:stretch">${g}${more || ""}</div>` : ""; };
function leadButtons(s, id, o) {
  // v1.3.9 (Renzio): choose which captain leads (household or sellsword); the best one is picked until you choose
  const caps = selCos(s).filter(c => c.captain).sort(BL.capCmp), k = caps.find(c => c.id === V.leadCap) || caps[0];
  const n = BL.leadSlots(s, id, { id: o }), lone = id === "trouble" && BL.comeWays && !BL.minor(s) ? `<button class="btn center" data-a="go" data-id="trouble" data-o="${esc(o)}" data-al="1"><b>Go alone</b>${noMen(s) ? "" : `<span>${esc(BL.comeText(s))}</span>`}</button>` : ""; if (lone && noMen(s)) return lone;
  const pick = caps.length > 1 ? `<label class="lab" style="margin-top:6px">Who leads if you don't</label><div class="row" style="flex-wrap:wrap">${caps.slice(0, 8).map(c => `<button class="chip${c === k ? " on" : ""}" data-a="leadpick" data-id="${c.id}">${esc(BL.given(c.captain.name))} · ${c.captain.skill || 1}${c.house ? " · household" : ""}</button>`).join("")}</div>` : "";
  return `${pick}<div class="row">${BL.canLead(s, id, { id: o }) ? "" : `<button class="btn center" data-a="go" data-id="${id}" data-o="${esc(o)}"><b>Lead it</b><span>${n > 1 ? "Two actions" : "One action"}</span></button>`}${k ? `<button class="btn center" data-a="go" data-id="${id}" data-o="${esc(o)}" data-cap="${k.id}"><b>Send ${esc(BL.given(k.captain.name))}</b><span>Command ${k.captain.skill || 1}</span></button>` : ""}</div>${["contracts", "gloam"].includes(id) && (k || selCos(s)[0]) ? seatLeadButtons(s, id, o, k || selCos(s)[0]) : ""}${lone}`;   // v1.8.18: a Pillar or the Marshal can lead a company with no captain
}
// v1.3.1: send your Marshal or your First Pillar in the captain's place (once a season each)
function seatLeadButtons(s, id, o, k) {
  const P = BL.seatLeaders ? BL.seatLeaders(s) : []; if (!P.length) return "";
  const lab = by => by === "keeper" ? "First Pillar" : String(by).startsWith("pillar:") ? "Pillar" : BL.seatName(s, "marshal");
  return `<div class="row">${P.map(p => `<button class="btn center" data-a="go" data-id="${id}" data-o="${esc(o)}" data-cap="${k.id}" data-by="${p.by}"><b>Send your ${esc(lab(p.by))}</b><span>${esc(BL.given(p.name))} · command ${p.skill}</span></button>`).join("")}</div>`;
}   // v1.7.8: knights keep their Ser
function boardSend(s) { const out = {}; for (const c of freeC(s)) { const v = V.send && V.send[c.id]; out[c.id] = v == null ? c.men : Math.max(0, Math.min(c.men, Math.round(v))); } return out; }
// v1.8.38 (Renzio: "lands that prosper and pay more if I do well"): prosperity on a keep's page, and where it's heading
function prosRow(s, id, mine) {
  const p = BL.prosOf(s, id), T = BL.prosTarget(s, id), W = BL.prosWhy(s, id).slice(1), dir = T > p + 2 ? "rising" : T < p - 2 ? "falling" : "steady";
  const why = W.length ? W.map(([n, v]) => `${n} ${v > 0 ? "+" : ""}${v}`).join(", ") : "nothing helping or hurting";
  return `<dt>Prosperity</dt><dd data-pros="${Math.round(p)}">${Math.round(p)} · ${esc(BL.prosTier(p))} <span class="dim">(rents ×${BL.prosMult(s, id).toFixed(2)})</span>${mine ? `<div class="small muted">${dir === "steady" ? "Steady" : `${cap1(dir)} toward ${Math.round(T)}`}: ${esc(why)}.</div>` : dir !== "steady" ? ` <span class="dim">${dir}</span>` : ""}</dd>`;
}
function boardLeaders(s) {
  const L = [{ k: "you", full: "you", name: BL.minor(s)?"Regency":"You", sub: s.dyn?.regent?.who||s.hero.name }]; if (!BL.minor(s) && BL.comeWays && !noMen(s)) L.push({ k: "alone", full: "you", name: "You, alone", sub: "" });   // v9.1.0
  // v1.8.5 (Renzio): one style for every leader chip: the name first, then their post
  for (const p of (BL.seatLeaders ? BL.seatLeaders(s) : [])) { const post = lab2(p.by); L.push({ k: "by:" + p.by, full: p.name, name: short(p.name), sub: /Pillar/.test(post) ? post : post.charAt(0).toLowerCase() + post.slice(1), skill: p.skill, sword: p.sword, traits: [], build: BL.buildOf(p), who: p }); }
  for (const c of freeC(s).filter(c => c.captain && !BL.hurt(s, c.captain)).sort(BL.capCmp))
    L.push({ k: "co:" + c.id, full: c.captain.name, name: shortK(c.captain.name), sub: (c.captain.acting ? "lieutenant · " : "captain · ") + (s.title >= 4 ? (c.band ? grpName(s, c.band).replace(/^the /, "") : c.house ? "household" : "sellsword") : kindName(c).toLowerCase()), skill: BL.cmdOf(c.captain), sword: c.captain.sword, traits: c.captain.known || [], build: BL.buildOf(c.captain), co: c });
  return L;
}
// v1.7.8 (Renzio): lieutenants can ride as co-commanders (behind "+ lieutenants"); they lead only the men at home while their captain is out
function boardLts(s) { const L = []; for (const c of freeC(s)) (c.lts || []).forEach((l, i) => { if (!BL.hurt(s, l)) L.push({ k: `lt:${c.id}:${i}`, full: l.name, name: shortK(l.name), sub: "lieutenant · " + kindName(c).toLowerCase(), skill: l.skill || 1, sword: l.sword, traits: l.known || [], build: BL.buildOf(l), lt: 1 }); }); return L; }
function boardLead(s) {
  const L = boardLeaders(s), cur = L.find(x => x.k === V.lead); if (cur) return cur;
  const first = s.contracts[0], youOk = first && !BL.canLead(s, "contracts", { id: first.id });
  return youOk ? L[0] : L.find(x => x.co) || L.find(x => x.k.startsWith("by:")) || L[0];
}
function boardArmy(s) {
  const lead = boardLead(s), actLt = lead.co && lead.co.captain && lead.co.captain.acting;
  // a lieutenant standing in leads only when no captain rides: any captain or seat holder outranks them
  const all = boardLeaders(s).filter(x => x.k !== "you" && x.k !== "alone" && x.k !== lead.k && (!actLt || (x.co && x.co.captain.acting))).concat(boardLts(s)), co2 = all.filter(x => (V.co2 || []).includes(x.k));
  const W = {}; const add = (traits, w) => { for (const t of traits || []) W[t] = Math.min(1.5, (W[t] || 0) + w); };
  if (lead.k !== "you") add(lead.traits, 1); for (const x of co2) add(x.traits, 0.5);
  const champs = (lead.k !== "you" ? BL.champWorth(lead) : 0) + co2.reduce((a, x) => a + BL.champWorth(x), 0);
  return { lead, cands: all, lt2: co2.filter(x => x.lt).map(x => x.k.slice(3)), co2: co2.filter(x => x.co).map(x => x.co.id), seat2: co2.filter(x => x.who).map(x => x.k.slice(3)), on: co2.map(x => x.k), perks: W, champs, send: boardSend(s) };
}
// v1.8.2 (Renzio): which formations the men you're sending allow; gold = ready, dim = tap to see what's missing
function fchips(s, send) {
  const sh = { inf: 0, cav: 0, arch: 0 }; let tot = 0;
  for (const id in send) { const c = s.companies.find(x => x.id === +id), n = send[id]; if (!c || !(n > 0)) continue; sh[C.UNITS[c.type].cls] += n; tot += n; }
  if (!tot) return "";
  const p = k => sh[k] / tot, NM = { inf: "spearmen", cav: "cavalry", arch: "archers" }, dr = (t, cls) => s.companies.some(c => c.men > 0 && C.UNITS[c.type].cls === cls && c.drills[t]);
  const NEED = { shieldwall: [["inf", 0.5]], hammer: [["cav", 0.1]], feigned: [["cav", 0.15]], pass: [], envelop: [["cav", 0.1]], rotation: [["inf", 0.6]], longbow: [["arch", 0.25]] };
  const DRILL = { hammer: ["inf", "cav"], feigned: ["cav"], pass: ["inf"], envelop: ["inf", "cav"], rotation: ["inf"], longbow: ["arch"] };
  const WHERE = { hammer: "Not in forest, marsh or a pass.", feigned: "Not in a marsh.", pass: "Only when defending a pass or ford.", envelop: "Needs open ground.", longbow: "Only when you're defending." };
  const chips = Object.keys(NEED).filter(t => s.tactics[t]).map(t => { const miss = NEED[t].filter(([k, f]) => p(k) < f).map(([k, f]) => `needs ${Math.round(f * 100)}% ${NM[k]}, you have ${Math.round(p(k) * 100)}%`).concat((DRILL[t] || []).filter(cls => !dr(t, cls)).map(cls => `drill your ${NM[cls]} in it first`));
    const why = `${C.TACTICS[t].name}: ${miss.length ? cap1(miss.join("; ")) + "." : "ready."}${WHERE[t] ? " " + WHERE[t] : ""}`;
    return `<button class="chip${miss.length ? " no" : " on"}" data-a="fwhy" data-w="${esc(why)}">${esc(C.TACTICS[t].name)}</button>`; });
  return chips.length ? `<label class="lab" style="margin-top:6px">Formations</label><div class="row" style="flex-wrap:wrap;gap:6px">${chips.join("")}</div>` : "";
}
function boardLive(s) {
  const A = boardArmy(s), men = Object.values(A.send).reduce((a, n) => a + n, 0), l = $("#sndtot"); if (l) l.textContent = `${fmt(men)} men`;
  const fc = $("#fchips"); if (fc) fc.innerHTML = fchips(s, A.send);
  for (const c of s.contracts) { const el = document.querySelector(`[data-codds="${CSS.escape(c.id)}"]`); if (el) el.outerHTML = boardOdds(s, c, A); const f = document.querySelector(`[data-jobf="${CSS.escape(c.id)}"]`); if (f) f.innerHTML = jobForecast(s, c, A); }
}
// v1.7.2 (Renzio's pick): who stays home guards it; tired men fight worse
// v5.3.0: what the job really comes to, once the dead are replaced
// v5.7.0: nothing left for you or your companies to do, and nothing waiting
const spent = s => !!(V.cres && V.cres.again) && !s.pending && !s.dead && !s.queue.length && BL.slotsLeft(s) === 0 && !BL.freeCos(s).length;
function jobForecast(s, c, A) {
  const F = BL.jobForecast && BL.jobForecast(s, c, A); if (!F) return "";
  if (!F.men) return "";
  const O = c.kind === "escort" ? BL.sendOdds(s, c, A.send, A.lead.k === "you", A.champs) : null, W = O && BL.oddsLabel(O.fight);   // v5.7.0: an escort's word counts the roads where nobody comes
  return `${W && W !== O.diff ? `<b>${W}</b>${pn(O.fight)} if they're attacked (6 in 10) · ` : ""}${W && W !== O.diff ? "likely" : "Likely"} ${F.lo === F.hi ? fmt(F.hi) : `${fmt(F.lo)} to ${fmt(F.hi)}`} dead · ${F.net >= 0 ? `clears about <b style="color:var(--gold)">${fmt(F.net)}</b>` : `<b style="color:var(--bad)">costs about ${fmt(-F.net)}</b>`}${F.who ? ` · ${esc(F.who)} might not come back: ${F.risk}` : ""}`;
}
// v5.3.1: orders of march by name. Whoever can't go is named, with the reason, and nobody takes their place.
function rosterRow(s) {
  const L = BL.rosters(s), on = V.rost && L.find(r => r.n === V.rost.n);
  // v7.8.0 (Renzio): "Saved armies", and only once there's something to choose between
  if (!L.length && new Set(freeC(s).filter(c => c.men > 0).map(c => grpOf(s, c))).size < 2) return "";
  return `<label class="lab" style="margin-top:12px">Saved armies</label><div class="row" style="flex-wrap:wrap;gap:6px">${L.map(r => `<button class="chip${on === r ? " on" : ""}" data-a="reuseMen" data-n="${r.n}">${esc(r.name)}</button>`).join("")}${L.length < 3 && !V.rostNew ? `<button class="chip" data-a="rostnew">Save this one</button>` : ""}</div>
    ${V.rostNew ? `<div class="row keepname"><input ${NAMEBOX} id="rostName" maxlength="24" placeholder="The wall party" aria-label="Call it"><button class="btn center" data-a="rememberMen"><b>Keep</b></button></div>` : ""}
    ${on ? `<div class="note" style="margin-top:6px">${V.rost.miss.length ? `<p class="small" style="margin:0 0 4px"><b>Not as you left it</b></p>${V.rost.miss.map(m => `<p class="small" style="margin:2px 0">${esc(cap1(m))}.</p>`).join("")}<p class="tiny dim" style="margin:4px 0 0">Nobody has been put in their place.</p>` : `<p class="small" style="margin:0">Everyone is here.</p>`}<div class="row" style="gap:6px;margin-top:6px"><button class="chip" data-a="rememberMen" data-n="${on.n}">Change it to what's set now</button><button class="chip" data-a="rostdrop" data-n="${on.n}">Forget it</button></div></div>` : ""}`;
}
function contractBoard(s) {
  const A = boardArmy(s), F = freeC(s), lead = A.lead, men = Object.values(A.send).reduce((a, n) => a + n, 0);
  // v1.6.9 (Renzio: "why do the captains have archers, cavalry?"): the word is the company they captain, the number their command skill
  const chip = (x, on, act) => `<button class="chip${on ? " on" : ""}" data-a="${act}" data-v="${x.k}">${esc(x.name)}${x.k !== "you" && x.sub && x.sub !== x.name ? ` <span class="dim">${esc(x.sub)}</span>` : ""}${x.skill ? ` <span class="dim">· cmd ${x.skill}</span>` : ""}</button>`;
  const all = boardLeaders(s), wide = !!V.boardAll, cut = L => wide ? L : L.filter(x => !x.co || x === lead).slice(0, 4).concat(L.filter(x => x.co && x !== lead).slice(0, 5));
  const leaders = cut(all), moreChip = all.length > leaders.length || wide ? `<button class="chip" data-a="ball">${wide ? "Fewer" : `+${all.length - leaders.length} more`}</button>` : "";
  let h = `<h2>${s.title >= 4 ? `Deeds ${ibtn("deedhelp")}` : "The contract board"}</h2>${s.title >= 4 ? itxt("deedhelp", "A lord doesn't hire out for pay. These are your duties: outlaws and reavers in your lands, the pass, your liege's summons. They pay in renown, your people's love, your liege's favour and what you take from the beaten; outlaws and reavers carry the crown's bounty, and clearing them makes your lands richer. Your rents pay your army. What a job clears is what's left once the likely dead are replaced. Only the men you send can fall; the rest can take other work this season.") : ""}
    `;
  // v2.8.2 (Renzio: cleaner before the playtest): who leads and who goes fold away under one line each; the jobs come first
  let lh = `<label class="lab">Who leads <span class="dim">(their men · cmd = command skill)</span></label><div class="row" style="flex-wrap:wrap">${leaders.map(x => chip(x, x.k === lead.k, "blead")).join("")}${moreChip}</div>
    <p class="tiny dim" style="margin:2px 0 6px">${lead.k === "you" ? "You lead: full renown and generalship, and you can use the dead. A short job takes one action, a long one both." : `${esc(lead.name)} leads: your actions stay free, half the renown, nobody raised. Their traits work for the whole army.`}</p>`;
  if (A.cands.length) lh += `<label class="lab">Co-commanders <span class="dim">(their traits at half strength; each fights as a champion)</span></label><div class="row" style="flex-wrap:wrap">${(more ? A.cands.filter(x => !x.lt) : A.cands.filter(x => !x.lt).filter((x, i) => i < 6 || A.on.includes(x.k))).map(x => chip(x, A.on.includes(x.k), "bco2")).join("")}${A.cands.some(x => x.lt) ? (V.boardLts ? A.cands.filter(x => x.lt).map(x => chip(x, A.on.includes(x.k), "bco2")).join("") + `<button class="chip" data-a="blts">Hide lieutenants</button>` : `<button class="chip" data-a="blts">+ lieutenants${A.cands.filter(x => x.lt && A.on.includes(x.k)).length ? ` (${A.cands.filter(x => x.lt && A.on.includes(x.k)).length})` : ""}</button>`) : ""}</div>`;
  const P = Object.keys(A.perks);
  if (P.length || A.champs) lh += `<div class="tiny dim" style="margin:4px 0 6px">${P.map(t => `<b>${esc(C.CAPTAIN_TRAITS[t].name)}${A.perks[t] !== 1 ? ` ×${A.perks[t]}` : ""}</b>: ${esc(C.COMMAND_PERKS[t] || "")}`).join("<br>")}${A.champs ? `${P.length ? "<br>" : ""}Commanders as champions: +${A.champs} strength` : ""}</div>`;
  // the men: one block per household, free company and the rest, a slider per kind
  // v1.7.7 (Renzio): only the men still free are listed; who is out on a job shows on the Army tab
  const G = [], BU = BL.used(s), AWAY = BL.awayCompanies ? BL.awayCompanies(s) : [];
  for (const c of F.slice().sort((a, b) => kindRank(a) - kindRank(b))) { if (!(c.men > 0)) continue; const fr = true; const g = grpOf(s, c); let e = G.find(x => x.g === g); if (!e) G.push(e = { g, cos: [], busy: [] }); (fr ? e.cos : e.busy).push(c); }
  const busyLine = c => `${fmt(c.men)} ${esc(kindName(c).toLowerCase())}${c.captain ? ` with ${esc(BL.given(c.captain.name))}` : ""}${AWAY.includes(c.id) ? " (away with a lord)" : BU.cos[c.id] ? "" : " (busy)"}`;
  let mh = G.map(e => { const B = BL.bands(s)[e.g];
    return `<div class="co"><div class="top"><b>${esc(cap1(grpName(s, e.g)))} <span class="small muted" style="font-weight:400">· ${fmt(e.cos.reduce((a, c) => a + c.men, 0))} free</span></b>${B ? `<span class="pill">${BL.bandLeft(s, e.g) > 0 ? `${BL.bandLeft(s, e.g)} season${BL.bandLeft(s, e.g) === 1 ? "" : "s"} left` : "last season"}</span>` : ""}</div>${(() => { const K = []; for (const c of e.cos) { let k = K.find(x => x.type === c.type); if (!k) K.push(k = { type: c.type, cos: [] }); k.cos.push(c); } return K; })().map(k => { const tot = k.cos.reduce((a, c) => a + c.men, 0), v = k.cos.reduce((a, c) => a + A.send[c.id], 0), st = Math.max(1, Math.round(tot / 40)), ids = k.cos.map(c => c.id).join(",");
      // v1.6.5 (Renzio): one slider per kind under each heading, not "Spearmen 1, 2, 3"; the men are shared out across that kind's companies
      return `<div class="hrow small" style="margin-top:4px"><span class="grow">${esc(kindName(k.cos[0]))}${k.cos.some(c => drilledFree(s, c)) ? ` <span class="dim">· drilled: short jobs only, -10%</span>` : ""}</span><b id="snd_${ids.replace(/,/g, "_")}">${fmt(v)} of ${fmt(tot)}</b></div><input type="range" data-send="${ids}" min="0" max="${tot}" step="${st}" value="${v}" style="width:100%" aria-label="${esc(kindName(k.cos[0]))} sent">`; }).join("")}</div>`; }).join("");
  mh += rosterRow(s);
  mh += `<div id="fchips">${fchips(s, A.send)}</div>`;
  const nCo = A.on.length;
  const solo = BL.comeWays && !BL.minor(s) && (lead.k === "alone" || lead.k === "you" && noMen(s));   // v9.1.0: nobody but you
  if (solo) h += (noMen(s) ? "" : `<div class="row" style="flex-wrap:wrap">${leaders.map(x => chip(x, x.k === lead.k, "blead")).join("")}${moreChip}</div>`) + comeCard(s); else h += fold("bd-lead", `<span>Led by <b>${esc(lead.name)}</b>${nCo ? ` <span class="dim">+ ${nCo} beside</span>` : ""}</span>`, lh, "bdfold");
  if (!solo) h += fold("bd-men", `<span>Who goes: <b id="sndtot">${fmt(men)} men</b></span>`, mh, "bdfold");
  const sent = Object.keys(A.send).filter(k => A.send[k] > 0).map(Number), dSent = sent.filter(id => drilledFree(s, { id }));
  const jobs = s.contracts.map(c => { const long = !BL.shortJob(s, "contracts", { id: c.id }), rest = long ? sent.filter(id => !dSent.includes(id)) : sent, seatCo = rest[0] || ((long ? F.filter(x => !drilledFree(s, x)) : F)[0] || {}).id;
    const attr = lead.co ? `data-cap="${lead.co.id}"` : lead.who ? `data-cap="${seatCo}" data-by="${lead.k.slice(3)}"` : "";
    // v1.8.37: a long job can't take drilled men; they stay home
    const dr = long && dSent.length ? (lead.co && drilledFree(s, lead.co) ? `${lead.name}'s men drilled this season: short jobs only.` : !rest.length || seatCo == null ? "Drilled men can only take a short job this season." : "") : "";
    const why = dr || (lead.k === "you" ? BL.canLead(s, "contracts", { id: c.id }) : ""), n = BL.leadSlots(s, "contracts", { id: c.id });
    const stay = long ? dSent.reduce((a, id) => a + (+A.send[id] || 0), 0) : 0;   // v2.6.2: say how many really go
    const note = long && stay && !dr ? `<br><b style="color:var(--warn)">Only ${fmt(men - stay)} of ${fmt(men)} go: your drilled men can't take a long job this season.</b>` : "";
    // v7.8.0: the job, how it looks, what it pays and what it's likely to cost. Where it is and why are under its name
    const lone = solo && aloneJob(s, c);
    return `<div class="co job">${fold("job-" + c.id, `<b>${esc(c.name)}</b>`, `<p class="small muted" style="margin:0 0 4px">${esc(c.desc)}${c.deed ? ` ${esc(BL.deedAlso(s, c))}` : ""}</p><p class="small muted" style="margin:0">${esc(C.PLACES[c.place].name.replace(/^the /, "The "))}, ${esc(C.TERRAIN[c.terrain].name.toLowerCase())}.${c.hirer ? ` ${esc(BL.hirerLine(s, c))}` : ""}</p>`, "row-fold")}${lone ? `<p class="small" style="margin:2px 0 8px">${lone.odds}</p>${lone.go}</div>` : `<p class="small" style="margin:2px 0 8px">${boardOdds(s, c, A)} <span class="muted">${fmt(c.est)} of them ·</span> <b style="color:var(--gold)">${c.deed ? (c.pay ? `${fmt(c.pay)} gold` : "loot only") : `${fmt(c.pay)} gold`}</b><br><span class="small" data-jobf="${esc(c.id)}">${jobForecast(s, c, A)}</span></p>${note ? `<p class="small" style="margin:0 0 6px">${note.slice(4)}</p>` : ""}
      <button class="btn center${why ? "" : " primary"}" data-a="go" data-id="contracts" data-o="${esc(c.id)}" ${attr} ${why || !men ? "disabled" : ""}><b>${lead.k === "you" ? "Lead it" : `Send ${esc(lead.name)}`}${why || lead.k !== "you" || n < 2 ? "" : ` <i style="font-style:normal;font-weight:500;opacity:.8">· ${n} actions</i>`}</b>${why ? `<span>${esc(why)}</span>` : ""}</button></div>`}`; });   // v2.8.23: one line unless there's a reason it can't go
  h += more("jobs", jobs, 4, 0);
  return h;
}
// Copperplate marks for the building ledger. Line drawings stay readable in large type.
function worksMark(k) {
  const marks={
    walls:"M3 25V6h5v5h5V6h6v5h5V6h5v19H3Zm10 0v-5a3 3 0 0 1 6 0v5",
    mill:"M10 27l2-13h8l2 13ZM16 14 8 3 4 6l12 8 11-8-3-3-8 11-9 7 3 3 6-10 9 8 2-4Z",
    market:"M4 15v12h24V15M3 13l5-9h16l5 9q-2 5-6 1-3 4-7 0-4 4-7 0-4 4-6-1ZM12 4l-3 10m7-10v10m4-10 3 10M5 22h22",
    granary:"M4 13L16 4l12 9M7 12v15h18V12M12 27V15h8v12l-8-12m8 0-8 12",
    barracks:"M8 4l16 21m-5 0 5-5M24 4 8 25m0-5 5 5M6 10l2-6 6 1m4 0 6-1 2 6",
    road:"M5 28q24-11 9-15Q2 9 16 4m0 0Q9 9 22 12q14 4-3 16M4 16h7m12-9h5",
    library:"M16 10Q9 5 3 7v18q6-2 13 3 7-5 13-3V7q-6-2-13 3v18M7 13l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1",
    crypt:"M4 27h24M7 27V14a9 9 0 0 1 18 0v13m-13 0V16a4 4 0 0 1 8 0v11"
  };
  return `<svg class="works-mark" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="${marks[k]||"M16 3 28 16 16 29 4 16ZM16 9l5 7-5 7-5-7Z"}"/></svg>`;
}
function worksLedger(s,id) {
  const opts=BL.buildOptions(s,id), signed=n=>(n>0?"+":"")+fmt(n);
  const yieldText=(k,remove=false)=>{
    const d=BL.worksYield(s,id,k), m=remove?-1:1;
    return [d.gold?`${signed(d.gold*m)} gold`:"",d.food?`${signed(d.food*m)} food`:""].filter(Boolean).join(" · ") || "No change to rents or food";
  };
  const clear=opts.filter(o=>o.built && o.id!=="walls");
  const repair=BL.repairOffers(s,id);
  const orders=repair.length?`<details class="fold"><summary>Rebuild · ${Math.round(s.realm.hold[id].scar*100)}% war damage</summary>
    <p class="small">Repairs finish in ${repair[0].wait} seasons if left alone. One order per season.</p>
    ${repair.map(o=>`<button class="btn" data-a="restore" data-k="${o.k}" ${o.ok?"":"disabled"}><b>${o.k==="masons"?"Hire masons":"Feed a work party"} · ${o.cost} ${o.resource}</b><span>${o.k==="masons"?"Repair all damage":"Halve damage"}${o.pros?` · +${o.pros<1?"less than 1":Math.floor(o.pros)} prosperity`:""} · ${o.gain?signed(o.gain)+" gold per season at current rents":"No change to current rents"}</span></button>`).join("")}</details>`:"";
  const demolish=clear.length?`<details class="fold"><summary>Clear a plot · 50 gold</summary><p class="small">Lose its effects immediately. No refund.</p>${clear.map(o=>`<button class="btn" data-a="estate" data-k="${o.id}" ${s.gold<50?"disabled":""}><b>Demolish ${esc(o.name)}</b><span>${yieldText(o.id,true)} per season</span></button>`).join("")}</details>`:"";
  const group=o=>o.built||s.realm.hold[id].build[o.id]?.left ? 0 : o.ok||o.why==="Not enough gold." ? 1 : 2;
  const rows=(list,i)=>list.map(o=>{
      const current=s.realm.hold[id].build[o.id], active=current?.left;
      const tag=o.built?"built":active?`${active} season${active===1?"":"s"} left`:`${fmt(o.cost)} gold`;
      const effect=o.built||active||o.ok||o.why==="Not enough gold.";
      return `<button class="btn works-row ${i===0?"standing":""} ${o.hidden?"hollow":""}" data-a="build" data-k="${o.id}" ${o.ok?"":"disabled"}>${worksMark(o.id)}<b>${esc(o.name)} · ${tag}${o.own?' <span class="pill gold">Its source</span>':""}</b>
        ${effect?`<span style="color:var(--gold)">${!active&&!o.built?o.seasons+" seasons · ":""}${yieldText(o.id)}</span>`:""}
        <span>${esc(o.built||active||o.ok?o.desc:o.why)}</span></button>`;
    }).join("");
  const built=opts.filter(o=>o.built), active=opts.filter(o=>group(o)===0&&!o.built);
  const plans=opts.filter(o=>group(o)===1), locked=rows(opts.filter(o=>group(o)===2),2);
  // The local resource is first in buildOptions. Keep work in progress in sight.
  const shown=Math.max(1,3-active.length);
  const standing=built.length?`<details class="fold"><summary>Completed · ${built.length}</summary>${rows(built,0)}${demolish}</details>`:"";
  const more=plans.slice(shown);
  const proposed=rows(plans.slice(0,shown),1)+(more.length?`<details class="fold"><summary>More projects · ${more.length} · from ${fmt(Math.min(...more.map(o=>o.cost)))} gold</summary>${rows(more,1)}</details>`:"");
  return orders+`<p class="small muted">Net per season after upkeep at today’s harvest. Works that raise rents are priced by the town: about six seasons of what they bring in.</p>`+
    rows(active,0)+proposed+standing+(locked?`<details class="fold"><summary>Unavailable here</summary>${locked}</details>`:"");
}
function sheetBuild(s) {
  const id = V.buildId, r = s.realm.hold[id], close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const close2 = V.buildBack ? `<button class="btn center" data-a="keep" data-id="${id}" style="margin-top:14px"><b>Back</b></button>` : close;
  return `<h2>Build at ${esc(HNm(id))}</h2><p class="muted small">${srcPill(id)} ${esc(BL.srcText ? BL.srcText(id) : C.RESOURCES[C.HOLDING_RES[id]].name)} ${esc(C.WALLS[BL.wallsOf(s, id)].name)}. ${BL.slotsUsed(s, id)} of ${BL.buildLimit(s,id)} building slots used. Gold: ${fmt(s.gold)}.</p>
  ${r.hall?`<p class="writ">Hall of ${esc(r.hall.name)} · ${esc(r.hall.date)} · one extra plot</p>`:BL.seatOf(s)===id?`<button class="btn" data-a="estate" data-k="hall" ${s.gold<800||BL.prosOf(s,id)<70?"disabled":""}>Raise the ancestral hall<span>800 gold · requires 70 prosperity (${Math.floor(BL.prosOf(s,id))} now) · permanent extra plot</span></button>`:""}
  ${greatDoor(s,id)}${worksLedger(s,id)}${close2}`;
}
/* v5.2.0: great works and the custom of the hall */
function greatDoor(s, id) {
  const r = s.realm.hold[id], c = r.hall && r.hall.custom, opts = BL.workOpts(s, id), can = opts.filter(o => !o.why), cs = r.hall && (!c || c.maker !== s.hero.name);
  const line = r.work ? BL.workText(s, id) : can.length ? `${can.length} could be started. ${fmt(can[0].part)} gold a season, six seasons.` : opts.some(o => /prosperity/.test(o.why)) ? "Needs 60 prosperity" : opts[0] ? opts[0].why : "";
  return (line ? `<button class="btn" data-a="greatopen" data-id="${id}"><b>${r.work && r.work.done ? "Your great work" : "Great works"}</b><span>${esc(line)}</span></button>` : "")
    + (r.hall ? `<button class="btn${cs ? " writ" : ""}" data-a="customopen" data-id="${id}"><b>The custom of the hall</b><span>${esc(c ? `${C.HALL_CUSTOMS[c.k].name}, since ${c.first}` : "Your hall has no custom yet. Choose one.")}</span></button>` : "");
}
function greatSheet(s) {
  const id = V.buildId, r = s.realm.hold[id], w = r && r.work, back = `<button class="btn center" data-a="buildopen" data-id="${id}" ${V.buildBack ? 'data-from="keep"' : ""} style="margin-top:12px"><b>Back</b></button>`;
  if (w) { const W = C.GREAT_WORKS[w.k];
    return `<h2>${esc(W.name)}</h2>${window.BLA ? BLA.strip(s, id, woodcut(s, id)) : woodcut(s, id)}<p class="ledger-note">${esc(BL.workText(s, id))}</p><p class="small">${esc(W.desc)}</p><p class="small muted">${esc(w.master.name)}, ${esc(w.master.quirk)}.${w.done ? w.signed ? " The name over the door is the builder's." : "" : ` About ${fmt(BL.workPart(s, id))} gold a season. If the chest runs low the work waits, for you or for your heir.`}</p>
      ${w.done ? "" : `<button class="btn" data-a="workpause" data-id="${id}"><b>${w.hold ? "Start work again" : "Stop work for now"}</b><span>${w.hold ? `${C.WORK_PARTS - w.paid} payment${C.WORK_PARTS - w.paid === 1 ? "" : "s"} to go.` : "Costs nothing. It'll stand as it is."}</span></button>`}${back}`; }
  const O = BL.workOpts(s, id);
  return `<h2>Great works at ${esc(HNm(id))}</h2><p class="small">One great work to a town. It earns nothing. It brings people to your door, and you decide what to do with them.</p>
    <p class="small muted">Priced by the town: ${fmt(O.length ? O[0].part : 0)} gold a season for six seasons.</p>
    ${O.map(o => `<button class="btn" data-a="workstart" data-id="${id}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.name)}</b><span>${esc(o.why ? `${o.why} · ` : "")}${esc(o.desc)}</span></button>`).join("")}${back}`;
}
function customSheet(s) {
  const id = V.buildId, r = s.realm.hold[id], c = r.hall && r.hall.custom, set = c && c.maker === s.hero.name;
  return `<h2>The custom of the hall</h2><p class="small">${set ? `You keep ${esc(C.HALL_CUSTOMS[c.k].name.toLowerCase())}${c.first !== s.hero.name ? `, as ${esc(c.first)} did` : ""}. Your heir may keep it or change it.` : c ? `${esc(c.first)} kept ${esc(C.HALL_CUSTOMS[c.k].name.toLowerCase())}. Will you?` : "What will people say about this house when they get home? Each ruler chooses once."}</p>
    ${Object.entries(C.HALL_CUSTOMS).map(([k, h]) => `<button class="btn" data-a="hallcustom" data-id="${id}" data-k="${k}" ${set ? "disabled" : ""}><b>${h.name}${c && c.k === k ? " · kept now" : ""}</b><span>${esc(h.desc)}</span></button>`).join("")}<button class="btn center" data-a="buildopen" data-id="${id}" ${V.buildBack ? 'data-from="keep"' : ""} style="margin-top:12px"><b>Back</b></button>`;
}
function sheetCastellan(s) {
  const id = V.castId, r = s.realm.hold[id], close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  return `<h2>Castellan of ${esc(HNm(id))}</h2><p class="muted small">${r.cast ? `Now: ${esc(r.cast.name)} (command ${r.cast.skill}).` : "Nobody holds it for you."} A better castellan holds out longer. A greedy one, with no love for you, might open the gates.</p>
  ${(() => { const O = BL.castellanOptions(s, id), b = o => `<button class="btn" data-a="castset" data-k="${o.key}" ${o.key[0] === "k" && s.gold < o.who.cost ? "disabled" : ""}><b>${esc(o.label)}</b><span>${esc(o.desc)}</span></button>`;   // v1.8.34: pages
    const yours = O.filter(o => o.key[0] !== "k"), hire = O.filter(o => o.key[0] === "k");
    return ptabs("cast", [["yours", "Your people", more("cast", yours.map(b)), yours.length], ["hire", "For hire", hire.map(b).join(""), hire.length]]); })()}${close}`;
}
function renderDeath(s) {
  const d = s.dead, sh = $("#sheet"), big = s.chronicle.filter(e => e.big).slice(-8);
  let room = ""; try { const f = homeFacts(s); room = PT.slot("home", { ...f, two: undefined, kid: undefined, m: { cold: 1 } }, { w: 390, h: 162, cls: "lastroom", label: "The room, and nobody in it" }); } catch (e) { console.error("The last room:", e); }   // v7.0.0: the fire's out
  sh.innerHTML = `<div class="wrap fade" style="text-align:center"><div class="pop">${room}<div class="crest" style="margin-top:${room ? 0 : 20}px">${bannerSVG(s.house ? s.house.sigil : s.company ? s.company.banner : null, 90)}</div>
    <h2 style="font-size:24px">Here lies ${esc(BL.styledName ? BL.styledName(s) : BL.heroName(s))}${s.dyn && s.dyn.rulers.length ? " " + esc(s.dyn.rulers[s.dyn.rulers.length - 1].title || "") : ""}</h2><p class="muted">${esc(d.cause)}.<br>${esc(BL.titleName(s))}. ${esc(d.date)}, aged ${d.age}.</p>
    <div class="card chron" style="text-align:left"><h2>What the chronicle remembers</h2>${big.map(e => `<p>${esc(e.t)}<small>${esc(e.d)}</small></p>`).join("") || '<p class="muted">Not much.</p>'}</div>
    <p class="small muted">${s.dyn && s.dyn.gen > 1 ? `The line of House ${esc(s.house ? s.house.name : "")} ends after ${s.dyn.gen} generations, with nobody left to carry it on.` : "Nobody left to carry the line on. The bloodline ends here."}</p>
    <button class="btn primary center" data-a="new"><b>Begin a new life</b></button><button class="btn center" data-a="totitle"><b>Title screen</b></button></div></div>`;
  sh.hidden = false; lockScroll();
}

// v2.7.7 (Renzio's pick: "since you were away"): where you left off, when you come back after a while
function sheetRecap(s) {
  const h = V.awayH || 0, ago = h >= 48 ? `${Math.round(h / 24)} days` : `${h} hours`, cut = s.turn - 4;
  const big = (s.chronicle || []).filter(e => e && e.big && typeof e.t === "string" && (e.n == null || e.n >= cut)).slice(-5);
  const kids = BL.kids ? BL.kids(s).filter(k => s.turn - k.born < 4) : [], th = BL.threat && BL.threat(s), c = s.chap && s.chap.cur, pin = BL.chapPinned && BL.chapPinned(s);
  const row = (k, v) => `<div class="hrow small" style="margin:5px 0"><span class="dim" style="min-width:86px">${k}</span><span class="grow">${v}</span></div>`;
  return `<h2>Where you left off</h2><p class="small muted" style="margin:0 0 8px">You've been away ${ago}. It's ${esc(BL.date(s))}: ${esc(BL.heroName(s))}, ${esc(C.TITLES[s.title] ? C.TITLES[s.title].name.toLowerCase() : "")}${s.hero.age ? `, ${s.hero.age}` : ""}.</p>
    ${BL.heir(s)?row("Heir",esc(BL.heir(s).name)):""}
    ${s.seals?.exile?row("Exile",esc(BL.exileLine(s))):""}
    ${s.seals?.history[0]?row("Last seal",esc(s.seals.history[0].line)):""}
    ${c ? row("Chapter", `${esc(c.name)}${pin ? `: <b>${esc(pin.name)}</b> <span class="dim">${fmt(pin.now)} / ${fmt(pin.of)}</span>` : ""}`) : ""}
    ${th ? row("Threat", `${esc(cap1(th.name))} <span class="pill ${oddCls(th.word)}">${esc(th.word)}</span>`) : ""}
    ${s.siege ? row("War", `You're besieging ${esc(HNm(s.siege.target))}.`) : ""}
    ${kids.length ? row("Family", `New this year: ${kids.map(k => esc(k.name)).join(", ")}.`) : ""}
    ${row("Gold", `${fmt(s.gold)}${BL.wages && BL.wages(s) ? ` <span class="dim">(−${fmt(Math.round(BL.wages(s)))} a season)</span>` : ""} · food for ${BL.foodSeasons(s)} season${BL.foodSeasons(s) === 1 ? "" : "s"}`)}
    ${big.length ? `<label class="lab" style="margin-top:10px">Lately</label>${big.map(e => `<p class="small" style="margin:3px 0">${esc(e.t)} <span class="dim">${esc(e.d || "")}</span></p>`).join("")}` : ""}
    <button class="btn primary center" data-a="close" style="margin-top:14px"><b>Carry on</b></button>`;
}

/* v3.1.3 (Renzio): the year past. What your Wardens, betrothals and the children you raised did this year, in one card. */
function yearSheet(s) {
  const Y = s.yearCard; if (!Y) return `<button class="btn primary center" data-a="yeardone"><b>Continue</b></button>`;
  const HK = { yard: "the yard", council: "your council", lands: "riding your lands", dark: "the dark" };
  const sec = (title, rows) => rows.length ? `<h3 class="sub" style="margin-top:12px">${title}</h3>${rows.map(r => `<p class="small" style="margin:0 0 6px">${r}</p>`).join("")}` : "";
  const notes = k => Y.notes.filter(n => n.k === k).map(n => esc(n.t));
  const wRows = (Y.w || []).map(w => `<b>${esc(w.n)}</b>, Warden of ${esc(w.q)}: ${[w.clr ? `put down ${w.clr} trouble${w.clr > 1 ? "s" : ""}` : "", w.rode ? `rode out ${w.rode === 1 ? "once" : w.rode + " times"} to break a siege` : ""].filter(Boolean).join(", ")}.`);
  const hRows = (Y.hand || []).map(k => `<b>${esc(k.n)}</b>: ${Object.entries(k.c).map(([kind, n]) => `${HK[kind] || kind} ${n === 1 ? "once" : n + " times"}`).join(", ")}.`).concat(notes("hand"));
  const body = sec("Your Wardens", wRows) + sec("Raised by your hand", hRows) + sec("Promises", notes("betroth")) + sec("The realm", notes("fear").concat(notes("dead")));
  return `<h2>The year past</h2><p class="small muted" style="margin:0 0 4px">Year ${Y.year}: what went on while you ruled.</p>${body}
    <button class="btn primary center" data-a="yeardone" style="margin-top:14px"><b>Back</b></button>`;
}
