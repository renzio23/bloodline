/* v2.7.3 (Renzio, 18 Dec: "background story and details for the unique Unburied, death knights and above, and the beasts,
   like the Pillars have"): the Book of the Dead. Every one of your dead with a name of their own gets a page: who they were,
   how they died, how they came to you, their temper, what they've done in your service, and how it ended.
   Who they were is drawn from their name (never the game's dice), so old saves and seeded games don't shift; when they were
   raised and what they did is kept from now on (old saves: "raised before the Book was kept").
   State: s.hollow.dbook = { pages: [{ k (key), name, kind, rz (date raised) | null, rzYear, ci (chronicle index), deeds: [],
   end: { d, t } | null }] }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { cap } = X;
root.BLDB = 1;

function rng(str) { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pk = (r, L) => L[Math.floor(r() * L.length)];

// ---------- death knights: a life, a death, a temper, a want ----------
const DK_LIFE = [
  "a hedge knight who sold his sword up and down the Kessmoor for thirty years and never once broke a contract",
  "the third son of a minor house, knighted on a battlefield nobody remembers, who held a bridge alone for an afternoon",
  "a sworn shield to a lord whose house is gone now; the house is forgotten, but the oath was kept to the end",
  "a tourney champion in the days of the old kings, famous for never taking a ransom from a beaten man",
  "a marcher knight of the Teeth who spent forty winters watching the passes for things that never came, until they did",
  "a knight of the Church who lost the faith at a siege and kept the sword",
  "a captain of free swords who bought a knighthood with the pay of a whole war and earned it after",
  "the bastard of a great house, knighted to be rid of, who outfought every trueborn brother he had",
  "a king's man in a forgotten civil war, on the losing side, who never asked for pardon"];
const DK_DEATH = [
  "fell holding a ford while the rest ran", "was hanged for a crime his lord committed", "died of a fever in a siege camp, sword across his knees",
  "was cut down in a duel he had no need to fight", "went into the Hollow after a lost child and never came out",
  "fell in the last charge of a battle already lost", "was buried under a castle wall when the sappers fired the mine",
  "died old, in bed, furious about it", "was poisoned at a feast by a host who feared him"];
const DK_TEMPER = [
  "Still salutes any banner that passes, even the enemy's.", "Hums the same marching song, always one verse short.",
  "Speaks only to you, and only when spoken to.", "Counts the dead after every battle, out loud, every one.",
  "Keeps polishing armour that will never rust.", "Stands guard over your door at night without being asked.",
  "Laughs, sometimes, at nothing anyone can see.", "Refuses to fight a man who has dropped his sword.",
  "Asks after a wife eighty years in the ground."];
const DK_WANT = [
  "wants to know if anyone still sings about him", "wants a proper grave, one day, with the right name on it",
  "wants to fight one more champion worth fighting", "wants to see the sea again", "wants nothing, and that's the worrying part",
  "wants the house that wronged him to know who serves you now", "wants to teach your heir to hold a sword properly"];

// ---------- the beasts, as the songs remember them ----------
const BEAST_LIFE = {
  greatbear: "For three generations the shepherds of the Downs left a sheep a season at the old standing stone, and it left them alone.",
  troll: "It held Wolfgap like a toll-keeper, and its price was always one man in ten. Armies went round by the coast rather than pay it.",
  wyvern: "The Ravencrags were named for what it left of the birds. Its shadow on a field meant the harvest went in early.",
  basilisk: "The Kessmoor's bogs are full of men who looked at it once. The fen folk still won't say its name after dark.",
  whitestag: "Hunters followed it into the Hoarfells for a hundred years. The ones who came back never hunted again.",
  icetroll: "It sat on the Steps through every winter anyone remembers, and when it was hungry the passes closed.",
  redlion: "The lords of the Lionrocks took it for their sigil, and it ate two of them.",
  sandwyrm: "Caravans through the Cinder Gorge paid it in camels, and when they didn't, it took the caravan.",
  mirebull: "The Hagwood witches said it was the forest's own temper. It broke every fence the Mire's farmers ever built.",
  eelmother: "Fishermen of the Eelstones gave her their first catch every spring, and drowned when they forgot.",
  fangmother: "Every wolf in the Fangwood was her child or grandchild, and the woodcutters went in threes.",
  mereserpent: "The Sorrowmere is named for her. Brides of the lake villages were once given to her, and nobody remembers when that stopped.",
  spirewalker: "Nobody knows what it was before the Spire. Things that tall shouldn't walk, and it did.",
  hornback: "Bones as old as the First Dark, dug out of the earth where a hill had been.",
  tusker: "A giant from before men, buried in the ice. The ice remembered it longer than anything else did.",
  ashdrake: "The skull alone fills a barn. Whatever burned the Ashen Reach, it was something like this."
};
const BEAST_NOW = ["It sleeps curled in the deep Hollow and wakes before you call.", "It still hunts in its sleep; the lesser dead keep out of its way.",
  "It follows you down into the Hollow like a dog, if a dog were the size of a house.", "The other dead won't stand near it.",
  "It remembers its old ground; on that ground it fights like it's alive."];

// ---------- the sovereigns: the rest of the story ----------
const SOV_LIFE = {
  firstknight: "Before there were kings in Thalmere he held the Hollow's mouth against what came out of it, for a hundred years, until something came out that he couldn't stop. He went down after it. He's been fighting it since, in the dark, and you are the first living thing he has knelt to.",
  gravemother: "Nobody knows what she was. The old smiths' marks on the walls of her warren call her 'the one who keeps the count': every dead thing in the Hollow was hers once, before it was yours.",
  ferrus: "He was the last of the old smiths who burned the star-iron clean. When the fire went out he stayed at his anvil and waited for it to light again. It never did, until you.",
  drownedking: "He was a real king once, of the fen folk, before Thalmere had a name. He drowned his own city rather than give it up, and he has been its king under the water ever since.",
  greyherald: "It speaks for something that has never spoken for itself. What it heralded, it won't say; only that it was told to wait, and it waited, and you were what came.",
  shepherd: "A herdsman of the Teeth who went out into the first winter of the First Dark to bring the flocks in, and found that the flocks had already been brought in by something else. He has been counting them ever since.",
  sexton: "He buried the dead of a plague village, alone, for a year, and when the last of them was in the ground he dug one more grave, for himself. He has been keeping graves ever since. He knows every one.",
  returned: "Your own blood, from before the pact. The old portrait in the hall is them. They made a bargain with the dark long before you did, and lost it, and the dark kept them. Now they serve the house again, which is all they ever wanted."
};

const isUnique = c => { const k = c.key; if (!k || !C.CREATURES[k]) return false; if (["direwolves", "snowbears", "dunecats", "bogdrakes", "bonearchers", "graveriders"].includes(k)) return false; return true; };
const kindOf = c => c.fl ? "fallen legend" : c.sov ? "sovereign" : c.key === "revenant" ? "revenant" : c.key === "wight" ? "wight" : c.key === "bonegiant" ? "bone giant" : "beast";
BL.dbUniques = s => {
  if (!s.origin || !s.hollow) return [];
  const H = s.hollow, out = (H.dkNames || []).map((n, i) => ({ k: "dk:" + n, name: n, kind: "death knight", dk: i }));
  const seen = {}, ORD = ["", " (the second)", " (the third)", " (the fourth)", " (the fifth)"];
  for (const c of H.creatures || []) if (isUnique(c)) { const base = c.name || cap(C.CREATURES[c.key].name), n = seen[base] = (seen[base] || 0) + 1, nm = base + (ORD[n - 1] != null ? ORD[n - 1] : ` (${n})`);
    out.push({ k: "cr:" + nm, name: nm, kind: kindOf(c), c }); }
  return out;
};
const DB = s => s.hollow.dbook || (s.hollow.dbook = { pages: [], init: 0 });

// v7.0.0: some of them you knew. Your wife was never a hedge knight, and nobody you cut down yourself died of a fever: what the house remembers comes first
let _pl; const PLACED = () => _pl || (_pl = new Set([...Object.values(C.PLACES), ...Object.values(C.HOLDINGS || {})].map(p => p.name.replace(/^The /, "the "))));   // before v5.7 the Chronicle put a job's name where the place goes
const plain = n => String(n).replace(/ (the (Younger|Second|Third|Fourth)|\d+)$/, "");
const rulerAt = (s, n) => { const R = (s.dyn && s.dyn.rulers) || []; const r = n == null ? null : R.filter(r => r.from <= n || r === R[0]).pop(); return r && r !== R[R.length - 1] ? r.name : null; };   // null: that's you
const LIVED = {
  ser: [0, 1, 2, 5, 6, 7].map(i => DK_LIFE[i]),
  no: ["a hired sword who'd been on every side of every war there was", "an outlaw with a price on his head in two provinces, and proud of the second one", "a drover's son who learned it with a stave first, and then with a sword", "a sergeant who was promised land once, and was still waiting", "a bandit captain who shared fairly and buried his own men himself", "a reeve's son who killed a tax collector and found that he was good at it"] };
const known = (s, name, r, g) => {
  const W = (s.hollow.dkWas || {})[name] || {}, mate = ((s.dyn && s.dyn.widowed) || []).find(x => x.raised && x.name === name), base = plain(name);
  if (W.k === "mate" || mate) { const M = Object.assign({}, mate, W), h = M.house || M.h, who = (M.sex ? M.sex === "f" : C.NAMES.f.includes(String(name).split(" ")[0])) ? "wife" : "husband", y = M.y || (M.died != null ? Math.floor(M.died / 4) + 1 : 0), by = rulerAt(s, M.died);
    return { life: `In life: ${by ? `${by}'s` : "your"} ${who}${h && C.HOUSES[h] ? `, born to House ${C.HOUSES[h].name}` : ""}${W.wed ? `, for ${W.wed} year${W.wed === 1 ? "" : "s"}` : ""}. Died${y ? ` in year ${y}` : ""}. The coffin in the crypt is full of stones.`, temper: "Stands in the doorway of your room some nights, and doesn't come in.", want: "" }; }
  if (W.k === "wall") return { life: `In life: one of your own Pillars, who found out what you are and wouldn't keep it. Killed on your word in year ${W.y}.`, temper: "Still keeps the night watch. Nobody asked for it.", want: "" };
  if (/^(Oswin|\S+) the Barrow-King$/.test(base)) return { life: `In life: a king of the Barrows, before there was a king of anything else. He was put down in his own hall, and got up again when this house told him to.` };
  if (/^(The|\S+ the) Drowned Thane$/.test(base)) return { life: "In life: thane of the Deep Halls under Wolfgap, who stayed when the water came in. He was beaten there, and fights for this house now." };
  const e = (s.chronicle || []).find(e => e && e.t && (e.t.startsWith(`Slew ${base} in single combat at `) || (e.t.startsWith(`Killed ${base}, `) && /in single combat\.$/.test(e.t))));
  const G = (s.legends || []).find(l => base === l.name || base === `${l.name}, ${l.epithet}`);   // v7.11.0: a legend has a life of their own already
  const was = () => G ? `In life: ${G.epithet}${G.deed ? `, who ${G.deed}` : ""}` : g(`In life: ${pk(r, /^(Ser|Dame) /.test(base) ? LIVED.ser : LIVED.no)}`);
  if (e) return { life: `${was()}. ${e.t.replace(/^(?:Slew|Killed) .+? in single combat(?: at (.+))?\.$/, (m, at) => `Came out alone${at && PLACED().has(at) ? ` at ${at}` : ""}, and fell to ${rulerAt(s, e.n) ? `${rulerAt(s, e.n)}'s` : "your"} hand, ${String(e.d).replace(/^\w/, c => c.toLowerCase())}.`)}` };
  if (W.k === "field") return { life: `${was()}. Fell in battle in year ${W.y}, and was bound before it was cold.` };
  return null;
};

// the story, by kind
BL.dbLife = (s, u) => {
  const r = rng(u.name), c = u.c;
  if (u.kind === "death knight") { const f = /^(Dame|Lady) /.test(u.name), g = x => f ? x.replace(/\bhis\b/g, "her").replace(/\bhim\b/g, "her").replace(/\bhe\b/g, "she").replace(/\bman\b/g, "woman").replace(/\bson\b/g, "daughter").replace(/\bbrother\b/g, "sister").replace(/\bwife\b/g, "husband").replace(/\bking's man\b/g, "king's woman") : x;
    const wants = () => g(`Asked what he wants, he ${pk(r, DK_WANT).replace(/^wants/, "says he wants")}.`);
    const real = known(s, u.name, r, g); if (real) return { life: real.life, temper: real.temper || pk(r, DK_TEMPER.slice(0, -1)), want: real.want != null ? real.want : wants() };
    const post = /, (.+)$/.exec(u.name);   // a champion you killed in battle and bound before he was cold
    return { life: g(post ? `In life: ${post[1]}. Fell to your army in battle, and you bound him before he was cold.` : `In life: ${pk(r, DK_LIFE)}. ${cap(pk(r, DK_DEATH))}.`), temper: pk(r, DK_TEMPER), want: wants() }; }
  if (u.kind === "sovereign") return { life: SOV_LIFE[c.sov] || "", temper: (C.SOVS[c.sov] && C.SOVS[c.sov].short) ? `They call it ${C.SOVS[c.sov].short}.` : "", want: "" };
  if (u.kind === "fallen legend" || u.kind === "revenant") {
    const T = C.THREATS && Object.values(C.THREATS).find(t => c.name && t.name && cap(t.name.replace(/^the /, "")) === c.name);
    const was = T ? `${cap(T.name)}, ${T.who}.` : c.was ? `In life: ${c.was}.` : "";
    const con = c.con || (c.fl && c.fl.con), tem = con === "ruthless" ? "Cold, and colder now. Obeys you the way a blade obeys a hand." : con === "honourable" ? "Would never have chosen this, and has told you so. Does everything you ask, exactly, and to time." : con === "greedy" ? "Still counts coin that no longer matters to them." : con === "pragmatic" ? "Takes death the way they took everything: as a fact to work with." : pk(r, DK_TEMPER);
    const dkl = c.dark && BL.darkBladeName ? ` Carries ${BL.darkBladeName(c.dark)}: the shadow of the starfall blade they died with, grave-iron that remembers the shape.` : "";
    return { life: was + dkl, temper: tem, want: u.kind === "fallen legend" && C.FL_KINDS && c.fl ? `${C.FL_KINDS[c.fl.kind].name}: ${C.FL_KINDS[c.fl.kind].text}` : "" };
  }
  if (u.kind === "beast") return { life: BEAST_LIFE[c.key] || `${cap(C.CREATURES[c.key].name)}: the songs about it are older than the roads.`, temper: pk(r, BEAST_NOW), want: "" };
  if (u.kind === "wight") return { life: "A champion bound whole, mind and all. It remembers being alive, and it doesn't talk about it.", temper: pk(r, DK_TEMPER), want: "" };
  return { life: "Three hundred dead, stitched into one. Some of them still argue.", temper: "It doesn't have a temper. It has three hundred.", want: "" };
};

// keep the pages: new names get a page dated now; old saves' first look dates nobody; the gone get an end
BL.dbSync = function (s) {
  if (!s.origin || !s.hollow) return [];
  const B = DB(s), U = BL.dbUniques(s), ch = s.chronicle || [], first = !B.init;
  for (const u of U) { let p = B.pages.find(x => x.k === u.k && !x.end);
    if (!p) { p = { k: u.k, name: u.name, kind: u.kind, rz: first ? null : BL.date(s), rzYear: first ? null : s.year, ci: first ? 0 : ch.length, deeds: [], end: null }; B.pages.push(p); }
    p.kind = u.kind;
    for (let i = p.ci || 0; i < ch.length; i++) { const e = ch[i]; if (e && typeof e === "object" && e.t && e.t.includes(u.name)) { const t = `${e.d}: ${e.t}`; if (!p.deeds.includes(t)) p.deeds.push(t); } }
    p.ci = ch.length; if (p.deeds.length > 24) p.deeds = p.deeds.slice(-24);
  }
  for (const p of B.pages) if (!p.end && !U.some(u => u.k === p.k)) p.end = { d: BL.date(s), t: BL.sleepers && BL.sleepers(s).some(w => w.name === p.name) ? "Lay down below, to wait for a stronger hand." : "Gone from the Hollow." };
  B.init = 1; if (B.pages.length > 80) B.pages = B.pages.filter(p => !p.end).concat(B.pages.filter(p => p.end).slice(-30));
  return B.pages;
};
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs.apply(this, arguments); if (s.origin && s.hollow) BL.dbSync(s); };

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
