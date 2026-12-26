// v1.8.15 (Renzio): a Pillar's own page. Every sworn sword carries a weapon: plain ("Two-handed greatsword"), mastercrafted
// with a name ("Hearteater (one-handed longsword)"), or starfall ("Lastlight (starfall greatsword)"); the legends carry famous
// blades. "Before the Pillars": what made them worthy. "Why sworn": how they came to you, kept in the Book of Pillars, which
// now holds their sworn day, the why, and their deeds in your service.
// Everything here is drawn from the person's name, never from the game's dice, so old saves and seeded games don't shift.
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { cap, clamp, fmt } = X;
root.BLARMS = 1;

function rng(str) { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pk = (r, L) => L[Math.floor(r() * L.length)];
C.WEAPONS = ["one-handed longsword", "one-handed longsword", "bastard sword", "bastard sword", "two-handed greatsword", "arming sword and shield", "war axe and shield", "two-handed axe", "warhammer", "morningstar", "spear and shield", "falchion"];
const W1 = ["Heart", "Oath", "Grief", "Raven", "Ash", "Thorn", "Frost", "Wolf", "Red", "Black", "Grey", "Storm", "Bone", "Night", "Widow", "Kin", "Crow", "Ember", "Dusk", "Salt", "Iron", "Sorrow"];
const W2 = ["eater", "bite", "keeper", "song", "fang", "maker", "wake", "fall", "bane", "brand", "tooth", "reaver", "mourn", "light", "thirst", "whisper"];
C.LEGEND_ARMS = {
  starcrest: { name: "Lastlight", kind: "greatsword", q: "starfall", note: "Forged from the star that fell on Starcrest, a thousand years ago. Only a Halloran may carry it." },
  ox: { name: "Widowmaker", kind: "two-handed axe", q: "master" },
  widow: { name: "Saltwife", kind: "one-handed longsword", q: "master" },
  needle: { name: "Vigil", kind: "bastard sword", q: "master" },
  lance: { name: "Riverwind", kind: "lance and arming sword", q: "master" },
  gilded: { name: "Goldtongue", kind: "one-handed longsword, gilded", q: "master" },
  pale: { name: "Pale Mercy", kind: "bastard sword", q: "starfall", note: "Grey steel that never takes a shine. House Vael won't say where it came from." },
  oldshield: { name: "Long Vigil", kind: "arming sword and shield", q: "master" }, hawk: { name: "Talon", kind: "arming sword and shield", q: "master" }, tall: { name: "Hedgeborn", kind: "longsword", q: "master" },   // v3.2.8
};
// v3.2.5 (Renzio: "Hallorans who fight just use swords"): the house of Lastlight carries swords and nothing else.
// Old saves: a Halloran's axe, hammer or spear becomes a sword, the same name and quality.
C.SWORDS = C.WEAPONS.filter(k => /sword|falchion/.test(k));
const isHalloran = p => /\bHalloran\b/.test(p.name || "") || /\bHalloran\b/.test(p.src || "") || p.banner === "Halloran";
BL.isHalloran = isHalloran;
// v7.0.0: armsOwn is the weapon that's theirs; armsOf is what they carry, and a starfall blade you gave them comes first
BL.armsOf = p => p && p.blade && C.BLADES[p.blade] ? { name: BL.bladeName(p.blade), kind: BL.bladeKind(p.blade), q: "starfall", blade: p.blade, note: C.BLADES[p.blade].desc } : BL.armsOwn(p);
BL.armsOwn = function (p) {
  if (!p) return null;
  if (p.arms) { if (isHalloran(p) && p.arms.q !== "starfall" && !/sword|falchion/.test(p.arms.kind || "")) p.arms.kind = pk(rng("hsword:" + (p.nk || p.name)), C.SWORDS); return p.arms; }
  if (p.legend && C.LEGEND_ARMS[p.legend]) return (p.arms = Object.assign({}, C.LEGEND_ARMS[p.legend]));
  const r = rng("arms:" + (p.nk || p.name)), sw = p.sword || 0, kind = pk(r, isHalloran(p) ? C.SWORDS : C.WEAPONS), master = r() < [0, 0.03, 0.12, 0.3, 0.6, 0.9][Math.min(5, sw)];
  return (p.arms = master ? { name: pk(r, W1) + pk(r, W2), kind, q: "master" } : { kind, q: "common" });
};
// v7.10.3: what a legend's good steel is called: the name a master would have given it, had one made it
BL.armsCalled = p => { const r = rng("arms:" + (p.nk || p.name)); r(); r(); return pk(r, W1) + pk(r, W2); };
// v7.0.0: the next name a smith would have thought of, when somebody else already carries this one
BL.armsNamed = (was, taken) => { const i = Math.max(0, W1.findIndex(w => was.startsWith(w))), j = Math.max(0, W2.findIndex(w => was.endsWith(w))); for (let n = 1; n < W1.length * W2.length; n++) { const x = W1[(i + Math.floor((j + n) / W2.length)) % W1.length] + W2[(j + n) % W2.length]; if (!taken(x)) return x; } return was; };
BL.armsText = a => !a ? "" : a.q === "common" ? cap(a.kind) : `${a.name} (${a.q === "starfall" ? "starfall " : ""}${a.kind})`;
BL.armsTag = a => !a ? "" : a.q === "starfall" ? "Starfall" : a.q === "master" ? "Mastercrafted" : a.q === "good" ? "Good steel" : "Plain steel";

/* ---------- your own sword (v7.7.1, Renzio, 26 Dec 2026) ----------
   Only a smith's best (hero.weapon 3) can have a name: hero.swordName, a name and nothing else. It goes with the sword: to your heir, or to whoever takes it. */
C.SWORD_IDEAS = ["Last Word", "Fair Warning", "Long Answer", "Plain Speech", "Bram's Patience", "Kept Promise", "No Further", "Hard Winter", "Good Riddance", "Cold Welcome", "Daybreak", "Second Opinion"];
BL.heroSword = s => s && s.hero && s.hero.weapon >= 3 && s.hero.swordName || "";
BL.swordGrade = n => C.SWORD_GRADES[Math.max(0, Math.min(C.SWORD_GRADES.length - 1, n || 0))];
BL.swordIdea = s => { const L = C.SWORD_IDEAS, i = Math.floor(rng(`own:${s.hero.name}:${s.dyn && s.dyn.gen || 1}`)() * L.length); for (let n = 0; n < L.length; n++) if (!bladeCalled(s, L[(i + n) % L.length])) return L[(i + n) % L.length]; return L[i]; };
BL.askSword = s => { s.swordAsk = BL.swordIdea(s); };
BL.swordAsk = s => s.swordAsk && s.pending && s.pending.id === "smith_offer" && s.hero.weapon >= 3 && !s.hero.swordName ? s.swordAsk : "";
const bladeCalled = BL.bladeCalled = (s, nm) => { const n = nm.toLowerCase(), is = x => String(x || "").toLowerCase() === n; return Object.keys(C.BLADES || {}).some(b => is(BL.bladeName ? BL.bladeName(b) : C.BLADES[b].name)) || !!BL.everyone && BL.everyone(s).some(x => !x.stranger && x.p.arms && is(x.p.arms.name)) || !!BL.swordsNamed && BL.swordsNamed(s).some(is); };
BL.nameSword = function (s, name) {
  if (s.hero.weapon < 3) return "Only a smith's best can carry a name.";
  const nm = String(name || "").replace(/\s+/g, " ").trim().slice(0, 28).trim(); if (!nm) return "Give it a name.";
  const old = s.hero.swordName; if (nm === old) return "That's already its name."; if (nm.toLowerCase() !== String(old || "").toLowerCase() && bladeCalled(s, nm)) return `There's a ${nm} already, and somebody would mind.`;
  s.hero.swordName = nm; X.chron(s, old ? `Renamed ${old} to ${nm}.` : `Named a sword: ${nm}, the best a smith ever made ${s.hero.sex === "f" ? "her" : "him"}.`);
  return old ? `${old} is ${nm} now.` : `It's ${nm} now.`;
};
const _evs = BL.eventContinue;
BL.eventContinue = function (s) { delete s.swordAsk; return _evs.apply(this, arguments); };

/* ---------- before the Pillars ---------- */
const PLACE = r => { const P = Object.values(C.PLACES || {}).map(x => x.name).filter(Boolean); return P.length ? pk(r, P) : "the river crossings"; };
const FOES = ["a Skarde raiding party", "a Garrow war-band", "outlaws in the hills", "a rival lord's champion", "a wolf pack in the snow", "a company of sellswords", "a tusked boar the size of a pony", "three men at once"];
function deeds(p) {
  const r = rng("before:" + (p.nk || p.name)), out = [], he = p.sex === "f" ? "she" : "he";
  if (p.legend && C.LEGENDS) { const l = C.LEGENDS.find(x => x.id === p.legend); if (l) { out.push(`${cap(l.title)}: ${l.desc}`); out.push(`Won ${2 + Math.floor(r() * 9)} tourneys and was never unhorsed in the melee.`); return out; } }
  if (p.fromLord) { out.push(`Fostered at ${PLACE(r)} and squired for a hedge knight of ${PLACE(r)}.`); out.push(`Won ${pk(r, ["the squires' melee", "a ride at the ring", "first blood against outlaws"])} at sixteen.`); }
  else if (p.capId || p.ownKind) { out.push(`${cap(he)} rose in your own ranks: ${p.ownKind === "vet" ? "a veteran who stood out in your battles" : p.ownKind === "lt" ? "a lieutenant of your companies" : "a captain of your companies"}.`); out.push(`Fought for you at ${PLACE(r)}${r() < 0.5 ? ` and held when the line broke` : ""}.`); }
  else { if (p.src) out.push(`${cap(p.src)}.`); out.push(`${pk(r, ["Held a ford", "Broke", "Rode down", "Turned back", "Killed the leader of"])} ${pk(r, FOES)} at ${PLACE(r)}.`); }
  if ((p.sword || 0) >= 3 && r() < 0.6) out.push(`${pk(r, ["Unhorsed", "Beat", "Bloodied"])} ${pk(r, ["a champion of House Aurel", "a Wintermarch giant", "a knight of the King's Crownguard", "the Lantern Watch's best"])} in single combat.`);
  return out;
}
BL.beforeDeeds = p => p ? (p.before || (p.before = deeds(p))) : [];

/* ---------- why they were sworn ---------- */
function why(s, w) {
  const G = w.poolId != null && (s.legends || []).find(x => x.id === w.poolId), src = String(w.src || "");
  const l = w.legend && C.LEGENDS ? C.LEGENDS.find(x => x.id === w.legend) : null;
  if (l) { const how = s.bd && s.bd.leg && s.bd.leg[w.legend] && s.bd.leg[w.legend].won ? "beaten in single combat, and kept the vow " + (w.sex === "f" ? "she" : "he") + "'d made" : `asked of ${(l.from === "hedge") ? `the knight ${w.sex === "f" ? "herself" : "himself"}` : l.from === "minor" ? `House ${l.banner}` : `House ${C.HOUSES[l.house].name}`}`; return `${cap(l.title)}, ${how}.`; }
  if (w.fromLord) { const r2 = s.realm && s.realm.hold[w.fromLord], L = r2 && r2.lord; return `Given by ${L ? L.name : "a sworn lord"} as a pledge of ${L && L.sex === "f" ? "her" : "his"} house's loyalty.`; }
  if (w.capId) return `Raised from your captains for ${w.sex === "f" ? "her" : "his"} sword.`;
  if (w.ownKind) return `Raised from your own ${w.ownKind === "vet" ? "veterans" : "lieutenants"} for ${w.sex === "f" ? "her" : "his"} sword.`;
  // v7.0.0: what the save says about them, and not a sentence that fits everybody
  if (G) return w.vow || G.won ? `${cap(src)}, ${G.won ? "beaten in single combat, and true to the vow" : "asked, and willing"}.` : /^a legend of the realm/.test(src) ? "A legend with no lord, who took the seat you offered." : `${cap(src)}.`;
  if (w.sibId || w.kin) return `${cap(src)}, who asked for no other post.`;
  if (OTHERWAY.test(src)) return `${cap(src)}.`;
  return CAME;
}
const CAME = "Chosen from the knights who came to your hall and asked to serve.", OTHERWAY = /Crownguard|^champion of|^your (own |brother|sister|heir|son|daughter)|once of your|returned to you|grew up beside|raised in/i;
// v7.11.0: a woman's vow was written down as "he'd made"
const _ldW = BL.load; if (_ldW) BL.load = function () { const s = _ldW.apply(this, arguments), K = s && s.court; if (K) for (const w of (K.wall || []).concat(K.wallC || [], K.book || [])) if (w && w.why && (w.sex || w.snap && w.snap.sex) === "f") w.why = w.why.replace("kept the vow he'd made", "kept the vow she'd made"); return s; };
const _sw = BL.swear;
BL.swear = function (s, cid) {
  const w = s.court && s.court.wallC.find(x => x.id === +cid); if (w && (!w.why || w.why === CAME && w.poolId != null)) w.why = why(s, w);   // (a legend didn't come to your hall and ask)
  const r = _sw.apply(this, arguments);
  if (w && s.court.wall.includes(w)) { BL.armsOf(w); BL.beforeDeeds(w); const p = (s.court.book || []).find(x => x.id === w.id && !x.end); if (p) p.why = w.why; }
  return r;
};
const _bs = BL.bookSync;
BL.bookSync = function (s) {
  const B = _bs.apply(this, arguments); const K = s.court; if (!K || !B) return B;
  for (const p of B) if (p.why === CAME && OTHERWAY.test(p.src || "")) { const w = K.wall.find(x => x.id === p.id); p.why = `${cap(p.src)}.`; if (w) w.why = p.why; }
  for (const p of B) if (!p.why) { const w = K.wall.find(x => x.id === p.id); p.why = w ? (w.why || (w.why = why(s, w))) : p.src ? "Chosen from the knights who came to your hall and asked to serve." : ""; }
  return B;
};
BL.bookPageOf = (s, w) => (BL.bookSync(s) || []).find(p => p.id === w.id && !p.end);

/* ================= v3.3.2 (Renzio: "buy things for my people: master-forged swords for captains or Pillars, and armour too")
   A gift from your own purse to one of your household (a Pillar, a councillor, a captain or lieutenant):
   - Master-forge their weapon (450 gold): their own kind of weapon (a Halloran's stays a sword), mastercrafted, with a name of its
     own. In the yard +4; a captain who carries one leads a little harder (+2% to the company).
   - Armour, a step at a time: mail 120, plate 350, master plate 900. In battle the chance to die is x0.85 / x0.7 / x0.55 (on top
     of their sword); in the yard they take fewer hurts.
   Each gift warms them (bond, or a councillor's opinion): +6, +10 for the greedy or pragmatic, once a year. */
C.KIT_ARMOUR = [{ name: "Leather and padding", guard: 1, taken: 1 }, { name: "Mail", cost: 120, guard: 0.85, taken: 0.97 }, { name: "Plate", cost: 350, guard: 0.7, taken: 0.93 }, { name: "Master plate", cost: 900, guard: 0.55, taken: 0.88 }];
BL.armourOf = p => Math.max(0, Math.min(3, (p && p.armour) || 0));
const _sg = BL.swordGuard;
BL.swordGuard = p => (_sg ? _sg(p) : 1) * C.KIT_ARMOUR[BL.armourOf(p)].guard;
const giftWho = (s, ref) => (BL.household ? BL.household(s) : []).find(H => H.ref === ref && !BL.absent(H.p));
BL.kitOpts = function (s, ref) {
  const H = giftWho(s, ref); if (!H) return [];
  const p = H.p, a = BL.armsOf(p), lvl = BL.armourOf(p), next = C.KIT_ARMOUR[lvl + 1];
  return [
    { k: "blade", t: "Master-forge their weapon", cost: 450, d: `${a.q === "good" ? `${a.name}, made again by a master: the same name and the same look` : `A mastercrafted ${a.kind}, with a name of its own`}. In the yard +4${/^cap:/.test(ref) ? "; their company fights a little harder (+2%)" : ""}.`, why: a.q !== "common" && a.q !== "good" ? `${BL.armsText(a)} is already ${a.q === "starfall" ? "starfall steel" : "mastercrafted"}.` : s.gold < 450 ? "450 gold." : "" },
    next ? { k: "armour", t: `${next.name}`, cost: next.cost, d: `Battle death risk from armour · ${Math.round(C.KIT_ARMOUR[lvl].guard * 100)}% → ${Math.round(next.guard * 100)}% of unarmoured risk.`, why: s.gold < next.cost ? `${next.cost} gold.` : "" }
      : { k: "armour", t: "Master plate", cost: 0, d: "", why: "The finest armour in your hall already." }
  ];
};
BL.kitWarmth = function (s, H) {
  const p = H.p, before = p[H.key] || 0;
  const wait = p.giftT == null ? 0 : Math.max(0, p.giftT + 4 - s.turn);
  const n = ["greedy", "pragmatic"].includes(BL.temper(p)) ? 10 : 6;
  // Do you know their temper well enough to be told the exact number? A councillor's hidden streak has no "?" on screen, so it stays a range.
  const known = p.known || [], sure = p.con ? !!p.conKnown : H.key === "op" ? known.includes("greedy") : !!p.known && (p.traits || []).every(t => known.includes(t));
  return { wait, before, sure, after: wait ? before : clamp(before + n, 0, 100) };
};
BL.kitGift = function (s, ref, k) {   // v3.3.3: was BL.gift, which overwrote the gift to a sworn lord (realm.js)
  const H = giftWho(s, ref); if (!H) return "They're not here.";
  const o = BL.kitOpts(s, ref).find(x => x.k === k); if (!o) return ""; if (o.why) return o.why;
  const p = H.p; s.gold -= o.cost; let t = "";
  if (k === "blade") { const a = BL.armsOf(p), nm = a.q === "good" ? a.name : pk(rng("gift:" + p.name + s.turn), W1) + pk(rng("gift2:" + p.name + s.turn), W2);
    p.arms = { name: nm, kind: a.kind, q: "master", ...(a.ds ? { ds: a.ds } : {}) }; t = a.q === "good" ? `${p.name.replace(/,.*$/, "")} has ${nm} back from the smith, mastercrafted now.` : `${p.name.replace(/,.*$/, "")} carries ${nm} now, a mastercrafted ${a.kind}.`;
    if (BL.bookDeed && /^wall:/.test(ref)) BL.bookDeed(s, p, `Given ${nm}, a mastercrafted ${a.kind}, by ${BL.heroName(s)}.`); }
  else { p.armour = BL.armourOf(p) + 1; t = `${p.name.replace(/,.*$/, "")} is fitted for ${C.KIT_ARMOUR[p.armour].name.toLowerCase()}.`; }
  const { before, after, wait } = BL.kitWarmth(s,H);
  if (!wait) { p[H.key] = after; p.giftT = s.turn; t += ` ${H.key === "op" ? "Opinion" : "Bond"} ${Math.round(before)} → ${Math.round(after)}.`; }
  return `${t} −${fmt(o.cost)} gold.`;
};

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
