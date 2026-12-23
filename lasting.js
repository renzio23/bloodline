/* v7.0.0: what lasts. A house that's done well has more gold than it can use, and nowhere to put it. This is somewhere, and it's never needed:
   a place raised in new stone, a stone on a field you won, a grave worth walking to, gold on an old blade, one real gift to a child, the first
   hall put back as it was. Each is paid once. Nothing here has an upkeep, is a way of making more (a lord who's pleased pays
   a little better, and that's all), or is ever asked for. Each leaves something you can
   see (the map, the blade, the tree, the room) and a line saying who paid for it.
   State, all optional: hold.raised = { n, by: [{ n, w, f, d }], go: { n, left, w, f } }; mark.mon = { z, w, f, d }; an entry's tomb = { z, w, d, at }
   and got = [{ t, w, d }]; kid.gave = 1; a "gilt" or "gems" line on a blade's page; s.hh.kept = { w, f, d }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt } = X;
const HD = id => C.HOLDINGS[id], hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : "", lo = id => hm(id).replace(/^The /, "the "), first = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady|King|Queen) /, "").split(" ")[0], r100 = n => Math.round(n / 100) * 100;
const by = s => ({ w: B.heroName(s), ...(s.hero.f ? { f: s.hero.f } : {}), d: B.date(s) }), fav = (s, n) => { if (s.pop && s.pop.fav != null) s.pop.fav = clamp(s.pop.fav + n, 0, 100); }, bond = (s, n) => { if (s.pop && s.pop.bond != null) s.pop.bond = clamp(s.pop.bond + n, -100, 100); };
const L = C.LASTING = {
  place: [
    { n: "New stone", yr: 1.5, min: 2000, max: 30000, t: 2, d: "The timber comes down and the stone goes up. The masons' children carry the water.", floor: 40, fav: 2, op: 8, ren: 3 },
    { n: "Towers and a paved street", yr: 4, min: 8000, max: 90000, t: 4, d: "Water that comes to the house, and a gate you'd want to be seen riding through.", floor: 55, fav: 3, op: 12, ren: 8 },
    { n: "The best in the realm", yr: 8, min: 24000, max: 240000, t: 6, d: "People will walk for a week to see it, and lie about having been.", floor: 70, fav: 5, op: 18, ren: 20 } ],
  field: [
    { n: "A stone", c: 1500, d: "With the names cut in it, as many as would fit.", bond: 3, ren: 2, x: "A stone with the names cut in it" }, { n: "A pillar", c: 15000, d: "White, and tall enough to be sworn at by carters.", bond: 6, ren: 6, x: "A white pillar" },
    { n: "A tower with a lamp", c: 75000, d: "Somebody climbs up every night and lights it. You can see it from three other places.", bond: 10, ren: 15, x: "A tower, and a lamp that's lit every night" } ],
  grave: [
    { n: "A carved stone", c: 1200, d: "Their name, spelled right.", op: 1, x: "a carved stone" }, { n: "A figure in alabaster", c: 14000, d: "Lying down, with a dog at the feet. The nose is about right.", op: 3, ren: 3, x: "an alabaster figure with a dog at its feet" },
    { n: "A chapel of their own", c: 60000, d: "Coloured glass, two candles, and a roof that will be there when nobody can read the name.", op: 6, ren: 10, x: "a chapel with coloured glass" } ],
  blade: [ { n: "Gold fittings", c: 6000, d: "New guard and pommel. The steel isn't touched.", k: "gilt" }, { n: "Garnets, set in the gold", c: 30000, d: "Red ones, as big as a thumbnail. It's slightly too much.", k: "gems" } ],
  child: [ { n: "A pony", c: 1000, d: "And a field to fall off it in.", love: 12, to: 14, x: "a pony" }, { n: "A ship", c: 12000, d: "With a crew who've been told to say yes to most things.", love: 15, from: 14, x: "a ship" }, { n: "A house in Kingsreach", c: 45000, d: "With a garden, and nobody in it who remembers them small.", love: 22, from: 14, x: "a house in Kingsreach" } ],
  hall: [ { n: "Put it back as it was", c: 9000, d: "The old beams, the old hearth, and the step everybody tripped on. They found the man who'd made it." } ]
};
const near = (s, id) => B.isFallen && B.isFallen(s, id) ? "It has fallen." : (s.realm.threats || []).some(t => t.id === id) ? "There's an army outside it." : (s.realm.hold[id].scar || 0) >= 0.1 ? "It's still mending." : "";
B.raiseCost = (s, id, n) => { const o = L.place[n - 1]; return o ? Math.min(o.max, Math.max(o.min, r100(B.steadyRent(s, id) * 4 * o.yr))) : 0; };
B.raised = (s, id) => { const r = s.realm && s.realm.hold[id]; return r && r.raised ? r.raised.n || 0 : 0; };
const poor = (s, c) => s.gold < c ? `Needs ${fmt(c)} gold.` : "";
// a year of what comes in, for a sense of size
B.yearIn = s => { let n = 0; if (s.realm && s.title >= 4 && B.realmIncome) { const I = B.realmIncome(s); n = (I.gold - (I.wages || 0)) * 4; } return Math.max(0, Math.round(n)); };
B.lastOpen = s => !!s && !s.dead && s.title >= 1 && (s.gold >= 1200 || B.lastDone(s).length > 0);
// everything gold could be turned into tonight: { g, id, z, name, n, d, c, why, gain }
B.lastWays = function (s) {
  const out = [], add = (g, id, z, name, c, why, gain) => { const o = L[g][z - 1]; out.push({ g, id, z, name, n: o.n, d: o.d, c, why: why || poor(s, c), gain }); }; if (s.dead || s.title < 1) return out;
  if (s.realm && s.title >= 4) { const seat = B.seatOf(s), H = B.hearth && B.hearth(s); for (const id of B.direct(s).concat(B.sworn(s)).sort((a, b) => (b === seat) - (a === seat) || (H && b === H.id) - (H && a === H.id) || B.steadyRent(s, b) - B.steadyRent(s, a))) { const r = s.realm.hold[id], z = B.raised(s, id) + 1, o = L.place[z - 1]; if (!o || r.raised && r.raised.go) continue; add("place", id, z, hm(id), B.raiseCost(s, id, z), near(s, id), `After a bad year it comes back to ${o.floor} prosperity by itself. ${r.lord ? `${r.lord.name} won't forget it (+${o.op}).` : `Renown +${o.ren}.`}`); } }
  for (const m of (s.marks || []).filter(m => m.k === "battle" && m.r === "won" && !m.mon).sort((a, b) => B.markWeight(s, b) - B.markWeight(s, a)).slice(0, 4)) { const H = HD(m.at), r = H && s.realm && s.realm.hold[m.at], w = r && r.liege !== "you" && s.realm.houses[r.liege] && s.realm.houses[r.liege].war; L.field.forEach((o, i) => add("field", m.id, i + 1, m.t, o.c, w ? "You're at war with whoever owns the field." : "", `Your men look up when they pass it (+${o.bond}).`)); }
  if (s.fam && s.dyn && B.famOf) { const me = B.famOf(s, s.hero.f), R = s.dyn.rulers.map(r => r.f), kin = B.famIds(s).filter(id => { const p = B.famOf(s, id); return id !== s.hero.f && B.famDead(s, id) && !p.tomb && (R.includes(id) || (p.pa || []).some(q => R.includes(q)) || (p.m || []).some(m => R.includes(m.w))); }).sort((a, b) => R.includes(b) - R.includes(a) || (B.famOf(s, b).d || 0) - (B.famOf(s, a).d || 0)); if (me) for (const id of kin) { const ru = R.includes(id); L.grave.forEach((o, i) => { if (ru || i < 2) add("grave", id, i + 1, B.famOf(s, id).n, o.c, "", ru ? `The houses sworn to you notice (+${o.op}).` : "It isn't for anybody else."); }); } }
  if (s.crown && s.crown.blades) for (const b in s.crown.blades) if (s.crown.blades[b].at === "you" && C.BLADES[b]) { const G = B.bladePage(s, b).log, z = G.some(x => x.k === "gems") ? 3 : G.some(x => x.k === "gilt") ? 2 : 1; if (L.blade[z - 1]) add("blade", b, z, C.BLADES[b].name, L.blade[z - 1].c, "", "It cuts the same. It's on its page, and on the wall."); }
  if (s.dyn && B.kids) for (const k of B.kids(s)) if (k.alive !== false && !k.exiled && !k.gave) { const a = B.kidAge(s, k); L.child.forEach((o, i) => { if (a >= 4 && (o.to == null || a < o.to) && (o.from == null || a >= o.from)) add("child", String(k.id), i + 1, k.name, o.c, "", `${first(k.name)} won't forget it (+${o.love}). One to a child, so choose.`); }); }
  { const H = B.hearth && B.hearth(s); if (H && H.mine && !H.dead && !(s.hh && s.hh.kept)) add("hall", H.id, 1, H.name, L.hall[0].c, "", "It's how you see it when you sit at home. Nothing else changes."); }
  return out;
};
B.lastDo = function (s, g, id, z) {
  const o = B.lastWays(s).find(x => x.g === g && x.id === String(id) && x.z === +z); if (!o) return "That isn't there to be done any more."; if (o.why) return o.why; const D = L[g][z - 1], w = by(s); s.gold -= o.c; s.renown += D.ren && g !== "place" ? D.ren : 0;
  if (g === "place") { const r = s.realm.hold[id], R = r.raised || (r.raised = { n: 0, by: [] }); R.go = { n: +z, left: D.t, w: w.w, ...(w.f ? { f: w.f } : {}) }; return `They've started. ${D.t} seasons, if the frost behaves.`; }
  if (g === "field") { const m = s.marks.find(m => m.id === id); m.mon = { z: +z, ...w }; bond(s, D.bond); chron(s, `Set up ${{ 1: "a stone", 2: "a pillar", 3: "a tower with a lamp in it" }[z]} where ${m.t.replace(/^The /, "the ")} was fought.`, +z > 1); return `It's up. ${+z > 1 ? "Some of the men went to see it, and didn't say much afterwards." : "Somebody's already leaned a spear on it."}`; }
  if (g === "grave") { const p = B.famOf(s, id), H = B.hearth && B.hearth(s), at = p.end && p.end.rest || H && H.id || s.realm && s.title >= 4 && B.seatOf(s) || null; p.tomb = { z: +z, w: w.w, d: w.d, ...(at ? { at } : {}) }; if (s.dyn.rulers.some(r => r.f === id)) { if (s.realm) for (const q of B.sworn(s)) { const l = s.realm.hold[q].lord; l.op = clamp(l.op + D.op, 0, 100); } chron(s, `Gave ${p.n} ${D.x}.`, +z > 1); } return `${first(p.n)} has ${D.x} now${at ? `, at ${lo(at)}` : ""}.`; }
  if (g === "blade") { B.bladeNote(s, id, D.k === "gilt" ? `${w.w} had the guard and pommel made again, in gold.` : `${w.w} had garnets set in the gold.`, D.k); return `${C.BLADES[id].name} is back on its hooks. Everybody's been in to look at it.`; }
  if (g === "child") { const k = B.kids(s).find(k => String(k.id) === String(id)), p = k.f && B.famOf(s, k.f); k.gave = 1; k.love = clamp((k.love == null ? 60 : k.love) + D.love, 0, 100); if (k.resent) k.resent = Math.max(0, k.resent - 20); if (p) (p.got = p.got || []).push({ t: D.x, w: w.w, d: w.d }); chron(s, `Gave ${k.name} ${D.x}.`, false); return +z === 1 ? `${first(k.name)} has named it, and won't say what.` : `${first(k.name)} read the paper twice, and then came and stood next to you for a while.`; }
  (s.hh || (s.hh = {})).kept = w; chron(s, `Put the hall at ${lo(id)} back as it was.`, false); return "It smells right. You hadn't expected that.";
};
// the work goes on by itself, and a place that's been raised doesn't stay down for long
B.lastSeason = function (s) {
  if (s.realm) for (const id in s.realm.hold) { const r = s.realm.hold[id], R = r.raised; if (!R) continue;
    if (R.go) { if (r.liege !== "you" || B.isFallen && B.isFallen(s, id)) { delete R.go; continue; } if (!near(s, id) && --R.go.left <= 0) { const o = L.place[R.go.n - 1], G = R.go; R.n = G.n; R.by.push({ n: G.n, w: G.w, ...(G.f ? { f: G.f } : {}), d: B.date(s) }); delete R.go; fav(s, o.fav); s.renown += o.ren; if (r.lord) r.lord.op = clamp(r.lord.op + o.op, 0, 100); say(s, `${hm(id)}: ${o.n.toLowerCase()}, finished. ${R.n === 3 ? "They've opened the gate, and people are just walking about in it with their mouths open." : "The masons have gone, and it's very quiet."}`); chron(s, R.n === 3 ? `Rebuilt ${lo(id)} from the ground up, the best in the realm.` : R.n === 2 ? `Gave ${lo(id)} towers and a paved street.` : `Raised ${lo(id)} in new stone.`, R.n > 2); } }
    const fl = R.n && L.place[R.n - 1].floor; if (fl && r.liege === "you" && !near(s, id) && B.prosOf(s, id) < fl) r.pros = Math.min(fl, B.prosOf(s, id) + 4); }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead && s.realm) B.lastSeason(s); return r; };
// what's been done, and by whom, newest first
B.lastDone = function (s) {
  const out = [], yr = d => { const m = /year (\d+)/.exec(d || ""); return m ? +m[1] : 0; }, add = (t, w, d) => out.push({ t, w, d, y: yr(d) }); if (s.realm) for (const id in s.realm.hold) for (const b of (s.realm.hold[id].raised || { by: [] }).by) add(`${hm(id)}: ${L.place[b.n - 1].n.toLowerCase()}`, b.w, b.d);
  for (const m of s.marks || []) if (m.mon) add(`${L.field[m.mon.z - 1].x}, for ${m.t.replace(/^The /, "the ")}`, m.mon.w, m.mon.d); if (s.fam) for (const id in s.fam.p) { const p = s.fam.p[id]; if (p.tomb) add(`${first(p.n)}: ${L.grave[p.tomb.z - 1].x}`, p.tomb.w, p.tomb.d); for (const g of p.got || []) add(`${first(p.n)}: ${g.t}`, g.w, g.d); }
  if (s.steel && s.steel.p) for (const b in s.steel.p) if (C.BLADES[b]) for (const x of s.steel.p[b].log) if (x.k === "gilt" || x.k === "gems") add(`${C.BLADES[b].name}: ${x.k === "gilt" ? "gold fittings" : "garnets"}`, "", x.d); if (s.hh && s.hh.kept) { const H = B.hearth && B.hearth(s); add(`The hall${H ? ` at ${H.name.replace(/^The /, "the ")}` : ""}, as it was`, s.hh.kept.w, s.hh.kept.d); }
  return out.sort((a, b) => b.y - a.y);
};
B.raisedText = (s, id) => { const R = s.realm && s.realm.hold[id] && s.realm.hold[id].raised; if (!R) return ""; const b = R.by[R.by.length - 1]; return [b ? `${L.place[b.n - 1].n} · ${b.w} · ${b.d}` : "", R.go ? `Masons at work: ${L.place[R.go.n - 1].n.toLowerCase()}, ${R.go.left} season${R.go.left === 1 ? "" : "s"} to go` : ""].filter(Boolean).join(". "); };
// for the sims: somebody who likes building, and keeps a year and a half's income by
B.quietSpend = function (s) { let sp = 0; for (let i = 0; i < 6; i++) { const keep = Math.max(3000, B.yearIn(s) * 1.5), o = B.lastWays(s).filter(o => !o.why && s.gold - o.c >= keep).sort((a, b) => b.c - a.c)[0]; if (!o) break; const g = s.gold; B.lastDo(s, o.g, o.id, o.z); if (s.gold === g) break; sp += g - s.gold; } return sp; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
