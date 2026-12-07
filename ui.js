/* Bloodline UI: renders the engine's state and sends taps back to it. */
(function () {
"use strict";
const C = window.BLC, BL = window.BL;
const APP_VERSION = "v0.1.3";              // keep in step with sw.js
const $ = sel => document.querySelector(sel);
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = BL.fmt;
const R = C.RANKS;

/* ---------- settings and storage ---------- */
const SET = Object.assign({ sound: true, haptics: true, motion: true }, load("bl-settings") || {});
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
  return `<svg width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 100 120" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shield}"/></clipPath></defs><g clip-path="url(#${id})">${base}${ch}</g><path d="${shield}" fill="none" stroke="#00000088" stroke-width="3"/><path d="${shield}" fill="none" stroke="#ffffff30" stroke-width="1"/></svg>`;
}
const bar = (v, max, color) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, max ? v / max * 100 : 0))}%;background:${color}"></i></div>`;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2200); }
const plural = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b || a + "s"}`;

/* ---------- app state ---------- */
let S = null;
const V = { screen: "title", tab: "home", sheet: null, create: { bg: null, name: "", sex: "m" }, repeat: 1, pick: null, banner: null, found: { name: "" }, house: { name: "", words: "" }, importText: "", slots: {}, auto: null, lastSys: 0 };

/* ---------- render: title and creation ---------- */
function renderTitle() {
  const a = V.auto;
  $("#app").innerHTML = `<div class="wrap title-screen fade">
    <div class="crest">${bannerSVG({ field: "plain", c1: "sable", c2: "gules", charge: "skull", c3: "bone" }, 84)}</div>
    <h1>Bloodline</h1>
    <p class="tag">A text-only dynasty of sword, secrets and the dead.</p>
    ${a && !a.meta.dead ? `<button class="btn primary" data-a="continue"><b>Continue</b><span>${esc(a.meta.name)}, ${esc(a.meta.title)} · ${esc(a.meta.date)} · age ${a.meta.age}</span></button>` : ""}
    <button class="btn" data-a="new"><b>New life</b><span>Pick a background and begin at sixteen.</span></button>
    <button class="btn" data-a="sheet" data-s="saves"><b>Saves</b><span>Load a slot, or import a save file.</span></button>
    <button class="btn" data-a="sheet" data-s="settings"><b>Settings</b><span>Sound, vibration, motion.</span></button>
    <p class="ver">${APP_VERSION} · an unofficial, free fan-made game</p>
  </div>`;
}
function renderCreate() {
  const c = V.create, bg = C.BACKGROUNDS.find(b => b.id === c.bg);
  $("#app").innerHTML = `<div class="wrap fade" style="padding-top:calc(16px + env(safe-area-inset-top));padding-bottom:30px">
    <h1 style="font-size:28px;margin:6px 0 4px">A new life</h1>
    <p class="muted small" style="margin:0 0 12px">Who were you before the dead found you?</p>
    <div class="bgcards">${C.BACKGROUNDS.map(b => `<button class="bgcard ${c.bg === b.id ? "on" : ""}" data-a="pickbg" data-id="${b.id}"><b>${esc(b.name)}</b><span>${esc(b.blurb)}</span>${c.bg === b.id ? `<span style="margin-top:6px;color:var(--bone)">${esc(b.hook)} Traits: ${b.traits.map(t => C.TRAITS[t].name).join(", ")}.</span>` : ""}</button>`).join("")}</div>
    <label class="lab" for="cname">Name</label>
    <input type="text" id="cname" maxlength="24" placeholder="Aldric" value="${esc(c.name)}" autocomplete="off">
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
  const head = `<header class="hdr"><div class="wrap">${flag ? bannerSVG(flag, 34) : ""}<div class="who"><h1>${esc(BL.heroName(s))}</h1><div class="sub">${esc(BL.titleName(s))} · ${esc(BL.date(s))} · age ${s.hero.age}</div></div><button class="icon-btn" data-a="sheet" data-s="settings" aria-label="Menu and saves">${I.gear}</button></div></header>`;
  const body = { home: tabHome, hero: tabHero, army: tabArmy, court: tabCourt, realm: tabRealm, chron: tabChron }[V.tab](s);
  const nav = `<nav class="tabs"><div class="wrap">${tabs.map(([k, n]) => `<button data-a="tab" data-t="${k}" class="${V.tab === k ? "on" : ""}" aria-label="${n}">${I[k]}${n}</button>`).join("")}</div></nav>`;
  $("#app").innerHTML = head + `<main class="wrap" style="padding-top:10px">${body}</main>` + nav;
}
function statsBlock(s) {
  const tier = BL.suspicionTier(s), men = BL.men(s), wages = Math.round(BL.wages(s));
  const tp = BL.titleProgress(s);
  const prog = tp.next ? `<div class="stat" style="grid-column:1/-1"><div class="k">${s.title >= 4 ? "Realm held" : `Next title: ${esc(tp.next)}`}</div><div class="row" style="margin-top:5px">${tp.reqs.map(r => `<span class="chip ${r.ok ? "ok" : "no"}">${r.ok ? "✓" : "·"} ${esc(r.t)} <b>${esc(r.v)}</b></span>`).join("")}</div></div>`
    : `<div class="stat" style="grid-column:1/-1"><div class="k">Realm held</div><div class="v">1 of 8 provinces <small>12%</small></div></div>`;
  return `<div class="grid2">
    <div class="stat"><div class="k">Gold</div><div class="v">${fmt(s.gold)}${wages ? `<small>-${fmt(wages)}/season</small>` : ""}</div></div>
    <div class="stat"><div class="k">Food</div><div class="v">${fmt(s.food)}<small>${BL.foodSeasons(s)} season${BL.foodSeasons(s) === 1 ? "" : "s"}</small></div></div>
    <div class="stat"><div class="k">Men</div><div class="v">${fmt(men)}${s.companies.length ? `<small>${s.companies.length} compan${s.companies.length === 1 ? "y" : "ies"}</small>` : ""}</div></div>
    ${s.origin ? `<div class="stat"><div class="k">The Hollow</div><div class="v" style="color:#cfc4ff">${fmt(BL.hollowUsed(s))}<small>/ ${fmt(BL.dominion(s))}</small></div></div>` : `<div class="stat"><div class="k">Renown</div><div class="v">${fmt(s.renown)}</div></div>`}
    ${s.origin ? `<div class="stat"><div class="k">Renown</div><div class="v">${fmt(s.renown)}</div></div><div class="stat"><div class="k">Infamy</div><div class="v">${fmt(s.infamy)}</div></div>` : ""}
    ${prog}
  </div>
  <div class="card" style="padding:10px 13px">
    <div class="barrow"><span>Health</span><b>${Math.round(s.hero.hp)} / ${BL.maxHp(s)}${s.hero.wounds ? ` <span class="pill bad">${s.hero.wounds} wound${s.hero.wounds > 1 ? "s" : ""}</span>` : ""}</b></div>${bar(s.hero.hp, BL.maxHp(s), "#c2485a")}
    ${s.origin ? `<div class="barrow"><span>Mana</span><b>${Math.round(s.hero.mana)} / ${BL.maxMana(s)}</b></div>${bar(s.hero.mana, BL.maxMana(s), "#8c7cf0")}
    <div class="barrow"><span>Suspicion</span><b style="color:${s.suspicion >= 60 ? "var(--bad)" : s.suspicion >= 40 ? "var(--warn)" : "inherit"}">${esc(tier.name)} · ${Math.round(s.suspicion)}%</b></div>${bar(s.suspicion, 100, s.suspicion >= 60 ? "#ea6767" : s.suspicion >= 40 ? "#e3a44a" : "#7d7381")}` : ""}
  </div>`;
}
function tabHome(s) {
  let h = statsBlock(s);
  if (s.milestones.v01) h += `<div class="card" style="border-color:#6d5a2a;background:#241d10"><h2>A lord of the March</h2><p class="small muted" style="margin:0">You've reached the end of what v0.1 holds. The realm map, the great houses, your council and the Kingsguard arrive in v0.2 and v0.3. Your lands pay rents every season and you can keep playing.</p></div>`;
  if (s.report.length || s.sys.length) {
    const rep = s.report.filter(Boolean), sysl = s.sys, keep = 3;
    const shown = rep.slice(-keep), older = rep.slice(0, -keep);
    h += `<div class="card log"><h2>${s.repDate ? `Last season <span class="pill">${esc(s.repDate)}</span>` : "Your story begins"}</h2>${sysl.slice(-3).map(t => `<p class="sys fade">${esc(t)}</p>`).join("")}${sysl.length > 3 ? fold("oldsys", `${sysl.length - 3} more`, sysl.slice(0, -3).map(t => `<p class="sys">${esc(t)}</p>`).join("")) : ""}${older.length ? fold("oldrep", `Earlier (${older.length})`, older.map(t => `<p>${esc(t)}</p>`).join("")) : ""}${shown.map(t => `<p class="fade">${esc(t)}</p>`).join("")}</div>`;
  }
  // free actions
  const free = [];
  if (BL.canFound(s)) free.push(`<button class="btn primary" data-a="sheet" data-s="found"><b>Found your company</b><span>15 gold. Choose a name and a banner. You become a sellsword.</span></button>`);
  if (s.title >= 1) free.push(`<button class="btn" data-a="sheet" data-s="recruit"><b>Recruit</b><span>${fmt(s.pool.infantry)} infantry, ${fmt(s.pool.archers)} archers${s.pool.cavalry ? `, ${fmt(s.pool.cavalry)} cavalry` : ""} for hire. Doesn't use your season.</span></button>`);
  free.push(`<button class="btn" data-a="sheet" data-s="market"><b>Market</b><span>Food, arms and armour${s.market.books.length ? ", war books" : ""}.</span></button>`);
  if (s.title >= 1) free.push(`<button class="btn" data-a="sheet" data-s="orders"><b>Standing orders</b><span>What your men do without asking.</span></button>`);
  h += `<div class="card"><h2>Before you choose</h2><div class="row free">${free.join("")}</div></div>`;
  // main action
  h += `<div class="card"><h2>This season</h2><p class="tiny dim" style="margin:0 0 8px">One main action. Training, study, lore and rest can repeat.</p>
    <div class="seg" role="group" aria-label="Repeat">${[[1, "This season"], [4, "A year"], [8, "Two years"]].map(([n, t]) => `<button data-a="repeat" data-n="${n}" class="${V.repeat === n ? "on" : ""}">${t}</button>`).join("")}</div>
    ${BL.actions(s).map(a => `<button class="btn act" data-a="act" data-id="${a.id}" ${a.ok ? "" : "disabled"}><b>${esc(a.name)}${a.plan && V.repeat > 1 ? ` <span class="pill">×${V.repeat}</span>` : ""}</b><span>${esc(a.ok ? a.desc : a.why || a.desc)}</span></button>`).join("")}
  </div>`;
  return h;
}
/* folding sections that remember whether they're open */
const OPEN = load("bl-open") || {};
const fold = (k, summary, body, cls = "") => `<details class="fold ${cls}" data-k="${k}" ${OPEN[k] ? "open" : ""}><summary>${summary}</summary><div class="fold-body">${body}</div></details>`;
document.addEventListener("toggle", e => { const d = e.target; if (d.tagName === "DETAILS" && d.dataset.k) { OPEN[d.dataset.k] = d.open ? 1 : 0; store("bl-open", OPEN); } }, true);
function loreLine(h) {
  const cur = C.LORE_NEED[h.lore], nxt = C.LORE_NEED[h.lore + 1];
  return nxt ? { text: `level ${h.lore} · ${h.lorePts - cur}/${nxt - cur} to ${h.lore + 1}`, v: h.lorePts - cur, max: nxt - cur } : { text: `level ${h.lore} · complete`, v: 1, max: 1 };
}
function tabHero(s) {
  const h = s.hero, sr = BL.swordRank(s), nr = BL.artRank(s), raw = BL.artRankRaw(s), bg = C.BACKGROUNDS.find(b => b.id === h.bg);
  const nextSw = C.SWORD_XP[sr + 1], nextN = nr >= 0 ? C.ART_XP[raw + 1] : null, L = loreLine(h);
  const tacState = t => { const k = s.tactics[t]; return k ? (k.m ? '<span class="pill good">Mastered</span>' : '<span class="pill">Known</span>') : '<span class="pill">Unknown</span>'; };
  return `<div class="card"><h2>${esc(h.name)}</h2><p class="small muted" style="margin:0">${esc(bg.name)}, age ${h.age}${s.origin ? ` · ${esc(C.ORIGINS[s.origin].short)} origin` : ""}</p>
    ${fold("traits", `<span class="row" style="gap:6px">${h.traits.map(t => `<span class="chip">${esc(C.TRAITS[t].name)}</span>`).join("")}</span>`, h.traits.map(t => `<p class="small" style="margin:4px 0"><b>${esc(C.TRAITS[t].name)}</b> <span class="muted">${esc(C.TRAITS[t].desc)}</span></p>`).join(""))}</div>
  <div class="card"><h2>Attributes</h2><div class="grid3">${C.STATS.map(k => `<div class="stat"><div class="k">${C.STAT_NAMES[k]}</div><div class="v">${h.stats[k]}</div></div>`).join("")}</div>
    ${fold("record", "Renown, gear and record", `<dl class="kv"><dt>Renown</dt><dd>${fmt(s.renown)}</dd><dt>Infamy</dt><dd>${fmt(s.infamy)}</dd><dt>Weapon</dt><dd>${["Plain sword", "Good steel", "Master-forged blade"][h.weapon]}</dd><dt>Armour</dt><dd>${C.GEAR[h.armour].name}</dd><dt>Kills</dt><dd>${fmt(h.kills)}</dd></dl>`)}</div>
  <div class="card"><h2>Sword <span class="pill gold">${R[sr]}</span></h2>
    <div class="barrow"><span>${nextSw ? `To ${R[sr + 1]}` : "Mastered"}</span><b>${nextSw ? `${fmt(h.sword - C.SWORD_XP[sr])} / ${fmt(nextSw - C.SWORD_XP[sr])}` : fmt(h.sword)}</b></div>${bar(h.sword - C.SWORD_XP[sr], nextSw ? nextSw - C.SWORD_XP[sr] : 1, "#d8ac3c")}
    ${fold("techs", `Techniques <span class="dim">· ${esc(C.SWORD_TECH[sr].split(":")[0])}</span>`, C.SWORD_TECH.slice(0, sr + 1).map((t, i) => `<p class="small" style="margin:4px 0"><b>${R[i]}</b> ${esc(t)}</p>`).join(""))}</div>
  ${s.origin ? `<div class="card"><h2>Necromancy <span class="pill hollow">${R[Math.max(0, nr)]}</span></h2>
    <div class="barrow"><span>${nextN ? `To ${R[raw + 1]}` : "Mastered"}</span><b>${nextN ? `${fmt(h.necro - C.ART_XP[raw])} / ${fmt(nextN - C.ART_XP[raw])}` : fmt(h.necro)}</b></div>${bar(h.necro - C.ART_XP[raw], nextN ? nextN - C.ART_XP[raw] : 1, "#8c7cf0")}
    <div class="barrow"><span>Lore</span><b>${L.text}</b></div>${bar(L.v, L.max, "#6f63c4")}
    ${raw > h.lore ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Ready for ${R[raw]} rank, but your lore only allows ${R[h.lore]}. Seek lore.</p>` : ""}
    <p class="small muted" style="margin:8px 0 0">Hollow ${fmt(BL.hollowUsed(s))} / ${fmt(BL.dominion(s))} · Mana ${Math.round(h.mana)} / ${BL.maxMana(s)}</p>
    ${fold("spells", "Spells", C.NECRO.slice(0, Math.max(0, nr) + 1).map(n => `<p class="small" style="margin:4px 0"><b>${n.rank}</b> ${n.spells.map(esc).join(". ")}.</p>`).join("") + `<p class="tiny dim" style="margin:6px 0 0">Lore caps your rank. Seek lore, read inscriptions in delves, and listen to your companion.</p>`)}</div>` : ""}
  <div class="card"><h2>War <span class="pill">Generalship ${BL.genLevel(s)}</span></h2>
    ${Object.keys(C.TACTICS).map(t => fold("tac-" + t, `<b>${esc(C.TACTICS[t].name)}</b> ${tacState(t)}`, `<p class="small" style="margin:0">${esc(C.TACTICS[t].desc)}</p>${C.TACTICS[t].inspo ? `<p class="tiny dim" style="margin:4px 0 0">From ${esc(C.TACTICS[t].inspo)}.${C.TACTICS[t].needs ? ` Needs: ${esc(C.TACTICS[t].needs)}` : ""}</p>` : ""}`, "row-fold")).join("")}
    ${s.books.length ? `<p class="small muted" style="margin:10px 0 0">Your war books: ${s.books.map(b => esc(C.BOOKS[b].name)).join("; ")}</p>` : ""}</div>`;
}
function tabArmy(s) {
  const men = BL.men(s);
  let h = `<div class="card"><h2>Your forces</h2><dl class="kv"><dt>Men</dt><dd>${fmt(men)}</dd><dt>Wages</dt><dd>${fmt(Math.round(BL.wages(s)))} gold a season</dd><dt>Food</dt><dd>${fmt(BL.foodNeed(s))} a season (${BL.foodSeasons(s)} seasons in store)</dd><dt>Battles</dt><dd>${s.wins} won, ${s.losses} lost</dd></dl>
    ${s.title >= 1 ? `<div class="row"><button class="btn" data-a="sheet" data-s="recruit"><b>Recruit</b></button><button class="btn" data-a="sheet" data-s="orders"><b>Standing orders</b></button></div>` : `<p class="small muted">You have no company yet. Earn 5 renown and 15 gold, then found one.</p>`}</div>`;
  if (s.companies.length) {
    h += `<div class="card"><h2>Companies</h2>${s.companies.map(c => { const v = BL.vet(c), up = c.gear < 3 ? BL.gearCost(c, c.gear + 1) : 0; const same = s.companies.filter(x => x.type === c.type && x.id !== c.id);
      return `<div class="co"><div class="top"><b>${esc(c.name)}</b><span class="small muted">${fmt(c.men)} ${esc(C.UNITS[c.type].plural)}</span></div>
      <div class="small muted">Captain ${esc(c.captain.name)} · ${C.GEAR[c.gear].name} · ${C.VETERANCY[v].name}${Object.keys(c.drills).length ? ` · drilled: ${Object.keys(c.drills).map(t => C.TACTICS[t].name.toLowerCase()).join(", ")}` : ""}</div>
      <div class="row" style="margin-top:4px">${c.gear < 3 ? `<button class="btn" data-a="gear" data-id="${c.id}" ${s.gold >= up ? "" : "disabled"}><b>Re-equip: ${C.GEAR[c.gear + 1].name}</b><span>${fmt(up)} gold</span></button>` : ""}<button class="btn" data-a="rename" data-id="${c.id}"><b>Rename</b></button>${same.length ? `<button class="btn" data-a="merge" data-id="${c.id}" data-into="${same[0].id}"><b>Merge into ${esc(same[0].name)}</b></button>` : ""}</div></div>`; }).join("")}</div>`;
  }
  if (s.origin) {
    h += `<div class="card" style="border-color:#4b4285"><h2>The Hollow <span class="pill hollow">${fmt(BL.hollowUsed(s))} / ${fmt(BL.dominion(s))}</span></h2><p class="small muted" style="margin:0 0 6px">Your dead rest here until summoned. Only you know it exists. Anyone with a soul can be raised, whoever killed them; dead that are destroyed are gone for good.</p>
      <dl class="kv">${Object.keys(C.HOLLOW).map(k => `<dt>${C.HOLLOW[k].name}</dt><dd>${fmt(s.hollow[k] || 0)}</dd>`).join("")}${s.hollow.creatures.map(c => `<dt>Creature</dt><dd>${esc(c.name)}</dd>`).join("")}</dl></div>`;
  }
  return h;
}
function tabCourt(s) {
  const c = s.companion;
  let h = c ? `<div class="card"><h2>${esc(c.name)}</h2><p class="small muted" style="margin:0 0 8px">${esc(c.role)}${c.alive ? "" : " (gone)"}</p>${c.alive ? `<div class="barrow"><span>Bond</span><b>${Math.round(c.bond)} / 100</b></div>${bar(c.bond, 100, "#d8ac3c")}<p class="small muted" style="margin:8px 0 0">The one person who knows what you are. Seeking lore together deepens the bond; a strong bond speeds your lore. One day they can sit on your council under a false title.</p>` : ""}</div>` : `<div class="card"><p class="muted">You walk alone, for now.</p></div>`;
  h += `<div class="card"><h2>Your court</h2><p class="small muted" style="margin:0">A sellsword's court is a campfire. Once you hold land you'll appoint a steward, a master-at-arms and a spymaster, then a full council and a Kingsguard as King. That arrives in v0.3.</p></div>`;
  if (s.house) h += `<div class="card"><h2>House ${esc(s.house.name)}</h2><div class="banner-preview">${bannerSVG(s.house.sigil, 96)}</div><p style="text-align:center;font-family:var(--head);margin:4px 0 0">"${esc(s.house.words)}"</p></div>`;
  else if (s.company) h += `<div class="card"><h2>${esc(s.company.name)}</h2><div class="banner-preview">${bannerSVG(s.company.banner, 96)}</div><p class="small muted" style="text-align:center;margin:0">When you become a lord, this banner can become your house sigil.</p></div>`;
  return h;
}
function tabRealm(s) {
  const lairName = k => C.CREATURES[k].name;
  return `<div class="card"><h2>${esc(C.REGION.name.replace(/^the /, "The "))}</h2><p class="small muted" style="margin:0">Held by ${esc(C.REGION.liege)} for a great house beyond the hills. The full realm map arrives in v0.2.</p></div>
  <div class="card"><h2>Places</h2>${Object.keys(C.PLACES).map(k => { const p = C.PLACES[k], T = C.TERRAIN[p.terrain]; return fold("pl-" + k, `<b>${esc(p.name.replace(/^the /, "The "))}</b> <span class="pill">${esc(T.name)}</span>${k === "ashford" && s.title >= 4 ? ' <span class="pill gold">Yours</span>' : ""}`, `<p class="small muted" style="margin:0">${esc(p.desc)} ${esc(T.note)}</p>`, "row-fold"); }).join("")}</div>
  <div class="card"><h2>Delves</h2>${Object.keys(C.DUNGEONS).map(k => fold("dg-" + k, `<b>${esc(C.DUNGEONS[k].name.replace(/^the /, "The "))}</b> <span class="pill">Tier ${C.DUNGEONS[k].tier}</span>`, `<p class="small muted" style="margin:0">${esc(C.DUNGEONS[k].desc)}</p>`, "row-fold")).join("")}</div>
  <div class="card"><h2>Beasts</h2>${Object.keys(C.CREATURES).map(k => `<div class="co"><div class="top"><b>${s.lairs[k] ? esc(lairName(k)) : "Unknown"}</b><span class="pill ${s.lairs[k] === 2 ? "good" : ""}">${s.lairs[k] === 2 ? "Slain" : s.lairs[k] ? "Known lair" : "Rumoured"}</span></div>${s.lairs[k] ? `<div class="small muted">Near ${esc(C.PLACES[C.CREATURES[k].place].name)}. Raising it needs ${R[C.CREATURES[k].rank]} rank necromancy.</div>` : ""}</div>`).join("")}</div>`;
}
function tabChron(s) {
  const list = s.chronicle.slice().reverse();
  const bat = s.battles.slice().reverse().slice(0, 12);
  return `<div class="card chron"><h2>Chronicle of ${esc(s.hero.name)}</h2>${list.map(e => `<p class="${e.big ? "big" : ""}">${esc(e.t)}<small>${esc(e.d)} · age ${e.age}</small></p>`).join("")}</div>
  ${bat.length ? `<div class="card chron"><h2>Battles</h2>${bat.map(b => fold("bt-" + b.id, `<b>${esc(b.name)}</b> <span class="pill ${b.result === "won" ? "good" : b.result === "declined" ? "" : "bad"}">${esc(b.result)}</span> <span class="tiny dim">${fmt(b.start.you)} v ${fmt(b.start.them)}</span>`, `<p class="small muted" style="margin:0">${esc(b.date)} at ${esc(C.PLACES[b.place].name)} (${esc(C.TERRAIN[b.terrain].name.toLowerCase())}). Your ${esc(C.TACTICS[b.tYou].name.toLowerCase())} against their ${esc(C.TACTICS[b.tThem].name.toLowerCase())}.${b.summoned ? " The dead walked." : ""}</p>${b.rounds.length ? `<p class="tiny dim" style="margin:4px 0 0">${b.rounds.map(r => `Round ${r.r}: ${r.x > 0 ? "yours" : "theirs"} (${fmt(r.menYou)} v ${fmt(r.menThem)})`).join(" · ")}</p>` : ""}`, "row-fold")).join("")}<p class="tiny dim">Animated replays of these battles arrive in v1.1.</p></div>` : ""}`;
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
  sh.innerHTML = `<div class="wrap fade"><div class="pop">${h}</div></div>`;
  sh.hidden = false; document.body.classList.add("noscroll");
}
function pEvent(s, p) {
  return `<h2>${esc(p.title)}</h2><p style="font-size:17px">${esc(p.text)}</p>
  ${p.result != null ? `<div class="card" style="border-color:#6d5a2a"><p style="margin:0">${esc(p.result)}</p></div><button class="btn primary center" data-a="evcont"><b>Continue</b></button>`
    : p.choices.map(c => `<button class="btn ${c.ok ? "" : ""}" data-a="choose" data-i="${c.i}" ${c.ok ? "" : "disabled"}><b>${esc(c.t)}</b>${c.ok ? (c.hint ? `<span>${esc(c.hint)}</span>` : "") : `<span>${esc(c.why)}</span>`}</button>`).join("")}`;
}
function hpBars(s) {
  return `<div class="barrow"><span>${esc(s.hero.name)}</span><b>${Math.round(s.hero.hp)} / ${BL.maxHp(s)}</b></div>${bar(s.hero.hp, BL.maxHp(s), "#c2485a")}
  ${s.origin ? `<div class="barrow"><span>Mana</span><b>${Math.round(s.hero.mana)} / ${BL.maxMana(s)}</b></div>${bar(s.hero.mana, BL.maxMana(s), "#8c7cf0")}` : ""}`;
}
function pFight(s, f) {
  const foe = f.foe;
  return `<h2>${esc(foe.name.replace(/^an? /, "").replace(/^./, c => c.toUpperCase()))}</h2>
  <div class="barrow"><span>Enemy</span><b>${Math.round(foe.hp)} / ${foe.max}</b></div>${bar(foe.hp, foe.max, "#a33a4c")}
  ${f.allies && f.allies.hp > 0 ? `<div class="barrow"><span>${esc(f.allies.desc)}</span><b>with you</b></div>` : ""}
  ${hpBars(s)}
  ${f.over ? `<div class="tell">${f.over === "won" ? "Victory." : f.over === "fled" ? "You got away." : "Defeat."}</div>` : `<div class="tell">${esc(f.tell)}</div>`}
  <div class="log">${f.log.slice(-4).map((l, i, a) => `<p class="${i === a.length - 1 ? "fade" : "muted"}">${esc(l)}</p>`).join("")}</div>
  ${f.over ? `<button class="btn primary center" data-a="fightcont"><b>Continue</b></button>` : `<div class="mv">${BL.fightMoves(s).map(m => `<button class="btn ${m.id === "spell" || m.id === "summon" ? "hollow" : ""}" data-a="move" data-m="${m.id}" ${m.ok ? "" : "disabled"}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join("")}</div>
  <p class="tiny dim" style="margin-top:10px">Read the tell. Parry an attack, feint a guard, and don't stand in front of a heavy blow. Some foes lie with their bodies.</p>`}`;
}
function pDungeon(s, g) {
  const D = C.DUNGEONS[g.site];
  return `<h2>${esc(D.name.replace(/^the /, "The "))}</h2><p class="small muted" style="margin:0">Floor ${g.floor} of ${g.floors}${g.cleared ? " · cleared" : ""}</p>
  <div class="tell">${esc(g.room.text)}</div>
  ${hpBars(s)}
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
    h += armies + `<div class="card"><h2>Formation</h2>${opts.map(o => `<button class="btn ${b.tYou === o.id ? "primary" : ""}" data-a="btac" data-id="${o.id}" ${o.ok ? "" : "disabled"}><b>${esc(o.name)}${o.mastered ? ' <span class="pill good">Mastered</span>' : ""}</b><span>${esc(o.ok ? (b.known ? matchHint(o.id, b.tThem) : C.TACTICS[o.id].desc) : o.why)}</span></button>`).join("")}</div>
    <div class="log">${b.log.slice(-3).map(l => `<p class="muted">${esc(l)}</p>`).join("")}</div>
    <div class="row"><button class="btn" data-a="bscout" ${b.scouted ? "disabled" : ""}><b>Send scouts</b><span>${b.scouted ? (b.known ? "Their plan is known." : "Nothing learned.") : "Learn their formation and true numbers."}</span></button><button class="btn" data-a="bwithdraw"><b>Refuse the fight</b><span>Costs renown.</span></button></div>
    <button class="btn primary center" data-a="bbegin"><b>Sound the advance</b></button>`;
  } else if (b.phase === "done") {
    const won = b.result === "won";
    h += `<div class="tell" style="${won ? "background:#1d2c22;border-color:#3f7a4c" : ""}">${won ? "Victory." : b.result === "declined" ? "No battle." : b.result === "withdrew" ? "Retreat." : "Defeat."}</div>
    <p>${esc(b.summary || "")}</p><div class="log">${b.log.slice(-4).map(l => `<p class="muted">${esc(l)}</p>`).join("")}</div>
    <button class="btn primary center" data-a="bcont"><b>Continue</b></button>`;
  } else {
    const pos = Math.max(2, Math.min(98, 50 + b.mom * 16));
    h += armies + `<div class="barrow"><span>They're winning</span><b>${["", "Opening", "The clash", "The decision"][b.round]}</b><span>You're winning</span></div><div class="momentum"><i style="left:calc(${pos}% - 2px)"></i></div>
    <p class="small muted" style="margin:0">You: ${fmt(menY)} men · They: ${fmt(menT)} men · Your ${esc(C.TACTICS[b.tYou].name.toLowerCase())} against ${b.known || b.round > 1 ? `their ${esc(C.TACTICS[b.tThem].name.toLowerCase())}` : "an unknown formation"}.</p>
    <div class="log">${b.log.slice(-3).map((l, i, a) => `<p class="${i === a.length - 1 ? "fade" : "muted"}">${esc(l)}</p>`).join("")}</div>
    ${BL.roundChoices(s).map(c => `<button class="btn ${c.id === "summon" ? "hollow" : ""}" data-a="bround" data-id="${c.id}" ${c.ok ? "" : "disabled"}><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join("")}`;
  }
  return h;
}
function matchHint(mine, theirs) {
  const v = C.MATCHUP[mine][theirs];
  return `${v >= 1.12 ? "Strong" : v >= 1.03 ? "Good" : v > 0.97 ? "Even" : v > 0.88 ? "Weak" : "Bad"} against their ${C.TACTICS[theirs].name.toLowerCase()}.`;
}
function pRaise(s, p) {
  const I = BL.raiseInfo(s);
  return `<h2>The fallen</h2><p>${p.where === "battle" ? `${fmt(p.bodies)} dead lie on the field. Your camp sleeps a mile away.` : `${fmt(p.bodies)} bodies lie in the dark where no one will ever look.`}</p>
  <dl class="kv"><dt>Room in the Hollow</dt><dd>${fmt(I.room)}</dd><dt>Mana</dt><dd>${Math.round(s.hero.mana)} (${I.perMana} per body)</dd>${p.witnesses ? `<dt>Risk</dt><dd>about +${I.risk} suspicion</dd>` : ""}</dl>
  ${I.dk ? `<button class="btn hollow" data-a="raise" data-k="dk"><b>Bind ${esc(p.champions[0])} as a death knight</b><span>10 mana, 10 dominion. A champion who never tires.</span></button>` : ""}
  <button class="btn hollow" data-a="raise" data-k="skeleton" ${I.maxSk > 0 ? "" : "disabled"}><b>Raise ${fmt(I.maxSk)} skeletons</b><span>${I.maxSk > 0 ? "1 dominion each." : I.room <= 0 ? "The Hollow is full." : "Not enough mana."}</span></button>
  ${I.r >= 1 ? `<button class="btn hollow" data-a="raise" data-k="ghoul" ${I.maxGh > 0 ? "" : "disabled"}><b>Bind ${fmt(I.maxGh)} ghouls</b><span>Stronger, 2 dominion each.</span></button>` : ""}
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
function renderSheet(name) {
  const s = S, sh = $("#sheet"); let h = "";
  const close = `<button class="btn center" data-a="close" style="margin-top:14px"><b>Done</b></button>`;
  if (name === "found") {
    if (!V.banner) V.banner = BL.randomBanner(s);
    h = `<h2>Found your company</h2><p class="muted">Every company needs a name to shout and a banner to follow. 15 gold buys the cloth and the first round of drinks.</p>
    <label class="lab" for="fname">Company name</label><input type="text" id="fname" maxlength="32" placeholder="the Grey Lances" value="${esc(V.found.name)}">
    <label class="lab">Banner</label>${bannerEditor()}
    <button class="btn primary center" data-a="founddo"><b>Raise the banner</b></button><button class="btn center" data-a="close"><b>Not yet</b></button>`;
  } else if (name === "recruit") {
    h = `<h2>Recruit</h2><p class="muted small">Gold: <b style="color:var(--ink)">${fmt(s.gold)}</b> · wages now ${fmt(Math.round(BL.wages(s)))} a season. New men draw no wages until next season.</p>
    ${["infantry", "archers", "cavalry"].map(t => { const u = C.UNITS[t], pool = s.pool[t], cos = s.companies.filter(c => c.type === t);
      if (t === "cavalry" && s.title < 2) return `<div class="card"><h2>Cavalry</h2><p class="small muted" style="margin:0">Riders won't sign with a band this small. Become a Captain.</p></div>`;
      const max = Math.min(pool, Math.floor(s.gold / u.hire));
      return `<div class="card"><h2>${u.name} <span class="pill">${fmt(pool)} available</span></h2><p class="small muted" style="margin:0">${u.hire} gold each to hire, ${u.wage} a season.</p>
      <label class="lab">Into</label><div class="seg">${[["new", "A new company"], ...cos.map(c => [String(c.id), c.name])].slice(0, 4).map(([id, n]) => `<button data-a="rinto" data-t="${t}" data-id="${id}" class="${(V["into_" + t] || (cos[0] ? String(cos[0].id) : "new")) === id ? "on" : ""}">${esc(n)}</button>`).join("")}</div>
      ${(() => { const n = Math.max(0, Math.min(max, V["n_" + t] == null ? Math.min(10, max) : V["n_" + t]));
        return `<div class="stepper" style="margin-top:10px"><button class="btn center" data-a="nstep" data-t="${t}" data-d="-10" aria-label="10 fewer">−10</button><button class="btn center" data-a="nstep" data-t="${t}" data-d="-1" aria-label="One fewer">−</button>
        <input type="text" inputmode="numeric" pattern="[0-9]*" id="n_${t}" data-max="${max}" value="${n}" aria-label="How many ${esc(u.plural)}">
        <button class="btn center" data-a="nstep" data-t="${t}" data-d="1" aria-label="One more">+</button><button class="btn center" data-a="nstep" data-t="${t}" data-d="10" aria-label="10 more">+10</button></div>
        <div class="row"><button class="btn primary center" data-a="hire" data-t="${t}" data-n="${n}" ${n > 0 ? "" : "disabled"}><b>Hire ${fmt(n)}</b><span>${fmt(Math.ceil(n * u.hire * (s.hero.traits.includes("shrewd") ? 0.9 : 1)))} gold</span></button><button class="btn center" data-a="hire" data-t="${t}" data-n="${max}" ${max > 0 ? "" : "disabled"}><b>All I can (${fmt(max)})</b><span>${fmt(Math.ceil(max * u.hire * (s.hero.traits.includes("shrewd") ? 0.9 : 1)))} gold</span></button></div>`; })()}</div>`; }).join("")}${close}`;
  } else if (name === "market") {
    const fp = BL.foodPrice(s), need = BL.foodNeed(s);
    h = `<h2>Harrowgate market</h2><p class="muted small">Gold: <b style="color:var(--ink)">${fmt(s.gold)}</b></p>
    <div class="card"><h2>Food <span class="pill">${fmt(s.food)} in store</span></h2><p class="small muted" style="margin:0">You eat ${fmt(need)} a season. ${fp} gold each${s.season === 3 ? " (winter prices)" : ""}.</p>
      <div class="row">${[1, 2, 4].map(n => `<button class="btn center" data-a="food" data-n="${need * n}"><b>${n} season${n > 1 ? "s" : ""}</b><span>${fmt(Math.ceil(need * n * fp))} gold</span></button>`).join("")}</div></div>
    <div class="card"><h2>Your arms</h2>
      ${s.hero.weapon < 2 ? `<button class="btn" data-a="buyhero" data-k="weapon" ${s.gold >= BL.heroGearCost("weapon", s.hero.weapon + 1) ? "" : "disabled"}><b>${["", "Good steel", "A master-forged blade"][s.hero.weapon + 1]}</b><span>${fmt(BL.heroGearCost("weapon", s.hero.weapon + 1))} gold. Hits harder.</span></button>` : `<p class="small muted">Your blade is as good as the March can make.</p>`}
      ${s.hero.armour < 3 ? `<button class="btn" data-a="buyhero" data-k="armour" ${s.gold >= BL.heroGearCost("armour", s.hero.armour + 1) ? "" : "disabled"}><b>${C.GEAR[s.hero.armour + 1].name} armour</b><span>${fmt(BL.heroGearCost("armour", s.hero.armour + 1))} gold. Blunts every blow.</span></button>` : `<p class="small muted">You wear the best plate in the March.</p>`}</div>
    <div class="card"><h2>War books</h2>${s.market.books.length ? s.market.books.map(b => `<button class="btn" data-a="buybook" data-b="${b}" ${s.gold >= C.BOOKS[b].price ? "" : "disabled"}><b>${esc(C.BOOKS[b].name)}</b><span>${fmt(C.BOOKS[b].price)} gold. ${esc(C.BOOKS[b].blurb)} Teaches the ${esc(C.TACTICS[C.BOOKS[b].tactic].name.toLowerCase())}.</span></button>`).join("") : `<p class="small muted" style="margin:0">No war books for sale this season. Booksellers come and go.</p>`}</div>${close}`;
  } else if (name === "orders") {
    const o = s.orders, tog = (k, on, label, desc) => `<button class="btn" data-a="order" data-k="${k}" data-v="${on ? 0 : 1}"><b>${label}: ${on ? "On" : "Off"}</b><span>${desc}</span></button>`;
    h = `<h2>Standing orders</h2><p class="muted small">What your captains do without asking you.</p>
    ${tog("pursue", o.pursue, "Pursue the routed", "Ride down a broken enemy: more dead, more bodies, fewer witnesses.")}
    ${tog("idlework", o.idlework, "Hire out when idle", "In seasons with no contract or drill, your companies guard walls and caravans for coin.")}
    ${tog("autobuy", o.autobuy, "Buy food automatically", "Keep two seasons of food in store.")}
    <label class="lab">Prisoners</label><div class="seg">${[["ransom", "Ransom"], ["release", "Release"], ["execute", "Execute"]].map(([v, n]) => `<button data-a="order" data-k="prisoners" data-v="${v}" class="${o.prisoners === v ? "on" : ""}">${n}</button>`).join("")}</div>
    <p class="tiny dim">Ransom pays. Release earns renown. Execution earns infamy, and leaves more bodies.</p>
    <label class="lab">Refuse contracts when outnumbered</label><div class="seg">${[[0, "Never"], [2, "2 to 1"], [3, "3 to 1"]].map(([v, n]) => `<button data-a="order" data-k="retreat" data-v="${v}" class="${o.retreat === v ? "on" : ""}">${n}</button>`).join("")}</div>${close}`;
  } else if (name === "settings") {
    h = `<h2>Menu</h2>
    <div class="card"><h2>Settings</h2>
      <button class="btn" data-a="set" data-k="sound"><b>Sound: ${SET.sound ? "On" : "Off"}</b></button>
      <button class="btn" data-a="set" data-k="haptics"><b>Vibration: ${SET.haptics ? "On" : "Off"}</b><span>On iPhone this only works in some iOS versions.</span></button>
      <button class="btn" data-a="set" data-k="motion"><b>Motion: ${SET.motion ? "On" : "Off"}</b><span>Fades and pulses.</span></button></div>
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
  sh.innerHTML = `<div class="wrap fade"><div class="pop">${h}</div></div>`; sh.hidden = false; document.body.classList.add("noscroll");
}
function renderPick(s) {
  const id = V.pick, close = `<button class="btn center" data-a="close"><b>Back</b></button>`;
  if (id === "contracts") return `<h2>The contract board</h2><p class="muted small">Your strength: ${fmt(BL.men(s))} men, plus you (worth ~${fmt(BL.heroWorth(s))}). Difficulty is a guess; scouts can tell you more before the fight.</p>
    ${s.contracts.map(c => `<button class="btn" data-a="go" data-id="contracts" data-o="${esc(c.id)}"><b>${esc(c.name)} <span class="pill ${c.diff === "Easy" ? "good" : c.diff === "Even" ? "" : "bad"}">${c.diff}</span></b><span>${esc(c.desc)} ${esc(C.PLACES[c.place].name.replace(/^the /, "The "))} (${esc(C.TERRAIN[c.terrain].name.toLowerCase())}). About ${fmt(c.est)} enemies. Pays ${fmt(c.pay)} gold plus loot.</span></button>`).join("")}${close}`;
  if (id === "delve") return `<h2>Delve</h2>${Object.keys(C.DUNGEONS).map(k => `<button class="btn" data-a="go" data-id="delve" data-o="${k}"><b>${esc(C.DUNGEONS[k].name.replace(/^the /, "The "))}</b><span>${esc(C.DUNGEONS[k].desc)}</span></button>`).join("")}${close}`;
  if (id === "hunt") {
    const lairs = Object.keys(s.lairs).filter(k => s.lairs[k] === 1), men = BL.men(s);
    return `<h2>Hunt</h2><p class="muted small">Alone, no one sees what you do with the body. With men, the hunt is safer but they're witnesses.</p>${lairs.map(k => { const c = C.CREATURES[k]; return `<div class="card"><h2>${esc(c.name)}</h2><p class="small muted" style="margin:0">Near ${esc(C.PLACES[c.place].name)}. Raising it needs ${R[c.rank]} rank necromancy and ${c.dom} dominion.</p>
      <div class="row"><button class="btn center" data-a="go" data-id="hunt" data-o="${k}" data-p="0"><b>Alone</b></button>${men >= 5 ? `<button class="btn center" data-a="go" data-id="hunt" data-o="${k}" data-p="${Math.min(men, 30)}"><b>With ${Math.min(men, 30)} men</b></button>` : ""}</div></div>`; }).join("")}${close}`;
  }
  if (id === "drill") return `<h2>Drill</h2><p class="muted small">Drilling takes the season. Companies that can learn the formation are drilled in it (0.3 gold per man).</p>${Object.keys(s.tactics).filter(t => t !== "line").map(t => { const cos = s.companies.filter(c => BL.drillable(c, t)); return `<button class="btn" data-a="go" data-id="drill" data-o="${t}" ${cos.length ? "" : "disabled"}><b>${esc(C.TACTICS[t].name)}</b><span>${cos.length ? `${cos.map(c => esc(c.name) + (c.drills[t] ? " (done)" : "")).join(", ")}` : "None of your companies can learn this."}</span></button>`; }).join("")}${close}`;
  if (id === "study") return `<h2>Study</h2>${s.books.filter(b => !s.tactics[C.BOOKS[b].tactic]).map(b => `<button class="btn" data-a="go" data-id="study" data-o="${b}"><b>${esc(C.BOOKS[b].name)}</b><span>${esc(C.BOOKS[b].blurb)} Teaches the ${esc(C.TACTICS[C.BOOKS[b].tactic].name.toLowerCase())}.${s.study && s.study.book === b ? " Half read." : ""}</span></button>`).join("")}${close}`;
  return close;
}
function renderDeath(s) {
  const d = s.dead, sh = $("#sheet"), big = s.chronicle.filter(e => e.big).slice(-8);
  sh.innerHTML = `<div class="wrap fade" style="text-align:center"><div class="pop"><div class="crest" style="margin-top:20px">${bannerSVG(s.house ? s.house.sigil : s.company ? s.company.banner : null, 90)}</div>
    <h2 style="font-size:28px">Here lies ${esc(BL.heroName(s))}</h2><p class="muted">${esc(d.cause)}.<br>${esc(BL.titleName(s))}. ${esc(d.date)}, aged ${d.age}.</p>
    <div class="card chron" style="text-align:left"><h2>What the chronicle remembers</h2>${big.map(e => `<p>${esc(e.t)}<small>${esc(e.d)}</small></p>`).join("") || '<p class="muted">Not much.</p>'}</div>
    <p class="small muted">In v0.4 your heir will take up the bloodline here. For now, a new life begins at sixteen.</p>
    <button class="btn primary center" data-a="new"><b>Begin a new life</b></button><button class="btn center" data-a="totitle"><b>Title screen</b></button></div></div>`;
  sh.hidden = false; document.body.classList.add("noscroll");
}

/* ---------- master render ---------- */
function render() {
  if (!SET.motion) document.body.classList.add("calm"); else document.body.classList.remove("calm");
  const sh = $("#sheet");
  if (V.screen === "title") { renderTitle(); if (V.sheet) renderSheet(V.sheet); else { sh.hidden = true; document.body.classList.remove("noscroll"); } return; }
  if (V.screen === "create") { renderCreate(); sh.hidden = true; document.body.classList.remove("noscroll"); return; }
  renderGame();
  if (S.dead) { renderDeath(S); return; }
  if (S.pending) { V.sheet = null; renderPending(S); return; }
  if (V.sheet) { renderSheet(V.sheet); return; }
  sh.hidden = true; sh.innerHTML = ""; document.body.classList.remove("noscroll");
}
let lastScroll = null;
function rerender(keepScroll) {
  const sh = $("#sheet"), y = keepScroll ? sh.scrollTop : 0;
  render();
  if (keepScroll) sh.scrollTop = y; else if (!sh.hidden) sh.scrollTop = 0;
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
  if (t.id === "fname") V.found.name = t.value;
  if (t.id === "hname") V.house.name = t.value;
  if (t.id === "hwords") V.house.words = t.value;
  if (t.id === "imptext") V.importText = t.value;
  if (/^n_/.test(t.id)) {                                   // recruit count typed by hand
    const max = +t.dataset.max || 0, v = Math.max(0, Math.min(max, parseInt(t.value.replace(/\D/g, ""), 10) || 0));
    V[t.id] = v; const b = t.closest(".card").querySelector('[data-a="hire"]');
    if (b) { b.dataset.n = v; b.disabled = v <= 0; b.querySelector("b").textContent = `Hire ${fmt(v)}`; const u = C.UNITS[t.id.slice(2)]; b.querySelector("span").textContent = `${fmt(Math.ceil(v * u.hire * (S && S.hero.traits.includes("shrewd") ? 0.9 : 1)))} gold`; }
  }
});
document.addEventListener("change", e => {
  if (e.target.id === "impfile" && e.target.files[0]) {
    const r = new FileReader(); r.onload = () => importSave(String(r.result)); r.readAsText(e.target.files[0]);
  }
});
function newLife() { V.screen = "create"; V.create = { bg: null, name: "", sex: "m" }; V.sheet = null; render(); window.scrollTo(0, 0); }
function startGame(s) { S = s; V.screen = "game"; V.tab = "home"; V.sheet = null; V.banner = null; V.lastSys = 0; window.scrollTo(0, 0); changed(); }
function importSave(txt) {
  try { const s = BL.load(txt.trim()); startGame(s); toast("Save imported."); } catch (err) { toast("That isn't a Bloodline save."); }
}
function handle(a, d, el) {
  const s = S;
  switch (a) {
    case "continue": if (V.auto) { try { startGame(BL.load(V.auto.json)); } catch (e) { toast("Couldn't load the autosave."); } } return;
    case "new": newLife(); return;
    case "title": V.screen = "title"; render(); return;
    case "totitle": V.screen = "title"; V.sheet = null; S = null; refreshMeta().then(render); return;
    case "pickbg": V.create.bg = d.id; SFX.click(); render(); return;
    case "sex": V.create.sex = d.v; render(); return;
    case "randomlife": {
      const bg = C.BACKGROUNDS[Math.floor(Math.random() * C.BACKGROUNDS.length)], sex = Math.random() < 0.5 ? "m" : "f";
      V.create = { bg: bg.id, sex, name: C.NAMES[sex][Math.floor(Math.random() * C.NAMES[sex].length)] }; render(); return;
    }
    case "begin": {
      const c = V.create; if (!c.bg) return;
      const name = (c.name || "").trim() || (c.sex === "f" ? "Mara" : "Aldric");
      SFX.horn(); startGame(BL.newGame({ name: name.slice(0, 24), sex: c.sex, background: c.bg })); return;
    }
    case "tab": V.tab = d.t; render(); window.scrollTo(0, 0); return;
    case "sheet": V.sheet = d.s; if (d.s === "found") { V.banner = null; V.found = { name: "" }; } if (d.s === "saves") refreshMeta().then(() => rerender()); rerender(); return;
    case "close": V.sheet = null; V.pick = null; rerender(); return;
    case "repeat": V.repeat = +d.n; render(); return;
    case "act": {
      const A = BL.actions(s).find(x => x.id === d.id); if (!A || !A.ok) return;
      if (["contracts", "delve", "hunt", "drill", "study"].includes(A.id)) { V.pick = A.id; V.sheet = "pick"; rerender(); return; }
      runAction(A.id, {}, A.plan ? V.repeat : 1); return;
    }
    case "go": {
      const o = {}; if (d.id === "contracts") o.id = d.o; if (d.id === "delve") o.site = d.o; if (d.id === "hunt") { o.lair = d.o; o.party = +d.p || 0; } if (d.id === "drill") o.tactic = d.o; if (d.id === "study") o.book = d.o;
      V.sheet = null; V.pick = null;
      if (d.id === "contracts" || d.id === "hunt") SFX.horn();
      runAction(d.id, o, d.id === "study" ? V.repeat : 1); return;
    }
    // events and fights
    case "choose": BL.choose(s, +d.i); SFX.click(); changed(); return;
    case "evcont": BL.eventContinue(s); changed(); return;
    case "move": {
      const before = s.hero.hp, fb = s.pending.foe.hp;
      BL.fight(s, d.m);
      if (d.m === "spell" || d.m === "summon") SFX.spell(); else if (s.pending && s.pending.foe && s.pending.foe.hp < fb) SFX.clash(); else SFX.thud();
      if (s.hero.hp < before) buzz(25); else buzz(8);
      if (s.dead) SFX.knell();
      else if (s.pending && s.pending.over === "won") { SFX.win(); buzz(20, 2); } else if (s.pending && s.pending.over === "lost") SFX.lose();
      changed({ keep: true }); return;
    }
    case "fightcont": BL.fightContinue(s); changed(); return;
    case "dg": { BL.dungeon(s, d.id); if (d.id === "raisebones") SFX.spell(); else SFX.click(); changed(); return; }
    case "btac": BL.battleSetup(s, "tactic", d.id); SFX.click(); changed({ keep: true }); return;
    case "bscout": BL.battleSetup(s, "scout"); changed({ keep: true }); return;
    case "bwithdraw": BL.battleSetup(s, "withdraw"); changed(); return;
    case "bbegin": BL.battleSetup(s, "begin"); SFX.horn(); buzz(15); changed(); return;
    case "bround": {
      BL.battleRound(s, d.id);
      if (d.id === "summon") SFX.spell(); else SFX.clash();
      buzz(18);
      const b = s.pending; if (b && b.type === "battle" && b.phase === "done") { b.result === "won" ? SFX.win() : SFX.lose(); }
      changed(); return;
    }
    case "bcont": BL.battleContinue(s); changed(); return;
    case "raise": BL.raise(s, d.k); if (d.k !== "leave") SFX.spell(); changed(); return;
    case "trophy": BL.trophy(s, d.id); if (d.id === "raise") SFX.spell(); else SFX.coin(); changed(); return;
    case "words": V.house.words = d.w; rerender(true); return;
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
      const msg = BL.recruit(s, t, +d.n, into === "new" ? null : +into);
      if (into === "new") { const last = s.companies[s.companies.length - 1]; if (last && last.type === t) V["into_" + t] = String(last.id); }
      V["n_" + t] = null; SFX.coin(); toast(msg || "Done."); changed({ keep: true }); return;
    }
    case "food": { const n = BL.buyFood(s, +d.n); toast(n ? `Bought ${fmt(n)} food.` : "Not enough gold."); SFX.coin(); changed({ keep: true }); return; }
    case "buyhero": { if (BL.buyHeroGear(s, d.k)) { SFX.coin(); toast("Bought."); } changed({ keep: true }); return; }
    case "buybook": { if (BL.buyBook(s, d.b)) { SFX.coin(); toast("Bought. Study it to learn the tactic."); } changed({ keep: true }); return; }
    case "gear": { if (BL.upgradeGear(s, +d.id)) { SFX.coin(); toast("Re-equipped."); } changed(); return; }
    case "rename": { const c = s.companies.find(x => x.id === +d.id); const n = window.prompt ? window.prompt("New name for the company", c ? c.name : "") : null; if (n) BL.renameCompany(s, +d.id, n.trim()); changed(); return; }
    case "merge": { if (BL.mergeCompany(s, +d.id, +d.into)) toast("Merged."); changed(); return; }
    case "order": { const k = d.k; let v = d.v; if (k === "retreat") v = +v; else if (k !== "prisoners") v = v === "1"; BL.setOrder(s, k, v); changed({ keep: true }); return; }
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
      acc.push(...s.sys.map(t => ({ sys: 1, t })), ...s.report.map(t => ({ t: `${s.repDate}: ${t}` })));
      if (s.pending || s.dead || s.stop) { n++; break; }
    }
    s.sys = acc.filter(x => x.sys).map(x => x.t); s.report = acc.filter(x => !x.sys).map(x => x.t);
    if (n > 1) s.repDate = `${n} seasons, to ${BL.date(s)}`;
    if (n < repeat && !s.dead) toast(s.pending ? "Something needs you." : s.stop === "rank" ? "You've grown stronger." : s.stop === "suspicion" ? "People are starting to talk." : s.stop === "money" || s.stop === "food" ? "Your company is in trouble." : "Stopped early.");
    if (V.tab !== "home") V.tab = "home";
  } else BL.act(s, id, opt);
  if (s.pending && s.pending.type === "fight") SFX.clash();
  window.scrollTo(0, 0);
  changed();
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
window.__BL_UI = { get S() { return S; }, V, render };
})();
