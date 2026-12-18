/* Bloodline UI, pending moments: events, fights, delves, battles, raising the dead.
   v2.0.3: ui.js split by tab. These files share one scope with ui.js (plain scripts, no wrapper: their top-level names are
   visible to each other), hold only function declarations, and load before ui.js, which runs everything else. */
"use strict";
/* ---------- pending interactions (sheets) ---------- */
function renderPending(s) {
  const p = s.pending, sh = $("#sheet");
  let h = "";
  if (p.type === "event") h = pEvent(s, p);
  else if (p.type === "fight") h = pFight(s, p);
  else if (p.type === "dungeon") h = pDungeon(s, p);
  else if (p.type === "battle") h = pBattle(s, p);
  else if (p.type === "raise") h = pRaise(s, p);
  else if (p.type === "trophy") h = pTrophy(s, p);
  else if (p.type === "house") h = pHouse(s, p);
  else if (p.type === "fall") h = pFall(s, p);
  else if (p.type === "mask") h = pMask(s, p);
  sh.innerHTML = `<div class="wrap fade"><div class="pop">${h}</div></div>`;
  sh.hidden = false; lockScroll();
}
function pEvent(s, p) {
  return `<h2>${esc(p.title)}</h2><p style="font-size:16px">${esc(p.text)}</p>
  ${p.result != null ? `<div class="card" style="border-color:#6d5a2a"><p style="margin:0">${esc(p.result)}</p></div>${s.wolf && s.wolf.unnamed ? `<label class="lab" for="beastname">Name your ${esc(BL.tameOf(s).one)}</label><input type="text" id="beastname" maxlength="24" placeholder="${esc(s.wolf.name)}" autocomplete="off" autocapitalize="words" spellcheck="false"><p class="tiny dim" style="margin:2px 0 8px">Leave it blank for ${esc(s.wolf.name)}.</p>` : ""}<button class="btn primary center" data-a="evcont"><b>Continue</b></button>`
    : p.choices.map(c => `<button class="btn ${c.ok ? "" : ""}" data-a="choose" data-i="${c.i}" ${c.ok ? "" : "disabled"}><b>${esc(c.t)}</b>${c.ok ? (c.hint ? `<span>${esc(c.hint)}</span>` : "") : `<span>${esc(c.why)}</span>`}</button>`).join("")}`;
}
function hpBars(s) {
  return `<div class="barrow"><span>${esc(s.hero.name)}</span><b>${Math.round(s.hero.hp)} / ${BL.maxHp(s)}</b></div>${bar(s.hero.hp, BL.maxHp(s), "#c2485a")}
  ${s.origin ? `<div class="barrow"><span>Mana</span><b>${Math.round(s.hero.mana)} / ${BL.maxMana(s)}</b></div>${bar(s.hero.mana, BL.maxMana(s), "#8c7cf0")}` : ""}`;
}
/* v1.5: pick the death knight who leads the dead, and up to two who ride beside them */
function dkLeadHtml(s, sel) {
  // v2.8.5 (Renzio): the greater dead (fallen legends like Vesk, commanding revenants, warrior sovereigns) lead too, once they're coming
  const H = s.hollow, G = BL.greaterIdx ? BL.greaterIdx(s).filter(i => (sel.creatures || []).includes(i)) : [];
  if (!sel.deathknight && !G.length) return `<p class="tiny dim" style="margin:0">No knights chosen.</p>`;
  const M = BL.marshal(s), cmd = BL.dkCommand(s, sel), gl = cmd.glead != null ? cmd.glead : null;
  const chip = (i, a, on) => `<button class="chip ${on ? "on" : ""}" data-a="${a}" data-i="${i}">${esc(H.dkNames[i])}${H.dkNames[i] === M ? " \u2605" : ""}</button>`;
  const gchip = (i, a, on) => `<button class="chip ${on ? "on" : ""}" data-a="${a}" data-i="${i}">${esc(H.creatures[i].name)}${H.creatures[i].name === M ? " \u2605" : ""}</button>`;
  const dkOn = sel.deathknight ? H.dkNames.map((n, i) => i) : [], restDk = gl != null ? dkOn : dkOn.filter(i => i !== sel.lead), restG = G.filter(i => i !== gl);
  const what = gl != null ? (BL.marshalWhat ? BL.marshalWhat(H.creatures[gl]) : "") : BL.ubTitle(H.dkXp[sel.lead] || 0);
  const coOn = gl != null ? cmd.co : (sel.co || []), gcoOn = gl != null ? (cmd.gco || []) : (sel.gco || []), full = coOn.length + gcoOn.length >= 2;
  const riding = gl != null ? [H.creatures[gl].name, ...(cmd.gco || []).map(i => H.creatures[i].name), ...BL.summonDKs(s, sel).map(i => H.dkNames[i])] : BL.summonDKs(s, sel).map(i => H.dkNames[i]);
  return `<p class="tiny" style="margin:6px 0 2px"><b>Led by</b> <span class="dim">${esc(what)}${cmd.marshal ? ", your marshal: twice the gift" : ""}</span></p>
    <div class="row">${G.map(i => gchip(i, "sumglead", i === gl)).join("")}${dkOn.map(i => chip(i, "sumlead", gl == null && i === sel.lead)).join("")}</div>
    <p class="tiny dim" style="margin:2px 0 0">${esc(C.DK_LEAD[cmd.rank].text)}</p>
    ${restDk.length + restG.length && (restG.length || sel.deathknight > (gl != null ? 0 : 1)) ? `<p class="tiny" style="margin:6px 0 2px"><b>Beside them</b> <span class="dim">up to 2, half their gift each${full ? " \u00b7 full" : ""}</span></p><div class="row">${restG.map(i => gchip(i, "sumgco", gcoOn.includes(i))).join("")}${restDk.map(i => chip(i, "sumco", coOn.includes(i))).join("")}</div>` : ""}
    <p class="tiny dim" style="margin:4px 0 0">Riding: ${esc(riding.join(", ") || "none")}.</p>`;
}
/* v2.8.10 (Renzio: "i can have a lot of unique beasts and humanoids at the same time, how can we organize it?"): the named dead and beasts
   as small chips in three groups (the greater dead who can lead, sovereigns, beasts and the rest), with All / None for each */
function creGroups(s, sel, free, one) {
  const H = s.hollow, G = new Set(BL.greaterIdx ? BL.greaterIdx(s) : []), rows = { g: [], v: [], b: [] };
  H.creatures.forEach((c, i) => { if (one && C.BIND[c.key] && c.key !== "bonegiant") return; (G.has(i) ? rows.g : c.sov ? rows.v : rows.b).push(i); });
  const chip = i => { const c = H.creatures[i], hurt = BL.creHurt && BL.creHurt(s, c), on = sel.creatures.includes(i);
    return `<button class="chip${on ? " on" : ""}" data-a="sumcre" data-i="${i}" ${hurt ? "disabled" : ""}>${on ? "\u2713 " : ""}${esc(c.name)}${hurt ? ` \u00b7 hurt, ${c.hurt - s.turn}s` : free ? "" : ` \u00b7 ${C.SUMMON_MANA[c.key] || 10}`}${one && c.key === "bonegiant" ? " \u00b7 2 places" : ""}</button>`; };
  const grp = (k, name, L) => { if (!L.length) return ""; const n = L.filter(i => sel.creatures.includes(i)).length;
    return `<p class="tiny" style="margin:10px 0 2px"><b>${name}</b> <span class="dim">${n} of ${L.length} coming${free ? "" : " \u00b7 mana each"}</span> <button class="chip" data-a="sumgrp" data-k="${k}" data-v="${n < L.length ? 1 : 0}" style="padding:2px 10px;font-size:12px">${n < L.length ? "All" : "None"}</button></p><div class="row">${L.map(chip).join("")}</div>`; };
  V.creG = rows;
  return grp("g", "The greater dead", rows.g) + grp("v", "Sovereigns", rows.v) + grp("b", "Beasts and the rest", rows.b);
}
function sumGoInner(s, sel, where) {
  if (where === "host") { const H = s.hollow, n = (sel.skeleton || 0) + (sel.ghoul || 0) + (sel.deathknight || 0), nb = (sel.creatures || []).length, gc = BL.dkCommand(s, sel), ld = gc.glead != null ? gc.name : sel.deathknight && H.dkNames[sel.lead] ? H.dkNames[sel.lead] : null; return `<b>Send them</b><span>${fmt(n)} dead${nb ? ` + ${nb} beast${nb === 1 ? "" : "s"}` : ""}${ld ? ` · ${esc(ld)} leads` : " · no knight leads"}</span>`; }
  const free = where === "fight" && BL.inHollow(s), cost = BL.summonCost(s, sel, where), dead = (sel.skeleton || 0) + (sel.ghoul || 0) + (sel.deathknight || 0), nb = (sel.creatures || []).length;
  return `<b>Summon · ${free ? "free" : `${cost} mana`}</b><span>${dead || !nb ? `${fmt(dead)} dead` : ""}${nb ? `${dead ? " + " : ""}${nb} beast${nb === 1 ? "" : "s"}` : ""}${cost > s.hero.mana ? ". Not enough mana." : ""}</span>`;
}
function sumLive(s, where) {
  const sel = V.sum, l = $("#sumsharelab"); if (l) l.textContent = sumShareLab(V.sumShare);
  for (const k of ["skeleton", "ghoul", "deathknight"]) { const el = document.getElementById("sum_" + k); if (el) el.value = sel[k] || 0; }
  const cap = where === "fight" && !BL.inHollow(s) ? BL.fightCap(s) : 0, cm = $("#sumcmd");
  if (cm && cap) { const dom = ["skeleton", "ghoul", "deathknight"].reduce((a, k) => a + (sel[k] || 0) * C.HOLLOW[k].dom, 0); cm.textContent = `${fmt(dom)}/${fmt(cap)}`; cm.style.color = dom >= cap ? "var(--warn)" : "var(--ink)"; }
  const g = $("#sumgo"); if (g) { g.innerHTML = sumGoInner(s, sel, where); g.disabled = !(BL.summonCount(sel) > 0 && BL.summonCost(s, sel, where) <= s.hero.mana); }
}
function summonPanel(s, where) {
  const H = s.hollow, sel = V.sum = BL.clampSummon(s, V.sum || BL.summonPreset(s, "all", where), where), cost = BL.summonCost(s, sel, where), ok = BL.summonCount(sel) > 0 && cost <= s.hero.mana;
  BL.syncDK(s);
  const step = (k, label, have) => have ? `<div class="hrow small" style="margin:6px 0"><span class="grow">${label} <span class="dim">(${fmt(have)})</span></span><span class="stepper" style="grid-template-columns:44px 64px 44px;width:160px"><button class="btn center" data-a="sumstep" data-k="${k}" data-d="-1">−</button><input type="text" inputmode="numeric" id="sum_${k}" value="${sel[k] || 0}" aria-label="${label}"><button class="btn center" data-a="sumstep" data-k="${k}" data-d="1">+</button></span></div>` : "";
  const host = where === "host", free = host || (where === "fight" && BL.inHollow(s)), sh = V.sumShare == null ? 100 : V.sumShare;   // -1 = picked by hand, 0 = no dead (beasts only)
  // v1.3.7 (Renzio: "why is this all I can afford?"): in a skirmish the limit is how many you can command, not mana. Say so.
  const cap = where === "fight" && !free ? BL.fightCap(s) : 0, dom = ["skeleton", "ghoul", "deathknight"].reduce((a, k) => a + (sel[k] || 0) * C.HOLLOW[k].dom, 0), one = where === "fight" && C.FIGHT_PLACES;   // v1.8.42
  return `<div class="card night"><h2>${host ? "Who goes down" : `Summon ${esc(C.ARMY_NAME)}`}</h2><p class="tiny dim" style="margin:0 0 6px">${host ? "They hunt without you: free, as many as you like, and nobody living sees. The knight you name to lead commands them. The host matches what you send, and so do the spoils: a small hunt is a small risk for a small prize. Those you send are spent for the season; the rest can hunt again." : `Mana ${Math.round(s.hero.mana)}. `}${host ? "" : free ? "You're in the Hollow: your dead come free, as many as you like, and nobody living sees." : where === "fight" ? `Up to ${C.FIGHT_PLACES} of your big dead (a bone giant takes two places); skeletons, ghouls and companies stay home. They guard you in front or fight at your side. Knights, wights and revenants can be destroyed; beasts and sovereigns limp home hurt.` : "Opening the Hollow on a battlefield costs 8 mana, plus a little per hundred dead and more for knights and beasts."}${free ? "" : " The more they see, the more they'll talk."}</p>
    ${one ? "" : `<label class="lab" for="sumshare">Send <b id="sumsharelab">${sumShareLab(sh)}</b></label><input type="range" id="sumshare" data-w="${where}" min="0" max="100" step="1" value="${sh < 0 ? 100 : sh}" style="width:100%" aria-label="Share of the dead to send">`}
    <div class="row">${[["all", one ? "The strongest" : cap ? "As many as I can command" : free ? "All of them" : "Everything I can afford"], ["cheap", one ? "The cheapest" : "Only the cheap dead"], ...(H.creatures.length ? [["beasts", "Beasts only"]] : []), ...(s.lastSummon ? [["last", "Same as last time"]] : [])].map(([k, n]) => `<button class="chip" data-a="sumpreset" data-k="${k}" data-w="${where}">${n}</button>`).join("")}</div>
    ${one ? `<p class="tiny" style="margin:6px 0 0" data-places="${BL.fightPlaces(s, sel)}">Places <b>${BL.fightPlaces(s, sel)}/${C.FIGHT_PLACES}</b></p>` : `${step("skeleton", "Skeletons", H.skeleton)}${step("ghoul", "Ghouls", H.ghoul)}`}
    ${!one && (H.armSk || H.armGh) ? `<p class="tiny dim" style="margin:0">In mail, and they go first: ${[H.armSk ? `${fmt(Math.min(H.armSk, sel.skeleton || 0))} skeletons` : "", H.armGh ? `${fmt(Math.min(H.armGh, sel.ghoul || 0))} ghouls` : ""].filter(Boolean).join(", ")}.</p>` : ""}${step("deathknight", "Death knights", H.deathknight)}
    ${H.deathknight ? dkLeadHtml(s, sel) : ""}
    ${cap && !one ? `<p class="tiny" style="margin:6px 0 0">Command <b id="sumcmd" style="color:${dom >= cap ? "var(--warn)" : "var(--ink)"}">${fmt(dom)}/${fmt(cap)}</b> <span class="dim">(skeleton 1, ghoul 2, death knight 10). It grows with your necromancy rank. Beasts don't count.</span></p>` : ""}
    ${creGroups(s, sel, free, one)}
    <div class="row" style="margin-top:8px"><button class="btn hollow primary center" id="sumgo" data-a="sumgo" data-w="${where}" ${ok ? "" : "disabled"}>${sumGoInner(s, sel, where)}</button><button class="btn center" data-a="sumcancel"><b>Cancel</b></button></div></div>`;
}
function pFight(s, f) {
  const foe = f.foe;
  return `<h2>${esc(foe.name.replace(/^an? /, "").replace(/^./, c => c.toUpperCase()))}</h2>
  ${BL.foeStrength && !f.over ? `<p class="tiny dim" style="margin:0 0 4px">Their strength ${fmt(BL.foeStrength(s, foe))} · yours ${fmt(BL.strength(s))}${f.ctx.data && f.ctx.data.warned ? ` · <b style="color:var(--bad)">this fight can kill you</b>` : ""}</p>` : ""}
  <div class="barrow"><span>Enemy</span><b>${Math.round(foe.hp)} / ${foe.max}</b></div>${bar(foe.hp, foe.max, "#a33a4c")}
  ${f.allies && f.allies.hp > 0 ? `<div class="barrow"><span>${esc(f.allies.desc)}</span><b>${f.allies.max ? `${Math.round(f.allies.hp)} / ${Math.round(f.allies.max)}` : "with you"}</b></div>${f.allies.max ? bar(f.allies.hp, f.allies.max, "#6c5fc4") : ""}` : ""}
  ${hpBars(s)}
  ${!f.over && (f.mo || BL.swordRank(s) >= 1) && C.MO_MAX ? `<div class="barrow"><span>Momentum${f.phase === 2 ? ` · <b style="color:var(--warn)">they've changed</b>` : ""}</span><b>${"◆".repeat(f.mo || 0)}${"◇".repeat(C.MO_MAX - (f.mo || 0))}</b></div>` : ""}
  ${f.over ? `<div class="tell">${f.over === "won" ? "Victory." : f.over === "fled" ? "You got away." : "Defeat."}</div>` : `<div class="tell">${esc(f.tell)}</div>`}
  <div class="log">${f.log.slice(-4).map((l, i, a) => `<p class="${i === a.length - 1 ? "fade" : "muted"}">${esc(l)}</p>`).join("")}</div>
  ${f.over ? `<button class="btn primary center" data-a="fightcont"><b>Continue</b></button>` : V.sumOpen === "fight" ? summonPanel(s, "fight") : `<div class="mv">${BL.fightMoves(s).map(m => `<button class="btn ${m.id === "spell" || m.id === "summon" ? "hollow" : m.id === "fire" ? "fire" : ""}" data-a="move" data-m="${m.id}" ${m.ok ? "" : "disabled"}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join("")}</div>
  <p class="tiny dim" style="margin-top:10px">Read the tell. Parry an attack, feint a guard, and don't stand in front of a heavy blow. Clean reads build momentum (◆) for your techniques. Some foes lie with their bodies.</p>`}`;
}
function pDungeon(s, g) {
  const D = C.DUNGEONS[g.site];
  return `<h2>${esc(D.name.replace(/^the /, "The "))}</h2><p class="small muted" style="margin:0">Floor ${g.floor} of ${g.floors}${g.cleared ? " · cleared" : ""}</p>
  <div class="tell">${esc(g.room.text)}</div>
  ${hpBars(s)}
  ${g.band ? `<div class="barrow"><span>${esc(g.band.desc)}</span><b>${Math.round(g.band.hp)} / ${Math.round(g.band.max || g.band.hp)}</b></div>${bar(g.band.hp, g.band.max || g.band.hp, "#6c5fc4")}<p class="tiny dim" style="margin:2px 0 6px">Your dead walk with you. Keeping them for the next fight: ${BL.bandKeep(s, g.band) ? `${BL.bandKeep(s, g.band)} mana` : "free"}.</p>` : ""}
  <p class="small muted">Carrying: ${esc(`${fmt(g.loot.gold)} gold${g.loot.pages ? `, ${g.loot.pages} lore` : ""}${g.loot.books.length ? `, ${g.loot.books.map(b => C.BOOKS[b].name).join(", ")}` : ""}${g.corpses ? `, ${g.corpses} bodies to raise` : ""}`)}</p>
  ${BL.dungeonChoices(s).map(c => `<button class="btn ${c.id === "raisebones" ? "hollow" : c.id === "leave" ? "" : ""}" data-a="dg" data-id="${c.id}" ${c.ok ? "" : "disabled"}><b>${esc(c.name)}</b>${c.desc ? `<span>${esc(c.desc)}</span>` : ""}</button>`).join("")}`;
}
function sideList(units, est) {
  const by = {}; for (const u of units) { if (u.hero) continue; by[u.type] = (by[u.type] || 0) + u.men; }
  return Object.keys(by).map(t => `<div>${est ? "~" : ""}${fmt(est ? Math.round(by[t] / 10) * 10 || by[t] : by[t])} ${esc(C.UNITS[t].plural)}</div>`).join("");
}
function pBattle(s, b) {
  const T = C.TERRAIN[b.terrain], P = C.PLACES[b.place];
  const menY = b.you.units.reduce((a, u) => a + (u.hero ? 0 : u.men), 0), menT = b.them.units.reduce((a, u) => a + u.men, 0);
  let h = `<h2>${esc(b.name)}</h2><p class="small muted" style="margin:0">${esc(P.name.replace(/^the /, "The "))} · <span class="pill">${esc(T.name)}</span> · ${b.att === "you" ? "You attack" : "You defend"}</p>
  <p class="small muted" style="margin:6px 0 0">${esc(T.note)}</p>`;
  const armies = `<div class="armies" style="margin-top:10px"><div class="side"><h3>Yours</h3><div>${esc(s.hero.name)} (worth ~${fmt(BL.heroWorth(s))} men)</div>${sideList(b.you.units)}${b.summoned ? `<div style="color:#cfc4ff">The Hollow: ${fmt(BL.hollowCount(s))} dead</div>` : ""}<div style="margin-top:4px;color:var(--ink)">Morale ${Math.max(0, Math.round(b.morale.you))}</div></div>
    <div class="side"><h3>Theirs</h3>${sideList(b.them.units, !b.known && b.phase === "setup")}<div>Commander: generalship ${b.them.gen}</div><div style="margin-top:4px;color:var(--ink)">Morale ${Math.max(0, Math.round(b.morale.them))}</div></div></div>`;
  if (b.phase === "setup") {
    const opts = BL.tacticOptions(s);
    h += liveDiagram(s, b) + armies + `<div class="card"><h2>The plan <span class="dim small">· formation</span></h2>${opts.map(o => `<button class="btn ${b.tYou === o.id ? "primary" : ""}" data-a="btac" data-id="${o.id}" ${o.ok ? "" : "disabled"}><b>${esc(o.name)}${o.mastered ? ' <span class="pill good">Mastered</span>' : ""}</b><span>${esc(o.ok ? (b.known ? matchHint(o.id, b.tThem) : C.TACTICS[o.id].desc) : o.why)}</span></button>`).join("")}</div>
    <div class="log">${b.log.slice(-3).map(l => `<p class="muted">${esc(l)}</p>`).join("")}</div>
    <div class="row"><button class="btn" data-a="bscout" ${b.scouted ? "disabled" : ""}><b>Send scouts</b><span>${b.scouted ? (b.known ? "Their plan is known." : "Nothing learned.") : "Learn their formation and true numbers."}</span></button><button class="btn" data-a="bwithdraw"><b>Refuse the fight</b><span>Costs renown.</span></button></div>
    <button class="btn primary center" data-a="bbegin"><b>Sound the advance</b></button>`;
  } else if (b.phase === "done") {
    const won = b.result === "won";
    h += `<div class="tell" style="${won ? "background:#1d2c22;border-color:#3f7a4c" : ""}">${won ? "Victory." : b.result === "declined" ? "No battle." : b.result === "withdrew" ? "Retreat." : "Defeat."}</div>
    ${(() => { const rec = s.battles.find(x => x.id === b.id); return rec && rec.rounds.length && rec.you.length && rec.start ? window.BLM.replay(rec, s, true) : liveDiagram(s, b); })()}<p>${esc(b.summary || "")}</p>${b.why ? `<p class="small" style="margin:0 0 6px"><b>${esc(b.why.split(":")[0])}:</b>${esc(b.why.slice(b.why.indexOf(":") + 1))}</p>` : ""}<div class="log">${b.log.slice(-4).map(l => `<p class="muted">${esc(l)}</p>`).join("")}</div>
    <button class="btn primary center" data-a="bcont"><b>Continue</b></button>`;
  } else {
    const pos = Math.max(2, Math.min(98, 50 + b.mom * 16));
    h += armies + `<div class="barrow"><span>They're winning</span><b>${["", "The opening", "The turning point", "The decision"][b.round]}</b><span>You're winning</span></div><div class="momentum"><i style="left:calc(${pos}% - 2px)"></i></div>
    <p class="small muted" style="margin:0">You: ${fmt(menY)} men · They: ${fmt(menT)} men · Your ${esc(C.TACTICS[b.tYou].name.toLowerCase())} against ${b.known || b.round > 1 ? `their ${esc(C.TACTICS[b.tThem].name.toLowerCase())}` : "an unknown formation"}.</p>
    <div class="log">${b.log.slice(-3).map((l, i, a) => `<p class="${i === a.length - 1 ? "fade" : "muted"}">${esc(l)}</p>`).join("")}</div>
    ${hpBars(s)}
    ${V.sumOpen === "battle" ? summonPanel(s, "battle") : ""}${V.sumOpen === "battle" ? "" : BL.roundChoices(s).map(c => `<button class="btn ${c.id === "summon" || c.id === "wraiths" ? "hollow" : c.id === "firestorm" ? "fire" : ""}" data-a="bround" data-id="${c.id}" ${c.ok ? "" : "disabled"}><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join("")}`;
  }
  return h;
}
function liveDiagram(s, b) {
  return window.BLM.battle({ terrain: b.terrain, tYou: b.tYou, tThem: b.phase === "setup" && !b.known ? "line" : b.tThem, you: b.you.units, them: b.them.units, heroDown: b.heroDown, champDead: b.champDead, result: b.phase === "done" ? b.result : null, dead: BL.deadShow(s, b) }, s);
}
function pFall(s, p) {
  return `<h2>${esc(HNm(p.id))} is yours</h2><p>${p.how === "night" ? "The gates stand open. Nobody inside is left to argue." : p.how === "starved" ? "The garrison marches out, thin and silent." : p.how === "terms" ? (s.pendingTerms && s.pendingTerms.kind !== "yield" ? "The gates open on the terms you agreed. Everyone inside walked out alive. You gave your word." : "The gates open, and they trust to your mercy. You promised nothing.") : "Your men are over the walls."} What becomes of ${p.seat && !s.realm.hold[p.id].lord ? esc(C.HOUSES[p.from].head) : s.realm.hold[p.id].lord ? esc(s.realm.hold[p.id].lord.name) : "the place"}?</p>
  ${BL.fallChoices(s).map(c => `<button class="btn" data-a="fall" data-id="${c.id}"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join("")}`;
}
function pMask(s) {
  if (V.mask == null) V.mask = "";
  return `<h2>A name for the night</h2><p class="muted">What will the March call the masked rider who walks with the dead? Nobody must ever connect it to ${esc(s.hero.name)}.</p>
  <label class="lab" for="maskname">Name</label><input type="text" id="maskname" maxlength="28" placeholder="${esc(C.MASK_NAMES[0])}" value="${esc(V.mask)}">
  <div class="row" style="margin-top:6px">${C.MASK_NAMES.map(n => `<button class="chip" data-a="maskpick" data-w="${esc(n)}">${esc(n)}</button>`).join("")}</div>
  <p class="tiny dim">Each season you can choose one night deed, on top of your day. Your day action is your alibi. Too many nights in a row and you'll be exhausted.</p>
  <button class="btn primary center" data-a="maskdone"><b>Ride as ${esc(V.mask || C.MASK_NAMES[0])}</b></button>`;
}
function matchHint(mine, theirs) {
  const v = C.MATCHUP[mine][theirs];
  return `${v >= 1.12 ? "Strong" : v >= 1.03 ? "Good" : v > 0.97 ? "Even" : v > 0.88 ? "Weak" : "Bad"} against their ${C.TACTICS[theirs].name.toLowerCase()}.`;
}
function pRaise(s, p) {
  const I = BL.raiseInfo(s);
  return `<h2>The fallen</h2><p>${p.where === "battle" ? `${fmt(p.bodies)} dead lie on the field${p.arm ? `, ${fmt(p.arm)} of them in mail or plate` : ""}. Your camp sleeps a mile away.` : `${fmt(p.bodies)} bodies lie in the dark where no one will ever look.`}</p>
  <dl class="kv"><dt>Room in the Hollow</dt><dd>${fmt(I.room)}</dd><dt>Mana</dt><dd>${Math.round(s.hero.mana)} (${I.perMana} per body)</dd>${p.witnesses ? `<dt>Risk</dt><dd>about +${I.risk} suspicion</dd>` : ""}</dl>
  ${I.dk ? `<button class="btn hollow" data-a="raise" data-k="dk"><b>Bind ${esc(p.champions[0])} as a death knight</b><span>10 mana, 10 dominion. A champion who never tires.</span></button>` : ""}
  <button class="btn hollow" data-a="raise" data-k="skeleton" ${I.maxSk > 0 ? "" : "disabled"}><b>Raise ${fmt(I.maxSk)} skeletons</b><span>${I.maxSk > 0 ? `1 dominion each.${p.arm ? ` The first ${fmt(Math.min(p.arm, I.maxSk))} rise in their mail, and hit harder.` : ""}` : I.room <= 0 ? "The Hollow is full." : "Not enough mana."}</span></button>
  ${I.r >= 1 ? `<button class="btn hollow" data-a="raise" data-k="ghoul" ${I.maxGh > 0 ? "" : "disabled"}><b>Bind ${fmt(I.maxGh)} ghouls</b><span>Stronger, 2 dominion each.</span></button>` : ""}
  ${BL.bindInfo ? BL.bindInfo(s).map(o => `<button class="btn hollow" data-a="bind" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${o.k === "wight" ? `Bind ${esc(o.champ)} as a wight` : `Bind ${o.bodies} as ${esc(o.one)}`}</b><span>${o.why ? esc(o.why) : `${o.mana} mana, ${o.dom} room. ${esc(o.desc)}`}</span></button>`).join("") : ""}
  <button class="btn" data-a="raise" data-k="leave"><b>Leave them</b><span>Let the dead rest.</span></button>`;
}
function pTrophy(s, t) {
  const c = C.CREATURES[t.lair];
  return `<h2>${esc(c.name)}</h2><p>The beast lies dead at your feet.</p>${BL.trophyChoices(s).map(o => `<button class="btn ${o.id === "raise" ? "hollow" : ""}" data-a="trophy" data-id="${o.id}" ${o.ok ? "" : "disabled"}><b>${esc(o.name)}</b><span>${esc(o.desc)}</span></button>`).join("")}`;
}
function pHouse(s) {
  if (!V.banner) V.banner = Object.assign({}, s.company ? s.company.banner : BL.randomBanner(s));
  if (!V.houseDefault) V.houseDefault = C.HOUSE_NAMES[s.seed % C.HOUSE_NAMES.length];
  return `<h2>Found your house</h2><p class="muted">A lord needs a name the realm will remember.</p>
  <label class="lab" for="hname">House name</label><input type="text" id="hname" maxlength="20" placeholder="${esc(V.houseDefault)}" value="${esc(V.house.name)}">
  <label class="lab" for="hwords">Words</label><input type="text" id="hwords" maxlength="60" placeholder="${esc(C.WORDS_SUGGEST[0])}" value="${esc(V.house.words)}">
  <div class="row" style="margin-top:6px">${C.WORDS_SUGGEST.map(w => `<button class="chip" data-a="words" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>
  <label class="lab">Sigil</label>${bannerEditor()}
  <button class="btn primary center" data-a="housedone"><b>Found House ${esc(V.house.name || V.houseDefault)}</b></button>`;
}
