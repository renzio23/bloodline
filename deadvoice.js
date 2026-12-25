/* v2.7.8 (Renzio's pick from my list: "the dead talk back"): the named ones in the Book of the Dead sometimes ask you for
   something, quarrel with each other, or tell you what they knew in life. One every two years or so, never two at once.
   Effects stay small: loyalty for legends and sovereigns, a battle's worth of seasoning for a death knight, a little gold or
   lore; refusing costs the same. State: s.hollow.dv = { t (last season one spoke) }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const { ri, chance, pick, clamp, gain, chron, cap } = X;
root.BLDV = 1;
const ev = o => { o.manual = 1; E.push(o); };
const arg = (s, i = 0) => (s.evArg || [])[i] || "";

// who can speak: the Book of the Dead's names, minus beasts and the bone giant (they don't talk)
const talkers = s => (BL.dbUniques ? BL.dbUniques(s) : []).filter(u => !["beast", "bone giant"].includes(u.kind));
const byKey = (s, k) => talkers(s).find(u => u.k === k);
const first = n => { const w = String(n).replace(/^(Ser|Dame|Lord|Lady|the|The) /, "").split(/,/)[0].split(" "); return w[1] && /^(Black|Old|Mad|Red|Grey|White|Gutter|Cutpurse|One-Eyed|Blind|Long|Big|Little)$/.test(w[0]) ? `${w[0]} ${w[1]}` : w[0]; };   // v7.8.0: "Side with Black"
// a small favour or slight, whatever kind of dead they are
function favour(s, u, n) {
  if (!u) return "";
  if (u.c && u.c.fl) { u.c.fl.loyal = clamp(u.c.fl.loyal + n, 0, 100); return `Loyalty ${n > 0 ? "+" : ""}${n}.`; }
  if (u.c && u.c.sov && BL.sovSt) { const st = BL.sovSt(s, u.c.sov); if (st) st.loyal = clamp((st.loyal || 50) + n, 0, 100); return `Loyalty ${n > 0 ? "+" : ""}${n}.`; }
  if (u.kind === "death knight") { const H = s.hollow; if (n > 0) H.dkXp[u.dk] = (H.dkXp[u.dk] || 0) + 1; return n > 0 ? "They fight like it mattered (+1 battle's seasoning)." : "They go quiet for a season."; }
  return "";
}

// whose brother it is: one of your lords, the same one from the telling to the thanks (v6.0.0)
const tipLord = (s, u) => { const sw = (BL.sworn ? BL.sworn(s) : []).filter(id => s.realm.hold[id].lord).sort(); if (!sw.length) return null; let h = s.turn; for (const ch of String(u.name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return s.realm.hold[sw[h % sw.length]].lord; };

const ASK = {
  grave: (u) => `"There's a grave with my name on it and nothing in it," ${u.name.replace(/^The /, "the ")} says, from the dark under your hall. "Put a stone on it. A good one. I don't care what it says."`,
  haunt: (u) => `${u.name} wants to stand once more where ${u.kind === "fallen legend" ? "they were great" : "they lived"}, at night, where no one will see. "An hour," they say. "Then I'm yours again."`,
  name: (u) => `${u.name} asks you to speak their name aloud at your next feast. Not as one of the dead; just the name, in a toast, so the living hear it.`,
  sword: (u) => `${u.name} wants their old sword back. It hangs in a lord's hall now, as a trophy. "Buy it, steal it, I don't care. It's mine."`
};
const TELL = {
  coin: (u) => `"I buried a strongbox under a mill at ${pick0(u, ["Redford", "Ashford", "the Greywood", "Harrowgate"])} before the war that killed me," ${u.name} says. "Nobody else knows. Nobody else is alive."`,
  lord: (u, s) => `"${(L => L ? L.name : "The old lord of Harrowgate")(tipLord(s, u))} has a brother he says is dead," ${u.name} tells you. "He isn't. I put him in a cell for the old lord, forty years ago. Ask about him."`,
  old: (u) => `${u.name} talks for an hour about the First Dark, things no book in the realm remembers. Some of it might even be true.`
};
function pick0(u, L) { let h = 0; for (const ch of u.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return L[h % L.length]; }

function dvSeason(s) {
  if (!s.origin || !s.hollow || s.pending || s.queue.some(q => /^dv_/.test(q))) return;
  const D = s.hollow.dv || (s.hollow.dv = { t: -99 }); if (s.turn - D.t < 6 || !chance(s, 0.12)) return;
  const T = talkers(s); if (!T.length) return;
  const r = X.rnd(s);
  if (T.length >= 2 && r < 0.3) { const a = pick(s, T), b = pick(s, T.filter(x => x !== a)); D.t = s.turn; s.queue.push(`dv_feud:${enc(a.k)}:${enc(b.k)}`); return; }
  const u = pick(s, T);
  if (r < 0.7) { D.t = s.turn; s.queue.push(`dv_ask:${enc(u.k)}:${pick(s, Object.keys(ASK))}`); return; }
  D.t = s.turn; s.queue.push(`dv_tell:${enc(u.k)}:${pick(s, Object.keys(TELL))}`);
}
const enc = k => k.replace(/:/g, "~"), dec = k => String(k).replace(/~/g, ":");
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs.apply(this, arguments); dvSeason(s); };

ev({ id: "dv_ask", valid: s => !!byKey(s, dec(arg(s))) && !!ASK[arg(s, 1)], title: s => `${byKey(s, dec(arg(s))).name} asks`,
  text: s => ASK[arg(s, 1)](byKey(s, dec(arg(s)))),
  choices: s => { const u = byKey(s, dec(arg(s))), k = arg(s, 1), cost = { grave: 80, haunt: 0, name: 0, sword: 250 }[k];
    return [
      { t: k === "haunt" ? "Take them there yourself" : k === "name" ? "Speak it at the feast" : k === "sword" ? "Get the sword back" : "Pay for the stone", hint: `${cost ? `${cost} gold. ` : ""}${k === "haunt" ? "Mana 10. A small risk of being seen. " : k === "name" ? "Somebody might remember the name. " : ""}They won't forget it.`,
        req: s2 => s2.gold < cost ? "Not enough gold." : k === "haunt" && s2.hero.mana < 10 ? "Needs 10 mana." : null,
        go(s2) { s2.gold -= cost; let extra = "";
          if (k === "haunt") { s2.hero.mana -= 10; if (chance(s2, 0.15)) extra = ` A shepherd saw something on the hill. ${gain(s2, { suspicion: 4 })}.`; }
          if (k === "name" && chance(s2, 0.25)) extra = ` An old woman at the low table drops her cup. ${gain(s2, { suspicion: 3 })}.`;
          chron(s2, `Did ${u.name} a kindness, though ${u.name} is dead.`);
          return `${k === "grave" ? "The stone goes up on an empty grave." : k === "haunt" ? `You stand with ${first(u.name)} for an hour, in the dark, on the old ground. Neither of you says anything.` : k === "name" ? "You say the name. The hall drinks to someone they don't know." : "The sword comes back wrapped in sacking. It goes down into the Hollow that night, and doesn't come up again without its owner."} ${favour(s2, u, 12)}${extra}`; } },
      { t: "No", go(s2) { return `${u.name} doesn't ask again. ${favour(s2, u, -8)}`; } }]; } });

ev({ id: "dv_feud", valid: s => !!byKey(s, dec(arg(s))) && !!byKey(s, dec(arg(s, 1))), title: "Your dead quarrel",
  text: s => { const a = byKey(s, dec(arg(s))), b = byKey(s, dec(arg(s, 1)));
    return `Down in the Hollow, ${a.name.replace(/^The /, "the ")} and ${b.name.replace(/^The /, "the ")}${/,/.test(b.name) ? "," : ""} have stopped speaking to each other, which among the dead is a kind of shouting. ${pick0(a, [`${first(a.name)} says ${first(b.name)} was a coward in life.`, `${first(a.name)} says ${first(b.name)} took something that was ${first(a.name)}'s, long ago.`, `${first(a.name)} won't stand in the same rank as ${first(b.name)}.`, `Neither will say what it's about. Both want you to choose.`])} The lesser dead have gone very still, waiting.`; },
  choices: s => { const a = byKey(s, dec(arg(s))), b = byKey(s, dec(arg(s, 1))); return [
    { t: `Side with ${first(a.name)}`, go(s2) { return `${first(a.name)} bows. ${first(b.name)} turns away. ${favour(s2, a, 10)} ${first(b.name)}: ${favour(s2, b, -10)}`; } },
    { t: `Side with ${first(b.name)}`, go(s2) { return `${first(b.name)} bows. ${first(a.name)} turns away. ${favour(s2, b, 10)} ${first(a.name)}: ${favour(s2, a, -10)}`; } },
    { t: "Silence them both", hint: "Mana 15. Nobody wins.", req: s2 => s2.hero.mana < 15 ? "Needs 15 mana." : null, go(s2) { s2.hero.mana -= 15; return "You put your will on both of them until they kneel. They stop. They don't forgive it, either of them, but they stop."; } }]; } });

ev({ id: "dv_tell", valid: s => !!byKey(s, dec(arg(s))) && !!TELL[arg(s, 1)], title: s => `${byKey(s, dec(arg(s))).name} remembers`,
  text: s => TELL[arg(s, 1)](byKey(s, dec(arg(s))), s),
  choices: s => { const u = byKey(s, dec(arg(s))), k = arg(s, 1); return [
    { t: k === "coin" ? "Send someone to dig" : k === "lord" ? "Have your spymaster ask" : "Write it down", hint: k === "coin" ? "Gold, if it's still there." : k === "lord" ? "A lord's secret is worth something." : "Lore.",
      go(s2, h) { if (k === "coin") { const g = ri(s2, 120, 400); if (chance(s2, 0.75)) { s2.gold += g; return `It's there, rusted shut, heavy. +${g} gold. ${favour(s2, u, 4)}`; } return `There's a mill, and a hole, and nothing in it. Someone got there first, years ago.`; }
        if (k === "lord") { const L = tipLord(s2, u); if (L) { L.op = clamp((L.op || 50) + 8, 0, 100); return `Your spymaster finds the brother, old and half-blind, and brings him home to his family. ${L.name} doesn't ask how you knew, and is grateful anyway (opinion +8).`; } s2.renown += 3; return "The brother is found, and the story gets around. +3 renown."; }
        X.addNecro(s2, 25); return `You fill half a book with it. Necromancy +25.`; } },
    { t: "Let it lie", go() { return "Some things the dead should keep."; } }]; } });

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
