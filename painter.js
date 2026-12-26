/* v7.0.0: the painter. One service owns every canvas in the game. A page asks for a picture by saying what it's of (plain facts, never the
   save), shows today's drawing or nothing meanwhile, and gets the painting when it's done.
   - It paints a few marks a frame, about ten milliseconds, and gives the phone back. Leave the page and the work stops.
   - Finished pictures are kept (64 MB at most, the least looked-at go first), so a page you come back to has its pictures at once.
   - Settings: Painted, Simple, Automatic. Automatic times itself and steps down on a slow phone: full, then lighter, then today's drawings.
     It remembers that on the phone, not in the save.
   - No canvas, an error, a picture the phone has thrown away: today's drawing is still there underneath.
   The drawing itself is in the art files, fetched only when first needed, and offline from the first load like everything else. */
(function (G) {
"use strict";
const BLP = G.BLP, K = BLP.K, P = BLP.P = {}, MB = 1048576, KEY = "bl-paint";
// kind → { files, limit: ms of work before it counts as slow, group, ratio, seed(facts) }. The art file adds draw(T, facts, W, H, o) with P.art
P.kinds = { weapon: { files: ["art-arms.js", "art-smith.js", "art-legends.js"], limit: 700 }, arms: { files: ["art-arms.js", "art-smith.js", "art-legends.js"], limit: 700 }, pair: { files: ["art-arms.js", "art-smith.js", "art-legends.js"], limit: 900 }, hilt: { files: ["art-arms.js", "art-smith.js", "art-legends.js"], limit: 500 }, steel: { files: ["art-arms.js", "art-smith.js", "art-legends.js", "art-steel.js"], limit: 1600 }, gear: { files: ["art-arms.js", "art-smith.js", "art-legends.js", "art-steel.js"], limit: 500 }, armour: { files: ["art-arms.js", "art-smith.js", "art-legends.js", "art-armour.js"], limit: 1500, flush: 20 }, land: { pace: 2.2, files: ["art-seats.js", "art-land.js"], limit: 1200, group: "map", flush: 20 }, ground: { pace: 1.2, files: ["art-seats.js", "art-land.js", "art-ground.js"], limit: 1500, flush: 8 }, home: { pace: 1.2, files: ["art-arms.js", "art-smith.js", "art-legends.js", "art-seats.js", "art-land.js", "art-ground.js", "art-rooms.js"], limit: 1500, flush: 12 }, rite: { pace: 1.2, files: ["art-arms.js", "art-smith.js", "art-legends.js", "art-seats.js", "art-land.js", "art-ground.js", "art-rooms.js", "art-rites.js"], limit: 1800, flush: 12 }, chest: { files: ["art-arms.js", "art-smith.js", "art-legends.js", "art-seats.js", "art-land.js", "art-ground.js", "art-rooms.js"], limit: 900, flush: 12 } };
P.art = (kind, draw) => { P.kinds[kind].draw = draw; };
P.files = {};   // art file → promise
P.budget = 10; P.keep = 64 * MB; P.keepMap = 40 * MB; P.most = 16e6;
const st = P.stats = { steps: 0, longest: 0, busy: 0, done: 0, ahead: 0, dropped: 0, failed: 0, bytes: 0 };
let mode = "auto", lv = 2, n = 0, slow = 0;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, write = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: P.version, lv, n })); } catch (e) {} };
const able = (() => { let a = null; return () => { if (a == null) try { const c = document.createElement("canvas"); c.width = c.height = 2; const x = c.getContext("2d"); a = !!(x && typeof Path2D !== "undefined" && G.requestAnimationFrame); } catch (e) { a = false; } return a; }; })();
P.start = (m, version) => { P.version = version || ""; const o = read(); if (o.v === P.version && o.lv != null) { lv = o.lv; n = o.n || 0; } P.mode(m); };
P.mode = m => { mode = m || "auto"; if (P.level() === 0) P.clear(); };
P.level = () => mode === "simple" || !able() ? 0 : mode === "painted" ? 2 : lv;   // 2 full, 1 lighter, 0 today's drawings
P.again = () => { lv = 2; n = slow = 0; write(); };

/* ================= asking for a picture ================= */
const asks = new Map();
// facts: plain numbers, words and lists, only what changes the picture. alt: what shows until it's done, and instead of it. label: one sentence for a screen reader; without one it's decoration. px: paint it for this width, however wide it's shown
P.slot = (kind, facts, o = {}) => {
  const alt = o.alt || "", at = P.kinds[kind]; if (!at || at.bad > 2 || P.level() === 0) return alt;
  const key = kind + ":" + K.hash(kind + JSON.stringify(facts)).toString(36) + (o.w && o.h ? `:${o.w}x${o.h}` : ""); asks.set(key, { kind, facts, w: o.w || 1, h: o.h || 1 });
  return `<div class="pnt ${o.cls || ""}" data-p="${key}"${o.px ? ` data-px="${o.px}"` : ""} style="aspect-ratio:${o.w || 1}/${o.h || 1};${o.style || ""}" ${o.label ? `role="img" aria-label="${String(o.label).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")}"` : 'aria-hidden="true"'}><div class="pnt-alt">${alt}</div></div>`;
};

/* ================= finished pictures ================= */
const kept = new Map(), size = c => c.width * c.height * 4;   // key → { c, t, group }. The newest looked at is last
const drop = (k, e) => { kept.delete(k); st.bytes -= size(e.c); e.c.width = e.c.height = 0; };
const trim = () => { for (const [max, g] of [[P.keepMap, "map"], [P.keep, null]]) { let sum = 0; for (const e of kept.values()) if (!g || e.group === g) sum += size(e.c); if (sum > max) for (const [k, e] of [...kept]) { if (sum <= max) break; if ((g && e.group !== g) || e.c.isConnected) continue; sum -= size(e.c); drop(k, e); } } };
const store = (k, c, group) => { if (kept.has(k)) drop(k, kept.get(k)); kept.set(k, { c, group }); st.bytes += size(c); trim(); };
const look = k => { const e = kept.get(k); if (!e) return null; kept.delete(k); kept.set(k, e); return e.c; };
P.clear = () => { stop(); for (const [k, e] of [...kept]) drop(k, e); };
P.kept = () => kept.size;
const blank = P.blank = c => { try { const x = c.getContext("2d"); for (const [a, b] of [[0.5, 0.5], [0.31, 0.6], [0.7, 0.4]]) if (x.getImageData((c.width * a) | 0, (c.height * b) | 0, 1, 1).data[3]) return false; return true; } catch (e) { return false; } };

/* ================= putting pictures on the page ================= */
function place(el, k, c) {
  let q = c; if (c.isConnected && c.parentNode !== el) { q = document.createElement("canvas"); q.width = c.width; q.height = c.height; q.getContext("2d").drawImage(c, 0, 0); }   // the same picture twice on one page
  const was = el.querySelector(":scope>canvas"); if (was === q) return; if (was) was.remove(); q.setAttribute("aria-hidden", "true"); el.appendChild(q); el.dataset.pk = k; el.classList.add("on"); if (P.onPlace) P.onPlace(el, k.split(":")[0]);
}
const queue = []; let job = null, frame = 0;
// a closed fold keeps its size in newer browsers: what's in it isn't on the page all the same
P.folded = el => { for (let d = el.closest("details:not([open])"); d; d = d.parentElement && d.parentElement.closest("details:not([open])")) if (!(d.firstElementChild && d.firstElementChild.contains(el))) return true; return false; };
const wanted = el => P.folded(el) ? null : spec(el.dataset.p, +el.dataset.px || el.clientWidth || 0), spec = (p, wd) => { const A = asks.get(p); if (!A) return null; const D = P.kinds[A.kind], L = P.level(); if (!D || !L || wd < 8) return null; let r = Math.min(L === 1 ? 1 : D.ratio || 2, G.devicePixelRatio || 1); if (L === 2) r = Math.max(1, r); let W = Math.round(wd * r), H = Math.round(W * A.h / A.w); const over = W * H / P.most; if (over > 1) { W = Math.floor(W / Math.sqrt(over)); H = Math.floor(H / Math.sqrt(over)); } return { k: `${p}@${W}x${H}.${L}`, A, D, W, H, L }; };
P.mount = () => {
  if (P.level() === 0) return stop(); const want = new Set(), H = G.innerHeight || 800, L = [];
  for (const el of document.querySelectorAll("[data-p]")) { const w = wanted(el); if (!w || w.D.bad > 2) continue; if (el.dataset.pk === w.k && el.querySelector(":scope>canvas")) { look(w.k); continue; } const c = look(w.k); if (c) { place(el, w.k, c); continue; } want.add(w.k); const y = el.getBoundingClientRect().top; L.push([y < 0 ? 1e5 - y : y > H ? 1e4 + y : y, w]); }
  for (let i = queue.length - 1; i >= 0; i--) if (!want.has(queue[i].k)) queue.splice(i, 1); if (job) { if (want.has(job.k)) job.ahead = 0; else if (!job.ahead || want.size) cancel(); } if (later.length) wait();
  L.sort((a, b) => a[0] - b[0]); for (const [, w] of L) if (!(job && job.k === w.k) && !queue.some(q => q.k === w.k)) queue.push(w);   // what's on the screen first
  if (asks.size > 300) { const on = new Set([...document.querySelectorAll("[data-p]")].map(e => e.dataset.p).concat(later.map(q => q[0]))); for (const k of [...asks.keys()]) if (!on.has(k)) asks.delete(k); }
  go();
};
const cancel = () => { if (!job) return; if (job.c) job.c.width = job.c.height = 0; if (job.ahead) later.unshift(job.src); job = null; st.dropped++; };
const stop = () => { queue.length = 0; cancel(); later.length = 0; };
/* a picture you'll likely want next (the realm, before you open its page), painted while nothing else is going on. slots: what P.slot gave */
let later = [], lt = 0; const wait = () => { clearTimeout(lt); lt = setTimeout(() => { lt = 0; go(); }, P.quiet); }; P.quiet = 1200;
P.ahead = slots => { later = P.level() ? slots.map(h => [(/data-p="([^"]+)"/.exec(h) || [])[1], +(/data-px="([^"]+)"/.exec(h) || [])[1]]).filter(q => q[0] && q[1]) : []; if (later.length) wait(); };
const next = () => { while (later.length) { const [p, px] = later.shift(), w = spec(p, px); if (w && !(w.D.bad > 2) && !kept.has(w.k)) { w.ahead = 1; w.src = [p, px]; return w; } } return null; };
const go = () => { if (!frame && (job || queue.length || later.length && !lt)) frame = G.requestAnimationFrame(tick); };
P.busy = () => !!(job && !job.ahead || queue.length);
// one after another: each may lean on the one before it, and a phone can finish fetching them in any order (or lose one, and try again later)
P.need = files => (files || []).reduce((q, f) => q.then(() => P.files[f] || (P.files[f] = new Promise((ok, no) => { const e = document.createElement("script"); e.src = f; e.onload = ok; e.onerror = () => { delete P.files[f]; e.remove(); no(new Error("no " + f)); }; document.head.appendChild(e); }))), Promise.resolve());
function tick() {
  frame = 0; if (!job && (queue.length || later.length && !lt)) { const w = job = queue.shift() || next(); if (!w) return; if (!w.D.draw || w.D.files && !w.D.ready) { w.wait = 1; P.need(w.D.files).then(() => { w.D.ready = 1; w.wait = 0; go(); }, () => fail(w)); } }
  const w = job; if (!w || w.wait) return;
  try {
    if (!w.work) { if (!w.D.draw) throw new Error("no painter for " + w.A.kind); w.c = document.createElement("canvas"); w.c.width = w.W; w.c.height = w.H; w.ms = 0; w.work = K.work(w.c.getContext("2d", { willReadFrequently: !!w.D.flush }), w.D.draw, w.A.facts, w.W, w.H, { seed: w.D.seed ? w.D.seed(w.A.facts) : 11, q: w.L === 1 ? 0.6 : 1, lite: w.L === 1, flush: w.D.flush, r: w.W / Math.max(1, w.W / (G.devicePixelRatio || 1)) }); if (w.D.flush) { w.c.getContext("2d").getImageData(0, 0, 1, 1); return go(); } }   // the bare canvas is a step of its own
    const t0 = performance.now(), more = w.work.step(t0 + Math.min(P.budget, w.ahead ? 6 : 99) * (w.D.pace || 1)), t = performance.now() - t0; w.ms += t; if (!w.ahead) { st.steps++; st.busy += t; } if (t > st.longest) { st.longest = t; st.at = w.A.kind; } w.top = Math.max(w.top || 0, t);
    if (!more) { job = null; st[w.ahead ? "ahead" : "done"]++; st.last = { kind: w.A.kind, ms: Math.round(w.ms), marks: w.work.marks(), W: w.W, H: w.H }; store(w.k, w.c, w.D.group); for (const el of document.querySelectorAll(`[data-p="${w.A.key || w.k.split("@")[0]}"]`)) { const v = wanted(el); if (v && v.k === w.k) place(el, w.k, w.c); } timed(w); if (P.onDone) P.onDone(w); }
  } catch (e) { fail(w, e); }
  go();
}
function fail(w, e) { st.failed++; w.D.bad = (w.D.bad || 0) + 1; if (job === w) { cancel(); st.dropped--; } if (e && typeof console !== "undefined") console.error("Painter:", w.A.kind, e); go(); }
// automatic: the first two pictures decide, and after that three slow ones running
function timed(w) { if (mode !== "auto" || w.ahead) return; const late = w.ms > (w.D.limit || 700) || w.top > 60; slow = late ? slow + 1 : 0; n++; if (slow >= (n <= 2 ? 2 : 3)) { lv = Math.max(0, lv - 1); slow = n = 0; if (P.onLevel) P.onLevel(lv); } write(); }

if (typeof document !== "undefined") {
  document.addEventListener("toggle", () => P.mount(), true);   // a folded part opened
  document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") return; let lost = 0; for (const [k, e] of [...kept]) if (e.c.width && blank(e.c)) { const el = e.c.parentNode; if (el && el.classList) { el.classList.remove("on"); delete el.dataset.pk; } e.c.remove(); drop(k, e); lost++; } if (lost) P.mount(); });   // iOS throws pictures away while you're elsewhere
  let rs = 0; G.addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => P.mount(), 200); });
}
})(window);
