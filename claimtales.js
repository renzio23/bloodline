/* v7.10.0: a claim by blood, the scenes (the rules are in claim.js). What your wife or husband makes of a death in their family; what the family makes of
   it; the day the seat comes; the one who was passed over; and a child with two bloods.
   State: s.claim.she = { h, d (the last death: name, sex, rel, sh), at (when it's said out loud), know, hush, help, doubt }, .due, .riv (claim.js) */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, ri, cap, gain } = X, { Z, Z0, W, fam, titled, first, he, his, him, hash, HN, hm, ev } = B._claim;
const arg = s => s.evArg && s.evArg[0], heP = he, list = L => L.length < 2 ? L.join("") : `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}`, bond = (p, n) => { p.bond = clamp((p.bond || 0) + n, 0, 100); };
const SP = s => { const p = s.intr && s.intr.spouse; return p && !p.dead ? p : null; }, home = (s, h) => { const p = SP(s); return p && p.house === h && !B.absent(p) ? p : null; }, SHE = s => Z0(s).she || {};
const REC = (s, h) => { const z = Z(s); return z.h[h] || (z.h[h] = { n: 0, sh: 0, guard: 0, dead: [] }); };

/* ================= her family =================
   It's their sister, or their cousin, or their father. What they do about it is up to who they are, what you are to each other, whose death it was, how many there have
   been, and how you answer. None of the answers says what will happen, because you don't know */
const LOVE = { sister: 3, brother: 3, mother: 3, father: 3, daughter: 3, son: 3, niece: 2, nephew: 2, aunt: 2, uncle: 2 }, love = d => LOVE[d && d.rel] || 1;
const WARY = ["shrewd", "sly", "cold", "dark"], voice = p => ["dark", "pious", "cold", "sly", "shrewd", "martial", "gentle"].find(t => (p.traits || []).includes(t)) || "gentle";
B.sheHears = function (s, h, d) { const z = Z(s), S = z.she && z.she.h === h ? z.she : (z.she = { h }); S.n = (S.n || 0) + 1; S.d = d; S.at = s.turn + (S.know ? 1 : ri(s, 1, 3)); };
// do they put it together? One death's bad luck, unless they're the kind who counts
const works = (s, p, S) => { const v = voice(p), r = B.claimRec(s, S.h); return S.know || r.proof || r.proven || chance(s, clamp([0.15, 0.5, 0.8][Math.min(2, (S.n || 1) - 1)] + (v === "sly" ? 0.25 : v === "shrewd" || v === "dark" ? 0.15 : 0) + (p.knows && S.d.sh ? 0.5 : 0) + (S.doubt ? 0.3 : 0), 0, 0.97)); };
const SCENE = {
  shrewd: (p, d, o) => `${o.N}'s done it the way ${o.he} does the accounts. There's a sheet of paper on the table with ${o.his} family on it, in small square writing, and a line through ${d.n}${o.more ? `, and a line through ${o.more}` : ""}. Under the last line ${o.he}'s written ${o.his} own name.\n\n"I added it up twice," ${o.he} says. "Tell me where I've gone wrong."`,
  sly: (p, d, o) => `${o.N} pours the wine, and pours yours first. "${d.sh ? "I found the woman who washed " + d.him : "I had somebody ask, at the other end"}," ${o.he} says. "I didn't do it to catch you. I wanted it to be somebody else."\n\n${o.He} turns the cup so the handle's towards you. "So I know about ${d.n}. I don't know what I'm going to do about it. I thought you'd like to watch me decide."`,
  martial: (p, d, o) => `${o.N}'s been hitting the post in the yard since before it was light. You let ${o.him} finish. "I wanted to ask with my hands tired," ${o.he} says. ${o.He} still hasn't put the sword down.\n\n"${d.n}. Was it you?"`,
  gentle: (p, d, o) => `${o.N}'s sewing black onto a sleeve, and making a bad job of it. "They've asked if I'd like something of ${d.n}'s," ${o.he} says. "To keep. I was thinking what to write back. And I thought, I'd better ask you first if I should."\n\n${o.He} looks up. ${o.He} isn't angry. It'd be easier. "You'd tell me, wouldn't you?"`,
  pious: (p, d, o) => `${o.N}'s been in the chapel since noon. There are two candles. One's for ${d.n}. The other one isn't lit.\n\n"That's yours," ${o.he} says. "I don't know if I'm to pray for you, or about you." ${o.He} holds out the taper, and waits to be told.`,
  cold: (p, d, o) => `${o.N} waits until the servants have gone, and moves the salt, so there's nothing between you.\n\n"My ${d.rel} is dead," ${o.he} says, "and I'm nearer that chair than I was. I'd like to hear you say it's chance. I want to see how well you do it."`,
  dark: (p, d, o) => `You wake, and ${o.N}'s sitting up, looking at the wall. "${d.n} was here," ${o.he} says. "Standing about there. ${d.He} didn't look at me."\n\n${o.He} lies down again with ${o.his} back to you. "${d.He} looked at you for ages."` };
const AGAIN = (p, d, o) => `${o.N} doesn't ask this time. ${o.He}'s got the letter in ${o.his} hand and ${o.he} puts it down in front of you with one finger on the name. ${d.n}.\n\n"I thought there'd be an end to it," ${o.he} says.`;
const parts = (s, p, d) => { const r = B.claimRec(s, SHE(s).h), more = (r.dead || []).filter(x => x.name !== d.name).slice(-2).map(x => first(x.name)); return [{ n: first(d.name), rel: d.rel || "cousin", sh: d.sh, him: him(d), He: cap(he(d)) }, { N: first(p.name), he: he(p), He: cap(he(p)), his: his(p), him: him(p), more: more.length ? list(more) : "" }]; };
const OPEN = {
  truth: [o => `You tell ${o.him}. It doesn't take long. It's surprising how little of it there is, said out loud.`, o => `You start at the wrong end, and have to go back. ${o.N} helps you with one of the dates.`],
  lie: [o => `You say it well. ${o.N} listens to the whole of it, and watches your hands.`, o => `You've got it ready, and it comes out like something you've got ready. ${o.N} lets you get to the end.`],
  none: [o => `You don't answer, and ${o.he} sits there and counts how long you don't answer for.`, o => `You look at the fire. ${o.N} looks at the fire. One of the logs goes over.`] };
const END = {
  silence: [(o, d) => `"Thank you," ${o.N} says, and you never find out for what. ${o.He} comes down to supper at the usual time and passes you things. ${o.He} doesn't say ${d.n}'s name again, and nobody else does either, when ${o.he}'s in the room, because once somebody did.`,
    (o, d) => `Whatever ${o.he}'d been going to say, ${o.N} folds it up and puts it away. "Then it had better be worth it," ${o.he} says. That's all. After that ${o.he} sleeps with the window open, in any weather.`,
    (o, d) => `${o.N} nods, slowly, the way you do when a thing's the size you thought it was. ${o.He} moves over to make room for you. In the morning that side of the bed's cold, and it's been cold for hours.`],
  grief: [(o, d) => `${o.N} sits down on the floor, all at once, as if somebody had cut something, and makes a noise you've only heard animals make. You're not allowed to help.\n\n${o.He} doesn't go. ${o.He} moves ${o.his} things to the room at the end. Some nights you hear ${o.him} walking. Some nights you hear ${o.him} stop outside your door.`,
    (o, d) => `${o.He} hits you once, properly, and then holds on to your shirt with both hands, because there isn't anybody else there to hold on to. That's the worst of it.\n\n${o.N} doesn't go home. ${o.He} doesn't forgive you either, and says so every so often, quite calmly, as you might mention rain.`],
  // somebody they hardly knew: it comes in by another door
  far: [(o, d) => `"I hardly knew ${d.him}," ${o.he} says, and then can't stop saying it. ${o.N} says it to the maid, and to the dog. A week later you find ${o.him} on the back stairs with a child's glove that isn't either of yours, turning it the right way out.`],
  leave: [(o, d) => `${o.N} packs it ${o.him}self. One chest. ${o.He} won't have it carried. At the gate ${o.he} looks back at the windows, not at you.\n\n"Don't write," ${o.he} says. And then, a bit further on, turning round in the saddle: "Write when you're sorry."`,
    (o, d) => `${o.N}'s gone before you're dressed, and so's the good horse. ${o.He}'s left the bed made. You hadn't known ${o.he} knew how.`],
  tell: [(o, d) => `${o.N} writes it that night with the door open, so you can see ${o.him} do it. You could stop ${o.him}. You stand there. ${o.He} sands the page, and folds it, and fetches ${o.his} cloak.\n\n"They're my family," ${o.he} says. "You'd want to be told." ${o.He}'s going with the letter.`,
    (o, d) => `"I'll go on praying for you," ${o.N} says, "but I'm not going to lie for you." There's a horse outside already. It's been there since before ${o.he} asked. Whatever you'd said, it seems, somebody at home was going to hear it.`],
  help: [(o, d) => `${o.N} says nothing for a long time.\n\n"I'm not burying them one a year," ${o.he} says at last. "If it's to be done, let it be done, and then nobody's ever to talk to me about it." ${o.He} tells you which door the kitchen leaves open, and who sleeps badly, and who doesn't. Then ${o.he} washes ${o.his} hands. You can hear the water for a good while.`] };
const BELIEVED = [o => `"All right," ${o.N} says, and some of the breath goes out of ${o.him}. ${o.He} says it again later, in the dark, when ${o.he} thinks you're asleep.`, o => `${o.N} puts ${o.his} forehead against your shoulder. "I had to ask," ${o.he} says. "You'd have asked." You say you would.`];
function answers(s, p, S, how) {
  const d = S.d, v = voice(p), [dd, o] = parts(s, p, d), many = Math.max(0, (S.n || 1) - 1), at = (L, k) => L[hash(p.name + d.name + k) % L.length]; delete S.at;
  if (how === "lie" && !S.know && !S.doubt && !WARY.includes(v) && chance(s, clamp(0.3 + s.hero.stats.cunning * 0.02, 0.3, 0.75))) { S.doubt = 1; bond(p, -2); return at(BELIEVED, "b")(o); }
  const again = S.know; S.know = 1; const n = p.bond + (how === "truth" ? 8 : how === "lie" ? -10 : -4) - love(d) * 8 - many * 15 - (again && S.hush ? 10 : 0) + ri(s, -8, 8), calm = ["shrewd", "sly", "cold", "dark"].includes(v);
  const k = calm && love(d) < 3 && n >= 35 && chance(s, 0.15) ? "help" : n >= (calm ? 25 : 42) ? "silence" : n >= (v === "pious" ? 28 : 15) ? "grief" : n >= (v === "pious" ? 18 : -8) ? "leave" : "tell";
  const t = [at(OPEN[how], "o")(o), (k === "tell" ? END.tell[v === "pious" ? 1 : 0] : at(k === "grief" && love(d) < 2 ? END.far : END[k], k))(o, dd)]; S.end = k; S.hush = k === "silence" || k === "help" ? 1 : 0; if (k !== "help") delete S.help;
  if (k === "silence") bond(p, -12); else if (k === "help") { bond(p, -6); S.help = 1; const r = REC(s, S.h); r.guard = Math.max(0, (r.guard || 0) - 0.1); }
  else if (k === "grief") bond(p, -25); else { bond(p, -35); goes(s, p, S.h, k === "tell" ? "she" : ""); }
  chron(s, k === "leave" || k === "tell" ? `${p.name} left, and went home to House ${HN(S.h)}.` : `${p.name} asked about ${d.name}.`, k === "leave" || k === "tell"); return t.join("\n\n");
}
// they go home: their place in the line's their own again, and your children keep theirs after it
function goes(s, p, h, told) { p.gone = s.turn; const w = W(s, h); w.op = clamp(w.op - 15, -100, 100); B.claimSync(s); if (told) accuse(s, h, told, 0); }
ev({ id: "claim_she", big: 1, valid: s => { const p = home(s, arg(s)); return !!(p && SHE(s).d && SHE(s).h === arg(s)); }, title: s => SP(s).name,
  text: s => { const p = SP(s), S = SHE(s), [d, o] = parts(s, p, S.d); return S.know ? AGAIN(p, d, o) : SCENE[voice(p)](p, d, o); },
  choices: s => { const p = SP(s), S = SHE(s), v = voice(p); return [
    { t: `Tell ${him(p)} the truth`, hint: `${cap(he(p))}'ll have had it from you, whatever ${he(p)} does with it.`, go: s2 => answers(s2, SP(s2), Z(s2).she, "truth") },
    { t: "Swear it wasn't you", hint: S.know || S.doubt || WARY.includes(v) ? `${cap(he(p))}'s already looking for the lie.` : `${cap(he(p))} would like to believe it.`, go: s2 => answers(s2, SP(s2), Z(s2).she, "lie") },
    { t: "Say nothing", hint: "That's an answer too.", go: s2 => answers(s2, SP(s2), Z(s2).she, "none") }]; } });
const NEWS = [(o, d) => `There's been a letter. ${d.n}'s dead. ${o.N} reads you the part about how it happened twice over, because it doesn't make sense the first time, and then folds it along the folds it came with.`, (o, d) => `${o.N}'s sitting on the stairs with a letter, in everybody's way. "It's ${d.n}," ${o.he} says. ${o.He}'s moved up a little, so there's room for one more on the step.`];
ev({ id: "claim_news", valid: s => { const p = home(s, arg(s)); return !!(p && SHE(s).d && SHE(s).h === arg(s)); }, title: s => `News from House ${HN(arg(s))}`,
  text: s => { const p = SP(s), [d, o] = parts(s, p, SHE(s).d); return NEWS[hash(d.n) % 2](o, d); },
  choices: s => { const p = SP(s); return [
    { t: `Sit with ${him(p)}`, go: s2 => { const q = SP(s2); bond(q, 4); delete Z(s2).she.at; return `${cap(he(q))} leans on you. You can feel ${him(q)} breathing, and you keep your own breath slow. After a while ${he(q)} says it's good that you're here.`; } },
    { t: `Tell ${him(p)} it was you`, hint: `${cap(he(p))} hasn't asked.`, go: s2 => answers(s2, SP(s2), Z(s2).she, "truth") },
    { t: `Leave ${him(p)} to it`, go: s2 => { const q = SP(s2); bond(q, -3); delete Z(s2).she.at; return `You say you're sorry, from the door. ${first(q.name)} says thank you. Neither of you looks up.`; } }]; } });
/* gone home, and whether they'd come back. Once a year, and the number's the number */
B.homeOdds = (s, p) => clamp(0.08 + p.bond / 160 + Math.min(0.25, (s.turn - p.gone) / 48) + (W(s, p.house).op - 10) / 400 - (B.claimRec(s, p.house).proven ? 0.2 : 0), 0.04, 0.7);
B.homeWhy = (s, p) => !p || !p.gone ? "no" : W(s, p.house).war ? "You're at war with them" : s.turn - (p.wrote ?? -9) < 4 ? "You've written this year" : "";
B.askHome = function (s) { const p = SP(s); if (!p || B.homeWhy(s, p)) return ""; const c = B.homeOdds(s, p); p.wrote = s.turn; bond(p, 3);
  if (!chance(s, c)) return [`The letter comes back. It's been opened, and sealed again with somebody else's wax.`, `${first(p.name)} writes back a page about the weather. The last line's been scratched out so hard that it's gone through the paper.`, `There's no answer. Your rider says ${he(p)} read it twice, and asked if he'd eaten.`][hash(p.name + s.turn) % 3];
  delete p.gone; delete p.wrote; p.bond = Math.max(p.bond, 30); W(s, p.house).op = clamp(W(s, p.house).op + 5, -100, 100); B.claimSync(s); chron(s, `${p.name} came home.`, true); return `${first(p.name)} comes in by the kitchen, with one chest and mud to the knee. "I'm not here for you," ${he(p)} says, "yet." ${cap(he(p))} hangs up ${his(p)} own cloak.`; };

/* ================= the family =================
   proof: your man caught, a letter from your own table, or somebody who sat down and made a list. Shadows never prove who; they only ever prove what */
function accuse(s, h, how, now) { const r = REC(s, h); if (r.proven || r.struck || !r.n && !(r.dead || []).length) return; if (!r.proof) r.proof = { at: s.turn, how }; const q = "claim_proof:" + h; if (!s.queue.includes(q)) s.queue.push(q); }
const deadOf = r => list((r.dead || []).map(d => d.name));
ev({ id: "claim_proof", big: 1, valid: s => { const h = arg(s), r = B.claimRec(s, h), w = W(s, h); return !!(r.proof && !r.proven && w && !w.war && B.houseHeadP(s, h) && ["free", "sworn"].includes(B.houseStand(s, h))); }, title: s => `House ${HN(arg(s))} wants an answer`,
  text: s => { const h = arg(s), r = B.claimRec(s, h), p = SP(s), hd = B.houseHeadP(s, h), names = deadOf(r);
    return `${r.proof.how === "she" ? `${p ? first(p.name) : "Somebody at your table"}'s letter was read out at supper. The dates were in it.` : r.proof.how === "caught" ? "They took somebody alive, and by morning they'd been given a name, and it was yours." : "Somebody at House " + HN(h) + " sat down and made a list: who died, and when, and who's next now. It's a short list, and you're at the bottom of it."}\n\n${titled(hd)} has written ${names ? `about ${names}` : "to you"}. There's no greeting and only the one question.`; },
  choices: s => { const h = arg(s), c = B.bloodPrice(s, h), sworn = B.houseStand(s, h) === "sworn", in0 = !!B.claimIn(s, h); return [
    { t: "Let God decide", hint: `Trial by combat. Win, and it's never spoken of. Lose: ${in0 ? "your blood's struck from their line, and " : ""}+6 infamy.`, go: s2 => { X.pop(s2); B.callTrial(s2, { kind: "claim", h, foe: `House ${HN(h)}'s champion`, stakes: "yield" }); return ""; } },
    { t: `Pay the blood price: ${fmt(c)} gold`, hint: `They take it${in0 ? ", and your place stands" : ""}. −20 with the house.`, req: s2 => s2.gold < c ? "Not enough gold." : null, go: s2 => { s2.gold -= c; B.claimClear(s2, h); W(s2, h).op = clamp(W(s2, h).op - 20, -100, 100); chron(s2, `Paid House ${HN(h)} a blood price.`, true); return `They weigh it in front of your man, twice, and give him a receipt. It says what it's for.`; } },
    ...(in0 ? [{ t: "Give up your place in the line", hint: "Nobody of yours will ever have that seat. No war, and no more questions.", go: s2 => { B.claimStrike(s2, h); chron(s2, `Swore away the claim to House ${HN(h)}'s seat.`, true); return `You swear it with your hand on their book. They bring their own book. Everybody's very polite, and nobody stays to eat.`; } }] : []),
    { t: `"Prove it."`, hint: sworn ? `House ${HN(h)} rises against you.` : `House ${HN(h)} goes to war with you.`, go: s2 => { const r = REC(s2, h); r.proven = s2.turn; delete r.proof; W(s2, h).op = Math.min(W(s2, h).op, -40);
      if (sworn) { const id = B.claimSeatId(s2, h); if (id && s2.realm.hold[id].lord) { s2.realm.hold[id].lord.op = 0; if (!s2.realm.hold[id].trouble) B.startTrouble(s2, id, "rebel"); } return "They think they have. By the end of the week they've stopped sending letters and started counting spears."; }
      return `They think they have.${B.declareWar(s2, h, 0, { k: "blood", who: (r.dead[r.dead.length - 1] || {}).name })}`; } }]; } });

/* ================= the seat ================= */
const swearing = R => { const nm = (s, x) => s.realm.hold[x].lord.name; return s => `${R.yes.length ? ` ${list(R.yes.slice(0, 4).map(x => nm(s, x)))}${R.yes.length > 4 ? ` and ${R.yes.length - 4} more` : ""} swear${R.yes.length === 1 ? "s" : ""} to you.` : ""}${R.no.length ? ` ${list(R.no.slice(0, 4).map(x => nm(s, x)))}${R.no.length > 4 ? ` and ${R.no.length - 4} more` : ""} won't, and stay${R.no.length === 1 ? "s" : ""} with ${R.hd ? first(R.hd.name) : "the family"}.` : ""}`; };
ev({ id: "claim_seat", big: 1, valid: s => !!B.claimSeat(s, arg(s)), title: s => `The seat of House ${HN(arg(s))}`,
  text: s => { const h = arg(s), d = B.claimSeat(s, h), p = home(s, h), who = d.who === "you" ? "you" : d.who === "child" ? `${d.name}, your ${d.sex === "f" ? "daughter" : "son"}` : d.name + (d.who === "spouse" ? `, your ${d.sex === "f" ? "wife" : "husband"}` : d.who === "parent" ? `, your ${d.sex === "f" ? "mother" : "father"}` : "");
    return `${d.was} is dead. They went down the page with a finger until it stopped, and the clerk checked it, and then somebody rode here without changing horses. It stopped at ${who}.\n\n${d.keys ? `${d.keys.name} has the keys to ${hm(d.id)}, and would like to know who to give them to.` : `The keys to ${hm(d.id)} are in the bag.`}${p && d.who === "spouse" ? ` ${first(p.name)} reads it standing up, and hands it to you, and watches your face while you read.` : ""}`; },
  choices: s => { const h = arg(s), d = B.claimSeat(s, h), n = B.claimLords(s, h, d.id), odds = n.reduce((a, x) => a + B.seatSwearOdds(s, x), 0), lords = n.length ? `${n.length} lord${n.length > 1 ? "s" : ""} will choose; about ${Math.round(odds)} would swear` : B.sworn(s).some(x => C.HOLDINGS[x].prov === C.HOLDINGS[d.id].prov) ? "The lords round it are yours already" : "No lords to ask", mine = d.who === "you", nm = mine ? "your own" : `${first(d.name)}'s`;
    const take = (s2, k) => { const R = B.claimTake(s2, h); if (!R) return "They've gone home."; const t = swearing(R)(s2), kid = k && B.kidById(s2, k.id); let g = ""; if (kid) { const x = B.grantLand(s2, R.id, "kid:" + kid.id); if (kid.landed || (s2.realm.hold[R.id].lord || {}).name) { const L = s2.realm.hold[R.id].lord; if (L && B.kidArms) L.banner = B.kidArms(s2, kid.f) || L.banner; const q = Z(s2).got.at(-1); q.as = "kid"; q.k = kid.id; g = 1; } else g = 0; }
      chron(s2, `${hm(R.id)} came to the family by blood${kid && g ? `, and went to ${kid.name}` : ""}.`, true);
      return `${kid && g ? `${first(kid.name)} goes round ${hm(R.id)} touching things. "${kid.sex === "f" ? "She" : "He"}'s got the look of them," says an old man at the gate, and then sees you, and doesn't know which of you to bow to.` : mine ? `It's a cold house, and it's yours, and there's a dent in the arm of the chair where three generations have rested the same ring.` : `${first(d.name)} sits in the chair, and it's you they look at, and everybody in the hall sees everybody else do it.`}${t}`; };
    return [
      { t: `Take it in ${nm} name`, hint: `${cap(hm(d.id))} is yours. ${lords}.`, go: s2 => take(s2, null) },
      ...B.claimKids(s, d).slice(0, 2).map(k => ({ t: `Name ${first(k.name)} to it`, hint: `Your ${k.sex === "f" ? "daughter" : "son"} is ${k.sex === "f" ? "Lady" : "Lord"} there, sworn to you. ${lords}.`, go: s2 => take(s2, k) })),
      { t: d.keys ? `Let ${first(d.keys.name)} keep the keys` : "Let it go", hint: `House ${HN(h)}'s friendship for good, and ten years without war. Your place in the line ends.`, go: s2 => { const R = B.claimGive(s2, h); chron(s2, `Let House ${HN(h)} keep its own seat.`, true); return `Your rider comes back and says ${R && R.hd ? first(R.hd.name) : "nobody there"} didn't believe him, and made him say it again with the door shut. ${R && R.hd ? `They've named a horse after you. It's quite a good horse.` : ""}`.trim(); } }]; } });

/* ================= passed over ================= */
const RV = (s, h) => (Z0(s).riv || []).find(r => r.h === h && !r.done);
ev({ id: "claim_rival", valid: s => { const r = RV(s, arg(s)); return !!(r && s.realm.hold[r.id] && B.mineAll(s).includes(r.id)); }, title: s => `${RV(s, arg(s)).name} hasn't forgotten`,
  text: s => { const r = RV(s, arg(s)); return `${r.name} has written to anybody who'll open a letter. ${hm(r.id)} went out of the family by a wedding, it says, and it ought to come back by whatever's quickest.\n\nThere's a copy for you. ${cap(he(r))}'s always been polite.`; },
  choices: s => { const r = RV(s, arg(s)), h = r.h, c = Math.round(B.bloodPrice(s, h) / 200) * 100; return [
    { t: `Buy ${him(r)} out: ${fmt(c)} gold`, hint: "The claim's done with.", req: s2 => s2.gold < c ? "Not enough gold." : null, go: s2 => { s2.gold -= c; RV(s2, h).done = "paid"; return `${cap(he(r))} signs, and asks if ${he(r)} might have the picture from over the stairs. You'd never noticed there was a picture.`; } },
    { t: "Meet, the two of you, and settle it", hint: `Swords, to the yield. Win, and ${he(r)} gives it up. Lose, and ${he(r)}'ll be back.`, show: s2 => !B.minor(s2) && age2(s2, r) >= 18 && age2(s2, r) < 62, go: (s2, x) => { x.fight(s2, "knight", 1, `${r.name}'s brought ${his(r)} own water, and drinks some, and offers you the rest.`, "claim_rival", { as: r.name }); return ""; } },
    { t: `Let ${him(r)} come`, hint: `${cap(he(r))}'ll bring men to ${hm(r.id)}.`, go: s2 => { const q = RV(s2, h); q.done = "came"; if (!s2.realm.hold[r.id].trouble) B.startTrouble(s2, r.id, "raiders"); W(s2, h).op = clamp(W(s2, h).op - 10, -100, 100); return `${cap(he(r))} comes. It isn't an army. It's cousins, mostly, and some people who were promised a barn.`; } }]; },
  after: (s, h, r) => { const a = arg(s), q = RV(s, a); if (!q) return ""; if (r === "won") { q.done = "beaten"; return `${first(q.name)} gets up by ${him(q)}self and gives you ${his(q)} hand. "Well," ${he(q)} says, "I'll have to like it, then." ${h.gain(s, { renown: 4 })}.`; } q.at = s.turn; return `${first(q.name)} helps you up. "That doesn't settle it," ${he(q)} says, "but I feel better." ${h.gain(s, { renown: -2 })}.`; } });
const age2 = (s, r) => B.ageNow(s, r.born);
if (B.FIGHTS) B.FIGHTS.claim_rival = { at: /^Meet/, fair: 1 };

/* ================= two bloods ================= */
// { h, by } of the house a child's mother or father came out of, if it was a great one and isn't your own
B.twoBloods = function (s, f) { const q = f && B.famOf && s.fam && B.famOf(s, f); if (!q || !s.house) return null; for (const id of q.pa || []) { const m = B.famOf(s, id); if (m && C.HOUSES[m.h] && (B.famOf(s, (q.pa || []).find(x => x !== id)) || {}).n) return { h: m.h, by: m.n }; } return null; };
// both of them on the one shield, half and half, in a way every page and every flag can already draw
B.kidArms = function (s, f) { const b = B.twoBloods(s, f), a = b && s.house.sigil, o = b && C.HOUSES[b.h].banner; if (!a || !o) return null; const main = x => x.c1, c1 = main(a), c2 = main(o) !== c1 ? main(o) : o.c3 !== c1 ? o.c3 : o.c2, c3 = [a.c3, o.c3, "bone", "sable", "or"].find(c => c !== c1 && c !== c2); return { field: "pale", c1, c2, charge: a.charge, c3 }; };

/* ================= each season ================= */
B.askedOdds = (s, r) => r.n - r.sh <= 0 && (s.suspicion || 0) < 25 ? 0 : (r.n === 2 ? 0.035 : 0.12) + (r.sh ? Math.min(0.15, (s.suspicion || 0) / 400) : 0);
const _cs = B.claimSeason; B.claimSeason = function (s) {
  _cs.apply(this, arguments); if (!s.realm || !s.claim || s.dead) return; const z = s.claim, T = s.turn, q = t => { if (!s.queue.includes(t)) s.queue.push(t); };
  for (const h in z.h) { const r = z.h[h], w = W(s, h); if (!w) continue; r.guard = Math.max(0, (r.guard || 0) - 0.008); if (r.n && T - (r.at || 0) >= 40) { r.n--; r.at = T; }
    if (r.proven && !w.war && w.op >= 30) { B.claimClear(s, h); say(s, `House ${HN(h)} has stopped setting a place for the dead when you visit. Your blood's back in their line.`); }
    if (r.proof && !r.proven && !s.queue.some(x => x === "claim_proof:" + h) && !(s.tbc && s.tbc.h === h)) { if (T - r.proof.at > 6) delete r.proof; else q("claim_proof:" + h); }
    // somebody counts. v7.10.1: frost on the dead leaves nobody to name, until people say you deal in it (suspicion 25); then they look at you first
    if (!r.proof && !r.proven && !r.struck && r.n >= 2 && !w.war && B.houseStand(s, h) !== "gone" && chance(s, B.askedOdds(s, r))) accuse(s, h, "asked"); }
  const S = z.she; if (S) { const p = SP(s); if (!p || p.house !== S.h) delete z.she; else if (!B.absent(p)) {
    if (S.at != null && T >= S.at && !s.queue.some(x => /^claim_(she|news):/.test(x))) { if (works(s, p, S)) q("claim_she:" + S.h); else { if (love(S.d) >= 2 && !S.told) { S.told = 1; q("claim_news:" + S.h); } delete S.at; } }
    else if (S.hush && p.bond < 25 && chance(s, 0.06)) { S.hush = 0; bond(p, -10); say(s, `${p.name} has gone home to House ${HN(S.h)}, and taken what ${he(p)} knows with ${him(p)}.`); chron(s, `${p.name} left, and went home to House ${HN(S.h)}.`, true); goes(s, p, S.h, "she"); } } }
  // a chair at your council was the price: no chair, no bargain
  for (const h in C.HOUSES) for (const p of fam(s, h)) { if (p.ceded === "office" && !p.dead && !B.atTable(s, p)) { delete p.ceded; if (B.claimIn(s, h)) say(s, `${p.name} of House ${HN(h)} no longer has a chair at your council, and wants ${his(p)} place in the line back.`); }
    if (p.promised && !(s.dyn && s.dyn.kids || []).some(k => k.alive && k.betrothed && k.betrothed.h === h && k.betrothed.uid === p.uid)) delete p.promised; }
  if (z.due) z.due = z.due.filter(d => B.claimSeat(s, d.h) && T - d.at <= 6 ? (q("claim_seat:" + d.h), true) : false);
  for (const r of z.riv || []) if (!r.done && T > r.at && !s.queue.some(x => /^claim_rival/.test(x))) { if (!s.realm.hold[r.id] || !B.mineAll(s).includes(r.id) || age2(s, r) > 70) { r.done = "gone"; continue; } if (W(s, r.h).war) continue; if (age2(s, r) >= 16 && chance(s, T - r.at === 1 ? 0.15 : r.sour ? 0.022 : 0.012)) q("claim_rival:" + r.h); }
};
// a marriage used to keep the house at 25 whatever happened. Not when their own are dying
B.kinFloor = (s, h) => { const r = B.claimRec(s, h); return r.proven || r.proof || r.n >= 3 ? null : r.n === 2 ? 5 : 25; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
