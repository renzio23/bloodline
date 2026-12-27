/* v7.9.2 (Renzio, 26 Dec 2026: on a keep he only saw March, Send a lord, Turn and Ward): every way there already is to win one lord over, in one list.
   Nothing here is a new way and nothing is worked out twice: each line reads its chance, price and time from the function its own page uses.
   BL.winWays(s, id) changes nothing and rolls nothing. A way that can't happen at all isn't in the list; one that nearly can has a `why`.
   Somebody without the Mind is never told there's such a thing. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, fmt } = X, cap = t => t.charAt(0).toUpperCase() + t.slice(1), pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, pct = p => `${Math.round(p * 100)}%`, span = I => I.exact ? pct(I.p) : `${Math.round(I.lo * 100)}–${Math.round(I.hi * 100)}%`;
const fresh = (s, L) => L.read != null && s.turn - L.read <= 4;
B.winHead = (s, id) => { const r = s.realm && s.realm.hold[id], H = C.HOLDINGS[id]; return !!(r && H && H.seat && C.HOUSES[r.liege] && C.HOUSES[r.liege].seat === id); };
// is there anybody here to win over? (a great house's seat counts: its own page says what works on him)
B.canWin = (s, id) => { const r = s.realm && s.realm.hold[id]; return !!(s.title >= 4 && r && C.HOUSES[r.liege] && !B.isFallen(s, id) && (r.lord || B.winHead(s, id))); };
B.winWays = function (s, id) {
  if (!B.canWin(s, id)) return null;
  const r = s.realm.hold[id], h = r.liege, H = C.HOUSES[h], W = s.realm.houses[h] || {}, head = !!C.HOLDINGS[id].seat, L = r.lord && !head ? r.lord : null, who = L ? L.name : B.houseHead(s, h) || H.head, top = L ? null : (B.houseFamily ? B.houseFamily(s, h) : []).find(p => p.role === "head"), f = L ? L.sex === "f" : top && who.includes(X.first ? X.first(top.name) : top.name.split(" ")[0]) ? top.sex === "f" : /^(Lady|Queen|Princess) /.test(who);
  const he = f ? "she" : "he", him = f ? "her" : "him", his = f ? "her" : "his", out = [], add = (k, name, say, why, go, x) => out.push(Object.assign({ k, name, say, why: why || "", go }, x));
  const far = L ? B.schemeWhy(s, id) || (s.siege && s.siege.target === id ? `Your army is at ${his} walls.` : "") : "", rk = B.mindRank(s), I = s.intr, A = B.actions(s), shut = [];
  // 1. a private word
  if (L && !far) { const a = A.find(x => x.id === "scheme"), no = !a || !a.ok ? (a && a.why) || "Not this season." : "", i = k => B.audienceInfo(s, id, k, 0), t = i("threat"), g = B.bribeCost(s, id);
    add("audience", "Ask for an audience", `An offer ${span(i("promise"))}. Gold ${span(i("bribe"))}, for ${fmt(g)}.${t.p ? ` A threat ${span(t)}.` : ""}${rk >= 2 ? " Better with the Mind." : ""} At once.`, no, { a: "schemeopen", id }); } else if (far) shut.push("an audience");
  // 2. somebody to do it quietly
  if (L && I && !far) { const key = "x:" + id, M = C.MISSIONS.turn, on = I.missions.find(m => m.type === "turn" && m.key === key);
    if (on) add("agent", `${on.who} is already at it`, "", `Back in ${pl(on.left, "season")}. About ${pct(on.odds)}.`);
    else { const O = B.operatives(s, "turn").map(o => ({ o, p: B.missionOdds(s, "turn", o.ref, key) })).sort((a, b) => b.p - a.p), t = O[0], cost = t && (t.o.shadow ? B.shadowMana(s, "turn", key) : t.o.dead ? B.deadMana(s, "turn", key, t.o.ref) : B.missionCost(s, "turn", key)), mana = t && (t.o.shadow || t.o.dead);
      add("agent", `Send an agent to turn ${him}`, t ? `Up to ${pct(t.p)}. ${fmt(cost)} ${mana ? "mana" : "gold"}, ${pl(M.left, "season")}.` : "", !t ? "Nobody's free to send." : !mana && s.gold < cost ? `Needs ${fmt(cost)} gold.` : "", { a: "winmis", id }); } } else if (L && I && far) shut.push("an agent");
  // 3. his own rising
  const x = L && B.risingAt ? B.risingAt(s, id) : null;
  if (x) { const p = Math.round(B.risingOdds(s, x) * 100), c = B.backGoldCost(s, x), lid = B.backLords(s).sort((a, b) => s.realm.hold[b].levy - s.realm.hold[a].levy)[0], end = `Settled in ${pl(x.left, "season")}.`;
    add("risegold", x.gold ? `Your gold is with ${his} rising` : `Send gold to ${his} rising`, `${p}% to win now, +20%. ${fmt(c)} gold. ${end}`, x.gold ? `${p}% to win. ${end}` : s.gold < c ? `Needs ${fmt(c)} gold.` : "", { a: "backrise", id, k: "gold" });
    const m = x.men && s.realm.hold[x.men] && s.realm.hold[x.men].lord; add("risemen", x.men ? `${m ? m.name : "Your lord"} rides with ${him}` : `Send a lord to ${his} rising`, `${p}% to win now, +30%. ${lid ? `${s.realm.hold[lid].lord.name}'s levies.` : ""} ${end}`, x.men ? `${p}% to win. ${end}` : lid ? "" : "No lord of yours is free and willing (opinion 40).", { a: "backrise", id, k: "men" }); }
  // 4. a debt with a keep in the margin
  { const key = L ? "l:" + id : "h:" + h, note = (s.debts ? s.debts.notes : []).find(n => n.key === key || n.keep === id);
    if (note) { if (note.keep) add("debt", `${note.key === key ? cap(he) : note.who} owes you ${fmt(note.owed)} gold`, note.keep === id ? `${L ? "This keep" : "A keep"} is the pledge. ${note.due > s.turn ? `Due in ${pl(note.due - s.turn, "season")}.` : "It's due."}` : `${C.HOLDINGS[note.keep].name} is the pledge.`, "", { a: "debtopen", id: note.id }); }
    else { const n = B.borrowers(s).find(b => b.key === key), S = n && B.debtSecs(s, n).find(o => o.k === "keep"); if (S) { const o = B.debtOdds(s, { key, owed: S.owed, sec: "keep", maker: s.hero.name });
      add("lend", L ? `Lend ${him} gold, the keep as pledge` : `Lend ${him} gold, ${C.HOLDINGS[S.keep].name} as pledge`, `${fmt(n.ask)} gold, two years. Unpaid, ${L ? B.oathNow && !B.oathNow(s, id) ? `${he}'s your friend` : `${he} kneels` : "it's yours"}. ${B.debtWord(o)}.`, B.lendWhy(s, n), { a: "debtask", k: key }); } } }
  // v8.3.0: a word about his lord (holds.js)
  { const w = L && B.sowWays ? B.sowWays(s, id) : null; if (w && !far) add("sow", `Turn ${him} against ${his} lord`, w.devoted ? `${cap(he)}'d never leave House ${HN(h)}.` : w.ways.length ? `${cap(pl(w.ways.length, "way").replace(/^1 /, "one ").replace(/^2 /, "two ").replace(/^3 /, "three "))} that might work on ${him}. This season.` : "", w.devoted ? `${cap(he)}'d never leave House ${HN(h)}.` : B.sowWhy(s, id), { a: "sowgo", id }); }
  // 5. the Mind, for somebody who has it
  if (rk >= 0) { if (L && far) shut.push("the Mind");
    else if (L) { const T = B.mindTargets(s).find(t => t.key === "foe:" + id), D = T && T.dom, m = D && (D.ready ? 3 : D.next), c = D && B.mindCost(s, m), left = D && D.need - D.n;
      if (D) add("mind", `Bend ${his} will`, D.ready ? `Ready. ${c} mana, tonight. ${pct(Math.min(1, B.mindChance(s, T.will) + 0.1))} ${he} feels it.` : `Groundwork ${D.n} of ${D.need}: ${C.MIND[m].name.toLowerCase()} next, ${c} mana. ${left - (D.today ? 0 : 1) > 0 ? `${pl(left - (D.today ? 0 : 1), "season")} more` : "Then tonight"}. ${pct(B.mindChance(s, T.will))} ${he} feels it.`, rk < 3 ? `Needs ${C.MIND[3].rank} rank Mind.` : D.ready && s.hero.mana < c ? `Needs ${c} mana.` : "", { a: "winmind", id }, { dark: 1 }); }
    else { const P = s.court && s.court.prisoners.find(p => p.kind === "head" && p.house === h), T = P && B.mindTargets(s).find(t => t.key === "pr:" + P.id), D = T && T.dom; add("mind", `Bend ${his} will`, D ? D.ready ? `Ready. ${B.mindCost(s, 3)} mana, and House ${HN(h)} kneels.` : `Groundwork ${D.n} of ${D.need}.` : "", rk < 3 ? `Needs ${C.MIND[3].rank} rank Mind, and ${him} in your cells.` : !P ? `Only from your cells.` : "", P && { a: "winmind", k: "pr:" + P.id }, { dark: 1 }); } }
  // 6. the whole house, for a king
  if (s.title >= 6 && s.crown && s.crown.house === "you" && !B.houseSworn(s, h) && B.houseHoldings(s, h).length) { const n = B.houseHoldings(s, h).length; add("kneel", `Summon all of House ${HN(h)} to kneel`, `${pct(B.kneelOdds(s, h))}, all ${pl(n, "keep")} at once. A refusal may mean war.`, B.canSummonKneel(s, h), { a: "kneelsum", h }); }
  // a head of house has a seat, and a seat can be taken
  if (head && B.warTargets(s).includes(id) && !(s.siege && s.siege.target === id)) add("march", `March on ${C.HOLDINGS[id].name}`, `~${fmt(B.defenders(s, id).field)} would ride out to meet you, then a siege.`, s.siege ? `Your army is at the siege of ${C.HOLDINGS[s.siege.target].name}.` : "", { a: "waropen", id });
  if (far && shut.length) out.push({ k: "far", name: cap(shut.join(", ").replace(/, ([^,]*)$/, " or $1")), say: "", why: far });
  const F = L && fresh(s, L) && L.opL != null ? L.opL : null, lk = L && (L.leanSeen || (B.leanKnown && B.leanKnown(s, id))), seen = lk && C.HOUSES[lk] && lk !== h ? lk : null;
  const feel = !L ? "" : F == null ? "" : F >= 70 ? `Would die for House ${HN(h)}.` : F >= 55 ? `Loyal to House ${HN(h)}.` : F >= 40 ? `Serves House ${HN(h)}, and no more than that.` : F >= 25 ? `Tired of House ${HN(h)}.` : `Hates House ${HN(h)}.`;
  return { id, h, who, he, him, his, lord: L, head: !L, then: L && B.oathNow && !B.oathNow(s, id) ? `Won, ${he}'s your friend, and swears once ${B.oathWhen(s, id)}.` : "", feel, n: F, lean: seen, read: L && F == null && rk >= 0 && !far ? { mana: B.mindCost(s, 0), ok: s.hero.mana >= B.mindCost(s, 0) } : null, ways: out.filter(w => !w.why).concat(out.filter(w => w.why)), any: out.some(w => !w.why) };
};
})(typeof window !== "undefined" ? window : globalThis);
