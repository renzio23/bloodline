/* v8.2.0 (Renzio's plan, part A1): the First. Soon after the pact, before you can bind anybody else by name, one ordinary person who died near where you
   started may be asked to get up. Three are offered, from your own part of the realm. They're nobody much: a squire, a ferryman, a gravekeeper. They can't
   fight for you, they take no room in the Hollow, and they've one small useful thing that they get better at over a lifetime. They turn up on the big days
   and say very little.
   Once for each person who ever made the pact. Nothing can take them except an heir who was never told, and you're warned about that first.
   A save from before this: you choose one of the named dead you already have, and he stays what he was; the Hollow just won't lose him again.
   s.first = { by (whose pact: their number, name and season), asked, k (which of the twelve) | own { dk | cr }, n, sx, r (region), at, y, for (who raised them),
   lv, seen { kind: ruler number }, sig, bak } */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, chron, say, cap, clamp, fmt } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const gen = s => s.dyn && s.dyn.rulers ? Math.max(0, s.dyn.rulers.length - 1) : 0, hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/* ================= the twelve ================= */
// g: the one useful thing (GIFT). life, temper: the Book's page. hi: the first thing they say. Lines for the days that matter: {n} the person it's about
C.FIRST = {
  squire: { r: "kess", n: "Wil Harrow", sx: "m", what: "a hanged squire", g: "sword", life: "Squire to a knight of the Kessmoor who took a purse off a priest and said the boy had done it. Wil was fifteen when they hanged him at Harrowgate. The knight came to watch.", temper: "Polishes things. Won't be told that he needn't.", hi: `"Is it morning?" he says. "I've not done the horses."`,
    wed: "Wil's cleaned everybody's boots, and gone.", lord: "Wil's found the armoury. He's quite happy.", crown: "Wil polished it. He'd like you to know that.", heir: o => `Wil Harrow is outside the door with a clean pair of boots. "They're ${o}'s," he says. "They might fit."`, bed: "Wil Harrow took the boots away to clean them, and didn't bring them back." },
  spear: { r: "kess", n: "Dag Thurlow", sx: "m", what: "an old border spearman", g: "hire", life: "Thirty-one years with a spear on the Kess, for five different lords, and never once promoted. He died of a cold, in a barn at Redford, the week after a war ended.", temper: "Counts who's here. Every night, out loud.", hi: `"Who's won?" he says. You tell him that it's been over for years. "That's not what I asked."`,
    wed: "Dag counted the guests. There's one too many.", lord: "Dag's walked the wall twice. He says it'll do.", crown: "Dag says that's six. You're the first he's met.", heir: o => `Dag Thurlow looks at you for some time. "That's seven," he says. "${o} was the only one who learned my name."`, bed: "Dag Thurlow stood at the end of the bed with his spear, and counted the breaths." },
  ferry: { r: "kess", n: "Nat Sedge", sx: "m", what: "a drowned ferryman", g: "food", life: "He ran the ferry below Redford for twenty years, and in the flood year he went back over for a man who was shouting. There wasn't a man. It was a gate, banging.", temper: "Leaves wet footprints, even in August.", hi: `"Did he get over?" he says. You don't know who. You say yes.`,
    wed: "There's a wet patch by the door. Nat stayed for the whole thing.", lord: "Nat's asked if there's a river. There's always a river.", crown: "Nat says you look like your own coin.", heir: o => `Nat Sedge is standing in a small puddle. "I'd have taken ${o} over," he says. "I'd have done it for nothing."`, bed: "Nat Sedge sat by the bed all night with his hands on his knees, the way he used to wait for the tide." },
  hunter: { r: "winter", n: "Arn Skell", sx: "m", what: "a frozen huntsman", g: "meat", life: "He went up into the Whitepines after one deer, in a hard week, because there were six at home. They found him in April, sitting against a tree, with the bow across his knees. The deer was next to him.", temper: "Doesn't like a fire. Sits with his back to it, to be polite.", hi: `"Did they get the meat?" he says. They did. Somebody remembered to write that down.`,
    wed: "Arn brought a deer. Nobody can think who sent it.", lord: "Arn says there's nothing to hunt in here. He's looked.", crown: "Arn asks who does the cooking now.", heir: o => `Arn Skell has brought something for the kitchen. "You'll have people to feed," he says. "${o} never remembered to eat."`, bed: "Arn Skell let the fire in the bedroom go out, about when it stopped mattering." },
  watch: { r: "winter", n: "Bede Cairn", sx: "m", what: "a forgotten watchman", g: "scout", life: "He was sent to a tower in the Teeth for one winter. The relief never came: there'd been a new captain, and a new book. He held it for six years by himself, and he's still in the old book as absent.", temper: "Looks north, whichever way he's facing.", hi: `"Are you the relief?" he says. You suppose you are.`,
    wed: "Bede watched the road, so that nobody else would have to.", lord: "Bede's picked the tower with the worst wind.", crown: "Bede asks if you'd write to somebody about the book.", heir: o => `Bede Cairn's still on the stair. "Nobody's told me to stop," he says. "${o} would have."`, bed: "Bede Cairn opened the window on the north side, and stood there until somebody noticed the cold." },
  guide: { r: "winter", n: "Sigga Fell", sx: "f", what: "a mountain guide", g: "wounds", life: "She took people over the Ice Steps for a silver each, and she'd never lost one. The last party cut the rope. There were four of them on it below her, and they were heavier.", temper: "Ties things to other things.", hi: `"How many got down?" she says. Four. She nods. "That's all right, then."`,
    wed: "Sigga checked the knot. She means the one on the tent.", lord: "Sigga's been up on the roof. There's a way down, if you need it.", crown: "Sigga says it's a long way up, and that you aren't to look yet.", heir: o => `Sigga Fell's waiting at the bottom of the stairs. "One at a time," she says. "I had hold of ${o}. I've got you now."`, bed: "Sigga Fell held on to one hand. She said afterwards that it's the letting go that you have to do slowly." },
  guard: { r: "sun", n: "Tavio Brand", sx: "m", what: "a murdered caravan guard", g: "jobs", life: "He guarded the salt wagons down to Amberfold for nine years. The clerk who paid him had sold the road to the robbers, and Tavio had worked it out, and he said so at supper.", temper: "Reads contracts to the end. Moves his lips.", hi: `"I'm owed for the Tuesday," he says.`,
    wed: "Tavio's read what you signed. He says it's fair.", lord: "Tavio's seen the accounts here. He'd like a word with somebody.", crown: "Tavio wonders who pays you.", heir: o => `Tavio Brand has a piece of paper. "${o} always paid on the day," he says. "I'd like it in writing that you will."`, bed: "Tavio Brand wrote down the hour, and signed it." },
  stable: { r: "sun", n: "Orsino Pell", sx: "m", what: "a disgraced stablemaster", g: "horse", life: "He kept the Hallorans' horses for half his life. One went lame before a race that a great deal of money was on, and he told the truth about it, and he wasn't believed. He died in somebody else's stable, mucking out.", temper: "The horses don't mind him. They mind everybody else dead.", hi: `"Which leg?" he says. "Did anybody ever look at which leg?"`,
    wed: "Somebody's plaited all the horses. They look very pleased about it.", lord: "Orsino's moved the stable door. It was on the wrong side.", crown: "Orsino says the grey, for today. He won't hear about the black.", heir: o => `Orsino Pell has saddled a horse that nobody asked for. "It was ${o}'s," he says. "It'll want to know that it's still somebody's."`, bed: "Orsino Pell went down and told the horses." },
  armour: { r: "sun", n: "Lorenz Vetch", sx: "m", what: "an armourer who died in debt", g: "gear", life: "He made the best plain mail in the Sunvale, and he sold it for less than it cost him, because he couldn't bear to see it made worse. He owed eleven people when he died. They all came to the funeral. It was a good turnout.", temper: "Picks at loose rivets while you're talking.", hi: `"What did they sell the tools for?" he says. You tell him. He has to sit down.`,
    wed: "Lorenz made the rings do. He wants to redo them.", lord: "Lorenz has found where the hinges were cheap.", crown: "Lorenz says it's a poor weld. Only he'd see it.", heir: o => `Lorenz Vetch is looking at your collar. "${o} took a wider one," he says. "Stand still."`, bed: "Lorenz Vetch mended the bed-latch. It had been catching for years." },
  poach: { r: "dusk", n: "Jem Teal", sx: "m", what: "a marsh poacher", g: "quiet", life: "He took eels and other people's ducks out of the Blackmire for thirty years, and nobody ever saw him do it. In the end he was drowned by mistake, by two bailiffs who were looking for somebody else.", temper: "You never hear him come in. He's sorry about that.", hi: `"Did they get him?" he says. "The one that they wanted?" They didn't. It cheers him up.`,
    wed: "There are nine ducks in the kitchen, and nobody's asking.", lord: "Jem's been in already. There are four ways that you don't know about.", crown: "Jem's poached from kings. He's never been asked in at the front.", heir: o => `Jem Teal's already in the room. He doesn't say for how long. "${o} knew the ways out," he says. "I'd better show you."`, bed: "Nobody saw Jem Teal in the bedroom, but the mud was fresh." },
  grave: { r: "dusk", n: "Hester Crake", sx: "f", what: "a condemned gravekeeper", g: "art", life: "She kept the burying ground at Blackpool. She put a plague-house family in among the good families, with a proper stone, because there was room, and they hanged her for a witch. She wasn't one. It would have been easier if she had been.", temper: "Straightens stones. Straightens chairs, if there aren't any stones.", hi: `"Whose is this?" she says, about the hole that she's sitting in. "It's badly cut."`,
    wed: "Hester did the flowers. She's used to doing them for the other thing.", lord: "Hester's found the old graves, behind the kitchens. She's been introducing herself.", crown: "Hester says she's buried two men who thought that they were king.", heir: o => `Hester Crake has earth on her sleeves. "It's a good one," she says. "It's deep. I put ${o} where it gets the morning."`, bed: "Hester Crake measured, when she thought nobody was looking. Then she just sat." },
  boat: { r: "dusk", n: "Moss Eeley", sx: "m", what: "a missing boatman", g: "coin", life: "He rowed things across the mere at night for people who didn't say what they were. One night he went out with a box and two passengers. The boat came back. It had been tied up properly, which he never did.", temper: "Never asks what's in it.", hi: `"I'll want paying before," he says, and looks at the water, and remembers. "I'll want paying before," he says again.`,
    wed: "There's a cask that nobody ordered. It's a very good one.", lord: "Moss has looked at the cellar. He says you could get a boat in here.", crown: "Moss wonders if there's still duty on brandy.", heir: o => `Moss Eeley has a purse for you. "It was for ${o}," he says. "It's all there. Well. It's mostly there."`, bed: "Moss Eeley left two coins on the table by the bed. He's never been known to do that." }
};
// what they're good for. v: how much, at each of the five levels. It's small on purpose: they're company
const pc = n => `${n}%`;
C.FIRST_GIFT = {
  sword: { t: "Spars with you when you train the sword", v: [5, 8, 11, 14, 18], say: n => `${pc(n)} more from sword training` },
  hire: { t: "Knows which recruits will still be there in the spring", v: [3, 5, 7, 9, 12], say: n => `foot and bows cost ${pc(n)} less to hire` },
  food: { t: "Knows who's got grain, and what it ought to cost", v: [4, 7, 10, 13, 16], say: n => `food costs ${pc(n)} less` },
  meat: { t: "Hunts at night, and leaves it by the door", v: [1, 3, 6, 10, 15], say: n => `${n} food a season` },
  scout: { t: "Goes and looks, when your scouts couldn't", v: [25, 35, 45, 55, 70], say: n => `a second try at scouting an enemy, ${pc(n)}` },
  wounds: { t: "Walks the field after, and finds the ones who aren't dead", v: [3, 5, 7, 9, 12], say: n => `${pc(n)} of your fallen come home` },
  jobs: { t: "Reads the contract before you sign it", v: [3, 5, 7, 9, 12], say: n => `contracts pay ${pc(n)} more` },
  horse: { t: "Knows a horse", v: [6, 9, 12, 15, 20], say: n => `cavalry costs ${pc(n)} less to hire` },
  gear: { t: "Goes over the mail before you buy it", v: [4, 6, 8, 11, 15], say: n => `gear for your men costs ${pc(n)} less` },
  quiet: { t: "Knows how not to be seen, and tidies up", v: [1, 2, 3, 4, 5], say: n => `suspicion fades faster: ${n} more a year` },
  art: { t: "Knows the dead by name, and introduces you", v: [5, 8, 11, 14, 18], say: n => `${pc(n)} more from training the dark arts` },
  coin: { t: "Still takes things across the water, now and then", v: [1, 2, 5, 10, 18], say: n => `${n} gold a season` }
};
const LV = [0, 16, 48, 100, 180], WORD = ["New to it", "Getting the way of it", "Good at it", "Very good at it", "Nobody living is better"];
const OWNG = { "death knight": ["sword", "hire", "horse", "gear"], revenant: ["scout", "jobs", "hire", "wounds"], wight: ["art", "scout", "quiet"], "fallen legend": ["sword", "wounds", "jobs", "horse"] };   // a servant you already had
const ownGift = (kind, n) => { const L = OWNG[kind] || OWNG.wight; return L[hash(n) % L.length]; };

/* ================= who it is ================= */
const PEOPLE = ["death knight", "revenant", "fallen legend", "wight"];
const find = (s, o) => { if (!o || !s.hollow) return null; const H = s.hollow; if (o.own.dk) { const i = (H.dkNames || []).indexOf(o.own.dk); return i < 0 ? null : { dk: i }; } const c = (H.creatures || []).find(c => c.name === o.own.cr); return c ? { c } : null; };
B.theFirst = s => { const o = s && s.first; return s && s.origin && o && (o.k || o.own) ? o : null; };
B.isFirst = (s, name) => { const o = B.theFirst(s); return !!o && (o.n === name || !!(o.own && (o.own.dk || o.own.cr) === name)); };
B.firstLevel = (s, o) => { const n = s.turn - (o || B.theFirst(s)).at; let l = 0; for (let i = 0; i < LV.length; i++) if (n >= LV[i]) l = i; return l; };
B.firstGift = s => { const o = B.theFirst(s); if (!o) return null; const id = o.k ? C.FIRST[o.k].g : ownGift(o.kind, o.own.dk || o.own.cr), G = C.FIRST_GIFT[id], l = B.firstLevel(s, o); return { id, n: G.v[l], l, t: G.t, say: G.say(G.v[l]), word: WORD[l], next: LV[l + 1] != null ? LV[l + 1] - (s.turn - o.at) : 0 }; };
const gift = (s, id) => { const g = s && s.first && B.firstGift(s); return g && g.id === id ? g.n : 0; };
B.firstGiven = o => { const n = String(o.n).replace(/^(Ser|Dame|Lord|Lady|The) /, ""); return B.given ? B.given(o.n).replace(/^The /, "the ") : n.split(" ")[0]; };
const pro = o => o.sx === "f" ? { he: "she", him: "her", his: "her", He: "She" } : { he: "he", him: "him", his: "his", He: "He" };

// the Book, Find, and everybody who asks "which of your dead have names" sees them too
const _db = B.dbUniques; B.dbUniques = s => { const L = _db(s), o = B.theFirst(s); if (!o) return L; if (o.k) return [{ k: "first:" + o.n, name: o.n, kind: "the First", first: 1, f: o }].concat(L); for (const u of L) if (o.own.dk ? u.k === "dk:" + o.own.dk : u.c && u.c.name === o.own.cr) { u.first = 1; break; } return L; };
const _dl = B.dbLife; B.dbLife = (s, u) => { if (!u.f) return _dl(s, u); const c = C.FIRST[u.f.k], g = B.firstGift(s); return { life: c.life, temper: c.temper, want: g ? `${g.t}: ${g.say}.` : "" }; };

const _kd = B.kinOfDead; if (_kd) B.kinOfDead = (s, u) => u && (u.first || B.isFirst(s, u.name)) ? [] : _kd(s, u);   // nobody's coming to ask for this one back

/* ================= asking ================= */
const by = s => s.originBy && s.originBy.at != null ? `${s.originBy.i}|${s.originBy.n}|${s.originBy.at}` : s.originBy ? `${s.originBy.i}|${s.originBy.n}` : "old";
B.firstOpen = s => !!(s.origin && s.hollow && !s.dead && !B.theFirst(s));
B.firstThree = s => Object.keys(C.FIRST).filter(k => C.FIRST[k].r === (s.start || "kess"));
// whoever you already had: only people, and only those who are still here
B.firstOwn = s => _db(s).filter(u => PEOPLE.includes(u.kind) && !(s.shade && s.shade.door && s.shade.door.name === u.name)).sort((a, b) => { const D = s.hollow.dbook && s.hollow.dbook.pages || [], n = u => ((D.find(p => p.k === u.k && !p.end) || {}).deeds || []).length; return n(b) - n(a); });
const mode = s => { const o = s.first || (s.first = { by: by(s) }); if (!o.how) o.how = B.firstOwn(s).length ? "own" : "three"; return o.how; };
B.firstRaise = function (s, k) {
  const c = C.FIRST[k]; if (!c || !B.firstOpen(s) || !B.firstThree(s).includes(k)) return "";
  s.first = { by: by(s), k, n: c.n, sx: c.sx, r: c.r, at: s.turn, y: s.year, d: B.date(s), for: s.hero.name, lv: 0, seen: {}, sig: sig(s) }; chron(s, `Raised ${c.n}, ${c.what}. The first of them with a name.`, true); if (B.dbSync) B.dbSync(s);
  const g = B.firstGift(s); return `${c.n}. ${c.life}\n\nIt takes most of the night, and you do it badly. ${c.sx === "f" ? "She" : "He"} sits up all at once, like somebody late for work. ${c.hi}\n\n${g.t}: ${g.say}, and more with the years.`;
};
B.firstChoose = function (s, key) {
  if (!B.firstOpen(s)) return ""; const u = _db(s).find(u => u.k === key && PEOPLE.includes(u.kind)); if (!u) return "";
  const own = u.kind === "death knight" ? { dk: s.hollow.dkNames[u.dk] } : { cr: u.c.name }, sx = u.c && u.c.sex ? u.c.sex : /^(Dame|Lady|Queen) /.test(u.name) ? "f" : "m", p = (s.hollow.dbook && s.hollow.dbook.pages || []).find(p => p.k === u.k && !p.end);
  s.first = { by: by(s), own, kind: u.kind, n: u.name.replace(/ \(the \w+\)$/, ""), sx, r: s.start, at: s.turn, y: s.year, d: p && p.rz || null, for: null, lv: 0, seen: {}, sig: sig(s) }; keep(s);
  chron(s, `Of all the dead in the Hollow, chose ${s.first.n} to keep close.`, true); const g = B.firstGift(s), q = pro(s.first);
  return `You tell ${B.firstGiven(s.first)} that ${q.he}'s to come up when ${q.he} likes, and not only when there's a battle on. ${q.He} thinks about it. "Is there something wrong?" ${q.he} says. You say no. That's what makes it strange.\n\nThe Hollow won't lose ${q.him} now, whatever ${q.he} falls in. ${g.t}: ${g.say}.`;
};
ev({ id: "fi_offer", wait: 1, valid: s => B.firstOpen(s), title: "Somebody with a name",
  text: s => mode(s) === "own" ? "You've never had to choose between them.\n\nBut there's one you'd miss. Tell that one to come up and sit with you. The Hollow won't lose them after that, whatever happens. The others won't mind." : `${B.artRank(s) < 2 ? "You can't raise a knight. You've tried, and it was only bones.\n\nThere are three graves near here, though, that you keep walking past." : `You've raised all sorts, since. You never went back for the first ones.\n\nThere are three graves near ${B.home(s).town} that you used to walk past every day.`} They were nobody much. One of them might get up, if you asked by name. Whoever it is gets better at things, with the years.\n\nJust one. ${({ witch: "Morwen says that you only ever get one like that, and she won't say who hers was.", book: "There's a note in the margin of the book: the first is given. After that, you pay.", ring: "The ring's warm at all three.", pact: `"The first is a gift," says the voice in the dark. It doesn't often use that word.` })[s.origin] || ""}`,
  choices: s => {
    const later = { t: "Not yet", hint: "You can ask later, from the Hollow.", go: s2 => { s2.first = s2.first || { by: by(s2) }; return "You leave them where they are. They're good at that."; } };
    if (mode(s) === "own") { const L = B.firstOwn(s); return L.slice(0, 5).map(u => ({ t: u.name, hint: (G => `${cap(G.say(G.v[0]))}.`)(C.FIRST_GIFT[ownGift(u.kind, u.kind === "death knight" ? s.hollow.dkNames[u.dk] : u.c.name)]), go: s2 => B.firstChoose(s2, u.k) || "Gone already." })).concat({ ...later, hint: L.length > 5 ? `Or pick any of the ${L.length}, later, from the Hollow.` : later.hint }); }
    return B.firstThree(s).map(k => { const c = C.FIRST[k], G = C.FIRST_GIFT[c.g]; return { t: `${c.n}, ${c.what}`, hint: `${cap(G.say(G.v[0]))}.`, go: s2 => B.firstRaise(s2, k) || "The grave's quiet." }; }).concat(later); } });

B.firstAsk = s => { if (s.pending || s.dead || s.flow && s.flow !== "act") return "Not now."; if (!B.firstOpen(s)) return "You've had yours."; X.openEvent(s, "fi_offer"); return ""; };

/* ================= never lost ================= */
// only for a servant you already had, who still fights: what he was is remembered, and if a battle, a full Hollow or the Gloam takes him, he walks home
function keep(s) {
  const o = B.theFirst(s); if (!o || !o.own) return; const H = s.hollow, at = find(s, o), nm = o.own.dk || o.own.cr; let slept = 0;
  if (H.asleep && Array.isArray(H.asleep)) { const i = H.asleep.findIndex(w => (w.name || (w.c && w.c.name) || w) === nm); if (i >= 0) { H.asleep.splice(i, 1); slept = 1; if (!H.asleep.length) delete H.asleep; } }
  if (at) { o.bak = at.c ? { c: JSON.parse(JSON.stringify(at.c)) } : { xp: (H.dkXp || [])[at.dk] || 0, m: H.marshal === nm ? 1 : 0 }; return; }
  if (!o.bak) return; if (o.bak.c) H.creatures.push(JSON.parse(JSON.stringify(o.bak.c))); else { H.dkNames.push(o.own.dk); (H.dkXp = H.dkXp || []).push(o.bak.xp); H.deathknight = Math.max((H.deathknight || 0) + 1, H.dkNames.length); if (o.bak.m && !H.marshal) H.marshal = nm; }
  const p = H.dbook && H.dbook.pages.slice().reverse().find(p => p.name === nm && p.end); if (p && !H.dbook.pages.some(q => q.name === nm && !q.end)) p.end = null;
  if (!s.dead && !slept && s.turn - (o.lost || -99) > 7) say(s, `${o.n} didn't come back with the rest. Then, about a week after, ${pro(o).he} did, on foot.`); o.lost = s.turn;
}
B.firstKeep = keep;
for (const fn of ["battleContinue", "act", "choose"]) { const f = B[fn]; B[fn] = function (s) { const r = f.apply(this, arguments); if (s && s.first && s.first.own) keep(s); return r; }; }

/* ================= the days that matter ================= */
// a line under the picture of the day (moments.js). Where there was no picture, it's in the season's report; either way the Chronicle has that they were there
const sig = s => ({ w: s.intr && s.intr.spouse ? s.intr.spouse.name : "", t: s.title || 0 }), n0 = s => s.first && s.first.seen && s.first.seen;
const OWN = { wed: n => `${n} stood at the back, in the dark, in a clean cloak.`, lord: n => `${n} has walked round it once. "Yours?" Yours.`, crown: n => `${n} bowed. It was the only one that you noticed.` };
B.firstLine = (s, k) => { const o = B.theFirst(s); if (!o || !OWN[k]) return ""; return o.k ? C.FIRST[o.k][k] : OWN[k](B.firstGiven(o)); };
const _mt = B.momentText; if (_mt) B.momentText = (s, m) => { const r = _mt(s, m), l = r && B.firstLine(s, m.k); return l ? { ...r, x: `${r.x} ${l}` } : r; };
const DAY = { wed: s => `Was married to ${s.intr.spouse.name}.`, lord: () => "Became a lord.", crown: s => `Was crowned.` };
function days(s) {
  const o = B.theFirst(s); if (!o) return; const a = o.sig || sig(s), b = sig(s), g = gen(s), hit = []; o.sig = b; o.seen = o.seen || {};
  if (b.w && b.w !== a.w) hit.push("wed"); if (a.t < 4 && b.t >= 4) hit.push("lord"); if (a.t < 6 && b.t >= 6) hit.push("crown");
  for (const k of hit) { const key = k + g; if (o.seen[key] && k !== "wed") continue; o.seen[key] = s.turn; if (!(B.momentSeen && B.momentSeen(s, k))) say(s, B.firstLine(s, k)); chron(s, `${o.n} was there ${k === "wed" ? `when ${s.hero.name} married ${b.w}` : k === "lord" ? `the day that ${s.hero.name} got a keep` : `when ${s.hero.name} was crowned`}.`); }
  const l = B.firstLevel(s, o); if (l > (o.lv || 0)) { o.lv = l; const G = B.firstGift(s); say(s, `${B.firstGiven(o)}'s got better at it. ${cap(G.say)}.`); }
}

/* ================= an heir who was never told ================= */
const next = s => { const k = B.lawHeir && B.lawHeir(s); return k && k.alive !== 0 && k.alive !== false && !B.artPasses(s, k) && !(k.knows || k.edu === "arts") ? k : null; };
B.firstRisk = s => { const o = B.theFirst(s); if (!o || s.hero.lich) return null; const k = next(s); return k ? { k, o } : null; };
ev({ id: "fi_after", wait: 1, valid: s => { const r = B.firstRisk(s); return !!r && String(r.k.id) === String((s.evArg || [])[0]); }, title: s => `${B.firstGiven(B.theFirst(s))} asks about after`,
  text: s => { const { k, o } = B.firstRisk(s), p = pro(o), K = B.isSib && B.isSib(s, k) ? k.sex === "f" ? "your sister" : "your brother" : k.sex === "f" ? "your girl" : "your boy"; return `${B.firstGiven(o)} has something to ask, and has been standing there since before you came in.\n\n"${cap(K)}," ${p.he} says. "${k.name.split(" ")[0]}. When it's ${k.sex === "f" ? "her" : "his"} house." ${p.He} looks at ${p.his} hands. "Only, nobody's said. So nobody'd know to ask for me. I'm not saying anything by it. I'd just like to put things away properly, if I'm going."`; },
  choices: s => { const { k, o } = B.firstRisk(s), f = k.name.split(" ")[0], p = pro(o), her = k.sex === "f"; return [
    { t: `Tell ${f} tonight`, hint: `${f} will know the secret. Everybody in the Hollow stays when it's ${her ? "her" : "his"} house.`, go: s2 => { k.knows = 1; k.love = clamp((k.love || 50) + 4, 0, 100); chron(s2, `Told ${k.name} the secret, and who ${o.n} was.`, true); return `You do it badly. You start with the Hollow, and that's the wrong end. In the end ${B.firstGiven(o)} just comes in, and says ${p.his} name, and puts out ${p.his} hand.\n\n${f} looks at the hand for a while, and shakes it. "It's cold," says ${f}. "It's a cold night," says ${B.firstGiven(o)}, and that seems to do.`; } },
    { t: "Not yet", hint: `If you die first, ${B.firstGiven(o)} and all your dead go for good. You can tell ${f} any time, from Family.`, go: () => `"No," says ${B.firstGiven(o)}. "There's time." ${p.He} means it kindly. ${p.He}'s the only person you know who'd have some idea.` }]; } });
function warn(s) {
  const r = B.firstRisk(s), o = B.theFirst(s); if (!r || s.queue.some(q => /^fi_/.test(q))) return; const w = o.warn || (o.warn = {}); if (w[r.k.id]) return;
  if (B.kidAge && !(B.isSib && B.isSib(s, r.k)) && B.kidAge(s, r.k) < 12) return; if (s.hero.age < 34) return; if (B.doorFree && !B.doorFree(s)) return; w[r.k.id] = s.turn; if (B.doorTake) B.doorTake(s); s.queue.push("fi_after:" + r.k.id);
}

const _os = B.onSucceed; B.onSucceed = function (s, lines) {
  if (_os) _os.apply(this, arguments); const o = s.first; if (!o) return;
  if (!s.origin) { if (o.k || o.own) { const n = o.n; if (Array.isArray(lines)) lines.push(`${n} went with the rest. ${o.k ? "There's a drawer that nobody can explain, with everything in it put away." : "Nobody in the house knows that there was anybody to go."}`); if (o.k && s.hollow && s.hollow.dbook) for (const p of s.hollow.dbook.pages) if (p.k === "first:" + n && !p.end) p.end = { d: B.date(s), t: "Gone, when nobody was left who knew to ask." }; } delete s.first; return; }
  if (!(o.k || o.own)) return; const R = s.dyn && s.dyn.rulers || [], L0 = R[R.length - 1], old = (L0 && L0.name !== s.hero.name ? L0 : R[R.length - 2] || {}).name || "", f = String(old).split(" ")[0], down = Array.isArray(lines) && /steps down/.test(lines[0]);
  keep(s); o.sig = sig(s); if (!Array.isArray(lines) || !f) return;
  if (o.k) { if (!down) lines.push(C.FIRST[o.k].bed); lines.push(C.FIRST[o.k].heir(f)); if (!down) chron(s, `${o.n} was in the room when ${old} died.`); }
  else { lines.push(`${o.n} is still on the stair. ${pro(o).He} looks at you, and moves over, to make room.`); }
};

/* ================= the one useful thing ================= */
const wrapAct = (id, key, fld, f) => { const a = X.ACT[id]; X.ACT[id] = function (s) { const b = s.hero[fld] || 0; const r = a.apply(this, arguments); const n = gift(s, key), d = (s.hero[fld] || 0) - b; if (n && d > 0) { const x = Math.max(1, Math.round(d * n / 100)); f(s, x); } return r; }; };
const extra = (s, k, x, t) => { const m = s._mult, g = X.gain(s, { [k]: x }); s._mult = m; say(s, `${t} ${g}.`); };
wrapAct("train_sword", "sword", "sword", (s, x) => extra(s, "sword", x, `Afterwards, ${B.firstGiven(B.theFirst(s))} had you do the last part again.`));
wrapAct("train_art", "art", "necro", (s, x) => extra(s, "necro", x, `${B.firstGiven(B.theFirst(s))} knew most of them by name.`));
const _sh = B.srcHire; B.srcHire = (s, type) => (_sh ? _sh(s, type) : 1) * (type === "cavalry" ? 1 - gift(s, "horse") / 100 : 1 - gift(s, "hire") / 100);
const _fp = B.foodPrice; B.foodPrice = s => _fp(s) * (1 - gift(s, "food") / 100);
const _gc = B.gearCost; B.gearCost = (c, tier, s) => { const n = _gc(c, tier, s), g = s ? gift(s, "gear") : 0; return g ? Math.ceil(n * (1 - g / 100)) : n; };
const _bs = B.battleSetup; B.battleSetup = function (s, cmd) { const b = s.pending, was = b && b.scouted, r = _bs.apply(this, arguments), n = gift(s, "scout"); if (cmd === "scout" && b && !was && b.scouted && !b.known && n && X.chance(s, n / 100)) { b.known = 1; b.log.push(`${B.firstGiven(B.theFirst(s))} went and looked, after dark. You know what they've got, and how they'll stand.`); } return r; };
const _ob = B.onBattleEnd; B.onBattleEnd = function (s, b) {
  const r = _ob ? _ob.apply(this, arguments) : undefined, n = gift(s, "wounds"); if (!n || !b || b.result === "declined" || b.hollowHost || !b.you) return r;
  let back = 0; for (const u of b.you.units) { if (u.ally || u.hero) continue; const co = s.companies.find(c => c.id === u.co), lost = Math.max(0, (u.m0 || 0) - u.men), k = Math.round(lost * n / 100); if (co && k > 0) { co.men += k; back += k; } }
  if (back) say(s, `${B.firstGiven(B.theFirst(s))} walked the field afterwards. ${back === 1 ? "One man wasn't" : `${fmt(back)} men weren't`} as dead as people thought.`); return r;
};
B.firstPay = (s, pay) => { const n = gift(s, "jobs"); return n && pay > 0 ? Math.max(1, Math.round(pay * n / 100)) : 0; };
{ const _jd = B.jobDone; B.jobDone = function (s, c, won) { const r = _jd ? _jd.apply(this, arguments) : undefined, x = won && c ? B.firstPay(s, c.pay) : 0; if (x) { s.gold += x; say(s, `${B.firstGiven(B.theFirst(s))} had read the contract. There was another ${fmt(x)} gold in it.`); } return r; }; }

/* ================= every season ================= */
const _rs = B.realmSeason; B.realmSeason = function (s) {
  const r = _rs ? _rs.apply(this, arguments) : undefined; if (!s.origin || s.dead) return r; if (!B.theFirst(s) && !(s.first && s.first.asked)) {   // new: the season after the pact. An old save: when there's a quiet moment
    const o = s.first || (s.first = { by: by(s), since: s.turn }), at = s.originBy && s.originBy.at, w = s.turn - (o.since || s.turn); if (at != null ? s.turn > at && (!s.queue.length || w > 2) : s.queue.length < 3 && (w > 5 || !B.doorFree || B.doorFree(s))) { o.asked = s.turn; if (B.doorTake) B.doorTake(s); s.queue.push("fi_offer"); } return r; }
  keep(s); if (!B.theFirst(s)) return r; days(s); warn(s);
  const f = gift(s, "meat"), c = gift(s, "coin"), q = gift(s, "quiet"); if (f) s.food += f; if (c) s.gold += c; if (q && s.suspicion > 0 && !(s.crown && s.crown.revealed)) s.suspicion = clamp(s.suspicion - (Math.floor(q * (s.turn + 1) / 4) - Math.floor(q * s.turn / 4)), 0, 100); return r;
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
