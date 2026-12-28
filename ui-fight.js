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
  const fit = /^<div class="fitf/.test(h); sh.innerHTML = `<div class="wrap fade"><div class="pop">${h}</div></div>`; sh.classList.toggle("fit", fit); if (fit) { sh.scrollTop = 0; const o = sh.querySelector(".orders"); if (o) { if (!V.oh || V.oh.id !== p.id || V.oh.w !== innerWidth) V.oh = { id: p.id, w: innerWidth, r: [0, 0] }; sh.hidden = false; const c = [...o.children].map(e => e.offsetHeight); V.oh.r = [0, 1].map(i => Math.max(V.oh.r[i], c[2 * i] || 0, c[2 * i + 1] || 0)); if (c.length < 5) o.style.gridTemplateRows = V.oh.r.map(h => h + "px").join(" "); } }   /* the orders never need less room than they did: nothing moves from one phase to the next */
  sh.hidden = false; lockScroll();
}
function trialFrieze(death) {
  const side=mirror=>`<g transform="${mirror?"translate(320) scale(-1 1)":""}">
    <path fill="#271924" d="M0 0h146Q67 8 43 52H0Z"/>
    <path d="M0 6h86Q37 24 29 52M44 0v52M4 4l23 41M74 7H12l16 28" fill="none" stroke="#85553c"/>
    <path fill="#992f39" stroke="#d59f61" d="M49 1h21v36l-10 10-11-10Z"/>
    <path fill="#f0bf73" d="M60 8l5 10-5 4-5-4ZM59 25h2v11h-2Z"/>
    <g fill="#211821" stroke="#cd9d67" stroke-width=".75">
      <path d="M87 51l3-9 13-7 1-11 8-7 9 3 4 9-6 8 11 7 4 7"/>
      <path fill="#70616a" d="M101 35l2-13 11-7 9 5 4 12-9 7-3-8-10 1Z"/>
      <path d="M113 17l3 12 9-3m-24 9 17 6-9 9m7-10 12 5"/>
      <path fill="#c7b3a1" d="M134 39l47-34-4 8-41 28Z"/><path stroke-width="2.5" d="M126 32l15 16m-5-9-16 11"/>
    </g></g>`;
  return `<svg aria-hidden="true" viewBox="0 0 320 52" class="landscape">
    <rect width="320" height="52" fill="${death?"#743443":"#765345"}"/>
    <path d="M74 52Q160 -20 246 52Z" fill="#ad7651"/><circle cx="160" cy="25" r="16" fill="#f5ce84"/>
    ${side(false)}${side(true)}<path d="M0 51h320" stroke="#deaf68"/></svg>`;
}
// v6.0.0: the board at the lists. Who's drawn against whom, and who's through
function listsBoard(s) {
  const b = BL.listsBoard && BL.listsBoard(s); if (!b) return ""; const n = (x, on, off) => `<span class="${off ? "dim" : ""}" style="${x && x.you ? "color:var(--gold);" : ""}${off ? "text-decoration:line-through;" : ""}">${esc(x ? x.n : "no opponent")}</span>`;
  if (b.melee) return `<div class="card" style="padding:8px 10px;margin:0 0 10px"><p class="tiny dim" style="margin:0 0 3px">Still up: ${b.up.length}</p><p class="small" style="margin:0">${b.up.map(x => n(x)).join(" · ")}</p></div>`;
  const pips = k => [0, 1, 2].map(i => `<i style="display:inline-block;width:18px;height:3px;margin-left:3px;border-radius:2px;background:${i < k ? "var(--gold)" : "#3a3340"}"></i>`).join("");
  return `<div class="card" style="padding:8px 10px;margin:0 0 10px"><p class="tiny dim" style="margin:0 0 3px">${esc(b.round)}</p>${b.rows.map(r => `<div class="small" style="display:flex;gap:8px;margin:2px 0"><span style="flex:1;text-align:right;min-width:0">${n(r.a, 0, r.w === "b")}</span><span class="dim">v</span><span style="flex:1;min-width:0">${n(r.b, 0, r.w === "a")}</span></div>`).join("")}${b.joust ? `<div class="tiny dim" style="margin-top:6px;display:flex;justify-content:space-between"><span>Lances broken: yours ${pips(b.joust.me)}</span><span>theirs ${pips(b.joust.th)}</span></div>` : ""}</div>`;
}
// v7.0.0: a house changing hands says who died, and then what it means, a line each
function eventWords(s, p) {
  const L = p.id === "succeeded" && p.result == null && momentStrip(s, "ev") && s.dyn.lastSucc.lines;
  return L ? `<p style="font-size:16px">${esc(L[0])}</p><ul class="lt-log">${L.slice(1).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : String(p.text || "").split(/\n\n+/).map(t => `<p style="font-size:16px">${esc(t)}</p>`).join("");
}
// v7.7.1: Bram hands it over, and it can have a name there and then, or not
const swordAskBox = s => { const a = BL.swordAsk(s); return a ? `<label class="lab" for="swordask">Name it, if you like</label><input ${NAMEBOX} id="swordask" maxlength="28" placeholder="${esc(a)}" value="${esc(V.swordN || "")}"><button class="btn center" data-a="namesword" data-n="${esc(a)}"><b>Call it ${esc(a)}</b></button><p class="tiny dim" style="margin:2px 0 8px">Left blank, it has no name. You can give it one later on the Hero page.</p>` : ""; };
// v9.0.0 (Renzio: no screens like a page from a book): in its new scenes, what came of your answer stands by itself. You've just read the rest
const SAID_ONCE = /^(an_(ask|split|king|want|knife)|vi_(son|bridge|will|bless)|gloam_(doors|who)|hn_(mid|end)|kq_(day|next)|ln_(ask|when|has|go)|kw_road|le_son|rd_list|rl_(beds|back|queue|quiet|plot|king)|sn_(show|army|vet)|sg_(pen|heir)|lg_end|dl_again|yb_(see|leave|stir))$/;
function pEvent(s, p) {
  return `${momentStrip(s, "ev")}<h2>${esc(p.title)}</h2>${/^ty_/.test(p.id) && p.result == null ? listsBoard(s) : ""}${p.id==="tbc_champ"&&p.result==null?trialFrieze(s.tbc?.stakes==="death"):""}${p.result != null && (p.lean || SAID_ONCE.test(p.id)) ? "" : eventWords(s, p)}
  ${p.result != null ? `<div class="card" style="border-color:#6d5a2a">${String(p.result || "").split(/\n\n+/).map((t, i) => `<p style="margin:${i ? "8px 0 0" : "0"}">${esc(t)}</p>`).join("")}</div>${s.wolf && s.wolf.unnamed ? `<label class="lab" for="beastname">Name your ${esc(BL.tameOf(s).one)}</label><input ${NAMEBOX} id="beastname" maxlength="24" placeholder="${esc(s.wolf.name)}"><p class="tiny dim" style="margin:2px 0 8px">Leave it blank for ${esc(s.wolf.name)}.</p>` : ""}${swordAskBox(s)}<button class="btn primary center" data-a="evcont"><b>Continue</b></button>`
    : p.choices.map(c => `<button class="btn ${c.ok ? "" : ""}" data-a="choose" data-i="${c.i}" ${c.ok ? "" : "disabled"}><b>${esc(c.t)}</b>${c.ok ? (c.hint ? `<span>${esc(c.hint)}</span>` : "") : `<span>${esc(c.why)}</span>`}</button>`).join("") + (p.choices.some(c => c.ok) ? "" : `<button class="btn center" data-a="skipscene"><b>There's nothing you can do</b></button>`)}`;
}
function hpBars(s, arm) {
  return `<div class="barrow"><span>${esc(s.hero.name)}${arm ? ` <span class="dim">· ${esc(arm)}</span>` : ""}</span><b>${Math.round(s.hero.hp)} / ${BL.maxHp(s)}</b></div>${bar(s.hero.hp, BL.maxHp(s), "#c2485a")}
  ${s.origin ? `<div class="barrow"><span>Mana</span><b>${Math.round(s.hero.mana)} / ${BL.maxMana(s)}</b></div>${bar(s.hero.mana, BL.maxMana(s), "#8c7cf0")}` : ""}`;
}
/* v2.8.12 (Renzio: tapping the greater dead made them pop in and out of "Led by", the screen jumped, and it didn't look good):
   three fixed slots, one Leader and two Beside them, each opening a picker; who comes is one line per group that opens a picker too.
   The panel keeps the same height whatever you pick. */
function cmdSlots(s, sel) {
  const H = s.hollow, Gall = BL.greaterIdx ? BL.greaterIdx(s) : [];
  if (!H.deathknight && !Gall.length) return "";
  const M = BL.marshal(s), cmd = BL.dkCommand(s, sel), gl = cmd.glead != null ? cmd.glead : null, dkLead = gl == null && sel.deathknight && H.dkNames[sel.lead] != null ? sel.lead : null;
  const sig = c => c && c.sov ? "\u265B" : c && c.fl ? "\u2720" : c ? "\u2625" : "\u2694";   // crown, cross, ankh, swords
  const lead = gl != null ? { n: H.creatures[gl].name, sub: cap1(BL.marshalWhat ? BL.marshalWhat(H.creatures[gl]) : "greater dead"), g: sig(H.creatures[gl]) } : dkLead != null ? { n: H.dkNames[dkLead], sub: `Death knight \u00b7 ${BL.ubTitle(H.dkXp[dkLead] || 0)}`, g: sig(null) } : null;
  const coN = (gl != null ? (cmd.gco || []).map(i => ({ n: H.creatures[i].name, g: sig(H.creatures[i]) })) : (sel.gco || []).filter(i => (sel.creatures || []).includes(i)).map(i => ({ n: H.creatures[i].name, g: sig(H.creatures[i]) })))
    .concat((gl != null ? cmd.co : (sel.co || [])).filter(i => H.dkNames[i] != null).map(i => ({ n: H.dkNames[i], g: sig(null) }))).slice(0, 2);
  const star = n => n === M ? ' <span class="pill gold" style="font-size:12px;padding:0 8px">Marshal</span>' : "";
  const slot = (k, p, big) => `<button class="cslot${big ? " lead" : ""}${p ? "" : " empty"}" data-a="cmdpick" data-k="${k}">${p ? `<span class="cg">${p.g}</span><span class="grow" style="min-width:0"><b class="cn">${esc(p.n)}</b>${star(p.n)}${p.sub ? `<span class="tiny dim" style="display:block">${esc(p.sub)}</span>` : ""}</span>` : `<span class="cg">\uFF0B</span><span class="grow dim">${big ? "Choose who leads" : "Beside them"}</span>`}<span class="dim">\u203A</span></button>`;
  return `<p class="tiny" style="margin:10px 0 4px"><b>Command</b> <span class="dim">the leader's gift, and half from each beside them</span></p>
    ${slot("lead", lead, 1)}<div class="cslots2">${slot("co", coN[0])}${slot("co", coN[1])}</div>
    <p class="tiny dim" style="margin:4px 0 0;min-height:36px">${esc(lead ? C.DK_LEAD[cmd.rank].text + (cmd.marshal ? " Your Marshal: twice the gift." : "") : "Nobody leads: the dead fight without a gift.")}</p>`;
}
function creLines(s, sel, free, one) {
  const H = s.hollow, G = new Set(BL.greaterIdx ? BL.greaterIdx(s) : []), rows = { g: [], v: [], b: [] };
  H.creatures.forEach((c, i) => { if (one && C.BIND[c.key] && c.key !== "bonegiant") return; (G.has(i) ? rows.g : c.sov ? rows.v : rows.b).push(i); });
  V.creG = rows;
  const line = (k, name, L) => { if (!L.length) return ""; const on = L.filter(i => sel.creatures.includes(i)), names = on.slice(0, 3).map(i => H.creatures[i].name).join(", ") + (on.length > 3 ? ` +${on.length - 3}` : "");
    return `<button class="cline" data-a="cmdpick" data-k="grp:${k}"><span class="grow"><b>${name}</b> <span class="dim">${on.length} of ${L.length}</span><span class="tiny dim" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${on.length ? esc(names) : "None coming"}</span></span><span class="dim">\u203A</span></button>`; };
  return `<p class="tiny" style="margin:10px 0 4px"><b>Who comes</b>${free ? "" : ' <span class="dim">mana each</span>'}</p>` + line("g", "The greater dead", rows.g) + line("v", "Sovereigns", rows.v) + line("b", "Beasts and the rest", rows.b);
}
// the picker: a sheet over the panel, so the panel itself never changes size
function cmdPicker(s, sel, free, one) {
  const k = V.cmdPick; if (!k) return "";
  const H = s.hollow, M = BL.marshal(s), Gall = BL.greaterIdx ? BL.greaterIdx(s) : [], cmd = BL.dkCommand(s, sel), gl = cmd.glead != null ? cmd.glead : null;
  const hurt = i => BL.creHurt && BL.creHurt(s, H.creatures[i]);
  // v3.1.3: your dead out on an errand, or resting after one, show why they can't come
  const AW = BL.deadAway ? BL.deadAway(s) : [], awT = ref => !AW.includes(ref) ? "" : BL.deadResting && BL.deadResting(s, ref) ? "resting after an errand" : "out on an errand";
  const crAw = i => awT("ud:cr:" + H.creatures[i].name), dkAw = i => awT("ud:dk:" + H.dkNames[i]);
  const crStr = c => c.fl && BL.flRankName ? `${BL.flRankName(c)} \u00b7 strength ${Math.round(c.pw)}` : c.sov && BL.sovRankName ? BL.sovRankName(s, c.sov) : `strength ${Math.round(c.pw || C.CREATURES[c.key].power)}`;
  const row = (a, i, name, sub, on, dis) => `<button class="prow${on ? " on" : ""}" data-a="${a}" data-i="${i}" ${dis ? "disabled" : ""}><span class="grow"><b>${esc(name)}</b>${name === M ? ' <span class="pill gold" style="font-size:12px;padding:0 8px">Marshal</span>' : ""}<span class="tiny dim" style="display:block">${esc(sub)}</span></span><span class="ck">${on ? "\u2713" : ""}</span></button>`;
  let title = "", body = "", hint = "";
  if (k === "lead" || k === "co") {
    const co = k === "co", coOn = gl != null ? cmd.co : (sel.co || []), gcoOn = sel.gco || [];
    title = co ? "Beside them" : "Who leads"; hint = co ? "Up to two. Each gives half their gift. Tap again to send them back." : "The leader's gift shapes the whole host.";
    const gRows = Gall.filter(i => !hurt(i) && !(co && i === gl)).map(i => row(co ? "sumgco" : "sumglead", i, H.creatures[i].name, crStr(H.creatures[i]) + (crAw(i) ? ` \u00b7 ${crAw(i)}` : ""), co ? gcoOn.includes(i) && (sel.creatures || []).includes(i) : i === gl, !!crAw(i)));
    const dRows = H.dkNames.map((n, i) => i).filter(i => !(co && gl == null && i === sel.lead && sel.deathknight)).map(i => row(co ? "sumco" : "sumlead", i, H.dkNames[i], `Death knight \u00b7 ${BL.ubTitle(H.dkXp[i] || 0)} \u00b7 ${plural(Math.floor(H.dkXp[i] || 0), "battle")}${dkAw(i) ? ` \u00b7 ${dkAw(i)}` : ""}`, co ? coOn.includes(i) : gl == null && sel.deathknight && i === sel.lead, !!dkAw(i)));
    body = (gRows.length ? `<h3 class="sub">The greater dead</h3>${gRows.join("")}` : "") + (dRows.length ? `<h3 class="sub">Death knights</h3>${dRows.join("")}` : "");
  } else {
    const g = k.slice(4), L = (V.creG && V.creG[g]) || [], n = L.filter(i => sel.creatures.includes(i)).length;
    title = { g: "The greater dead", v: "Sovereigns", b: "Beasts and the rest" }[g] || "Who comes"; hint = `${n} of ${L.length} coming. Tap to send or keep home.`;
    body = `<button class="chip" data-a="sumgrp" data-k="${g}" data-v="${n < L.length ? 1 : 0}" style="margin:0 0 6px">${n < L.length ? "All of them" : "None"}</button>` + L.map(i => { const c = H.creatures[i], h = hurt(i);
      return row("sumcre", i, c.name, `${crStr(c)}${h ? ` \u00b7 hurt, ${plural(c.hurt - s.turn, "season")}` : crAw(i) ? ` \u00b7 ${crAw(i)}` : free ? "" : ` \u00b7 ${C.SUMMON_MANA[c.key] || 10} mana`}${one && c.key === "bonegiant" ? " \u00b7 2 places" : ""}`, sel.creatures.includes(i), h || !!crAw(i)); }).join("");
  }
  return `<div class="pickov" data-a="cmdpick" data-k=""><div class="pickbox" data-a="nop"><div class="hrow" style="margin-bottom:4px"><h2 class="grow" style="margin:0">${esc(title)}</h2><button class="chip" data-a="cmdpick" data-k="">Done</button></div><p class="tiny dim" style="margin:0 0 8px">${esc(hint)}</p>${body}</div></div>`;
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
  const step = (k, label, have) => have ? `<div class="hrow small" style="margin:6px 0"><span class="grow">${label} <span class="dim">(${fmt(have)})</span></span><span class="stepper" style="grid-template-columns:44px 64px 44px;width:164px"><button class="btn center" data-a="sumstep" data-k="${k}" data-d="-1">−</button><input type="text" inputmode="numeric" id="sum_${k}" value="${sel[k] || 0}" aria-label="${label}"><button class="btn center" data-a="sumstep" data-k="${k}" data-d="1">+</button></span></div>` : "";
  const host = where === "host", free = host || (where === "fight" && BL.inHollow(s)), sh = V.sumShare == null ? 100 : V.sumShare;   // -1 = picked by hand, 0 = no dead (beasts only)
  // v1.3.7 (Renzio: "why is this all I can afford?"): in a skirmish the limit is how many you can command, not mana. Say so.
  const cap = where === "fight" && !free ? BL.fightCap(s) : 0, dom = ["skeleton", "ghoul", "deathknight"].reduce((a, k) => a + (sel[k] || 0) * C.HOLLOW[k].dom, 0), one = where === "fight" && C.FIGHT_PLACES;   // v1.8.42
  const pin = !host; return `<div class="card night${pin ? " sumfit" : ""}">${pin ? "<div class=\"sumtop\">" : ""}<h2>${host ? "Who goes down" : `Summon ${esc(BL.armyName(s))}`}</h2><p class="tiny dim" style="margin:0 0 6px">${host ? "They hunt without you: free, as many as you like, and nobody living sees. The knight you name to lead commands them. The host matches what you send, and so do the spoils: a small hunt is a small risk for a small prize. Those you send are spent for the season; the rest can hunt again." : `Mana ${Math.round(s.hero.mana)}. `}${host ? "" : free ? "You're in the Hollow: your dead come free, as many as you like, and nobody living sees." : where === "fight" ? `Up to ${C.FIGHT_PLACES} of your big dead (a bone giant takes two places); skeletons, ghouls and companies stay home. They guard you in front or fight at your side. Knights, wights and revenants can be destroyed; beasts and sovereigns limp home hurt.` : "It costs 8, a little for every hundred, and more for knights and beasts."}${free ? "" : " The more they see, the more they'll talk."}</p>
    ${one ? "" : `<label class="lab" for="sumshare">Send <b id="sumsharelab">${sumShareLab(sh)}</b></label><input type="range" id="sumshare" data-w="${where}" min="0" max="100" step="1" value="${sh < 0 ? 100 : sh}" style="width:100%" aria-label="Share of the dead to send">`}
    <div class="row">${[["all", one ? "The strongest" : cap ? "As many as I can command" : free ? "All of them" : "Everything I can afford"], ["cheap", one ? "The cheapest" : "Only the cheap dead"], ...(H.creatures.length ? [["beasts", "Beasts only"]] : []), ...(s.lastSummon ? [["last", "Same as last time"]] : [])].map(([k, n]) => `<button class="chip" data-a="sumpreset" data-k="${k}" data-w="${where}">${n}</button>`).join("")}</div>${pin ? `</div><div class="summid" data-keepy>` : ""}
    ${one ? `<p class="tiny" style="margin:6px 0 0" data-places="${BL.fightPlaces(s, sel)}">Places <b>${BL.fightPlaces(s, sel)}/${C.FIGHT_PLACES}</b></p>` : `${step("skeleton", "Skeletons", H.skeleton)}${step("ghoul", "Ghouls", H.ghoul)}`}
    ${!one && (H.armSk || H.armGh) ? `<p class="tiny dim" style="margin:0">In mail, and they go first: ${[H.armSk ? `${fmt(Math.min(H.armSk, sel.skeleton || 0))} skeletons` : "", H.armGh ? `${fmt(Math.min(H.armGh, sel.ghoul || 0))} ghouls` : ""].filter(Boolean).join(", ")}.</p>` : ""}${step("deathknight", "Death knights", H.deathknight)}
    ${cmdSlots(s, sel)}
    ${cap && !one ? `<p class="tiny" style="margin:6px 0 0">Command <b id="sumcmd" style="color:${dom >= cap ? "var(--warn)" : "var(--ink)"}">${fmt(dom)}/${fmt(cap)}</b> <span class="dim">(skeleton 1, ghoul 2, death knight 10). It grows with your necromancy rank. Beasts don't count.</span></p>` : ""}
    ${where === "battle" && s.pending && BL.arrivals ? (A => A.length > 1 ? `<label class="lab">How they come</label><div class="row" style="flex-wrap:wrap">${A.map(a => `<button class="chip${a.on ? " on" : ""}" data-a="arrive" data-k="${a.k}" aria-pressed="${a.on}">${esc(a.n)}</button>`).join("")}</div><p class="tiny dim" style="margin:4px 0 0">${esc(A.find(a => a.on).d)}</p>` : "")(BL.arrivals(s, s.pending)) : ""}
    ${where === "battle" && s.pending && BL.wk && (BL.wk.line(s, s.pending) || {}).v === 2 ? `<p class="tiny" style="margin:6px 0 0;color:var(--warn)">${esc(BL.wk.line(s, s.pending).t)} What they're ready for does much less here.</p>` : ""}
    ${creLines(s, sel, free, one)}${pin ? "</div>" : ""}${cmdPicker(s, sel, free, one)}
    <div class="row" style="margin-top:8px"><button class="btn hollow primary center" id="sumgo" data-a="sumgo" data-w="${where}" ${ok ? "" : "disabled"}>${sumGoInner(s, sel, where)}</button><button class="btn center" data-a="sumcancel"><b>Cancel</b></button></div></div>`;
}
/* v9.0.0 (Renzio): a fight fits on one screen. Whatever has a price, in mana or in momentum, is a short button with its name and what it costs: the first tap
   says what it does and who'll see, the second does it. Everything else is one tap. Each keeps its own place for the whole fight, and one that's used or
   can't be used yet stays there, grey, so nothing jumps under your thumb */
const PWN = { firestorm: ["Fire", "fire"], burninghost: ["Burning host", "fire"], wraiths: ["Wraith Host"], arise: ["Arise"], unveil: ["Let them see"], summon: ["Summon"], laststand: [""], spell: ["Grave Touch"], fire: ["Kindle", "fire"] }, priced = id => !!PWN[id] || /^t_/.test(id);
const pwOn = s => s.pending && V.pwAt === s.pending ? V.pw : null;
const pwBtn = (s, a, m) => { const n = PWN[m.id] && PWN[m.id][0] || m.name.replace(/ · \d+◆$/, "").replace(/^Ask (.*) to come$/, "$1"), mo = (m.name.match(/(\d+)◆$/) || [])[1], mana = (m.desc.match(/(\d+) mana/) || [])[1], price = m.price || (mo ? "◆".repeat(+mo) : mana ? `${mana} mana` : m.id === "summon" ? `${fmt(BL.hollowCount(s))} dead` : "Once"), on = pwOn(s) === m.id;
  return `<button class="btn pw ${m.tech ? "tech" : PWN[m.id] && PWN[m.id][1] || "hollow"}${on ? " on" : ""}" data-a="${a}" ${a === "move" ? "data-m" : "data-id"}="${m.id}" ${m.ok ? "" : "disabled"} aria-expanded="${on}" aria-label="${esc(`${m.name}. ${m.desc}`)}"><b>${esc(n)}</b><span>${esc(price)}</span></button>`; };
// what it does, what it costs, who'll see. A warning is the last thing said and the easiest to see
const pwAsk = (s, a, L) => { const m = L.find(m => m.id === pwOn(s) && m.ok); if (!m) return ""; const S = m.desc.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || [m.desc], w = S.length > 1 && /\b(see|talk|tell|kill you|lose and are exposed)\b/i.test(S[S.length - 1]) ? S.pop() : "";
  return `<div class="pwask" role="dialog" aria-label="${esc(m.name)}"><b>${esc(m.name)}</b><p>${esc(S.join(""))}${w ? `<b class="warnt">${esc(w)}</b>` : ""}</p><div class="pwrow"><button class="btn center" data-a="pwno"><b>Not now</b></button><button class="btn center primary" data-a="${a}" ${a === "move" ? "data-m" : "data-id"}="${m.id}"><b>${m.tech ? "Do it" : "Yes"}</b></button></div></div>`; };
const pwGrid = (s, a, L, all) => L.length ? `<div class="pws n${L.length === 4 ? 2 : Math.min(3, L.length)}">${L.map(m => pwBtn(s, a, m)).join("")}</div>` : "";
// health and mana side by side, with the numbers
const hpPair = (s, arm) => { const h = s.hero, one = (n, v, m, c, low) => `<div><div class="barrow"><span>${n}</span><b${low ? ' style="color:var(--bad)"' : ""}>${Math.round(v)} / ${m}</b></div>${bar(v, m, c)}</div>`, mh = BL.maxHp(s); return `<div class="hpp">${one(`${esc(s.hero.name)}${arm ? ` <span class="dim">· ${esc(arm)}</span>` : ""}`, h.hp, mh, "#c2485a", h.hp <= mh * 0.25)}${s.origin ? one("Mana", h.mana, BL.maxMana(s), "#8c7cf0") : ""}</div>`; };
// what just happened, and the whole of it a tap away
const lastSaid = L0 => { const L = L0.filter(Boolean); let k = L.length - 1; if (k < 0) return ""; let t = L[k].replace(/^The (opening|turning point|decision): /, ""); if (t === L[k] && t.length < 26 && k > 0) t = `${L[k - 1]} ${t}`; return t; };
const nowLine = (L, wait) => `<div class="bnow"><div class="bnt">${wait ? '<p class="bcap"></p>' : ""}<p class="${wait ? "st-after" : "fade"}">${esc(lastSaid(L))}</p></div>${L.length ? '<button class="bmore" data-a="bover" data-k="log">More</button>' : ""}</div>`;
const overOn = s => s.pending && V.bovAt === s.pending ? V.bov : null;
const overBox = (title, body) => `<div class="bover" data-a="bover" data-k=""><div class="bovb" data-a="nop"><div class="hrow"><h3 class="grow">${title}</h3><button class="chip" data-a="bover" data-k="">Close</button></div>${body}</div></div>`;
const logBox = L => overBox("What's happened", `<div class="log">${L.filter(Boolean).map((l, i, a) => `<p class="${i === a.length - 1 ? "" : "muted"}">${esc(l)}</p>`).join("")}</div>`);
function pFight(s, f) {
  const foe = f.foe, M = f.over ? [] : BL.fightMoves(s), arm = f.ctx.blunt ? "blunt sword" : BL.masked(s, f) ? "a plain sword" : s.hero.blade ? "" : BL.heroSword(s), name = esc(foe.name.replace(/^an? /, "").replace(/^./, c => c.toUpperCase())), T = M.filter(m => priced(m.id)), O = M.filter(m => !priced(m.id)), base = O.filter(m => /^(strike|parry|feint)$/.test(m.id)), rest = O.filter(m => !base.includes(m));
  // techniques hold their places: one you can't use this moment stays, grey
  const wk = BL.moveKind && C.TECH ? BL.moveKind(s) : null, R = BL.swordRank(s), tech = !f.over && wk ? [["read", C.TECH.read], [wk, C.TECH[wk]], ["finish", C.TECH.finish]].filter(([, t]) => t && R >= t.rank).map(([k, t]) => T.find(m => m.id === "t_" + k) || { id: "t_" + k, name: `${t.name} · ${t.cost}◆`, desc: t.desc, ok: false, tech: 1 }) : [], pw = T.filter(m => !/^t_/.test(m.id)), P = T.filter(m => m.tech && !tech.some(q => q.id === m.id)).concat(tech, pw);
  const btn = m => `<button class="btn" data-a="move" data-m="${m.id}" ${m.ok ? "" : "disabled"}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`, tip = (s.fightN || 0) < 2 || OPEN["i-fight"];
  if (!f.over && V.sumOpen === "fight") return `<div class="fitf fgt sum"><div class="bhead"><h2>${name}</h2></div><div class="barrow"><span>Enemy</span><b>${Math.round(foe.hp)} / ${foe.max}</b></div>${bar(foe.hp, foe.max, "#a33a4c")}${hpPair(s)}${summonPanel(s, "fight")}</div>`;
  return `<div class="fitf fgt"><div class="bhead"><h2>${name}</h2>${BL.foeStrength && !f.over ? `<span class="bsub">${fmt(BL.foeStrength(s, foe))} against your ${fmt(BL.strength(s))}</span>` : ""}</div>
  ${!f.over && f.ctx.data && f.ctx.data.warned ? `<p class="tiny" style="margin:0"><b style="color:var(--bad)">This fight can kill you.</b></p>` : ""}
  <div><div class="barrow"><span>Enemy</span><b>${Math.round(foe.hp)} / ${foe.max}</b></div>${bar(foe.hp, foe.max, "#a33a4c")}</div>
  ${f.allies && f.allies.hp > 0 ? `<div><div class="barrow"><span>${esc(f.allies.desc)}</span><b>${f.allies.max ? `${Math.round(f.allies.hp)} / ${Math.round(f.allies.max)}` : "with you"}</b></div>${f.allies.max ? bar(f.allies.hp, f.allies.max, "#6c5fc4") : ""}</div>` : ""}
  ${hpPair(s, arm)}
  ${!f.over && (f.mo || R >= 1) && C.MO_MAX ? `<div class="barrow"><span>Momentum${P.some(m => m.tech && m.ok && m.id !== "t_read") ? ' <b style="color:var(--gold)">to spend</b>' : ""}${f.phase === 2 ? ` · <b style="color:var(--warn)">they've changed</b>` : ""}</span><b>${"◆".repeat(f.mo || 0)}${"◇".repeat(C.MO_MAX - (f.mo || 0))}</b></div>` : ""}
  <div class="tell">${f.over ? f.over === "won" ? "Victory." : f.over === "fled" ? "You got away." : "Defeat." : esc(f.tell)}</div>
  ${nowLine(f.log)}
  <div class="fgrow">${!f.over && !f.ctx.blunt && BL.twoOn(s) ? PT.slot("pair", BLF.pair(s, BL.masked(s, f)), { w: 360, h: 112, label: "Your two swords, crossed", style: "margin:0" }) : ""}</div>
  ${f.over ? `<button class="btn primary center" data-a="fightcont"><b>Continue</b></button>` : `<div class="bact"><div class="mv3">${base.map(btn).join("")}</div>${P.length ? `<div class="pwbox">${pwAsk(s, "move", T)}${pwGrid(s, "move", P)}</div>` : ""}${rest.length ? `<div class="mvr">${rest.map(btn).join("")}</div>` : ""}</div>${tip ? `<p class="tiny dim" style="margin:0">Parry an attack, feint a guard, and don't stand in front of a heavy blow. Clean reads build momentum (◆) for your techniques. Some foes lie with their bodies.</p>` : ""}`}
  ${overOn(s) === "log" ? logBox(f.log) : ""}</div>`;
}
function pDungeon(s, g) {
  const D = C.DUNGEONS[g.site];
  return `<div class="fitf dgn"><div class="bhead"><h2>${esc(D.name.replace(/^the /, "The "))}</h2><span class="bsub">Floor ${g.floor} of ${g.floors}${g.cleared ? " · cleared" : ""}</span></div>
  <div class="tell">${esc(g.room.text)}</div>
  ${hpPair(s)}
  ${g.band ? `<div class="barrow"><span>${esc(g.band.desc)}</span><b>${Math.round(g.band.hp)} / ${Math.round(g.band.max || g.band.hp)}</b></div>${bar(g.band.hp, g.band.max || g.band.hp, "#6c5fc4")}<p class="tiny dim" style="margin:2px 0 6px">Your dead walk with you. Keeping them for the next fight: ${BL.bandKeep(s, g.band) ? `${BL.bandKeep(s, g.band)} mana` : "free"}.</p>` : ""}
  <p class="small muted" style="margin:6px 0">Carrying: ${esc(`${fmt(g.loot.gold)} gold${g.loot.pages ? `, ${g.loot.pages} lore` : ""}${g.loot.books.length ? `, ${g.loot.books.map(b => C.BOOKS[b].name).join(", ")}` : ""}${g.corpses ? `, ${g.corpses} bodies to raise` : ""}`)}</p>
  <div class="dgo">${BL.dungeonChoices(s).map(c => `<button class="btn ${c.id === "raisebones" ? "hollow" : c.id === "leave" ? "" : ""}" data-a="dg" data-id="${c.id}" ${c.ok ? "" : "disabled"}><b>${esc(c.name)}</b>${c.desc ? `<span>${esc(c.desc)}</span>` : ""}</button>`).join("")}</div></div>`;
}
function sideList(units, est) {
  const by = {}; for (const u of units) { if (u.hero) continue; by[u.type] = (by[u.type] || 0) + u.men; }
  return Object.keys(by).map(t => `<div>${est ? "~" : ""}${fmt(est ? Math.round(by[t] / 10) * 10 || by[t] : by[t])} ${esc(C.UNITS[t].plural)}</div>`).join("");
}
function pBattle(s, b) {
  const T = C.TERRAIN[b.terrain], P = C.PLACES[b.place];
  let h = `<h2>${esc(b.name)}</h2><p class="small muted" style="margin:0">${esc(P.name.replace(/^the /, "The "))} <button class="pill" data-a="fwhy" data-w="${esc(T.note)}">${esc(T.name)}</button> ${b.att === "you" ? "You attack" : "You defend"}</p>`;
  // v7.7.0: the map took the room, so each army is a heading with its spirit beside it, then who's in it in a row
  const spirit = k => `<span>Morale ${Math.max(0, Math.round(b.morale[k]))}</span>`, armies = `<div class="armies" style="margin-top:8px"><div class="side"><h3>Yours ${spirit("you")}</h3><div>${esc(s.hero.name)} (worth ~${fmt(BL.heroWorth(s))} men)</div><div class="who">${sideList(b.you.units)}</div>${b.summoned ? `<div style="color:#cfc4ff">The Hollow: ${fmt(BL.hollowCount(s))} dead</div>` : ""}</div>
    <div class="side"><h3>Theirs ${spirit("them")}</h3><div class="who">${sideList(b.them.units, !b.known && b.phase === "setup")}</div><div>Generalship ${b.them.gen}</div></div></div>`;
  if (b.phase === "setup") {
    const opts = BL.tacticOptions(s);
    h += field(s, b) + armies + `<div class="card"><h2>The plan</h2>${(() => { const tb = o => `<button class="btn ${b.tYou === o.id ? "primary" : ""}" data-a="btac" data-id="${o.id}" ${o.ok ? "" : "disabled"}><b>${esc(o.name)}${o.mastered ? ' <span class="pill good">Mastered</span>' : ""}</b>${(t => t ? `<span>${t}</span>` : "")(`${esc(o.ok ? (b.known ? matchHint(o.id, b.tThem) : b.tYou === o.id ? C.TACTICS[o.id].desc : "") : o.why)}${o.ok && !b.known ? riskHint(s, b, o.id) : ""}`)}</button>`, ok = opts.filter(o => o.ok), no = opts.filter(o => !o.ok);
      return ok.map(tb).join("") + (no.length ? fold("btac-no", `<span class="small dim">${no.length} you can't use here</span>`, no.map(tb).join(""), "row-fold") : ""); })()}</div>
    ${knowRow(s, b)}${lineCard(s, b)}<div class="log">${b.log.slice(-3).map(l => `<p class="muted">${esc(l)}</p>`).join("")}</div>
    <div class="row"><button class="btn" data-a="bscout" ${b.scouted ? "disabled" : ""}><b>Send scouts</b><span>${b.scouted ? (b.known ? "Their plan is known." : "Nothing learned.") : "Their formation, their numbers"}</span></button><button class="btn" data-a="bwithdraw"><b>Refuse the fight</b><span>Costs renown.</span></button></div>
    ${BL.canQuick && BL.canQuick(s, b) ? `<div class="grid2 keep2 stay"><button class="btn center" data-a="bquick"><b>Settle it</b></button><button class="btn primary center" data-a="bbegin"><b>Fight it</b></button></div>` : `<button class="btn primary center stay" data-a="bbegin"><b>${b.alone && !b.start.you ? "Go in" : "Sound the advance"}</b></button>`}`;
  } else if (b.phase === "done") {
    const won = b.result === "won";
    return `<div class="fitf btl done"><div class="bhead"><h2>${esc(b.name)}</h2><button class="pill" data-a="fwhy" data-w="${esc(T.note)}">${esc(T.name)}</button></div>${(() => { const rec = s.battles.find(x => x.id === b.id); return window.BLS.can(rec) ? window.BLS.box(rec, { auto: 1 }) : rec && rec.rounds.length && rec.you.length && rec.start ? window.BLM.replay(rec, s, true) : liveDiagram(s, b); })()}<div class="tell st-after" style="${won ? "background:#1d2c22;border-color:#3f7a4c" : ""}">${won ? "Victory." : b.result === "declined" ? "No battle." : b.result === "withdrew" ? "Retreat." : "Defeat."}</div>
    <div class="st-after"><p>${esc(b.summary || "")}</p>${b.why ? `<p class="small" style="margin:0 0 6px"><b>${esc(b.why.split(":")[0])}:</b>${esc(b.why.slice(b.why.indexOf(":") + 1))}</p>` : ""}</div>
    <div class="row"><button class="btn center more" data-a="bover" data-k="log"><b>How it went</b></button><button class="btn primary center" data-a="bcont"><b>Continue</b></button></div>${(o => o === "log" ? logBox(b.log) : o ? armyBox(s, b, o) : "")(overOn(s))}</div>`;
  } else {
    return fitBattle(s, b, T, P);
  }
  return h;
}
// v5.3.1: who has the van, who waits. Naming nobody is the battle as it always was.
/* v9.0.0 (Renzio): the battle on one screen, nothing to scroll. The two armies, the field with all the room that's left, how it's going, your health and
   mana, what just happened, then the orders and the powers under your thumb. Tap an army for who's in it, More for everything that's been said */
const ORDER_AT = { advance: 0, commit: 0, pursue_feint: 0, press: 0, hold: 1, reserve: 1, hold_line: 1, pursue: 1, loose: 2, feign: 2, duel: 3, withdraw: 3 }, PW_AT = ["firestorm", "burninghost", "wraiths", "arise", "summon", "laststand", "unveil"];   // unveil comes and goes with how the day is, so it's last: nothing moves when it does
function battlePowers(s, b, L) {
  const out = L.filter(m => priced(m.id)), has = id => out.some(m => m.id === id), put = (id, name, price, desc) => { if (!has(id)) out.push({ id, name, price, desc: desc || price, ok: false }); };
  if (!b.led && BL.fireRank && BL.fireRank(s) >= 1 && !has("firestorm") && !has("burninghost")) put(BL.fireRank(s) >= 4 ? "burninghost" : "firestorm", "Fire", "Used");
  if (!b.led && BL.canWraiths && BL.canWraiths(s)) put("wraiths", "Wraith Host", "Used");
  if (b.aro) put("arise", "Arise", "Used"); else if (BL.ariseCan && BL.ariseCan(s, b)) put("arise", "Arise", b.round < 2 ? "Not yet" : "Too few dead", "Not enough have fallen yet.");
  if (b.summoned) put("summon", "Summon", "They're here"); if (b.eld) put("laststand", b.eld.n.split(" ")[0], "Here");
  return out.sort((x, y) => PW_AT.indexOf(x.id) - PW_AT.indexOf(y.id));
}
const armyBox = (s, b, k) => { const known = b.known || b.round > 1 || b.phase === "done", tac = k === "you" ? C.TACTICS[b.tYou].name : known ? C.TACTICS[b.tThem].name : "not known"; return overBox(k === "you" ? "Yours" : "Theirs", `<div class="armies one"><div class="side"><div class="barrow"><span>Morale</span><b>${Math.max(0, Math.round(b.morale[k]))}</b></div><div class="barrow"><span>Formation</span><b>${esc(tac)}</b></div>${k === "them" ? `<div class="barrow"><span>Generalship</span><b>${b.them.gen}</b></div>` : ""}<div class="who">${sideList(b[k].units, k === "them" && !b.known && b.phase === "setup")}</div>${k === "them" && s.origin && !b.led && (s.orders.walk || BL.hollowCount(s) > 0) ? `<label class="lab">If they run, and they've seen your dead, who gets home?</label>${walkSeg(s)}` : ""}${k === "you" ? `<div style="margin-top:6px">${esc(s.hero.name)} (worth ~${fmt(BL.heroWorth(s))} men)</div>${b.summoned ? `<div style="color:#cfc4ff">The Hollow: ${fmt(BL.hollowCount(s))} dead</div>` : ""}` : ""}</div></div>`); };
const momAt = b => Math.max(2, Math.min(98, 50 + (b.mom || 0) * 16));
function fitBattle(s, b, T, P) {
  const L = BL.roundChoices(s), O = L.filter(m => !priced(m.id)), W = /^r[wv]$/.test(b.phase) ? [] : battlePowers(s, b, L), cell = [null, null, null, null], staged = window.BLS.on(), ask3 = b.phase === "rw" || b.phase === "rv", phase = b.phase === "rw" ? "They're running" : b.phase === "rv" ? "They're all looking" : ["", "The opening", "The turning point", "The decision"][b.round], over = overOn(s), open = V.sumOpen === "battle";
  for (const m of O) { let i = ORDER_AT[m.id]; if (i == null || cell[i]) i = cell.findIndex(c => !c); if (i < 0) cell.push(m); else cell[i] = m; }
  const ord = m => m ? `<button class="btn" data-a="bround" data-id="${m.id}" ${m.ok ? "" : "disabled"}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>` : "<i></i>", spirit = k => Math.max(0, Math.round(b.morale[k]));
  const top = staged ? "" : `<div class="st-top">${["you", "them"].map(k => `<button class="st-side ${k}" data-a="bover" data-k="${k}"><div><b>${esc(k === "you" ? s.hero.name : b.them.name || "The enemy")}</b><span>${fmt(b[k].units.reduce((a, u) => a + (u.hero ? 0 : u.men), 0))} men · morale ${spirit(k)}</span></div></button>`).join("")}</div>`;
  const head = `<div class="bhead"><h2>${esc(b.name)}</h2><span class="bsub"><button class="pill" data-a="fwhy" data-w="${esc(T.note)}">${esc(T.name)}</button> ${b.att === "you" ? "You attack" : "You defend"}</span></div>`;
  if (open) return `<div class="fitf btl sum">${head}${hpPair(s)}${summonPanel(s, "battle")}</div>`;
  return `<div class="fitf btl">${head}${top}${staged ? field(s, b) : `<div class="oldf">${liveDiagram(s, b)}</div>`}
  <div class="bmid"><div><div class="bmet"><span>They're winning</span><b>${phase}</b><span>You're winning</span></div><div class="momentum thin" role="img" aria-label="${b.mom > 0.15 ? "You're winning" : b.mom < -0.15 ? "They're winning" : "Even"}"><i data-mom="${momAt(b)}" style="left:calc(${staged ? window.BLS.was(b, momAt(b)) : momAt(b)}% - 2px)"></i></div></div>
  ${hpPair(s)}${nowLine(b.log, staged)}</div>
  <div class="bact"><div class="orders${ask3 ? " three" : ""}" role="group" aria-label="${esc(phase)}: your orders">${(ask3 ? L : cell).map(ord).join("")}</div>${W.length ? `<div class="pwbox">${pwAsk(s, "bround", L)}${pwGrid(s, "bround", W)}</div>` : ""}</div>
  ${over === "log" ? logBox(b.log) : over === "you" || over === "them" ? armyBox(s, b, over) : ""}</div>`;
}
function lineCard(s, b) {
  if (!BL.lineOpen || !BL.lineOpen(s)) return ""; const P = b.post || {}, nm = id => { const c = s.companies.find(c => c.id === id); return c ? c.name : ""; };
  // one row a company, the van and the reserve beside it, so an army of eight still fits
  const V1 = BL.lineRows(s, "van"), R1 = BL.lineRows(s, "res"), chip = (post, r, t) => `<button class="chip${r.on ? " on" : ""}" data-a="bline" data-p="${post}" data-id="${r.id}" aria-pressed="${r.on}" ${r.why ? "disabled" : ""} style="margin:0">${t}</button>`;
  const rows = V1.map((v, i) => { const r = R1[i], no = v.why && r.why ? v.why : v.why && /hurt|lead/i.test(v.why) ? v.why : ""; return `<div class="hrow small" style="margin:2px 0"><span class="grow"><b>${esc(v.name[0].toUpperCase() + v.name.slice(1))}</b> <span class="dim">${fmt(v.men)}${v.who ? ` · ${esc(shortK(v.who))}` : ""}${no ? ` · ${esc(/ is hurt\.$/.test(no) ? "hurt" : (no[0].toLowerCase() + no.slice(1)).replace(/\.$/, ""))}` : v.knack ? " · born to it" : v.proud ? " · wants the van" : ""}</span></span>${chip("van", v, "Van")} ${chip("res", r, "Reserve")}</div>`; }).join("");
  const L = !b.post && BL.lineLast(s), sum = b.post ? `${P.van ? `<b>${esc(nm(P.van))}</b> in the van` : ""}${P.van && P.res ? ", " : ""}${P.res ? `<b>${esc(nm(P.res))}</b> held back` : ""}` : `<span class="dim">everyone together</span>`;
  return fold("bline", `<span>The line: ${sum}</span>`, `${L ? `<button class="chip" data-a="blast" style="margin-top:6px">Same as last time: ${esc([L.use.van && `${nm(L.use.van)} in the van`, L.use.res && `${nm(L.use.res)} held back`].filter(Boolean).join(", "))}</button>` : ""}
    <p class="tiny dim" style="margin:2px 0">The van leads, and the reserve waits for the end. ${ibtn("i-line")}</p>${itxt("i-line", "Van: hits a quarter harder until the end, loses nearly twice the men, and risks its captain. Proud captains mind being passed over for lesser ones. Reserve: safe until sent in. Early, they're just more men; at the end they hit nearly twice as hard. If the day is lost first, they cover the retreat.")}${rows}`, "bdfold");
}
// v9.0.0: what they know about you, in one line, and what they've got for it a tap away
function knowRow(s, b) { const k = BL.wk && s.origin && BL.wk.line(s, b); if (!k) return ""; const t = `<span${k.v === 2 ? ' style="color:var(--warn)"' : ""}>${esc(k.t)}</span>`; return k.L.length ? fold("bknow", t, k.L.map(x => `<p class="tiny" style="margin:2px 0">${esc(x)}</p>`).join(""), "bdfold") : `<p class="small muted" style="margin:8px 0">${t}</p>`; }
const WALK = [["none", "Nobody"], ["one", "One man"], ["run", "All of them"], ["", "Ask me"]];
const walkSeg = s => `<div class="seg names">${WALK.map(([v, n]) => `<button data-a="walk" data-v="${v}" class="${(s.orders.walk || "") === v ? "on" : ""}" aria-pressed="${(s.orders.walk || "") === v}">${n}</button>`).join("")}</div>`;
const field = (s, b) => window.BLS.on() ? window.BLS.box(b, { live: 1 }) : liveDiagram(s, b);
function liveDiagram(s, b) {
  return window.BLM.battle({ terrain: b.terrain, tYou: b.tYou, concealed: b.phase === "setup" && !b.known, tThem: b.phase === "setup" && !b.known ? "line" : b.tThem, you: b.you.units, them: b.them.units, heroDown: b.heroDown, champDead: b.champDead, result: b.phase === "done" ? b.result : null, dead: BL.deadShow(s, b) }, s);
}
function pFall(s, p) {
  const choices=BL.fallChoices(s);
  const key=V.weighLand?.event===p && V.weighLand.choice;
  const offer=choices.find(o=>o.id===key && !o.no);
  const terms=offer && BL.landTerms(s,p.id,key);
  if (terms) return `<h2>${esc(HNm(p.id))}</h2>${estateSeal(s,p.id)}<h3 class="sub">${esc(offer.name)}</h3>
    ${estateTable(s,terms,false)}<p class="small muted">${esc(offer.desc)}</p>
    <button class="btn primary center" data-a="fall" data-id="${esc(key)}"><b>Confirm · ${esc(offer.name)}</b></button>
    <button class="btn center" data-a="weighland"><b>Back to all terms</b></button>`;
  return `<h2>${esc(HNm(p.id))} is yours</h2><p>${p.how === "night" ? "The gates stand open. Nobody inside is left to argue." : p.how === "starved" ? "The garrison marches out, thin and silent." : p.how === "terms" ? (s.pendingTerms && s.pendingTerms.kind !== "yield" ? "The gates open on the terms you agreed. Everyone inside walked out alive. You gave your word." : "The gates open, and they trust to your mercy. You promised nothing.") : "Your men are over the walls."} What becomes of ${p.seat && !s.realm.hold[p.id].lord ? esc(C.HOUSES[p.from].head) : s.realm.hold[p.id].lord ? esc(s.realm.hold[p.id].lord.name) : "the place"}?</p>
  <p class="small muted">${fmt(s.realm.hold[p.id].levy)} levies · ${Math.round(BL.prosOf(s,p.id))} prosperity. A sworn lord may ask for winter relief. Your heir inherits the answer.</p>
  <details class="fold"><summary>Compare land and income</summary>${choices.filter(c=>!c.no).map(c=>`<button class="btn" data-a="weighland" data-id="${esc(c.id)}"><b>${esc(c.name)} ›</b></button>`).join("")}</details>
  ${choices.map(c => `<button class="btn" data-a="fall" data-id="${c.id}" ${c.no ? "disabled" : ""}><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join("")}`;
}
function pMask(s) {
  if (V.mask == null) V.mask = "";
  return `<h2>A name for the night</h2><p class="muted">What will people call the masked rider who walks with the dead? Nobody must ever connect it to ${esc(s.hero.name)}.</p>${armourPic(s, 130, 156, { down: 1 })}
  <label class="lab" for="maskname">Name</label><input ${NAMEBOX} id="maskname" maxlength="28" placeholder="${esc(C.MASK_NAMES[0])}" value="${esc(V.mask)}">
  <div class="row" style="margin-top:6px">${C.MASK_NAMES.map(n => `<button class="chip" data-a="maskpick" data-w="${esc(n)}">${esc(n)}</button>`).join("")}</div>
  <p class="tiny dim">Each season you can choose one night deed, on top of your day. Your day action is your alibi. Too many nights in a row and you'll be exhausted.</p>
  <button class="btn primary center" data-a="maskdone"><b>Ride as ${esc(V.mask || C.MASK_NAMES[0])}</b></button>`;
}
// v3.2.0 (Renzio lost a shield wall to a feigned retreat): unscouted, warn when something they could do would break this formation
function riskHint(s, b, mine) {
  if (!BL.theirLikely || !C.MATCHUP[mine]) return ""; const L = BL.theirLikely(s, b).filter(t => C.MATCHUP[t] && C.MATCHUP[mine][t] != null);
  const bad = L.filter(t => C.MATCHUP[mine][t] <= 0.8).sort((x, y) => C.MATCHUP[mine][x] - C.MATCHUP[mine][y]);
  return bad.length ? ` <b style="color:var(--warn)">Risky: they could ${bad[0] === "feigned" ? "fake a rout" : "use a " + C.TACTICS[bad[0]].name.toLowerCase()}, which breaks it. Scout first.</b>` : "";
}
function matchHint(mine, theirs) {
  const v = C.MATCHUP[mine][theirs];
  return `${v >= 1.12 ? "Strong" : v >= 1.03 ? "Good" : v > 0.97 ? "Even" : v > 0.88 ? "Weak" : "Bad"} against their ${C.TACTICS[theirs].name.toLowerCase()}.`;
}
function pRaise(s, p) {
  const I = BL.raiseInfo(s);
  if (I.room <= 0 && !I.dk) return `<h2>The fallen</h2><p>${fmt(p.bodies)} lie beyond your reach. Your Hollow is full.</p><p class="small">Gain dominion through necromancy or release the dead before your next battle.</p><button class="btn primary" data-a="raise" data-k="leave">Leave them in peace</button>`;
  return `<h2>The fallen</h2><p>${p.where === "battle" ? `${fmt(p.bodies)} dead lie on the field${p.arm ? `, ${fmt(p.arm)} of them in mail or plate` : ""}. ${BL.men(s) && !(s.battles.length && s.battles[s.battles.length - 1].alone) ? "Your camp sleeps a mile away." : "There's nobody else here."}` : `${fmt(p.bodies)} bodies lie in the dark where no one will ever look.`}</p>
  <dl class="kv"><dt>Room in the Hollow</dt><dd>${fmt(I.room)}</dd><dt>Mana</dt><dd>${Math.round(s.hero.mana)} (${I.perMana} per body)</dd>${p.witnesses ? `<dt>Being seen</dt><dd>${I.seen ? `${I.seen}% if you raise them all; then about +${I.risk} suspicion` : p.men === 0 ? "nobody left to see it who hasn't already" : "nobody to see it"}</dd>` : ""}</dl>
  ${I.dk ? `<button class="btn hollow" data-a="raise" data-k="dk"><b>Bind ${esc(p.champions[0])} as a death knight</b><span>10 mana, 10 dominion. A champion who never tires.</span></button>` : ""}
  <button class="btn hollow" data-a="raise" data-k="skeleton" ${I.maxSk > 0 ? "" : "disabled"}><b>Raise ${fmt(I.maxSk)} ${I.maxSk === 1 ? "skeleton" : "skeletons"}</b><span>${I.maxSk > 0 ? `1 dominion each.${p.arm ? Math.min(p.arm, I.maxSk) === 1 ? " The first rises in its mail, and hits harder." : ` The first ${fmt(Math.min(p.arm, I.maxSk))} rise in their mail, and hit harder.` : ""}` : I.room <= 0 ? "The Hollow is full." : "Not enough mana."}</span></button>
  ${I.r >= 1 ? `<button class="btn hollow" data-a="raise" data-k="ghoul" ${I.maxGh > 0 ? "" : "disabled"}><b>Bind ${!I.maxGh ? "ghouls" : I.maxGh === 1 ? "a ghoul" : `${fmt(I.maxGh)} ghouls`}</b><span>Stronger, 2 dominion each.</span></button>` : ""}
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
  <label class="lab" for="hname">House name</label><input ${NAMEBOX} id="hname" maxlength="20" placeholder="${esc(V.houseDefault)}" value="${esc(V.house.name)}">
  <label class="lab" for="hwords">Words</label><input ${NAMEBOX} id="hwords" maxlength="60" placeholder="${esc(C.WORDS_SUGGEST[0])}" value="${esc(V.house.words)}">
  <div class="row" style="margin-top:6px">${C.WORDS_SUGGEST.map(w => `<button class="chip" data-a="words" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>
  <label class="lab">Sigil</label>${bannerEditor()}
  <button class="btn primary center" data-a="housedone"><b>Found House ${esc(V.house.name || V.houseDefault)}</b></button>`;
}
