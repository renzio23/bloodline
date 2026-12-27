/* v2.7.9 (Renzio's pick from my list: "rivals who remember"): the houses you beat or shamed don't forget. When you take a
   holding from a house, break a lord to your will, or drive a great house's opinion of you into the ground, the family keeps
   the grudge. Four to eight years later a son or daughter of theirs comes back for it: a challenge at your gate, a raid with
   hired swords, a quiet plot at court, or (if the grudge has cooled) an offer of peace. One at a time, three years apart at
   least; each grudge comes back once, unless you pay it off or turn away a peace, which sends it round again.
   State: s.grd = { list: [{ id, house, fam, lord, sex, hold, why, g, at, back, done, as, kid }], t, shamed: {h: turn}, st }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const { ri, rf, chance, pick, clamp, fmt, gain, chron } = X;
root.BLGR = 1;
const ev = o => { o.manual = 1; E.push(o); };
const arg = (s, i = 0) => (s.evArg || [])[i] || "";
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : "your lands";
const he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him", his = p => p.sex === "f" ? "her" : "his";
const ucf = t => t.charAt(0).toUpperCase() + t.slice(1);

function G(s) { if (!s.grd) s.grd = { list: [], t: -99, shamed: {}, nid: 1, st: { made: 0, back: 0, done: 0 } }; return s.grd; }
function addGrudge(s, o) {
  const g = G(s);
  if (g.list.some(x => !x.done && x.house === o.house && x.fam === o.fam)) return;   // one grudge per family at a time
  g.list.push(Object.assign({ id: g.nid++, at: s.turn, back: s.turn + ri(s, 16, 32), done: 0 }, o)); g.st.made++;
  if (g.list.length > 30) g.list = g.list.filter(x => !x.done).slice(-30);
}
BL.addGrudge = addGrudge;
BL.grudges = s => (s.grd ? s.grd.list.filter(x => !x.done) : []);

// 1. a holding taken by storm, by starving or by night: the family that held it remembers
const _ofl = BL.onFallLevy;
BL.onFallLevy = function (s, id, how, S2) {
  try {
    const r = s.realm.hold[id], old = r && r.liege;
    if (r && old && old !== "you" && C.HOUSES[old]) {
      const L = r.lord, fam = (L && L.house) || C.HOUSES[old].name;
      addGrudge(s, { house: old, fam, lord: L ? L.name : C.HOUSES[old].head, sex: L ? L.sex || "m" : "m", hold: id, how, why: "took", g: 55 + (HD(id) && HD(id).seat ? 20 : 0) + (how === "storm" ? 10 : 0) });
    }
  } catch (e) { /* never block a siege */ }
  return _ofl ? _ofl.apply(this, arguments) : undefined;
};

function grSeason(s) {
  if (!s.realm || !s.realm.hold) return;
  const g = G(s);
  // 2. a lord broken to your will (beaten and made to kneel)
  for (const id of Object.keys(s.realm.hold)) {
    const r = s.realm.hold[id], L = r.lord;
    if (L && L.dominated && L.domKind === "foe" && !L.grdMark && !(L.fr && L.fr.k === "mind")) { L.grdMark = 1; const h = L.domFrom && C.HOUSES[L.domFrom] ? L.domFrom : null;
      addGrudge(s, { house: h, fam: L.house || (h ? C.HOUSES[h].name : "Nobody"), lord: L.name, sex: L.sex || "m", hold: id, why: "broke", g: 70 }); }
  }
  // 3. a great house you've shamed (their opinion of you in the dirt)
  for (const h of Object.keys(s.realm.houses || {})) {
    const H = s.realm.houses[h];
    if (C.HOUSES[h] && H && H.op <= -75 && s.turn - (g.shamed[h] || -99) >= 60) { g.shamed[h] = s.turn;
      addGrudge(s, { house: h, fam: C.HOUSES[h].name, lord: C.HOUSES[h].head, sex: /^Lady /.test(C.HOUSES[h].head) ? "f" : "m", hold: C.HOUSES[h].seat, why: "shamed", g: 35 }); }
  }
  // one comes back: two years apart at least, never two at once, only once you hold land
  if (s.title < 1 || s.turn - g.t < 12 || s.pending || (s.queue || []).some(q => /^grudge_back/.test(q))) return;
  const due = g.list.find(x => !x.done && s.turn >= x.back);
  if (!due) return;
  const sex = chance(s, 0.75) ? "m" : "f";
  due.kid = { name: BL.unlike(s, `${sex === "m" ? "Ser" : "Dame"} ${pick(s, C.NAMES[sex])} ${due.fam}`, sex), sex };
  due.as = due.g >= 70 ? pick(s, ["raid", "duel"]) : due.g >= 40 ? pick(s, ["duel", "plot"]) : pick(s, ["peace", "plot"]);
  g.t = s.turn; g.st.back++;
  if (due.why === "took" && due.hold && s.realm.hold[due.hold] && s.realm.hold[due.hold].lord && s.realm.hold[due.hold].lord.name === due.lord) { due.done = 1; return; }   // v6.0.0: they've got it back
  s.queue.push(`grudge_back:${due.id}`);
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs.apply(this, arguments); try { grSeason(s); } catch (e) { /* a grudge never breaks a season */ } };

const GR = s => s.grd && s.grd.list.find(x => x.id === +arg(s));
const told = (s, d) => { const o = BL.ruledThen(s, d.at); return o ? Object.assign({}, d, { old: o.name.split(" ")[0] }) : d; };   // v5.7.0: an heir is told whose doing it was (words only)
const parent = d => d.sex === "f" ? "mother" : "father";
const childOf = k => k.sex === "f" ? "daughter" : "son";
const why = d => d.why === "took" ? `the ${childOf(d.kid)} whose ${parent(d)}, ${d.lord}, lost ${hm(d.hold)} to ${d.old || "you"}` :
  d.why === "broke" ? `the ${childOf(d.kid)} whose ${parent(d)}, ${d.lord}, ${d.old || "you"} made kneel in the mud` :
  `of House ${C.HOUSES[d.house] ? C.HOUSES[d.house].name : d.fam}, which ${d.old ? `${d.old} shamed` : "you shamed"} in front of the realm`;
const end = (s, d, how) => { d.done = 1; G(s).st.done++; if (how) chron(s, how); };
const again = (s, d, add, as) => { d.g = clamp(d.g + add, 0, 100); d.back = s.turn + ri(s, 12, 24); d.as = as || null; };
const houseOp = (s, d, n) => { const H = d.house && s.realm.houses[d.house]; if (!H) return ""; H.op = clamp(H.op + n, -100, 100); return ` House ${C.HOUSES[d.house].name} ${n > 0 ? "+" + n : "−" + (-n)}.`; };

ev({ id: "grudge_back", valid: s => !!(GR(s) && !GR(s).done && GR(s).kid), title: s => `${GR(s).kid.name} remembers`,
  text: s => { const d = told(s, GR(s)), k = d.kid, who = d.why === "shamed" ? `${k.name} ${why(d)},` : `${k.name}, ${why(d)},`, yrs = Math.max(1, Math.round((s.turn - d.at) / 4));
    return d.as === "duel" ? `${who} rides into your yard with ${his(k)} ${parent(d)}'s sword on ${his(k)} back. In front of your lords, ${he(k)} throws down a glove. "${yrs === 1 ? "A year" : `${yrs} years`} I've waited. Face me."` :
      d.as === "raid" ? `${who} has come back with hired swords and ${his(k)} family's old banner. Farms are burning along your border, and ${he(k)} wants you to see the smoke.` :
      d.as === "plot" ? `Your steward brings you letters, found on a courier: ${who} has been buying friends at your court for a year. Small things so far. A ledger that doesn't add up, a guard who looks away.` :
      `${who} comes to your gate unarmed. "My ${parent(d)} hated ${d.old || "you"} until the day ${d.sex === "f" ? "she" : "he"} died. I'd rather not spend my life the same way." ${ucf(he(k))} offers ${his(k)} hand.`; },
  choices: s => { const d = GR(s), k = d.kid;
    if (d.as === "duel") return [
      { t: "Fight", hint: "A duel before your lords. Not to the death.", req: s2 => s2.hero.hp < BL.maxHp(s2) * 0.35 ? "You're too hurt to fight." : null,
        go(s2, h) { h.fight(s2, "knight", 1.1 + Math.min(0.3, (s2.turn - d.at) / 120), `${k.name} comes at you like ${he(k)}'s been practising for this all ${his(k)} life. ${ucf(he(k))} has.`, "grudge_back", { risk: 0.02, as: k.name }); return ""; } },
      { t: "Pay a blood-price", hint: "200 gold. Ends it, if they'll take it.", req: s2 => s2.gold < 200 ? "Not enough gold." : null,
        go(s2, h) { s2.gold -= 200; if (h.chance(s2, 0.6)) { end(s2, d, `Paid ${k.name} a blood-price for ${his(k)} ${parent(d)}.`); return `${k.name} weighs the purse for a long moment, then takes it. "It doesn't make us friends." It ends it, though.${houseOp(s2, d, 5)}`; }
          again(s2, d, 10, "raid"); return `${k.name} empties the purse onto your floor and walks out. You'll see ${him(k)} again.`; } },
      { t: "Refuse", hint: "Your lords will see it.", go(s2) { for (const id of BL.sworn(s2)) { const L = s2.realm.hold[id].lord; if (L) L.op = clamp(L.op - 3, 0, 100); } s2.renown = Math.max(0, s2.renown - 4);
        again(s2, d, 5, "raid"); return `You have ${him(k)} shown out. Your lords say nothing, which says plenty. Renown −4, every sworn lord −3. ${ucf(he(k))}'ll be back, with friends.`; } }];
    if (d.as === "raid") return [
      { t: "Ride out and end it", req: s2 => BL.men(s2) ? null : "You have no men.",
        go(s2, h) { end(s2, d, `Rode out against ${k.name}, come for ${his(k)} ${parent(d)}'s grudge.`); const n = Math.max(60, Math.round(BL.men(s2) * h.rf(s2, 0.3, 0.55)));
          h.battle(s2, { name: `${k.name}'s grudge`, place: C.PLACES[d.hold] ? d.hold : "redford", att: "them", enemy: h.enemy(s2, "raiders", n), enemyName: `${k.name}'s riders`, chain: "event", intro: `${k.name} waits for you with ${fmt(n)} hired swords under the ${d.fam} banner.` }); return "You ride out."; } },
      { t: "Pay them to go", hint: "250 gold. The grudge stays.", req: s2 => s2.gold < 250 ? "Not enough gold." : null,
        go(s2) { s2.gold -= 250; again(s2, d, 5, "duel"); return `The sellswords take your gold and ride off. ${k.name} rides with them, looking back the whole way.`; } },
      { t: "Let them burn", hint: "About a seventh of your food, and your lords think less of you.", go(s2) { end(s2, d); const f = Math.round(s2.food * 0.15); s2.food -= f; for (const id of BL.sworn(s2)) { const L = s2.realm.hold[id].lord; if (L) L.op = clamp(L.op - 4, 0, 100); }
        return `They burn what they can reach and go home with their pride mended. ${f ? `${fmt(f)} food lost. ` : ""}Your lords wonder why you sat still: every sworn lord −4.`; } }];
    if (d.as === "plot") return [
      { t: "Turn it back on them", hint: "Cunning. Feed their friends lies.", go(s2, h) { end(s2, d);
        if (h.chance(s2, 0.35 + s2.hero.stats.cunning * 0.03)) { s2.renown += 3; return `For a season ${k.name}'s friends carry home exactly what you want them to. When it comes out, ${he(k)} is the fool of ${his(k)} own house. Renown +3.${houseOp(s2, d, 4)}`; }
        return `${k.name} smells it, and burns the letters. ${gain(s2, { suspicion: 6 })}.`; } },
      { t: "Arrest them at your next feast", hint: "Infamy. Ends it for good.", go(s2) { end(s2, d, `Had ${k.name} dragged from your feast in chains.`); s2.infamy += 3; return `Your guards take ${k.name} from the high table in front of everyone. It ends the plot, and it's talked about. Infamy +3.${houseOp(s2, d, -8)}`; } },
      { t: "Pay off the ones they bought", hint: "150 gold.", req: s2 => s2.gold < 150 ? "Not enough gold." : null, go(s2) { s2.gold -= 150; again(s2, d, 0, "duel"); return `Your people are yours again. ${k.name} will have to try something louder.`; } }];
    return [
      { t: "Take their hand", hint: "100 gold of gifts. Their house warms to you.", req: s2 => s2.gold < 100 ? "Not enough gold." : null,
        go(s2) { s2.gold -= 100; end(s2, d, `Made peace with ${k.name}, ending the ${d.fam}s' grudge.`); s2.renown += 2; return `You clasp ${his(k)} hand in front of both your households, and send ${him(k)} home with gifts. Renown +2.${houseOp(s2, d, 15)}`; } },
      { t: "Turn them away", go(s2) { again(s2, d, 25, "duel"); return `${k.name} looks at you for a long moment, then nods as if ${he(k)} expected it. "My ${parent(d)} was right about you."`; } }]; },
  after: (s, h, r) => { const d = GR(s); if (!d) return ""; const k = d.kid;
    if (r === "won") { end(s, d, `Beat ${k.name} in a duel before your lords.`); return `${k.name} is on ${his(k)} back with your blade at ${his(k)} throat. You let ${him(k)} up. ${ucf(he(k))} can't hate you quite as well after that. ${gain(s, { renown: 6 })}.${houseOp(s, d, 6)}`; }
    end(s, d, `Lost a duel to ${k.name}, who had come for ${his(k)} ${parent(d)}'s grudge.`); return `${k.name} puts you in the dirt, and walks away satisfied. ${gain(s, { hp: -8, renown: -4 })}. It's over, at least.`; } });

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
