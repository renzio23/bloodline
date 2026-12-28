/* Bloodline UI, the Court tab: council, lords, family, shadows, missions, the Mind, the Pillars.
   v2.0.3: ui.js split by tab. These files share one scope with ui.js (plain scripts, no wrapper: their top-level names are
   visible to each other), hold only function declarations, and load before ui.js, which runs everything else. */
"use strict";
function lordCard(s, id) {
  const r = s.realm.hold[id], L = r.lord, onCamp = BL.inField(s, id);
  return fold("lord-" + id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(L.name)}</b> <span class="small muted">${esc(HNm(id))}</span></span>${pips(s, "l:" + id, 1)}</span>`,
    `<dl class="kv">${kv(`Holding`, () => `${esc(HNm(id))} (${esc(C.KIND_NAMES[C.HOLDINGS[id].kind].toLowerCase())})`)}${kv(`Levies`, () => `${fmt(r.levy)} of ${fmt(C.HOLDINGS[id].levy)}`)}${kv(`Bond`, () => bondBtn(s, "l:" + id))}${kv(`Generalship`, () => `${L.gen}`)}${r.trouble ? kv(`Trouble`, () => `${esc(C.TROUBLES[r.trouble.kind].name)}`) : ""}</dl>
    ${BL.lordTook && BL.lordTook(L) ? bit(() => `<p class="small" data-took="1" style="margin:3px 0">${esc(BL.lordTook(L))}</p>`) : ""}${L.service?bit(() => `<p class="ledger-note">${esc(BL.lineText(L))}</p>`):""}${sealLink(s,id)}${L.traits.map(t => bit(() => `<p class="small" style="margin:3px 0"><b>${esc(C.LORD_TRAITS[t].name)}</b> <span class="muted">${esc(C.LORD_TRAITS[t].desc)}</span></p>`)).join("")}
    ${r.trouble ? bit(() => rideBtn(s, id, rideWhy(s), { cls: "primary" })) : ""}${bit(() => `<button class="btn" data-a="keep" data-id="${id}"><b>Everything about ${esc(HNm(id))}</b></button>`)}
    <div class="row">${bit(() => `<button class="btn" data-a="unseatopen" data-id="${id}"><b>Unseat or trade seats</b><span>${BL.unseatCauses && BL.unseatCauses(s, id).length ? "You have cause" : "No cause yet"}</span></button>`)}</div>
    <div class="row">${bit(() => `<button class="btn" data-a="gift" data-id="${id}" ${L.gift === s.turn ? "disabled" : ""}><b>Send a gift</b><span>${fmt(BL.giftCost(s, id))} gold</span></button>`)}${inRevolt(s, id) ? "" : bit(() => `<button class="btn" data-a="sendopen" data-lord="${id}" ${onCamp ? "disabled" : ""}><b>${onCamp ? "In the field" : "Send on campaign"}</b></button>`)}</div>
    ${s.court ? (() => { const pv = C.HOLDINGS[id].prov, w = BL.wardenOf(s, pv); return w === id ? `<div class="row">${bit(() => `<button class="btn" data-a="unwarden" data-p="${pv}"><b>Warden of ${esc(C.PROVINCES[pv].name)}</b><span>Strip the title. Every lord takes note.</span></button>`)}</div>` : inRevolt(s, id) ? "" : `<div class="row">${bit(() => `<button class="btn" data-a="warden" data-id="${id}"><b>Make Warden of ${esc(C.PROVINCES[pv].name)}</b><span>+20 opinion. ${w ? "The current warden will resent it." : "Deals with trouble in the province."}</span></button>`)}</div>`; })() : ""}`, "row-fold");
}
// v8.3.0: your overlord, wherever you've got to: one button, and he's behind it (liege.js)
const overCard = s => { const L = s.title >= 1 && s.title < 6 && BL.overOf && BL.overOf(s); return L ? `<div class="card" data-over><button class="btn" data-a="bond" data-k="l:${s.ovl.id}" style="margin:0"><b>${esc(L.name)} · ${esc(BL.overWord(s))}</b><span>${esc(BL.overView(s).line)}</span></button></div>` : ""; };
function tabCourt(s) {
  const c = s.companion, R = s.realm;
  const B = { council: "", lords: "", family: "", shadows: "", wall: "", crown: "", circle: "" };
  if (s.title >= 4) {
    const L = s.title >= 6 ? null : R.liege;
    if (L || s.title < 6) B.crown += `<div class="card" data-empty="1"><h2>Fealty <span class="pill">${L ? `House ${esc(C.HOUSES[L].name)}` : "sworn to no one"}</span></h2><p class="small muted" style="margin:0">${L ? `They expect men when they go to war. Attacking their lords breaks the oath.` : "Nobody protects you, and nobody calls on you."}</p>${L ? `<button class="btn" data-a="renounce"><b>Renounce your oath</b><span>House ${esc(C.HOUSES[L].name)} will take it badly.</span></button>` : ""}</div>`;
    B.lords += lordsCard(s); B.council += councilCard(s); B.family += BL.kids(s).length ? familyCard(s) + marriageCard(s) : marriageCard(s) + familyCard(s); B.shadows += heldCard(s) + agentsCard(s) + ledgerCard(s) + prisonersCard(s) + witchCard(s); B.wall += wallCard(s);
    const audience=BL.sealChoices(s).find(o=>/^(swing:|table:)/.test(o.key));
    if(audience)B.crown=`<button class="btn writ" data-a="sheet" data-s="seal" data-shelf="Court" data-subject="${esc(audience.group)}">${waxOf(s)}<b>${esc(audience.group.replace(/^The high table · (.*) wants the seat beside you held by House .*/, "The high table: $1 wants a seat"))}</b></button>`+B.crown;
    B.crown = throneCard(s) + wardensCard(s) + B.crown + lawsCard(s);
    const sw = BL.sworn(s);
    B.lords += `<div class="card"><h2>Sworn lords <span class="pill">${sw.length}</span></h2>${sw.length ? (() => { const L = sw.slice().sort((a, b) => R.hold[b].levy - R.hold[a].levy), worry = L.filter(id => R.hold[id].lord.op < 40), top = L.filter((id, i) => i < 4 || worry.indexOf(id) >= 0 && worry.indexOf(id) < 6), more = L.filter(id => !top.includes(id));
      // v1.6.0: a long list folds; v7.6.0: the strongest four and the six strongest who are unhappy stay in view
      return top.map(id => lordCard(s, id)).join("") + (more.length ? fold("morelords", `${more.length} more lords${(n => n ? ` <span class="pill bad">${n} unhappy</span>` : "")(more.filter(id => worry.includes(id)).length)}`, more.map(id => lordCard(s, id)).join("")) : ""); })() : `<p class="small muted" style="margin:0">No lords are sworn to you yet. Take a holding and accept its lord's oath, or take a seat where you've friends.</p>`}</div>`;
  }
  B.circle += c ? `<div class="card"><h2>${esc(cap1(c.name))}</h2><p class="small muted" style="margin:0 0 8px">${esc(cap1(c.role))}${c.alive ? "" : " (gone)"}</p>${c.alive ? `<div class="barrow"><span>Bond</span><b>${Math.round(c.bond)} / 100</b></div>${bar(c.bond, 100, "#d8ac3c")}<p class="small muted" style="margin:8px 0 0">Knew what you are before you did. Seeking lore together deepens the bond; a strong bond speeds your lore.${s.title >= 4 ? " Seat them on your council under a cover post and they teach you in secret: faster necromancy, more lore, and suspicion that fades faster." : " Once you hold land they can sit on your council under a cover post."}</p>` : ""}</div>` : `<div class="card"><p class="muted">You walk alone, for now.</p></div>`;
  B[s.title >= 4 ? "lords" : "circle"] = overCard(s) + (s.title >= 5 ? holdsYouCard(s) : "") + B[s.title >= 4 ? "lords" : "circle"]; B.circle += arcCard(s);   // v2.3.1: the Envoy's master, and the door
  if (BL.nightOpen(s) && BL.maskSays) B.circle += `<div class="card night"><h2>${esc(cap1(s.night.name))}</h2>${BL.maskSays(s).slice(0, 2).map(t => `<p class="small muted" style="margin:0 0 4px">${esc(t)}</p>`).join("")}</div>`;   // v9.1.0: what people say, and no numbers
  if (s.crown) { const op = BL.churchOp(s); B.crown += `<div class="card"${BL.hier(s).owes || BL.hier(s).vow || BL.hierWillCrown(s) ? "" : ' data-empty="1"'}><h2>The Church <span class="pill" style="color:${opColor(op + 50)}">${op}</span> ${s.crown.revealed ? "" : ibtn("i-church")}</h2><p class="small muted" style="margin:0 0 6px">${esc(BL.hierLine(s))}${(BL.hier(s).past || []).length ? ` After ${esc(BL.hier(s).past.at(-1).name)}, ${esc(C.HIER[BL.hier(s).past.at(-1).k].is)}.` : ""} ${s.crown.revealed ? esc(BL.churchSays(s)) : esc(BL.hierCrown(s))}</p>${s.crown.revealed ? "" : itxt("i-church", "The Church crowns kings, hunts witches, and watches you. The common folk think the burnings are for heresy; only an inner circle of priests knows the dead can truly walk. It won't crown anyone the realm whispers about either.")}${s.crown.revealed ? "" : `<div class="row"><button class="btn" data-a="tithe" data-n="50" ${s.gold >= 50 ? "" : "disabled"}><b>Give 50 gold</b></button><button class="btn" data-a="tithe" data-n="250" ${s.gold >= 250 ? "" : "disabled"}><b>Give 250 gold</b></button></div>${BL.hier(s).owes ? `<p class="small" style="margin:10px 0 4px"><b>The Church owes you ${BL.hier(s).owes > 1 ? "two favours" : "a favour"}</b> <span class="dim">while this Hierarch lives</span></p>${BL.hierFavours(s).map(f => `<button class="btn" style="margin:0 0 6px;width:100%;text-align:left" data-a="hiercall" data-k="${f.k}" ${f.why ? "disabled" : ""}><b>${esc(f.name)}</b><span class="small dim" style="display:block">${esc(f.why || f.desc)}</span></button>`).join("")}` : ""}${BL.hier(s).vow ? `<p class="small muted" style="margin:6px 0 0">You swore to start no war for another ${plural(BL.hier(s).vow.until - s.turn, "season")}.</p>` : ""}${BL.hierWillCrown(s) ? `<p class="small muted" style="margin:6px 0 0">Has promised to crown you, whatever the Church thinks by then.</p>` : ""}`}</div>`; }
  if (s.title < 4) B.wall += `<div class="card"><h2>The Pillars</h2><p class="small muted" style="margin:0">The finest swords in the realm, sworn for life. When you hold land you'll choose your first three, and your council.</p></div>`;
  if (s.title < 4) B.family += familyCard(s);
  B.shadows = wfCard(s) + B.shadows + errandsCard(s);   // v2.3.0: the witchfinder hunting you   // v2.1.1: adventurers are hired from the Errands board
  if (s.house) B.circle += `<div class="card"><h2>House ${esc(s.house.name)}</h2><div class="banner-preview">${bannerPic(s.house.sigil, 96)}</div><p style="text-align:center;font-family:var(--head);margin:4px 0 0">"${esc(s.house.words)}"</p></div>`;
  else if (s.company) B.circle += `<div class="card"><h2>${esc(cap1(s.company.name))}</h2><div class="banner-preview">${bannerPic(s.company.banner, 96)}</div><p class="small muted" style="text-align:center;margin:0">When you become a lord, this banner can become your house sigil.</p></div>`;
  return sections(s, "court", [["council", "Council", B.council], ["lords", "Lords", B.lords], ["family", "Family", B.family], ["shadows", "Shadows", B.shadows], ["wall", "Pillars", B.wall], ["crown", "Crown", B.crown], ["circle", "Yours", B.circle]]);
}
function asksCard(s) {
  const K = s.court; if (!K || !K.asks.length) return "";
  return `<div class="card" style="border-color:#6d5a2a"><h2>Your council asks <span class="pill">${K.asks.length}</span></h2>${K.asks.map(a => askRow(s, a)).join("")}<p class="tiny dim" style="margin:6px 0 0">Unanswered asks lapse after two seasons. Trust a seat more in the Court tab and it acts alone.</p></div>`;
}
function askRow(s, a) { { const L0 = a.kind === "plot" && s.realm && s.realm.hold[a.key] && s.realm.hold[a.key].lord, ot = t => L0 && L0.sex === "f" ? t.replace(/\bhim\b/g, "her") : t;   // v1.8.35: asks saved before the fix said "him" for a lady
    return `<div class="co"><div class="top"><b>${esc(a.title)}</b><span class="pill">${esc(BL.seatName(s, a.seat))}</span></div><p class="small muted" style="margin:2px 0 6px">${esc(a.text)} <span class="dim">${esc(cap1(String(a.who || "")))} would say: ${esc(ot((a.opts.find(o => o[0] === a.def) || a.opts[0])[1]).toLowerCase())}.</span></p><div class="row">${a.opts.map(o => `<button class="btn center" data-a="askans" data-id="${a.id}" data-k="${o[0]}"><b>${esc(ot(o[1]))}</b></button>`).join("")}</div></div>`; }
}
function councilTable(s) {
  const K = s.court, seats = BL.seatsFor(s), cx = 170;   // v2.8.2: a flatter table, about a third less tall
  // v0.6.6: the First Pillar and the Lord Commander of the Lantern Watch sit at a King's table too
  const extra = [];
  if (s.title >= 6) { const kp = K.wall.find(w => w.keeper); extra.push({ k: "keeper", lab: "1st Pillar", p: kp, op: kp ? Math.min(100, kp.bond + 25) : 0, a: `data-a="sec" data-t="court" data-v="wall"` }); }
  const WT = BL.watch && BL.watch(s); if (WT) extra.push({ k: "watch", lab: "Watch", p: WT.cmd, op: WT.cmd ? WT.cmd.op : 0, a: `data-a="sheet" data-s="watch"` });
  const n = seats.length + extra.length + 1, cy = n > 7 ? 150 : 130;
  // v7.0.0: two Lamberts at one table need more than a first name
  const at = seats.map(k => K.seats[k]).concat(extra.map(e => e.p)).filter(Boolean).map(p => p.name), tableNm = m => { const a = shortNm(m), w = m.replace(/ "[^"]*"/, "").replace(/, .*/, "").split(" "); return new Set(at.filter(x => shortNm(x) === a)).size > 1 && w.at(-1) !== a ? `${a} ${w.at(-1)[0]}.` : a; };
  const pos = i => { const a = Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * 138, cy + Math.sin(a) * (n > 7 ? 128 : 88)]; };
  const seat = (k, i) => { const c = K.seats[k], [x, y] = pos(i + 1), lab = SEAT_SHORT[k] || k;
    if (!c) return `<g class="seat" data-a="councilopen" data-k="${k}"><circle cx="${x}" cy="${y}" r="22" fill="#1d1a24" stroke="#77707f" stroke-width="2" stroke-dasharray="4 4"/>${SEAT_ICON[k] ? seatIcon(k, x, y, "#6f6879") : `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="18" fill="#a59fae">+</text>`}<text x="${x}" y="${y + 38}" text-anchor="middle" font-size="14" fill="#a59fae">${esc(lab)}</text></g>`;
    return `<g class="seat" data-a="seatopen" data-k="${k}"><circle cx="${x}" cy="${y}" r="22" fill="#2a2433" stroke="${opColor(c.op)}" stroke-width="4"/>${c.knows ? `<circle cx="${x + 16}" cy="${y - 16}" r="5" fill="#9b8cf2"/>` : ""}${SEAT_ICON[k] ? seatIcon(k, x, y, "#f1ecf5") : `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#f1ecf5">${esc(initials(c.name))}</text>`}<text x="${x}" y="${y + 38}" text-anchor="middle" font-size="14" font-weight="700" fill="#e6dfea">${esc(lab)}</text><text x="${x}" y="${y + 53}" text-anchor="middle" font-size="14" fill="#a59fae">${esc(tableNm(c.name))}</text></g>`; };
  const [yx, yy] = pos(0);
  return `<svg class="ctable" viewBox="0 0 340 ${n > 7 ? 340 : 270}" role="img" aria-label="Your council table"><ellipse cx="${cx}" cy="${cy}" rx="${n > 7 ? 92 : 62}" ry="${n > 7 ? 48 : 35}" fill="#4a3220" stroke="#2c1d12" stroke-width="5"/><ellipse cx="${cx}" cy="${cy}" rx="${n > 7 ? 78 : 51}" ry="${n > 7 ? 37 : 26}" fill="none" stroke="#5e412a" stroke-width="2"/>
    <path d="${s.title >= 6 ? "M3.5 17L2.5 7.5l5 4L12 4.5l4.5 7 5-4-1 9.5z M3.5 20h17 M12 12.5v1" : "M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z M12 7v10 M8 11h8"}" transform="translate(${cx - 26.4} ${cy - 22}) scale(2.2)" fill="none" stroke="#c9a77d" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
    ${seats.map(seat).join("")}${extra.map((e, j) => { const [x, y] = pos(seats.length + j + 1);
      return `<g class="seat" ${e.a}><circle cx="${x}" cy="${y}" r="22" fill="${e.p ? "#2a2433" : "#1d1a24"}" stroke="${e.p ? opColor(e.op) : "#77707f"}" stroke-width="${e.p ? 4 : 2}" ${e.p ? "" : 'stroke-dasharray="4 4"'}/>${seatIcon(e.k, x, y, e.p ? "#f1ecf5" : "#6f6879")}<text x="${x}" y="${y + 38}" text-anchor="middle" font-size="14" font-weight="700" fill="${e.p ? "#e6dfea" : "#a59fae"}">${e.lab}</text>${e.p ? `<text x="${x}" y="${y + 53}" text-anchor="middle" font-size="14" fill="#a59fae">${esc(tableNm(e.p.name))}</text>` : ""}</g>`; }).join("")}
    <g><circle cx="${yx}" cy="${yy - 6}" r="22" fill="#3a2a14" stroke="#e0b44a" stroke-width="4"/><text x="${yx}" y="${yy - 1}" text-anchor="middle" font-size="14" font-weight="700" fill="#f6e3b0">You</text></g></svg>`;
}
// v1.7.9 (Renzio's pick): knight your own people, for deeds
function dubChip(s, ref, p, quiet) {
  if (!BL.canDub || !p || /^(Ser|Dame) /.test(p.name) || !(BL.isKnight && BL.isKnight(s))) return "";
  const why = BL.canDub(s, ref), first = esc(/^the /i.test(p.name) ? p.name : BL.given(p.name));
  if (quiet) return why ? "" : `<button class="chip" data-a="dub" data-r="${esc(ref)}">Knight</button>`;   // v1.7.9: beside the person, no reasons
  return why ? `<p class="tiny dim" style="margin:4px 0 0">Can knight ${first} ${esc(why)}</p>` : `<button class="chip" data-a="dub" data-r="${esc(ref)}">Knight ${first}</button>`;
}
function seatDetail(s, k) {
  const K = s.court, c = K.seats[k], nm = BL.seatName(s, k);
  if (!c) return `<h2>${esc(nm)}</h2><p class="small muted">${esc(C.SEATS[k].desc)}</p><button class="btn center primary" data-a="councilopen" data-k="${k}"><b>Choose a ${esc(nm.toLowerCase())}</b></button>`;
  // v2.8.16 (Renzio: "pressing someone at the council table should show their reports and the actions we can take in that sector")
  const asks = K.asks.filter(a => a.seat === k), sn = BL.seatName(s, k), rep = [...new Set(K.log.filter(l => l.startsWith(sn + " ") || l.includes(c.name)).map(l => l.replace(sn + " " + c.name + ": ", "")))].slice(0, 3);
  const go = (a, label, sub, extra) => `<button class="btn" data-a="${a}" ${extra || ""}><b>${esc(label)}</b><span>${esc(sub)}</span></button>`;
  const acts = { treasurer: [go("sheet", "The treasury", "Rents, wages, trade and what's left.", 'data-s="treasury"')],
    marshal: [go("sheet", "Recruit", "Hire men for your companies.", 'data-s="recruit"'), go("goto", "Your army", "Companies, captains and levies.", 'data-t="army" data-v="forces"')],
    spymaster: [go("misopen", "Send on a mission", "Spy, scout, plant, steal or kill."), go("goto", "Your agents", "Who you have, the ledger, prisoners.", 'data-t="court" data-v="shadows"')],
    justice: BL.watch && BL.watch(s) ? [go("sheet", "The Lantern Watch", "Crime in Kingsreach and the watch's men.", 'data-s="watch"')] : [],
    scholar: [go("sheet", "War books", "Buy and study books at the market.", 'data-s="market"')],
    hand: [go("goto", "Your lords", "Their opinions, gifts, and who needs a word.", 'data-t="court" data-v="lords"')] }[k] || [];
  const desk = `${asks.length ? `<h3 class="sub">Asks you <span class="pill">${asks.length}</span></h3>${asks.map(a => askRow(s, a)).join("")}` : ""}
    <h3 class="sub">Reports</h3>${rep.length ? rep.map(l => `<p class="small" style="margin:3px 0">${esc(l)}</p>`).join("") : `<p class="small dim" style="margin:3px 0">Nothing to report yet.</p>`}
    ${acts.length ? `<h3 class="sub">Their work</h3>${acts.join("")}` : ""}`;
  // v3.2.2 (Renzio: "my master-at-arms isn't showing up to lead or spar"): say why on their own page
  const st = BL.hurt && BL.hurt(s, c) ? `Wounded: back in ${Math.max(1, c.hurt - s.turn)} season${c.hurt - s.turn > 1 ? "s" : ""}. Until then ${c.sex === "f" ? "she" : "he"} can't lead, spar or fight in the yard.`
    : c.held ? "Held captive. See Court for ransom or rescue." : c.away ? "Away on an errand." : k === "marshal" && (s.ledBy || {}).marshal === s.turn ? "Led a company this season already: free again next season." : "";
  return `<h2>${esc(nm)} <span class="small muted">${esc(c.name)}</span></h2><p class="small muted" style="margin:0 0 6px">${esc(C.SEATS[k].desc)}</p>${st ? `<p class="small" style="margin:0 0 8px;color:var(--warn)">${esc(st)}</p>` : ""}${desk}${BL.argueLines && BL.argueLines(s, c).length ? fold("seatrec-" + k, `Their word · <span class="dim">${esc(BL.councilRecord(c).replace(/\.$/, "").toLowerCase() || "not tested yet")}</span>`, BL.argueLines(s, c).map(l => `<p class="small" style="margin:4px 0">${esc(l)}</p>`).join("")) : ""}${fold("seatabout-" + k, "About them · skill " + c.skill + ", opinion " + Math.round(c.op), `${opBar(c.op)}${dubChip(s, "seat:" + k, c)}<dl class="kv"><dt>Skill</dt><dd>${c.skill} / 10</dd>${BL.buildText ? `<dt>Build</dt><dd>${esc(BL.buildText(c))}</dd>` : ""}<dt>Opinion of you</dt><dd>${Math.round(c.op)}</dd><dt>Wages</dt><dd>${c.companion ? "none" : `${fmt(Math.round((10 + c.skill * 6) * (s.title >= 6 ? 2 : 1)))} a season`}</dd>${c.src ? `<dt>Background</dt><dd>${esc(cap1(BL.kinLine ? BL.kinLine(s, c) : c.src))}</dd>` : ""}${c.knows ? `<dt>Your secret</dt><dd>Knows it</dd>` : ""}</dl>${k === "spymaster" ? zealP(s, c) + tellBtn(s, "spy") : ""}
      <p style="margin:4px 0">${traitPills(BL.candTraits(c), C.COUNCIL_TRAITS) || '<span class="small dim">Nothing notable found yet.</span>'}</p>
      <label class="lab">Authority</label><div class="seg">${Object.keys(C.AUTH).map(a => `<button data-a="auth" data-k="${k}" data-v="${a}" class="${c.auth === a ? "on" : ""}">${esc(C.AUTH[a].name)}</button>`).join("")}</div><p class="tiny dim">${esc(C.AUTH[c.auth].desc)} War, arrests, executing nobles, your heir's marriage and your magic are always yours.</p>
      <div class="row">${c.companion ? "" : `<button class="btn center" data-a="audit" data-k="${k}" ${s.turn - c.audited < 4 ? "disabled" : ""}><b>Audit</b><span>${BL.auditCost(s)} gold</span></button>`}<button class="btn center" data-a="reward" data-k="${k}" ${c.rewarded > s.turn - 4 ? "disabled" : ""}><b>Reward</b><span>${BL.rewardCost(s)} gold</span></button>${(q => `<button class="btn center" data-a="dismiss" data-k="${k}"><b>Dismiss</b>${q ? `<span>House ${esc(q.n)} −${q.d}</span>` : ""}</button>${c.caught ? `<button class="btn center" data-a="jail" data-k="${k}"><b>To the cells</b>${q ? `<span>House ${esc(q.n)} −${q.jail}</span>` : ""}</button>` : ""}`)(BL.kinSack && BL.kinSack(s, c))}</div>`)}`;
}
function watchSheet(s) {
  const W = BL.watch(s); if (!W) return "<p>There is no watch.</p>";
  const c = W.cmd, J = s.court.seats.justice, cr = Math.round(W.crime);
  return `<h2>The Lantern Watch</h2><p class="small muted" style="margin:0 0 6px">Kingsreach's watch. Its Lord Commander answers to your ${J ? `High Justice, ${esc(J.name)}, who brings you its reports` : "High Justice, but that seat is empty: no reports reach you, and the watch works worse"}.</p>
    <div class="barrow"><span>Crime</span><b style="color:${cr >= 55 ? "var(--bad)" : cr >= 35 ? "var(--warn)" : "inherit"}">${esc(BL.crimeTier(cr))} · ${cr}</b></div>${bar(cr, 100, cr >= 55 ? "#ea6767" : cr >= 35 ? "#e3a44a" : "#74c487")}
    <dl class="kv">${c ? `<dt>Lord Commander</dt><dd>${esc(c.name)}</dd><dt>Skill</dt><dd>${c.skill} / 10</dd><dt>Opinion of you</dt><dd>${Math.round(c.op)}</dd><dt>Was</dt><dd>${esc(c.src)}</dd><dt>Honest</dt><dd${c.known ? ` style="color:var(--bad)"` : ""}>${esc(BL.watchWord(c))}</dd>` : ""}<dt>Watchmen</dt><dd>${fmt(W.men)}</dd><dt>Wages</dt><dd>${fmt(BL.watchWages(s))} a season</dd></dl>
    <div class="row"><button class="btn center" data-a="watchmen" data-d="1" ${s.gold >= 200 ? "" : "disabled"}><b>+100 men</b><span>200 gold</span></button><button class="btn center" data-a="watchmen" data-d="-1" ${W.men > 100 ? "" : "disabled"}><b>−100 men</b></button><button class="btn center" data-a="sheet" data-s="watchpick"><b>New commander</b><span>See who's asking</span></button></div>
    ${W.log.length ? `<h3 class="sub" style="margin-top:12px">Reports</h3>${W.log.slice(0, 4).map(t => `<p class="small" style="margin:3px 0">${esc(t)}</p>`).join("")}` : ""}`;
}
function watchPick(s) {
  const L = BL.watchCands(s), W = BL.watch(s); if (!W) return "<p>There is no watch.</p>";
  return `<h2>Who holds the lantern?</h2><p class="small muted" style="margin:0 0 8px">${W.cmd ? `${esc(W.cmd.name)} has it now, skill ${W.cmd.skill}. ` : ""}${L.length ? "A crooked commander does about half the work and keeps the rest. New names come with the new year." : "Nobody else is asking this year."}</p>
  ${L.map(c => `<div class="co"><div class="top"><b>${esc(c.name)}</b><span class="pill">Skill ${c.skill}</span></div><p class="small muted" style="margin:2px 0 4px">${esc(cap1(c.src))}. ${20 + c.skill * 8} gold a season.</p><p class="small" style="margin:0 0 6px${c.sure ? `;color:${c.honest ? "#74c487" : "var(--bad)"}` : ""}">${esc(c.says)}</p><button class="btn center" data-a="watchhire" data-n="${esc(c.name)}" ${s.gold >= 100 ? "" : "disabled"}><b>Give ${c.sex === "f" ? "her" : "him"} the lantern</b><span>100 gold</span></button></div>`).join("")}`;
}
function councilCard(s) {
  const K = s.court; if (!K) return "";
  const seats = BL.seatsFor(s); if (!seats.length) return "";
  const log = [...new Set(K.log)].slice(0, 5);
  return `<div class="card"><h2>Your council <span class="pill">${seats.filter(k => K.seats[k]).length}/${seats.length}</span> ${ibtn("i-council")}</h2>${itxt("i-council", `Tap a seat to see who's in it. <span style="color:#74c487">●</span> loyal <span style="color:#d8ac3c">●</span> wary <span style="color:#ea6767">●</span> unhappy <span style="color:#9b8cf2">●</span> knows your secret. They cost ${fmt(BL.councilWages(s))} gold a season.`)}${councilTable(s)}${log.length ? fold("coulog", "What your council did lately", log.map(t => `<p class="small" style="margin:3px 0">${esc(t)}</p>`).join("")) : ""}</div>`;
}
function wallCard(s) {
  const K = s.court; if (!K) return "";
  const n = BL.wallSeats(s), W = K.wall;
  if (BL.arrangePosts) BL.arrangePosts(s);
  const postTxt = w => { const p = BL.postOf ? BL.postOf(s, w) : "you"; return p === "away" ? "Away" : C.POSTS[p].short; };
  const kp = BL.keeperOf ? BL.keeperOf(s) : null, guardLine = W.length && BL.onPost ? `<p class="small" style="margin:0 0 6px"><b>The guard:</b> ${BL.onPost(s, "you").length} at your side, ${BL.onPost(s, "family").length} with your family, ${BL.onPost(s, "yard").length} in the yard. <span class="muted">Arranged by ${kp ? esc(kp.name) : "the Pillars"}.</span></p>` : "";
  // v1.8.15 (Renzio): a Details button opens the Pillar's own page instead of a dropdown
  // v2.7.4 (UI redesign): each Pillar is one row you tap for their page: name, where they stand, sword and arms, the bond
  const rows = `<div class="tiles rows pillrows">${W.map(w => `<button class="tile grpt" data-a="pillar" data-id="${w.id}"><b>${esc(w.name)}${w.keeper ? ' <span class="pill gold">First Pillar</span>' : ""}${w.knows ? ' <span class="pill hollow">Knows</span>' : ""}<span class="cosug">${esc(postTxt(w))} · Sword ${C.RANKS[w.sword]} · ${esc(BL.armsText ? BL.armsText(BL.armsOf(w)).replace(/ \(.*\)/, "") : "")}</span>${bar(w.bond, 100, "#d8ac3c")}</b><i class="dim">${BL.wallTier(w.bond)}</i></button>`).join("")}</div>`;
  return `<div class="card"><h2>The Pillars <span class="pill">${W.length}/${n}</span> ${ibtn("i-pillars")}</h2>${itxt("i-pillars", "Sworn for life. They guard you and your family, ride beside you in battle (better morale, half of it from a stranger), can stand beside a lord you send out, and may become true friends. A friend who sees what you are keeps your secret; anyone else might not. A Lord keeps one Pillar, a High Lord three, a King seven. Swearing one is a ceremony (100 gold of arms), and they must be willing.")}${guardLine}${W.length ? `<button class="btn" data-a="sheet" data-s="firstp" style="margin:0 0 8px"><b>${kp ? "First Pillar" : "Choose your First Pillar"}</b><span>${kp ? `${esc(kp.name)}. Tap to change` : "Nobody has the post"}</span></button>` : ""}${rows}${(() => { const L = K.wallC.filter(w => BL.waits(w) && w.capId == null && !(w.ownId > 0)); return L.length ? `<p class="small" style="margin:2px 0 8px"><b>Waiting for a seat:</b> ${esc(L.slice(0, 3).map(w => w.name).join(", "))}${L.length > 3 ? ` and ${L.length - 3} more` : ""}.</p>` : ""; })()}${W.length < n ? `<button class="btn center" data-a="wallopen"><b>Choose a sworn sword</b><span>${n - W.length} seat${n - W.length === 1 ? "" : "s"} open</span></button>` : `<button class="btn center" data-a="wallopen"><b>Candidates</b><span>No seat open${s.title < 6 ? `: a ${s.title < 5 ? "High Lord keeps three" : "King keeps seven"}` : ""}</span></button>`}${K.roll.length || (K.book && K.book.length) ? `<button class="btn center" data-a="sheet" data-s="book" style="margin-top:8px"><b>The Book of Pillars</b><span>${plural((BL.bookSync(s) || []).length, "page")}</span></button>` : ""}${yardBtn(s)}</div>`;
}
// v8.1.0 (Renzio): the First Pillar, chosen here. The fight for it is still at the yard (yard.js)
function firstPillarSheet(s) {
  const kp = BL.keeperOf(s), L = BL.keeperCan(s), n = s.court.wall.length, away = s.court.wall.filter(w => !w.keeper && !L.includes(w)), fight = n > 1 && L.length > 1;
  return `<h2>First Pillar</h2><p class="small muted" style="margin:0 0 10px">Decides who guards whom, and can lead an army.${n > 1 ? " Naming one costs 3 bond with each of the others, 6 if they're bitter." : ""}</p>${kp ? `<p style="margin:0 0 10px"><b>${esc(kp.name)}</b> has it now.</p>` : ""}<div class="tiles rows">${L.map(w => bit(() => `<button class="tile grpt" data-a="keeper" data-id="${w.id}"><b>${esc(w.name)}<span class="cosug">Sword ${C.RANKS[w.sword]} · ${BL.wallTier(w.bond)}</span></b><i class="dim">${BL.keeperGain(w) ? `Bond +${Math.round(BL.keeperGain(w))}` : ""}</i></button>`)).join("")}</div>${!L.length ? `<p class="small muted">${n > 1 ? "Nobody else is here to name." : kp ? "There's nobody else to name." : "They're away."}</p>` : ""}${away.length && L.length ? `<p class="tiny dim" style="margin:6px 0 0">Away: ${esc(away.map(w => w.name).join(", "))}</p>` : ""}${fight ? `<p class="tiny dim" style="margin:8px 0 0">Or let two of them fight for it, at the proving ground.</p>` : ""}<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
}
function prisonersCard(s) {
  const K = s.court; if (!K || !K.prisoners.length) return "";
  return `<div class="card"><h2>Your cells <span class="pill">${K.prisoners.length}</span></h2>${K.prisoners.map(p => `<div class="co"><div class="top"><b>${esc(p.name)}</b><span class="pill">${p.kind === "head" ? "Head of a house" : p.kind === "lord" ? "Lord" : p.kind === "councillor" ? "Embezzler" : p.kind === "boss" ? "Outlaw chief" : "Prisoner"}</span></div><p class="small muted" style="margin:2px 0 6px">${p.house ? `House ${esc(C.HOUSES[p.house].name)}. ` : ""}${p.kind === "head" ? "While you hold them, their house won't march on you." : ""} In your cells for ${s.turn - p.since} season${s.turn - p.since === 1 ? "" : "s"}.</p><div class="row"><button class="btn center" data-a="judge" data-id="${p.id}" data-h="ransom"><b>Ransom</b><span>${fmt(p.val)} gold</span></button><button class="btn center" data-a="judge" data-id="${p.id}" data-h="release"><b>Release</b><span>Renown</span></button><button class="btn center" data-a="judge" data-id="${p.id}" data-h="execute"><b>Execute</b><span>Infamy</span></button></div>${BL.mindRank(s) >= 0 && BL.mindTargets(s).some(t => t.key === "pr:" + p.id && t.powers.length) ? `<button class="btn hollow" data-a="winmind" data-k="pr:${p.id}"><b>Use the Mind</b></button>` : ""}</div>`).join("")}</div>`;
}
function marriageCard(s) {
  const I = s.intr; if (!I || s.title < 4) return "";
  const p = I.spouse;
  if (BL.minor(s) || !p && BL.ageBarrier(s)) return `<div class="card"><h2>${BL.minor(s) ? `Under the seal of ${esc(s.dyn?.regent?.who || "the council")}` : "Marriage"}</h2>${bit(() => `<p>${p ? "The existing marriage remains in your record. No births before you're both eighteen." : `${BL.minor(s) ? "You govern through your regent. " : ""}Marriage must wait until eighteen.`}</p>`)}</div>`;
  if (!p) return `<div class="card"><h2>Marriage ${ibtn("i-marriage3")}</h2>${itxt("i-marriage3", `Unmarried. A match binds a great house to yours: a dowry, a house that won't march on you, and kin who come when you call the banners. ${s.crown && s.crown.house === "caddoc" && !s.crown.vacant ? "The royal house has a child to marry, too, and that road leads to the throne." : ""}`)}${bit(() => `<button class="btn center" data-a="matchopen"><b>Look for a match</b><span>${I.matches.length} offer${I.matches.length === 1 ? "" : "s"} this year</span></button>`)}${BL.sworn(s).length ? bit(() => `<button class="btn center" data-a="arrangeopen"><b>Arrange a match for a lord</b><span>${BL.matchCost(s)} gold</span></button>`) : ""}</div>`;
  const ally = p.house ? s.realm.houses[p.house] : null;
  const clm = p.house && BL.claimIn(s, p.house), hw = p.gone && BL.homeWhy(s, p);   // v7.10.0
  return `<div class="card"${p.gone ? ' data-lead="1"' : ""}><h2>${esc(p.name)} <span class="pill">${p.sex === "f" ? "Wife" : "Husband"}</span>${p.royal ? ' <span class="pill gold">Royal blood</span>' : ""}${p.knows ? ' <span class="pill hollow">Knows</span>' : ""}${p.held ? ' <span class="pill bad">Held</span>' : ""}${p.gone ? ' <span class="pill warn">Gone home</span>' : ""}</h2>${p.held && BL.heldBy ? bit(() => `<p class="small" style="margin:0 0 4px;color:var(--bad)">${esc(BL.heldBy(s, p))}. See Your people held, under Shadows.</p>`) : ""}
    ${bit(() => `<p class="small muted" style="margin:0 0 6px">${p.house ? `Of House ${esc(C.HOUSES[p.house].name)}${ally && ally.war ? ", at war with you" : `, your allies (opinion ${Math.round(ally.op)})`}.` : p.rel ? esc(cap1(p.rel)) + "." : ""} ${(() => { const y = Math.floor((s.turn - p.since) / 4); return y < 1 ? "Newly married." : `Married ${y} year${y === 1 ? "" : "s"}.`; })()} ${BL.buildText ? esc(BL.buildText(p)) + ". " : ""}Skill ${p.skill}.${clm ? ` ${bit(() => `<button class="chip" data-a="lore" data-h="${p.house}" data-tab="line">${esc(cap1(BL.linePlace(clm.i)))}</button>`)}` : ""}</p>`)}
    <div class="barrow"><span>Bond</span><b>${Math.round(p.bond)} / 100</b></div>${bar(p.bond, 100, "#d8ac3c")}${zealP(s, p)}
    ${bit(() => `<p style="margin:6px 0">${traitPills(spTraits(p), C.SPOUSE_TRAITS)}</p>`)}
    ${p.gone ? bit(() => `<button class="btn" data-a="askhome" ${hw ? "disabled" : ""}><b>Write, and ask ${p.sex === "f" ? "her" : "him"} to come home</b><span>${esc(hw || `${Math.round(BL.homeOdds(s, p) * 100)}%. Once a year.`)}</span></button>`) : `<label class="lab">What ${p.sex === "f" ? "she" : "he"} looks after</label><div class="seg">${Object.keys(C.SPOUSE_FOCUS).map(f => bit(() => `<button data-a="sfocus" data-v="${f}" class="${p.focus === f ? "on" : ""}">${esc(C.SPOUSE_FOCUS[f].name)}</button>`)).join("")}</div>${bit(() => `<p class="tiny dim">${esc(C.SPOUSE_FOCUS[p.focus].desc)}${p.royal ? ` If ${esc(s.crown.heir)} dies before the king, the crown passes through ${esc(nm1(p.name))} to you.` : ""}</p>`)}`}
    <div class="row">${bit(() => `<button class="btn center" data-a="sheet" data-s="jewels" ${BL.absent(p) ? "disabled" : ""}><b>A gift</b><span>${BL.absent(p) ? "Once they are home" : p.gift > s.turn - 4 ? "Given this year" : "Jewellery, from 80 gold"}</span></button>`)}${BL.sworn(s).length ? bit(() => `<button class="btn center" data-a="arrangeopen"><b>Match a lord</b><span>${BL.matchCost(s)} gold</span></button>`) : ""}</div>${tellBtn(s, "sp")}</div>`;
}
function sheetMatch(s) {
  const I = s.intr, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!I.matches.length) BL.refreshMatches(s);
  // v2.8.22 (polish; five offers made a 1,900px pop-up): the intro behind (i), each offer in four lines, the button on one line
  const first = m => nm1(m.name), dup = n => I.matches.filter(x => first(x) === n).length > 1;
  return `<h2>A match ${ibtn("i-match")}</h2><p class="muted small" style="margin:0 0 6px">Great houses need opinion ${BL.matchNeed(s)}+ of you at your rank; a bride-price closes a small gap.</p>${itxt("i-match", "Your spouse's hidden nature shows with time, or to the Mind. A lord's daughter binds that lord to you, but your other lords think it beneath you.")}
  ${I.matches.map(m => { const x = BL.matchInfo(s, m), nm = dup(first(m)) ? m.name : first(m); return `<div class="co"${m.royal ? ' style="border-color:#6d5a2a"' : ""}><div class="top"><b>${esc(m.name)}</b><span class="pill${m.royal ? " gold" : ""}">${m.royal ? "Royal" : m.house ? "House " + esc(C.HOUSES[m.house].name) : "Your vassal's"}</span></div>
    <p class="small muted" style="margin:2px 0 6px">${esc(cap1(m.rel || ""))}, ${m.age}. Dowry ${fmt(m.dowry)} gold.${m.house && !m.royal ? ` ${fmt(BL.houseMen(s, m.house))} swords. ${bwd(s, "h:" + m.house)}.` : ""}${m.royal ? " A claim to the throne through the royal line." : ""} ${traitPills(spTraits(m), C.SPOUSE_TRAITS)}</p>
    ${x.ok ? `<button class="btn center primary" data-a="marry" data-id="${m.id}" ${x.price > s.gold ? "disabled" : ""}><b>Marry ${esc(nm)}${x.price ? ` · ${fmt(x.price)} gold` : ""}</b></button>` : `<p class="small" style="color:var(--warn);margin:0">Not yet: ${esc(x.why)}.</p>`}</div>`; }).join("") || `<p class="muted">No offers this year.</p>`}${close}`;
}
// v7.10.0 (Renzio): land or a castle for somebody, from their own page. ref: cap: lt: vet: wall: (BL.householdKnights)
const placesFor = (s, ref) => { if (!s.realm || s.title < 4 || !s.court) return null; const g = BL.householdKnights(s).find(x => x.id === ref), key = ref.replace(/^lt:/, "L").replace(/^vet:/, "v"); if (!g) return null;
  const land = BL.grantables(s), cast = key === ref ? [] : BL.direct(s).filter(id => !BL.isFallen(s, id) && BL.castellanOptions(s, id).some(o => o.key === key)); return land.length || cast.length ? { g, key, land, cast } : null; };
const placeBtn = (s, ref, chip) => { const P = placesFor(s, ref); return !P ? "" : chip ? `<button class="chip" data-a="landfor" data-r="${esc(ref)}">${P.cast.length ? "Land or castellan" : "Give land"}</button>` : `<button class="btn" data-a="landfor" data-r="${esc(ref)}"><b>Give them land</b><span>They leave the Pillars, and hold it as your lord.</span></button>`; };
function sheetLandFor(s) {
  const P = placesFor(s, V.landRef || ""), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!P) return `<h2>Land</h2><p class="small muted">You've nothing to give them now.</p>${back}`;
  const row = (id, a, x, t) => `<button class="btn" data-a="${a}" data-id="${id}" ${x}><b>${esc(HNm(id))}</b><span>${esc(t)}</span></button>`;
  const land = P.land.map(id => row(id, "landpick", `data-who="${esc(P.g.id)}"`, `${fmt(BL.steadyRent(s, id))} gold a season · ${fmt(s.realm.hold[id].levy)} levies`)), cast = P.cast.map(id => { const c = s.realm.hold[id].cast; return row(id, "landcast", `data-k="${esc(P.key)}"`, c ? `In place of ${c.name}, command ${c.skill}` : "Nobody holds it for you"); });
  return `<h2>${esc(P.g.p.name)}</h2><p class="small muted" style="margin:0 0 6px">${esc(P.g.post)}. Command ${P.g.p.skill || 1}.</p>${P.land.length && P.cast.length ? "" : `<h3 class="sub">${land.length ? "Make a lord of" : "Make castellan of"}</h3>`}${ptabs("landfor", [["land", "Make a lord of", more("landl", land), land.length], ["cast", "Make castellan of", more("landc", cast), cast.length]].filter(g => g[3]))}${back}`;
}
function sheetArrange(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`, T = BL.arrangeTargets(s), I = s.intr;
  if (!V.arrLord) V.arrLord = BL.sworn(s)[0];
  return `<h2>Arrange a match ${ibtn("i-arr")}</h2><p class="muted small" style="margin:0 0 6px">Marry a sworn lord's heir into a great house. ${BL.matchCost(s)} gold.</p>${itxt("i-arr", "The lord's opinion +12 (an ambitious one may settle), the house +8. Once every two years per lord.")}
  ${ptabs("arr", [["lord", "1 · Your lord", `${more("arr", BL.sworn(s).map(id => { const L = s.realm.hold[id].lord; return `<button class="btn${V.arrLord === id ? " primary" : ""}" data-a="arrlord" data-id="${id}" ${I.matched[id] > s.turn - 8 ? "disabled" : ""}><b>${esc(L.name)}</b><span>${esc(HNm(id))} · ${bwd(s, "l:" + id)}</span></button>`; }))}
`, null], ["house", `2 · Into${V.arrLord && s.realm.hold[V.arrLord] && s.realm.hold[V.arrLord].lord ? ` (for ${nm1(s.realm.hold[V.arrLord].lord.name)})` : ""}`, T.map(h => `<button class="btn" data-a="arrange" data-h="${h}" ${s.gold < BL.matchCost(s) || !V.arrLord ? "disabled" : ""}><b>House ${esc(C.HOUSES[h].name)}</b><span>${bwd(s, "h:" + h)}</span></button>`).join(""), null]], { always: true })}${close}`;
}
// v1.8.23: your people in someone else's cells, and the ways home
function captiveRoutes(s,c) {
  const key=`h:${c.house}:${c.id}`, offers=BL.exchangeOffers(s,c.id);
  const row=type=>{
    const m=C.MISSIONS[type], cost=BL.missionCost(s,type,key);
    const crew=BL.missionTargets(s,type).some(t=>t.key===key) ? BL.operatives(s,type) : [];
    const best=Math.max(0,...crew.map(o=>BL.missionOdds(s,type,o.ref,key)||0));
    const risk=type==="storm" ? (s.realm.houses[c.house]?.war?"Loud":"Risks war") : "Covert";
    return `<button class="btn" data-a="heldmis" data-t="${type}" data-k="${key}" ${crew.length?"":"disabled"}>
      <b>${type==="storm"?"Storm the cells":"Quiet rescue"} · ${fmt(cost)} gold</b>
      <span>${crew.length?`${risk} · ${m.left} season${m.left===1?"":"s"} · best solo ${Math.round(best*100)}%`:type==="storm"?"No Pillar free":"No one free"}</span></button>`;
  };
  const active=(s.intr?.missions||[]).filter(m=>m.key===key&&["rescue","storm"].includes(m.type));
  return active.map(m=>`<p class="small" style="color:var(--gold)">${esc(m.who)} is coming · ${m.left} season${m.left===1?"":"s"} left.</p>`).join("")+
    (offers.length?`<details class="fold"><summary>Exchange prisoners · ${offers.length}</summary><p class="small">Their ransom covers up to the asking price. No surplus is paid. ${s.realm.houses[c.house].war?"The war continues. For four seasons, empty both houses’ cells for a quarter off peace.":"The treaty status stays the same."}</p>
    ${offers.map(o=>`<button class="btn" data-a="exchange" data-id="${c.id}" data-pid="${o.id}" ${s.gold<o.cost?"disabled":""}><b>Free ${esc(o.name)}${o.cost?` + ${fmt(o.cost)} gold`:""}</b><span>Bring ${esc(c.name)} home now · forgo ${fmt(o.value)} gold in ransom</span></button>`).join("")}</details>`:"")+
    row("rescue")+row("storm");
}
function heldCard(s) {
  const L = (s.held||[]).filter(c=>BL.canRecover(s,c)); if (!L.length || !BL.heldWho) return "";
  const keep = id => (C.HOLDINGS[id] || {}).name || id;
  return `<div class="card"><h2>Your people held <span class="pill bad">${L.length}</span> ${ibtn("i-held")}</h2>${itxt("i-held", "Pay the ransom or trade someone from the captor’s house. A small, quick agent can slip inside. A Pillar can storm the cells at the risk of war. Taking the keep frees your people too. Peace sends most of them home in time. Each failed try makes the next one harder.")}
    ${L.map(c => { const cost = BL.ransomCost(s, c), W = s.realm.houses[c.house];
      const kind = c.kind === "cap" ? "Captain" : c.kind === "wall" ? "Of the Pillars" : c.kind === "spouse" ? (c.sex === "f" ? "Your wife" : "Your husband") : (c.sex === "f" ? "Your daughter" : "Your son");
      return `<div class="co"><div class="top"><b>${esc(c.name)}</b><span class="pill">${esc(kind)}</span></div><p class="small muted" style="margin:2px 0 6px">Held by House ${esc(C.HOUSES[c.house].name)} at ${esc(keep(c.at))}, ${s.turn === c.since ? "taken this season" : `${s.turn - c.since} season${s.turn - c.since === 1 ? "" : "s"}`}${W && W.war ? ", at war with you" : ""}.${c.hard ? " They're watching for another try." : ""}</p>
        <div class="row" style="flex-wrap:wrap"><button class="btn center" data-a="ransom" data-id="${c.id}" ${s.gold < cost ? "disabled" : ""}><b>Ransom</b><span>${fmt(cost)} gold</span></button><button class="btn center" data-a="keep" data-id="${c.at}"><b>View keep</b><span>${esc(keep(c.at))}</span></button></div>${captiveRoutes(s,c)}</div>`; }).join("")}</div>`;
}
function agentsCard(s) {
  const I = s.intr; if (!I || s.title < 4) return "";
  const where = a => a.away ? `<span class="pill">On a mission</span>` : a.planted ? `<span class="pill hollow">In ${a.planted === "church" ? "the Church" : "House " + esc(C.HOUSES[a.planted].name)}</span>` : I.watch === "ag:" + a.id ? `<span class="pill gold">Watching the household</span>` : `<span class="pill good">Ready</span>`;
  const ag = I.agents.map(a => fold("ag-" + a.id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(a.name)}</b> <span class="small muted">${esc(C.AGENT_KINDS[a.kind].name)} · skill ${a.skill}</span></span>${where(a)}</span>`,
    `<p class="small muted" style="margin:0 0 6px">${esc(cap1(a.cover))} to the world. ${BL.buildText ? esc(BL.buildText(a)) + (["slight", "lean"].includes(BL.buildOf(a)) ? " (easy to miss: sharper watching the household)" : "") + ". " : ""}${a.done} mission${a.done === 1 ? "" : "s"} done. ${fmt(BL.agentWage(s, a))} gold a season. Loyalty ${a.loyalKnown ? (a.loyal >= 65 ? "high" : a.loyal >= 45 ? "fair" : "low") : "unknown"}.</p>
    ${!a.away && !a.planted ? `<button class="btn" data-a="darkmis" data-ref="ag:${a.id}"><b>Send on a mission</b></button>` : ""}<div class="row">${!a.away && !a.planted ? `<button class="btn center" data-a="guard" data-ref="${I.watch === "ag:" + a.id ? "" : "ag:" + a.id}"><b>${I.watch === "ag:" + a.id ? "Stop watching" : "Watch the household"}</b><span>Catch knives and moles early</span></button>` : ""}${a.planted ? `<button class="btn center" data-a="recall" data-h="${a.planted}"><b>Bring home</b></button>` : ""}<button class="btn center" data-a="adismiss" data-id="${a.id}" ${a.away ? "disabled" : ""}><b>Pay off</b></button></div>`, "row-fold")).join("");
  const mis = I.missions.map(m => `<p class="small" style="margin:3px 0"><b>${esc(m.who)}</b> <span class="muted">${esc(C.MISSIONS[m.type].name.toLowerCase())}: ${esc(m.tname)}, back in ${m.left} season${m.left === 1 ? "" : "s"}.</span></p>`).join("");
  const net = Object.keys(I.net).map(h => `<div class="hrow small" style="margin:4px 0"><span class="grow">${h === "church" ? "The Church" : "House " + esc(C.HOUSES[h].name)}${I.net[h].double ? " (a turned spy)" : ""}${h !== "church" ? ` <span class="dim">· ${fmt(BL.houseMen(s, h))} swords, ${bwd(s, "h:" + h)}${s.realm.houses[h].war ? ", at war" : ""}</span>` : ' <span class="dim">· reports about you go missing</span>'}</span></div>`).join("");
  const secH = Object.keys(I.secrets).filter(h => I.secrets[h] > 0 && C.HOUSES[h]);
  const sec = secH.length ? `<p class="tiny dim" style="margin:8px 0 4px">Use a secret on a house: they turn friendly and won't march on you for two years (at war, they may make peace).</p><div class="row" style="flex-wrap:wrap;gap:6px">${secH.map(h => `<button class="chip" data-a="secret" data-h="${h}">${esc(C.HOUSES[h].name)} · ${I.secrets[h]}${s.realm.houses[h].war ? " · at war" : ""}</button>`).join("")}</div>` : "";
  const log = I.log.slice(0, 5);
  return `<div class="card"><h2>Agents and missions <span class="pill">${I.agents.length}/${BL.agentCap(s)}</span></h2><p class="tiny dim" style="margin:0 0 6px">${BL.agentWages(s) > 0 ? `${fmt(BL.agentWages(s))} gold a season in wages. ` : ""}${s.court && s.court.seats.spymaster ? "" : "A spymaster runs more, and better."}</p>
    ${mis ? `<label class="lab">Away</label>${mis}` : ""}
    <div class="row"><button class="btn center" data-a="agentsopen"><b>Hire an agent</b></button><button class="btn center primary" data-a="misopen"><b>Send on a mission</b></button></div>
    ${ag}
    ${net || sec ? `<label class="lab">Your network</label>${net}${sec}` : `<p class="tiny dim" style="margin:8px 0 0">No standing network yet. Plant an agent in a house (or in the Church) and they stay there: what that house plans, its secrets, and better odds for every mission against it.</p>`}
    ${I.moles.length && s.court && s.court.seats.spymaster && BL.seatWork(s, "spymaster") >= 6 ? `<p class="small" style="color:var(--warn);margin:6px 0 0">Your spymaster thinks someone in your household is writing to another house.</p>` : ""}
    ${log.length ? fold("intlog", "What your agents did lately", log.map(t => `<p class="small" style="margin:3px 0">${esc(t)}</p>`).join("")) : ""}</div>`;
}
function sheetAgents(s) {
  const I = s.intr, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!I.recruits.length) BL.refreshRecruits(s);
  return `<h2>Hire an agent</h2><p class="muted small">You can keep ${BL.agentCap(s)}. Spies watch, scout, plant and steal; blades sabotage, kill and watch your household for knives; envoys talk. Loyalty is hidden: a disloyal agent who's caught talks.</p>
  ${I.recruits.map(a => `<div class="co"><div class="top"><b>${esc(a.name)}</b><span class="pill">${esc(C.AGENT_KINDS[a.kind].name)} · ${a.skill}</span></div><p class="small muted" style="margin:2px 0 6px">${esc(cap1(a.cover))}. ${esc(C.AGENT_KINDS[a.kind].desc)} ${fmt(BL.agentWage(s, a))} gold a season.</p><button class="btn center" data-a="hireag" data-id="${a.id}" ${I.agents.length >= BL.agentCap(s) ? "disabled" : ""}><b>Hire ${esc(nm1(a.name))}</b>${I.agents.length >= BL.agentCap(s) ? `<span>${BL.agentCap(s)} is as many as you can run.${s.court && s.court.seats.spymaster ? "" : " A spymaster could run more."}</span>` : ""}</button></div>`).join("") || `<p class="muted">No one this year.</p>`}${close}`;
}
// v1.8.40 (Renzio): the Pale Envoy's shadows, and how much rope he gets
function shadowCard(s) {
  const n = BL.shadowCount ? BL.shadowCount(s) : 0; if (!n) return "";
  const free = BL.shadowsFree(s).length, mode = BL.shadowMode(s);
  return `<div class="co" data-shadows="${n}"><div class="top"><b>${BL.envoyGone(s) ? "The shadows" : "The Envoy's shadows"} ${ibtn("i-shadows")}</b><span class="pill hollow">${free} of ${n} free</span></div>${itxt("i-shadows", "Dead things that move in the dark: one at necromancy C, up to four at S. They spy, scout, burn, steal and kill for mana, not gold, and they're never caught and never talk. They can't talk, bribe, plant or turn a lord, and they can't cross holy ground. A failure, or any kill, leaves signs of magic: suspicion. On a free hand " + (BL.envoyGone(s) ? "they go by themselves, for nothing, and you hear after. A third of it is still for the one who sent the Envoy" : "the Envoy sends them himself and pays the mana, and you hear after. A third of his errands are his master's") + ", and your own lords aren't safe from them.")}
    <div class="seg" role="group" aria-label="The shadows"><button data-a="shmode" data-v="command" class="${mode === "command" ? "on" : ""}">On your command</button><button data-a="shmode" data-v="free" class="${mode === "free" ? "on" : ""}">Free hand</button></div></div>`;
}
// v2.8.21 (Renzio: "How come the others have cost then?"): a dead agent or a shadow pays mana, so its jobs show mana, not the living agents' gold
function misPrice(s, M, key) {
  const w = M.who || "", dead = C.MISSIONS[M.type].dead, ref = w || (dead ? (BL.operatives(s, M.type)[0] || {}).ref || "" : "");
  if (ref.startsWith("sh:")) return `${BL.shadowMana(s, M.type, key)} mana`;
  if (ref.startsWith("ud:") || dead) { const hl = BL.deadHaul(s, M.type, key); return `${BL.deadMana(s, M.type, key, ref)} mana${hl ? ` · brings ${hl}` : ""}`; }
  return `${fmt(BL.missionCost(s, M.type, key))} gold`;
}
/* v7.10.1 (Renzio): a killing. Who can go, quietly or loudly, and what it costs in gold or mana; whoever's out or resting, in grey; and a plain warning
   before anybody goes in your colours */
function nightList(s, M, t, O, cost, escHtml, close) {
  const back = V.misHere ? close : `<button class="btn center" data-a="misset" data-k="key" data-v=""><b>Back</b></button>`, L = O.map(o => ({ o, p: BL.missionOdds(s, M.type, o.ref, M.key, M.esc || undefined), loud: BL.missionLoud(M.type, o.ref) })).sort((a, b) => b.p - a.p);
  const ask = M.loud && L.find(x => x.o.ref === M.loud);
  if (ask) { const w = BL.missionWho(s, ask.o.ref) || {}, him = w.sex === "f" ? "her" : "him", he = w.sex === "f" ? "she" : "he", h = t.house, W = h && s.realm.houses[h];
    return `<h2>Send ${esc(nm1(w.name || ask.o.name))}?</h2><p>${cap1(he)}'ll go by the sword, in your colours. ${!W ? "Your other lords will know who sent " + him + "." : W.war ? `House ${esc(C.HOUSES[h].name)} will know who sent ${him}.` : BL.isAlly(s, h) ? `House ${esc(C.HOUSES[h].name)} will know who sent ${him}${/^k:/.test(M.key) ? `, and <b style="color:var(--bad)">that's all the proof they need</b>. It can end in a trial, or a war` : ", and it's your ally"}.` : `If ${he} does it, or ${he}'s cornered, <b style="color:var(--bad)">it's war with House ${esc(C.HOUSES[h].name)}</b>.`}</p><button class="btn" data-a="misgo" data-ref="${ask.o.ref}"><b>Send ${him} anyway · ${Math.round(ask.p * 100)}%</b><span>${fmt(cost)} gold</span></button><button class="btn center" data-a="misset" data-k="loud" data-v=""><b>Somebody quieter</b></button>`; }
  const row = ({ o, p, loud }) => { const mana = BL.misMana(s, M.type, M.key, o), m = /^(.*?) \((.*)\)$/.exec(o.name) || [0, o.name, ""], b = !mana && BL.buildOf && BL.missionWho(s, o.ref);
    return `<button class="btn${o.shadow || o.dead ? " hollow" : ""}" data-a="${loud ? "misset" : "misgo"}" ${loud ? `data-k="loud" data-v="${o.ref}"` : `data-ref="${esc(o.ref)}"`} ${(mana ? s.hero.mana < mana : s.gold < cost) ? "disabled" : ""}><b>${esc(m[1])} · ${Math.round(p * 100)}%</b><span>${mana ? `${mana} mana` : `${fmt(cost)} gold`}${m[2] ? ` · ${esc(m[2])}` : ""}${b && ["slight", "lean", "huge"].includes(BL.buildOf(b)) ? ` · ${esc(C.BUILDS[BL.buildOf(b)].name.toLowerCase())}` : ""}</span></button>`; };
  const Q = L.filter(x => !x.loud).sort((a, b) => M.esc ? (a.o.dead || a.o.shadow ? 1 : 0) - (b.o.dead || b.o.shadow ? 1 : 0) : 0), D = L.filter(x => x.loud), N = M.who ? [] : BL.deadNotNow(s, M.type), grey = N.map(o => { const m = /^(.*?) \((.*)\)$/.exec(o.name) || [0, o.name, ""]; return `<button class="btn" disabled><b>${esc(m[1])}</b><span>${esc(o.why)}</span></button>`; }), dark = BL.shadowCount(s) || BL.deadAgents(s).length;
  // the best of each kind first, then the rest of them folded away
  const kind = x => x.o.shadow ? "s" : x.o.dead ? (/\((.*?)[,)]/.exec(x.o.name) || [])[1] : "l", K = new Set(), top = Q.filter(x => !K.has(kind(x)) && K.add(kind(x))), rest = Q.filter(x => !top.includes(x)), list = (key, a, b) => a.map(row).join("") + (b.length === 1 ? row(b[0]) : b.length ? fold(key, `${b.length} more`, b.map(row).join(""), "row-fold") : "");
  return `<h2>${esc(C.MISSIONS[M.type].name)} ${ibtn("i-night")}</h2><p class="muted small">${esc(t.name)}.${dark && BL.warded(s, M.key) ? ` <span class="pill warn">Blessed doors</span>` : ""}</p>${itxt("i-night", `Quietly, a caught man may talk. Loudly, everybody knows.${dark ? " The dead and the shadows never talk, but what they leave looks like magic: more suspicion, and blessed doors for ${C.WARD_FOR / 4} years, which only stop the dead." : ""}`)}${escHtml}
  ${Q.length ? `<label class="lab">Quietly</label>${list("nightq", top, rest)}` : ""}${grey.length > 3 ? fold("nightn", `<span class="small dim">${grey.length} of your dead can't go yet</span>`, grey.join(""), "row-fold") : grey.join("")}${D.length ? `<label class="lab">Loudly, in your colours</label>${list("nightl", D.slice(0, 2), D.slice(2))}` : ""}${back}`;
}
function sheetMission(s) {
  const M = V.mis || (V.mis = {}), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const whoO = M.who ? BL.missionWho(s, M.who) : null;
  if (!M.type) return `<h2>${whoO ? `Send ${esc(whoO.name)}` : "Send on a mission"}</h2><p class="muted small">Missions take one or two seasons and cost gold up front. If it goes wrong, ${whoO ? "they" : "your agent"} may be caught${whoO ? "" : ", and may talk"}.</p>${more("mis", Object.keys(C.MISSIONS).filter(k => (!BL.missionShown || BL.missionShown(s, k)) && (C.MISSIONS[k].tgt !== "held" || (s.held || []).length) && (!C.MISSIONS[k].dead || BL.operatives(s, k).length) && (!M.who || BL.operatives(s, k).some(o => o.ref === M.who))).map(k => { const T = BL.missionTargets(s, k), O = BL.operatives(s, k).filter(o => !M.who || o.ref === M.who); return [T.length && O.length ? 0 : 1, `<button class="btn" data-a="misset" data-k="type" data-v="${k}" ${T.length && O.length ? "" : "disabled"}><b>${esc(C.MISSIONS[k].name)}</b><span>${esc(C.MISSIONS[k].desc)}${!T.length ? " (No targets.)" : !O.length ? " (No one free to send.)" : ""}</span></button>`]; }).reduce((acc, x) => (acc[x[0]].push(x[1]), acc), [[], []]).map((L, i) => i ? (L.length ? fold("mis-no", `<span class="small dim">${L.length} you can't send now</span>`, L.join(""), "row-fold") : "") : L).reduce((a, b) => a.concat(b), []).filter(x => typeof x === "string" && x.startsWith("<button")))}${(() => { const n = Object.keys(C.MISSIONS).filter(k => (!BL.missionShown || BL.missionShown(s, k)) && (C.MISSIONS[k].tgt !== "held" || (s.held || []).length) && (!C.MISSIONS[k].dead || BL.operatives(s, k).length) && (!M.who || BL.operatives(s, k).some(o => o.ref === M.who))).filter(k => !(BL.missionTargets(s, k).length && BL.operatives(s, k).filter(o => !M.who || o.ref === M.who).length)); return n.length ? fold("mis-no", `<span class="small dim">${n.length} you can't send now</span>`, n.map(k => `<button class="btn" disabled><b>${esc(C.MISSIONS[k].name)}</b><span>${esc(C.MISSIONS[k].desc)} ${!BL.missionTargets(s, k).length ? "(No targets.)" : "(No one free to send.)"}</span></button>`).join(""), "row-fold") : ""; })()}${close}`;   // v2.8.29: what you can't send now folds away   // v2.0.2: what you can send first; past six fold
  const T = BL.missionTargets(s, M.type);
  if (!M.key) return `<h2>${esc(C.MISSIONS[M.type].name)}</h2><p class="muted small">${esc(C.MISSIONS[M.type].desc)}</p>${T.map(t => `<button class="btn" data-a="misset" data-k="key" data-v="${esc(t.key)}"><b>${esc(t.name)}</b><span>${misPrice(s, M, t.key)}${t.house && t.house !== "church" && s.intr.net[t.house] ? " · your network is there" : ""}${M.type === "assassinate" && BL.warded(s, t.key) && BL.shadowCount(s) ? " · blessed doors" : ""}</span></button>`).join("")}<button class="btn center" data-a="misset" data-k="type" data-v=""><b>Back</b></button>`;
  const t = T.find(x => x.key === M.key), cost = BL.missionCost(s, M.type, M.key);
  // v1.8.22: a Pillar can ride with them as escort
  const ES = BL.escorts ? BL.escorts(s, M.type, M.who || null) : []; if (M.esc && !ES.some(w => w.id === +M.esc)) M.esc = null;
  const O = BL.operatives(s, M.type).filter(o => (!M.esc || o.ref !== "wall:" + M.esc) && (!M.who || o.ref === M.who));
  const escHtml = ES.length ? `<label class="lab">A Pillar rides with them ${ibtn("i-escort")}</label>${itxt("i-escort", `An escort makes the work surer, and if yours is caught, the Pillar may cut them free (but the house sees a Pillar's colours). The Pillar is away from their post while gone. Two Pillars on a Pillar's job hit harder still.${BL.shadowCount(s) || BL.deadAgents(s).length ? " Shadows and the dead go alone." : ""}`)}<div class="seg names" style="flex-wrap:wrap"><button data-a="misset" data-k="esc" data-v="" class="${!M.esc ? "on" : ""}">None</button>${ES.map(w => `<button data-a="misset" data-k="esc" data-v="${w.id}" class="${+M.esc === w.id ? "on" : ""}">${esc(BL.given(w.name))} · ${C.RANKS[w.sword]}</button>`).join("")}</div>` : "";
  if (M.type === "assassinate" && t) return nightList(s, M, t, O, cost, escHtml, close);
  return `<h2>${esc(C.MISSIONS[M.type].name)}</h2><p class="muted small">${esc(t ? t.name : "")}. ${C.MISSIONS[M.type].dead || /^(ud|sh):/.test(M.who || "") ? misPrice(s, M, M.key) : `${fmt(cost)} gold`}${!M.who && O.some(o => o.shadow) ? `, or ${BL.shadowMana(s, M.type, M.key)} mana for a shadow` : ""}${!M.who && !C.MISSIONS[M.type].dead && O.some(o => o.dead) ? ", or a little mana for your dead" : ""}. Who goes?</p>${escHtml}${O.map(o => { const p = BL.missionOdds(s, M.type, o.ref, M.key, M.esc || undefined); return `<button class="btn" data-a="misgo" data-ref="${o.ref}" ${(o.shadow || o.dead ? s.hero.mana < BL.misMana(s, M.type, M.key, o) : s.gold < cost) ? "disabled" : ""}><b>${esc(o.name)} · ${Math.round(p * 100)}%</b><span>${o.shadow || o.dead ? `${BL.misMana(s, M.type, M.key, o)} mana. ` : ""}${esc(o.desc)}${BL.buildOf && BL.missionWho && C.MISSIONS[M.type].kind !== "envoy" && BL.missionWho(s, o.ref) ? ` · ${esc(C.BUILDS[BL.buildOf(BL.missionWho(s, o.ref))].name)}` : ""}</span></button>`; }).join("")}${V.misHere ? close : `<button class="btn center" data-a="misset" data-k="key" data-v=""><b>Back</b></button>`}`;
}
/* v2.3.1 (2.0 plan, phase 4; Renzio's pick): the Envoy's master, the King Beneath, and the door your dead are building (envoy.js) */
function arcCard(s) {
  const R = BL.arc && BL.arc(s); if (!R || R.b < 3) return "";
  const d = BL.doorOf(s), side = { open: "You swore to open it for him.", shut: "You swore to keep it shut.", wait: "You haven't given him an answer." }[R.side] || "";
  const env = R.envoy === "yours" ? " The Envoy stands with your house." : R.envoy === "his" ? ` The Envoy went back to his master${R.owed ? ", owing you" : ""}.` : "";
  return `<div class="card night" data-arc="${R.b}"><h2>${esc(cap1(C.KING_BENEATH))}</h2><p class="small muted" style="margin:0 0 6px">The Pale Envoy's master, lord of the realm under the grey. Your dead are a stair to his door. ${esc(side)}${esc(env)}</p><div class="barrow"><span>The door</span><b>${d}%</b></div>${bar(d, 100, "#8c7cf0")}<p class="tiny dim" style="margin:6px 0 0">It opens with every dead you keep in Thalmere and every sovereign raised: twice as fast if you swore to open it, half as fast (and slowly closing) if you keep it shut.</p></div>`;
}
/* v2.3.0 (2.0 plan, phase 4): the witchfinder order. Who hunts you now, how close they are, their apprentice, and those before */
function wfCard(s) {
  const W = s.wf; if (!W || (!W.on && !(W.hist || []).length)) return "";
  const S = BL.wfSteps(s), dots = W.on ? [0, 1, 2].map(i => `<span class="pill ${i < W.step ? (i === 2 ? "bad" : "warn") : ""}">${["Questions", "A close call", "At your door"][i]}</span>`).join(" ") : "";
  const ends = { killed: "killed on a dark road", recalled: "recalled in disgrace", paid: "went home satisfied", recalled_quiet: "recalled, nothing found" };
  const past = (W.hist || []).slice().reverse().map(h => `<p class="tiny dim" style="margin:2px 0">${esc(h.name)}: ${esc(ends[h.end] || h.end)}, year ${h.year}.</p>`);
  return `<div class="card" data-wf="${W.on ? W.step : "off"}"><h2>The witchfinder</h2>${W.on ? `<p class="small" style="margin:0 0 6px"><b>${esc(W.name)}</b> of ${esc(C.WF_ORDER)}, the ${BL.wfOrd(W.n)} to hunt your house.${W.mem ? " Remembers your house: comes sooner." : ""}</p><div class="row" style="flex-wrap:wrap;gap:4px">${dots}</div><p class="tiny dim" style="margin:6px 0 0">Next step at suspicion ${W.step < 3 ? S[W.step] : 100}${W.step >= 3 ? " (the trial)" : ""}. The apprentice: ${esc(W.next ? W.next.name : "none")}, taking notes.</p>` : `<p class="small muted" style="margin:0">No one is hunting you this year. ${W.next ? `${esc(W.next.name)} will come in time.` : ""}</p>`}${past.length ? fold("wfpast", `Before them (${past.length})`, past.join("")) : ""}</div>`;
}
/* v2.1.1 (2.0 plan: one Errands board): every way to send someone (missions, adventurers, your lords) and everyone who's out, in one pop-up */
function errandsAway(s) {
  const I = s.intr, R = s.realm, out = [], sea = n => `back in ${n} season${n === 1 ? "" : "s"}`;
  if (I) for (const m of I.missions) out.push({ who: m.who, what: `${C.MISSIONS[m.type].name.toLowerCase()}: ${m.tname}`, when: sea(m.left), k: "mission" });
  if (I) for (const j of I.jobs) { const a = I.advs.find(x => x.id === j.adv); out.push({ who: a ? cap1(a.name) : "Adventurers", what: j.name.replace(/^The /, "the "), when: sea(j.left), k: "adv" }); }
  if (R && R.campaigns) for (const c of R.campaigns) { const L = R.hold[c.lord] && R.hold[c.lord].lord, t = c.target;
    const what = t.kind === "trouble" ? `against trouble at ${HNm(t.id)}` : t.kind === "threat" ? `to break the siege of ${HNm(t.id)}` : `to take ${HNm(t.id)}`;
    out.push({ who: L ? L.name + ((c.with || []).length ? ` and ${c.with.length} more` : "") : "A sworn lord", what, when: c.stage === "siege" ? "at the siege" : "on the march", k: "lord" }); }
  return out;
}
function errandsSend(s) {
  const I = s.intr, R = s.realm, rows = [];
  if (I && s.title >= 4) { const free = I.agents.filter(a => !a.away && !a.planted).length, sh = BL.shadowCount ? BL.shadowCount(s) : 0, pil = s.court ? s.court.wall.filter(w => !w.away && !w.held).length : 0;
    rows.push(`<button class="btn" data-a="misopen"><b>A mission</b><span>Spy, steal, sabotage, kill or talk. ${[`${free} agent${free === 1 ? "" : "s"} free`, sh ? `${BL.shadowsFree(s).length} of ${sh} shadows` : "", pil ? `${pil} Pillar${pil === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ")}.</span></button>`); }
  if (R && s.title >= 4) { const lords = BL.sworn(s).filter(id => !BL.inField(s, id) && R.hold[id].lord.op >= 25), T = BL.campaignTargets(s);
    if (lords.length) rows.push(`<button class="btn" data-a="sendopen"><b>A sworn lord</b><span>With their own levies, against ${T.length ? `${T.length} target${T.length === 1 ? "" : "s"}` : "no target yet"}. ${lords.length} free and willing. Doesn't use your season.</span></button>`); }
  if (I && s.title >= 2) for (const a of I.advs.filter(a => !a.busy))
    rows.push(`<button class="btn" data-a="advopen" data-id="${a.id}"><b>${esc(cap1(a.name))}</b><span>Adventurers: ${plural(a.size, "blade")}, skill ${a.skill}, best at ${esc(C.ADV_SPECS[a.spec])}. ${a.friend ? "Your friends." : `${fmt(a.fee)} gold.`}</span></button>`);
  return rows;
}
function errandsCard(s) {
  const away = errandsAway(s), can = errandsSend(s); if (!away.length && !can.length) return "";
  return `<div class="card" data-errands="1"><h2>Errands <span class="pill">${away.length} away</span></h2><p class="tiny dim" style="margin:0 0 6px">Missions, adventurers and your lords' campaigns: who you can send, and who's out.</p>${away.slice(0, 3).map(x => `<p class="small" style="margin:3px 0"><b>${esc(x.who)}</b> <span class="muted">${esc(x.what)}, ${esc(x.when)}.</span></p>`).join("")}<button class="btn primary center" data-a="sheet" data-s="errands"><b>The Errands board</b><span>${can.length} way${can.length === 1 ? "" : "s"} to send someone${away.length > 3 ? ` · ${away.length - 3} more away` : ""}</span></button></div>`;
}
function sheetErrands(s) {
  const away = errandsAway(s), can = errandsSend(s), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const pAway = away.length ? more("errAway", away.map(x => `<p class="small" style="margin:4px 0"><b>${esc(x.who)}</b> <span class="muted">${esc(x.what)}, ${esc(x.when)}.</span></p>`)) : `<p class="small muted">No one is out.</p>`;
  return `<h2>Errands</h2><p class="muted small" style="margin:0 0 6px">Who goes: an agent, shadow or Pillar, a sworn lord, or adventurers. Riding with adventurers yourself is a Venture.</p>
    ${ptabs("errands", [["send", "Send someone", can.length ? can.join("") : `<p class="small muted">No one free to send.</p>`, can.length], ["away", "Away", pAway, away.length]], { first: "send", always: 1 })}${close}`;
}
function advCard(s) {
  const I = s.intr; if (!I || s.title < 2 || !I.advs.length) return "";
  return `<div class="card"><h2>Adventurers ${ibtn("i-adventurers4")}</h2>${itxt("i-adventurers4", `Companies that go where armies don't: lairs, ruins, the Wilds. Hire them, or ride with them yourself (your season's action) for better odds. They see whatever you do down there.`)}
  ${I.advs.map(a => { const j = a.busy && I.jobs.find(x => x.id === a.busy); return `<div class="co"><div class="top"><b>${esc(cap1(a.name))}</b><span class="pill${a.friend ? " hollow" : ""}">${a.friend ? "Your friends" : j ? "Away" : `${fmt(a.fee)} gold`}</span></div><p class="small muted" style="margin:2px 0 6px">${plural(a.size, "blade")}, skill ${a.skill}, best at ${esc(C.ADV_SPECS[a.spec])}.${a.fame ? ` ${a.fame} job${a.fame === 1 ? "" : "s"} done well.` : ""}${j ? ` Gone to ${esc(j.name.replace(/^The /, "the "))}, back in ${j.left} season${j.left === 1 ? "" : "s"}.` : ""}${a.saw && !a.friend ? " They've seen what you are." : ""}</p>${j ? "" : `<button class="btn center" data-a="advopen" data-id="${a.id}"><b>Hire them</b></button>`}</div>`; }).join("")}</div>`;
}
function sheetAdv(s) {
  const a = s.intr.advs.find(x => x.id === V.advId), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!a) return close;
  const T = BL.advTargets(s).filter(t => !s.intr.jobs.some(j => j.key === t.key));
  return `<h2>${esc(cap1(a.name))}</h2><p class="muted small">${plural(a.size, "blade")}, skill ${a.skill}, best at ${esc(C.ADV_SPECS[a.spec])}. ${fmt(a.fee)} gold up front. Dead adventurers are your problem only if you raise them.</p>
  ${T.map(t => `<button class="btn" data-a="advhire" data-k="${esc(t.key)}" ${s.gold < a.fee ? "disabled" : ""}><b>${esc(t.name)} · ${chW(BL.advOdds(s, a, t.key) * 100)}</b><span>${esc(t.desc)} ${t.left} season${t.left === 1 ? "" : "s"}.</span></button>`).join("") || `<p class="muted">Nowhere to send them. Rumours of lairs come with time.</p>`}${close}`;
}
function pickAdventure(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, I = s.intr;
  const T = BL.advTargets(s).filter(t => !I.jobs.some(j => j.key === t.key)), A = I.advs.filter(a => !a.busy);
  const pct = (a, t) => Math.round(BL.advOdds(s, a, t.key, true) * 100);
  const intro = `<h2>Ride with adventurers</h2><p class="muted small">Half their fee, and your season. Better odds, and the loot is yours. If it goes bad down there, you can call your dead, and they'll see it.</p>`;
  if (!A.length) return intro + `<p class="small muted">Every company is out on a job.</p>${close}`;
  const t = V.advKey && T.find(x => x.key === V.advKey);
  if (t) return `<h2>${esc(t.name)}</h2><p class="muted small">${esc(t.desc || "")} ${t.left > 1 ? "A long road, but you'll be back by the season's end with them." : "One season."}</p><label class="lab">Who rides with you</label>
    ${A.slice().sort((x, y) => pct(y, t) - pct(x, t)).map(a => `<button class="btn" data-a="go" data-id="adventure" data-adv="${a.id}" data-o="${esc(t.key)}" ${s.gold < Math.round(a.fee / 2) ? "disabled" : ""}><b>${esc(cap1(a.name))} · ${chW(pct(a, t))}</b><span>${plural(a.size, "blade")}, skill ${a.skill}, best at ${esc(C.ADV_SPECS[a.spec])}. ${fmt(Math.round(a.fee / 2))} gold.${a.spec === t.spec ? " Their kind of job." : ""}</span></button>`).join("")}
    <button class="btn center" data-a="advkey" data-k=""><b>Back</b></button>`;
  const areas = ADV_AREAS.map(([k, n, f]) => [k, n, T.filter(f)]).filter(x => x[2].length), cur = areas.find(x => x[0] === V.advArea) || areas[0];
  if (!cur) return intro + `<p class="small muted">Nowhere to go right now. Hunting a beast or finding a ruin opens more.</p>${close}`;
  return intro + `<div class="seg" style="margin:8px 0">${areas.map(([k, n, L]) => `<button data-a="advarea" data-v="${k}" class="${k === cur[0] ? "on" : ""}">${esc(n)} (${L.length})</button>`).join("")}</div>
    ${cur[2].map(x => { const best = A.slice().sort((p, q) => pct(q, x) - pct(p, x))[0]; return `<button class="btn" data-a="advkey" data-k="${esc(x.key)}"><b>${esc(x.name)} · up to ${chW(pct(best, x), 1)}</b><span>Best with ${esc(cap1(best.name))}. ${x.left > 1 ? "A long road." : "One season."}</span></button>`; }).join("")}${close}`;
}
function mindCard(s) {
  const r = BL.mindRank(s); if (r < 0) return "";
  const h = s.hero, raw = C.MIND_XP.filter(x => h.mind >= x).length - 1, next = C.MIND_XP[raw + 1];
  return `<div class="card"><h2>The Mind <span class="pill hollow">${R[r]}</span></h2>
    <div class="barrow"><span>${next ? `To ${R[raw + 1]}` : "Mastered (for now)"}</span><b>${next ? `${fmt(h.mind - C.MIND_XP[raw])} / ${fmt(next - C.MIND_XP[raw])}` : fmt(h.mind)}</b></div>${bar(h.mind - C.MIND_XP[raw], next ? next - C.MIND_XP[raw] : 1, "#5fa8c9")}
    ${raw > r ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Ready for ${R[raw]} rank, but your lore only allows ${R[r]}.</p>${BL.actions(s).some(a => a.id === "seek" && a.ok) ? `<button class="btn" data-a="act" data-id="seek"><b>Seek lore</b><span>What's holding the next rank back.</span></button>` : ""}` : ""}
    ${mindPupLine(s)}
    ${fold("mindpowers", "Powers", C.MIND.map((m, i) => `<p class="small" style="margin:4px 0;${i > r ? "opacity:.45" : ""}"><b>${m.rank} ${esc(m.name)}</b>${i <= r && BL.mast && BL.mast(s, "mind", i) ? ` <span class="pill good">mastered +${BL.mast(s, "mind", i)}</span>` : ""} <span class="muted">${m.passive ? "Always on." : `${BL.mindCost ? BL.mindCost(s, i) : m.mana} mana.`} ${esc(m.desc)}</span></p>`).join("") + `<p class="tiny dim" style="margin:6px 0 0">Strong-willed people may feel you there: they'll like you less, and it adds suspicion (more once the inquisitors are near).</p>`)}
    <button class="btn center hollow" data-a="mindopen"><b>Use the Mind</b></button></div>`;
}
// v1.8.3 (Renzio): puppets at a glance on the Mind card, and what happens to them if you die today
function mindPupLine(s) {
  const P = BL.puppets ? BL.puppets(s) : []; if (!P.length) return "";
  const H = BL.heir ? BL.heir(s) : null, heirMind = H && s.hero.mind >= 0 && H.edu === "arts";
  return `<p class="small" style="margin:8px 0 0">Puppets: <b>${P.length}</b> · next Domination ${BL.domCost(s)} mana</p><p class="tiny dim" style="margin:2px 0 0">${heirMind ? `If you died today, ${esc(H.name)} has the Mind: they'd have two years to renew each one.` : `If you died today, all ${P.length} would wake and remember${H ? ` (${esc(H.name)} doesn't have the Mind)` : ""}.`}</p>`;
}
function gwLine(t) {
  const D = t.dom; if (!D) return "";
  return `<p class="tiny" style="margin:2px 0 4px;color:${D.ready ? "var(--good,#74c487)" : "var(--soft,#bdb6c6)"}">${D.ready ? `Ready for Domination.` : D.n >= D.need && D.cellWait ? `Groundwork done · ${D.cellWait} more season${D.cellWait > 1 ? "s" : ""} in your cells` : `Groundwork ${D.n}/${D.need} · next: ${esc(C.MIND[D.next].name)}${D.today ? " (next season)" : ""}`}</p>`;
}
function sheetMind(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`, T = BL.mindTargets(s).filter(t => t.powers.length), cost = p => BL.mindCost ? BL.mindCost(s, p) : C.MIND[p].mana;
  const P = BL.puppets ? BL.puppets(s) : [], R0 = s.realm;
  const pups = P.length ? `<label class="lab" style="margin-top:4px">Your puppets <span class="dim">(tap to release or prepare)</span></label>${P.map(id => { const L = R0.hold[id].lord; return `<button class="orowbtn opup" data-a="pupopen" data-id="${id}"><span class="grow"><span class="olab" style="margin:0 0 2px">${esc(L.domKind === "head" ? `Head of House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}` : L.domKind === "foe" ? C.HOUSES[s.realm.hold[id].liege] ? `Still sworn to House ${C.HOUSES[s.realm.hold[id].liege].name}, as far as anybody knows.` : `Taken from House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}` : "Sworn to you")}</span><b>${esc(L.name)}</b> <span class="small muted">of ${esc(HNm(id))}${L.renewBy != null ? ` · <span style="color:var(--warn)">renew within ${plural(Math.max(0, L.renewBy - s.turn), "season")}</span>` : ""}</span></span><span class="dim">›</span></button>`; }).join("")}` : "";
  const forget = BL.mindRank(s) >= 5 ? (() => { const why = BL.canForget(s); return `<button class="btn hollow" data-a="forget" ${why ? "disabled" : ""}><b>${esc(C.MIND[5].name)}</b><span>${esc(why || `${C.MIND[5].mana} mana. Once a generation: suspicion to nothing.`)}</span></button>`; })() : "";
  return `<h2>The Mind ${ibtn("i-mind")}</h2>${V.mindLast ? `<div class="co" style="border-color:#4b4285"><p class="small" style="margin:0">${esc(V.mindLast)}</p></div>` : ""}<p class="muted small" style="margin:0 0 6px">Mana ${Math.round(s.hero.mana)}. Pick someone for their powers.</p>${itxt("i-mind", `The chance they feel it is shown on each.${BL.mindRank(s) >= 0 && T.some(t => t.dom) ? ` Domination needs groundwork first: ${esc([0, 1, 2].map(i => C.MIND[i].name).join(" → "))}, one touch a season.` : ""}`)}${forget}
  ${(() => { const card = t => `<div class="co"><div class="top"><b>${esc(t.name)}</b><span class="pill" style="flex:none">${Math.round(BL.mindChance(s, t.will) * 100)}% to feel it</span></div>${t.note ? `<p class="small muted" style="margin:2px 0 4px">${esc(t.note)}</p>` : ""}${gwLine(t)}<div class="row">${t.powers.map(p => `<button class="btn center${t.dom && p === 3 && !t.dom.ready ? " dim" : ""}" data-a="mind" data-k="${esc(t.key)}" data-p="${p}" ${s.hero.mana < cost(p) ? "disabled" : ""}><b>${esc(C.MIND[p].name)}</b><span>${cost(p)} mana${p === 3 && t.dom && t.dom.ready ? " · 10% likelier to be felt" : ""}${t.dom && p === t.dom.next && !t.dom.ready && !t.dom.today && t.dom.n < t.dom.need ? " · groundwork" : ""}</span></button>`).join("")}</div></div>`;
    // v1.8.34: pages by who they are
    const grp = t => /^lord:/.test(t.key) ? "lords" : /^foe:/.test(t.key) ? "foes" : /^pr:/.test(t.key) ? "cells" : "court";
    // v1.8.34: a list of names first; tap one for their powers
    const one = V.mindT && T.find(t => t.key === V.mindT);
    if (one) return card(one) + `<button class="btn center" data-a="mindt" data-k=""><b>← Everyone</b></button>`;
    const can = t => (P => P.length > 2 && P.every((p, i) => p === i) ? `up to ${C.MIND[P[P.length - 1]].name}` : P.map(p => C.MIND[p].name).join(", "))(t.powers), row = t => `<button class="btn" data-a="mindt" data-k="${esc(t.key)}"><b>${esc(t.name)}</b><span>${Math.round(BL.mindChance(s, t.will) * 100)}% to feel it · ${can(t)}${t.dom ? (t.dom.ready ? " · ready to dominate" : t.dom.n ? ` · groundwork ${t.dom.n}/${t.dom.need}` : "") : ""}</span></button>`;
    const pg = (k, n) => { const L = T.filter(t => grp(t) === k); return [k, n, more("mind-" + k, L.map(row), 6), L.length]; };   // v2.8.24: six, then "N more" (interface rule 4)   // v2.8.24: six, then "N more" (interface rule 4)
    return ptabs("mind", [P.length ? ["pups", "Puppets", pups, P.length] : null, pg("court", "Court"), pg("lords", "Yours"), pg("foes", "Theirs"), pg("cells", "Cells")], { empty: `<p class="muted">No one your Mind can reach right now.</p>` }); })()}${close}`;
}
// v1.8.3 (Renzio): one puppet: what waking him would do, and the ways to let him go
function sheetPuppet(s) {
  const id = V.pupId, r = s.realm && s.realm.hold[id], L = r && r.lord, back = `<div class="row" style="margin-top:14px"><button class="btn center" data-a="mindopen"><b>← The Mind</b></button><button class="btn center" data-a="close"><b>Close</b></button></div>`;
  if (!L || !L.dominated) return `<h2>Gone</h2><p class="small muted">They're not yours any more.</p>${back}`;
  const qt = r.liege !== "you" && C.HOUSES[r.liege] ? C.HOUSES[r.liege].name : "", P = BL.wakePreview(s, id), rk = BL.mindRank(s), g = !!V.pupGentle, ok = (h, o) => BL.releaseOk(s, h, o);
  const kind = L.domKind === "head" ? `Head of House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}: the whole house knelt with ${L.sex === "f" ? "her" : "him"}.` : L.domKind === "foe" ? C.HOUSES[s.realm.hold[id].liege] ? `Still sworn to House ${C.HOUSES[s.realm.hold[id].liege].name}, as far as anybody knows.` : `Taken from House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}.` : "Sworn to you before.";
  const renew = L.renewBy != null ? `<button class="btn primary" data-a="mind" data-k="pup:${id}" data-p="0" ${s.hero.mana < C.MIND[0].mana ? "disabled" : ""}><b>Renew ${esc(L.name.split(" ")[1] || L.name)}</b><span>${C.MIND[0].mana} mana. Your parent's chains, your hand. Wakes after ${Math.max(0, L.renewBy - s.turn)} more seasons if you don't.</span></button>` : "";
  const ord = (o, t, d) => { const why = ok(g ? "gentle" : "let", o); return `<button class="btn" data-a="pupfree" data-o="${o}" ${why ? "disabled" : ""}><b>${t}</b><span>${esc(why || d)}</span></button>`; };
  return `<div class="tiny dim">Your puppet</div><h2>${esc(L.name)} <span class="small muted">of ${esc(HNm(id))}</span></h2><p class="small muted" style="margin:0 0 6px">${esc(kind)} Loyal while you hold ${L.sex === "f" ? "her" : "him"}. Nothing to keep up.</p>${renew}
  <dl class="kv"><dt>Wake gently</dt><dd>Opinion ${P.gentle.op}: ${esc(P.gentle.t)}. ${L.sex === "f" ? "She" : "He"} won't know.</dd><dt>Just let go</dt><dd>Opinion ${P.let.op}: ${esc(P.let.t)}. 1 in 3 remembers: then ${esc(P.let.rem)}.</dd></dl>
  <button class="btn" data-a="pupwarm" ${L.warmT === s.turn || rk < 2 || s.hero.mana < 12 ? "disabled" : ""}><b>Plant warmth first</b><span>${rk < 2 ? "Needs the Mind at C." : L.warmT === s.turn ? "Once a season." : "Suggestion, 12 mana: opinion after waking +10."}</span></button>
  <label class="lab" style="margin-top:8px">Let ${L.sex === "f" ? "her" : "him"} go</label>
  <div class="row"><button class="btn center" data-a="pupfree" data-h="gentle" ${ok("gentle") ? "disabled" : ""}><b>Wake gently</b><span>${esc(ok("gentle") || "12 mana")}</span></button><button class="btn center" data-a="pupfree" data-h="let"><b>Just let go</b><span>Free</span></button></div>
  <label class="lab" style="margin-top:8px">A last order <span class="dim">(B rank), then ${g ? "wake gently" : "let go"}</span></label>
  <div class="seg"><button data-a="pupg" data-v="0" class="${g ? "" : "on"}">Let go</button><button data-a="pupg" data-v="1" class="${g ? "on" : ""}">Wake gently (+12 mana)</button></div>
  ${ord("keep", "Step down", `${HNm(id)} becomes yours to rule or grant. ${L.sex === "f" ? "Her" : "His"} child becomes a claimant.${qt ? ` House ${qt} −20.` : ""}`)}${qt ? "" : ord("ward", "Send me your heir", "A ward at your table keeps the family honest.")}${ord("rent", "A year's rents", `About ${fmt(Math.round((BL.holdingGold ? BL.holdingGold(s, id) : 40) * 4))} gold.`)}${back}`;
}
// v3.0.6 (Renzio OK'd): a brother or sister folds open to marry them off, grant them a keep or knight them
function sibRow(s, x) {
  const K = s.court, pil = K && K.wall.some(w => w.sibId === x.id), cand = K && (K.wallC || []).some(w => w.sibId === x.id);
  const st = x.landed ? `lord of ${esc(HNm(x.landed))}` : x.out && x.married ? `married into ${x.married.house && C.HOUSES[x.married.house] ? `House ${esc(C.HOUSES[x.married.house].name)}` : esc(x.married.name)}` : pil ? "of your Pillars" : x.spouse ? `married to ${esc(x.spouse.name)}` : x.resent >= 40 ? "resentful" : "at court";
  if (x.landed || x.out || pil || s.title < 4) return bit(() => `<p class="small" style="margin:3px 0"><b>${esc(x.name)}</b> <span class="muted">${st}</span></p>`);
  const G = BL.grantables ? BL.grantables(s).slice(0, 4) : [];
  const grant = G.length ? `<label class="lab">Grant ${x.sex === "f" ? "her" : "him"} a keep</label><p class="tiny dim" style="margin:0 0 4px">A cadet branch of your house: loyal, and grateful.</p>${G.map(id => bit(() => `<button class="chip" data-a="sibgrant" data-id="${id}" data-who="sib:${x.id}" style="margin:0 6px 6px 0">${esc(HNm(id))}</button>`)).join("")}` : "";
  const kn = K && !x.knighted && !cand && BL.kidAge(s, x) >= 16 ? bit(() => `<button class="btn" data-a="sibknight" data-id="${x.id}"><b>Knight ${x.sex === "f" ? "her" : "him"}</b><span>A candidate for your Pillars: kin swear at once.</span></button>`) : cand ? `<p class="tiny dim" style="margin:4px 0">Knighted: among your Pillars' candidates.</p>` : "";
  return fold("sib-" + x.id, `<span class="small"><b>${esc(x.name)}</b> <span class="muted">${st}</span></span>`, `${wedBlock(s, x, false)}${grant}${kn}`);
}
// v3.1.0 (Renzio: "Raise your heir by hand")
function handBlock(s, k) {
  if (!C.HAND) return ""; const a = BL.kidAge(s, k); if (a < 6 || a >= C.ADULT || k.ward || k.out) return "";
  const why = BL.canKidHand(s, k), K = Object.keys(C.HAND).filter(x => !C.HAND[x].secret || s.origin);
  return `<label class="lab">Raise ${k.sex === "f" ? "her" : "him"} yourself <span class="dim">(1 action)</span></label>${why && !/^No actions|^You spent/.test(why) ? "" : `<div class="row" style="flex-wrap:wrap">${K.map(x => { const H = C.HAND[x], n = (k.hand && k.hand[x]) || 0; return bit(() => `<button class="btn center${H.secret ? " hollow" : ""}" data-a="kidhand" data-id="${k.id}" data-k="${x}" ${why ? "disabled" : ""} style="flex:1 1 45%"><b>${esc(H.name)}</b><span>${esc(why || H.desc)}${n ? ` · ${n} of 4` : ""}</span></button>`); }).join("")}</div>`}`;
}
// v5.5.0: one of the dead who has a name, at a child's door
function doorBlock(s, k) {
  if (!BL.doorDeadPick || !s.origin || k.out || k.ward) return ""; const at = BL.doorDeadFor(s, k), f = k.name.split(" ")[0]; if (at) return `<div class="co" style="margin-top:10px"><p class="small" style="margin:0 0 6px"><b>${esc(at.split(",")[0])}</b> stands at ${esc(f)}'s door.</p><button class="btn center" data-a="doordead" data-id="${k.id}" data-n=""><b>Send ${/^(Dame|Lady) /.test(at) ? "her" : "him"} down</b></button></div>`;
  const L = BL.kidAge(s, k) >= C.ADULT ? [] : BL.doorDeadPick(s); if (!L.length) return ""; return fold("door-" + k.id, `<b>Somebody at ${k.sex === "f" ? "her" : "his"} door</b> <span class="muted">one of the dead</span>`, `<p class="tiny dim" style="margin:0 0 6px">The first assassin who comes for ${esc(f)} meets them instead. ${s.crown && s.crown.revealed ? "" : "Servants notice: +2 suspicion a year. "}Children ask questions. One child at a time; the dead one still marches when you call.</p>${L.slice(0, 8).map(u => `<button class="chip" data-a="doordead" data-id="${k.id}" data-n="${esc(u.name)}" style="margin:0 6px 6px 0;padding:10px 12px">${esc(u.name.split(",")[0])}</button>`).join("")}`, "row-fold");
}
// v3.1.0 (Renzio: "Betrothals"): promise a young child to a house
function betrothBlock(s, k) {
  if (!BL.canBetroth) return "";
  if (k.betrothed) return `${bit(() => `<p class="small" style="margin:4px 0">Promised to <b>${esc(k.betrothed.name)}</b> of House ${esc(C.HOUSES[k.betrothed.h] ? C.HOUSES[k.betrothed.h].name : "?")}: the wedding when they're both eighteen.</p>`)}${bit(() => `<button class="btn" data-a="betbreak" data-id="${k.id}"><b>Break the betrothal</b><span>An insult: -35 with them, +3 infamy, and a proud house may march.</span></button>`)}`;
  const why = BL.canBetroth(s, k); if (why && !/^Too young|^Grown|^Not free/.test(why)) return bit(() => `<p class="tiny dim" style="margin:4px 0">${esc(why)}</p>`); if (why) return "";
  const H = BL.betrothHouses(s, k); if (!H.length) return "";
  return `<label class="lab">Promise ${k.sex === "f" ? "her" : "him"} to a house</label><p class="tiny dim" style="margin:0 0 4px">Kin from now (+12); the wedding when they're both eighteen. Breaking it is an insult.</p>${H.map(h => bit(() => `<button class="chip" data-a="betroth" data-id="${k.id}" data-h="${h}" style="margin:0 6px 6px 0">${esc(C.HOUSES[h].name)} · ${Math.round(s.realm.houses[h].op)}</button>`)).join("")}`;
}
// v3.1.0 (Renzio: "Wardens of the realm"): as King, a Warden for each quarter
function wardensCard(s) {
  if (!(s.title >= 6 && s.crown && s.crown.house === "you") || !C.REALM_QUARTERS) return "";
  const named = Object.keys(C.REALM_QUARTERS).filter(q => BL.greatWarden(s, q)).length, rows = Object.keys(C.REALM_QUARTERS).map(q => { const Q = C.REALM_QUARTERS[q], id = BL.greatWarden(s, q), L = id && s.realm.hold[id] && s.realm.hold[id].lord, n = BL.greatCands(s, q).length;
    return `<div class="hrow small" style="margin:4px 0"><span class="grow"><b>${esc(Q.name.replace(/^the /, "The "))}</b> <span class="muted">${L ? `${esc(L.name)} of ${esc(HNm(id))}` : n ? "no Warden" : "no lord of yours there"}</span></span>${n ? `<button class="chip" data-a="gwopen" data-q="${q}">${L ? "Change" : "Name one"}</button>` : ""}</div>`; }).join("");
  return `<div class="card" data-empty="1"><h2>Wardens of the realm <span class="pill">${named} of ${Object.keys(C.REALM_QUARTERS).length}</span> ${ibtn("i-gwardens")}</h2>${itxt("i-gwardens", "A Warden answers for a quarter of the realm: puts down trouble there and rides to break a siege of your keeps, without your orders. The one you name is honoured (+25); the other lords there feel passed over (-8). Stripping a Warden costs you with every lord.")}${rows}</div>`;
}
function sheetGreatWarden(s) {
  const q = V.gq, Q = C.REALM_QUARTERS[q], close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!Q) return close;
  const cur = BL.greatWarden(s, q);
  return `<h2>Warden of ${esc(Q.name)}</h2><p class="small muted" style="margin:0 0 8px">${esc(Q.provs.map(p => C.PROVINCES[p].name.replace(/^the /, "The ")).join(", "))}.</p>${BL.greatCands(s, q).slice(0, 8).map(id => { const L = s.realm.hold[id].lord;
    return `<button class="btn" data-a="gwname" data-q="${q}" data-id="${id}" ${id === cur ? "disabled" : ""}><b>${esc(L.name)}</b><span>${esc(HNm(id))} · ${fmt(s.realm.hold[id].levy)} levies · ${bwd(s, "l:" + id)}${L.traits.includes("ambitious") ? " · ambitious" : ""}${id === cur ? " · Warden now" : ""}</span></button>`; }).join("")}
    ${cur ? `<button class="btn" data-a="gwrevoke" data-q="${q}"><b>Strip the Warden</b><span>-35 with them; every lord takes note.</span></button>` : ""}${close}`;
}
/* v1.4.3 (Renzio): marrying off your children */
function wedBlock(s, k, isH) {
  if (!BL.kidMatches) return "";
  if (k.out && k.married) return bit(() => `<p class="small" style="margin:0 0 6px">Married to <b>${esc(k.married.name)}</b>${k.married.house ? ` of House ${esc(C.HOUSES[k.married.house].name)}` : ""}. Lives with them now, outside your line.</p>`);
  if (k.spouse) return bit(() => `<p class="small" style="margin:0 0 6px">Married to <b>${esc(k.spouse.name)}</b>${k.spouse.house ? ` of House ${esc(C.HOUSES[k.spouse.house].name)}` : ""}, who lives in your hall.${isH ? ` ${esc(inheritance(s,k))}<br>If ${esc(k.name.split(" ")[0])} inherits, ${esc(k.spouse.name.split(" ")[0])} rules beside ${k.sex === "f" ? "her" : "him"}.` : ""}</p>`);
  const M = BL.kidMatches(s, k); if (!M.length) return "";
  const way = BL.kidWay(s, k), first = k.name.split(" ")[0];
  return `<label class="lab">Matches for ${esc(first)}</label>
    ${isH ? `<p class="tiny dim" style="margin:0 0 4px">Your heir marries in: the spouse joins your house.</p>` : `<div class="seg" style="margin-bottom:6px">${bit(() => `<button data-a="kidway" data-id="${k.id}" data-v="out" class="${way === "out" ? "on" : ""}">Marry out</button>`)}${bit(() => `<button data-a="kidway" data-id="${k.id}" data-v="in" class="${way === "in" ? "on" : ""}">Marry in</button>`)}</div>
    ${bit(() => `<p class="tiny dim" style="margin:0 0 4px">${way === "out" ? `${esc(first)} joins their house and takes its name; you pay the dowry; ${k.sex === "f" ? "she" : "he"} leaves your line of succession.` : "The spouse joins your house and brings a dowry."}</p>`)}`}
    ${M.map(m => { const I = BL.kidMatchInfo(s, k, m), ask = V.wedAsk === `${k.id}:${m.id}`;
      return bit(() => `<button class="btn" data-a="kidwed" data-id="${k.id}" data-m="${m.id}" ${I.ok && s.gold >= I.cost ? "" : "disabled"}><b>${ask ? "Tap again to agree the match" : esc(m.name)}</b><span>${esc(m.rel || "")}, ${m.age}. ${I.ok ? `${I.cost ? `Dowry −${fmt(I.cost)} gold` : I.gain ? `Dowry +${fmt(I.gain)} gold` : "No dowry"}${m.house ? `. House ${esc(C.HOUSES[m.house].name)} becomes kin` : m.lord ? ". Binds that lord to you" : ""}.` : esc(I.why)}</span></button>`); }).join("")}`;
}
function inheritance(s, k) {
  const p = BL.bequest(s, k);
  return [p.regent ? "Regent · " + p.regent : "Of age", s.origin ? p.knows ? "Knows the secret · the Hollow holds " + p.cap + (p.lost ? " for them: " + p.lost + " of your dead won’t fit" : " for them, and none are lost") : "Doesn't know the secret · all " + p.lost + " of your dead go" + (BL.theFirst(s) ? ", and " + BL.firstGiven(BL.theFirst(s)) : "") : ""].filter(Boolean).join(" · ");
}
function heirLine(s, k, short, young) {
  return bit(() => { const P = BL.inheritPreview(s, k), R = C.RANKS; return `<p class="tiny" style="margin:0 0 6px">${young ? "Under a regent. Grown: " : ""}${short ? "" : `If ${esc(k.name.split(" ")[0])} took over today: `}<b>${short ? "Sword" : "sword"} ${R[xpRank(P.sword, C.SWORD_XP)]}</b> · generalship ${xpRank(P.gen, C.GEN_XP) + 1}${P.necro ? ` · necromancy ${R[xpRank(P.necro, C.ART_XP)]}` : ""}${short ? "" : `<span class="dim">. Some of your skill passes in the blood; teachers and training add the rest.</span>`}</p>`; });
}
function stepDownRow(s) {
  if (!BL.canStepDown) return ""; const why = BL.canStepDown(s), k = BL.heir(s); if (!k) return "";
  return `<div class="row" style="margin-top:6px"><button class="btn center" data-a="stepdown" ${why ? "disabled" : ""}><b>${V.stepAsk ? `Tap again: ${esc(k.name.split(" ")[0])} rules from today` : "Step down"}</b><span>${why ? esc(why) : esc(inheritance(s,k))}</span></button></div>`;
}
function familyCard(s) {
  const D = s.dyn; if (!D) return "";
  const kids = BL.kids(s), heir = BL.heir(s), named = D.heir && BL.kidById(s, D.heir), lawH = BL.lawHeir(s);
  const sp = BL.spouse && BL.spouse(s);
  // v2.6.2 (Renzio: "a button like try to make children, or I'll have 20 by the end of a life")
  const past = sp && !sp.dead && /past having|too old now|seven is/.test(BL.childOdds(s).why || "") ? BL.childOdds(s).why : "";
  const tryRow = past ? bit(() => `<p class="small dim" style="margin:0 0 6px">No more children: ${esc(past)}.</p>`) : sp && !sp.dead && (sp.gone || sp.held || s.hero.lich) ? bit(() => `<p class="small dim" style="margin:0 0 6px">No children for now: ${esc(BL.childOdds(s).why)}.</p>`) : sp && !sp.dead ? `<div class="hrow small" style="margin:0 0 6px"><span class="grow">Trying for children with ${esc(sp.name.split(" ")[0])} <span class="dim">${D.noKids ? "· no more for now" : (() => { const O = BL.childOdds(s); if (!O.p) return `· ${esc(O.why)}`; const yrs = 1 + 1 / (4 * O.p); return `· ${O.soon ? "a baby this past year; " : ""}about one every ${yrs < 1.5 ? "year or so" : `${Math.round(yrs * 2) / 2} years`}${O.low ? " (your bond is low: half as likely)" : ""}`; })()}</span></span>${bit(() => `<button class="chip${D.noKids ? "" : " on"}" data-a="trykids">${D.noKids ? "Off" : "On"}</button>`)}</div>` : "";
  const kin5 = BL.keptKin(s), keptRows = kin5.length ? `<label class="lab">Raised in your hall</label>${kin5.map(c => bit(() => `<button class="btn" data-a="keptopen" data-h="${c.h}" data-n="${esc(c.name)}"><b>${esc(c.name)} · ${BL.ageNow(s, c.born)}</b><span>${esc(BL.keptLine(s, c))}. ${esc(BL.keptHeart(c))}</span></button>`)).join("")}` : "";   // v5.2.1
  if (!kids.length && !(D.sibs || []).some(x => x.alive) && !D.wards.length && !D.regent && !kin5.length) return sp || s.title < 4 ? `<div class="card"><h2>Your family</h2>${tryRow}${bit(() => `<p class="small muted" style="margin:0">${sp ? `No children yet. With ${esc(sp.name)}, they'll come.` : "No children. When you marry, they'll come, and one of them will carry the line on when you die."}${s.hero.lich ? " Not any more: the dead don't have children." : ""}</p>`)}</div>` : "";
  const rows = kids.map(k => { const a = BL.kidAge(s, k), isH = heir === k, T = BL.tutors(s, k), canEdu = a >= 6 && a < 16 && !k.ward;
    const pills = `${isH ? ` <span class="pill gold">${named === k ? "Your heir" : "Heir by law"}</span>` : ""}${k.held ? ' <span class="pill bad">Held</span>' : ""}${k.out ? ' <span class="pill">' + (k.nm ? k.nm.has ? "Has " + esc(HNm(k.nm.id)) : "The next " + esc(k.nm.sur) : "Married out") + '</span>' : k.spouse ? ' <span class="pill good">Married</span>' : ""}${k.knows ? ' <span class="pill hollow">Knows</span>' : ""}${k.ward ? ` <span class="pill">${k.hostage ? "Hostage," : "Ward of"} ${esc(C.HOUSES[k.ward].name)}</span>` : ""}${k.resent >= 40 ? ' <span class="pill bad">Resentful</span>' : ""}`;
    return fold("kid-" + k.id, `<span class="hrow" style="width:100%">${(b => b ? bannerSVG(b, 20) : "")(k.f && BL.kidArms(s, k.f))}<span class="grow"><b>${esc(kidFull(s, k))}</b><br><span class="small muted">${kidLine(s, k)}</span></span>${pills}</span>`,
      `${k.apprenticeship?bit(() => `<p class="ledger-note">${esc(k.apprenticeship.date)} · ${esc(HNm(k.apprenticeship.id))} · ${esc(k.apprenticeship.teacher)}</p>`):""}
      ${k.nm ? bit(() => `<p class="small" style="margin:0 0 6px">${esc(BL.nameLine(s, k))}</p>`) : ""}${canEdu && !k.out ? `<label class="lab">Taught${k.edu ? ` · ${esc(C.EDU[k.edu].name)}, by ${esc((T.find(t => t.id === k.tutor) || { name: "no one" }).name.split(",")[0])}` : ""}</label><div class="seg">${Object.keys(C.EDU).filter(e => e !== "arts" || s.origin).map(e => bit(() => `<button data-a="eduopen" data-id="${k.id}" data-v="${e}" class="${k.edu === e ? "on" : ""}">${esc(C.EDU[e].name)}</button>`)).join("")}</div>` : a < 6 ? `<p class="tiny dim" style="margin:0">Lessons start at six.</p>` : ""}
      ${k.held && BL.heldBy ? bit(() => `<p class="small" style="margin:0 0 4px;color:var(--bad)">${esc(BL.heldBy(s, k))}. See Your people held, under Shadows.</p>`) : ""}${isH && BL.inheritPreview ? heirLine(s, k) : ""}${D.harc && D.harc.kid === k.id && D.harc.step ? bit(() => `<p class="small muted" style="margin:0 0 4px">Grew up against ${esc(D.harc.rival.name)}: ${D.harc.tone >= 15 ? "friends for life" : D.harc.tone <= -15 ? "enemies" : "rivals, and they respect it"}.</p>`) : ""}${bit(() => `<p class="small muted" style="margin:0 0 4px">${k.traits.length ? traitPills(k.traits, C.TRAITS) : "No marked traits yet."}${k.blood ? ' <span class="pill hollow" title="The dead and the dreaming come easier to them.">Old blood</span>' : ""}${k.touched ? ' <span class="pill">Touched by death</span>' : ""}</p>`)}
      ${a >= 6 ? bit(() => `<p class="tiny dim" style="margin:0 0 4px">${a >= 16 ? "" : "Shaping up: "}${a >= 12 && k.build && BL.buildText ? (a >= 16 ? esc(BL.buildText(k)) : esc(C.BUILDS[k.build].name)) + ". " : ""}might ${Math.round(k.pot.might)}, agility ${Math.round(k.pot.agility)}, arcana ${Math.round(k.pot.arcana)}, will ${Math.round(k.pot.will)}, presence ${Math.round(k.pot.presence)}, cunning ${Math.round(k.pot.cunning)}. Love for you ${Math.round(k.love)}.</p>`) : ""}
      ${bit(() => handBlock(s, k))}${bit(() => doorBlock(s, k))}${bit(() => wedBlock(s, k, isH))}${bit(() => betrothBlock(s, k))}
      <div class="row">${k.out ? "" : !isH || !named ? bit(() => `<button class="btn center" data-a="nameheir" data-id="${k.id}" ${D.namedAt > s.turn - 4 ? "disabled" : ""}><b>Name as heir</b></button>`) : ""}${s.origin && !k.knows && a >= 12 ? bit(() => `<button class="btn center hollow" data-a="tell" data-id="${k.id}"><b>Tell the secret</b></button>`) : ""}${a >= 7 && a < 16 && !k.ward && s.title >= 4 ? bit(() => `<button class="btn center" data-a="fosteropen" data-id="${k.id}"><b>Send as a ward</b></button>`) : ""}${k.ward ? bit(() => `<button class="btn center" data-a="recallward" data-id="${k.id}"><b>Bring home</b></button>`) : ""}</div>`, "row-fold"); }).join("");
  const sibs = (D.sibs || []).filter(x => x.alive);
  const law = s.realm && s.realm.laws ? C.LAWS.succession.opts[s.realm.laws.succession || "eldest"].name.toLowerCase() : "eldest child";
  return `<div class="card" data-lead="1" data-rows="details[data-k^=kid-]" ${kids.length&&kids.length<=3 ? "data-keep=1":""}><h2>Your family <span class="pill">Generation ${D.gen}</span></h2>${tryRow}
    ${BL.sealChoices(s).some(o=>/^(wardship|duty|homecoming|tutor|audit)/.test(o.key))?bit(() => `<button class="btn writ" data-a="sheet" data-s="seal" data-shelf="Family">${waxOf(s)}<b>Household duties</b><span>Open family decisions · free</span></button>`):""}
    ${D.regent?.mandate?bit(() => `<p class="ledger-note">${esc(BL.regentLedger(D.regent.mandate))}</p>`):""}
    ${D.regent ? bit(() => `<p class="small" style="color:var(--warn);margin:0 0 6px">${esc(D.regent.who)} rules as regent until you come of age.</p>`) : ""}
    ${bit(() => `<p class="small muted" style="margin:0 0 6px">When you die or step down, you go on as ${named ? `<b>${esc(named.name)}</b>, whom you named${lawH && lawH !== named ? `. By your law (${esc(law)}) it would be ${esc(lawH.name)}` : ""}` : lawH ? `<b>${esc(lawH.name)}</b>, by your law (${esc(law)})` : `the one you name, or by your law (${esc(law)})`}. ${ibtn("heirhelp")}</p>`)}${itxt("heirhelp", `You can name another. A passed-over child may resent it.${s.origin ? " Only an heir who knows the secret keeps the Hollow." : ""}`)}
    ${D.elder && !D.elder.dead ? `${bit(() => `<p class="small" style="margin:0 0 6px"><b>${esc(D.elder.name)} ${esc(D.elder.title || "")}</b>${D.elder.lich && D.elder.risen ? "," : ""} <span class="muted">${D.elder.lich ? D.elder.risen ? `${esc(BL.wasTo(s, D.elder))}. Died, and got up again. In the crypt, teaching you the art. Will stand in one last battle.` : `waits in the crypt beneath the hall, undying (${D.elder.age} years), holding the gift and teaching the art.` : `ruled before you and lives on in the hall, ${D.elder.age}.`}</span></p>`)}${D.elder.lich ? bit(() => { const why = BL.elderWhy(s); return `<button class="btn hollow" data-a="adtalk" ${why || s.pending ? "disabled" : ""}><b>Go down and ask ${esc(BL.given(D.elder.name))} something</b><span>${esc(why || "Once a year. Only what's true.")}</span></button>`; }) + (() => { const why = BL.canTakeGift(s); return bit(() => `<button class="btn hollow" data-a="takegift" ${why ? "disabled" : ""}><b>Ask for the undying gift</b><span>${why ? esc(why) : D.elder.risen ? `You stop ageing. ${esc(D.elder.name)} turns to dust the moment it leaves them, and the teaching ends.` : D.elder.age >= C.LICH_DUST_AGE ? `You stop ageing. At ${D.elder.age}, ${esc(D.elder.name)} turns to dust the moment it leaves them, and the teaching ends.` : `You stop ageing. ${esc(D.elder.name)} lives on as a mortal ${D.elder.age}-year-old until age takes them.`}</span></button>`); })() : ""}` : ""}
    ${kids.length > 1 ? `<details><summary>Compare heirs</summary><p class="tiny dim" style="margin:0 0 6px">If they took over today. Teachers and training add the rest.</p>${kids.map(k => `<div class="small"><b>${esc(k.name)} · ${BL.kidAge(s,k)}</b>${heirLine(s,k,1,BL.kidAge(s,k) < C.ADULT)}</div>`).join("")}</details>` : ""}${rows}${bit(() => stepDownRow(s))}${sibs.length ? `<label class="lab">Brothers and sisters</label>${sibs.map(x => sibRow(s, x)).join("")}` : ""}
    ${BL.kinOwed && BL.kinOwed(s).length ? `<label class="lab">What you've promised</label>${BL.kinOwed(s).map(o => `${bit(() => `<p class="small" style="margin:3px 0"><b>${esc(o.name)}</b> <span class="muted">${esc(o.what)}, within ${o.left} season${o.left === 1 ? "" : "s"}</span></p>`)}${(() => { const n = BL.kinCan(s, o.ref); return n ? bit(() => `<button class="btn" data-a="kinkeep" data-w="${esc(o.ref)}"><b>${esc(n.t)}</b><span>${esc(n.hint)}</span></button>`) : ""; })()}`).join("")}` : ""}
    ${keptRows}
    ${s.title >= 4 ? `<label class="lab">Wards in your hall</label>${D.wards.map(w => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(w.name)}</b> <span class="muted">of ${esc(HNm(w.from))}${w.hostage ? ", a hostage in all but name" : ""}</span></span>${bit(() => `<button class="btn" style="width:auto;padding:4px 10px;margin:0" data-a="returnward" data-id="${w.id}"><b>Send home</b></button>`)}</div>`).join("") || `<p class="tiny dim" style="margin:0">None. A lord whose child grows up at your table doesn't rise against you.</p>`}${BL.wardTargets(s).length ? `<button class="btn center" data-a="wardopen"><b>Take a lord's child as a ward</b></button>` : ""}` : ""}</div>`;
}
function sheetEdu(s) {
  const k = BL.kidById(s, V.eduKid), e = V.eduKind, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!k) return close;
  const T = BL.tutors(s, k).filter(t => t.kinds.includes(e)).sort((a, b) => (b.id === "you") - (a.id === "you") || (b.id === "companion") - (a.id === "companion") || (b.skill || 0) - (a.skill || 0));   // v2.8.29: best tutors first
  return `<h2>${esc(k.name)}: ${esc(C.EDU[e].name)}</h2><p class="muted small">${esc(C.EDU[e].desc)} A better tutor teaches more, and a well-taught child often comes of age with a trait from it.</p>
  ${T.map(t => `<button class="btn" data-a="educate" data-t="${esc(t.id)}"><b>${esc(t.name)}</b><span>${t.id === "you" ? "Your own time. They'll love you for it." : t.id === "companion" ? "Your teacher." : `Skill ${t.skill}`}${t.cost ? ` · ${t.cost} gold a season` : ""}</span></button>`).join("")}${close}`;
}
function sheetFoster(s) {
  const k = BL.kidById(s, V.fosterKid), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  return `<h2>Send ${esc(k ? k.name : "")} as a ward</h2><p class="muted small">Fostered at a great house until sixteen: the house warms to you (+20), and your child learns presence and cunning, and may come home silver-tongued. If you go to war with them, your child is their hostage.</p>
  ${BL.fosterTargets(s).map(h => `<button class="btn" data-a="foster" data-h="${h}"><b>House ${esc(C.HOUSES[h].name)}</b><span>${esc(C.HOUSES[h].head)} · ${bwd(s, "h:" + h)}</span></button>`).join("")}${close}`;
}
// v5.2.1: a child kept for a debt, grown or growing. Who they are, what binds their house, and what they could become
function sheetKept(s) {
  const c = BL.keptKin(s).find(c => c.h === V.keptH && c.name === V.keptN), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!c) return `<h2>Gone</h2><p class="small">They no longer live under your roof.</p>${close}`;
  const f = c.name.split(" ")[0], a = BL.ageNow(s, c.born), bound = BL.boundBy(s, c.h) === c, d = `data-h="${c.h}" data-n="${esc(c.name)}"`, W = s.realm.houses[c.h], cw = BL.keptClaimWhy(s, c), M = BL.keptMatches(s, c), fam = BL.houseFamily(s, c.h).find(p => p.name === c.name && p.born === c.born);
  const conf = (k, t, sub, cls) => V.keptAsk === k ? bit(() => `<button class="btn primary" data-a="${k.split(":")[0]}" ${d} data-k="${k.split(":")[1] || ""}"><b>${esc(t)}: certain?</b><span>${esc(sub)}</span></button>`) : bit(() => `<button class="btn${cls || ""}" data-a="keptask" data-k="${k}"><b>${esc(t)}</b><span>${esc(sub)}</span></button>`);
  return `<h2>${esc(c.name)} <span class="pill">${a}</span></h2>${bit(() => `<p class="small" style="margin:0 0 6px">${esc(BL.keptLine(s, c))}. ${esc(BL.keptHeart(c))}.</p>`)}
    <dl class="kv">${kv(`Born to`, () => `House ${esc(C.HOUSES[c.h].name)}${fam && fam.role === "heir" ? ", and its heir" : ""}`)}${kv(`Taken by`, () => `${esc(c.by || s.hero.name)}, for ${c.owed ? `${fmt(c.owed)} gold` : "a debt"}`)}${kv(`The promise`, () => `${W.war ? "You're at war with them. You started it." : bound ? `They won't go to war with you while you ${c.wed ? `and ${esc(f)} live, or the marriage does` : `and ${esc(f)} both live`}` : "Ended with the ruler who made it"}`)}</dl>
    ${c.claim ? bit(() => `<p class="ledger-note">Gone to claim the seat of House ${esc(C.HOUSES[c.h].name)}. Word within ${Math.max(1, c.claim.ripe - s.turn)} season${c.claim.ripe - s.turn > 1 ? "s" : ""}.</p>`) : `
    ${BL.keptPosts(s, c).map(p => bit(() => `<button class="btn" data-a="keptpost" ${d} data-k="${p[0]}"><b>${esc(p[1])}</b><span>${esc(p[2])}</span></button>`)).join("")}
    ${M.slice(0, 3).map(k => conf("keptwed:" + k.id, `Marry ${f} to ${k.name}`, "No dowry. For life. The house is your kin, and its promise outlives you.")).join("")}
    ${c.wed ? "" : cw && cw !== "Not enough gold." ? bit(() => `<p class="small muted">The seat of House ${esc(C.HOUSES[c.h].name)}: ${esc(cw)}</p>`) : cw ? bit(() => `<button class="btn" disabled><b>Back ${esc(f)} for the seat of House ${esc(C.HOUSES[c.h].name)}</b><span>${fmt(BL.keptClaimCost(s, c))} gold. Not enough gold.</span></button>`) : conf("keptclaim:", `Back ${f} for the seat of House ${C.HOUSES[c.h].name}`, `${fmt(BL.keptClaimCost(s, c))} gold. ${CW(Math.round(BL.keptClaimOdds(s, c) * 100)).replace(/<[^>]+>/g, "")}. If it fails they may die of it.`)}
    ${c.wed || /^(Lord|Lady) of/.test(BL.keptLine(s, c)) ? "" : conf("kepthome:", `Send ${f} home`, "Their house thinks better of you (+25). Nothing binds it to peace after that.")}`}${close}`;
}
function sheetWard(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  return `<h2>Take a ward</h2><p class="muted small">A sworn lord's child raised at your court. A loyal lord is honoured; a doubtful or beaten one sends a hostage and resents it, but won't rebel while you hold them.</p>
  ${more("ward", BL.wardTargets(s).map(id => { const L = s.realm.hold[id].lord; return `<button class="btn" data-a="takeward" data-id="${id}"><b>${esc(L.name)}</b><span>${esc(HNm(id))} · ${bwd(s, "l:" + id)}${L.op < 40 || L.kneeled ? " · would be a hostage" : ""}</span></button>`; }))}${close}`;
}
function lichCard(s) {
  if (s.hero.lich) return `<div class="card" style="border-color:#4b4285"><h2>The Lich's door</h2><p class="small muted" style="margin:0">You walked through it ${(n => n < 1 ? "this year" : n === 1 ? "a year ago" : `${n} years ago`)(Math.floor((s.turn - (s.hero.lichAt || 0)) / 4))}. You don't age. You'll have no more children. Your lords, your kin and your companion feel you growing cold, and every year someone notices you haven't changed.</p></div>`;
  if (BL.lichElder && BL.lichElder(s) && s.origin) return `<div class="card" style="border-color:#4b4285"><h2>The Lich's door</h2><p class="small muted" style="margin:0">Only one may walk through it at a time. ${esc(BL.lichElder(s).name)} holds the gift in the crypt; ask for it under Family.</p></div>`;
  if (!BL.canLich(s)) return "";
  return `<div class="card" style="border-color:#4b4285"><h2>The Lich's door ${ibtn("i-thelichsdoor5")}</h2>${itxt("i-thelichsdoor5", `Necromancy S. Stop your heart and go on without it: no more ageing, ever. The price: no more children, a little of your humanity gone every year (lords, kin and companion drift away), and the Church hunting you forever.`)}<button class="btn center hollow" data-a="lich"><b>Open the door</b><span>It never closes again.</span></button></div>`;
}
function fireCard(s) {
  const r = BL.fireRank(s); if (r < 0) return "";
  const h = s.hero, raw = C.FIRE_XP.filter(x => h.fire >= x).length - 1, next = C.FIRE_XP[raw + 1];
  return `<div class="card" style="border-color:#8a4a1f"><h2>Fire <span class="pill" style="background:#5a2a10;color:#ffcf9a">${R[r]}</span></h2>
    <div class="barrow"><span>${raw > r ? `To ${R[r + 1]}` : next ? `To ${R[raw + 1]}` : "Mastered (for now)"}</span><b>${raw > r ? "Practised enough" : next ? `${fmt(h.fire - C.FIRE_XP[raw])} / ${fmt(next - C.FIRE_XP[raw])}` : fmt(h.fire)}</b></div>${raw > r ? bar(1, 1, "#d9772b") : bar(h.fire - C.FIRE_XP[raw], next ? next - C.FIRE_XP[raw] : 1, "#d9772b")}
    ${raw > r ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Your arcana only allows ${R[r]}.</p>` : ""}
    ${fold("firepowers", "Spells", C.FIRE.map((m, i) => `<p class="small" style="margin:4px 0;${i > r ? "opacity:.45" : ""}"><b>${m.rank} ${esc(m.name)}</b>${i <= r && BL.mast && BL.mast(s, "fire", i) ? ` <span class="pill good">mastered +${BL.mast(s, "fire", i)}</span>` : ""} <span class="muted">${BL.fireCost ? BL.fireCost(s, i) : m.mana} mana. ${esc(m.desc)}</span></p>`).join("") + `<p class="tiny dim" style="margin:6px 0 0">Every rank above a spell's own makes it stronger and cheaper. The Church burns witches. Anyone who sees you use it will talk. Practise it as a training action.</p>`)}</div>`;
}
function wildsCard(s) {
  const D = s.dark; if (!D || s.title < 1) return "";
  const lands = Object.keys(C.WILDLANDS).map(k => { const W = C.WILDLANDS[k], b = W.beast && s.lairs[W.beast];
    return fold("wl-" + k, `<b>${esc(cap1(W.name.replace(/^the /, "")))}</b> <span class="pill">${["", "Wild", "Deadly", "Legendary"][W.danger]}</span>${D.scouted[k] ? "" : ' <span class="pill">Unexplored</span>'}`,
      `<p class="small muted" style="margin:0 0 4px">${esc(W.desc)}</p>${W.beast ? `<p class="small" style="margin:0 0 4px">${b === 2 ? `${esc(cap1(C.CREATURES[W.beast].name))}: slain.` : b ? `${esc(cap1(C.CREATURES[W.beast].name))} lairs here. Hunt it from the Home tab.` : "Something big lives here. Nobody has found where."}</p>` : ""}${W.fossil && D.bed ? `<p class="small" style="margin:0 0 4px">Fossil beds: dig them from the Home tab.${D.ring ? " The burnt ring stands in the middle." : ""}</p>` : ""}<p class="tiny dim" style="margin:0">A good season here: ${chW(BL.wildsOdds(s, k) * 100, 1)}.</p>`, "row-fold"); }).join("");
  const bones = D.bones.map((k, i) => { const F = C.FOSSILS[k]; const room = BL.dominion(s) - BL.hollowUsed(s); const why = !s.origin ? "You have no art." : BL.artRank(s) < F.rank ? `Needs ${R[F.rank]} necromancy.` : room < F.dom ? `Needs ${F.dom} dominion.` : s.hero.mana < F.mana ? `Needs ${F.mana} mana.` : "";
    return `<div class="co"><div class="top"><b>${esc(cap1(F.name))}</b><span class="pill">Power ${F.power}</span></div><p class="small muted" style="margin:2px 0 6px">${esc(F.desc)}</p>${s.origin ? `<button class="btn hollow" data-a="fossil" data-i="${i}" ${why ? "disabled" : ""}><b>Raise ${esc(F.raised)}</b><span>${esc(why || `${F.mana} mana, ${F.dom} dominion. No one will see.`)}</span></button>` : ""}</div>`; }).join("");
  const p = Math.round(D.pressure);
  return `<div class="card"><h2>The Wilds ${ibtn("i-thewilds6")}</h2>${itxt("i-thewilds6", `Beyond the Teeth, where the maps stop. When the Wilds press hard, beasts come down on your northern holdings.`)}
    <div class="barrow"><span>Pressure on the north</span><b>${p < 25 ? "Quiet" : p < 50 ? "Restless" : p < 75 ? "Pressing" : "Breaking"}</b></div>${bar(p, 100, p < 50 ? "#7a8a5a" : "#b5532f")}
    ${lands}${bones ? `<h3 style="margin:10px 0 4px">Bones from the Ashen Reach</h3>${bones}` : ""}
    ${s.origin && (s.hollow.skeleton > 0 || D.watch > 0) ? `<div class="co"><div class="top"><b>Dead on watch on the Teeth</b><span class="pill hollow">${fmt(D.watch)}</span></div><p class="small muted" style="margin:2px 0 6px">Skeletons walking the passes at night: fewer raids${BL.gloamActive(s) ? `, and they slow ${esc(C.DARK_NAME)}, though some are lost each season` : ""}. A shepherd might see them.</p>
      <div class="row"><button class="btn" data-a="watch" data-n="25" ${s.hollow.skeleton ? "" : "disabled"}><b>Send 25</b></button><button class="btn" data-a="watch" data-n="100" ${s.hollow.skeleton ? "" : "disabled"}><b>Send 100</b></button><button class="btn" data-a="watch" data-n="-${D.watch}" ${D.watch ? "" : "disabled"}><b>Call back</b></button></div></div>` : ""}</div>`;
}
// v9.0.0: what this family has found out about it, and what's been left for whoever's there (years.js)
const knownRows = s => BL.knownTruths(s).map(l => `<p class="small" style="margin:6px 0 0"><b>${esc(C.TRUTHS[l.k].know)}</b> <span class="muted">${esc(l.by)}, year ${l.y}.${l.left != null ? ` ${l.used ? "Used" : "Left"}: ${esc(C.TRUTHS[l.k].left)}.` : ""}</span></p>`).join("");
// v5.5.0: who believes it, and what can be done before it comes
function northRow(s) {
  if (!BL.nthOpen || !s.realm || s.title < 4 || !(BL.nthOpen(s) || BL.gloamActive(s))) return ""; const H = BL.voices(s), y = H.filter(h => BL.belief(s, h) >= 2).length, J = s.nth && s.nth.job;
  return `<button class="btn" data-a="sheet" data-s="north" style="margin-top:8px"><b>${BL.gloamActive(s) ? "Who believes it" : "Before it comes"}</b><span>${H.length ? BL.gloamActive(s) ? `${y} of ${H.length} great houses believe it's their fight too` : `${y} of ${H.length} great houses believe in it` : "No great house has a wall left but yours"}${J ? ` · ${esc(J.who)}, back in ${Math.max(1, J.back - s.turn)}` : ""}</span></button>${BL.gcOn && BL.gcOn(s) ? `<button class="btn" data-a="sheet" data-s="table"><b>Who's coming</b><span>${(() => { const L = BL.gcList(s).filter(p => p.st !== "no"); return BL.gcOpen(s) ? "The great houses are here until the season's out" : L.length ? `${L.length} house${L.length > 1 ? "s have" : " has"} promised you something` : "Nobody's promised you anything yet"; })()}</span></button>` : ""}`;
}
// v6.0.0: everybody in one room, or one letter at a time; what each of them has promised, and where it's got to
function sheetTable(s) {
  const back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, Z = s.gc || {}, H = BL.gcOn(s) ? BL.voices(s) : [], L = BL.gcList(s), P = BL.gcPast(s), D = s.dark || {}, ways = BL.gcWays(s), act = BL.gloamActive(s), open = BL.gcOpen(s), hn = h => esc(C.HOUSES[h].name), ucf = t => t.charAt(0).toUpperCase() + t.slice(1);
  const call = Z.at != null ? `<p class="small" style="margin:0 0 8px">The letters have gone. They'll sit in ${Math.max(1, Z.at - s.turn)} season${Z.at - s.turn > 1 ? "s" : ""}, at ${esc(HNm(Z.where))}.</p>` : Z.sat != null || !ways.length ? "" : fold("gccall", "<b>Get them all into one room</b>", `<p class="tiny dim" style="margin:0 0 6px">${C.GC.host} gold. When people have promised in front of each other they're readier to, and readier.</p>${ways.map(w => `<button class="btn" data-a="gccall" data-k="${w.k}" ${w.why ? "disabled" : ""}><b>${esc(w.t)}</b><span>${esc(w.why ? `${w.d} ${w.why}` : w.d)}</span></button>`).join("")}`, "row-fold");
  const row = h => { const v = BL.gcSees(s, h), p = BL.gcBy(s, h), w = BL.gcTalkWhy(s, h), ts = p && p.st !== "no" && BL.gcTermState(s, p); return `<div style="padding:8px 0;border-top:1px solid rgba(255,255,255,.06)"><div class="hrow"><b class="grow">${esc(BL.houseHead(s, h) || "House " + C.HOUSES[h].name)}</b>${p ? `<span class="pill${p.st === "no" ? " bad" : p.st === "here" ? " good" : ""}">${p.st === "no" ? "Not coming" : p.st === "here" ? "Here" : p.st === "road" ? p.held ? "Stuck" : "On the road" : "Promised"}</span>` : ""}</div>
    ${p ? `<p class="small" style="margin:2px 0 0">${esc(BL.gcSays(s, p))}.</p><p class="tiny muted" style="margin:1px 0 0">${p.st === "no" ? esc(BL.gcNow(s, p).replace(/([^.])$/, "$1.")) : `${p.st === "word" ? "" : esc(BL.gcNow(s, p)) + ". "}${p.c.k === "none" ? "Nothing asked for it." : `For: ${esc(BL.gcLow(BL.gcTerm(s, p.c)))}${ts === "kept" ? " (done)" : ts === "broke" ? " (broken)" : ""}.`}${BL.gcSoft(s, p) ? ` <span style="color:var(--bad)">Means to send half.</span>` : ""}`}</p>${p.did.length ? `<p class="tiny" style="margin:1px 0 0;color:var(--gold)">${esc(ucf([...new Set(p.did)].slice(-2).join("; ")))}.</p>` : ""}` : `<p class="tiny muted" style="margin:2px 0 0">${esc(ucf(v.believes))}. ${esc(ucf(v.wants))}. Has ${esc(v.has)}.${BL.gcSame(s, h) ? ` Said no ${s.turn - BL.gcSame(s, h).t === 1 ? "last season" : `${s.turn - BL.gcSame(s, h).t} seasons ago`}, and nothing's changed since.` : ""}</p>`}
    ${`<button class="btn center" data-a="gctalk" data-h="${h}" style="margin-top:5px;min-height:44px;padding:9px" ${w ? "disabled" : ""}><b>${w ? esc(w) : open ? "Talk" : p ? "Send word" : "Go and see them"}</b></button>`}</div>`; };
  const all = `${call}${H.length ? more("gch", H.slice().sort((a, b) => !!BL.gcOf(s, b) - !!BL.gcOf(s, a) || BL.belief(s, b) - BL.belief(s, a)).map(row), 5) : `<p class="small muted">There's nobody left to ask.</p>`}`;
  const last = P.map(p => `<div style="padding:8px 0;border-top:1px solid rgba(255,255,255,.06)"><p class="small" style="margin:0 0 3px"><b>Year ${p.y}</b> <span class="muted">${esc(p.by)}${p.st === "lost" ? ". The realm broke" : ""}</span></p>${p.came.map(c => `<p class="small" style="margin:2px 0">${esc(c.who)} <span class="muted">${esc(c.w)}${c.you ? `. And ${esc(c.you)}` : ""}.</span></p>`).join("")}${p.not.map(c => `<p class="small dim" style="margin:2px 0">${esc(c.who)}. ${esc(c.w)}</p>`).join("")}</div>`).join("");
  return `<h2>Who's coming</h2><p class="small muted" style="margin:0 0 8px">${act ? `${fmt(D.host)} of it left${D.host0 ? `, of ${fmt(D.host0)}` : ""}. It'll try ${esc(BL.gcFront(s).slice(0, 3).map(HNm).join(", "))}${BL.gcNext(s) ? `, and it's looking at ${esc(BL.gcNexts(s).map(HNm).join(", "))}` : ""}.` : open ? "They're here until the season's out. It costs nothing to talk." : "Believing it, liking you, and having anybody to send are three different things."}</p>${last ? ptabs("table", [["now", "Now", all], ["last", "Before", last]], { first: "now" }) : all}${back}`;
}
function sheetNorth(s) {
  const back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, Z = s.nth || { done: {} }, H = BL.voices(s).sort((a, b) => BL.belief(s, b) - BL.belief(s, a)), open = BL.nthOpen(s), who = BL.nthWho(s), w = who.find(p => String(p.id) === String(V.nthWho)) || who[0], pick = V.nthDo && C.NTH[V.nthDo] && !BL.nthWhy(s, V.nthDo) ? V.nthDo : null;
  const believers = `<p class="tiny dim" style="margin:0 0 4px">A house that believes sends you more, and comes even if nobody has named you Warden. All of them fight harder for their own walls.</p>${H.map(h => { const n = BL.belief(s, h), L = BL.beliefWhy(s, h); return `<p class="small" style="margin:3px 0"><b>${esc(C.HOUSES[h].name)}</b> <span class="muted">${C.BELIEF[n]}${L.length ? `: ${esc(L.join(", "))}` : ""}</span></p>`; }).join("")}`;
  const doing = Z.job ? `<p class="small" style="margin:8px 0">${esc(Z.job.who)} ${/hired/.test(Z.job.who) ? "are" : "is"} north: ${esc((n => n.charAt(0).toLowerCase() + n.slice(1))(C.NTH[Z.job.k].name))}. Back in ${Math.max(1, Z.job.back - s.turn)} season${Z.job.back - s.turn > 1 ? "s" : ""}.</p>` : "";
  const opts = open ? Object.keys(C.NTH).filter(k => !pick || pick === k).map(k => { const J = C.NTH[k], why = BL.nthWhy(s, k), on = pick === k, cost = [J.gold ? `${J.gold} gold` : "", J.food ? `${J.food} food` : "", `${J.t} season${J.t > 1 ? "s" : ""}`].filter(Boolean).join(" · ");
    return `<div class="co"><div class="top"><b>${esc(J.name)}</b><span class="pill">${cost}</span></div><p class="small muted" style="margin:2px 0 4px">${esc(J.d)}</p><p class="tiny dim" style="margin:0 0 6px">${esc(J.see)}</p>${on ? (J.pick ? `<div class="row">${BL.nthKeeps(s).map(id => `<button class="btn center" data-a="nthgo" data-k="${k}" data-w="${w.id}" data-x="${id}"><b>${esc(HNm(id))}</b><span>${esc(BL.ownerName(s, id))}</span></button>`).join("")}</div>` : `<button class="btn primary" data-a="nthgo" data-k="${k}" data-w="${w.id}"><b>Send ${esc(w.name)}</b><span>${w.id ? "Away until it's done. A small risk of wounds." : "They might not come back."}</span></button>`) : `<button class="btn center" data-a="nthdo" data-k="${k}" ${why ? "disabled" : ""}><b>${why ? esc(why) : "Choose"}</b></button>`}</div>`; }).join("") : "";
  return `<h2>${open ? "Before it comes" : "Who believes it"}</h2>${open ? `<p class="small muted" style="margin:0 0 6px">One thing at a time, and each takes seasons. Nobody knows how many there are.</p>${doing}${Z.shut ? `<button class="btn" data-a="nthdig" ${s.gold < 120 ? "disabled" : ""}><b>Dig out Wolfgap</b><span>120 gold. Northern rents come back. House Garrow +8.</span></button>` : ""}${pick ? `<p class="small" style="margin:8px 0 4px"><b>Who goes?</b></p><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px">${who.map(p => `<button class="pill${p === w ? " good" : ""}" style="font-size:12px;padding:10px 12px;cursor:pointer" data-a="nthwho" data-w="${p.id}">${esc(p.name)}</button>`).join("")}</div>` : ""}${opts}${pick ? `<button class="btn center" data-a="nthdo" data-k=""><b>Something else</b></button>` : ""}` : ""}${open ? fold("nthbel", `<b>Who believes it</b> <span class="muted">${H.filter(h => BL.belief(s, h) >= 2).length} of ${H.length} great houses</span>`, believers, "row-fold") : believers}${back}`;
}
// v6.0.0: enough people to go for all of it at once
function allBtn(s) { const D = s.dark, f = BL.gloamFront(s)[0], you = BL.men(s) + BL.gloamAllies(s, f).units.reduce((a, u) => a + u.men, 0); const w = BL.gcAllWhy(s); return !f || you < D.host * 0.5 ? "" : `<button class="btn" data-a="gloamgo" data-o="${f}" data-all="1" ${BL.men(s) && !w ? "" : "disabled"}><b>Go for all of it</b><span>${w ? esc(w) : `${fmt(you)} of you, ${fmt(Math.round(D.host * 0.92))} of them, near ${esc(HNm(f))}. Win, and it's over.`}</span></button>`; }
function gloamCard(s) {
  const D = s.dark; if (!D || (!D.come && D.signs < 1 && !D.tide)) return "";
  // v1.8.11: between tides, the ebb: how many it has taken, and what the north is doing now
  if (!D.come && D.tide) { const yrs = Math.max(0, Math.floor((s.turn - (D.quiet || s.turn)) / 4)), T = D.risen && D.kind ? C.TIDES[D.kind] : null;
    return `<div class="card" style="border-color:#55606b"><h2>${esc(DN())} <span class="pill">Ebbing</span></h2><p class="small muted" style="margin:0 0 6px">${T ? `<b>${esc(cap1(T.name))} is rising.</b> ${esc(T.note)} It comes within the year.` : `Broken ${D.tide} time${D.tide > 1 ? "s" : ""}, and it will rise again: it always does, bigger each time. ${yrs ? `${yrs} quiet year${yrs > 1 ? "s" : ""} so far.` : "The north is quiet, for now."}`}</p>
      <dl class="kv"><dt>Tides past</dt><dd>${D.tide}${D.overruns ? ` · the realm broke ${D.overruns === 1 ? "once" : `${D.overruns} times`}` : ""}</dd><dt>The Watch</dt><dd>${D.warden && s.title < 6 ? "Yours: Warden of the North" : s.title >= 6 ? "The crown's" : "No one's"}${D.watch ? ` · ${fmt(D.watch)} dead on the Teeth` : ""}</dd></dl>
      ${knownRows(s)}${northRow(s)}${D.log.length ? fold("gloamlog", "<b>The war in the north</b>", D.log.map(x => `<p class="small" style="margin:3px 0">${esc(x.t)} <span class="tiny dim">${esc(x.d)}</span></p>`).join(""), "row-fold") : ""}</div>`; }
  if (!D.come) return `<div class="card" style="border-color:#55606b"><h2>Something in the north</h2>${C.GLOAM_SIGNS.slice(0, D.signs).map(t => `<p class="small muted" style="margin:4px 0">${esc(t)}</p>`).join("")}${knownRows(s)}${northRow(s)}</div>`;
  const act = BL.gloamActive(s), pct = D.host0 ? Math.min(100, Math.round(D.host / D.host0 * 100)) : 0;
  const fallen = D.fallen.map(id => `<div class="co"><div class="top"><b>${esc(HNm(id))}</b><span class="pill bad">Fallen</span></div><p class="small muted" style="margin:2px 0 6px">${esc(BL.ownerName(s, id))}'s, before. Gives nothing while the Gloamed hold it.</p>${act ? `<div class="row"><button class="btn" data-a="gloamgo" data-o="${id}" ${BL.men(s) ? "" : "disabled"}><b>Take it back</b><span>A battle, with ${D.warden ? "the council's levies" : "your banners"}.</span></button>${BL.fireRank(s) >= 3 ? `<button class="btn" data-a="pyre" data-o="${id}" ${s.hero.mana >= BL.fireCost(s, 3) ? "" : "disabled"} style="border-color:#8a4a1f"><b>The pyre</b><span>${BL.fireCost(s, 3)} mana. Burn them out, alone.</span></button>` : ""}</div>` : ""}</div>`).join("");
  return `<div class="card" ${act ? "data-lead=1" : ""} style="border-color:#55606b"><h2>${esc(D.tide ? cap1(BL.tideOf(s).name) : DN())}${D.broken ? ' <span class="pill good">Broken</span>' : D.lost ? ' <span class="pill bad">The realm breaks</span>' : ""}</h2>
    ${act ? `<p class="small muted" style="margin:0 0 6px">${D.tide ? `The ${BL.tideNo(D.tide)} tide. ${esc(BL.tideOf(s).note)} ` : ""}A host about <b>${fmt(D.host)}</b> strong. Its dead have no souls: you can't raise them, and unless you burn them, half of them get up again. It takes your weakly bound dead. It grows on every holding it takes. If Kingsreach falls, or fourteen holdings, the realm breaks: your house lives, but it costs men, gold and the fallen keeps${s.title >= 6 ? ", and the great houses go their own way" : ""}.</p>
      <div class="barrow"><span>Its strength since it came</span><b>${pct}%</b></div>${bar(pct, 100, "#6f7a86")}
      <dl class="kv"><dt>Holdings fallen</dt><dd>${D.fallen.length} / 14</dd><dt>Your part</dt><dd>${BL.northPart(s) >= C.SAVIOUR ? `${D.warden ? "Warden of the North. " : ""}The whole realm knows whose doing this is` : D.warden ? "Warden of the North" : BL.northPart(s) >= C.SAVIOUR / 2 ? "People are starting to say your name" : D.credit >= 20 ? "Fighting it" : D.st && D.st.battles ? "You've met it in the field" : "Watching"}</dd><dt>Where it strikes</dt><dd>${esc(BL.gloamFront(s).slice(0, 3).map(HNm).join(", "))}</dd>${(L => L.n ? `<dt>The living</dt><dd>${L.n > 0 ? "More of them will stand by your dead" : "Fewer of them will stand by your dead"}: ${esc(L.why)}</dd>` : "")(BL.livingWord(s))}</dl>
      <button class="btn center" data-a="gloamgo" data-o=""><b>March against it</b><span>${BL.men(s) ? "Your season and your company's." : "Nobody will be with you."}</span></button>${northRow(s)}` : `<p class="small muted" style="margin:0">${D.broken ? "It walked back into the north and lay down in the snow." : "It took the realm."}</p>`}
    ${fallen}${D.log.length ? fold("gloamlog", "<b>The war in the north</b>", D.log.map(x => `<p class="small" style="margin:3px 0">${esc(x.t)} <span class="tiny dim">${esc(x.d)}</span></p>`).join(""), "row-fold") : ""}</div>`;
}
function pickWilds(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  return `<h2>Ride into the Wilds</h2><p class="muted small">A season beyond the Teeth, alone or near enough. It's dangerous; you'll come back hurt if it goes badly.</p>
  ${Object.keys(C.WILDLANDS).map(k => { const W = C.WILDLANDS[k]; return `<button class="btn" data-a="go" data-id="wilds" data-o="${k}"><b>${esc(cap1(W.name))}</b><span>${chW(BL.wildsOdds(s, k) * 100)} to go well. ${esc(W.desc.split(". ")[0])}.</span></button>`; }).join("")}${close}`;
}
function pickDig(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  return `<h2>Dig in the Ashen Reach</h2><p class="muted small">A season of digging for the bones of ancient beasts. Raise them later from the Realm tab.</p>
  <button class="btn" data-a="go" data-id="dig" data-o="men" ${BL.men(s) >= 40 && s.gold >= 60 ? "" : "disabled"}><b>Your men, by day</b><span>40 men and 60 gold. About 45%. People will talk about the lord who digs up monsters.</span></button>
  ${s.origin ? `<button class="btn hollow" data-a="go" data-id="dig" data-o="dead" ${s.hero.mana >= 15 && s.hollow.skeleton ? "" : "disabled"}><b>Your dead, by night</b><span>15 mana. About 60%. No one sees.</span></button>` : ""}${close}`;
}
function pickGloam(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, D = s.dark, front = [BL.gcNext(s), ...BL.gloamFront(s)].find(id => id && !D.fallen.includes(id)), B = BL.gloamAllies(s, front);   // v6.0.0: with a keep already lost, this used to take you to that keep
  const allies = B.units.reduce((a, u) => a + u.men, 0);
  return `<h2>Fight ${esc(C.DARK_NAME)}</h2><p class="muted small">Its host: about ${fmt(D.host)}. A fifth to a third of it is in the field, wherever you go. You: ${fmt(BL.men(s))} men.${front ? ` To ${esc(HNm(front))},` : ""} ${fmt(allies)} more from ${D.warden ? "your banners and the council's houses" : B.units.some(u => u.name.startsWith("House ")) ? "your banners and the houses that believe in it" : "your banners"}.</p>
  ${BL.comeWays && !BL.men(s) ? comeCard(s) : ""}${front ? `<button class="btn" data-a="go" data-id="gloam" data-o="${front}"><b>March north</b><span>Meet its army on the road to ${esc(HNm(front))}. Win, and it shrinks.</span></button>` : ""}
  ${front && BL.comeWays && !BL.minor(s) && BL.men(s) ? `<button class="btn" data-a="go" data-id="gloam" data-o="${front}" data-al="1"><b>Go alone</b><span>${esc(BL.comeText(s))} It doesn't take prisoners.</span></button>` : ""}
  ${allBtn(s)}${D.fallen.map(id => `<button class="btn" data-a="go" data-id="gloam" data-o="${id}"><b>Take back ${esc(HNm(id))}</b><span>Win, and it's free.</span></button>`).join("")}${close}`;
}
function lordsCard(s) {
  const D = s.dep; if (!D || s.title < 4 || !BL.sworn(s).length) return "";
  const known = BL.factionsKnown(s);
  const ag = BL.sworn(s).filter(id => s.realm.hold[id].lord.agenda).map(id => { const L = s.realm.hold[id].lord, A = L.agenda, left = Math.max(0, Math.ceil((A.until - s.turn) / 4 * 10) / 10);
    return `<div class="co"><div class="top"><b>${esc(L.name)}</b><span class="pill">${esc(C.AGENDAS[A.kind].name)}</span></div>${bit(() => `<p class="small muted" style="margin:2px 0 0">${esc(cap1(BL.agendaText(s, id).slice(L.name.length + 1)))} <span class="dim">${bwd(s, "l:" + id)} · waits ~${Math.max(1, Math.round((A.until - s.turn) / 4))} yr</span></p>`)}</div>`; }).join("");
  const fac = D.factions.map(F => known || F.known ? `<div class="co" style="border-color:#7a3a3a"><div class="top"><b>${esc(cap1(C.FACTIONS[F.kind].name))}</b><span class="pill bad">${Math.round(BL.factionPower(s, F) * 100)}% of your strength</span></div>${bit(() => `<p class="small muted" style="margin:2px 0 0">Led by ${esc(s.realm.hold[F.leader].lord.name)}, with ${F.members.filter(x => x !== F.leader).map(x => esc(s.realm.hold[x] && s.realm.hold[x].lord ? s.realm.hold[x].lord.name : "?")).join(", ")}. They want: ${esc(BL.factionDemand(s, F))} At half your strength they'll come to you with it.</p>`)}</div>`
    : `<div class="co"><p class="small muted" style="margin:0">Lords are meeting without you, and stop talking when your people come in. A spymaster would know who.</p></div>`).join("");
  return `<div class="card"><h2>Your lords ${ibtn("i-yourlords7")}</h2>${itxt("i-yourlords7", `Lords want things. Give it to them and they love you; ignore them and they gather into factions.`)}${ag || '<p class="small muted">Nobody is asking for anything right now.</p>'}${fac}</div>`;
}
function ledgerCard(s) {
  const D = s.dep; if (!D || s.title < 1) return "";
  const fav = BL.favoursOwed(s).filter(e => C.HOUSES[e.house]).map(e => `<div class="co"><div class="top"><b>House ${esc(C.HOUSES[e.house].name)} owes you</b></div><p class="small muted" style="margin:2px 0 6px">${esc(e.desc)}</p><div class="row">${BL.callOptions(s, e).map(o => `<button class="btn" data-a="callfav" data-id="${e.id}" data-k="${o.id}"><b>${esc(o.name)}</b><span>${esc(o.desc)}</span></button>`).join("")}</div></div>`).join("");
  const dg = {}; for (const e of BL.debts(s).filter(e => C.HOUSES[e.house])) { const k = e.desc.replace(new RegExp("^House " + C.HOUSES[e.house].name + " "), ""); (dg[k] = dg[k] || []).push(C.HOUSES[e.house].name); }
  const debt = Object.keys(dg).map(k => `<div class="co"><div class="top"><b>You owe ${dg[k].length > 1 ? "Houses " : "House "}${esc(dg[k].join(", "))}</b></div><p class="small muted" style="margin:2px 0 0">${esc(cap1(k))} They'll call it in one day.</p></div>`).join("");
  const sec = BL.lordSecrets(s).map(e => `<div class="co"><p class="small" style="margin:0 0 6px">${esc(herFix(s, e.hold, e.desc))}</p><div class="row" style="gap:6px"><button class="chip" data-a="usesec2" data-id="${e.id}" data-k="silence">Keep them quiet</button><button class="chip" data-a="usesec2" data-id="${e.id}" data-k="gold">Make them pay</button></div></div>`).join("");
  const hs = s.intr ? Object.keys(s.intr.secrets).filter(h => s.intr.secrets[h] > 0 && C.HOUSES[h]).map(h => `House ${C.HOUSES[h].name} (${s.intr.secrets[h]})`) : [];
  const riv = D.rivals.filter(r => !r.done).map(r => `<p class="small" style="margin:3px 0"><b>${esc(r.name)}</b> <span class="muted">${esc(C.RIVAL_FROM[r.from] || "")}${r.knows ? ", and knows what you are" : ""}.</span></p>`).join("");
  if (!fav && !debt && !sec && !hs.length && !riv) return "";
  return `<div class="card"><h2>The ledger ${ibtn("i-theledger8")}</h2>${itxt("i-theledger8", `Who owes you, whom you owe, what you know about them, and who might come back. A secret on a lord: keep them quiet (no more demands, out of any faction) or make them pay (gold, and their hatred).`)}${fav}${debt}${sec}${hs.length ? `<p class="small" style="margin:6px 0">Secrets on great houses: ${esc(hs.join(", "))}. Use them from Agents and missions.</p>` : ""}${riv ? fold("rivals", "<b>Old enemies</b>", riv + '<p class="tiny dim" style="margin:4px 0 0">People you beat but didn\'t finish. They come back, changed.</p>', "row-fold") : ""}</div>`;
}
function witchCard(s) {
  const D = s.dep; if (!D) return "";
  const W = BL.knownWitches(s), K = D.cult && D.cult.known && !D.cult.gone ? D.cult : null;
  if (!W.length && !K) return "";
  const rows = W.map(w => `<div class="co"><div class="top"><b>${esc(w.name)}</b><span class="pill ${w.status === "ally" ? "good" : w.status === "captive" ? "" : w.att < -20 ? "bad" : ""}">${w.status === "ally" ? "Ally" : w.status === "captive" ? "Your captive" : "At large"}</span></div><p class="small muted" style="margin:2px 0 6px">${esc(cap1(C.WITCH_ARTS[w.art]))}, near ${esc(HNm(w.where))}.${w.knowsYou ? " Knows what you are." : ""}</p>${w.status === "free" ? `<button class="btn hollow" data-a="seekwitch" data-id="${w.id}"><b>Seek them out</b><span>Ally, captive, the Church's pyre, or nothing. Doesn't use your season.</span></button>` : ""}</div>`).join("");
  return `<div class="card" style="border-color:#4b4285"><h2>Other witches</h2>${rows}${K ? `<div class="co" style="border-color:#55606b"><div class="top"><b>${esc(cap1(C.CULT.name))}</b><span class="pill bad">${Math.round(K.str)}</span></div><p class="small muted" style="margin:2px 0 0">${esc(C.CULT.desc)} Above 30 your lords grow uneasy; above 50, while ${esc(C.DARK_NAME)} comes, they open gates. Harsh justice and a High Justice slow it. Root them out from the Home tab.</p></div>` : ""}</div>`;
}
function tradeCard(s) {
  const D = s.dep; if (!D || s.title < 4) return "";
  const routes = Object.keys(D.routes).map(h => `<div class="hrow small" style="margin:6px 0"><span class="grow"><b>${esc(BL.routeName(s, h))}</b> <span class="pill good">+${fmt(BL.routeIncome(s, h))}/season</span></span><button class="chip" data-a="closeroute" data-h="${h}">Close it</button></div>`).join("");
  const T = BL.routeTargets(s), cap2 = BL.routeCap(s), n = Object.keys(D.routes).length;
  // v2.8.15 (Renzio): say who you can trade with and why not
  const one = h => { const op = BL.routeOp(s, h), need = BL.routeNeed(s, h), ok = op >= need && s.gold >= BL.routeCost(s, h); return `<button class="btn" data-a="openroute" data-h="${h}" ${ok ? "" : "disabled"}><b>${esc(BL.routeName(s, h))}</b><span>${fmt(BL.routeCost(s, h))} gold. About ${fmt(BL.routeIncome(s, h))} a season. Opinion ${op}${need ? ` (needs ${need})` : ""}.${op < need ? " A gift, a feast or a marriage would warm them." : ""}</span></button>`; };
  const GT = T.filter(h => !/^l:/.test(h)), LT = T.filter(h => /^l:/.test(h));
  const open = n < cap2 && T.length ? fold("routeopen", "<b>Open a trade route</b>", (GT.length ? `<h3 class="sub">The great houses</h3>${GT.map(one).join("")}` : "") + (LT.length ? `<h3 class="sub">Lords of your region</h3>${LT.map(one).join("")}` : ""), "row-fold") : "";
  const gnote = BL.greatTrade(s) ? "" : `<p class="tiny dim" style="margin:6px 0 0">The great houses trade with High Lords, or with whoever holds or speaks for a province. Until then, trade with the lords of your own region.</p>`;
  const towns = BL.guildTowns(s);
  const guilds = towns.map(id => D.guilds[id] ? `<p class="small" style="margin:3px 0"><b>${esc(HNm(id))}</b>: ${esc(C.GUILDS[D.guilds[id]].name)}. <span class="muted">${esc(C.GUILDS[D.guilds[id]].desc)}</span></p>` : fold("gu-" + id, `<b>Charter a guild in ${esc(HNm(id))}</b>`, Object.keys(C.GUILDS).map(g => `<button class="btn" data-a="charter" data-id="${id}" data-k="${g}" ${s.gold >= BL.guildCost(s, id, g) ? "" : "disabled"}><b>${esc(C.GUILDS[g].name)}</b><span>${fmt(BL.guildCost(s, id, g))} gold. ${esc(C.GUILDS[g].desc)}</span></button>`).join(""), "row-fold")).join("");
  const max = BL.loanMax(s);
  const loans = D.loans.map(l => `<div class="co"><div class="top"><b>${fmt(l.owed)} gold owed</b><span class="pill ${l.due - s.turn <= 2 ? "bad" : ""}">Due in ${Math.max(0, l.due - s.turn)} season${l.due - s.turn === 1 ? "" : "s"}</span></div><button class="btn" data-a="repay" data-id="${l.id}" ${s.gold > 0 ? "" : "disabled"}><b>Repay</b><span>As much as you can.</span></button></div>`).join("");
  return `<div class="card"><h2>Trade and coin ${ibtn("i-tradeandcoin9")}</h2><p class="small muted" style="margin:0 0 6px">Routes: ${n} of ${cap2} (${C.TITLES[s.title].name} ${BL.routeBase(s)}${BL.routeTowns(s) ? `, +${BL.routeTowns(s)} for your town${BL.routeTowns(s) === 1 ? "'s market" : "s' markets"}` : ""}${BL.routeTowns(s) < 2 ? "; each town you hold adds one, up to 2" : ""}).</p>${itxt("i-tradeandcoin9", "War closes a route with that house. A merchants' guild in one of your towns raises every route's income by a quarter.")}${routes}${open}${gnote}
    ${towns.length ? `<h3 style="margin:10px 0 4px">Guilds</h3>${guilds}` : '<p class="small muted">Hold a town to charter a guild.</p>'}
    ${debtDoor(s)}
    <h3 style="margin:10px 0 4px">${esc(cap1(C.BANK.name))}</h3><p class="small muted" style="margin:0 0 6px">Bankers from ${esc(C.BANK.from)}. ${Math.round(C.BANK.rate * 100)}% a season, due in two years. They remember who pays. Your standing with them: ${D.credit >= 60 ? "good" : D.credit >= 30 ? "fair" : D.credit >= 15 ? "poor" : "none"}. Debts pass to your heir.</p>${loans}
    ${max >= 100 && D.credit >= 15 ? `<div class="row"><button class="btn" data-a="borrow" data-n="${Math.round(max / 4)}"><b>Borrow ${fmt(Math.round(max / 4))}</b></button><button class="btn" data-a="borrow" data-n="${max}"><b>Borrow ${fmt(max)}</b></button></div>` : ""}</div>`;
}
function pickHuntGuest(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, G = BL.huntGuests(s);
  // v1.8.34: pages (your lords, the great houses); an accident is a small link under a lord who thinks little of you
  const row = g => { const L = g.key.startsWith("x:") ? s.realm.hold[g.key.slice(2)].lord : null, W = g.key.startsWith("h:") ? s.realm.houses[g.key.slice(2)] : null;
    return `<button class="btn" data-a="go" data-id="hunt_guest" data-o="${g.key}"><b>${esc(g.name)}</b><span>${L ? bwd(s, "l:" + g.key.slice(2)) : W ? `House ${esc(C.HOUSES[g.key.slice(2)].name)} · ${bwd(s, "h:" + g.key.slice(2))}` : ""}</span></button>${L && L.op < 40 ? `<button class="chip hollow" data-a="go" data-id="hunt_guest" data-o="${g.key}" data-acc="1" style="margin:-2px 0 8px">…and arrange an accident <span class="dim">· murder</span></button>` : ""}`; };
  const lo = G.filter(g => g.key.startsWith("x:")), ho = G.filter(g => !g.key.startsWith("x:"));
  return `<h2>Ride to hounds</h2><p class="muted small">${BL.huntCost(s)} gold. Your guest's opinion rises. Hunts are where accidents happen, to anyone.${G.some(g => { const L = g.key.startsWith("x:") && s.realm.hold[g.key.slice(2)].lord; return L && L.op < 40; }) ? " Arranging one is murder: if it's noticed, every lord fears you." : ""}</p>
  ${ptabs("hunt", [["lords", "Your lords", more("hunt", lo.slice().sort((a, b) => s.realm.hold[a.key.slice(2)].lord.op - s.realm.hold[b.key.slice(2)].lord.op).map(row)), lo.length], ["houses", "Great houses", ho.map(row).join(""), ho.length]])}${close}`;
}
function commandCard(s) {
  return `<div class="card"><h2>Command</h2><div class="row" style="gap:6px"><input type="text" id="cmdbox" maxlength="60" placeholder="train, feast, hunt with talbrook, end…" autocomplete="off" autocapitalize="none" style="flex:1"><button class="btn" data-a="cmd" style="flex:0 0 auto;min-width:64px"><b>Go</b></button></div>${V.cmdMsg ? `<p class="small muted" style="margin:6px 0 0">${esc(V.cmdMsg)}</p>` : ""}</div>`;
}
/* v7.6.0 (Renzio, 25 Dec 2026; the director's round the same day): who for the chair. Three pages, one at a time: who's at court, your captains, and the noble
   families, which open on the best three who'd come, then one region at a time with a drop-down for each house. Everybody is one row; their page says the rest */
const kinMind = t => t ? `<p class="small" style="margin:6px 0 0;color:var(--warn)">${esc(t)}</p>` : "";
const famCrest = (s, h) => { const b = h.h ? C.HOUSES[h.h].banner : BL.lordArms && s.realm.hold[h.hold].lord ? BL.lordArms(s.realm.hold[h.hold].lord, s) : null; return b ? `<span class="lcrest" style="margin:0">${bannerSVG(b, 20)}</span>` : ""; };
const seatRow = (k, p, line, o = {}) => `<button class="prow srow${o.cls || ""}" data-a="cand" data-kind="cou" data-seat="${k}" data-id="${p.id}">${o.crest || ""}<span class="grow"><b>${esc(p.name)}</b><span class="small muted srel">${esc(line)}</span></span><span class="sside"><span class="pill">Skill ${p.skill}</span>${(o.known || []).map(t => `<span class="small sk">${esc(C.COUNCIL_TRAITS[t].name)}</span>`).join("")}</span></button>`;
function kinSeats(s, k) {
  const P = BL.kinChairs ? BL.kinChairs(s) : []; if (!P.length) return null; const K = C.KIN_CHAIR, all = P.flatMap(r => r.houses.flatMap(h => h.ppl.map(p => ({ h, p })))), twice = {}; for (const r of P) for (const h of r.houses) twice[h.n] = (twice[h.n] || 0) + 1;
  const row = (h, p, crest) => seatRow(k, p, cap1(p.src), { crest: crest ? famCrest(s, h) : "", known: BL.candTraits(p) }), best = all.slice().sort((a, b) => b.p.skill - a.p.skill || a.h.minds - b.h.minds || b.p.op - a.p.op || a.p.hid - b.p.hid).slice(0, 3);
  const house = h => fold("kinseat-" + h.key, `${famCrest(s, h)}<b>House ${esc(h.n)}</b>${twice[h.n] > 1 ? ` <span class="dim small">${esc(C.HOLDINGS[h.at].name)}</span>` : ""} <span class="pill">${h.ppl.length}</span>`, h.ppl.map(p => row(h, p)).join(""));
  V.ptab = V.ptab || {}; const cur = P.find(r => r.prov === V.ptab.kinreg) || P.find(r => r.houses.some(h => h.ppl.length)) || P[0], yes = cur.houses.filter(h => h.ppl.length), sit = cur.houses.filter(h => h.sit.length), no = cur.houses.filter(h => h.why);
  const html = `<p class="small muted" style="margin:0 0 4px">Give one a chair and their family thinks better of you. ${ibtn("kinseat")}</p>${itxt("kinseat", `Their family's opinion rises by ${K.gain}, and a sworn lord rarely turns while one of theirs is with you. Send them home and it's −${K.loss}. If their family turns on you, they'll have to choose. A family with a place already, a chair or a Pillar, can have a second, but proud and ambitious lords count (−${K.mind} each).`)}
    ${best.length ? `<h3 class="sub" style="margin-top:12px">Best for this job</h3><div data-best="1">${best.map(({ h, p }) => row(h, p, 1)).join("")}</div>` : `<p class="small muted">Nobody will send you anyone just now.</p>`}
    <h3 class="sub" style="margin-top:14px">By region</h3><div class="chips regs">${P.map(r => { const m = r.houses.reduce((a, h) => a + h.ppl.length, 0); return `<button class="pill${r === cur ? " on" : ""}" data-a="ptab" data-k="kinreg" data-v="${r.prov}" aria-pressed="${r === cur}">${esc(cap1(r.name.replace(/^the /i, "")))}${m ? ` <span class="ptn">${m}</span>` : ""}</button>`; }).join("")}</div>
    <div data-prov="${cur.prov}">${yes.map(house).join("") || `<p class="small muted" style="margin:4px 0">Nobody here will send you anyone.</p>`}${sit.map(h => `<p class="tiny dim" style="margin:6px 0">House ${esc(h.n)} already has ${h.sit.map(x => `${esc(x.name)} on your council`).join(" and ")}.</p>`).join("")}${no.length ? fold("kinno-" + cur.prov, `<span class="small">${no.length} house${no.length > 1 ? "s" : ""} won't send anyone</span>`, no.map(h => `<p class="small" style="margin:4px 0"><b>${esc(h.n)}</b>${twice[h.n] > 1 ? ` <span class="dim">${esc(C.HOLDINGS[h.at].name)}</span>` : ""} <span class="muted">${esc(h.why)}</span></p>`).join("")) : ""}</div>`;
  return ["kin", "Noble families", html];
}
function sheetCouncil(s) {
  const k = V.councilSeat, K = s.court, nm = BL.seatName(s, k), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const comp = s.companion && s.companion.alive && !Object.values(K.seats).some(c => c && c.companion), L = BL.captainCands ? BL.captainCands(s, k).sort((a, b) => b.skill - a.skill || b.op - a.op) : [], cs = K.cands[k] || [], bk = BL.backers ? BL.backers(s, k) : {};
  const court = `${comp ? `<div class="co" style="border-color:#4b4285"><div class="top"><b>${esc(s.companion.name)}</b><span class="pill hollow">Under cover</span></div><p class="small muted" style="margin:2px 0 6px">To the court, a ${esc(nm.toLowerCase())} like any other. To you, your teacher: faster necromancy, lore, and suspicion that fades. No wages. Skill about ${Math.min(8, 3 + Math.floor(s.companion.bond / 25))}.</p><button class="btn center hollow" data-a="appoint" data-k="${k}" data-id="companion"><b>Seat ${esc(s.companion.name)}</b></button></div>` : ""}${more("seatcourt", cs.map(c => seatRow(k, c, cap1(c.src) + (bk[c.id] ? `. ${bk[c.id].name} speaks for them` : ""), { known: BL.candTraits(c) }))) || `<p class="muted">No one suitable at court this year.</p>`}`;
  const caps = L.length ? `<p class="small muted" style="margin:0 0 4px">A sergeant takes the company if a captain takes the chair.</p>${more("seatcaps", L.map(x => seatRow(k, { id: "cap:" + x.cap.id, name: x.cap.name, skill: x.skill }, `Captain of ${x.co.name}`)))}` : "";
  return `<h2>Choose a ${esc(nm.toLowerCase())}</h2><p class="muted small" style="margin:0 0 4px">${esc(C.SEATS[k].desc)} ${ibtn("seatdesc")}</p>${itxt("seatdesc", "You only see what people show you. An audit or your spymaster finds the rest. Tap somebody to read about them, see their wages and appoint them.")}
  ${ptabs("seat", [["court", "At court", court], ["caps", "Your captains", caps], kinSeats(s, k)], { always: true, first: "court" })}${close}`;
}
// what a chair costs and what comes with it, and the button that gives it (v7.6.0: on their own page, not in the list)
function seatDeal(s, seat, id, o) {
  const J = o.fam ? BL.kinJealous(s, o.fam) : [], K = C.KIN_CHAIR, busy = s.court.seats[seat];
  return `<dl class="kv" style="margin-top:12px"><dt>Wages</dt><dd>${fmt(o.wage)} gold a season</dd>${o.fam ? `<dt>Their family</dt><dd>+${K.gain} opinion</dd>` : ""}</dl>${o.note ? `<p class="small muted" style="margin:4px 0 0">${esc(o.note)}</p>` : ""}${J.length ? kinMind(`A second place for House ${o.fam}: ${J.length} proud or ambitious lord${J.length > 1 ? "s" : ""} would mind (−${K.mind}${J.length > 1 ? " each" : ""}).`) : ""}<button class="btn center primary" data-a="appoint" data-k="${seat}" data-id="${id}" ${busy ? "disabled" : ""} style="margin-top:10px"><b>Appoint ${esc(shortNm(o.name))}</b><span>${busy ? "Somebody has the chair" : esc(BL.seatName(s, seat))}</span></button>`;
}
function capSeatFile(s, d) {
  const x = BL.captainCands(s, d.seat).find(x => "cap:" + x.cap.id === d.id); if (!x) return "<p class='muted'>They've left your companies.</p>"; const c = x.cap, bond = C.BOND_TIERS.filter(t => (c.bond || 0) >= t.at).pop().name.toLowerCase();
  return `<h2>${esc(c.name)}</h2>${bit(() => `<p class="small muted" style="margin:0 0 8px">Captain of ${esc(x.co.name)}${c.age ? `, ${c.age}` : ""}. For ${esc(BL.seatName(s, d.seat).toLowerCase())}.</p>`)}<dl class="kv">${kv(`${esc(SEAT_SKILL[d.seat] || "Skill")}`, () => `${x.skill} of 10`)}${kv(`Command`, () => `${c.skill} of 10`)}${kv(`Bond`, () => `${esc(cap1(bond))}`)}${kv(`Opinion of you`, () => `starts at ${x.op}`)}</dl>${(c.known || []).filter(t => C.TRAITS[t]).length ? bit(() => `<p style="margin:8px 0 0">${c.known.filter(t => C.TRAITS[t]).map(t => `<span class="pill">${esc(C.TRAITS[t].name)}</span>`).join(" ")}</p>`) : ""}${seatDeal(s, d.seat, d.id, { name: c.name, wage: Math.round((10 + x.skill * 6) * (s.title >= 6 ? 2 : 1)), note: `A sergeant takes ${x.co.name}.` })}<button class="btn center" data-a="candback" style="margin-top:14px"><b>Back</b></button>`;
}
function candFile(s) {
  const d = V.cand || {}, K = s.court; if (String(d.id).startsWith("cap:")) return capSeatFile(s, d); let c, role, skillTxt, rank, tells = [], plain = [], src, acc;
  if (d.kind === "wall") { c = (K.wallC || []).find(x => x.id === +d.id); if (!c) return "<p class='muted'>They've left court.</p>"; role = "the Pillars"; acc = ACCOLADES.wall;
    skillTxt = `${kv(`Sword`, () => `${C.RANKS[c.sword]} rank`)}${kv(`Command`, () => `${c.skill} of 10`)}${c.poolId != null ? kv(`Weapon`, () => { const a = BL.armsOf(c); return `${esc(BL.armsText(a))}${armsPic(a, BL.pillarArms(s, c), "pil", c.name)}`; }) : ""}`; rank = c.sword;
    if (c.flaw !== "none" && !c.flawKnown) tells.push(c.flaw); if (c.con !== "pragmatic" && !c.conKnown) tells.push(c.con);
    plain = [c.conKnown && bit(() => C.CONSCIENCE[c.con].name, "Conscience"), c.flawKnown && bit(() => C.FLAWS[c.flaw].name, "Flaw")].filter(Boolean); }
  else { c = (K.cands[d.seat] || []).find(x => x.id === +d.id); if (String(d.id).startsWith("rel:")) { c = BL.kinCard(s, d.id); if (c) c = { ...c, id: c.hid, rel: 1 }; } if (!c) return "<p class='muted'>They've left court.</p>"; role = BL.seatName(s, d.seat).toLowerCase(); acc = ACCOLADES[d.seat] || ACCOLADES.hand;
    skillTxt = kv(`${esc(SEAT_SKILL[d.seat] || "Skill")}`, () => `${c.skill} of 10`); rank = c.skill;
    for (const t of c.traits || []) if (C.COUNCIL_TRAITS[t] && C.COUNCIL_TRAITS[t].hidden && !(c.known || []).includes(t)) tells.push(t);
    plain = BL.candTraits(c).map(t => C.COUNCIL_TRAITS[t].name); }
  // accolades scale with skill; a tell shows two times in three; a neutral line always, so a story with a tell doesn't stand out
  const nAcc = rank >= 7 || (d.kind === "wall" && rank >= 4) ? 2 : 1, lines = [];
  for (let i = 0; i < nAcc; i++) lines.push(acc[(hsh(c.id, acc.length) + i) % acc.length]);
  const story = [NEUTRAL[hsh(c.id + 7, NEUTRAL.length)]];
  for (const t of tells) if (TELLS[t] && hsh(c.id * 3 + t.length, 3) < 2) story.push(TELLS[t][hsh(c.id + t.length, TELLS[t].length)]);
  if (hsh(c.id + 11, 2)) story.reverse();
  const fit = d.kind === "wall" ? (c.sword >= 4 ? "One of the best swords you'll find outside the Pillars." : "Good enough with a sword to stand beside you.") + (c.skill >= 6 ? " Could lead the Pillars one day." : "")
    : c.skill >= 7 ? "Better at this work than anyone else at court." : c.skill >= 5 ? "Capable. They'd do the seat justice." : "Willing, but this would be a stretch for them.";
  return `<h2>${esc(c.name)}</h2>${bit(() => `<p class="small muted" style="margin:0 0 8px">${esc(cap1(c.src))}${c.age ? `, ${c.age}` : ""}. For ${esc(role)}.</p>`)}
    <dl class="kv">${skillTxt}</dl>
    <h3 class="sub" style="margin-top:12px">Known for</h3>${lines.map(l => bit(() => `<p class="small" style="margin:2px 0">· ${esc(l)}.</p>`)).join("")}
    <h3 class="sub" style="margin-top:12px">Why they'd fit</h3>${bit(() => `<p class="small" style="margin:2px 0">${esc(fit)}</p>`)}
    <h3 class="sub" style="margin-top:12px">What people say</h3>${story.map(l => bit(() => `<p class="small muted" style="margin:2px 0">${esc(l)}</p>`)).join("")}
    ${(c.found || []).length ? `<h3 class="sub" style="margin-top:12px">What you've found out</h3>${c.found.map(f => bit(() => `<p class="small" style="margin:2px 0"><b>${esc(f.by)}:</b> ${esc(f.t)}</p>`)).join("")}` : ""}
    ${plain.length ? bit(() => `<p style="margin:8px 0 0">${plain.map(p => `<span class="pill">${esc(p)}</span>`).join(" ")}</p>`) : `<p class="tiny dim" style="margin:8px 0 0">Your spymaster, asking around or reading their mind would tell you more.</p>`}
    ${d.kind === "wall" ? `${bit(() => `<p class="small muted" style="margin:8px 0 0">${BL.buildText ? esc(BL.buildText(c)) + ". " : ""}${c.conKnown ? "" : "Conscience unknown. "}${c.flawKnown ? "" : "Flaw unknown."}</p>`)}${wallCandActs(s, c)}` : seatDeal(s, d.seat, d.id, { name: c.name, wage: Math.round((10 + c.skill * 6) * (s.title >= 6 ? 2 : 1)), fam: c.rel === 1 ? c.fam : "", note: c.heir ? `The heir: if ${c.sex === "f" ? "she" : "he"} inherits, the chair is empty.` : !c.rel && BL.backers && BL.backers(s, d.seat)[c.id] ? `${BL.backers(s, d.seat)[c.id].name} speaks for them.` : "" })}
    ${!c.rel && BL.waits(c) && c.capId == null && !(c.ownId > 0) ? bit(() => `<button class="btn" data-a="candaway" data-id="${c.id}" ${d.kind === "wall" ? "" : `data-seat="${d.seat}"`} style="margin-top:14px"><b>Tell them not to wait</b><span>They go home. Otherwise they'll wait here until you want them.</span></button>`) : ""}<button class="btn center" data-a="candback" style="margin-top:14px"><b>Back</b></button>`;
}
// v1.8.15 (Renzio): a Pillar's own page: who they are now, their weapon, what they did before, and their time in your Pillars
/* v3.3.2 (Renzio: "buy things for my people"): a gift for one of your household, and jewellery for your spouse */
const giftLine = o => `<b>${esc(o.t)}${o.cost ? ` · ${fmt(o.cost)} gold` : ""}</b><span>${esc(o.why && !/gold\.$/.test(o.why) ? o.why : o.d + (o.why ? ` Needs ${o.why}` : ""))}</span>`;
function sheetGift(s) {
  const H = (BL.household ? BL.household(s) : []).find(x => x.ref === V.giftRef && !BL.absent(x.p)), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!H) return `<h2>Gifts</h2><p class="small muted">They're not here now.</p>${back}`;
  const p = H.p, a = BL.armsOf(p), O = BL.kitOpts(s, H.ref), { before, after, wait, sure } = BL.kitWarmth(s,H);
  const label = H.key === "op" ? "Opinion" : "Bond";
  const effect = wait ? `${label} unchanged. Next bonus in ${wait} season${wait === 1 ? "" : "s"}.`
    : !sure ? `${label} ${Math.round(before)} → ${Math.min(100,Math.round(before)+6)}${before<94?"–"+Math.min(100,Math.round(before)+10)+", depending on temperament":""}.`
    : `${label} ${Math.round(before)} → ${Math.round(after)}.`;
  return `<h2>A gift for ${esc(p.name)}</h2>${bit(() => `<p class="small muted" style="margin:0 0 8px">${esc(cap1(H.post))}. Carries ${esc(BL.armsText(a))} <span class="dim">· ${esc(BL.armsTag(a))}</span>; wears ${esc(C.KIT_ARMOUR[BL.armourOf(p)].name.toLowerCase())}. ${effect}</p>`)}${armsPic(a, /^wall:/.test(H.ref || "") ? BL.pillarArms(s, p) : s.house && s.house.sigil || s.company && s.company.banner, /^cap:/.test(H.ref || "") ? "cap" : "pil", p.name)}
    ${O.map(o => bit(() => `<button class="btn" data-a="giftdo" data-k="${o.k}" ${o.why ? "disabled" : ""}>${o.k === "armour" ? (BL.armourOf(p) === 2 ? `<span class="wgear"><span class="gear">${PT.slot("armour", BLF.wears(s, { ...p, armour: 3 }), { w: 40, h: 48 })}</span><span>${giftLine(o)}</span></span>` : geared("coat", BL.armourOf(p) + 1, giftLine(o))) : giftLine(o)}</button>`)).join("")}${back}`;
}
function sheetJewels(s) {
  const p = BL.spouse && BL.spouse(s), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!p) return `<h2>Gifts</h2>${back}`;
  const given = p.gift > s.turn - 4;
  return `<h2>A gift for ${esc(BL.given(p.name))}</h2>${bit(() => `<p class="small muted" style="margin:0 0 8px">One gift a year. ${given ? "You gave one this year." : `${p.sex === "f" ? "Her" : p.sex === "m" ? "His" : "Their"} warmth now: ${Math.round(p.bond)}${p.traits.includes("cold") ? " (cold: gifts move them less)" : ""}.`}</p>`)}
    ${C.JEWELS.map(J => { const e = BL.jewelEffect(s,J); return bit(() => `<button class="btn" data-a="sgift" data-k="${J.k}" ${given || s.gold < J.cost ? "disabled" : ""}><b>${esc(J.name)} · ${fmt(J.cost)} gold</b><span>${esc(J.d)} Warmth ${Math.round(p.bond)} → ${Math.round(e.bond)}${e.house ? `, House ${esc(C.HOUSES[p.house].name)} +${Math.round(e.house)}` : ""}${J.renown ? `, renown +${J.renown}` : ""}.</span></button>`); }).join("")}${back}`;
}
function yardLesson(s,w) {
  if (BL.postOf(s,w) !== "yard" || w.held) return "";
  const pair = BL.pillarLessons(s).find(a => a.pupil === w || a.teacher === w);
  if (!pair) return '<p class="small muted">Ready to train a Pillar below sword A in the yard.</p>';
  const { teacher, pupil, points, need } = pair;
  const line = teacher === w ? `Training ${pupil.name}` : teacher ? `Learning from ${teacher.name}` : "Drilling alone";
  return `<p class="small muted">${esc(line)} · ${pupil.spx || 0}/${need} to sword ${C.RANKS[pupil.sword + 1]} · +${points} each season${teacher ? "" : ". Post a sword A or S here to teach"}.</p>`;
}
function releaseCost(s,w) {
  const state={...s};
  const risk=w.knows && w.bond<50 && (!w.conKnown || w.con!=="ruthless");
  BL.gain(state,{renown:-3,suspicion:risk?20:0});
  const diff=state.suspicion-s.suspicion;
  return `${s.renown-state.renown} renown lost. ${diff ? `${w.conKnown?"":"Risk of "}+${diff} suspicion. ` : ""}`;
}
function postChange(s, w, post) {
  // Run the real assignment on a copy. Another automatic guard can cover a move.
  const test = { ...s, court: { ...s.court, wall: s.court.wall.map(x => ({ ...x })) } };
  if (post === "release") {
    test.court.wall = test.court.wall.filter(x => x.id !== w.id);
    BL.arrangePosts(test);
  } else BL.setPost(test, w.id, post);
  const uncovered = ["you","family","yard"].filter(k => BL.onPost(s,k).length && !BL.onPost(test,k).length);
  if (uncovered.length) return `<span style="color:var(--warn)">${uncovered.map(k => ({you:"You lose your guard", family:"Family unguarded", yard:"Yard unguarded"})[k]).join(" · ")}</span>`;
  const cover = BL.onPost(test, BL.postOf(s,w)).find(x => BL.postOf(s, s.court.wall.find(y => y.id === x.id)) !== BL.postOf(s,w));
  return cover ? `<span>${esc(cover.name)} covers</span>` : "";
}
// v2.8.9, v7.10.3: tell somebody what you are, and what they'd do about it: a Pillar, whoever you married, your spymaster
const tellBtn = (s, ref) => BL.tellWhy(s, ref) ? "" : bit(() => `<button class="btn hollow" data-a="telltell" data-ref="${ref}"><b>Tell ${BL.tellHim(s, ref)} what you are</b><span>${esc(BL.tellSays(s, ref))}</span></button>`);
const zealP = (s, p) => BL.zealLine(s, p) ? bit(() => `<p class="small" style="margin:4px 0 8px">${esc(BL.zealLine(s, p))}</p>`) : "";
function sheetPillar(s) {
  const K = s.court, w = K && K.wall.find(x => x.id === V.pid), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!w) return `<h2>The Pillars</h2><p class="muted small">They're no longer among your Pillars.</p>${back}`;
  const a = BL.armsOf(w), pg = BL.bookPageOf ? BL.bookPageOf(s, w) : null;   // v1.8.16 (Renzio): deeds live in the Book, not on the page
  return `<h2>${esc(w.name)}</h2>${bit(() => `<p class="small muted" style="margin:0 0 8px">${w.keeper ? "First Pillar. " : ""}${BL.wallTier(w.bond)}${w.knows ? ". Knows what you are" : ""}.</p>`)}${zealP(s, w)}${bar(w.bond, 100, "#d8ac3c")}
    ${ptabs("pillar", [["who", "Who", `    <dl class="kv">${kv(`Sword`, () => `${C.RANKS[w.sword]}`)}${BL.buildText ? kv(`Build`, () => `${esc(BL.buildText(w))}`) : ""}${kv(`Weapon`, () => `${esc(BL.armsText(a))} <span class="dim">· ${esc(BL.armsTag(a))}</span>`)}</dl>${armsPic(a, BL.pillarArms(s, w), "pil", w.name)}<dl class="kv">${a.note ? kv(``, () => `${esc(a.note)}`, ` class="small muted"`) : ""}${kv(`Command`, () => `${w.skill}${w.skill < 10 ? ` <span class="small muted">(${Math.min(10, (w.skill || 3) + 1)} leading)</span>` : ""}`)}${kv(`Conscience`, () => `${w.conKnown ? esc(C.CONSCIENCE[w.con].name) : "unknown"}`)}${kv(`Flaw`, () => `${w.flawKnown ? esc(C.FLAWS[w.flaw].name) : "unknown"}`)}${kv(`Armour`, () => `${C.KIT_ARMOUR ? (BL.armourOf(w) > 2 ? "" : gearPic("coat", BL.armourOf(w))) + esc(C.KIT_ARMOUR[BL.armourOf(w)].name) : ""}`)}${w.age ? kv(`Age`, () => `${w.age}`) : ""}</dl>${C.KIT_ARMOUR && BL.armourOf(w) > 2 ? kitPic(s, w, 150, 180) : ""}
    ${bit(() => `<button class="btn" data-a="giftopen" data-r="wall:${w.id}" ${BL.absent(w) ? "disabled" : ""}><b>A gift from your purse</b>${BL.absent(w) ? "<span>Once they return</span>" : ""}</button>`)}
    ${BL.postOf ? (() => { const cur = BL.postOf(s, w), kp = BL.keeperOf(s), fam = BL.hasFamily(s);
      return `<h3 class="sub" style="margin-top:16px">Post ${ibtn("i-post")}</h3>${itxt("i-post", "At your side they ride with you in battle and stop knives. With your family they guard your heir and spouse. In the yard they drill (slow sword progress) and your own keep holds out longer under siege. Your First Pillar arranges the posts unless you set one yourself.")}${cur === "away" ? '<p class="small muted" style="margin:0 0 6px">Away on your business.</p>' : ""}
      ${bit(() => yardLesson(s,w))}${w.held && BL.heldBy ? bit(() => `<p class="small" style="color:var(--bad)">${esc(BL.heldBy(s, w))}. See Your people held, under Shadows.</p>`) : ""}${cur === "away" ? "" : `<div class="row">${["you", "family", "yard"].map(p => bit(() => `<button class="btn center${cur === p && w.postSet ? " primary" : ""}" data-a="post" data-id="${w.id}" data-p="${p}" ${p === "family" && !fam ? "disabled" : ""}><b>${esc(C.POSTS[p].short)}</b>${p === "family" && !fam ? "<span>No family yet</span>" : cur === p ? "<span>Here now</span>" : postChange(s,w,p)}</button>`)).join("")}</div>${w.postSet ? bit(() => `<button class="btn center" data-a="post" data-id="${w.id}" data-p="auto"><b>Let ${kp && !w.keeper ? esc(kp.name.replace(/^(Ser|Dame) /, "")) : "the Pillars"} decide</b>${postChange(s,w,"auto")}</button>`) : ""}`}`; })() : ""}
`], ["story", "Their story", `    <h3 class="sub" style="margin-top:4px">Before the Pillars</h3>${BL.beforeDeeds(w).map(l => bit(() => `<p class="small" style="margin:3px 0">· ${esc(cap1(l))}</p>`)).join("")}
    <h3 class="sub" style="margin-top:16px">In your Pillars</h3>${bit(() => `<p class="small" style="margin:3px 0">${pg && !pg.old ? `Sworn ${esc(pg.sworn)}, to ${esc(pg.ruler)}.` : "Sworn before the Book was kept."} ${esc(cap1(w.why || (pg && pg.why) || ""))}</p>`)}
    ${bit(() => `<p class="small muted" style="margin:3px 0">${w.battles ? `Rode in ${w.battles} battle${w.battles === 1 ? "" : "s"} at your side.` : "No battles at your side yet."}</p>`)}
    ${bit(() => `<button class="btn center" data-a="sheet" data-s="book"><b>Their deeds, in the Book of Pillars</b><span>${pg && pg.deeds.length ? `${pg.deeds.length} written` : "Nothing written yet"}</span></button>`)}
`], ["orders", "Orders", `    ${tellBtn(s, "wall~" + w.id)}<div class="row" style="margin-top:0">${bit(() => `<button class="btn center" data-a="wallgift" data-id="${w.id}" ${w.gift > s.turn - 4 || BL.absent(w) ? "disabled" : ""}><b>A gift</b><span>60 gold</span></button>`)}${!w.conKnown || !w.flawKnown ? bit(() => `<button class="btn center" data-a="vet" data-id="${w.id}" data-h="spy" ${K.seats.spymaster && !w.spied ? "" : "disabled"}><b>Spymaster</b><span>Look into them</span></button>`) : ""}${!w.keeper && BL.postOf(s,w)!=="away" && (K.wall.length > 0) ? bit(() => `<button class="btn center" data-a="keeper" data-id="${w.id}"><b>Make First Pillar</b><span>${BL.keeperGain(w)?"Bond +"+Math.round(BL.keeperGain(w)):"Bond unchanged"}${K.wall.length > 1 ? " · others lose 3, bitter guards lose 6" : ""}</span></button>`) : ""}</div>${sparBtn(s, "wall:" + w.id)}${pillarMisBtn(s, w)}
    ${BL.postOf(s,w)==="away" ? "" : placeBtn(s, "wall:" + w.id)}${BL.postOf(s,w)==="away" ? `<p class="small muted">Release from service is available once they return.</p>` : V.relAsk === w.id ? `<div class="co" style="border-color:var(--bad);margin-top:14px">${bit(() => `<p class="small" style="margin:0 0 8px">Release ${esc(w.name)} from vows meant for life? ${w.sex === "f" ? "She" : "He"} leaves your service, and the Book keeps ${w.sex === "f" ? "her" : "his"} page.</p>`)}${bit(() => `<p class="small">${releaseCost(s,w)}${w.keeper ? "First Pillar falls vacant. " : ""}${postChange(s,w,"release")}</p>`)}<div class="row">${bit(() => `<button class="btn center" data-a="wallrelease" data-id="${w.id}" style="border-color:var(--bad)"><b>Yes, release</b></button>`)}<button class="btn center" data-a="relno"><b>Keep them</b></button></div></div>` : bit(() => `<button class="btn center" data-a="relask" data-id="${w.id}" style="margin-top:14px;border-color:var(--bad)"><b>Release from the Pillars</b></button>`)}`]], { always: 1, first: "who" })}${back}`;
}
// 16 Dec (Renzio): send a Pillar on a mission from their own page
function pillarMisBtn(s, w) {
  if (!s.intr || !BL.operatives) return "";
  const ref = "wall:" + w.id, types = Object.keys(C.MISSIONS).filter(k => BL.operatives(s, k).some(o => o.ref === ref) && BL.missionTargets(s, k).length);
  const why = w.held ? "Held by another house." : w.away ? "Away on a mission." : !types.length ? "Nothing they can do right now." : `${types.map(k => C.MISSIONS[k].name).join(", ")}. Or ride as escort when you send an agent.`;
  return bit(() => `<button class="btn" data-a="wallmis" data-id="${w.id}" ${types.length && !w.away && !w.held ? "" : "disabled"}><b>Send on a mission</b><span>${esc(why)}</span></button>`);
}
// v1.3.2: the Book of Pillars, a page for every knight who ever swore to you or your line
function sheetBook(s) {
  const B = (BL.bookSync(s) || []).slice(), close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  const live = B.filter(p => !p.end).reverse(), gone = B.filter(p => p.end).reverse();
  const page = p => fold("book-" + (p.id != null ? p.id : p.name), `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(p.name)}</b>${p.first ? ' <span class="pill gold">First Pillar</span>' : ""}${p.black ? ' <span class="pill bad">Oath broken</span>' : p.end && p.end.died ? ' <span class="pill">✝</span>' : ""}</span><span class="tiny dim">${p.deeds.length > (BL.BOOK_PAGE || 8) ? `${Math.ceil(p.deeds.length / (BL.BOOK_PAGE || 8))} pages · ` : ""}${p.swornYear != null ? `${p.swornYear}${p.end && p.end.d ? `–${esc(String(p.end.d).replace(/^.*year /i, ""))}` : ""}` : ""}</span></span>`,
    `<p class="small" style="margin:4px 0">${p.old ? "Sworn before the Book was kept." : `Sworn ${esc(p.sworn)}${p.age ? `, aged ${p.age}` : ""}, to ${esc(p.ruler)}.`}${p.why ? ` ${esc(cap1(p.why))}` : ""}${p.first ? ` Named First Pillar ${esc(p.first)}.` : ""}</p>
    ${p.battles ? `<p class="small muted" style="margin:2px 0">Rode in ${p.battles} battle${p.battles === 1 ? "" : "s"} at your side.</p>` : ""}
    ${(() => { const per = BL.BOOK_PAGE || 8, n = Math.ceil(p.deeds.length / per); if (!n) return "";
      return Array.from({ length: n }, (_, i) => `${n > 1 ? `<p class="tiny dim" style="margin:8px 0 0;letter-spacing:1px">PAGE ${i + 1} OF ${n}</p>` : ""}<ul class="small" style="margin:4px 0 4px 16px;padding:0">${p.deeds.slice(i * per, i * per + per).map(d => `<li style="margin:2px 0">${esc(d)}</li>`).join("")}</ul>`).join(""); })()}
    ${p.end ? `<p class="small" style="margin:4px 0;${p.black ? "color:var(--bad)" : ""}"><b>${esc(p.end.t)}</b></p>` : ""}${p.end && p.back ? `<p class="small" style="margin:2px 0;color:var(--ok)">Came back to your service.</p>` : ""}${(() => { if (!p.end || p.back || !BL.pillarBack || !s.title || s.title < 4) return ""; const why = BL.pillarWhy(p), no = BL.pillarBack(s, p.id); if (["dead", "land", "old"].includes(why) || no === "Dead.") return ""; return why === "desert" ? `<p class="tiny dim" style="margin:2px 0">An oathbreaker can't stand among the Pillars again.</p>` : `<button class="btn" data-a="pilseek" data-id="${p.id}" ${no ? "disabled" : ""}><b>${why === "secret" ? "Bring them back with the Mind" : "Seek them out"}</b><span>${esc(no || (why === "secret" ? "20 mana: their memory of what you are goes with it." : `150 gold, and your Presence.${s.court.wall.length < BL.wallSeats(s) ? ` If it's yes, ${C.SWEAR_COST} more for the oath, there and then.` : ""}`))}</span></button>`; })()}`);
  return `<h2>The Book of Pillars ${ibtn("i-book")}</h2>${itxt("i-book", "Every knight who swore to your Pillars: when and why they were sworn, and what they did in your service. Kept for as long as your line lasts.")}
    ${live.length ? `<h3 class="sub">Standing</h3>${live.map(page).join("")}` : ""}${gone.length ? `<h3 class="sub">Gone</h3>${gone.map(page).join("")}` : ""}${close}`;
}
// v7.6.0 (the director: rows you tap, not five buttons a head): who they are in a row; looking into them and swearing them in are on their own page
function wallCandCard(s, w) {
  const why = BL.wallWilling ? BL.wallWilling(s, w) : "", no = why && !/^(Every seat|The arms)/.test(why);
  return bit(() => `<button class="prow srow" data-a="cand" data-kind="wall" data-id="${w.id}"><span class="grow"><b>${esc(w.name)}</b><span class="small muted srel">${esc(cap1(w.src))}. Command ${w.skill}</span></span><span class="sside"><span class="pill">Sword ${C.RANKS[w.sword]}</span>${w.conKnown ? `<span class="small sk">${esc(C.CONSCIENCE[w.con].name)}</span>` : ""}${w.flawKnown && w.flaw !== "none" ? `<span class="small sk">${esc(C.FLAWS[w.flaw].name)}</span>` : ""}${no ? `<span class="small dim">Not yet</span>` : ""}</span></button>`);
}
function wallCandActs(s, w) {
  const K = s.court;
  return `<div class="row">${K.seats.spymaster && !(w.conKnown && w.flawKnown) ? bit(() => `<button class="btn center" data-a="vet" data-id="${w.id}" data-h="spy" ${w.spied ? "disabled" : ""}><b>Spymaster</b><span>${w.spied ? "Done" : "Free"}</span></button>`) : ""}${w.conKnown && w.flawKnown ? "" : bit(() => `<button class="btn center" data-a="vet" data-id="${w.id}" data-h="ask" ${w.asked || s.gold < 40 ? "disabled" : ""}><b>Ask around</b><span>${w.asked ? "Done" : "40 gold"}</span></button>`)}${BL.mindRank(s) >= 0 && (!w.conKnown || !w.flawKnown) ? bit(() => `<button class="btn center hollow" data-a="mind" data-k="wc:${w.id}" data-p="0" ${s.hero.mana < C.MIND[0].mana ? "disabled" : ""}><b>Read their mind</b><span>${C.MIND[0].mana} mana${s.hero.mana < C.MIND[0].mana ? ` · you have ${Math.floor(s.hero.mana)}` : ""}</span></button>`) : ""}${(() => { const why = BL.wallWilling ? BL.wallWilling(s, w) : ""; return bit(() => `<button class="btn center primary" data-a="swear" data-id="${w.id}" ${why ? "disabled" : ""}><b>Swear them in</b><span>${why ? "Not yet" : `${C.SWEAR_COST} gold`}</span></button>`); })()}</div>${(() => { const why = BL.wallWilling ? BL.wallWilling(s, w) : ""; return why && !/^(Every seat|The arms)/.test(why) ? bit(() => `<p class="tiny" style="margin:2px 0 0;color:var(--warn)">${esc(why)}</p>`) : ""; })()}${kinMind(BL.kinWarn(s, w))}`;
}
// v1.8.6 (Renzio): one section per road to a Pillar, your own people first, wandering knights last
function sheetWall(s) {
  const K = s.court, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const own = K.wallC.filter(w => w.capId || w.ownId || BL.waits(w) && !w.fromLord && !w.legend), kin = K.wallC.filter(w => w.fromLord), leg = K.wallC.filter(w => w.legend), wand = K.wallC.filter(w => !BL.waits(w));
  const M = wallMore(s), notYet = (() => { const L = s.companies.filter(co => co.captain && co.men > 0 && (co.captain.sword || 0) < 3).sort((a, b) => (b.captain.sword || 0) - (a.captain.sword || 0) || b.captain.skill - a.captain.skill); const row = L.map(co => `<div class="hrow small" style="margin:4px 0;opacity:.7"><span class="grow"><b>${esc(co.captain.name)}</b> <span class="dim">· ${esc(co.name)} · command ${co.captain.skill}</span></span><span class="pill">Sword ${C.RANKS[co.captain.sword || 0]}</span></div>`); return L.length ? `<p class="tiny dim" style="margin:8px 0 2px">Not ready yet: they can swear once they reach B with the sword. Spar with them when you train yours: they learn from you.</p>${more("wallnot", row, 4)}` : ""; })();
  const sec = (title, n, body) => `<section class="wsec"><h3 class="wsec-h">${title}${n ? ` <span class="pill">${n} ready</span>` : ""}</h3>${body}</section>`;
  const cards = L => L.map(w => wallCandCard(s, w)).join("");
  const common = (() => { const w0 = K.wallC[0], why = w0 && BL.wallWilling ? BL.wallWilling(s, w0) : ""; return why && /^(Every seat|The arms)/.test(why) ? `<p class="small" style="margin:0 0 6px;color:var(--warn)">${esc(why)}</p>` : ""; })();   // v3.0.5
  return `<h2>The Pillars ${ibtn("i-wallc")}</h2>${itxt("i-wallc", "Sword B or better. Conscience and flaws stay hidden until you look into them (not for your own people you've served with). A zealot or greedy guard who learns what you are is a danger, until they're a sworn brother. Swearing one costs 100 gold of arms, and they must be willing: as many as you've seats for. Whoever has said yes to you waits here until you seat them or send them away; the wanderers change each spring.")}${common}
  ${ptabs("wall", [   // v1.8.34: the four sections are pages now
    ["own", "Yours", cards(own) + (notYet || "") + (!own.length && !notYet ? `<p class="tiny dim" style="margin:0">Captains, lieutenants and veterans of yours join here once they reach B with the sword.</p>` : "") || `<p class="tiny dim">None yet.</p>`, own.length],
    ["kin", "Kin", (kin.length || M.lordH) ? cards(kin) + M.lordH : "", kin.length],
    ["leg", "Legends", (leg.length || M.legH) ? cards(leg) + M.legH : "", leg.length + M.listed],
    ["wand", "Wanderers", cards(wand) || `<p class="tiny dim" style="margin:0">None this year.</p>`, wand.length]], { always: true })}${close}`;
}
// v1.8.6 (Renzio): Pillars from your lords' families, and the legendary knights of the great houses
function legBtns(s, l) {   // v3.2.9: on a legend's own page
  const K = s.court; if (!K) return ""; const full = K.wall.length >= BL.wallSeats(s), rk = BL.mindRank(s), c = BL.legendCost(s, l.id), p = BL.legendAskOdds(s, l.id), pm = rk >= 2 ? BL.legendAskOdds(s, l.id, 1) : 0, wait = l.st.askT != null && s.turn - l.st.askT < 4, dw = l.st.duelT != null && s.turn - l.st.duelT < 4;
  return `${full ? '<p class="tiny dim" style="margin:8px 0 4px">Every seat among your Pillars is taken: free one first.</p>' : ""}<div class="row" style="margin-top:8px">${bit(() => `<button class="btn center" data-a="legask" data-id="${l.id}" data-m="0" ${full || wait || s.gold < c ? "disabled" : ""}><b>${esc(BL.legendOrigin(s, l).ask)} · ${chW(p * 100)}</b><span>${wait ? "Asked this year" : `${fmt(c)} gold`}</span></button>`)}${rk >= 2 ? bit(() => `<button class="btn center hollow" data-a="legask" data-id="${l.id}" data-m="1" ${full || wait || s.gold < c || s.hero.mana < BL.mindCost(s, 2) ? "disabled" : ""}><b>Ask, leaning on minds · ${chW(pm * 100)}</b><span>+${BL.mindCost(s, 2)} mana</span></button>`) : ""}</div>
    ${bit(() => `<button class="btn" data-a="legduel" data-id="${l.id}" ${dw ? "disabled" : ""}><b>Challenge ${esc(l.name.split(" ")[1])} to a duel</b><span>${dw ? "Not again this year." : `To the yield. ${l.con === "ruthless" ? (BL.legendWins(s, l.id) ? "You beat them once: win again and they swear." : "Half the time, a ruthless one swears to whoever beats them. Beat them twice and they always do.") : "Win, and they swear to you."} Lose or yield, and you take a wound, drop to 30% health and lose a little renown.`}</span></button>`)}${kinMind(BL.kinWarn(s, { legend: l.id }))}`;
}
function wallMore(s) {
  const K = s.court, full = K.wall.length >= BL.wallSeats(s), rk = BL.mindRank(s);
  const lords = (BL.sworn(s) || []).map(id => ({ id, L: s.realm.hold[id].lord })).filter(x => x.L && !x.L.childPillar && !K.wallC.some(w => w.fromLord === x.id)).sort((a, b) => b.L.op - a.L.op).slice(0, 6);
  const lordH = lords.length ? `<p class="tiny dim" style="margin:8px 0 6px">Ask a sworn lord for a son or daughter. The lord is honoured (+10) and rarely rebels while their child guards you, but the child's loyalty is split.</p><div class="row" style="flex-wrap:wrap;gap:6px">${lords.map(x => bit(() => `<button class="chip" data-a="lordsword" data-id="${x.id}" ${x.L.op < 40 ? "disabled" : ""}>${esc(x.L.name)} <span class="dim">${x.L.op < 40 ? "won't" : `op ${Math.round(x.L.op)}`}</span></button>`)).join("")}</div>` : "";
  const legs = BL.legendKnights ? BL.legendKnights(s).filter(l => !K.wallC.some(w => w.poolId === l.id)).sort((a, b) => b.sword - a.sword || a.age - b.age) : [], crown = BL.crownLegends ? BL.crownLegends(s) : [];   // v3.2.9: one pool
  const royal = s.crown && s.crown.house !== "you" && !s.crown.vacant;
  const guards = royal ? BL.kingsWall(s).filter(w => !w.legend) : [];
  const group = (title, n, body) => `<h3 class="sub">${title} <span class="pill">${n}</span></h3>${body}`;
  const row = (l, info) => bit(() => `<button class="pcard prow" data-a="legend" data-id="${l.id}"><span><b>${esc(l.name)}</b> <span class="small dim">${esc(l.epithet)}</span><br><span class="small muted">Sword ${C.RANKS[l.sword]} · ${BL.legendAge(s,l)} · ${info}</span></span><span class="dim">›</span></button>`);
  const free = legs.filter(l => ["hedge", "free"].includes(l.at)), sworn = legs.filter(l => !["hedge", "free"].includes(l.at));
  const ask = l => row(l, `${l.retired ? "Retired · " : ""}${sworn.includes(l) ? esc(legendOath(s,l)) + " · " : ""}ask ${chW(BL.legendAskOdds(s,l.id) * 100)}`);
  const legH = (royal || crown.length ? group("King’s Crownguard", crown.length + " legend" + (crown.length === 1 ? "" : "s"),
    (crown.length ? crown.map(l => row(l, s.kc && s.kc.lc === l.id ? "Lord Commander" : "White cloak")).join("") : '<p class="small muted">No legend wears the white cloak.</p>') +
    (guards.length ? fold("otherCloaks", `<b class="small">Other guards (${guards.length})</b>`, guards.map(w => bit(() => `<p class="small">${esc(w.name)} · ${w.lc ? "Lord Commander · " : ""}Sword ${C.RANKS[w.sword]}</p>`)).join("")) : "")) : "") +
    (legs.length ? bit(() => `<p class="small muted">${full ? BL.wallSeats(s) ? "Free a seat before asking a knight to join." : "They serve a lord. Win land of your own first." : "Ask a free knight directly or seek a house’s leave. You can also challenge them to a duel."}</p>`) +
    group("Free-roaming", free.length, free.map(ask).join("") || '<p class="small muted">No legends roam freely.</p>') +
    (sworn.length ? group("House service", sworn.length, sworn.map(ask).join("")) : "") : "");
  return { lordH, legH, listed: legs.length + crown.length };
}
// v1.8.19 (Renzio): unseat a sworn lord and place someone you trust; or trade keeps and live in his seat
function sheetUnseat(s) {
  const id = V.unseatId, r = s.realm.hold[id], L = r && r.lord, back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!L || r.liege !== "you") return `<h2>Unseat a lord</h2><p class="small muted">There's no lord of yours there now.</p>${back}`;
  const causes = BL.unseatCauses(s, id), sw = BL.swapOk(s, id), seat = BL.seatOf(s);
  return `<h2>${esc(L.name)} ${ibtn("i-unseat")}</h2>${itxt("i-unseat", "Unseat a lord and grant the keep to someone you trust: a knight of yours, a Pillar, a councillor, or your kin. New lords have no roots for about two years (half the levies). With cause, the others shrug; by decree, they all wonder if they're next. A lord who likes you can be bought out.")}
    <p class="small muted" style="margin:0 0 6px">${esc(HNm(id))} · ${bwd(s, "l:" + id)}${L.dominated ? ` · your puppet (the puppet sheet can make ${L.sex === "f" ? "her" : "him"} step down)` : ""}</p>
    ${causes.length ? `<p class="small" style="margin:0 0 6px"><b>Cause:</b> ${causes.map(esc).join("; ")}.</p>` : `<p class="small muted" style="margin:0 0 6px">No cause yet: a refused summons, a rising, a faction they lead, or a secret of theirs in your ledger would be one.</p>`}
    ${BL.unseatOpts(s, id).map(o => `<button class="btn" data-a="unseat" data-id="${id}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.name.replace("him", L.sex === "f" ? "her" : "him"))}</b><span>${esc(o.why || o.desc)}</span></button>`).join("")}
    <h3 class="sub" style="margin-top:14px">Trade seats</h3><button class="btn" data-a="swapseat" data-id="${id}" ${sw ? "disabled" : ""}><b>Trade ${esc(seat ? HNm(seat) : "your keep")} for ${esc(HNm(id))}</b><span>${esc(sw || `${L.name} and ${L.sex === "f" ? "her" : "his"} family take ${seat ? HNm(seat) : "your keep"}; you live in ${HNm(id)} and muster its levies. ${L.dominated ? "Your puppet won't mind." : "He'll mind a little."}`)}</span></button>${back}`;
}
function estateSeal(s,id) {
  const flag=s.house?.sigil || s.company?.banner;
  return `<div class="charter-art" aria-hidden="true">${window.BLA ? BLA.strip(s, id, woodcut(s,id)) : woodcut(s,id)}${flag ? bannerSVG(flag,42) : ""}</div>`;
}
function estateTable(s,t,grant) {
  const {before:a,after:b}=t;
  const rows=[["Land income", "net"],["Food", "food"],["Muster limit", "muster"],["Local levies", "local"],["Sworn lords", "sworn"]];
  if (s.title===4) rows.push(["Province seats","seats"]);
  return `<table class="estate"><thead><tr><th>${grant?"Your lands":"Your realm"}</th><th>Now</th><th>${grant?"Granted":"After"}</th></tr></thead><tbody>
  ${rows.map(([label,k])=>`<tr><th scope="row">${label}</th><td>${fmt(a[k])}</td><td class="${b[k]>a[k]?"gain":b[k]<a[k]?"loss":""}">${fmt(b[k])}</td></tr>`).join("")}</tbody></table>
  <p class="small muted">Seasonal income after garrison pay and upkeep, excluding trade.</p>
  ${b.opinion!=null ? `<p class="small">Opinion ${Math.round(b.opinion)}${b.opinion<25?" · No dues until 25 opinion":""}.</p>` : ""}
  ${s.title===4?`<p class="small">High Lord · ${b.seats?"Seat held":"Need a province seat"} · ${b.sworn}/3 sworn. Or be asked for by its lords (Realm, Houses).</p>`:""}
  ${t.lostDues.length?`<p class="small" style="color:var(--warn)">Dues stop at ${esc(t.lostDues.join(", "))}.</p>`:""}
  ${t.command?`<p class="small">${t.command}.</p>`:""}`;
}
function sheetGrant(s) {
  const id = V.grantId, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const selected=V.grantPick && BL.grantees(s).find(g=>g.id===V.grantPick);
  const ten=C.TENURES[V.grantTerms]?V.grantTerms:"custom", terms=selected && BL.landTerms(s,id,selected.id,true,ten), hand=BL.openHand(BL.steadyRent(s,id));   // v5.2.0
  if (terms) {
    const guard=selected.id.startsWith("wall:") && BL.wallById(s,+selected.id.slice(5));
    return `<h2>Grant ${esc(HNm(id))}</h2>${estateSeal(s,id)}
      <p class="small">${esc(selected.name)}${selected.kind==="knight"?" · "+esc(selected.desc.replace(/: opinion about [0-9.]+/, ".")):""}</p>
      <h3 class="sub">On what terms</h3><div class="chips">${Object.entries(C.TENURES).map(([k,t])=>`<button class="chip${k===ten?" on":""}" data-a="grantterms" data-k="${k}" aria-pressed="${k===ten}">${t.name}</button>`).join("")}</div>
      <p class="small" style="margin:6px 0">${esc(C.TENURES[ten].desc)}</p>
      ${estateTable(s,terms,true)}
      ${hand?`<p class="small">${hand>=5?"A gift people will talk about for years":"Your people will notice"}: +${hand} renown, and every captain and Pillar warms to you (+${hand}).</p>`:""}
      ${ten==="sword"&&hand>=2?`<p class="small">Armed out of these rents, their men fight about ${Math.round(hand*4)}% better than ordinary levies.</p>`:""}
      <p class="small muted">The terms pass to ${selected.kind==="kin"?"your kin's":"the lord's"} heirs. Once in each lord's life you can ask for an aid in gold.</p>
      ${guard?`<p class="small">${guard.keeper?"First Pillar falls vacant. ":""}${postChange(s,guard,"release")}</p>`:""}
      <button class="btn primary center" data-a="grantseal" data-who="${esc(selected.id)}"><b>Seal the grant</b></button>
      <button class="btn center" data-a="grantcancel"><b>Choose someone else</b></button>`;
  }
  return `<h2>Grant ${esc(HNm(id))} ${ibtn("i-grant")}</h2><p class="muted small" style="margin:0 0 6px">Whoever you choose becomes its lord, sworn to you.</p>${itxt("i-grant", "At 25 opinion or higher a lord pays 12% dues. A new lord has no roots: half its levies answer at first, all in about two years (not if they were already its castellan). Proud lords grumble at new men.")}
  ${(() => { const G = BL.grantees(s), grp = k => G.filter(g => g.kind === k).map(g => `<button class="btn" data-a="grant" data-who="${g.id}"><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></button>`).join("");   // v1.8.34: pages
    const kn = G.filter(g => g.kind === "knight").length, knR = G.filter(g => g.kind === "knight").map(g => `<button class="btn" data-a="grant" data-who="${g.id}"><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></button>`);
    return (kn ? "" : `<p class="tiny dim" style="margin:0 0 6px">No knights of your own yet. Knight a captain, lieutenant or veteran first (Army tab), or on the field after a battle you lead.</p>`) + ptabs("grant", [["knight", "Your knights", more("grant", knR), kn], ["kin", "Your kin", grp("kin"), G.filter(g => g.kind === "kin").length], ["stranger", "Others", grp("stranger"), G.filter(g => g.kind === "stranger").length]]); })()}${close}`;
}

/* v2.8.17 (Renzio: "maybe they can be spies and gather intel since they would move in the shadows"): the Night page's
   "Into the dark": the Envoy's shadows (moved here from the missions pop-up) and your own dead as agents */
function darkCard(s) {
  const n = BL.shadowCount ? BL.shadowCount(s) : 0, A = BL.deadAgents ? BL.deadAgents(s) : []; if (!n && !A.length) return "";
  const fa = A.filter(a => a.free).length, fs = n ? BL.shadowsFree(s).length : 0;
  return `<button class="btn hollow" data-a="sheet" data-s="dark" style="margin-top:8px"><b>Send into the dark</b><span>${[n ? `${fs} of ${n} shadow${n > 1 ? "s" : ""} free` : "", A.length ? `${fa} of ${A.length} of your dead free` : ""].filter(Boolean).join(" · ")}. Spy, rob, burn or kill by night.</span></button>`;
}
/* v2.8.22 (polish; the late-game pop-up was ~4,000px with many named dead): the thinking dead as one "send the best free
   one" button, and everyone else as chips in a fold (free first, best first), like the summon screen's picker. */
function thinkHtml(think, out) {
  const free = think.filter(a => a.free).sort((a, b) => b.skill - a.skill), busy = think.filter(a => !a.free), best = free[0];
  const chip = a => { const m = out.find(x => x.ref === a.ref); return `<button class="chip${a.free ? "" : " no"}" data-a="darkmis" data-ref="${esc(a.ref)}" ${a.free ? "" : "disabled"} style="margin:0 6px 6px 0">${esc(a.name)} · ${a.skill}${a.free ? "" : m ? ` · out: ${esc(C.MISSIONS[m.type].name.toLowerCase())}` : a.rest ? " · resting" : " · out"}</button>`; };
  return `<h3 class="sub" style="margin-top:14px">The thinking dead · ${free.length} free of ${think.length}</h3><p class="tiny dim" style="margin:0 0 4px">Spy, scout, burn, steal a book, rob a treasury, kill. Skill sets the odds.</p>
    ${best ? `<button class="btn" data-a="darkmis" data-ref="${esc(best.ref)}"><b>Send ${esc(best.name)}</b><span>${esc(cap1(best.what))} · skill ${best.skill}, your best free</span></button>` : `<p class="small dim">${busy.length <= 3 ? busy.map(a => `${esc(a.name)}: ${a.rest ? "resting after an errand, free next season" : "out on an errand"}.`).join(" ") : "All of them are out or resting this season."}</p>`}
    ${think.length > 1 ? fold("dk-who", `<span class="small">Choose who · ${think.length}</span>`, free.concat(busy).map(chip).join(""), "row-fold") : ""}`;
}
function sheetDark(s) {
  const A = BL.deadAgents(s), out = (s.intr ? s.intr.missions : []).filter(m => String(m.ref).startsWith("ud:"));
  const row = a => { const m = out.find(x => x.ref === a.ref); return `<button class="btn" data-a="darkmis" data-ref="${esc(a.ref)}" ${a.free ? "" : "disabled"}><b>${esc(a.name)}</b><span>${esc(cap1(a.what))} · skill ${a.skill}${a.free ? "" : m ? ` · out: ${esc(C.MISSIONS[m.type].name.toLowerCase())}, ${esc(m.tname)}` : a.rest ? " · resting this season" : " · out"}</span></button>`; };
  const think = A.filter(a => !a.band), band = A.filter(a => a.band);
  return `<h2>Into the dark ${ibtn("i-dark")}</h2><p class="small muted" style="margin:0 0 8px">Paid in mana. Never caught alive, never talk.</p>${itxt("i-dark", "Your thinking dead are out for the season, then rest a season (bands come straight back): they can't be summoned or hunt while away. A failure is usually just driven off, but people talk (suspicion), and now and then one is destroyed. They can't cross holy ground.")}
    ${shadowCard(s)}${BL.shadowCount && BL.shadowCount(s) ? `<button class="btn" data-a="darkmis" data-ref="${BL.shadowsFree(s).length ? "sh:" + BL.shadowsFree(s)[0] : ""}" ${BL.shadowsFree(s).length ? "" : "disabled"}><b>Send a shadow</b><span>Spy, scout, burn, steal a book or kill.</span></button>` : ""}
    ${think.length ? thinkHtml(think, out) : ""}
    ${band.length ? `<h3 class="sub" style="margin-top:14px">Bands of the mindless</h3><p class="tiny dim" style="margin:0 0 4px">Twenty at a time: scout, burn, carry off grain. Cheap and clumsy.</p>${band.map(row).join("")}` : ""}
    ${!A.length ? `<p class="small dim">Raise death knights, revenants or wights to send them by name, or keep 20 skeletons or ghouls for a band.</p>` : ""}
    <button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
}

/* v3.2.0 (Renzio): the proving ground. Two of yours in the yard, a tourney of your own, and the ladder. */
const yardShort = n => BL.given(n);
function yardBtn(s, sub) {
  if (!BL.yardFighters) return ""; const F = BL.yardFighters(s); if (F.length < 2) return "";
  return `<button class="btn" data-a="yardopen" style="margin-top:8px"><b>The proving ground</b><span>${esc(sub || "Set two of yours against each other, hold a tourney, see who's best.")}</span></button>`;
}
function yardRow(f, act, on, extra) {
  const rc = f.rec || { w: 0, l: 0 }, dis = !!(f.why || f.fought);
  const sub = [f.dead ? cap1(f.post) : f.post ? cap1(f.post) : "", f.dead ? f.rank : `Sword\u00a0${f.rank}`, f.arms && !f.dead ? f.arms : "", rc.w + rc.l ? `${rc.w}–${rc.l}` : ""].filter(Boolean).join(" · ");
  return `<button class="prow${on ? " on" : ""}" data-a="${act}" data-r="${esc(f.ref)}" ${dis && !extra ? "disabled" : ""}><span class="grow"><b>${esc(f.name)}</b><span class="tiny dim" style="display:block">${esc(sub)}${f.why ? ` · ${esc(f.why)}` : f.fought ? " · fought this season" : ""}</span></span>${on ? '<span class="ck">✓</span>' : ""}</button>`;
}
function yardGroups(F) {
  return [["you", "You"], ["pillar", "Pillars"], ["captain", "Captains and lieutenants"], ["dead", "The Hollow"]].map(([g, n]) => [n, F.filter(f => f.grp === g).sort((a, b) => b.r - a.r)]).filter(g => g[1].length);
}
function yardPicker(s, F) {
  const k = V.yPick; if (!k) return "";
  const sel = k === "t" ? (V.yT || []) : [V.yA, V.yB].filter(Boolean), act = k === "t" ? "ytsel" : "yset";
  // v7.9.0 (Renzio): two places, one at a time, and only the people who could really meet
  const other = k === "b" ? V.yA : null, can = k === "t" ? F.filter(f => !f.you && (sel.includes(f.ref) || !sel.length || !/don't share/.test(BL.yardMix(s, sel.concat(f.ref), F)))) : other ? BL.yardFoes(s, other, F) : F;
  const D = can.filter(f => f.dead), Lv = can.filter(f => !f.dead), both = D.length && Lv.length, first = F.find(f => f.ref === (k === "t" ? sel[0] : other)), side = !both ? (D.length ? "h" : "y") : V.ySide || (first && first.dead ? "h" : "y");
  const seg = both ? `<div class="seg" role="group" aria-label="Where" style="margin-bottom:10px"><button data-a="yside" data-k="y" class="${side === "y" ? "on" : ""}">The yard</button><button data-a="yside" data-k="h" class="${side === "h" ? "on" : ""}">The Hollow</button></div>` : "";
  const G2 = yardGroups(side === "h" ? D : Lv);
  const body = G2.map(([n, L]) => { const top = L.slice(0, 8).map(f => yardRow(f, act, sel.includes(f.ref), k === "t")).join(""), rest = L.slice(8).map(f => yardRow(f, act, sel.includes(f.ref), k === "t")).join("");
    return `<h3 class="sub">${esc(n)} <span class="dim">${L.length}</span></h3>${top}${rest ? fold("yp-" + n, `<span class="small">${L.length - 8} more</span>`, rest) : ""}`; }).join("");
  const title = k === "t" ? `Who enters · ${sel.length}` : k === "a" ? "First fighter" : "Second fighter";
  return `<div class="pickov" data-a="ypick" data-k=""><div class="pickbox" data-a="nop"><div class="hrow" style="margin-bottom:4px"><h2 class="grow" style="margin:0">${esc(title)}</h2><button class="chip" data-a="ypick" data-k="">Done</button></div>${seg}${body}</div></div>`;
}
function yardSlot(s, F, k, ref) {
  const f = ref && F.find(x => x.ref === ref);
  return `<button class="btn" data-a="ypick" data-k="${k}" style="margin:6px 0 0">${f ? `<b>${esc(f.name)}</b><span>${esc([f.dead ? cap1(f.post) + ", " + f.rank : "Sword " + f.rank, f.dead ? "" : f.arms, f.dead ? "" : f.build ? cap1(f.build) : ""].filter(Boolean).join(" · "))}${f.rec.w + f.rec.l ? ` · ${f.rec.w}–${f.rec.l}` : ""}</span>` : `<b>+ ${k === "a" ? "First fighter" : "Second fighter"}</b><span>Tap to choose</span>`}</button>`;
}
function yardBoutTab(s, F) {
  const A = V.yA && F.find(f => f.ref === V.yA), B = V.yB && F.find(f => f.ref === V.yB);
  let odds = "", why = "";
  if (A && B) {
    why = BL.yardCan(s, A.ref) || BL.yardCan(s, B.ref) || (w => !w ? "" : w === "x" ? "The living don't fight the dead here." : `${BL.given((A.dead ? B : A).name)} said no.`)(BL.yardFace(s, A, B));
    const o = BL.yardOdds(s, A.ref, B.ref), edge = [];
    if (!A.dead && !B.dead && A.rank !== B.rank) edge.push(`sword ${A.rank} against ${B.rank}`);
    for (const f of [A, B]) { if (/starfall/i.test(f.arms)) edge.push(`${yardShort(f.name)}'s starfall blade`); if (f.build === "huge") edge.push(`${yardShort(f.name)}'s size`); }
    if (A.dead !== B.dead) edge.push("the living flinch from the dead");
    odds = `<div class="barrow" style="margin-top:10px"><span>${esc(yardShort(A.name))} ${o}%</span><b>${100 - o}% ${esc(yardShort(B.name))}</b></div>${bar(o, 100, "var(--gold)")}${edge.length ? `<p class="tiny dim" style="margin:4px 0 0">${esc(cap1(edge.slice(0, 3).join(", ")))}.</p>` : ""}`;
  }
  // v3.2.1: what's at stake: practice, or a seat both could hold
  const seats = A && B ? BL.yardSeatsFor(s, [A.ref, B.ref]) : [], seat = seats.find(x => x.key === V.ySeat) || null;
  if (!seat) V.ySeat = null;
  const stakes = seats.length ? `<label class="lab" style="margin-top:10px">What's at stake</label><div class="row" style="flex-wrap:wrap;gap:6px"><button class="chip${seat ? "" : " on"}" data-a="yseat" data-k="">Practice</button>${seats.map(x => `<button class="chip${seat === x ? " on" : ""}" data-a="yseat" data-k="${esc(x.key)}">For ${esc(x.name)}</button>`).join("")}</div>${seat ? `<p class="tiny dim" style="margin:4px 0 0">${esc(seat.holder ? `Held by ${yardShort((F.find(f => f.ref === seat.holder) || {}).name)}. ` : "Nobody holds it. ")}The winner takes the seat.</p>` : ""}` : "";
  const no = A && B && BL.yardFace(s, A, B), says = no && no !== "x" ? `<p class="small" style="margin:10px 0 0">${esc(no)}</p>` : "";
  return `${yardSlot(s, F, "a", V.yA)}<p class="tiny dim" style="text-align:center;margin:4px 0 -2px">against</p>${yardSlot(s, F, "b", V.yB)}${says || odds + stakes}
    <button class="btn primary center" data-a="yfight" style="margin-top:10px" ${A && B && !why ? "" : "disabled"}><b>${seat ? `Fight for ${esc(seat.name)}` : A && B && A.dead && B.dead ? "Down to the Hollow" : "To the yard"}</b><span>${esc(why || (A && B ? A.dead && B.dead ? "Nobody's watching. Nobody dies." : "Blunted steel. Wounds happen; nobody dies." : "Choose two."))}</span></button>
    <p class="tiny dim" style="margin:6px 0 0">Once a season each. The loser learns the most; rivals push each other.</p>`;
}
function yardResult(s, b) {
  const W = b.win === "a" ? b.a : b.b, L = b.win === "a" ? b.b : b.a, row = f => `<div class="barrow" style="margin-top:6px"><span>${esc(f.name)}</span><b>${f.hp}%</b></div>${bar(f.hp, 100, f === W ? "#6fbf73" : "var(--bad)")}`;
  const sec = (t, L2) => L2 && L2.length ? `<label class="lab" style="margin-top:10px">${t}</label>${L2.map(x => `<p class="small" style="margin:3px 0">${esc(x)}</p>`).join("")}` : "";
  return `<h2 style="margin-bottom:2px">${esc(yardShort(W.name))} wins</h2><p class="small muted" style="margin:0 0 4px">${esc(W.name)} beat ${esc(L.name)} in ${b.ex} exchange${b.ex === 1 ? "" : "s"}.${b.odds != null ? ` The yard had ${esc(yardShort(W.name))} at ${b.win === "a" ? b.odds : 100 - b.odds}%.` : ""}</p>
    ${b.seat ? `<p class="small" style="margin:0 0 4px"><span class="pill gold">For ${esc(b.seat)}</span></p>` : ""}${row(b.a)}${row(b.b)}${sec("The bout", b.lines)}${sec("What it showed", b.char)}${sec("After", b.after)}`;
}
function yardTourTab(s, F) {
  const Y = s.yard || {}, cur = Y.tour && Y.tour.year === s.year ? Y.tour : null;
  if (cur) return yardTourShow(s, cur);
  const sel = (V.yT || []).filter(r => F.some(f => f.ref === r)), why = BL.yardTourneyWhy(s, sel);
  const tSeats = BL.yardSeats(s).filter(x => x.cands.length >= 3), tSeat = tSeats.find(x => x.key === V.yTSeat) || null; if (!tSeat) V.yTSeat = null;
  const seatChips = tSeats.length ? `<label class="lab" style="margin-top:8px">Or for a seat <span class="dim">(the champion takes it)</span></label><div class="row" style="flex-wrap:wrap;gap:6px">${tSeats.map(x => `<button class="chip${tSeat === x ? " on" : ""}" data-a="ytseat" data-k="${esc(x.key)}">${esc(cap1(x.name))}</button>`).join("")}</div>` : "";
  const quick = yardGroups(F.filter(f => !f.you)).filter(([n]) => n !== "The Hollow" || F.filter(f => f.dead && !f.why).length > 2).map(([n, L]) => { const ok = L.filter(f => !f.why).slice(0, 16); return ok.length >= 2 ? `<button class="chip" data-a="ytgrp" data-v="${esc(ok.map(f => f.ref).join(","))}">${esc(n)}${L.length > 16 ? " (best 16)" : ""}</button>` : ""; }).join("");
  const all = F.filter(f => !f.why && !f.you && !f.dead).sort((a, b) => b.r - a.r).slice(0, 16);
  return `<p class="small muted" style="margin:0 0 6px">A bracket of your own, once a year: 3 to 16 of yours, seeded by their record. The champion's name goes on the ladder.</p>
    <div class="row" style="flex-wrap:wrap;gap:6px">${quick}${all.length >= 3 ? `<button class="chip" data-a="ytgrp" data-v="${esc(all.map(f => f.ref).join(","))}">Everyone living${F.filter(f => !f.why && !f.you && !f.dead).length > 16 ? " (best 16)" : ""}</button>` : ""}</div>
    <button class="btn" data-a="ypick" data-k="t" style="margin-top:8px"><b>Who enters · ${sel.length}</b><span>${sel.length ? esc(sel.slice(0, 4).map(r => yardShort((F.find(f => f.ref === r) || {}).name)).join(", ") + (sel.length > 4 ? ` +${sel.length - 4}` : "")) : "Tap to choose, or pick a group above"}</span></button>
    ${seatChips}
    <button class="btn primary center" data-a="ytgo" style="margin-top:8px" ${why ? "disabled" : ""}><b>${tSeat ? `Hold a tourney for ${esc(tSeat.name)}` : "Hold the tourney"}</b><span>${esc(why || `${sel.length} in the field. Blunted steel.${tSeat ? " The champion takes the seat." : ""}`)}</span></button>
    ${Y.tour ? `<p class="tiny dim" style="margin:8px 0 0">Last tourney (year ${Y.tour.year}): ${esc(Y.tour.champ || "?")} won.</p>` : ""}`;
}
function yardTourShow(s, T) {
  const rounds = T.rounds.map((ms, i) => [BL.yardRoundName(T, i), ms]).reverse();
  const mrow = (m, key) => { if (m.walk || !m.bt) return `<p class="small" style="margin:4px 0">${esc(m.walk || "?")} goes through: ${esc(m.walk === m.a ? m.b : m.a)} ${esc(m.why || "withdrew")}.</p>`;
    const W = m.win === "a" ? m.a : m.b, L = m.win === "a" ? m.b : m.a;
    return fold(key, `<span class="small"><b>${esc(W)}</b> beat ${esc(L)} <span class="dim">· ${m.ex} exchanges</span></span>`, `${m.bt.lines.map(x => `<p class="small" style="margin:3px 0">${esc(x)}</p>`).join("")}${(m.bt.char || []).map(x => `<p class="small muted" style="margin:3px 0">${esc(x)}</p>`).join("")}${(m.bt.after || []).map(x => `<p class="tiny dim" style="margin:3px 0">${esc(x)}</p>`).join("")}`); };
  const [fn, fm] = rounds[0], rest = rounds.slice(1);
  return `<div class="card" style="border-color:var(--gold);margin:0 0 8px"><h2 style="margin:0">${esc(T.champ || "?")}</h2><p class="small muted" style="margin:2px 0 0">Champion of ${T.dead ? "the Hollow" : "your yard"}, year ${T.year}: ${T.n} entered.${T.seatT ? ` ${esc(T.seatT)}` : ""}</p></div>
    <label class="lab">${esc(fn)}</label>${fm.map((m, j) => mrow(m, `yt-f-${j}`)).join("")}
    ${rest.length ? fold("yt-rounds", `<span class="small">Earlier rounds · ${rest.reduce((a, r) => a + r[1].length, 0)} bouts</span>`, rest.map(([n, ms], i) => `<label class="lab" style="margin-top:8px">${esc(n)}</label>${ms.map((m, j) => mrow(m, `yt-${i}-${j}`)).join("")}`).join("")) : ""}
    <p class="tiny dim" style="margin:8px 0 0">The next tourney: next year.</p>`;
}
function yardLadderTab(s) {
  const G = BL.yardLadder(s), N = { pillar: "Pillars", captain: "Captains and lieutenants", dead: "" };
  const row = (f, i) => { const rc = f.rec, tags = BL.yardTagText(rc), riv = BL.yardRivals(s, f.name), fought = rc.w + rc.l;
    return `<div class="orow" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="grow"><b>${i + 1}. ${esc(f.name)}</b>${rc.champ ? ` <span class="pill gold">Champion${rc.champ > 1 ? " ×" + rc.champ : ""}</span>` : ""}<span class="tiny dim" style="display:block">${fought ? `${rc.w}–${rc.l}${rc.streak > 1 ? ` · won ${rc.streak} straight` : ""}` : "Untested"}${tags.length ? " · " + esc(tags.join(", ")) : ""}${riv.length ? " · rival of " + esc(riv.map(yardShort).join(", ")) : ""}</span></span><span class="dim small">${f.dead ? esc(f.rank) : "Sword " + f.rank}</span></div>`; };
  // v3.2.0: the tested in order; the untested folded into one line, so the ladder stays short
  const both = G.dead.length && (G.pillar.length || G.captain.length), side = !both ? (G.dead.length ? "h" : "y") : V.ySide || "y";
  return (both ? `<div class="seg" role="group" aria-label="Where" style="margin-bottom:10px"><button data-a="yside" data-k="y" class="${side === "y" ? "on" : ""}">The yard</button><button data-a="yside" data-k="h" class="${side === "h" ? "on" : ""}">The Hollow</button></div>` : "") + Object.keys(G).filter(k => G[k].length && (k === "dead") === (side === "h")).map(k => { const L = G[k].filter(f => f.rec.w + f.rec.l), U = G[k].filter(f => !(f.rec.w + f.rec.l)), top = L.slice(0, 4).map(row).join(""), rest = L.slice(4).map((f, i) => row(f, i + 4)).join("");
    return `${N[k] ? `<label class="lab" style="margin-top:10px">${N[k]}</label>` : ""}${top}${rest ? fold("yl-" + k, `<span class="small">${L.length - 4} more</span>`, rest) : ""}${U.length ? `<p class="tiny dim" style="margin:6px 0 0">${L.length ? "Untested" : "None tested yet"}: ${esc(U.slice(0, 6).map(f => yardShort(f.name)).join(", "))}${U.length > 6 ? ` and ${U.length - 6} more` : ""}.</p>` : ""}`; }).join("") + `<p class="tiny dim" style="margin:8px 0 0">Ranked by their record in the yard.</p>`;
}
function yardSheet(s) {
  const F = BL.yardFighters(s), Y = s.yard || {};
  if (V.yShow && Y.last) return `${yardResult(s, Y.last)}<div class="row" style="margin-top:14px"><button class="btn center" data-a="yagain"><b>Another bout</b></button><button class="btn primary center" data-a="close"><b>Done</b></button></div>`;
  return `<h2>The proving ground ${ibtn("i-yard")}</h2>${itxt("i-yard", `Set any two of yours against each other: Pillars, captains, lieutenants. Blunted steel: wounds now and then, never a death. The loser learns most, and three bouts between the same two make rivals who push each other. Once a season each; a tourney once a year.${F.some(f => f.dead) ? " Your dead have a yard of their own, down in the Hollow. Somebody living can face one of them only if they know what you are, and even then they can say no. The dead never fight you." : ""}`)}
    ${ptabs("yard", [["bout", "A bout", yardBoutTab(s, F)], ["tour", "Tourney", yardTourTab(s, F)], ["ladder", "The ladder", yardLadderTab(s)]], { first: "bout", always: 1 })}
    ${yardPicker(s, F)}`;
}
