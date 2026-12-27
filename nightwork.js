/* v8.0.0 (Renzio: marching is one plan). The night before you march, some of your dead can go ahead of the army, on the errands they already know: see how
   the enemy will stand, fire the stores, or visit the lord in his bed. Same people, same odds, same mana and same trouble if they're seen (intrigue.js,
   shadows.js); the only new thing is that they come back before the battle and not next season. Whoever goes isn't in the battle. What they did is said
   before it starts, and the war table shows it (film.js: burn, knife, eyes). */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, cap, he } = X;
C.TONIGHT = { scout: "Scout their line", sabotage: "Fire their stores", assassinate: "Kill their lord" };
const key = (s, k, id) => k === "sabotage" ? "h:" + s.realm.hold[id].liege : "x:" + id, dead = o => o.dead || o.shadow;
const can = (s, k, id) => { const r = s.realm.hold[id], I = s.intr; return k === "scout" ? !(B.hasIntel(s, r.liege) || I.scouted[id] > s.turn) : k === "sabotage" ? !(I.sab[r.liege] > s.turn - 4) : !!r.lord && !(C.HOLDINGS[id].seat && C.HOUSES[r.liege]); };   // (a great house's head, or a king, isn't somebody you visit on the way)
// the army's going there anyway: a lord you could never have sent for from home is in reach tonight
let NOW = null; const _mt = B.missionTargets; B.missionTargets = function (s, type) { const L = _mt.apply(this, arguments), r = NOW && type === "assassinate" && s.realm.hold[NOW]; if (r && r.lord && r.liege !== "you" && !L.some(t => t.key === "x:" + NOW)) L.push({ key: "x:" + NOW, name: `${r.lord.name} of ${C.HOLDINGS[NOW].name}`, house: r.liege, hard: 0 }); return L; };
const tonight = (id, f) => { NOW = id; try { return f(); } finally { NOW = null; } };
// what could be done tonight, and who'd go. chosen: the ones already picked, who can't be in two places
B.nightWork = function (s, id, chosen) {
  if (NOW !== id) return tonight(id, () => B.nightWork(s, id, chosen)); if (!s.origin || !s.intr || s.title < 4 || !s.realm || !s.realm.hold[id] || s.realm.hold[id].liege === "you") return []; const gone = new Set(), pick = (k) => { const L = B.operatives(s, k).filter(o => dead(o) && !gone.has(o.ref)).map(o => ({ o, p: B.missionOdds(s, k, o.ref, key(s, k, id)) || 0 })).filter(x => x.p > 0.05).sort((a, b) => b.p - a.p)[0]; return L ? { k, name: C.TONIGHT[k], ref: L.o.ref, who: L.o.shadow ? "A shadow" : L.o.name.replace(/ \([^)]*\)$/, ""), p: L.p, mana: B.misMana(s, k, key(s, k, id), L.o) } : null; };
  const K = Object.keys(C.TONIGHT).filter(k => can(s, k, id)), on = (chosen || []).filter(k => K.includes(k)), out = {}; for (const k of on) { const w = pick(k); if (w) { gone.add(w.ref); out[k] = { ...w, on: 1 }; } } for (const k of K) if (!out[k]) { const w = pick(k); if (w) out[k] = w; } return K.map(k => out[k]).filter(Boolean); };
B.goTonight = function (s, id, chosen) {
  if (NOW !== id) return tonight(id, () => B.goTonight(s, id, chosen)); const did = []; for (const w of B.nightWork(s, id, chosen).filter(w => w.on)) { const I = s.intr, k = key(s, w.k, id), old = s.realm.hold[id].lord, n = I.missions.length, r = B.sendMission(s, w.k, w.ref, k), m = I.missions[n]; if (!m) { if (r) X.say(s, r); continue; }
    I.missions.splice(n, 1); m.tonight = 1; const ok0 = (I.st.ok || {})[w.k] || 0; B.resolveMission(s, m); did.push({ k: w.k, who: w.who, ok: ((I.st.ok || {})[w.k] || 0) > ok0 ? 1 : 0, ...(w.k === "assassinate" && old ? { n: old.name } : {}) }); }
  return did; };
const SHOW = { scout: "eyes", sabotage: "burn", assassinate: "knife" };
B.showTonight = function (s, did) { const b = s.pending, L = (did || []).filter(d => d.ok); if (!L.length || !b || b.type !== "battle") return; for (const d of L) { (b.arts = b.arts || []).push({ k: SHOW[d.k], r: 1, who: d.who });
  if (d.k === "scout") { b.log = b.log.filter(l => !/^Your agents told you/.test(l)); b.known = 1; b.scouted = 1; b.log.push(`${d.who} walked down their line in the night, and counted it: ${C.TACTICS[b.tThem].name.toLowerCase()}.`); }
  if (d.k === "sabotage") { b.morale.them -= 6; b.log.push(`Their stores are still burning. Nobody over there has had breakfast. ${d.who} did that.`); }
  if (d.k === "assassinate") { b.morale.them -= 12; b.log.push(`${d.n} was found this morning, and they've lined up without ${d.n.startsWith("Lady") ? "her" : "him"}. ${d.who} was there and back before the moon was down.`); } } };
if (typeof module !== "undefined") module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
