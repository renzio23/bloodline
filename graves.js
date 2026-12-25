/* v7.9.1 (Renzio, after his basilisk was gone for good at B rank): nothing rare is lost because you were one rank, some mana or some room
   short. What you couldn't raise keeps a grave, and the grave keeps: the great beasts, the greatest of your own fallen, and a husband or
   wife you buried before you could. The threats you killed already had theirs (threat.js); BL.gravesOf lists them all together.
   State, only for a life with the dark arts: s.graves = { b: { creature: season }, d: { creature: 1 }, f: [fallen], m: [spouses] }.
   d is every slain lair already dealt with, raised or buried, so a second pack in the same den is counted on its own.
   Raising from a grave pays nothing: no trophy, no gold, no renown. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, chron, sys, addNecro } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const cap = t => t.charAt(0).toUpperCase() + t.slice(1), the = c => /^the /i.test(c.name) ? c.name : `the ${X.lcName ? X.lcName(c.name) : c.name}`;
const free = s => B.dominion(s) - B.hollowUsed(s), T0 = s => Math.max(0, s.turn);
// an old save: raised if it walks with your dead, or if the chronicle says you raised it (raisings are never dropped from it), and it wasn't slain again since
const last = (s, f) => { const L = s.chronicle || []; for (let i = L.length - 1; i >= 0; i--) if (L[i] && typeof L[i].t === "string" && f(L[i].t)) return i; return -1; };
const wasRaised = (s, k) => { const c = C.CREATURES[k], up = last(s, t => t === `Raised ${c.raised} into the Hollow.`), n = c.name.replace(/^the /i, "").toLowerCase(), dn = last(s, t => /^Slew /.test(t) && t.toLowerCase().includes(n)); return up >= 0 ? dn <= up : (s.hollow.creatures || []).some(x => x.key === k); };
const G = s => s.graves || (s.graves = { b: {}, d: {}, f: [], m: [] });
B.graveSync = s => {
  if (!s || !s.origin || !s.hollow || !s.lairs) return; const old = !s.graves, g = G(s), P = [s.pending].concat(s.stack || []).filter(p => p && p.type === "trophy").map(p => p.lair);
  for (const k in s.lairs) { if (!C.CREATURES[k]) continue; if (s.lairs[k] !== 2) { delete g.d[k]; continue; } if (g.d[k] || P.includes(k)) continue; g.d[k] = 1; if (!(old && wasRaised(s, k))) g.b[k] = T0(s); }
  // one of the greatest of your own, and the question was never answered: the grave keeps
  if (s.legion && s.legion.fallen.some(f => B.isGreatFallen(f) && s.turn > f.t + 1)) { for (const f of s.legion.fallen) if (B.isGreatFallen(f) && s.turn > f.t + 1) B.graveGreat(s, f); s.legion.fallen = s.legion.fallen.filter(f => !(B.isGreatFallen(f) && s.turn > f.t + 1)); }
};

/* ---------- what lies where, and what it needs ---------- */
const both = L => L.filter(Boolean).join(" and ");
const needs = (s, rank, dom, mana) => { const r = [B.artRank(s) < rank ? `${C.RANKS[rank]} rank necromancy` : "", mana && s.hero.mana < mana ? `${mana} mana` : "", dom && free(s) < dom ? `${dom} dominion (you have ${Math.max(0, free(s))})` : ""].filter(Boolean); return r.length ? `Needs ${r.length > 2 ? `${r[0]}, ${both(r.slice(1))}` : both(r)}` : ""; };
B.beastNeeds = (s, k) => s.origin ? needs(s, C.CREATURES[k].rank, C.CREATURES[k].dom) : "";
const mates = s => ((s.graves || {}).m || []).filter(m => m.gen === ((s.dyn && s.dyn.gen) || 1));   // yours to dig up, not your heir's
B.gravesOf = s => {
  if (!s.origin || !s.hollow) return []; const g = s.graves || { b: {}, f: [], m: [] }, thr = C.CREATURES.fallenlegend.dom;
  return Object.keys(g.b || {}).filter(k => C.CREATURES[k]).sort((a, b) => C.CREATURES[b].rank - C.CREATURES[a].rank).map(k => { const c = C.CREATURES[k]; return { ref: `b:${k}`, name: cap(the(c)), at: c.place, where: C.PLACES[c.place].name, need: needs(s, c.rank, c.dom), cost: `${c.dom} dominion` }; })
    .concat((B.thrGraves ? B.thrGraves(s) : []).map(id => ({ ref: `t:${id}`, name: cap(C.THREATS[id].name), need: needs(s, 2, thr, 40), cost: `40 mana, ${thr} dominion` })),
      (g.f || []).map(f => ({ ref: `f:${f.name}`, name: f.name, where: f.post, need: f.t >= s.turn ? "Wait until they've buried them" : needs(s, 2, thr, 40), cost: `40 mana, ${thr} dominion` })),
      mates(s).map(m => ({ ref: `m:${m.name}`, name: m.name, where: m.sex === "f" ? "your wife" : m.sex === "m" ? "your husband" : "", need: needs(s, 2), cost: "" })));
};
B.graveAt = (s, at) => B.gravesOf(s).filter(x => x.at && x.at === at);
B.openGrave = (s, ref) => { if (s.pending || s.dead || !B.gravesOf(s).some(x => x.ref === ref)) return false; const i = ref.indexOf(":"), k = ref.slice(0, i), v = ref.slice(i + 1); if (k === "t") return B.thrGrave(s, v); X.openEvent(s, `grave_${k === "b" ? "beast" : k === "f" ? "great" : "mate"}:${v}`); return !!s.pending; };

/* ---------- the beasts ---------- */
const _tc = B.trophyChoices; B.trophyChoices = function (s) { const L = _tc.apply(this, arguments); if (s.origin) { const t = L.find(o => o.id === "trophy"); if (t) t.desc += " The bones stay where they fell, and you can come back for them."; } return L; };
const _tr = B.trophy; B.trophy = function (s, id) {
  const t = s.pending, k = t && t.type === "trophy" ? t.lair : null; if (k) B.graveSync(s); const r = _tr.apply(this, arguments);
  if (k && s.origin) { const g = G(s); g.d[k] = 1; if (id !== "raise") g.b[k] = T0(s); } return r; };
const A = s => (s.evArg || []).join(":"), ev = o => { o.manual = 1; E.push(o); }, later = { t: "Not now", go: () => "You leave it. It isn't going anywhere." };
ev({ id: "grave_beast", valid: s => !!(s.origin && s.graves && s.graves.b[A(s)] != null && C.CREATURES[A(s)]), title: s => `${cap(the(C.CREATURES[A(s)]))}, cold`,
  text: s => { const c = C.CREATURES[A(s)]; return `You come to ${C.PLACES[c.place].name.replace(/^The /, "the ")} alone, after dark. ${B.voice ? B.voice(s, "grave_beast", ["The rain's been at it, and the crows, and whoever comes for the teeth. What matters is still here.", "Grass has come up through the ribs. It leans away from them a little, all round.", "Somebody's put a ring of stones about it and said something over them. It wasn't enough of anything."]) : "What matters is still here."}`; },
  choices: s => { const k = A(s), c = C.CREATURES[k]; return [
    { t: "Raise it", hint: `${c.dom} dominion. ${cap(c.raised)}, yours. Nobody's here to see.`, req: s2 => needs(s2, c.rank, c.dom) || null,
      go(s2) { delete G(s2).b[k]; s2.hollow.creatures.push({ key: k, name: c.raised }); addNecro(s2, 30 * c.rank); sys(s2, `[SYSTEM] Raised ${c.raised}.`); chron(s2, `Raised ${c.raised} into the Hollow.`, true);
        return `You put your hand flat on the skull and pull. It takes a long time, and then it takes no time at all. ${cap(c.raised)} shakes the earth off, and looks down to see who called.`; } }, later]; } });

/* ---------- the greatest of your own ---------- */
B.graveGreat = (s, f) => { if (!s.origin || !B.isGreatFallen(f)) return; const L = G(s).f; if (!L.some(x => x.name === f.name)) L.push(Object.assign({}, f, { t: s.turn, present: 1 })); };
B.graveGone = (s, name) => { if (s.graves) s.graves.f = s.graves.f.filter(x => x.name !== name); };
const great = s => s.graves && s.graves.f.find(x => x.name === A(s));
ev({ id: "grave_great", valid: s => !!(s.origin && great(s)), title: s => `The grave of ${great(s).name}`,
  text: s => { const f = great(s), n = B.given(f.name), he = f.sex === "f" ? "she" : "he"; return `${f.name}, ${f.post}. They cut it deep, so that it would last. You stand there until the lamp needs seeing to. ${n} is still down there, not asleep exactly. ${cap(he)} knows whose boots those are.`; },
  choices: s => { const f = great(s), dom = C.CREATURES.fallenlegend.dom; return [
    { t: `Raise ${B.given(f.name)}`, hint: `40 mana, ${dom} dominion. A fallen legend, strength ${B.legendPow(f)}.${s.crown && s.crown.revealed ? "" : " Suspicion."}${f.house || f.lordOf || f.kind === "lord" ? " Their family may hear of it." : ""}`, req: s2 => f.t >= s2.turn ? "Wait until they've buried them." : needs(s2, 2, dom, 40) || null, go: (s2, h) => { B.graveGone(s2, f.name); return B.raiseFallen(s2, f, h); } }, later,
    { t: "Let them rest", hint: "For good.", go: s2 => { B.graveGone(s2, f.name); return `You tell ${f.sex === "f" ? "her" : "him"} there's nothing else. After a while there's nobody there but you.`; } }]; } });

/* ---------- a husband or wife, buried before you had the art ---------- */
B.graveMate = (s, p) => { if (s.origin && B.artRank(s) < 2) G(s).m.push({ name: p.name, sex: p.sex, house: p.house || null, since: p.since != null ? p.since : null, died: s.turn, grave: 1, gen: (s.dyn && s.dyn.gen) || 1 }); };
const mate = s => mates(s).find(m => m.name === A(s));
ev({ id: "grave_mate", valid: s => !!(s.origin && mate(s)), title: s => `The grave of ${mate(s).name}`,
  text: s => { const m = mate(s); return `You know the way in the dark by now. ${B.given(m.name)} wouldn't know you, if you did it. You've told yourself that every time you've come.`; },
  choices: s => { const m = mate(s); return [
    { t: `Raise ${B.given(m.name)}`, hint: "A death knight, who won't know you. Monstrous, if anyone finds out: your children would feel it.", req: s2 => needs(s2, 2) || null, go: (s2, h) => { const g = G(s2); g.m = g.m.filter(x => x !== m); return B.raiseMate(s2, m, h); } }, later,
    { t: "Let them rest", hint: "For good.", go: s2 => { const g = G(s2); g.m = g.m.filter(x => x !== m); return "You put the lamp down on the stone, and leave it there, and find your own way back."; } }]; } });

/* ---------- when it's looked at ---------- */
const _mg = B.migrate; B.migrate = function (s) { const r = _mg ? _mg.apply(this, arguments) : undefined; B.graveSync(s); return r; };
const _et = B.endTurn; B.endTurn = function (s) { B.graveSync(s); const r = _et.apply(this, arguments); B.graveSync(s); return r; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
