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
  { id: "lord", name: "Lord" },
  { id: "highlord", name: "High Lord" },
  { id: "king", name: "King" }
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
  hardy: { name: "Hardy", desc: "More health, wounds heal faster, and one lost fight in four leaves none.", good: 1 },
  pious: { name: "Pious", desc: "The Church trusts you more; the dead trouble you.", good: 0 },
  cruel: { name: "Cruel", desc: "Feared, not loved. Infamy comes easily.", good: 0 },
  scarred: { name: "Scarred", desc: "Marked by an old wound. Men respect it.", good: 0 },
  paranoid: { name: "Paranoid", desc: "Hard to fool, hard to befriend.", good: 0 },
  ambitious: { name: "Ambitious", desc: "Renown matters more to you than coin.", good: 0 }
};

C.BACKGROUNDS = [
  { id: "farmhand", name: "Farmhand", stats: { might: 12, agility: 9, arcana: 6, will: 11, presence: 7, cunning: 8 }, traits: ["hardy"], gold: 10,
    blurb: "You grew up behind a plough on the edge of {hills}. Strong back, few prospects.",
    hook: "Knows the land: food costs you less.", origins: ["pact"] },
  { id: "squire", name: "Squire", stats: { might: 11, agility: 11, arcana: 5, will: 9, presence: 9, cunning: 8 }, traits: ["brave"], gold: 12, swordXp: 70, tactics: ["shieldwall"], gear: 1,
    blurb: "You served a hedge knight until a fever took him. You kept his old leathers and his lessons.",
    hook: "Starts close to D rank with the sword, knows the shield wall.", origins: ["pact"] },
  { id: "orphan", name: "Orphan", stats: { might: 8, agility: 12, arcana: 7, will: 9, presence: 6, cunning: 12 }, traits: ["quick"], gold: 4,
    blurb: "Raised in the alleys of {town}. You learned to read people before you learned to read.",
    hook: "Street contacts: cover-ups are easier.", origins: ["pact"] },
  { id: "bastard", name: "Noble bastard", stats: { might: 9, agility: 10, arcana: 7, will: 9, presence: 12, cunning: 10 }, traits: ["ambitious"], gold: 30,
    blurb: "Your mother never said which lord it was. Your face says it for her.",
    hook: "A hidden claim that may matter one day. More gold to start.", origins: ["pact"] },
  { id: "acolyte", name: "Temple acolyte", stats: { might: 6, agility: 8, arcana: 12, will: 11, presence: 9, cunning: 9 }, traits: ["shrewd"], gold: 8, literate: 1,
    blurb: "You swept the floors of the Church at {town}, and once, the floor of its locked library.",
    hook: "Church insider: inquisitors look elsewhere first. Studies faster.", origins: ["pact"] },
  { id: "sellchild", name: "Sellsword's child", stats: { might: 10, agility: 11, arcana: 6, will: 9, presence: 8, cunning: 10 }, traits: ["strategist"], gold: 15, renown: 4, tactics: ["shieldwall"],
    blurb: "You were born in a baggage train and learned to count by counting the dead.",
    hook: "A little renown to start, knows the shield wall, better general.", origins: ["pact"] },
  { id: "apprentice", name: "Hedge-witch's apprentice", stats: { might: 7, agility: 9, arcana: 13, will: 10, presence: 7, cunning: 9 }, traits: ["gifted"], gold: 6, suspicion: 8,
    blurb: "You gathered herbs in Kessmoor Fen for a woman the village called a witch. The village was right.",
    hook: "Gifted in the arts, but the village already whispers.", origins: ["pact"] }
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
    blurb: "Something very old grants you the art and a gift for growing faster than anyone alive. Its Pale Envoy calls in favours you can't always refuse." }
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
  highgate: { name: "Highgate", kind: "Castle", terrain: "hills", desc: "The castle the March is held from. Whoever has it can see everybody else's smoke." },
  ashford: { name: "Ashford", kind: "Village and keep", terrain: "plains", desc: "A small keep. The last of its old lords hanged himself in it." },
  ravencrags: { name: "the Ravencrags", kind: "Crags", terrain: "hills", desc: "Cliffs where something large nests." }
};
C.REGION = { name: "the Kessmoor March", liege: "Lord Corwin Vane of Highgate" };
for (const k in C.PLACES) C.PLACES[k].prov = "kess";
/* v1.2 (Renzio): pick where your life starts. Each start has its own home town (market, pits, recruits), a lesser lord who
   hires you (the patron), a lordless keep to win, a rival who comes over the border, a battle ground, and its own wild
   places and beasts. Kessmoor is the original start; the others mirror its road to land. Additions only: nothing removed. */
Object.assign(C.PLACES, {
  whitepines: { prov: "winter", name: "the Whitepines", kind: "Forest", terrain: "forest", desc: "Snow-heavy pines under the Teeth. Bears den here." },
  frostbarrows: { prov: "winter", name: "the Frost Barrows", kind: "Hills", terrain: "hills", desc: "Old grave-mounds that never lose their frost, even in summer." },
  rimewater: { prov: "winter", name: "the Rimewater", kind: "Frozen mere", terrain: "marsh", desc: "A black mere that freezes from the bottom up." },
  rimeford: { prov: "winter", name: "the Rime Ford", kind: "River ford", terrain: "ford", desc: "The one crossing of the Rime on the road south to the river country. Every raid comes this way." },
  icesteps: { prov: "winter", name: "the Ice Steps", kind: "Mountain pass", terrain: "pass", desc: "A stair of frozen rock up into the Teeth." },
  hoarfells: { prov: "winter", name: "the Hoarfells", kind: "Crags", terrain: "hills", desc: "White crags where something pale grazes above the snowline." },
  amberwood: { prov: "sun", name: "the Amberwood", kind: "Forest", terrain: "forest", desc: "Sweet chestnut and old olive groves gone wild. Outlaws like the shade." },
  ochrehills: { prov: "sun", name: "the Ochre Hills", kind: "Hills", terrain: "hills", desc: "Red dust, dry gullies and sun-baked tombs. Dune cats hunt the goats." },
  reedpans: { prov: "sun", name: "the Reedpans", kind: "Salt marsh", terrain: "marsh", desc: "Shallow salt flats and reeds where the Amber runs out to the sea." },
  cinderford: { prov: "sun", name: "the Cinder Ford", kind: "River ford", terrain: "ford", desc: "Where the Greyspine road crosses the Amber. Orrin's lords come down this way." },
  cindergorge: { prov: "sun", name: "the Cinder Gorge", kind: "Gorge", terrain: "pass", desc: "A burnt-red gorge up into the Greyspine. The sand moves when there's no wind." },
  lionrocks: { prov: "sun", name: "the Lionrocks", kind: "Crags", terrain: "hills", desc: "Golden crags above the vineyards. Shepherds don't go up there." },
  hagwood: { prov: "dusk", name: "the Hagwood", kind: "Forest", terrain: "forest", desc: "Drowned willows and alders, moss to the knee. Something big wallows in it." },
  drownedbarrows: { prov: "dusk", name: "the Drowned Barrows", kind: "Hills", terrain: "hills", desc: "Grave-mounds half sunk in the mere. At low water the doors show." },
  blackmire: { prov: "dusk", name: "the Blackmire", kind: "Marsh", terrain: "marsh", desc: "Black water, reed islands and the smell of eggs. Bog drakes nest here." },
  heronford: { prov: "dusk", name: "Heron Ford", kind: "River ford", terrain: "ford", desc: "A causeway and ford over the Dusk. The Saltreach raiders cross here." },
  eelcauseway: { prov: "dusk", name: "the Eel Causeway", kind: "Causeway", terrain: "ford", desc: "A stone road across the mere, the only dry way west." },
  eelstones: { prov: "dusk", name: "the Eelstones", kind: "Standing stones", terrain: "marsh", desc: "Stones standing in deep water. Fishermen row wide around them." }
});
C.STARTS = {
  kess: { name: "the Kessmoor March", short: "Kessmoor", prov: "kess", house: "garrow", desc: "A small march on the Kess: bandits, barrows and dire wolves. Lord Vane of Highgate needs swords.", beast: "Dire wolves", perk: "Barrow country: delves pay 20% more, and your necromancy grows 10% faster.",
    town: "harrowgate", patron: "highgate", grant: "ashford", enemy: "millbrook", battle: "redford", river: "the Kess", forest: "greywood", hills: "barrowdowns", fen: "kessfen", pass: "wolfgap", crags: "ravencrags", tame: "direwolves" },
  winter: { name: "the Wintermarch", short: "Wintermarch", prov: "winter", house: "garrow", desc: "Cold hills under the Teeth. Snow bears in the pines, and Lord Thorne of Thornwatch wants a war band.", beast: "Snow bears", perk: "Hard folk: +1 Might, +10% health, and winter food at normal prices.",
    town: "frostford", patron: "thornwatch", grant: "fellbrook", enemy: "kettlecross", battle: "rimeford", river: "the Rime", forest: "whitepines", hills: "frostbarrows", fen: "rimewater", pass: "icesteps", crags: "hoarfells", tame: "snowbears" },
  sun: { name: "the Sunvale", short: "Sunvale", prov: "sun", house: "aurel", desc: "Vineyards, red hills and old money. Dune cats in the rocks, and the Hallorans of Starcrest are hiring.", beast: "Dune cats", perk: "Old money: +40 gold to start, food 20% cheaper, cavalry 10% cheaper to hire.",
    town: "amberfold", patron: "starcrest", grant: "dustford", enemy: "hawkcliff", battle: "cinderford", river: "the Amber", forest: "amberwood", hills: "ochrehills", fen: "reedpans", pass: "cindergorge", crags: "lionrocks", tame: "dunecats" },
  dusk: { name: "Duskmere", short: "Duskmere", prov: "dusk", house: "vael", desc: "Black meres and drowned barrows. Bog drakes in the reeds, and raiders from the Saltreach every spring.", beast: "Bog drakes", perk: "Mist and meres: +1 Cunning, and suspicion builds 15% slower.",
    town: "blackpool", patron: "willowmere", grant: "mirewatch", enemy: "wreckers", battle: "heronford", river: "the Dusk", forest: "hagwood", hills: "drownedbarrows", fen: "blackmire", pass: "eelcauseway", crags: "eelstones", tame: "bogdrakes" }
};

C.TERRAIN = {
  plains: { name: "Plains", cav: 1.2, inf: 1, arch: 1, def: 1, note: "Open ground. Cavalry is strong." },
  forest: { name: "Forest", cav: 0.7, inf: 1, arch: 0.8, def: 1.05, note: "Cavalry and archers struggle among the trees." },
  hills: { name: "Hills", cav: 0.9, inf: 1, arch: 1.1, def: 1.15, note: "The side holding the high ground fights better." },
  marsh: { name: "Marsh", cav: 0.6, inf: 0.9, arch: 1, def: 1.05, plate: 0.9, note: "Horses sink, plate drags." },
  ford: { name: "River ford", cav: 0.9, inf: 1, arch: 1.1, def: 1.18, note: "Attackers must cross the water." },
  pass: { name: "Mountain pass", cav: 0.7, inf: 1, arch: 1, def: 1.12, pass: 1, note: "Narrow ground: numbers count for less." },
  coast: { name: "Coast", cav: 0.9, inf: 1, arch: 1.05, def: 1.1, note: "Cliffs, shingle and sea wind. Hard to land, hard to hold." }
};

C.UNITS = {
  infantry: { name: "Spearmen", plural: "spearmen",   /* v1.5.3 (Renzio): every foot soldier carries a spear: shown as Spearmen */
    cls: "inf", power: 1, hire: 4, wage: 1, min: 0 },
  archers: { name: "Archers", plural: "archers", cls: "arch", power: 0.9, hire: 5, wage: 1.2, min: 0 },
  cavalry: { name: "Cavalry", plural: "cavalry", cls: "cav", power: 2.2, hire: 12, wage: 3, min: 2 },
  levy: { name: "Levies", plural: "levies", cls: "inf", power: 0.6 },
  bandits: { name: "Bandits", plural: "bandits", cls: "inf", power: 0.75 },
  raiders: { name: "Raiders", plural: "raiders", cls: "inf", power: 0.9 },
  knights: { name: "Knights", plural: "knights", cls: "cav", power: 2.8 },
  horsearch: { name: "Horse archers", plural: "horse archers", cls: "cav", power: 1.6 },
  clansmen: { name: "Clansmen", plural: "clansmen", cls: "inf", power: 0.95 },
  host: { name: "Sworn levies", plural: "sworn levies", cls: "inf", power: 0.85 }
};
C.SWORD_GRADES = ["Plain sword", "Good steel", "Master-forged blade", "A smith's best"];   // v7.7.1: your own sword, by hero.weapon. The only list of these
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
// v1.5: dead raised in their mail and plate hit harder (added on top of the plain power); who dies armoured
C.ARM_DEAD = { skeleton: 0.5, ghoul: 0.8 };
C.ARMOURED = ["infantry", "cavalry", "knights"];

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
    tells: { attack: "The basilisk lunges from the reeds.", heavy: "The basilisk's eyes begin to glow.", guard: "The basilisk coils, scales like shields." } },
  // v1.2: beasts of the other start regions (the first of each can be tamed alive)
  snowbears: { name: "Snow bear den", place: "whitepines", hp: 40, atk: 7, def: 1, rank: 1, dom: 14, power: 18, units: "3 snow bears", reward: 20, renown: 3, raised: "the Whitepine Bears",
    tells: { attack: "A bear lumbers in, swatting.", heavy: "The biggest bear rears up, white against the pines.", guard: "The bears close ranks around the den." } },
  whitestag: { name: "the White Stag of the Hoarfells", place: "hoarfells", hp: 80, atk: 10, def: 2, rank: 2, dom: 16, power: 24, reward: 38, renown: 7, raised: "the White Stag",
    tells: { attack: "The stag lunges, antlers low.", heavy: "The stag paws the snow and lowers its great rack.", guard: "The stag circles, antlers like a hedge of spears." } },
  icetroll: { name: "the Ice Troll of the Steps", place: "icesteps", hp: 120, atk: 15, def: 4, rank: 3, dom: 26, power: 42, reward: 62, renown: 10, raised: "the Ice Troll",
    tells: { attack: "The troll swings an arm crusted with ice.", heavy: "The troll heaves a slab of frozen rock overhead.", guard: "The troll hunches, its hide hard as river ice." } },
  dunecats: { name: "Dune cat pride", place: "ochrehills", hp: 32, atk: 7, def: 0, rank: 1, dom: 12, power: 16, units: "5 dune cats", reward: 18, renown: 3, deceit: 0.1, raised: "the Ochre Pride",
    tells: { attack: "A cat darts in from the side, claws out.", heavy: "The pride's matriarch flattens herself to spring.", guard: "The cats melt back among the rocks." } },
  redlion: { name: "the Red Lion of the Lionrocks", place: "lionrocks", hp: 76, atk: 11, def: 2, rank: 2, dom: 15, power: 23, reward: 36, renown: 6, raised: "the Red Lion",
    tells: { attack: "The lion swipes, fast for its size.", heavy: "The lion crouches, tail lashing, ready to leap.", guard: "The lion backs into the rocks, growling." } },
  sandwyrm: { name: "the Sand Wyrm of the Cinder Gorge", place: "cindergorge", hp: 150, atk: 19, def: 3, rank: 3, dom: 60, power: 88, reward: 90, renown: 15, raised: "the Sand Wyrm",
    tells: { attack: "The wyrm bursts from the sand, jaws wide.", heavy: "The sand heaves: the wyrm is coming up under you.", guard: "The wyrm sinks back into the sand, watching." } },
  bogdrakes: { name: "Bog drake nest", place: "blackmire", hp: 36, atk: 6, def: 2, rank: 1, dom: 13, power: 17, units: "4 bog drakes", reward: 19, renown: 3, raised: "the Blackmire Drakes",
    tells: { attack: "A drake snaps from the reeds.", heavy: "The bull drake hisses and swells its throat.", guard: "The drakes slide back into the black water." } },
  mirebull: { name: "the Mire Bull of the Hagwood", place: "hagwood", hp: 78, atk: 11, def: 3, rank: 2, dom: 15, power: 23, reward: 36, renown: 6, raised: "the Mire Bull",
    tells: { attack: "The bull hooks with its horns.", heavy: "The bull lowers its head and churns the mud, about to charge.", guard: "The bull stands deep in the mire, horns forward." } },
  eelmother: { name: "the Eelmother of the Eelstones", place: "eelstones", hp: 180, atk: 21, def: 4, rank: 4, dom: 78, power: 115, reward: 125, renown: 20, deceit: 0.25, raised: "the Eelmother",
    tells: { attack: "Something long whips out of the water at you.", heavy: "The water around the stones starts to boil.", guard: "The Eelmother coils around the stones, slick and armoured." } }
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
    simple: 1, needs: "Spearmen at least half your army." },
  hammer: { name: "Hammer and anvil", inspo: "Alexander at Gaugamela", desc: "Spearmen pin the enemy, heavy cavalry hits the flank. Beats lines and shield walls on open ground; useless in a pass.",
    needs: "Drilled spearmen and drilled cavalry (a tenth of the army or more). Not in forest, marsh or a pass." },
  feigned: { name: "Feigned retreat", inspo: "Normans at Hastings, Mongol armies", desc: "Fake a rout to pull the enemy out of formation, then turn. Breaks shield walls. Risk: green troops may really run.",
    needs: "Drilled cavalry (about a sixth of the army or more). Not in a marsh." },
  pass: { name: "Hold the pass", inspo: "Thermopylae", desc: "Fight in a narrow place so their numbers can't all reach you.",
    needs: "Defending a mountain pass or river ford, with drilled spearmen." },
  envelop: { name: "Double envelopment", inspo: "Hannibal at Cannae", desc: "Your centre gives ground on purpose while the wings close around them. Crushes lines and shield walls. Risk: a green centre breaks for real.",
    needs: "Drilled spearmen and drilled cavalry (a tenth of the army or more). Open ground." },
  rotation: { name: "Three-line rotation", inspo: "the Roman legions", desc: "Fresh lines take turns at the front. Strongest when the fight drags on; weak to fast flanking horse.",
    needs: "Drilled spearmen, three fifths of the army or more." },
  longbow: { name: "Stakes and longbows", inspo: "Agincourt", desc: "Archers behind sharpened stakes. Cavalry charges die on them. Useless if you're the one attacking.",
    needs: "Defending, with drilled archers a quarter of the army or more." }
};
// How well tactic A does against tactic B (multiplier on A's strength).
C.MATCHUP = {
  line: { line: 1, shieldwall: 0.9, hammer: 0.82, feigned: 0.92, pass: 0.85, envelop: 0.85, rotation: 0.88, longbow: 0.9 },
  shieldwall: { line: 1.12, shieldwall: 1, hammer: 0.88, feigned: 0.75, pass: 0.92, envelop: 0.86, rotation: 0.9, longbow: 0.88 },
  hammer: { line: 1.22, shieldwall: 1.15, hammer: 1, feigned: 0.92, pass: 0.7, envelop: 0.95, rotation: 1.12, longbow: 0.78 },
  feigned: { line: 1.06, shieldwall: 1.22, hammer: 1.04, feigned: 1, pass: 0.85, envelop: 1, rotation: 1.1, longbow: 0.8 },
  pass: { line: 1.08, shieldwall: 1.04, hammer: 1.25, feigned: 1.02, pass: 1, envelop: 1.18, rotation: 0.95, longbow: 1 },
  envelop: { line: 1.2, shieldwall: 1.18, hammer: 1.05, feigned: 1, pass: 0.78, envelop: 1, rotation: 0.88, longbow: 0.95 },
  rotation: { line: 1.12, shieldwall: 1.12, hammer: 0.9, feigned: 0.92, pass: 1.04, envelop: 1.12, rotation: 1, longbow: 0.95 },
  longbow: { line: 1.12, shieldwall: 1.1, hammer: 1.28, feigned: 1.25, pass: 1, envelop: 1.05, rotation: 1.05, longbow: 1 }
};

C.BOOKS = {
  vegetius: { name: "Vegetius, On Military Matters", tactic: "shieldwall", price: 40, blurb: "The Roman manual of drill and close order." },
  arrian: { name: "Arrian, The Campaigns of Alexander", tactic: "hammer", price: 120, blurb: "How Alexander broke the Persian line at Gaugamela." },
  poitiers: { name: "William of Poitiers, The Deeds of Duke William", tactic: "feigned", price: 110, blurb: "Hastings, and the flight that wasn't." },
  herodotus: { name: "Herodotus, The Histories", tactic: "pass", price: 90, blurb: "Three hundred at Thermopylae." },
  polybius: { name: "Polybius, The Histories", tactic: "envelop", price: 160, blurb: "Cannae: how Hannibal surrounded a Roman army twice his size." },
  livy: { name: "Livy, The History of Rome", tactic: "rotation", price: 110, blurb: "The legion's lines, and why they never tired." },
  gesta: { name: "The Deeds of Henry the Fifth", tactic: "longbow", price: 100, blurb: "Agincourt, mud, stakes and arrows." }
};

C.NAMES = {
  m: ["Aldric", "Bren", "Cedric", "Dunstan", "Edric", "Fenwick", "Garran", "Godric", "Harlan", "Jory", "Merrick", "Niall", "Osric", "Piers", "Rowan", "Stellan", "Tobin", "Ulric", "Wendel", "Yorick", "Emrys", "Hal", "Bastian", "Oswin", "Rook", "Tomas", "Wat", "Corin", "Davin", "Leof",
    "Anselm", "Berold", "Caspar", "Everard", "Gervase", "Hamon", "Ingram", "Jasper", "Kenric", "Lambert", "Matthias", "Odo", "Percival", "Quentin", "Ranulf", "Thurstan", "Warin", "Baldric", "Conrad", "Eustace", "Fulk", "Hugh", "Ivo", "Brannoc", "Lucan", "Reynard", "Roderic", "Crispin", "Denholm", "Sewell"],
  f: ["Mara", "Lyra", "Cerys", "Edda", "Gwen", "Hild", "Isolde", "Joan", "Kestra", "Linnet", "Maud", "Nessa", "Odette", "Petra", "Rhosyn", "Sabine", "Tamsin", "Una", "Wren", "Elspeth", "Aveline", "Brisa", "Ilse", "Rowena", "Agnes",
    "Adela", "Beatrix", "Clemence", "Dervla", "Emmeline", "Gisela", "Helewise", "Ida", "Juliana", "Liesel", "Matilde", "Nesta", "Orla", "Philippa", "Rosamund", "Sibyl", "Thea", "Yolande", "Alys", "Avice"],
  by: ["the Red", "Half-Hand", "the Grey", "Longshanks", "of Redford", "the Quiet", "Ironjaw", "the Younger", "of Ashby", "the Tall", "Blackthorn", "Two-Knives", "the Lame", "Stoneheart", "of Millbrook", "the Bold", "Greycloak", "Hawkeye", "the Patient", "Ashford", "the Bastard", "Thornwood", "the Elder", "of Hollin", "Brightspear", "the Hound", "Wolfsbane", "of Oakhurst", "Fairhand", "the Black", "Oakheart", "the Wanderer", "of Brindle", "Mournwood", "the Fair"],
  adj: ["Grey", "Iron", "Red", "Black", "Ashen", "Broken", "Pale", "Wild", "Silent", "Dusk", "Bitter", "Thorn", "Winter", "Gallows", "Raven"],
  noun: ["Lances", "Blades", "Company", "Hounds", "Shields", "Wolves", "Crows", "Banners", "Spears", "Brothers", "Riders", "Cloaks"],
  enemyLord: ["Lord Harlan Thorne", "Lady Maud Kessler", "Lord Osric Bale", "Lord Piers Dunmere", "Lady Edda Rook"],
  landless: ["a landless lord and his sons", "a lord who sold his keep and kept his men", "two knights who both say they're a lord", "a lord nobody has sworn to", "the men of a lord who's dead"],
  bandit: ["Black Jory", "Saltbeard", "the Fen Widow", "Crowfoot", "Ulric Knifehand", "Mad Hal", "Red Annet", "the Gallows Boy", "Old Scab", "Wenna Ratcatcher", "the Hollow Man", "Grim Tobin", "Lame Osk", "the Mire Sisters", "Cutpurse Dunn", "Bonny Kate", "the Charcoal Burner", "Tom o' the Ditch", "Ragged Wyll", "Morrow Blacktooth"],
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
  bird: { name: "Raven", d: "M24 52 C36 40 48 46 52 52 L70 40 L64 52 L80 50 L66 58 C64 70 54 76 44 76 L48 86 L42 86 L40 76 C34 74 30 70 30 64 L22 62Z" },
  // v1.3.2 (Renzio): more beasts for banners, real and fabled
  wolf: { name: "Wolf", d: "M20 64 L38 54 L45 45 L50 27 L58 40 L66 27 L70 45 L77 60 L77 88 L62 82 L50 77 L36 74 L22 70Z M53 52 A2.6 2.6 0 1 0 53.1 52Z", rule: "evenodd" },
  bear: { name: "Bear", d: "M34 28 A9 9 0 1 0 34.1 28Z M66 28 A9 9 0 1 0 66.1 28Z M50 34 C66 34 76 46 76 60 C76 76 64 86 50 86 C36 86 24 76 24 60 C24 46 34 34 50 34Z M41 52 A3 3 0 1 0 41.1 52Z M59 52 A3 3 0 1 0 59.1 52Z M50 62 C56 62 58 66 54 70 L50 72 L46 70 C42 66 44 62 50 62Z", rule: "evenodd" },
  stag: { name: "Stag", d: "M43 50 L57 50 L59 60 L54 86 L46 86 L41 60Z M41 52 L30 50 L34 56 L42 58Z M59 52 L70 50 L66 56 L58 58Z M45 50 L33 32 L36 30 L48 48Z M38 41 L27 40 L27 37 L39 38Z M35 34 L31 23 L34 22 L38 33Z M55 50 L67 32 L64 30 L52 48Z M62 41 L73 40 L73 37 L61 38Z M65 34 L69 23 L66 22 L62 33Z" },
  horse: { name: "Horse", d: "M58 26 L62 33 C70 36 76 46 76 60 L76 88 L42 88 L46 74 L54 68 L48 64 L34 68 C28 68 25 62 28 57 L44 42 L52 36Z M60 46 A2.4 2.4 0 1 0 60.1 46Z", rule: "evenodd" },
  lion: { name: "Lion", d: "M50 24 L56 32 L66 28 L66 38 L76 40 L72 49 L80 56 L72 63 L76 72 L66 74 L66 84 L56 80 L50 88 L44 80 L34 84 L34 74 L24 72 L28 63 L20 56 L28 49 L24 40 L34 38 L34 28 L44 32Z M50 38 C61 38 66 46 66 57 C66 68 59 76 50 76 C41 76 34 68 34 57 C34 46 39 38 50 38Z M43 52 A3 3 0 1 0 43.1 52Z M57 52 A3 3 0 1 0 57.1 52Z M46 61 L54 61 L50 66Z M44 70 L56 70 L56 72 L44 72Z", rule: "evenodd" },
  eagle: { name: "Eagle", d: "M50 30 A6 6 0 1 1 49.9 30Z M56 34 L62 36 L56 38Z M45 42 L55 42 L58 68 L50 80 L42 68Z M45 48 L20 30 L25 42 L18 44 L27 52 L21 57 L33 61 L44 62Z M55 48 L80 30 L75 42 L82 44 L73 52 L79 57 L67 61 L56 62Z M42 76 L58 76 L62 90 L38 90Z" },
  bull: { name: "Bull", d: "M37 42 C25 42 18 34 19 24 C25 32 31 35 40 36Z M63 42 C75 42 82 34 81 24 C75 32 69 35 60 36Z M37 38 L63 38 L66 58 L60 84 L40 84 L34 58Z M31 46 L37 44 L37 50Z M69 46 L63 44 L63 50Z M44 74 A2.6 2.6 0 1 0 44.1 74Z M56 74 A2.6 2.6 0 1 0 56.1 74Z M43 54 A2.6 2.6 0 1 0 43.1 54Z M57 54 A2.6 2.6 0 1 0 57.1 54Z", rule: "evenodd" },
  owl: { name: "Owl", d: "M32 32 L41 42 L59 42 L68 32 L68 74 C68 84 59 90 50 90 C41 90 32 84 32 74Z M42 50 A7 7 0 1 0 42.1 50Z M58 50 A7 7 0 1 0 58.1 50Z M42 54 A3 3 0 1 0 42.1 54Z M58 54 A3 3 0 1 0 58.1 54Z", rule: "evenodd" },
  serpent: { name: "Serpent", d: "M60 24 C70 24 74 32 68 38 L60 36Z", s: "M64 32 C44 32 34 44 48 54 C62 64 66 74 52 82 C44 86 36 84 32 78", sw: 8 },
  dragon: { name: "Dragon", d: "M16 52 L40 46 L48 36 L62 20 L58 36 L76 22 L66 40 L72 44 L82 40 L74 52 L84 56 L74 62 L82 70 L72 72 L78 88 L58 88 L56 74 L44 68 L34 70 L20 76 L30 66 L40 62 L22 60Z M53 47 A2.6 2.6 0 1 0 53.1 47Z M22 60 L26 56 L28 60Z M30 66 L32 62 L35 65Z", rule: "evenodd" },
  wyvern: { name: "Wyvern", d: "M50 44 C56 44 60 50 58 58 L62 74 C66 82 72 84 78 80 C74 88 64 90 58 84 L52 74 L48 74 L44 86 L40 86 L44 72 C40 66 40 56 42 50Z M44 46 L36 38 L34 30 L42 34Z M47 50 L20 26 L22 40 L18 42 L24 50 L20 54 L30 58 L44 60Z M56 50 L82 26 L80 40 L84 42 L78 50 L82 54 L72 58 L58 60Z" },
  kraken: { name: "Kraken", d: "M32 56 C32 34 42 26 50 26 C58 26 68 34 68 56Z M43 46 A3.5 3.5 0 1 0 43.1 46Z M57 46 A3.5 3.5 0 1 0 57.1 46Z", rule: "evenodd", s: "M36 56 C32 68 22 66 24 78 M44 57 C42 70 38 78 42 88 M56 57 C58 70 62 78 58 88 M64 56 C68 68 78 66 76 78", sw: 5 },
  unicorn: { name: "Unicorn", d: "M58 26 L62 33 C70 36 76 46 76 60 L76 88 L42 88 L46 74 L54 68 L48 64 L34 68 C28 68 25 62 28 57 L44 42 L52 36Z M60 46 A2.4 2.4 0 1 0 60.1 46Z M50 38 L40 16 L54 36Z", rule: "evenodd" },
  phoenix: { name: "Phoenix", d: "M50 30 A5 5 0 1 1 49.9 30Z M54 33 L59 35 L54 37Z M50 40 C55 40 57 48 54 56 L60 82 L54 76 L50 90 L46 76 L40 82 L46 56 C43 48 45 40 50 40Z M46 52 C32 50 22 38 24 22 C30 32 36 36 40 34 C38 40 42 46 48 48Z M54 52 C68 50 78 38 76 22 C70 32 64 36 60 34 C62 40 58 46 52 48Z" },
  boar: { name: "Boar", d: "M16 62 L22 55 L34 51 L40 44 L44 46 L46 37 L50 41 L54 33 L58 40 L62 33 L65 41 L72 43 L80 51 L83 65 L79 70 L79 84 L72 84 L70 72 L52 72 L50 84 L43 84 L41 70 L30 68 L22 70 L16 68Z M33 57 A2.4 2.4 0 1 0 33.1 57Z M22 66 L19 58 L25 63Z", rule: "evenodd" }
};
C.HOUSE_NAMES = ["Ashborne", "Greymark", "Holloway", "Ravenmoor", "Kessridge", "Blackwater", "Thornvale", "Dunmarrow", "Coldharbour", "Wyrmwood"];
C.WORDS_SUGGEST = ["The dead remember.", "We rise.", "Ours is the dusk.", "Iron and ash.", "Nothing is buried.", "We hold.", "By blood, by bone.", "First in, last out."];

/* ================= v0.2a: the realm ================= */
C.KINGDOM = { name: "Thalmere", long: "the Kingdom of Thalmere" };

// Great houses. Strength comes from the holdings sworn to them (see C.HOLDINGS); q is troop quality.
C.HOUSES = {
  talbrook: { name: "Talbrook", prov: "river", seat: "brightwater", head: "Lady Isolde Talbrook", words: "The river remembers.", color: "#3f6f95", q: 1,
    banner: { field: "fess", c1: "azure", c2: "argent", charge: "tower", c3: "or" }, desc: "River lords at the crossroads of every war. They held the Kessmoor March once, and want it back." },
  garrow: { name: "Garrow", prov: "winter", seat: "greyhelm", head: "Lord Ulric Garrow", words: "Winter takes the weak.", color: "#7f93a6", q: 1.15,
    banner: { field: "plain", c1: "argent", c2: "sable", charge: "mountain", c3: "sable" }, desc: "The one great house of the north, from the Teeth to the Kess. Fewer men, tougher ones." },
  caddoc: { name: "Caddoc", prov: "crown", seat: "kingsreach", head: "King Osmund Caddoc", words: "By right and by blood.", color: "#8e2a3c", q: 1.05, crown: 1,
    banner: { field: "plain", c1: "purpure", c2: "or", charge: "crown", c3: "or" }, desc: "The royal house. The king coughs blood, and every house is counting." },
  orrin: { name: "Orrin", prov: "spine", seat: "skyreach", head: "Lord Dain Orrin", words: "None pass.", color: "#8a7556", q: 1.1,
    banner: { field: "chevron", c1: "bone", c2: "sable", charge: "bird", c3: "sable" }, desc: "Mountain lords behind the Needle, a pass no army has taken." },
  vael: { name: "Vael", prov: "dusk", seat: "mournhall", head: "Lady Sabine Vael", words: "We dream deeper.", color: "#5f4c82", q: 1,
    banner: { field: "bordure", c1: "purpure", c2: "bone", charge: "eye", c3: "bone" }, desc: "An old house of the marshes. People say there is something in their blood." },
  aurel: { name: "Aurel", prov: "sun", seat: "highsummer", head: "Lord Cassian Aurel", words: "Golden is the harvest.", color: "#c59a32", q: 0.95,
    banner: { field: "plain", c1: "or", c2: "gules", charge: "sun", c3: "gules" }, desc: "The richest house in Thalmere. It can field a hundred thousand men, if it bothers." },
  skarde: { name: "Skarde", prov: "salt", seat: "gullrock", head: "Lord Orm Skarde", words: "The sea decides.", color: "#2f7a72", q: 1.05,
    banner: { field: "saltire", c1: "sable", c2: "azure", charge: "crescent", c3: "argent" }, desc: "Island raiders. Their longships know every beach in the realm." }
};

// Provinces: map shape (viewBox 360x440), seat, neighbours. The Wilds beyond the Teeth are not a province.
C.PROVINCES = {
  kess: { name: "the Kessmoor March", short: "Kessmoor", house: "garrow", seat: "highgate", adj: ["winter", "river"], lab: [92, 84],
    pts: "40,70 150,62 165,110 150,165 95,175 45,150 30,110" },
  winter: { name: "the Wintermarch", short: "Wintermarch", house: "garrow", seat: "greyhelm", adj: ["kess", "river", "crown", "spine"], lab: [252, 74],
    pts: "150,62 300,55 335,80 330,140 250,150 190,160 165,110" },
  river: { name: "the Riverholds", short: "Riverholds", house: "talbrook", seat: "brightwater", adj: ["kess", "winter", "crown", "dusk", "salt"], lab: [118, 182],
    pts: "45,150 95,175 150,165 190,160 200,230 160,270 90,265 50,225" },
  crown: { name: "the Crownlands", short: "Crownlands", house: "caddoc", seat: "kingsreach", adj: ["winter", "river", "spine", "sun"], lab: [232, 168],
    pts: "190,160 250,150 275,200 265,270 215,285 160,270 200,230" },
  spine: { name: "the Greyspine", short: "Greyspine", house: "orrin", seat: "skyreach", adj: ["winter", "crown", "sun"], lab: [306, 152],
    pts: "250,150 330,140 340,220 325,300 265,270 275,200" },
  dusk: { name: "Duskmere", short: "Duskmere", house: "vael", seat: "mournhall", adj: ["river", "sun", "salt"], lab: [104, 330],
    pts: "50,225 90,265 160,270 150,330 100,360 55,320 40,270" },
  sun: { name: "the Sunvale", short: "Sunvale", house: "aurel", seat: "highsummer", adj: ["crown", "spine", "dusk", "salt"], lab: [222, 300],
    pts: "160,270 215,285 265,270 325,300 310,380 240,430 160,420 100,360 150,330" },
  salt: { name: "the Saltreach", short: "Saltreach", house: "skarde", seat: "gullrock", adj: ["river", "dusk", "sun"], lab: [76, 388],
    pts: "18,196 40,192 42,216 22,222|8,250 30,240 35,275 15,290|6,300 26,297 30,320 10,324|18,332 45,335 50,370 25,378|60,398 92,392 98,422 66,428" }
};
C.WILDS = { name: "the Wilds beyond the Teeth", pts: "40,70 20,45 55,12 200,6 335,12 352,45 335,80 300,55 150,62" };
C.RIVER = "M105,64 C122,92 140,112 140,128 C140,150 152,172 142,200 C132,226 96,232 48,230";

// Holdings. kind: castle, keep, town, city. walls 1-3. levy = the men it can field. lord: fixed name, or generated.
C.HOLDINGS = {
  highgate: { name: "Highgate", prov: "kess", kind: "castle", terrain: "hills", x: 110, y: 95, levy: 1800, walls: 3, gold: 650, lord: "Lord Corwin Vane", minor: "Vane", liege: "garrow",
    banner: { field: "pale", c1: "vert", c2: "sable", charge: "tree", c3: "or" }, traits: ["proud", "able"] },
  harrowgate: { name: "Harrowgate", prov: "kess", kind: "town", terrain: "plains", x: 118, y: 146, levy: 900, walls: 2, gold: 700, lord: "Lord Osric Bale", minor: "Bale", liege: "garrow", banner: { field: "quarterly", c1: "sable", c2: "gules", charge: "hand", c3: "or" }, traits: ["greedy"] },
  redford: { name: "Redford", prov: "kess", kind: "keep", terrain: "ford", x: 143, y: 124, levy: 600, walls: 2, gold: 380, lord: "Lady Edda Rook", minor: "Rook", liege: "garrow", banner: { field: "plain", c1: "gules", c2: "argent", charge: "bird", c3: "argent" }, traits: ["honest", "able"] },
  greywood: { name: "Greywood Lodge", prov: "kess", kind: "keep", terrain: "forest", x: 62, y: 104, levy: 500, walls: 1, gold: 300, lord: "Lord Piers Dunmere", minor: "Dunmere", liege: "garrow", banner: { field: "bordure", c1: "vert", c2: "bone", charge: "owl", c3: "bone" }, traits: ["coward"] },
  ashford: { name: "Ashford", prov: "kess", kind: "keep", terrain: "plains", x: 74, y: 140, levy: 400, walls: 1, gold: 520, food: 60, lord: null, liege: "garrow" },
  greyhelm: { name: "Greyhelm", prov: "winter", kind: "castle", terrain: "hills", x: 250, y: 98, levy: 9000, walls: 3, seat: 1, liege: "garrow" },
  thornwatch: { name: "Thornwatch", prov: "winter", kind: "castle", terrain: "forest", x: 186, y: 122, levy: 5000, walls: 3, lord: "Lord Harlan Thorne", minor: "Thorne", liege: "garrow", banner: { field: "saltire", c1: "bone", c2: "gules", charge: "boar", c3: "sable" }, traits: ["glory", "cruel"] },
  frostford: { name: "Frostford", prov: "winter", kind: "town", terrain: "ford", x: 300, y: 115, levy: 3500, walls: 2, liege: "garrow" },
  coldbarrow: { name: "Coldbarrow", prov: "winter", kind: "keep", terrain: "hills", x: 222, y: 136, levy: 2500, walls: 2, liege: "garrow" },
  brightwater: { name: "Brightwater", prov: "river", kind: "castle", terrain: "ford", x: 130, y: 214, levy: 14000, walls: 3, seat: 1, liege: "talbrook" },
  millbrook: { name: "Millbrook", prov: "river", kind: "town", terrain: "plains", x: 84, y: 200, levy: 6000, walls: 1, liege: "talbrook" },
  kettlecross: { name: "Kettle Cross", prov: "river", kind: "town", terrain: "ford", x: 176, y: 200, levy: 5000, walls: 2, liege: "talbrook" },
  oakhurst: { name: "Oakhurst", prov: "river", kind: "keep", terrain: "forest", x: 102, y: 246, levy: 4000, walls: 2, liege: "talbrook" },
  kingsreach: { name: "Kingsreach", prov: "crown", kind: "city", terrain: "plains", x: 232, y: 226, levy: 22000, walls: 3, seat: 1, liege: "caddoc" },
  brindle: { name: "Brindle", prov: "crown", kind: "town", terrain: "plains", x: 216, y: 184, levy: 4500, walls: 1, liege: "caddoc" },
  hollin: { name: "Hollin", prov: "crown", kind: "keep", terrain: "hills", x: 206, y: 262, levy: 3500, walls: 2, liege: "caddoc" },
  skyreach: { name: "Skyreach", prov: "spine", kind: "castle", terrain: "pass", x: 306, y: 206, levy: 14000, walls: 3, seat: 1, liege: "orrin" },
  needle: { name: "the Needle", prov: "spine", kind: "keep", terrain: "pass", x: 284, y: 172, levy: 4000, walls: 3, liege: "orrin" },
  cragmoor: { name: "Cragmoor", prov: "spine", kind: "keep", terrain: "hills", x: 300, y: 266, levy: 6000, walls: 2, liege: "orrin" },
  mournhall: { name: "Mournhall", prov: "dusk", kind: "castle", terrain: "marsh", x: 96, y: 300, levy: 8000, walls: 3, seat: 1, liege: "vael" },
  reedwick: { name: "Reedwick", prov: "dusk", kind: "town", terrain: "marsh", x: 132, y: 302, levy: 4000, walls: 1, liege: "vael" },
  willowmere: { name: "Willowmere", prov: "dusk", kind: "keep", terrain: "forest", x: 66, y: 276, levy: 3000, walls: 2, liege: "vael" },
  highsummer: { name: "Highsummer", prov: "sun", kind: "castle", terrain: "plains", x: 225, y: 352, levy: 40000, walls: 3, seat: 1, liege: "aurel" },
  goldenfield: { name: "Goldenfield", prov: "sun", kind: "town", terrain: "plains", x: 182, y: 312, levy: 18000, walls: 1, liege: "aurel" },
  starcrest: { name: "Starcrest", prov: "sun", kind: "castle", terrain: "hills", x: 288, y: 330, levy: 6000, walls: 3, lord: "Lord Aldren Halloran", minor: "Halloran", liege: "aurel", q: 1.3,
    banner: { field: "plain", c1: "sable", c2: "argent", charge: "falling", c3: "argent" }, traits: ["honest", "able"] },
  vinehold: { name: "Vinehold", prov: "sun", kind: "keep", terrain: "plains", x: 160, y: 376, levy: 14000, walls: 2, liege: "aurel" },
  sunport: { name: "Sunport", prov: "sun", kind: "town", terrain: "coast", x: 246, y: 404, levy: 16000, walls: 2, liege: "aurel" },
  gullrock: { name: "Gullrock", prov: "salt", kind: "castle", terrain: "coast", x: 31, y: 355, levy: 8000, walls: 3, seat: 1, liege: "skarde" },
  saltkeep: { name: "Saltkeep", prov: "salt", kind: "keep", terrain: "coast", x: 21, y: 266, levy: 4000, walls: 2, liege: "skarde" },
  wreckers: { name: "Wrecker's Hold", prov: "salt", kind: "keep", terrain: "coast", x: 80, y: 411, levy: 3000, walls: 2, liege: "skarde" },
  // v0.7.7: ten more sworn lords, so every province has at least four
  rimehold: { name: "Rimehold", prov: "winter", kind: "keep", terrain: "hills", x: 198, y: 90, levy: 2000, walls: 2, minor: "Frane", liege: "garrow", banner: { field: "bordure", c1: "azure", c2: "argent", charge: "bear", c3: "argent" } },
  sallowford: { name: "Sallowford", prov: "river", kind: "town", terrain: "ford", x: 152, y: 244, levy: 3000, walls: 1, minor: "Pell", liege: "talbrook", banner: { field: "bend", c1: "azure", c2: "argent", charge: "none", c3: "argent" } },
  wexley: { name: "Wexley", prov: "crown", kind: "town", terrain: "plains", x: 254, y: 196, levy: 2500, walls: 1, minor: "Ancel", liege: "caddoc", banner: { field: "quarterly", c1: "argent", c2: "gules", charge: "none", c3: "gules" } },
  crowmere: { name: "Crowmere", prov: "crown", kind: "keep", terrain: "forest", x: 238, y: 262, levy: 2000, walls: 2, minor: "Hollis", liege: "caddoc", banner: { field: "bordure", c1: "argent", c2: "vert", charge: "stag", c3: "gules" } },
  hawkcliff: { name: "Hawkcliff", prov: "spine", kind: "keep", terrain: "hills", x: 322, y: 184, levy: 2000, walls: 3, minor: "Crane", liege: "orrin", banner: { field: "plain", c1: "argent", c2: "azure", charge: "eagle", c3: "azure" } },
  stonewatch: { cut: 1, name: "Stonewatch", prov: "spine", kind: "keep", terrain: "hills", x: 318, y: 236, levy: 1500, walls: 2, minor: "Bracken", liege: "orrin", banner: { field: "bend", c1: "vert", c2: "or", charge: "none", c3: "or" } },
  fenwatch: { cut: 1, name: "Fenwatch", prov: "dusk", kind: "keep", terrain: "marsh", x: 66, y: 310, levy: 1500, walls: 2, minor: "Sedge", liege: "vael", banner: { field: "plain", c1: "bone", c2: "vert", charge: "serpent", c3: "vert" } },
  blackpool: { name: "Blackpool", prov: "dusk", kind: "town", terrain: "marsh", x: 120, y: 280, levy: 2000, walls: 1, minor: "Teague", liege: "vael", banner: { field: "fess", c1: "purpure", c2: "sable", charge: "wolf", c3: "argent" } },
  kelpstone: { cut: 1, name: "Kelpstone", prov: "salt", kind: "keep", terrain: "coast", x: 30, y: 206, levy: 1500, walls: 2, minor: "Drace", liege: "skarde", banner: { field: "pale", c1: "azure", c2: "sable", charge: "kraken", c3: "argent" } },
  tidewall: { cut: 1, name: "Tidewall", prov: "salt", kind: "keep", terrain: "coast", x: 18, y: 310, levy: 1200, walls: 2, minor: "Merrick", liege: "skarde", banner: { field: "pale", c1: "gules", c2: "azure", charge: "wyvern", c3: "or" } },
  // v1.1.1 (Renzio): uneven provinces, rich ones crowded and poor ones thin (Sunvale 7 .. the Saltreach 3, 40 in all).
  // The four above marked cut: 1 stay only for older saves that hold them.
  fellbrook: { name: "Fellbrook", prov: "winter", kind: "keep", terrain: "hills", x: 270, y: 132, levy: 450, walls: 1, minor: "Fell", liege: "garrow", banner: { field: "chevron", c1: "vert", c2: "argent", charge: "none", c3: "argent" }, grant: 1 },
  dustford: { name: "Dustford", prov: "sun", kind: "keep", terrain: "plains", x: 232, y: 305, levy: 450, walls: 1, minor: "Dunn", liege: "aurel", banner: { field: "bordure", c1: "or", c2: "vert", charge: "horse", c3: "sable" }, grant: 1 },
  mirewatch: { name: "Mirewatch", prov: "dusk", kind: "keep", terrain: "marsh", x: 88, y: 338, levy: 450, walls: 1, minor: "Mire", liege: "vael", banner: { field: "chevron", c1: "sable", c2: "vert", charge: "dragon", c3: "or" }, grant: 1 },
  amberfold: { name: "Amberfold", prov: "sun", kind: "town", terrain: "plains", x: 196, y: 402, levy: 5000, walls: 1, minor: "Varn", liege: "aurel", banner: { field: "plain", c1: "vert", c2: "or", charge: "bull", c3: "or" } },
  gildwater: { name: "Gildwater", prov: "sun", kind: "keep", terrain: "ford", x: 272, y: 376, levy: 3500, walls: 2, minor: "Ossery", liege: "aurel", banner: { field: "bordure", c1: "gules", c2: "or", charge: "lion", c3: "or" } },
  tollbridge: { name: "Tollbridge", prov: "crown", kind: "town", terrain: "ford", x: 206, y: 212, levy: 2500, walls: 1, minor: "Wace", liege: "caddoc", banner: { field: "fess", c1: "gules", c2: "or", charge: "key", c3: "sable" } },
  // v1.1.2 (Renzio): the Vorns, a family of huge men sworn to House Orrin. An addition: Greyspine has 5 now (41 in all)
  gravenrock: { name: "Gravenrock", prov: "spine", kind: "keep", terrain: "hills", x: 290, y: 238, levy: 2500, walls: 3, minor: "Vorn", liege: "orrin", banner: { field: "bend", c1: "argent", c2: "gules", charge: "sword", c3: "sable" }, traits: ["glory", "cruel"] },
  fernholt: { name: "Fernholt", prov: "river", kind: "keep", terrain: "forest", x: 70, y: 230, levy: 2500, walls: 2, minor: "Cole", liege: "talbrook", banner: { field: "bordure", c1: "sable", c2: "gules", charge: "flame", c3: "or" } }
};
C.MINOR_SURNAMES = ["Ashcombe", "Brask", "Corran", "Dalby", "Elmsworth", "Fenn", "Gorse", "Ivers", "Jessup", "Kell", "Lowe", "Norcott", "Orme", "Penrose", "Quill", "Rendell", "Stroud", "Tavish", "Ullock", "Varley", "Wick", "Yarrow", "Hale", "Morrow"];
C.KIND_NAMES = { castle: "Castle", keep: "Keep", town: "Walled town", city: "City" };

// Lords sworn to a house (bannermen): traits shape how they answer and how they behave on campaign.
C.LORD_TRAITS = {
  loyal: { name: "Loyal", desc: "Answers every summons." },
  proud: { name: "Proud", desc: "Resents being given a minder." },
  greedy: { name: "Greedy", desc: "Keeps loot when no one is watching." },
  glory: { name: "Glory-hound", desc: "Fights at any odds." },
  coward: { name: "Cautious", desc: "Holds back when it gets bloody." },
  cruel: { name: "Cruel", desc: "Burns villages in your name." },
  ambitious: { name: "Ambitious", desc: "Wants more land." },
  honest: { name: "Honest", desc: "Sends true reports." },
  able: { name: "Able", desc: "A good commander." }
};

// Captains of your companies.
C.CAPTAIN_TRAITS = {
  steady: { name: "Steady", desc: "The company holds its nerve." },
  bold: { name: "Bold", desc: "Leads from the front: a stronger company, and more risk." },
  cautious: { name: "Cautious", desc: "Keeps the men alive: fewer losses." },
  drillmaster: { name: "Drillmaster", desc: "Drilling the company costs half." },
  scout: { name: "Scout", desc: "Better scouting before a battle." },
  loyal: { name: "Loyal", desc: "The bond with you grows faster." },
  butcher: { name: "Butcher", desc: "Ruthless in a rout: more enemy dead, more infamy." },
  veteran: { name: "Old soldier", desc: "Seen it all: +1 command." },
  proud: { name: "Proud", desc: "Bristles when passed over." },
  greedy: { name: "Greedy", desc: "Skims from the pay chest. As a castellan, can be bought.", hidden: 1 }
};
C.BOND_TIERS = [{ at: 0, name: "Stranger" }, { at: 30, name: "Trusted" }, { at: 60, name: "Friend" }, { at: 85, name: "Sworn brother" }];

// Lordship: seasons a besieged holding can hold out by walls; storm penalty by walls.
C.WALLS = [{ name: "None", hold: 1, storm: 1 }, { name: "Palisade", hold: 2, storm: 1.35 }, { name: "Stone walls", hold: 3, storm: 1.75 }, { name: "Great walls", hold: 4, storm: 2.2 }];
C.TROUBLES = {
  bandits: { name: "Bandits", text: "Outlaws are robbing the roads near {h}.", enemy: "bandits", size: [0.25, 0.5], cut: 0.25 },
  raiders: { name: "Raiders", text: "Raiders are burning farms around {h}.", enemy: "raiders", size: [0.35, 0.7], cut: 0.35 },
  rebel: { name: "A rebel lord", text: ["{l} has stopped paying {his} dues and calls up {his} men at {h}.", "The gates of {h} are shut. {l} calls up {his} men, and says that they'll open for whoever comes after you.", "{l} has sent your charter back in two pieces, and calls up {his} men at {h}.", "Your tax man is home from {h} without his horse. {l} calls up {his} men."], enemy: "host", size: [0.8, 1], cut: 0.5 }
};
C.ORDERS = {
  crush: { name: "Crush them", desc: "Attack whatever the odds." },
  careful: { name: "Avoid risks", desc: "Only fight with the odds in your favour." },
  talk: { name: "Talk first", desc: "Try terms before steel. Works on rebels." }
};

/* ================= v0.2b: land, law, the crown ================= */
C.RESOURCES = {
  grain: { name: "Grain fields", gold: 1, food: 1.4 }, market: { name: "Market", gold: 1.35, food: 0.8 }, tolls: { name: "River tolls", gold: 1.25, food: 0.9 },
  timber: { name: "Timber", gold: 1.1, food: 0.9, note: "Buildings here cost less." }, iron: { name: "Iron mines", gold: 1.15, food: 0.8, note: "Re-equipping companies costs less." },
  silver: { name: "Silver mines", gold: 1.5, food: 0.7 }, wine: { name: "Vineyards", gold: 1.3, food: 1 }, fish: { name: "Fisheries", gold: 1.05, food: 1.35 },
  salt: { name: "Salt pans", gold: 1.2, food: 1.1 }, sheep: { name: "Wool and sheep", gold: 1.15, food: 1.1 }
};
C.HOLDING_RES = { highgate: "sheep", harrowgate: "market", redford: "tolls", greywood: "timber", ashford: "grain", greyhelm: "iron", thornwatch: "timber", frostford: "tolls", coldbarrow: "iron",
  brightwater: "tolls", millbrook: "grain", kettlecross: "market", oakhurst: "timber", kingsreach: "market", brindle: "grain", hollin: "wine", skyreach: "silver", needle: "tolls", cragmoor: "silver",
  mournhall: "fish", reedwick: "fish", willowmere: "timber", highsummer: "wine", goldenfield: "grain", starcrest: "iron", vinehold: "wine", sunport: "fish", gullrock: "fish", saltkeep: "salt", wreckers: "fish",
  rimehold: "sheep", sallowford: "market", wexley: "grain", crowmere: "timber", hawkcliff: "silver", stonewatch: "sheep", fenwatch: "fish", blackpool: "market", kelpstone: "salt", tidewall: "fish",
  amberfold: "grain", gildwater: "wine", fellbrook: "sheep", dustford: "grain", mirewatch: "fish", tollbridge: "tolls", fernholt: "timber", gravenrock: "iron" };
C.HARVESTS = [{ name: "Blighted", m: 0.55, w: 1 }, { name: "Poor", m: 0.8, w: 2 }, { name: "Fair", m: 1, w: 4 }, { name: "Good", m: 1.2, w: 2.5 }, { name: "Bumper", m: 1.4, w: 0.8 }];
C.BUILDINGS = {
  walls: { name: "Raise the walls", desc: "One step stronger walls: sieges last longer and storming costs more.", cost: 450, seasons: 3, upkeep: 8, repeat: 1 },
  granary: { name: "Granary", desc: "+30% food, and a besieged holding holds a season longer.", cost: 250, seasons: 2, upkeep: 4 },
  market: { name: "Market hall", desc: "+20% rents.", cost: 350, seasons: 2, upkeep: 5 },
  mine: { name: "Deep mine", desc: "+40% rents. Needs iron or silver.", cost: 550, seasons: 3, upkeep: 8, needs: ["iron", "silver"] },
  barracks: { name: "Barracks", desc: "+20% levies, and more men for hire.", cost: 300, seasons: 2, upkeep: 8 },
  road: { name: "Roads", desc: "Supplies move faster: hauling for a siege costs a third less food.", cost: 220, seasons: 2, upkeep: 3 },
  library: { name: "Library", desc: "War books are studied in one season; +1 lore a year for your companion's research.", cost: 400, seasons: 3, upkeep: 6 },
  crypt: { name: "Hidden crypt", desc: "Your dead have a place under your walls: +10% dominion, and suspicion fades a little faster. If it's ever found...", cost: 250, seasons: 2, upkeep: 0, hidden: 1 }
};
C.BUILD_SLOTS = { keep: 2, castle: 3, town: 3, city: 4 };
C.LAWS = {
  tax: { name: "Taxes", opts: { low: { name: "Low", gold: 0.8, op: 6, desc: "Lords and villages love you. Less gold." }, normal: { name: "Normal", gold: 1, op: 0, desc: "What people expect." },
    high: { name: "High", gold: 1.25, op: -6, desc: "More gold, grumbling lords, more outlaws." }, crushing: { name: "Crushing", gold: 1.5, op: -15, desc: "Rich now. Rebels soon." } } },
  levy: { name: "Levies", opts: { light: { name: "Light", levy: 0.8, food: 1.1, desc: "Fewer men, fuller barns." }, normal: { name: "Normal", levy: 1, food: 1, desc: "" },
    heavy: { name: "Heavy", levy: 1.3, food: 0.85, op: -4, desc: "More men when you call. Fields go short." } } },
  justice: { name: "Justice", opts: { merciful: { name: "Merciful", op: 3, outlaw: 1.3, desc: "Lords like it; outlaws like it more." }, fair: { name: "Fair", op: 0, outlaw: 1, desc: "" },
    harsh: { name: "Harsh", op: -4, outlaw: 0.6, infamy: 1, desc: "Gallows on every road. Fewer outlaws, more infamy." } } },
  witch: { name: "Witch trials", opts: { allowed: { name: "Allowed", desc: "The Church is pleased. Its hunters roam freely." }, banned: { name: "Banned", susp: 0.8, church: -25, desc: "Suspicion builds slower. The Church notices." } } }
};
C.CHURCH = { name: "the Church", head: "Hierarch Anselm", seat: "Kingsreach" };
// Legendary blades of starfall iron. at: the holding whose lord carries it, or "lost".
C.BLADES = {
  embertide: { name: "Embertide", at: "starcrest", desc: "The realm's most famous starfall blade: dark rippled steel with a thread of ember down the middle, and a guard like a fire caught by the wind. It goes only to a Halloran judged worthy.", halloran: 1 },
  // v1.1.1 (Renzio): six in all. Cut blades (cut: 1) are only kept so older saves that hold them still work.
  riverglass: { cut: 1, name: "Riverglass", at: "millbrook", desc: "Clear as water in the light. Once House Talbrook's pride; sold to the lords of Millbrook to pay for a lost war." },
  greyveil: { name: "Greyveil", at: "greyhelm", desc: "A heavy northern blade that never rusts in the snow." },
  crownfire: { name: "Crownfire", at: "kingsreach", desc: "The blade kings of Thalmere are crowned with." },
  highwatch: { name: "Highwatch", at: "needle", desc: "Carried by whoever holds the Needle, the pass no army has taken. House Orrin's sworn lords keep it there, not at Skyreach." },
  mourncall: { name: "Mourncall", at: "lost", desc: "It hums at night. A Vael son carried it into the Deep Halls of Wolfgap and never came out; miners say it still hums down there." },
  sunder: { name: "Zenith", at: "highsummer", spear: 1, desc: "A spear of starfall iron, bright as the sun at its height. House Aurel's spearmen follow it." },
  saltgrief: { cut: 1, name: "Saltgrief", at: "wreckers", desc: "Taken from a drowned king, they say. The wreckers who found it never gave it up to House Skarde." },
  redthorn: { cut: 1, name: "Redthorn", at: "thornwatch", desc: "The Thornes' blade, reddish in the grain. Older than House Garrow's claim to the Wintermarch." },
  nameless: { cut: 1, name: "the Nameless Blade", at: "lost", desc: "Lost in the Deep Halls of Wolfgap when the hold drowned." }
};
C.KING = { name: "King Osmund Caddoc", heir: "Prince Aldwin", heirSex: "m" };
// Mana to summon each kind of dead.
C.SUMMON_MANA = { skeleton: 0.2, ghoul: 0.4, deathknight: 3, direwolves: 4, greatbear: 6, troll: 10, wyvern: 18, basilisk: 24 };
C.DK_NAMES = ["Ser Brannoc", "Ser Hollis", "Ser Edwyn", "Dame Ysra", "Ser Garrick", "Ser Taddeus", "Dame Morwenna", "Ser Oswy", "Ser Ulfric", "Ser Cadell"];

/* ================= v0.2a: the night identity ================= */
C.NIGHT_DEEDS = {
  bandits: { name: "Raid a bandit camp", desc: "Fall on outlaws in the dark. Loot, bodies for the Hollow, and grateful villages.", mana: 8, legend: 6, creed: 8, trail: 4 },
  wagon: { name: "Rob a cruel lord's tax wagon", desc: "Take back what a lord squeezed out of his people. Gold, and a lord who wants your head.", mana: 6, legend: 5, creed: 5, trail: 6, target: "lord" },
  haunt: { name: "Haunt a rival", desc: "Visit a lord's halls three nights running. Frightened men fight badly, and some lords run.", mana: 10, legend: 6, creed: -4, trail: 7, target: "lord" },
  official: { name: "Punish a corrupt official", desc: "A reeve who robs the poor wakes up with the dead around his bed. Your lands pay better.", mana: 6, legend: 4, creed: 6, trail: 5 },
  terror: { name: "Terrorise an enemy village", desc: "Leave a village empty by dawn. Your enemy loses men and rents; your legend grows darker.", mana: 8, legend: 8, creed: -10, trail: 6, target: "enemy" },
  supply: { name: "Burn their supplies", desc: "Fire their stores in the night. A besieged holding starves faster.", mana: 8, legend: 4, creed: -2, trail: 5, needs: "siege" },
  camp: { name: "Fall on an army camp", desc: "Your dead strike a sleeping host of a house at war with you. Bloody, and fast.", mana: 14, legend: 9, creed: -6, trail: 8, needs: "war" }
};
C.LEGEND_TIERS = [{ at: 0, name: "Unknown" }, { at: 15, name: "A rumour" }, { at: 35, name: "A tavern tale" }, { at: 60, name: "A legend" }, { at: 85, name: "A myth" }];
C.TRAIL_TIERS = [{ at: 0, name: "Cold" }, { at: 30, name: "Questions" }, { at: 60, name: "Hunted" }, { at: 85, name: "Close to the truth" }];
C.MASK_NAMES = ["the Grey Rider", "the Night Warden", "the Gravelord", "the Lantern Man", "the Hooded Knight", "the Widow's Rider", "the Black Shepherd", "the Thorn"];
// How well your day action covers for a night deed (lower is a better alibi).
C.ALIBI = { idle: 1, hold_court: 0.2, contracts: 0.35, pit: 0.35, drill: 0.45, war: 0.5, siege: 0.5, labour: 0.6, train_sword: 0.6, scheme: 0.6, study: 0.8, delve: 0.9, hunt: 0.9, seek: 1, train_art: 1, rest: 1, cover: 0.3 };
C.ALIBI_NAMES = [[0.2, "iron"], [0.45, "strong"], [0.7, "fair"], [2, "weak"]];

/* Cover your tracks */
C.COVER = {
  rumours: { name: "Plant rumours", desc: "Pay drunks and gossips to point at someone else. Cunning decides it." },
  bribe: { name: "Bribe the right people", desc: "A clerk, a priest, the watch captain. Costs more the worse it is." },
  alibi: { name: "Build an alibi", desc: "Be seen at the right feast, church and court." }
};

if (typeof module !== "undefined" && module.exports) module.exports = C;
root.BLC = C;
})(typeof window !== "undefined" ? window : globalThis);
