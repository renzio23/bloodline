/* Bloodline v1.8.4 (Renzio's calls, 15 Dec 2026):
   - Mastery: every rank you hold above a power's own makes it about 15% stronger and 10% cheaper (necromancy, the Mind, Fire).
     The Unburied fight 4% harder per necromancy rank and cost 5% less to summon. Feeling the Mind gets much harder with rank.
   - The Mind is only recognised by those who know what it is (the Church, witches, the old blood, anyone who knows your secret).
   - Sieges: their stores are hidden until you learn them; the defenders wear down (fresh, hungry, desperate) and sickness comes
     to long sieges; every stronghold has one trait; terms of surrender both ways, and your name for keeping them.
   - Request an audience: turning a lord quietly, with the Mind's help, and a refusal that stays quiet unless he's loyal.
   - The King's peace: a strong King steps into wars against the houses of the realm; as King, the houses bring their quarrels to you.
   Loaded after fealty.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, gain, say, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLSG = 1;
const ev = o => { o.manual = 1; E.push(o); };
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : id;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const news = (s, t) => BL.news && BL.news(s, t);

/* ================= mastery ================= */
const artR = (s, art) => art === "necro" ? (s.origin ? BL.artRank(s) : -1) : art === "mind" ? BL.mindRank(s) : BL.fireRank ? BL.fireRank(s) : -1;
BL.mast = (s, art, pr) => Math.max(0, artR(s, art) - pr);
BL.mPow = (s, art, pr) => 1 + 0.15 * BL.mast(s, art, pr);
BL.mCost = (s, art, pr, base) => Math.max(1, Math.round(base * (1 - 0.1 * BL.mast(s, art, pr))));
// the Unburied grow with your necromancy: 4% harder per rank, 5% cheaper to call
const necroR = s => s.origin ? Math.max(0, BL.artRank(s)) : 0;
const _hp = BL.hollowPower; BL.hollowPower = s => _hp(s) * (1 + 0.04 * necroR(s));
const _sp = BL.summonPower; BL.summonPower = (s, sel) => _sp(s, sel) * (1 + 0.04 * necroR(s));
const _sc = BL.summonCost; BL.summonCost = (s, sel, where) => { const c = _sc(s, sel, where); return c > 0 ? Math.max(1, Math.round(c * (1 - 0.05 * necroR(s)))) : c; };
// feeling the Mind gets much harder as you rise (6 points a rank, was 2.5)
BL.mindChance = (s, will) => clamp((will * 1.6 - Math.max(0, BL.mindRank(s)) * 6 - s.hero.stats.will * 0.3) / 40, 0.03, 0.6);
// who can name what they felt: the Church, witches, the old blood, anyone who already knows your secret
BL.mindKnows = function (s, o, k) {
  if (!o) return false;
  if (o.knows) return true;
  const T = (o.traits || []).concat(o.flaw ? [o.flaw] : []);
  if (T.some(t => /pious|zeal|dark|witch/.test(t))) return true;
  if (o.edu === "faith") return true;
  if ((o.house === "Vael" || o.domFrom === "vael") && k !== "sp") return true;   // the old blood of Duskmere
  return false;
};

/* ================= stronghold traits ================= */
C.KEEP_TRAITS = {
  cliff: { name: "Cliff fort", desc: "Built on rock: storming it costs half again. Starving it works as anywhere." },
  sea: { name: "Sea gate", desc: "Boats slip in at night: their food runs out half as fast. You have no ships to stop them." },
  river: { name: "River crossing", desc: "Fat river land: your foragers lose half as many men here." },
  fever: { name: "Fever marsh", desc: "Bad water: sickness comes to both camps sooner, and foraging costs more men." },
  tunnels: { name: "Old tunnels", desc: "Old ways under the walls: your dead get in far more easily, and there's a hidden gate to find." },
  wells: { name: "Deep wells", desc: "Wells and cellars: a season more of food." },
  crowded: { name: "Crowded walls", desc: "Too many mouths behind the walls: food runs out a quarter faster, and spirits fall sooner." }
};
BL.keepTrait = id => { const H = HD(id); if (!H) return null; const t = H.terrain;
  return t === "hills" || t === "pass" ? "cliff" : t === "coast" ? "sea" : t === "ford" ? "river" : t === "marsh" ? "fever" : t === "forest" ? "tunnels" : H.kind === "town" || H.kind === "city" ? "crowded" : "wells"; };
const hash = id => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
BL.hasGate = id => BL.keepTrait(id) === "tunnels" || hash(id) % 4 === 0;
const _hb = BL.holdoutBonus; BL.holdoutBonus = (s, id) => (_hb ? _hb(s, id) : 0) + (BL.keepTrait(id) === "wells" ? 1 : 0);

/* ================= the siege: what you know, their spirit, sickness ================= */
function SI(s) {
  const S2 = s.siege; if (!S2) return null;
  if (S2.mor == null) S2.mor = clamp(60 + BL.wallsOf(s, S2.target) * 4 + (HD(S2.target).seat ? 8 : 0) - (s.realm.hold[S2.target].fled ? 20 : 0) - (BL.fearAt ? BL.fearAt(s) : 0), 20, 90);
  if (!S2.kn) { S2.kn = {}; S2.gar0 = S2.gar0 || S2.gar; const f = Math.max(1, Math.round(S2.food)); S2.est = [Math.max(1, f - 1), f + 1]; S2.eaten = 0; }
  return S2;
}
// What each past season took from their stores, at that season's rate. Sieges begun before v5.1.1 assume today's.
const eaten = (s, S2) => S2.eaten != null ? S2.eaten : S2.seasons * BL.siegeDrain(s, S2);
BL.siegeTake = function (s, S2, n) { S2.eaten = eaten(s, S2) + n; S2.food -= n; };
BL.siegeEat = function (s, S2) { BL.siegeTake(s, S2, BL.siegeDrain(s, S2) + (S2.burned || 0)); S2.burned = 0; };
// Food left for forecasts, lowest and highest. A granary your own people burned is already gone.
const stores = (s, S2, known) => (known ? [S2.food] : [Math.max(0.5, S2.est[0] - eaten(s, S2)), Math.max(1, S2.est[1] - eaten(s, S2))]).map(f => f - (S2.burned || 0));
const seasonsLeft = (s, S2, known) => stores(s, S2, known).map(f => Math.max(1, Math.ceil(f / BL.siegeDrain(s, S2) - 1e-9)));
BL.siegeInfo = function (s) {
  const S2 = SI(s); if (!S2) return null;
  const id = S2.target, I = s.intr, h = s.realm.hold[id].liege;
  const spy = !!(I && ((I.scouted[id] || 0) > s.turn || (h && I.net && I.net[h])));
  const food = spy || !!S2.kn.food, mor = spy || !!S2.kn.mor, gate = BL.hasGate(id) && !!S2.kn.gate;
  const [lo, hi] = seasonsLeft(s, S2, food);
  const tier = S2.mor >= 55 ? "Fresh" : S2.mor >= 30 ? "Hungry" : "Desperate";
  return { id, food, mor, gate, spy, foodTxt: food ? `${lo} season${lo === 1 ? "" : "s"}` : `unknown (${lo}–${hi} seasons?)`, tier: mor ? tier : "Unknown", trait: BL.keepTrait(id), sick: !!S2.sick };
};
const tr = (s, id) => C.KEEP_TRAITS[BL.keepTrait(id)] ? BL.keepTrait(id) : null;
BL.siegeDrain = (s, S2) => (tr(s, S2.target) === "sea" ? 0.5 : tr(s, S2.target) === "crowded" ? 1.25 : 1);
BL.forageMult = (s, id) => tr(s, id) === "river" ? 0.5 : tr(s, id) === "fever" ? 1.5 : 1;
BL.nightMult = (s, id) => tr(s, id) === "tunnels" ? 1.5 : 1;
BL.stormMult = (s, id) => { const S2 = SI(s); return (tr(s, id) === "cliff" ? 1.5 : 1) * (S2 ? 0.8 + S2.mor / 250 : 1) * (S2 && S2.kn.gate && BL.hasGate(id) ? 0.75 : 1); };
/* v1.8.29 (Renzio): the odds of storming the walls. The same strengths the storm uses (your companies at the siege, you,
   your banners; their garrison times the walls, the stronghold, their spirit and a known gate), on the contract board's curve.
   Calibrated against the real storm (tools/oddsim.js): within about 4 points with sensible play; your choices still move it. */
BL.stormOdds = function (s) {
  const S2 = SI(s); if (!S2) return null; const id = S2.target, D = BL.defenders(s, id);
  const away = BL.awayCompanies ? BL.awayCompanies(s) : [];
  const q = D.q * C.WALLS[BL.wallsOf(s, id)].storm * BL.stormMult(s, id);
  const mine = s.companies.filter(c => c.men > 0 && !away.includes(c.id)).reduce((a, c) => a + c.men * C.UNITS[c.type].power * C.GEAR[c.gear].mult * C.VETERANCY[BL.vet(c)].mult * (BL.knackMult ? BL.knackMult(c, ["walls"]) * BL.stdMult(c) : 1), 0)
    + BL.heroWorth(s) + S2.levies.reduce((a, u) => a + u.men * 0.85 * (u.q || 1), 0);
  const theirs = Math.max(1, S2.gar * 0.95 * q), ratio = mine / theirs;
  const win = clamp(Math.round(100 / (1 + Math.pow(ratio * 1.147, -2.65))), 1, 99);   // fitted to the real storm (tools/oddsim.js; v5.3.0: refitted, it was 4 to 8 points too low)
  return { win, ratio, diff: BL.oddsLabel(win), mine: Math.round(mine), theirs: Math.round(theirs) };
};
/* v1.8.29: how long until they give in. Their stores run down by the drain each season (sea gate half, crowded walls more);
   their spirit falls each season (faster when food is short, when sick, on crowded walls) and below 30 they start asking for terms.
   Unknown stores give a range. */
BL.siegeOutlook = function (s) {
  const S2 = SI(s); if (!S2) return null; const I = BL.siegeInfo(s), dr = BL.siegeDrain(s, S2), T = tr(s, S2.target);
  const foods = stores(s, S2, I.food), starve = seasonsLeft(s, S2, I.food);
  const termsAt = f0 => { let m = S2.mor, f = f0; for (let n = 1; n <= 40; n++) { f -= dr; if (f <= 0) return null; m -= 6 + (f <= 1 ? 10 : f <= 2 ? 5 : 0) + (S2.sick ? 5 : 0) + (T === "crowded" ? 3 : 0) + (BL.srcMorLoss ? BL.srcMorLoss(s, S2) : 0); if (m < 30) return n; } return null; };
  const terms = S2.termsAsked ? 0 : termsAt(foods[foods.length - 1]);
  return { starve: starve[0] === starve[starve.length - 1] ? [starve[0]] : starve, known: I.food, terms: I.mor ? terms : null, asked: !!S2.termsAsked };
};
BL.onSiegeSeason = function (s) {
  const S2 = SI(s); if (!S2) return false; const id = S2.target, T = tr(s, id);
  S2.mor = Math.max(0, S2.mor - (6 + (S2.food <= 1 ? 10 : S2.food <= 2 ? 5 : 0) + (S2.sick ? 5 : 0) + (T === "crowded" ? 3 : 0)));
  if (S2.seasons >= 3 && !S2.kn.food) { S2.kn.food = 1; say(s, `Deserters slip out of ${hm(id)} at night. They say the stores are ${S2.food <= 2 ? "nearly gone" : "lower than anyone admits"}.`); }
  if (S2.seasons >= 2 && !S2.sick && chance(s, T === "fever" ? 0.3 : 0.15)) {
    S2.sick = 1; S2.gar = Math.round(S2.gar * 0.92); S2.mor = Math.max(0, S2.mor - 5);
    for (const u of S2.levies) u.men = Math.floor(u.men * 0.96); for (const c of s.companies) c.men = Math.floor(c.men * 0.97); s.companies = s.companies.filter(c => c.men > 0);
    say(s, `Sickness in both camps at ${hm(id)}: the bloody flux. Men die on both sides of the walls.`);
  }
  if (S2.mor < 30 && !S2.termsAsked && chance(s, 0.4) && !s.queue.some(q => /^sg_terms/.test(q))) { S2.termsAsked = 1; s.queue.push("sg_terms"); }
  else if (S2.mor < 45 && chance(s, 0.12)) {
    const lost = Math.round(BL.men(s) * 0.02); for (const c of s.companies) c.men = Math.max(1, Math.round(c.men * 0.98)); S2.gar = Math.round(S2.gar * 0.94); S2.kn.food = 1; S2.kn.mor = 1;
    say(s, `The garrison of ${hm(id)} sallied out at dawn and hit your camp. They lost more than you did (about ${fmt(lost)} of yours), and the prisoners talked: you know their stores and their spirit now.`);
  }
  return false;
};
// who survives decides what the holding keeps
BL.onFallLevy = function (s, id, how, S2) {
  const r = s.realm.hold[id]; if (!r) return;
  if (how === "storm") r.levy = Math.max(0, Math.round(r.levy - Math.max(0, (S2.gar0 || S2.gar) - S2.gar)));
  else if (how === "night") r.levy = Math.max(0, Math.round(r.levy - (S2.gar || 0)));
  else if (how === "starved") r.levy = Math.round(r.levy * 0.8);
  // terms: everyone walks out alive
};
// the Mind at a parley before the walls: Read thoughts shows their spirit, Memories their stores and any hidden gate
BL.siegeMind = function (s, power) {
  const S2 = SI(s); if (!S2) return "No siege.";
  if (BL.mindRank(s) < power) return `Needs the Mind at ${C.RANKS[power]}.`;
  const cost = BL.mindCost(s, power); if (s.hero.mana < cost) return `Needs ${cost} mana.`;
  if (S2.mindT === s.turn) return "One parley a season.";
  s.hero.mana -= cost; S2.mindT = s.turn; if (BL.addMind) BL.addMind(s, 6 + power * 6);
  const id = S2.target, who = BL.lordName(s, id);
  let t = "";
  if (power === 0) { S2.kn.mor = 1; t = `Under a flag of truce, ${who} tells you they'll hold forever. Under the words: ${S2.mor >= 55 ? "he believes it" : S2.mor >= 30 ? "he's counting the sacks every night" : "he's praying you'll offer terms"}.`; }
  else { S2.kn.food = 1; S2.kn.mor = 1; if (BL.hasGate(id)) S2.kn.gate = 1; t = `You walk through ${who}'s memories of the cellars: about ${Math.max(0, Math.round(S2.food))} season${Math.round(S2.food) === 1 ? "" : "s"} of food left.${BL.hasGate(id) ? " And something better: a postern gate behind the old well, that he thinks nobody knows. Storming will cost far less." : ""}`; }
  const r = s.realm.hold[id];
  if (chance(s, BL.mindChance(s, 10))) t += BL.mindKnows(s, r.lord, "lord") ? ` ${who} felt you, and knew what it was. ${gain(s, { suspicion: 6 })}.` : ` ${who} felt uneasy at the parley, and couldn't say why.`;
  return t;
};

// what the siege actions say when you don't know their stores
const _sa = BL.siegeActions;
BL.siegeActions = function (s) {
  const A = _sa(s), I = BL.siegeInfo(s); if (!I) return A;
  const st = A.find(a => a.id === "siege_starve");
  const sm = A.find(a => a.id === "siege_storm"); if (sm) sm.desc += `${I.mor ? ` They look ${I.tier.toLowerCase()}.` : ""}${I.gate ? " You know a hidden gate." : ""}`;
  // v1.8.29 (Renzio): the odds, on the storm and on waiting them out
  const O = BL.stormOdds(s), W = BL.siegeOutlook(s);
  if (sm && O) { sm.odds = O; sm.desc += ` Your odds: ${O.diff}, about ${O.win}% (your choices in the fight move it).`; }
  if (st && W) { st.outlook = W; st.desc = `${BL.outlookText(W)} Your ${s.siege.supply === "haul" ? "wagons feed" : "foragers feed"} the camp.`; }
  return A;
};
BL.outlookText = W => {
  const n = W.starve, sv = n.length > 1 ? `${n[0]}-${n[1]} seasons` : `${n[0]} season${n[0] === 1 ? "" : "s"}`;
  return `Starved out in about ${sv}${W.known ? "" : " (a guess: you don't know their stores)"}.${W.asked ? " They've already asked for terms once." : W.terms != null ? ` They may ask for terms from about ${W.terms === 1 ? "next season" : `${W.terms} seasons from now`}.` : ""}`;
};
/* ================= terms of surrender ================= */
const NAME = s => { s.terms = s.terms || { kept: 0, broke: 0 }; return s.terms; };
BL.termsName = s => { const N = NAME(s); return N.broke >= 2 ? "Oathbreaker" : N.broke === 1 ? "Doubted" : N.kept >= 3 ? "Known to keep your word" : "Unknown"; };
BL.termsOdds = function (s, kind) {
  const S2 = SI(s); if (!S2) return 0; const id = S2.target, r = s.realm.hold[id], L = r.lord, N = NAME(s);
  const mine = BL.men(s) + S2.levies.reduce((a, u) => a + u.men, 0), ratio = mine / Math.max(20, S2.gar);
  let p = (60 - S2.mor) / 70 + clamp((ratio - 3) / 20, -0.1, 0.25) + (S2.food <= 1 ? 0.2 : S2.food <= 2 ? 0.08 : 0) + Math.min(0.15, N.kept * 0.04) - N.broke * 0.12;
  p += kind === "generous" ? 0.12 : kind === "yield" ? -0.2 : 0;
  if (L) p += (L.traits.includes("coward") ? 0.1 : 0) - (L.traits.includes("proud") ? 0.1 : 0) - (L.traits.includes("glory") ? 0.08 : 0);
  if (HD(id).seat) p -= 0.1;
  if(kind==="yield"&&ratio>=6&&S2.mor<30&&BL.siegeInfo(s).mor)p=Math.max(p,0.85);
  return clamp(p, 0.02, 0.92);
};
BL.termsText = (s, kind) => { const S2 = s.siege, id = S2.target, seat = HD(id).seat && !s.realm.hold[id].lord;
  return kind === "generous" ? (seat ? "The head of the house swears to you and the whole house kneels; no one is harmed." : `${BL.lordName(s, id)} keeps ${hm(id)}, sworn to you; the garrison keeps its arms.`)
    : kind === "hard" ? (seat ? `${BL.lordName(s, id)} yields the seat and comes into your keeping, unharmed; the rest of the house is free to fight on.` : `${BL.lordName(s, id)} walks out free with ${his(s.realm.hold[id].lord || { sex: "m" })} household; ${hm(id)} and its men are yours.`) : "They open the gates and trust to your mercy. You promise nothing."; };
BL.offerTerms = function (s, kind) {
  const S2 = SI(s); if (!S2) return "No siege.";
  if (S2.termT === s.turn) return "You've sent heralds this season already.";
  S2.termT = s.turn; const p = BL.termsOdds(s, kind), id = S2.target;
  if (!chance(s, p)) { S2.mor = Math.min(100, S2.mor + 3); return `Your herald comes back from the gates of ${hm(id)} with their answer: no. (${Math.round(p * 100)}% it was.)`; }
  return surrender(s, kind, "you");
};
function surrender(s, kind, by) {
  const S2 = s.siege, id = S2.target, txt = BL.termsText(s, kind);
  s.pendingTerms = { id, kind }; chron(s, `${hm(id)} surrendered on ${kind === "yield" ? "no" : kind} terms.`, true);
  BL.siegeFall(s, id, "terms");
  return `The gates of ${hm(id)} open${by === "them" ? " on the terms their own herald brought" : ""}. ${txt}${kind === "yield" ? "" : " Choose what happens next, and remember what you promised."}`;
}
// which choices keep the word you gave
const keeps = (kind, c) => kind === "yield" ? true : kind === "generous" ? (c === "oath" || c === "kneel") : (c === "hold" || c === "oath" || c === "kneel");
const keepsS = (s, T, c) => keeps(T.kind, c) || (T.kind === "generous" && c === "hold" && BL.oathNature && BL.oathNature(s, T.id) === "refuse");   // v3.0.3: he wouldn't kneel; letting him walk keeps your word
BL.promiseText = function(s,choice) {
  const T=s.pendingTerms;
  if(!T || s.pending?.id!==T.id || T.kind==="yield") return "";
  return keepsS(s,T,choice) ? "Keeps your word (+2 renown). " : "Breaks your word (+8 infamy, −5 opinion with sworn lords). ";
};
const _fc = BL.fallChoices;
BL.fallChoices = function (s) {
  const out = _fc(s), T = s.pendingTerms, p = s.pending; if (!T || !p || p.id !== T.id || T.kind === "yield") return out;
  for (const o of out) o.desc = BL.promiseText(s,o.id) + o.desc;
  return out.sort((a, b) => keepsS(s, T, b.id) - keepsS(s, T, a.id));
};
const _fch = BL.fallChoose;
BL.fallChoose = function (s, choice) {
  const T = s.pendingTerms, p = s.pending, id = p && p.id;
  const r = T && id === T.id && s.realm.hold[id];
  // Taking direct control removes the refusing lord. Resolve the promise first.
  const honoured = r && keepsS(s, T, choice);
  _fch(s, choice);
  if (!T || id !== T.id) return; s.pendingTerms = null;
  const N = NAME(s);
  if (T.kind !== "yield" && !honoured) {
    N.broke++; s.infamy += 8; for (const x of BL.sworn(s)) s.realm.hold[x].lord.op = clamp(s.realm.hold[x].lord.op - 5, 0, 100);
    say(s, `You broke the terms you gave at ${hm(id)}. Every castle in Thalmere will hear of it, and the next one will fight to the last man. +8 infamy.`); chron(s, `Broke the terms given at ${hm(id)}.`, true);
  } else if (T.kind !== "yield") {
    N.kept++; s.renown += 2; if (r && r.lord && r.liege === "you") r.lord.op = clamp(r.lord.op + (T.kind === "generous" ? 20 : 8), 0, 100);
    say(s, `You kept your word at ${hm(id)}. +2 renown. People notice that kind of thing.`);
  }
};

/* ================= request an audience (turning a lord quietly) ================= */
const readFresh = (s, L) => L && L.read != null && s.turn - L.read <= 4;
BL.reportRisk = function (s, id) {
  const r = s.realm.hold[id], L = r.lord, lean = s.realm.lean && s.realm.lean[id] && s.realm.lean[id] !== r.liege;
  return clamp(0.15 + ((L.opL != null ? L.opL : 50) - 40) / 60 + (L.traits.includes("loyal") ? 0.3 : 0) + (L.traits.includes("honest") ? 0.1 : 0) - (lean ? 0.25 : 0) - (L.traits.includes("greedy") ? 0.1 : 0) - (L.op - 40) / 200, 0.05, 0.95);
};
const _tc = BL.turnChance;
BL.turnChance = function (s, id, how, mind) {
  const r = s.realm.hold[id], L = r.lord; if (!L) return 0;
  const lean = s.realm.lean && s.realm.lean[id] && s.realm.lean[id] !== r.liege;
  let p;
  if (how === "promise") p = clamp(((L.opL != null ? 60 - L.opL : 0)) / 140 + s.hero.stats.presence * 0.01 + Math.min(0.1, s.renown / 3000) + (L.traits.includes("ambitious") ? 0.12 : 0) - (L.traits.includes("loyal") ? 0.3 : 0), 0.03, 0.8);
  else p = _tc(s, id, how);
  if (!p && how === "threat") return 0;
  p += (L.op - 30) / 200 + (lean ? 0.12 : 0);
  if (mind) p += 0.2 * BL.mPow(s, "mind", 2);
  return clamp(p, 0.02, 0.92);
};
BL.audienceInfo = function (s, id, how, mind) {
  const r = s.realm.hold[id], L = r.lord, p = BL.turnChance(s, id, how, mind), exact = readFresh(s, L);
  return { p, exact, lo: exact ? p : clamp(p - 0.15, 0, 1), hi: exact ? p : clamp(p + 0.15, 0, 1), risk: exact ? BL.reportRisk(s, id) : null, lean: L.leanSeen && C.HOUSES[L.leanSeen] ? L.leanSeen : null };
};
X.ACT.scheme = function (s, o) {
  const id = o.id, r = s.realm.hold[id]; if (!r || !r.lord) return;
  const L = r.lord, h = r.liege, how = o.how || "promise", R = s.realm;
  if (!R.houses[h]) { say(s, `${L.name} is no longer sworn to a great house you can turn ${L.sex === "f" ? "her" : "him"} from.`); return; }
  const them = t => BL.asThem(L, t);   // v7.10.0
  let pre = "", mind = 0;
  if (o.mind && BL.mindRank(s) >= 2 && s.hero.mana >= BL.mindCost(s, 2)) { s.hero.mana -= BL.mindCost(s, 2); mind = 1; if (BL.addMind) BL.addMind(s, 12); pre = them("Halfway through the cup of wine, you lean on his thoughts. "); }
  if (how === "bribe") { const cost = BL.bribeCost(s, id); if (s.gold < cost) { say(s, "You couldn't afford what you meant to offer."); return; } s.gold -= cost; }
  const p = BL.turnChance(s, id, how, mind);
  let t = `You ask ${L.name} for a private audience at ${hm(id)}. ${pre}`;
  if (mind && chance(s, BL.mindChance(s, 10))) t += them(BL.mindKnows(s, L, "lord") ? `He feels you there, and knows what it is. ${gain(s, { suspicion: 6 })}. ` : "He shivers once, and doesn't know why. ");
  if (chance(s, p)) {
    const op = how === "threat" ? 15 : how === "bribe" ? 35 : 50;
    if (how === "threat") s.infamy += 3;
    if (!BL.winOver(s, id, { op: how === "threat" ? 20 : how === "bribe" ? 50 : 62, k: how === "threat" ? "afraid" : "friend", how })) {   // v8.1.0: he has a lord, and it isn't you (friends.js)
      t += them(how === "threat" ? `He looks at your army for a long time. "What do you want me to do?" he says. He'll go on paying House ${HN(h)}. He'll do as you say, for as long as there's more of you.` : how === "bribe" ? `He counts the gold, and then he looks up. "I've a lord already," he says. "But I never had a friend who could count." You shake on it.` : `He hears you out. He can't kneel: he has a lord, and it isn't you. He gives you his hand instead, and holds on to it a bit longer than people do.`);
      BL.checkHighLord(s); say(s, t); return;
    }
    const H = R.houses[h]; if (H) H.op -= how === "threat" ? 25 : 15;
    chron(s, `${L.name} of ${hm(id)} swore to you, quietly.`, true); news(s, `${L.name} abandons House ${HN(h)}.`);
    t += them(how === "threat" ? `He looks at your army, and kneels. ${hm(id)} is yours, out of fear.` : how === "bribe" ? `He takes the gold, and your hand. ${hm(id)} is sworn to you now.` : `He hears you out, and in the end he kneels. ${hm(id)} and all its ${fmt(r.levy)} levies are yours, and he came of his own will.`);
    if (H && H.op < -20 && chance(s, 0.35)) t += " " + BL.declareWar(s, h, 0, { k: "lure" }).trim();
    BL.checkHighLord(s); say(s, t); return;
  }
  if (chance(s, BL.reportRisk(s, id))) {
    L.op = clamp(L.op - 15, 0, 100);
    t += `${L.sex === "f" ? "She" : "He"} refuses, and by the next moon House ${HN(h)} knows everything you said.${BL.courtFound(s, h, id, how === "threat" ? 18 : 12)}`;
    if (how === "threat" && chance(s, 0.4)) t += " " + BL.declareWar(s, h, 0, { k: "lure" }).trim();
  } else { L.op = clamp(L.op - 4, 0, 100); t += (L.sex === "f" ? "She" : "He") + " refuses, politely. Whatever was said stays between the two of you."; }
  say(s, t);
};

/* ================= the King's peace ================= */
BL.kingPower = function (s) {
  const K = s.crown; if (!K || K.vacant || K.succ || K.house === "you" || s.title >= 6 || !C.HOUSES[K.house]) return null;
  const str = BL.houseStrength(s, K.house), weak = (K.king && K.king.dies != null && K.king.dies - s.turn < 12) || (s.realm.houses[K.house] && s.realm.houses[K.house].war);
  return { h: K.house, name: K.king ? K.king.name : "The King", str, weak: !!weak };
};
BL.onDeclareWar = function (s, h) {
  const k = BL.kingPower(s); if (!k || k.weak || h === k.h) return;
  if (k.str < BL.yourStrength(s) * 0.5 || s.queue.some(q => /^kp_order/.test(q))) return;
  s.queue.push("kp_order:" + h);
};
BL.kpFine = s => Math.round(200 + Math.min(1500, (s.gold || 0) * 0.15));
ev({ id: "kp_order", valid: s => { const h = s.evArg && s.evArg[0]; return !!(BL.kingPower(s) && s.realm.houses[h] && s.realm.houses[h].war); }, title: "The King's peace",
  text: s => { const k = BL.kingPower(s), h = s.evArg[0]; return `A herald in ${HN(k.h)} colours rides into your camp. ${k.name} commands you to lay down your arms against House ${HN(h)}, who are his subjects as much as you are, or answer to the crown.`; },
  choices: s => { const h = s.evArg[0], k = BL.kingPower(s), fine = BL.kpFine(s); return [
    { t: "Obey the King", hint: "Peace with them for two years. The crown thinks better of you.", go(s2) { const W = s2.realm.houses[h]; BL.endWar(W); W.truce = s2.turn + 8; W.op = Math.max(W.op, -10); const C2 = s2.realm.houses[k.h]; if (C2) C2.op = clamp(C2.op + 10, -100, 100); s2.renown = Math.max(0, s2.renown - 2); return `You send the herald back with your obedience. House ${HN(h)} makes peace; the crown remembers it.`; } },
    { t: `Pay the crown's fine (${fmt(fine)} gold)`, hint: "Keep your war. The King is bought, not pleased.", req: s2 => s2.gold < fine ? "Not enough gold." : null, go(s2) { s2.gold -= fine; const C2 = s2.realm.houses[k.h]; if (C2) C2.op = clamp(C2.op - 5, -100, 100); return `${fmt(fine)} gold goes to Kingsreach, and the King looks the other way.`; } },
    { t: "Defy the King", hint: "The crown may name you a rebel and march.", go(s2) { const C2 = s2.realm.houses[k.h]; if (C2) C2.op = clamp(C2.op - 30, -100, 100); s2.infamy += 3; s2.kpDefied = s2.turn;
      if (chance(s2, clamp(k.str / Math.max(1, BL.yourStrength(s2)) * 0.25, 0.1, 0.6))) return `You tear the King's letter in front of the herald. ${k.name} names you a rebel.${BL.declareWar(s2, k.h, 0, { k: "traitor", who: k.name })}`;
      return `You send the herald back with nothing. The King is too busy, or too wise, to march. For now.`; } }]; } });
// the King ends wars between his houses; as King, they bring their quarrels to you
function kpSeason(s) {
  const R = s.realm; if (!R || !R.aiwars || !R.aiwars.length) return;
  const k = BL.kingPower(s);
  if (k && !k.weak) R.aiwars = R.aiwars.filter(w => { if (w[0] === k.h || w[1] === k.h || !chance(s, 0.15)) return true; news(s, `${k.name} commands House ${HN(w[0])} and House ${HN(w[1])} to lay down their arms. They obey.`); return false; });
  if ((s.title >= 6 || (s.crown && s.crown.house === "you")) && !s.queue.some(q => /^kp_petition/.test(q))) { const w = R.aiwars.find(x => C.HOUSES[x[0]] && C.HOUSES[x[1]]); if (w && chance(s, 0.2) && !(w[3] && w[3].heard) && !R.houses[w[0]].war && !R.houses[w[1]].war) { w[3] = Object.assign({}, w[3], { heard: 1 }); R.pleas = (R.pleas || 0) + 1; s.queue.push(`kp_petition:${w[0]}:${w[1]}`); } }
}
const _rs = BL.realmSeason; BL.realmSeason = function (s) { if (_rs) _rs(s); if (!s.dead) kpSeason(s); };
ev({ id: "kp_petition", valid: s => { const [a, b] = s.evArg || []; return !!(s.realm && s.realm.houses[a] && s.realm.houses[b] && !s.realm.houses[a].war && !s.realm.houses[b].war && s.realm.aiwars.some(w => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a))); }, title: "A quarrel before the throne",
  text: s => { const [a, b] = s.evArg; const w = s.realm.aiwars.find(w => w.includes(a) && w.includes(b)) || [], over = w[3] && w[3].t ? `, over ${w[3].t}` : "", n = (s.realm.pleas || 1) % 3; return n === 1 ? `House ${HN(a)} and House ${HN(b)} are at war${over}, and both have sent lords to your hall. Each says the other started it. Each wants the crown on its side.` : n === 2 ? `Two old men have been sitting at opposite ends of the bench outside your door since breakfast, not looking at each other. One's come from House ${HN(a)} and the other from House ${HN(b)}. They're at war${over}.\n\nThey've both brought maps. The maps don't agree about a river.` : `House ${HN(a)} has sent a lawyer about the war with House ${HN(b)}. House ${HN(b)} has sent a widow. It's${over ? over.slice(1) : " about a border"}, the lawyer says, and he has eleven points.\n\nThe widow waits until he's finished. "What he said," she says, "only the other way round. And it's my boy who's dead of it."`; },
  choices: s => { const [a, b] = s.evArg, R = s.realm, end = s2 => { s2.realm.aiwars = s2.realm.aiwars.filter(w => !((w[0] === a && w[1] === b) || (w[0] === b && w[1] === a))); };
    const strong = BL.yourStrength(s) > BL.houseStrength(s, a) + BL.houseStrength(s, b);
    const side = (x, y) => ({ t: `Judge for House ${HN(x)}`, hint: `House ${HN(y)} gives up a border holding to them.`, go(s2) { end(s2); const border = BL.houseHoldings(s2, y).filter(id => !HD(id).seat); if (border.length) { const id = pick(s2, border); s2.realm.hold[id].liege = x; news(s2, `By the crown's judgement, ${hm(id)} passes to House ${HN(x)}.`); } s2.realm.houses[x].op = clamp(s2.realm.houses[x].op + 12, -100, 100); s2.realm.houses[y].op = clamp(s2.realm.houses[y].op - 15, -100, 100); return `You judge for House ${HN(x)}. House ${HN(y)} bows, and hates it.`; } });
    return [
      { t: "Command peace", hint: strong ? "You're strong enough that both obey without grudge." : "Both obey, and both grumble.", go(s2) { end(s2); if (!strong) for (const x of [a, b]) s2.realm.houses[x].op = clamp(s2.realm.houses[x].op - 4, -100, 100); s2.renown += 3; news(s2, `The crown commands peace between House ${HN(a)} and House ${HN(b)}.`); return `You command peace. ${strong ? "Neither house dares grumble." : "Both obey, grumbling."} +3 renown.`; } },
      side(a, b), side(b, a),
      { t: "Let them fight it out", go(s2) { s2.renown = Math.max(0, s2.renown - 1); return "You send them both away. Let them bleed each other; the crown watches."; } }]; } });

/* ================= the defenders offer terms ================= */
ev({ id: "sg_terms", valid: s => !!(s.siege && s.siege.mor != null && s.siege.mor < 35), title: "A herald from the walls",
  text: s => `A herald comes out of ${hm(s.siege.target)} under a white cloth. They're ready to open the gates, on terms: ${BL.termsText(s, "generous")}`,
  choices: s => [
    { t: "Accept their terms", hint: "Everyone lives; the levies stay. Keep your word, and the next castle will trust you." + (s.realm.hold[s.siege.target].lord && BL.oathKnown(s, s.siege.target) ? " " + BL.oathWord(s, s.siege.target) : ""), go(s2) { return surrender(s2, "generous", "them"); } },
    { t: "Demand they yield without terms", hint: "They may refuse, and fight harder.", go(s2) { if (chance(s2, s2.siege.mor < 20 ? 0.55 : 0.25)) return surrender(s2, "yield", "them"); s2.siege.mor = Math.min(100, s2.siege.mor + 10); return "The herald goes back. The answer comes in arrows."; } },
    { t: "Refuse", go(s2) { s2.siege.mor = Math.min(100, s2.siege.mor + 5); return "You send the herald back. The siege goes on."; } }] });

/* ================= v3.0.3 (Renzio): oaths at the gates =================
   "Swear fealty to me, and I read his mind to see if he's lying." Oaths are sacred in Thalmere, so a false one is rare: about
   1 in 25, up to 1 in 6 for an ambitious, cruel man still loyal to his old house. "Proud lords can refuse to bend the knee,
   and I'll have to kill them or replace them": a proud lord often won't swear at all (half the time; more if loyal).
   Decided once per lord; the Mind at a parley (Read thoughts) sees it, and so does a network in his house. A false oath shows
   later: he goes back to his old house when he can (more likely while you're at war with it); a spymaster may catch him first. */
BL.oathNature = function (s, id) {
  const r = s.realm.hold[id], L = r && r.lord; if (!L) return null;
  if (!L.oathN) { const T = L.traits || [];
    const lie = clamp(0.04 + (T.includes("ambitious") ? 0.06 : 0) + (T.includes("cruel") ? 0.03 : 0) + (T.includes("loyal") ? 0.04 : 0) - (T.includes("honest") ? 0.03 : 0), 0.01, 0.17);
    const proud = T.includes("proud") ? 0.5 + (T.includes("loyal") ? 0.2 : 0) : 0;
    L.oathN = chance(s, proud) ? "refuse" : chance(s, lie) ? "lie" : "true"; }
  return L.oathN;
};
BL.oathKnown = function (s, id) { const r = s.realm.hold[id], L = r && r.lord; if (!L) return false;
  return !!(L.oathK || (s.intr && s.intr.net && r.liege !== "you" && s.intr.net[r.liege])); };
BL.oathWord = (s, id) => { const n = BL.oathNature(s, id); return n === "refuse" ? "He'd die before he knelt to you." : n === "lie" ? "If he swore to you, he'd be lying." : "If he swore to you, he'd mean it."; };
const _sm3 = BL.siegeMind;
BL.siegeMind = function (s, power) {
  const S2 = s.siege, before = S2 && S2.mindT, out = _sm3(s, power);
  if (S2 && s.siege === S2 && S2.mindT === s.turn && before !== s.turn) { const r = s.realm.hold[S2.target]; if (r && r.lord) { r.lord.oathK = 1; return out + " " + BL.oathWord(s, S2.target); } }
  return out;
};
const _fc3 = BL.fallChoices;
BL.fallChoices = function (s) {
  const out = _fc3(s), p = s.pending; if (!p || p.type !== "fall") return out;
  const r = s.realm.hold[p.id], L = r && r.lord; if (!L || !out.some(o => o.id === "oath")) return out;
  const n = BL.oathNature(s, p.id), who = L.sex === "f" ? "She" : "He";
  for (const o of out) if (o.id === "oath" || o.id === "oathblade") {
    if (n === "refuse") { o.no = 1; o.desc = `${who} won't kneel: too proud to swear to you. Hold it yourself, take ${L.sex === "f" ? "her" : "him"} prisoner, or the block.`; }
    else if (BL.oathKnown(s, p.id)) o.desc += n === "lie" ? ` ${who}'s lying: ${L.sex === "f" ? "she" : "he"}'ll go back to House ${C.HOUSES[p.from] ? C.HOUSES[p.from].name : "their old house"} when ${L.sex === "f" ? "she" : "he"} can.` : ` ${who} means it.`;
  }
  return out;
};
const _fch3 = BL.fallChoose;
BL.fallChoose = function (s, choice) {
  const p = s.pending, id = p && p.type === "fall" ? p.id : null, r = id && s.realm.hold[id], L = r && r.lord;
  if (L && (choice === "oath" || choice === "oathblade") && BL.oathNature(s, id) === "refuse") { say(s, `${L.name} won't kneel to you.`); choice = "hold"; }   // a greyed button; anything that still asks gets "hold it yourself"
  const lie = L && (choice === "oath" || choice === "oathblade") && BL.oathNature(s, id) === "lie", from = p && p.from;
  _fch3(s, choice);
  if (lie && r.lord === L && r.liege === "you" && from && C.HOUSES[from]) L.falseOath = { h: from, at: s.turn };
};
const _rs3 = BL.realmSeason;
BL.realmSeason = function (s) {
  _rs3(s); const R = s.realm; if (!R) return;
  for (const id of BL.sworn(s)) {
    const L = R.hold[id].lord, F = L && L.falseOath; if (!F) continue;
    if (!BL.houseHoldings(s, F.h).length) { delete L.falseOath; continue; }
    const spy = s.court && s.court.seats && s.court.seats.spymaster;
    if (spy && !L.falseK && chance(s, 0.07)) { L.falseK = 1; say(s, `Your spymaster brings you letters: ${L.name} of ${hm(id)} writes to House ${HN(F.h)} in secret. ${L.sex === "f" ? "Her" : "His"} oath was a lie. You have cause to unseat ${L.sex === "f" ? "her" : "him"}.`); }
    if (s.turn - F.at < 4 || !chance(s, R.houses[F.h] && R.houses[F.h].war ? 0.15 : 0.03)) continue;
    R.hold[id].liege = F.h; L.op = 0; delete L.falseOath; delete L.falseK;
    say(s, `${L.name} of ${hm(id)} never meant the oath ${L.sex === "f" ? "she" : "he"} swore you. ${hm(id)} is House ${HN(F.h)}'s again.`);
    chron(s, `${L.name} broke a false oath and took ${hm(id)} back to House ${HN(F.h)}.`, true);
    if (BL.news) BL.news(s, `${L.name} goes back to House ${HN(F.h)} with ${hm(id)}.`);
  }
};

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
