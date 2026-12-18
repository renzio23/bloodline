/* v2.7.6 (Renzio's pick from my list: "your heir's own story"): the heir grows up with a rival, so the next generation is a
   person before you play them. Three scenes, years apart:
   - A rival in the yard (heir 8-12): a brother or sister close in age, a ward in your hall, a sworn lord's child, or a
     sergeant's child from the yard. How you handle it sets the tone between them.
   - The first test (13-15): heir and rival in front of the hall, in what the heir is taught (the yard, the law, the chapel,
     or, in secret, the art). Win at any cost, win clean, or let the rival have it.
   - Coming of age (16+): friends, the rival kneels and asks to serve; enemies, the rival leaves, and comes back one day
     (as a rival: depth.js's rival_back); neither, a handshake.
   The heir comes out of it marked: a trait, a little more might, cunning or presence, more or less love for you.
   State: s.dyn.harc = { kid, rival: { name, sex, from, kidId?, house? }, step (1-3 done), tone (-50..50), won }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const { ri, chance, pick, clamp, gain, chron, cap } = X;
root.BLHR = 1;
const ev = o => { o.manual = 1; E.push(o); };
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const kidOf = s => s.dyn && s.dyn.harc && BL.kidById(s, s.dyn.harc.kid);
const A = s => s.dyn.harc;
const first = n => String(n).replace(/^(Ser|Dame|Lord|Lady) /, "").split(" ")[0];
if (C.RIVAL_FROM) C.RIVAL_FROM.heir = "grew up beside your heir and rode away swearing";

function pickRival(s, k) {
  const a = BL.kidAge(s, k);
  const sib = BL.kids(s).find(x => x !== k && x.alive && !x.out && Math.abs(BL.kidAge(s, x) - a) <= 3);
  if (sib) return { name: sib.name, sex: sib.sex, from: "sib", kidId: sib.id };
  const w = (s.dyn.wards || [])[0];
  if (w) return { name: w.name, sex: w.sex || (chance(s, 0.5) ? "m" : "f"), from: "ward", house: w.from };
  const sw = BL.sworn ? BL.sworn(s) : [];
  const sex = chance(s, 0.6) ? "m" : "f";
  if (sw.length) { const id = pick(s, sw), L = s.realm.hold[id].lord; return { name: `${pick(s, C.NAMES[sex])} ${L.house || L.name.split(" ").slice(-1)[0]}`, sex, from: "lord", hold: id }; }
  return { name: `${pick(s, C.NAMES[sex])} ${pick(s, C.NAMES.by)}`, sex, from: "yard" };
}
const ROLE = { sib: "your other child", ward: "the ward in your hall", lord: "a sworn lord's child, sent to your hall", yard: "a sergeant's child from the yard" };

function harcSeason(s) {
  if (!s.dyn || s.queue.some(q => /^hr_/.test(q)) || s.pending) return;
  const k = BL.heir && BL.heir(s); if (!k || !k.alive || k.out) return;
  const a = BL.kidAge(s, k);
  if (!s.dyn.harc || s.dyn.harc.kid !== k.id) { if (a >= 8 && a <= 12 && chance(s, 0.3)) { s.dyn.harc = { kid: k.id, rival: pickRival(s, k), step: 0, tone: 0 }; s.queue.push("hr_rival"); } return; }
  const H = A(s);
  if (H.step === 1 && a >= 13 && a <= 15 && chance(s, 0.3)) s.queue.push("hr_test");
  else if (H.step === 1 && a > 15) H.step = 2;   // grew up before the test came
  else if (H.step === 2 && a >= 16 && chance(s, 0.35)) s.queue.push("hr_age");
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs.apply(this, arguments); harcSeason(s); };

const pot = (k, st, n) => { k.pot[st] = clamp((k.pot[st] || 10) + n, 1, 25); };
const addTrait = (k, t) => { if (!k.traits.includes(t)) { k.traits.push(t); return ` ${first(k.name)} is ${C.TRAITS[t].name.toLowerCase()} now.`; } return ""; };
const valid = step => s => { const k = kidOf(s); return !!(k && k.alive && A(s).step === step); };

ev({ id: "hr_rival", valid: valid(0), title: s => `${first(kidOf(s).name)} has a rival`,
  text: s => { const k = kidOf(s), r = A(s).rival;
    return `The master-at-arms comes to you with a split lip of his own. ${k.name}, your heir, and ${r.name}, ${ROLE[r.from]}, have been at each other since the spring: in the yard, at table, in the chapel. Today it was with wooden swords, and the swords broke. "They're the same age, the same temper," he says. "One of them is going to be your heir's best friend or worst enemy. I'd rather you chose which."`; },
  choices: s => { const k = kidOf(s), r = A(s).rival; return [
    { t: "Let them fight it out", hint: `${first(k.name)} grows harder. They stay rivals.`, go(s2) { const H = A(s2); H.step = 1; H.tone -= 15; pot(k, "might", 1.5); return `You tell the master-at-arms to give them blunt steel and stand back. ${first(k.name)} comes to supper with a black eye and a look you recognise from your own mirror.`; } },
    { t: "Make them train together", hint: `${first(k.name)} gets quicker. They might become friends.`, go(s2) { const H = A(s2); H.step = 1; H.tone += 15; pot(k, "agility", 1.5); return `You put them on the same bench, the same horse-line, the same punishments. By midsummer they're stealing apples together. By autumn they're still fighting, but now it's other people.`; } },
    { t: `Send ${first(r.name)} away from the hall`, hint: `${r.from === "sib" ? "Fostered elsewhere." : "Sent home."} ${first(k.name)} knows why. Love −5.`, go(s2) { const H = A(s2); H.step = 1; H.tone -= 30; k.love = clamp((k.love || 60) - 5, 0, 100); return `${r.name} goes, and doesn't look back from the saddle. ${first(k.name)} watches from the gate, and doesn't thank you.`; } }]; } });

const TEST = {
  arms: ["the squires' melee", "with blunted swords before every knight in your hall"], rule: ["the moot", "judging a quarrel between two millers before the whole hall"],
  faith: ["the reading", "reading the lesson to a full chapel, and then arguing it"], arts: ["the night lesson", "down in the crypt, raising the same dead rat, in secret"]
};
ev({ id: "hr_test", valid: valid(1), title: s => `${first(kidOf(s).name)}'s first test`,
  text: s => { const k = kidOf(s), r = A(s).rival, T = TEST[k.edu] || TEST.arms;
    return `It comes at ${T[0]}: ${k.name} and ${r.name}, ${T[1]}. ${A(s).tone >= 10 ? "They're friends now, which makes it worse: neither wants to lose to the other." : A(s).tone <= -10 ? "Everyone knows how much they hate each other; half the hall has a wager on it." : "The whole hall is watching."} ${first(k.name)} looks for you before it starts.`; },
  choices: s => { const k = kidOf(s), r = A(s).rival, best = Math.max(k.pot.might || 10, k.pot.cunning || 10, k.pot.presence || 10, k.pot.arcana || 10);
    const win = s2 => chance(s2, clamp(0.35 + (best - 10) * 0.04, 0.25, 0.8)); return [
    { t: "Nod: win, whatever it takes", hint: "They'll win more often. It may change them.", go(s2) { const H = A(s2); H.step = 2; H.tone -= 15; const w = chance(s2, 0.75); H.won = w ? 1 : 0;
      if (w) { const tr = chance(s2, 0.5) ? addTrait(k, "ambitious") : addTrait(k, "cruel"); return `${first(k.name)} wins. Not cleanly: ${r.name} won't meet anyone's eye afterward, and nobody says why.${tr} ${gain(s2, { renown: 2 })}.`; }
      return `${first(k.name)} tries everything, and still loses. That's worse.`; } },
    { t: "Nod: win it clean", hint: "A fair chance either way.", go(s2) { const H = A(s2); H.step = 2; const w = win(s2); H.won = w ? 1 : 0; k.love = clamp((k.love || 60) + 5, 0, 100);
      if (w) { const tr = chance(s2, 0.5) ? addTrait(k, "brave") : ""; H.tone += 5; return `${first(k.name)} wins, fair and in front of everyone, then helps ${r.name} up.${tr} ${gain(s2, { renown: 3 })}.`; }
      H.tone += 10; pot(k, "will", 1); return `${first(k.name)} loses, fair and in front of everyone, and shakes ${r.name}'s hand. It costs ${him(k)} more than you know.`; } },
    { t: `Look away: let ${first(r.name)} have it`, hint: "They'll be friends for it. Your heir learns something.", go(s2) { const H = A(s2); H.step = 2; H.tone += 20; H.won = 0; const tr = chance(s2, 0.5) ? addTrait(k, "shrewd") : ""; pot(k, "cunning", 1);
      return `${first(k.name)} sees you look away and understands. ${he(k) === "she" ? "She" : "He"} loses by a hair. That night ${r.name} comes to find ${him(k)}, and they talk until the candles go out.${tr}`; } }]; } });

ev({ id: "hr_age", valid: valid(2), title: s => `${first(kidOf(s).name)} comes of age`,
  text: s => { const k = kidOf(s), r = A(s).rival, t = A(s).tone;
    const where = `At ${first(k.name)}'s coming-of-age feast, ${r.name} stands up when the toasts begin.`;
    return t >= 15 ? `${where} "I've fought ${k.name} since we were eight," ${he(r)} says. "I'd rather fight beside ${him(k)} the rest of my life." And ${he(r)} kneels, there in front of the hall, and asks to serve your heir.` :
      t <= -15 ? `${where} ${cap(he(r))} doesn't drink. "I'll be going," ${he(r)} says to ${k.name}, quietly, so only the high table hears. "But you'll see me again." The hall goes cold.` :
      `${where} They look at each other a long moment. Then ${r.name} raises the cup to ${k.name}, and ${k.name} raises one back, and the hall breathes out.`; },
  choices: s => { const k = kidOf(s), r = A(s).rival, t = A(s).tone, done = s2 => { A(s2).step = 3; chron(s2, `${k.name} came of age.${t >= 15 ? ` ${r.name} swore to serve ${him(k)}.` : t <= -15 ? ` ${r.name} rode away swearing to come back.` : ""}`, true); };
    if (t >= 15) return [
      { t: `Take ${first(r.name)} into your service`, hint: s.court ? "A candidate for the Pillars, bound to your heir." : "Into your household.", go(s2, h) { done(s2); const K = s2.court; k.love = clamp((k.love || 60) + 5, 0, 100);
        if (r.from === "sib") { const sb = BL.kidById(s2, r.kidId); if (sb) sb.love = clamp((sb.love || 60) + 15, 0, 100); return `Your two children swear to each other in front of the hall, half-laughing, half not. Whatever comes, the line won't split over these two.`; }
        if (K) { K.wallC = K.wallC || []; K.wallC.unshift({ id: K.next++, name: `${r.sex === "f" ? "Dame" : "Ser"} ${r.name}`, sex: r.sex, age: 17, sword: 2, skill: 3, con: "honourable", flaw: "none", conKnown: 1, flawKnown: 1, bond: 60, knows: 0, since: s2.turn, src: `grew up beside your heir, ${k.name}`, battles: 0 }); return `${r.name} rises a sworn friend of your house. ${cap(he(r))}'s a candidate for the Pillars now; your heir will want ${him(r)} there.`; }
        return `${r.name} rides with your company from now on, and stands nearest your heir in every fight. ${h.gain(s2, { renown: 2 })}.`; } },
      { t: "Let them stay friends, nothing more", go(s2) { done(s2); pot(k, "presence", 1); return `They stay friends. Some of the best things don't need an oath.`; } }];
    if (t <= -15) return [
      { t: "Let them go", hint: "They'll come back one day.", go(s2) { done(s2); if (BL.addRival && r.from !== "sib") BL.addRival(s2, { name: r.name, sex: r.sex, from: "heir", knows: 0, grudge: 55 }); pot(k, "might", 1); return `${r.name} rides out before dawn. ${first(k.name)} watches from the wall, and starts training harder the next morning.`; } },
      { t: "Make peace between them", hint: "150 gold for a gift, and your heir's pride.", req: s2 => s2.gold < 150 ? "Not enough gold." : null, go(s2) { done(s2); s2.gold -= 150; k.love = clamp((k.love || 60) - 3, 0, 100); return `You put them in a room with a jug of wine and a horse worth more than either of them, and you don't let them out until morning. They come out not friends. But not enemies.`; } }];
    return [{ t: "Drink to them both", go(s2) { done(s2); pot(k, "presence", 1); k.love = clamp((k.love || 60) + 3, 0, 100); return `You drink to them both. Your heir grew up today, and you saw it.`; } }]; } });

if (typeof module !== "undefined" && module.exports) { module.exports = BL; if (!root.BLDV) require("./deadvoice.js"); }
})(typeof window !== "undefined" ? window : globalThis);
