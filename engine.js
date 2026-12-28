/* Bloodline engine: rules only, no DOM. Runs in the browser (window.BL) and in node (require) for sims.
   All state is plain JSON so it can be saved; interactive steps live in s.pending with string handler ids. */
(function (root) {
const C = root.BLC || (typeof require !== "undefined" ? require("./content.js") : null);
const BL = {};
BL.VERSION = "9.0.0";
BL.SAVE_V = 2;
let EVENTS = null;
const events = () => EVENTS || (EVENTS = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []));

/* ---------- random (seeded, stored in the save) ---------- */
function rnd(s) { let t = (s.rng = (s.rng + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (s, a, b) => a + Math.floor(rnd(s) * (b - a + 1));
const rf = (s, a, b) => a + rnd(s) * (b - a);
const chance = (s, p) => rnd(s) < p;
const pick = (s, arr) => arr[Math.floor(rnd(s) * arr.length)];
function wpick(s, list) { let tot = 0; for (const [, w] of list) tot += Math.max(0, w); let r = rnd(s) * tot; for (const [v, w] of list) { r -= Math.max(0, w); if (r <= 0) return v; } return list[list.length - 1][0]; }
function gauss(s) { let u = 0, v = 0; while (!u) u = rnd(s); while (!v) v = rnd(s); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sig = x => 1 / (1 + Math.exp(-x));
const fmt = n => Math.round(n).toLocaleString("en-US");
// v2.8.23: a name inside a sentence: "The White Stag of the Hoarfells" -> "the White Stag of the Hoarfells" (was "the white stag of
// the hoarfells"); a plain name with no other capitals ("Dire wolves") is lower-cased as before
const lcName = n => { n = String(n || ""); return /^(The|A|An) /.test(n) ? n.replace(/^(The|A|An) /, m => m.toLowerCase()) : /\s[A-Z]/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1).toLowerCase(); };
const theName = n => { const l = lcName(n); return /^(the|a|an) /.test(l) ? l : "the " + l; };
BL.fmt = fmt;

/* ---------- derived values ---------- */
const has = (s, t) => s.hero.traits.includes(t);
const rankOf = (xp, table) => { let r = 0; for (let i = 0; i < table.length; i++) if (xp >= table[i]) r = i; return r; };
BL.swordRank = s => rankOf(s.hero.sword, C.SWORD_XP);
BL.artRankRaw = s => rankOf(s.hero.necro, C.ART_XP);
BL.artRank = s => s.origin ? Math.min(BL.artRankRaw(s), s.hero.lore) : -1;
BL.loreLevel = pts => rankOf(pts, C.LORE_NEED);
BL.genLevel = s => rankOf(s.hero.gen, C.GEN_XP) + 1;
BL.maxHp = s => { const h = s.hero; let m = 22 + h.stats.might * 2 + (has(s, "strong") ? 6 : 0) + (has(s, "hardy") ? 4 : 0) + 3 * (BL.swordRank ? BL.swordRank(s) : 0); return Math.round(m * (1 - 0.1 * Math.min(3, h.wounds)) * (s.start === "winter" ? 1.1 : 1)); };   // v3.3.4 (Renzio: "my health feels very low"): +3 a sword rank (S +15)
BL.maxMana = s => s.origin ? 6 + s.hero.stats.arcana * 2 + Math.max(0, BL.artRank(s)) * 8 + (C.ORIGINS[s.origin].mana || 0) : 0;
BL.dominion = s => s.origin ? Math.round((5 + s.hero.stats.will) * C.DOMINION_MULT[Math.max(0, BL.artRank(s))] * (BL.hasBuilding && s.realm && BL.hasBuilding(s, "crypt") ? 1.1 : 1)) : 0;
BL.hollowUsed = s => { let u = 0; for (const k in C.HOLLOW) u += (s.hollow[k] || 0) * C.HOLLOW[k].dom; for (const c of s.hollow.creatures) u += C.CREATURES[c.key].dom; return u; };
BL.hollowCount = s => { let n = 0; for (const k in C.HOLLOW) n += s.hollow[k] || 0; return n + s.hollow.creatures.length; };
BL.hollowPower = s => { let p = Math.min(s.hollow.armSk || 0, s.hollow.skeleton || 0) * C.ARM_DEAD.skeleton + Math.min(s.hollow.armGh || 0, s.hollow.ghoul || 0) * C.ARM_DEAD.ghoul; for (const k in C.HOLLOW) p += (s.hollow[k] || 0) * C.HOLLOW[k].power; for (const c of s.hollow.creatures) p += C.CREATURES[c.key].power; return p; };
BL.men = s => s.companies.reduce((a, c) => a + c.men, 0);
BL.menOf = (s, cls) => s.companies.filter(c => C.UNITS[c.type].cls === cls).reduce((a, c) => a + c.men, 0);
const houseWage = c => c.band || c.levy ? 0 : c.house ? 0.8 : 1;   // v0.6.8: household men are paid less than sellswords; v1.4: contracted companies are paid up front
// v3.2.0 (Renzio: "very very hard to earn money as a lord"): a lord's household eats from his own kitchens: in a season they
// didn't fight (and no siege), household men cost 60%. Sellswords on wages cost full.
C.HOME_WAGE = 0.6;
const homeWage = (s, c) => s.title >= 4 && c.house && !s.siege && c.fT !== s.turn ? C.HOME_WAGE : 1;
BL.homeWage = homeWage;
BL.wages = s => s.companies.reduce((a, c) => a + c.men * (C.UNITS[c.type].wage + C.GEAR[c.gear].wage) * houseWage(c) * homeWage(s, c), 0);
BL.wagesFull = s => s.companies.reduce((a, c) => a + c.men * (C.UNITS[c.type].wage + C.GEAR[c.gear].wage) * houseWage(c), 0);
const wagesDue = (s, sellOnly) => s.companies.reduce((a, c) => a + (sellOnly && c.house ? 0 : Math.max(0, c.men - (c.fresh || 0)) * (C.UNITS[c.type].wage + C.GEAR[c.gear].wage) * houseWage(c) * homeWage(s, c)), 0);
BL.foodNeed = s => Math.ceil((BL.men(s) + 1) / 10);
BL.foodPrice = s => (s.season === 3 && s.start !== "winter" ? 1.5 : 1) * (s.hero.bg === "farmhand" ? 0.8 : 1) * (s.start === "sun" ? 0.8 : 1);
BL.foodSeasons = s => Math.floor(s.food / BL.foodNeed(s));
BL.suspicionTier = s => { let t = C.SUSPICION[0]; for (const x of C.SUSPICION) if (s.suspicion >= x.at) t = x; return t; };
/* v1.2: where this life started (old saves: Kessmoor) */
BL.start = s => C.STARTS[(s && s.start) || "kess"] || C.STARTS.kess;
BL.placeName = id => (C.PLACES[id] || C.PLACES["h:" + id] || C.HOLDINGS[id] || { name: id }).name;
BL.hplace = id => C.PLACES[id] ? id : "h:" + id;            // a holding as a battle place
BL.home = s => { const K = BL.start(s), R = s && s.realm, lordOf = id => R && R.hold[id] && R.hold[id].lord;
  const P = lordOf(K.patron), E = lordOf(K.enemy), short = L => L ? L.name.replace(/ "[^"]*"/, "").replace(/^(Lord|Lady) .* (\S+)$/, "$1 $2") : "the lord";
  return { K, town: BL.placeName(K.town), fen: BL.placeName(K.fen), hills: BL.placeName(K.hills), forest: BL.placeName(K.forest), pass: BL.placeName(K.pass), crags: BL.placeName(K.crags),
    battle: BL.placeName(K.battle), grant: BL.placeName(K.grant), patronHold: BL.placeName(K.patron), enemyHold: BL.placeName(K.enemy), river: K.river, region: K.name, short: K.short,
    patron: P ? P.name : "the lord", patronShort: short(P), patronSex: P && P.sex === "f" ? "f" : "m", patronFamily: P ? P.name.replace(/ "[^"]*"/, "").split(" ").slice(-1)[0] : "", he: P && P.sex === "f" ? "she" : "he", He: P && P.sex === "f" ? "She" : "He", his: P && P.sex === "f" ? "her" : "his", His: P && P.sex === "f" ? "Her" : "His", him: P && P.sex === "f" ? "her" : "him", enemy: E ? E.name : "a rival lord", enemyShort: short(E), house: C.HOUSES[K.house].name }; };
BL.perk = (s, k) => (s && s.start) === k;
// {town}, {fen}, {hills}, {forest}, {pass}, {river}, {region}, {patron}, {patronShort}, {patronHold}, {grant}, {battle}, {enemy}, {enemyShort}, {house}
// v7.10.0 (Renzio: the audience page called ladies "he"): words written about a man, for whoever it really is
BL.asThem = (p, t) => !p || p.sex !== "f" || typeof t !== "string" ? t : t.replace(/\b([Hh])e\b/g, (m, h) => h === "H" ? "She" : "she").replace(/\b([Hh])(?:is|im)\b/g, (m, h) => h === "H" ? "Her" : "her").replace(/\bhimself\b/g, "herself");
BL.htext = (s, t) => { if (BL.crownWord) t = BL.crownWord(s, t, 1);   // v7.0.0: kingeye.js: a Queen isn't a King
  if (typeof t !== "string" || t.indexOf("{") < 0) return t; const H = BL.home(s); return t.replace(/\{(\w+)\}/g, (m, k) => { if (H[k] != null && typeof H[k] !== "object") return H[k]; const b = k.slice(0, -1); return /N$/.test(k) && typeof H[b] === "string" ? H[b].replace(/^the /, "") : m; }); };
BL.date = s => `${C.SEASONS[s.season]}, year ${s.year}`;
BL.titleName = s => {
  const t = C.TITLES[s.title].name;
  if (s.title >= 4 && BL.lordTitle) return BL.lordTitle(s);
  if (s.title === 4 && s.house) return `${s.hero.sex === "f" ? "Lady" : "Lord"} of ${BL.home(s).grant}`;
  if (s.title >= 1 && s.company) return s.title === 1 ? `Sellsword of ${s.company.name}` : `${t} of ${s.company.name}`;
  return t;
};
BL.heroName = s => s.hero.name + (s.house ? ` ${s.house.name}` : "");
BL.vet = c => rankOf(c.xp, C.VETERANCY.map(v => v.xp));

/* ---------- logging ---------- */
const tidy = t => t.replace(/([.!?]["']?) \.(?=\s|$)/g, "$1").replace(/: \.(?=\s|$)/g, ": nothing.");   // v5.5.0: a gain of nothing left a full stop on its own
const say = (s, t) => { s.report.push(typeof t === "string" ? tidy((BL.crownWord ? BL.crownWord(s, t, 1) : t).replace(/\b(the|a|an) \1\b/gi, "$1").replace(/([.!?]["”]? +|\n\n["“]?)(the|a|an)(?= [A-Za-z])/g, (m, a, b) => a + b[0].toUpperCase() + b.slice(1))).replace(/^[a-z]/, c => c.toUpperCase()) : t); };   // v2.8.22: a name that starts with "the" after a template's "the"
const sys = (s, t) => { s.sys.push(t); s.stop = s.stop || "rank"; };
// years (7.0.1): some people carry an age, others a year of birth. Everybody whose day isn't known is a year older when the Spring is over, on every page
BL.ageNow = (s, born) => s.year - born - (s.season === 0 ? 1 : 0); BL.bornIn = (s, age) => s.year - age - (s.season === 0 ? 1 : 0);
const chron = (s, t, big) => { s.chronicle.push({ d: BL.date(s), n: s.turn, age: s.hero.age, t: BL.htext ? BL.htext(s, t) : t, big: !!big }); };

/* ---------- applying gains with readable summaries ---------- */
function gain(s, g) {
  const out = [];
  const add = (k, label, v, round = true) => {
    if (!v || s._mask && (k === "renown" || k === "infamy")) return;
    const target = ["hp", "mana", "sword", "necro", "gen"].includes(k) ? s.hero : s;
    const before = k==="lore"?s.hero.lorePts:target[k] || 0;
    let n = round ? Math.round(v) : v;
    if (k === "renown" && s._slot2 && n > 0) n = Math.max(1, Math.round(n * BL.SLOT2_RENOWN));
    if (k === "suspicion" && n > 0 && s.start === "dusk") n = Math.max(1, Math.round(n * 0.85));   // v1.2: Duskmere's mists
    if (k === "gold") s.gold = Math.max(0, s.gold + n);
    else if (k === "food") s.food = Math.max(0, s.food + n);
    else if (k === "suspicion") s.suspicion = clamp(s.suspicion + n, 0, 100);
    else if (k === "renown") s.renown = Math.max(0, s.renown + n);
    else if (k === "infamy") s.infamy = Math.max(0, s.infamy + n);
    else if (k === "hp") s.hero.hp = clamp(s.hero.hp + n, 0, BL.maxHp(s));
    else if (k === "mana") s.hero.mana = clamp(s.hero.mana + n, 0, BL.maxMana(s));
    else if (k === "lore") addLore(s, n);
    else if (k === "sword") addSword(s, n);
    else if (k === "necro") addNecro(s, n);
    else if (k === "gen") addGen(s, n);
    n = Math.round((k==="lore"?s.hero.lorePts:target[k]||0)-before);
    if (n) out.push(`${n > 0 ? "+" : ""}${fmt(n)} ${label}`);
  };
  if (g.suspicion > 0) g.suspicion = susp(s, g.suspicion);
  add("gold", "gold", g.gold); add("food", "food", g.food); add("renown", "renown", g.renown); add("infamy", "infamy", g.infamy);
  if (g.suspicion !== 0) add("suspicion", "suspicion", g.suspicion); add("hp", "health", g.hp); add("mana", "mana", g.mana); add("lore", "lore", g.lore);
  add("sword", "sword xp", g.sword); add("necro", "necromancy xp", g.necro); add("gen", "generalship xp", g.gen);
  return out.join(", ");
}
BL.gain = gain;
/* v1.3.4 (Renzio): before you train, see what it gives. The game's dice are seeded and kept in the save, so running the
   action on a copy of the game tells exactly what the season would bring (unless something changes first). */
BL.trainPreview = function (s, id) {
  let c; try { c = JSON.parse(JSON.stringify(s)); } catch (e) { return null; }
  const H0 = c.hero, b = { sword: H0.sword || 0, necro: H0.necro || 0, mind: H0.mind || 0, fire: H0.fire || 0, lore: H0.lorePts || 0, gold: c.gold, susp: c.suspicion || 0 };
  try { if (!BL.act(c, id, {})) return null; } catch (e) { return null; }
  const H = c.hero;
  return { sword: (H.sword || 0) - b.sword, necro: (H.necro || 0) - b.necro, mind: (H.mind || 0) - b.mind, fire: (H.fire || 0) - b.fire, lore: (H.lorePts || 0) - b.lore, gold: c.gold - b.gold, seen: (c.suspicion || 0) > b.susp ? 1 : 0, pending: !!c.pending };
};
function susp(s, n) {   // how much suspicion actually sticks
  if (s.crown && s.crown.revealed) return 0;
  let m = 1 - s.hero.stats.cunning / 50;
  if (s.realm && s.realm.laws && s.realm.laws.witch === "banned") m *= 0.8;
  if (has(s, "shrewd")) m *= 0.85;
  if (s.origin && C.ORIGINS[s.origin].quiet) m *= C.ORIGINS[s.origin].quiet;
  if (s.hero.bg === "acolyte") m *= 0.85;
  if (s.flags.noWitchTrials) m *= 0.8;
  return Math.max(1, Math.round(n * m));
}
function addSword(s, n) {
  if (n > 0 && s._mult) n = Math.round(n * s._mult);
  const before = BL.swordRank(s); s.hero.sword += n; const after = BL.swordRank(s);
  if (after > before) { sys(s, `[SYSTEM] Swordsmanship ${C.RANKS[before]} → ${C.RANKS[after]}. ${C.SWORD_TECH[after]}.`); chron(s, `Reached ${C.RANKS[after]} rank with the sword.`, after >= 4); }
}
function addNecro(s, n) {
  if (!s.origin) return;
  n = Math.round(n * C.ORIGINS[s.origin].xpMult * (has(s, "gifted") ? 1.2 : 1) * (n > 0 && s.start === "kess" ? 1.1 : 1) * (n > 0 && s._mult ? s._mult : 1));
  const before = BL.artRank(s), rawB = BL.artRankRaw(s); s.hero.necro += n; const after = BL.artRank(s), rawA = BL.artRankRaw(s);
  if (after > before) necroUp(s, before, after);
  else if (rawA > rawB && rawA > s.hero.lore) sys(s, `[SYSTEM] Your necromancy is ready for ${C.RANKS[rawA]} rank, but you lack the lore. Seek it.`);
}
function addLore(s, n) {
  const before = BL.artRank(s), lb = s.hero.lore;
  s.hero.lorePts += n; s.hero.lore = Math.max(s.hero.lore, BL.loreLevel(s.hero.lorePts));
  if (s.hero.lore > lb) { sys(s, `[SYSTEM] Lore deepened (level ${s.hero.lore}).`); chron(s, `Uncovered deeper lore (level ${s.hero.lore}).`); }
  const after = BL.artRank(s); if (after > before) necroUp(s, before, after);
}
function necroUp(s, b, a) {
  sys(s, `[SYSTEM] Necromancy ${C.RANKS[b]} → ${C.RANKS[a]}. ${C.NECRO[a].spells.join(". ")}.`);
  chron(s, `Reached ${C.RANKS[a]} rank in necromancy.`, a >= 3);
  s.hero.mana = BL.maxMana(s);
}
function addGen(s, n) {
  if (has(s, "strategist")) n *= 1.25;
  const b = BL.genLevel(s); s.hero.gen += Math.round(n); const a = BL.genLevel(s);
  if (a > b) sys(s, `[SYSTEM] Generalship ${b} → ${a}.`);
}

/* ---------- names ---------- */
BL.nameFor = (s, sex) => pick(s, C.NAMES[sex === "f" ? "f" : "m"]);
BL.companyName = s => `the ${pick(s, C.NAMES.adj)} ${pick(s, C.NAMES.noun)}`;
function captain(s, o = {}) {
  const sex = chance(s, 0.3) ? "f" : "m", T = Object.keys(C.CAPTAIN_TRAITS);
  const traits = []; const nt = o.traits != null ? o.traits : (chance(s, 0.55) ? 1 : chance(s, 0.5) ? 2 : 0);
  while (traits.length < nt) { const t = pick(s, T); if (!traits.includes(t)) traits.push(t); }
  const skill = clamp(o.skill != null ? o.skill : ri(s, 1, 5) + (traits.includes("veteran") ? 1 : 0), 1, 10);
  return { id: (s.nextCap = (s.nextCap || 1) + 1), name: BL.unlike ? BL.unlike(s, BL.freshName(s, sex), sex) : BL.freshName(s, sex), sex, age: ri(s, 21, 44), skill, sword: clamp(o.sword != null ? o.sword : ri(s, 0, 2), 0, 4),
    traits, known: traits.filter(t => !C.CAPTAIN_TRAITS[t].hidden), bond: o.bond != null ? o.bond : ri(s, 15, 35), battles: 0, kills: 0, since: s.turn || 0 };
}
BL.newCaptain = captain;

/* ---------- new game ---------- */
BL.newGame = function (o = {}) {
  const seed = (o.seed >>> 0) || (Math.floor(Math.random() * 2 ** 31) >>> 0);
  const bg = C.BACKGROUNDS.find(b => b.id === o.background) || C.BACKGROUNDS[0];
  const s = {
    v: BL.SAVE_V, ver: BL.VERSION, seed, rng: seed, turn: 0, year: 1, season: 0,
    hero: { name: o.name || "Aldric", sex: o.sex || "m", age: 16, bg: bg.id, stats: { ...bg.stats }, traits: [...bg.traits], hp: 0, mana: 0,
      sword: bg.swordXp || 0, necro: 0, lore: 0, lorePts: 0, gen: bg.id === "sellchild" ? 30 : 0, wounds: 0, weapon: 0, armour: bg.gear || 0, kills: 0 },
    gold: bg.gold, food: 4, renown: bg.renown || 0, infamy: 0, suspicion: bg.suspicion || 0,
    title: 0, origin: null, companion: null, company: null, house: null, companies: [], nextCo: 1,
    hollow: { skeleton: 0, ghoul: 0, deathknight: 0, creatures: [], dkNames: [] },
    tactics: { line: { uses: 0, m: 1 } }, books: [], study: null,
    orders: { pursue: true, prisoners: "ransom", retreat: 0, autobuy: true, idlework: true },
    lairs: { direwolves: 1 }, contracts: [], pool: { infantry: 0, archers: 0, cavalry: 0 }, market: { books: [] },
    plan: null, used: { hero: 0, hero2: 0, h: 0, co: 0, cos: {}, cur: null }, pending: null, stack: [], queue: [], report: [], sys: [], stop: null, flow: "act",
    chronicle: [], battles: [], flags: {}, cd: {}, seen: {}, dead: null, milestones: {}, wins: 0, losses: 0
  };
  // v1.2: the start region and its perk
  s.start = C.STARTS[o.start] ? o.start : "kess";
  s.lairs = { [BL.start(s).tame]: 1 };
  if (s.start === "winter") s.hero.stats.might = Math.min(20, s.hero.stats.might + 1);
  if (s.start === "sun") s.gold += 40;
  if (s.start === "dusk") s.hero.stats.cunning = Math.min(20, s.hero.stats.cunning + 1);
  if (bg.tactics) for (const t of bg.tactics) s.tactics[t] = { uses: 0, m: 0 };
  if (o.traits) for (const t of o.traits) if (!s.hero.traits.includes(t)) s.hero.traits.push(t);
  s.hero.hp = BL.maxHp(s);
  if (BL.initRealm) BL.initRealm(s);
  refreshSeason(s);
  chron(s, `${s.hero.name}, ${bg.name.toLowerCase()}, sets out from ${BL.home(s).town} at sixteen.`);
  s.report.push(`${BL.htext(s, bg.blurb)}`);
  // The first thing that happens is the origin of your power.
  openEvent(s, "origin");
  return s;
};

/* ---------- pending stack ---------- */
function push(s, p) { if (s.pending) s.stack.push(s.pending); s.pending = p; }
function pop(s) { s.pending = s.stack.length ? s.stack.pop() : null; }
function settle(s) { if (!s.pending && !s.dead) afterPending(s); if (BL.tidy) BL.tidy(s); }   // v7.0.0: people.js, tidy
BL.settle = settle;
BL.skipScene = s => { if (s.pending) { pop(s); settle(s); } };   // v5.3.0: a scene that can't be drawn or answered is put away and the season goes on
function afterPending(s) {
  if (s.flow !== "action" && BL.follow && BL.follow(s)) return;   // v6.0.0: what you've just chosen to do comes before whoever else is waiting
  if (s.flow === "action") { s.flow = "act"; return; }          // back to the season: more to do, or Next season
  if (s.flow === "ending") { s.flow = "events"; endSeason(s); }
  if (s.flow === "events") nextQueued(s);
}
/* v5.3.0 (Renzio: "no spam ... keep quiet seasons"): a ruler's door. Two scenes at a season's end; anyone who can wait (e.wait) comes
   back next season, three seasons at most. After three seasons with callers, if nobody urgent is there, the door stays shut for one. Wars, births, deaths and anything you started yourself never wait. s.later = [{ q, n }] */
const CAN_WAIT = new Set(["debt_ask", "land_ask", "cap_old", "vet_word", "hirer_back", "patron_back", "stud_foal", "town_asks", "town_back", "house_asks", "dv_ask", "dv_feud", "dv_tell", "council_feud", "bd_honour", "bd_req", "work_open", "work_case", "rival_back", "grudge_back", "squire_offer", "yard_claim", "wall_secret", "mole_caught", "sov_counsel", "adv_talk", "std_won", "st_village", "st_watch", "st_petition", "st_hierarch", "st_heavy", "lord_turned", "hr_rival"]);
const door = s => { const d = s.door; return d && d.n === s.turn ? d : (s.door = { n: s.turn, k: 0, old: (d && d.old) || {}, run: d && d.n === s.turn - 1 && d.k ? (d.run || 0) + 1 : 0 }); };
const canWait = q => { const e = EVMAP()[q.split(":")[0]]; return !e || !!e.wait || CAN_WAIT.has(e.id); };
function waits(s, q) {
  const D = door(s); if (s.flow !== "events" || s.title < 4 || (D.k < 2 && !D.rest)) { delete s.door.old[q]; return false; }
  if (!canWait(q)) return false;
  const since = s.door.old[q] ?? s.turn; if (s.turn - since >= 3) { delete s.door.old[q]; return false; }
  s.door.old[q] = since; const L = s.later || (s.later = []); if (!L.includes(q)) L.push(q); return true;
}
const tally = s => ({ gold: Math.floor(s.gold), food: Math.floor(s.food), men: BL.men(s), renown: Math.floor(s.renown), dead: BL.hollowCount ? BL.hollowCount(s) : 0, kinds: s.companies.reduce((a, c) => { a[c.type] = (a[c.type] || 0) + c.men; return a; }, {}) });
function nextQueued(s) {
  while (!s.pending && s.queue.length) { const q = s.queue.shift(); if (BL.takesCaller && BL.takesCaller(s, q)) continue; if (waits(s, q)) continue; openEvent(s, q); if (s.pending) s.door.k++; }
  if (!s.pending && s.flow === "events") { s.flow = "act"; if (s.mark) { s.mark = tally(s); if (s.ledger) s.ledger.to = s.mark; } }   // v5.7.0: the season's totals wait for its last scene
}

/* ---------- actions ---------- */
const PLANNABLE = { train_sword: 1, train_art: 1, seek: 1, study: 1, rest: 1, labour: 1 };
/* v0.7.6 (Renzio): two actions a season for you, and each company does one job a season.
   Big actions take both of your slots: leading the army yourself, and the long ventures in BIG.
   A company job takes the companies you pick (all free ones by default); the rest can do another job. */
const CO_ONLY = { drill: 1, siege_starve: 1, siege_supply: 1, siege_lift: 1 }, BOTH = { war: 1, siege_storm: 1, siege_night: 1 }, CAPTAIN_OK = { contracts: 1, trouble: 1 };
const BIG = { adventure: 1, wilds: 1, hollowexplore: 1, hollowiron: 1, root_cult: 1 };
const COURTLY = { hold_court: 1, feast: 1, hunt_guest: 1, scheme: 1, tourney: 1 };   // politics keep their pace: one a season
const ALONE_OK = { contracts: 1, trouble: 1, war: 1, gloam: 1 };   // v9.1.0 (Renzio): what one person can ride out and do with nobody behind them
const AT_SIEGE = { train_sword: 1, train_art: 1, seek: 1, study: 1, rest: 1, cover: 1, scheme: 1 };
BL.trackOf = (id, opt = {}) => opt.alone && !CO_ONLY[id] ? ["hero"] : CO_ONLY[id] ? ["co"] : BOTH[id] ? ["hero", "co"] : CAPTAIN_OK[id] ? (opt.captain ? ["co"] : ["hero", "co"]) : ["hero"];
BL.HERO_SLOTS = 2;
/* v1.5.9 (Renzio's call): actions grow with what you can do. 1 training action for every 2 training options you have,
   1 venture action for every 3 fight-and-explore options (at least 1 each). Guardrails (his pick on the card): each option
   once a season, and every action after the first makes half the renown (as the second always did). Rest, cover and court
   draw on the same total; leading the army in a war still takes the whole season; a big venture or a long contract
   takes 2 of your venture actions (or the whole season if you only have 1). */
BL.POOLS = { train: ["train_sword", "train_art", "train_mind", "train_fire", "seek", "study", "labour"], venture: ["pit", "delve", "hunt", "adventure", "wilds", "dig", "hollowiron", "hollowexplore", "raisesmith", "gloam", "contracts", "trouble"] };
BL.poolOf = id => BL.POOLS.train.includes(id) ? "train" : BL.POOLS.venture.includes(id) ? "venture" : null;
BL.caps = s => s._caps && s._caps.turn === s.turn ? s._caps : { t: 1, v: 1 };
BL.heroSlots = s => { const c = BL.caps(s); return Math.max(BL.HERO_SLOTS, c.t + c.v); };
// v1.6.6 (Renzio): the actions are earned per kind but pooled: spend them on training or fight and explore, in any mix
BL.poolCap = (s, p) => BL.caps(s).t + BL.caps(s).v;
BL.poolUsed = (s, p) => { const P = BL.used(s).pts || {}; return (P.train || 0) + (P.venture || 0); };
const poolNeed = (s, id, opt) => CAPTAIN_OK[id] ? BL.leadSlots(s, id, opt) : BIG[id] ? 2 : 1;
// "" if this pool can take it now; otherwise why not
BL.poolWhy = (s, id, opt) => {
  const p = BL.poolOf(id); if (!p) return "";
  const U = BL.used(s);
  // v1.6.2 (Renzio): a training can be done three times a season; everything else once
  const times = (U.ids || []).filter(x => x === id).length, max = CAPTAIN_OK[id] ? 99 : p === "train" ? 3 : 1;   // v1.6.7 (Renzio): three times
  if (times >= max) return max === 3 ? "You've trained that three times this season. Three at most." : "You've done that this season. Each one once a season.";
  const cap = BL.poolCap(s, p), need = poolNeed(s, id, opt), used = BL.poolUsed(s, p);
  if (need > cap) return U.h ? "This takes your whole season, and you've already done something." : "";
  if (used + need > cap) return need > 1 && used < cap ? "This takes two actions, and you haven't two left." : `You've used all ${cap} of your actions this season.`;
  return "";
};
BL.poolFull = (s, id, opt) => !!BL.poolWhy(s, id, opt);
BL.SLOT2_RENOWN = 0.5;   // the second thing you do in a season makes less of a name (titles keep their pace)
BL.used = s => { const U = s.used || (s.used = { hero: 0, co: 0 }); if (U.h == null) { U.h = U.hero ? BL.HERO_SLOTS : 0; U.hero2 = 0; U.cos = {}; U.cur = null; } if (!U.ids) { U.ids = [U.hero, U.hero2].filter(Boolean); U.pts = { train: 0, venture: 0 }; for (const x of U.ids) { const p = BL.poolOf(x); if (p) U.pts[p]++; } } return U; };
BL.slotsLeft = s => BL.used(s).whole ? 0 : Math.max(0, BL.heroSlots(s) - BL.used(s).h);
BL.slotsFor = id => BIG[id] || BOTH[id] || CAPTAIN_OK[id] ? 2 : 1;
/* v1.1.3 (Renzio): leading your company on a short job (an escort, a bandit camp, raiders, trouble in your lands) takes one
   of your actions; a long one (holding Wolfgap for a season, a lords' border war) and wars still take both. You lead one job a season. */
const LONG_JOB = { pass: 1, skirmish: 1 };
BL.leadSlots = (s, id, o) => { if (id === "contracts") { const c = s.contracts.find(x => x.id === (o && o.id)); return c && LONG_JOB[c.kind] ? 2 : 1; } return CAPTAIN_OK[id] ? 1 : BL.slotsFor(id); };
BL.ledThisSeason = s => { const U = BL.used(s); return [U.hero, U.hero2].some(x => CAPTAIN_OK[x]); };
BL.canLead = (s, id, o) => BL.ledThisSeason(s) ? "You've already led a job this season." : BL.poolWhy(s, id, o) ? BL.poolWhy(s, id, o) : BL.slotsLeft(s) < Math.min(BL.leadSlots(s, id, o), BL.poolCap(s, "venture")) ? (BL.slotsLeft(s) ? "A long job takes both your actions, and you've already done something." : "You've used your season.") : "";
BL.did = (s, id) => { const U = BL.used(s); if (id === "drill" && U.tired && Object.keys(U.tired).length) return true; return U.hero === id || U.hero2 === id || (U.ids || []).includes(id) || Object.values(U.cos).includes(id); };
/* v1.8.37 (Renzio: "drilling takes away any ability to do contracts"): drilling takes only the companies that learn the
   formation, and a drilled company can still take a short job that season (an escort, bandits, raiders, trouble), tired: -10%.
   Long jobs (holding a pass, a lords' border war), wars and sieges still need a company that hasn't worked. */
BL.freeCos = (s, short) => { const U = BL.used(s), away = BL.awayCompanies ? BL.awayCompanies(s) : []; return s.companies.filter(c => c.men > 0 && !away.includes(c.id) && (!U.cos[c.id] || (short && U.cos[c.id] === "drill"))); };
BL.shortJob = (s, id, o) => { if (id === "trouble") return true; if (id !== "contracts") return false; const c = o && o.id != null ? (s.contracts || []).find(x => x.id === o.id) : null; return c ? !LONG_JOB[c.kind] : (s.contracts || []).some(x => !LONG_JOB[x.kind]); };
BL.drilledNow = (s, c) => { const U = BL.used(s); return !!(U.tired && U.tired[c.id]); };
/* v1.3.1 (Renzio): your Marshal (Master-at-arms) or the First Pillar can lead a job in a captain's place, once a
   season each. They take the best free company and command it with their own skill; the replay shows their seat symbol. */
BL.seatLeader = function (s, by) {
  const K = s.court; if (!K) return null;
  if (by === "marshal") { const c = K.seats && K.seats.marshal; return c ? { name: c.name, skill: Math.min(10, (c.skill || 3) + 1), traits: [], by } : null; }
  if (by === "keeper") { const w = (K.wall || []).find(x => x.keeper); return w ? { name: w.name, skill: Math.min(10, (w.skill || 3) + 1), traits: [], by } : null; }
  // v1.5.9 (Renzio): any Pillar can lead too, by "pillar:<id>"
  if (String(by).startsWith("pillar:")) { const w = (K.wall || []).find(x => x.id === +by.slice(7) && !x.keeper); return w ? { name: w.name, skill: Math.min(10, (w.skill || 3) + 1), traits: [], by } : null; }
  return null;
};
BL.seatSrc = (s, by) => { const K = s.court; if (!K) return null; if (by === "marshal") return K.seats && K.seats.marshal; if (by === "keeper") return (K.wall || []).find(x => x.keeper); if (String(by).startsWith("pillar:")) return (K.wall || []).find(x => x.id === +by.slice(7)); return null; };
BL.seatLeaders = s => ["marshal", "keeper"].concat(((s.court && s.court.wall) || []).filter(w => !w.keeper).map(w => "pillar:" + w.id)).map(by => BL.seatLeader(s, by)).filter(p => p && !((s.ledBy || {})[p.by] === s.turn) && !(BL.hurt && BL.hurt(s, BL.seatSrc(s, p.by))));   // v3.2.2: the wounded don't lead
BL.leaderOf = function (s, co) {   // the company that goes, with whoever really commands it
  const by = s._ledBy, p = co && by && BL.seatLeader(s, by);
  if (!p) return co;
  (s.ledBy = s.ledBy || {})[by] = s.turn;
  return Object.assign({}, co, { captain: p });
};
// v7.9.0 (Renzio: "it says 96% Black for Black Corran"): what you'd call them across a yard. No titles, and no "Black", "Old" or "Mad" on its own
const TITLE = /^(Ser|Dame|Lord|Lady|King|Queen|Prince|Princess|Brother|Sister|Mother|Father|Captain|Witchfinder-General) (?=\S)/, NICK = /^(Black|Red|White|Grey|Old|Young|Mad|Big|Little|Long|Tall|Fair|Blind|One-Eyed|Gutter|Cutpurse|Iron) (?=[A-Z])/;
BL.given = n => { if (/^the /i.test(n || "")) return String(n).replace(/,.*$/, ""); /* v7.11.0: "the First Knight", not "The" */ const w = String(n || "").replace(TITLE, "").replace(NICK, "").replace(/,.*$/, "").trim().split(" "); return w[0] || ""; };
BL.bestCaptain = (s, short) => BL.freeCos(s, short).filter(c => c.captain).sort(BL.capCmp)[0] || null;
// v1.8.18 (Renzio: "these captains weren't sent out"): say exactly why no one can lead, company by company
BL.leadWhy = function (s) {
  const U = BL.used(s), away = BL.awayCompanies ? BL.awayCompanies(s) : [], all = s.companies.filter(c => c.men > 0);
  const nm = c => (C.UNITS[c.type] ? C.UNITS[c.type].plural : c.name), who = c => c.captain ? BL.given(c.captain.name) : null;
  const busy = all.filter(c => U.cos[c.id] || away.includes(c.id)).map(c => `${nm(c)}${who(c) ? ` (${who(c)})` : ""}: ${away.includes(c.id) ? "away" : U.cos[c.id] === "drill" ? "drilled (short jobs only)" : "already worked this season"}`);
  const free = all.filter(c => !U.cos[c.id] && !away.includes(c.id)).map(c => `${nm(c)}: ${!c.captain ? "no captain" : BL.hurt && BL.hurt(s, c.captain) ? `${who(c)} is wounded` : "free"}`);
  return `You've used your season, and no free company has a captain who can lead.${free.length ? ` Free: ${free.join("; ")}.` : ""}${busy.length ? ` Busy: ${busy.join("; ")}.` : ""} Name a captain in Army${s.court && s.court.wall.length ? ", or a Pillar can lead once a company is free" : ""}.`;
};
BL.actions = function (s) {
  const U = BL.used(s), left = BL.slotsLeft(s), free = BL.freeCos(s).length, anyCo = s.companies.some(c => c.men > 0);
  let A = s.siege && BL.siegeActions ? BL.siegeActions(s).concat(baseActions(s).filter(a => AT_SIEGE[a.id])) : baseActions(s);
  { const nT = A.filter(a => BL.POOLS.train.includes(a.id)).length, nV = A.filter(a => BL.POOLS.venture.includes(a.id)).length;
    s._caps = { turn: s.turn, t: Math.max(1, Math.floor(nT / 2)), v: Math.max(1, Math.floor(nV / 3)) }; }
  const left2 = BL.slotsLeft(s);
  for (const a of A) {
    a.track = CAPTAIN_OK[a.id] ? "co" : BL.trackOf(a.id).length > 1 ? "both" : BL.trackOf(a.id)[0];
    a.big = !!(BIG[a.id] || a.track === "both");
    const sh = BL.shortJob(s, a.id), freeA = sh ? BL.freeCos(s, true).length : free;
    if (CAPTAIN_OK[a.id]) { a.lead = !BL.ledThisSeason(s) && BL.poolUsed(s, "venture") < BL.poolCap(s, "venture") && left2 >= (a.id === "contracts" && s.contracts.length ? Math.min(...s.contracts.map(c => BL.leadSlots(s, "contracts", c))) : 1); a.byCaptain = !!BL.bestCaptain(s, sh) || (["contracts", "gloam"].includes(a.id) && freeA > 0 && !!(BL.seatLeaders && BL.seatLeaders(s).length)); }   // v1.8.18: a Pillar or your Marshal can lead a company that has no captain
    if (!a.ok) continue;
    if (BL.minor(s) && ["pit","hunt","delve","adventure","wilds","hollowexplore","hollowiron","hboard"].includes(a.id)) {
      a.ok = false; a.why = "You must be sixteen to venture in person. Train or give orders through your regent."; continue;
    }
    const needCo = a.track !== "hero" && anyCo;
    if (needCo && !freeA && ALONE_OK[a.id] && !BL.minor(s) && (a.id === "contracts" || a.id === "trouble" ? a.lead : !U.h)) a.alone = 1;   // v9.1.0: nobody's free, so nobody comes
    else if (needCo && !freeA) { a.ok = false; a.why = free || !BL.freeCos(s, true).length ? "Every company has had its work this season." : "Your drilled companies can only take a short job this season."; }
    else if (a.track === "both" && U.h > 0) { a.ok = false; a.why = left2 ? "Leading the army takes your whole season, and you've already done something." : "Leading the army takes your season, and you've used it."; }
    else if (a.track === "hero" && !left2) { a.ok = false; a.why = "You've already had your season."; }
    else if (a.track === "hero" && BL.poolFull(s, a.id)) { a.ok = false; a.why = BL.poolWhy(s, a.id); }
    else if (COURTLY[a.id] && (U.ids || []).some(x => COURTLY[x])) { a.ok = false; a.why = "You've already given this season to court business. Politics keep their own pace."; }
    else if (CAPTAIN_OK[a.id] && !a.lead && !a.byCaptain) { a.ok = false; a.why = BL.leadWhy(s); }
  }
  return A;
};
function baseActions(s) {
  const A = [];
  const T = s.title, men = BL.men(s);
  const add = (id, name, desc, ok = true, why = "", extra = {}) => A.push({ id, name, desc, ok, why, plan: !!PLANNABLE[id], ...extra });
  add("train_sword", "Train with the sword", `Drill with a master-at-arms (3 gold). Rank ${C.RANKS[BL.swordRank(s)]}.`);
  if (s.origin) add("train_art", "Practise necromancy", `Rank ${C.RANKS[Math.max(0, BL.artRank(s))]}.${BL.deepMana && BL.artRankRaw(s) >= 5 ? ` Past S, it deepens your mana: +${BL.deepMana(s)} of ${C.DEEP_MAX}.` : ""} A small risk of being seen.`);
  if (s.origin) add("seek", `Seek lore`, seekDesc(s));
  if (T === 0) add("labour", "Work for coin", "Haul, dig and guard for a few coins.");
  add("pit", "Fight in the pits", `${BL.home(s).town}'s fighting pits: coin and a name, if you win.`);
  if (T >= 1) add("contracts", T >= 4 ? "Do a deed" : "Take a contract", s.contracts.length ? `${s.contracts.length} on the board this season.${men ? "" : " Nobody will be with you."}` : "Nothing on the board this season.", s.contracts.length > 0, "Nothing on the board this season.", men ? {} : { alone: 1 });
  add("delve", "Delve a barrow", "Underground: loot, lore and bodies, with no witnesses.");
  const lairs = Object.keys(s.lairs).filter(k => s.lairs[k] === 1);
  add("hunt", "Hunt a monster", lairs.length ? lairs.map(k => C.CREATURES[k].name).join(", ") : "No lairs known. Rumours come with time.", lairs.length > 0, "No lairs known yet.");
  if (T >= 1) { const ok = men > 0 && Object.keys(s.tactics).some(t => t !== "line"); add("drill", "Drill your companies", "Teach a formation you know to your men.", ok, men ? "You know no formations beyond the battle line." : "You have no men."); }
  const unread = s.books.filter(b => !s.tactics[C.BOOKS[b].tactic]);
  add("study", "Study a war book", unread.length ? `${unread.map(b => C.BOOKS[b].name).join("; ")}` : "You own no unread war books. The market sometimes sells them.", unread.length > 0, "No unread war books.");
  if (BL.extActions) BL.extActions(s, add);
  add("rest", "Rest and lie low", `${s.hero.wounds ? "Closes a wound. " : ""}Fills your health and mana, and suspicion fades.`);
  return A;
}
function seekDesc(s) {
  const o = s.origin;
  const t = { witch: "Learn at Morwen's fire in the fen.", book: "Hunt for the book's missing pages.", ring: "Follow the ring's old trail with Ysolde.", pact: "Listen in the dark for the patron's voice." }[o];
  const cur = C.LORE_NEED[s.hero.lore], need = C.LORE_NEED[s.hero.lore + 1];
  const mp = BL.seekMindChance ? BL.seekMindChance(s) : 0;
  return `${t} Lore ${s.hero.lore}${need ? ` (${s.hero.lorePts - cur}/${need - cur} to ${s.hero.lore + 1})` : " (complete)"}.${mp ? ` Another door may answer (${Math.round(mp * 100)}%).` : ""}`;
}

BL.act = function (s, id, opt = {}) {
  if (s.pending || s.dead || (s.flow && s.flow !== "act")) return false;
  const A = BL.actions(s).find(a => a.id === id);
  if (!A || !A.ok) return false;
  const U = BL.used(s), left = BL.slotsLeft(s);
  if (CAPTAIN_OK[id] && opt.captain && !opt.by && !(s.companies.find(c => c.id === opt.captain) || {}).captain) opt = Object.assign({}, opt, { captain: null });   // v1.5.9: a company whose captain died (trial by combat) can't lead
  const sh = BL.shortJob(s, id, opt);
  if (CAPTAIN_OK[id]) { const cant = BL.canLead(s, id, opt); if (cant) opt = Object.assign({}, opt, { captain: opt.captain || (BL.bestCaptain(s, sh) || {}).id }); if (opt.captain && !BL.freeCos(s, sh).some(c => c.id === opt.captain)) return false; if (!opt.captain && cant) return false; }
  if (CAPTAIN_OK[id] && !sh && U.cos) {   // v1.8.37: a long job leaves drilled companies (and their captains and lieutenants) at home
    const ok = id2 => !U.cos[+id2]; if (opt.co2 || opt.lt2 || opt.cos) opt = Object.assign({}, opt, { co2: (opt.co2 || []).filter(ok), lt2: (opt.lt2 || []).filter(x => ok(String(x).split(":")[0])), cos: Array.isArray(opt.cos) ? opt.cos.filter(ok) : opt.cos }); }
  if (id === "drill") {   // v1.8.37: only the companies that can learn the formation drill; the rest stay free
    const pool = BL.freeCos(s), pick = Array.isArray(opt.cos) && opt.cos.length ? pool.filter(c => opt.cos.includes(c.id)) : pool, learn = pick.filter(c => drillable(c, opt.tactic));
    if (!learn.length) return false; opt = Object.assign({}, opt, { cos: learn.map(c => c.id) }); }
  if (A.alone && !opt.captain && !opt.alone) opt = Object.assign({}, opt, { alone: 1 });
  if (opt.alone && (!ALONE_OK[id] || opt.captain || BL.minor(s))) return false;
  const tr = BL.trackOf(id, opt);
  if (!U.h && !U.co) { s.report = []; s.sys = []; s.stop = null; s.repDate = BL.date(s); s.tier0 = BL.suspicionTier(s).at; }
  s._slot2 = 0;
  if (tr.includes("hero")) {
    if (BL.poolOf(id) && BL.poolWhy(s, id, opt)) return false;
    const P = BL.poolOf(id), need = CAPTAIN_OK[id] ? BL.leadSlots(s, id, opt) : BL.slotsFor(id), whole = BOTH[id] || (P && need > BL.poolCap(s, P));
    const n = whole ? BL.heroSlots(s) : need;
    if (whole) U.whole = true;
    if (!U.h) U.hero = id; else { U.hero2 = id; s._slot2 = 1; }
    U.ids.push(id); if (P) U.pts[P] = Math.min(BL.poolCap(s, P) - BL.poolUsed(s, P) + U.pts[P], U.pts[P] + need);
    U.h = Math.min(BL.heroSlots(s), U.h + n); s.lastAct = id; }
  if (tr.includes("co")) {
    // which companies go: the ones picked (or every free one), always with the captain's own
    if (opt.send && !Array.isArray(opt.cos)) opt = Object.assign({}, opt, { cos: Object.keys(opt.send).filter(k => +opt.send[k] > 0).map(Number).concat((opt.co2 || []).map(Number)) });   // v1.4
    const free = BL.freeCos(s, sh), pick = Array.isArray(opt.cos) && opt.cos.length ? free.filter(c => opt.cos.includes(c.id)) : free;
    if (opt.captain && !pick.some(c => c.id === opt.captain)) pick.push(free.find(c => c.id === opt.captain));
    const go = (pick.length ? pick : free).filter(Boolean);
    // v1.7.8 (Renzio): lieutenants riding as co-commanders, found before any split; a lieutenant standing in leads only if no captain or seat holder rides
    const lt2 = (opt.lt2 || []).map(x => { const [ci, i] = String(x).split(":").map(Number), c = s.companies.find(y => y.id === ci), l = c && (c.lts || [])[i]; return l ? { l, co: ci } : null; }).filter(Boolean);
    const ldr = opt.captain && s.companies.find(c => c.id === opt.captain);
    if (ldr && ldr.captain && ldr.captain.acting) opt = Object.assign({}, opt, { co2: (opt.co2 || []).filter(id => { const c = s.companies.find(y => y.id === +id); return c && c.captain && c.captain.acting; }), seat2: [] });
    s._ltRide = lt2.map(x => x.l);
    if (opt.send) { const cmd = [opt.captain].concat((opt.co2 || []).map(Number)); for (const c of go) BL.splitSend(s, c, Math.round(+opt.send[c.id] || 0), cmd.includes(c.id)); }   // v1.7.3: the rest stay free this season; v1.7.6: a captain who isn't leading stays with them
    s._ltRide = null; s._lt2 = lt2;
    for (const c of go) U.cos[c.id] = id;
    if (id === "drill") { U.tired = U.tired || {}; for (const c of go) U.tired[c.id] = 1; }
    U.cur = go.map(c => c.id); U.co = id;
  } else U.cur = opt.alone ? [] : null;   // v9.1.0: an empty list is nobody; null is everybody
  s.flow = "action"; s._mult = 0;
  s._ledBy = opt.captain && opt.by && BL.seatLeaders(s).some(p => p.by === opt.by) ? opt.by : null;
  // v1.4: how many of each company's men go, and who rides as co-commanders
  s._army = opt.send || opt.co2 || opt.seat2 || (s._lt2 && s._lt2.length) ? { send: opt.send || null, co2: opt.co2 || [], seat2: opt.seat2 || [], lt2: s._lt2 || [] } : null; s._lt2 = null;
  const f = ACT[id]; s._acting = 1; s._alone = opt.alone ? 1 : 0; try { f(s, opt); } finally { s._acting = 0; delete s._alone; }
  s._mult = 0; s._ledBy = null; s._army = null;
  if (!s.pending && s.flow === "action") s.flow = "act";
  if (s.tier0 != null && BL.suspicionTier(s).at > s.tier0) s.stop = s.stop || "suspicion";
  return true;
};
/* the companies on the job right now (null = everyone) and their men */
BL.jobCos = s => { const U = BL.used(s); return U.cur ? s.companies.filter(c => U.cur.includes(c.id)) : null; };
BL.jobMen = s => { const J = BL.jobCos(s); return J ? J.reduce((a, c) => a + c.men, 0) : BL.men(s); };
BL.lastGold = s => s.ledger && s.ledger.from && s.ledger.to ? s.ledger.to.gold - s.ledger.from.gold : null;   // v5.7.0: the season page's own figures (the old mark moved only in seasons you did nothing)
/* Next season: the night deed, an unattended siege goes on, then the season ends. */
BL.endTurn = function (s) {
  if (s.pending || s.dead || (s.flow && s.flow !== "act")) return false;
  const U = BL.used(s);
  if (!U.h && !U.co) { s.report = []; s.sys = []; s.stop = null; s.tier0 = BL.suspicionTier(s).at; }
  s.repDate = BL.date(s);
  s.flow = "ending"; s._slot2 = 0; U.cur = null;
  if (s.siege && !U.co && ACT.siege_starve) { U.co = "siege_starve"; ACT.siege_starve(s); }
  if (BL.afterDay && !s.dead) BL.afterDay(s, U.hero || "idle");
  settle(s);
  if (s.tier0 != null && BL.suspicionTier(s).at > s.tier0) s.stop = s.stop || "suspicion";
  return true;
};
const ACT = {
  train_sword(s) {
    const paid = s.gold >= 3; if (paid) s.gold -= 3;
    const base = paid ? ri(s, 32, 46) : ri(s, 18, 26);
    const x = Math.round(base * (1 + (s.hero.stats.agility + s.hero.stats.might - 20) / 60));
    say(s, `${paid ? `You trained under the master-at-arms at the ${BL.home(s).town} yard` : "With no coin for a master, you trained alone"}. ${gain(s, { sword: x })}.`);
    statGrow(s, chance(s, 0.5) ? "might" : "agility", 0.12);
  },
  train_art(s) {
    const x = ri(s, 30, 46);
    let t = `You practised the art where no one could see. ${gain(s, { necro: x, mana: -2 })}.`;
    if (chance(s, 0.12)) t += ` A shepherd saw lights on the Downs. ${gain(s, { suspicion: 5 })}.`;
    say(s, t); statGrow(s, chance(s, 0.6) ? "arcana" : "will", 0.1);
    s.companion && (s.companion.bond = clamp(s.companion.bond + 2, 0, 100));
  },
  seek(s) {
    const o = s.origin; let pts = ri(s, 1, 2) * C.ORIGINS[o].loreMult;
    if (s.companion && s.companion.alive) pts += s.companion.bond >= 60 ? 1 : 0;
    pts = Math.max(1, Math.round(pts));
    const flavour = { witch: "Morwen taught you by the fire, her voice like dry reeds.", book: "Brother Aldous traced a trail of pages through old chapels and older graves.",
      ring: "Ysolde led you to a ruined shrine where the ring grew warm.", pact: "You sat in the dark until the voice came." }[o];
    let t = `${flavour} ${gain(s, { lore: pts, necro: ri(s, 8, 16) })}.`;
    if (s.companion) s.companion.bond = clamp(s.companion.bond + 3, 0, 100);
    if (chance(s, 0.3)) t += " " + revealLair(s);
    if (BL.seekMind) t += BL.seekMind(s);   // v1.8.3 (Renzio): seeking lore can open the Mind
    say(s, t); statGrow(s, "arcana", 0.25);   // v1.6.9 (Renzio): a surer way to grow arcana
  },
  labour(s) { const g = ri(s, 3, 7) + (s.hero.stats.might > 10 ? 1 : 0); say(s, `You hauled sacks on the ${BL.home(s).town} docks. ${gain(s, { gold: g })}.`); },
  pit(s) {
    const tier = s.renown < 6 ? "pitfighter" : s.renown < 20 ? (chance(s, 0.5) ? "pitfighter" : "pitchamp") : "pitchamp";
    const foe = foeFrom(s, tier, 1 + Math.min(1.6, s.renown / 60));
    startFight(s, foe, { kind: "pit", witnesses: true, yield: true, flee: false, done: "pitDone", data: { champ: tier === "pitchamp" } },
      `The pit roars as you drop onto the sand. Your opponent: ${foe.name}.`);
  },
  contracts(s, o) {
    const c = s.contracts.find(x => x.id === o.id) || s.contracts[0];
    if (!c) return;
    s.contracts = s.contracts.filter(x => x !== c);
    runContract(s, c, o.captain ? BL.leaderOf(s, s.companies.find(x => x.id === o.captain)) : null, o.share);
  },
  delve(s, o) { startDungeon(s, o.site || "barrows"); },
  hunt(s, o) { startHunt(s, o.lair || Object.keys(s.lairs).find(k => s.lairs[k] === 1), o.party || 0); },
  drill(s, o) {
    const t = o.tactic; if (!t || !s.tactics[t]) return;
    const J = BL.jobCos(s), cos = (J || s.companies).filter(c => drillable(c, t)), cost = BL.drillCost(s, cos);
    for (const c of cos) c.drills[t] = 1;
    s.gold = Math.max(0, s.gold - cost);
    say(s, cos.length ? `You drilled ${cos.map(c => c.name).join(", ")} in the ${C.TACTICS[t].name.toLowerCase()}. ${cost ? `-${fmt(cost)} gold.` : ""}` : `None of your companies can drill the ${C.TACTICS[t].name.toLowerCase()}.`);
    if (cos.length) { for (const c of cos) c.xp += 0.5; addGen(s, 6); }
  },
  study(s, o) {
    const b = o.book || s.books.find(x => !s.tactics[C.BOOKS[x].tactic]); if (!b) return;
    if (!s.study || s.study.book !== b) s.study = { book: b, p: 0 };
    const need = (s.hero.bg === "acolyte" || s.hero.stats.cunning >= 12 || has(s, "strategist") || (BL.hasBuilding && s.realm && BL.hasBuilding(s, "library")) || (BL.scholarHelps && BL.scholarHelps(s))) ? 1 : 2;
    s.study.p++;
    if (s.study.p >= need) {
      const t = C.BOOKS[b].tactic; s.tactics[t] = { uses: 0, m: 0 }; s.study = null;
      say(s, `You finished ${C.BOOKS[b].name}. You now know the ${C.TACTICS[t].name.toLowerCase()} (${C.TACTICS[t].inspo}). Drill your companies in it before a battle. ${gain(s, { gen: 25 })}.`);
      sys(s, `[SYSTEM] Tactic learned: ${C.TACTICS[t].name}.`); chron(s, `Learned the ${C.TACTICS[t].name.toLowerCase()} from ${C.BOOKS[b].name}.`);
    } else say(s, `You read ${C.BOOKS[b].name} by candlelight. Half done. ${gain(s, { gen: 8 })}.`);
  },
  rest(s) {
    s.hero.hp = BL.maxHp(s); s.hero.mana = BL.maxMana(s);
    let t = `You rested and kept your head down. ${gain(s, { suspicion: -8 })}.`;
    if (s.hero.wounds > 0) { s.hero.wounds--; t += " A wound closed."; s.hero.hp = BL.maxHp(s); }   // v7.9.1: always one (it was 7 in 10): a season gives your health back by itself now, so this is what the rest is for
    s.restedThisSeason = 1; say(s, t);
  }
};
function statGrow(s, k, p) { if (chance(s, p) && s.hero.stats[k] < 20) { s.hero.stats[k]++; s.sys.push(`[SYSTEM] ${C.STAT_NAMES[k]} ${s.hero.stats[k] - 1} → ${s.hero.stats[k]}.`); } }
function revealLair(s) {
  // v1.2: you hear of beasts near where you are (your start region, lands you hold, and their neighbours)
  const near = new Set([BL.start(s).prov]); if (s.realm && BL.mineAll) for (const id of BL.mineAll(s)) near.add(C.HOLDINGS[id].prov);
  for (const p of [...near]) for (const q of (C.PROVINCES[p] ? C.PROVINCES[p].adj : [])) near.add(q);
  const unknown = Object.keys(C.CREATURES).filter(k => !s.lairs[k] && !C.CREATURES[k].wild && !C.CREATURES[k].fossil).filter(k => { const P = C.PLACES[C.CREATURES[k].place]; return !P || !P.prov || near.has(P.prov); }).filter(k => C.CREATURES[k].rank <= Math.max(1, BL.artRank(s) + 1) || chance(s, 0.3));
  if (!unknown.length) return "";
  const home = k => { const P = C.PLACES[C.CREATURES[k].place]; return P && P.prov === BL.start(s).prov ? 0 : 1; };
  unknown.sort((a, b) => home(a) - home(b));
  const k = unknown[0]; s.lairs[k] = 1;
  const nm = theName(C.CREATURES[k].name), at = C.PLACES[C.CREATURES[k].place].name; return `You also heard of ${nm}${nm.toLowerCase().includes(at.toLowerCase().replace(/^the /, "")) ? "" : ` near ${at}`}. It's now a hunt you can take.`;
}
BL.revealLair = revealLair;

/* ---------- free actions ---------- */
BL.canFound = s => s.title === 0 && s.renown >= 5 && s.gold >= 15;
BL.found = function (s, name, banner) {
  if (!BL.canFound(s)) return false;
  s.gold -= 15; s.title = 1;
  s.company = { name: name || BL.companyName(s), banner: banner || BL.randomBanner(s) };
  const co = newCompany(s, "infantry", 6, "First Sworn");
  co.gear = 1; co.fresh = 6;
  s.report.push(`You founded ${s.company.name}. Six hungry men swore to your banner for coin and a share of the loot.`);
  sys(s, `[SYSTEM] Title gained: Sellsword.`); chron(s, `Founded ${s.company.name}.`, true);
  refreshSeason(s, true);
  return true;
};
function newCompany(s, type, men, name) {
  const c = { id: s.nextCo++, name: name || (type === "cavalry" ? `${pick(s, C.NAMES.adj)} Riders` : type === "archers" ? `${pick(s, C.NAMES.adj)} Bows` : `${pick(s, C.NAMES.adj)} ${pick(s, ["Shields", "Spears", "Blades", "Company"])}`),
    type, men, gear: 1, xp: 0, captain: null, raise: 1, drills: {}, born: s.turn };   // v1.7.5 (Renzio): your own men have no captain until you raise one from their ranks
  s.companies.push(c); return c;
}
BL.canRecruit = s => s.title >= 1 && !s.pending && !s.dead;
/* v1.1.3 (Renzio): no hiring men you can't keep. After hiring you must have enough, with your lands' steady income,
   to pay this season's wages and everyone's wages next season, and to feed everyone for both seasons. */
const hireMult = (s, type) => (has(s, "shrewd") ? 0.9 : 1) * (type === "cavalry" && s.start === "sun" ? 0.9 : 1) * (BL.srcHire ? BL.srcHire(s, type) : 1);   // v1.8.30: horse pastures
BL.hireMult = hireMult;
const hireCost = (s, type, n) => Math.ceil(n * C.UNITS[type].hire * hireMult(s, type));
BL.upkeepAfter = function (s, type, n) {
  const u = C.UNITS[type], wage = BL.wages(s) + n * (u.wage + C.GEAR[1].wage), needAfter = Math.ceil((BL.men(s) + n + 1) / 10);
  const I = s.title >= 4 && BL.realmIncome ? BL.realmIncome(s) : { gold: 0, food: 0, wages: 0 };
  const foodBuy = Math.max(0, needAfter * 2 - s.food - I.food * 2) * BL.foodPrice(s);
  const due = wagesDue(s) + wage + foodBuy, have = s.gold - hireCost(s, type, n) + Math.max(0, I.gold - I.wages) * 2;
  return { wage: Math.round(wage), food: needAfter, foodBuy: Math.round(foodBuy), due: Math.round(due), have: Math.round(have), ok: have >= due,
    seasons: (() => { const burn = wage + Math.max(0, needAfter - I.food) * BL.foodPrice(s) - Math.max(0, I.gold - I.wages); return burn <= 0 ? 99 : Math.max(0, Math.floor((s.gold - hireCost(s, type, n) + s.food * BL.foodPrice(s)) / burn)); })(),
    foodGold: Math.round(Math.max(0, needAfter - I.food) * BL.foodPrice(s)) };
};
BL.recruitMax = function (s, type) {
  const u = C.UNITS[type]; let hi = Math.min(s.pool[type] || 0, Math.floor(s.gold / (u.hire * hireMult(s, type)))), lo = 0;
  while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (BL.upkeepAfter(s, type, m).ok) lo = m; else hi = m - 1; }
  return lo;
};
BL.recruit = function (s, type, n, coId, force) {
  if (s.title < 1) return "Found a company first.";
  const u = C.UNITS[type]; n = Math.floor(n);
  if (n <= 0) return "";
  if (type === "cavalry" && s.title < 2) return "Cavalry won't ride for a band this small. Become a Captain first.";
  n = Math.min(n, s.pool[type]);
  if (!force) { const mx = BL.recruitMax(s, type); if (mx <= 0 && hireCost(s, type, 1) <= s.gold && n > 0) return "You couldn't pay and feed any more men through next season."; n = Math.min(n, mx); }
  const cost = hireCost(s, type, n);
  if (cost > s.gold) n = Math.floor(s.gold / (u.hire * hireMult(s, type)));
  if (n <= 0) return "You can't afford any.";
  const paid = hireCost(s, type, n);
  s.gold -= paid; s.pool[type] -= n;
  let co = coId ? s.companies.find(c => c.id === coId && c.type === type) : null;
  // v1.6.1 (Renzio: "I just bought 1,000 spearmen and can't send them"): men hired into a company that already did a job
  // this season would sit idle with it; they form their own company instead, free for work (merge them later)
  const busy = co && ((BL.used(s).cos || {})[co.id] || (BL.awayCompanies && BL.awayCompanies(s).includes(co.id)));
  if (busy) co = null;
  if (co) { const old = co.men; co.men += n; co.fresh = (co.fresh || 0) + n; co.xp = co.xp * old / co.men; for (const t in co.drills) if (n > old) delete co.drills[t]; }
  else { co = newCompany(s, type, n); co.fresh = n; }
  s.report.push(`Hired ${fmt(n)} ${u.plural} into ${co.name} for ${fmt(paid)} gold.`);
  return `Hired ${fmt(n)} ${u.plural} for ${fmt(paid)} gold.`;
};
const drillable = (c, t) => { const k = C.UNITS[c.type].cls; return (t === "shieldwall" || t === "pass" || t === "rotation") ? k === "inf" : (t === "hammer" || t === "envelop") ? (k === "inf" || k === "cav") : t === "feigned" ? k === "cav" : t === "longbow" ? k === "arch" : (t === "oblique" || t === "pikering") ? k === "inf" : t === "night" ? (k === "inf" || k === "cav") : false; };
BL.drillable = drillable;
BL.drillCost = (s, cos) => cos.reduce((a, c) => a + Math.ceil(c.men * 0.3 * (ctr(c, "drillmaster") ? 0.5 : 1)), 0);
BL.renameCompany = (s, id, name) => { const c = s.companies.find(x => x.id === id); if (c && name) c.name = String(name).slice(0, 32); };
BL.disband = (s, id) => { s.companies = s.companies.filter(c => c.id !== id); };
BL.mergeCompany = (s, from, into) => {
  const a = s.companies.find(c => c.id === from), b = s.companies.find(c => c.id === into);
  if (!a || !b || a === b || a.type !== b.type) return false;
  const tot = a.men + b.men; b.xp = (a.xp * a.men + b.xp * b.men) / tot; b.gear = Math.min(a.gear, b.gear);
  for (const t in b.drills) if (!a.drills[t]) delete b.drills[t];
  { const L = (b.lts || []).concat([a.captain].concat(a.lts || []).filter(Boolean)).sort(BL.rankCmp); b.lts = L.slice(0, 4); for (const x of L.slice(4)) BL.toStandouts(s, x, b); }   // v3.2.4: the merged company's officers stay
  b.men = tot; s.companies = s.companies.filter(c => c !== a); return true;
};
BL.gearCost = (c, tier, s) => { const g = C.GEAR[tier]; return Math.ceil(c.men * (c.type === "cavalry" ? g.cavCost : g.cost) * (s && s.realm && BL.direct(s).some(id => C.HOLDING_RES[id] === "iron") ? 0.85 : 1)); };
BL.upgradeGear = (s, id) => {
  const c = s.companies.find(x => x.id === id); if (!c || c.gear >= 3) return false;
  const cost = BL.gearCost(c, c.gear + 1, s); if (cost > s.gold) return false;
  s.gold -= cost; c.gear++; s.report.push(`${c.name} re-equipped in ${C.GEAR[c.gear].name.toLowerCase()} for ${fmt(cost)} gold.`); return true;
};
BL.heroGearCost = (slot, tier) => slot === "weapon" ? [0, 25, 90][tier] : [0, 20, 70, 220][tier];
BL.buyHeroGear = (s, slot) => {
  const cur = s.hero[slot], max = slot === "weapon" ? 2 : 3; if (cur >= max) return false;
  const cost = BL.heroGearCost(slot, cur + 1, s); if (cost > s.gold) return false;
  s.gold -= cost; s.hero[slot]++; return true;
};
BL.buyFood = (s, n) => { const p = BL.foodPrice(s); n = Math.min(n, Math.floor(s.gold / p)); if (n <= 0) return 0; s.gold -= Math.ceil(n * p); s.food += n; return n; };
BL.foodOnRents = s => { if (s.title < 4 || !s.realm || !BL.realmIncome) return -1; const I = BL.realmIncome(s), n = Math.max(0, BL.foodNeed(s) - s.food); return s.gold + I.gold - I.wages - Math.ceil(n * BL.foodPrice(s)); };   // what's left of gold and rents after this season's meals; below 0 = can't
BL.buyBook = (s, b) => { if (!s.market.books.includes(b) || s.books.includes(b)) return false; const p = C.BOOKS[b].price; if (s.gold < p) return false; s.gold -= p; s.books.push(b); s.market.books = s.market.books.filter(x => x !== b); s.report.push(`Bought ${C.BOOKS[b].name}.`); return true; };
BL.setOrder = (s, k, v) => { s.orders[k] = v; };
BL.setPlan = (s, id, opt, seasons) => { s.plan = seasons > 1 ? { id, opt: opt || {}, left: seasons } : null; };
BL.stopPlan = s => { s.plan = null; };

/* Run planned seasons until something needs you. Returns how many seasons passed. */
BL.runPlan = function (s, max = 12) {
  let n = 0;
  while (s.plan && !s.pending && !s.dead && n < max) {
    const p = s.plan; const ok = BL.act(s, p.id, p.opt); n++;
    if (!ok) { s.plan = null; break; }
    if (!s.pending && !s.dead && BL.slotsLeft(s) && BL.actions(s).some(a => a.id === p.id && a.ok)) BL.act(s, p.id, p.opt);
    p.left--; if (p.left <= 0) { s.plan = null; break; }
    if (s.pending || s.stop) { s.plan = null; break; }
  }
  return n;
};

/* ---------- personal combat ---------- */
/* v1.1.3 (Renzio): an army's champion has a name of their own, so a champion you slay and raise keeps it */
// v2.8.11 (Renzio met a second Crowfoot after raising the first, and two Mad Hals): a name or nickname already in use,
// among your dead, your people, or foes you've faced, isn't handed out again while a fresh one is left
BL.namesInUse = s => { const u = new Set(s.met || []), add = n => { if (n) u.add(String(n)); };
  const H = s.hollow || {}; (H.dkNames || []).forEach(add); (H.creatures || []).forEach(c => add(c && c.name)); ((s.legion || {}).fallen || []).forEach(f => add(f && f.name));
  for (const c of s.companies || []) { if (c.captain) add(c.captain.name); (c.lts || []).forEach(l => add(l && l.name)); }
  ((s.court || {}).wall || []).forEach(w => add(w && w.name)); Object.keys(s.crew || {}).forEach(add); return u; };   // v7.0.0: crew, whoever was yours a moment ago (Bastian the Red fell, and Bastian the Red was pushed forward to take his place)
const nameClash = (u, n) => { for (const x of u) if (x === n || x.startsWith(n + " ") || x.endsWith(" " + n) || x.includes(" " + n + " ")) return true; return false; };
const byOf = n => C.NAMES.by.find(b => n.endsWith(" " + b)) || "";
BL.freshName = (s, sex) => { const u = BL.namesInUse(s), bys = new Set([...u].map(byOf).filter(Boolean)); let ok = null;
  for (let i = 0; i < 24; i++) { const f = pick(s, C.NAMES[sex] || C.NAMES.m), b = pick(s, C.NAMES.by), n = `${f} ${b}`;
    if (nameClash(u, n)) continue; if (!bys.has(b) && !nameClash(u, b)) return n; ok = ok || n; }
  return ok || `${pick(s, C.NAMES[sex] || C.NAMES.m)} ${pick(s, C.NAMES.by)}`; };
BL.freshBandit = s => { const u = BL.namesInUse(s), free = C.NAMES.bandit.filter(n => !nameClash(u, n)); return free.length ? pick(s, free) : BL.freshName(s, "m"); };
const metName = (s, n) => { s.met = s.met || []; if (n && !s.met.includes(n)) { s.met.push(n); if (s.met.length > 300) s.met.shift(); } return n; };
BL.champName = (s, kind, hint) => { if (kind === "banditchief") { const m = /Clear out (.+)'s? band/.exec(hint || ""); return metName(s, m ? m[1] : BL.freshBandit(s)); }
  const f = chance(s, 0.15); return metName(s, `${f ? "Dame" : "Ser"} ${BL.freshName(s, f ? "f" : "m")}`); };
function named(s, f, o) { if (/^(an?|the) /.test(f.name)) f.name = BL.champName(s, f.key || (/bandit/.test(f.name) ? "banditchief" : "knight"), o.name); return f; }
function foeFrom(s, key, scale = 1) {
  const f = C.FOES[key] || C.CREATURES[key];
  return { key, name: f.name, hp: Math.round(f.hp * scale), max: Math.round(f.hp * scale), atk: f.atk * Math.sqrt(scale), def: f.def || 0, deceit: f.deceit || 0, undead: !!f.undead, holy: !!f.holy, tells: f.tells || null, boss: !!f.boss };
}
BL.foeFrom = foeFrom;
// v7.9.0: what your own steel is worth. Behind a starfall blade it's the better of the sword you have and the one you gave away, never both
BL.steelOf = s => s.hero.blade ? Math.max(s.hero.weapon || 0, s.hero.under || 0) : s.hero.weapon;
BL.swordPow = s => 3 + s.hero.stats.might * 0.35 + s.hero.stats.agility * 0.25 + BL.swordRank(s) * 2.6 + BL.steelOf(s) * 2 + (has(s, "strong") ? 1.5 : 0) + (s.hero.blade ? 8 : 0);   // v0.7.6: a starfall blade is worth far more (was +5)
const armour = s => [0, 1.5, 3, 4.5, 5.25][s.hero.armour] * (BL.swordRank(s) >= 3 ? 1.25 : 1);
// v1.5.9 (seen in Renzio's screenshot: "the the red lion of the lionrocks"): named beasts keep their name; others get "the" and keep place names capitalised
function theBeast(c) { const n = c.name; return /^the /i.test(n) ? n.replace(/^The /, "the ") : "the " + n.charAt(0).toLowerCase() + n.slice(1); }
function startFight(s, foe, ctx, intro) {
  const f = { type: "fight", foe, ctx, turn: 0, log: [intro], allies: null, over: null };
  push(s, f); nextIntent(s, f);
}
BL.startFight = startFight;
function nextIntent(s, f) {
  const w = f.foe.boss ? [["attack", 0.45], ["heavy", 0.35], ["guard", 0.2]] : [["attack", 0.5], ["heavy", 0.25], ["guard", 0.25]];
  f.intent = wpick(s, w);
  let shown = f.intent;
  const dec = f.foe.deceit * (1 - s.hero.stats.cunning / 30) * (has(s, "paranoid") ? 0.5 : 1);
  if (chance(s, dec)) shown = pick(s, ["attack", "heavy", "guard"].filter(x => x !== f.intent));
  const n = f.foe.name.replace(/^an? /, "The ").replace(/^the /, "The ");
  f.tell = f.foe.tells ? f.foe.tells[shown] : pick(s, C.TELLS[shown]).replace("{n}", n);
}
BL.fightMoves = function (s) {
  const f = s.pending; if (!f || f.type !== "fight") return [];
  const r = BL.artRank(s), M = [
    { id: "strike", name: "Strike", desc: "Full attack. Weak into a guard." },
    { id: "parry", name: "Parry", desc: "Turn their attack and counter. Wasted on a guard." },
    { id: "feint", name: "Feint", desc: "Draw out a guard and punish it. Risky against an attack." }
  ];
  if (r >= 0) M.push({ id: "spell", name: "Grave Touch", desc: `Drain that ignores guards (6 mana).${f.ctx.witnesses ? " Witnesses will see." : ""}`, ok: s.hero.mana >= 6 });
  // v1.8.42 (Renzio: "let them take the hit"): your dead in front of you, or at your side. Changing it costs no exchange.
  if (f.allies && f.allies.hp > 0) M.push(f.stance === "side" ? { id: "front", name: "Dead: step in front", desc: "They take every blow meant for you and hit a little softer. Free." } : { id: "side", name: "Dead: to your side", desc: "They hit harder and only sometimes catch a blow. Free." });
  if (r >= 0 && f.ctx.summon && BL.hollowCount(s) > 0 && !f.allies) M.push({ id: "summon", name: `Summon ${BL.armyName(s)}`, desc: "Choose who comes out of the Hollow, and how many. Bigger dead cost more mana.", ok: (() => { const p = BL.clampSummon(s, BL.summonPreset(s, "all", "fight"), "fight"); return BL.summonCount(p) > 0 && BL.summonCost(s, p, "fight") <= s.hero.mana; })() });
  if (f.ctx.flee) M.push({ id: "flee", name: "Flee", desc: "Run for it." });
  if (f.ctx.yield) M.push({ id: "yield", name: "Yield", desc: "Concede the fight." });
  return M.map(m => ({ ok: true, ...m }));
};
BL.fight = function (s, move, arg) {
  const f = s.pending; if (!f || f.type !== "fight" || f.over) return;
  if (move === "front" || move === "side") { if (!f.allies || f.allies.hp <= 0) return; f.stance = move; f.log.push(move === "front" ? "Your dead step in front of you." : "Your dead spread out at your side."); return; }
  const R = BL.swordRank(s), foe = f.foe, i = f.intent;
  const roll = () => rf(s, 0.85, 1.15);
  let pow = BL.swordPow(s) * roll(), dealt = 0, taken = 0, line = "";
  // v0.7.6: starfall iron burns the dead (not a tainted blade)
  if (s.hero.blade && foe.undead && !(C.BLADES[s.hero.blade] || {}).tainted) pow *= 1.5;
  f.ex = (f.ex || 0) + 1;   // v1.1.1: exchanges so far; a spear has the reach early and is weaker once you close
  const reach = f.ex <= 2 ? 1.25 : 0.9, KB = (s.hero.blade && C.BLADES[s.hero.blade]) || {}, heroSpear = KB.spear;
  const SH = BL.shieldOn ? BL.shieldOn(s) : !!KB.shield;   // v1.8.44 (Renzio): a shield is your choice with any one-handed weapon
  const TW = BL.twoOn && BL.twoOn(s);   // v7.9.0: a sword in each hand (twoswords.js)
  if (heroSpear) pow *= reach;
  // v1.1.2: starfall arrowheads: the first shot at the dead or a great beast
  if (f.ex === 1 && (foe.undead || foe.beast || foe.boss) && s.sf && s.sf.arrows > 0) { s.sf.arrows--; pow *= 2; f.arrowNote = 1; }
  const fa = foe.spear ? foe.atk * reach : foe.atk;
  const atk = fa * roll(), heavy = fa * 1.8 * roll(), arm = armour(s);
  const hit = x => Math.max(1, x - arm) * (BL.buildTaken ? BL.buildTaken(s) : 1);   // v1.8.21: a slight fighter is harder to hit, a huge one easier
  const intentDmg = (i === "attack" ? hit(atk) : i === "heavy" ? hit(heavy) : 0) * (SH ? C.SHIELD.take : TW ? C.TWO.take : 1);   // v1.8.44: a shield takes some off every blow (forge.js C.SHIELD)
  if (move === "strike") {
    if (i === "guard") { dealt = pow * (KB.axe ? 0.8 : KB.short ? 0.35 : 0.45); line = KB.axe ? "Your axe smashes through their guard." : "Your blow lands on their guard."; }
    else if (i === "attack") { dealt = pow; taken = intentDmg * 0.8; line = "You trade blows."; }
    else { dealt = pow; taken = intentDmg; line = "You strike as they swing their heavy blow; both land."; }
    if (R >= 4 && chance(s, 0.1)) { dealt *= 2; line += " A killing blow!"; }
  } else if (move === "parry") {
    if (i === "attack") { dealt = pow * (R >= 1 ? 0.7 : 0.5) * (KB.axe || KB.great ? 0.8 : 1); line = "You turn their blade and strike back."; }   // v3.3.4: 0.9 -> 0.7 (parrying killed them before a technique was ever ready)
    else if (i === "heavy") { taken = intentDmg * (SH ? C.SHIELD.heavy : TW ? C.TWO.heavy : 0.5); line = SH ? "You take the heavy blow on your shield." : TW ? "You cross your blades under the heavy blow, and it comes through anyway." : "You catch the heavy blow, but it jars you."; }
    else { line = "You wait for an attack that never comes."; }
  } else if (move === "feint") {
    const fs = SH ? C.SHIELD.feint : TW ? C.TWO.feint : 1;   // v1.8.44: a shield slows your feints; a short blade quickens them
    if (i === "guard") { dealt = pow * (KB.short ? 2.0 : R >= 2 ? 1.8 : 1.4) * fs; line = "Your feint draws their guard wide. You cut through."; }
    else if (i === "attack") { dealt = pow * 0.3 * fs; taken = intentDmg; line = "You feint into their attack and pay for it."; }
    else { dealt = pow * 0.5 * fs; taken = intentDmg * (KB.short ? 0.6 : 0.7); line = "Your feint half-dodges their heavy blow."; }
  } else if (move === "spell") {
    if (s.hero.mana < 6) return;
    s.hero.mana -= 6; dealt = (4 + s.hero.stats.arcana * 0.5 + BL.artRank(s) * 3) * roll() * (foe.holy ? 0.6 : 1);
    taken = i === "guard" ? 0 : intentDmg * 0.8; line = "Grave cold pours from your hand into them.";
    addNecro(s, 3);
    if (f.ctx.witnesses) { const g = gain(s, { suspicion: f.ctx.kind === "pit" ? 10 : 7 }); line += ` Someone saw. ${g}.`; } else if (f.ctx.data) f.ctx.data.shown = 1;
  } else if (move === "summon") {
    if (f.allies) return;
    const sel = BL.clampSummon(s, arg || BL.summonPreset(s, "all", "fight"), "fight"), cost = BL.summonCost(s, sel, "fight");
    if (!BL.summonCount(sel) || cost > s.hero.mana) return;
    s.hero.mana -= cost; f.allies = summonBand(s, sel, true); f.allies.cost = cost; f.stance = "front"; s.lastSummon = sel;
    line = `The air tears. ${f.allies.desc} step out of the Hollow beside you.`;
    if (f.ctx.witnesses) line += ` ${gain(s, { suspicion: Math.min(40, 8 + Math.round(BL.summonDom(s, sel) / 5) + sel.creatures.length * 8) })}.`;
  } else if (move === "flee") {
    if (chance(s, 0.45 + s.hero.stats.agility * 0.02 - (SH ? C.SHIELD.flee : 0))) { f.log.push("You break away and run."); return endFight(s, f, "fled"); }
    taken = intentDmg; line = "You turn to run, and they catch you.";
  } else if (move === "yield") { f.log.push("You yield."); return endFight(s, f, "lost"); }
  if (dealt) dealt = Math.max(1, dealt - foe.def * 0.5);
  if (f.allies && f.allies.hp > 0) {
    const front = f.stance !== "side", ad = f.allies.dmg * roll() * (front ? 0.6 : 1); dealt += ad; line += ` Your dead hack at them (${Math.round(ad)}).`;
    if (taken && (front || chance(s, 0.4))) { f.allies.hp -= taken; line += " The blow falls on your dead instead."; taken = 0; if (f.allies.hp <= 0) { line += " Your summoned band falls apart."; loseAllies(s, f.allies); } }
  }
  foe.hp = Math.max(0, foe.hp - dealt); s.hero.hp = Math.max(0, s.hero.hp - taken);
  f.turn++;
  f.log.push(`${line}${dealt ? ` You deal ${Math.round(dealt)}.` : ""}${taken ? ` You take ${Math.round(taken)}.` : ""}`);
  if (foe.hp <= 0) return endFight(s, f, "won");
  if (s.hero.hp <= 0) return endFight(s, f, "lost", taken);
  nextIntent(s, f);
};
/* ---------- choosing who comes out of the Hollow ---------- */
// v1.3.7 (Renzio saw two "Mad Hal"s): a risen champion never shares a name with one already in the Hollow
BL.dkWas = (s, name, o) => { const H = s.hollow; (H.dkWas = H.dkWas || {})[name] = o; for (const k in H.dkWas) if (!(H.dkNames || []).includes(k)) delete H.dkWas[k]; };   // v7.0.0: who they were, kept when they're raised (deadbook.js reads it)
BL.dkUnique = (s, name) => { const have = (s.hollow && s.hollow.dkNames) || []; if (!have.includes(name)) return name;
  for (const t of [" the Younger", " the Second", " the Third", " the Fourth"]) if (!have.includes(name + t)) return name + t;
  let n = 5; while (have.includes(`${name} ${n}`)) n++; return `${name} ${n}`; };
BL.syncDK = s => { const H = s.hollow; H.dkNames = H.dkNames || []; while (H.dkNames.length < (H.deathknight || 0)) H.dkNames.push(`${C.DK_NAMES[H.dkNames.length % C.DK_NAMES.length]} the Risen`); while (H.dkNames.length > (H.deathknight || 0)) H.dkNames.pop(); };
BL.fightCap = s => 20 + Math.max(0, BL.artRank(s)) * 15;     // dominion of ordinary dead you can command in a skirmish
BL.summonCount = sel => (sel.skeleton || 0) + (sel.ghoul || 0) + (sel.deathknight || 0) + (sel.creatures || []).length;
BL.summonDom = (s, sel) => (sel.skeleton || 0) + (sel.ghoul || 0) * 2 + (sel.deathknight || 0) * 10 + (sel.creatures || []).reduce((a, i) => a + (s.hollow.creatures[i] ? C.CREATURES[s.hollow.creatures[i].key].dom : 0), 0);
// v1.5: dead raised from armoured men come back in their mail (they go out first)
BL.armIn = (s, sel) => ({ sk: Math.min(sel.skeleton || 0, s.hollow.armSk || 0), gh: Math.min(sel.ghoul || 0, s.hollow.armGh || 0) });
BL.summonPower = (s, sel) => BL.armIn(s, sel).sk * C.ARM_DEAD.skeleton + BL.armIn(s, sel).gh * C.ARM_DEAD.ghoul + (sel.skeleton || 0) * C.HOLLOW.skeleton.power + (sel.ghoul || 0) * C.HOLLOW.ghoul.power + (sel.deathknight || 0) * C.HOLLOW.deathknight.power + (sel.creatures || []).reduce((a, i) => a + (s.hollow.creatures[i] ? C.CREATURES[s.hollow.creatures[i].key].power : 0), 0);
BL.summonCost = function (s, sel, where) {
  const M = C.SUMMON_MANA, cre = (sel.creatures || []).reduce((a, i) => a + (s.hollow.creatures[i] ? M[s.hollow.creatures[i].key] || 10 : 0), 0);
  if (where === "battle") return Math.round(8 + Math.floor(((sel.skeleton || 0) + (sel.ghoul || 0)) / 100) + (sel.deathknight || 0) + cre);
  return Math.max(1, Math.round((sel.skeleton || 0) * M.skeleton + (sel.ghoul || 0) * M.ghoul + (sel.deathknight || 0) * M.deathknight + cre));
};
BL.clampSummon = function (s, sel, where) {
  const H = s.hollow, out = { skeleton: clamp(Math.round(sel.skeleton || 0), 0, H.skeleton || 0), ghoul: clamp(Math.round(sel.ghoul || 0), 0, H.ghoul || 0), deathknight: clamp(Math.round(sel.deathknight || 0), 0, H.deathknight || 0), creatures: [...new Set((sel.creatures || []).filter(i => H.creatures[i]))] };
  if (where === "fight") { let left = BL.fightCap(s); for (const k of ["deathknight", "ghoul", "skeleton"]) { const d = C.HOLLOW[k].dom; out[k] = Math.min(out[k], Math.floor(left / d)); left -= out[k] * d; } }
  return out;
};
BL.summonPreset = function (s, kind, where) {
  const H = s.hollow, mana = s.hero.mana; let sel = { skeleton: 0, ghoul: 0, deathknight: 0, creatures: [] };
  if (kind === "last" && s.lastSummon) sel = BL.clampSummon(s, s.lastSummon, where);
  else if (kind === "cheap") sel = BL.clampSummon(s, { skeleton: H.skeleton, ghoul: H.ghoul }, where);
  else if (kind !== "none") {
    // v1.5.9 (Renzio): "beasts only" sends your beasts and none of the dead
    sel = kind === "beasts" ? sel : BL.clampSummon(s, { skeleton: H.skeleton, ghoul: H.ghoul, deathknight: H.deathknight }, where);
    const order = H.creatures.map((c, i) => i).sort((a, b) => C.CREATURES[H.creatures[b].key].power - C.CREATURES[H.creatures[a].key].power);
    for (const i of order) { const t = { ...sel, creatures: [...sel.creatures, i] }; if (BL.summonCost(s, t, where) <= mana) sel = t; }
  }
  // trim to what you can pay for: drop creatures, then knights, then ghouls, then skeletons
  while (BL.summonCost(s, sel, where) > mana && BL.summonCount(sel)) {
    if (sel.creatures.length) sel.creatures.pop(); else if (sel.deathknight) sel.deathknight--; else if (sel.ghoul) sel.ghoul = Math.floor(sel.ghoul * 0.8); else sel.skeleton = Math.floor(sel.skeleton * 0.8);
  }
  return sel;
};
C.ONE_DMG = 0.3; C.ONE_HP = 1.5;   // v1.8.42: a big dead's blows and body in a fight with no army, per point of power (tools/ferrus check: S sword vs Old Ferrus, 3 death knights in front ~76% won, ~0.6 knights lost a fight; alone ~21%)
function summonBand(s, sel, one) {   // one: a fight with no army, where death knights count like any one big dead (v1.8.42)
  let dmg = 0, hp = 0; const used = {}, parts = [];
  for (const k of ["deathknight", "ghoul", "skeleton"]) {
    const u = C.HOLLOW[k], n = sel[k] || 0; if (n <= 0) continue;
    used[k] = n; dmg += n * u.power * (one ? C.ONE_DMG : 1.3); hp += n * u.power * (one ? C.ONE_HP : 8);
    if (k === "deathknight") { BL.syncDK(s); parts.push(n === 1 ? s.hollow.dkNames[0] : `${n} death knights`); } else parts.push(`${n} ${n === 1 ? u.one : u.name.toLowerCase()}`);
  }
  const cre = sel.creatures.map(i => s.hollow.creatures[i]).filter(Boolean);
  for (const c of cre) { const k = C.CREATURES[c.key], pw = c.pw || k.power; dmg += pw * (one ? C.ONE_DMG : 0.5); hp += pw * (one ? C.ONE_HP : 4); parts.push(c.name); }
  return { used, cres: cre.map(c => c.name), one: one ? 1 : 0, dmg, hp, desc: parts.join(", ").replace(/^./, c => c.toUpperCase()) };
}
function loseAllies(s, a) {
  if (a.one && BL.loseOne) return BL.loseOne(s, a);   // v1.8.42 (sovereigns.js): big dead fall one by one; beasts and sovereigns limp home
  for (const k in a.used) s.hollow[k] = Math.max(0, s.hollow[k] - Math.ceil(a.used[k] * 0.5));
  for (const n of a.cres || []) if (chance(s, 0.15)) { s.hollow.creatures = s.hollow.creatures.filter(c => c.name !== n); say(s, `${n} was destroyed. Destroyed dead are gone for good.`); }
  BL.syncDK(s);
}
function endFight(s, f, result, lastHit = 0) {
  f.over = result;
  let dead = false;
  if (result === "lost" && f.ctx.kind !== "pit") {
    const risk = f.ctx.risk != null ? f.ctx.risk : { dungeon: 0.22, hunt: 0.28, duel: 0.18, event: 0.2 }[f.ctx.kind] || 0.2;
    const over = lastHit > BL.maxHp(s) * 0.35 ? 1.4 : 1;
    if (chance(s, risk * over * (has(s, "hardy") ? 0.7 : 1))) dead = !(BL.pulledOut && BL.pulledOut(s, f));   // v9.1.0: unless somebody comes for you (alone.js)
  }
  if (result === "lost") {
    const w0 = s.hero.wounds || 0, off = !dead && w0 < 3 && has(s, "hardy") && chance(s, 0.25); s.hero.wounds = Math.min(3, w0 + (off ? 0 : 1)); if (!dead) say(s, off ? "Anyone else would have a wound from that. You're hardy: it's only bruises." : s.hero.wounds > w0 ? "You took a wound: your top health is a tenth lower until it heals." : "You're carrying three wounds already. Rest until one closes."); s.hero.hp = Math.max(1, Math.round(BL.maxHp(s) * 0.3));
    if (dead) { f.log.push("Darkness takes you."); return die(s, `Slain by ${f.foe.name}`); }
    f.log.push(off ? "You go down, but you live, and nothing's broken." : "You go down, but you live. A wound that will need time.");
    if (BL.markScar) BL.markScar(s, f.foe.name, f.ctx.at || "");   // v5.4.0: scars with a cause
  }
  if (result === "won") { s.hero.hp = Math.max(1, s.hero.hp); s.hero.kills++; addSword(s, f.foe.boss ? 40 : Math.round(8 + f.foe.max / 6)); }
  // v1.3.7 (Renzio): in a dungeon your dead stay with you, wounds and all, until they fall or you climb out
  const g = f.ctx.kind === "dungeon" ? s.stack[s.stack.length - 1] : null;
  if (g && g.type === "dungeon") g.band = null;
  if (f.allies && f.allies.hp > 0 && result === "won" && g && g.type === "dungeon") { g.band = f.allies; f.log.push("Your dead stay at your side."); }
  else if (f.allies) f.log.push("Your dead sink back into the Hollow.");
}
// v1.3.7: what it costs to keep a band with you into the next fight: a third of what they cost to call (free in the Hollow)
BL.bandKeep = (s, band) => band ? Math.ceil((band.cost || 0) / 3) : 0;
BL.fightContinue = function (s) {
  const f = s.pending; if (!f || f.type !== "fight" || !f.over) return;
  const h = f.ctx.done; pop(s);
  s.fightN = (s.fightN || 0) + 1; s.lastFight = f.over;   // v1.5.9: the results pop-up reads how your last fight went
  if (h && DONE[h]) DONE[h](s, f.over, f.ctx.data || {}, f);
  settle(s);
};

/* ---------- handlers when a fight ends ---------- */
const DONE = {
  pitDone(s, r, d) {
    if (r === "won") { const g = d.champ ? ri(s, 25, 45) : ri(s, 9, 18); say(s, `You won in the pits. ${gain(s, { gold: g, renown: d.champ ? 3 : 2 })}.`); if (d.champ && BL.knightDeed) BL.knightDeed(s, 1, "the pits"); if (d.champ) chron(s, "Beat the pit champion of Harrowgate."); }
    else say(s, `You lost in the pits and limped home. ${gain(s, { renown: 0 })}`.replace(/\. $/, "."));
  },
  dgFight(s, r, d, f) {
    const g = s.pending; if (!g || g.type !== "dungeon") return;
    if (r === "won") {
      g.corpses += f.foe.boss ? 0 : (g.tier === 2 ? 3 : 2); g.loot.gold += ri(s, ...C.DUNGEONS[g.site].gold) / 2;
      if (f.foe.boss) {
        g.champions.push(f.foe.name); g.loot.gold += ri(s, 40, 90) * g.tier; g.loot.pages += 2;
        if (chance(s, 0.5)) { const b = pick(s, Object.keys(C.BOOKS).filter(k => !s.books.includes(k))); if (b) g.loot.books.push(b); }
        g.cleared = 1; g.room = { kind: "done", text: `${f.foe.name} falls and does not rise, unless you make it.${BL.findBlade ? BL.findBlade(s, g.site) : ""}` };
        chron(s, `Destroyed ${f.foe.name} in ${C.DUNGEONS[g.site].name}.`, true);
        s.renown += 4 * g.tier;
      } else g.room = { kind: "clear", text: `${cap(f.foe.name)} lies still.` };
    } else if (r === "fled") { g.room = { kind: "fled", text: "You fled back the way you came." }; leaveDungeon(s, g, 0.5); }
    else { g.room = { kind: "lost", text: "You crawl out of the dark, leaving most of the loot behind." }; leaveDungeon(s, g, 0.25); }
  },
  huntDone(s, r, d) {
    const k = d.lair, c = C.CREATURES[k];
    if (r !== "won") { say(s, r === "fled" ? `You fled from ${theBeast(c)}.` : `${cap(theBeast(c))} beat you.`); return; }
    chron(s, `Slew ${theBeast(c)}.`, c.rank >= 3);
    s.lairs[k] = 2;
    push(s, { type: "trophy", lair: k, party: d.party });
  },
  battleDuel(s, r, d) {
    const b = s.pending; if (!b || b.type !== "battle") return;
    b.duel = r;
    if (r === "won") { b.champDead = 1; if (b.hollowHost || !b.them.champion.legend) chron(s, b.hollowHost ? `Put down what was left of ${b.them.champion.name}, in the deep Hollow.` : `Slew ${b.them.champion.name} in single combat at ${BL.fieldName(b)}.`, true);   /* v7.11.0: a legend's death is written once (legends.js) */ s.renown += 4; if (BL.knightDeed) BL.knightDeed(s, 2, "champion"); }
    resolveRound(s, b, "duel");
  },
  eventFight(s, r, d) {
    const e = EVMAP()[d.ev]; if (!e || !e.after || s.dead) return; const nm = s.pending && s.pending.id === d.ev ? s.pending.title : "";   // v5.7.0: titles that change with the telling are named too
    const t = clean(e.after(s, H, r, d) || ""); if (s.dead) return;
    const p = s.pending; if (p && p.type === "event" && p.id === d.ev) p.result = t || p.result;
    if (t) say(s, `${typeof e.title === "string" && e.title || nm || "Outcome"}: ${t}`);
  }
};
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const STARTS = /([.!?]["”]? +|\n\n["“]?)(the|a|an)(?= [A-Za-z])/g;   // v7.0.0: "two cups out. a nameless witch": a name that starts with "the" or "a" can start a sentence anywhere
const clean = t => String(t).replace(/\s+\./g, ".").replace(/\.(\s*\.)+/g, ".").replace(/^\s*[.,]\s*/, "").replace(/:\s*\./g, ".").trim();   // v2.8.24: a gain of nothing at the start (". The clerk writes...") or after a colon
BL.clean = clean;
const aTac = k => `${/^[aeiou]/i.test(C.TACTICS[k].name) ? "an" : "a"} ${C.TACTICS[k].name.toLowerCase()}`;
const once = t => t.replace(/\b(the|a|an) \1\b/gi, "$1").replace(/([.!?]["”]?) \.(?=\s|$)/g, "$1").replace(/(^|[^\d,.])1 (year|season|day|battle)s\b/g, "$11 $2").replace(STARTS, (m, a, b) => a + b[0].toUpperCase() + b.slice(1));   // "the" and then a name that starts with "the"
const up1 = t => t.replace(/^(["“]?)([a-z])/, (m, q, c) => q + c.toUpperCase());

/* ---------- dungeons ---------- */
// v7.0.0: a king of the Barrows is destroyed once. Whoever has the throne after him has a name of his own (he might be your marshal by now)
const BOSSES = { barrowking: "the Barrow-King", thane: "the Drowned Thane" };
BL.bossName = (s, key) => { const own = C.FOES[key].name, st = BOSSES[key]; if (!st) return own; const D = Object.values(C.DUNGEONS).find(d => d.boss === key), H = (s.hollow && s.hollow.dkNames) || [], low = H.map(n => n.toLowerCase());
  const n = (s.chronicle || []).filter(e => e && e.t && e.t.startsWith("Destroyed ") && e.t.endsWith(` in ${D.name}.`)).length; if (!n && !low.includes(own.toLowerCase())) return own;
  const L = C.NAMES.m; for (let i = 0; i < L.length; i++) { const nm = `${L[((s.seed || 0) % 97 + n * 7 + i) % L.length]} ${st}`; if (nm !== own && !H.includes(nm) && !(s.chronicle || []).some(e => e && e.t && e.t.includes(nm))) return nm; } return own; };
function startDungeon(s, site) {
  const D = C.DUNGEONS[site];
  const floors = ri(s, D.floors[0], D.floors[1]);
  const g = { type: "dungeon", site, tier: D.tier, floor: 0, floors, loot: { gold: 0, pages: 0, books: [], items: [] }, corpses: 0, champions: [], room: null, log: [], cleared: 0 };
  push(s, g); nextRoom(s, g);
}
function nextRoom(s, g) {
  g.floor++;
  if (g.floor >= g.floors) { g.room = { kind: "boss", foe: C.DUNGEONS[g.site].boss, text: `The last chamber. Something sits on a throne of bones and turns its head toward you.` }; return; }
  const kind = wpick(s, [["fight", 40], ["trap", 12], ["shrine", 9], ["treasure", 12], ["door", 8], ["rest", 7], ["bones", 7], ["inscription", 6]]);
  const D = C.DUNGEONS[g.site], texts = {
    fight: "Something moves in the dark ahead.", trap: "The floor here is worked stone, too regular. A trap.", shrine: "A shrine to a forgotten god, its offering bowl still full.",
    treasure: "Grave goods glint in a niche.", door: "A sealed door, carved with warnings.", rest: "A dry chamber, quiet. You could rest a while.",
    bones: "An ossuary: shelves of old bones, thousands of them.", inscription: "Writing on the wall in the old script."
  };
  g.room = { kind, text: texts[kind] };
  if (kind === "fight") { g.room.foe = pick(s, D.foes); g.room.text = `${cap(C.FOES[g.room.foe].name)} blocks the way.`; }
}
BL.dungeonChoices = function (s) {
  const g = s.pending; if (!g || g.type !== "dungeon") return [];
  const k = g.room.kind, r = BL.artRank(s), C2 = [];
  const add = (id, name, desc, ok = true) => C2.push({ id, name, desc, ok });
  if (k === "fight" || k === "boss") add("fight", "Fight", "Draw steel.");
  if (k === "trap") { add("disarm", "Disarm it", `Cunning ${s.hero.stats.cunning}.`); add("leap", "Leap across", `Agility ${s.hero.stats.agility}.`); }
  if (k === "shrine") { add("pray", "Pray", "Ask the old god for healing."); if (r >= 0) add("defile", "Drain the offering", "Mana for you. Old gods hold grudges."); }
  if (k === "treasure") add("take", "Take it", "");
  if (k === "door") { add("force", "Force it", `Might ${s.hero.stats.might}.`); add("pick", "Pick the seal", `Cunning ${s.hero.stats.cunning}.`); if (r >= 1) add("speak", "Ask the dead to open it", "Necromancy D."); }
  if (k === "rest") add("rest", "Rest", "Recover some health and mana.");
  if (k === "bones" && r >= 0) add("raisebones", "Raise the old bones", "Skeletons for the Hollow. Costs mana.", s.hero.mana >= 3);
  if (k === "inscription") add("read", "Read it", s.origin === "book" ? "Brother Aldous will know the script." : "Cunning or lore helps.");
  if (["clear", "trap_done", "done_room", "rest_done", "skip"].includes(k) || g.room.resolved) {
    C2.length = 0;
    if (!g.cleared && g.floor < g.floors) add("deeper", `Go deeper (floor ${g.floor + 1} of ${g.floors})`, g.floor + 1 >= g.floors ? "The last chamber." : "");
    add("leave", "Climb out with your loot", lootLine(g));
    return C2;
  }
  if (k === "done") { add("leave", "Climb out with your loot", lootLine(g)); return C2; }
  if (!["fight", "boss"].includes(k)) add("skip", "Move on", "Leave it.");
  if (g.floor > 1 && !["fight", "boss"].includes(k)) add("leave", "Climb out now", lootLine(g));
  return C2;
};
const lootLine = g => `${fmt(g.loot.gold)} gold${g.loot.pages ? `, ${g.loot.pages} lore` : ""}${g.loot.books.length ? `, ${g.loot.books.length} book` : ""}${g.corpses ? `, ${g.corpses} bodies to raise` : ""}`;
BL.dungeon = function (s, id) {
  const g = s.pending; if (!g || g.type !== "dungeon") return;
  const st = s.hero.stats, D = C.DUNGEONS[g.site], rm = g.room;
  const res = t => { rm.text = t; rm.resolved = 1; };
  switch (id) {
    case "fight": {
      const scale = g.tier === 2 ? 1 : 1 + (g.floor - 1) * 0.08;
      const band = g.band; g.band = null;
      startFight(s, rm.kind === "boss" ? Object.assign(foeFrom(s, rm.foe || D.boss, scale), { name: BL.bossName(s, rm.foe || D.boss) }) : foeFrom(s, rm.foe || D.boss, scale), { kind: "dungeon", witnesses: false, flee: true, summon: true, done: "dgFight" }, rm.text);
      if (band) { const f = s.pending, keep = BL.inHollow && BL.inHollow(s) ? 0 : BL.bandKeep(s, band);
        if (s.hero.mana >= keep) { s.hero.mana -= keep; f.allies = band; f.log.push(`${band.desc} stand with you${keep ? `. Holding the Hollow open costs ${keep} mana` : ""}.`); }
        else f.log.push(`You can't hold the Hollow open any longer (${keep} mana). Your dead sink back.`); }
      return;
    }
    case "disarm": case "leap": {
      const stat = id === "disarm" ? st.cunning : st.agility;
      if (chance(s, 0.3 + stat * 0.035 - (g.tier - 1) * 0.1)) { res("You get past it cleanly."); g.loot.gold += ri(s, 3, 10); }
      else { const d = ri(s, 4, 9) * g.tier; s.hero.hp = Math.max(1, s.hero.hp - d); res(`The trap catches you. You lose ${d} health.`); }
      return;
    }
    case "pray": { const hl = Math.round(BL.maxHp(s) * 0.35); s.hero.hp = Math.min(BL.maxHp(s), s.hero.hp + hl); res(`Warmth spreads through you. +${hl} health.`); return; }
    case "defile": { s.hero.mana = BL.maxMana(s); if (chance(s, 0.3)) { const d = ri(s, 5, 10); s.hero.hp = Math.max(1, s.hero.hp - d); res(`You drink the shrine's power dry. Mana full. Something old bites back: -${d} health.`); } else res("You drink the shrine's power dry. Mana full."); return; }
    case "take": { if (chance(s, 0.12)) { const d = ri(s, 4, 8); s.hero.hp = Math.max(1, s.hero.hp - d); res(`A needle in the lock. -${d} health. The goods are still yours.`); } else res("Gold, rings, a jewelled cup."); g.loot.gold += ri(s, ...D.gold) * 1.5; if (chance(s, 0.12)) g.loot.pages++; return; }
    case "force": case "pick": case "speak": {
      const ok = id === "speak" ? true : chance(s, 0.3 + (id === "force" ? st.might : st.cunning) * 0.035);
      if (ok) { g.loot.gold += ri(s, ...D.gold) * 2; let t = "The door gives. Beyond it, an untouched tomb."; if (chance(s, 0.35)) { g.loot.pages++; t += " A loose page of the old script."; } if (chance(s, 0.12)) { const b = pick(s, Object.keys(C.BOOKS).filter(k => !s.books.includes(k) && !g.loot.books.includes(k))); if (b) { g.loot.books.push(b); t += ` A war book: ${C.BOOKS[b].name}.`; } } res(t); }
      else res("The door holds.");
      return;
    }
    case "rest": { s.hero.hp = Math.min(BL.maxHp(s), s.hero.hp + Math.round(BL.maxHp(s) * 0.25)); s.hero.mana = Math.min(BL.maxMana(s), s.hero.mana + 6); res("You rest a while in the dark."); return; }
    case "raisebones": {
      const n = Math.min(ri(s, 4, 9) * g.tier, BL.dominion(s) - BL.hollowUsed(s), Math.floor(s.hero.mana / 0.6));
      if (n <= 0) { res("The Hollow can hold no more."); return; }
      s.hero.mana -= Math.ceil(n * 0.6); s.hollow.skeleton += n; addNecro(s, n * 2);
      res(`${n} skeletons clatter up from the shelves and walk into the Hollow.`); return;
    }
    case "read": {
      const ok = s.origin === "book" || chance(s, 0.35 + st.cunning * 0.025 + s.hero.lore * 0.05);
      if (ok) { g.loot.pages += 1; res("You make out a fragment of the old lore. (+1 lore when you leave)"); } else res("The script means nothing to you.");
      return;
    }
    case "skip": res("You leave it be."); return;
    case "deeper": nextRoom(s, g); return;
    case "leave": leaveDungeon(s, g, 1); settle(s); return;
  }
};
function leaveDungeon(s, g, keep) {
  const gold = Math.round(g.loot.gold * keep * ((s.start || "kess") === "kess" ? 1.2 : 1)), lore = keep >= 1 ? g.loot.pages : 0;
  const parts = [];
  const gt = gain(s, { gold, lore, renown: g.cleared ? 0 : Math.round(g.floor / 2) });
  if (gt) parts.push(gt);
  if (keep >= 1) for (const b of g.loot.books) if (!s.books.includes(b)) { s.books.push(b); parts.push(C.BOOKS[b].name); }
  say(s, `You climbed out of ${C.DUNGEONS[g.site].name} after ${g.floor} floor${g.floor === 1 ? "" : "s"}${g.cleared ? ", the place cleared" : ""}. ${parts.join(", ")}.`);
  const corpses = keep >= 1 ? g.corpses : 0, champs = keep >= 1 ? g.champions : [];
  pop(s);
  if (s.origin && (corpses || champs.length)) { const rp = BL._.raisePending(s, { bodies: corpses, champions: champs, where: "dungeon", witnesses: 0 }); if (rp.bodies || rp.champions.length) push(s, rp); }
}

/* ---------- hunting ---------- */
BL.fieldName = b => { const P = C.PLACES[b.place]; return P ? P.name.replace(/^The /, "the ") : b.name; };   // v5.7.0: where it happened, not what the job was called
function startHunt(s, lair, party) {
  const c = C.CREATURES[lair]; if (!c) return;
  const men = Math.min(party || 0, BL.men(s));
  const f = foeFrom(s, lair, 1);
  startFight(s, f, { kind: "hunt", witnesses: men > 0, flee: true, summon: men === 0, done: "huntDone", data: { lair, party: men } },
    `You track ${theBeast(c)} to its lair near ${C.PLACES[c.place].name}${men ? `, with ${fmt(men)} of your men` : ", alone"}.`);
  if (men) { const fp = s.pending; fp.allies = { used: {}, dmg: Math.sqrt(men) * 1.6, hp: men * 3, desc: `${fmt(men)} of your men`, living: 1 }; }
}
BL.trophyChoices = function (s) {
  const t = s.pending; if (!t || t.type !== "trophy") return [];
  const c = C.CREATURES[t.lair], r = BL.artRank(s), room = BL.dominion(s) - BL.hollowUsed(s);
  const out = [{ id: "trophy", name: "Take the trophy", desc: `Sell the hide and claim the bounty: about ${c.reward} gold and ${s._slot2 ? Math.max(1, Math.round(c.renown * BL.SLOT2_RENOWN)) : c.renown} renown.`, ok: true }];
  if (s.origin) {
    let why = ""; if (r < c.rank) why = `Needs ${C.RANKS[c.rank]} rank necromancy.`; else if (room < c.dom) why = `Needs ${c.dom} free dominion (you have ${room}).`;
    out.push({ id: "raise", name: `Raise it`, desc: why || `Bind it into the Hollow as ${c.raised}. ${t.party ? "Your men are watching: you'll have to send them away first." : "No one is here to see."}`, ok: !why });
  }
  return out;
};
BL.trophy = function (s, id) {
  const t = s.pending; if (!t || t.type !== "trophy") return;
  const c = C.CREATURES[t.lair];
  if (id === "raise") {
    let txt = `You put your hand on ${theBeast(c)} and pull. It rises.`;
    if (t.party && !chance(s, 0.45 + s.hero.stats.cunning * 0.02)) txt += ` One of your men looked back. ${gain(s, { suspicion: 15 })}.`;
    else if (t.party) txt += " You sent the men ahead first. No one saw.";
    s.hollow.creatures.push({ key: t.lair, name: c.raised }); addNecro(s, 30 * c.rank);
    sys(s, `[SYSTEM] Raised ${c.raised}.`); chron(s, `Raised ${c.raised} into the Hollow.`, true);
    txt += ` ${gain(s, { renown: Math.round(c.renown / 2) })}.`;
    say(s, txt);
  } else say(s, `You took the trophy. ${gain(s, { gold: c.reward, renown: c.renown })}.`);
  pop(s); settle(s);
};

/* ---------- raising the dead ---------- */
function raisePending(s, o) { return { type: "raise", arm: Math.min(Math.round(o.bodies), Math.round(o.arm || 0)), bodies: Math.round(o.bodies), champions: o.champions || [], where: o.where, witnesses: o.witnesses || 0, men: o.men, place: o.place, done: 0 }; }
const graveOf = (s, p, n, base) => ({ men: p.men == null ? BL.men(s) : p.men, n, place: p.place, base });
BL.graveOf = graveOf;
BL.raiseInfo = function (s) {
  const p = s.pending; if (!p || p.type !== "raise") return null;
  const r = BL.artRank(s), room = BL.dominion(s) - BL.hollowUsed(s), perMana = C.RAISE_MANA[Math.max(0, r)];
  const byMana = Math.floor(s.hero.mana / perMana);
  const maxSk = Math.max(0, Math.min(p.bodies, room, byMana));
  const maxGh = r >= 1 ? Math.max(0, Math.min(p.bodies, Math.floor(room / 2), byMana)) : 0;
  const dk = r >= 2 && p.champions.length && room >= 10 && s.hero.mana >= 10;
  const G = p.witnesses && BL.graveOdds ? BL.graveOdds(s, { men: p.men == null ? BL.men(s) : p.men, n: maxSk }) : { pct: 0, sus: 0 };   // v6.0.0: somebody has to be there to see it (traces.js)
  return { r, room, maxSk, maxGh, dk, risk: G.sus, seen: G.pct, perMana };
};
BL.raise = function (s, kind, n) {
  const p = s.pending; if (!p || p.type !== "raise") return;
  const I = BL.raiseInfo(s);
  if (kind === "leave") { if (p.bodies) say(s, `You left ${fmt(p.bodies)} dead where they lay.`); pop(s); settle(s); return; }
  if (kind === "dk" && I.dk) {
    const name = p.champions.shift().replace(/^the Drowned Thane$/, "The Drowned Thane"); BL.syncDK(s); s.hollow.deathknight++; s.hollow.dkNames.push(BL.dkUnique(s, /^(an?|the) /.test(name) ? BL.champName(s, "knight") : name)); BL.dkWas(s, s.hollow.dkNames[s.hollow.dkNames.length - 1], { k: p.where === "dungeon" ? "grave" : "field", y: s.year, was: name }); s.hero.mana -= 10; addNecro(s, 40);
    // v1.5.9 (Renzio: no repeats): one [SYSTEM] line with the knight's real name, no second story line saying the same
    const dkn = s.hollow.dkNames[s.hollow.dkNames.length - 1];
    sys(s, `[SYSTEM] ${cap(dkn)} rises again as a death knight, yours now.`); chron(s, `Bound ${dkn} as a death knight.`, true);
    if (p.witnesses && BL.graveWork) { const t = BL.graveWork(s, graveOf(s, p, 1)); if (t) say(s, t === "Nobody saw." ? `Nobody saw you bind ${dkn}.` : t); }
    if (!p.bodies && !p.champions.length) { pop(s); settle(s); }
    return;
  }
  const max = kind === "ghoul" ? I.maxGh : I.maxSk; n = Math.min(max, n == null ? max : n);
  if (n <= 0) { pop(s); settle(s); return; }
  const an = Math.min(n, p.arm || 0);
  s.hollow[kind === "ghoul" ? "ghoul" : "skeleton"] += n; p.bodies -= n; p.arm = (p.arm || 0) - an; if (an) s.hollow[kind === "ghoul" ? "armGh" : "armSk"] = (s.hollow[kind === "ghoul" ? "armGh" : "armSk"] || 0) + an;
  s.hero.mana = Math.max(0, s.hero.mana - Math.ceil(n * I.perMana)); addNecro(s, Math.min(60, n * 0.8 + 4));
  let t = `You raised ${fmt(n)} ${kind === "ghoul" ? "ghoul" : "skeleton"}${n === 1 ? "" : "s"} into the Hollow${an ? `, ${fmt(an)} of them still in their mail` : ""}.`;
  if (p.witnesses && BL.graveWork) t = `${t} ${BL.graveWork(s, graveOf(s, p, n))}`.trim();
  say(s, t);
  if (!p.champions.length || !BL.raiseInfo(s).dk) { pop(s); settle(s); }
};

/* ---------- contracts and battles ---------- */
function refreshSeason(s, keepPool) {
  const R = s.renown;
  const pm = BL.poolMult && s.realm && s.realm.laws ? BL.poolMult(s) : 1;
  s.pool = { infantry: Math.round(Math.min(700, 10 + R * 2.6 + s.title * 20) * pm), archers: Math.round(Math.min(350, 5 + R * 1.3) * pm), cavalry: s.title >= 2 ? Math.round(Math.min(220, 4 + R * 0.6) * pm * (BL.srcCavPool ? BL.srcCavPool(s) : 1)) : 0 };   // v1.8.30: horse pastures
  s.contracts = s.title >= 1 ? genContracts(s) : [];
  if (chance(s, 0.35) || s.turn === 0) { const left = Object.keys(C.BOOKS).filter(b => !s.books.includes(b) && !s.market.books.includes(b)); if (left.length && s.market.books.length < 2) s.market.books.push(pick(s, left)); }
}
function armyPower(s) { return s.companies.reduce((a, c) => a + c.men * C.UNITS[c.type].power * C.GEAR[c.gear].mult * C.VETERANCY[BL.vet(c)].mult, 0); }
BL.armyPower = armyPower;
function genContracts(s) {
  const men = Math.max(5, BL.men(s)), out = [], T = s.title;
  // v1.8.39 (Renzio: "who could pay thousands to guard merchants? skip contracts when I'm a lord"): a lord's board holds deeds, not
  // contracts: outlaws and reavers in his lands, holding the pass, his liege's summons. No caravans to guard.
  const kinds = T >= 4 ? [["bandits", 4]] : [["escort", 3], ["bandits", 4]];
  if (T >= 2 || men >= 80) kinds.push(["raiders", 3], ["pass", 2]);
  if (T >= 3 || men >= 350) kinds.push(["skirmish", 4]);
  // v1.7.3 (Renzio): a fuller board, from a few stragglers to more than you can handle
  const n = ri(s, 5, 6);
  // v1.7.7: try each kind once before repeating one, and repeats get their own name
  for (let i = 0; i < n; i++) { const left = kinds.filter(k => !out.some(c => c.kind === k[0])); out.push(makeContract(s, wpick(s, left.length ? left : kinds), men, i, n)); }
  return out;
}
const ENEMY = {
  bandits: { mix: [["bandits", 0.85], ["archers", 0.15]], tactics: ["line"], pay: 2.6, champ: "banditchief" },
  raiders: { mix: [["raiders", 0.7], ["horsearch", 0.15], ["archers", 0.15]], tactics: ["line", "feigned"], pay: 3, champ: "knight" },
  clansmen: { mix: [["clansmen", 0.85], ["archers", 0.15]], tactics: ["line", "shieldwall"], pay: 3, champ: "knight" },
  host: { mix: [["levy", 0.55], ["infantry", 0.25], ["archers", 0.1], ["knights", 0.1]], tactics: ["line", "shieldwall", "hammer"], pay: 3.2, champ: "knight" }
};
function enemyArmy(s, kind, menTarget) {
  const E = ENEMY[kind];
  // Largest remainders keep the garrison exact, even for a single defender.
  const total = Math.max(0, Math.round(menTarget)), weight = E.mix.reduce((a, x) => a + x[1], 0);
  const raw = E.mix.map(([, share]) => total * share / weight), counts = raw.map(Math.floor);
  const order = raw.map((_, i) => i).sort((a, b) => (raw[b] - counts[b]) - (raw[a] - counts[a]));
  for (let i = 0, left = total - counts.reduce((a, x) => a + x, 0); i < left; i++) counts[order[i]]++;
  const units = E.mix.map(([type], i) => ({ type, men: counts[i], q: 1, xp: 0 })).filter(u => u.men > 0);
  return { kind, units, gen: clamp(Math.round(1 + Math.sqrt(menTarget) / 9 + rf(s, -1, 1.5)), 1, 7), tactics: E.tactics.slice(), champion: E.champ };
}
const LADDER = [[0.15, 0.3], [0.3, 0.5], [0.5, 0.75], [0.75, 1.0], [1.0, 1.3], [1.3, 1.8]];
const bandRoll = (s, i) => { let x = Math.imul(((s.seed || 1) ^ Math.imul(s.turn + 1, 40503)) + i * 7919, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
function makeContract(s, kind, men, i, n) {
  const pw = armyPower(s) + BL.heroWorth(s);
  const L = LADDER[Math.min(LADDER.length - 1, n === 5 && i >= 4 ? 5 : i)] || [0.55, 1.35], mult = rf(s, L[0], L[1]);
  const K = BL.start(s), HP = BL.hplace, HM = BL.home(s);
  const P = { escort: { place: pick(s, [HP(K.battle), HP(K.town), K.forest]), enemy: "bandits", att: "them", name: `Guard a ${["salt", "wool", "wine", "grain", "silver", "spice"][i % 6]} caravan`, desc: "Escort a caravan. It may be ambushed, or not." },
    bandits: { place: pick(s, [K.forest, K.fen, K.hills]), enemy: "bandits", att: "you", name: (() => { const b = BL.freshBandit(s); return `Clear out ${b}${/s$/.test(b) ? "'" : "'s"} band`; })(), desc: "Attack a bandit camp." },
    raiders: { place: pick(s, [HP(K.grant), HP(K.battle), HP(K.town)]), enemy: "raiders", att: "them", name: `Defend ${pick(s, C.NAMES.town)} from raiders`, desc: "Raiders are coming over the hills. Meet them." },
    pass: { place: K.pass, enemy: "clansmen", att: "them", name: `Hold ${HM.pass.replace(/^the /, "the ")} for a season`, desc: K.prov === "dusk" ? "Saltreach raiders want the causeway. Hold it." : "Clansmen want the pass. Hold it." },
    skirmish: { place: pick(s, [HP(K.battle), HP(K.grant), K.hills]), enemy: "host", att: pick(s, ["you", "them"]), name: `Fight for ${s.title >= 4 ? `House ${HM.house}` : HM.patronShort} against ${enemyLordName(s)}`, desc: "A border war between lords. Real armies, real knights." } }[kind];
  const powPerMan = { bandits: 0.78, raiders: 1.05, clansmen: 1, host: 0.95 }[P.enemy];
  // v7.12.1 (Renzio): a big job was 4,000 men, every time. Now it's about that: 2,200 to 5,800, as often under as over, so the work is as hard and pays as well as it did. No dice: the same board says the same number twice
  const want = Math.max(8, Math.round(pw * mult / powPerMan)), enemyMen = want <= 4000 ? want : Math.round(4000 + clamp(want - 4000, 300, 1800) * (bandRoll(s, i) + bandRoll(s, i + 50) - 1));
  const e = enemyArmy(s, P.enemy, enemyMen);
  const ambush = kind === "escort" ? chance(s, 0.6) : true;
  const pay = Math.round((25 + enemyMen * ENEMY[P.enemy].pay * (kind === "escort" ? 0.8 : 1)) * (s.title >= 1 && s.title <= 3 ? 1.25 : 1));   // v2.8.13 (Renzio: Lord sooner): sellsword years pay a quarter more
  const ratio = pw / (enemyMen * powPerMan);
  const diff = BL.oddsLabel(BL.jobWin(ratio));
  const c = { id: `${s.turn}-${i}`, kind, name: P.name, desc: P.desc, place: P.place, terrain: C.PLACES[P.place].terrain, att: P.att, enemy: e, est: enemyMen, pay, diff, ambush };
  if (s.title >= 4 && BL.makeDeed) BL.makeDeed(s, c, i);   // v1.8.39: deeds (prosper.js)
  BL.tollJob(s,c);
  if (BL.dressJob) BL.dressJob(s, c);   // v5.3.0: who is asking, by name
  return c;
}
function enemyLordName(s) {
  if (!s.realm) return pick(s, C.NAMES.enemyLord);
  const K = BL.start(s), provs = K.prov === "kess" ? ["winter", "spine", "dusk"] : C.PROVINCES[K.prov].adj.filter(p => C.PROVINCES[p].house !== K.house);
  const ids = Object.keys(s.realm.hold).filter(id => s.realm.hold[id].lord && provs.includes(C.HOLDINGS[id].prov) && s.realm.hold[id].liege !== "you" && !(BL.houseSworn && BL.houseSworn(s, s.realm.hold[id].liege)));   // v6.0.0: nor a house that has knelt
  return ids.length ? s.realm.hold[pick(s, ids)].lord.name : pick(s, C.NAMES.landless);   // v7.0.0: with nobody left to name it was a lord who'd sworn to you, or died
}
function runContract(s, c, led, share) {
  share = clamp(+share || 1, 0.1, 1);
  const J = BL.jobCos(s), others = J ? J.filter(x => !led || x.id !== led.id).length : s.companies.length - 1, who = led ? `${led.captain.name} took ${led.name}${others > 0 ? ` and ${others === 1 ? "one more company" : `${others} more companies`}` : ""} on the contract. ` : "";
  const lone = !!s._alone; if(lone || c.kind!=="escort" || !c.ambush || !s.orders.retreat || c.est < BL.jobMen(s)*share*s.orders.retreat) BL.tollAccept(s,c);
  if (c.kind === "escort" && !c.ambush) { say(s, `${who}The caravan reached the coast without trouble. ${gain(s, { gold: c.pay, renown: led ? 0 : 1 })}.`); if (BL.jobDone) BL.jobDone(s, c, true); return; }
  const est = c.est, mine = BL.jobMen(s) * share;
  if (!lone && s.orders.retreat && est >= mine * s.orders.retreat) { say(s, `${who}Your standing orders say not to fight at ${s.orders.retreat} to 1, so the contract was turned down at the last moment. ${gain(s, { renown: -2 })}.`); return; }
  startBattle(s, { name: `${c.name}`, place: c.place, att: c.att, enemy: c.enemy, contract: c, led, share,
    intro: c.kind === "escort" ? `Bandits burst out of the trees at ${C.PLACES[c.place].name}!` : `${c.desc} At ${C.PLACES[c.place].name}.` });
}
BL.startBattle = startBattle;
// v0.6.8: the odds of a contract if you send only part of your men (share 0.1-1). Rough: your tactics move it.
const PPM = { bandits: 0.78, raiders: 1.05, clansmen: 1, host: 0.95 };
/* v3.2.0 (Renzio: "I find myself losing easy battles too often"): the shown odds were honest, but "Easy" covered fights won only
   ~68-88% of the time. The words now follow the chance: Easy is 78%+, and a new "Likely" covers 60-77%. */
BL.oddsLabel = w => w >= 90 ? "Very easy" : w >= 78 ? "Easy" : w >= 60 ? "Likely" : w >= 45 ? "Even" : w >= 25 ? "Hard" : "Deadly";
// v5.3.0 (Renzio): what really happens, not a formula. Strength against theirs, and the fights won in 100: led by you, and by a captain
// (who does better than you'd fear when outnumbered). Measured by tools/jobsim.js, which fails if these drift from the battles.
C.JOB_WIN = [[0.15, 2, 10], [0.25, 3, 15], [0.38, 10, 22], [0.53, 24, 33], [0.67, 39, 43], [0.82, 53, 56], [0.97, 61, 68], [1.12, 66, 74], [1.3, 75, 79], [1.55, 84, 85], [1.9, 91, 89], [2.5, 95, 95], [3.8, 98, 98], [6, 99, 99]];
BL.jobWin = function (r, cap) { const T = C.JOB_WIN, k = cap ? 2 : 1; if (!(r > T[0][0])) return T[0][k]; for (let i = 1; i < T.length; i++) if (r <= T[i][0]) { const a = T[i - 1], b = T[i]; return Math.round(a[k] + (b[k] - a[k]) * (r - a[0]) / (b[0] - a[0])); } return T[T.length - 1][k]; };
// a caravan meets nobody four times in ten (genContracts), so the job is likelier done than the fight is won
BL.jobDoneOdds = (c, w) => c.kind === "escort" ? Math.round(100 - 0.6 * (100 - w)) : w;
BL.contractOdds = function (s, c, share = 1, led = false, cos = null) {
  const U = BL.used(s), TI = U.tired || {};
  if (cos && LONG_JOB[c.kind]) cos = cos.filter(id => !U.cos[id]);   // v1.8.37: drilled men stay home from a long job, and fight tired on a short one
  const all = BL.men(s), sub = cos ? s.companies.filter(x => cos.includes(x.id)).reduce((a, x) => a + x.men * (TI[x.id] ? 0.9 : 1), 0) : all, part = all ? sub / all : 1;
  // v2.8.6 (Renzio: "I knew their army was way bigger but why was the odds still even?"): weigh your men by the ground, the way the
  // battle does (cavalry at 0.7 in a pass), and their spearmen's edge against a charge in the first two rounds
  const T = C.TERRAIN[(C.PLACES[c.place] || {}).terrain] || {}, list = cos ? s.companies.filter(x => cos.includes(x.id)) : s.companies;
  const kn = BL.jobKinds ? BL.jobKinds(c, sub * clamp(share, 0.1, 1)) : null, bn = x => kn ? BL.knackMult(x, kn) * BL.stdMult(x) : 1;   // v5.3.1
  const pOf = x => x.men * C.UNITS[x.type].power * C.GEAR[x.gear].mult * C.VETERANCY[BL.vet(x)].mult * (TI[x.id] && cos ? 0.9 : 1);
  const raw = list.reduce((a, x) => a + pOf(x), 0), ground = list.reduce((a, x) => a + pOf(x) * (T[C.UNITS[x.type].cls] || 1) * bn(x), 0);
  const cavShare = sub ? list.filter(x => C.UNITS[x.type].cls === "cav").reduce((a, x) => a + x.men, 0) / Math.max(1, list.reduce((a, x) => a + x.men, 0)) : 0;
  const spearEdge = 1 + 0.6 * (2 / 3) * 0.25 * Math.min(1, cavShare / 0.3);
  const base = raw ? armyPower(s) * part * (ground / raw) : armyPower(s) * part;
  const pw = base * clamp(share, 0.1, 1) + (led ? 0 : BL.heroWorth(s) * (BL.oneMan ? BL.oneMan(s, c.est) : 1)), ratio = pw / Math.max(1, c.est * (PPM[c.enemy.kind] || 1) * spearEdge);
  const fight = BL.jobWin(ratio, led), win = BL.jobDoneOdds(c, fight), diff = BL.oddsLabel(win);
  return { diff, ratio, win, fight, men: Math.round(sub * clamp(share, 0.1, 1)) };
};
function startBattle(s, o) {
  const T = C.PLACES[o.place].terrain;
  const U0 = BL.used(s), away = (BL.awayCompanies ? BL.awayCompanies(s) : []).concat(U0.cur ? Object.keys(U0.cos).map(Number).filter(i => !U0.cur.includes(i)) : []);
  // v1.4: only the companies on this job go (others stay free), and a send map says how many of each
  const snd = o.send || (s._army && s._army.send), cur = s._alone ? [] : s._acting ? U0.cur : null;
  const you = { name: s.company ? s.company.name : "Your band", units: s.companies.filter(c => c.men > 0 && !away.includes(c.id) && (!cur || cur.includes(c.id)) && (!snd || +snd[c.id] > 0)).map(c => { const n = snd ? Math.min(c.men, Math.max(1, Math.round(+snd[c.id]))) : o.share && o.share < 1 ? Math.max(1, Math.round(c.men * o.share)) : c.men; return { co: c.id, name: c.name, type: c.type, men: n, m0: n, q: C.GEAR[c.gear].mult * (BL.srcUnitQ ? BL.srcUnitQ(s, c) : 1) * (U0.tired && U0.tired[c.id] ? 0.9 : 1), plate: c.gear === 3, vet: C.VETERANCY[BL.vet(c)].mult * capMult(c) }; }), gen: BL.genLevel(s) };
  if (o.led) you.gen = Math.max(1, Math.min(10, Math.round(BL.cmdOf(o.led.captain) * 0.7 + (ctr(o.led, "veteran") ? 1 : 0))));
  else if(!BL.minor(s)) you.units.unshift({ hero: 1, name: s.hero.name, type: "hero", men: 1, pow: BL.heroWorth(s), q: 1, vet: 1 });
  if (o.allies) for (const a of o.allies) if (a.men > 0) you.units.push({ ally: 1, name: a.name, type: a.type, men: a.men, m0: a.men, q: a.q || 1, vet: 1, from: a.from || null, turn: a.turn || 0 });
  const them = { kind: o.enemy.kind, name: o.enemyName || o.enemy.kind, units: o.enemy.units.map(u => ({ ...u, m0: u.men, q: (u.q || 1) * (o.enemy.q || 1), vet: 1 })), gen: o.enemy.gen, tactics: o.enemy.tactics, champion: o.enemy.champion ? named(s, foeFrom(s, o.enemy.champion, 1 + o.enemy.gen * 0.06), o) : null };
  const b = { type: "battle", id: `b${s.turn}-${(s.bSeq = (s.bSeq || 0) + 1)}`, ekind: o.enemy.kind, name: o.name, place: o.place, terrain: T, att: o.att, you, them, phase: "setup", round: 0, mom: 0,
    morale: { you: 100 + (BL.moraleBonus ? BL.moraleBonus(s) : 0), them: 100 }, start: { you: sumMen(you), them: sumMen(them) }, log: [o.intro], scouted: 0, known: 0, tYou: "line", tThem: null, rounds: [], summoned: 0, hollowShare: 0,
    contract: o.contract || null, big: !!o.big, reserve: null, duel: null, champDead: 0, feint: null, theirFeint: null, chain: o.chain || null, war: o.war || null,
    led: o.led ? { co: o.led.id, name: o.led.captain.name, trait: (o.led.captain.traits || []).find(t => ["bold", "cautious", "scout"].includes(t)) || null } : null };
  if (s._alone) { b.alone = 1; if (o.night) b.mask = 1; } if (o.light) b.nm = o.light;   // v9.1.0
  if (!b.alone && s.companies.some(c => !away.includes(c.id) && ctr(c, "steady"))) b.morale.you += 6;
  b.tThem = aiTactic(s, b);
  if (BL.armySetup) BL.armySetup(s, b, o);   // v1.4: commanders, their perks, champions
  b.cmd = battleCmd(s, o, them);   // v1.3: who leads each side, for the replay's commander symbols
  push(s, b);
  if (BL.onBattleStart) BL.onBattleStart(s, b);
  if (b.led) autoBattle(s, b);
}
/* v1.3 (Renzio): each side's commander gets a symbol: your crest (a crown once you're King); anyone holding a seat shows
   that seat's symbol (First Pillar, Marshal...); other captains a helm; enemy lords their house crest. */
BL.roleSym = function (s, name) {
  if (!name) return null;
  const K = s.court;
  if (K) {
    for (const k in K.seats || {}) if (K.seats[k] && K.seats[k].name === name) return k;
    const w = (K.wall || []).find(x => x.name === name); if (w) return w.keeper ? "keeper" : "pillar";   // v1.3.2: every Pillar shows a pillar; the First Pillar a grander one (Renzio picked the scrolled capital)
  }
  const W = BL.watch && s.realm && BL.watch(s); if (W && W.cmd && W.cmd.name === name) return "watch";
  if (BL.marshal && s.hollow && BL.marshal(s) === name) return "marshal";
  return null;
};
function battleCmd(s, o, them) {
  let you;
  if (o.led) you = { n: o.led.captain.name, sym: BL.roleSym(s, o.led.captain.name) || "helm" };
  else if(BL.minor(s))you={n:s.dyn.regent?.who||"The council",sym:"helm"};
  else you = { n: s.hero.name, sym: BL.roleSym(s, s.hero.name) || "crest", crest: (s.house && s.house.sigil) || (s.company && s.company.banner) || null, crown: s.title >= 6 ? 1 : 0 };
  const k = o.enemy.kind, wid = o.war && o.war.id, R = s.realm;
  const house = o.house || (wid && o.war && ["field", "storm", "relief"].includes(o.war.kind) && R && R.hold[wid] && C.HOUSES[R.hold[wid].liege] ? R.hold[wid].liege : null);
  const ch = them.champion && them.champion.name;
  let n = ch || them.name, sym = k === "gloam" ? "skull" : k === "beasts" ? "claw" : "helm";
  if (o.war && o.war.kind === "field" && wid && BL.lordName) n = BL.lordName(s, wid);
  else if (house && o.war && o.war.kind === "relief") n = C.HOUSES[house].head;
  return { you, them: { n: String(n || "The enemy").replace(/^./, c => c.toUpperCase()), sym: house ? "crest" : sym, house: house || null } };
}
/* A captain fights it out without you: sensible choices, no dead, no duels. */
function autoBattle(s, b) {
  const L = b.led;
  if (L.trait === "scout" || chance(s, 0.5)) BL.battleSetup(s, "scout");
  const ok = BL.tacticOptions(s).filter(x => x.ok).map(x => x.id);
  let t = "line";
  if (b.known) { let bv = 0; for (const x of ok) { const v = C.MATCHUP[x][b.tThem]; if (v > bv) { bv = v; t = x; } } }
  else t = ["spearhead", "gravetide", "bonewall", "pass", "longbow", "shieldwall", "hammer", "envelop", "rotation", "line"].find(x => ok.includes(x)) || "line";
  BL.battleSetup(s, "tactic", t); BL.battleSetup(s, "begin");
  for (let g = 0; g < 20 && s.pending === b && b.phase !== "done"; g++) {
    const ids = BL.roundChoices(s).filter(c => c.ok && !["summon", "duel", "withdraw"].includes(c.id)).map(c => c.id);
    let c = ids[0];
    if (b.round === 1) c = ids.includes("loose") ? "loose" : b.att === "them" || L.trait === "cautious" ? "hold" : "advance";
    else if (b.round === 2) c = ids.includes("pursue_feint") ? (b.known && b.tThem === "feigned" || L.trait === "cautious" ? "hold_line" : "pursue_feint") : ids.includes("feign") ? "feign" : L.trait === "bold" ? "commit" : "reserve";
    else c = ids.includes("pursue") && L.trait !== "cautious" ? "pursue" : "press";
    if (!ids.includes(c)) c = ids[0];
    if (b.hollowHost && !b.summonSel && !b.sumTried && BL.roundChoices(s).some(x => x.id === "summon" && x.ok)) { c = "summon"; b.sumTried = 1; }   // v5.5.0: asked once, or a host nobody can answer never ends. v1.6.8: a death knight leading your dead brings them all
    BL.battleRound(s, c);
  }
  if (s.pending === b && b.phase === "done") { b.pendingRaise = null; BL.battleContinue(s); }
}
const sumMen = side => side.units.reduce((a, u) => a + (u.hero ? 0 : u.men), 0);
const ctr = (c, t) => !!(c && c.captain && c.captain.traits && c.captain.traits.includes(t));
BL.ctr = ctr;
BL.cmdOf = k => Math.max(1, (k.skill || 1) - (k.acting ? 1 : 0));
// v1.8.3 (Renzio): knights outrank non-knights wherever the game picks for you (merges, step-ups, stand-ins, default leaders)
BL.isSer = p => !!(p && /^(Ser|Dame) /.test(p.name || ""));
BL.rankCmp = (a, b) => (BL.isSer(b) - BL.isSer(a)) || ((b.skill || 1) - (a.skill || 1));
BL.capCmp = (a, b) => BL.rankCmp(a.captain || {}, b.captain || {});
BL.takeLt = function (c, skip) { const L = (c.lts || []).filter(l => !(skip || []).includes(l)).sort(BL.rankCmp); const k = L[0]; if (k) c.lts.splice(c.lts.indexOf(k), 1); return k || null; };   // v1.7.8: a lieutenant standing in commands a step lower
// v1.8.2: a beast pack follows its alpha, your own beast (c.alpha)
function capMult(c) { const k = c.captain; if (!k) return c.alpha ? 1.06 : 1; return 1 + 0.015 * BL.cmdOf(k) + (k.traits && k.traits.includes("bold") ? 0.06 : 0) + (k.blade ? 0.05 : k.arms && k.arms.q === "master" ? 0.02 : 0); }   // v3.3.2: a master blade +2%
BL.capMult = capMult;
function shareOf(side, cls) { const t = sumMen(side) || 1; return side.units.filter(u => !u.hero && C.UNITS[u.type].cls === cls).reduce((a, u) => a + u.men, 0) / t; }
BL.heroWorth = s => BL.minor(s) ? 0 : Math.round(BL.swordPow(s) * 0.9 + (Math.min(3.5, s.hero.armour) + BL.steelOf(s)) * 1.5);
// v3.2.0: what they might use, without the dice (for the warning before you lock in a formation)
BL.theirLikely = function (s, b) { try { const seen = new Set(); const r0 = s.rng; for (let i = 0; i < 12; i++) seen.add(aiTactic(s, b)); s.rng = r0; return [...seen]; } catch (e) { return []; } };
function aiTactic(s, b) {
  const T = C.TERRAIN[b.terrain], them = b.them, opts = [["line", 1]];
  const def = b.att === "you";
  for (const t of them.tactics) {
    if (t === "shieldwall" && shareOf(them, "inf") >= 0.5) opts.push([t, 2]);
    if (t === "hammer" && shareOf(them, "cav") >= 0.08 && !["forest", "marsh", "pass"].includes(b.terrain)) opts.push([t, 2.5]);
    if (t === "feigned" && shareOf(them, "cav") >= 0.12 && b.terrain !== "marsh") opts.push([t, 2]);
  }
  if (def && T.pass && them.tactics.includes("pass")) opts.push(["pass", 4]);
  if ((b.ekind || them.kind) === "host" && them.gen >= 4 && shareOf(them, "inf") >= 0.6) opts.push(["rotation", 1.5]);
  if ((b.ekind || them.kind) === "host" && them.gen >= 5 && shareOf(them, "cav") >= 0.08 && !["forest", "marsh", "pass"].includes(b.terrain)) opts.push(["envelop", 1.5]);
  if (def && (b.terrain === "pass" || b.terrain === "ford") && (b.ekind || them.kind) === "clansmen") opts.push(["pass", 3]);
  return wpick(s, opts);
}
BL.tacticOptions = function (s) {
  const b = s.pending; if (!b || b.type !== "battle") return [];
  const out = [], you = b.you, inf = shareOf(you, "inf"), cav = shareOf(you, "cav"), def = b.att === "them";
  const drilled = (t, cls) => s.companies.some(c => c.men > 0 && C.UNITS[c.type].cls === cls && c.drills[t]);
  for (const t of Object.keys(C.TACTICS)) {
    let why = "";
    if (!s.tactics[t]) why = "You don't know it yet.";
    else if (t === "shieldwall" && inf < 0.5) why = "Needs spearmen to be at least half your army.";
    else if (t === "hammer") { if (["forest", "marsh", "pass"].includes(b.terrain)) why = "No room for cavalry to wheel here."; else if (cav < 0.1) why = "Needs cavalry to be a tenth of your army."; else if (!drilled("hammer", "inf") || !drilled("hammer", "cav")) why = "Drill infantry and cavalry in it first."; }
    else if (t === "feigned") { if (b.terrain === "marsh") why = "Not in a marsh."; else if (cav < 0.15) why = "Needs cavalry to be a sixth of your army."; else if (!drilled("feigned", "cav")) why = "Drill your cavalry in it first."; }
    else if (t === "pass") { if (!def) why = "Only when you're defending."; else if (!["pass", "ford"].includes(b.terrain)) why = "Needs a pass or a ford."; else if (!drilled("pass", "inf")) why = "Drill your spearmen in it first."; }
    else if (t === "envelop") { if (["forest", "marsh", "pass"].includes(b.terrain)) why = "Needs open ground to swing the wings."; else if (cav < 0.1) why = "Needs cavalry to be a tenth of your army."; else if (!drilled("envelop", "inf") || !drilled("envelop", "cav")) why = "Drill infantry and cavalry in it first."; }
    else if (t === "rotation") { if (inf < 0.6) why = "Needs spearmen to be three fifths of your army."; else if (!drilled("rotation", "inf")) why = "Drill your spearmen in it first."; }
    else if (t === "longbow") { if (!def) why = "Only when you're defending."; else if (shareOf(you, "arch") < 0.25) why = "Needs archers to be a quarter of your army."; else if (!drilled("longbow", "arch")) why = "Drill your archers in it first."; }
    out.push({ id: t, name: C.TACTICS[t].name, ok: !why, why, mastered: s.tactics[t] && s.tactics[t].m });
  }
  return out;
};
BL.battleSetup = function (s, cmd, val) {
  const b = s.pending; if (!b || b.type !== "battle" || b.phase !== "setup") return;
  if (cmd === "tactic") { const o = BL.tacticOptions(s).find(x => x.id === val); if (o && o.ok) b.tYou = val; }
  else if (cmd === "scout" && !b.scouted) {
    b.scouted = 1;
    if (chance(s, 0.45 + s.hero.stats.cunning * 0.025 + (b.them.gen < 3 ? 0.1 : 0) + (s.companies.some(c => ctr(c, "scout")) ? 0.12 : 0))) { b.known = 1; b.log.push(`Your scouts got close. ${b.tThem === "fabian" ? "They mean to keep out of your reach" : `They'll fight in ${aTac(b.tThem)}`}. True numbers: ${fmt(b.start.them)}.`); }
    else b.log.push("Your scouts came back with nothing useful.");
  }
  else if (cmd === "withdraw") { b.phase = "done"; b.result = "declined"; b.log.push("You refuse the fight and march away."); finishBattle(s, b); }
  else if (cmd === "begin") { b.phase = "r1"; b.round = 1; b.log.push(b.tYou === "fabian" ? "You keep out of their reach." : `You form up in ${aTac(b.tYou)}.`); }
};
BL.roundChoices = function (s) {
  const b = s.pending; if (!b || b.type !== "battle" || !/^r/.test(b.phase)) return [];
  const out = [], add = (id, name, desc, ok = true) => out.push({ id, name, desc, ok });
  const hasArch = shareOf(b.you, "arch") > 0.05, def = b.att === "them", hollow = s.origin && BL.hollowCount(s) > 0 && !b.summoned;
  if (b.round === 1) {
    if (hasArch) add("loose", "Loose arrows", "Your archers open the battle.");
    add("advance", "Advance", def ? "Leave your ground and meet them." : "Close the distance steadily.");
    add("hold", "Hold your ground", def ? "Make them come to you." : "Wait for them to move. Attackers gain little by waiting.");
  } else if (b.round === 2) {
    if (b.theirFeint === "shown") {
      const hint = b.known && b.tThem === "feigned" ? " Your scouts said they practise a feigned retreat." : b.known ? " Your scouts saw no sign they drill a feint." : "";
      add("pursue_feint", "Pursue them", `Ride them down: a rout, or a trap?${hint}`);
      add("hold_line", "Hold the line", "Let them go and keep your formation.");
      return out;
    }
    const held = b.you.units.find(u => u.back);   // v5.3.1: a company you named
    add("commit", held ? `Send in ${held.name}` : "Commit the reserves", held ? "Everything in, now, and them with it. Less left for the end." : "Throw everything in now. Less left for the end.");
    add("reserve", held ? `Keep ${held.name} back` : "Hold the reserves", held ? "Weather the clash without them. They come in fresh at the end, or cover you if it breaks." : "Weather the clash; keep fresh men for the end.");
    if (b.tYou === "feigned") add("feign", "Feign flight", "Your cavalry pretends to break. If they chase, turn and crush them.");
    if (!BL.minor(s) && b.them.champion && !b.duel && !b.champDead) add("duel", "Challenge their champion", s.hero.hp <= BL.maxHp(s) * 0.4 ? `You're too badly hurt: it needs more than ${Math.floor(BL.maxHp(s) * 0.4)} health.` : `${cap(b.them.champion.name)} rides along their line. Fight them yourself.`, s.hero.hp > BL.maxHp(s) * 0.4);
  } else {
    add("press", "Press the attack", "Everything into one last push.");
    if (b.mom > 0) add("pursue", "Press and pursue", "Win, then ride down the routed: more dead, fewer survivors.");
    add("withdraw", "Sound the retreat", "Save your men. Lose the field.");
  }
  if (hollow) add("summon", `Summon ${BL.armyName(s)}`, `Choose who comes, and how many. ${fmt(BL.hollowCount(s))} dead wait. ${b.hollowHost ? "In the Hollow they come free, and nothing living sees." : "Anyone who survives will talk."}`, (() => { const p = BL.clampSummon(s, BL.summonPreset(s, "all", "battle"), "battle"); return BL.summonCount(p) > 0 && BL.summonCost(s, p, "battle") <= s.hero.mana; })());
  return out;
};
BL.battleRound = function (s, choice, arg) {
  const b = s.pending; if (!b || b.type !== "battle" || !/^r/.test(b.phase)) return;
  if (b.phase === "rw") return BL.walkAnswer(s, b, choice);   // v9.0.0: who gets home (seen.js)
  if (b.phase === "rv") return BL.veilAnswer(s, b, choice);   // v9.0.0: "Let them see"
  if (choice === "duel" && BL.minor(s)) return;
  if (choice === "duel") {
    b.log.push(`You ride out and call ${b.them.champion.name} to single combat.`);
    startFight(s, { ...b.them.champion }, { kind: "duel", witnesses: true, yield: true, flee: false, done: "battleDuel" }, `Both armies fall silent as you face ${b.them.champion.name}.`);
    return;
  }
  if (choice === "summon") {
    const sel = BL.clampSummon(s, arg || (b.hollowHost && s._hostSel) || BL.summonPreset(s, "all", "battle"), "battle"), cost = BL.summonCost(s, sel, "battle");
    if (!BL.summonCount(sel) || cost > s.hero.mana) return;
    s.hero.mana -= cost; b.summonSel = sel; b.summonPow = BL.summonPower(s, sel) * 0.85; s.lastSummon = sel;
  }
  resolveRound(s, b, choice);
};
function sideStrength(s, b, side, who) {
  const T = C.TERRAIN[b.terrain]; let st = 0;
  // v1.4 unit roles: spears hold a charge (+25% against horse, opening and clash); archers falter with no line in front
  const other = who === "you" ? b.them : b.you, spear = b.round <= 2 ? 1 + 0.25 * Math.min(1, shareOf(other, "cav") / 0.3) : 1, noLine = shareOf(side, "inf") < 0.25 ? 0.8 : 1;
  for (const u of side.units) {
    if (u.hero) { st += u.pow * (b.heroDown ? 0.3 : BL.oneMan && who === "you" ? BL.oneMan(s, sumMen(b.them)) : 1); continue; }   // v9.1.0: one good sword against a few
    if (u.back || u.ran) continue;   // v5.3.1: held in reserve, behind the hill. v9.0.0: or gone home, and only your dead left
    const U = C.UNITS[u.type]; let p = u.men * U.power * u.q * (u.vet || 1) * (T[U.cls] || 1);
    if (U.cls === "inf") p *= spear; else if (U.cls === "arch") p *= noLine;
    if (u.plate && T.plate) p *= T.plate;
    if (who === "them" && b.brk) p *= b.brk[U.cls] == null ? b.brk.inf : b.brk[U.cls];   // v8.2.1: what a great beast has made of them (beasts.js)
    if (who === "you" && u.co) { const c = s.companies.find(x => x.id === u.co); if (c && c.honour && b.start && b.start.them > b.start.you) p *= 1.08;   // v5.3.0: a company that carries a dead captain's name
      if (c && c.captain && c.captain.blade) { p *= 1.08; if ((C.BLADES[c.captain.blade] || {}).spear && b.them.units.some(x => (C.UNITS[x.type] || {}).cls === "cav")) p *= 1.06; }
      if (BL.knackMult) p *= BL.knackMult(c, BL.battleKinds(b)) * BL.stdMult(c) * BL.lineMult(s, b, u); }   // v0.7.6: a captain with a starfall blade (v1.1.2: a spear holds horse)
    st += p;
  }
  if (who === "you" && s.hero.blade && !b.heroDown && side.units.some(u => u.hero)) st *= 1.06;   // v0.7.6: men fight harder beside a starfall blade
  if (who === "you" && b.gloam && (b.arrows || (s.sf && s.sf.arrows > 0 && (s.sf.arrows--, b.arrows = 1)))) st *= 1.3;   // v1.1.2: a quiver of starfall arrows against the Gloam
  if (who === "you" && b.summoned) st += b.summonPow != null ? b.summonPow : BL.hollowPower(s) * 0.85;
  if (b.aro && BL.arisePow) { if (who === "you") st += BL.arisePow(s, b); else st *= 1 - 0.15 * Math.min(1, b.aro.n / Math.max(1, 0.05 * sumMen(b.them))); }   // v8.0.0: the fallen got up, and they're behind them (risen.js)
  if (who === "you" && b.perks) st *= 1 + 0.05 * (b.perks.bold || 0) + 0.03 * (b.perks.proud || 0);   // v1.4: the commanders' traits
  if (who === "you" && b.eld) st = (st + b.eld.pow) * BL.eldMult(b);   // v8.0.0: whoever ruled before you, one last time (afterdeath.js)
  if (who === "you" && b.champPow) st += b.champPow;   // v1.4: each commander on the field fights as a champion
  return st;
}
function resolveRound(s, b, choice) {
  const r = b.round, T = C.TERRAIN[b.terrain];
  let mY = 1, mT = 1; const notes = [], film = {};   // v7.0.0, film: what the picture of it needs and the numbers don't say
  if (r === 2 && !b.turnChecked) {
    b.turnChecked = 1; b.turned = b.turned || []; const foot = b.you.units.filter(u => !u.hero);
    if (!b.gloam) for (const u of b.you.units.slice()) if (u.ally && u.turn && chance(s, u.turn * (BL.turnMult ? BL.turnMult(s) : 1))) {
      b.you.units = b.you.units.filter(x => x !== u); b.them.units.push({ ...u, ally: 0, vet: 1 }); b.turned.push(u.from); b.turnMen = (b.turnMen || 0) + u.men; b.morale.you -= 15; (film.turn = film.turn || []).push(foot.indexOf(u));
      notes.push(`${u.name} turn their spears on you!`);
    }
  }
  if (b.post && b.post.res && !b.post.used && choice !== "withdraw" && (r === 3 || (r === 2 && choice === "commit"))) BL.sendReserve(s, b, r === 3 ? "late" : "");   // v5.3.1
  // their choice
  let ai = r === 1 ? (shareOf(b.them, "arch") > 0.08 && chance(s, 0.5) ? "loose" : (b.att === "you" ? "hold" : "advance")) : r === 2 ? wpick(s, [["commit", 1], ["reserve", 1]]) : "press";
  if (r === 2 && !b.theirFeint && choice !== "summon" && choice !== "duel") {
    const fake = b.tThem === "feigned" && chance(s, 0.65), real = !fake && b.mom < -1 && shareOf(b.them, "cav") > 0.05 && chance(s, 0.4);
    if (fake || real) { b.theirFeint = "shown"; b.fakeFlight = fake ? 1 : 0; b.log.push("Their horsemen suddenly wheel and gallop away, banners streaming. A rout, or a feint?"); return; }
  }
  // your choice
  if (choice === "summon") {
    b.summoned = 1; film.sum = 1; const hp = b.summonPow != null ? b.summonPow : BL.hollowPower(s) * 0.85;
    b.hollowShare = hp / (sideStrength(s, b, b.you, "you"));
    const sc = b.summonSel ? BL.summonCount(b.summonSel) : BL.hollowCount(s);
    b.start.dead = sc;   // v1.7.4: the results header counts your dead too
    const beastsOnly = b.summonSel && b.summonSel.creatures.length && sc === b.summonSel.creatures.length;   // v1.5.9: beasts with no dead
    if (beastsOnly) b.log.push(`You open the Hollow. ${cap(b.summonSel.creatures.map(i => s.hollow.creatures[i] && s.hollow.creatures[i].name).filter(Boolean).join(" and "))} step${b.summonSel.creatures.length === 1 ? "s" : ""} onto the field. Men on both sides scream.`); else
    b.log.push(`You open the Hollow. ${fmt(sc)} dead pour onto the field${b.summonSel && b.summonSel.creatures.length ? `, ${b.summonSel.creatures.map(i => s.hollow.creatures[i] && s.hollow.creatures[i].name).filter(Boolean).join(" and ")} among them` : ""}. Men on both sides scream.`);
    if (!b.hollowHost) { const q = BL.deadFear ? BL.deadFear(s, b) : 1; mT *= 1 - 0.2 * q; b.morale.them -= Math.round(20 * q); }   // v8.2.1: fear is of what came (beasts.js). v1.6.8: the Hollow's own things don't fear the dead
    choice = r === 3 ? "press" : r === 2 ? "commit" : "advance";
    if (BL.hollowRise) BL.hollowRise(s, b, notes);   // v1.5: who leads them, and the death knights go for their champion
  }
  // v1.4: archers loose a free volley before the lines meet
  if (r === 1 && !b.volleyed) { b.volleyed = 1;
    const vol = side => side.units.reduce((a, u) => a + (!u.hero && C.UNITS[u.type] && C.UNITS[u.type].cls === "arch" ? u.men * u.q * (u.vet || 1) * (T.arch || 1) : 0), 0);
    const vy = vol(b.you), vt = vol(b.them);
    if (vy > 0) { lose(b.them, Math.min(0.06, vy * 0.035 / Math.max(1, sumMen(b.them)))); notes.push("Your archers loose before the lines meet."); }
    if (vt > 0) lose(b.you, Math.min(0.06, vt * 0.035 / Math.max(1, sumMen(b.you))));
  }
  if (choice === "loose") { mY *= 1 + 0.3 * shareOf(b.you, "arch"); notes.push("Your arrows fall on them."); }
  if (choice === "hold") { if (b.att === "them") { mY *= 1.08; notes.push("You let them come."); } else { mY *= 0.95; notes.push("You wait. They wait too."); } }
  if (choice === "advance" && b.att === "you") mY *= 1.03;
  if (ai === "loose") mT *= 1 + 0.3 * shareOf(b.them, "arch");
  if (choice === "commit") { mY *= 1.2; b.reserve = "spent"; } if (choice === "reserve") { mY *= 0.94; b.reserve = "fresh"; }
  if (r === 3 && b.reserve === "fresh") { mY *= 1.12; notes.push("Your fresh reserves crash in."); } if (r === 3 && b.reserve === "spent") mY *= 0.95;
  if (ai === "commit") mT *= 1.2; if (ai === "reserve") mT *= 0.94;
  if (choice === "duel") { film.duel = b.duel === "won" ? 1 : 0; if (b.duel === "won") { mY *= 1.45; b.morale.them -= 20; notes.push(`Their champion is dead. Their line wavers.`); } else { mY *= 0.72; b.morale.you -= b.grd ? 4 : 15; b.heroDown = 1; notes.push(b.grd ? `You go down. ${b.grd.split(",")[0]} stands over you, and nothing gets past, and your men can see that from a long way off.` : "Your men saw you fall. Their heart goes out of them."); } }
  if (r === 2 && b.tYou === "envelop" && avgInfDiscipline(b) < 1.15 && chance(s, 0.18)) { mY *= 0.75; b.morale.you -= 12; notes.push("Your centre gives ground, and keeps giving: it breaks for real."); }
  if (r === 2 && b.tThem === "envelop" && chance(s, 0.12)) { mT *= 0.8; notes.push("Their centre breaks too early; the trap never closes."); }
  if (r === 3 && b.tYou === "rotation") { mY *= 1.12; notes.push("Fresh lines step forward."); }
  if (r === 3 && b.tThem === "rotation") mT *= 1.12;
  if (choice === "feign") {
    const disc = avgDiscipline(s, b);
    if (chance(s, disc < 1.15 ? 0.22 : 0.06)) { film.fg = "ran"; mY *= 0.55; b.morale.you -= 20; notes.push("The feint turns real: your green riders keep running."); }
    else if (chance(s, clamp(0.68 - 0.06 * (b.them.gen - 1), 0.25, 0.75))) { film.fg = "bit"; mY *= 1.45; b.morale.them -= 15; notes.push("They took the bait and chased. Your riders wheel and smash into their broken ranks."); }
    else { mY *= 0.88; notes.push("They didn't follow. Your riders come back sheepish."); }
  }
  if (choice === "pursue_feint" || choice === "hold_line") film.fake = b.fakeFlight ? 1 : 0;
  if (choice === "pursue_feint") {
    if (b.fakeFlight) { mT *= 1.45; b.morale.you -= 15; notes.push("A trap! Their horse wheels round and hits your strung-out pursuers."); }
    else { mY *= 1.35; b.morale.them -= 20; notes.push("It was a real rout. You cut them down as they run."); }
    b.theirFeint = "done";
  }
  if (choice === "hold_line") { if (b.fakeFlight) { mT *= 0.88; notes.push("You hold. Their riders come back, the trick wasted."); } else { mY *= 0.95; notes.push("You hold, and watch a real rout get away."); } b.theirFeint = "done"; }
  // tactics and terrain
  const MY = C.MATCHUP[b.tYou][b.tThem] * (s.tactics[b.tYou] && s.tactics[b.tYou].m ? 1.06 : 1), MT = C.MATCHUP[b.tThem][b.tYou];
  mY *= MY; mT *= MT;
  if (b.perks && b.perks.drillmaster && b.tYou !== "line") mY *= 1 + 0.04 * b.perks.drillmaster;   // v1.4: a drillmaster in command
  if (b.att === "them") mY *= T.def; else mT *= T.def;
  mY *= 1 + 0.035 * (b.you.gen - 1); mT *= 1 + 0.035 * (b.them.gen - 1);
  const ds = BL.deadShare ? BL.deadShare(s, b) : 0;   // v9.0.0: how much of your side doesn't lose heart, because it's dead
  mY *= 0.6 + 0.4 * (clamp(b.morale.you, 0, 100) * (1 - ds) + 100 * ds) / 100; mT *= 0.6 + 0.4 * clamp(b.morale.them, 0, 100) / 100;
  if (has(s, "brave")) mY *= 1.03;
  let sY = sideStrength(s, b, b.you, "you"), sT = sideStrength(s, b, b.them, "them");
  // hold the pass: the attacker can't bring all their numbers to bear
  // hold the pass: only part of the attacker's numbers can reach the line; the rest count for little
  const narrow = (att, def) => { const cap = def * 1.35 + 30; return att > cap ? cap + (att - cap) * 0.75 : att; };
  if (b.tYou === "pass" && b.att === "them") sT = narrow(sT, sY);
  if (b.tThem === "pass" && b.att === "you") sY = narrow(sY, sT);
  const skill = clamp(mY / mT, 1 / 3, 3);
  let x = Math.log((sY / Math.max(1, sT)) * skill) + gauss(s) * 1.05;
  if (BL.noBadRoll && BL.noBadRoll(s, b, sY / Math.max(1, sT) * skill)) x = Math.max(x, 0.35);   // v9.1.0: far too strong, by yourself, is far too strong
  b.mom += x;
  // v1.5: skeletons stand in the line and take the blows meant for your men; ghouls terrify
  const R = b.summoned && b.hRole, hold = R ? clamp(R.sk / Math.max(1, sY), 0, 0.45) : 0, dread = R ? Math.min(10, 40 * R.gh / Math.max(1, sY)) : 0;
  const lY = (0.008 + 0.045 * sig(-x * 1.8)) * (1 - hold), lT = 0.008 + 0.045 * sig(x * 1.8);
  lose(b.you, lY, r); lose(b.them, lT);
  b.morale.you -= (6 + 12 * sig(-x)) * (1 - hold * 0.6); b.morale.them -= 6 + 12 * sig(x) + dread;
  const tone = x > 0.6 ? "You get much the better of it." : x > 0.1 ? "You edge it." : x > -0.1 ? "Neither side gives." : x > -0.6 ? "They edge it." : "They get much the better of it.";
  b.log.push(`${["", "The opening", "The turning point", "The decision"][r]}: ${notes.join(" ")} ${tone}`.replace(/\s+/g, " "));
  b.rounds.push({ r, you: choice, them: ai, x: +x.toFixed(2), mom: +b.mom.toFixed(2), menYou: sumMen(b.you), menThem: sumMen(b.them), mY: Math.round(b.morale.you), mT: Math.round(b.morale.them),
    uY: b.you.units.filter(u => !u.hero).map(u => u.men), uT: b.them.units.map(u => u.men), ...film });   // v1.1: each unit's men, for replays
  // end conditions
  if (choice === "withdraw") return endBattle(s, b, "withdrew");
  if (r >= 2 && b.morale.you < 15 && !b.ran && ds >= 0.5 && b.mom >= -2.4) { b.ran = 1; for (const u of b.you.units) if (!u.hero) u.ran = 1; if (sumMen(b.you)) b.log.push("Your own men have had enough, and go. The dead don't seem to notice."); }   // v9.0.0
  if (r >= 2 && (b.mom < -2.4 || (b.morale.you < 15 && !b.ran))) return endBattle(s, b, "lost");
  if (r >= 2 && (b.mom > 2.4 || b.morale.them < 15)) return endBattle(s, b, "won", choice === "pursue" || s.orders.pursue);
  if (r === 3) return endBattle(s, b, b.mom > 0 ? "won" : "lost", choice === "pursue");
  b.round++; b.phase = "r" + b.round;
}
function avgInfDiscipline(b) { const inf = b.you.units.filter(u => !u.hero && C.UNITS[u.type] && C.UNITS[u.type].cls === "inf"); if (!inf.length) return 1; return inf.reduce((a, u) => a + u.q * u.vet, 0) / inf.length; }
function avgDiscipline(s, b) { const cav = b.you.units.filter(u => !u.hero && C.UNITS[u.type].cls === "cav"); if (!cav.length) return 1; return cav.reduce((a, u) => a + u.q * u.vet, 0) / cav.length; }
function lose(side, frac, r) { for (const u of side.units) if (!u.hero && !u.back && !u.ran) u.men = Math.max(0, Math.round(u.men * (1 - Math.min(0.9, frac * (u.van && r <= 2 ? C.VAN_LOSS : 1))))); }
function endBattle(s, b, res, pursue) {
  b.phase = "done"; b.result = res;
  if (res === "won") {
    const horse = b.you.units.some(u => !u.hero && C.UNITS[u.type] && C.UNITS[u.type].cls === "cav" && u.men > 0), dead = b.summoned && !b.you.units.some(u => !u.hero && u.men > 0);   // v7.0.0: "You ride them down", with nobody on a horse
    const butcher = pursue && (s.companies.some(c => ctr(c, "butcher")) || (b.perks && b.perks.butcher));
    const chase = 0.08 * Math.min(1, shareOf(b.you, "cav") / 0.25) * (pursue ? 2 : 1)   // v1.4: horse runs down the beaten
      + (b.summoned && b.hRole ? 0.1 * Math.min(1, b.hRole.ghShare / 0.2) : 0);   // v1.5: ghouls never tire of the chase
    lose(b.them, rf(s, 0.08, 0.15) + (pursue ? rf(s, 0.12, 0.22) : 0) + (butcher ? 0.05 * Math.max(1, (b.perks && b.perks.butcher) || 0) : 0) + chase); lose(b.you, rf(s, 0, 0.015));
    if (butcher) { s.infamy += 1; b.log.push(`Your butchers ${horse ? "ride" : "cut"} down the fleeing without mercy.`); }
    const but = ((b.rounds[b.rounds.length - 1] || {}).x || 0) <= -0.1 ? "But they've had enough: they" : "They"; b.log.push(`${but} break and run.${!pursue ? "" : horse ? " You ride them down." : dead ? " The dead go after them, and don't get tired." : " You go after them on foot, as far as the men can run."}`);   // v5.7.0: a last round they won, and still ran
  } else if (res === "lost") {
    const back = b.you.units.find(u => u.back), hurt = rf(s, 0.08, 0.16) + 0.08 * Math.min(1, shareOf(b.them, "cav") / 0.25);   // v5.3.1: a reserve that never fought covers the rest
    lose(b.you, hurt * (back ? 0.4 : 1)); b.log.push(`${((b.rounds[b.rounds.length - 1] || {}).x || 0) >= 0.1 ? "But your men have taken too much, and the" : "Your"} line breaks. Men run for their lives.`);
    if (back) { b.cover = 1; delete back.back; back.men = Math.max(1, Math.round(back.men * (1 - Math.min(0.5, hurt * 1.5)))); b.log.push(`${cap(back.name)} come down to the road and stand across it until everyone else is past.`); }
  } else if (res === "withdrew") { lose(b.you, rf(s, 0.01, 0.04)); b.log.push("You pull back in good order and leave them the field."); }
  b.pursued = !!pursue;
  // v7.0.0: who went after the beaten, from the same men the losses above were counted by. Nobody does after a retreat in good order
  { const side = res === "won" ? b.you : res === "lost" ? b.them : null; b.chase = !side ? 0 : shareOf(side, "cav") > 0 ? { by: "horse" } : pursue || (b.summoned && b.hRole && b.hRole.ghShare > 0 && res === "won") ? { by: "foot" } : 0; }
  finishBattle(s, b);
}
BL._finishBattle = finishBattle;
function finishBattle(s, b) {
  if (BL.loneFall && b.result === "lost") BL.loneFall(s, b);   // v9.1.0: you went down, and there was nobody living with you (alone.js)
  if (BL.walkAsk && BL.walkAsk(s, b)) return;   // v9.0.0: they've seen your dead, and they're running: who gets home? (seen.js)
  const dT = Math.max(0, b.start.them + (b.turnMen || 0) - sumMen(b.them)), won = b.result === "won", c = b.contract;
  if (c && b.result !== "declined" && BL.jobDone) BL.jobDone(s, c, won);
  if (won && !b.led && c && b.start.them >= 40 && BL.knightDeed) BL.knightDeed(s, 1, "battle");   // v1.5.9: fighting well under a lord's banner counts toward knighthood
  // apply losses to companies
  for (const u of b.you.units) {
    if (u.ally || u.hero) continue; const co = s.companies.find(x => x.id === u.co); if (!co) continue;
    let lost = Math.max(0, (u.m0 || co.men) - u.men);
    const cz = Math.max(ctr(co, "cautious") ? 0.25 : 0, 0.15 * ((b.perks && b.perks.cautious) || 0));   // v1.4: a cautious commander keeps the whole army alive
    if (cz) { const back = Math.round(lost * cz); u.men += back; }
    co.fT = s.turn; co.men = Math.max(0, co.men - Math.max(0, (u.m0 || u.men) - u.men)); co.xp += (won ? 1 : 0.5) * (1 + 0.1 * Math.min(3, (co.lts || []).length + (co.captain && co.captain.acting ? 1 : 0)));   // v1.7.8: lieutenants drill the men: +10% each, up to +30%   // v0.6.8: only the men who went can fall
    if (BL.woundMen && !co.levy) { const w = BL.woundMen(s, co, Math.max(0, (u.m0 || u.men) - u.men)); u.wounded = w.held; b.wHeld = (b.wHeld || 0) + w.held; b.wDied = (b.wDied || 0) + w.died; }   // v1.7.3: healers' tents
  }
  s.companies = s.companies.filter(x => x.men > 0);
  const dY = Math.max(0, b.start.you - sumMen(b.you));
  const ownGone = b => b.you.units.filter(u => !u.ally).reduce((a, u) => a + Math.max(0, (u.m0 || u.men) - u.men), 0);   // v6.0.0: the levies' dead are counted too, and said apart
  if (b.result !== "declined" && BL.captainsAfterBattle) BL.captainsAfterBattle(s, b);
  if (BL.onBattleEnd) BL.onBattleEnd(s, b);
  if (s.siege && b.war?.kind==="storm" && b.war.id===s.siege.target && won)
    s.siege.witness=s.court?.wall.find(w=>b.wallsworn?.includes(w.id))?.name;
  if (b.result === "declined") { if (c) say(s, `You turned down ${lcName(c.name)} at the last moment. ${gain(s, { renown: -2 })}.`); b.summary = "Declined"; return closeBattle(s, b, 0); }
  if (s.tactics[b.tYou]) { s.tactics[b.tYou].uses++; if (s.tactics[b.tYou].uses >= 3 && !s.tactics[b.tYou].m) { s.tactics[b.tYou].m = 1; sys(s, `[SYSTEM] Tactic mastered: ${C.TACTICS[b.tYou].name}.`); } }
  const lines = []; if (b.mask) s._mask = 1;   // v9.1.0: the name, good or bad, goes to whoever was in the mask (nightmap.js)
  if (won) {
    s.wins++;
    const HH = b.hollowHost;   // v1.6.8: in the Hollow there's no loot, no prisoners, and nobody living to make your name
    const pay = c ? c.pay : 0, loot = HH ? 0 : Math.round(dT * 0.6 * (1 + 0.1 * ((b.perks && b.perks.greedy) || 0))), ren = HH ? 0 : Math.round(3 + Math.sqrt(b.start.them) * 0.8) + (b.big ? 15 : 0);
    if (HH) lines.push(`${b.led && !/\byour dead\b/i.test(b.led.name) ? `${b.led.name} and your dead` : "Your dead"} broke the host in the grey. ${fmt(dT)} of its things are gone back to nothing.`);
    else lines.push(b.led ? `${b.led.name} led your companies to victory at ${C.PLACES[b.place].name}. They lost ${fmt(dY)} ${dY === 1 ? "man" : "men"}; the enemy lost ${fmt(dT)}.` : `Victory at ${C.PLACES[b.place].name}. You lost ${dY ? `${fmt(dY)} ${dY === 1 ? "man" : "men"}` : "nobody"}${dY > 0 && !b.led && ownGone(b) < dY ? ` (${fmt(ownGone(b))} of them your own)` : ""}; they lost ${fmt(dT)}.`);
    if (!(HH && b.led)) lines.push(gain(s, b.led ? { gold: pay + loot, renown: Math.round(ren * 0.5) } : { gold: pay + loot, renown: ren * (has(s, "silver") ? 1.15 : 1), gen: 10 + Math.min(80, b.start.them / 20) }) + ".");
    if (c && c.deed && BL.deedReward) { const service=BL.royalService(s,c);if(service)lines.push(service); const d = BL.deedReward(s, c); if (d) lines.push(d); }   // v1.8.39
    if (b.start.them >= 200) s.flags.bigWin = 1;   // v2.8.13: 300 -> 200
    // prisoners
    const pris = HH || b.soulless ? 0 : Math.round(sumMen(b.them) * (b.pursued ? 0.1 : 0.05));
    if (pris > 0) {
      const pn = `${fmt(pris)} prisoner${pris === 1 ? "" : "s"}`;
      if (s.orders.prisoners === "ransom") lines.push(`Ransomed ${pn}. ${gain(s, { gold: pris * 2 })}.`);
      else if (s.orders.prisoners === "release") lines.push(`Released ${pn}. ${gain(s, { renown: Math.ceil(pris / 20) })}.`);
      else { lines.push(`Put ${pn} to the sword. ${gain(s, { infamy: Math.ceil(pris / 10) + 2 })}.`); b.extraBodies = pris; }
    }
  } else {
    s.losses++;
    if (b.hollowHost) { lines.push(`${b.led && !/dead/i.test(b.led.name) ? `${b.led.name} and your dead were` : "Your dead were"} ${b.result === "withdrew" ? "pulled back from" : "thrown back by"} the host. It lost ${fmt(dT)}.`); if (!b.led) lines.push(gain(s, { gen: 5 + Math.min(40, b.start.them / 40) }) + "."); }   // v1.6.8: nobody living saw
    else {
    lines.push(`${b.led ? `${b.led.name} was beaten` : b.result === "withdrew" ? "Retreat" : "Defeat"} at ${C.PLACES[b.place].name}. ${b.led ? "The company" : "You"} lost ${fmt(dY)} ${dY === 1 ? "man" : "men"}; they lost ${fmt(dT)}.`);
    lines.push(gain(s, b.led ? { renown: -2 } : { renown: b.result === "withdrew" ? -1 : -3, gen: 5 + Math.min(40, b.start.them / 40) }) + "."); }
  }
  if (b.mask) { delete s._mask; lines.forEach((l, i) => { lines[i] = l.replace(/\. \.$/, "."); }); }
  if (b.wHeld || b.wDied) lines.push(b.wHeld ? `${fmt(b.wHeld)} of the fallen ${b.wHeld === 1 ? "is only wounded and lies" : "are only wounded and lie"} in your healers' tents${b.wDied ? `; ${fmt(b.wDied)} more found no room and died` : ""}.` : `${fmt(b.wDied)} wounded found no room in your tents and died.`);   // v1.7.3
  // the dead walked: who saw? v9.0.0: seen.js says what it costs. Nobody deserts, and nobody hates you, only because they looked
  if (BL.whoSaw) lines.push(...BL.whoSaw(s, b));
  if (b.summoned || b.aro) {
    if (b.aro) { lines.push("At sunset the fallen lay down again, each where he fell."); chron(s, `Said one word at ${C.PLACES[b.place].name}, and the fallen stood up.`, true); }
    if (b.summoned) {
    const sel = b.summonSel || { skeleton: s.hollow.skeleton, ghoul: s.hollow.ghoul, deathknight: s.hollow.deathknight, creatures: s.hollow.creatures.map((c, i) => i) };
    // v1.5: skeletons took the blows and lose most; knights rarely fall; a Bound Blade at their head keeps more standing
    const keep = 1 - ((b.hRole && b.hRole.keep) || 0), LOSS = { skeleton: won ? 0.12 : 0.3, ghoul: won ? 0.07 : 0.25, deathknight: won ? 0.03 : 0.15 };
    for (const k of ["skeleton", "ghoul", "deathknight"]) { const was = s.hollow[k] || 0, gone = Math.round((sel[k] || 0) * LOSS[k] * keep); s.hollow[k] = Math.max(0, was - gone);
      const ak = k === "skeleton" ? "armSk" : k === "ghoul" ? "armGh" : null; if (ak && s.hollow[ak] && was) s.hollow[ak] = Math.min(s.hollow[k], Math.round(s.hollow[ak] * (1 - gone / was))); }
    BL.syncDK(s);
    if (!won && sel.creatures.length && chance(s, 0.2)) { const i = pick(s, sel.creatures), lost = s.hollow.creatures[i]; if (lost) { s.hollow.creatures.splice(i, 1); sel.creatures = sel.creatures.filter(x => x !== i).map(x => x > i ? x - 1 : x); lines.push(`${lost.name} was destroyed.`); } }
    if (!b.hollowHost) chron(s, `Loosed the dead at ${C.PLACES[b.place].name}.`, true);
    }
  }
  b.summary = lines.join(" ");
  say(s, b.summary);
  if (b.big || b.start.them >= 300) chron(s, b.hollowHost ? `${won ? "Broke" : "Fell back from"} a host of ${fmt(b.start.them)} in the deep Hollow, with nobody but the dead.` : `${won ? "Won" : "Lost"} the battle at ${C.PLACES[b.place].name}: ${b.start.you ? fmt(b.start.you) : "nobody but the dead"} against ${fmt(b.start.them)}.`, b.big || b.start.them >= 1000);   // v7.0.0: "0 against 1,526"
  // bodies to raise: anyone with a soul, whoever killed them (your own destroyed dead are gone for good)
  const deaths = Math.max(0, dY - (b.wHeld || 0));
  const bodies = won ? deaths + (b.soulless ? 0 : dT + (b.extraBodies || 0)) : 0;   // v0.5: the Gloamed have no souls
  const champs = b.champDead ? [b.them.champion.name] : [];
  // v1.5: men who died in mail and plate rise in it
  const armOf = (side, mine) => side.units.reduce((a, u) => { if (u.hero || u.ally) return a; const dead = Math.max(0, (u.m0 || u.men) - u.men - (u.wounded || 0)), U = C.UNITS[u.type] || {};
    const co = mine && s.companies.find(c => c.id === u.co), ar = mine ? (co && co.gear >= 2) || U.cls === "cav" : C.ARMOURED.includes(u.type); return a + (ar ? dead : 0); }, 0);
  b.armBodies = b.soulless ? 0 : Math.min(bodies, armOf(b.them) + (won ? armOf(b.you, 1) : 0));
  closeBattle(s, b, bodies, champs);
}
// v7.0.0: what a new battle also remembers, for its picture. Old ones never get these made up
const filmOf = (s, b) => { const L = b.you.units.filter(u => !u.hero), at = id => L.findIndex(u => u.co === id && !u.ally), P = b.post || {}, v = P.van ? at(P.van) : -1, q = P.res ? at(P.res) : -1;
  return { season: s.season, pursue: b.chase, ...(b.big ? { big: 1 } : {}), ...(v >= 0 ? { van: v } : {}), ...(q >= 0 ? { res: q, resIn: P.used || 0 } : {}), ...(b.war && b.war.kind === "storm" ? { walls: BL.wallsOf ? BL.wallsOf(s, b.war.id) : 2 } : {}), ...(b.nightMarch || b.tYou === "night" ? { dark: 1 } : {}) }; };
function closeBattle(s, b, bodies, champs = []) {
  s.battles.push({ id: b.id, ...(s.hero.f ? { f: s.hero.f } : {}), name: b.name, date: BL.date(s), place: b.place, terrain: b.terrain, att: b.att, result: b.result, tYou: b.tYou, tThem: b.tThem,
    start: b.start, ...(b.turnMen ? { turnMen: b.turnMen } : {}), end: { you: sumMen(b.you), them: sumMen(b.them) }, rounds: b.rounds, summoned: b.summoned, dead: BL.deadShow(s, b),
    you: b.you.units.filter(u => !u.hero).map(u => ({ name: u.name, type: u.type, men: u.men, m0: u.m0 || u.men, ally: u.ally ? 1 : 0 })), them: b.them.units.map(u => ({ type: u.type, men: u.men, m0: u.m0 || u.men })), heroDown: b.heroDown ? 1 : 0, champDead: b.champDead ? 1 : 0, foe: b.them.name, cmd: b.cmd || null,
    ...(b.chase == null ? {} : filmOf(s, b)), ...(BL.fieldRec ? BL.fieldRec(s, b) : {}),   // v7.5.0: who was there, and your powers
    night: b.hollowHost || b.terrain === "hollow" || (b.war && /hollow|dark|gloam|threat/i.test(b.war.kind || "")) || /Gloam|Hollow|the grey/.test(b.name || "") ? 1 : 0 });   // v2.8.18: the Night page's battles
  if (s.battles.length > 40) s.battles.shift();
  const chain = b.chain, result = b.result;
  b.closed = 1; if (BL.openBattle) BL.openBattle(s, b); if (BL.eldAfter) BL.eldAfter(s, b);   // v8.0.0
  b.pendingRaise = s.origin && bodies > 0 && result === "won" && !b.led ? BL._.raisePending(s, { bodies, arm: b.armBodies || 0, champions: champs, where: "battle", witnesses: 1, men: b.summoned ? 0 : b.you.units.reduce((n, u) => n + (u.hero ? 0 : u.men), 0), place: `at ${C.PLACES[b.place].name}` }) : null;   // v6.0.0: once the dead have fought in front of them, there is nothing left to see
  b.after = chain;
}
// v1.6.8 (Renzio): which dead stood on the field, for the battle pictures (and the death knight at their head)
BL.deadShow = function (s, b) {
  if (!b.summoned) return null; const q = b.summonSel; if (!q) return { sk: s.hollow.skeleton || 0, gh: s.hollow.ghoul || 0, dk: s.hollow.deathknight || 0, be: (s.hollow.creatures || []).length };
  return { sk: q.skeleton || 0, gh: q.ghoul || 0, dk: q.deathknight || 0, be: (q.creatures || []).length, lead: b.hollowHost && b.led && (s.hollow.dkNames || []).includes(b.led.name) ? b.led.name : q.deathknight && BL.dkCommand ? BL.dkCommand(s, q).name || null : null };   // v1.7.1: the knight you sent leads the dead
};
// v1.7.3 (Renzio's idea): men you didn't send split off for the season and can take other work; they rejoin at season end
/* v1.7.4 (Renzio, again: one block per kind in each company, no "Spearmen 1, 2, 3"): companies of the same kind and the
   same standing (household or sellswords, levy, an offer to serve, a free company) fold into one. The best captain leads;
   the others serve under them as lieutenants. Veterancy and gear average by headcount; drills are pooled.
   Companies already used this season stay apart until it turns (their jobs are tracked by company). */
/* v1.7.5 (Renzio, like Daenerys choosing Grey Worm): you raise captains for your own men from their own ranks.
   Three of the men step forward (better men from a seasoned company); pick one to lead, or keep them as lieutenants
   (they step up if the captain falls). Free companies and levies come with their own. A unit without a captain
   fights a little worse (no command bonus) unless you lead it. */
const ownCo = c => !c.band && !c.levy;
BL.ownCo = ownCo;
BL.captainChoices = function (s, id) {
  const c = s.companies.find(x => x.id === id); if (!c || !ownCo(c)) return [];
  if (c.cands && c.candT === s.turn) return c.cands;
  const v = BL.vet(c);
  c.cands = []; for (const _ of [0, 1, 2]) { const k = captain(s, { skill: clamp(ri(s, 1, 3) + v, 1, 7), sword: clamp(ri(s, 0, 1) + (v >= 2 ? 1 : 0), 0, 3), bond: ri(s, 35, 50) }); k.known = (k.traits || []).slice(); k.age = ri(s, 19, 38); k.ranks = 1; c.cands.push(k); }   // v7.0.0: one at a time, so no two of the three have one name
  c.candT = s.turn; return c.cands;
};
BL.raiseCaptain = function (s, id, i, asLt) {
  const c = s.companies.find(x => x.id === id); if (!c || !ownCo(c)) return "";
  const k = (BL.captainChoices(s, id) || [])[i]; if (!k) return "";
  c.cands = c.cands.filter(x => x !== k); k.since = s.turn;
  if (asLt || c.captain) { c.lts = (c.lts || []).concat(k).slice(0, 4); say(s, `${k.name} steps out of the ranks of ${c.name} as a lieutenant.`); return `${k.name} is a lieutenant of ${c.name} now.`; }
  c.captain = k; c.raise = 0; say(s, `You raise ${k.name} from the ranks to captain ${c.name}.`); chron(s, `Raised ${k.name} from the ranks to captain ${c.name}.`);
  return `${k.name} captains ${c.name} now.`;
};
// his ask: a lieutenant from another of your units can be sent over to lead men who have no captain
BL.moveLt = function (s, from, lt, to) {
  const a = s.companies.find(x => x.id === from), b = s.companies.find(x => x.id === to); if (!a || !b || !ownCo(b) || b.captain) return "";
  const k = (a.lts || [])[lt]; if (!k) return ""; a.lts.splice(lt, 1); k.since = s.turn; b.captain = k; b.raise = 0;
  say(s, `${k.name} leaves ${a.name} to captain ${b.name}.`); return `${k.name} captains ${b.name} now.`;
};
BL.promoteLt = function (s, id, i) {   // v1.7.8 (Renzio): a lieutenant can rise to captain; the old captain becomes a lieutenant
  const c = s.companies.find(x => x.id === id), k = c && (c.lts || [])[i]; if (!k) return "";
  c.lts.splice(i, 1); if (c.captain) c.lts.unshift(c.captain); k.since = s.turn; delete k.acting; c.captain = k; c.raise = 0;
  say(s, `${k.name} is made captain of ${c.name}.`); return `${k.name} is captain now.`;
};
// v3.2.7 (Renzio: "I should choose which company a knighted squire leads, as captain or lieutenant, my household too"): put an
// officer where you choose. Your own companies only (household or sellswords on wages), never a band, levies, or men away.
BL.postSpots = s => { const away = BL.awayCompanies ? BL.awayCompanies(s) : []; return s.companies.filter(c => ownCo(c) && c.men > 0 && !c.splitOff && !away.includes(c.id) && !(c.captain && c.captain.acting)); };
BL.placeOfficer = function (s, k, to, role) {
  const b = BL.postSpots(s).find(x => x.id === to); if (!b || !k) return "";
  delete k.acting; delete k.fieldUp; k.since = s.turn;
  if (role === "lt") { if ((b.lts || []).length >= 4) return ""; b.lts = (b.lts || []).concat(k).sort(BL.rankCmp); return `${k.name} serves ${b.name} as a lieutenant.`; }
  const old = b.captain; b.captain = k; b.raise = 0; delete b.vacant; let tail = "";
  if (old) { delete old.acting; delete old.fieldUp;
    if ((b.lts || []).length < 4) { b.lts = [old].concat(b.lts || []).sort(BL.rankCmp); tail = `; ${old.name} serves on as a lieutenant`; }
    else { BL.toStandouts(s, old, b); tail = `; ${old.name} steps back among your veterans`; } }
  return `${k.name} captains ${b.name}${tail}.`;
};
// which: "cap" or a lieutenant's index. Moving within one company is "Make captain" / a step down.
BL.moveOfficer = function (s, from, which, to, role) {
  const a = s.companies.find(x => x.id === from), b = BL.postSpots(s).find(x => x.id === to); if (!a || !b || !ownCo(a)) return "";
  const away = BL.awayCompanies ? BL.awayCompanies(s) : []; if (away.includes(a.id)) return "Their company is away.";
  const k = which === "cap" ? a.captain : (a.lts || [])[+which]; if (!k || k.acting || k.held) return "";
  if (role === "lt" && (b.lts || []).length >= 4) return "Four lieutenants already.";
  if (a === b && (role === "cap") === (which === "cap")) return "";
  if (which === "cap") { a.captain = null; a.raise = 1; a.vacant = 1; } else a.lts.splice(+which, 1);
  if (a === b && role === "cap") { if (a.captain) { const o = a.captain; a.lts = [o].concat(a.lts || []); } a.captain = null; }
  const r = BL.placeOfficer(s, k, b.id, role); say(s, r); return r + (which === "cap" && a !== b ? ` ${a.name.charAt(0).toUpperCase() + a.name.slice(1)} needs a captain.` : "");
};
// v3.3.0 (Renzio: "make it harder for the Pillars or anyone to fall in battle the higher their sword skills are, not
// impossible"): the chance to die is multiplied by this. E-C as before, B 0.8, A 0.55, S 0.35 (an S knight dies about a third as often).
BL.swordGuard = p => [1, 1, 1, 0.8, 0.55, 0.35][Math.max(0, Math.min(5, Math.floor((p && p.sword) || 0)))];
// v1.8.2 (Renzio): back to the ranks isn't gone: they stay among the veterans who stood out, ready to lead anywhere
BL.toStandouts = function (s, k, c) {
  if (!k || !s.realm) return; s.realm.standouts = s.realm.standouts || [];
  delete k.acting; k.back = c ? (C.UNITS[c.type] ? C.UNITS[c.type].name : c.name) : k.back; k.since = s.turn; s.realm.standouts.push(k);
  while (s.realm.standouts.length > 10) { const i = s.realm.standouts.findIndex(x => !x.back), [g] = s.realm.standouts.splice(i >= 0 ? i : 0, 1); say(s, `${g.name} has waited long enough for a post, and has gone home. ${g.sex === "f" ? "She" : "He"} left ${g.sex === "f" ? "her" : "his"} badge on the table.`); chron(s, `${g.name} went home, tired of waiting for a post.`); }   // v7.0.0: and says so, and it's written down
};
BL.dismissCaptain = function (s, id, lt) {
  const c = s.companies.find(x => x.id === id); if (!c || !ownCo(c)) return "";
  if (lt != null) { const k = (c.lts || [])[lt]; if (!k) return ""; c.lts.splice(lt, 1); BL.toStandouts(s, k, c); return `${k.name} goes back to the ranks. You'll find them among the veterans who stood out.`; }
  const k = c.captain; if (!k) return "";
  // v1.8.5 (Renzio): sending a captain back doesn't promote anyone; the post stays empty until you choose
  c.captain = null; c.raise = 1; c.vacant = 1; BL.toStandouts(s, k, c);
  return `${k.name} goes back to the ranks, among the veterans who stood out. The post is empty: ${(c.lts || []).length ? "make one of the lieutenants captain, raise a veteran, " : "raise a veteran "}or lead them yourself.`;
};
BL.mergeKinds = function (s, all) {
  const U = BL.used(s), busy = id => !all && U.cos && U.cos[id], key = c => [c.type, c.house ? 1 : 0, c.band || "", c.levy ? 1 : 0, c.offer ? 1 : 0].join("|"), by = {};
  for (const c of s.companies) { if (c.splitOff || c.rejoin || busy(c.id) || !(c.men > 0)) continue; (by[key(c)] = by[key(c)] || []).push(c); }
  const gone = new Set();
  for (const k in by) {
    const G = by[k]; if (G.length < 2) continue;
    const cap = c => c.captain ? (BL.isSer(c.captain) ? 1000 : 0) + (c.captain.skill || 0) * 10 + (c.captain.sword || 0) : -1;
    G.sort((a, b) => cap(b) - cap(a) || b.men - a.men); const m = G[0], tot = G.reduce((a, c) => a + c.men, 0);
    m.xp = G.reduce((a, c) => a + (c.xp || 0) * c.men, 0) / tot; m.gear = Math.round(G.reduce((a, c) => a + (c.gear || 1) * c.men, 0) / tot);
    m.fresh = G.reduce((a, c) => a + (c.fresh || 0), 0) || m.fresh; m.drills = Object.assign({}, ...G.map(c => c.drills || {}));
    { const L = (m.lts || []).concat(...G.slice(1).map(c => [c.captain].concat(c.lts || []).filter(Boolean))).sort(BL.rankCmp); m.lts = L.slice(0, 4); for (const x of L.slice(4)) BL.toStandouts(s, x, m); }   // v3.2.4: past four, they go to the veterans who stood out, not nowhere
    m.born = Math.min(...G.map(c => c.born || 0)); m.men = tot; { const h = G.find(c => c.honour), w = G.find(c => c.saddle); if (h) m.honour = h.honour; if (w && !m.captain) m.saddle = w.saddle; }
    for (const c of G.slice(1)) gone.add(c.id);
  }
  if (gone.size) s.companies = s.companies.filter(c => !gone.has(c.id));
  // a fallen captain's place goes to the best lieutenant
  // v1.8.5 (Renzio): your own units never get a captain you didn't choose. A lieutenant who took over in the field steps back
  // at season's end, once home; an empty post waits for you. Free companies and levies still fill their own.
  for (const c of s.companies) {
    if (all && c.captain && c.captain.fieldUp && !c.splitOff && !c.rejoin && BL.ownCo(c)) { const k = c.captain; delete k.fieldUp; delete k.acting; c.lts = [k].concat(c.lts || []).slice(0, 4); c.captain = null; c.raise = 1; c.vacant = 1; say(s, `${k.name} led ${c.name} home and steps back to lieutenant. The captain's post is yours to fill.`); continue; }
    if (c.captain) { delete c.vacant; if (!c.captain.fieldUp && BL.ownCo(c)) delete c.raise; continue; }
    if (BL.ownCo(c)) { c.vacant = 1; c.raise = 1; } else if (c.lts && c.lts.length) c.captain = BL.takeLt(c);
  }
};
function rejoinSplits(s) {
  for (const r of s.companies.filter(c => c.rejoin)) {
    const p = s.companies.find(c => c.id === r.rejoin && c.men > 0);
    if (p && p.type === r.type) { const tot = p.men + r.men; if (tot > 0) p.xp = Math.round(((p.xp || 0) * p.men + (r.xp || 0) * r.men) / tot); p.men = tot; r.men = 0;
      if (r.captain) delete r.captain.acting;
      if (r.captain && !p.captain) { p.captain = r.captain; p.raise = 0; } else if (r.captain && r.captain !== p.captain) p.lts = (p.lts || []).concat(r.captain); p.lts = (p.lts || []).concat(r.lts || []).slice(0, 4); }   // v1.7.6: captains come home with their men
    else r.rejoin = 0;
  }
  s.companies = s.companies.filter(c => !(c.rejoin && c.men <= 0) && !(c.splitOff && c.men <= 0));
}
BL.splitSend = function (s, c, n, leads) {
  if (!(n > 0) || n >= c.men) return null;
  const rest = newCompany(s, c.type, c.men - n, c.name);
  Object.assign(rest, { gear: c.gear, xp: c.xp, drills: Object.assign({}, c.drills), born: c.born, house: c.house, levy: c.levy, band: c.band, offer: 0, rejoin: c.id, splitOff: 1, honour: c.honour });
  if (!leads && BL.ownCo && BL.ownCo(c)) { rest.captain = c.captain; rest.lts = c.lts || []; c.captain = null; c.lts = []; }
  else if (leads && (c.lts || []).filter(l => !(s._ltRide || []).includes(l)).length) { const k = BL.takeLt(c, s._ltRide); k.acting = 1; rest.captain = k; rest.raise = 0; }   // v1.7.8 (Renzio): the best lieutenant leads the men who stayed home, one command lower   // v1.7.6 (Renzio): only the captains who ride go; the rest stay to lead the men at home
  c.men = n; return rest;
};
BL.battleContinue = function (s) {
  const b = s.pending; if (!b || b.type !== "battle" || b.phase !== "done") return;
  const rp = b.pendingRaise, chain = b.after, result = b.result;
  pop(s);
  if (chain && CHAIN[chain]) CHAIN[chain](s, result, b);
  if (rp && !s.dead) push(s, rp);
  settle(s);
};
const CHAIN = {
  redford(s, r) {
    if (r === "won") { s.flags.landWon = "service"; s.queue.unshift("grant"); }
    else { s.flags.vaneWar = 0; s.flags.vaneRetry = s.turn + 6; say(s, `${BL.home(s).patronShort}'s war is lost for now. They'll call on you again when they've rebuilt.`); }
  },
  ashford(s, r) {
    if (r === "won") { s.flags.landWon = "conquest"; s.flags.vaneHostile = 1; s.queue.unshift("grant"); }
    else { s.flags.vaneWar = 0; s.flags.vaneRetry = s.turn + 6; say(s, `${BL.home(s).grant}'s walls held. You'll need more men.`); }
  },
  event(s, r) {}
};

/* ---------- season end ---------- */
function endSeason(s) {
  rejoinSplits(s); BL.mergeKinds(s, 1);
  const men = BL.men(s);
  // idle companies hire out for garrison and escort work
  const w = Math.round(wagesDue(s)); for (const c of s.companies) c.fresh = 0;
  const free = BL.freeCos(s).filter(c => !c.house), sellMen = s.companies.filter(c => !c.house).reduce((a, c) => a + c.men, 0), part = sellMen ? free.reduce((a, c) => a + c.men, 0) / sellMen : 0;
  const hired = s.orders.idlework && w > 0 && part > 0 && !s.siege && s.title < 4;   // v1.8.39: a lord doesn't hire his men out
  const wSell = Math.round(wagesDue(s, true) * part);   // household companies don't hire out
  if (hired && wSell > 0) { const inc = Math.round(wSell * 0.9 + 4 * s.title * part); s.gold += inc; say(s, `${part < 1 ? "Your free companies" : "Your companies"} hired out for garrison and escort work: +${fmt(inc)} gold, and their employers fed them.`); }
  // v2.8.23 (polish): wages were paid before this season's rents came in, so a lord with the income but not the cash on
  // hand lost men to desertion anyway (seen: 43,600 gold of rents and 9% deserted the same season). Rents due now count.
  let due = 0; if (w > 0 && s.gold < w && s.title >= 4 && s.realm && BL.realmIncome) { const I = BL.realmIncome(s); due = Math.max(0, Math.min(w - s.gold, I.gold - I.wages)); }
  if (w > 0) {
    if (s.gold + due >= w) { s.gold -= w; s.owedRents = due > 0 ? 1 : 0; say(s, `Wages: -${fmt(w)} gold${due > 0 ? " (part from this season's rents)" : ""}.`); }
    else {
      // v5.7.0: short is short, not nothing: the rents on the road pay what they can (the season's meals first), and men leave in proportion. It counted only the gold in the chest
      const I = s.title >= 4 && s.realm && BL.realmIncome ? BL.realmIncome(s) : null, meals = I && s.orders.autobuy ? Math.ceil(Math.max(0, BL.foodNeed(s) - s.food) * BL.foodPrice(s)) : 0;
      const paid = Math.max(Math.max(0, s.gold), Math.min(w, Math.floor(s.gold + (I ? I.gold - I.wages - meals : 0)))), frac = 1 - paid / w; s.gold -= paid; if (s.gold < 0) s.owedRents = 1;
      s.unp = s.turn; const desert = clamp(0.04 + frac * 0.22, 0.05, 0.26) * (BL.desertMult ? BL.desertMult(s) : 1);   // v0.6.7: feared men stay unpaid
      for (const c of s.companies) c.men = Math.floor(c.men * (1 - desert * (c.house ? 0.5 : 1)));
      s.companies = s.companies.filter(c => c.men > 0);
      say(s, `You couldn't pay full wages (${fmt(paid)} of ${fmt(w)}). ${Math.round(desert * 100)}% of your men deserted. ${gain(s, { renown: -2 })}.`); s.stop = s.stop || "money";
    }
  }
  // food
  let hungry = 0; const need = hired ? 1 : BL.foodNeed(s);
  if (s.orders.autobuy && s.food < BL.foodNeed(s) * 2) { const n = BL.buyFood(s, BL.foodNeed(s) * 2 - s.food); if (n) say(s, `Bought ${fmt(n)} food.`); }
  // v5.7.0: food is bought before the rents come in, as wages were (v2.8.23): the order may buy this season's meals against them, so a lord with the income never starves his men for the timing
  if (s.orders.autobuy && s.food < need && s.title >= 4 && s.realm) { const short = Math.ceil(need - s.food), p = BL.foodPrice(s), n = Math.min(short, Math.floor((BL.foodOnRents(s) + Math.ceil(short * p)) / p)), cost = Math.ceil(n * BL.foodPrice(s)); if (n > 0) { s.gold -= cost; s.food += n; if (s.gold < 0) s.owedRents = 1; say(s, `Bought ${fmt(n)} food against this season's rents: -${fmt(cost)} gold.`); } }
  if (s.food >= need) s.food -= need;
  else {
    const lack = clamp((need - s.food) / need, 0, 1), go = clamp(0.15 * lack, 0.02, 0.15), fed = Math.round((1 - lack) * 100); s.food = 0;   // v5.7.0: in proportion, as unpaid wages are; it was 15% for a single missing sack
    if (men) { for (const c of s.companies) c.men = Math.floor(c.men * (1 - go)); s.companies = s.companies.filter(c => c.men > 0); say(s, `There wasn't enough food${fed > 0 ? `, only ${fed}% of it` : ""}. Hungry men deserted (${Math.round(go * 100)}%).`); s.stop = s.stop || "food"; }
    else { hungry = 1; say(s, "You went hungry this season: −5 health."); }
  }
  // recovery
  // v7.9.1 (Renzio): three months gives you your health back, up to what your wounds allow. Mana is still half a season's
  if (!s.restedThisSeason) {
    s.hero.mana = Math.min(BL.maxMana(s), s.hero.mana + Math.round(BL.maxMana(s) * 0.5));
    if (s.hero.wounds && chance(s, has(s, "hardy") ? 0.35 : 0.2)) { s.hero.wounds--; say(s, "An old wound healed."); }
  }
  s.restedThisSeason = 0;
  s.hero.hp = Math.max(1, BL.maxHp(s) - (hungry ? 5 : 0)); s.hero.mana = Math.min(s.hero.mana, BL.maxMana(s));
  s.suspicion = clamp(s.suspicion - 2, 0, 100);
  if (s.companion && s.companion.alive) s.companion.bond = clamp(s.companion.bond - 1, 0, 100);
  // lordship income
  if (BL.realmSeason) BL.realmSeason(s);
  BL.sealSeason(s);
  if (s.owedRents) { s.owedRents = 0; if (s.gold < 0) s.gold = 0; }   // v2.8.23: wages drawn on the rents just paid in
  else if (!BL.realmSeason && s.title >= 4) { const t = gain(s, { gold: 520, food: 60 }); say(s, `Ashford's rents and harvest: ${t}.`); }
  // titles
  checkTitles(s);
  // v1.5.9 (Renzio): a short season ledger: what changed since the last season turned
  const mk = tally(s);
  s.ledger = s.mark ? { from: s.mark, to: mk, trained: s.trainedNow || 0, date: BL.date(s) } : null; s.mark = mk; s.trainedNow = 0;
  // advance time
  s.used = { hero: 0, hero2: 0, h: 0, co: 0, cos: {}, cur: null, ids: [], pts: { train: 0, venture: 0 } }; s._slot2 = 0;
  s.turn++; if (s.hero.born != null) s.hero.age = Math.floor((s.turn - s.hero.born) / 4); s.season = (s.season + 1) % 4; if (s.season === 0) { s.year++; if (s.hero.born == null) s.hero.age++; ageing(s); }
  if (s.dead) return;
  if (BL.birthdays) BL.birthdays(s);   // v7.0.1: a new season, and one age a person before anybody's scene is played
  // events
  rollEvents(s);
  refreshSeason(s);
}
function ageing(s) {
  if (s.hero.lich) return;   // v0.4: the Lich's door
  const a = s.hero.age;
  if (a >= 50 && chance(s, (a - 48) * 0.012 * (has(s, "hardy") ? 0.7 : 1))) die(s, `Died ${a >= 60 ? "of old age" : pick(s, ["of a fever", "of a winter cough", "in the night, and nobody could say of what,"])} at ${a}`);
  if (a >= 40 && chance(s, 0.15)) { const k = pick(s, ["might", "agility"]); if (s.hero.stats[k] > 5) { s.hero.stats[k]--; say(s, `Age is catching up with you (${C.STAT_NAMES[k]} -1).`); } }
}
BL.titleProgress = function (s) {
  const T = s.title, men = BL.men(s);
  if (T === 0) return { next: "Sellsword", reqs: [{ t: "5 renown", ok: s.renown >= 5, v: `${fmt(s.renown)}/5` }, { t: "15 gold to found a company", ok: s.gold >= 15, v: `${fmt(s.gold)}/15` }], ready: BL.canFound(s) };
  if (T === 1) return { next: "Captain", reqs: [{ t: "100 men", ok: men >= 100, v: `${fmt(men)}/100` }, { t: "30 renown", ok: s.renown >= 30, v: `${fmt(s.renown)}/30` }] };
  if (T === 2) return { next: "Warlord", reqs: [{ t: "350 men", ok: men >= 350, v: `${fmt(men)}/350` }, { t: "80 renown", ok: s.renown >= 80, v: `${fmt(s.renown)}/80` }, { t: "Win a battle against 200+", ok: !!s.flags.bigWin, v: s.flags.bigWin ? "done" : "not yet" }] };
  if (T === 3) return { next: "Lord", reqs: [{ t: "120 renown", ok: s.renown >= 120, v: `${fmt(s.renown)}/120` }, { t: "500 men", ok: men >= 500, v: `${fmt(men)}/500` }, { t: `Win land: ${BL.home(s).patronShort}'s war, or ${BL.home(s).grant}`, ok: !!s.flags.landWon, v: s.flags.vaneWar ? "under way" : s.flags.vaneRetry > s.turn ? "another chance is coming" : "waiting for a summons" }] };
  if (T === 4 && BL.highLordProgress) return BL.highLordProgress(s);
  return { next: null, reqs: [] };
};
function checkTitles(s) {
  const men = BL.men(s), up = (t, txt) => { s.title = t; sys(s, `[SYSTEM] Title gained: ${C.TITLES[t].name}.`); chron(s, txt, true); s.stop = s.stop || "title"; };
  if (s.title === 1 && men >= 100 && s.renown >= 30) up(2, `Became a captain: ${s.company.name} now ${fmt(men)} strong.`);
  else if (s.title === 2 && men >= 350 && s.renown >= 80 && s.flags.bigWin)   // v2.8.13 (Renzio: Lord sooner): 500 -> 350 men
  up(3, `Became a warlord at the head of ${fmt(men)} men.`);
  if (BL.checkHighLord) BL.checkHighLord(s, up);
}

/* ---------- events ---------- */
const EVMAP = () => { if (!BL._evmap) { BL._evmap = {}; for (const e of events()) BL._evmap[e.id] = e; } return BL._evmap; };
function rollEvents(s) {
  const E = events(), elig = [];
  for (const e of E) {
    if (e.manual) continue;
    if (e.once && s.seen[e.id]) continue;
    if (s.cd[e.id] && s.cd[e.id] > s.turn) continue;
    let ok = false; try { ok = !e.when || e.when(s, H); } catch (err) { ok = false; }
    if (!ok) continue;
    let w = typeof e.w === "function" ? e.w(s, H) : (e.w || 1);
    // v2.7.5 (Renzio: fewer repeats): an event seen in the last two years is a third as likely; the more often, the less
    const at = s.evAt && s.evAt[e.id]; if (at != null && s.turn - at < 8) w *= 0.3; if (s.seen[e.id] > 2) w /= 1 + 0.15 * (s.seen[e.id] - 2);
    if (w > 0) elig.push([e, w]);
  }
  const forced = elig.filter(([e]) => e.force);
  for (const [e] of forced) s.queue.push(e.id);
  const pool = elig.filter(([e]) => !e.force);
  if (s.later && s.later.length) { for (const q of s.later) if (!s.queue.includes(q)) s.queue.push(q); s.later = []; }
  let n = chance(s, 0.6) ? 1 : chance(s, 0.35) ? 2 : 0; if (s.turn < 3) n = Math.max(n, 1);
  const D = door(s); D.rest = s.title >= 4 && D.run >= 3 && s.queue.every(canWait);
  if (s.title >= 4) n = D.rest || s.queue.length >= 2 ? 0 : chance(s, 0.75) ? Math.min(n, 1) : 0;   // v5.3.0: a passer-by doesn't knock when there's already a line at the door
  for (let i = 0; i < n && pool.length; i++) { const e = wpick(s, pool); s.queue.push(e.id); pool.splice(pool.findIndex(([x]) => x === e), 1); }
}
// v5.3.0: a scene that comes round again says it another way: the nth time you meet it, the nth of these
BL.voice = (s, id, L) => L[Math.max(0, ((s.seen || {})[id] || 1) - 1) % L.length];
function openEvent(s, full) {
  const [id, ...arg] = String(full).split(":");
  const e = EVMAP()[id]; if (!e) return;
  s.evArg = arg;
  if (e.valid && !e.valid(s, H)) return;
  s.seen[id] = (s.seen[id] || 0) + 1; if (e.cd) s.cd[id] = s.turn + e.cd; (s.evAt || (s.evAt = {}))[id] = s.turn;
  const up = t => typeof t === "string" ? up1(once(t)) : t;   // v5.5.0: "a nameless witch" and "the Grey Marshal" open a title or a page like any other words
  // v7.0.0: news that asks you nothing doesn't stop the game. It happens, and it's in the season's report (first in line: digest.js), whole, with a door to whoever it's about
  if (e.news) { const say2 = f => { try { return String(typeof f === "function" ? f(s, H, { data: {} }) || "" : f || ""); } catch (er) { console.error(er); return ""; } }, t = say2(e.text), c = (typeof e.choices === "function" ? e.choices(s, H) : e.choices)[0]; say(s, up1(clean(once(BL.htext(s, `${t} ${say2(c.go)}`.trim()))))); return; }
  const p = { type: "event", id, arg, title: up(BL.htext(s, typeof e.title === "function" ? e.title(s, H) : e.title)), text: up(BL.htext(s, typeof e.text === "function" ? e.text(s, H) : e.text)), result: null, data: {} };
  if (BL.remembers) { const m = BL.remembers(s, id, arg); if (m) p.text += `\n\n${m}`; }   // v7.0.0: now and then, somebody of yours was here before (keepsake.js)
  p.choices = evChoices(s, e);
  push(s, p);
  if (s.plan && p.choices.filter(c => c.ok).length > 1) s.stop = s.stop || "event";
}
function evChoices(s, e) {
  const ch = typeof e.choices === "function" ? e.choices(s, H) : e.choices;
  const L = ch.filter(c => !c.show || c.show(s, H)).map((c, i) => { let why = null; try { why = c.req ? c.req(s, H) : null; } catch (er) { why = "Not possible."; } return { i, t: up1(once(BL.htext(s, typeof c.t === "function" ? c.t(s, H) : c.t))), hint: c.hint ? up1(once(BL.htext(s, typeof c.hint === "function" ? c.hint(s, H) : c.hint))) : "", ok: !why, why: why || "" }; });
  if (BL.fightSays) for (const c of L) { const w = BL.fightSays(s, e.id, c.t); if (w) c.hint = [c.hint, w].filter(Boolean).join(" "); }   // v7.8.0: what losing it could cost, before you say yes (costs.js)
  // v6.0.0: a scene never keeps you in it because you can't afford any of the answers
  if (L.length && !L.some(c => c.ok)) L.push({ i: L.length, t: "You can't do any of that", hint: "It goes by without you.", ok: true, why: "", out: 1 });
  return L;
}
BL.choose = function (s, i) {
  const p = s.pending; if (!p || p.type !== "event") return;
  if (p.result != null) { pop(s); settle(s); return; }
  const e = EVMAP()[p.id]; s.evArg = p.arg || [];
  const ch = (typeof e.choices === "function" ? e.choices(s, H) : e.choices).filter(c => !c.show || c.show(s, H));
  const c = ch[i]; if (!c) { const o = p.choices.find(x => x.i === i); if (o && o.out && !evChoices(s, e).some(x => x.ok && !x.out)) { pop(s); settle(s); } else p.choices = evChoices(s, e); return; }
  if (c.req && c.req(s, H)) { p.choices = evChoices(s, e); return; }   // what you could afford when it opened, you may not be able to now
  const depth = s.stack.length;
  let res = "";
  try { res = c.go ? c.go(s, H, p) : ""; } catch (err) { res = "Something went wrong with this event."; console.error(err); }
  if (p.data && p.data.stood) { res = [res, p.data.stood].filter(Boolean).join(" "); delete p.data.stood; }   // v5.7.0: fought for a child
  p.result = up1(clean(once(BL.htext(s, res || ""))));
  if (p.result) say(s, `${p.title}${/[.!?]$/.test(p.title) ? "" : ":"} ${p.result}`);
  // if the choice started a fight or battle, the event waits underneath it
  if (s.pending !== p) { if (!p.result && s.pending && s.pending.type === "battle") s.stack = s.stack.filter(x => x !== p); return; }   // v9.1.0: with nothing left to say it doesn't wait to say it
  if (!p.result) { pop(s); settle(s); }
};
BL.eventContinue = s => { const p = s.pending; if (p && p.type === "event" && p.result != null) { pop(s); settle(s); } };

/* ---------- death ---------- */
function die(s, cause) {
  if (!s.dead && BL.onDeath && BL.onDeath(s, cause)) return;   // v0.4: the line goes on through an heir
  s.dead = { cause, age: s.hero.age, date: BL.date(s) };
  chron(s, `${cause.replace(/,? at \d+$/, "")}. ${s.hero.name} was ${s.hero.age}.`, true);
  s.pending = null; s.stack = []; s.queue = []; s.plan = null; s.flow = "dead"; if (BL.famSync) BL.famSync(s);
}
BL.die = die;

/* ---------- helpers exposed to events ---------- */
const H = {
  C, BL, rnd, ri, rf, chance, pick, wpick, gain, say, sys, chron, fmt, cap, has,
  fight(s, key, scale, intro, ev, data) {
    const foe = foeFrom(s, key, scale || 1), as = data && data.as || BL.FIGHTS && BL.FIGHTS[ev] && BL.FIGHTS[ev].as; if (as) foe.name = typeof as === "function" ? as(s) : as;   // v7.8.0: whoever the story says it is, not "an enemy champion"
    // v5.7.0: a child doesn't duel grown men (seen: a lord of eight answering an insult at dawn): the best sword in the house goes instead, and it's settled at once
    if (BL.minor(s) && BL.standIn) { const p = s.pending, e = EVMAP()[ev], f = BL.standIn(s, foe, intro), t = e && e.after ? clean(e.after(s, H, f.r, { ev, ...(data || {}), who: f.who }) || "") : ""; if (p && p.data) p.data.stood = [f.text, s.dead ? "" : t].filter(Boolean).join(" "); return; }
    startFight(s, foe, { kind: "event", witnesses: !(data && data.unseen), flee: true, yield: true, risk: data && data.risk != null ? data.risk : null, done: "eventFight", data: { ev, ...(data || {}) } }, intro); },
  battle(s, o) { startBattle(s, o); },
  enemy: (s, kind, men) => enemyArmy(s, kind, men),
  setOrigin(s, o) {
    s.origin = o; const O = C.ORIGINS[o]; s.originBy = { i: s.dyn && s.dyn.rulers ? Math.max(0, s.dyn.rulers.length - 1) : 0, n: s.hero.name, at: s.turn };   // v7.0.0: whose it was first
    s.hero.lore = O.lore; s.hero.lorePts = C.LORE_NEED[O.lore]; if (O.will) s.hero.stats.will += O.will;
    if (o === "ring") s.hero.necro = C.ART_XP[1];
    s.companion = { name: O.companion.name, role: O.companion.role, bond: 30, alive: true };
    s.hero.mana = BL.maxMana(s);
    chron(s, `${O.name.replace(/^The/, "Found the")}: ${O.companion.name} came into ${s.hero.sex === "f" ? "her" : "his"} life.`, true);
  },
  addTrait(s, t) { if (!s.hero.traits.includes(t)) { s.hero.traits.push(t); return ` You gained the trait ${C.TRAITS[t].name}.`; } return ""; },
  removeTrait(s, t) { s.hero.traits = s.hero.traits.filter(x => x !== t); },
  bond(s, n) { if (s.companion && s.companion.alive) s.companion.bond = clamp(s.companion.bond + n, 0, 100); },
  men: s => BL.men(s), lair: s => revealLair(s), die,
  hireFree(s, type, n, name) { if (s.title < 1) return ""; newCompany(s, type, n, name); return ` ${fmt(n)} ${C.UNITS[type].plural} joined you as ${name || "a new company"}.`; },
  addBook(s, b) { if (!s.books.includes(b)) s.books.push(b); },
  title: t => C.TITLES[t].name,
  house(s) { push(s, { type: "house" }); }
};
BL.houseDone = function (s, name, words, sigil) {
  if (!s.pending || s.pending.type !== "house") return;
  BL.foundHouse(s, name, words, sigil); s.flags.needHouse = 0; pop(s); settle(s);
};
BL.H = H;

/* ---------- saves ---------- */
BL.serialize = s => JSON.stringify(s);
BL.load = function (json) {
  const s = typeof json === "string" ? JSON.parse(json) : json;
  if (!s || !s.hero || !s.v) throw new Error("Not a Bloodline save.");
  if (s.v > BL.SAVE_V) throw new Error("This save is from a newer version.");
  s.stack = s.stack || []; s.queue = s.queue || []; s.report = s.report || []; s.sys = s.sys || [];
  // v2.0.0: battle ids repeated once the list was full (two fights in one season); a repeat broke the Chronicle's Battles page
  if (s.battles) { const seen = {}; for (const b of s.battles) { const n = seen[b.id] || 0; seen[b.id] = n + 1; if (n) b.id = `${b.id}.${n}`; } }
  if (BL.migrate) BL.migrate(s);
  if (s.companies) BL.mergeKinds(s);   // v1.7.4
  return s;
};

/* ---------- house founding (on becoming Lord) ---------- */
BL.foundHouse = function (s, name, words, sigil) {
  s.house = { name: (name || s.hero.name).replace(/^House\s+/i, "").slice(0, 24), words: (words || C.WORDS_SUGGEST[0]).slice(0, 60), sigil: sigil || (s.company && s.company.banner) || BL.randomBanner(s) };
  s.title = 4; s.companion && (s.companion.bond += 5);
  if (BL.onLord) BL.onLord(s);
  if (BL.knightAtLordship) BL.knightAtLordship(s);
  sys(s, `[SYSTEM] Title gained: Lord. House ${s.house.name} is founded.`);
  chron(s, `Became ${s.hero.sex === "f" ? "Lady" : "Lord"} of ${BL.home(s).grant} and founded House ${s.house.name}. Words: "${s.house.words}"`, true);
  s.milestones.v01 = 1;
};
BL.randomBanner = s => {
  const T = Object.keys(C.TINCTURES), c1 = pick(s, T), c2 = pick(s, T.filter(t => t !== c1)), c3 = pick(s, T.filter(t => t !== c1 && t !== c2));
  return { field: pick(s, Object.keys(C.FIELDS)), c1, c2, charge: pick(s, Object.keys(C.CHARGES).filter(k => k !== "none")), c3 };
};

BL._ = { C, H, lcName, theName, rnd, ri, rf, chance, pick, wpick, gauss, clamp, sig, fmt, has, gain, say, sys, chron, cap, clean, push, pop, settle, susp, addSword, addNecro, addGen,
  startBattle, startFight, foeFrom, runContract, TRACK: { CO_ONLY, BOTH, CAPTAIN_OK, AT_SIEGE, BIG, COURTLY }, addNecro: (s, n) => addNecro(s, n), enemyArmy, makeContract, armyPower, sumMen, newCompany, raisePending, openEvent, die, ACT, DONE, CHAIN, H, PLANNABLE, nextQueued, endSeason, wagesDue, ENEMY, endFight, nextIntent };
if (typeof module !== "undefined" && module.exports) module.exports = BL;
root.BL = BL;
if (typeof module !== "undefined" && module.exports && !root.BLR) for (const f of require("./modules.js")) require("./" + f);   // v2.8.0: one list, not a chain
})(typeof window !== "undefined" ? window : globalThis);
