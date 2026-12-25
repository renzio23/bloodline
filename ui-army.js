/* Bloodline UI, the Army tab: companies, captains, officers, barracks, levies, squires, the Unburied.
   v2.0.3: ui.js split by tab. These files share one scope with ui.js (plain scripts, no wrapper: their top-level names are
   visible to each other), hold only function declarations, and load before ui.js, which runs everything else. */
"use strict";
function captainLine(c) {
  const k = c.captain; if (!k) return "";
  const known = (k.known || []).map(t => C.CAPTAIN_TRAITS[t].name), hidden = (k.traits || []).length - (k.known || []).length;
  const hurt = BL.hurt && S && BL.hurt(S, k) ? ` · <span style="color:var(--bad)">wounded, back in ${k.hurt - S.turn} season${k.hurt - S.turn === 1 ? "" : "s"}</span>` : "";   // v1.4
  return `${c.band && c.lead ? "Commander" : k.acting ? "Lieutenant (standing in)" : "Captain"} ${esc(k.name)} · command ${BL.cmdOf ? BL.cmdOf(k) : k.skill || 1}${known.length ? ` · ${esc(known.join(", "))}` : ""}${hidden > 0 ? " · ?" : ""}${hurt}${(c.lts || []).length ? `<br><span class="small">Lieutenants: ${c.lts.map(x => `${esc(x.name.split(" ")[0])} <span class="dim">cmd ${x.skill || 1}</span>`).join(", ")}</span>` : ""}`;   // v1.7.4: lieutenants from merged companies
}
/* v1.4 (Renzio): after lordship your men sit under headings: the household, each free company on contract, then sellswords on wages */
function coRow(s, c, away) { const v = BL.vet(c), up = c.gear < 3 ? BL.gearCost(c, c.gear + 1, s) : 0; const same = s.companies.filter(x => x.type === c.type && x.id !== c.id && (x.band || "") === (c.band || "") && !!x.house === !!c.house && !!x.levy === !!c.levy), k = c.captain;
      const sw = BL.canSwear ? BL.canSwear(s, c) : null;
      const twins = s.companies.filter(x => x.type === c.type && (x.band || "") === (c.band || "") && !!x.house === !!c.house && !!x.levy === !!c.levy);
      return `<div class="co"${INFOLD ? ' style="border:0;padding-top:0;margin-top:0"' : ""}>${INFOLD ? "<div hidden>" : ""}<div class="top"><b>${esc(s.title >= 4 ? kindName(c) + twinTag(s, c, twins) : coLabel(s, c))}</b>${c.offer && !c.house ? ' <span class="pill good">Asks to serve</span>' : ""}<span class="small muted">${fmt(c.men)} ${esc(C.UNITS[c.type].plural)}${away.includes(c.id) ? " · away" : ""}</span></div>${INFOLD ? "</div>" : ""}
      ${c.honour ? `<p class="small" style="margin:2px 0;color:var(--gold)">${esc(cap1(BL.honourName(c)))}, since ${esc(c.honour.at)}. They fight 8% harder when outnumbered.</p>` : c.saddle && !c.captain ? `<p class="small" style="margin:2px 0;color:var(--gold)">${esc(c.saddle.who)}'s saddle is empty. Win one like that and they take the name.</p>` : ""}${c.std || c.stdLost ? `<p class="small" style="margin:2px 0;color:${c.stdLost ? "var(--warn)" : "var(--gold)"}">${esc(BL.stdLine(c))}</p>` : ""}${away.includes(c.id) && BL.homeWhen(s, c) ? `<p class="small" style="margin:2px 0">${esc(BL.homeWhen(s, c))}</p>` : ""}<div class="small muted">${C.GEAR[c.gear].name} · ${C.VETERANCY[v].name}${Object.keys(c.drills).length ? ` · drilled: ${Object.keys(c.drills).map(t => C.TACTICS[t].name.toLowerCase()).join(", ")}` : ""}</div>
      ${(() => { const nx = C.VETERANCY[v + 1]; if (!nx) return "";   // v1.3.9 (Renzio): see their progress
        const lo = C.VETERANCY[v].xp, x = Math.max(0, c.xp - lo), need = nx.xp - lo; return `<div class="tiny dim" style="margin-top:4px">${esc(C.VETERANCY[v].name)} · ${Math.floor(x * 10) / 10}/${need} to ${esc(nx.name)} </div>${bar(x, need, "#d8ac3c")}`; })()}
      ${OFFSEC && BL.ownCo && BL.ownCo(c) ? `<div class="row" style="margin-top:4px">${c.gear < 3 && !c.levy ? `<button class="btn" data-a="gear" data-id="${c.id}" ${s.gold >= up ? "" : "disabled"}><b>Re-equip: ${C.GEAR[c.gear + 1].name}</b><span>${fmt(up)} gold</span></button>` : ""}${same.length && !c.levy && !c.splitOff && !same[0].splitOff && !(BL.used(s).cos || {})[c.id] && !(BL.used(s).cos || {})[same[0].id] ? `<button class="btn" data-a="merge" data-id="${c.id}" data-into="${same[0].id}"><b>Merge into ${esc(same[0].name)}</b></button>` : ""}${c.house && same.length && !c.splitOff && BL.barracksInfo(s) ? `<button class="btn" data-a="fillco" data-id="${c.id}" aria-pressed="${!!c.fill}"><b>${c.fill ? "New men come here ✓" : "Send new men here"}</b><span>${c.fill ? "From every barracks. Tap to stop." : "Barracks fill these first. Green men dull an old company."}</span></button>` : ""}</div>` : k ? fold("cap-" + c.id, `<span class="small">${captainLine(c)}</span>`, `<dl class="kv"><dt>Age</dt><dd>${k.age || "?"}</dd><dt>Sword</dt><dd>${R[k.sword || 0]}</dd><dt>Bond</dt><dd>${esc(BL.bondTier(k.bond || 0))} (${Math.round(k.bond || 0)})</dd><dt>Battles</dt><dd>${k.battles || 0}</dd></dl>${(k.known || []).map(t => `<p class="small" style="margin:3px 0"><b>${esc(C.CAPTAIN_TRAITS[t].name)}</b> <span class="muted">${esc(C.CAPTAIN_TRAITS[t].desc)}</span></p>`).join("")}${(k.traits || []).length > (k.known || []).length ? `<p class="tiny dim" style="margin:4px 0 0">There's something about ${esc(k.name.split(" ")[0])} you haven't worked out yet.</p>` : ""}<button class="btn" data-a="capopen" data-id="${c.id}"><b>Replace captain</b><span>Promote a veteran or hire a sellsword captain.</span></button><div class="row" style="margin-top:6px">${c.gear < 3 && !c.levy ? `<button class="btn" data-a="gear" data-id="${c.id}" ${s.gold >= up ? "" : "disabled"}><b>Re-equip: ${C.GEAR[c.gear + 1].name}</b><span>${fmt(up)} gold</span></button>` : ""}${same.length && !c.levy && !c.splitOff && !same[0].splitOff && !(BL.used(s).cos || {})[c.id] && !(BL.used(s).cos || {})[same[0].id] ? `<button class="btn" data-a="merge" data-id="${c.id}" data-into="${same[0].id}"><b>Merge into ${esc(same[0].name)}</b></button>` : ""}</div>`) : `<div class="row" style="margin-top:4px">${c.gear < 3 && !c.levy ? `<button class="btn" data-a="gear" data-id="${c.id}" ${s.gold >= up ? "" : "disabled"}><b>Re-equip: ${C.GEAR[c.gear + 1].name}</b><span>${fmt(up)} gold</span></button>` : ""}${same.length && !c.levy && !c.splitOff && !same[0].splitOff && !(BL.used(s).cos || {})[c.id] && !(BL.used(s).cos || {})[same[0].id] ? `<button class="btn" data-a="merge" data-id="${c.id}" data-into="${same[0].id}"><b>Merge into ${esc(same[0].name)}</b></button>` : ""}</div>`}
      ${BL.onWages(s).includes(c) ? `<button class="chip" data-a="sheet" data-s="letgo" style="margin-top:6px">Let some go</button>` : ""}
      ${!OFFSEC && BL.ownCo && BL.ownCo(c) ? capCtl(s, c) : ""}
      ${sw !== null && !c.house && !/stay sellswords/.test(sw) ? `<div class="row" style="margin-top:4px"><button class="btn" data-a="cosworn" data-id="${c.id}" ${sw ? "disabled" : ""}><b>${!sw && BL.swearRoom && BL.swearRoom(s, c) < c.men ? `Take ${fmt(BL.swearRoom(s, c))} into service` : "Take into service"}</b><span>${sw ? esc(sw) : `${fmt(BL.swearCost(s, c))} gold. Wages −20%, no hiring out.${BL.swearRoom && BL.swearRoom(s, c) < c.men ? ` Your lands keep ${fmt(BL.householdCap(s))}; the other ${fmt(c.men - BL.swearRoom(s, c))} stay sellswords.` : ""}`}</span></button></div>` : ""}</div>`; }
// v1.7.5 (Renzio, like Daenerys choosing Grey Worm): raise your own captains from the ranks
function capCtl(s, c) {
  const k = c.captain, spare = s.companies.filter(x => x.id !== c.id && (x.lts || []).length && BL.ownCo(x));
  if (!k) return `<p class="small muted" style="margin:4px 0 0">No captain: you lead them. Without you, no captain's command.</p>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${(c.lts || []).map((l, i) => `<button class="chip" data-a="ltpromote" data-id="${c.id}" data-i="${i}">Make ${esc(l.name.split(" ")[0])} captain (cmd ${l.skill})</button>`).join("")}<button class="chip" data-a="capraise" data-id="${c.id}">Raise a captain</button>${spare.map(x => x.lts.map((l, i) => `<button class="chip" data-a="ltmove" data-f="${x.id}" data-i="${i}" data-id="${c.id}">Send ${esc(l.name.split(" ")[0])} (cmd ${l.skill})</button>`).join("")).join("")}</div>`;
  return `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${dubChip(s, "cap:" + c.id, k)}${(c.lts || []).map((l, i) => dubChip(s, `lt:${c.id}:${i}`, l)).join("")}${(c.lts || []).map((l, i) => `<button class="chip" data-a="ltpromote" data-id="${c.id}" data-i="${i}">Make ${esc(l.name.split(" ")[0])} captain</button>`).join("")}${(c.lts || []).length < 4 ? `<button class="chip" data-a="capraise" data-id="${c.id}" data-lt="1">Add a lieutenant</button>` : ""}<button class="chip" data-a="capdismiss" data-id="${c.id}">Send ${esc(k.name.split(" ")[0])} back to the ranks</button></div>`;
}
// everyone who serves under a kind's captain: the lieutenants, and any lieutenant leading the men at home this season (same person, not a second captain)
function ltsOf(s, A) { const main = A.find(c => !c.splitOff) || A[0];
  return (main.lts || []).map((l, i) => ({ l, ref: `lt:${main.id}:${i}`, co: main.id, i })).concat(A.filter(c => c.captain && c.captain.acting).map(c => ({ l: c.captain, ref: `cap:${c.id}`, co: c.id, acting: 1 }))); }
function capOneSheet(s) {
  const A = kindOf(s, V.offCo); if (!A) return ""; const c = A.find(x => x.captain && !x.captain.acting), m = A[0];
  return (c?.captain?.colours?`<p class="ledger-note">${esc(BL.serviceText(c.captain.colours))}</p>`:"")+`<h2>Captain <span class="dim" style="font-size:16px">${esc(kindName(m))}</span></h2><p class="small muted" style="margin:0 0 8px">Spar with them (your sword training this season), or give them orders (their company's job).</p>` + (c ? personCard(s, c.captain, `${dubChip(s, "cap:" + c.id, c.captain, 1)}<button class="chip" data-a="capopen" data-id="${c.id}">Replace</button><button class="chip" data-a="postopen" data-id="${c.id}" data-w="cap">Move</button><button class="chip" data-a="giftopen" data-r="cap:${c.id}">Gift</button><button class="chip" data-a="capdismiss" data-id="${c.id}">Back to the ranks</button>`, "cap") + sparBtn(s, "cap:" + c.id) + capOrders(s, c) : capCtl(s, A.find(x => !x.splitOff) || m));
}
// 16 Dec (Renzio): give a captain orders from their own page: a contract, trouble in your lands, or drill (their company's season)
function capOrders(s, c) {
  const k = c.captain, A = BL.actions(s), act = id => A.find(x => x.id === id), free = BL.freeCos(s).includes(c);
  const why = k.held ? (BL.heldBy ? BL.heldBy(s, k) : "Held") + "." : BL.hurt(s, k) ? "Wounded." : !free ? "Their company has its job this season." : "";
  const n = k.name.replace(/^(Ser|Dame) /, "").split(" ")[0];
  const opt = (id, name, sub, show) => { if (!show) return ""; const a = act(id), no = why || (!a ? "Not now." : !a.ok ? a.why || "Not now." : "");
    return `<button class="btn" data-a="caporder" data-o="${id}" data-id="${c.id}" ${no ? "disabled" : ""}><b>${name}</b><span>${esc(no || sub)}</span></button>`; };
  const h = opt("contracts", `${esc(n)} takes a contract`, `${s.contracts.length} on the board. ${n} leads; you pick the job and who goes with them.`, true)
    + opt("trouble", `${esc(n)} rides against trouble`, `${BL.troubles(s).length} of your keeps in trouble.`, s.realm && BL.troubles(s).length)
    + opt("drill", `${esc(n)} drills the company`, "Teach them a formation you know.", Object.keys(s.tactics || {}).some(x => x !== "line"));
  return `<label class="lab" style="margin-top:10px">Orders ${ibtn("i-caporders")}</label>${itxt("i-caporders", "Each company does one job a season. Orders from here use this company's job, with this captain leading.")}${h}`;
}
// v3.2.7 (Renzio: "captain or lieutenant of a company of my own choosing ... my own household too"): move an officer to any
// of your own companies, as captain or lieutenant. Free, any time their company is at home.
function postSheet(s) {
  const P = V.post || {}, a = s.companies.find(x => x.id === P.co); if (!a) return "";
  const k = P.w === "cap" ? a.captain : (a.lts || [])[+P.w]; if (!k) return "";
  const away = BL.awayCompanies ? BL.awayCompanies(s).includes(a.id) : false;
  const L = BL.postSpots(s).sort((x, y) => (y.house ? 1 : 0) - (x.house ? 1 : 0) || y.men - x.men);
  const row = c => { const same = c.id === a.id, full = (c.lts || []).length >= 4, capNo = same && P.w === "cap", ltNo = (same && P.w !== "cap") || full;
    const cap = c.captain ? `captain ${esc(c.captain.name)}, cmd ${BL.cmdOf ? BL.cmdOf(c.captain) : c.captain.skill || 1}` : "no captain", first = n => esc(n.replace(/^(Ser|Dame) /, "").split(" ")[0]);
    return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(cap1(c.name))}</b>${same ? ' <span class="pill">now</span>' : ""}<br><span class="small dim">${c.house ? "Household" : "Sellswords"} · ${fmt(c.men)} ${esc(kindName(c).toLowerCase())} · ${cap} · ${(c.lts || []).length}/4 lieutenants</span>
      <div class="row" style="margin-top:6px;flex-wrap:wrap"><button class="chip" data-a="postdo" data-to="${c.id}" data-r="cap" ${capNo || away ? "disabled" : ""}>Captain${c.captain && !capNo ? ` <span class="dim">(${first(c.captain.name)} ${full ? "to the veterans" : "steps down"})</span>` : ""}</button><button class="chip" data-a="postdo" data-to="${c.id}" data-r="lt" ${ltNo || away ? "disabled" : ""}>Lieutenant${full && !same ? ' <span class="dim">(four already)</span>' : ""}</button></div></div>`; };
  return `<h2>Move ${esc(k.name.replace(/^(Ser|Dame) /, "").split(" ")[0])}</h2><p class="small muted" style="margin:0 0 8px">${away ? "Their company is away: move them when it's home." : `Now ${P.w === "cap" ? "captain" : "a lieutenant"} of ${esc(a.name)}. Pick a company and a post. Free.${P.w === "cap" ? ` ${esc(cap1(a.name))} will need a new captain.` : ""}`}</p>` + L.map(row).join("");
}
function ltsSheet(s) {
  const A = kindOf(s, V.offCo); if (!A) return ""; const m = A[0], main = A.find(x => !x.splitOff) || m, L = ltsOf(s, A), sel = L.find(x => x.ref === V.ltSel);
  if (sel) return `<h2>${esc(sel.l.name.replace(/^(Ser|Dame) /, "").split(" ")[0])} <span class="dim" style="font-size:16px">lieutenant</span></h2>${sel.acting ? `<p class="small muted" style="margin:0 0 8px">Leading the ${esc(kindName(m).toLowerCase())} at home while the captain is out. Back under the captain at season's end.</p>` : ""}`
    + personCard(s, sel.l, `${dubChip(s, sel.ref, sel.l, 1)}${sel.acting ? "" : `<button class="chip" data-a="ltpromote" data-id="${sel.co}" data-i="${sel.i}">Make captain</button><button class="chip" data-a="postopen" data-id="${sel.co}" data-w="${sel.i}">Move</button><button class="chip" data-a="giftopen" data-r="lt:${sel.co}:${sel.i}">Gift</button><button class="chip" data-a="ltdismiss" data-id="${sel.co}" data-i="${sel.i}">Back to the ranks</button>`}`) + sparBtn(s, sel.ref)
    + `<button class="btn center" data-a="ltsel" data-r="" style="margin-top:4px"><b>← All lieutenants</b></button>`;
  return `<h2>Lieutenants <span class="dim" style="font-size:16px">${esc(kindName(m))}</span></h2><p class="small muted" style="margin:0 0 8px">Tap a name. Free, except sparring (your sword training this season).</p>`
    + (L.map(x => `<button class="pcard prow" data-a="ltsel" data-r="${esc(x.ref)}"><span><b>${esc(x.l.name)}</b> <span class="small dim">cmd ${BL.cmdOf ? BL.cmdOf(x.l) : x.l.skill || 1}</span>${x.acting ? `<br><span class="small" style="color:var(--gold)">Leading the men at home this season</span>` : ""}</span><span class="dim">›</span></button>`).join("") || '<p class="small dim" style="margin:0 0 6px">None yet.</p>')
    + ((main.lts || []).length < 4 && main.captain ? `<div class="row" style="margin-top:4px"><button class="chip" data-a="capraise" data-id="${main.id}" data-lt="1">Add a lieutenant</button></div>` : "");
}
function officers(s, L) {
  const O = L.filter(c => BL.ownCo && BL.ownCo(c) && c.men > 0); if (!O.length) return "";
  const G = kindGroups(O), nl = O.filter(c => c.captain).length + O.reduce((a, c) => a + (c.lts || []).length, 0), nc = G.filter(g => !g.cos.some(c => c.captain)).length;
  // v1.7.7 (Renzio: compact, easy to read): one line per kind; tap it for the captain's details and the buttons
  const row = g => { const A = g.cos.filter(c => c.captain), m = A[0] || g.cos.find(c => !c.splitOff) || g.cos[0], kn = esc(kindName(m));
    if (!A.length) return `<div style="padding-top:6px;margin-top:6px;border-top:1px solid var(--line)"><div class="hrow small"><b class="grow">${kn}</b><span class="muted">no captain · you lead</span></div>${capCtl(s, m).replace(/^<p[^]*?<\/p>\s*/, "")}</div>`;
    return `<div style="padding-top:6px;margin-top:6px;border-top:1px solid var(--line)">${A.map(c => { const k = c.captain, hurt = BL.hurt && BL.hurt(s, k);
      return fold("cap-" + c.id, `<span class="hrow small" style="flex:1;min-width:0"><b class="grow" style="color:var(--ink)">${kn}</b><span class="muted">${esc(k.name.replace(/^(Ser|Dame) /, "").split(" ")[0])} · cmd ${k.skill || 1}${(c.lts || []).length ? ` · +${c.lts.length} lt` : ""}${hurt ? ' · <span style="color:var(--bad)">wounded</span>' : ""}</span></span>`, capDetails(s, c, k)); }).join("")}</div>`; };
  return `<div class="co"><div class="top"><b>Officers</b><span class="small muted">${nl} officer${nl === 1 ? "" : "s"}${nc ? ` · ${nc} unled` : ""}</span></div>${G.map(row).join("")}</div>`;
}
function coRows(s, L, away) {
  OFFSEC = 1; try { return coRowsIn(s, L, away); } finally { OFFSEC = 0; }   // v1.7.7 (Renzio): officers folded into each kind's line, no separate box
}
// v3.2.2 (Renzio: "always spearmen first, then archers, then cavalry"): one order for every list of kinds
const KIND_ORDER = { inf: 0, arch: 1, cav: 2 };
const kindRank = c => { const U = C.UNITS[c.type]; return U ? (c.type === "levy" ? 0.5 : KIND_ORDER[U.cls] != null ? KIND_ORDER[U.cls] : 3) : 3; };
function kindGroups(L) { const G = []; for (const c of L) { if (!(c.men > 0) && L.length > 1) continue; const k = kindKey(c); let g = G.find(x => x.k === k); if (!g) G.push(g = { k, cos: [] }); g.cos.push(c); } return G.sort((a, b) => kindRank(a.cos[0]) - kindRank(b.cos[0])); }
function coRowsIn(s, L, away) {
  return kindGroups(L).map(g => { const A = g.cos.slice().sort((a, b) => (a.splitOff ? 1 : 0) - (b.splitOff ? 1 : 0)), m = A[0], men = A.reduce((a, c) => a + c.men, 0);
    const caps = A.map(c => c.captain).filter(Boolean), own = BL.ownCo && BL.ownCo(m), lead0 = caps.length ? `${esc(shortK(caps[0].name))}, ${caps[0].acting ? "lieutenant" : "captain"} · cmd ${BL.cmdOf(caps[0])}${BL.hurt && BL.hurt(s, caps[0]) ? ' <span style="color:var(--bad)">wounded</span>' : ""}` : BL.beastCo && BL.beastCo(m) ? (S.wolf && S.wolf.alive ? `led by ${esc(S.wolf.name)}` : "") : (own ? '<span style="color:#d8ac3c">no captain</span>' : ""), lead = lead0 + (A.some(c => c.stdLost) ? `${lead0 ? " · " : ""}<span style="color:var(--bad)">standard lost</span>` : "");
    const tags = [m.offer && !m.house ? '<span class="pill good">Asks to serve</span>' : "", A.some(c => (away || []).includes(c.id)) ? "away" : ""].filter(Boolean);
    const sum = `<span style="flex:1;min-width:0;line-height:1.35"><b style="color:var(--ink)">${esc(s.title >= 4 ? kindName(m) : coLabel(s, m).replace(/ \((on a job|stayed home)\)$/, ""))} ${fmt(men)}</b><br><span class="small muted">${esc(C.VETERANCY[BL.vet(m)].name)}${lead ? ` · ${lead}` : ""}${tags.length ? ` · ${tags.join(" ")}` : ""}</span></span>`;
    const LT = own ? ltsOf(s, A) : [], capK = (A.find(c => c.captain && !c.captain.acting) || {}).captain, mid = (A.find(c => !c.splitOff) || m).id;
    const beast = BL.beastCo && BL.beastCo(m), W = S.wolf && S.wolf.alive ? S.wolf : null;
    const offs = own && beast ? `<div class="orowbtn ocap" style="cursor:default"><span class="grow"><span class="olab" style="margin:0 0 2px">Alpha</span>${W ? `<b>${esc(W.name)}</b> <span class="small dim">your ${esc(BL.tameOf(S).one)}. The pack follows no captain.</span>` : '<span class="dim">None: the pack runs without its alpha</span>'}</span></div>` : own ? `<button class="orowbtn ocap" data-a="capone" data-id="${mid}"><span class="grow"><span class="olab" style="margin:0 0 2px">Captain</span>${capK ? `<b>${esc(capK.name)}</b> <span class="small dim">cmd ${BL.cmdOf(capK)}</span>` : '<span>None yet: you lead them</span>'}</span><span class="dim">›</span></button>
      <button class="orowbtn olt" data-a="ltlist" data-id="${mid}"><span class="grow"><span class="olab" style="margin:0 0 2px">Lieutenants${LT.length ? ` · ${LT.length}` : ""}</span>${LT.length ? esc(LT.map(x => x.l.name.replace(/^(Ser|Dame) /, "").split(" ")[0]).join(", ")) : '<span class="dim">None yet</span>'}</span><span class="dim">›</span></button>` : "";
    INFOLD = 1; const body = offs + coRow(s, A.find(c => !c.splitOff) || m, away); INFOLD = 0;   // one kind, one set of details: the half out on a job rejoins at season's end
    return `<div class="co kindrow">${fold("kind-" + m.id, sum, body)}</div>`; }).join("");
}
function coGroups(s, away) {
  if (s.title < 4) return coRows(s, s.companies, away);
  const Bs = BL.bands(s), H = s.companies.filter(c => c.house), W = s.companies.filter(c => !c.house && !c.band && !c.levy), Lv = s.companies.filter(c => c.levy);
  let h = H.length ? `<h3 class="grp">Household <span class="pill gold">${fmt(H.reduce((a, c) => a + c.men, 0))}</span></h3>${coRows(s, H, away)}` : "";
  for (const id of Object.keys(Bs)) {
    const B = Bs[id], L = BL.bandCos(s, id); if (!L.length) continue;
    const left = BL.bandLeft(s, id), k = (BL.bandLead(s, id) || {}).captain, rp = BL.bandRenewPrice(s, id);
    h += `<h3 class="grp">${esc(cap1(B.name))} <span class="pill ${left <= 1 ? "bad" : ""}">${left} season${left === 1 ? "" : "s"} left</span></h3><p class="tiny dim" style="margin:0 0 4px">Paid up front, no wages${k ? ` · ${esc(k.name)}, command ${k.skill || 1}` : ""}</p>
      ${coRows(s, L, away)}
      ${left <= 2 ? `<div class="row" style="flex-wrap:wrap">${C.BAND_TERMS.map(T => `<button class="btn center" data-a="bandrenew" data-id="${id}" data-t="${T.k}" ${s.gold >= BL.bandCost(rp, T.k) ? "" : "disabled"}><b>Renew ${esc(T.name.toLowerCase())}</b><span>${fmt(BL.bandCost(rp, T.k))} gold</span></button>`).join("")}</div>` : ""}
      <button class="chip" data-a="bandrel" data-id="${id}" style="margin:2px 0 8px">${V.relAsk === id ? "Tap again: they leave, no refund" : "Release them"}</button>`;
  }
  if (Lv.length) h += `<h3 class="grp">Levies <span class="pill">home at the end of the season</span></h3>${Lv.map(c => coRow(s, c, away)).join("")}`;
  if (W.length) h += `<h3 class="grp">Sellswords on wages</h3>${coRows(s, W, away)}`;
  return h;
}
/* v1.4 (Renzio): after lordship sellswords come as named free companies on contracts, paid up front */
function bandOffersHtml(s) {
  const O = BL.bandOffers(s), K = ["infantry", "archers", "cavalry"];
  return `<p class="tiny dim" style="margin:0 0 6px">Signed for a season, a year or two years, paid now: no wages while it runs, and the longer the cheaper. You still feed them. New companies come looking each season.</p>${O.map(o => { const k = o.cap, men = K.reduce((a, t) => a + (o.men[t] || 0), 0);
    return `<div class="co"><div class="top"><b>${esc(cap1(o.name))}</b><span class="pill">${fmt(men)} men</span></div><p class="small muted" style="margin:2px 0 4px">${K.filter(t => o.men[t]).map(t => `${fmt(o.men[t])} ${esc(C.UNITS[t].plural.toLowerCase())}`).join(" · ")}. ${esc(C.GEAR[o.gear].name)}, ${esc(C.VETERANCY[BL.vet(o)].name.toLowerCase())}. ${esc(o.blurb)}</p>
      <p class="tiny" style="margin:0 0 6px">Commander <b>${esc(k.name)}</b> · command ${k.skill} · sword ${C.RANKS[k.sword || 0]}${(k.known || []).length ? ` · ${esc(k.known.map(t => C.CAPTAIN_TRAITS[t].name).join(", "))}` : ""}${(k.traits || []).length > (k.known || []).length ? " · ?" : ""}</p>
      <div class="row" style="flex-wrap:wrap">${C.BAND_TERMS.map(T => { const c = BL.bandCost(o.price, T.k); return `<button class="btn center" data-a="bandhire" data-id="${esc(o.id)}" data-t="${T.k}" ${s.gold >= c ? "" : "disabled"}><b>${esc(T.name)}</b><span>${fmt(c)} gold${T.mult < 1 ? ` · ${Math.round((1 - T.mult) * 100)}% off` : ""}</span></button>`; }).join("")}</div></div>`; }).join("") || '<p class="small dim">No free companies this season.</p>'}`;
}
// v1.7.3 (Renzio): healers' tents, like Rise of Kingdoms' hospital
function tentsCard(s) {
  if (s.title < 1) return "";
  const cap = BL.tentCap(s), used = BL.tentsUsed(s), k = BL.healCost(s), up = BL.tentsUpCost(s);
  return `<div class="card"${used ? "" : " data-empty=\"1\""}><h2>Healers' tents <span class="pill${used ? " good" : ""}">${fmt(used)} / ${fmt(cap)}</span> ${ibtn("tenthelp")}</h2>${itxt("tenthelp", "Four in ten of your fallen are only wounded. They lie here if there's room; the rest die. At season's end the healers send back everyone you can pay for (half a gold and half a measure of food a man). Those you can't pay for wait; after two seasons they're lost. Levies go home to heal.")}
    <p class="small muted" style="margin:0">${used ? `${fmt(used)} wounded. Healing them at season's end costs ${fmt(k.gold)} gold and ${fmt(k.food)} food.` : "No wounded right now."}</p>
    ${up ? `<button class="btn" data-a="tentsup" style="margin-top:6px" ${s.gold >= up ? "" : "disabled"}><b>Bigger tents</b><span>${fmt(up)} gold · room for ${fmt(Math.round(cap / (1 + 0.75 * s.tents.lvl) * (1 + 0.75 * (s.tents.lvl + 1))))}</span></button>` : ""}</div>`;
}
function barracksCard(s) {
  const K = BL.barracksInfo && BL.barracksInfo(s); if (!K) return "";
  return `<div class="card"><h2>Barracks <span class="pill">${K.n}</span> ${ibtn("barhelp")}</h2>${itxt("barhelp", "Each barracks trains up to a fifth of its holding's levies a season (150 at most) into household men, while your household has room. A spearman costs 1 gold to train, an archer 1.5, a rider 3 (horses aren't cheap). Build more in Garrisons → Build.")}
    <p class="small" style="margin:0 0 6px" id="barline">${esc(barLine(K))}</p>
    <p class="small muted" style="margin:0" id="barmixlab">${barMixLab(K.mix)}</p>
    <label class="lab" for="barA">Archers</label><input type="range" id="barA" min="0" max="100" step="5" value="${K.mix.archers}" style="width:100%" aria-label="Archers share">
    <label class="lab" for="barC">Horse</label><input type="range" id="barC" min="0" max="100" step="5" value="${K.mix.cavalry}" style="width:100%" aria-label="Horse share">
    <p class="tiny dim" style="margin:4px 0 0">Household ${fmt(BL.householdMen(s))} of ${fmt(BL.householdCap(s))}.</p><div id="localOrders">${intakeRows(s,K)}</div></div>`;
}
/* v5.7.0: what the Treasury means by "Let sellswords go" */
const goLab = (c, n) => { const v = BL.letGoSaves(c, n); return n ? `${fmt(n)} go · ${fmt(v.gold)} gold, ${fmt(v.food)} food a season` : "None"; };
function letGoSheet(s) {
  const L = BL.onWages(s), W = V.letgo || {};
  return `<h2>Let sellswords go</h2><p class="small muted" style="margin:0 0 8px">Free, and at once. Taking men on again costs a hiring fee. Your officers stay, with ten men each and the standard.</p>
    ${L.map(c => { const why = BL.letGoWhy(s, c), mx = BL.letGoMax(c), n = Math.min(mx, W[c.id] == null ? 0 : W[c.id]);
      return `<div class="card" style="margin-bottom:10px"><div class="hrow small"><b class="grow">${esc(cap1(c.name))}</b><span class="muted">${fmt(c.men)} ${esc(C.UNITS[c.type].plural)}</span></div><p class="small muted" style="margin:2px 0">${esc(C.VETERANCY[BL.vet(c)].name)}${c.captain ? ` · ${esc(c.captain.name)}` : ""} · ${fmt(BL.letGoSaves(c, c.men).gold)} gold a season</p>${why ? `<p class="small" style="margin:2px 0">${esc(why)}</p>` : `<b class="small" id="golab_${c.id}">${goLab(c, n)}</b><input type="range" data-letgo="${c.id}" min="0" max="${mx}" step="1" value="${n}" style="width:100%" aria-label="How many of ${esc(c.name)} to let go">
      <button class="btn center" data-a="letgo" data-id="${c.id}" ${n ? "" : "disabled"}><b>Let them go</b></button>`}</div>`; }).join("") || '<p class="small muted">Nobody here is on wages but your own household.</p>'}`;
}
/* v1.4.1 (Renzio): call up your own levies for a season */
function musterCard(s) {
  if (s.title < 4 || !BL.musterRoom) return "";
  const room = BL.musterRoom(s), why = BL.canMuster(s), L = BL.levyCos(s), n = Math.min(room, V.musterN == null ? Math.round(room / 2) : V.musterN);
  return `<div class="card"><h2>Muster your levies ${ibtn("musthelp")}</h2>${itxt("musthelp", "Call up farmers and townsmen from the holdings you rule yourself, up to a quarter of each holding's levies, for one season. About 85% spears, 15% hunters with their own bows, no horse; green and in rags. Their keep is half a gold a man, paid now. While they're away those holdings pay less rent and grow less food, and the people grumble (more at harvest). They go home at the end of the season; the dead don't.")}
    ${L.length ? `<p class="small muted" style="margin:0">${fmt(L.reduce((a, c) => a + c.men, 0))} of your levies are with the army. They go home at the end of the season.</p>` : why ? `<p class="small muted" style="margin:0">${esc(why)}</p>` : room <= 0 ? `<p class="small muted" style="margin:0">Your holdings have no levies to spare.</p>` : `
    <div class="hrow small"><span class="grow">Call up</span><b id="mustlab">${fmt(n)} of ${fmt(room)} · ${fmt(BL.musterCost(n))} gold</b></div>
    <input type="range" id="musterN" min="0" max="${room}" step="${Math.max(1, Math.round(room / 50))}" value="${n}" style="width:100%" aria-label="Levies to call up">
    <button class="btn primary center" data-a="muster" ${n > 0 && s.gold >= BL.musterCost(n) ? "" : "disabled"}><b>Call them up</b><span>For this season</span></button>`}</div>`;
}
function tabArmy(s) {
  const men = BL.men(s), away = BL.awayCompanies(s);
  const B = { forces: "", cos: "", gar: "", hollow: "" };
  // v2.7.4 (UI redesign): your forces as a few numbers you can read at a glance, then what you do with them as rows
  const fs = BL.foodSeasons(s), hcap = s.title >= 4 && BL.householdCap ? BL.householdCap(s) : 0;
  const st = (k, v, sub, cls) => `<div class="stat${cls ? " " + cls : ""}"><div class="k">${k}</div><div class="v">${v}</div>${sub ? `<div class="tiny dim">${sub}</div>` : ""}</div>`;
  let h = `<div class="card"><h2>Your forces</h2><div class="grid2 st3 fstats">${st("Men", fmt(men), `${s.companies.filter(c => c.men > 0).length} compan${s.companies.filter(c => c.men > 0).length === 1 ? "y" : "ies"}`)}${st("Wages", fmt(Math.round(BL.wages(s))), "gold a season")}${st("Food", fs < 1 && s.food > 0 ? "<1" : fmt(fs), `season${fs === 1 ? "" : "s"} · ${fmt(BL.foodNeed(s))} eaten each`, men && fs <= 1 ? "warnv" : "")}${s.title >= 4 ? st("Banners", fmt(BL.musterTotal(s)), "would answer") : ""}${hcap ? st("Household", `${fmt(BL.householdMen(s))}`, `of ${fmt(hcap)} you can keep`) : ""}${st("Battles", `${s.wins}–${s.losses}`, "won–lost")}</div>
    ${hcap && BL.holdHousehold ? fold("hcap", `<span class="tiny dim">Where your household cap comes from</span>`, `<p class="tiny dim" style="margin:0">Title ${fmt(C.HOUSEHOLD_CAP[Math.min(6, s.title)] || 0)}${BL.direct(s).map(id => ` + ${esc(HNm(id))} ${fmt(BL.holdHousehold(id))}`).join("")}</p>`) : ""}
    ${s.title >= 1 ? `<div class="tiles rows" style="margin-top:10px"><button class="tile grpt" data-a="sheet" data-s="recruit"><b>Recruit</b><i class="dim">hire men</i></button><button class="tile grpt" data-a="sheet" data-s="orders"><b>Standing orders</b><i class="dim">what they do unasked</i></button>${s.title >= 1 && BL.pop(s) && men ? menRow(s) : ""}</div>` : BL.canFound(s) ? `<button class="btn primary" data-a="sheet" data-s="found" style="margin-top:10px"><b>Found your company</b><span>15 gold. Choose a name and a banner.</span></button>` : `<p class="small muted">You have no company yet. Earn 5 renown and 15 gold, then found one.</p>`}</div>`;
  if (s.companies.length) {
    const mix = ["infantry", "archers", "cavalry"].map(t => [t, s.companies.filter(c => c.type === t).reduce((a, c) => a + c.men, 0)]).filter(x => x[1] > 0);
    B.cos += `<div class="card" data-lead="1" data-rows=":scope > :not(h2):not(.itxt):not([data-k=standouts])">${oneCo(s) ? `<h2>${esc(s.company.name)}</h2><p class="small muted" style="margin:0 0 6px">${mix.map(([t, n]) => `${fmt(n)} ${esc(C.UNITS[t].plural.toLowerCase())}`).join(" · ")}. One company, yours; each kind fights as its own block.</p>` : `<h2>Companies and captains ${ibtn("rolehelp")}</h2>${itxt("rolehelp", "Each kind has its job. Spearmen hold a cavalry charge: +25% against horse in the opening and the clash. Archers loose a free volley before the lines meet, but falter with no line in front of them. Cavalry run down the beaten: more of the enemy die in a rout. Free companies come under their own banner and captain; their wages are paid up front for the whole contract.")}`}${coGroups(s, away)}
      ${s.realm.standouts.length ? fold("standouts", `Veterans who stood out <span class="pill">${s.realm.standouts.length}</span>`, `<p class="small muted" style="margin:4px 0">Make one a captain or lieutenant from any kind's pop-up, or a castellan.</p>` + s.realm.standouts.map(v => `<p class="small" style="margin:4px 0"><b>${esc(v.name)}</b> ${dubChip(s, "vet:" + v.id, v, true)} <span class="muted">command ${v.skill}${v.back ? `, back in the ranks of your ${esc(v.back.toLowerCase())}` : v.from ? `, noticed ${/^(Clear|Guard|Defend|Hold|Fight) /.test(v.from) ? "on a job" : `at ${esc(v.from)}`}` : ""}</span></p>`).join("")) : ""}</div>`;
  }
  if (s.title >= 4) {
    const D = BL.direct(s);
    B.gar += `<div class="card"><h2>Garrisons and castellans ${ibtn("i-garrisonsand2")}</h2>${itxt("i-garrisonsand2", `Holdings you rule directly. Garrison men cost 2 gold to raise and 0.6 a season. A siege lasts longer with more men and a better castellan.`)}${D.length ? "" : `<p class="small muted" style="margin:6px 0 0">You rule no holding directly right now.</p>`}${D.map(id => { const r = s.realm.hold[id], c = r.cast;
      return `<div class="co"><div class="top"><b>${esc(HNm(id))}</b>${BL.seatOf && BL.seatOf(s) === id ? ' <span class="pill gold">Your seat</span>' : ""}<span class="small muted">holds ~${BL.holdout(s, id)} seasons</span></div>${BL.seatOf && BL.seatOf(s) !== id ? `<button class="chip" data-a="moveseat" data-id="${id}" style="margin:4px 0">Make it your seat</button>` : ""}
      <div class="small muted">${fmt(r.gar)} men · ${c ? `${esc(c.name)} (command ${c.skill})` : "no castellan"}</div>${srcLine(s, id)}
      <div class="row" style="margin-top:4px"><button class="btn center" data-a="gar" data-id="${id}" data-d="-50" ${r.gar > 0 ? "" : "disabled"}><b>−50</b></button><button class="btn center" data-a="gar" data-id="${id}" data-d="50"><b>+50</b><span>100 gold</span></button><button class="btn center" data-a="castopen" data-id="${id}"><b>Castellan</b></button><button class="btn center" data-a="buildopen" data-id="${id}"><b>Build</b><span>${BL.slotsUsed(s, id)}/${BL.buildLimit(s,id)}</span></button>${BL.grantables && BL.grantables(s).includes(id) ? `<button class="btn center" data-a="grantopen" data-id="${id}"><b>Grant</b><span>Make a lord</span></button>` : ""}</div></div>`; }).join("")}${D.length && BL.upkeep(s) > 0 ? `<p class="tiny dim" style="margin:6px 0 0">Buildings cost ${fmt(BL.upkeep(s))} gold a season in upkeep.</p>` : ""}</div>`;
  }
  B.cos += squiresCard(s) + rollRow(s);
  if (s.origin) {
    B.hollow += unburiedCard(s);
  }
  h += barracksCard(s) + tentsCard(s) + musterCard(s);   // v2.7.4: your men's rules moved into a row above (menRow) that opens them   // v1.5.1 (Renzio): levies are the last resort, so they sit at the bottom
  return sections(s, "army", [["forces", "Forces", h], ["cos", "Companies", B.cos], ["gar", "Garrisons", B.gar], ["hollow", "The Unburied", B.hollow]]);
}
// v2.7.4 (UI redesign): how you treat your men, in one row: where they stand, and your three rules; tap to change them
function menRow(s) {
  const p = BL.pop(s), rule = k => C.HABITS[k].opts[p[k]].name.toLowerCase();
  return `<button class="tile grpt" data-a="sheet" data-s="menrules"><b>Your men <span class="pill">${esc(BL.bondTier(p.bond))}</span><span class="cosug">${esc(cap1(rule("table")))} · ${esc(rule("spoils"))} · ${esc(rule("disc"))}</span></b><i class="dim">change</i></button>`;
}
/* v0.7.0: the Unburied, your army of the dead: ranks, the marshal, patrols in the deep Hollow */
function wolfCard(s) {
  const w = BL.wolf(s); if (!w) return "";
  const T = BL.tameOf(s);
  if (!w.alive) return `<div class="card" data-empty="1"><h2>${esc(w.name)} <span class="pill">gone</span></h2><p class="small muted" style="margin:0">Your ${esc(T.one)}. Gone now, but the ${esc(T.pack.toLowerCase())} remembers.</p></div>`;
  const age = Math.floor((s.turn - w.born) / 4), pack = s.companies.find(c => c.type === T.unit), yrs = T.grow / 4;
  const ren = V.beastRen ? `<div class="row" style="gap:6px;margin-top:8px"><input type="text" id="beastrename" maxlength="24" placeholder="${esc(w.name)}" autocomplete="off" autocapitalize="words" spellcheck="false" style="flex:1"><button class="btn center" data-a="beastname" style="flex:0 0 auto;width:auto"><b>Save</b></button></div>` : "";
  return `<div class="card"><h2 style="display:flex;align-items:center;gap:8px">${esc(w.name)} <span class="pill">${BL.wolfGrown(s) ? "Grown" : cap1(T.young === "egg" ? "hatchling" : T.young)}</span><button class="chip" data-a="beastren" style="margin-left:auto;font:500 14px Inter,system-ui,sans-serif;color:var(--soft)">${V.beastRen ? "Cancel" : "Rename"}</button></h2><p class="small muted" style="margin:0">Your ${esc(T.one)}, ${age ? `${age} year${age === 1 ? "" : "s"} old` : "a few months old"}. ${BL.wolfGrown(s) ? `${cap1(T.size)}; goes everywhere you go and ${esc(T.what)} in a fight (+${T.pow} sword power).` : `Grown in ${yrs === Math.round(yrs) ? yrs : yrs.toFixed(1)} years. Then it fights beside you.`}${pack ? ` ${esc(pack.name)}: ${fmt(pack.men)} ${esc(C.UNITS[T.unit].plural)}.` : BL.wolfGrown(s) && s.title < 4 ? ` With lands of your own, more ${esc(C.UNITS[T.unit].plural)} would gather around it.` : ""}</p>${ren}</div>`;
}
// v5.3.0: the roll. Captains who fell, those who stopped, and who took their place
function rollRow(s) { const r = s.roll, n = r ? r.fell.length + r.done.length : 0; return n ? `<div class="card"><button class="orowbtn" data-a="rollopen"><span class="grow"><b>The roll</b><br><span class="small muted">${r.fell.length ? `${r.fell.length} captain${r.fell.length === 1 ? "" : "s"} fallen` : ""}${r.fell.length && r.done.length ? " · " : ""}${r.done.length ? `${r.done.length} gone home` : ""}</span></span><span class="dim">›</span></button></div>` : ""; }
function sheetRoll(s) {
  const r = s.roll || { fell: [], done: [] }, W = { yard: "keeps the yard", reeve: "went to be a reeve", fire: "has a chair by the fire", word: "left over a broken promise" };
  const row = f => `<div class="co"><div class="top"><b>${esc(f.name)}</b><span class="small muted">${esc(f.d)}</span></div><p class="small muted" style="margin:2px 0 0">${f.how === "fell" ? `Fell at ${esc(f.at)}` : esc(W[f.how] || "").replace(/^./, c => c.toUpperCase())}${f.battles ? `, after ${f.battles} battle${f.battles === 1 ? "" : "s"} with` : ", leading"} ${esc(f.co)}.${f.next ? ` ${esc(f.next)} took the place.` : ""}</p></div>`;
  const sec = (k, n, L) => [k, n, L.length ? more("roll" + k, L.slice().reverse().map(row)) : `<p class="small muted">Nobody yet.</p>`, L.length];
  return `<h2>The roll</h2><p class="small muted">Captains who mattered to you, and who came after.</p>${ptabs("roll", [sec("fell", "Fallen", r.fell), sec("done", "Went home", r.done)])}<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
}
function squiresCard(s) {
  if (!BL.squires || (s.title < 4 && !(BL.isKnight(s) || BL.squires(s).length))) return ""; const Q = BL.squires(s);
  const tutors = [["you", "You"]].concat((s.court ? s.court.wall : []).map(w => [String(w.id), w.name.replace(/,.*$/, "")]));
  return `<div class="card"><h2>Squires <span class="pill">${Q.filter(q => !q.kept).length} of ${BL.squireCap(s)}</span> ${ibtn("sqhelp")}</h2>${itxt("sqhelp", "Lords' children and promising commoners ask to squire in your hall, around 10 to 12 years old. Put each with a knight of your Pillars, or yourself: they learn that knight's sword, and their ways, good or bad. They're knighted at 16, or earlier after a proven deed in battle. A seat among the Pillars needs 15 at least, and under 18 only with a deed. A great house's child raised here will remember it when they rule.")}
    ${Q.map(q => { const t = BL.sqTutor(s, q); return `<div class="co"><div class="top"><b>${esc(q.name)}</b><span class="pill">${BL.sqAge(s, q)} · Sword ${C.RANKS[Math.floor(q.rank)]}</span></div><p class="small muted" style="margin:2px 0 4px">${q.hurt > s.turn ? `<span class="bad">Healing.</span> ` : ""}Bond ${q.bond || 0}.${q.rides ? " Rides with you." : ""} ${q.from.startsWith("house:") ? `Of House ${esc(C.HOUSES[q.from.slice(6)].name)}.` : q.from.startsWith("lord:") ? `A sworn lord's child.` : "A commoner."} ${t ? `Squires for ${t.you ? "you" : esc(t.name)}.` : "No knight yet: they learn slowly."}${q.habits.length ? ` Picking up: ${q.habits.map(h => esc((C.CONSCIENCE[h] || C.FLAWS[h] || { name: h }).name.toLowerCase())).join(", ")}.` : ""}${q.deed ? " Proven in battle." : ""}</p>
      </div>`; }).join("") || '<p class="small dim" style="margin:0">None yet. Offers come in the spring.</p>'}${Q.length ? `<button class="btn center" data-a="sheet" data-s="squires" style="margin-top:6px"><b>Squire actions</b></button>` : ""}</div>`;
}
// v2.6.4: the greater dead who can be Marshal, under the death knights
function greaterDead(s) {
  const G = BL.marshalCands ? BL.marshalCands(s) : []; if (!G.length) return "";
  return `<div class="olab" style="margin-top:12px">The greater dead</div><p class="tiny dim" style="margin:0 0 6px">Fallen legends, revenants who could command and warrior sovereigns can be Marshal too.</p>` + G.map(c => `<div class="co"><div class="top"><b>${esc(c.name)}</b><span class="pill hollow">${esc(BL.marshalWhat(c))} · ${Math.round(c.pw || 0)}</span></div>${marshalBtn(s, c)}</div>`).join("");
}
function dksSheet(s) {
  const H = BL.ub(s); BL.syncDK(s); const M = BL.marshal(s), i = V.dkSel;
  if (i != null && H.dkNames[i] != null) return `<h2>${i === H.dkNames.indexOf(M) ? "Marshal" : "Death knight"}</h2>${dkCard(s, H.dkNames[i], i, M)}<button class="btn center" data-a="dksel" data-i="" style="margin-top:6px"><b>← All death knights</b></button>`;
  // v2.8.22 (polish; 30+ knights made a 2,500px list): one tab per rank, most blooded first, the greater dead in their own tab
  const row = k => { const n = H.dkNames[k]; return `<button class="pcard prow" data-a="dksel" data-i="${k}"><span><b>${esc(n)}</b> <span class="small dim">${Math.floor(H.dkXp[k] || 0)} battle${Math.floor(H.dkXp[k] || 0) === 1 ? "" : "s"}</span>${n === M ? ` <span class="small" style="color:#b9a8ff">· Marshal</span>` : ""}</span><span class="dim">›</span></button>`; };
  const ix = H.dkNames.map((n, k) => k).sort((a, b) => (H.dkXp[b] || 0) - (H.dkXp[a] || 0)), ranks = [...new Set(ix.map(k => BL.ubTitle(H.dkXp[k] || 0)))];
  const gd = greaterDead(s);
  return `<h2>Death knights</h2><p class="small muted" style="margin:0 0 8px">Tap a name. Free: nothing here uses an action.</p>` + ptabs("dks", ranks.map(r => { const L = ix.filter(k => BL.ubTitle(H.dkXp[k] || 0) === r); return [r, ({ "Grave Captain": "Captains", "Bound Blade": "Blades" })[r] || r, L.slice(0, 8).map(row).join("") + (L.length > 8 ? fold("dks-more-" + r, `<span class="small">${L.length - 8} more</span>`, L.slice(8).map(row).join(""), "row-fold") : ""), L.length]; }).concat(gd ? [["greater", "Greater", gd, null]] : []), { first: ranks[0] }) + yardBtn(s, "Set your dead against each other, or against the living. See who should lead them.");
}
// v1.8.0 (Renzio): captains and lieutenants in their own pop-up, each on a card; knighting, promoting and relieving cost no action
function officersSheet(s) {
  const O = s.companies.filter(c => BL.ownCo && BL.ownCo(c) && c.men > 0), G = kindGroups(O).filter(g => !V.offK || g.k === V.offK);
  const one = g => { const A = g.cos.slice().sort((a, b) => (a.splitOff ? 1 : 0) - (b.splitOff ? 1 : 0)), m = A[0];
    return `<div class="lt-sec">${esc(kindName(m))} <span class="dim">${fmt(A.reduce((a, c) => a + c.men, 0))}</span></div>` + (A.some(c => c.captain) ? A.filter(c => c.captain).map(c => capDetails(s, c, c.captain)).join("") : capCtl(s, A.find(c => !c.splitOff) || m)); };
  // v1.8.34: one kind at a time (tabs), unless you opened it from a kind
  return `<h2>Officers</h2><p class="small muted" style="margin:0 0 6px">Free: none of this uses an action.</p>` + ((V.offK ? G.map(one).join("") : ptabs("off", G.map(g => [g.k, cap1(kindName(g.cos[0]).replace(/^(Household|Sellsword|Levy) /, "")), one(g), null]))) || '<p class="small dim">No companies of your own yet.</p>')
    + (V.offK ? `<button class="btn center" data-a="offopen" data-k="" style="margin-top:10px"><b>All officers</b></button>` : "") + yardBtn(s, "Spar two of your officers, or anyone of yours. See who's best.");
}
function offTile(s) { return s.companies.some(c => BL.ownCo && BL.ownCo(c) && c.men > 0) ? `<button class="tile" data-a="offopen" data-k=""><b>Officers</b></button>` : ""; }
// v1.7.9 (Renzio): squire actions live in their own pop-up, like Train and Fight and explore
function sqTile(s) { if (!BL.squires || !BL.squires(s).length) return ""; const Q = BL.squires(s), ok = Q.filter(q => !BL.canSpar(s, q)).length;
  return `<button class="tile grpt${ok ? "" : " no"}" data-a="sheet" data-s="squires"><b>Squires</b><i class="dim">${ok} of ${Q.length} ready</i></button>`; }
function squiresSheet(s) {
  const Q = BL.squires(s), tutors = [["you", "You"]].concat((s.court ? s.court.wall : []).map(w => [String(w.id), w.name.replace(/,.*$/, "")]));
  return `<h2>Squires</h2>` + Q.map(q => { const t = BL.sqTutor(s, q), why = BL.canSpar(s, q), young = BL.sqAge(s, q) < 12, mv = BL.canMoveSquire(s, q), M = V.sqMove && V.sqMove.id === q.id ? V.sqMove : null;
    const opts = tutors.filter(([id]) => String(q.knight) !== id).slice(0, 4);
    return `<div class="co"><div class="top"><b>${esc(q.name)}</b><span class="pill">${BL.sqAge(s, q)} · Sword ${C.RANKS[Math.floor(q.rank)]}</span></div>
      <p class="small muted" style="margin:2px 0 2px">${q.hurt > s.turn ? `<span class="bad">Healing.</span> ` : ""}Bond ${q.bond || 0}. Taught by ${t ? (t.you ? "you" : esc(t.name)) : "no one"}.</p>
      <p class="small" style="margin:0 0 6px">${BL.sqTalentKnown(s, q) ? `Talent <b style="color:var(--gold)">${esc(C.SQ_TALENTS[BL.sqTalent(s, q)].name)}</b> <span class="dim">· grows into ${esc(C.SQ_TALENTS[BL.sqTalent(s, q)].grows)}</span>` : '<span class="dim">Their talent isn\'t clear yet. Teach them and watch.</span>'}<br><span class="tiny dim">Command ${BL.sqSkill(s, q, "command")} · Statecraft ${BL.sqSkill(s, q, "state")} · Whispers ${BL.sqSkill(s, q, "whisper")} · Letters ${BL.sqSkill(s, q, "letters")} (of 10)</span></p>
      <div class="row"><button class="btn center" data-a="sqspar" data-id="${q.id}" ${why ? "disabled" : ""}><b>Spar</b><span>${esc(why || "1 action. Skill and bond up, sword xp for you.")}</span></button>
      ${(() => { const tw = BL.canSqTrain(s, q); return `<button class="btn center" data-a="sqcouncil" data-id="${q.id}" ${tw ? "disabled" : ""}><b>Sit at council</b><span>${esc(tw || "1 action. Statecraft.")}</span></button><button class="btn center" data-a="sqletters" data-id="${q.id}" ${tw ? "disabled" : ""}><b>Carry my letters</b><span>${esc(tw || "1 action. Whispers and letters.")}</span></button>${BL.sqDrill ? `<button class="btn center" data-a="sqdrill" data-id="${q.id}" ${tw || !s.companies.some(c => c.men > 0) ? "disabled" : ""}><b>Drill the companies</b><span>${esc(tw || (s.companies.some(c => c.men > 0) ? "1 action. Command." : "No companies to drill."))}</span></button>` : ""}`; })()}
      <button class="btn center" data-a="sqride" data-id="${q.id}" ${!q.rides && young ? "disabled" : ""}><b>${q.rides ? "Leave at home" : "Ride with me"}</b><span>${q.rides ? "They ride to your battles now." : young ? "12 at least." : "Learn faster in battle, may earn a deed, may be hurt."}</span></button></div>
      ${M ? `<div class="tiledet"><p class="small" style="margin:0">Send ${esc(q.name)} to ${esc((tutors.find(x => x[0] === M.k) || [0, "?"])[1])}? You can only change a squire's teacher once a year.</p><div class="row"><button class="btn primary center" data-a="sqmove" data-id="${q.id}" data-k="${esc(M.k)}"><b>Confirm</b></button><button class="btn center" data-a="sqmovepick" data-id=""><b>Cancel</b></button></div></div>`
      : q.knight == null ? `<p class="small" style="margin:6px 0 2px">Choose a teacher</p><div class="row">${opts.map(([id, n]) => `<button class="chip" data-a="sqmovepick" data-id="${q.id}" data-k="${id}">${esc(n)}</button>`).join("")}</div>` : opts.length ? fold(`sqmv-${q.id}`, `<span class="small">Change teacher</span>`, mv ? `<p class="small dim" style="margin:4px 0">${esc(mv)}</p>` : `<div class="row">${opts.map(([id, n]) => `<button class="chip" data-a="sqmovepick" data-id="${q.id}" data-k="${id}">${esc(n)}</button>`).join("")}</div>`) : ""}</div>`; }).join("");
}
// v2.7.3 (Renzio: "background story and details for the unique Unburied, like the Pillars have"): the Book of the Dead
function sheetDeadBook(s) {
  const P = (BL.dbSync(s) || []).slice(), U = BL.dbUniques(s), close = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  const ORDER = ["sovereign", "fallen legend", "death knight", "revenant", "beast", "wight", "bone giant"];
  const live = P.filter(p => !p.end).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)), gone = P.filter(p => p.end).reverse();
  const page = p => { const u = U.find(x => x.k === p.k), L = u ? BL.dbLife(s, u) : null, M = BL.marshal && BL.marshal(s) === p.name, H = s.hollow;
    const rank = u && u.kind === "death knight" ? `${BL.ubTitle(H.dkXp[u.dk] || 0)} · ${H.dkXp[u.dk] || 0} battle${(H.dkXp[u.dk] || 0) === 1 ? "" : "s"}` : u && u.c && u.c.fl ? `${BL.flRankName(u.c)} · strength ${Math.round(u.c.pw)}` : u && u.c && u.c.sov && BL.sovRankName ? `${BL.sovRankName(s, u.c.sov)}` : u && u.c ? `strength ${Math.round(u.c.pw || C.CREATURES[u.c.key].power)}` : "";
    return fold("db-" + p.k, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(p.name)}</b> <span class="small dim">${esc(p.kind)}</span></span>${M ? '<span class="pill gold">Marshal</span>' : p.end ? '<span class="pill">Gone</span>' : ""}</span>`,
      `${L && L.life ? `<p class="small" style="margin:4px 0">${esc(L.life)}</p>` : ""}${L && L.temper ? `<p class="small muted" style="margin:2px 0"><i>${esc(L.temper)}</i></p>` : ""}${L && L.want ? `<p class="small muted" style="margin:2px 0">${esc(L.want)}</p>` : ""}
      <p class="small" style="margin:6px 0 2px">${p.rz ? `Raised ${esc(p.rz)}.` : "Raised before the Book was kept."}${rank ? ` <span class="muted">${esc(rank)}.</span>` : ""}</p>
      ${p.deeds.length ? `<ul class="small" style="margin:4px 0 4px 16px;padding:0">${p.deeds.slice(-8).map(d => `<li style="margin:2px 0">${esc(d)}</li>`).join("")}</ul>` : `<p class="tiny dim" style="margin:2px 0">Nothing written yet.</p>`}
      ${p.end ? `<p class="small" style="margin:4px 0"><b>${esc(p.end.t)}</b> <span class="dim">${esc(p.end.d)}</span></p>` : ""}`); };
  return `<h2>The Book of the Dead ${ibtn("i-dbook")}</h2>${itxt("i-dbook", "Every one of your dead with a name of their own: who they were, how they died, how they came to you, and what they've done since. Only you can read it.")}
    ${live.length || gone.length ? sections(s, "dbook", [["sov", "Sovereigns", ["sovereign"]], ["leg", "Legends", ["fallen legend"]], ["dk", "Death knights", ["death knight"]], ["rev", "Revenants", ["revenant", "wight"]], ["beast", "Beasts", ["beast", "bone giant"]]]
      .map(([k, n, kinds]) => { const L = live.filter(p => kinds.includes(p.kind) || (k === "beast" && !ORDER.includes(p.kind))); return [k, `${n} ${L.length}`, more("db-" + k, L.map(page), 10)]; }).concat([["gone", `Gone ${gone.length}`, more("db-gone", gone.map(page), 10)]])) : '<p class="small dim">None yet.</p>'}${close}`;
}
function unburiedCard(s) {
  const H = BL.ub(s); BL.syncDK(s); const M = BL.marshal(s);
  const ix = H.dkNames.indexOf(M), nk = H.dkNames.length, FM = BL.flMarshal ? BL.flMarshal(s) : null;   // v2.6.4: a fallen legend can be Marshal
  // v1.8.1 (Renzio): same pattern as captains: a Marshal row and a Death knights row, each opens a pop-up
  const knights = nk || FM || (BL.marshalCands && BL.marshalCands(s).length) ? `<button class="orowbtn omar" data-a="dksopen" data-i="${ix}"><span class="grow"><span class="olab" style="margin:0 0 2px">Marshal</span>${M ? `<b>${esc(M)}</b> <span class="small dim">${esc(FM ? BL.marshalWhat(FM) : BL.ubTitle(H.dkXp[ix] || 0))}</span>` : '<span class="dim">None yet: name one</span>'}</span><span class="dim">›</span></button>
    <button class="orowbtn odk" data-a="dksopen" data-i=""><span class="grow"><span class="olab" style="margin:0 0 2px">Death knights · ${nk}</span>${esc(H.dkNames.slice(0, 5).map(shortNm).join(", "))}${H.dkNames.length > 5 ? ` <span class="dim">and ${H.dkNames.length - 5} more</span>` : ""}</span><span class="dim">›</span></button>` : "";
  return `<div class="card" style="border-color:#4b4285"><h2>${esc(cap1(C.ARMY_NAME))} <span class="pill hollow">${fmt(BL.hollowUsed(s))} / ${fmt(BL.dominion(s))}</span> ${ibtn("ubhelp")}</h2>${itxt("ubhelp", "Your dead rest in the Hollow until you summon them. Only you know it exists. Anyone with a soul can be raised; dead that are destroyed are gone for good. Death knights earn ranks in battle (Bound Blade at 3, Grave Captain at 8), and each rank makes the host stronger; the marshal adds a tenth more when they come. From a field of dead you can also bind whole companies: bone archers (D rank), grave riders (C), a bone giant (B); a champion as a wight (C), who drives the lesser dead; and your own fallen as revenants (C).")}
    <dl class="kv">${Object.keys(C.HOLLOW).map(k => { const a = k === "skeleton" ? H.armSk : k === "ghoul" ? H.armGh : 0; return `<dt>${C.HOLLOW[k].name}</dt><dd>${fmt(s.hollow[k] || 0)}${a ? ` <span class="dim">(${fmt(Math.min(a, s.hollow[k] || 0))} in mail)</span>` : ""}</dd>`; }).join("")}${creRows(s)}</dl>${knights}${sovBlock(s)}${BL.dbUniques && BL.dbUniques(s).length ? `<button class="orowbtn" data-a="sheet" data-s="deadbook" style="margin-top:8px"><span class="grow"><span class="olab" style="margin:0 0 2px">The Book of the Dead</span><span class="small dim">${BL.dbUniques(s).length} with names of their own: who they were, and what they've done for you</span></span><span class="dim">›</span></button>` : ""}</div>
    <div class="card"><h2>Patrols in the deep Hollow ${ibtn("patrolhelp")}</h2>${itxt("patrolhelp", "Skeletons you post down in the deep Hollow keep watch there. Now and then they bring back lost souls, grave goods, the old smiths' marks, or warnings of what's gathering in the north. Sometimes something down there takes a few. More of them, and a marshal, means more finds. They can't carry starfall iron: it burns the dead.")}
      <p class="small" style="margin:0 0 6px">${fmt(H.patrol)} on patrol</p><div class="row"><button class="btn center" data-a="patrol" data-n="-25" ${H.patrol ? "" : "disabled"}><b>−25</b><span>call home</span></button><button class="btn center" data-a="patrol" data-n="25" ${(H.skeleton || 0) >= 1 ? "" : "disabled"}><b>+25</b><span>send skeletons</span></button></div></div>`;
}
// v1.8.13 (Renzio): the Hollow sovereigns, one card each: rank, loyalty, what they do
// v1.8.14: fallen legends (your great dead), the same shape as the sovereigns
// v2.6.4 (Renzio): a fallen legend, a commanding revenant or a warrior sovereign can be Marshal of the Unburied
function marshalBtn(s, c) {
  if (!c || !BL.marshalCands || !BL.marshalCands(s).includes(c)) return "";
  if (BL.flMarshal(s) === c) return `<p class="small" style="margin:3px 0"><b>★ Marshal of ${esc(C.ARMY_NAME)}</b> <span class="muted">Your dead fight a tenth harder with ${c.sex === "f" ? "her" : c.sex === "m" ? "him" : "them"} out, and patrols find more.</span></p>`;
  const cur = BL.marshal(s);
  return `<button class="btn" data-a="flmarshal" data-n="${esc(c.name)}"><b>Make ${esc(c.name.replace(/^(Ser|Dame|Lord|Lady|the) /i, "").split(" ")[0])} Marshal</b><span>${cur ? `Instead of ${esc(cur.replace(/^(Ser|Dame|Lord|Lady) /, ""))}` : "Free"}</span></button>`;
}
function flBlock(s) {
  const L = BL.fallenLegends ? BL.fallenLegends(s) : []; if (!L.length) return "";
  return `<div class="olab" style="margin-top:10px">Fallen legends · ${L.length}</div>` + L.map((c, i) => { const K = C.FL_KINDS[c.fl.kind], r = BL.flRank(c), nx = C.SOV_RANKS[r + 1];
    return fold("fl-" + i, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(c.name)}</b> <span class="small dim">${esc(BL.flRankName(c))}</span>${bar(c.fl.loyal, 100, c.fl.loyal < 25 ? "#b0574f" : "#8f84d8")}</span><span class="pill hollow">${Math.round(c.pw)}</span></span>`,
      `<dl class="kv"><dt>Was</dt><dd>${esc(c.was || "")}</dd><dt>Rank</dt><dd>${esc(BL.flRankName(c))}${nx ? ` · ${c.fl.xp}/${nx[0]} battles to ${esc(nx[1])}` : ""}</dd><dt>Loyalty</dt><dd>${Math.round(c.fl.loyal)}${c.fl.loyal < 25 ? " · sulking: won't come when you call" : ""}</dd></dl>
      <p class="small" style="margin:3px 0"><b>${esc(K.name)}</b> <span class="muted">${esc(K.text)}</span></p>
      ${marshalBtn(s, c)}
      ${c.fl.loyal < 60 ? `<button class="btn" data-a="flmend" data-n="${esc(c.name)}" ${s.hero.mana >= 20 ? "" : "disabled"}><b>Sit with ${esc(c.name.replace(/^(Ser|Dame|Lord|Lady) /, "").split(" ")[0])}</b><span>20 mana. +20 loyalty. Free: doesn't use your season.</span></button>` : ""}`, "row-fold"); }).join("");
}
function sovBlock(s) {
  if (!BL.sovOwned) return flBlock(s); const own = BL.sovOwned(s); if (!own.length) return flBlock(s);
  return `<div class="olab" style="margin-top:10px">Sovereigns · ${own.length}</div>` + own.map(id => { const S = C.SOVS[id], st = BL.sovSt(s, id), r = BL.sovRank(s, id), nx = C.SOV_RANKS[r + 1];
    return fold("sov-" + id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(BL.sovName(s, id))}</b> <span class="small dim">${esc(BL.sovRankName(s, id))}</span>${bar(st.loyal, 100, st.loyal < 25 ? "#b0574f" : "#8f84d8")}</span><span class="pill hollow">${Math.round(S.power * (1 + 0.25 * r))}</span></span>`,
      `<dl class="kv"><dt>Rank</dt><dd>${esc(BL.sovRankName(s, id))}${nx ? ` · ${st.xp || 0}/${nx[0]} battles to ${esc(nx[1])}` : ""}</dd><dt>Loyalty</dt><dd>${Math.round(st.loyal)}${st.loyal < 25 ? " · sulking: won't come when you call" : ""}</dd></dl>
      <p class="small" style="margin:3px 0"><b>Always</b> <span class="muted">${esc(S.always)}</span></p><p class="small" style="margin:3px 0"><b>In battle</b> <span class="muted">${esc(S.battle)}</span></p><p class="small" style="margin:3px 0"><b>For you</b> <span class="muted">${esc(S.world)}</span></p><p class="small" style="margin:3px 0"><b>Top rank</b> <span class="muted">${esc(S.top)}</span></p>
      ${marshalBtn(s, s.hollow.creatures.find(x => x.sov === id))}
      ${st.loyal < 60 ? `<button class="btn" data-a="sovmend" data-id="${id}" ${s.hero.mana >= 20 ? "" : "disabled"}><b>Sit with ${esc(BL.sovName(s, id).replace(/^the /, ""))}</b><span>20 mana. +20 loyalty. Free: doesn't use your season.</span></button>` : ""}`, "row-fold"); }).join("") + flBlock(s);
}

/* v2.8.22 (polish): the Unburied card groups its creatures by kind (late in a reign it listed 40+ rows, one per name):
   one row a kind, the count, the strongest three by name, "N more" (the Book of the Dead has everyone). */
function creRows(s) {
  const kindOf = c => { const K = C.CREATURES[c.key]; return K.dead ? (K.sov ? "Sovereigns" : c.key === "fallenlegend" ? "Fallen legends" : c.key === "revenant" ? "Revenants" : c.key === "wight" ? "Wights" : c.key === "bonegiant" ? "Bone giants" : K.name) : "Beasts"; };
  const pw = c => Math.round(BL.crePow ? BL.crePow(c) : C.CREATURES[c.key].power), G = {};
  for (const c of s.hollow.creatures) (G[kindOf(c)] = G[kindOf(c)] || []).push(c);
  return Object.keys(G).map(k => { const L = G[k].slice().sort((a, b) => pw(b) - pw(a)), one = L.length === 1, nm = c => esc(cap1(c.name));
    return `<dt>${esc(one ? k.replace(/s$/, "").replace(/^Beast$/, "Beast") : k)}${one ? "" : ` · ${L.length}`}</dt><dd>${one ? `${nm(L[0])} <span class="dim">· ${pw(L[0])} strength</span>` : `${L.slice(0, 3).map(nm).join(", ")}${L.length > 3 ? ` <span class="dim">and ${L.length - 3} more</span>` : ""}`}</dd>`; }).join("");
}

function intakeRows(s,K){
  return K.sites.map(({id,n,guard,paid,split,mix,reason})=>{
    const o=s.realm.hold[id].intake||{};
    const field=(key,label,value)=>`<label>${label}<input type="number" inputmode="numeric" min="0" max="${["archers","cavalry"].includes(key)?100:999999}" name="${key}" value="${value||0}"></label>`;
    return `<details class="writ"><summary>${esc(HNm(id))} · ${n} for ${paid} gold<br><small>${split.infantry} spears · ${split.archers} bows · ${split.cavalry} horse${guard?` · ${guard} to the walls`:""} · ${reason}</small></summary>
    <p class="small">Each site checks the gold and household left by earlier sites. Zero removes a limit. A floor protects gold from this site only.</p>
    <label><input name="pause" type="checkbox" ${o.pause?"checked":""}> Pause this site</label>
    <div class="limits">${field("reserve","Keep levies",o.reserve)}${field("floor","Leave gold",o.floor)}${field("limit","Spend at most",o.limit)}${field("target","Stop at household",o.target)}${field("gar","Garrison first, up to",o.gar)}</div>
    <label><input name="local" type="checkbox" ${o.mix?"checked":""}> Use local mix</label>
    <div class="limits">${field("archers","Archers %",mix.archers)}${field("cavalry","Horse %",mix.cavalry)}</div>
    <div class="row"><button class="btn" data-a="intake" data-id="${id}">Save orders</button><button class="btn" data-a="intake" data-reset="1" data-id="${id}">Realm default</button></div></details>`;
  }).join("");
}
