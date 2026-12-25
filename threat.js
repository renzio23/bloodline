/* Bloodline v2.5.1 (Bloodline 2.0, phase 6): the threat ladder, and death only after a warning (Renzio's pick).
   Each kind of chapter has one threat that should scare you when it shows up, and that you visibly outgrow:
   the climb: Black Corran, the bandit king; your lands: a great house's champion; the crown: the Witchfinder-General
   (or, for a clean house, a pretender's champion); the tide: the Grey Marshal of the tide; the reign: the Herald of the
   King Beneath (once you know of him; stronger as the door opens; if you swore to open it, the Church's champion
   comes instead). It arrives a season into the chapter with your strength against theirs, presses you every two
   years you leave it be, and you face it when you choose: a warning card first (the odds, and that this can kill
   you), then fight, pay it off for three years, or wait. Beat it and it's gone for the dynasty; if your strength a
   year ago was well under theirs, the game says so.
   Death with a warning: an ordinary fight lost can no longer kill you (a second wound instead). Only fights you were
   warned about can (the threats), and you can still flee or yield in them.
   State: s.thr = { cur: { k, id, n (chapter), at, left, nx } | null, beaten: [ids], won: [{ id, at, you, them }], met: [ids introduced] }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { chance, clamp, fmt, cap } = X;
root.BLTH = 1;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const GS = [1, 2, 5, 14, 25, 70, 180];
const g = (s, n) => Math.max(1, Math.round(n * GS[Math.max(0, Math.min(6, s.title))]));

// the rungs: a foe each (registered in C.FOES so fights and saves know them)
C.THREATS = {
  corran: { kind: "climb", name: "Black Corran", who: "the bandit king of the roads", foe: { hp: 70, atk: 11, def: 3, deceit: 0.2, boss: 1 },
    intro: "Every road out of {region} pays Black Corran now, and he's heard your name. He sends a message: a dead crow on your tent pole.",
    press: s => { const n = Math.round(s.gold * 0.06); s.gold -= n; return `Black Corran's men robbed your pay wagon: ${fmt(n)} gold gone.`; } },
  ironglove: { kind: "land", name: "Ser Malric Dunhallow", who: "the Iron Glove, sworn sword of a house that wants your land", foe: { hp: 100, atk: 14, def: 4, deceit: 0.2, boss: 1 },
    intro: "A great house has never accepted your lordship. Its sworn sword, Ser Malric Dunhallow, the Iron Glove, rides your borders with forty men and burns what he likes.",
    press: s => { const id = (BL.sworn ? BL.sworn(s) : [])[0], L = id && s.realm.hold[id].lord; if (L) L.op = clamp(L.op - 6, 0, 100); return `The Iron Glove burned a village under your banner. ${L ? `${L.name} wonders why you let him.` : "Your people wonder why you let him."}`; } },
  wfgeneral: { kind: "crown", name: "Witchfinder-General Odo Vesk", who: "the hand of the Grey Candle, who has burned three lords", foe: { hp: 120, atk: 15, def: 4, deceit: 0.25, holy: 1, boss: 1 }, dark: 1,
    intro: "The Order sends its General to court: Odo Vesk, who has burned three lords and kneels to no one. He doesn't accuse you. He watches you, and smiles.",
    press: s => { s.suspicion = clamp((s.suspicion || 0) + 5, 0, 100); return "Witchfinder-General Vesk preached against you in the cathedral. Suspicion +5."; } },
  fist: { kind: "crown", name: "Hollin the Fist", who: "the pretender's champion, who has never lost in the lists", foe: { hp: 120, atk: 15, def: 4, deceit: 0.2, boss: 1 }, clean: 1,
    intro: "A pretender claims your crown, and his champion, Hollin the Fist, has never lost a fight in the lists or out of them. He challenges you in front of the court.",
    press: s => { const n = Math.round((s.renown || 0) * 0.03); s.renown -= n; return `Hollin the Fist calls you a coward in every tavern in Kingsreach. Renown −${n}.`; } },
  marshal: { kind: "tide", name: "the Grey Marshal", who: "the tide's general, a knight dead three hundred years", foe: { hp: 150, atk: 18, def: 5, deceit: 0.25, undead: 1, boss: 1 },
    intro: "Something leads the tide now. Scouts who came back describe a knight in grey mail, dead three hundred years, who sends the grey where your lines are thinnest.",
    press: s => { const c = (s.companies || []).filter(x => x.men > 0).sort((a, b) => b.men - a.men)[0]; if (!c) return "The Grey Marshal took a village. No one was left to tell it."; const n = Math.max(1, Math.round(c.men * 0.04)); c.men -= n; return `The Grey Marshal fell on your outposts: ${fmt(n)} of ${c.name || "your men"} lost.`; } },
  herald: { kind: "reign", name: "the Herald of the King Beneath", who: "his voice in the world, taller than a man and made of the dark between stars", foe: { hp: 190, atk: 21, def: 6, deceit: 0.3, undead: 1, boss: 1 }, arc: 1,
    intro: "On a night with no moon, something stands in your hall that wasn't there when the candles were lit. \"My lord sends his regards,\" says the Herald of the King Beneath. \"He would like you to stop resisting.\"",
    press: s => { if (s.arc) s.arc.door = Math.min(100, (s.arc.door || 0) + 3); return "The Herald walked your crypts last night. The door below is a little wider. (+3)"; } },
  crusade: { kind: "reign", name: "Ser Aldane the White", who: "the Church's champion, sent to end what you swore to open", foe: { hp: 170, atk: 19, def: 6, deceit: 0.2, holy: 1, boss: 1 }, open: 1,
    intro: "The Hierarch has heard what you swore to the King Beneath. His champion, Ser Aldane the White, rides to Kingsreach with a thousand pilgrims behind him.",
    press: s => { if (s.pop) s.pop.fav = clamp(s.pop.fav - 4, 0, 100); return "Ser Aldane's pilgrims preach in your towns. The people's favour −4."; } },
  claimant: { kind: "reign", name: "Uthred the Claimant", who: "the last of the old blood, and the best sword alive", foe: { hp: 170, atk: 19, def: 6, deceit: 0.25, boss: 1 }, plain: 1,
    intro: "The last of the old royal blood has come out of exile: Uthred, the best sword alive, and every lord you've ever slighted is listening to him.",
    press: s => { const id = (BL.sworn ? BL.sworn(s) : [])[0], L = id && s.realm.hold[id].lord; if (L) L.op = clamp(L.op - 5, 0, 100); return `Uthred the Claimant feasted with ${L ? L.name : "your lords"}.`; } }
};
for (const id in C.THREATS) { const T = C.THREATS[id]; C.FOES["thr_" + id] = Object.assign({ name: T.name }, T.foe); }
const TH = s => s.thr || (s.thr = { cur: null, beaten: [], won: [] });
// which rung this chapter brings
function rungFor(s, kind) {
  const ok = id => !TH(s).beaten.includes(id);
  if (kind === "climb") return ok("corran") ? "corran" : null;
  if (kind === "land") return ok("ironglove") ? "ironglove" : null;
  if (kind === "crown") { const id = s.origin ? "wfgeneral" : "fist"; return ok(id) ? id : null; }
  if (kind === "tide") return ok("marshal") ? "marshal" : null;
  if (kind === "reign") { const A = s.arc; const id = A && A.b >= 3 ? (A.side === "open" ? "crusade" : "herald") : "claimant"; return ok(id) ? id : null; }
  return null;
}
// how strong they are: the herald grows with the door
BL.threatScale = (s, id) => id === "herald" && s.arc ? 1 + clamp(s.arc.door || 0, 0, 100) / 200 : 1;
BL.threatFoe = (s, id) => BL.foeFrom(s, "thr_" + id, BL.threatScale(s, id));
// their strength on your scale (calibrated with tools/threatsim.js: equal numbers ≈ an even fight)
C.THR_K = [47, 55, 0.7];   // a foe whose √(blows × health) × 2 is 55 is an even fight for a hero of strength 47; bigger foes count for less than their size (they're slower to kill than to fear)
BL.foeStrength = (s, foe) => { const raw = Math.sqrt(Math.max(1, foe.atk) * Math.max(1, foe.max || foe.hp)) * 2; return Math.round(C.THR_K[0] * Math.pow(raw / C.THR_K[1], C.THR_K[2])); };
// the odds of winning a fight to the end, from strengths (a smooth guess, checked against the sim)
BL.threatOdds = (s, foe) => { const r = BL.strength(s) * 1.05 / Math.max(1, BL.foeStrength(s, foe)); return clamp(Math.round(100 / (1 + Math.pow(r, -C.THR_P))), 2, 98); };
C.THR_P = 8.2;   // v3.3.4: refit (x1.05, 5.5 -> 8.2) once momentum came quicker; threatsim mean miss 9.8 -> ~6
// v6.0.0: that chance is for somebody who spends their momentum. Reading every tell but never using it wins far less (measured on six crowned lives: 85% shown is 54%, 74% is 50%)
BL.threatBare = (s, foe) => { const p = BL.threatOdds(s, foe) / 100; return clamp(Math.round(100 / (1 + (1 - p) / p * Math.exp(1.3))), 1, 97); };
BL.oddsWord = p => BL.oddsLabel(p);   // v5.7.0: the same word for the same chance as the job board
BL.threat = s => { const T = TH(s), c = T.cur; if (!c) return null; const D = C.THREATS[c.id], foe = BL.threatFoe(s, c.id), kid = BL.minor(s) && BL.standBest ? BL.standBest(s) : null, odds = kid ? Math.round(kid.odds(foe) * 100) : BL.threatOdds(s, foe);   // v5.7.0: a child doesn't face it; the best sword in the house does
  return { id: c.id, name: D.name, who: D.who, by: kid ? kid.name : "", you: kid ? kid.str : BL.strength(s), them: BL.foeStrength(s, foe), odds, bare: kid ? odds : BL.threatBare(s, foe), word: BL.oddsWord(odds), quiet: c.left && c.left > s.turn ? c.left - s.turn : 0 }; };

const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rs) _rs.apply(this, arguments);
  if (!s.hero || s.dead) return;
  const T = TH(s), ch = s.chap && s.chap.cur; if (!ch) return;
  // a new chapter: its threat arrives a season in and takes over from the last one (an unbeaten one comes back with its kind of chapter, without the introduction)
  if (!T.cur || T.cur.n !== ch.n) {
    const id = s.turn - ch.start >= 1 ? rungFor(s, ch.kind) : null;
    if (id && (!T.cur || T.cur.id !== id)) { T.cur = { k: ch.kind, id, n: ch.n, at: s.turn, left: 0, nx: s.turn + 8 }; T.met = T.met || [];
      if (!T.met.includes(id)) { T.met.push(id); if (!s.queue.includes("thr_appear")) s.queue.push("thr_appear"); }
      else X.say(s, `${cap(C.THREATS[id].name)} is back.`); }
    else if (T.cur) T.cur.n = ch.n;
    return;
  }
  // it presses you every two years you leave it be (not while it's paid off)
  const c = T.cur; if (c.left > s.turn) return;
  if (s.turn >= c.nx) { c.nx = s.turn + 8; const t = C.THREATS[c.id].press(s); if (t) { X.say(s, t); X.chron(s, t); } }
};
BL.threatFace = s => { if (!TH(s).cur || s.pending) return false; X.openEvent(s, "thr_face"); return !!s.pending; };

const strLine = s => { const t = BL.threat(s); return t ? `${t.by ? `You're ${s.hero.age}, so ${t.by} would go. Strength ${fmt(t.you)}` : `Your strength ${fmt(t.you)}`}; theirs ${fmt(t.them)}. ${t.word} (about ${t.odds}% to win).` : ""; };
ev({ id: "thr_appear", valid: s => !!TH(s).cur, title: s => C.THREATS[TH(s).cur.id].name,
  text: s => `${C.THREATS[TH(s).cur.id].intro} ${strLine(s)}`,
  choices: [{ t: "I'll deal with this", hint: "Face them when you're ready: on Home, or in the Chronicle's chapter card.", go(s) { return `${cap(C.THREATS[TH(s).cur.id].name)} is ${C.THREATS[TH(s).cur.id].who}. Every two years you leave this be, it costs you something.`; } }] });
const crownHunt = s => { const c = TH(s).cur; return !!(c && s.title >= 6 && s.crown && s.crown.house === "you" && !C.THREATS[c.id].foe.undead && !C.THREATS[c.id].foe.beast && c.id !== "crusade" && c.id !== "wfgeneral"); }, huntCost = s => Math.max(3000, Math.min(12000, Math.round(s.gold * 0.08 / 100) * 100));
const fightIt = (s, h) => { const c = TH(s).cur; h.fight(s, "thr_" + c.id, BL.threatScale(s, c.id), `${cap(C.THREATS[c.id].name)} comes for you.`, "thr_face", { risk: 0.5, warned: 1, thr: c.id, you: BL.strength(s), them: BL.threat(s).them }); };
const huntOut = (s, id, how) => { const T = TH(s), D = C.THREATS[id]; T.beaten.push(id); if (T.cur && T.cur.id === id) T.cur = null; X.chron(s, `${cap(D.name)}, ${D.who}, was taken at a ferry by eleven men and a customs clerk, and ${how}.`, true); };
ev({ id: "thr_taken", valid: s => !!(TH(s).cur && TH(s).cur.id === s.evArg[0] || s.pending && s.pending.id === "thr_taken"), title: "At a ferry",
  text: s => { const D = C.THREATS[s.evArg[0]]; return `It takes nineteen days. ${cap(D.name)} tries to cross at the Dustford ferry, behind a cart of turnips, and a customs clerk asks what's in the cart.\n\nHe's brought in with his hands tied. He looks about, at the hall and all the people in it, and then at you. "I thought you'd come yourself," he says.`; },
  choices: [
    { t: "\"I've got people for that\"", hint: "The rope. Your lords expect it. Some of the crowd wanted a fight.", go(s, h) { huntOut(s, s.evArg[0], "hanged"); for (const id of BL.sworn(s)) { const l = s.realm.hold[id].lord; if (l) l.op = clamp(l.op + 2, 0, 100); } return `It's done by noon, in the rain, and most people have gone in by then. Your lords think it was very sensible. ${h.gain(s, { renown: 4 })}.`; } },
    { t: "Put him on a boat", hint: "No blood. Your people will like it. Your lords won't say anything.", go(s, h) { huntOut(s, s.evArg[0], "put on a boat"); if (s.pop) s.pop.fav = clamp(s.pop.fav + 4, 0, 100); return `He's given a coat and a week's bread. "It's a good coat," he says, as if that's the worst part. The boat goes out on the evening tide. ${h.gain(s, { renown: 6 })}.`; } },
    { t: "Untie him, and find two swords", hint: s => { const t = BL.threat(s); return t ? `A real fight, in front of everybody: about ${t.odds}% to win. You've paid for the other thing already.` : "A real fight."; }, go(s, h) { fightIt(s, h); return "Somebody goes to find the swords. It takes a while, because nobody wants to be the one who found them."; } }] });
ev({ id: "thr_face", valid: s => !!TH(s).cur, title: s => `Face ${C.THREATS[TH(s).cur.id].name}`,
  text: s => `${strLine(s)} ${BL.minor(s) ? "Whoever goes may not come back in one piece." : "This is a real fight: if you lose, you may die. You can still run or yield once it starts."}`,
  choices: [
    { t: "Fight", hint: s => { const t = BL.threat(s); return t.by ? `${t.word}: ${t.by} goes, about ${t.odds}% to win. Beaten, that's three seasons in bed.` : `${t.word}: about ${t.odds}% to win if you read them and spend your momentum (◆)${t.bare < t.odds - 7 ? `, ${t.bare}% if you only trade blows` : ""}. About ${Math.max(1, Math.round((100 - t.odds) / 2))}% you die. Less if you run or yield when it turns.`; },
      go(s, h) { fightIt(s, h); return BL.minor(s) ? "" : "Then it's now."; } },
    { t: "Pay them to go quiet", show: s => !C.THREATS[TH(s).cur.id].foe.undead, hint: s => `${fmt(g(s, 20))} gold: three years without them pressing you. They don't go away.`, req: s => s.gold < g(s, 20) ? "Not enough gold." : null,
      go(s) { s.gold -= g(s, 20); const c = TH(s).cur; c.left = s.turn + 12; c.nx = s.turn + 12; return `The gold buys silence, for now. ${cap(C.THREATS[c.id].name)} will be back.`; } },
    // v6.0.0: a crown has other ways of dealing with one man. It costs what a war costs, and nobody sings about it
    { t: s => `Send for ${C.THREATS[TH(s).cur.id].name}, with the realm behind it`, show: s => crownHunt(s), hint: s => `${fmt(huntCost(s))} gold. Every road watched and every lord's men out. No fight, and no glory.`, req: s => s.gold < huntCost(s) ? "Not enough gold." : null,
      go(s) { s.gold -= huntCost(s); X.then(s, "thr_taken:" + TH(s).cur.id); return "You sign it. It's one sheet of paper. By the end of the week there are men on every bridge from Wolfgap to the sea."; } },
    { t: "Not yet", go(s) { return "You'll be stronger. You have to be."; } }],
  after(s, h, r, d) {
    const id = d.thr, D = C.THREATS[id], T = TH(s);
    if (r === "won") { T.beaten.push(id); T.won.push({ id, at: s.turn, you: d.you, them: d.them }); if (T.cur && T.cur.id === id) T.cur = null;
      const ago = BL.strengthAgo(s, 4), was = 100 / (1 + Math.pow(ago / Math.max(1, d.them || 1), -C.THR_P)) < 40;   // a year ago you'd have had under 40%
      X.chron(s, `${d.who ? cap(d.who) : BL.heroName(s)} killed ${D.name}, ${D.who}${d.who ? `, for ${BL.heroName(s)}` : ""}.`, true);
      if (s.origin && C.THR_RAISE[id]) s.queue.push("thr_raise:" + id);   // v2.6.2 (Renzio): a necromancer can raise what he kills
      return `${cap(D.name)} is dead.${was ? BL.minor(s) ? "" : " A year ago this would have killed you." : ""} ${h.gain(s, { renown: 10 + 6 * Math.max(0, s.title - 1) })}.`; }
    if (BL.minor(s)) return `${cap(D.name)} doesn't ask who you are. ${cap(D.name)} asks how old.`;
    if (r === "fled") { const n = 4 * Math.max(1, s.title); s.renown = Math.max(0, s.renown - n); if (T.cur) { T.cur.ran = (T.cur.ran || 0) + 1; T.cur.nx = Math.max(s.turn + 1, Math.min(T.cur.nx, s.turn + 2)); } if (s.title >= 4) X.chron(s, `${BL.heroName(s)} fought ${D.name}, and rode away from it.`, true);   // v6.0.0: people hear
      return `You get away. ${cap(D.name)} lets you go, laughing. ${s.title >= 6 ? "There were eleven people there, and by Sunday it's four hundred. Nobody mentions it to you. They ask how the horse is." : s.title >= 4 ? "Your men say nothing about it, all the way home." : "It'll be all round the inns by the end of the week."} Renown −${n}, and ${D.foe.undead ? "it" : "they"}'ll be back sooner for it.`; }
    return `You live. ${cap(D.name)} doesn't bother to finish it: you weren't worth it. Yet.`;
  } });

// v2.6.2 (Renzio, 18 Dec: "I should be able to raise witchfinder generals when I kill them"): every threat you kill can be
// raised as a fallen legend (necromancy C, 40 mana, room in the Hollow), except the Herald, who was never alive. Each keeps
// something of what it was; raising the Witchfinder-General is the worst insult the Order has ever suffered, and it remembers.
C.THR_RAISE = {
  corran: { pw: 55, kind: "plunder", line: "Black Corran sits up in the mud and grins at you with grey teeth. He still knows every road for nine days in any direction, and where the money goes." },
  ironglove: { pw: 60, kind: "duel", line: "The Iron Glove rises, and flexes the gauntlet that gave him his name. He'll call out their champions for you now." },
  wfgeneral: { pw: 65, kind: "terror", line: "Odo Vesk opens his eyes, and for the first time in his life he says nothing at all. The living who see him break and run: the Witchfinder-General walks with the dead." },
  fist: { pw: 60, kind: "duel", line: "Hollin the Fist stands, unbeaten in the lists, beaten once by you, and waits to fight whoever you point at." },
  marshal: { pw: 75, kind: "command", line: "The Grey Marshal was dead before you met. Now he's dead and yours: he turns his empty helm toward your host and begins to give orders." },
  crusade: { pw: 70, kind: "duel", line: "Ser Aldane the White rises in his white surcoat, stained now, and kneels to the thing he came to burn." },
  claimant: { pw: 70, kind: "command", line: "Uthred the Claimant, the last of the old blood, stands and bows to the crown he wanted. He commanded lords; he'll command your dead." }
};
const RA = s => (s.evArg || [])[0];
// v2.6.2 (Renzio: "how do I go back to the bosses I defeated to raise them?"): every threat you killed and haven't raised
// keeps a grave, listed with your dead; open it any season you have the mana and the room. Old kills count too.
BL.thrGraves = s => { const T = TH(s); return s.origin ? T.beaten.filter((id, i, a) => C.THR_RAISE[id] && a.indexOf(id) === i && !(T.raised || []).includes(id)) : []; };
BL.thrGrave = (s, id) => { if (s.pending || !BL.thrGraves(s).includes(id)) return false; X.openEvent(s, "thr_raise:" + id); return !!s.pending; };
ev({ id: "thr_raise", valid: s => !!(s.origin && C.THR_RAISE[RA(s)] && !(TH(s).raised || []).includes(RA(s))), title: s => `${cap(C.THREATS[RA(s)].name)}, cold`,
  text: s => `${cap(C.THREATS[RA(s)].name)} ${(TH(s).won || []).some(w => w.id === RA(s) && w.at === s.turn) ? "lies at your feet. The Hollow is already reaching for what's left." : "lies where you buried what was left. The Hollow never stopped reaching for what's left."} ${RA(s) === "wfgeneral" ? "The Order's own General, raised by the thing he hunted: there has never been an insult like it, and they will never forget it." : "You could let it."}`,
  choices: s => { const id = RA(s), R = C.THR_RAISE[id], dom = C.CREATURES.fallenlegend.dom; return [
    { t: "Raise them", hint: `40 mana and ${dom} room. A fallen legend, strength ${R.pw}: ${C.FL_KINDS ? C.FL_KINDS[R.kind].name : R.kind}.${id === "wfgeneral" ? " Suspicion +15, and the Order's next witchfinder comes sooner." : " Suspicion +9."}`,
      req: s2 => BL.artRank(s2) < 2 ? "Needs necromancy C." : s2.hero.mana < 40 ? "Needs 40 mana." : BL.dominion && BL.hollowUsed && BL.dominion(s2) - BL.hollowUsed(s2) < dom ? `Needs ${dom} room in the Hollow.` : null,
      go(s2, h) { s2.hero.mana -= 40; X.addNecro(s2, 90); const T0 = C.THREATS[id], TT = TH(s2); (TT.raised || (TT.raised = [])).push(id);
        s2.hollow.creatures.push({ key: "fallenlegend", name: cap(T0.name.replace(/^the /, "")), pw: R.pw, sex: "m", sword: 5, cmd: 6, was: T0.who.split(",")[0], fl: { kind: R.kind, xp: 0, loyal: id === "crusade" || id === "wfgeneral" ? 30 : 45, pw0: R.pw, con: null } });
        X.chron(s2, `Raised ${T0.name} as a fallen legend.`, true);
        let out = `${R.line} Strength ${R.pw}.`;
        if (!(s2.crown && s2.crown.revealed)) out += ` ${h.gain(s2, { suspicion: id === "wfgeneral" ? 15 : 9 })}.`;
        if (id === "wfgeneral") { const W = s2.wf || (s2.wf = { n: 0, hist: [], mem: 0 }); W.mem = Math.min(2, (W.mem || 0) + 1); out += " Somewhere, the Grey Candle writes your house's name in a new book."; }
        return out; } },
    { t: "Not now", go() { return "The grave will keep. It's with your dead on Home."; } }]; } });

// v2.6.4 (Renzio: "can't the Witchfinder-General be captain of the Unburied?" and "humanoid warrior death knights and
// greater should be able to, sovereigns too"): the Marshal can be a death knight, a fallen legend, a revenant who could
// command (4+), or a warrior sovereign (the First Knight, the Drowned King, the Returned); never a beast or a breeder.
// Renzio: no loyalty test, your dead are bound to you. One Marshal at a time; a raised one gives the Marshal's edge (+10% when they ride, patrols x1.25) on top of their gift.
C.MARSHAL_SOVS = ["firstknight", "drownedking", "returned"];
const loyalOf = (s, c) => c.fl ? c.fl.loyal : c.sov && BL.sovSt ? (BL.sovSt(s, c.sov) || {}).loyal || 0 : 100;
BL.marshalCands = s => (s.origin && s.hollow && s.hollow.creatures || []).filter(c => c.fl || (c.key === "revenant" && (c.cmd || 0) >= 4) || (c.sov && C.MARSHAL_SOVS.includes(c.sov) && !(BL.sovSt && (BL.sovSt(s, c.sov) || {}).free)));
BL.flMarshal = s => { const n = s.hollow && s.hollow.flMarshal; return n ? BL.marshalCands(s).find(c => c.name === n) || null : null; };
const _mar = BL.marshal;
BL.marshal = s => _mar(s) || (BL.flMarshal(s) ? BL.flMarshal(s).name : null);
/* v2.8.5 (Renzio: "I thought we agreed the humanoid death knights and above can lead?"): the greater dead who could be Marshal
   (fallen legends, commanding revenants, warrior sovereigns) can also lead a summon or a hunt, or ride beside the leader.
   sel.glead = their place in s.hollow.creatures, sel.gco = up to 2 beside (with the death knights beside, 2 in all). They bring
   a full death knight's gift (twice over as Marshal); a death knight then rides beside them. */
BL.greaterIdx = s => { const C2 = BL.marshalCands(s), cr = (s.hollow && s.hollow.creatures) || []; return cr.map((c, i) => i).filter(i => C2.includes(cr[i])); };
const gOk = (s, sel, i) => Number.isInteger(i) && BL.greaterIdx(s).includes(i) && (sel.creatures || []).includes(i);
const _cmd = BL.dkCommand;
BL.dkCommand = function (s, sel) {
  if (!sel || !gOk(s, sel, sel.glead)) return _cmd.apply(this, arguments);
  const H = s.hollow, c = H.creatures[sel.glead], mar = c.name === BL.marshal(s) ? 1 : 0, P = C.DK_LEAD[2];
  const out = { keep: P.keep * (mar ? 2 : 1), fear: P.fear * (mar ? 2 : 1), pow: P.pow * (mar ? 2 : 1), lead: null, name: c.name, rank: 2, marshal: mar, co: [], glead: sel.glead };
  const gco = (sel.gco || []).filter(i => i !== sel.glead && gOk(s, sel, i)).slice(0, 2), sent = BL.summonDKs(s, sel), dks = [...new Set((sel.co || []).filter(i => sent.includes(i)).concat(sent))].slice(0, 2 - gco.length);
  for (const i of gco) { out.keep += P.keep / 2; out.fear += P.fear / 2; out.pow += P.pow / 2; }
  for (const i of dks) { const Q = C.DK_LEAD[BL.ubRank(H.dkXp[i] || 0)]; out.keep += Q.keep / 2; out.fear += Q.fear / 2; out.pow += Q.pow / 2; }
  out.co = dks; out.gco = gco;
  out.keep = Math.min(0.7, out.keep); out.fear = Math.min(25, out.fear); out.pow = Math.min(0.25, out.pow);
  return out;
};
// with no death knights sent, the base summon power skips the leader's gift: add it here
const _spG = BL.summonPower;
BL.summonPower = function (s, sel) { const p = _spG.apply(this, arguments); return sel && !sel.deathknight && gOk(s, sel, sel.glead) ? p * (1 + BL.dkCommand(s, sel).pow) : p; };
const _csG = BL.clampSummon;
BL.clampSummon = function (s, sel, where) {
  const out = _csG.apply(this, arguments); if (!sel) return out;
  if (gOk(s, out, sel.glead)) out.glead = sel.glead;
  else if (sel.glead === undefined && BL.flMarshal(s)) { const m = s.hollow.creatures.indexOf(BL.flMarshal(s)); if (gOk(s, out, m)) out.glead = m; }   // a greater Marshal leads unless you pick someone else
  const gco = (sel.gco || []).filter(i => i !== out.glead && gOk(s, out, i)).slice(0, 2); if (gco.length) out.gco = gco;
  return out;
};
const _dlG = BL.deadLeader;
BL.deadLeader = function (s, pick) {
  const G = BL.greaterIdx(s).map(i => s.hollow.creatures[i]), m = BL.marshal(s), c = G.find(x => x.name === pick) || (!pick && BL.flMarshal(s));
  return c ? { name: c.name, skill: c.name === m ? 9 : 8, dk: 0, greater: 1, marshal: c.name === m } : _dlG.apply(this, arguments);
};
BL.marshalWhat = c => c.fl ? "fallen legend" : c.sov ? "sovereign" : "revenant";
BL.setFlMarshal = function (s, name) {
  const c = BL.marshalCands(s).find(x => x.name === name); if (!c) return "";
  s.hollow.flMarshal = name; s.hollow.marshal = null; X.chron(s, `Named ${name} ${/\bMarshal$/.test(name) ? "the marshal" : "Marshal"} of ${C.ARMY_NAME}.`, true);
  return `${name} takes the head of ${C.ARMY_NAME}. The death knights fall in behind without a sound.`;
};
BL.marshalLoyal = loyalOf;
const _smar = BL.setMarshal;
BL.setMarshal = function (s) { const r = _smar.apply(this, arguments); if (s.hollow && s.hollow.marshal) s.hollow.flMarshal = null; return r; };
// v2.6.4 (Renzio's pick, "keep training past S"): once necromancy is S, every practice deepens your reserves:
// necromancy xp past S counts toward max mana, +2 for about every practice (38 xp), up to +60
C.DEEP_MAX = 60;
BL.deepMana = s => s.origin && BL.artRankRaw(s) >= 5 ? Math.min(C.DEEP_MAX, 2 * Math.floor(Math.max(0, s.hero.necro - C.ART_XP[5]) / 38)) : 0;
const _mm = BL.maxMana;
BL.maxMana = s => _mm(s) + BL.deepMana(s);
const _spM = BL.summonPower;
BL.summonPower = function (s, sel) {
  const p = _spM.apply(this, arguments), M = BL.flMarshal(s); if (!M || !sel || !sel.creatures) return p;
  return sel.creatures.some(i => s.hollow.creatures[i] === M) ? p * 1.1 : p;
};

// death with a warning: an ordinary fight lost can't kill you (costs.js decides what it costs instead)
const _fi = BL.fight;
BL.fight = function (s, move, arg) {
  const f = s.pending;
  if (f && f.type === "fight" && !f.over && f.ctx.kind !== "pit" && !(f.ctx.data && f.ctx.data.warned) && f.ctx.risk !== 0) { f.ctx.spared = 1; f.ctx.risk = 0; }
  const r = _fi.apply(this, arguments);
  if (f && f.type === "fight" && f.over === "lost" && f.ctx.spared && !f.ctx.spareNote && !s.dead && !(BL.toTheYield && BL.toTheYield(f))) { f.ctx.spareNote = 1; f.log.push("It was close. A hand's width deeper and you'd be dead."); }   // v2.6.0: what it costs instead is in costs.js
  return r;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;   // v2.6.0
})(typeof window !== "undefined" ? window : globalThis);
