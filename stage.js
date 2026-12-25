/* v7.0.0: the stage. A battle on the page: the ground it's fought on, the film (film.js) painted over it (art-field.js), who leads each side and
   how many still stand, one line of words, and pause, speed, again and skip.
   While the battle is being fought the film runs to the last order given and holds there, men still at it, until the next one. An order given
   early is never a wait: the picture jumps on. Nothing here touches the game: watch it, skip it or never look, the battle is the same battle.
   Simple pictures: the old drawn replay. Motion off: three stills, before, the worst of it, and how it ended. */
(function (G) {
"use strict";
const { esc, fmt } = G.BLX || { esc: x => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), fmt: n => Math.round(n).toLocaleString("en-US") };
const P = G.BLP.P, F = G.BLF, R = G.BLR, B = G.BL, St = G.BLS = {}, FILES = ["art-seats.js", "art-land.js", "art-ground.js", "art-field.js", "art-men.js", "art-army.js", "art-coats.js", "art-powers.js"], KEY = "bl-rpspeed", SPEEDS = [1, 2, 4], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let speed = (() => { try { const v = +localStorage.getItem(KEY); return SPEEDS.includes(v) ? v : 1; } catch (e) { return 1; } })(), raf = 0, ready = 0, motion = true, game = null;
const mem = new Map();   // battle id → where its film has got to
St.on = () => P.level() > 0 && !(P.kinds.ground.bad > 2) && !St.bad;
St.speed = () => speed;
const has = r => !!(r && r.start && r.rounds && r.rounds.length && (r.you[0] ? r.you[0].m0 != null : r.dead));
St.can = r => St.on() && has(r);
// an empty box until it's on the screen: forty battles in the Chronicle cost nothing until you open one
St.box = (r, o = {}) => `<div class="stage${o.live ? " live" : ""}" data-st="${esc(r.id)}"${o.live ? ' data-live="1"' : ""}${o.auto ? ' data-auto="1"' : ""}><div class="st-pic"></div></div>`;
const ic = d => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`, ICON = { Pause: ic("M8 5v14M16 5v14"), Play: ic("M8 5l11 7-11 7z"), Again: ic("M5 12a7 7 0 1 0 2.6-5.4M5 4v4.5h4.5") };
const crest = (m, side) => G.BLM && G.BLM.medal ? `<svg viewBox="-23 -29 46 52" class="st-crest" aria-hidden="true">${G.BLM.medal(m, side, side === "you" ? "#4678ae" : "#ad3547", 0)}</svg>` : "";
const script = (s, el) => {
  const id = el.dataset.st, live = el.dataset.live, r = live ? s.pending : (s.battles || []).find(b => b.id === id); if (!r || live && r.type !== "battle") return null; const D = F.film(r, { live, s }), was = mem.get(id);
  const kind = live || was && was.live && !was.over ? (was && was.kind) || R.kind({ ...D, res: null }) : was && was.kind || R.kind(D); return { r, D, kind, P: R.plan(D, { kind, feint: live && r.theirFeint === "shown" && r.round === 2 }), live };
};
/* ================= putting it on the page: after every render, and when a fold opens ================= */
St.start = (s, mo) => {
  if (s) game = s; if (mo != null) motion = mo && !(G.matchMedia && G.matchMedia("(prefers-reduced-motion:reduce)").matches); if (!game || !St.on()) return; const all = [...document.querySelectorAll(".stage")]; let made = 0;
  for (const el of all) { if (el.dataset.run || el.clientWidth < 8 || P.folded(el)) continue; el.dataset.run = "1"; try { if (open(game, el)) made = 1; } catch (e) { St.bad = 1; console.error("Stage:", e); el.innerHTML = ""; show(el); } }
  for (const [id, m] of mem) if (!all.some(e => e.dataset.st === id) && !(game.pending && game.pending.id === id)) { let on = 0; for (const e of all) on |= e.dataset.st === id; if (!on) { if (m.E) R.free(m.E); mem.delete(id); } }   // left before its art had arrived: nothing to put away
  if (made && s == null) P.mount(); go();
};
const waits = el => { const p = el.closest(".pop,.page,details") || document; return [...p.querySelectorAll(".st-after")]; }, show = el => { for (const q of waits(el)) q.classList.remove("wait"); };
function open(s, el) {
  const X = script(s, el); if (!X) return false; const id = el.dataset.st, W = el.clientWidth, live = X.live, g = F.stage(s, X.r, G.BLA && G.BLA.colour ? G.BLA.colour(s) : () => "#8d8579", { live, film: X.D }), wx = F.weather(g, X.D.sd), M = G.BLM.cmdOf(X.r, s), place = B._.C.PLACES[X.r.place], pn = place ? place.name.replace(/^The /, "the ") : "the field";
  let m = mem.get(id); if (!m) mem.set(id, m = { t: 0, live: !!live, kind: X.kind }); const old = m.pl, seen0 = old && old.live && !m.over && (old.pw || []).filter(q => q.next && m.t > q.t + 0.4); if (seen0 && seen0.length) m.shown = (m.shown || []).concat(seen0.map(q => q.k)); const was = m.shown || []; for (const q of X.P.pw || []) if (was.includes(q.k) && (live || !m.over) && !q.next) q.was = q.d * 0.7; if (seen0 && seen0.length && !(X.P.pw || []).some(q => q.next)) m.t = Math.min(m.t, X.P.T.length > 1 ? X.P.T[X.P.T.length - 2] : X.P.form); m.X = X; m.pl = X.P; m.el = el; m.lite = m.lite || (P.level() === 1 ? 1 : 0); if (!live) m.over = 1; if (m.E) { m.E.st = 1e9; } m.g = g; m.wx = wx; m.drawn = 0; m.at = 0;
  const px = Math.round(Math.min(600, W * 1.35)), names = R.leaders ? R.leaders(X.P).map(q => q.e.n) : [], label = `${X.r.name}. ${X.P.caps.map(c => c[1]).join(" ")}${names.length ? ` There: ${names.join(", ")}.` : ""}`, slot = (k, f) => P.slot(k, f, { w: 3, h: 2, cls: "st-g", px }), still = !motion && !live && X.P.T.length, side = (k, mm) => `<div class="st-side ${k}">${crest(mm, k)}<div><b>${esc(String(mm.n).replace(/['’]s (host|army|men|knights|levies)$/, ""))}</b><span class="st-n"></span><i class="st-men"><u></u></i></div></div>`;
  el.classList.toggle("quiet", !!live && !X.P.T.length && X.r.phase === "setup"); el.innerHTML = `<div class="st-pic${still ? " three" : ""}" role="img" aria-label="${esc(label)}">${slot("ground", g)}${X.D.walls ? slot("wall", { t: g.t, p: g.p, se: g.se, h: {}, at: g.at, id: g.id, wall: g.wall, ...(g.dark ? { dark: 1 } : {}) }) : ""}${(still ? [0, 1, 2] : [0]).map(() => "<canvas></canvas>").join("")}</div>${side("you", M.you)}${side("them", M.them)}
    <p class="st-cap" aria-live="${live || el.dataset.auto ? "polite" : "off"}"></p>${motion && !(live && !X.P.T.length) ? `<div class="st-bar"><button class="btn st-b" data-a="stplay" aria-label="Pause"></button><button class="btn st-b" data-a="stspeed" aria-label="How fast: ${speed} times">${speed}×</button><button class="btn st-b" data-a="stskip" aria-label="Skip to the end">${ic("M5 5l8 7-8 7zM18 5v14")}</button></div>` : ""}`;
  m.cv = [...el.querySelectorAll(".st-pic>canvas")]; const r = Math.min(P.level() === 1 ? 1 : 2, G.devicePixelRatio || 1); for (const c of m.cv) { c.width = Math.round((c.clientWidth || W) * r); c.height = Math.round(c.width * 2 / 3); }
  const from = X.P.T.length > 1 && !X.P.res ? X.P.T[X.P.T.length - 2] : X.P.res && X.P.T.length > 1 ? X.P.T[X.P.T.length - 2] : 0;
  const old2 = live && motion && old && old.live && !old.D.res && R.army && m.E ? [old, m.t] : null; if (!motion) m.t = X.P.dur; else if (live) m.t = clamp(m.t, X.P.T.length ? from : X.P.dur * 0.9, X.P.dur); else if (m.live && !m.seen) m.t = clamp(m.t, from, X.P.dur); else if (el.dataset.auto && !m.seen) m.t = m.t || 0; else m.t = X.P.dur;
  if (old2 && (old.D.tY !== X.D.tY || old.D.tT !== X.D.tT || old.D.open !== X.D.open)) try { R.army.clothe(X.P, m.E); R.army.move(old2[0], X.P, old2[1], m.t); } catch (e) { X.P.mo = null; }   // v7.6.1: they walk from one formation to the other. It waits for you to be looking
  m.play = motion && m.t < X.P.dur - 0.01; m.t0 = performance.now(); if (m.play) for (const q of waits(el)) q.classList.add("wait"); else { show(el); m.seen = !live; }
  if (!ready && P.need) P.need(FILES).then(() => { ready = 1; go(); }, () => { St.bad = 1; if (G.__BL_UI && G.__BL_UI.render) G.__BL_UI.render(); }); words(m); return true;
}
/* ================= the clock ================= */
const go = () => { if (!raf && [...mem.values()].some(m => m.el && m.el.isConnected)) raf = G.requestAnimationFrame(tick); };
const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < (G.innerHeight || 800) && r.width > 0; };
function tick(now) {
  raf = 0; let more = 0; if (document.visibilityState === "hidden") { for (const m of mem.values()) m.at = 0; return; }
  for (const m of mem.values()) {
    const el = m.el; if (!el || !el.isConnected) continue; more = 1; const dt = m.at ? Math.min(0.1, (now - m.at) / 1000) : 0; m.at = now; if (!seen(el)) continue;
    if (!ready) { if (now - m.t0 > 6000 && m.play) end(m); continue; }
    const pics = el.querySelectorAll(".st-g>canvas"), bg = pics[0] || null, wall = m.X.D.walls ? el.querySelector(".st-g+.st-g>canvas") : null, painted = bg && (!m.X.D.walls || wall); if (m.E) m.E.slim = m.lite; const set = warm(m, m.play && m.t > 0 ? m.lite ? 1 : 3 : painted ? 13 : 6); if (m.play && !m.gauged && m.E && m.E.wn > 24) { const w = m.E.wt / m.E.wn / Math.max(1, (m.E.sheet ? m.E.sheet.px : 0) / 48); m.gauged = 1;   // (a dozen big men take longer each, and are no trouble)
       if (w > 1.2 && !m.lite) { m.lite = w > 3 ? 2 : 1; m.E.slim = m.lite; smaller(m); } }   // how long each soldier takes to paint says what this phone can do, before the first step is taken
    if (m.play && (!painted || !set) && now - m.t0 < 2600) { if (!m.drawn && set) frame(m, null, null); continue; }   // the ground first, but it's never a long wait
    if (m.play) { m.t += dt * speed; if (m.t >= m.pl.dur) { m.t = m.pl.dur; end(m); } }
    const mo = m.pl.mo; if (mo) { mo.t += dt / 1.8; if (mo.t >= 1) m.pl.mo = null; else mo.k = mo.t * mo.t * (3 - 2 * mo.t); } const idle = !m.play; m.c = (m.c || 0) + (m.play ? dt * speed : motion && m.X.live && !m.hold ? dt : 0); if (idle && m.drawn === bg && m.dw === wall && !(motion && m.X.live && !m.hold)) continue; if (idle && m.X.live && !mo && now - (m.fr || 0) < 45) continue;   // held: a slower beat is enough
    const gap = now - (m.fr || now); m.fr = now; frame(m, bg, wall); if (m.play) pace(m, gap); words(m);
  }
  if (more) raf = G.requestAnimationFrame(tick);
}
// a phone that can't keep up gets fewer small things, then a smaller picture. It says nothing about it
const smaller = m => { for (const c of m.cv) if (c.width > c.clientWidth && c.clientWidth) { c.width = c.clientWidth; c.height = Math.round(c.width * 2 / 3); } };
const pace = (m, gap) => { if (gap <= 0 || gap > 400) return; m.sl = (m.sl || 0) * 0.92 + gap * 0.08; if (m.sl > 38 && (m.fn = (m.fn || 0) + 1) > 16) { m.fn = -20; if (!m.lite) m.lite = 1; else if (m.cv.some(c => c.width > c.clientWidth)) smaller(m); else if (m.lite < 2) m.lite = 2; else if (m.lite < 3 && m.sl > 62) m.lite = 3; } };
function frame(m, bg, wall) {
  if (!m.E) m.E = R.env(m.X.D, m.g, m.wx); const E = m.E; if (E.bg !== bg) E.st = 1e9; E.bg = bg; E.wall = wall; const T = m.cv.length === 3 ? R.stills(m.pl) : [m.t], still = !motion;
  try { m.cv.forEach((c, i) => { const x = c.getContext("2d"); E.pick = m.pick && m.pick.i === i ? m.pick : null; if (m.cv.length === 3) E.st = 1e9; R.draw(x, c.width, c.height, m.pl, T[i], E, { c: motion ? m.c || m.t : T[i], lite: m.lite, still, blocks: m.lite > 2 }); c.hits = E.hits || []; c.flags = (E.flagsAt || []).filter(f => !f.far && !f.risen); c.M = E.M; if (m.pick && m.pick.i === i && R.army) { const h = c.hits.find(h => h.e.n === m.pick.n); const f = !h && m.pick.f != null && c.flags.find(f => f.b === m.pick.f && f.big === m.pick.big); if (f) R.army.label(x, E.M, { ...whose(f, m), e: {}, side: f.side, x: f.x + f.w / 2, y: f.top + f.h, h: f.h, cw: c.clientWidth || 390 }, c.width); if (h) R.army.label(x, E.M, { ...h, ...who(h, m), cw: c.clientWidth || 390 }, c.width); } E.pick = null; }); m.drawn = bg; m.dw = wall; m.el.classList.add("on"); } catch (e) { St.bad = 1; console.error("Stage:", e); end(m); if (G.__BL_UI && G.__BL_UI.render) G.__BL_UI.render(); }
}
function words(m) {
  const el = m.el, q = s => el.querySelector(s), t = m.t, cap = R.cap(m.pl, t), [a, b] = R.count(m.pl, t), [A, Z] = m.X.D.start, set = (e, v) => { if (e && e.textContent !== v) e.textContent = v; }, open = m.X.live && m.X.r.phase === "setup" && !m.X.r.known; set(q(".st-cap"), cap);
  set(q(".you .st-n"), m.X.D.you.length ? `${fmt(a)} men` : "the dead"); set(q(".them .st-n"), `${open ? "about " : ""}${fmt(b)}${m.X.D.gloam || m.X.D.under ? "" : " men"}`); const men = m.X.D.you.length, most = Math.max(1, men ? A : 0, Z);   // v7.0.0 (Renzio, 24 Dec 2026): one ruler for both, as long as the bigger army was at the start
  for (const [k, v] of [["you", a / most], ["them", b / most]]) { const u = q(`.${k} .st-men u`); if (!u) continue; u.style.width = `${(100 * Math.min(1, v)).toFixed(1)}%`; if (k === "you" && !men) u.parentNode.style.visibility = "hidden"; }
  const pb = q('[data-a="stplay"]'); if (pb) { const done = m.t >= m.pl.dur - 0.01, now = m.play ? "Pause" : done ? "Again" : "Play"; if (pb.dataset.n !== now) { pb.dataset.n = now; pb.setAttribute("aria-label", now === "Again" ? "Watch it again" : now); pb.innerHTML = ICON[now]; } const sk = q('[data-a="stskip"]'); if (sk) sk.style.visibility = done ? "hidden" : ""; }
}
// the soldiers are painted while the ground is: a few milliseconds a frame, once for the whole battle
const warm = (m, ms) => { const A = R.army; if (!A || m.lite > 2) return true; if (!m.E) m.E = R.env(m.X.D, m.g, m.wx); try { return A.warm(m.pl, m.E, m.cv[0].width / 1200, ms); } catch (e) { console.error("Stage:", e); m.lite = 3; return true; } };
const end = m => { m.play = false; m.hold = 0; m.drawn = 0; m.t = m.pl.dur; if (!m.X.live) m.seen = 1; show(m.el); };
/* ================= who's that? Tap somebody with a ring round them ================= */
const who = (h, m) => { const e = h.e, w = e.w && e.w[2] ? `${e.w[2]}${e.w[1] === 2 && !/blade|sword|axe|hammer|spear|star|falchion/i.test(e.w[2]) ? `, ${e.w[0].replace(/^(one|two)-handed /, "").replace(/ and shield$/, "")}` : ""}` : "", gone = h.out === "fell" ? "falls here" : h.out ? "badly wounded" : "", r = h.side === "them" ? e.r === "champ" ? e.lead ? "Leads them" : "Their champion" : "Leads them" : { you: "You", spouse: "Rides with your reserve", pillar: e.first ? "First Pillar" : "One of your Pillars", dk: "Leads your dead", cap: "One of your captains", cmd: e.lead ? "Leads your men" : "Rides with your army" }[e.r] || ""; return { n: e.n, sub: [r, gone || w].filter(Boolean).join(" · ") }; };
St.who = who;
// whose banner that is, from what the record has
const whose = (f, m) => { const b = m.pl.B.find(b => b.id === f.b) || {}, D = m.X.D; return f.side === "them" ? { n: D.arms.of || D.names.them, sub: D.arms.them || D.arms.of ? "Their banner" : "No arms of their own" } : f.lv ? { n: b.nm || "Your ally", sub: "Came to fight for you" } : { n: "Your banner", sub: b.own && !f.big ? "This company has a standard of its own" : "" }; };
St.whose = whose;
const pick = ev => {
  const c0 = ev.target && ev.target.closest && ev.target.closest(".st-pic"); if (!c0) return; const m = at(c0); if (!m || !m.cv) return; let best = null; m.cv.forEach((c, i) => { const b = c.getBoundingClientRect(); if (!c.M || !b.width || ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom) return; const k = c.width / b.width, X = ((ev.clientX - b.left) * k - c.M[1]) / c.M[0], Y = ((ev.clientY - b.top) * k - c.M[2]) / c.M[0], reach = 24 * k / c.M[0]; for (const h of c.hits || []) { const d = Math.hypot((X - h.x) * 1.1, Math.max(0, Math.abs(Y - h.y) - h.h * 0.4)); if (d < Math.max(reach, h.r * 0.8) && (!best || d < best.d)) best = { d, n: h.e.n, i }; } if (!best) for (const f of c.flags || []) if (X > f.x - 4 && X < f.x + f.w + 4 && Y > f.top - 4 && Y < f.top + f.h + 6) best = { d: 0, n: `banner ${f.b}${f.big}`, f: f.b, big: f.big, i }; });
  if (!best && !m.pick) return; m.pick = best && !(m.pick && m.pick.n === best.n) ? best : null; m.drawn = 0; clearTimeout(m.pt); if (m.pick) m.pt = setTimeout(() => { m.pick = null; m.drawn = 0; go(); }, 5000); go();
};
/* ================= the buttons ================= */
const at = el => { const box = el.closest(".stage"); return box && mem.get(box.dataset.st); };
St.tap = (a, el) => {
  const m = at(el); if (!m) return; m.el = el.closest(".stage"); if (a === "stspeed") { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % 3]; try { localStorage.setItem(KEY, String(speed)); } catch (e) {} document.querySelectorAll('[data-a="stspeed"]').forEach(b => { b.textContent = `${speed}×`; b.setAttribute("aria-label", `How fast: ${speed} times`); }); return; }
  if (a === "stskip") { end(m); m.c = (m.c || 0) + 0.01; m.drawn = 0; } else if (m.play) { m.play = false; m.hold = 1; } else { if (m.t >= m.pl.dur - 0.01) { m.t = 0; for (const q of m.pl.pw || []) q.was = 0; if (m.E) m.E.st = 1e9; } m.hold = 0; m.play = true; m.at = 0; m.t0 = 0; } words(m); go();
};
St.state = id => mem.get(id);
if (typeof document !== "undefined") { document.addEventListener("click", pick); document.addEventListener("toggle", e => { if (e.target && e.target.querySelector && e.target.querySelector(".stage:not([data-run])")) St.start(null); }, true); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { for (const m of mem.values()) { m.drawn = 0; if (m.E) m.E.st = 1e9; } go(); } }); }
})(window);
