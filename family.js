/* v7.0.0: the family record. Until now a house forgot its own people: at each death the dead children kept a name and a number, the
   widow a name and a house, and the old ruler's brothers and sisters went out of the door and were never heard of again. Now everyone
   born to the house, married into it or taken into it gets one entry, for good. It's written when things happen, and nothing takes
   anybody out of it.
   State: s.fam = { v, next, c, i (chronicle lines read so far, and whose reign that was), on, rank, bl (blades that have come home), p: { f7: entry } }. The game's own people carry their entry's number as .f
   (a child, a brother, a spouse, a ruler in the line), so two counters that both reach 12 can't make two people one.
   entry = { n name, sx, b born, ab (b is worked out from an age, so give or take a year), pa parents, h the house they came from, m marriages [{ w, at, to }],
     t titles [{ at, t }], d died, dead (died, nobody wrote down when), end { how, age, at, rest }, left { how, at, h, back },
     did deeds [{ at, k, t, id, w, x }], st what they were called after, r which ruler, src "live" | "old", look: null (kept empty) }.
   A key that isn't there isn't known. An old save is filled in once, only from what it holds, and never guessed at.
   What the player doesn't know (whose blood, who's guessed, what a child might become) is never copied here at all. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, cap } = X;
const hm = id => C.HOLDINGS[id] ? C.HOLDINGS[id].name.replace(/^the /, "The ") : "", HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, hid = n => Object.keys(C.HOUSES).find(h => C.HOUSES[h].name === n) || null, bare = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady|King|Queen) /, ""), first = n => bare(n).split(" ")[0], esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const KEEP = 8;   // ordinary deeds. The great ones are kept beside these, however many there are

/* ================= the deeds worth a line, and how much each weighs. x: never pushed out ================= */
const num = t => +String(t).replace(/,/g, "");
const DEEDS = [
  ["crown", /^(Crowned .+|.+ gave the crown back\.|Gave the crown back to .+|Was offered the crown of .+, and refused it\.|Took the crown (?:and|from) .+)$/, 100, 1],
  ["found", /^(Became (?:Lord|Lady) of .+ and founded House .+|Founded (?!the ).+, under .+)$/, 100, 1],
  ["blade", (s, t) => { const m = /^(Stole|Forged|Found|Claimed|Beat .+ at first blood for) (.+?)(?:,| from| in the| at |\.)/.exec(t); return m && blades(s).some(b => t.includes(b)) || null; }, 95, 1],
  ["gloam", (s, t) => new RegExp(`^${esc(cap(C.DARK_NAME))} was broken\\.$`).test(t), 100, 1],
  ["high", /^Became High (?:Lord|Lady) of .+$/, 70], ["warden", /^Named (?:Warden of the North|Lord Protector) .+$/, 60], ["succ", /^Won the war of succession\.$/, 60],
  ["house", /^Broke House .+: every keep taken.+$/, 55], ["crusade", /^Broke the Church's crusade\.$/, 55], ["trial", /^Cleared of treason by trial by combat.+$/, 45],
  ["great", /^.+ was finished at .+?(?:, begun by .+)?\.$/, 45], ["raise", /^Rebuilt .+ from the ground up.*$/, 43], ["legend", /^(?:Killed|Beat) .+, (?:a legend of the realm, )?in single combat\.$/, 44], ["siege", /^Broke House .+'s siege of .+\.$/, 34],
  ["peace", /^(?:Ended the war of House .+ without a sword drawn|Ended a war at the fair, over dinner|.+ years of peace\b.*)\.?$/, 40], ["took", /^Took (.+) from House .+\.$/, 26], ["knelt", /^House .+ (?:knelt without a blow struck|bent the knee to your summons)\.$/, 38],
  ["lists", /^Won .+(?:lists|melee|tourney).*\.$/, 24], ["knight", /^Knighted by .+$/, 16]
];
const blades = s => { const out = []; for (const b in C.BLADES || {}) out.push(C.BLADES[b].name); for (const b in (s.crown && s.crown.blades) || {}) if (C.BLADES[b]) out.push(B.bladeName ? B.bladeName(b) : C.BLADES[b].name); return out.filter(Boolean); };
function deed(s, e) {
  const t = e.t; let m = /^Won the battle at (.+): ([\d,]+) against ([\d,]+)\.$/.exec(t);
  if (m) { const us = num(m[2]), them = num(m[3]); if (them < 40 || !us) return null; const b = (s.battles || []).slice().reverse().find(b => b.date === e.d && b.result === "won" && b.start && b.start.them === them); return { k: "battle", p: m[1], w: Math.round(8 + Math.min(34, Math.sqrt(them) / 3) + (them > us ? Math.min(14, them / Math.max(1, us) * 6) : 0)), id: b ? b.id : undefined }; }
  for (const [k, re, w, x] of DEEDS) if (typeof re === "function" ? re(s, t) : re.test(t)) return { k, w, x };
  return null;
}
function addDeed(p, d) {
  const L = p.did || (p.did = []); if (L.some(o => o.t === d.t && (o.at === d.at || d.x))) return;
  if (d.p) { const o = L.find(o => o.p === d.p); if (o && o.w >= d.w) return; if (o) L.splice(L.indexOf(o), 1); }   // one battle a field: the biggest
  L.push(d);
  const O = L.filter(o => !o.x); if (O.length > KEEP) { const out = O.slice().sort((a, b) => a.w - b.w || b.at - a.at)[0]; p.did = L.filter(o => o !== out); }
}

/* ================= entries ================= */
const F0 = s => s.fam || { p: {} }, P = (s, id) => F0(s).p[id] || null, ids = s => Object.keys(F0(s).p);
B.famOf = (s, id) => P(s, id); B.famIds = ids;
function make(s, o, src) { const F = s.fam, id = "f" + F.next++; F.p[id] = Object.assign({ n: "" }, o, { src, look: null }); return id; }
const ruling = s => (s.dyn && s.dyn.rulers) || [];
const wed = (s, a, b, o) => { for (const [x, y] of [[a, b], [b, a]]) { const p = P(s, x); if (!p || !P(s, y)) continue; const L = p.m || (p.m = []), m = L.find(m => m.w === y); if (m) { for (const k in o) if (m[k] == null && o[k] != null) m[k] = o[k]; } else L.push(Object.assign({ w: y }, Object.fromEntries(Object.entries(o || {}).filter(e => e[1] != null)))); } };
const born = (s, id, b, ab) => { const p = P(s, id); if (!p || b == null || (p.b != null && !p.ab)) return; p.b = Math.round(b); if (ab) p.ab = 1; else delete p.ab; };
// (7.0.1) somebody whose day isn't known: the family page and every other page must give one age. day: when in the year they turn (0 as the Spring starts, 1 as it ends)
const aged = (s, id, age, day) => { const p = P(s, id); if (!p || age == null || p.d != null || p.dead || p.b != null && !p.ab || B.famAge(s, id) === age && p.b != null && (p.b - day) % 4 === 0) return; const t = s.turn - day; p.b = t - ((t % 4) + 4) % 4 + day - age * 4; p.ab = 1; };
const kin = (s, name, pa) => ids(s).filter(id => P(s, id).n === name && (P(s, id).pa || []).includes(pa));
// how many brothers' and sisters' reigns back the parent of ruler i is
const parentIx = (R, i) => { while (i > 0 && R[i].sib) i--; return i - 1; };

/* ================= what the people themselves say (called whenever something may have changed; does nothing twice) ================= */
function sync(s) {
  const D = s.dyn; if (!D || !D.rulers || !D.rulers.length || !s.hero) return; const F = s.fam || (s.fam = { v: 1, next: 1, c: 0, i: 0, p: {} }), live = !!F.on || s.turn === 0, src = live ? "live" : "old", T = live ? s.turn : undefined, R = D.rulers, last = R.length - 1;
  R.forEach((r, i) => {   // the line
    if (!r.f || !P(s, r.f)) { const pi = parentIx(R, i); r.f = make(s, { n: r.name, sx: r.sex, ...(pi >= 0 ? { pa: [R[pi].f] } : {}) }, src); }
    const p = P(s, r.f); if (p.r == null) p.r = i; if (i && p.left && p.left.back == null) p.left.back = r.from; if (i === last) { s.hero.f = r.f; if (!s.dead || r.to == null) { if (s.hero.born != null) born(s, r.f, s.hero.born); else aged(s, r.f, s.hero.age, 0); } }
    else if (p.b == null && r.age != null && r.to != null) born(s, r.f, r.to - r.age * 4, 1);
    if (i < last && !p.t && r.peak && !/^Nobody/.test(r.peak)) p.t = [{ t: r.peak }];
    if (r.title && !p.st) p.st = r.title;
    if (r.to != null && r.died && r.died !== "Stepped down" && !p.end) { p.d = r.to; p.end = { how: r.died, age: r.age, ...(live && r.to === s.turn ? lies(s, i, r.died) : {}) }; close(s, r.f); }
    if (r.died === "Stepped down" && p.down == null) p.down = r.to;
  });
  const me = R[last].f, prev = parentIx(R, last), par = prev >= 0 ? R[prev].f : null;
  const other = (k, pa) => { if (!k.other || !pa) return null; const m = (P(s, pa).m || []).find(m => P(s, m.w).n === k.other); if (m) return m.w; const id = make(s, { n: k.other }, "old"); wed(s, pa, id, {}); return id; };   // named beside the child, and nowhere else
  const spouse = (p, to, o) => { if (!p || !p.name) return; if (!p.f || !P(s, p.f)) { const was = (P(s, to).m || []).find(m => P(s, m.w).n === p.name && (p.since == null || m.at == null || m.at === p.since)); p.f = was ? was.w : make(s, { n: p.name, sx: p.sex }, src); } const q = P(s, p.f); if (!q.sx && p.sex) q.sx = p.sex; if (!p.dead) aged(s, p.f, p.age, 1); if (p.house && !q.h) q.h = p.house; wed(s, to, p.f, Object.assign({ at: p.since }, o)); if (p.dead && q.d == null && !q.dead) { if (live) q.d = s.turn; else q.dead = 1; close(s, p.f); } };
  // spouses first: a child's other parent is found among them
  if (s.intr && s.intr.spouse) spouse(s.intr.spouse, me);
  for (const w of D.widowed || []) { const i = Math.max(0, R.findIndex(r => r.to == null || w.died < r.to || r === R[last])), to = R[i].f; if (!w.f) { const was = (P(s, to).m || []).find(m => P(s, m.w).n === w.name); w.f = was ? was.w : make(s, { n: w.name }, src); wed(s, to, w.f, {}); if (w.house) P(s, w.f).h = w.house; } const q = P(s, w.f); if (q && (q.d == null || q.dead)) { q.d = w.died; delete q.dead; close(s, w.f); } }
  if (D.dowager && last > 0) { const dw = D.dowager, to = R[last - 1].f; if (!dw.f || !P(s, dw.f)) { const was = (P(s, to).m || []).find(m => P(s, m.w).n === dw.name); dw.f = was ? was.w : make(s, { n: dw.name }, src); } wed(s, to, dw.f, {}); if (dw.house && !P(s, dw.f).h) P(s, dw.f).h = dw.house; }
  const child = (k, pa) => {
    if (!k.f || !P(s, k.f)) { const was = pa ? kin(s, k.name, pa).find(id => P(s, id).b == null || P(s, id).ab || P(s, id).b === k.born) : null; k.f = was || make(s, { n: k.name, sx: k.sex, ...(pa ? { pa: [pa] } : {}) }, src); }
    const p = P(s, k.f), o = other(k, pa); p.n = k.name; if (!p.sx) p.sx = k.sex; if (o && !(p.pa || []).includes(o)) (p.pa = p.pa || []).push(o); born(s, k.f, k.born);
    if (k.exiled) { if (!p.left || p.left.how !== "exile") p.left = { how: "exile", at: T }; } else if (!k.alive && p.d == null && !p.dead) { if (k.died != null) p.d = k.died; else if (live) p.d = s.turn; else p.dead = 1; close(s, k.f); }
    if (k.out && k.alive) { const h = k.cloth ? "church" : "wed"; if (!p.left || p.left.how !== h) p.left = { how: h, at: k.cloth || (k.married && k.married.since), h: k.wedHouse || undefined }; if (k.married && !k.cloth && !(p.m || []).some(m => P(s, m.w).n === k.married.name)) wed(s, k.f, make(s, { n: k.married.name, ...(k.married.house ? { h: k.married.house } : {}) }, src), { at: k.married.since }); }
    if (k.spouse) spouse(k.spouse, k.f);
    const t = k.landed && C.HOLDINGS[k.landed] ? `${k.sex === "f" ? "Lady" : "Lord"} of ${hm(k.landed)}` : "", K = k.knighted ? (k.sex === "f" ? "Dame" : "Ser") : ""; for (const x of [t, K]) if (x && !(p.t || []).some(o => o.t === x)) (p.t = p.t || []).push(live ? { at: s.turn, t: x } : { t: x });
  };
  for (const k of D.kids || []) child(k, me); for (const k of D.sibs || []) child(k, par);
  for (const x of D.dead || []) if (!x.f) { const i = R.findIndex(r => r.gen === x.gen), pa = i >= 0 ? R[i].f : null, was = pa ? kin(s, x.name, pa)[0] : null; x.f = was || make(s, { n: x.name, dead: 1, ...(pa ? { pa: [pa] } : {}) }, src); }
  for (const e of [D.elder].concat(D.olders || [])) if (e) { if (!e.f) { const r = R.slice(0, -1).find(r => r.died === "Stepped down" && r.name === e.name && r.to === e.since) || R.slice(0, -1).find(r => r.died === "Stepped down" && r.name === e.name && r.title === e.title); if (r) e.f = r.f; } const p = e.f && P(s, e.f); if (p && e.dead && p.d == null && !p.dead) { if (live) p.d = s.turn; else p.dead = 1; p.end = Object.assign(p.end || {}, { age: e.age }); } }
  if (s.dead) { const p = P(s, me); if (!p.end) { p.d = B.chapTurnOf(s, { d: s.dead.date }); p.end = { how: s.dead.cause, age: s.dead.age, ...(live ? lies(s, last, s.dead.cause) : {}) }; close(s, me); } }
  if (s.bk && s.bk.list) for (const a of s.bk.list) if (a.by) { if (!a.f) { const r = R.slice().reverse().find(r => r.name === a.by && (r.from || 0) <= a.at); if (r) a.f = r.f; } const p = a.f && P(s, a.f); if (p && a.pub && p.did) for (const d of p.did) if (d.t === a.t) d.t = a.pub; }   // the clerk's kinder words are what the family page says too; the true ones are in the house book
  read(s, live);
  if (F.rank !== s.title + ":" + me && s.title >= 1) { const p = P(s, me), n = B.titleName(s), L = p.t || (p.t = []), x = L[L.length - 1]; if (!x || rk(x.t) !== rk(n)) L.push(live ? { at: s.turn, t: n } : { t: n }); } F.rank = s.title + ":" + me;
  if (s.crown && s.crown.blades) { F.bl = F.bl || {}; for (const b in s.crown.blades) if (!F.bl[b] && C.BLADES[b] && s.crown.blades[b].at === "you") { F.bl[b] = me; const n = B.bladeName ? B.bladeName(b) : C.BLADES[b].name, p = P(s, me); if (live && !(p.did || []).some(d => d.k === "blade" && d.t.includes(n))) addDeed(p, { at: s.turn, k: "blade", t: `${n} came to the house.`, w: 95, x: 1, id: b }); } }
  F.on = 1;
}
const rk = t => /^(King|Queen)/.test(t) ? 6 : /^High /.test(t) ? 5 : /^(Lord|Lady)/.test(t) ? 4 : t;
const close = (s, id) => { const p = P(s, id); for (const m of p.m || []) if (m.to == null && p.d != null) { m.to = p.d; const o = (P(s, m.w).m || []).find(o => o.w === id); if (o && o.to == null) o.to = p.d; } };
// where a ruler died and was laid. Only said when the game is there to see it
function lies(s, i, how) { const out = {}, seat = B.seatOf && B.seatOf(s), b = (s.battles || []).at(-1), H = s.realm ? Object.keys(s.realm.hold).find(id => { const h = s.realm.hold[id]; return h.liege === "you" && h.work && h.work.k === "tombs" && h.work.done; }) : null;
  if (/old age|fever|sleep|cough|bed/i.test(how)) { if (seat) out.at = seat; } else if (b && b.date === B.date(s) && C.PLACES[b.place]) out.at = b.place; const r = H || seat; if (r) out.rest = r; return out; }

/* ================= what the Chronicle says plainly ================= */
function read(s, live) {
  const F = s.fam, R = ruling(s), L = s.chronicle || []; let i = Math.min(F.i || 0, R.length - 1); const n0 = Math.min(F.c, L.length);
  for (let n = n0; n < L.length; n++) {
    const e = L[n]; if (!e || typeof e.t !== "string") continue; let m;
    if ((m = /^(.+) became head of House .+\.$/.exec(e.t)) && R[i + 1] && R[i + 1].name === m[1]) { i++; continue; }
    const at = B.chapTurnOf(s, e), me = R[i].f, pi = parentIx(R, i), par = pi >= 0 ? R[pi].f : null, near = name => [me, par].filter(Boolean).reduce((a, pa) => a.concat(kin(s, name, pa)), []);
    if ((m = /^Born to (.+?) and ([^:]+): (?:twins: )?(.+)\.$/.exec(e.t))) {   // a child, and both its parents, by name
      if (first(m[1]) !== first(P(s, me).n)) continue; const names = m[3].split(" and "), here = ids(s).filter(id => (P(s, id).pa || []).includes(me) && P(s, id).b === at);
      for (const nm of names) { let id = here.find(id => P(s, id).n === nm) || kin(s, nm, me).find(id => P(s, id).b == null || P(s, id).ab); if (!id) { if (here.length >= names.length) continue; id = make(s, { n: nm, pa: [me] }, "old"); } born(s, id, at); const p = P(s, id), o = (P(s, me).m || []).find(o => P(s, o.w).n === m[2]); if (p.pa.length < 2) { if (o) p.pa.push(o.w); else { const w = make(s, { n: m[2] }, "old"); wed(s, me, w, {}); p.pa.push(w); } } }
      continue; }
    if ((m = /^Married ([^,]+?)(?: of House (\w+))?\.$/.exec(e.t)) && !/ to /.test(m[1])) { const o = (P(s, me).m || []).find(o => P(s, o.w).n === m[1]); const w = o ? o.w : make(s, { n: m[1] }, "old"); wed(s, me, w, { at }); if (m[2] && hid(m[2]) && !P(s, w).h) P(s, w).h = hid(m[2]); continue; }
    if ((m = /^(\S+) married ([^,]+?)(?: of House (\w+))?\.$/.exec(e.t))) { const k = near(m[1]).find(id => P(s, id).d == null); if (k) { const o = (P(s, k).m || []).find(o => P(s, o.w).n === m[2]); const w = o ? o.w : make(s, { n: m[2] }, "old"); wed(s, k, w, { at }); if (m[3] && hid(m[3]) && !P(s, w).h) P(s, w).h = hid(m[3]); } continue; }
    if ((m = /^(\S+?),? (?:(died of a fever), aged (\d+)|(died a hostage of House \w+)|(was killed by House \w+)|your heir, (was murdered by an assassin of House \w+))\.$/.exec(e.t))) { const k = near(m[1]).find(id => !P(s, id).end && (P(s, id).d == null || P(s, id).d === at)); if (k) { const p = P(s, k), how = cap(m[2] || m[4] || m[5] || m[6]); p.d = at; delete p.dead; p.end = { how }; if (m[3] != null) p.end.age = +m[3]; close(s, k); } continue; }
    if ((m = /^(.+) (the .+?) died in the hall, aged (\d+)\.$/.exec(e.t))) { const r = R.find(r => r.died === "Stepped down" && r.name === m[1] && r.title === m[2]), p = r && P(s, r.f); if (p) { p.d = at; delete p.dead; p.end = { how: "Died in the hall", age: +m[3] }; close(s, r.f); } continue; }
    if ((m = /^(\S.*) died\.$/.exec(e.t))) { const o = (P(s, me).m || []).find(o => P(s, o.w).n === m[1] && P(s, o.w).d == null); if (o) { P(s, o.w).d = at; delete P(s, o.w).dead; close(s, o.w); } continue; }
    if ((m = /^(\S+) (won (?:the |a )?.+|beat you in the yard, before the household)\.$/.exec(e.t)) && near(m[1]).length === 1) { addDeed(P(s, near(m[1])[0]), { at, k: /yard/.test(m[2]) ? "yard" : "lists", t: e.t, w: 24 }); continue; }
    const d = deed(s, e); if (d) { const o = { at, k: d.k, t: e.t, w: d.w }; if (d.id != null) o.id = d.id; if (d.p) o.p = d.p; if (d.x) o.x = 1; addDeed(P(s, me), o); if (/^(found|high|crown)$/.test(d.k)) title(s, me, e.t, at); }
  }
  F.c = L.length; F.i = i;
}
// an old reign's titles, dated by the line that gave them
const title = (s, id, t, at) => { const p = P(s, id), m = /^Became ((?:High )?(?:Lord|Lady) of [^,.]+?)(?: and founded|,|\.)/.exec(t) || /^Crowned (King|Queen) of Thalmere/.exec(t); if (!m) return; const L = p.t || (p.t = []), o = L.find(o => o.t === m[1] || o.at == null && (m[1].startsWith(o.t) || o.t.startsWith(m[1]))); if (o) { if (m[1].length > o.t.length) o.t = m[1]; if (o.at == null) o.at = at; } else L.push({ at, t: m[1] }); L.sort((a, b) => (a.at ?? 1e9) - (b.at ?? 1e9)); };

/* ================= one page about one life: what the family can read, and nothing else ================= */
const NR = "Not recorded", yr = t => t == null ? null : Math.floor(t / 4) + 1;
B.famYear = yr;
B.famAge = (s, id, at) => { const p = P(s, id); if (!p) return null; if (p.end && p.end.age != null && (at == null || at === p.d)) return p.end.age; const t = at ?? p.d ?? (p.dead ? null : s.turn); return p.b == null || t == null ? null : Math.max(0, Math.floor((t - p.b) / 4)); };
B.famKids = (s, id) => ids(s).filter(k => (P(s, k).pa || []).includes(id)).sort((a, b) => (P(s, a).b ?? 1e9) - (P(s, b).b ?? 1e9) || +a.slice(1) - +b.slice(1));
const AGE = 90;   // nobody wrote it down, but nobody lives to that
// the battles they were in charge for. Those from before the record are placed by their date, and left out when two reigns share it
B.famBattles = (s, id) => (s.battles || []).filter(b => { if (b.f) return b.f === id; const at = B.chapTurnOf(s, { d: b.date }), R = ruling(s).filter(r => (r.from || 0) <= at && (r.to == null || r.to >= at)); return R.length === 1 && R[0].f === id; });
B.famDead = (s, id) => { const p = P(s, id); return !!(p && (p.d != null || p.dead || p.b != null && s.turn - p.b > AGE * 4 && !(s.hero.f === id && !s.dead) && !(s.dyn.elder && s.dyn.elder.f === id && !s.dyn.elder.dead))); };
B.famRow = (s, id) => { const p = P(s, id); return p ? { id, name: p.n, st: p.st || "", sx: p.sx, dead: B.famDead(s, id), ruled: p.r != null, now: s.hero.f === id && !s.dead, left: p.left && p.left.back == null ? p.left.how : "", years: `${p.b == null ? "?" : p.b < 0 ? "" : (p.ab ? "about " : "") + yr(p.b)}${p.d != null ? "–" + yr(p.d) : B.famDead(s, id) ? "–?" : ""}` } : null; };
// v7.0.0: a ruler of four didn't steal Highwatch. Somebody did it for them
B.famSmall = (s, id, d) => { const a = B.famAge(s, id, d.at); return a != null && a < 14 && !/^(found|high|crown|yard|knight|lists)$/.test(d.k); };
B.famPage = function (s, id) {
  const p = P(s, id); if (!p) return null; const nm = x => P(s, x) ? P(s, x).n : NR, dead = B.famDead(s, id), age = B.famAge(s, id), y = t => t == null ? NR : `year ${yr(t)}`, pl = x => C.HOLDINGS[x] ? hm(x) : C.PLACES[x] ? C.PLACES[x].name : x;
  const facts = [["Born", p.b == null ? NR : p.b < 0 ? "before the first page" : (p.ab ? "about " : "") + y(p.b)], ["Parents", p.pa && p.pa.length ? p.pa.map(nm).join(" and ") : NR]]; for (const m of p.m || []) facts.push(["Married", `${nm(m.w)}${P(s, m.w) && P(s, m.w).h ? ` of House ${HN(P(s, m.w).h)}` : ""}${m.at != null ? `, ${y(m.at)}` : ""}`]);
  for (const t of p.t || []) facts.push([t.at == null ? (p.t.length > 1 ? "At the last" : "Was") : cap(y(t.at)), t.t]); if (p.down != null) facts.push([cap(y(p.down)), "Stepped down"]);
  if (p.left) facts.push([p.left.at == null ? "Left" : cap(y(p.left.at)), { wed: `Married away${p.left.h ? `, to House ${HN(p.left.h)}` : ""}`, exile: "Sent abroad", church: "Went to the Church" }[p.left.how] + (p.left.back != null ? `, and came home in ${y(p.left.back)}` : "")]);
  if (dead) { facts.push(["Died", `${y(p.d)}${age != null ? `, aged ${age}` : ""}`]); facts.push(["How", (p.end && p.end.how || "").replace(/,? at \d+$/, "") || NR]); if (p.end && p.end.at) facts.push(["Where", pl(p.end.at)]); if (p.end && p.end.rest) facts.push(["Rests at", pl(p.end.rest)]); }
  return { id, name: p.n, st: p.st || "", dead, age, facts, did: (p.did || []).slice().sort((a, b) => a.at - b.at).map(d => ({ y: yr(d.at), t: B.famSmall(s, id, d) ? `In ${p.sx === "f" ? "her" : "his"} name: ${/^(The|A|An|House) /.test(d.t) ? d.t : d.t.charAt(0).toLowerCase() + d.t.slice(1)}` : d.t, x: d.x ? 1 : 0, k: d.k, id: d.id })), kids: B.famKids(s, id), pa: (p.pa || []).slice(), m: (p.m || []).map(m => m.w), old: p.src === "old" };
};

/* ================= when it's written ================= */
B.famSync = s => { if (!s || !s.hero || !s.dyn) return; try { sync(s); } catch (e) { if (typeof console !== "undefined") console.error("Family record:", e); } };
// whose the secret was first, for saves from before anyone wrote it down
const pact = s => { if (!s.origin || s.originBy) return; const R = ruling(s); if (R.length === 1) { s.originBy = { i: 0, n: R[0].name }; return; } let i = 0, by = null; for (const e of s.chronicle || []) { if (!e || typeof e.t !== "string") continue; const m = /^(.+) became head of House .+\.$/.exec(e.t); if (m && R[i + 1] && R[i + 1].name === m[1]) i++; else if (/^Found the .+: .+ came into (his|her) life\.$/.test(e.t)) by = i; } if (by != null) s.originBy = { i: by, n: R[by].name }; };
const wrap = (o, k, before) => { const f = o[k]; if (f) o[k] = function (s) { if (before) B.famSync(s); const r = f.apply(this, arguments); B.famSync(s); return r; }; };
const _mg = B.migrate; B.migrate = function (s) { const r = _mg ? _mg.apply(this, arguments) : undefined; if (s.dyn && s.hero) { pact(s); B.famSync(s); } return r; };
const _sz = B.serialize; B.serialize = function (s) { B.famSync(s); return _sz.apply(this, arguments); };   // whatever is saved has its record up to date (a hundredth of a millisecond, and no dice)
const _ng = B.newGame; B.newGame = function () { const s = _ng.apply(this, arguments); B.famSync(s); return s; };
for (const k of ["onDeath", "stepDown"]) wrap(B, k, 1); for (const k of ["choose", "marry", "wedKid", "addChild", "nameChild", "peaceMarry", "endTurn"]) wrap(B, k);
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
