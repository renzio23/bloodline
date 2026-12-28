/* Bloodline v1.8.32 (Renzio's plan, 16-17 Dec 2026): the living world.
   1. Lords age and die. Every lord (yours, and the great houses' sworn lords) has an age; when one dies, an heir takes the keep,
      and heirs think differently: new traits (one may carry over), and an opinion of you that only half follows their parent's.
      A great house's own head is still lore.js's family (a kneeling head follows it too).
   2. Houses marry into each other and ally. An alliance fights as one: when one goes to war (with another house or with you)
      its ally may ride with it. Marriages and alliances go in each house's history and the news; alliances can sour.
   3. The houses' own lords rise against their liege now and then (low loyalty, leaning elsewhere, a liege at war). You can
      back a rising with gold or with one of your lords' levies (a win brings the keep to you; a loss can be traced back),
      or exploit it: while it lasts, that house's keeps are thinly held.
   4. A fallen great house's family stays in play. When you take its seat and hold or execute its head, the heir, the lady of
      the house and the younger children are in your hands: the heir as your ward, married into your family, killed, or let go
      (a claimant who may raise the old banners and take the seat back); the lady married to one of your lords, sent to a
      holy house or let go; the children fostered at your court as hostages (the house stays quiet) or let go. Kindness
      softens the house's old lords; harshness grows a grudge, and a grudge grows risings.
   tools/worldsim.js counts all of it over 100 years. Loaded after sources.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, say, chron, cap, gauss } = X;
root.BLWLD = 1;
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : id;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const news = (s, t) => BL.news && BL.news(s, t);
const hist = (s, h, t) => { if (C.HOUSES[h] && BL.houseHist) BL.houseHist(s, h, t); };
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const hash = str => [...String(str)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17);
const WS = s => { const R = s.realm; if (!R.alliances) R.alliances = []; if (!R.risings) R.risings = []; if (!R.fallen) R.fallen = []; if (!R.wst) R.wst = { deaths: 0, yours: 0, weds: 0, joins: 0, broke: 0, risings: 0, backed: 0, won: 0, toYou: 0, claims: 0, restored: 0, fates: {} }; return R; };
BL.worldStats = s => s.realm ? WS(s).wst : null;
const tally = (s, k, sub) => { const T = WS(s).wst; if (sub) T.fates[sub] = (T.fates[sub] || 0) + 1; else T[k] = (T[k] || 0) + 1; };

/* ================= 1. lords age and die ================= */
// ages come from the lord's name (no game dice, so old saves and seeded games don't move)
function ageLord(s, id, L) { if (L.born == null) { const h = hash(L.name + "|" + id); L.born = s.year - (24 + h % 34); L.die = 56 + (h >>> 7) % 26; } }
BL.ageLord = ageLord;
BL.lordAge = (s, L) => L && L.born != null ? BL.ageNow(s, L.born) : null;
const LT = () => Object.keys(C.LORD_TRAITS);
function heirOf(s, id, L) {
  const sex = chance(s, 0.3) ? "f" : "m", sur = L.house || L.name.split(" ").slice(-1)[0];
  const traits = []; if (L.traits.length && chance(s, 0.35)) traits.push(pick(s, L.traits));
  while (traits.length < (chance(s, 0.6) ? 1 : 2)) { const t = pick(s, LT()); if (!traits.includes(t)) traits.push(t); }
  const age = Math.max(16, (BL.lordAge(s, L) || 50) - ri(s, 20, 32));
  const n = { name: BL.unlike(s, `${sex === "f" ? "Lady" : "Lord"} ${BL.freshFirst ? BL.freshFirst(s, sex) : pick(s, C.NAMES[sex])} ${sur}`, sex), sex, traits, gen: clamp(ri(s, 1, 4) + (traits.includes("able") ? 2 : 0), 1, 7),
    op: clamp(Math.round((L.op ?? 30) * 0.5 + 18 + ri(s, -15, 15) + (traits.includes("loyal") ? 10 : 0) - (traits.includes("proud") ? 5 : 0)), 0, 100),
    opL: clamp(Math.round((L.opL != null ? L.opL : 60) * 0.5 + 25 + ri(s, -20, 20)), 0, 100), house: L.house || sur, banner: L.banner || null, born: BL.bornIn(s, age), die: ri(s, 56, 82), heirOf: L.name };
  if (L.service) n.service={...L.service,depth:L.service.depth+1};
  if (L.tenure) { n.tenure = { ...L.tenure }; delete n.tenure.aid; }   // v5.2.0: the terms follow the family; each lord owes the aid once
  if (L.kneeled) n.kneeled = L.kneeled;
  if (BL.friendOn) BL.friendOn(s, id, L, n);   // v8.1.0
  if (BL.folkOn) BL.folkOn(L, n);   // v7.6.0: the family goes with the keep (chairs.js)
  return n;
}
BL.lordDies = lordDies;
function lordDies(s, id, how) {
  const R = s.realm, r = R.hold[id], L = r.lord; if (!L) return;
  const n = heirOf(s, id, L), age = BL.lordAge(s, L), mine = r.liege === "you";
  const knew = mine && BL.lordSecrets && BL.lordSecrets(s).some(e => e.hold === id);
  r.lord = n; tally(s, "deaths"); if (mine) tally(s, "yours");
  if (BL.bodyLies) BL.bodyLies(s, { k: "lord", n: L.name, sex: L.sex, h: C.HOUSES[r.liege] ? r.liege : null, hold: id, age, by: how ? /war|battle/.test(how) ? "war" : /kill|murder/.test(how) ? "?" : null : null });   // v8.0.0
  const cause = how || (age >= 60 ? "of old age" : pick(s, ["of a fever", "in a fall from his horse", "of a winter cough", "in his sleep"]).replace("his", his(L)));
  const tone = n.op >= 55 ? `${he(n)} admires you` : n.op >= 30 ? `${he(n)} will wait and see what you're like` : `${he(n)} never liked you`;
  if (mine) {
    say(s, `${L.name} of ${hm(id)} died ${cause}, aged ${age}. ${L.dominated ? `Your hold on ${his(L)} mind died with ${him(L)}. ` : ""}${his(L).replace(/^./, c => c.toUpperCase())} ${n.sex === "f" ? "daughter" : "son"}, ${n.name}, holds ${hm(id)} now, and ${tone} (${n.traits.map(t => C.LORD_TRAITS[t] ? C.LORD_TRAITS[t].name.toLowerCase() : t).join(", ")}).${knew ? ` What you knew about ${L.name} is worth nothing now.` : ""}`);
    chron(s, `${L.name} of ${hm(id)} died; ${n.name} took ${his(L)} keep.`);
  }
  news(s, `${L.name} of ${hm(id)} is dead. ${n.name} holds it now.`);
}
BL.lordDies = lordDies;
function lordsSeason(s) {
  const R = s.realm;
  for (const id in R.hold) {
    const r = R.hold[id], L = r.lord; if (!L || !L.name) continue;
    if (L.head) { syncHead(s, id, r, L); continue; }   // a kneeling head follows the house's own family (lore.js)
    if (HD(id).seat && C.HOUSES[r.liege]) continue;      // a great house's head at its seat: lore.js
    ageLord(s, id, L); if (L.cold) continue;   // v8.0.0: he's done that already (coldlord.js)
    const a = BL.ageNow(s, L.born);
    if ((a >= L.die && chance(s, 0.07)) || chance(s, 0.0012)) lordDies(s, id);
  }
}
function syncHead(s, id, r, L) {
  const W = s.realm.houses[L.head], F = W && W.fam; if (!F) return;
  const h = F.find(p => p.role === "head" && !p.dead); if (!h || L.name.endsWith(h.name)) return;
  const old = L.name;
  r.lord = Object.assign(BL.anew(L), { name: `${h.sex === "f" ? "Lady" : "Lord"} ${h.name}`, sex: h.sex, born: h.born, op: clamp(Math.round(L.op * 0.5 + 12 + ri(s, -10, 10)), 0, 100), heirOf: old });
  delete r.lord.dominated;
  say(s, `${old} of ${hm(id)} is dead. ${r.lord.name} is head of House ${HN(L.head)} now, and kneels to you as ${he(h)} must.`); tally(s, "deaths"); tally(s, "yours");
}

/* ================= 2. houses marry and ally ================= */
BL.alliesOf = (s, h) => s.realm ? WS(s).alliances.filter(a => a.a === h || a.b === h).map(a => a.a === h ? a.b : a.a) : [];
const live = (s, h) => BL.houseVoice(s, h), free = (s, h) => BL.houseStand(s, h) === "free";   // v6.0.0: a wedding outlives an oath; only a house with land of its own rides to war
function alliancesSeason(s) {
  const R = WS(s);
  // sour or end: a house gone, the two at war with each other, or the marriage going cold
  R.alliances = R.alliances.filter(a => {
    if (!live(s, a.a) || !live(s, a.b) || R.aiwars.some(w => w.includes(a.a) && w.includes(a.b)) || chance(s, 0.008)) {
      if (live(s, a.a) && live(s, a.b)) { news(s, `The alliance of House ${HN(a.a)} and House ${HN(a.b)} has soured.`); hist(s, a.a, `The alliance with House ${HN(a.b)} soured.`); hist(s, a.b, `The alliance with House ${HN(a.a)} soured.`); }
      tally(s, "broke"); return false; }
    return true;
  });
  // a marriage between two houses
  if (R.alliances.length < 3 && chance(s, 0.02)) {
    const hs = Object.keys(C.HOUSES).filter(h => live(s, h) && BL.alliesOf(s, h).length === 0 && !(BL.crownHouse && BL.crownHouse(s, h)));
    const a = hs.length >= 2 ? pick(s, hs) : null, pa = a && C.PROVINCES[C.HOUSES[a].prov];
    const cand = a ? hs.filter(h => h !== a && !R.aiwars.some(w => w.includes(a) && w.includes(h))) : [];
    const b = cand.find(h => pa.adj.includes(C.HOUSES[h].prov)) || (cand.length ? pick(s, cand) : null);
    if (a && b) {
      const fa = BL.houseFamily(s, a).find(p => (p.role === "child" || p.role === "heir") && BL.ageNow(s, p.born) >= C.WED_AGE && !p.wed && !p.kept && !p.promised), fb = BL.houseFamily(s, b).find(p => (p.role === "heir" || p.role === "child") && BL.ageNow(s, p.born) >= C.WED_AGE && !p.wed && !p.kept && !p.promised && (!fa || p.sex !== fa.sex));
      const na = fa ? fa.name : `a ${chance(s, 0.5) ? "daughter" : "son"} of House ${HN(a)}`, nb = fb ? fb.name : `the heir of House ${HN(b)}`;
      if (fa) fa.wed = b; if (fb) fb.wed = a;
      R.alliances.push({ a, b, since: s.turn });
      const t = `${cap(na)} married ${nb}. House ${HN(a)} and House ${HN(b)} are allies now.`;
      hist(s, a, t); hist(s, b, t); news(s, `A wedding: House ${HN(a)} and House ${HN(b)} are joined, and allied.`); tally(s, "weds");
    }
  }
  // an alliance fights as one: against another house...
  for (const w of R.aiwars.slice()) for (const side of [0, 1]) {
    const h = w[side], foe = w[1 - side];
    for (const al of BL.alliesOf(s, h)) {
      const key = `${h}|${foe}|${al}`; R.ajoin = R.ajoin || [];
      if (BL.realmPeace && BL.realmPeace(s) || al === foe || !free(s, al) || !free(s, foe) || R.aiwars.some(x => x.includes(al) && x.includes(foe)) || R.ajoin.includes(key)) continue;
      R.ajoin.push(key); if (R.ajoin.length > 30) R.ajoin.shift();
      if (!chance(s, 0.6)) continue;
      R.aiwars.push([al, foe, Math.max(2, w[2]), { k: "ally", t: `their friends in House ${HN(h)}`, by: al }]); news(s, `House ${HN(al)} rides with its ally, House ${HN(h)}, against House ${HN(foe)}.`); hist(s, al, `Went to war beside House ${HN(h)} against House ${HN(foe)}.`); tally(s, "joins");
    }
  }
  // ...and against you
  for (const h of BL.atWar ? BL.atWar(s) : []) for (const al of BL.alliesOf(s, h)) {
    const W = R.houses[al]; if (!W || W.war || W.truce > s.turn || R.liege === al || (BL.isAlly && BL.isAlly(s, al)) || !free(s, al) || BL.bound(s, al)) continue;
    if (!chance(s, 0.08)) continue;
    BL.blame(s, al, "ally", { who: h }); W.war = 1; W.weary = 0; W.op = Math.min(W.op, -30); tally(s, "joins");
    say(s, `House ${HN(al)} stands with its ally, House ${HN(h)}: they are at war with you too.`); chron(s, `House ${HN(al)} went to war with you beside its ally, House ${HN(h)}.`, true);
    news(s, `House ${HN(al)} joins House ${HN(h)}'s war on ${BL.heroName(s)}.`); s.stop = s.stop || "war";
  }
}

/* ================= 3. the houses' own lords rise ================= */
BL.risings = s => s.realm ? WS(s).risings : [];
BL.risingAt = (s, id) => BL.risings(s).find(x => x.id === id) || null;
BL.backGoldCost = (s, x) => Math.round(150 + (s.realm.hold[x.id] ? s.realm.hold[x.id].levy : 1000) * 0.05);
BL.backLords = s => BL.sworn(s).filter(id => s.realm.hold[id].lord.op >= 40 && !(BL.inField && BL.inField(s, id)));
BL.risingOdds = function (s, x) {
  const R = s.realm, h = x.house, atWar = R.houses[h] && R.houses[h].war, ai = R.aiwars.some(w => w.includes(h));
  return clamp(0.25 + (x.gold ? 0.2 : 0) + (x.men ? 0.3 : 0) + (atWar ? 0.15 : 0) + (ai ? 0.1 : 0) - Math.min(0.15, BL.houseStrength(s, h) / 400000), 0.05, 0.85);
};
BL.backRising = function (s, id, how) {
  const x = BL.risingAt(s, id); if (!x) return "That rising is over.";
  const r = s.realm.hold[id], L = r.lord; if (!L) return "";
  if (how === "gold") { if (x.gold) return "You already sent gold."; const c = BL.backGoldCost(s, x); if (s.gold < c) return `It takes ${fmt(c)} gold.`;
    s.gold -= c; x.gold = 1; L.op = clamp(L.op + 15, 0, 100); return `Gold goes north in wine casks: ${fmt(c)} for ${L.name}'s men. ${L.name} won't forget it.`; }
  if (how === "men") { if (x.men) return "One of your lords already rides with them."; const lid = BL.backLords(s).sort((a, b) => s.realm.hold[b].levy - s.realm.hold[a].levy)[0];
    if (!lid) return "No sworn lord of yours is free and willing (opinion 40+)."; x.men = lid; L.op = clamp(L.op + 25, 0, 100);
    return `${s.realm.hold[lid].lord.name} rides out with ${his(s.realm.hold[lid].lord)} levies under another banner, to stand with ${L.name}.`; }
  return "";
};
function risingsSeason(s) {
  const R = WS(s);
  // new risings: low loyalty, a lord who leans elsewhere, a liege at war
  if (R.risings.length < 2) for (const id in R.hold) {
    const r = R.hold[id], h = r.liege, L = r.lord; if (!L || !C.HOUSES[h] || HD(id).seat || R.risings.some(x => x.id === id) || (BL.crownHouse && BL.crownHouse(s, h))) continue;
    const p = 0.0008 + ((L.opL != null ? L.opL : 60) < 35 ? 0.003 : 0) + (R.lean && R.lean[id] ? 0.002 : 0) + (R.houses[h].war || R.aiwars.some(w => w.includes(h)) ? 0.0015 : 0);
    if (!chance(s, p)) continue;
    R.risings.push({ id, house: h, lord: L.name, left: ri(s, 3, 6), since: s.turn, gold: 0, men: null }); tally(s, "risings");
    news(s, `${L.name} of ${hm(id)} rises against House ${HN(h)}.`); hist(s, h, `${L.name} of ${hm(id)} rose against the house.`);
    if (s.title >= 4) say(s, `Word comes: ${L.name} of ${hm(id)} has risen against House ${HN(h)}. Back ${him(L)}, or use the moment (Realm → Risings).`);
    break;
  }
  R.risings = R.risings.filter(x => {
    const r = R.hold[x.id];
    if (!r || r.liege !== x.house || !r.lord) return false;   // taken, or the house lost it some other way
    if (--x.left > 0) return true;
    const p = BL.risingOdds(s, x), L = r.lord, backed = x.gold || x.men, helper = x.men && R.hold[x.men] && R.hold[x.men].lord;
    if (helper) R.hold[x.men].levy = Math.round(R.hold[x.men].levy * 0.9);
    if (chance(s, p)) {
      tally(s, "won");
      if (backed && BL.winOver && !BL.oathNow(s, x.id)) {   // v8.1.0: he beat his lord, and has better terms from him. He knows who stood by him
        L.opL = 20; tally(s, "toYou"); BL.winOver(s, x.id, { op: 75, how: "rising" }); say(s, `${L.name} has won ${his(L)} rising. House ${HN(x.house)} had to give ${him(L)} better terms than ${he(L)}'d asked for.${helper ? ` ${helper.name} comes home proud.` : ""}`); news(s, `House ${HN(x.house)} buys off ${L.name} of ${hm(x.id)} with new terms.`);
        if (x.men && BL.courtFound) say(s, `${helper ? helper.name : "Your lord"} rode with ${him(L)} under your colours.${BL.courtFound(s, x.house, x.id, 8)}`);
      } else if (backed) {
        r.liege = "you"; L.op = clamp(Math.max(L.op, 60), 0, 100); L.opL = 0; tally(s, "toYou");
        say(s, `${L.name} has won ${his(L)} rising against House ${HN(x.house)}, and swears ${hm(x.id)} to you, who stood by ${him(L)}.${helper ? ` ${helper.name} comes home proud.` : ""}`);
        chron(s, `${L.name} broke from House ${HN(x.house)} and swore ${hm(x.id)} to you.`, true); news(s, `${hm(x.id)} breaks from House ${HN(x.house)} and swears to ${BL.heroName(s)}.`);
        if (BL.checkHighLord) BL.checkHighLord(s);
      } else if (R.lean && R.lean[x.id] && free(s, R.lean[x.id])) {
        const to = R.lean[x.id]; r.liege = to; L.opL = 75; delete R.lean[x.id]; news(s, `${hm(x.id)} breaks from House ${HN(x.house)} and goes over to House ${HN(to)}.`);
      } else { L.opL = 65; news(s, `House ${HN(x.house)} buys off ${L.name} of ${hm(x.id)} with new terms.`); }
      hist(s, x.house, `${L.name} of ${hm(x.id)} won ${his(L)} rising.`);
    } else {
      r.lord = heirOf(s, x.id, L); r.lord.opL = 80;
      news(s, `House ${HN(x.house)} crushed ${L.name}'s rising at ${hm(x.id)}. ${r.lord.name} holds it now.`); hist(s, x.house, `Put down ${L.name}'s rising at ${hm(x.id)}.`);
      if (backed) { const W = R.houses[x.house], found = chance(s, x.men ? 0.8 : 0.5);
        say(s, `${L.name}'s rising at ${hm(x.id)} failed.${found ? ` House ${HN(x.house)} knows who paid for it.` : " Nobody has traced it back to you, yet."}`);
        if (found && W) { W.op = clamp(W.op - 25, -100, 100); if (!W.war && !BL.bound(s, x.house) && (!BL.warRoom || BL.warRoom(s, x.house)) && chance(s, 0.3)) { BL.blame(s, x.house, "purse", { id: x.id }); W.war = 1; W.weary = 0; say(s, `House ${HN(x.house)} declares war on you for it.`); chron(s, `House ${HN(x.house)} went to war with you over the rising at ${hm(x.id)}.`, true); s.stop = s.stop || "war"; } } }
    }
    if (x.gold || x.men) tally(s, "backed");
    return false;
  });
}
// exploit it: while a house is putting down a rising, its keeps are thinly held
BL.risingWeak = (s, h) => s.realm && WS(s).risings.some(x => x.house === h) ? 0.75 : 1;
const _def = BL.defenders;
BL.defenders = function (s, id) { const D = _def(s, id), r = s.realm.hold[id], m = r && C.HOUSES[r.liege] ? BL.risingWeak(s, r.liege) : 1; if (m < 1) { D.field = Math.round(D.field * m); D.gar = Math.max(20, Math.round(D.gar * (0.5 + m / 2))); } return D; };

/* ================= 4. a fallen great house's family ================= */
BL.fallen = s => s.realm ? WS(s).fallen : [];
BL.fallenOf = (s, h) => BL.fallen(s).find(f => f.h === h) || null;
const pAge = (s, p) => BL.ageNow(s, p.born);
// the house's old lords: holdings it lost to you, and lords who knelt with it
BL.oldLords = (s, h) => BL.sworn(s).filter(id => { const r = s.realm.hold[id]; return r.was === h || (r.lord && (r.lord.kneeled === h || r.lord.head === h)); });
function soften(s, f, n) { for (const id of BL.oldLords(s, f.h)) { const L = s.realm.hold[id].lord; L.op = clamp(L.op + n, 0, 100); } f.kind = (f.kind || 0) + 1; }
function mirror(s, f, p) {   // the fate shows in the house's own family (lore.js) too
  const F = s.realm.houses[f.h] && s.realm.houses[f.h].fam; const q = F && F.find(x => x.name === p.name && x.born === p.born); if (q) { q.fate = p.fate; if (p.fate === "dead") q.dead = 1; }
}
function fallenFamily(s, h, seat, how, who) {
  // v7.0.1: whoever it was goes on the family's page first, and by name. While an earlier capture was still unsettled nothing was written, and a king
  // who had died on the block went on being the head of his house
  const R = WS(s), F = BL.houseFamily(s, h), head = F.find(p => BL.bareName(p.name) === BL.bareName(who || "")) || F.find(p => p.role === "head");
  if (head) { if (how === "execute") { head.dead = 1; head.fate = "dead"; } else {
    head.fate = "cells";
    const captive=s.court?.prisoners.findLast(p=>p.kind==="head" && p.house===h && p.from===seat && p.since===s.turn);
    if(captive) captive.headBorn=(F.find(p=>BL.bareName&&BL.bareName(p.name)===BL.bareName(captive.name))||head).born;
  } }
  if (R.fallen.some(f => f.h === h && f.ppl.some(p => p.fate === "" || p.fate === "claimant"))) return;
  let ppl = F.filter(p => p !== head && ["heir", "spouse", "widow", "child"].includes(p.role) && !BL.atTable(s, p)).map(p => ({ name: p.name, sex: p.sex, born: p.born, role: p.role === "widow" ? "spouse" : p.role, fate: !p.kept ? "" : p.role === "heir" ? "ward" : "hostage" }));
  if (!ppl.some(p => p.role === "heir")) { const c = BL.nextKin(ppl); if (c) c.role = "heir"; }
  const line=BL.nextKin(s.realm.houses[h].fam,head);
  if(line){
    const next=ppl.find(p=>p.name===line.name&&p.born===line.born);
    if(next){
      for(const p of ppl)if(p.role==="heir")p.role="child";
      next.role="heir";
      if(ppl.indexOf(next)>=4)ppl.splice(3,0,...ppl.splice(ppl.indexOf(next),1));
    }
  }
  ppl = ppl.slice(0, 4);
  if (!ppl.length) return;
  const f = { h, seat, at: s.turn, how, ppl, grudge: how === "execute" ? 3 : 1, kind: 0, harsh: 0, rising: null };
  R.fallen = R.fallen.filter(x => x.h !== h).concat([f]);
  const heir = ppl.find(p => p.role === "heir"), sp = ppl.find(p => p.role === "spouse"), kids = ppl.filter(p => p.role === "child");
  say(s, `House ${HN(h)}'s family was in ${hm(seat)} when it fell: ${[heir && `the heir, ${heir.name} (${pAge(s, heir)})`, sp && `${sp.name}, ${head ? `${head.name.split(" ")[0]}'s` : "the"} ${sp.sex === "m" ? how === "execute" ? "widower" : "husband" : how === "execute" ? "widow" : "wife"}`, kids.length && `${kids.map(k => k.name).join(" and ")}`].filter(Boolean).join("; ")}. What becomes of them is up to you (Realm → The fallen).`);
  hist(s, h, `${hm(seat)} fell. The family was taken.`); tally(s, "claims", "taken");
}
const _fc = BL.fallChoose;
BL.fallChoose = function (s, choice) {
  const p = s.pending, info = p && p.type === "fall" ? { id: p.id, from: p.from, seat: p.seat, lord: !!s.realm.hold[p.id].lord, who: C.HOUSES[p.from] ? C.HOUSES[p.from].head : "" } : null;
  const out = _fc.apply(this, arguments);
  if (info && C.HOUSES[info.from] && s.realm.hold[info.id].liege === "you") {
    s.realm.hold[info.id].was = info.from;
    if (info.seat && !info.lord && (choice === "hold" || choice === "execute")) fallenFamily(s, info.from, info.id, choice, info.who);
    if (BL.fillHead) BL.fillHead(s, info.from);
  }
  return out;
};
// executing the head from your cells later: the family remembers
BL.recordHeadFate = function (s,P,how) {
  if (!P || P.kind!=="head" || !P.house) return;
  const heads=(s.realm.houses[P.house]?.fam || []).filter(x=>x.fate==="cells");
  const bare=name=>String(name).replace(/^(Lord|Lady|King|Queen) /,"");
  const candidates=heads.filter(x=>P.headBorn!=null ? x.born===P.headBorn : bare(x.name)===bare(P.name));
  const hd=candidates.length===1 ? candidates[0] : P.headBorn==null && heads.length===1 && heads[0];
  if (!hd) return;
  const death=how==="execute" || how==="condemned", KC=s.crown;
  if (death && KC && KC.king && KC.house===P.house && bare(KC.king.name)===bare(P.name)) { KC.king.dead=1; if (!KC.vacant) KC.king.dies=Math.min(KC.king.dies,s.turn); }   // v7.0.1: that was the King
  hd.fate=death?"dead":"free";
  if (death) {
    hd.dead=1;
    hist(s,P.house,how==="condemned"?`${hd.name} died after a trial by combat.`:`${hd.name} was executed in ${BL.heroName(s)}'s cells.`);
    const f=BL.fallenOf(s,P.house);
    if (f) { f.grudge+=2; f.harsh=(f.harsh||0)+1; }
  } else hist(s,P.house,`${hd.name} came home from ${BL.heroName(s)}'s cells.`);
};
const _jd = BL.judge;
BL.judge = function (s, id, how) {
  const P = s.court && s.court.prisoners.find(x => x.id === id), out = _jd.apply(this, arguments);
  if (out) BL.recordHeadFate(s,P,how);
  return out;
};
// who of yours the heir could marry: an unmarried grown child of the other sex who stays in your hall
BL.fallenMatch = (s, p) => pAge(s, p) < C.WED_AGE ? null : (BL.kids ? BL.kids(s) : []).find(k => !k.out && !k.spouse && !k.ward && BL.kidAge(s, k) >= C.WED_AGE && k.sex !== p.sex) || null;
BL.fallenLordFor = s => BL.sworn(s).filter(id => s.realm.hold[id].lord).sort((a, b) => s.realm.hold[b].lord.op - s.realm.hold[a].lord.op)[0] || null;
BL.fallenOpts = function (s, f, p) {
  const O = [], kid = BL.fallenMatch(s, p), lid = BL.fallenLordFor(s);
  if (p.fate === "" || p.fate === "claimant") {
    if (p.role === "heir") {
      O.push({ k: "ward", t: `Make ${him(p)} your ward`, d: p.fate === "claimant" ? `Offer a place at your court. ${f.grudge <= 3 ? "They might take it." : "Too bitter to take it."}` : "Raised at your court. The old lords like it; the claim sleeps.", why: p.fate === "claimant" && f.grudge > 5 ? "Too bitter now." : "" });
      O.push({ k: "marry", t: `Marry ${him(p)} into your family`, d: kid ? `To ${kid.name}. The claim joins your line; the old lords soften.` : "", why: kid ? "" : pAge(s, p) < C.WED_AGE ? `Not until ${he(p)}'s eighteen.` : "None of your children is grown, unmarried and at home." });
      O.push({ k: "kill", t: `Have ${him(p)} killed`, d: p.fate === "claimant" ? `150 gold for a knife, about 55%. If it fails they know who sent it.` : "Quietly. The old lords will fear you, and hate you.", why: p.fate === "claimant" && s.gold < 150 ? "Needs 150 gold." : "" });
      if (p.fate === "") O.push({ k: "free", t: `Let ${him(p)} go`, d: "Mercy. The old lords will remember it, and so will the claimant." });
    } else if (p.role === "spouse") {
      O.push({ k: "lord", t: `Marry ${him(p)} to one of your lords`, d: lid ? `${s.realm.hold[lid].lord.name} would have ${him(p)}, and be grateful.` : "", why: lid ? "" : "You have no sworn lord." });
      O.push({ k: "holy", t: `Send ${him(p)} to a holy house`, d: "Out of the world, and out of the game. The Church approves." });
      O.push({ k: "free", t: `Let ${him(p)} go`, d: "Back to their own kin." });
    } else {
      O.push({ k: "foster", t: `Foster ${him(p)} at your court`, d: "A hostage in all but name: while you hold one, the house stays quieter." });
      O.push({ k: "free", t: `Let ${him(p)} go`, d: "Mercy. The old lords will remember it." });
    }
  }
  return O;
};
BL.fallenDo = function (s, h, i, k) {
  const f = BL.fallenOf(s, h), p = f && f.ppl[+i]; if (!p) return "";
  const o = BL.fallenOpts(s, f, p).find(x => x.k === k); if (!o) return ""; if (o.why) return o.why;
  const W = s.realm.houses[h]; let t = "";
  if (k === "ward") {
    if (p.fate === "claimant" && !chance(s, 0.55 - f.grudge * 0.05)) { f.grudge += 1; t = `${p.name} sends your herald back with nothing but a curse.`; }
    else { p.fate = "ward"; soften(s, f, 3); f.grudge = Math.max(0, f.grudge - 1); t = `${p.name} comes to your court as your ward. House ${HN(h)}'s old lords breathe easier.`; hist(s, h, `${p.name} became ${BL.heroName(s)}'s ward.`); }
  } else if (k === "marry") {
    const kid = BL.fallenMatch(s, p); if (!kid) return "None of your children is free to marry.";
    if (p.fate === "claimant" && !chance(s, 0.7 - f.grudge * 0.08)) { f.grudge += 1; t = `${p.name} refuses to marry into the house that took ${his(p)} home.`; }
    else { kid.spouse = { id: s.dyn && s.dyn.next != null ? s.dyn.next++ : s.turn * 100 + 7, name: p.name, sex: p.sex, age: pAge(s, p), house: h, traits: ["proud"], skill: ri(s, 3, 7), bond: 35, knows: 0, known: [], since: s.turn, focus: "court" };
      p.fate = "married"; soften(s, f, 6); f.grudge = Math.max(0, f.grudge - 3); t = `${p.name} marries ${kid.name}. House ${HN(h)}'s claim runs in your grandchildren now.`; chron(s, `${kid.name} married ${p.name}, heir of fallen House ${HN(h)}.`, true); hist(s, h, `${p.name} married ${kid.name} of ${BL.heroName(s)}'s house.`); news(s, `The heir of House ${HN(h)} weds into ${BL.heroName(s)}'s house.`); }
  } else if (k === "kill") {
    if (p.fate === "claimant") { s.gold -= 150;
      if (!chance(s, 0.55)) { f.grudge += 2; s.infamy = (s.infamy || 0) + 2; if (W) W.op = clamp(W.op - 10, -100, 100); return `The knife missed. ${p.name} lives, and knows whose it was. (+2 infamy)`; } }
    p.fate = "dead"; f.grudge += 4; f.harsh = (f.harsh || 0) + 1; s.infamy = (s.infamy || 0) + 6; if (W) W.op = clamp(W.op - 30, -100, 100);
    t = `${p.name} is dead. House ${HN(h)}'s old lords bow lower now, and talk less. (+6 infamy)`; hist(s, h, `${p.name}, heir of the house, was killed.`); chron(s, `Had ${p.name}, heir of House ${HN(h)}, killed.`, true);
  } else if (k === "free") {
    p.fate = p.role === "heir" ? "claimant" : "free"; soften(s, f, 2);
    t = p.role === "heir" ? `${p.name} rides out of ${hm(f.seat)} free. The old lords call it mercy. ${cap(he(p))} calls it a debt.` : `${p.name} goes free.`;
    if (p.role === "heir") hist(s, h, `${p.name} was let go, and claims the seat.`);
  } else if (k === "lord") {
    const lid = BL.fallenLordFor(s), L = lid && s.realm.hold[lid].lord; if (!L) return "";
    L.op = clamp(L.op + 8, 0, 100); p.fate = "wed"; p.to = L.name; soften(s, f, 2); t = `${p.name} marries ${L.name}. ${L.name} is grateful, and House ${HN(h)}'s old lords see a lady of theirs treated well.`; hist(s, h, `${p.name} married ${L.name}.`);
  } else if (k === "holy") {
    p.fate = "holy"; soften(s, f, 1); if (s.crown && s.crown.church) s.crown.church.gift = (s.crown.church.gift || 0) + 3; t = `${p.name} takes the veil at a holy house. The Church approves.`; hist(s, h, `${p.name} went to a holy house.`);
  } else if (k === "foster") {
    p.fate = "hostage"; t = `${p.name} will be raised at your court. Nobody calls them a hostage, out loud.`; hist(s, h, `${p.name} was fostered at ${BL.heroName(s)}'s court.`);
  }
  tally(s, null, p.role + ":" + p.fate); mirror(s, f, p);
  return t;
};
BL.fateText = p => ({ ward: "your ward", married: "married into your house", dead: "dead", claimant: "claimant, at large", free: "let go", wed: p.to ? `wed to ${p.to}` : "wed to your lord", holy: "in a holy house", hostage: "fostered at your court", cells: "in your cells", restored: "took the seat back" }[p.fate] || "");
function fallenSeason(s) {
  const R = WS(s);
  for (const f of R.fallen) {
    const heir = f.ppl.find(p => p.role === "heir"), hostages = f.ppl.some(p => p.fate === "hostage");
    // undecided for a year: they slip away
    if (s.turn - f.at >= 4) for (const p of f.ppl) if (p.fate === "") { p.fate = p.role === "heir" ? "claimant" : "free"; mirror(s, f, p);
      if (p.role === "heir") { say(s, `${p.name}, heir of House ${HN(f.h)}, slipped away in the night while you decided. A claimant now.`); hist(s, f.h, `${p.name} escaped, and claims the seat.`); } tally(s, null, p.role + ":slipped"); }
    // a bitter ward runs
    if (heir && heir.fate === "ward" && f.grudge >= 4 && pAge(s, heir) >= 16 && chance(s, 0.006)) { heir.fate = "claimant"; mirror(s, f, heir); say(s, `${heir.name}, your ward, is gone from your court. House ${HN(f.h)} has a claimant again.`); }
    // the claimant's rising
    if (f.rising) {
      const r = s.realm.hold[f.rising.id];
      if (!r || r.liege !== "you") { f.rising = null; continue; }
      if (!r.trouble) { f.rising0 = f.rising.id; f.rising = null;
        if (heir && heir.fate === "claimant") { if (chance(s, 0.4)) { heir.fate = "dead"; mirror(s, f, heir); say(s, `${heir.name} died when the rising at ${hm(f.rising0)} was put down. House ${HN(f.h)}'s claim dies with ${him(heir)}.`); hist(s, f.h, `${heir.name} fell in the rising.`); } else { f.grudge += 1; say(s, `The rising is broken, but ${heir.name} got away.`); } }
        continue; }
      if (s.turn - f.rising.since >= 6 && heir && heir.fate === "claimant") {
        const id = f.rising.id; r.liege = f.h; r.trouble = null; r.gar = 0; r.cast = null;
        r.lord = { name: `${heir.sex === "f" ? "Lady" : "Lord"} ${heir.name}`, sex: heir.sex, traits: ["proud", "ambitious"], gen: 4, op: 0, opL: 95, house: HN(f.h), born: heir.born, die: 80 };
        const W = s.realm.houses[f.h]; BL.blame(s, f.h, "claim", { who: heir.name, id: Object.keys(s.realm.hold).find(x => x !== id && s.realm.hold[x].liege === "you" && s.realm.hold[x].was === f.h) }); W.war = 1; W.weary = 0; W.op = -60; heir.fate = "restored"; mirror(s, f, heir); f.rising = null; tally(s, "restored");
        const F = W.fam; if (F && id === f.seat) { for (const q of F) if (q.role === "head" && !q.dead) q.role = "elder"; const q = F.find(x => x.name === heir.name && x.born === heir.born); if (q) q.role = "head"; }
        say(s, `Nobody came to put down the rising at ${hm(id)}. ${heir.name} holds it now: House ${HN(f.h)} rises again, at war with you.`); chron(s, `${heir.name} took ${hm(id)} back for House ${HN(f.h)}.`, true);
        news(s, `House ${HN(f.h)} rises again: ${heir.name} takes ${hm(id)}.`); hist(s, f.h, `${heir.name} took ${hm(id)} back.`); s.stop = s.stop || "war";
      }
      continue;
    }
    if (!heir || heir.fate !== "claimant" || pAge(s, heir) < 16) continue;
    if (BL.bound(s, f.h)) continue;   // v5.2.1: one of theirs sits at your table
    const old = Object.keys(s.realm.hold).filter(id => { const r = s.realm.hold[id]; return r.liege === "you" && !r.trouble && !BL.quiet(s, r.lord) && (r.was === f.h || (r.lord && r.lord.kneeled === f.h)); });
    if (!old.length) continue;
    const restless = old.filter(id => !s.realm.hold[id].lord || s.realm.hold[id].lord.op < 30).length;
    const p = (0.006 + 0.004 * f.grudge + 0.003 * restless) * (hostages ? 0.5 : 1);
    if (!chance(s, p)) continue;
    const id = old.includes(f.seat) ? f.seat : pick(s, old);
    BL.startTrouble(s, id, "rebel"); const r = s.realm.hold[id]; if (r.trouble) { r.trouble.men = Math.round(r.trouble.men + 50 * f.grudge); r.trouble.claim = f.h; }
    f.rising = { id, since: s.turn }; tally(s, "claims");
    say(s, `${heir.name}, heir of House ${HN(f.h)}, raises the old banners at ${hm(id)}. Put it down, or ${he(heir)} takes it back.`);
    news(s, `${heir.name} raises House ${HN(f.h)}'s banners at ${hm(id)}.`); hist(s, f.h, `${heir.name} raised the banners at ${hm(id)}.`);
  }
  R.fallen = R.fallen.filter(f => f.ppl.some(p => ["", "claimant", "ward", "hostage"].includes(p.fate)) || s.turn - f.at < 40);
}

/* ================= 5. v1.8.36 (Renzio's call, 17 Dec): a province's lords answer when you take its seat =================
   Taking a province's seat used to bring only the castle; every other keep stayed sworn to its old house (Greywood Lodge in
   Kessmoor sworn to House Talbrook of the Riverholds). Now each lord of that province decides, the moment the seat is yours:
   he swears to you or stays with his house, by his opinion of you against his loyalty to his liege and his nature. Those who
   refuse are easier to turn (+20%) while you hold their seat. Only seats taken from v1.8.36 on (old saves start counted). */
BL.seatSwearOdds = function (s, id) {
  const r = s.realm.hold[id], L = r && r.lord; if (!L) return 0; const T = L.traits || [], R = s.realm;
  const others = BL.houseHoldings(s, r.liege).filter(x => x !== id && HD(x).prov === HD(id).prov).length;
  return clamp(0.55 + ((L.op || 30) - 30) / 100 + (50 - (L.opL != null ? L.opL : 50)) / 120 - (R.lean && R.lean[id] && R.lean[id] !== "you" ? 0.1 : 0)
    - (T.includes("loyal") ? 0.25 : 0) + (T.includes("ambitious") ? 0.1 : 0) + (T.includes("coward") ? 0.15 : 0) - (T.includes("proud") ? 0.1 : 0) + (others ? 0 : 0.1), 0.1, 0.9);
};
function seatCheck(s) {
  const R = s.realm; if (!R) return;
  const held = BL.provincesHeld(s);
  if (!R.seatsSeen) { R.seatsSeen = held.slice(); return; }   // old saves: what you hold now is already counted
  for (const p of held) {
    if (R.seatsSeen.includes(p)) continue; R.seatsSeen.push(p);
    const seat = C.PROVINCES[p].seat, ids = Object.keys(R.hold).filter(id => id !== seat && HD(id).prov === p && R.hold[id].lord && C.HOUSES[R.hold[id].liege]);
    if (!ids.length) continue;
    const yes = [], no = [], old = [];
    for (const id of ids) {
      const r = R.hold[id], L = r.lord, h = r.liege;
      if (chance(s, BL.seatSwearOdds(s, id))) { r.was = h; r.liege = "you"; L.op = clamp(Math.max(L.op || 0, 20), 0, 100); L.swore = s.turn; delete r.refusedSeat; if (L.fr) { old.push(id); delete L.fr; } yes.push(id); hist(s, h, `${L.name} of ${hm(id)} swore to ${BL.heroName(s)} when ${hm(seat)} fell.`); }
      else { r.refusedSeat = p; no.push(id); }
    }
    const nm = id => `${R.hold[id].lord.name} of ${hm(id)}`;
    say(s, `With ${hm(seat)} yours, the lords of ${C.PROVINCES[p].name.replace(/^the /, "")} answer. ${yes.length ? `${yes.map(nm).join(", ")} swear${yes.length === 1 ? "s" : ""} to you.` : "None of them swears to you."}${no.length ? ` ${no.map(id => `${nm(id)} stays with House ${HN(R.hold[id].liege)}`).join("; ")}: easier to turn while you hold ${hm(seat)}.` : ""}`);
    chron(s, `The lords of ${C.PROVINCES[p].name} answered: ${yes.length} swore to you, ${no.length} stayed with their houses.`, yes.length > 0);
    if (yes.length) news(s, `${yes.length} lord${yes.length === 1 ? "" : "s"} of ${C.PROVINCES[p].name.replace(/^the /, "")} swear${yes.length === 1 ? "s" : ""} to ${BL.heroName(s)}.`);
    if (old.length && BL.swearScene) BL.swearScene(s, old, "seat", p);   // v8.1.0: your friends, all together
    if (BL.checkHighLord) BL.checkHighLord(s);
  }
  for (const k of R.seatsSeen.slice()) if (!held.includes(k)) R.seatsSeen = R.seatsSeen.filter(x => x !== k);   // lost it: taking it again asks them again
}
BL.seatCheck = seatCheck;
// a lord who refused you is easier to turn while you hold his province's seat
const _tc = BL.turnChance;
BL.turnChance = function (s, id, how, mind) { const p = _tc(s, id, how, mind), r = s.realm.hold[id]; return p && r && r.refusedSeat && BL.provOwner(s, HD(id).prov) === "you" ? clamp(p + 0.2, 0.02, 0.95) : p; };
const _fc2 = BL.fallChoose;
BL.fallChoose = function (s, choice) { const out = _fc2.apply(this, arguments); if (s.realm) seatCheck(s); return out; };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); if (s.realm && !s.realm.seatsSeen) s.realm.seatsSeen = BL.provincesHeld(s); };

/* ================= the season ================= */
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  _rs(s);
  if (!s.realm) return;
  WS(s); seatCheck(s); lordsSeason(s); alliancesSeason(s); risingsSeason(s); fallenSeason(s);
};

/* ================= 7. v3.0.2 (Renzio's call, 20 Dec: "a more clear north", Garrow rules the whole north) =================
   The Kessmoor March was House Talbrook's; now it's Garrow's (content.js). Old saves: whatever keeps Talbrook still holds in
   Kessmoor pass to Garrow, with a line in the news. Never in the middle of a war with either house, or a siege there: it
   waits for a quiet season. Your own keeps never move. */
function northFix(s) {
  const R = s.realm; if (!R || R.north302) return;
  if (!R.houses.talbrook || !R.houses.garrow || !BL.houseHoldings(s, "garrow").length) { R.north302 = 1; return; }
  if (R.houses.talbrook.war || R.houses.garrow.war || (s.siege && C.HOLDINGS[s.siege.target] && C.HOLDINGS[s.siege.target].prov === "kess")) return;
  const moved = Object.keys(C.HOLDINGS).filter(id => C.HOLDINGS[id].prov === "kess" && R.hold[id] && R.hold[id].liege === "talbrook");
  for (const id of moved) { R.hold[id].liege = "garrow"; if (R.lean && R.lean[id] === "garrow") delete R.lean[id]; }
  if (moved.length) { news(s, "House Talbrook gives up the Kessmoor March to House Garrow. The whole north answers to Greyhelm now."); hist(s, "garrow", "Took the Kessmoor March from House Talbrook."); hist(s, "talbrook", "Gave up the Kessmoor March to House Garrow."); }
  R.north302 = 1;
}
BL.northFix = northFix;
const _mig3 = BL.migrate;
BL.migrate = function (s) { if (_mig3) _mig3(s); northFix(s); };
const _rs3 = BL.realmSeason;
BL.realmSeason = function (s) { _rs3(s); if (s.realm && !s.realm.north302) northFix(s); };

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
