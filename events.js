/* Bloodline events. Each: id, when(s,h), w (weight), once/cd, title, text, choices [{t, hint, show, req, go}], after (fight results).
   go() returns the result text. h is the engine's helper set (gain, fight, battle, chance, ...). */
(function (root) {
const E = [];
const ev = o => E.push(o);
const O = s => s.origin;
const st = (s, k) => s.hero.stats[k];
const T = s => s.title;
const her = s => s.hero.sex === "f" ? "her" : "his";
const comp = s => s.companion && s.companion.alive ? s.companion.name : null;

/* ================= the origin ================= */
ev({ id: "origin", manual: 1, title: "The night it found you",
  // v1.6.9 (Renzio): the pact is the only way in; each background meets the Pale Envoy its own way
  text: s => ({
    farmhand: "Ploughing the last furrow by {hills}, your blade struck stone. Not stone: a door. That night a man pale as candle-wax stood in the furrow, though no one had walked the field.",
    squire: "The night your knight died, you sat vigil by his body. Near dawn the candles burned cold, and a pale man sat in the pew beside you as if he had always been there.",
    orphan: "Running from the watch, you hid in the old crypts under {town}. A pale man was waiting in the dark, and he knew your name.",
    bastard: "On your sixteenth name-day a stranger left a gift at your door, wrapped in black cloth, with no name. When you opened it, a pale man was standing in the room.",
    acolyte: "Cleaning the locked library, you found a shelf behind the shelf. When you read the first line aloud, a pale man stepped out from between the stacks.",
    sellchild: "After your father's company broke at {battle}, you walked the field among the dead. One of them sat up, pale as candle-wax, and spoke to you.",
    apprentice: "Your mistress in the fen always said the power would come looking for you. Tonight it knocked, and the man at the door was pale as candle-wax."
  }[s.hero.bg]) + " \"I speak for one who is very old,\" he said. \"My master offers a pact. You will grow as no living soul grows. In return, there will be favours asked.\"",
  choices: s => [{ t: "Take the pact", hint: root.BLC.ORIGINS.pact.blurb, go(s, h) { h.setOrigin(s, "pact"); return ORIGIN_TEXT.pact(s); } }] });
const ORIGIN_TEXT = {
  witch: s => "In {fen}, an old woman with river-weed in her hair took your hand. \"You'll do,\" said Old Morwen. \"I'm dying, and the art must go somewhere.\" She taught you the first words that night.",
  book: s => "The book was bound in something that wasn't leather, and half its pages were cut out. A defrocked monk called Brother Aldous found you a week later. \"I can read that,\" he said. \"I've been looking for it for thirty years.\"",
  ring: s => "The ring was bone, carved with a hundred tiny faces. When you put it on, the dead in the churchyard turned in their graves to face you. A grey-haired woman named Ysolde was waiting at the gate. \"It chose you,\" she said. \"I'm sorry.\"",
  pact: s => "You said yes, and the dark said it back. \"My master accepts,\" said the Pale Envoy. \"Grow, then. We will be watching.\" [SYSTEM] The pact is sealed. You will grow faster than anyone alive."
};

/* ================= companions ================= */
ev({ id: "witch_hunter", once: 1, when: s => O(s) === "witch" && s.turn >= 4, w: 3, title: "Morwen's old enemy",
  text: "\"A witch-hunter called Gideon Marsh burned my sister forty years ago,\" Morwen says. \"He's old now, and he's in {town}. I'd like him dead before I am.\"",
  choices: [
    { t: "Kill him for her", hint: "A fight, and a debt repaid.", go(s, h) { h.fight(s, "inquisitor", 0.75, "You find Gideon Marsh alone at evening prayer. He knows what you are the moment he sees you.", "witch_hunter", { unseen: 1 }); return "You went looking for Gideon Marsh."; } },
    { t: "Refuse", go(s, h) { h.bond(s, -15); return "Morwen says nothing for three days. Then she teaches you again, more coldly."; } }
  ],
  after(s, h, r) { if (r === "won") { h.bond(s, 25); return `Gideon Marsh is dead. Morwen weeps, then laughs. ${h.gain(s, { lore: 2, suspicion: 8 })}.`; } return "The old witch-hunter was stronger than he looked."; } });
ev({ id: "witch_dying", when: s => O(s) === "witch" && s.turn >= 14 && comp(s) && (!s.seen.witch_dying || !!(s.flags.morwenKept && root.BL.artRank(s) >= 2)), w: 4, title: "Morwen is dying",
  text: "Morwen can't stand any more. \"There's one thing left to teach,\" she wheezes, \"and you won't like the price.\"",
  choices: [
    { t: "Let her teach you, and let her go", hint: "Deep lore, and a grave to dig.", go(s, h) { s.companion.alive = false; h.chron(s, "Old Morwen died in the fen and left everything she knew."); return `She whispers until dawn, then stops. ${h.gain(s, { lore: 4, necro: 120 })}.`; } },
    { t: "Pay a physician to keep her alive", hint: "80 gold.", req: s => s.gold < 80 ? "Needs 80 gold." : null, go(s, h) { if (root.BL.artRank(s) < 2) s.flags.morwenKept = 1; else delete s.flags.morwenKept; h.bond(s, 20); return `The physician is expensive and baffled. Morwen lives, and is grudgingly grateful. ${h.gain(s, { gold: -80, lore: 1 })}.`; } },
    { t: "Bind her when she dies", hint: "Necromancy C. She'll stay, after a fashion.", req: s => root.BL.artRank(s) < 2 ? "Needs C rank necromancy." : null,
      go(s, h) { delete s.flags.morwenKept; s.companion.role = "the deathless witch of the fen"; h.bond(s, -10); s.companion.bound = 1; h.chron(s, "Bound Old Morwen's spirit when she died. She did not thank you."); return `She dies at dawn, and at dusk she opens her eyes again. "You fool," she says. "You clever, terrible fool." ${h.gain(s, { lore: 3, infamy: 3 })}.`; } }
  ] });
ev({ id: "book_page", cd: 7, when: s => O(s) === "book" && s.turn >= 2, w: 2, title: "A page in a chapel",
  text: "Brother Aldous is excited. \"One of the missing pages is pressed inside a psalter at the chapel in Millbrook. The priest won't sell it. He doesn't know what it is.\"",
  choices: [
    { t: "Steal it at night", go(s, h) { if (h.chance(s, 0.6 + st(s, "cunning") * 0.015)) return `In and out. ${h.gain(s, { lore: 2 })}.`; return `The priest woke. You got the page, but he saw your face. ${h.gain(s, { lore: 2, suspicion: 8 })}.`; } },
    { t: "Buy the whole psalter", hint: "30 gold.", req: s => s.gold < 30 ? "Needs 30 gold." : null, go(s, h) { return `The priest is delighted with the price. ${h.gain(s, { gold: -30, lore: 2 })}.`; } },
    { t: "Leave it", go: () => "Aldous sulks." }
  ] });
ev({ id: "book_order", once: 1, when: s => O(s) === "book" && s.turn >= 9 && comp(s), w: 3, title: "Brother Aldous's past",
  text: "Two men in grey habits come asking for Brother Aldous. \"He stole from our order,\" says the older one. \"Hand him over and we'll forget your name.\"",
  choices: [
    { t: "Send them away with steel", go(s, h) { h.fight(s, "knight", 0.8, "The younger monk draws a sword from under his habit. Not a monk at all.", "book_order"); return "You stood between them and Aldous."; } },
    { t: "Lie to them", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.35 + st(s, "cunning") * 0.03)) { h.bond(s, 15); return "You swear you've never heard of him. They leave, unconvinced but empty-handed."; } h.bond(s, 5); return `They don't believe you, and they'll talk. ${h.gain(s, { suspicion: 10 })}.`; } },
    { t: "Hand him over", go(s, h) { s.companion.alive = false; h.chron(s, "Gave Brother Aldous up to his old order."); return `Aldous looks at you once as they take him. You'll have to read the book alone now. ${h.gain(s, { suspicion: -10 })}.`; } }
  ],
  after(s, h, r) { if (r === "won") { h.bond(s, 25); return `The false monk is dead. Aldous won't stop thanking you. ${h.gain(s, { lore: 1 })}.`; } return "They beat you and left. Aldous tended your wounds, ashamed."; } });
ev({ id: "ring_hunters", cd: 10, when: s => O(s) === "ring" && s.turn >= 3, w: 2, title: "Someone wants the ring",
  text: "Ysolde grips your arm. \"Three men at the inn. They've been asking about a bone ring. They've done this before.\"",
  choices: [
    { t: "Take their leader first", go(s, h) { h.fight(s, "banditchief", 1.1, "You meet their leader in the stable yard before he can gather the others.", "ring_hunters"); return "You went for their leader."; } },
    { t: "Lay a false trail", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.03)) { h.bond(s, 8); return "Ysolde and you lead them north into the Teeth. They don't come back."; } return `They saw through it. You leave town for a while. ${h.gain(s, { gold: -Math.min(s.gold, 15), renown: -1 })}.`; } }
  ],
  after(s, h, r) { if (r === "won") return `Their leader won't hunt anything again. The others scatter. ${h.gain(s, { renown: 2, necro: 30 })}.`; return `They took a purse and ran, but not the ring. ${h.gain(s, { gold: -Math.min(s.gold, 20) })}.`; } });
ev({ id: "ysolde_tale", once: 1, when: s => O(s) === "ring" && s.turn >= 10 && comp(s), w: 2, title: "Ysolde's story",
  text: "By the fire, Ysolde tells you about the last one who wore the ring. \"He became a king,\" she says. \"Then he became something else. I followed him for twenty years and buried him in the end.\"",
  choices: [
    { t: "Ask what he became", go(s, h) { h.bond(s, 10); return `"A lich," she says. "Eternal. Empty." She looks at you a long time. ${h.gain(s, { lore: 2 })}.`; } },
    { t: "Promise you won't", go(s, h) { h.bond(s, 18); return "She smiles for the first time since you met her."; } }
  ] });
ev({ id: "pact_favour", cd: 8, when: s => O(s) === "pact" && s.turn >= 3 && !(s.arc && s.arc.envoy), w: 3, title: "The Envoy asks a favour",
  text: s => `The Pale Envoy is waiting in your room. "A tax-collector in ${root.BLC.NAMES.town[s.turn % 6]} owes my master a debt. Collect it. With his life."`,
  choices: [
    { t: "Do it", hint: "Power, at a price.", go(s, h) { h.chron(s, "Did the Envoy's bloody errand."); return `It's done by moonlight. Something pours into you. ${h.gain(s, { necro: 90, infamy: 4, suspicion: 6 })}.${h.has(s, "cruel") ? "" : h.addTrait(s, "cruel")}`; } },
    { t: "Refuse", go(s, h) { h.bond(s, -12); s.hero.necro = Math.max(0, s.hero.necro - 40); return "The Envoy says nothing. That night your power feels thinner. (-40 necromancy xp)"; } }
  ] });
ev({ id: "pact_price", once: 1, when: s => O(s) === "pact" && s.turn >= 18 && s.companies.length > 0 && !!(s.companies[0] && s.companies[0].captain), w: 4, valid: s => !!(s.companies[0] && s.companies[0].captain), title: "The patron's price",
  text: s => `"My master has been patient," says the Envoy. "Now he wants a life of value. ${s.companies[0].captain.name}, perhaps. Your loyal captain."`,
  choices: [
    { t: s => `Give him ${(s.companies[0].captain || {}).name}`, show: s => !!(s.companies[0] && s.companies[0].captain), hint: "You'd not see your captain again.", go(s, h) { const c = s.companies[0]; h.chron(s, `Gave ${c.captain.name} to the patron.`); c.captain = RB().newCaptain(s, { traits: 1, bond: 12 }); return `${s.companies[0].name} wake to find their captain gone, and never learn why. ${h.gain(s, { necro: 220, infamy: 6 })}.`; } },
    { t: "Give him a prisoner instead", hint: "Presence: will he accept?", go(s, h) { if (h.chance(s, 0.35 + st(s, "presence") * 0.025)) return `The Envoy tastes the air. "Acceptable." ${h.gain(s, { necro: 120, infamy: 3 })}.`; s.hero.wounds = Math.min(3, s.hero.wounds + 1); return "\"No.\" Something reaches inside you and squeezes. You wake bleeding. (A wound.)"; } },
    { t: "Refuse him", go(s, h) { s.hero.wounds = Math.min(3, s.hero.wounds + 2); h.bond(s, -30); return "The Envoy bows and leaves. For a month you cough blood. (Two wounds.)"; } }
  ] });
ev({ id: "companion_fire", cd: 9, when: s => comp(s) && s.companion.bond >= 35 && s.turn >= 5, w: 1.5, title: s => `A night with ${s.companion.name}`,
  text: s => `${s.companion.name} sits with you by the fire, in a talkative mood for once.`,
  choices: [
    { t: "Share a drink and listen", go(s, h) { h.bond(s, 8); return "You talk until the fire is ash."; } },
    { t: "Ask about the art", go(s, h) { h.bond(s, 3); return `A long, strange lesson. ${h.gain(s, { lore: 1 })}.`; } },
    { t: "Keep your distance", go(s, h) { h.bond(s, -6); return "You go to bed early."; } }
  ] });

ev({ id: "ring_stolen", once: 1, when: s => O(s) === "ring" && s.turn >= 14, w: 3, title: "The ring is gone",
  text: "You wake with a bare finger. A thief came through the window in the night, and the ring went with him. Your power feels thin as paper.",
  choices: [
    { t: "Hunt him down", go(s, h) { h.fight(s, "thug", 1.6, "You run the thief down in the tanneries. He's quicker than he looks.", "ring_stolen"); return "You went after the thief."; } },
    { t: "Let Ysolde track it", hint: "Needs a strong bond.", req: s => !comp(s) ? "Ysolde is gone." : null, go(s, h) { if (s.companion.bond >= 50) { h.bond(s, 6); return "Ysolde finds it in a pawnbroker's drawer by nightfall. She doesn't ask what you'd have done without her."; } s.hero.necro = Math.max(0, s.hero.necro - 60); return "It takes her a month. You feel every day of it. (-60 necromancy xp)"; } }
  ],
  after(s, h, r) { if (r === "won") return `The ring is back on your finger, warm as blood. ${h.gain(s, { necro: 20 })}.`; s.hero.necro = Math.max(0, s.hero.necro - 80); return "He got away. You buy the ring back from a fence a month later, poorer and weaker. (-80 necromancy xp)"; } });
ev({ id: "old_battlefield", cd: 14, when: s => O(s) && T(s) >= 1, w: 1, title: "The old dead of {battle}",
  text: "A spring flood has washed open a mass grave under the {battle} bank: soldiers from a war nobody remembers.",
  choices: [
    { t: "Come back at night", req: s => root.BL.hollowUsed(s) >= root.BL.dominion(s) ? "No room in the Hollow." : null, go(s, h) { const room = root.BL.dominion(s) - root.BL.hollowUsed(s), n = Math.max(0, Math.min(h.ri(s, 10, 25), room)); s.hollow.skeleton += n; return n ? `${n} old soldiers stand up out of the mud and follow you into the Hollow. ${h.gain(s, { necro: 25, suspicion: 4 })}.` : "The Hollow can hold no more."; } },
    { t: "Let them lie", go: () => "The river can have them." }
  ] });
ev({ id: "merchant_patron", once: 1, when: s => T(s) >= 2 && T(s) < 4 && st(s, "presence") >= 9, w: 1.2, title: "A merchant prince",
  text: "Ottavia Brandt, who owns half the salt barges on {river}, wants a company she can call on. She offers a fat purse to keep you sweet.",
  choices: [
    { t: "Take her coin", go(s, h) { s.flags.patron = 1; return `${h.gain(s, { gold: 150, renown: 2 })}. She'll call on you one day.`; } },
    { t: "Stay free", go(s, h) { return `${h.gain(s, { renown: 1 })}. Sellswords who can't be bought are rare.`; } }
  ] });

/* ================= suspicion and the Church ================= */
ev({ id: "whispers", cd: 6, when: s => s.suspicion >= 20 && s.suspicion < 45 && O(s), w: 2, title: "Whispers",
  text: "In the market, people stop talking when you pass. The laundress says the shepherd's boy saw you on the Downs at night.",
  choices: [
    { t: "Lie low for a while", go(s, h) { return `You keep to the inn. ${h.gain(s, { suspicion: -4 })}.`; } },
    { t: "Pay the boy to tell a different story", hint: "10 gold.", req: s => s.gold < 10 ? "Needs 10 gold." : null, go(s, h) { return `Now he saw a poacher. ${h.gain(s, { gold: -10, suspicion: -9 })}.`; } },
    { t: "Point them at the old herb-woman", hint: "Someone else pays.", go(s, h) { h.chron(s, "Let an innocent herb-woman take the blame for whispers about the dead."); return `They drag her out that night. ${h.gain(s, { suspicion: -14, infamy: 4 })}.`; } }
  ] });
ev({ id: "orphan_friends", cd: 10, when: s => s.hero.bg === "orphan" && s.suspicion >= 20, w: 2, title: "Old friends from the alleys",
  text: "A girl you used to run with stops you in an alley. \"People are saying things about you. We could say other things, louder.\"",
  choices: [
    { t: "Pay them to spread other stories", hint: "15 gold.", req: s => s.gold < 15 ? "Needs 15 gold." : null, go(s, h) { return `By the end of the week the talk is all about the miller's wife. ${h.gain(s, { gold: -15, suspicion: -12 })}.`; } },
    { t: "Thank her and walk on", go: () => "She shrugs." }
  ] });
ev({ id: "witch_burning", cd: 12, when: s => O(s) && s.turn >= 6, w: 1.2, title: "A burning in the square",
  text: "The Church has found a witch in {town}: a midwife who knows nothing about the art. They'll burn her at noon.",
  choices: [
    { t: "Let it happen", hint: "Eyes go elsewhere.", go(s, h) { return `You watch the smoke rise with everyone else. The hunt for the real witch quiets. ${h.gain(s, { suspicion: -10 })}.`; } },
    { t: "Free her in the night", hint: "A fight with the guard.", go(s, h) { h.fight(s, "knight", 0.7, "You cut through the back of the gaol. A guard sergeant blocks the corridor.", "witch_burning"); return "You went to free the midwife."; } },
    { t: "Speak against the burning", go(s, h) { return `The priests take note of who defends witches. ${h.gain(s, { renown: 1, suspicion: 5 })}.`; } }
  ],
  after(s, h, r) { if (r === "won") { h.chron(s, "Freed a midwife condemned as a witch."); return `She escapes into the fen. ${h.gain(s, { renown: 2, suspicion: 6 })}.${h.has(s, "cruel") ? "" : ""}`; } return `You ran before they saw your face. She burned anyway. ${h.gain(s, { suspicion: 3 })}.`; } });
ev({ id: "inquisitor", cd: 12, when: s => s.suspicion >= 60 && s.suspicion < 85, w: 6, title: "The inquisitor",
  text: "An inquisitor of the Church has come to {town}: Matthias Crane, grey-eyed and patient. He's asking questions about you by name.",
  choices: [
    { t: "Donate generously to his order", hint: "100 gold.", req: s => s.gold < 100 ? "Needs 100 gold." : null, go(s, h) { return `Crane thanks you warmly and keeps watching. ${h.gain(s, { gold: -100, suspicion: -15 })}.`; } },
    { t: "Give him someone else", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.35 + st(s, "cunning") * 0.03)) { h.chron(s, "Fed the inquisitor a false trail; an innocent man hanged."); return `A charcoal-burner hangs for your crimes. ${h.gain(s, { suspicion: -22, infamy: 3 })}.`; } return `Crane sees through it, and smiles. ${h.gain(s, { suspicion: 10 })}.`; } },
    { t: "Kill him on the road", hint: "He's no priest with a sword.", go(s, h) { h.fight(s, "inquisitor", 1.0, "You catch Matthias Crane on the {patronHold} road at dusk. He draws a blade blessed against things like you.", "inquisitor", { unseen: 1 }); return "You went after the inquisitor."; } },
    { t: "Leave {town} for a season", go(s, h) { s.contracts = []; return `You take your band into the hills. ${h.gain(s, { suspicion: -10, renown: -2 })}.`; } }
  ],
  after(s, h, r) { if (r === "won") { s.flags.killedInquisitor = (s.flags.killedInquisitor || 0) + 1; h.chron(s, "Killed the inquisitor Matthias Crane.", true); return `Crane dies in the ditch. The Church will send another, angrier. ${h.gain(s, { suspicion: -12, infamy: 6 })}.`; } return `He let you live, which is worse. ${h.gain(s, { suspicion: 15 })}.`; } });
ev({ id: "accused", cd: 6, when: s => s.suspicion >= 85 && s.suspicion < 100, w: 10, force: 1, title: "Accused",
  text: "A priest stands on the steps of the {town} church and names you a necromancer before half the town.",
  choices: [
    { t: "Answer him before the crowd", hint: "Presence.", go(s, h) { if (h.chance(s, 0.25 + st(s, "presence") * 0.03 + (h.has(s, "silver") ? 0.15 : 0))) return `You laugh, and the crowd laughs with you. ${h.gain(s, { suspicion: -18 })}.`; return `The crowd isn't laughing. ${h.gain(s, { suspicion: 6 })}.`; } },
    { t: "Flee with what you can carry", hint: "Half your gold and a third of your men stay behind.", go(s, h) { s.gold = Math.floor(s.gold / 2); for (const c of s.companies) c.men = Math.floor(c.men * 0.7); return `You ride out at night. Half your gold and a third of your men stay behind. ${h.gain(s, { suspicion: -25, renown: -5 })}.`; } },
    { t: "Demand trial by combat", go(s, h) { h.fight(s, "inquisitor", 1.15, "The Church sends its champion into the square.", "accused"); return "You demanded trial by combat."; } }
  ],
  after(s, h, r) { if (r === "won") return `God, it seems, is on your side. ${h.gain(s, { suspicion: -30, renown: 5 })}.`; return `You lost, and lived. The Church takes that as proof. ${h.gain(s, { suspicion: 10 })}.`; } });
ev({ id: "trial", cd: 4, when: s => s.suspicion >= 100, w: 100, force: 1, title: "The trial",
  text: "They come for you at dawn with chains and torches. The pyre is already built.",
  choices: [
    { t: "Cut your way out", go(s, h) { h.fight(s, "inquisitor", 1.3, "The inquisitor's champion stands between you and the door.", "trial"); return "You fought."; } },
    { t: "Talk your way out", hint: "Presence. Very hard.", go(s, h) { if (h.chance(s, 0.1 + st(s, "presence") * 0.02)) return `Somehow, impossibly, they let you go. ${h.gain(s, { suspicion: -40 })}.`; h.die(s, root.BL.htext(s, "Burned as a necromancer in the square at {town}")); return "They didn't listen."; } },
    { t: "Let them see", hint: "Not an escape: an answer. Your dead come up into the square, and nobody lights anything. The whole realm knows, from today.", show: s => s.title >= 3 && root.BL.hollowCount(s) > 0 && s.crown && !s.crown.revealed, go(s, h) { return root.BL.unveil(s, "forced"); } },
    { t: "Open the Hollow", hint: "Your dead tear the gaol apart. Everyone will know.", show: s => root.BL.hollowCount(s) > 0, go(s, h) { s.suspicion = 60; s.flags.outed = 1; h.chron(s, "The dead broke {town}'s gaol open to free their master.", true); return `The walls come down. You walk out through screaming streets. ${h.gain(s, { infamy: 30, renown: -10 })}.`; } }
  ],
  after(s, h, r) { if (r === "won") { s.suspicion = 70; return `You escape over the walls, a hunted outlaw. ${h.gain(s, { infamy: 12, renown: -5 })}.`; } h.die(s, root.BL.htext(s, "Burned as a necromancer in the square at {town}")); return ""; } });
ev({ id: "church_tithe", cd: 12, when: s => T(s) >= 2 && T(s) < 4, w: 1.2, title: "The Church's tithe",
  text: "A deacon arrives with a ledger. Free companies in {region} are to pay a tithe for the Church's protection.",
  choices: [
    { t: "Pay it", hint: "A tenth of your gold.", go(s, h) { const g = Math.round(s.gold / 10); return `The deacon blesses your banner. ${h.gain(s, { gold: -g, suspicion: -6 })}.`; } },
    { t: "Refuse", go(s, h) { return `The deacon writes your name in a different ledger. ${h.gain(s, { suspicion: 5, renown: 1 })}.`; } }
  ] });
ev({ id: "drunk_priest", cd: 14, when: s => O(s) && s.turn >= 4, w: 1, title: "A drunk priest",
  text: "A priest deep in his cups tells the tavern that the Church knows a necromancer walks {region}. \"We'll find him,\" he slurs. \"We always do.\"",
  choices: [
    { t: "Buy him drinks and listen", hint: "5 gold.", req: s => s.gold < 5 ? "Needs 5 gold." : null, go(s, h) { return `He tells you which villages they're watching. ${h.gain(s, { gold: -5, suspicion: -5 })}.`; } },
    { t: "Leave", go: () => "You finish your ale and go." }
  ] });

/* ================= the dead ================= */
ev({ id: "hanged_man", cd: 6, when: s => O(s), w: 1.5, title: "The hanged man",
  text: "A thief hangs at the Kettle Cross gibbet, two days dead. No one will miss him.",
  choices: [
    { t: "Take him at night", req: s => root.BL.hollowUsed(s) >= root.BL.dominion(s) ? "No room in the Hollow." : null, go(s, h) { if (root.BL.hollowUsed(s) >= root.BL.dominion(s)) return "The Hollow has no room for him."; s.hollow.skeleton++; return `One more for the Hollow. ${h.gain(s, { necro: 12, suspicion: 2 })}.`; } },
    { t: "Leave him to the crows", go: () => "The crows are grateful." }
  ] });
ev({ id: "grave_robbers", cd: 10, when: s => O(s), w: 1.2, title: "Grave robbers on the Downs",
  text: "Grave robbers are digging into a barrow. They've already pulled up a dozen old dead.",
  choices: [
    { t: "Kill them and keep the dead", go(s, h) { h.fight(s, "bandit", 1.1, "Their leader swings a spade at your head.", "grave_robbers", { unseen: 1 }); return "You came down on the grave robbers."; } },
    { t: "Scare them off", go(s, h) { return `They run. The old bones are yours. ${h.gain(s, { necro: 15 })}.`; } }
  ],
  after(s, h, r) { if (r !== "won") return "They got away with their spades and your pride."; const room = root.BL.dominion(s) - root.BL.hollowUsed(s), n = Math.max(0, Math.min(14, room)); s.hollow.skeleton += n; return `${n ? `${n} ${n === 1 ? "skeleton" : "skeletons"} for the Hollow` : "No room in the Hollow for them"}, and no one left to tell. ${h.gain(s, { necro: 30 })}.`; } });
ev({ id: "grieving_mother", once: 1, when: s => O(s) && root.BL.artRank(s) >= 1, w: 1, title: "A grieving mother",
  text: "A woman finds you at night. \"They say you can bring them back,\" she whispers. \"My son. Please.\"",
  choices: [
    { t: "Tell her it isn't true", go(s, h) { return `She leaves weeping. She'll tell no one, or everyone. ${h.gain(s, { suspicion: 3 })}.`; } },
    { t: "Raise him for her", hint: "You know what comes back isn't him.", go(s, h) { h.chron(s, "Raised a dead boy for his mother. She screamed."); return `What climbs out of the grave isn't her son. Her scream wakes the village. ${h.gain(s, { suspicion: 14, infamy: 5, necro: 40 })}.`; } },
    { t: "Sit with her until morning", go(s, h) { h.bond(s, 4); return `You don't raise anything. You just listen. ${h.gain(s, { suspicion: -2 })}.`; } }
  ] });
ev({ id: "dead_whisper", cd: 14, when: s => root.BL.artRank(s) >= 2, w: 1, title: "The dead whisper",
  text: "At night the Hollow whispers names: everyone you've ever raised, all at once.",
  choices: [
    { t: "Listen", hint: "Will.", go(s, h) { if (h.chance(s, 0.3 + st(s, "will") * 0.03)) { s.hero.stats.will++; return "You listen until the names make sense. Will +1."; } s.hero.hp = Math.max(1, s.hero.hp - 8); return "You don't sleep for a week. -8 health."; } },
    { t: "Shut them out", go: () => "Silence, eventually." }
  ] });
ev({ id: "fen_lights", cd: 12, when: s => O(s) && s.turn >= 8, w: 1, title: "Lights in the fen",
  text: "Blue lights move across {fen} at night. Someone else is practising the art out there.",
  choices: [
    { t: "Find them", go(s, h) { h.fight(s, "wight", 1.3, "You find a ring of stones and something that used to be a witch.", "fen_lights", { unseen: 1 }); return "You went into the fen."; } },
    { t: "Stay away", go: () => "Not your business. Yet." }
  ],
  after(s, h, r) { if (r === "won") return `Among the stones, a scorched notebook. ${h.gain(s, { lore: 2, necro: 25 })}.`; return "You barely got out of the fen."; } });

/* ================= work, war and the road ================= */
ev({ id: "tavern_brawl", cd: 6, when: s => T(s) <= 1, w: 1.3, title: "A tavern brawl",
  text: "A drunk dock-hand decides he doesn't like your face.",
  choices: [
    { t: "Oblige him", go(s, h) { h.fight(s, "thug", 1, "The tavern clears a space.", "tavern_brawl"); return "Fists up."; } },
    { t: "Walk away", go: () => "He calls you a coward. Nobody remembers by morning." }
  ],
  after(s, h, r) { return r === "won" ? `He won't try that again. ${h.gain(s, { renown: 1 })}.` : "You wake up in the gutter with a lump on your head."; } });
ev({ id: "bandit_toll", cd: 6, when: s => T(s) === 0, w: 1.3, title: "A toll on the road",
  text: "Three bandits block the {battle} road and demand a toll.",
  choices: [
    { t: "Pay them", hint: s => `${Math.min(5, s.gold)} gold.`, go(s, h) { return `They count it twice, and wish you a good road. ${h.gain(s, { gold: -Math.min(5, s.gold) })}.`; } },
    { t: "Fight their leader", go(s, h) { h.fight(s, "bandit", 1.1, "The biggest one steps forward.", "bandit_toll"); return "You drew."; } }
  ],
  after(s, h, r) { return r === "won" ? `The others run. Their purses don't. ${h.gain(s, { gold: h.ri(s, 6, 14), renown: 2 })}.` : `They take the toll and a bit more. ${h.gain(s, { gold: -Math.min(10, s.gold) })}.`; } });
ev({ id: "caravan_alone", cd: 5, when: s => T(s) === 0 && s.turn >= 1, w: 1.5, title: "A merchant needs a guard",
  text: "A wool merchant offers 12 gold to anyone who'll walk beside his cart to {battle}.",
  choices: [
    { t: "Take the job", go(s, h) { if (h.chance(s, 0.5)) { h.fight(s, "bandit", 1, "Halfway there, a bandit jumps from the ditch.", "caravan_alone"); return "You took the job."; } return `An uneventful walk. ${h.gain(s, { gold: 12, renown: 1 })}.`; } },
    { t: "Not today", go: () => "He finds someone else." }
  ],
  after(s, h, r) { return r === "won" ? `The merchant pays double. ${h.gain(s, { gold: 24, renown: 2 })}.` : "The bandit gets the wool. The merchant doesn't pay."; } });
ev({ id: "pit_fix", cd: 10, when: s => s.renown >= 8 && T(s) <= 2, w: 1, title: "A fixed fight",
  text: "The pit master leans close. \"Lose your next bout in the third exchange. Forty gold.\"",
  choices: [
    { t: "Take the money", go(s, h) { return `You fall over convincingly. ${h.gain(s, { gold: 40, renown: -3 })}.`; } },
    { t: "Refuse", go(s, h) { return `He spits. Word gets round that you can't be bought. ${h.gain(s, { renown: 1 })}.`; } }
  ] });
ev({ id: "veteran_joins", cd: 10, when: s => T(s) >= 1 && T(s) < 6, w: 1.3, title: "Veterans for hire",
  text: s => `Twenty grizzled veterans of the old wars, led by ${["a one-eyed sergeant", "a soft-spoken woman with a crossbow", "a giant from the north"][s.turn % 3]}, offer their swords as a company.`,
  choices: [
    { t: "Hire them", hint: "90 gold.", req: s => s.gold < 90 ? "Needs 90 gold." : null, go(s, h) { s.gold -= 90; const t = h.hireFree(s, "infantry", 20, "the Old Guard"); const c = s.companies[s.companies.length - 1]; c.xp = 5; c.gear = 2; return `They know their work.${t}`; } },
    { t: "Turn them away", go: () => "They take service with someone else." }
  ] });
ev({ id: "thieves", cd: 10, when: s => root.BL.men(s) >= 30, w: 1.2, title: "Thieves in the ranks",
  text: "Three of your men were caught stealing from the company chest.",
  choices: [
    { t: "Hang them", go(s, h) { return `The company watches in silence. Nobody steals again. ${h.gain(s, { infamy: 2 })}.`; } },
    { t: "Flog them", go(s, h) { return "A dozen lashes each. Grumbling, but discipline holds."; } },
    { t: "Let it go", hint: s => `${Math.min(25, s.gold)} gold, and word gets round.`, go(s, h) { return `Word gets round that you're soft. ${h.gain(s, { gold: -Math.min(s.gold, 25) })}.`; } }
  ] });
ev({ id: "rival_varn", once: 1, when: s => T(s) >= 1 && T(s) < 4 && s.turn >= 4, w: 2, title: "Varn the Red",
  text: "Varn the Red, captain of the Crimson Spears, laughs at your banner in the market square. \"A child's company,\" he says. \"Come and work for me.\"",
  choices: [
    { t: "Challenge him", go(s, h) { h.fight(s, "rival", 1, "The square clears. Varn grins and draws.", "rival_varn"); return "You challenged Varn."; } },
    { t: "Ignore him", hint: "People heard him.", go(s, h) { return `You finish buying the onions. Somebody behind you does his voice, quite well. ${h.gain(s, { renown: -2 })}.`; } }
  ],
  after(s, h, r) { if (r === "won") { s.flags.varnBeaten = s.turn; h.chron(s, "Humbled Varn the Red in {town} market."); return `Varn yields, bleeding and furious. He'll remember. ${h.gain(s, { renown: 5 })}.`; } return `Varn lets you live, laughing. ${h.gain(s, { renown: -3 })}.`; } });
ev({ id: "varn_revenge", once: 1, when: s => s.flags.varnBeaten && s.turn >= s.flags.varnBeaten + 8 && root.BL.men(s) >= 60, w: 3, title: "Varn returns",
  text: "Varn the Red is back, with his whole company and a scar you gave him. He's waiting at {battle}.",
  choices: [
    { t: "Meet him at {battle}", go(s, h) { const n = Math.round(root.BL.men(s) * h.rf(s, 0.8, 1.2)); h.battle(s, { name: "Varn's revenge", place: root.BL.hplace(root.BL.start(s).battle), att: "them", enemy: h.enemy(s, "raiders", n), intro: "Varn's Crimson Spears come down to the ford, singing.", chain: "event" }); return "You marched to Redford."; } },
    { t: "Avoid him", go(s, h) { return `You take the long road. People notice. ${h.gain(s, { renown: -4 })}.`; } }
  ] });
ev({ id: "camp_fever", cd: 16, when: s => root.BL.men(s) >= 50, w: 1, title: "Camp fever",
  text: "Fever runs through the camp. Men are dying in their tents.",
  choices: [
    { t: "Pay for physicians", hint: "Costs gold.", go(s, h) { const g = Math.min(s.gold, Math.ceil(root.BL.men(s) * 0.4)); return `Most of them live. ${h.gain(s, { gold: -g })}.`; } },
    { t: "Ride it out", hint: "About one in ten will die.", go(s, h) { let lost = 0; for (const c of s.companies) { const d = Math.floor(c.men * 0.1); c.men -= d; lost += d; } s._feverDead = lost; return `${h.fmt(lost)} men die.`; } }
  ] });
ev({ id: "hungry_village", cd: 10, when: s => root.BL.men(s) >= 40, w: 1, title: "A starving village",
  text: "Your column passes through a village where the children are thin as sticks.",
  choices: [
    { t: "Share your food", go(s, h) { const f = Math.min(s.food, Math.ceil(root.BL.foodNeed(s) / 2) + 2); return `Nobody says much. A woman keeps touching your sleeve. ${h.gain(s, { food: -f, renown: 3 })}.`; } },
    { t: "Take their seed grain", go(s, h) { return `Your men eat well tonight. ${h.gain(s, { food: 8 + Math.ceil(root.BL.foodNeed(s) / 2), infamy: 3 })}.`; } },
    { t: "March on", go: () => "You don't look back." }
  ] });
ev({ id: "harvest_fair", cd: 8, when: s => s.season === 2, w: 1.5, title: "The harvest fair",
  text: "{town}'s harvest fair: cheap grain, cheaper ale, and an archery contest.",
  choices: [
    { t: "Buy grain while it's cheap", hint: "20 gold for 30 food.", req: s => s.gold < 20 ? "Needs 20 gold." : null, go(s, h) { return `The merchant thinks he's robbed you. ${h.gain(s, { gold: -20, food: 30 })}.`; } },
    { t: "Enter the contest", hint: "Agility.", go(s, h) { if (h.chance(s, 0.2 + st(s, "agility") * 0.025)) return `You split the wand. ${h.gain(s, { renown: 3, gold: 15 })}.`; return "A respectable fourth."; } },
    { t: "Just enjoy it", go(s, h) { h.bond(s, 3); return `You sleep in a hayrick, and wake up better. ${h.gain(s, { hp: 10 })}.`; } }
  ] });
ev({ id: "hard_winter", cd: 8, when: s => s.season === 3 && root.BL.men(s) >= 20, w: 1.5, title: "A hard winter",
  text: "Snow closes the roads. The stores go fast.",
  choices: [
    { t: "Tighten belts", hint: s => `${RB().fmt(Math.min(Math.ceil(root.BL.foodNeed(s) * (root.BL._.has(s, "hardy") ? 0.3 : 0.6)), s.food))} food.`, go(s, h) { const f = Math.ceil(root.BL.foodNeed(s) * (h.has(s, "hardy") ? 0.3 : 0.6)); return `${h.gain(s, { food: -Math.min(f, s.food) })}.`; } },
    { t: "Raid a granary", go(s, h) { return `There's more in there than they'd told anybody. ${h.gain(s, { food: root.BL.foodNeed(s), infamy: 2 })}.`; } }
  ] });
ev({ id: "lair_rumour", cd: 6, when: s => Object.keys(root.BLC.CREATURES).some(k => !s.lairs[k]), w: 1.4, title: "A rumour of a beast",
  text: "A trapper in the tavern swears he's seen something enormous in the hills.",
  choices: [{ t: "Ask where", go(s, h) { return h.lair(s) || "His directions make no sense."; } }, { t: "Ignore him", go: () => "Trappers lie." }] });
ev({ id: "wolves_return", news: 1, cd: 12, when: s => s.lairs.direwolves === 2, w: 1, title: "Wolves in Greywood",
  text: "A new pack of dire wolves has taken the old den in Greywood.", choices: [{ t: "Noted", go(s) { s.lairs.direwolves = 1; return "You can hunt them again."; } }] });
ev({ id: "wounded_stranger", cd: 10, when: s => s.turn >= 2, w: 1, title: "A wounded stranger",
  text: "A man lies bleeding by the road, an adventurer by his gear.",
  choices: [
    { t: "Help him", hint: "You don't know who he is.", go(s, h) { if (h.chance(s, 0.75)) return `He was hunting monsters. He tells you where. ${h.lair(s) || h.gain(s, { gold: 10 })}`; return `He robs you while you bandage him and runs. ${h.gain(s, { gold: -Math.min(s.gold, 12) })}.`; } },
    { t: "Ride on", go: () => "Not your problem." }
  ] });
ev({ id: "old_soldier", once: 1, when: s => T(s) >= 1 && !s.books.includes("vegetius") && !s.tactics.shieldwall, w: 2, title: "An old soldier's book",
  text: "An old soldier in the {town} almshouse owns one thing of value: a battered copy of Vegetius, On Military Matters. He'll trade it for a cask of wine.",
  choices: [
    { t: "Buy him the cask", hint: "15 gold.", req: s => s.gold < 15 ? "Needs 15 gold." : null, go(s, h) { h.addBook(s, "vegetius"); return `He gives you the book and a toast. ${h.gain(s, { gold: -15 })}. Study it to learn the shield wall.`; } },
    { t: "Not now", go: () => "He shrugs and drinks water." }
  ] });
ev({ id: "mentor", once: 1, when: s => T(s) >= 2, w: 1.5, title: "An old commander",
  text: "Ser Edric Fenwick, who fought in three wars, has taken a liking to you. He offers to teach you what the books don't.",
  choices: [
    { t: "Learn from him", go(s, h) { if (!s.tactics.shieldwall) { s.tactics.shieldwall = { uses: 0, m: 0 }; return `He drills you in the shield wall all season. You know it now. ${h.gain(s, { gen: 60 })}.`; } return `He teaches you to read a battlefield. ${h.gain(s, { gen: 90 })}.`; } },
    { t: "Thank him", go: () => "Maybe another time." }
  ] });
ev({ id: "book_seller", cd: 8, when: s => T(s) >= 1 && Object.keys(root.BLC.BOOKS).some(b => !s.books.includes(b) && !s.market.books.includes(b)), w: 1, title: "A travelling bookseller",
  text: "A bookseller with a cart full of old manuscripts sets up in the square.",
  choices: [
    { t: "Look through his cart", go(s, h) { const left = Object.keys(h.C.BOOKS).filter(b => !s.books.includes(b) && !s.market.books.includes(b)); if (!left.length) return "Nothing you don't already have."; const b = h.pick(s, left); s.market.books.push(b); return `He has ${h.C.BOOKS[b].name}. It's in the market now.`; } },
    { t: "No time", go: () => "He moves on." }
  ] });
ev({ id: "captains_feud", cd: 12, when: s => s.companies.length >= 2 && !!s.companies[0].captain && !!s.companies[1].captain, valid: s => s.companies.length >= 2 && !!s.companies[0].captain && !!s.companies[1].captain, w: 1, title: "Captains at odds",
  text: s => `${s.companies[0].captain.name} and ${s.companies[1].captain.name} are at each other's throats over the last share-out.`,
  choices: [
    { t: s => `Side with ${s.companies[0].captain.name}`, hint: s => `${s.companies[1].captain.name}'s men won't like it. Some will leave.`, go(s, h) { const c = s.companies[1]; c.men = Math.floor(c.men * 0.9); return `${c.captain ? c.captain.name : "The other"}'s men sulk; a tenth of them drift away.`; } },
    { t: "Make them settle it in the yard", go(s, h) { return "A bloody nose each, and a drink after. Peace, for now."; } },
    { t: "Pay them both off", hint: "20 gold.", req: s => s.gold < 20 ? "Needs 20 gold." : null, go(s, h) { return `They count each other's purses. ${h.gain(s, { gold: -20 })}.`; } }
  ] });
ev({ id: "champion_challenge", cd: 10, when: s => root.BL.swordRank(s) >= 3, w: 1.3, title: "A challenge",
  text: "A knight of renown has heard you're the best blade in {region}. He'd like to find out.",
  choices: [
    { t: "Accept", go(s, h) { h.fight(s, "knight", 1.35, root.BL.htext(s, "You meet in the {patronHold} tiltyard before a crowd."), "champion_challenge"); return "You accepted."; } },
    { t: "Decline", go(s, h) { return `He bows, and tells everybody. ${h.gain(s, { renown: -2 })}.`; } }
  ],
  after(s, h, r) { return r === "won" ? `The crowd roars your name. ${h.gain(s, { renown: 8 })}.` : `He's gracious in victory, which hurts more. ${h.gain(s, { renown: -1 })}.`; } });
ev({ id: "market_armour", cd: 8, when: s => s.hero.armour < 3, w: 1, title: "Second-hand armour",
  text: "A widow is selling her late husband's armour, cheap.",
  choices: [
    { t: "Buy it", hint: s => `${Math.round(root.BL.heroGearCost("armour", s.hero.armour + 1) * 0.6)} gold.`, req: s => s.gold < Math.round(root.BL.heroGearCost("armour", s.hero.armour + 1) * 0.6) ? "Not enough gold." : null,
      go(s, h) { const c = Math.round(root.BL.heroGearCost("armour", s.hero.armour + 1) * 0.6); s.gold -= c; s.hero.armour++; return `It fits. (${h.C.GEAR[s.hero.armour].name})`; } },
    { t: "No", go: () => "Maybe next time." }
  ] });

/* ================= background stories ================= */
ev({ id: "bastard_claim", once: 1, when: s => s.hero.bg === "bastard" && T(s) >= 2, w: 3, title: "Your father's name",
  text: "An old servant of {patronHold} recognises your face in the street and goes pale. \"You're Lord Alric's get,\" she whispers. Lord Alric {patronFamily}: the dead elder brother of {patron}.",
  choices: [
    { t: "Keep it quiet", go(s, h) { s.flags.claim = 1; h.chron(s, "Learned the truth: a bastard of Lord Alric {patronFamily}, with a claim to {patronHold}."); return "A claim to {patronHold} is a dangerous thing to have. You'll keep it for when it matters."; } },
    { t: "Make it known", go(s, h) { s.flags.claim = 2; h.chron(s, "Revealed as the bastard of Lord Alric {patronFamily}."); return `{town} talks of nothing else. {patronShort} is not amused. ${h.gain(s, { renown: 8 })}.`; } }
  ] });
ev({ id: "acolyte_library", once: 1, when: s => s.hero.bg === "acolyte" && s.turn >= 6, w: 2, title: "The locked library",
  text: "You still have a key to the Church library at {town}. Nobody ever asked for it back.",
  choices: [
    { t: "Go back in", go(s, h) { if (h.chance(s, 0.7)) return `Another hidden shelf, another forbidden book. ${h.gain(s, { lore: 3 })}.`; return `A sexton catches you on the stairs. ${h.gain(s, { lore: 1, suspicion: 12 })}.`; } },
    { t: "Throw the key in the river", go: () => "Safer that way." }
  ] });
ev({ id: "apprentice_elders", once: 1, when: s => s.hero.bg === "apprentice" && s.turn >= 1, w: 3, title: "The village elders",
  text: "The elders of your old village come to {town}. \"Your mistress was a witch,\" says the eldest. \"Are you?\"",
  choices: [
    { t: "Lie to their faces", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.4 + st(s, "cunning") * 0.03)) return `They believe you. Mostly. ${h.gain(s, { suspicion: -5 })}.`; return `They don't. ${h.gain(s, { suspicion: 6 })}.`; } },
    { t: "Frighten them", go(s, h) { return `They leave quickly and talk slowly, if at all. ${h.gain(s, { infamy: 2, suspicion: 2 })}.`; } }
  ] });
ev({ id: "squire_armour", once: 1, when: s => s.hero.bg === "squire" && root.BL.swordRank(s) >= 2, w: 3, title: "The knight's son",
  text: "Your old knight's son has come of age. He wants his father's armour back, and he's willing to fight for it.",
  choices: [
    { t: "Fight him", go(s, h) { h.fight(s, "knight", 0.85, "He's brave and badly trained.", "squire_armour"); return "You faced the boy."; } },
    { t: "Give it back", go(s, h) { s.hero.armour = s.hero.armour > 3 ? 4 : Math.max(0, s.hero.armour - 1); return `He takes it with tears in his eyes. ${h.gain(s, { renown: 4 })}.${h.addTrait(s, "silver")}`; } }
  ],
  after(s, h, r) { return r === "won" ? `You spare him. ${h.gain(s, { renown: 2 })}.` : `He wins, and the armour. ${(s.hero.armour = s.hero.armour > 3 ? 4 : Math.max(0, s.hero.armour - 1), "")}`; } });
ev({ id: "sellchild_company", once: 1, when: s => s.hero.bg === "sellchild" && T(s) >= 1, w: 3, title: "Your father's company",
  text: "Thirty survivors of your father's old company have heard his child flies a banner now.",
  choices: [{ t: "Welcome them", go(s, h) { const t = h.hireFree(s, "infantry", 30, "the Remnant"); s.companies[s.companies.length - 1].xp = 3; return `They kneel to your banner.${t}`; } }] });
ev({ id: "farm_family", cd: 12, when: s => s.hero.bg === "farmhand" && s.gold >= 25, w: 1, title: "Word from home",
  text: "Your mother writes (the priest writes for her): the harvest failed.",
  choices: [{ t: "Send 20 gold", go(s, h) { return `${h.gain(s, { gold: -20, renown: 1 })}. They'll eat this winter.`; } }, { t: "You can't spare it", go: () => "You burn the letter." }] });

/* ================= Lord Vane and the road to land ================= */
const knows = s => !!(s.land && s.land.tr && (s.land.tr.done || []).length);   // v6.0.0: you've already done {him} a turn, face to face
ev({ id: "vane_notice", once: 1, when: s => T(s) >= 2 && T(s) < 5, w: 2, title: "An invitation to {patronHold}",
  text: s => !knows(s) ? "{patron} has heard of your company. {He} invites you to dine at {patronHold}." : `{patronShort} has had you at {patronHold} often enough, on {his} business. This time you're asked to come in by the front, and there's a place laid.`,
  choices: [
    { t: "Go, and make an impression", hint: "Presence.", go(s, h) { if (h.chance(s, 0.4 + st(s, "presence") * 0.03)) { s.flags.vaneFavour = 1; return `{patronShort} laughs at your stories${knows(s) ? ", and tells them one of {his}, about you. It's nearly right" : " and remembers your name"}. ${h.gain(s, { renown: 5 })}.`; } return knows(s) ? "You spill wine on {his} steward. {He} says it's all right. {He} says it twice." : "You spill wine on {his} steward. {He} forgets you by morning."; } },
    { t: "Decline politely", go: () => "Lords can wait." }
  ] });
ev({ id: "vane_war", force: 1, cd: 2, when: s => T(s) === 3 && s.renown >= 120 && root.BL.men(s) >= 500 && !s.flags.vaneWar && !s.flags.landWon && (!s.flags.vaneRetry || s.turn >= s.flags.vaneRetry), w: 50, title: "{patronShort}'s war",
  text: "A rider from {patronHold}. {enemy} has crossed {river} with an army, and {patronShort} needs every sword in {region}. \"Win this for me,\" the letter says, \"and {grant} is yours.\" {grant}: a keep with no lord. You could also just take it.",
  choices: [
    { t: "Fight for {patronShort} at {battle}", hint: "Your army beside {patronShort}'s levies, against {enemyShort}'s host. A hard fight, but a fair one.", go(s, h) {
      // v1.5.8 (Renzio: "way too one-sided, always 2,000 men short"): the patron brings levies to match your army, and the
      // enemy host is a little bigger than both together (it was your army x2.3-2.9 + 1,500 against you + 1,500)
      s.flags.vaneWar = 1; const men = root.BL.men(s), lev = Math.max(1500, Math.round(men * 1.4)), n = Math.round((men + lev) * h.rf(s, 0.95, 1.2));
      const HM = root.BL.home(s), K = HM.K;
      h.battle(s, { name: `The Battle of ${HM.battle.replace(/^the /, "the ")}`, place: root.BL.hplace(K.battle), att: "them", big: 1, chain: "redford", enemyName: `${HM.enemyShort}'s host`, enemy: Object.assign(h.enemy(s, "host", n), { gen: 6 }),
        allies: [{ name: `${HM.patronShort}'s levies`, type: "levy", men: lev }], intro: `${HM.enemyShort}'s host comes down to the ford at dawn: banners as far as you can see.` });
      return `You rode to ${HM.battle}.`; } },
    { t: "Take {grant} for yourself", hint: "Storm the keep. {patronShort} won't forgive it.", go(s, h) {
      s.flags.vaneWar = 1; const n = Math.round(root.BL.men(s) * h.rf(s, 0.9, 1.2));
      const HM = root.BL.home(s);
      h.battle(s, { name: `The taking of ${HM.grant}`, place: root.BL.hplace(HM.K.grant), att: "you", big: 1, chain: "ashford", enemyName: `the ${HM.grant} garrison`, enemy: Object.assign(h.enemy(s, "host", n), { gen: 4 }), intro: `${HM.grant}'s walls are low and old. Its garrison is not.` });
      return `You marched on ${HM.grant}.`; } },
    { t: "Not yet", go(s, h) { s.flags.vaneRetry = s.turn + 4; return "You send your regrets. {patronShort} will ask again, if {he} survives."; } }
  ] });
ev({ id: "grant", manual: 1, title: "{grant}",
  text: s => s.flags.landWon === "service" ? `{patronShort} keeps {his} word. Before the whole of {patronHold} {he} names you ${s.hero.sex === "f" ? "Lady" : "Lord"} of {grant}, its keep, its fields and its village.` : "{grant} is yours by the sword. {patronShort} rages at {patronHold}, but has no army left to take it back. Not yet.",
  choices: [{ t: "Found your house", go(s, h) { h.chron(s, root.BL.htext(s, s.flags.landWon === "service" ? "Granted {grant} by {patronShort} for victory at {battle}." : "Took {grant} by force."), true); s.flags.needHouse = 1; h.house(s); return "Every lord needs a house name, a sigil and words."; } }] });
ev({ id: "first_court", once: 1, when: s => T(s) === 4, w: 50, force: 1, title: "Your first court",
  text: "Your first morning as lord. A line of petitioners waits in {grant}'s hall: a miller with a dispute, a widow owed rent, a boy who wants to be a knight.",
  choices: [{ t: "Hear them", go(s, h) { return `You do your best. Ruling is a different kind of war. ${h.gain(s, { renown: 3 })}. The Realm tab now shows Thalmere: its great houses, its lords, and what you could take.`; } }] });

/* ================= omens ================= */
ev({ id: "starfall_song", once: 1, when: s => s.turn >= 16, w: 1.2, title: "A song of starfall",
  text: "A minstrel sings of House Halloran of Starcrest, where a star fell long ago, and of Embertide, the blade forged from its heart. Only the worthiest Halloran may carry it, as the Starbearer.",
  choices: [
    { t: "Ask him about starfall iron", go(s, h) { s.flags.starfall = 1; return `"Blades of starfall iron cut the dead like grass," he says, watching you. "Every child knows that." ${h.gain(s, { lore: 1 })}.`; } },
    { t: "Toss him a coin", go(s, h) { return `He bites it, and bows. ${h.gain(s, { gold: -1 })}.`; } }
  ] });
ev({ id: "north_omen", once: 1, when: s => s.turn >= 24, w: 1, title: "A village gone",
  text: "Traders say a whole village beyond the Teeth is empty: doors open, fires cold, and tracks in the snow leading north. Too many tracks.",
  choices: [{ t: "Listen", go(s, h) { s.flags.omen = 1; h.chron(s, "Heard of a village beyond the Teeth emptied in a night."); return "Something is moving in the north. Not your problem. Not yet."; } }] });
ev({ id: "great_houses", news: 1, cd: 16, when: s => s.turn >= 8 && s.title < 4, w: 0.7, title: "News from beyond the hills",
  text: s => `Merchants bring news of the great houses beyond the hills: marriages, feuds, ${!s.crown || s.crown.house === "caddoc" && !s.crown.vacant ? "a king who coughs blood" : "a king nobody's used to yet"}. None of it touches {region}. Yet.`,
  choices: [{ t: "Interesting", go: () => "" }] });


/* ================= v0.2a: the realm ================= */
const R = s => s.realm, RB = () => root.BL;
const arg = (s, i = 0) => (s.evArg || [])[i];
const HN = id => root.BLC.HOLDINGS[id].name.replace(/^the /, "The ");
const HO = h => root.BLC.HOUSES[h];
ev({ id: "besieged", manual: 1, valid: s => R(s).threats.some(t => t.id === arg(s)),
  title: s => `The siege of ${HN(arg(s))}`,
  text: s => { const t = R(s).threats.find(x => x.id === arg(s)), r = R(s).hold[t.id], c = r.cast;
    return `House ${HO(t.house).name} has come to ${HN(t.id)} with ${RB().fmt(t.men)} men. Behind the walls: ${RB().fmt(r.gar)} of your men${c ? `, held by ${c.name}` : ", and no castellan"}. They can hold about ${t.left} season${t.left === 1 ? "" : "s"}.${c && c.greedy && (c.bond || 0) < 45 ? ` Word reaches you that ${c.name} has been seen talking with their envoy.` : ""}`; },
  choices: [
    { t: "Ride to relieve it", hint: "Your companies and your banners against the besiegers.", req: s => { const t = R(s).threats.find(x => x.id === arg(s)); return s.siege ? `Your army is at the siege of ${HN(s.siege.target)}.` : t && t.rode === s.turn ? "You rode for it this season already." : RB().men(s) ? null : "You have no men."; }, go(s, h) {
      const t = R(s).threats.find(x => x.id === arg(s)); t.rode = s.turn; const B = RB().callBanners(s, false, null, t.house);
      const e = h.enemy(s, "host", t.men); e.q = HO(t.house).q; e.gen = h.ri(s, 3, 6);
      h.battle(s, { name: `The relief of ${HN(t.id)}`, place: "h:" + t.id, att: "you", enemy: e, enemyName: `House ${HO(t.house).name}'s besiegers`, allies: B.units, chain: "relieve", big: t.men >= 3000 ? 1 : 0, war: { kind: "relieve", id: t.id, house: t.house },
        intro: `You ride hard for ${HN(t.id)}. ${B.lines.join(" ")}`.trim() });
      return "You rode to break the siege."; } },
    { t: "Send a sworn lord", show: s => RB().sworn(s).some(id => R(s).hold[id].lord.op >= 25 && !R(s).campaigns.some(c => c.lord === id)), hint: "Your strongest willing lord rides, with orders to avoid needless risks.", go(s, h) {
      const id = RB().sworn(s).filter(x => R(s).hold[x].lord.op >= 25 && !R(s).campaigns.some(c => c.lord === x)).sort((a, b) => R(s).hold[b].levy - R(s).hold[a].levy)[0];
      return RB().sendCampaign(s, { lord: id, target: { kind: "threat", id: arg(s) }, orders: "careful" }); } },
    { t: "Send to Kingsreach", show: s => !!(RB().shieldWhy && !RB().shieldWhy(s, arg(s))), hint: "The royal host marches, as promised, and lifts the siege. Once in three years.", go: s => RB().callShield(s, arg(s)) },
    { t: "Trust the walls", go: s => `${HN(arg(s))} will have to hold on its own.` }
  ] });
ev({ id: "peace_offer", manual: 1, valid: s => R(s).houses[arg(s)] && R(s).houses[arg(s)].war,
  title: s => `An envoy from House ${HO(arg(s)).name}`,
  text: s => `House ${HO(arg(s)).name} is tired of this war. Their envoy offers peace, each side keeping what it holds, and a truce of three years.`,
  choices: [
    { t: "Accept", go(s, h) { const W = R(s).houses[arg(s)]; root.BL.endWar(W); W.truce = s.turn + 12; W.op = Math.max(W.op, -10); R(s).threats = R(s).threats.filter(t => t.house !== arg(s)); h.chron(s, `Made peace with House ${HO(arg(s)).name}.`); return `Peace with House ${HO(arg(s)).name}. ${h.gain(s, { renown: 3 })}.`; } },
    { t: "Refuse: you're winning", go: s => `The envoy rides home. The war goes on.` }
  ] });
ev({ id: "liege_call", manual: 1, valid: s => R(s).liege === arg(s),
  title: s => `House ${HO(arg(s)).name} calls its banners`,
  text: s => `War between House ${HO(arg(s)).name} and House ${HO(arg(s, 1)).name}. As their sworn ${s.hero.sex === "f" ? "lady" : "lord"}, you're called to send men.`,
  choices: [
    { t: "Send a fifth of your men", req: s => RB().men(s) >= 20 ? null : "You have too few men.", hint: "Some won't come back. Your liege remembers who answered.", go(s, h) {
      const lost = Math.round(RB().men(s) * 0.2 * h.rf(s, 0.25, 0.5)); let left = lost; for (const c of s.companies) { const d = Math.min(c.men, Math.ceil(lost * c.men / Math.max(1, RB().men(s)))); c.men -= d; left -= d; } s.companies = s.companies.filter(c => c.men > 0);
      R(s).houses[arg(s)].op += 15; return `Your men fought under ${HO(arg(s)).name}'s banner and ${RB().fmt(lost)} didn't come home. ${h.gain(s, { renown: 6, gold: 80 })}.`; } },
    { t: "Send gold instead", req: s => s.gold >= 150 ? null : "Needs 150 gold.", go(s, h) { s.gold -= 150; R(s).houses[arg(s)].op += 5; return "150 gold buys you out of the fighting. Your liege notes it."; } },
    { t: "Refuse", go(s, h) { R(s).houses[arg(s)].op -= 25; return `House ${HO(arg(s)).name} will remember that you didn't come.`; } }
  ] });
ev({ id: "talbrook_terms", once: 1, when: s => R(s) && R(s).houses[RB().start(s).house].war && R(s).hold[RB().start(s).patron].liege === "you" && !RB().canYield(s, RB().start(s).house), w: 30, force: 1,
  title: s => `Terms from ${RB().placeName(root.BLC.HOUSES[RB().start(s).house].seat)}`,
  text: s => `${root.BLC.HOUSES[RB().start(s).house].head} writes: {region} was never worth a war. Swear to House {house} as Warden of {region}, keep {patronHold} and all you've taken, and this ends today.`,
  choices: [
    { t: "Surrender: kneel and keep {region}", hint: s => RB().yieldLine(s, RB().start(s).house), go: (s, h) => RB().swearFealty(s, RB().start(s).house) },
    { t: "Refuse: {region} is yours alone", go: (s, h) => `You send the letter back unanswered. ${h.gain(s, { renown: 4 })}.` }
  ] });
ev({ id: "bannerman_request", cd: 10, when: s => s.title >= 4 && RB().sworn(s).length >= 1, w: 1.2, valid: s => RB().sworn(s).length >= 1,
  title: "A lord asks a favour",
  text: s => { const id = RB().sworn(s)[s.turn % RB().sworn(s).length]; s.flags.reqLord = id; const L = R(s).hold[id].lord, his = L.sex === "f" ? "her" : "his"; return `${L.name} of ${HN(id)} writes: ${his} walls need mending after a hard winter. Would ${his} ${s.hero.sex === "f" ? "lady" : "lord"} help with a hundred gold?`; },
  choices: [
    { t: "Send the gold", req: s => s.gold >= 100 ? null : "You don't have 100 gold.", go(s, h) { s.gold -= 100; const L = R(s).hold[s.flags.reqLord].lord; L.op = Math.min(100, L.op + 12); return `${L.name} won't forget it.`; } },
    { t: "Refuse", go(s, h) { const L = R(s).hold[s.flags.reqLord].lord; L.op = Math.max(0, L.op - 8); return RB().asThem(L, `${L.name} mends his walls himself, and grumbles.`); } }
  ] });
ev({ id: "lords_quarrel", cd: 12, when: s => s.title >= 4 && RB().sworn(s).length >= 2, w: 1, valid: s => !!s.realm && RB().sworn(s).length >= 2,
  title: "Two of your lords quarrel",
  text: s => { const L = RB().sworn(s); s.flags.qa = L[0]; s.flags.qb = L[1]; return `${R(s).hold[L[0]].lord.name} and ${R(s).hold[L[1]].lord.name} both claim a mill and the stream that turns it. They want you to judge.`; },
  choices: [
    { t: s => `Side with ${R(s).hold[s.flags.qa].lord.name}`, go(s) { R(s).hold[s.flags.qa].lord.op += 10; R(s).hold[s.flags.qb].lord.op -= 12; return "One lord is pleased. The other counts it as a debt."; } },
    { t: s => `Side with ${R(s).hold[s.flags.qb].lord.name}`, go(s) { R(s).hold[s.flags.qb].lord.op += 10; R(s).hold[s.flags.qa].lord.op -= 12; return "One lord is pleased. The other counts it as a debt."; } },
    { t: "Split the mill", go(s, h) { R(s).hold[s.flags.qa].lord.op -= 3; R(s).hold[s.flags.qb].lord.op -= 3; return `Neither is happy, which is how you know it was fair. ${h.gain(s, { renown: 1 })}.`; } }
  ] });

/* ================= v0.2a: the night identity ================= */
const N = s => s.night;
ev({ id: "night_call", cd: 10, when: s => O(s) && !N(s).unlocked && root.BL.hollowCount(s) >= 12 && T(s) >= 1, w: 3,
  title: "The dead grow restless",
  text: s => `At night you feel them in the Hollow, waiting. By day you're ${root.BL.titleName(s).replace(/^./, c => c.toLowerCase())}, known to half {region}. But a rider in a mask, with the dead walking behind, would be known to no one.`,
  choices: [
    { t: "Ride out, masked", hint: "A second life by night: one night deed a season, on top of your day.", go(s, h) { h.mask(s); return "You'll need a name {region} can whisper."; } },
    { t: "Not yet", go: () => "The dead can wait. They're good at it." }
  ] });
ev({ id: "rider_hunter", cd: 8, when: s => N(s).unlocked && N(s).trail >= 60, w: 4,
  title: s => `Someone hunts ${N(s).name}`,
  text: s => `A witchfinder named Brother Cole has come to {region}. He isn't looking for a witch. He's looking for ${N(s).name}, and he's asking where certain people were on certain nights.`,
  choices: [
    { t: "Ambush him at night", hint: "A fight. No witnesses, if you win.", go(s, h) { h.fight(s, "inquisitor", 1, "Brother Cole turns on the dark road, a blade already in his hand. He was expecting you.", "rider_hunter", { unseen: 1 }); return ""; } },
    { t: "Feed him a false trail", hint: "Cunning.", go(s, h) { if (h.chance(s, 0.3 + st(s, "cunning") * 0.03)) { N(s).trail = Math.max(0, N(s).trail - 20); return "Cole rides off after a carter in the next valley. -20 trail."; } N(s).trail = Math.min(100, N(s).trail + 10); return "Cole sees through it, and now he's looking harder. +10 trail."; } },
    { t: "Stay in for a while", go(s) { N(s).trail = Math.max(0, N(s).trail - 12); N(s).plan = null; return "The rider doesn't ride. Cole grows bored. -12 trail."; } }
  ],
  after(s, h, r) { if (r === "won") { N(s).trail = Math.max(0, N(s).trail - 30); N(s).legend = Math.min(100, N(s).legend + 6); return "Brother Cole will hunt no one again. -30 trail."; } N(s).trail = Math.min(100, N(s).trail + 15); return "Cole got a good look at you before you got away. +15 trail."; } });
ev({ id: "unmasked", manual: 1, valid: s => N(s).trail >= 100,
  title: s => `${N(s).name.replace(/^./, c => c.toUpperCase())} has a face`,
  text: s => `A stable boy saw you come home before dawn, smelling of grave dirt. A widow remembers your voice. Someone has put it together: ${N(s).name} is ${root.BL.heroName(s)}.`,
  choices: [
    { t: "Deny everything", hint: s => N(s).creed >= 30 ? "Suspicion, about +18. The people you saved will say it wasn't you." : "Suspicion, about +30. Nobody quite believes it.", go(s, h) { const prot = N(s).creed >= 30; N(s).trail = 40;
      if (prot) return `The common folk won't hear a word against the rider who saved them, or against you. ${h.gain(s, { suspicion: 18, renown: 3 })}.`;
      return `Nobody quite believes you. ${h.gain(s, { suspicion: 30, infamy: N(s).creed <= -30 ? 10 : 3 })}.`; } },
    { t: "Silence the witnesses", hint: "It works. It's also exactly what the rider would do.", go(s, h) { N(s).trail = 25; return `The stable boy and the widow are gone by morning. ${h.gain(s, { suspicion: 10, infamy: 8 })}.`; } }
  ] });
ev({ id: "rider_offerings", news: 1, once: 1, when: s => N(s).unlocked && N(s).legend >= 35 && N(s).creed >= 30, w: 3,
  title: "Offerings on the road",
  text: s => `Bread, candles and a clay figure of a masked rider, left at a crossroads. The villages have started praying to ${N(s).name}.`,
  choices: [{ t: "Leave them be", go: (s, h) => `${h.gain(s, { food: 20 })}. The poor are on your side, if they only knew it.` }] });
ev({ id: "rider_church", news: 1, once: 1, when: s => N(s).unlocked && N(s).legend >= 60, w: 4,
  title: s => `The Church names ${N(s).name} a demon`,
  text: s => `From every pulpit in {region}: ${N(s).name} is a creature of the pit, and anyone who shelters it will burn. The inquisitors have a new quarry, and it isn't you. Not by name.`,
  choices: [{ t: "Good", go(s, h) { N(s).trail = Math.min(100, N(s).trail + 10); return `The hunt for the rider sharpens (+10 trail), but eyes slide off you. ${h.gain(s, { suspicion: -8 })}.`; } }] });


/* ================= v0.2b: the crown and the Church ================= */
const K = s => s.crown;
// v7.12.0: and why: up to three houses with a reason worth telling, by who they stand with
const whoFor = s => { const S = K(s).succ, w = S.why || {}, L = Object.keys(w).filter(h => S.backers[h] && S.claims[S.backers[h]] && !(S.backers[h] === "heir" && /blood/.test(w[h]))).slice(0, 3).map(h => `House ${HO(h).name} is with ${S.claims[S.backers[h]].name}, ${w[h]}`); return L.length ? `${L.join("; ")}.` : ""; };
ev({ id: "king_dies", manual: 1, valid: s => { if (!K(s).succ && !K(s).backing) root.BL.startSuccession(s); return !!K(s).succ; },
  title: s => `${K(s).king.name} is dead`,
  text: s => {
    const claims=K(s).succ.claims;
    const rivals=Object.keys(claims).filter(k=>k!=="heir").map(k=>claims[k].name);
    return [K(s).king.name+" died at Kingsreach.",claims.heir?claims.heir.name+" has a claim by blood.":"",
      rivals.length?rivals.join(" and ")+(rivals.length===1?" has":" have")+" raised banners for the throne.":"",
      "The great houses are choosing sides.", whoFor(s)].filter(Boolean).join(" ");
  },
  choices: s => [
    ...Object.keys(K(s).succ.claims).map(c => ({ t: `Declare for ${K(s).succ.claims[c].name}`, hint: c === "heir" ? "Loyalty. The Church approves." : `House ${HO(K(s).succ.claims[c].house).name}, ${RB().fmt(RB().houseStrength(s, K(s).succ.claims[c].house))} swords.`, go: s => RB().backClaimant(s, c) })),
    { t: "Press your own claim", hint: s => `${RB().heldThrone(s) ? "Hold Kingsreach" : "Take Kingsreach"} and win the great houses, or be the strongest claim when the war ends. You: ${RB().fmt(RB().yourStrength(s))} swords.`, show: s => s.title >= 5 || (K(s).claim && s.title >= 4), go: s => RB().backClaimant(s, "you") },
    { t: "Stay out of it", go: () => "Let the great houses bleed each other. You'll be here after." }
  ] });
// v7.0.1: nobody sat in it, so somebody asks for it. The same war, and the same question
ev({ id: "throne_claimed", manual: 1, valid: s => { const k = K(s); if (k.vacant && !k.succ && !k.backing && s.title < 6 && !RB().heldThrone(s)) root.BL.startSuccession(s); return !!k.succ; },
  title: "Somebody wants the chair",
  text: s => { const L = Object.values(K(s).succ.claims).map(c => c.name); return `The throne has stood empty long enough for the dust to be a joke, and now it isn't one. ${L.length > 1 ? `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]} have` : `${L[0]} has`} raised banners for it, and the great houses are choosing sides.`; },
  choices: s => E.find(e => e.id === "king_dies").choices(s) });
ev({ id: "claimant_wins", manual: 1, title: "Your claimant is crowned",
  text: s => `${K(s).king.name} sits the throne you helped win. The new court remembers its friends.`,
  choices: [{ t: "Kneel to your king", go(s, h) {
    const R = s.realm, loser = RB().warTargets(s).filter(id => !R.hold[id].lord || !C2().HOLDINGS[id].seat).find(id => R.hold[id].liege !== K(s).house);
    if (R.houses[K(s).house]) R.houses[K(s).house].op += 40;   // v1.8.29: the boy king's house is the crown, not a great house
    let t = `${h.gain(s, { renown: 25, gold: 600 })}.`;
    if (loser) { R.hold[loser].liege = "you"; if (R.hold[loser].lord) R.hold[loser].lord.op = 30; t += ` The king grants you ${HN(loser)}, taken from a house that chose wrong.`; h.chron(s, `Granted ${HN(loser)} by the new king.`, true); }
    return t; } }] });
ev({ id: "acclamation", manual: 1, valid: s => K(s).vacant && s.title >= 5 && s.title < 6,
  title: "The lords offer you the crown",
  text: s => `With the throne empty, the great houses meet at Kingsreach. ${RB().acclaimers(s).map(x => "House " + HO(x).name).join(", ")} speak for you. The gates of Kingsreach open without a fight.`,
  choices: [
    { t: "Accept the crown", go(s) { s.queue.unshift("coronation"); return "Kingsreach prepares a coronation."; } },
    { t: "Refuse it, for now", hint: "They'll ask again in a year, if they still want you.", go(s) { K(s).offered = 0; K(s).offerAt = s.turn + 4; return `They'll ask again in ${RB().dateAt(s, s.turn + 4)}, if they still want you, or someone else will take it.`; } }
  ] });
ev({ id: "coronation", manual: 1, valid: s => s.title < 6,
  title: "The coronation",
  text: s => { const op = K(s).church.op; return `The crown of Thalmere waits in the cathedral at Kingsreach. ${RB().hierarch(s)} ${K(s).revealed ? RB().churchCrowns(s) ? "is ready to anoint you. It's been argued about for a month, and there's a cushion missing from one of the benches." : "has gone to the country until it's over, and taken the good candlesticks." : (op >= 0 || RB().hierWillCrown(s)) && s.suspicion < 60 ? "is ready to anoint you." : `refuses: ${s.suspicion >= 60 ? "there are too many whispers about what you are" : "the Church does not trust you"}.`}`; },
  choices: [
    { t: "Be crowned by the Hierarch", req: s => K(s).revealed ? RB().churchCrowns(s) ? null : "The Church won't crown you." : (K(s).church.op < 0 && !RB().hierWillCrown(s)) || s.suspicion >= 60 ? "The Church won't crown you." : null, go(s, h) { RB().becomeKing(s, false); return `The realm has a new ${s.hero.sex === "f" ? "queen" : "king"}. ${h.gain(s, { renown: 30 })}.`; } },
    { t: "Crown yourself", hint: "Lift it off the altar with your own hands. The Church will never forgive it.", go(s, h) { RB().becomeKing(s, true); K(s).church.op -= 30; for (const id of RB().sworn(s)) s.realm.hold[id].lord.op -= 10; return `You set the crown on your own head. ${h.gain(s, { infamy: 20, renown: 15 })}.`; } },
    { t: "Not yet", hint: s => `They'll ask again in a year. ${RB().heldThrone(s) ? "While Kingsreach is yours, nobody else will be asked." : ""}`.trim(), go(s) { K(s).offered = 0; K(s).offerAt = s.turn + 4; return `The crown can wait a little longer. They'll ask again in ${RB().dateAt(s, s.turn + 4)}.`; } }
  ] });
ev({ id: "kneel_offer", manual: 1, valid: s => { const h = arg(s); return HO(h) && RB().houseHoldings(s, h).length > 0 && !s.realm.houses[h].war; },
  title: s => `House ${HO(arg(s)).name} kneels`,
  text: s => `${HO(arg(s)).head} has seen what walks behind you. An envoy arrives with an offer: House ${HO(arg(s)).name} will kneel, if you leave their halls standing.`,
  choices: [
    { t: "Accept their oath", go(s, h) { const hh = arg(s); for (const id of RB().houseHoldings(s, hh)) { const r = s.realm.hold[id]; r.liege = "you"; if (!r.lord) r.lord = { name: HO(hh).head, sex: /^Lady /.test(HO(hh).head) ? "f" : "m", traits: ["coward"], gen: 4, op: 25, opL: 0, house: HO(hh).name, banner: HO(hh).banner, head: hh }; r.lord.op = 25; r.lord.kneeled = hh; } RB().markHead(s, hh); h.chron(s, `House ${HO(hh).name} knelt out of fear.`, true); RB().checkHighLord(s); return `House ${HO(hh).name} and its lords are sworn to you. Out of fear, which lasts exactly as long as you're stronger.`; } },
    { t: "Refuse", go: s => `You send the envoy back. House ${HO(arg(s)).name} will have to choose another way.` }
  ] });
ev({ id: "crypt_found", manual: 1, title: "The crypt",
  text: "A mason repairing your cellars knocked through a wall and found your crypt: the bones, the circles on the floor, the smell. He hasn't told anyone. Yet.",
  choices: [
    { t: "Silence him", go: (s, h) => `He won't tell anyone now. ${h.gain(s, { infamy: 4, suspicion: 4 })}.` },
    { t: "Pay him well", req: s => s.gold >= 100 ? null : "Needs 100 gold.", go(s, h) { s.gold -= 100; if (h.chance(s, 0.7)) return "He takes the gold and swears to forget."; return `He took the gold, and talked anyway. ${h.gain(s, { suspicion: 18 })}.`; } },
    { t: "Wall the crypt up for good", go(s, h) { for (const id of RB().direct(s)) if (s.realm.hold[id].build.crypt) delete s.realm.hold[id].build.crypt; return `Stone over the circles. Your dead will have to rest elsewhere. ${h.gain(s, { suspicion: 6 })}.`; } }
  ] });
const C2 = () => root.BLC;

if (typeof module !== "undefined" && module.exports) module.exports = E;
root.BLE = E;
})(typeof window !== "undefined" ? window : globalThis);
