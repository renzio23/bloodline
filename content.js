/* Bloodline content: the world as data. Engine rules live in engine.js, events in events.js. */
(function (root) {
const C = {};

C.SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
C.RANKS = ["E", "D", "C", "B", "A", "S"];
C.SWORD_XP = [0, 100, 300, 700, 1500, 3000];
C.ART_XP = [0, 120, 360, 800, 1600, 3200];
C.GEN_XP = [0, 40, 120, 260, 480, 800, 1250, 1850, 2600, 3500];   // generalship levels 1-10
C.STATS = ["might", "agility", "arcana", "will", "presence", "cunning"];
C.STAT_NAMES = { might: "Might", agility: "Agility", arcana: "Arcana", will: "Will", presence: "Presence", cunning: "Cunning" };

C.TITLES = [
  { id: "nobody", name: "Nobody" },
  { id: "sellsword", name: "Sellsword" },
  { id: "captain", name: "Captain" },
  { id: "warlord", name: "Warlord" },
  { id: "lord", name: "Lord" }
];

C.SUSPICION = [
  { at: 0, name: "Unseen" }, { at: 20, name: "Whispers" }, { at: 40, name: "Rumours" },
  { at: 60, name: "Inquiry" }, { at: 80, name: "Accused" }
];

C.TRAITS = {
  strong: { name: "Strong", desc: "Hits harder; more health.", good: 1 },
  quick: { name: "Quick", desc: "Better at parries and feints.", good: 1 },
  brave: { name: "Brave", desc: "Men hold longer beside you; you take risks.", good: 1 },
  shrewd: { name: "Shrewd", desc: "Better bargains; suspicion builds more slowly.", good: 1 },
  gifted: { name: "Gifted", desc: "The hidden arts come easier.", good: 1 },
  strategist: { name: "Strategist", desc: "Learns war faster; a better general.", good: 1 },
  silver: { name: "Silver-tongued", desc: "Talks past trouble; more renown from deeds.", good: 1 },
  hardy: { name: "Hardy", desc: "Heals faster; shrugs off winter.", good: 1 },
  pious: { name: "Pious", desc: "The Church trusts you more; the dead trouble you.", good: 0 },
  cruel: { name: "Cruel", desc: "Feared, not loved. Infamy comes easily.", good: 0 },
  scarred: { name: "Scarred", desc: "Marked by an old wound. Men respect it.", good: 0 },
  paranoid: { name: "Paranoid", desc: "Hard to fool, hard to befriend.", good: 0 },
  ambitious: { name: "Ambitious", desc: "Renown matters more to you than coin.", good: 0 }
};

C.BACKGROUNDS = [
  { id: "farmhand", name: "Farmhand", stats: { might: 12, agility: 9, arcana: 6, will: 11, presence: 7, cunning: 8 }, traits: ["hardy"], gold: 10,
    blurb: "You grew up behind a plough on the edge of the Barrow Downs. Strong back, few prospects.",
    hook: "Knows the land: food costs you less.", origins: ["witch", "book", "pact"] },
  { id: "squire", name: "Squire", stats: { might: 11, agility: 11, arcana: 5, will: 9, presence: 9, cunning: 8 }, traits: ["brave"], gold: 12, swordXp: 70, tactics: ["shieldwall"], gear: 1,
    blurb: "You served a hedge knight until a fever took him. You kept his old leathers and his lessons.",
    hook: "Starts close to D rank with the sword, knows the shield wall.", origins: ["ring", "pact", "book"] },
  { id: "orphan", name: "Orphan", stats: { might: 8, agility: 12, arcana: 7, will: 9, presence: 6, cunning: 12 }, traits: ["quick"], gold: 4,
    blurb: "Raised in the alleys of Harrowgate. You learned to read people before you learned to read.",
    hook: "Street contacts: cover-ups are easier.", origins: ["witch", "pact", "ring"] },
  { id: "bastard", name: "Noble bastard", stats: { might: 9, agility: 10, arcana: 7, will: 9, presence: 12, cunning: 10 }, traits: ["ambitious"], gold: 30,
    blurb: "Your mother never said which lord it was. Your face says it for her.",
    hook: "A hidden claim that may matter one day. More gold to start.", origins: ["ring", "book", "pact"] },
  { id: "acolyte", name: "Temple acolyte", stats: { might: 6, agility: 8, arcana: 12, will: 11, presence: 9, cunning: 9 }, traits: ["shrewd"], gold: 8, literate: 1,
    blurb: "You swept the floors of the Church at Harrowgate, and once, the floor of its locked library.",
    hook: "Church insider: inquisitors look elsewhere first. Studies faster.", origins: ["book", "pact", "witch"] },
  { id: "sellchild", name: "Sellsword's child", stats: { might: 10, agility: 11, arcana: 6, will: 9, presence: 8, cunning: 10 }, traits: ["strategist"], gold: 15, renown: 4, tactics: ["shieldwall"],
    blurb: "You were born in a baggage train and learned to count by counting the dead.",
    hook: "A little renown to start, knows the shield wall, better general.", origins: ["ring", "pact", "witch"] },
  { id: "apprentice", name: "Hedge-witch's apprentice", stats: { might: 7, agility: 9, arcana: 13, will: 10, presence: 7, cunning: 9 }, traits: ["gifted"], gold: 6, suspicion: 8,
    blurb: "You gathered herbs in Kessmoor Fen for a woman the village called a witch. The village was right.",
    hook: "Gifted in the arts, but the village already whispers.", origins: ["witch", "book", "ring"] }
];

C.ORIGINS = {
  witch: { name: "The witch in the woods", short: "Witch", lore: 0, xpMult: 1.5, loreMult: 1.2,
    companion: { name: "Old Morwen", role: "the hedge-witch of Kessmoor Fen" },
    blurb: "A dying hedge-witch teaches you. Fast early growth, but she has her own agenda, and her enemies become yours." },
  book: { name: "The barrow book", short: "Book", lore: 0, xpMult: 1.0, loreMult: 1.0, quiet: 0.8,
    companion: { name: "Brother Aldous", role: "a defrocked scholar who can read the old script" },
    blurb: "A cursed book from a barrow. Pages are missing; each page you find unlocks more. Its magic is quiet: less suspicion." },
  ring: { name: "The bone ring", short: "Ring", lore: 1, xpMult: 1.0, loreMult: 0.8, mana: 10,
    companion: { name: "Ysolde", role: "the ring's last keeper, who has followed it for twenty years" },
    blurb: "An ancient ring. Strong from the start (D rank), but it can be stolen, and others hunt it." },
  pact: { name: "The pact", short: "Pact", lore: 0, xpMult: 1.25, loreMult: 1.0, will: 2,
    companion: { name: "the Pale Envoy", role: "the voice of the thing that answered you" },
    blurb: "Something in the dark grants you power. Its patron calls in favours you can't always refuse." }
};

C.NECRO = [
  { rank: "E", spells: ["Raise Dead: skeletons from the fallen", "Grave Touch: a drain that ignores guards"] },
  { rank: "D", spells: ["Bind Ghouls: stronger dead from fresh corpses", "Raise small beasts (dire wolves)"] },
  { rank: "C", spells: ["Death Knight: bind a slain champion", "Raise great beasts (bears, trolls)"] },
  { rank: "B", spells: ["Raise wyverns", "Night March: the dead move unseen"] },
  { rank: "A", spells: ["Raise the greatest beasts (basilisks)", "Wraith Host"] },
  { rank: "S", spells: ["The Lich's door: eternal life, at a price"] }
];
C.DOMINION_MULT = [2, 5, 12, 30, 80, 200];
C.RAISE_MANA = [0.5, 0.4, 0.3, 0.22, 0.15, 0.1];      // mana per body raised, by rank
C.LORE_NEED = [0, 3, 7, 12, 18, 26];                  // lore points needed to reach each lore level

C.SWORD_TECH = ["Basic forms", "Riposte: parries strike back harder", "Feint mastery: feints hit harder", "Champion's guard: take less damage",
  "Killing blow: strikes can end it early", "Blademaster: the best sword in the realm"];

C.PLACES = {
  harrowgate: { name: "Harrowgate", kind: "Market town", terrain: "plains", desc: "A walled market town on the Kess. Contracts, recruits and gossip." },
  greywood: { name: "Greywood", kind: "Forest", terrain: "forest", desc: "Old oaks, older outlaws. Bandits and wolves." },
  barrowdowns: { name: "the Barrow Downs", kind: "Hills", terrain: "hills", desc: "Grass over graves. The barrows go deeper than they should." },
  kessfen: { name: "Kessmoor Fen", kind: "Marsh", terrain: "marsh", desc: "Reeds, mist and things that don't sink." },
  redford: { name: "Redford", kind: "River ford", terrain: "ford", desc: "The only good crossing of the Kess. Every war comes through here." },
  wolfgap: { name: "Wolfgap", kind: "Mountain pass", terrain: "pass", desc: "A narrow road through the Teeth. Old halls lie under it." },
  highgate: { name: "Highgate", kind: "Castle", terrain: "hills", desc: "Seat of Lord Corwin Vane, who holds the March for a great house beyond the hills." },
  ashford: { name: "Ashford", kind: "Village and keep", terrain: "plains", desc: "A small keep with no lord since the last one hanged himself." },
  ravencrags: { name: "the Ravencrags", kind: "Crags", terrain: "hills", desc: "Cliffs where something large nests." }
};
C.REGION = { name: "the Kessmoor March", liege: "Lord Corwin Vane of Highgate" };

C.TERRAIN = {
  plains: { name: "Plains", cav: 1.2, inf: 1, arch: 1, def: 1, note: "Open ground. Cavalry is strong." },
  forest: { name: "Forest", cav: 0.7, inf: 1, arch: 0.8, def: 1.05, note: "Cavalry and archers struggle among the trees." },
  hills: { name: "Hills", cav: 0.9, inf: 1, arch: 1.1, def: 1.15, note: "The side holding the high ground fights better." },
  marsh: { name: "Marsh", cav: 0.6, inf: 0.9, arch: 1, def: 1.05, plate: 0.9, note: "Horses sink, plate drags." },
  ford: { name: "River ford", cav: 0.9, inf: 1, arch: 1.1, def: 1.18, note: "Attackers must cross the water." },
  pass: { name: "Mountain pass", cav: 0.7, inf: 1, arch: 1, def: 1.12, pass: 1, note: "Narrow ground: numbers count for less." }
};

C.UNITS = {
  infantry: { name: "Infantry", plural: "infantry", cls: "inf", power: 1, hire: 4, wage: 1, min: 0 },
  archers: { name: "Archers", plural: "archers", cls: "arch", power: 0.9, hire: 5, wage: 1.2, min: 0 },
  cavalry: { name: "Cavalry", plural: "cavalry", cls: "cav", power: 2.2, hire: 12, wage: 3, min: 2 },
  levy: { name: "Levies", plural: "levies", cls: "inf", power: 0.6 },
  bandits: { name: "Bandits", plural: "bandits", cls: "inf", power: 0.75 },
  raiders: { name: "Raiders", plural: "raiders", cls: "inf", power: 0.9 },
  knights: { name: "Knights", plural: "knights", cls: "cav", power: 2.8 },
  horsearch: { name: "Horse archers", plural: "horse archers", cls: "cav", power: 1.6 },
  clansmen: { name: "Clansmen", plural: "clansmen", cls: "inf", power: 0.95 }
};
C.GEAR = [
  { name: "Rags", mult: 0.8, wage: 0 },
  { name: "Leather", mult: 1, wage: 0, cost: 0 },
  { name: "Mail", mult: 1.25, wage: 0.2, cost: 8, cavCost: 12 },
  { name: "Plate", mult: 1.5, wage: 0.5, cost: 20, cavCost: 30 }
];
C.VETERANCY = [{ name: "Green", mult: 1, xp: 0 }, { name: "Blooded", mult: 1.1, xp: 2 }, { name: "Veteran", mult: 1.2, xp: 5 }, { name: "Elite", mult: 1.3, xp: 10 }];

C.HOLLOW = {
  skeleton: { name: "Skeletons", one: "skeleton", dom: 1, power: 0.8, rank: 0 },
  ghoul: { name: "Ghouls", one: "ghoul", dom: 2, power: 1.5, rank: 1 },
  deathknight: { name: "Death knights", one: "death knight", dom: 10, power: 12, rank: 2 }
};

C.CREATURES = {
  direwolves: { name: "Dire wolf pack", place: "greywood", hp: 34, atk: 6, def: 1, rank: 1, dom: 12, power: 16, units: "4 dire wolves", reward: 18, renown: 3, raised: "the Greywood Pack",
    tells: { attack: "The pack circles, one wolf darting in.", heavy: "The alpha crouches low, about to spring.", guard: "The wolves pace, waiting for an opening." } },
  greatbear: { name: "Great bear of the Downs", place: "barrowdowns", hp: 72, atk: 11, def: 2, rank: 2, dom: 15, power: 22, reward: 35, renown: 6, raised: "the Bear of the Downs",
    tells: { attack: "The bear swipes, claws wide.", heavy: "The bear rises on its hind legs, roaring.", guard: "The bear hunkers down, watching you." } },
  troll: { name: "Troll of Wolfgap", place: "wolfgap", hp: 115, atk: 15, def: 3, rank: 3, dom: 25, power: 40, reward: 60, renown: 10, raised: "the Troll of Wolfgap",
    tells: { attack: "The troll lashes out with a fist like a boulder.", heavy: "The troll lifts a tree trunk high overhead.", guard: "The troll crouches behind its bulk, grinning." } },
  wyvern: { name: "Wyvern of the Ravencrags", place: "ravencrags", hp: 150, atk: 19, def: 3, rank: 3, dom: 60, power: 90, reward: 90, renown: 15, raised: "the Wyvern of the Ravencrags",
    tells: { attack: "The wyvern snaps, jaws wide.", heavy: "The wyvern arches its tail, stinger glistening.", guard: "The wyvern beats its wings, keeping you at bay." } },
  basilisk: { name: "Basilisk of Kessmoor", place: "kessfen", hp: 185, atk: 22, def: 4, rank: 4, dom: 80, power: 120, reward: 130, renown: 22, deceit: 0.3, raised: "the Basilisk of Kessmoor",
    tells: { attack: "The basilisk lunges from the reeds.", heavy: "The basilisk's eyes begin to glow.", guard: "The basilisk coils, scales like shields." } }
};

C.FOES = {
  thug: { name: "a dockside thug", hp: 16, atk: 4, def: 0 },
  pitfighter: { name: "a pit fighter", hp: 22, atk: 5, def: 1 },
  pitchamp: { name: "the pit champion", hp: 34, atk: 7, def: 2, deceit: 0.15 },
  bandit: { name: "a bandit", hp: 18, atk: 5, def: 0 },
  banditchief: { name: "the bandit chief", hp: 36, atk: 7, def: 1, deceit: 0.1 },
  skeleton: { name: "a barrow skeleton", hp: 16, atk: 5, def: 1, undead: 1 },
  wight: { name: "a barrow wight", hp: 28, atk: 7, def: 2, undead: 1 },
  crawler: { name: "a grave crawler", hp: 20, atk: 6, def: 0 },
  barrowking: { name: "Oswin the Barrow-King", hp: 60, atk: 10, def: 3, undead: 1, boss: 1, deceit: 0.15 },
  ghast: { name: "a ghast of the deep halls", hp: 40, atk: 10, def: 2, undead: 1 },
  guardian: { name: "a hall guardian", hp: 55, atk: 12, def: 4 },
  thane: { name: "the Drowned Thane", hp: 110, atk: 16, def: 4, undead: 1, boss: 1, deceit: 0.2 },
  knight: { name: "an enemy champion", hp: 46, atk: 10, def: 3, deceit: 0.15 },
  inquisitor: { name: "the inquisitor's blade", hp: 50, atk: 11, def: 3, deceit: 0.2, holy: 1 },
  rival: { name: "Varn the Red", hp: 48, atk: 10, def: 2, deceit: 0.2 }
};
C.TELLS = {
  attack: ["{n} steps in, blade level.", "{n} comes at you with a quick cut.", "{n} presses forward."],
  heavy: ["{n} draws back for a crushing blow.", "{n} winds up, putting everything into it.", "{n} lifts their weapon high."],
  guard: ["{n} raises a guard and waits.", "{n} settles into a defensive stance.", "{n} backs off, watching your hands."]
};

C.DUNGEONS = {
  barrows: { name: "the Barrows", place: "barrowdowns", tier: 1, floors: [3, 4], foes: ["skeleton", "skeleton", "wight", "crawler"], boss: "barrowking",
    gold: [8, 22], desc: "Tier 1. Old graves under the Downs. 3 to 4 floors." },
  deephalls: { name: "the Deep Halls of Wolfgap", place: "wolfgap", tier: 2, floors: [5, 7], foes: ["ghast", "wight", "guardian", "ghast"], boss: "thane",
    gold: [20, 50], desc: "Tier 2. A drowned dwarf-hold under the pass. 5 to 7 floors. Needs C rank with the sword to be safe." }
};

C.TACTICS = {
  line: { name: "Battle line", inspo: "", desc: "Form a line and fight. Anyone can do it.", simple: 1 },
  shieldwall: { name: "Shield wall", inspo: "Saxons and Vikings", desc: "A locked line of shields. Even levies can hold it. Beats a plain line and cavalry charges; weak to archers and a feigned retreat.",
    simple: 1, needs: "Infantry at least half your army." },
  hammer: { name: "Hammer and anvil", inspo: "Alexander at Gaugamela", desc: "Infantry pins the enemy, heavy cavalry hits the flank. Beats lines and shield walls on open ground; useless in a pass.",
    needs: "Drilled infantry and drilled cavalry (a tenth of the army or more). Not in forest, marsh or a pass." },
  feigned: { name: "Feigned retreat", inspo: "Normans at Hastings, Mongol armies", desc: "Fake a rout to pull the enemy out of formation, then turn. Breaks shield walls. Risk: green troops may really run.",
    needs: "Drilled cavalry (about a sixth of the army or more). Not in a marsh." },
  pass: { name: "Hold the pass", inspo: "Thermopylae", desc: "Fight in a narrow place so their numbers can't all reach you.",
    needs: "Defending a mountain pass or river ford, with drilled infantry." }
};
// How well tactic A does against tactic B (multiplier on A's strength).
C.MATCHUP = {
  line: { line: 1, shieldwall: 0.9, hammer: 0.82, feigned: 0.92, pass: 0.85 },
  shieldwall: { line: 1.12, shieldwall: 1, hammer: 0.88, feigned: 0.75, pass: 0.92 },
  hammer: { line: 1.22, shieldwall: 1.15, hammer: 1, feigned: 0.92, pass: 0.7 },
  feigned: { line: 1.06, shieldwall: 1.22, hammer: 1.04, feigned: 1, pass: 0.85 },
  pass: { line: 1.08, shieldwall: 1.04, hammer: 1.25, feigned: 1.02, pass: 1 }
};

C.BOOKS = {
  vegetius: { name: "Vegetius, On Military Matters", tactic: "shieldwall", price: 40, blurb: "The Roman manual of drill and close order." },
  arrian: { name: "Arrian, The Campaigns of Alexander", tactic: "hammer", price: 120, blurb: "How Alexander broke the Persian line at Gaugamela." },
  poitiers: { name: "William of Poitiers, The Deeds of Duke William", tactic: "feigned", price: 110, blurb: "Hastings, and the flight that wasn't." },
  herodotus: { name: "Herodotus, The Histories", tactic: "pass", price: 90, blurb: "Three hundred at Thermopylae." }
};

C.NAMES = {
  m: ["Aldric", "Bren", "Cedric", "Dunstan", "Edric", "Fenwick", "Garran", "Godric", "Harlan", "Jory", "Merrick", "Niall", "Osric", "Piers", "Rowan", "Stellan", "Tobin", "Ulric", "Wendel", "Yorick", "Emrys", "Hal", "Bastian", "Oswin", "Rook", "Tomas", "Wat", "Corin", "Davin", "Leof"],
  f: ["Mara", "Lyra", "Cerys", "Edda", "Gwen", "Hild", "Isolde", "Joan", "Kestra", "Linnet", "Maud", "Nessa", "Odette", "Petra", "Rhosyn", "Sabine", "Tamsin", "Una", "Wren", "Elspeth", "Aveline", "Brisa", "Ilse", "Rowena", "Agnes"],
  by: ["the Red", "Half-Hand", "the Grey", "Longshanks", "of Redford", "the Quiet", "Ironjaw", "the Younger", "Crowfoot", "of Ashby", "the Tall", "Blackthorn", "Two-Knives", "the Lame", "Saltbeard"],
  adj: ["Grey", "Iron", "Red", "Black", "Ashen", "Broken", "Pale", "Wild", "Silent", "Dusk", "Bitter", "Thorn", "Winter", "Gallows", "Raven"],
  noun: ["Lances", "Blades", "Company", "Hounds", "Shields", "Wolves", "Crows", "Banners", "Spears", "Brothers", "Riders", "Cloaks"],
  enemyLord: ["Lord Harlan Thorne", "Lady Maud Kessler", "Lord Osric Bale", "Lord Piers Dunmere", "Lady Edda Rook"],
  bandit: ["Black Jory", "Saltbeard", "the Fen Widow", "Crowfoot", "Ulric Two-Knives", "Mad Hal"],
  town: ["Ashby", "Millbrook", "Hollin", "Kettle Cross", "Oakhurst", "Brindle"]
};

/* Heraldry: shield 100x120. Charges are drawn in the field's centre (50,58). */
C.TINCTURES = {
  sable: { name: "Black", hex: "#1c1a20" }, argent: { name: "White", hex: "#ece6da" }, or: { name: "Gold", hex: "#d1a12e" },
  gules: { name: "Red", hex: "#9b1d2c" }, azure: { name: "Blue", hex: "#24508c" }, vert: { name: "Green", hex: "#2f6b40" },
  purpure: { name: "Purple", hex: "#5c2c78" }, bone: { name: "Bone", hex: "#c8bca4" }
};
C.FIELDS = {
  plain: { name: "Plain" }, pale: { name: "Split down" }, fess: { name: "Split across" }, chevron: { name: "Chevron" },
  saltire: { name: "Saltire" }, quarterly: { name: "Quartered" }, bordure: { name: "Border" }, bend: { name: "Bend" }
};
C.CHARGES = {
  none: { name: "None", d: "" },
  star: { name: "Star", d: "M50 30 L57 50 L78 50 L61 62 L67 83 L50 70 L33 83 L39 62 L22 50 L43 50Z" },
  falling: { name: "Falling star", d: "M58 36 L63 50 L77 51 L66 60 L70 74 L58 66 L46 74 L50 60 L39 51 L53 50Z M44 56 L22 82 L26 84 L48 60Z M50 64 L32 90 L36 92 L54 67Z" },
  crescent: { name: "Crescent", d: "M62 34 A26 26 0 1 0 62 82 A20 20 0 1 1 62 34Z" },
  sword: { name: "Sword", d: "M47 26 L53 26 L53 70 L47 70Z M34 70 L66 70 L66 76 L34 76Z M47 76 L53 76 L53 88 L47 88Z M50 87 A5 5 0 1 1 49.9 87Z" },
  tower: { name: "Tower", d: "M34 40 L40 40 L40 46 L46 46 L46 40 L54 40 L54 46 L60 46 L60 40 L66 40 L66 52 L62 52 L62 86 L38 86 L38 52 L34 52Z M46 86 L46 72 A4 4 0 0 1 54 72 L54 86Z" },
  crown: { name: "Crown", d: "M28 74 L28 44 L39 58 L50 38 L61 58 L72 44 L72 74Z M28 78 L72 78 L72 84 L28 84Z" },
  skull: { name: "Skull", d: "M50 32 C34 32 28 44 28 54 C28 63 33 68 38 70 L38 80 L62 80 L62 70 C67 68 72 63 72 54 C72 44 66 32 50 32Z M40 52 A6 6 0 1 0 40 64 A6 6 0 1 0 40 52Z M60 52 A6 6 0 1 0 60 64 A6 6 0 1 0 60 52Z M50 64 L46 71 L54 71Z", rule: "evenodd" },
  flame: { name: "Flame", d: "M50 28 C58 42 70 48 68 66 C67 78 58 86 50 86 C42 86 32 78 32 66 C32 56 38 50 42 44 C43 52 46 56 50 58 C48 48 46 38 50 28Z" },
  key: { name: "Key", d: "M50 30 A10 10 0 1 1 49.9 30Z M50 36 A4 4 0 1 0 50.1 36Z M47 49 L53 49 L53 86 L47 86Z M53 72 L62 72 L62 77 L53 77Z M53 80 L60 80 L60 85 L53 85Z", rule: "evenodd" },
  eye: { name: "Eye", d: "M24 58 C34 42 66 42 76 58 C66 74 34 74 24 58Z M50 49 A9 9 0 1 0 50 67 A9 9 0 1 0 50 49Z M50 54 A4 4 0 1 1 50 62 A4 4 0 1 1 50 54Z", rule: "evenodd" },
  mountain: { name: "Mountains", d: "M20 84 L42 44 L54 64 L62 52 L82 84Z" },
  sun: { name: "Sun", d: "M50 44 A14 14 0 1 0 50 72 A14 14 0 1 0 50 44Z M48 28 L52 28 L52 40 L48 40Z M48 76 L52 76 L52 88 L48 88Z M30 56 L42 56 L42 60 L30 60Z M58 56 L70 56 L70 60 L58 60Z M34 41 L37 38 L45 47 L42 50Z M55 66 L58 63 L66 72 L63 75Z M63 38 L66 41 L58 50 L55 47Z M42 63 L45 66 L37 75 L34 72Z" },
  tree: { name: "Tree", d: "M50 30 C64 30 72 42 70 54 C69 62 62 66 56 66 L56 86 L44 86 L44 66 C38 66 31 62 30 54 C28 42 36 30 50 30Z" },
  hand: { name: "Hand", d: "M38 86 L38 58 L34 48 C33 44 38 42 40 46 L43 52 L43 34 C43 30 48 30 48 34 L48 50 L48 30 C48 26 53 26 53 30 L53 50 L53 33 C53 29 58 29 58 33 L58 52 L58 38 C58 34 63 34 63 38 L63 70 C63 78 60 82 60 86Z" },
  bird: { name: "Raven", d: "M24 52 C36 40 48 46 52 52 L70 40 L64 52 L80 50 L66 58 C64 70 54 76 44 76 L48 86 L42 86 L40 76 C34 74 30 70 30 64 L22 62Z" }
};
C.HOUSE_NAMES = ["Ashborne", "Greymark", "Holloway", "Ravenmoor", "Kessridge", "Blackwater", "Thornvale", "Dunmarrow", "Coldharbour", "Wyrmwood"];
C.WORDS_SUGGEST = ["The dead remember.", "We rise.", "Ours is the dusk.", "Iron and ash.", "Nothing is buried.", "We hold.", "By blood, by bone.", "First in, last out."];

if (typeof module !== "undefined" && module.exports) module.exports = C;
root.BLC = C;
})(typeof window !== "undefined" ? window : globalThis);
