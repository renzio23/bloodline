/* v3.1.0 (Renzio, 20 Dec): ruling.
   1. "Options on dealing with other houses, like how Tywin obliterated House Reyne." When a great house's seat falls to you,
      or a lord's keep, three new choices:
      - Make an example of them: the head and every one of the family dies; no heir, no claimant ever comes back. The seat is
        razed (prosperity 5, a third of its levies left). The realm learns fear: for ten years (five, for a lord) lords don't
        rise, houses at war with you weary faster, and a summons to kneel is likelier. A song is made of it. The price: infamy,
        every lord and house thinks less of you, the Church sours, honourable Pillars lose heart.
      - Break them (a great seat): every keep of theirs is yours, their lords sworn to you (sullenly); the family goes into
        exile, alive (they may come back for it one day).
      - Give the seat away (a great seat): it goes to the best of your kin or household knights as a new house, sworn to you.
   2. Royal crises (H): as King, now and then: a famine in a quarter, a feud between two of your great lords, a disputed
      succession. You judge; one side is pleased, another isn't.
   State: s.rule = { fear: until, songs: [name], crisisT, st: { examples, broken, given, crises } }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const { ri, chance, pick, clamp, fmt, gain, chron, say } = X;
root.BLRULE = 1;
const ev = o => { o.manual = 1; E.push(o); };
const arg = (s, i = 0) => (s.evArg || [])[i] || "";
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : id;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const RU = s => s.rule || (s.rule = { fear: 0, songs: [], crisisT: -99, st: { examples: 0, broken: 0, given: 0, crises: 0 } });
const isKing = s => s.title >= 6 && s.crown && s.crown.house === "you";
BL.feared = s => !!(s.rule && s.rule.fear > s.turn);

/* ---------- 1. the fall of a house ---------- */
const _fc = BL.fallChoices;
BL.fallChoices = function (s) {
  const out = _fc(s), p = s.pending; if (!p || p.type !== "fall") return out;
  const r = s.realm.hold[p.id], L = r.lord, seat = p.seat && !L;
  if (seat || L) out.push({ id: "example", name: "Make an example of them", desc: `${seat ? `${C.HOUSES[p.from].head} and every one of the family` : `${L.name} and all ${L.sex === "f" ? "her" : "his"} kin`} put to the sword, ${hm(p.id)} burned. No one left to come back. The realm will fear you for years, and hate you for longer.` });
  if (seat) {
    out.push({ id: "break", name: `Break House ${HN(p.from)}`, desc: `Every keep of theirs is yours, their lords sworn to you, sullenly. The family goes into exile, alive.` });
    const g = giftee(s); if (g) out.push({ id: "give", name: `Give the seat to ${g.p.name}`, desc: `${g.post}. A new house at ${hm(p.id)}, sworn to you and grateful.` });
  }
  for (const o of out) {
    if (["give","break","example"].includes(o.id))
      o.desc = BL.promiseText(s,o.id==="example"?"execute":"hold") + o.desc;
  }
  return out;
};
function giftee(s) { const L = (BL.kinGrantees ? BL.kinGrantees(s) : []).concat(BL.householdKnights ? BL.householdKnights(s).filter(x => !/^wall/.test(x.id)) : []); return L[0] || null; }
const _fch = BL.fallChoose;
BL.fallChoose = function (s, choice) {
  const p = s.pending; if (!p || p.type !== "fall" || !["example", "break", "give"].includes(choice)) return _fch(s, choice);
  const id = p.id, h = p.from, r = s.realm.hold[id], L = r.lord, seat = p.seat && !L, R = s.realm, U = RU(s);
  if (choice === "example") {
    const who = seat ? C.HOUSES[h].head : L.name;
    _fch(s, "execute"); made(s, id, h, who, seat); return;
  }
  if (choice === "break") {
    _fch(s, "hold"); const W = R.houses[h];
    for (const o of BL.houseHoldings(s, h)) { const x = R.hold[o]; x.liege = "you"; if (x.lord) { x.lord.op = 15; x.lord.kneeled = h; } else x.gar = Math.max(x.gar || 0, 80); }
    BL.markHead(s, h);
    for (const f of (R.fallen || []).filter(x => x.h === h)) for (const q of f.ppl) if (!q.fate) q.fate = "exile";
    if (s.court) s.court.prisoners = (s.court.prisoners || []).filter(q => !(q.kind === "head" && q.house === h));
    s.infamy += 5; U.st.broken++; BL.endWar(W);
    chron(s, `Broke House ${HN(h)}: every keep taken, the family sent into exile.`, true); if (BL.news) BL.news(s, `House ${HN(h)} is broken; its family rides into exile.`);
    say(s, `House ${HN(h)} is finished as a power: every keep of theirs is yours now, their lords sworn to you with their teeth set. ${C.HOUSES[h].head} and the family ride into exile, alive. +5 infamy.`);
    s.stop = s.stop || "event"; return;
  }
  if (choice === "give") {
    const g = giftee(s); _fch(s, "hold"); if (g && BL.grantLand) { s.court && (s.court.prisoners = s.court.prisoners || []); const t = BL.grantLand(s, id, g.id); U.st.given++; say(s, t); }
    return;
  }
};
// what's left when you've made an example of somebody
function made(s, id, h, who, seat) {
  const R = s.realm, r = R.hold[id], U = RU(s);
  if (seat) { const W = R.houses[h]; for (const f of W.fam || []) if (f.role !== "away") f.dead = 1; for (const f of (R.fallen || []).filter(x => x.h === h)) for (const q of f.ppl) q.fate = "dead";
    for (const o of BL.houseHoldings(s, h)) { const x = R.hold[o]; x.liege = "you"; if (x.lord) { x.lord.op = 20; x.lord.kneeled = h; } } BL.markHead(s, h); }
  r.pros = 5; r.levy = Math.round((r.levy || HD(id).levy) * 0.33); r.razed = s.turn;
  const yrs = seat ? 40 : 20; U.fear = Math.max(U.fear || 0, s.turn + yrs); U.st.examples++;
  const song = `The Ashes of ${seat ? HN(h) : hm(id)}`; U.songs.push(song);
  s.infamy += seat ? 25 : 12; s.renown += seat ? 10 : 4; if (seat && R.houses[h]) BL.endWar(R.houses[h]);
  for (const k of BL.sworn(s)) { const x = R.hold[k].lord; if (x) { x.op = clamp(x.op - (seat ? 6 : 3), 0, 100); x.cowed = U.fear; } }
  for (const k in R.houses) if (k !== h && R.houses[k]) R.houses[k].op = clamp(R.houses[k].op - (seat ? 10 : 4), -100, 100);
  if (s.crown && s.crown.church) s.crown.church.gift -= seat ? 15 : 6;
  if (s.court) for (const w of s.court.wall) if (w.con === "honourable") w.bond = clamp(w.bond - 10, 0, 100);
  chron(s, `Made an example of ${seat ? `House ${HN(h)}` : `${who} of ${hm(id)}`}. The singers call it "${song}".`, true);
  if (BL.news) BL.news(s, `${seat ? `House ${HN(h)}` : who} is no more. They're singing "${song}" in every hall.`);
  s.stop = s.stop || "event";   // the fall already moved the season on (it may have opened the next event): don't clear it
  say(s, `${who} dies, and ${seat ? "every one of the family with " + (/^Lady /.test(who) ? "her" : "him") : "the kin with him"}. ${hm(id)} burns for three days. Within a season every hall in Thalmere knows a new song, "${song}", and no one sings it loudly. +${seat ? 25 : 12} infamy. Lords will think twice before they rise against you for ${seat ? "ten" : "five"} years.`);
}
// v7.12.0: the same thing, done to somebody sworn to you who rose and was beaten (feuds.js)
BL.exampleOf = function (s, id) { const r = s.realm.hold[id], L = r && r.lord; if (!L || r.liege !== "you") return; r.lord = null; r.trouble = null; r.gar = Math.max(r.gar || 0, 80); s.infamy += 6; made(s, id, null, L.name, false); };

/* ---------- fear: no risings, wearier enemies, easier kneeling ---------- */
const _ko = BL.kneelOdds;
if (_ko) BL.kneelOdds = (s, h) => clamp(_ko(s, h) + (BL.feared(s) ? 0.2 : 0), 0.03, 0.95);
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  const R0 = s.realm, before = R0 ? new Set(Object.keys(R0.hold).filter(id => R0.hold[id].trouble && R0.hold[id].trouble.kind === "rebel")) : null;
  _rs.apply(this, arguments); const R = s.realm; if (!R) return;
  if (BL.feared(s)) {
    for (const k of BL.atWar(s)) R.houses[k].weary = (R.houses[k].weary || 0) + 0.5;
    for (const id of BL.sworn(s)) { const L = R.hold[id].lord, t = R.hold[id].trouble; if (L && t && t.kind === "rebel" && !before.has(id) && !t.byRule) { /* a rising that started this season under fear dies down */ R.hold[id].trouble = null; L.op = Math.max(L.op, 15); say(s, `${L.name} thought about rising, and remembered the song. ${hm(id)} stays quiet.`); } }
  }
  try { crisisSeason(s); } catch (e) { /* a crisis never breaks a season */ }
};

/* ---------- 2. royal crises (H) ---------- */
function crisisSeason(s) {
  if (!isKing(s) || s.pending) return; const U = RU(s);
  if (s.turn - U.crisisT < 8 || !chance(s, 0.07) || s.queue.some(q => /^crisis_/.test(q))) return;
  const R = s.realm, quarters = C.REALM_QUARTERS ? Object.keys(C.REALM_QUARTERS).filter(q => BL.sworn(s).some(id => C.REALM_QUARTERS[q].provs.includes(HD(id).prov))) : [];
  const big = BL.sworn(s).filter(id => R.hold[id].lord && (R.hold[id].levy || 0) >= 1500);
  const opts = [];
  if (quarters.length) opts.push("crisis_famine:" + pick(s, quarters));
  if (big.length >= 2) { const a = pick(s, big), b = pick(s, big.filter(x => x !== a)); opts.push(`crisis_feud:${a}:${b}`); }
  if (big.length) opts.push("crisis_heir:" + pick(s, big));
  if (!opts.length) return; U.crisisT = s.turn; U.st.crises++; s.queue.push(pick(s, opts));
}
const Q = s => C.REALM_QUARTERS && C.REALM_QUARTERS[arg(s)];
const lordsIn = (s, q) => BL.sworn(s).filter(id => C.REALM_QUARTERS[q].provs.includes(HD(id).prov));
ev({ id: "crisis_famine", valid: s => !!Q(s) && isKing(s), title: s => `Hunger in ${Q(s).name}`,
  text: s => `The harvest failed across ${Q(s).name}. Your lords there write that the granaries are empty by midwinter, and the smallfolk are eating the seed corn. They look to the crown.`,
  choices: s => { const q = arg(s), L = lordsIn(s, q), food = Math.max(100, L.length * 60), gold = Math.max(300, L.length * 150);
    return [
      { t: "Open the royal granaries", hint: `${fmt(food)} food.`, req: s2 => s2.food >= food ? null : `Needs ${fmt(food)} food.`, go(s2) { s2.food -= food; if (s2.pop) s2.pop.fav = Math.min(100, s2.pop.fav + 6); for (const id of L) s2.realm.hold[id].lord.op = clamp(s2.realm.hold[id].lord.op + 6, 0, 100); return `Carts roll north and south out of Kingsreach. ${C.REALM_QUARTERS[q].name.replace(/^the /, "The ")} eats this winter, and remembers who fed it. Lords there +6, and the people bless you.`; } },
      { t: "Buy grain abroad", hint: `${fmt(gold)} gold.`, req: s2 => s2.gold >= gold ? null : `Needs ${fmt(gold)} gold.`, go(s2) { s2.gold -= gold; for (const id of L) s2.realm.hold[id].lord.op = clamp(s2.realm.hold[id].lord.op + 4, 0, 100); if (s2.pop) s2.pop.fav = Math.min(100, s2.pop.fav + 3); return `Saltreach ships bring grain at a price. The worst is over by spring. Lords there +4.`; } },
      { t: "Let the lords feed their own", hint: "Free. The smallfolk will remember.", go(s2) { if (s2.pop) s2.pop.fav = Math.max(0, s2.pop.fav - 8); for (const id of L) s2.realm.hold[id].lord.op = clamp(s2.realm.hold[id].lord.op - 4, 0, 100); const t = L.filter(id => !s2.realm.hold[id].trouble); if (t.length && BL.startTrouble) BL.startTrouble(s2, pick(s2, t), "bandits"); return `You send word that every lord must feed his own. Some can't. Men take to the roads with whatever they can carry. The people's favour falls; lords there -4.`; } }]; } });
const LD = (s, i) => { const id = arg(s, i), r = s.realm.hold[id]; return r && r.liege === "you" && r.lord ? r.lord : null; };
ev({ id: "crisis_feud", valid: s => isKing(s) && !!LD(s, 0) && !!LD(s, 1), title: "A feud at court",
  text: s => `${LD(s, 0).name} of ${hm(arg(s, 0))} and ${LD(s, 1).name} of ${hm(arg(s, 1))} come before the throne, each with a grievance: a stream moved, a village burned, an insult at a feast. Their men are already fighting at the border stones.`,
  choices: s => { const a = arg(s, 0), b = arg(s, 1), A = LD(s, 0), B = LD(s, 1), side = (w, l, W, Lw) => s2 => { W.op = clamp(W.op + 12, 0, 100); Lw.op = clamp(Lw.op - 15, 0, 100); return `You rule for ${W.name}. ${Lw.name} bows, and doesn't forgive it. (+12, -15)`; };
    return [
      { t: `Rule for ${A.name.split(" ").slice(-1)[0]}`, go: side(a, b, A, B) },
      { t: `Rule for ${B.name.split(" ").slice(-1)[0]}`, go: side(b, a, B, A) },
      { t: "Command peace, and punish both", hint: "Presence. If it holds, both respect you; if not, both resent it.", go(s2, h) { if (h.chance(s2, 0.35 + s2.hero.stats.presence * 0.025)) { A.op = clamp(A.op + 4, 0, 100); B.op = clamp(B.op + 4, 0, 100); s2.renown += 3; return "You fine them both and make them clasp hands before the court. It holds. Both think better of a King who can't be played."; } A.op -= 6; B.op -= 6; return "They clasp hands in your hall and draw swords at the border a month later. Both resent the fine."; } },
      { t: "Let them settle it themselves", hint: "Free. One of them will be weaker for it.", go(s2) { const lose = h2 => { const r = s2.realm.hold[h2]; r.levy = Math.round(r.levy * 0.75); }; lose(a); lose(b); return `They fight it out at the border stones. Both keeps lose a quarter of their levies, and the realm wonders what a crown is for.`; } }]; } });
ev({ id: "crisis_heir", valid: s => isKing(s) && !!LD(s, 0), title: s => `Two claims to ${hm(arg(s))}`,
  text: s => { const L = LD(s, 0); return `${L.name} of ${hm(arg(s))} is dying. ${L.sex === "f" ? "Her" : "His"} son is sixteen and green; ${L.sex === "f" ? "her" : "his"} brother has led ${hm(arg(s))}'s levies for twenty years. Both have come to ask the crown to name the heir before the body is cold.`; },
  choices: s => { const id = arg(s), r = s.realm.hold[id], L = r.lord, fam = L.house || L.name.split(" ").slice(-1)[0];
    const heir = (nm, sex, age, trait, txt) => s2 => { const x = s2.realm.hold[id]; x.lord = Object.assign(BL.anew(x.lord), { name: BL.unlike(s2, `${sex === "f" ? "Lady" : "Lord"} ${nm} ${fam}`, sex), sex, born: BL.bornIn(s2, age), die: age + 24, traits: [trait], op: trait === "loyal" ? 65 : 50 }); return txt; };
    return [
      { t: "The son: the law is the law", hint: "Lords like a crown that keeps the law. He'll be loyal; he'll be weak at first.", go(s2) { const t = heir(pick(s2, C.NAMES.m), "m", 16, "loyal", "")(s2); s2.realm.hold[id].levy = Math.round(s2.realm.hold[id].levy * 0.85); for (const k of BL.sworn(s2)) if (k !== id) s2.realm.hold[k].lord.op = clamp(s2.realm.hold[k].lord.op + 2, 0, 100); return `You name the boy. Every lord with a young son notices (+2), and the uncle rides off without a word.`; } },
      { t: "The brother: the realm needs strength", hint: "Able and proven. The boy's friends won't forget.", go(s2) { heir(pick(s2, C.NAMES.m), "m", 44, "able", "")(s2); s2.infamy += 1; return `You name the brother. ${hm(id)} is in safe hands, and the boy writes to every house in Thalmere about it, in a very neat hand.`; } },
      { t: "Let them fight it out", hint: "The winner holds it. The keep will bleed.", go(s2) { if (BL.startTrouble) { BL.startTrouble(s2, id, "rebel"); if (s2.realm.hold[id].trouble) s2.realm.hold[id].trouble.byRule = 1; } return `You won't choose. Uncle and nephew raise their banners against each other, and ${hm(id)} is at war with itself. Put it down, or let it burn out.`; } }]; } });

/* the song comes back */
ev({ id: "rule_song", valid: s => !!(s.rule && s.rule.songs.length), title: "A song at the feast",
  text: s => `A singer at your feast, new to your hall, starts on "${s.rule.songs[s.rule.songs.length - 1]}" before anyone can stop him. The hall goes quiet. Every lord at the table is watching you.`,
  choices: [{ t: "Let him finish", go: s => { for (const k of BL.sworn(s)) s.realm.hold[k].lord.op = clamp(s.realm.hold[k].lord.op - 1, 0, 100); return `He sings every verse. No one drinks until it's over. Nobody at that table will rise against you this year.`; } },
    { t: "Pay him to sing something else", go: s => `He takes the silver and plays a spring song. The quiet stays in the hall long after.` }] });
const _ft = X.ACT && X.ACT.feast;
if (_ft) X.ACT.feast = function (s) { _ft.apply(this, arguments); if (s.rule && s.rule.songs.length && BL.feared(s) && chance(s, 0.3) && !s.queue.some(q => /^rule_song/.test(q))) s.queue.push("rule_song"); };

/* ================= 3. v3.1.0 (Renzio: "Your dead in open war") =================
   After the reveal the dead stop hiding:
   - Terror: a host that has to face your dead in the field starts shaken (morale -12), once you've 50 or more.
   - Dead garrisons: send skeletons to hold a keep of yours (25 at a time, up to 100 a keep). Each 25 holds a besieged keep a
     season longer and fights on the walls. They're taken from your bands; call them home any time.
   - The Church's crusade: every so often (no sooner than two years after the reveal, then about once a decade) the Hierarch
     preaches a crusade. Every great house that thinks little of you (opinion under 30) joins and declares war, and the
     crusade's host marches on your seat. Break it and the Church can't raise another for a generation (20 years). */
const isOpen = s => !!(s.crown && s.crown.revealed);
const _sb = X.startBattle;
X.startBattle = function (s, o) {
  const r = _sb.apply(this, arguments), b = s.pending;
  if (b && b.type === "battle" && isOpen(s) && s.hollow && ((s.hollow.skeleton || 0) + (s.hollow.ghoul || 0) + (s.hollow.deathknight || 0)) >= 50 && b.morale && !b.terror) { b.terror = 1; b.morale.them -= 12; b.log.push("They've heard what walks with you. The enemy's lines are shaking before a blow is struck."); }
  return r;
};
BL.deadGarOk = (s, id) => { const r = s.realm && s.realm.hold[id]; if (!isOpen(s)) return "Only once the realm knows what you are."; if (!r || r.liege !== "you") return "Not yours."; return ""; };
BL.deadGarrison = function (s, id, n) {
  const why = BL.deadGarOk(s, id); if (why) return why; const r = s.realm.hold[id], H = s.hollow; r.dg = r.dg || 0;
  if (n > 0) { const k = Math.min(n, 100 - r.dg, H.skeleton || 0); if (k <= 0) return r.dg >= 100 ? "A hundred dead on the walls is all a keep can hold." : "No skeletons to send."; H.skeleton -= k; r.dg += k; return `${k} of your dead take the walls of ${hm(id)}. They don't sleep, and they don't eat.`; }
  const k = Math.min(-n, r.dg); if (!k) return ""; r.dg -= k; H.skeleton = (H.skeleton || 0) + k; return `${k} of your dead walk home from ${hm(id)}.`;
};
const _ho = BL.holdout;
BL.holdout = function (s, id) { const v = _ho.apply(this, arguments), r = s.realm && s.realm.hold[id]; return v + (r && r.dg ? Math.floor(r.dg / 25) : 0); };
function crusadeSeason(s) {
  if (!isOpen(s) || !s.realm || s.pending) return; const U = RU(s), R = s.realm;
  if (U.crusadeT == null) U.crusadeT = s.turn;   // the clock starts at the reveal (or the first season this runs)
  if (U.crusade || s.turn - U.crusadeT < 8 || (U.crusadeBroken && s.turn < U.crusadeBroken) || !chance(s, 0.04 * (BL.hier && ["scholar", "peace"].includes(BL.hier(s).k) ? 0.4 : 1))) return;   // v5.4.0: a scholar or a peacemaker is slower to call one
  // v9.0.0: not while the Church is praying for you, and nobody breaks a truce for it (the independent review)
  const said = s.kn && s.kn.an && s.kn.an.ch, op = BL.churchOp ? BL.churchOp(s) : -50; if (said === "with" || op > (said === "against" ? -25 : -45)) return;   // the same line where they stop saying "it's wrong" and start saying "damned" (answers.js)
 
  const join = Object.keys(C.HOUSES).filter(h => R.houses[h] && BL.houseHoldings(s, h).length && R.houses[h].op < 30 && !BL.bound(s, h) && (R.houses[h].war || !(R.houses[h].truce > s.turn))); if (!join.length) return;
  const seat = (BL.seatOf && BL.seatOf(s)) || BL.mineAll(s)[0]; if (!seat || R.threats.some(t => t.id === seat)) return;
  U.crusadeT = s.turn; for (const h of join) if (!R.houses[h].war) { BL.blame(s, h, "church"); R.houses[h].war = 1; R.houses[h].weary = 0; }
  const lead = join.sort((a, b) => BL.houseStrength(s, b) - BL.houseStrength(s, a))[0], lp = BL.houseHeadP && BL.houseHeadP(s, lead), hier = BL.hierarch ? BL.hierarch(s) : "The Hierarch", men = Math.round(join.reduce((a, h) => a + BL.houseStrength(s, h), 0) * 0.22);
  R.threats.push({ id: seat, house: lead, men, left: BL.holdout(s, seat), warned: 0, fresh: 1, crusade: 1 }); U.crusade = { at: s.turn, seat, houses: join, who: lp ? lp.name : "", by: hier };
  chron(s, `${hier} preached a crusade against you${lp ? `, and ${lp.name} was the first to kneel for it` : ""}. ${join.map(h => `House ${HN(h)}`).join(", ")} took the sun.`, true);
  if (BL.news) BL.news(s, `Crusade! ${join.length} great house${join.length === 1 ? "" : "s"} march on ${hm(seat)}.`);
  say(s, `${hier} says it from the steps of the cathedral, in the rain, without a hat. The dead are in God's keeping, and you've been in and helped yourself. ${lp ? `${lp.name} is the first to kneel${join.length > 1 ? ", and then you can hear all the others getting down" : ""}.` : ""} ${join.map(h => `House ${HN(h)}`).join(", ")} answer${join.length === 1 ? "s" : ""}. ${fmt(men)} men march on ${hm(seat)} under the sun.`);
  s.queue.unshift("besieged:" + seat);
}
function deadGarLost(s) { const R = s.realm; for (const id in R.hold) { const r = R.hold[id]; if (r.dg && r.liege !== "you") { { const tx = `The ${r.dg} dead on the walls of ${hm(id)} fell with it.`; say(s, tx); BL.yearNote(s, "dead", tx); }; r.dg = 0; } } }
function crusadeCheck(s) {
  const U = s.rule; if (!U || !U.crusade || !s.realm) return; const C2 = U.crusade;
  if (s.realm.threats.some(t => t.crusade)) return;
  U.crusade = null;
  if (s.realm.hold[C2.seat] && s.realm.hold[C2.seat].liege === "you") { U.crusadeBroken = s.turn + 80; s.renown += 15; chron(s, "Broke the Church's crusade.", true); say(s, `The crusade breaks on the walls of ${hm(C2.seat)}. The faithful go home with their dead, and the Church won't raise another for a generation. ${gain(s, { renown: 0 })}+15 renown.`); }
}
const _rs2 = BL.realmSeason;
BL.realmSeason = function (s) { _rs2.apply(this, arguments); try { deadGarLost(s); crusadeSeason(s); crusadeCheck(s); } catch (e) { /* never breaks a season */ } };

BL._evmap = null;
/* ---------- v3.1.3 (Renzio): the year past. Once a year, a card of what went on without you: your Wardens' work, betrothals
   kept or broken, the children you raised by hand, fear fading, the dead on your walls. State: s.rule.yr (this year),
   s.yearCard (v7.0.0: behind "The year past" in the season report, all spring; the next year's takes its place). ---------- */
const YR = s => { const R = RU(s); return R.yr || (R.yr = { notes: [], w: {}, hand: {} }); };
BL.yearNote = (s, k, t) => { try { const Y = YR(s); if (Y.notes.length < 30) Y.notes.push({ k, t }); } catch (e) { /* never breaks a season */ } };
BL.yearWarden = (s, id, what, name, q) => { try { const W = YR(s).w, o = W[id] || (W[id] = { n: name, q, clr: 0, rode: 0 }); o[what]++; o.n = name; } catch (e) { } };
BL.yearHand = (s, k, kind) => { try { const H = YR(s).hand, o = H[k.id] || (H[k.id] = { n: k.name, c: {} }); o.c[kind] = (o.c[kind] || 0) + 1; o.n = k.name; } catch (e) { } };
function yearSeason(s) {
  const R = RU(s);
  if (R.fear && R.fear === s.turn + 1) BL.yearNote(s, "fear", "The fear of your name is fading. Lords who kept their heads down begin to lift them.");
  if (s.season !== 3 || s.dead) return;   // the year's last season
  const Y = R.yr; R.yr = null;
  if (!Y || (!Y.notes.length && !Object.keys(Y.w).length && !Object.keys(Y.hand).length)) return;
  s.yearCard = { year: s.year, notes: Y.notes, w: Object.values(Y.w), hand: Object.values(Y.hand) };
}
BL.yearCardDone = s => { s.yearCard = null; };
const _rs3 = BL.realmSeason;
BL.realmSeason = function (s) { _rs3.apply(this, arguments); try { yearSeason(s); } catch (e) { /* never breaks a season */ } };
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
