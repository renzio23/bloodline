/* v7.0.0: the stage. A battle on the page: the ground from above, the script (film.js) played on it by pieces (art-war.js), who leads each side and how many
   still stand, one line of words, and pause, speed, again and skip. (Until v7.7.0 it was painted soldiers seen from the side.)
   While the battle is being fought it runs to the last order given and holds there until the next one. An order given early is never a wait: the
   picture jumps on. Nothing here touches the game: watch it, skip it or never look, the battle is the same battle.
   Simple pictures: the same map in plain colours. Motion off: nothing moves; before, the worst of it, and how it ended, one tap each. */
(function (G) {
"use strict";
const { esc, fmt } = G.BLX || { esc: x => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), fmt: n => Math.round(n).toLocaleString("en-US") };
const P = G.BLP.P, F = G.BLF, R = G.BLR, B = G.BL, St = G.BLS = {}, FILES = ["art-land.js", "art-table.js", "art-map.js", "art-war.js", "art-powers.js"], KEY = "bl-rpspeed", SPEEDS = [1, 2, 4], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let speed = (() => { try { const v = +localStorage.getItem(KEY); return SPEEDS.includes(v) ? v : 1; } catch (e) { return 1; } })(), raf = 0, motion = true, game = null;
const mem = new Map();   // battle id → where its film has got to
const able = (() => { let a = null; return () => { if (a == null) try { a = !!(document.createElement("canvas").getContext("2d") && typeof Path2D !== "undefined" && G.requestAnimationFrame); } catch (e) { a = false; } return a; }; })();
St.on = () => able() && !St.bad;   // Without a canvas, or after a fault, the old drawn replay is still there
St.speed = () => speed;
const has = r => !!(r && r.start && r.rounds && r.rounds.length && (r.you[0] ? r.you[0].m0 != null : r.dead));
St.can = r => St.on() && has(r);
// an empty box until it's on the screen: forty battles in the Chronicle cost nothing until you open one
St.box = (r, o = {}) => `<div class="stage${o.live ? " live" : ""}" data-st="${esc(r.id)}"${o.live ? ' data-live="1"' : ""}${o.auto ? ' data-auto="1"' : ""}><div class="st-pic"></div></div>`;
const ic = d => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`, ICON = { Pause: ic("M8 5v14M16 5v14"), Play: ic("M8 5l11 7-11 7z"), Again: ic("M5 12a7 7 0 1 0 2.6-5.4M5 4v4.5h4.5") };
const crest = (m, side) => G.BLM && G.BLM.medal ? `<svg viewBox="-23 -29 46 52" class="st-crest" aria-hidden="true">${G.BLM.medal(m, side, side === "you" ? "#4678ae" : "#ad3547", 0)}</svg>` : "";
/* ================= putting it on the page: after every render, and when a fold opens ================= */
const broken = (e, el) => { St.bad = 1; console.error("Stage:", e); if (el) { el.innerHTML = ""; show(el); } if (G.__BL_UI && G.__BL_UI.render) G.__BL_UI.render(); };
let ready = 0;   // every one of the table's files is here, not just the first of them
St.start = (s, mo) => {
  if (s) game = s; if (mo != null) motion = mo && !(G.matchMedia && G.matchMedia("(prefers-reduced-motion:reduce)").matches); if (!game || !St.on()) return; const all = [...document.querySelectorAll(".stage")];
  if (!ready) { const L = all.filter(el => el.clientWidth >= 8 && !P.folded(el)); for (const el of L) { hold(el); try { shell(game, el); } catch (e) {} } if (L.length && P.need && !asked) { asked = 1; P.need(FILES).then(() => { asked = 0; ready = 1; St.start(null); }, e => { asked = 0; for (const el of document.querySelectorAll(".stage")) show(el); broken(e); }); } return; }
  for (const el of all) { if (el.dataset.run || el.clientWidth < 8 || P.folded(el)) continue; el.dataset.run = "1"; try { open(game, el); } catch (e) { broken(e, el); return; } }
  for (const id of [...mem.keys()]) if (!all.some(e => e.dataset.st === id) && !(game.pending && game.pending.id === id)) mem.delete(id);
  go();
};
let asked = 0;
const waits = el => { const p = el.closest(".pop,.page,details") || document; return [...p.querySelectorAll(".st-after")]; }, show = el => { for (const q of waits(el)) q.classList.remove("wait"); }, hold = el => { if (motion && !el.dataset.live && el.dataset.auto) for (const q of waits(el)) q.classList.add("wait"); };
/* the ground, painted a little at a time while the pieces already stand on its plain colour, and kept: the next round, and the next look, have it at once */
const grounds = new Map(), side = (k, mm) => `<div class="st-side ${k}">${crest(mm, k)}<div><b>${esc(String(mm.n).replace(/['’]s (host|army|men|knights|levies)$/, ""))}</b><span class="st-n"></span><i class="st-men"><u></u></i></div></div>`;
const lay = m => { const c = m.cv[0], g = grounds.get(m.key); if (!g || !g.c) return; c.getContext("2d").drawImage(g.c, 0, 0, c.width, c.height); m.laid = 1; m.fine = !g.job; c.classList.add("on"); };
const paintGround = (m, ms) => { const g = grounds.get(m.key); if (!g || m.fine) return; if (g.c && (!g.job || !m.laid)) return lay(m); const t0 = performance.now(); do { const q = g.job.next(); if (q.done) { g.c = q.value; g.job = g.next; g.next = null; return lay(m); } } while (performance.now() - t0 < ms); };
const bar = (live, P) => live && !P.T.length ? "" : motion ? `<div class="st-bar"><button class="btn st-b" data-a="stplay" aria-label="Pause"></button><button class="btn st-b" data-a="stspeed" aria-label="How fast: ${speed} times">${speed}×</button><button class="btn st-b" data-a="stskip" aria-label="Skip to the end">${ic("M5 5l8 7-8 7zM18 5v14")}</button></div>` : live || !P.res ? "" : `<div class="st-bar" role="group" aria-label="Three moments of it">${["Before", "The fighting", "After"].map((n, i) => `<button class="btn st-b st-still" data-a="ststill" data-n="${i}" aria-pressed="${i === 2}">${n}</button>`).join("")}</div>`;
// until the table's files are here (a moment, once): who's fighting, how many, and bare ground
function shell(s, el) {
  const live = el.dataset.live, r = live ? s.pending : (s.battles || []).find(b => b.id === el.dataset.st); if (!r || !r.start || el.firstChild && el.querySelector(".st-top") || el.clientWidth < 8) return; const M = G.BLM.cmdOf(r, s), D = F.film(r, { live, s }), [a, b] = D.start, most = Math.max(1, a, b), about = live && r.phase === "setup" && !r.known;
  el.classList.toggle("quiet", !!live && r.phase === "setup"); el.innerHTML = `<div class="st-top">${side("you", M.you)}${side("them", M.them)}</div><div class="st-pic"></div><p class="st-cap"></p>`; [["you", D.you.length ? a : 0], ["them", b]].forEach(([k, v]) => { el.querySelector(`.${k} .st-n`).textContent = k === "you" && !D.you.length ? "the dead" : `${about && k === "them" ? "about " : ""}${fmt(v)}${k === "them" && (D.gloam || D.under) ? "" : " men"}`; el.querySelector(`.${k} .st-men u`).style.width = `${(100 * v / most).toFixed(1)}%`; });
}
function open(s, el) {
  const id = el.dataset.st, live = el.dataset.live, r = live ? s.pending : (s.battles || []).find(b => b.id === id), T = G.BLT; if (!r || live && r.type !== "battle") return false; const D = F.film(r, { live, s }), was = mem.get(id), kind = live || was && was.live && !was.over ? (was && was.kind) || R.kind({ ...D, res: null }) : was && was.kind || R.kind(D);
  const mine = Array.isArray(r.you) ? r.you : (r.you.units || []).filter(u => !u.hero);   // a battle being fought, or the record of one
  if (live) D.lts = mine.flatMap((u, i) => { const c = !u.ally && (s.companies || []).find(c => c.id === u.co); return c ? (c.lts || []).filter(k => k && k.name && !(B.hurt && B.hurt(s, k))).slice(0, 1).map(k => ({ r: "lt", n: k.name, id: k.id, u: i })) : []; });   // who rides with each company today. An old battle shows only whom its record names
  let m = was; if (!m) mem.set(id, m = { t: 0, live: !!live, kind }); const old = m.pl, seen0 = old && old.live && !m.over ? (old.pw || []).filter(q => q.next && m.t > q.t + 0.4).map(q => q.k) : []; if (seen0.length) m.shown = (m.shown || []).concat(seen0);   // a power you've already watched isn't called down twice
  const pl = T.plan(D, { kind, feint: live && r.theirFeint === "shown" && r.round === 2, was: live || !m.over ? m.shown : null }), g0 = F.stage(s, r, G.BLA && G.BLA.colour ? G.BLA.colour(s) : () => "#8d8579", { live, film: D }), wx = F.weather(g0, D.sd), M = G.BLM.cmdOf(r, s), px = Math.min(P.level() === 1 ? 1.5 : 3, G.devicePixelRatio || 1) * el.clientWidth / T.W;
  const g = { t: g0.t, p: g0.p, se: g0.se, at: g0.at ? g0.at.slice(0, 2) : null, ...(g0.dark ? { dark: 1 } : {}), ...(g0.wall ? { wall: g0.wall } : {}), ...(g0.t === "hills" ? { up: D.att === "you" ? "them" : "you" } : {}), ...(D.gloam ? { gl: 1 } : {}), ...(P.level() === 0 ? { plain: 1 } : {}), ...(wx ? { wx } : {}) };
  if (seen0.length && !(pl.pw || []).some(q => q.next)) m.t = Math.min(m.t, pl.T.length > 1 ? pl.T[pl.T.length - 2] : pl.form); Object.assign(m, { you: M.you, them: M.them, X: { r, D, kind, P: pl, live }, pl, el, s, drawn: 0, at: 0, pick: null, pk: "", units: mine, g, laid: 0, fine: 0 }); if (!live) m.over = 1;
  const names = pl.L.map(q => q.e.n), label = `${r.name}. ${pl.caps.map(c => c[1]).join(" ")}${names.length ? ` There: ${names.join(", ")}.` : ""}`;
  el.classList.toggle("quiet", !!live && !pl.T.length && r.phase === "setup"); el.innerHTML = `<div class="st-top">${side("you", M.you)}${side("them", M.them)}</div><div class="st-pic" role="img" aria-label="${esc(label)}"><canvas class="st-gr"></canvas><canvas></canvas><canvas></canvas><span class="st-scale"><i style="background:${pl.col.you}"></i>${pl.per === 1 ? "1 man" : `${fmt(pl.per)} men`}</span><div class="st-plq" hidden></div></div><p class="st-cap" aria-live="${live || el.dataset.auto ? "polite" : "off"}"></p>${bar(live, pl)}`;
  m.cv = [...el.querySelectorAll(".st-pic>canvas")]; m.rr = px; for (const c of m.cv) { c.width = Math.round(T.W * px); c.height = Math.round(T.H * px); } el.querySelector(".st-pic").style.background = T.base(g); m.key = JSON.stringify([g, Math.round(px * 100)]); if (!grounds.has(m.key)) { for (const [k, q] of grounds) if (grounds.size > 2 && ![...mem.values()].some(z => z.key === k && z.el && z.el.isConnected)) grounds.delete(k); grounds.set(m.key, g.plain ? { job: T.paint(g, px) } : { job: T.paint(g, px, 0.42), next: T.paint(g, px) }); } lay(m); m.E = T.env(pl, px, g); m.Q = null; if (!was) soft = Math.min(1, soft / 0.74); m.qs = 0;
  const from = pl.T.length > 1 ? pl.T[pl.T.length - 2] : 0, t0 = m.t; if (!motion) m.t = pl.dur; else if (live) m.t = clamp(m.t, pl.T.length ? from : pl.dur * 0.9, pl.dur); else if (m.live && !m.seen) m.t = clamp(m.t, from, pl.dur); else if (el.dataset.auto && !m.seen) m.t = m.t || 0; else m.t = pl.dur;
  if (live && motion && old && !old.D.res && (old.D.tY !== D.tY || old.D.tT !== D.tT || old.D.open !== D.open)) T.move(pl, old, t0);   // v7.6.1: they walk from one formation to the other. It waits for you to be looking
  m.play = motion && m.t < pl.dur - 0.01; m.t0 = performance.now(); if (m.play) for (const q of waits(el)) q.classList.add("wait"); else { show(el); m.seen = !live; } words(m); return true;
}
function step(m, now, dt) {
  if (!m.fine) { const run = m.play && m.drawn; if (!run || !m.laid || m.lagN > 9 && m.lag < 18) paintGround(m, !run ? 26 : m.laid ? 3 : 6);   /* a slow phone keeps the soft ground until the film stops */ if (m.play && !m.laid && now - m.t0 < 1400) { if (!m.drawn) frame(m); return; } } if (m.play) { m.t += dt * speed; if (m.t >= m.pl.dur) { m.t = m.pl.dur; end(m); } } const mo = m.pl.mo; if (mo) { mo.t += dt / 1.5; if (mo.t >= 1) { m.pl.mo = null; m.drawn = 0; } } if (!m.play && !mo && m.drawn) return; frame(m); words(m);
}
// a phone that can't keep up gets the pieces a little less sharp while they move, before it gets them late. Held still they're as sharp as ever, and so are the ground, the names and the numbers always
let soft = 1; const want = m => m.play || m.pl.mo ? soft : 1;
function soften(m) { const c = m.cv[2], r = Math.max(Math.min(1.15, m.rr), m.rr * want(m)); m.qs = want(m); if (!m.Q || m.Q.r !== r) { c.width = Math.round(G.BLT.W * r); c.height = Math.round(G.BLT.H * r); m.Q = G.BLT.env(m.pl, r, m.g); } m.lag = 0; m.lagN = -6; }
const pace = (m, ms) => { if (!m.play || !m.laid || ms > 400 || ++m.lagN < 0) return; m.lag = m.lagN ? m.lag + (ms - m.lag) * 0.12 : ms; if (m.lagN > 9 && m.lag > 20.5 && m.Q.r > 1.16) soft = Math.max(0.35, m.Q.r / m.rr * clamp(Math.sqrt(15 / m.lag), 0.45, 0.8)); };
function frame(m) { if (m.qs !== want(m)) soften(m); const T = G.BLT, P = m.pl, [, mk, tl] = m.cv; let q = m.pick; const z = !q && m.play ? (P.mom || []).find(z => m.t >= z.t && m.t < z.t + z.d) : null; T.marks(mk.getContext("2d"), P, m.t, m.E); const w = q ? T.who(P, q.id, m.t) : null; T.draw(tl.getContext("2d"), P, m.t, m.Q, { on: w ? w.on : null, c: m.t, still: !motion }); m.drawn = 1; m.el.classList.add("on"); plaque(m, w, z); }
// one name plaque at a time: whoever you tapped, or the moment as it happens
function plaque(m, w, z) {
  const T = G.BLT, P = m.pl, el = m.el.querySelector(".st-plq"), key = w ? `p${m.pick.id}` : z ? `m${z.t}` : ""; if (!key) { if (m.pk) { el.hidden = true; m.pk = ""; } return; } const men = n => n === 1 ? "1 man" : `${fmt(n)} men`; let big, sub = "", low = "", C = null;
  if (w) { const e = w.z && w.z.e, u = w.mine && w.unit != null ? m.units[w.unit] : null, k = w.z && w.z.k, un = B._.C.UNITS[w.b.ty] || {}, kind = w.b.risen ? { sk: "Skeletons", gh: "Ghouls", dk: "Death knights", be: "Creatures" }[w.b.ty] || "The dead" : un.plural ? un.plural.replace(/^./, c => c.toUpperCase()) : "Soldiers", co = u && u.name ? u.name.replace(/^the /, "The ") : "", role = { you: (B.titleName && m.X.live ? B.titleName(m.s) : m.X.D.crown ? "Wears the crown" : "Leads them"), pillar: e && e.first ? "First Pillar" : "Pillar", cap: e && e.al ? `Of ${e.al}` : e && e.lead ? "Commander" : "Captain", lt: "Lieutenant", dead: "Leads your dead", foe: e && e.r === "champ" && !e.lead ? "Their champion" : "Leads them" }[k];
    big = e ? e.n : co || (w.b.nm ? w.b.nm : w.b.side === "them" ? `Their ${kind.toLowerCase()}` : kind); sub = e ? [role, w.whole ? "" : (co ? (k === "pillar" ? `with ${co.replace(/^The /, "the ")}` : co) : k === "pillar" ? `with the ${kind.toLowerCase()}` : kind.toLowerCase())].filter((x, i, L) => x && !(i === 0 && L[1] && role && /^Of /.test(role) && L[1].startsWith(role.slice(3)))).join(" · ") : co || w.b.nm ? kind : ""; low = [w.hide || w.men == null ? "" : men(w.men), w.hold].filter(Boolean).join(" · "); C = w.z; }
  else { big = z.big; sub = z.sub; C = P.L.find(q => q.b === z.id && q.k !== "lt") || null; }
  if (m.pk !== key) { m.pk = key; el.className = `st-plq${w ? "" : " say"}${(w ? w.b.side : (P.B[z.id] || {}).side) === "them" ? " them" : ""}`; el.innerHTML = `${C ? `<canvas width="132" height="150"></canvas>` : ""}<div><b>${esc(big)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}${w ? `<span class="lo">${esc(low)}</span>` : ""}</div>`; const c = el.querySelector("canvas"); if (c) { const x = c.getContext("2d"); x.scale(3, 3); x.translate(22, 28); T.crest(x, C, 17, 1); } el.hidden = false; const k = m.el.clientWidth / T.W, id = w ? m.pick.id : z.id, at = P.B[id] ? T.at(P, P.B[id], m.t) : null, pos = T.room(P, m.t, el.offsetWidth / k, el.offsetHeight / k, at, w ? w.on : id != null ? [id] : [], w ? 0 : z.t + z.d); el.style.left = `${pos.x * k}px`; el.style.top = `${pos.y * k}px`; }
  else if (w) { const lo = el.querySelector(".lo"); if (lo && lo.textContent !== low) lo.textContent = low; }
}
/* ================= the clock ================= */
const go = () => { if (!raf && [...mem.values()].some(m => m.el && m.el.isConnected)) raf = G.requestAnimationFrame(tick); };
const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < (G.innerHeight || 800) && r.width > 0; };
function tick(now) {
  raf = 0; let more = 0; if (document.visibilityState === "hidden") { for (const m of mem.values()) m.at = 0; return; }
  for (const m of [...mem.values()]) { const el = m.el; if (!el || !el.isConnected) continue; more = more || m.play || !m.fine || m.pl.mo ? 1 : 0; if (!seen(el)) { m.at = 0; more = 1; continue; } const dt = m.at ? Math.min(0.1, (now - m.at) / 1000) : 0; if (m.at) pace(m, now - m.at); m.at = now; try { step(m, now, dt); } catch (e) { end(m); mem.clear(); broken(e); return; } if (!m.drawn || m.play || m.pl.mo || !m.laid) more = 1; else m.at = 0; }
  if (more) raf = G.requestAnimationFrame(tick);
}
function words(m) {
  const now = performance.now(); if (m.play && m.saidAt && now - m.saidAt < 90 && m.saidOn === m.el) return; m.saidAt = now; m.saidOn = m.el;   // ten times a second is as fast as anybody reads
  const el = m.el, q = s => el.querySelector(s), t = m.t, cap = R.cap(m.pl, t), [a, b] = R.count(m.pl, t), [A, Z] = m.X.D.start, set = (e, v) => { if (e && e.textContent !== v) e.textContent = v; }, open = m.X.live && m.X.r.phase === "setup" && !m.X.r.known; set(q(".st-cap"), cap);
  set(q(".you .st-n"), m.X.D.you.length ? `${fmt(a)} men` : "the dead"); set(q(".them .st-n"), `${open ? "about " : ""}${fmt(b)}${m.X.D.gloam || m.X.D.under ? "" : " men"}`); const men = m.X.D.you.length, most = Math.max(1, men ? A : 0, Z);   // v7.0.0 (Renzio, 24 Dec 2026): one ruler for both, as long as the bigger army was at the start
  for (const [k, v] of [["you", a / most], ["them", b / most]]) { const u = q(`.${k} .st-men u`); if (!u) continue; u.style.width = `${(100 * Math.min(1, v)).toFixed(1)}%`; if (k === "you" && !men) u.parentNode.style.visibility = "hidden"; }
  const pb = q('[data-a="stplay"]'); if (pb) { const done = m.t >= m.pl.dur - 0.01, now = m.play ? "Pause" : done ? "Again" : "Play"; if (pb.dataset.n !== now) { pb.dataset.n = now; pb.setAttribute("aria-label", now === "Again" ? "Watch it again" : now); pb.innerHTML = ICON[now]; } const sk = q('[data-a="stskip"]'); if (sk) sk.style.visibility = done ? "hidden" : ""; }
}
const end = m => { m.play = false; m.drawn = 0; m.t = m.pl.dur; if (!m.X.live) m.seen = 1; show(m.el); };
/* ================= who's that? ================= the nearest piece to your thumb. Tap it again, or anywhere there's nobody, and it's put away */
const pick = ev => {
  const c0 = ev.target && ev.target.closest && ev.target.closest(".st-pic"); if (!c0) return; const m = at(c0); if (!m || !m.cv) return; const b = m.cv[2].getBoundingClientRect(), T = G.BLT, id = T.pick(m.pl, m.t, (ev.clientX - b.left) / b.width * T.W, (ev.clientY - b.top) / b.height * T.H); if (id == null && !m.pick) return;
  m.pick = id == null || m.pick && m.pick.id === id ? null : { id }; m.drawn = 0; if (m.pick) m.pk = ""; go();
};
/* ================= the buttons ================= */
const at = el => { const box = el.closest(".stage"); return box && mem.get(box.dataset.st); };
St.tap = (a, el) => {
  const m = at(el); if (!m) return; m.el = el.closest(".stage"); if (a === "stspeed") { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % 3]; try { localStorage.setItem(KEY, String(speed)); } catch (e) {} document.querySelectorAll('[data-a="stspeed"]').forEach(b => { b.textContent = `${speed}×`; b.setAttribute("aria-label", `How fast: ${speed} times`); }); return; }
  if (a === "ststill") { m.t = R.stills(m.pl)[+el.dataset.n]; m.drawn = 0; m.pick = null; for (const b of m.el.querySelectorAll(".st-still")) b.setAttribute("aria-pressed", b === el); } else if (a === "stskip") { end(m); m.drawn = 0; } else if (m.play) { m.play = false; } else { if (m.t >= m.pl.dur - 0.01) { m.t = 0; m.shown = null; if ((m.pl.pw || []).some(q => q.was)) { m.pl = G.BLT.plan(m.X.D, { kind: m.kind }); m.E = G.BLT.env(m.pl, m.rr, m.g); m.Q = null; m.qs = 0; } } m.play = true; m.at = 0; m.t0 = 0; } words(m); go();
};
St.state = id => mem.get(id);
if (typeof document !== "undefined") { document.addEventListener("click", pick); document.addEventListener("toggle", e => { if (e.target && e.target.querySelector && e.target.querySelector(".stage:not([data-run])")) St.start(null); }, true); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { for (const m of mem.values()) m.drawn = 0; go(); } }); }
})(window);
