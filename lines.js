/* v8.1.0 (Renzio: "an heir out of nowhere"): who stands between your blood and a great house's seat, honestly.
   His wife was next once her sister took the seat, and a boy of twelve appeared, named heir. Nobody comes onto a family's page half grown ahead of your blood any more:
     - the grown sons' and daughters' own children are put on the page before anybody's offered to you (settleKin), and never in a house you already have blood in;
     - after that children are born, at nought, to the head (lore.js) or to anybody ahead of yours (births), and you're told;
     - whenever your place in a line changes there's a page: who, why, and where you stand now (lineLook), once.
   State: s.realm.houses[h].grown (settled, the turn), s.claim.line { house: { i, w (whose place it is), a: [[uid, name]] (who's ahead) } }, s.claim.mended (old saves looked at once),
   s.claim.ward { house: uid } (a scene waiting to be told). ceded: "ward" is a child the head took in: at the table, not in the line. No dice but the births. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, chance, say, chron, cap } = X, K = B._claim, { fam, W, titled, first, he, his, him, hash, HN, hm, great, hist, age, ev } = K;
C.LINES = { birth: 0.08, most: 2, from: 22, to: 44 };
const mineIn = (s, h) => fam(s, h).some(p => p.ours && !p.ceded), grownUp = p => !p.dead && !p.ours && !p.far && p.id != null && /^(child|heir)$/.test(p.role) && !p.kept && !(p.fate && p.fate !== "free") && !C.HOUSES[p.wed], kidsOf = (s, h, p) => fam(s, h).filter(q => q.parent === p.id && !q.dead), nextId = (s, h) => { const w = W(s, h); return w.kinSeq = Math.max(w.kinSeq || 0, ...w.fam.map(p => Number(p.id) || 0)) + 1; };

/* ================= before anybody's offered ================= */
// a grown heir with children of his own has them now, where you can see them, or he hasn't any. The same every time: no dice
B.settleKin = function (s, h) {
  const w = W(s, h); if (!w || !w.fam || w.grown != null || !great(s, h)) return; w.grown = s.turn; if (mineIn(s, h)) return;
  for (const p of fam(s, h).filter(grownUp)) { const A = age(s, p); if (A < C.LINES.from || fam(s, h).some(q => q.parent === p.id)) continue; const z = hash(`${p.name}|${p.born}|kids`); if (z % 100 >= Math.min(75, (A - 18) * 6)) continue;
    let a = A - 19 - (z >>> 7) % Math.max(1, Math.min(8, A - 19)); for (let i = 0; i < ((z >>> 13) % 100 < 45 ? 2 : 1) && a >= 0; i++) { const q = hash(`${z}|${i}`), sex = q % 2 ? "f" : "m", N = C.NAMES[sex]; fam(s, h).push({ name: B.unlike(s, `${N[(q >>> 5) % N.length]} ${HN(h)}`, sex), sex, born: B.bornIn(s, a), role: "child", die: 58 + (q >>> 12) % 24, id: nextId(s, h), parent: p.id }); a -= 2 + (q >>> 20) % 4; } }
};
for (const k of ["realMatch", "realKid", "realChild"]) { const f = B[k]; B[k] = function (s, h) { if (s && s.realm) B.settleKin(s, h); return f.apply(this, arguments); }; }

/* ================= children are born ================= */
const births = (s, h) => { const c = B.claimIn(s, h); if (!c || !c.i) return; if (fam(s, h).filter(p => !p.dead).length >= 12) return;
  for (const p of c.line.slice(0, c.i).map(x => x.p)) if (p && grownUp(p) && age(s, p) >= C.LINES.from && age(s, p) <= C.LINES.to && kidsOf(s, h, p).length < C.LINES.most && chance(s, C.LINES.birth)) B.addKin(s, h, p, "child", 0); };

/* ================= where you stand ================= */
const key = x => x.p ? "p" + B.uid(x.p) : "f" + x.f, line = s => { const z = K.Z(s); return z.line || (z.line = {}); };
const whose = (s, x) => B.lineWho(s, x) || first(x.name), kidWord = p => p.sex === "f" ? "daughter" : "son";
// one person newly ahead, or no longer: what happened, only from what's written on the page
function came(s, h, p) { if (age(s, p) <= 1) { const pa = fam(s, h).find(q => q.id != null && q.id === p.parent), hd = B.houseHeadP(s, h); return `${pa ? `${titled(pa)} has a ${kidWord(p)}` : "There's a new child in the house"}: ${first(p.name)}.${pa && pa === hd ? " A child of the head's comes before anybody else." : ""}`; } return `${p.name} is back in the line.`; }
function went(s, h, uid, name) { const p = fam(s, h).find(q => q.uid === uid); return !p ? `${name} is out of the line.` : p.dead ? p.role === "head" ? `${p.name} had the seat, and died.` : `${p.name} is dead.` : p.role === "head" ? `${titled(p)} has the seat now.` : p.ceded === "ward" ? "" : p.ceded ? `${p.name} gave up ${his(p)} place.` : `${p.name} is out of the line.`; }
const seat = h => hm(C.HOUSES[h].seat);
const nowAt = (s, h, c) => c.x.who === "you" ? `You're ${B.linePlace(c.i)} for ${seat(h)}` : `${cap(whose(s, c.x))} is ${B.linePlace(c.i)} for ${seat(h)}${c.i ? `, after ${c.line.slice(Math.max(0, c.i - 2), c.i).map(x => first(x.name)).join(" and ")}` : ""}`;
const page = (s, h, m) => { B.tellPage(s, { k: "line", h, ...m }); if (!s.pending) s.stop = s.stop || "event"; };
B.lineLook = function (s, quiet) {
  if (!s || !s.realm || !s.hero || s.dead) return; if (!s.claim && !B.claims(s).length) return; const z = K.Z(s), M = line(s);
  for (const h in C.HOUSES) { const was = M[h], r = B.claimRec(s, h); if (r.got || r.friend || r.struck || (z.due || []).some(d => d.h === h)) { delete M[h]; continue; } const c = B.claimIn(s, h); if (!c && !was) continue;
    const now = c && { i: c.i, w: key(c.x), a: c.line.slice(0, c.i).filter(x => x.p).map(x => [B.uid(x.p), x.name]) };
    if (!was || quiet) { if (now) M[h] = now; else delete M[h]; continue; }
    if (!c) { delete M[h]; const own = fam(s, h).find(p => "p" + p.uid === was.w); if (B.houseStand(s, h) === "gone" || B.houseStand(s, h) === "scattered") page(s, h, { bad: 1, t: `No line left in House ${HN(h)}`, x: `House ${HN(h)} has no seat left to follow anybody into.`, to: "The claim by blood goes with it" }); else if (own && own.dead) page(s, h, { bad: 1, t: `Out of House ${HN(h)}'s line`, x: `${own.name} is dead, and left nobody ${he(own)} could pass ${his(own)} place to.`, to: "The claim by blood is over" }); continue; }
    M[h] = now; if (now.i === was.i && now.w === was.w) continue; const had = new Set(was.a.map(x => x[0])), has = new Set(now.a.map(x => x[0]));
    const why = now.a.filter(x => !had.has(x[0])).map(x => came(s, h, fam(s, h).find(p => p.uid === x[0]))).concat(was.a.filter(x => !has.has(x[0])).map(x => went(s, h, x[0], x[1]))).filter(Boolean); if (now.w !== was.w) { const o = fam(s, h).find(p => "p" + p.uid === was.w); if (o && o.dead) why.unshift(`${o.name} is dead. ${cap(his(o))} place goes to ${whose(s, c.x)}.`); }
    const worse = now.i > was.i; page(s, h, { bad: worse ? 1 : 0, t: now.i === was.i ? `House ${HN(h)}'s line` : now.i === 0 ? `Next in line for ${seat(h)}` : worse ? `Further from ${seat(h)}` : `Closer to ${seat(h)}`, x: why.slice(0, 3).join(" ") || "The house has settled its line again.", to: nowAt(s, h, c) }); }
};
// next in line, and they went round her
const _fd = B.famDies; B.famDies = function (s, h, p) {
  const c = p.role === "head" && !p.dead && B.claimIn(s, h), shut = c && c.i === 0 && B.claimShut(s, h), r = _fd.apply(this, arguments);
  if (shut && !(s.claim && (s.claim.due || []).some(d => d.h === h))) { const hd = B.houseHeadP(s, h), n = B.claimIn(s, h); if (hd && hd !== p && !hd.ours) { const w = whose(s, c.x); page(s, h, { bad: 2, t: `${w === "you" ? "You're" : `${cap(w)} is`} passed over`, x: `${titled(p)} is dead, and ${w === "you" ? "you were" : `${w} was`} next. ${shut}. ${titled(hd)} has the seat.`, to: n ? nowAt(s, h, n) : "" }); if (n) line(s)[h] = { i: n.i, w: key(n.x), a: n.line.slice(0, n.i).filter(x => x.p).map(x => [B.uid(x.p), x.name]) }; } }
  return r; };
const _pay = B.claimPay; B.claimPay = function (s) { const r = _pay.apply(this, arguments); B.lineLook(s); return r; };

/* ================= the ones who were made up before =================
   Before 8.1 the only way a child got a head for a parent and an age above nought was the day that head took the seat. So a child who's older than their parent's time in the
   seat, in a house that was yours by marriage before that day, wasn't there the day before. Then, and only then, your place comes back. The child stays, by name */
const when = (s, d) => { const m = /^(\w+), year (\d+)$/.exec(d || ""), i = m ? C.SEASONS.indexOf(m[1]) : -1; return i < 0 ? null : s.turn - ((s.year - +m[2]) * 4 + s.season - i); };
const since = (s, h) => { const L = [], I = s.intr || {}, D = s.dyn || {}; for (const p of [I.spouse].concat((D.kids || []).concat(D.sibs || []).map(k => k.spouse))) if (p && !p.dead && !p.gone && p.house === h && !p.royal && p.since != null) L.push(p.since); return L.length ? Math.min(...L) : null; };
B.lineProof = function (s, h) {
  const w = W(s, h), c = w && w.grown == null && B.claimIn(s, h), wed = c && since(s, h); if (!c || wed == null) return [];
  return c.line.slice(0, c.i).map(x => x.p).filter(p => { if (!p || p.ours || p.far || p.king || ["guard", "promised", "withYou", "kept", "wed", "ask", "help", "ceded", "mate", "as", "fostered", "held"].some(k => p[k]) || p.fate && p.fate !== "free" || B.atTable(s, p)) return false;
    const F = fam(s, h), hd = B.houseHeadP(s, h), sp = F.findIndex(q => q.role === "spouse" && !q.dead);
    // (the oldest saves never numbered anybody. There the page itself is in order: a new head's husband or wife goes on it that day, and the child straight after)
    const pa = p.parent != null ? F.find(q => q.id === p.parent) : p.id == null && hd && hd.id == null && !hd.dead && sp >= 0 && F.indexOf(p) > sp ? hd : null, e = pa && !pa.ours && (w.hist || []).filter(e => e.t === `${pa.name} became head of House ${HN(h)}.`), at = e && e.length === 1 ? when(s, e[0].d) : null; return at != null && at > wed && s.turn - age(s, p) * 4 < at - 4; }); };
const mend = s => { const z = K.Z(s); if (z.mended) return; z.mended = 1; for (const h in C.HOUSES) { if (!W(s, h) || !fam(s, h).length) continue; const L = B.lineProof(s, h); if (L.length) { for (const p of L) { p.ceded = "ward"; if (p.role === "heir") p.role = "child"; } (z.ward = z.ward || {})[h] = L.map(p => B.uid(p)); if (z.line) delete z.line[h]; } } for (const h in C.HOUSES) if (W(s, h) && mineIn(s, h) && W(s, h).grown == null) W(s, h).grown = s.turn; };
const wards = (s, h) => ((s.claim && s.claim.ward && s.claim.ward[h]) || []).map(u => fam(s, h).find(p => p.uid === u)).filter(p => p && !p.dead);
ev({ id: "line_ward", valid: s => { const h = (s.evArg || [])[0]; return !!wards(s, h).length && !!B.claimIn(s, h); }, title: s => `A letter from ${hm(B.claimSeatId(s, s.evArg[0]) || C.HOUSES[s.evArg[0]].seat)}`,
  text: s => { const h = s.evArg[0], L = wards(s, h), p = L[0], c = B.claimIn(s, h), pa = fam(s, h).find(q => q.id === p.parent), n = pa ? titled(pa) : `House ${HN(h)}`; return `${n} has written it ${pa ? "with " + his(pa) + " own hand" : "out in full"}, and there's a place near the middle where the ink has run.\n\n"I took ${first(p.name)} in when ${his(p)} own people died, the winter before I had the seat, and the clerk wrote ${him(p)} down as mine. I let him. ${cap(he(p))} is mine, in every way but the one that clerk is paid for. I should have said so before now."\n\nThe page has been put right. ${cap(whose(s, c.x))} ${c.x.who === "you" ? "are" : "is"} ${B.linePlace(c.i)}.`; },
  choices: s => { const h = s.evArg[0], p = wards(s, h)[0], n = first(p.name), done = s2 => { delete s2.claim.ward[h]; hist(s2, h, `${p.name} was written down as a ward of the house, and not in the line.`); B.lineLook(s2, true); }; return [
    { t: "Write back kindly", hint: `House ${HN(h)} +3`, go: s2 => { done(s2); W(s2, h).op = Math.min(100, W(s2, h).op + 3); return `You say it can't have been easy to write. You send ${n} ${age(s2, p) < 16 ? `a knife with a horn handle, and are told ${he(p)} sleeps with it` : `a good bay horse, and are told ${he(p)}'s named it after you`}.`; } },
    { t: "Thank them, and leave it there", hint: "Nothing more", go: s2 => { done(s2); return `It's a short letter. It's kept, all the same: you hear later that it's in the box with the deeds.`; } }]; } });
const _hr = B.houseRel; B.houseRel = (s, h, p) => p.ceded === "ward" ? "ward" : _hr(s, h, p);
const _gr = B.greatRel; B.greatRel = (F, hd, p) => p && p.ceded === "ward" && p !== hd ? "ward" : _gr(F, hd, p);

const _cs = B.claimSeason; B.claimSeason = function (s) {
  if (!s.realm || !s.hero || s.dead) return _cs.apply(this, arguments); mend(s); if (s.season === 1) for (const h in C.HOUSES) if (W(s, h) && mineIn(s, h)) births(s, h); const r = _cs.apply(this, arguments);
  const w = s.claim && s.claim.ward; for (const h in w || {}) { if (!wards(s, h).length || !B.claimIn(s, h)) delete w[h]; else if (!s.queue.includes("line_ward:" + h)) s.queue.push("line_ward:" + h); } B.lineLook(s); return r; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
