/* v9.1.0: going without soldiers, on the page: who comes with you, what could happen, and whether you'd sooner have it over with. The rules are in alone.js
   and onehand.js. One scope with the other interface files. */
// who comes. One line of chips, and what they'd do
function comeCard(s, top = "") {
  const L = BL.comeWays(s), w = BL.comeNow(s); if (L.length < 2) return top ? `<div class="card come">${top}<p class="small muted" style="margin:6px 0 0">Nobody will be with you.</p></div>` : `<p class="small muted" style="margin:0 0 8px">Nobody will be with you.</p>`;
  const N = w === "one" ? BL.comeOnes(s).slice(0, 8) : [], c = w === "one" ? BL.comeWith(s) : null, on = c && c.L[0] ? c.L[0].k : null, H = s.hollow, q = w === "some" ? BL.comeSome(s) : null, K = q && C.HOLLOW;
  return `<div class="card come">${top || `<label class="lab" style="margin-top:0">Who comes with you</label>`}<div class="row" role="group" aria-label="Who comes with you" style="flex-wrap:wrap;gap:6px${top ? ";margin-top:8px" : ""}">${L.map(x => `<button class="chip${x.k === w ? " on" : ""}" data-a="comeset" data-v="${x.k}" aria-pressed="${x.k === w}">${esc(x.t)}</button>`).join("")}</div>
    ${N.length > 1 ? `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${N.map(u => `<button class="chip${u.k === on ? " on" : ""}" data-a="comeset" data-v="one" data-one="${esc(u.k)}">${esc(BL.deadFirst(u))}</button>`).join("")}</div>` : ""}
    ${q ? ["skeleton", "ghoul", "deathknight"].filter(k => (H[k] || 0) > 0).map(k => `<div class="hrow small" style="margin-top:6px"><span class="grow">${esc(cap1(K[k].name + (/s$/.test(K[k].name) ? "" : "s")))} <b>${fmt(q[k] || 0)}</b> <span class="dim">of ${fmt(H[k])}</span></span><button class="chip" data-a="comestep" data-k="${k}" data-d="-1" aria-label="Fewer">−</button><button class="chip" data-a="comestep" data-k="${k}" data-d="1" aria-label="More">+</button></div>`).join("") : ""}
    <p class="small muted" style="margin:6px 0 0">${esc(BL.comeText(s))}</p></div>`;
}
const noMen = s => !freeC(s).some(c => c.men > 0);
// nobody but you at this job, or one line and the spoils
function aloneJob(s, c) {
  const d = BL.jobAlone(s, c), why = BL.canLead(s, "contracts", { id: c.id }), n = BL.leadSlots(s, "contracts", { id: c.id }), b = (q, t, p) => `<button class="btn center${p && !why ? " primary" : ""}" data-a="go" data-id="contracts" data-o="${esc(c.id)}" data-al="1" ${q ? `data-q="1"` : ""} ${why ? "disabled" : ""}><b>${t}</b></button>`;
  return { odds: `${chW(d.win, 1)} <span class="muted">${fmt(c.est)} of them, and you ·</span> <b style="color:var(--gold)">${c.deed ? (c.pay ? `${fmt(c.pay)} gold` : "loot only") : `${fmt(c.pay)} gold`}</b>${d.t && !d.sure ? `<br><span class="small" style="color:var(--warn)">${esc(d.t)}</span>` : ""}`,
    go: why ? `${b(0, "Go", 0)}<p class="tiny dim" style="margin:4px 0 0">${esc(why)}</p>` : d.sure ? `<div class="grid2 keep2">${b(1, "Settle it", 1)}${b(0, "Fight it yourself", 0)}</div>` : b(0, `Go alone${n > 1 ? ` · ${n} actions` : ""}`, 1) };
}
// somebody's gate, and you
function pickLone(s) {
  const T = BL.warTargets(s), t = V.warT && T.includes(V.warT) ? V.warT : null, back = `<button class="btn center" data-a="${BL.men(s) ? "warlone" : "close"}" data-v=""><b>Back</b></button>`;
  if (!t) { const hs = [...new Set(T.map(id => s.realm.hold[id].liege))], row = id => { const D = BL.defenders(s, id), a = Math.round(BL.askGate(s, id) * 100), r = s.realm.hold[id], L = r.lord; return `<button class="btn" data-a="warpick" data-id="${id}"><b>${esc(HNm(id))}${isProvSeat(id) ? ` <span class="pill" style="border-color:var(--gold);color:var(--gold)">Province seat</span>` : ""}</b><span>${esc(L ? L.name : BL.lordName(s, id))}. ${fmt(D.gar)} inside. ${a}% opens if you ask.</span></button>`; };
    return `<h2>Ride up to a gate</h2><p class="small muted">Just you. It starts a war with whoever's house it is.</p>${ptabs("war", hs.map(h => { const M = T.filter(id => s.realm.hold[id].liege === h).sort((a, b) => BL.defenders(s, a).gar - BL.defenders(s, b).gar); return [h, C.HOUSES[h] ? C.HOUSES[h].name : h, more("lone-" + h, M.map(row)), M.length]; }))}${back}`; }
  const r = s.realm.hold[t], D = BL.defenders(s, t), h = r.liege, war = s.realm.houses[h].war;
  return `<h2>${esc(HNm(t))}</h2><p class="small">${esc(BL.lordName(s, t))} holds it for House ${esc(C.HOUSES[h].name)}. ${fmt(D.gar)} inside, ${esc(C.WALLS[BL.wallsOf(s, t)].name.toLowerCase())}.${war && !r.fled && D.field > 100 ? ` ${fmt(D.field)} more camped outside: there's a war on.` : ""}</p>
    ${s.realm.liege === h ? `<div class="card alert"><p class="small" style="margin:0">You're sworn to House ${esc(C.HOUSES[h].name)}. If you do more than look, it breaks your oath.</p></div>` : ""}${comeCard(s)}
    <button class="btn primary center" data-a="wargo" data-al="1"><b>Ride up to the gate</b><span>You decide what to say when you get there.</span></button><div class="row"><button class="btn center" data-a="warpick" data-id=""><b>Somewhere else</b></button>${back}</div>`;
}

/* ================= the realm, at night ================= the rules are in nightmap.js, the picture in atlas.js */
const AS_WHO = s => { const L = BL.nightAs(s), w = BL.nightNow(s); return L.length < 2 ? "" : `<div class="row" style="flex-wrap:wrap;gap:6px">${L.map(x => `<button class="chip${x.k === w ? " on" : ""}" data-a="nightas" data-v="${x.k}" aria-pressed="${x.k === w}">${esc(x.t)}</button>`).join("")}</div>`; };
function sheetNight(s) {
  const L = BL.nightLights(s).map(l => { const p = BL.nightPage(s, l.id), q = window.BLG.spot(l.at) || [180, 220]; return { ...p, id: l.id, x: q[0], y: q[1] }; }), on = L.find(l => l.id === V.lightId), home = BL.nightFrom(s) && window.BLG.spot(BL.nightFrom(s)), map = window.BLA.night(s, L, on ? on.id : null, home);
  if (!on) return `<h2>${esc(BL.date(s))}, at night</h2>${map}<p class="small muted" style="margin:0 0 4px">${L.length ? "Tap a light." : "Nobody's told you anything. It's only dark, and it's rather nice."}</p><button class="btn center" data-a="close"><b>Stay in</b></button>`;
  const p = on, l = p.l, day = l.k === "board" ? "contracts" : l.k === "gang" ? "trouble" : "", A = day && freeC(s).some(c => c.men > 0) && BL.actions(s).find(a => a.id === day), dis = p.why ? "disabled" : "";
  return `${map}<h2 style="margin-top:0">${esc(cap1(p.name))}</h2><p class="small" style="margin:0 0 6px">${esc(p.who)}</p><p class="small" style="margin:0 0 6px"><b style="color:var(--gold)">${esc(p.has)}</b> ${esc(p.way)}</p>${p.danger ? `<p class="small" style="margin:0 0 6px${/couldn't stop/.test(p.danger) ? "" : ";color:var(--warn)"}">${esc(p.danger)}</p>` : ""}${p.mem ? "" : `<p class="small muted" style="margin:0 0 6px">${esc(p.told)}</p>`}${p.mem ? `<p class="small muted" style="margin:0 0 6px">${esc(p.mem)}</p>` : ""}
    ${p.lone ? p.mask && AS_WHO(s) ? `<div class="card come">${AS_WHO(s)}</div>` : "" : comeCard(s, p.mask ? AS_WHO(s) : "")}${p.why ? `<p class="small" style="margin:0 0 6px;color:var(--warn)">${esc(p.why)}</p>` : ""}
    ${p.quick ? `<div class="grid2 keep2"><button class="btn center primary" data-a="nightride" data-id="${l.id}" data-q="1" ${dis}><b>Settle it</b></button><button class="btn center" data-a="nightride" data-id="${l.id}" ${dis}><b>Fight it yourself</b></button></div>` : ""}${p.quick && !(A && A.ok) ? "" : `<div class="${!p.quick && A && A.ok ? "grid2 keep2" : ""}">${A && A.ok ? `<button class="btn center" data-a="act" data-id="${day}"><b>Go by day</b><span>With men</span></button>` : ""}${p.quick ? "" : `<button class="btn center primary" data-a="nightride" data-id="${l.id}" ${dis}><b>Ride</b>${p.cost ? "<span>One action</span>" : ""}</button>`}</div>`}`;
}
// somebody's hall. What the Warden of the Night does to a house, and what anybody could
function sheetNightCall(s) {
  const id = V.callId, r = s.realm.hold[id], L = r && r.lord, K = r ? BL.nightCalls(s, id) : []; if (!K.length) return `<h2>Nobody's there</h2><button class="btn center" data-a="close"><b>Back</b></button>`;
  return `<h2>${esc(HNm(id))}, at night</h2><p class="small">${esc(L ? L.name : BL.lordName(s, id))} sleeps on the east side, with a dog.</p>${AS_WHO(s) ? `<div class="card come">${AS_WHO(s)}</div>` : ""}${K.map(k => `<button class="btn hollow" data-a="nightcallgo" data-k="${k.k}" ${k.why ? "disabled" : ""}><b>${esc(k.t)}</b><span>${esc(k.why || k.hint)}</span></button>`).join("")}<button class="btn center" data-a="close"><b>Back</b></button>`;
}
