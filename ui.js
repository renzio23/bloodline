/* Bloodline UI: renders the engine's state and sends taps back to it. */
(function () {
"use strict";
const C = window.BLC, BL = window.BL;
const APP_VERSION = "v2.0.2";              // keep in step with sw.js
const $ = sel => document.querySelector(sel);
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = BL.fmt;
const R = C.RANKS;

/* v1.3.7 (Renzio): no zooming. iPhones ignore user-scalable=no, so stop the pinch itself. Double-tap zoom is
   already off (touch-action: manipulation). Taps and scrolling are untouched: only two-finger moves are blocked. */
(function noZoom() {
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  ["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener("touchmove", e => { if (e.touches && e.touches.length > 1) stop(e); else if (e.scale != null && e.scale !== 1) stop(e); }, { passive: false });
  document.addEventListener("wheel", e => { if (e.ctrlKey) stop(e); }, { passive: false });   // trackpad pinch on a Mac or iPad
})();

/* ---------- settings and storage ---------- */
const SET = Object.assign({ sound: true, haptics: true, motion: true, cmdline: false, seasonpop: true, endwarn: true }, load("bl-settings") || {});
function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const saveSettings = () => store("bl-settings", SET);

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
        r.onsuccess = () => { this.db = r.result; done(this.db); };
        r.onerror = () => done(null);
      } catch (e) { done(null); }
    });
  },
  async get(k) {
    const db = await this.open();
    if (!db) return load("bl-save-" + k);
    return new Promise(res => { try { const q = db.transaction("saves").objectStore("saves").get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(load("bl-save-" + k)); } });
  },
  async set(k, v) {
    const db = await this.open();
    if (!db) return store("bl-save-" + k, v);
    return new Promise(res => { try { const t = db.transaction("saves", "readwrite"); t.objectStore("saves").put(v, k); t.oncomplete = () => res(true); t.onerror = () => { store("bl-save-" + k, v); res(false); }; } catch (e) { store("bl-save-" + k, v); res(false); } });
  },
  async del(k) { const db = await this.open(); if (!db) { try { localStorage.removeItem("bl-save-" + k); } catch (e) {} return; } try { db.transaction("saves", "readwrite").objectStore("saves").delete(k); } catch (e) {} }
};
const meta = s => ({ name: s.hero.name, title: BL.titleName(s), date: BL.date(s), age: s.hero.age, dead: !!s.dead, at: Date.now() });
let saveTimer = null;
function autosave() { if (!S) return; clearTimeout(saveTimer); saveTimer = setTimeout(() => { DB.set("auto", { meta: meta(S), json: BL.serialize(S) }); }, 250); }

/* ---------- sound: synthesized with Web Audio, no files ---------- */
const SFX = {
  ctx: null, out: null,
  ready() {
    if (!SET.sound) return null;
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
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
let bid = 0;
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
  return `<svg width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 100 120" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shield}"/></clipPath></defs><g clip-path="url(#${id})">${base}${ch}${chs}</g><path d="${shield}" fill="none" stroke="#00000088" stroke-width="3"/><path d="${shield}" fill="none" stroke="#ffffff30" stroke-width="1"/></svg>`;
}
const bar = (v, max, color) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, max ? v / max * 100 : 0))}%;background:${color}"></i></div>`;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2200); }
const plural = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b || a + "s"}`;

/* ---------- app state ---------- */
let S = null;
const V = { screen: "title", tab: "home", sheet: null, create: { bg: null, name: "", sex: "m" }, repeat: 1, pick: null, banner: null, found: { name: "" }, house: { name: "", words: "" }, importText: "", slots: {}, auto: null, lastSys: 0, prov: null, send: {}, warT: null, warSup: "haul", warPay: 0, mask: null };

/* ---------- render: title and creation ---------- */
function renderTitle() {
  const a = V.auto;
  $("#app").innerHTML = `<div class="wrap title-screen fade">
    <div class="crest">${bannerSVG({ field: "plain", c1: "sable", c2: "gules", charge: "skull", c3: "bone" }, 84)}</div>
    <h1>Bloodline</h1>
    <p class="tag">A text-only dynasty of sword, secrets and the dead.</p>
    ${a && !a.meta.dead ? `<button class="btn primary" data-a="continue"><b>Continue</b><span>${esc(a.meta.name)}, ${esc(a.meta.title)} · ${esc(a.meta.date)} · age ${a.meta.age}</span></button>` : ""}
    ${V.autoBad ? `<div class="card"><h2>The autosave hit a bug</h2><p class="small muted">It's still here. Export it and send it to Claude with the error, so it can be fixed and you can carry on.</p><p class="tiny dim" style="word-break:break-all;max-height:120px;overflow:auto">${esc(V.lastErr || "")}</p><div class="row"><button class="btn center" data-a="exportauto"><b>Export the autosave</b></button><button class="btn center" data-a="copyerr"><b>Copy the error</b></button></div></div>` : ""}
    <button class="btn" data-a="new"><b>New life</b><span>Pick a background and begin at sixteen.</span></button>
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
    <div class="bgcards">${Object.keys(C.STARTS).map(k => { const R = C.STARTS[k], on = (c.start || "kess") === k; return `<button class="bgcard ${on ? "on" : ""}" data-a="pickstart" data-id="${k}"><b>${esc(R.short)}</b><span>${esc(R.desc)}</span>${on ? `<span style="margin-top:6px;color:var(--bone)">${esc(R.perk)} Beasts to tame: ${esc(R.beast.toLowerCase())}.</span>` : ""}</button>`; }).join("")}</div>
    <label class="lab" for="cname">Name</label>
    <input type="text" id="cname" maxlength="24" placeholder="Your name (blank: a random one)" value="${esc(c.name)}" autocomplete="off" autocapitalize="words" spellcheck="false">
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
  let head; try { head = `<header class="hdr"><div class="wrap">${flag ? bannerSVG(flag, 34) : ""}<div class="who"><h1>${esc(BL.styledName ? BL.styledName(s) : BL.heroName(s))}</h1><div class="sub">${esc(BL.titleName(s))} · ${esc(BL.date(s))} · age ${s.hero.age}</div></div><div class="hgold" aria-label="Gold"><b>${fmt(Math.floor(s.gold))}</b><span>gold</span></div><button class="icon-btn" data-a="sheet" data-s="settings" aria-label="Menu and saves">${I.gear}</button></div></header>`; } catch (e) { V.lastErr = `${APP_VERSION} header: ${e && e.stack ? e.stack : e}`.slice(0, 1500); console.error(e); head = `<header class="hdr"><div class="wrap"><div class="who"><h1>${esc(s.hero.name)}</h1></div></div></header>` + errCard(); }
  // 16 Dec (Renzio: Home wouldn't open after trading seats, and the autosave wouldn't load): a page that hits a bug shows the
  // bug instead of taking the whole game down, so the other tabs, saving and exporting still work
  let body; try { body = { home: tabHome, hero: tabHero, army: tabArmy, court: tabCourt, realm: tabRealm, chron: tabChron }[V.tab](s); }
  catch (e) { V.lastErr = `${APP_VERSION} ${V.tab}: ${e && e.stack ? e.stack : e}`.slice(0, 1500); console.error(e); body = errCard(); }
  const nav = `<nav class="tabs"><div class="wrap">${tabs.map(([k, n]) => `<button data-a="tab" data-t="${k}" class="${V.tab === k ? "on" : ""}" aria-label="${n}">${I[k]}${n}</button>`).join("")}</div></nav>`;
  $("#app").innerHTML = head + `<main class="wrap" style="padding-top:10px">${body}</main>` + nav;
  fitPage();
}
/* v2.0.2 (Bloodline 2.0, interface rule 1: one screen per page). A page taller than 1.5 screens folds its cards, tallest first,
   into their title rows until it fits; tap a title to open that card (remembered). The season's actions, the chapter line and
   anything marked data-keep never fold. */
function cardKey(c) { const h = c.querySelector(":scope > h2"); return `${V.tab}/${(V.sec || {})[V.tab] || ""}/${h ? h.textContent.replace(/\d[\d,]*/g, "#").trim().slice(0, 40) : ""}`; }
function fitPage() {
  const main = document.querySelector("main"); if (!main) return;
  V.cardOpen = V.cardOpen || {};
  const budget = Math.round((window.innerHeight || 844) * 1.5);
  const cards = [...main.querySelectorAll(":scope > .card")].filter(c => c.querySelector(":scope > h2") && !c.dataset.keep && !c.classList.contains("chapline") && !c.querySelector('[data-a="endturn"]'));
  for (const c of cards) { c.dataset.fold = cardKey(c); if (V.cardOpen[c.dataset.fold] === 0) c.classList.add("shut"); }
  for (let i = 0; i < 12 && main.getBoundingClientRect().height > budget; i++) {
    if (cards.filter(x => !x.classList.contains("shut")).length <= 1) break;   // a page never folds to nothing: its last card stays open
    const c = cards.filter(x => !x.classList.contains("shut") && !V.cardOpen[x.dataset.fold] && x.offsetHeight > 110).sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
    if (!c) break; c.classList.add("shut");
  }
}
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
  const held = s.title >= 4 ? `<div class="stat" style="grid-column:1/-1" data-a="tab" data-t="realm"><div class="k">Realm held</div><div class="v">${BL.provincesHeld(s).length} of 8 provinces <small>${Math.round(BL.provincesHeld(s).length / 8 * 100)}%</small></div><div class="small muted">${BL.mineAll(s).length} holding${BL.mineAll(s).length === 1 ? "" : "s"} · ${fmt(BL.musterTotal(s))} banners · ${esc(C.HARVESTS[s.realm.harvest].name.toLowerCase())} harvest</div></div>` : "";
  const prog = held + (tp.next ? `<div class="stat" style="grid-column:1/-1"><div class="k">Next title: ${esc(tp.next)}</div><div class="row" style="margin-top:5px">${tp.reqs.map((r, i) => `<button class="chip ${r.ok ? "ok" : "no"}" data-a="reqhow" data-i="${i}">${r.ok ? "✓" : "·"} ${esc(r.t)} <b>${esc(r.v)}</b> <span class="dim">ⓘ</span></button>`).join("")}</div></div>` : "");
  return `<div class="grid2 st3">
    <div class="stat" data-a="sheet" data-s="treasury" role="button"><div class="k">Gold <span class="tiny dim">· details</span></div><div class="v">${fmt(s.gold)}${wages ? `<small>-${fmt(wages)}/season</small>` : ""}</div></div>
    <div class="stat"><div class="k">Food</div><div class="v">${fmt(s.food)}<small>${BL.foodSeasons(s)} season${BL.foodSeasons(s) === 1 ? "" : "s"}</small></div></div>
    <div class="stat"><div class="k">Men</div><div class="v">${fmt(men)}${s.companies.length ? `<small>${s.companies.length} compan${s.companies.length === 1 ? "y" : "ies"}</small>` : ""}</div></div>
    ${s.origin ? `<div class="stat"><div class="k">The Hollow</div><div class="v" style="color:#cfc4ff">${fmt(BL.hollowUsed(s))}<small>/ ${fmt(BL.dominion(s))}</small></div></div>` : `<div class="stat"><div class="k">Renown</div><div class="v">${fmt(s.renown)}</div></div>`}
    ${s.origin ? `<div class="stat"><div class="k">Renown</div><div class="v">${fmt(s.renown)}</div></div><div class="stat"><div class="k">Infamy</div><div class="v">${fmt(s.infamy)}</div></div>` : ""}
    ${prog}
  </div>
  <div class="card" style="padding:10px 13px">
    <div class="barrow"><span>Health</span><b>${Math.min(Math.round(s.hero.hp), BL.maxHp(s))} / ${BL.maxHp(s)}${s.hero.wounds ? ` <span class="pill bad">${s.hero.wounds} wound${s.hero.wounds > 1 ? "s" : ""}</span>` : ""}</b></div>${bar(s.hero.hp, BL.maxHp(s), "#c2485a")}
    ${s.title >= 4 && BL.pop(s) ? `<div class="barrow"><span>The people</span><b style="color:${s.pop.fav < 35 ? "var(--warn)" : s.pop.fav >= 62 ? "var(--ok)" : "inherit"}">${esc(BL.favourTier(s.pop.fav))} · ${Math.round(s.pop.fav)}</b></div>${bar(s.pop.fav, 100, s.pop.fav < 22 ? "#ea6767" : s.pop.fav < 40 ? "#e3a44a" : "#74c487")}` : ""}
    ${s.title >= 1 && BL.pop(s) && BL.men(s) ? `<div class="barrow"><span>Your men</span><b>${esc(BL.bondTier(s.pop.bond))}</b></div>${lfBar(s.pop.bond)}` : ""}
    ${s.origin ? `<div class="barrow"><span>Mana</span><b>${Math.round(s.hero.mana)} / ${BL.maxMana(s)}</b></div>${bar(s.hero.mana, BL.maxMana(s), "#8c7cf0")}
    ${s.crown && s.crown.revealed ? `<div class="barrow"><span>Suspicion</span><b style="color:#a99cf5">Revealed · the Church wants you dead</b></div>` : `<div class="barrow"><span>Suspicion</span><b style="color:${s.suspicion >= 60 ? "var(--bad)" : s.suspicion >= 40 ? "var(--warn)" : "inherit"}">${esc(tier.name)} · ${Math.round(s.suspicion)}%</b></div>${bar(s.suspicion, 100, s.suspicion >= 60 ? "#ea6767" : s.suspicion >= 40 ? "#e3a44a" : "#7d7381")}`}` : ""}
  </div>`;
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
const paintLine = x => esc(String(x).replace(/^\[SYSTEM\] ?/, "")).replace(/([+\u2212-])(\d[\d,]*)( gold| food| renown| health| men| suspicion| infamy)?/g, (m, sg, n, u) => `<b class="${sg === "+" ? "pos" : "neg"}">${sg === "+" ? "+" : "\u2212"}${n}${u || ""}</b>`);
const shortN = n => { const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "m" : a >= 1e4 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1) + "k" : fmt(n); };
function digestStrip(s) {
  const L = s.ledger || {}, F = L.from || {}, T = L.to || {}, fs = BL.foodSeasons ? BL.foodSeasons(s) : 0;
  const cell = (k, a, b, sub, cls) => { const d = (b || 0) - (a || 0); return `<div class="dg-c ${cls || ""}"><span class="dg-k">${k}</span><b class="dg-v">${shortN(b || 0)}</b><span class="dg-d ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "\u25B2 " + shortN(d) : d < 0 ? "\u25BC " + shortN(-d) : sub || "\u2013"}</span></div>`; };
  const cells = [cell("Gold", F.gold, T.gold, "", "gold"), cell("Food", F.food, T.food, "", fs <= 1 ? "bad" : fs <= 3 ? "warn" : ""), cell("Men", F.men, T.men), cell("Renown", F.renown, T.renown)];
  if (s.origin && (F.dead || T.dead)) cells.push(cell("Dead", F.dead, T.dead, "", "dead"));
  const wg = BL.wages ? Math.round(BL.wages(s)) : 0, more = [wg ? `Wages ${fmt(wg)} a season` : "", `food lasts <b style="color:${fs <= 1 ? "var(--bad)" : fs <= 3 ? "var(--warn)" : "inherit"}">${fs} season${fs === 1 ? "" : "s"}</b>`, L.trained ? `${fmt(L.trained)} trained in the barracks` : ""].filter(Boolean).join(" · ");
  return `<div class="dg-strip n${cells.length}">${cells.join("")}</div><p class="tiny dim" style="margin:6px 0 0">${more}</p>${kindsLine(F.kinds, T.kinds) ? fold("dg-kinds", "Men by kind", kindsLine(F.kinds, T.kinds)) : ""}`;
}
function seasonDigest(s) {
  const L = s.ledger || {}, D = BL.digest((s.sys || []).concat((s.report || []).filter(Boolean)));
  const li = x => x.t != null ? `<li class="${/^\[SYSTEM\]/.test(x.t) ? "sys" : ""}">${paintLine(x.t)}</li>` : `<li class="${x.items.every(y => /^\[SYSTEM\]/.test(y)) ? "sys" : ""}"><details class="grp" data-n="${x.n}"><summary><b>${esc(x.label)}</b>${x.sum ? `: ${paintLine(x.sum)}` : ""}</summary>${x.items.map(y => `<p>${paintLine(y)}</p>`).join("")}</details></li>`;
  const topics = D.topics.map(g => `<details class="grp dg-t" data-t="${g.k}"><summary><b>${esc(g.name)}</b> <span class="dim">${g.n}</span></summary><ul class="lt-log">${g.units.map(li).join("")}</ul></details>`).join("");
  return `<div class="lt-head"><div class="tiny dim">The season is over</div><h2>${esc(L.date || s.repDate || "Last season")}</h2></div>
    ${L.from ? digestStrip(s) : ""}
    ${D.top.length ? `<div class="lt-sec">What matters</div><ul class="lt-log dg-top">${D.top.map(li).join("")}</ul>` : `<p class="small muted">A quiet season.</p>`}
    ${topics ? `<div class="lt-sec">Everything else</div>${topics}` : ""}`;
}
// v2.0.0: groupLines and lineSum moved to digest.js
const groupLines = BL.groupLines, lineSum = BL.lineSum;
// one grouped line as HTML; f(t) draws a single line's text
const groupHtml = (g, f, cls = "") => g.t != null ? `<p class="${cls}${/^\[SYSTEM\]/.test(g.t) ? " sys" : ""}">${f(g.t)}</p>` : `<details class="grp ${cls}" data-n="${g.n}"><summary><b>${esc(g.label)}</b>${g.sum ? `: ${f(g.sum)}` : ""}</summary>${g.items.map(t => `<p class="${/^\[SYSTEM\]/.test(t) ? "sys" : ""}">${f(t)}</p>`).join("")}</details>`;
// v1.8.43 (Renzio: "I barely feel any sense of direction"): the chapter you're in, and the ambition you're chasing
function chapLine(s) {
  const c = s.chap && s.chap.cur; if (!c || !BL.chapPinned) return "";
  const a = BL.chapPinned(s);
  return `<div class="card chapline" data-chap="${c.n}"><p class="tiny dim" style="margin:0">Chapter ${c.n} · ${esc(c.name)}</p>${a ? `<div class="hrow small" style="margin:4px 0 2px"><b class="grow">${esc(a.name)}</b><span class="dim">${fmt(a.now)} / ${fmt(a.of)}</span></div>${bar(a.now, a.of, "var(--gold)")}` : `<p class="small" style="margin:4px 0 0">Every ambition of this chapter is done.</p>`}<button class="link small" data-a="tab" data-t="chron">${esc(C.CHAPTERS[c.kind].goal)} Chronicle ›</button></div>`;
}
function chapCard(s) {
  const P = s.chap; if (!P || !P.cur) return "";
  const c = P.cur, A = BL.chapAmbitions(s), pin = BL.chapPinned(s);
  const amb = A.map(a => `<div class="amb" data-amb="${a.id}"><div class="hrow small" style="margin:8px 0 2px"><span class="grow">${a.done ? "✓ " : ""}${esc(a.name)}</span>${a.done ? `<span class="pill good">Done</span>` : pin && pin.id === a.id ? `<span class="pill">Chasing</span>` : `<button class="chip" data-a="chpin" data-id="${a.id}">Chase</button>`}</div>${a.done ? "" : `${bar(a.now, a.of, "var(--gold)")}<p class="tiny dim" style="margin:0">${fmt(a.now)} / ${fmt(a.of)}</p>`}</div>`).join("");
  const moments = (x) => { const L = (s.chronicle || []).filter(e => e.big && BL.chapTurnOf(s, e) >= x.start && (x.end == null || BL.chapTurnOf(s, e) <= x.end)); return L.length ? L.slice(-8).map(e => `<p>${esc(e.t)}<small>${esc(e.d)}</small></p>`).join("") : `<p class="small muted">Nothing written down.</p>`; };
  const past = P.list.slice().reverse().map(x => fold("chap-" + x.n, `<b>${x.n} · ${esc(x.name)}</b> <span class="dim small">${esc(BL.chapYears(s, x))}</span>`, `<p class="small" style="margin:0 0 6px">${esc(x.ruler ? `${x.ruler}: ` : "")}${esc(x.how)}.${x.got ? ` ${x.got} ambition${x.got === 1 ? "" : "s"} fulfilled.` : ""}</p><div class="chron">${moments(x)}</div>`)).join("");
  return `<div class="card"><p class="tiny dim" style="margin:0">${esc(c.ruler || s.hero.name)} · Chapter ${c.n} · ${esc(BL.chapYears(s, c))}</p><h2 style="margin:2px 0 4px">${esc(c.name)}</h2><p class="small muted" style="margin:0">${esc(C.CHAPTERS[c.kind].goal)} Fulfil an ambition for +5 renown.</p>${amb}</div>
    ${past ? `<div class="card"><h2>Earlier chapters</h2>${past}</div>` : ""}`;
}
function tabHome(s) {
  let h = chapLine(s) + statsBlock(s);
  h += homeAlerts(s);
  h += asksCard(s);
  if (s.siege) h += siegeCard(s);
  if (BL.nightOpen(s)) h += nightCard(s);
  if (s.report.length || s.sys.length) {
    // v2.0.0 (Bloodline 2.0, rule 6): the 3 lines that matter; everything else is in the full report, folded by topic
    const D = BL.digest((s.sys || []).concat(s.report.filter(Boolean))), rest = D.topics.reduce((a, g) => a + g.n, 0);
    h += `<div class="card log" data-keep="1"><h2>${seasonBusy(s) ? `This season so far` : s.repDate ? `Last season <span class="pill">${esc(s.repDate)}</span>` : "Your story begins"}</h2>${seasonBusy(s) ? "" : ledgerHtml(s)}${D.top.map(g => groupHtml(g, esc, "fade")).join("")}${rest > 0 ? `<button class="link small" data-a="ledgeropen">${rest} more, by topic ›</button>` : ""}</div>`;
  }
  // free actions: small tiles, no words beyond the name
  const free = [];
  if (BL.canFound(s)) h += `<button class="btn primary" data-a="sheet" data-s="found"><b>Found your company</b><span>15 gold. Choose a name and a banner.</span></button>`;
  if (s.title >= 1) free.push(`<button class="tile" data-a="sheet" data-s="recruit"><b>Recruit</b></button>`);
  free.push(`<button class="tile" data-a="sheet" data-s="market"><b>Market</b></button>`);
  if (s.title >= 1) free.push(`<button class="tile" data-a="sheet" data-s="orders"><b>Orders</b></button>`);
  if (BL.sworn(s).length && s.realm.campaigns.length < BL.sworn(s).length) free.push(`<button class="tile" data-a="sendopen"><b>Send a lord</b></button>`);
  h += `<div class="card"><h2>Free <span class="tiny dim" style="font-weight:400">doesn't use your season</span></h2><div class="tiles t4">${free.join("")}</div></div>`;
  // main action
  h += seasonCard(s);
  if (s.title >= 1 && SET.cmdline) h += commandCard(s);   // v1.1.3 (Renzio): off Home unless turned on in Settings
  return h;
}
/* ---------- the season: one action for you, one for your company, then Next season ---------- */
function seasonBusy(s) { const U = BL.used(s); return !!(U.h || U.co); }
const actName = id => { const a = BL.actions(S).find(x => x.id === id); return a ? a.name : ({ contracts: "A contract", rideout: "Rode out to the fallen", trouble: "Trouble", siege_starve: "The siege goes on", drill: "Drill" }[id] || id); };
function nextBar(s, top) {
  const U = BL.used(s), co = s.title >= 1 && BL.men(s) > 0;
  const freeN = BL.freeCos(s).length, left = BL.slotsLeft(s);
  const coTxt = !co ? "" : !freeN ? "" : U.co ? (s.orders.idlework && !s.siege && s.title < 4 ? "Your free companies hire out." : "") : s.siege ? "The siege goes on without orders." : s.title >= 4 ? "Your companies rest at home." : s.orders.idlework ? "Your company hires out." : "Your company sits idle.";
  const night = BL.nightOpen(s) && s.night.plan ? ` Tonight: ${s.night.plan.name}.` : "";
  return `<button class="btn primary next" data-a="endturn" ${top ? 'style="margin:0 0 12px"' : 'style="margin-top:12px"'}><b>Next season →</b><span>${esc(`${left ? `${left === 1 ? "1 action" : left + " actions"} left. ` : ""}${coTxt}${night}`.trim() || "Everything's done for this season.")}</span></button>`;
}
/* v0.6.6: your actions sit in groups that open as pop-ups (Renzio asked) */
const ACT_GROUPS = [["train", "Train", ["train_sword", "train_art", "train_mind", "train_fire", "seek", "study", "labour"]], ["venture", "Fight and explore", ["pit", "delve", "hunt", "adventure", "wilds", "dig", "raisesmith", "gloam"]], ["court", "Court and intrigue", ["hold_court", "scheme", "feast", "hunt_guest", "root_cult"]], ["low", "Lie low", ["cover", "rest"]]];
// v1.5.7/v1.5.8: what you had before a contract or a venture, for the results pop-up
const HOLLOW_ACTS = ["hollowexplore", "hollowiron"];   // v1.6.8 (Renzio): your own trips down are shown with your dead
const VENTURE = new Set(ACT_GROUPS.find(g => g[0] === "venture")[2].concat(HOLLOW_ACTS));
const COURTLY = new Set(ACT_GROUPS.find(g => g[0] === "court")[2]);   // v1.5.9 (Renzio): court and intrigue get a results pop-up too
// v1.6.1 (Renzio: "the results pop-up should show everywhere I do something"): a deed's result gets the same pop-up
const REFUSED = /^(Needs|Not enough|You don't|You have no|You can't|You need|Only |Can't|Cannot|No |None |That won't|Your smiths don't|Choose|Nobody|Nothing|They won't|They're already|Already|It costs|Too )/;
function deedRes(title, fn) {
  cresSnap(S, title, "deed"); const t = fn();
  if (!t || REFUSED.test(String(t))) { V.cres = null; if (t) toast(t); changed({ keep: true }); return t; }
  V.cres.msg = String(t); const from = V.sheet;
  // done from inside a sheet that stays open: show the result now, and Back returns to that sheet
  Promise.resolve().then(() => { if (V.cres && V.sheet && V.sheet === from && from !== "cresult") { V.cres.back = from; V.sheet = null; rerender(true); } });
  changed({ keep: true }); return t;
}
const cresKind = id => VENTURE.has(id) ? "venture" : COURTLY.has(id) ? "court" : null;
function cresSnap(s, name, kind, id, o) { V.cres = { why: BL.whySnap ? BL.whySnap(s) : null, pv: id && typeof PV !== "undefined" ? PV.get(pvKey(s, id, o)) || null : null, name, kind, nf: s.fightN || 0, gold: Math.floor(s.gold), men: BL.men(s), renown: Math.floor(s.renown), hp: Math.round(s.hero.hp), inf: Math.floor(s.infamy || 0), sus: Math.floor(s.suspicion || 0), mana: Math.round(s.hero.mana || 0), blades: s.crown && BL.bladesAt ? BL.bladesAt(s, "you").slice() : [], nb: s.battles.length, lb: s.battles[s.battles.length - 1] || null, rep: s.report.slice(), sys: s.sys.slice() }; }
/* v2.0.1 (Bloodline 2.0, phase 1): every action previews what it costs, its odds and what changes (preview.js plays it out on
   copies of your game). The slot is drawn empty and filled just after, one at a time, so a page never waits on the sums. */
const PV = new Map(), PICKS = new Set(["contracts", "delve", "hunt", "drill", "study", "war", "scheme", "trouble", "cover", "adventure", "wilds", "dig", "gloam", "hunt_guest"]);
const pvKey = (s, id, o) => [s.turn, BL.slotsLeft(s), Math.floor(s.gold), Math.round(s.hero.hp), Math.round(s.hero.mana || 0), s.title, id, JSON.stringify(o || {})].join("|");
function pvSlot(id, o) { return BL.preview ? `<div class="pv" data-pv="${esc(JSON.stringify({ id, o: o || {} }))}"><span class="tiny dim">Working out what usually happens…</span></div>` : ""; }
function pvHtml(P) {
  const L = BL.previewLines(P); if (!L.length) return `<p class="tiny dim" style="margin:6px 0 0">Usually: nothing you can count changes.</p>`;
  const first = L.filter(x => x.k === "odds" || x.k === "death"), rest = L.filter(x => x.k !== "odds" && x.k !== "death" && x.k !== "event"), ev = L.find(x => x.k === "event");
  const chips = first.concat(rest).slice(0, 3), more = first.concat(rest).slice(3);
  const chip = x => `<span class="pvc ${x.k === "odds" ? "odds" : x.good === true ? "up" : x.good === false ? "down" : ""}">${esc(x.t)}${x.sub ? ` <i>${esc(x.sub)}</i>` : ""}</span>`;
  return `<div class="pvrow"><span class="tiny dim">Usually</span>${chips.map(chip).join("")}</div>${more.length ? `<details class="pvmore"><summary class="tiny dim">${more.length} more</summary><div class="pvrow">${more.map(chip).join("")}</div></details>` : ""}${ev ? `<p class="tiny dim" style="margin:4px 0 0">${esc(ev.t)}.</p>` : ""}`;
}
// pickers: the simple ones (where to delve, which lair, which land, how to cover your tracks...) get a one-line preview in each button
const GO_OPT = { delve: d => ({ site: d.o }), hunt: d => ({ lair: d.o, party: +d.p || 0 }), wilds: d => ({ land: d.o }), dig: d => ({ dead: d.o === "dead" }), cover: d => ({ how: d.o }) };   // study and the hunt with a guest cost the same whichever you pick, and say so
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
  const known = new Set(ACT_GROUPS.flatMap(g => g[2]).concat(HOLLOW_ACTS)), other = list.filter(a => !known.has(a.id));
  const groups = ACT_GROUPS.map(([k, n, ids]) => [k, n, list.filter(a => ids.includes(a.id))]).filter(g => g[2].length);
  // anything ungrouped (siege orders) stays on the page; the groups open as pop-ups
  return (other.length ? `<div class="tiles">${other.map(tile).join("")}</div>${detail(other)}` : "") + `<div class="tiles t2">${groups.map(([k, n, acts]) => { const ok = acts.filter(a => a.ok).length;
    return `<button class="tile grpt${ok ? "" : " no"}" data-a="grp" data-k="${k}"><b>${esc(n)}</b><i class="dim">${ok === acts.length ? ok : `${ok} of ${acts.length}`} ready</i></button>`; }).join("")}${sqTile(S)}</div>`;
}
function actsSheet(s) {
  const g = ACT_GROUPS.find(x => x[0] === V.grpK); if (!g) return "";
  const U = BL.used(s), acts = BL.actions(s).filter(a => a.track === "hero" && g[2].includes(a.id));
  const tile = a => `<button class="tile${a.ok ? "" : " no"}${V.tile === a.id ? " on" : ""}" data-a="tile" data-id="${a.id}"><b>${esc(a.name)}</b>${a.ok && TRAIN_ASK[a.id] ? tileXP(s, a.id) : ""}</button>`;
  const a = acts.find(x => x.id === V.tile);
  return `<h2>${esc(g[1])}</h2>${V.repeat > 1 ? `<p class="tiny dim" style="margin:0 0 4px">Repeating for ${V.repeat === 4 ? "a year" : "two years"} where it can.</p>` : ""}<div class="tiles">${acts.map(tile).join("")}</div>
    ${a ? `<div class="tiledet"><p class="small" style="margin:0">${esc(a.ok ? a.desc : a.why || a.desc)}</p>${a.ok && TRAIN_ASK[a.id] ? trainKV(s, a.id) : ""}${a.ok && !TRAIN_ASK[a.id] && !PICKS.has(a.id) ? pvSlot(a.id) : ""}${a.ok ? `<div class="row"><button class="btn primary center" data-a="act" data-id="${a.id}" data-ok="1"><b>${TRAIN_ASK[a.id] ? "Confirm" : esc(a.name)}${a.plan && V.repeat > 1 && !U.h && !U.co ? ` ×${V.repeat}` : ""}</b></button>${TRAIN_ASK[a.id] ? `<button class="btn center" data-a="tile" data-id=""><b>Cancel</b></button>` : ""}</div>` : ""}</div>` : `<p class="tiny dim" style="margin:8px 0 0;text-align:center">Tap one to see it.</p>`}`;
}
function seasonCard(s) {
  const U = BL.used(s), A = BL.actions(s), co = s.title >= 1;
  const mine = A.filter(a => a.track === "hero"), theirs = A.filter(a => a.track !== "hero");
  const tile = a => `<button class="tile${a.ok ? "" : " no"}${V.tile === a.id ? " on" : ""}" data-a="tile" data-id="${a.id}"><b>${esc(a.name)}</b>${a.track === "both" ? '<i>you lead</i>' : ""}</button>`;
  const detail = list => { const a = list.find(x => x.id === V.tile); if (!a) return ""; return `<div class="tiledet"><p class="small" style="margin:0">${esc(a.ok ? a.desc : a.why || a.desc)}</p>${a.ok && !TRAIN_ASK[a.id] && !PICKS.has(a.id) ? pvSlot(a.id) : ""}${a.ok ? `<button class="btn primary" data-a="act" data-id="${a.id}"><b>${esc(a.name)}${a.plan && V.repeat > 1 && !U.h && !U.co ? ` ×${V.repeat}` : ""}</b></button>` : ""}</div>`; };
  const left = BL.slotsLeft(s), F = BL.freeCos(s), FS = BL.freeCos(s, true), nDr = FS.length - F.length, all = s.companies.filter(c => c.men > 0).length;
  const mineDone = (U.ids && U.ids.length ? U.ids : [U.hero, U.hero2].filter(Boolean)).map(actName).join(", ");
  // v1.5.9 (Renzio): actions grow with your options: 1 training action per 2 trainings, 1 venture action per 3 ventures
  const CP = BL.caps ? BL.caps(s) : { t: 1, v: 1 }, poolTxt = "";   // v1.6.6: one pooled total now; the action count already shows it
  const youPill = !U.h ? `<span class="pill">${BL.heroSlots ? BL.heroSlots(s) : 2} actions${poolTxt}</span>` : `<span class="pill good" style="white-space:normal">Done: ${esc(mineDone)}</span>${left ? ` <span class="pill">${left} left${poolTxt}</span>` : ""}`;
  const jobs = [...new Set(Object.values(U.cos || {}))].map(actName).join(", ");
  const coPill = (jobs ? `<span class="pill good" style="white-space:normal">Done: ${esc(jobs)}</span> ` : "") + (F.length || nDr ? `<span class="pill" style="white-space:normal">${all > 1 ? `${F.length} of ${all} free` : F.length ? "free" : ""}${nDr ? `${F.length ? ", " : ""}${all > 1 ? `${nDr} drilled` : "drilled"} (short jobs only)` : ""}</span>` : "");   // v1.8.37
  let h = `<div class="card"><h2>${s.siege ? "The siege" : "This season"} ${ibtn("seasonhelp")}</h2>
    ${itxt("seasonhelp", co ? "Your actions: you earn 1 for every 2 training options you have and 1 for every 3 fight-and-explore options (at least 1 each), and spend them on either, in any mix; each training up to three times a season, everything else once; rest and court use the same total. One job for each company (split them up to do more); a company that drilled can still take a short job. Leading a short job yourself takes one action; a long contract or a big venture takes two of your fight-and-explore actions; a war takes the whole season. Tap a tile to see it, then end the season." : "Your actions: 1 for every 2 training options and 1 for every 3 fight-and-explore options (at least 1 each), each option once a season. Big ventures take two. Tap a tile to see it.")}
    <h3 class="sub">You ${youPill}</h3>`;
  if (!U.h) h += `<div class="seg" role="group" aria-label="Repeat">${[[1, "This season"], [4, "A year"], [8, "Two years"]].map(([n, t]) => `<button data-a="repeat" data-n="${n}" class="${V.repeat === n ? "on" : ""}">${t}</button>`).join("")}</div>${actGroups(mine, tile, detail)}`;
  else if (left) h += actGroups(mine, tile, detail);
  if (co && theirs.length) {
    h += `<h3 class="sub" style="margin-top:14px">${all > 1 ? "Your companies" : "Your company"} ${coPill}</h3>`;
    if (FS.length) h += `<div class="tiles">${theirs.map(tile).join("")}</div>${detail(theirs)}`;
  }
  h += deadSection(s, mine, tile, detail);
  return h + nextBar(s, false) + `</div>`;
}
/* v1.6.8 (Renzio's pick): the Unburied, with a job of their own each season, and your own trips down */
function deadSection(s, mine, tile, detail) {
  const J = BL.deadJobs ? BL.deadJobs(s) : []; if (!J.length) return "";
  const H = s.hollow, free = BL.deadFree(s), all = BL.hollowCount(s), L = BL.deadLeader(s), own = mine.filter(a => HOLLOW_ACTS.includes(a.id));
  const pill = `<span class="pill${free < all ? " good" : ""}">${free < all ? `${fmt(free)} free of ${fmt(all)}` : `${fmt(all)} dead`}</span>`;   // v1.7.3
  const dt = J.map(j => `<button class="tile hollow${j.ok ? "" : " no"}${V.tile === "dj_" + j.id ? " on" : ""}" data-a="tile" data-id="dj_${j.id}"><b>${esc(j.name)}</b></button>`).join("");
  const sel = J.find(j => V.tile === "dj_" + j.id);
  const det = sel ? `<div class="tiledet"><p class="small" style="margin:0">${esc(sel.ok ? sel.desc.replace(/^.*? leads them/, L.dk ? `${L.name} leads them` : "$&") : sel.why)}</p>${sel.ok ? sel.id === "host" ? `<button class="btn primary" data-a="djopen"><b>Choose who goes</b><span>Who leads, how many, which beasts</span></button>` : `<button class="btn primary" data-a="deadjob" data-id="${sel.id}"><b>Send them</b><span>${L.dk ? `${esc(L.name)} leads` : "No knight to lead them"}</span></button>` : ""}</div>` : "";
  // v1.6.9 (Renzio): set the dead apart from the living army: their own grey-violet panel
  const body = V.sumOpen === "host" && sel && sel.id === "host" && sel.ok ? summonPanel(s, "host") : det + detail(own);
  return `<div class="deadbox"><h3 class="sub"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><path d="M12 3a7 7 0 0 0-7 7v4l2 2v3h3v-2h4v2h3v-3l2-2v-4a7 7 0 0 0-7-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9.3" cy="11" r="1.5" fill="currentColor"/><circle cx="14.7" cy="11" r="1.5" fill="currentColor"/></svg>${esc(cap1(C.ARMY_NAME || "Your dead"))} ${pill}</h3><div class="tiles">${dt}${own.map(tile).join("")}</div>${body}</div>`;
}
/* v0.6.9: a code-drawn blade until Renzio's pictures arrive; the steel's tint comes from its name */
function bladeSvg(b) {
  const nm = C.BLADES[b] ? C.BLADES[b].name : b; let h = 0; for (const ch of nm) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const T = C.BLADES[b] && C.BLADES[b].tainted, steel = T ? "#2a2633" : `hsl(${h},18%,${C.BLADES[b] && C.BLADES[b].forged ? 82 : 74}%)`, glow = T ? "#6d5fb0" : `hsl(${h},70%,70%)`;
  return `<svg viewBox="0 0 120 22" class="bladesvg" aria-hidden="true"><path d="M30 11 L108 8.5 L117 11 L108 13.5 Z" fill="${steel}" stroke="${glow}" stroke-width=".6"/><path d="M34 11 H106" stroke="${glow}" stroke-width=".7" opacity=".7"/><rect x="25" y="2" width="5" height="18" rx="1.5" fill="#b08a3c"/><rect x="6" y="9" width="19" height="4" rx="1.5" fill="#5a3d26"/><circle cx="5" cy="11" r="3.2" fill="#b08a3c"/></svg>`;
}
const FORGE_WAY = { holy: ["Holy fire, by your own hands", "Fire S, 30 mana. Burn it clean and forge it yourself: no one sees, and +2 on the blade."], iron: ["Clean iron", "From a melted blade. No cleansing needed."], fire: ["Burn it clean with your Fire", "Fire D rank, 30 mana. Three nights alone. Someone may see."], church: ["Have a priest bless the fire", "600 gold more. He'll ask where the iron came from."], taint: ["Forge it raw", "Never cleansed. It cuts harder, and draws the Gloam on."] };
// v1.1.2: pick a weapon, then how to work the iron; ore you keep goes in a vault or the Hollow
function forgeCard(s) {
  if (!s.crown || s.title < 4 || !BL.sf) return "";
  const F = BL.sf(s);
  if (!F.iron && !F.raw && !F.n && !F.arrows) {   // v1.5.9 (Renzio: "how do I make a starfall blade?"): the road, step by step
    const st = (ok, t, d) => `<div class="small" style="margin:6px 0"><b>${ok ? "✓" : "·"} ${t}</b> <span class="muted">${d}</span></div>`, held = BL.bladesAt(s, "you").length;
    const smith = BL.starSmith(s), clean = (BL.fireRank && BL.fireRank(s) >= 1);
    return `<div class="card"><h2>Forging starfall</h2><p class="small muted" style="margin:0 0 4px">You can't forge yet: you have no star iron. The road:</p>
      ${st(false, "1. Find star iron.", s.origin ? `Your dead will call you down into the deep Hollow (an event that comes as a lord; it needs 30 mana, and something guards the iron). Win and you bring up 2 measures. After that, <b>Walk the deep Hollow</b> in Fight and explore finds more, rarely.${F.calls ? " You've turned it down or failed before; it comes back about every two years." : ""}${held ? " Or melt down a blade you hold." : ""}` : `Only those with the dark art can find more, deep in the Hollow.${held ? " You can melt down a blade you hold." : " You could win or buy a blade, then melt it down."}`)}
      ${st(!!smith, "2. A smith who knows the old way.", smith ? "You have one." : "Ask Starcrest for a Halloran (500 gold; their lord must think well of you, 50+), or bind one of the old smiths found dead in the deep Hollow.")}
      ${st(clean, "3. Make raw iron clean.", `Burn it with your own Fire (D rank and 30 mana${clean ? ", you can" : ""}), pay the Church 600 gold, or forge it raw (it cuts harder, but draws the Gloam on).`)}
      ${st(s.gold >= BL.forgeCost(s), "4. Gold for the forge.", `${fmt(BL.forgeCost(s))} gold for a blade.`)}</div>`;
  }
  const cost = BL.forgeCost(s), ready = BL.forgeReady ? BL.forgeReady(s) : F.lore >= 100, ways = BL.forgeWays(s), melts = ready ? BL.bladesAt(s, "you") : [];
  const kind = V.forgeKind && C.FORGE_KINDS[V.forgeKind] ? V.forgeKind : "sword1", K = C.FORGE_KINDS[kind];
  const kinds = `<div class="chips" style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${BL.forgeKinds().map(k => `<button class="pill${k === kind ? " good" : ""}" style="font-size:12px;padding:6px 10px;cursor:pointer" data-a="fkind" data-id="${k}">${esc(C.FORGE_KINDS[k].name)} · ${C.FORGE_KINDS[k].m}</button>`).join("")}</div><p class="tiny muted" style="margin:0 0 4px">${esc(K.desc)} Takes ${K.m} measure${K.m > 1 ? "s" : ""}.</p>`;
  const btns = ready ? ways.map(w => { const why = BL.canForge(s, null, w, kind); return `<button class="btn${w === "iron" || w === "fire" || w === "holy" ? " primary" : w === "taint" ? " hollow" : ""}" data-a="forge" data-how="${w}" ${why ? "disabled" : ""}><b>${esc(FORGE_WAY[w][0])}</b><span>${esc(why || `${fmt((kind === "arrows" ? Math.round(cost / 2) : cost) + (w === "church" ? 600 : 0))} gold. ${FORGE_WAY[w][1].replace("600 gold more. ", "")}`)}</span></button>`; }).join("") : "";
  const meltBtns = melts.map(b => `<button class="btn" data-a="melt" data-id="${b}"><b>Melt down ${esc(C.BLADES[b].name)}</b><span>${C.BLADES[b].m || (C.BLADES[b].great ? 3 : 2)} measures of clean iron. ${C.BLADES[b].forged ? "" : "Its name and story are gone for good; every house will hear. "}</span></button>`).join("");
  const stores = BL.oreStores(s), store = F.store || "vault";
  const storeRow = (F.raw + F.iron > 0 || s.origin) ? `<div class="row" style="margin-top:6px">${stores.map(w => `<button class="btn center${store === w ? " primary" : ""}" data-a="orestore" data-id="${w}"><b>${w === "vault" ? "A vault in your keep" : "Down in the Hollow"}</b><span>${w === "vault" ? "Heirs inherit it. A thief or spy may find it." : "No thief can reach it. Raw ore draws the Gloam a little; 10 mana to fetch."}</span></button>`).join("")}</div>` : "";
  return `<div class="card"><h2>The starfall forge ${ibtn("forgehelp")}</h2>${itxt("forgehelp", "A star did fall, in the First Dark: a star of black shadow ore that fell out of the Hollow, not from heaven, and came down at Starcrest. The old smiths burned it clean in holy fire and forged the blades, and when it ran out they followed its road down into the Hollow for more. The common folk think it fell from the heavens, and that the Hollow and the First Dark are stories for children. Only someone who can walk the Hollow can find more: your first find comes soon, then at most one a generation. A find is three measures of iron; a sword takes two. Any lord can melt an old blade down. The Hallorans of Starcrest know the old way; otherwise your scholar works it out over years (a library doubles the pace).")}
    <dl class="kv"><dt>Clean iron</dt><dd>${F.iron} measure${F.iron === 1 ? "" : "s"}</dd>${F.raw || s.origin ? `<dt>Raw Hollow iron</dt><dd>${F.raw} measure${F.raw === 1 ? "" : "s"}</dd>` : ""}${F.raw + F.iron > 0 ? `<dt>Kept</dt><dd>${store === "hollow" ? "down in the Hollow" : "in a vault in your keep"}</dd>` : ""}${F.arrows ? `<dt>Starfall arrows</dt><dd>${F.arrows} quiver${F.arrows > 1 ? "s" : ""}</dd>` : ""}<dt>The old way</dt><dd>${Math.round(F.lore)}%${F.taught ? " · taught by the Hallorans" : ""}</dd>${F.n ? `<dt>Forged</dt><dd>${F.n}</dd>` : ""}${F.smith ? `<dt>At your forge</dt><dd>Wendric, the first smith</dd>` : ""}</dl>
    ${ready && (F.raw || F.iron) ? `${kinds}${btns}` : `<p class="tiny dim" style="margin:6px 0 0">${esc(ready ? "No iron to forge. Melt down a blade you hold, or find more in the deep Hollow." : `Your smiths don't know the old way yet (${Math.round(F.lore)}%).`)}</p>`}${meltBtns ? `<details class="fold"><summary>Melt down a blade</summary><div class="fold-body">${meltBtns}</div></details>` : ""}${storeRow}</div>`;
}
function forgeOkSheet(s) {
  const A = V.forgeAsk || {}, kind = V.forgeKind || "sword1", K = C.FORGE_KINDS[kind], arrows = kind === "arrows";
  return `<h2>${arrows ? "Forge the arrows" : "Forge the blade"}</h2><p class="small muted" style="margin:0 0 8px">${esc(K.name)} · ${esc((FORGE_WAY[A.how] || [""])[0])}. ${esc(A.what || "")}${A.from ? " The old blade is melted down for good." : ""}</p>
    ${arrows ? "" : `<label class="lab" for="bladename">Name it</label><input type="text" id="bladename" maxlength="28" placeholder="${esc((s.house ? s.house.name : "Your") + "'s Star")}" value="${esc(V.bladeName || "")}"><p class="small dim" style="margin:4px 0 8px">Leave it blank for the placeholder name. Once forged, the name is carved into the steel.</p>`}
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
  if (M.dead || F.smith) h += row(`${(M.dead || 0) + (F.smith ? 1 : 0)} of the old smiths`, `Bound to your forge: the old way, but no holy fire${F.smith ? " (Wendric among them)" : ""}.`);
  return `<div class="card"><h2>Your smiths</h2>${h}</div>`;
}
function sheetBlade(s) {
  const b = V.bladeId, B = s.crown && s.crown.blades[b], D = C.BLADES[b], back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!B || !D) return `<h2>Gone</h2><p class="small muted">That blade isn't yours any more.</p>${back}`;
  const mine = B.at === "you", capK = /^cap:/.test(B.at) ? s.companies.map(c => c.captain).find(x => x && "cap:" + x.id === B.at) : null, carried = s.hero.blade === b;
  const where = carried ? "You carry it." : mine ? "In your armoury." : capK ? `Carried by ${capK.name}.` : "Not in your hands.";
  const caps = mine ? s.companies.filter(c => c.captain && !c.captain.blade) : [], melt = mine && BL.canMelt ? BL.canMelt(s, b) : "x";
  let acts = "";
  if (mine && !carried) acts += `<button class="btn center primary" data-a="wield" data-b="${esc(b)}"><b>Carry it</b></button>`;
  if (caps.length) acts += `<label class="lab">Give it to a captain ${ibtn("i-giveb")}</label>${itxt("i-giveb", "Their company fights 8% harder, and it binds them to you (+25 bond). A starfall blade nobody has seen before makes men wonder where it came from.")}<div class="row" style="flex-wrap:wrap;gap:6px">${caps.map(c => `<button class="chip" data-a="giveblade" data-b="${esc(b)}" data-co="${c.id}">${esc(c.captain.name)}</button>`).join("")}</div>`;
  if (capK) acts += `<button class="btn center" data-a="takeblade" data-b="${esc(b)}"><b>Take it back</b><span>${esc(capK.name.split(" ")[0])} won't like it</span></button>`;
  if (D.forged && mine) acts += `<label class="lab" for="rebladename">Rename it</label><div class="row"><input type="text" id="rebladename" maxlength="28" value="${esc(V.reblade != null ? V.reblade : D.name)}"><button class="btn center" data-a="renameblade" data-b="${esc(b)}" style="flex:0 0 auto"><b>Save</b></button></div>`;
  if (mine) acts += V.meltAsk === b
    ? `<div class="co" style="border-color:var(--bad);margin-top:12px"><p class="small" style="margin:0 0 8px">Melt ${esc(D.name)} down for good? ${D.forged ? "" : "Its name and story are gone, and every house will hear. "}You get the iron back.</p><div class="row"><button class="btn center" data-a="melt" data-id="${esc(b)}" style="border-color:var(--bad)"><b>Yes, melt it</b></button><button class="btn center" data-a="meltno"><b>Keep it</b></button></div></div>`
    : `<button class="btn center" data-a="meltask" data-b="${esc(b)}" ${melt ? "disabled" : ""} style="margin-top:12px"><b>Melt it down</b><span>${esc(melt || (n => `${n} measure${n === 1 ? "" : "s"} of clean iron`)(D.m || (D.great ? 3 : 2)))}</span></button>`;
  return `<h2>${esc(D.name)}</h2><p class="small" style="margin:0 0 6px"><span class="pill">${esc(BL.bladeKind ? BL.bladeKind(b) : "sword")}</span>${D.forged ? ' <span class="pill gold">Forged</span>' : ""}${D.tainted ? ' <span class="pill hollow">Raw Hollow iron</span>' : ""} <span class="muted">${esc(where)}</span></p>${bladeSvg(b)}<p class="small muted" style="margin:4px 0 8px">${esc(D.desc)} It cuts the dead.</p>${acts}${back}`;
}
function heroBlades(s) {
  if (!s.crown) return "";
  const mine = BL.bladesAt(s, "you"), given = Object.keys(s.crown.blades).filter(b => /^cap:/.test(s.crown.blades[b].at));
  if (!mine.length && !given.length) return "";
  // v1.6.0 (Renzio: screens too wordy): the blade you carry stays open; the rest fold to one line
  const pills = b => `<span class="pill">${esc(BL.bladeKind ? BL.bladeKind(b) : "sword")}</span>${C.BLADES[b].forged ? ' <span class="pill gold">Forged</span>' : ""}`;
  const body = b => `${bladeSvg(b)}<p class="small muted" style="margin:2px 0 6px">${esc(C.BLADES[b].desc)} It cuts the dead.</p>
    <div class="row" style="flex-wrap:wrap;gap:6px">${s.hero.blade !== b ? `<button class="chip" data-a="wield" data-b="${b}">Carry it</button>` : ""}${s.companies.filter(c => c.captain).slice(0, 3).map(c => `<button class="chip" data-a="giveblade" data-b="${b}" data-co="${c.id}">Give to ${esc(c.captain.name.split(" ")[0])}</button>`).join("")}</div>`;
  const carried = mine.filter(b => s.hero.blade === b), rest = mine.filter(b => s.hero.blade !== b);
  // 16 Dec (Renzio): tap a blade for its own page: carry it, give it, rename it, melt it down
  const rowB = (b, extra) => `<button class="btn" data-a="blade" data-b="${esc(b)}"><b>${esc(C.BLADES[b].name)}</b><span>${esc(BL.bladeKind ? cap1(BL.bladeKind(b)) : "Sword")}${C.BLADES[b].forged ? " · forged by you" : ""}${extra ? " · " + extra : ""}</span></button>`;
  if (BL.renameBlade) return `<div class="card"><h2>Starfall blades ${ibtn("bladehelp")}</h2>${itxt("bladehelp", "Carry one: +8 sword power in duels, half again against the dead, and your army fights 6% harder when you lead it; your lords are prouder to serve. Give one to a captain: their company fights 8% harder, and it binds them to you. Six are known in the realm: five held, one lost. Forged weapons differ: an arming sword is quick, a spear has reach, an axe breaks guards, a greatsword or two-handed sword can take a head. Any one-handed weapon leaves room for a shield. Tap a blade to carry it, give it, rename it or melt it down.")}
    ${carried.map(b => rowB(b, "you carry it")).join("")}${rest.map(b => rowB(b, "in your armoury")).join("")}${given.map(b => { const k = s.companies.map(c => c.captain).find(x => x && "cap:" + x.id === s.crown.blades[b].at); return rowB(b, `carried by ${k ? k.name : "a captain who is gone"}`); }).join("")}</div>`;
  return `<div class="card"><h2>Starfall blades ${ibtn("bladehelp")}</h2>${itxt("bladehelp", "Carry one: +8 sword power in duels, half again against the dead, and your army fights 6% harder when you lead it; your lords are prouder to serve. Give one to a captain: their company fights 8% harder, and it binds them to you. Six are known in the realm: five held, one lost. Forged weapons differ: an arming sword is quick, a spear has reach, an axe breaks guards, a greatsword or two-handed sword can take a head. Any one-handed weapon leaves room for a shield.")}
    ${carried.map(b => `<div class="co"><div class="top"><b>${esc(C.BLADES[b].name)}</b> ${pills(b)}<span class="pill gold">You carry it</span></div>${body(b)}</div>`).join("")}
    ${rest.map(b => fold("bl-" + b, `<b>${esc(C.BLADES[b].name)}</b> ${pills(b)}`, body(b), "row-fold")).join("")}
    ${given.map(b => { const k = s.companies.map(c => c.captain).find(x => x && "cap:" + x.id === s.crown.blades[b].at); return `<p class="small" style="margin:4px 0"><b>${esc(C.BLADES[b].name)}</b> <span class="muted">carried by ${k ? esc(k.name) : "a captain who is gone"}.</span></p>`; }).join("")}</div>`;
}
/* ---------- v0.2a: home cards ---------- */
const HNm = id => C.HOLDINGS[id].name.replace(/^the /, "The ");
const opColor = op => op >= 60 ? "#74c487" : op >= 40 ? "#d8ac3c" : op >= 25 ? "#e3a44a" : "#ea6767";
const opBar = op => `<div class="opbar"><i style="width:${Math.max(3, Math.min(100, op))}%;background:${opColor(op)}"></i></div>`;
// 16 Dec (Renzio): a legendary knight's own page before you choose: what they're known for, build, weapon, house
const legP = l => ({ name: l.name, sex: l.sex, sword: l.sword, legend: l.id });
function sheetLegend(s) {
  const l = (BL.legendKnights ? BL.legendKnights(s) : []).find(x => x.id === V.legId), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!l) return `<h2>Gone</h2><p class="small muted">They're no longer to be found.</p>${back}`;
  const H = s.realm && s.realm.houses[l.house], p = legP(l), B = BL.buildOf ? C.BUILDS[BL.buildOf(p)] : null, A = BL.armsOf ? BL.armsOf(p) : null, D = BL.beforeDeeds ? BL.beforeDeeds(p) : [];
  return `<h2>${esc(l.name)}</h2><p class="small" style="margin:0 0 8px"><b>${esc(cap1(l.title))}</b></p>
    <dl class="kv"><dt>Sword</dt><dd>${C.RANKS[l.sword]}</dd><dt>Command</dt><dd>${l.skill} / 10</dd>${B ? `<dt>Build</dt><dd>${esc(BL.buildText(p))}${B.desc ? ` <span class="dim small">· ${esc(B.desc)}</span>` : ""}</dd>` : ""}${A ? `<dt>Weapon</dt><dd>${esc(BL.armsText(A))}</dd>` : ""}<dt>House</dt><dd>${esc(C.HOUSES[l.house].name)}${H ? ` <span class="dim small">· thinks ${H.op >= 50 ? "well" : H.op >= 20 ? "little" : "ill"} of you</span>` : ""}</dd><dt>Temper</dt><dd>${esc(cap1(l.con))}${l.con === "ruthless" ? ` <span class="dim small">· half the time swears to whoever beats them</span>` : ""}</dd></dl>
    <label class="lab">Known for</label><p class="small" style="margin:0 0 6px">${esc(l.desc)}</p>${D.slice(1).map(x => `<p class="small muted" style="margin:0 0 4px">${esc(x)}</p>`).join("")}${back}`;
}
function homeAlerts(s) {
  if (!s.realm) return "";
  const R = s.realm, lines = [];
  // 16 Dec (Renzio): something a lord is already riding to deal with says so, and no longer asks for action
  const onIt = (kind, id) => { const c = R.campaigns.find(c => c.target.kind === kind && c.target.id === id && R.hold[c.lord] && R.hold[c.lord].lord); return c ? R.hold[c.lord].lord : null; };
  const dealt = L => ` <span style="color:var(--ok)">${esc(L.name)} is on it.</span>`;
  let open = 0;
  for (const t of R.threats) { const L = onIt("threat", t.id); if (!L) open++; lines.push(`<b>${esc(HNm(t.id))}</b> besieged by House ${esc(C.HOUSES[t.house].name)} (${fmt(t.men)}): holds ${t.left} more season${t.left === 1 ? "" : "s"}.${L ? dealt(L) : ""}`); }
  for (const id of BL.troubles(s)) { const t = R.hold[id].trouble, L = onIt("trouble", id); if (!L) open++; lines.push(`<b>${esc(HNm(id))}</b>: ${esc(C.TROUBLES[t.kind].name.toLowerCase())} (${fmt(t.men)}). ${L ? `Rents cut until it's over.${dealt(L)}` : "Rents cut until it's dealt with."}`); }
  for (const c of R.campaigns) { const L = R.hold[c.lord] && R.hold[c.lord].lord; if (!L || (c.target.kind === "trouble" && R.hold[c.target.id] && R.hold[c.target.id].trouble) || (c.target.kind === "threat" && R.threats.some(x => x.id === c.target.id))) continue; const w = (c.with || []).filter(id => R.hold[id] && R.hold[id].lord); lines.push(`${esc(L.name)}${w.length ? ` and ${w.length === 1 ? esc(R.hold[w[0]].lord.name) : `${w.length} more lords`}` : ""} ${w.length ? "are" : "is"} in the field against ${esc(c.target.kind === "holding" ? HNm(c.target.id) : c.target.kind === "threat" ? `the siege of ${HNm(c.target.id)}` : `trouble at ${HNm(c.target.id)}`)}${c.stage === "siege" ? " (besieging)" : ""}.`); }
  if (!lines.length) return "";
  const send = BL.sworn(s).length && open ? `<button class="btn" data-a="sendopen"><b>Send a lord to deal with it</b></button>` : "";
  const nT = R.threats.length + BL.troubles(s).length;
  const sum = [R.threats.length && `${R.threats.length} under siege`, BL.troubles(s).length && `${BL.troubles(s).length} in trouble`, nT && !open && (nT === 1 ? "being dealt with" : "all being dealt with"), nT && open && open < nT && `${nT - open} being dealt with`, R.campaigns.length && `${R.campaigns.length} lord${R.campaigns.length === 1 ? "" : "s"} in the field`].filter(Boolean).join(" · ");
  return `<div class="card${open ? " alert" : ""}">${fold("lands", `<b>Your lands</b> <span class="small muted">${sum}</span>`, lines.map(l => `<p class="small" style="margin:4px 0">${l}</p>`).join(""))}${send}</div>`;
}

// v1.8.29 (Renzio): the odds of storming, and how long waiting takes
const stormPill = O => `<span class="pill ${O.diff === "Easy" ? "good" : O.diff === "Even" ? "" : "bad"}" data-odds="${O.win}">${O.diff} · ~${O.win}%</span>`;
function oddsRows(s) {
  const O = BL.stormOdds && BL.stormOdds(s), W = BL.siegeOutlook && BL.siegeOutlook(s); if (!O || !W) return "";
  const sid = s.siege.target, sk = BL.srcOf ? BL.srcOf(sid) : null, TK = sk && BL.seizeTake ? BL.seizeTake(s, sid) : null;
  const src = sk ? `<dt>Their source</dt><dd data-siegesrc="${esc(s.siege.src || "")}">${srcPill(sid)} ${s.siege.src === "seized" ? `<span class="small">yours while the siege lasts: +${fmt(TK.gold)} gold, +${fmt(TK.food)} food a season</span>` : s.siege.src === "burned" ? `<span class="small" style="color:var(--bad)">burned: they starve faster</span>` : `<span class="small muted">untouched: seize it or burn it (your army's season)</span>`}</dd>` : "";
  return `${src}<dt>Storm it</dt><dd>${stormPill(O)} <span class="small muted">your choices in the fight move it</span></dd><dt>Wait them out</dt><dd class="small" data-outlook="${W.starve.join("-")}">${esc(BL.outlookText(W))}</dd>`;
}
function siegeCard(s) {
  const S = s.siege, id = S.target, H = C.HOLDINGS[id], lev = S.levies.reduce((a, u) => a + u.men, 0), I = BL.siegeInfo ? BL.siegeInfo(s) : null, T = I && C.KEEP_TRAITS[I.trait];
  // v1.8.4 (Renzio): what you know of them, their spirit, the stronghold's trait, terms both ways, the Mind at a parley
  const tc = { Fresh: "var(--bad)", Hungry: "var(--gold)", Desperate: "var(--ok)", Unknown: "var(--dim)" };
  const terms = I ? `<label class="lab" style="margin-top:8px">Offer terms <span class="dim">(free, once a season · your name: ${esc(BL.termsName(s))})</span></label>${["generous", "hard", "yield"].map(k => `<button class="btn" data-a="terms" data-k="${k}" ${S.termT === s.turn ? "disabled" : ""}><b>${k === "generous" ? "Generous terms" : k === "hard" ? "Hard terms" : "Yield, no terms"} · ${Math.round(BL.termsOdds(s, k) * 100)}%</b><span>${esc(S.termT === s.turn ? "You've sent heralds this season." : BL.termsText(s, k))}</span></button>`).join("")}` : "";
  const rk = BL.mindRank(s), mind = I && rk >= 0 ? `<div class="row" style="margin-top:6px"><button class="btn center hollow" data-a="siegemind" data-p="0" ${S.mindT === s.turn || s.hero.mana < BL.mindCost(s, 0) ? "disabled" : ""}><b>Parley: read the lord</b><span>${BL.mindCost(s, 0)} mana · their spirit</span></button>${rk >= 1 ? `<button class="btn center hollow" data-a="siegemind" data-p="1" ${S.mindT === s.turn || s.hero.mana < BL.mindCost(s, 1) ? "disabled" : ""}><b>Parley: his memories</b><span>${BL.mindCost(s, 1)} mana · stores, any hidden gate</span></button>` : ""}</div>` : "";
  return `<div class="card alert"><h2>Siege of ${esc(HNm(id))} <span class="pill bad">Season ${S.seasons + 1}</span></h2>
    <dl class="kv"><dt>Defenders</dt><dd>${fmt(S.gar)} behind ${esc(C.WALLS[BL.wallsOf(s, id)].name.toLowerCase())}${I && I.sick ? " · sickness inside" : ""}</dd><dt>Their food</dt><dd>${I ? esc(I.foodTxt) : `about ${Math.max(0, S.food)} seasons`}</dd>${I ? `<dt>Their spirit</dt><dd style="color:${tc[I.tier]}">${esc(I.tier)}</dd>` : ""}${T ? `<dt>The place</dt><dd><b>${esc(T.name)}</b> <span class="small muted">${esc(T.desc)}</span>${I.gate ? ` <span class="pill good">Hidden gate known</span>` : ""}</dd>` : ""}<dt>Your army</dt><dd>${fmt(BL.men(s))} men + ${fmt(lev)} from your banners</dd><dt>Supply</dt><dd>${S.supply === "haul" ? "Wagons from home" : "Foraging"}</dd>${oddsRows(s)}</dl>
    ${I && !(I.food && I.mor) ? `<p class="tiny dim" style="margin:4px 0 0">${I.spy ? "" : "A scout or a spy in their house would tell you their stores and spirit (Court → missions). "}Deserters start talking after a few seasons.</p>` : ""}${mind}${terms}</div>`;
}
function nightCard(s) {
  const N = s.night, plan = N.plan && C.NIGHT_DEEDS[N.plan.deed];
  return `<div class="card night"><h2>${esc(N.name.replace(/^./, c => c.toUpperCase()))} <span class="pill hollow">${esc(BL.legendTier(N.legend))}</span></h2>
    <div class="barrow"><span>Legend</span><b>${Math.round(N.legend)} · ${esc(BL.creedName(N.creed))}</b></div>${bar(N.legend, 100, "#a796ff")}
    <div class="barrow"><span>Trail to you</span><b style="color:${N.trail >= 60 ? "var(--bad)" : N.trail >= 30 ? "var(--warn)" : "inherit"}">${esc(BL.trailTier(N.trail))} · ${Math.round(N.trail)}%</b></div>${bar(N.trail, 100, N.trail >= 60 ? "#ea6767" : N.trail >= 30 ? "#e3a44a" : "#7d7381")}
    ${N.fatigue >= 2 ? `<p class="small" style="color:var(--warn);margin:6px 0 0">${N.fatigue >= 3 ? "Exhausted: your days are much weaker." : "Tired: your days are weaker."} A night in will help.</p>` : ""}
    <button class="btn hollow" data-a="sheet" data-s="night" style="margin-top:8px"><b>Tonight: ${plan ? esc(plan.name) : "stay in"}</b><span>${plan ? `${N.plan.target ? esc(HNm(N.plan.target)) + ". " : ""}Rides out when you end the season. Change it.` : "Choose a night deed. It happens when you end the season."}</span></button></div>`;
}
/* folding sections that remember whether they're open */
const OPEN = load("bl-open") || {};
const fold = (k, summary, body, cls = "") => `<details class="fold ${cls}" data-k="${k}" ${OPEN[k] ? "open" : ""}><summary>${summary}</summary><div class="fold-body">${body}</div></details>`;
/* v0.6.6: card intros sit behind a small ⓘ */
const ibtn = k => `<button class="ibtn${OPEN[k] ? " on" : ""}" data-a="info" data-k="${k}" aria-label="More">i</button>`;
const itxt = (k, t) => OPEN[k] ? `<p class="tiny dim itxt">${t}</p>` : "";
// v1.8.34: a long list shows its first few, the rest folded under "N more"
function more(key, rows, n = 6) { if (rows.length <= n + 1) return rows.join("");   // v2.0.2 (rule 4): lists longer than 6 fold
  return rows.slice(0, n).join("") + `<details class="fold" data-k="more-${key}" ${OPEN["more-" + key] ? "open" : ""}><summary>${rows.length - n} more</summary><div class="fold-body">${rows.slice(n).join("")}</div></details>`; }
/* v1.8.34 (Renzio, 17 Dec: "make everything neater, pages and separations, not all that content at once"): a long pop-up
   split into pages. groups: [[id, label, html, count]]; empty groups are dropped; one group shows without tabs.
   The page you were on is remembered per pop-up (V.ptab[key]). */
function ptabs(key, groups, opt = {}) {
  const G = groups.filter(g => g && g[2]); if (!G.length) return opt.empty || ""; if (G.length === 1 && !opt.always) return G[0][2];
  V.ptab = V.ptab || {}; const cur = G.find(g => g[0] === V.ptab[key]) || G.find(g => g[0] === opt.first) || G.find(g => g[3] > 0) || G[0];
  return `<div class="seg ptabs" data-ptabs="${key}">${G.map(g => `<button data-a="ptab" data-k="${key}" data-v="${g[0]}" class="${g === cur ? "on" : ""}">${esc(g[1])}${g[3] != null ? ` <span class="ptn">${g[3]}</span>` : ""}</button>`).join("")}</div><div data-page="${key}:${cur[0]}">${cur[2]}</div>`;
}
document.addEventListener("toggle", e => { const d = e.target; if (d.tagName === "DETAILS" && d.dataset.k) { OPEN[d.dataset.k] = d.open ? 1 : 0; store("bl-open", OPEN); } }, true);
function loreLine(h) {
  const cur = C.LORE_NEED[h.lore], nxt = C.LORE_NEED[h.lore + 1];
  return nxt ? { text: `level ${h.lore} · ${h.lorePts - cur}/${nxt - cur} to ${h.lore + 1}`, v: h.lorePts - cur, max: nxt - cur } : { text: `level ${h.lore} · complete`, v: 1, max: 1 };
}
// v1.8.44 (Renzio): your weapon, how many hands it takes, and the shield if you want it
function armsCard(s) {
  if (!BL.shieldOn) return "";
  const h = s.hero, b = h.blade && C.BLADES[h.blade], two = BL.twoHanded(s), on = BL.shieldOn(s);
  const wName = b ? `${b.name} (${BL.bladeKind ? BL.bladeKind(h.blade) : "sword"})` : ["Plain steel", "Good steel", "A master-forged blade", "A smith's best"][h.weapon] || "Steel";
  const shieldRow = !h.shield ? `<p class="small muted" style="margin:6px 0 0">No shield. Buy one at the market (${fmt(C.SHIELD_COST)} gold).</p>`
    : two ? `<p class="small muted" style="margin:6px 0 0">Your shield is on your back: this blade needs both hands.</p>`
    : `<div class="seg" role="group" aria-label="Shield" style="margin-top:8px"><button data-a="shield" data-v="1" class="${on ? "on" : ""}">Shield</button><button data-a="shield" data-v="0" class="${on ? "" : "on"}">No shield</button></div>`;
  return `<div class="card" data-arms="${on ? "shield" : "free"}"><h2>Arms ${ibtn("i-arms")}</h2>${itxt("i-arms", "A shield fits any one-handed weapon. With it you take less from every blow, and much less from a heavy blow you parry; but you're slower: feints hit 15% softer, running is harder, and you hit a little lighter. Two-handed blades leave no hand for it, and hit harder instead.")}
    <div class="barrow"><span>${esc(wName)}</span><b>${two ? "two hands" : "one hand"}</b></div>${shieldRow}</div>`;
}
function tabHero(s) {
  const h = s.hero, sr = BL.swordRank(s), nr = BL.artRank(s), raw = BL.artRankRaw(s), bg = C.BACKGROUNDS.find(b => b.id === h.bg);
  const nextSw = C.SWORD_XP[sr + 1], nextN = nr >= 0 ? C.ART_XP[raw + 1] : null, L = loreLine(h);
  const tacState = t => { const k = s.tactics[t]; return k ? (k.m ? '<span class="pill good">Mastered</span>' : '<span class="pill">Known</span>') : '<span class="pill">Unknown</span>'; };
  const P1 = `<div class="card"><h2>${BL.isKnight && BL.isKnight(s) ? (h.sex === "f" ? "Dame " : "Ser ") : ""}${esc(h.name)}${h.epithet ? `, <span class="gold">${esc(h.epithet)}</span>` : ""}</h2><p class="small muted" style="margin:0">Age ${h.age}${BL.heroBuildOf ? ` · ${(BL.heroBuildOf(s), esc(BL.buildText(s.hero)))}` : ""}${s.dyn && s.dyn.gen > 1 ? ` · generation ${s.dyn.gen}` : ""}${s.origin ? ` · ${esc(C.ORIGINS[s.origin].short)} origin` : ""}</p>
    ${fold("traits", `<span class="row" style="gap:6px">${h.traits.map(t => `<span class="chip">${esc(C.TRAITS[t].name)}</span>`).join("")}</span>`, h.traits.map(t => `<p class="small" style="margin:4px 0"><b>${esc(C.TRAITS[t].name)}</b> <span class="muted">${esc(C.TRAITS[t].desc)}</span></p>`).join(""))}</div>
  <div class="card"><h2>Attributes</h2><div class="grid3">${C.STATS.map(k => `<div class="stat"><div class="k">${C.STAT_NAMES[k]}</div><div class="v">${h.stats[k]}</div></div>`).join("")}</div>
    ${fold("record", "Renown, gear and record", `<dl class="kv"><dt>Knighthood</dt><dd>${h.knight ? (h.knight.stripped ? "Stripped, for the dark arts" : `Knighted by ${esc(h.knight.by)}, year ${h.knight.year}`) : `Not yet · deeds ${Math.min(h.kd || 0, C.KNIGHT_DEEDS || 4)} / ${C.KNIGHT_DEEDS || 4}`}</dd><dt>Renown</dt><dd>${fmt(s.renown)}</dd><dt>Infamy</dt><dd>${fmt(s.infamy)}</dd><dt>Weapon</dt><dd>${h.blade && C.BLADES[h.blade] ? `<button class="chip" data-a="blade" data-b="${esc(h.blade)}">${esc(C.BLADES[h.blade].name)}</button> <span class="dim small">starfall ${esc(BL.bladeKind ? BL.bladeKind(h.blade) : "sword")}</span>` : ["Plain sword", "Good steel", "Master-forged blade"][h.weapon]}</dd><dt>Armour</dt><dd>${C.GEAR[h.armour].name}</dd><dt>Kills</dt><dd>${fmt(h.kills)}</dd></dl>`)}</div>
  <div class="card"><h2>Sword <span class="pill gold">${R[sr]}</span></h2>
    <div class="barrow"><span>${nextSw ? `To ${R[sr + 1]}` : "Mastered"}</span><b>${nextSw ? `${fmt(h.sword - C.SWORD_XP[sr])} / ${fmt(nextSw - C.SWORD_XP[sr])}` : fmt(h.sword)}</b></div>${bar(h.sword - C.SWORD_XP[sr], nextSw ? nextSw - C.SWORD_XP[sr] : 1, "#d8ac3c")}
    ${fold("techs", `Techniques <span class="dim">· ${esc(C.SWORD_TECH[sr].split(":")[0])}</span>`, C.SWORD_TECH.slice(0, sr + 1).map((t, i) => `<p class="small" style="margin:4px 0"><b>${R[i]}</b> ${esc(t)}</p>`).join(""))}</div>`;
  const P1w = armsCard(s) + wolfCard(s);
  const P2 = `${s.origin ? `<div class="card"><h2>Necromancy <span class="pill hollow">${R[Math.max(0, nr)]}</span></h2>
    <div class="barrow"><span>${nextN ? `To ${R[raw + 1]}` : "Mastered"}</span><b>${nextN ? `${fmt(h.necro - C.ART_XP[raw])} / ${fmt(nextN - C.ART_XP[raw])}` : fmt(h.necro)}</b></div>${bar(h.necro - C.ART_XP[raw], nextN ? nextN - C.ART_XP[raw] : 1, "#8c7cf0")}
    <div class="barrow"><span>Lore</span><b>${L.text}</b></div>${bar(L.v, L.max, "#6f63c4")}
    ${raw > h.lore ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Ready for ${R[raw]} rank, but your lore only allows ${R[h.lore]}. Seek lore.</p>` : ""}
    <p class="small muted" style="margin:8px 0 0">Hollow ${fmt(BL.hollowUsed(s))} / ${fmt(BL.dominion(s))} · Mana ${Math.round(h.mana)} / ${BL.maxMana(s)}</p>
    ${fold("spells", "Spells", C.NECRO.slice(0, Math.max(0, nr) + 1).map(n => `<p class="small" style="margin:4px 0"><b>${n.rank}</b> ${n.spells.map(esc).join(". ")}.</p>`).join("") + `<p class="tiny dim" style="margin:6px 0 0">${nr > 0 ? `Your dead fight ${nr * 4}% harder and cost ${nr * 5}% less to call. ` : ""}Every rank above a spell's own makes it stronger and cheaper. Lore caps your rank. Seek lore, read inscriptions in delves, and listen to your companion.</p>`)}</div>` : ""}
  ${mindCard(s)}${fireCard(s)}${lichCard(s)}${heroBlades(s)}${smithCard(s)}${forgeCard(s)}${s.origin && BL.canReveal(s) && s.title >= 3 ? `<div class="card" style="border-color:#4b4285"><h2>The reveal ${ibtn("i-reveal")}</h2>${itxt("i-reveal", "Suspicion ends for good and your dead can fight in the open, but the Church calls a holy war, some houses join it, others kneel out of fear, and your own lords and men will waver.")}<p class="small muted" style="margin:0 0 6px">Stop hiding. You can never take it back.</p><button class="btn hollow" data-a="reveal"><b>Reveal yourself to the realm</b></button></div>` : s.crown && s.crown.revealed ? `<div class="card" style="border-color:#4b4285"><h2>Revealed</h2><p class="small muted" style="margin:0">The realm knows what you are. Suspicion no longer matters; the Church's hatred does.</p></div>` : ""}`;
  const P3 = `<div class="card"><h2>War <span class="pill">Generalship ${BL.genLevel(s)}</span></h2>
    ${Object.keys(C.TACTICS).filter(t => !C.TACTICS[t].hollow || s.origin).map(t => fold("tac-" + t, `<b>${esc(C.TACTICS[t].name)}</b> ${tacState(t)}`, `<p class="small" style="margin:0">${esc(C.TACTICS[t].desc)}</p>${C.TACTICS[t].inspo ? `<p class="tiny dim" style="margin:4px 0 0">From ${esc(C.TACTICS[t].inspo)}.${C.TACTICS[t].needs ? ` Needs: ${esc(C.TACTICS[t].needs)}` : ""}</p>` : ""}`, "row-fold")).join("")}
    ${s.books.length ? `<p class="small muted" style="margin:10px 0 0">Your war books: ${s.books.map(b => esc(C.BOOKS[b].name)).join("; ")}</p>` : ""}</div>`;
  return sections(s, "hero", [["you", "You", P1 + P1w], ["arts", "Arts", P2], ["war", "War", P3]]);
}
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
      <div class="small muted">${C.GEAR[c.gear].name} · ${C.VETERANCY[v].name}${Object.keys(c.drills).length ? ` · drilled: ${Object.keys(c.drills).map(t => C.TACTICS[t].name.toLowerCase()).join(", ")}` : ""}</div>
      ${(() => { const nx = C.VETERANCY[v + 1]; if (!nx) return "";   // v1.3.9 (Renzio): see their progress
        const lo = C.VETERANCY[v].xp, x = Math.max(0, c.xp - lo), need = nx.xp - lo; return `<div class="tiny dim" style="margin-top:4px">${esc(C.VETERANCY[v].name)} · ${Math.floor(x * 10) / 10}/${need} to ${esc(nx.name)} </div>${bar(x, need, "#d8ac3c")}`; })()}
      ${OFFSEC && BL.ownCo && BL.ownCo(c) ? `<div class="row" style="margin-top:4px">${c.gear < 3 && !c.levy ? `<button class="btn" data-a="gear" data-id="${c.id}" ${s.gold >= up ? "" : "disabled"}><b>Re-equip: ${C.GEAR[c.gear + 1].name}</b><span>${fmt(up)} gold</span></button>` : ""}${same.length && !c.levy && !c.splitOff && !same[0].splitOff && !(BL.used(s).cos || {})[c.id] && !(BL.used(s).cos || {})[same[0].id] ? `<button class="btn" data-a="merge" data-id="${c.id}" data-into="${same[0].id}"><b>Merge into ${esc(same[0].name)}</b></button>` : ""}</div>` : k ? fold("cap-" + c.id, `<span class="small">${captainLine(c)}</span>`, `<dl class="kv"><dt>Age</dt><dd>${k.age || "?"}</dd><dt>Sword</dt><dd>${R[k.sword || 0]}</dd><dt>Bond</dt><dd>${esc(BL.bondTier(k.bond || 0))} (${Math.round(k.bond || 0)})</dd><dt>Battles</dt><dd>${k.battles || 0}</dd></dl>${(k.known || []).map(t => `<p class="small" style="margin:3px 0"><b>${esc(C.CAPTAIN_TRAITS[t].name)}</b> <span class="muted">${esc(C.CAPTAIN_TRAITS[t].desc)}</span></p>`).join("")}${(k.traits || []).length > (k.known || []).length ? `<p class="tiny dim" style="margin:4px 0 0">There's something about ${esc(k.name.split(" ")[0])} you haven't worked out yet.</p>` : ""}<button class="btn" data-a="capopen" data-id="${c.id}"><b>Replace captain</b><span>Promote a veteran or hire a sellsword captain.</span></button><div class="row" style="margin-top:6px">${c.gear < 3 && !c.levy ? `<button class="btn" data-a="gear" data-id="${c.id}" ${s.gold >= up ? "" : "disabled"}><b>Re-equip: ${C.GEAR[c.gear + 1].name}</b><span>${fmt(up)} gold</span></button>` : ""}${same.length && !c.levy && !c.splitOff && !same[0].splitOff && !(BL.used(s).cos || {})[c.id] && !(BL.used(s).cos || {})[same[0].id] ? `<button class="btn" data-a="merge" data-id="${c.id}" data-into="${same[0].id}"><b>Merge into ${esc(same[0].name)}</b></button>` : ""}</div>`) : `<div class="row" style="margin-top:4px">${c.gear < 3 && !c.levy ? `<button class="btn" data-a="gear" data-id="${c.id}" ${s.gold >= up ? "" : "disabled"}><b>Re-equip: ${C.GEAR[c.gear + 1].name}</b><span>${fmt(up)} gold</span></button>` : ""}${same.length && !c.levy && !c.splitOff && !same[0].splitOff && !(BL.used(s).cos || {})[c.id] && !(BL.used(s).cos || {})[same[0].id] ? `<button class="btn" data-a="merge" data-id="${c.id}" data-into="${same[0].id}"><b>Merge into ${esc(same[0].name)}</b></button>` : ""}</div>`}
      ${!OFFSEC && BL.ownCo && BL.ownCo(c) ? capCtl(s, c) : ""}
      ${sw !== null && !c.house && !/stay sellswords/.test(sw) ? `<div class="row" style="margin-top:4px"><button class="btn" data-a="cosworn" data-id="${c.id}" ${sw ? "disabled" : ""}><b>${!sw && BL.swearRoom && BL.swearRoom(s, c) < c.men ? `Take ${fmt(BL.swearRoom(s, c))} into service` : "Take into service"}</b><span>${sw ? esc(sw) : `${fmt(BL.swearCost(s, c))} gold. Wages −20%, no hiring out.${BL.swearRoom && BL.swearRoom(s, c) < c.men ? ` Your lands keep ${fmt(BL.householdCap(s))}; the other ${fmt(c.men - BL.swearRoom(s, c))} stay sellswords.` : ""}`}</span></button></div>` : ""}</div>`; }
// v1.7.5 (Renzio, like Daenerys choosing Grey Worm): raise your own captains from the ranks
function capCtl(s, c) {
  const k = c.captain, spare = s.companies.filter(x => x.id !== c.id && (x.lts || []).length && BL.ownCo(x));
  if (!k) return `<p class="small muted" style="margin:4px 0 0">No captain: you lead them. Without you, no captain's command.</p>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${(c.lts || []).map((l, i) => `<button class="chip" data-a="ltpromote" data-id="${c.id}" data-i="${i}">Make ${esc(l.name.split(" ")[0])} captain (cmd ${l.skill})</button>`).join("")}<button class="chip" data-a="capraise" data-id="${c.id}">Raise a captain</button>${spare.map(x => x.lts.map((l, i) => `<button class="chip" data-a="ltmove" data-f="${x.id}" data-i="${i}" data-id="${c.id}">Send ${esc(l.name.split(" ")[0])} (cmd ${l.skill})</button>`).join("")).join("")}</div>`;
  return `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${dubChip(s, "cap:" + c.id, k)}${(c.lts || []).map((l, i) => dubChip(s, `lt:${c.id}:${i}`, l)).join("")}${(c.lts || []).map((l, i) => `<button class="chip" data-a="ltpromote" data-id="${c.id}" data-i="${i}">Make ${esc(l.name.split(" ")[0])} captain</button>`).join("")}${(c.lts || []).length < 4 ? `<button class="chip" data-a="capraise" data-id="${c.id}" data-lt="1">Add a lieutenant</button>` : ""}<button class="chip" data-a="capdismiss" data-id="${c.id}">Send ${esc(k.name.split(" ")[0])} back to the ranks</button></div>`;
}
// v1.7.7 (Renzio): when some of your men are out on a job, show who's free first, under its own subheading
// v1.7.7 (Renzio's pick): one Officers section at the top of each company: who leads each kind, lieutenants, and the buttons
let OFFSEC = 0, INFOLD = 0;
// v1.7.9 (Renzio: captain shown once, cleaner): a Captain block and a Lieutenants block, one row per person, buttons beside who they act on
// v1.8.0 (Renzio): under each kind a Captain row and a Lieutenants row; each opens a pop-up; one card per person
const personCard = (s, k, chips, cls) => { const first = esc(k.name.replace(/^(Ser|Dame) /, "").split(" ")[0]);
  const hurt = k.held && BL.heldBy ? `<p class="small" style="margin:2px 0;color:var(--bad)">${esc(BL.heldBy(s, k))}.</p>` : BL.hurt && BL.hurt(s, k) ? `<p class="small" style="margin:2px 0;color:var(--bad)">Wounded, back in ${k.hurt - s.turn} season${k.hurt - s.turn === 1 ? "" : "s"}.</p>` : "";
  return `<div class="pcard${cls ? " " + cls : ""}"><div class="orow"><b>${esc(k.name)}</b><span class="pill">cmd ${BL.cmdOf ? BL.cmdOf(k) : k.skill || 1}</span></div>
    <p class="small muted" style="margin:2px 0 4px">${k.age || "?"} · ${BL.buildText ? esc(BL.buildText(k)) + " · " : ""}Sword ${R[k.sword || 0]} · ${esc(BL.bondTier(k.bond || 0))} (${Math.round(k.bond || 0)}) · ${k.battles || 0} battle${k.battles === 1 ? "" : "s"}</p>${hurt}
    ${(k.known || []).map(tr => `<p class="small" style="margin:2px 0"><b>${esc(C.CAPTAIN_TRAITS[tr].name)}</b> <span class="muted">${esc(C.CAPTAIN_TRAITS[tr].desc)}</span></p>`).join("")}${(k.traits || []).length > (k.known || []).length ? `<p class="small dim" style="margin:2px 0">There's something about ${first} you haven't worked out yet.</p>` : ""}
    ${chips ? `<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${chips}</div>` : ""}</div>`; };
// everyone who serves under a kind's captain: the lieutenants, and any lieutenant leading the men at home this season (same person, not a second captain)
function ltsOf(s, A) { const main = A.find(c => !c.splitOff) || A[0];
  return (main.lts || []).map((l, i) => ({ l, ref: `lt:${main.id}:${i}`, co: main.id, i })).concat(A.filter(c => c.captain && c.captain.acting).map(c => ({ l: c.captain, ref: `cap:${c.id}`, co: c.id, acting: 1 }))); }
const kindOf = (s, id) => { const c = s.companies.find(x => x.id === id); if (!c) return null; const k = kindKey(c); return s.companies.filter(x => kindKey(x) === k && BL.ownCo(x) && (x.men > 0 || x.id === id)).sort((a, b) => (a.splitOff ? 1 : 0) - (b.splitOff ? 1 : 0)); };
function capOneSheet(s) {
  const A = kindOf(s, V.offCo); if (!A) return ""; const c = A.find(x => x.captain && !x.captain.acting), m = A[0];
  return `<h2>Captain <span class="dim" style="font-size:16px">${esc(kindName(m))}</span></h2><p class="small muted" style="margin:0 0 8px">Spar with them (your sword training this season), or give them orders (their company's job).</p>` + (c ? personCard(s, c.captain, `${dubChip(s, "cap:" + c.id, c.captain, 1)}<button class="chip" data-a="capopen" data-id="${c.id}">Replace</button><button class="chip" data-a="capdismiss" data-id="${c.id}">Back to the ranks</button>`, "cap") + sparBtn(s, "cap:" + c.id) + capOrders(s, c) : capCtl(s, A.find(x => !x.splitOff) || m));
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
function ltsSheet(s) {
  const A = kindOf(s, V.offCo); if (!A) return ""; const m = A[0], main = A.find(x => !x.splitOff) || m, L = ltsOf(s, A), sel = L.find(x => x.ref === V.ltSel);
  if (sel) return `<h2>${esc(sel.l.name.replace(/^(Ser|Dame) /, "").split(" ")[0])} <span class="dim" style="font-size:16px">lieutenant</span></h2>${sel.acting ? `<p class="small muted" style="margin:0 0 8px">Leading the ${esc(kindName(m).toLowerCase())} at home while the captain is out. Back under the captain at season's end.</p>` : ""}`
    + personCard(s, sel.l, `${dubChip(s, sel.ref, sel.l, 1)}${sel.acting ? "" : `<button class="chip" data-a="ltpromote" data-id="${sel.co}" data-i="${sel.i}">Make captain</button><button class="chip" data-a="ltdismiss" data-id="${sel.co}" data-i="${sel.i}">Back to the ranks</button>`}`) + sparBtn(s, sel.ref)
    + `<button class="btn center" data-a="ltsel" data-r="" style="margin-top:4px"><b>← All lieutenants</b></button>`;
  return `<h2>Lieutenants <span class="dim" style="font-size:16px">${esc(kindName(m))}</span></h2><p class="small muted" style="margin:0 0 8px">Tap a name. Free, except sparring (your sword training this season).</p>`
    + (L.map(x => `<button class="pcard prow" data-a="ltsel" data-r="${esc(x.ref)}"><span><b>${esc(x.l.name)}</b> <span class="small dim">cmd ${BL.cmdOf ? BL.cmdOf(x.l) : x.l.skill || 1}</span>${x.acting ? `<br><span class="small" style="color:var(--gold)">Leading the men at home this season</span>` : ""}</span><span class="dim">›</span></button>`).join("") || '<p class="small dim" style="margin:0 0 6px">None yet.</p>')
    + ((main.lts || []).length < 4 && main.captain ? `<div class="row" style="margin-top:4px"><button class="chip" data-a="capraise" data-id="${main.id}" data-lt="1">Add a lieutenant</button></div>` : "");
}
const ltBlock = (s, c, L) => `<div class="olab">Lieutenants${L.length ? ` <span class="dim">${L.length}</span>` : ""}</div>
    ${L.map((l, i) => `<div class="pcard"><div class="orow"><span>${esc(l.name)} <span class="small dim">cmd ${l.skill || 1}</span></span></div><div class="row" style="gap:6px;margin:4px 0 0">${dubChip(s, `lt:${c.id}:${i}`, l, 1)}<button class="chip" data-a="ltpromote" data-id="${c.id}" data-i="${i}">Make captain</button></div></div>`).join("") || '<p class="small dim" style="margin:0 0 4px">None yet.</p>'}
    ${L.length < 4 ? `<div class="row" style="margin-top:4px"><button class="chip" data-a="capraise" data-id="${c.id}" data-lt="1">Add a lieutenant</button></div>` : ""}`;
const capDetails = (s, c, k) => { const first = n => esc(n.replace(/^(Ser|Dame) /, "").split(" ")[0]), L = c.lts || [];
  const hurt = k.held && BL.heldBy ? `<p class="small" style="margin:2px 0;color:var(--bad)">${esc(BL.heldBy(s, k))}.</p>` : BL.hurt && BL.hurt(s, k) ? `<p class="small" style="margin:2px 0;color:var(--bad)">Wounded, back in ${k.hurt - s.turn} season${k.hurt - s.turn === 1 ? "" : "s"}.</p>` : "";
  const lab = c.band && c.lead ? "Commander" : k.acting ? "Lieutenant, standing in" : "Captain";
  return `<div class="olab">${lab}</div><div class="pcard cap"><div class="orow"><b>${esc(k.name)}</b><span class="pill">cmd ${BL.cmdOf ? BL.cmdOf(k) : k.skill || 1}</span></div>
    <p class="small muted" style="margin:2px 0 4px">${k.age || "?"} · ${BL.buildText ? esc(BL.buildText(k)) + " · " : ""}Sword ${R[k.sword || 0]} · ${esc(BL.bondTier(k.bond || 0))} (${Math.round(k.bond || 0)}) · ${k.battles || 0} battle${k.battles === 1 ? "" : "s"}</p>${hurt}
    ${(k.known || []).map(tr => `<p class="small" style="margin:2px 0"><b>${esc(C.CAPTAIN_TRAITS[tr].name)}</b> <span class="muted">${esc(C.CAPTAIN_TRAITS[tr].desc)}</span></p>`).join("")}${(k.traits || []).length > (k.known || []).length ? `<p class="small dim" style="margin:2px 0">There's something about ${first(k.name)} you haven't worked out yet.</p>` : ""}
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${dubChip(s, "cap:" + c.id, k, 1)}<button class="chip" data-a="capopen" data-id="${c.id}">Replace</button><button class="chip" data-a="capdismiss" data-id="${c.id}">Back to the ranks</button></div></div>
    ${k.acting ? "" : ltBlock(s, c, L)}`; };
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
// v1.7.7 (Renzio): one compact line per kind with the full count (mid-season halves shown as one), details behind a tap
const kindKey = c => [c.type, c.house ? 1 : 0, c.band || "", c.levy ? 1 : 0, c.offer ? 1 : 0].join("|");
function kindGroups(L) { const G = []; for (const c of L) { if (!(c.men > 0) && L.length > 1) continue; const k = kindKey(c); let g = G.find(x => x.k === k); if (!g) G.push(g = { k, cos: [] }); g.cos.push(c); } return G; }
function coRowsIn(s, L, away) {
  return kindGroups(L).map(g => { const A = g.cos.slice().sort((a, b) => (a.splitOff ? 1 : 0) - (b.splitOff ? 1 : 0)), m = A[0], men = A.reduce((a, c) => a + c.men, 0);
    const caps = A.map(c => c.captain).filter(Boolean), own = BL.ownCo && BL.ownCo(m), lead = caps.length ? `${esc(shortK(caps[0].name))}, ${caps[0].acting ? "lieutenant" : "captain"} · cmd ${BL.cmdOf(caps[0])}${BL.hurt && BL.hurt(s, caps[0]) ? ' <span style="color:var(--bad)">wounded</span>' : ""}` : BL.beastCo && BL.beastCo(m) ? (S.wolf && S.wolf.alive ? `led by ${esc(S.wolf.name)}` : "") : (own ? '<span style="color:#d8ac3c">no captain</span>' : "");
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
/* v1.5.2 (Renzio): the barracks, and the mix they train: spears, archers, horse */
const barMixLab = m => `Spears ${m.infantry}% · archers ${m.archers}% · horse ${m.cavalry}%`;
const barLine = K => K.next ? `Trains ${fmt(K.next)} levies next season · ${fmt(K.cost)} gold` : K.room ? "No levies to spare this season." : "Idle: your household is full.";
// v1.7.3 (Renzio): healers' tents, like Rise of Kingdoms' hospital
function tentsCard(s) {
  if (s.title < 1) return "";
  const cap = BL.tentCap(s), used = BL.tentsUsed(s), k = BL.healCost(s), up = BL.tentsUpCost(s);
  return `<div class="card"><h2>Healers' tents <span class="pill${used ? " good" : ""}">${fmt(used)} / ${fmt(cap)}</span> ${ibtn("tenthelp")}</h2>${itxt("tenthelp", "Four in ten of your fallen are only wounded. They lie here if there's room; the rest die. At season's end the healers send back everyone you can pay for (half a gold and half a measure of food a man). Those you can't pay for wait; after two seasons they're lost. Levies go home to heal.")}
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
    <p class="tiny dim" style="margin:4px 0 0">Household ${fmt(BL.householdMen(s))} of ${fmt(BL.householdCap(s))}.</p></div>`;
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
  let h = `<div class="card"><h2>Your forces</h2><dl class="kv"><dt>Men</dt><dd>${fmt(men)}</dd><dt>Wages</dt><dd>${fmt(Math.round(BL.wages(s)))} gold a season</dd><dt>Food</dt><dd>${fmt(BL.foodNeed(s))} a season (${BL.foodSeasons(s)} season${BL.foodSeasons(s) === 1 ? "" : "s"} in store)</dd>${s.title >= 4 ? `<dt>Banners</dt><dd>${fmt(BL.musterTotal(s))} would answer</dd>` : ""}${s.title >= 4 && BL.householdCap ? `<dt>Household</dt><dd>${fmt(BL.householdMen(s))} of ${fmt(BL.householdCap(s))} your lands can keep${BL.holdHousehold ? ` <span class="tiny dim">(title ${fmt(C.HOUSEHOLD_CAP[Math.min(6, s.title)] || 0)}${BL.direct(s).map(id => ` + ${esc(HNm(id))} ${fmt(BL.holdHousehold(id))}`).join("")})</span>` : ""}</dd>` : ""}<dt>Battles</dt><dd>${s.wins} won, ${s.losses} lost</dd></dl>
    ${s.title >= 1 ? `<div class="row"><button class="btn" data-a="sheet" data-s="recruit"><b>Recruit</b></button><button class="btn" data-a="sheet" data-s="orders"><b>Standing orders</b></button></div>` : `<p class="small muted">You have no company yet. Earn 5 renown and 15 gold, then found one.</p>`}</div>`;
  if (s.companies.length) {
    const mix = ["infantry", "archers", "cavalry"].map(t => [t, s.companies.filter(c => c.type === t).reduce((a, c) => a + c.men, 0)]).filter(x => x[1] > 0);
    B.cos += `<div class="card">${oneCo(s) ? `<h2>${esc(s.company.name)}</h2><p class="small muted" style="margin:0 0 6px">${mix.map(([t, n]) => `${fmt(n)} ${esc(C.UNITS[t].plural.toLowerCase())}`).join(" · ")}. One company, yours; each kind fights as its own block.</p>` : `<h2>Companies and captains ${ibtn("rolehelp")}</h2>${itxt("rolehelp", "Each kind has its job. Spearmen hold a cavalry charge: +25% against horse in the opening and the clash. Archers loose a free volley before the lines meet, but falter with no line in front of them. Cavalry run down the beaten: more of the enemy die in a rout. Free companies come under their own banner and captain; their wages are paid up front for the whole contract.")}`}${coGroups(s, away)}
      ${s.realm.standouts.length ? fold("standouts", `Veterans who stood out <span class="pill">${s.realm.standouts.length}</span>`, s.realm.standouts.map(v => `<p class="small" style="margin:4px 0"><b>${esc(v.name)}</b> ${dubChip(s, "vet:" + v.id, v, true)} <span class="muted">command ${v.skill}${v.back ? `, back in the ranks of your ${esc(v.back.toLowerCase())}` : v.from ? `, noticed at ${esc(v.from)}` : ""}. Make them a captain or lieutenant from any kind's pop-up, or a castellan.</span></p>`).join("")) : ""}</div>`;
  }
  if (s.title >= 4) {
    const D = BL.direct(s);
    B.gar += `<div class="card"><h2>Garrisons and castellans ${ibtn("i-garrisonsand2")}</h2>${itxt("i-garrisonsand2", `Holdings you rule directly. Garrison men cost 2 gold to raise and 0.6 a season. A siege lasts longer with more men and a better castellan.`)}${D.length ? "" : `<p class="small muted" style="margin:6px 0 0">You rule no holding directly right now.</p>`}${D.map(id => { const r = s.realm.hold[id], c = r.cast;
      return `<div class="co"><div class="top"><b>${esc(HNm(id))}</b>${BL.seatOf && BL.seatOf(s) === id ? ' <span class="pill gold">Your seat</span>' : ""}<span class="small muted">holds ~${BL.holdout(s, id)} seasons</span></div>${BL.seatOf && BL.seatOf(s) !== id ? `<button class="chip" data-a="moveseat" data-id="${id}" style="margin:4px 0">Make it your seat</button>` : ""}
      <div class="small muted">${fmt(r.gar)} men · ${c ? `${esc(c.name)} (command ${c.skill})` : "no castellan"}</div>${srcLine(s, id)}
      <div class="row" style="margin-top:4px"><button class="btn center" data-a="gar" data-id="${id}" data-d="-50" ${r.gar > 0 ? "" : "disabled"}><b>−50</b></button><button class="btn center" data-a="gar" data-id="${id}" data-d="50"><b>+50</b><span>100 gold</span></button><button class="btn center" data-a="castopen" data-id="${id}"><b>Castellan</b></button><button class="btn center" data-a="buildopen" data-id="${id}"><b>Build</b><span>${BL.slotsUsed(s, id)}/${C.BUILD_SLOTS[C.HOLDINGS[id].kind]}</span></button>${BL.grantables && BL.grantables(s).includes(id) ? `<button class="btn center" data-a="grantopen" data-id="${id}"><b>Grant</b><span>Make a lord</span></button>` : ""}</div></div>`; }).join("")}${D.length ? `<p class="tiny dim" style="margin:6px 0 0">Buildings cost ${fmt(BL.upkeep(s))} gold a season in upkeep.</p>` : ""}</div>`;
  }
  B.cos += squiresCard(s);
  if (s.origin) {
    B.hollow += unburiedCard(s);
  }
  h += barracksCard(s) + tentsCard(s) + menCard(s) + musterCard(s);   // v1.5.1 (Renzio): levies are the last resort, so they sit at the bottom
  return sections(s, "army", [["forces", "Forces", h], ["cos", "Companies", B.cos], ["gar", "Garrisons", B.gar], ["hollow", "The Unburied", B.hollow]]);
}
/* v0.7.0: the Unburied, your army of the dead: ranks, the marshal, patrols in the deep Hollow */
function wolfCard(s) {
  const w = BL.wolf(s); if (!w) return "";
  const T = BL.tameOf(s);
  if (!w.alive) return `<div class="card"><h2>${esc(w.name)}</h2><p class="small muted" style="margin:0">Your ${esc(T.one)}. Gone now, but the ${esc(T.pack.toLowerCase())} remembers.</p></div>`;
  const age = Math.floor((s.turn - w.born) / 4), pack = s.companies.find(c => c.type === T.unit), yrs = T.grow / 4;
  const ren = V.beastRen ? `<div class="row" style="gap:6px;margin-top:8px"><input type="text" id="beastrename" maxlength="24" placeholder="${esc(w.name)}" autocomplete="off" autocapitalize="words" spellcheck="false" style="flex:1"><button class="btn center" data-a="beastname" style="flex:0 0 auto;width:auto"><b>Save</b></button></div>` : "";
  return `<div class="card"><h2 style="display:flex;align-items:center;gap:8px">${esc(w.name)} <span class="pill">${BL.wolfGrown(s) ? "Grown" : cap1(T.young === "egg" ? "hatchling" : T.young)}</span><button class="chip" data-a="beastren" style="margin-left:auto;font:500 13px Inter,system-ui,sans-serif;color:var(--soft)">${V.beastRen ? "Cancel" : "Rename"}</button></h2><p class="small muted" style="margin:0">Your ${esc(T.one)}, ${age ? `${age} year${age === 1 ? "" : "s"} old` : "a few months old"}. ${BL.wolfGrown(s) ? `${cap1(T.size)}; goes everywhere you go and ${esc(T.what)} in a fight (+${T.pow} sword power).` : `Grown in ${yrs === Math.round(yrs) ? yrs : yrs.toFixed(1)} years. Then it fights beside you.`}${pack ? ` ${esc(pack.name)}: ${fmt(pack.men)} ${esc(C.UNITS[T.unit].plural)}.` : BL.wolfGrown(s) && s.title < 4 ? ` With lands of your own, more ${esc(C.UNITS[T.unit].plural)} would gather around it.` : ""}</p>${ren}</div>`;
}
function squiresCard(s) {
  if (!BL.squires || (s.title < 4 && !(BL.isKnight(s) || BL.squires(s).length))) return ""; const Q = BL.squires(s);
  const tutors = [["you", "You"]].concat((s.court ? s.court.wall : []).map(w => [String(w.id), w.name.replace(/,.*$/, "")]));
  return `<div class="card"><h2>Squires <span class="pill">${Q.length} of ${BL.squireCap(s)}</span> ${ibtn("sqhelp")}</h2>${itxt("sqhelp", "Lords' children and promising commoners ask to squire in your hall, around 10 to 12 years old. Put each with a knight of your Pillars, or yourself: they learn that knight's sword, and their ways, good or bad. They're knighted at 16, or earlier after a proven deed in battle. A seat among the Pillars needs 15 at least, and under 18 only with a deed. A great house's child raised here will remember it when they rule.")}
    ${Q.map(q => { const t = BL.sqTutor(s, q); return `<div class="co"><div class="top"><b>${esc(q.name)}</b><span class="pill">${BL.sqAge(s, q)} · Sword ${C.RANKS[Math.floor(q.rank)]}</span></div><p class="small muted" style="margin:2px 0 4px">${q.hurt > s.turn ? `<span class="bad">Healing.</span> ` : ""}Bond ${q.bond || 0}.${q.rides ? " Rides with you." : ""} ${q.from.startsWith("house:") ? `Of House ${esc(C.HOUSES[q.from.slice(6)].name)}.` : q.from.startsWith("lord:") ? `A sworn lord's child.` : "A commoner."} ${t ? `Squires for ${t.you ? "you" : esc(t.name)}.` : "No knight yet: they learn slowly."}${q.habits.length ? ` Picking up: ${q.habits.map(h => esc((C.CONSCIENCE[h] || C.FLAWS[h] || { name: h }).name.toLowerCase())).join(", ")}.` : ""}${q.deed ? " Proven in battle." : ""}</p>
      </div>`; }).join("") || '<p class="small dim" style="margin:0">None yet. Offers come in the spring.</p>'}${Q.length ? `<button class="btn center" data-a="sheet" data-s="squires" style="margin-top:6px"><b>Squire actions</b></button>` : ""}</div>`;
}
// v1.8.1: death knights pop-up: the list, or one knight's card
const dkCard = (s, n, i, M) => { const H = BL.ub(s); return `<div class="pcard"><div class="orow"><b>${esc(n)}</b><span class="pill ${n === M ? "gold" : "hollow"}">${n === M ? "Marshal" : esc(BL.ubTitle(H.dkXp[i] || 0))}</span></div><p class="small muted" style="margin:2px 0 6px">Death knight · ${esc(BL.ubTitle(H.dkXp[i] || 0))} · ${H.dkXp[i] || 0} battle${H.dkXp[i] === 1 ? "" : "s"}${C.UB_RANKS[BL.ubRank(H.dkXp[i] || 0) + 1] ? ` · ${C.UB_RANKS[BL.ubRank(H.dkXp[i] || 0) + 1][1]} at ${C.UB_RANKS[BL.ubRank(H.dkXp[i] || 0) + 1][0]}` : ""}<br>Leading the dead: ${esc(C.DK_LEAD[BL.ubRank(H.dkXp[i] || 0)].text)}</p>${V.dkRen === i ? `<div class="row" style="gap:6px;margin-bottom:6px"><input type="text" id="dkname" maxlength="32" value="${esc(n)}" style="flex:1"><button class="btn center" data-a="dkname" data-i="${i}"><b>Save</b></button></div>` : `<button class="chip" data-a="dkren" data-i="${i}" style="margin-bottom:6px">Rename</button>`}${n === M ? "" : `<button class="btn center" data-a="marshal" data-n="${esc(n)}"><b>Name ${esc(n.replace(/^(Ser|Lady|Lord) /, "").split(/[ ,]/)[0])} marshal</b></button>`}</div>`; };
function dksSheet(s) {
  const H = BL.ub(s); BL.syncDK(s); const M = BL.marshal(s), i = V.dkSel;
  if (i != null && H.dkNames[i] != null) return `<h2>${i === H.dkNames.indexOf(M) ? "Marshal" : "Death knight"}</h2>${dkCard(s, H.dkNames[i], i, M)}<button class="btn center" data-a="dksel" data-i="" style="margin-top:6px"><b>← All death knights</b></button>`;
  return `<h2>Death knights</h2><p class="small muted" style="margin:0 0 8px">Tap a name. Free: nothing here uses an action.</p>` + H.dkNames.map((n, k) => `<button class="pcard prow" data-a="dksel" data-i="${k}"><span><b>${esc(n)}</b> <span class="small dim">${esc(BL.ubTitle(H.dkXp[k] || 0))} · ${H.dkXp[k] || 0} battle${H.dkXp[k] === 1 ? "" : "s"}</span>${n === M ? `<br><span class="small" style="color:#b9a8ff">Marshal</span>` : ""}</span><span class="dim">›</span></button>`).join("");
}
// v1.8.0 (Renzio): captains and lieutenants in their own pop-up, each on a card; knighting, promoting and relieving cost no action
function officersSheet(s) {
  const O = s.companies.filter(c => BL.ownCo && BL.ownCo(c) && c.men > 0), G = kindGroups(O).filter(g => !V.offK || g.k === V.offK);
  const one = g => { const A = g.cos.slice().sort((a, b) => (a.splitOff ? 1 : 0) - (b.splitOff ? 1 : 0)), m = A[0];
    return `<div class="lt-sec">${esc(kindName(m))} <span class="dim">${fmt(A.reduce((a, c) => a + c.men, 0))}</span></div>` + (A.some(c => c.captain) ? A.filter(c => c.captain).map(c => capDetails(s, c, c.captain)).join("") : capCtl(s, A.find(c => !c.splitOff) || m)); };
  // v1.8.34: one kind at a time (tabs), unless you opened it from a kind
  return `<h2>Officers</h2><p class="small muted" style="margin:0 0 6px">Free: none of this uses an action.</p>` + ((V.offK ? G.map(one).join("") : ptabs("off", G.map(g => [g.k, cap1(kindName(g.cos[0]).replace(/^(Household|Sellsword|Levy) /, "")), one(g), null]))) || '<p class="small dim">No companies of your own yet.</p>')
    + (V.offK ? `<button class="btn center" data-a="offopen" data-k="" style="margin-top:10px"><b>All officers</b></button>` : "");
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
      <p class="small muted" style="margin:2px 0 6px">${q.hurt > s.turn ? `<span class="bad">Healing.</span> ` : ""}Bond ${q.bond || 0}. Taught by ${t ? (t.you ? "you" : esc(t.name)) : "no one"}.</p>
      <div class="row"><button class="btn center" data-a="sqspar" data-id="${q.id}" ${why ? "disabled" : ""}><b>Spar</b><span>${esc(why || "1 action. Skill and bond up, sword xp for you.")}</span></button>
      <button class="btn center" data-a="sqride" data-id="${q.id}" ${!q.rides && young ? "disabled" : ""}><b>${q.rides ? "Leave at home" : "Ride with me"}</b><span>${q.rides ? "They ride to your battles now." : young ? "12 at least." : "Learn faster in battle, may earn a deed, may be hurt."}</span></button></div>
      ${M ? `<div class="tiledet"><p class="small" style="margin:0">Send ${esc(q.name)} to ${esc((tutors.find(x => x[0] === M.k) || [0, "?"])[1])}? You can only change a squire's teacher once a year.</p><div class="row"><button class="btn primary center" data-a="sqmove" data-id="${q.id}" data-k="${esc(M.k)}"><b>Confirm</b></button><button class="btn center" data-a="sqmovepick" data-id=""><b>Cancel</b></button></div></div>`
      : q.knight == null ? `<p class="small" style="margin:6px 0 2px">Choose a teacher</p><div class="row">${opts.map(([id, n]) => `<button class="chip" data-a="sqmovepick" data-id="${q.id}" data-k="${id}">${esc(n)}</button>`).join("")}</div>` : opts.length ? fold(`sqmv-${q.id}`, `<span class="small">Change teacher</span>`, mv ? `<p class="small dim" style="margin:4px 0">${esc(mv)}</p>` : `<div class="row">${opts.map(([id, n]) => `<button class="chip" data-a="sqmovepick" data-id="${q.id}" data-k="${id}">${esc(n)}</button>`).join("")}</div>`) : ""}</div>`; }).join("");
}
function unburiedCard(s) {
  const H = BL.ub(s); BL.syncDK(s); const M = BL.marshal(s);
  const ix = H.dkNames.indexOf(M), nk = H.dkNames.length;
  // v1.8.1 (Renzio): same pattern as captains: a Marshal row and a Death knights row, each opens a pop-up
  const knights = nk ? `<button class="orowbtn omar" data-a="dksopen" data-i="${ix}"><span class="grow"><span class="olab" style="margin:0 0 2px">Marshal</span>${M ? `<b>${esc(M)}</b> <span class="small dim">${esc(BL.ubTitle(H.dkXp[ix] || 0))}</span>` : '<span class="dim">None yet: name one</span>'}</span><span class="dim">›</span></button>
    <button class="orowbtn odk" data-a="dksopen" data-i=""><span class="grow"><span class="olab" style="margin:0 0 2px">Death knights · ${nk}</span>${esc(H.dkNames.map(n => n.replace(/^(Ser|Dame|Lady|Lord) /, "").split(/[ ,]/)[0]).join(", "))}</span><span class="dim">›</span></button>` : "";
  return `<div class="card" style="border-color:#4b4285"><h2>${esc(cap1(C.ARMY_NAME))} <span class="pill hollow">${fmt(BL.hollowUsed(s))} / ${fmt(BL.dominion(s))}</span> ${ibtn("ubhelp")}</h2>${itxt("ubhelp", "Your dead rest in the Hollow until you summon them. Only you know it exists. Anyone with a soul can be raised; dead that are destroyed are gone for good. Death knights earn ranks in battle (Bound Blade at 3, Grave Captain at 8), and each rank makes the host stronger; the marshal adds a tenth more when they come. From a field of dead you can also bind whole companies: bone archers (D rank), grave riders (C), a bone giant (B); a champion as a wight (C), who drives the lesser dead; and your own fallen as revenants (C).")}
    <dl class="kv">${Object.keys(C.HOLLOW).map(k => { const a = k === "skeleton" ? H.armSk : k === "ghoul" ? H.armGh : 0; return `<dt>${C.HOLLOW[k].name}</dt><dd>${fmt(s.hollow[k] || 0)}${a ? ` <span class="dim">(${fmt(Math.min(a, s.hollow[k] || 0))} in mail)</span>` : ""}</dd>`; }).join("")}${s.hollow.creatures.map(c => { const K = C.CREATURES[c.key]; return `<dt>${K.dead ? esc(K.sov ? "Sovereign" : c.key === "fallenlegend" ? "Fallen legend" : c.key === "revenant" ? "Revenant" : c.key === "wight" ? "Wight" : c.key === "bonegiant" ? "Bone giant" : K.name) : "Beast"}</dt><dd>${esc(c.name)}${K.dead ? ` <span class="dim">· ${Math.round(BL.crePow ? BL.crePow(c) : K.power)} strength</span>` : ""}</dd>`; }).join("")}</dl>${knights}${sovBlock(s)}</div>
    <div class="card"><h2>Patrols in the deep Hollow ${ibtn("patrolhelp")}</h2>${itxt("patrolhelp", "Skeletons you post down in the deep Hollow keep watch there. Now and then they bring back lost souls, grave goods, the old smiths' marks, or warnings of what's gathering in the north. Sometimes something down there takes a few. More of them, and a marshal, means more finds. They can't carry starfall iron: it burns the dead.")}
      <p class="small" style="margin:0 0 6px">${fmt(H.patrol)} on patrol</p><div class="row"><button class="btn center" data-a="patrol" data-n="-25" ${H.patrol ? "" : "disabled"}><b>−25</b></button><button class="btn center" data-a="patrol" data-n="25" ${(H.skeleton || 0) >= 1 ? "" : "disabled"}><b>+25</b><span>skeletons</span></button></div></div>`;
}
// v1.8.13 (Renzio): the Hollow sovereigns, one card each: rank, loyalty, what they do
// v1.8.14: fallen legends (your great dead), the same shape as the sovereigns
function flBlock(s) {
  const L = BL.fallenLegends ? BL.fallenLegends(s) : []; if (!L.length) return "";
  return `<div class="olab" style="margin-top:10px">Fallen legends · ${L.length}</div>` + L.map((c, i) => { const K = C.FL_KINDS[c.fl.kind], r = BL.flRank(c), nx = C.SOV_RANKS[r + 1];
    return fold("fl-" + i, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(c.name)}</b> <span class="small dim">${esc(BL.flRankName(c))}</span>${bar(c.fl.loyal, 100, c.fl.loyal < 25 ? "#b0574f" : "#8f84d8")}</span><span class="pill hollow">${Math.round(c.pw)}</span></span>`,
      `<dl class="kv"><dt>Was</dt><dd>${esc(c.was || "")}</dd><dt>Rank</dt><dd>${esc(BL.flRankName(c))}${nx ? ` · ${c.fl.xp}/${nx[0]} battles to ${esc(nx[1])}` : ""}</dd><dt>Loyalty</dt><dd>${Math.round(c.fl.loyal)}${c.fl.loyal < 25 ? " · sulking: won't come when you call" : ""}</dd></dl>
      <p class="small" style="margin:3px 0"><b>${esc(K.name)}</b> <span class="muted">${esc(K.text)}</span></p>
      ${c.fl.loyal < 60 ? `<button class="btn" data-a="flmend" data-n="${esc(c.name)}" ${s.hero.mana >= 20 ? "" : "disabled"}><b>Sit with ${esc(c.name.replace(/^(Ser|Dame|Lord|Lady) /, "").split(" ")[0])}</b><span>20 mana. +20 loyalty. Free: doesn't use your season.</span></button>` : ""}`, "row-fold"); }).join("");
}
function sovBlock(s) {
  if (!BL.sovOwned) return flBlock(s); const own = BL.sovOwned(s); if (!own.length) return flBlock(s);
  return `<div class="olab" style="margin-top:10px">Sovereigns · ${own.length}</div>` + own.map(id => { const S = C.SOVS[id], st = BL.sovSt(s, id), r = BL.sovRank(s, id), nx = C.SOV_RANKS[r + 1];
    return fold("sov-" + id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(BL.sovName(s, id))}</b> <span class="small dim">${esc(BL.sovRankName(s, id))}</span>${bar(st.loyal, 100, st.loyal < 25 ? "#b0574f" : "#8f84d8")}</span><span class="pill hollow">${Math.round(S.power * (1 + 0.25 * r))}</span></span>`,
      `<dl class="kv"><dt>Rank</dt><dd>${esc(BL.sovRankName(s, id))}${nx ? ` · ${st.xp || 0}/${nx[0]} battles to ${esc(nx[1])}` : ""}</dd><dt>Loyalty</dt><dd>${Math.round(st.loyal)}${st.loyal < 25 ? " · sulking: won't come when you call" : ""}</dd></dl>
      <p class="small" style="margin:3px 0"><b>Always</b> <span class="muted">${esc(S.always)}</span></p><p class="small" style="margin:3px 0"><b>In battle</b> <span class="muted">${esc(S.battle)}</span></p><p class="small" style="margin:3px 0"><b>For you</b> <span class="muted">${esc(S.world)}</span></p><p class="small" style="margin:3px 0"><b>Top rank</b> <span class="muted">${esc(S.top)}</span></p>
      ${st.loyal < 60 ? `<button class="btn" data-a="sovmend" data-id="${id}" ${s.hero.mana >= 20 ? "" : "disabled"}><b>Sit with ${esc(BL.sovName(s, id).replace(/^the /, ""))}</b><span>20 mana. +20 loyalty. Free: doesn't use your season.</span></button>` : ""}`, "row-fold"); }).join("") + flBlock(s);
}
function lordCard(s, id) {
  const r = s.realm.hold[id], L = r.lord, onCamp = BL.inField(s, id);
  return fold("lord-" + id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(L.name)}</b> <span class="small muted">${esc(HNm(id))}</span>${opBar(L.op)}</span><span class="pill" style="color:${opColor(L.op)}">${BL.opTier(L.op)}</span></span>`,
    `<dl class="kv"><dt>Holding</dt><dd>${esc(HNm(id))} (${esc(C.KIND_NAMES[C.HOLDINGS[id].kind].toLowerCase())})</dd><dt>Levies</dt><dd>${fmt(r.levy)} of ${fmt(C.HOLDINGS[id].levy)}</dd><dt>Opinion of you</dt><dd>${Math.round(L.op)}</dd><dt>Generalship</dt><dd>${L.gen}</dd>${r.trouble ? `<dt>Trouble</dt><dd>${esc(C.TROUBLES[r.trouble.kind].name)}</dd>` : ""}</dl>
    ${L.traits.map(t => `<p class="small" style="margin:3px 0"><b>${esc(C.LORD_TRAITS[t].name)}</b> <span class="muted">${esc(C.LORD_TRAITS[t].desc)}</span></p>`).join("")}
    <p class="tiny dim" style="margin:4px 0">Opinion decides their levies ${ibtn("lordhelp")}</p>${itxt("lordhelp", "Loyal (60+) bring everything when you call the banners; lukewarm send half; resentful want paying; hostile refuse, and can rebel. Low-opinion lords may turn on you in battle.")}
    <div class="row"><button class="btn" data-a="unseatopen" data-id="${id}"><b>Unseat or trade seats</b><span>${BL.unseatCauses && BL.unseatCauses(s, id).length ? "You have cause" : "No cause yet"}</span></button></div>
    <div class="row"><button class="btn" data-a="gift" data-id="${id}" ${L.gift === s.turn ? "disabled" : ""}><b>Send a gift</b><span>${fmt(BL.giftCost(s, id))} gold</span></button><button class="btn" data-a="sendopen" data-lord="${id}" ${onCamp ? "disabled" : ""}><b>${onCamp ? "In the field" : "Send on campaign"}</b></button></div>
    ${s.court ? (() => { const pv = C.HOLDINGS[id].prov, w = BL.wardenOf(s, pv); return w === id ? `<div class="row"><button class="btn" data-a="unwarden" data-p="${pv}"><b>Warden of ${esc(C.PROVINCES[pv].name)}</b><span>Strip the title. Every lord takes note.</span></button></div>` : `<div class="row"><button class="btn" data-a="warden" data-id="${id}"><b>Make Warden of ${esc(C.PROVINCES[pv].name)}</b><span>+20 opinion. ${w ? "The current warden will resent it." : "Deals with trouble in the province."}</span></button></div>`; })() : ""}`, "row-fold");
}
/* v0.6.6: sections inside a tab. One part at a time, picked from a row of pills. */
function sections(s, tab, list) {
  const L = list.filter(x => x[2] && x[2].trim()); if (L.length <= 1) return L.map(x => x[2]).join("");
  V.sec = V.sec || {}; let cur = V.sec[tab]; if (!L.some(x => x[0] === cur)) cur = L[0][0];
  return `<div class="secs" role="tablist">${L.map(([k, n]) => `<button data-a="sec" data-t="${tab}" data-v="${k}" role="tab" class="${k === cur ? "on" : ""}">${esc(n)}</button>`).join("")}</div>${L.find(x => x[0] === cur)[2]}`;
}
function tabCourt(s) {
  const c = s.companion, R = s.realm;
  const B = { council: "", lords: "", family: "", shadows: "", wall: "", crown: "", circle: "" };
  if (s.title >= 4) {
    const L = R.liege;
    B.crown += `<div class="card"><h2>Fealty</h2><p class="small muted" style="margin:0">${L ? `You are sworn to House ${esc(C.HOUSES[L].name)} (${esc(C.HOUSES[L].head)}). They expect men when they go to war, and they'll protect what's theirs. Attacking their lords breaks the oath.` : "You are sworn to no one. Nobody protects you, and nobody calls on you."}</p>${L ? `<button class="btn" data-a="renounce"><b>Renounce your oath</b><span>House ${esc(C.HOUSES[L].name)} will take it badly.</span></button>` : ""}</div>`;
    B.lords += lordsCard(s); B.council += councilCard(s); B.family += marriageCard(s) + familyCard(s); B.shadows += heldCard(s) + agentsCard(s) + ledgerCard(s) + prisonersCard(s) + witchCard(s); B.wall += wallCard(s);
    B.crown = throneCard(s) + B.crown + lawsCard(s);
    const sw = BL.sworn(s);
    B.lords += `<div class="card"><h2>Sworn lords <span class="pill">${sw.length}</span></h2>${sw.length ? (() => { const L = sw.slice().sort((a, b) => R.hold[b].levy - R.hold[a].levy), worry = L.filter(id => R.hold[id].lord.op < 40), top = L.filter((id, i) => i < 6 || worry.includes(id)), more = L.filter(id => !top.includes(id));
      // v1.6.0: a long list folds; the strongest six and anyone unhappy or asking stay in view
      return top.map(id => lordCard(s, id)).join("") + (more.length ? fold("morelords", `${more.length} more lords`, more.map(id => lordCard(s, id)).join("")) : ""); })() : `<p class="small muted" style="margin:0">No lords are sworn to you yet. Take a holding and accept its lord's oath, or turn a lord with gold or fear.</p>`}</div>`;
  }
  B.circle += c ? `<div class="card"><h2>${esc(c.name)}</h2><p class="small muted" style="margin:0 0 8px">${esc(c.role)}${c.alive ? "" : " (gone)"}</p>${c.alive ? `<div class="barrow"><span>Bond</span><b>${Math.round(c.bond)} / 100</b></div>${bar(c.bond, 100, "#d8ac3c")}<p class="small muted" style="margin:8px 0 0">The one person who knows what you are. Seeking lore together deepens the bond; a strong bond speeds your lore.${s.title >= 4 ? " Seat them on your council under a cover post and they teach you in secret: faster necromancy, more lore, and suspicion that fades faster." : " Once you hold land they can sit on your council under a cover post."}</p>` : ""}</div>` : `<div class="card"><p class="muted">You walk alone, for now.</p></div>`;
  if (BL.nightOpen(s)) { const N = s.night; B.circle += `<div class="card night"><h2>${esc(N.name.replace(/^./, x => x.toUpperCase()))}</h2><p class="small muted" style="margin:0">Your second life. ${N.deeds} night${N.deeds === 1 ? "" : "s"} ridden. ${esc(BL.creedLine(N.creed))} Your day is your alibi: being seen with your men or at court covers you well; nights alone don't.</p></div>`; }
  if (s.crown) { const op = BL.churchOp(s); B.crown += `<div class="card"><h2>The Church <span class="pill" style="color:${opColor(op + 50)}">${op}</span></h2><p class="small muted" style="margin:0 0 6px">${esc(C.CHURCH.head)} at ${esc(C.CHURCH.seat)}. ${s.crown.revealed ? "The Church has called a holy war against you." : "The Church crowns kings, hunts witches, and watches you. The common folk think the burnings are for heresy; only an inner circle of priests knows the dead can truly walk. It won't crown anyone it distrusts (below 0), or anyone the realm whispers about. Suspicion, infamy and banning witch trials sour it; gifts sweeten it."}</p>${s.crown.revealed ? "" : `<div class="row"><button class="btn" data-a="tithe" data-n="50" ${s.gold >= 50 ? "" : "disabled"}><b>Give 50 gold</b></button><button class="btn" data-a="tithe" data-n="250" ${s.gold >= 250 ? "" : "disabled"}><b>Give 250 gold</b></button></div>`}</div>`; }
  if (s.title < 4) B.wall += `<div class="card"><h2>The Pillars</h2><p class="small muted" style="margin:0">The finest swords in the realm, sworn for life. When you hold land you'll choose your first three, and your council.</p></div>`;
  if (s.title < 4) B.family += familyCard(s);
  B.shadows += advCard(s);
  if (s.house) B.circle += `<div class="card"><h2>House ${esc(s.house.name)}</h2><div class="banner-preview">${bannerSVG(s.house.sigil, 96)}</div><p style="text-align:center;font-family:var(--head);margin:4px 0 0">"${esc(s.house.words)}"</p></div>`;
  else if (s.company) B.circle += `<div class="card"><h2>${esc(s.company.name)}</h2><div class="banner-preview">${bannerSVG(s.company.banner, 96)}</div><p class="small muted" style="text-align:center;margin:0">When you become a lord, this banner can become your house sigil.</p></div>`;
  return sections(s, "court", [["council", "Council", B.council], ["lords", "Lords", B.lords], ["family", "Family", B.family], ["shadows", "Shadows", B.shadows], ["wall", "Pillars", B.wall], ["crown", "Crown", B.crown], ["circle", "Yours", B.circle]]);
}
/* ---------- v0.3a: the court ---------- */
const traitPills = (list, T) => list.map(t => `<span class="pill" title="${esc(T[t].desc)}">${esc(T[t].name)}</span>`).join(" ");
function asksCard(s) {
  const K = s.court; if (!K || !K.asks.length) return "";
  return `<div class="card" style="border-color:#6d5a2a"><h2>Your council asks <span class="pill">${K.asks.length}</span></h2>${K.asks.map(a => { const L0 = a.kind === "plot" && s.realm && s.realm.hold[a.key] && s.realm.hold[a.key].lord, ot = t => L0 && L0.sex === "f" ? t.replace(/\bhim\b/g, "her") : t;   // v1.8.35: asks saved before the fix said "him" for a lady
    return `<div class="co"><div class="top"><b>${esc(a.title)}</b><span class="pill">${esc(BL.seatName(s, a.seat))}</span></div><p class="small muted" style="margin:2px 0 6px">${esc(a.text)} <span class="dim">${esc(cap1(String(a.who || "")))} would say: ${esc(ot((a.opts.find(o => o[0] === a.def) || a.opts[0])[1]).toLowerCase())}.</span></p><div class="row">${a.opts.map(o => `<button class="btn center" data-a="askans" data-id="${a.id}" data-k="${o[0]}"><b>${esc(ot(o[1]))}</b></button>`).join("")}</div></div>`; }).join("")}<p class="tiny dim" style="margin:6px 0 0">Unanswered asks lapse after two seasons. Trust a seat more in the Court tab and it acts alone.</p></div>`;
}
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
function councilTable(s) {
  const K = s.court, seats = BL.seatsFor(s), cx = 170, cy = 148;
  // v0.6.6: the First Pillar and the Lord Commander of the Lantern Watch sit at a King's table too
  const extra = [];
  if (s.title >= 6) { const kp = K.wall.find(w => w.keeper); extra.push({ k: "keeper", lab: "1st Pillar", p: kp, op: kp ? Math.min(100, kp.bond + 25) : 0, a: `data-a="sec" data-t="court" data-v="wall"` }); }
  const WT = BL.watch && BL.watch(s); if (WT) extra.push({ k: "watch", lab: "Watch", p: WT.cmd, op: WT.cmd ? WT.cmd.op : 0, a: `data-a="sheet" data-s="watch"` });
  const n = seats.length + extra.length + 1;
  const pos = i => { const a = Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * 138, cy + Math.sin(a) * (n > 7 ? 124 : 106)]; };
  const seat = (k, i) => { const c = K.seats[k], [x, y] = pos(i + 1), lab = SEAT_SHORT[k] || k;
    if (!c) return `<g class="seat" data-a="councilopen" data-k="${k}"><circle cx="${x}" cy="${y}" r="22" fill="#1d1a24" stroke="#77707f" stroke-width="2" stroke-dasharray="4 4"/>${SEAT_ICON[k] ? seatIcon(k, x, y, "#6f6879") : `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="18" fill="#a59fae">+</text>`}<text x="${x}" y="${y + 37}" text-anchor="middle" font-size="11" fill="#a59fae">${esc(lab)}</text></g>`;
    return `<g class="seat" data-a="seatopen" data-k="${k}"><circle cx="${x}" cy="${y}" r="22" fill="#2a2433" stroke="${opColor(c.op)}" stroke-width="4"/>${c.knows ? `<circle cx="${x + 16}" cy="${y - 16}" r="5" fill="#9b8cf2"/>` : ""}${SEAT_ICON[k] ? seatIcon(k, x, y, "#f1ecf5") : `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#f1ecf5">${esc(initials(c.name))}</text>`}<text x="${x}" y="${y + 37}" text-anchor="middle" font-size="11" font-weight="700" fill="#e6dfea">${esc(lab)}</text><text x="${x}" y="${y + 50}" text-anchor="middle" font-size="10" fill="#a59fae">${esc(String(c.name).split(" ")[0])}</text></g>`; };
  const [yx, yy] = pos(0);
  return `<svg class="ctable" viewBox="0 0 340 ${n > 7 ? 340 : 320}" role="img" aria-label="Your council table"><ellipse cx="${cx}" cy="${cy}" rx="92" ry="58" fill="#4a3220" stroke="#2c1d12" stroke-width="5"/><ellipse cx="${cx}" cy="${cy}" rx="78" ry="46" fill="none" stroke="#5e412a" stroke-width="2"/>
    <path d="${s.title >= 6 ? "M3.5 17L2.5 7.5l5 4L12 4.5l4.5 7 5-4-1 9.5z M3.5 20h17 M12 12.5v1" : "M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z M12 7v10 M8 11h8"}" transform="translate(${cx - 26.4} ${cy - 27.4}) scale(2.2)" fill="none" stroke="#c9a77d" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
    ${seats.map(seat).join("")}${extra.map((e, j) => { const [x, y] = pos(seats.length + j + 1);
      return `<g class="seat" ${e.a}><circle cx="${x}" cy="${y}" r="22" fill="${e.p ? "#2a2433" : "#1d1a24"}" stroke="${e.p ? opColor(e.op) : "#77707f"}" stroke-width="${e.p ? 4 : 2}" ${e.p ? "" : 'stroke-dasharray="4 4"'}/>${seatIcon(e.k, x, y, e.p ? "#f1ecf5" : "#6f6879")}<text x="${x}" y="${y + 37}" text-anchor="middle" font-size="11" font-weight="700" fill="${e.p ? "#e6dfea" : "#a59fae"}">${e.lab}</text>${e.p ? `<text x="${x}" y="${y + 50}" text-anchor="middle" font-size="10" fill="#a59fae">${esc(String(e.p.name).replace(/^(Ser|Dame) /, "").split(" ")[0])}</text>` : ""}</g>`; }).join("")}
    <g><circle cx="${yx}" cy="${yy - 6}" r="22" fill="#3a2a14" stroke="#e0b44a" stroke-width="4"/><text x="${yx}" y="${yy - 1}" text-anchor="middle" font-size="12" font-weight="700" fill="#f6e3b0">You</text></g></svg>`;
}
// v1.7.9 (Renzio's pick): knight your own people, for deeds
function dubChip(s, ref, p, quiet) {
  if (!BL.canDub || !p || /^(Ser|Dame) /.test(p.name) || !(BL.isKnight && BL.isKnight(s))) return "";
  const why = BL.canDub(s, ref), first = esc(p.name.split(" ")[0]);
  if (quiet) return why ? "" : `<button class="chip" data-a="dub" data-r="${esc(ref)}">Knight</button>`;   // v1.7.9: beside the person, no reasons
  return why ? `<p class="tiny dim" style="margin:4px 0 0">Can knight ${first} ${esc(why)}</p>` : `<button class="chip" data-a="dub" data-r="${esc(ref)}">Knight ${first}</button>`;
}
function seatDetail(s, k) {
  const K = s.court, c = K.seats[k], nm = BL.seatName(s, k);
  if (!c) return `<h2>${esc(nm)}</h2><p class="small muted">${esc(C.SEATS[k].desc)}</p><button class="btn center primary" data-a="councilopen" data-k="${k}"><b>Choose a ${esc(nm.toLowerCase())}</b></button>`;
  return `<h2>${esc(nm)} <span class="small muted">${esc(c.name)}</span></h2><p class="small muted" style="margin:0 0 6px">${esc(C.SEATS[k].desc)}</p>${opBar(c.op)}${dubChip(s, "seat:" + k, c)}<dl class="kv"><dt>Skill</dt><dd>${c.skill} / 10</dd>${BL.buildText ? `<dt>Build</dt><dd>${esc(BL.buildText(c))}</dd>` : ""}<dt>Opinion of you</dt><dd>${Math.round(c.op)}</dd><dt>Wages</dt><dd>${c.companion ? "none" : `${fmt(Math.round((10 + c.skill * 6) * (s.title >= 6 ? 2 : 1)))} a season`}</dd>${c.src ? `<dt>Background</dt><dd>${esc(c.src)}</dd>` : ""}${c.knows ? `<dt>Your secret</dt><dd>Knows it</dd>` : ""}</dl>
      <p style="margin:4px 0">${traitPills(BL.candTraits(c), C.COUNCIL_TRAITS) || '<span class="small dim">Nothing notable found yet.</span>'}</p>
      <label class="lab">Authority</label><div class="seg">${Object.keys(C.AUTH).map(a => `<button data-a="auth" data-k="${k}" data-v="${a}" class="${c.auth === a ? "on" : ""}">${esc(C.AUTH[a].name)}</button>`).join("")}</div><p class="tiny dim">${esc(C.AUTH[c.auth].desc)} War, arrests, executing nobles, your heir's marriage and your magic are always yours.</p>
      <div class="row">${c.companion ? "" : `<button class="btn center" data-a="audit" data-k="${k}" ${s.turn - c.audited < 4 ? "disabled" : ""}><b>Audit</b><span>${BL.auditCost(s)} gold</span></button>`}<button class="btn center" data-a="reward" data-k="${k}" ${c.rewarded > s.turn - 4 ? "disabled" : ""}><b>Reward</b><span>${BL.rewardCost(s)} gold</span></button><button class="btn center" data-a="dismiss" data-k="${k}"><b>Dismiss</b></button>${c.caught ? `<button class="btn center" data-a="jail" data-k="${k}"><b>To the cells</b></button>` : ""}</div>`;
}
function watchSheet(s) {
  const W = BL.watch(s); if (!W) return "<p>There is no watch.</p>";
  const c = W.cmd, J = s.court.seats.justice, cr = Math.round(W.crime);
  return `<h2>The Lantern Watch</h2><p class="small muted" style="margin:0 0 6px">Kingsreach's watch. Its Lord Commander answers to your ${J ? `High Justice, ${esc(J.name)}, who brings you its reports` : "High Justice, but that seat is empty: no reports reach you, and the watch works worse"}.</p>
    <div class="barrow"><span>Crime</span><b style="color:${cr >= 55 ? "var(--bad)" : cr >= 35 ? "var(--warn)" : "inherit"}">${esc(BL.crimeTier(cr))} · ${cr}</b></div>${bar(cr, 100, cr >= 55 ? "#ea6767" : cr >= 35 ? "#e3a44a" : "#74c487")}
    <dl class="kv">${c ? `<dt>Lord Commander</dt><dd>${esc(c.name)}</dd><dt>Skill</dt><dd>${c.skill} / 10</dd><dt>Opinion of you</dt><dd>${Math.round(c.op)}</dd><dt>Was</dt><dd>${esc(c.src)}</dd>${c.known ? `<dt>Honest</dt><dd style="color:var(--bad)">Takes bribes</dd>` : ""}` : ""}<dt>Watchmen</dt><dd>${fmt(W.men)}</dd><dt>Wages</dt><dd>${fmt(BL.watchWages(s))} a season</dd></dl>
    <div class="row"><button class="btn center" data-a="watchmen" data-d="1" ${s.gold >= 200 ? "" : "disabled"}><b>+100 men</b><span>200 gold</span></button><button class="btn center" data-a="watchmen" data-d="-1" ${W.men > 100 ? "" : "disabled"}><b>−100 men</b></button><button class="btn center" data-a="watchcmd" ${s.gold >= 100 ? "" : "disabled"}><b>New commander</b><span>100 gold</span></button></div>
    ${W.log.length ? `<h3 class="sub" style="margin-top:12px">Reports</h3>${W.log.slice(0, 4).map(t => `<p class="small" style="margin:3px 0">${esc(t)}</p>`).join("")}` : ""}`;
}
function councilCard(s) {
  const K = s.court; if (!K) return "";
  const seats = BL.seatsFor(s); if (!seats.length) return "";
  const log = K.log.slice(0, 5);
  return `<div class="card"><h2>Your council <span class="pill">${seats.filter(k => K.seats[k]).length}/${seats.length}</span></h2>${councilTable(s)}<p class="tiny dim" style="margin:0 0 6px;text-align:center">Tap a seat. <span style="color:#74c487">●</span> loyal <span style="color:#d8ac3c">●</span> wary <span style="color:#ea6767">●</span> unhappy <span style="color:#9b8cf2">●</span> knows your secret · wages ${fmt(BL.councilWages(s))} a season</p>${log.length ? fold("coulog", "What your council did lately", log.map(t => `<p class="small" style="margin:3px 0">${esc(t)}</p>`).join("")) : ""}</div>`;
}
function wallCard(s) {
  const K = s.court; if (!K) return "";
  const n = BL.wallSeats(s), W = K.wall;
  if (BL.arrangePosts) BL.arrangePosts(s);
  const postTxt = w => { const p = BL.postOf ? BL.postOf(s, w) : "you"; return p === "away" ? "Away" : C.POSTS[p].short; };
  const kp = BL.keeperOf ? BL.keeperOf(s) : null, guardLine = W.length && BL.onPost ? `<p class="small" style="margin:0 0 6px"><b>The guard:</b> ${BL.onPost(s, "you").length} at your side, ${BL.onPost(s, "family").length} with your family, ${BL.onPost(s, "yard").length} in the yard. <span class="muted">Arranged by ${kp ? esc(kp.name) : "the Pillars"}.</span></p>` : "";
  // v1.8.15 (Renzio): a Details button opens the Pillar's own page instead of a dropdown
  const rows = W.map(w => `<div class="co"><div class="hrow" style="width:100%;gap:10px"><span class="grow"><b>${esc(w.name)}</b>${w.keeper ? ' <span class="pill gold">First Pillar</span>' : ""}${w.knows ? ' <span class="pill hollow">Knows</span>' : ""}<span class="small dim" style="display:block;margin:2px 0 0">${esc(postTxt(w))}${w.postSet ? " (yours)" : ""} · Sword ${C.RANKS[w.sword]} · ${esc(BL.armsText ? BL.armsText(BL.armsOf(w)) : "")}</span>${bar(w.bond, 100, "#d8ac3c")}</span><span class="pill">${BL.wallTier(w.bond)}</span><button class="btn center" data-a="pillar" data-id="${w.id}" style="flex:0 0 auto;width:auto;margin:0"><b>Details</b></button></div></div>`).join("");
  return `<div class="card"><h2>The Pillars <span class="pill">${W.length}/${n}</span> ${ibtn("i-pillars")}</h2>${itxt("i-pillars", "Sworn for life. They guard you and your family, ride beside you in battle (better morale), can stand beside a lord you send out, and may become true friends. A friend who sees what you are keeps your secret; anyone else might not.")}${guardLine}${rows}${W.length < n ? `<button class="btn center" data-a="wallopen"><b>Choose a sworn sword</b><span>${n - W.length} seat${n - W.length === 1 ? "" : "s"} open</span></button>` : ""}${K.roll.length || (K.book && K.book.length) ? `<button class="btn center" data-a="sheet" data-s="book" style="margin-top:8px"><b>The Book of Pillars</b><span>${(BL.bookSync(s) || []).length} pages</span></button>` : ""}</div>`;
}
function prisonersCard(s) {
  const K = s.court; if (!K || !K.prisoners.length) return "";
  return `<div class="card"><h2>Your cells <span class="pill">${K.prisoners.length}</span></h2>${K.prisoners.map(p => `<div class="co"><div class="top"><b>${esc(p.name)}</b><span class="pill">${p.kind === "head" ? "Head of a house" : p.kind === "lord" ? "Lord" : p.kind === "councillor" ? "Embezzler" : p.kind === "boss" ? "Gang boss" : "Prisoner"}</span></div><p class="small muted" style="margin:2px 0 6px">${p.house ? `House ${esc(C.HOUSES[p.house].name)}. ` : ""}${p.kind === "head" ? "While you hold them, their house won't march on you." : ""} In your cells for ${s.turn - p.since} season${s.turn - p.since === 1 ? "" : "s"}.</p><div class="row"><button class="btn center" data-a="judge" data-id="${p.id}" data-h="ransom"><b>Ransom</b><span>${fmt(p.val)} gold</span></button><button class="btn center" data-a="judge" data-id="${p.id}" data-h="release"><b>Release</b><span>Renown</span></button><button class="btn center" data-a="judge" data-id="${p.id}" data-h="execute"><b>Execute</b><span>Infamy</span></button></div></div>`).join("")}</div>`;
}
/* ---------- v0.3b: marriages and missions ---------- */
const spTraits = p => p.traits.filter(t => !C.SPOUSE_TRAITS[t].hidden || (p.known || []).includes(t));
function marriageCard(s) {
  const I = s.intr; if (!I || s.title < 4) return "";
  const p = I.spouse;
  if (!p) return `<div class="card"><h2>Marriage ${ibtn("i-marriage3")}</h2>${itxt("i-marriage3", `Unmarried. A match binds a great house to yours: a dowry, a house that won't march on you, and kin who come when you call the banners. ${s.crown && s.crown.house === "caddoc" && !s.crown.vacant ? "The royal house has a child to marry, too, and that road leads to the throne." : ""}`)}<button class="btn center" data-a="matchopen"><b>Look for a match</b><span>${I.matches.length} offer${I.matches.length === 1 ? "" : "s"} this year</span></button>${BL.sworn(s).length ? `<button class="btn center" data-a="arrangeopen"><b>Arrange a match for a lord</b><span>${BL.matchCost(s)} gold</span></button>` : ""}</div>`;
  const ally = p.house ? s.realm.houses[p.house] : null;
  return `<div class="card"><h2>${esc(p.name)} <span class="pill">${p.sex === "f" ? "Wife" : "Husband"}</span>${p.royal ? ' <span class="pill gold">Royal blood</span>' : ""}${p.knows ? ' <span class="pill hollow">Knows</span>' : ""}${p.held ? ' <span class="pill bad">Held</span>' : ""}</h2>${p.held && BL.heldBy ? `<p class="small" style="margin:0 0 4px;color:var(--bad)">${esc(BL.heldBy(s, p))}. See Your people held, under Shadows.</p>` : ""}
    <p class="small muted" style="margin:0 0 6px">${p.house ? `Of House ${esc(C.HOUSES[p.house].name)}${ally && ally.war ? ", at war with you" : `, your allies (opinion ${Math.round(ally.op)})`}.` : p.rel ? esc(cap1(p.rel)) + "." : ""} Married ${BL.date ? "" : ""}${Math.floor((s.turn - p.since) / 4)} year${Math.floor((s.turn - p.since) / 4) === 1 ? "" : "s"}. ${BL.buildText ? esc(BL.buildText(p)) + ". " : ""}Skill ${p.skill}.</p>
    <div class="barrow"><span>Bond</span><b>${Math.round(p.bond)} / 100</b></div>${bar(p.bond, 100, "#d8ac3c")}
    <p style="margin:6px 0">${traitPills(spTraits(p), C.SPOUSE_TRAITS)}</p>
    <label class="lab">What ${p.sex === "f" ? "she" : "he"} looks after</label><div class="seg">${Object.keys(C.SPOUSE_FOCUS).map(f => `<button data-a="sfocus" data-v="${f}" class="${p.focus === f ? "on" : ""}">${esc(C.SPOUSE_FOCUS[f].name)}</button>`).join("")}</div><p class="tiny dim">${esc(C.SPOUSE_FOCUS[p.focus].desc)}${p.royal ? ` If ${esc(s.crown.heir)} dies before the king, the crown passes through ${esc(nm1(p.name))} to you.` : ""}</p>
    <div class="row"><button class="btn center" data-a="sgift" ${p.gift > s.turn - 4 ? "disabled" : ""}><b>A gift</b><span>80 gold</span></button>${BL.sworn(s).length ? `<button class="btn center" data-a="arrangeopen"><b>Match a lord</b><span>${BL.matchCost(s)} gold</span></button>` : ""}</div></div>`;
}
function sheetMatch(s) {
  const I = s.intr, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!I.matches.length) BL.refreshMatches(s);
  return `<h2>A match</h2><p class="muted small">Great houses want a suitor they think well of (opinion ${BL.matchNeed(s)}+ at your rank); a bride-price closes a small gap. Your spouse's hidden nature shows with time, or to the Mind.</p>
  ${I.matches.map(m => { const x = BL.matchInfo(s, m); return `<div class="co"${m.royal ? ' style="border-color:#6d5a2a"' : ""}><div class="top"><b>${esc(m.name)}</b><span class="pill${m.royal ? " gold" : ""}">${m.royal ? "Royal" : m.house ? "House " + esc(C.HOUSES[m.house].name) : "Your vassal's"}</span></div>
    <p class="small muted" style="margin:2px 0 4px">${esc(cap1(m.rel || ""))}, age ${m.age}. Dowry ${fmt(m.dowry)} gold.${m.house && !m.royal ? ` House ${esc(C.HOUSES[m.house].name)}: ${fmt(BL.houseStrength(s, m.house))} swords, opinion ${Math.round(s.realm.houses[m.house].op)}.` : ""}${m.royal ? " A claim to the throne through the royal line." : ""}${m.lord ? " Binds that lord to you; your other lords think it beneath you." : ""}</p>
    <p style="margin:0 0 6px">${traitPills(spTraits(m), C.SPOUSE_TRAITS)}</p>
    ${x.ok ? `<button class="btn center primary" data-a="marry" data-id="${m.id}" ${x.price > s.gold ? "disabled" : ""}><b>Marry ${esc(nm1(m.name))}</b><span>${x.price ? `Bride-price ${fmt(x.price)} gold` : "They accept"}</span></button>` : `<p class="small" style="color:var(--warn);margin:0">Not yet: ${esc(x.why)}.</p>`}</div>`; }).join("") || `<p class="muted">No offers this year.</p>`}${close}`;
}
const nm1 = n => n.replace(/^(Ser|Lord|Lady|Prince|Princess) /, "").split(" ")[0];
function sheetArrange(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`, T = BL.arrangeTargets(s), I = s.intr;
  if (!V.arrLord) V.arrLord = BL.sworn(s)[0];
  return `<h2>Arrange a match ${ibtn("i-arr")}</h2><p class="muted small" style="margin:0 0 6px">Marry a sworn lord's heir into a great house. ${BL.matchCost(s)} gold.</p>${itxt("i-arr", "The lord's opinion +12 (an ambitious one may settle), the house +8. Once every two years per lord.")}
  ${ptabs("arr", [["lord", "1 · Your lord", `${more("arr", BL.sworn(s).map(id => { const L = s.realm.hold[id].lord; return `<button class="btn${V.arrLord === id ? " primary" : ""}" data-a="arrlord" data-id="${id}" ${I.matched[id] > s.turn - 8 ? "disabled" : ""}><b>${esc(L.name)}</b><span>${esc(HNm(id))} · opinion ${Math.round(L.op)}</span></button>`; }))}
`, null], ["house", `2 · Into${V.arrLord && s.realm.hold[V.arrLord] && s.realm.hold[V.arrLord].lord ? ` (for ${nm1(s.realm.hold[V.arrLord].lord.name)})` : ""}`, T.map(h => `<button class="btn" data-a="arrange" data-h="${h}" ${s.gold < BL.matchCost(s) || !V.arrLord ? "disabled" : ""}><b>House ${esc(C.HOUSES[h].name)}</b><span>Opinion of you ${Math.round(s.realm.houses[h].op)}</span></button>`).join(""), null]], { always: true })}${close}`;
}
// v1.8.23: your people in someone else's cells, and the ways home
function heldCard(s) {
  const L = s.held || []; if (!L.length || !BL.heldWho) return "";
  const keep = id => (C.HOLDINGS[id] || {}).name || id;
  return `<div class="card"><h2>Your people held <span class="pill bad">${L.length}</span> ${ibtn("i-held")}</h2>${itxt("i-held", "Four ways home: pay what they ask; send an agent to get them out quietly (small, quick agents do this best); send the Pillars to storm the cells (surer, but it means war); or take the keep they're held in. Peace sends most of them home in time. Each failed try makes the next one harder.")}
    ${L.map(c => { const cost = BL.ransomCost(s, c), RQ = BL.operatives(s, "rescue").length, ST = BL.operatives(s, "storm").length, W = s.realm.houses[c.house];
      const kind = c.kind === "cap" ? "Captain" : c.kind === "wall" ? "Of the Pillars" : c.kind === "spouse" ? (c.sex === "f" ? "Your wife" : "Your husband") : (c.sex === "f" ? "Your daughter" : "Your son");
      return `<div class="co"><div class="top"><b>${esc(c.name)}</b><span class="pill">${esc(kind)}</span></div><p class="small muted" style="margin:2px 0 6px">Held by House ${esc(C.HOUSES[c.house].name)} at ${esc(keep(c.at))}, ${s.turn === c.since ? "taken this season" : `${s.turn - c.since} season${s.turn - c.since === 1 ? "" : "s"}`}${W && W.war ? ", at war with you" : ""}.${c.hard ? " They're watching for another try." : ""}</p>
        <div class="row" style="flex-wrap:wrap"><button class="btn center" data-a="ransom" data-id="${c.id}" ${s.gold < cost ? "disabled" : ""}><b>Ransom</b><span>${fmt(cost)} gold</span></button><button class="btn center" data-a="heldmis" data-t="rescue" data-k="h:${c.house}:${c.id}" ${RQ ? "" : "disabled"}><b>Quiet rescue</b><span>${RQ ? "An agent" : "No one free"}</span></button><button class="btn center" data-a="heldmis" data-t="storm" data-k="h:${c.house}:${c.id}" ${ST ? "" : "disabled"}><b>Storm the cells</b><span>${ST ? "The Pillars" : "No Pillar free"}</span></button><button class="btn center" data-a="keep" data-id="${c.at}"><b>March</b><span>${esc(keep(c.at))}</span></button></div></div>`; }).join("")}</div>`;
}
function agentsCard(s) {
  const I = s.intr; if (!I || s.title < 4) return "";
  const where = a => a.away ? `<span class="pill">On a mission</span>` : a.planted ? `<span class="pill hollow">In ${a.planted === "church" ? "the Church" : "House " + esc(C.HOUSES[a.planted].name)}</span>` : I.watch === "ag:" + a.id ? `<span class="pill gold">Watching the household</span>` : `<span class="pill good">Ready</span>`;
  const ag = I.agents.map(a => fold("ag-" + a.id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(a.name)}</b> <span class="small muted">${esc(C.AGENT_KINDS[a.kind].name)} · skill ${a.skill}</span></span>${where(a)}</span>`,
    `<p class="small muted" style="margin:0 0 6px">${esc(cap1(a.cover))} to the world. ${BL.buildText ? esc(BL.buildText(a)) + (["slight", "lean"].includes(BL.buildOf(a)) ? " (easy to miss: sharper watching the household)" : "") + ". " : ""}${a.done} mission${a.done === 1 ? "" : "s"} done. ${fmt(BL.agentWage(s, a))} gold a season. Loyalty ${a.loyalKnown ? (a.loyal >= 65 ? "high" : a.loyal >= 45 ? "fair" : "low") : "unknown"}.</p>
    <div class="row">${!a.away && !a.planted ? `<button class="btn center" data-a="guard" data-ref="${I.watch === "ag:" + a.id ? "" : "ag:" + a.id}"><b>${I.watch === "ag:" + a.id ? "Stop watching" : "Watch the household"}</b><span>Catch knives and moles early</span></button>` : ""}${a.planted ? `<button class="btn center" data-a="recall" data-h="${a.planted}"><b>Bring home</b></button>` : ""}<button class="btn center" data-a="adismiss" data-id="${a.id}" ${a.away ? "disabled" : ""}><b>Pay off</b></button></div>`, "row-fold")).join("");
  const mis = I.missions.map(m => `<p class="small" style="margin:3px 0"><b>${esc(m.who)}</b> <span class="muted">${esc(C.MISSIONS[m.type].name.toLowerCase())}: ${esc(m.tname)}, back in ${m.left} season${m.left === 1 ? "" : "s"}.</span></p>`).join("");
  const net = Object.keys(I.net).map(h => `<div class="hrow small" style="margin:4px 0"><span class="grow">${h === "church" ? "The Church" : "House " + esc(C.HOUSES[h].name)}${I.net[h].double ? " (a turned spy)" : ""}${h !== "church" ? ` <span class="dim">· ${fmt(BL.houseStrength(s, h))} swords, opinion ${Math.round(s.realm.houses[h].op)}${s.realm.houses[h].war ? ", at war" : ""}</span>` : ' <span class="dim">· reports about you go missing</span>'}</span></div>`).join("");
  const secH = Object.keys(I.secrets).filter(h => I.secrets[h] > 0 && C.HOUSES[h]);
  const sec = secH.length ? `<p class="tiny dim" style="margin:8px 0 4px">Use a secret on a house: they turn friendly and won't march on you for two years (at war, they may make peace).</p><div class="row" style="flex-wrap:wrap;gap:6px">${secH.map(h => `<button class="chip" data-a="secret" data-h="${h}">${esc(C.HOUSES[h].name)} · ${I.secrets[h]}${s.realm.houses[h].war ? " · at war" : ""}</button>`).join("")}</div>` : "";
  const log = I.log.slice(0, 5);
  return `<div class="card"><h2>Agents and missions <span class="pill">${I.agents.length}/${BL.agentCap(s)}</span></h2><p class="tiny dim" style="margin:0 0 6px">${fmt(BL.agentWages(s))} gold a season in wages. ${s.court && s.court.seats.spymaster ? "" : "A spymaster runs more, and better."}</p>
    ${ag}<div class="row"><button class="btn center" data-a="agentsopen"><b>Hire an agent</b></button><button class="btn center primary" data-a="misopen"><b>Send on a mission</b></button></div>
    ${mis ? `<label class="lab">Away</label>${mis}` : ""}
    ${net || sec ? `<label class="lab">Your network</label>${net}${sec}` : `<p class="tiny dim" style="margin:8px 0 0">No standing network yet. Plant an agent in a house (or in the Church) and they stay there: what that house plans, its secrets, and better odds for every mission against it.</p>`}
    ${I.moles.length && s.court && s.court.seats.spymaster && BL.seatWork(s, "spymaster") >= 6 ? `<p class="small" style="color:var(--warn);margin:6px 0 0">Your spymaster thinks someone in your household is writing to another house.</p>` : ""}
    ${log.length ? fold("intlog", "What your agents did lately", log.map(t => `<p class="small" style="margin:3px 0">${esc(t)}</p>`).join("")) : ""}</div>`;
}
function sheetAgents(s) {
  const I = s.intr, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!I.recruits.length) BL.refreshRecruits(s);
  return `<h2>Hire an agent</h2><p class="muted small">You can keep ${BL.agentCap(s)}. Spies watch, scout, plant and steal; blades sabotage, kill and watch your household for knives; envoys talk. Loyalty is hidden: a disloyal agent who's caught talks.</p>
  ${I.recruits.map(a => `<div class="co"><div class="top"><b>${esc(a.name)}</b><span class="pill">${esc(C.AGENT_KINDS[a.kind].name)} · ${a.skill}</span></div><p class="small muted" style="margin:2px 0 6px">${esc(cap1(a.cover))}. ${esc(C.AGENT_KINDS[a.kind].desc)} ${fmt(BL.agentWage(s, a))} gold a season.</p><button class="btn center" data-a="hireag" data-id="${a.id}" ${I.agents.length >= BL.agentCap(s) ? "disabled" : ""}><b>Hire ${esc(nm1(a.name))}</b></button></div>`).join("") || `<p class="muted">No one this year.</p>`}${close}`;
}
// v1.8.40 (Renzio): the Pale Envoy's shadows, and how much rope he gets
function shadowCard(s) {
  const n = BL.shadowCount ? BL.shadowCount(s) : 0; if (!n) return "";
  const free = BL.shadowsFree(s).length, mode = BL.shadowMode(s);
  return `<div class="co" data-shadows="${n}"><div class="top"><b>The Envoy's shadows ${ibtn("i-shadows")}</b><span class="pill hollow">${free} of ${n} free</span></div>${itxt("i-shadows", "Dead things that move in the dark: one at necromancy C, up to four at S. They spy, scout, burn, steal and kill for mana, not gold, and they're never caught and never talk. They can't talk, bribe, plant or turn a lord, and they can't cross holy ground. A failure, or any kill, leaves signs of magic: suspicion. On a free hand the Envoy sends them himself and pays the mana, and you hear after. A third of his errands are his master's, and your own lords aren't safe from them.")}
    <div class="seg" role="group" aria-label="The shadows"><button data-a="shmode" data-v="command" class="${mode === "command" ? "on" : ""}">On your command</button><button data-a="shmode" data-v="free" class="${mode === "free" ? "on" : ""}">Free hand</button></div></div>`;
}
function sheetMission(s) {
  const M = V.mis || (V.mis = {}), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const whoO = M.who ? BL.missionWho(s, M.who) : null;
  if (!M.type) return `<h2>${whoO ? `Send ${esc(whoO.name)}` : "Send on a mission"}</h2><p class="muted small">Missions take one or two seasons and cost gold up front. If it goes wrong, ${whoO ? "they" : "your agent"} may be caught${whoO ? "" : ", and may talk"}.</p>${!whoO ? shadowCard(s) : ""}${more("mis", Object.keys(C.MISSIONS).filter(k => (C.MISSIONS[k].tgt !== "held" || (s.held || []).length) && (!M.who || BL.operatives(s, k).some(o => o.ref === M.who))).map(k => { const T = BL.missionTargets(s, k), O = BL.operatives(s, k).filter(o => !M.who || o.ref === M.who); return [T.length && O.length ? 0 : 1, `<button class="btn" data-a="misset" data-k="type" data-v="${k}" ${T.length && O.length ? "" : "disabled"}><b>${esc(C.MISSIONS[k].name)}</b><span>${esc(C.MISSIONS[k].desc)}${!T.length ? " (No targets.)" : !O.length ? " (No one free to send.)" : ""}</span></button>`]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]))}${close}`;   // v2.0.2: what you can send first; past six fold
  const T = BL.missionTargets(s, M.type);
  if (!M.key) return `<h2>${esc(C.MISSIONS[M.type].name)}</h2><p class="muted small">${esc(C.MISSIONS[M.type].desc)}</p>${T.map(t => `<button class="btn" data-a="misset" data-k="key" data-v="${esc(t.key)}"><b>${esc(t.name)}</b><span>${fmt(BL.missionCost(s, M.type, t.key))} gold${t.house && t.house !== "church" && s.intr.net[t.house] ? " · your network is there" : ""}</span></button>`).join("")}<button class="btn center" data-a="misset" data-k="type" data-v=""><b>Back</b></button>`;
  const t = T.find(x => x.key === M.key), cost = BL.missionCost(s, M.type, M.key);
  // v1.8.22: a Pillar can ride with them as escort
  const ES = BL.escorts ? BL.escorts(s, M.type, M.who || null) : []; if (M.esc && !ES.some(w => w.id === +M.esc)) M.esc = null;
  const O = BL.operatives(s, M.type).filter(o => (!M.esc || o.ref !== "wall:" + M.esc) && (!M.who || o.ref === M.who));
  const escHtml = ES.length ? `<label class="lab">A Pillar rides with them ${ibtn("i-escort")}</label>${itxt("i-escort", "An escort makes the work surer, and if yours is caught, the Pillar may cut them free (but the house sees a Pillar's colours). The Pillar is away from their post while gone. Two Pillars on a Pillar's job hit harder still.")}<div class="seg" style="flex-wrap:wrap"><button data-a="misset" data-k="esc" data-v="" class="${!M.esc ? "on" : ""}">None</button>${ES.map(w => `<button data-a="misset" data-k="esc" data-v="${w.id}" class="${+M.esc === w.id ? "on" : ""}">${esc(w.name.replace(/^(Ser|Dame) /, "").split(" ")[0])} · ${C.RANKS[w.sword]}</button>`).join("")}</div>` : "";
  return `<h2>${esc(C.MISSIONS[M.type].name)}</h2><p class="muted small">${esc(t ? t.name : "")}. ${fmt(cost)} gold${O.some(o => o.shadow) ? `, or ${BL.shadowMana(s, M.type, M.key)} mana for a shadow` : ""}. Who goes?</p>${escHtml}${O.map(o => { const p = BL.missionOdds(s, M.type, o.ref, M.key, M.esc || undefined); return `<button class="btn" data-a="misgo" data-ref="${o.ref}" ${(o.shadow ? s.hero.mana < BL.shadowMana(s, M.type, M.key) : s.gold < cost) ? "disabled" : ""}><b>${esc(o.name)} · ${Math.round(p * 100)}%</b><span>${o.shadow ? `${BL.shadowMana(s, M.type, M.key)} mana (you have ${Math.floor(s.hero.mana)}). ` : ""}${esc(o.desc)}${BL.buildOf && BL.missionWho && C.MISSIONS[M.type].kind !== "envoy" && BL.missionWho(s, o.ref) ? ` · ${esc(C.BUILDS[BL.buildOf(BL.missionWho(s, o.ref))].name)}` : ""}</span></button>`; }).join("")}<button class="btn center" data-a="misset" data-k="key" data-v=""><b>Back</b></button>`;
}
function advCard(s) {
  const I = s.intr; if (!I || s.title < 2 || !I.advs.length) return "";
  return `<div class="card"><h2>Adventurers ${ibtn("i-adventurers4")}</h2>${itxt("i-adventurers4", `Companies that go where armies don't: lairs, ruins, the Wilds. Hire them, or ride with them yourself (your season's action) for better odds. They see whatever you do down there.`)}
  ${I.advs.map(a => { const j = a.busy && I.jobs.find(x => x.id === a.busy); return `<div class="co"><div class="top"><b>${esc(cap1(a.name))}</b><span class="pill${a.friend ? " hollow" : ""}">${a.friend ? "Your friends" : j ? "Away" : `${fmt(a.fee)} gold`}</span></div><p class="small muted" style="margin:2px 0 6px">${a.size} blades, skill ${a.skill}, best at ${esc(C.ADV_SPECS[a.spec])}.${a.fame ? ` ${a.fame} job${a.fame === 1 ? "" : "s"} done well.` : ""}${j ? ` Gone to ${esc(j.name.replace(/^The /, "the "))}, back in ${j.left} season${j.left === 1 ? "" : "s"}.` : ""}${a.saw && !a.friend ? " They've seen what you are." : ""}</p>${j ? "" : `<button class="btn center" data-a="advopen" data-id="${a.id}"><b>Hire them</b></button>`}</div>`; }).join("")}</div>`;
}
function sheetAdv(s) {
  const a = s.intr.advs.find(x => x.id === V.advId), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!a) return close;
  const T = BL.advTargets(s).filter(t => !s.intr.jobs.some(j => j.key === t.key));
  return `<h2>${esc(cap1(a.name))}</h2><p class="muted small">${a.size} blades, skill ${a.skill}, best at ${esc(C.ADV_SPECS[a.spec])}. ${fmt(a.fee)} gold up front. Dead adventurers are your problem only if you raise them.</p>
  ${T.map(t => `<button class="btn" data-a="advhire" data-k="${esc(t.key)}" ${s.gold < a.fee ? "disabled" : ""}><b>${esc(t.name)} · ${Math.round(BL.advOdds(s, a, t.key) * 100)}%</b><span>${esc(t.desc)} ${t.left} season${t.left === 1 ? "" : "s"}.</span></button>`).join("") || `<p class="muted">Nowhere to send them. Rumours of lairs come with time.</p>`}${close}`;
}
// v1.8.33 (Renzio: "separate areas instead of one super long list"): pages. Pick an area (beasts, ruins, long roads),
// then a place (with the best odds any company gives), then who rides with you.
const ADV_AREAS = [["beasts", "Beasts", t => /^lair:/.test(t.key)], ["ruins", "Ruins", t => !/^lair:/.test(t.key) && !(t.left > 1)], ["roads", "Long roads", t => !/^lair:/.test(t.key) && t.left > 1]];
function pickAdventure(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, I = s.intr;
  const T = BL.advTargets(s).filter(t => !I.jobs.some(j => j.key === t.key)), A = I.advs.filter(a => !a.busy);
  const pct = (a, t) => Math.round(BL.advOdds(s, a, t.key, true) * 100);
  const intro = `<h2>Ride with adventurers</h2><p class="muted small">Half their fee, and your season. Better odds, and the loot is yours. If it goes bad down there, you can call your dead, and they'll see it.</p>`;
  if (!A.length) return intro + `<p class="small muted">Every company is out on a job.</p>${close}`;
  const t = V.advKey && T.find(x => x.key === V.advKey);
  if (t) return `<h2>${esc(t.name)}</h2><p class="muted small">${esc(t.desc || "")} ${t.left > 1 ? "A long road, but you'll be back by the season's end with them." : "One season."}</p><label class="lab">Who rides with you</label>
    ${A.slice().sort((x, y) => pct(y, t) - pct(x, t)).map(a => `<button class="btn" data-a="go" data-id="adventure" data-adv="${a.id}" data-o="${esc(t.key)}" ${s.gold < Math.round(a.fee / 2) ? "disabled" : ""}><b>${esc(cap1(a.name))} · ${pct(a, t)}%</b><span>${a.size} blades, skill ${a.skill}, best at ${esc(C.ADV_SPECS[a.spec])}. ${fmt(Math.round(a.fee / 2))} gold.${a.spec === t.spec ? " Their kind of job." : ""}</span></button>`).join("")}
    <button class="btn center" data-a="advkey" data-k=""><b>Back</b></button>`;
  const areas = ADV_AREAS.map(([k, n, f]) => [k, n, T.filter(f)]).filter(x => x[2].length), cur = areas.find(x => x[0] === V.advArea) || areas[0];
  if (!cur) return intro + `<p class="small muted">Nowhere to go right now. Hunting a beast or finding a ruin opens more.</p>${close}`;
  return intro + `<div class="seg" style="margin:8px 0">${areas.map(([k, n, L]) => `<button data-a="advarea" data-v="${k}" class="${k === cur[0] ? "on" : ""}">${esc(n)} (${L.length})</button>`).join("")}</div>
    ${cur[2].map(x => { const best = A.slice().sort((p, q) => pct(q, x) - pct(p, x))[0]; return `<button class="btn" data-a="advkey" data-k="${esc(x.key)}"><b>${esc(x.name)} · up to ${pct(best, x)}%</b><span>Best with ${esc(cap1(best.name))}. ${x.left > 1 ? "A long road." : "One season."}</span></button>`; }).join("")}${close}`;
}
function mindCard(s) {
  const r = BL.mindRank(s); if (r < 0) return "";
  const h = s.hero, raw = C.MIND_XP.filter(x => h.mind >= x).length - 1, next = C.MIND_XP[raw + 1];
  return `<div class="card"><h2>The Mind <span class="pill hollow">${R[r]}</span></h2>
    <div class="barrow"><span>${next ? `To ${R[raw + 1]}` : "Mastered (for now)"}</span><b>${next ? `${fmt(h.mind - C.MIND_XP[raw])} / ${fmt(next - C.MIND_XP[raw])}` : fmt(h.mind)}</b></div>${bar(h.mind - C.MIND_XP[raw], next ? next - C.MIND_XP[raw] : 1, "#5fa8c9")}
    ${raw > r ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Ready for ${R[raw]} rank, but your lore only allows ${R[r]}. Seek lore.</p>` : ""}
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
  const pups = P.length ? `<label class="lab" style="margin-top:4px">Your puppets <span class="dim">(tap to release or prepare)</span></label>${P.map(id => { const L = R0.hold[id].lord; return `<button class="orowbtn opup" data-a="pupopen" data-id="${id}"><span class="grow"><span class="olab" style="margin:0 0 2px">${esc(L.domKind === "head" ? `Head of House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}` : L.domKind === "foe" ? `Taken from House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}` : "Sworn to you")}</span><b>${esc(L.name)}</b> <span class="small muted">of ${esc(HNm(id))}${L.renewBy != null ? ` · <span style="color:var(--warn)">renew within ${Math.max(0, L.renewBy - s.turn)} seasons</span>` : ""}</span></span><span class="dim">›</span></button>`; }).join("")}` : "";
  const forget = BL.mindRank(s) >= 5 ? (() => { const why = BL.canForget(s); return `<button class="btn hollow" data-a="forget" ${why ? "disabled" : ""}><b>${esc(C.MIND[5].name)}</b><span>${esc(why || `${C.MIND[5].mana} mana. Once a generation: suspicion to nothing.`)}</span></button>`; })() : "";
  return `<h2>The Mind ${ibtn("i-mind")}</h2>${V.mindLast ? `<div class="co" style="border-color:#4b4285"><p class="small" style="margin:0">${esc(V.mindLast)}</p></div>` : ""}<p class="muted small" style="margin:0 0 6px">Mana ${Math.round(s.hero.mana)}. Pick someone for their powers.</p>${itxt("i-mind", `The chance they feel it is shown on each.${BL.mindRank(s) >= 0 && T.some(t => t.dom) ? ` Domination needs groundwork first: ${esc([0, 1, 2].map(i => C.MIND[i].name).join(" → "))}, one touch a season.` : ""}`)}${forget}
  ${(() => { const card = t => `<div class="co"><div class="top"><b>${esc(t.name)}</b><span class="pill" style="flex:none">${Math.round(BL.mindChance(s, t.will) * 100)}% to feel it</span></div>${t.note ? `<p class="small muted" style="margin:2px 0 4px">${esc(t.note)}</p>` : ""}${gwLine(t)}<div class="row">${t.powers.map(p => `<button class="btn center${t.dom && p === 3 && !t.dom.ready ? " dim" : ""}" data-a="mind" data-k="${esc(t.key)}" data-p="${p}" ${s.hero.mana < cost(p) ? "disabled" : ""}><b>${esc(C.MIND[p].name)}</b><span>${cost(p)} mana${t.dom && p === t.dom.next && !t.dom.ready && !t.dom.today && t.dom.n < t.dom.need ? " · groundwork" : ""}</span></button>`).join("")}</div></div>`;
    // v1.8.34: pages by who they are
    const grp = t => /^lord:/.test(t.key) ? "lords" : /^foe:/.test(t.key) ? "foes" : /^pr:/.test(t.key) ? "cells" : "court";
    // v1.8.34: a list of names first; tap one for their powers
    const one = V.mindT && T.find(t => t.key === V.mindT);
    if (one) return card(one) + `<button class="btn center" data-a="mindt" data-k=""><b>← Everyone</b></button>`;
    const row = t => `<button class="btn" data-a="mindt" data-k="${esc(t.key)}"><b>${esc(t.name)}</b><span>${Math.round(BL.mindChance(s, t.will) * 100)}% to feel it · ${t.powers.map(p => C.MIND[p].name).join(", ")}${t.dom ? (t.dom.ready ? " · ready to dominate" : ` · groundwork ${t.dom.n}/${t.dom.need}`) : ""}</span></button>`;
    const pg = (k, n) => { const L = T.filter(t => grp(t) === k); return [k, n, more("mind-" + k, L.map(row), 10), L.length]; };
    return ptabs("mind", [P.length ? ["pups", "Puppets", pups, P.length] : null, pg("court", "Court"), pg("lords", "Your lords"), pg("foes", "Their lords"), pg("cells", "Cells")], { empty: `<p class="muted">No one your Mind can reach right now.</p>` }); })()}${close}`;
}
// v1.8.3 (Renzio): one puppet: what waking him would do, and the ways to let him go
function sheetPuppet(s) {
  const id = V.pupId, r = s.realm && s.realm.hold[id], L = r && r.lord, back = `<div class="row" style="margin-top:14px"><button class="btn center" data-a="mindopen"><b>← The Mind</b></button><button class="btn center" data-a="close"><b>Close</b></button></div>`;
  if (!L || !L.dominated) return `<h2>Gone</h2><p class="small muted">They're not yours any more.</p>${back}`;
  const P = BL.wakePreview(s, id), rk = BL.mindRank(s), g = !!V.pupGentle, ok = (h, o) => BL.releaseOk(s, h, o);
  const kind = L.domKind === "head" ? `Head of House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}: the whole house knelt with ${L.sex === "f" ? "her" : "him"}.` : L.domKind === "foe" ? `Taken from House ${C.HOUSES[L.domFrom] ? C.HOUSES[L.domFrom].name : ""}.` : "Sworn to you before.";
  const renew = L.renewBy != null ? `<button class="btn primary" data-a="mind" data-k="pup:${id}" data-p="0" ${s.hero.mana < C.MIND[0].mana ? "disabled" : ""}><b>Renew ${esc(L.name.split(" ")[1] || L.name)}</b><span>${C.MIND[0].mana} mana. Your parent's chains, your hand. Wakes after ${Math.max(0, L.renewBy - s.turn)} more seasons if you don't.</span></button>` : "";
  const ord = (o, t, d) => { const why = ok(g ? "gentle" : "let", o); return `<button class="btn" data-a="pupfree" data-o="${o}" ${why ? "disabled" : ""}><b>${t}</b><span>${esc(why || d)}</span></button>`; };
  return `<div class="tiny dim">Your puppet</div><h2>${esc(L.name)} <span class="small muted">of ${esc(HNm(id))}</span></h2><p class="small muted" style="margin:0 0 6px">${esc(kind)} Loyal while you hold ${L.sex === "f" ? "her" : "him"}. Nothing to keep up.</p>${renew}
  <dl class="kv"><dt>Wake gently</dt><dd>Opinion ${P.gentle.op}: ${esc(P.gentle.t)}. ${L.sex === "f" ? "She" : "He"} won't know.</dd><dt>Just let go</dt><dd>Opinion ${P.let.op}: ${esc(P.let.t)}. 1 in 3 remembers: then ${esc(P.let.rem)}.</dd></dl>
  <button class="btn" data-a="pupwarm" ${L.warmT === s.turn || rk < 2 || s.hero.mana < 12 ? "disabled" : ""}><b>Plant warmth first</b><span>${rk < 2 ? "Needs the Mind at C." : L.warmT === s.turn ? "Once a season." : "Suggestion, 12 mana: opinion after waking +10."}</span></button>
  <label class="lab" style="margin-top:8px">Let ${L.sex === "f" ? "her" : "him"} go</label>
  <div class="row"><button class="btn center" data-a="pupfree" data-h="gentle" ${ok("gentle") ? "disabled" : ""}><b>Wake gently</b><span>${esc(ok("gentle") || "12 mana")}</span></button><button class="btn center" data-a="pupfree" data-h="let"><b>Just let go</b><span>Free</span></button></div>
  <label class="lab" style="margin-top:8px">A last order <span class="dim">(B rank), then ${g ? "wake gently" : "let go"}</span></label>
  <div class="seg"><button data-a="pupg" data-v="0" class="${g ? "" : "on"}">Let go</button><button data-a="pupg" data-v="1" class="${g ? "on" : ""}">Wake gently (+12 mana)</button></div>
  ${ord("keep", "Step down", `${HNm(id)} becomes yours to rule or grant. ${L.sex === "f" ? "Her" : "His"} child becomes a claimant.`)}${ord("ward", "Send me your heir", "A ward at your table keeps the family honest.")}${ord("rent", "A year's rents", `About ${fmt(Math.round((BL.holdingGold ? BL.holdingGold(s, id) : 40) * 4))} gold.`)}${back}`;
}
/* ---------- v0.4: the dynasty ---------- */
// v1.4.3 (Renzio): full names, with sex and age underneath; a married daughter would carry her husband's house name (k.wedHouse)
const kidFull = (s, k) => { const sur = k.wedHouse && C.HOUSES[k.wedHouse] ? C.HOUSES[k.wedHouse].name : k.wedName ? k.wedName : s.house ? s.house.name : ""; return sur && !k.name.includes(" ") ? `${k.name} ${sur}` : k.name; };
/* v1.4.3 (Renzio): marrying off your children */
function wedBlock(s, k, isH) {
  if (!BL.kidMatches) return "";
  if (k.out && k.married) return `<p class="small" style="margin:0 0 6px">Married to <b>${esc(k.married.name)}</b>${k.married.house ? ` of House ${esc(C.HOUSES[k.married.house].name)}` : ""}. Lives with them now, outside your line.</p>`;
  if (k.spouse) return `<p class="small" style="margin:0 0 6px">Married to <b>${esc(k.spouse.name)}</b>${k.spouse.house ? ` of House ${esc(C.HOUSES[k.spouse.house].name)}` : ""}, who lives in your hall.${isH ? ` If ${esc(k.name.split(" ")[0])} inherits, ${esc(k.spouse.name.split(" ")[0])} rules beside ${k.sex === "f" ? "her" : "him"}.` : ""}</p>`;
  const M = BL.kidMatches(s, k); if (!M.length) return "";
  const way = BL.kidWay(s, k), first = k.name.split(" ")[0];
  return `<label class="lab">Matches for ${esc(first)}</label>
    ${isH ? `<p class="tiny dim" style="margin:0 0 4px">Your heir marries in: the spouse joins your house.</p>` : `<div class="seg" style="margin-bottom:6px"><button data-a="kidway" data-id="${k.id}" data-v="out" class="${way === "out" ? "on" : ""}">Marry out</button><button data-a="kidway" data-id="${k.id}" data-v="in" class="${way === "in" ? "on" : ""}">Marry in</button></div>
    <p class="tiny dim" style="margin:0 0 4px">${way === "out" ? `${esc(first)} joins their house and takes its name; you pay the dowry; ${k.sex === "f" ? "she" : "he"} leaves your line of succession.` : "The spouse joins your house and brings a dowry."}</p>`}
    ${M.map(m => { const I = BL.kidMatchInfo(s, k, m), ask = V.wedAsk === `${k.id}:${m.id}`;
      return `<button class="btn" data-a="kidwed" data-id="${k.id}" data-m="${m.id}" ${I.ok && s.gold >= I.cost ? "" : "disabled"}><b>${ask ? "Tap again to agree the match" : esc(m.name)}</b><span>${esc(m.rel || "")}, ${m.age}. ${I.ok ? `${I.cost ? `Dowry −${fmt(I.cost)} gold` : I.gain ? `Dowry +${fmt(I.gain)} gold` : "No dowry"}${m.house ? `. House ${esc(C.HOUSES[m.house].name)} becomes kin` : m.lord ? ". Binds that lord to you" : ""}.` : esc(I.why)}</span></button>`; }).join("")}`;
}
const kidLine = (s, k) => { const a = BL.kidAge(s, k); return `${k.sex === "f" ? "Daughter" : "Son"}, ${a || "under a year"}${a ? "" : ""}`; };
/* v1.4.2 (Renzio): what your heir would start with today (your blood, their teachers, their own training) and stepping down */
const xpRank = (xp, T) => { let r = 0; for (let i = 0; i < T.length; i++) if (xp >= T[i]) r = i; return r; };
function heirLine(s, k) {
  const P = BL.inheritPreview(s, k), R = C.RANKS;
  return `<p class="tiny" style="margin:0 0 6px">If ${esc(k.name.split(" ")[0])} took over today: <b>sword ${R[xpRank(P.sword, C.SWORD_XP)]}</b> · generalship ${xpRank(P.gen, C.GEN_XP) + 1}${P.necro ? ` · necromancy ${R[xpRank(P.necro, C.ART_XP)]}` : ""}<span class="dim">. Some of your skill passes in the blood; teachers and training add the rest.</span></p>`;
}
function stepDownRow(s) {
  if (!BL.canStepDown) return ""; const why = BL.canStepDown(s), k = BL.heir(s); if (!k) return "";
  return `<div class="row" style="margin-top:6px"><button class="btn center" data-a="stepdown" ${why ? "disabled" : ""}><b>${V.stepAsk ? `Tap again: ${esc(k.name.split(" ")[0])} rules from today` : "Step down"}</b><span>${why ? esc(why) : "Hand the house to your heir while you live. You retire to the hall."}</span></button></div>`;
}
function familyCard(s) {
  const D = s.dyn; if (!D) return "";
  const kids = BL.kids(s), heir = BL.heir(s), named = D.heir && BL.kidById(s, D.heir), lawH = BL.lawHeir(s);
  const sp = BL.spouse && BL.spouse(s);
  if (!kids.length && !(D.sibs || []).some(x => x.alive) && !D.wards.length && !D.regent) return sp || s.title < 4 ? `<div class="card"><h2>Your family</h2><p class="small muted" style="margin:0">${sp ? `No children yet. With ${esc(sp.name)}, they'll come.` : "No children. When you marry, they'll come, and one of them will carry the line on when you die."}${s.hero.lich ? " Not any more: the dead don't have children." : ""}</p></div>` : "";
  const rows = kids.map(k => { const a = BL.kidAge(s, k), isH = heir === k, T = BL.tutors(s, k), canEdu = a >= 6 && a < 16 && !k.ward;
    const pills = `${isH ? ` <span class="pill gold">${named === k ? "Your heir" : "Heir by law"}</span>` : ""}${k.held ? ' <span class="pill bad">Held</span>' : ""}${k.out ? ' <span class="pill">Married out</span>' : k.spouse ? ' <span class="pill good">Married</span>' : ""}${k.knows ? ' <span class="pill hollow">Knows</span>' : ""}${k.ward ? ` <span class="pill">Ward of ${esc(C.HOUSES[k.ward].name)}</span>` : ""}${k.resent >= 40 ? ' <span class="pill bad">Resentful</span>' : ""}`;
    return fold("kid-" + k.id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(kidFull(s, k))}</b><br><span class="small muted">${kidLine(s, k)}</span></span>${pills}</span>`,
      `${k.held && BL.heldBy ? `<p class="small" style="margin:0 0 4px;color:var(--bad)">${esc(BL.heldBy(s, k))}. See Your people held, under Shadows.</p>` : ""}${isH && BL.inheritPreview ? heirLine(s, k) : ""}<p class="small muted" style="margin:0 0 4px">${k.traits.length ? traitPills(k.traits, C.TRAITS) : "No marked traits yet."}${k.blood ? ' <span class="pill hollow" title="The dead and the dreaming come easier to them.">Old blood</span>' : ""}${k.touched ? ' <span class="pill">Touched by death</span>' : ""}</p>
      ${a >= 6 ? `<p class="tiny dim" style="margin:0 0 4px">${a >= 16 ? "" : "Shaping up: "}${a >= 12 && k.build && BL.buildText ? (a >= 16 ? esc(BL.buildText(k)) : esc(C.BUILDS[k.build].name)) + ". " : ""}might ${Math.round(k.pot.might)}, agility ${Math.round(k.pot.agility)}, arcana ${Math.round(k.pot.arcana)}, will ${Math.round(k.pot.will)}, presence ${Math.round(k.pot.presence)}, cunning ${Math.round(k.pot.cunning)}. Love for you ${Math.round(k.love)}.</p>` : ""}
      ${canEdu ? `<label class="lab">Taught${k.edu ? ` · ${esc(C.EDU[k.edu].name)}, by ${esc((T.find(t => t.id === k.tutor) || { name: "no one" }).name.split(",")[0])}` : ""}</label><div class="seg">${Object.keys(C.EDU).filter(e => e !== "arts" || s.origin).map(e => `<button data-a="eduopen" data-id="${k.id}" data-v="${e}" class="${k.edu === e ? "on" : ""}">${esc(C.EDU[e].name)}</button>`).join("")}</div>` : a < 6 ? `<p class="tiny dim" style="margin:0">Lessons start at six.</p>` : ""}
      ${wedBlock(s, k, isH)}
      <div class="row">${k.out ? "" : !isH || !named ? `<button class="btn center" data-a="nameheir" data-id="${k.id}" ${D.namedAt > s.turn - 4 ? "disabled" : ""}><b>Name as heir</b></button>` : ""}${s.origin && !k.knows && a >= 12 ? `<button class="btn center hollow" data-a="tell" data-id="${k.id}"><b>Tell the secret</b></button>` : ""}${a >= 7 && a < 16 && !k.ward && s.title >= 4 ? `<button class="btn center" data-a="fosteropen" data-id="${k.id}"><b>Send as a ward</b></button>` : ""}${k.ward ? `<button class="btn center" data-a="recallward" data-id="${k.id}"><b>Bring home</b></button>` : ""}</div>`, "row-fold"); }).join("");
  const sibs = (D.sibs || []).filter(x => x.alive);
  const law = s.realm && s.realm.laws ? C.LAWS.succession.opts[s.realm.laws.succession || "eldest"].name.toLowerCase() : "eldest child";
  return `<div class="card"><h2>Your family <span class="pill">Generation ${D.gen}</span></h2>
    ${D.regent ? `<p class="small" style="color:var(--warn);margin:0 0 6px">${esc(D.regent.who)} rules as regent until you come of age.</p>` : ""}
    <p class="tiny dim" style="margin:0 0 6px">When you die, or step down once they are grown, you go on as your heir: the one you name, or by your law (${esc(law)}) ${lawH ? `: now ${esc(lawH.name)}` : ""}. A passed-over child may resent it. ${s.origin ? "Only an heir who knows the secret keeps the Hollow." : ""}</p>
    ${D.elder && !D.elder.dead ? `<p class="small" style="margin:0 0 6px"><b>${esc(D.elder.name)} ${esc(D.elder.title || "")}</b> <span class="muted">${D.elder.lich ? `waits in the crypt beneath the hall, undying (${D.elder.age} years), holding the gift and teaching the art.` : `ruled before you and lives on in the hall, ${D.elder.age}.`}</span></p>${D.elder.lich ? (() => { const why = BL.canTakeGift(s); return `<button class="btn hollow" data-a="takegift" ${why ? "disabled" : ""}><b>Ask for the undying gift</b><span>${why ? esc(why) : D.elder.age >= C.LICH_DUST_AGE ? `You stop ageing. At ${D.elder.age}, ${esc(D.elder.name)} turns to dust the moment it leaves them, and the teaching ends.` : `You stop ageing. ${esc(D.elder.name)} lives on as a mortal ${D.elder.age}-year-old until age takes them.`}</span></button>`; })() : ""}` : ""}
    ${rows}${stepDownRow(s)}${sibs.length ? `<label class="lab">Brothers and sisters</label>${sibs.map(x => `<p class="small" style="margin:3px 0"><b>${esc(x.name)}</b> <span class="muted">${x.landed ? `lord of ${esc(HNm(x.landed))}` : x.resent >= 40 ? "resentful" : "at court"}</span></p>`).join("")}` : ""}
    ${s.title >= 4 ? `<label class="lab">Wards in your hall</label>${D.wards.map(w => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(w.name)}</b> <span class="muted">of ${esc(HNm(w.from))}${w.hostage ? ", a hostage in all but name" : ""}</span></span><button class="btn" style="width:auto;padding:4px 10px;margin:0" data-a="returnward" data-id="${w.id}"><b>Send home</b></button></div>`).join("") || `<p class="tiny dim" style="margin:0">None. A lord whose child grows up at your table doesn't rise against you.</p>`}${BL.wardTargets(s).length ? `<button class="btn center" data-a="wardopen"><b>Take a lord's child as a ward</b></button>` : ""}` : ""}</div>`;
}
function sheetEdu(s) {
  const k = BL.kidById(s, V.eduKid), e = V.eduKind, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!k) return close;
  const T = BL.tutors(s, k).filter(t => t.kinds.includes(e));
  return `<h2>${esc(k.name)}: ${esc(C.EDU[e].name)}</h2><p class="muted small">${esc(C.EDU[e].desc)} A better tutor teaches more, and a well-taught child often comes of age with a trait from it.</p>
  ${T.map(t => `<button class="btn" data-a="educate" data-t="${esc(t.id)}"><b>${esc(t.name)}</b><span>${t.id === "you" ? "Your own time. They'll love you for it." : t.id === "companion" ? "Your teacher." : `Skill ${t.skill}`}${t.cost ? ` · ${t.cost} gold a season` : ""}</span></button>`).join("")}${close}`;
}
function sheetFoster(s) {
  const k = BL.kidById(s, V.fosterKid), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  return `<h2>Send ${esc(k ? k.name : "")} as a ward</h2><p class="muted small">Fostered at a great house until sixteen: the house warms to you (+20), and your child learns presence and cunning, and may come home silver-tongued. If you go to war with them, your child is their hostage.</p>
  ${BL.fosterTargets(s).map(h => `<button class="btn" data-a="foster" data-h="${h}"><b>House ${esc(C.HOUSES[h].name)}</b><span>${esc(C.HOUSES[h].head)} · opinion of you ${Math.round(s.realm.houses[h].op)}</span></button>`).join("")}${close}`;
}
function sheetWard(s) {
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  return `<h2>Take a ward</h2><p class="muted small">A sworn lord's child raised at your court. A loyal lord is honoured; a doubtful or beaten one sends a hostage and resents it, but won't rebel while you hold them.</p>
  ${more("ward", BL.wardTargets(s).map(id => { const L = s.realm.hold[id].lord; return `<button class="btn" data-a="takeward" data-id="${id}"><b>${esc(L.name)}</b><span>${esc(HNm(id))} · opinion ${Math.round(L.op)}${L.op < 40 || L.kneeled ? " · would be a hostage" : ""}</span></button>`; }))}${close}`;
}
function lichCard(s) {
  if (s.hero.lich) return `<div class="card" style="border-color:#4b4285"><h2>The Lich's door</h2><p class="small muted" style="margin:0">You walked through it ${Math.floor((s.turn - (s.hero.lichAt || 0)) / 4)} years ago. You don't age. You'll have no more children. Your lords, your kin and your companion feel you growing cold, and every year someone notices you haven't changed.</p></div>`;
  if (BL.lichElder && BL.lichElder(s) && s.origin) return `<div class="card" style="border-color:#4b4285"><h2>The Lich's door</h2><p class="small muted" style="margin:0">Only one may walk through it at a time. ${esc(BL.lichElder(s).name)} holds the gift in the crypt; ask for it under Family.</p></div>`;
  if (!BL.canLich(s)) return "";
  return `<div class="card" style="border-color:#4b4285"><h2>The Lich's door ${ibtn("i-thelichsdoor5")}</h2>${itxt("i-thelichsdoor5", `Necromancy S. Stop your heart and go on without it: no more ageing, ever. The price: no more children, a little of your humanity gone every year (lords, kin and companion drift away), and the Church hunting you forever.`)}<button class="btn center hollow" data-a="lich"><b>Open the door</b><span>It never closes again.</span></button></div>`;
}
function treeCard(s) {
  const D = s.dyn; if (!D || D.rulers.length < 2 && !BL.kids(s).length) return "";
  const rows = D.rulers.map((r, i) => `<p class="${i === D.rulers.length - 1 ? "big" : ""}" style="margin:4px 0">${"&nbsp;".repeat(0)}<b>${esc(r.name)}${r.title ? " " + esc(r.title) : ""}</b> <small>Generation ${r.gen}${r.peak ? ` · ${esc(r.peak)}` : ""}${r.age ? ` · died at ${r.age}` : " · rules now"}</small></p>`).join("");
  const kids = BL.kids(s);
  return `<div class="card chron"><h2>House ${esc(s.house ? s.house.name : s.hero.name)}</h2>${rows}${kids.length ? `<p class="small muted" style="margin:6px 0 0">Children of ${esc(s.hero.name)}: ${kids.map(k => esc(k.name) + (BL.heir(s) === k ? " (heir)" : "")).join(", ")}.</p>` : ""}${(D.dead || []).length ? `<p class="tiny dim" style="margin:4px 0 0">Gone before their time: ${D.dead.map(x => esc(x.name)).join(", ")}.</p>` : ""}</div>`;
}
/* ---------- v0.5: the darkness ---------- */
const DN = () => cap1(C.DARK_NAME);
function fireCard(s) {
  const r = BL.fireRank(s); if (r < 0) return "";
  const h = s.hero, raw = C.FIRE_XP.filter(x => h.fire >= x).length - 1, next = C.FIRE_XP[raw + 1];
  return `<div class="card" style="border-color:#8a4a1f"><h2>Fire <span class="pill" style="background:#5a2a10;color:#ffcf9a">${R[r]}</span></h2>
    <div class="barrow"><span>${next ? `To ${R[raw + 1]}` : "Mastered (for now)"}</span><b>${next ? `${fmt(h.fire - C.FIRE_XP[raw])} / ${fmt(next - C.FIRE_XP[raw])}` : fmt(h.fire)}</b></div>${bar(h.fire - C.FIRE_XP[raw], next ? next - C.FIRE_XP[raw] : 1, "#d9772b")}
    ${raw > r ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Ready for ${R[raw]} rank, but your arcana only allows ${R[r]}.</p>` : ""}
    ${fold("firepowers", "Spells", C.FIRE.map((m, i) => `<p class="small" style="margin:4px 0;${i > r ? "opacity:.45" : ""}"><b>${m.rank} ${esc(m.name)}</b>${i <= r && BL.mast && BL.mast(s, "fire", i) ? ` <span class="pill good">mastered +${BL.mast(s, "fire", i)}</span>` : ""} <span class="muted">${BL.fireCost ? BL.fireCost(s, i) : m.mana} mana. ${esc(m.desc)}</span></p>`).join("") + `<p class="tiny dim" style="margin:6px 0 0">Every rank above a spell's own makes it stronger and cheaper. The Church burns witches. Anyone who sees you use it will talk. Practise it as a training action.</p>`)}</div>`;
}
function wildsCard(s) {
  const D = s.dark; if (!D || s.title < 1) return "";
  const lands = Object.keys(C.WILDLANDS).map(k => { const W = C.WILDLANDS[k], b = W.beast && s.lairs[W.beast];
    return fold("wl-" + k, `<b>${esc(cap1(W.name.replace(/^the /, "")))}</b> <span class="pill">${["", "Wild", "Deadly", "Legendary"][W.danger]}</span>${D.scouted[k] ? "" : ' <span class="pill">Unexplored</span>'}`,
      `<p class="small muted" style="margin:0 0 4px">${esc(W.desc)}</p>${W.beast ? `<p class="small" style="margin:0 0 4px">${b === 2 ? `${esc(cap1(C.CREATURES[W.beast].name))}: slain.` : b ? `${esc(cap1(C.CREATURES[W.beast].name))} lairs here. Hunt it from the Home tab.` : "Something big lives here. Nobody has found where."}</p>` : ""}${W.fossil && D.bed ? `<p class="small" style="margin:0 0 4px">Fossil beds: dig them from the Home tab.${D.ring ? " The burnt ring stands in the middle." : ""}</p>` : ""}<p class="tiny dim" style="margin:0">About ${Math.round(BL.wildsOdds(s, k) * 100)}% that a season here goes well for you.</p>`, "row-fold"); }).join("");
  const bones = D.bones.map((k, i) => { const F = C.FOSSILS[k]; const room = BL.dominion(s) - BL.hollowUsed(s); const why = !s.origin ? "You have no art." : BL.artRank(s) < F.rank ? `Needs ${R[F.rank]} necromancy.` : room < F.dom ? `Needs ${F.dom} dominion.` : s.hero.mana < F.mana ? `Needs ${F.mana} mana.` : "";
    return `<div class="co"><div class="top"><b>${esc(cap1(F.name))}</b><span class="pill">Power ${F.power}</span></div><p class="small muted" style="margin:2px 0 6px">${esc(F.desc)}</p>${s.origin ? `<button class="btn hollow" data-a="fossil" data-i="${i}" ${why ? "disabled" : ""}><b>Raise ${esc(F.raised)}</b><span>${esc(why || `${F.mana} mana, ${F.dom} dominion. No one will see.`)}</span></button>` : ""}</div>`; }).join("");
  const p = Math.round(D.pressure);
  return `<div class="card"><h2>The Wilds ${ibtn("i-thewilds6")}</h2>${itxt("i-thewilds6", `Beyond the Teeth, where the maps stop. When the Wilds press hard, beasts come down on your northern holdings.`)}
    <div class="barrow"><span>Pressure on the north</span><b>${p < 25 ? "Quiet" : p < 50 ? "Restless" : p < 75 ? "Pressing" : "Breaking"}</b></div>${bar(p, 100, p < 50 ? "#7a8a5a" : "#b5532f")}
    ${lands}${bones ? `<h3 style="margin:10px 0 4px">Bones from the Ashen Reach</h3>${bones}` : ""}
    ${s.origin && (s.hollow.skeleton > 0 || D.watch > 0) ? `<div class="co"><div class="top"><b>Dead on watch on the Teeth</b><span class="pill hollow">${fmt(D.watch)}</span></div><p class="small muted" style="margin:2px 0 6px">Skeletons walking the passes at night: fewer raids${BL.gloamActive(s) ? `, and they slow ${esc(C.DARK_NAME)}, though some are lost each season` : ""}. A shepherd might see them.</p>
      <div class="row"><button class="btn" data-a="watch" data-n="25" ${s.hollow.skeleton ? "" : "disabled"}><b>Send 25</b></button><button class="btn" data-a="watch" data-n="100" ${s.hollow.skeleton ? "" : "disabled"}><b>Send 100</b></button><button class="btn" data-a="watch" data-n="-${D.watch}" ${D.watch ? "" : "disabled"}><b>Call back</b></button></div></div>` : ""}</div>`;
}
function gloamCard(s) {
  const D = s.dark; if (!D || (!D.come && D.signs < 1 && !D.tide)) return "";
  // v1.8.11: between tides, the ebb: how many it has taken, and what the north is doing now
  if (!D.come && D.tide) { const yrs = Math.max(0, Math.floor((s.turn - (D.quiet || s.turn)) / 4)), T = D.risen && D.kind ? C.TIDES[D.kind] : null;
    return `<div class="card" style="border-color:#55606b"><h2>${esc(DN())} <span class="pill">Ebbing</span></h2><p class="small muted" style="margin:0 0 6px">${T ? `<b>${esc(cap1(T.name))} is rising.</b> ${esc(T.note)} It comes within the year.` : `Broken ${D.tide} time${D.tide > 1 ? "s" : ""}, and it will rise again: it always does, bigger each time. ${yrs ? `${yrs} quiet year${yrs > 1 ? "s" : ""} so far.` : "The north is quiet, for now."}`}</p>
      <dl class="kv"><dt>Tides broken</dt><dd>${D.tide}</dd><dt>The Watch</dt><dd>${D.warden ? "Yours: Warden of the North" : s.title >= 6 ? "The crown's" : "No one's"}${D.watch ? ` · ${fmt(D.watch)} dead on the Teeth` : ""}</dd></dl>
      ${D.log.length ? fold("gloamlog", "<b>The war in the north</b>", D.log.map(x => `<p class="small" style="margin:3px 0">${esc(x.t)} <span class="tiny dim">${esc(x.d)}</span></p>`).join(""), "row-fold") : ""}</div>`; }
  if (!D.come) return `<div class="card" style="border-color:#55606b"><h2>Something in the north</h2>${C.GLOAM_SIGNS.slice(0, D.signs).map(t => `<p class="small muted" style="margin:4px 0">${esc(t)}</p>`).join("")}</div>`;
  const act = BL.gloamActive(s), pct = D.host0 ? Math.min(100, Math.round(D.host / D.host0 * 100)) : 0;
  const fallen = D.fallen.map(id => `<div class="co"><div class="top"><b>${esc(HNm(id))}</b><span class="pill bad">Fallen</span></div><p class="small muted" style="margin:2px 0 6px">${esc(BL.ownerName(s, id))}'s, before. Gives nothing while the Gloamed hold it.</p>${act ? `<div class="row"><button class="btn" data-a="gloamgo" data-o="${id}" ${BL.men(s) ? "" : "disabled"}><b>Take it back</b><span>A battle, with ${D.warden ? "the council's levies" : "your banners"}.</span></button>${BL.fireRank(s) >= 3 ? `<button class="btn" data-a="pyre" data-o="${id}" ${s.hero.mana >= BL.fireCost(s, 3) ? "" : "disabled"} style="border-color:#8a4a1f"><b>The pyre</b><span>${BL.fireCost(s, 3)} mana. Burn them out, alone.</span></button>` : ""}</div>` : ""}</div>`).join("");
  return `<div class="card" style="border-color:#55606b"><h2>${esc(D.tide ? cap1(BL.tideOf(s).name) : DN())}${D.broken ? ' <span class="pill good">Broken</span>' : D.lost ? ' <span class="pill bad">Victorious</span>' : ""}</h2>
    ${act ? `<p class="small muted" style="margin:0 0 6px">${D.tide ? `The ${BL.tideNo(D.tide)} tide. ${esc(BL.tideOf(s).note)} ` : ""}A host about <b>${fmt(D.host)}</b> strong. Its dead have no souls: you can't raise them, and unless you burn them, half of them get up again. It takes your weakly bound dead. It grows on every holding it takes. If Kingsreach falls, or fourteen holdings, the realm is lost.</p>
      <div class="barrow"><span>Its strength since it came</span><b>${pct}%</b></div>${bar(pct, 100, "#6f7a86")}
      <dl class="kv"><dt>Holdings fallen</dt><dd>${D.fallen.length} / 14</dd><dt>Your part</dt><dd>${D.warden ? "Warden of the North" : D.credit >= 20 ? "Fighting it" : "Watching"}</dd><dt>Where it strikes</dt><dd>${esc(BL.gloamFront(s).slice(0, 3).map(HNm).join(", "))}</dd></dl>
      <button class="btn center" data-a="gloamgo" data-o="" ${BL.men(s) ? "" : "disabled"}><b>March against it</b><span>Your season and your company's.</span></button>` : `<p class="small muted" style="margin:0">${D.broken ? "It walked back into the north and lay down in the snow." : "It took the realm."}</p>`}
    ${fallen}${D.log.length ? fold("gloamlog", "<b>The war in the north</b>", D.log.map(x => `<p class="small" style="margin:3px 0">${esc(x.t)} <span class="tiny dim">${esc(x.d)}</span></p>`).join(""), "row-fold") : ""}</div>`;
}
function pickWilds(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  return `<h2>Ride into the Wilds</h2><p class="muted small">A season beyond the Teeth, alone or near enough. It's dangerous; you'll come back hurt if it goes badly.</p>
  ${Object.keys(C.WILDLANDS).map(k => { const W = C.WILDLANDS[k]; return `<button class="btn" data-a="go" data-id="wilds" data-o="${k}"><b>${esc(cap1(W.name))}</b><span>${Math.round(BL.wildsOdds(s, k) * 100)}% it goes well. ${esc(W.desc.split(". ")[0])}.</span></button>`; }).join("")}${close}`;
}
function pickDig(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  return `<h2>Dig in the Ashen Reach</h2><p class="muted small">A season of digging for the bones of ancient beasts. Raise them later from the Realm tab.</p>
  <button class="btn" data-a="go" data-id="dig" data-o="men" ${BL.men(s) >= 40 && s.gold >= 60 ? "" : "disabled"}><b>Your men, by day</b><span>40 men and 60 gold. About 45%. People will talk about the lord who digs up monsters.</span></button>
  ${s.origin ? `<button class="btn hollow" data-a="go" data-id="dig" data-o="dead" ${s.hero.mana >= 15 && s.hollow.skeleton ? "" : "disabled"}><b>Your dead, by night</b><span>15 mana. About 60%. No one sees.</span></button>` : ""}${close}`;
}
function pickGloam(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, D = s.dark, B = BL.gloamAllies(s);
  const allies = B.units.reduce((a, u) => a + u.men, 0);
  return `<h2>Fight ${esc(C.DARK_NAME)}</h2><p class="muted small">Its host: about ${fmt(D.host)}. Its army in the field is a part of that. You: ${fmt(BL.men(s))} men, and ${fmt(allies)} from ${D.warden ? "your banners and the council's houses" : "your banners"}.</p>
  <button class="btn" data-a="go" data-id="gloam" data-o=""><b>March north</b><span>Meet its army in the field. Win, and it shrinks.</span></button>
  ${D.fallen.map(id => `<button class="btn" data-a="go" data-id="gloam" data-o="${id}"><b>Take back ${esc(HNm(id))}</b><span>Win, and it's free.</span></button>`).join("")}${close}`;
}
/* ---------- v0.5 part 2: court depth ---------- */
// v1.6.0: lady lords were "his" in old text
const herFix = (s, id, txt) => { const L = s.realm && s.realm.hold[id] && s.realm.hold[id].lord; return L && L.sex === "f" ? String(txt).replace(/\bhis\b/g, "her").replace(/\bHis\b/g, "Her").replace(/\bhim\b/g, "her").replace(/\bhe\b/g, "she") : txt; };
function lordsCard(s) {
  const D = s.dep; if (!D || s.title < 4 || !BL.sworn(s).length) return "";
  const known = BL.factionsKnown(s);
  const ag = BL.sworn(s).filter(id => s.realm.hold[id].lord.agenda).map(id => { const L = s.realm.hold[id].lord, A = L.agenda, left = Math.max(0, Math.ceil((A.until - s.turn) / 4 * 10) / 10);
    return `<div class="co"><div class="top"><b>${esc(L.name)}</b><span class="pill">${esc(C.AGENDAS[A.kind].name)}</span></div><p class="small muted" style="margin:2px 0 0">${esc(cap1(BL.agendaText(s, id).slice(L.name.length + 1)))} <span class="dim">Opinion ${Math.round(L.op)} · waits ~${Math.max(1, Math.round((A.until - s.turn) / 4))} yr</span></p></div>`; }).join("");
  const fac = D.factions.map(F => known || F.known ? `<div class="co" style="border-color:#7a3a3a"><div class="top"><b>${esc(cap1(C.FACTIONS[F.kind].name))}</b><span class="pill bad">${Math.round(BL.factionPower(s, F) * 100)}% of your strength</span></div><p class="small muted" style="margin:2px 0 0">Led by ${esc(s.realm.hold[F.leader].lord.name)}, with ${F.members.filter(x => x !== F.leader).map(x => esc(s.realm.hold[x] && s.realm.hold[x].lord ? s.realm.hold[x].lord.name : "?")).join(", ")}. They want: ${esc(BL.factionDemand(s, F))} At half your strength they'll come to you with it.</p></div>`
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
  const routes = Object.keys(D.routes).map(h => `<div class="co"><div class="top"><b>House ${esc(C.HOUSES[h].name)}</b><span class="pill good">+${fmt(BL.routeIncome(s, h))}/season</span></div><button class="btn" data-a="closeroute" data-h="${h}"><b>Close it</b></button></div>`).join("");
  const T = BL.routeTargets(s), cap2 = BL.routeCap(s), n = Object.keys(D.routes).length;
  const open = n < cap2 && T.length ? fold("routeopen", "<b>Open a trade route</b>", T.map(h => { const ok = s.realm.houses[h].op >= 10 && s.gold >= BL.routeCost(s, h); return `<button class="btn" data-a="openroute" data-h="${h}" ${ok ? "" : "disabled"}><b>House ${esc(C.HOUSES[h].name)}</b><span>${fmt(BL.routeCost(s, h))} gold. About ${fmt(BL.routeIncome(s, h))} a season.${s.realm.houses[h].op < 10 ? " They won't trade with you yet." : ""}</span></button>`; }).join(""), "row-fold") : "";
  const towns = BL.guildTowns(s);
  const guilds = towns.map(id => D.guilds[id] ? `<p class="small" style="margin:3px 0"><b>${esc(HNm(id))}</b>: ${esc(C.GUILDS[D.guilds[id]].name)}. <span class="muted">${esc(C.GUILDS[D.guilds[id]].desc)}</span></p>` : fold("gu-" + id, `<b>Charter a guild in ${esc(HNm(id))}</b>`, Object.keys(C.GUILDS).map(g => `<button class="btn" data-a="charter" data-id="${id}" data-k="${g}" ${s.gold >= BL.guildCost(s) ? "" : "disabled"}><b>${esc(C.GUILDS[g].name)}</b><span>${BL.guildCost(s)} gold. ${esc(C.GUILDS[g].desc)}</span></button>`).join(""), "row-fold")).join("");
  const max = BL.loanMax(s);
  const loans = D.loans.map(l => `<div class="co"><div class="top"><b>${fmt(l.owed)} gold owed</b><span class="pill ${l.due - s.turn <= 2 ? "bad" : ""}">Due in ${Math.max(0, l.due - s.turn)} season${l.due - s.turn === 1 ? "" : "s"}</span></div><button class="btn" data-a="repay" data-id="${l.id}" ${s.gold > 0 ? "" : "disabled"}><b>Repay</b><span>As much as you can.</span></button></div>`).join("");
  return `<div class="card"><h2>Trade and coin ${ibtn("i-tradeandcoin9")}</h2>${itxt("i-tradeandcoin9", `Routes to ${cap2} houses at your rank (${n} open). War closes them.`)}${routes}${open}
    ${towns.length ? `<h3 style="margin:10px 0 4px">Guilds</h3>${guilds}` : '<p class="small muted">Hold a town to charter a guild.</p>'}
    <h3 style="margin:10px 0 4px">${esc(cap1(C.BANK.name))}</h3><p class="small muted" style="margin:0 0 6px">Bankers from ${esc(C.BANK.from)}. ${Math.round(C.BANK.rate * 100)}% a season, due in two years. They remember who pays. Your standing with them: ${D.credit >= 60 ? "good" : D.credit >= 30 ? "fair" : D.credit >= 15 ? "poor" : "none"}. Debts pass to your heir.</p>${loans}
    ${max >= 100 && D.credit >= 15 ? `<div class="row"><button class="btn" data-a="borrow" data-n="${Math.round(max / 4)}"><b>Borrow ${fmt(Math.round(max / 4))}</b></button><button class="btn" data-a="borrow" data-n="${max}"><b>Borrow ${fmt(max)}</b></button></div>` : ""}</div>`;
}
function pickHuntGuest(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, G = BL.huntGuests(s);
  // v1.8.34: pages (your lords, the great houses); an accident is a small link under a lord who thinks little of you
  const row = g => { const L = g.key.startsWith("x:") ? s.realm.hold[g.key.slice(2)].lord : null, W = g.key.startsWith("h:") ? s.realm.houses[g.key.slice(2)] : null;
    return `<button class="btn" data-a="go" data-id="hunt_guest" data-o="${g.key}"><b>${esc(g.name)}</b><span>${L ? `Opinion ${Math.round(L.op)}` : W ? `House ${esc(C.HOUSES[g.key.slice(2)].name)} · opinion ${Math.round(W.op)}` : ""}</span></button>${L && L.op < 40 ? `<button class="chip hollow" data-a="go" data-id="hunt_guest" data-o="${g.key}" data-acc="1" style="margin:-4px 0 10px">…and arrange an accident (murder: if noticed, every lord fears you)</button>` : ""}`; };
  const lo = G.filter(g => g.key.startsWith("x:")), ho = G.filter(g => !g.key.startsWith("x:"));
  return `<h2>Ride to hounds</h2><p class="muted small">${BL.huntCost(s)} gold. Your guest's opinion rises. Hunts are where accidents happen, to anyone.</p>
  ${ptabs("hunt", [["lords", "Your lords", more("hunt", lo.slice().sort((a, b) => s.realm.hold[a.key.slice(2)].lord.op - s.realm.hold[b.key.slice(2)].lord.op).map(row)), lo.length], ["houses", "Great houses", ho.map(row).join(""), ho.length]])}${close}`;
}
function commandCard(s) {
  return `<div class="card"><h2>Command</h2><div class="row" style="gap:6px"><input type="text" id="cmdbox" maxlength="60" placeholder="train, feast, hunt with talbrook, end…" autocomplete="off" autocapitalize="none" style="flex:1"><button class="btn" data-a="cmd" style="flex:0 0 auto;min-width:64px"><b>Go</b></button></div>${V.cmdMsg ? `<p class="small muted" style="margin:6px 0 0">${esc(V.cmdMsg)}</p>` : ""}</div>`;
}
function sheetCouncil(s) {
  const k = V.councilSeat, K = s.court, nm = BL.seatName(s, k), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const comp = s.companion && s.companion.alive && !Object.values(K.seats).some(c => c && c.companion);
  return `<h2>Choose a ${esc(nm.toLowerCase())}</h2><p class="muted small">${esc(C.SEATS[k].desc)} You only see what people show you; an audit or your spymaster finds the rest.</p>
  ${comp ? `<div class="co" style="border-color:#4b4285"><div class="top"><b>${esc(s.companion.name)}</b><span class="pill hollow">Under cover</span></div><p class="small muted" style="margin:2px 0 6px">To the court, a ${esc(nm.toLowerCase())} like any other. To you, your teacher: faster necromancy, lore, and suspicion that fades. No wages. Skill about ${Math.min(8, 3 + Math.floor(s.companion.bond / 25))}.</p><button class="btn center hollow" data-a="appoint" data-k="${k}" data-id="companion"><b>Seat ${esc(s.companion.name)}</b></button></div>` : ""}
  ${BL.captainCands ? (() => { const L = BL.captainCands(s, k).sort((a, b) => b.skill - a.skill || b.op - a.op).slice(0, 5); return L.length ? `<h3 class="sub">Your captains</h3>${L.map(x => `<div class="co"><div class="top"><b>${esc(x.cap.name)}</b><span class="pill">Skill ${x.skill}</span></div><p class="small muted" style="margin:2px 0 6px">Captain of ${esc(x.co.name)} (command ${x.cap.skill}). Bond: ${esc(C.BOND_TIERS.filter(t => (x.cap.bond || 0) >= t.at).pop().name.toLowerCase())}, so opinion of you starts at ${x.op}. ${fmt(Math.round((10 + x.skill * 6) * (s.title >= 6 ? 2 : 1)))} gold a season. A sergeant takes the company.</p><button class="btn center" data-a="appoint" data-k="${k}" data-id="cap:${x.cap.id}"><b>Give them the seat</b></button></div>`).join("")}<h3 class="sub">At court</h3>` : ""; })() : ""}
  ${(K.cands[k] || []).map(c => `<div class="co"><div class="top"><b>${esc(c.name)}</b><span class="pill">Skill ${c.skill}</span></div><p class="small muted" style="margin:2px 0 4px">${esc(cap1(c.src))}. ${fmt(Math.round((10 + c.skill * 6) * (s.title >= 6 ? 2 : 1)))} gold a season.</p><p style="margin:0 0 6px">${traitPills(BL.candTraits(c), C.COUNCIL_TRAITS) || '<span class="small dim">Nothing notable on the surface.</span>'}</p><div class="row"><button class="btn center" data-a="cand" data-kind="cou" data-seat="${k}" data-id="${c.id}"><b>About them</b></button><button class="btn center" data-a="appoint" data-k="${k}" data-id="${c.id}"><b>Appoint ${esc(c.name.split(" ")[0])}</b></button></div></div>`).join("") || `<p class="muted">No one suitable at court this year.</p>`}${close}`;
}
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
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
function candFile(s) {
  const d = V.cand || {}, K = s.court; let c, role, skillTxt, rank, tells = [], plain = [], src, acc;
  if (d.kind === "wall") { c = (K.wallC || []).find(x => x.id === +d.id); if (!c) return "<p class='muted'>They've left court.</p>"; role = "the Pillars"; acc = ACCOLADES.wall;
    skillTxt = `<dt>Sword</dt><dd>${C.RANKS[c.sword]} rank</dd><dt>Command</dt><dd>${c.skill} of 10</dd>`; rank = c.sword;
    if (c.flaw !== "none" && !c.flawKnown) tells.push(c.flaw); if (c.con !== "pragmatic" && !c.conKnown) tells.push(c.con);
    if (c.conKnown) plain.push(C.CONSCIENCE[c.con].name); if (c.flawKnown) plain.push(C.FLAWS[c.flaw].name); }
  else { c = (K.cands[d.seat] || []).find(x => x.id === +d.id); if (!c) return "<p class='muted'>They've left court.</p>"; role = BL.seatName(s, d.seat).toLowerCase(); acc = ACCOLADES[d.seat] || ACCOLADES.hand;
    skillTxt = `<dt>${esc(SEAT_SKILL[d.seat] || "Skill")}</dt><dd>${c.skill} of 10</dd>`; rank = c.skill;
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
  return `<h2>${esc(c.name)}</h2><p class="small muted" style="margin:0 0 8px">${esc(cap1(c.src))}${c.age ? `, ${c.age}` : ""}. For ${esc(role)}.</p>
    <dl class="kv">${skillTxt}</dl>
    <h3 class="sub">Known for</h3>${lines.map(l => `<p class="small" style="margin:2px 0">· ${esc(l)}.</p>`).join("")}
    <h3 class="sub">Why they'd fit</h3><p class="small" style="margin:2px 0">${esc(fit)}</p>
    <h3 class="sub">What people say</h3>${story.map(l => `<p class="small muted" style="margin:2px 0">${esc(l)}</p>`).join("")}
    ${(c.found || []).length ? `<h3 class="sub">What you've found out</h3>${c.found.map(f => `<p class="small" style="margin:2px 0"><b>${esc(f.by)}:</b> ${esc(f.t)}</p>`).join("")}` : ""}
    ${plain.length ? `<p style="margin:8px 0 0">${plain.map(p => `<span class="pill">${esc(p)}</span>`).join(" ")}</p>` : `<p class="tiny dim" style="margin:8px 0 0">Your spymaster, asking around or reading their mind would tell you more.</p>`}
    <button class="btn center" data-a="candback" style="margin-top:14px"><b>Back</b></button>`;
}
// v1.8.15 (Renzio): a Pillar's own page: who they are now, their weapon, what they did before, and their time in your Pillars
function sheetPillar(s) {
  const K = s.court, w = K && K.wall.find(x => x.id === V.pid), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!w) return `<h2>The Pillars</h2><p class="muted small">They're no longer among your Pillars.</p>${back}`;
  const a = BL.armsOf(w), pg = BL.bookPageOf ? BL.bookPageOf(s, w) : null;   // v1.8.16 (Renzio): deeds live in the Book, not on the page
  return `<h2>${esc(w.name)}</h2><p class="small muted" style="margin:0 0 8px">${w.keeper ? "First Pillar. " : ""}${BL.wallTier(w.bond)}${w.knows ? ". Knows what you are" : ""}.</p>${bar(w.bond, 100, "#d8ac3c")}
    ${ptabs("pillar", [["who", "Who", `    <dl class="kv"><dt>Sword</dt><dd>${C.RANKS[w.sword]}</dd>${BL.buildText ? `<dt>Build</dt><dd>${esc(BL.buildText(w))}${C.BUILDS[BL.buildOf(w)].desc ? ` <span class="dim small">· ${esc(C.BUILDS[BL.buildOf(w)].desc)}</span>` : ""}</dd>` : ""}<dt>Weapon</dt><dd>${esc(BL.armsText(a))} <span class="dim">· ${esc(BL.armsTag(a))}</span></dd>${a.note ? `<dt></dt><dd class="small muted">${esc(a.note)}</dd>` : ""}<dt>Command</dt><dd>${w.skill}</dd><dt>Bond</dt><dd>${Math.round(w.bond)} (${BL.wallTier(w.bond)})</dd><dt>Conscience</dt><dd>${w.conKnown ? esc(C.CONSCIENCE[w.con].name) : "unknown"}</dd><dt>Flaw</dt><dd>${w.flawKnown ? esc(C.FLAWS[w.flaw].name) : "unknown"}</dd>${w.age ? `<dt>Age</dt><dd>${w.age}</dd>` : ""}</dl>
    ${BL.postOf ? (() => { const cur = BL.postOf(s, w), kp = BL.keeperOf(s), fam = BL.hasFamily(s);
      return `<h3 class="sub" style="margin-top:16px">Post ${ibtn("i-post")}</h3>${itxt("i-post", "At your side they ride with you in battle and stop knives. With your family they guard your heir and spouse. In the yard they drill (slow sword progress) and your own keep holds out longer under siege. Your First Pillar arranges the posts unless you set one yourself.")}<p class="small muted" style="margin:0 0 6px">${cur === "away" ? "Away on your business." : `${esc(C.POSTS[cur].name)}${w.postSet ? ", where you put them" : `, where ${kp && !w.keeper ? esc(kp.name) : "the Pillars"} put them`}.`}</p>
      ${w.held && BL.heldBy ? `<p class="small" style="color:var(--bad)">${esc(BL.heldBy(s, w))}. See Your people held, under Shadows.</p>` : ""}${cur === "away" ? "" : `<div class="row">${["you", "family", "yard"].map(p => `<button class="btn center${cur === p && w.postSet ? " primary" : ""}" data-a="post" data-id="${w.id}" data-p="${p}" ${p === "family" && !fam ? "disabled" : ""}><b>${esc(C.POSTS[p].short)}</b>${p === "family" && !fam ? "<span>No family yet</span>" : cur === p ? "<span>Here now</span>" : ""}</button>`).join("")}</div>${w.postSet ? `<button class="btn center" data-a="post" data-id="${w.id}" data-p="auto"><b>Let ${kp && !w.keeper ? esc(kp.name.replace(/^(Ser|Dame) /, "")) : "the Pillars"} decide</b></button>` : ""}`}`; })() : ""}
`], ["story", "Their story", `    <h3 class="sub" style="margin-top:4px">Before the Pillars</h3>${BL.beforeDeeds(w).map(l => `<p class="small" style="margin:3px 0">· ${esc(cap1(l))}</p>`).join("")}
    <h3 class="sub" style="margin-top:16px">In your Pillars</h3><p class="small" style="margin:3px 0">${pg && !pg.old ? `Sworn ${esc(pg.sworn)}, to ${esc(pg.ruler)}.` : "Sworn before the Book was kept."} ${esc(cap1(w.why || (pg && pg.why) || ""))}</p>
    <p class="small muted" style="margin:3px 0">${w.battles ? `Rode in ${w.battles} battle${w.battles === 1 ? "" : "s"} at your side.` : "No battles at your side yet."}</p>
    <button class="btn center" data-a="sheet" data-s="book"><b>Their deeds, in the Book of Pillars</b><span>${pg && pg.deeds.length ? `${pg.deeds.length} written` : "Nothing written yet"}</span></button>
`], ["orders", "Orders", `    <div class="row" style="margin-top:0"><button class="btn center" data-a="wallgift" data-id="${w.id}" ${w.gift > s.turn - 4 ? "disabled" : ""}><b>A gift</b><span>60 gold</span></button>${!w.conKnown || !w.flawKnown ? `<button class="btn center" data-a="vet" data-id="${w.id}" data-h="spy" ${K.seats.spymaster && !w.spied ? "" : "disabled"}><b>Spymaster</b><span>Look into them</span></button>` : ""}${!w.keeper && K.wall.length > 1 ? `<button class="btn center" data-a="keeper" data-id="${w.id}"><b>Make First Pillar</b></button>` : ""}</div>${sparBtn(s, "wall:" + w.id)}${pillarMisBtn(s, w)}
    ${V.relAsk === w.id ? `<div class="co" style="border-color:var(--bad);margin-top:14px"><p class="small" style="margin:0 0 8px">Release ${esc(w.name)} from vows meant for life? ${w.sex === "f" ? "She" : "He"} leaves your service, and the Book keeps ${w.sex === "f" ? "her" : "his"} page.</p><div class="row"><button class="btn center" data-a="wallrelease" data-id="${w.id}" style="border-color:var(--bad)"><b>Yes, release</b></button><button class="btn center" data-a="relno"><b>Keep them</b></button></div></div>` : `<button class="btn center" data-a="relask" data-id="${w.id}" style="margin-top:14px;border-color:var(--bad)"><b>Release from the Pillars</b></button>`}`]], { always: 1, first: "who" })}${back}`;
}
// 16 Dec (Renzio): send a Pillar on a mission from their own page
function pillarMisBtn(s, w) {
  if (!s.intr || !BL.operatives) return "";
  const ref = "wall:" + w.id, types = Object.keys(C.MISSIONS).filter(k => BL.operatives(s, k).some(o => o.ref === ref) && BL.missionTargets(s, k).length);
  const why = w.held ? "Held by another house." : w.away ? "Away on a mission." : !types.length ? "Nothing they can do right now." : `${types.map(k => C.MISSIONS[k].name).join(", ")}. Or ride as escort when you send an agent.`;
  return `<button class="btn" data-a="wallmis" data-id="${w.id}" ${types.length && !w.away && !w.held ? "" : "disabled"}><b>Send on a mission</b><span>${esc(why)}</span></button>`;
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
    ${p.end ? `<p class="small" style="margin:4px 0;${p.black ? "color:var(--bad)" : ""}"><b>${esc(p.end.t)}</b></p>` : ""}`);
  return `<h2>The Book of Pillars ${ibtn("i-book")}</h2>${itxt("i-book", "Every knight who swore to your Pillars: when and why they were sworn, and what they did in your service. Kept for as long as your line lasts.")}
    ${live.length ? `<h3 class="sub">Standing</h3>${live.map(page).join("")}` : ""}${gone.length ? `<h3 class="sub">Gone</h3>${gone.map(page).join("")}` : ""}${close}`;
}
function wallCandCard(s, w) {
  const K = s.court;
  return `<div class="co"><div class="top"><b>${esc(w.name)}</b><span class="pill">Sword ${C.RANKS[w.sword]}</span></div><p class="small muted" style="margin:2px 0 4px">${esc(cap1(w.src))}. ${BL.buildText ? esc(BL.buildText(w)) + ". " : ""}Command ${w.skill}. ${w.conKnown ? `${esc(C.CONSCIENCE[w.con].name)}.` : "Conscience unknown."} ${w.flawKnown ? `${esc(C.FLAWS[w.flaw].name)}.` : "Flaw unknown."}</p>
    <div class="row"><button class="btn center" data-a="cand" data-kind="wall" data-id="${w.id}"><b>About them</b></button><button class="btn center" data-a="vet" data-id="${w.id}" data-h="spy" ${K.seats.spymaster && !w.spied ? "" : "disabled"}><b>Spymaster</b><span>${K.seats.spymaster ? "Free" : "No spymaster"}</span></button><button class="btn center" data-a="vet" data-id="${w.id}" data-h="ask" ${w.asked || s.gold < 40 ? "disabled" : ""}><b>Ask around</b><span>40 gold</span></button>${BL.mindRank(s) >= 0 && (!w.conKnown || !w.flawKnown) ? `<button class="btn center hollow" data-a="mind" data-k="wc:${w.id}" data-p="0" ${s.hero.mana < C.MIND[0].mana ? "disabled" : ""}><b>Read their mind</b><span>${C.MIND[0].mana} mana${s.hero.mana < C.MIND[0].mana ? ` · you have ${Math.floor(s.hero.mana)}` : ""}</span></button>` : ""}<button class="btn center primary" data-a="swear" data-id="${w.id}"><b>Swear them in</b></button></div></div>`;
}
// v1.8.6 (Renzio): one section per road to a Pillar, your own people first, wandering knights last
function sheetWall(s) {
  const K = s.court, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const own = K.wallC.filter(w => w.capId || w.ownId), kin = K.wallC.filter(w => w.fromLord), leg = K.wallC.filter(w => w.legend), wand = K.wallC.filter(w => !w.capId && !w.ownId && !w.fromLord && !w.legend);
  const M = wallMore(s), notYet = (() => { const L = s.companies.filter(co => co.captain && co.men > 0 && (co.captain.sword || 0) < 3).sort((a, b) => (b.captain.sword || 0) - (a.captain.sword || 0) || b.captain.skill - a.captain.skill); return L.length ? `<p class="tiny dim" style="margin:8px 0 2px">Not ready yet: they can swear once they reach B with the sword.</p>${L.map(co => `<div class="hrow small" style="margin:4px 0;opacity:.7"><span class="grow"><b>${esc(co.captain.name)}</b> <span class="dim">· ${esc(co.name)} · command ${co.captain.skill}</span></span><span class="pill">Sword ${C.RANKS[co.captain.sword || 0]} · needs B</span></div>`).join("")}<p class="tiny dim" style="margin:2px 0 0">Spar with them when you train your sword: they learn from you.</p>` : ""; })();
  const sec = (title, n, body) => `<section class="wsec"><h3 class="wsec-h">${title}${n ? ` <span class="pill">${n} ready</span>` : ""}</h3>${body}</section>`;
  const cards = L => L.map(w => wallCandCard(s, w)).join("");
  return `<h2>The Pillars ${ibtn("i-wallc")}</h2>${itxt("i-wallc", "Sword B or better. Conscience and flaws stay hidden until you look into them (not for your own people you've served with). A zealot or greedy guard who learns what you are is a danger; a friend is not.")}
  ${ptabs("wall", [   // v1.8.34: the four sections are pages now
    ["own", "Your people", cards(own) + (notYet || "") + (!own.length && !notYet ? `<p class="tiny dim" style="margin:0">Captains, lieutenants and veterans of yours join here once they reach B with the sword.</p>` : "") || `<p class="tiny dim">None yet.</p>`, own.length],
    ["kin", "Lords' children", (kin.length || M.lordH) ? cards(kin) + M.lordH : "", kin.length],
    ["leg", "Legends", (leg.length || M.legH) ? cards(leg) + M.legH : "", leg.length],
    ["wand", "Wanderers", cards(wand) || `<p class="tiny dim" style="margin:0">None this year.</p>`, wand.length]], { always: true })}${close}`;
}
// v1.8.6 (Renzio): Pillars from your lords' families, and the legendary knights of the great houses
function wallMore(s) {
  const K = s.court, full = K.wall.length >= BL.wallSeats(s), rk = BL.mindRank(s);
  const lords = (BL.sworn(s) || []).map(id => ({ id, L: s.realm.hold[id].lord })).filter(x => x.L && !x.L.childPillar && !K.wallC.some(w => w.fromLord === x.id)).sort((a, b) => b.L.op - a.L.op).slice(0, 6);
  const lordH = lords.length ? `<p class="tiny dim" style="margin:8px 0 6px">Ask a sworn lord for a son or daughter. The lord is honoured (+10) and rarely rebels while their child guards you, but the child's loyalty is split.</p><div class="row" style="flex-wrap:wrap;gap:6px">${lords.map(x => `<button class="chip" data-a="lordsword" data-id="${x.id}" ${x.L.op < 40 ? "disabled" : ""}>${esc(x.L.name)} <span class="dim">${x.L.op < 40 ? "won't" : `op ${Math.round(x.L.op)}`}</span></button>`).join("")}</div>` : "";
  const legs = BL.legendKnights ? BL.legendKnights(s).filter(l => l.st.status !== "yours" && !K.wallC.some(w => w.legend === l.id)) : [];
  const legH = legs.length ? `<p class="tiny dim" style="margin:0 0 6px">Ask their house (gold, and their goodwill), or beat them in a duel: some swear to whoever beats them.${full ? " Every seat is taken: free one first." : ""}</p>${legs.map(l => { const H = s.realm.houses[l.house], c = BL.legendCost(s, l.id), p = BL.legendAskOdds(s, l.id), pm = rk >= 2 ? BL.legendAskOdds(s, l.id, 1) : 0, wait = l.st.askT != null && s.turn - l.st.askT < 4, dw = l.st.duelT != null && s.turn - l.st.duelT < 4;
    return `<div class="co"><div class="top"><b>${esc(l.name)}</b><span style="display:flex;gap:6px;align-items:center;flex-shrink:0"><span class="pill">Sword ${C.RANKS[l.sword]}</span><button class="chip" data-a="legend" data-id="${l.id}">Details</button></span></div><p class="small" style="margin:2px 0 6px"><b>${esc(cap1(l.title))}</b> <span class="muted">· House ${esc(C.HOUSES[l.house].name)}${BL.buildText ? ` · ${esc(C.BUILDS[BL.buildOf(legP(l))].name)}` : ""}</span></p>
    <div class="row"><button class="btn center" data-a="legask" data-id="${l.id}" data-m="0" ${full || wait || s.gold < c ? "disabled" : ""}><b>Ask House ${esc(C.HOUSES[l.house].name)} · ${Math.round(p * 100)}%</b><span>${wait ? "Asked this year" : `${fmt(c)} gold`}</span></button>${rk >= 2 ? `<button class="btn center hollow" data-a="legask" data-id="${l.id}" data-m="1" ${full || wait || s.gold < c || s.hero.mana < BL.mindCost(s, 2) ? "disabled" : ""}><b>Ask, leaning on minds · ${Math.round(pm * 100)}%</b><span>+${BL.mindCost(s, 2)} mana</span></button>` : ""}</div>
    <button class="btn" data-a="legduel" data-id="${l.id}" ${dw ? "disabled" : ""}><b>Challenge ${esc(l.name.split(" ")[1])} to a duel</b><span>${dw ? "Not again this year." : `To the yield. ${l.con === "ruthless" ? "Half the time, a ruthless one swears to whoever beats them." : "Win, and they swear to you."}`}</span></button></div>`; }).join("")}` : "";
  return { lordH, legH };
}
// v1.8.19 (Renzio): unseat a sworn lord and place someone you trust; or trade keeps and live in his seat
function sheetUnseat(s) {
  const id = V.unseatId, r = s.realm.hold[id], L = r && r.lord, back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  if (!L || r.liege !== "you") return `<h2>Unseat a lord</h2><p class="small muted">There's no lord of yours there now.</p>${back}`;
  const causes = BL.unseatCauses(s, id), sw = BL.swapOk(s, id), seat = BL.seatOf(s);
  return `<h2>${esc(L.name)} ${ibtn("i-unseat")}</h2>${itxt("i-unseat", "Unseat a lord and grant the keep to someone you trust: a knight of yours, a Pillar, a councillor, or your kin. New lords have no roots for about two years (half the levies). With cause, the others shrug; by decree, they all wonder if they're next. A lord who likes you can be bought out.")}
    <p class="small muted" style="margin:0 0 6px">${esc(HNm(id))} · opinion ${Math.round(L.op)}${L.dominated ? " · your puppet (the puppet sheet can make him step down)" : ""}</p>
    ${causes.length ? `<p class="small" style="margin:0 0 6px"><b>Cause:</b> ${causes.map(esc).join("; ")}.</p>` : `<p class="small muted" style="margin:0 0 6px">No cause yet: a refused summons, a rising, a faction he leads, or a secret of his in your ledger would be one.</p>`}
    ${BL.unseatOpts(s, id).map(o => `<button class="btn" data-a="unseat" data-id="${id}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.name.replace("him", L.sex === "f" ? "her" : "him"))}</b><span>${esc(o.why || o.desc)}</span></button>`).join("")}
    <h3 class="sub" style="margin-top:14px">Trade seats</h3><button class="btn" data-a="swapseat" data-id="${id}" ${sw ? "disabled" : ""}><b>Trade ${esc(seat ? HNm(seat) : "your keep")} for ${esc(HNm(id))}</b><span>${esc(sw || `${L.name} and ${L.sex === "f" ? "her" : "his"} family take ${seat ? HNm(seat) : "your keep"}; you live in ${HNm(id)} and muster its levies. ${L.dominated ? "Your puppet won't mind." : "He'll mind a little."}`)}</span></button>${back}`;
}
function sheetGrant(s) {
  const id = V.grantId, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  return `<h2>Grant ${esc(HNm(id))} ${ibtn("i-grant")}</h2><p class="muted small" style="margin:0 0 6px">Whoever you choose becomes its lord, sworn to you.</p>${itxt("i-grant", "You lose its rents (you get 12% dues). A new lord has no roots: half its levies answer at first, all in about two years (not if they were already its castellan). Proud lords grumble at new men.")}
  ${(() => { const G = BL.grantees(s), grp = k => G.filter(g => g.kind === k).map(g => `<button class="btn" data-a="grant" data-who="${g.id}"><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></button>`).join("");   // v1.8.34: pages
    const kn = G.filter(g => g.kind === "knight").length, knR = G.filter(g => g.kind === "knight").map(g => `<button class="btn" data-a="grant" data-who="${g.id}"><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></button>`);
    return (kn ? "" : `<p class="tiny dim" style="margin:0 0 6px">No knights of your own yet. Knight a captain, lieutenant or veteran first (Army tab), or on the field after a battle you lead.</p>`) + ptabs("grant", [["knight", "Your knights", more("grant", knR), kn], ["kin", "Your kin", grp("kin"), G.filter(g => g.kind === "kin").length], ["stranger", "Others", grp("stranger"), G.filter(g => g.kind === "stranger").length]]); })()}${close}`;
}
function throneCard(s) {
  const K = s.crown; if (!K || s.title >= 6) return s.title >= 6 ? `<div class="card" style="border-color:#6d5a2a"><h2>The throne</h2><p class="small muted" style="margin:0">You sit it. Every great house is sworn to you now, and every one of them is counting your mistakes.</p></div>` : "";
  let t;
  if (K.succ) t = `War of succession. Claimants: ${Object.keys(K.succ.claims).map(c => `<b>${esc(K.succ.claims[c].name)}</b>${K.backing === c ? " (your side)" : ""}`).join(", ")}. About ${K.succ.left} season${K.succ.left === 1 ? "" : "s"} before it's decided.${K.backing === "you" ? ` To win: hold Kingsreach with at least two great houses on your side (now ${BL.acclaimers(s).length}).` : ""}`;
  else if (K.vacant) t = `The throne stands empty. ${s.title >= 5 ? `Take Kingsreach, or win four great houses (now ${BL.acclaimers(s).length}) and they'll offer it to you.` : "A High Lord could take it."}`;
  else t = `${esc(K.king.name)} reigns at Kingsreach${K.house === "caddoc" ? ", and coughs blood" : ""}.${BL.royalMatch(s) && K.house === "caddoc" ? (K.heirDead ? " His son is dead: when he goes, the crown passes through your spouse to you." : ` You married into his house. If ${esc(K.heir)} dies before him, the crown passes to you.`) : ""} ${s.title >= 5 ? "As a High Lord you could march on Kingsreach itself. Usurpers aren't loved." : "When he dies, the great houses will fight over the crown."}`;
  return `<div class="card"><h2>The throne</h2><p class="small muted" style="margin:0">${t}</p>${K.succ && !K.backing ? `<div class="row">${Object.keys(K.succ.claims).map(c => `<button class="btn" data-a="back" data-c="${c}"><b>Declare for ${esc(K.succ.claims[c].name.split(",")[0])}</b></button>`).join("")}${s.title >= 5 || (K.claim && s.title >= 4) ? `<button class="btn" data-a="back" data-c="you"><b>Press your own claim</b></button>` : ""}</div>` : ""}</div>`;
}
function lawsCard(s) {
  const L = s.realm.laws;
  return `<div class="card">${fold("laws", `<b>Your laws</b> <span class="small muted">${Object.keys(C.LAWS).map(k => C.LAWS[k].opts[L[k]].name).join(" · ")}</span>`, Object.keys(C.LAWS).map(k => { const law = C.LAWS[k], lock = BL.lawLocked(s, k);
    return `<label class="lab">${esc(law.name)}${lock ? " · changed this year" : ""}</label><div class="seg">${Object.keys(law.opts).map(o => `<button data-a="law" data-k="${k}" data-v="${o}" class="${L[k] === o ? "on" : ""}" ${lock && L[k] !== o ? "disabled" : ""}>${esc(law.opts[o].name)}</button>`).join("")}</div><p class="tiny dim" style="margin:4px 0 0">${esc(law.opts[L[k]].desc || "")}</p>`; }).join("") + `<p class="tiny dim">Taxes and levies apply to holdings you rule directly. Each law can change once a year.</p>`)}</div>`;
}
function holdingRow(s, id) {
  const r = s.realm.hold[id], H = C.HOLDINGS[id], mine = r.liege === "you", T = BL.warTargets(s).includes(id);
  const liege = mine ? (r.lord ? "Sworn to you" : "Yours") : `House ${C.HOUSES[r.liege].name}`;
  const lordTxt = r.lord ? r.lord.name : mine ? "You" : C.HOUSES[r.liege].head;
  const D = !mine ? BL.defenders(s, id) : null;
  const acts = [];
  if (s.title >= 4 && T) acts.push(`<button class="btn" data-a="waropen" data-id="${id}"><b>March on ${esc(HNm(id))}</b><span>Takes your season. ~${fmt(D.field)} would ride out to meet you.</span></button>`);
  if (s.title >= 4 && T && r.lord && !H.seat) acts.push(`<button class="btn" data-a="schemeopen" data-id="${id}"><b>Turn ${esc(r.lord.name)}</b><span>Bribe ${Math.round(BL.turnChance(s, id, "bribe") * 100)}% for ${fmt(BL.bribeCost(s, id))} gold${BL.turnChance(s, id, "threat") ? `, threaten ${Math.round(BL.turnChance(s, id, "threat") * 100)}%` : ""}.</span></button>`);
  if (s.title >= 4 && T && BL.sworn(s).length) acts.push(`<button class="btn" data-a="sendopen" data-target="holding:${id}"><b>Send a lord against it</b></button>`);
  if (BL.nightOpen(s) && !mine && BL.nightTargets(s, "haunt").includes(id)) acts.push(`<button class="btn hollow" data-a="nightopen" data-id="${id}"><b>A night visit</b><span>Haunt, rob or terrorise ${esc(HNm(id))}${r.haunt ? ` (haunted ${r.haunt} of 3)` : ""}.</span></button>`);
  acts.unshift(`<button class="btn" data-a="keep" data-id="${id}"><b>Everything about ${esc(HNm(id))}</b><span>Distance, siege picture, and all you can do there</span></button>`);
  return fold("ho-" + id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(HNm(id))}</b>${H.seat ? ' <span class="pill gold">Seat</span>' : ""}${r.trouble ? ' <span class="pill bad">Trouble</span>' : ""}${r.fled ? ' <span class="pill hollow">Lord fled</span>' : ""}</span><span class="small" style="color:${mine ? "var(--gold)" : "var(--soft)"}">${esc(liege)}</span></span>`,
    `<dl class="kv"><dt>Lord</dt><dd>${esc(lordTxt)}${r.lord && mine ? ` (${BL.opTier(r.lord.op).toLowerCase()})` : ""}</dd><dt>Kind</dt><dd>${esc(C.KIND_NAMES[H.kind])}, ${esc(C.TERRAIN[H.terrain].name.toLowerCase())}</dd><dt>Walls</dt><dd>${esc(C.WALLS[BL.wallsOf(s, id)].name)}</dd><dt>Levies</dt><dd>${fmt(r.levy)}</dd><dt>Wealth</dt><dd>${esc(C.RESOURCES[C.HOLDING_RES[id]].name)}</dd>${r.scar >= 0.05 ? `<dt>War scars</dt><dd>-${Math.round(r.scar * 100)}% yield</dd>` : ""}${BL.bladesAt(s, id).length ? `<dt>Starfall blade</dt><dd>${esc(BL.bladesAt(s, id).map(b => C.BLADES[b].name).join(", "))}</dd>` : ""}${H.q && H.q > 1 ? `<dt>Known for</dt><dd>its swordsmen</dd>` : ""}${mine && !r.lord ? `<dt>Rents</dt><dd>${fmt(BL.holdingGold(s, id))} gold a season</dd>` : ""}</dl>${id === "starcrest" ? `<p class="small muted" style="margin:4px 0">House Halloran's seat, where a star fell. Embertide waits for a worthy Starbearer.</p>` : ""}${acts.join("")}`, "row-fold");
}
// v1.8.20 (Renzio: "I keep closing this to look at the realm map"): a keep's own page, from the map or any list of targets:
// what it is, who holds it, how far from your seat, its siege picture, and everything you can do there
function keepDist(s, id) {
  const from = (BL.seatOf && BL.seatOf(s)) || BL.start(s).grant, A = C.HOLDINGS[from], B = C.HOLDINGS[id];
  if (!A || !B || from === id) return from === id ? "Your seat." : "";
  const d = Math.hypot(A.x - B.x, A.y - B.y), days = Math.max(1, Math.round(d / 14)), same = A.prov === B.prov;
  return `${days} day${days > 1 ? "s" : ""}' ride from ${HNm(from)}${same ? ", in the same province" : `, in ${C.PROVINCES[B.prov].name}`}.`;
}
// v1.8.30 (Renzio): every keep's source, with what it does and its own building
const srcPill = id => { const k = BL.srcOf ? BL.srcOf(id) : C.HOLDING_RES[id], R0 = C.RESOURCES[k] || { name: k }; return `<span class="pill ${k === "gold" ? "gold" : ""}" data-srcpill="${esc(k)}">${esc(R0.name)}</span>`; };
const srcBuildTxt = (s, id) => { const b = BL.srcBuilding && BL.srcBuilding(id); if (!b) return ""; const st = s.realm.hold[id].build && s.realm.hold[id].build[b]; return ` Its building: ${C.BUILDINGS[b].name}${st === 1 ? " (built)" : st && st.left ? ` (${st.left} season${st.left === 1 ? "" : "s"} left)` : ""}.`; };
const srcLine = (s, id) => BL.srcText ? `<div class="small" style="margin-top:2px">${srcPill(id)} <span class="muted">${esc(BL.srcText(id).replace(/^[A-Za-z]+: /, ""))}</span></div>` : "";
/* v1.8.32 (Renzio): the living world. A fallen house's family, in your hands; the houses' lords rising against their liege. */
const ROLE2 = { heir: "Heir", spouse: "Lady of the house", child: "Younger child" };
function worldCards(s) {
  let h = "";
  const F = (BL.fallen ? BL.fallen(s) : []).filter(f => f.ppl.some(p => p.fate === "" || p.fate === "claimant" || p.fate === "ward" || p.fate === "hostage"));
  if (F.length) h += `<div class="card${F.some(f => f.ppl.some(p => p.fate === "")) ? " alert" : ""}" data-card="fallen"><h2>The fallen ${ibtn("i-fallen")}</h2>${itxt("i-fallen", "When you take a great house's seat and hold it or execute its head, the family inside is yours to decide. Kindness softens the house's old lords; harshness makes them fear you, and grows a grudge. A claimant at large may raise the old banners at the seat and take it back if nobody puts the rising down. Undecided for a year, they slip away.")}
    ${F.map(f => `<h3 class="sub" style="margin-top:8px">House ${esc(C.HOUSES[f.h].name)} <span class="small muted">· grudge ${f.grudge}${f.rising ? ` · <span style="color:var(--bad)">rising at ${esc(HNm(f.rising.id))}</span>` : ""}</span></h3>${f.ppl.map((p, i) => { const O = BL.fallenOpts(s, f, p);
      const role = p.role === "spouse" ? (p.sex === "f" ? "Lady of the house" : "Lord consort") : ROLE2[p.role] || p.role;
      const top = `<span class="grow"><b>${esc(p.name)}</b> <span class="small muted">${s.year - p.born} · ${esc(role)}</span></span>${p.fate ? `<span class="pill ${p.fate === "claimant" ? "bad" : p.fate === "dead" ? "" : "good"}">${esc(BL.fateText(p))}</span>` : `<span class="pill gold">Undecided</span>`}`;
      const btns = O.map(o => `<button class="btn" data-a="fallen" data-h="${f.h}" data-i="${i}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.t)}</b><span>${esc(o.why || o.d)}</span></button>`).join("");
      return `<div data-fallen="${f.h}:${i}">${O.length ? fold(`fl-${f.h}-${i}`, `<span class="hrow" style="width:100%">${top}</span>`, btns, "row-fold") : `<div class="hrow small" style="margin:6px 0">${top}</div>`}</div>`; }).join("")}`).join("")}</div>`;
  const X2 = BL.risings ? BL.risings(s) : [];
  if (X2.length) h += `<div class="card" data-card="risings"><h2>Risings in the realm ${ibtn("i-risings")}</h2>${itxt("i-risings", "A great house's own lord has risen against it. Back him with gold or with one of your lords' levies: if he wins, he swears his keep to you; if he loses, the house may trace it back to you. Or use the moment: while it lasts, the house's keeps are thinly held.")}
    ${X2.map(x => { const r = s.realm.hold[x.id], L = r && r.lord; if (!L) return ""; const odds = Math.round(BL.risingOdds(s, x) * 100), lid = BL.backLords(s).sort((a, b) => s.realm.hold[b].levy - s.realm.hold[a].levy)[0];
      return `<div class="co" data-rising="${x.id}"><div><b>${esc(L.name)}</b> <span class="pill ${odds >= 50 ? "good" : ""}">${odds}% to win</span></div>
        <p class="small muted" style="margin:2px 0">Of ${esc(HNm(x.id))}, against House ${esc(C.HOUSES[x.house].name)}. Decided in ${x.left} season${x.left === 1 ? "" : "s"}. While it lasts, House ${esc(C.HOUSES[x.house].name)}'s keeps are thinly held: a quarter fewer in the field.</p>
        <div class="row"><button class="btn center" data-a="backrise" data-id="${x.id}" data-k="gold" ${x.gold ? "disabled" : ""}><b>${x.gold ? "Gold sent" : "Back with gold"}</b><span>${x.gold ? "+20% to win" : `${fmt(BL.backGoldCost(s, x))} gold · +20%`}</span></button><button class="btn center" data-a="backrise" data-id="${x.id}" data-k="men" ${x.men || !lid ? "disabled" : ""}><b>${x.men ? "Men sent" : "Back with men"}</b><span>${x.men ? esc(s.realm.hold[x.men] && s.realm.hold[x.men].lord ? s.realm.hold[x.men].lord.name : "your lord") : lid ? `${esc(s.realm.hold[lid].lord.name)}'s levies · +30%` : "No lord free (40+)"}</span></button></div>
        <button class="chip" data-a="keep" data-id="${x.id}" style="margin-top:4px">Details: ${esc(HNm(x.id))}</button></div>`; }).join("")}</div>`;
  return h;
}
function sheetKeep(s) {
  const id = V.keepId, R = s.realm, r = R && R.hold[id], H = C.HOLDINGS[id]; const back = `<button class="btn center" data-a="keepback" style="margin-top:12px"><b>Back</b></button>`;
  if (!r || !H) return `<h2>Unknown</h2>${back}`;
  const mine = r.liege === "you", L = r.lord, hs = C.HOUSES[r.liege], W = hs ? R.houses[r.liege] : null, T = BL.warTargets(s).includes(id), D = !mine ? BL.defenders(s, id) : null;
  const tr = BL.keepTrait ? BL.keepTrait(id) : null, TR = tr && C.KEEP_TRAITS ? C.KEEP_TRAITS[tr] : null, pl = C.PLACES[id];
  const desc = pl && pl.desc ? pl.desc : `A ${C.KIND_NAMES[H.kind].toLowerCase()} in the ${C.TERRAIN[H.terrain].name.toLowerCase()}, known for its ${C.RESOURCES[C.HOLDING_RES[id]].name.toLowerCase()}.`;
  const who = mine ? (L ? `${L.name}, sworn to you (${BL.opTier(L.op).toLowerCase()}, ${Math.round(L.op)})` : BL.seatOf && BL.seatOf(s) === id ? "You: your seat" : "You") : `${L ? L.name : hs.head}, for House ${hs.name}`;
  const acts = [];
  if (s.title >= 4 && T) acts.push(`<button class="btn" data-a="waropen" data-id="${id}"><b>March on ${esc(HNm(id))}</b><span>Takes your season. ~${fmt(D.field)} would ride out to meet you, then a siege.</span></button>`);
  if (s.title >= 4 && T && BL.sworn(s).length) acts.push(`<button class="btn" data-a="sendopen" data-target="holding:${id}"><b>Send a lord against it</b><span>Your lords ride with their own levies. Doesn't use your season.</span></button>`);
  if (s.title >= 4 && !mine && L && !H.seat && BL.turnChance) { const why = BL.schemeWhy ? BL.schemeWhy(s, id) : "";   // v1.8.33: say why when he can't be approached
    acts.push(`<button class="btn" data-a="schemeopen" data-id="${id}" ${why ? "disabled" : ""}><b>Turn ${esc(L.name)}</b><span>${esc(why || `Request an audience: an honest offer, gold or a threat${BL.mindRank(s) >= 2 ? ", or the Mind" : ""}.`)}</span></button>`); }
  if (BL.nightOpen(s) && !mine && BL.nightTargets(s, "haunt").includes(id)) acts.push(`<button class="btn hollow" data-a="nightopen" data-id="${id}"><b>A night visit</b><span>Haunt, rob or terrorise it${r.haunt ? ` (haunted ${r.haunt} of 3)` : ""}.</span></button>`);
  if (mine && L) { acts.push(`<button class="btn" data-a="sendopen" data-lord="${id}"><b>Send ${esc(L.name.replace(/^(Lord|Lady) /, ""))} out</b><span>With ${L.sex === "f" ? "her" : "his"} own levies, against your enemies.</span></button>`);
    acts.push(`<button class="btn" data-a="gift" data-id="${id}" ${L.gift === s.turn ? "disabled" : ""}><b>Send a gift</b><span>${fmt(BL.giftCost(s, id))} gold</span></button>`);
    if (BL.unseatOpts) acts.push(`<button class="btn" data-a="unseatopen" data-id="${id}"><b>Unseat or trade seats</b><span>${BL.unseatCauses(s, id).length ? "You have cause" : "No cause yet"}</span></button>`); }
  if (mine && !L && s.title >= 4) acts.push(`<button class="btn" data-a="buildopen" data-id="${id}" data-from="keep"><b>Build</b><span>${BL.slotsUsed(s, id)} of ${C.BUILD_SLOTS[H.kind]} slots used${BL.srcBuilding && BL.srcBuilding(id) && !BL.hasBuilt(s, id, BL.srcBuilding(id)) ? ` · its own: ${esc(C.BUILDINGS[BL.srcBuilding(id)].name.toLowerCase())}` : ""}</span></button>`);   // v1.8.30 (Renzio)
  if (mine && !L && BL.seatOf && BL.seatOf(s) !== id) acts.push(`<button class="btn" data-a="moveseat" data-id="${id}"><b>Make it your seat</b><span>Your household moves here.</span></button>`);
  if (mine && !L && BL.grantables(s).includes(id)) acts.push(`<button class="btn" data-a="grantopen" data-id="${id}"><b>Grant it</b><span>To a knight of yours, a Pillar, your kin.</span></button>`);
  return `<h2>${esc(HNm(id))}${H.seat ? ' <span class="pill gold">Province seat</span>' : ""}${r.trouble ? ' <span class="pill bad">Trouble</span>' : ""}</h2><p class="small muted" style="margin:0 0 6px">${esc(desc)}</p>
    <dl class="kv"><dt>Held by</dt><dd>${esc(who)}${r.refusedSeat && !mine && BL.provOwner(s, H.prov) === "you" ? `<div class="small muted" data-refused="1">Refused to swear to you when you took ${esc(HNm(C.PROVINCES[H.prov].seat))}. Easier to turn while you hold it (+20%).</div>` : ""}</dd>${W ? `<dt>House ${esc(hs.name)}</dt><dd>${W.war ? "At war with you" : W.truce > s.turn ? "Truce" : `Opinion of you ${Math.round(W.op)}`}</dd>` : ""}<dt>Where</dt><dd>${esc(keepDist(s, id) || C.PROVINCES[H.prov].name)}</dd><dt>Levies</dt><dd>${fmt(r.levy)}${r.levy < H.levy ? ` of ${fmt(H.levy)}` : ""}</dd><dt>Source</dt><dd>${srcPill(id)}${mine && !L ? ` · ${fmt(BL.holdingGold(s, id))} gold a season` : ""}${BL.srcText ? `<div class="small muted" data-src="${esc(BL.srcOf(id))}">${esc(BL.srcText(id))}${srcBuildTxt(s, id)}</div>` : ""}</dd>${BL.prosOf ? prosRow(s, id, mine && !L) : ""}${L && L.traits && L.traits.length ? `<dt>Lord</dt><dd>${esc(L.traits.map(x => C.LORD_TRAITS[x] ? C.LORD_TRAITS[x].name : x).join(", "))}${BL.lordAge && BL.lordAge(s, L) != null ? ` · age ${BL.lordAge(s, L)}` : ""}${BL.buildText ? ` · ${esc(BL.buildText(L))}` : ""}${L.heirOf ? `<div class="small muted">Heir of ${esc(L.heirOf)}</div>` : ""}</dd>` : ""}${BL.risingAt && BL.risingAt(s, id) ? `<dt>Rising</dt><dd style="color:var(--bad)">Risen against House ${esc(C.HOUSES[r.liege] ? C.HOUSES[r.liege].name : r.liege)}</dd>` : ""}${BL.bladesAt(s, id).length ? `<dt>Starfall blade</dt><dd>${esc(BL.bladesAt(s, id).map(b => C.BLADES[b].name).join(", "))}</dd>` : ""}</dl>
    <h3 class="sub" style="margin-top:12px">${mine ? "If it were besieged" : "If you besieged it"}</h3><dl class="kv"><dt>Walls</dt><dd>${esc(C.WALLS[BL.wallsOf(s, id)].name)}</dd>${TR ? `<dt>${esc(TR.name)}</dt><dd class="small">${esc(TR.desc)}</dd>` : ""}<dt>Holds out</dt><dd>~${BL.holdout(s, id)} seasons</dd>${D ? `<dt>Defenders</dt><dd>~${fmt(D.field)} in the field, ~${fmt(D.gar)} on the walls</dd>` : L ? `<dt>Defenders</dt><dd>${esc(L.name.replace(/^(Lord|Lady) /, ""))}'s own ~${fmt(Math.round(r.levy * 0.85))} men, ~${fmt(Math.max(40 * BL.wallsOf(s, id), Math.round(r.levy * 0.25)))} on the walls</dd>` : `<dt>Garrison</dt><dd>${fmt(r.gar || 0)} men${r.cast ? `, under ${esc(r.cast.name)}` : ""}</dd>`}</dl>
    ${acts.length ? `<h3 class="sub" style="margin-top:12px">What you can do</h3>${acts.join("")}` : `<p class="small muted" style="margin-top:10px">Nothing you can do here yet.</p>`}${back}`;
}
function tabRealm(s) {
  const R = s.realm, sel = V.prov || (s.title >= 4 && BL.mineAll(s).length ? C.HOLDINGS[BL.mineAll(s)[0]].prov : BL.start(s).prov), P = C.PROVINCES[sel], own = BL.provOwner(s, sel);
  const lairName = k => C.CREATURES[k].name;
  const B = { north: "", trade: "", houses: "", news: "" };
  let h = `<div class="card" style="padding:10px"><div class="hrow"><h2 class="grow" style="margin:0">${esc(C.KINGDOM.long.replace(/^the /, "The "))}</h2><span class="small muted">${BL.provincesHeld(s).length}/8 yours</span></div>${window.BLM.realm(s, sel)}
    <div class="legend">${Object.keys(C.HOUSES).map(k => `<span><i style="background:${C.HOUSES[k].color}"></i>${esc(C.HOUSES[k].name)}</span>`).join("")}<span><i style="background:${window.BLM.youColor(s)}"></i>You</span></div>
    <p class="tiny dim" style="margin:6px 0 0">Tap a province to see each keep and its source; tap a keep for its page. Squares are castles and keeps, circles towns; ! is trouble, a red ring a siege, a gold diamond a gold mine.</p></div>`;
  B.north += gloamCard(s) + wildsCard(s); B.trade += tradeCard(s);
  h += `<div class="card"><h2>${esc(P.name.replace(/^the /, "The "))}</h2><p class="small muted" style="margin:0 0 6px">${own === "you" ? `Yours: you hold its seat, ${esc(HNm(P.seat))}.` : `Held by House ${esc(C.HOUSES[own].name)}${BL.crownHouse(s, own) && s.title < 5 && !s.crown.vacant ? ". The Crown's lands are beyond you until you are a High Lord, or the throne stands empty." : ""}.`}</p>
    ${C.HOUSES[own] ? `<button class="btn" data-a="lore" data-h="${own}"><b>House ${esc(C.HOUSES[own].name)}</b><span>Family, sworn houses, blades and history</span></button>` : ""}${Object.keys(R.hold).filter(id => C.HOLDINGS[id].prov === sel).map(id => holdingRow(s, id)).join("")}</div>`;
  B.houses += `<div class="card"><h2>The great houses</h2>${Object.keys(C.HOUSES).map(k => { const H = C.HOUSES[k], W = R.houses[k], str = BL.houseStrength(s, k);
    const status = W.war ? '<span class="pill bad">At war with you</span>' : W.truce > s.turn ? '<span class="pill">Truce</span>' : R.liege === k ? '<span class="pill gold">Your liege</span>' : "";
    return fold("house-" + k, `<span class="hrow" style="width:100%">${bannerSVG(H.banner, 22)}<span class="grow"><b>${esc(H.name)}</b> ${status}</span><span class="small muted">${fmt(str)}</span></span>`,
      `<p class="small muted" style="margin:0 0 4px">${esc(H.desc)}</p><dl class="kv"><dt>Head</dt><dd>${esc(H.head)}</dd><dt>Words</dt><dd>"${esc(H.words)}"</dd><dt>Swords</dt><dd>${fmt(str)} across ${BL.houseHoldings(s, k).length} holdings</dd>${BL.alliesOf && BL.alliesOf(s, k).length ? `<dt>Allies</dt><dd data-allies="${k}">${BL.alliesOf(s, k).map(a => `House ${esc(C.HOUSES[a].name)}`).join(", ")} <span class="small muted">by marriage: they fight as one</span></dd>` : ""}<dt>Opinion of you</dt><dd>${Math.round(W.op)}</dd>${W.war ? `<dt>War-weariness</dt><dd>${Math.round(W.weary)}</dd>` : ""}</dl><button class="btn" data-a="lore" data-h="${k}"><b>Their family and history</b></button>
      ${W.war ? `<div class="row"><button class="btn" data-a="peace" data-h="${k}" ${s.gold >= BL.peaceCost(s, k) ? "" : "disabled"}><b>Sue for peace</b><span>${fmt(BL.peaceCost(s, k))} gold. Each side keeps what it holds.</span></button><button class="btn" data-a="kneel" data-h="${k}"><b>Bend the knee</b><span>Swear to House ${esc(H.name)} and keep your lands.</span></button></div>` : ""}`, "row-fold"); }).join("")}</div>`;
  B.houses = worldCards(s) + B.houses;   // v1.8.32: the fallen, and risings in the realm
  B.houses += legendsCard(s);
  if (R.news.length) B.news += `<div class="card">${fold("news", `<b>News of the realm</b> <span class="pill">${R.news.length}</span>`, R.news.map(t => `<p class="small" style="margin:4px 0">${esc(t)}</p>`).join(""))}</div>`;
  B.news += `<div class="card">${fold("local", `<b>Around ${esc(BL.home(s).town)}</b>: places, delves and beasts`, `${Object.keys(C.PLACES).filter(k => !/^h:/.test(k) && !C.PLACES[k].wild && C.PLACES[k].prov === BL.start(s).prov).map(k => { const p = C.PLACES[k], T = C.TERRAIN[p.terrain]; return fold("pl-" + k, `<b>${esc(p.name.replace(/^the /, "The "))}</b> <span class="pill">${esc(T.name)}</span>`, `<p class="small muted" style="margin:0">${esc(p.desc)} ${esc(T.note)}</p>`, "row-fold"); }).join("")}
    ${Object.keys(C.DUNGEONS).filter(k => !C.DUNGEONS[k].hollow).map(k => fold("dg-" + k, `<b>${esc(C.DUNGEONS[k].name.replace(/^the /, "The "))}</b> <span class="pill">Tier ${C.DUNGEONS[k].tier}</span>`, `<p class="small muted" style="margin:0">${esc(C.DUNGEONS[k].desc)}</p>`, "row-fold")).join("")}
    ${Object.keys(C.CREATURES).filter(k => !C.CREATURES[k].wild && !C.CREATURES[k].fossil).map(k => `<div class="co"><div class="top"><b>${s.lairs[k] ? esc(lairName(k)) : "Unknown beast"}</b><span class="pill ${s.lairs[k] === 2 ? "good" : ""}">${s.lairs[k] === 2 ? "Slain" : s.lairs[k] ? "Known lair" : "Rumoured"}</span></div>${s.lairs[k] ? `<div class="small muted">Near ${esc(C.PLACES[C.CREATURES[k].place].name)}. Raising it needs ${R2[C.CREATURES[k].rank]} rank necromancy.</div>` : ""}</div>`).join("")}`)}</div>`;
  return sections(s, "realm", [["map", "Map", h], ["houses", "Houses", B.houses], ["north", "The North", B.north], ["trade", "Trade", B.trade], ["news", "News", B.news]]);
}
/* v0.7.5: the King's court, the legends, and each great house's key people */
const legendRow = (s, l, btn) => `<div class="co"><div class="top"><b>${esc(l.name)}, ${esc(l.epithet)}</b><span class="pill ${l.at === "you" || l.at === "hero" ? "gold" : ""}">${esc(l.at === "hero" ? "You" : l.at === "you" ? "Yours" : l.halloran ? "Starbearer" : `Sword ${C.RANKS[l.sword]}`)}</span></div><p class="small muted" style="margin:2px 0 4px">${BL.legendAge(s, l)}. Who ${esc(l.deed)}. ${l.halloran ? "Carries Embertide. " : ""}Serves ${esc(BL.legendServes(s, l))}.</p>${btn && !["you", "hero", "free"].includes(l.at) ? (() => { const why = BL.canCourtLegend(s, l); return `<button class="btn" data-a="courtlegend" data-id="${l.id}" ${why ? "disabled" : ""}><b>Try to win ${esc(l.name.replace(/^(Ser|Dame) /, "").split(" ")[0])} over</b><span>${esc(why || `300 gold. About ${Math.round(BL.courtLegendOdds(s, l) * 100)}% they come.${l.halloran ? " A Halloran's oath is to Starcrest first." : ""}`)}</span></button>`; })() : ""}</div>`;
function legendsCard(s) {
  if (!s.crown || !BL.legends) return ""; const L = BL.legends(s); if (!L.length) return "";
  return `<div class="card"><h2>Legends of the realm ${ibtn("leghelp")}</h2>${itxt("leghelp", "Three or four living legends at most. A new one rises about once a decade, through the lists or a famous fight; they age, retire and die. Most are sworn to a lord or the King: winning one over is rare. A legend who rides for an enemy may meet you as their champion. Reach S rank with the sword and enough renown, and the realm will give you a name too.")}${L.map(l => legendRow(s, l, 1)).join("")}</div>`;
}
function loreCourt(s, k) {
  let h = "";
  const K = s.crown, royal = K && K.house === k && !K.vacant;
  if (royal && s.kc) { const W = BL.kingsWall(s);
    const KB = (BL.kingBook && BL.kingBook(s) || []).filter(p => p.to != null).slice(-8).reverse();
    h += `<h3 class="sub">The King's Pillars</h3>${W.map(w => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(w.name)}</b> <span class="dim">· ${s.year - w.born}</span></span><span class="muted">${w.lc ? "First Pillar" : `Sword ${C.RANKS[w.sword]}`}</span></div>`).join("")}
      ${KB.length ? fold("kbook", `<b class="small">Their book: the last ${KB.length} gone</b>`, KB.map(p => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(p.name)}</b>${p.lc ? ' <span class="pill gold">First Pillar</span>' : ""}</span><span class="muted">${p.from}–${p.to}${p.king ? ` · ${esc(p.king === "you" ? "your reign" : p.king)}` : ""}</span></div>`).join("")) : ""}
      <h3 class="sub">The King's council</h3>${Object.keys(C.KC_SEATS).map(c => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(s.kc.council[c].name)}</b> <span class="dim">· ${s.year - s.kc.council[c].born}</span></span><span class="muted">${esc(cap1(C.KC_SEATS[c]))}</span></div>`).join("")}`; }
  const st = BL.houseStaff && BL.houseStaff(s, k);
  if (st) { const why = BL.canTurnSteward(s, k);
    h += `<h3 class="sub">Their people</h3>${Object.keys(C.HOUSE_STAFF).map(r => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(st[r].name)}</b> <span class="dim">· ${s.year - st[r].born}</span></span><span class="muted">${esc(C.HOUSE_STAFF[r])}${r === "steward" && st.steward.yours ? " · yours" : ""}</span></div>`).join("")}
      ${st.steward.yours ? "" : `<button class="btn" data-a="turnsteward" data-h="${k}" ${why ? "disabled" : ""}><b>Buy their steward</b><span>${esc(why || "250 gold. Their books for good, and your agents find their doors open.")}</span></button>`}
      <p class="tiny dim" style="margin:2px 0 0">Their master-at-arms may ride out as their champion when you fight them.</p>`; }
  const L = (s.legends || []).filter(l => l.alive && (l.at === `h:${k}` || (royal && l.at === "king" && !(s.kc && l.id === s.kc.lc)) || (k === (s.realm.hold.starcrest && s.realm.hold.starcrest.liege) && l.at === "starcrest")));
  if (L.length) h += `<h3 class="sub">Their legends</h3>${L.map(l => legendRow(s, l, 0)).join("")}`;
  return h;
}
/* v0.6.9: a great house's lore, from the map or the Houses list */
const ROLE = { head: "Head of the house", spouse: "Spouse", heir: "Heir", child: "Child", widow: "Widowed" };
function loreSheet(s) {
  const k = V.loreHouse, H = C.HOUSES[k], R = s.realm, W = R.houses[k]; if (!H) return "";
  const fam = BL.houseFamily(s, k), N = BL.houseNumbers(s, k), blades = BL.houseBlades(s, k), seatHeld = R.hold[H.seat] && R.hold[H.seat].liege;
  const kingName = k === "caddoc" && s.crown && s.crown.king && !s.crown.vacant && s.crown.house === "caddoc" ? s.crown.king.name : null;
  const famRows = fam.map(p => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(p.king && kingName ? kingName : p.name)}</b> <span class="dim">· ${s.year - p.born}</span></span><span class="muted">${esc(p.king && kingName ? (/^Queen/.test(kingName) ? "The Queen" : "The King") : ROLE[p.role] || "")}${p.fate && BL.fateText ? ` · ${esc(BL.fateText(p))}` : ""}</span></div>`).join("");
  const sworn = BL.houseHoldings(s, k).filter(id => id !== H.seat && R.hold[id].lord).map(id => { const L = R.hold[id].lord, lean = BL.leanKnown(s, id);
    return `<div class="hrow small" style="margin:3px 0"><span class="grow">${esc(L.name)} <span class="dim">of ${esc(HNm(id))}</span></span>${lean ? `<span class="pill bad">Leans to ${esc(C.HOUSES[lean].name)}</span>` : ""}</div>`; }).join("");
  const past = (C.HOUSE_PAST[k] || []).map(t => `<p class="small" style="margin:4px 0">${esc(t)}</p>`).join("") + (W.hist || []).slice().reverse().map(e => `<p class="small" style="margin:4px 0">${esc(e.t)} <span class="tiny dim">${esc(e.d)}</span></p>`).join("");
  const spy = s.court && s.court.seats && s.court.seats.spymaster;
  return `<div class="hrow">${bannerSVG(H.banner, 34)}<div class="grow"><h2 style="margin:0">House ${esc(H.name)}</h2><p class="small muted" style="margin:0">"${esc(H.words)}"</p></div></div>
    <p class="small muted" style="margin:8px 0">${esc(H.desc)}</p>
    ${ptabs("lore", [["house", "The house", `    <dl class="kv"><dt>Seat</dt><dd>${esc(HNm(H.seat))}${seatHeld && seatHeld !== k ? ` <span class="pill bad">held by ${seatHeld === "you" ? "you" : esc(C.HOUSES[seatHeld] ? C.HOUSES[seatHeld].name : seatHeld)}</span>` : ""}</dd>
      <dt>Sworn to</dt><dd>${k === "caddoc" ? "The royal house" : s.crown && s.crown.house === "you" ? "You" : W.war ? "At war with you" : "The Crown"}</dd>
      ${s.title >= 4 ? `<dt>Opinion of you</dt><dd>${Math.round(W.op)} · ${W.op >= 60 ? "Close" : W.op >= 25 ? "Friendly" : W.op > -25 ? "Wary" : W.op > -60 ? "Cold" : "Hostile"}${opBar((W.op + 100) / 2)}</dd>` : ""}
      <dt>Swords</dt><dd>${N.men}</dd><dt>Rents a season</dt><dd>${N.gold} gold</dd><dt>Harvest a season</dt><dd>${N.food} food</dd><dt>Lands</dt><dd>${N.lands} holding${N.lands === 1 ? "" : "s"}</dd></dl>
    <p class="tiny dim" style="margin:2px 0 6px">${N.known ? "Exact: you have eyes in their hall." : "A rough guess. Your spymaster, an alliance or a marriage would tell you more."}</p>
    ${spy ? `<button class="btn" data-a="dighouse" data-h="${k}" ${W.dug > s.turn - 4 || s.gold < 80 ? "disabled" : ""}><b>Have your spymaster dig</b><span>80 gold. Exact numbers, and which of their lords lean elsewhere.</span></button>` : ""}
    ${blades.length ? `<h3 class="sub">Starfall blades</h3>${blades.map(b => `<p class="small" style="margin:3px 0"><b>${esc(C.BLADES[b].name)}</b>, at ${esc(HNm(s.crown.blades[b].at))}. <span class="muted">${esc(C.BLADES[b].desc)}</span></p>`).join("")}` : ""}
    ${sworn ? `<h3 class="sub">Sworn houses</h3>${sworn}` : ""}
`], ["people", "People", `    <h3 class="sub">The family</h3>${famRows || '<p class="small dim">No one left.</p>'}
    ${loreCourt(s, k)}
`], ["past", "History", past || '<p class="small dim">Nothing written.</p>']], { always: 1, first: "house" })}
    <button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
}
const R2 = C.RANKS;
function tabChron(s) {
  const list = s.chronicle.slice().reverse();
  const bat = s.battles.slice().reverse().slice(0, V.batN || 6);
  const who = esc(s.dyn && s.dyn.gen > 1 && s.house ? "House " + s.house.name : s.hero.name), line = e => `<p class="${e.big ? "big" : ""}">${esc(e.t)}<small>${esc(e.d)} · age ${e.age}</small></p>`;
  const big = list.filter(e => e.big), n = V.chronN || 12;   // v2.0.2: a screen's worth, then Show more
  const P1 = `<div class="card chron"><h2>The great moments of ${who}</h2>${big.slice(0, n).map(line).join("") || '<p class="small muted">Nothing worth a song yet.</p>'}${big.length > n ? `<button class="btn center" data-a="chronmore"><b>Show more</b><span>${fmt(big.length - n)} older</span></button>` : ""}</div>`;
  const P2 = `<div class="card chron"><h2>Everything, newest first</h2>${list.slice(0, n).map(line).join("")}${list.length > n ? `<button class="btn center" data-a="chronmore"><b>Show ${Math.min(30, list.length - n)} more</b><span>${fmt(list.length - n)} older entries</span></button>` : ""}</div>`;
  const P3 = `${bat.length ? `<div class="card chron"><h2>Battles</h2>${bat.map(b => fold("bt-" + b.id, `<b>${esc(b.name)}</b> <span class="pill ${b.result === "won" ? "good" : b.result === "declined" ? "" : "bad"}">${esc(b.result)}</span> <span class="tiny dim">${fmt(b.start.you)} v ${fmt(b.start.them)}</span>`, `${b.you && b.you[0] && b.you[0].m0 != null ? (b.rounds.length && b.start ? window.BLM.replay(b, s) + (SET.motion ? `<button class="btn center" data-a="replay" data-id="${esc(b.id)}" style="margin:0 0 6px"><b>Replay</b></button>` : "") : window.BLM.battle(b, s)) : ""}<p class="small muted" style="margin:0">${esc(b.date)} at ${esc(C.PLACES[b.place].name)} (${esc(C.TERRAIN[b.terrain].name.toLowerCase())}). Your ${esc(C.TACTICS[b.tYou].name.toLowerCase())} against their ${esc(C.TACTICS[b.tThem].name.toLowerCase())}.${b.summoned ? " The dead walked." : ""}</p>${b.rounds.length ? `<p class="tiny dim" style="margin:4px 0 0">${b.rounds.map(r => `Round ${r.r}: ${r.x > 0 ? "yours" : "theirs"} (${fmt(r.menYou)} v ${fmt(r.menThem)})`).join(" · ")}</p>` : ""}`, "row-fold")).join("")}${s.battles.length > bat.length ? `<button class="btn center" data-a="batmore"><b>Show more</b><span>${fmt(s.battles.length - bat.length)} older</span></button>` : ""}</div>` : ""}`;
  return sections(s, "chron", [["chap", "Chapters", chapCard(s)], ["big", "Great moments", P1], ["all", "Everything", P2], ["battles", "Battles", P3], ["tree", "Family tree", treeCard(s)]]);
}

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
  sh.hidden = false; document.body.classList.add("noscroll");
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
  const H = s.hollow; if (!sel.deathknight) return `<p class="tiny dim" style="margin:0">No knights chosen.</p>`;
  const M = BL.marshal(s), cmd = BL.dkCommand(s, sel), chip = (i, a, on) => `<button class="chip ${on ? "on" : ""}" data-a="${a}" data-i="${i}">${esc(H.dkNames[i])}${H.dkNames[i] === M ? " ★" : ""}</button>`;
  const rest = H.dkNames.map((n, i) => i).filter(i => i !== sel.lead);
  return `<p class="tiny" style="margin:6px 0 2px"><b>Led by</b> <span class="dim">${esc(BL.ubTitle(H.dkXp[sel.lead] || 0))}${cmd.marshal ? ", your marshal: twice the gift" : ""}</span></p>
    <div class="row">${H.dkNames.map((n, i) => chip(i, "sumlead", i === sel.lead)).join("")}</div>
    <p class="tiny dim" style="margin:2px 0 0">${esc(C.DK_LEAD[cmd.rank].text)}</p>
    ${rest.length && sel.deathknight > 1 ? `<p class="tiny" style="margin:6px 0 2px"><b>Beside them</b> <span class="dim">up to 2, half their gift each${(sel.co || []).length >= Math.min(2, sel.deathknight - 1) ? " · full" : ""}</span></p><div class="row">${rest.map(i => chip(i, "sumco", (sel.co || []).includes(i))).join("")}</div>` : ""}
    <p class="tiny dim" style="margin:4px 0 0">Riding: ${esc(BL.summonDKs(s, sel).map(i => H.dkNames[i]).join(", "))}.</p>`;
}
/* v1.5.1 (Renzio: "hard to move, not seamless like the army slider"): the share slider moves by 1% and updates in place while you drag */
const sumShareLab = sh => sh < 0 ? "your own pick" : sh === 0 ? "no dead, beasts only" : `${sh}% of the dead you can`;
function sumGoInner(s, sel, where) {
  if (where === "host") { const H = s.hollow, n = (sel.skeleton || 0) + (sel.ghoul || 0) + (sel.deathknight || 0), nb = (sel.creatures || []).length, ld = sel.deathknight && H.dkNames[sel.lead] ? H.dkNames[sel.lead] : null; return `<b>Send them</b><span>${fmt(n)} dead${nb ? ` + ${nb} beast${nb === 1 ? "" : "s"}` : ""}${ld ? ` · ${esc(ld)} leads` : " · no knight leads"}</span>`; }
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
    ${H.creatures.map((c, i) => { const hurt = BL.creHurt && BL.creHurt(s, c), home = one && C.BIND[c.key] && c.key !== "bonegiant"; if (home) return "";
      return `<button class="btn ${sel.creatures.includes(i) ? "hollow primary" : ""}" data-a="sumcre" data-i="${i}" ${hurt ? "disabled" : ""}><b>${esc(c.name)}${sel.creatures.includes(i) ? " · coming" : ""}</b><span>${hurt ? `Hurt: back in ${c.hurt - s.turn} season${c.hurt - s.turn === 1 ? "" : "s"}.` : free ? "Comes free." : `${C.SUMMON_MANA[c.key] || 10} mana.`}${one && c.key === "bonegiant" ? " Fills two places." : ""}</span></button>`; }).join("")}
    <div class="row" style="margin-top:8px"><button class="btn hollow primary center" id="sumgo" data-a="sumgo" data-w="${where}" ${ok ? "" : "disabled"}>${sumGoInner(s, sel, where)}</button><button class="btn center" data-a="sumcancel"><b>Cancel</b></button></div></div>`;
}
function pFight(s, f) {
  const foe = f.foe;
  return `<h2>${esc(foe.name.replace(/^an? /, "").replace(/^./, c => c.toUpperCase()))}</h2>
  <div class="barrow"><span>Enemy</span><b>${Math.round(foe.hp)} / ${foe.max}</b></div>${bar(foe.hp, foe.max, "#a33a4c")}
  ${f.allies && f.allies.hp > 0 ? `<div class="barrow"><span>${esc(f.allies.desc)}</span><b>${f.allies.max ? `${Math.round(f.allies.hp)} / ${Math.round(f.allies.max)}` : "with you"}</b></div>${f.allies.max ? bar(f.allies.hp, f.allies.max, "#6c5fc4") : ""}` : ""}
  ${hpBars(s)}
  ${f.over ? `<div class="tell">${f.over === "won" ? "Victory." : f.over === "fled" ? "You got away." : "Defeat."}</div>` : `<div class="tell">${esc(f.tell)}</div>`}
  <div class="log">${f.log.slice(-4).map((l, i, a) => `<p class="${i === a.length - 1 ? "fade" : "muted"}">${esc(l)}</p>`).join("")}</div>
  ${f.over ? `<button class="btn primary center" data-a="fightcont"><b>Continue</b></button>` : V.sumOpen === "fight" ? summonPanel(s, "fight") : `<div class="mv">${BL.fightMoves(s).map(m => `<button class="btn ${m.id === "spell" || m.id === "summon" ? "hollow" : m.id === "fire" ? "fire" : ""}" data-a="move" data-m="${m.id}" ${m.ok ? "" : "disabled"}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join("")}</div>
  <p class="tiny dim" style="margin-top:10px">Read the tell. Parry an attack, feint a guard, and don't stand in front of a heavy blow. Some foes lie with their bodies.</p>`}`;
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
    h += liveDiagram(s, b) + armies + `<div class="card"><h2>Formation</h2>${opts.map(o => `<button class="btn ${b.tYou === o.id ? "primary" : ""}" data-a="btac" data-id="${o.id}" ${o.ok ? "" : "disabled"}><b>${esc(o.name)}${o.mastered ? ' <span class="pill good">Mastered</span>' : ""}</b><span>${esc(o.ok ? (b.known ? matchHint(o.id, b.tThem) : C.TACTICS[o.id].desc) : o.why)}</span></button>`).join("")}</div>
    <div class="log">${b.log.slice(-3).map(l => `<p class="muted">${esc(l)}</p>`).join("")}</div>
    <div class="row"><button class="btn" data-a="bscout" ${b.scouted ? "disabled" : ""}><b>Send scouts</b><span>${b.scouted ? (b.known ? "Their plan is known." : "Nothing learned.") : "Learn their formation and true numbers."}</span></button><button class="btn" data-a="bwithdraw"><b>Refuse the fight</b><span>Costs renown.</span></button></div>
    <button class="btn primary center" data-a="bbegin"><b>Sound the advance</b></button>`;
  } else if (b.phase === "done") {
    const won = b.result === "won";
    h += `<div class="tell" style="${won ? "background:#1d2c22;border-color:#3f7a4c" : ""}">${won ? "Victory." : b.result === "declined" ? "No battle." : b.result === "withdrew" ? "Retreat." : "Defeat."}</div>
    ${(() => { const rec = s.battles.find(x => x.id === b.id); return rec && rec.rounds.length && rec.you.length && rec.start ? window.BLM.replay(rec, s, true) : liveDiagram(s, b); })()}<p>${esc(b.summary || "")}</p><div class="log">${b.log.slice(-4).map(l => `<p class="muted">${esc(l)}</p>`).join("")}</div>
    <button class="btn primary center" data-a="bcont"><b>Continue</b></button>`;
  } else {
    const pos = Math.max(2, Math.min(98, 50 + b.mom * 16));
    h += armies + `<div class="barrow"><span>They're winning</span><b>${["", "Opening", "The clash", "The decision"][b.round]}</b><span>You're winning</span></div><div class="momentum"><i style="left:calc(${pos}% - 2px)"></i></div>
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
  const all = [...h.matchAll(/<button([^>]*)>\s*<b>(Back|Done|Close|Cancel)<\/b>/g)].filter(m => /data-a="/.test(m[1]) && !/disabled/.test(m[1]));
  const m = all[all.length - 1], attrs = m ? m[1].replace(/\s*class="[^"]*"/, "").replace(/\s*style="[^"]*"/, "") : ' data-a="close"';
  return `<div class="popbar"><button class="popback"${attrs} aria-label="Back">‹ Back</button></div>`;
}
function renderSheet(name) {
  const s = S, sh = $("#sheet"); let h = "";
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Done</b></button>`;
  if (name === "found") {
    if (!V.banner) V.banner = BL.randomBanner(s);
    h = `<h2>Found your company</h2><p class="muted">Every company needs a name to shout and a banner to follow. 15 gold buys the cloth and the first round of drinks.</p>
    <label class="lab" for="fname">Company name</label><input type="text" id="fname" maxlength="32" placeholder="the Grey Lances" value="${esc(V.found.name)}">
    <label class="lab">Banner</label>${bannerEditor()}
    <button class="btn primary center" data-a="founddo"><b>Raise the banner</b></button><button class="btn center" data-a="close"><b>Not yet</b></button>`;
  } else if (name === "endwarn") {   // v1.5.7 (Renzio): are you sure? you still have actions
    const n = BL.slotsLeft(s);
    h = `<div class="lt-head"><h2>End the season?</h2></div><p style="text-align:center;margin:4px 0 14px">You still have <b class="gold">${n} action${n === 1 ? "" : "s"}</b> left this season.</p>
      <button class="btn primary center" data-a="endforce"><b>End the season</b></button><button class="btn center" data-a="close" style="margin-top:8px"><b>Go back</b></button>
      <p class="tiny dim" style="margin:8px 0 0;text-align:center">Turn this check off in Settings.</p>`;
  } else if (name === "cresult") {   // v1.5.7 (Renzio): what came of the contract
    const R = V.cres || {}, lastB = s.battles[s.battles.length - 1] || null, b = lastB && ("lb" in R ? lastB !== R.lb : s.battles.length > (R.nb || 0)) ? lastB : null;   // v1.6.8: the list holds 40, so a full list never grows
    const newLines = (arr, old) => { const o = old || []; let i = 0; while (i < o.length && i < arr.length && o[i] === arr[i]) i++; return arr.slice(i); };
    const lines = (R.msg ? [R.msg] : []).concat(newLines(s.sys, R.sys).concat(newLines(s.report.filter(Boolean), (R.rep || []).filter(Boolean)))).slice(0, 6);
    const fightsNew = (s.fightN || 0) > (R.nf || 0);
    // v1.5.8 (Renzio: "it went badly" after he killed and raised the bear): a fight you won is a win, whatever it cost in health
    const won = b ? b.result === "won" : fightsNew ? s.lastFight === "won" : !lines.some(x => /defeat|beaten|failed|fled|lost the|retreat|nearly killed|you lost|limped|nothing to show|told (his|her) liege|refuse|caught|exposed|turned you down|rejected|spurn/i.test(x));
    const head = b ? (b.result === "won" ? "Victory" : b.result === "withdrew" ? "Withdrew" : b.result === "declined" ? "No battle" : "Defeat") : R.kind === "venture" ? (won ? (fightsNew ? "Victory" : "Back safely") : fightsNew ? "Defeat" : "It went badly") : R.kind === "court" || R.kind === "deed" ? (won ? "Done" : "It went badly") : won ? "Job done" : "It went badly";
    const chip = (a, z, inv) => { const d0 = z - a; return `<span class="lt-d ${d0 > 0 ? (inv ? "down" : "up") : d0 < 0 ? (inv ? "up" : "down") : ""}">${d0 > 0 ? `▲ ${fmt(d0)}` : d0 < 0 ? `▼ ${fmt(-d0)}` : "–"}</span>`; };
    const row = (k, a, z, cls) => `<div class="lt-row lt-line ${cls || ""}"><span class="lt-k" style="flex:1">${k}</span><span class="lt-v">${fmt(z)}</span>${chip(a, z)}</div>`;
    const paint = x => esc(x.replace(/^\[SYSTEM\] ?/, "")).replace(/([+−-])(\d[\d,]*)( gold| food| renown| health| men)?/g, (m, sg, n, u) => `<b class="${sg === "+" ? "pos" : "neg"}">${sg === "+" ? "+" : "−"}${n}${u || ""}</b>`);
    h = `<div class="lt-head"><div class="tiny dim">${esc(R.name || (R.kind === "venture" ? "Your venture" : R.kind === "court" ? "At court" : R.kind === "deed" ? "Done" : "The contract"))}</div><h2 class="cr-${won ? "won" : "lost"}">${head}</h2>${b ? `<p class="small muted" style="margin:4px 0 0">At ${esc(C.PLACES[b.place] ? C.PLACES[b.place].name : b.name)} · ${b.start.dead ? (b.start.you ? `${fmt(b.start.you)} men and ${fmt(b.start.dead)} dead` : `${fmt(b.start.dead)} dead`) : fmt(b.start.you)} against ${fmt(b.start.them)}</p>` : ""}${R.why && BL.whyLine ? (() => { const w = BL.whyLine(s, R.why, R.pv, R.kind); return w ? `<p class="whyl">${esc(w)}</p>` : ""; })() : ""}</div>
      <div class="lt ${won ? "cw" : "cl"}">${R.kind === "court" || R.kind === "deed" ? [["Gold", R.gold, Math.floor(s.gold)], ["Renown", R.renown, Math.floor(s.renown)], ["Men", R.men, BL.men(s)], ["Mana", R.mana, Math.round(s.hero.mana || 0)], ["Infamy", R.inf, Math.floor(s.infamy || 0)], ["Suspicion", R.sus, Math.floor(s.suspicion || 0)]].filter(x => x[1] != null && x[1] !== x[2]).map(x => row(x[0], x[1], x[2])).join("") || (R.kind === "deed" ? "" : `<div class="lt-row lt-line"><span class="lt-k dim" style="flex:1">Nothing in your counts changed.</span></div>`) : `${row("Gold", R.gold || 0, Math.floor(s.gold), "")}${row("Men", R.men || 0, BL.men(s))}${row("Renown", R.renown || 0, Math.floor(s.renown))}`}${R.kind === "venture" && R.hp != null && Math.round(s.hero.hp) !== R.hp ? row("Health", R.hp, Math.round(s.hero.hp)) : ""}${b ? `<div class="lt-row lt-line"><span class="lt-k" style="flex:1">Enemy lost</span><span class="lt-v">${fmt(Math.max(0, b.start.them - b.end.them))}</span></div>` : ""}</div>
      ${b && b.you && b.you[0] && b.you[0].m0 != null && b.rounds.length && window.BLM ? `<div class="lt-sec">The battle</div>${window.BLM.replay(b, s, SET.motion)}` : ""}
      ${lines.length ? `<div class="lt-sec">What happened</div><ul class="lt-log">${lines.map(x => `<li>${paint(x)}</li>`).join("")}</ul>` : ""}
      ${(() => { const nb = s.crown && BL.bladesAt ? BL.bladesAt(s, "you").filter(b => !(R.blades || []).includes(b) && s.hero.blade !== b) : []; return nb.map(b => `<button class="btn center" data-a="wield" data-b="${b}" style="margin-top:10px"><b>Carry ${esc(C.BLADES[b] ? C.BLADES[b].name : "it")} now</b></button>`).join(""); })()}
      ${(() => { const g = R.again, A = g && BL.actions(s).find(x => x.id === g.d.id); if (!A || s.pending || s.dead) return ""; return `<button class="btn center" data-a="cresagain" style="margin-top:14px" ${A.ok ? "" : "disabled"}><b>Do it again</b><span>${A.ok ? esc(A.name) : esc(A.why || "Not now")}</span></button>`; })()}
      <button class="btn primary center" data-a="close" style="margin-top:${R.again ? 8 : 14}px"><b>${R.back || R.again ? "Back" : "Continue"}</b></button>`;
  } else if (name === "raisecap") {   // v1.7.5: three of the men step forward
    const c = s.companies.find(x => x.id === V.raiseCo), L = c ? BL.captainChoices(s, c.id) : [], R0 = C.RANKS;
    h = `<div class="tiny dim">${c ? esc(kindName(c)) : ""}</div><h2>${V.raiseLt ? "Raise a lieutenant" : "Raise a captain"}</h2><p class="small muted" style="margin:0 0 8px">Three of the men step forward.${c && BL.vet(c) >= 2 ? " Seasoned men make better leaders." : " Green men give green leaders; seasoned companies offer better."}${V.raiseLt ? " A lieutenant steps up if the captain falls." : ""}</p>
      ${(s.realm.standouts || []).length ? `<label class="lab">Veterans who stood out <span class="dim">(free)</span></label>${s.realm.standouts.map(v => `<button class="btn" data-a="${V.raiseLt ? "vetlt" : "vetcap"}" data-k="v${v.id}"><b>${esc(v.name)}</b><span>Command ${v.skill} · sword ${R0[v.sword || 0]}${v.back ? ` · once with your ${esc(v.back.toLowerCase())}` : ""}</span></button>`).join("")}<label class="lab">Or one of these men</label>` : ""}
      ${L.map((k, i) => `<div class="co"><div class="top"><b>${esc(k.name)}</b><span class="small muted">age ${k.age}</span></div><div class="small muted">Command ${k.skill} · sword ${R0[k.sword || 0]}${(k.traits || []).length ? ` · ${esc(k.traits.map(x => C.CAPTAIN_TRAITS[x].name).join(", "))}` : ""}</div><div class="tiny dim">${esc((k.traits || []).map(x => C.CAPTAIN_TRAITS[x].desc || "").filter(Boolean).join(" "))}</div><button class="btn center" data-a="capchoose" data-i="${i}" style="margin-top:6px"><b>Choose ${esc(k.name.split(" ")[0])}</b></button></div>`).join("") || `<p class="small muted">No one else steps forward this season.</p>`}
      <button class="btn center" data-a="close" style="margin-top:10px"><b>Not now</b></button>`;
  } else if (name === "reqhow") {   // v1.5.9 (Renzio): tap a goal on the way to the next title to see how to reach it
    const tp = BL.titleProgress(s), r = (tp.reqs || [])[V.reqI] || { t: "", v: "" };
    h = `<div class="tiny dim">Next title: ${esc(tp.next || "")}</div><h2>${esc(r.t)}</h2><p class="small"><b>${r.ok ? "Done" : "Now"}: ${esc(r.v)}</b></p>${reqHow(s, r)}<button class="btn center" data-a="close" style="margin-top:14px"><b>Got it</b></button>`;
  } else if (name === "born") {   // v1.5.9 (Renzio): a birth gets its own announcement, and you choose the name
    const K = (S.newborns || []).map(id => ((s.dyn && s.dyn.kids) || []).find(k => k.id === id)).filter(Boolean), p = BL.spouse ? BL.spouse(s) : null;
    if (!K.length) { S.newborns = null; h = `<button class="btn center" data-a="close"><b>Continue</b></button>`; }
    else h = `<div class="lt-head"><div class="tiny dim">${esc(BL.date(s))}</div><h2 class="cr-won">${K.length > 1 ? "Twins!" : K[0].sex === "f" ? "A daughter" : "A son"}</h2><p class="small muted" style="margin:4px 0 0">${p ? `${esc(p.name)} has given you ${K.length > 1 ? "two children" : `a ${K[0].sex === "f" ? "daughter" : "son"}`}.` : ""} Choose ${K.length > 1 ? "their names" : `${K[0].sex === "f" ? "her" : "his"} name`}, or keep the one the family suggests.</p></div>
      ${K.map(k => `<label class="lab">${k.sex === "f" ? "Daughter" : "Son"}${k.blood ? ` <span class="dim">· something of the dark in ${k.sex === "f" ? "her" : "him"}</span>` : ""}</label><input type="text" id="kidname_${k.id}" value="${esc(k.name)}" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" style="width:100%">`).join("")}
      <button class="btn primary center" data-a="nameborn" style="margin-top:14px"><b>Name ${K.length > 1 ? "them" : K[0].sex === "f" ? "her" : "him"}</b></button><button class="btn center" data-a="close" style="margin-top:8px"><b>Keep the suggested name${K.length > 1 ? "s" : ""}</b></button>`;
  } else if (name === "season") {   // v2.0.0 (Bloodline 2.0, rule 6): a digest: the numbers in one strip, the 3 lines that matter, the rest folded by topic
    h = seasonDigest(s) + `<button class="btn primary center" data-a="close" style="margin-top:14px"><b>Continue</b></button><p class="tiny dim" style="margin:8px 0 0;text-align:center">Turn this pop-up off in Settings</p>`;
  } else if (name === "watch") {
    h = watchSheet(s) + close;
  } else if (name === "acts") {
    h = actsSheet(s) + close;
  } else if (name === "squires") {
    h = squiresSheet(s) + close;
  } else if (name === "seat") {
    h = seatDetail(s, V.seatK) + close;
  } else if (name === "recruit") {
    h = `<h2>Recruit</h2><p class="muted small">Gold <b style="color:var(--ink)">${fmt(s.gold)}</b> · wages ${fmt(Math.round(BL.wages(s)))} a season. New men are paid from next season.</p>${(() => { const loose = `
    ${(() => { const T = ["infantry", "archers", "cavalry"], cur = T.includes(V.rtype) ? V.rtype : "infantry";   // v1.3.9 (Renzio): switch between kinds
      return `<div class="seg" style="margin-bottom:10px">${T.map(t => `<button data-a="rtype" data-t="${t}" class="${cur === t ? "on" : ""}">${esc(C.UNITS[t].name)}</button>`).join("")}</div>`; })()}
    ${["infantry", "archers", "cavalry"].filter(t => t === (["infantry", "archers", "cavalry"].includes(V.rtype) ? V.rtype : "infantry")).map(t => { const u = C.UNITS[t], pool = s.pool[t], cos = s.companies.filter(c => c.type === t && (s.title < 4 || (!c.house && !c.band && !c.levy)));   // v1.4: new hires only join sellswords on wages
      if (t === "cavalry" && s.title < 2) return `<div class="card"><h2>Cavalry</h2><p class="small muted" style="margin:0">From Captain rank.</p></div>`;
      const cash = Math.min(pool, Math.floor(s.gold / (u.hire * BL.hireMult(s, t)))), max = BL.recruitMax(s, t);
      return `<div class="card"><h2>${u.name} <span class="pill">${fmt(pool)} available</span></h2><p class="small muted" style="margin:0 0 6px">${u.hire} gold each, ${u.wage} a season · <b style="color:var(--ink)">you have ${fmt(cos.reduce((a, c) => a + c.men, 0))}</b>${cos.length > 1 ? ` in ${cos.length} companies` : ""}</p>${oneCo(s) ? `<p class="tiny dim" style="margin:0">They join ${esc(s.company.name)}.</p>` : ""}<div class="seg"${oneCo(s) ? ' style="display:none"' : ""}>${[["new", "A new company"], ...cos.map(c => [String(c.id), coLabel(s, c)])].slice(0, 4).map(([id, n]) => `<button data-a="rinto" data-t="${t}" data-id="${id}" class="${(V["into_" + t] || (cos[0] ? String(cos[0].id) : "new")) === id ? "on" : ""}">${esc(n)}</button>`).join("")}</div>
      ${(() => { const n = Math.max(0, Math.min(cash, V["n_" + t] == null ? Math.min(10, max) : V["n_" + t]));
        return `<div class="stepper" style="margin-top:10px"><button class="btn center" data-a="nstep" data-t="${t}" data-d="-10" aria-label="10 fewer">−10</button><button class="btn center" data-a="nstep" data-t="${t}" data-d="-1" aria-label="One fewer">−</button>
        <input type="text" inputmode="numeric" pattern="[0-9]*" id="n_${t}" data-max="${cash}" value="${n}" aria-label="How many ${esc(u.plural)}">
        <button class="btn center" data-a="nstep" data-t="${t}" data-d="1" aria-label="One more">+</button><button class="btn center" data-a="nstep" data-t="${t}" data-d="10" aria-label="10 more">+10</button></div>
        <div id="rprev_${t}">${recruitPreview(s, t, n)}</div>
        <div class="row"><button class="btn primary center" data-a="hire" data-t="${t}" data-n="${n}" ${n > 0 ? "" : "disabled"}><b>Hire ${fmt(n)}</b><span>${fmt(Math.ceil(n * u.hire * BL.hireMult(s, t)))} gold</span></button><button class="btn center" data-a="hire" data-t="${t}" data-n="${max}" ${max > 0 ? "" : "disabled"}><b>Max you can keep (${fmt(max)})</b><span>${fmt(Math.ceil(max * u.hire * BL.hireMult(s, t)))} gold</span></button></div>`; })()}</div>`; }).join("")}`;   // v2.0.2: a lord's Recruit in two pages: free companies, loose sellswords
      return s.title >= 4 && BL.bandOffers ? ptabs("recruit", [["bands", "Free companies", bandOffersHtml(s), (BL.bandOffers(s) || []).length], ["loose", "Sellswords on wages", `<p class="tiny dim" style="margin:0 0 6px">Men hired one by one, paid every season. They join your sellswords on wages.</p>${loose}`]], { first: "loose" }) : loose; })()}${close}`;
  } else if (name === "vetres") {   // v1.3.8: what your spymaster, the gossip or their mind turned up
    const R = V.vetRes || { title: "", text: "" };
    h = `<h2>${esc(R.title)}</h2><p style="font-size:16px">${esc(R.text)}</p><p class="tiny dim">Kept in their file under About them.</p><div class="row"><button class="btn center" data-a="cand" data-kind="wall" data-id="${R.id}"><b>About them</b></button><button class="btn primary center" data-a="vetback"><b>Back</b></button></div>`;
  } else if (name === "treasury") {
    h = treasurySheet(s) + close;
  } else if (name === "trainok") {   // v1.3.4 (Renzio): what training gives, before you commit the season
    h = trainSheet(s, V.trainAsk);
  } else if (name === "hireok") {   // v1.3.3: past the safe limit, ask before hiring
    const A = V.hireAsk || { t: "infantry", n: 0 }, u = C.UNITS[A.t], K = BL.upkeepAfter(s, A.t, A.n), cost = Math.ceil(A.n * u.hire * BL.hireMult(s, A.t));
    h = `<h2>Hire anyway?</h2><p class="small">Need <b>${fmt(K.due)}</b> gold to pay and feed everyone this season and next. After hiring you'll have <b style="color:var(--bad,#e05a5a)">${fmt(Math.max(0, s.gold - cost))}</b> gold${K.have > s.gold - cost ? `, plus ${fmt(K.have - (s.gold - cost))} from your lands by then: <b style="color:var(--bad,#e05a5a)">${fmt(K.have)}</b>` : ""}.</p>
      <p class="small muted">If the gold runs out, unpaid men lose heart and some walk away. A contract or a good season can cover it.</p>
      <div class="row"><button class="btn primary center" data-a="hire" data-t="${A.t}" data-n="${A.n}" data-force="1"><b>Hire ${fmt(A.n)} anyway</b><span>${fmt(cost)} gold</span></button><button class="btn center" data-a="sheet" data-s="recruit"><b>Back</b></button></div>`;
  } else if (name === "market") {
    const fp = BL.foodPrice(s), need = BL.foodNeed(s);
    h = `<h2>${esc(BL.home(s).town)} market</h2><p class="muted small">Gold: <b style="color:var(--ink)">${fmt(s.gold)}</b></p>
    <div class="card"><h2>Food <span class="pill">${fmt(s.food)} in store</span></h2><p class="small muted" style="margin:0">You eat ${fmt(need)} a season. ${+fp.toFixed(2)} gold each${s.season === 3 ? " (winter prices)" : ""}.</p>
      <div class="row">${[1, 2, 4].map(n => `<button class="btn center" data-a="food" data-n="${need * n}"><b>${n} season${n > 1 ? "s" : ""}</b><span>${fmt(Math.ceil(need * n * fp))} gold</span></button>`).join("")}</div></div>
    <div class="card"><h2>Your arms</h2>
      ${s.hero.weapon < 2 ? `<button class="btn" data-a="buyhero" data-k="weapon" ${s.gold >= BL.heroGearCost("weapon", s.hero.weapon + 1, s) ? "" : "disabled"}><b>${["", "Good steel", "A master-forged blade"][s.hero.weapon + 1]}</b><span>${fmt(BL.heroGearCost("weapon", s.hero.weapon + 1, s))} gold. Hits harder.</span></button>` : `<p class="small muted">Your blade is as good as the March can make.</p>`}
      ${BL.buyShield && !s.hero.shield ? `<button class="btn" data-a="buyshield" ${s.gold >= C.SHIELD_COST ? "" : "disabled"}><b>A shield</b><span>${fmt(C.SHIELD_COST)} gold. Carry it with any one-handed weapon: you take less from every blow, but you're slower.</span></button>` : ""}
      ${s.hero.armour < 3 ? `<button class="btn" data-a="buyhero" data-k="armour" ${s.gold >= BL.heroGearCost("armour", s.hero.armour + 1, s) ? "" : "disabled"}><b>${C.GEAR[s.hero.armour + 1].name} armour</b><span>${fmt(BL.heroGearCost("armour", s.hero.armour + 1, s))} gold. Blunts every blow.</span></button>` : `<p class="small muted">You wear the best plate in the March.</p>`}</div>
    <div class="card"><h2>War books</h2>${s.market.books.length ? s.market.books.map(b => `<button class="btn" data-a="buybook" data-b="${b}" ${s.gold >= C.BOOKS[b].price ? "" : "disabled"}><b>${esc(C.BOOKS[b].name)}</b><span>${fmt(C.BOOKS[b].price)} gold. ${esc(C.BOOKS[b].blurb)} Teaches the ${esc(C.TACTICS[C.BOOKS[b].tactic].name.toLowerCase())}.</span></button>`).join("") : `<p class="small muted" style="margin:0">No war books for sale this season. Booksellers come and go.</p>`}</div>${close}`;
  } else if (name === "orders") {
    const o = s.orders, tog = (k, on, label, desc) => `<button class="btn" data-a="order" data-k="${k}" data-v="${on ? 0 : 1}"><b>${label}: ${on ? "On" : "Off"}</b><span>${desc}</span></button>`;
    h = `<h2>Standing orders</h2><p class="muted small">What your captains do without asking you.</p>
    ${tog("pursue", o.pursue, "Pursue the routed", "Ride down a broken enemy: more dead, more bodies, fewer witnesses.")}
    ${s.title >= 4 ? "" : tog("idlework", o.idlework, "Hire out when idle", "In seasons you give your company no work, it guards walls and caravans for coin, and its employers feed it. A lord doesn't hire his men out.")}
    ${tog("autobuy", o.autobuy, "Buy food automatically", "Keep two seasons of food in store.")}
    <label class="lab">Prisoners</label><div class="seg">${[["ransom", "Ransom"], ["release", "Release"], ["execute", "Execute"]].map(([v, n]) => `<button data-a="order" data-k="prisoners" data-v="${v}" class="${o.prisoners === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <p class="tiny dim">Ransom pays. Release earns renown. Execution earns infamy, and leaves more bodies.</p>
    ${s.title >= 4 ? `<label class="lab">When your holdings are besieged</label><div class="seg">${[["ask", "Ask me"], ["lord", "Send a lord"]].map(([v, n]) => `<button data-a="order" data-k="relieve" data-v="${v}" class="${o.relieve === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <label class="lab">When trouble starts in your lands</label><div class="seg">${[["ask", "Leave it to me"], ["lord", "Send a lord"]].map(([v, n]) => `<button data-a="order" data-k="troubles" data-v="${v}" class="${o.troubles === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <p class="tiny dim">"Send a lord" sends your strongest willing sworn lord, with orders to avoid needless risks.</p>` : ""}
    <label class="lab">Refuse contracts when outnumbered</label><div class="seg">${[[0, "Never"], [2, "2 to 1"], [3, "3 to 1"]].map(([v, n]) => `<button data-a="order" data-k="retreat" data-v="${v}" class="${o.retreat === v ? "on" : ""}">${n}</button>`).join("")}</div>${close}`;
  } else if (name === "settings") {
    h = `<h2>Menu</h2>
    <div class="card"><h2>Settings</h2>
      <button class="btn" data-a="set" data-k="sound"><b>Sound: ${SET.sound ? "On" : "Off"}</b></button>
      <button class="btn" data-a="set" data-k="haptics"><b>Vibration: ${SET.haptics ? "On" : "Off"}</b><span>On iPhone this only works in some iOS versions.</span></button>
      <button class="btn" data-a="set" data-k="motion"><b>Motion: ${SET.motion ? "On" : "Off"}</b><span>Fades and pulses.</span></button>
      <button class="btn" data-a="set" data-k="endwarn"><b>Ask before ending a season with actions left: ${SET.endwarn ? "On" : "Off"}</b><span>A check when you press Next season but still have actions.</span></button>
      <button class="btn" data-a="set" data-k="seasonpop"><b>Season report pop-up: ${SET.seasonpop ? "On" : "Off"}</b><span>When a season turns: gold, food, men, the barracks, renown and the dead, before and after.</span></button>
      <button class="btn" data-a="set" data-k="cmdline"><b>Command line: ${SET.cmdline ? "On" : "Off"}</b><span>A typed shortcut box on Home (train, feast, hunt with talbrook, end). Everything it does has a button too.</span></button></div>
    ${S ? `<div class="card"><h2>This life</h2><button class="btn" data-a="sheet" data-s="saves"><b>Saves and backups</b><span>Save to a slot, export a backup file, import one.</span></button><button class="btn" data-a="totitle"><b>Back to the title screen</b><span>Your progress is autosaved every season.</span></button></div>` : ""}
    <div class="card"><h2>About</h2><p class="small muted" style="margin:0">Bloodline ${APP_VERSION}. A free, unofficial, text-only game. Install it to your home screen from your browser's share menu to play offline.</p></div>${close}`;
  } else if (name === "saves") {
    h = `<h2>Saves</h2><p class="muted small">The game autosaves every season. Slots keep a copy you can go back to. Browsers can clear their storage, so export a backup now and then for a long campaign.</p>
    ${[1, 2, 3].map(n => { const m = V.slots[n]; return `<div class="card"><h2>Slot ${n}</h2><p class="small muted" style="margin:0 0 4px">${m ? `${esc(m.name)}, ${esc(m.title)} · ${esc(m.date)}${m.dead ? " · dead" : ""}` : "Empty"}</p><div class="row">${S ? `<button class="btn center" data-a="slotsave" data-n="${n}"><b>Save here</b></button>` : ""}${m ? `<button class="btn center" data-a="slotload" data-n="${n}"><b>Load</b></button>` : ""}</div></div>`; }).join("")}
    <div class="card"><h2>Backup file</h2>
      ${S ? `<button class="btn" data-a="export"><b>Export this life</b><span>Downloads a .json file you can import later.</span></button><button class="btn" data-a="copysave"><b>Copy save to clipboard</b><span>Paste it into notes as a backup.</span></button>` : ""}
      <label class="lab" for="impfile">Import a backup file</label><input type="file" id="impfile" accept=".json,application/json,text/plain">
      <label class="lab" for="imptext">Or paste a save</label><textarea id="imptext" rows="3" placeholder="Paste the save text here">${esc(V.importText)}</textarea>
      <button class="btn" data-a="importtext"><b>Import pasted save</b></button></div>${close}`;
  } else if (name === "pick") h = renderPick(s);
  else if (name === "night") h = sheetNight(s);
  else if (name === "send") h = sheetSend(s);
  else if (name === "captain") h = sheetCaptain(s);
  else if (name === "officers") h = officersSheet(s) + close;
  else if (name === "capone") h = capOneSheet(s) + close;
  else if (name === "lts") h = ltsSheet(s) + close;
  else if (name === "dks") h = dksSheet(s) + close;
  else if (name === "forgeok") h = forgeOkSheet(s);
  else if (name === "castellan") h = sheetCastellan(s);
  else if (name === "build") h = sheetBuild(s);
  else if (name === "council") h = sheetCouncil(s);
  else if (name === "cand") h = candFile(s);
  else if (name === "lore") h = loreSheet(s);
  else if (name === "match") h = sheetMatch(s);
  else if (name === "arrange") h = sheetArrange(s);
  else if (name === "agents") h = sheetAgents(s);
  else if (name === "mission") h = sheetMission(s);
  else if (name === "adv") h = sheetAdv(s);
  else if (name === "mind") h = sheetMind(s);
  else if (name === "puppet") h = sheetPuppet(s);
  else if (name === "edu") h = sheetEdu(s);
  else if (name === "foster") h = sheetFoster(s);
  else if (name === "ward") h = sheetWard(s);
  else if (name === "wall") h = sheetWall(s);
  else if (name === "book") h = sheetBook(s);
  else if (name === "pillar") h = sheetPillar(s);
  else if (name === "legend") h = sheetLegend(s);
  else if (name === "blade") h = sheetBlade(s);
  else if (name === "grant") h = sheetGrant(s);
  else if (name === "unseat") h = sheetUnseat(s);
  else if (name === "keep") h = sheetKeep(s);
  sh.innerHTML = `<div class="wrap fade"><div class="pop">${popBar(h)}${h}</div></div>`; sh.hidden = false; document.body.classList.add("noscroll");
}
function renderPick(s) {
  const id = V.pick, close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  if (id === "contracts") return contractBoard(s) + close;
  if (id === "delve") return `<h2>Delve</h2>${Object.keys(C.DUNGEONS).filter(k => !C.DUNGEONS[k].hollow).map(k => `<button class="btn" data-a="go" data-id="delve" data-o="${k}"><b>${esc(C.DUNGEONS[k].name.replace(/^the /, "The "))}</b><span>${esc(C.DUNGEONS[k].desc)}</span></button>`).join("")}${close}`;
  if (id === "hunt") {
    const lairs = Object.keys(s.lairs).filter(k => s.lairs[k] === 1), men = BL.men(s);
    return `<h2>Hunt</h2><p class="muted small">Alone, no one sees what you do with the body. With men, the hunt is safer but they're witnesses.</p>${lairs.map(k => { const c = C.CREATURES[k]; return `<div class="card"><h2>${esc(c.name)}</h2><p class="small muted" style="margin:0">Near ${esc(C.PLACES[c.place].name)}. Raising it needs ${R[c.rank]} rank necromancy and ${c.dom} dominion.</p>
      <div class="row"><button class="btn center" data-a="go" data-id="hunt" data-o="${k}" data-p="0"><b>Alone</b></button>${men >= 5 ? `<button class="btn center" data-a="go" data-id="hunt" data-o="${k}" data-p="${Math.min(men, 30)}"><b>With ${Math.min(men, 30)} men</b></button>` : ""}</div></div>`; }).join("")}${close}`;
  }
  if (id === "drill") return `<h2>Drill</h2><p class="muted small">Only the companies that can learn the formation drill (0.3 gold per man); the rest stay free. Drilled companies can still take a short job this season (an escort, bandits, raiders or trouble), fighting a little tired (-10%), but not a long contract, a war or a siege.</p>${coPicker(s)}${Object.keys(s.tactics).filter(t => t !== "line").map(t => { const cos = selCos(s).filter(c => BL.drillable(c, t)); return `<button class="btn" data-a="go" data-id="drill" data-o="${t}" ${cos.length ? "" : "disabled"}><b>${esc(C.TACTICS[t].name)}</b><span>${cos.length ? `${cos.map(c => esc(c.name) + (c.drills[t] ? " (done)" : "")).join(", ")}` : "None of your companies can learn this."}</span></button>`; }).join("")}${close}`;
  if (id === "war") return pickWar(s);
  if (id === "scheme") return pickScheme(s);
  if (id === "trouble") {   // v1.8.34: with several troubles, a list first, then who rides against the one you pick
    const TR = BL.troubles(s), one = tid => { const t = s.realm.hold[tid].trouble; return `<div class="co"><div class="top"><b>${esc(C.TROUBLES[t.kind].name)} at ${esc(HNm(tid))}</b></div><p class="small muted" style="margin:2px 0 6px">About ${fmt(t.men)} of them, on ${esc(C.TERRAIN[C.HOLDINGS[tid].terrain].name.toLowerCase())}.</p>${leadButtons(s, "trouble", tid)}</div>`; };
    const pick = V.trT && TR.includes(V.trT) ? V.trT : TR.length === 1 ? TR[0] : null;
    if (pick) return `<h2>Trouble in your lands</h2>${leadNote(s)}${one(pick)}${close}`;
    return `<h2>Trouble in your lands</h2><p class="tiny dim" style="margin:0 0 6px">Pick one to choose who rides.</p>${TR.map(tid => { const t = s.realm.hold[tid].trouble; return `<button class="btn" data-a="trpick" data-id="${tid}"><b>${esc(C.TROUBLES[t.kind].name)} at ${esc(HNm(tid))}</b><span>About ${fmt(t.men)} of them${BL.campaignTargets && s.realm.campaigns.some(c => c.target.kind === "trouble" && c.target.id === tid) ? " · a lord is on it" : ""}.</span></button>`; }).join("") || `<p class="small muted">No trouble right now.</p>`}${close}`;
  }
  if (id === "cover") { const I2 = BL.coverInfo(s); return `<h2>Cover your tracks</h2><p class="muted small">Suspicion ${Math.round(s.suspicion)}%${BL.nightOpen(s) ? `, the rider's trail ${Math.round(s.night.trail)}%` : ""}. Resting takes off about 10 a season; these take off about 20, at a price.</p>${Object.keys(C.COVER).map(k => { const c = C.COVER[k], i = I2[k], ok = i.ok !== false && s.gold >= i.cost; return `<button class="btn" data-a="go" data-id="cover" data-o="${k}" ${ok ? "" : "disabled"}><b>${esc(c.name)} · ${fmt(i.cost)} gold</b><span>${esc(i.ok === false ? i.why : `${c.desc} ${i.gain}${i.odds < 100 ? ` (${i.odds}% chance)` : ""}. ${i.risk}`)}</span></button>`; }).join("")}${close}`; }
  if (id === "adventure") return pickAdventure(s);
  if (id === "wilds") return pickWilds(s);
  if (id === "hunt_guest") return pickHuntGuest(s);
  if (id === "dig") return pickDig(s);
  if (id === "gloam") return pickGloam(s);
  if (id === "study") return `<h2>Study</h2>${more("study", s.books.filter(b => !s.tactics[C.BOOKS[b].tactic]).map(b => `<button class="btn" data-a="go" data-id="study" data-o="${b}"><b>${esc(C.BOOKS[b].name)}</b><span>${esc(C.BOOKS[b].blurb)} Teaches the ${esc(C.TACTICS[C.BOOKS[b].tactic].name.toLowerCase())}.${s.study && s.study.book === b ? " Half read." : ""}</span></button>`))}${close}`;
  return close;
}
function pickWar(s) {
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  const T = BL.warTargets(s), t = V.warT && T.includes(V.warT) ? V.warT : null;
  if (!t) {
    // v1.6.3: your strength against each target; province seats marked and listed first
    const own = BL.men(s), ban = BL.muster(s).reduce((a, m) => a + (m.answer === "comes" || m.answer === "half" ? m.men : 0), 0), you = own + ban;
    const odds = f => { const q = f ? you / f : 9; return q >= 1.5 ? ["Favoured", "var(--ok)"] : q >= 1 ? ["Even", "var(--gold)"] : q >= 0.6 ? ["Hard", "#d98a3a"] : ["Deadly", "var(--bad)"]; };
    const L = T.slice().sort((a, b) => (isProvSeat(b) - isProvSeat(a)) || (BL.defenders(s, a).field - BL.defenders(s, b).field));
    return `<h2>March to war</h2><p class="muted small">Taking a holding starts a war with its house.</p><div class="card"><div class="hrow small"><span class="grow">Your men</span><b>${fmt(own)}</b></div><div class="hrow small"><span class="grow">Levies and banners likely to come</span><b>${fmt(ban)}</b></div><div class="hrow small"><span class="grow">You march with about</span><b>${fmt(you)}</b></div></div>${(() => { const row = id => { const r = s.realm.hold[id], D = BL.defenders(s, id), [ol, oc] = odds(D.field); return `<button class="btn" data-a="warpick" data-id="${id}"><b>${esc(HNm(id))} ${BL.keepTrait && C.KEEP_TRAITS[BL.keepTrait(id)] ? `<span class="pill">${esc(C.KEEP_TRAITS[BL.keepTrait(id)].name)}</span> ` : ""}${isProvSeat(id) ? `<span class="pill" style="border-color:var(--gold);color:var(--gold)">Province seat</span> ` : ""}<span class="pill">House ${esc(C.HOUSES[r.liege].name)}</span></b><span><i style="font-style:normal;font-weight:600;color:${oc}">${ol}</i> · you ~${fmt(you)} vs ~${fmt(D.field)} in the field, then ${fmt(D.gar)} on ${esc(C.WALLS[BL.wallsOf(s, id)].name.toLowerCase())}.</span></button>`; };
      // v1.8.34: one house at a time (tabs); the seats-first, easiest-first order stays inside each
      const hs = [...new Set(L.map(id => s.realm.hold[id].liege))];
      return ptabs("war", hs.map(h => { const M2 = L.filter(id => s.realm.hold[id].liege === h); return [h, C.HOUSES[h] ? C.HOUSES[h].name : h, M2.map(row).join(""), M2.length]; })); })()}${close}`;
  }
  const r = s.realm.hold[t], D = BL.defenders(s, t), M = BL.muster(s), price = M.filter(m => m.answer === "price").reduce((a, m) => a + m.cost, 0);
  const oath = s.realm.liege === r.liege;
  const KT = BL.keepTrait && C.KEEP_TRAITS[BL.keepTrait(t)];
  return `<h2>March on ${esc(HNm(t))}</h2>${KT ? `<p class="small" style="margin:0 0 6px"><b>${esc(KT.name)}.</b> <span class="muted">${esc(KT.desc)}</span></p>` : ""}${BL.kingPower && BL.kingPower(s) && !BL.kingPower(s).weak && !(s.realm.houses[r.liege] && s.realm.houses[r.liege].war) ? `<p class="tiny dim" style="margin:0 0 6px">${esc(BL.kingPower(s).name)} keeps the King's peace: a new war may bring his herald.</p>` : ""}<p class="muted small">${esc(BL.lordName(s, t))} holds it for House ${esc(C.HOUSES[r.liege].name)}. Expect about ${fmt(D.field)} men in the field${C.HOLDINGS[t].seat ? " (the whole house will defend its seat)" : ""}, then ${fmt(D.gar)} on ${esc(C.WALLS[BL.wallsOf(s, t)].name.toLowerCase())}. Their house may send relief while you besiege.</p>
  ${oath ? `<div class="card alert"><p class="small" style="margin:0">You are sworn to House ${esc(C.HOUSES[r.liege].name)}. Marching on their lord breaks your oath, and they will come for your lands.</p></div>` : ""}
  <div class="card"><h2>Your banners</h2>${M.length ? M.map(m => `<div class="hrow small" style="margin:3px 0"><span class="grow">${esc(m.lord || m.name)}</span><span style="color:${m.answer === "comes" ? "var(--ok)" : m.answer === "half" ? "var(--gold)" : "var(--bad)"}">${m.answer === "comes" ? fmt(m.men) : m.answer === "half" ? `${fmt(m.men)} (half)` : m.answer === "price" ? `wants ${fmt(m.cost)} gold` : m.answer === "busy" ? "busy at home" : "refuses"}</span></div>`).join("") : `<p class="small muted" style="margin:0">No banners to call.</p>`}
    <p class="tiny dim" style="margin:6px 0 0">Calling the banners costs each lord's goodwill a little${s.season === 2 ? ", more at harvest" : ""}. Lords who resent you may turn their spears on you in battle.</p></div>
  <label class="lab">Feeding the army</label><div class="seg"><button data-a="warsup" data-v="haul" class="${V.warSup !== "forage" ? "on" : ""}">Haul supplies</button><button data-a="warsup" data-v="forage" class="${V.warSup === "forage" ? "on" : ""}">Forage</button></div>
  <p class="tiny dim">Hauling eats your stores during a siege. Foraging is free but costs men to sickness and desertion, worse in winter.</p>
  ${price ? `<label class="lab">Resentful lords</label><div class="seg"><button data-a="warpay" data-v="0" class="${!V.warPay ? "on" : ""}">Leave them</button><button data-a="warpay" data-v="1" class="${V.warPay ? "on" : ""}">Pay them (${fmt(price)} gold)</button></div>` : ""}
  ${s.origin && BL.artRank(s) >= 3 ? `<label class="lab">Night March</label><div class="seg"><button data-a="warnight" data-v="0" class="${!V.warNight ? "on" : ""}">March by day</button><button data-a="warnight" data-v="1" class="${V.warNight ? "on" : ""}" ${s.hero.mana >= BL.mCost(s, "necro", 3, C.NIGHT_MARCH_MANA) ? "" : "disabled"}>By the dead's roads (${BL.mCost(s, "necro", 3, C.NIGHT_MARCH_MANA)} mana)</button></div><p class="tiny dim">The army moves at night on paths the dead keep. You arrive unseen: their line is shaken and you know their formation, and no relief comes for two seasons.</p>` : ""}
  <button class="btn primary center" data-a="wargo" style="margin-top:12px"><b>Sound the march</b><span>${fmt(BL.men(s))} of your men + ${fmt(M.reduce((a, m) => a + m.men, 0) + (V.warPay ? M.filter(m => m.answer === "price").reduce((a, m) => a + m.full, 0) : 0))} from your banners</span></button>
  <button class="btn center" data-a="warpick" data-id=""><b>Choose another target</b></button>${close}`;
}
function pickScheme(s) {
  // v1.8.4 (Renzio): request an audience: an honest offer, gold or a threat, with the Mind's help; read him first to know the odds and whether he'd talk
  const close = `<button class="btn center" data-a="close"><b>Back</b></button>`, rk = BL.mindRank(s), mc = rk >= 2 ? BL.mindCost(s, 2) : 0, mind = !!(V.audMind && rk >= 2 && s.hero.mana >= mc);
  const pc = (i) => i.exact ? `${Math.round(i.p * 100)}%` : `${Math.round(i.lo * 100)}–${Math.round(i.hi * 100)}%`;
  // v1.8.33 (Renzio: "pressing just changes the states but I don't know if the action is commenced"): the Mind switch is labelled as a setting,
  // the offers below are what you tap, and an empty list or a used court action says why
  const T = BL.schemeTargets(s).filter(id => !V.audOnly || id === V.audOnly), A = BL.actions(s).find(a => a.id === "scheme"), shut = !A || !A.ok;
  const none = T.length ? "" : `<p class="small" style="color:var(--warn);margin:8px 0">${esc(V.audOnly && BL.schemeWhy ? `${s.realm.hold[V.audOnly] && s.realm.hold[V.audOnly].lord ? s.realm.hold[V.audOnly].lord.name : "He"} can't be approached. ${BL.schemeWhy(s, V.audOnly)}` : "No lord you can reach right now. You can approach the lords of other houses in your own provinces and the ones next to them (not a great house's seat).")}</p>`;
  // v1.8.34: the list first (lords by house, best odds), then one lord's page with the offers
  if (!V.audOnly && T.length > 1) {
    const best = id => { const i = BL.audienceInfo(s, id, "bribe", mind), j = BL.audienceInfo(s, id, "promise", mind); return Math.round(Math.max(i.exact ? i.p : i.hi, j.exact ? j.p : j.hi) * 100); };
    const row = id => { const r = s.realm.hold[id], L = r.lord; return `<button class="btn" data-a="audpick" data-id="${id}"><b>${esc(L.name)} · up to ${best(id)}%</b><span>${esc(HNm(id))} · ${fmt(r.levy)} levies · ${esc(L.traits.map(t => C.LORD_TRAITS[t].name).join(", "))}</span></button>`; };
    const hs = [...new Set(T.map(id => s.realm.hold[id].liege))];
    return `<h2>Request an audience ${ibtn("i-aud")}</h2>${itxt("i-aud", "A private word with another house's lord. If he turns, he brings his holding and every one of his levies. If he refuses, a loyal lord tells his liege; others keep it to themselves. Uses your court action. Reading him first (the Mind) shows the exact odds and whether he'd talk.")}
      ${shut ? `<p class="small" style="color:var(--warn);margin:4px 0 8px">${esc(A ? A.why || "You can't hold an audience this season." : "You can't hold an audience this season.")}</p>` : ""}
      <p class="tiny dim" style="margin:0 0 6px">Pick a lord to see the offers.</p>${ptabs("aud", hs.map(h => { const M = T.filter(id => s.realm.hold[id].liege === h).sort((a, b) => best(b) - best(a)); return [h, C.HOUSES[h].name, more("aud-" + h, M.map(row)), M.length]; }))}${close}`;
  }
  return `<h2>Request an audience ${ibtn("i-aud")}</h2>${itxt("i-aud", "A private word with another house's lord. If he turns, he brings his holding and every one of his levies. If he refuses, a loyal lord tells his liege; others keep it to themselves. Uses your court action.")}
  ${shut && T.length ? `<p class="small" style="color:var(--warn);margin:4px 0 8px">${esc(A ? A.why || "You can't hold an audience this season." : "You can't hold an audience this season.")}</p>` : ""}${none}
  ${rk >= 2 && T.length ? `<label class="lab">How you speak <span class="dim">· a setting, then pick an offer below</span></label><div class="seg" style="margin-bottom:8px"><button data-a="audmind" data-v="0" class="${mind ? "" : "on"}">Words only</button><button data-a="audmind" data-v="1" class="${mind ? "on" : ""}" ${s.hero.mana >= mc ? "" : "disabled"}>Lean on his mind (${mc} mana)</button></div>` : ""}
  ${T.map(id => { const r = s.realm.hold[id], L = r.lord, cost = BL.bribeCost(s, id), I = k => BL.audienceInfo(s, id, k, mind), ip = I("promise"), ib = I("bribe"), it = I("threat");
    return `<div class="card"><h2>${esc(L.name)}</h2><p class="small muted" style="margin:0">${esc(HNm(id))}, sworn to House ${esc(C.HOUSES[r.liege].name)}. ${fmt(r.levy)} levies. ${L.traits.map(t => C.LORD_TRAITS[t].name).join(", ")}.</p>
    <p class="tiny" style="margin:4px 0;color:${ip.exact ? "var(--soft)" : "var(--dim)"}">${ip.exact ? `You've read him. If he refuses: <b>${Math.round(ip.risk * 100)}%</b> he tells House ${esc(C.HOUSES[r.liege].name)}.${ip.lean ? ` His heart is with House ${esc(C.HOUSES[ip.lean].name)}.` : ""}` : "Odds are a guess, and you can't tell if he'd talk."}${!ip.exact && rk >= 0 ? ` <button class="chip" data-a="audread" data-id="${id}" ${s.hero.mana >= BL.mindCost(s, 0) ? "" : "disabled"}>Read him first (${BL.mindCost(s, 0)} mana)</button>` : ""}</p>
    <div class="row"><button class="btn center" data-a="go" data-id="scheme" data-o="${id}" data-how="promise" ${shut ? "disabled" : ""}><b>An honest offer · ${pc(ip)}</b><span>Protection and a place at your court. Free.</span></button><button class="btn center" data-a="go" data-id="scheme" data-o="${id}" data-how="bribe" ${s.gold >= cost && !shut ? "" : "disabled"}><b>Gold · ${pc(ib)}</b><span>${fmt(cost)} gold</span></button>${it.p ? `<button class="btn center" data-a="go" data-id="scheme" data-o="${id}" data-how="threat" ${shut ? "disabled" : ""}><b>Threaten · ${pc(it)}</b><span>Infamy. He'll hate you.</span></button>` : ""}</div></div>`; }).join("")}${close}`;
}
function sheetNight(s) {
  const N = s.night, D = BL.nightDeeds(s), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Done</b></button>`;
  const sel = V.nightDeed && C.NIGHT_DEEDS[V.nightDeed] ? V.nightDeed : null;
  if (sel && C.NIGHT_DEEDS[sel].target) {
    const T = BL.nightTargets(s, sel);
    return `<h2>${esc(C.NIGHT_DEEDS[sel].name)}</h2><p class="muted small">Whose halls?</p>${T.map(id => nightRow(s, sel, id)).join("")}<button class="btn center" data-a="nightdeed" data-d=""><b>Back</b></button>`;
  }
  const a = BL.alibi(s, s.siege ? "siege" : "rest");
  return `<h2>Tonight ${ibtn("i-night")}</h2><p class="muted small">${esc(N.name.replace(/^./, c => c.toUpperCase()))} rides after your day.</p>${itxt("i-night", "A good day alibi (contracts, drilling, the pits, the siege camp) keeps the trail cold; resting or practising alone doesn't. Repeating the same deed, or striking close to where you are, leaves a clearer trail.")}
  <button class="btn ${N.plan ? "" : "primary"}" data-a="nightset" data-d=""><b>Stay in</b><span>The trail cools and you rest.</span></button>
  ${D.map(d => `<button class="btn hollow ${N.plan && N.plan.deed === d.id ? "primary" : ""}" data-a="${d.target ? "nightdeed" : "nightset"}" data-d="${d.id}" ${d.ok ? "" : "disabled"}><b>${esc(d.name)} · ${d.mana} mana</b><span>${esc(d.ok ? d.desc : d.why)}</span></button>`).join("")}${close}`;
}
const isProvSeat = id => Object.values(C.PROVINCES).some(p => p.seat === id);
function reqHow(s, r) {
  const T = r.t, P = x => `<p class="small">${x}</p>`;
  if (/renown$/.test(T)) return P("Renown comes from fighting and from being seen: contracts and battles you lead yourself (half if a captain leads), pit fights, hunts, tourneys, beasts slain, feasts and holding court. Every action after your first in a season gives half.");
  if (/gold to found/.test(T)) return P("Earn gold with labour, pit fights and small jobs, then found your company from the Home tab.");
  if (/ men$/.test(T)) return P(s.title >= 4 ? "Hire sellswords on the Army tab, sign free companies, raise household men in your barracks, or muster your levies." : "Recruit on the Army tab (Recruit). Watch the wages and food: you need to pay them through next season. Winning contracts brings in the gold.");
  if (/Win a battle/.test(T)) return P("Take a contract with 300 or more enemies and win it. The contract board shows each job's size and odds; lead it yourself or send a captain.");
  if (/Win land/.test(T)) return P("Around 120 renown and 700 men, a summons comes: Lord Vane's war, or the defence of Ashford. Answer it and win the battle to be granted land. If you lose, another chance comes later.");
  if (/province seat/.test(T)) {
    const seats = (BL.warTargets ? BL.warTargets(s) : []).filter(id => isProvSeat(id)), D = id => BL.defenders(s, id);
    return P("Each of the 8 provinces has one seat, the great house's castle (Highgate for Kessmoor, Greyhelm for the Wintermarch and so on). Take one and you hold that province.") +
      P("How: <b>Fight and explore → March to war</b> and pick the seat, or <b>Realm → Send a lord</b> against it (several lords can ride together). You win the field battle, then hold the siege until they starve or you storm it. Seats are strong, so bring your banners, the Hollow, and a full purse for wages.") +
      (seats.length ? P(`In reach now: ${seats.map(id => `<b>${esc(C.HOLDINGS[id].name)}</b> (${esc(C.PROVINCES[C.HOLDINGS[id].prov].short)}, ~${fmt(D(id).field)} in the field)`).join(", ")}.`) : P("No seat is in reach yet. You can march on holdings in your own provinces and the ones next to them, so take holdings toward a seat first. The crown's seat can't be taken until you're High Lord."));
  }
  if (/sworn lords/.test(T)) return P("A lord is sworn to you when their holding's liege is you. Take a holding that has a lord (war or a lord you send) and keep them, or turn a lord with <b>Court → Scheme</b> (bribes, threats, a marriage). Keep their opinion above 25 or they may rebel.");
  return P("Keep playing toward it; the number fills as you go.");
}
function sheetSend(s) {
  const R = s.realm, close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const lords = BL.sworn(s).filter(id => !BL.inField(s, id) && R.hold[id].lord.op >= 25);
  const T = BL.campaignTargets(s), O = V.send;
  if (!lords.length) return `<h2>Send a lord</h2><p class="muted">No sworn lord is both free and willing (opinion 25+).</p>${close}`;
  O.lords = (O.lords || (O.lord ? [O.lord] : [])).filter(id => lords.includes(id)); if (!O.lords.length) O.lords = [lords[0]]; O.lord = O.lords[0];
  const many = O.lords.length > 1, brings = O.lords.reduce((a, id) => a + R.hold[id].levy, 0);
  if (!O.target || !T.some(t => t.kind + ":" + t.id === O.target)) O.target = T.length ? T[0].kind + ":" + T[0].id : null;
  if (O.co && !s.companies.some(c => c.id === +O.co && c.captain && c.men > 0 && !BL.awayCompanies(s).includes(c.id))) O.co = null;   // v1.8.10: an empty captain's post (v1.8.5) can't go
  const L = R.hold[O.lord].lord, label = t => t.kind === "trouble" ? `${C.TROUBLES[R.hold[t.id].trouble.kind].name} at ${HNm(t.id)}` : t.kind === "threat" ? `Break the siege of ${HNm(t.id)}` : `Take ${HNm(t.id)}${isProvSeat(t.id) ? " (province seat)" : ""}`;
  // v1.8.34: three pages (who rides, against what, how), with the odds and Send always under them
  const tgt = T.find(t => O.target === t.kind + ":" + t.id);
  const pWho = `<p class="tiny dim" style="margin:0 0 6px">Tap more than one to ride together.</p>${lords.map(id => `<button class="btn ${O.lords.includes(id) ? "primary" : ""}" data-a="sendset" data-k="lord" data-v="${id}"><b>${esc(R.hold[id].lord.name)}</b><span>${fmt(R.hold[id].levy)} levies · ${BL.opTier(R.hold[id].lord.op)} · ${esc(R.hold[id].lord.traits.map(t => C.LORD_TRAITS[t].name).join(", "))}</span></button>`).join("")}`;
  const pAgainst = `${T.length ? more("send", T.filter((t, i) => i < 6 || (t.kind === "holding" && isProvSeat(t.id))).map(t => `<button class="btn ${O.target === t.kind + ":" + t.id ? "primary" : ""}" data-a="sendset" data-k="target" data-v="${t.kind}:${t.id}"><b>${esc(label(t))} ${sendPill(s, O, t)}</b><span>About ${fmt(t.men)} ${t.kind === "holding" ? "in the field, then a siege" : "of them"}. ${many ? "They bring" : "He brings"} ~${fmt(brings)}.${t.kind === "holding" ? ` ${esc(keepDist(s, t.id))}` : ""}</span></button>${t.kind === "holding" ? `<button class="chip" data-a="keep" data-id="${t.id}" style="margin:-4px 0 8px">Details: ${esc(HNm(t.id))}</button>` : ""}`), 4) : `<p class="small muted">Nothing to send him against.</p>`}`;   // v2.0.2: past four, the rest fold
  const pHow = `<label class="lab" style="margin-top:0">Orders</label><div class="seg">${Object.keys(C.ORDERS).map(k => `<button data-a="sendset" data-k="orders" data-v="${k}" class="${(O.orders || "careful") === k ? "on" : ""}">${esc(C.ORDERS[k].name)}</button>`).join("")}</div>
  <p class="tiny dim">${esc(C.ORDERS[O.orders || "careful"].desc)}</p>
  <label class="lab">A captain at his side</label><div class="seg"><button data-a="sendset" data-k="co" data-v="" class="${!O.co ? "on" : ""}">None</button>${s.companies.filter(c => c.captain && c.men > 0 && !BL.awayCompanies(s).includes(c.id)).slice(0, 3).map(c => `<button data-a="sendset" data-k="co" data-v="${c.id}" class="${+O.co === c.id ? "on" : ""}">${esc(c.captain.name.split(" ")[0])}</button>`).join("")}</div>
  <p class="tiny dim">${O.co ? `${esc(s.companies.find(c => c.id === +O.co).captain.name)} and ${esc(s.companies.find(c => c.id === +O.co).name)} go too: honest reports, a restrained lord, more strength. ${L.traits.includes("proud") ? `${esc(L.name)} is proud and will resent the minder.` : ""}` : "He goes alone with his levies."}</p>
  ${s.court && s.court.wall.length ? `<label class="lab">One of the Pillars at his side</label><div class="seg"><button data-a="sendset" data-k="wall" data-v="" class="${!O.wall ? "on" : ""}">None</button>${s.court.wall.filter(w => !w.away && !w.held && !R.campaigns.some(c => c.wall === w.id)).slice(0, 3).map(w => `<button data-a="sendset" data-k="wall" data-v="${w.id}" class="${+O.wall === w.id ? "on" : ""}">${esc(w.name.replace(/^(Ser|Dame) /, "").split(" ")[0])}</button>`).join("")}</div><p class="tiny dim">A Wallsworn keeps the lord honest like a captain does, and doesn't take a company away from you.</p>` : ""}`;
  return `<h2>Send a lord ${ibtn("i-send")}</h2>${itxt("i-send", "A sworn lord rides with his own levies. It doesn't use your season. Without one of your captains or Pillars at his side, he may lie about losses, pocket the loot, or burn villages in your name.")}
  <p class="small" style="margin:0 0 6px"><b>${esc(many ? `${L.name} and ${O.lords.length - 1} more` : L.name)}</b>${tgt ? ` against <b>${esc(label(tgt))}</b>` : ""} · ${esc(C.ORDERS[O.orders || "careful"].name.toLowerCase())}${O.co || O.wall ? ", with a minder" : ""}</p>
  ${ptabs("send", [["who", "Who", pWho, O.lords.length], ["against", "Against", pAgainst, null], ["how", "How", pHow, null]], { first: "against" })}
  ${sendOddsLine(s, O)}<button class="btn primary center" data-a="senddo" ${O.target ? "" : "disabled"}><b>Send ${many ? `${O.lords.length} lords` : esc(L.name)}</b></button>${close}`;
}
// v1.8.29 (Renzio): Send a lord shows its odds like the contract board, worked out the way the season rolls it (BL.campaignOdds)
const sendArgs = (O, t) => ({ lord: O.lord, with: (O.lords || []).slice(1), target: t, orders: O.orders || "careful", co: O.co ? +O.co : null, cos: O.co ? [+O.co] : [], wall: O.wall ? +O.wall : null });
const sendPill = (s, O, t) => { const A = BL.campaignOdds && BL.campaignOdds(s, sendArgs(O, t)); return A ? `<span class="pill ${A.diff === "Easy" ? "good" : A.diff === "Even" ? "" : "bad"}" data-sodds="${A.win}">${A.diff} · ~${A.win}%</span>` : ""; };
function sendOddsLine(s, O) {
  if (!O.target) return ""; const [kind, id] = O.target.split(":"), A = BL.campaignOdds && BL.campaignOdds(s, sendArgs(O, { kind, id })); if (!A) return "";
  const many = (O.lords || []).length > 1, he = many ? "they" : "he";
  const bits = [`About ${A.win}% to win${kind === "holding" ? " the field" : ""}: ${fmt(A.mine)} strength against ${fmt(A.enemy)}.`];
  if (kind === "holding") bits.push(`Then about ${A.siege} season${A.siege === 1 ? "" : "s"} of siege before it falls.`);
  if (A.wait) bits.push(`Careful orders: ${he}'ll hold back and wait for your word while under 1.3 to 1.`);
  if (A.coward) bits.push(`A coward with no minder: he may hold back anyway.`);
  return `<p class="small" data-sendodds="${A.win}" style="margin:10px 0 4px"><b>Odds</b> ${sendPill(s, O, { kind, id })} <span class="muted">${esc(bits.join(" "))}</span></p>`;
}
function sheetCaptain(s) {
  const c = s.companies.find(x => x.id === V.capCo), close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  if (!c) return close;
  const vets = s.realm.standouts, hires = BL.captainHires(s), line = k => `command ${k.skill}, sword ${R[k.sword || 0]}${(k.known || []).length ? `, ${(k.known || []).map(t => C.CAPTAIN_TRAITS[t].name).join(", ")}` : ""}${(k.traits || []).length > (k.known || []).length ? ", ?" : ""}`;
  return `<h2>Captain of ${esc(c.name)}</h2><p class="muted small">Now: ${esc(c.captain.name)} (${esc(line(c.captain))}). A captain's command makes his company fight better; his traits colour how.</p>
  ${vets.length ? `<label class="lab">Veterans who stood out</label>${vets.map(v => `<button class="btn" data-a="capset" data-k="v${v.id}"><b>${esc(v.name)}</b><span>${esc(line(v))}. ${esc(BL.bondTier(v.bond))}. Free.</span></button>`).join("")}` : ""}
  <label class="lab">Sellsword captains for hire</label>${hires.map(k => `<button class="btn" data-a="capset" data-k="h${k.id}" ${s.gold >= k.cost ? "" : "disabled"}><b>${esc(k.name)} · ${fmt(k.cost)} gold</b><span>${esc(line(k))}. A stranger.</span></button>`).join("")}${close}`;
}
/* v0.7.6: each company does one job a season; pick who goes */
// v1.8.37: on a short job (the contract board, trouble) drilled companies are free too; a long contract leaves them home
const freeC = s => BL.freeCos(s, V.pick === "contracts" || V.pick === "trouble");
const drilledFree = (s, c) => (BL.used(s).cos || {})[c.id] === "drill";
function selCos(s) { const F = freeC(s), off = V.coOff || [], p = F.filter(c => !off.includes(c.id)); return p.length ? p : F; }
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
function twinTag(s, c, same) {
  if (same.length < 2) return "";
  if (ROWSUB && (c.splitOff || c.rejoin || same.some(x => x.rejoin === c.id))) return "";
  const U = BL.used(s), job = U.cos && U.cos[c.id];
  if (c.splitOff || c.rejoin) return " (stayed home)";
  if (job && same.some(x => x.rejoin === c.id)) return " (on a job)";
  return ` ${same.indexOf(c) + 1}`;
}
function coPicker(s) {
  const F = freeC(s); if (F.length < 2) return "";
  const on = selCos(s).map(c => c.id);
  return `<label class="lab">Who goes <span class="dim">(the rest can take another job)</span></label><div class="chips">${F.map(c => `<button class="pill${on.includes(c.id) ? " good" : ""}" data-a="cosel" data-id="${c.id}">${on.includes(c.id) ? "✓ " : ""}${esc(coLabel(s, c))} · ${fmt(c.men)}${drilledFree(s, c) ? " · drilled" : ""}</button>`).join(" ")}</div>`;
}
/* v1.1.3 (Renzio): pick a night target knowing who they are: their liege and what that house thinks of you, what it costs
   you in trail, what it does to them, and warning tags (your wife's kin, an ally, a ward's family; at war with you is good) */
/* v1.1.4 (Renzio): the Recruit page shows the numbers live as you pick: gold now and after hiring, upkeep a season
   before and after (wages plus food), and how long it lasts. Amber when it's tight, red past what you can keep: the
   only hard stop is hiring men you'd be unable to pay and feed through next season. */
// v1.3.4: training asks first: where you stand, what this season gives, and Confirm / Cancel
const TRAIN_ASK = { train_sword: 1, train_art: 1, train_mind: 1, train_fire: 1, seek: 1 };
function trainSheet(s, id) {
  const A = BL.actions(s).find(x => x.id === id);
  return `<h2>${esc(A ? A.name : "Train")}</h2>${trainKV(s, id) || `<p class="small muted">${esc(A ? A.desc : "")}</p>`}
    <div class="row" style="margin-top:12px"><button class="btn primary center" data-a="act" data-id="${id}" data-ok="1"><b>Confirm</b><span>Uses an action</span></button><button class="btn center" data-a="trainno"><b>Cancel</b></button></div>`;
}
// v1.8.6 (Renzio): spar with one of your people while you train
function sparBlock(s, id) {
  const SP = id === "train_sword" && BL.sparPartners ? BL.sparPartners(s) : [], cur = SP.find(x => x.ref === s.sparWith), pv = cur && BL.sparPreview(s, cur.ref);
  return SP.length ? `<label class="lab" style="margin-top:8px">Spar with <span class="dim">(bond +4)</span></label><div class="row" style="flex-wrap:wrap;gap:6px"><button class="chip${cur ? "" : " on"}" data-a="spar" data-r="">Train alone</button>${SP.slice(0, 10).map(x => `<button class="chip${cur === x ? " on" : ""}" data-a="spar" data-r="${x.ref}">${esc(x.p.name.replace(/^(Ser|Dame) /, "").split(" ")[0])} <span class="dim">${esc(x.post.split(",")[0])} · ${C.RANKS[x.rank]}</span></button>`).join("")}</div>${pv ? `<p class="tiny" style="margin:4px 0 0;color:var(--soft)">${pv.learn ? `${esc(pv.name)} is the better sword: you learn faster.` : pv.teach ? `${esc(pv.name)} learns from you: ${pv.have}/${pv.need} toward ${C.RANKS[pv.rank + 1]} (+${pv.pts} a session).` : "Evenly matched: good for you both."}</p>` : ""}` : "";
}
// v1.8.9 (Renzio): spar from the person's own card too (Pillars, captains, lieutenants); it's your sword training for the season
function sparBtn(s, ref) {
  if (!BL.sparPartners) return ""; const P = BL.sparPartners(s).find(x => x.ref === ref); if (!P) return "";
  const A = BL.actions(s).find(x => x.id === "train_sword"), pv = BL.sparPreview(s, ref), first = esc(P.p.name.replace(/^(Ser|Dame) /, "").split(" ")[0]);
  const what = pv.learn ? `${first} is the better sword: you learn faster.` : pv.teach ? `${first} learns from you: ${pv.have}/${pv.need} toward ${C.RANKS[pv.rank + 1]} (+${pv.pts}).` : "An even match: good for you both.";
  return `<button class="btn" data-a="sparnow" data-r="${esc(ref)}" ${A && A.ok ? "" : "disabled"}><b>Spar with ${first}</b><span>${A && A.ok ? `Your sword training this season. Bond +4. ${what}` : esc((A && A.why) || "You can't train this season.")}</span></button>`;
}
// v1.3.5 (Renzio): the training tiles show where you stand and this season's gain, without a tap
function tileXP(s, id) {
  const P = BL.trainPreview(s, id), H = s.hero, R = C.RANKS; if (!P) return "";
  const r = { train_sword: [BL.swordRank(s), H.sword, P.sword, C.SWORD_XP], train_art: [BL.artRankRaw(s), H.necro, P.necro, C.ART_XP], train_mind: [BL.mindRank(s), H.mind || 0, P.mind, C.MIND_XP], train_fire: [BL.fireRank(s), H.fire || 0, P.fire, C.FIRE_XP] }[id];
  // v1.3.6 (Renzio): out of how much, e.g. 875/1,000
  if (id === "train_fire" && BL.fireCapped(s)) return `<i class="txp">${R[r[0]]} · needs Arcana ${BL.fireArcanaFor(r[0] + 1)} <em>(you ${H.stats.arcana})</em></i>`;   // v1.6.4
  if (r) { const nx = r[3][r[0] + 1]; return `<i class="txp">${R[Math.max(0, r[0])]} · ${fmt(r[1])}${nx != null ? `/${fmt(nx)}` : ""} xp <em>+${fmt(r[2])}</em></i>`; }
  if (id === "seek") { const nx = C.LORE_NEED[H.lore + 1]; return `<i class="txp">Lore ${H.lore} · ${fmt(H.lorePts)}${nx != null ? `/${fmt(nx)}` : ""} pts <em>+${P.lore}</em></i>`; }
  return "";
}
function trainKV(s, id) {
  const A = BL.actions(s).find(x => x.id === id), P = BL.trainPreview(s, id), H = s.hero, R = C.RANKS;
  const line = (label, xp, T, rank, gainN, held) => { const nx = T[rank + 1];
    return `<dt>${label}</dt><dd><b>${R[Math.max(0, rank)]}</b> · ${fmt(xp)} xp${nx != null ? `<br><span class="tiny dim">${R[rank + 1]} at ${fmt(nx)} (${fmt(Math.max(0, nx - xp))} to go)</span>` : `<br><span class="tiny dim">The highest rank</span>`}</dd>
      <dt>This season</dt><dd><b style="color:var(--good,#74c487)">+${fmt(gainN)} xp</b>${nx != null && xp + gainN >= nx && !held ? ` <span class="pill gold">rank up</span>` : ""}</dd>`; };
  let kv = "";
  if (P) {
    if (id === "train_sword") kv = line("Sword", H.sword, C.SWORD_XP, BL.swordRank(s), P.sword);
    else if (id === "train_art") kv = line("Necromancy", H.necro, C.ART_XP, BL.artRankRaw(s), P.necro);
    else if (id === "train_mind") kv = line("The Mind", H.mind || 0, C.MIND_XP, BL.mindRank(s), P.mind);
    else if (id === "train_fire") { kv = line("Fire", H.fire || 0, C.FIRE_XP, BL.fireRank(s), P.fire, BL.fireCapped(s)); if (BL.fireCapped(s)) kv += `<dt>Held back</dt><dd><b style="color:var(--warn)">Needs Arcana ${BL.fireArcanaFor(BL.fireRank(s) + 1)}</b> (you have ${H.stats.arcana}). Your xp is enough; the rank comes when your arcana does. Practising Fire or the art can raise it.</dd>`; }
    else if (id === "seek") { const nx = C.LORE_NEED[H.lore + 1]; kv = `<dt>Lore</dt><dd><b>Level ${H.lore}</b> · ${fmt(H.lorePts)} points${nx != null ? `<br><span class="tiny dim">Level ${H.lore + 1} at ${nx} (${Math.max(0, nx - H.lorePts)} to go)</span>` : ""}</dd><dt>This season</dt><dd><b style="color:var(--good,#74c487)">+${P.lore} lore</b>${P.necro ? ` and +${fmt(P.necro)} necromancy xp` : ""}</dd>`; }
    if (P.gold < 0) kv += `<dt>Cost</dt><dd>${fmt(-P.gold)} gold</dd>`;
  }
  const risk = { train_art: "A small chance someone sees.", train_fire: "A small chance someone sees.", train_mind: "People sometimes feel you there." }[id] || "";
  const rep = A && A.plan && V.repeat > 1 ? `<p class="tiny dim" style="margin:6px 0 0">Set to repeat for ${V.repeat} seasons: about this much each season.</p>` : "";
  return P ? `<dl class="kv" style="margin:6px 0 0">${kv}</dl>${risk ? `<p class="tiny dim" style="margin:6px 0 0">${risk}</p>` : ""}${rep}${sparBlock(s, id)}` : "";
}
/* v1.3.8 (Renzio: "how do I check the income my lands bring in?"): every coin in and out, per season */
function treasurySheet(s) {
  const I = s.title >= 4 && BL.realmIncome ? BL.realmIncome(s) : null, HN = id => C.HOLDINGS[id] ? C.HOLDINGS[id].name : id;
  const inc = [], out = [], row = (L, label, v, sub) => L.push({ label, v: Math.round(v), sub });
  let landRows = "";
  if (I) {
    const dir = BL.direct(s), sw = BL.sworn(s).filter(id => s.realm.hold[id].lord.op >= 25), swNo = BL.sworn(s).length - sw.length;
    landRows = dir.map(id => `<dt>${esc(HN(id))}</dt><dd>+${fmt(BL.holdingGold(s, id))} gold · +${fmt(BL.holdingFood(s, id))} food${BL.prosOf ? ` <span class="tiny dim">${esc(BL.prosTier(BL.prosOf(s, id)).toLowerCase())}</span>` : ""}</dd>`).join("")
      + sw.map(id => `<dt>${esc(HN(id))}</dt><dd>+${fmt(Math.round(BL.holdingGold(s, id) * 0.12))} gold <span class="tiny dim">tribute from ${esc(s.realm.hold[id].lord.name)}</span></dd>`).join("")
      + (swNo ? `<dt>Unhappy lords</dt><dd class="tiny dim">${swNo} sworn lord${swNo === 1 ? " pays" : "s pay"} nothing until they like you more</dd>` : "");
    row(inc, "Your lands", I.gold, `${dir.length} held, ${sw.length} paying tribute${BL.prosOf && dir.length ? `; prosperity ${Math.round(dir.reduce((a, id) => a + BL.prosOf(s, id), 0) / dir.length)} on average` : ""}`);
    if (I.wages) row(out, "Garrisons", I.wages);
  }
  const R = s.dep && s.dep.routes ? Object.keys(s.dep.routes) : []; if (R.length && BL.routeIncome) row(inc, "Trade routes", R.reduce((a, h) => a + BL.routeIncome(s, h), 0), R.map(h => "House " + (C.HOUSES[h] ? C.HOUSES[h].name : h)).join(", "));
  const army = s.companies.filter(c => c.men > 0);
  if (army.length) row(out, "Army wages", BL.wages(s), army.filter(c => !c.band).map(c => `${coLabel(s, c)} ${fmt(Math.round(c.men * (C.UNITS[c.type] ? C.UNITS[c.type].wage + C.GEAR[c.gear].wage : 0) * (c.house ? 0.8 : 1)))}`).slice(0, 6).join(" · "));
  if (BL.councilWages && BL.councilWages(s)) row(out, "Council", BL.councilWages(s));
  if (BL.watchWages && BL.watchWages(s)) row(out, "The Lantern Watch", BL.watchWages(s));
  const need = BL.foodNeed(s), grow = I ? I.food : 0, buy = Math.max(0, need - grow) * BL.foodPrice(s);
  if (buy) row(out, "Food to buy", buy, `you eat ${fmt(need)} a season${grow ? `, your lands grow ${fmt(grow)}` : ""}`);
  const tin = inc.reduce((a, r) => a + r.v, 0), tout = out.reduce((a, r) => a + r.v, 0), net = tin - tout;
  const L = r => `<dt>${esc(r.label)}</dt><dd>${fmt(r.v)}${r.sub ? `<br><span class="tiny dim">${esc(r.sub)}</span>` : ""}</dd>`;
  const lasts = net >= 0 ? "Your steady income covers your costs." : `About ${fmt(Math.max(0, Math.floor(s.gold / -net)))} season${Math.floor(s.gold / -net) === 1 ? "" : "s"} before the gold runs out, without contracts or loot.`;
  return `<h2>Treasury</h2><p class="muted small" style="margin:0 0 6px">Gold <b style="color:var(--ink)">${fmt(s.gold)}</b> · food ${fmt(s.food)}. Steady money each season; contracts, loot and spending come on top.</p>
    <div class="card"><h2>Coming in <span class="pill good">+${fmt(tin)}</span></h2>${inc.length ? `<dl class="kv">${inc.map(L).join("")}</dl>` : '<p class="small muted" style="margin:0">Nothing steady yet. Lands come with a lordship; trade routes later.</p>'}
    ${landRows ? fold("tr-lands", "<b>Each holding</b>", `<dl class="kv">${landRows}</dl>`) : ""}</div>
    <div class="card"><h2>Going out <span class="pill bad">−${fmt(tout)}</span></h2>${out.length ? `<dl class="kv">${out.map(L).join("")}</dl>` : '<p class="small muted" style="margin:0">Nothing.</p>'}</div>
    <div class="card"><dl class="kv"><dt>Each season</dt><dd><b style="color:${net >= 0 ? "var(--ok)" : "var(--bad)"}">${net >= 0 ? "+" : "−"}${fmt(Math.abs(net))}</b></dd>${s.goldLast != null ? `<dt>Last season</dt><dd>${s.goldLast >= 0 ? "+" : "−"}${fmt(Math.abs(s.goldLast))} <span class="tiny dim">all in</span></dd>` : ""}</dl><p class="tiny dim" style="margin:4px 0 0">${lasts}</p></div>`;
}
function recruitPreview(s, t, n) {
  const K0 = BL.upkeepAfter(s, t, 0), K = BL.upkeepAfter(s, t, n), max = BL.recruitMax(s, t);
  const I = s.title >= 4 && BL.realmIncome ? BL.realmIncome(s) : null, net = I ? Math.max(0, I.gold - I.wages) : 0;
  const cost = Math.ceil(n * C.UNITS[t].hire * BL.hireMult(s, t));
  const bad = n > max, tight = !bad && n && K.seasons < 3, col = bad ? "var(--bad,#e05a5a)" : tight ? "var(--warn,#e0a050)" : "var(--ink)";
  const up0 = Math.round(K0.wage + K0.foodGold), up1 = Math.round(K.wage + K.foodGold);
  // v1.3.3 (Renzio): say the numbers; past the safe limit Hire still works, after a warning
  const inc2 = Math.max(0, K.have - (s.gold - cost)), short = `Need ${fmt(K.due)} to pay everyone this season and next. You have ${fmt(Math.max(0, K.have))}${inc2 ? ` (with ${fmt(inc2)} from your lands)` : ""}.`;
  const note = bad ? `${short} ${max ? `Safe up to ${fmt(max)}.` : "You're already short without hiring."}` : !max && (s.pool[t] || 0) > 0 ? `${short.replace(/^Need/, "You need")}` : tight ? "Tight: you'll need work or income soon." : "";
  // v1.3.5 (Renzio): how many you have, and where the new men go
  const cos = s.companies.filter(c => c.type === t && (s.title < 4 || (!c.house && !c.band && !c.levy))), into = V["into_" + t] || (cos[0] ? String(cos[0].id) : "new"), co = cos.find(c => String(c.id) === into);
  const tot = cos.reduce((a, c) => a + c.men, 0), add = Math.min(n, s.pool[t] || 0), pl = C.UNITS[t].plural.toLowerCase();
  const menRow = `<dt>Men</dt><dd>${co ? `${esc(coLabel(s, co))} ${fmt(co.men)} → <b>${fmt(co.men + add)}</b>` : oneCo(s) ? `${esc(C.UNITS[t].name)} 0 → <b>${fmt(add)}</b>` : `A new company of <b>${fmt(add)}</b>`}${cos.length > 1 && co ? `<br><span class="tiny dim">all ${esc(pl)} ${fmt(tot)} → ${fmt(tot + add)}</span>` : ""}</dd>`;
  return `<dl class="kv" style="margin:8px 0 0">${menRow}<dt>Gold</dt><dd>${fmt(s.gold)} → <b style="color:${col}">${fmt(s.gold - cost)}</b></dd>
    <dt>Upkeep</dt><dd>${fmt(up0)} → <b style="color:${col}">${fmt(up1)}</b> a season<br><span class="tiny dim">wages ${fmt(K.wage)} · ${K.foodGold ? `food ${fmt(K.foodGold)}` : "fed by your lands"}</span></dd>
    ${I ? `<dt>Income</dt><dd>+${fmt(net)} a season <span class="tiny dim">from your lands</span></dd>` : ""}
    <dt>Lasts</dt><dd><b style="color:${col}">${K.seasons >= 99 ? "paid for by your lands" : `~${K.seasons} season${K.seasons === 1 ? "" : "s"}`}</b></dd></dl>
    ${note ? `<p class="tiny" style="margin:4px 0 0;color:${bad || !max ? "var(--bad,#e05a5a)" : "var(--warn,#e0a050)"}">${note}</p>` : ""}`;
}
function nightRow(s, sel, id) {
  const r = s.realm.hold[id], h = r.liege, H = h && h !== "you" ? s.realm.houses[h] : null, D = C.NIGHT_DEEDS[sel], N = s.night || {};
  const loc = s.siege ? C.HOLDINGS[s.siege.target].prov : BL.start(s).prov, near = C.HOLDINGS[id].prov === loc ? 1.3 : 1;
  const tr = Math.round(D.trail * near * (N.last === sel ? 1.4 : 1) * (1 - s.hero.stats.cunning / 60) * ((N.legend || 0) > 60 ? 1.2 : 1));
  const opW = v => v >= 40 ? "friendly" : v >= 10 ? "warm" : v > -10 ? "neutral" : v > -40 ? "cold" : "hostile";
  const cruel = r.lord && r.lord.traits.some(t => t === "cruel" || t === "greedy");
  const tags = [];
  if (H && H.war) tags.push(["at war with you", "good"]);
  if (h && BL.spouseHouse && BL.spouseHouse(s) === h) tags.push(["your spouse's kin", "bad"]);
  else if (h && BL.isAlly && BL.isAlly(s, h)) tags.push(["your ally", "bad"]);
  if (s.dyn && (s.dyn.wards || []).some(w => w.from === id)) tags.push(["you hold their child", "bad"]);
  if (cruel) tags.push(["squeezes his people", "good"]);
  if (r.fled) tags.push(["lord fled", ""]);
  const effect = sel === "wagon" ? `+~${fmt(Math.min(300, 40 + Math.round(C.HOLDINGS[id].levy * 0.012)))} gold` : sel === "haunt" ? `They lose ~${fmt(Math.round(r.levy * 0.05))} men${r.haunt ? `; haunted ${r.haunt} of 3` : ""}` : sel === "terror" ? `They lose ~${fmt(Math.round(C.HOLDINGS[id].levy * 0.08))} men and rents` : "";
  return `<button class="btn hollow" data-a="nightset" data-d="${sel}" data-t="${id}"><b>${esc(HNm(id))}</b>
    <span>${esc(BL.lordName(s, id))}. ${H ? `Sworn to House ${esc(C.HOUSES[h].name)}, ${opW(H.op)} to you (${Math.round(H.op)}). ` : ""}~${fmt(Math.round(r.levy))} men. ${effect ? `${esc(effect)}. ` : ""}Trail +~${tr} before your alibi.</span>
    ${tags.length ? `<span style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${tags.map(([t, c]) => `<span class="pill ${c}">${esc(t)}</span>`).join("")}</span>` : ""}</button>`;
}
function leadNote(s) {
  const k = selCos(s).filter(c => c.captain).sort((a, b) => (b.captain.skill || 1) - (a.captain.skill || 1))[0], left = BL.slotsLeft(s);
  return `${coPicker(s)}<p class="tiny dim" style="margin:0 0 8px">${BL.ledThisSeason(s) ? "You've already led a job this season, so a captain must lead." : !left ? "You've used your season, so a captain must lead." : "Lead it yourself (a short job takes one action, a long one both: full renown, generalship, and you can use the dead), or send a captain (your actions stay free: half the renown, no generalship, nobody raised)."}${k ? ` Your best captain: ${esc(k.captain.name)}, command ${k.captain.skill || 1}.` : ""}</p>`;
}
const oddsPill = (s, c, sh) => { const O = BL.contractOdds(s, c, sh, false, selCos(s).map(x => x.id)); return `<span class="pill ${/easy/i.test(O.diff) ? "good" : O.diff === "Even" ? "" : "bad"}" data-codds="${esc(c.id)}">${O.diff} · ~${O.win}%</span>`; };
function leadButtons(s, id, o) {
  // v1.3.9 (Renzio): choose which captain leads (household or sellsword); the best one is picked until you choose
  const caps = selCos(s).filter(c => c.captain).sort(BL.capCmp), k = caps.find(c => c.id === V.leadCap) || caps[0];
  const n = BL.leadSlots(s, id, { id: o });
  const pick = caps.length > 1 ? `<label class="lab" style="margin-top:6px">Who leads if you don't</label><div class="row" style="flex-wrap:wrap">${caps.slice(0, 8).map(c => `<button class="chip${c === k ? " on" : ""}" data-a="leadpick" data-id="${c.id}">${esc(c.captain.name.replace(/^(Ser|Dame) /, "").split(" ")[0])} · ${c.captain.skill || 1}${c.house ? " · household" : ""}</button>`).join("")}</div>` : "";
  return `${pick}<div class="row">${BL.canLead(s, id, { id: o }) ? "" : `<button class="btn center" data-a="go" data-id="${id}" data-o="${esc(o)}"><b>Lead it</b><span>${n > 1 ? "Two actions" : "One action"}</span></button>`}${k ? `<button class="btn center" data-a="go" data-id="${id}" data-o="${esc(o)}" data-cap="${k.id}"><b>Send ${esc(k.captain.name.replace(/^(Ser|Dame) /, "").split(" ")[0])}</b><span>Command ${k.captain.skill || 1}</span></button>` : ""}</div>${["contracts", "gloam"].includes(id) && (k || selCos(s)[0]) ? seatLeadButtons(s, id, o, k || selCos(s)[0]) : ""}`;   // v1.8.18: a Pillar or the Marshal can lead a company with no captain
}
// v1.3.1: send your Marshal or your First Pillar in the captain's place (once a season each)
function seatLeadButtons(s, id, o, k) {
  const P = BL.seatLeaders ? BL.seatLeaders(s) : []; if (!P.length) return "";
  const lab = by => by === "keeper" ? "First Pillar" : String(by).startsWith("pillar:") ? "Pillar" : BL.seatName(s, "marshal");
  return `<div class="row">${P.map(p => `<button class="btn center" data-a="go" data-id="${id}" data-o="${esc(o)}" data-cap="${k.id}" data-by="${p.by}"><b>Send your ${esc(lab(p.by))}</b><span>${esc(String(p.name).replace(/^(Ser|Dame) /, "").split(" ")[0])} · command ${p.skill}</span></button>`).join("")}</div>`;
}
/* v1.4 (Renzio): the contract board. Pick who leads (you, your Marshal, the First Pillar or any captain), who rides with
   them as co-commanders, and how many of each kind go from your household, each free company and your other sellswords. */
const grpOf = (s, c) => s.title < 4 ? "you" : c.levy ? "levy" : c.band ? c.band : c.house ? "house" : "wage";
const grpName = (s, g) => g === "you" ? (s.company ? s.company.name : "Your company") : g === "house" ? "Household" : g === "levy" ? "Levies" : g === "wage" ? "Sellswords on wages" : ((BL.bands(s)[g] || {}).name || "Sellswords");
const kindName = c => C.UNITS[c.type] ? C.UNITS[c.type].name : c.type;
const kindTwin = (s, c) => { if (s.title < 4) return coLabel(s, c); const tw = s.companies.filter(x => x.type === c.type && (x.band || "") === (c.band || "") && !!x.house === !!c.house && !!x.levy === !!c.levy); return kindName(c) + (tw.length > 1 ? ` ${tw.indexOf(c) + 1}` : ""); };
const lab2 = by => by === "keeper" ? "First Pillar" : String(by).startsWith("pillar:") ? "Pillar" : BL.seatName(S, "marshal");
const short = n => String(n || "").replace(/^(Ser|Dame|Lady|Lord) /, "").split(/[ ,]/)[0];
const shortK = n => { const m = /^(Ser|Dame) /.exec(String(n || "")); return (m ? m[0] : "") + short(n); };   // v1.7.8: knights keep their Ser
function boardSend(s) { const out = {}; for (const c of freeC(s)) { const v = V.send && V.send[c.id]; out[c.id] = v == null ? c.men : Math.max(0, Math.min(c.men, Math.round(v))); } return out; }
// v1.8.38 (Renzio: "lands that prosper and pay more if I do well"): prosperity on a keep's page, and where it's heading
function prosRow(s, id, mine) {
  const p = BL.prosOf(s, id), T = BL.prosTarget(s, id), W = BL.prosWhy(s, id).slice(1), dir = T > p + 2 ? "rising" : T < p - 2 ? "falling" : "steady";
  const why = W.length ? W.map(([n, v]) => `${n} ${v > 0 ? "+" : ""}${v}`).join(", ") : "nothing helping or hurting";
  return `<dt>Prosperity</dt><dd data-pros="${Math.round(p)}">${Math.round(p)} · ${esc(BL.prosTier(p))} <span class="dim">(rents ×${BL.prosMult(s, id).toFixed(2)})</span>${mine ? `<div class="small muted">${dir === "steady" ? "Steady" : `${cap1(dir)} toward ${Math.round(T)}`}: ${esc(why)}.</div>` : dir !== "steady" ? ` <span class="dim">${dir}</span>` : ""}</dd>`;
}
function boardLeaders(s) {
  const L = [{ k: "you", name: "You", sub: s.hero.name }];
  // v1.8.5 (Renzio): one style for every leader chip: the name first, then their post
  for (const p of (BL.seatLeaders ? BL.seatLeaders(s) : [])) { const post = lab2(p.by); L.push({ k: "by:" + p.by, name: short(p.name), sub: /Pillar/.test(post) ? post : post.charAt(0).toLowerCase() + post.slice(1), skill: p.skill, sword: p.sword, traits: [], who: p }); }
  for (const c of freeC(s).filter(c => c.captain && !BL.hurt(s, c.captain)).sort(BL.capCmp))
    L.push({ k: "co:" + c.id, name: shortK(c.captain.name), sub: (c.captain.acting ? "lieutenant · " : "captain · ") + (s.title >= 4 ? (c.band ? grpName(s, c.band).replace(/^the /, "") : c.house ? "household" : "sellsword") : kindName(c).toLowerCase()), skill: BL.cmdOf(c.captain), sword: c.captain.sword, traits: c.captain.known || [], co: c });
  return L;
}
// v1.7.8 (Renzio): lieutenants can ride as co-commanders (behind "+ lieutenants"); they lead only the men at home while their captain is out
function boardLts(s) { const L = []; for (const c of freeC(s)) (c.lts || []).forEach((l, i) => { if (!BL.hurt(s, l)) L.push({ k: `lt:${c.id}:${i}`, name: shortK(l.name), sub: "lieutenant · " + kindName(c).toLowerCase(), skill: l.skill || 1, sword: l.sword, traits: l.known || [], lt: 1 }); }); return L; }
function boardLead(s) {
  const L = boardLeaders(s), cur = L.find(x => x.k === V.lead); if (cur) return cur;
  const first = s.contracts[0], youOk = first && !BL.canLead(s, "contracts", { id: first.id });
  return youOk ? L[0] : L.find(x => x.co) || L.find(x => x.k.startsWith("by:")) || L[0];
}
function boardArmy(s) {
  const lead = boardLead(s), actLt = lead.co && lead.co.captain && lead.co.captain.acting;
  // a lieutenant standing in leads only when no captain rides: any captain or seat holder outranks them
  const all = boardLeaders(s).filter(x => x.k !== "you" && x.k !== lead.k && (!actLt || (x.co && x.co.captain.acting))).concat(boardLts(s)), co2 = all.filter(x => (V.co2 || []).includes(x.k));
  const W = {}; const add = (traits, w) => { for (const t of traits || []) W[t] = Math.min(1.5, (W[t] || 0) + w); };
  if (lead.k !== "you") add(lead.traits, 1); for (const x of co2) add(x.traits, 0.5);
  const champs = (lead.k !== "you" ? BL.champWorth(lead) : 0) + co2.reduce((a, x) => a + BL.champWorth(x), 0);
  return { lead, cands: all, lt2: co2.filter(x => x.lt).map(x => x.k.slice(3)), co2: co2.filter(x => x.co).map(x => x.co.id), seat2: co2.filter(x => x.who).map(x => x.k.slice(3)), on: co2.map(x => x.k), perks: W, champs, send: boardSend(s) };
}
const boardOdds = (s, c, A) => { const O = BL.sendOdds(s, c, A.send, A.lead.k === "you", A.champs); return `<span class="pill ${/easy/i.test(O.diff) ? "good" : O.diff === "Even" ? "" : "bad"}" data-codds="${esc(c.id)}">${O.diff} · ~${O.win}%</span>`; };
// v1.8.2 (Renzio): which formations the men you're sending allow; gold = ready, dim = tap to see what's missing
function fchips(s, send) {
  const sh = { inf: 0, cav: 0, arch: 0 }; let tot = 0;
  for (const id in send) { const c = s.companies.find(x => x.id === +id), n = send[id]; if (!c || !(n > 0)) continue; sh[C.UNITS[c.type].cls] += n; tot += n; }
  if (!tot) return "";
  const p = k => sh[k] / tot, NM = { inf: "spearmen", cav: "cavalry", arch: "archers" }, dr = (t, cls) => s.companies.some(c => c.men > 0 && C.UNITS[c.type].cls === cls && c.drills[t]);
  const NEED = { shieldwall: [["inf", 0.5]], hammer: [["cav", 0.1]], feigned: [["cav", 0.15]], pass: [], envelop: [["cav", 0.1]], rotation: [["inf", 0.6]], longbow: [["arch", 0.25]] };
  const DRILL = { hammer: ["inf", "cav"], feigned: ["cav"], pass: ["inf"], envelop: ["inf", "cav"], rotation: ["inf"], longbow: ["arch"] };
  const WHERE = { hammer: "Not in forest, marsh or a pass.", feigned: "Not in a marsh.", pass: "Only when defending a pass or ford.", envelop: "Needs open ground.", longbow: "Only when you're defending." };
  const chips = Object.keys(NEED).filter(t => s.tactics[t]).map(t => { const miss = NEED[t].filter(([k, f]) => p(k) < f).map(([k, f]) => `needs ${Math.round(f * 100)}% ${NM[k]}, you have ${Math.round(p(k) * 100)}%`).concat((DRILL[t] || []).filter(cls => !dr(t, cls)).map(cls => `drill your ${NM[cls]} in it first`));
    const why = `${C.TACTICS[t].name}: ${miss.length ? cap1(miss.join("; ")) + "." : "ready."}${WHERE[t] ? " " + WHERE[t] : ""}`;
    return `<button class="chip${miss.length ? " no" : " on"}" data-a="fwhy" data-w="${esc(why)}">${esc(C.TACTICS[t].name)}</button>`; });
  return chips.length ? `<label class="lab" style="margin-top:6px">Formations this mix allows</label><div class="row" style="flex-wrap:wrap;gap:6px">${chips.join("")}</div>` : "";
}
function boardLive(s) {
  const A = boardArmy(s), men = Object.values(A.send).reduce((a, n) => a + n, 0), l = $("#sndtot"); if (l) l.textContent = `${fmt(men)} men`;
  const fc = $("#fchips"); if (fc) fc.innerHTML = fchips(s, A.send);
  for (const c of s.contracts) { const el = document.querySelector(`[data-codds="${CSS.escape(c.id)}"]`); if (el) el.outerHTML = boardOdds(s, c, A); }
}
// v1.7.2 (Renzio's pick): who stays home guards it; tired men fight worse
function contractBoard(s) {
  const A = boardArmy(s), F = freeC(s), lead = A.lead, men = Object.values(A.send).reduce((a, n) => a + n, 0);
  // v1.6.9 (Renzio: "why do the captains have archers, cavalry?"): the word is the company they captain, the number their command skill
  const chip = (x, on, act) => `<button class="chip${on ? " on" : ""}" data-a="${act}" data-v="${x.k}">${esc(x.name)}${x.k !== "you" && x.sub && x.sub !== x.name ? ` <span class="dim">${esc(x.sub)}</span>` : ""}${x.skill ? ` <span class="dim">· cmd ${x.skill}</span>` : ""}</button>`;
  const all = boardLeaders(s), more = !!V.boardAll, cut = L => more ? L : L.filter(x => !x.co || x === lead).slice(0, 4).concat(L.filter(x => x.co && x !== lead).slice(0, 5));
  const leaders = cut(all), moreChip = all.length > leaders.length || more ? `<button class="chip" data-a="ball">${more ? "Fewer" : `+${all.length - leaders.length} more`}</button>` : "";
  let h = `<h2>${s.title >= 4 ? `Deeds ${ibtn("deedhelp")}` : "The contract board"}</h2>${s.title >= 4 ? itxt("deedhelp", "A lord doesn't hire out for pay. These are your duties: outlaws and reavers in your lands, the pass, your liege's summons. They pay in renown, your people's love, your liege's favour and what you take from the beaten; outlaws and reavers carry the crown's bounty, and clearing them makes your lands richer. Your rents pay your army.") : ""}
    <label class="lab">Who leads <span class="dim">(their men · cmd = command skill)</span></label><div class="row" style="flex-wrap:wrap">${leaders.map(x => chip(x, x.k === lead.k, "blead")).join("")}${moreChip}</div>
    <p class="tiny dim" style="margin:2px 0 6px">${lead.k === "you" ? "You lead: full renown and generalship, and you can use the dead. A short job takes one action, a long one both." : `${esc(lead.name)} leads: your actions stay free, half the renown, nobody raised. Their traits work for the whole army.`}</p>`;
  if (A.cands.length) h += `<label class="lab">Co-commanders <span class="dim">(their traits at half strength; each fights as a champion)</span></label><div class="row" style="flex-wrap:wrap">${(more ? A.cands.filter(x => !x.lt) : A.cands.filter(x => !x.lt).filter((x, i) => i < 6 || A.on.includes(x.k))).map(x => chip(x, A.on.includes(x.k), "bco2")).join("")}${A.cands.some(x => x.lt) ? (V.boardLts ? A.cands.filter(x => x.lt).map(x => chip(x, A.on.includes(x.k), "bco2")).join("") + `<button class="chip" data-a="blts">Hide lieutenants</button>` : `<button class="chip" data-a="blts">+ lieutenants${A.cands.filter(x => x.lt && A.on.includes(x.k)).length ? ` (${A.cands.filter(x => x.lt && A.on.includes(x.k)).length})` : ""}</button>`) : ""}</div>`;
  const P = Object.keys(A.perks);
  if (P.length || A.champs) h += `<div class="tiny dim" style="margin:4px 0 6px">${P.map(t => `<b>${esc(C.CAPTAIN_TRAITS[t].name)}${A.perks[t] !== 1 ? ` ×${A.perks[t]}` : ""}</b>: ${esc(C.COMMAND_PERKS[t] || "")}`).join("<br>")}${A.champs ? `${P.length ? "<br>" : ""}Commanders as champions: +${A.champs} strength` : ""}</div>`;
  // the men: one block per household, free company and the rest, a slider per kind
  // v1.7.7 (Renzio): only the men still free are listed; who is out on a job shows on the Army tab
  const G = [], BU = BL.used(s), AWAY = BL.awayCompanies ? BL.awayCompanies(s) : [];
  for (const c of F) { if (!(c.men > 0)) continue; const fr = true; const g = grpOf(s, c); let e = G.find(x => x.g === g); if (!e) G.push(e = { g, cos: [], busy: [] }); (fr ? e.cos : e.busy).push(c); }
  const busyLine = c => `${fmt(c.men)} ${esc(kindName(c).toLowerCase())}${c.captain ? ` with ${esc(c.captain.name.replace(/^(Ser|Dame) /, "").split(" ")[0])}` : ""}${AWAY.includes(c.id) ? " (away with a lord)" : BU.cos[c.id] ? "" : " (busy)"}`;
  h += `<label class="lab">Who goes <b id="sndtot">${fmt(men)} men</b></label><p class="tiny dim" style="margin:2px 0 0">Men you hold back stay free for other work this season.</p>` + G.map(e => { const B = BL.bands(s)[e.g];
    return `<div class="co"><div class="top"><b>${esc(cap1(grpName(s, e.g)))} <span class="small muted" style="font-weight:400">· ${fmt(e.cos.reduce((a, c) => a + c.men, 0))} free</span></b>${B ? `<span class="pill">${BL.bandLeft(s, e.g) > 0 ? `${BL.bandLeft(s, e.g)} season${BL.bandLeft(s, e.g) === 1 ? "" : "s"} left` : "last season"}</span>` : ""}</div>${(() => { const K = []; for (const c of e.cos) { let k = K.find(x => x.type === c.type); if (!k) K.push(k = { type: c.type, cos: [] }); k.cos.push(c); } return K; })().map(k => { const tot = k.cos.reduce((a, c) => a + c.men, 0), v = k.cos.reduce((a, c) => a + A.send[c.id], 0), st = Math.max(1, Math.round(tot / 40)), ids = k.cos.map(c => c.id).join(",");
      // v1.6.5 (Renzio): one slider per kind under each heading, not "Spearmen 1, 2, 3"; the men are shared out across that kind's companies
      return `<div class="hrow small" style="margin-top:4px"><span class="grow">${esc(kindName(k.cos[0]))}${k.cos.some(c => drilledFree(s, c)) ? ` <span class="dim">· drilled: short jobs only, -10%</span>` : ""}</span><b id="snd_${ids.replace(/,/g, "_")}">${fmt(v)} of ${fmt(tot)}</b></div><input type="range" data-send="${ids}" min="0" max="${tot}" step="${st}" value="${v}" style="width:100%" aria-label="${esc(kindName(k.cos[0]))} sent">`; }).join("")}</div>`; }).join("");
  h += `<div id="fchips">${fchips(s, A.send)}</div>`;
  h += `<p class="tiny dim" style="margin:4px 0 8px">The rest stay home and can take other work. Only the men you send can fall. Spears hold a charge, archers loose before the lines meet, horse runs down the beaten.</p>`;
  const sent = Object.keys(A.send).filter(k => A.send[k] > 0).map(Number), dSent = sent.filter(id => drilledFree(s, { id }));
  h += s.contracts.map(c => { const long = !BL.shortJob(s, "contracts", { id: c.id }), rest = long ? sent.filter(id => !dSent.includes(id)) : sent, seatCo = rest[0] || ((long ? F.filter(x => !drilledFree(s, x)) : F)[0] || {}).id;
    const attr = lead.co ? `data-cap="${lead.co.id}"` : lead.who ? `data-cap="${seatCo}" data-by="${lead.k.slice(3)}"` : "";
    // v1.8.37: a long job can't take drilled men; they stay home
    const dr = long && dSent.length ? (lead.co && drilledFree(s, lead.co) ? `${lead.name}'s men drilled this season: short jobs only.` : !rest.length || seatCo == null ? "Drilled men can only take a short job this season." : "") : "";
    const why = dr || (lead.k === "you" ? BL.canLead(s, "contracts", { id: c.id }) : ""), n = BL.leadSlots(s, "contracts", { id: c.id });
    const note = long && dSent.length && !dr ? ` Your drilled men stay home: it's a long job.` : "";
    return `<div class="co"><div class="top"><b>${esc(c.name)}</b>${boardOdds(s, c, A)}</div><p class="small muted" style="margin:2px 0 6px">${esc(c.desc)} ${esc(C.PLACES[c.place].name.replace(/^the /, "The "))} (${esc(C.TERRAIN[c.terrain].name.toLowerCase())}). About ${fmt(c.est)} enemies. ${c.deed ? esc(BL.deedPays(s, c)) : `Pays ${fmt(c.pay)} gold plus loot.`}${note}</p>
      <button class="btn center${why ? "" : " primary"}" data-a="go" data-id="contracts" data-o="${esc(c.id)}" ${attr} ${why || !men ? "disabled" : ""}><b>${lead.k === "you" ? "Lead it" : `Send ${esc(lead.name)}`}</b><span>${why ? esc(why) : lead.k === "you" ? (n > 1 ? "Both actions" : "One action") : "Your actions stay free"}</span></button></div>`; }).join("");
  return h;
}
function sheetBuild(s) {
  const id = V.buildId, r = s.realm.hold[id], close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  const close2 = V.buildBack ? `<button class="btn center" data-a="keep" data-id="${id}" style="margin-top:14px"><b>Back</b></button>` : close;
  return `<h2>Build at ${esc(HNm(id))}</h2><p class="muted small">${srcPill(id)} ${esc(BL.srcText ? BL.srcText(id) : C.RESOURCES[C.HOLDING_RES[id]].name)} ${esc(C.WALLS[BL.wallsOf(s, id)].name)}. ${BL.slotsUsed(s, id)} of ${C.BUILD_SLOTS[C.HOLDINGS[id].kind]} building slots used. Gold: ${fmt(s.gold)}.</p>
  ${BL.buildOptions(s, id).map(o => `<button class="btn ${o.hidden ? "hollow" : ""}" data-a="build" data-k="${o.id}" ${o.ok ? "" : "disabled"}><b>${esc(o.name)}${o.built ? " · built" : ` · ${fmt(o.cost)} gold`}${o.own ? ' <span class="pill gold">Its source</span>' : ""}</b><span>${esc(o.why && !o.ok ? o.why : `${o.desc} ${o.seasons} seasons, then ${o.upkeep} a season.`)}</span></button>`).join("")}${close2}`;
}
function sheetCastellan(s) {
  const id = V.castId, r = s.realm.hold[id], close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
  return `<h2>Castellan of ${esc(HNm(id))}</h2><p class="muted small">${r.cast ? `Now: ${esc(r.cast.name)} (command ${r.cast.skill}).` : "Nobody holds it for you."} A better castellan holds out longer. A greedy one, with no love for you, might open the gates.</p>
  ${(() => { const O = BL.castellanOptions(s, id), b = o => `<button class="btn" data-a="castset" data-k="${o.key}" ${o.key[0] === "k" && s.gold < o.who.cost ? "disabled" : ""}><b>${esc(o.label)}</b><span>${esc(o.desc)}</span></button>`;   // v1.8.34: pages
    const yours = O.filter(o => o.key[0] !== "k"), hire = O.filter(o => o.key[0] === "k");
    return ptabs("cast", [["yours", "Your people", more("cast", yours.map(b)), yours.length], ["hire", "For hire", hire.map(b).join(""), hire.length]]); })()}${close}`;
}
function renderDeath(s) {
  const d = s.dead, sh = $("#sheet"), big = s.chronicle.filter(e => e.big).slice(-8);
  sh.innerHTML = `<div class="wrap fade" style="text-align:center"><div class="pop"><div class="crest" style="margin-top:20px">${bannerSVG(s.house ? s.house.sigil : s.company ? s.company.banner : null, 90)}</div>
    <h2 style="font-size:24px">Here lies ${esc(BL.styledName ? BL.styledName(s) : BL.heroName(s))}${s.dyn && s.dyn.rulers.length ? " " + esc(s.dyn.rulers[s.dyn.rulers.length - 1].title || "") : ""}</h2><p class="muted">${esc(d.cause)}.<br>${esc(BL.titleName(s))}. ${esc(d.date)}, aged ${d.age}.</p>
    <div class="card chron" style="text-align:left"><h2>What the chronicle remembers</h2>${big.map(e => `<p>${esc(e.t)}<small>${esc(e.d)}</small></p>`).join("") || '<p class="muted">Not much.</p>'}</div>
    <p class="small muted">${s.dyn && s.dyn.gen > 1 ? `The line of House ${esc(s.house ? s.house.name : "")} ends after ${s.dyn.gen} generations, with no child to carry it on.` : "No child to carry the line on. The bloodline ends here."}</p>
    <button class="btn primary center" data-a="new"><b>Begin a new life</b></button><button class="btn center" data-a="totitle"><b>Title screen</b></button></div></div>`;
  sh.hidden = false; document.body.classList.add("noscroll");
}

/* ---------- master render ---------- */
function render() { renderAll(); if (S && window.BLM && window.BLM.startReplays) window.BLM.startReplays(S, SET.motion); if (S) setTimeout(fillPreviews, 0); }
function renderAll() {
  if (!SET.motion) document.body.classList.add("calm"); else document.body.classList.remove("calm");
  const sh = $("#sheet");
  if (V.screen === "title") { renderTitle(); if (V.sheet) renderSheet(V.sheet); else { sh.hidden = true; document.body.classList.remove("noscroll"); } return; }
  if (V.screen === "create") { renderCreate(); sh.hidden = true; document.body.classList.remove("noscroll"); return; }
  renderGame();
  if (S.dead) { renderDeath(S); return; }
  if (S.pending) { V.sheet = null; renderPending(S); topIfNew("p:" + S.pending.type + ":" + (S.pending.id || "")); return; }
  if (V.cres && !V.sheet) { const R = V.cres; if (!R.msg && S.battles.length === R.nb && Math.floor(S.gold) === R.gold && BL.men(S) === R.men && Math.floor(S.renown) === R.renown && S.report.join() === R.rep.join()) V.cres = null; else V.sheet = "cresult"; }
  if (S.newborns && S.newborns.length && !V.sheet) V.sheet = "born";
  if (V.wantLedger && !V.sheet) { V.wantLedger = 0; if (S.ledger && S.ledger.from && !S.dead) V.sheet = "season"; }
  if (V.sheet) { try { renderSheet(V.sheet); topIfNew("s:" + V.sheet); } catch (e) { V.lastErr = `${APP_VERSION} sheet ${V.sheet}: ${e && e.stack ? e.stack : e}`.slice(0, 1500); console.error(e); V.sheet = null; renderGame(); toast(`That page hit a bug: ${e && e.message ? e.message : e}`); sh.hidden = true; } return; }
  sh.hidden = true; sh.innerHTML = ""; document.body.classList.remove("noscroll"); shownKey = "";
}
let lastScroll = null;
// v1.8.33 (Renzio): whatever opens in the pop-up (a contract's results after the board, a battle, an event) starts at its top
let shownKey = "";
function topIfNew(k) { const sh = $("#sheet"); if (k !== shownKey) { shownKey = k; if (sh && !sh.hidden) sh.scrollTop = 0; } }
function rerender(keepScroll) {
  const sh = $("#sheet"), y = keepScroll ? sh.scrollTop : 0, was = sh.hidden ? "" : (V.shown || "");
  render();
  // v1.8.33 (Renzio): a new pop-up (a contract's results after the board, say) opens at its top; the same one keeps its place
  const now = sh.hidden ? "" : (V.sheet || ""); V.shown = now;
  if (keepScroll && now === was) sh.scrollTop = y; else if (!sh.hidden) sh.scrollTop = 0;
}

/* ---------- after every change: sounds, autosave ---------- */
function changed(o = {}) {
  if (S && S.sys.length > V.lastSys) { SFX.level(); buzz(20, 2); }
  V.lastSys = S ? S.sys.length : 0;
  autosave(); rerender(o.keep);
}

/* ---------- taps ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]"); if (!el || el.disabled) return;
  const a = el.dataset.a, d = el.dataset;
  SFX.ready();
  try { handle(a, d, el); } catch (err) { console.error(err); toast("Something went wrong. Your game was saved."); }
});
document.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "cname") V.create.name = t.value;
  if (t.id === "bladename") V.bladeName = t.value;
  if (t.id === "rebladename") V.reblade = t.value;
  if (t.id === "sumshare") { V.sumShare = +t.value; const o = Object.assign({}, V.sum || {}, V.sumPick || {}); /* v1.7.4: your lead and riders stay picked while you drag */ V.sum = BL.summonShare(S, V.sumShare / 100, t.dataset.w, o.creatures, { lead: o.lead, co: o.co }); sumLive(S, t.dataset.w); return; }
  if (t.id === "barA" || t.id === "barC") { const A = $("#barA"), Cv = $("#barC"); let a = +A.value, c = +Cv.value; if (a + c > 100) { if (t.id === "barA") { c = 100 - a; Cv.value = c; } else { a = 100 - c; A.value = a; } } const m = BL.setBarMix(S, a, c), K = BL.barracksInfo(S); const l = $("#barmixlab"); if (l) l.textContent = barMixLab(m); const bl = $("#barline"); if (bl && K) bl.textContent = barLine(K); autosave(); return; }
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
  if (t.id === "maskname") { V.mask = t.value; const b = document.querySelector('[data-a="maskdone"] b'); if (b) b.textContent = `Ride as ${t.value.trim() || C.MASK_NAMES[0]}`; }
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
function lastName() { try { return localStorage.getItem("bl-lastname") || ""; } catch (e) { return ""; } }
function newLife() { V.screen = "create"; V.create = { bg: null, name: lastName(), sex: "m" }; V.sheet = null; render(); window.scrollTo(0, 0); }
function startGame(s) { S = s; V.screen = "game"; V.tab = "home"; V.sheet = null; V.banner = null; V.lastSys = 0; window.scrollTo(0, 0); changed(); }
function importSave(txt) {
  try { const s = BL.load(txt.trim()); startGame(s); toast("Save imported."); } catch (err) { toast("That isn't a Bloodline save."); }
}
function handle(a, d, el) {
  const s = S;
  switch (a) {
    case "continue": if (V.auto) { let st; try { st = BL.load(V.auto.json); } catch (e) { V.lastErr = `${APP_VERSION} load: ${e && e.stack ? e.stack : e}`.slice(0, 1500); V.autoBad = 1; toast("Couldn't load the autosave."); rerender(); return; }
      try { startGame(st); } catch (e) { V.lastErr = `${APP_VERSION} start: ${e && e.stack ? e.stack : e}`.slice(0, 1500); V.autoBad = 1; S = null; V.screen = "title"; toast("Couldn't open the autosave."); rerender(); } } return;
    case "copyerr": { const t2 = V.lastErr || ""; (navigator.clipboard ? navigator.clipboard.writeText(t2) : Promise.reject()).then(() => toast("Error copied."), () => toast("Couldn't copy.")); return; }
    case "exportauto": { if (!V.auto) return; const blob = new Blob([V.auto.json], { type: "application/json" }), url = URL.createObjectURL(blob), a2 = document.createElement("a");
      a2.href = url; a2.download = "bloodline-autosave.json"; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); toast("Autosave downloaded."); return; }
    case "new": newLife(); return;
    case "title": V.screen = "title"; render(); return;
    case "totitle": V.screen = "title"; V.sheet = null; S = null; refreshMeta().then(render); return;
    case "pickbg": V.create.bg = d.id; SFX.click(); render(); return;
    case "sex": V.create.sex = d.v; render(); return;
    case "pickstart": V.create.start = d.id; SFX.click(); render(); return;
    case "randomlife": {
      const bg = C.BACKGROUNDS[Math.floor(Math.random() * C.BACKGROUNDS.length)], sex = Math.random() < 0.5 ? "m" : "f";
      const sts = Object.keys(C.STARTS);
      const box = document.getElementById("cname"), kept = ((box && box.value) || V.create.name || "").trim();   // v1.3.4: Random keeps a name you typed
      V.create = { bg: bg.id, sex, start: sts[Math.floor(Math.random() * sts.length)], name: kept || C.NAMES[sex][Math.floor(Math.random() * C.NAMES[sex].length)] }; render(); return;
    }
    case "begin": {
      const c = V.create; if (!c.bg) return;
      // v1.3.4 (Renzio: "it becomes Aldric"): read the box itself too, in case the phone's keyboard never sent the last letters
      const box = document.getElementById("cname"); if (box && box.value.trim()) c.name = box.value;
      const typed = (c.name || "").trim(), L = C.NAMES[c.sex === "f" ? "f" : "m"], name = typed || L[Math.floor(Math.random() * L.length)];
      if (typed) { try { localStorage.setItem("bl-lastname", typed.slice(0, 24)); } catch (e) {} }
      SFX.horn(); startGame(BL.newGame({ name: name.slice(0, 24), sex: c.sex, background: c.bg, start: c.start || "kess" })); return;
    }
    case "tab": V.tab = d.t; render(); window.scrollTo(0, 0); return;
    case "chpin": BL.chapPin(s, d.id); rerender(true); return;   // v1.8.43
    case "sheet": V.sheet = d.s; if (d.s === "found") { V.banner = null; V.found = { name: "" }; } if (d.s === "saves") refreshMeta().then(() => rerender()); rerender(); return;
    case "ledgeropen": V.sheet = "season"; rerender(); return;
    case "reqhow": V.reqI = +d.i; V.sheet = "reqhow"; rerender(); return;
    case "nameborn": { const out = []; for (const id of S.newborns || []) { const el = document.getElementById("kidname_" + id); const t = BL.nameChild(S, id, el ? el.value : ""); if (t) out.push(t); } S.newborns = null; V.sheet = null; if (out.length) toast(out.join(" ")); changed({ keep: true }); return; }
    case "capraise": V.raiseCo = +d.id; V.raiseLt = d.lt ? 1 : 0; V.sheet = "raisecap"; rerender(); return;
    case "capchoose": { const r = BL.raiseCaptain(s, V.raiseCo, +d.i, V.raiseLt); V.sheet = null; if (r) toast(r); changed({ keep: true }); return; }
    case "capdismiss": { const r = BL.dismissCaptain(s, +d.id); if (r) toast(r); changed({ keep: true }); return; }
    case "fwhy": toast(d.w); return;
    case "vetcap": toast(BL.replaceCaptain(s, V.raiseCo, d.k)); V.sheet = null; changed({ keep: true }); return;
    case "vetlt": toast(BL.vetToLt(s, V.raiseCo, d.k)); V.sheet = null; changed({ keep: true }); return;
    case "dub": deedRes("Knighted", () => BL.dub(s, d.r)); return;   // v1.8.2: a proper results pop-up
    case "ltpromote": { const r = BL.promoteLt(s, +d.id, +d.i); if (r) toast(r); if (V.sheet === "lts") { V.ltSel = null; V.sheet = "capone"; } changed({ keep: true }); return; }
    case "ltmove": { const r = BL.moveLt(s, +d.f, +d.i, +d.id); if (r) toast(r); changed({ keep: true }); return; }
    case "cresagain": { const g = V.cres && V.cres.again, bk = V.cres && V.cres.back; V.cres = null; V.sheet = bk === "acts" ? "acts" : null; V.pick = null; if (g) handle(g.a, g.d, el); return; }
    case "close": if (V.sheet === "mind") V.mindT = null; if (V.sheet === "pick" && V.pick === "scheme" && V.audOnly && V.audList) { V.audOnly = null; V.audList = 0; rerender(); return; }
      if (V.sheet === "pick" && V.pick === "trouble" && V.trT) { V.trT = null; rerender(); return; }
      if (V.sheet === "pick" && V.pick === "scheme" && V.audOnly) { V.audOnly = null; if (V.audBack) { V.sheet = V.audBack; V.audBack = null; rerender(); return; } } if (V.sheet === "blade" && V.bladeBack) { V.sheet = V.bladeBack; V.bladeBack = null; rerender(); return; } if (V.sheet === "mission" && V.misBack && !(V.mis && V.mis.type)) { V.sheet = V.misBack; V.misBack = null; V.mis = {}; rerender(); return; } if (V.sheet === "legend" && V.legBack) { V.sheet = V.legBack; V.legBack = null; rerender(); return; } if (V.sheet === "born") S.newborns = null; if (V.sheet === "cresult") { const bk = V.cres && V.cres.back; V.cres = null; if (bk) { V.sheet = bk; V.pick = null; rerender(); return; } } V.sheet = null; V.pick = null; rerender(); return;
    case "trainno": V.sheet = V.trainBack || null; V.trainAsk = null; rerender(); return;
    case "pillar": V.pid = +d.id; V.sheet = "pillar"; rerender(); return;
    case "post": { const r = BL.setPost(s, d.id, d.p); if (r) toast(r); changed({ keep: true }); return; }
    case "cand": V.cand = { kind: d.kind, seat: d.seat, id: d.id }; V.candBack = V.sheet; V.sheet = "cand"; rerender(); return;
    case "courtlegend": deedRes("A legend at court", () => BL.courtLegend(s, +d.id)); changed({ keep: true }); return;
    case "turnsteward": deedRes("Their steward", () => BL.turnSteward(s, d.h)); changed({ keep: true }); return;
    case "lore": V.loreHouse = d.h; V.sheet = "lore"; rerender(); return;
    case "dighouse": deedRes("Digging", () => BL.digHouse(s, d.h)); changed({ keep: true }); return;
    case "candback": V.sheet = V.candBack || null; rerender(); return;
    case "repeat": V.repeat = +d.n; render(); return;
    case "info": OPEN[d.k] = OPEN[d.k] ? 0 : 1; store("bl-open", OPEN); rerender(); return;
    case "grp": V.grpK = d.k; V.tile = null; V.sheet = "acts"; rerender(); return;
    case "cosworn": deedRes("Into your service", () => BL.takeIntoService(s, +d.id)); changed({ keep: true }); return;
    case "fkind": V.forgeKind = d.id; rerender(true); return;
    case "hiresmith": deedRes("A smith", () => d.id === "halloran" ? BL.hireHalloran(s) : BL.hireMaster(s)); changed({ keep: true }); return;
    case "dkren": V.dkRen = +d.i; rerender(); return;
    case "dkname": { const el = document.getElementById("dkname"), t = BL.renameDK(S, +d.i, el ? el.value : ""); V.dkRen = null; if (t) toast(t); changed({ keep: true }); return; }
    case "melt": if (V.sheet !== "blade" && window.confirm && !window.confirm("Melt it down for good?")) return; V.meltAsk = null; if (V.sheet === "blade") V.sheet = null; deedRes("Melted down", () => BL.meltBlade(s, d.id)); changed({ keep: true }); return;
    case "orestore": { const t = BL.setOreStore(s, d.id); if (t) toast(t); changed({ keep: true }); return; }
    case "forge":   // v1.8.2 (Renzio): first a pop-up to name it and confirm; only then is anything spent
      if (!d.ok) { const sp = el && el.querySelector("span"); V.forgeAsk = { how: d.how, from: d.from || "", what: sp ? sp.textContent : "" }; V.sheet = "forgeok"; rerender(); return; }
      V.sheet = null; V.forgeAsk = null; deedRes("The forge", () => BL.forgeBlade(s, V.bladeName, d.from || undefined, d.how, V.forgeKind || "sword1")); V.bladeName = ""; changed({ keep: true }); return;
    case "habit": toast(BL.setHabit(s, d.k, d.v)); changed({ keep: true }); return;
    case "cosel": { const F = freeC(s).map(c => c.id), off = (V.coOff || []).filter(i => F.includes(i)), id = +d.id; V.coOff = off.includes(id) ? off.filter(i => i !== id) : off.length + 1 < F.length ? off.concat(id) : off; rerender(); return; }
    case "tile": V.tile = V.tile === d.id ? null : d.id; rerender(); return;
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
      const P = BL.sparPartners(s).find(x => x.ref === d.r); s.sparWith = d.r; V.sheet = null; cresSnap(s, P ? `Spar with ${P.p.name.replace(/^(Ser|Dame) /, "").split(" ")[0]}` : A.name, "deed"); runAction("train_sword", {}, 1); return; }
    case "act": {
      const A = BL.actions(s).find(x => x.id === d.id); if (!A || !A.ok) return;
      if (["contracts", "delve", "hunt", "drill", "study", "war", "scheme", "trouble", "cover", "adventure", "wilds", "dig", "gloam", "hunt_guest"].includes(A.id)) { if (A.id === "war") V.warT = null; if (A.id === "adventure") V.advKey = null; if (A.id === "trouble") V.trT = null; V.audList = 0; if (A.id === "contracts") { V.send = null; V.lead = null; V.co2 = []; } V.audOnly = null; V.pick = A.id; V.sheet = "pick"; rerender(); return; }
      if (TRAIN_ASK[A.id] && !d.ok) { V.trainAsk = A.id; V.trainBack = V.sheet; V.sheet = "trainok"; rerender(); return; }   // v1.3.4: see the XP first
      const fromAct = V.sheet === "acts" || (V.sheet === "trainok" && V.trainBack === "acts") ? "acts" : null;   // v1.7.4: Back returns to the list you picked from
      if (V.sheet === "acts" || V.sheet === "trainok") V.sheet = null;
      if (cresKind(A.id)) cresSnap(s, A.name, cresKind(A.id), A.id, {});   // v1.5.8 (Renzio): a results pop-up for everything in Fight and explore
      else if (TRAIN_ASK[A.id] || A.track === "hero") cresSnap(s, A.name, "deed", A.id, {});   // v1.7.4 (Renzio): training too, so you don't land back at the top
      if (V.cres) { V.cres.again = { a: "act", d: { id: A.id, ok: "1" } }; if (fromAct) V.cres.back = fromAct; }
      runAction(A.id, {}, A.plan ? V.repeat : 1); return;
    }
    case "go": {
      const o = {}; if (d.id === "contracts") { o.id = d.o; o.share = (V.share || 100) / 100; } if (d.id === "scheme") { o.id = d.o; o.how = d.how; o.mind = V.audMind ? 1 : 0; } if (d.id === "trouble") o.id = d.o; if (d.id === "cover") o.how = d.o; if (d.id === "delve") o.site = d.o; if (d.id === "hunt") { o.lair = d.o; o.party = +d.p || 0; } if (d.id === "drill") o.tactic = d.o; if (d.id === "study") o.book = d.o; if (d.id === "adventure") { o.adv = +d.adv; o.key = d.o; } if (d.id === "wilds") o.land = d.o; if (d.id === "dig") o.dead = d.o === "dead"; if (d.id === "gloam") o.id = d.o; if (d.id === "hunt_guest") { o.guest = d.o; o.accident = d.acc === "1"; } if (d.cap) o.captain = +d.cap; if (d.by) o.by = d.by; if (["contracts", "trouble", "drill"].includes(d.id)) o.cos = selCos(s).map(c => c.id); if (d.id === "contracts") { delete o.share; const A = boardArmy(s); o.send = A.send; o.co2 = A.co2; o.seat2 = A.seat2; o.lt2 = A.lt2; o.cos = Object.keys(A.send).filter(k => A.send[k] > 0).map(Number).concat(A.co2); if (!o.cos.length) return toast("Send someone."); }
      V.sheet = null; V.pick = null;
      // v1.5.7 (Renzio): a results pop-up once a contract is done, so you don't guess from the gold
      if (d.id === "contracts") { const C0 = (s.contracts || []).find(x => x.id === d.o); cresSnap(s, C0 ? C0.name || C0.title || "" : "", "contract"); }
      else if (cresKind(d.id)) cresSnap(s, (BL.actions(s).find(x => x.id === d.id) || {}).name || "", cresKind(d.id), d.id, o);
      if (V.cres && d.id !== "contracts") V.cres.again = { a: "go", d: Object.assign({}, d) };   // v1.7.4: "Do it again" from the results
      if (d.id === "contracts" || d.id === "hunt" || d.id === "trouble" || d.id === "gloam") SFX.horn();
      runAction(d.id, o, d.id === "study" ? V.repeat : 1); return;
    }
    // events and fights
    case "choose": BL.choose(s, +d.i); SFX.click(); changed(); return;
    case "evcont": { const nb = $("#beastname"); if (nb && s.wolf && s.wolf.unnamed) BL.nameBeast(s, nb.value); } BL.eventContinue(s); changed(); return;
    case "beastren": V.beastRen = !V.beastRen; rerender(); return;
    case "beastname": { const nb = $("#beastrename"); const r = BL.nameBeast(s, nb ? nb.value : ""); V.beastRen = 0; if (r) toast(r); changed({ keep: true }); return; }
    case "sumpreset": V.sum = BL.summonPreset(s, d.k, d.w); V.sumPick = null; V.sumShare = d.k === "all" ? 100 : d.k === "beasts" ? 0 : -1; rerender(true); return;
    case "sumstep": { const k = d.k, cur = (V.sum && V.sum[k]) || 0, big = (s.hollow[k] || 0) > 40 ? Math.ceil(s.hollow[k] / 20) : 1; V.sum = Object.assign({}, V.sum, { [k]: Math.max(0, cur + +d.d * big) }); V.sumShare = -1; rerender(true); return; }
    case "sumlead": { const i = +d.i; V.sum = Object.assign({}, V.sum, { lead: i, co: ((V.sum && V.sum.co) || []).filter(x => x !== i), deathknight: Math.max(1, (V.sum && V.sum.deathknight) || 0) }); V.sumShare = -1; V.sumPick = { lead: i, co: V.sum.co }; rerender(true); return; }
    case "sumco": { const i = +d.i, co = (V.sum && V.sum.co) || [], nx = co.includes(i) ? co.filter(x => x !== i) : co.concat(i).slice(-2); V.sum = Object.assign({}, V.sum, { co: nx, deathknight: Math.max((V.sum && V.sum.deathknight) || 0, 1 + nx.length) }); V.sumShare = -1; V.sumPick = { lead: V.sum.lead, co: nx }; rerender(true); return; }
    case "sumcre": { const i = +d.i, cr = (V.sum && V.sum.creatures) || []; V.sum = Object.assign({}, V.sum, { creatures: cr.includes(i) ? cr.filter(x => x !== i) : cr.concat(i) }); rerender(true); return; }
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
    case "sumcancel": V.sumOpen = null; rerender(true); return;
    case "sumgo": {
      const sel = V.sum; V.sumOpen = null; V.sum = null;
      if (d.w === "fight") { BL.fight(s, "summon", sel); SFX.spell(); buzz(15); changed({ keep: true }); return; }
      if (d.w === "host") { V.tile = null; const nm = sel.deathknight ? s.hollow.dkNames[sel.lead] : null; deedRes("Your dead hunt a host", () => BL.deadJob(s, "host", nm, sel)); SFX.spell(); return; }   // v1.7.1
      BL.battleRound(s, "summon", sel); SFX.spell(); buzz(18); const b = s.pending; if (b && b.type === "battle" && b.phase === "done") { b.result === "won" ? SFX.win() : SFX.lose(); } changed(); return;
    }
    case "move": {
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
    case "bbegin": BL.battleSetup(s, "begin"); SFX.horn(); buzz(15); changed(); return;
    case "bround": {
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
    case "replay": { window.BLM.replayAgain(d.id); const box = el.parentNode && el.parentNode.querySelector(`.replay[data-id="${d.id}"]`); if (box) { box.dataset.auto = "1"; box.removeAttribute("data-run"); window.BLM.startReplays(s, SET.motion); } return; }
    case "raise": BL.raise(s, d.k); if (d.k !== "leave") SFX.spell(); changed(); return;
    case "flmend": { const r = BL.flMend(s, d.n); if (r) toast(r); changed({ keep: true }); return; }
    case "sovmend": { const r = BL.sovMend(s, d.id); if (r) toast(r); changed({ keep: true }); return; }
    case "bind": { const r = BL.bindDead(s, d.k); if (r) SFX.spell(); changed(); return; }
    case "trophy": BL.trophy(s, d.id); if (d.id === "raise") SFX.spell(); else SFX.coin(); changed(); return;
    case "words": V.house.words = d.w; rerender(true); return;
    // v0.2a: the realm
    case "prov": { V.prov = d.id; SFX.click(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    case "waropen": V.warT = d.id; V.pick = "war"; V.sheet = "pick"; rerender(); return;
    case "warpick": V.warT = d.id || null; rerender(); return;
    case "warsup": V.warSup = d.v; rerender(true); return;
    case "warpay": V.warPay = +d.v; rerender(true); return;
    case "warnight": V.warNight = +d.v; rerender(true); return;
    case "wargo": { const t = V.warT; V.sheet = null; V.pick = null; SFX.horn(); buzz(20, 2); runAction("war", { target: t, supply: V.warSup, pay: !!V.warPay, night: !!V.warNight }, 1); V.warNight = 0; return; }
    case "schemeopen": V.audOnly = d.id || null; V.audBack = d.id ? V.sheet : null; V.pick = "scheme"; V.sheet = "pick"; rerender(); return;   // 16 Dec (Renzio): from a keep, just that lord
    case "fall": BL.fallChoose(s, d.id); SFX.level(); changed(); return;
    case "maskpick": V.mask = d.w; rerender(true); return;
    case "maskdone": BL.maskDone(s, (V.mask || "").trim() || C.MASK_NAMES[0]); V.mask = null; SFX.spell(); changed(); return;
    case "nightopen": V.nightDeed = null; V.sheet = "night"; rerender(); return;
    case "nightdeed": V.nightDeed = d.d || null; rerender(); return;
    case "nightset": BL.setNight(s, d.d || null, d.t || null); V.nightDeed = null; V.sheet = null; toast(d.d ? `Tonight: ${C.NIGHT_DEEDS[d.d].name.toLowerCase()}.` : "Tonight you stay in."); changed(); return;
    case "sendopen": V.send = { lord: d.lord || null, target: d.target || null, orders: "careful", co: "" }; V.sheet = "send"; rerender(); return;
    case "sendset": if (d.k === "lord") { const a = V.send.lords || (V.send.lord ? [V.send.lord] : []); V.send.lords = a.includes(d.v) ? (a.length > 1 ? a.filter(x => x !== d.v) : a) : a.concat(d.v); V.send.lord = V.send.lords[0]; } else V.send[d.k] = d.v; rerender(true); return;
    case "senddo": { const [kind, id] = V.send.target.split(":"); const msg = BL.sendCampaign(s, { lord: V.send.lord, with: (V.send.lords || []).slice(1), target: { kind, id }, orders: V.send.orders || "careful", co: V.send.co ? +V.send.co : null, cos: V.send.co ? [+V.send.co] : [], wall: V.send.wall ? +V.send.wall : null }); V.send.lords = null; V.send.target = null; V.sheet = null; SFX.horn(); toast(msg); changed(); return; }
    case "gift": deedRes("A gift", () => BL.gift(s, d.id)); SFX.coin(); changed({ keep: true }); return;
    case "renounce": if (!window.confirm || window.confirm("Renounce your oath? Your liege will not forgive it.")) { deedRes("Oath renounced", () => BL.renounce(s)); changed(); } return;
    case "peace": deedRes("Peace", () => BL.suePeace(s, d.h)); changed({ keep: true }); return;
    case "kneel": if (!window.confirm || window.confirm(`Swear fealty to House ${C.HOUSES[d.h].name}?`)) { deedRes("Fealty", () => BL.swearFealty(s, d.h)); changed(); } return;
    case "tentsup": { const r = BL.tentsUp(s); if (r) toast(r); changed({ keep: true }); return; }
    case "gar": { const r = s.realm.hold[d.id]; toast(BL.setGarrison(s, d.id, r.gar + +d.d)); changed({ keep: true }); return; }
    case "castopen": V.castId = d.id; V.sheet = "castellan"; rerender(); return;
    case "castset": toast(BL.setCastellan(s, V.castId, d.k)); V.sheet = null; changed(); return;
    case "capopen": V.capCo = +d.id; V.sheet = "captain"; rerender(); return;
    case "buildopen": V.buildId = d.id; V.buildBack = d.from === "keep" ? 1 : 0; V.sheet = "build"; rerender(); return;
    case "matchopen": V.sheet = "match"; rerender(); return;
    case "marry": if (!window.confirm || window.confirm("Marry? It's for life.")) { deedRes("A marriage", () => BL.marry(s, +d.id)); SFX.level(); V.sheet = null; changed({ keep: true }); } return;
    case "sfocus": BL.setSpouseFocus(s, d.v); changed({ keep: true }); return;
    case "sgift": deedRes("A gift", () => BL.spouseGift(s)); SFX.coin(); changed({ keep: true }); return;
    case "arrangeopen": V.arrLord = null; V.sheet = "arrange"; rerender(); return;
    case "arrlord": V.arrLord = d.id; V.ptab = V.ptab || {}; V.ptab.arr = "house"; rerender(); return;   // v1.8.34: on to the house
    case "arrange": deedRes("A match", () => BL.arrangeMatch(s, V.arrLord, d.h)); SFX.coin(); V.sheet = null; changed({ keep: true }); return;
    case "agentsopen": V.sheet = "agents"; rerender(); return;
    case "hireag": deedRes("A new agent", () => BL.hireAgent(s, +d.id)); SFX.coin(); changed({ keep: true }); return;
    case "adismiss": deedRes("Paid off", () => BL.dismissAgent(s, +d.id)); changed({ keep: true }); return;
    case "guard": toast(BL.setGuard(s, d.ref || null)); changed({ keep: true }); return;
    case "recall": toast(BL.recallAgent(s, d.h)); changed({ keep: true }); return;
    case "secret": deedRes("A secret used", () => BL.useSecret(s, d.h)); SFX.level(); changed({ keep: true }); return;
    case "misopen": V.mis = {}; V.sheet = "mission"; rerender(); return;
    case "heldmis": V.mis = { type: d.t, key: d.k }; V.sheet = "mission"; rerender(); return;   // v1.8.23
    case "ransom": deedRes("Ransom", () => BL.ransom(s, d.id)); SFX.click(); changed({ keep: true }); return;
    case "misset": V.mis[d.k] = d.v || null; if (d.k === "type") { V.mis.key = null; V.mis.esc = null; } rerender(); return;
    case "shmode": { const m = BL.setShadowMode(s, d.v); if (m) toast(m); rerender(true); return; }
    case "misgo": deedRes("A mission", () => BL.sendMission(s, V.mis.type, d.ref, V.mis.key, V.mis.esc ? +V.mis.esc : undefined)); SFX.click(); V.sheet = null; V.mis = null; changed({ keep: true }); return;
    case "advopen": V.advId = +d.id; V.sheet = "adv"; rerender(); return;
    case "advhire": deedRes("Adventurers", () => BL.hireAdv(s, V.advId, d.k)); SFX.coin(); V.sheet = null; changed({ keep: true }); return;
    case "mindopen": V.mindLast = null; V.mindT = null; V.sheet = "mind"; rerender(); return;
    case "audmind": V.audMind = +d.v; rerender(true); return;
    case "spar": s.sparWith = d.r || null; rerender(true); return;
    case "lordsword": toast(BL.lordSwordAsk(s, d.id)); changed({ keep: true }); return;
    case "legask": deedRes("A legend", () => BL.legendAsk(s, d.id, +d.m)); return;
    case "legduel": { const t = BL.legendDuel(s, d.id); if (t) toast(t); else { V.sheet = null; } changed(); return; }
    case "audread": { const t = BL.useMind(s, "foe:" + d.id, 0); toast(t.length > 140 ? t.slice(0, 137) + "…" : t); changed({ keep: true }); return; }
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
    case "tell": if (!window.confirm || window.confirm("Tell them what you are?")) { deedRes("The truth", () => BL.tellSecret(s, +d.id)); SFX.spell(); changed({ keep: true }); } return;
    case "fosteropen": V.fosterKid = +d.id; V.sheet = "foster"; rerender(); return;
    case "foster": deedRes("Fostered", () => BL.foster(s, V.fosterKid, d.h)); V.sheet = null; changed({ keep: true }); return;
    case "recallward": deedRes("Brought home", () => BL.recallWard(s, +d.id)); changed({ keep: true }); return;
    case "wardopen": V.sheet = "ward"; rerender(); return;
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
    case "sqride": toast(BL.squireRide(s, +d.id)); changed({ keep: true }); return;
    case "patrol": toast(BL.postPatrol(s, +d.n)); changed({ keep: true }); return;
    case "marshal": toast(BL.setMarshal(s, d.n)); changed({ keep: true }); return;
    case "gloamgo": V.pick = "gloam"; V.sheet = "pick"; rerender(); return;
    case "pyre": { const t = BL.pyre(s, d.o); s.report = [t]; s.repDate = "The pyre"; SFX.spell(); V.tab = "home"; changed(); return; }
    case "takegift": if (!window.confirm || window.confirm("Ask for the undying gift? It can't be given back.")) { const t = BL.takeGift(s); s.report = [t]; s.repDate = "The crypt"; SFX.spell(); buzz(30, 2); V.tab = "home"; changed(); } return;
    case "lich": if (!window.confirm || window.confirm("Open the Lich's door? It never closes again.")) { const t = BL.openLichDoor(s); s.report = [t]; s.repDate = "The Lich's door"; SFX.spell(); buzz(30, 2); V.tab = "home"; changed(); } return;
    case "askans": deedRes("Your answer", () => BL.answerAsk(s, +d.id, d.k)); changed({ keep: true }); return;
    case "chronmore": V.chronN = (V.chronN || 12) + 30; rerender(); return;
    case "batmore": V.batN = (V.batN || 6) + 12; rerender(); return;
    case "sec": V.sec = V.sec || {}; V.sec[d.t] = d.v; rerender(); window.scrollTo(0, 0); return;
    case "watchmen": toast(BL.watchMen(s, +d.d)); changed({ keep: true }); return;
    case "watchcmd": toast(BL.watchReplace(s)); changed({ keep: true }); return;
    case "seatopen": V.seatK = d.k; V.sheet = "seat"; rerender(); return;
    case "councilopen": if (!s.court.cands[d.k] || !s.court.cands[d.k].length) BL.refreshCourt(s); V.councilSeat = d.k; V.sheet = "council"; rerender(); return;
    case "appoint": deedRes("Appointed", () => BL.appoint(s, d.k, d.id)); V.sheet = null; SFX.level(); changed({ keep: true }); return;
    case "auth": BL.setAuth(s, d.k, d.v); changed({ keep: true }); return;
    case "audit": deedRes("An audit", () => BL.audit(s, d.k)); changed({ keep: true }); return;
    case "reward": deedRes("A reward", () => BL.reward(s, d.k)); SFX.coin(); changed({ keep: true }); return;
    case "dismiss": if (!window.confirm || window.confirm("Dismiss them from your council?")) { deedRes("Dismissed", () => BL.dismiss(s, d.k)); changed({ keep: true }); } return;
    case "jail": deedRes("Thrown in the cells", () => BL.dismiss(s, d.k, true)); changed({ keep: true }); return;
    case "wallopen": if (!s.court.wallC.length) BL.refreshCourt(s); if (BL.wallCapSync) BL.wallCapSync(s); V.sheet = "wall"; rerender(); return;
    case "vetback": V.sheet = V.vetBack || "wall"; rerender(); return;
    case "vet": { const t = BL.vetWall(s, +d.id, d.h); if (/^(Your spymaster|Old comrades|.* looked into)/.test(t) || / looked into /.test(t)) { V.vetRes = { title: d.h === "spy" ? "Your spymaster reports" : "What people say", text: t, id: +d.id }; V.vetBack = V.sheet; V.sheet = "vetres"; rerender(); } else toast(t); changed({ keep: true }); return; }   // v1.3.8: a proper pop-up
    case "swear": deedRes("Sworn", () => BL.swear(s, +d.id)); SFX.level(); V.sheet = null; changed({ keep: true }); return;
    case "wallgift": deedRes("A gift", () => BL.wallGift(s, +d.id)); SFX.coin(); changed({ keep: true }); return;
    case "keeper": toast(BL.makeKeeper(s, +d.id)); changed({ keep: true }); return;
    case "relask": V.relAsk = +d.id; rerender(); return;   // 16 Dec (Renzio): an in-game "are you sure", at the bottom of the page
    case "relno": V.relAsk = null; rerender(); return;
    case "wallrelease": V.relAsk = null; if (V.sheet === "pillar") V.sheet = null; deedRes("Released", () => BL.release(s, +d.id)); changed({ keep: true }); return;
    case "wallmis": V.mis = { who: "wall:" + d.id }; V.misBack = V.sheet; V.sheet = "mission"; rerender(); return;
    case "judge": if (d.h !== "execute" || !window.confirm || window.confirm("Send them to the block?")) { deedRes("Judgement", () => BL.judge(s, +d.id, d.h)); changed({ keep: true }); } return;
    case "warden": toast(BL.makeWarden(s, d.id)); changed({ keep: true }); return;
    case "unwarden": toast(BL.revokeWarden(s, d.p)); changed({ keep: true }); return;
    case "grantopen": V.grantId = d.id; V.sheet = "grant"; rerender(); return;
    case "unseatopen": V.unseatId = d.id; V.sheet = "unseat"; rerender(); return;
    case "legend": V.legBack = V.sheet; V.legId = d.id; V.sheet = "legend"; rerender(); return;
    case "keep": { V.keepBack = V.sheet === "build" && V.buildBack ? V.keepBack : V.sheet && V.sheet !== "keep" ? V.sheet : null; V.buildBack = 0; /* v1.8.30: back from Build keeps the keep page's own Back */ V.keepId = d.id; if (!V.keepBack && C.HOLDINGS[d.id]) V.prov = C.HOLDINGS[d.id].prov; V.sheet = "keep"; SFX.click(); rerender(); return; }
    case "keepback": V.sheet = V.keepBack || null; V.keepBack = null; rerender(); return;
    case "ptab": V.ptab = V.ptab || {}; V.ptab[d.k] = d.v; rerender(); return;   // v1.8.34: pages in a pop-up
    case "mindt": V.mindT = d.k || null; rerender(); return;
    case "audpick": V.audOnly = d.id; V.audList = 1; rerender(); return;
    case "trpick": V.trT = d.id || null; rerender(); return;
    case "advarea": V.advArea = d.v; V.advKey = null; rerender(); return;   // v1.8.33: adventurers in pages
    case "advkey": V.advKey = d.k || null; rerender(); return;
    case "fallen": deedRes("Their fate", () => BL.fallenDo(s, d.h, d.i, d.k)); return;   // v1.8.32
    case "backrise": deedRes("The rising", () => BL.backRising(s, d.id, d.k)); return;
    case "unseat": { const r = BL.unseat(s, d.id, d.k); toast(r); const free = !s.realm.hold[d.id].lord && s.realm.hold[d.id].liege === "you"; if (free && BL.grantables(s).includes(d.id)) { V.grantId = d.id; V.sheet = "grant"; } else V.sheet = null; changed({ keep: true }); return; }
    case "swapseat": { toast(BL.swapSeat(s, d.id)); V.sheet = null; changed({ keep: true }); return; }
    case "moveseat": { toast(BL.moveSeat(s, d.id)); changed({ keep: true }); return; }
    case "grant": if (!window.confirm || window.confirm("Grant this holding away?")) { deedRes("Land granted", () => BL.grantLand(s, V.grantId, d.who)); V.sheet = null; changed({ keep: true }); } return;
    case "build": deedRes("Building", () => BL.build(s, V.buildId, d.k)); SFX.coin(); changed({ keep: true }); return;
    case "law": toast(BL.setLaw(s, d.k, d.v) || "No change."); changed({ keep: true }); return;
    case "tithe": deedRes("The tithe", () => BL.tithe(s, +d.n)); SFX.coin(); changed({ keep: true }); return;
    case "back": deedRes("A claimant", () => BL.backClaimant(s, d.c)); SFX.horn(); changed({ keep: true }); return;
    case "wield": toast(BL.wieldBlade(s, d.b)); changed({ keep: true }); return;
    case "caporder": { const A = BL.actions(s).find(x => x.id === d.o), c = s.companies.find(x => x.id === +d.id); if (!A || !A.ok || !c) { toast((A && A.why) || "Not now."); return; }   // 16 Dec
      V.coOff = BL.freeCos(s).filter(x => x !== c).map(x => x.id); V.leadCap = c.id;
      if (d.o === "contracts") { V.send = null; V.lead = "co:" + c.id; V.co2 = []; V.coOff = []; }
      if (d.o === "trouble") V.coOff = [];
      V.pick = d.o; V.sheet = "pick"; rerender(); return; }
    case "blade": V.bladeId = d.b; V.meltAsk = null; V.reblade = null; V.bladeBack = V.sheet; V.sheet = "blade"; rerender(); return;   // 16 Dec
    case "meltask": V.meltAsk = d.b; rerender(); return;
    case "meltno": V.meltAsk = null; rerender(); return;
    case "takeblade": toast(BL.takeBlade(s, d.b)); changed({ keep: true }); return;
    case "renameblade": { const el = document.getElementById("rebladename"); toast(BL.renameBlade(s, d.b, el ? el.value : "")); V.reblade = null; changed({ keep: true }); return; }
    case "giveblade": if (V.sheet === "blade" || !window.confirm || window.confirm(`Give ${C.BLADES[d.b].name} away?`)) { toast(BL.giveBlade(s, d.b, +d.co)); changed({ keep: true }); } return;
    case "reveal": if (!window.confirm || window.confirm("Reveal yourself to the realm? This can never be undone.")) { const t = BL.reveal(s, "choice"); s.report = [t]; s.repDate = "The reveal"; SFX.spell(); buzz(30, 2); V.tab = "home"; changed(); } return;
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
    case "buyshield": { const m = BL.buyShield(s); if (m) { SFX.coin(); toast(m); } changed({ keep: true }); return; }   // v1.8.44
    case "shield": { const m = BL.setShield(s, d.v === "1"); if (m) toast(m); rerender(true); return; }
    case "buyhero": { if (BL.buyHeroGear(s, d.k)) { SFX.coin(); toast("Bought."); } changed({ keep: true }); return; }
    case "buybook": { if (BL.buyBook(s, d.b)) { SFX.coin(); toast("Bought. Study it to learn the tactic."); } changed({ keep: true }); return; }
    case "gear": { if (BL.upgradeGear(s, +d.id)) { SFX.coin(); toast("Re-equipped."); } changed(); return; }
    case "rename": { const c = s.companies.find(x => x.id === +d.id); const n = window.prompt ? window.prompt("New name for the company", c ? c.name : "") : null; if (n) BL.renameCompany(s, +d.id, n.trim()); changed(); return; }
    case "merge": { if (BL.mergeCompany(s, +d.id, +d.into)) toast("Merged."); changed(); return; }
    case "order": { const k = d.k; let v = d.v; if (k === "retreat") v = +v; else if (k !== "prisoners" && k !== "relieve" && k !== "troubles") v = v === "1"; BL.setOrder(s, k, v); changed({ keep: true }); return; }
    // settings and saves
    case "set": SET[d.k] = !SET[d.k]; saveSettings(); if (d.k === "sound" && SET.sound) SFX.click(); rerender(true); return;
    case "slotsave": DB.set("slot" + d.n, { meta: meta(s), json: BL.serialize(s) }).then(() => { toast(`Saved to slot ${d.n}.`); refreshMeta().then(() => rerender(true)); }); return;
    case "slotload": DB.get("slot" + d.n).then(v => { if (!v) return; try { startGame(BL.load(v.json)); toast(`Loaded slot ${d.n}.`); } catch (e) { toast("Couldn't load that slot."); } }); return;
    case "export": {
      const blob = new Blob([BL.serialize(s)], { type: "application/json" }), url = URL.createObjectURL(blob), a2 = document.createElement("a");
      a2.href = url; a2.download = `bloodline-${s.hero.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-year-${s.year}.json`; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("Backup downloaded."); return;
    }
    case "copysave": { const t = BL.serialize(s); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Save copied."), () => toast("Couldn't copy. Use Export instead.")); return; }
    case "importtext": if (V.importText.trim()) importSave(V.importText); return;
  }
}
function runAction(id, opt, repeat) {
  const s = S;
  if (repeat > 1 && BL.actions(s).find(a => a.id === id && a.plan)) {
    // repeat the action season by season until something needs the player
    const acc = []; let n = 0;
    for (; n < repeat; n++) {
      if (!BL.act(s, id, opt)) break;
      // v0.7.6: a plan fills both of your slots each season
      if (!s.pending && !s.dead && !s.stop && BL.slotsLeft(s) && BL.actions(s).some(a => a.id === id && a.ok)) BL.act(s, id, opt);
      if (s.pending || s.dead || s.stop) { acc.push(...s.sys.map(t => ({ sys: 1, t })), ...s.report.map(t => ({ t: `${s.repDate}: ${t}` }))); n++; break; }
      BL.endTurn(s);
      acc.push(...s.sys.map(t => ({ sys: 1, t })), ...s.report.map(t => ({ t: `${s.repDate}: ${t}` })));
      if (s.pending || s.dead || s.stop) { n++; break; }
    }
    s.sys = acc.filter(x => x.sys).map(x => x.t); s.report = acc.filter(x => !x.sys).map(x => x.t);
    if (n > 1) s.repDate = `${n} seasons, to ${BL.date(s)}`;
    if (n < repeat && !s.dead) toast(s.pending ? "Something needs you." : s.stop === "rank" ? "You've grown stronger." : s.stop === "suspicion" ? "People are starting to talk." : s.stop === "money" || s.stop === "food" ? "Your company is in trouble." : "Stopped early.");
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
refreshMeta().then(render);
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !/claude/.test(location.hostname)) {
  try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {}
}
window.__BL_UI = { get S() { return S; }, V, OPEN, render, start: s => startGame(s) };
})();
