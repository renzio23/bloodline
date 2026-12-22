/* v5.5.0: what a blade has been through (Renzio's list: "a blade's maker, bearers, theft, recovery, disputed inheritance, last resting
   place"). Every starfall blade keeps a page from now on: who carried it, how many battles it won in whose hand, who took it from whom.
   Somebody whose father carried it may come and ask. When a ruler dies it can go into the ground with them, and stay there, until
   somebody in the family is desperate enough, or it's the kind of year when nobody would blame them.
   s.steel = { p: {blade: {log: [{d,t}], by: [{n, w}]}}, at: {blade: where}, ln: {blade: lord}, grave: {blade: {who, at}}, hand, ruler }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, pick, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const hm = id => C.HOLDINGS[id].name.replace(/^the /, "The "), P = s => (s.evArg || []), bn = b => C.BLADES[b] ? C.BLADES[b].name : b, first = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady) /, "").split(" ")[0];
const Z = s => s.steel || (s.steel = { p: {}, at: {}, ln: {}, grave: {} }), page = (s, b) => Z(s).p[b] || (Z(s).p[b] = { log: [], by: [] });
const note = (s, b, t) => { const L = page(s, b).log; L.push({ d: B.date(s), t }); if (L.length > 12) L.splice(1, 1); };
const held = (s, at) => { const m = /^(cap|pil):(.+)$/.exec(at || ""); if (!m) return ""; if (m[1] === "pil") { const w = ((s.court && s.court.wall) || []).find(w => String(w.id) === m[2]); return w ? w.name : ""; } const c = (s.companies || []).find(c => c.captain && (c.captain.blade || "") && s.crown.blades[c.captain.blade] && s.crown.blades[c.captain.blade].at === at) || (s.companies || []).find(c => String(c.id) === m[2]); return c && c.captain ? c.captain.name : ""; };
B.bladePage = (s, b) => { const p = s.steel && s.steel.p[b]; return p ? { log: p.log, by: p.by.filter(x => x.w > 0) } : { log: [], by: [] }; };
B.bladeGrave = (s, b) => (s.steel && s.steel.grave && s.steel.grave[b]) || null;

/* what changed hands since last season, told once, from what's true now */
function watch(s) {
  const z = Z(s), A = s.crown.blades, me = B.heroName(s); for (const b in A) { if (!C.BLADES[b]) continue; const now = A[b].at, was = z.at[b], isH = C.HOLDINGS[now];
    if (was !== undefined && was !== now) { const lord = z.ln[b], wh = C.HOLDINGS[was], who = held(s, now);
      if (now === "you") note(s, b, wh ? `${me} took it from ${lord || hm(was)}${lord ? `, at ${hm(was)}` : ""}.` : was === "taken" || was === "nowhere" ? `${me} got it back.` : was === "lost" ? `${me} brought it back to the light.` : /^(cap|pil)/.test(was) ? `It came back to ${me}.` : was === "grave" ? `Taken up again, out of the ground, by ${me}.` : `It came to ${me}.`);
      else if (who) note(s, b, `${me} gave it to ${who}.`); else if (now === "taken") note(s, b, `Taken from ${me}.`); else if (now === "nowhere") note(s, b, "Nobody knows where it went."); else if (isH) note(s, b, `Carried by ${B.lordName(s, now)}, of ${hm(now)}.`);
      if (now === "you" && wh && !C.BLADES[b].forged) { const h = s.realm.hold[was]; page(s, b).from = { id: was, lord: lord || "", h: z.lh && z.lh[b] || h.liege, at: s.turn }; } }
    else if (was === undefined && C.BLADES[b].forged && now === "you") note(s, b, `Forged for ${me}.`);
    z.at[b] = now; if (isH) { z.ln[b] = B.lordName(s, now); (z.lh = z.lh || {})[b] = s.realm.hold[now].liege; } }
}
// battles won with it in the hand
const _obe = B.onBattleEnd; B.onBattleEnd = function (s, b) { const r = _obe ? _obe.apply(this, arguments) : undefined; if (b && b.result === "won" && s.crown && s.realm && C.BLADES[s.hero.blade] && !b.led) tally(s, s.hero.blade, B.heroName(s)); return r; };
const tally = (s, b, n) => { const L = page(s, b).by, x = L.find(x => x.n === n); if (x) x.w++; else { L.push({ n, w: 1 }); if (L.length > 8) L.shift(); } };

/* ================= whose it was ================= */
const claim = s => { const b = P(s)[0], p = b && s.steel && s.steel.p[b]; return p && p.from && s.crown.blades[b].at === "you" && C.HOLDINGS[p.from.id] ? { b, f: p.from, c: p.ask } : null; };
const kin = (s, f) => { const sur = first(String(f.lord).split(" ").slice(-1)[0]), g = f.lord.length % 2 ? "f" : "m"; return { sex: g, name: `${pick(s, C.NAMES[g])} ${sur}` }; };
ev({ id: "st_claim", wait: 1, valid: s => { const c = claim(s); return !!(c && c.c); }, title: s => `Whose ${bn(claim(s).b)} was`,
  text: s => { const { b, f, c } = claim(s), n = Math.max(1, Math.round((s.turn - f.at) / 4)), q = c.sex === "f" ? "she" : "he"; return `There's somebody at the gate, on foot, with a good scabbard and nothing in it.\n\n"${c.name}," ${q} says. "${f.lord} was my ${c.sex === "f" ? "father" : "uncle"}. You'll remember ${bn(b)}." ${cap(q)}'s ${n < 5 ? "about nineteen" : "not much over twenty"}. ${n === 1 ? "It's a year" : `It's ${n} years`} since it came to you from ${hm(f.id)}, and ${q}'s walked here with an empty scabbard the whole way, so that people would ask. ${s.hero.blade === b ? `${cap(q)} doesn't look at your belt. ${cap(q)} isn't looking at it very hard.` : ""}\n\n"I'd like it back," says ${c.name}. "I haven't got anything to give you for it. I thought I'd say that first."`; },
  choices: s => { const { b, f, c } = claim(s), h = f.h, W = C.HOUSES[h] && s.realm.houses[h], q = c.sex === "f" ? "she" : "he", home = s.realm.hold[f.id], mine = home.liege === "you" && !home.lord, done = s2 => { const p = page(s2, b); delete p.from; delete p.ask; }; return [
    { t: "Give it back", hint: `${bn(b)} goes home${mine ? `, in ${first(c.name)}'s hand` : ` to ${hm(f.id)}`}. Renown +12.${W ? ` House ${C.HOUSES[h].name} +25.` : ""}`, go: s2 => { done(s2); if (s2.hero.blade === b) s2.hero.blade = B.bladesAt(s2, "you").find(x => x !== b) || null; s2.crown.blades[b].at = mine ? "nowhere" : f.id; Z(s2).at[b] = s2.crown.blades[b].at; note(s2, b, `${B.heroName(s2)} gave it back to ${c.name}, who asked.`); s2.renown += 12; if (W) W.op = clamp(W.op + 25, -100, 100); chron(s2, `Gave ${bn(b)} back to ${c.name}, whose family it was.`, true); return `You hold it out, flat, on both hands. It takes ${first(c.name)} a moment to understand. ${cap(q)} puts it in the scabbard, and it's a very small sound, for something that's taken that long.\n\n"I had a whole speech," ${q} says.`; } },
    { t: "\"Show me you can carry it.\"", hint: `First blood, in the yard. Win, and ${q} serves you, and it stays. Lose, and it's ${c.sex === "f" ? "hers" : "his"}.`, req: s2 => s2.hero.hp < B.maxHp(s2) * 0.4 ? "You're too hurt to fight." : null, go: (s2, H) => { H.fight(s2, "knight", 0.9, `${c.name} borrows a sword from your own guard, and thanks him for it.`, "st_claim", { noCost: 1 }); return "The yard empties. Everybody's at a window."; } },
    { t: "It was paid for", hint: `It stays.${W ? ` House ${C.HOUSES[h].name} −15.` : ""} Renown −3.`, go: s2 => { done(s2); if (W) W.op = clamp(W.op - 15, -100, 100); s2.renown = Math.max(0, s2.renown - 3); note(s2, b, `${c.name} came for it, and was sent away.`); return `"Yes," says ${c.name}, "I was there." ${cap(q)} goes back down the road. ${cap(q)} doesn't take the scabbard. It's leaning against your gatepost in the morning, and nobody likes to be the one to bring it in.`; } }]; },
  after(s, H, r) { const x = claim(s); if (!x) return ""; const { b, f, c } = x, p = page(s, b), q = c.sex === "f" ? "she" : "he"; delete p.from; delete p.ask;
    if (r === "won") { const co = (s.companies || []).find(c => c.captain && !c.band && !c.levy); if (co) { const k = B.newCaptain(s, { traits: 1, bond: 45 }); k.name = c.name; k.sex = c.sex; k.sword = Math.max(3, k.sword || 0); (co.lts = co.lts || []).push(k); } note(s, b, `${B.heroName(s)} kept it, at first blood, against ${c.name}.`); chron(s, `Beat ${c.name} at first blood for ${bn(b)}.`, true); return `It's a cut on the arm, and it's clean. ${c.name} looks at it, and then laughs, out of breath. "Well, it still works," ${q} says. ${co ? `${cap(q)} asks if there's any chance of supper, and by the end of supper ${q}'s a lieutenant in ${co.name}, and has been told off for sitting in somebody's place.` : `${cap(q)} stays to supper, and goes home in the morning lighter by one grievance.`}`; }
    if (s.hero.blade === b) s.hero.blade = B.bladesAt(s, "you").find(x => x !== b) || null; const mine = s.realm.hold[f.id].liege === "you" && !s.realm.hold[f.id].lord; s.crown.blades[b].at = mine ? "nowhere" : f.id; Z(s).at[b] = s.crown.blades[b].at; note(s, b, `${c.name} won it back at first blood from ${B.heroName(s)}.`); chron(s, `Lost ${bn(b)} at first blood to ${c.name}, whose family it was.`, true); return `First blood, and it's yours. You unbuckle ${bn(b)} yourself. ${c.name} takes it with both hands, shaking. "I didn't think that would work," ${q} says.`; } });

/* ================= into the ground ================= */
ev({ id: "st_rest", valid: s => { const b = P(s)[0]; return !!(b && s.crown.blades[b] && s.crown.blades[b].at === "you" && C.BLADES[b]); }, title: s => `${bn(P(s)[0])}, on the lid`,
  text: s => { const b = P(s)[0], o = s.steel.hand, p = B.bladePage(s, b), x = p.by.find(x => x.n === o.full || x.n === o.name); return `They've laid ${o.name} out in the chapel, with ${bn(b)} down the middle and both hands on it, because that's how it's done. ${x ? `It won ${x.w} ${x.w === 1 ? "battle" : "battles"} in ${o.sex === "f" ? "her" : "his"} hand, and there's` : "There's"} a place worn on the grip where a thumb went.\n\nIn the morning they'll close it. Before that, somebody has to lift the hands off, and it has to be you. Or it doesn't have to be done.`; },
  choices: s => { const b = P(s)[0], o = s.steel.hand; return [
    { t: "Take it up", hint: `You carry ${bn(b)}.`, go: s2 => { s2.hero.blade = b; note(s2, b, `${B.heroName(s2)} took it from ${o.name}'s hands.`); return `They're cold, and they don't want to let go, which is only what hands do. You say sorry. ${bn(b)} is heavier than it was when you were allowed to hold it as a child, which can't be right.`; } },
    { t: "Let it lie", hint: `${bn(b)} goes into the ground with ${o.sex === "f" ? "her" : "him"}. Your sworn lords think better of you (+6), and so do your people. Renown +15. It can be dug up again, but people would hear.`, go: s2 => { s2.crown.blades[b].at = "grave"; Z(s2).at[b] = "grave"; Z(s2).grave[b] = { who: o.name, at: s2.turn }; if (s2.hero.blade === b) s2.hero.blade = B.bladesAt(s2, "you")[0] || null; for (const id of B.sworn(s2)) { const l = s2.realm.hold[id].lord; l.op = clamp(l.op + 6, 0, 100); } if (s2.pop != null) s2.pop = clamp(s2.pop + 5, 0, 100); s2.renown += 15; note(s2, b, `Buried with ${o.name}.`); chron(s2, `${bn(b)} was buried with ${o.name}.`, true); return `You tuck the blanket in, which is a ridiculous thing to do. Then they put the lid on. There are people outside who've walked two days, and when they hear that it went in with ${o.sex === "f" ? "her" : "him"}, there's a sort of sigh all down the hill.`; } }]; } });
B.canUnbury = (s, b) => !B.bladeGrave(s, b) || s.crown.blades[b].at !== "grave" ? "It isn't there." : s.siege ? "Not in the middle of a siege." : "";
B.unbury = function (s, b) {
  const w = B.canUnbury(s, b); if (w) return w; const g = B.bladeGrave(s, b), dark = B.gloamActive(s); delete s.steel.grave[b]; s.crown.blades[b].at = "you"; if (!s.hero.blade) s.hero.blade = b; Z(s).at[b] = "you"; note(s, b, `Taken up out of ${g.who}'s grave by ${B.heroName(s)}${dark ? ", when the dead were walking" : ""}.`); chron(s, `Opened ${g.who}'s grave for ${bn(b)}.`, true);
  if (dark) return `It's snowing, and nobody says anything. ${s.hero.name === g.who ? "" : `You explain it to ${g.who} while you dig, out loud, and nobody laughs.`} ${bn(b)} comes up as bright as it went in. There are two hundred people standing in the dark with their hats off. "${first(g.who)} would've come and brought it," somebody says, "if you'd asked." It isn't really a joke, this year.`;
  s.infamy += 8; for (const id of B.sworn(s)) { const l = s.realm.hold[id].lord; l.op = clamp(l.op - 6, 0, 100); } if (s.pop != null) s.pop = clamp(s.pop - 5, 0, 100); return `You do it at night, with two men who've been paid. ${bn(b)} comes up as bright as it went in. By noon it's in every market between here and the sea. (Infamy +8. Your sworn lords −6, and your people think less of you.)`;
};

/* ================= seasons ================= */
B.steelSeason = function (s) {
  if (!s.crown || !s.crown.blades || !s.realm) return; const z = Z(s), me = s.hero.name, full = B.heroName(s);
  // a ruler has died with it on
  if (z.hand && z.hand.name !== me && s.crown.blades[z.hand.b] && s.crown.blades[z.hand.b].at === "you") { const R = s.dyn && s.dyn.rulers || [], o = R[R.length - 2]; if (o && o.name === z.hand.name && o.died !== "Stepped down" && s.turn - (o.to || 0) <= 2) { s.queue.push(`st_rest:${z.hand.b}`); z.keep = s.turn; } }
  watch(s);
  if (!s.queue.some(q => /^st_rest/.test(q))) z.hand = s.hero.blade && s.crown.blades[s.hero.blade] && s.crown.blades[s.hero.blade].at === "you" ? { b: s.hero.blade, name: me, full, sex: s.hero.sex } : null;
  for (const b in z.p) { const p = z.p[b]; if (p.from && !p.ask && p.from.lord && s.crown.blades[b] && s.crown.blades[b].at === "you" && s.turn - p.from.at >= 12 && B.doorFree(s) && chance(s, 0.08)) { B.doorTake(s); p.ask = kin(s, p.from); s.queue.push(`st_claim:${b}`); break; } }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead) B.steelSeason(s); return r; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
