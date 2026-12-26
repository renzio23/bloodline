/* Bloodline v0.6.7 (Renzio's ideas): trial by combat, the people's favour, and your men's love or fear.
   Loaded after tales.js. Extends the engine the same way the other modules do. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, gain, say, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLTR = 1;
const ev = o => { o.manual = 1; E.push(o); };   // trial events only open when a trial is called, never at random
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his";

/* ================= trial by combat =================
   Who can call it: nobles, named criminals (gang bosses) and you. Never common soldiers.
   The judge may refuse, at a cost. Each side names a champion. Magic is a crime: in a magic trial the Church names
   a holy knight, and a Grave Touch the crowd sees loses the trial and exposes you. To yield or to the death. */
C.FOES.holyknight = { name: "the Church's champion", hp: 58, atk: 12, def: 4, deceit: 0.15, holy: 1 };
C.CHURCH_CHAMPS = ["Ser Aldous Vey of the White Choir", "Ser Hesper Lune, the Hierarch's sword", "Ser Corwin Ashe, who has never lost a trial", "Brother-Knight Odo Marl", "Ser Ilse Varren of the White Choir"];
const T = s => s.tbc;
const sigm = x => 1 / (1 + Math.exp(-x));
// the champions you can name
BL.trialChamps = function (s) {
  const out = [];
  const W = (s.court && s.court.wall || []).filter(w=>BL.postOf(s,w)!=="away"&&!BL.hurt(s,w)).sort((a, b) => (b.sword + b.skill * 0.15) - (a.sword + a.skill * 0.15)).slice(0, 2);
  for (const w of W) out.push({ key: "wall:" + w.id, name: w.name, rank: w.sword + w.skill * 0.15 + (w.bond >= 50 ? 1 : 0), why: `of the Pillars, ${C.RANKS[w.sword]} with a sword${w.bond >= 50 ? ". A friend: fights harder for you" : ""}` });
  const caps = s.companies.filter(c => c.captain && !c.captain.held && !c.captain.away && !BL.hurt(s,c.captain) && !BL.awayCompanies(s).includes(c.id)).map(c => c.captain).sort((a, b) => (b.sword || 0) - (a.sword || 0)).slice(0, 1);
  for (const k of caps) out.push({ key: "cap:" + k.id, name: k.name, rank: (k.sword || 1) + (k.skill || 1) * 0.1 + ((k.bond || 0) >= 60 ? 0.5 : 0), why: `your captain, ${C.RANKS[k.sword || 0]} with a sword` });
  const gHedge = Math.round(30 + 25 * s.title), gFamed = Math.round(120 + 90 * s.title);
  out.push({ key: "hire:hedge", name: "a hired hedge knight", rank: 3, cost: gHedge, why: `${fmt(gHedge)} gold. Steady, not famous` });
  out.push({ key: "hire:famed", name: "a famed sword for hire", rank: 4.3, cost: gFamed, why: `${fmt(gFamed)} gold. Has won trials before` });
  if(BL.minor(s)&&!out.some(c=>!c.cost||c.cost<=s.gold))out.push({key:"hire:guard",name:"a household guard",rank:2,why:"Named by "+(s.dyn.regent?.who||"the council")+" in your minority"});
  return out;
};
// v5.7.0: who draws the sword when the ruler is a child. The best you have who isn't for hire; beaten, they're hurt for three seasons
BL.standBest = s => { const c = BL.trialChamps(s).filter(c => !c.cost).sort((a, b) => b.rank - a.rank)[0] || { key: "", name: "a household guard", rank: 2 }; c.str = Math.round(12 + c.rank * 14); c.odds = foe => clamp(sigm((c.str - BL.foeStrength(s, foe)) / 12), 0.08, 0.95); return c; };
BL.standIn = function (s, foe, intro) {
  const c = BL.standBest(s), p = c.odds(foe), won = chance(s, p), [k, id] = c.key.split(":");
  const who = k === "wall" ? s.court.wall.find(x => x.id === +id) : k === "cap" ? (s.companies.find(x => x.captain && x.captain.id === +id) || {}).captain : null;
  if (won) champWon(s, c.key); else if (who) who.hurt = s.turn + 3;
  return { r: won ? "won" : "lost", who: c.name, text: `You're ${["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"][s.hero.age] || s.hero.age}. ${cap(c.name)} moves you aside, quite gently, and goes instead. ${won ? `${cap(c.name)} wins.` : `${cap(c.name)} loses, and is carried in.${who ? " It'll be three seasons before that arm's any use." : ""}`}` }; };
function foeRank(t) { return t.kind === "crown" ? 4.3 : t.kind === "magic" ? 4.2 + (t.heavy ? 0.4 : 0) : t.pkind === "head" ? 3.8 : t.pkind === "lord" ? 3.5 : t.pkind === "boss" ? 2.8 : t.kind === "claim" ? 3.7 : 3.2; }
const trialChance=(c,t)=>clamp(sigm((c.rank - foeRank(t)) * 1.1), 0.08, 0.92);
function stakesText(t) {
  return t.stakes==="death" ? "A defeated champion dies." : "Even at yield, a defeated champion has a 15% chance of dying.";
}
// open a trial. o: { kind: "magic" | "prisoner", pid, pname, pkind, stakes }
BL.callTrial = function (s, o) {
  s.tbc = Object.assign({ stakes: "yield", foe: o.kind === "magic" ? pick(s, C.CHURCH_CHAMPS) : null }, o);
  if (o.kind === "prisoner") s.tbc.foe = o.pkind === "boss" ? `${o.pname}'s knife-man` : `a knight sworn to ${o.pname}`;
  if (o.ev && o.pkind !== "lord") s.tbc.foe = o.pname;   // v3.3.5: at a hearing they fight for themselves
  openChampions(s);
};
function openChampions(s) {
  X.openEvent(s,"tbc_champ");
  s.pending.data.roster=BL.trialChamps(s).map(c=>[c.key,c.cost||0,c.rank]);
}
function champDies(s, key) {
  const [k, id] = key.split(":");
  if (k === "wall" && s.court) { const w = s.court.wall.find(x => x.id === +id); if (w) { BL.bookSync(s); BL.wallFall(s,w,"in a trial by combat for you"); BL.arrangePosts(s); BL.bookSync(s); return `${w.name} is dead.`; } }
  if (k === "cap") { const c = s.companies.find(c => c.captain && c.captain.id === +id); if (c) { const n = c.captain.name; const dead = c.captain; c.captain = null; chron(s, `Captain ${n} died in a trial by combat.`); if (BL.officerFell) BL.officerFell(s, c, dead, "a trial by combat"); return `Captain ${n} is dead. ${c.name} needs a new captain.`; } }
  return k === "hire" ? "The sword you hired is carried out." : "";
}
function champWon(s, key) {
  const [k, id] = key.split(":");
  if (k === "wall" && s.court) { const w = s.court.wall.find(x => x.id === +id); if (w) { w.bond = clamp(w.bond + 10, 0, 100); w.battles = (w.battles || 0) + 1; } }
  if (k === "cap") { const c = s.companies.find(c => c.captain && c.captain.id === +id); if (c) c.captain.bond = clamp((c.captain.bond || 0) + 8, 0, 100); }
}
// the verdict. won: your side won. caught: you used the art and were seen.
function verdict(s, won, o = {}) {
  const t = T(s); if (!t) return ""; s.tbc = null;
  const death = t.stakes === "death", lines = [];
  if (o.champ?.startsWith("wall:")) {
    const w=BL.wallById(s,+o.champ.slice(5));
    if (w && won) BL.bookDeed(s,w,`Defeated ${t.foe} in trial by combat for ${BL.heroName(s)}.`);
  }
  if (o.champ) { if (won) champWon(s, o.champ); else if (death || chance(s, 0.15)) lines.push(champDies(s, o.champ)); }
  if (t.kind === "magic") {
    if (o.caught) { s.suspicion = 100; s.flags.outed = 1; s.queue.unshift("trial"); chron(s, "Used the dead art in the middle of a trial by combat, before a crowd.", true); return `${lines.join(" ")} The crowd saw grave-cold leave your hand. The trial is lost, and so is every doubt. ${gain(s, { infamy: 10 })}.`.trim(); }
    if (won) { s.suspicion = clamp(s.suspicion - (death ? 45 : 30), 0, 100); favour(s, 4); chron(s, `Won a trial by combat against the Church's champion${death ? ", to the death" : ""}.`, true); lines.unshift(`God, the crowd decides, is on your side. ${gain(s, { renown: death ? 8 : 5 })}. Suspicion falls hard.`); }
    else { s.suspicion = clamp(s.suspicion + (death ? 100 : 25), 0, 100); if (death) s.queue.unshift("trial"); lines.unshift(death ? "The trial is lost. The Church calls it proof, and the pyre is built." : `You yielded. The Church takes that as half a confession. ${gain(s, { renown: -4 })}.`); }
    return lines.join(" ").trim();
  }
  if (t.kind === "claim" && BL.claimVerdict) { lines.unshift(BL.claimVerdict(s, won, t)); return lines.join(" ").trim(); }   // v7.10.0: the deaths in a house you had a claim to
  if (t.kind === "crown" && BL.keyeVerdict) { lines.unshift(BL.keyeVerdict(s, won)); return lines.join(" ").trim(); }   // v3.4.3: treason at the King's court
  // v3.3.5: a trial called at a hearing (a tale): win and your sentence stands, lose and they walk free
  if (t.ev) {
    if (won) { favour(s, 2); chron(s, `${cap(t.pname)} lost a trial by combat.`); lines.unshift(`${cap(t.pname)} goes down in the circle. ${gain(s, { renown: 3 })}. Your sentence stands: ${sentence(s, t, X.H)}`); }
    else lines.unshift(`${cap(t.pname)} wins, and walks free, as the old law says. ${gain(s, { renown: -3 })}.`);
    return lines.join(" ").trim();
  }
  // a prisoner's trial
  const K = s.court, p = K && K.prisoners.find(x => x.id === t.pid);
  if (p) BL.recordHeadFate(s,p,won?"condemned":"cleared");
  if (won) {
    if (p) K.prisoners = K.prisoners.filter(x => x !== p);
    favour(s, 2); chron(s, `${t.pname} lost a trial by combat and died for it.`);
    lines.unshift(`${cap(t.pname)} goes to the block after the champion’s defeat. ${gain(s, { renown: 3 })}. The lords call it fair.`);
  } else {
    if (p) { K.prisoners = K.prisoners.filter(x => x !== p); const W = p.house && s.realm.houses[p.house]; if (W) W.op = clamp(W.op + 10, -100, 100); }
    lines.unshift(`${cap(t.pname)} wins, and walks out of your hall free, as the old law says. ${gain(s, { renown: -3 })}.`);
  }
  return lines.join(" ").trim();
}
ev({ id: "tbc_champ", title: "Trial by combat",
  text: s => { const t = T(s); if (!t) return "The trial is over.";
    if (t.kind === "crown") return `You stand accused of treason before the King's court, and you have claimed the oldest right there is. The King names his champion: ${t.foe}. Win and the gods have cleared you before the realm. Lose, and the King's justice takes its price. ${stakesText(t)}`;   // v3.4.3
    if (t.kind === "claim") return `House ${C.HOUSES[t.h].name} says you did it, in front of everybody. You say God can decide. Their champion is ${t.foe}. Win and you never touched them, as far as anybody can ever say again. Lose, and your blood comes out of their line. ${stakesText(t)}`;   // v7.10.0
    return t.kind === "magic" ? `You have called for trial by combat. The Church names its champion: ${t.foe}. Magic is a crime, so none may be used in the circle. Win and you are cleared before the realm. ${stakesText(t)}`
      : `${t.foe===t.pname?cap(t.pname)+" will fight in person.":cap(t.foe)+" enters the circle."} Win and ${t.ev?"your sentence stands":t.pname+" goes to the block"}. Lose and the accused walks free. ${stakesText(t)}`; },
  choices: s => {
    const t = T(s); if (!t) return [{ t: "Leave", go: () => "" }];
    const stakes = t.kind === "magic" ? [{ t: `Stakes: ${t.stakes === "death" ? "to the death" : "until one yields"}. Change it`, hint: t.stakes === "death" ? "Yield · a win removes up to 30 suspicion. A defeated champion can still die." : "To the death · a win removes up to 45 suspicion. A defeated champion dies.", go(s, h, p) { t.stakes = t.stakes === "death" ? "yield" : "death"; X.pop(s); openChampions(s); return ""; } }] : [];
    const you = { t: "Fight it yourself", hint: t.kind === "magic" ? "No magic. A Grave Touch is possible, but if anyone sees it, you lose and are exposed." : "Your sword, your name.", go(s, h) {
      const scale = foeRank(t) / 3.6 * (t.kind === "magic" && s.title >= 5 ? 1.1 : 1);
      X.pop(s);   // the champion choice is done; the fight takes its place
      BL.startFight(s, X.foeFrom(s, t.kind === "magic" ? "holyknight" : "knight", scale), { kind: "trial", trial: 1, witnesses: true, flee: false, summon: false, yield: t.stakes !== "death", risk: t.stakes === "death" ? 0.55 : 0.08, done: "trialFight", data: {} }, `The circle is drawn in the sand. ${cap(t.foe)} steps into it.`);
      return ""; } };
    const champs = BL.trialChamps(s).map(c => ({ t: cap(c.name), hint: `${Math.round(100*trialChance(c,t))}% to win · ${cap(c.why)}.`, req: s => c.cost && s.gold < c.cost ? "Not enough gold." : null, go(s) {
      if (c.cost) s.gold -= c.cost;
      const p = trialChance(c,t), won = chance(s, p);
      return `${cap(c.name)} fights for you against ${t.foe}. ${won ? "Your champion stands at the end." : "Your champion goes down."} ${verdict(s, won, { champ: c.key })}`; } }));
    return [...stakes, ...(BL.minor(s) ? [] : [you]), ...champs];
  } });
X.DONE.trialFight = function (s, r, d) {
  const t = T(s); if (!t) return;
  const txt = verdict(s, r === "won", { caught: d && d.caught });
  if (txt) say(s, `Trial by combat: ${txt}`);
};
// magic in the circle: the crowd may see it
const _fight = BL.fight;
BL.fight = function (s, move, arg) {
  const f = s.pending;
  if (f && f.type === "fight" && f.ctx.trial && move === "spell" && !f.over) {
    if (s.hero.mana < 6) return;
    if (chance(s, clamp(0.5 - s.hero.stats.cunning * 0.015, 0.25, 0.5))) { s.hero.mana -= 6; f.ctx.data.caught = 1; f.log.push("Grave cold pours from your hand, and a thousand people see it."); return _fight(s, "yield"); }
  }
  return _fight(s, move, arg);
};
const _moves = BL.fightMoves;
BL.fightMoves = function (s) {
  const M = _moves(s), f = s.pending;
  if (f && f.ctx && f.ctx.trial) for (const m of M) if (m.id === "spell") m.desc = "Forbidden in the circle. If anyone sees it, you lose and are exposed (6 mana).";
  return M;
};
// prisoners demand it when you send them to the block (nobles and gang bosses; never common soldiers)
const _judge = BL.judge;
BL.judge = function (s, id, how) {
  const K = s.court, p = K && K.prisoners.find(x => x.id === id);
  if (p && how === "execute" && !p.tbc && !s.pending && BL.tbcReady(s)) {
    p.tbc = 1;
    if (chance(s, ["head", "lord", "boss"].includes(p.kind) ? 0.7 : 0.4)) { s.tbcLast = s.turn; s.tbcAsk = { pid: p.id, pname: p.name, pkind: p.kind }; X.openEvent(s, "tbc_demand"); return `${p.name} demands trial by combat.`; }
  }
  if (p && how === "release") favour(s, 1);
  return _judge(s, id, how);
};
ev({ id: "tbc_demand", title: "Trial by combat",
  text: s => { const a = s.tbcAsk || {}; if (a.ev) return `Before you can pass sentence, ${a.pname} calls out the old words: trial by combat. The hall goes quiet. By custom you may grant it. You may also refuse, and everyone will remember that you did.`; return `As the guards take ${a.pname || "the prisoner"} to the block, ${a.pname || "they"} shout${a.pname ? "s" : ""} the old words: trial by combat. The hall goes quiet. By custom you may grant it. You may also refuse, and everyone will remember that you did.`; },
  choices: [
    { t: "Grant it: until one yields", hint:"A champion who loses has a 15% risk of death.", go(s) { const a = s.tbcAsk; s.tbcAsk = null; X.pop(s); BL.callTrial(s, { kind: "prisoner", ...a, stakes: "yield" }); return ""; } },
    { t: "Grant it: to the death", hint:"A champion who loses dies.", go(s) { const a = s.tbcAsk; s.tbcAsk = null; X.pop(s); BL.callTrial(s, { kind: "prisoner", ...a, stakes: "death" }); return ""; } },
    { t: s => (s.tbcAsk || {}).ev ? "Refuse, and pass sentence" : "Refuse, and send them to the block", hint: s => (s.tbcAsk || {}).ev ? "Lose 2 renown and 1 public favour." : "Lose 4 renown and 2 public favour, plus the consequences of execution.", go(s, h) {
      const a = s.tbcAsk || {}; s.tbcAsk = null; const big = ["head", "lord"].includes(a.pkind);
      if (a.ev) { favour(s, -1); return `${sentence(s, a, h)} You denied the old law. ${gain(s, { renown: -2 })}.`.trim(); }
      if (big && s.realm) for (const k of BL.sworn(s)) { const L = s.realm.hold[k].lord; L.op = clamp(L.op - 4, 0, 100); }
      favour(s, -2);
      const prisoner=s.court.prisoners.find(x=>x.id===a.pid);
      const outcome=_judge(s, a.pid, "execute");
      if(outcome) BL.recordHeadFate(s,prisoner,"execute");
      return `${outcome} You denied the old law. ${gain(s, { renown: -4 })}.${big ? " Your lords wonder if they'd be refused too." : ""}`; } }
  ] });
/* v3.3.5 (Renzio: "I want trial by combat more often when I judge someone, a lord's son or a bandit, but not too often").
   Before: only a prisoner sent to the block could ask (70% a lord or chief, 40% others), and nothing ever put a bandit chief
   in your cells. Now: you sometimes take a bandit or raider chief alive when you break them, a few harsh sentences at a
   hearing can be answered with the old words, and no one asks again within a year and a half of the last demand. */
const TBC_GAP = 6;   // seasons between demands
BL.tbcReady = s => !s.tbc && !(s.tbcLast != null && s.turn - s.tbcLast < TBC_GAP);
// hearings where the accused may call it: the event, the harsh sentence, who is accused, and how likely
C.TBC_HEARINGS = {
  noble_crime: { pick: "Try him like anyone", who: () => "the lord's son", kind: "lord", p: 0.5 },
  king_assassin: { pick: "Hang him at the gate", who: () => "the would-be assassin", kind: "boss", p: 0.3 },
  front_deserters: { pick: "Hang them", who: () => "the deserters' sergeant", kind: "boss", p: 0.2 }
};
function sentence(s, a, h) {   // the sentence the trial interrupted, carried out
  const e = E.find(x => x.id === a.ev); if (!e) return "";
  s.evArg = a.arg || [];
  const ch = (typeof e.choices === "function" ? e.choices(s, h) : e.choices).find(c => c.t === a.pick);
  try { return ch && ch.go ? ch.go(s, h) || "" : ""; } catch (er) { return ""; }
}
const _choose = BL.choose;
BL.choose = function (s, i) {
  const p = s.pending, HR = p && p.type === "event" && p.result == null && C.TBC_HEARINGS[p.id];
  // Event choices are indexed. An absent Pillar must never shift a tap onto a paid hire.
  if (p?.id==="tbc_champ" && p.result==null && s.tbc) {
    const roster=BL.trialChamps(s).map(c=>[c.key,c.cost||0,c.rank]);
    if (JSON.stringify(p.data?.roster)!==JSON.stringify(roster)) {
      X.pop(s); openChampions(s);
      s.pending.text="Review your champions before choosing. "+s.pending.text;
      return;
    }
  }
  if (HR && BL.tbcReady(s)) {
    const c = (p.choices || [])[i];
    if (c && c.t === HR.pick && c.ok !== false && chance(s, HR.p)) {
      s.tbcLast = s.turn; X.pop(s);
      s.tbcAsk = { ev: p.id, arg: p.arg, pick: HR.pick, pname: HR.who(s), pkind: HR.kind };
      X.openEvent(s, "tbc_demand"); return;
    }
  }
  return _choose(s, i);
};
// taking a chief alive: a broken band of outlaws or raiders on your land
BL.takeChief = function (s, why) {
  if (!BL.addPrisoner || !s.court || !chance(s, 0.35)) return "";
  const nm = BL.unlike(s, `${pick(s, C.NAMES.m)} ${pick(s, C.NAMES.by)}`, "m");   // never the name of somebody you know
  BL.addPrisoner(s, { name: nm, sex: "m", kind: "boss", house: null, val: Math.round(15 + 10 * s.title) });
  return ` Their chief, ${nm}, is taken alive and waits in your cells for judgement.`;
};
const _tr = X.CHAIN.trouble;
if (_tr) X.CHAIN.trouble = function (s, res, b) {
  const r = b.war && b.war.id && s.realm && s.realm.hold[b.war.id], kind = r && r.trouble && r.trouble.kind;
  _tr(s, res, b);
  if (res === "won" && ["bandits", "raiders", "greyband"].includes(kind)) { const t = BL.takeChief(s); if (t) say(s, t.trim()); }
};
// you can call it yourself when you're accused of the art
function addSelfTrial(id, label) {
  const e = E.find(x => x.id === id); if (!e) return;
  const ch = e.choices, i = ch.findIndex(c => /trial by combat/i.test(c.t));
  const mine = { t: label, hint: "Name a champion or fight yourself. No magic in the circle.", show: s => !s.tbc, go(s, h) { X.pop(s); BL.callTrial(s, { kind: "magic", stakes: "yield", heavy: id === "trial" }); return ""; } };
  if (i >= 0) ch[i] = mine; else ch.splice(ch.length - 1, 0, mine);
}
addSelfTrial("accused", "Demand trial by combat");
addSelfTrial("trial", "Demand trial by combat");

/* ================= the people's favour, and your men's love or fear ================= */
C.HABITS = {
  table: { name: "At meals", opts: { eat: { name: "Eat with them", bond: 1.5, desc: "They know your face. Love grows." }, some: { name: "Now and then", bond: 0 }, apart: { name: "Keep apart", bond: -1.2, desc: "Distance breeds fear." } } },
  spoils: { name: "Spoils", opts: { share: { name: "Share them", bond: 1.2, desc: "Costs about a tenth of your wages each season." }, fair: { name: "Fair shares", bond: 0 }, keep: { name: "Keep them", bond: -0.9, desc: "A little more gold. The men notice." } } },
  disc: { name: "Deserters", opts: { mercy: { name: "Mercy", bond: 0.8, desert: 1.15, desc: "Loved, but more men slip away." }, flog: { name: "The lash", bond: 0, desert: 1 }, hang: { name: "Hang them", bond: -1.5, desert: 0.8, desc: "Fear keeps the rest in line." } } }
};
const P = s => { if (!s.pop || typeof s.pop !== "object") s.pop = { fav: 50, bond: 0, table: "some", spoils: "fair", disc: "flog", ls: s.suspicion || 0 }; return s.pop; };
BL.pop = P;
function favour(s, n) { const p = P(s); p.fav = clamp(p.fav + n, 0, 100); }
BL.favour = favour;
BL.favourTier = f => f >= 80 ? "beloved" : f >= 62 ? "well liked" : f >= 40 ? "tolerated" : f >= 22 ? "resented" : "hated";
BL.bondTier = b => b >= 60 ? "loved" : b >= 25 ? "liked" : b > -25 ? "respected" : b > -60 ? "feared" : "dreaded";
// love and fear as effects: at the middle you get a quarter of each
BL.loveEff = s => { const b = P(s).bond; return b >= 0 ? 0.25 + 0.75 * b / 100 : 0.25 * (1 + b / 100); };
BL.fearEff = s => { const b = P(s).bond; return b <= 0 ? 0.25 + 0.75 * -b / 100 : 0.25 * (1 - b / 100); };
BL.moraleBonus = s => Math.round(22 * BL.loveEff(s));
BL.desertMult = s => (1 - 0.55 * BL.fearEff(s) - 0.4 * BL.loveEff(s)) * (C.HABITS.disc.opts[P(s).disc] || {}).desert;
BL.turnMult = s => 1 - 0.6 * BL.fearEff(s);
BL.setHabit = function (s, k, v) { if (!C.HABITS[k] || !C.HABITS[k].opts[v]) return ""; P(s)[k] = v; return `${C.HABITS[k].name}: ${C.HABITS[k].opts[v].name.toLowerCase()}.`; };
const favMod = s => (P(s).fav - 50) / 50;
BL.rentFactor("favour", "The people's favour", s => s.title >= 4 ? 1 + 0.08 * favMod(s) : 1);
const _om = BL.outlawMult;
BL.outlawMult = s => (_om ? _om(s) : 1) * (s.title >= 4 ? 1 - 0.35 * favMod(s) : 1);
const night = s => { const N = s.night; return N && N.unlocked && N.legend >= 35 ? (N.creed >= 30 ? 1 : N.creed <= -30 ? -1 : 0) : 0; };
function popSeason(s) {
  const p = P(s), U = BL.used(s), R = s.realm;
  // your men
  if (BL.men(s) > 0) {
    let d = 0; for (const k in C.HABITS) d += C.HABITS[k].opts[p[k]].bond || 0;
    if (night(s) < 0) d -= 1.5;
    p.bond = clamp(p.bond * 0.955 + d, -100, 100);   // all three loving habits settle near +78
    const w = Math.round(X.wagesDue(s));
    if (p.spoils === "share" && w > 0) { const c = Math.min(s.gold, Math.round(w * 0.1)); s.gold -= c; }
    if (p.spoils === "keep" && w > 0) s.gold += Math.round(w * 0.04);
    if (Math.abs(p.bond) >= 60) for (const c of s.companies) if (c.captain) c.captain.bond = clamp((c.captain.bond || 0) + (p.bond > 0 ? 0.5 : -0.5), 0, 100);
  }
  // the people
  if (s.title >= 4 && R) {
    let d = (50 - p.fav) * 0.04;
    d += { low: 1.2, normal: 0, high: -1.2, crushing: -3 }[R.laws && R.laws.tax] || 0;
    d += { merciful: 0.5, fair: 0, harsh: -0.5 }[R.laws && R.laws.justice] || 0;
    if (BL.did(s, "feast")) d += 5; if (BL.did(s, "tourney")) d += 6; if (BL.did(s, "hunt_guest")) d += 1; if (BL.did(s, "hold_court")) d += 2;
    d -= 0.6 * BL.troubles(s).length;
    d -= 2 * BL.direct(s).reduce((a, id) => a + (R.hold[id].scar || 0), 0);
    const W = s.court && s.court.watch; if (W && BL.watchOn && BL.watchOn(s)) d += W.crime >= 55 ? -1 : W.crime < 20 ? 0.5 : 0;
    d += night(s) * 1;
    if (BL.men(s) > 0) d += BL.loveEff(s) > 0.6 ? 0.6 : BL.fearEff(s) > 0.6 ? -0.6 : 0;   // word of how you treat your men gets out
    p.fav = clamp(p.fav + d, 0, 100);
    // the hated get riots; rumours of your art are believed faster
    if (p.fav < 22 && chance(s, 0.15)) { const ids = BL.direct(s).filter(id => !R.hold[id].trouble); if (ids.length) { const id = pick(s, ids); BL.startTrouble(s, id, "bandits"); say(s, "The people are rioting. Some of them have taken to the roads."); } }
    const rise = s.suspicion - p.ls;
    if (rise > 0 && s.origin) { const k = p.fav < 35 ? 0.3 : p.fav > 70 ? -0.25 : 0; if (k) s.suspicion = clamp(s.suspicion + rise * k, 0, 100); }
  }
  p.ls = s.suspicion;
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); popSeason(s); };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); P(s); };

BL._evmap = null;   // rebuild the event map with the trials
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
