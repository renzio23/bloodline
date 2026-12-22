/* v5.5.0: home again (Renzio's list: "rights after exile and restoration"). A keep of yours that was taken, and is won back, still has
   the people in it. Some of them opened a gate. Most of them cooked dinner. You decide how much you want to know.
   Losing the last one is Astra's exile (lineage.js: shelter, a debt, a claim, all under the privy seal). Here it gets a night at a
   crossroads and a night with the hills lit; the terms and the record (s.seals.exile) are the same ones.
   s.home = { lost: {id: {h, at}}, seen: {id: turn}, mine: [ids held yourself last season], lit }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const hm = id => C.HOLDINGS[id].name.replace(/^the /, "The "), HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, P = s => (s.evArg || []), Z = s => s.home || (s.home = { lost: {}, seen: {} }), W = (s, h) => s.realm.houses[h];
const YR = n => n < 4 ? "less than a year" : n < 8 ? "a year" : `${Math.floor(n / 4)} years`, pros = (r, n) => { if (r.pros != null) r.pros = clamp(r.pros + n, 0, 100); };

/* ================= the people who stayed ================= */
const back = s => { const id = P(s)[0], r = id && s.realm && s.realm.hold[id]; return r && r.liege === "you" && s.home && s.home.now && s.home.now.id === id ? { id, r, h: s.home.now.h, n: s.home.now.n } : null; };
ev({ id: "hm_back", wait: 1, valid: s => !!back(s), title: s => `Who was at ${hm(back(s).id)}`,
  text: s => { const { id, h, n } = back(s); return `${hm(id)} is yours again. It was House ${HN(h)}'s for ${YR(n)}, and somebody has whitewashed the hall.\n\nThe household's drawn up in the yard, in order of height, because nobody could think of another order. They cooked for you, and then they cooked for them. A boy's holding a cat that didn't use to be there. The steward has the keys on a cushion. He's got two cushions, you notice. He must have wondered which.\n\nNobody says anything. Somebody opened that gate, the night it went, and everybody in the yard knows who, and every one of them is looking at a different piece of the sky.`; },
  choices: s => { const { id, h, n } = back(s); return [
    { t: "\"What's for dinner?\"", hint: `Nobody will be asked. ${hm(id)} recovers faster (prosperity +8), and your people hear about it (favour +4).`, go: s2 => { pros(s2.realm.hold[id], 8); if (s2.pop != null) s2.pop = clamp(s2.pop + 4, 0, 100); delete Z(s2).now; chron(s2, `Came home to ${hm(id)}, and asked no questions.`, true); return `There's a silence, and then a woman at the back says, "Mutton," and starts crying, and it goes along the whole line like wind through barley. It's very good mutton. Halfway through it the smith gets up, and stands there, and sits down again, and that's all anybody ever learns about the gate.`; } },
    { t: "\"Who opened the gate?\"", hint: `You'll be told. An example, and the garrison sleeps better: +60 men, and your lords are warier of you (sworn −2). Infamy +4.`, go: s2 => { const r = s2.realm.hold[id]; r.gar = (r.gar || 0) + 60; s2.infamy += 4; for (const x of B.sworn(s2)) { const l = s2.realm.hold[x].lord; l.op = clamp(l.op - 2, 0, 100); } delete Z(s2).now; chron(s2, `Hanged a man at ${hm(id)} for opening the gate.`, true); return `It's the smith. He says so himself, before anyone else has to. His daughter was on the wrong side of it, he says. She'd gone out for the goat. He couldn't leave her out there. There were four hundred men behind her, and he saw them, and he opened it.\n\nIt's done by noon. The daughter's about eleven. She's kept the goat.`; } },
    { t: `Keep what they did well`, hint: `House ${HN(h)}'s steward left good books. ${Math.max(80, Math.round(B.steadyRent(s, id)))} gold from what they'd put by, and prosperity +3. Some of your people don't like it (favour −2).`, go: s2 => { const g = Math.max(80, Math.round(B.steadyRent(s2, id))); s2.gold += g; pros(s2.realm.hold[id], 3); if (s2.pop != null) s2.pop = clamp(s2.pop - 2, 0, 100); delete Z(s2).now; chron(s2, `Took ${hm(id)} back, and kept the other house's books.`, false); return `They'd mended the mill. They'd found out why the well tasted. There's a page, in a neat hand, headed Things Which Were Wrong When We Came, and it's two sides long, and you know every one of them. You keep the page. (${g} gold.)`; } }]; } });

/* ================= nothing left but the name ================= */
const EX = s => s.seals && s.seals.exile;
B.landless = s => !!(s.realm && s.title >= 4 && !B.mineAll(s).length);
// whose door is open, and why: the same houses, on the same terms, as the privy seal offers
B.sanctuary = function (s) {
  const a = EX(s), sp = B.spouse(s), kin = sp && !sp.dead && !sp.held ? sp.house : s.dyn && s.dyn.dowager ? s.dyn.dowager.house : null; if (!a) return [];
  const L = Object.keys(C.HOUSES).filter(h => { const w = W(s, h); return h !== a.h && w && !w.war && B.houseHoldings(s, h).some(id => !B.isFallen(s, id)) && (h === kin || w.op >= 35); }).sort((x, y) => (y === kin) - (x === kin) || W(s, y).op - W(s, x).op).slice(0, 3);
  return L.map(h => ({ k: h, why: h === kin ? "your family's people" : `they think well of you (${Math.round(W(s, h).op)})` })).concat({ k: "camp" });
};
ev({ id: "hm_out", valid: s => B.landless(s) && !!EX(s) && !EX(s).host && !EX(s).refused, title: "Nothing with a door",
  text: s => { const k = s.dyn ? B.kids(s).find(k => k.alive && !k.out && B.kidAge(s, k) >= 3 && B.kidAge(s, k) < 14) : null, n = B.men(s); return `You count it up at a crossroads, on your fingers, and don't need any of them. There isn't a keep in the realm that's yours.\n\nYou've still got the name. You've got ${n ? `${fmt(n)} ${n === 1 ? "man who is" : "men who are"} pretending to be looking at the horses` : "a horse"}, and a box of deeds to places with other people in them. ${hm(EX(s).id)} is on the top. ${k ? `"Where are we sleeping?" says ${k.name.split(" ")[0]}, who's only asking.` : "It's getting dark, and it does that whoever you are."}`; },
  choices: s => B.sanctuary(s).map(d => d.k === "camp" ? { t: "Sleep where the men sleep", hint: "No debt to anybody. Renown +10 when you've a roof again.", go: s2 => { EX(s2).refused = true; chron(s2, "Lost every keep, and slept in the camp with the men.", true); return "Nobody says anything about it. There's a place by the fire, which there wasn't a moment ago, and a bowl. Somebody's put salt in it. Later on, when they think you're asleep, one of them comes over and moves your boots nearer to the warm."; } }
    : { t: `Knock at House ${HN(d.k)}'s door`, hint: `${cap(d.why)}. 120 gold and 180 food now. When you've a roof again it's 200 gold back, or their opinion −40.`, go: s2 => { EX(s2).host = d.k; s2.gold += 120; s2.food += 180; chron(s2, `Lost every keep, and was taken in by House ${HN(d.k)}.`, true); return `They've kept supper. Somebody must have ridden ahead. You're put on the right hand of the high seat, and everybody's extremely kind, and nobody mentions it, and it's the worst dinner of your life. In the morning there's bread for a month, and a purse, and a paper to sign, because they're kind, not stupid. "Bring it back," says ${C.HOUSES[d.k].head}, "or don't. But go home."`; } }) });
ev({ id: "hm_home", valid: s => !!(s.home && s.home.lit && s.realm && s.realm.hold[s.home.lit.id].liege === "you"), title: "Lights on the hills",
  text: s => { const o = s.home.lit, A = EX(s), n = s.turn - o.at; return `You've got a door again. It's ${hm(o.id)}'s, and it's hanging off, and you can hardly get it open for the people.\n\nThey've been coming in since it got dark. They saw a light in a window. There are shepherds, and somebody's grandmother, and men who've plainly been keeping a spear in the thatch for ${YR(n)}. They've brought bread, as if you might not have any. ${A && A.host ? `A rider from House ${HN(A.host)} is at the back, not wanting to be thanked.` : "The company's standing along the wall, trying to look as though it had never been in doubt."}`; },
  choices: s => { const c = s.companies.filter(c => !c.band && !c.levy).sort((a, b) => b.men - a.men)[0]; return [
    { t: "Keep the spears", hint: `The men with the spears stay: +150 in ${c ? c.name : `${hm(s.home.lit.id)}'s garrison`}.`, go: s2 => { const o = s2.home.lit; if (c) c.men += 150; else s2.realm.hold[o.id].gar = (s2.realm.hold[o.id].gar || 0) + 150; delete s2.home.lit; chron(s2, `Came home to ${hm(o.id)}, with the hills lit.`, true); return "You'd meant to say something. In the end you just go round, all of them, and it takes until morning, and you find out that you know more of their names than you'd thought. The ones with spears have already found where the spears go."; } },
    { t: "Eat with them, and send them home to their sheep", hint: `Renown +15.${s.pop != null ? " Your people's favour +6." : ""}`, go: s2 => { const o = s2.home.lit; s2.renown += 15; if (s2.pop != null) s2.pop = clamp(s2.pop + 6, 0, 100); delete s2.home.lit; chron(s2, `Came home to ${hm(o.id)}, with the hills lit, and sent everyone home with bread.`, true); return "There's a table, if you count the door. The grandmother sits at the head of it because nobody can think of a way to stop her. She says it was better in your grandfather's time, and then she says that it wasn't, and pats your hand. They go home by twos and threes. You can see the lanterns for an hour."; } }]; } });

/* ================= what's lost, and seasons ================= */
const _ne = B.noteExile; B.noteExile = function (s, id, h) { const r = _ne.apply(this, arguments), last = String((s.report || [])[(s.report || []).length - 1] || "");
  if (s.title >= 4 && !s.dead && s.home && (s.home.mine || []).includes(id) && C.HOUSES[h] && !/opened the gates/.test(last)) s.home.lost[id] = { h, at: s.turn };   // a castellan who sold the gate has been named already
  return r; };
B.homeSeason = function (s) {
  if (s.title < 4) return; const z = Z(s), now = B.direct(s), A = EX(s);
  if (B.landless(s)) { if (A && !A.host && !A.refused && !s.queue.includes("hm_out")) s.queue.push("hm_out"); if (A) z.away = { at: z.away ? z.away.at : s.turn }; }
  else if (z.away) { const id = z.lost[(A || {}).id] && now.includes(A.id) ? A.id : now[0]; if (id) { z.lit = { id, at: z.away.at }; delete z.lost[id]; z.seen[id] = s.turn; s.queue.push("hm_home"); } delete z.away; }
  for (const id in z.lost) { const L = z.lost[id], r = s.realm.hold[id]; if (r.liege !== "you") continue; delete z.lost[id];
    if (!r.lord && s.turn - L.at >= 2 && !(z.seen[id] && s.turn - z.seen[id] < 80) && !(z.last && s.turn - z.last < 24) && !s.queue.some(q => /^hm_/.test(q))) { z.seen[id] = z.last = s.turn; z.now = { id, h: L.h, n: s.turn - L.at }; s.queue.push(`hm_back:${id}`); } }
  z.mine = now;
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead && s.realm) B.homeSeason(s); return r; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
