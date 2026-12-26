/* v7.10.0 (Renzio, 26 Dec 2026: "I'm married to a daughter of House Talbrook and I want that to lead somewhere"): a claim by blood.
   Whoever marries you or yours out of a great house stays on that house's own family tree (W.fam), under the role "away": they live with you, so nobody at home
   counts on them for a bride, a hostage or a head, but they keep their place in the line, and it goes to their children after them.
   The line is the game's own (BL.nextKin in lore.js), written out in full by BL.houseLine. Nothing here makes up a relative who should have been there before:
   an old marriage is put where its own words say ("Lady Beatrix Aurel's niece"), and no further.
   fam entry, all optional: uid (one person, one number), f (their entry in s.fam), ours (they came to us), far (a branch nobody has drawn: niece, cousin), of + kw
     (whose niece), ceded (gave up their place: gold | office | secret | word | struck), ask {k, c} (what they'd want for it), as {traits, skill, bond} (who they are, once
     anybody has met them), guard (you're their guardian since), slain.
   s.claim = { h: { house: { n (deaths that helped you), sh (of them, by shadow), at, proof, clear, told } }, due { h, ... } (a seat waiting for your answer), got [], riv [], she (claimtales.js) } */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, pick, ri, cap, gain } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const HD = id => C.HOLDINGS[id], hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : "", HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him", first = n => B.bareName(n).split(" ")[0];
const news = (s, t) => B.news && B.news(s, t), hist = (s, h, t) => B.houseHist && B.houseHist(s, h, t), age = (s, p) => B.ageNow(s, p.born);
const hash = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ h >>> 13) >>> 0; };
const W = (s, h) => s.realm && s.realm.houses[h], fam = (s, h) => (W(s, h) || {}).fam || [], Z = s => s.claim || (s.claim = { h: {}, got: [], riv: [] }), Z0 = s => s.claim || { h: {}, got: [], riv: [] };
const titled = p => /^(Lord|Lady|King|Queen|Prince|Princess) /.test(p.name) ? p.name : `${p.sex === "f" ? "Lady" : "Lord"} ${p.name}`;
const great = (s, h) => !!(C.HOUSES[h] && !C.HOUSES[h].crown && W(s, h) && !B.crownHouse(s, h));
B.CLAIM_CHILD = 0.6;   // a new head of theirs has a child already, this often, when nobody but yours is left to follow
root.BLCLAIM = 1; B._claim = { Z, Z0, W, fam, titled, first, he, his, him, hash, HN, hm, great, hist, news, age, ev };

/* ================= whose they are now ================= */
// everybody of yours who was born in a great house: who: spouse | parent | kid | sib (whose husband or wife)
function holders(s) {
  const D = s.dyn || {}, I = s.intr || {}, L = [], put = (p, who, k) => { if (p && typeof p === "object" && p.name && p.house && !p.royal && C.HOUSES[p.house] && !C.HOUSES[p.house].crown) L.push({ p, who, k, h: p.house }); };
  put(I.spouse, "spouse"); for (const k of D.kids || []) if (k.alive && !k.out) put(k.spouse, "kid", k); for (const k of D.sibs || []) if (k.alive && !k.out) put(k.spouse, "sib", k); return L;
}
const parentId = p => p.id == null ? undefined : p.id;
function nextId(s, h) { const w = W(s, h); return w.kinSeq = Math.max(w.kinSeq || 0, ...w.fam.map(p => Number(p.id) || 0)) + 1; }
/* An old marriage: exactly where its own words put it. "Lord Orm Skarde's youngest daughter" is his child if he's still on the page, and otherwise a branch of
   the family nobody has drawn; a niece is always that. Name, age and everything else are theirs already */
function place(s, h, p) {
  const F = fam(s, h), m = /^(?:Lord |Lady |King |Queen )?(.+?)'s (?:.* )?(daughter|son|niece|nephew|sister|brother|cousin|kin)\b/.exec(p.rel || ""), of = m && F.find(q => B.bareName(q.name) === m[1]), kw = m && m[2], hd = F.find(q => q.role === "head" && !q.dead);
  const e = { name: p.name, sex: p.sex, born: B.bornIn(s, p.age || 25), role: "away", die: 999 };
  if (/daughter|son/.test(kw || "") && of && of.id != null) e.parent = of.id;
  else if (/daughter|son/.test(kw || "") && of && of === hd && F.every(q => q.id == null || q === hd)) { /* his child, on a page that never numbered anybody */ }
  else if (/sister|brother/.test(kw || "") && of && of.parent != null) e.parent = of.parent; else e.far = 1;
  if (m) { e.of = p.rel.split("'s ")[0]; e.kw = kw; }
  e.id = nextId(s, h); F.push(e); return e;
}
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;
/* one person, one record of each: whoever married in is on their own house's page, with the same number. Safe to run at any time */
B.claimSync = function (s) {
  if (!s || !s.realm || !s.hero || !s.realm.houses) return; const H = holders(s), D = s.dyn || {};
  for (const x of H) { const F = fam(s, x.h); if (!F.length) continue; const p = x.p;
    let e = p.uid != null && F.find(q => q.uid === p.uid) || F.find(q => !q.dead && B.bareName(q.name) === B.bareName(p.name) && (p.age == null || near(age(s, q), p.age)));
    if (p.dead) { if (e && !e.dead) { e.dead = 1; e.ours = 1; if (p.f) e.f = p.f; hist(s, x.h, `${e.name} died, far from home.`); } continue; }
    if (!e) e = place(s, x.h, p); if (e.uid !== p.uid || p.uid == null) B.link(s, e, p); e.ours = 1; if (p.f) e.f = p.f; if (e.dead) { delete e.dead; delete e.fate; }   // (she's at your table: whatever else was written there is wrong)
    if (p.gone) { if (e.role === "away") e.role = "child"; } else if (e.role !== "head") { if (e.role !== "away") e.was = e.role; e.role = "away"; }
    if (p.age != null && age(s, e) !== p.age) e.born = B.bornIn(s, p.age); }
  const at = new Set(H.filter(x => !x.p.dead).map(x => x.p.uid));
  for (const h in C.HOUSES) for (const e of fam(s, h)) if (e.ours && e.role === "away" && !e.dead && !at.has(e.uid)) {
    const dw = D.dowager && !D.dowager.dead && (D.dowager.f != null ? D.dowager.f === e.f : D.dowager.name === e.name);
    if (dw) { if (e.die === 999) e.die = Math.max(age(s, e) + 2, 60 + hash(e.name + "|" + e.born) % 25); } else { e.dead = 1; hist(s, h, `${e.name} died, far from home.`); } }
};

/* ================= the line ================= */
const NODE = /^(child|heir|away)$/, order = (a, b) => (a.far || 0) - (b.far || 0) || (a.sex === "f") - (b.sex === "f") || a.born - b.born;
// who of your own house somebody on the family tree is today
function mine(s, f) { const D = s.dyn || {}; if (s.hero && s.hero.f === f) return { who: "you", p: s.hero, age: s.hero.age }; for (const k of D.kids || []) if (k.f === f && k.alive) return { who: "child", k, p: k, age: B.kidAge(s, k) }; for (const k of D.sibs || []) if (k.f === f && k.alive) return { who: "sibling", k, p: k, age: B.kidAge(s, k) }; return null; }
// (what she'd have had goes to her children, the game's way: sons by age, then daughters)
function blood(s, f, out, seen, by) {
  if (!f || !B.famIds || !s.fam) return; const L = B.famIds(s).filter(id => (B.famOf(s, id).pa || []).includes(f)).map(id => ({ id, q: B.famOf(s, id) })).sort((a, b) => (a.q.sx === "f") - (b.q.sx === "f") || (a.q.b || 0) - (b.q.b || 0));
  for (const { id, q } of L) { if (seen.has(id)) continue; seen.add(id); const m = mine(s, id); if (m && !(m.k && (m.k.out || m.k.exiled))) out.push({ name: m.p.name, sex: m.p.sex, age: m.age, ours: 1, who: m.who, k: m.k, f: id, by }); if (!q.left) blood(s, id, out, seen, by); }
}
/* Everybody with a place in the line, next first: { p (their entry), name, sex, age, ours, who, k, f, by (through whom) }. `head` for the day a head dies */
B.houseLine = function (s, h, head) {
  const F = fam(s, h), hd = head || F.find(p => p.role === "head" && !p.dead), out = [], seen = new Set(), bs = new Set(), H = holders(s), D = s.dyn || {};
  const kids = id => F.filter(p => NODE.test(p.role) && p.parent === id && !seen.has(p) && p !== hd).sort(order);
  const put = p => { if (seen.has(p)) return; seen.add(p); if (p.ceded) return; const ok = !p.dead && !(p.fate && p.fate !== "free" && p.fate !== "ward" && p.fate !== "hostage");
    if (ok) { const x = p.ours && p.role === "away" ? H.find(x => x.p.uid === p.uid) : null; out.push({ p, name: p.name, sex: p.sex, age: age(s, p), ours: p.ours && p.role === "away" ? 1 : 0, who: x ? x.who : p.ours && p.role === "away" ? "parent" : "", k: x && x.k, f: p.f }); }
    if (p.ours) blood(s, p.f, out, bs, p); if (p.id != null) for (const c of kids(p.id)) put(c); };
  const named = F.find(p => p.role === "heir" && !p.dead && p !== hd); if (named) put(named); const up = new Set();
  for (let p = hd; p && p.id != null && !up.has(p); p = p.parent == null ? null : F.find(x => x.id === p.parent)) { up.add(p); for (const c of kids(p.id)) put(c); }
  for (const c of kids(undefined)) put(c); return out;
};
const can = (s, h) => great(s, h) && (B.houseStand(s, h) === "free" || B.houseStand(s, h) === "sworn");
// your place in it: { i (0 is next), x (who), line }, or null
B.claimIn = function (s, h) { if (!s.realm || !can(s, h) || !fam(s, h).some(p => p.ours && !p.ceded)) return null; const line = B.houseLine(s, h), i = line.findIndex(x => x.ours); return i < 0 ? null : { h, i, x: line[i], line }; };
B.claims = s => !s.realm ? [] : Object.keys(C.HOUSES).map(h => B.claimIn(s, h)).filter(Boolean).sort((a, b) => a.i - b.i);
const NTH = ["next", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"], sp = p => p.sex === "f" ? "wife" : "husband";
B.linePlace = i => i === 0 ? "next in line" : `${NTH[i] || `${i + 1}th`} in line`;
B.lineWho = (s, x) => x.who === "you" ? "you" : x.who === "spouse" ? `your ${sp(x)}` : x.who === "parent" ? `your ${x.sex === "f" ? "mother" : "father"}` : x.who === "kid" ? `your ${x.k.sex === "f" ? "daughter" : "son"}'s ${sp(x)}` : x.who === "sib" ? `your ${x.k.sex === "f" ? "sister" : "brother"}'s ${sp(x)}` : x.who === "child" ? `your ${x.sex === "f" ? "daughter" : "son"}` : x.who === "sibling" ? `your ${x.sex === "f" ? "sister" : "brother"}` : "";
B.claimSay = function (s, h) { const c = B.claimIn(s, h); return !c ? "" : c.x.who === "you" ? `You're ${B.linePlace(c.i)}, through ${c.x.by.name}.` : `${cap(B.lineWho(s, c.x))} is ${B.linePlace(c.i)}.`; };
// what somebody is to the head today, in words
B.houseRel = (s, h, p) => { const hd = B.houseHeadP(s, h); if (p.far) return p.of && hd && B.bareName(p.of) === B.bareName(hd.name) ? p.kw : "cousin"; return B.greatRel(fam(s, h), hd, p); };
B.relWords = (s, h, p) => { const hd = B.houseHeadP(s, h); return hd ? `${titled(hd)}'s ${B.houseRel(s, h, p)}` : `of House ${HN(h)}`; };

/* ================= real sons and daughters =================
   who they'd offer. The closer to the seat, the more they want: a better opinion, a bigger name, more gold. An heir, one year in five and never cheaply */
const FAR = { op: 0, ren: 0, x: 0 }, NEAR = { op: 15, ren: 40, x: 1 }, HEIR = { op: 40, ren: 150, x: 4 };
const want = p => p.role === "heir" ? HEIR : p.far ? FAR : NEAR;
B.kinPrice = (s, h, p) => want(p).x ? Math.max(want(p).x * 300, Math.round(B.houseIncome(s, h) * want(p).x / 50) * 50) : 0;
const base = s => Math.max(0, B.matchNeed(s));
B.kinWants = function (s, h, p) { const w = want(p), op = w.op ? Math.min(75, base(s) + w.op) : 0, ren = w.ren, o = W(s, h).op, why = []; if (w.op && o < op) why.push(`opinion ${Math.round(o)} (${op})`); if (s.renown < ren) why.push(`renown ${Math.floor(s.renown)} (${ren})`); return { op, ren, ok: !why.length, why: why.length ? `Too close to the seat for that. They'd want ${why.join(", ")}` : "" }; };
const loose = (s, h, sex) => { const out = B.kinAway(s); return fam(s, h).filter(p => !p.dead && /^(child|heir)$/.test(p.role) && p.sex === sex && !p.wed && !p.kept && !p.ours && !p.promised && !p.withYou && !p.king && !(p.fate && p.fate !== "free") && !B.atTable(s, p) && !out(p)); };
// somebody of theirs nobody had introduced you to: a niece, a cousin. On their page from now on, and last in the line
function branch(s, h, sex, a) {
  const F = fam(s, h), hd = B.houseHeadP(s, h), gap = hd ? age(s, hd) - a : 30, p = { name: B.unlike(s, `${pick(s, C.NAMES[sex])} ${HN(h)}`, sex), sex, born: B.bornIn(s, a), role: "child", die: ri(s, 58, 82), far: 1, id: nextId(s, h) };
  if (hd) { p.of = titled(hd); p.kw = gap >= 14 ? (sex === "f" ? "niece" : "nephew") : "cousin"; } F.push(p); return p;
}
B.kinNature = function (s, h, p) { if (!p.as) { const m = X.newMatch(s, h, { sex: p.sex, name: p.name }); p.as = { traits: m.traits, skill: m.skill, bond: m.bond }; } return p.as; };
// one a house, a year. lo..hi: the ages that would do
function offer(s, h, sex, lo, hi) {
  const L = loose(s, h, sex).filter(p => age(s, p) >= Math.max(C.WED_AGE, lo) && age(s, p) <= hi), rare = hash(`${h}|${s.year}|heir`) % 5 === 0;
  const near = L.filter(p => !p.far && (p.role !== "heir" || rare) && B.kinWants(s, h, p).ok).sort((a, b) => (b.role === "heir") - (a.role === "heir") || a.born - b.born)[0]; if (near) return near;
  const far = L.filter(p => p.far).sort((a, b) => b.born - a.born)[0]; if (far) return far;
  return fam(s, h).filter(p => !p.dead && p.far && !p.ours).length < 3 ? branch(s, h, sex, clamp(ri(s, Math.max(C.WED_AGE, lo), Math.max(C.WED_AGE, Math.min(hi, 30))), C.WED_AGE, 60)) : L[0] || null;
}
B.realMatch = function (s, h) {
  const sex = s.hero.sex === "f" ? "m" : "f", p = offer(s, h, sex, 18, Math.max(30, Math.min(48, s.hero.age + 6))); if (!p) return null; const as = B.kinNature(s, h, p);
  return X.newMatch(s, h, { name: p.name, sex, age: age(s, p), traits: as.traits.slice(), skill: as.skill, bond: as.bond, rel: B.relWords(s, h, p), uid: B.uid(p) });
};
B.realKid = function (s, h, k, any) { const sex = k.sex === "f" ? "m" : "f", a = B.kidAge(s, k); const p = offer(s, h, sex, a - 6, a + 10); return p && { p, o: { house: h, name: p.name, age: age(s, p), traits: [B.kinNature(s, h, p).traits.find(t => C.KID_SPOUSE_TRAITS.includes(t)) || pick(s, C.KID_SPOUSE_TRAITS)], skill: p.as.skill, bond: p.as.bond, rel: B.relWords(s, h, p), uid: B.uid(p) } }; };
// promised as children: a real child of theirs, or one from a branch nobody had mentioned
B.realChild = function (s, h, k, uid) {
  const sex = k.sex === "f" ? "m" : "f", a = B.kidAge(s, k), L = loose(s, h, sex).filter(p => age(s, p) >= 1 && age(s, p) < C.WED_AGE), q = uid != null && L.find(p => p.uid === +uid); if (q) return q;
  return L.filter(p => p.role !== "heir" && Math.abs(age(s, p) - a) <= 7).sort((x, y) => Math.abs(age(s, x) - a) - Math.abs(age(s, y) - a))[0] || branch(s, h, sex, clamp(a + ri(s, -2, 3), 1, 17));
};
// whoever was promised: alive, and old enough to say it themselves
B.promisedOf = (s, b) => fam(s, b.h).find(p => p.uid === b.uid && !p.dead) || null;
B.promiseRipe = function (s, k) { const b = k.betrothed; if (b.uid == null) return true; const p = B.promisedOf(s, b); if (p) return age(s, p) >= C.WED_AGE;
  say(s, `${b.name} of House ${HN(b.h)}, who was promised to ${k.name}, has died. Nobody's to blame, and House ${HN(b.h)} still calls you kin.`); k.betrothed = null; return false; };
const kinOf = (s, m) => m && m.uid != null && C.HOUSES[m.house] ? fam(s, m.house).find(p => p.uid === m.uid) || null : null; B.kinOfMatch = kinOf;
// what somebody close to the seat costs on top, and why not yet
B.closeWants = function (s, m) { const p = kinOf(s, m); if (!p || p.far) return null; const w = B.kinWants(s, m.house, p), line = B.houseLine(s, m.house), i = line.findIndex(x => x.p === p); return { ...w, price: B.kinPrice(s, m.house, p), i, ren2: p.role === "heir" ? 15 : 6 }; };
const _mi = B.matchInfo; B.matchInfo = function (s, m) { const r = _mi.apply(this, arguments), w = r.ok && !m.royal && B.closeWants(s, m); if (!w) return r; return w.ok ? { ...r, price: r.price + w.price } : { ...r, ok: false, why: w.why }; };
const _ki = B.kidMatchInfo; B.kidMatchInfo = function (s, k, m) { const r = _ki.apply(this, arguments), w = r.ok && !m.promise && B.closeWants(s, m); if (!w) return r; return w.ok ? { ...r, cost: r.cost + w.price } : { ...r, ok: false, why: w.why }; };
// married: into your hall (they keep their place in the line), or your child into theirs
function joined(s, m, out, k) { const p = kinOf(s, m); if (!p) return; const close = !p.far, heir = p.role === "heir"; delete p.promised; if (out) { p.wed = "you"; p.mate = { k: k.id, name: k.name }; } else p.wed = "you"; B.claimSync(s); if (close) s.renown += heir ? 15 : 6; return close ? ` +${heir ? 15 : 6} renown: ${he(p)}'s close to the seat.` : ""; }
const _ma = B.marry; B.marry = function (s, mid) { const m = s.intr.matches.find(x => x.id === +mid), r = _ma.apply(this, arguments); return m && s.intr.spouse === m && m.house ? r + (joined(s, m) || "") : r; };
const _fm = B.finishMarriage; B.finishMarriage = function (s, k, m, I) { const r = _fm.apply(this, arguments); return m.house ? r + (joined(s, m, I.way === "out", k) || "") : r; };

/* ================= each season ================= */
const _ld = B.load; B.load = function () { const s = _ld.apply(this, arguments); try { if (s) B.claimSync(s); } catch (e) { /* never breaks a load */ } return s; };
const _rs = B.realmSeason; B.realmSeason = function (s) { if (!s.dead) B.claimSync(s); const r = _rs.apply(this, arguments); if (!s.dead) { B.claimSync(s); B.claimSeason(s); } return r; };
B.claimSeason = function (s) {
  if (!s.realm || !s.hero) return; const D = s.dyn || {};
  for (const h in C.HOUSES) for (const e of fam(s, h)) if (e.ours && e.role === "away" && !e.dead && e.die !== 999 && s.season === 2 && age(s, e) >= e.die && chance(s, 0.5)) {
    e.dead = 1; if (D.dowager && D.dowager.name === e.name) D.dowager.dead = 1; const q = e.f && B.famOf(s, e.f); if (q && q.d == null) { q.d = s.turn; q.end = { how: "Old age", age: age(s, e) }; } hist(s, h, `${e.name} died, far from home.`);
    say(s, `${e.name}, your ${e.sex === "f" ? "mother" : "father"}, died in ${his(e)} sleep, aged ${age(s, e)}.`); chron(s, `${e.name}, who married into the house from House ${HN(h)}, died at ${age(s, e)}.`, true); }
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
