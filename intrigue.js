/* Bloodline v0.3b: marriages and missions. Your own marriage and the alliances it brings, the marriage road to
   the throne, arranged matches for your lords, agents and missions, the standing spy network (and the enemy's
   spies in your court), adventuring companies, and the Mind art. Extends the engine like court.js does. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, has, gain, say, chron, cap } = X;
root.BLIN = 1;
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id).name.replace(/^the /, "The ");
const HN = h => C.HOUSES[h].name;
// v6.0.0: a spy never has the name of somebody already in your house
const fresh = s => { const all = JSON.stringify([s.dyn && s.dyn.wards, s.court && s.court.wall, s.companies && s.companies.map(c => c.captain)]); let n = ""; for (let i = 0; i < 6; i++) { n = `${pick(s, C.NAMES.m.concat(C.NAMES.f))} ${pick(s, C.MINOR_SURNAMES)}`; if (!all.includes(n)) break; } return BL.unlike(s, n, C.NAMES.f.includes(n.split(" ")[0]) ? "f" : "m"); };
const he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him", his = p => p.sex === "f" ? "her" : "his";
const nm1 = n => BL.given(n);

/* ================= data ================= */
// what a spouse brings, beyond the alliance
C.SPOUSE_TRAITS = {
  shrewd: { name: "Shrewd", desc: "Runs a household like a counting-house. More gold from your own lands." },
  gentle: { name: "Gentle", desc: "Your lords like them. Lords' opinion drifts up." },
  sly: { name: "Sly", desc: "Reads people and keeps a few agents of their own. Missions go better." },
  martial: { name: "Martial", desc: "Rides with the army. Better morale in your battles." },
  pious: { name: "Pious", desc: "The Church loves them. Dangerous if they learn what you are." },
  cold: { name: "Cold", desc: "Proud, distant, hard to win. Their house is proud of them." },
  dark: { name: "Old blood", desc: "Something in the blood. They dream strange dreams, and might understand you.", hidden: 1 }
};
C.SPOUSE_FOCUS = {
  household: { name: "The household", desc: "Rents and stores. +1% gold from your own lands per skill point." },
  court: { name: "The court", desc: "Feasts and letters. Your lords' opinion drifts up." },
  shadows: { name: "The shadows", desc: "Your agents and your enemies' agents. Missions go better; enemy spies are caught sooner." }
};
C.ROYAL_MATCH = { f: "Princess Maelis Caddoc", m: "Prince Corwen Caddoc" };   // the king's younger child, by the hero's sex
C.AGENT_KINDS = {
  spy: { name: "Spy", desc: "Watching, scouting, planting, stealing." },
  blade: { name: "Blade", desc: "Sabotage and killing. And watching your household for knives." },
  envoy: { name: "Envoy", desc: "Talking: winning houses, turning lords." }
};
C.AGENT_COVERS = ["a wine merchant", "a laundress", "a travelling priest", "a horse trader", "a minstrel", "a scrivener", "a smith's widow", "a pardoner", "a falconer", "a cook", "a sell-sword", "a moneylender's clerk"];
C.MISSIONS = {
  spy: { cost: 25, name: "Spy on a house", kind: "spy", base: 0.75, left: 1, desc: "Their strength, their mood, their plans. Your battles against them start with their formation known.", tgt: "house", blame: 8 },
  scout: { cost: 25, name: "Scout a holding", kind: "spy", base: 0.8, left: 1, desc: "Walls, garrison and stores. A siege there goes a season faster; a battle there starts with their plan known.", tgt: "holding", blame: 5 },
  envoy: { cost: 80, name: "Send an envoy", kind: "envoy", base: 0.65, left: 1, desc: "Gifts and good words. Their opinion of you rises.", tgt: "house", blame: 0 },
  sabotage: { cost: 60, name: "Sabotage", kind: "blade", base: 0.55, left: 1, desc: "Fire in the granaries and armouries of a house at war with you: a tenth of their levies, once a year. A besieged holding loses two seasons of stores.", tgt: "enemy", blame: 15 },
  plant: { cost: 100, name: "Plant an agent", kind: "spy", base: 0.55, left: 2, desc: "A permanent agent in their hall (or the Church's). Part of your standing network.", tgt: "network", blame: 12 },
  turn: { cost: 0, name: "Turn a bannerman", kind: "envoy", base: 0.32, left: 2, desc: "Quietly make a friend of another house's lord, without a bribe in the open.", tgt: "lord", blame: 15 },
  steal: { cost: 80, name: "Steal a war book", kind: "spy", base: 0.45, left: 2, desc: "A copy out of a great house's library.", tgt: "book", blame: 10 },
  assassinate: { cost: 150, name: "Assassinate", kind: "blade", base: 0.32, left: 2, desc: "A lord, a prince, a king. If your agent is caught and talks, it's war, and worse.", tgt: "kill", blame: 40 }
};
C.PUPPET_OK = { spy: 1, scout: 1, envoy: 1, turn: 1 };   // v2.8.16: a guest at their hall, a ride past their walls, your words, a word between lords
C.HOUSE_WATCH = { talbrook: 0.06, garrow: 0.05, caddoc: 0.1, orrin: 0.06, vael: 0.15, aurel: 0.04, skarde: 0.03, church: 0.14 };
C.ADV_NAMES = ["the Lantern Company", "the Gravewardens", "Hollis's Diggers", "the Free Lances of Pell", "the Copper Crows", "the Lost Road Company", "the Ninefold", "the Salt Hounds", "the Brothers Fenn", "the Ashen Lamp", "the Long Walkers", "the Thornbacks"];
C.ADV_SPECS = { barrows: "tombs and barrows", beasts: "beasts", ruins: "ruins", wilds: "the Wilds" };
C.RUINS = {
  stillchapel: { name: "the Still Chapel", desc: "A drowned chapel in the Duskmere where the monks took a vow of silence and kept it after death.", tier: 2, spec: "ruins", left: 1, loot: "mind" },
  sunkenkeep: { name: "the Sunken Keep", desc: "A river fort the Talbrooks lost to a flood a hundred years ago. Its treasury went down with it.", tier: 1, spec: "ruins", left: 1, loot: "gold" },
  kingsbarrow: { name: "the King's Barrow", desc: "A mound older than the kingdom on the Barrow Downs. Nobody remembers which king.", tier: 2, spec: "barrows", left: 1, loot: "lore" },
  emberhall: { name: "Emberhall", desc: "The burnt hall of a house the Aurels wiped out. Its library didn't all burn.", tier: 2, spec: "ruins", left: 1, loot: "book" },
  glasswatch: { name: "the Glass Watchtower", desc: "A tower on the Teeth where the stones have run like wax. Something very hot happened there, long ago.", tier: 3, spec: "wilds", left: 2, loot: "starfall" },
  wilds: { name: "an expedition beyond the Teeth", desc: "Three seasons into the Wilds, where the maps stop. Old roads, old bones, and things that shouldn't be there.", tier: 3, spec: "wilds", left: 3, loot: "wilds", repeat: 1 }
};
C.MIND_XP = [0, 100, 300, 700];
C.MIND = [
  { rank: "E", name: "Read thoughts", mana: 4, desc: "What someone thinks of you, and what they hide: traits, conscience, flaws, plots." },
  { rank: "D", name: "Memories", mana: 8, desc: "What they've seen. Prisoners give up their house's plans and secrets; anyone tells you whether they know what you are." },
  { rank: "C", name: "Suggestion", mana: 12, desc: "A thought that feels like their own: warmer feelings toward you, or a memory that fades." },
  { rank: "B", name: "Domination", mana: 25, desc: "Their will, gone. A lord becomes a puppet; a captive head of house can be sent home to kneel." }
];

/* ================= state ================= */
function initIntrigue(s) {
  const I = s.intr = s.intr || {};
  I.next = I.next || 1; I.spouse = I.spouse || null; I.matches = I.matches || []; I.agents = I.agents || []; I.recruits = I.recruits || [];
  I.missions = I.missions || []; I.net = I.net || {}; I.intel = I.intel || {}; I.scouted = I.scouted || {}; I.secrets = I.secrets || {}; I.log = I.log || [];
  I.st = I.st || { sent: {}, ok: {}, caught: {}, jobs: 0, jobsOk: 0, moles: 0, assassins: 0 }; I.advs = I.advs || []; I.jobs = I.jobs || []; I.ruins = I.ruins || {}; I.moles = I.moles || []; I.guard = I.guard || null; if (I.guard) { if (/^ag:/.test(I.guard)) I.watch = I.guard; I.guard = null; } I.watch = I.watch || null; I.matched = I.matched || {}; I.wary = I.wary || {}; I.sab = I.sab || {};
  if (s.hero.mind == null) s.hero.mind = -1;
}
const _ic = BL.initCrown;
BL.initCrown = function (s) { if (_ic) _ic(s); initIntrigue(s); };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); initIntrigue(s); };
const nid = s => s.intr.next++;
const ilog = (s, t) => { s.intr.log.unshift(`${BL.date(s)}: ${t}`); s.intr.log = s.intr.log.slice(0, 14); };
const church = (s, n) => { if (s.crown) s.crown.church.gift += n; };
const lordsOp = (s, n) => { for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op + n, 0, 100); };
const houseLive = (s, h) => BL.houseVoice(s, h);   // v6.0.0: a house that knelt can still be spoken to, married into and watched
const QUARREL = { discord: 1, incite: 1, rob: 1, raid: 1 };   // ...but it is no enemy of yours

/* ================= marriage ================= */
BL.spouse = s => s.intr && s.intr.spouse;
BL.spouseHouse = s => { const p = BL.spouse(s); return p && !p.gone && p.house && C.HOUSES[p.house] ? p.house : null; };
BL.royalMatch = s => { const p = BL.spouse(s); return !!(p && p.royal); };
BL.isAlly = (s, h) => BL.spouseHouse(s) === h && !(s.realm.houses[h].war);
// what a house needs before it gives you a son or daughter
BL.matchNeed = s => s.title >= 6 ? -30 : s.title >= 5 ? 0 : 20;
function newMatch(s, house, o = {}) {
  const sex = o.sex || (s.hero.sex === "f" ? "m" : "f"), T = Object.keys(C.SPOUSE_TRAITS).filter(t => t !== "dark" && t !== "giant");
  const traits = [pick(s, T)]; if (house === "vael" && chance(s, 0.7)) traits.push("dark"); else if (chance(s, 0.3)) { const t = pick(s, T); if (!traits.includes(t) && !(t === "cold" && traits.includes("gentle")) && !(t === "gentle" && traits.includes("cold"))) traits.push(t); }
  const H = C.HOUSES[house]; const surname = H ? H.name : o.surname;
  const str = H ? BL.houseMen(s, house) : 0;
  return Object.assign({ id: nid(s), name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${surname}`, sex), sex, age: ri(s, 18, 30), house: H ? house : null, traits, skill: ri(s, 3, 8),
    dowry: H ? Math.round(150 + str * 0.012) : 60, bond: ri(s, 25, 45), knows: 0, known: [] }, o);
}
X.newMatch = newMatch;
function refreshMatches(s) {
  const I = s.intr, out = [];
  if (s.title < 4 || I.spouse) { I.matches = []; return; }
  for (const h in C.HOUSES) if (!C.HOUSES[h].crown && houseLive(s, h) && !s.realm.houses[h].war) { const m = BL.realMatch && BL.realMatch(s, h); if (m) out.push(m); }   // v7.10.0: a real daughter of theirs, or a real niece (claim.js)
  const sw = BL.sworn(s).filter(id => !s.realm.hold[id].lord.head);
  if (sw.length) { const id = pick(s, sw), L = s.realm.hold[id].lord; out.push(newMatch(s, null, { surname: L.house, lord: id, rel: `${L.name}'s ${s.hero.sex === "f" ? "son" : "daughter"}`, dowry: 80 })); }
  // v1.1.2: a Vorn of Gravenrock, huge, and their blood may make your children huge too
  const gv = s.realm.hold.gravenrock; if (gv && gv.lord && /Vorn/.test(gv.lord.name) && (gv.liege === "you" || (C.HOUSES[gv.liege] && !s.realm.houses[gv.liege].war)) && chance(s, 0.5)) { const m = newMatch(s, null, { surname: "Vorn", vorn: 1, rel: `${gv.lord.name}'s ${s.hero.sex === "f" ? "son" : "daughter"}`, dowry: 60 }); if (!m.traits.includes("giant")) m.traits.unshift("giant"); m.traits = m.traits.slice(0, 2); out.push(m); }
  const K = s.crown;
  if (K && K.house === "caddoc" && !K.vacant && s.title < 6) out.push(newMatch(s, "caddoc", { name: C.ROYAL_MATCH[s.hero.sex === "f" ? "m" : "f"], royal: 1, age: ri(s, 18, 24), rel: `${K.king.name}'s ${s.hero.sex === "f" ? "younger son" : "daughter"}`, dowry: 400 }));
  if (BL.overMatch) for (const m of BL.overMatch(s)) out.push(m);   // v8.3.0: the overlord's own (liege.js)
  I.matches = out;
}
BL.refreshMatches = s => { initIntrigue(s); refreshMatches(s); };
BL.matchInfo = function (s, m) {
  if (BL.ageBarrier(s, m)) return { ok: false, price: 0, why: BL.ageBarrier(s, m) };
  if (m.royal) {
    const op = s.realm.houses.caddoc.op, ch = BL.churchOp(s), why = [];
    if (op < 30) why.push(`House Caddoc's opinion ${Math.round(op)} (needs 30)`);
    if (ch < 0) why.push(`the Church's opinion ${ch} (needs 0)`);
    if (s.renown < 120) why.push(`renown ${Math.round(s.renown)} (needs 120)`);
    if (s.suspicion >= 50) why.push("too many whispers about you");
    return { ok: !why.length, why: why.join(", "), price: 0 };
  }
  if (m.vorn) { const g = s.realm.hold.gravenrock, h = g && g.liege; return g && (h === "you" || (C.HOUSES[h] && !s.realm.houses[h].war)) ? { ok: true, price: 0 } : { ok: false, why: "The Vorns' liege is at war with you." }; }
  if (m.lord) { const r = s.realm.hold[m.lord]; return r && r.liege === "you" && r.lord ? { ok: true, price: 0 } : { ok: false, why: "That family is no longer sworn to you." }; }
  const W = s.realm.houses[m.house]; if (!W || W.war) return { ok: false, why: "At war with you." };
  const need = BL.matchNeed(s), gap = need - W.op;
  if (gap <= 0) return { ok: true, price: 0 };
  return { ok: gap <= 40, why: gap > 40 ? `House ${HN(m.house)} thinks too little of you (${Math.round(W.op)}, needs ${need}). An envoy might help.` : "", price: Math.round(gap * 25) };
};
BL.marry = function (s, mid) {
  const I = s.intr; if (I.spouse) return "You're already married.";
  const m = I.matches.find(x => x.id === +mid); if (!m) return "That match is off the table.";
  const info = BL.matchInfo(s, m); if (!info.ok) return info.why || "They won't have you.";
  if (info.price > s.gold) return `They want a bride-price of ${fmt(info.price)} gold to forget their doubts.`;
  s.gold -= info.price; s.gold += m.dowry;
  I.spouse = Object.assign(m, { since: s.turn, focus: m.traits.includes("shrewd") ? "household" : m.traits.includes("sly") ? "shadows" : "court" });
  I.matches = [];
  let t = `You marry ${m.name}${m.rel ? `, ${m.rel}` : ""}. ${info.price ? `A bride-price of ${fmt(info.price)} and a` : "A"} dowry of ${fmt(m.dowry)} gold.`;
  if (m.house) {
    const W = s.realm.houses[m.house]; W.op = clamp(W.op + 30, -100, 100); W.truce = Math.max(W.truce || 0, s.turn + 8);
    t += ` House ${HN(m.house)} is bound to yours.`;
  }
  if (m.over) { const L = s.realm.hold[m.lord].lord; L.op = clamp(L.op + 25, 0, 100); t += ` ${L.name} cries all the way through it, and says that it's the candles.`; }
  else if (m.lord) { const L = s.realm.hold[m.lord].lord; L.op = clamp(L.op + 25, 0, 100); if (!L.traits.includes("loyal")) L.traits.push("loyal"); lordsOp(s, -2); t += ` ${L.name} is your kin now. Your other lords mutter that you married beneath you.`; }
  if (m.royal) { s.crown.claim = Math.max(s.crown.claim || 0, 2); church(s, 4); t += ` You have married into the royal house. If ${s.crown.heir} were ever to die, the crown would pass through ${m.name} to you.`; }
  chron(s, `Married ${m.name}${m.house ? ` of House ${HN(m.house)}` : ""}.`, true);
  BL.news(s, `${BL.heroName(s)} marries ${m.name}.`);
  return t;
};
BL.setSpouseFocus = (s, f) => { const p = BL.spouse(s); if (p && C.SPOUSE_FOCUS[f]) p.focus = f; return ""; };
// v3.3.2 (Renzio: "buy things for my people, like jewellery for my wife"): three gifts, one a year
C.JEWELS = [{ k: "gift", name: "A gift", cost: 80, bond: 9, d: "A ring, a bolt of silk." }, { k: "fine", name: "Fine jewellery", cost: 400, bond: 15, house: 5, d: "Gold and garnets from the Kingsreach goldsmiths. Their house hears of it." },
  { k: "jewel", name: "A great jewel", cost: 1500, bond: 25, house: 10, renown: 5, d: "A stone with a name and a story, worn at court for a generation. Their house and the realm hear of it." }];
BL.jewelEffect = function (s, J) {
  const p = BL.spouse(s);
  if (!p) return null;
  const W = p.house && s.realm && s.realm.houses[p.house];
  const bond = clamp(p.bond + Math.round(J.bond * (p.traits.includes("cold") ? 0.55 : 1)), 0, 100);
  return { bond, house: J.house && W ? clamp(W.op + J.house, -100, 100) - W.op : 0 };
};
BL.spouseGift = function (s, k) {
  const p = BL.spouse(s); if (!p) return ""; const J = C.JEWELS.find(x => x.k === (k || "gift")) || C.JEWELS[0];
  if (BL.absent(p)) return `${p.name} isn't here.`;
  if (p.gift > s.turn - 4) return "You gave them something this year.";
  if (s.gold < J.cost) return `${J.name} costs ${J.cost} gold.`;
  const effect = BL.jewelEffect(s,J);
  s.gold -= J.cost; p.gift = s.turn; p.bond = effect.bond;
  if (effect.house) s.realm.houses[p.house].op += effect.house; if (J.renown) s.renown += J.renown;
  if (J.k === "jewel") { (p.jewels = p.jewels || []).push(s.year); chron(s, `Gave ${p.name} a great jewel.`); }
  return `${p.name} wears your gift to the next feast (−${fmt(J.cost)} gold).${effect.house ? ` House ${C.HOUSES[p.house].name} hears of it (+${effect.house}).` : ""}${J.renown ? ` +${J.renown} renown.` : ""}`;
};
BL.spouseSkill = s => { const p = BL.spouse(s); return p && !p.gone ? p.skill + (p.bond >= 60 ? 1 : 0) : 0; };
// arranged matches for your lords: bind them to you and to a great house
BL.matchCost = s => s.title >= 6 ? 200 : 100;
BL.arrangeTargets = s => Object.keys(C.HOUSES).filter(h => houseLive(s, h) && !s.realm.houses[h].war && !C.HOUSES[h].crown);
BL.arrangeMatch = function (s, hid, h) {
  const r = s.realm.hold[hid]; if (!r || r.liege !== "you" || !r.lord) return "";
  const I = s.intr; if (I.matched[hid] > s.turn - 8) return "You arranged a match for that house not long ago.";
  const cost = BL.matchCost(s); if (s.gold < cost) return `The settlement costs ${cost} gold.`;
  if (!BL.arrangeTargets(s).includes(h)) return "That house won't treat with you now.";
  s.gold -= cost; I.matched[hid] = s.turn;
  const L = r.lord; L.op = clamp(L.op + 12, 0, 100); s.realm.houses[h].op = clamp(s.realm.houses[h].op + 8, -100, 100);
  if (L.traits.includes("ambitious") && chance(s, 0.4)) L.traits = L.traits.filter(t => t !== "ambitious");
  chron(s, `Arranged a match between ${L.house} and House ${HN(h)}.`);
  return `${L.name}'s heir will marry into House ${HN(h)}. ${L.name} is grateful, and House ${HN(h)} thinks better of you.`;
};

/* ================= agents ================= */
BL.agentCap = s => s.title < 4 ? 0 : 2 + (s.court && s.court.seats.spymaster ? Math.floor(BL.seatWork(s, "spymaster") / 3) : 0) + (s.title >= 6 ? 1 : 0);
BL.agentWage = (s, a) => Math.round((6 + a.skill * 3) * (s.title >= 6 ? 1.5 : 1));
BL.agentWages = s => s.intr ? s.intr.agents.reduce((n, a) => n + BL.agentWage(s, a), 0) : 0;
// v7.0.0: a man was paid off, and "went back to being a smith's widow"
BL.coverFor = (c, sex) => sex === "f" ? c : c === "a smith's widow" ? "a smith" : c === "a laundress" ? "a launderer" : c;
function newAgent(s) {
  const sex = chance(s, 0.4) ? "f" : "m", kind = pick(s, Object.keys(C.AGENT_KINDS));
  return { id: nid(s), name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${pick(s, C.MINOR_SURNAMES)}`, sex), sex, kind, skill: clamp(ri(s, 2, 6) + (s.court && s.court.seats.spymaster && BL.seatWork(s, "spymaster") >= 6 ? 1 : 0), 1, 10),
    loyal: ri(s, 35, 85), loyalKnown: 0, cover: BL.coverFor(pick(s, C.AGENT_COVERS), sex), away: null, planted: null, done: 0, since: s.turn };
}
function refreshRecruits(s, force) { const I = s.intr; if (force || !I.recruits.length || s.season === 0) I.recruits = [newAgent(s), newAgent(s), newAgent(s)]; }
BL.refreshRecruits = s => { initIntrigue(s); refreshRecruits(s, true); };
BL.hireAgent = function (s, id) {
  const I = s.intr; if (I.agents.length >= BL.agentCap(s)) return `You can keep ${BL.agentCap(s)} agents${s.court && s.court.seats.spymaster ? "" : ". A spymaster could run more"}.`;
  const a = I.recruits.find(x => x.id === +id); if (!a) return "They've gone.";
  I.recruits = I.recruits.filter(x => x !== a); a.since = s.turn; I.agents.push(a);
  return `${a.name}, ${a.cover} to the world, works for you now.`;
};
BL.dismissAgent = function (s, id) {
  const I = s.intr, a = I.agents.find(x => x.id === +id); if (!a) return "";
  if (a.away) return "They're away on a mission.";
  I.agents = I.agents.filter(x => x !== a); if (I.watch === "ag:" + a.id) I.watch = null;
  if (a.planted) delete I.net[a.planted];
  chron(s, `Paid off ${a.name}, ${a.cover} to the world.`);
  return `${a.name} is paid off and goes back to being ${a.cover}.`;
};
// who can be sent: your agents, a Wallsworn (blade work), a councillor (envoy work)
BL.operatives = function (s, type) {
  const M = C.MISSIONS[type], out = [], I = s.intr;
  for (const a of I.agents) if (!a.away && !a.planted && I.watch !== "ag:" + a.id) out.push({ ref: "ag:" + a.id, name: a.name, skill: a.skill, kind: a.kind, desc: `${C.AGENT_KINDS[a.kind].name}, skill ${a.skill}` });
  if (s.court) {
    if (M.kind === "blade") for (const w of s.court.wall) if (!w.away) out.push({ ref: "wall:" + w.id, name: w.name, skill: clamp(w.sword * 2, 1, 10), kind: "blade", desc: `The Pillars, sword ${C.RANKS[w.sword]}. Away from your side while gone.` });
    // v1.8.3 (Renzio): the Mind at A (Iron will): your puppets go on missions, and never talk
    // v2.8.16 (Renzio: "how come lords can be plants? surely they are too well known"): only what a lord can do in the open
    if (BL.mindRank && BL.mindRank(s) >= 4 && BL.puppets && C.PUPPET_OK[type]) for (const id of BL.puppets(s)) { const L = s.realm.hold[id].lord; if (!L.away) out.push({ ref: "pup:" + id, name: L.name, skill: clamp(4 + Math.round((L.gen || 3) / 2), 1, 10), kind: M.kind, desc: `Your puppet, of ${hm(id)}. Never talks.` }); }
    if (M.kind === "envoy") for (const k in s.court.seats) { const c = s.court.seats[k]; if (c && !c.away && !c.companion) out.push({ ref: "cou:" + k, name: c.name, skill: c.skill, kind: "envoy", desc: `Your ${BL.seatName(s, k)}. The seat goes unworked while away.` }); }
  }
  return out;
};
function opById(s, ref) {
  const [k, v] = String(ref).split(":");
  if (k === "ag") return s.intr.agents.find(a => a.id === +v);
  if (k === "wall") return s.court && BL.wallById(s, +v);
  if (k === "cou") return s.court && s.court.seats[v];
  if (k === "pup") return s.realm && s.realm.hold[v] && s.realm.hold[v].lord;
  return null;
}
function opSkill(s, ref) { const o = BL.operatives(s, "spy").concat(BL.operatives(s, "assassinate"), BL.operatives(s, "envoy")).find(x => x.ref === ref); return o ? o : null; }

/* ================= missions ================= */
BL.missionTargets = function (s, type) {
  const M = C.MISSIONS[type], R = s.realm, out = [];
  const houses = Object.keys(C.HOUSES).filter(h => houseLive(s, h));
  if (M.tgt === "house") for (const h of houses) if (!(QUARREL[type] && BL.houseSworn(s, h))) out.push({ key: "h:" + h, name: `House ${HN(h)}`, house: h });
  if (M.tgt === "holding") for (const id of BL.warTargets(s)) out.push({ key: "x:" + id, name: hm(id), house: R.hold[id].liege });
  if (M.tgt === "enemy") { for (const h of BL.atWar(s).filter(h => houseLive(s, h) && !(s.intr.sab[h] > s.turn - 4))) out.push({ key: "h:" + h, name: `House ${HN(h)}'s stores`, house: h }); if (s.siege) out.push({ key: "siege:" + s.siege.target, name: `The stores of ${hm(s.siege.target)}`, house: R.hold[s.siege.target].liege }); }
  if (M.tgt === "network") { for (const h of houses) if (!s.intr.net[h]) out.push({ key: "h:" + h, name: `House ${HN(h)}`, house: h }); if (!s.intr.net.church) out.push({ key: "church", name: `The Church at ${C.CHURCH.seat}`, house: "church" }); }
  if (M.tgt === "lord") for (const id of BL.schemeTargets(s).filter(x => !(s.siege && s.siege.target === x))) out.push({ key: "x:" + id, name: `${R.hold[id].lord.name} of ${hm(id)}`, house: R.hold[id].liege });
  if (M.tgt === "book") for (const b in C.BOOKS) if (!s.books.includes(b)) out.push({ key: "b:" + b, name: C.BOOKS[b].name, house: pick(s, houses.length ? houses : ["aurel"]) });
  if (M.tgt === "kill") {
    for (const id of BL.schemeTargets(s)) out.push({ key: "x:" + id, name: `${R.hold[id].lord.name} of ${hm(id)}`, house: R.hold[id].liege, hard: 0 });
    for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (!L.head) out.push({ key: "x:" + id, name: `${L.name} of ${hm(id)} (your own)`, house: null, hard: 0 }); }
    const K = s.crown;
    if (K && K.house === "caddoc" && !K.crownedHeir && !K.heirDead) out.push({ key: "heir", name: `${K.heir}, the king's heir`, house: "caddoc", hard: 0.12 });
    if (K && !K.vacant && K.house !== "you") out.push({ key: "king", name: K.king.name, house: K.house, hard: 0.2 });
  }
  return out;
};
const keyHouse = BL.keyHouse = (s, key) => { const [k, v] = key.split(":"); if (k === "h" || k === "k") return v; if (k === "x") return s.realm.hold[v].liege === "you" ? null : s.realm.hold[v].liege; if (key === "church") return "church"; if (key === "heir" || key === "king") return s.crown.house; if (k === "siege") return s.realm.hold[v].liege; if (k === "b") return "aurel"; return null; };
BL.missionCost = function (s, type, key) {
  let c = C.MISSIONS[type].cost;
  if (type === "turn" && key && key.startsWith("x:")) c = Math.round(BL.bribeCost(s, key.slice(2)) * 0.6);
  if (type === "assassinate") c = key === "king" ? 600 : key === "heir" ? 400 : 150;
  return c;
};
BL.missionOdds = function (s, type, ref, key) {
  const M = C.MISSIONS[type], o = opSkill(s, ref); if (!o) return 0;
  const h = keyHouse(s, key), I = s.intr, P = BL.spouse(s);
  let p = M.base + (o.skill - 5) * 0.05 + (o.kind === M.kind ? 0.08 : -0.08) - (C.HOUSE_WATCH[h] || 0) - (I.wary[h] || 0) + (h && I.net[h] ? 0.1 : 0);
  if (P && (P.traits.includes("sly") || P.focus === "shadows")) p += P.traits.includes("sly") && P.focus === "shadows" ? 0.1 : 0.05;
  if (s.court && s.court.seats.spymaster) p += BL.seatWork(s, "spymaster") * 0.008;
  if (type === "envoy" && h && BL.isAlly(s, h)) p += 0.15;
  if (type === "turn") { const r = s.realm.hold[key.slice(2)]; if (r && r.lord) p += (60 - r.lord.opL) / 200 + (r.lord.traits.includes("loyal") ? -0.2 : 0) + (r.lord.traits.includes("greedy") ? 0.1 : 0); }
  if (type === "assassinate") { const t = BL.missionTargets(s, "assassinate").find(x => x.key === key); p -= t ? t.hard || 0 : 0; if (key.startsWith("x:") && s.realm.hold[key.slice(2)].liege === "you") p += 0.15; }
  return clamp(p, 0.05, 0.92);
};
BL.sendMission = function (s, type, ref, key, esc) {
  initIntrigue(s);
  const M = C.MISSIONS[type]; if (!M || s.title < 4) return "";
  const t = BL.missionTargets(s, type).find(x => x.key === key); if (!t) return "No such target.";
  const o = opById(s, ref); if (!o || o.away || !BL.operatives(s, type).some(x => x.ref === ref)) return "They can't go.";
  if (esc && (!BL.escortOk || !BL.escortOk(s, type, ref, esc))) esc = null;   // v1.8.22: a Pillar riding with them
  const odds = BL.missionOdds(s, type, ref, key, esc), cost = BL.missionCost(s, type, key);
  if (s.gold < cost) return `It needs ${fmt(cost)} gold for bribes, travel and gifts.`;
  s.gold -= cost;
  const m = { id: nid(s), type, ref, key, who: o.name, tname: t.name, left: M.left, odds, at: s.turn };
  o.away = m.id; s.intr.missions.push(m); if (esc) { m.esc = esc; BL.escortGo(s, m); }
  return `${o.name} leaves on a mission: ${M.name.toLowerCase()} (${t.name}). ${cost ? `${fmt(cost)} gold. ` : ""}About ${Math.round(odds * 100)}% to succeed, back in ${M.left} season${M.left > 1 ? "s" : ""}.`;
};
function back(s, m) { const o = opById(s, m.ref); if (o) o.away = null; }
function lostOp(s, m, how) {
  const [k, v] = m.ref.split(":"), o = opById(s, m.ref);
  if (k === "ag") s.intr.agents = s.intr.agents.filter(a => a.id !== +v);
  if (k === "wall" && o) { BL.wallFall(s, o, how); }
  if (k === "cou" && o) { s.court.seats[v] = null; chron(s, o.kin != null ? `${o.name} was caught on a mission, and sent home without a word. The chair is empty.` : `${o.name} was lost on a mission.`); }   // v7.0.0: your own child came home; the Chronicle had them lost
  if (k === "pup" && o) { chron(s, `${o.name} was lost on a mission.`); kill(s, "x:" + v, "", false); }
}
function loyaltyOf(s, m) { const o = opById(s, m.ref); const [k] = m.ref.split(":"); if (!o) return 50; return k === "ag" ? o.loyal : k === "wall" ? 40 + o.bond * 0.6 : k === "pup" ? 100 : o.op; }
function resolveMission(s, m) {
  const M = C.MISSIONS[m.type], h = keyHouse(s, m.key), R = s.realm, I = s.intr;
  const odds = m.odds != null ? m.odds : BL.missionOdds(s, m.type, m.ref, m.key, m.esc);   // v7.10.1: the chance they left with is the chance they get (the dead used to be worked out again on the night)
  const o = opById(s, m.ref), nm = m.who;
  let t = "";
  const still = BL.missionTargets(s, m.type).some(x => x.key === m.key) || (m.type === "plant" && !I.net[h]) || (m.type === "envoy" && h && C.HOUSES[h]);
  if (!still || (h && h !== "church" && !C.HOUSES[h]) || (m.type === "plant" && I.net[h])) { back(s, m); t = `${nm} came home: by the time ${he(o || { sex: "m" })} got there, things had changed (${m.tname}).`; ilog(s, t); return say(s, t); }
  const ok = chance(s, odds); const st = I.st; st.sent[m.type] = (st.sent[m.type] || 0) + 1; if (ok) st.ok[m.type] = (st.ok[m.type] || 0) + 1;
  if (ok) {
    if (m.ref.startsWith("ag:") && o) { o.done++; if (o.done % 3 === 0 && o.skill < 10) o.skill++; }
    const [k, v] = m.key.split(":");
    switch (m.type) {
      case "spy": I.intel[h] = s.turn + 8; if (chance(s, 0.35)) I.secrets[h] = (I.secrets[h] || 0) + 1;
        t = `${nm} is back from House ${HN(h)}: ${fmt(BL.houseMen(s, h))} swords, opinion of you ${Math.round(R.houses[h].op)}${R.houses[h].war ? ", at war with you" : ""}.${I.secrets[h] ? " And something they'd pay to keep quiet." : ""}`; break;
      case "scout": I.scouted[v] = s.turn + 8; t = `${nm} walked the walls of ${hm(v)}: about ${fmt(BL.defenders(s, v).gar)} behind them, stores for a long siege or a short one. A siege there goes a season faster.`; break;
      case "envoy": { const cap2 = BL.isAlly(s, h) ? 60 : 40, before = R.houses[h].op; let n = 5 + Math.round((opSkill(s, m.ref) || { skill: 5 }).skill * 0.8);
        if (before >= cap2) { t = `${nm} was received politely at ${C.HOUSES[h].head}'s hall. Words won't carry House ${HN(h)} any further; deeds might.`; break; }
        n = Math.min(n, cap2 - Math.round(before)); R.houses[h].op = clamp(before + n, -100, 100); t = `${nm} charmed ${C.HOUSES[h].head}. House ${HN(h)}'s opinion of you +${n}.`; break; }
      case "sabotage":
        if (m.key.startsWith("siege:") && s.siege && s.siege.target === m.key.slice(6)) { BL.siegeTake(s, s.siege, 2); t = `${nm} fired the granary of ${hm(s.siege.target)}. Two seasons' stores gone.`; }
        else { for (const id of BL.houseHoldings(s, h)) R.hold[id].levy = Math.round(R.hold[id].levy * 0.9); I.sab[h] = s.turn; t = `${nm} burned armouries and granaries across House ${HN(h)}'s lands. Their levies are down by a tenth, for now.`; }
        break;
      case "plant": I.net[h] = { ag: o && m.ref.startsWith("ag:") ? o.id : null, lvl: 1, since: s.turn }; if (o && m.ref.startsWith("ag:")) o.planted = h;
        t = h === "church" ? `${nm} has a place at ${C.CHURCH.seat}, close to the Hierarch's clerks. Reports about you will go missing.` : `${nm} has a place in House ${HN(h)}'s household. You'll hear what they say about you, and what they plan.`;
        if (m.ref.startsWith("ag:")) { ilog(s, t); return say(s, t); } break;
      case "turn": { const r = R.hold[v]; if (r && r.lord && r.liege !== "you") { const old = r.liege; if (BL.winOver && !BL.winOver(s, v, { op: 52, how: "agent" })) { I.wary[old] = (I.wary[old] || 0) + 0.06; t = `${nm} did it: ${r.lord.name} of ${hm(v)} is your friend now, and House ${HN(old)} is still ${his(r.lord)} lord. Nobody there knows a thing.`; break; } r.liege = "you"; R.houses[old].op -= 15; chron(s, `${r.lord.name} of ${hm(v)} swore to you, quietly.`, true); BL.news(s, `${r.lord.name} abandons House ${HN(old)}.`); BL.checkHighLord(s); I.wary[old] = (I.wary[old] || 0) + 0.12; t = `${nm} did it: ${r.lord.name} of ${hm(v)} is sworn to you now. House ${HN(old)} doesn't know how.`; } else t = `${nm} came back: the lord had already changed sides.`; break; }
      case "steal": if (!s.books.includes(v)) s.books.push(v); s.market.books = s.market.books.filter(b => b !== v); t = `${nm} came back with a copy of ${C.BOOKS[v].name}. Study it to learn the tactic.`; break;
      case "assassinate": { const cw = BL.coldNight && BL.coldNight(s, m, nm); if (cw) { back(s, m); ilog(s, cw); return say(s, cw); } }   // v8.0.0: done, and nobody knows it yet (coldlord.js)
        t = m.key.startsWith("k:") ? BL.claimKill(s, m.key, nm, m) : kill(s, m.key, nm, false); break;   // v7.10.0: k: somebody on a great house's own tree (claim.js)
      default: t = BL.missionEffect ? BL.missionEffect(s, m, h, nm) : ""; break;
    }
    if (BL.missionAfter) t = BL.missionAfter(s, m, h, t, "ok");   // v1.8.22: a Pillar's work is never quiet
  } else {
    const caught = chance(s, clamp((1 - odds) * 0.7, 0.1, 0.6) * (BL.slipMult ? BL.slipMult(s, m) : 1));   // v1.8.22: small men slip away more easily
    if (!caught) { t = `${nm} couldn't get it done (${M.name.toLowerCase()}, ${m.tname}) and slipped away.`; if (BL.missionAfter) t = BL.missionAfter(s, m, h, t, "slipped"); }
    else {
      const hc = BL.onCaught ? BL.onCaught(s, m, h, o) : null; if (hc) { ilog(s, hc); return say(s, hc); }   // v1.8.22-23: an escort cuts them out; a Pillar is taken alive
      const talks = chance(s, clamp((70 - loyaltyOf(s, m)) / 80, 0.05, 0.8)) || m.type === "assassinate" && chance(s, 0.3);
      I.st.caught[m.type] = (I.st.caught[m.type] || 0) + 1;
      t = `${nm} was caught (${M.name.toLowerCase()}, ${m.tname}).`;
      if (talks && h) {
        if (h === "church") { t += ` Under the Hierarch's questioning ${he(o || { sex: "m" })} named you. ${gain(s, { suspicion: 15 })}.`; church(s, -10); }
        else { if (m.key.startsWith("k:")) BL.claimCaught(s, h); R.houses[h].op -= M.blame; t += ` ${cap(he(o || { sex: "m" }))} talked. House ${HN(h)}'s opinion of you -${M.blame}.`;
          if (m.type === "assassinate") { s.infamy += 6; t += " The realm calls you a poisoner. +6 infamy."; if (!R.houses[h].war && !BL.isAlly(s, h)) t += BL.declareWar(s, h, 0, { k: "knife" }); } }
      } else t += " Whatever they did to them, they never said your name.";
      lostOp(s, m, `on a mission to ${m.tname}`); ilog(s, t); return say(s, t);
    }
  }
  back(s, m); ilog(s, t); say(s, t);
}
BL.resolveMission = resolveMission; BL.killNow = (s, key, nm) => kill(s, key, nm, false);
function kill(s, key, nm, mind) {
  const R = s.realm, K = s.crown;
  if (key === "heir") { K.heirDead = 1; const old = K.heir; K.heir = "no heir of the body";
    if (K.succ && K.succ.claims.heir) { delete K.succ.claims.heir; for (const h in K.succ.backers) if (K.succ.backers[h] === "heir") K.succ.backers[h] = BL.royalMatch(s) && K.backing === "you" ? "you" : pick(s, Object.keys(K.succ.claims)); }
    chron(s, `${old} died of a sudden fever.`, true); BL.news(s, `${old} is dead.`);
    return `${old} took ill at supper and was dead by morning. The court says fever.${BL.royalMatch(s) ? ` Through ${BL.spouse(s).name}, the line of Caddoc runs to you now.` : ""}`; }
  if (key === "king") { K.king.dies = s.turn + 1; return `${nm} did it. ${K.king.name} won't see another season, and his physicians will call it the cough.`; }
  const id = key.slice(2), r = R.hold[id]; if (!r || !r.lord) return `${nm} found the hall empty.`;
  const old = r.lord.name, mine = r.liege === "you"; if (BL.bodyLies && nm) BL.bodyLies(s, { k: "lord", n: old, sex: r.lord.sex, h: C.HOUSES[r.liege] ? r.liege : null, hold: id, age: r.lord.born != null ? BL.ageNow(s, r.lord.born) : null, by: "you" });   // v8.0.0
  const heir = { name: BL.unlike(s, `${r.lord.sex === "f" ? "Lord" : "Lady"} ${pick(s, C.NAMES[r.lord.sex === "f" ? "m" : "f"])} ${r.lord.house}`, r.lord.sex === "f" ? "m" : "f"), sex: r.lord.sex === "f" ? "m" : "f", traits: chance(s, 0.5) ? [pick(s, Object.keys(C.LORD_TRAITS))] : [], gen: ri(s, 1, 4), op: mine ? 50 : ri(s, 20, 40), opL: ri(s, 30, 55), house: r.lord.house, banner: r.lord.banner };
  if (r.lord.head) heir.head = r.lord.head; if (r.lord.kneeled) heir.kneeled = r.lord.kneeled;
  r.lord = heir;
  chron(s, `${old} of ${hm(id)} died suddenly.`, true); BL.news(s, `${old} of ${hm(id)} is dead.`);
  return `${old} of ${hm(id)} is dead: a fall on the stairs, they say. ${heir.name} holds it now${mine ? `, and swears to you as ${he(heir)} must` : `, less sure of ${his(heir)} liege than ${old} was`}.`;
}
BL.useSecret = function (s, h) {
  const I = s.intr; if (!I.secrets[h]) return "";
  I.secrets[h]--; const W = s.realm.houses[h];
  W.op = clamp(W.op + 20, -100, 100); W.truce = Math.max(W.truce || 0, s.turn + 8);
  if (W.war && chance(s, 0.6)) { BL.endWar(W); chron(s, `House ${HN(h)} made peace rather than see a secret told.`, true); return `A letter to ${C.HOUSES[h].head}, naming what you know. House ${HN(h)} makes peace, and won't march on you for two years.`; }
  return `A quiet word to ${C.HOUSES[h].head} about what you know. House ${HN(h)} becomes very friendly, and won't march on you for two years.`;
};
BL.setGuard = function (s, ref) { if (BL.setWatch) return BL.setWatch(s, ref);
  const I = s.intr; if (!ref) { I.guard = null; return "No one guards you in particular."; }
  const o = opById(s, ref); if (!o || o.away) return "";
  I.guard = ref; return `${o.name} watches your back now. Assassins will have to get past ${him(o)}.`;
};
BL.recallAgent = function (s, h) {
  const n = s.intr.net[h]; if (!n) return ""; delete s.intr.net[h];
  const a = n.ag && s.intr.agents.find(x => x.id === n.ag); if (a) a.planted = null;
  return `${a ? a.name : "Your agent"} comes home from ${h === "church" ? "Kingsreach" : `House ${HN(h)}`}.`;
};
BL.hasIntel = (s, h) => !!(s.intr && (s.intr.net[h] || s.intr.intel[h] > s.turn));

/* ================= adventuring companies ================= */
function newAdv(s) {
  const used = s.intr.advs.map(a => a.name);
  const name = pick(s, C.ADV_NAMES.filter(n => !used.includes(n)).concat(used.length >= C.ADV_NAMES.length ? ["the Nameless Company"] : []));
  const skill = ri(s, 2, 7), size = ri(s, 4, 9);
  return { id: nid(s), name, size, skill, spec: pick(s, Object.keys(C.ADV_SPECS)), fee: Math.round(40 + skill * 18 + size * 6), fame: 0, busy: null, saw: 0, friend: 0 };
}
BL.advTargets = function (s) {
  const out = [];
  for (const k of Object.keys(s.lairs).filter(k => s.lairs[k] === 1)) out.push({ key: "lair:" + k, name: C.CREATURES[k].name, tier: Math.max(1, C.CREATURES[k].rank), spec: "beasts", left: 1, desc: `Kill it and bring back the head. ${C.CREATURES[k].reward * 2} gold or so, and renown.` });
  for (const k in C.RUINS) if (!s.intr.ruins[k] || C.RUINS[k].repeat) out.push({ key: "ruin:" + k, name: C.RUINS[k].name.replace(/^the /, "The ").replace(/^an /, "An "), tier: C.RUINS[k].tier, spec: C.RUINS[k].spec, left: C.RUINS[k].left, desc: C.RUINS[k].desc });
  return out;
};
BL.advOdds = function (s, a, key, withYou) {
  const t = BL.advTargets(s).find(x => x.key === key); if (!t || !a) return 0;
  let p = 0.45 + (a.skill - 4) * 0.07 + (a.size - 6) * 0.025 - (t.tier - 1) * 0.15 + (a.spec === t.spec ? 0.12 : 0) + a.fame * 0.01;
  if (withYou) p += 0.1 + BL.swordRank(s) * 0.04;
  return clamp(p, 0.08, 0.92);
};
BL.hireAdv = function (s, aid, key) {
  initIntrigue(s);
  const a = s.intr.advs.find(x => x.id === +aid); if (!a || a.busy) return "They're busy.";
  const t = BL.advTargets(s).find(x => x.key === key); if (!t) return "";
  if (s.intr.jobs.some(j => j.key === key)) return "Someone is already on that.";
  if (s.gold < a.fee) return `${a.name} want ${fmt(a.fee)} gold up front.`;
  s.gold -= a.fee;
  const j = { id: nid(s), adv: a.id, key, name: t.name, left: t.left, odds: BL.advOdds(s, a, key, false) };
  a.busy = j.id; s.intr.jobs.push(j);
  return `${a.name} take your ${fmt(a.fee)} gold and set out for ${t.name.replace(/^The /, "the ")}. Back in ${t.left} season${t.left > 1 ? "s" : ""}.`;
};
function lootRuin(s, k) {
  const R = C.RUINS[k], out = [];
  if (!R.repeat) s.intr.ruins[k] = 1;
  const g = Math.round((80 + R.tier * 120) * rf(s, 0.7, 1.3)); s.gold += g; out.push(`${fmt(g)} gold`);
  if (R.loot === "lore" && s.origin) { gain(s, { lore: 1 }); out.push("pages of grave-lore (+1 lore)"); }
  if (R.loot === "book") { const left = Object.keys(C.BOOKS).filter(b => !s.books.includes(b)); if (left.length) { const b = pick(s, left); s.books.push(b); out.push(`a scorched copy of ${C.BOOKS[b].name}`); } }
  if (R.loot === "mind" && s.origin && s.hero.mind < 0) s.queue.push("mind_found:chapel");
  if (R.loot === "mind" && !(s.origin && s.hero.mind < 0)) { gain(s, { renown: 3 }); out.push("silver plate from the altar"); }
  if (R.loot === "starfall") { const lost = Object.keys(C.BLADES).find(b => s.crown && s.crown.blades[b] && s.crown.blades[b].at === "lost"); if (lost && chance(s, 0.5)) { s.crown.blades[lost].at = "you"; if (!s.hero.blade) s.hero.blade = lost; out.push(`a sword of starfall iron: ${C.BLADES[lost].name}`); } else { s.gold += 150; out.push("melted glass that jewellers pay for"); } }
  if (R.loot === "wilds") { s.gold += 200; out.push("furs and old gold"); s.flags.wildsSigns = (s.flags.wildsSigns || 0) + 1; const un = Object.keys(C.CREATURES).filter(c => !s.lairs[c] && !C.CREATURES[c].fossil && !C.CREATURES[c].dead); if (un.length) { const c = pick(s, un); s.lairs[c] = 1; out.push(`word of ${C.CREATURES[c].name.toLowerCase()}`); }
    if (s.flags.wildsSigns === 1) chron(s, "Adventurers came back from the Wilds with tales of villages emptied, and tracks that weren't any beast's.", true); }
  return out.join(", ");
}
function resolveJob(s, j, withYou) {
  const I = s.intr, a = I.advs.find(x => x.id === j.adv); I.jobs = I.jobs.filter(x => x !== j);
  if (!a) return "";
  a.busy = null;
  const [k, v] = j.key.split(":");
  const odds = withYou ? j.odds : BL.advOdds(s, a, j.key, false) || j.odds;
  const ok = chance(s, odds); I.st.jobs++; if (ok) I.st.jobsOk++;
  const dead = ok ? (chance(s, 0.35) ? 1 : 0) : ri(s, 1, Math.max(1, Math.ceil(a.size / 2)));
  a.size -= dead;
  let t;
  if (ok) {
    a.fame++;
    if (k === "lair") { const c = C.CREATURES[v]; s.lairs[v] = 2; t = `${cap(a.name)} killed ${theLair(c.name)}. ${gain(s, { gold: c.reward * 2, renown: Math.round(c.renown / 2) })}.`; }
    else t = `${cap(a.name)} came back from ${C.RUINS[v].name}: ${lootRuin(s, v)}.`;
  } else t = `${cap(a.name)} came back from ${jobAt(j)} with nothing${dead ? "" : " but stories"}.`;
  if (dead) t += ` ${dead} of them didn't come back.`;
  if (a.size < 3) { I.advs = I.advs.filter(x => x !== a); t += ` What's left of ${a.name} breaks up.`; chron(s, `${cap(a.name)} broke up after ${jobAt(j)}.`); }
  ilog(s, t); return t;
}
const theLair = n => /^the /i.test(n) ? n.replace(/^The /, "the ") : `the ${X.lcName(n)}`, jobAt = j => /^lair:/.test(j.key || "") ? theLair(j.name) : j.name.replace(/^The /, "the ");   // v7.0.0: "for Dire wolf pack"
// ride out with them yourself: better odds, but they see whatever you do
X.ACT.adventure = function (s, o) {
  const a = s.intr.advs.find(x => x.id === +o.adv), t = BL.advTargets(s).find(x => x.key === o.key);
  if (!a || a.busy || !t || s.gold < Math.round(a.fee / 2)) { say(s, "The company couldn't ride."); return; }
  s.gold -= Math.round(a.fee / 2);
  const j = { id: nid(s), adv: a.id, key: o.key, name: t.name, left: 0, odds: BL.advOdds(s, a, o.key, true) };
  s.intr.jobs.push(j); a.busy = j.id;
  say(s, `You rode out with ${a.name} for ${jobAt(t)} (half their fee, ${fmt(Math.round(a.fee / 2))} gold).`);
  X.openEvent(s, "adv_peril:" + j.id);
};
const _ext = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext) _ext(s, add);
  if (s.intr && s.intr.advs.some(a => !a.busy) && BL.advTargets(s).length) add("adventure", "Ride with adventurers", "Go with a company you hire, into a ruin or after a beast. Better odds and the loot is yours. They see what you do.");
  if (BL.mindRank(s) >= 0) add("train_mind", "Practise the Mind", `In stillness, listening. Rank ${C.RANKS[BL.mindRank(s)]}. People sometimes feel you there.`);
};
X.ACT.train_mind = function (s) {
  const x = ri(s, 26, 40); addMind(s, x); s.hero.mana = Math.max(0, s.hero.mana - 2);
  let t = `You sat with the servants and the guards and listened under the words. +${x} Mind.`;
  if (chance(s, 0.08)) t += ` A kitchen girl dropped a tray and stared at you. ${gain(s, { suspicion: 4 })}.`;
  say(s, t);
};
if (C.ALIBI) { C.ALIBI.adventure = 0.9; C.ALIBI.train_mind = 0.9; }

/* ================= the Mind ================= */
BL.mindRank = s => !s.origin || s.hero.mind == null || s.hero.mind < 0 ? -1 : Math.min(C.MIND_XP.filter(x => s.hero.mind >= x).length - 1, Math.max(0, s.hero.lore));
function addMind(s, n) {
  if (BL.mindRank(s) < 0) return;
  const b = BL.mindRank(s); s.hero.mind += n; const a = BL.mindRank(s);
  if (a > b) { X.sys(s, `[SYSTEM] The Mind: ${C.RANKS[a]} rank. ${C.MIND[a].name}.`); s.stop = s.stop || "rank"; }
  else { const raw = C.MIND_XP.filter(x => s.hero.mind >= x).length - 1; if (raw > a && raw > s.hero.lore && !s.flags.mindLore) { s.flags.mindLore = 1; X.sys(s, `[SYSTEM] Your Mind is ready for ${C.RANKS[raw]} rank, but you lack the lore. Seek it.`); } }
}
// v1.8.3 (Renzio): seeking lore can find the Mind, once your lore is 2+: 8%, +1% a lore point past 2, at most 15%
BL.seekMindChance = s => !s.origin || s.hero.mind == null || s.hero.mind >= 0 || (s.hero.lore || 0) < 2 ? 0 : Math.min(0.15, 0.08 + 0.01 * ((s.hero.lore || 0) - 2));
BL.seekMind = function (s) { const p = BL.seekMindChance(s); if (!p || s.queue.some(q => /^mind_found/.test(q)) || !chance(s, p)) return ""; s.queue.push("mind_found:lore"); return " Something else listens back tonight."; };
BL.addMind = (s, n) => addMind(s, n);
BL.unlockMind = function (s, why) { if (!s.origin || s.hero.mind >= 0) return; s.hero.mind = 0; X.sys(s, "[SYSTEM] A new art: the Mind. E rank, Read thoughts."); chron(s, `Found a second art: the Mind (${why}).`, true); };
// every target the Mind can reach, with the powers that work on it
BL.mindTargets = function (s) {
  const out = [], K = s.court, I = s.intr, r = BL.mindRank(s); if (r < 0) return out;
  const add = (key, name, will, pw, note) => out.push({ key, name, will, powers: pw.filter(p => p <= r), note });
  if (K) {
    for (const k in K.seats) { const c = K.seats[k]; if (c && !c.companion) add("cou:" + k, `${c.name}, your ${BL.seatName(s, k).toLowerCase()}`, 8, [0, 1, 2], c.knows ? "Knows your secret." : ""); }
    for (const k in K.cands) for (const c of K.cands[k] || []) if (c.known.length < c.traits.filter(t => C.COUNCIL_TRAITS[t].hidden).length) add("cand:" + c.id, `${c.name}, would-be ${BL.seatName(s, k).toLowerCase()}`, 8, [0], "");
    for (const w of K.wall) add("wall:" + w.id, `${w.name} of the Pillars`, 10, [0, 1, 2], w.knows ? "Knows your secret." : "");
    for (const w of K.wallC) if (!w.conKnown || !w.flawKnown) add("wc:" + w.id, `${w.name}, a candidate for the Pillars`, 10, [0], "");
    for (const p of K.prisoners) add("pr:" + p.id, `${p.name}, in your cells`, p.kind === "head" ? 14 : 9, p.kind === "head" ? [1, 3] : p.house ? [1] : [], p.kind === "head" ? "A head of house." : "");
  }
  for (const id of BL.sworn(s)) { const L = s.realm.hold[id].lord; if (!L.dominated) add("lord:" + id, `${L.name} of ${hm(id)}`, L.traits.includes("proud") ? 13 : 10, [0, 2, 3], ""); }
  for (const id of BL.schemeTargets(s).filter(x => !(s.siege && s.siege.target === x))) add("foe:" + id, `${s.realm.hold[id].lord.name} of ${hm(id)} (House ${HN(s.realm.hold[id].liege)})`, 11, [3], "");
  const P = I && I.spouse; if (P) add("sp", `${P.name}, your ${P.sex === "f" ? "wife" : "husband"}`, P.traits.includes("dark") ? 15 : 9, [0, 1, 2], P.knows ? "Knows your secret." : "");
  if (I) for (const a of I.agents) if (!a.away && !a.loyalKnown) add("ag:" + a.id, `${a.name}, your agent`, 8, [0], "");
  return out;
};
BL.mindChance = (s, will) => clamp((will * 1.6 - BL.mindRank(s) * 2.5 - s.hero.stats.will * 0.3) / 40, 0.04, 0.6);
BL.useMind = function (s, key, power) {
  const r = BL.mindRank(s), T = BL.mindTargets(s).find(x => x.key === key);
  if (!T || !T.powers.includes(power)) return "That won't work on them.";
  const P = C.MIND[power], PM = BL.mindCost ? BL.mindCost(s, power) : P.mana; if (s.hero.mana < PM) return `Needs ${PM} mana for ${P.name}.`;
  s.hero.mana -= PM; addMind(s, 6 + power * 6);
  const SG = Math.round(20 * (BL.mPow ? BL.mPow(s, "mind", 2) : 1));   // v1.8.4: Suggestion grows with mastery
  const felt = chance(s, BL.mindChance(s, T.will) + (power === 3 ? 0.1 : 0));
  const K = s.court, R = s.realm, [k, v] = key.split(":");
  let t = "";
  const who = T.name.split(",")[0].replace(/ of .*$/, "");
  if (power === 0) {
    if (k === "cou" || k === "cand") { const c = k === "cou" ? K.seats[v] : Object.values(K.cands).flat().find(x => x.id === +v); for (const tr of c.traits) if (!c.known.includes(tr)) c.known.push(tr); t = `You listen under ${c.name}'s words: ${c.traits.length ? c.traits.map(x => C.COUNCIL_TRAITS[x].name.toLowerCase()).join(", ") : "nothing hidden there; what you see is who they are"}. And ${he(c)} thinks of you ${c.op >= 75 ? "very well" : c.op >= 50 ? "well enough" : c.op >= 30 ? "warily" : "badly"} (about ${Math.round(c.op)}).`; }
    else if (k === "wall" || k === "wc") { const w = k === "wall" ? BL.wallById(s, +v) : K.wallC.find(x => x.id === +v); w.conKnown = 1; w.flawKnown = 1; (w.found = w.found || []).push({ by: "Their mind", t: `${C.CONSCIENCE[w.con].name.toLowerCase()}; ${w.flaw === "none" ? "no flaw" : C.FLAWS[w.flaw].name.toLowerCase()}` }); t = `${w.name}'s mind is plain as a blade: ${C.CONSCIENCE[w.con].name.toLowerCase()}, ${w.flaw === "none" ? "no flaw worth naming" : C.FLAWS[w.flaw].name.toLowerCase()}.`; }
    else if (k === "lord") { const L = R.hold[v].lord; L.read = s.turn; if (L.op < 30) L.watched = s.turn + 4; t = `${L.name} smiles at you and thinks ${L.op >= 60 ? "well of you, mostly" : L.op >= 40 ? "about his harvest, his debts, and how far you can be trusted" : L.op >= 25 ? "about the lords who'd pay more for his sword" : "about your death"}.${L.op < 30 ? " Your spymaster watches him now." : ""}`; }
    else if (k === "sp") { const p = I0(s).spouse; p.known = p.traits.slice(); t = `${p.name} thinks of you ${p.bond >= 60 ? "with real warmth" : p.bond >= 35 ? "as a partner, and a stranger" : "coldly"}. ${p.traits.includes("dark") ? "And under it, dreams like yours: graves, and something listening." : ""}`.trim(); }
    else if (k === "ag") { const a = I0(s).agents.find(x => x.id === +v); a.loyalKnown = 1; t = `${a.name} is ${a.loyal >= 65 ? "yours, as far as anyone is" : a.loyal >= 45 ? "loyal while the silver comes" : "already wondering who'd pay more"}.`; }
  } else if (power === 1) {
    if (k === "pr") { const p = K.prisoners.find(x => x.id === +v); if (p.house) { I0(s).intel[p.house] = s.turn + 12; I0(s).secrets[p.house] = (I0(s).secrets[p.house] || 0) + 1; t = `You walk through ${p.name}'s memories: House ${HN(p.house)}'s councils, its plans, and one thing they'd pay to keep buried.`; } else t = `${p.name}'s memories are small and sad. Nothing you can use.`; }
    else { const o = k === "cou" ? K.seats[v] : k === "wall" ? BL.wallById(s, +v) : I0(s).spouse; t = `You look through ${o.name}'s memories. ${o.knows ? `${cap(he(o))} knows what you are.` : `${cap(he(o))} has never seen what you are.`}`; }
  } else if (power === 2) {
    const o = k === "cou" ? K.seats[v] : k === "wall" ? BL.wallById(s, +v) : k === "sp" ? I0(s).spouse : k === "lord" ? R.hold[v].lord : null;
    if (o && o.knows && k !== "lord") { o.knows = 0; if (k === "wall") o.sawWhy = null; t = `You reach into ${o.name}'s memory and turn the night ${he(o)} saw you into a bad dream. ${cap(he(o))} no longer knows.`; }
    else if (k === "lord") { o.op = clamp(o.op + SG, 0, 100); t = `${o.name} leaves your hall thinking it was ${his(o)} own idea to love you. Opinion +${SG}.`; }
    else if (k === "sp") { o.bond = clamp(o.bond + Math.round(SG * 0.75), 0, 100); t = `${o.name} feels a warmth for you that wasn't there yesterday.`; }
    else if (o) { if (o.op != null) o.op = clamp(o.op + SG, 0, 100); if (o.bond != null) o.bond = clamp(o.bond + Math.round(SG * 0.6), 0, 100); t = `${o.name} feels better about you than ${he(o)} can explain.`; }
  } else if (power === 3) {
    if (k === "lord") { const L = R.hold[v].lord; L.dominated = 1; L.op = 100; if (!L.traits.includes("loyal")) L.traits.push("loyal"); t = `${L.name}'s will folds like wet paper. ${cap(he(L))} will never turn against you, and ${his(L)} eyes are a little empty now.`; chron(s, `Bent the will of ${L.name}.`); }
    else if (k === "foe") { const r2 = R.hold[v], old = r2.liege; r2.liege = "you"; r2.lord.op = 90; r2.lord.dominated = 1; R.houses[old].op -= 20; t = `${r2.lord.name} rides home from a parley and tells ${his(r2.lord)} household they serve you now. ${hm(v)} is yours.`; chron(s, `${r2.lord.name} of ${hm(v)} swore to you, and no one knows why.`, true); BL.checkHighLord(s); }
    else if (k === "pr") { const p = K.prisoners.find(x => x.id === +v), h = p.house; K.prisoners = K.prisoners.filter(x => x !== p);
      if (h && BL.houseHoldings(s, h).length) { for (const id of BL.houseHoldings(s, h)) { const r2 = R.hold[id]; r2.liege = "you"; if (!r2.lord) r2.lord = { name: p.name, sex: p.sex || "m", traits: ["loyal"], gen: 4, op: 70, opL: 0, house: HN(h), banner: C.HOUSES[h].banner, head: h }; r2.lord.op = Math.max(r2.lord.op, 55); r2.lord.kneeled = h; } BL.endWar(R.houses[h]); chron(s, `${p.name} went home from your cells and House ${HN(h)} knelt.`, true); BL.checkHighLord(s); t = `You send ${p.name} home with your will where ${his(p)} own used to be. Within the month, House ${HN(h)} kneels to you.`; }
      else t = `${p.name} walks out of your cells, empty-eyed. It was a waste.`; }
  }
  if (felt) {
    // v1.8.4 (Renzio): most people don't believe in magic; only those who know what it is (the Church, witches, the old blood, anyone who knows your secret) can name it
    const ob = k === "cou" ? K.seats[v] : k === "wall" ? BL.wallById(s, +v) : k === "sp" ? I0(s).spouse : k === "lord" ? R.hold[v] && R.hold[v].lord : null;
    const knows = BL.mindKnows ? BL.mindKnows(s, ob, k) : true, n = s.suspicion >= 60 ? 9 : 5;
    t += knows ? ` ${cap(who)} felt something cold in ${power >= 2 ? "their head" : "the room"}, and knew what it was. ${gain(s, { suspicion: n })}.` : ` ${cap(who)} felt uneasy around you, and couldn't say why.`;
    if (k === "lord") R.hold[v].lord.op = clamp(R.hold[v].lord.op - (power === 3 ? 0 : 12), 0, 100);
    if (k === "sp") I0(s).spouse.bond = clamp(I0(s).spouse.bond - 10, 0, 100);
    if (k === "cou" && K.seats[v]) K.seats[v].op = clamp(K.seats[v].op - 10, 0, 100);
    if (k === "wall") { const w = BL.wallById(s, +v); if (w) w.bond = clamp(w.bond - 8, 0, 100); }
    if (k === "foe" && power === 3) t += " The Church hears of a lord who changed sides with no price paid.";
  }
  return t;
};
const I0 = s => s.intr;

/* ================= hooks into the rest ================= */
BL.rentFactor("spouse", "Your spouse", (s, id) => {
  const p = BL.spouse(s);
  return p && s.realm.hold[id].liege === "you" && !s.realm.hold[id].lord ? 1 + (p.focus === "household" ? BL.spouseSkill(s) * 0.01 : 0) + (p.traits.includes("shrewd") ? 0.04 : 0) : 1;
});
const _obs = BL.onBattleStart;
BL.onBattleStart = function (s, b) {
  if (_obs) _obs(s, b);
  const p = BL.spouse(s); if (p && p.traits.includes("martial") && !b.led) { b.morale.you += 6; b.log.push(`${p.name} rides with your reserve, and your men cheer ${him(p)}.`); }
  const id = b.war && b.war.id, h = id && s.realm.hold[id] ? s.realm.hold[id].liege : null;
  if (!b.known && ((h && BL.hasIntel(s, h)) || (id && s.intr && s.intr.scouted[id] > s.turn))) { b.known = 1; b.log.push(`Your agents told you how they'd fight: ${C.TACTICS[b.tThem].name.toLowerCase()}.`); }
};
// your in-laws come when you call the banners
const _mu = BL.muster;
BL.muster = function (s) {
  const out = _mu(s), h = BL.spouseHouse(s);
  if (h && BL.isAlly(s, h) && s.realm.houses[h].op >= 50 && !BL.crownHouse(s, h)) { const n = Math.round(BL.houseStrength(s, h) * 0.08); if (n > 0) out.push({ from: C.HOUSES[h].seat, name: `House ${HN(h)} (kin by marriage)`, lord: null, men: n, full: n, q: C.HOUSES[h].q || 1, op: 100, answer: "comes", cost: 0, turn: 0, harvest: false, ally: 1 }); }
  return out;
};
BL.acclaimNeed = (s, n) => BL.royalMatch(s) ? n - 1 : n;
// a dead heir can't claim anything
const _ss = BL.startSuccession;
BL.startSuccession = function (s) {
  _ss(s); const K = s.crown, S = K.succ;
  if (S && K.house==="caddoc" && K.heirDead && S.claims.heir) { delete S.claims.heir; const left = Object.keys(S.claims); if (!left.length) { S.claims[K.house] = { name: C.HOUSES[K.house] ? C.HOUSES[K.house].head : "a cousin of the old king", house: K.house }; left.push(K.house); } for (const h in S.backers) if (S.backers[h] === "heir") { const x = BL.sideFor(s, h, S.claims); S.backers[h] = x.c; if (S.why) { delete S.why[h]; if (x.t) S.why[h] = x.t; } } }
};
// a siege you've scouted holds out a season less
const _ho = BL.holdoutBonus;
BL.holdoutBonus = (s, id) => (_ho ? _ho(s, id) : 0) - (s.intr && s.intr.scouted[id] > s.turn ? 1 : 0);
// the Church: the royal road needs the Hierarch
const _cs = BL.crownSeason;
BL.crownSeason = function (s) {
  const K = s.crown;
  if (K && BL.royalMatch(s) && K.heirDead && K.house === "caddoc" && (K.vacant ? K.inherit && !K.succ && !K.offered && !(K.offerAt > s.turn) : s.turn >= K.king.dies) && s.title < 6) { K.vacant = 1; K.offered = 1; s.queue.unshift("royal_inherit"); }
  if (_cs) _cs(s);
};

/* ================= each season ================= */
function intrigueSeason(s) {
  initIntrigue(s); const I = s.intr, R = s.realm;
  if (s.title >= 4) {
    if (!I.spouse && (!I.matches.length || s.season === 0)) refreshMatches(s);
    refreshRecruits(s);
    // wages for agents
    const w = BL.agentWages(s);
    if (w) { if (s.gold >= w) { s.gold -= w; } else { for (const a of I.agents) a.loyal = clamp(a.loyal - 8, 0, 100); say(s, "You couldn't pay your agents. They noticed."); } }
    for (const h in I.wary) { I.wary[h] = Math.max(0, I.wary[h] - 0.01); if (!I.wary[h]) delete I.wary[h]; }
    // missions
    for (const m of I.missions.slice()) { m.left--; if (m.left <= 0) { I.missions = I.missions.filter(x => x !== m); resolveMission(s, m); } }
    // the standing network
    for (const h in I.net) {
      const n = I.net[h], a = n.ag && I.agents.find(x => x.id === n.ag);
      if (n.ag && !a) { delete I.net[h]; continue; }
      if (h === "church") { s.suspicion = clamp(s.suspicion - 2, 0, 100); }
      else { if (!houseLive(s, h)) { BL.recallAgent(s, h); continue; } I.intel[h] = s.turn + 2; if (chance(s, 0.06 + (a ? a.skill * 0.01 : 0.04))) { I.secrets[h] = (I.secrets[h] || 0) + 1; ilog(s, `Your agent in House ${HN(h)} sent word of something they'd pay to keep quiet.`); } }
      // a planted agent can be found out
      const risk = clamp(0.05 + (C.HOUSE_WATCH[h] || 0) * 0.3 - (a ? a.skill * 0.005 : 0), 0.01, 0.1);
      if (chance(s, risk)) {
        delete I.net[h]; if (a) I.agents = I.agents.filter(x => x !== a);
        const talks = a ? chance(s, clamp((70 - a.loyal) / 80, 0.05, 0.8)) : chance(s, 0.3);
        let t = `Your agent in ${h === "church" ? "the Church" : `House ${HN(h)}`}${a ? `, ${a.name},` : ""} was found out.`;
        if (talks) { if (h === "church") { t += ` ${gain(s, { suspicion: 12 })}.`; church(s, -8); } else { R.houses[h].op -= 15; t += ` And talked. House ${HN(h)}'s opinion of you -15.`; } }
        say(s, t); ilog(s, t);
      }
    }
    // their spies in your court
    const hostile = Object.keys(C.HOUSES).filter(h => houseLive(s, h) && (R.houses[h].war || R.houses[h].op < -20) && !I.moles.some(m => m.house === h));
    if (hostile.length && chance(s, 0.05 + hostile.length * 0.01)) { const h = pick(s, hostile), who = fresh(s); I.moles.push({ id: nid(s), house: h, since: s.turn, name: who, cover: BL.coverFor(pick(s, C.AGENT_COVERS), C.NAMES.f.includes(who.split(" ")[0]) ? "f" : "m") }); }
    for (const m of I.moles.slice()) {
      const p = BL.spouse(s), catchP = clamp(0.08 + (s.court && s.court.seats.spymaster ? BL.seatWork(s, "spymaster") * 0.035 : 0) + (p && p.focus === "shadows" ? BL.spouseSkill(s) * 0.02 : 0) + (BL.watcher && BL.watcher(s) ? 0.06 + BL.watcher(s).skill * 0.01 : 0), 0.05, 0.7);
      if (chance(s, catchP)) { I.st.moles++; I.moles = I.moles.filter(x => x !== m); s.queue.push("mole_caught:" + m.id); I.caught = I.caught || []; I.caught.push(m); }
      else { R.houses[m.house].op -= 0.5; if (s.origin && !(s.crown && s.crown.revealed) && chance(s, 0.25)) gain(s, { suspicion: 2 }); if (BL.atWar(s).includes(m.house)) I.intelOnYou = s.turn; }
    }
    // assassins sent against you
    const foes = BL.atWar(s).filter(h => houseLive(s, h));
    if (foes.length && chance(s, 0.03 * foes.length) && !s.queue.some(q => /^assassin/.test(q))) { I.st.assassins++; const hf = pick(s, foes), wa = BL.watcher && BL.watcher(s);
      // v1.8.16: an agent watching the household may catch the knife at the gate; and sometimes the knife is for your family
      if (wa && chance(s, clamp(0.25 + wa.skill * 0.05, 0.25, 0.75))) { I.st.foiled = (I.st.foiled || 0) + 1; R.houses[hf].op -= 3; say(s, `${wa.name}, watching your household, caught a man with a knife at the kitchen door. House ${C.HOUSES[hf].name} sent him.`); }
      else if (BL.hasFamily && BL.hasFamily(s) && chance(s, 0.35)) s.queue.push(`assassin_kin:${hf}:${BL.heir && BL.heir(s) && (!BL.spouse(s) || BL.absent(BL.spouse(s)) || chance(s, 0.6)) ? "heir" : "spouse"}`);
      else s.queue.push("assassin:" + hf); }
    // the spouse
    const p = I.spouse && !I.spouse.gone ? I.spouse : null;   // v7.10.0: gone home, they do nothing for you and see nothing
    if (p) {
      p.bond = clamp(p.bond + (p.traits.includes("cold") ? -0.3 : 0.3), 0, 100);
      if (p.focus === "court") for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (L.op < 60) L.op = clamp(L.op + 0.3 + BL.spouseSkill(s) * 0.05, 0, 100); }
      if (p.traits.includes("gentle")) lordsOp(s, 0.2);
      if (p.traits.includes("pious")) church(s, 0.4);
      const kf = p.house && BL.kinFloor ? BL.kinFloor(s, p.house) : 25;
      if (p.house && !R.houses[p.house].war && kf != null) { R.houses[p.house].op = Math.max(R.houses[p.house].op, kf); R.houses[p.house].truce = Math.max(R.houses[p.house].truce || 0, s.turn + 2); }
      if (!p.knows && s.origin && !(s.crown && s.crown.revealed) && (s.suspicion >= 25 || BL.did(s, "train_art") || (s.night && s.night.rode)) && !s.queue.includes("spouse_suspects") && chance(s, p.traits.includes("dark") ? 0.12 : 0.05)) s.queue.push("spouse_suspects");
      if (p.knows && s.origin) s.suspicion = clamp(s.suspicion - (p.bond >= 60 ? 1 : 0), 0, 100);
    }
  }
  // adventuring companies drift in and out (from Captain)
  if (s.title >= 2) {
    if (I.advs.length < 3 && (s.season === 0 || !I.advs.length)) I.advs.push(newAdv(s));
    for (const j of I.jobs.slice()) if (j.left > 0) { j.left--; if (j.left <= 0) say(s, resolveJob(s, j, false)); }
    for (const a of I.advs) if (!a.busy && a.size < 9 && chance(s, 0.2)) a.size++;
    for (const a of I.advs.slice()) if (a.saw && !a.friend && !a.paid && chance(s, 0.15)) { a.paid = 1; s.queue.push("adv_talk:" + a.id); }
  }
  // the Mind can be found
  if (s.origin && s.hero.mind < 0 && s.hero.lore >= 2 && s.title >= 1 && chance(s, 0.03) && !s.queue.some(q => /^mind_found/.test(q))) s.queue.push("mind_found:" + (I.spouse && I.spouse.traits.includes("dark") && I.spouse.knows ? "spouse" : "companion"));
  if (s.origin && s.hero.mind < 0 && I.spouse && I.spouse.traits.includes("dark") && I.spouse.knows && chance(s, 0.2) && !s.queue.some(q => /^mind_found/.test(q))) s.queue.push("mind_found:spouse");
}
const _cos = BL.courtSeason;
BL.courtSeason = function (s) { if (_cos) _cos(s); intrigueSeason(s); };
BL.intrigueSeason = intrigueSeason;

/* ================= events ================= */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const arg = s => s.evArg && s.evArg[0];
const SP = s => s.intr.spouse;
ev({ id: "royal_inherit", valid: s => s.title < 6 && BL.royalMatch(s), title: "The crown passes to you",
  text: s => `${s.crown.king.name} is dead, and his son went before him. The crown of Thalmere passes through ${SP(s).name} to you. ${BL.hierarch(s)} ${(s.crown.revealed ? BL.churchCrowns(s) : (BL.churchOp(s) >= -20 || BL.hierWillCrown(s)) && s.suspicion < 70) ? "will anoint you both." : "hesitates: the Church does not trust you."}`,
  choices: [
    { t: "Be crowned beside your spouse", req: s => s.crown && s.crown.revealed ? BL.churchCrowns(s) ? null : "The Church won't crown you." : (BL.churchOp(s) < -20 && !BL.hierWillCrown(s)) || s.suspicion >= 70 ? "The Church won't crown you." : null, go(s, h) { BL.becomeKing(s, false); chron(s, `Crowned beside ${SP(s).name}, by right of marriage.`, true); return `No war, no siege: the great houses kneel to the blood of Caddoc, and to you. ${h.gain(s, { renown: 30 })}.`; } },
    { t: "Take the crown yourself", hint: "The Church will never forgive it.", go(s, h) { BL.becomeKing(s, true); s.crown.church.op -= 30; return `You set it on your own head. ${h.gain(s, { infamy: 15, renown: 15 })}.`; } },
    { t: "Not yet", hint: "They'll ask again in a year. In two, somebody else will ask.", go(s) { s.crown.offered = 0; s.crown.offerAt = s.turn + 4; s.crown.inherit = 1; return `The throne waits. Others won't. You'll be asked again in ${BL.dateAt(s, s.turn + 4)}.`; } }] });
ev({ id: "spouse_suspects", valid: s => !!(s.intr && SP(s) && !SP(s).knows), title: s => `${SP(s).name} is watching you`,
  text: s => { const p = SP(s); return `${p.name} was awake when you came to bed, and smelled the grave-dirt on you. "Where do you go?" ${p.traits.includes("dark") ? `${cap(he(p))} doesn't sound afraid. ${cap(he(p))} sounds curious.` : p.traits.includes("pious") ? `${cap(he(p))} is holding ${his(p)} prayer beads.` : ""} (Bond ${Math.round(p.bond)}.)`; },
  choices: s => { const p = SP(s); return [
    { t: "Tell them the truth", hint: "A gamble, on your bond and who they are. Some would write home.", go(s2, h) { const ch = clamp(0.2 + p.bond / 100 + (p.traits.includes("dark") ? 0.6 : 0) - (p.traits.includes("pious") ? 0.35 : 0) + s2.hero.stats.presence * 0.015, 0.05, 0.97);
      if (h.chance(s2, ch)) { p.knows = 1; p.bond = clamp(p.bond + 10, 0, 100); return p.traits.includes("dark") ? `${p.name} takes your cold hand. "I've dreamed of them too. All my life."` : `${p.name} is quiet a long time. Then: "Then I'll be your alibi."`; }
      p.bond = clamp(p.bond - 25, 0, 100); church(s2, -6); return `${p.name} doesn't scream. ${cap(he(p))} just won't share your bed again, and writes long letters home. ${h.gain(s2, { suspicion: 12 })}.`; } },
    { t: "Lie", hint: "Cunning.", go(s2, h) { if (h.chance(s2, clamp(0.3 + s2.hero.stats.cunning * 0.035, 0.2, 0.9))) { p.bond = clamp(p.bond - 3, 0, 100); return `"Dice, and a woman who sells wine after hours." ${cap(he(p))} believes you, or wants to.`; } p.bond = clamp(p.bond - 12, 0, 100); return `${cap(he(p))} knows a lie. Not what's under it. ${h.gain(s2, { suspicion: 5 })}.`; } },
    { t: "Make them forget", hint: `The Mind, Suggestion (C). 12 mana. ${p.traits.includes("dark") ? "Worse than even odds" : "It usually works"}; if they feel it, they won't forgive it.`, req: s2 => BL.mindRank(s2) < 2 ? "Needs the Mind at C." : s2.hero.mana < 12 ? "Needs 12 mana." : null, go(s2, h) { s2.hero.mana -= 12; addMind(s2, 12); if (h.chance(s2, p.traits.includes("dark") ? 0.4 : 0.85)) return `${p.name} blinks. "I was saying something." You kiss ${him(p)} and say it can wait.`; p.bond = clamp(p.bond - 20, 0, 100); return `${p.name} feels you in ${his(p)} head and pulls back, white-faced. ${h.gain(s2, { suspicion: 10 })}.`; } }]; } });
ev({ id: "mole_caught", valid: s => !!(s.intr.caught || []).find(m => m.id === +arg(s)), title: "A spy in your household",
  text: s => { const m = s.intr.caught.find(x => x.id === +arg(s)); return `Your people caught ${m.name}, ${m.cover} in your household, copying your letters for House ${HN(m.house)}.`; },
  choices: s => { const m = s.intr.caught.find(x => x.id === +arg(s)); const done = () => { s.intr.caught = s.intr.caught.filter(x => x !== m); }; return [
    { t: "Turn them", hint: "Feed House " + HN(m.house) + " lies, and learn what they ask about.", go(s2) { done(); s2.intr.net[m.house] = s2.intr.net[m.house] || { ag: null, lvl: 1, since: s2.turn, double: 1 }; s2.realm.houses[m.house].op += 3; return `${m.name} keeps writing to House ${HN(m.house)}, only now you write the letters. And their replies tell you plenty.`; } },
    { t: "Hang them", go(s2, h) { done(); s2.realm.houses[m.house].op -= 5; return `${m.name} hangs from your gatehouse. ${h.gain(s2, { infamy: 1, renown: 1 })}.`; } },
    { t: "Send them back with a message", go(s2) { done(); s2.realm.houses[m.house].op += 6; return `${m.name} rides home with your compliments. House ${HN(m.house)} is embarrassed, and a little afraid.`; } }]; } });
ev({ id: "assassin", valid: s => !!C.HOUSES[arg(s)], title: "A knife in the dark",
  text: s => `A servant you don't know brings wine to your chamber, and his hand isn't steady. House ${HN(arg(s))} wants you dead.`,
  choices: s => { const g = BL.bestOn ? BL.bestOn(s, "you") : null, odds = g ? BL.guardOdds(s, "you") : 0; return [
    ...(g ? [{ t: `${g.name} is already there`, hint: `${Math.round(odds * 100)}%: your Pillars at your side.`, go(s2, h) { s2.realm.houses[arg(s2)].op -= 5;
      if (h.chance(s2, odds)) { g.bond = clamp((g.bond || 0) + 5, 0, 100); if (BL.bookDeed) BL.bookDeed(s2, g, `Killed an assassin of House ${C.HOUSES[arg(s2)].name} before the cup reached you.`); return `${g.name} had been watching him all evening. He's dead before the cup reaches you.`; }
      return `He's quicker than ${g.name} thought. The knife opens your arm before ${g.sex === "f" ? "she" : "he"} drags him down. ${h.gain(s2, { hp: -Math.round(BL.maxHp(s2) * 0.15) })}.`; } }] : []),
    { t: "Fight him", go(s2, h) { h.fight(s2, "bandit", 1, "He drops the cup and comes at you with a knife.", "assassin"); return ""; } },
    { t: "Throw the wine in his face and shout for the guard", hint: "Agility.", go(s2, h) { if (h.chance(s2, 0.4 + s2.hero.stats.agility * 0.025)) return "The guard drags him off. Under questioning he names who paid him."; return `He cuts you before the guard comes. ${h.gain(s2, { hp: -Math.round(root.BL.maxHp(s2) * 0.3) })}.`; } }]; },
  after: (s, h, r) => r === "won" ? `He won't be paid. ${h.gain(s, { renown: 2 })}.` : `He got away, and left a cut that won't heal clean. ${h.gain(s, { hp: -10 })}.` });
ev({ id: "adv_peril", valid: s => !!s.intr.jobs.find(j => j.id === +arg(s)), title: s => { const j = s.intr.jobs.find(x => x.id === +arg(s)); return `Into ${j.name.replace(/^The /, "the ")}`; },
  text: s => { const j = s.intr.jobs.find(x => x.id === +arg(s)), a = s.intr.advs.find(x => x.id === j.adv); return `Deep in, the torches gutter. Something moves in the dark ahead, more of them than you were told, and ${a.name} look to you. About ${Math.round(j.odds * 100)}% that this goes well as it stands.`; },
  choices: s => { const j = s.intr.jobs.find(x => x.id === +arg(s)), a = s.intr.advs.find(x => x.id === j.adv); return [
    { t: "Fight it out like the rest of them", go(s2) { return resolveJob(s2, j, true); } },
    { t: "Call the dead out of the dark", hint: `Much better odds. ${a.friend ? "They're your friends; they'll keep it quiet." : "They'll see it."}`, show: s2 => BL.artRank(s2) >= 1 && BL.hollowCount(s2) > 0, req: s2 => s2.hero.mana < 8 ? "Needs 8 mana." : null, go(s2, h) { s2.hero.mana -= 8; X.addNecro(s2, 10); j.odds = clamp(j.odds + 0.3, 0, 0.95); if (!a.friend) a.saw = 1; const t = resolveJob(s2, j, true); return `Your dead come up out of the floor and do the work. ${t}${a.friend ? "" : ` ${cap(a.name)} won't stop staring at you.`}`; } },
    { t: "Turn back", go(s2) { s2.intr.jobs = s2.intr.jobs.filter(x => x !== j); a.busy = null; return `You lead them out. ${cap(a.name)} grumble, but they're alive.`; } }]; } });
ev({ id: "adv_talk", valid: s => !!s.intr.advs.find(a => a.id === +arg(s)), title: s => `${cap(s.intr.advs.find(a => a.id === +arg(s)).name)} have been talking`,
  text: s => `In a tavern in Harrowgate, ${s.intr.advs.find(a => a.id === +arg(s)).name} tell anyone who buys a round about the lord who called the dead out of the floor.`,
  choices: s => { const a = s.intr.advs.find(x => x.id === +arg(s)); return [
    { t: "Pay them to stop", hint: "150 gold.", req: s2 => s2.gold < 150 ? "Not enough gold." : null, go(s2, h) { s2.gold -= 150; a.friend = 1; return `They take the purse and swear they were only joking. ${h.gain(s2, { suspicion: 3 })}.`; } },
    { t: "Make them yours", hint: "Presence. They could be your friends: they've seen worse than you.", go(s2, h) { if (h.chance(s2, 0.3 + s2.hero.stats.presence * 0.025)) { a.friend = 1; a.fame += 2; return `You buy the next round yourself and tell them the rest. They laugh, and then they don't, and then they swear to you.`; } return `They don't trust you. ${h.gain(s2, { suspicion: 9 })}.`; } },
    { t: "Make sure they never talk again", hint: "Infamy, and a little suspicion.", go(s2, h) { s2.intr.advs = s2.intr.advs.filter(x => x !== a); s2.hollow.skeleton += a.size; return `${cap(a.name)} don't come back from their next job. ${a.size} more stand in the Hollow. ${h.gain(s2, { infamy: 5, suspicion: 4 })}.`; } }]; } });
ev({ id: "mind_found", valid: s => s.origin && s.hero.mind < 0, title: "Another door",
  text: s => { const w = arg(s); const c = s.companion && s.companion.alive ? s.companion.name : "a voice in the dark";
    return w === "lore" ? `You sit in the dark for the grave-craft, and tonight the voice says something else. "You hear them, don't you? The living. What they think when they smile at you." You have. You thought it was the lack of sleep. "It's another door," the voice says. "Older than the graves. Open it."` : w === "chapel" ? "The adventurers brought back a silver circlet from the Still Chapel. When you put it on, the room fills with whispering: the cook worrying about her son, the guard thinking of dice, your steward counting what he's stolen. You take it off. You can still hear them, faintly." :
      w === "spouse" ? `${SP(s).name} takes your hand in the dark. "Don't speak. Listen." And you hear ${his(SP(s))} thoughts, as clear as words. "The Vaels have always had this," ${he(SP(s))} says aloud. "Now you do."` :
      `${c} looks at you oddly over the fire. "You've been hearing things, haven't you? Thoughts that aren't yours." You have. You thought it was madness. "It's an art," ${c} says. "Older than the grave-craft. Shall I show you?"`; },
  choices: [{ t: "Open the door", go(s, h) { BL.unlockMind(s, arg(s) === "chapel" ? "the Still Chapel" : arg(s) === "spouse" ? "the old blood" : arg(s) === "lore" ? "seeking lore" : "your teacher"); return `A second art: the Mind. Practise it as your season's action; use it from the Hero tab.`; } },
    { t: "Close it", hint: "One damned art is enough.", go: () => "You put it away. It may knock again." }] });

BL._evmap = null;   // rebuild the event map with these events
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
