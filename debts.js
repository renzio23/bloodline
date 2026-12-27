/* v5.2.0: wealth as power. The book of debts.
   Gold lent to a named person, for a reason that is really there: a war, a burnt keep, a wedding, a hungry year, a new hall.
   What makes them pay is what they put up: their word, a keep, a child, or their voice for your crown.
   A debt is a leash and a temptation. They think twice before they fight you, unless the sum is big enough that fighting is
   cheaper. It can be called in for men, a peace, a silence or a voice instead of gold. It outlives both of you: heirs inherit
   what was signed. And your own paper can be bought by someone who hates you.
   No endless money: one loan a borrower, a few pages in the book, a flat fee, and nobody borrows without a need.
   State: s.debts = { next, notes[], past[], cool{}, claims[], raised[], kind[], asked, matched }. Optional on old saves. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^the /, "The "), HN = h => C.HOUSES[h].name;
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const hash = t => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17);
const bare = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady|King|Queen|Prince|Princess) /, "");
const D = s => s.debts || (s.debts = { next: 1, notes: [], past: [], cool: {}, claims: [], raised: [], kind: [], asked: -99, matched: -99, paper: null });
const peek = s => s.debts || { notes: [], past: [], cool: {}, claims: [], raised: [], kind: [], asked: -99, matched: -99, paper: null };
const news = (s, t) => B.news && B.news(s, t);
const hist = (s, h, t) => { if (h && C.HOUSES[h] && B.houseHist) B.houseHist(s, h, t); };
C.DEBT = { term: 8, pages: 4, cool: 12 };
C.DEBT_SEC = {
  word: { name: "Their word", fee: 0.2, desc: "Nothing but a name on paper. They like you for the trust." },
  keep: { name: "A keep in pledge", fee: 0.1, desc: "Default, and it's yours by law." },
  child: { name: "A child at your table", fee: 0.1, desc: "Raised in your hall until it's paid. Children remember who raised them." },
  voice: { name: "Their voice", fee: 0, desc: "No fee. If they can't pay, they'll name you when the realm picks a king." }
};

/* ================= who borrows, and why ================= */
// "h:garrow" is a great house (its head signs); "l:highgate" is the lord of a keep
B.debtor = function (s, key) {
  const [k, id] = String(key).split(":"); if (!s.realm) return null;
  if (k === "h") {
    const W = s.realm.houses[id]; if (!C.HOUSES[id] || !W || !B.houseVoice(s, id)) return null;
    const royal = B.crownHouse(s, id) && s.crown && !s.crown.vacant && s.crown.king, F = B.houseFamily(s, id), hd = F.find(p => p.role === "head");
    const name = royal ? s.crown.king.name : C.HOUSES[id].head;
    return { key, h: id, name, of: `House ${HN(id)}`, sex: royal ? (/^Queen/.test(name) ? "f" : "m") : hd ? hd.sex : /^Lady/.test(name) ? "f" : "m", op: W.op, war: !!W.war, royal: !!royal, sworn: B.houseSworn(s, id), W };
  }
  const r = s.realm.hold[id], L = r && r.lord; if (!L || !HD(id)) return null;
  return { key, id, name: L.name, of: hm(id), sex: L.sex, op: L.op || 0, war: !!(C.HOUSES[r.liege] && s.realm.houses[r.liege].war), mine: r.liege === "you", L, liege: r.liege };
};
const landsOf = (s, p) => p.h ? B.houseKeeps(s, p.h) : [p.id];
B.debtRents = (s, p) => landsOf(s, p).reduce((a, id) => a + B.holdingGold(s, id), 0);
// The need is read from the world, never rolled, so looking at the page changes nothing.
B.debtNeed = function (s, key) {
  const p = B.debtor(s, key); if (!p || p.war || s.title < 4) return null;
  const ids = landsOf(s, p), R = s.realm, hold = id => R.hold[id];
  const foe = p.h && (R.aiwars || []).map(w => w[0] === p.h ? w[1] : w[1] === p.h ? w[0] : null).find(Boolean);
  const broken = ids.find(id => (hold(id).scar || 0) >= 0.12), trouble = !p.h && hold(p.id).trouble;
  const poor = ids.filter(id => B.prosOf(s, id) < 35)[0];
  const bride = p.h && !p.royal && B.houseFamily(s, p.h).find(k => /child|heir/.test(k.role) && !k.wed && !k.kept && !k.promised && B.ageNow(s, k.born) >= C.WED_AGE && B.ageNow(s, k.born) < 40 && !B.atTable(s, k));
  const turn = hash(key + Math.floor(s.turn / 8)) % 5;   // what a house wants changes every two years
  let k, why;
  if (foe) { k = "war"; why = `men and iron for the war with House ${HN(foe)}`; }
  else if (broken) { k = "build"; why = `masons for ${hm(broken)}, still broken from the war`; }
  else if (trouble) { k = "trouble"; why = `spears to clear ${hm(p.id)}`; }
  else if (poor) { k = "seed"; why = `seed and oxen for ${hm(poor)}, where people are leaving`; }
  else if (R.harvest != null && R.harvest <= 1 && turn < 3) { k = "bread"; why = "bread until the next harvest"; }
  else if (bride && turn === 0) { k = "dowry"; why = `a dowry for ${bare(bride.name).split(" ")[0]}`; }
  else if (turn === 1) { k = "hall"; why = p.h ? ["a fleet of new barges", "a hall to outshine their neighbours'", "a tourney the realm will talk about"][hash(key) % 3] : ["a new roof for the great hall", "a mill the old lord never finished", "a son's armour and horse"][hash(p.id) % 3]; }
  else return null;
  const rents = B.debtRents(s, p), ask = clamp(Math.round(rents * (p.h ? 0.45 : 0.9) / 50) * 50, 150, p.h ? 12000 : 3000);
  return { key, p, k, why, ask };
};
// v6.0.0: the head of a house that knelt signs for the house, not twice
const spokesman = (s, id) => { const L = s.realm.hold[id].lord, h = L && (L.kneeled || L.head); return !!(h && C.HOUSES[h] && B.houseSworn(s, h) && B.headSits(s, h) === id); };
B.debtKeys = function (s) {
  if (!s.realm || s.title < 4) return [];
  const mine = B.myProvs(s), great = B.greatTrade(s);
  return (great ? B.voices(s).map(h => "h:" + h) : [])
    .concat(Object.keys(s.realm.hold).filter(id => HD(id) && s.realm.hold[id].lord && !(HD(id).seat && C.HOUSES[s.realm.hold[id].liege]) && (s.realm.hold[id].liege === "you" || mine.includes(HD(id).prov)) && !(great && spokesman(s, id))).map(id => "l:" + id));
};
const busy = (s, key) => peek(s).notes.some(n => n.key === key || (key[0] === "h" && n.key === "l:" + B.headSits(s, key.slice(2)))) || (peek(s).cool[key] || 0) > s.turn;
B.borrowers = s => B.debtKeys(s).filter(k => !busy(s, k)).map(k => B.debtNeed(s, k)).filter(n => n && n.p.op >= -20)
  .sort((a, b) => (b.p.h ? 1 : 0) - (a.p.h ? 1 : 0) || b.ask - a.ask);
B.debtRoom = s => C.DEBT.pages - peek(s).notes.length;
B.lendWhy = (s, n) => B.debtRoom(s) <= 0 ? `Your clerks keep ${C.DEBT.pages} debts at a time. Settle one first.` : s.gold < n.ask ? `They need ${fmt(n.ask)} gold.` : "";
const pledge = (s, p) => p.sworn ? null : p.h ? landsOf(s, p).filter(id => !HD(id).seat && s.realm.hold[id].lord).sort((a, b) => B.steadyRent(s, b) - B.steadyRent(s, a))[1] || landsOf(s, p).find(id => !HD(id).seat && s.realm.hold[id].lord) : p.mine ? null : p.id;
const youngest = (s, p) => p.h && !p.royal ? B.houseFamily(s, p.h).filter(k => /child|heir/.test(k.role) && !k.wed && !k.kept && B.ageNow(s, k.born) >= 5 && B.ageNow(s, k.born) < 16).sort((a, b) => b.born - a.born)[0] : null;
B.debtSecs = function (s, n) {
  const p = n.p, out = ["word"], kp = pledge(s, p), kid = youngest(s, p);
  if (kp) out.push("keep"); if (kid) out.push("child");
  if (p.h && !p.royal && s.title < 6 && p.op >= 10 && !(s.dep && s.dep.acclaim && s.dep.acclaim[p.h])) out.push("voice");
  return out.map(k => { const S = C.DEBT_SEC[k]; return { k, name: S.name, owed: Math.round(n.ask * (1 + S.fee)), keep: k === "keep" ? kp : null, kid: k === "child" ? kid : null,
    desc: k === "keep" ? (p.h ? `${hm(kp)}. ${S.desc}` : `${hm(kp)} itself. Default, and ${p.name} ${B.oathNow && !B.oathNow(s, kp) ? "is your friend for good" : "kneels to you"}.`) : k === "child" ? `${kid.name}, ${B.ageNow(s, kid.born)}. ${S.desc}` : S.desc }; });
};
B.lend = function (s, key, sec) {
  if (busy(s, key)) return "They already owe you.";
  const n = B.debtNeed(s, key); if (!n) return "They don't need your gold now.";
  const why = B.lendWhy(s, n); if (why) return why; if (n.p.op < -20) return "They won't take your gold.";
  const S = B.debtSecs(s, n).find(x => x.k === sec); if (!S) return "They won't offer that.";
  const K = D(s), p = n.p; s.gold -= n.ask;
  const note = { id: K.next++, key, h: p.h || null, who: p.name, sex: p.sex, of: p.of, amt: n.ask, owed: S.owed, sec, why: n.why, k: n.k, at: s.turn, date: B.date(s), due: s.turn + C.DEBT.term, maker: s.hero.name, late: 0 };
  if (S.keep) note.keep = S.keep; if (S.kid) note.kid = { name: S.kid.name, born: S.kid.born, sex: S.kid.sex };
  K.notes.push(note); like(s, p, sec === "word" ? 10 : sec === "child" ? 2 : 5);
  if (n.k === "trouble") s.realm.hold[p.id].trouble = null;   // the gold does what it was asked for
  if (n.k === "bread") for (const id of landsOf(s, p)) s.realm.hold[id].pros = clamp(B.prosOf(s, id) + 3, 0, 100);
  if (n.k === "build" || n.k === "seed") for (const id of landsOf(s, p)) { const r = s.realm.hold[id]; if (r.scar) r.scar = Math.max(0, r.scar - 0.2); if (B.prosOf(s, id) < 50) r.pros = B.prosOf(s, id) + 6; }
  if (n.k === "war") { const w = s.realm.aiwars.find(w => w.includes(p.h)); const foe = w && (w[0] === p.h ? w[1] : w[0]); if (foe && s.realm.houses[foe]) s.realm.houses[foe].op = clamp(s.realm.houses[foe].op - 6, -100, 100); }
  chron(s, `Lent ${fmt(n.ask)} gold to ${p.name}, for ${n.why}.`); hist(s, p.h, `Borrowed ${fmt(n.ask)} gold from ${B.heroName(s)}.`);
  return `${p.name} signs for ${fmt(S.owed)} gold, due in two years.${S.keep ? ` ${hm(S.keep)} is written into the margin.` : ""}${S.kid ? ` ${S.kid.name} arrives with one chest and a brave face.` : ""}`;
};
function like(s, p, n) { if (!p) return; if (p.W) p.W.op = clamp(p.W.op + n, -100, 100); else if (p.L) p.L.op = clamp((p.L.op || 0) + n, 0, 100); }
const noteOf = (s, id) => peek(s).notes.find(n => n.id === +id);
function close(s, n, how, text) {
  const K = D(s); K.notes = K.notes.filter(x => x !== n); K.cool[n.key] = s.turn + C.DEBT.cool;
  K.past.unshift({ who: n.who, of: n.of, amt: n.amt, how, date: B.date(s), maker: n.maker, text: text || "" }); if (K.past.length > 16) K.past.pop();
  if (n.kid) { const old = K.raised.find(x => x.name === n.kid.name && x.born === n.kid.born); if (how === "kept") { const c = old || (K.raised.push({ ...n.kid, h: n.h }), K.raised.at(-1)); Object.assign(c, { kept: 1, by: s.hero.name, at: s.turn, owed: n.owed, bond: 30 + Math.min(12, s.turn - n.at) }); delete c.over; }   // v5.2.1: a person from here on (kept.js)
    else if (s.turn - n.at >= 4 && !old) K.raised.push({ ...n.kid, h: n.h, kept: 0, by: s.hero.name }); }
}

/* ================= will they pay? ================= */
// Only what the realm can see goes into the words you're shown. A lord's own temper moves the real dice a little.
B.debtOdds = function (s, n, secret) {
  const p = B.debtor(s, n.key); if (!p) return 0;
  const R = s.realm, ids = landsOf(s, p), rents = B.debtRents(s, p);
  let x = 0.66 + clamp(p.op, -60, 60) / 250;
  if (n.owed > rents * 1.2) x -= 0.2;
  if (p.h && (R.aiwars || []).some(w => w.includes(p.h))) x -= 0.2;
  if (ids.some(id => (R.hold[id].scar || 0) > 0.12 || R.hold[id].trouble)) x -= 0.1;
  if (n.heir) x -= 0.12; if (n.maker !== s.hero.name) x -= 0.08;
  if (n.sec !== "word") x += 0.08; if (peek(s).shamed > s.turn) x += 0.1;
  if (p.royal) x -= 0.15;
  if (secret && p.L) { const T = p.L.traits || []; x += (T.includes("honest") || T.includes("loyal") ? 0.08 : 0) - (T.includes("greedy") ? 0.12 : 0); }
  return clamp(x, 0.05, 0.94);
};
B.debtWord = x => x >= 0.85 ? "Good for it" : x >= 0.65 ? "Likely to pay" : x >= 0.45 ? "Could go either way" : x >= 0.25 ? "Doubtful" : "Unlikely to pay";
B.debtTempted = (s, n) => { const p = B.debtor(s, n.key); return !!(p && p.h && !p.sworn && !n.kid && !B.bound(s, p.h) && p.op < -10 && n.owed > B.debtRents(s, p) * 0.35); };

/* ================= leverage: what a debt can be turned into ================= */
B.debtCalls = function (s, n) {
  const p = B.debtor(s, n.key), out = [], add = (k, name, desc, why, danger) => out.push({ k, name, desc, why: why || "", danger });
  if (!p) return out; const half = Math.round(n.owed / 2), R = s.realm;
  if (p.war && p.h) { add("peace", "Tear it up for peace", `Strike out all ${fmt(n.owed)} gold. The war ends, with two years' truce.`, p.W.weary < 2 && n.owed < B.peaceCost(s, p.h) ? "Too little, too soon. They're still fresh." : ""); return out; }
  if (p.h) {
    const foe = (R.aiwars || []).map(w => w[0] === p.h ? w[1] : w[1] === p.h ? w[0] : null).find(Boolean);
    if (foe) add("cease", `Make them leave House ${HN(foe)} alone`, `Strike out ${fmt(half)}. The war stops, and both houses know who stopped it.`);
    if (!p.royal) add("men", "Take it in men", `Strike out ${fmt(half)}. ${p.sworn ? "Every lord of theirs answers your banners for a year, whatever they think of you." : `About ${fmt(Math.round(B.houseStrength(s, p.h) * 0.06))} of their men answer your banners for a year.`}`);
    if (!p.royal && s.title < 6 && s.dep && !(s.dep.acclaim && s.dep.acclaim[p.h])) add("voice", "Take it in a voice", `Strike out all of it. They'll name you when the realm picks a king.`, p.op < 0 ? "They'd need to dislike you less (opinion 0)." : "");
    const ally = B.alliesOf(s, p.h).find(a => R.houses[a] && R.houses[a].war);
    if (ally) add("break", `End their alliance with House ${HN(ally)}`, `Strike out ${fmt(half)}. Your enemy loses them.`);
  } else if (p.mine) {
    add("men", "Take it in men", `Strike out ${fmt(half)}. Every man answers for a year, whatever ${he(p)} thinks of you.`);
    add("quiet", `Buy ${his(p)} silence`, `Strike out ${fmt(half)}. No demands, no plots, for three years.`);
  }
  add("demand", "Demand it now", `${B.debtWord(B.debtOdds(s, n) - 0.15)}. ${cap(he(p))} won't thank you for it.`, s.turn - n.at < 2 ? "The ink is still wet." : n.late ? "Already overdue." : "");
  add("forgive", "Forgive it", `Burn the page. ${p.h ? "Opinion +25" : "Opinion +30"}, and the family will tell your children about it.`);
  return out;
};
B.debtCall = function (s, id, k) {
  const n = noteOf(s, id); if (!n) return ""; const o = B.debtCalls(s, n).find(x => x.k === k); if (!o) return ""; if (o.why) return o.why;
  const p = B.debtor(s, n.key), R = s.realm, spend = () => { n.owed -= Math.round(n.owed / 2); };
  if (k === "peace") { B.endWar(p.W); p.W.weary = 0; p.W.truce = Math.max(p.W.truce || 0, s.turn + 8); close(s, n, "peace"); chron(s, `Bought peace with House ${HN(p.h)} with ${bare(n.who)}'s own debt.`, true); news(s, `House ${HN(p.h)} makes peace with ${B.heroName(s)}.`); return `You hold the paper over a candle. ${p.name} signs the peace before it's ash.`; }
  if (k === "cease") { const w = R.aiwars.find(w => w.includes(p.h)), foe = w[0] === p.h ? w[1] : w[0]; R.aiwars = R.aiwars.filter(x => x !== w); spend(); if (R.houses[foe]) R.houses[foe].op = clamp(R.houses[foe].op + 12, -100, 100); like(s, p, -4); news(s, `House ${HN(p.h)} and House ${HN(foe)} lay down their arms. ${B.heroName(s)} is said to hold the purse.`); chron(s, `Ended the war of House ${HN(p.h)} and House ${HN(foe)} without a sword drawn.`, true); return `One letter, and the armies go home. House ${HN(foe)} sends you a cask of something old. ${fmt(n.owed)} gold still owed.`; }
  if (k === "men") { spend(); if (p.sworn) for (const id of B.kneltKeeps(s, p.h)) s.realm.hold[id].lord.answers = s.turn + 4; else if (p.h) { s.dep.lent = s.dep.lent || {}; s.dep.lent[p.h] = s.turn + 4; } else p.L.answers = s.turn + 4; return `${p.name} will pay in spears for a year. ${fmt(n.owed)} gold still owed.`; }
  if (k === "voice") { s.dep.acclaim = s.dep.acclaim || {}; s.dep.acclaim[p.h] = 1; close(s, n, "voice"); hist(s, p.h, `Promised ${B.heroName(s)} their voice for a debt.`); return `${p.name} will name you when the time comes. You burn the page together.`; }
  if (k === "break") { const a = B.alliesOf(s, p.h).find(a => R.houses[a] && R.houses[a].war); R.alliances = R.alliances.filter(x => !((x.a === p.h && x.b === a) || (x.b === p.h && x.a === a))); spend(); news(s, `The alliance of House ${HN(p.h)} and House ${HN(a)} is over.`); return `House ${HN(p.h)} writes to House ${HN(a)} with regrets. ${fmt(n.owed)} gold still owed.`; }
  if (k === "quiet") { spend(); p.L.held = Math.max(p.L.held || 0, s.turn + 12); p.L.agenda = null; p.L.grudge = 0; return `${p.name} finds ${he(p)} has nothing to ask for after all. ${fmt(n.owed)} gold still owed.`; }
  if (k === "demand") { like(s, p, -10); if (chance(s, clamp(B.debtOdds(s, n, 1) - 0.15, 0.05, 0.95))) return paid(s, n, "early"); n.due = s.turn; n.late = 1; s.queue.push("debt_due:" + n.id); return `${p.name} asks for time. You'll have ${his(p)} answer this season.`; }
  if (k === "forgive") return forgive(s, n);
  return "";
};
function paid(s, n, how) {
  const p = B.debtor(s, n.key); s.gold += n.owed; if (how !== "early") like(s, p, 3); close(s, n, "paid");
  return `${n.who} pays in full: +${fmt(n.owed)} gold.${n.kid ? ` ${bare(n.kid.name).split(" ")[0]} goes home taller, and looks back twice.` : ""}`;
}
function forgive(s, n) {
  const p = B.debtor(s, n.key); like(s, p, p && p.h ? 25 : 30); close(s, n, "forgiven");
  const K = D(s); K.kind.push({ key: n.key, by: s.hero.name, who: n.who }); if (K.kind.length > 12) K.kind.shift();
  chron(s, `Forgave ${n.who} ${fmt(n.owed)} gold.`, true); hist(s, n.h, `${B.heroName(s)} forgave the house its debt.`);
  return `You burn the page in front of ${n.who}. For a moment ${he(n)} can't find a word. ${cap(his(n))} children will hear about this.`;
}
// the pledge falls due: by law it's yours, but a proud house may still make you come and take it
B.pledgeResist = function (s, n) { const p = B.debtor(s, n.key); if (!p || (p.h && B.bound(s, p.h))) return 0; const their = p.h ? B.houseStrength(s, p.h) : s.realm.hold[p.id].levy, you = B.yourStrength(s); return clamp(0.12 + 0.55 * their / Math.max(1, their + you) - p.op / 300, 0.05, 0.75); };
function takePledge(s, n) {
  const r = s.realm.hold[n.keep], p = B.debtor(s, n.key), h = r && C.HOUSES[r.liege] ? r.liege : null;
  if (!r || !r.lord || r.liege === "you" || (n.h && r.liege !== n.h)) { close(s, n, "lost"); return `${hm(n.keep)} has changed hands since the ink dried. The pledge is worth nothing now.`; }
  if (chance(s, B.pledgeResist(s, n))) {
    const W = h && s.realm.houses[h]; if (W && !W.war) { B.blame(s, h, "pledge", { id: n.keep }); W.war = 1; W.weary = 0; W.op = Math.min(W.op, -40); s.stop = s.stop || "war"; }
    n.war = 1; chron(s, `${n.who} refused to hand over ${hm(n.keep)}, pledged for a debt.`, true); news(s, `${bare(n.who)} breaks a sealed pledge. ${hm(n.keep)} bars its gates to ${B.heroName(s)}.`);
    for (const x in s.realm.houses) if (x !== h && s.realm.houses[x].op < 60) s.realm.houses[x].op = clamp(s.realm.houses[x].op + 3, -100, 100);
    return `The gates of ${hm(n.keep)} stay shut${W ? `, and House ${HN(h)} goes to war rather than pay` : ""}. But the seal is real and the realm has read it: every other house thinks a little better of you, and the men inside know whose keep it is.`;
  }
  if (n.key[0] === "l" && h && B.winOver && !B.winOver(s, n.keep, { op: 50, how: "debt" })) {   // v8.1.0: his own debt, and somebody else's oath
    close(s, n, "pledge"); return `A clerk reads the paper aloud in the hall at ${hm(n.keep)}. House ${HN(h)} is still ${his(r.lord)} lord, and paper can't change that. It can change the rest. ${r.lord.name} pours you a drink ${he(r.lord)} can't afford. "Well," ${he(r.lord)} says. "What can I do for you?"`; }
  r.liege = "you"; r.was = h; r.lord.op = Math.max(r.lord.op || 0, 38); r.lord.opL = 0; if (h) s.realm.houses[h].op = clamp(s.realm.houses[h].op - 18, -100, 100);
  if (B.keyeHeat) B.keyeHeat(s, 5, `You took ${hm(n.keep)} for a debt`);
  close(s, n, "pledge"); chron(s, `Took ${hm(n.keep)} for ${bare(n.who)}'s debt, without a blow.`, true); hist(s, h, `Lost ${hm(n.keep)} to ${B.heroName(s)} for a debt.`); news(s, `${hm(n.keep)} passes to ${B.heroName(s)}: a pledge, unpaid.`);
  if (B.checkHighLord) B.checkHighLord(s);
  return `A clerk reads the paper aloud at the gate of ${hm(n.keep)}, and the gate opens. ${r.lord.name} kneels, more puzzled than angry. No blood, no siege.`;
}

/* ================= rebuilding someone else's keep: a gift in stone ================= */
B.stoneCost = (s, id) => { const r = s.realm.hold[id]; return Math.max(150, Math.round((B.steadyRent(s, id) * 0.35 + (r.scar || 0) * 900) / 10) * 10); };
B.stoneOk = function (s, id) {
  const r = s.realm && s.realm.hold[id]; if (!r || !r.lord || s.title < 4 || B.isFallen(s, id)) return null;
  const W = C.HOUSES[r.liege] && s.realm.houses[r.liege]; if (W && W.war) return null;
  if (r.stone && r.stone.by === s.hero.name) return null;
  if (!((r.scar || 0) >= 0.06 || B.prosOf(s, id) < 45)) return null;
  const cost = B.stoneCost(s, id); return { cost, why: s.gold < cost ? "Not enough gold." : "" };
};
B.raiseStone = function (s, id) {
  const o = B.stoneOk(s, id); if (!o) return ""; if (o.why) return o.why;
  const r = s.realm.hold[id]; s.gold -= o.cost; r.scar = 0; r.pros = clamp(B.prosOf(s, id) + 15, 0, 100);
  r.lord.op = clamp((r.lord.op || 0) + (r.liege === "you" ? 18 : 25), 0, 100); if (C.HOUSES[r.liege]) s.realm.houses[r.liege].op = clamp(s.realm.houses[r.liege].op + 6, -100, 100);
  r.stone = { by: s.hero.name, house: s.house ? s.house.name : bare(B.heroName(s)), date: B.date(s) };
  chron(s, `Rebuilt ${hm(id)} for ${r.lord.name}.`, true);
  return `Carts of timber and lime go to ${hm(id)}, and the first of them gets there before anybody has decided which gate to let it in at. Over the new gate the masons cut your name. People will read it long after you're gone.`;
};
// Men are slow to die on a wall that you built. And a pledged keep knows whose it is.
const _def = B.defenders;
B.defenders = function (s, id) {
  const d = _def(s, id), r = s.realm.hold[id], n = peek(s).notes.find(x => x.keep === id && x.war);
  if (r && r.liege !== "you" && (r.stone || n)) d.gar = Math.max(20, Math.round(d.gar * (r.stone ? 0.75 : 1) * (n ? 0.75 : 1)));
  return d;
};

/* ================= a match of your making ================= */
const free = (s, h) => B.houseFamily(s, h).filter(k => /child|heir/.test(k.role) && !k.wed && !k.kept && !k.promised && B.ageNow(s, k.born) >= C.WED_AGE && B.ageNow(s, k.born) < 50 && !k.fate && !B.atTable(s, k));
B.matchCost = (s, a, b) => Math.round((300 + (B.houseMen(s, a) + B.houseMen(s, b)) * 0.012) / 50) * 50;
B.matchPairs = function (s) {
  if (!s.realm || !B.greatTrade(s)) return [];
  const H = B.voices(s).filter(h => !B.crownHouse(s, h) && !s.realm.houses[h].war && s.realm.houses[h].op >= -15), out = [];
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) {
    const [a, b] = [H[i], H[j]]; if (B.alliesOf(s, a).includes(b) || B.alliesOf(s, a).length > 1 || B.alliesOf(s, b).length > 1) continue;
    const A = free(s, a), Z = free(s, b); let hit = null;
    for (const x of A) for (const y of Z) if (x.sex !== y.sex && (!hit || Math.abs(x.born - y.born) < Math.abs(hit[0].born - hit[1].born))) hit = [x, y];
    if (!hit || Math.abs(hit[0].born - hit[1].born) > 18) continue;
    out.push({ a, b, x: hit[0], y: hit[1], cost: B.matchCost(s, a, b), war: s.realm.aiwars.some(w => w.includes(a) && w.includes(b)) });
  }
  // two offers a person at most, so the page isn't one lucky bachelor
  const n = {}, ok = p => { const who = [p.x.name + p.x.born, p.y.name + p.y.born]; if (who.some(k => (n[k] || 0) >= 2)) return false; for (const k of who) n[k] = (n[k] || 0) + 1; return true; };
  return out.sort((p, q) => q.war - p.war || p.cost - q.cost).filter(ok).slice(0, 4);
};
B.matchWhy = s => s.turn - peek(s).matched < 8 ? "One match every two years. Let the last bells stop first." : "";
B.makeMatch = function (s, a, b) {
  const m = B.matchPairs(s).find(p => p.a === a && p.b === b); if (!m) return "They won't have it."; const why = B.matchWhy(s); if (why) return why; if (s.gold < m.cost) return `The two dowries come to ${fmt(m.cost)} gold.`;
  const R = s.realm; s.gold -= m.cost; D(s).matched = s.turn; m.x.wed = b; m.y.wed = a;
  R.aiwars = R.aiwars.filter(w => !(w.includes(a) && w.includes(b))); R.alliances.push({ a, b, since: s.turn, by: s.hero.name });
  for (const h of [a, b]) R.houses[h].op = clamp(R.houses[h].op + (m.war ? 18 : 12), -100, 100);
  const t = `${m.x.name} married ${m.y.name}. ${B.heroName(s)} paid both dowries.`; hist(s, a, t); hist(s, b, t); news(s, `A wedding joins House ${HN(a)} and House ${HN(b)}. ${B.heroName(s)} gave the bride's chest and the groom's horse.`);
  chron(s, `Married ${m.x.name} to ${m.y.name}${m.war ? ", and ended a war at the altar" : ""}.`, true);
  return `${m.x.name} and ${m.y.name} are married in the rain, and seem not to mind each other. ${m.war ? "Two armies go home. " : ""}Two houses are one party now, and both remember who paid.`;
};

/* ================= backing a claimant ================= */
C.CLAIM_TERMS = { kneel: { name: "Stand with me", desc: "If it works, the new lord is your friend: men when you ask, and an oath the day one can be given." }, friend: { name: "Owe me", desc: "If it works, nothing changes on the map. But the lord inside is yours, the day you need the gate opened." } };
B.claimTargets = function (s) {
  if (!s.realm || s.title < 4) return []; const R = s.realm, near = new Set(B.myProvs(s).flatMap(p => [p].concat(C.PROVINCES[p].adj || [])));
  return Object.keys(R.hold).filter(id => { const r = R.hold[id]; return HD(id) && !HD(id).seat && r.lord && C.HOUSES[r.liege] && near.has(HD(id).prov) && !r.lord.owes && !B.risingAt(s, id) && !B.isFallen(s, id) && !(s.siege && s.siege.target === id) && (r.lord.heirOf || (r.lord.opL != null && r.lord.opL < 50)); })
    .map(id => { const L = R.hold[id].lord, z = hash(L.name + id), sex = z % 4 ? "m" : "f", nm = C.NAMES[sex][z % C.NAMES[sex].length], sur = L.house || L.name.split(" ").pop();
      return { id, name: `${sex === "f" ? "Dame" : "Ser"} ${nm} ${sur}`, sex, rel: L.heirOf ? `passed over when ${L.heirOf} died` : `${L.name}'s own ${sex === "f" ? "sister" : "brother"}, and ashamed of ${him(L)}`, cost: Math.round((250 + R.hold[id].levy * 0.12 + B.steadyRent(s, id) * 2.5) / 10) * 10 }; })
    .filter(c => !R.hold[c.id].lord.name.includes(c.name.split(" ")[1])).sort((a, b) => a.cost - b.cost).slice(0, 4).map(c => ({ ...c, name: B.unlike(s, c.name, c.sex) }));
};
B.claimOdds = (s, id, term) => { const r = s.realm.hold[id], L = r && r.lord; if (!L) return 0; const h = r.liege; return clamp(0.42 + (L.opL != null && L.opL < 35 ? 0.12 : 0) + (s.realm.houses[h] && s.realm.houses[h].war ? 0.12 : 0) + (B.prosOf(s, id) < 40 ? 0.08 : 0) + (term === "friend" ? 0.1 : 0) - Math.min(0.15, B.houseStrength(s, h) / 500000), 0.1, 0.8); };
B.claimWhy = s => s.turn - (peek(s).claimed ?? -99) < 8 ? "One claimant every two years, or the realm will see your hand in all of it." : "";
B.backClaim = function (s, id, term) {
  const cw = B.claimWhy(s); if (cw) return cw;
  const c = B.claimTargets(s).find(x => x.id === id); if (!c || !C.CLAIM_TERMS[term]) return "That moment has passed."; if (peek(s).claims.length) return "You're already paying for one claim."; if (s.gold < c.cost) return `It takes ${fmt(c.cost)} gold.`;
  s.gold -= c.cost; D(s).claimed = s.turn; D(s).claims.push({ id, name: c.name, sex: c.sex, term, at: s.turn, ripe: s.turn + 3, cost: c.cost, lord: s.realm.hold[id].lord.name, h: s.realm.hold[id].liege });
  return `${c.name} counts the gold twice and laughs. "I'd have done it for half." By next year you'll know.`;
};
// a friend inside the walls: the gate opens once, when you're at war with the liege
B.friendGate = (s, id) => { const r = s.realm && s.realm.hold[id], L = r && r.lord; return !!(L && L.owes && C.HOUSES[r.liege] && s.realm.houses[r.liege].war && !B.isFallen(s, id)); };
B.openGate = function (s, id) {
  if (!B.friendGate(s, id)) return ""; const r = s.realm.hold[id], h = r.liege, L = r.lord;
  r.liege = "you"; r.was = h; delete L.owes; L.op = Math.max(L.op || 0, 65); L.opL = 0; if (s.siege && s.siege.target === id) s.siege = null;
  chron(s, `${L.name} opened the gates of ${hm(id)} to you.`, true); hist(s, h, `${L.name} opened ${hm(id)} to ${B.heroName(s)}.`); news(s, `${hm(id)} opens its gates to ${B.heroName(s)} in the night.`);
  if (B.checkHighLord) B.checkHighLord(s);
  return `Before dawn the gate of ${hm(id)} swings open and ${L.name} walks out alone, carrying the keys. "You paid for these," ${he(L)} says.`;
};

/* ================= the season ================= */
function claimsSeason(s) {
  const K = s.debts; for (const c of K.claims.slice()) {
    const r = s.realm.hold[c.id]; if (!r || !r.lord || r.liege !== c.h || r.lord.name !== c.lord) { K.claims = K.claims.filter(x => x !== c); say(s, `${c.name} came to ${hm(c.id)} too late. The world there had already changed, and your gold with it.`); continue; }
    if (s.turn < c.ripe) continue; K.claims = K.claims.filter(x => x !== c);
    const W = s.realm.houses[c.h], p = B.claimOdds(s, c.id, c.term), old = r.lord;
    if (chance(s, p)) {
      const sur = c.name.split(" ").slice(2).join(" ");
      r.lord = { name: `${c.sex === "f" ? "Lady" : "Lord"} ${c.name.split(" ").slice(1).join(" ")}`, sex: c.sex, traits: ["ambitious"], gen: 4, op: 75, opL: c.term === "friend" ? 55 : 0, house: sur, banner: old.banner || null, born: s.year - 32, die: 68 };
      if (c.term === "kneel" && B.winOver && !B.winOver(s, c.id, { op: 75, how: "claim" })) { const known = chance(s, 0.65); news(s, `${old.name} is thrown out of ${hm(c.id)} by ${his(c)} own kin.`); say(s, `${r.lord.name} holds ${hm(c.id)}, for House ${HN(c.h)}, and for you.${known ? B.courtFound(s, c.h, c.id, 15) : ` Nobody's asked who paid.`}`); }
      else if (c.term === "kneel") { r.liege = "you"; r.was = c.h; W.op = clamp(W.op - 20, -100, 100); if (B.keyeHeat) B.keyeHeat(s, 6, `You put a claimant in ${hm(c.id)}`); chron(s, `${r.lord.name} took ${hm(c.id)} with your gold, and swore to you.`, true); news(s, `${old.name} is thrown out of ${hm(c.id)} by ${his(c)} own kin. The new lord swears to ${B.heroName(s)}.`); if (B.checkHighLord) B.checkHighLord(s); say(s, `${r.lord.name} holds ${hm(c.id)}, and swears it to you as promised.`); }
      else { r.lord.owes = { to: s.house ? s.house.name : B.heroName(s), at: s.turn }; news(s, `${r.lord.name} takes ${hm(c.id)} from ${his(c)} own kin. House ${HN(c.h)} shrugs, and accepts ${his(c)} oath.`); chron(s, `Put ${r.lord.name} in ${hm(c.id)}, quietly.`); say(s, `${r.lord.name} holds ${hm(c.id)} now, sworn to House ${HN(c.h)}. A small wrapped key arrives with no letter.`); }
    } else {
      const known = chance(s, c.term === "friend" ? 0.35 : 0.65); news(s, `A rising of kin at ${hm(c.id)} is put down.`);
      if (known) { W.op = clamp(W.op - 22, -100, 100); if (!W.war && !(W.truce > s.turn) && !B.bound(s, c.h) && s.realm.liege !== c.h && (!B.warRoom || B.warRoom(s, c.h)) && chance(s, 0.25)) { B.blame(s, c.h, "purse", { id: c.id }); W.war = 1; W.weary = 0; s.stop = s.stop || "war"; } }
      if (chance(s, 0.5) && s.realm.standouts && s.realm.standouts.length < 4) { const v = B.newCaptain(s, { bond: 55, skill: 5 }); v.name = c.name; v.sex = c.sex; v.ser = 1; B.carry(c, v); s.realm.standouts.push(v); say(s, `${c.name} failed at ${hm(c.id)} and rode through the night to your gate with an arrow in the saddle. A sword for your service, if you want one.${known ? ` House ${HN(c.h)} knows who paid.` : ""}`); }
      else say(s, `${c.name} died under the gate of ${hm(c.id)}.${known ? ` House ${HN(c.h)} found your gold in ${his(c)} saddlebags${W.war ? ", and has gone to war over it" : ""}.` : " Nobody has asked where the gold came from."}`);
    }
  }
}
function notesSeason(s) {
  const K = s.debts;
  for (const n of K.notes.slice()) {
    const p = B.debtor(s, n.key);
    if (!p || (n.h && !p.h)) { close(s, n, "lost"); say(s, `${n.who}'s debt of ${fmt(n.owed)} gold is worth nothing now. There's no one left to pay it.`); continue; }
    if (bare(p.name) !== bare(n.who)) { const old = n.who; n.who = p.name; n.sex = p.sex; n.heir = old; say(s, `${old} is gone. ${p.name} finds your seal among the papers: ${fmt(n.owed)} gold.${n.sec === "word" ? " It was another's word, not theirs." : ""}`); }
    if (p.sworn && n.keep) { say(s, `House ${HN(p.h)} kneels to you, so the pledge of ${hm(n.keep)} means nothing: it's yours to command already. ${n.who}'s word still stands for ${fmt(n.owed)} gold.`); delete n.keep; if (n.sec === "keep") n.sec = "word"; }   // v6.0.0
    if (n.war) { if (p.war) continue; delete n.war; n.late = 1; n.due = s.turn + 2; say(s, `The war is over, and ${n.who} still owes you ${fmt(n.owed)} gold.`); continue; }
    if (p.war) { if (!n.paused) n.paused = n.due - s.turn; continue; }
    if (n.paused != null) { n.due = s.turn + Math.max(2, n.paused); delete n.paused; }
    if (s.turn < n.due || s.queue.some(q => q === "debt_due:" + n.id)) continue;
    if (chance(s, B.debtOdds(s, n, 1))) say(s, paid(s, n)); else s.queue.push("debt_due:" + n.id);
  }
}
// A child raised at your table grows up, and one day sits in the high seat
function raisedSeason(s) {
  for (const c of s.debts.raised) { if (c.done || c.kept || !c.h || !s.realm.houses[c.h]) continue; const p = B.debtor(s, "h:" + c.h); if (!p || bare(p.name) !== bare(c.name)) continue; c.done = 1; like(s, p, 35); say(s, `${p.name} rules House ${HN(c.h)} now. ${cap(he(p))} learned to read in your hall, and still writes the way your clerks taught ${him(p)}. (Opinion +35.)`); chron(s, `${p.name}, raised in this house for a debt, became head of House ${HN(c.h)}.`, true); }
}
const _rs = B.realmSeason;
B.realmSeason = function (s) {
  const on = s.realm && s.title >= 4 && !s.dead, K = on && s.debts, was = K && K.notes.length ? Object.keys(s.realm.houses).filter(h => s.realm.houses[h].war) : null;
  const stop = s.stop; _rs.apply(this, arguments); if (!on || s.dead) return;
  if (was) {
    const fresh = Object.keys(s.realm.houses).filter(h => s.realm.houses[h].war && !was.includes(h)); let held = 0;
    for (const h of fresh) { const n = K.notes.find(x => x.h === h); if (!n) continue;
      if (B.debtTempted(s, n)) { n.war = 1; say(s, `House ${HN(h)} has done the sum: a war costs less than the ${fmt(n.owed)} gold they owe you.`); continue; }
      if (!chance(s, n.kid ? 0.85 : 0.55)) continue;
      B.endWar(s.realm.houses[h]); s.realm.houses[h].truce = Math.max(s.realm.houses[h].truce || 0, s.turn + 4); held++;
      say(s, n.kid ? `Then ${n.who} remembers who sits at your table. House ${HN(h)} calls its heralds back.` : `Then someone at House ${HN(h)} opens the account book. The heralds are called back: they owe you ${fmt(n.owed)} gold.`); news(s, `House ${HN(h)} thinks again about war.`); }
    if (held && held === fresh.length && s.stop === "war" && stop !== "war") s.stop = stop;
  }
  if (s.debts) { claimsSeason(s); notesSeason(s); raisedSeason(s); }
  // someone rides to you for gold, when there's gold to ask for
  if (s.turn - peek(s).asked >= 20 && !s.queue.some(q => /^(debt_|land_|kept_)/.test(q)) && B.debtRoom(s) > 0) {
    const L = B.borrowers(s).filter(n => s.gold >= n.ask * 1.2); if (L.length && chance(s, 0.07)) { D(s).asked = s.turn; s.queue.push("debt_ask:" + L[hash(s.turn) % Math.min(4, L.length)].key.replace(":", "/")); }
  }
  // your own paper, bought by someone who'd enjoy owning you
  if (s.dep && s.dep.loans.length && !s.queue.some(q => /^paper_/.test(q)) && chance(s, 0.08)) {
    const l = s.dep.loans.filter(l => !l.sealed).sort((a, b) => b.owed - a.owed)[0], h = l && Object.keys(C.HOUSES).filter(h => B.houseHoldings(s, h).length && !s.realm.houses[h].war && s.realm.liege !== h && s.realm.houses[h].op < 5 && B.debtRents(s, { h }) > l.owed).sort((a, b) => s.realm.houses[a].op - s.realm.houses[b].op)[0];
    if (h && l.owed >= 300) s.queue.push(`paper_bought:${h}:${l.id}`);
  }
};
// A king in your debt has a reason to leave you alone, until it falls due
const _kp = B.keyeParts;
B.keyeParts = s => { const out = _kp(s), k = B.kingPower(s), n = k && peek(s).notes.find(x => x.h === k.h); if (n && out.length) out.push(n.late ? ["The crown can't pay you, and hates it", 8] : ["The crown owes you money", -10]); return out; };
const _os = B.onSucceed;
B.onSucceed = function (s, lines) {
  if (_os) _os.apply(this, arguments); const K = s.debts; if (!K || !s.realm) return;
  const by = new Set(); for (const k of K.kind) { if (k.told || by.has(k.key)) continue; k.told = 1; const p = B.debtor(s, k.key); if (!p) continue; by.add(k.key); like(s, p, 12); }
  if (by.size) lines.push(`${by.size === 1 ? `${B.debtor(s, [...by][0]).name} comes` : `${by.size} families come`} to the funeral uninvited. A debt was forgiven once, and they haven't forgotten.`);
  if (K.notes.length) { const last = s.dyn.rulers.at(-2); if (last) (last.legacy = last.legacy || []).push(`${fmt(K.notes.reduce((a, n) => a + n.owed, 0))} gold still owed to the house`); s.queue.push("debts_heir"); }
};
// what the forecast and the treasury can say about it
B.debtRemedy = s => { const n = peek(s).notes.filter(n => !n.late && !n.war && s.turn - n.at >= 2 && B.debtOdds(s, n) >= 0.6).sort((a, b) => b.owed - a.owed)[0]; return n ? { n: n.owed * 0.7, title: `Call in ${bare(n.who)}'s debt`, line: `${fmt(n.owed)} gold. ${B.debtWord(B.debtOdds(s, n) - 0.15)} if pressed`, tap: { a: "debtopen" } } : null; };

/* ================= the scenes ================= */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const NK = s => String((s.evArg || [])[0] || "").replace("/", ":"), asked = s => B.debtNeed(s, NK(s)), due = s => noteOf(s, (s.evArg || [])[0]);
ev({ id: "debt_ask", valid: s => { const n = asked(s); return !!n && !busy(s, NK(s)) && B.debtRoom(s) > 0 && s.gold >= n.ask; }, title: s => `${asked(s).p.name} asks for gold`,
  text: s => { const n = asked(s), p = n.p; return `${B.voice(s, "debt_ask", [`${p.name} comes with only two riders, which tells you what this is about.`, `${p.name} admires the hall, the dogs, the wine and the weather, and then runs out of things.`, `${p.name} asks if you could talk somewhere without a clerk in it.`, `${p.name} has written it down, so as not to have to say it, and then has to stand there while you read.`, `It takes ${p.name} until the third day of the visit.`])} ${cap(he(p))} needs ${fmt(n.ask)} gold: ${n.why}. "${p.royal ? "The crown never forgets a friend." : p.op >= 30 ? "I'd rather owe you than anyone." : "I've asked everyone else."}"`; },
  choices: s => { const n = asked(s); if (!n) return [{ t: "Let it go", go: () => "" }]; return B.debtSecs(s, n).map(o => ({ t: `Lend it: ${o.name.toLowerCase()}`, hint: `${fmt(o.owed)} gold back in two years. ${o.desc}`, go: s2 => B.lend(s2, n.key, o.k) })).concat([{ t: "Send them away kindly", hint: "They'll find it somewhere else.", go: s2 => { D(s2).cool[n.key] = s2.turn + 16; like(s2, B.debtor(s2, n.key), -2); return B.voice(s2, "debt_ask", [`${n.p.name} finishes ${his(n.p)} wine, and is polite about it.`, `"Of course," says ${n.p.name}. "I only thought I'd ask." ${cap(he(n.p))} says it twice.`, `${n.p.name} stays to supper, and talks about horses, rather well.`]); } }]); } });
ev({ id: "debt_due", valid: s => !!due(s) && !!B.debtor(s, due(s).key) && !B.debtor(s, due(s).key).war, title: s => `${due(s).who} can't pay`,
  text: s => { const n = due(s), p = B.debtor(s, n.key), part = Math.round(n.owed * 0.4); return `${n.heir ? `"It was ${bare(n.heir)}'s debt," says ${n.who}. "Not mine."` : n.maker !== s.hero.name ? `"I owed ${n.maker}," says ${n.who}. "I don't see ${n.maker} here."` : p.op >= 30 ? `${n.who} can't look at you. "I thought the year would be better than it was."` : `${n.who} sends a clerk, and the clerk sends excuses.`} There's ${fmt(part)} gold on the table. ${cap(he(p))} owes ${fmt(n.owed)}.`; },
  choices: s => { const n = due(s); if (!n) return [{ t: "Close the book", go: () => "" }]; const p = B.debtor(s, n.key), part = Math.round(n.owed * 0.4), out = [];
    if (!n.ext) out.push({ t: "Give them a year", hint: `A tenth more, and they'll remember it kindly.`, go: s2 => { const x = noteOf(s2, n.id); x.owed = Math.round(x.owed * 1.1); x.due = s2.turn + 4; x.ext = 1; x.late = 0; like(s2, B.debtor(s2, x.key), 6); return `You push the coins back across the table. "Next year, then."`; } });
    if (n.sec === "keep") out.push({ t: `Take ${hm(n.keep)}`, hint: `It was pledged. ${B.pledgeResist(s, n) >= 0.45 ? "They may well fight for it." : B.pledgeResist(s, n) >= 0.25 ? "They might fight for it." : "They'll probably hand it over."}`, go: s2 => takePledge(s2, noteOf(s2, n.id)) });
    if (n.sec === "child") out.push({ t: `Keep ${bare(n.kid.name).split(" ")[0]}`, hint: `The debt is closed and the child is yours to raise. House ${HN(n.h)} won't go to war with you while you and ${bare(n.kid.name).split(" ")[0]} both live.`, go: s2 => { const x = noteOf(s2, n.id), W = s2.realm.houses[x.h]; W.op = clamp(W.op - 15, -100, 100); close(s2, x, "kept"); chron(s2, `Kept ${x.kid.name} of House ${HN(x.h)} for an unpaid debt.`, true); return `${bare(x.kid.name).split(" ")[0]} listens at the door, and doesn't cry until the horses have gone. By spring the kitchens are calling ${him(x.kid)} one of ours. (You'll find ${him(x.kid)} with your family, on the Court tab.)`; } });
    if (n.sec === "voice") out.push({ t: "Take their voice", hint: "They'll name you when the realm picks a king.", go: s2 => { const x = noteOf(s2, n.id); if (s2.dep) { s2.dep.acclaim = s2.dep.acclaim || {}; s2.dep.acclaim[x.h] = 1; } close(s2, x, "voice"); return `${x.who} signs a second paper, much shorter than the first.`; } });
    out.push({ t: `Take the ${fmt(part)} and close it`, hint: "Less than you gave. They go home relieved.", go: s2 => { const x = noteOf(s2, n.id); s2.gold += part; like(s2, B.debtor(s2, x.key), 8); close(s2, x, "settled"); return `+${fmt(part)} gold. You let the rest go, and see ${him(p)} breathe.`; } });
    if (n.sec === "word") out.push({ t: "Read the name in every market", hint: "They'll hate you. For three years, everyone else who owes you is likelier to pay.", go: s2 => { const x = noteOf(s2, n.id); D(s2).shamed = s2.turn + 12; like(s2, B.debtor(s2, x.key), -30); s2.renown += 4; s2.gold += part; close(s2, x, "shamed"); chron(s2, `Had ${x.who}'s broken word read in every market.`); news(s2, `Heralds read ${bare(x.who)}'s broken word aloud in every market.`); return `By the end of the month children are singing it. ${x.who} pays the ${fmt(part)} and doesn't speak your name again.`; } });
    out.push({ t: "Forgive it", hint: "All of it, in front of witnesses.", go: s2 => forgive(s2, noteOf(s2, n.id)) }); return out; } });
ev({ id: "debts_heir", valid: s => peek(s).notes.length > 0, title: "The dead hand's book",
  text: s => { const N = peek(s).notes, last = s.dyn.rulers.at(-2); return `Under ${last ? last.name.split(" ")[0] : "the old ruler"}'s pillow there was a small black book. ${N.map(n => `${n.who}: ${fmt(n.owed)} gold`).join(". ")}. ${N.length > 1 ? "All of them have" : `${bare(N[0].who)} has`} written to say how sorry they are. ${N.length > 1 ? "None of them" : "The letter doesn't"} mention${N.length > 1 ? "s" : ""} the money.`; },
  choices: [{ t: "A debt is a debt", hint: "You inherit all of it. They'll test whether you mean it.", go: s => { for (const n of s.debts.notes) like(s, B.debtor(s, n.key), -4); return "You send each of them the same letter, with the sum underlined."; } },
    { t: "New terms, in your own name", hint: "They sign again, to you this time. A year longer, no fee.", go: s => { for (const n of s.debts.notes) { n.maker = s.hero.name; n.owed = Math.min(n.owed, n.amt); n.due = Math.max(n.due, s.turn) + 4; like(s, B.debtor(s, n.key), 6); } return "One by one they come and sign again. It's a good way to learn faces."; } },
    { t: "Burn the book at the funeral", hint: "Everything forgiven, in front of everyone.", go: s => { const N = s.debts.notes.slice(), t = N.reduce((a, n) => a + n.owed, 0); for (const n of N) forgive(s, n); s.renown += 10 + Math.min(20, N.length * 5); chron(s, `Burned the book of debts at the funeral: ${fmt(t)} gold.`, true); return "It burns slowly, being good paper. People who never met you will tell this story as if they'd been there."; } }] });
const PH = s => (s.evArg || [])[0], PL = s => s.dep && s.dep.loans.find(l => l.id === +(s.evArg || [])[1]);
const price = s => { const h = PH(s), old = B.sworn(s).find(id => s.realm.hold[id].was === h && s.realm.hold[id].lord.op < 60); return old ? { k: "keep", id: old, t: `${hm(old)} back` } : { k: "bow", t: "you, on foot, at their gate" }; };
ev({ id: "paper_bought", valid: s => !!(PL(s) && !PL(s).sealed && C.HOUSES[PH(s)] && B.houseHoldings(s, PH(s)).length && !s.realm.houses[PH(s)].war), title: "Someone has bought your debt",
  text: s => `A rider from House ${HN(PH(s))} asks to see you, and he's smiling. ${cap(C.BANK.name)} had a buyer for your paper. ${C.HOUSES[PH(s)].head} owns it now: ${fmt(PL(s).owed)} gold, due today. "${C.HOUSES[PH(s)].head.split(" ")[0]} ${bare(C.HOUSES[PH(s)].head).split(" ")[0]} isn't greedy," says the rider. "There's another way to settle it." They want ${price(s).t}.`,
  choices: s => { const h = PH(s), l = PL(s), P = price(s), drop = x => { x.dep.loans = x.dep.loans.filter(y => y.id !== l.id); }, W = x => x.realm.houses[h]; return [
    { t: `Pay it: ${fmt(l.owed)} gold`, req: s2 => s2.gold < l.owed ? "Not enough gold." : null, go: s2 => { s2.gold -= l.owed; drop(s2); return "You have it counted out in the smallest coins you own. It takes the rider until dark."; } },
    P.k === "keep" ? { t: `Give them ${hm(P.id)}`, hint: `${s.realm.hold[P.id].lord.name} goes with it. The debt is gone, and they're friendlier.`, go: s2 => { const r = s2.realm.hold[P.id]; r.liege = h; r.lord.opL = 60; drop(s2); W(s2).op = clamp(W(s2).op + 20, -100, 100); W(s2).truce = Math.max(W(s2).truce || 0, s2.turn + 8); chron(s2, `Gave ${hm(P.id)} back to House ${HN(h)} for a debt.`, true); return `Their banner goes up over ${hm(P.id)}. It was theirs once. That makes it worse.`; } }
      : { t: "Walk to their gate", hint: "The debt is gone, and two years' peace. The realm hears about it.", go: s2 => { const n = Math.min(12, Math.floor(s2.renown)); s2.renown -= n; drop(s2); W(s2).op = clamp(W(s2).op + 15, -100, 100); W(s2).truce = Math.max(W(s2).truce || 0, s2.turn + 8); return `It's a long road on foot, and they've told people which day. Someone's daughter gives you water. −${n} renown.`; } },
    { t: `Buy it back through ${C.BANK.name}`, hint: `They add a quarter. Due in two years, on paper that can't be sold again.`, go: s2 => { const x = s2.dep.loans.find(y => y.id === l.id); x.owed = Math.round(x.owed * 1.25); x.amt = x.owed; x.due = s2.turn + 8; x.sealed = 1; return `The factor is terribly sorry about the misunderstanding. The new paper says it can't be sold.`; } },
    { t: "Burn it under the rider's nose", hint: B.bound(s, h) ? "It costs you your credit. They'd be in the right." : "It costs you your credit, and maybe a war. They'd be in the right.", go: (s2, H) => { drop(s2); s2.dep.credit = Math.max(0, s2.dep.credit - 30); s2.infamy += 5; W(s2).op = clamp(W(s2).op - 30, -100, 100); if (!B.bound(s2, h) && H.chance(s2, 0.4)) { B.blame(s2, h, "paper"); W(s2).war = 1; W(s2).weary = 0; s2.stop = s2.stop || "war"; chron(s2, `House ${HN(h)} went to war over a burned debt.`, true); return "He watches it burn, bows, and goes home. The declaration arrives in the same handwriting."; } return "He watches it burn, bows, and goes home to report it. Everyone will hear about this. (+5 infamy)"; } }]; } });

B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
