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
const isDow = (D, e) => !!(D.dowager && !D.dowager.dead && (D.dowager.f != null ? D.dowager.f === e.f : D.dowager.name === e.name));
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
  for (const k of (D.kids || []).concat(D.sibs || [])) { const L = k.f && k.landed && s.realm.hold[k.landed] && s.realm.hold[k.landed].lord; if (L && L.kin && B.bareName(L.name).split(" ")[0] === B.bareName(k.name).split(" ")[0] && L.f !== k.f) L.f = k.f; }   // whose arms they fly (B.kidArms)
  const at = new Set(H.filter(x => !x.p.dead).map(x => x.p.uid));
  for (const h in C.HOUSES) for (const e of fam(s, h)) if (e.ours && e.role === "away" && !e.dead && !at.has(e.uid)) {
    const dw = isDow(D, e);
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
  for (const c of kids(undefined)) put(c); for (const c of F.filter(p => NODE.test(p.role) && !seen.has(p) && p !== hd).sort(order)) put(c); return out;   // v8.1.0: a cousin in the seat doesn't rub out the family that had it
};
const can = (s, h) => great(s, h) && (B.houseStand(s, h) === "free" || B.houseStand(s, h) === "sworn");
// your place in it: { i (0 is next), x (who), line }, or null
B.claimIn = function (s, h) { const z = Z0(s).h[h]; if (!s.realm || !can(s, h) || z && (z.got || z.friend || z.struck) || !fam(s, h).some(p => p.ours && !p.ceded)) return null; const line = B.houseLine(s, h), i = line.findIndex(x => x.ours); return i < 0 ? null : { h, i, x: line[i], line }; };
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
  const F = fam(s, h), hd = B.houseHeadP(s, h), gap = hd ? age(s, hd) - a : 30, p = { name: B.unlike(s, `${pick(s, C.NAMES[sex])} ${HN(h)}`, sex), sex, born: B.bornIn(s, a), role: "child", die: ri(s, 58, 82), far: F.some(q => q.ours && !q.ceded && q.far) ? 2 : 1, id: nextId(s, h) };
  if (hd) { p.of = titled(hd); p.kw = gap >= 14 ? (sex === "f" ? "niece" : "nephew") : "cousin"; } F.push(p); return p;
}
B.kinNature = function (s, h, p) { if (!p.as) { const m = X.newMatch(s, h, { sex: p.sex, name: p.name }); p.as = { traits: m.traits, skill: m.skill, bond: m.bond }; } return p.as; };
// one a house, a year. lo..hi: the ages that would do
function offer(s, h, sex, lo, hi) {
  const L = loose(s, h, sex).filter(p => age(s, p) >= Math.max(C.WED_AGE, lo) && age(s, p) <= hi), rare = B.heirOffered ? B.heirOffered(s, h) : hash(`${h}|${s.year}|heir`) % 5 === 0;   // v8.3.0: who you are to them, not one year in five (holds.js)
  const near = L.filter(p => !p.far && (p.role !== "heir" || rare) && B.kinWants(s, h, p).ok).sort((a, b) => (b.role === "heir") - (a.role === "heir") || a.born - b.born)[0]; if (near) return near;
  const far = L.filter(p => p.far).sort((a, b) => b.born - a.born)[0]; if (far) return far;
  return fam(s, h).filter(p => !p.dead && p.far && !p.ours && age(s, p) < 45).length < 3 ? branch(s, h, sex, clamp(ri(s, Math.max(C.WED_AGE, lo), Math.max(C.WED_AGE, Math.min(hi, 30))), C.WED_AGE, 60)) : L.find(p => p.role !== "heir") || null;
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
// v7.10.3: offered to you, then given a chair instead. Nobody can be at the table and at the altar: they were two people afterwards
const sitting = (s, m, r) => { const p = r.ok && m && !m.royal && kinOf(s, m); return p && B.atTable(s, p) ? { ...r, ok: false, why: `${p.sex === "f" ? "She" : "He"} sits on your council. Give the seat to somebody else first.` } : r; };
const _ms = B.matchInfo; B.matchInfo = function (s, m) { return sitting(s, m, _ms.apply(this, arguments)); };
const _ks = B.kidMatchInfo; B.kidMatchInfo = function (s, k, m) { return sitting(s, m, _ks.apply(this, arguments)); };
// married: into your hall (they keep their place in the line), or your child into theirs
function joined(s, m, out, k) { const p = kinOf(s, m); if (!p) return; const close = !p.far, heir = p.role === "heir"; delete p.promised; if (out) { p.wed = "you"; p.mate = { k: k.id, name: k.name }; } else p.wed = "you"; B.claimSync(s); if (close) s.renown += heir ? 15 : 6; return close ? ` +${heir ? 15 : 6} renown: ${he(p)}'s close to the seat.` : ""; }
const _ma = B.marry; B.marry = function (s, mid) { const m = s.intr.matches.find(x => x.id === +mid), r = _ma.apply(this, arguments); return m && s.intr.spouse === m && m.house ? r + (joined(s, m) || "") : r; };
const _fm = B.finishMarriage; B.finishMarriage = function (s, k, m, I) { const r = _fm.apply(this, arguments); return m.house ? r + (joined(s, m, I.way === "out", k) || "") : r; };

/* ================= the ways up =================
   Waiting costs nothing and asks nothing. The other two cost what they cost. Nobody under eighteen can be asked, or harmed */
const rec = (s, h) => { const z = Z(s); return z.h[h] || (z.h[h] = { n: 0, sh: 0, guard: 0, dead: [] }); }, rec0 = (s, h) => Z0(s).h[h] || { n: 0, sh: 0, guard: 0, dead: [] };
B.claimRec = rec0;
// at war, proven, or thinking too little of you: the house goes round your blood as if it weren't there
B.claimShut = (s, h) => { const w = W(s, h), r = rec0(s, h); return !w ? "gone" : w.war ? "You're at war with them" : r.proven ? "They know what you did" : w.op < -20 ? "They think too little of you" : ""; };
B.claimAhead = (s, h) => { const c = B.claimIn(s, h); return c ? c.line.slice(0, c.i) : []; };
const at = (s, h, uid) => fam(s, h).find(p => p.uid === +uid && !p.dead) || null;
// what they'd want, settled the day you first ask and never rolled again. Most would want nothing you have
B.askWould = function (s, h, p) {
  const z = hash(`${p.name}|${p.born}|place`) % 100, warm = p.guard || p.wed === "you" || p.help, odds = p.role === "heir" ? (warm ? 65 : 15) : (warm ? 80 : 35); if (z >= odds) return { k: "no" };
  const seat = s.court && s.title >= 5 && !B.atTable(s, p), k = ["gold", "gold", seat ? "office" : "gold", "secret"][hash(`${p.name}|${p.born}|price`) % 4];
  return { k, c: k === "gold" ? Math.max(1500, Math.round(B.houseIncome(s, h) * (p.role === "heir" ? 24 : 12) / 100) * 100) / (warm ? 2 : 1) : 0 };
};
B.askWhy = function (s, h, p) { const w = B.claimShut(s, h); return w ? w : age(s, p) < C.WED_AGE ? "Not until eighteen" : W(s, h).op < 20 ? `House ${HN(h)}'s opinion ${Math.round(W(s, h).op)} (20)` : rec0(s, h).asked === s.year ? "One of them a year" : ""; };
B.claimAsk = function (s, h, uid) {
  const p = at(s, h, uid); if (!p || p.ask || !B.claimAhead(s, h).some(x => x.p === p)) return ""; const why = B.askWhy(s, h, p); if (why) return why + ".";
  p.ask = { ...B.askWould(s, h, p), at: s.turn }; rec(s, h).asked = s.year; const n = first(p.name); if (p.ask.k !== "no") return askSay(s, h, p);
  W(s, h).op = clamp(W(s, h).op - 3, -100, 100); return [`${n} hears you out to the end, which is more than you'd expected. "No," ${he(p)} says. ${cap(he(p))}'ll have told ${his(p)} family by supper. House ${HN(h)} −3.`, `"I've never wanted it," says ${n}. "I'd still have to be dead." It's said quite kindly. House ${HN(h)} −3.`, `${n} laughs, and then sees you mean it, and stops. House ${HN(h)} −3.`][hash(p.name) % 3];
};
const askSay = (s, h, p) => { const n = first(p.name), k = p.ask.k; return k === "gold" ? `${n} looks out of the window for a while. "${fmt(p.ask.c)}," ${he(p)} says. "In gold, and nobody ever says the word sold."` : k === "office" ? `${n} says ${he(p)}'s tired of being next. ${cap(he(p))}'d like to be something. A chair at your council would do it, for as long as ${he(p)} has it.` : `${n} shuts the door before ${he(p)} answers. "You know something about us," ${he(p)} says. "Stop knowing it. Give me what's written down, and I'll put my name to whatever you like."`; };
B.askSay = askSay;
const chairOpen = s => s.court ? B.seatsFor(s).filter(k => !s.court.seats[k]) : [];
B.askPayWhy = function (s, h, p) { const w = B.claimShut(s, h); if (w) return w; const a = p.ask || {}; return a.k === "gold" ? (s.gold < a.c ? "Not enough gold" : "") : a.k === "office" ? (chairOpen(s).length ? "" : "No empty chair at your council") : a.k === "secret" ? (s.intr && s.intr.secrets[h] ? "" : `You know nothing about House ${HN(h)} worth burning`) : "No"; };
B.chairOpen = chairOpen;
function stepAside(s, h, p, how) { p.ceded = how; if (p.role === "heir") p.role = "child"; if (!fam(s, h).some(q => q.role === "heir" && !q.dead)) B.nameKinHeir(s, h); hist(s, h, `${p.name} gave up ${his(p)} place in the line.`); }
B.claimPay = function (s, h, uid, seat) {
  const p = at(s, h, uid); if (!p || !p.ask || p.ceded) return ""; const why = B.askPayWhy(s, h, p); if (why) return why + "."; const a = p.ask; let t = "";
  if (a.k === "gold") { s.gold -= a.c; t = `${fmt(a.c)} gold leaves in a wine cart. ${p.name} signs, and asks to keep the pen.`; }
  else if (a.k === "secret") { s.intr.secrets[h]--; t = `You give ${p.name} the letter, and ${he(p)} reads it to the end, and puts it in the fire, and signs.`; }
  else { const k = seat && chairOpen(s).includes(seat) ? seat : chairOpen(s)[0], r = B.appoint(s, k, "rel:" + B.uid(p)); if (!B.atTable(s, p)) return r; t = r; }
  stepAside(s, h, p, a.k); chron(s, `${p.name} of House ${HN(h)} gave up ${his(p)} place in the line${a.k === "office" ? ", and took a chair at your council" : ""}.`, true); return `${t} ${cap(B.claimSay(s, h))}`.trim();
};
// a child ahead of you: be the one who raises them (they listen, once they're grown), or promise them one of yours
B.guardWhy = (s, h, p) => B.claimShut(s, h) || (p.guard ? "You are already" : W(s, h).op < 45 ? `House ${HN(h)}'s opinion ${Math.round(W(s, h).op)} (45)` : s.gold < 200 ? "Needs 200 gold" : "");
B.claimGuard = function (s, h, uid) { const p = at(s, h, uid); if (!p || age(s, p) >= C.WED_AGE) return ""; const why = B.guardWhy(s, h, p); if (why) return why + "."; s.gold -= 200; p.guard = s.turn; W(s, h).op = clamp(W(s, h).op + 5, -100, 100); chron(s, `Named guardian to ${p.name} of House ${HN(h)}.`); return `You'll answer for ${first(p.name)}'s schooling, ${his(p)} horse and ${his(p)} teeth, until ${he(p)}'s eighteen. ${cap(he(p))} wants to know if you've ever killed anybody. House ${HN(h)} +5.`; };
B.guardMatches = (s, h, p) => !s.dyn || p.promised || p.wed || age(s, p) < 1 || age(s, p) >= C.WED_AGE ? [] : B.kids(s).filter(k => !B.canBetroth(s, k) && k.sex !== p.sex && Math.abs(B.kidAge(s, k) - age(s, p)) <= 8 && B.betrothHouses(s, k).includes(h));
B.promiseWhy = (s, h, p) => B.claimShut(s, h) || (W(s, h).op < (p.role === "heir" ? 60 : 30) ? `House ${HN(h)}'s opinion ${Math.round(W(s, h).op)} (${p.role === "heir" ? 60 : 30})` : "");
B.claimPromise = function (s, h, uid, kid) { const p = at(s, h, uid), k = p && B.guardMatches(s, h, p).find(k => k.id === +kid); if (!k) return "That promise can't be made."; const why = B.promiseWhy(s, h, p); return why ? why + "." : B.betroth(s, k.id, h, p.uid); };

/* ================= the knife =================
   Anybody grown who stands between you and it, and whoever has it now once you're next. They're a great house: it's harder than a lord in his keep,
   and harder every time, because they can count too */
const HARD = { heir: 0.14, child: 0.1, head: 0.2 };
B.claimMarks = function (s, h) { const c = B.claimIn(s, h); if (!c) return []; const L = c.line.slice(0, c.i).map(x => x.p).filter(Boolean), hd = B.houseHeadP(s, h); if (c.i === 0 && hd && !hd.dead && !hd.cold) L.push(hd); return L.filter(p => p.role !== "away" && !p.ours && age(s, p) >= C.WED_AGE && !B.atTable(s, p) && !(p.fate && p.fate !== "free") && !(p.role === "head" && B.headHeld(s, h))); };
const nameOf = (s, h, p) => p.role === "head" ? `${titled(p)}, head of House ${HN(h)}` : `${p.name}, ${B.houseRel(s, h, p)} of ${titled(B.houseHeadP(s, h) || p)}`;
const _mt = B.missionTargets; B.missionTargets = function (s, type) { const L = _mt.apply(this, arguments); if (type !== "assassinate" || !s.realm || s.title < 4) return L; for (const h of Object.keys(C.HOUSES)) for (const p of B.claimMarks(s, h)) L.push({ key: `k:${h}:${B.uid(p)}`, name: nameOf(s, h, p), house: h, hard: clamp((HARD[p.role] || HARD.child) + (rec0(s, h).guard || 0) - ((s.claim && s.claim.she && s.claim.she.h === h && s.claim.she.help) ? 0.12 : 0), 0, 0.6), kin: 1 }); return L; };
const isK = m => String(m && m.key || m).startsWith("k:");
const _mc = B.missionCost; B.missionCost = function (s, type, key) { if (type !== "assassinate" || !isK(key)) return _mc.apply(this, arguments); const [, h, u] = key.split(":"), p = at(s, h, u); return (p && p.role !== "child" ? 500 : 300) + 150 * Math.min(4, rec0(s, h).n); };
const wife = (s, h) => { const p = s.intr && s.intr.spouse; return p && !p.dead && p.house === h ? p : null; };
// how somebody is related to your husband or wife, in the words they'd use
B.kinTo = function (s, h, e, p) { if (!e || !p) return "cousin"; if (e.parent != null && e.parent === p.id) return p.sex === "f" ? "mother" : "father"; if (e.far) return e.of && B.bareName(e.of) === B.bareName(p.name) ? (p.sex === "f" ? "aunt" : "uncle") : "cousin"; const r = B.greatRel(fam(s, h), e, p); return /sister/.test(r) ? "sister" : /brother/.test(r) ? "brother" : r; };
B.claimKill = function (s, key, nm, m) {
  const [, h, u] = key.split(":"), p = at(s, h, u); if (!p) return `${nm} found the bed empty.`; const c = B.claimIn(s, h), r = rec(s, h), sp = wife(s, h), e = sp && fam(s, h).find(q => q.uid === sp.uid), sh = !!(m && (m.shadow || m.dead)), helped = !!c;
  const old = p.name, d = { name: old, sex: p.sex, age: age(s, p), at: s.turn, sh: sh ? 1 : 0, role: p.role, rel: sp ? B.kinTo(s, h, e, p) : "" };
  r.dead.push(d); r.dead = r.dead.slice(-6); if (helped) { r.n++; if (sh) r.sh++; } r.at = s.turn; r.guard = Math.min(0.4, (r.guard || 0) + 0.1);
  const how = sh ? "They found the window open and frost on the inside of the glass" : ["A fall from a horse that had never thrown anybody", "Bad oysters, thirty miles from the sea", "The stairs, they say. They've got a great many stairs"][hash(old) % 3];
  chron(s, `${old} of House ${HN(h)} died suddenly.`, true); news(s, `${old} of House ${HN(h)} is dead, at ${d.age}.`); B.famDies(s, h, p, `${old} died suddenly, aged ${d.age}.`);
  let t = `${old} is dead. ${how}.`; const w = W(s, h);
  if (helped) { if (r.n === 1) { w.op = clamp(w.op - (sh ? 12 : 5), -100, 100); t += ` House ${HN(h)} buries ${him(p)} ${sh ? "with the coffin shut, and nobody will say why" : "and calls it bad luck"} (−${sh ? 12 : 5}).`; } else if (r.n === 2) { w.op = clamp(w.op - 20, -100, 100); t += ` Two funerals. Somebody at the second one asks who's next, and then, more quietly, who that helps (−20).`; } else { w.op = clamp(w.op - 40, -100, 100); s.infamy += 6; t += ` That's ${["three", "four", "five", "six"][r.n - 3] || "too many"}. Nobody calls it luck. They say your name at the graveside, and don't lower their voices (−40, +6 infamy).`; }
    if (sh && r.sh > 1) t += ` ${r.sh === 2 ? "Both" : "All of them"} cold as well water. The Church has asked for the bodies. ${gain(s, { suspicion: 4 * r.sh })}.`; const now = B.claimSay(s, h); if (now) t += ` ${now}`; }
  if (sp && B.sheHears) B.sheHears(s, h, d); return t;
};
// your own man, caught and talking, or a Pillar in your colours: nobody has to wonder
B.claimCaught = function (s, h) { const r = rec(s, h); if (r.proven || r.trial) return ""; r.proof = { at: s.turn, how: "caught" }; if (!s.queue.some(q => q === "claim_proof:" + h)) s.queue.push("claim_proof:" + h); return ""; };
const _mf = B.missionAfter; B.missionAfter = function (s, m, h, t, how) { const r = _mf ? _mf.apply(this, arguments) : t; if (isK(m) && /^wall:/.test(m.ref) && !m.shadow) B.claimCaught(s, m.key.split(":")[1]); return r; };
const _cc = B.onCaught; B.onCaught = function (s, m, h) { const r = _cc ? _cc.apply(this, arguments) : null; if (isK(m) && !m.shadow && /^wall:/.test(m.ref) && r) B.claimCaught(s, h); if (isK(m)) { const q = rec(s, h); q.guard = Math.min(0.4, (q.guard || 0) + 0.05); } return r; };
// what it costs you to have been proven: called when you answer (claimtales.js), or lose in the circle
B.bloodPrice = (s, h) => Math.max(1500, Math.round(B.houseIncome(s, h) * 12 / 100) * 100);
B.claimClear = (s, h) => { const r = rec(s, h); delete r.proof; delete r.proven; r.n = Math.min(r.n, 1); r.sh = Math.min(r.sh, r.n); r.clear = s.turn; };
B.claimStrike = function (s, h) { const r = rec(s, h); delete r.proof; r.struck = 1; for (const e of fam(s, h)) if (e.ours) e.ceded = "struck"; hist(s, h, `Struck ${B.heroName(s)}'s blood from the line.`); };
B.claimVerdict = function (s, won, t) { const h = t.h; if (won) { B.claimClear(s, h); W(s, h).op = clamp(W(s, h).op + 10, -100, 100); chron(s, `Cleared by combat of the deaths in House ${HN(h)}.`, true); return `House ${HN(h)}'s champion doesn't get up. That's the law's answer, and they have to live with it. Your place in the line stands. ${gain(s, { renown: 6 })}.`; }
  B.claimStrike(s, h); W(s, h).op = clamp(W(s, h).op - 20, -100, 100); s.infamy += 6; chron(s, `Lost a trial by combat over the deaths in House ${HN(h)}.`, true); return `You yield, and the clerk of House ${HN(h)} takes a knife to the page. Your blood is out of their line for good. +6 infamy.`; };

/* ================= the seat ================= */
B.claimDue = function (s, h, dead) { const c = can(s, h) && !(s.claim && (Z0(s).h[h] || {}).got) && B.houseLine(s, h, dead)[0]; return c && c.ours && !B.claimShut(s, h) ? c : null; };
// the head's dead and it's ours. The next of their own holds the keys until you've answered
B.claimComes = function (s, h, x, dead) { const z = Z(s), hd = B.houseHeadP(s, h); z.due = (z.due || []).filter(d => d.h !== h).concat({ h, at: s.turn, was: dead.name, who: x.who, uid: x.p ? x.p.uid : (x.by && x.by.uid), f: x.f || null, name: x.name, sex: x.sex, k: x.k ? x.k.id : null, keys: hd ? { name: hd.name, sex: hd.sex, born: hd.born } : null }); if (hd) hd.keys = 1; if (!s.queue.includes("claim_seat:" + h)) s.queue.unshift("claim_seat:" + h); s.stop = s.stop || "event"; };
B.claimSeat = (s, h) => { const d = (Z0(s).due || []).find(d => d.h === h); if (!d || !can(s, h) || W(s, h).war) return null; const id = seatId(s, h); return id ? { ...d, id } : null; };
// where the house's chair is today: its old seat, or the best it has left
const seatId = (s, h) => { const st = C.HOUSES[h].seat, r = s.realm.hold[st]; if (r.liege === h) return st; const a = B.headSits(s, h); if (a) return a; return B.houseHoldings(s, h).sort((a, b) => (HD(b).gold || 0) - (HD(a).gold || 0))[0] || null; };
B.claimSeatId = seatId;
// your grown children who carry it (or are married to it), and hold nothing yet. Never your heir
B.claimKids = function (s, d) { if (!s.dyn) return []; const ok = new Set(B.kinGrantees(s).map(g => g.id)); return B.kids(s).filter(k => ok.has("kid:" + k.id) && (k.id === d.k || d.f && k.f && ((B.famOf(s, k.f) || {}).pa || []).includes(d.f) || k.f && k.f === d.f || d.who === "you" || d.who === "parent")).sort((a, b) => (b.id === d.k) - (a.id === d.k) || a.born - b.born); };
B.claimLords = (s, h, id) => { const p = HD(id).seat ? HD(id).prov : null; return Object.keys(s.realm.hold).filter(x => { const r = s.realm.hold[x]; return x !== id && r.lord && C.HOUSES[r.liege] && (r.liege === h || p && HD(x).prov === p && !HD(x).seat); }); };
B.claimTake = function (s, h) {
  const d = B.claimSeat(s, h); if (!d) return null; const R = s.realm, id = d.id, r = R.hold[id], w = W(s, h), hd = B.houseHeadP(s, h), swornTo = r.liege === "you", yes = [], no = [];
  if (R.liege === h) { R.liege = null; } if (s.siege && s.siege.target === id) s.siege = null;
  r.was = swornTo ? r.was : h; r.liege = "you"; r.lord = null; r.trouble = null; r.gar = Math.max(r.gar || 0, 80); r.cast = r.cast || { kind: "knight", name: B.unlike(s, `Ser ${pick(s, C.NAMES.m)} ${pick(s, C.MINOR_SURNAMES)}`, "m"), skill: ri(s, 3, 6), greedy: 0, bond: 40 };
  // every one of their lords answers for himself, the way lords always have (BL.seatSwearOdds)
  for (const x of B.claimLords(s, h, id)) { const q = R.hold[x], L = q.lord; if (chance(s, B.seatSwearOdds(s, x))) { q.was = q.liege; q.liege = "you"; L.op = clamp(Math.max(L.op || 0, 25), 0, 100); L.swore = s.turn; delete q.refusedSeat; yes.push(x); hist(s, q.was, `${L.name} of ${hm(x)} swore to ${B.heroName(s)}, who had ${hm(id)} by blood.`); } else { if (HD(id).seat) q.refusedSeat = HD(id).prov; no.push(x); } }
  for (const x of B.houseHoldings(s, h)) if (!R.hold[x].lord) { R.hold[x].liege = "you"; R.hold[x].was = h; }   // their own small places go with the chair
  if (HD(id).seat && R.seatsSeen && !R.seatsSeen.includes(HD(id).prov)) R.seatsSeen.push(HD(id).prov);
  const left = B.houseHoldings(s, h).length; if (!left) { for (const x of yes) if (R.hold[x].was === h) R.hold[x].lord.kneeled = h; B.lodge(s, h); w.op = Math.max(w.op, 10); } else w.op = clamp(w.op - 10, -100, 100); w.truce = Math.max(w.truce || 0, s.turn + 8);
  const z = Z(s); rec(s, h).got = s.turn; z.got.push({ h, id, at: s.turn, by: d.name, as: "taken" }); if (hd) { delete hd.keys; z.riv.push({ h, id, name: hd.name, sex: hd.sex, born: hd.born, uid: B.uid(hd), at: s.turn, sour: no.length ? 1 : 0 }); }
  z.due = z.due.filter(q => q.h !== h); hist(s, h, `${hm(id)} went to ${B.heroName(s)}'s house, by blood.`); news(s, `${hm(id)} goes to ${B.heroName(s)}'s house, by blood. Nobody drew a sword.`); s.renown += 15; B.checkHighLord(s); return { id, yes, no, hd, d };
};
B.claimGive = function (s, h) { const d = B.claimSeat(s, h); if (!d) return null; const w = W(s, h), hd = B.houseHeadP(s, h); for (const e of fam(s, h)) if (e.ours) e.ceded = "given"; if (hd) delete hd.keys; const z = Z(s); rec(s, h).friend = s.turn; z.got.push({ h, at: s.turn, by: d.name, as: "given" }); z.due = z.due.filter(q => q.h !== h); w.op = clamp(Math.max(w.op, 60) + 15, -100, 100); w.truce = Math.max(w.truce || 0, s.turn + 40); hist(s, h, `${B.heroName(s)} let the seat go to ${hd ? hd.name : "the next in line"}.`); return { hd, d }; };

/* ================= one house's chair can go to another ================= */
// the last of a house married away, or the next in line did: now and then the chair goes with them (lore.js asks, when a head dies)
B.houseInherits = function (s, h, dead) {
  const F = fam(s, h), R = s.realm; if (B.crownHouse(s, h) || C.HOUSES[h].crown || B.houseStand(s, h) !== "free" || W(s, h).war || R.liege === h || F.some(p => p.ours && !p.dead)) return false;
  const nx = B.nextKin(F, dead), left = F.some(p => p !== dead && !p.dead && /^(heir|child)$/.test(p.role) && !C.HOUSES[p.wed]); if (left && !(nx && C.HOUSES[nx.wed])) return false;
  const q = left ? nx : F.filter(p => C.HOUSES[p.wed] && p !== dead).sort((a, b) => !!a.dead - !!b.dead || a.born - b.born)[0], b = q && q.wed; if (!b || b === h || B.crownHouse(s, b) || B.houseStand(s, b) !== "free" || W(s, b).war || R.aiwars.some(w => w.includes(h) && w.includes(b)) || s.siege && B.houseHoldings(s, h).includes(s.siege.target) || !chance(s, left ? 0.2 : 0.35)) return false;
  const id = seatId(s, h), went = []; if (!id) return false; const r = R.hold[id]; r.was = h; r.liege = b;
  for (const x of B.houseHoldings(s, h)) { const L = R.hold[x].lord; if (!L || chance(s, 0.6)) { R.hold[x].was = h; R.hold[x].liege = b; went.push(x); } }
  const t = `${hm(id)} went to House ${HN(b)}, through ${q.name}'s marriage.`; hist(s, h, t); hist(s, b, t); news(s, `${left ? `${q.name} married into House ${HN(b)}, and is next in line at home.` : `House ${HN(h)} has nobody left at home.`} ${hm(id)}${went.length ? ` and ${went.length} more keep${went.length > 1 ? "s" : ""}` : ""} go${went.length ? "" : "es"} to House ${HN(b)}, through ${q.name}'s marriage.`); R.st = R.st || {}; R.st.inherit = (R.st.inherit || 0) + 1; if (q.dead) return true; q.moved = b; return true;
};

/* ================= each season ================= */
// (offers made before 7.10 could be sixteen)
/* v7.10.1 (Renzio: "House Aurel has two living Joscelin Aurels, both 28"). Two records, two lifespans: two people, made before 7.0 stopped two of a house being
   given one name. Brothers and sisters don't share one, so whoever nobody's ever had anything to do with gets another. A daughter named for her mother is left
   alone (sixteen years or more between them), and so is anybody you've asked, promised, guarded, married, held or hired: if there's any doubt, nothing happens */
B.twinNames = function (s) {
  const out = [], RANK = { head: 0, heir: 2, child: 3 }, rank = p => p.ours ? 1 : RANK[p.role] ?? 4; let E = null;
  for (const h in C.HOUSES) { const F = fam(s, h).filter(p => !p.dead && p.name), by = {}; for (const p of F) (by[B.bareName(p.name)] = by[B.bareName(p.name)] || []).push(p);
    for (const n in by) if (by[n].length > 1) { const L = by[n].sort((a, b) => rank(a) - rank(b) || a.born - b.born), keep = [L[0]];
      for (const p of L.slice(1)) { E = E || B.everyone(s); const near = keep.some(q => Math.abs(q.born - p.born) < 16 && !(q.id != null && p.parent === q.id) && !(p.id != null && q.parent === p.id)), met = p.role === "head" || p.ours || p.f || p.king || ["guard", "promised", "ask", "wed", "mate", "ceded", "help", "back"].some(k => p[k]) || p.fate && p.fate !== "free" || E.some(x => x.p !== p && (x.p.uid != null && x.p.uid === p.uid || !L.includes(x.p) && B.bareName(x.full || x.p.name) === n));
        const to = near && !met ? B.unlike(s, p.name, p.sex) : p.name; if (to === p.name) keep.push(p); else { out.push({ h, was: p.name, to, role: p.role }); B.rename(p, to); E = null; } } } }
  return out; };
const _ld = B.load; B.load = function () { const s = _ld.apply(this, arguments); try { if (s && s.realm) B.twinNames(s); } catch (e) { /* never breaks a load */ } try { if (s) { B.claimSync(s); const I = s.intr; if (I && I.matches) I.matches = I.matches.filter(m => !m.house || m.royal || m.age == null || m.age >= C.WED_AGE); } } catch (e) { /* never breaks a load */ } return s; };
const _rs = B.realmSeason; B.realmSeason = function (s) { if (!s.dead) B.claimSync(s); const r = _rs.apply(this, arguments); if (!s.dead) { B.claimSync(s); B.claimSeason(s); } return r; };
B.claimSeason = function (s) {
  if (!s.realm || !s.hero) return; const D = s.dyn || {};
  for (const h in C.HOUSES) for (const e of fam(s, h)) if (e.ours && e.role === "away" && !e.dead && e.die !== 999 && isDow(D, e) && s.season === 2 && age(s, e) >= e.die && chance(s, 0.5)) {
    e.dead = 1; if (D.dowager && D.dowager.name === e.name) D.dowager.dead = 1; const q = e.f && B.famOf(s, e.f); if (q && q.d == null) { q.d = s.turn; q.end = { how: "Old age", age: age(s, e) }; } hist(s, h, `${e.name} died, far from home.`);
    say(s, `${e.name}, your ${e.sex === "f" ? "mother" : "father"}, died in ${his(e)} sleep, aged ${age(s, e)}.`); chron(s, `${e.name}, who married into the house from House ${HN(h)}, died at ${age(s, e)}.`, true); }
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
