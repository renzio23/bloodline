/* v5.5.0: the crown is lent (Renzio, 22 Dec: "a saviour crown with strings"). The great houses still come to whoever broke the tide.
   But three of them come with something to say first, and what they want is made from what's true: a keep of theirs you're sitting in,
   a child of yours who isn't promised, the taxes, the Watch, a peace. And they lend the crown to you, not to your line: when you die
   they look at your heir, and count what was kept.
   Or you wear it on nobody's terms, and those houses go home without kneeling. Or you say no, and the realm never quite gets over it:
   the next time the chair is empty they come to you before anybody draws a sword.
   s.lent = { at, by, king, terms: [{ k, h, who, x, due, st: "kept"|"broke"|"", said }], own, no, done, late }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, hm = id => C.HOLDINGS[id] ? C.HOLDINGS[id].name.replace(/^the /, "The ") : "", list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
const head = h => C.HOUSES[h].head, lady = h => /^(Lady|Queen) /.test(head(h)), W = (s, h) => s.realm.houses[h], TAX = ["low", "normal", "high", "crushing"];
const kneels = (s, h) => B.kneltKeeps(s, h), alive = (s, h) => B.houseKeeps(s, h).length > 0;
const lent = s => s.lent && !s.lent.done && s.lent.terms && s.lent.by === s.hero.name && s.title >= 6 ? s.lent : null;
B.lentOn = lent;
const WATCH = 100, free = s => B.kids(s).filter(k => !B.canBetroth(s, k));

/* what they ask. can: is it true of this ruler; ask: in their own words; t: the promise in a line; st: is it kept, broken, or still open */
C.CROWN_TERMS = {
  keep: { can: (s, h) => { const L = B.direct(s).filter(id => C.HOLDINGS[id].liege === h && id !== B.seatOf(s)); return L.sort((a, b) => C.HOLDINGS[a].levy - C.HOLDINGS[b].levy)[0] || ""; },
    ask: (s, h, x) => `"You've a man living in ${hm(x)}," says ${head(h)}. "He's in my grandfather's room. I'm told he's moved the bed."`, t: (h, x) => `Give ${hm(x)} back to House ${HN(h)}`, due: 12,
    st: (s, T) => { const r = s.realm.hold[T.x]; return r.liege !== "you" || r.lord && r.lord.kneeled === T.h ? "kept" : s.turn >= T.due ? "broke" : ""; } },
  wed: { can: (s, h) => { const k = free(s)[0]; return k && B.betrothHouses(s, k).includes(h) && W(s, h).op >= (B.matchNeed ? B.matchNeed(s) : 0) - 50 ? String(k.id) : ""; },
    ask: (s, h, x) => { const k = B.kidById(s, +x); return `"I've one about ${k.name}'s age," says ${head(h)}. "I'd like there to be some of us in the next one. It needn't be the nose."`; }, t: (h, x, s) => { const k = s && B.kidById(s, +x); return `${k ? k.name : "Your child"} marries into House ${HN(h)}`; }, due: 0,
    st: (s, T) => { const k = B.kidById(s, +T.x); if (!k || !k.alive) return "kept"; return (k.spouse && k.spouse.house === T.h) || k.wedHouse === T.h ? "kept" : k.betrothed && k.betrothed.h === T.h ? "" : "broke"; } },
  tax: { can: s => "law", ask: (s, h) => `"The last one said he'd never tax the seed corn," says ${head(h)}. "They all say it. I'd like you to say it with other people in the room."`, t: () => "Taxes never go above normal", due: 0, stays: 1,
    st: s => TAX.indexOf(s.realm.laws.tax) >= 2 ? "broke" : "" },
  watch: { can: s => "pay", ask: (s, h) => `"I buried ${lady(h) ? "a brother" : "two sons"} up there," says ${head(h)}. "Somebody's to stand on that wall when it's quiet. I'll want to see the receipts."`, t: () => `Pay the Watch ${WATCH} gold a season`, due: 0, stays: 1,
    st: (s, T) => (T.miss || 0) >= 3 ? "broke" : "" },
  peace: { can: s => "peace", ask: (s, h) => `"Three years," says ${head(h)}. "I want to see what a field looks like in the third year. I've forgotten."`, t: () => "Start no war with a great house for three years", due: 12,
    st: (s, T) => T.brk ? "broke" : s.turn >= T.due ? "kept" : "" }
};
const TK = Object.keys(C.CROWN_TERMS);
// three houses, each with one thing to say: their own quarrel first (a keep, a child), then the common ones
B.crownTerms = function (s) {
  const H = Object.keys(C.HOUSES).filter(h => h !== s.crown.house && s.realm.houses[h] && !s.realm.houses[h].war && B.houseHoldings(s, h).length).sort((a, b) => W(s, b).op - W(s, a).op), out = [], used = new Set(), had = new Set();
  for (const k of ["keep", "wed", "watch", "tax", "peace"]) { if (out.length >= 3) break; const h = (k === "watch" && H.includes("garrow") && !had.has("garrow") ? ["garrow"] : H).find(h => !had.has(h) && C.CROWN_TERMS[k].can(s, h)); if (!h || used.has(k)) continue; used.add(k); had.add(h); out.push({ k, h, who: head(h), x: C.CROWN_TERMS[k].can(s, h) }); }
  return out;
};
B.termLine = (s, T) => C.CROWN_TERMS[T.k].t(T.h, T.x, s);
B.termState = (s, T) => T.st || C.CROWN_TERMS[T.k].st(s, T) || "";
// a house that won't kneel takes its keeps home with it
B.unkneel = function (s, h, op) { let n = 0; for (const id of kneels(s, h)) { const r = s.realm.hold[id]; r.liege = h; delete r.lord.kneeled; n++; } const w = W(s, h); if (w) { w.op = clamp(w.op + op, -100, 100); w.truce = Math.max(w.truce || 0, s.turn + 8); } return n; };

/* ================= the offer ================= */
const old = E.findIndex(e => e.id === "saviour_crown"); if (old >= 0) E.splice(old, 1);
ev({ id: "saviour_crown", valid: s => s.title >= 4 && s.title < 6 && !!s.crown, title: "The realm's saviour",
  text: s => { const T = B.crownTerms(s), k = s.crown.king && !s.crown.vacant ? s.crown.king.name : ""; return `They come up your road one after another, the great houses, with mud to the knee. ${cap(B.hierarch(s))} has walked. Nobody rides up to this kind of thing.\n\n"The realm needs a ${s.hero.sex === "f" ? "queen" : "king"} who was there," they say.${k ? ` ${k} wasn't, and has written to say so, and has sent the crown with the letter. It's in a hatbox.` : ""} ${T.length ? `And then, because they're who they are, ${T.length === 1 ? "one of them coughs" : `${["", "one", "two", "three"][T.length]} of them cough`}.\n\n${T.map(t => C.CROWN_TERMS[t.k].ask(s, t.h, t.x)).join("\n\n")}` : ""}\n\nAnd it's lent. It's for you. When you're dead they'll want a look at whoever's next.`; },
  choices: s => { const T = B.crownTerms(s); return [
    { t: T.length ? "Take it, and give your word" : "Take the crown", hint: `Crowned by the ${C.CHURCH.head.split(" ")[0]}, with the great houses kneeling. ${T.length ? `Your promises: ${T.map(t => C.CROWN_TERMS[t.k].t(t.h, t.x, s).replace(/^Taxes/, "taxes").replace(/^(Give|Pay|Start)/, m => m.toLowerCase())).join("; ")}. ` : ""}When you die, they vote on your heir, and every broken promise is a vote against.`, go: s2 => take(s2, T) },
    ...(T.length ? [{ t: "Take it. Promise nothing.", hint: `Crowned, and it's yours to leave to anyone. ${list(T.map(t => "House " + HN(t.h)))} ${T.length === 1 ? "goes" : "go"} home without kneeling (opinion −25). +10 infamy.`, go: s2 => own(s2, T) }] : []),
    { t: `Kneel to ${s.crown.king && !s.crown.vacant ? "the " + (/^Queen /.test(s.crown.king.name) ? "Queen" : "King") : "whoever comes next"}`, hint: `Refuse it. Renown +25, the crown's house thinks far better of you (+40) and pledges wagons against the next tide. Every great house remembers: when the throne is next empty they'll come to you first.`, go: s2 => refuse(s2) }]; } });
function crowned(s) { B.becomeKing(s, false); s.dark.saviour = 1; chron(s, `Crowned for saving the realm from ${C.DARK_NAME}.`, true); }
function take(s, T) {
  const was = s.crown.king && s.crown.king.name; for (const t of T) if (t.k === "wed") B.betroth(s, +t.x, t.h);
  crowned(s); s.lent = { at: s.turn, by: s.hero.name, king: was, terms: T.map(t => Object.assign({}, t, { due: C.CROWN_TERMS[t.k].due ? s.turn + C.CROWN_TERMS[t.k].due : 0, st: "" })) };
  if (T.length) chron(s, `Swore for the crown: ${T.map(t => B.termLine(s, t)).join("; ")}.`, false);
  return `You say it with other people in the room. Somebody writes it down, and somebody else reads it back, and then ${B.hierarch(s)} opens the hatbox.\n\nIt's lighter than it looks, and it's been made for a bigger head, and for once nobody argues. (The promises are on the throne's page.)`;
}
function own(s, T) {
  crowned(s); s.lent = { at: s.turn, by: s.hero.name, own: 1, done: 1 }; s.infamy += 10; const L = T.map(t => { B.unkneel(s, t.h, -25); return HN(t.h); });
  chron(s, `Took the crown and promised nothing. House${L.length > 1 ? "s" : ""} ${list(L)} would not kneel.`, true);
  return `"No," you say, and put it on, and it's done. The ones who coughed stop coughing. ${list(L.map(x => "House " + x))} ${L.length === 1 ? "goes" : "go"} home the way ${L.length === 1 ? "it" : "they"} came, not fast. The others kneel. You can tell that they're thinking about it while they're down there.`;
}
function refuse(s) {
  const w = W(s, s.crown.house); if (B.peaceOfNorth && w) B.peaceOfNorth(s); if (w) w.op = clamp(w.op + 40, -100, 100); s.renown += 25; s.lent = { no: s.turn, by: s.hero.name, n: ((s.lent && s.lent.n) || 0) + 1 }; if (B.kfOn && B.kfOn(s)) B.kfGain(s, 30, "You wouldn't take the crown");
  chron(s, "Was offered the crown of Thalmere, and refused it.", true);
  return `"No," you say. "Thank you."\n\nIt's quiet for some time. It turns out that nobody had prepared anything for this. Then ${head(Object.keys(C.HOUSES).find(h => h !== s.crown.house && alive(s, h)) || "garrow")} says, "Well, I walked," and laughs, and they stay to dinner, all of them, and it's the best evening the house has ever had. The hatbox goes back on a mule in the morning.`;
}

/* ================= the promises, season by season ================= */
const _odw = B.onDeclareWar; B.onDeclareWar = function (s, h) { const r = _odw ? _odw.apply(this, arguments) : undefined, L = lent(s); if (L && C.HOUSES[h]) for (const t of L.terms) if (t.k === "peace" && !t.st) t.brk = 1; return r; };
B.lentGive = function (s, i) {   // the button: a keep goes home
  const L = lent(s), t = L && L.terms[i]; if (!t || t.k !== "keep" || t.st) return "There's nothing to give back."; const r = s.realm.hold[t.x]; if (r.liege !== "you") return "It isn't yours to give."; if (B.isFallen && B.isFallen(s, t.x)) return `${hm(t.x)} is in the hands of the Gloamed.`; if (s.siege && s.siege.target === t.x) return "Not in the middle of a siege.";
  const F = ((W(s, t.h) || {}).fam || []).filter(p => !p.dead && p.role !== "head" && p.role !== "away"), p = F[0]; r.lord = { name: p ? `${p.sex === "f" ? "Lady" : "Lord"} ${p.name}` : head(t.h), ...(p ? { born: p.born, die: p.die } : {}), sex: p ? p.sex : lady(t.h) ? "f" : "m", traits: ["honourable"], gen: 4, op: 60, opL: 60, house: HN(t.h), banner: C.HOUSES[t.h].banner, kneeled: t.h }; if (!kneels(s, t.h).filter(id => id !== t.x).length && B.houseHoldings(s, t.h).length) { r.liege = t.h; delete r.lord.kneeled; } if (p) B.link(s, p, r.lord);
  t.st = "kept"; t.said = 1; const w = W(s, t.h); if (w) w.op = clamp(w.op + 15, -100, 100); chron(s, `Gave ${hm(t.x)} back to House ${HN(t.h)}, as sworn.`, true);
  return `You write to your man in ${hm(t.x)} and tell him to be out by the new moon. He is. He leaves the keys, and the inventory, and a note about the chimney. House ${HN(t.h)} thinks better of you (+15). They've moved the bed back.`;
};
B.lentSeason = function (s) {
  const L = lent(s);
  if (L) for (const t of L.terms) { if (t.st) continue;
    if (t.k === "watch") { if (s.gold >= WATCH) { s.gold -= WATCH; t.paid = (t.paid || 0) + WATCH; t.miss = 0; if (s.dark && t.paid % (WATCH * 4) === 0) s.dark.watch += 40; } else { t.miss = (t.miss || 0) + 1; if (t.miss < 3) say(s, `There was no money for the Watch this season. ${head(t.h)} will have noticed.`); } }
    const st = C.CROWN_TERMS[t.k].st(s, t); if (!st) continue; t.st = st; const w = W(s, t.h);
    if (st === "broke") { if (w) w.op = clamp(w.op - 20, -100, 100); for (const id of kneels(s, t.h)) { const l = s.realm.hold[id].lord; l.op = clamp(l.op - 20, 0, 100); } say(s, `You swore something for the crown: ${B.termLine(s, t).toLowerCase().replace(/house (\w)/g, (m, c) => "House " + c.toUpperCase())}. It isn't so any more. ${head(t.h)} doesn't write. Someone else writes to say that ${lady(t.h) ? "she" : "he"} has been told (opinion −20).`); chron(s, `Broke a promise made for the crown, to House ${HN(t.h)}.`, true); }
    else { if (w) w.op = clamp(w.op + 10, -100, 100); say(s, `${head(t.h)} writes. "${t.k === "peace" ? "I went and looked at the field. Thank you" : t.k === "wed" ? "They seem to like each other, which is more than I'd asked for" : "It's done, then. I'd half thought it wouldn't be"}." (A promise kept. House ${HN(t.h)} +10.)`); if (t.k === "wed" && B.kidById(s, +t.x) && !s.queue.some(q => /^lent_wed/.test(q))) s.queue.push(`lent_wed:${t.h}:${t.x}`); } }
  // the ruler who swore is gone: they come to look at the next one
  if (s.lent && s.lent.terms && !s.lent.done && s.lent.by !== s.hero.name) { if (s.title < 6) s.lent.done = 1; else if (s.turn - (s.dyn.rulers.at(-1).from || 0) >= 1 && !s.queue.includes("lent_vote")) s.queue.push("lent_vote"); }
  // the ruler who said no: the chair is empty again
  if (s.lent && s.lent.no && s.lent.by === s.hero.name && s.title >= 4 && s.title < 6 && s.crown.vacant && !s.crown.succ && s.queue.includes("king_dies") && !s.lent.again) { s.lent.again = 1; s.queue = s.queue.map(x => x === "king_dies" ? "lent_again" : x); }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead && s.crown && s.realm && s.lent) B.lentSeason(s); return r; };

/* ================= they look at the heir ================= */
B.lentVotes = function (s) {
  const T = (s.lent && s.lent.terms) || [], out = []; for (const h in C.HOUSES) { if (!alive(s, h) || W(s, h).war) continue; const t = T.find(t => t.h === h), K = kneels(s, h), o = K.length ? Math.round(K.reduce((a, id) => a + s.realm.hold[id].lord.op, 0) / K.length) - 40 : W(s, h).op; const st = t && B.termState(s, t), yes = st === "broke" ? false : t ? true : o >= -10;
    out.push({ h, yes, why: st === "broke" ? "a promise was broken" : t ? "what was sworn was kept" : o >= -10 ? "no complaints" : "doesn't care for you" }); } return out;
};
const passed = V => V.length === 0 || V.filter(v => v.yes).length * 2 >= V.length;
ev({ id: "lent_wed", valid: s => { const a = s.evArg || [], k = B.kidById(s, +a[1]); return !!(k && k.alive && alive(s, a[0])); }, title: "What you said you'd do",
  text: s => { const [h, i] = s.evArg, k = B.kidById(s, +i), kn = k.name.split(" ")[0], w = k.spouse && k.spouse.name || k.married && k.married.name || "the other one", hd = head(h); return `You said it out loud once, for a crown, to a room full of people. Today it's ${kn} in new shoes, and ${w}, who keeps looking at the door as if it might be somebody else's wedding.\n\n${hd} is standing next to you. It rains on everybody. ${kn} says the words too fast and has to go back and do one again.\n\n"I didn't think you'd do it," says ${hd}, not turning round.`; },
  choices: s => { const [h, i] = s.evArg, k = B.kidById(s, +i), kn = k.name.split(" ")[0], up = n => { if (k.bond != null) k.bond = clamp(k.bond + n, 0, 100); if (k.spouse && k.spouse.bond != null) k.spouse.bond = clamp(k.spouse.bond + n, 0, 100); }; return [
    { t: "\"I asked first\"", hint: `You did, or you're going to say you did. ${kn} hears.`, go: () => { up(12); return `${kn} did say yes. It took two days, and there were conditions, and one of them was the shoes. You tell ${head(h)} about the shoes. By the end of it you're both looking at them.`; } },
    { t: "\"I said I would\"", hint: `House ${HN(h)} +10. A promise is a promise.`, go: s2 => { const w = W(s2, h); if (w) w.op = clamp(w.op + 10, -100, 100); return `${head(h)} thinks about that through two hymns. "People do say things," ${lady(h) ? "she" : "he"} says. Then they've got to the part with the bread, and somebody needs a hand with the cake.`; } },
    { t: "Dance with the kitchen", hint: "It's a wedding.", go: s2 => { up(5); if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 3, 0, 100); return `You're not good. The cook is. Somewhere about midnight you look round, and ${kn} is asleep on a bench with the shoes off, and somebody's put a coat over the pair of them.`; } }]; } });
ev({ id: "lent_vote", valid: s => s.title >= 6 && !!(s.lent && s.lent.terms && !s.lent.done && s.lent.by !== s.hero.name), title: "It was lent",
  text: s => { const V = B.lentVotes(s), y = V.filter(v => v.yes), n = V.filter(v => !v.yes), a = s.hero.age; return `They've come to look at you. They said they would, the day they gave it to ${s.lent.by}, and here they are, in the same boots. ${a < 16 ? `You're ${a}. Somebody's found you a cushion.` : a < 25 ? "One or two of them held you at your naming, and say so." : "You offer them wine, and they look at how you pour it."}\n\nThey have the list with them. ${s.lent.terms.length ? `${s.lent.terms.map(t => `${B.termLine(s, t)}: ${B.termState(s, t) === "broke" ? "that wasn't done" : "done"}.`).join(" ")} ` : ""}\n\n${y.length ? `${list(y.map(v => HN(v.h)))} ${y.length === 1 ? "says" : "say"} you'll do.` : "Nobody says you'll do."} ${n.length ? `${list(n.map(v => `${HN(v.h)} (${v.why})`))} ${n.length === 1 ? "doesn't" : "don't"}.` : ""}`; },
  choices: s => { const V = B.lentVotes(s), n = V.filter(v => !v.yes), cost = n.length * 400; return passed(V) ? [{ t: "Put your hand on it", hint: "The crown is your house's now, for good. No more votes.", go: s2 => { s2.lent.done = 1; s2.lent.kept = 1; chron(s2, `The great houses confirmed ${s2.hero.name}. The crown belongs to the house.`, true); s2.renown += 15; return `You put your hand on it, and they put their hands on yours, which gets heavy. Then it's over. "That's that," says somebody, and folds up the list, very small, and gives it to you. It's yours. You can burn it, if you like. (Renown +15.)`; } }] : [
    { t: "Ask the doubters what it would take", hint: `${fmt(cost)} gold, and it's settled. The crown is your house's for good.`, req: s2 => s2.gold < cost ? `Needs ${fmt(cost)} gold.` : null, go: s2 => { s2.gold -= cost; s2.lent.done = 1; s2.lent.bought = 1; for (const v of n) { W(s2, v.h).op = clamp(W(s2, v.h).op + 8, -100, 100); } chron(s2, `Bought the great houses' yes for ${s2.hero.name}, at ${fmt(cost)} gold.`, false); return `It would take ${fmt(cost)} gold. It's rather a relief to everyone that it's only that. They go away one at a time by the garden door, each with a box, each surprised to see the others.`; } },
    { t: "Keep it on", hint: `It's yours. ${list(n.map(v => "House " + HN(v.h)))} ${n.length === 1 ? "stops" : "stop"} kneeling and ${n.length === 1 ? "takes its" : "take their"} keeps home. Nobody may march for two years.`, go: s2 => { s2.lent.done = 1; s2.lent.held = 1; for (const v of n) B.unkneel(s2, v.h, -15); chron(s2, `${s2.hero.name} kept a crown that was only lent. ${n.length === 1 ? "A great house" : `${n.length} great houses`} stopped kneeling.`, true); return `"It's on," you say. "You're welcome to come and take it off." Nobody does. They go home, though, and that evening there are gaps at the table, and you find that you can see all the way to the other end.`; } },
    ...(heirless(s) ? [] : [{ t: "Give it back", hint: `You're a High ${s.hero.sex === "f" ? "Lady" : "Lord"} again, with your own keeps. The great houses go their own way, and think far better of you (+25). Renown +20.`, go: s2 => giveBack(s2) }])]; } });
const heirless = s => !target(s), target = s => Object.keys(C.HOUSES).filter(h => alive(s, h) && !W(s, h).war).sort((a, b) => (C.HOUSES[b].crown ? 1 : 0) - (C.HOUSES[a].crown ? 1 : 0) || kneels(s, b).length + B.houseHoldings(s, b).length - kneels(s, a).length - B.houseHoldings(s, a).length)[0];
function giveBack(s) {
  const h = target(s), K = s.crown; for (const x in C.HOUSES) if (alive(s, x)) B.unkneel(s, x, 25);
  s.lent.done = 1; s.lent.gave = 1; s.title = 5; K.house = h; K.vacant = 1; K.offered = 0; K.wonWar = 0; K.backing = null; for (const id of ["kingsreach", "brindle", "hollin"]) { const r = s.realm.hold[id]; if (r && r.liege === "you" && id !== B.seatOf(s)) { r.liege = h; r.lord = null; } }
  const F = (W(s, h).fam || []).find(p => !p.dead && p.role === "head"), nm = F ? F.name : head(h).replace(/^(Lord|Lady|King|Queen) /, ""), sx = F ? F.sex : lady(h) ? "f" : "m"; K.succ = { claims: { heir: { name: nm, house: h, royalName: `${sx === "f" ? "Queen" : "King"} ${nm.replace(/^(Lord|Lady|King|Queen) /, "")}` } }, backers: {}, left: 0 }; B.endSuccession(s, "heir"); s.queue = s.queue.filter(x => x !== "claimant_wins"); s.renown += 20;
  chron(s, `${s.hero.name} gave the crown back.`, true);
  return `You take it off. It leaves a mark, all the way round, which will be gone by supper. "Who wants it?" you say, and there's a silence, because now that it's a question it's a different thing. ${K.king.name} has it in the end. ${sx === "f" ? "She" : "He"} asks you, quietly, whether there's a trick to it. You tell ${sx === "f" ? "her" : "him"} about the padding.`;
}

/* v9.0.0 (Renzio: "worth refusing"): asked to be king, and it's no, and it's not going to be yes. Somebody else goes under it, on your word, and nobody asks you again while they live. Before this it was
   "not yet", every year, for as long as you held the city */
const nextUp = s => { const h = target(s); if (!h) return null; const p = (W(s, h).fam || []).find(p => !p.dead && p.role === "head"), n = (p ? p.name : head(h)).replace(/^(Lord|Lady|King|Queen|Prince|Princess) /, ""), f = p ? p.sex === "f" : lady(h); return { h, n, f }; };
const royalKeeps = s => { const D = B.direct(s), L = ["kingsreach", "brindle", "hollin"].filter(id => (s.realm.hold[id] || {}).liege === "you"); return D.some(id => !L.includes(id)) ? L : L.filter(id => id !== B.seatOf(s)); };   // you keep a roof of your own, whatever you give back
B.refuseWho = s => s.crown && s.crown.vacant && !s.crown.succ && s.title >= 4 && s.title < 6 ? nextUp(s) : null;
B.refuseThrone = function (s) {
  const x = B.refuseWho(s), K = s.crown; if (!x) return ""; const mine = royalKeeps(s);
  for (const id of mine) { s.realm.hold[id].liege = x.h; s.realm.hold[id].lord = null; } K.offered = 0; K.wonWar = 0; K.inherit = 0; K.backing = null; delete K.offerAt;
  K.succ = { claims: { heir: { name: x.n, house: x.h, royalName: `${x.f ? "Queen" : "King"} ${x.n}` } }, backers: {}, left: 0 }; B.endSuccession(s, "heir"); s.queue = s.queue.filter(q => !/^(claimant_wins|coronation|acclamation|royal_inherit|throne_claimed)/.test(q)); K.no = { t: s.turn, n: K.king.name };
  for (const h in C.HOUSES) if (alive(s, h)) W(s, h).op = clamp(W(s, h).op + (h === x.h ? 40 : 10), -100, 100); s.renown += 40; if (B.kfGain) B.kfGain(s, 25, "You put the crown on somebody else's head");
  chron(s, `Was offered the crown of Thalmere, and refused it.`, true);
  return `You pick it up, to see what it weighs, and everybody breathes in. Then you put it on ${x.n}, who'd only come to watch. It fits. You'd rather thought that it would.\n\n${x.f ? "She" : "He"} doesn't move at all for quite a long time. "Is it always like this?" ${x.f ? "she" : "he"} says. You say you wouldn't know. You're home by Thursday. (Renown +40. Every great house +10, House ${C.HOUSES[x.h].name} +40.)`; };
const NOT_ME = s => { const x = B.refuseWho(s); if (!x) return []; const gives = royalKeeps(s).map(id => C.HOLDINGS[id].name.replace(/^The /, "the ")); return [{ t: `No. Put it on ${x.n}`, hint: `${x.f ? "Queen" : "King"} ${x.n}, on your word, and your friend. ${gives.length ? `${list(gives)} ${gives.length > 1 ? "go" : "goes"} with the crown. ` : ""}You stay as you are, and nobody asks you again while ${x.f ? "she" : "he"} lives. Renown +40.`, go: s2 => B.refuseThrone(s2) }]; };
for (const id of ["coronation", "acclamation"]) { const e = E.find(e => e.id === id), was = e.choices; e.choices = s => { const L = (typeof was === "function" ? was(s) : was).slice(); return L.concat(NOT_ME(s)); }; }

/* ================= you said no, once ================= */
ev({ id: "lent_again", valid: s => s.title >= 4 && s.title < 6 && !!(s.lent && s.lent.no && s.crown && s.crown.vacant && !s.crown.succ), title: "They remember what you said",
  text: s => { const n = Math.round((s.turn - s.lent.no) / 4), h = B.kingHeir && B.kingHeir(s); return `${s.crown.king.name} is dead, and nobody has sharpened anything yet. They're in your yard instead, all the ones who walked up this road ${n < 2 ? "last year" : `${n} years ago`}, and one or two who've come in place of their fathers.\n\n"You said no," says the oldest, "so we thought we'd start with you. It's the only thing we've all ever agreed about." ${h ? `Somebody has brought ${h.name}, who's standing by the horses, trying to look like a person who isn't being discussed.` : ""}`; },
  choices: s => { const h = B.kingHeir && B.kingHeir(s); return [
    { t: "Yes, then", hint: "Crowned, with every great house at peace with you kneeling. No war, and nothing sworn but one thing: they vote on your heir.", go: s2 => { B.becomeKing(s2, false); s2.lent = { at: s2.turn, by: s2.hero.name, terms: [], late: 1 }; chron(s2, "Asked a second time, and said yes.", true); return `"Yes," you say. You hadn't known until you heard it. The oldest one nods, and gets down on one knee, which takes a while, and then can't get up, and has to be helped, and that's how it starts, with you and two others hauling an old lord to his feet by the elbows.`; } },
    ...(h ? [{ t: `"${h.name} has a name. Use it."`, hint: `No war. ${h.name} is crowned on your word. Renown +30, and the new ${h.sex === "f" ? "Queen" : "King"} owes you everything.`, go: s2 => { const h2 = B.kingHeir(s2), Q = s2.crown; Q.succ = { claims: { heir: { name: h2.name, house: Q.house, royalName: `${h2.sex === "f" ? "Queen" : "King"} ${h2.name.replace(/^Prince(ss)? /, "")}` } }, backers: {}, left: 0 }; Q.backing = null; B.endSuccession(s2, "heir"); const w = W(s2, Q.house); if (w) w.op = clamp(w.op + 40, -100, 100); s2.renown += 30; s2.lent.made = Q.king.name; if (B.kfOn(s2)) { B.kfGain(s2, 0, ""); s2.kf.king = Q.king.name; s2.kf.n = Math.max(s2.kf.n, 60); } chron(s2, `Named ${Q.king.name} to the great houses, and they knelt.`, true); return `You walk over to the horses and bring ${h2.name.replace(/^Prince(ss)? /, "")} back with you by the sleeve. "This one," you say. They look. Then the oldest gets down on one knee, since you're standing there, and the rest of them do it because he has.\n\n"What do I do?" says ${Q.king.name}, out of the side of ${h2.sex === "f" ? "her" : "his"} mouth. "Breathe," you say.`; } }] : []),
    { t: "No. Settle it between you.", hint: "The war of succession begins, as it would have.", go: s2 => { s2.queue.unshift("king_dies"); return `"Then there'll be a war," says the oldest, not as a threat. "There's always a war," you say. They stand about in your yard a while longer, being reasonable people for as long as they can.`; } }]; } });
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
