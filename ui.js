/* Bloodline UI: renders the engine's state and sends taps back to it. */
/* v2.0.3: split by tab into ui-home.js, ui-hero.js, ui-army.js, ui-court.js, ui-realm.js, ui-fight.js and ui-sheets.js
   (loaded first; one shared scope, no wrapper). This file keeps the shared helpers, the render loop, the taps and start-up. */
"use strict";
const C = window.BLC, BL = window.BL;
const APP_VERSION = "v9.1.0";              // keep in step with sw.js
const $ = sel => document.querySelector(sel);
const esc = v => String(v == null ? "" : v).replace(/([A-Za-z][a-rt-z]s)'s\b/g, "$1'").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = BL.fmt;
const R = C.RANKS;

// Leave native pinch and keyboard zoom available.

/* ---------- settings and storage ---------- */
const SET = Object.assign({ sound: true, haptics: true, motion: true, cmdline: false, seasonpop: true, endwarn: true, sugg: false, paint: "auto" }, load("bl-settings") || {});
function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const saveSettings = () => store("bl-settings", SET), PT = window.BLP.P;   // v7.0.0: the painter

// IndexedDB for saves (a long campaign can outgrow localStorage); localStorage as a fallback.
const DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise(res => {
      const t = setTimeout(() => res(null), 1500);          // some embedded viewers never answer
      const done = v => { clearTimeout(t); res(v); };
      try {
        const r = indexedDB.open("bloodline", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("saves");
        r.onsuccess = () => { this.db = r.result; this.db.onclose = () => { this.db = null; }; done(this.db); };
        r.onerror = () => done(null);
      } catch (e) { done(null); }
    });
  },
  async get(k) {
    const db = await this.open(), spare = load("bl-save-" + k); if (!db) return spare;
    const v = await new Promise(res => { try { const q = db.transaction("saves").objectStore("saves").get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { this.db = null; res(null); } });
    return spare && (!v || ((spare.meta || {}).at || 0) > ((v.meta || {}).at || 0)) ? spare : v;   // v5.3.0: the spare copy is newer when the phone dropped the database mid-game
  },
  // v5.3.0: a phone can drop the database while the app sleeps. Open it again once, and only then use the spare copy
  async set(k, v, again) {
    const db = await this.open(); if (!db) return store("bl-save-" + k, v);
    const ok = await new Promise(res => { try { const t = db.transaction("saves", "readwrite"); t.objectStore("saves").put(v, k); t.oncomplete = () => res(true); t.onerror = t.onabort = () => res(false); } catch (e) { res(false); } });
    if (ok) { try { localStorage.removeItem("bl-save-" + k); } catch (e) {} return true; }
    this.db = null; if (!again) return this.set(k, v, true); store("bl-save-" + k, v); return false;
  },
  async del(k) { const db = await this.open(); if (!db) { try { localStorage.removeItem("bl-save-" + k); } catch (e) {} return; } try { db.transaction("saves", "readwrite").objectStore("saves").delete(k); } catch (e) {} }
};
const meta = s => ({ season:s.season, place: (BL.seatOf && s.realm && BL.seatOf(s)) || BL.start(s).town, arms:s.house?.sigil||s.company?.banner, name: s.hero.name, title: BL.titleName(s), date: BL.date(s), age: s.hero.age, dead: !!s.dead, at: Date.now() });
let saveTimer = null;
const saveNow = () => { if (!S || !saveTimer) return; clearTimeout(saveTimer); saveTimer = null; const v = { meta: meta(S), json: BL.serialize(S) }; store("bl-save-auto", v); DB.set("auto", v); };   // the spare copy first: it's written before the page can be closed
// v5.3.0: leaving the app within a quarter of a second of a tap lost that tap
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { saveNow(); AMB.stop(0.1); if (SFX.ctx) SFX.ctx.suspend(); } }); window.addEventListener("pagehide", saveNow);
function autosave() { if (!S) return; try { localStorage.setItem("bl-seen", String(Date.now())); } catch (e) {} clearTimeout(saveTimer); saveTimer = setTimeout(() => { saveTimer = null; DB.set("auto", { meta: meta(S), json: BL.serialize(S) }); }, 250); }

/* ---------- sound: synthesized with Web Audio, no files ---------- */
/* v7.6.0 (the director): no pinch and no double-tap zoom, in Safari or from the Home Screen. Safari is free to ignore the page's own setting, so the gesture itself is
   stopped: its pinch (gesture...), and the second of two quick taps on something that isn't a button. Buttons keep every tap; one finger scrolls, drags and slides as ever */
for (const k of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(k, e => e.preventDefault(), { passive: false });
{ let at = 0, x = 0, y = 0; document.addEventListener("touchend", e => { const p = e.changedTouches && e.changedTouches[0], t = e.timeStamp; if (!p) return; const twice = t - at < 350 && Math.hypot(p.clientX - x, p.clientY - y) < 40; at = t; x = p.clientX; y = p.clientY;
  if (twice && e.cancelable && !(e.target.closest && e.target.closest("button,a,input,select,textarea,label,summary,[data-a],[role=button],[tabindex]"))) { e.preventDefault(); const c = e.target.closest && e.target.closest(".st-pic"); if (c) e.target.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: p.clientX, clientY: p.clientY })); } }, { passive: false }); }   // v7.6.1: two quick taps on two captains are two questions, and still no zoom
let touched = false; for (const k of ["pointerdown", "keydown"]) document.addEventListener(k, () => { touched = true; }, { capture: true, once: true });
const SFX = {
  ctx: null, out: null,
  ready() {
    if (!SET.sound || !touched) return null;   // v7.0.0: never a sound before the first tap
    try {
      if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; this.ctx = new A(); this.out = this.ctx.createGain(); this.out.gain.value = 0.5; this.out.connect(this.ctx.destination); }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    } catch (e) { return null; }
  },
  tone(f, d, { type = "sine", vol = 0.2, at = 0, to = null } = {}) {
    const c = this.ready(); if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + d + 0.02);
  },
  noise(d, { freq = 1200, q = 1, vol = 0.2, at = 0, type = "bandpass", sweep = null } = {}) {
    const c = this.ready(); if (!c) return;
    const t = c.currentTime + at, n = Math.max(1, Math.floor(c.sampleRate * d)), buf = c.createBuffer(1, n, c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t + d + 0.02);
  },
  click() { this.tone(660, 0.05, { type: "triangle", vol: 0.06 }); },
  clash() { this.noise(0.18, { freq: 3800, q: 6, vol: 0.22 }); this.tone(1900, 0.22, { type: "triangle", vol: 0.07, to: 1500 }); },
  thud() { this.tone(120, 0.18, { vol: 0.3, to: 55 }); this.noise(0.08, { freq: 500, vol: 0.12 }); },
  spell() { this.tone(110, 0.7, { type: "sawtooth", vol: 0.05, to: 55 }); this.noise(0.6, { freq: 400, sweep: 2400, q: 0.7, vol: 0.1 }); },
  level() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.35, { type: "triangle", vol: 0.12, at: i * 0.08 })); },
  coin() { [1320, 1760].forEach((f, i) => this.tone(f, 0.12, { type: "triangle", vol: 0.08, at: i * 0.05 })); },
  horn() { this.tone(196, 0.9, { type: "sawtooth", vol: 0.06 }); this.tone(294, 0.9, { type: "sawtooth", vol: 0.04, at: 0.12 }); },
  knell() { [110, 110].forEach((f, i) => { this.tone(f, 1.6, { vol: 0.25, at: i * 1.1 }); this.tone(f * 2.76, 1.2, { vol: 0.05, at: i * 1.1 }); }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, { type: "triangle", vol: 0.11, at: i * 0.11 })); },
  lose() { [330, 262, 196].forEach((f, i) => this.tone(f, 0.5, { type: "triangle", vol: 0.1, at: i * 0.15 })); }
};
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let hapLabel = null;
function iosTap() {
  try {
    if (!hapLabel) { hapLabel = document.createElement("label"); hapLabel.setAttribute("aria-hidden", "true"); hapLabel.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none"; const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; hapLabel.appendChild(i); document.body.appendChild(hapLabel); }
    hapLabel.click();
  } catch (e) {}
}
const buzz = (ms = 12, taps = 1) => { if (!SET.haptics) return; try { if (navigator.vibrate) { navigator.vibrate(ms); return; } } catch (e) {} if (IOS) { iosTap(); if (taps > 1) setTimeout(iosTap, 90); } };

/* ---------- small pieces ---------- */
const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
  hero: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 3.5l6 6-8.5 8.5-3-3zM9 15l-4.5 4.5M7 13l4 4M3.5 20.5l2-2"/></svg>',
  army: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/></svg>',
  court: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h16l-1.5-9-4.5 4-2-6-2 6-4.5-4z"/><path d="M4 20h16"/></svg>',
  realm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  chron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg>',
  find: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
// v7.8.0 (Renzio): iPhone kept offering his own name and card in every naming box. A search box is the one kind Safari never fills in for you
const NAMEBOX = `type="search" class="namebox" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-1p-ignore data-lpignore="true"`;
// v7.8.0: the five stores in the top bar, and the free errands on Home
const gl = (d, x = "") => `<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${x}</svg>`;
const GLYPH = {
  Gold: gl('<ellipse cx="12" cy="7" rx="7.5" ry="3.4"/><path d="M4.5 7v5c0 1.9 3.4 3.4 7.5 3.400s7.5-1.5 7.5-3.400V7M4.5 12v5c0 1.9 3.4 3.4 7.5 3.400s7.5-1.5 7.5-3.400v-5"/>'),
  Food: gl('<path d="M12 21V8M12 8c-2.2-1.3-2.2-3.7 0-5.5 2.2 1.8 2.2 4.2 0 5.500zM12 13.500c-3.2.3-5-1.3-5-4.3 3 0 5 1.5 5 4.300zM12 13.500c3.2.3 5-1.3 5-4.3-3 0-5 1.5-5 4.300zM12 19c-3.2.3-5-1.3-5-4.3 3 0 5 1.5 5 4.300zM12 19c3.2.3 5-1.3 5-4.3-3 0-5 1.5-5 4.300z"/>'),
  Men: gl('<path d="M5 20V11a7 7 0 0 1 14 0v9l-4-1.500V12H9v6.500zM12 4v8M9 12h6"/>'),
  Health: gl('<path d="M12 20.500S3.5 15.4 3.5 9.300A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.300c0 6.1-8.5 11.2-8.5 11.200z"/>'),
  Mana: gl('<path d="M12 3s6.5 7 6.5 11.500a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3zM9 15a3 3 0 0 0 2.5 2.8"/>'),
  Seal: gl('<circle cx="12" cy="9.5" r="6"/><circle cx="12" cy="9.5" r="2.3"/><path d="M8.5 14.500L7 21.500l5-2.5 5 2.5-1.5-7"/>'),
  Recruit: gl('<path d="M3.5 20V11.500a5.5 5.5 0 0 1 11 0V20l-3-1.200V12.500h-5v6.300zM9 6.500v6M19 7v7M15.5 10.500h7"/>'),
  Market: gl('<path d="M12 4v16M8 20h8M5 7h14M5 7l-3 7a3.2 3.2 0 0 0 6 0zM19 7l-3 7a3.2 3.2 0 0 0 6 0z"/>'),
  Orders: gl('<path d="M7 4h11a2 2 0 0 1 2 2v1h-4M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V6M7 4a2 2 0 0 1 2 2M8.5 11h6M8.5 15h6"/>'),
  Dispatch: gl('<path d="M5 21V4M5 5h13l-3 4 3 4H5"/>')
};
let bid = 0;
/* v3.1.0 (Renzio: "redo the weapon arts, more realistic and cool, still 2D: the starfall weapons and named weapons"):
   one code-drawn weapon, flat 2D, hilt left and point right: a shaded blade with a fuller and a bright edge, a real guard,
   a wrapped grip and a pommel; axes, hammers, maces and spears on hafts. Starfall steel takes a tint and a faint glow with
   motes of light; tainted steel is dark with a violet edge. */
/* v3.2.3 (Renzio: "unique, realistic and cool 2D pommels, hilts, markings, handles ... 2D versions of what Game of Thrones'
   unique weapons look like, but don't copy them"). Every named or starfall weapon is drawn from its own name: a motif (flame,
   wave, frost, sun, raven, thorn, wolf, bone, star, hawk, knight, nameless) picks the metal of its fittings, the pommel, the
   guard, the grip and the marks on the blade. Starfall steel shows a rippled, folded pattern and a faint glow in its own tint;
   tainted steel is near-black with a violet sheen. Same name, same weapon, always. */
let WPN_N = 0;
function armsSvg(a) { if (!a || a.q === "common") return ""; return weaponSvg(a.kind, { starfall: a.q === "starfall", label: a.name }); }
/* v7.0.0: a weapon as it is, end to end, on a quiet ground. Tap it to see it laid down where its owner would lay it (the sheet "lay").
   f: facts from facts.js; o: alt (today's drawing), name, where, who, marks */
const LAID = {};
function weaponPic(f, o = {}) {
  const pic = PT.slot("weapon", f, { w: 360, h: 100, alt: o.alt, label: `${o.name}, ${o.what || "a weapon"}, lying flat` }); if (PT.level() === 0 || o.still) return o.text || pic;
  const id = "w" + BLF.hash(JSON.stringify([f, o.name, o.where])).toString(36); LAID[id] = { f, name: o.name, what: o.what, where: o.where, who: o.who, marks: o.marks || [], note: o.note, cloth: o.cloth }; const K = Object.keys(LAID); if (K.length > 60) delete LAID[K[0]];
  if (o.text) return `<button class="laylink" data-a="lay" data-id="${id}">${o.text}</button>`;   // where there's no room for the strip, the name is the way in
  return `<button class="armbtn" data-a="lay" data-id="${id}" aria-label="Look closer at ${esc(o.name)}">${pic}</button>`;
}
// somebody's own weapon. Plain steel is worth a picture too, now that it has one
const armsPic = (a, banner, where, who) => !a ? "" : weaponPic(BLF.weapon(a, banner), { alt: armsSvg(a), name: a.name || cap1(a.kind), what: a.kind, where, who, note: a.note });
// a banner in the painted hand; the drawing holds its place
const bannerPic = (b, size) => PT.slot("arms", BLF.arms(b), { w: size, h: Math.round(size * 1.2), alt: bannerSVG(b, size), style: `width:${size}px;margin:0 auto` });
// a small picture of something worn. Nothing at all where pictures are off, as before
const geared = (k, n, h) => { const g = gearPic(k, n); return g ? `<span class="wgear">${g}<span>${h}</span></span>` : h; };
const gearPic = (k, n, a) => { const p = PT.slot("gear", { k, ...(n ? { n } : {}), ...(a ? { a } : {}) }, { w: 40, h: 40 }); return p ? `<span class="gear">${p}</span>` : ""; };
function sheetLay(s) {
  const L = LAID[V.lay], back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!L) return `<h2>Gone</h2>${back}`;
  const at = BLF.place(s, L.where), f = { ...L.f, at, ...(at === "cloth" && s.house && L.where === "you" ? { c: BLF.arms(s.house.sigil).c[0] } : {}) };
  return `<h2>${esc(L.name)}</h2>${PT.slot("steel", f, { w: 360, h: 450, label: `${L.name}. ${BLF.PLACES[at]}` })}<p class="small muted" style="margin:6px 0">${esc(at === "tomb" && L.who ? `On the stone over ${L.who}.` : BLF.PLACES[at])}</p>${L.marks.length ? L.marks.map(m => `<p class="small" style="margin:4px 0"><b>${esc(m[0])}</b> <span class="muted">${esc(m[1])}</span></p>`).join("") : ""}${L.note ? `<p class="small muted">${esc(L.note)}</p>` : ""}${back}`;
}
function wpnShape(kind) {
  const k = String(kind || "").toLowerCase();
  return /dagger/.test(k) ? "dagger" : /spear|lance/.test(k) ? "spear" : /morningstar|mace/.test(k) ? "star" : /hammer/.test(k) ? "hammer" : /two-handed axe|great ?axe/.test(k) ? "greataxe" : /axe/.test(k) ? "axe"
    : /falchion/.test(k) ? "falchion" : /greatsword|two-handed greatsword/.test(k) ? "great" : /arming/.test(k) ? "arming" : /bastard|two-handed longsword/.test(k) ? "bastard" : "long";
}
// fittings: m = metal light / mid / dark; pommel, guard, grip; hue = a starfall blade's tint; mark = what's etched on the blade
const WPN_STYLE = {
  flame: { m: ["#ffd98a", "#d4892f", "#7a3a14"], pom: "drop", guard: "flame", grip: "wire", hue: 18, mark: "flame", gem: "#c8323a" },
  wave: { m: ["#e6f1f6", "#8fb0c0", "#3d5a69"], pom: "shell", guard: "wave", grip: "ring", hue: 196, mark: "wave", gem: "#2c8fb0" },
  frost: { m: ["#f4f7fa", "#b9c6d2", "#5c6b79"], pom: "disc", guard: "frost", grip: "wire", hue: 205, mark: "frost", gem: "#9fd0ef" },
  sun: { m: ["#fff0b8", "#d6aa3a", "#7d5c16"], pom: "sun", guard: "sun", grip: "wire", hue: 44, mark: "rune", gem: "#e6b422" },
  raven: { m: ["#b4b8c3", "#646874", "#26272e"], pom: "raven", guard: "wings", grip: "leather", hue: 262, mark: "feather", gem: "#6c4fc4" },
  thorn: { m: ["#d9c79a", "#8f7a45", "#463818"], pom: "bud", guard: "thorn", grip: "thorn", hue: 352, mark: "vine", gem: "#9b2433" },
  wolf: { m: ["#eef1f4", "#a7b0b9", "#4e5761"], pom: "wolf", guard: "down", grip: "leather", hue: 214, mark: "rune", gem: "#cfd8e2" },
  bone: { m: ["#f2ead6", "#c9b88f", "#6e5f3c"], pom: "crescent", guard: "up", grip: "bone", hue: 40, mark: "rune", gem: "#c9b88f" },
  star: { m: ["#fff7dc", "#d9b860", "#7a5f1f"], pom: "star", guard: "crescent", grip: "wire", hue: 260, mark: "stars", gem: "#b9a3ff" },
  hawk: { m: ["#f6e2c4", "#b58a52", "#5a3e1e"], pom: "hawk", guard: "swept", grip: "leather", hue: 30, mark: "rune", gem: "#c97a2a" },
  knight: { m: ["#f0d68a", "#c9a24a", "#7d5f22"], pom: "wheel", guard: "cross", grip: "leather", hue: 210, mark: "rune", gem: "#b8323a" },
  nameless: { m: ["#5a5a60", "#2c2c31", "#111114"], pom: "disc", guard: "cross", grip: "leather", hue: 250, mark: "none", gem: "#2c2c31" },
  plain: { m: ["#aab0b6", "#6a7077", "#2c3035"], pom: "disc", guard: "cross", grip: "leather", hue: 210, mark: "none", gem: "#4a4e54" },   // v7.8.0: with simple pictures a farmhand's sword had a gold hilt and runes
  crown: { m: ["#fff0b8", "#d6aa3a", "#7d5c16"], pom: "crown", guard: "flame", grip: "wire", hue: 8, mark: "flame", gem: "#c8323a" },
  salt: { m: ["#dfe8ec", "#7d97a3", "#2e4450"], pom: "shell", guard: "crescent", grip: "ring", hue: 186, mark: "wave", gem: "#1f6f80" },
  moon: { m: ["#f8fafc", "#c3ccd6", "#5d6875"], pom: "crescent", guard: "crescent", grip: "wire", hue: 228, mark: "frost", gem: "#dfe7ff" }
};
const wpnStyle = label => WPN_STYLE[BLF.motif(label)];
const wpnHash = BLF.hash;   // v7.0.0: what a name looks like is in facts.js, for both the drawings and the paintings
function weaponSvg(kind, o = {}) {
  const id = "w" + (++WPN_N), sh = wpnShape(kind), T = o.tainted, sf = o.starfall || T, st = (Object.hasOwn(WPN_STYLE,o.motif)&&WPN_STYLE[o.motif]) || wpnStyle(o.seed || o.label || kind), R = wpnHash((o.seed || o.label || "") + "|" + kind);
  const rnd = n => ((R >>> (n % 24)) & 1023) / 1023;
  const hue = o.hue != null ? o.hue : st.hue, cy = 24;
  // steel: plain bright steel, starfall in its tint, tainted near-black
  const hi = T ? "#6e6386" : sf ? `hsl(${hue},38%,92%)` : "#f3f6f8", mid = T ? "#3a3347" : sf ? `hsl(${hue},20%,70%)` : "#b9c3cc", lo = T ? "#1d1925" : sf ? `hsl(${hue},24%,42%)` : "#6f7a85";
  const glow = T ? "#8d74e0" : `hsl(${hue},80%,70%)`, M = o.gold ? [o.gold, o.gold, "#3c3446"] : st.m, gem = T ? "#7a5cd6" : st.gem;
  const defs = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M[0]}"/><stop offset=".55" stop-color="${M[1]}"/><stop offset="1" stop-color="${M[2]}"/></linearGradient>
    <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6540"/><stop offset=".5" stop-color="#6b4a2c"/><stop offset="1" stop-color="#46301c"/></linearGradient>
    <radialGradient id="${id}j" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${gem}"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <filter id="${id}f" x="-10%" y="-80%" width="120%" height="260%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>`;
  const S = `url(#${id}s)`, Mt = `url(#${id}m)`, Wd = `url(#${id}w)`, J = `url(#${id}j)`, ln = M[2];
  const jewel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${J}" stroke="${ln}" stroke-width=".4"/>`;

  /* ---------- pommels (centred at x, facing left) ---------- */
  const pommel = (x, r) => {
    const p = o.pommel || st.pom, y = cy;
    if (p === "wheel") return `<circle cx="${x}" cy="${y}" r="${r}" fill="${Mt}" stroke="${ln}" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="${r * .6}" fill="none" stroke="${ln}" stroke-width=".7" opacity=".7"/>${jewel(x, y, r * .32)}`;
    if (p === "disc") return `<ellipse cx="${x}" cy="${y}" rx="${r * .75}" ry="${r}" fill="${Mt}" stroke="${ln}" stroke-width=".6"/><ellipse cx="${x - r * .15}" cy="${y - r * .3}" rx="${r * .3}" ry="${r * .35}" fill="#fff" opacity=".35"/>`;
    if (p === "drop") return `<path d="M${x + r} ${y} Q${x + r * .2} ${y - r * 1.05} ${x - r * 1.2} ${y} Q${x + r * .2} ${y + r * 1.05} ${x + r} ${y} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/>${jewel(x - r * .1, y, r * .45)}`;
    if (p === "shell") { let f = ""; for (let i = -2; i <= 2; i++) f += `<path d="M${x + r * .7} ${y} L${x - r} ${y + i * r * .42}" stroke="${ln}" stroke-width=".5" opacity=".7"/>`;
      return `<path d="M${x + r * .8} ${y} Q${x - r * 1.4} ${y - r * 1.5} ${x - r * 1.1} ${y} Q${x - r * 1.4} ${y + r * 1.5} ${x + r * .8} ${y} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/>${f}`; }
    if (p === "sun") { let rays = ""; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x1 = x + Math.cos(a) * r * .9, y1 = y + Math.sin(a) * r * .9, x2 = x + Math.cos(a) * r * 1.45, y2 = y + Math.sin(a) * r * 1.45; rays += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${Mt}" stroke-width="1.2" stroke-linecap="round"/>`; }
      return `${rays}<circle cx="${x}" cy="${y}" r="${r * .95}" fill="${Mt}" stroke="${ln}" stroke-width=".6"/>${jewel(x, y, r * .45)}`; }
    if (p === "raven") return `<path d="M${x + r} ${y - r * .55} Q${x - r * .2} ${y - r * 1.25} ${x - r * 1.1} ${y - r * .35} L${x - r * 2.3} ${y + r * .05} L${x - r * 1.05} ${y + r * .45} Q${x - r * .1} ${y + r * 1.1} ${x + r} ${y + r * .55} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/><circle cx="${x - r * .55}" cy="${y - r * .3}" r="${r * .2}" fill="${gem}"/>`;
    if (p === "wolf") return `<path d="M${x + r} ${y - r * .6} L${x + r * .2} ${y - r * 1.5} L${x - r * .15} ${y - r * .75} Q${x - r * 1.1} ${y - r * .8} ${x - r * 2} ${y - r * .1} L${x - r * 1.9} ${y + r * .35} Q${x - r * 1.1} ${y + r * .45} ${x - r * .7} ${y + r * .8} Q${x + r * .2} ${y + r * 1.1} ${x + r} ${y + r * .6} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/><circle cx="${x - r * .7}" cy="${y - r * .3}" r="${r * .17}" fill="${gem}"/><path d="M${x - r * 1.9} ${y + r * .1} L${x - r * 1.2} ${y + r * .2}" stroke="${ln}" stroke-width=".5"/>`;
    if (p === "hawk") return `<path d="M${x + r} ${y - r * .6} Q${x - r * .5} ${y - r * 1.3} ${x - r * 1.5} ${y - r * .2} Q${x - r * 1.9} ${y + r * .15} ${x - r * 1.4} ${y + r * .6} L${x - r * 1.25} ${y + r * .1} Q${x - r * .6} ${y + r} ${x + r} ${y + r * .6} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/><circle cx="${x - r * .8}" cy="${y - r * .3}" r="${r * .18}" fill="${gem}"/>`;
    if (p === "crescent") return `<path d="M${x + r * .6} ${y - r * 1.2} Q${x - r * 1.6} ${y} ${x + r * .6} ${y + r * 1.2} Q${x - r * .6} ${y} ${x + r * .6} ${y - r * 1.2} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/>${jewel(x + r * .15, y, r * .3)}`;
    if (p === "star") { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .55 : r * 1.35; d += `${i ? "L" : "M"}${x + Math.cos(a) * rr} ${y + Math.sin(a) * rr} `; }
      return `<path d="${d}Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/>${jewel(x, y, r * .35)}`; }
    if (p === "crown") return `<path d="M${x + r} ${y - r * .8} L${x - r * .6} ${y - r * .8} L${x - r * 1.5} ${y - r * 1.5} L${x - r * 1.1} ${y - r * .4} L${x - r * 1.7} ${y} L${x - r * 1.1} ${y + r * .4} L${x - r * 1.5} ${y + r * 1.5} L${x - r * .6} ${y + r * .8} L${x + r} ${y + r * .8} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/>${jewel(x - r * .1, y, r * .45)}<circle cx="${x - r * 1.5}" cy="${y - r * 1.5}" r="${r * .2}" fill="${gem}"/><circle cx="${x - r * 1.5}" cy="${y + r * 1.5}" r="${r * .2}" fill="${gem}"/>`;
    if (p === "bud") return `<path d="M${x + r} ${y} Q${x} ${y - r * 1.3} ${x - r * 1.3} ${y} Q${x} ${y + r * 1.3} ${x + r} ${y} Z" fill="${Mt}" stroke="${ln}" stroke-width=".6"/><path d="M${x + r * .6} ${y} Q${x - r * .4} ${y - r * .6} ${x - r} ${y} Q${x - r * .4} ${y + r * .6} ${x + r * .6} ${y}" fill="${gem}" opacity=".85"/>`;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${Mt}" stroke="${ln}" stroke-width=".6"/>`;
  };
  /* ---------- grips (x0..x1, half-height h) ---------- */
  const grip = (x0, x1, h) => {
    const g = o.grip ? "leather" : st.grip, base = o.grip || (g === "bone" ? "#e8dcc0" : g === "thorn" ? "#3b2a1a" : st === WPN_STYLE.raven ? "#1f1c22" : "#4b2f1d");
    let d = `<rect x="${x0}" y="${cy - h}" width="${x1 - x0}" height="${h * 2}" rx="${h * .5}" fill="${base}"/>`;
    if (g === "wire") for (let x = x0 + 1.2; x < x1 - .5; x += 1.6) d += `<path d="M${x} ${cy - h} l1.1 ${h * 2}" stroke="${M[0]}" stroke-width=".55" opacity=".85"/><path d="M${x + .55} ${cy - h} l1.1 ${h * 2}" stroke="${M[2]}" stroke-width=".35" opacity=".8"/>`;
    else if (g === "ring") for (let x = x0 + 2; x < x1 - 1; x += 3) d += `<rect x="${x}" y="${cy - h - .3}" width="1.1" height="${h * 2 + .6}" rx=".5" fill="${Mt}"/>`;
    else if (g === "bone") for (let x = x0 + 3.5; x < x1 - 2; x += 4.5) d += `<path d="M${x} ${cy - h} q-.8 ${h} 0 ${h * 2}" stroke="#a8946a" stroke-width=".6" fill="none"/>`;
    else if (g === "thorn") { for (let x = x0 + 1; x < x1 - 1; x += 3.4) d += `<path d="M${x} ${cy - h} l2.6 ${h * 2}" stroke="#7a5a2a" stroke-width="1" opacity=".8"/>`; for (let x = x0 + 3; x < x1 - 2; x += 5) d += `<path d="M${x} ${cy - h} l.8 -1.6 l.8 1.6 Z M${x + 2.5} ${cy + h} l.8 1.6 l.8 -1.6 Z" fill="${Mt}"/>`; }
    else for (let x = x0 + 1.5; x < x1 - 1; x += 3) d += `<path d="M${x} ${cy - h} l2.4 ${h * 2}" stroke="#1b1009" stroke-width=".8" opacity=".7"/>`;
    // ferrules at each end, and the light along the top
    return d + `<rect x="${x0 - 1}" y="${cy - h - .6}" width="2.2" height="${h * 2 + 1.2}" rx=".6" fill="${Mt}"/><rect x="${x1 - 1.2}" y="${cy - h - .6}" width="2.2" height="${h * 2 + 1.2}" rx=".6" fill="${Mt}"/><rect x="${x0}" y="${cy - h}" width="${x1 - x0}" height="${h * .55}" rx="${h * .25}" fill="#fff" opacity=".08"/>`;
  };
  /* ---------- guards (at x, reaching h above and below) ---------- */
  const guard = (x, h) => {
    const g = o.guard || st.guard, w = 3.4, c = `<rect x="${x - .6}" y="${cy - 4.2}" width="${w + 1.2}" height="8.4" rx="1.2" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>`;
    const bar = (bend, tip) => `<path d="M${x} ${cy - h} Q${x + bend} ${cy} ${x} ${cy + h} L${x + w} ${cy + h} Q${x + w + bend} ${cy} ${x + w} ${cy - h} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>${tip}`;
    const ball = (y) => `<circle cx="${x + w / 2}" cy="${y}" r="1.9" fill="${Mt}" stroke="${ln}" stroke-width=".4"/>`;
    if (g === "cross") return bar(2.5, ball(cy - h - .6) + ball(cy + h + .6)) + c + jewel(x + w / 2 + .2, cy, 1.5);
    if (g === "down") return `<path d="M${x} ${cy - 2} L${x + w + 6} ${cy - h - 2} L${x + w + 3} ${cy - h + 1.5} L${x + w} ${cy - 2} Z M${x} ${cy + 2} L${x + w + 6} ${cy + h + 2} L${x + w + 3} ${cy + h - 1.5} L${x + w} ${cy + 2} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>` + c;
    if (g === "up") return `<path d="M${x + w} ${cy - 2} L${x - 5} ${cy - h - 1} L${x - 2} ${cy - h + 2} L${x} ${cy - 2} Z M${x + w} ${cy + 2} L${x - 5} ${cy + h + 1} L${x - 2} ${cy + h - 2} L${x} ${cy + 2} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>` + c;
    if (g === "swept") return `<path d="M${x} ${cy - 3} Q${x + 2} ${cy - h} ${x + 10} ${cy - h - 2} Q${x + 5} ${cy - h + 3} ${x + w} ${cy - 3} Z M${x} ${cy + 3} Q${x + 2} ${cy + h} ${x + 10} ${cy + h + 2} Q${x + 5} ${cy + h - 3} ${x + w} ${cy + 3} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>` + c;
    if (g === "crescent") return `<path d="M${x} ${cy - h - 1} Q${x + 12} ${cy} ${x} ${cy + h + 1} Q${x + 6} ${cy} ${x} ${cy - h - 1} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>` + c + jewel(x + 2, cy, 1.6);
    if (g === "wings") { let f = ""; for (let i = 0; i < 4; i++) f += `<path d="M${x + 1} ${cy - 3 - i * 2.6} L${x - 7 - i * 2.2} ${cy - 4 - i * 3}" stroke="${ln}" stroke-width=".5"/><path d="M${x + 1} ${cy + 3 + i * 2.6} L${x - 7 - i * 2.2} ${cy + 4 + i * 3}" stroke="${ln}" stroke-width=".5"/>`;
      return `<path d="M${x + w} ${cy - 2.5} Q${x - 4} ${cy - h * .6} ${x - 14} ${cy - h - 3} Q${x - 4} ${cy - h * .25} ${x} ${cy - 1} Z M${x + w} ${cy + 2.5} Q${x - 4} ${cy + h * .6} ${x - 14} ${cy + h + 3} Q${x - 4} ${cy + h * .25} ${x} ${cy + 1} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>${f}` + c; }
    if (g === "flame") return `<path d="M${x} ${cy - 2} C${x - 3} ${cy - 6} ${x + 5} ${cy - 8} ${x + 1} ${cy - h + 2} C${x + 7} ${cy - h + 4} ${x + 3} ${cy - h - 3} ${x + 8} ${cy - h - 4} C${x + 6} ${cy - h + 2} ${x + 9} ${cy - 6} ${x + w} ${cy - 2} Z M${x} ${cy + 2} C${x - 3} ${cy + 6} ${x + 5} ${cy + 8} ${x + 1} ${cy + h - 2} C${x + 7} ${cy + h - 4} ${x + 3} ${cy + h + 3} ${x + 8} ${cy + h + 4} C${x + 6} ${cy + h - 2} ${x + 9} ${cy + 6} ${x + w} ${cy + 2} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>` + c + jewel(x + w / 2, cy, 1.7);
    if (g === "wave") return `<path d="M${x} ${cy - 2} Q${x - 2} ${cy - h + 2} ${x + 4} ${cy - h} Q${x + 8} ${cy - h + 1} ${x + 6} ${cy - h + 4} Q${x + 4} ${cy - h + 5} ${x + 4} ${cy - h + 3} Q${x + 3} ${cy - 6} ${x + w} ${cy - 2} Z M${x} ${cy + 2} Q${x - 2} ${cy + h - 2} ${x + 4} ${cy + h} Q${x + 8} ${cy + h - 1} ${x + 6} ${cy + h - 4} Q${x + 4} ${cy + h - 5} ${x + 4} ${cy + h - 3} Q${x + 3} ${cy + 6} ${x + w} ${cy + 2} Z" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>` + c;
    if (g === "frost") { let sp = ""; for (const s2 of [-1, 1]) sp += `<path d="M${x + w / 2} ${cy + s2 * 3} L${x + w / 2} ${cy + s2 * (h + 2)} M${x + w / 2} ${cy + s2 * (h - 2)} L${x + w / 2 - 2.5} ${cy + s2 * (h + .5)} M${x + w / 2} ${cy + s2 * (h - 2)} L${x + w / 2 + 2.5} ${cy + s2 * (h + .5)} M${x + w / 2} ${cy + s2 * (h - 6)} L${x + w / 2 - 2} ${cy + s2 * (h - 4)} M${x + w / 2} ${cy + s2 * (h - 6)} L${x + w / 2 + 2} ${cy + s2 * (h - 4)}" stroke="${Mt}" stroke-width="2" stroke-linecap="round"/>`;
      return sp + c + jewel(x + w / 2, cy, 1.6); }
    if (g === "sun") { let r = ""; for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + (i - 4) * .32; r += `<path d="M${x + w / 2} ${cy} L${x + w / 2 - Math.cos(a) * (h + 2)} ${cy - Math.sin(a) * (h + 2)}" stroke="${Mt}" stroke-width="${i % 2 ? 1 : 1.8}" stroke-linecap="round"/><path d="M${x + w / 2} ${cy} L${x + w / 2 - Math.cos(a) * (h + 2)} ${cy + Math.sin(a) * (h + 2)}" stroke="${Mt}" stroke-width="${i % 2 ? 1 : 1.8}" stroke-linecap="round"/>`; }
      return r + `<circle cx="${x + w / 2}" cy="${cy}" r="5" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>` + jewel(x + w / 2, cy, 2.3); }
    if (g === "thorn") { let t = ""; for (let i = 1; i < 4; i++) t += `<path d="M${x + w / 2} ${cy - 2 - i * h / 4} l-2.6 -.6 l2.6 -1.4 Z M${x + w / 2} ${cy + 2 + i * h / 4} l2.6 .6 l-2.6 1.4 Z" fill="${Mt}"/>`;
      return `<path d="M${x + w / 2} ${cy} Q${x - 3} ${cy - h / 2} ${x + w / 2} ${cy - h} Q${x + 8} ${cy - h / 2} ${x + w / 2} ${cy} Q${x - 3} ${cy + h / 2} ${x + w / 2} ${cy + h} Q${x + 8} ${cy + h / 2} ${x + w / 2} ${cy}" stroke="${Mt}" stroke-width="1.8" fill="none"/>${t}` + c + jewel(x + w / 2, cy, 1.6); }
    return bar(2.5, ball(cy - h - .6) + ball(cy + h + .6)) + c;
  };
  /* ---------- the blade: shape, starfall ripples, marks ---------- */
  const blade = (x0, L, w, tipL, f = 0.62) => {
    const x1 = x0 + L, xt = x1 - tipL, ric = 7;
    const P = `M${x0} ${cy - w * .82} L${x0 + ric} ${cy - w} L${xt} ${cy - w * .68} Q${x1 - tipL * .35} ${cy - w * .45} ${x1} ${cy} Q${x1 - tipL * .35} ${cy + w * .45} ${xt} ${cy + w * .68} L${x0 + ric} ${cy + w} L${x0} ${cy + w * .82} Z`;
    let d = `${sf ? `<path d="${P}" fill="${glow}" filter="url(#${id}f)" opacity="${T ? .75 : .55}"/>` : ""}<path d="${P}" fill="${S}" stroke="${lo}" stroke-width=".5"/>`;
    // starfall: the folded, rippling pattern of the steel
    if (sf) { let rp = ""; for (let i = 0; i < 9; i++) { const yy = cy - w * .78 + i * w * .195, ph = rnd(i) * 10; let p = `M${x0 + ric} ${yy}`;
        for (let x = x0 + ric; x < xt; x += 10) p += ` Q${x + 5} ${yy + (Math.sin((x + ph) / 7) > 0 ? 1.1 : -1.1)} ${x + 10} ${yy}`; rp += `<path d="${p}" stroke="${i % 2 ? lo : hi}" stroke-width=".45" fill="none" opacity="${T ? .45 : .5}"/>`; }
      d += `<clipPath id="${id}k"><path d="${P}"/></clipPath><g clip-path="url(#${id}k)">${rp}</g>`; }
    // the fuller, and the light on the edge
    d += `<path d="M${x0 + ric + 1} ${cy - w * .16} L${x0 + L * f} ${cy - w * .1} L${x0 + L * f + 7} ${cy} L${x0 + L * f} ${cy + w * .1} L${x0 + ric + 1} ${cy + w * .16} Z" fill="${lo}" opacity="${sf ? .45 : .55}"/>`
      + `<path d="M${x0 + ric} ${cy - w + .6} L${xt} ${cy - w * .68 + .5} Q${x1 - tipL * .35} ${cy - w * .45 + .4} ${x1 - 1.5} ${cy - .2}" stroke="#fff" stroke-width=".7" fill="none" opacity="${T ? .35 : .75}"/>`;
    // marks near the guard: runes, flames, waves, frost, feathers, vines, stars
    const mk = o.mark || st.mark, mx = x0 + ric + 3, ink = T ? "#b49cff" : sf ? `hsl(${hue},40%,32%)` : "#4d5761";
    if (mk === "rune") { let r = ""; for (let i = 0; i < 4; i++) { const xx = mx + 4 + i * 5.5, v = (R >>> (i * 3)) & 7; r += `<path d="M${xx} ${cy - 2.4} L${xx} ${cy + 2.4}${v & 1 ? ` M${xx} ${cy - 2.4} L${xx + 2.2} ${cy - .8}` : ""}${v & 2 ? ` M${xx} ${cy} L${xx + 2.2} ${cy + 1.6}` : ""}${v & 4 ? ` M${xx} ${cy - .6} L${xx - 1.8} ${cy - 2}` : ""}" stroke="${ink}" stroke-width=".6" fill="none" stroke-linecap="round"/>`; } d += r; }
    else if (mk === "flame") d += `<path d="M${mx} ${cy} C${mx + 6} ${cy - 3} ${mx + 9} ${cy + 3} ${mx + 15} ${cy - 1} C${mx + 19} ${cy - 3} ${mx + 22} ${cy + 2} ${mx + 28} ${cy}" stroke="${ink}" stroke-width=".7" fill="none"/><path d="M${mx + 4} ${cy + 1.6} C${mx + 9} ${cy - 1} ${mx + 13} ${cy + 3} ${mx + 19} ${cy + 1}" stroke="${ink}" stroke-width=".5" fill="none"/>`;
    else if (mk === "wave") { let p = `M${mx} ${cy}`; for (let i = 0; i < 5; i++) p += ` q2.5 -2.4 5 0 q2.5 2.4 5 0`; d += `<path d="${p}" stroke="${ink}" stroke-width=".6" fill="none"/>`; }
    else if (mk === "frost") { let p = ""; for (let i = 0; i < 3; i++) { const xx = mx + 5 + i * 9; p += `M${xx} ${cy - 2.6} L${xx} ${cy + 2.6} M${xx - 2.2} ${cy - 1.3} L${xx + 2.2} ${cy + 1.3} M${xx - 2.2} ${cy + 1.3} L${xx + 2.2} ${cy - 1.3} `; } d += `<path d="${p}" stroke="${ink}" stroke-width=".55" fill="none" stroke-linecap="round"/>`; }
    else if (mk === "feather") { let p = `M${mx} ${cy} L${mx + 30} ${cy}`; for (let i = 0; i < 7; i++) { const xx = mx + 4 + i * 3.8; p += ` M${xx} ${cy} l3 -2.2 M${xx} ${cy} l3 2.2`; } d += `<path d="${p}" stroke="${ink}" stroke-width=".5" fill="none"/>`; }
    else if (mk === "vine") { let p = `M${mx} ${cy}`; for (let i = 0; i < 4; i++) p += ` q3.5 -3 7 0 q3.5 3 7 0`; d += `<path d="${p}" stroke="${ink}" stroke-width=".55" fill="none"/>`; for (let i = 0; i < 4; i++) d += `<path d="M${mx + 3 + i * 7} ${cy + (i % 2 ? 1.8 : -1.8)} l1.4 ${i % 2 ? .9 : -.9} l-.4 ${i % 2 ? -1.3 : 1.3} Z" fill="${ink}"/>`; }
    else if (mk === "stars") for (let i = 0; i < 4; i++) { const xx = mx + 4 + i * 8, yy = cy + (i % 2 ? 1.2 : -1.2), r = i % 2 ? .9 : 1.3; d += `<path d="M${xx} ${yy - r * 2} L${xx + r * .5} ${yy - r * .5} L${xx + r * 2} ${yy} L${xx + r * .5} ${yy + r * .5} L${xx} ${yy + r * 2} L${xx - r * .5} ${yy + r * .5} L${xx - r * 2} ${yy} L${xx - r * .5} ${yy - r * .5} Z" fill="${T ? "#c9b6ff" : sf ? `hsl(${hue},90%,85%)` : "#fff"}" opacity=".9"/>`; }
    return d;
  };
  let g = "";
  if (sh === "long" || sh === "bastard" || sh === "great" || sh === "arming") {
    // [grip start, grip end, blade length, half-width, guard reach, pommel size]
    // v3.2.3: the hilt drawn larger than life so its work shows on a phone
    const P = { arming: [21, 36, 112, 5.2, 11, 5.4], long: [21, 39, 128, 5.6, 12.5, 5.8], bastard: [20, 46, 124, 5.8, 13, 6], great: [20, 53, 128, 6.6, 15, 6.6] }[sh];
    const [g0,g1,L,w,gh,pr]=({
      embertide:[22,41,135,5.8,15,6],riverglass:[20,36,142,4.1,10,5],
      greyveil:[19,55,132,7.9,17,7],crownfire:[23,44,125,6,16,7],
      highwatch:[20,39,138,4.8,16,5],mourncall:[19,44,129,5.5,17,6],
      saltgrief:[24,40,116,6.4,12,7],redthorn:[20,37,147,4.2,14,5],
      nameless:[18,42,131,4.9,9,4]
    })[o.relic]||P;
    g = pommel(g0 - pr + .8, pr) + grip(g0, g1, sh === "arming" ? 3 : 3.3) + blade(g1 + 4.6, L, w, sh === "great" ? 18 : 15) + guard(g1, gh);
    if (sh === "great") g += `<path d="M${g1 + 18} ${cy - w - .2} l3 -3.2 l2 3.2 Z M${g1 + 18} ${cy + w + .2} l3 3.2 l2 -3.2 Z" fill="${Mt}" stroke="${ln}" stroke-width=".4"/>`;   // parrying lugs
  } else if (sh === "falchion") {
    const x0 = 32, x1 = 176, P = `M${x0} ${cy - 3.8} L${x1 - 26} ${cy - 5.8} Q${x1 - 6} ${cy - 6.6} ${x1} ${cy - 3} L${x1 - 14} ${cy + 1} Q${x1 - 50} ${cy + 9.6} ${x0} ${cy + 4.4} Z`;
    g = pommel(12, 4.3) + grip(16, 29, 2.6) + `${sf ? `<path d="${P}" fill="${glow}" filter="url(#${id}f)" opacity=".55"/>` : ""}<path d="${P}" fill="${S}" stroke="${lo}" stroke-width=".5"/><path d="M${x0 + 2} ${cy - 3.2} L${x1 - 26} ${cy - 5.2} Q${x1 - 7} ${cy - 6} ${x1 - 2} ${cy - 3.2}" stroke="#fff" stroke-width=".7" fill="none" opacity=".7"/>` + guard(29, 9);
  } else if (sh === "dagger") {
    g = pommel(50, 3.8) + grip(54, 70, 2.4) + blade(74, 82, 4.2, 20, 0.5) + guard(70, 7.5);
  } else if (sh === "spear") {
    const x0 = 120, P = `M${x0} ${cy - 1.9} Q${x0 + 18} ${cy - 8.5} ${x0 + 36} ${cy - 5.2} L${x0 + 60} ${cy} L${x0 + 36} ${cy + 5.2} Q${x0 + 18} ${cy + 8.5} ${x0} ${cy + 1.9} Z`;
    g = `<rect x="8" y="${cy - 2.3}" width="114" height="4.6" rx="2" fill="${Wd}"/>${grip(44, 60, 2.7)}${pommel(8, 3.2)}<rect x="${x0 - 9}" y="${cy - 3.1}" width="11" height="6.2" rx="1.5" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>`
      + `${sf ? `<path d="${P}" fill="${glow}" filter="url(#${id}f)" opacity=".55"/>` : ""}<path d="${P}" fill="${S}" stroke="${lo}" stroke-width=".5"/><path d="M${x0 + 2} ${cy} L${x0 + 56} ${cy}" stroke="${lo}" stroke-width="1.1" opacity=".6"/><path d="M${x0 + 4} ${cy - 2} Q${x0 + 20} ${cy - 7.2} ${x0 + 36} ${cy - 4.4} L${x0 + 57} ${cy - .3}" stroke="#fff" stroke-width=".6" fill="none" opacity=".7"/>`;
  } else {   // hafted: axe, greataxe, hammer, morningstar
    const big = sh === "greataxe", hx = big ? 150 : 142, h0 = big ? 8 : 28;
    g = `<rect x="${h0}" y="${cy - 2.5}" width="${hx - h0 + 8}" height="5" rx="2" fill="${Wd}"/>${grip(big ? 16 : 32, big ? 44 : 52, 2.9)}${pommel(h0, 3.2)}<rect x="${hx - 6}" y="${cy - 3.2}" width="8" height="6.4" rx="1" fill="${Mt}" stroke="${ln}" stroke-width=".5"/>`;
    if (sh === "axe" || sh === "greataxe") { const s2 = big ? 1.35 : 1, P = big ? `M${hx} ${cy - 4} L${hx + 6 * s2} ${cy - 5} Q${hx + 12 * s2} ${cy - 13 * s2} ${hx + 24 * s2} ${cy - 15 * s2} Q${hx + 17 * s2} ${cy} ${hx + 24 * s2} ${cy + 15 * s2} Q${hx + 12 * s2} ${cy + 13 * s2} ${hx + 6 * s2} ${cy + 5} L${hx} ${cy + 4} Z`
        : `M${hx} ${cy - 4} L${hx + 9} ${cy - 5.5} Q${hx + 15} ${cy - 9} ${hx + 21} ${cy - 11} Q${hx + 18} ${cy + 1} ${hx + 25} ${cy + 15} Q${hx + 15} ${cy + 13} ${hx + 9} ${cy + 5} L${hx} ${cy + 4} Z`;
      const edge = big ? `M${hx + 24 * s2} ${cy - 15 * s2} Q${hx + 17 * s2} ${cy} ${hx + 24 * s2} ${cy + 15 * s2}` : `M${hx + 21} ${cy - 11} Q${hx + 18} ${cy + 1} ${hx + 25} ${cy + 15}`;
      g += `${sf ? `<path d="${P}" fill="${glow}" filter="url(#${id}f)" opacity=".55"/>` : ""}<path d="${P}" fill="${S}" stroke="${lo}" stroke-width=".6"/><path d="${edge}" stroke="#fff" stroke-width=".9" fill="none" opacity=".75"/>`
        + `<path d="M${hx + 5} ${cy - 2} Q${hx + 9} ${cy} ${hx + 5} ${cy + 2}" stroke="${T ? "#b49cff" : M[1]}" stroke-width=".8" fill="none"/><circle cx="${hx + 7}" cy="${cy}" r="1.2" fill="${J}"/>`;
      if (big) g += `<path d="M${hx - 1} ${cy - 4} L${hx - 9} ${cy - 9} L${hx - 7} ${cy - 3} Z" fill="${S}" stroke="${lo}" stroke-width=".5"/>`;   // a back spike
    } else if (sh === "hammer") g += `${sf ? `<rect x="${hx - 3}" y="${cy - 10}" width="15" height="20" fill="${glow}" filter="url(#${id}f)" opacity=".55"/>` : ""}<rect x="${hx - 3}" y="${cy - 10}" width="15" height="20" rx="2" fill="${S}" stroke="${lo}" stroke-width=".6"/><path d="M${hx - 3} ${cy - 6} h15 M${hx - 3} ${cy + 6} h15" stroke="${lo}" stroke-width=".6"/><path d="M${hx + 12} ${cy - 8} l6 8 l-6 8" fill="${S}" stroke="${lo}" stroke-width=".5"/>${jewel(hx + 4.5, cy, 1.6)}`;
    else { const cx2 = hx + 10; let sp = ""; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = cx2 + Math.cos(a) * 9, y = cy + Math.sin(a) * 9, x2 = cx2 + Math.cos(a) * 14, y2 = cy + Math.sin(a) * 14; sp += `<path d="M${x - Math.sin(a) * 2} ${y + Math.cos(a) * 2} L${x2} ${y2} L${x + Math.sin(a) * 2} ${y - Math.cos(a) * 2} Z" fill="${S}" stroke="${lo}" stroke-width=".4"/>`; }
      g += `${sf ? `<circle cx="${cx2}" cy="${cy}" r="12" fill="${glow}" filter="url(#${id}f)" opacity=".5"/>` : ""}${sp}<circle cx="${cx2}" cy="${cy}" r="9" fill="${S}" stroke="${lo}" stroke-width=".6"/><circle cx="${cx2 - 3}" cy="${cy - 3}" r="2.6" fill="#fff" opacity=".45"/>${jewel(cx2, cy, 1.8)}`; }
  }
  return `<svg viewBox="0 0 200 48" class="wpnsvg" role="img" aria-label="${esc(o.label || kind || "a weapon")}">${defs}${g}</svg>`;
}

// Small woodcuts use stable geography and the current season. Never roll game dice.
function woodcut(s, id, mast=false) {
  const h=C.HOLDINGS[id], r=s.realm?.hold[id], night=V.night && V.tab==="home";
  const wall=r?.hall, winter=s.season===3, region=h?.prov;
  const fallen=!!(h && r && BL.isFallen(s,id));
  const [deep,sky,lit,far,near]=fallen?["#110f25","#775c88","#c6edfa","#493b63","#241c39"]:night?["#111328","#47547a","#eee9ff","#242848","#15172c"]:[
    ["#222131","#d6a587","#ffdeb0","#785660","#372934"],
    ["#19333b","#d69b64","#fff2ba","#885844","#432a30"],
    ["#422039","#c8794c","#ffdf96","#86443a","#3f222c"],
    ["#152439","#a0bdcf","#fff5d6","#56667c","#252a3e"]
  ][s.season] || [];
  const uid="hill"+(++bid), key=(h?.x||21)+(h?.y||12);
  const ink="#141420", trim=winter?"#e1e5ed":"#f4c48c";
  const tree=(x,y,z)=>`<path transform="translate(${x} ${y}) scale(${z})" d="M0 0v-4h-7l5-7h-3l4-6h-2l4-9 4 9H3l4 6H4l5 7H2v4Z"/>`;
  const tower=(x,y,w,roof=false)=>`<g transform="translate(${x} ${y})"><path fill="${ink}" d="M0 66V0h${w}v66Z"/>
    <path fill="${near}" d="M0 1h${w*.42}v60H0Z"/>
    <path fill="${ink}" stroke="${trim}" stroke-width=".55" d="${roof?`M-2 1L${w/2} -16L${w+2} 1`:`M-1 3v-6h3v3h3v-3h3v3h3v-3h${w-10}v6`}"/>
    <path stroke="${lit}" d="M3 6v3m${w-6} -3v3M4 16v2"/><path stroke="${ink}" d="M${w/2} ${roof?-16:-3}v-12"/>
    <path fill="${fallen?"#282136":"#ae3840"}" d="M${w/2} ${roof?-28:-15}q5 -2 13 1l-5 1 3 2 -11 1Z"/></g>`;
  const clouds=Array.from({length:13},(_,i)=>`M${(key+i*113)%366} ${7+i*3}h${10+i%4*9}`).join("");
  const trees=Array.from({length:28},(_,i)=>tree((i*47+key)%380,68+(i%11),.38+(i%4)/6)).join("");
  const city=h?.kind==="city"||h?.kind==="town";
  const pine=region==="winter"||region==="spine", water=region==="salt"||region==="dusk";
  const ridge=pine ? "M0 43L30 21 47 33 86 6 128 41 156 17 199 48 230 32 292 51 316 16 380 51V82H0Z"
    : region==="kess" ? "M0 43Q40 11 104 40T214 37T380 44V82H0Z"
    : "M0 48L40 28 61 44 74 38 91 47 136 19 173 41 191 32 220 47 259 38 285 49 341 22 380 43V82H0Z";
  const landmark=()=>{
    const sails=Array.from({length:4},(_,i)=>`<path transform="rotate(${i*90+25} 92 43)" d="M92 43V21l5 2v15h-5" stroke="${ink}" stroke-width="1" fill="${near}"/>`).join("");
    switch(region){
      case "kess": return `<path d="M82 62l3-19 7-8 7 8 3 19z" fill="${ink}"/>${sails}<circle cx="92" cy="43" r="2" fill="${lit}"/><path d="M90 58v-5h3v5" fill="${lit}"/>`;
      case "spine": return `<path d="M0 35l48 19 21-8 13 36H0ZM133 82l14-35 42-14 33 49" fill="${near}"/><path d="M56 49V40m104 7v-9M56 48Q100 73 160 46M56 41Q100 66 160 39M69 47v7m14-3v7m14-5v7m14-7v7m14-9v7m14-12v7" fill="none" stroke="${ink}" stroke-width="2"/>`;
      case "winter": return `<g fill="${ink}">${[8,20,36,56,66,115,131,146,157,183].map((x,i)=>tree(x,64+i%3*3,.68+i%4*.25)).join("")}</g>${Array.from({length:52},(_,i)=>`<circle cx="${(i*47+key)%380}" cy="${(i*i*5+key+i)%74}" r=".8" fill="${lit}"/>`).join("")}`;
      case "river": return `<path fill="${ink}" d="M58 54h136v14h-10a12 11 0 0 0-24 0h-6a12 11 0 0 0-24 0h-6a12 11 0 0 0-24 0h-6a12 11 0 0 0-24 0H58Z"/><path stroke="${trim}" d="M58 54h136"/>`;
      case "salt": return `<g fill="${ink}"><path d="M62 52h63l-10 8H77ZM90 52V13h2v39ZM94 19q25 11 24 29H94ZM86 23L66 48h20Z"/><path d="M91 14l18 3-18 2Z" fill="#c65b42"/></g>`;
      case "dusk": return `<path stroke="${ink}" stroke-width="4" fill="none" d="M65 74l7-27-15-19m15 19 10-28m-13 36 25-14 3-10M77 34 66 21M61 34l-15-3"/><path d="M0 43q60-6 180 2T380 41M0 53q132 9 215-3" stroke="${lit}" opacity=".35" stroke-width="4" fill="none"/>`;
      case "sun": return `<path fill="#cf9146" d="M0 56Q57 40 148 60L116 82H0Z"/><path stroke="${near}" stroke-width="2" d="M76 54L8 75M86 55 38 79M99 56 70 79M112 57 96 80M124 58 113 80"/>`;
      case "crown": return tower(146,44,10,true)+tower(160,35,13,true)+tower(176,48,12)+tower(191,43,14,true);
      default: return "";
    }
  };
  const town=city||region==="crown";
  return `<svg aria-hidden="true" class="${mast?"skyline":"landscape"}" viewBox="0 0 380 82" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="${uid}" x2="0" y2="1"><stop stop-color="${deep}"/><stop offset=".66" stop-color="${sky}"/><stop offset="1" stop-color="${lit}"/></linearGradient></defs>
    <rect width="380" height="82" fill="url(#${uid})"/><circle cx="${mast?219:pine?140:region==="kess"?50:78}" cy="31" r="16" fill="${lit}"/>
    <path d="${clouds}" stroke="${lit}" opacity=".46" stroke-width=".6"/>
    <path fill="${far}" d="${ridge}"/>
    ${pine?`<path fill="${lit}" d="M59 25 86 6 109 25 88 16 94 23 80 16ZM134 36 156 17 180 34 156 25 161 32 149 26Z"/>`:""}
    <path fill="${near}" d="M0 46Q48 37 83 58T186 56Q260 32 308 51L380 34V82H0Z"/>
    <path fill="${sky}" d="M102 57Q190 54 162 63T254 82H90Q180 77 144 69T128 61Z"/>
    ${water ? `<path fill="${sky}" d="M0 51h209v31H0Z"/><path stroke="${lit}" d="M5 58h42m62 7h50M60 63h22m-3 5h38m-24 4h55m5-15h25"/>` : ""}
    <g fill="${ink}">${water?"":trees}</g>${landmark()}
    <path fill="${ink}" d="M203 69v-19l114-3v25ZM0 65Q49 58 132 82H0ZM177 82Q258 47 380 53V82Z"/>
    ${tower(222,43,13)}${tower(239,32,17,true)}${tower(256,21,19)}${tower(279,41,13,true)}${tower(303,42,13)}
    ${town?tower(208,46,11,true)+tower(326,40,14,true):""}
    ${fallen ? `<path d="M0 82V67l67 8 76-8 82 6 90-15 65 8v16" fill="#171123"/><path d="M0 68Q48 56 124 71T265 66Q323 48 380 59V74H0Z" fill="#a6badc" opacity=".25"/>
      <path stroke="#bcddff" fill="none" d="M248 74q-8-13 2-25t0-29M258 72q16-10 9-23t10-31M296 68q-6-7 2-15" opacity=".48"/>
      <path d="M244 73q-6-9 5-18-2 6 5 10 7-4 7-13 9 12 2 20" fill="#99d4f6" opacity=".7"/>`:""}
    ${wall&&!fallen?`<path fill="${near}" stroke="${trim}" d="M233 64V48l18-11 18 11v16Z"/><path stroke="${lit}" stroke-width="3" d="M240 51v5m7-5v5m8-5v5m7-5v5"/>`:""}
    <path stroke="${ink}" fill="none" stroke-width="1.4" d="M170 21q4 -1 6 3 1 -5 5 -5m4 -6q3 0 4 3 2 -4 5 -3m-42 11q3 0 4 3 2 -4 5 -3"/>
    </svg>`;
}

function bannerSVG(b, size = 44) {
  if (!b) b = { field: "plain", c1: "sable", c2: "argent", charge: "skull", c3: "bone" };
  const T = k => (C.TINCTURES[k] || C.TINCTURES.sable).hex, id = "sh" + (++bid);
  const shield = "M5 5 H95 V58 C95 88 72 106 50 115 C28 106 5 88 5 58 Z";
  const c1 = T(b.c1), c2 = T(b.c2), c3 = T(b.c3);
  const F = {
    plain: "", pale: `<rect x="50" y="0" width="50" height="120" fill="${c2}"/>`, fess: `<rect x="0" y="60" width="100" height="60" fill="${c2}"/>`,
    chevron: `<polygon points="0,96 50,52 100,96 100,118 50,74 0,118" fill="${c2}"/>`,
    saltire: `<polygon points="0,0 14,0 100,106 100,120 86,120 0,14" fill="${c2}"/><polygon points="100,0 100,14 14,120 0,120 0,106 86,0" fill="${c2}"/>`,
    quarterly: `<rect x="50" y="0" width="50" height="60" fill="${c2}"/><rect x="0" y="60" width="50" height="60" fill="${c2}"/>`,
    bordure: "", bend: `<polygon points="0,0 22,0 100,98 100,120 78,120 0,22" fill="${c2}"/>`
  };
  const base = b.field === "bordure" ? `<rect width="100" height="120" fill="${c2}"/><path d="${shield}" fill="${c1}" transform="translate(50 60) scale(.8) translate(-50 -60)"/>` : `<rect width="100" height="120" fill="${c1}"/>${F[b.field] || ""}`;
  const ch = C.CHARGES[b.charge] && C.CHARGES[b.charge].d ? `<path d="${C.CHARGES[b.charge].d}" fill="${c3}" fill-rule="${C.CHARGES[b.charge].rule || "nonzero"}" transform="translate(50 58) scale(.74) translate(-50 -58)"/>` : "";
  const CH = C.CHARGES[b.charge], chs = CH && CH.s ? `<path d="${CH.s}" fill="none" stroke="${c3}" stroke-width="${CH.sw || 6}" stroke-linecap="round" stroke-linejoin="round" transform="translate(50 58) scale(.74) translate(-50 -58)"/>` : "";   // v1.3.2: line-drawn parts (a serpent's body, a kraken's arms)
  return `<svg width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 100 120" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shield}"/></clipPath></defs><g clip-path="url(#${id})">${base}${ch}${chs}</g><path d="${shield}" fill="none" stroke="#d8ae68" stroke-width="3"/><path d="${shield}" transform="translate(4 4) scale(.92)" fill="none" stroke="#261524" stroke-width="3"/><path fill="#fff" opacity=".1" d="M10 10H90L12 58Z"/></svg>`;
}
// v7.0.0: your own device, pressed into the wax of a letter. Nobody without one has a seal of their own yet, and gets the plain cross
const waxOf = s => { const b = s.house ? s.house.sigil : s.company ? s.company.banner : null, c = b && C.CHARGES[b.charge]; if (!c || !(c.d || c.s)) return ""; const one = (col, y) => `<g transform="translate(0 ${y})">${c.d ? `<path d="${c.d}" fill="${col}" fill-rule="${c.rule || "nonzero"}"/>` : ""}${c.s ? `<path d="${c.s}" fill="none" stroke="${col}" stroke-width="${c.sw || 6}" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</g>`; return `<svg class="wax" viewBox="0 0 100 116" aria-hidden="true">${one("#3d0a18", 5)}${one("#f0937c", 0)}</svg>`; };
const bar = (v, max, color) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, max ? v / max * 100 : 0))}%;background:${color}"></i></div>`;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2200); }
const plural = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b || a + "s"}`;

/* ---------- app state ---------- */
let S = null;
const V = { screen: "title", tab: "home", sheet: null, create: { bg: null, name: "", sex: "m" }, repeat: 1, pick: null, banner: null, found: { name: "" }, house: { name: "", words: "" }, importText: "", slots: {}, auto: null, lastSys: 0, prov: null, send: {}, warT: null, warSup: "haul", warPay: 0, mask: null };

/* ---------- render: title and creation ---------- */
// v7.0.0: three lines, once, for somebody coming back to a life they'd already started. A new player has nothing to compare it with
const NEWS9 = ["A battle fits your phone: nothing to scroll, and every power is two taps away.", "When people find out about your dead, everybody answers as themselves.", "Kings are people, with something the matter with each of them. And the north comes in its own time."];
const newsSeen = () => { try { return localStorage.getItem("bl-new") === "9"; } catch (e) { return true; } }, newsDone = () => { try { localStorage.setItem("bl-new", "9"); } catch (e) {} };
const placePic = (id, se, label) => { const alt = woodcut({ season: se }, null); return window.BLA && BLA.view ? BLA.view(C.HOLDINGS[id] ? id : "highgate", se, { alt, cls: "viewpic", label }) : alt; };   // v7.0.0: the last life's own country on the menu; with no life yet, Highgate in autumn
function renderTitle() {
  const a = V.auto;
  $("#app").innerHTML = `<div class="wrap title-screen fade">
    <div class="title-view">${placePic(a?.meta?.place, a?.meta?.season ?? 2)}
      <div class="crest">${bannerSVG(a?.meta?.arms||{ field: "plain", c1: "sable", c2: "gules", charge: "skull", c3: "bone" }, 74)}</div>
    </div>
    <h1>Bloodline</h1>
    <p class="tag">What will your children inherit?</p>
    ${a && !a.meta.dead ? `<button class="btn primary" data-a="continue"><b>Continue</b><span>${esc(a.meta.name)}, ${esc(a.meta.title)} · ${esc(a.meta.date)} · age ${a.meta.age}</span></button>` : ""}
    ${a && !newsSeen() ? `<div class="card" id="newin"><h2>New in 9.0</h2>${NEWS9.map(t => `<p class="small">${t}</p>`).join("")}<button class="btn center" data-a="newsok"><b>Got it</b></button></div>` : ""}
    ${V.autoBad ? `<div class="card"><h2>The autosave hit a bug</h2><p class="small muted">It's still here. Export it and send it to Claude with the error, so it can be fixed and you can carry on.</p><p class="tiny dim" style="word-break:break-all;max-height:120px;overflow:auto">${esc(V.lastErr || "")}</p><div class="row"><button class="btn center" data-a="exportauto"><b>Export the autosave</b></button><button class="btn center" data-a="copyerr"><b>Copy the error</b></button></div></div>` : ""}
    <button class="btn${a&&!a.meta.dead?"":" primary"}" data-a="new"><b>New life</b><span>Pick a background and begin at sixteen.</span></button>
    <button class="btn" data-a="sheet" data-s="saves"><b>Saves</b><span>Load a slot, or import a save file.</span></button>
    <button class="btn" data-a="sheet" data-s="settings"><b>Settings</b><span>Sound, vibration, motion.</span></button>
    <p class="ver">${APP_VERSION} · an unofficial, free fan-made game</p>
  </div>`;
}
function renderCreate() {
  const c = V.create, bg = C.BACKGROUNDS.find(b => b.id === c.bg);
  $("#app").innerHTML = `<div class="wrap fade" style="padding-top:calc(16px + env(safe-area-inset-top));padding-bottom:30px">
    <h1 style="font-size:24px;margin:6px 0 4px">A new life</h1>
    <p class="muted small" style="margin:0 0 12px">Who were you before the dead found you?</p>
    <div class="bgcards">${C.BACKGROUNDS.map(b => `<button class="bgcard ${c.bg === b.id ? "on" : ""}" data-a="pickbg" data-id="${b.id}"><b>${esc(b.name)}</b><span>${esc(BL.htext({ start: c.start || "kess" }, b.blurb))}</span>${c.bg === b.id ? `<span style="margin-top:6px;color:var(--bone)">${esc(b.hook)} Traits: ${b.traits.map(t => C.TRAITS[t].name).join(", ")}.</span>` : ""}</button>`).join("")}</div>
    <label class="lab">Where you start</label>
    <div class="bgcards">${Object.keys(C.STARTS).map(k => { const R = C.STARTS[k], on = (c.start || "kess") === k; return `<button class="bgcard ${on ? "on" : ""}" data-a="pickstart" data-id="${k}"><b>${esc(R.short)}</b><span>${esc(R.desc)}</span>${on ? `${placePic(R.town, 0)}<span style="margin-top:6px;color:var(--bone)">${esc(R.perk)} Beasts to tame: ${esc(R.beast.toLowerCase())}.</span>` : ""}</button>`; }).join("")}</div>
    <label class="lab">Trouble in the north</label>
    <div class="seg">${Object.keys(C.GLOAM_TIME).map(k => `<button data-a="gtime" data-v="${k}" class="${(c.gt || "own") === k ? "on" : ""}">${esc(C.GLOAM_TIME[k].name)}</button>`).join("")}</div><p class="tiny dim" style="margin:4px 0 0">${esc(C.GLOAM_TIME[c.gt || "own"].d)}</p>
    <label class="lab" for="cname">Name</label>
    <input ${NAMEBOX} id="cname" maxlength="24" placeholder="Your name (blank: a random one)" value="${esc(c.name)}">
    <label class="lab">Born</label>
    <div class="seg"><button data-a="sex" data-v="m" class="${c.sex === "m" ? "on" : ""}">Male</button><button data-a="sex" data-v="f" class="${c.sex === "f" ? "on" : ""}">Female</button></div>
    <div class="row" style="margin-top:12px"><button class="btn center" data-a="randomlife"><b>Random</b></button><button class="btn primary center" data-a="begin" ${bg ? "" : "disabled"}><b>Begin</b></button></div>
    <button class="btn center" data-a="title" style="margin-top:8px"><b>Back</b></button>
  </div>`;
}

/* ---------- render: game shell ---------- */
function renderGame() {
  const s = S, tabs = [["home", "Home"], ["hero", "Hero"], ["army", "Army"], ["court", "Court"], ["realm", "Realm"], ["chron", "Chronicle"]];
  const flag = s.house ? s.house.sigil : s.company ? s.company.banner : null;
  let head; try { head = `<header class="hdr">${V.tab === "home" && !V.night && PT.level() ? "" : woodcut(s,BL.seatOf(s),true)}<div class="wrap">${flag ? bannerSVG(flag, 34) : ""}<div class="who"><h1>${esc(BL.styledName ? BL.styledName(s) : BL.heroName(s))}</h1><div class="sub"><span>${esc(BL.titleName(s))}</span> <span>${esc(BL.date(s))}</span></div></div><button class="icon-btn" data-a="sheet" data-s="find" aria-label="Find anyone" style="margin-right:6px">${I.find}</button><button class="icon-btn" data-a="sheet" data-s="settings" aria-label="Menu and saves">${I.gear}</button></div>${hstrip(s)}</header>`; } catch (e) { V.lastErr = `${APP_VERSION} header: ${e && e.stack ? e.stack : e}`.slice(0, 1500); console.error(e); head = `<header class="hdr"><div class="wrap"><div class="who"><h1>${esc(s.hero.name)}</h1></div></div></header>` + errCard(); }
  // 16 Dec (Renzio: Home wouldn't open after trading seats, and the autosave wouldn't load): a page that hits a bug shows the
  // bug instead of taking the whole game down, so the other tabs, saving and exporting still work
  let body; try { body = { home: tabHome, hero: tabHero, army: tabArmy, court: tabCourt, realm: tabRealm, chron: tabChron }[V.tab](s); }
  catch (e) { V.lastErr = `${APP_VERSION} ${V.tab}: ${e && e.stack ? e.stack : e}`.slice(0, 1500); console.error(e); body = errCard(); }
  const nav = `<nav class="tabs"><div class="wrap">${tabs.map(([k, n]) => `<button data-a="tab" data-t="${k}" class="${V.tab === k ? "on" : ""}" aria-label="${n}">${I[k]}${n}</button>`).join("")}</div></nav>`;
  let dock = ""; try { dock = s.dead ? "" : nextBar(s); } catch (e) { console.error(e); }   // v2.7.0: Next season pinned above the tabs
  document.body.classList.toggle("nightmode", !!(V.night && V.tab === "home"));   // v2.7.2: the Night page has its own colours
  $("#app").innerHTML = head + `<main class="wrap" style="padding-top:10px">${body}</main>` + dock + nav;
  sizeNavigation();
  fitPage(); secFade(); seatTree();
}
// v2.8.2: section pills fade at the right edge only while there are more to scroll to
function secFade() { for (const r of document.querySelectorAll(".secs")) { const current=r.querySelector(".on");if(current)r.scrollLeft=current.offsetLeft-r.offsetLeft-(r.clientWidth-current.offsetWidth)/2;const f = () => r.classList.toggle("more", r.scrollWidth > r.clientWidth + 4 && r.scrollLeft + r.clientWidth < r.scrollWidth - 4); f(); if (!r._sf) { r._sf = 1; r.addEventListener("scroll", f, { passive: true }); } } }
/* v2.0.2 (Bloodline 2.0, interface rule 1: one screen per page). A page taller than 1.5 screens folds its cards, tallest first,
   into their title rows until it fits; tap a title to open that card (remembered). The season's actions, the chapter line and
   anything marked data-keep never fold. */
function cardKey(c) { const h = c.querySelector(":scope > h2"); return `${V.tab}/${V.tab === "home" ? "" : (V.sec || {})[V.tab] || ""}/${h ? h.textContent.replace(/\d[\d,]*/g, "#").trim().slice(0, 40) : ""}`; }
// Measure actual label widths so a large font can use two rows without obscuring Dawn.
let navObserver;
function sizeNavigation(){
  const bar=document.querySelector("nav.tabs"), dock=document.querySelector(".nextdock");
  navObserver?.disconnect();
  if(!bar)return;
  const layout=()=>{
    bar.classList.remove("roomy");
    if([...bar.querySelectorAll("button")].some(b=>b.scrollWidth>b.clientWidth+1))bar.classList.add("roomy");
    const style=document.body.style;
    style.setProperty("--tab-height",bar.offsetHeight+"px");
    style.setProperty("--dock-height",(dock?.offsetHeight||0)+"px");
  };
  layout();
  if(window.ResizeObserver){
    navObserver=new ResizeObserver(layout);
    navObserver.observe(bar);
    if(dock)navObserver.observe(dock);
  }
}
/* v7.0.0: what a page is about (data-lead) is the last thing on it to fold. A king's children, or his fifteen companies, used to be a bare heading:
   the biggest card always folded first. Now a list that's too long (data-rows) shows what there's room for and a button with how many more */
function fitRows(c, main, budget) {
  const R = [...c.querySelectorAll(c.dataset.rows)].filter(e => e.offsetHeight), dull = e => e.matches("h3, p.tiny"), real = L => L.filter(e => e.matches("details, .co")).length, heir = e => !!e.querySelector(":scope > summary .pill.gold"), all = real(R); let n = R.length;
  const b = document.createElement("button"); b.className = "btn center"; b.dataset.a = "cardall"; b.dataset.k = c.dataset.fold; b.innerHTML = "<b>More</b>"; R[n - 1].after(b);
  while (n > 0 && real(R.slice(0, n)) > 3 && main.getBoundingClientRect().height > budget) { do { n--; if (!heir(R[n])) R[n].style.display = "none"; } while (n > 1 && dull(R[n - 1])); }
  const left = all - real(R.filter(e => e.style.display !== "none")); if (left) b.innerHTML = `<b>${left} more</b>`; else { for (const e of R) e.style.display = ""; b.remove(); }
}
function fitPage() {
  const main = document.querySelector("main"); if (!main) return;
  V.cardOpen = V.cardOpen || {};
  const budget = pageBudget(); main.classList.remove("tight");
  const cards = [...main.querySelectorAll(":scope > .card")].filter(c => c.querySelector(":scope > h2") && !c.dataset.keep && !c.classList.contains("chapline") && !c.querySelector('[data-a="endturn"]'));
  for (const c of cards) { c.dataset.fold = cardKey(c); if (V.cardOpen[c.dataset.fold] === 0 || (c.dataset.empty && V.cardOpen[c.dataset.fold] !== 1)) c.classList.add("shut"); }   // v2.8.2: a card with nothing to show starts as its heading
  for (let i = 0; i < 12 && main.getBoundingClientRect().height > budget; i++) {
    if ([...main.querySelectorAll(":scope > .card")].filter(x => !x.classList.contains("shut")).length <= 1) break;   // a page never folds to nothing: its last card stays open (v2.2.0: counting cards that can't fold, like the season card)
    const c = cards.filter(x => !x.classList.contains("shut") && !V.cardOpen[x.dataset.fold] && x.offsetHeight > 110 && (!x.dataset.lead || (x.dataset.rows && !x.dataset.fitted))).sort((a, b) => b.offsetHeight - a.offsetHeight)[0] || cards.find(x => !x.classList.contains("shut") && !V.cardOpen[x.dataset.fold] && x.offsetHeight > 110);
    if (!c) break; if (c.dataset.lead && !c.dataset.rows && !main.classList.contains("tight")) { main.classList.add("tight"); continue; }   // v7.10.2: a little air goes before what the page is about
    if (c.dataset.rows && !c.dataset.fitted && c.querySelectorAll(c.dataset.rows).length > 3) { c.dataset.fitted = "1"; fitRows(c, main, budget); } else c.classList.add("shut");
  }
  if (main.getBoundingClientRect().height > budget) main.classList.add("tight");
}
/* v7.0.0 (24 Dec 2026: a busy king's Home and his list of deeds): a page or a pop-up still a little over a screen and a half once everything that can fold
   has folded gives up the air between things. Nothing on it goes, and no letter gets smaller */
const pageBudget = () => Math.round((window.innerHeight || 844) * 1.5);
/* v9.0.0 (Renzio's iPhone, opened from the Home Screen): the game stopped 62 points short of the bottom, 812 of 874, exactly the height of the bar with the clock.
   The page is drawn behind that bar (black-translucent, viewport-fit=cover), but iOS still takes its height off the page's own: whatever hangs from the bottom hangs from 812.
   It's Apple's to mend, and it says nothing when it happens, so the game measures itself against the glass and lets everything at the bottom down by what's missing (--gap).
   Only when all of this is true: opened from the Home Screen, upright, short by just that bar's height, and iOS says the page reaches the home bar. Then there's page there to
   draw on. Anywhere else the gap is nothing, and so it will be when Apple mends it. Changing the status bar's style would do it too, but only for a game put on the Home Screen
   afresh, and a fresh one starts with no saves */
const glassGap = g => g.home && g.tall && g.top > 19 && g.foot > 0 && Math.abs(g.full - g.page - g.top) < 3 ? Math.round(g.full - g.page) : 0;
let GLASS = { gap: 0 };
function glass() {
  const p = document.createElement("div"); p.style.cssText = "position:fixed;top:0;bottom:0;left:0;width:0;border:0;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)"; document.body.appendChild(p);
  const q = getComputedStyle(p), g = { home: navigator.standalone === true || !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches), tall: innerHeight > innerWidth, top: parseFloat(q.paddingTop) || 0, foot: parseFloat(q.paddingBottom) || 0, page: Math.round(p.getBoundingClientRect().height), full: Math.max(screen.width, screen.height) }; p.remove();
  g.gap = glassGap(g); if (g.gap !== GLASS.gap) document.documentElement.style.setProperty("--gap", g.gap + "px"); GLASS = g; return g;
}
for (const e of ["resize", "orientationchange", "pageshow"]) window.addEventListener(e, () => { glass(); setTimeout(glass, 350); }); document.addEventListener("visibilitychange", () => { if (!document.hidden) glass(); }); glass();
const glassLine = () => { const g = GLASS; return g.home ? `Screen ${g.full}, page ${g.page}, bars ${Math.round(g.top)} and ${Math.round(g.foot)}${g.gap ? `, let down by ${g.gap}` : ""}` : ""; };
function fitSheet() { const sh = $("#sheet"), p = sh && !sh.hidden && sh.querySelector(".pop"); if (p && sh.scrollHeight > pageBudget()) p.classList.add("tight"); }
/* v2.7.13 (Renzio's pick from my list): quick Dawn. Hold Next season (or Dawn) for half a second: the season ends at once,
   with no "actions left?" check, and the season report only shows if something big happened. Events still come up. */
let qdT = null;
const qdStop = () => { clearTimeout(qdT); qdT = null; };
document.addEventListener("pointerdown", e => { if (!e.target.closest('[data-a="endturn"]') || !S) return; qdStop(); qdT = setTimeout(() => { qdT = null; V.quickAt = Date.now(); quickDawn(); }, 550); });
for (const ev of ["pointerup", "pointercancel", "pointerleave", "scroll"]) document.addEventListener(ev, qdStop, true);
document.addEventListener("click", e => { if (V.quickAt && Date.now() - V.quickAt < 1500 && e.target.closest('[data-a="endturn"]')) { e.preventDefault(); e.stopPropagation(); V.quickAt = 0; } }, true);
document.addEventListener("contextmenu", e => { if (e.target.closest('[data-a="endturn"]')) e.preventDefault(); });
function quickDawn() {
  const s = S; if (!s || s.pending || s.dead || V.sheet) return;
  const t0 = s.turn; if (!BL.endTurn(s)) return;
  SFX.click(); buzz(10, 2);
  const big = (s.chronicle || []).some(e => e && e.big && e.n != null && e.n >= t0);
  if (SET.seasonpop && !s.dead && big) V.wantLedger = 1;
  toast(big ? "Season ended. Something big happened." : "Season ended."); window.scrollTo(0, 0); changed();
}
/* v2.7.11 (Renzio's pick from my list): chances as words; the exact number is one tap away (tap any chance word or odds pill
   to show or hide numbers everywhere; remembered on this phone). */
const CW = p => p >= 85 ? "Near certain" : p >= 65 ? "Likely" : p >= 45 ? "Even" : p >= 25 ? "Risky" : "Unlikely";
const chW = (p, low) => { p = Math.round(p); const w = CW(p); return `<span class="cw" data-p="${p}">${low ? w.toLowerCase() : w}</span>`; };
const pn = p => `<i class="pn" data-p="${Math.round(p)}"></i>`;
if (SET.exact) document.documentElement.classList.add("exact");
document.addEventListener("click", e => {
  const w = e.target.closest(".cw, .pill");
  if (!w || !(w.classList.contains("cw") || w.querySelector(".pn")) || w.closest("button, [data-a]")) return;   // inside a button the button wins; numbers come from Settings or a free word
  e.preventDefault(); e.stopPropagation();
  SET.exact = document.documentElement.classList.toggle("exact"); saveSettings();
}, true);
document.addEventListener("click", e => {
  const h = e.target.closest("main .card[data-fold] > h2"); if (!h || e.target.closest("[data-a]")) return;
  const c = h.parentElement, k = c.dataset.fold; V.cardOpen = V.cardOpen || {};
  if (c.classList.contains("shut")) { c.classList.remove("shut"); V.cardOpen[k] = 1; } else { c.classList.add("shut"); V.cardOpen[k] = 0; }
});
function errCard() {
  return `<div class="card"><h2>This page hit a bug</h2><p class="small muted">Your game is safe. The other tabs, saving and exporting still work. Send Claude the error so it can be fixed.</p><p class="tiny dim" style="word-break:break-all;max-height:120px;overflow:auto">${esc(V.lastErr || "")}</p><div class="row"><button class="btn center" data-a="copyerr"><b>Copy the error</b></button><button class="btn center" data-a="export"><b>Export this life</b></button></div></div>`;
}
// v0.6.7: love (right, green) or fear (left, red), with the middle marked
const lfBar = b => `<div class="lfbar"><i style="left:${(b + 100) / 2}%"></i></div><div class="lflab"><span>Feared</span><span>Loved</span></div>`;
function menCard(s) {
  if (s.title < 1) return "";
  const p = BL.pop(s), row = k => { const H = C.HABITS[k], o = H.opts[p[k]]; return `<label class="lab">${esc(H.name)}</label><div class="seg">${Object.keys(H.opts).map(v => `<button data-a="habit" data-k="${k}" data-v="${v}" class="${p[k] === v ? "on" : ""}">${esc(H.opts[v].name)}</button>`).join("")}</div>${o.desc ? `<p class="tiny dim" style="margin:4px 0 0">${esc(o.desc)}</p>` : ""}`; };
  return `<div class="card"><h2>Your men <span class="pill">${esc(BL.bondTier(p.bond))}</span> ${ibtn("menhelp")}</h2>${itxt("menhelp", "Loved men hold longer in battle and rarely desert. Feared men stay even when unpaid, and your lords think twice before turning on you. In the middle you get a little of both.")}${lfBar(p.bond)}${row("table")}${row("spoils")}${row("disc")}</div>`;
}
function statsBlock(s) {
  const tier = BL.suspicionTier(s), men = BL.men(s), wages = Math.round(BL.wages(s));
  const tp = BL.titleProgress(s);
  const held = s.title >= 4 ? `<div class="stat" style="grid-column:1/-1" data-a="tab" data-t="realm"><div class="k">Realm held</div><div class="v">${BL.regionsLed(s).length} of 8 regions <small>${Math.round(BL.regionsLed(s).length / 8 * 100)}%</small></div><div class="small muted">${BL.mineAll(s).length} holding${BL.mineAll(s).length === 1 ? "" : "s"} · ${fmt(BL.musterTotal(s))} banners · ${esc(C.HARVESTS[s.realm.harvest].name.toLowerCase())} harvest</div></div>` : "";
  const prog = held + (tp.next ? `<div class="stat" style="grid-column:1/-1"><div class="k">Next title: ${esc(tp.next)}</div><div class="row" style="margin-top:5px">${tp.reqs.map((r, i) => `<button class="chip ${r.ok ? "ok" : "no"}" data-a="reqhow" data-i="${i}">${r.ok ? "✓" : "·"} ${esc(r.t)} <b>${esc(r.v)}</b> <span class="dim">ⓘ</span></button>`).join("")}</div></div>` : "");
  return `<div class="grid2 st3">
    <div class="stat" data-a="sheet" data-s="treasury" role="button"><div class="k">Gold <span class="tiny dim">· details</span></div><div class="v">${fmt(s.gold)}${wages ? `<small>-${fmt(wages)}/season</small>` : ""}</div></div>
    <div class="stat"><div class="k">Food</div><div class="v">${fmt(s.food)}<small>${BL.foodSeasons(s)} season${BL.foodSeasons(s) === 1 ? "" : "s"}</small></div></div>
    <div class="stat"><div class="k">Men</div><div class="v">${fmt(men)}${s.companies.length ? `<small>${s.companies.length} compan${s.companies.length === 1 ? "y" : "ies"}</small>` : ""}</div></div>
    ${s.origin ? `<div class="stat"><div class="k">The Hollow</div><div class="v" style="color:#cfc4ff">${fmt(BL.hollowUsed(s))}<small>/ ${fmt(BL.dominion(s))}</small></div></div>` : `<div class="stat"><div class="k">Renown</div><div class="v">${fmt(s.renown)}</div></div>`}
    ${s.origin ? `<div class="stat"><div class="k">Renown</div><div class="v">${fmt(s.renown)}</div></div><div class="stat"><div class="k">Infamy</div><div class="v">${fmt(s.infamy)}</div></div>` : ""}
    ${prog}
  </div>${(t => t ? `<div class="tierrow">${t}</div>` : "")(meterTiers(s, tier))}`;
}
/* v2.7.0 (Renzio, UI redesign; like A Dark Room's stores): gold, food, men, health and mana in the top bar on every page,
   amber or red when low; each opens where you'd deal with it */
function hstrip(s) {
  const men = BL.men(s), fs = BL.foodSeasons(s), wages = BL.wages(s) || 0, hp = Math.min(Math.round(s.hero.hp), BL.maxHp(s)), mh = BL.maxHp(s);
  // v7.8.0 (Renzio: every screen read like a page of a book): a coin, an ear of wheat, a helm, a heart and a drop, not five words
  const cell = (k, v, cls, a, full) => `<button class="hs ${cls}" ${a} aria-label="${k} ${full || String(v).replace(/<[^>]+>/g, "")}">${GLYPH[k]}<b>${v}</b></button>`, big = n => n >= 1e5 ? shortN(n) : fmt(n);
  const n5 = (men || s.title >= 1) && s.origin;   // v2.8.2: five cells get the smaller number size so "1,613 ▾" fits
  return `<div class="wrap hstrip${n5 ? " n5" : ""}">${cell("Gold", big(Math.floor(s.gold)), s.gold < wages ? "bad" : s.gold < wages * 2 ? "warn" : "gold", 'data-a="sheet" data-s="treasury"', fmt(Math.floor(s.gold)))}${cell("Food", big(Math.floor(s.food)) + (men && fs <= 1 && !n5 ? " ▾" : ""), men && fs < 1 ? "bad" : men && fs <= 1 ? "warn" : "", 'data-a="sheet" data-s="market"')}${men || s.title >= 1 ? cell("Men", big(men), "", 'data-a="tab" data-t="army"', fmt(men)) : ""}${cell("Health", `${hp}<small>/${mh}</small>`, hp < mh * 0.4 ? "bad" : s.hero.wounds ? "warn" : "", 'data-a="tab" data-t="hero"')}${s.origin ? cell("Mana", `${Math.round(s.hero.mana)}<small>/${BL.maxMana(s)}</small>`, "mana", 'data-a="tab" data-t="hero"') : ""}</div>`;
}
/* v2.2.0 (2.0 plan: fewer meters on screen; rule 8, tier chips for state): the people, your men and suspicion as one row of tier chips */
function meterTiers(s, tier, cut) {   // cut (v7.0.0): Home leaves suspicion to the Night page while nobody has any
  // v7.8.0: Home only says so when your people or your men have turned on you; the rest of the time it's in Your house
  const low = cut === 1;
  const c = [], chip = (k, v, cls) => `<span class="tchip"><span class="tiny dim">${k}</span> <span class="pill ${cls}">${esc(v)}</span></span>`;
  if (s.title >= 4 && BL.pop(s) && (!low || s.pop.fav < 40)) c.push(chip("People", cap1(BL.favourTier(s.pop.fav)), s.pop.fav < 22 ? "bad" : s.pop.fav < 40 ? "warn" : s.pop.fav >= 62 ? "good" : ""));
  if (s.title >= 1 && BL.pop(s) && BL.men(s) && (!low || s.pop.bond <= -25)) c.push(chip("Men", cap1(BL.bondTier(s.pop.bond)), s.pop.bond <= -25 ? "hollow" : s.pop.bond >= 25 ? "good" : ""));
  if (s.origin && (s.suspicion >= 20 || s.crown && s.crown.revealed || !low)) c.push(s.crown && s.crown.revealed ? `<span class="tchip"><span class="pill hollow">${esc(BL.seenAs(s).t)}</span></span>` : chip("Suspicion", cut === 1 && c.length > 1 ? `${Math.round(s.suspicion)}%` : `${tier.name} ${Math.round(s.suspicion)}%`, s.suspicion >= 60 ? "bad" : s.suspicion >= 40 ? "warn" : ""));
  return c.join("");
}
/* v1.5.1 (Renzio): a short season ledger on top of the report: gold, food, men (and the barracks), renown, the dead */
// v1.5.5 (Renzio): men by kind in the season pop-up: spearmen, archers, cavalry...
function kindsLine(a, b) {
  if (!b) return ""; a = a || {};
  const ks = Object.keys(b).concat(Object.keys(a)).filter((k, i, z) => z.indexOf(k) === i && ((b[k] || 0) || (a[k] || 0))).sort((x, y) => (b[y] || 0) - (b[x] || 0));
  if (!ks.length) return "";
  return `<div class="lt-kinds">${ks.map(k => { const u = C.UNITS[k], n = b[k] || 0, d = n - (a[k] || 0), nm = u ? u.plural : k;
    return `<div class="lt-kind"><span class="lt-kn">${esc(nm[0].toUpperCase() + nm.slice(1))}</span><b>${fmt(n)}</b>${d ? `<span class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${fmt(Math.abs(d))}</span>` : ""}</div>`; }).join("")}</div>`;
}
function ledgerHtml(s) {   // v1.6.0 (Renzio: too wordy): one line of changes; the full report is a tap away
  const L = s.ledger; if (!L || !L.from) return "";
  const c = (k, a, b) => { const x = (b || 0) - (a || 0); return x ? `<span class="nowrap">${k} <b style="color:${x > 0 ? "var(--ok)" : "var(--bad)"}">${x > 0 ? "+" : "−"}${fmt(Math.abs(x))}</b></span>` : ""; };
  const bits = [c("Gold", L.from.gold, L.to.gold), c("Food", L.from.food, L.to.food), c("Men", L.from.men, L.to.men), c("Renown", L.from.renown, L.to.renown), s.origin ? c("Dead", L.from.dead, L.to.dead) : ""].filter(Boolean);
  return `<div class="small" style="display:flex;flex-wrap:wrap;gap:4px 12px;margin:0 0 8px">${bits.join("") || '<span class="dim">Nothing changed.</span>'}</div>`;
}
/* v2.0.0 (Bloodline 2.0, interface rule 6): the season report as a digest (digest.js picks the lines).
   One strip of numbers (gold, food, men, renown, the dead), the 3 lines that matter, then every other line folded by topic. */
const paintLine = x => esc(String(x).replace(/^\[SYSTEM\] ?/, "")).replace(/([+\u2212-])(\d[\d,]*(?:\.\d+)?)( gold| food| renown| health| men| suspicion| infamy)?/g, (m, sg, n, u) => `<b class="${(sg === "+") !== / (suspicion|infamy)/.test(u || "") ? "pos" : "neg"}">${sg === "+" ? "+" : "\u2212"}${n}${u || ""}</b>`);
const shortN = n => { const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "m" : a >= 1e4 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1) + "k" : fmt(n); };
function digestStrip(s) {
  const L = s.ledger || {}, F = L.from || {}, T = L.to || {}, fs = BL.foodSeasons ? BL.foodSeasons(s) : 0;
  // v2.8.4 (Renzio: "I cannot press any of the other headings aside from food"): every tile opens where that number lives
  const cell = (k, a, b, sub, cls, go) => { const d = (b || 0) - (a || 0); return `<button class="dg-c ${cls || ""}" ${go} aria-label="${k}"><span class="dg-k">${k}</span><b class="dg-v">${shortN(b || 0)}</b><span class="dg-d ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "\u25B2 " + shortN(d) : d < 0 ? "\u25BC " + shortN(-d) : sub || "\u2013"}</span></button>`; };
  const cells = [cell("Gold", F.gold, T.gold, "", "gold", 'data-a="sheet" data-s="treasury"'), cell("Food", F.food, T.food, "", fs <= 1 ? "bad" : fs <= 3 ? "warn" : "", 'data-a="sheet" data-s="market"'), cell("Men", F.men, T.men, "", "", 'data-a="goto" data-t="army" data-v="forces"'), cell("Renown", F.renown, T.renown, "", "", 'data-a="goto" data-t="hero" data-v="you"')];
  if (s.origin && (F.dead || T.dead)) cells.push(cell("Dead", F.dead, T.dead, "", "dead", 'data-a="goto" data-t="army" data-v="hollow"'));
  const more = fs <= 3 ? `Food lasts <b style="color:${fs <= 1 ? "var(--bad)" : "var(--warn)"}">${fs < 1 && s.food > 0 ? "under 1 season" : `${fs} season${fs === 1 ? "" : "s"}`}</b>` : "";
  return `<div class="dg-strip n${cells.length}">${cells.join("")}</div>${more ? `<p class="tiny dim" style="margin:6px 0 0">${more}</p>` : ""}${kindsLine(F.kinds, T.kinds) ? fold("dg-kinds", "Men by kind", kindsLine(F.kinds, T.kinds)) : ""}`;
}
// v7.8.0: a line that matters says the first of it, up to a sentence or two; the whole of it is under "In full"
const brief = t => { t = String(t); if (t.length <= 130) return t; const P = t.match(/[^.!?]+[.!?]+["”']?\s*/g) || [t]; let o = ""; for (const p of P) { if (o && (o + p).trim().length > 120) break; o += p; } o = o.trim(); return o.length > 190 || o.length < 12 ? t : o; };
function seasonDigest(s, told = []) {
  const go = lineDoors(s);
  const L = s.ledger || {}, D = BL.digest((s.sys || []).concat((s.report || []).filter(Boolean)).filter(t => !told.includes(t)));
  const li = x => x.t != null ? `<li class="${/^\[SYSTEM\]/.test(x.t) ? "sys" : ""}">${paintLine(x.t)}</li>` : `<li class="${x.items.every(y => /^\[SYSTEM\]/.test(y)) ? "sys" : ""}"><details class="grp" data-n="${x.n}"><summary><b>${esc(x.label)}</b>${x.sum ? `: ${paintLine(x.sum)}` : ""}</summary>${x.items.map(y => `<p>${paintLine(y)}</p>`).join("")}</details></li>`;
  const topics = D.topics.map(g => `<details class="grp dg-t" data-t="${g.k}"><summary><b>${esc(g.name)}</b> <span class="dim">${g.n}</span></summary><ul class="lt-log">${g.units.map(li).join("")}</ul></details>`).join("");
  return `${told.length ? "" : `<div class="lt-head"><h2>${esc(L.date || s.repDate || "Last season")}</h2></div>`}
    ${L.from ? digestStrip(s) : ""}
    ${D.top.length ? `<ul class="lt-log dg-top">${D.top.map(x => x.t == null ? li(x) : go(x.t) === `data-a="ledgeropen"` ? li({ t: brief(x.t) }) /* v7.8.0: its page is this one: no door */ : `<li class="${/^\[SYSTEM\]/.test(x.t) ? "sys" : ""}"><button class="linego" ${go(x.t)}><span>${paintLine(brief(x.t))}</span><i aria-hidden="true">›</i></button></li>`).join("")}</ul>` : `<p class="small muted">A quiet season.</p>`}${yearDoor(s)}
    ${(L => L.length ? `<details class="grp dg-t"><summary><b>In full</b> <span class="dim">${L.length}</span></summary><ul class="lt-log">${L.map(t => li({ t })).join("")}</ul></details>` : "")(D.top.filter(x => x.t != null && brief(x.t) !== x.t).map(x => x.t))}${topics}`;
}
// v2.0.0: groupLines and lineSum moved to digest.js
const groupLines = BL.groupLines, lineSum = BL.lineSum;
// one grouped line as HTML; f(t) draws a single line's text
/* v7.0.0: a line that matters is a door. It opens the battle, the person or the place it's about, and otherwise the page where that kind of thing lives.
   The people and places are Find anyone's own list, so a line never knows of somebody you couldn't look up */
const LINE_PAGE = { war: `data-a="goto" data-t="army" data-v="forces"`, money: `data-a="sheet" data-s="treasury"`, family: `data-a="goto" data-t="court" data-v="family"`, court: `data-a="goto" data-t="court" data-v="lords"`, growth: `data-a="goto" data-t="hero" data-v="you"` };
const lineDoors = s => { let L = null; const at = (t, n) => { const i = t.indexOf(n); return i >= 0 && !/[\wÀ-ÿ]/.test(t[i + n.length] || " ") && !/[\wÀ-ÿ]/.test(t[i - 1] || " ") ? i : -1; };
  return t => { t = String(t); const k = BL.digestTopic(t), B = batsOf(s, "day"), W = isNightLine(t) && hasNight(s) ? batsOf(s, "night") : B;
    if (W.length && (W.some(b => t.includes(b.name)) || /^(Victory|Defeat|Retreat) at /.test(t))) return `data-a="batopen" data-v="${W === B ? "day" : "night"}"`;
    L = L || findPeople(s); let best = null; for (const p of L) if (p.name && p.name.length > 3) { const i = at(t, p.name); if (i >= 0 && (!best || i < best.i || i === best.i && p.name.length > best.p.name.length)) best = { i, p }; }
    return best ? best.p.a : k === "war" && B.length ? `data-a="batopen" data-v="day"` : k === "dark" ? hasNight(s) ? `data-a="goto" data-t="army" data-v="hollow"` : `data-a="ledgeropen"` : s.title >= 4 || !/^(court|family|money)$/.test(k) ? LINE_PAGE[k] || `data-a="ledgeropen"` : `data-a="ledgeropen"`; }; };
const yearDoor = s => s.yearCard && s.season === 0 ? `<button class="link small" data-a="yearopen">The year past ›</button>` : "";
const topHtml = (s, D) => { const go = lineDoors(s); return D.top.map(g => g.t == null ? groupHtml(g, esc, "fade") : `<button class="linego fade${/^\[SYSTEM\]/.test(g.t) ? " sys" : ""}" ${go(g.t)}><span>${esc(g.t)}</span><i aria-hidden="true">›</i></button>`).join(""); };
const groupHtml = (g, f, cls = "") => g.t != null ? `<p class="${cls}${/^\[SYSTEM\]/.test(g.t) ? " sys" : ""}">${f(g.t)}</p>` : `<details class="grp ${cls}" data-n="${g.n}"><summary><b>${esc(g.label)}</b>${g.sum ? `: ${f(g.sum)}` : ""}</summary>${g.items.map(t => `<p class="${/^\[SYSTEM\]/.test(t) ? "sys" : ""}">${f(t)}</p>`).join("")}</details>`;
// v1.8.43 (Renzio: "I barely feel any sense of direction"): the chapter you're in, and the ambition you're chasing
// v5.7.0: chasing a title? What it takes, and how much of it you have, right under its name
const RUNG = { captain: [0, 1], warlord: [2], land: [3] };
function rungChips(s, a) {
  if (!RUNG[a.id] || !RUNG[a.id].includes(s.title)) return ""; const tp = BL.titleProgress(s); if (!tp.next || !tp.reqs.length) return "";
  return `<div class="row" style="margin:6px 0 2px">${s.title === 0 ? `<span class="tiny dim" style="flex-basis:100%">First, a company of your own:</span>` : ""}${tp.reqs.map((r, i) => `<button class="chip ${r.ok ? "ok" : "no"}" data-a="reqhow" data-i="${i}">${r.ok ? "✓" : "·"} ${esc(r.t)} <b>${esc(r.v)}</b></button>`).join("")}</div>`;
}
function chapLine(s, slim) {   // slim (v7.0.0): one line, for a season when other things want you
  const c = s.chap && s.chap.cur; if (!c || !BL.chapPinned) return "";
  const a = BL.chapPinned(s);
  const next = BL.chapWant && BL.chapWant(s) !== c.kind && ["climb", "land", "crown"].includes(c.kind) && BL.chapWant(s) !== "tide";   // v7.0.0: the card is the button; what a chapter's for is in the Chronicle
  if (slim && a && !next) return `<div class="card chapline slim" data-chap="${c.n}"><button data-a="tab" data-t="chron"><span class="hrow small"><span class="tiny dim">Chapter ${c.n}</span><b class="grow">${esc(a.name)}</b><span class="dim">${fmt(a.now)} / ${fmt(a.of)} ›</span></span></button></div>`;
  return `<div class="card chapline" data-chap="${c.n}"><button data-a="tab" data-t="chron">${a ? "" : `<span class="tiny dim">Chapter ${c.n} · ${esc(c.name)} ›</span>`}${a ? `<div class="hrow small" style="margin:2px 0"><b class="grow">${esc(a.name)}</b><span class="dim">${fmt(a.now)} / ${fmt(a.of)} ›</span></div>${rungChips(s, a) || bar(a.now, a.of, "var(--gold)")}` : `<span class="small" style="display:block;margin:4px 0 0">Every ambition of this chapter is done.</span>`}${next ? `<span class="small gold" style="display:block">The next chapter opens when this season ends.</span>` : ""}</button></div>`;
}
// v5.4.0: the small book with the lock. What the Chronicle says, and what happened, and who knows
function bookCard(s) {
  const L = BL.houseBook(s);
  return `<div class="card"><h2>The house book</h2><p class="small muted" style="margin:0 0 6px">What the Chronicle doesn't say. Only the family reads this.</p>${L.map(x => `<div class="chron"><p>${esc(x.t)}<small>${esc(x.d)}${x.by !== s.hero.name ? ` · written by ${esc(x.by)}` : ""}</small></p></div><p class="small" style="margin:0 0 2px"><span class="dim">The Chronicle:</span> ${esc(x.pub)}</p><p class="small" style="margin:0 0 12px"><span class="dim">Who knows:</span> ${esc(x.who.join(", ") || "nobody else")}. ${x.out ? "It's out." : esc(x.risk)}</p>`).join("")}</div>`;
}
function chapCard(s) {
  const P = s.chap; if (!P || !P.cur) return "";
  const c = P.cur, A = BL.chapAmbitions(s), pin = BL.chapPinned(s);
  const amb = A.map((a, i) => `<div class="amb${a.done ? " done" : ""}" data-amb="${a.id}"><div class="hrow small"><span class="grow">${a.done ? "✓ " : ""}${esc(a.name)}</span>${a.done ? "" : a.of > 1 ? `<span class="dim">${fmt(a.now)} / ${fmt(a.of)}</span>` : ""}${a.done ? "" : pin && pin.id === a.id ? `<span class="pill">Chasing</span>` : `<button class="chip" data-a="chpin" data-id="${a.id}">Chase</button>`}</div>${a.done || a.of < 2 ? "" : bar(a.now, a.of, "var(--gold)")}</div>`).join("");
  const moments = (x) => { const L = BL.chapEntries(s, x).filter(e => e.big); return L.length ? L.slice(-8).map(e => `<p>${esc(e.t)}<small>${esc(e.d)}</small></p>`).join("") : `<p class="small muted">Nothing written down.</p>`; };
  const past = P.list.slice().reverse().map(x => fold("chap-" + x.n, `<b>${x.n} · ${esc(x.title || x.name)}</b> <span class="dim small">${esc(BL.chapYears(s, x))}</span>`, `<p class="small" style="margin:0 0 6px">${esc(x.ruler ? `${x.ruler}: ` : "")}${esc(x.how)}.${x.got ? ` ${x.got} ambition${x.got === 1 ? "" : "s"} fulfilled.` : ""}${x.left && x.left.length ? ` Left undone: ${esc(x.left.slice(-3).map(t => t.charAt(0).toLowerCase() + t.slice(1)).join("; "))}.` : ""}</p><div class="chron">${moments(x)}</div>`));
  // v7.8.0: the chapter, and what you're after. Its years, its scenes and when it ends are behind the "i"
  return `<div class="card"><h2>${esc(c.name)} <span class="pill">${c.n}</span> ${ibtn("i-chap")}</h2>${itxt("i-chap", `Chapter ${c.n}, ${esc(BL.chapYears(s, c))}${C.BEATS && C.BEATS[c.kind] ? `. Scene ${Math.min(c.beats || 0, C.BEATS[c.kind].length)} of ${C.BEATS[c.kind].length}` : ""}. ${esc(C.CHAPTERS[c.kind].goal)} Fulfil an ambition for +5 renown. The one you chase is the one your advisers talk about.`)}${amb}</div>
    ${past.length ? `<div class="card"><h2>Earlier chapters</h2>${more("chaps", past, 3)}</div>` : ""}`;
}
const actName = id => { const a = BL.actions(S).find(x => x.id === id); return a ? a.name : ({ contracts: "A contract", rideout: "Rode out to the fallen", trouble: "Trouble", siege_storm: "Stormed the walls", siege_night: "Sent the dead over the walls", siege_lift: "Lifted the siege", siege_supply: "Changed supply", siege_burn: "Burned supplies", siege_seize: "Seized supplies", siege_starve: "The siege goes on", drill: "Drill" }[id] || id); };
/* v0.6.6: your actions sit in groups that open as pop-ups (Renzio asked) */
const ACT_GROUPS = [["train", "Train", ["train_sword", "train_art", "train_mind", "train_fire", "seek", "study", "labour"]], ["venture", "Fight and explore", ["pit", "delve", "hunt", "adventure", "wilds", "dig", "raisesmith", "gloam"]], ["court", "Court and intrigue", ["hold_court", "scheme", "feast", "hunt_guest", "root_cult"]], ["low", "Lie low", ["cover", "rest"]]];
// v1.5.7/v1.5.8: what you had before a contract or a venture, for the results pop-up
const HOLLOW_ACTS = ["hollowexplore", "hollowiron", "hollowcall", "hboard"];   // v3.5.0: + the Hollow board   // v1.6.8 (Renzio): your own trips down are shown with your dead
const VENTURE = new Set(ACT_GROUPS.find(g => g[0] === "venture")[2].concat(HOLLOW_ACTS));
const COURTLY = new Set(ACT_GROUPS.find(g => g[0] === "court")[2]);   // v1.5.9 (Renzio): court and intrigue get a results pop-up too
// v1.6.1 (Renzio: "the results pop-up should show everywhere I do something"): a deed's result gets the same pop-up
const REFUSED = /^(Needs|Not enough|You don't|You have no|You can't|You need|Only |Can't|Cannot|No |None |That won't|Your smiths don't|Choose|Nobody|Nothing|They won't|They're already|Already|It costs|Too )/;
const cresKind = id => VENTURE.has(id) ? "venture" : COURTLY.has(id) ? "court" : null;
/* v2.0.1 (Bloodline 2.0, phase 1): every action previews what it costs, its odds and what changes (preview.js plays it out on
   copies of your game). The slot is drawn empty and filled just after, one at a time, so a page never waits on the sums. */
const PV = new Map(), PICKS = new Set(["contracts", "delve", "hunt", "drill", "study", "war", "scheme", "trouble", "cover", "adventure", "wilds", "dig", "gloam", "hunt_guest", "hboard"]);
const pvKey = (s, id, o) => [s.turn, BL.slotsLeft(s), Math.floor(s.gold), Math.round(s.hero.hp), Math.round(s.hero.mana || 0), s.title, id, JSON.stringify(o || {})].join("|");
// pickers: the simple ones (where to delve, which lair, which land, how to cover your tracks...) get a one-line preview in each button
const GO_OPT = { delve: d => ({ site: d.o }), hunt: d => ({ lair: d.o, party: +d.p || 0 }), wilds: d => ({ land: d.o }), dig: d => ({ dead: d.o === "dead" }), cover: d => ({ how: d.o }) };
const FORGE_WAY = { holy: ["Holy fire, by your own hands", "Fire S, 30 mana. Burn it clean and forge it yourself: no one sees, and +2 on the blade."], iron: ["Clean iron", "From a melted blade. No cleansing needed."], fire: ["Burn it clean with your Fire", "Fire D rank, 30 mana. Three nights alone. Someone may see."], church: ["Have a priest bless the fire", "600 gold more. He'll ask where the iron came from."], taint: ["Forge it raw", "Never cleansed. It cuts harder, and draws the Gloam on."] };
/* ---------- v0.2a: home cards ---------- */
const HNm = id => C.HOLDINGS[id].name.replace(/^the /, "The ");
const opColor = op => op >= 60 ? "#74c487" : op >= 40 ? "#d8ac3c" : op >= 25 ? "#e3a44a" : "#ea6767";
const opBar = op => `<div class="opbar"><i style="width:${Math.max(3, Math.min(100, op))}%;background:${opColor(op)}"></i></div>`;
// 16 Dec (Renzio): a legendary knight's own page before you choose: what they're known for, build, weapon, house
const legP = (s, l) => BL.legendLook(s, l);

// v1.8.29 (Renzio): the odds of storming, and how long waiting takes
const oddCls = d => /easy|likely/i.test(d) ? "good" : d === "Even" ? "" : "bad";   // v5.3.0: one colour for one chance, on every page
const stormPill = O => `<span class="pill ${oddCls(O.diff)}" data-odds="${O.win}">${O.diff}${pn(O.win)}</span>`;
/* folding sections that remember whether they're open */
const OPEN = load("bl-open") || {};
// v2.1.1 (tiers you can feel): one chip for a lord's opinion: the tier, the number small, and (on their own page) what the tier does
const opChip = (op, does) => { const T = BL.opTierOf(op); return `<span class="pill ${T.cls}" data-tier="${T.name}">${T.name}</span> <span class="tiny dim">${Math.round(op)}</span>${does ? `<div class="tiny dim">${esc(T.does)}</div>` : ""}`; };
/* v8.1.0 (Renzio): a bond you can read. Six pips and a word, the same for a great house, somebody else's lord and your own; tap it for the rest.
   k: "h:house" or "l:keep". pips: just the picture and the word (for rows that open something else). bwd: the word in a sentence */
const BCOL = { bad: "#ea6767", warn: "#e3a44a", "": "#d8ac3c", good: "#74c487" };
const bondPips = (b, sm) => `<span class="bpips${sm ? " sm" : ""}" role="img" aria-label="${esc(b.word)}: ${b.n + 1} of 6">${C.BOND.map((_, i) => `<i style="${i <= b.n ? `background:${BCOL[b.cls]};border-color:${BCOL[b.cls]}` : ""}"></i>`).join("")}</span>`;
const pips = (s, k, word) => { const b = BL.bondOf(s, k); return b ? `<span class="bondw" data-bond="${b.n}">${bondPips(b, 1)}${word ? `<b style="color:${BCOL[b.cls]}">${esc(b.word)}</b>` : ""}</span>` : ""; };
const bondBtn = (s, k) => { const b = BL.bondOf(s, k); return b ? `<button class="bondm" data-a="bond" data-k="${k}" data-bond="${b.n}">${bondPips(b)}<b style="color:${BCOL[b.cls]}">${esc(b.word)}</b><span class="dim" aria-hidden="true">›</span></button>` : ""; };
const bwd = (s, k) => { const b = BL.bondOf(s, k); return b ? `${b.word} (${b.op})` : ""; };
function sheetBond(s) {
  const q = V.bond && BL.bondCard(s, V.bond), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!q) return `<h2>Nobody there</h2>${back}`;
  const b = q.b, f = q.fight, men = f.lo === f.hi ? fmt(f.lo) : `${fmt(f.lo)} to ${fmt(f.hi)}`, arms = q.house ? C.HOUSES[q.h].banner : BL.lordArms ? BL.lordArms(q.by, s) : q.by.banner, row = (t, x) => x ? `<dt>${t}</dt><dd>${x}</dd>` : "";
  return `<h2 class="swh"><span style="line-height:0;flex:none">${bannerSVG(arms, 30)}</span><span>${esc(q.name)}</span></h2><div class="bondbig" data-bond="${b.n}">${bondPips(b)}<b style="color:${BCOL[b.cls]}">${esc(b.word)}</b> <span class="small dim">${b.op}</span></div>
    <p class="small" style="margin:6px 0 8px">${esc(b.does)}</p><dl class="kv">${row("Fight for you", `<b data-fight="${f.w}" style="color:${BCOL[f.w === "yes" ? "good" : f.w === "maybe" ? "warn" : "bad"]}">${f.w === "yes" ? "Yes" : f.w === "maybe" ? "Maybe" : "No"}</b>${f.w !== "no" && f.hi ? `, ${b.kind === "sworn" ? "" : "about "}${men} men` : ""}${f.why ? `<div class="tiny dim">${esc(f.why)}</div>` : ""}`)}${row("Never against", q.never.map(esc).join(", "))}${row("In the way", q.way.map(esc).join(" "))}${row("How it is", !q.house && BL.overlordLine ? esc(BL.overlordLine(s, V.bond.slice(2))) : "")}${row("Brings you closer", q.near.map((t, i) => esc(i ? t.charAt(0).toLowerCase() + t.slice(1) : t)).join(", "))}</dl>
    ${q.war || q.oath ? `<p class="small muted" style="margin:8px 0 0">${esc([q.oath, q.war].filter(Boolean).join(" "))}</p>` : ""}${!q.house && s.ovl && s.ovl.id === V.bond.slice(2) && BL.overOf(s) ? (w => `<button class="btn" data-a="overgo" ${w ? "disabled" : ""}><b>Go and see ${q.by.sex === "f" ? "her" : "him"}</b>${w ? `<span>${esc(w)}</span>` : ""}</button>`)(BL.overCan(s)) : ""}${q.house || b.kind === "sworn" ? "" : swBtn(s, V.bond)}${q.house ? wantBox(s, "g:" + q.h) : ""}${back}`;
}
// v2.8.22: a short name for tight labels: "Ser Garran Holt" -> Garran, "the Pale Envoy" -> Envoy (was "the")
const shortNm = n => { const w = String(n || "").split(" "); return /^the$/i.test(w[0]) && w.length > 1 ? w[w.length - 1] : BL.given(n); };
const fold = (k, summary, body, cls = "") => `<details class="fold ${cls}" data-k="${k}" ${OPEN[k] ? "open" : ""}><summary>${summary}</summary><div class="fold-body">${body}</div></details>`;
/* v0.6.6: card intros sit behind a small ⓘ */
const ibtn = k => `<button class="ibtn${OPEN[k] ? " on" : ""}" data-a="info" data-k="${k}" aria-label="More">i</button>`;
const itxt = (k, t) => OPEN[k] ? `<p class="tiny dim itxt">${t}</p>` : "";
// v1.8.34: a long list shows its first few, the rest folded under "N more"
const lhWas = (k, was) => was != null ? !!was : k === "lh-" + BL.lesserHome(S);   // v7.10.2: your own region starts open
function more(key, rows, n = 6, slack = 1) { if (rows.length <= n + slack) return rows.join("");   // v2.0.2 (rule 4): lists longer than 6 fold
  return rows.slice(0, n).join("") + `<details class="fold" data-k="more-${key}" ${OPEN["more-" + key] ? "open" : ""}><summary>${rows.length - n} more</summary><div class="fold-body">${rows.slice(n).join("")}</div></details>`; }
/* v1.8.34 (Renzio, 17 Dec: "make everything neater, pages and separations, not all that content at once"): a long pop-up
   split into pages. groups: [[id, label, html, count]]; empty groups are dropped; one group shows without tabs.
   The page you were on is remembered per pop-up (V.ptab[key]). */
function ptabs(key, groups, opt = {}) {
  const G = groups.filter(g => g && g[2]); if (!G.length) return opt.empty || ""; if (G.length === 1 && !opt.always) return G[0][2];
  V.ptab = V.ptab || {}; const cur = G.find(g => g[0] === V.ptab[key]) || G.find(g => g[0] === opt.first) || G.find(g => g[3] > 0) || G[0];
  return `<div class="seg ptabs" data-ptabs="${key}">${G.map(g => `<button data-a="ptab" data-k="${key}" data-v="${g[0]}" class="${g === cur ? "on" : ""}">${esc(g[1])}${g[3] != null ? ` <span class="ptn">${g[3]}</span>` : ""}</button>`).join("")}</div><div data-page="${key}:${cur[0]}">${cur[2]}</div>`;
}
document.addEventListener("toggle", e => { const d = e.target; if (d.tagName === "DETAILS" && d.dataset.k) { const k = d.dataset.k, lh = /^lh-/.test(k); if (lh && (!d.isConnected || !S || lhWas(k, OPEN[k]) === d.open)) return; OPEN[k] = d.open ? 1 : 0; store("bl-open", OPEN); if (lh) lhSettle(k.slice(3)); } }, true);
// v1.7.7 (Renzio): when some of your men are out on a job, show who's free first, under its own subheading
// v1.7.7 (Renzio's pick): one Officers section at the top of each company: who leads each kind, lieutenants, and the buttons
let OFFSEC = 0, INFOLD = 0;
// v1.7.9 (Renzio: captain shown once, cleaner): a Captain block and a Lieutenants block, one row per person, buttons beside who they act on
// v1.8.0 (Renzio): under each kind a Captain row and a Lieutenants row; each opens a pop-up; one card per person
// v5.3.0: who taught them, what they were asked, and what you promised
const servedLines = k => { const L = BL.officerLines ? BL.officerLines(k) : [], M = (k.mem || []).slice().reverse(); return `${L.map(t => `<p class="small" style="margin:2px 0;color:var(--gold)">${esc(t)}</p>`).join("")}${M.length ? fold("mem-" + k.id, `<span class="small">What they remember</span>`, M.map(m => `<p class="small muted" style="margin:3px 0">${esc(BL.memLine(m, S))}</p>`).join("")) : ""}`; };
const personCard = (s, k, chips, cls) => { const first = esc(BL.given(k.name));
  const hurt = k.held && BL.heldBy ? `<p class="small" style="margin:2px 0;color:var(--bad)">${esc(BL.heldBy(s, k))}.</p>` : BL.hurt && BL.hurt(s, k) ? `<p class="small" style="margin:2px 0;color:var(--bad)">Wounded, back in ${k.hurt - s.turn} season${k.hurt - s.turn === 1 ? "" : "s"}.</p>` : "";
  return `<div class="pcard${cls ? " " + cls : ""}"><div class="orow"><b>${esc(k.name)}</b><span class="pill">cmd ${BL.cmdOf ? BL.cmdOf(k) : k.skill || 1}</span></div>
    <p class="small muted" style="margin:2px 0 4px">${k.age || "?"} · ${BL.buildText ? esc(BL.buildText(k)) + " · " : ""}Sword ${R[k.sword || 0]} · ${esc(BL.bondTier(k.bond || 0))} (${Math.round(k.bond || 0)}) · ${k.battles || 0} battle${k.battles === 1 ? "" : "s"}</p>${hurt}
    ${(k.known || []).map(tr => `<p class="small" style="margin:2px 0"><b>${esc(C.CAPTAIN_TRAITS[tr].name)}</b> <span class="muted">${esc(C.CAPTAIN_TRAITS[tr].desc)}</span></p>`).join("")}${(k.traits || []).length > (k.known || []).length ? `<p class="small dim" style="margin:2px 0">There's something about ${first} you haven't worked out yet.</p>` : ""}${servedLines(k)}
    ${chips ? `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${chips}</div>` : ""}</div>`; };
const kindOf = (s, id) => { const c = s.companies.find(x => x.id === id); if (!c) return null; const k = kindKey(c); return s.companies.filter(x => kindKey(x) === k && BL.ownCo(x) && (x.men > 0 || x.id === id)).sort((a, b) => (a.splitOff ? 1 : 0) - (b.splitOff ? 1 : 0)); };
const ltBlock = (s, c, L) => `<div class="olab">Lieutenants${L.length ? ` <span class="dim">${L.length}</span>` : ""}</div>
    ${L.map((l, i) => `<div class="pcard"><div class="orow"><span>${esc(l.name)} <span class="small dim">cmd ${l.skill || 1}</span></span></div><div class="row" style="gap:6px;margin:4px 0 0">${dubChip(s, `lt:${c.id}:${i}`, l, 1)}<button class="chip" data-a="ltpromote" data-id="${c.id}" data-i="${i}">Make captain</button></div></div>`).join("") || '<p class="small dim" style="margin:0 0 4px">None yet.</p>'}
    ${L.length < 4 ? `<div class="row" style="margin-top:4px"><button class="chip" data-a="capraise" data-id="${c.id}" data-lt="1">Add a lieutenant</button></div>` : ""}`;
const capDetails = (s, c, k) => { const first = n => esc(BL.given(n)), L = c.lts || [];
  const hurt = k.held && BL.heldBy ? `<p class="small" style="margin:2px 0;color:var(--bad)">${esc(BL.heldBy(s, k))}.</p>` : BL.hurt && BL.hurt(s, k) ? `<p class="small" style="margin:2px 0;color:var(--bad)">Wounded, back in ${k.hurt - s.turn} season${k.hurt - s.turn === 1 ? "" : "s"}.</p>` : "";
  const lab = c.band && c.lead ? "Commander" : k.acting ? "Lieutenant, standing in" : "Captain";
  return `<div class="olab">${lab}</div><div class="pcard cap"><div class="orow"><b>${esc(k.name)}</b><span class="pill">cmd ${BL.cmdOf ? BL.cmdOf(k) : k.skill || 1}</span></div>
    <p class="small muted" style="margin:2px 0 4px">${k.age || "?"} · ${BL.buildText ? esc(BL.buildText(k)) + " · " : ""}Sword ${R[k.sword || 0]} · ${esc(BL.bondTier(k.bond || 0))} (${Math.round(k.bond || 0)}) · ${k.battles || 0} battle${k.battles === 1 ? "" : "s"}</p>${hurt}
    ${(k.known || []).map(tr => `<p class="small" style="margin:2px 0"><b>${esc(C.CAPTAIN_TRAITS[tr].name)}</b> <span class="muted">${esc(C.CAPTAIN_TRAITS[tr].desc)}</span></p>`).join("")}${(k.traits || []).length > (k.known || []).length ? `<p class="small dim" style="margin:2px 0">There's something about ${first(k.name)} you haven't worked out yet.</p>` : ""}
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${dubChip(s, "cap:" + c.id, k, 1)}<button class="chip" data-a="capopen" data-id="${c.id}">Replace</button><button class="chip" data-a="capdismiss" data-id="${c.id}">Back to the ranks</button></div></div>
    ${k.acting ? "" : ltBlock(s, c, L)}`; };
// v1.7.7 (Renzio): one compact line per kind with the full count (mid-season halves shown as one), details behind a tap
const kindKey = c => [c.type, c.house ? 1 : 0, c.band || "", c.levy ? 1 : 0, c.offer ? 1 : 0].join("|");
/* v1.5.2 (Renzio): the barracks, and the mix they train: spears, archers, horse */
const barMixLab = m => `Spears ${m.infantry}% · archers ${m.archers}% · horse ${m.cavalry}%`;
const barLine = K => K.next ? `At current funds · ${fmt(K.next)} recruits · ${fmt(K.cost)} gold` : K.room ? "Idle · check local limits and gold." : "Idle: your household is full.";
// v1.8.1: death knights pop-up: the list, or one knight's card
// v9.0.0: what a death knight is good for, and why it's theirs (gifts.js)
const dkGiftLine = (s, n) => { const g = BL.giftOf && BL.giftOf(s, n); return g ? `<p class="small" style="margin:4px 0"><b>${esc(g.n)}</b>${g.on > 1 ? ' <span class="pill hollow">Grown</span>' : ""} ${esc(g.d)} <span class="muted">${esc(g.why)}${g.on ? "" : ` From ${C.UB_RANKS[1][1]}, at ${C.UB_RANKS[1][0]} battles.`}</span></p>` : ""; };
const dkCard = (s, n, i, M) => { const H = BL.ub(s); return `<div class="pcard"><div class="orow"><b>${esc(n)}</b><span class="pill ${n === M ? "gold" : "hollow"}">${n === M ? "Marshal" : esc(BL.ubTitle(H.dkXp[i] || 0))}</span></div><p class="small muted" style="margin:2px 0 6px">Death knight · ${esc(BL.ubTitle(H.dkXp[i] || 0))} · ${Math.floor(H.dkXp[i] || 0)} battle${Math.floor(H.dkXp[i] || 0) === 1 ? "" : "s"}${C.UB_RANKS[BL.ubRank(H.dkXp[i] || 0) + 1] ? ` · ${C.UB_RANKS[BL.ubRank(H.dkXp[i] || 0) + 1][1]} at ${C.UB_RANKS[BL.ubRank(H.dkXp[i] || 0) + 1][0]}` : ""}<br>Leading the dead: ${esc(C.DK_LEAD[BL.ubRank(H.dkXp[i] || 0)].text)}</p>${dkGiftLine(s, n)}${V.dkRen === i ? `<div class="row" style="gap:6px;margin-bottom:6px"><input ${NAMEBOX} id="dkname" maxlength="32" value="${esc(n)}" style="flex:1"><button class="btn center" data-a="dkname" data-i="${i}"><b>Save</b></button></div>` : `<button class="chip" data-a="dkren" data-i="${i}" style="margin-bottom:6px">Rename</button>`}${n === M ? "" : `<button class="btn center" data-a="marshal" data-n="${esc(n)}"><b>Name ${esc(BL.given(n))} marshal</b></button>`}</div>`; };
/* v0.6.6: sections inside a tab. One part at a time, picked from a row of pills. */
function sections(s, tab, list) {
  const L = list.filter(x => x[2] && x[2].trim()); if (L.length <= 1) return L.map(x => x[2]).join("");
  V.sec = V.sec || {}; let cur = V.sec[tab]; if (!L.some(x => x[0] === cur)) cur = L[0][0];
  return `<div class="secs" role="tablist">${L.map(([k, n]) => `<button data-a="sec" data-t="${tab}" data-v="${k}" role="tab" class="${k === cur ? "on" : ""}">${esc(n)}</button>`).join("")}</div>${L.find(x => x[0] === cur)[2]}`;
}
/* ---------- v0.3a: the court ---------- */
const traitPills = (list, T) => list.map(t => `<span class="pill" title="${esc(T[t].desc)}">${esc(T[t].name)}</span>`).join(" ");
// v0.6.6: the council around a table. Tap a seat to manage it.
const SEAT_SHORT = { keeper: "1st Pillar", watch: "Watch", hand: "Hand", treasurer: "Coin", marshal: "Marshal", spymaster: "Spies", justice: "Justice", scholar: "Scholar" };
/* v0.6.6: each seat's symbol, drawn on a 24-unit grid (stroke only) */
const SEAT_ICON = {
  hand: "M8 12.5V5.2a1.4 1.4 0 0 1 2.8 0V11 M10.8 11V3.7a1.4 1.4 0 0 1 2.8 0V11 M13.6 11V5a1.4 1.4 0 0 1 2.8 0v6.2 M16.4 9a1.4 1.4 0 0 1 2.8 0v5.5a7 7 0 0 1-7 7h-.6a6.5 6.5 0 0 1-5.4-2.9L3.6 14a1.5 1.5 0 0 1 2.4-1.8L8 14.6",
  treasurer: "M5 6.5a7 2.5 0 1 0 14 0a7 2.5 0 1 0-14 0 M5 6.5v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4 M5 10.5v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4 M5 14.5v3c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-3",
  marshal: "M4.5 4.5L15 15 M19.5 4.5L9 15 M12.5 17.5l5-5 M11.5 17.5l-5-5 M16 16l3.5 3.5 M8 16l-3.5 3.5",
  spymaster: "M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
  justice: "M12 3v17 M7.5 20.5h9 M4 6.5h16 M12 3.5l-1 1.5h2z M6 6.5l-3 7h6z M18 6.5l-3 7h6z M3 13.5a3 2 0 0 0 6 0 M15 13.5a3 2 0 0 0 6 0",
  keeper: "M5.5 5h13 M6 5c-1.6 0-2.2-1.9-.8-2.4 M18 5c1.6 0 2.2-1.9.8-2.4 M8 3h8 M8.5 7h7 M9 7v11.5 M15 7v11.5 M12 7v11.5 M7.5 18.5h9 M6.5 21h11 M7 18.5V21 M17 18.5V21",
  pillar: "M7 4.5h10 M8 4.5V3h8v1.5 M8.5 6.5h7 M9 6.5v12 M15 6.5v12 M12 6.5v12 M7.5 18.5h9 M6.5 21h11 M7 18.5V21 M17 18.5V21",
  watch: "M10 4.5a2 2 0 0 1 4 0 M8.5 6.5h7 M9 6.5L7.8 9v7.5L9 19h6l1.2-2.5V9L15 6.5 M7.5 20.5h9 M12 10.5c-1.4 1.6-1.4 3.4 0 4.6 1.4-1.2 1.4-3 0-4.6z",
  scholar: "M12 6.5C10 4.8 7 4.5 3 5v13c4-.5 7-.2 9 1.5 M12 6.5c2-1.7 5-2 9-1.5v13c-4-.5-7-.2-9 1.5z M12 6.5v13 M6 8.5c1.6-.1 3 .1 4 .6 M6 11.5c1.6-.1 3 .1 4 .6 M14 9.1c1-.5 2.4-.7 4-.6 M14 12.1c1-.5 2.4-.7 4-.6"
};
if (window.BLM) { window.BLM.art = { SEAT_ICON, bannerSVG }; }   // v1.3: the replays draw commanders with the council symbols and crests
const seatIcon = (k, x, y, col) => SEAT_ICON[k] ? `<path d="${SEAT_ICON[k]}" transform="translate(${x - 13.8} ${y - 13.8}) scale(1.15)" fill="none" stroke="${col}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>` : "";
const initials = n => String(n).replace(/^(Ser|Lady|Lord|Brother|Sister|Mother|Old) /, "").split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase();
/* ---------- v0.3b: marriages and missions ---------- */
const spTraits = p => p.traits.filter(t => !C.SPOUSE_TRAITS[t].hidden || (p.known || []).includes(t));
const nm1 = n => BL.given(n);
// v1.8.33 (Renzio: "separate areas instead of one super long list"): pages. Pick an area (beasts, ruins, long roads),
// then a place (with the best odds any company gives), then who rides with you.
const ADV_AREAS = [["beasts", "Beasts", t => /^lair:/.test(t.key)], ["ruins", "Ruins", t => !/^lair:/.test(t.key) && !(t.left > 1)], ["roads", "Long roads", t => !/^lair:/.test(t.key) && t.left > 1]];
/* ---------- v0.4: the dynasty ---------- */
// v1.4.3 (Renzio): full names, with sex and age underneath; a married daughter would carry her husband's house name (k.wedHouse)
const kidFull = (s, k) => { const sur = k.wedHouse && C.HOUSES[k.wedHouse] ? C.HOUSES[k.wedHouse].name : k.wedName ? k.wedName : s.house ? s.house.name : ""; return sur && !k.name.includes(" ") ? `${k.name} ${sur}` : k.name; };
const kidLine = (s, k) => { const a = BL.kidAge(s, k); return `${k.sex === "f" ? "Daughter" : "Son"}, ${a || "under a year"}${a ? "" : ""}`; };
/* v1.4.2 (Renzio): what your heir would start with today (your blood, their teachers, their own training) and stepping down */
const xpRank = (xp, T) => { let r = 0; for (let i = 0; i < T.length; i++) if (xp >= T[i]) r = i; return r; };
/* ---------- v0.5: the darkness ---------- */
const DN = () => cap1(C.DARK_NAME);
/* ---------- v0.5 part 2: court depth ---------- */
// v1.6.0: lady lords were "his" in old text
const herFix = (s, id, txt) => { const L = s.realm && s.realm.hold[id] && s.realm.hold[id].lord; return L && L.sex === "f" ? String(txt).replace(/\bhis\b/g, "her").replace(/\bHis\b/g, "Her").replace(/\bhim\b/g, "her").replace(/\bhe\b/g, "she") : txt; };
const cap1 = t => t == null ? missing("a word with nothing in it") : String(t).charAt(0).toUpperCase() + String(t).slice(1);
/* v7.10.3 (Renzio): a missing detail never closes a page. On a person's page every line stands on its own: a line with nothing to show is left out and
   the rest opens. It isn't hidden from us: it's logged as an error, and every phone test fails on one */
const missing = (what, e) => { V.lastErr = `${APP_VERSION} ${V.sheet || V.tab}: missing ${what}${e ? ` ${e.stack || e}` : ""}`.slice(0, 1500); console.error(`MISSING on ${V.sheet || V.tab}: ${what}${e ? ` (${e.message || e})` : ""}`); return ""; };
const bit = (fn, what) => { let h; try { h = fn(); } catch (e) { return missing(what || "a line", e); } const t = String(h).replace(/<[^>]*>/g, " "), m = h == null ? "a line" : /\b(undefined|NaN)\b|\[object Object\]/.exec(t); return m ? missing(what || `in "${t.trim().slice(0, 60)}"`) : h; };
const kv = (dt, fn, at = "") => { const h = bit(fn, dt); return h === "" ? "" : `<dt>${dt}</dt><dd${at}>${h}</dd>`; };
/* v0.6.9: a candidate's file. Accolades, the skill the seat needs, and their story. No loyalty meter: a hidden flaw shows only
   as a small tell woven into the story (and not always). Your spymaster, asking around or the Mind tell you plainly. */
const SEAT_SKILL = { hand: "Statecraft", treasurer: "Head for numbers", marshal: "Command", spymaster: "Cunning", justice: "Law and judgement", scholar: "Learning" };
const ACCOLADES = {
  hand: ["Ran a great house's affairs through a winter of plague", "Talked two feuding lords out of a war", "Kept a dying lord's lands whole until his son came of age"],
  treasurer: ["Kept a merchant house's books for ten years without a missing penny", "Found the leak in a lord's salt tolls", "Paid off a castle's debts in three harvests"],
  marshal: ["Held a ford against raiders with forty men", "Drilled a lord's levies into something like soldiers", "Brought a garrison through a siege with no mutiny"],
  spymaster: ["Knew of a plot against their old lord a month before it moved", "Speaks the cant of three cities' thieves", "Has never once been seen arriving anywhere"],
  justice: ["Hanged a lord's own nephew when the law said so", "Settled a border quarrel that had lasted forty years", "Cleared the river road of outlaws in a summer"],
  scholar: ["Copied the Annals of the First Kings by hand", "Corresponds with half the libraries of the realm", "Taught two great houses' children their letters"],
  wall: ["Won the lists at Harrowgate, and was gracious about it", "Held a bridge alone while their lord got away", "Has never lost a duel to first blood", "Rode down an outlaw band with six men"]
};
const TELLS = {
  greedy: ["Wears rings worth more than a year's wages.", "Asks, before anything else, what the seat pays."],
  ambitious: ["Asks a lot of questions about who sits where at your table.", "Talks about their old lord in the past tense, though he's alive."],
  zealous: ["Never misses dawn prayers, and asks whether your chapel is kept.", "Carries a Hierarch's letter of thanks everywhere."],
  zealot: ["Keeps a prayer book in their saddlebag, worn soft.", "Spoke well, once, of the last witch-burning at Kingsreach."],
  lazy: ["Their last master says they 'never once worked past supper'.", "Came three days later than they said they would."],
  bitter: ["Their last lord forgot their name at a feast. They haven't.", "Still talks about a reward that never came."],
  ruthless: ["Their last lord's prisoners rarely reached a trial.", "Smiles at the wrong moments in the old stories."],
  honourable: ["Turned down a bribe at the lists, loudly.", "Left a rich lord's service over a broken oath."]
};
const NEUTRAL = ["Keeps a dog that follows them everywhere.", "Writes to their mother every month.", "Laughs easily and drinks little.", "Has a scar they won't talk about.", "Rises before the servants.", "Collects old maps."];
const hsh = (id, n) => { let h = (+id || 0) * 2654435761 % 4294967296; return Math.floor((h / 4294967296) * n); };
// v1.8.30 (Renzio): every keep's source, with what it does and its own building
const srcPill = id => { const k = BL.srcOf ? BL.srcOf(id) : C.HOLDING_RES[id], R0 = C.RESOURCES[k] || { name: k }; return `<span class="pill ${k === "gold" ? "gold" : ""}" data-srcpill="${esc(k)}">${esc(R0.name)}</span>`; };
const srcBuildTxt = (s, id) => { const b = BL.srcBuilding && BL.srcBuilding(id); if (!b) return ""; const st = s.realm.hold[id].build && s.realm.hold[id].build[b]; return ` Its building: ${C.BUILDINGS[b].name}${st === 1 ? " (built)" : st && st.left ? ` (${st.left} season${st.left === 1 ? "" : "s"} left)` : ""}.`; };
const srcLine = (s, id) => BL.srcText ? `<div class="small" style="margin-top:2px">${srcPill(id)} <span class="muted">${esc(BL.srcText(id).replace(/^[A-Za-z]+: /, ""))}</span></div>` : "";
/* v1.8.32 (Renzio): the living world. A fallen house's family, in your hands; the houses' lords rising against their liege. */
const ROLE2 = { heir: "Heir", spouse: "Lady of the house", child: "Younger child" };
/* v0.7.5: the King's court, the legends, and each great house's key people */
function legendOath(s, l) {
  if (l.at === "king" && BL.oldGuardWaits && BL.oldGuardWaits(s)) return "The old King's Crownguard, waiting for your word";
  if (l.at === "king") return s.kc && s.kc.lc === l.id ? "Crownguard · Lord Commander" : "Crownguard";
  if (l.at === "hero") return "You";
  if (l.at === "you") return BL.legendWaits(s, l) ? "Yours · waiting for a seat" : "Your Pillars";
  if (l.at === "free" || l.at === "hedge") return l.retired ? "Retired · no lord" : "Free-roaming";
  return BL.legendServes(s, l);
}
const legendRow = (s, l, btn) => `<div class="co"><div class="top"><b>${esc(l.name)}, ${esc(l.epithet)}</b><span class="pill ${l.at === "you" || l.at === "hero" ? "gold" : ""}">${esc(`Sword ${C.RANKS[l.sword]}`)}</span></div><p class="small muted" style="margin:2px 0 4px"><b class="gold">${esc(legendOath(s, l))}</b> · Age ${BL.legendAge(s, l)}. ${l.deed ? `Who ${esc(l.deed)}. ` : ""}${BL.legendLook(s, l).blade ? "Carries Embertide. " : ""}</p>${btn && !["you", "hero", "free"].includes(l.at) ? (() => { const why = BL.canCourtLegend(s, l); return `<button class="btn" data-a="courtlegend" data-id="${l.id}" ${why ? "disabled" : ""}><b>Try to win ${esc(BL.given(l.name))} over</b><span>${why ? esc(why) : `300 gold. That they come: ${chW(BL.courtLegendOdds(s, l) * 100, 1)}.${l.halloran ? " A Halloran's oath is to Starcrest first." : ""}`}</span></button>`; })() : ""}</div>`;
/* v0.6.9: a great house's lore, from the map or the Houses list */
const ROLE = { head: "Head of the house", spouse: "Spouse", heir: "Heir", child: "Child", widow: "Widowed" };
const R2 = C.RANKS;
/* v1.5.1 (Renzio: "hard to move, not seamless like the army slider"): the share slider moves by 1% and updates in place while you drag */
const sumShareLab = sh => sh < 0 ? "your own pick" : sh === 0 ? "no dead, beasts only" : `${sh}% of the dead you can`;

/* ---------- free sheets ---------- */
function bannerEditor() {
  const b = V.banner;
  const sw = key => `<div class="swatches">${Object.keys(C.TINCTURES).map(t => `<button class="swatch ${b[key] === t ? "on" : ""}" style="background:${C.TINCTURES[t].hex}" data-a="bset" data-k="${key}" data-v="${t}" aria-label="${C.TINCTURES[t].name}"></button>`).join("")}</div>`;
  return `<div class="banner-preview">${bannerSVG(b, 110)}</div>
  <label class="lab">Field</label><div class="row">${Object.keys(C.FIELDS).map(f => `<button class="chip ${b.field === f ? "ok" : ""}" data-a="bset" data-k="field" data-v="${f}">${C.FIELDS[f].name}</button>`).join("")}</div>
  <label class="lab">Field colours</label>${sw("c1")}<div style="height:6px"></div>${sw("c2")}
  <label class="lab">Charge</label><div class="charges">${Object.keys(C.CHARGES).map(k => `<button class="${b.charge === k ? "on" : ""}" data-a="bset" data-k="charge" data-v="${k}" aria-label="${C.CHARGES[k].name}">${k === "none" ? '<span class="tiny">None</span>' : bannerSVG({ field: "plain", c1: "gules", c2: "gules", charge: k, c3: "bone" }, 34)}</button>`).join("")}</div>
  <label class="lab">Charge colour</label>${sw("c3")}
  <button class="btn center" data-a="brandom"><b>Random banner</b></button>`;
}
// 16 Dec (Renzio): a Back button pinned at the top left of every pop-up, doing what the page's own Back (or Done) does
function popBar(h) {
  if (h.startsWith('<div class="tdn only">')) return "";   // v7.8.0: big news has one button
  const all = [...h.matchAll(/<button([^>]*)>\s*<b>(Back|Done|Close|Cancel)<\/b>/g)].filter(m => /data-a="/.test(m[1]) && !/disabled/.test(m[1]));
  const m = all[all.length - 1], attrs = m ? m[1].replace(/\s*class="[^"]*"/, "").replace(/\s*style="[^"]*"/, "") : ' data-a="close"';
  return `<div class="popbar"><button class="popback"${attrs} aria-label="Back">‹ Back</button></div>`;
}
const isProvSeat = id => Object.values(C.PROVINCES).some(p => p.seat === id);
// v1.8.29 (Renzio): Send a lord shows its odds like the contract board, worked out the way the season rolls it (BL.campaignOdds)
const sendArgs = (O, t) => ({ lord: O.lord, with: (O.lords || []).slice(1), target: t, orders: O.orders || "careful", co: O.co ? +O.co : null, cos: O.co ? [+O.co] : [], wall: O.wall ? +O.wall : null });
const sendPill = (s, O, t) => { const A = BL.campaignOdds && BL.campaignOdds(s, sendArgs(O, t)); return A ? `<span class="pill ${oddCls(A.diff)}" data-sodds="${A.win}">${A.diff}${pn(A.win)}</span>` : ""; };
/* v0.7.6: each company does one job a season; pick who goes */
// v1.8.37: on a short job (the contract board, trouble) drilled companies are free too; a long contract leaves them home
const freeC = s => BL.freeCos(s, V.pick === "contracts" || V.pick === "trouble");
const drilledFree = (s, c) => (BL.used(s).cos || {})[c.id] === "drill";
const selMen = s => selCos(s).reduce((a, c) => a + c.men, 0);
// v1.3.9 (Renzio): before you're a lord it's all one company of yours; its parts are named by kind (infantry, archers, cavalry)
const oneCo = s => s.title < 4 && !!s.company;
// v1.3.9 (Renzio: "just say infantry"): parts are named by kind everywhere; after lordship, household or sellsword; twins get a number
const coLabel = (s, c) => { const grp = x => s.title >= 4 ? (x.levy ? "l" : x.band || (x.house ? "h" : "w")) : "", same = s.companies.filter(x => x.type === c.type && grp(x) === grp(c));
  const B = c.band && BL.bands ? BL.bands(s)[c.band] : null;   // v1.4: a free company's men go by its name
  const base = s.title >= 4 ? `${B ? cap1(B.name.replace(/^the /, "")) : c.levy ? "Levy" : c.house ? "Household" : "Sellsword"} ${C.UNITS[c.type].plural.toLowerCase()}` : C.UNITS[c.type].name;
  return base + twinTag(s, c, same); };
// v1.7.6 (Renzio: "why is it still 1, 2, 3?"): a kind only splits for the season when part of it went on a job; say so instead of numbering
let ROWSUB = 0;
/* v1.1.3 (Renzio): pick a night target knowing who they are: their liege and what that house thinks of you, what it costs
   you in trail, what it does to them, and warning tags (your wife's kin, an ally, a ward's family; at war with you is good) */
/* v1.1.4 (Renzio): the Recruit page shows the numbers live as you pick: gold now and after hiring, upkeep a season
   before and after (wages plus food), and how long it lasts. Amber when it's tight, red past what you can keep: the
   only hard stop is hiring men you'd be unable to pay and feed through next season. */
// v1.3.4: training asks first: where you stand, what this season gives, and Confirm / Cancel
const TRAIN_ASK = { train_sword: 1, train_art: 1, train_mind: 1, train_fire: 1, seek: 1 };
const oddsPill = (s, c, sh) => { const O = BL.contractOdds(s, c, sh, false, selCos(s).map(x => x.id)); return `<span class="pill ${oddCls(O.diff)}" data-codds="${esc(c.id)}">${O.diff}${pn(O.win)}</span>`; };
/* v1.4 (Renzio): the contract board. Pick who leads (you, your Marshal, the First Pillar or any captain), who rides with
   them as co-commanders, and how many of each kind go from your household, each free company and your other sellswords. */
const grpOf = (s, c) => s.title < 4 ? "you" : c.levy ? "levy" : c.band ? c.band : c.house ? "house" : "wage";
const grpName = (s, g) => g === "you" ? (s.company ? s.company.name : "Your company") : g === "house" ? "Household" : g === "levy" ? "Levies" : g === "wage" ? "Sellswords on wages" : ((BL.bands(s)[g] || {}).name || "Sellswords");
const kindName = c => C.UNITS[c.type] ? C.UNITS[c.type].name : c.type;
const kindTwin = (s, c) => { if (s.title < 4) return coLabel(s, c); const tw = s.companies.filter(x => x.type === c.type && (x.band || "") === (c.band || "") && !!x.house === !!c.house && !!x.levy === !!c.levy); return kindName(c) + (tw.length > 1 ? ` ${tw.indexOf(c) + 1}` : ""); };
const lab2 = by => by === "keeper" ? "First Pillar" : String(by).startsWith("pillar:") ? "Pillar" : BL.seatName(S, "marshal");
const short = n => BL.given(n || "");
const shortK = n => { const m = /^(Ser|Dame) /.exec(String(n || "")); return (m ? m[0] : "") + short(n); };
const boardOdds = (s, c, A) => { const O = BL.sendOdds(s, c, A.send, A.lead.k === "you", A.champs); return `<span class="pill ${oddCls(O.diff)}" data-codds="${esc(c.id)}">${O.diff}${pn(O.win)}</span>`; };

/* ---------- master render ---------- */
/* v3.1.2 (Renzio: tapping "Beside them" in a summon glitched): the pop-up has a backdrop blur, which pins position:fixed children to the
   pop-up's scrolled box instead of the screen. Lift any picker out to the body so it covers the screen. */
function portalPickers() {
  document.querySelectorAll("body > .pickov.portal").forEach(e => e.remove());
  document.querySelectorAll("#sheet .pickov").forEach(e => { e.classList.add("portal"); document.body.appendChild(e); });
}
// v7.0.0: without a finger. Whatever can be tapped can be reached with a keyboard or read out, and pressing it is a tap. The map's keeps and places have their own list under
// it, with Find; sixty stops on the way past would be no help to anybody. A page that's drawn again gives you back the thing you were on
let byKey = false; document.addEventListener("pointerdown", () => { byKey = false; }, true);
document.addEventListener("keydown", e => { byKey = true; const t = e.target; if ((e.key === "Enter" || e.key === " ") && t && t.dataset && t.dataset.reach) { e.preventDefault(); t.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); } }, true);
const whoHas = () => { const a = byKey && document.activeElement; return a && a !== document.body && (a.dataset.a || a.dataset.reach) ? JSON.stringify({ ...a.dataset }) + (a.dataset.a ? "" : a.textContent) : null; };
function reach(was) {
  for (const e of document.querySelectorAll("[data-a]:not(button):not(input):not(select):not(summary):not(a):not(textarea):not(#atlas *):not(.realm-map *):not(button *):not(summary *), main .card[data-fold] > h2")) if (e.tabIndex < 0 || !e.hasAttribute("tabindex")) { e.setAttribute("tabindex", "0"); e.setAttribute("role", e.tagName === "H2" ? "heading" : "button"); if (e.tagName === "H2") { e.setAttribute("aria-level", "2"); e.setAttribute("aria-expanded", String(!e.parentElement.classList.contains("shut"))); } e.dataset.reach = "1"; }
  if (!was) return; const sh = $("#sheet"), all = [...(sh && !sh.hidden ? sh : document).querySelectorAll("[data-a],[data-reach]")], at = all.find(e => JSON.stringify({ ...e.dataset }) + (e.dataset.a ? "" : e.textContent) === was) || (sh && !sh.hidden ? all[0] : null); if (at) at.focus({ preventScroll: true });
}
function render() {
  const was = whoHas();
  const last=$("#atlas");
  if(last)V.atlasPos=[last.scrollLeft,last.scrollTop]; if(window.BLA)BLA.leave();
  renderAll(); reach(was);
  const next=$("#atlas");
  if(next&&V.atlasPos&&!next.classList.contains("painted"))next.scrollTo(...V.atlasPos); if(window.BLA)BLA.mount();
   ambience(S); if (S && window.BLS) window.BLS.start(S, SET.motion); PT.mount(); portalPickers(); if (S && window.BLM && window.BLM.startReplays) window.BLM.startReplays(S, SET.motion); if (S) setTimeout(fillPreviews, 0); if (S && !S.dead && V.screen === "game" && window.BLA) BLA.ahead(S); }
function renderAll() {
  if (!SET.motion) document.body.classList.add("calm"); else document.body.classList.remove("calm");
  const sh = $("#sheet"); sh.classList.remove("fit");
  if (V.screen === "title") { renderTitle(); if (V.sheet) renderSheet(V.sheet); else { sh.hidden = true; unlockScroll(); } return; }
  if (V.screen === "create") { renderCreate(); sh.hidden = true; unlockScroll(); return; }
  renderGame();
  if (S.dead) { renderDeath(S); return; }
  { const m = momentHere(S); if (m && !BL.momentSeen(S, m.k) && V.sheet !== "season") { renderMoment(S, m); return; } }   // v7.0.0: the first time in a life, the whole page
  if (S.pending) { V.sheet = null;
    try { renderPending(S); } catch (e) {   // v5.3.0: a scene that can't be drawn must not trap you, now or after a reload
      V.lastErr = `${APP_VERSION} scene ${S.pending.type} ${S.pending.id || ""}: ${e && e.stack ? e.stack : e}`.slice(0, 1500); console.error(e);
      sh.innerHTML = `<div class="wrap fade"><div class="pop">${errCard()}<button class="btn primary center" data-a="skipscene"><b>Close this and go on</b></button></div></div>`; sh.hidden = false; lockScroll(); }
    topIfNew("p:" + S.pending.type + ":" + (S.pending.id || "")); return; }
  if (V.sheet == null) V.tellOn = null;
  if (!V.sheet && BL.tidings(S).some(m => m.big)) V.sheet = "tidings";   // v7.8.0: straight after the duel
  if (V.cres && !V.sheet) { const R = V.cres; if (!R.msg && S.battles.length === R.nb && Math.floor(S.gold) === R.gold && BL.men(S) === R.men && Math.floor(S.renown) === R.renown && S.report.join() === R.rep.join()) V.cres = null; else V.sheet = "cresult"; }
  if (S.newborns && !S.newborns.some(id => ((S.dyn && S.dyn.kids) || []).some(k => k.id === id))) S.newborns = null;   // v7.8.0: a baby born to somebody who no longer rules opened an empty page
  if (S.newborns && S.newborns.length && !V.sheet) V.sheet = "born";
  if (V.wantLedger && !V.sheet) { V.wantLedger = 0; if (S.ledger && S.ledger.from && !S.dead) V.sheet = "season"; }
  if (!V.sheet && BL.tidings(S).length) V.sheet = "tidings";   // v7.8.0: big news with no page of its own to stand on
  if (BL.ariseNext && !V.sheet && BL.ariseNext(S)) V.sheet = "arise";   // v2.5.0: a jump in power stops the game for a moment (found at the season's end, after its report)
  if (V.sheet === "siege" && !S.siege) V.sheet = null;   // v9.0.0: it's over
  if (V.sheet) { try { renderSheet(V.sheet); fitSheet(); topIfNew("s:" + V.sheet); } catch (e) { V.lastErr = `${APP_VERSION} sheet ${V.sheet}: ${e && e.stack ? e.stack : e}`.slice(0, 1500); console.error(e); V.sheet = null; renderGame(); toast(`That page hit a bug: ${e && e.message ? e.message : e}`); sh.hidden = true; } return; }
  sh.hidden = true; sh.innerHTML = ""; unlockScroll(); shownKey = "";
}
/* v2.8.9 (Renzio: after closing a pop-up the page sometimes won't scroll, and "when i exit a pop up i land right back where i started"):
   iOS ignores overflow:hidden on the body and can lose the page's place and its scroll target. Pin the page where it is while a
   pop-up is open, and put it back exactly there when it closes. */
let lockY = null;
function lockScroll() { if (lockY != null) return; lockY = window.scrollY || 0; const b = document.body; b.style.top = `-${lockY}px`; b.classList.add("noscroll"); }
function unlockScroll() { if (lockY == null) { document.body.classList.remove("noscroll"); return; } const y = lockY; lockY = null; const b = document.body; b.classList.remove("noscroll"); b.style.top = ""; window.scrollTo(0, y); }
let lastScroll = null;
// v1.8.33 (Renzio): whatever opens in the pop-up (a contract's results after the board, a battle, an event) starts at its top
let shownKey = "";
function topIfNew(k) { const sh = $("#sheet"); if (k !== shownKey) { shownKey = k; if (sh && !sh.hidden) sh.scrollTop = 0; } }
function rerender(keepScroll) {
  const sh = $("#sheet"), ky = keepScroll && $("[data-keepy]") ? $("[data-keepy]").scrollTop : 0, y = keepScroll ? sh.scrollTop : 0, was = sh.hidden ? "" : (V.shown || "");
  render();
  // v1.8.33 (Renzio): a new pop-up (a contract's results after the board, say) opens at its top; the same one keeps its place
  const now = sh.hidden ? "" : (V.sheet || ""); V.shown = now;
  if (ky && $("[data-keepy]")) $("[data-keepy]").scrollTop = ky; if (keepScroll && now === was) sh.scrollTop = y; else if (!sh.hidden) sh.scrollTop = 0;
}

/* ---------- after every change: sounds, autosave ---------- */
function changed(o = {}) {
  if (S && S.sys.length > V.lastSys) { SFX.level(); buzz(20, 2); }
  V.lastSys = S ? S.sys.length : 0;
  autosave(); rerender(o.keep);
}

/* ---------- taps ---------- */
/* v5.3.0: a double tap on a choice used to press whatever came up under the finger (the result's Continue, the next round of a battle).
   A second touch in the same place within a third of a second only counts if the same button is still there. */
let lastTap = { t: 0, x: 0, y: 0, k: "" }, byTouch = false;
document.addEventListener("pointerdown", e => { byTouch = e.pointerType === "touch"; }, true);
const tapTwice = (e, el) => { const k = JSON.stringify(Object.assign({}, el.dataset)), n = Date.now(), L = lastTap, stray = byTouch && e.isTrusted && n - L.t < 350 && Math.abs(e.clientX - L.x) < 32 && Math.abs(e.clientY - L.y) < 32 && k !== L.k; if (!stray) lastTap = { t: n, x: e.clientX, y: e.clientY, k }; return stray; };
document.addEventListener("click", e => {
  let el = e.target.closest("[data-a]"); const at = (e.clientX || e.clientY) && e.target.closest("#atlas.painted .over") ? BLA.pick(e.clientX, e.clientY) : null;   // v7.0.0: on the painted map a finger gets the nearest place
  if (at) { const q = document.createElement("i"); Object.assign(q.dataset, { a: at.a, ...at.d }); el = q; } if (!el || el.disabled) return;
  if (tapTwice(e, el)) return;
  const a = el.dataset.a, d = el.dataset;
  SFX.ready();
  try { handle(a, d, el); } catch (err) { console.error(err); toast("Something went wrong. Your game was saved."); }
});
document.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "cname") V.create.name = t.value;
  if (t.id === "findq") { V.findQ = t.value; const r = $("#findres"); if (r && S) r.innerHTML = findRows(S, V.findQ); return; }   // v2.7.12
  if (t.id === "bladename") V.bladeName = t.value;
  if(t.id==="dedication")V.words=t.value;
  if(["dedication","bladename","fitting"].includes(t.id)){
    if(t.id==="fitting")V.fitting=t.value;
    const box=$("#weaponStudy");if(box){box.innerHTML=weaponStudy(S);PT.mount();}
  }
  if (t.id === "rebladename") V.reblade = t.value;
  if (t.id === "swordname" || t.id === "swordask") V.swordN = t.value;
  if (t.id === "sumshare") { V.sumShare = +t.value; const o = Object.assign({}, V.sum || {}, V.sumPick || {}); /* v1.7.4: your lead and riders stay picked while you drag */ V.sum = BL.summonShare(S, V.sumShare / 100, t.dataset.w, o.creatures, { lead: o.lead, co: o.co }); sumLive(S, t.dataset.w); return; }
  if (t.id === "barA" || t.id === "barC") { const A = $("#barA"), Cv = $("#barC"); let a = +A.value, c = +Cv.value; if (a + c > 100) { if (t.id === "barA") { c = 100 - a; Cv.value = c; } else { a = 100 - c; A.value = a; } } const m = BL.setBarMix(S, a, c), K = BL.barracksInfo(S); const l = $("#barmixlab"); if (l) l.textContent = barMixLab(m); const bl = $("#barline"); if (bl && K) bl.textContent = barLine(K); if(K&&$("#localOrders"))$("#localOrders").innerHTML=intakeRows(S,K); autosave(); return; }
  if (t.dataset && t.dataset.letgo) { const id = +t.dataset.letgo, c = S.companies.find(x => x.id === id); if (!c) return; V.letgo = Object.assign({}, V.letgo, { [id]: +t.value }); const l = $("#golab_" + id), b = document.querySelector(`[data-a="letgo"][data-id="${id}"]`); if (l) l.textContent = goLab(c, +t.value); if (b) b.disabled = !+t.value; return; }   // v5.7.0
  if (t.id === "musterN") { V.musterN = +t.value; const l = $("#mustlab"); if (l) l.textContent = `${fmt(V.musterN)} of ${fmt(BL.musterRoom(S))} · ${fmt(BL.musterCost(V.musterN))} gold`; const b = document.querySelector('[data-a="muster"]'); if (b) b.disabled = !(V.musterN > 0 && S.gold >= BL.musterCost(V.musterN)); return; }
  if (t.dataset && t.dataset.send) {   // v1.6.5: one slider can stand for several companies of a kind; fill them in order
    const ids = t.dataset.send.split(",").map(Number), cos = ids.map(id => S.companies.find(x => x.id === id)).filter(Boolean), tot = cos.reduce((a, c) => a + c.men, 0);
    let left = Math.min(tot, +t.value); const add = {}; for (const c of cos) { const n = Math.min(c.men, left); add[c.id] = n; left -= n; }
    V.send = Object.assign({}, V.send, add); const l = $("#snd_" + ids.join("_")); if (l) l.textContent = `${fmt(+t.value)} of ${fmt(tot)}`; boardLive(S); return; }
  if (t.id === "cshare") { V.share = +t.value; const sh = V.share / 100, l = $("#csharelab"); if (l) l.textContent = `${V.share}% · ${fmt(Math.round(selMen(S) * sh))} men`; for (const c of S.contracts) { const el = document.querySelector(`[data-codds="${CSS.escape(c.id)}"]`); if (el) el.outerHTML = oddsPill(S, c, sh); } }
  if (t.id === "fname") V.found.name = t.value;
  if (t.id === "hname") V.house.name = t.value;
  if (t.id === "hwords") V.house.words = t.value;
  if (t.id === "imptext") V.importText = t.value;
  if (/^sum_/.test(t.id)) { const k = t.id.slice(4); V.sum = Object.assign({}, V.sum, { [k]: Math.max(0, parseInt(t.value.replace(/\D/g, ""), 10) || 0) }); V.sumShare = -1; return; }
  if (/^n_/.test(t.id)) {                                   // recruit count typed by hand
    const max = +t.dataset.max || 0, v = Math.max(0, Math.min(max, parseInt(t.value.replace(/\D/g, ""), 10) || 0));
    V[t.id] = v; const b = t.closest(".card").querySelector('[data-a="hire"]');
    const pv = document.getElementById("rprev_" + t.id.slice(2)); if (pv && S) pv.innerHTML = recruitPreview(S, t.id.slice(2), v);
    if (b) { b.dataset.n = v; b.disabled = v <= 0; b.querySelector("b").textContent = `Hire ${fmt(v)}`; const u = C.UNITS[t.id.slice(2)]; b.querySelector("span").textContent = `${fmt(Math.ceil(v * u.hire * BL.hireMult(S, t.id.slice(2))))} gold`; }
  }
});
document.addEventListener("change", e => {
  if (/^sum_/.test(e.target.id) || e.target.id === "sumshare") { rerender(true); return; }
  if (e.target.id === "impfile" && e.target.files[0]) {
    const r = new FileReader(); r.onload = () => importSave(String(r.result)); r.readAsText(e.target.files[0]);
  }
});
// v1.3.4: the create screen remembers the last name you used
const openSeen = () => load("bl-openings") || {};   // v9.0.0: which troubles this phone has had where, so a third game in one region isn't one of the first two
function lastName() { try { return localStorage.getItem("bl-lastname") || ""; } catch (e) { return ""; } }
function newLife() { V.screen = "create"; V.create = { bg: null, name: lastName(), sex: "m" }; V.sheet = null; render(); window.scrollTo(0, 0); }
function startGame(s) { S = s; V.regn=V.mention=V.chronQuery=""; V.lens=null; if(window.BLA)BLA.reset(); V.keepId=V.prov=V.atlasPos=null; V.atlas=1; V.screen = "game"; V.tab = "home"; V.sheet = null; V.banner = null; V.lastSys = 0; window.scrollTo(0, 0); changed(); }
function importSave(txt) {
  try { const s = BL.load(txt.trim()); startGame(s); toast("Save imported."); } catch (err) { toast("That isn't a Bloodline save."); }
}
/* v3.2.0 (Renzio: "in the deep Hollow I tried to change from Black Corran to anyone else, and no matter who I pressed the screen
   just pulsed"): a fight with no army has 3 places, and they were full, so a new pick was quietly dropped. Now the one you tap
   comes first, and whoever it pushes out is named. */
function sumPrefer(s, i) {
  const cr = (V.sum && V.sum.creatures) || [], H = s.hollow, nm = j => (H.creatures[j] || {}).name || "?";
  const next = Object.assign({}, V.sum, { creatures: [i].concat(cr.filter(x => x !== i)) }), out = BL.clampSummon(s, next, V.sumOpen || "fight");
  const dropped = cr.filter(x => !out.creatures.includes(x));
  if (!out.creatures.includes(i)) { toast(`${nm(i)} can't come: ${C.FIGHT_PLACES} places, and it needs more room.`); return null; }
  if (dropped.length) toast(`${nm(i)} comes; ${dropped.map(nm).join(" and ")} stays home (${C.FIGHT_PLACES} places).`);
  return Object.assign(next, { creatures: out.creatures });
}
function handle(a, d, el) {
  const s = S;
  switch (a) {
    case "rememberMen": {
      const A = boardArmy(s), i = $("#rostName"), all = [A.lead].concat(A.cands), who = x => ({ k: x.k, name: x.full || x.name }), old = d.n && BL.rosters(s).find(r => r.n === +d.n);
      const why = BL.saveRoster(s, { n: +d.n || 0, name: old ? old.name : i ? i.value : "", cos: freeC(s).filter(c => A.send[c.id] > 0).map(c => ({ id: c.id, name: c.name, n: A.send[c.id] })), lead: who(A.lead), with: A.on.map(k => all.find(x => x.k === k)).filter(Boolean).map(who) });
      if (why) return toast(why); V.rostNew = 0; V.rost = old ? { n: old.n, miss: [] } : null; autosave(); rerender(true); toast(old ? "Changed." : "Kept."); return;
    }
    case "reuseMen": {
      const L = boardLeaders(s), r = BL.rosterCheck(s, +d.n, freeC(s), L.concat(boardLts(s))); if (!r) return;
      V.send = r.send; V.co2 = r.co2; if (r.lead) V.lead = r.lead; V.rost = { n: +d.n, miss: r.miss }; rerender(true); toast(r.miss.length ? `${r.name}: ${r.miss.length} missing.` : `${r.name}: everyone's here.`); return;
    }
    case "rostnew": V.rostNew = 1; rerender(true); { const i = $("#rostName"); if (i) i.focus(); } return;
    case "rostdrop": BL.dropRoster(s, +d.n); V.rost = null; autosave(); rerender(true); toast("Forgotten."); return;
    case "bline": { const why = BL.setLine(s, d.p, d.id); if (why) toast(why); SFX.click(); changed({ keep: true }); return; }
    case "blast": { const why = BL.sameLine(s); if (why) toast(why); SFX.click(); changed({ keep: true }); return; }
    case "fillco": toast(BL.setFill(s, d.id)); changed({ keep: true }); return;
    case "intake": {
      const vals={};
      for(const input of el.closest("details").querySelectorAll("input"))vals[input.name]=input.type==="checkbox"?input.checked:+input.value;
      if(!d.reset&&vals.local&&vals.archers+vals.cavalry>100)return toast("Use at most 100% in all.");
      if(BL.intakeOrder(s,d.id,d.reset?null:vals)){changed({keep:true});toast("Recruiting orders saved.");}
      return;
    }
    case "restore": deedRes("Reconstruction",()=>BL.restoreSite(s,V.buildId,d.k));return;
    case "estate": deedRes("The estate",()=>BL.estate(s,V.buildId,d.k));return;
    case "chfind": V.regn=$("#regn").value; V.mention=$("#mention").value; V.chronQuery=$("#chfind").value.trim(); V.chronN=12; rerender();return;
    case "shelf": V.sealShelf=d.k; V.sealSubject=null; rerender();return;
    case "sealact": {
      const opt = BL.sealChoices(s).find(x=>x.key===d.id && !x.why);
      if (opt) deedRes(opt.title,()=>BL.decideSeal(s,d.id));
      return;
    }
    case "newsok": newsDone(); rerender(); return;
    case "continue": newsDone(); if (V.auto) { let st; try { st = BL.load(V.auto.json); } catch (e) { V.lastErr = `${APP_VERSION} load: ${e && e.stack ? e.stack : e}`.slice(0, 1500); V.autoBad = 1; toast("Couldn't load the autosave."); rerender(); return; }
      // v2.7.7 (Renzio's pick from my list): back after three hours or more, a card says where you left off
      let away = 0; try { away = Date.now() - (+localStorage.getItem("bl-seen") || Date.now()); } catch (e) {}
      try { startGame(st); if (away > 3 * 3600e3 && st.turn > 2 && !st.pending) { V.sheet = "recap"; V.awayH = Math.round(away / 3600e3); rerender(); } } catch (e) { V.lastErr = `${APP_VERSION} start: ${e && e.stack ? e.stack : e}`.slice(0, 1500); V.autoBad = 1; S = null; V.screen = "title"; toast("Couldn't open the autosave."); rerender(); } } return;
    case "copyerr": { const t2 = V.lastErr || ""; (navigator.clipboard ? navigator.clipboard.writeText(t2) : Promise.reject()).then(() => toast("Error copied."), () => toast("Couldn't copy.")); return; }
    case "exportauto": { if (!V.auto) return; const blob = new Blob([V.auto.json], { type: "application/json" }), url = URL.createObjectURL(blob), a2 = document.createElement("a");
      a2.href = url; a2.download = "bloodline-autosave.json"; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); toast("Autosave downloaded."); return; }
    case "new": newLife(); return;
    case "title": V.screen = "title"; render(); return;
    case "totitle": V.screen = "title"; V.sheet = null; S = null; refreshMeta().then(render); return;
    case "pickbg": V.create.bg = d.id; SFX.click(); render(); return;
    case "sex": V.create.sex = d.v; render(); return;
    case "gtime": V.create.gt = d.v; SFX.click(); render(); return;   // v9.0.0: when the north wakes (years.js)
    case "pickstart": V.create.start = d.id; SFX.click(); render(); return;
    case "randomlife": {
      const bg = C.BACKGROUNDS[Math.floor(Math.random() * C.BACKGROUNDS.length)], sex = Math.random() < 0.5 ? "m" : "f";
      const sts = Object.keys(C.STARTS);
      const box = document.getElementById("cname"), kept = ((box && box.value) || V.create.name || "").trim();   // v1.3.4: Random keeps a name you typed
      V.create = { gt: V.create.gt, bg: bg.id, sex, start: sts[Math.floor(Math.random() * sts.length)], name: kept || C.NAMES[sex][Math.floor(Math.random() * C.NAMES[sex].length)] }; render(); return;
    }
    case "begin": { newsDone();
      const c = V.create; if (!c.bg) return;
      // v1.3.4 (Renzio: "it becomes Aldric"): read the box itself too, in case the phone's keyboard never sent the last letters
      const box = document.getElementById("cname"); if (box && box.value.trim()) c.name = box.value;
      const typed = (c.name || "").trim(), L = C.NAMES[c.sex === "f" ? "f" : "m"], name = typed || L[Math.floor(Math.random() * L.length)];
      if (typed) { try { localStorage.setItem("bl-lastname", typed.slice(0, 24)); } catch (e) {} }
      SFX.horn(); { const S = openSeen(); BL.openSeen = S; const g = BL.newGame({ name: name.slice(0, 24), sex: c.sex, background: c.bg, start: c.start || "kess", gloam: c.gt || "own" }); if (g.opn && g.opn.tr) { S[g.opn.r] = (S[g.opn.r] || []).concat(g.opn.tr).slice(-6); store("bl-openings", S); } startGame(g); } return;
    }
    case "tab": V.tab = d.t; render(); window.scrollTo(0, 0); return;
    case "chpin": BL.chapPin(s, d.id); rerender(true); return;   // v1.8.43
    case "sheet": if (d.s === "hollow") V.trick = null; if(d.s==="seal"){ V.sealShelf=d.shelf;V.sealSubject=d.subject; } V.sheet = d.s; if (d.s === "found") { V.banner = null; V.found = { name: "" }; } if (d.s === "saves") refreshMeta().then(() => rerender()); rerender(); return;
    case "ledgeropen": V.sheet = "season"; rerender(); return;
    case "moment": { const m = momentHere(s); if (m) BL.momentShown(s, m); SFX.click(); changed({ keep: true }); return; }
    case "yearopen": V.yearBack = V.sheet === "season" ? 1 : 0; V.sheet = "year"; rerender(); return;   // v7.0.0: it waits in the season report until spring is over; it used to stop the game
    case "yeardone": V.sheet = V.yearBack ? "season" : null; V.yearBack = 0; rerender(); return;
    // v3.2.0: the proving ground
    case "yardopen": V.sheet = "yard"; V.yShow = 0; V.yPick = null; if (d.r) { V.yA = d.r; V.yB = null; } rerender(); return;
    case "ypick": V.yPick = d.k || null; V.ySide = null; rerender(true); return;
    case "yside": V.ySide = d.k; rerender(true); return;
    case "yset": { const r = d.r; if (V.yPick === "a") { V.yA = r; if (V.yB === r) V.yB = null; } else { V.yB = r; if (V.yA === r) V.yA = null; } { const F = BL.yardFighters(s), at = q => F.find(f => f.ref === q); if (V.yA && V.yB && BL.yardFace(s, at(V.yA), at(V.yB)) === "x") V[V.yPick === "a" ? "yB" : "yA"] = null; } V.yPick = null; rerender(true); return; }
    case "ytsel": { const L = V.yT = (V.yT || []).slice(), i = L.indexOf(d.r); if (i >= 0) L.splice(i, 1); else if (L.length < 16) L.push(d.r); rerender(true); return; }
    case "ytgrp": V.yT = String(d.v || "").split(",").filter(Boolean); V.yTSeat = null; rerender(true); return;
    case "yfight": { const b = BL.yardBout(S, V.yA, V.yB, V.ySeat ? { seat: V.ySeat } : {}); if (b.err) { toast(b.err); return; } V.yShow = 1; V.ySeat = null; changed(); return; }
    case "yseat": V.ySeat = d.k || null; rerender(true); return;
    case "ytseat": { const S2 = BL.yardSeat(S, d.k); if (V.yTSeat === d.k || !S2) { V.yTSeat = null; } else { V.yTSeat = d.k; V.yT = S2.cands.slice(0, 16); } rerender(true); return; }
    case "yagain": V.yShow = 0; V.yA = null; V.yB = null; rerender(); return;
    case "ytgo": { const T = BL.yardTourney(S, V.yT || [], V.yTSeat ? { seat: V.yTSeat } : {}); if (T.err) { toast(T.err); return; } V.yT = []; V.yTSeat = null; changed(); return; }
    case "reqhow": V.reqI = +d.i; V.sheet = "reqhow"; rerender(); return;
    case "nameborn": { const out = []; for (const id of S.newborns || []) { const el = document.getElementById("kidname_" + id); const t = BL.nameChild(S, id, el ? el.value : ""); if (t) out.push(t); } S.newborns = null; V.sheet = null; if (out.length) toast(out.join(" ")); changed({ keep: true }); return; }
    case "capraise": V.raiseCo = +d.id; V.raiseLt = d.lt ? 1 : 0; V.sheet = "raisecap"; rerender(); return;
    case "capchoose": { const r = BL.raiseCaptain(s, V.raiseCo, +d.i, V.raiseLt); V.sheet = null; if (r) toast(r); changed({ keep: true }); return; }
    case "capdismiss": { const r = BL.dismissCaptain(s, +d.id); if (r) toast(r); changed({ keep: true }); return; }
    case "fwhy": toast(d.w); return;
    case "vetcap": toast(BL.replaceCaptain(s, V.raiseCo, d.k)); V.sheet = null; changed({ keep: true }); return;
    case "vetlt": toast(BL.vetToLt(s, V.raiseCo, d.k)); V.sheet = null; changed({ keep: true }); return;
    case "dub": deedRes("Knighted", () => BL.dub(s, d.r)); return;   // v1.8.2: a proper results pop-up
    case "postopen": V.post = { co: +d.id, w: d.w, back: V.sheet }; V.sheet = "post"; rerender(); return;   // v3.2.7
    case "postdo": { const P = V.post || {}; const r = BL.moveOfficer(s, P.co, P.w, +d.to, d.r); if (r) toast(r); V.offCo = +d.to; V.ltSel = null; V.sheet = "capone"; V.post = null; changed({ keep: true }); return; }
    case "ltpromote": { const r = BL.promoteLt(s, +d.id, +d.i); if (r) toast(r); if (V.sheet === "lts") { V.ltSel = null; V.sheet = "capone"; } changed({ keep: true }); return; }
    case "ltmove": { const r = BL.moveLt(s, +d.f, +d.i, +d.id); if (r) toast(r); changed({ keep: true }); return; }
    case "cresagain": { const g = V.cres && V.cres.again, bk = V.cres && V.cres.back; V.cres = null; V.sheet = bk === "acts" ? "acts" : null; V.pick = null; if (g) handle(g.a, g.d, el); return; }
    case "close": if (V.sheet === "hollow" && V.trick) { V.trick = null; rerender(); return; }
      if (V.sheet === "dead" && V.ask) { V.ask = null; rerender(); $("#sheet").scrollTop = 0; return; }
      for (const [a, b] of [["dead", "deadBack"], ["bond", "bondBack"], ["swords", "swBack"], ["win", "winBack"], ["holds", "holdsBack"], ["debt", "debtBack"], ["lore", "loreBack"], ["mind", "mindBack"], ["claimkin", "kinBack"], ["landfor", "landBack"], ["grant", "grantBack"], ["arrange", "arrBack"], ["claim", "claimBack"]]) if (V.sheet === a && V[b]) { V.sheet = V[b]; V[b] = null; if (a === "mind") V.mindT = null; rerender(); return; }   // v7.9.2: back to the lord you were winning over
      if (V.sheet === "arise") S.arise = []; if (V.sheet === "year" && V.yearBack) { V.yearBack = 0; V.sheet = "season"; rerender(); return; } if (V.sheet === "yard") { V.yShow = 0; V.yPick = null; } if (V.sheet === "mind") V.mindT = null; if (V.sheet === "pick" && V.pick === "scheme" && V.audOnly && V.audList) { V.audOnly = null; V.audList = 0; rerender(); return; }
      if (V.sheet === "pick" && V.pick === "trouble" && V.trT) { V.trT = null; if (V.trBack) { V.sheet = V.trBack === "keep" ? "keep" : null; V.pick = null; V.trBack = null; } rerender(); return; }
      if (V.sheet === "night" && V.lightId) { V.lightId = null; rerender(); return; }
      if (V.sheet === "pick" && V.pick === "scheme" && V.audOnly) { V.audOnly = null; if (V.audBack) { V.sheet = V.audBack; V.audBack = null; rerender(); return; } } if (V.sheet === "gift" && V.giftBack) { V.sheet = V.giftBack; V.giftBack = null; rerender(); return; } if (V.sheet === "lay" && V.layBack) { V.sheet = V.layBack; V.layBack = null; rerender(); $("#sheet").scrollTop = V.layY || 0; return; } if (V.sheet === "look") { const b = V.lookBack; V.lookBack = V.lookSel = V.lookFor = null; if (b) { V.sheet = b; rerender(); return; } } if ((V.sheet === "sword" || V.sheet === "worn") && V.swordBack) { V.sheet = V.swordBack; V.swordBack = null; rerender(); return; } if (V.sheet === "blade" && V.bladeBack) { V.sheet = V.bladeBack; V.bladeBack = null; rerender(); return; } if (V.sheet === "mission" && V.misBack && (V.misHere || !(V.mis && V.mis.type))) { V.sheet = V.misBack; V.misBack = null; V.mis = {}; rerender(); return; } if (V.sheet === "legend" && V.legBack) { V.sheet = V.legBack; V.legBack = null; rerender(); if (V.legBackY != null) { $("#sheet").scrollTop = V.legBackY; V.legBackY = null; } return; } if (V.sheet === "pillar" && V.pilBack) { V.sheet = V.pilBack; V.pilBack = null; rerender(); if (V.pilBackY != null) { $("#sheet").scrollTop = V.pilBackY; V.pilBackY = null; } return; } if (V.sheet === "born") S.newborns = null; if (V.sheet === "cresult") { const bk = V.cres && !(V.cres.again && BL.slotsLeft(S) === 0) && V.cres.back; V.cres = null; if (bk) { V.sheet = bk; V.pick = null; rerender(); return; } } V.sheet = null; V.pick = null; rerender(); return;
    case "trainno": V.sheet = V.trainBack || null; V.trainAsk = null; rerender(); return;
    case "pillar": if (V.sheet && V.sheet !== "pillar") { V.pilBack = V.sheet; V.pilBackY = $("#sheet").scrollTop; } V.pid = +d.id; V.sheet = "pillar"; rerender(); return;
    case "goto": V.sheet = null; V.tab = d.t; V.sec = V.sec || {}; V.sec[d.t] = d.v; render(); window.scrollTo(0, 0); return;   // v2.7.12: from Find anyone
    case "post": { const r = BL.setPost(s, d.id, d.p); if (r) toast(r); changed({ keep: true }); return; }
    case "cand": V.cand = { kind: d.kind, seat: d.seat, id: d.id }; V.candBack = V.sheet; V.sheet = "cand"; rerender(); return;
    case "legtab": V.ptab = V.ptab || {}; V.ptab.wall = "leg"; V.sheet = "wall"; rerender(); return;   // v3.2.9
    case "courtlegend": deedRes("A legend at court", () => BL.courtLegend(s, +d.id)); changed({ keep: true }); return;
    case "turnsteward": deedRes("Their steward", () => BL.turnSteward(s, d.h)); changed({ keep: true }); return;
    case "lore": V.loreHouse = d.h; V.loreBack = V.sheet === "win" ? "win" : V.sheet === "holds" ? "holds" : null; if (V.sheet === "holds") V.holdsBack = null; if (d.tab) { V.ptab = V.ptab || {}; V.ptab.lore = d.tab; } V.sheet = "lore"; rerender(); return;
    case "swords": V.sw = { foe: d.foe || (d.k ? swFoe(s) : null), one: d.k || null }; V.swBack = V.sheet || null; V.sheet = "swords"; rerender(); $("#sheet").scrollTop = 0; return;   // v7.11.0: ask for swords (allies.js)
    case "swpick": V.sw = { ...V.sw, k: V.sw && V.sw.k === d.k ? null : d.k, say: "" }; rerender(true); return;
    case "swask": { const r = BL.askSwords(s, d.k, V.sw && V.sw.foe, d.how); V.sw = { ...V.sw, k: r.ok ? d.k : null, say: r.t }; if (r.ok) { SFX.horn(); buzz(20, 2); } changed({ keep: true }); $("#sheet").scrollTop = 0; return; }
    case "swhome": { const c = BL.swordCard(s, d.k); if (!c || !c.on || !confirm(`Send ${c.name}'s ${fmt(c.on.m)} men home?`)) return; V.sw = { ...V.sw, k: null, say: BL.thankSwords(s, d.k) }; changed({ keep: true }); $("#sheet").scrollTop = 0; return; }
    case "winopen": V.winId = d.id; if (V.sheet !== "win") V.winBack = V.sheet || null; V.sheet = "win"; rerender(); $("#sheet").scrollTop = 0; return;   // v7.9.2: every way to win one lord over
    case "winmis": V.mis = { type: "turn", key: "x:" + d.id }; V.misBack = "win"; V.misHere = true; V.sheet = "mission"; rerender(); return;
    case "winmind": V.mindLast = null; V.mindT = d.k || "foe:" + d.id; V.mindBack = ["win", "keep"].includes(V.sheet) ? V.sheet : null; V.sheet = "mind"; rerender(); return;
    case "dighouse": deedRes("Digging", () => BL.digHouse(s, d.h)); changed({ keep: true }); return;
    case "candaway": deedRes("Not to wait", () => BL.sendAway(s, +d.id, d.seat)); V.sheet = V.candBack || null; changed({ keep: true }); return;   // v7.0.0
    case "candback": V.sheet = V.candBack || null; rerender(); return;
    case "repeat": V.repeat = +d.n; render(); return;
    case "info": OPEN[d.k] = OPEN[d.k] ? 0 : 1; store("bl-open", OPEN); rerender(); return;
    case "grp": V.grpK = d.k; V.tile = null; V.sheet = "acts"; rerender(); return;
    case "letgo": { const n = (V.letgo || {})[d.id] || 0; V.letgo = null; deedRes("Let go", () => BL.letGo(s, d.id, n)); changed({ keep: true }); return; }   // v5.7.0
    case "cosworn": deedRes("Into your service", () => BL.takeIntoService(s, +d.id)); changed({ keep: true }); return;
    case "fkind": V.forgeKind = d.id; rerender(true); return;
    case "hiresmith": deedRes("A smith", () => d.id === "halloran" ? BL.hireHalloran(s) : BL.hireMaster(s)); changed({ keep: true }); return;
    case "dkren": V.dkRen = +d.i; rerender(); return;
    case "dkname": { const el = document.getElementById("dkname"), t = BL.renameDK(S, +d.i, el ? el.value : ""); V.dkRen = null; if (t) toast(t); changed({ keep: true }); return; }
    case "melt": if (V.sheet !== "blade" && window.confirm && !window.confirm("Melt it down for good?")) return; V.meltAsk = null; if (V.sheet === "blade") V.sheet = null; deedRes("Melted down", () => BL.meltBlade(s, d.id)); changed({ keep: true }); return;
    case "orestore": { const t = BL.setOreStore(s, d.id); if (t) toast(t); changed({ keep: true }); return; }
    case "forge":   // v1.8.2 (Renzio): first a pop-up to name it and confirm; only then is anything spent
      if (!d.ok) { const sp = el && el.querySelector("span"); V.fitting = V.fGrip = V.fMark = ""; V.words=""; V.lookPart = null; V.forgeAsk = { how: d.how, from: d.from || "", what: sp ? sp.textContent : "" }; V.sheet = "forgeok"; rerender(); return; }
      V.sheet = null; V.forgeAsk = null; deedRes("The forge", () => BL.forgeBlade(s, V.bladeName, d.from || undefined, d.how, V.forgeKind || "sword1",{motif:V.fitting,grip:V.fGrip,mark:V.fMark,words:V.words})); V.bladeName = ""; changed({ keep: true }); return;
    case "habit": toast(BL.setHabit(s, d.k, d.v)); changed({ keep: true }); return;
    case "cosel": { const F = freeC(s).map(c => c.id), off = (V.coOff || []).filter(i => F.includes(i)), id = +d.id; V.coOff = off.includes(id) ? off.filter(i => i !== id) : off.length + 1 < F.length ? off.concat(id) : off; rerender(); return; }
    case "trykids": if (s.dyn) s.dyn.noKids = s.dyn.noKids ? 0 : 1; autosave(); rerender(); return;   // v2.6.2
    case "grave": if (BL.openGrave(s, d.id)) { V.sheet = null; V.pick = null; autosave(); } rerender(); return;   // v2.6.2; v7.9.1
    case "thrface": if (BL.threatFace(s)) autosave(); rerender(); return;   // v2.5.1
    case "wkset": if (!s.hero.blade && /^(sword1|short|axe|spear|great)$/.test(d.k)) s.hero.wk = d.k; autosave(); rerender(); return;   // v2.4.0
    case "guideok": BL.guideOk(s, d.id); autosave(); rerender(); return;   // v2.2.3
    case "guideoff": BL.guideOff(s); autosave(); rerender(); return;
    case "tile": case "sugt": V.tile = V.tile === d.id ? null : d.id; rerender(); return;   // v2.2.0: sugt = a suggestion on Home
    case "nightview": V.night = 1; V.nightTurn = s.turn; V.tile = null; rerender(); window.scrollTo(0, 0); return;   // v2.7.2: Day and Night
    case "dayview": V.night = 0; V.tile = null; rerender(); window.scrollTo(0, 0); return;
    case "cresend": V.cres = null; V.pick = null; // falls through: v5.7.0, straight on from the last result
    case "endforce": V.sheet = null; // falls through: end the season anyway
    case "endturn": {
      // v1.5.7 (Renzio): ask first if you still have actions this season
      if (d.a === "endturn" && SET.endwarn && !s.pending && !s.dead && BL.slotsLeft(s) > 0 && BL.actions(s).some(a => a.ok && (a.track === "hero" || (a.lead && a.track === "co")))) { V.sheet = "endwarn"; rerender(); return; }
      if (!BL.endTurn(s)) return;
      SFX.click(); buzz(10); if (SET.seasonpop && !s.dead) V.wantLedger = 1;   // v1.5.4 (Renzio): a season report pop-up once the season has turned
      const msg = s.dead || !s.stop ? "" : s.stop === "suspicion" ? "People are starting to talk." : s.stop === "money" || s.stop === "food" ? "Your company is in trouble." : "";
      if (msg) toast(msg);
      window.scrollTo(0, 0); changed(); return;
    }
    case "sparnow": { const A = BL.actions(s).find(x => x.id === "train_sword"); if (!A || !A.ok) { toast((A && A.why) || "You can't train this season."); return; }
      const P = BL.sparPartners(s).find(x => x.ref === d.r); s.sparWith = d.r; V.sheet = null; cresSnap(s, P ? `Spar with ${BL.given(P.p.name)}` : A.name, "deed"); runAction("train_sword", {}, 1); return; }
    case "act": {
      const A = BL.actions(s).find(x => x.id === d.id); if (!A || !A.ok) return;
      if (A.id === "nightout") { V.lightId = null; V.sheet = "night"; rerender(); return; }
      if (["contracts", "delve", "hunt", "drill", "study", "war", "scheme", "trouble", "cover", "adventure", "wilds", "dig", "gloam", "hunt_guest", "hboard"].includes(A.id)) { if (A.id === "war") { V.warT = null; V.warSkip = []; V.warWork = []; } if (A.id === "trouble") V.trBan = 0; if (A.id === "adventure") V.advKey = null; if (A.id === "trouble") V.trT = V.trBack = null; V.audList = 0; if (A.id === "contracts") { V.send = null; V.lead = null; V.co2 = []; } V.audOnly = null; V.pick = A.id; V.sheet = "pick"; rerender(); return; }
      if (TRAIN_ASK[A.id] && !d.ok) { V.trainAsk = A.id; V.trainBack = V.sheet; V.sheet = "trainok"; rerender(); return; }   // v1.3.4: see the XP first
      const fromAct = V.sheet === "acts" || (V.sheet === "trainok" && V.trainBack === "acts") ? "acts" : null;   // v1.7.4: Back returns to the list you picked from
      if (V.sheet === "acts" || V.sheet === "trainok" || V.sheet === "keep" || V.sheet === "lore" || V.sheet === "siege") V.sheet = null;   // v3.0.2: siege deeds from a keep's page, a tourney from a house's
      if (cresKind(A.id)) cresSnap(s, A.name, cresKind(A.id), A.id, {});   // v1.5.8 (Renzio): a results pop-up for everything in Fight and explore
      else if (TRAIN_ASK[A.id] || A.track === "hero") cresSnap(s, A.name, "deed", A.id, {});   // v1.7.4 (Renzio): training too, so you don't land back at the top
      if (V.cres) { V.cres.again = { a: "act", d: { id: A.id, ok: "1" } }; if (fromAct) V.cres.back = fromAct; }
      runAction(A.id, {}, d.rank?8:A.plan ? V.repeat : 1,!!d.rank); return;
    }
    case "go": {
      const o = {}; if (d.id === "contracts") { o.id = d.o; o.share = (V.share || 100) / 100; } if (d.id === "scheme") { o.id = d.o; o.how = d.how; o.mind = V.audMind ? 1 : 0; } if (d.id === "trouble") { o.id = d.o; if (V.trBan) { o.banners = 1; o.skip = (V.trSkip || []).slice(); } } if (d.id === "cover") o.how = d.o; if (d.id === "delve") o.site = d.o; if (d.id === "hunt") { o.lair = d.o; o.party = +d.p || 0; } if (d.id === "drill") o.tactic = d.o; if (d.id === "study") o.book = d.o; if (d.id === "adventure") { o.adv = +d.adv; o.key = d.o; } if (d.id === "wilds") o.land = d.o; if (d.id === "dig") o.dead = d.o === "dead"; if (d.id === "gloam" || d.id === "hboard") o.id = d.o; if (d.id === "hunt_guest") { o.guest = d.o; o.accident = d.acc === "1"; } if (d.al) o.alone = 1; if (d.q) o.quick = 1; if (d.cap) o.captain = +d.cap; if (d.by) o.by = d.by; if (["contracts", "trouble", "drill"].includes(d.id)) o.cos = selCos(s).map(c => c.id); if (o.alone) { delete o.share; delete o.cos; } else if (d.id === "contracts") { delete o.share; const A = boardArmy(s); o.send = A.send; o.co2 = A.co2; o.seat2 = A.seat2; o.lt2 = A.lt2; o.cos = Object.keys(A.send).filter(k => A.send[k] > 0).map(Number).concat(A.co2); if (!o.cos.length) return toast("Send someone."); }
      V.sheet = null; V.pick = null;
      // v1.5.7 (Renzio): a results pop-up once a contract is done, so you don't guess from the gold
      if (d.id === "contracts") { const C0 = (s.contracts || []).find(x => x.id === d.o); cresSnap(s, C0 ? C0.name || C0.title || "" : "", "contract"); }
      else if (cresKind(d.id)) cresSnap(s, (BL.actions(s).find(x => x.id === d.id) || {}).name || "", cresKind(d.id), d.id, o);
      if (V.cres && d.id !== "contracts") V.cres.again = { a: "go", d: Object.assign({}, d) };   // v1.7.4: "Do it again" from the results
      if (d.id === "contracts" || d.id === "hunt" || d.id === "trouble" || d.id === "gloam") SFX.horn();
      runAction(d.id, o, d.id === "study" ? V.repeat : 1); return;
    }
    // events and fights
    case "skipscene": BL.skipScene(s); changed(); return;
    case "choose": BL.choose(s, +d.i); SFX.click(); changed(); return;
    case "evcont": { const nb = $("#beastname"); if (nb && s.wolf && s.wolf.unnamed) BL.nameBeast(s, nb.value); const sw = $("#swordask"); if (sw && BL.swordAsk(s) && sw.value.trim()) toast(BL.nameSword(s, sw.value)); V.swordN = null; } { const bram = s.pending && s.pending.id === "smith_offer"; BL.eventContinue(s); changed(); if (bram && !s.pending && s.hero.weapon === 3 && BL.canLook(s, "own") && BL.lookFree(s, "own")) handle("look", { r: "own" }, el); } return;
    case "beastren": V.beastRen = !V.beastRen; rerender(); return;
    case "beastname": { const nb = $("#beastrename"); const r = BL.nameBeast(s, nb ? nb.value : ""); V.beastRen = 0; if (r) toast(r); changed({ keep: true }); return; }
    case "arrive": BL.setArrival(s, d.k); rerender(true); return;   // v9.0.0
    case "armyren": V.armyRen = V.armyRen ? 0 : 1; rerender(true); if (V.armyRen) setTimeout(() => { const e = $("#armyname"); if (e) e.focus(); }, 30); return;
    case "armyidea": { const e = $("#armyname"); if (e) e.value = d.w; return; }
    case "armyname": { const e = $("#armyname"), r = BL.nameArmy(s, e ? e.value : ""); V.armyRen = 0; if (r) toast(r); changed({ keep: true }); return; }
    case "sumpreset": V.sum = BL.summonPreset(s, d.k, d.w); V.sumPick = null; V.sumShare = d.k === "all" ? 100 : d.k === "beasts" ? 0 : -1; rerender(true); return;
    case "sumstep": { const k = d.k, cur = (V.sum && V.sum[k]) || 0, big = (s.hollow[k] || 0) > 40 ? Math.ceil(s.hollow[k] / 20) : 1; V.sum = Object.assign({}, V.sum, { [k]: Math.max(0, cur + +d.d * big) }); V.sumShare = -1;
      if (+d.d > 0 && V.sumOpen === "fight") { const out = BL.clampSummon(s, V.sum, "fight"); if ((out[k] || 0) <= cur) toast(k === "deathknight" && (s.hollow.deathknight || 0) > cur ? `All ${C.FIGHT_PLACES} places are taken: send one of the big dead home first.` : "No more to send."); }
      rerender(true); return; }
    case "cmdpick": V.cmdPick = d.k || null; rerender(true); return;   // v2.8.12: the summon command slots open a picker
    case "nop": return;
    case "sumglead": { const i = +d.i, cr0 = (V.sum && V.sum.creatures) || [], pre = cr0.includes(i) ? null : sumPrefer(s, i); if (!cr0.includes(i) && !pre) { rerender(true); return; } const cr = pre ? pre.creatures : cr0; V.sum = Object.assign({}, V.sum, { glead: i, creatures: cr, gco: ((V.sum && V.sum.gco) || []).filter(x => x !== i) }); V.sumShare = -1; if (V.cmdPick === "lead") V.cmdPick = null; rerender(true); return; }   // v2.8.5
    case "sumgco": { const i = +d.i, g = ((V.sum && V.sum.gco) || []).filter(x => ((V.sum && V.sum.creatures) || []).includes(x)), cr0 = (V.sum && V.sum.creatures) || []; if (!g.includes(i) && !cr0.includes(i)) { const pre = sumPrefer(s, i); if (!pre) { rerender(true); return; } V.sum = Object.assign({}, V.sum, { creatures: pre.creatures }); } const nx = g.includes(i) ? g.filter(x => x !== i) : g.concat(i).slice(-2); V.sum = Object.assign({}, V.sum, { gco: nx, co: ((V.sum && V.sum.co) || []).slice(0, 2 - nx.length) }); V.sumShare = -1; rerender(true); return; }
    case "sumlead": { const i = +d.i; V.sum = Object.assign({}, V.sum, { glead: null, lead: i, co: ((V.sum && V.sum.co) || []).filter(x => x !== i), deathknight: Math.max(1, (V.sum && V.sum.deathknight) || 0) }); V.sumShare = -1; V.sumPick = { lead: i, co: V.sum.co }; if (V.cmdPick === "lead") V.cmdPick = null; rerender(true); return; }
    case "sumco": { const i = +d.i, co = (V.sum && V.sum.co) || [], nx = co.includes(i) ? co.filter(x => x !== i) : co.concat(i).slice(-2); V.sum = Object.assign({}, V.sum, { co: nx, deathknight: Math.max((V.sum && V.sum.deathknight) || 0, 1 + nx.length) }); V.sumShare = -1; V.sumPick = { lead: V.sum.lead, co: nx }; rerender(true); return; }
    case "sumgrp": { const L = (V.creG && V.creG[d.k]) || [], cr = ((V.sum && V.sum.creatures) || []).filter(i => !L.includes(i)), hurt = i => BL.creHurt && BL.creHurt(s, s.hollow.creatures[i]); V.sum = Object.assign({}, V.sum, { creatures: d.v === "1" ? cr.concat(L.filter(i => !hurt(i))) : cr }); rerender(true); return; }   // v2.8.10
    case "sumcre": { const i = +d.i, cr = (V.sum && V.sum.creatures) || []; if (cr.includes(i)) V.sum = Object.assign({}, V.sum, { creatures: cr.filter(x => x !== i) }); else { const nx = sumPrefer(s, i); if (nx) V.sum = nx; } rerender(true); return; }
    case "rtype": V.rtype = d.t; rerender(true); return;
    case "leadpick": V.leadCap = +d.id; rerender(true); return;
    case "muster": { const m = BL.musterLevies(s, V.musterN == null ? Math.round(BL.musterRoom(s) / 2) : V.musterN); if (m) toast(m); SFX.horn(); changed(); return; }
    case "kidway": BL.setKidWay(s, +d.id, d.v); rerender(true); return;
    case "kidwed": { const key = `${d.id}:${d.m}`; if (V.wedAsk !== key) { V.wedAsk = key; rerender(true); return; } V.wedAsk = null; deedRes("A marriage", () => BL.wedKid(s, +d.id, +d.m)); SFX.level(); changed({ keep: true }); return; }
    case "stepdown": if (!V.stepAsk) { V.stepAsk = 1; rerender(true); return; } V.stepAsk = 0; { const m = BL.stepDown(s); if (m) toast(m); } changed(); return;
    case "ball": V.boardAll = !V.boardAll; rerender(true); return;
    case "blead": V.lead = d.v; V.co2 = (V.co2 || []).filter(k => k !== d.v); rerender(true); return;
    case "blts": V.boardLts = !V.boardLts; rerender(true); return;
    case "bco2": { const L = V.co2 || []; V.co2 = L.includes(d.v) ? L.filter(k => k !== d.v) : L.concat(d.v); rerender(true); return; }
    case "bandhire": { deedRes("A free company", () => BL.hireBand(s, d.id, d.t)); SFX.click(); return; }
    case "bandrenew": { deedRes("Contract renewed", () => BL.renewBand(s, d.id, d.t)); return; }
    case "bandrel": if (V.relAsk !== d.id) { V.relAsk = d.id; rerender(true); return; } V.relAsk = null; deedRes("Released", () => BL.releaseBand(s, d.id)); changed(); return;
    case "sumcancel": V.sumOpen = null; V.cmdPick = null; rerender(true); return;
    case "sumgo": { V.cmdPick = null;
      const sel = V.sum; V.sumOpen = null; V.sum = null;
      if (d.w === "fight") { BL.fight(s, "summon", sel); SFX.spell(); buzz(15); changed({ keep: true }); return; }
      if (d.w === "host") { V.tile = null; const gc = BL.dkCommand(s, sel), nm = gc.glead != null ? gc.name : sel.deathknight ? s.hollow.dkNames[sel.lead] : null; deedRes("Your dead hunt a host", () => BL.deadJob(s, "host", nm, sel)); SFX.spell(); return; }   // v1.7.1
      BL.battleRound(s, "summon", sel); SFX.spell(); buzz(18); const b = s.pending; if (b && b.type === "battle" && b.phase === "done") { b.result === "won" ? SFX.win() : SFX.lose(); } changed(); return;
    }
    case "bover": V.bov = d.k || null; V.bovAt = s.pending; rerender(true); return;   // v9.0.0: who's in an army, or the whole log
    case "pwno": V.pw = null; rerender(true); return;
    case "move": { if (priced(d.m) && d.m !== "summon" && pwOn(s) !== d.m) { V.pw = d.m; V.pwAt = s.pending; rerender(true); return; } V.pw = null;   // v9.0.0: whatever has a price says what it does first
      if (d.m === "summon") { V.sumOpen = "fight"; V.sum = BL.summonPreset(s, "all", "fight"); V.sumShare = 100; V.sumPick = null; /* v1.3.7: opens at a true 100% (it used to open on last time's pick) */ rerender(true); return; }
      const before = s.hero.hp, fb = s.pending.foe.hp;
      BL.fight(s, d.m);
      if (d.m === "spell" || d.m === "summon" || d.m === "fire") SFX.spell(); else if (s.pending && s.pending.foe && s.pending.foe.hp < fb) SFX.clash(); else SFX.thud();
      if (s.hero.hp < before) buzz(25); else buzz(8);
      if (s.dead) SFX.knell();
      else if (s.pending && s.pending.over === "won") { SFX.win(); buzz(20, 2); } else if (s.pending && s.pending.over === "lost") SFX.lose();
      changed({ keep: true }); return;
    }
    case "fightcont": BL.fightContinue(s); changed(); return;
    case "djopen": V.sumOpen = "host"; V.sum = BL.summonPreset(s, "all", "host"); V.sumShare = 100; V.sumPick = null; rerender(true); return;
    case "deadjob": { V.tile = null; deedRes(d.id === "host" ? "Your dead hunt a host" : "Your dead gather the restless", () => BL.deadJob(s, d.id)); SFX.spell(); return; }   // v1.6.8
    case "dg": { BL.dungeon(s, d.id); if (d.id === "raisebones") SFX.spell(); else SFX.click(); changed(); return; }
    case "btac": BL.battleSetup(s, "tactic", d.id); SFX.click(); changed({ keep: true }); return;
    case "bscout": BL.battleSetup(s, "scout"); changed({ keep: true }); return;
    case "bwithdraw": BL.battleSetup(s, "withdraw"); changed(); return;
    case "bquick": BL.quick(s); SFX.horn(); changed(); return;   // v9.1.0
    case "bbegin": BL.battleSetup(s, "begin"); SFX.horn(); buzz(15); changed(); return;
    case "bround": { if (priced(d.id) && d.id !== "summon" && pwOn(s) !== d.id) { V.pw = d.id; V.pwAt = s.pending; rerender(true); return; } V.pw = null;
      if (d.id === "summon") { V.sumOpen = "battle"; V.sum = BL.summonPreset(s, "all", "battle"); V.sumShare = 100; V.sumPick = null; rerender(true); return; }
      BL.battleRound(s, d.id);
      if (d.id === "summon") SFX.spell(); else SFX.clash();
      buzz(18);
      const b = s.pending; if (b && b.type === "battle" && b.phase === "done") { b.result === "won" ? SFX.win() : SFX.lose(); }
      changed(); return;
    }
    case "bcont": BL.battleContinue(s); changed(); return;
    case "rpskip": window.BLM.skipReplay(d.id); window.BLM.startReplays(s, SET.motion); return;
    case "rpspeed": window.BLM.toggleSpeed(); return;
    case "life": V.lifeF = d.f; V.sheet = "life"; rerender(); { const b = document.querySelector(".sheet"); if (b) b.scrollTop = 0; } return;
    case "treeside": treeGo(+d.d); return;
    case "famtree": V.sheet = null; V.tab = "chron"; (V.sec = V.sec || {}).chron = "tree"; V.treeAt = null; rerender(); window.scrollTo(0, 0); return;
    case "lastpick": V.lastP = V.lastP === d.k ? "" : d.k; rerender(); return;
    case "lastmore": V.lastMore = V.lastMore === d.k ? "" : d.k; rerender(); return;
    case "lastdo": { const [g, id, z] = d.k.split("|"), t = BL.lastDo(S, g, id, +z); V.lastP = ""; SFX.click(); toast(t); changed(); return; }
    case "chestat": V.chestAt = +d.i; rerender(); return;   // v7.0.0: which thing in the chest
    case "stplay": case "stspeed": case "stskip": case "ststill": window.BLS.tap(d.a, el); return;   // v7.0.0: the stage
    case "replay": { window.BLM.replayAgain(d.id); const box = el.parentNode && el.parentNode.querySelector(`.replay[data-id="${d.id}"]`); if (box) { box.dataset.auto = "1"; box.removeAttribute("data-run"); window.BLM.startReplays(s, SET.motion); } return; }
    case "raise": BL.raise(s, d.k); if (d.k !== "leave") SFX.spell(); changed(); return;
    case "bind": { const r = BL.bindDead(s, d.k); if (r) SFX.spell(); changed(); return; }
    case "trophy": BL.trophy(s, d.id); if (d.id === "raise") SFX.spell(); else SFX.coin(); changed(); return;
    case "words": V.house.words = d.w; rerender(true); return;
    // v0.2a: the realm
    case "lens": V.lens=d.k;V.lensMenu=0;rerender(true);return;
    case "lensmenu": V.lensMenu=V.lensMenu?0:1;rerender(true);return;
    case "place": { V.placeBack = V.sheet && V.sheet !== "place" && V.sheet !== "which" ? V.sheet : null; V.placeId = BL.markPlace(d.id); V.sheet = "place"; SFX.click(); rerender(); return; }   // v7.0.0: a wild place, or what happened at a keep
    case "stand": V.standAt = V.standAt === d.id ? null : d.id; SFX.click(); rerender(true); return;   // v7.0.0
    case "which": V.which = d.ids; V.sheet = "which"; SFX.click(); rerender(); return;
    case "atlas": V.atlas=+d.z;rerender(true);return;
    case "houseshere": V.sec = Object.assign(V.sec || {}, { realm: "houses" }); OPEN["lh-" + d.id] = 1; store("bl-open", OPEN); SFX.click(); lhSettle(d.id, 1); return;   // v7.10.2
    case "prov": { V.prov = d.id; SFX.click(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    case "waropen": V.warT = d.id; V.pick = "war"; V.sheet = "pick"; rerender(); return;
    case "warpick": V.warT = d.id || null; rerender(); return;
    case "trban": { V.trBan = !V.trBan; rerender(true); return; }
    case "trbanrow": { const k = d.id, L = V.trSkip = V.trSkip || []; V.trSkip = L.includes(k) ? L.filter(x => x !== k) : L.concat(k); rerender(true); return; }   // v3.3.1   // v3.0.1: call your banners against trouble
    case "banall": { V[d.k === "tr" ? "trSkip" : "warSkip"] = d.v === "1" ? [] : BL.muster(s).map(m => m.from); rerender(true); return; }
    case "warban": { const k = d.id, L = V.warSkip = V.warSkip || []; V.warSkip = L.includes(k) ? L.filter(x => x !== k) : L.concat(k); rerender(true); return; }   // v2.8.10: call or leave home one banner
    case "warsup": V.warSup = d.v; rerender(true); return;
    case "warpay": V.warPay = +d.v; rerender(true); return;
    case "warnight": V.warNight = +d.v; rerender(true); return;
    case "warwork": { const L = V.warWork || []; V.warWork = L.includes(d.v) ? L.filter(k => k !== d.v) : L.concat(d.v); rerender(true); return; }
    case "comeset": BL.comeSet(s, d.v, d.one); rerender(true); return;   // v9.1.0: who comes with you (alone.js)
    case "comestep": { const q = BL.comeSome(s), H = s.hollow, k = d.k, st = Math.max(1, Math.round(H[k] / 10)); BL.comeSome(s, { ...q, creatures: [], [k]: Math.max(0, Math.min(H[k], (q[k] || 0) + +d.d * st)) }); rerender(true); return; }
    case "warlone": V.warLone = d.v ? 1 : 0; V.warT = null; rerender(); return;
    case "wargo": if (d.al) { const t = V.warT; V.sheet = null; V.pick = null; V.warLone = 0; SFX.horn(); runAction("war", { target: t, alone: 1 }, 1); return; } { const t = V.warT; V.sheet = null; V.pick = null; SFX.horn(); buzz(20, 2); cresSnap(S, "March to war", "deed"); runAction("war", { target: t, supply: V.warSup, pay: !!V.warPay, night: !!V.warNight, skip: (V.warSkip || []).slice(), ...((V.warWork || []).length ? { tonight: V.warWork.slice() } : {}) }, 1); V.warSkip = []; V.warNight = 0; V.warWork = []; if (S.pending) V.cres = null; return; }   // v2.8.10 (Renzio: "Sounding the march doesnt do anything"): when they shut the gates, say so
    case "schemeopen": V.audOnly = d.id || null; V.audBack = d.id ? V.sheet : null; V.pick = "scheme"; V.sheet = "pick"; rerender(); return;   // 16 Dec (Renzio): from a keep, just that lord
    case "weighland": V.weighLand = d.id ? {event:s.pending, choice:d.id} : null; rerender(); return;
    case "fall": V.weighLand=null; BL.fallChoose(s, d.id); SFX.level(); changed(); return;

    case "maskdone": BL.maskDone(s); SFX.spell(); changed(); return;
    case "nightdoor": { const k = d.k; if (k === "mask") BL.maskMake(s); else if (!s.pending) BL._.openEvent(s, { tree: "wd_tree", leads: "wd_leads", errand: "wd_errand", castle: "nc_mine" }[k]); if (s.pending) { V.sheet = null; V.lightId = null; } changed(); return; }
    case "shelfat": V.shelfAt = +d.i; rerender(true); return;   // v9.1.0: the shelves (shelves.js)
    case "shelfpg": V.shelfPg = +d.v; V.shelfAt = 0; rerender(); return;
    case "sealon": V.sealOn = 1; rerender(); return;
    case "sealno": V.sealOn = 0; rerender(); return;
    case "sealgo": case "sealopen": if (s.pending) return; BL._.openEvent(s, d.a === "sealopen" ? "sl_open" : "sl_seal:" + d.n); V.sealOn = 0; if (s.pending) V.sheet = null; changed(); return;
    case "nightopen": V.lightId = null; V.sheet = "night"; rerender(); return;   // v9.1.0: the realm at night (nightmap.js, ui-night.js)
    case "light": V.lightId = V.lightId === +d.id ? null : +d.id; rerender(); return;
    case "nightas": BL.nightDress(s, d.v); rerender(true); return;
    case "nightcall": V.callId = d.id; V.sheet = "nightcall"; rerender(); return;
    case "nightcallgo": { const id = V.callId; V.sheet = null; cresSnap(s, `${HNm(id)}, at night`, "deed"); const w = BL.nightCall(s, id, d.k); if (w) { V.cres = null; toast(w); } SFX.spell(); changed(); return; }
    case "nightride": { const p = BL.nightPage(s, +d.id); if (!p) { toast("It isn't there any more."); V.lightId = null; rerender(); return; } V.sheet = null; V.lightId = null; cresSnap(s, p.name, "deed"); const w = BL.nightRide(s, +d.id, { as: p.mask ? BL.nightNow(s) : "me", ...(d.q ? { quick: 1 } : {}) }); if (w) { V.cres = null; toast(w); } else SFX.horn(); changed(); return; }
    case "sendopen": V.send = { lord: d.lord || null, target: d.target || null, orders: "careful", co: "" }; V.sheet = "send"; rerender(); return;
    case "rollopen": V.sheet = "roll"; rerender(); $("#sheet").scrollTop = 0; return;
    case "sendset": if (d.k === "lord") { const a = V.send.lords || (V.send.lord ? [V.send.lord] : []); V.send.lords = a.includes(d.v) ? (a.length > 1 ? a.filter(x => x !== d.v) : a) : a.concat(d.v); V.send.lord = V.send.lords[0]; } else V.send[d.k] = d.v; rerender(true); return;
    case "sendall": { const m = BL.sendAll(s); V.sheet = null; toast(m); changed(); return; }   // v6.0.0
    case "senddo": { const [kind, id] = V.send.target.split(":"); const msg = BL.sendCampaign(s, { lord: V.send.lord, with: (V.send.lords || []).slice(1), target: { kind, id }, orders: V.send.orders || "careful", co: V.send.co ? +V.send.co : null, cos: V.send.co ? [+V.send.co] : [], wall: V.send.wall ? +V.send.wall : null }); V.send.lords = null; V.send.target = null; V.sheet = null; SFX.horn(); toast(msg); changed(); return; }
    case "gift": deedRes("A gift", () => BL.gift(s, d.id)); SFX.coin(); changed({ keep: true }); return;
    case "renounce": if (!window.confirm || window.confirm("Renounce your oath? Your liege will not forgive it.")) { deedRes("Oath renounced", () => BL.renounce(s)); changed(); } return;
    case "bond": V.bondBack = V.sheet || null; V.bond = d.k; V.sheet = "bond"; rerender(); $("#sheet").scrollTop = 0; return;   // v8.1.0
    case "between": V.betweenH = d.h; V.sheet = "between"; rerender(); return;   // v6.0.0
    case "quarrelopen": if (BL.quarrelOpen(s, d.h)) V.sheet = null; changed(); return;
    case "hostask": { const t = BL.hostAsk(s, d.h, d.k); V.sheet = null; BL.tell(s, "The host in the valley", t); changed(); return; }
    case "regionwho": V.sheet = "region"; (V.ptab = V.ptab || {}).region = "name"; rerender(); return;
    case "warsettle": { const t = BL.settleWar(s, d.h, d.k); if (!s.realm.houses[d.h].war) { V.sheet = null; BL.tell(s, "It's over", t); } else toast(t); changed(); return; }
    case "word": { V.sheet = null; const t = BL.reignGo(s, d.k); if (t) toast(t); changed(); return; }   // v6.0.0
    case "gccall": { toast(BL.gcCall(s, d.k)); changed(); return; }   // v6.0.0
    case "gctalk": { const w = BL.gcTalk(s, d.h); if (w) toast(w); else V.sheet = null; changed(); return; }
    case "dead": V.dead = d.k; V.ask = null; if (V.sheet !== "dead") V.deadBack = V.sheet === "arise" ? null : V.sheet || null; V.sheet = "dead"; rerender(); $("#sheet").scrollTop = 0; return;   // v8.2.0: somebody in the Hollow
    case "deadask": V.ask = d.i == null ? null : { i: +d.i, q: d.q || null, n: +d.n || 0 }; rerender(true); $("#sheet").scrollTop = 0; return;
    case "deadnear": { const r = BL.setNear(s, d.k, d.on === "1"); if (r) toast(r); changed({ keep: true }); return; }
    case "trick": { const r = BL.trick(s, d.k); if (!r) return; V.trick = { k: d.k, t: r }; changed({ keep: true }); $("#sheet").scrollTop = 0; return; }   // v8.2.0: for nothing
    case "below": { const w = BL.belowGo(s, d.k); if (w) toast(w); else V.sheet = null; changed(); return; }
    case "firstask": { const w = BL.firstAsk(s); if (w) toast(w); else V.sheet = null; changed(); return; }   // v8.2.0
    case "evening": { const w = BL.eveningGo(s, d.k); if (w) toast(w); else V.sheet = null; changed(); return; }   // v6.0.0
    case "caller": { const w = BL.seeCaller(s, d.q); if (w) toast(w); else V.sheet = null; changed(); return; }
    case "listsgo": { V.sheet = null; if (!BL.act(s, d.k === "tourney" ? "tourney" : "lists")) toast("Not this season."); changed(); return; }   // v6.0.0
    case "landgo": { V.sheet = null; const t = BL.landGo(s, d.k); if (t) toast(t); changed(); return; }   // v6.0.0
    case "holds": V.holdH = d.h; V.holdK = null; V.holdsBack = V.sheet === "lore" ? "lore" : null; V.sheet = "holds"; rerender(); return;   // v8.3.0: what holds a high lord up (holds.js)
    case "holdk": V.holdK = V.holdK === d.k ? null : d.k; rerender(); return;
    case "holdgo": { const w = BL.holdStart(s, V.holdH, d.k, d.w); if (w) toast(w); else V.holdK = null; changed(); return; }
    case "holdstop": toast(BL.holdStop(s)); changed(); return;
    case "holdend": V.sheet = null; BL._.openEvent(s, "hu_end:" + d.h); changed(); return;
    case "sowgo": V.sheet = null; BL._.openEvent(s, "hu_sow:" + d.id); changed(); return;
    case "handask": { const w = BL.handAsk(s, d.h, d.u); toast(w || "They're on your list of matches, under Family."); changed(); return; }
    case "overgo": { const w = BL.overGo(s); if (w) toast(w); else V.sheet = null; changed(); return; }   // v8.3.0: go and see your overlord (liege.js)
    case "oathsay": { const w = BL.oathSay(s, d.p); toast(w); changed(); return; }   // v8.3.0 (whose.js)
    case "regionask": V.sheet = null; BL.regionOpen(s, d.i); changed(); return;   // v6.0.0
    case "regionname": { const t = BL.regionAsk(s, d.k); if (s.pending) V.sheet = null; else toast(t); changed(); return; }
    case "warsopen": V.sheet = "wars"; if (d.h) (V.ptab = V.ptab || {}).wars = d.h; rerender(); return;   // v5.3.0
    case "waraim": toast(BL.setWarAim(s, d.h, d.k, d.id)); changed({ keep: true }); return;
    case "warhow": toast(BL.warHow(s, d.h, d.k)); changed({ keep: true }); return;
    case "peace": V.peaceH = d.h; V.sheet = "peace"; rerender(); return;   // v3.0.7: the price of peace, chosen
    case "peaceterm": if (!window.confirm || window.confirm("Make peace on these terms?")) { const h = V.peaceH; V.sheet = null; deedRes("Peace", () => BL.peaceTerm(s, h, d.k, d.ref)); changed({ keep: true }); } return;
    case "kneel": if (!window.confirm || window.confirm(`Surrender to House ${C.HOUSES[d.h].name}?\n\n${BL.yieldLine(s, d.h)}`)) { deedRes("Fealty", () => BL.swearFealty(s, d.h)); changed(); } return;
    case "tentsup": { const r = BL.tentsUp(s); if (r) toast(r); changed({ keep: true }); return; }
    case "gar": { const r = s.realm.hold[d.id]; toast(BL.setGarrison(s, d.id, r.gar + +d.d)); changed({ keep: true }); return; }
    case "castopen": V.castId = d.id; V.sheet = "castellan"; rerender(); return;
    case "castset": toast(BL.setCastellan(s, V.castId, d.k)); V.sheet = null; changed(); return;
    case "capopen": V.capCo = +d.id; V.sheet = "captain"; rerender(); return;
    case "buildopen": V.buildId = d.id; V.buildBack = d.from === "keep" ? 1 : 0; V.sheet = "build"; rerender(); return;
    case "matchopen": V.sheet = "match"; rerender(); return;
    case "marry": if (!window.confirm || window.confirm("Marry? It's for life.")) { deedRes("A marriage", () => BL.marry(s, +d.id)); SFX.level(); V.sheet = null; changed({ keep: true }); } return;
    case "sfocus": BL.setSpouseFocus(s, d.v); changed({ keep: true }); return;
    case "sgift": deedRes("A gift", () => BL.spouseGift(s, d.k)); V.sheet = null; SFX.coin(); changed({ keep: true }); return;
    case "makecase": deedRes("Your case", () => BL.makeCase(s)); changed({ keep: true }); return;   // v3.5.1
    case "kinkeep": deedRes("A promise kept", () => BL.kinKeep(s, d.w)); changed({ keep: true }); return;   // v5.4.0
    case "doordead": { const f = +d.id; if (d.n) deedRes(d.n.split(",")[0], () => BL.setDoor(s, f, d.n)); else toast(BL.setDoor(s, f, "")); changed({ keep: true }); return; }
    case "unbury": if (V.unbAsk !== d.b) { V.unbAsk = d.b; rerender(true); return; } V.unbAsk = null; deedRes("Out of the ground", () => BL.unbury(s, d.b)); changed({ keep: true }); return;
    case "nthdo": V.nthDo = d.k; rerender(true); return;   // v5.5.0
    case "nthwho": V.nthWho = d.w; rerender(true); return;
    case "tellking": deedRes("At Kingsreach", () => BL.tellKing(s)); changed({ keep: true }); return;   // v9.0.0 (ready.js)
    case "rdypick": V.rdy = V.rdy === d.k ? null : d.k; rerender(); return;
    case "rdygo": { const k = d.k; V.rdy = null; deedRes(C.READY[k].name.replace("King", s.hero.sex === "f" ? "Queen" : "King"), () => BL.readyGo(s, k, d.id)); changed({ keep: true }); return; }
    case "candle": deedRes("The Grey Candle", () => BL.candleGo(s)); changed({ keep: true }); return;
    case "nthgo": { const k = d.k; V.nthDo = null; deedRes(C.NTH[k].name, () => BL.nthStart(s, k, d.w, d.x)); changed({ keep: true }); return; }
    case "nthdig": deedRes("Wolfgap", () => BL.nthDig(s)); changed({ keep: true }); return;
    case "lentgive": deedRes("As sworn", () => BL.lentGive(s, +d.i)); changed({ keep: true }); return;   // v5.5.0
    case "settle": deedRes("Settled", () => BL.settleKeep(s, d.id)); SFX.coin(); changed({ keep: true }); return;   // v5.4.0
    case "kfleave": deedRes("The King's leave", () => BL.askLeave(s, d.h)); changed({ keep: true }); return;
    case "kfshield": deedRes("The King's shield", () => BL.callShield(s, d.id)); changed({ keep: true }); return;
    case "keyegift": deedRes("A gift to Kingsreach", () => BL.keyeGift(s)); SFX.coin(); changed({ keep: true }); return;   // v3.4.0
    case "giftopen": V.giftBack = V.sheet; V.giftRef = d.r; V.sheet = "gift"; rerender(); return;   // v3.3.2
    case "giftdo": { const r = BL.kitGift(s, V.giftRef, d.k); if (r) toast(r); SFX.coin(); changed({ keep: true }); return; }
    case "arrangeopen": V.arrLord = d.id || null; V.arrBack = d.id ? "keep" : null; if (d.id) (V.ptab = V.ptab || {}).arr = "house"; V.sheet = "arrange"; rerender(); return;
    case "arrlord": V.arrLord = d.id; V.ptab = V.ptab || {}; V.ptab.arr = "house"; rerender(); return;   // v1.8.34: on to the house
    case "arrange": deedRes("A match", () => BL.arrangeMatch(s, V.arrLord, d.h)); SFX.coin(); V.sheet = null; changed({ keep: true }); return;
    case "agentsopen": V.sheet = "agents"; rerender(); return;
    case "hireag": deedRes("A new agent", () => BL.hireAgent(s, +d.id)); SFX.coin(); changed({ keep: true }); return;
    case "adismiss": deedRes("Paid off", () => BL.dismissAgent(s, +d.id)); changed({ keep: true }); return;
    case "guard": toast(BL.setGuard(s, d.ref || null)); changed({ keep: true }); return;
    case "recall": toast(BL.recallAgent(s, d.h)); changed({ keep: true }); return;
    case "secret": deedRes("A secret used", () => BL.useSecret(s, d.h)); SFX.level(); changed({ keep: true }); return;
    case "ldenvoy": V.misBack = V.sheet === "lore" ? "lore" : null; V.misHere = !!V.misBack; V.mis = { type: "envoy", key: "h:" + d.h }; V.sheet = "mission"; rerender(); return;   // v3.0.2: from a house's page
    case "misopen": V.misBack = null; V.misHere = false; V.mis = {}; V.sheet = "mission"; rerender(); return;
    case "heldmis": V.misBack = ["keep", "lore", "claimkin", "holds"].includes(V.sheet) ? V.sheet : null; V.misHere = !!V.misBack; V.mis = { type: d.t, key: d.k }; V.sheet = "mission"; rerender(); return;   // v1.8.23
    case "exchange": deedRes("Under a white flag", () => BL.exchangeCaptive(s,d.id,d.pid)); return;
    case "ransom": deedRes("Ransom", () => BL.ransom(s, d.id)); SFX.click(); changed({ keep: true }); return;
    case "misset": V.mis[d.k] = d.v || null; if (d.k !== "loud") V.mis.loud = null; if (d.k === "type") { V.mis.key = null; V.mis.esc = null; } rerender(); return;
    case "shmode": { const m = BL.setShadowMode(s, d.v); if (m) toast(m); rerender(true); return; }
    case "misgo": deedRes("A mission", () => BL.sendMission(s, V.mis.type, d.ref, V.mis.key, V.mis.esc ? +V.mis.esc : undefined)); SFX.click(); V.sheet = null; V.mis = null; changed({ keep: true }); return;
    case "advopen": V.advId = +d.id; V.sheet = "adv"; rerender(); return;
    case "advhire": deedRes("Adventurers", () => BL.hireAdv(s, V.advId, d.k)); SFX.coin(); V.sheet = null; changed({ keep: true }); return;
    case "mindopen": V.mindBack = null; V.mindLast = null; V.mindT = null; V.sheet = "mind"; rerender(); return;
    case "audmind": V.audMind = +d.v; rerender(true); return;
    case "spar": s.sparWith = d.r || null; rerender(true); return;
    case "lordsword": toast(BL.lordSwordAsk(s, d.id)); changed({ keep: true }); return;
    case "legask": deedRes("A legend", () => BL.legendAsk(s, d.id, +d.m)); return;
    case "want": { const y = V.sheet ? $("#sheet").scrollTop : 0; toast(BL.wantSet(s, d.k)); changed(); if (V.sheet) $("#sheet").scrollTop = y; return; }   // v8.2.0
    case "fargo": { const t = BL.farGo(s); if (t) toast(t); changed(); return; }
    case "legduel": { if (window.confirm && !window.confirm("Challenge them to a duel? You fight it yourself, to the yield. Lose or yield, and you take a wound, drop to 30% health and lose a little renown. You can't try again for a year.")) return; const t = BL.legendDuel(s, d.id); if (t) toast(t); else { V.sheet = null; } changed(); return; }
    case "audread": { const t = BL.useMind(s, "foe:" + d.id, 0); toast(t.length > 140 ? t.slice(0, 137) + "…" : t); changed({ keep: true }); return; }
    case "relieve": if (!s.realm.threats.some(t => t.id === d.id)) return; V.sheet = null; BL._.openEvent(s, "besieged:" + d.id); changed(); return;   // v3.0.4: the besieged pop-up again, from Home or the keep
    case "deadgar": toast(BL.deadGarrison(s, d.id, +d.n)); changed({ keep: true }); return;   // v3.1.0
    case "kidhand": deedRes("With your child", () => BL.kidHand(s, +d.id, d.k)); changed({ keep: true }); return;   // v3.1.0
    case "betroth": if (!window.confirm || window.confirm("Make the promise?")) { deedRes("A betrothal", () => BL.betroth(s, +d.id, d.h)); changed({ keep: true }); } return;   // v3.1.0
    case "betbreak": if (!window.confirm || window.confirm("Break the betrothal? They'll take it as an insult.")) { deedRes("A broken promise", () => BL.breakBetrothal(s, +d.id)); changed({ keep: true }); } return;
    case "gwopen": V.gq = d.q; V.sheet = "greatw"; rerender(); return;   // v3.1.0
    case "gwname": toast(BL.makeGreatWarden(s, d.q, d.id)); V.sheet = null; changed({ keep: true }); return;
    case "gwrevoke": if (!window.confirm || window.confirm("Strip them of the wardenship?")) { toast(BL.revokeGreatWarden(s, d.q)); V.sheet = null; changed({ keep: true }); } return;
    case "kneelsum": if (!window.confirm || window.confirm("Summon them to kneel? If they refuse, they'll remember it.")) { deedRes("A summons", () => BL.summonKneel(s, d.h)); changed({ keep: true }); } return;   // v3.1.0
    case "pilseek": deedRes("A Pillar sought", () => BL.pillarSeek(s, +d.id)); changed({ keep: true }); return;   // v3.0.8
    case "sibknight": deedRes("A knighting", () => BL.sibKnight(s, +d.id)); changed({ keep: true }); return;   // v3.0.6
    case "sibgrant": if (!window.confirm || window.confirm("Grant this keep to them?")) { deedRes("Land granted", () => BL.grantLand(s, d.id, d.who)); changed({ keep: true }); } return;
    case "sgask": V.sgAsk = d.id || null; rerender(); return;
    case "sgscout": toast(BL.siegeScouts(s)); changed({ keep: true }); return;   // v3.0.3: the siege
    case "sgplan": BL.siegePlan(s, d.v); changed({ keep: true }); return;
    case "sgsend": toast(BL.siegeSendHome(s, d.id)); changed({ keep: true }); return;
    case "sgcall": toast(BL.siegeCall(s, d.id)); changed({ keep: true }); return;
    case "terms": { const t = BL.offerTerms(s, d.k); SFX.coin && 0; toast(t); changed({ keep: true }); return; }
    case "siegemind": toast(BL.siegeMind(s, +d.p)); changed({ keep: true }); return;
    case "pupopen": V.pupId = d.id; V.pupGentle = 0; V.sheet = "puppet"; rerender(); return;
    case "pupg": V.pupGentle = +d.v; rerender(true); return;
    case "pupwarm": deedRes("The Mind", () => BL.warmPuppet(s, V.pupId)); return;
    case "pupfree": { const how = d.h || (V.pupGentle ? "gentle" : "let"), o = d.o || null; if (window.confirm && !window.confirm(o === "keep" ? "Order them to step down and give you the keep?" : "Let them go?")) return; deedRes(o ? "A last order" : "Released", () => BL.releasePuppet(s, V.pupId, how, o)); V.cres && (V.cres.back = "mind"); return; }
    case "forget": if (!window.confirm || window.confirm("Use the forgetting? Once a generation.")) deedRes("The forgetting", () => BL.forget(s)); return;
    case "mind": { const cost0 = BL.mindCost ? BL.mindCost(s, +d.p) : (C.MIND[+d.p] || {}).mana || 0; const t = BL.useMind(s, d.k, +d.p); SFX.spell(); if (V.sheet === "mind" || V.sheet === "puppet") { V.mindLast = null; cresSnap(s, "The Mind", "deed"); Object.assign(V.cres, { msg: t, back: "mind", mana: V.cres.mana + (!REFUSED.test(t) ? cost0 : 0) }); if (REFUSED.test(t)) { V.cres = null; toast(t); } else V.sheet = null; changed({ keep: true }); return; } else if (/^wc:/.test(d.k) && / mind /.test(t)) { V.vetRes = { title: "Their mind", text: t, id: +d.k.slice(3) }; V.vetBack = V.sheet; V.sheet = "vetres"; rerender(); } else toast(t); changed({ keep: true }); return; }
    case "eduopen": V.eduKid = +d.id; V.eduKind = d.v; V.sheet = "edu"; rerender(); return;
    case "educate": deedRes("Schooling", () => BL.educate(s, V.eduKid, V.eduKind, d.t)); V.sheet = null; changed({ keep: true }); return;
    case "nameheir": if (!window.confirm || window.confirm("Name them your heir?")) { deedRes("Your heir", () => BL.nameHeir(s, +d.id)); SFX.level(); changed({ keep: true }); } return;
    case "telltell": if (!window.confirm || window.confirm("Tell them what you are? It can't be taken back.")) { if (BL.zealTell(s, d.ref)) V.sheet = null; else deedRes("The truth", () => d.ref === "sp" ? BL.tellMate(s) : d.ref === "spy" ? BL.tellSpy(s) : BL.tellPillar(s, +d.ref.slice(5))); SFX.spell(); changed({ keep: true }); } return;   // v2.8.9
    case "tell": if (!window.confirm || window.confirm("Tell them what you are?")) { deedRes("The truth", () => BL.tellSecret(s, +d.id)); SFX.spell(); changed({ keep: true }); } return;
    case "fosteropen": V.fosterKid = +d.id; V.sheet = "foster"; rerender(); return;
    case "foster": deedRes("Fostered", () => BL.foster(s, V.fosterKid, d.h)); V.sheet = null; changed({ keep: true }); return;
    case "recallward": deedRes("Brought home", () => BL.recallWard(s, +d.id)); changed({ keep: true }); return;
    case "wardopen": V.sheet = "ward"; rerender(); return;
    case "keptopen": V.keptH = d.h; V.keptN = d.n; V.keptAsk = null; V.sheet = "kept"; rerender(); $("#sheet").scrollTop = 0; return;   // v5.2.1
    case "keptask": V.keptAsk = d.k; rerender(true); return;
    case "keptpost": deedRes("A place in your service", () => BL.keptPost(s, d.n, d.h, d.k)); return;
    case "keptwed": V.keptAsk = null; deedRes("A marriage", () => BL.keptWed(s, d.n, d.h, +d.k)); return;
    case "keptclaim": V.keptAsk = null; deedRes("A claim", () => BL.keptClaim(s, d.n, d.h)); return;
    case "kepthome": V.keptAsk = null; deedRes("Sent home", () => BL.keptHome(s, d.n, d.h)); return;
    case "takeward": deedRes("A ward", () => BL.takeWard(s, d.id)); V.sheet = null; changed({ keep: true }); return;
    case "returnward": deedRes("Sent home", () => BL.returnWard(s, +d.id)); changed({ keep: true }); return;
    case "callfav": deedRes("A favour", () => BL.callFavour(s, d.id, d.k)); changed({ keep: true }); return;
    case "usesec2": deedRes("A secret used", () => BL.useSecret2(s, d.id, d.k)); changed({ keep: true }); return;
    case "seekwitch": BL.seekWitch(s, d.id); changed(); return;
    case "openroute": toast(BL.openRoute(s, d.h)); changed({ keep: true }); return;
    case "closeroute": toast(BL.closeRoute(s, d.h)); changed({ keep: true }); return;
    case "charter": toast(BL.charter(s, d.id, d.k)); changed({ keep: true }); return;
    case "borrow": deedRes("A loan", () => BL.borrow(s, +d.n)); changed({ keep: true }); return;
    case "repay": deedRes("Repaid", () => BL.repay(s, d.id)); changed({ keep: true }); return;
    case "cmd": {
      const el2 = document.getElementById("cmdbox"), r = BL.parseCommand(s, el2 ? el2.value : "");
      V.cmdMsg = "";
      if (r.err) { V.cmdMsg = r.err; rerender(true); return; }
      if (r.help) { V.cmdMsg = `Commands: ${C.COMMANDS.map(c => c[0]).join(", ")}, hunt (a beast or a guest), march on (a holding), wilds (a land), end.`; rerender(true); return; }
      if (r.end) { handle("endturn", {}, null); return; }
      const A = BL.actions(s).find(x => x.id === r.id);
      if (!A) { V.cmdMsg = "You can't do that now."; rerender(true); return; }
      if (!A.ok) { V.cmdMsg = A.why || "You can't do that now."; rerender(true); return; }
      if (!Object.keys(r.o).length && ["contracts", "delve", "hunt", "drill", "study", "war", "scheme", "trouble", "cover", "adventure", "wilds", "dig", "gloam", "hunt_guest"].includes(r.id)) { V.pick = r.id; V.sheet = "pick"; rerender(); return; }
      runAction(r.id, r.o, 1); return;
    }
    case "fossil": { deedRes("Raised", () => BL.raiseFossil(s, +d.i)); SFX.spell(); return; }
    case "watch": toast(BL.postWatch(s, +d.n)); changed({ keep: true }); return;
    case "squireto": toast(BL.assignSquire(s, +d.id, d.k)); changed({ keep: true }); return;
    case "capone": V.offCo = +d.id; V.sheet = "capone"; rerender(); return;
    case "ltlist": V.offCo = +d.id; V.ltSel = null; V.sheet = "lts"; rerender(); return;
    case "ltdismiss": { const r = BL.dismissCaptain(s, +d.id, +d.i); if (r) toast(r); V.ltSel = null; changed({ keep: true }); return; }
    case "dksopen": V.dkSel = d.i === "" || d.i === "-1" ? null : +d.i; V.dkRen = null; V.sheet = "dks"; rerender(); return;
    case "dksel": V.dkSel = d.i === "" ? null : +d.i; V.dkRen = null; rerender(true); return;
    case "ltsel": V.ltSel = d.r || null; rerender(true); return;
    case "offopen": V.offK = d.k || null; V.sheet = "officers"; rerender(); return;
    case "sqmovepick": V.sqMove = d.id ? { id: +d.id, k: d.k } : null; rerender(true); return;
    case "sqmove": V.sqMove = null; toast(BL.assignSquire(s, +d.id, d.k)); changed({ keep: true }); return;
    case "sqspar": deedRes("Sparring", () => BL.sparSquire(s, +d.id)); return;
    case "sqcouncil": deedRes("At your council", () => BL.sqCouncil(s, +d.id)); return;   // v2.8.14
    case "sqletters": deedRes("Your letters", () => BL.sqLetters(s, +d.id)); return;
    case "sqdrill": deedRes("On the drill yard", () => BL.sqDrill(s, +d.id)); return;   // v3.0.8
    case "askward": if (!confirm(`Ask for a ward? The gift that goes with it costs ${BL.wardCost(s, d.id)} gold.`)) return; deedRes("A ward for your hall", () => BL.askWard(s, d.id)); return;
    case "sqride": toast(BL.squireRide(s, +d.id)); changed({ keep: true }); return;
    case "patrol": toast(BL.postPatrol(s, +d.n)); changed({ keep: true }); return;
    case "flmarshal": toast(BL.setFlMarshal(s, d.n)); changed({ keep: true }); return;   // v2.6.4
    case "marshal": toast(BL.setMarshal(s, d.n)); changed({ keep: true }); return;
    case "gloamgo": if (d.all) { V.sheet = null; SFX.horn(); runAction("gloam", { id: d.o, all: 1 }, 1); return; } V.pick = "gloam"; V.sheet = "pick"; rerender(); return;
    case "pyre": { const t = BL.pyre(s, d.o); s.report = [t]; s.repDate = "The pyre"; SFX.spell(); V.tab = "home"; changed(); return; }
    case "takegift": if (!window.confirm || window.confirm("Ask for the undying gift? It can't be given back.")) { const t = BL.takeGift(s); s.report = [t]; s.repDate = "The crypt"; SFX.spell(); buzz(30, 2); V.tab = "home"; changed(); } return;
    case "lich": if (!window.confirm || window.confirm("Open the Lich's door? It never closes again.")) { const t = BL.openLichDoor(s); s.report = [t]; s.repDate = "The Lich's door"; SFX.spell(); buzz(30, 2); V.tab = "home"; changed(); } return;
    case "askans": deedRes("Your answer", () => BL.answerAsk(s, +d.id, d.k)); changed({ keep: true }); return;
    case "chronmore": V.chronN = (V.chronN || 12) + 30; rerender(); return;
    case "batmore": V.batN = (V.batN || 6) + 12; rerender(); return;
    case "cardall": V.cardOpen = V.cardOpen || {}; V.cardOpen[d.k] = 1; rerender(true); return;
    case "sec": V.sec = V.sec || {}; V.sec[d.t] = d.v; rerender(); window.scrollTo(0, 0); return;
    case "watchmen": toast(BL.watchMen(s, +d.d)); changed({ keep: true }); return;
    case "watchhire": toast(BL.watchHire(s, d.n)); V.sheet = "watch"; changed({ keep: true }); return;
    case "seatopen": V.seatK = d.k; V.sheet = "seat"; rerender(); return;
    case "councilopen": if (!s.court.cands[d.k] || !s.court.cands[d.k].length) BL.refreshCourt(s); V.councilSeat = d.k; V.sheet = "council"; rerender(); return;
    case "appoint": deedRes("Appointed", () => BL.appoint(s, d.k, d.id)); V.sheet = null; SFX.level(); changed({ keep: true }); return;
    case "auth": BL.setAuth(s, d.k, d.v); changed({ keep: true }); return;
    case "audit": deedRes("An audit", () => BL.audit(s, d.k)); changed({ keep: true }); return;
    case "reward": deedRes("A reward", () => BL.reward(s, d.k)); SFX.coin(); changed({ keep: true }); return;
    case "dismiss": if (!window.confirm || window.confirm(`Dismiss them from your council?${(q => q ? ` ${q.by} will take it personally (−${q.d}).` : "")(BL.kinSack && s.court.seats[d.k] && BL.kinSack(s, s.court.seats[d.k]))}`)) { deedRes("Dismissed", () => BL.dismiss(s, d.k)); changed({ keep: true }); } return;
    case "jail": deedRes("Thrown in the cells", () => BL.dismiss(s, d.k, true)); changed({ keep: true }); return;
    case "wallopen": if (!s.court.wallC.length) BL.refreshCourt(s); if (BL.wallCapSync) BL.wallCapSync(s); V.sheet = "wall"; rerender(); return;
    case "vetback": V.sheet = V.vetBack || "wall"; rerender(); return;
    case "vet": { const t = BL.vetWall(s, +d.id, d.h); if (/^(Your spymaster|Old comrades|.* looked into)/.test(t) || / looked into /.test(t)) { V.vetRes = { title: d.h === "spy" ? "Your spymaster reports" : "What people say", text: t, id: +d.id }; V.vetBack = V.sheet; V.sheet = "vetres"; rerender(); } else toast(t); changed({ keep: true }); return; }   // v1.3.8: a proper pop-up
    case "swear": deedRes("Sworn", () => BL.swear(s, +d.id)); SFX.level(); V.sheet = null; changed({ keep: true }); return;
    case "wallgift": deedRes("A gift", () => BL.wallGift(s, +d.id)); SFX.coin(); changed({ keep: true }); return;
    case "keeper": { const t = BL.nameKeeper(s, +d.id); if (t) V.sheet = null; else toast("They can't be named today."); changed({ keep: true }); return; }
    case "relask": V.relAsk = +d.id; rerender(); return;   // 16 Dec (Renzio): an in-game "are you sure", at the bottom of the page
    case "relno": V.relAsk = null; rerender(); return;
    case "wallrelease": V.relAsk = null; if (V.sheet === "pillar") V.sheet = null; deedRes("Released", () => BL.release(s, +d.id)); changed({ keep: true }); return;
    case "batopen": V.batHalf = d.v || "day"; V.sheet = "battles"; rerender(); return;   // v2.8.18
    case "darkmis": V.mis = d.ref ? { who: d.ref } : {}; V.misBack = V.sheet; V.misHere = false; V.sheet = "mission"; rerender(); return;   // v2.8.17
    case "wallmis": V.mis = { who: "wall:" + d.id }; V.misHere = false; V.misBack = V.sheet; V.sheet = "mission"; rerender(); return;
    case "judge": if (d.h !== "execute" || !window.confirm || window.confirm("Send them to the block?")) { deedRes("Judgement", () => BL.judge(s, +d.id, d.h)); changed({ keep: true }); } return;
    case "warden": toast(BL.makeWarden(s, d.id)); changed({ keep: true }); return;
    case "unwarden": toast(BL.revokeWarden(s, d.p)); changed({ keep: true }); return;
    case "claimkin": V.kinU = +d.u; V.kinBack = "lore"; V.sheet = "claimkin"; rerender(); $("#sheet").scrollTop = 0; return;   // v7.10.0
    case "kinask": deedRes("A question", () => BL.claimAsk(s, V.loreHouse, d.u)); return;
    case "kinpay": deedRes("A place in the line", () => BL.claimPay(s, V.loreHouse, d.u)); return;
    case "kinguard": deedRes("A guardian", () => BL.claimGuard(s, V.loreHouse, d.u)); return;
    case "kinpromise": deedRes("A promise", () => BL.claimPromise(s, V.loreHouse, d.u, d.k)); return;
    case "askhome": deedRes("A letter", () => BL.askHome(s)); return;
    case "landfor": V.landRef = d.r; V.landBack = V.sheet; V.sheet = "landfor"; rerender(); $("#sheet").scrollTop = 0; return;
    case "landpick": V.grantId = d.id; V.grantPick = d.who; V.grantTerms = null; V.grantBack = "landfor"; V.sheet = "grant"; rerender(); $("#sheet").scrollTop = 0; return;
    case "landcast": { const r = BL.setCastellan(s, d.id, d.k); if (r) toast(r); V.sheet = null; changed(); return; }
    case "grantopen": V.grantBack = null; V.grantPick = null; V.grantTerms = null; V.grantId = d.id; V.sheet = "grant"; rerender(); return;
    case "unseatopen": V.unseatId = d.id; V.sheet = "unseat"; rerender(); return;
    case "legend": V.legBack = V.sheet; V.legBackY = V.sheet ? $("#sheet").scrollTop : null; V.legId = d.id; V.sheet = "legend"; rerender(); return;
    case "keep": { V.keepBack = V.sheet === "build" && V.buildBack ? V.keepBack : V.sheet && V.sheet !== "keep" ? V.sheet : null; V.buildBack = 0; /* v1.8.30: back from Build keeps the keep page's own Back */ V.keepId = d.id; if (!V.keepBack && C.HOLDINGS[d.id]) V.prov = C.HOLDINGS[d.id].prov; V.sheet = "keep"; SFX.click(); rerender(); return; }
    case "keepback": V.sheet = V.keepBack || null; V.keepBack = null; rerender(); return;
    case "ptab": V.ptab = V.ptab || {}; V.ptab[d.k] = d.v; rerender(); return;   // v1.8.34: pages in a pop-up
    case "mindt": V.mindT = d.k || null; rerender(); return;
    case "audpick": V.audOnly = d.id; V.audList = 1; rerender(); return;
    case "ridetr": { if (!BL.troubles(s).includes(d.id) || rideWhy(s)) { rerender(); return; } V.trBack = V.sheet === "keep" ? "keep" : "none"; V.trT = d.id; V.trBan = 0; V.trSkip = []; V.pick = "trouble"; V.sheet = "pick"; SFX.click(); rerender(); $("#sheet").scrollTop = 0; return; }   // v9.1.0
    case "trpick": V.trT = d.id || null; rerender(); return;
    case "advarea": V.advArea = d.v; V.advKey = null; rerender(); return;   // v1.8.33: adventurers in pages
    case "advkey": V.advKey = d.k || null; rerender(); return;
    case "fallen": deedRes("Their fate", () => BL.fallenDo(s, d.h, d.i, d.k)); return;   // v1.8.32
    case "backrise": deedRes("The rising", () => BL.backRising(s, d.id, d.k)); return;
    case "unseat": { const r = BL.unseat(s, d.id, d.k); toast(r); const free = !s.realm.hold[d.id].lord && s.realm.hold[d.id].liege === "you"; if (free && BL.grantables(s).includes(d.id)) { V.grantPick = null; V.grantId = d.id; V.sheet = "grant"; } else V.sheet = null; changed({ keep: true }); return; }
    case "swapseat": { toast(BL.swapSeat(s, d.id)); V.sheet = null; changed({ keep: true }); return; }
    case "moveseat": { toast(BL.moveSeat(s, d.id)); changed({ keep: true }); return; }
    case "grant": V.grantPick=d.who; rerender(); $("#sheet").scrollTop=0; return;
    case "grantcancel": V.grantPick=null; rerender(); return;
    case "grantterms": V.grantTerms=d.k; rerender(); return;   // v5.2.0
    case "greatopen": V.buildId = d.id; V.sheet = "great"; rerender(); $("#sheet").scrollTop = 0; return;
    case "customopen": V.buildId = d.id; V.sheet = "custom"; rerender(); $("#sheet").scrollTop = 0; return;
    case "workstart": deedRes("Ground broken", () => BL.startWork(s, d.id, d.k)); SFX.coin(); return;
    case "workpause": toast(BL.pauseWork(s, d.id)); changed({ keep: true }); return;
    case "hallcustom": deedRes("The custom of the hall", () => BL.hallCustom(s, d.id, d.k)); return;
    case "askaid": deedRes("The aid", () => BL.askAid(s, d.id)); SFX.coin(); return;
    case "stone": deedRes("A gift in stone", () => BL.raiseStone(s, d.id)); return;
    case "adtalk": if (BL.elderWhy(s)) return toast(BL.elderWhy(s)); BL._.openEvent(s, "ad_talk"); changed(); return;
    case "bury": deedRes("Under the road", () => BL.bury(s, d.id)); return;
    case "digup": toast(BL.digUp(s, d.id)); changed({ keep: true }); return;
    case "callbur": deedRes("Under their feet", () => BL.callBuried(s, d.id)); SFX.spell(); return;
    case "kingword": V.sheet = null; BL._.openEvent(s, "kw_hall"); SFX.spell(); changed(); return;
    case "coldrest": deedRes("Let go", () => BL.coldRest(s)); return;   // v8.0.0
    case "signgo": if (BL.signWhy(s) !== "" || s.pending || s.flow !== "act") return; V.sheet = null; BL._.openEvent(s, "sg_pen"); changed(); return;   // v9.0.0
    case "hauntgo": deedRes("Somebody on the stair", () => BL.hauntStart(s, d.id)); return;
    case "hauntstop": deedRes("Home again", () => BL.hauntStop(s)); return;
    case "coldover": deedRes(BL.coldOf(s) && BL.oathNow(s, BL.coldOf(s).z.id) ? BL.coldOf(s).z.sex === "f" ? "She kneels" : "He kneels" : "Under another banner", () => BL.coldOver(s)); SFX.horn(); return;
    case "opengate": deedRes("The key", () => BL.openGate(s, d.id)); SFX.horn(); return;
    case "debtopen": V.debtBack = d.id && V.sheet !== "debts" && V.sheet !== "debt" ? ["win", "keep"].includes(V.sheet) ? V.sheet : null : null; V.debtKey = null; V.debtId = d.id ? +d.id : null; V.sheet = d.id ? "debt" : "debts"; rerender(); $("#sheet").scrollTop = 0; return;
    case "debtask": V.debtBack = ["win", "keep"].includes(V.sheet) ? V.sheet : null; V.debtKey = d.k; V.debtId = null; V.sheet = "debt"; rerender(); $("#sheet").scrollTop = 0; return;
    case "lend": deedRes("A debt signed", () => BL.lend(s, d.k, d.v)); SFX.coin(); return;
    case "debtcall": deedRes("A debt called", () => BL.debtCall(s, d.id, d.k)); return;
    case "makematch": deedRes("A match", () => BL.makeMatch(s, d.x, d.y)); return;
    case "claimopen": V.claimBack = V.sheet === "keep" ? "keep" : null; V.claimId = d.id; V.sheet = "claim"; rerender(); $("#sheet").scrollTop = 0; return;
    case "backclaim": deedRes("A claimant", () => BL.backClaim(s, d.id, d.k)); return;
    case "grantseal": if (V.sheet==="grant" && V.grantPick===d.who && BL.grantees(s).some(g=>g.id===d.who)) { V.grantPick=null; const tn=V.grantTerms; V.grantTerms=null; deedRes("Land granted", () => BL.grantLand(s, V.grantId, d.who, tn)); V.sheet = null; changed({ keep: true }); } return;
    case "build": deedRes("Building", () => BL.build(s, V.buildId, d.k)); SFX.coin(); changed({ keep: true }); return;
    case "law": toast(BL.setLaw(s, d.k, d.v) || "No change."); changed({ keep: true }); return;
    case "hiercall": deedRes(BL.hierarch(s), () => BL.hierCall(s, d.k)); changed({ keep: true }); return;   // v5.4.0
    case "tithe": deedRes("The tithe", () => BL.tithe(s, +d.n)); SFX.coin(); changed({ keep: true }); return;
    case "back": deedRes("A claimant", () => BL.backClaimant(s, d.c)); SFX.horn(); changed({ keep: true }); return;
    case "wield": toast(BL.wieldBlade(s, d.b)); changed({ keep: true }); return;
    case "caporder": { const A = BL.actions(s).find(x => x.id === d.o), c = s.companies.find(x => x.id === +d.id); if (!A || !A.ok || !c) { toast((A && A.why) || "Not now."); return; }   // 16 Dec
      V.coOff = BL.freeCos(s).filter(x => x !== c).map(x => x.id); V.leadCap = c.id;
      if (d.o === "contracts") { V.send = null; V.lead = "co:" + c.id; V.co2 = []; V.coOff = []; }
      if (d.o === "trouble") V.coOff = [];
      V.pick = d.o; V.sheet = "pick"; rerender(); return; }
    case "blade": V.bladeId = d.b; V.meltAsk = null; V.reblade = null; V.bladeBack = V.sheet === "blade" ? V.bladeBack : V.sheet; V.sheet = "blade"; rerender(); return;   // 16 Dec
    case "meltask": V.meltAsk = d.b; rerender(); return;
    case "meltno": V.meltAsk = null; rerender(); return;
    case "givepil": toast(BL.givePillar(s, d.b, +d.w)); changed({ keep: true }); return;   // v2.6.3
    case "takeblade": toast(BL.takeBlade(s, d.b)); changed({ keep: true }); return;
    case "namesword": { const el = document.getElementById("swordname"), t = BL.nameSword(s, d.n || (el ? el.value : ""), V.sheet === "sword" ? V.swordRef : undefined); toast(t); if ((V.sheet === "sword" || BL.heroSword(s)) && !/^There's a /.test(t)) V.swordN = null; changed({ keep: true }); return; }
    case "renameblade": { const el = document.getElementById("rebladename"); toast(BL.renameBlade(s, d.b, el ? el.value : "")); V.reblade = null; changed({ keep: true }); return; }
    case "giveblade": if (V.sheet === "blade" || !window.confirm || window.confirm(`Give ${C.BLADES[d.b].name} away?`)) { toast(BL.giveBlade(s, d.b, +d.co)); changed({ keep: true }); } return;
    case "walk": BL.setWalk(s, d.v); changed({ keep: true }); return;   // v9.0.0: who gets home when they run
    case "tellone": { if (V.tellAsk !== d.id) { V.tellAsk = d.id; rerender(true); return; } V.tellAsk = null; if (d.id === "all") { BL.askUnveil(s); V.sheet = null; SFX.spell(); changed(); return; } if (d.id === "army") { BL.tellArmy(s); V.sheet = null; changed(); return; } const t = d.id === "guard" ? BL.tellGuard(s) : BL.tellOne(s, d.id); if (t && BL.tell) BL.tell(s, d.id === "guard" ? "The guardroom" : "You've told them", t); V.sheet = null; changed(); return; }
    case "capset": toast(BL.replaceCaptain(s, V.capCo, d.k)); V.sheet = null; changed(); return;
    case "housedone": BL.houseDone(s, (V.house.name || V.houseDefault || "Ashborne").trim(), (V.house.words || C.WORDS_SUGGEST[0]).trim(), Object.assign({}, V.banner)); V.banner = null; SFX.level(); changed(); return;
    // banner editor
    case "bset": V.banner[d.k] = d.v; rerender(true); return;
    case "brandom": V.banner = BL.randomBanner({ rng: (Math.random() * 2 ** 31) >>> 0 }); rerender(true); return;
    case "founddo": {
      const ok = BL.found(s, (V.found.name || "").trim() || null, Object.assign({}, V.banner));
      if (ok) { V.sheet = null; V.banner = null; SFX.horn(); buzz(20, 2); toast(`${s.company.name.replace(/^./, c => c.toUpperCase())} is founded.`); }
      changed(); return;
    }
    // recruiting and the market
    case "rinto": V["into_" + d.t] = d.id; rerender(true); return;
    case "nstep": { const inp = document.getElementById("n_" + d.t), max = inp ? +inp.dataset.max : 0; const cur = V["n_" + d.t] == null ? Math.min(10, max) : V["n_" + d.t]; V["n_" + d.t] = Math.max(0, Math.min(max, cur + +d.d)); rerender(true); return; }
    case "hire": {
      const t = d.t, cos = s.companies.filter(c => c.type === t), into = V["into_" + t] || (cos[0] ? String(cos[0].id) : "new");
      if (!d.force && +d.n > BL.recruitMax(s, t)) { V.hireAsk = { t, n: +d.n }; V.sheet = "hireok"; rerender(); return; }   // v1.3.3: warn first
      if (d.force) { V.sheet = "recruit"; V.hireAsk = null; }
      const msg = BL.recruit(s, t, +d.n, into === "new" ? null : +into, d.force ? 1 : 0);
      if (into === "new") { const last = s.companies[s.companies.length - 1]; if (last && last.type === t) V["into_" + t] = String(last.id); }
      V["n_" + t] = null; SFX.coin(); toast(msg || "Done."); changed({ keep: true }); return;
    }
    case "food": { const n = BL.buyFood(s, +d.n); toast(n ? `Bought ${fmt(n)} food.` : "Not enough gold."); SFX.coin(); changed({ keep: true }); return; }
    // v7.9.0: your own swords, two of them at once, what you wear, and how it all looks
    case "sword": V.swordRef = d.r; V.swordN = null; V.swordBack = V.sheet; V.sheet = "sword"; rerender(); return;
    case "carry": { const t = BL.carrySword(s, d.r); V.swordRef = BL.inHand(s); if (t) toast(t); changed({ keep: true }); return; }
    case "givesword": { const t = BL.giveSword(s, d.r, d.to); if (!t) return; V.sheet = V.swordBack || null; V.swordBack = null; toast(t); changed({ keep: true }); return; }
    case "twoswords": { const t = BL.setTwo(s, d.v === "1", d.r); if (t) toast(t); changed({ keep: true }); return; }
    case "buysecond": { const t = BL.buySecond(s); if (t) { SFX.coin(); toast(t); const w = BL.mySwords(s).find(w => w.t === s.turn && w.g === 2); if (w) { changed({ keep: true }); handle("look", { r: w.ref }, el); return; } } changed({ keep: true }); return; }
    case "worn": V.wornDown = 0; V.swordBack = V.sheet; V.sheet = "worn"; rerender(); return;
    case "wornway": V.wornDown = +d.v; rerender(); return;
    case "look": V.lookRef = d.r; V.lookSel = V.lookPart = null; V.lookBack = V.sheet; V.sheet = "look"; rerender(); return;
    case "lookpart": V.lookPart = d.k; rerender(); return;
    case "lookset": if (V.sheet === "forgeok") V[{ m: "fitting", g: "fGrip", k: "fMark" }[d.k]] = d.v; else V.lookSel = { ...lookSel(s), [d.k]: d.v }; rerender(); return;
    case "plateby": V.plateBy = d.k; rerender(true); return;   // v7.9.1: who makes it, when more than one could
    case "looksmith": V.lookSel = V.lookRef === "armour" ? BL.smithLook(s) : { m: "", g: "", k: "" }; rerender(); return;
    case "lookdo": { const t = BL.setLook(s, V.lookRef, lookSel(s)); if (t) { SFX.coin(); toast(t); } handle("close", {}, el); changed({ keep: true }); return; }
    case "buyshield": { const m = BL.buyShield(s); if (m) { SFX.coin(); toast(m); } changed({ keep: true }); return; }   // v1.8.44
    case "shield": { const m = BL.setShield(s, d.v === "1"); if (m) toast(m); rerender(true); return; }
    case "buyhero": { if (BL.buyHeroGear(s, d.k, d.by)) { SFX.coin(); const ref = d.k === "armour" ? "armour" : "own"; if (BL.canLook(s, ref) && BL.lookFree(s, ref)) { V.lookRef = ref; V.lookSel = V.lookPart = null; V.lookBack = V.sheet; V.sheet = "look"; } else toast("Bought."); } changed({ keep: true }); return; }
    case "buybook": { if (BL.buyBook(s, d.b)) { SFX.coin(); toast("Bought. Study it to learn the tactic."); } changed({ keep: true }); return; }
    case "gear": { if (BL.upgradeGear(s, +d.id)) { SFX.coin(); toast("Re-equipped."); } changed(); return; }
    case "rename": { const c = s.companies.find(x => x.id === +d.id); const n = window.prompt ? window.prompt("New name for the company", c ? c.name : "") : null; if (n) BL.renameCompany(s, +d.id, n.trim()); changed(); return; }
    case "merge": { if (BL.mergeCompany(s, +d.id, +d.into)) toast("Merged."); changed(); return; }
    case "order": { const k = d.k; let v = d.v; if (k === "retreat") v = +v; else if (k !== "prisoners" && k !== "relieve" && k !== "troubles") v = v === "1"; BL.setOrder(s, k, v); changed({ keep: true }); return; }
    // settings and saves
    case "lay": V.layBack = V.sheet; V.layY = V.sheet ? $("#sheet").scrollTop : 0; V.lay = d.id; V.sheet = "lay"; rerender(); return;
    case "paintset": SET.paint = ["auto", "painted", "simple"].includes(d.v) ? d.v : "auto"; saveSettings(); if (SET.paint === "auto") PT.again(); PT.mode(SET.paint); rerender(true); return;
    case "set": SET[d.k] = !SET[d.k]; saveSettings(); if (d.k === "exact") document.documentElement.classList.toggle("exact", !!SET.exact); if (d.k === "sound") { if (SET.sound) SFX.click(); else AMB.stop(0.1); } rerender(true); return;
    case "slotsave": {
      const prior=V.slots?.[d.n];
      if(prior&&!window.confirm(`Replace ${prior.name} · ${prior.date} in slot ${d.n} with ${BL.heroName(s)} · ${BL.date(s)}? The previous copy in this slot will be lost.`))return;
      DB.set("slot" + d.n, { meta: meta(s), json: BL.serialize(s) }).then(() => { toast(`Saved to slot ${d.n}.`); refreshMeta().then(() => rerender(true)); }).catch(()=>toast("Could not save. Export a backup.")); return;
    }
    case "slotload": DB.get("slot" + d.n).then(v => { if (!v) return; try { startGame(BL.load(v.json)); toast(`Loaded slot ${d.n}.`); } catch (e) { toast("Couldn't load that slot."); } }); return;
    case "export": {
      s.bkp = { t: s.turn, d: BL.date(s), how: "file" };
      const blob = new Blob([BL.serialize(s)], { type: "application/json" }), url = URL.createObjectURL(blob), a2 = document.createElement("a");
      a2.href = url; a2.download = `bloodline-${s.hero.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-year-${s.year}.json`; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("Backup downloaded."); if (V.sheet === "saves") rerender(true); return;
    }
    case "copysave": { const was = s.bkp; s.bkp = { t: s.turn, d: BL.date(s), how: "copy" }; const t = BL.serialize(s); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { toast("Save copied."); if (V.sheet === "saves") rerender(true); }, () => { if (was) s.bkp = was; else delete s.bkp; toast("Couldn't copy. Use Export instead."); }); return; }
    case "importtext": if (V.importText.trim()) importSave(V.importText); return;
  }
}
// v5.6.0: why a repeated action stopped, in a sentence (it said "Stopped early" for most of these)
const STOP_WHY = { rank: "You've grown stronger.", suspicion: "People are starting to talk.", money: "You can't pay full wages.", food: "The food ran out.", war: "There's news of war.", trouble: "There's trouble at one of your keeps.", title: "You've a new title.", reveal: "The secret is out.", event: "Something happened." };
function stopWhy(s, id) {
  if (s.pending) return s.pending.type === "fight" ? "You've a fight on your hands." : s.pending.type === "battle" ? "There's a battle to fight." : "Somebody needs an answer.";
  if (s.stop) return STOP_WHY[s.stop] || "Something happened.";
  const A = BL.actions(s).find(a => a.id === id); return A && !A.ok && A.why ? A.why : "Something else needs doing first.";
}
function runAction(id, opt, repeat, toRank=false) {
  const rank=()=>id==="train_sword"?BL.swordRank(S):BL.artRankRaw(S);
  const startRank=toRank?rank():null;
  const s = S;
  if (repeat > 1 && BL.actions(s).find(a => a.id === id && a.plan)) {
    // repeat the action season by season until something needs the player
    const acc = []; let n = 0;
    for (; n < repeat; n++) {
      if (!BL.act(s, id, opt)) break;
      // At most two lessons per season. Rank stops also catch lore-gated XP.
      if(toRank&&rank()>startRank)s.stop="rank";
      if (!s.pending && !s.dead && !s.stop && BL.slotsLeft(s) && BL.actions(s).some(a => a.id === id && a.ok)) BL.act(s, id, opt);
      if(toRank&&rank()>startRank)s.stop="rank";
      if (s.pending || s.dead || s.stop) { acc.push(...s.sys.map(t => ({ sys: 1, t })), ...s.report.map(t => ({ t: `${s.repDate}: ${t}` }))); n++; break; }
      BL.endTurn(s);
      acc.push(...s.sys.map(t => ({ sys: 1, t })), ...s.report.map(t => ({ t: `${s.repDate}: ${t}` })));
      if (s.pending || s.dead || s.stop) { n++; break; }
    }
    s.sys = acc.filter(x => x.sys).map(x => x.t); s.report = acc.filter(x => !x.sys).map(x => x.t);
    if (n > 1) s.repDate = `${n} seasons, to ${BL.date(s)}`;
    if (n < repeat && !s.dead) toast(`${stopWhy(s, id)} ${n < 1 ? "" : `Stopped after ${n} of ${repeat} seasons.`}`.trim());
    if (V.tab !== "home") V.tab = "home";
  } else BL.act(s, id, opt);
  if (s.pending && s.pending.type === "fight") SFX.clash();
  // v1.7.4 (Renzio): stay where you were on the page unless something now needs you (a fight, an event)
  const y = window.scrollY; changed({ keep: true }); if (s.pending || s.dead) window.scrollTo(0, 0); else window.scrollTo(0, y);
}

/* ---------- start ---------- */
async function refreshMeta() {
  V.auto = await DB.get("auto");
  for (const n of [1, 2, 3]) { const v = await DB.get("slot" + n); V.slots[n] = v ? v.meta : null; }
}
PT.start(SET.paint, APP_VERSION); PT.onLevel = l => { if (!l) rerender(true); };   // v7.0.0
refreshMeta().then(render);
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !/claude/.test(location.hostname)) {
  try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {}
}
window.__BL_UI = { get S() { return S; }, V, OPEN, SET, render, glass, glassGap, start: s => startGame(s) };

