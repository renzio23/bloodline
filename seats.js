// v1.8.19 (Renzio: "how can I be High Lord if I don't reside in the province seat?"; "let me dismiss someone as lord and
// place someone I trust there, or one of my men"): your seat, and unseating lords.
// - Your seat is where you live: one of the holdings you rule yourself. Move it to any of them, or swap keeps with a sworn
//   lord (he and his family take your old keep, you take his). Your Pillars in the yard defend your seat.
// - Unseat a sworn lord: with cause (he refused your summons, rebelled, leads a faction, or you hold a secret of his), by
//   decree (every lord wonders if he's next; a proud or bitter one rebels and you must take the keep), or buy him out
//   (gold and a pension; only a lord who likes you takes it). The Mind's "step down" stays on the puppet sheet.
//   Then grant the keep to someone you trust: a knight of yours, a Pillar, a councillor, your kin.
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
root.BLSEAT = 1;
const HD = id => C.HOLDINGS[id], hm = id => (HD(id) || {}).name || id;
const his = L => L.sex === "f" ? "her" : "his", he = L => L.sex === "f" ? "she" : "he";

BL.seatOf = function (s) {
  const R = s.realm; if (!R) return null; const D = BL.direct(s);
  if (R.seat && D.includes(R.seat)) return R.seat;
  const g = BL.start(s).grant; return D.includes(g) ? g : D.sort((a, b) => (HD(b).levy || 0) - (HD(a).levy || 0))[0] || null;
};
BL.moveSeat = function (s, id) {
  if (!BL.direct(s).includes(id)) return "You don't rule it yourself."; const old = BL.seatOf(s); if (old === id) return "You already live there.";
  s.realm.seat = id; chron(s, `Moved ${BL.heroName(s)}'s seat to ${hm(id)}.`, true);
  return `Your household moves to ${hm(id)}${old ? `; ${hm(old)} keeps a castellan` : ""}. Your family sleeps behind its walls now.`;
};
// swap keeps with a sworn lord
BL.swapOk = function (s, id) {
  const r = s.realm.hold[id], L = r && r.lord, mine = BL.seatOf(s);
  if (!L || r.liege !== "you") return "Not one of your lords."; if (!mine) return `You have no keep of your own to give ${L.sex === "f" ? "her" : "him"}.`;
  if (L.head) return "The head of a great house won't trade seats.";
  if (BL.inField && BL.inField(s, id)) return `${L.name} is away on campaign. Trade keeps when ${he(L)}'s home.`;   // 16 Dec: trading with a lord in the field broke Home
  if (!L.dominated && L.op < 60) return `${L.name} won't trade ${his(L)} family's keep unless ${he(L)} thinks well of you (Loyal, opinion 60+).`;
  return "";
};
BL.swapSeat = function (s, id) {
  const why = BL.swapOk(s, id); if (why) return why;
  const R = s.realm, r = R.hold[id], L = r.lord, mine = BL.seatOf(s), m = R.hold[mine];
  m.lord = L; L.op = clamp(L.op - (L.dominated ? 0 : L.traits.includes("proud") ? 20 : 10), 0, 100); L.swapped = s.turn; { const gap = Math.round(m.levy * 0.5); m.rootGap = (m.rootGap || 0) + gap; m.rootFull = gap; m.levy -= gap; }   // new to that keep: no roots yet
  m.cast = null; r.lord = null; r.cast = null; r.gar = Math.max(r.gar || 0, m.gar || 0, 60); m.gar = 0; R.seat = id;
  chron(s, `Traded ${hm(mine)} to ${L.name} for ${hm(id)}, and made ${hm(id)} ${BL.heroName(s)}'s seat.`, true);
  return `${L.name} and ${his(L)} family move to ${hm(mine)}; your household moves into ${hm(id)}.${L.dominated ? " " + cap(he(L)) + " thanks you for it." : ` ${cap(he(L))} smiles at the feast, and minds it (−${L.traits.includes("proud") ? 20 : 10} opinion).`} ${hm(id)}'s rents and levies are yours to muster now.`;
};

/* ---------- unseating ---------- */
BL.unseatCauses = function (s, id) {
  const r = s.realm.hold[id], L = r && r.lord; if (!L) return []; const out = [];
  if (L.refused && s.turn - L.refused <= 16) out.push(`${he(L) === "she" ? "She" : "He"} refused your summons`);
  if (L.rebelled) out.push(`${he(L) === "she" ? "She" : "He"} rose against you`);
  if (L.falseK && L.falseOath) out.push(`${he(L) === "she" ? "Her" : "His"} oath to you was a lie`);   // v3.0.3
  if (s.dep && s.dep.factions.some(F => F.leader === id)) out.push(`${he(L) === "she" ? "She" : "He"} leads a faction against you`);
  const sec = s.dep && s.dep.ledger.find(e => e.kind === "secret" && e.hold === id && !e.used); if (sec) out.push(`You know ${sec.desc.replace(/\.$/, "")}`);
  return out;
};
BL.buyCost = (s, id) => Math.round(300 + (HD(id).levy || 0) * 0.25 + (HD(id).gold || 0) * 0.5);
BL.rebelOdds = (s, id) => { const L = s.realm.hold[id].lord; if (L.dominated) return 0; return clamp(0.15 + (50 - L.op) / 100 + (L.traits.includes("proud") ? 0.2 : 0) + (L.traits.includes("coward") ? -0.15 : 0), 0.05, 0.85); };
BL.unseatOpts = function (s, id) {
  const r = s.realm.hold[id], L = r && r.lord; if (!L || r.liege !== "you") return [];
  const causes = BL.unseatCauses(s, id), out = [];
  const away = BL.inField && BL.inField(s, id) ? `${L.name} is away on campaign. Wait until ${he(L)}'s home.` : null;
  if (causes.length) out.push({ k: "cause", name: BL.asThem(L, "Unseat him with cause"), desc: `${causes[0]}. It's lawful: the others shrug (−2 opinion each), and ${his(L)} heir takes it hard.`, why: L.head ? "A great house's head can't be unseated by law; only by war." : "" });
  out.push({ k: "decree", name: BL.asThem(L, "Unseat him by decree"), desc: `No cause but your will. Every sworn lord wonders if ${he(L) === "she" ? "she" : "he"}'s next (−8 opinion each), infamy +6, and ${his(L)} heir swears revenge. ${Math.round(BL.rebelOdds(s, id) * 100)}% ${he(L)} refuses and rises: then you take the keep by force.`, why: L.head ? "A great house's head can't be unseated by decree; only by war." : "" });
  out.push({ k: "buy", name: BL.asThem(L, "Buy him out"), desc: `${fmt(BL.buyCost(s, id))} gold: a pension and a place at your court. No one is angry; only a lord who likes you takes it (Loyal, opinion 60+).`, why: s.gold < BL.buyCost(s, id) ? `Needs ${fmt(BL.buyCost(s, id))} gold.` : L.op < 60 && !L.dominated ? `${L.name} won't sell (opinion ${Math.round(L.op)}).` : L.head ? "The head of a great house won't sell." : "" });
  if (away) for (const o of out) o.why = away;
  return out;
};
function rival(s, L, grudge) {
  if (!BL.addRival || grudge <= 0) return "";
  const sx = chance(s, 0.75) ? "m" : "f", nm = BL.unlike(s, `${pick(s, C.NAMES[sx])} ${L.house || L.name.split(" ").slice(-1)[0]}`, sx);
  BL.addRival(s, { name: nm, sex: sx, from: "dispossessed", knows: 0, grudge }); return ` ${nm}, ${his(L)} ${sx === "f" ? "daughter" : "son"}, rides away from the keep that should have been ${sx === "f" ? "hers" : "his"}.`;
}
function empty(s, id) { const r = s.realm.hold[id]; r.lord = null; r.cast = null; r.gar = Math.max(r.gar || 0, 60); }
BL.unseat = function (s, id, how) {
  const o = BL.unseatOpts(s, id).find(x => x.k === how); if (!o) return "You can't do that."; if (o.why) return o.why;
  const R = s.realm, r = R.hold[id], L = r.lord, others = BL.sworn(s).filter(x => x !== id);
  if (how === "buy") { s.gold -= BL.buyCost(s, id); empty(s, id); chron(s, `Bought ${L.name} out of ${hm(id)}.`, true);
    return `${L.name} takes your gold and a seat at your table, and hands you the keys of ${hm(id)} with something like relief. It's yours to grant.`; }
  if (how === "cause") { for (const x of others) R.hold[x].lord.op = clamp(R.hold[x].lord.op - 2, 0, 100); s.infamy += 2;
    const sec = s.dep && s.dep.ledger.find(e => e.kind === "secret" && e.hold === id && !e.used); if (sec) sec.used = 1;
    empty(s, id); chron(s, `Unseated ${L.name} of ${hm(id)}, with cause.`, true); return `Before your lords you name ${L.name}'s offence, and take ${hm(id)} from ${his(L)} hands. Nobody argues.${rival(s, L, 40)} It's yours to grant.`; }
  // by decree
  for (const x of others) R.hold[x].lord.op = clamp(R.hold[x].lord.op - 8, 0, 100); s.infamy += 6;
  if (chance(s, BL.rebelOdds(s, id))) { r.unseating = 1; L.op = Math.min(L.op, 10); BL.startTrouble(s, id, "rebel"); chron(s, `${L.name} refused to give up ${hm(id)}, and rose.`, true);
    return `${L.name} hears your decree and shuts the gates of ${hm(id)}. ${cap(he(L))} calls ${his(L)} levies: you'll have to take it. (Put down the rising from the Realm tab; win, and the keep is yours to grant.)`; }
  empty(s, id); chron(s, `Unseated ${L.name} of ${hm(id)} by decree.`, true);
  return `${L.name} rides out of ${hm(id)} with ${his(L)} household, and doesn't look back.${rival(s, L, 75)} It's yours to grant.`;
};
// a crushed rising: the unseated lord goes in chains (and any crushed rebel is a cause from then on)
const CH = X.CHAIN, _tr = CH.trouble;
CH.trouble = function (s, res, b) {
  const id = b.war && b.war.id, r = id && s.realm.hold[id], kind = r && r.trouble && r.trouble.kind, L = r && r.lord, uns = r && r.unseating;
  _tr.apply(this, arguments);
  if (res === "won" && kind === "rebel" && L) {
    if (uns) { r.unseating = 0; if (BL.addPrisoner) BL.addPrisoner(s, { name: L.name, sex: L.sex, kind: "lord", house: r.liege === "you" ? null : r.liege, val: Math.round(HD(id).levy * 0.4), from: id }, L); if (L.uid != null && s.court) for (const k in s.court.seats) if (s.court.seats[k] && s.court.seats[k].uid === L.uid) s.court.seats[k] = null; empty(s, id); say(s, `${L.name} goes to your cells. ${hm(id)} is yours to grant.`); chron(s, `Took ${hm(id)} from ${L.name} by force.`, true); }
    else L.rebelled = s.turn;
  }
};
// the yard's Pillars hold your seat, not every keep you rule
const _ho = BL.holdout;
BL.holdout = function (s, id) { const v = _ho(s, id); if (!BL.onPost) return v; const r = s.realm && s.realm.hold[id]; if (!r || r.liege !== "you" || r.lord || id === BL.seatOf(s)) return v; return v - Math.min(2, BL.onPost(s, "yard").length); };
if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
