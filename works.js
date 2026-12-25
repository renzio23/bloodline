/* v5.2.0: halls and great works.
   A great work costs what the town can feel (three tenths of its ordinary rents, six seasons running) and gives no gold and no
   percentage back. It opens a door: about once a year someone real comes through it and you choose what to do with them.
   It stops when the chest is empty, and an unfinished one waits for your heir. The ancestral hall gets a custom of its own.
   State: hold.work = { k, n, paid, master, maker, date, at, grand, cheap, idle, done, finisher, last, seen }; hold.hall.custom =
   { k, maker, date, last, seen }; s.works = { friends[] }. All optional on old saves. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^the /, "The "), HN = h => C.HOUSES[h].name;
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const hash = t => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17);
const news = (s, t) => B.news && B.news(s, t), first = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady|King|Queen) /, "").split(" ")[0];
const LORD = (s, id) => { const r = s.realm.hold[id]; return r && r.liege === "you" ? r.lord : null; };
const own = id => HD(id).kind === "town" || HD(id).kind === "city";

C.WORK_PARTS = 6;
C.GREAT_WORKS = {
  court: { name: "The Hall of Judgment", short: "hall of judgment", desc: "A court with your seal over the door. Once a year or so, a case nobody else dares to settle.", up: "The first case is called.", where: () => true },
  fair: { name: "The Great Fair", short: "fairground", desc: "Ten days a year when enemies share a table and everyone has something to sell.", up: "The first tents go up before the mortar is dry.", where: (s, id) => own(id) || B.hasBuilt(s, id, "market"), no: "Needs a town or a market" },
  harbour: { name: "The Deep Harbour", short: "harbour", desc: "Ships from countries you've never seen, and the people who had reasons to leave them.", up: "The first foreign sail comes in on the evening tide.", where: (s, id) => HD(id).terrain === "coast" || HD(id).terrain === "ford", no: "Needs the coast or a river" },
  tombs: { name: "The Tombs of the Line", short: "tombs", desc: "Your dead, in stone, where everyone can visit them. People remember what they owe your family there.", up: "They carry the old bones in by torchlight.", where: s => (s.dyn && s.dyn.rulers.length > 1) || false, no: "Needs a ruler before you, buried" }
};
const QUIRK = ["who has never finished on time and says so", "who talks to the stone, and waits for an answer", "whose last tower is still standing, mostly", "who sleeps on the scaffold in all weathers", "who won't have a drunk on the ropes", "who has quarrelled with every lord she ever built for", "who counts everything twice"];
const works = s => Object.keys(s.realm ? s.realm.hold : {}).filter(id => HD(id) && s.realm.hold[id].work).map(id => [id, s.realm.hold[id].work]);
B.greatWorks = s => works(s).filter(([id]) => s.realm.hold[id].liege === "you");
B.workPart = (s, id) => Math.max(120, Math.round(B.steadyRent(s, id) * 0.3 / 10) * 10);
B.workOpts = function (s, id) {
  const r = s.realm.hold[id]; if (!B.direct(s).includes(id) || r.work) return [];
  const part = B.workPart(s, id), going = B.greatWorks(s).find(([, w]) => !w.done);
  return Object.entries(C.GREAT_WORKS).map(([k, W]) => {
    const why = B.isFallen(s, id) ? "The keep has fallen." : going ? `The masons are busy at ${hm(going[0])}.` : B.greatWorks(s).some(([, w]) => w.k === k) ? "You have one already." : !W.where(s, id) ? W.no : B.prosOf(s, id) < 60 ? `Needs 60 prosperity (${Math.floor(B.prosOf(s, id))} now).` : s.gold < part ? "Not enough gold." : "";
    return { k, name: W.name, desc: W.desc, part, total: part * C.WORK_PARTS, why };
  });
};
B.startWork = function (s, id, k) {
  const o = B.workOpts(s, id).find(x => x.k === k); if (!o) return ""; if (o.why) return o.why;
  const z = hash(id + k + s.turn), sex = z % 3 ? "m" : "f"; s.gold -= o.part;
  const m = { name: `Master ${C.NAMES[sex][z % C.NAMES[sex].length]}`, sex, quirk: QUIRK[z % QUIRK.length].replace("she", sex === "f" ? "she" : "he") };
  s.realm.hold[id].work = { k, paid: 1, master: m, maker: s.hero.name, date: B.date(s), at: s.turn, seen: 0 };
  chron(s, `Began ${o.name.replace(/^The /, "the ")} at ${hm(id)}.`, true); news(s, `${B.heroName(s)} breaks ground for ${o.name.replace(/^The/, "the")} at ${hm(id)}.`);
  return `You hire ${m.name}, ${m.quirk}. Pegs and string go down in the mud at ${hm(id)}, and people come out to argue about what it will be. Five more payments.`;
};
B.pauseWork = function (s, id) { const w = s.realm.hold[id] && s.realm.hold[id].work; if (!w || w.done || !B.direct(s).includes(id)) return ""; w.hold = w.hold ? 0 : 1; return w.hold ? "The scaffolds are roped off. It'll keep." : "Hammers again by morning."; };
B.workText = function (s, id) {
  const w = s.realm.hold[id] && s.realm.hold[id].work; if (!w) return ""; const W = C.GREAT_WORKS[w.k];
  const by = w.finisher && w.finisher !== w.maker ? `begun by ${w.maker}, finished by ${w.finisher}` : w.done ? `raised by ${w.maker}` : `begun by ${w.maker}`;
  return w.done ? `${W.name} · ${by} · ${w.done}` : `${W.name} · ${w.paid} of ${C.WORK_PARTS} paid · ${by}${w.hold ? " · stopped" : w.idle ? " · waiting for gold" : ""}`;
};
B.forecastExtras.push(s => B.greatWorks(s).filter(([id, w]) => !w.done && !w.hold && B.direct(s).includes(id)).map(([id]) => [C.GREAT_WORKS[s.realm.hold[id].work.k].name, -B.workPart(s, id)]));

/* ================= the hall's own custom ================= */
C.HALL_CUSTOMS = {
  door: { name: "The open door", desc: "Nobody is turned away from your fire, and nobody asks their name until morning. Now and then it matters who they were." },
  table: { name: "The high table", desc: "Once a year two of your lords eat beside you. Everyone sees which two." },
  bench: { name: "The children's bench", desc: "Lords' children learn their letters in your hall, next to yours. They grow up." }
};
B.hallCustom = function (s, id, k) {
  const r = s.realm && s.realm.hold[id]; if (!r || !r.hall || !B.direct(s).includes(id) || !C.HALL_CUSTOMS[k]) return "";
  const c = r.hall.custom; if (c && c.maker === s.hero.name) return "You've already set the custom of this hall. Your heir may change it.";
  if (c && c.k === k) { c.maker = s.hero.name; return `You keep the custom ${c.first || "your family"} began.`; }
  r.hall.custom = { k, maker: s.hero.name, first: s.hero.name, date: B.date(s), last: s.turn, seen: 0 };
  chron(s, `Set the custom of the hall at ${hm(id)}: ${C.HALL_CUSTOMS[k].name.toLowerCase()}.`, true);
  return { door: "You have the bar taken off the great door and burned. It takes the watch a week to sleep properly.", table: "Two chairs are set beside yours and left empty. By evening every lord in your lands has heard.", bench: "A long low bench goes in under the south window. The first ink is spilled on it within the hour." }[k];
};

/* ================= who comes through the door ================= */
// Options are worked out from the realm as it stands, so the scene reads the same after a reload.
const roomFor = s => s.realm.standouts && s.realm.standouts.length < 4;
function recruit(s, o, from) { const v = B.newCaptain(s, o); if (o.name) { v.name = o.name; v.sex = o.sex; B.carry(o, v); } v.from = from; s.realm.standouts.push(v); return v; }
const named = (s, z, ser) => { const sex = z % 3 ? "m" : "f"; return { sex, name: B.unlike(s, `${ser ? (sex === "f" ? "Dame " : "Ser ") : ""}${C.NAMES[sex][(z >>> 3) % C.NAMES[sex].length]}`, sex) }; };   // whoever comes through the door has a name of their own before they give it
const calm = s => B.sworn(s).filter(id => !B.isFallen(s, id));
const cold = s => B.voices(s).filter(h => !s.realm.houses[h].war && !B.crownHouse(s, h)).sort((a, b) => s.realm.houses[a].op - s.realm.houses[b].op);
const op = (s, h, n) => { s.realm.houses[h].op = clamp(s.realm.houses[h].op + n, -100, 100); }, lop = (L, n) => { L.op = clamp((L.op || 0) + n, 0, 100); };
const SEC = ["has been skimming your tolls for years", "keeps a second family, and pays them well", "wrote to another house about changing sides", "had a brother who died on a hunt, and it was no accident", "owes the moneylenders more than the land is worth"];
const secret = (s, z) => { const L = calm(s).filter(id => !B.lordSecrets(s).some(e => e.hold === id)); if (!L.length || !s.dep) return null; const id = L[z % L.length], l = LORD(s, id); return { id, l, put: s2 => { const t = `${l.name} ${SEC[(z >>> 4) % SEC.length]}.`; B.ledger(s2, { kind: "secret", hold: id, desc: t }); return t; } }; };
const book = (s, z) => { const L = Object.keys(C.BOOKS).filter(b => !s.books.includes(b) && !C.BOOKS[b].hidden && C.BOOKS[b].price > 0); return L.length ? L[z % L.length] : null; };
const POOL = {
  fair: [
    (s, z) => { const w = (s.realm.aiwars || []).find(w => w[0] !== "you" && w[1] !== "you" && C.HOUSES[w[0]] && C.HOUSES[w[1]]); if (!w) return null; const [a, b] = w; return { t: `Seat ${C.HOUSES[a].head} beside ${C.HOUSES[b].head}`, hint: "They're at war, and both came for the horses. It could go either way.", go: (s2, h) => { if (h.chance(s2, 0.55)) { s2.realm.aiwars = s2.realm.aiwars.filter(x => !(x.includes(a) && x.includes(b))); op(s2, a, 10); op(s2, b, 10); news(s2, `House ${HN(a)} and House ${HN(b)} made peace over a horse at ${B.heroName(s2)}'s fair.`); chron(s2, `Ended a war at the fair, over dinner.`, true); return "For an hour nobody speaks. Then someone insults a horse they both dislike. They ride home without an army each."; } op(s2, a, -5); op(s2, b, -5); return "The bread knife goes into the table about four minutes in. Your guards walk them out by separate gates."; } }; },
    (s, z) => { const h = cold(s)[0]; if (!h) return null; return { t: `Drink with ${C.HOUSES[h].head}`, hint: `Nobody in the realm likes you less, and they still came. A two-year truce, sealed on a barrel.`, go: s2 => { op(s2, h, 14); s2.realm.houses[h].truce = Math.max(s2.realm.houses[h].truce || 0, s2.turn + 8); return `You talk about dogs until midnight. Neither of you mentions anything else, which is the point.`; } }; },
    (s, z) => { if (!roomFor(s)) return null; const p = named(s, z); return { t: `Speak to ${p.name}, who won the sword ring`, hint: "Eleven bouts, one lost tooth. Looking for a lord.", go: s2 => { recruit(s2, { ...p, bond: 35, skill: 5 + (z % 3), sword: 3 }, "the Great Fair"); return `${p.name} asks what the food is like. You'll find ${him(p)} among your likely officers.`; } }; },
    (s, z) => { const b = book(s, z), c = b && Math.round(C.BOOKS[b].price * 0.6); return b ? { t: `Buy the book the old man won't open: ${fmt(c)} gold`, hint: `${C.BOOKS[b].name}. He wants it gone before dark.`, req: s2 => s2.gold < c ? "Not enough gold." : null, go: s2 => { s2.gold -= c; if (!s2.books.includes(b)) s2.books.push(b); return `He counts the money without looking at it, and leaves by the back of the tent. ${C.BOOKS[b].name} is in your library.`; } } : null; },
    (s, z) => { const L = B.borrowers(s).filter(n => s.gold >= n.ask); if (!L.length || B.debtRoom(s) <= 0) return null; const n = L[z % L.length]; return { t: `Let ${n.p.name} find you alone`, hint: `${cap(he(n.p))} has been walking past your tent all morning. ${cap(he(n.p))} wants to borrow.`, go: s2 => { s2.queue.push("debt_ask:" + n.key.replace(":", "/")); return `${n.p.name} admires your boots, your horse and the weather, in that order.`; } }; },
    (s, z) => { const x = secret(s, z); return x ? { t: "Buy the pedlar a drink", hint: "Pedlars sleep in everybody's kitchens.", go: s2 => `"I shouldn't say," says the pedlar, and pulls the stool closer. ${x.put(s2)} (Kept in your ledger.)` } : null; }
  ],
  harbour: [
    (s, z) => { if (!roomFor(s)) return null; const p = named(s, z >>> 2, 1); return { t: `Take ${p.name} into service`, hint: `Landed last night with a good sword and a bad story about a queen. Fights like nobody here has seen.`, go: s2 => { recruit(s2, { ...p, bond: 25, skill: 7 + (z % 2), sword: 4 }, "over the sea"); return `${p.name} asks how far inland you are, and seems happy with the answer. You'll find ${him(p)} among your likely officers.`; } }; },
    (s, z) => { const n = Math.max(200, B.foodNeed(s) * 3), c = Math.round(n * B.foodPrice(s) * 0.45); return { t: `Buy the whole grain ship: ${fmt(c)} gold`, hint: `${fmt(n)} food at less than half the price. The owner drowned, and his brother hates boats.`, req: s2 => s2.gold < c ? "Not enough gold." : null, go: s2 => { s2.gold -= c; s2.food += n; return `They pass sacks up the quay until the moon's gone. The brother sells you the ship's cat as well.`; } }; },
    (s, z) => { const L = calm(s).filter(id => LORD(s, id).op < 55).sort((a, b) => LORD(s, a).op - LORD(s, b).op), id = L[0]; if (!id) return null; const l = LORD(s, id); return { t: `Send ${l.name} abroad in your name`, hint: `${cap(he(l))} likes you least of all your lords. A year of foreign courts and good wine, and no time to plot.`, go: s2 => { const x = LORD(s2, id); x.op = Math.max(x.op, 58); x.agenda = null; x.grudge = 0; x.held = Math.max(x.held || 0, s2.turn + 8); if (s2.dep) for (const F of s2.dep.factions || []) F.members = F.members.filter(m => m !== id); return `${l.name} sails with four trunks, sure ${he(l)} has won something. ${cap(his(l))} letters get steadily more cheerful.`; } }; },
    (s, z) => { const x = secret(s, z), h = cold(s)[1] || cold(s)[0]; return x || h ? { t: "Read the mail before it lands", hint: "The captain will look at the sunset for ten minutes, for a small consideration (80 gold).", req: s2 => s2.gold < 80 ? "Not enough gold." : null, go: s2 => { s2.gold -= 80; if (h) s2.realm.houses[h].dug = s2.turn; return `${x ? x.put(s2) + " (Kept in your ledger.) " : ""}${h ? `There's a full muster roll for House ${HN(h)}, too. You copy it fast.` : ""}`; } } : null; },
    (s, z) => { if (!s.dep || (s.dep.credit >= 85 && !s.dep.loans.length)) return null; return { t: "Dine the foreign banker", hint: s.dep.loans.length ? "He can't stand the Ferrants, and would enjoy making them wait. A year longer on what you owe, and better credit." : "He'll speak well of you to people who lend.", go: s2 => { for (const l of s2.dep.loans) l.due += 4; s2.dep.credit = Math.min(100, s2.dep.credit + 20); return "He eats everything, and praises nothing until the cheese. By morning letters have gone out in three languages."; } }; },
    (s, z) => { const b = book(s, z >>> 1), c = b && Math.round(C.BOOKS[b].price * 0.7); return b ? { t: `Open the sealed chest: ${fmt(c)} gold`, hint: "Nobody has claimed it in a month. It rattles like a book.", req: s2 => s2.gold < c ? "Not enough gold." : null, go: s2 => { s2.gold -= c; if (!s2.books.includes(b)) s2.books.push(b); return `Wrapped in oilcloth, and dry: ${C.BOOKS[b].name}. The name inside the cover has been cut out.`; } } : null; }
  ],
  tombs: [
    (s, z, a) => { const L = calm(s).filter(id => LORD(s, id).op < 85).sort((x, y) => { const m = id => { const T = LORD(s, id).tenure; return T && T.maker !== s.hero.name ? 0 : 1; }; return m(x) - m(y) || LORD(s, x).op - LORD(s, y).op; }).slice(0, 3); return L.length ? { t: `Walk with ${LORD(s, L[0]).name}${L.length > 1 ? ` and ${L.length - 1} more` : ""}`, hint: `Your least certain friends. Let them say their oath again, out loud, in front of ${first(a)}. A year without plots.`, go: s2 => { for (const id of L) { const l = LORD(s2, id); lop(l, 14); l.held = Math.max(l.held || 0, s2.turn + 4); l.grudge = 0; } return `They stand in the cold and find ${first(a)}'s name with their fingers. On the way out nobody walks ahead of you.`; } } : null; },
    (s, z, a) => { const h = cold(s)[0]; if (!h) return null; const D = (s.realm.houses[h].fam || []).filter(p => p.dead), p = D[z % Math.max(1, D.length)]; if (!p) return null; return { t: `Light a lamp for ${p.name}`, hint: `Not one of yours. One of House ${HN(h)}'s, and nobody in the realm likes you less than they do. They'll hear.`, go: s2 => { op(s2, h, 22); if (B.houseHist) B.houseHist(s2, h, `${B.heroName(s2)} lit a lamp for ${p.name}.`); return `It burns all night beside ${first(a)}'s. In the spring ${C.HOUSES[h].head} sends you a letter with nothing in it but a pressed flower.`; } }; },
    (s, z, a) => { const c = s.companies.filter(c => c.captain && !c.captain.held && !B.canDub(s, "cap:" + c.id)).sort((x, y) => (y.captain.battles || 0) - (x.captain.battles || 0))[0]; return c ? { t: `Knight ${c.captain.name} at ${first(a)}'s stone`, hint: `A night's vigil among your dead, and a sword at dawn. It's the kind of night people stay for. (Bond +20.)`, go: s2 => { const o = B.dub(s2, "cap:" + c.id, 1), k = c.captain; const x = s2.companies.find(y => y.id === c.id).captain; x.bond = Math.min(100, (x.bond || 0) + 20); return o; } } : null; },
    (s, z, a) => { const L = B.kids(s).filter(k => s.turn - k.born >= 20 && k.love < 95).sort((x, y) => x.love - y.love), k = L[0]; return k ? { t: `Bring ${k.name}, and tell the true story`, hint: `What ${first(a)} was really like. ${cap(he(k))}'s old enough.`, go: s2 => { const x = B.kids(s2).find(y => y.id === k.id); x.love = clamp(x.love + 15, 0, 100); x.resent = Math.max(0, (x.resent || 0) - 30); return `${k.name} listens to all of it, even the bad part. "So that's where I get it from," ${he(k)} says.`; } } : null; },
    (s, z, a) => ({ t: "Open the doors to anyone", hint: "Bakers, beggars, other people's grandmothers. They'd like to see who's been ruling them.", go: s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 6, 0, 100); s2.renown += 4; return `They bring candles. Someone leaves a loaf at ${first(a)}'s feet. Nobody can tell you why, but it happens every year after that.`; } })
  ]
};
const ancestor = (s, n) => { const L = s.dyn.rulers.slice(0, -1); return L.length ? L[(L.length - 1 - (n % L.length) + L.length) % L.length].name : "the old lord"; };
B.workScene = function (s, id) {
  const w = s.realm.hold[id] && s.realm.hold[id].work; if (!w || !POOL[w.k]) return [];
  const P = POOL[w.k], z = hash(id + w.k + w.seen + w.at), a = w.k === "tombs" ? ancestor(s, w.seen) : "", want = w.grand ? 4 : 3, out = [];
  for (let i = 0; i < P.length && out.length < want; i++) { const o = P[(w.seen + i) % P.length](s, z + i * 101, a); if (o) out.push(o); }
  return out;
};
// The court hears one case, and you are the judge. Three kinds, turning.
const MATTER = ["the water at a mill both of them claim", "a daughter promised twice", "a boundary stone that keeps moving in the night", "forty sheep, which are standing in your courtyard", "a dead uncle's will, in two versions"];
B.courtCase = function (s, id) {
  const w = s.realm.hold[id].work, z = hash(id + "case" + w.seen + w.at), L = calm(s), H = cold(s);
  for (let i = 0; i < 3; i++) { const k = ["lords", "widow", "houses"][(w.seen + i) % 3];
    if (k === "lords" && L.length >= 2) { const a = L[z % L.length], b = L[(z + 1 + (z >>> 5) % (L.length - 1)) % L.length]; if (a !== b) return { k, a, b, what: MATTER[z % MATTER.length] }; }
    if (k === "widow" && L.length) return { k, a: L[(z >>> 2) % L.length], who: named(s, z >>> 4), son: named(s, z >>> 6) };
    if (k === "houses" && H.length >= 2) return { k, a: H[z % H.length], b: H[(z + 1 + (z >>> 5) % (H.length - 1)) % H.length], what: ["a wreck on the wrong beach", "a bridge, and who may charge for it", "a hostage both say the other one lost"][z % 3] }; }
  return null;
};
const caseText = (s, c) => { if (!c) return "The benches are full and the docket is empty. Everyone goes home a little disappointed.";
  if (c.k === "lords") return `${LORD(s, c.a).name} and ${LORD(s, c.b).name} have come about ${c.what}. Both have witnesses. Both sets of witnesses have been drinking together. Whatever you say today will be the law here after you're dead.`;
  if (c.k === "widow") return `${c.who.sex === "f" ? `${c.who.name} walked` : `Old ${c.who.name} walked`} here for nine days. ${LORD(s, c.a).name}'s steward had ${c.who.sex === "f" ? "her husband" : "his brother"} beaten over a rabbit, and he died. The steward is here, and smiling. ${LORD(s, c.a).name} has sent a very polite letter.`;
  return `House ${HN(c.a)} and House ${HN(c.b)} would rather lose to you than to each other. It's about ${c.what}. Two great houses are standing in your hall, waiting for you to finish reading.`; };
const caseChoices = (s, c) => {
  if (!c) return [{ t: "Close the court", go: () => "" }];
  const ow = (s2, h, t) => { B.ledger(s2, { kind: "favour", house: h, desc: t }); };
  if (c.k === "lords") { const rule = (w, l) => s2 => { const W = LORD(s2, w), O = LORD(s2, l); lop(W, 18); W.held = Math.max(W.held || 0, s2.turn + 8); lop(O, -16); return `You find for ${W.name}. ${O.name} bows exactly as low as the law requires.`; }; return [
    { t: `Find for ${LORD(s, c.a).name}`, hint: `${first(LORD(s, c.a).name)} won't plot against you for two years. ${first(LORD(s, c.b).name)} will remember.`, go: rule(c.a, c.b) }, { t: `Find for ${LORD(s, c.b).name}`, hint: `${first(LORD(s, c.b).name)} won't plot against you for two years. ${first(LORD(s, c.a).name)} will remember.`, go: rule(c.b, c.a) },
    { t: "Make them swear brotherhood", hint: "Presence. If it takes, you've made two friends. If it doesn't, two enemies with something in common.", go: (s2, h) => { const a = LORD(s2, c.a), b = LORD(s2, c.b), ok = h.chance(s2, clamp(0.3 + s2.hero.stats.presence * 0.025, 0.2, 0.85)); for (const x of [a, b]) { lop(x, ok ? 12 : -9); if (ok) x.held = Math.max(x.held || 0, s2.turn + 8); } return ok ? `They cut their palms and glare at each other, and then ${first(a.name)} laughs. They leave by the same door.` : "They swear it. You've never heard the words said with so many teeth."; } }]; }
  if (c.k === "widow") { const l = LORD(s, c.a), room = roomFor(s); return [
    { t: "Hang the steward", hint: `The people will never forget it. Neither will ${l.name}.${room ? ` ${c.son.name}, the dead man's ${c.son.sex === "f" ? "daughter" : "son"}, is watching from the back with a borrowed spear.` : ""}`, go: s2 => { const x = LORD(s2, c.a); lop(x, -16); if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 7, 0, 100); s2.renown += 3; if (roomFor(s2)) recruit(s2, { ...c.son, bond: 80, skill: 4, sword: 1 }, hm(id0(s2))); chron(s2, `Hanged a lord's steward for a poor man's life.`, true); return `He stops smiling when they bring the rope. ${room ? `Afterwards ${c.son.name} asks where a person goes to join your men. (Among your likely officers.)` : "Nobody cheers. They take their hats off."}`; } },
    { t: `Make ${l.name} pay a blood price`, hint: "Fair, and nobody's happy. That's mostly what fair is.", go: s2 => { lop(LORD(s2, c.a), -4); if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 2, 0, 100); return `Forty gold and a cow, counted out in front of everyone. ${c.who.name} takes the cow.`; } },
    { t: "Dismiss it", hint: `${l.name} will owe you a quiet word of thanks. The people will hear.`, go: s2 => { const x = LORD(s2, c.a); lop(x, 10); x.held = Math.max(x.held || 0, s2.turn + 8); if (s2.pop) s2.pop.fav = clamp(s2.pop.fav - 7, 0, 100); return `${c.who.name} says nothing at all, and starts the nine days home.`; } }]; }
  const pick = (w, l) => s2 => { ow(s2, w, `${B.heroName(s2)} ruled for House ${HN(w)} when they had nobody else.`); op(s2, w, 8); op(s2, l, -14); news(s2, `House ${HN(w)} wins its case at ${B.heroName(s2)}'s court. House ${HN(l)} says the roof leaked.`); return `House ${HN(w)} owes you a favour, and everyone in the hall saw it happen. (In your ledger.)`; };
  return [{ t: `Find for House ${HN(c.a)}`, hint: `They'll owe you a favour. House ${HN(c.b)} won't forget.`, go: pick(c.a, c.b) }, { t: `Find for House ${HN(c.b)}`, hint: `They'll owe you a favour. House ${HN(c.a)} won't forget.`, go: pick(c.b, c.a) },
    { t: "Ask for a year to think", hint: "A year's truce with both of them, while they wait.", go: s2 => { for (const h of [c.a, c.b]) s2.realm.houses[h].truce = Math.max(s2.realm.houses[h].truce || 0, s2.turn + 4); return "They leave together, united for once, complaining about you."; } }];
};
const id0 = s => (s.evArg || [])[0];
const WK = s => { const r = s.realm && s.realm.hold[id0(s)]; return r && r.liege === "you" && !B.isFallen(s, id0(s)) ? r.work : null; };
const HL = s => { const r = s.realm && s.realm.hold[id0(s)]; return r && r.liege === "you" && r.hall && r.hall.custom; };
// Whatever is chosen, that visit is over
const wrap = (get, C2) => C2.map(c => ({ ...c, go: (s, h) => { const w = get(s), t = c.go(s, h); if (w) { w.seen = (w.seen || 0) + 1; w.last = s.turn; } return t; } }));

const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
ev({ id: "work_twist", valid: s => { const w = WK(s); return !!w && !w.done && !w.twist && B.direct(s).includes(id0(s)); }, title: s => `${WK(s).master.name} wants a word`,
  text: s => { const w = WK(s), m = w.master; return `${m.name}, ${m.quirk}, has drawn something on a plank. "We can build what you asked for," ${he(m)} says. "Or we can build this." It's half as big again, and it's the first time you've seen ${him(m)} smile. Your own steward has a plank too. His is cheaper.`; },
  choices: s => { const id = id0(s), c = B.workPart(s, id); return [
    { t: `Build the bigger one: ${fmt(c)} gold now`, hint: "One more payment. More people will come through that door, for as long as it stands.", req: s2 => s2.gold < c ? "Not enough gold." : null, go: s2 => { const w = WK(s2); s2.gold -= c; w.twist = w.grand = 1; return `${w.master.name} is already shouting for longer ropes.`; } },
    { t: "Build what we agreed", go: s2 => { WK(s2).twist = 1; return `${WK(s2).master.name} rubs the drawing out with a sleeve. Most of it.`; } },
    { t: "Take the steward's plank", hint: "One payment fewer. The master says it'll come down on someone.", go: s2 => { const w = WK(s2); w.twist = w.cheap = 1; w.paid++; return `${w.master.name} finishes the wall ${he(w.master)} is on, and doesn't sign it.`; } }]; } });
ev({ id: "work_done", valid: s => { const w = WK(s); return !!w && w.done && !w.opened; }, title: s => `${C.GREAT_WORKS[WK(s).k].name} stands`,
  text: s => { const w = WK(s); return `${C.GREAT_WORKS[w.k].up} ${w.finisher !== w.maker ? `${w.maker} never saw it. The masons have cut both names over the door, ${first(w.maker)}'s first.` : `${w.master.name} walks around it once, kicks a corner, and asks for ${his(w.master)} money.`} What do you want carved over the door?`; },
  choices: s => { const w = WK(s), open = (t, fx) => s2 => { const x = WK(s2); x.opened = 1; x.last = s2.turn - 2; fx(s2, x); return t; }; return [
    { t: w.finisher !== w.maker ? "Both names, and nothing else" : "My name", hint: "Renown, and stone lasts.", go: open("It'll be read by people who mispronounce it. That's how you know it lasted.", s2 => { s2.renown += 12; }) },
    { t: `${w.master.name}'s name`, hint: `${cap(he(w.master))} won't know what to say. The people will like it.${w.cheap ? ` And ${he(w.master)}'ll put right what your steward skimped.` : ""}`, go: open(`${w.master.name} looks at it for a long time. "You've spelled it right," ${he(w.master)} says, and has to go and check something on the roof.`, (s2, x) => { x.signed = 1; if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 4, 0, 100); delete x.cheap; }) },
    { t: "The names of everyone who carried a stone", hint: "It takes the mason a month. The people will remember who thought of that.", go: open("They come on the first day with their children, and stand where everyone else has to walk around them, looking for themselves.", s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 8, 0, 100); }) }]; } });
ev({ id: "work_open", valid: s => { const w = WK(s); return !!w && !!w.done && w.k !== "court" && B.workScene(s, id0(s)).length > 0; }, title: s => ({ fair: `Fair days at ${hm(id0(s))}`, harbour: `A foreign sail at ${hm(id0(s))}`, tombs: `The Day of Stones at ${hm(id0(s))}` })[WK(s).k],
  text: s => { const w = WK(s); return { fair: ["Smoke, music, a bear that might be a man in a bear. For ten days nobody in the realm outranks anybody, officially.", "It rains on the first day and nobody leaves. You can smell the onions from the walls.", "Somebody has built a tower out of cheese. There are guards on it."][w.seen % 3], harbour: ["She's been at sea for months. Half the crew kiss the quay, and the other half look back.", "Three masts and a flag nobody can place. The harbourmaster has put on his good coat.", "She comes in low and slow with her lamps covered. You're awake anyway."][w.seen % 3], tombs: `Once a year the doors stand open and the lamps are lit in front of every stone. This year it's ${ancestor(s, w.seen)}'s turn to have the flowers.` }[w.k] + " You've time for one thing properly."; },
  choices: s => wrap(WK, B.workScene(s, id0(s))).concat([{ t: "Just walk around", hint: "No business today.", go: s2 => { const w = WK(s2); w.seen++; w.last = s2.turn; return "Nobody asks you for anything for almost an hour."; } }]) });
ev({ id: "work_case", valid: s => { const w = WK(s); return !!w && !!w.done && w.k === "court" && !!B.courtCase(s, id0(s)); }, title: s => `Court at ${hm(id0(s))}`, text: s => caseText(s, B.courtCase(s, id0(s))),
  choices: s => wrap(WK, caseChoices(s, B.courtCase(s, id0(s)))).concat(WK(s).grand ? wrap(WK, [{ t: "Let the twelve decide", hint: "The bigger hall has room for a jury. Whatever they say, it wasn't you.", go: s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 3, 0, 100); return "Twelve bakers and farriers argue until the candles go. Both sides are furious, and neither can say at whom."; } }]) : []) });
ev({ id: "work_falls", valid: s => { const w = WK(s); return !!w && !!w.done && !!w.cheap; }, title: s => `Part of the ${C.GREAT_WORKS[WK(s).k].short} comes down`,
  text: s => { const w = WK(s); return `At night, thank the saints. ${w.master.name} always said it would. ${cap(he(w.master))} sends you a plank with nothing drawn on it.`; },
  choices: s => { const c = B.workPart(s, id0(s)); return [{ t: `Put it right: ${fmt(c)} gold`, hint: "Properly, this time.", req: s2 => s2.gold < c ? "Not enough gold." : null, go: s2 => { s2.gold -= c; delete WK(s2).cheap; return `${WK(s2).master.name} comes back at double wages, and is insufferable.`; } }, { t: "Prop it up", hint: "It won't open for two years, and it may happen again.", go: s2 => { WK(s2).last = s2.turn + (WK(s2).grand ? 5 : 4); return "Timber, rope and hope."; } }]; } });

ev({ id: "hall_door", valid: s => { const c = HL(s); return !!c && c.k === "door"; }, title: "Someone at the fire",
  text: s => { const c = HL(s), z = hash("door" + c.seen + c.date), p = named(s, z); return [`${p.name} has slept three nights by your hearth and mended every harness in the stable. ${cap(he(p))} has a soldier's back, and starts at loud noises.`, `A wet, well-spoken stranger called ${p.name} has eaten two suppers and asked no questions, which your steward finds suspicious.`, `The girl by the fire isn't a girl, she's nearly thirty. ${p.name} is with her, and they've plainly run away from somebody.`, `An old ${p.sex === "f" ? "woman" : "man"} called ${p.name} pays for a bowl of soup with a story, and stops halfway, watching your face.`][c.seen % 4]; },
  choices: s => { const c = HL(s), z = hash("door" + c.seen + c.date), p = named(s, z), k = c.seen % 4, stay = { t: "Let them be", hint: "That's what the door is for.", go: s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 2, 0, 100); return "In the morning there's a swept hearth and an empty bench."; } };
    const x = k === 0 && roomFor(s) ? { t: `Offer ${p.name} a place`, hint: "Whatever it was, it's over.", go: s2 => { recruit(s2, { ...p, bond: 60, skill: 5 + z % 4, sword: 2 }, "your own hearth"); return `${p.name} says yes before you've finished asking. (Among your likely officers.)`; } }
      : k === 1 ? { t: `Sit down across from ${p.name}`, hint: "Cunning. Find out whose stranger this is.", go: (s2, h) => { const H = cold(s2)[0]; if (H && h.chance(s2, clamp(0.35 + s2.hero.stats.cunning * 0.03, 0.3, 0.9))) { s2.realm.houses[H].dug = s2.turn; B.ledger(s2, { kind: "favour", house: H, desc: `You sent their spy home unharmed.` }); return `"House ${HN(H)}," ${he(p)} says at last, "and the soup is better here." You send ${him(p)} home with a full purse, and House ${HN(H)} owes you for it. (In your ledger.)`; } return "You talk about the price of wool until you both believe it."; } }
      : k === 2 ? { t: "Marry them in the morning", hint: "Someone powerful may mind. Your people will love it.", go: s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 6, 0, 100); const L = calm(s2); if (L.length) { const l = LORD(s2, L[z % L.length]); lop(l, -6); return `Your cook cries through all of it. In the afternoon ${l.name} writes to ask if you've seen ${his(l)} niece.`; } return "Your cook cries through all of it."; } }
      : { t: "Ask for the rest of the story", hint: "It isn't the kind of story you tell in company.", go: s2 => { const q = secret(s2, z); s2.renown += 4; return q ? `You send the others to bed. ${q.put(s2)} (In your ledger.)` : `It's a good one. You have it written down, and leave the ending off.`; } };
    return wrap(HL, [x, stay]); } });
ev({ id: "hall_table", valid: s => { const c = HL(s); return !!c && c.k === "table" && calm(s).length >= 3; }, title: "Two empty chairs",
  text: s => `The hall is laid and the lords are standing about pretending not to look at the high table. Two of them will sit beside you tonight. The rest will watch them eat.`,
  choices: s => { const c = HL(s), L = calm(s), z = hash("table" + c.seen + c.date), by = L.slice().sort((a, b) => LORD(s, a).op - LORD(s, b).op), n = id => LORD(s, id).name, seat = (a, b, t) => s2 => { for (const id of [a, b]) { lop(LORD(s2, id), 16); LORD(s2, id).held = Math.max(LORD(s2, id).held || 0, s2.turn + 4); } const rest = calm(s2).filter(id => id !== a && id !== b).sort((x, y) => LORD(s2, y).levy - LORD(s2, x).levy || LORD(s2, y).op - LORD(s2, x).op)[0]; if (rest) lop(LORD(s2, rest), -5); return `${t}${rest ? ` ${n(rest)} leaves before the pears.` : ""}`; };
    const quiet = [by[0], by[1]], loyal = [by[L.length - 1], by[0]], q = secret(s, z);
    return wrap(HL, [{ t: `${n(quiet[0])} and ${n(quiet[1])}`, hint: "The two who like you least. They'll have to be seen smiling.", go: seat(quiet[0], quiet[1], "They eat like men being painted. By the third cup it's nearly real.") },
      ...(L.length >= 3 && loyal[0] !== quiet[1] ? [{ t: `${n(loyal[0])} and ${n(loyal[1])}`, hint: "Your best friend, and your worst. One of them is there to work on the other.", go: seat(loyal[0], loyal[1], `${first(n(loyal[0]))} knows what's wanted, and never stops talking.`) }] : []),
      { t: "Two farmers from the lower fields", hint: q ? "The lords will hate it. Farmers know everything about lords." : "The lords will hate it. Everyone else will talk of nothing else.", go: s2 => { for (const id of calm(s2)) lop(LORD(s2, id), -3); if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 7, 0, 100); return `They're not shy for long. ${q ? q.put(s2) + " (In your ledger.)" : "One of them corrects your steward on the price of oats."}`; } }]); } });
const kin = (s, l, f) => `${l.name}'s ${l.born != null && B.ageNow(s, l.born) < 32 ? (f.sex === "f" ? "little sister" : "little brother") : "youngest"}`;
const benchKid = s => B.kids(s).filter(k => s.turn - k.born >= 16 && s.turn - k.born < 60).sort((a, b) => b.born - a.born)[0];
ev({ id: "hall_bench", valid: s => { const c = HL(s); return !!c && c.k === "bench" && calm(s).length > 0; }, title: "Ink on the bench",
  text: s => { const c = HL(s), L = calm(s), z = hash("bench" + c.seen + c.date), l = LORD(s, L[z % L.length]), k = benchKid(s), f = named(s, z >>> 3); return k ? `${k.name} and ${f.name}, ${kin(s, l, f)}, have been found on the chapel roof with a stolen ham. The tutor wants one of them beaten. Neither will say whose idea it was.` : `${f.name}, ${kin(s, l, f)}, has written something about you on the bench, in rather good verse. The tutor wants a beating. The verse scans.`; },
  choices: s => { const c = HL(s), L = calm(s), z = hash("bench" + c.seen + c.date), id = L[z % L.length], l = LORD(s, id), k = benchKid(s), f = named(s, z >>> 3);
    return wrap(HL, k ? [{ t: "Eat the ham with them", hint: `${k.name} and ${f.name} will be friends for life. One day that may matter more than anything you did.`, go: s2 => { const W = s2.works || (s2.works = { friends: [] }); W.friends.push({ kid: k.name, key: "l:" + id, who: f.name, fam: l.name }); if (W.friends.length > 12) W.friends.shift(); lop(LORD(s2, id), 6); const x = B.kids(s2).find(y => y.id === k.id); if (x) x.love = clamp(x.love + 6, 0, 100); return `It's a very good ham. ${f.name} tells you, seriously, that ${he(f)} will always look after ${k.name}. You write it down somewhere.`; } },
      { t: `Make ${k.name} own up`, hint: "An heir who can admit it is worth ten who can't.", go: s2 => { const x = B.kids(s2).find(y => y.id === k.id); if (x) { x.eduPts = (x.eduPts || 0) + 2; x.love = clamp(x.love - 3, 0, 100); } lop(LORD(s2, id), 8); return `It takes until dark. Then ${k.name} says it, clearly, in front of everybody, and doesn't look at you afterwards.`; } }]
      : [{ t: "Have the verse read out at supper", hint: `${l.name} will be terrified, then proud.`, go: s2 => { lop(LORD(s2, id), 15); s2.renown += 3; return `You laugh first, so everyone else is allowed to. ${l.name} starts breathing again.`; } }, { t: `Offer ${f.name} a clerk's desk`, hint: "Good verse is good for letters. Letters are good for finding things out.", go: s2 => { const q = secret(s2, z); lop(LORD(s2, id), 5); return q ? `In a month ${f.name} brings you something ${he(f)} wasn't supposed to file. ${q.put(s2)} (In your ledger.)` : `${f.name} has read all your letters by winter, and improved some.`; } }]); } });

/* ================= the season ================= */
const _rs = B.realmSeason;
B.realmSeason = function (s) {
  _rs.apply(this, arguments); if (!s.realm || s.title < 4 || s.dead) return;
  const due = !s.queue.some(q => /^(work_|hall_)/.test(q)); let sent = !due;
  for (const [id, w] of B.greatWorks(s)) {
    if (B.isFallen(s, id)) continue;
    if (!w.done) {
      if (w.hold || w.at === s.turn || !B.direct(s).includes(id)) continue; const c = B.workPart(s, id);
      if (s.gold < c + B.wages(s)) { if (!w.idle) say(s, `Work stops at ${hm(id)}: there's no gold to spare for it.`); w.idle = 1; continue; }
      s.gold -= c; w.paid++; w.idle = 0; say(s, `${C.GREAT_WORKS[w.k].name} at ${hm(id)}: ${Math.min(w.paid, C.WORK_PARTS)} of ${C.WORK_PARTS} paid (−${fmt(c)} gold).`);
      if (w.paid >= C.WORK_PARTS) { w.done = B.date(s); w.finisher = s.hero.name; w.last = s.turn; chron(s, `${C.GREAT_WORKS[w.k].name} was finished at ${hm(id)}${w.finisher !== w.maker ? `, begun by ${w.maker}` : ""}.`, true); news(s, `${C.GREAT_WORKS[w.k].name} stands finished at ${hm(id)}.`); s.queue.push("work_done:" + id); sent = true; }
      else if (w.paid === 3 && !w.twist) { s.queue.push("work_twist:" + id); sent = true; }
      continue;
    }
    if (!w.opened) { if (!sent) { s.queue.push("work_done:" + id); sent = true; } continue; }
    if (sent || s.turn - w.last < (w.grand ? 3 : 4) || !chance(s, 0.4)) continue;
    if (w.cheap && chance(s, 0.2)) { s.queue.push("work_falls:" + id); sent = true; continue; }
    s.queue.push((w.k === "court" ? "work_case:" : "work_open:") + id); sent = true;
  }
  for (const id of B.direct(s)) { const c = s.realm.hold[id].hall && s.realm.hold[id].hall.custom; if (!c || sent || s.turn - (c.last || 0) < 4 || !chance(s, 0.3)) continue; s.queue.push(`hall_${c.k}:${id}`); c.last = s.turn; sent = true; }
};
const _os = B.onSucceed;
B.onSucceed = function (s, lines) {
  if (_os) _os.apply(this, arguments); if (!s.realm) return;
  for (const [id, w] of B.greatWorks(s)) if (!w.done) lines.push(`${C.GREAT_WORKS[w.k].name} at ${hm(id)} stands unfinished, ${w.paid} of ${C.WORK_PARTS} paid. The masons are waiting to hear from you.`);
  const F = (s.works && s.works.friends || []).filter(f => f.kid === s.hero.name && !f.used); let n = 0;
  for (const f of F) { f.used = 1; const l = LORD(s, f.key.slice(2)), sur = n => String(n || "").split(" ").pop(); if (!l || (f.fam && sur(f.fam) !== sur(l.name))) continue;   // v5.2.1: another family's keep now
    l.op = Math.max(l.op, 80); l.held = Math.max(l.held || 0, s.turn + 20); if (!n++) lines.push(`${f.who} of ${hm(f.key.slice(2))} is there before anyone else. You shared a bench once, and a ham.`); }
};
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
