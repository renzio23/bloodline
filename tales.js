/* Bloodline v0.6: tales. Random events across a whole life, from the sellsword road to the throne and the dark.
   Loaded after depth.js. Each event: id, when(s,h), w, once/cd, title, text, choices [{t, hint, req, go}], after. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { clamp, fmt } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ids = new Set(E.map(e => e.id));
let STAGE = 1;   // which part of a life a tale belongs to (1 road, 2 land, 3 court, 4 family, 5 art, 6 dark and crown)
const OFF = typeof process !== "undefined" && process.env && process.env.NOTALES;   // sims: NOTALES=1 leaves the tales out
const ev = o => { if (OFF) return; if (ids.has(o.id)) throw new Error("tales: duplicate event " + o.id); ids.add(o.id); o.tale = 1; o.stage = STAGE; o.w = o.w || (STAGE === 1 ? (s => s.title <= 3 ? 0.8 : 0.3) : 0.4); if (o.when && !o.valid) o.valid = o.when; E.push(o); };   // re-checked when it opens: the world may have moved on
root.BLTL = 1;

/* ---------- helpers ---------- */
const T = s => s.title, O = s => s.origin, st = (s, k) => s.hero.stats[k];
const GS = [1, 2, 5, 14, 25, 70, 180];   // about a tenth of a season's wages for g(s, 10), from the v0.6.5 sims
const g = (s, n) => Math.max(1, Math.round(n * GS[Math.max(0, Math.min(6, s.title))]));   // gold scaled to rank
const D = (s, arr, k = 0) => arr.length ? arr[Math.abs((s.turn * 7 + (s.seed | 0) + k * 13)) % arr.length] : null;   // stable pick for this season
const nm = (s, k = 0, sex) => `${D(s, C.NAMES[sex || (k % 2 ? "f" : "m")], k)} ${D(s, C.NAMES.by, k + 3)}`;
const co = s => s.companies && s.companies[0];
const men = s => BL.men(s);
const loseMen = (s, frac) => { let lost = 0; for (const c of s.companies || []) { const n = Math.min(c.men - 1, Math.round(c.men * frac)); if (n > 0) { c.men -= n; lost += n; } } return lost; };
const cap = s => co(s) && co(s).captain && !(BL.absent && BL.absent(co(s).captain)) ? co(s).captain : null;
const capBond = (s, n) => { const c = cap(s); if (c) c.bond = clamp((c.bond || 0) + n, 0, 100); };
const HN = h => C.HOUSES[h].name, HEAD = h => C.HOUSES[h].head;
const hop = (s, h, n) => { const W = s.realm && s.realm.houses[h]; if (W) W.op = clamp(W.op + n, -100, 100); };   // v7.8.0: a house's opinion runs from -100. With a floor of 0, an insult to a house that hated you made it forgive you
const anyHouse = (s, k = 0) => D(s, Object.keys(C.HOUSES).filter(h => s.realm && s.realm.houses[h] && !BL.crownHouse(s, h)), k);
const church = (s, n) => { if (s.crown) s.crown.church.op = clamp(s.crown.church.op + n, -100, 100); };
const direct = s => (s.realm && BL.direct ? BL.direct(s) : []);
const sworn = s => (s.realm && BL.sworn ? BL.sworn(s) : []);
const hm = id => C.HOLDINGS[id].name;
const LORD = (s, id) => s.realm.hold[id] && s.realm.hold[id].lord;
const lop = (s, id, n) => { const L = LORD(s, id); if (L) L.op = clamp(L.op + n, 0, 100); };
const here = p => !!p && !p.dead && !(BL.absent && BL.absent(p));   // v7.8.0: nobody in a cell, taken, or away on an errand turns up in a scene at home
const kids = s => (s.dyn ? s.dyn.kids.filter(k => k.alive && !k.out && !k.exiled && here(k)) : []);
const age = (s, k) => Math.floor((s.turn - k.born) / 4);
const spouse = s => s.intr && here(s.intr.spouse) ? s.intr.spouse : null;
const sp = (s, n) => { const p = spouse(s); if (p) p.bond = clamp(p.bond + n, 0, 100); };
const chron = (s, t) => X.chron(s, t);
const room = s => O(s) ? Math.max(0, BL.dominion(s) - BL.hollowUsed(s)) : 0;
const raise = (s, n) => { const k = Math.max(0, Math.min(n, room(s))); s.hollow.skeleton += k; return k; };
const full = s => room(s) ? null : "No room in the Hollow.";   // v7.8.0: said before, not after
const pay = n => s => s.gold < n(s) ? `Needs ${fmt(n(s))} gold.` : null;
const ledger = (s, o) => BL.ledger ? BL.ledger(s, o) : null;

/* ================= Stage 1: the sellsword road (nobody to warlord) ================= */
ev({ id: "deserters", cd: 12, when: s => T(s) >= 1 && T(s) <= 4, title: "Deserters at the fire",
  text: s => `A band of men in the colours of House ${HN(anyHouse(s))} walk into your camp at dusk with their hands open. "We've not been paid since spring. We'll fight for whoever feeds us."`,
  choices: [
    { t: "Take them on", hint: "Men, and a lord who wants them back.", go(s, h) { const n = h.ri(s, 15, 30); if (co(s)) co(s).men += n; hop(s, anyHouse(s), -4); return `${n} new men, already trained. Their old lord won't forget whose fire they sat at.`; } },
    { t: "Hand them back for the bounty", go(s, h) { hop(s, anyHouse(s), 4); return `They hang four of them at the crossroads. ${h.gain(s, { gold: g(s, 12), infamy: 1 })}.`; } },
    { t: "Feed them and send them home", go(s, h) { return `They eat like wolves and thank you like brothers. ${h.gain(s, { food: -20, renown: 2 })}.`; } }
  ] });
ev({ id: "late_pay", cd: 10, when: s => T(s) >= 2 && co(s) && s.gold < g(s, 30), title: "Pay day comes and goes",
  text: "The pay chest is light and the men know it. You hear your name at the cook-fires, and not kindly.",
  choices: [
    { t: "Speak to them", hint: "Presence.", go(s, h) { if (h.chance(s, 0.3 + st(s, "presence") * 0.035)) { capBond(s, 5); return "You tell them what's coming: a fat contract, a sack, a share for every man. They believe you, for now."; } const n = loseMen(s, 0.06); return `They hear words, not coin. ${fmt(n)} men slip away in the night.`; } },
    { t: "Sell the spare horses", go(s, h) { return `Not enough, but it's coin in hand. ${h.gain(s, { gold: g(s, 8) })}. The men grumble less.`; } },
    { t: "Hang the loudest one", go(s, h) { capBond(s, -6); return `The talk stops. So does the singing. ${h.gain(s, { infamy: 2 })}.`; } }
  ] });
ev({ id: "two_bidders", cd: 12, when: s => T(s) >= 1 && T(s) <= 3, title: "Two bidders",
  text: "You've shaken hands with a wool merchant to guard his barges. That night his rival offers twice as much to guard nothing, and be somewhere else when the barges burn.",
  choices: [
    { t: "Keep your word", go(s, h) { return `The barges come through. Word gets round that your handshake means something. ${h.gain(s, { gold: g(s, 10), renown: 3 })}.`; } },
    { t: "Take the better offer", go(s, h) { h.chron(s, "Took a bribe to let a merchant's barges burn."); return `You camp a mile off and watch the smoke. ${h.gain(s, { gold: g(s, 25), renown: -3, infamy: 2 })}.`; } },
    { t: "Take both purses, and guard the barges", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.3 + st(s, "cunning") * 0.03)) return `The rival can't complain without confessing. ${h.gain(s, { gold: g(s, 30), renown: 1 })}.`; return `The rival's men come anyway, and they know your face. ${h.gain(s, { gold: g(s, 10), hp: -8, renown: -1 })}.`; } }
  ] });
ev({ id: "bridge_knight", cd: 20, when: s => T(s) <= 2, title: "The knight on the bridge",
  text: s => `A knight in dented mail holds the Millbrook bridge. "Nobody crosses without breaking a lance with Ser ${D(s, C.NAMES.m)}, or paying the toll."`,
  choices: [
    { t: "Fight him", go(s, h) { h.fight(s, "knight", 0.6, "He lowers his visor and salutes you with the flat of his sword.", "bridge_knight", { risk: 0.06 }); return ""; } },
    { t: "Pay the toll", hint: s => `${fmt(g(s, 4))} gold.`, req: s => s.gold < g(s, 4) ? "Not enough gold." : null, go(s, h) { return `He bows. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 4)) })}.`; } },
    { t: "Walk to the next ford", go(s, h) { return `A day lost and wet boots. ${h.gain(s, { food: -4 })}.`; } }
  ],
  after: (s, h, r) => r === "won" ? `He yields, laughing, and gives you his spurs. They're worth something. ${h.gain(s, { gold: g(s, 8), renown: 3, sword: 15 })}.` : `He knocks you into the river and doesn't take your purse. ${h.gain(s, { renown: -1 })}.` });
ev({ id: "chest_thief", cd: 14, when: s => T(s) >= 1 && co(s), title: "A hand in the pay chest",
  text: "The quartermaster drags in a camp girl of maybe fifteen. Silver in her apron, from the pay chest.",
  choices: [
    { t: "Let her go", go(s, h) { return `She runs. Some of the men think you're soft; some think better of you. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Whip her in front of the camp", go(s, h) { return `Nobody steals from the chest again. ${h.gain(s, { infamy: 1 })}.`; } },
    { t: "Make her the quartermaster's runner", hint: s => `Cunning. It could cost ${fmt(g(s, 5))} gold.`, go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.02)) return `Quick hands, quick eyes. She finds the quartermaster's own skimming within a month. ${h.gain(s, { gold: g(s, 10) })}.`; return `She's gone in a week, with more silver. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 5)) })}.`; } }
  ] });
ev({ id: "old_banner", once: 1, when: s => T(s) >= 1 && T(s) <= 3, title: "A banner in the ditch",
  text: "In a ditch outside Kettlecross you find a company banner, half rotted: a white stag on red. The Stag Company broke here thirty years ago, and nobody ever raised it again.",
  choices: [
    { t: "Carry it with your own", hint: "Old soldiers will notice.", go(s, h) { h.chron(s, "Raised the banner of the old Stag Company."); return `Greybeards stop you on the road to touch it. ${h.gain(s, { renown: 5 })}.`; } },
    { t: "Sell it to a collector", go(s, h) { return `He says he'll look after it. He'll hang it over his stairs. ${h.gain(s, { gold: g(s, 12) })}.`; } },
    { t: "Bury it properly", go(s, h) { return `You dig a grave for a flag, and feel foolish, and then don't. ${h.gain(s, { renown: 1 })}.`; } }
  ] });
ev({ id: "horse_fair", cd: 16, when: s => T(s) >= 1 && T(s) <= 4 && s.season === 1, title: "The Brindle horse fair",
  text: "Every summer the Brindle fair sells horses to anyone with silver: plough nags, coursers, and a few real warhorses at a real price.",
  choices: [
    { t: "Buy warhorses", hint: s => `${fmt(g(s, 25))} gold: riders for your next recruits.`, req: pay(s => g(s, 25)), go(s, h) { s.pool.cavalry = (s.pool.cavalry || 0) + 20 + s.title * 8; return `${h.gain(s, { gold: -g(s, 25) })}. You can raise more riders now.`; } },
    { t: "Buy one fine horse for yourself", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { return `A grey mare with a temper like yours. ${h.gain(s, { gold: -g(s, 8), renown: 1, hp: 6 })}.`; } },
    { t: "Just look", go: () => "You leave with nothing but horse dung on your boots." }
  ] });
ev({ id: "dice_sharp", cd: 10, when: s => T(s) <= 2 && s.gold >= 5, title: "Dice at the Crooked Mile",
  text: "A soft-handed man in a good coat keeps winning at dice. He invites you to sit.",
  choices: [
    { t: "Play, and watch his hands", hint: s => `Cunning. It could cost ${fmt(g(s, 6))} gold.`, go(s, h) { if (h.chance(s, 0.25 + st(s, "cunning") * 0.035)) return `You catch the loaded die and make him pay for your silence. ${h.gain(s, { gold: g(s, 10) })}.`; return `You lose, and lose, and lose. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 6)) })}.`; } },
    { t: "Break his fingers", go(s, h) { return `The die splits open: lead inside. The room cheers you. ${h.gain(s, { gold: g(s, 5), renown: 1, infamy: 1 })}.`; } },
    { t: "Walk on", go: () => "Wise." }
  ] });
ev({ id: "captain_poached", cd: 16, when: s => T(s) >= 2 && cap(s) && cap(s).bond < 60, title: "An offer for your captain",
  text: s => `The Iron Wolves want ${cap(s).name}, and they're offering double.`,
  choices: [
    { t: "Match it", hint: s => `${fmt(g(s, 20))} gold.`, req: pay(s => g(s, 20)), go(s, h) { capBond(s, 15); return `${cap(s).name} stays, and knows what you paid. ${h.gain(s, { gold: -g(s, 20) })}.`; } },
    { t: "Remind them what you've been through", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03 + cap(s).bond / 200)) { capBond(s, 10); return `${cap(s).name} laughs. "Fine. But I'm drinking your wine tonight."`; } const c = co(s); c.captain = BL.newCaptain(s, { bond: 20 }); return `${c.name} have a new captain by morning: ${c.captain.name}, green as grass.`; } },
    { t: "Let them have the captain", go(s, h) { const c = co(s); const old = c.captain.name; c.captain = BL.newCaptain(s, { bond: 25 }); return `${old} rides off with a wave. ${c.captain.name} steps up.`; } }
  ] });
ev({ id: "captive_knight", cd: 14, when: s => T(s) >= 1 && T(s) <= 4 && s.wins > 0, title: "A knight in your tent",
  text: s => `After the skirmish your men drag in a young knight of House ${HN(anyHouse(s, 1))}, roped like a calf. He says his family will pay.`,
  choices: [
    { t: "Ransom him", go(s, h) { hop(s, anyHouse(s, 1), -3); return `His mother pays in silver and in a letter that says what she thinks of you. ${h.gain(s, { gold: g(s, 30) })}.`; } },
    { t: "Let him go with his sword", go(s, h) { hop(s, anyHouse(s, 1), 6); ledger(s, { kind: "favour", house: anyHouse(s, 1), desc: "You let one of their knights walk free." }); return `He swears he'll repay it. The house will remember. ${h.gain(s, { renown: 2 })}.`; } },
    { t: "Strip him and send him home on foot", go(s, h) { hop(s, anyHouse(s, 1), -8); return `His armour sells. His pride won't. ${h.gain(s, { gold: g(s, 15), renown: 1 })}.`; } }
  ] });
ev({ id: "dying_enemy", cd: 10, when: s => s.wins > 0, title: "On the field after",
  text: "Walking the field after the fight, you find one of theirs: a boy with his belly opened, asking for his mother.",
  choices: [
    { t: "Sit with him until he goes", go(s, h) { return `It takes an hour. You learn his name, and wish you hadn't. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "End it quickly", go: () => "One clean stroke. You don't sleep well, but he does." },
    { t: "Wait, and then call him back", hint: "The art.", req: s => !O(s) ? "You'd need the art." : full(s), go(s, h) { const n = raise(s, 1); return n ? `He stands, and stops asking for anything. ${h.gain(s, { necro: 20, suspicion: 3 })}.` : "The Hollow can hold no more."; } }
  ] });
ev({ id: "flux", cd: 14, when: s => T(s) >= 1 && co(s) && s.season !== 3, title: "The flux",
  text: "Bad water at the last camp. A third of the men are squatting in ditches, and some of them won't get up.",
  choices: [
    { t: "Pay a physician", hint: s => `${fmt(g(s, 12))} gold.`, req: pay(s => g(s, 12)), go(s, h) { const n = loseMen(s, 0.01); return `He boils everything, including the cook. ${n ? `${fmt(n)} ${n === 1 ? "dies" : "die"} anyway` : "Nobody else dies"}. ${h.gain(s, { gold: -g(s, 12) })}.`; } },
    { t: "March on", go(s, h) { const n = loseMen(s, 0.07); return `You leave ${fmt(n)} graves along the road.`; } },
    { t: "Rest for a month", hint: "30 food, and the weakest won't get up.", go(s, h) { const n = loseMen(s, 0.025); return `${fmt(n)} die. The rest recover, slowly. ${h.gain(s, { food: -30 })}.`; } }
  ] });
ev({ id: "village_plea", cd: 14, when: s => T(s) <= 3, title: "No coin, only bread",
  text: "The headman of Hollin brings you a loaf and a basket of eggs. That's all they have. Bandits come every harvest, and this year they took his daughter.",
  choices: [
    { t: "Go after them", go(s, h) { h.fight(s, T(s) >= 2 ? "banditchief" : "bandit", 1, "You find their camp in the gorse. The girl is tied to a cart.", "village_plea"); return ""; } },
    { t: "Send the eggs back", go: () => "There's no money in it. You tell yourself that twice." }
  ],
  after: (s, h, r) => r === "won" ? `You bring her home. Hollin will sing about you for a generation. ${h.gain(s, { renown: 5, food: 10 })}.` : `They beat you off. The girl is never seen again. ${h.gain(s, { renown: -1 })}.` });
ev({ id: "relic_seller", cd: 18, when: s => s.gold >= 10 && !s.flags.finger, title: "A saint's finger",
  text: "A pardoner on the road sells you the true finger of Saint Odile, who stopped a plague in Harrowgate. It's in a little glass box with gold wire.",
  choices: [
    { t: "Buy it", hint: s => `${fmt(g(s, 6))} gold.`, req: pay(s => g(s, 6)), go(s, h) { if (h.chance(s, 0.25)) { church(s, 3); return `A priest at the next chapel weeps when he sees it. It's real. ${h.gain(s, { gold: -g(s, 6), renown: 2, suspicion: -3 })}.`; } return `A chicken bone. Of course. ${h.gain(s, { gold: -g(s, 6) })}.`; } },
    { t: "Ask which hand", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.3 + st(s, "cunning") * 0.03)) { s.flags.finger = 1; return "He says left. Last week, at Ashford, it was the right. He runs."; } return "He says left, without blinking. You still don't buy it."; } }
  ] });
ev({ id: "last_letter", cd: 20, when: s => T(s) >= 1 && s.wins > 0, title: "A letter for Reedwick",
  text: s => `${nm(s, 1, "m")}, one of yours, won't last the night. He gives you a letter for his mother in Reedwick. It's a long way out of your road.`,
  choices: [
    { t: "Carry it yourself", go(s, h) { capBond(s, 8); return `His mother reads it at the door and then holds you like her own. The men hear about it. ${h.gain(s, { renown: 2, food: -10 })}.`; } },
    { t: "Pay a rider to take it", hint: s => `${fmt(g(s, 2))} gold.`, req: s => s.gold < g(s, 2) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -Math.min(s.gold, g(s, 2)) })}. It arrives, you hope.`; } },
    { t: "Keep it, and forget it", go: () => "It's still in your saddlebag years later." }
  ] });
ev({ id: "smith_offer", cd: 16, when: s => s.hero.weapon < 3 && s.gold >= g(s, 12), title: "A smith who knows steel",
  text: s => s.hero.weapon === 2 ? "Old Bram at Ashford turns your sword over twice and gives it back. \"That's as good as it gets. I could make you a better one from nothing. For a price.\"" : "Old Bram at Ashford looks at your sword the way a mother looks at a dirty child. \"I can make that into something. For a price.\"",
  choices: [
    { t: "Let him", hint: s => `${fmt(g(s, 12))} gold. A better weapon${s.hero.weapon === 2 ? ", and you keep the old one" : ""}.`, req: pay(s => g(s, 12)), go(s, h) { const best = s.hero.weapon === 2; if (best) BL.smithBest(s); else { s.hero.weapon++; s.hero.got = s.turn; } if (best && BL.askSword) BL.askSword(s); return `${best ? "It takes him a month, and he doesn't want to let go of it. He won't make a better one. The old one goes in your armoury" : "It comes back lighter and meaner"}. ${h.gain(s, { gold: -g(s, 12) })}.`; } },
    { t: "Just a sharpening", go(s, h) { return `He sighs, and does it beautifully. ${h.gain(s, { gold: -Math.min(s.gold, 1), sword: 5 })}.`; } }
  ] });
ev({ id: "road_ambush", cd: 10, when: s => T(s) <= 3, title: "Ambush on the Downs road",
  text: "Arrows from the gorse. A man steps into the road with a crossbow and a grin. \"Purse or blood, friend.\"",
  choices: [
    { t: "Blood, then", go(s, h) { h.fight(s, "bandit", 1.1, "You go straight at the crossbow.", "road_ambush"); return ""; } },
    { t: "Purse", hint: s => `${fmt(g(s, 5))} gold.`, req: s => s.gold < g(s, 5) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -Math.min(s.gold, g(s, 5)) })}. He tips his hat.`; } }
  ],
  after: (s, h, r) => r === "won" ? `The rest run. He had a fuller purse than you. ${h.gain(s, { gold: g(s, 6), renown: 1 })}.` : `They take everything, and your boots. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 8)) })}.` });
ev({ id: "lordling_insult", cd: 16, when: s => T(s) >= 1 && T(s) <= 3, title: "A lordling's mouth",
  text: s => `In the Ashford inn, a young lord of House ${HN(anyHouse(s, 2))} says sellswords are whores who charge more. His friends laugh. Your men are watching you.`,
  choices: [
    { t: "Call him out", hint: "A duel.", go(s, h) { h.fight(s, "knight", 0.75, "In the yard, by torchlight. He's better than his mouth.", "lordling_insult", { risk: 0.08 }); return ""; } },
    { t: "Laugh louder", hint: "Presence.", go(s, h) { if (h.chance(s, 0.3 + st(s, "presence") * 0.035)) return `"And we're worth it," you say. The room roars; the lordling goes red and leaves. ${h.gain(s, { renown: 2 })}.`; return `Nobody laughs with you. ${h.gain(s, { renown: -2 })}.`; } },
    { t: "Swallow it", go(s, h) { capBond(s, -4); return `${h.gain(s, { renown: -1 })}. Your men drink quietly.`; } }
  ],
  after: (s, h, r) => { hop(s, anyHouse(s, 2), r === "won" ? -4 : 0); return r === "won" ? `He's on his back with your blade at his throat, begging. ${h.gain(s, { renown: 4, sword: 15 })}.` : `He cuts you and walks back inside to applause. ${h.gain(s, { renown: -2 })}.`; } });
ev({ id: "boy_recruit", cd: 20, when: s => T(s) >= 1 && T(s) <= 4, title: "A boy with a pitchfork",
  text: "A farm boy of fourteen follows your column for three days. On the fourth he asks to join.",
  choices: [
    { t: "Let him carry your shield", go(s, h) { return `For a season he polishes, fetches, and watches everything you do, then goes home with a story to tell. You find yourself fighting better with an audience. ${h.gain(s, { sword: 12 })}.`; } },
    { t: "Send him home", go: () => "He cries. His mother would thank you." },
    { t: "Put him in the line", go(s, h) { if (co(s)) co(s).men += 1; return "One more spear. He doesn't last the year, but you don't know that yet."; } }
  ] });
ev({ id: "drillmaster", cd: 20, when: s => T(s) >= 2 && T(s) <= 4, title: "The old drillmaster",
  text: "Gerolt One-Ear drilled pikemen for the old king. Now he drinks. He says he'll drill yours for a season, for wine money.",
  choices: [
    { t: "Hire him", hint: s => `${fmt(g(s, 10))} gold.`, req: pay(s => g(s, 10)), go(s, h) { for (const c of s.companies) c.xp = (c.xp || 0) + 3; return `He shouts himself hoarse and your men march like one animal. ${h.gain(s, { gold: -g(s, 10), gen: 40 })}.`; } },
    { t: "Buy him a drink and listen", go(s, h) { return `He tells you about Wolfgap, where the old king lost. ${h.gain(s, { gen: 12, gold: -1 })}.`; } }
  ] });
ev({ id: "sack_village", cd: 16, when: s => T(s) >= 2 && T(s) <= 3 && s.wins > 0, title: "The village that sided wrong",
  text: "The village of Coldwater fed the enemy last week. Your men want to take it out of them, in silver and in other ways.",
  choices: [
    { t: "Let them", go(s, h) { capBond(s, 6); h.chron(s, "Let the men sack Coldwater."); return `It's a long night. ${h.gain(s, { gold: g(s, 25), food: 40, infamy: 4 })}.`; } },
    { t: "Take only the grain", go(s, h) { return `The men grumble. The village hates you anyway. ${h.gain(s, { food: 30, infamy: 1 })}.`; } },
    { t: "Forbid it", go(s, h) { const n = loseMen(s, 0.02); return `${fmt(n)} men desert, but word gets round that your company doesn't burn villages. ${h.gain(s, { renown: 3 })}.`; } }
  ] });
ev({ id: "camp_spy", cd: 16, when: s => T(s) >= 2, title: "A man with charcoal",
  text: "The pickets catch a pedlar drawing your camp on the back of a ballad sheet.",
  choices: [
    { t: "Question him", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.35 + st(s, "cunning") * 0.03)) return `He talks: a rival company wants to know your numbers before they bid against you. You bid lower. ${h.gain(s, { gold: g(s, 10) })}.`; return "He swallows something and dies smiling."; } },
    { t: "Hang him", go(s, h) { return `${h.gain(s, { infamy: 1 })}. The next spy will be more careful.`; } },
    { t: "Feed him false numbers", go(s, h) { return h.chance(s, 0.5) ? `Whoever sent him bids twice what he should for a company half yours. ${h.gain(s, { renown: 1 })}.` : "He's not as stupid as he looks."; } }
  ] });
ev({ id: "winter_quarters", cd: 12, when: s => T(s) >= 1 && T(s) <= 3 && s.season === 3, title: "Winter quarters",
  text: "Snow on the Teeth. The company needs a roof until spring.",
  choices: [
    { t: "Pay a town to take you", hint: s => `${fmt(g(s, 15))} gold.`, req: pay(s => g(s, 15)), go(s, h) { return `Warm beds, fat cooks, and only one brawl. ${h.gain(s, { gold: -g(s, 15), hp: 10 })}.`; } },
    { t: "Quarter in the Abbey of Saint Odile", go(s, h) { church(s, 2); return `The monks pray over your men every morning. Some of them start praying back. ${h.gain(s, { food: -10, suspicion: O(s) ? 2 : 0 })}.`; } },
    { t: "Camp rough", go(s, h) { const n = loseMen(s, 0.04); return `${fmt(n)} men freeze or walk off. ${h.gain(s, { hp: -6 })}.`; } }
  ] });
ev({ id: "free_hall", once: 1, when: s => T(s) >= 2 && T(s) <= 4, title: "The Free Companies' hall",
  text: "In {town} there's a hall where the companies settle disputes, share news of contracts, and drink. They'd take you as a member.",
  choices: [
    { t: "Pay the dues", hint: s => `${fmt(g(s, 10))} gold. Contracts and a name.`, req: pay(s => g(s, 10)), go(s, h) { s.flags.freeHall = 1; return `Your banner goes up on the wall. ${h.gain(s, { gold: -g(s, 10), renown: 4 })}.`; } },
    { t: "Stay outside it", go: () => "You prefer not to be in anyone's ledger." }
  ] });
ev({ id: "look_away", cd: 16, when: s => T(s) >= 1 && T(s) <= 3, title: "Look the other way",
  text: "A bandit chief called Gutter Jory sends a boy with a message: a salt caravan comes through tomorrow. He'll pay you to be somewhere else.",
  choices: [
    { t: "Take his money", go(s, h) { h.chron(s, "Took a bandit's money to look away."); return `${h.gain(s, { gold: g(s, 15), infamy: 2 })}. The caravan never arrives.`; } },
    { t: "Ride with the caravan", go(s, h) { h.fight(s, "banditchief", 1, "Jory himself comes out of the trees, roaring.", "look_away"); return ""; } },
    { t: "Ignore it", go: () => "Not your caravan, not your problem." }
  ],
  after: (s, h, r) => r === "won" ? `Jory's head on a pike, and the salt-merchants' gratitude in silver. ${h.gain(s, { gold: g(s, 12), renown: 3 })}.` : `Jory gets the salt and you get a limp. ${h.gain(s, { renown: -1 })}.` });
ev({ id: "lost_child", cd: 20, when: s => T(s) <= 2, title: "A child in the wood",
  text: "A little girl sits on a stump in {forest}, quite calm. She says her mother told her to wait. Her mother isn't coming.",
  choices: [
    { t: "Take her to the nearest village", go(s, h) { return `The alewife takes her in. ${h.gain(s, { renown: 1, food: -2 })}.`; } },
    { t: "Ask her what her mother looked like", hint: "The art.", req: s => !O(s) ? "Only the art would help." : null, go(s, h) { return `You find the mother under the leaves, a mile off. She sits up long enough to say goodbye. The girl doesn't cry. ${h.gain(s, { necro: 15, suspicion: 4 })}.`; } }
  ] });
ev({ id: "company_song", cd: 24, when: s => T(s) >= 2 && co(s), title: "A song about you",
  text: s => s.infamy > s.renown / 4 ? "The men have a new marching song. It's about you, and it isn't kind, and they sing it louder when you're near." : "The men have a new marching song about you. It rhymes your name with something rude, but it's love.",
  choices: [
    { t: "Sing along", go(s, h) { capBond(s, 6); return `You know more of the words than they'd expected. ${h.gain(s, { renown: 2 })}.`; } },
    { t: "Ban it", go(s, h) { capBond(s, -4); return "They sing it quietly now, which is worse."; } }
  ] });
ev({ id: "ford_flood", cd: 16, when: s => T(s) >= 1 && s.season === 0, title: s => `${BL.home(s).river.replace(/^t/, "T")} in flood`,
  text: "The ford at {battle} is a brown torrent. Your contract wants you on the far side by the new moon.",
  choices: [
    { t: "Cross anyway", hint: s => `It could cost ${fmt(g(s, 5))} gold.`, go(s, h) { if (h.chance(s, 0.5)) return "You lose a cart, but no men."; const n = loseMen(s, 0.03); return `The river takes ${fmt(n)} men and the pay chest's lid. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 5)) })}.`; } },
    { t: "Build rafts", hint: s => `${fmt(g(s, 6))} gold.`, req: pay(s => g(s, 6)), go(s, h) { return `Slow, wet, safe. ${h.gain(s, { gold: -g(s, 6) })}.`; } },
    { t: "Wait for the water to drop", go(s, h) { return `You're late, and they pay you less. ${h.gain(s, { food: -20, renown: -1 })}.`; } }
  ] });
ev({ id: "blood_brothers", cd: 20, when: s => T(s) >= 2 && co(s), title: "Brothers in blood",
  text: "Two of your men, the Hask brothers, have been feuding since one married the other's girl. This morning one has a knife in his boot.",
  choices: [
    { t: "Let them settle it in the ring", go(s, h) { return h.chance(s, 0.5) ? `One dies. The other fights like a madman for a year. ${h.gain(s, { renown: 1 })}.` : "They beat each other bloody and get drunk together after."; } },
    { t: "Put them in different companies", go: () => "Simple. They hate you a little, instead of each other." },
    { t: "Make them stand watch together for a month", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) { capBond(s, 4); return "By the end of it they're finishing each other's sentences."; } return "One of them doesn't come back from watch."; } }
  ] });
ev({ id: "bard", cd: 18, when: s => s.renown >= 20, title: "A bard wants your story",
  text: "Merrit the Tongue has sung for two kings and a Hierarch. He'll sing about you, for a fee, and make it worth hearing.",
  choices: [
    { t: "Pay for a heroic version", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { return `In the song you killed a giant. It's sung from Brightwater to the Teeth. ${h.gain(s, { gold: -g(s, 8), renown: 6 })}.`; } },
    { t: "Tell him the truth", go(s, h) { return `The truth is less popular, but some like it better. ${h.gain(s, { renown: 2 })}.`; } },
    { t: "Throw him out", go: () => "He writes a different song about you. It's catchy." }
  ] });
ev({ id: "hedge_knight", cd: 20, when: s => T(s) >= 1 && T(s) <= 4, title: "A sword for hire",
  text: s => `Ser ${D(s, C.NAMES.m, 3)} of nowhere in particular has a good horse, a bad cough and nine lances who'll follow him anywhere that pays.`,
  choices: [
    { t: "Hire his lances", hint: s => `${fmt(g(s, 12))} gold.`, req: pay(s => g(s, 12)), go(s, h) { s.gold -= g(s, 12); return `${h.hireFree(s, "cavalry", 10, `Ser ${D(s, C.NAMES.m, 3)}'s Lances`)} (−${fmt(g(s, 12))} gold)`; } },
    { t: "Buy him a meal", go: () => "He eats, coughs, and rides on." }
  ] });
ev({ id: "escort_job", cd: 10, when: s => T(s) <= 2, title: "A quick job",
  text: "A spice merchant needs someone to walk his mule to Brindle. Two days. He looks nervous.",
  choices: [
    { t: "Take it", go(s, h) { if (h.chance(s, 0.6)) return `Two days of nothing. ${h.gain(s, { gold: g(s, 6) })}.`; h.fight(s, "bandit", 1, "On the second day you find out why he was nervous.", "escort_job"); return ""; } },
    { t: "Ask why he's nervous", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.3 + st(s, "cunning") * 0.03)) return `There's a price on his head in Brindle for short-weighting. You sell that to the Brindle reeve instead. ${h.gain(s, { gold: g(s, 4) })}.`; return "He swears it's nothing. You don't like his eyes, and walk away."; } }
  ],
  after: (s, h, r) => r === "won" ? `He pays double, shaking. ${h.gain(s, { gold: g(s, 12), renown: 1 })}.` : `They take the mule and the spice. He doesn't pay. ${h.gain(s, { hp: -5 })}.` });

STAGE = 2;
/* ================= Stage 2: the land (holdings, harvests, peasants, laws) ================= */
const LAND = s => T(s) >= 4 && direct(s).length > 0;
const H1 = (s, k = 0) => D(s, direct(s), k);
const R1 = (s, k = 0) => s.realm.hold[H1(s, k)];
const scar = (s, id, n) => BL.scar(s, id, n);
const law = s => s.realm.laws;
ev({ id: "boundary_stone", cd: 16, when: LAND, title: "The moved stone",
  text: s => `Two villages under ${hm(H1(s))} come to blows over a boundary stone that walked forty paces in the night. Each swears the other moved it.`,
  choices: [
    { t: "Split the difference", go(s, h) { return `Both villages hate the ruling equally, which is justice of a kind. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Dig for the old post-hole", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.025)) return `You find it, and the liars. ${h.gain(s, { renown: 3 })}.`; return "The ground tells you nothing. You split it anyway, and look foolish."; } },
    { t: "Take the strip for yourself", go(s, h) { scar(s, H1(s), 0.02); return `A neat new field for your table. ${h.gain(s, { gold: g(s, 6), infamy: 1 })}.`; } }
  ] });
ev({ id: "mill_price", cd: 18, when: LAND, title: "The miller's thumb",
  text: s => `The peasants of ${hm(H1(s))} say the miller takes one sack in five for grinding. He says it's custom. It's your mill.`,
  choices: [
    { t: "Fix it at one in ten", hint: s => `${fmt(g(s, 4))} gold.`, req: s => s.gold < g(s, 4) ? "Not enough gold." : null, go(s, h) { return `The miller sulks. The villages bless your name at harvest. ${h.gain(s, { gold: -g(s, 4), renown: 2 })}.`; } },
    { t: "Keep the custom", go(s, h) { return `${h.gain(s, { gold: g(s, 4) })}. Mills have always been cruel.`; } },
    { t: "Put the miller in the stocks", go(s, h) { return `They pelt him with his own flour. ${h.gain(s, { renown: 1, infamy: 1 })}.`; } }
  ] });
ev({ id: "harvest_home", cd: 8, when: s => LAND(s) && s.season === 2 && s.realm.harvest >= 3, title: "Harvest home",
  text: "The barns are full and the last sheaf is dressed as a girl in ribbons. The villages want their lord at the harvest supper.",
  choices: [
    { t: "Throw a supper for every village", hint: "Food, for love.", go(s, h) { for (const id of direct(s)) scar(s, id, -0.02); return `Your people eat your beef and sing your name. ${h.gain(s, { food: -60, renown: 3 })}.`; } },
    { t: "Sell the surplus to Saltreach", go(s, h) { return `${h.gain(s, { gold: g(s, 15) })}. The barges go downriver heavy.`; } },
    { t: "Store it against a bad year", go(s, h) { return `You sleep better for hearing the rats complain. ${h.gain(s, { food: 80 })}.`; } }
  ] });
ev({ id: "blight_year", cd: 8, when: s => LAND(s) && s.realm.harvest <= 1, title: "Black ears in the wheat",
  text: "The blight has come. The ears are black and the villagers are boiling nettles. By midwinter they'll be eating the seed corn.",
  choices: [
    { t: "Buy grain from the river lords", hint: s => `${fmt(g(s, 25))} gold.`, req: pay(s => g(s, 25)), go(s, h) { hop(s, "talbrook", 2); return `The barges come up ${BL.home(s).river}. Nobody starves. ${h.gain(s, { gold: -g(s, 25), food: 120, renown: 2 })}.`; } },
    { t: "Open your own stores", go(s, h) { return `Your granary empties and your villages live. ${h.gain(s, { food: -Math.min(s.food, 100), renown: 3 })}.`; } },
    { t: "Let them fend for themselves", go(s, h) { for (const id of direct(s)) scar(s, id, 0.05); h.chron(s, "Let the villages starve in the blight year."); return `They do, mostly. Some of them die doing it. ${h.gain(s, { infamy: 2 })}.`; } }
  ] });
ev({ id: "poacher", cd: 12, when: LAND, title: "Your deer",
  text: s => `Your foresters bring in a man from ${hm(H1(s))} with one of your deer across his shoulders. He has six children, he says. The law says the hand that took it.`,
  choices: [
    { t: "Take the hand", go(s, h) { return `The law is the law. ${h.gain(s, { infamy: 1, renown: law(s).justice === "harsh" ? 1 : -1 })}.`; } },
    { t: "Fine him a season's work", go(s, h) { return "He works your fields for a season. His children eat your deer."; } },
    { t: "Let him keep it", go(s, h) { return `Word goes round. Next month there are three poachers. ${h.gain(s, { renown: 2 })}.`; } }
  ] });
ev({ id: "castellan_skim", cd: 16, when: s => LAND(s) && direct(s).some(id => s.realm.hold[id].cast), title: "The castellan's ledgers",
  text: s => { const id = direct(s).find(x => s.realm.hold[x].cast); return `Your clerk has been through ${s.realm.hold[id].cast.name}'s ledgers at ${hm(id)}. The numbers don't add up, and they don't add up in one direction.`; },
  choices: [
    { t: "Make him pay it back", go(s, h) { const r = s.realm.hold[direct(s).find(x => s.realm.hold[x].cast)]; r.cast.bond = clamp((r.cast.bond || 40) - 10, 0, 100); return `He pays, sullen. ${h.gain(s, { gold: g(s, 12) })}.`; } },
    { t: "Dismiss him", go(s, h) { const r = s.realm.hold[direct(s).find(x => s.realm.hold[x].cast)]; const n = r.cast.name; r.cast = null; return `${n} rides off with whatever he hid. The keep has no castellan now.`; } },
    { t: "Let it go: everyone skims", go(s, h) { const r = s.realm.hold[direct(s).find(x => s.realm.hold[x].cast)]; r.cast.greedy = 1; return "He knows you know. He takes a little more next year."; } }
  ] });
ev({ id: "castellan_wed", once: 1, when: s => LAND(s) && direct(s).some(id => s.realm.hold[id].cast), title: "A castellan in love",
  text: s => `${s.realm.hold[direct(s).find(x => s.realm.hold[x].cast)].cast.name} asks your leave to marry a tanner's daughter. It's beneath him, and he knows it.`,
  choices: [
    { t: "Give your blessing, and a gift", hint: s => `${fmt(g(s, 5))} gold.`, req: pay(s => g(s, 5)), go(s, h) { const r = s.realm.hold[direct(s).find(x => s.realm.hold[x].cast)]; r.cast.bond = clamp((r.cast.bond || 40) + 25, 0, 100); return `He'd hold the walls against the sea for you now. ${h.gain(s, { gold: -g(s, 5) })}.`; } },
    { t: "Forbid it", go(s, h) { const r = s.realm.hold[direct(s).find(x => s.realm.hold[x].cast)]; r.cast.bond = clamp((r.cast.bond || 40) - 20, 0, 100); return "He bows very low and says nothing at all."; } }
  ] });
ev({ id: "town_fire", cd: 20, when: s => LAND(s) && direct(s).some(id => C.HOLDINGS[id].kind === "town"), title: "Fire in the lanes",
  text: s => `Half the thatched lanes of ${hm(direct(s).find(id => C.HOLDINGS[id].kind === "town"))} burned last night. The rest stinks of wet ash and the people are sleeping in the square.`,
  choices: [
    { t: "Pay to rebuild, in stone this time", hint: s => `${fmt(g(s, 30))} gold.`, req: pay(s => g(s, 30)), go(s, h) { return `Stone lanes, tile roofs. It'll never burn like that again. ${h.gain(s, { gold: -g(s, 30), renown: 3 })}.`; } },
    { t: "Lend them timber from your forests", hint: s => `${fmt(g(s, 6))} gold.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { scar(s, direct(s).find(id => C.HOLDINGS[id].kind === "town"), 0.04); return `They rebuild, in thatch again. ${h.gain(s, { gold: -g(s, 6) })}.`; } },
    { t: "Hang whoever started it", go(s, h) { scar(s, direct(s).find(id => C.HOLDINGS[id].kind === "town"), 0.08); return `A baker's boy. The town watches him swing and goes back to sleeping in the square. ${h.gain(s, { infamy: 1 })}.`; } }
  ] });
ev({ id: "sweating_sickness", cd: 24, when: LAND, title: "The sweating sickness",
  text: s => `A sickness at ${hm(H1(s))}: a fever and a sweat, and by evening they're dead. A pedlar brought it, they say.`,
  choices: [
    { t: "Close the gates", hint: s => `Trade stops; the sickness stays in. ${fmt(g(s, 10))} gold.`, go(s, h) { return `It burns out inside the walls. ${h.gain(s, { gold: -g(s, 10) })}. It doesn't reach anywhere else.`; } },
    { t: "Pay physicians and nuns", hint: s => `${fmt(g(s, 15))} gold.`, req: pay(s => g(s, 15)), go(s, h) { church(s, 2); scar(s, H1(s), 0.02); return `They die anyway, but fewer, and cleaner. ${h.gain(s, { gold: -g(s, 15), renown: 2 })}.`; } },
    { t: "Do nothing", go(s, h) { for (const id of direct(s)) scar(s, id, 0.04); return "It walks out of the gates with the carters and visits all your lands."; } }
  ] });
ev({ id: "highwaymen", cd: 16, when: s => LAND(s) && direct(s).some(id => !s.realm.hold[id].trouble), title: "Highwaymen on the king's road",
  text: s => `Carters won't use the road past ${hm(H1(s))} any more. A gang in the woods takes a toll in silver, or in blood.`,
  choices: [
    { t: "Send the garrison", go(s, h) { const r = R1(s); if (h.chance(s, 0.65)) return `They come back with six heads on poles. ${h.gain(s, { renown: 2 })}.`; r.gar = Math.max(0, (r.gar || 0) - 20); return "The garrison walks into an ambush. Twenty don't come back."; } },
    { t: "Pay a bounty per head", hint: s => `${fmt(g(s, 10))} gold.`, req: pay(s => g(s, 10)), go(s, h) { return `Every hungry man in the shire goes hunting. The road clears. ${h.gain(s, { gold: -g(s, 10) })}.`; } },
    { t: "Ignore it", go(s, h) { if (h.chance(s, 0.5)) { BL.startTrouble(s, H1(s), "bandits"); return "They grow bolder."; } return "Carters find another road. Your tolls drop."; } }
  ] });
ev({ id: "tax_petition", cd: 12, when: s => LAND(s) && ["high", "crushing"].includes(law(s).tax), title: "Bread and the tax",
  text: "A delegation of village headmen kneels in your hall with their caps in their hands. They can pay the tax or eat. Not both.",
  choices: [
    { t: "Lower the tax", go(s, h) { const r = BL.setLaw(s, "tax", "normal"); return r && !/can't/.test(r) ? `${r} They weep with relief.` : "The law can't change again this year. You promise them next spring."; } },
    { t: "Waive it for the poorest villages", hint: s => `${fmt(g(s, 8))} gold.`, go(s, h) { return `A small mercy, and they know it's small. ${h.gain(s, { gold: -g(s, 8), renown: 1 })}.`; } },
    { t: "Send them home", go(s, h) { if (h.chance(s, 0.25)) { const id = H1(s); if (!s.realm.hold[id].trouble) BL.startTrouble(s, id, "rebel"); return "One of them doesn't go home. He goes to the woods, and others follow."; } return "They go, and they remember."; } }
  ] });
ev({ id: "mine_collapse", cd: 24, when: s => LAND(s) && BL.hasBuilding(s, "mine"), title: "The mine fell in",
  text: "A gallery in your mine collapsed this morning. There are men alive under the rock; you can hear them knocking.",
  choices: [
    { t: "Dig them out, whatever it costs", hint: s => `${fmt(g(s, 12))} gold.`, req: pay(s => g(s, 12)), go(s, h) { return `Three days. Eleven men come up blinking into the light. The miners will follow you into the earth now. ${h.gain(s, { gold: -g(s, 12), renown: 3 })}.`; } },
    { t: "Seal it and open a new face", go(s, h) { return `The knocking stops on the second day. ${h.gain(s, { infamy: 1 })}.`; } }
  ] });
ev({ id: "short_weights", cd: 16, when: s => LAND(s) && BL.hasBuilding(s, "market"), title: "Short weights",
  text: "Your market reeve has caught a foreign cloth merchant with a crooked measuring rod. He trades with half the realm.",
  choices: [
    { t: "Fine him heavily", go(s, h) { return `${h.gain(s, { gold: g(s, 15) })}. He pays and keeps trading, more carefully.`; } },
    { t: "Expel him from the market", hint: s => `${fmt(g(s, 4))} gold.`, go(s, h) { return `Honest weights, fewer merchants. ${h.gain(s, { renown: 1, gold: -g(s, 4) })}.`; } },
    { t: "Take a cut to forget it", go(s, h) { return `He pays without being asked how much. ${h.gain(s, { gold: g(s, 10), infamy: 1 })}.`; } }
  ] });
ev({ id: "bridge_plea", once: 1, when: LAND, title: "A bridge at {river}",
  text: "The ferryman drowned again, and with him a bride on the way to her wedding. The villages beg you for a bridge.",
  choices: [
    { t: "Build it in stone", hint: s => `${fmt(g(s, 40))} gold.`, req: pay(s => g(s, 40)), go(s, h) { s.flags.kessBridge = 1; h.chron(s, root.BL.htext(s, "Built a stone bridge over {river}.")); for (const id of direct(s)) scar(s, id, -0.02); return `They carve your arms in the keystone. ${h.gain(s, { gold: -g(s, 40), renown: 6 })}.`; } },
    { t: "Find a new ferryman", go: () => "The new ferryman can swim, at least." }
  ] });
ev({ id: "wolf_winter", cd: 16, when: s => LAND(s) && s.season === 3, title: "Wolf winter",
  text: s => `The snow is deep and the wolves have come down to ${hm(H1(s))}. They took a shepherd's boy from the fold, and they're bold now.`,
  choices: [
    { t: "Lead the hunt yourself", go(s, h) { h.fight(s, "wildalpha", 0.55, "The pack leader is grey-muzzled and as big as a pony.", "wolf_winter"); return ""; } },
    { t: "Pay a bounty on pelts", hint: s => `${fmt(g(s, 6))} gold.`, req: pay(s => g(s, 6)), go(s, h) { return `${h.gain(s, { gold: -g(s, 6) })}. The pelts pile up in the hall.`; } },
    { t: "Let the villages keep their doors shut", go(s, h) { scar(s, H1(s), 0.03); return "Two more children by spring."; } }
  ],
  after: (s, h, r) => r === "won" ? `You bring back the leader's pelt for the boy's mother. ${h.gain(s, { renown: 4 })}.` : `The pack scatters you, and the snow takes the rest. ${h.gain(s, { hp: -6 })}.` });
ev({ id: "hedge_preacher", cd: 18, when: LAND, title: "A preacher in the hedges",
  text: s => `A barefoot preacher in ${hm(H1(s))} says the lords are thieves and the meek will have their castles. Crowds come to hear him.`,
  choices: [
    { t: "Hang him", go(s, h) { church(s, 2); return `The Church thanks you. The crowds go quiet, and stay that way. ${h.gain(s, { infamy: 2 })}.`; } },
    { t: "Invite him to dinner", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) return `He eats like a starving man and leaves preaching about the one good lord. ${h.gain(s, { renown: 3 })}.`; return "He spits in your soup and preaches about it."; } },
    { t: "Let him preach", go(s, h) { church(s, -3); if (h.chance(s, 0.3)) scar(s, H1(s), 0.03); return "The priests complain. The peasants listen."; } }
  ] });
ev({ id: "false_heir", cd: 30, when: s => LAND(s) && direct(s).length >= 2, title: "The lost son",
  text: s => `A man arrives at ${hm(H1(s, 1))} saying he's the son of the lord who held it before you, smuggled out as a baby. Some of the old servants believe him.`,
  choices: [
    { t: "Have him tested by the old nurse", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.025)) return "She asks him about a birthmark that never existed. He describes it perfectly. He's flogged and sent away."; return "She swears he's the boy. Now you have a problem with a face."; } },
    { t: "Pay him to disappear", hint: s => `${fmt(g(s, 10))} gold.`, req: s => s.gold < g(s, 10) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -g(s, 10) })}. He takes the silver and the road south.`; } },
    { t: "Have him quietly killed", go(s, h) { h.chron(s, "Had a claimant to one of your holdings quietly killed."); return `Nobody asks. ${h.gain(s, { infamy: 3 })}.`; } }
  ] });
ev({ id: "spring_flood", cd: 16, when: s => LAND(s) && s.season === 0, title: "The meadows under water",
  text: s => `The spring melt broke the banks above ${hm(H1(s))}. The low fields are a lake with fence posts in it.`,
  choices: [
    { t: "Dig dykes", hint: s => `${fmt(g(s, 15))} gold. It won't happen again.`, req: pay(s => g(s, 15)), go(s, h) { scar(s, H1(s), -0.03); return `A summer's work. ${h.gain(s, { gold: -g(s, 15) })}.`; } },
    { t: "Let the water go down", go(s, h) { scar(s, H1(s), 0.03); return `It does, in time for a late, thin crop. ${h.gain(s, { food: -20 })}.`; } }
  ] });
ev({ id: "widow_accused", cd: 18, when: s => LAND(s) && law(s).witch === "banned", title: "The widow on the hill",
  text: s => `The villagers of ${hm(H1(s))} have dragged an old widow to your gate. Her neighbour's cow died, and she was seen talking to it. Your law says witches burn.`,
  choices: [
    { t: "Hold a proper trial", go(s, h) { return h.chance(s, 0.6) ? `She's a widow who talks to cows. You send her home. ${h.gain(s, { renown: 1 })}.` : `The witnesses are many and sure. She burns. ${h.gain(s, { suspicion: -3, infamy: 1 })}.`; } },
    { t: "Burn her", go(s, h) { church(s, 3); return `The smoke goes up. Whoever's looking for the real witch looks somewhere else. ${h.gain(s, { suspicion: O(s) ? -6 : 0, infamy: 2 })}.`; } },
    { t: "Hide her in your kitchens", go(s, h) { return `She's very grateful and very odd. ${h.gain(s, { suspicion: O(s) ? 3 : 0 })}.`; } }
  ] });
ev({ id: "new_fields_tithe", cd: 20, when: s => LAND(s) && s.crown, title: "A tithe on the new fields",
  text: "The abbot says the Church is owed a tenth of the fields you cleared last year. You say they didn't exist when the old grant was written.",
  choices: [
    { t: "Pay it", hint: s => `${fmt(g(s, 8))} gold.`, req: s => s.gold < g(s, 8) ? "Not enough gold." : null, go(s, h) { church(s, 5); return `${h.gain(s, { gold: -g(s, 8) })}. The abbot blesses your harvest.`; } },
    { t: "Pay half and talk", hint: s => `Presence. ${fmt(Math.min(s.gold, g(s, 4)))} gold, one way or the other.`, go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) { church(s, 2); return `He takes half and calls it charity. ${h.gain(s, { gold: -g(s, 4) })}.`; } church(s, -2); return `He takes half and calls you a thief. ${h.gain(s, { gold: -g(s, 4) })}.`; } },
    { t: "Refuse", go(s, h) { church(s, -6); return "The abbot writes to the Hierarch. You know because he tells you."; } }
  ] });
ev({ id: "able_reeve", once: 1, when: LAND, title: "A reeve with ideas",
  text: s => `${nm(s, 5, "f")}, a reeve's widow from ${hm(H1(s))}, says she can raise your rents a tenth without a single family going hungry. She wants a cut.`,
  choices: [
    { t: "Hire her", go(s, h) { s.flags.reeve = 1; return `She's as good as her word. Better. ${h.gain(s, { gold: g(s, 25) })}.`; } },
    { t: "Steal the idea", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.3 + st(s, "cunning") * 0.03)) return `Your steward copies her method. ${h.gain(s, { gold: g(s, 15) })}.`; return "Your steward makes a mess of it."; } },
    { t: "Send her home", go: () => "She goes to work for someone else." }
  ] });
ev({ id: "levy_dodgers", cd: 14, when: s => LAND(s) && law(s).levy === "heavy", title: "Men in the woods",
  text: "Whole villages have hidden their sons in the forest rather than send them to your levy.",
  choices: [
    { t: "Drag them out", go(s, h) { scar(s, H1(s), 0.03); return `Your sergeants come back with a column of sullen boys. ${h.gain(s, { infamy: 1 })}.`; } },
    { t: "Pardon them, this once", go(s, h) { return `${h.gain(s, { renown: 1 })}. They come out, slowly.`; } },
    { t: "Offer silver to volunteers", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { s.pool.infantry = (s.pool.infantry || 0) + 60; return `Volunteers queue for the silver. ${h.gain(s, { gold: -g(s, 8) })}.`; } }
  ] });
ev({ id: "salt_dear", cd: 24, when: LAND, title: "Salt at a crown a pound",
  text: "The salt barges haven't come up {river} in a month. Without salt there's no keeping meat through winter.",
  choices: [
    { t: "Buy from Saltreach at any price", hint: s => `${fmt(g(s, 12))} gold.`, req: pay(s => g(s, 12)), go(s, h) { hop(s, "skarde", 2); return `The Skardes are delighted to help. ${h.gain(s, { gold: -g(s, 12), food: 40 })}.`; } },
    { t: "Ration it", hint: "40 food spoils.", go(s, h) { return `A hungry winter, but nobody starves. ${h.gain(s, { food: -40 })}.`; } }
  ] });
ev({ id: "two_headed_calf", cd: 30, when: LAND, title: "A calf with two heads",
  text: s => `A calf with two heads was born at ${hm(H1(s))}. It lived an hour. The village is sure it means the end of the world, or at least of your rule.`,
  choices: [
    { t: "Have a priest bless the village", hint: s => `${fmt(g(s, 2))} gold.`, req: s => s.gold < g(s, 2) ? "Not enough gold." : null, go(s, h) { church(s, 1); return `${h.gain(s, { gold: -g(s, 2) })}. The world doesn't end.`; } },
    { t: "Say it means two good harvests", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) return `They like that better. ${h.gain(s, { renown: 1 })}.`; return "They don't believe you."; } },
    { t: "Buy it for your hall", go(s, h) { return `Pickled in a jar, it becomes the most famous thing in your keep. ${h.gain(s, { renown: 1, gold: -1 })}.`; } }
  ] });
ev({ id: "soldier_killed_farmer", cd: 18, when: s => LAND(s) && direct(s).some(id => s.realm.hold[id].gar > 0), title: "Blood on the cobbles",
  text: s => `A drunk soldier from your garrison at ${hm(H1(s))} killed a farmer in a quarrel over a girl. The village wants him hanged. His mates want him freed.`,
  choices: [
    { t: "Hang him", go(s, h) { return `The village is satisfied. The garrison is quiet for a month. ${h.gain(s, { renown: 2 })}.`; } },
    { t: "Pay the blood price", hint: s => `${fmt(g(s, 6))} gold.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -g(s, 6) })}. The widow takes it, because what else can she do.`; } },
    { t: "Send him to the Teeth", go: () => "He'll serve on the northern watch until he dies. Everyone's equally unhappy." }
  ] });
ev({ id: "orphans_abbess", cd: 20, when: LAND, title: "The abbess's orphans",
  text: "Mother Hildred keeps forty orphans in a house with a leaking roof. She asks for a roof, and bread, and a little more.",
  choices: [
    { t: "Pay for a new house", hint: s => `${fmt(g(s, 12))} gold.`, req: pay(s => g(s, 12)), go(s, h) { church(s, 4); return `The children sing for you on the feast of Saint Odile. ${h.gain(s, { gold: -g(s, 12), renown: 3, suspicion: -2 })}.`; } },
    { t: "Send bread", go(s, h) { church(s, 1); return `The abbess counts the loaves, and then the orphans. ${h.gain(s, { food: -15 })}.`; } },
    { t: "Take the oldest boys for your levy", go(s, h) { s.pool.infantry = (s.pool.infantry || 0) + 15; return `Mother Hildred curses you to your face. ${h.gain(s, { infamy: 1 })}.`; } }
  ] });
ev({ id: "smugglers", cd: 18, when: LAND, title: "Lights on the river",
  text: s => `Your watchmen at ${hm(H1(s))} keep seeing lights on the river at night. Smugglers, running Skarde wine past the tolls.`,
  choices: [
    { t: "Take a quiet cut", go(s, h) { s.flags.smugglers = 1; return `${h.gain(s, { gold: g(s, 10) })}. The lights keep moving.`; } },
    { t: "Ambush them", go(s, h) { return h.chance(s, 0.6) ? `You seize a barge and forty casks. ${h.gain(s, { gold: g(s, 12), renown: 1 })}.` : "They saw you coming. The lights move further down the river."; } },
    { t: "Let them be", go: () => "Wine's cheap in your villages this year." }
  ] });
ev({ id: "cracked_wall", cd: 24, when: s => LAND(s) && direct(s).some(id => BL.wallsOf(s, id) >= 2), title: "A crack in the curtain wall",
  text: s => `Your mason shows you a crack in the wall at ${hm(direct(s).find(id => BL.wallsOf(s, id) >= 2))}, wide enough for a fist. "Frost," he says. "And the old lord's cheap mortar."`,
  choices: [
    { t: "Repair it properly", hint: s => `${fmt(g(s, 15))} gold.`, req: pay(s => g(s, 15)), go(s, h) { return `${h.gain(s, { gold: -g(s, 15) })}. Solid as the day it was built.`; } },
    { t: "Patch it", hint: s => `It could cost ${fmt(g(s, 3))} gold.`, go(s, h) { if (h.chance(s, 0.3)) { const r = s.realm.hold[direct(s).find(id => BL.wallsOf(s, id) >= 2)]; r.walls = Math.max(1, BL.wallsOf(s, direct(s).find(id => BL.wallsOf(s, id) >= 2)) - 1); return "The patch holds until the first hard frost. Then a whole stretch falls into the ditch. (Walls down a level.)"; } return `${h.gain(s, { gold: -g(s, 3) })}. It holds, for now.`; } }
  ] });
ev({ id: "census", once: 1, when: s => LAND(s) && direct(s).length >= 2, title: "Counting heads",
  text: "Your clerk wants to count every hearth in your lands: who owes what, who can hold a spear. The peasants think a census means a new tax.",
  choices: [
    { t: "Do it", hint: s => `${fmt(g(s, 10))} gold. More levies, angrier villages.`, req: pay(s => g(s, 10)), go(s, h) { for (const id of direct(s)) { s.realm.hold[id].levy = Math.round(s.realm.hold[id].levy * 1.06); scar(s, id, 0.01); } return `You find six hundred households nobody knew about. ${h.gain(s, { gold: -g(s, 10) })}.`; } },
    { t: "Don't", go: () => "Some things are better not counted." }
  ] });
ev({ id: "dry_summer", cd: 16, when: s => LAND(s) && s.season === 1, title: "The wells run dry",
  text: "No rain since the spring. The village wells are mud, and the women walk two miles to the river with buckets.",
  choices: [
    { t: "Pay for deeper wells", hint: s => `${fmt(g(s, 10))} gold.`, req: pay(s => g(s, 10)), go(s, h) { return `Diggers find sweet water forty feet down. ${h.gain(s, { gold: -g(s, 10), renown: 2 })}.`; } },
    { t: "Lead the rain procession", go(s, h) { church(s, 2); return h.chance(s, 0.4) ? `It rains that night. You're a saint now, apparently. ${h.gain(s, { renown: 3 })}.` : "It doesn't rain. You get very hot."; } },
    { t: "Wait for the autumn rains", go(s, h) { return `They come. Nobody thanks you for the rain. ${h.gain(s, { food: -30 })}.`; } }
  ] });

STAGE = 3;
/* ================= Stage 3: court and the great houses ================= */
const CT = s => T(s) >= 4 && s.court && s.realm;
const seat = (s, k) => s.court && s.court.seats[k] && !(BL.absent && BL.absent(s.court.seats[k])) ? s.court.seats[k] : null;
const who = (s, k, yours, or) => seat(s, k) ? yours : or;   // an officer you haven't got doesn't speak up
const seated = s => s.court ? Object.keys(s.court.seats).filter(k => s.court.seats[k]) : [];
const sop = (s, k, n) => { const c = seat(s, k); if (c) c.op = clamp((c.op || 40) + n, 0, 100); };
const wall = s => (s.court ? s.court.wall.filter(w => here(w) && !(BL.postOf && BL.postOf(s, w) === "away")) : []);
const W1 = (s, k = 0) => D(s, wall(s), k);
const wbond = (w, n) => { if (w) w.bond = clamp((w.bond || 0) + n, 0, 100); };
const SL = (s, k = 0) => D(s, sworn(s), k);
const HX = (s, k = 0) => anyHouse(s, k);
const atWar = s => Object.keys(C.HOUSES).filter(h => s.realm.houses[h] && s.realm.houses[h].war);
const KING = s => s.crown && s.title < 6 && !s.crown.vacant && s.crown.king ? s.crown.king.name : null;
const KH = s => s.crown && s.crown.house;
ev({ id: "envoy_falcon", cd: 16, when: CT, title: "A gift from the river",
  text: s => `An envoy of House ${HN(HX(s))} brings you a white gyrfalcon in a silver hood. A gift, he says, from ${HEAD(HX(s))}, who hopes you'll remember it.`,
  choices: [
    { t: "Accept it graciously", go(s, h) { hop(s, HX(s), 5); return `You fly it the next morning. It kills a heron in one stoop. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Send back a better gift", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { hop(s, HX(s), 9); return `A Brindle warhorse goes the other way. They'll talk about your manners. ${h.gain(s, { gold: -g(s, 8) })}.`; } },
    { t: "Ask what they want", go(s, h) { hop(s, HX(s), -2); return "The envoy smiles thinly. \"Only your friendship, my lord.\" Which means something later."; } }
  ] });
ev({ id: "king_summons", cd: 16, when: s => CT(s) && KING(s), title: "The king's summons",
  text: s => `${KING(s)} summons ${/^Queen /.test(KING(s)) ? "her" : "his"} lords to Kingsreach for the spring court. Everyone who matters will be there; everyone who isn't will be talked about.`,
  choices: [
    { t: "Go, and dress the part", hint: s => `${fmt(g(s, 15))} gold.`, req: pay(s => g(s, 15)), go(s, h) { hop(s, KH(s), 6); return `You're seen, and seen well. The king remembers your name. ${h.gain(s, { gold: -g(s, 15), renown: 4 })}.`; } },
    { t: "Go, plainly", go(s, h) { hop(s, KH(s), 2); return `The courtiers snigger at your boots. The king doesn't. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Send your regrets", go(s, h) { hop(s, KH(s), -5); return "Your empty chair is noticed."; } }
  ] });
ev({ id: "war_tax", cd: 20, when: s => CT(s) && KING(s), title: "The king's war tax",
  text: s => `${KING(s)} wants a scutage from every lord: silver instead of swords, for a war you've never heard of.`,
  choices: [
    { t: "Pay it", hint: s => `${fmt(g(s, 20))} gold.`, req: s => s.gold < g(s, 20) ? "Not enough gold." : null, go(s, h) { hop(s, KH(s), 5); return `${h.gain(s, { gold: -Math.min(s.gold, g(s, 20)) })}. The royal clerk writes your name in the good column.`; } },
    { t: "Pay half and plead a bad year", hint: s => `Cunning. ${fmt(Math.min(s.gold, g(s, 10)))} gold, one way or the other.`, go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.02)) return `They accept it. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 10)) })}.`; hop(s, KH(s), -4); return `The clerk has seen your granaries. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 10)) })}.`; } },
    { t: "Refuse", go(s, h) { hop(s, KH(s), -10); return "The royal house won't forget it."; } }
  ] });
ev({ id: "precedence", cd: 16, when: s => CT(s) && sworn(s).length >= 2, title: "Above the salt",
  text: s => `${LORD(s, SL(s)).name} and ${LORD(s, SL(s, 1)).name} both claim the seat at your right hand at dinner. Neither will sit until you decide.`,
  choices: s => SL(s) === SL(s, 1) ? [{ t: "Seat yourself between them", go: () => "Awkward, but it works." }] : [
    { t: s => `Seat ${LORD(s, SL(s)).name}`, go(s, h) { lop(s, SL(s), 6); lop(s, SL(s, 1), -6); return "One lord glows; the other eats nothing."; } },
    { t: s => `Seat ${LORD(s, SL(s, 1)).name}`, go(s, h) { lop(s, SL(s, 1), 6); lop(s, SL(s), -6); return "One lord glows; the other eats nothing."; } },
    { t: "Seat your spymaster there instead", show: s => !!seat(s, "spymaster"), go(s, h) { lop(s, SL(s), -2); lop(s, SL(s, 1), -2); return "Both lords are insulted together, which makes them friends."; } }
  ] });
ev({ id: "spouse_insulted", cd: 24, when: s => CT(s) && spouse(s) && sworn(s).length, title: "Wine and a loose tongue",
  text: s => `Deep in the cups, ${LORD(s, SL(s)).name} says something about ${spouse(s).name} that the whole hall hears.`,
  choices: [
    { t: "Demand an apology, on bended knee", go(s, h) { lop(s, SL(s), -8); sp(s, 8); return "The apology comes, on one knee, and will never be forgiven."; } },
    { t: s => LORD(s, SL(s)).sex === "f" ? "Challenge her" : "Challenge him", go(s, h) { h.fight(s, "knight", 0.8, "In the yard, with blunted swords that aren't quite blunt enough.", "spouse_insulted", { risk: 0.06, as: LORD(s, SL(s)).name }); return ""; } },
    { t: "Laugh it off", go(s, h) { sp(s, -10); return `${spouse(s).name} doesn't laugh.`; } }
  ],
  after: (s, h, r) => { sp(s, r === "won" ? 12 : 4); lop(s, SL(s), r === "won" ? -4 : 2); return r === "won" ? `Your opponent yields, bloody and sober. ${h.gain(s, { renown: 3 })}.` : `You're bested, and get an apology anyway. ${h.gain(s, { renown: -1 })}.`; } });
ev({ id: "debase_coin", once: 1, when: s => CT(s) && seat(s, "treasurer"), title: "A little less silver",
  text: s => `${seat(s, "treasurer").name} has an idea: mint your pennies with a little less silver in them. "Nobody weighs them for years."`,
  choices: [
    { t: "Do it", go(s, h) { s.flags.debased = s.turn; h.chron(s, "Debased the coin."); return `${h.gain(s, { gold: g(s, 40) })}. In two years, every merchant in the realm weighs your coin twice.`; } },
    { t: "Refuse, and say why", go(s, h) { sop(s, "treasurer", -3); return `${h.gain(s, { renown: 1 })}. Honest money.`; } }
  ] });
ev({ id: "border_raid_offer", cd: 16, when: s => CT(s) && seat(s, "marshal") && atWar(s).length, title: "The marshal's raid",
  text: s => `${seat(s, "marshal").name} wants to burn House ${HN(atWar(s)[0])}'s granaries before the harvest. "Their army eats bread too."`,
  choices: [
    { t: "Do it", go(s, h) { hop(s, atWar(s)[0], -6); return h.chance(s, 0.7) ? `The sky is orange for three nights. ${h.gain(s, { food: 30, infamy: 1, renown: 1 })}.` : `They were waiting. ${fmt(loseMen(s, 0.02))} men don't come back.`; } },
    { t: "No: we fight soldiers, not farmers", go(s, h) { sop(s, "marshal", -4); return `He puts the map away, slowly. ${h.gain(s, { renown: 1 })}.`; } }
  ] });
ev({ id: "intercepted_letter", cd: 18, when: s => CT(s) && seat(s, "spymaster") && sworn(s).length, title: "A letter that wasn't for you",
  text: s => `${seat(s, "spymaster").name} lays a letter on your table, the seal carefully lifted. ${LORD(s, SL(s)).name}, writing to House ${HN(HX(s))}, about "the day things change".`,
  choices: [
    { t: "Confront him with it", go(s, h) { lop(s, SL(s), -10); return "White, then red, then a sworn oath it was a joke. More careful from now on."; } },
    { t: "Reseal it and send it on", hint: "Keep it in the ledger.", go(s, h) { ledger(s, { kind: "secret", hold: SL(s), desc: `${LORD(s, SL(s)).name} wrote treason to House ${HN(HX(s))}.` }); return "It goes on its way. You keep a copy."; } },
    { t: "Burn it", go: () => "Some things you'd rather not know. Yet." }
  ] });
ev({ id: "noble_crime", cd: 18, when: s => CT(s) && sworn(s).length, title: "The lord's son",
  text: s => `A miller's daughter says the son of ${LORD(s, SL(s)).name} forced her. Half the village saw him ride away. The family asks you to remember who your friends are.`,
  choices: [
    { t: "Try him like anyone", go(s, h) { lop(s, SL(s), -15); return `He's flogged and fined, and his family never forgets it. The villages never forget it either. ${h.gain(s, { renown: 4 })}.`; } },
    { t: "Make him pay her family", go(s, h) { lop(s, SL(s), -3); return `Silver changes hands. Nobody is happy. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Send her home", go(s, h) { lop(s, SL(s), 6); return `${h.gain(s, { infamy: 2 })}. The family is grateful. She drowns herself in the millrace at midsummer.`; } }
  ] });
ev({ id: "old_chronicle", once: 1, when: s => CT(s) && (seat(s, "scholar") || BL.hasBuilding(s, "library")), title: "An old chronicle",
  text: s => who(s, "scholar", "Your scholar", "Whoever keeps your library") + " finds a chronicle in a monastery cellar. It says your family name is older than you thought, or it could, with a little ink.",
  choices: [
    { t: "Publish it as it is", go(s, h) { return `Your line goes back to a sheep thief in the old king's time. People like you more for it. ${h.gain(s, { renown: 2 })}.`; } },
    { t: "Improve it", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.35 + st(s, "cunning") * 0.03)) return `Now your line goes back to the first kings of Thalmere. ${h.gain(s, { renown: 6 })}.`; return `A herald spots the fresh ink. You're a laughing stock for a season. ${h.gain(s, { renown: -4 })}.`; } }
  ] });
ev({ id: "minor_bride", cd: 24, when: s => CT(s) && wall(s).length, title: "A bride for a Pillar",
  text: s => `House ${C.MINOR_SURNAMES ? D(s, C.MINOR_SURNAMES) : "Rook"}, a small house with a big hall, offers a daughter to ${W1(s).name} of your Pillars.`,
  choices: [
    { t: "Bless the match", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { wbond(W1(s), 10); return `${W1(s).name} is married in your chapel. ${h.gain(s, { gold: -g(s, 3) })}.`; } },
    { t: "Refuse: the Pillars marry no one", go(s, h) { wbond(W1(s), -10); return "Your Pillar says nothing, but stands watch differently from then on."; } }
  ] });
ev({ id: "wall_quarrel", cd: 20, when: s => CT(s) && wall(s).length >= 2, title: "Two swords, one insult",
  text: s => `${W1(s).name} and ${W1(s, 1).name} of the Pillars have drawn on each other in the yard. Something about a horse, or a woman, or a word.`,
  choices: s => W1(s) === W1(s, 1) ? [{ t: "Break it up", go: () => "It was a sparring match after all." }] : [
    { t: "Let them fight it out, to first blood", go(s, h) { const w = h.chance(s, 0.5) ? W1(s) : W1(s, 1); wbond(w, -5); return `${w.name} bleeds first and sulks for a month.`; } },
    { t: "Make them stand the same watch", go(s, h) { wbond(W1(s), 3); wbond(W1(s, 1), 3); return "A cold month on the walls together. They come down friends."; } },
    { t: "Punish them both", go(s, h) { wbond(W1(s), -6); wbond(W1(s, 1), -6); return "They take it, and they're quiet."; } }
  ] });
ev({ id: "wall_leave", cd: 20, when: s => CT(s) && wall(s).length, title: "A dying mother",
  text: s => `${W1(s).name} asks for leave: a mother dying in the south, two weeks' ride. The Pillars would be a sword short for a season.`,
  choices: [
    { t: "Go, with my purse", hint: s => `${fmt(g(s, 2))} gold.`, req: s => s.gold < g(s, 2) ? "Not enough gold." : null, go(s, h) { wbond(W1(s), 15); return `${W1(s).name} rides at dawn, and comes back with a look that will follow you anywhere. ${h.gain(s, { gold: -g(s, 2) })}.`; } },
    { t: "The Pillars can't spare you", go(s, h) { wbond(W1(s), -15); return "The mother dies. The Pillar says nothing about it, ever."; } }
  ] });
ev({ id: "house_wedding", cd: 20, when: CT, title: "A wedding at the seat",
  text: s => `House ${HN(HX(s, 2))} marries off an heir at their seat, and the whole realm is invited. Your chair is a good one.`,
  choices: [
    { t: "Go, with a fine gift", hint: s => `${fmt(g(s, 10))} gold.`, req: pay(s => g(s, 10)), go(s, h) { hop(s, HX(s, 2), 8); return `You dance badly and toast well. ${h.gain(s, { gold: -g(s, 10), renown: 2 })}.`; } },
    { t: "Send a gift and stay home", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { hop(s, HX(s, 2), 2); return `It's a good gift. They put it at the back. ${h.gain(s, { gold: -g(s, 3) })}.`; } },
    { t: "Ignore it", go(s, h) { hop(s, HX(s, 2), -5); return "They notice."; } }
  ] });
ev({ id: "house_funeral", cd: 24, when: CT, title: "Black banners",
  text: s => `An old uncle of House ${HN(HX(s, 3))}, who once commanded half their army, has died. The funeral will be long and wet.`,
  choices: [
    { t: "Go, and stand in the rain", go(s, h) { hop(s, HX(s, 3), 6); return `${HEAD(HX(s, 3))} clasps your hand at the graveside. ${h.gain(s, { hp: -3 })}.`; } },
    { t: "Send a letter", go(s, h) { hop(s, HX(s, 3), 1); return "A good letter. Your clerk wrote it."; } }
  ] });
ev({ id: "border_brawl", cd: 16, when: CT, title: "Blood at the border stones",
  text: s => `Your herdsmen and House ${HN(HX(s, 4))}'s fought over a stream at the border. Two of theirs are dead. Their lord wants payment.`,
  choices: [
    { t: "Pay the blood price", hint: s => `${fmt(g(s, 8))} gold.`, req: s => s.gold < g(s, 8) ? "Not enough gold." : null, go(s, h) { hop(s, HX(s, 4), 4); return `${h.gain(s, { gold: -g(s, 8) })}. The stream is shared now.`; } },
    { t: "Demand payment for yours", go(s, h) { hop(s, HX(s, 4), -6); return "Letters go back and forth, colder each time."; } },
    { t: "Meet their lord at the stream", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) { hop(s, HX(s, 4), 8); return "You split a skin of wine on the stones and split the stream with it."; } hop(s, HX(s, 4), -3); return "He brings forty men to a meeting. You leave."; } }
  ] });
ev({ id: "forest_trespass", cd: 18, when: CT, title: "Hounds in your forest",
  text: s => `A hunting party of House ${HN(HX(s, 5))} chased a stag into your forest, killed it and roasted it there. Your foresters watched.`,
  choices: [
    { t: "Protest formally", go(s, h) { hop(s, HX(s, 5), -3); return "They send a haunch back with a letter that's almost an apology."; } },
    { t: "Invite them next time", go(s, h) { hop(s, HX(s, 5), 5); return "They come back with better manners and better wine."; } },
    { t: "Seize their hounds", go(s, h) { hop(s, HX(s, 5), -8); return `Fine hounds, now yours. ${h.gain(s, { renown: 1 })}.`; } }
  ] });
ev({ id: "house_loan", cd: 20, when: s => CT(s) && s.gold >= g(s, 30), title: "A great house is short",
  text: s => `House ${HN(HX(s, 6))} is short of coin: a bad year and a bigger army than they can feed. ${HEAD(HX(s, 6))} asks you for a loan, quietly.`,
  choices: [
    { t: "Lend it", hint: s => `${fmt(g(s, 30))} gold. A favour owed.`, req: s => s.gold < g(s, 30) ? "Not enough gold." : null, go(s, h) { hop(s, HX(s, 6), 10); ledger(s, { kind: "favour", house: HX(s, 6), desc: "You lent them gold in a bad year." }); return `${h.gain(s, { gold: -g(s, 30) })}. They won't forget it.`; } },
    { t: "Lend it at interest", go(s, h) { hop(s, HX(s, 6), 2); return `${h.gain(s, { gold: g(s, 6) })} in interest, paid with a sour face.`; } },
    { t: "Refuse", go(s, h) { hop(s, HX(s, 6), -4); return "They find it elsewhere."; } }
  ] });
ev({ id: "bastard_place", cd: 24, when: s => CT(s) && sworn(s).length, title: "A lord's bastard",
  text: s => `${LORD(s, SL(s)).name}'s bastard son, sixteen and sharp, asks for a place in your household. Keeping him at home means a scene every night.`,
  choices: [
    { t: "Take him as a squire", go(s, h) { lop(s, SL(s), 8); return `He's quick and grateful. ${h.gain(s, { sword: 8 })}.`; } },
    { t: s => who(s, "marshal", "Send him to your marshal", "Send him to your captains"), go(s, h) { lop(s, SL(s), 4); sop(s, "marshal", 2); return "He'll make a soldier."; } },
    { t: "Refuse", go(s, h) { lop(s, SL(s), -3); return "The bastard stays where he is, and so does the scene."; } }
  ] });
ev({ id: "satire", cd: 24, when: CT, title: "A song in the taverns",
  text: s => `A song is going round the taverns about ${s.title >= 6 ? "you" : KING(s) || "the king"}. It's very funny, and very rude, and the poet is in your town.`,
  choices: [
    { t: "Protect the poet", go(s, h) { if (s.title < 6) hop(s, KH(s), -3); return `${h.gain(s, { renown: 2 })}. The taverns love you.`; } },
    { t: "Have him flogged", go(s, h) { if (s.title < 6) hop(s, KH(s), 2); return `${h.gain(s, { infamy: 1 })}. They sing it quieter.`; } },
    { t: "Pay him for a new verse", hint: s => `${fmt(g(s, 2))} gold.`, req: s => s.gold < g(s, 2) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -g(s, 2) })}. The new verse is about your enemies.`; } }
  ] });
ev({ id: "fool", once: 1, when: CT, title: "A fool who isn't",
  text: "A dwarf called Pip asks to be your fool. He juggles badly and says true things at dinner in a way that makes people laugh instead of draw swords.",
  choices: [
    { t: "Take him on", go(s, h) { s.flags.fool = 1; return `Your dinners get louder and more honest. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Send him on", go: () => "He tells you a joke on the way out that you understand three days later." }
  ] });
ev({ id: "velmar_envoy", once: 1, when: s => CT(s) && T(s) >= 5, title: "An envoy from over the sea",
  text: s => "An envoy from the Free Cities of Velmar, across the Narrow Water, arrives with three ships and a letter in a language " + who(s, "scholar", "your scholar", "the priest") + " half reads. They want a friend in Thalmere.",
  choices: [
    { t: "Make a trade pact", go(s, h) { s.flags.velmar = 1; return `Velmari silk and glass come up the rivers with your seal on them. ${h.gain(s, { gold: g(s, 20), renown: 2 })}.`; } },
    { t: "Ask about their wars", go(s, h) { return `You learn about galleys and sea-fire and a war that's been going for sixty years. ${h.gain(s, { gen: 30 })}.`; } },
    { t: "Send them home", go: () => "They sail on to someone else's harbour." }
  ] });
ev({ id: "bribe_treasurer", cd: 24, when: s => CT(s) && seat(s, "treasurer"), title: "Silver for your treasurer",
  text: s => `${seat(s, "treasurer").name} comes to you with a purse. House ${HN(HX(s, 7))} offered it for a look at your accounts.`,
  choices: [
    { t: "Reward the honesty", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { sop(s, "treasurer", 10); return `${h.gain(s, { gold: -g(s, 3) })}. Loyalty is cheap at that.`; } },
    { t: "Send false accounts", go(s, h) { hop(s, HX(s, 7), -2); return "House " + HN(HX(s, 7)) + " now thinks you're broke. That might be useful."; } },
    { t: "Keep the purse", go(s, h) { sop(s, "treasurer", -6); return `${h.gain(s, { gold: g(s, 5) })}. Your treasurer looks at you strangely.`; } }
  ] });
ev({ id: "lords_dispute", cd: 16, when: s => CT(s) && sworn(s).length >= 2, title: "A mill on the boundary",
  text: s => SL(s) === SL(s, 1) ? `${LORD(s, SL(s)).name} wants a mill on a stream ${LORD(s, SL(s)).sex === "f" ? "her" : "his"} neighbour waters cattle from.` : `${LORD(s, SL(s)).name} and ${LORD(s, SL(s, 1)).name} both claim a mill on the stream between their lands. They ask you to judge.`,
  choices: s => SL(s) === SL(s, 1) ? [{ t: BL.asThem(LORD(s, SL(s)), "Let him build"), go(s2) { lop(s2, SL(s2), 4); return BL.asThem(LORD(s2, SL(s2)), "He builds."); } }, { t: "Forbid it", go(s2) { lop(s2, SL(s2), -4); return BL.asThem(LORD(s2, SL(s2)), "He grumbles."); } }] : [
    { t: s => `For ${LORD(s, SL(s)).name}`, go(s, h) { lop(s, SL(s), 7); lop(s, SL(s, 1), -7); return "One lord thanks you. The other counts the insult."; } },
    { t: s => `For ${LORD(s, SL(s, 1)).name}`, go(s, h) { lop(s, SL(s, 1), 7); lop(s, SL(s), -7); return "One lord thanks you. The other counts the insult."; } },
    { t: "Take the mill yourself", go(s, h) { lop(s, SL(s), -4); lop(s, SL(s, 1), -4); return `${h.gain(s, { gold: g(s, 4) })}. They agree on one thing now: you.`; } }
  ] });
ev({ id: "lord_dying", cd: 30, when: s => CT(s) && sworn(s).length, title: "A child lord",
  text: s => `${LORD(s, SL(s)).name} is dying of a wound gone bad. The heir is nine. Somebody will rule ${hm(SL(s))} for ten years.`,
  choices: [
    { t: "Send your own regent", go(s, h) { const L = LORD(s, SL(s)); L.op = clamp(L.op + 10, 0, 100); return `Your man governs well and the boy grows up loyal. ${h.gain(s, { gold: g(s, 6) })}.`; } },
    { t: "Let the family choose a regent", go(s, h) { lop(s, SL(s), 5); return "They choose an aunt, who rules better than anyone expected."; } }
  ] });
ev({ id: "royal_tourney", cd: 20, when: () => false,   // v6.0.0: you can go now (lists.js). Kept for saves closed on it
  title: "The king's tourney",
  text: s => `${KING(s)} holds a tourney at Kingsreach. Every great lord sends a champion.`,
  choices: [
    { t: s => `Send ${W1(s).name}`, go(s, h) { const w = W1(s); if (h.chance(s, 0.25 + (w.sword || 1) * 0.08)) { wbond(w, 8); return `${w.name} unhorses the king's own champion. ${h.gain(s, { renown: 6 })}.`; } return `${w.name} breaks three lances and loses to a Skarde giant. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Send no one", go(s, h) { hop(s, KH(s), -2); return "Your colours are missing from the lists."; } }
  ] });
ev({ id: "royal_office", once: 1, when: s => CT(s) && KING(s) && s.realm.houses[KH(s)] && s.realm.houses[KH(s)].op >= 55, title: "Master of the Horse",
  text: s => `${KING(s)} offers you a court office: Master of the Horse. It pays well and keeps you near the throne, and near the people who watch it.`,
  choices: [
    { t: "Accept", go(s, h) { s.flags.royalOffice = 1; hop(s, KH(s), 6); return `${h.gain(s, { gold: g(s, 20), renown: 4, suspicion: O(s) ? 3 : 0 })}. Every horse in the royal stable is yours to command.`; } },
    { t: "Decline with thanks", go(s, h) { hop(s, KH(s), -2); return "The king is surprised. Kings don't like surprises."; } }
  ] });
ev({ id: "stolen_arms", cd: 30, when: s => CT(s) && s.house, title: "Your arms, on someone else",
  text: s => `A new knight at Brindle has painted his shield with arms suspiciously like House ${s.house.name}'s.`,
  choices: [
    { t: "Complain to the heralds", go(s, h) { return `He repaints, grumbling. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Take it as flattery", go: () => "Imitation, and so on." },
    { t: "Challenge him for it", go(s, h) { h.fight(s, "knight", 0.7, "He's proud of that shield.", "stolen_arms", { risk: 0.05 }); return ""; } }
  ],
  after: (s, h, r) => r === "won" ? `You hang his shield in your hall. ${h.gain(s, { renown: 3 })}.` : `He keeps the shield, and now it's famous. ${h.gain(s, { renown: -2 })}.` });
ev({ id: "below_salt", cd: 20, when: CT, title: "Seated below the salt",
  text: s => `At House ${HN(HX(s, 8))}'s feast you find your place card below a minor knight's. It's no accident.`,
  choices: [
    { t: "Sit, smile and remember", go(s, h) { hop(s, HX(s, 8), -2); return "You smile all night. Your face hurts."; } },
    { t: "Walk out", go(s, h) { hop(s, HX(s, 8), -6); return `${h.gain(s, { renown: 2 })}. The realm hears you won't be slighted.`; } },
    { t: "Swap the cards yourself", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.02)) return `Nobody sees, and the minor knight has a very confusing evening. ${h.gain(s, { renown: 1 })}.`; hop(s, HX(s, 8), -4); return "A servant sees. Everybody knows by dessert."; } }
  ] });
ev({ id: "council_raise", cd: 24, when: s => CT(s) && seated(s).length >= 2, title: "Your council wants more",
  text: "Your councillors come together, which is rare, to ask for higher wages. Their counterparts at Kingsreach earn twice as much.",
  choices: [
    { t: "Pay them more", hint: s => `${fmt(g(s, 10))} gold.`, req: s => s.gold < g(s, 10) ? "Not enough gold." : null, go(s, h) { for (const k of seated(s)) sop(s, k, 8); return `${h.gain(s, { gold: -g(s, 10) })}. A contented council.`; } },
    { t: "Give them land instead of coin", go(s, h) { for (const k of seated(s)) sop(s, k, 5); return "Small manors, small rents, big gratitude."; } },
    { t: "Refuse", go(s, h) { for (const k of seated(s)) sop(s, k, -5); return "They go back to work, slower."; } }
  ] });
ev({ id: "prisoner_plot", cd: 20, when: s => CT(s) && s.court.prisoners.length, title: "A key in the bread",
  text: s => `Your gaoler finds a key baked into the bread sent to ${s.court.prisoners[0].name || "a prisoner"}. Someone outside wants them out.`,
  choices: [
    { t: "Let the escape happen, and follow", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.35 + st(s, "cunning") * 0.03)) return `They lead you to a safehouse full of friends. ${h.gain(s, { renown: 2 })}.`; s.court.prisoners.shift(); return "You lose them in the fog. The prisoner is gone."; } },
    { t: "Double the guard", go: () => "The bread comes plain from now on." },
    { t: "Hang the baker", go(s, h) { return `He didn't know. ${h.gain(s, { infamy: 2 })}.`; } }
  ] });

STAGE = 4;
/* ================= Stage 4: family and dynasty ================= */
const he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him", his = p => p.sex === "f" ? "her" : "his";
const He = p => p.sex === "f" ? "She" : "He", His = p => p.sex === "f" ? "Her" : "His";
const KD = (s, lo, hi, f) => kids(s).filter(k => { const a = age(s, k); return a >= lo && a <= hi && !k.ward && (!f || f(k)); });
const K1 = (s, lo, hi, f) => D(s, KD(s, lo, hi, f));
const love = (k, n) => { if (k) k.love = clamp((k.love || 50) + n, 0, 100); };
const potUp = (k, st2, n) => { if (k && k.pot) k.pot[st2] = clamp(k.pot[st2] + n, 1, 20); };
const KDY = s => s.dyn && T(s) >= 4;
ev({ id: "first_steps", cd: 12, when: s => KDY(s) && KD(s, 1, 2).length, title: "First steps",
  text: s => `${K1(s, 1, 2).name} let go of the table leg today and walked four steps across the hall to you before sitting down hard.`,
  choices: [
    { t: "Scoop them up", go(s, h) { love(K1(s, 1, 2), 8); return "Laughter, and a sticky hand on your face."; } },
    { t: "Call the whole household to watch", go(s, h) { love(K1(s, 1, 2), 4); return `Cooks, grooms and guards cheer a baby. ${h.gain(s, { renown: 1 })}.`; } }
  ] });
ev({ id: "child_fever", cd: 16, when: s => KDY(s) && KD(s, 0, 9).length, title: "The fever",
  text: s => `${K1(s, 0, 9).name} is burning with fever and doesn't know your face. The nurse has stopped saying it will pass.`,
  choices: [
    { t: "Send for the best physician in Kingsreach", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { love(K1(s, 0, 9), 6); return `He rides three horses to death getting here, and the fever breaks the next night. ${h.gain(s, { gold: -g(s, 8) })}.`; } },
    { t: "Sit with them yourself", go(s, h) { love(K1(s, 0, 9), 12); if (h.chance(s, 0.1)) { const k = K1(s, 0, 9); potUp(k, "might", -2); return `${k.name} lives, but the fever took something. ${He(k)}'ll always be a little frail.`; } return "Three nights. On the fourth morning, a voice asks for porridge."; } },
    { t: "Do what Morwen would have done", hint: "The art. Someone may see.", req: s => !O(s) ? "You'd need the art." : null, go(s, h) { const k = K1(s, 0, 9); love(k, 6); return `You breathe the fever out and into a rat in the wall. ${k.name} sleeps easily. The nurse saw something. ${h.gain(s, { suspicion: 6, mana: -10 })}.`; } }
  ] });
ev({ id: "child_bully", cd: 16, when: s => KDY(s) && KD(s, 7, 14).length, title: "A split lip",
  text: s => `${K1(s, 7, 14).name} broke a ward's nose in the stable yard. The other child started it, by every account but the other child's.`,
  choices: [
    { t: "Punish them anyway", go(s, h) { love(K1(s, 7, 14), -6); return "A week of no riding. Lessons in what a lord's child can't do."; } },
    { t: "Praise them in private", go(s, h) { const k = K1(s, 7, 14); love(k, 6); potUp(k, "might", 0.5); return "A grin you'll remember."; } },
    { t: "Make them apologise and teach them to fight properly", go(s, h) { const k = K1(s, 7, 14); love(k, 3); potUp(k, "might", 0.5); potUp(k, "presence", 0.5); return "The apology is grudging. The lessons are not."; } }
  ] });
ev({ id: "child_sees", once: 1, when: s => KDY(s) && O(s) && KD(s, 9, 16, k => !k.knows).length, title: "Little eyes",
  text: s => `${K1(s, 9, 16, k => !k.knows).name} followed you down to the crypt last night, and saw what stood up when you spoke.`,
  choices: [
    { t: "Tell them everything", hint: "They'll know the secret.", go(s, h) { const k = K1(s, 9, 16, k => !k.knows); k.knows = 1; love(k, 4); h.chron(s, `${k.name} learned the family secret young.`); return `${k.name} listens to all of it, very still. At the end: "Can I learn?"`; } },
    { t: "Say it was a dream", hint: "Cunning.", go(s, h) { const k = K1(s, 9, 16, k => !k.knows); if (h.chance(s, 0.4 + st(s, "cunning") * 0.02)) return "They want to believe you. They do."; love(k, -8); return `${k.name} nods and doesn't believe a word. ${h.gain(s, { suspicion: 3 })}.`; } },
    { t: "Frighten them into silence", go(s, h) { const k = K1(s, 9, 16, k => !k.knows); love(k, -18); return `${k.name} will never speak of it, and never come near you in the dark again.`; } }
  ] });
ev({ id: "heir_command", cd: 20, when: s => KDY(s) && BL.heir && BL.heir(s) && age(s, BL.heir(s)) >= 16 && age(s, BL.heir(s)) <= 24, title: "The heir wants a command",
  text: s => `${BL.heir(s).name} wants to lead men. "You were younger than me when you had a company."`,
  choices: [
    { t: "Give them a company", go(s, h) { const k = BL.heir(s); love(k, 10); potUp(k, "presence", 1); return h.chance(s, 0.15) ? `${k.name} comes back from the first skirmish with a scar and a story. ${h.gain(s, { renown: 2 })}.` : `${k.name} leads well, and the men like ${him(k)}. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Ride with them yourself, at first", go(s, h) { const k = BL.heir(s); love(k, 4); potUp(k, "cunning", 1); return "A season at your elbow. They learn more than they'd admit."; } },
    { t: "Not yet", go(s, h) { love(BL.heir(s), -10); return "A door slams somewhere in the keep."; } }
  ] });
ev({ id: "child_love", cd: 20, when: s => KDY(s) && KD(s, 18, 25, k => !k.married && !k.betrothed).length, title: "A stable romance",
  text: s => `${K1(s, 18, 25, k => !k.married && !k.betrothed).name} is in love with the head groom's ${K1(s, 18, 25, k => !k.married && !k.betrothed).sex === "f" ? "son" : "daughter"}. The whole keep knows; you're the last.`,
  choices: [
    { t: "Let it run its course", go(s, h) { love(K1(s, 18, 25, k => !k.married && !k.betrothed), 10); return "It runs its course, as these things do. Nobody is ruined."; } },
    { t: "Send the groom's family away", go(s, h) { love(K1(s, 18, 25, k => !k.married && !k.betrothed), -15); return "They go with a good purse and a reference. Your child doesn't speak to you until spring."; } },
    { t: "Talk to your child", hint: "Presence.", go(s, h) { const k = K1(s, 18, 25, k => !k.married && !k.betrothed); if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) { love(k, 5); return "A long, honest talk. They understand, even if they don't like it."; } love(k, -5); return "It goes badly."; } }
  ] });
ev({ id: "sibling_feud", cd: 20, when: s => KDY(s) && KD(s, 8, 30).length >= 2, title: "Siblings at war",
  text: s => { const a = KD(s, 8, 30); return `${a[0].name} and ${a[1].name} haven't spoken in a month. It started over a horse and became about everything.`; },
  choices: s => { const a = KD(s, 8, 30); return [
    { t: `Side with ${a[0].name}`, go(s2) { const b = KD(s2, 8, 30); love(b[0], 6); love(b[1], -10); b[1].resent = (b[1].resent || 0) + 1; return "One child is vindicated. The other remembers."; } },
    { t: `Side with ${a[1].name}`, go(s2) { const b = KD(s2, 8, 30); love(b[1], 6); love(b[0], -10); b[0].resent = (b[0].resent || 0) + 1; return "One child is vindicated. The other remembers."; } },
    { t: "Lock them in a room together", go(s2) { const b = KD(s2, 8, 30); love(b[0], -2); love(b[1], -2); return "Three hours of shouting, then silence, then laughing."; } }]; } });
ev({ id: "spouse_ill", cd: 24, when: s => KDY(s) && spouse(s), title: "A cough that won't go",
  text: s => `${spouse(s).name} has had a cough since the winter. Now there's blood on the handkerchief, hidden badly.`,
  choices: [
    { t: "Send to the south for physicians", hint: s => `${fmt(g(s, 10))} gold.`, req: pay(s => g(s, 10)), go(s, h) { sp(s, 10); return `A Velmari doctor with a bag of strange glass. By summer the cough is gone. ${h.gain(s, { gold: -g(s, 10) })}.`; } },
    { t: "Take them to the sea air", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { sp(s, 14); return `A season at Sunport. Long walks. You talk more than you have in years. ${h.gain(s, { gold: -g(s, 3) })}.`; } },
    { t: "Pretend not to see", go(s, h) { sp(s, -12); return "It goes away by itself, mostly. The memory of you not asking doesn't."; } }
  ] });
ev({ id: "spouse_neglect", cd: 16, when: s => KDY(s) && spouse(s) && spouse(s).bond < 50, title: "A cold bed",
  text: s => `${spouse(s).name} says, very calmly at dinner, that ${he(spouse(s))} has seen more of the cook than of you this year.`,
  choices: [
    { t: "Spend a season at home", go(s, h) { sp(s, 15); return "You hunt, you read, you sleep late. It's strange, and good."; } },
    { t: "Buy something beautiful", hint: s => `${fmt(g(s, 5))} gold.`, req: s => s.gold < g(s, 5) ? "Not enough gold." : null, go(s, h) { sp(s, 6); return `A Velmari mirror. It's accepted. ${h.gain(s, { gold: -g(s, 5) })}.`; } },
    { t: "Say you have a realm to run", go(s, h) { sp(s, -8); return "You do. That's the problem."; } }
  ] });
ev({ id: "spouse_rumour", cd: 30, when: s => KDY(s) && spouse(s), title: "A rumour about your spouse",
  text: s => `${who(s, "spymaster", "Your spymaster has", "Somebody in the kitchens has")} heard a rumour: ${spouse(s).name} meets someone in the chapel garden when you're away.`,
  choices: [
    { t: "Look into it quietly", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.7)) return `It's the chaplain. ${spouse(s).name} has been learning to read Old Thalmerin, to surprise you.`; sp(s, -10); return "It's true, or near enough. You say nothing yet. Things are colder."; } },
    { t: "Ask straight out", go(s, h) { sp(s, -4); return `${spouse(s).name} laughs, then sees your face, and stops. It's nothing, but asking was something.`; } },
    { t: "Ignore it", go: () => "Rumours are cheap at court." }
  ] });
ev({ id: "anniversary", cd: 20, when: s => KDY(s) && spouse(s) && s.turn - (spouse(s).since || 0) >= 16, title: "Years together",
  text: s => `It's been ${Math.floor((s.turn - (spouse(s).since || 0)) / 4)} years since you married ${spouse(s).name}. The cook made the same dish as the wedding feast, by accident or not.`,
  choices: [
    { t: "Raise a cup to it", go(s, h) { sp(s, 8); return "You talk about the wedding. Neither of you remembers it the same way."; } },
    { t: "Let it pass", go(s, h) { sp(s, -2); return "Just a dinner."; } }
  ] });
ev({ id: "bad_knee", cd: 24, when: s => T(s) >= 1 && s.hero.age >= 45, title: "The knee",
  text: "Your left knee has started to speak to you on stairs and in the rain. A healer says it's age, and the road.",
  choices: [
    { t: "Rest it for a season", go(s, h) { return `${h.gain(s, { hp: 10 })}. It's better. Not good.`; } },
    { t: "Ride through it", go(s, h) { return `${h.gain(s, { hp: -5, renown: 1 })}. You don't let anyone see you limp.`; } },
    { t: "Ask the healer for something strong", go(s, h) { return h.chance(s, 0.3) ? `Poppy milk. You sleep like the dead and fight like a drunk for a month. ${h.gain(s, { hp: 5, sword: -10 })}.` : `A foul brew that works. ${h.gain(s, { hp: 6 })}.`; } }
  ] });
ev({ id: "grey_hair", once: 1, when: s => s.hero.age >= 38, title: "The first grey",
  text: "Your barber holds up a hair, white as frost, and waits to see what you'll say.",
  choices: [
    { t: "Laugh", go(s, h) { return `${h.gain(s, { renown: 1 })}. You've earned it.`; } },
    { t: "Pluck it out and swear him to silence", go: () => "He keeps the secret. The hair grows back, with friends." }
  ] });
ev({ id: "companion_old", cd: 24, when: s => O(s) && s.companion && s.companion.alive && s.turn >= 40, title: s => `${s.companion.name} remembers`,
  text: s => `${s.companion.name} is older now and moves slower. Tonight there's wine, and talk of the early days, when it was just the two of you and the dark.`,
  choices: [
    { t: "Remember with them", go(s, h) { h.bond(s, 10); return "You laugh about things that weren't funny then."; } },
    { t: "Ask what comes after", go(s, h) { h.bond(s, 5); return `A long silence. "For people like us? Nothing good. That's why we take what we can now." ${h.gain(s, { lore: 1 })}.`; } }
  ] });
ev({ id: "portrait", once: 1, when: s => KDY(s) && (spouse(s) || kids(s).length), title: "A painter from Velmar",
  text: "A Velmari painter is touring the great halls, painting families in oil on wood. Everyone who matters has one now.",
  choices: [
    { t: "Sit for a family portrait", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { for (const k of kids(s)) love(k, 2); sp(s, 4); h.chron(s, "Sat for a family portrait by a Velmari painter."); return `It hangs in your hall for two hundred years. ${h.gain(s, { gold: -g(s, 8), renown: 2 })}.`; } },
    { t: "Just yourself, in armour", hint: s => `${fmt(g(s, 5))} gold.`, req: s => s.gold < g(s, 5) ? "Not enough gold." : null, go(s, h) { sp(s, -3); return `You look magnificent. Your family notices they're not in it. ${h.gain(s, { gold: -g(s, 5), renown: 2 })}.`; } },
    { t: "No", go: () => "He paints your neighbour instead." }
  ] });
ev({ id: "tutor_beats", cd: 20, when: s => KDY(s) && KD(s, 6, 15).length, title: "The tutor's rod",
  text: s => `${K1(s, 6, 15).name} came to you with welts on ${his(K1(s, 6, 15))} hands. The tutor says the child is idle and insolent.`,
  choices: [
    { t: "Dismiss the tutor", go(s, h) { love(K1(s, 6, 15), 8); return "A new tutor, gentler. The child works harder for them, oddly."; } },
    { t: "Back the tutor", go(s, h) { const k = K1(s, 6, 15); love(k, -8); potUp(k, "will", 0.5); return "The child learns their letters, and learns to hate you a little."; } },
    { t: "Sit in on a lesson", go(s, h) { const k = K1(s, 6, 15); love(k, 4); potUp(k, "cunning", 0.5); return "With you watching, everyone behaves, including you."; } }
  ] });
ev({ id: "forbidden_book", once: 1, when: s => KDY(s) && O(s) && KD(s, 10, 18, k => !k.knows).length, title: "A book in small hands",
  text: s => `${K1(s, 10, 18, k => !k.knows).name} has been reading a book from your locked chest. The lock was not as good as you thought.`,
  choices: [
    { t: "Take it, and say nothing", go(s, h) { love(K1(s, 10, 18, k => !k.knows), -4); return `They saw enough to wonder. ${h.gain(s, { suspicion: 2 })}.`; } },
    { t: "Explain, carefully", go(s, h) { const k = K1(s, 10, 18, k => !k.knows); k.knows = 1; potUp(k, "arcana", 1); return `${k.name} knows now. And ${he(k)} has a gift for it.`; } }
  ] });
ev({ id: "name_day", cd: 24, when: s => KDY(s) && BL.heir && BL.heir(s), title: "The heir's name day",
  text: s => `${BL.heir(s).name}'s name day. The great houses expect a feast, and the heir expects to be seen.`,
  choices: [
    { t: "A great feast", hint: s => `${fmt(g(s, 12))} gold.`, req: pay(s => g(s, 12)), go(s, h) { love(BL.heir(s), 8); for (const k of Object.keys(C.HOUSES)) hop(s, k, 1); return `${h.gain(s, { gold: -g(s, 12), renown: 2 })}. The realm sees your heir.`; } },
    { t: "A family dinner", go(s, h) { love(BL.heir(s), 4); return "Small, warm, and over by dark."; } }
  ] });
ev({ id: "runaway", cd: 30, when: s => KDY(s) && KD(s, 12, 17).length, title: "Gone in the night",
  text: s => `${K1(s, 12, 17).name}'s bed is empty and a horse is missing. A stable boy says ${he(K1(s, 12, 17))} talked about joining a free company.`,
  choices: [
    { t: "Ride after them yourself", go(s, h) { const k = K1(s, 12, 17); love(k, 6); return `You find ${him(k)} two days down the road with blisters and no money. The ride home is long and quiet, then not.`; } },
    { t: "Let them go a while, and have them watched", go(s, h) { const k = K1(s, 12, 17); potUp(k, "might", 1); potUp(k, "cunning", 1); love(k, 2); return `A season with a sellsword company. ${k.name} comes home thinner, harder, and quietly grateful you didn't drag ${him(k)} back.`; } },
    { t: "Send soldiers", go(s, h) { love(K1(s, 12, 17), -10); return "Dragged home between two troopers. Humiliated."; } }
  ] });
ev({ id: "pious_child", cd: 30, when: s => KDY(s) && KD(s, 13, 20).length && s.crown, title: "A vocation",
  text: s => `${K1(s, 13, 20).name} spends every morning in the chapel and wants to take vows.`,
  choices: [
    { t: "Allow a year with the Church", go(s, h) { const k = K1(s, 13, 20); love(k, 8); church(s, 5); potUp(k, "will", 1); return `A year at Saint Odile's. ${k.name} comes back calmer and very hard to fool. ${h.gain(s, { suspicion: -2 })}.`; } },
    { t: "Forbid it", go(s, h) { love(K1(s, 13, 20), -10); return "Your child prays for you now, which is worse."; } }
  ] });
ev({ id: "heirloom", once: 1, when: s => KDY(s) && BL.heir && BL.heir(s) && age(s, BL.heir(s)) >= 14, title: "A ring in a chest",
  text: s => `Clearing out an old chest, you find the plain iron ring you wore the day you first had men to command. ${BL.heir(s).name} asks what it is.`,
  choices: [
    { t: "Give it to the heir, with the story", go(s, h) { const k = BL.heir(s); love(k, 10); potUp(k, "presence", 0.5); return `${k.name} wears it every day after.`; } },
    { t: "Keep it", go: () => "It goes back in the chest." }
  ] });
ev({ id: "in_laws", cd: 24, when: s => KDY(s) && spouse(s) && spouse(s).house && s.realm.houses[spouse(s).house], title: "The in-laws",
  text: s => `${spouse(s).name}'s family, House ${HN(spouse(s).house)}, arrive for a visit with thirty horses and opinions about everything.`,
  choices: [
    { t: "Host them lavishly", hint: s => `${fmt(g(s, 6))} gold.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { hop(s, spouse(s).house, 8); sp(s, 6); return `${h.gain(s, { gold: -g(s, 6), food: -20 })}. They leave happy, eventually.`; } },
    { t: "Host them properly, no more", go(s, h) { hop(s, spouse(s).house, 2); return "A long week."; } },
    { t: "Be away on business", go(s, h) { hop(s, spouse(s).house, -6); sp(s, -8); return "You're missed by one person, and not kindly."; } }
  ] });
ev({ id: "spouse_counsel", cd: 20, when: s => KDY(s) && spouse(s) && spouse(s).bond >= 50, title: "Pillow counsel",
  text: s => `${spouse(s).name} has been watching your court. "Can I tell you what I see?"`,
  choices: [
    { t: "Listen", go(s, h) { const p = spouse(s); sp(s, 4); return (p.stats && p.stats.cunning >= 10) ? `${He(p)} names the councillor who's stealing, and how. ${h.gain(s, { gold: g(s, 8) })}.` : `${He(p)} sees your lords better than you do. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Not tonight", go(s, h) { sp(s, -3); return "Some other night, then."; } }
  ] });
ev({ id: "child_gift", cd: 24, when: s => KDY(s) && KD(s, 5, 12).length, title: "A gift shows itself",
  text: s => { const k = K1(s, 5, 12); const best = Object.keys(k.pot).sort((a, b) => k.pot[b] - k.pot[a])[0]; return `${k.name}'s tutor comes to you, excited. The child has a gift for ${({ might: "arms", agility: "riding and the bow", arcana: "strange old books", will: "never giving up", presence: "getting adults to do things", cunning: "puzzles and lies" })[best]}.`; },
  choices: [
    { t: "Feed it: the best teachers", hint: s => `${fmt(g(s, 6))} gold.`, req: pay(s => g(s, 6)), go(s, h) { const k = K1(s, 5, 12); const best = Object.keys(k.pot).sort((a, b) => k.pot[b] - k.pot[a])[0]; potUp(k, best, 2); love(k, 4); return `${h.gain(s, { gold: -g(s, 6) })}. It grows.`; } },
    { t: "Praise it", go(s, h) { love(K1(s, 5, 12), 4); return "Their face lights up."; } }
  ] });
ev({ id: "parent_grave", once: 1, when: s => s.dyn && s.dyn.gen >= 2 && s.dyn.rulers.length >= 2, title: "A grave in the chapel",
  text: s => `You stand at the tomb of ${s.dyn.rulers[s.dyn.rulers.length - 2].name}. The stone carver got the nose wrong.`,
  choices: [
    { t: "Pray", go(s, h) { church(s, 1); return "You don't know who you're praying to, but it helps."; } },
    { t: "Promise to do better", go(s, h) { return `${h.gain(s, { renown: 1 })}. The stone doesn't answer.`; } },
    { t: "Ask them, the way only you can", hint: "The art.", req: s => !O(s) ? "You'd need the art." : null, go(s, h) { return `For a moment, a voice you knew. It says one thing, and it's useful. ${h.gain(s, { lore: 1, suspicion: 2 })}.`; } }
  ] });
ev({ id: "dowager_meddles", cd: 24, when: s => KDY(s) && s.dyn.dowager && !s.dyn.dowager.gone && !s.dyn.dowager.dead, title: "The dowager",
  text: s => `${s.dyn.dowager.name}, your ${s.dyn.dowager.of || "parent"}'s widow, still gives orders in the kitchens, and the household still obeys.`,
  choices: [
    { t: "Give the dowager a manor of their own", hint: s => `${fmt(g(s, 6))} gold.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { s.dyn.dowager.gone = "manor"; return `${h.gain(s, { gold: -g(s, 6) })}. Peace in the kitchens.`; } },
    { t: "Let it be", go: () => "The cooks have two masters. The soup is very good." },
    { t: "Send them to the abbey", go(s, h) { s.dyn.dowager.gone = "abbey"; if (s.dyn.dowager.house) hop(s, s.dyn.dowager.house, -5); return "An old house grows quiet."; } }
  ] });
ev({ id: "ward_homesick", cd: 24, when: s => KDY(s) && s.dyn.wards.length, title: "A homesick ward",
  text: s => `${s.dyn.wards[0].name}, your ward, cries at night for home.`,
  choices: [
    { t: "Let them visit home", go(s, h) { lop(s, s.dyn.wards[0].from, 6); return "A month at home. The child comes back, as promised."; } },
    { t: "Make them part of the family", go(s, h) { lop(s, s.dyn.wards[0].from, 3); return "Your own children take the ward in like a stray dog. It works."; } },
    { t: "Tell them to be strong", go(s, h) { lop(s, s.dyn.wards[0].from, -3); return "They learn to cry quietly."; } }
  ] });
ev({ id: "old_steward", once: 1, when: s => KDY(s) && s.turn >= 60, title: "The old steward",
  text: "Hobb, who kept your keys since you first had a keep, died in his sleep. He left you his savings in a sock, and a list of who steals from you.",
  choices: [
    { t: "Bury him in the chapel", go(s, h) { return `With a stone and your arms on it. The household weeps. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Use the list", go(s, h) { return `Three thieves dismissed, a fourth hanged. ${h.gain(s, { gold: g(s, 10) })}.`; } }
  ] });
ev({ id: "heir_first_blood", once: 1, when: s => KDY(s) && BL.heir && BL.heir(s) && age(s, BL.heir(s)) >= 15 && s.wins > 0, title: "First blood",
  text: s => `${BL.heir(s).name} killed a man today, in a skirmish on the road. ${He(BL.heir(s))} hasn't spoken since.`,
  choices: [
    { t: "Sit with them", go(s, h) { const k = BL.heir(s); love(k, 10); potUp(k, "will", 1); return "You tell them about your first. It doesn't help, but you being there does."; } },
    { t: "Toast them before the men", go(s, h) { const k = BL.heir(s); love(k, 2); potUp(k, "presence", 1); return "The men cheer. Your heir smiles with the mouth only."; } }
  ] });

STAGE = 5;
/* ================= Stage 5: the secret art and the Church ================= */
const ART = s => O(s) && !(s.crown && s.crown.revealed);
const ARTR = s => (O(s) ? BL.artRank(s) : -1);
ev({ id: "gravedigger", cd: 24, when: s => ART(s) && s.turn >= 6, title: "The gravedigger noticed",
  text: "Old Tam the gravedigger has noticed that his graves are lighter than they should be. He's said so to nobody yet but you, which is interesting.",
  choices: [
    { t: "Pay him to dig shallow", hint: s => `${fmt(g(s, 4))} gold. Your own gravedigger.`, req: pay(s => g(s, 4)), go(s, h) { s.flags.gravedigger = 1; return `Tam knows a good thing. Bodies come easier now. ${h.gain(s, { gold: -g(s, 4), necro: 25 })}.`; } },
    { t: "Make him the next grave", go(s, h) { h.chron(s, "Killed a gravedigger who knew too much."); return `Nobody looks for gravediggers. ${h.gain(s, { infamy: 2, necro: 10 })}.`; } },
    { t: "Tell him it's resurrection men", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.02)) return `He believes in body-snatchers more easily than in what you are. ${h.gain(s, { suspicion: -2 })}.`; return `He nods and goes straight to the priest. ${h.gain(s, { suspicion: 8 })}.`; } }
  ] });
ev({ id: "loose_dead", cd: 20, when: s => ART(s) && s.hollow.skeleton >= 5, title: "One of yours took you at your word",
  text: "You told a skeleton to walk the wall until you said to stop, and the wall ran out. It's kept going. A milkmaid saw it on the Downs road, very slowly, doing exactly what it was told, towards the church.",
  choices: [
    { t: "Hunt it down yourself", go(s, h) { s.hollow.skeleton -= 1; return `You catch it at the lychgate and it falls to pieces in your hands. ${h.gain(s, { suspicion: 2 })}.`; } },
    { t: "Let it reach the church", go(s, h) { s.hollow.skeleton -= 1; church(s, -2); return `It lies down in front of the altar, and the priest has a story he'll tell forever. ${h.gain(s, { suspicion: 6 })}.`; } },
    { t: "Call it back with your will", hint: "Will.", go(s, h) { if (h.chance(s, 0.3 + st(s, "will") * 0.035)) return `It turns on the road and walks back to you. ${h.gain(s, { necro: 15 })}.`; s.hollow.skeleton -= 1; return `It's out of your reach by then, and nobody's told it otherwise. The milkmaid tells everyone. ${h.gain(s, { suspicion: 5 })}.`; } }
  ] });
ev({ id: "ghoul_hunger", cd: 16, when: s => ART(s) && s.hollow.ghoul >= 5, title: "The ghouls are hungry",
  text: "Your ghouls have been restless in the crypt. They need meat, and the crypt rats aren't enough any more.",
  choices: [
    { t: "Feed them cattle", go(s, h) { return `A herd goes missing in the night. ${h.gain(s, { food: -25, suspicion: 2 })}.`; } },
    { t: "Feed them the condemned", hint: "Your gallows have a use.", go(s, h) { return `The hangman doesn't ask where the bodies go. ${h.gain(s, { infamy: 2, necro: 15 })}.`; } },
    { t: "Let them hunt", go(s, h) { return `They take deer, mostly. Mostly. ${h.gain(s, { suspicion: 7, infamy: 1, necro: 20 })}.`; } }
  ] });
ev({ id: "first_dream", once: 1, when: s => ART(s) && ARTR(s) >= 2, title: "The first of us",
  text: "You dream of a woman in a crown of bone, sitting on a throne made of a mountain. She says she was the first to call back the dead, a thousand years ago, and asks if you'd like to know how she did it.",
  choices: [
    { t: "Listen", go(s, h) { return `You wake with her voice in your head and a headache like an axe. ${h.gain(s, { lore: 2, necro: 60, hp: -6 })}.`; } },
    { t: "Wake yourself", hint: "Will.", go(s, h) { return h.chance(s, 0.3 + st(s, "will") * 0.04) ? `You tear yourself out of the dream. ${h.gain(s, { mana: 10 })}.` : `You can't. You listen anyway. ${h.gain(s, { lore: 1, hp: -10 })}.`; } }
  ] });
ev({ id: "barrow_tomb", cd: 30, when: s => ART(s) && T(s) >= 1, title: "A barrow on the Downs",
  text: "Ploughmen broke into a barrow on the Downs and fled. Inside, a king's bones in rusted mail, and a sword across his chest.",
  choices: [
    { t: "Wake him and make him kneel", hint: "A fight.", go(s, h) { h.fight(s, "wight", 1, "The old king sits up and draws his sword.", "barrow_tomb", { unseen: 1 }); return ""; } },
    { t: "Take the sword and seal it", go(s, h) { return `Bronze, with gold wire on the hilt. ${h.gain(s, { gold: g(s, 8) })}.`; } },
    { t: "Seal it with the sword inside", go(s, h) { return "Some things should sleep."; } }
  ],
  after: (s, h, r) => { if (r === "won") { const n = raise(s, 1); return `He kneels. ${n ? "Your Hollow has a king in it now." : "The Hollow can't hold him; he crumbles."} ${h.gain(s, { necro: 50, renown: 1 })}.`; } return `He lies back down, satisfied. ${h.gain(s, { hp: -6 })}.`; } });
ev({ id: "relic_test", cd: 24, when: s => ART(s) && T(s) >= 2, title: "A relic at the feast",
  text: "A travelling bishop passes the knucklebone of Saint Odile down the table for every guest to kiss. It's coming your way.",
  choices: [
    { t: "Kiss it", hint: "Will.", go(s, h) { if (h.chance(s, 0.35 + st(s, "will") * 0.035)) { church(s, 1); return `It burns like a coal. You smile. ${h.gain(s, { suspicion: -3 })}.`; } return `You flinch. Someone notices. ${h.gain(s, { suspicion: 7, hp: -4 })}.`; } },
    { t: "Spill wine on it, then apologise", hint: "Cunning.", go(s, h) { return h.chance(s, 0.4 + st(s, "cunning") * 0.02) ? "A clumsy guest, nothing more. It's wiped and passed on." : `The bishop gives you a long look. ${h.gain(s, { suspicion: 4 })}.`; } },
    { t: "Leave the table, feeling ill", go(s, h) { return `${h.gain(s, { suspicion: 3 })}. A bad oyster, you tell everyone.`; } }
  ] });
ev({ id: "inquisitor_guest", cd: 30, when: s => ART(s) && T(s) >= 4, title: "An inquisitor at your gate",
  text: "Brother Caspar of the Inquisition asks for your hospitality for a month while he 'looks at the parish'. It is not really a request.",
  choices: [
    { t: "Welcome him", hint: "Risky, and the best cover there is.", go(s, h) { if (h.chance(s, 0.25)) return `He finds a rat bone in the crypt that shouldn't be there. Just a bone. He writes it down. ${h.gain(s, { suspicion: 10 })}.`; church(s, 4); return `He leaves with a full stomach and a good report. ${h.gain(s, { suspicion: -10 })}.`; } },
    { t: "Lodge him in the far tower", go(s, h) { return `He notices that, of course. ${h.gain(s, { suspicion: 3 })}.`; } },
    { t: "Refuse him", hint: "He'll put it in writing. Suspicion.", go(s, h) { church(s, -8); return `${h.gain(s, { suspicion: 10 })}. He goes, and writes to the Hierarch.`; } }
  ] });
ev({ id: "confessor", cd: 24, when: s => ART(s) && T(s) >= 3, title: "Your confessor",
  text: "Your chaplain notes, gently, that you haven't confessed in two years.",
  choices: [
    { t: "Confess something small", go(s, h) { church(s, 1); return "Greed and a little pride. He's satisfied."; } },
    { t: "Make him forget he asked", hint: "The Mind.", req: s => !s.hero.mind || s.hero.mind < 50 ? "Needs some skill in the Mind." : null, go(s, h) { return `A touch at his temple. He blinks, and talks about the weather. ${h.gain(s, { mana: -8, suspicion: -2 })}.`; } },
    { t: "Replace him with a drunk", go(s, h) { return `The new chaplain hasn't been sober since the old king died. ${h.gain(s, { suspicion: -3 })}.`; } }
  ] });
ev({ id: "procession", cd: 20, when: s => T(s) >= 4 && s.crown, title: "The feast of Saint Odile",
  text: "The procession of Saint Odile passes through your town. The lord is expected to carry the saint's banner at the head.",
  choices: [
    { t: "Carry the banner", go(s, h) { church(s, 4); return `${h.gain(s, { renown: 2, suspicion: O(s) ? -3 : 0 })}. Barefoot, as tradition demands. Your feet will never forgive you.`; } },
    { t: "Pay for the feast instead", hint: s => `${fmt(g(s, 4))} gold.`, req: s => s.gold < g(s, 4) ? "Not enough gold." : null, go(s, h) { church(s, 2); return `The priests eat very well for people so shocked. ${h.gain(s, { gold: -g(s, 4), renown: 1 })}.`; } },
    { t: "Be away hunting", go(s, h) { church(s, -3); return "The priests notice the empty place."; } }
  ] });
ev({ id: "cathedral_tithe", cd: 30, when: s => T(s) >= 5 && s.crown, title: "A cathedral at Kingsreach",
  text: "The Hierarch is building a cathedral at Kingsreach, the tallest building in Thalmere, and asks each great lord for a gift worthy of their name.",
  choices: [
    { t: "Give generously", hint: s => `${fmt(g(s, 20))} gold. A chapel with your arms.`, req: pay(s => g(s, 20)), go(s, h) { church(s, 10); h.chron(s, "Gave a chapel to the great cathedral at Kingsreach."); return `The masons start on it that week. Your arms go up over the door, and nobody can sit in there without looking at them. ${h.gain(s, { gold: -g(s, 20), renown: 3, suspicion: -4 })}.`; } },
    { t: "Give what's decent", hint: s => `${fmt(g(s, 6))} gold.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { church(s, 3); return `The Hierarch writes it down in a small hand. ${h.gain(s, { gold: -g(s, 6) })}.`; } },
    { t: "Give nothing", go(s, h) { church(s, -8); return "The Hierarch has a long memory, and stonemasons with chisels."; } }
  ] });
ev({ id: "heretic_scholar", cd: 30, when: s => T(s) >= 2, title: "A heretic at the door",
  text: "Doctor Aurelian Fisk cut up a corpse to see how the heart works. The Church calls it heresy. He asks you to hide him.",
  choices: [
    { t: "Hide him", go(s, h) { church(s, -3); return `He shows you how the dead are put together. It's useful. ${h.gain(s, { lore: O(s) ? 1 : 0, necro: O(s) ? 30 : 0, suspicion: 4 })}.`; } },
    { t: "Hand him over", go(s, h) { church(s, 4); return `${h.gain(s, { suspicion: -4 })}. He burns in Kingsreach. He was right about the heart.`; } },
    { t: "Give him a horse and point south", go: () => "He goes to Velmar, where they pay people to cut up corpses." }
  ] });
ev({ id: "saint_bones", cd: 30, when: s => ART(s) && T(s) >= 1, title: "A saint for sale",
  text: "A fence in the Harrowgate tanneries has a whole skeleton for sale, stolen from a shrine: Saint Berrant, the Hammer of the Heathen, once the best swordsman in the realm.",
  choices: [
    { t: "Buy him", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { const n = raise(s, 1); return `${n ? "Saint Berrant serves you now. He's still very good with a sword." : "The Hollow can't hold him, but the bones are still yours."} ${h.gain(s, { gold: -g(s, 8), necro: 40, suspicion: 3 })}.`; } },
    { t: "Buy him and return him to the shrine", hint: s => `${fmt(g(s, 8))} gold.`, req: s => s.gold < g(s, 8) ? "Not enough gold." : null, go(s, h) { church(s, 6); return `${h.gain(s, { gold: -g(s, 8), renown: 3, suspicion: -4 })}. The monks think you're a saint yourself.`; } },
    { t: "Walk away", go: () => "Someone else buys him. You wonder who." }
  ] });
ev({ id: "dark_moon", cd: 16, when: s => ART(s) && s.season === 3, title: "The dark of the moon",
  text: "A black midwinter night, no moon, no stars. The dead are very close tonight; you can feel them under the snow like fish under ice.",
  choices: [
    { t: "Walk among them", go(s, h) { return `${h.gain(s, { mana: 30, necro: 40 })}. You come home at dawn with frost in your hair.`; } },
    { t: "Raise what you can", req: full, go(s, h) { const n = raise(s, h.ri(s, 4, 10)); return n ? `${n} stand up out of the snow. ${h.gain(s, { suspicion: 3 })}.` : "The Hollow can hold no more."; } },
    { t: "Stay in by the fire", go: () => "Some nights it's better not to listen." }
  ] });
ev({ id: "speaking_bones", cd: 24, when: s => ART(s) && s.hollow.skeleton >= 10, title: "A skeleton says a name",
  text: "One of your skeletons stopped in the yard today and said a name, very clearly: \"Ellin.\" Then it went on with its work.",
  choices: [
    { t: "Find out who Ellin was", go(s, h) { return `A widow in Kettlecross, still alive. Her husband went to the war and didn't come home. ${h.gain(s, { lore: 1 })}.`; } },
    { t: "Let it go", go(s, h) { s.hollow.skeleton -= 1; return `You release it. It falls into a pile of bones, and is at peace.${(g => g ? ` ${g}.` : "")(h.gain(s, { mana: 5 }))}`; } },
    { t: "Bind it tighter", go(s, h) { return `${h.gain(s, { necro: 20, mana: -5 })}. It doesn't speak again.`; } }
  ] });
ev({ id: "plague_pit", cd: 40, when: s => ART(s) && ARTR(s) >= 2, title: "The plague pit",
  text: "The sweating sickness emptied a village in {forest}. They put two hundred bodies in one pit and covered it with lime.",
  choices: [
    { t: "Raise all of them", hint: "A small army. Not a small secret.", req: full, go(s, h) { const n = raise(s, h.ri(s, 40, 120)); return n ? `${fmt(n)} rise from the lime. It takes all night. ${h.gain(s, { necro: 80, suspicion: 12, infamy: 2 })}.` : "The Hollow can hold no more."; } },
    { t: "Take the strongest few", req: full, go(s, h) { const n = raise(s, h.ri(s, 8, 15)); return n ? `${n} of the best. ${h.gain(s, { necro: 30, suspicion: 4 })}.` : "The Hollow can hold no more."; } },
    { t: "Burn the pit", go(s, h) { church(s, 2); return `${h.gain(s, { renown: 1 })}. The priests bless the ashes.`; } }
  ] });
ev({ id: "overreach", cd: 20, when: s => ART(s) && ARTR(s) >= 1, title: "Too far",
  text: "In the middle of a working, you feel the edge: a little further and you'd learn something new. Or the art would learn something about you.",
  choices: [
    { t: "Push", go(s, h) { if (h.chance(s, 0.3 + st(s, "will") * 0.025)) return `You come back with it. ${h.gain(s, { necro: 120 })}.`; s.hero.wounds = Math.min(3, s.hero.wounds + 1); return `It bites. You wake on the floor with blood in your mouth. (A wound.) ${h.gain(s, { necro: 40 })}.`; } },
    { t: "Pull back", go(s, h) { return `${h.gain(s, { necro: 15 })}. Patience.`; } }
  ] });
ev({ id: "grey_lady", once: 1, when: s => ART(s) && T(s) >= 4, title: "The grey lady",
  text: "The servants won't go into the east tower after dark. There's a woman there in a grey dress, they say, who drowned in the moat a hundred years ago.",
  choices: [
    { t: "Lay her to rest", go(s, h) { return `You find her bones in the moat mud and give them a grave. The tower is quiet. ${h.gain(s, { necro: 30, renown: 1 })}.`; } },
    { t: "Bind her as your eyes", hint: "A ghost who listens at doors.", go(s, h) { s.flags.greyLady = 1; return `She walks your halls and tells you what she hears. ${h.gain(s, { necro: 20, suspicion: 2 })}.`; } },
    { t: "Leave her be", go: () => "The east tower stays empty." }
  ] });
ev({ id: "child_informer", cd: 24, when: s => ART(s) && s.suspicion >= 25, title: "The witchfinder's boy",
  text: "A grubby boy has been following you around the market for a week. He's paid by a witchfinder, a penny a day, to watch the people who are talked about.",
  choices: [
    { t: "Pay him two pennies a day", hint: s => `${fmt(g(s, 1))} gold.`, req: s => s.gold < g(s, 1) ? "Not enough gold." : null, go(s, h) { return `Now he reports that you go to church and feed the poor. ${h.gain(s, { gold: -Math.min(s.gold, g(s, 1)), suspicion: -6 })}.`; } },
    { t: "Scare him off", go(s, h) { return `He runs. The witchfinder sends a girl next. ${h.gain(s, { suspicion: 1 })}.`; } }
  ] });
ev({ id: "church_school", once: 1, when: s => T(s) >= 4 && s.crown, title: "A school for the town",
  text: "The bishop wants to open a school in your town, run by monks, for boys who show promise. Monks who would live very near your keep.",
  choices: [
    { t: "Allow it", go(s, h) { church(s, 6); return `Clever boys from the villages learn Old Thalmerin and the stars. ${h.gain(s, { renown: 2, suspicion: O(s) ? 2 : 0 })}.`; } },
    { t: "Allow it, but in another town", go(s, h) { church(s, 2); return "The bishop understands your concern for the boys' health."; } },
    { t: "Refuse", go(s, h) { church(s, -5); return "Your town stays ignorant and the monks stay away."; } }
  ] });
ev({ id: "visionary_girl", cd: 30, when: s => T(s) >= 2, title: "The girl who sees saints",
  text: s => `A shepherd girl says Saint Odile appeared to her and warned of ${O(s) ? "\"a lord who walks with the dead\"" : "a great darkness from the north"}. Crowds come to hear her.`,
  choices: [
    { t: "Bring her to the bishop", go(s, h) { church(s, 3); return h.chance(s, 0.5) ? "The bishop declares her a fraud and sends her home." : `The bishop declares her blessed. ${O(s) ? h.gain(s, { suspicion: 5 }) + "." : "The north is watched more closely."}`; } },
    { t: "Pay her family to take her away", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -g(s, 3), suspicion: O(s) ? -2 : 0 })}. They go to Velmar.`; } },
    { t: "Let her preach", go(s, h) { if (s.dark) s.dark.pressure = Math.max(0, (s.dark.pressure || 0) - 3); return `${h.gain(s, { suspicion: O(s) ? 4 : 0, renown: 1 })}. The crowds grow.`; } }
  ] });
ev({ id: "hand_of_glory", once: 1, when: s => ART(s), title: "A hand of glory",
  text: "A housebreaker offers you a hand of glory: a hanged man's hand, pickled, with candles in the fingers. Light it, and everyone in the house sleeps.",
  choices: [
    { t: "Buy it", hint: s => `${fmt(g(s, 4))} gold.`, req: pay(s => g(s, 4)), go(s, h) { s.flags.gloryHand = 1; return `It's real. You can feel it. ${h.gain(s, { gold: -g(s, 4), necro: 25, lore: 1 })}.`; } },
    { t: "Ask him how he made it", go(s, h) { return `He tells you. You'll never forget it. ${h.gain(s, { lore: 1 })}.`; } }
  ] });
ev({ id: "dk_remembers", cd: 30, when: s => ART(s) && s.hollow.deathknight >= 1, title: "A knight remembers",
  text: s => `${(s.hollow.dkNames && s.hollow.dkNames[0]) || "Your death knight"} stopped at the window today and looked south for an hour. When you asked, it said: "I had a daughter."`,
  choices: [
    { t: "Let it remember", go(s, h) { return `It serves you more willingly after. Or seems to. ${h.gain(s, { necro: 30 })}.`; } },
    { t: "Burn the memory out", go(s, h) { return `${h.gain(s, { mana: -15, necro: 40 })}. It doesn't look south again.`; } },
    { t: "Find the daughter", go(s, h) { return `An old woman in Sunvale. She doesn't know who you are, or what you sent to look at her. ${h.gain(s, { lore: 1 })}.`; } }
  ] });
ev({ id: "graveyard_watch", cd: 24, when: s => ART(s) && s.suspicion >= 20 && T(s) >= 1, title: "Watchmen in the graveyards",
  text: "The villages have started paying men to sit up in the graveyards all night with lanterns and clubs.",
  choices: [
    { t: "Take your dead from further away", go(s, h) { return `${h.gain(s, { suspicion: -6, mana: -10 })}. Long nights on the road.`; } },
    { t: "Pay the watchmen to sleep", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -g(s, 3), suspicion: -2 })}. They snore very loudly.`; } },
    { t: "Ignore them", go(s, h) { return h.chance(s, 0.4) ? `A watchman sees something. ${h.gain(s, { suspicion: 8 })}.` : "Nothing happens. This time."; } }
  ] });
ev({ id: "holy_threshold", cd: 30, when: s => ART(s) && T(s) >= 4, title: "Holy water on the step",
  text: "Someone poured holy water on your threshold in the night. Your foot burned crossing it this morning. Someone in your household suspects.",
  choices: [
    { t: "Find them", hint: s => seat(s, "spymaster") ? "Your spymaster can." : "Cunning.", go(s, h) { if (h.chance(s, seat(s, "spymaster") ? 0.75 : 0.3 + st(s, "cunning") * 0.03)) return `A kitchen maid, very devout. She's dismissed with a good reference and a long way to go. ${h.gain(s, { suspicion: -3 })}.`; return `You never find out. ${h.gain(s, { suspicion: 3 })}.`; } },
    { t: "Step over it every day, smiling", hint: "Will.", go(s, h) { return h.chance(s, 0.3 + st(s, "will") * 0.035) ? `Whoever it was gives up. ${h.gain(s, { suspicion: -4 })}.` : `You limp, a little. ${h.gain(s, { hp: -5, suspicion: 2 })}.`; } }
  ] });
ev({ id: "omen_comet", once: 1, when: s => T(s) >= 2 && s.turn >= 20, title: "A comet over Thalmere",
  text: "A comet hangs over the realm for a month, red-tailed. The priests say it means evil walks the land. The people look at their lords.",
  choices: [
    { t: "Say it's a sign of your good fortune", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) return `Your banner is redrawn with a comet on it. ${h.gain(s, { renown: 4 })}.`; return `People laugh, uneasily. ${h.gain(s, { suspicion: O(s) ? 3 : 0 })}.`; } },
    { t: "Lead the prayers", go(s, h) { church(s, 3); return `You get most of the words right. ${h.gain(s, { suspicion: O(s) ? -3 : 0 })}.`; } },
    { t: "Ignore it", go: () => "It goes away. The talk takes longer." }
  ] });
ev({ id: "companion_doubt", cd: 24, when: s => O(s) && s.companion && s.companion.alive && s.companion.bond < 45 && s.infamy >= 10, title: s => `${s.companion.name} has doubts`,
  text: s => `${s.companion.name} won't meet your eye. "This isn't what the art is for. You're becoming the thing they say we are."`,
  choices: [
    { t: "Listen", go(s, h) { h.bond(s, 10); return "You don't agree. But you listen, and that counts."; } },
    { t: "Argue", hint: "Presence.", go(s, h) { if (h.chance(s, 0.3 + st(s, "presence") * 0.03)) { h.bond(s, 5); return "By the end of the night they half believe you."; } h.bond(s, -8); return "Neither of you sleeps."; } },
    { t: "Remind them who has power now", go(s, h) { h.bond(s, -15); return `${s.companion.name} goes quiet. Very quiet.`; } }
  ] });
ev({ id: "raven", once: 1, when: s => ART(s) && ARTR(s) >= 1, title: "A raven at the window",
  text: "A raven has sat on your windowsill every morning for a week. It looks at you like it's waiting for orders.",
  choices: [
    { t: "Give it one", go(s, h) { s.flags.raven = 1; return `It flies to the church and back with a ribbon from the altar. A familiar. ${h.gain(s, { mana: 10, lore: 1 })}.`; } },
    { t: "Shoo it", go: () => "It comes back. Ravens do." }
  ] });
ev({ id: "hedge_wizard", cd: 40, when: s => ART(s) && ARTR(s) >= 1, title: "Another of us",
  text: "A hedge-wizard in Reedwick sends a message: he knows what you are, because he's something like it. He'd trade a secret for a secret.",
  choices: [
    { t: "Trade", go(s, h) { return `He teaches you a trick with candle smoke. You teach him something about the dead. Now two people know. ${h.gain(s, { lore: 1, necro: 40, suspicion: 4 })}.`; } },
    { t: "Kill him before he talks", go(s, h) { h.chron(s, "Killed a hedge-wizard who knew your secret."); return `${h.gain(s, { infamy: 2, necro: 20 })}. He had a book. You keep it.`; } },
    { t: "Ignore him", go: () => "He doesn't write again." }
  ] });
ev({ id: "tithe_audit", cd: 30, when: s => T(s) >= 4 && s.crown, title: "The Church's auditors",
  text: "Two grey-robed clerks from Kingsreach arrive to count your tithes, every sheaf and every penny, back ten years.",
  choices: [
    { t: "Open the books", hint: s => `It could cost ${fmt(g(s, 8))} gold.`, go(s, h) { if (h.chance(s, 0.5)) { church(s, 3); return "They find everything in order and leave disappointed."; } church(s, -2); return `They find a shortfall. ${h.gain(s, { gold: -g(s, 8) })}.`; } },
    { t: "Feed them very well", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { church(s, 1); return `They count slower, and kinder. ${h.gain(s, { gold: -g(s, 3) })}.`; } },
    { t: "Lose the old books", go(s, h) { church(s, -4); return "A fire in the muniment room. Very sad."; } }
  ] });

STAGE = 6;
/* ================= Stage 6: the darkness, court depth, war and the crown ================= */
const DK = s => s.dark && T(s) >= 3;
const GA = s => BL.gloamActive && BL.gloamActive(s);
const DN = () => C.DARK_NAME || "the Gloam";
const DP = s => s.dep && T(s) >= 4;
const KG = s => T(s) >= 6 && s.realm;
ev({ id: "north_refugees", cd: 16, when: s => DK(s) && T(s) >= 4 && (GA(s) || s.dark.pressure >= 35), title: "Carts from the north",
  text: s => GA(s) ? `A river of carts and walking families comes down from the north, running from ${DN()}. They want to camp under your walls.` : "Whole villages from under the Teeth are coming south. They say the beasts come down every night now.",
  choices: [
    { t: "Take them in", hint: "Food, and strong backs.", go(s, h) { for (const id of direct(s).slice(0, 2)) s.realm.hold[id].levy = Math.round(s.realm.hold[id].levy * 1.04); return `${h.gain(s, { food: -50, renown: 3 })}. They work your fields and fill your levies.`; } },
    { t: "Feed them and send them on", go(s, h) { return `They wave until the bend in the road. ${h.gain(s, { food: -20, renown: 1 })}.`; } },
    { t: "Close the gates", go(s, h) { return `They camp in the ditch for a week, then move on, fewer. ${h.gain(s, { infamy: 2 })}.`; } }
  ] });
ev({ id: "trophy_lords", cd: 24, when: s => DK(s) && T(s) >= 4 && s.dark.pressure >= 20, title: "Lordlings want a monster",
  text: s => `Three young lords of House ${HN(HX(s))} want to ride into the Fangwood and bring home something with too many teeth. They'd like you to lead them.`,
  choices: [
    { t: "Lead them", go(s, h) { h.fight(s, "wildalpha", 0.7, "On the third day, something finds you first.", "trophy_lords"); return ""; } },
    { t: "Refuse: the Wilds aren't a game", go(s, h) { hop(s, HX(s), -2); return "They go anyway. Two come back."; } }
  ],
  after: (s, h, r) => { hop(s, HX(s), r === "won" ? 8 : -4); if (s.dark) s.dark.pressure = Math.max(0, s.dark.pressure - (r === "won" ? 3 : 0)); return r === "won" ? `You bring home a head the size of a cart wheel, and three lordlings who'd die for you. ${h.gain(s, { renown: 5 })}.` : `One of the lordlings doesn't come home. His house blames you. ${h.gain(s, { hp: -8 })}.`; } });
ev({ id: "teeth_beacon", cd: 16, when: s => DK(s) && s.dark.pressure >= 15, title: "The beacon on the Teeth",
  text: "The old watchmen at the {passN} beacon haven't been paid since the old king died. They want firewood, bread and a reason to stay.",
  choices: [
    { t: "Pay and supply them", hint: s => `${fmt(g(s, 6))} gold.`, req: pay(s => g(s, 6)), go(s, h) { s.dark.pressure = Math.max(0, s.dark.pressure - 6); return `The beacon burns every night. You'll have warning. ${h.gain(s, { gold: -g(s, 6) })}.`; } },
    { t: "Send them home", go(s, h) { s.dark.pressure = Math.min(100, s.dark.pressure + 3); return "The beacon goes dark."; } }
  ] });
ev({ id: "gloamed_son", cd: 20, when: s => DK(s) && GA(s), title: "He came home",
  text: s => `A widow's son died fighting ${DN()} in the autumn. Last night he walked back to her door, grey-eyed and silent, and stood there until dawn.`,
  choices: [
    { t: "Burn him", go(s, h) { return `It's done kindly, with the mother's leave. ${h.gain(s, { renown: 1 })}.`; } },
    { t: "Try to free him with the art", hint: "The art.", req: s => !O(s) ? "You'd need the art." : null, go(s, h) { if (h.chance(s, 0.3 + ARTR(s) * 0.1)) return `You pull ${DN()} out of him. He's just dead now, and still. His mother thanks you without knowing what you did. ${h.gain(s, { necro: 50 })}.`; return `${DN()} pushes back. You stagger. ${h.gain(s, { hp: -10, mana: -10 })}.`; } },
    { t: "Let her keep him a night", go(s, h) { return h.chance(s, 0.5) ? "In the morning he's gone, and so is she." : "In the morning he's gone. She's sitting on the step, smiling."; } }
  ] });
ev({ id: "front_deserters", cd: 16, when: s => DK(s) && GA(s) && T(s) >= 4, title: "Men who ran",
  text: s => `Your patrols caught a dozen men who fled the northern line. They saw what ${DN()} does to the dead, they say, and they couldn't.`,
  choices: [
    { t: "Hang them", go(s, h) { return `The others stand firmer for it. ${h.gain(s, { infamy: 2 })}.`; } },
    { t: "Send them to dig graves in the south", go: () => "Useful work, far from the front. Some of them weep with gratitude." },
    { t: "Send them back with you", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) { s.pool.infantry = (s.pool.infantry || 0) + 12; return "You stand beside them in the line. They don't run again."; } return "They run again at the first grey face."; } }
  ] });
ev({ id: "fire_temper", cd: 20, when: s => O(s) && s.hero.fire >= 0, title: "The Fire, in anger",
  text: s => "In a shouting match with " + who(s, "marshal", "your marshal", "a quartermaster") + ", the candles in the room flare a foot high and a tapestry catches. Three servants saw.",
  choices: [
    { t: "Call it a draught", hint: "Cunning.", go(s, h) { return h.chance(s, 0.4 + st(s, "cunning") * 0.02) ? "A draught, an old tapestry. It happens." : `Nobody believes in draughts like that. ${h.gain(s, { suspicion: 6 })}.`; } },
    { t: "Pay the servants well", hint: s => `${fmt(g(s, 3))} gold.`, req: s => s.gold < g(s, 3) ? "Not enough gold." : null, go(s, h) { return `They saw nothing. They'd like it known how much of nothing they saw. ${h.gain(s, { gold: -g(s, 3), suspicion: 2 })}.`; } },
    { t: "Learn from it", go(s, h) { s.hero.fire = (s.hero.fire || 0) + 30; return `Anger is a key. Now you know where the door is. ${h.gain(s, { suspicion: 3 })}.`; } }
  ] });
ev({ id: "beast_cub", once: 1, when: s => DK(s) && s.dark.pressure >= 25, title: "A cub from the Fangwood",
  text: "Hunters bring you a cub from the Fangwood in a sack: a wolf the size of a mastiff already, with eyes like lamps.",
  choices: [
    { t: "Raise it", go(s, h) { s.flags.fangCub = 1; return `It follows you like a dog and frightens every horse in the stable. Visitors stare. ${h.gain(s, { renown: 3 })}.`; } },
    { t: "Kill it", go: () => "Its mother will come looking. Or she won't. Kinder this way." },
    { t: "Give it to the king's menagerie", go(s, h) { if (KH(s)) hop(s, KH(s), 4); return `${h.gain(s, { renown: 1 })}. It eats a keeper in a year.`; } }
  ] });
ev({ id: "lost_patrol", cd: 20, when: s => DK(s) && T(s) >= 4 && s.dark.pressure >= 20, title: "A patrol didn't come back",
  text: "Twenty riders went up {pass} a week ago and didn't come back.",
  choices: [
    { t: "Go after them", go(s, h) { h.fight(s, "wildalpha", 0.8, "You find their horses first, and what took them.", "lost_patrol"); return ""; } },
    { t: "Write them off", go(s, h) { s.dark.pressure = Math.min(100, s.dark.pressure + 2); return "Twenty letters to twenty families."; } }
  ],
  after: (s, h, r) => r === "won" ? `Six of them are alive, in a cave, half mad. ${h.gain(s, { renown: 4 })}.` : `You find nothing but blood and come back with less. ${h.gain(s, { hp: -6 })}.` });
ev({ id: "fallen_memorial", once: 1, when: s => s.dark && (s.dark.broken || s.dark.tide >= 1) && T(s) >= 4, title: "The names of the fallen",
  text: s => `The war with ${DN()} is over. The widows of the north ask for a stone with the names of the dead on it.`,
  choices: [
    { t: "Raise it at Kingsreach", hint: s => `${fmt(g(s, 15))} gold.`, req: pay(s => g(s, 15)), go(s, h) { h.chron(s, `Raised the stone of the fallen of the war with ${DN()}.`); return `Ten thousand names, and room for more. ${h.gain(s, { gold: -g(s, 15), renown: 6 })}.`; } },
    { t: "Raise it in the north", hint: s => `${fmt(g(s, 6))} gold.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -g(s, 6), renown: 3 })}. Where they fell.`; } }
  ] });
ev({ id: "guild_feud", cd: 20, when: s => DP(s) && Object.keys(s.dep.guilds || {}).length, title: "Guild against guild",
  text: "The weavers and the merchants are at war over who sets the price of cloth. There's been a stabbing in the market.",
  choices: [
    { t: "Side with the merchants", go(s, h) { return `${h.gain(s, { gold: g(s, 8) })}. The weavers sulk.`; } },
    { t: "Side with the weavers", go(s, h) { return `${h.gain(s, { renown: 1 })}. Cheaper cloth for your people.`; } },
    { t: "Set the price yourself", go(s, h) { return "Nobody's happy. That's how you know it's fair."; } }
  ] });
ev({ id: "ferrant_dinner", cd: 24, when: s => DP(s) && (s.dep.loans || []).length, title: "Dinner with the bankers",
  text: s => `A factor of ${(C.BANK && C.BANK.name) || "the bank"} invites you to dinner. Very good wine. He mentions your loan only once, at the end, very politely.`,
  choices: [
    { t: "Charm him", hint: "Presence.", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) { s.dep.credit = Math.min(100, (s.dep.credit || 50) + 6); return "He writes home that you're a safe investment."; } return "He's charmed. He's also a banker."; } },
    { t: "Pay something early", hint: s => `${fmt(g(s, 8))} gold.`, req: pay(s => g(s, 8)), go(s, h) { s.dep.credit = Math.min(100, (s.dep.credit || 50) + 10); const l = s.dep.loans[0]; if (l && l.owed) l.owed = Math.max(0, l.owed - g(s, 8)); return `${h.gain(s, { gold: -g(s, 8) })}. The Ferrant ledgers smile on you.`; } }
  ] });
ev({ id: "caravan_lost", cd: 20, when: s => DP(s) && Object.keys(s.dep.routes || {}).length, title: "A caravan in the snow",
  text: "Your best salt caravan is lost in the snows on the Greyspine road. The drivers' families wait at the gate.",
  choices: [
    { t: "Send riders to search", hint: s => `It could cost ${fmt(g(s, 6))} gold.`, go(s, h) { return h.chance(s, 0.6) ? `They're found frozen but alive, salt and all. ${h.gain(s, { renown: 2 })}.` : `They find the mules. ${h.gain(s, { gold: -g(s, 6) })}.`; } },
    { t: "Pay the families", hint: s => `${fmt(g(s, 6))} gold.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { return `${h.gain(s, { gold: -g(s, 6), renown: 1 })}. The salt is gone.`; } }
  ] });
ev({ id: "witch_gift", cd: 30, when: s => DP(s) && (s.dep.witches || []).some(w => w.status === "ally"), title: "A gift from the fen",
  text: s => `${s.dep.witches.find(w => w.status === "ally").name} sends you a little bag of something that moves when you're not looking at it. A note says: "For a bad day."`,
  choices: [
    { t: "Keep it close", go(s, h) { return `${h.gain(s, { mana: 20, hp: 10 })}. On the bad day, it works.`; } },
    { t: "Send something back", hint: s => `${fmt(g(s, 2))} gold.`, req: s => s.gold < g(s, 2) ? "Not enough gold." : null, go(s, h) { const w = s.dep.witches.find(w => w.status === "ally"); w.att = clamp((w.att || 0) + 10, -100, 100); return `${h.gain(s, { gold: -g(s, 2) })}. A friendship of the strange.`; } }
  ] });
ev({ id: "choir_hymn", cd: 24, when: s => DP(s) && s.dep.cult && s.dep.cult.str >= 15 && !s.dep.cult.gone, title: "A song with no words",
  text: s => `In the market this morning, a dozen people stopped what they were doing and hummed the same tune together. Then they went on as if nothing happened. ${(C.CULT && C.CULT.name) || "The cult"} is closer than you thought.`,
  choices: [
    { t: "Seize them all", go(s, h) { s.dep.cult.str = Math.max(0, s.dep.cult.str - 6); return `They don't resist. They hum in your cells. ${h.gain(s, { infamy: 1 })}.`; } },
    { t: "Follow one home", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.35 + st(s, "cunning") * 0.03)) { s.dep.cult.str = Math.max(0, s.dep.cult.str - 10); s.dep.cult.known = 1; return "A cellar under a cooper's shop, and a list of names."; } return "You lose them in the crowd."; } },
    { t: "Hum along", hint: "Find out what it does.", go(s, h) { return `It's beautiful and terrible and you understand something about ${DN()} you'd rather not. ${h.gain(s, { lore: 1, hp: -5 })}.`; } }
  ] });
ev({ id: "rival_letter", cd: 24, when: s => DP(s) && (s.dep.rivals || []).some(r => !r.done), title: "A letter with no name",
  text: s => `A letter arrives with no signature: "You haven't forgotten me. I haven't forgotten you." The hand looks like ${s.dep.rivals.find(r => !r.done).name}'s.`,
  choices: [
    { t: "Have them found", go(s, h) { const r = s.dep.rivals.find(r => !r.done); r.back = Math.min(r.back || s.turn + 8, s.turn + 2); return "Your agents start looking. Whatever happens next, it'll be soon."; } },
    { t: "Burn it", go: () => "The ashes don't tell you anything." },
    { t: "Write back", go(s, h) { const r = s.dep.rivals.find(r => !r.done); r.grudge = Math.max(0, (r.grudge || 50) - 15); return "You write something honest. It may help. It may not."; } }
  ] });
ev({ id: "faction_dinner", cd: 24, when: s => DP(s) && (s.dep.factions || []).length, title: "A dinner you weren't invited to",
  text: s => `Your lords met for dinner last week at ${hm(s.dep.factions[0].leader)}. You weren't invited. ${who(s, "spymaster", "Your spymaster has", "Somebody's cook has sent you")} a list of the toasts.`,
  choices: [
    { t: "Turn up uninvited next time", hint: "Presence.", go(s, h) { if (h.chance(s, 0.3 + st(s, "presence") * 0.03)) { const F = s.dep.factions[0]; for (const id of F.members) lop(s, id, 4); return "You walk in, sit down, and pour. By the end of the night they're toasting you."; } return "The silence when you walk in is the loudest thing you've ever heard."; } },
    { t: "Invite the weakest one to your own table", go(s, h) { const F = s.dep.factions[0]; const id = F.members[F.members.length - 1]; lop(s, id, 10); return `${LORD(s, id) ? LORD(s, id).name : "He"} comes, and eats, and wonders which side ${LORD(s, id) && LORD(s, id).sex === "f" ? "she" : "he"}'s on.`; } },
    { t: "Ignore it", go: () => "Lords will dine." }
  ] });
ev({ id: "war_widows", cd: 16, when: s => T(s) >= 4 && s.realm && BL.atWar(s).length, title: "The widows' petition",
  text: s => `The war with House ${HN(BL.atWar(s)[0])} has made a hundred widows in your lands. They come to your gate in black, together.`,
  choices: [
    { t: "Pension them", hint: s => `${fmt(g(s, 10))} gold.`, req: pay(s => g(s, 10)), go(s, h) { return `${h.gain(s, { gold: -g(s, 10), renown: 3 })}. Your soldiers fight better knowing.`; } },
    { t: "Promise them victory", hint: "Presence.", go(s, h) { return h.chance(s, 0.3 + st(s, "presence") * 0.03) ? `They go home with something like hope. ${h.gain(s, { renown: 1 })}.` : "They go home with nothing."; } },
    { t: "Send them away", go(s, h) { return `${h.gain(s, { infamy: 1 })}. The black dresses are seen in every market.`; } }
  ] });
ev({ id: "enemy_envoy", cd: 16, when: s => T(s) >= 4 && s.realm && BL.atWar(s).length, title: "An envoy under a white flag",
  text: s => `House ${HN(BL.atWar(s)[0])} sends an envoy under a white flag. Not to make peace: to trade prisoners, and to look at your walls.`,
  choices: [
    { t: "Trade prisoners", go(s, h) { hop(s, BL.atWar(s)[0], 3); return "Thin men go both ways across the field."; } },
    { t: "Blindfold him and talk", go(s, h) { return "He sees nothing, and says less."; } },
    { t: "Show him everything", hint: "Let them fear you.", go(s, h) { hop(s, BL.atWar(s)[0], -2); return h.chance(s, 0.5) ? "He goes home pale. Their next attack is half-hearted." : "He goes home and draws a very good map."; } }
  ] });
ev({ id: "siege_tunnel", cd: 24, when: s => T(s) >= 4 && s.realm && BL.atWar(s).length && direct(s).length, title: "Digging in the dark",
  text: s => `The miners at ${hm(H1(s))} hear knocking under the wall. Somebody is tunnelling in.`,
  choices: [
    { t: "Countermine", go(s, h) { h.fight(s, "thug", 1.3, "You break through into their tunnel. It's dark and very close.", "siege_tunnel"); return ""; } },
    { t: "Flood it", go(s, h) { return `You divert the moat. Screams, then nothing. ${h.gain(s, { infamy: 1 })}.`; } }
  ],
  after: (s, h, r) => r === "won" ? `You collapse their tunnel on their own sappers. ${h.gain(s, { renown: 3 })}.` : `They push you back, but the tunnel floods anyway. ${h.gain(s, { hp: -8 })}.` });
ev({ id: "king_petitions", cd: 12, when: KG, title: "Petition day",
  text: "Once a month the king sits in the great hall and hears anyone who comes. Today: a widow, a merchant, a madman and a boy with a goose.",
  choices: [
    { t: "Hear them all, all day", go(s, h) { return `Your back aches and the realm loves you. ${h.gain(s, { renown: 3 })}.`; } },
    { t: "Hear the merchant first", go(s, h) { return `${h.gain(s, { gold: g(s, 3) })}. He was grateful in the usual way.`; } },
    { t: "Let the chancellor do it", go(s, h) { return `${h.gain(s, { renown: -1 })}. They came to see a king.`; } }
  ] });
ev({ id: "king_assassin", cd: 30, when: KG, title: "A knife at the coronation mass",
  text: s => `A man in a monk's habit gets within six feet of you at mass with a knife in his sleeve. ${((s.court && s.court.wall) || []).some(w => !BL.absent(w)) ? "One of your Pillars" : "A guard"} takes the blade in the arm.`,
  choices: [
    { t: "Question him", hint: s => seat(s, "spymaster") ? "Your spymaster will make him talk." : "Cunning.", go(s, h) { if (h.chance(s, seat(s, "spymaster") ? 0.7 : 0.3 + st(s, "cunning") * 0.02)) { const hx = HX(s, 9); hop(s, hx, -10); return `He names House ${HN(hx)}. Whether it's true or not, you'll act on it.`; } return "He dies under questioning without a name."; } },
    { t: "Hang him at the gate", go(s, h) { return `${h.gain(s, { infamy: 1 })}. A message.`; } },
    { t: "Pardon him publicly", go(s, h) { return `The realm talks about your mercy for a year. ${h.gain(s, { renown: 4 })}.`; } }
  ], });
ev({ id: "king_coinage", once: 1, when: KG, title: "Your face on the coin",
  text: "The royal mint needs a new die. The engraver wants to know how you'd like to be shown.",
  choices: [
    { t: "Crowned and armoured", go(s, h) { return `${h.gain(s, { renown: 2 })}. Every peasant in Thalmere will carry your face.`; } },
    { t: "Plain, bareheaded", go(s, h) { return `${h.gain(s, { renown: 1 })}. The people like it more than the lords do.`; } },
    { t: "With your house's arms instead", go(s, h) { return `${h.gain(s, { renown: 1 })}. The house first. Always.`; } }
  ] });
ev({ id: "king_pardon", cd: 24, when: KG, title: "A general pardon",
  text: s => who(s, "hand", "Your Right Hand", "One of your clerks") + " suggests a general pardon for your name day: every debtor and petty thief in the realm, free.",
  choices: [
    { t: "Pardon them", go(s, h) { return `The gaols empty. The roads are a little more dangerous, and the realm a little happier. ${h.gain(s, { renown: 4 })}.`; } },
    { t: "Pardon only the debtors", hint: s => `${fmt(g(s, 2))} gold.`, req: s => s.gold < g(s, 2) ? "Not enough gold." : null, go(s, h) { return `The debtors go home, and find the others waiting. ${h.gain(s, { renown: 2, gold: -g(s, 2) })}.`; } },
    { t: "No", go: () => "The gaols stay full." }
  ] });
ev({ id: "king_heir_match", cd: 30, when: s => KG(s) && s.dyn && BL.heir && BL.heir(s) && age(s, BL.heir(s)) >= 14, title: "Velmar wants your heir",
  text: s => `The Free Cities of Velmar ask for ${BL.heir(s).name}'s hand for the son of their First Merchant. Money, ships, and a foreign court.`,
  choices: [
    { t: "Promise nothing, take the gifts", hint: "Cunning.", go(s, h) { return h.chance(s, 0.4 + st(s, "cunning") * 0.02) ? `Three ships of gifts and no promise. ${h.gain(s, { gold: g(s, 8) })}.` : "Velmar wants an answer, and is offended by the lack of one."; } },
    { t: "Decline", go(s, h) { love(BL.heir(s), 3); return "Your heir stays in Thalmere, and is relieved."; } }
  ] });
ev({ id: "king_ill", cd: 30, when: s => KG(s) && s.hero.age >= 40, title: "The king is ill",
  text: "A fever. Only three days, but the court counted them, and the great houses sent riders to each other.",
  choices: [
    { t: "Show yourself on the walls", go(s, h) { return `Pale and upright. The riders turn around. ${h.gain(s, { hp: -6, renown: 1 })}.`; } },
    { t: "Rest, and let them wonder", go(s, h) { for (const k of Object.keys(C.HOUSES)) hop(s, k, -1); return `${h.gain(s, { hp: 12 })}. They wondered.`; } }
  ] });
ev({ id: "king_lords_quarrel", cd: 20, when: KG, title: "Two great houses at your table",
  text: s => `House ${HN(HX(s, 10))} and House ${HN(HX(s, 11))} have brought their old quarrel to your court and want the crown to decide it.`,
  choices: s => HX(s, 10) === HX(s, 11) ? [{ t: "Hear the case", go: () => "It's a quarrel inside one house. You let them settle it." }] : [
    { t: s => `For ${HN(HX(s, 10))}`, go(s2) { hop(s2, HX(s2, 10), 8); hop(s2, HX(s2, 11), -8); return "One house cheers, one house sharpens."; } },
    { t: s => `For ${HN(HX(s, 11))}`, go(s2) { hop(s2, HX(s2, 11), 8); hop(s2, HX(s2, 10), -8); return "One house cheers, one house sharpens."; } },
    { t: "A royal marriage between them", hint: "Presence.", go(s2, h) { if (h.chance(s2, 0.35 + st(s2, "presence") * 0.03)) { hop(s2, HX(s2, 10), 4); hop(s2, HX(s2, 11), 4); return "A wedding where there would have been a war."; } return "Both houses think the other side got the better match."; } }
  ] });
ev({ id: "relic_crown", once: 1, when: KG, title: "The old crown",
  text: "Masons repairing the Kingsreach crypt find a crown older than the kingdom: iron, with seven teeth of black stone.",
  choices: [
    { t: "Wear it at the next court", go(s, h) { return `The lords go quiet when they see it. ${h.gain(s, { renown: 5, suspicion: O(s) ? 2 : 0 })}.`; } },
    { t: "Give it to the Church", go(s, h) { church(s, 8); return `${h.gain(s, { renown: 1 })}. The Hierarch locks it away and tells no one what it is.`; } },
    { t: "Ask it what it knows", hint: "The art.", req: s => !O(s) ? "You'd need the art." : null, go(s, h) { return `It knew a king who called back the dead, before there was a Church to stop him. ${h.gain(s, { lore: 2, necro: 60 })}.`; } }
  ] });

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
