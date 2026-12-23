/* Bloodline UI, the moments and the sound of a place (v7.0.0). A moment (moments.js) has the whole page the first time in a life and goes with one tap;
   after that it's a strip over the words. With simple pictures there are no moments: the scenes are as they were. Shares ui.js's scope, like the rest. */
"use strict";
const momentHere = s => { if (!PT.level() || s.dead || V.screen !== "game" || !BL.momentOf) return null; const wed = V.cres && V.cres.title === "A marriage" && (!V.sheet || V.sheet === "cresult"); if (!s.pending && V.sheet && V.sheet !== "cresult" && V.sheet !== "season") return null; return BL.momentOf(s, wed ? "wed" : ""); };
const momentPic = (s, m, x, w, h) => { let f; try { f = BLF.rite(s, BLA.colour(s), m); } catch (e) { console.error("Moment:", e); return ""; } return PT.slot("rite", f, { w, h, cls: "mpic", alt: bannerSVG(s.house ? s.house.sigil : s.company ? s.company.banner : null, 60), label: `${x.t}. ${x.x}` }); };
// the whole page
function renderMoment(s, m) {
  const sh = $("#sheet"), x = BL.momentText(s, m), w = Math.min(560, innerWidth), h = Math.round(Math.max(300, Math.min(innerHeight * 0.64, w * 1.4)));
  sh.innerHTML = `<div class="moment m-${m.k}" data-a="moment"><div>${momentPic(s, m, x, w, h)}</div><div class="mwords"><h1>${esc(x.t)}</h1><p>${esc(x.x)}</p><button class="btn primary center" data-a="moment"><b>Go on</b></button></div></div>`; sh.hidden = false; lockScroll(); topIfNew("m:" + m.k);
}
// over the words. A death waits for the first page that has room for it, and stays with that page
function momentStrip(s, page) {
  const m = momentHere(s); if (!m || m.k !== "death" && page === "season") return ""; if (m.q) { const id = m.k + (m.f || m.id || "") + m.n, at = V.strip || {}; if (at.id === id && (at.page !== page || at.t !== s.turn)) return ""; V.strip = { id, page, t: s.turn }; }
  const x = BL.momentText(s, m); return `<div class="mstrip">${momentPic(s, m, x, 390, 138)}${page === "season" ? `<p>${esc(x.t)} is dead. ${esc(x.x)}</p>` : ""}</div>`;
}
/* ---------- the sound of a place: made here, no files. A few seconds and it's gone, so nothing hums under a page you're reading ---------- */
const AMB = {
  key: null, live: [],
  stop(t = 0.5) { const c = SFX.ctx; for (const [n, g] of this.live) try { const now = c.currentTime; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now); g.gain.exponentialRampToValueAtTime(0.0001, now + t); n.stop(now + t + 0.05); } catch (e) {} this.live = []; },
  // a wash of sound: type and pitch of the filter, how loud, how long, and how much it breathes
  air(freq, vol, d, { q = 0.7, type = "lowpass", sway = 0, at = 0 } = {}) {
    const c = SFX.ready(); if (!c) return; const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * 0.96 + (Math.random() * 2 - 1) * 0.2; ch[i] = l; } for (let i = 0; i < 4000; i++) ch[i] = ch[i] * i / 4000 + ch[n - 4000 + i] * (1 - i / 4000);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (sway) for (let i = 1; i <= d; i++) f.frequency.linearRampToValueAtTime(freq * (1 + sway * Math.sin(i * 1.7)), t + i);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 1.2); g.gain.setValueAtTime(vol, t + d - 2.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(SFX.out); s.start(t); s.stop(t + d + 0.1); this.live.push([s, g]);
  },
  hit(f, d, vol, at, type = "sine", to = null) { const c = SFX.ready(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(SFX.out); o.start(t); o.stop(t + d + 0.05); this.live.push([o, g]); },
  bell(f, at, vol = 0.12) { for (const [k, v, d] of [[0.5, 0.5, 3.4], [1, 1, 2.8], [1.19, 0.5, 2], [1.56, 0.32, 1.5], [2, 0.4, 1.1], [2.74, 0.16, 0.7]]) this.hit(f * k, d, vol * v, at); },
  drum(at, vol = 0.2) { this.hit(74, 0.5, vol, at, "sine", 46); },
  hearth(d = 9) { this.air(260, 0.16, d, { sway: 0.25 }); for (let t = 0.4; t < d - 1.5; t += 0.12 + Math.random() * 0.7) this.hit(900 + Math.random() * 2400, 0.03 + Math.random() * 0.03, 0.02 + Math.random() * 0.05, t, "triangle"); },
  wind(d = 9, vol = 0.2) { this.air(520, vol, d, { q: 2.2, type: "bandpass", sway: 0.45 }); },
  rain(d = 9) { this.air(2600, 0.09, d, { q: 0.4, type: "highpass" }); this.air(700, 0.06, d); },
  play: { hearth() { AMB.hearth(); }, wind() { AMB.wind(); }, rain() { AMB.rain(); AMB.wind(9, 0.06); }, sea() { AMB.air(420, 0.24, 11, { sway: 0.7 }); }, drums() { for (const [a, v] of [[0.1, 0.16], [0.55, 0.1], [0.8, 0.1], [1.7, 0.16], [2.15, 0.1], [2.4, 0.1], [3.3, 0.13], [3.75, 0.08], [4, 0.08]]) AMB.drum(a, v); AMB.wind(6, 0.06); },
    "m-lord"() { AMB.wind(8, 0.12); AMB.bell(392, 0.5, 0.07); }, "m-wed"() { [523, 440, 392, 523, 440, 392].forEach((f, i) => AMB.bell(f, 0.2 + i * 0.5, 0.06)); }, "m-crown"() { [196, 196, 196].forEach((f, i) => AMB.bell(f, 0.2 + i * 1.7, 0.13)); }, "m-heir"() { AMB.hearth(8); AMB.bell(262, 0.6, 0.06); }, "m-death"() { AMB.bell(147, 0.4, 0.12); AMB.wind(7, 0.07); }, "m-victory"() { AMB.wind(8, 0.16); AMB.drum(0.6, 0.08); AMB.drum(1.6, 0.05); }, "m-secret"() { AMB.air(120, 0.14, 7); }, "m-broken"() { AMB.bell(330, 1.6, 0.07); AMB.bell(330, 3.4, 0.06); AMB.wind(8, 0.07); } }
};
// what this page sounds like. The Gloam has no sound at all: whatever was playing stops
const ambFor = s => {
  if (!s || V.screen !== "game") return null; const m = document.querySelector("#sheet:not([hidden]) .moment"); if (m) return /m-(\w+)/.exec(m.className)[0]; const p = s.pending; if (p) return p.type === "event" && /^gloam_/.test(p.id) ? "hush" : p.type === "battle" && p.phase === "setup" ? "drums" : null; if (V.sheet === "hearth") return "hearth";
  const g = document.querySelector("#sheet:not([hidden]) [data-stand]"); if (g) { const H = C.HOLDINGS[g.dataset.stand] || C.PLACES[g.dataset.stand] || {}; return BL.gloamActive && BL.gloamActive(s) ? "hush" : H.terrain === "coast" ? "sea" : s.season === 2 ? "rain" : "wind"; } return null;
};
function ambience(s) { const k = ambFor(s); if (k === AMB.key) return; AMB.key = k; if (AMB.live.length) AMB.stop(); if (k && AMB.play[k] && SFX.ready() && !document.hidden) AMB.play[k](); }
