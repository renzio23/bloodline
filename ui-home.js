/* Bloodline UI, the Home tab: chapter, stats, the season's actions, previews, alerts, siege and night cards.
   v2.0.3: ui.js split by tab. These files share one scope with ui.js (plain scripts, no wrapper: their top-level names are
   visible to each other), hold only function declarations, and load before ui.js, which runs everything else. */
"use strict";
function tabHome(s) {
  if (V.night && (!hasNight(s) || V.nightTurn !== s.turn)) V.night = 0;   // a new season starts at day
  if (V.night) return nightHome(s);   // v2.7.2 (Renzio's pick): each season has a Day and a Night
  // v2.6.1 (Home was 2.5 screens): two pills. This season: what needs you and what you do. Your house: the chapter, your numbers, last season.
  // v2.7.1 (UI redesign): Home is one page again, short this time: needs you, your season, your ambition, last season, your house (folded)
  let house = "", rep = "";
  // v2.7.0 (Renzio, UI redesign): "Needs you" first: one card per thing that wants you, each one line and one button
  const lands = homeAlerts(s);
  const wants = needsYou(s, lands), many = (wants.match(/class="card need/g) || []).length > 3;   // v7.0.0: with four things waiting, the room gives way a little and the chapter waits in the Chronicle
  let h = homeView(s, many) + (s.siege ? siegeCard(s) : "") + wants;
  h += asksCard(s);
  const letters=BL.sealChoices(s),letter=letters[0],urgent=letter&&!/^(ruin|teach|road|wardship|colours|duty|table:|endow|release|store)/.test(letter.key);
  if(urgent)h+=sealLink(s);
  h+=guideCard(s);
  if (!hasNight(s)) h += nightCard(s);   // v2.7.2: with the pact, the night card lives on the Night page
  if (s.report.length || s.sys.length) {
    // v2.0.0 (Bloodline 2.0, rule 6): the 3 lines that matter; everything else is in the full report, folded by topic
    const D = BL.digest((s.sys || []).concat(s.report.filter(Boolean)).filter(l => !hasNight(s) || !isNightLine(l))), rest = D.topics.reduce((a, g) => a + g.n, 0);   // v2.8.18: the dark has its own report on the Night page
    rep = `<div class="card log${seasonBusy(s) ? " sofar" : ""}"${seasonBusy(s) ? ' data-keep="1"' : ""}><h2>${seasonBusy(s) ? `So far` : s.repDate ? `Last season <span class="pill">${esc(s.repDate)}</span>` : "Your story"}</h2>${seasonBusy(s) ? "" : ledgerHtml(s)}${topHtml(s, D)}${rest > 0 ? `<button class="link small" data-a="ledgeropen">${rest} more, by topic ›</button>` : ""}${seasonBusy(s) ? "" : yearDoor(s)}${batBtn(s, "day")}</div>`;
  }
  // free actions: small tiles, no words beyond the name
  const free = [], fb = (k, attr, cls = "") => free.push(`<button class="btn center${cls}" ${attr}>${GLYPH[k]}<b>${k}</b></button>`);
  if(!urgent&&(letter||s.seals?.history.length))fb("Seal", 'data-a="sheet" data-s="seal" aria-label="Privy seal and dispatches"', " gold");
  if (BL.canFound(s)) h += `<button class="btn primary" data-a="sheet" data-s="found"><b>Found your company</b><span>15 gold. Choose a name and a banner.</span></button>`;
  // v2.2.0: the free actions are one row of buttons, not a card (Home was 2.4 screens)
  if (s.title >= 1) fb("Recruit", 'data-a="sheet" data-s="recruit"');
  fb("Market", 'data-a="sheet" data-s="market"');
  if (s.title >= 1) fb("Orders", 'data-a="sheet" data-s="orders"');
  if (BL.sworn(s).length && s.realm.campaigns.length < BL.sworn(s).length && !/data-a="sendopen"/.test(lands)) fb("Dispatch", 'data-a="sendopen"');
  h += `<div class="freerow" aria-label="Free: doesn't use your season">${free.join("")}</div>`;
  h += tierLine(s);   // v2.7.0: health and mana moved to the top bar; the tier chips stay here in one line
  // main action
  h += seasonCard(s) + (many ? "" : chapLine(s, (wants.match(/class="card need/g) || []).length + (urgent ? 1 : 0) > 2));
  if (s.title >= 1 && SET.cmdline) h += commandCard(s);   // v1.1.3 (Renzio): off Home unless turned on in Settings
  // your numbers, in a card that starts folded (the stores are in the top bar now)
  V.cardOpen = V.cardOpen || {}; if (V.cardOpen["home//Your house"] === undefined) V.cardOpen["home//Your house"] = 0; if (V.cardOpen["home//Your story"] === undefined) V.cardOpen["home//Your story"] = 0;
  return h + rep + `<div class="card house${rep ? "" : " solo"}"><h2>Your house</h2>${statsBlock(s)}</div>`;
}
/* v7.0.0: where you live tonight. The room is a button (who's in, and the evening), and so is the chest. BLF.home says what's in the picture */
const homeFacts = (s, where) => BLF.home(s, BLA.colour(s), where);
function homeSays(s, f) {   // one line under the name: grief first, then who's waiting, then how it stands
  const D = BLF.grief(s), n = BL.hearth && BL.hearth(s) ? BL.callers(s).length : 0; if (D && D.ago < 2) return `${BL.given(D.n)} died ${D.ago ? "last season" : "this season"}`; return n ? n === 1 ? "Somebody's waiting" : `${n} are waiting` : "";   // v7.8.0: nobody waiting, nothing said: the picture says how it stands
}
const roomPic = (s, f, name) => PT.slot("home", f, { w: 390, h: 162, alt: woodcut(s, s.title >= 4 ? BL.seatOf(s) : null), label: `${name}: ${BLF.COMFORT[f.w]}, ${C.SEASONS[f.se].toLowerCase()} outside${f.m ? ", and in mourning" : ""}` });
function homeView(s, low) {
  let f; try { f = homeFacts(s); } catch (e) { console.error(e); return ""; } const nm = BLF.homeName(s, f), H = BL.hearth && BL.hearth(s), n = (BL.chest ? BL.chest(s) : []).length;
  return `<div class="room${low ? " low" : ""}">${roomPic(s, f, nm)}<button class="room-in" data-a="sheet" data-s="${H ? "hearth" : "chest"}"><b>${esc(cap1(nm))}</b><span>${esc(homeSays(s, f))}</span></button><button class="room-chest" data-a="sheet" data-s="chest" aria-label="The chest${n ? `, with ${n} thing${n === 1 ? "" : "s"} in it` : ""}"></button></div>`;
}
/* the chest, open. A tap on a thing says whose it was */
function sheetChest(s) {
  const L = BL.chest(s), f = homeFacts(s), i = Math.min(V.chestAt == null ? L.length - 1 : V.chestAt, L.length - 1), x = L[i], n = L.length, X = k => (600 + (k - (n - 1) / 2) * Math.min(210, 980 / Math.max(1, n))) / 12;
  const pic = n ? `<div class="chestpic">${PT.slot("chest", { c: L.map(q => q.k) }, { w: 390, h: 208, label: "The chest, open, with everything laid out on a cloth" })}${PT.level() ? L.map((q, k) => `<button data-a="chestat" data-i="${k}" class="${k === i ? "on" : ""}" style="left:${X(k).toFixed(1)}%" aria-label="${esc(q.name)}, ${esc(q.who)}"></button>`).join("") : ""}</div>${PT.level() ? "" : `<div class="row" style="flex-wrap:wrap;gap:6px">${L.map((q, k) => `<button class="chip${k === i ? " on" : ""}" data-a="chestat" data-i="${k}">${esc(q.name)}</button>`).join("")}</div>`}` : "";
  return `<h2>The chest</h2>${pic}${x ? `<p style="margin:6px 0 2px"><b>${esc(x.name)}</b> <span class="dim small">${esc(x.who)}${x.y ? ` · year ${x.y}` : ""}</span></p><p class="small" style="margin:0 0 8px">${esc(x.t)}</p>` : `<p class="small" style="margin:6px 0 8px">Your other shirt, a whetstone and half a loaf. The star was on it when you got it.</p>`}<p class="tiny dim" style="margin:0">${n ? "One thing for each of them. Yours goes in when you've gone, and somebody else picks it." : "It goes where you go. When you're gone, one thing of yours goes in."}</p>${x && BL.famOf(s, x.f) ? `<button class="btn" data-a="life" data-f="${x.f}" style="margin-top:10px"><b>${esc(x.who)}'s page</b></button>` : ""}${!s.origin && BL.shelfHere && BL.shelfHere(s) ? shelfDoor(s) : ""}<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
}
/* ---------- the season: one action for you, one for your company, then Next season ---------- */
/* v2.2.3 (2.0 plan: onboarding): a new game's guide, one short note a season from someone in the world (guide.js) */
function guideCard(s) {
  const n = BL.guideNote ? BL.guideNote(s) : null; if (!n) return "";
  return `<div class="card guide" data-keep="1" data-guide="${n.id}"><p class="tiny" style="margin:0;color:var(--gold)">${esc(cap1(n.who))}</p><p class="small" style="margin:4px 0 6px;font-style:italic">${esc(n.text)}</p><div class="hrow"><span class="grow tiny dim">${esc(n.where)}</span><button class="chip" data-a="guideoff">Skip the guide</button><button class="chip ok" data-a="guideok" data-id="${n.id}">Got it</button></div></div>`;
}
/* v2.7.2 (Renzio's pick, 18 Dec: "I like it, go for it"): each season as a Day and a Night. By day: Needs you, your council's
   advice in their own voices, your season. By night (only once you have the pact): your secret life on a dark page: the night
   rides, your dead, the Hollow, the Envoy's advice, how close the Church is. Dawn ends the season. */
const NIGHT_IDS = new Set(["hollowexplore", "hollowiron", "hboard", "hollowcall", "gloam", "train_art", "seek", "cover"]);
function hasNight(s) { return !!s.origin; }
// who gives each piece of advice: [council seat, who speaks when the seat is empty or you have no council]
const VOICE = { train_sword: ["marshal", "your sergeant"], pit: ["marshal", "your sergeant"], contracts: ["marshal", "your sergeant"], war: ["marshal", "your sergeant"], drill: ["marshal", "your sergeant"], tourney: ["marshal", "your sergeant"], trouble: ["marshal", "your sergeant"], delve: ["marshal", "your sergeant"], hunt: ["marshal", "a huntsman"],
  wilds: ["marshal", "a huntsman"], feast: ["hand", "your steward"], hunt_guest: ["hand", "your steward"], hold_court: ["justice", "your steward"], scheme: ["spymaster", "a man who hears things"], cover: ["spymaster", "the Pale Envoy"], rest: [null, "your physician"],
  study: ["scholar", "a scholar"], train_mind: [null, "the Pale Envoy"], train_fire: [null, "the Pale Envoy"], train_art: [null, "the Pale Envoy"], seek: [null, "the Pale Envoy"], hollowexplore: [null, "the Pale Envoy"], hollowiron: [null, "the Pale Envoy"], gloam: [null, "the Pale Envoy"] };
function voiceOf(s, id) {
  const v = VOICE[id] || [null, "your steward"], K = s.court, c = v[0] && K && K.seats && K.seats[v[0]];
  if (c && c.name) return { who: c.name, role: BL.seatName ? BL.seatName(s, v[0]) : v[0] };
  return { who: v[1] === "the Pale Envoy" && !(s.companion && s.companion.alive && s.companion.name === v[1]) ? s.companion && s.companion.alive ? cap1(s.companion.name) : "A voice in the dark" : cap1(v[1]), role: "" };
}
function voiceHtml(s, a, x) {
  const V2 = voiceOf(s, a.id), sir = s.title >= 4 ? (s.hero.sex === "f" ? "my lady" : "my lord") : s.title >= 1 ? "captain" : "";
  const said = `${a.name}${sir ? `, ${sir}` : ""}. ${cap1(x.why)}.`;
  // v2.8.2: the whole voice is the button (it had a button of its own under the quote, repeating the action's name); Home was 1.8 screens
  return `<button class="voice${V.tile === a.id ? " on" : ""}" data-a="sugt" data-id="${a.id}"><span class="vw">${esc(V2.who)}${V2.role ? ` · ${esc(V2.role)}` : ""}</span><span class="vq"><b class="vgo">★ ${esc(a.name)}</b>${esc(said.slice(a.name.length))}</span></button>`;
}
function nightHome(s) {
  const A = BL.actions(s), mine = A.filter(a => a.track === "hero"), U = BL.used(s), left = BL.slotsLeft(s);
  const tile = a => `<button class="tile${a.ok ? "" : " no"}${V.tile === a.id ? " on" : ""}" data-a="tile" data-id="${a.id}"><b>${esc(a.name)}</b></button>`;
  const detail = list => { const a = list.find(x => x.id === V.tile); if (!a) return ""; return `<div class="tiledet"><p class="small" style="margin:0">${esc(a.ok ? a.desc : a.why || a.desc)}</p>${a.ok && TRAIN_ASK[a.id] ? trainKV(s, a.id) : ""}${a.ok && !TRAIN_ASK[a.id] && !PICKS.has(a.id) ? pvSlot(a.id) : ""}${a.ok ? `<button class="btn primary" data-a="act" data-id="${a.id}"${TRAIN_ASK[a.id] ? ' data-ok="1"' : ""}><b>${esc(a.name)}</b></button>` : ""}</div>`; };
  const AG = BL.agenda ? BL.agenda(s) : { you: [] }, ng = AG.you.filter(x => NIGHT_IDS.has(x.id));
  const tier = BL.suspicionTier(s);
  let h = `<div class="nighthead"><p class="nt">${esc(BL.date(s))} · Night</p><p class="nl">${esc(nightLine(s))}</p>
    <div class="tierrow solo">${s.crown && s.crown.revealed ? `<span class="tchip"><span class="pill hollow">${esc(BL.seenAs(s).t)}</span></span>` : `<span class="tchip"><span class="tiny dim">Suspicion</span> <span class="pill ${s.suspicion >= 60 ? "bad" : s.suspicion >= 40 ? "warn" : ""}">${esc(tier.name)} ${Math.round(s.suspicion)}%</span></span>`}${left ? `<span class="tchip"><span class="tiny dim">Actions</span> <span class="pill">${left} left</span></span>` : ""}</div></div>`;
  if (ng.length && SET.sugg && !(U.h && !left)) h += `<div class="sugg voices night">${ng.map(x => { const a = A.find(m => m.id === x.id); return a ? voiceHtml(s, a, x) : ""; }).join("")}${V.sheet ? "" : detail(A.filter(a => ng.some(x => x.id === a.id)))}</div>`;
  h += hollowDoor(s);   // v8.2.0
  h += nightLog(s);   // v2.8.18
  h += nightCard(s);
  h += darkCard(s);   // v2.8.17
  const dead = deadSection(s, mine, tile, detail);
  h += dead ? `<div class="card nightbox" data-keep="1">${dead}</div>` : "";
  return h;
}
function nightLine(s) {
  const t = BL.threat && BL.threat(s);
  if (t) return `The house sleeps. Somewhere out there, ${t.name} is looking for you.`;
  if (s.suspicion >= 40) return "The house sleeps, but not everyone in it. People have started to talk.";
  return "The house sleeps. Below the chapel stair, the Hollow breathes.";
}
function seasonBusy(s) { const U = BL.used(s); return !!(U.h || U.co); }
function nextBar(s) {
  // v2.7.0 (Renzio, UI redesign): pinned above the tabs on every page; dots for the actions you have left
  const U = BL.used(s), co = s.title >= 1 && BL.men(s) > 0;
  if (!s._caps || s._caps.turn !== s.turn) BL.actions(s);   // v7.8.0: off Home, a new season showed two dots until you went back
  const freeN = BL.freeCos(s).length, left = BL.slotsLeft(s), all = BL.heroSlots ? BL.heroSlots(s) : left;
  // v7.8.0 (Renzio): the dots already say what's left, so words only when something would go wrong or somebody rides tonight
  const coTxt = !co || !freeN || U.co ? "" : s.siege ? "The siege has no orders" : s.title >= 4 || s.orders.idlework ? "" : "Your company sits idle";
  const night = BL.nightOpen(s) && s.night.plan ? `Tonight: ${((C.NIGHT_DEEDS[s.night.plan.deed] || {}).name || "you ride").toLowerCase()}` : "";
  const dots = all > 0 && all <= 10 ? `<i class="dots" aria-hidden="true">${Array.from({ length: all }, (_, k) => `<i class="${k < left ? "" : "u"}"></i>`).join("")}</i>` : "";
  const sub = coTxt || night, say = `${left ? `${left === 1 ? "1 action" : left + " actions"} left` : "No actions left"}${sub ? `. ${sub}` : ""}`;
  // v2.7.2: with the pact, a Night button sits beside it on Home (and Day on the Night page); Next season becomes Dawn at night
  const nb = V.tab === "home" && hasNight(s) ? (V.night ? `<button class="btn dn" data-a="dayview" aria-label="Back to the day">☀<span>Day</span></button>` : `<button class="btn dn" data-a="nightview" aria-label="Nightfall">☾<span>Night</span></button>`) : "";
  return `<div class="nextdock"><div class="wrap">${nb}<button class="btn primary next${V.night && V.tab === "home" ? " dawn" : ""}" data-a="endturn" aria-label="${V.night && V.tab === "home" ? "Dawn" : "Next season"}. ${esc(say)}"><b>${V.night && V.tab === "home" ? "Dawn →" : "Next season →"}</b><span>${dots}${esc(sub)}</span></button></div></div>`;
}
function deedRes(title, fn) {
  cresSnap(S, title, "deed"); const t = fn();
  if (!t || REFUSED.test(String(t))) { V.cres = null; if (t) toast(t); changed({ keep: true }); return t; }
  V.cres.msg = String(t); const from = V.sheet;
  // done from inside a sheet that stays open: show the result now, and Back returns to that sheet
  Promise.resolve().then(() => { if (V.cres && V.sheet && V.sheet === from && from !== "cresult") { V.cres.back = from; V.sheet = null; rerender(true); } });
  changed({ keep: true }); return t;
}
function cresSnap(s, name, kind, id, o) { V.cres = { why: BL.whySnap ? BL.whySnap(s) : null, pv: id && typeof PV !== "undefined" ? PV.get(pvKey(s, id, o)) || null : null, name, kind, sg: s.siege ? s.siege.target : "", nf: s.fightN || 0, gold: Math.floor(s.gold), men: BL.men(s), renown: Math.floor(s.renown), hp: Math.round(s.hero.hp), inf: Math.floor(s.infamy || 0), sus: Math.floor(s.suspicion || 0), mana: Math.round(s.hero.mana || 0), blades: s.crown && BL.bladesAt ? BL.bladesAt(s, "you").slice() : [], nb: s.battles.length, lb: s.battles[s.battles.length - 1] || null, rep: s.report.slice(), sys: s.sys.slice() }; }
function pvSlot(id, o) { return BL.preview ? `<div class="pv" data-pv="${esc(JSON.stringify({ id, o: o || {} }))}"><span class="tiny dim">Working out what usually happens…</span></div>` : ""; }
function pvHtml(P) {
  const L = BL.previewLines(P); if (!L.length) return `<p class="tiny dim" style="margin:6px 0 0">Usually: nothing you can count changes.</p>`;
  const first = L.filter(x => x.k === "odds" || x.k === "death"), rest = L.filter(x => x.k !== "odds" && x.k !== "death" && x.k !== "event"), ev = L.find(x => x.k === "event");
  const chips = first.concat(rest).slice(0, 3), more = first.concat(rest).slice(3);
  const chip = x => `<span class="pvc ${x.k === "odds" ? "odds" : x.good === true ? "up" : x.good === false ? "down" : ""}">${esc(x.t)}${x.sub ? ` <i>${esc(x.sub)}</i>` : ""}</span>`;
  return `<div class="pvrow"><span class="tiny dim">Usually</span>${chips.map(chip).join("")}</div>${more.length ? `<details class="pvmore"><summary class="tiny dim">${more.length} more</summary><div class="pvrow">${more.map(chip).join("")}</div></details>` : ""}${ev ? `<p class="tiny dim" style="margin:4px 0 0">${esc(ev.t)}.</p>` : ""}`;
}   // study and the hunt with a guest cost the same whichever you pick, and say so
function pvLine(P) { const L = BL.previewLines(P).filter(x => x.k !== "event"); return L.length ? L.slice(0, 2).map(x => `<i class="${x.k === "odds" ? "odds" : x.good === true ? "up" : x.good === false ? "down" : ""}">${esc(x.t)}</i>`).join(" · ") : "Usually nothing you can count changes"; }
function decoratePicks() {
  document.querySelectorAll('#sheet [data-a="go"]:not([data-pvd]):not([disabled])').forEach(b => { b.dataset.pvd = "1"; const f = GO_OPT[b.dataset.id]; if (!f) return;
    b.insertAdjacentHTML("beforeend", `<span class="pv pvin" data-pv="${esc(JSON.stringify({ id: b.dataset.id, o: f(b.dataset) }))}"><i class="dim">…</i></span>`); });
}
function fillPreviews() {
  if (!S || !BL.preview) return;
  decoratePicks();
  const el = document.querySelector(".pv:not([data-done])"); if (!el) return;
  el.dataset.done = "1";
  let a; try { a = JSON.parse(el.dataset.pv); } catch (e) { return; }
  const k = pvKey(S, a.id, a.o); let P = PV.get(k);
  if (P === undefined) { try { P = BL.preview(S, a.id, a.o, 12); } catch (e) { P = null; console.warn(e); } if (PV.size > 80) PV.clear(); PV.set(k, P); }
  V.pvLast = P ? Object.assign({ id: a.id }, P) : null;
  el.innerHTML = !P ? "" : el.classList.contains("pvin") ? pvLine(P) : pvHtml(P);
  setTimeout(fillPreviews, 0);
}
function actGroups(list, tile, detail) {
  const known = new Set(ACT_GROUPS.flatMap(g => g[2]).concat(HOLLOW_ACTS, ["lists", "tourney"])), other = list.filter(a => !known.has(a.id));
  const groups = ACT_GROUPS.map(([k, n, ids]) => [k, n, list.filter(a => ids.includes(a.id))]).filter(g => g[2].length);
  // anything ungrouped (siege orders) stays on the page; the groups open as pop-ups
  return (other.length ? `<div class="tiles">${other.map(tile).join("")}</div>${detail(other)}` : "") + `<div class="tiles t2">${groups.map(([k, n, acts]) => { const ok = acts.filter(a => a.ok).length;
    return `<button class="tile grpt${ok ? "" : " no"}" data-a="grp" data-k="${k}"><b>${esc(n)}</b>${ok ? "" : '<i class="dim">nothing now</i>'}</button>`; }).join("")}</div>`.replace('<div class="tiles t2">', '<div class="tiles rows">') + (() => { const L = [landTile(S), wordTile(S), listsTile(S), sqTile(S)].filter(Boolean); return !L.length ? "" : `<div class="tiles own" style="grid-template-columns:repeat(${L.length === 4 ? 2 : L.length},minmax(0,1fr))">${L.join("")}</div>`; })();   // v6.0.0: yours, side by side
}
function actsSheet(s) {
  // v2.7.0 (UI redesign): your companies' jobs open as a list too, like your own groups
  const g = V.grpK === "cos" ? ["cos", BL.freeCos(s, true).length > 1 || s.companies.filter(c => c.men > 0).length > 1 ? "Your companies" : "Your company", null] : ACT_GROUPS.find(x => x[0] === V.grpK); if (!g) return "";
  const U = BL.used(s), acts = BL.actions(s).filter(a => a.id !== "nightout").filter(a => g[2] ? a.track === "hero" && g[2].includes(a.id) : a.track !== "hero");
  const tile = a => `<button class="tile${a.ok ? "" : " no"}${V.tile === a.id ? " on" : ""}" data-a="tile" data-id="${a.id}"><b>${esc(a.name)}</b>${a.ok && TRAIN_ASK[a.id] ? tileXP(s, a.id) : a.track === "both" ? "<i>you lead</i>" : ""}</button>`;
  const a = acts.find(x => x.id === V.tile);
  return `<h2>${esc(g[1])}</h2>${V.repeat > 1 ? `<p class="tiny dim" style="margin:0 0 4px">Repeating for ${V.repeat === 4 ? "a year" : "two years"} where it can.</p>` : ""}<div class="tiles rows">${acts.map(tile).join("")}</div>
    ${a ? `<div class="tiledet"><p class="small" style="margin:0">${esc(a.ok ? a.desc : a.why || a.desc)}</p>${a.ok && TRAIN_ASK[a.id] ? trainKV(s, a.id) : ""}${a.ok && !TRAIN_ASK[a.id] && !PICKS.has(a.id) ? pvSlot(a.id) : ""}${a.ok ? `<div class="row"><button class="btn primary center" data-a="act" data-id="${a.id}" data-ok="1"><b>${TRAIN_ASK[a.id] ? "Confirm" : esc(a.name)}${a.plan && V.repeat > 1 && !U.h && !U.co ? ` ×${V.repeat}` : ""}</b></button>${TRAIN_ASK[a.id] ? `<button class="btn center" data-a="tile" data-id=""><b>Cancel</b></button>` : ""}</div>` : ""}</div>` : `<p class="tiny dim" style="margin:8px 0 0;text-align:center">Tap one to see it.</p>`}`;
}
function seasonCard(s) {
  const U = BL.used(s), A = BL.actions(s).filter(a => a.id !== "nightout"), co = s.title >= 1;   // v9.1.0: the way out at night is the map, not a tile
  const mine = A.filter(a => a.track === "hero"), theirs = A.filter(a => a.track !== "hero");
  const tile = a => `<button class="tile${a.ok ? "" : " no"}${V.tile === a.id ? " on" : ""}" data-a="tile" data-id="${a.id}"><b>${esc(a.name)}</b>${a.track === "both" ? '<i>you lead</i>' : ""}</button>`;
  const detail = list => { const a = list.find(x => x.id === V.tile); if (!a) return ""; return `<div class="tiledet"><p class="small" style="margin:0">${esc(a.ok ? a.desc : a.why || a.desc)}</p>${a.ok && TRAIN_ASK[a.id] ? trainKV(s, a.id) : ""}${a.ok && !TRAIN_ASK[a.id] && !PICKS.has(a.id) ? pvSlot(a.id) : ""}${a.ok ? `<button class="btn primary" data-a="act" data-id="${a.id}"${TRAIN_ASK[a.id] ? ' data-ok="1"' : ""}><b>${esc(a.name)}${a.plan && V.repeat > 1 && !U.h && !U.co ? ` ×${V.repeat}` : ""}</b></button>` : ""}</div>`; };
  const left = BL.slotsLeft(s), F = BL.freeCos(s), FS = BL.freeCos(s, true), nDr = FS.length - F.length, all = s.companies.filter(c => c.men > 0).length;
  const mineDone = (U.ids && U.ids.length ? U.ids : [U.hero, U.hero2].filter(Boolean)).map(actName).join(", ");
  // v1.5.9 (Renzio): actions grow with your options: 1 training action per 2 trainings, 1 venture action per 3 ventures
  const jobs = [...new Set(Object.values(U.cos || {}))].map(actName).join(", ");
  const coPill = (jobs ? `<span class="pill good" style="white-space:normal">Done: ${esc(jobs)}</span> ` : "") + (F.length || nDr ? `<span class="pill" style="white-space:normal">${all > 1 ? `${F.length} of ${all} free` : F.length ? "free" : ""}${nDr ? `${F.length ? ", " : ""}${all > 1 ? `${nDr} drilled` : "drilled"} (short jobs only)` : ""}</span>` : "");   // v1.8.37
  // v7.8.0: how many actions are left is the dots by Next season. How long to plan for sits in the title row; what's done is one quiet line
  const span = U.h ? "" : `<div class="seg" role="group" aria-label="For how long">${[[1, "Season", "This season"], [4, "Year", "A year"], [8, "2 years", "Two years"]].map(([n, t, l]) => `<button data-a="repeat" data-n="${n}" aria-label="${l}" class="${V.repeat === n ? "on" : ""}">${t}</button>`).join("")}</div>`;
  let h = `<div class="card" data-keep="1"><div class="yourow"><h2>${s.siege ? "Field orders" : "Your season"}</h2>${span}</div>${U.h && mineDone ? `<p class="small dim" style="margin:0 0 8px">Done: ${esc(mineDone)}</p>` : ""}
    ${wordDone(s) && (!U.h || left) ? "" : wordBtn(s)}`;
  const AG = BL.agenda ? BL.agenda(s) : { you: [], cos: [] }, sugIds = new Set(AG.you.map(x => x.id));
  // v2.2.0 (2.0 plan, phase 3: agenda): up to 3 suggestions lead the slot, each with its reason; the groups below hold everything
  // v2.7.2 (Renzio's pick: Day and Night, after King of Dragon Pass's advisors): each suggestion is spoken by someone at your side,
  // in a line of their own; the night's suggestions are the Envoy's, on the Night page
  const dayAg = AG.you.filter(x => !(hasNight(s) && NIGHT_IDS.has(x.id)));
  const sugg = (U.h && !left) || !dayAg.length || !SET.sugg ? "" : `<div class="sugg voices" data-sugg="${dayAg.length}">${dayAg.map(x => { const a = mine.find(m => m.id === x.id) || A.find(m => m.id === x.id); return a ? voiceHtml(s, a, x) : ""; }).join("")}${V.sheet ? "" : detail(A.filter(a => sugIds.has(a.id) && a.track !== "both" && !HOLLOW_ACTS.includes(a.id)))}</div>`;
  if (!U.h || left) h += sugg + actGroups(mine, tile, detail);
  if (co && theirs.length) {
    // v2.7.1 (UI redesign): your companies in one row: what's free, the suggestion, and the list of jobs behind it
    const cs = AG.cos.map(x => [theirs.find(a => a.id === x.id), x]).filter(z => z[0]);
    const ok = theirs.filter(a => a.ok).length, sug = FS.length && cs.length ? `<span class="cosug" data-cosugg="1">★ ${cs.map(([a, x]) => `<b>${esc(a.name)}</b> <span class="dim">${esc(x.why)}</span>`).join(", ")}</span>` : "";
    const plain = FS.length && !jobs && !nDr;   // v7.6.0: nothing done yet: one row says it all, and no heading over it
    if (!plain) h += `<h3 class="sub" style="margin-top:14px">${all > 1 ? "Your companies" : "Your company"} ${coPill}</h3>`;
    if (FS.length) h += `<div class="tiles rows"${plain ? ' style="margin-top:8px"' : ""}><button class="tile grpt cos${ok ? "" : " no"}" data-a="grp" data-k="cos"><b>${plain ? (all > 1 ? "Your companies" : "Your company") : "Choose their job"}${sug}</b>${ok ? "" : '<i class="dim">nothing now</i>'}</button></div>`;
  }
  if (!hasNight(s)) h += deadSection(s, mine, tile, detail);   // v2.7.2: with the pact, your dead are on the Night page
  return h + `</div>`;   // v2.7.0: Next season is pinned above the tabs (nextDock in ui.js)
}
// v2.6.2 (Renzio): the threats you killed lie in graves you can come back to and raise. v7.9.1: so do great beasts, and the greatest of your own (graves.js)
const graveBtn = g => `<button class="btn hollow grave" data-a="grave" data-id="${esc(g.ref)}"><b>${esc(g.name)}</b><span>${g.where ? `${esc(cap1(g.where))} · ` : ""}${esc(g.need || (g.ask ? `Question · ${g.cost}` : g.cost ? `Ready · ${g.cost}` : "Ready"))}</span></button>`;
const graves = s => { const G = BL.gravesOf(s).concat(BL.bodiesOf ? BL.bodiesOf(s) : []); if (!G.length) return ""; const n = G.filter(g => !g.need).length, L = G.slice().sort((a, b) => !!a.need - !!b.need).map(graveBtn).join("");
  return G.length < 3 ? `<h3 class="sub" style="margin-top:12px">Graves</h3>${L}` : fold("graves", `<b>Graves</b> <span class="pill${n ? " good" : ""}">${n ? `${n} of ${G.length} ready` : G.length}</span>`, L); };
/* v1.6.8 (Renzio's pick): the Unburied, with a job of their own each season, and your own trips down */
function deadSection(s, mine, tile, detail) {
  const J = BL.deadJobs ? BL.deadJobs(s) : []; if (!J.length) return "";
  const H = s.hollow, free = BL.deadFree(s), all = BL.hollowCount(s), L = BL.deadLeader(s), own = mine.filter(a => HOLLOW_ACTS.includes(a.id));
  const pill = `<span class="pill${free < all ? " good" : ""}">${free < all ? `${fmt(free)} free of ${fmt(all)}` : `${fmt(all)} dead`}</span>`;   // v1.7.3
  const dt = J.map(j => `<button class="tile hollow${j.ok ? "" : " no"}${V.tile === "dj_" + j.id ? " on" : ""}" data-a="tile" data-id="dj_${j.id}"><b>${esc(j.name)}</b></button>`).join("");
  const sel = J.find(j => V.tile === "dj_" + j.id);
  const det = sel ? `<div class="tiledet"><p class="small" style="margin:0">${esc(sel.ok ? sel.desc.replace(/^.*? leads them/, L.dk || L.greater ? `${L.name} leads them` : "$&") : sel.why)}</p>${sel.ok ? sel.id === "host" ? `<button class="btn primary" data-a="djopen"><b>Choose who goes</b><span>Who leads, how many, which beasts</span></button>` : `<button class="btn primary" data-a="deadjob" data-id="${sel.id}"><b>${BL.hollowCount(s) ? "Send them" : "Call the restless"}</b><span>${!BL.hollowCount(s) ? "Now · free" : L.dk ? `${esc(L.name)} leads` : "No knight to lead them"}</span></button>` : ""}</div>` : "";
  // v1.6.9 (Renzio): set the dead apart from the living army: their own grey-violet panel
  const body = V.sumOpen === "host" && sel && sel.id === "host" && sel.ok ? summonPanel(s, "host") : det + detail(own);
  return `<div class="deadbox"><h3 class="sub"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><path d="M12 3a7 7 0 0 0-7 7v4l2 2v3h3v-2h4v2h3v-3l2-2v-4a7 7 0 0 0-7-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9.3" cy="11" r="1.5" fill="currentColor"/><circle cx="14.7" cy="11" r="1.5" fill="currentColor"/></svg>${esc(cap1(BL.armyName(s) || "Your dead"))} ${pill}</h3><div class="tiles rows">${dt}${own.map(tile).join("")}</div>${body}${graves(s)}</div>`;
}
const forgeName=s=>{const kind=C.FORGE_KINDS[V.forgeKind||"sword1"].short;return V.bladeName?.trim()||((s.house?.name||s.hero.name.split(" ")[0])+"'s "+(kind==="longsword"?"Star":kind.charAt(0).toUpperCase()+kind.slice(1)));};
const forgeParts=s=>({...BL.lookParts(s,"forge")});
const forgeStudy=(s,kind,name,taint,q)=>BLF.lk({...BLF.study(kind,name,q.m,taint),...BLF.sign(s.house&&s.house.sigil)},{g:q.g,k:q.k},s.house&&s.house.sigil);
function weaponStudy(s){
  const kind=C.FORGE_KINDS[V.forgeKind||"sword1"].short, name=forgeName(s);
  const taint=V.forgeAsk?.how==="taint";
  return `<div class="steel">${weaponPic(forgeStudy(s,kind,name,taint,forgeSel()),{still:1,name,what:kind,alt:weaponSvg(kind,{starfall:1,tainted:taint,label:name,motif:V.fitting})})}${esc(V.words||"")}</div>`;
}
function bladeSvg(b, text) {   // text: just the name, to tap (v7.0.0)
  const D=C.BLADES[b],d=D.design,T=D.tainted;
  const at = S.crown?.blades[b]?.at || "you", W = v => weaponPic(BLF.blade(S, b), { alt: v, name: D.name, what: BL.bladeKind(b), where: at === "grave" ? "grave" : at.slice(0, 3), who: BL.bladeGrave && BL.bladeGrave(S, b)?.who, marks: bladeMarks(S, b), text });
  if (text) return W("");
  return `<div class="steel">${W(weaponSvg(BL.bladeKind(b),{starfall:1,tainted:T,label:D.name,seed:d?.seed||(!D.forged?D.name:b),relic:b,motif:d?.motif||(b==="nameless"?"nameless":b==="sunder"?"sun":""),gold:T?"#6c6078":null}))}${d?.words?esc(d.words):""}</div>${d?`<p class="tiny">Commissioned by ${esc(d.maker)} · ${esc(d.date)}</p>`:""}`;
}
// v7.9.1 (Renzio): the first smith, where you'd look for a smith. Before: the way to raise him, or what you still need. After: that he's here
function firstSmith(s) {
  const F = BL.sf(s); if (F.smith) return `<p class="small" data-first="1" style="margin:0 0 8px"><b>Wendric Halloran</b>, the first smith, works your forge.</p>`;
  if (!s.origin || !s.dark || !s.dark.ring) return ""; const A = BL.actions(s).find(a => a.id === "raisesmith"), why = A ? (A.ok ? "" : A.why || BL.canRaiseSmith(s) || "Next season.") : BL.canRaiseSmith(s);
  return `<button class="btn hollow" data-first="0" data-a="go" data-id="raisesmith" ${why || !A ? "disabled" : ""} style="margin-bottom:8px"><b>Raise the first smith</b><span>${esc(why || "Wendric Halloran, under the burnt ring. 40 mana, by night.")}</span></button>`;
}
// v1.1.2: pick a weapon, then how to work the iron; ore you keep goes in a vault or the Hollow
function forgeCard(s) {
  if (!s.crown || s.title < 4 || !BL.sf) return "";
  const F = BL.sf(s);
  if (!F.iron && !F.raw && !F.n && !F.arrows) {   // v1.5.9 (Renzio: "how do I make a starfall blade?"): the road, step by step
    const st = (ok, t, d) => `<div class="small" style="margin:6px 0"><b>${ok ? "✓" : "·"} ${t}</b> <span class="muted">${d}</span></div>`, held = BL.bladesAt(s, "you").length;
    const smith = BL.starSmith(s), clean = (BL.fireRank && BL.fireRank(s) >= 1);
    return `<div class="card"><h2>Forging starfall</h2>${firstSmith(s)}<p class="small muted" style="margin:0 0 4px">You can't forge yet: you have no star iron. The road:</p>
      ${st(false, "1. Find star iron.", s.origin ? `Your dead will call you down into the deep Hollow (an event that comes as a lord; it needs 30 mana, and something guards the iron). Win and you bring up 2 measures. After that, <b>Seek star iron below</b> in Fight and explore finds more, rarely.${F.calls ? " You've turned it down or failed before; it comes back about every two years." : ""}${held ? " Or melt down a blade you hold." : ""}` : `Only those with the dark art can find more, deep in the Hollow.${held ? " You can melt down a blade you hold." : " You could win or buy a blade, then melt it down."}`)}
      ${st(!!smith, "2. A smith who knows the old way.", F.smith ? "Wendric knows it." : smith ? "You have one." : "Ask Starcrest for a Halloran (500 gold; their lord must think well of you, 50+), or bind one of the old smiths found dead in the deep Hollow.")}
      ${st(clean, "3. Make raw iron clean.", `Burn it with your own Fire (D rank and 30 mana${clean ? ", you can" : ""}), pay the Church 600 gold, or forge it raw (it cuts harder, but draws the Gloam on).`)}
      ${st(s.gold >= BL.forgeCost(s), "4. Gold for the forge.", `${fmt(BL.forgeCost(s, "dagger"))} to ${fmt(BL.forgeCost(s, "great"))} gold for a blade.`)}</div>`;
  }
  const ready = BL.forgeReady ? BL.forgeReady(s) : F.lore >= 100, ways = BL.forgeWays(s), melts = ready ? BL.bladesAt(s, "you") : [];
  const kind = V.forgeKind && C.FORGE_KINDS[V.forgeKind] ? V.forgeKind : "sword1", K = C.FORGE_KINDS[kind];
  const kinds = `<div class="fkinds">${BL.forgeKinds().map(k => `<button class="${k === kind ? "on" : ""}" aria-pressed="${k === kind}" data-a="fkind" data-id="${k}"><b>${esc(C.FORGE_KINDS[k].name)}</b><span>${C.FORGE_KINDS[k].m} iron · ${fmt(BL.forgeCost(s, k))} gold</span></button>`).join("")}</div><p class="tiny muted" style="margin:0 0 4px">${esc(K.desc)}</p>`;
  const btns = ready ? ways.map(w => { const why = BL.canForge(s, null, w, kind); return `<button class="btn${w === "iron" || w === "fire" || w === "holy" ? " primary" : w === "taint" ? " hollow" : ""}" data-a="forge" data-how="${w}" ${why ? "disabled" : ""}><b>${esc(FORGE_WAY[w][0])}</b><span>${esc(why || `${fmt(BL.forgeCost(s, kind) + (w === "church" ? 600 : 0))} gold. ${FORGE_WAY[w][1].replace("600 gold more. ", "")}`)}</span></button>`; }).join("") : "";
  const meltBtns = melts.map(b => `<button class="btn" data-a="melt" data-id="${b}"><b>Melt down ${esc(C.BLADES[b].name)}</b><span>${C.BLADES[b].m || (C.BLADES[b].great ? 3 : 2)} measures of clean iron. ${C.BLADES[b].forged ? "" : "Its name and story are gone for good; every house will hear. "}</span></button>`).join("");
  const stores = BL.oreStores(s), store = F.store || "vault";
  const storeRow = (F.raw + F.iron > 0 || s.origin) ? `<div class="row" style="margin-top:6px">${stores.map(w => `<button class="btn center${store === w ? " primary" : ""}" data-a="orestore" data-id="${w}"><b>${w === "vault" ? "A vault in your keep" : "Down in the Hollow"}</b><span>${w === "vault" ? "Heirs inherit it. A thief or spy may find it." : "No thief can reach it. Raw ore draws the Gloam a little; 10 mana to fetch."}</span></button>`).join("")}</div>` : "";
  return `<div class="card"><h2>The starfall forge ${ibtn("forgehelp")}</h2>${itxt("forgehelp", "A star did fall, in the First Dark: a star of black shadow ore that fell out of the Hollow, not from heaven, and came down at Starcrest. The old smiths burned it clean in holy fire and forged the blades, and when it ran out they followed its road down into the Hollow for more. The common folk think it fell from the heavens, and that the Hollow and the First Dark are stories for children. Only someone who can walk the Hollow can find more: your first find comes soon, then at most one a generation. A find is three measures of iron; a sword takes two. Any lord can melt an old blade down. The Hallorans of Starcrest know the old way; otherwise your scholar works it out over years (a library doubles the pace).")}${firstSmith(s)}
    <dl class="kv"><dt>Clean iron</dt><dd>${F.iron} measure${F.iron === 1 ? "" : "s"}</dd>${F.raw || s.origin ? `<dt>Raw Hollow iron</dt><dd>${F.raw} measure${F.raw === 1 ? "" : "s"}</dd>` : ""}${F.raw + F.iron > 0 ? `<dt>Kept</dt><dd>${store === "hollow" ? "down in the Hollow" : "in a vault in your keep"}</dd>` : ""}${F.arrows ? `<dt>Starfall arrows</dt><dd>${F.arrows} quiver${F.arrows > 1 ? "s" : ""}</dd>` : ""}<dt>The old way</dt><dd>${Math.round(F.lore)}%${F.taught ? " · taught by the Hallorans" : ""}</dd>${F.n ? `<dt>Forged</dt><dd>${F.n}</dd>` : ""}</dl>
    ${ready && (F.raw || F.iron) ? `${kinds}${btns}` : `<p class="tiny dim" style="margin:6px 0 0">${esc(ready ? "No iron to forge. Melt down a blade you hold, or find more in the deep Hollow." : `Your smiths don't know the old way yet (${Math.round(F.lore)}%).`)}</p>`}${meltBtns ? `<details class="fold"><summary>Melt down a blade</summary><div class="fold-body">${meltBtns}</div></details>` : ""}${storeRow}</div>`;
}
function forgeOkSheet(s) {
  const A = V.forgeAsk || {}, kind = V.forgeKind || "sword1", K = C.FORGE_KINDS[kind], arrows = kind === "arrows";
  return `<h2>${arrows ? "Forge the arrows" : "Forge the blade"}</h2><p class="small muted" style="margin:0 0 8px">${esc(K.name)} · ${esc((FORGE_WAY[A.how] || [""])[0])}. ${esc(A.what || "")}${A.from ? " The old blade is melted down for good." : ""}</p>
    ${arrows ? "" : lookPicker(forgeParts(s), forgeSel(), (q, at, n) => lookThumb(forgeStudy(s, K.short, forgeName(s), A.how === "taint", q), at, n), `<div id="weaponStudy">${weaponStudy(s)}</div>`)}
    ${arrows ? "" : `<label class="lab" for="bladename">Name it</label><input ${NAMEBOX} id="bladename" maxlength="28" placeholder="${esc((s.house ? s.house.name : "Your") + "'s Star")}" value="${esc(V.bladeName || "")}">${fold("cutinto", "Cut words into the steel", `<input ${NAMEBOX} id="dedication" maxlength="48" aria-label="Cut into the steel" value="${esc(V.words || "")}">`, "row-fold")}`}
    <div class="row"><button class="btn primary center" data-a="forge" data-how="${esc(A.how || "")}" data-from="${esc(A.from || "")}" data-ok="1"><b>Forge it</b></button><button class="btn center" data-a="close"><b>Not yet</b></button></div>`;
}
function smithCard(s) {
  if (!BL.smiths || s.title < 4) return "";
  const M = BL.smiths(s), F = BL.sf ? BL.sf(s) : {}, iron = BL.direct(s).some(id => C.HOLDING_RES[id] === "iron");
  const row = (t, d) => `<div class="small" style="margin:4px 0"><b>${esc(t)}</b> <span class="muted">${esc(d)}</span></div>`;
  let h = "";
  h += M.master ? row(M.master.name, `Master smith: arms cost less${iron ? " (less again with your mine)" : ""}. 15 gold a season.`)
    : (() => { const why = BL.canHireMaster(s); return `<button class="btn" data-a="hiresmith" data-id="master" ${why ? "disabled" : ""}><b>Hire a master smith</b><span>${esc(why || `300 gold, then 15 a season. Re-equipping companies costs 15% less, your own arms 20% less${iron ? ", on top of your iron mine" : ""}.`)}</span></button>`; })();
  if (M.halloran) h += row(M.halloran.name, "Halloran of Starcrest: knows the old way. 20 gold a season.");
  else if (BL.sf && (F.n || F.iron || F.raw || F.lore)) { const why = BL.canHireHalloran(s); h += `<button class="btn" data-a="hiresmith" data-id="halloran" ${why ? "disabled" : ""}><b>Ask Starcrest for a Halloran smith</b><span>${esc(why || "500 gold, then 20 a season. Raw Hollow ore will make him wonder.")}</span></button>`; }
  if (F.smith) h += row("Wendric Halloran", `The first smith, raised. The old way, and fine armour, by night. No fire of his own.`);
  if (M.dead) h += row(`${M.dead} of the old smiths`, "Bound to your forge: the old way, but no holy fire.");
  if (s.hero.armour === 3 && BL.plateMakers(s).length) h += plateBtn(s);
  return `<div class="card"><h2>Your smiths</h2>${h}</div>`;
}
// v2.8.3 (Renzio): anyone already carrying a starfall blade is left off the give lists (captain or Pillar, or both)
function bladeHolders(s) { const at = new Set(Object.values((s.crown && s.crown.blades) || {}).map(B => B.at)), names = new Set();
  for (const c of s.companies) if (c.captain && (c.captain.blade || at.has("cap:" + c.captain.id))) names.add(c.captain.name);
  for (const w of (s.court && s.court.wall) || []) if (w.blade || at.has("pil:" + w.id)) names.add(w.name);
  return names; }
function bladeTrade(s, b) {
  const next = { ...s, hero: { ...s.hero, blade: b } };
  const rank = BL.swordRank(s);
  const move = state => {
    const k = BL.wkind(state), base = C.TECH[k];
    const t = state.hero.blade && C.STAR_TECH[k] || base;
    return `${t.name} (${rank < base.rank ? "needs " + C.RANKS[base.rank] : t.cost + "◆"})`;
  };
  const old = move(s), now = move(next);
  const hands = state => BL.twoHanded(state) ? "Two hands" : BL.shieldOn(state) ? "Shield up" : "One hand";
  const diff = (a,b) => a === b ? a + " unchanged" : a + " → " + b;
  return `<p class="small muted" data-compare>${esc(diff(old, now))}<br>${esc(diff(hands(s),hands(next)))}</p>`;
}
function sheetBlade(s) {
  const b = V.bladeId, B = s.crown && s.crown.blades[b], D = C.BLADES[b], back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!B || !D) return `<h2>Gone</h2><p class="small muted">That blade isn't yours any more.</p>${back}`;
  const mine = B.at === "you", capK = /^cap:/.test(B.at) ? s.companies.map(c => c.captain).find(x => x && "cap:" + x.id === B.at) : BL.pillarAt ? BL.pillarAt(s, B.at) : null, carried = s.hero.blade === b;
  const where = carried ? "You carry it." : mine ? "In your armoury." : capK ? `Carried by ${capK.name}.` : "Not in your hands.";
  const HB = bladeHolders(s), caps = mine ? s.companies.filter(c => c.captain && !BL.absent(c.captain) && !HB.has(c.captain.name)) : [], melt = mine && BL.canMelt ? BL.canMelt(s, b) : "x";
  let acts = "";
  if (mine && !carried) acts += bladeTrade(s,b) + `<button class="btn center primary" data-a="wield" data-b="${esc(b)}"><b>Carry it</b></button>`;
  if (mine) acts += otherBtn(s, "b:" + b) + lookBtn(s, "b:" + b);
  let give = "", could = 0;   // v7.0.0: a rich house has thirty names here, so they wait behind one button
  if (caps.length) could += caps.length, give += `<label class="lab">Give it to a captain ${ibtn("i-giveb")}</label>${itxt("i-giveb", "Their company fights 8% harder, and it binds them to you (+25 bond). A starfall blade nobody has seen before makes men wonder where it came from.")}<div class="row" style="flex-wrap:wrap;gap:6px">${caps.map(c => `<button class="chip" data-a="giveblade" data-b="${esc(b)}" data-co="${c.id}">${esc(c.captain.name)}</button>`).join("")}</div>`;
  const pils = mine && s.court ? (s.court.wall || []).filter(w => !BL.absent(w) && !HB.has(w.name)) : [];   // v2.6.3 (Renzio): Pillars can carry starfall too
  if (pils.length) could += pils.length, give += `<label class="lab">Give it to a Pillar</label><div class="row" style="flex-wrap:wrap;gap:6px">${pils.map(w => `<button class="chip" data-a="givepil" data-b="${esc(b)}" data-w="${w.id}">${esc(w.name)}${w.keeper ? ' <span class="dim">First Pillar</span>' : ""}</button>`).join("")}</div><p class="tiny dim" style="margin:2px 0 6px">They fight harder as champions in your battles (+5) and love you for it (+25 bond). Pillars who already carry a blade aren't listed.</p>`;
  if (could) acts += fold("giveblade", `<b>Give it to somebody</b> <span class="dim small">· ${could} could carry it</span>`, give, "row-fold");
  if (capK && BL.bladeKept(s, b)) acts += `<p class="small muted">${esc(BL.bladeKept(s, b))}</p>`; else if (capK) acts += `<button class="btn center" data-a="takeblade" data-b="${esc(b)}" ${BL.absent(capK) ? "disabled" : ""}><b>Take it back</b><span>${esc(BL.given(capK.name))} ${BL.absent(capK) ? "isn't here" : "won't like it"}</span></button>`;
  if (D.forged && mine) acts += `<label class="lab" for="rebladename">Rename it</label><div class="row"><input ${NAMEBOX} id="rebladename" maxlength="28" value="${esc(V.reblade != null ? V.reblade : D.name)}"><button class="btn center" data-a="renameblade" data-b="${esc(b)}" style="flex:0 0 auto"><b>Save</b></button></div>`;
  if (mine) acts += V.meltAsk === b
    ? `<div class="co" style="border-color:var(--bad);margin-top:12px"><p class="small" style="margin:0 0 8px">Melt ${esc(D.name)} down for good? ${D.forged ? "" : "Its name and story are gone, and every house will hear. "}You get the iron back.</p><div class="row"><button class="btn center" data-a="melt" data-id="${esc(b)}" style="border-color:var(--bad)"><b>Yes, melt it</b></button><button class="btn center" data-a="meltno"><b>Keep it</b></button></div></div>`
    : `<button class="btn center" data-a="meltask" data-b="${esc(b)}" ${melt ? "disabled" : ""} style="margin-top:12px"><b>Melt it down</b><span>${esc(melt || (n => `${n} measure${n === 1 ? "" : "s"} of clean iron`)(D.m || (D.great ? 3 : 2)))}</span></button>`;
  return `<h2>${esc(D.name)}</h2><p class="small" style="margin:0 0 6px"><span class="pill">${esc(BL.bladeKind ? BL.bladeKind(b) : "sword")}</span>${D.forged ? ' <span class="pill gold">Forged</span>' : ""}${D.tainted ? ' <span class="pill hollow">Raw Hollow iron</span>' : ""} <span class="muted">${esc(where)}</span></p>${bladeSvg(b)}<p class="small muted" style="margin:4px 0 8px">${esc(D.desc)} It cuts the dead.</p>${(() => { const k = BL.bladeWk ? BL.bladeWk(b) : null, T1 = k && C.STAR_TECH && C.STAR_TECH[k], T0 = k && C.TECH && C.TECH[k]; return T1 ? `<div class="co" style="margin:0 0 8px"><p class="small" style="margin:0"><b class="gold">★ ${esc(T1.name)}</b> <span class="dim">· special move · ${T1.cost}◆ · from sword ${esc(C.RANKS[T1.rank] || "")}</span></p><p class="small muted" style="margin:2px 0 0">${esc(T1.desc)} The starfall form of ${esc(T0 ? T0.name : "the move")}, for whoever fights with it.</p></div>` : ""; })()}${bladeLife(s, b)}${acts}${back}`;
}
// v7.0.0: what can be seen on it, and the line in its record that says why
const SEEN = { mark: "A mark in the steel.", wrap: "Cord on the grip.", mend: "A plate, riveted on.", grave: "Earth in the fittings." }, seenK = x => x.k || (/^Taken up out of .*grave/.test(x.t) ? "grave" : "");
const bladeMarks = (s, b) => BL.bladePage ? BL.bladePage(s, b).log.filter(seenK).map(x => [SEEN[seenK(x)], `${x.t} ${x.d}.`]) : [];
// v5.5.0: what a blade has been through
function bladeLife(s, b) {
  if (!BL.bladePage) return ""; const p = BL.bladePage(s, b); if (!p.log.length && !p.by.length) return "";
  return fold("bladelife", "<b>What it's been through</b>", `${p.by.length ? `<p class="small" style="margin:0 0 6px">${p.by.map(x => `${esc(x.n)}: ${x.w} ${x.w === 1 ? "battle" : "battles"} won`).join(" · ")}</p>` : ""}${p.log.slice().reverse().map(x => `<p class="small" style="margin:3px 0">${esc(x.t)} <span class="tiny dim">${esc(x.d)}${seenK(x) ? " · you can see it" : ""}</span></p>`).join("")}`, "row-fold");
}
// v5.5.0: blades in the ground
function buriedBlades(s) {
  const G = s.steel && s.steel.grave ? Object.keys(s.steel.grave).filter(b => s.crown.blades[b] && s.crown.blades[b].at === "grave") : []; if (!G.length) return "";
  return `<div class="card"><h2>In the ground</h2>${G.map(b => `<p class="small" style="margin:4px 0">${bladeSvg(b, esc(C.BLADES[b].name))} lies with ${esc(s.steel.grave[b].who)}.</p><button class="btn" data-a="unbury" data-b="${esc(b)}" ${BL.canUnbury(s, b) ? "disabled" : ""}><b>${V.unbAsk === b ? "Tap again to open the grave" : "Open the grave"}</b><span>${BL.gloamActive(s) ? "Nobody would blame you, this year." : "Infamy +8, your sworn lords −6, your people −5."}</span></button>`).join("")}</div>`;
}
// v8.2.0: the one you've got to have: a button on their page, and what you've heard since
function wantBox(s, k) {
  const q = BL.wantWho && BL.wantWho(s, k); if (!q) return ""; const on = BL.wanted(s), mine = on && on.k === k, p = q.sex === "f" ? "her" : "him", L = mine ? on.w.log.slice(-3).reverse() : [], K = mine ? BL.wantKnows(s, k) : [];
  return `${mine ? `<label class="lab">What you've heard</label>${K.map(t => `<p class="small gold" style="margin:0 0 4px">${esc(t)}.</p>`).join("")}${L.length ? L.map(x => `<p class="small muted" style="margin:0 0 4px" data-heard="1">${esc(x.t)}</p>`).join("") : `<p class="small muted" style="margin:0 0 4px">Nothing yet.</p>`}` : ""}<button class="btn" data-a="want" data-k="${esc(k)}"><b>${mine ? `Stop listening out for ${k[0] === "g" ? esc(q.name) : p}` : `Keep an eye on ${k[0] === "g" ? esc(q.name) : p}`}</b>${mine ? "" : `<span>${on ? `Instead of ${esc(on.name)}.` : `You'll hear how it goes, and where ${q.sex === "f" ? "she" : "he"}'s buried.`}</span>`}</button>`;
}
function sheetLegend(s) {
  const l = (BL.legendKnights ? BL.legendKnights(s) : []).find(x => String(x.id) === String(V.legId)), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  const guard = !l && BL.crownLegends(s).find(x => String(x.id) === String(V.legId));
  if (guard) return `<h2>${esc(guard.name)}</h2><b>${esc(guard.epithet)}</b>
    ${bit(() => `<p class="gold">${esc(legendOath(s, guard))}</p>`)}
    ${bit(() => `<p>Age ${BL.legendAge(s, guard)} · Sword ${C.RANKS[guard.sword]} · Command ${guard.skill || 5} / 10</p>`)}
    ${guard.deed ? bit(() => `<p>Known for the day they ${esc(guard.deed)}.</p>`) : ""}
    <p class="small muted">The white cloak binds this knight to the King. You cannot ask them to join your Pillars or duel them for service.</p>${wantBox(s, "l:" + guard.id)}${back}`;
  if (!l) return `<h2>Gone</h2><p class="small muted">They're no longer to be found.</p>${back}`;
  const H = s.realm && s.realm.houses[l.house], p = legP(s, l), B = BL.buildOf ? C.BUILDS[BL.buildOf(p)] : null, A = BL.armsOf(p), D = BL.beforeDeeds ? BL.beforeDeeds(p) : [];
  return `<h2>${esc(l.name)}</h2>${bit(() => `<p class="small" style="margin:0 0 8px"><b>${esc(cap1(l.title))}</b></p>`)}
    <dl class="kv">${kv(`Age`, () => `${l.age}`)}${kv(`Sword`, () => `${C.RANKS[l.sword]}`)}${kv(`Command`, () => `${l.skill} / 10`)}${B ? kv(`Build`, () => `${esc(BL.buildText(p))}${B.desc ? ` <span class="dim small">· ${esc(B.desc)}</span>` : ""}`) : ""}${A ? kv(`Weapon`, () => `${esc(BL.armsText(A))}${armsPic(A, BL.legendArms(s, (s.legends || []).find(x => x.id === l.id)) || H && H.banner, "pil", l.name)}`) : ""}${kv(`Service`, () => `${esc(["free", "hedge"].includes(l.at) ? legendOath(s,l) : BL.legendOrigin(s, l).line)}${l.house && H ? ` <span class="dim small">· thinks ${H.op >= 50 ? "well" : H.op >= 20 ? "little" : "ill"} of you</span>` : ""}`)}${kv(`Temper`, () => `${esc(cap1(l.con))}${l.con === "ruthless" ? ` <span class="dim small">· half the time swears to whoever beats them</span>` : ""}`)}</dl>
    <label class="lab">Known for</label>${bit(() => `<p class="small" style="margin:0 0 6px">${esc(l.desc)}</p>`)}${D.slice(1).map(x => bit(() => `<p class="small muted" style="margin:0 0 4px">${esc(x)}</p>`)).join("")}${legBtns(s, l)}${wantBox(s, "l:" + l.id)}${back}`;
}
/* v2.7.0 (Renzio, UI redesign; like King of Dragon Pass's advisors and Reigns' one card at a time): what needs you, at the
   top of Home, at most a few cards, each a title, one line and one button. Your lands, the chapter's threat, food, wages. */
// v6.0.0: before you've land of your own, the empty keep is one of the things you can do with a season
// v6.0.0: what a crowned head can do that a sellsword can't, at the top of the season
// v7.6.0 (the director: Home was crowded): once it's said it's a small tile beside your squires, not a row of its own
const wordDone = s => !s.siege && !!BL.reignOpen && BL.reignOpen(s) && BL.reignSaid(s) && !BL.reignComing(s)[0];
const wordTile = s => wordDone(s) ? `<button class="tile grpt" data-a="sheet" data-s="word"><b>Your word</b><i class="dim">said</i></button>` : "";
function wordBtn(s) { if (s.siege || !BL.reignOpen || !BL.reignOpen(s)) return ""; const W = BL.reignWords(s), D = BL.reignComing(s)[0], said = BL.reignSaid(s); if (!W.length && !D) return "";
  return `<button class="btn oneline" data-a="sheet" data-s="word" style="margin:0 0 10px"><b>Your word</b>${said ? `<span>${D ? `Coming: ${esc(D.t)}, ${esc(D.when)}` : "said"}</span>` : ""}</button>`; }
// v6.0.0: your own house: who's waiting for a word, and an evening that's yours
// v6.0.0: what's on this season, if anything
function listsTile(s) { if (!BL.listsOn || s.siege) return ""; const c = BL.listsOn(s), o = s.ty && s.ty.own; if (!c && s.title < 4 && !BL.listsRec(s)) return ""; return `<button class="tile grpt${c ? c.why ? " no" : "" : s.title >= 4 ? "" : " no"}" data-a="sheet" data-s="lists"><b>${esc(c ? c.name.replace(/^House /, "") : "The lists")}</b><i class="dim">${c ? c.why ? esc(c.why.replace(/\.$/, "")) : "this season" : o ? `yours, every ${C.SEASONS[o.se].toLowerCase()}` : s.title >= 4 ? "hold one" : "nothing on"}</i></button>`; }
function landTile(s) { if (!BL.landOpen(s) || !(s.land && s.land.seen)) return ""; const W = BL.landWays(s), n = W.filter(w => !w.why).length; return `<button class="tile grpt${n ? "" : " no"}" data-a="sheet" data-s="land"><b>The keep at ${esc(BL.home(s).grant)}</b><i class="dim">${n ? `${n} of ${W.length} ways` : "next season"}</i></button>`; }
function needsYou(s, lands) {
  const C2 = [], card = (cls, title, line, btn) => C2.push(`<div class="card need ${cls}"><div class="nrow"><div class="ntx"><b>${title}</b><span>${line}</span></div>${btn}</div></div>`);
  const men = BL.men(s), fs = BL.foodSeasons(s), wages = Math.round(BL.wages(s) || 0);
  // v2.8.23 (polish): with the "buy food" standing order and the gold for it, they won't go hungry: say what happens instead
  const fNeed = BL.foodNeed(s), fBuy = Math.max(0, fNeed * 2 - s.food), fCost = Math.ceil(fBuy * BL.foodPrice(s)), auto = s.orders && s.orders.autobuy && (s.gold >= fCost + Math.max(0, wages) || BL.foodOnRents(s) >= Math.max(0, wages));   // v5.7.0: or this season's rents cover it
  if (men > 0 && fs <= 1 && !auto) card(fs < 1 ? "bad" : "warn", fs < 1 ? "Your men will go hungry" : "Food for 1 season", `${fmt(s.food)} left, ${fmt(fNeed)} eaten a season.${s.orders && s.orders.autobuy ? " Your standing order can't pay for it." : ""}`, `<button class="go" data-a="sheet" data-s="market">Market</button>`);   // v2.8.26: handled by the standing order = doesn't need you
  else if (men > 0 && !auto && s.title >= 4 && s.realm) { const F = BL.coinForecast(s); if (F.food < 0 && F.foodRuns < 3) card("warn", "Food is running short", `${fmt(-F.food)} short a season · lasts ${F.foodRuns}`, `<button class="go" data-a="sheet" data-s="treasury">Treasury</button>`); }   // v5.2.0
  const rentsDue = s.title >= 4 && s.realm && BL.realmIncome ? Math.max(0, BL.realmIncome(s).gold - BL.realmIncome(s).wages) : 0;   // v2.8.23: wages can draw on this season's rents
  if (wages > 0 && s.gold + rentsDue < wages) card("bad", "Wages due", `${fmt(wages)} gold a season; you have ${fmt(Math.floor(s.gold))}${rentsDue ? ` and ${fmt(rentsDue)} in rents coming` : ""}.`, `<button class="go" data-a="sheet" data-s="treasury">Treasury</button>`);
  // v3.2.0 (Renzio: a lord's wages outran his rents and it snuck up on him): a lord whose costs outrun his lands is told while there's time
  else if (s.title >= 4 && s.realm) { const F = BL.coinForecast(s), big = F.out.slice().sort((a, b) => b[1] - a[1])[0]; if (F.net < 0 && F.goldRuns < 4) card(F.goldRuns < 1 ? "bad" : "warn", "Gold is running short", `${F.goldRuns < 1 ? "It won't last the season" : `Gone in ${F.goldRuns} season${F.goldRuns === 1 ? "" : "s"}`}, at ${fmt(-F.net)} a season${big ? `, mostly ${esc(big[0].toLowerCase())}` : ""}.`, `<button class="go" data-a="sheet" data-s="treasury">Treasury</button>`); }
  { const L = BL.landNews(s); if (L) card("", esc(L.t), `${esc(L.line)}${/[.!?]$/.test(L.line) ? "" : "."}`, `<button class="go" data-a="landgo" data-k="${L.k}">Go</button>`); }   // v6.0.0: the empty keep
  for (const a of BL.regionAsks(s)) card("", esc(a.t), `${esc(a.line)}. ${a.left} season${a.left === 1 ? "" : "s"} left.`, `<button class="go" data-a="regionask" data-i="${a.i}">Hear it</button>`);   // v6.0.0: a neighbour is asking
  if (s.title === 4 && BL.homeProv(s) && !BL.regionWhy(s)) { const n = BL.regionNamers(s, BL.homeProv(s)).find(x => x.ok); if (n) card("", `They'd say your name`, `Enough lords in ${esc(C.PROVINCES[BL.homeProv(s)].name)}`, `<button class="go" data-a="regionwho">Who says it</button>`); }
  // v3.0.4 (play-as-Renzio pass): at war, Home says with whom and how it goes; Sue for peace is one tap (it was in Realm > Houses)
  // one card for every war: the house most worth ending first (the weariest... no: the strongest), the rest in its line
  const wars = s.title >= 4 && s.realm ? BL.atWar(s).sort((a, b) => BL.houseStrength(s, b) - BL.houseStrength(s, a)) : [];
  if (wars.length) { const k = wars[0], W = s.realm.houses[k], wy = W.weary || 0, cost = BL.whitePeace(s,k)?.cost ?? BL.peaceCost(s, k);
    card("warn", wars.length === 1 ? `At war with House ${esc(C.HOUSES[k].name)}` : `At war with ${wars.length} houses`, `${wars.length > 1 ? `<span class="crests" aria-label="${wars.map(h => esc(C.HOUSES[h].name)).join(", ")}">${wars.slice(0, 7).map(h => bannerSVG(C.HOUSES[h].banner, 20)).join("")}</span>` : `${BL.warWhy(s, k).k === "old" || C2.length + (/class="card need/.test(lands) ? 1 : 0) > 1 ? "" : `${esc(BL.warWhy(s, k).t)} `}${fmt(BL.houseStrength(s, k))} swords · ${wy < 3 ? "fresh" : wy < 7 ? "tiring" : wy < 11 ? "weary of it" : "close to breaking"} · peace from ${fmt(cost)} gold`}`, wars.length === 1 ? `<span class="nbtns"><button class="go" data-a="warsopen">The war</button><button class="go" data-a="peace" data-h="${k}">Sue for peace</button></span>` : `<button class="go" data-a="warsopen">Your wars</button>`); }
  // v2.8.22: the Gloam close to breaking the realm says so on Home
  const D = s.dark, kr = D && BL.gloamActive && BL.gloamActive(s) && BL.gloamFront(s).slice(0, 3).includes("kingsreach");
  if (D && BL.gloamActive && BL.gloamActive(s) && (D.fallen.length >= 6 || kr)) card(D.fallen.length >= 10 || kr ? "bad" : "warn", "The realm is breaking", `${D.fallen.length} of 14 holdings fallen${kr ? " · Kingsreach is in its path" : ""}`, `<button class="go" data-a="goto" data-t="realm" data-v="north">The North</button>`);
  // v6.0.0: what's coming, and who's said they'd stand there. It used to take a trip to the Realm page to find out that there was a war on
  else if (D && BL.gcNear && BL.gcNear(s)) { const L = BL.gcList(s), n = k => L.filter(p => p.st === k).length, act = BL.gloamActive(s), nx = act && BL.gcNext(s);
    card(act ? "warn" : "", act ? `${esc(C.DARK_NAME.charAt(0).toUpperCase() + C.DARK_NAME.slice(1))}: ${fmt(D.host)} left` : BL.gcOpen(s) ? "They're all here until the season's out" : "Something's coming", `${act ? `${fmt(D.host0 || D.host)} came. ${nx ? `It's turning towards ${esc(BL.gcNexts(s).map(HNm).join(", "))}. ` : ""}` : ""}${L.length ? [n("here") && `${n("here")} came`, n("road") && `${n("road")} on the road`, n("word") && `${n("word")} promised`, n("no") && `${n("no")} not coming`].filter(Boolean).join(" · ") : "Nobody's promised you anything"}`, `<button class="go" data-a="sheet" data-s="table">Who's coming</button>`); }
  // v2.8.25 (polish; 4 in 20 sim lines ended with an old ruler and no heir, unwarned): no heir and getting on says so
  if (BL.heir && s.dyn && !s.hero.lich && !BL.heir(s) && s.hero.age >= 38) card(s.hero.age >= 50 && !(BL.nextInLine && BL.nextInLine(s)) ? "bad" : "warn", BL.nextInLine && BL.nextInLine(s) ? "No child of your own" : "No heir", `You're ${s.hero.age}. ${(n => n ? `If you die, your ${n.sex === "f" ? "sister" : "brother"} ${esc(n.name)} takes the seat${n.out ? `, back from ${n.married && n.married.house && C.HOUSES[n.married.house] ? `House ${esc(C.HOUSES[n.married.house].name)}` : "another house"}` : ""}.` : "If you die, the line ends.")(BL.nextInLine && BL.nextInLine(s))}`, `<button class="go" data-a="goto" data-t="court" data-v="family">Family</button>`);
  const th = BL.threat && BL.threat(s);
  // v2.8.26 (polish): a threat you'd likely lose to isn't a red call to action: it says grow stronger first, and the button is quiet
  const weak = th && th.odds < 30;
  if (th) card("thr", `${esc(cap1(th.name))} <span class="pill ${oddCls(th.word)}">${th.word}</span>`, `${fmt(th.them)} against ${th.by ? `${esc(th.by)}'s` : "your"} ${fmt(th.you)}${th.quiet ? ` · paid off ${th.quiet} more season${th.quiet === 1 ? "" : "s"}` : weak ? " · grow stronger first" : ""}`, `<button class="go" data-a="thrface"${weak ? ' style="background:var(--panel2);color:var(--soft)"' : ""}>${weak ? "Look" : "Face"}</button>`);
  return lands + C2.join("");   // v7.8.0: the coloured edge says it needs you; no heading over it
}
function tierLine(s) { const t = meterTiers(s, BL.suspicionTier(s), 1); return t ? `<div class="tierrow solo">${t}</div>` : ""; }
function homeAlerts(s) {
  if (!s.realm) return "";
  const R = s.realm, lines = [];
  // 16 Dec (Renzio): something a lord is already riding to deal with says so, and no longer asks for action
  const onIt = (kind, id) => { const c = R.campaigns.find(c => c.target.kind === kind && c.target.id === id && R.hold[c.lord] && R.hold[c.lord].lord); return c ? R.hold[c.lord].lord : kind === "trouble" && BL.lordOwnFight && BL.lordOwnFight(s, id) ? R.hold[id].lord : null; };   // v2.8.24: a sworn lord fights on his own land
  const dealt = L => ` <span style="color:var(--ok)">${esc(L.name)} is on it.</span>`;
  let open = 0;
  for (const t of R.threats) { const L = onIt("threat", t.id); if (!L) open++; lines.push(`<b>${esc(HNm(t.id))}</b> besieged by House ${esc(C.HOUSES[t.house].name)} (${fmt(t.men)}): holds ${t.left} more season${t.left === 1 ? "" : "s"}.${L ? dealt(L) : ""} <button class="chip" data-a="relieve" data-id="${t.id}" ${s.siege || t.rode === s.turn ? "disabled" : ""}>Ride to relieve it</button>${s.siege ? ` Your army is at the siege of ${esc(HNm(s.siege.target))}.` : t.rode === s.turn ? " You rode for it this season." : ""}`); }   // v3.0.4
  const MANY = BL.troubles(s).length > 1;   // v7.6.0: said once for all of them
  const TR = BL.troubles(s), why = TR.length ? rideWhy(s) : ""; let top = null; const rank = id => inRevolt(s, id) ? 2 : 1;   // v9.1.0: the one that most needs you stays in view, with its buttons: a lord in revolt first
  for (const id of TR) { const t = R.hold[id].trouble, L0 = onIt("trouble", id), n = s.turn - (t.since == null ? s.turn : t.since), tired = L0 && n >= 4 && L0 === R.hold[id].lord && !R.campaigns.some(c => c.target.kind === "trouble" && c.target.id === id), L = tired ? null : L0; if (!L) open++; const say = `<b>${esc(HNm(id))}</b>: ${inRevolt(s, id) ? `${esc(R.hold[id].lord.name)} is in revolt` : esc(C.TROUBLES[t.kind].name.toLowerCase())} (${fmt(t.men)}). ${L ? `${MANY ? "" : "Rents cut until it's over."}${dealt(L)}` : tired ? `${esc(L0.name)} has been fighting it alone for ${n} seasons, and isn't winning.${MANY ? "" : " Rents cut until it's over."}` : MANY ? "" : "Rents cut until it's dealt with."}${t.kind === "rebel" && R.hold[id].lord && BL.unseatCauses && BL.unseatCauses(s, id).length ? ` <button class="chip" data-a="unseatopen" data-id="${id}">Give ${esc(HNm(id))} to somebody else</button>` : ""}`; lines.push({ id, say }); if (!L && (!top || rank(id) > rank(top.id))) top = { id, say }; }
  for (const c of R.campaigns) { const L = R.hold[c.lord] && R.hold[c.lord].lord; if (!L || (c.target.kind === "trouble" && R.hold[c.target.id] && R.hold[c.target.id].trouble) || (c.target.kind === "threat" && R.threats.some(x => x.id === c.target.id))) continue; const w = (c.with || []).filter(id => R.hold[id] && R.hold[id].lord); lines.push(`${esc(L.name)}${w.length ? ` and ${w.length === 1 ? esc(R.hold[w[0]].lord.name) : `${w.length} more lords`}` : ""} ${w.length ? "are" : "is"} in the field against ${esc(c.target.kind === "holding" ? HNm(c.target.id) : c.target.kind === "threat" ? `the siege of ${HNm(c.target.id)}` : `trouble at ${HNm(c.target.id)}`)}${c.stage === "siege" ? " (besieging)" : ""}.`); }
  const send1 = BL.sworn(s).some(id => !inRevolt(s, id)), sieges = R.threats.some(t => !onIt("threat", t.id));
  const first = top ? `<p class="small" style="margin:6px 0 2px">${top.say}</p><div class="row">${rideBtn(s, top.id, why, { cls: "center", bare: 1 })}${send1 ? `<button class="btn center" data-a="sendopen" data-target="trouble:${top.id}"><b>Send a lord</b></button>` : ""}</div>${why ? `<p class="tiny dim" style="margin:2px 0 4px">${esc(why)}</p>` : ""}` : "";
  if (top) lines.splice(lines.findIndex(x => x.id === top.id), 1);
  const said = lines.some(x => x.id) && !top && why ? why : ""; for (let i = 0; i < lines.length; i++) if (lines[i].id) lines[i] = `${lines[i].say} ${rideBtn(s, lines[i].id, why, { chip: 1 })}`; if (said) lines.push(esc(said));
  if (MANY && TR.length) lines.push("Rents are cut at each until it's dealt with.");
  if (!lines.length && !first) return "";
  const send = send1 && open && (sieges || !first) ? `<button class="btn" data-a="sendopen"><b>Send a lord to deal with it</b></button>` : "";
  const nT = R.threats.length + BL.troubles(s).length;
  const sum = [R.threats.length && `${R.threats.length} under siege`, BL.troubles(s).length && `${BL.troubles(s).length} in trouble`, nT && !open && (nT === 1 ? "being dealt with" : "all being dealt with"), nT && open && open < nT && `${nT - open} being dealt with`, R.campaigns.length && `${R.campaigns.length} lord${R.campaigns.length === 1 ? "" : "s"} in the field`].filter(Boolean).join(" · ");
  // v2.7.0: a "Needs you" card: the summary and one button in a row, the lines in a fold under it
  const sendB = send ? `<button class="go" data-a="sendopen">Send a lord</button>` : "";
  return `<div class="card need${open ? " alert" : " calm"} lands"><div class="nrow"><div class="ntx"><b>Your lands</b></div>${sendB}</div>${first}${lines.length ? fold("lands", `<span>${sum}</span>`, lines.map(l => `<p class="small" style="margin:4px 0">${l}</p>`).join("")) : ""}</div>`;
}
function oddsRows(s) {
  const O = BL.stormOdds && BL.stormOdds(s), W = BL.siegeOutlook && BL.siegeOutlook(s); if (!O || !W) return "";
  const sid = s.siege.target, sk = BL.srcOf ? BL.srcOf(sid) : null, TK = sk && BL.seizeTake ? BL.seizeTake(s, sid) : null;
  const src = sk ? `<dt>Their source</dt><dd data-siegesrc="${esc(s.siege.src || "")}">${srcPill(sid)} ${s.siege.src === "seized" ? `<span class="small">yours while the siege lasts: +${fmt(TK.gold)} gold, +${fmt(TK.food)} food a season</span>` : s.siege.src === "burned" ? `<span class="small" style="color:var(--bad)">burned: they starve faster</span>` : `<span class="small muted">untouched: seize it or burn it (your army's season)</span>`}</dd>` : "";
  return `${src}<dt>Storm it</dt><dd>${stormPill(O)} <span class="small muted">your choices in the fight move it</span></dd><dt>Wait them out</dt><dd class="small" data-outlook="${W.starve.join("-")}">${esc(BL.outlookText(W))}</dd>`;
}
/* v9.0.0 (Renzio): a siege is a fight, so it has a page of its own with every order in view; Home says there's one, first of all, and opens it */
function siegeCard(s) {
  const S = s.siege, I = BL.siegeInfo ? BL.siegeInfo(s) : null, Rf = S.relief; return `<div class="card need siege${Rf ? " bad" : ""}"><div class="nrow"><div class="ntx"><b>Siege of ${esc(HNm(S.target))}</b><span>${Rf ? `${esc(BL.reliefWho(Rf))} ${Rf.with && Rf.with.length ? "are" : "is"} coming to break it` : `Season ${S.seasons + 1} · ${fmt(S.gar)} inside${I && I.tier !== "Unknown" ? ` · ${esc(I.tier.toLowerCase())}` : ""}`}</span></div><button class="go" data-a="sheet" data-s="siege">The siege</button></div></div>`;
}
function sheetSiege(s) {
  const S = s.siege, id = S.target, H = C.HOLDINGS[id], lev = S.levies.reduce((a, u) => a + u.men, 0), I = BL.siegeInfo ? BL.siegeInfo(s) : null, T = I && C.KEEP_TRAITS[I.trait];
  // v1.8.4 (Renzio): what you know of them, their spirit, the stronghold's trait, terms both ways, the Mind at a parley
  const tc = { Fresh: "var(--bad)", Hungry: "var(--gold)", Desperate: "var(--ok)", Unknown: "var(--dim)" };
  const terms = I ? `<label class="lab" style="margin-top:8px">Offer terms <span class="dim">(free, once a season · your name: ${esc(BL.termsName(s))})</span></label>${["generous", "hard", "yield"].map(k => `<button class="btn" data-a="terms" data-k="${k}" ${S.termT === s.turn ? "disabled" : ""}><b>${k === "generous" ? "Generous terms" : k === "hard" ? "Hard terms" : "Yield, no terms"} · ${chW(BL.termsOdds(s, k) * 100)}</b><span>${esc(S.termT === s.turn ? "You've sent heralds this season." : BL.termsText(s, k))}${k === "generous" && s.realm.hold[id].lord && BL.oathKnown(s, id) ? ` <b>${esc(BL.oathWord(s, id))}</b>` : ""}</span></button>`).join("")}` : "";
  const rk = BL.mindRank(s), mind = I && rk >= 0 ? `<div class="row" style="margin-top:6px"><button class="btn center hollow" data-a="siegemind" data-p="0" ${S.mindT === s.turn || s.hero.mana < BL.mindCost(s, 0) ? "disabled" : ""}><b>Parley: read the lord</b><span>${BL.mindCost(s, 0)} mana · their spirit</span></button>${rk >= 1 ? `<button class="btn center hollow" data-a="siegemind" data-p="1" ${S.mindT === s.turn || s.hero.mana < BL.mindCost(s, 1) ? "disabled" : ""}><b>Parley: his memories</b><span>${BL.mindCost(s, 1)} mana · stores, any hidden gate</span></button>` : ""}</div>` : "";
  const A = BL.actions(s).filter(a => /^siege_/.test(a.id)), at = ["siege_storm", "siege_starve", "siege_night", "siege_crypt"], row = A.slice().sort((a, b) => (at.indexOf(a.id) + 9) % 9 - (at.indexOf(b.id) + 9) % 9), short = a => a.id === "siege_storm" ? `${O1 ? `${O1.win}% · ` : ""}bloody, and fast` : a.id === "siege_starve" ? W1 ? `about ${W1.starve.length > 1 ? `${W1.starve[0]}-${W1.starve[1]}` : W1.starve[0]} season${W1.starve[W1.starve.length - 1] === 1 ? "" : "s"}` : "wait them out" : { siege_night: "12 mana · tonight", siege_seize: "theirs works for you", siege_burn: "they starve faster", siege_supply: S.supply === "haul" ? "saves food, loses men" : "saves men, eats food", siege_lift: "march home" }[a.id] || "", O1 = BL.stormOdds && BL.stormOdds(s), W1 = BL.siegeOutlook && BL.siegeOutlook(s);
  return `<div class="fitf sgp"><div class="bhead"><h2>Siege of ${esc(HNm(id))}</h2><span class="bsub">Season ${S.seasons + 1}</span></div><div class="sgm" data-keepy="siege">
    ${S.relief ? siegeRelief(s) : ''}${siegeAdvice(s)}
    <dl class="kv"><dt>Defenders</dt><dd>${fmt(S.gar)} behind ${esc(C.WALLS[BL.wallsOf(s, id)].name.toLowerCase())}${I && I.sick ? " · sickness inside" : ""}</dd><dt>Their food</dt><dd>${I ? esc(I.foodTxt) : `about ${Math.max(0, S.food)} seasons`}</dd>${I ? `<dt>Their spirit</dt><dd style="color:${tc[I.tier]}">${esc(I.tier)}</dd>` : ""}${T ? `<dt>The place</dt><dd><b>${esc(T.name)}</b> <span class="small muted">${esc(T.desc)}</span>${I.gate ? ` <span class="pill good">Hidden gate known</span>` : ""}</dd>` : ""}<dt>Your army</dt><dd>${fmt(BL.men(s))} men${lev ? ` + ${fmt(lev)} from your banners` : ""}</dd><dt>Supply</dt><dd>${S.supply === "haul" ? `Wagons · +${fmt(BL.campSupply(s).need)} food for banners` : `Foraging · about ${fmt(BL.campSupply(s).menLost)} men lost at current strength`}</dd>${oddsRows(s)}</dl>
    ${I && !(I.food && I.mor) ? `<p class="tiny dim" style="margin:4px 0 0">${I.spy ? "" : "A scout or a spy in their house would tell you their stores and spirit (Court → missions). "}Deserters start talking after a few seasons.</p>` : ""}${siegeBanners(s)}${mind}${terms}${S.relief ? '' : siegeRelief(s)}</div>
    ${(a => a && V.sgAsk ? `<div class="sgq"><b>${esc(a.name)}</b><p class="small">${esc(a.ok ? a.desc : a.why || a.desc)}</p>${a.ok && !PICKS.has(a.id) ? pvSlot(a.id) : ""}<div class="row"><button class="btn center" data-a="sgask" data-id=""><b>Not now</b></button>${a.ok ? `<button class="btn primary center" data-a="act" data-id="${a.id}"><b>${esc(a.name)}</b></button>` : ""}</div></div>` : "")(A.find(a => a.id === V.sgAsk))}<div class="sgo"${A.some(a => a.id === V.sgAsk) ? " hidden" : ""}>${row.map(a => `<button class="btn${/night|crypt/.test(a.id) ? " hollow" : ""}" data-a="sgask" data-id="${a.id}" ${a.ok ? "" : "disabled"}><b>${esc(a.name)}</b><span>${esc(a.ok ? short(a) : a.why || a.desc)}</span></button>`).join("")}<button class="btn center" data-a="close"><b>Back</b></button></div></div>`;
}
// v3.0.3 (Renzio): scouts and a warning, the lords at the siege and who could come, the oath he'd swear
function siegeRelief(s) {
  const S = s.siege, Rf = S.relief, fresh = BL.siegeCallable(s).filter(m => m.answer !== "price").reduce((a, m) => a + m.men, 0);
  const sc = `<button class="btn${S.scouts ? " on" : ""}" data-a="sgscout" style="margin-top:8px"><b>${S.scouts ? "Scouts on the roads" : "Post scouts on the roads"}</b><span>${S.scouts ? "20 gold a season. Tap to call them in." : "20 gold a season: a season's warning if their house or its allies send an army to break the siege."}</span></button>`;
  const rid = BL.reliefRiders ? BL.reliefRiders(s, S.target) : [];   // v3.4.0: who could ride to break it
  const may = rid.length ? `<p class="tiny dim" style="margin:6px 0 0">Could ride to break it: ${rid.map(r => `House ${esc(C.HOUSES[r.h].name)}${r.own ? "" : " (ally)"}`).join(", ")}.</p>` : "";
  if (!Rf) return may + sc;
  return `<div class="need" style="margin-top:8px"><p class="small" style="margin:0 0 6px"><b>${esc(BL.reliefWho(Rf))} ${Rf.with && Rf.with.length ? "are" : "is"} coming:</b> about ${fmt(Rf.men)} men, here next season. Choose how you meet them, or lift the siege before they come.</p>
    <div class="seg"><button data-a="sgplan" data-v="field" class="${Rf.plan === "field" ? "on" : ""}">Meet them in the field</button><button data-a="sgplan" data-v="hold" class="${Rf.plan !== "field" ? "on" : ""}">Hold your lines</button></div>
    <p class="tiny dim" style="margin:4px 0 0">${Rf.plan === "field" ? `Your siege camp and ${fresh ? `about ${fmt(fresh)} fresh men from the banners still at home` : "no fresh banners (none free and willing)"} ride out together.` : "Behind ditches and stakes they fight at four-fifths strength, but no fresh men come."}</p></div>${sc}`;
}
function siegeBanners(s) {
  const S = s.siege, U = S.levies, free = BL.siegeCallable(s);
  if (!U.length && !free.length) return "";
  const row = u => { const n = BL.siegeServed(s, u), L = s.realm.hold[u.from] && s.realm.hold[u.from].lord;
    return `<div class="hrow small" style="margin:4px 0"><span class="grow">${esc(L ? L.name : u.name)} <span class="dim">· ${fmt(u.men)} · ${n} season${n === 1 ? "" : "s"}${L && n >= 4 ? ' · <span style="color:var(--warn)">tiring of it</span>' : ""}</span></span><button class="chip" data-a="sgsend" data-id="${u.from}">Send home</button></div>`; };
  const call = m => `<div class="hrow small" style="margin:4px 0"><span class="grow">${esc(m.lord || m.name)} <span class="dim">· ${m.answer === "price" ? `${fmt(m.full)} for ${fmt(m.cost)} gold` : m.answer === "half" ? `${fmt(m.men)} (half)` : fmt(m.men)}</span></span><button class="chip" data-a="sgcall" data-id="${m.from}" ${m.answer === "price" && s.gold < m.cost ? "disabled" : ""}>Call</button></div>`;
  const men = U.reduce((a, u) => a + u.men, 0);
  return fold("sg-ban", `<b>Your banners here</b> <span class="small muted">${fmt(men)} men · ${U.length} banner${U.length === 1 ? "" : "s"}${free.length ? ` · ${free.length} could come` : ""}</span>`,
    `${U.map(row).join("") || '<p class="small dim">No banners at the siege.</p>'}<p class="tiny dim" style="margin:2px 0 6px">A lord minds a siege only past its first year (four seasons from when he came). Sending him home pleases him; it doesn't cost your season.</p>${free.length ? `<label class="lab">Call to the siege</label>${free.map(call).join("")}` : ""}`);
}
// v9.1.0: the way out at night. Everybody's got one, and whoever rides in a mask has what's said of them, in words
function nightCard(s) {
  if (BL.minor(s) || !BL.nightLights) return ""; const n = BL.nightLights(s).length, N = s.night, m = BL.nightOpen(s), says = m && BL.maskSays ? BL.maskSays(s) : [];
  const go = `<button class="btn hollow" data-a="nightopen"${m ? ` style="margin-top:8px"` : ""}><b>The realm, at night</b><span>${n ? `${n === 1 ? "One light" : `${cap1(["", "one", "two", "three", "four", "five", "six"][n] || String(n))} lights`}.` : "No lights. It's only dark."}</span></button>`;
  return m ? `<div class="card night"><h2>${esc(cap1(N.name))}</h2><div class="nightrow">${armourPic(s, 92, 110, { down: 1 })}<div class="grow">${says.map(t => `<p class="small" style="margin:0 0 6px">${esc(t)}</p>`).join("")}</div></div>${go}</div>` : go;
}

/* v2.8.18 (Renzio: "there should also be a season so far in the night home section, separate from the day one, and show the
   battle logs for both day and night, or a button to press for a pop-up"): the Night page's own report (the dark's lines only),
   and a Battles button on each half that opens that half's fights. */
// a dark line, unless it is a day battle or the books that only mention the dead in passing
const isNightLine = l => BL.digestTopic(l) === "dark" && !(/^(Victory|Defeat|Retreat|Wages|Rents|Bought|Trade|You rested|You trained|You studied)/.test(String(l)) && !/Hollow|grey|Gloam|Unburied/.test(String(l)));
const isNightBat = b => !!(b.night || b.terrain === "hollow");
function batsOf(s, half) {
  const d = seasonBusy(s) ? BL.date(s) : s.repDate; if (!d) return [];
  return (s.battles || []).filter(b => b.date === d && (!hasNight(s) || (half === "night") === isNightBat(b)));
}
function batBtn(s, half) { const B = batsOf(s, half); return B.length ? `<button class="link small" data-a="batopen" data-v="${half}" style="display:block;margin-top:4px">⚔ ${B.length} battle${B.length > 1 ? "s" : ""}: ${B.filter(b => b.result === "won").length} won ›</button>` : ""; }
function nightLog(s) {
  const L = (s.sys || []).concat((s.report || []).filter(Boolean)).filter(isNightLine), B = batsOf(s, "night");
  if (!L.length && !B.length) return "";
  const D = BL.digest(L), rest = D.topics.reduce((a, g) => a + g.n, 0);
  return `<div class="card log nightbox"><h2>${seasonBusy(s) ? "Tonight so far" : s.repDate ? `Last night <span class="pill">${esc(s.repDate)}</span>` : "The night"}</h2>${topHtml(s, D) || `<p class="small dim" style="margin:0">Only fighting tonight.</p>`}${rest > 0 ? `<button class="link small" data-a="ledgeropen">${rest} more, by topic ›</button>` : ""}${batBtn(s, "night")}</div>`;
}
function sheetBattles(s) {
  const half = V.batHalf || "day", B = batsOf(s, half).slice().reverse();
  return `<h2>${half === "night" ? "Battles of the night" : hasNight(s) ? "Battles of the day" : "Battles"} <span class="pill">${esc(seasonBusy(s) ? BL.date(s) : s.repDate || "")}</span></h2>${B.map(b => batRow(s, b)).join("") || `<p class="small dim">No battles.</p>`}<p class="tiny dim" style="margin:8px 0 0">Every battle is kept in the Chronicle, under Battles.</p><button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
}

function sealLink(s,id) {
  const first=id ? BL.charterLine(s,id) : BL.sealChoices(s)[0]?.group;
  if(!first && (id || !s.seals?.history.length))return "";
  return `<button class="btn writ" data-a="sheet" data-s="seal">${waxOf(s)}<b>${id?"Charter":first?"Your seal · now":"Letters & judgments"}</b>${first?`<span>${esc(first)}</span>`:""}</button>`;
}
function sealPage(s) {
  const groups=new Map(),shelves=new Map();
  for(const o of BL.sealChoices(s)){
    const shelf=/^(aid|ruin|tablet|road|approveRoad|revokeRoad|street|keys)/.test(o.key)?"North":
      /^(tutor|gift|retain|audit|dismiss|wardship|duty|home)/.test(o.key)?"Family":
      /^(colours|inheritBlade|buryBlade|teach)/.test(o.key)?"Service":
      /^(endow|store|release|bridge)/.test(o.key)?"Lands":"Court";
    if(!shelves.has(shelf))shelves.set(shelf,[]);
    shelves.get(shelf).push(o);
  }
  const selected=shelves.has(V.sealShelf)?V.sealShelf:shelves.keys().next().value;
  const tabs=shelves.size>1?`<div class="seg ptabs" data-ptabs="seal">${[...shelves.keys()].map(key=>`<button data-a="shelf" data-k="${key}" class="${selected===key?"on":""}" aria-pressed="${selected===key}">${key}</button>`).join("")}</div>`:"";
  for(const o of shelves.get(selected)||[]){
    if(!groups.has(o.group)) groups.set(o.group,[]);
    groups.get(o.group).push(`<button class="btn" data-a="sealact" data-id="${esc(o.key)}" ${o.why?"disabled":""}><b>${esc(o.title)}</b><span>${esc(o.detail)}${o.why?" · "+esc(o.why):""}</span></button>`);
  }
  return `<h2>The privy seal</h2><p class="small muted" style="margin:0 0 8px">Your private orders: small favours, lessons and letters. All optional.</p>${s.seals?.exile?`<p class="ledger-note">${esc(BL.exileLine(s))}</p>`:""}${tabs}${s.seals?.last? `<p class="advice">${esc(s.seals.last)}</p>`:""}${groups.size?"<p class='small muted'>Decide now · no action needed</p>":""}`+
  [...groups].map(([title,buttons],i)=>`<details class="writ" ${(V.sealSubject?title.includes(V.sealSubject):i===0)?"open":""}><summary>${esc(title)}</summary>${buttons.join("")}</details>`).join("")+
  (s.seals?.history.length?`<details ${groups.size?"":"open"}><summary>Recent instruments</summary>${s.seals.history.map(r=>`<p><b>${esc(r.date)} · ${esc(r.name)}</b><br>${esc(r.line)}</p>`).join("")}</details>`:"");
}

function siegeAdvice(s){
  const seats=s.court?.seats, labels=[];
  const m=seats?.marshal,t=seats?.treasurer,o=BL.stormOdds(s);
  if(m&&!m.away&&!BL.hurt(s,m)&&o)labels.push(`${m.name} · ${o.win>=80?"Storm before relief arrives.":"Wait for hunger. The walls favour them."} ${o.win}% to take the walls now.`);
  if(t&&!t.away&&!BL.hurt(s,t))labels.push(`${t.name} · ${BL.foodNeed(s)} food each season before camp costs. ${BL.foodSeasons(s)} full season${BL.foodSeasons(s) === 1 ? "" : "s"} in store.`);
  return labels.length?`<div class="advice">${labels.map(esc).join("<br>")}</div>`:"";
}
