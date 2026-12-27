/* Bloodline v0.4: the dynasty. Children with inherited traits, education, wards and hostages, naming an heir and the
   succession law, playing on as your heir, death titles, passing on the secret, and the Lich's door.
   Extends the engine like court.js and intrigue.js do. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, has, gain, say, sys, chron, cap } = X;
root.BLDY = 1;
const he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him", his = p => p.sex === "f" ? "her" : "his";

/* ================= data ================= */
C.ADULT = 16; C.WED_AGE = 18;   // v7.10.0 (Renzio): grown at sixteen, but nobody under eighteen is ever a match
// what a spouse's nature passes to a child
C.SPOUSE_TO_TRAIT = { martial: "strong", sly: "shrewd", shrewd: "shrewd", gentle: "silver", pious: "pious", cold: "paranoid", dark: "gifted" };
C.SPOUSE_STATS = { martial: { might: 3, agility: 1 }, sly: { cunning: 3 }, shrewd: { cunning: 2, presence: 1 }, gentle: { presence: 3 }, pious: { will: 2 }, cold: { will: 2, presence: -1 }, dark: { arcana: 4, will: 2 } };
C.EDU = {
  arms: { name: "Arms", desc: "The yard and the saddle. Might, agility, a head start with the sword.", stats: { might: 0.5, agility: 0.5 }, traits: ["strong", "brave", "quick", "hardy"] },
  rule: { name: "Statecraft", desc: "Ledgers, law and people. Presence and cunning, a little generalship.", stats: { presence: 0.5, cunning: 0.5 }, traits: ["shrewd", "silver", "strategist"] },
  faith: { name: "The Church", desc: "Letters and prayer with the priests. Will, presence; the Church will love them.", stats: { will: 0.6, presence: 0.4 }, traits: ["pious"] },
  arts: { name: "The art", desc: "In secret: what you are. Arcana and will, and a start in necromancy. Children talk.", stats: { arcana: 0.6, will: 0.4 }, traits: ["gifted"], secret: 1 }
};
C.TUTOR_KINDS = {
  you: { name: "You", desc: "Your own time. The best bond, and they become like you." },
  companion: { name: "Your companion", desc: "Your teacher, teaching your child." },
  council: { name: "A councillor", desc: "Skill matters." },
  wall: { name: "A Pillar", desc: "Arms only." },
  priest: { name: "A priest from Kingsreach", desc: "Faith only. 30 gold a season." },
  master: { name: "A hired master", desc: "Arms or statecraft. 40 gold a season." }
};
C.LAWS.succession = { name: "Succession", opts: {
  eldest: { name: "Eldest child", desc: "The eldest inherits, son or daughter." },
  male: { name: "Eldest son first", desc: "Sons before daughters, then by age. The old way; your lords like it." },
  ablest: { name: "The ablest", desc: "Whichever grown child is the strongest ruler. Passed-over elders resent it." }
} };

/* ================= state ================= */
function initDyn(s) {
  const D = s.dyn = s.dyn || {};
  D.kids = D.kids || []; D.next = D.next || 1; D.heir = D.heir || null; D.gen = D.gen || 1; D.rulers = D.rulers || []; D.wards = D.wards || []; D.hostages = D.hostages || []; D.dead = D.dead || [];
  if (s.realm && s.realm.laws && !s.realm.laws.succession) s.realm.laws.succession = "male";
  // v1.6.9 (Renzio): the default heir is the eldest son; old saves on the old default move over once
  if (s.realm && s.realm.laws && !D.law169) { D.law169 = 1; if (s.realm.laws.succession === "eldest") s.realm.laws.succession = "male"; }
  if (!D.rulers.length) D.rulers.push({ name: s.hero.name, sex: s.hero.sex, from: s.turn, gen: 1 });
  if (s.hero.lich == null) s.hero.lich = 0;
}
const _ic = BL.initCrown;
BL.initCrown = function (s) { if (_ic) _ic(s); initDyn(s); };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); initDyn(s); };
const nid = s => s.dyn.next++;
BL.kidAge = (s, k) => Math.floor((s.turn - k.born) / 4);
BL.kids = s => s.dyn ? s.dyn.kids.filter(k => k.alive) : [];
BL.adults = s => BL.kids(s).filter(k => BL.kidAge(s, k) >= C.ADULT);
BL.kidById = (s, id) => s.dyn && s.dyn.kids.find(k => k.id === +id);
function spouseStats(s, p) {
  if (!p.stats) { p.stats = {}; for (const k of C.STATS) p.stats[k] = ri(s, 6, 12); for (const t of p.traits) for (const k in (C.SPOUSE_STATS[t] || {})) p.stats[k] += C.SPOUSE_STATS[t][k]; }
  return p.stats;
}

/* ================= births ================= */
BL.ruledThen = (s, t) => (s.dyn && s.dyn.rulers || []).slice(0, -1).find(r => r.to != null && t < r.to && t >= (r.from || 0)) || null;   // v5.7.0: whose deed it was, when it wasn't yours
BL.minor = s => s.dyn && s.dyn.regent ? s.turn < s.dyn.regent.until : s.hero.age < C.ADULT;
BL.ageBarrier = (s, partner) => s.hero.age < C.WED_AGE || (partner && partner.age != null && partner.age < C.WED_AGE)
  ? "Both must be eighteen. A betrothal can wait for the wedding." : "";
function fertile(s) {
  const p = BL.spouse && BL.spouse(s); if (!p || p.dead || p.held || p.gone || s.hero.lich) return false;
  const mother = s.hero.sex === "f" ? s.hero.age : (p.age || 25);
  const father = s.hero.sex === "f" ? (p.age || 25) : s.hero.age;
  return !BL.ageBarrier(s, p) && mother >= 16 && mother <= 44 && father <= 65;
}
function newChild(s, o = {}) {
  const p = BL.spouse(s), sex = o.sex || (chance(s, 0.5) ? "f" : "m"), ps = p ? spouseStats(s, p) : null;
  const near = new Set(s.dyn.kids.concat((s.dyn.sibs || []).filter(x => x.alive), (s.intr && s.intr.spouse) || []).map(k => k.name.split(" ")[0])), pool = C.NAMES[sex].filter(n => n !== s.hero.name && !near.has(n));   // v7.0.0: nor an aunt's
  const pot = {}; for (const k of C.STATS) pot[k] = clamp(Math.round(((s.hero.stats[k] + (ps ? ps[k] : 9)) / 2) * 0.75 + ri(s, 1, 5)), 3, 18);
  const traits = [];
  for (const t of s.hero.traits) if (C.TRAITS[t] && chance(s, 0.3) && traits.length < 2) traits.push(t);
  if (p) for (const t of p.traits) { const m = C.SPOUSE_TO_TRAIT[t]; if (m && C.TRAITS[m] && !traits.includes(m) && chance(s, t === "dark" ? 0.6 : 0.3) && traits.length < 2) traits.push(m); }
  if (!traits.length && chance(s, 0.4)) traits.push(pick(s, Object.keys(C.TRAITS).filter(t => t !== "giant")));   // giant blood only comes from the Vorns
  const blood = !!(p && p.traits.includes("dark")) || (s.origin && chance(s, 0.25));
  const kid = Object.assign({ id: nid(s), name: pick(s, pool.length ? pool : C.NAMES[sex]), sex, born: s.turn, alive: 1, pot, traits, blood, other: p ? p.name : null,
    edu: null, tutor: null, eduPts: 0, love: ri(s, 55, 75), knows: 0, ward: null, wed: null, resent: 0 }, o);
  if (BL.inheritBuild && !kid.build) kid.build = BL.inheritBuild(s, kid);   // v1.8.21: built like a parent (no dice used)
  if (BL.bornTall && !kid.cm) BL.bornTall(kid);   // v7.7.0: and tall, like the ruler
  return kid;
}
BL.addChild = (s, o) => { initDyn(s); const k = newChild(s, o || {}); s.dyn.kids.push(k); return k; };
/* v3.0.4 (Renzio: "it's taking very long to have a child even with the toggle on, could it be a bug?"): one place for the odds,
   and the reason when there are none, so the family card can say it */
C.CHILD_P = 0.18;   // v3.0.4 (Renzio: "All A-D"): twice as likely; with the year between births, about one child every 2½ years (was 4)
BL.childOdds = function (s) {
  const p = BL.spouse && BL.spouse(s); if (!p || p.dead) return { p: 0, why: "" };
  const fn = p.name.split(" ")[0], mother = s.hero.sex === "f" ? s.hero.age : (p.age || 25), father = s.hero.sex === "f" ? (p.age || 25) : s.hero.age, n = BL.kids(s).length;
  const why = BL.ageBarrier(s, p) || (s.hero.lich ? "the dead don't father children" : p.held ? `${fn} is held captive` : p.gone ? `${fn} has gone home` : mother > 44 ? `${s.hero.sex === "f" ? "you're" : fn + " is"} past having children` : mother < 16 ? "too young yet" : father > 65 ? "too old now" : n >= 7 ? "seven is the most a family has" : "");
  if (why) return { p: 0, why };
  const soon = s.dyn && s.dyn.kids.some(k => s.turn - (k.born || 0) < 4 && !k.ward && !k.adopted);
  const q = C.CHILD_P * (p.bond < 20 ? 0.5 : 1) * (n >= 4 ? 0.6 : 1);
  return { p: q, soon, low: p.bond < 20 };
};
function births(s) {
  if (!fertile(s) || (s.dyn && s.dyn.noKids)) return;   // v2.6.2 (Renzio): you choose whether you're trying for children
  const p = BL.spouse(s), n = BL.kids(s).length;
  // v2.6.2 (Renzio: "doesn't it take 9 months for a baby?"): no new child within a year of the last one (a season is 3 months)
  if (s.dyn.kids.some(k => s.turn - (k.born || 0) < 4 && !k.ward && !k.adopted)) return;
  const ch = BL.childOdds(s).p;
  if (!chance(s, ch)) return;
  const twins = chance(s, 0.03), a = newChild(s);
  s.dyn.kids.push(a); let t = `${p.name} gave you a ${a.sex === "f" ? "daughter" : "son"}: ${a.name}.`;
  if (twins) { const b = newChild(s); s.dyn.kids.push(b); t = `${p.name} gave you twins: ${a.name} and ${b.name}.`; }
  chron(s, t.replace(/^.*?gave you /, `Born to ${BL.heroName(s)} and ${p.name}: `).replace(/: (a (daughter|son)): /, ": "));
  const mother = s.hero.sex === "f" ? null : p;
  if (mother && chance(s, 0.02)) { p.dead = 1; s.queue.push("spouse_died:birth"); }
  if (!mother && chance(s, 0.25)) { s.hero.hp = Math.max(1, Math.round(s.hero.hp * 0.5)); t += " It was a hard birth."; }
  say(s, t); s.stop = s.stop || "event";
  // v1.5.9 (Renzio: "I only found out I had children from the family page"): announce the birth and let you name them
  s.newborns = (s.newborns || []).concat([a.id].concat(twins ? [s.dyn.kids[s.dyn.kids.length - 1].id] : [])).slice(-4);
}
BL.nameChild = function (s, id, name) {
  const k = (s.dyn && s.dyn.kids || []).find(x => x.id === id); name = String(name || "").replace(/[<>]/g, "").trim().slice(0, 24);
  if (!k || !name || name === k.name) return "";
  const old = k.name; BL.rename(k, name);
  const last = (s.chronicle || []).slice(-6); for (const e of last) if (e && typeof e.t === "string" && e.d === BL.date(s)) e.t = e.t.replace(old, name);
  for (let i = 0; i < (s.report || []).length; i++) if (typeof s.report[i] === "string") s.report[i] = s.report[i].replace(old, name);
  return `You name ${k.sex === "f" ? "her" : "him"} ${name}.`;
};

/* ================= education ================= */
BL.tutors = function (s, k) {
  const out = [{ id: "you", name: "You", kinds: ["arms", "rule", "arts", "faith"] }];
  if (s.companion && s.companion.alive) out.push({ id: "companion", name: s.companion.name, kinds: ["arts", "rule"] });
  if (s.court) for (const seat in s.court.seats) { const c = s.court.seats[seat]; if (c && !c.companion) out.push({ id: "cou:" + seat, name: `${c.name}, your ${BL.seatName(s, seat).toLowerCase()}`, kinds: ["rule"], skill: c.skill }); }
  if (s.court) for (const w of s.court.wall) out.push({ id: "wall:" + w.id, name: `${w.name} of the Pillars`, kinds: ["arms"], skill: clamp(w.sword * 2, 1, 10) });
  out.push({ id: "priest", name: "A priest from Kingsreach", kinds: ["faith"], skill: 6, cost: 30 }, { id: "master", name: "A hired master", kinds: ["arms", "rule"], skill: 5, cost: 40 });
  return out;
};
BL.educate = function (s, id, edu, tutor) {
  const k = BL.kidById(s, id); if (!k || !k.alive) return "";
  const a = BL.kidAge(s, k); if (a < 6 || a >= C.ADULT) return "Only children between six and sixteen are taught.";
  if (k.ward) return `${k.name} is a ward at another hall.`;
  const T = BL.tutors(s, k).find(t => t.id === tutor); if (!T || !T.kinds.includes(edu)) return "That tutor can't teach that.";
  if (C.EDU[edu].secret && !s.origin) return "You have no art to teach.";
  k.edu = edu; k.tutor = tutor;
  return `${k.name} will be taught ${C.EDU[edu].name.toLowerCase()} by ${T.name.split(",")[0]}.${edu === "arts" ? " In secret. Children talk." : ""}`;
};
function tutorSkill(s, k) {
  const t = k.tutor || ""; if (t === "you") return 7; if (t === "companion") return s.companion && s.companion.alive ? 8 : 0;
  if (t.startsWith("cou:")) { const c = s.court && s.court.seats[t.slice(4)]; return c ? c.skill : 0; }
  if (t.startsWith("wall:")) { const w = BL.wallById(s, +t.slice(5)); return w ? clamp(w.sword * 2, 1, 10) : 0; }
  return t === "priest" ? 6 : t === "master" ? 5 : 0;
}
const tutorSwordXp = (s, k) => { const t = k.tutor || ""; if (t === "you") return s.hero.sword || 0; if (t.startsWith("wall:")) { const w = BL.wallById(s, +t.slice(5)); return w ? C.SWORD_XP[clamp(w.sword || 0, 0, 5)] : 0; } return t === "master" ? C.SWORD_XP[2] : 0; };
// v1.4.2: grown children keep training while you rule (more with an arms education), up to A
function grownTraining(s) {
  for (const k of BL.kids(s)) {
    if (!k.grown || k.ward || BL.kidAge(s, k) < C.ADULT) continue;
    const arms = k.edu === "arms", cap2 = C.SWORD_XP[4];
    if ((k.sword || 0) < cap2) k.sword = Math.min(cap2, (k.sword || 0) + (arms ? 25 : 10));
    k.gen = Math.min(C.GEN_XP[5], (k.gen || 0) + (k.edu === "rule" || arms ? 2 : 1));
    if (k.knows && s.origin && k.edu === "arts") k.necro = Math.min(C.ART_XP[3], (k.necro || 0) + 8);
  }
}
BL.inheritPreview = function (s, k) {   // what an heir would start with if they took over now
  if (!k.grown) {
    // Growth may roll a trait. Forecast on a private copy of both the child and the dice.
    k = JSON.parse(JSON.stringify(k));
    grow({ ...s }, k);
  }
  if (BL.isSib(s, k) || k.sib) return { sword: Math.round(k.sword || 20), gen: Math.round(k.gen || 0), necro: BL.artPasses(s, k) ? Math.round(k.necro || 0) : 0, grown: 1 };   // v7.0.0: their own hands, and nobody else's
  const H = s.hero, f = k.grown ? 1 : 0, sw = Math.round(Math.max(k.sword || 20, (H.sword || 0) * 0.25) + (k.edu === "arms" ? (H.sword || 0) * 0.08 : 0));
  const knows = !!(k.knows || k.edu === "arts");
  return { sword: sw, gen: Math.round(Math.max(k.gen || 0, (H.gen || 0) * 0.25)), necro: s.origin && knows ? Math.round(Math.max(k.necro || 0, (H.necro || 0) * 0.2)) : 0, grown: f };
};
function trimHost(s, cap, keep) {   // v8.0.0: keep, when it's the real thing: whoever has a name lies down and waits instead of being lost
  const h = s.hollow, before = BL.hollowCount(s);
  while (BL.hollowUsed(s) > cap && h.creatures.length) { const c = h.creatures.pop(); if (keep && !c.sov) keep.push(c); }
  for (const kind of ["deathknight","ghoul","skeleton"]) {
    const excess = BL.hollowUsed(s) - cap;
    if (excess > 0 && h[kind]) h[kind] = Math.max(0, h[kind] - Math.ceil(excess / C.HOLLOW[kind].dom));
  }
  if (h.dkNames) { if (keep) for (let i = h.deathknight || 0; i < h.dkNames.length; i++) keep.push({ key: "dk", name: h.dkNames[i], xp: (h.dkXp || [])[i] || 0 }); h.dkNames.length = Math.min(h.dkNames.length, h.deathknight || 0); }
  h.armSk = Math.min(h.armSk || 0, h.skeleton || 0);
  h.armGh = Math.min(h.armGh || 0, h.ghoul || 0);
  return before - BL.hollowCount(s);
}
BL.bequest = function (s, k) {
  const P = BL.inheritPreview(s, k), knows = !!(s.origin && (k.knows || k.edu === "arts"));
  const hero = { ...s.hero, stats: { ...k.pot, will: clamp(Math.round(k.pot.will), 3, 20) }, necro: P.necro, lore: Math.max(1, Math.floor(s.hero.lore / 2)) };
  const next = { ...s, hero, hollow: JSON.parse(JSON.stringify(s.hollow)) };
  const cap = knows ? BL.dominion(next) : 0, lost = knows ? trimHost(next, cap) : BL.hollowCount(s);
  return { ...P, knows, cap, lost, regent: BL.kidAge(s,k) < C.ADULT ? s.intr?.spouse?.name || s.court?.seats?.hand?.name || "the council" : null };
};
function schooling(s) {
  for (const k of BL.kids(s)) {
    const a = BL.kidAge(s, k);
    if (k.held) continue;   // v1.8.23: in someone else's keep
    if (k.ward) { k.eduPts += 0.5; for (const st of ["presence", "cunning"]) k.pot[st] = clamp(k.pot[st] + 0.12, 1, 20); continue; }
    if (!k.edu || a < 6 || a >= C.ADULT) continue;
    const sk = tutorSkill(s, k); if (!sk) { k.tutor = null; continue; }
    const E = C.EDU[k.edu];
    if (k.tutor === "priest" || k.tutor === "master") { const c = k.tutor === "priest" ? 30 : 40; if (s.gold < c) { k.tutor = null; say(s, `You couldn't pay ${k.name}'s tutor. ${cap(he(k))} runs wild for now.`); continue; } s.gold -= c; }
    k.eduPts += 0.5 + sk * 0.08;
    // v1.4.2 (Renzio): who taught them matters: the best blade that trained them, and your own art
    if (k.edu === "arms") k.tSw = Math.max(k.tSw || 0, tutorSwordXp(s, k));
    if (k.edu === "arts" && k.tutor === "you") k.tArt = Math.max(k.tArt || 0, s.hero.necro || 0);
    for (const st in E.stats) k.pot[st] = clamp(k.pot[st] + E.stats[st] * (0.15 + sk * 0.02), 1, 20);
    if (k.tutor === "you") k.love = clamp(k.love + 1, 0, 100);
    if (k.edu === "arts" && !k.knows) { k.knows = 1; }
    if (k.edu === "arts" && s.title >= 1 && !(s.crown && s.crown.revealed) && chance(s, 0.02 + (a < 10 ? 0.02 : 0))) s.queue.push("child_talks:" + k.id);
    if (k.edu === "faith" && s.crown) s.crown.church.gift += 0.2;
  }
}

/* ================= wards and hostages ================= */
// send a child to be fostered by a great house: the house warms to you, the child learns statecraft and is in their power
BL.fosterTargets = s => BL.voices(s).filter(h => !s.realm.houses[h].war);
BL.foster = function (s, id, h) {
  const k = BL.kidById(s, id); if (!k || !k.alive) return "";
  const a = BL.kidAge(s, k); if (a < 7 || a >= C.ADULT) return "Wards go between seven and sixteen.";
  if (!BL.fosterTargets(s).includes(h)) return "Not there.";
  k.ward = h; delete k.hostage; k.edu = null; k.tutor = null; s.realm.houses[h].op = clamp(s.realm.houses[h].op + 20, -100, 100);
  chron(s, `Sent ${k.name} to be fostered by House ${C.HOUSES[h].name}.`);
  return `${k.name} rides to ${C.HOUSES[h].head}'s hall as a ward. House ${C.HOUSES[h].name} takes it as an honour (+20), and holds a piece of your heart.`;
};
BL.recallWard = function (s, id) {
  const k = BL.kidById(s, id); if (!k || !k.ward) return "";
  const h = k.ward; k.ward = null; s.realm.houses[h].op -= 10;
  return `${k.name} comes home from House ${C.HOUSES[h].name}, early. They're offended (-10).`;
};
// take a sworn lord's child as your ward: a lord whose child sits at your table doesn't rebel
BL.wardTargets = s => BL.sworn(s).filter(id => !s.dyn.wards.some(w => w.from === id));
BL.takeWard = function (s, hid) {
  const r = s.realm.hold[hid]; if (!r || r.liege !== "you" || !r.lord) return "";
  if (s.dyn.wards.some(w => w.from === hid)) return "You already hold one of theirs.";
  const L = r.lord, sex = chance(s, 0.5) ? "f" : "m";
  const w = { id: nid(s), name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${L.house}`, sex), sex, from: hid, since: s.turn, hostage: L.op < 40 || !!L.kneeled };
  s.dyn.wards.push(w); L.op = clamp(L.op + (w.hostage ? -6 : 6), 0, 100);
  return w.hostage ? `${L.name} sends ${w.name} to your hall, under protest. A hostage, whatever anyone calls it. The ${L.house} family won't rise while you hold them.` : `${L.name} sends ${w.name} to be raised at your court, and is proud of it.`;
};
BL.returnWard = function (s, id) {
  const w = s.dyn.wards.find(x => x.id === +id); if (!w) return "";
  s.dyn.wards = s.dyn.wards.filter(x => x !== w); const r = s.realm.hold[w.from];
  if (r && r.lord) r.lord.op = clamp(r.lord.op + (w.hostage ? 8 : 3), 0, 100);
  return `${w.name} goes home to ${r ? r.lord ? r.lord.name : "their family" : "their family"}.`;
};

/* ================= naming an heir, and the law ================= */
BL.lawHeir = function (s) {
  const law = (s.realm && s.realm.laws && s.realm.laws.succession) || "male";
  let L = BL.kids(s).filter(k => !k.out); if (!L.length) L = BL.kids(s); if (!L.length) return null;   // v1.4.3: a child married into another house leaves the line, unless no one else is left
  return byLaw(s, L, law);
};
function byLaw(s, L, law) {
  const grown = L.filter(k => BL.kidAge(s, k) >= C.ADULT);
  const byAge = (a, b) => a.born - b.born || a.id - b.id;
  if (law === "male") L = L.slice().sort((a, b) => (a.sex === "m" ? 0 : 1) - (b.sex === "m" ? 0 : 1) || byAge(a, b));
  else if (law === "ablest" && grown.length) L = grown.slice().sort((a, b) => BL.ability(b) - BL.ability(a) || byAge(a, b));
  else L = L.slice().sort(byAge);
  return L[0];
}
/* v7.0.0 (Renzio: a brother or sister may follow you): who takes the house if you die now. Your children always come first, by name or by
   law, and BL.heir still means only them. With no child left, your living brothers and sisters, by the same law; one who married out only
   when nobody else is left. Never the dead, the exiled or the disinherited. */
const barred = x => !x.alive || x.exiled || x.disowned || x.dead || x.cloth;   // the Church was "for good"
BL.sibLine = s => ((s.dyn && s.dyn.sibs) || []).filter(x => !barred(x));
BL.nextInLine = function (s) {
  const k = BL.heir(s); if (k) return k;
  let L = BL.sibLine(s).filter(x => !x.out); if (!L.length) L = BL.sibLine(s); if (!L.length) return null;
  return byLaw(s, L, (s.realm && s.realm.laws && s.realm.laws.succession) || "male");
};
BL.isSib = (s, k) => !!(k && s.dyn && (s.dyn.sibs || []).includes(k));
/* The secret made them what they are, so it goes down, never sideways: a brother or sister has it only if they know, and if somebody they
   both come from made it. What this ruler made ends with this ruler, and so does one nobody can trace (Renzio, 23 Dec 2026). */
BL.originBy = s => s.origin && s.dyn ? s.originBy || null : null;
BL.artPasses = function (s, k) {
  if (!s.origin || !k) return false; if (!BL.isSib(s, k)) return !!(k.knows || k.edu === "arts");
  const by = BL.originBy(s); return !!((k.knows || k.edu === "arts") && by && by.i != null && by.i < s.dyn.rulers.length - 1 && BL.fromLine(s, k, by));
};
// everyone in s.dyn.sibs is a child of the same parent; a ruler who followed a brother or sister has that parent too
BL.fromLine = function (s, k, by) { const R = s.dyn.rulers; let i = R.length - 1; while (i > 0 && R[i].sib) i--; return by.i < i; };
BL.ability = k => Math.round(k.pot.presence + k.pot.cunning + k.pot.will * 0.5 + k.pot.might * 0.5 + (k.traits.includes("strategist") ? 4 : 0) + (k.traits.includes("shrewd") ? 3 : 0));
BL.heir = s => { const D = s.dyn; if (!D) return null; const h = D.heir && BL.kidById(s, D.heir); return h && h.alive && !h.out ? h : BL.lawHeir(s); };
BL.nameHeir = function (s, id) {
  const k = BL.kidById(s, id); if (!k || !k.alive) return "";
  if (k.out) return `${k.name} belongs to another house now.`;
  const D = s.dyn, lawH = BL.lawHeir(s);
  if (D.heir === k.id) return `${k.name} is already your heir.`;
  if (D.namedAt > s.turn - 4) return "You named an heir this year. Changing it again so soon would look like weakness.";
  D.heir = k.id; D.namedAt = s.turn; k.resent = 0;
  let t = `${k.name} is your named heir.`;
  if (lawH && lawH !== k) { lawH.resent = Math.max(lawH.resent, 40); t += ` By law it should have been ${lawH.name}, who won't forget it.`; if (s.realm.laws.succession === "male" && k.sex === "f" && lawH.sex === "m") for (const id2 of BL.sworn(s)) s.realm.hold[id2].lord.op = clamp(s.realm.hold[id2].lord.op - 3, 0, 100); }
  chron(s, `Named ${k.name} heir.`);
  return t;
};

/* ================= death and succession ================= */
const reignYears = s => { const R = s.dyn && s.dyn.rulers[s.dyn.rulers.length - 1]; return R ? Math.floor((s.turn - (R.from || 0)) / 4) : 0; };
const TITLE_FOR = [
  [s => s.crown && s.crown.revealed, "the Necromancer"],
  [s => s.hero.lich, "the Undying"],
  [(s, c) => /Burned/.test(c), "the Burned"],
  [s => s.title >= 6 && s.dyn.liberator && !s.dyn.usurp, "the Liberator"],   // v3.5.1: crowned after a righteous cause
  [s => s.title >= 6 && s.dyn.usurp, "the Usurper"],
  [s => s.title >= 6 && BL.royalMatch && BL.royalMatch(s), "the Consort"],
  [s => s.infamy >= 120 && s.infamy > s.renown / 3, "the Cruel"],
  [s => s.hero.age < 30, "the Young"],
  [s => s.title >= 6 && reignYears(s) >= 25, "the Great"],
  [s => s.renown >= 1500 && s.infamy < 30, "the Just"],
  [s => s.hero.age >= 70, "the Old"],
  [s => BL.swordRank(s) >= 4, "the Blade"],
  [s => BL.mineAll && BL.mineAll(s).length >= 14 && reignYears(s) < 25, "the Conqueror"],
  [s => s.wins >= 150, "the Victorious"],
  [s => s.title >= 6 && reignYears(s) < 6, "the Brief"],
  [s => s.title >= 6, "the Crowned"],
  [s => s.title >= 4, "the Builder"],
  [() => true, "the Sellsword"]
];
BL.deathTitle = (s, cause) => TITLE_FOR.find(([f]) => { try { return f(s, cause || ""); } catch (e) { return false; } })[1];
/* ================= v1.4.3 (Renzio): marrying off your children =================
   Grown children get offers each year from the great houses (and your sworn lords' families once you're a lord, or
   townsfolk and hedge-knight families before). A child who marries OUT joins the other house and takes its name: you pay
   the dowry, they leave your line of succession, and that house is bound to you as kin. A child who marries IN brings
   the spouse into your house: they bring a dowry, and if that child inherits, the spouse becomes yours to rule beside.
   Your heir only marries in. By default daughters marry out and sons in; you can choose either for the rest. */
C.KID_SPOUSE_TRAITS = ["martial", "sly", "shrewd", "gentle", "pious", "cold"];
const houseOk = (s, h) => C.HOUSES[h] && !C.HOUSES[h].crown && s.realm && s.realm.houses[h] && !s.realm.houses[h].war && BL.houseVoice(s, h);
function kidMatch(s, k, o) {
  const sex = k.sex === "f" ? "m" : "f", age = clamp(BL.kidAge(s, k) + ri(s, -3, 4), C.WED_AGE, 60);
  const sur = o.house ? C.HOUSES[o.house].name : o.surname;
  return Object.assign({ id: nid(s), name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${sur}`, sex), sex, age, traits: [pick(s, C.KID_SPOUSE_TRAITS)], skill: ri(s, 3, 7), bond: ri(s, 30, 50), knows: 0, known: [] }, o);
}
BL.kidMatch = kidMatch;
BL.kidMatches = function (s, k) {
  if (!k || !k.alive || k.out || k.spouse || k.ward || k.betrothed || BL.kidAge(s, k) < C.WED_AGE) return [];
  const yr = Math.floor(s.turn / 4);
  if (k.mx && k.mx.y === yr) return k.mx.list;
  const L = [], H = Object.keys(C.HOUSES).filter(h => houseOk(s, h));
  for (const h of H.filter(() => chance(s, 0.55)).slice(0, 3)) {
    const str = BL.houseMen(s, h), r = BL.realKid(s, h, k);
    if (r) L.push(kidMatch(s, k, { ...r.o, dowry: Math.round(120 + str * 0.01) }));   // v7.10.0: one of their own, by name (claim.js)
  }
  if (s.title >= 4 && BL.sworn) { const sw = BL.sworn(s).filter(id => s.realm.hold[id].lord); if (sw.length) { const id = pick(s, sw), Lr = s.realm.hold[id].lord; L.push(kidMatch(s, k, { lord: id, surname: Lr.house || pick(s, C.MINOR_SURNAMES), rel: `${Lr.name}'s ${k.sex === "f" ? "son" : "daughter"}`, dowry: 60 })); } }
  if (L.length < 2) L.push(kidMatch(s, k, { surname: pick(s, C.MINOR_SURNAMES), rel: chance(s, 0.5) ? "of a hedge knight's family" : "of a rich wool merchant's family", dowry: 30 }));
  k.mx = { y: yr, list: L };
  return L;
};
BL.kidWay = (s, k) => (BL.heir(s) === k) ? "in" : (k.way || (k.sex === "f" ? "out" : "in"));
BL.setKidWay = (s, id, w) => { const k = BL.kidById(s, id) || (BL.sibById && BL.sibById(s, id)); if (k && BL.heir(s) !== k && (w === "in" || w === "out")) k.way = w; return ""; };
BL.kidMatchInfo = function (s, k, m) {
  if (BL.kidAge(s, k) < C.WED_AGE || m.age < C.WED_AGE) return { ok: false, why: "Both must be eighteen." };
  const way = BL.kidWay(s, k), cost = way === "out" ? m.dowry : 0, gain2 = way === "in" ? m.dowry : 0;
  if (m.house) { const W = s.realm.houses[m.house]; if (!W || W.war) return { ok: false, why: "At war with you.", way, cost, gain: gain2 };
    const need = BL.matchNeed ? BL.matchNeed(s) - 10 : 0; if (W.op < need - 30) return { ok: false, why: `House ${C.HOUSES[m.house].name} thinks too little of you (${Math.round(W.op)}).`, way, cost, gain: gain2 };
    const extra = W.op < need ? Math.round((need - W.op) * 20) : 0; return { ok: true, way, cost: cost + extra, gain: gain2, extra }; }
  if (m.lord) { const r = s.realm.hold[m.lord]; if (!r || r.liege !== "you" || !r.lord) return { ok: false, why: "That family is no longer sworn to you.", way, cost, gain: gain2 }; }
  return { ok: true, way, cost, gain: gain2 };
};
BL.wedKid = function (s, id, mid) {
  const k = BL.kidById(s, id) || (BL.sibById && BL.sibById(s, id)); if (!k || !k.alive) return "";   // v3.0.6: brothers and sisters marry too
  const m = BL.kidMatches(s, k).find(x => x.id === +mid); if (!m) return "That match is off the table.";
  const I = BL.kidMatchInfo(s, k, m); if (!I.ok) return I.why;
  if (I.cost > s.gold) return `The dowry is ${fmt(I.cost)} gold.`;
  return BL.finishMarriage(s,k,m,I);
};
BL.finishMarriage = (s, k, m, I) => finishMarriage(s, k, m, I);
function finishMarriage(s,k,m,I) {
  s.gold += I.gain - I.cost; k.mx = null;
  const D = s.dyn; D.ties = D.ties || [];
  let t;
  if (I.way === "out") {
    k.out = 1; k.wedHouse = m.house || null; k.wedName = m.house ? null : m.surname; k.married = { name: m.name, house: m.house || null, lord: m.lord || null, since: s.turn };
    if (D.heir === k.id) D.heir = null;
    t = `${k.name} marries ${m.name}${m.rel ? `, ${m.rel}` : ""}, and goes to live as one of them ${I.cost > 0 ? ` (dowry -${fmt(I.cost)} gold)` : ""}. ${cap(he(k))} leaves your line of succession, but not your heart.`;
  } else {
    k.spouse = { id: m.id, name: m.name, sex: m.sex, age: m.age, house: m.house || null, traits: m.traits, skill: m.skill, bond: m.bond, knows: 0, known: [], since: s.turn, focus: "court" }; if (m.lord) k.spouse.lordId = m.lord;   // v7.10.2: whose family they came from
    t = `${m.name}${m.rel ? `, ${m.rel},` : ""} marries ${k.name} and comes to live in your hall${I.gain ? ` (dowry +${fmt(I.gain)} gold)` : ""}${I.cost ? ` (-${fmt(I.cost)} gold to smooth it)` : ""}.`;
  }
  if (m.house) { const W = s.realm.houses[m.house]; W.op = clamp(W.op + 20, -100, 100); W.truce = Math.max(W.truce || 0, s.turn + 8); if (!D.ties.includes(m.house)) D.ties.push(m.house); t += ` House ${C.HOUSES[m.house].name} is your kin now.`; }
  if (m.lord) { const L = s.realm.hold[m.lord].lord; L.op = clamp(L.op + 20, 0, 100); if (!L.traits.includes("loyal")) L.traits.push("loyal"); t += ` ${L.name} is family now.`; const r = s.realm.hold[m.lord]; if (r.trouble && r.trouble.kind === "rebel") { r.trouble = null; L.grudge = 0; t += ` ${cap(he(L))} sends ${L.sex === "f" ? "her" : "his"} men home the same week, and the gates of ${C.HOLDINGS[m.lord].name} are open for the wedding.`; } }   // v6.0.0: a wedding ends it
  if (k.sib) { k.resent = Math.max(0, (k.resent || 0) - 25); t += ` Your ${k.sex === "f" ? "sister" : "brother"} thanks you for it.`; }
  chron(s, `${k.name} married ${m.name}${m.house ? ` of House ${C.HOUSES[m.house].name}` : ""}.`, true);
  if (BL.news) BL.news(s, `${k.name} of House ${s.house ? s.house.name : BL.heroName(s)} weds ${m.name}.`);
  return t;
};
// houses your children married into count as kin: they may send men when you call the banners
const _ally = BL.isAlly;
BL.isAlly = (s, h) => (_ally ? _ally(s, h) : false) || !!(s.dyn && (s.dyn.ties || []).includes(h) && s.realm.houses[h] && !s.realm.houses[h].war);
// v1.4.3: houses your children married into answer the banners too (half what in-laws by your own marriage send)
const _mu2 = BL.muster;
BL.muster = function (s) {
  const out = _mu2 ? _mu2(s) : []; const T = (s.dyn && s.dyn.ties) || [];
  for (const h of T) { if (out.some(x => x.ally && x.name.includes(C.HOUSES[h].name)) || !s.realm.houses[h] || s.realm.houses[h].war || s.realm.houses[h].op < 50 || (BL.crownHouse && BL.crownHouse(s, h)) || !BL.houseStrength) continue;
    const n = Math.round(BL.houseStrength(s, h) * 0.04); if (n > 0) out.push({ from: C.HOUSES[h].seat, name: `House ${C.HOUSES[h].name} (your child's kin)`, lord: null, men: n, full: n, q: C.HOUSES[h].q || 1, op: 100, answer: "comes", cost: 0, turn: 0, harvest: false, ally: 1 }); }
  return out;
};
const rankOfXp = xp => { let r = 0; for (let i = 0; i < C.SWORD_XP.length; i++) if (xp >= C.SWORD_XP[i]) r = i; return r; };
/* v1.4.2 (Renzio): step down while you live, once your heir is grown. You retire to the hall; the lords grumble a little. */
BL.canStepDown = function (s) {
  initDyn(s); const k = BL.heir(s);
  if (!k) return "You have no heir.";
  if (BL.kidAge(s, k) < C.ADULT) return `${k.name} is not yet of age.`;
  if (s.pending || s.dead || (s.flow && s.flow !== "act")) return "Not now.";
  if (s.siege) return "Not in the middle of a siege.";
  return "";
};
BL.stepDown = function (s) {
  const why = BL.canStepDown(s); if (why) return why;
  const D = s.dyn, k = BL.heir(s), H = s.hero, title = BL.deathTitle(s, "stepped down");
  const R0 = D.rulers[D.rulers.length - 1]; if (R0) Object.assign(R0, { to: s.turn, died: "Stepped down", age: H.age, title, peak: BL.titleName(s) });
  if (D.elder && !D.elder.dead) (D.olders = D.olders || []).push(D.elder);   // an elder still alive keeps living in the hall
  D.elder = { name: H.name, sex: H.sex, title, age: H.age, since: s.turn, ...(H.f ? { f: H.f } : {}) };
  // v1.5.3 (Renzio chose "undying elder in the crypt"): a Lich who steps down never dies of age; they teach the art from below
  if (H.lich) Object.assign(D.elder, { lich: 1, necro: H.necro || 0 });
  chron(s, H.lich ? `${H.name} ${title} stepped down and went down into the crypt beneath the hall, where the undying wait.` : `${H.name} ${title} stepped down at ${H.age}.`, true);
  succeed(s, k, "Stepped down", title, true);
  return `${k.name} rules now.`;
};
function lichElder(s, E) {
  const top = Math.min(E.necro || 0, C.ART_XP[5]);
  // the ruler: if they have the art, the Lich below teaches them, up to what the Lich knows
  if (s.origin && (s.hero.necro || 0) < top) X.addNecro(s, Math.min(20, top - s.hero.necro));
  // children who know the secret learn from them too
  for (const k of BL.kids(s)) if (k.knows && s.origin && (k.necro || 0) < Math.min(top, C.ART_XP[4])) k.necro = Math.min(top, C.ART_XP[4], (k.necro || 0) + 10);
  // and sometimes the realm hears whispers about what lives under your hall
  if (!(s.crown && s.crown.revealed) && E.told !== "dream" && chance(s, 0.06)) say(s, `Servants won't go below the hall after dark. They say someone down there still talks. ${gain(s, { suspicion: 3 })}.`);
}
function elderSeason(s) {
  for (const O of (s.dyn && s.dyn.olders) || []) { if (O.dead) continue; if (s.season === 0) O.age++; if (chance(s, O.age > 60 ? (O.age - 55) * 0.006 : 0.002)) { O.dead = 1; chron(s, `${O.name} ${O.title} died in the hall, aged ${O.age}.`, true); } }
  const E = s.dyn && s.dyn.elder; if (!E || E.dead) return;
  if (s.season === 0) E.age++;
  if (E.lich) { lichElder(s, E); return; }
  if (chance(s, E.age > 60 ? (E.age - 55) * 0.006 : 0.002)) { E.dead = 1; chron(s, `${E.name} ${E.title} died in the hall, aged ${E.age}.`, true); say(s, `${E.name} ${E.title}, who ruled before you, died quietly in the hall at ${E.age}.`); }
}
BL.onDeath = function (s, cause) {
  initDyn(s); const D = s.dyn, k = BL.nextInLine(s);
  const title = BL.deathTitle(s, cause), old = s.hero.name;
  const R0 = D.rulers[D.rulers.length - 1]; if (R0) Object.assign(R0, { to: s.turn, died: cause, age: s.hero.age, title, peak: BL.titleName(s) });
  if (!k) return false;   // the line ends
  chron(s, `${cause.replace(/,? at \d+$/, "")}. ${old} ${title} was ${s.hero.age}.`, true);
  succeed(s, k, cause, title);
  return true;
};
// v7.0.0: whoever takes the house gives up every other place they had: their own keep, a seat at the council, a Pillar's oath, a faction's hopes
function clearPosts(s, k, lines) {
  const K = s.court, R = s.realm, first = n => BL.given(n), mine = p => p && p.kin && first(p.name) === first(k.name) && p.sex === k.sex;
  if (R) for (const id in R.hold) { const r = R.hold[id], L = r.lord; if (k.landed !== id || !mine(L)) continue;
    if (r.liege === "you") { r.lord = null; r.gar = Math.max(r.gar || 0, 60); lines.push(`${k.name} was lord of ${hm(id)}. It comes back to the house with ${him(k)}.`); } else { r.lord = BL.genLord(s, id, {}); lines.push(`${k.name} leaves ${hm(id)} to somebody else to hold.`); } }
  delete k.landed;
  if (K) { for (const seat in K.seats) if (K.seats[seat] && K.seats[seat].kin === k.id) { K.seats[seat] = null; lines.push(`The ${BL.seatName(s, seat).toLowerCase()}'s chair is empty. ${cap(he(k))} was in it.`); }
    const w = K.wall.find(w => w.sibId === k.id); K.wallC = (K.wallC || []).filter(w => w.sibId !== k.id);
    if (w) { K.wall = K.wall.filter(x => x !== w); if (s.dep) (s.dep.fell = s.dep.fell || []).push(w.id); k.own = w.arms || null; for (const b in (s.crown && s.crown.blades) || {}) if (s.crown.blades[b].at === "pil:" + w.id) s.crown.blades[b].at = "you";
      if (BL.bookSync) { const pg = BL.bookSync(s).find(x => x.id === w.id); if (pg) pg.end = { d: BL.date(s), t: "Laid down the oath, and took up the house.", died: 0 }; } if (BL.arrangePosts) BL.arrangePosts(s); lines.push("There's an empty place among the Pillars."); } }
  if (s.dep && s.dep.factions) s.dep.factions = s.dep.factions.filter(F => !(F.kind === "claimant" && F.kid === k.id));
  k.seated = 0; k.held = null; k.ward = null; k.betrothed = null;
}
function succeed(s, k, cause, title, retire) {
  const D = s.dyn, H = s.hero, oldName = H.name, wasLaw = BL.lawHeir(s), K = s.court, R = s.realm, sib = BL.isSib(s, k), rel = H.sex === "f" ? "sister" : "brother", passed = BL.artPasses(s, k), own = !!(k.knows || k.edu === "arts");   // sib, v7.0.0: a brother or sister, not a child. rel: what the dead ruler was to them
  const lines = [retire ? `${oldName} ${title} steps down, and gives the house to ${k.name}.` : `${oldName} ${title} is dead. ${cause}.`];
  if (!k.grown) BL.growKid(s, k);
  if (sib) lines.push(`There's no child left to follow ${him(H)}. The house goes to ${his(H)} ${k.sex === "f" ? "sister" : "brother"}.`);
  if (k.out) { k.out = 0; k.back = s.turn; lines.push(`${k.name} comes home from ${k.cloth ? "the Church" : k.wedHouse && C.HOUSES[k.wedHouse] ? `House ${C.HOUSES[k.wedHouse].name}` : "a marriage"} to take up the house: there is no one else.`); k.wedHouse = null; k.wedName = null; }   // v1.4.3
  const IN = BL.inheritPreview(s, k);   // v1.4.2 (Renzio): the blood carries some of the parent's skill
  clearPosts(s, k, lines);
  const minor = BL.kidAge(s, k) < C.ADULT, knows = sib ? passed : own;
  // the new hero
  const nh = { born: k.born, name: k.name, sex: k.sex, age: BL.kidAge(s, k), bg: H.bg, stats: Object.assign({}, k.pot), traits: k.traits.slice(), hp: 0, mana: 0,
    sword: IN.sword, necro: 0, lore: 0, lorePts: 0, gen: IN.gen, wounds: 0, weapon: H.weapon, armour: H.armour, kills: 0, mind: -1, lich: 0 };
  if (k.cm) nh.cm = k.cm; if (k.build) nh.build = k.build;   // v1.8.21: the heir keeps the build they grew up with
  if (BL.swordRank && C.RANKS[rankOfXp(IN.sword)] && IN.sword >= C.SWORD_XP[2]) lines.push(sib ? `${k.name} is no stranger to a blade: sword ${C.RANKS[rankOfXp(IN.sword)]}.` : `${k.name} has ${his(k)} parent's eye with a blade: sword ${C.RANKS[rankOfXp(IN.sword)]}.`);
  if (k.knighted) nh.knight = { year: k.knightY || s.year, by: k.knightBy || oldName, how: "kin" }; if (k.own) nh.arms = k.own;   // what they won themselves stays theirs
  for (const st of C.STATS) nh.stats[st] = clamp(Math.round(nh.stats[st]), 3, 20);
  if (s.origin && knows) {
    nh.necro = IN.necro; nh.lore = sib ? (k.lore || (k.edu === "arts" || k.necro > 0 ? 1 : 0)) : Math.max(1, Math.floor(H.lore / 2)); nh.lorePts = C.LORE_NEED[nh.lore];   // a brother's books don't read themselves to you
    if (H.mind >= 0 && k.edu === "arts" && !sib) nh.mind = 0;
  }
  if(k.apprenticeship)nh.apprenticeship={...k.apprenticeship};
  const steel = BL.heroSword ? BL.heroSword(s) : ""; if (steel) { nh.swordName = steel; lines.push(`${steel} is ${k.name}'s now.`); }
  if (H.weapon >= 2) { if (H.wk) nh.wk = H.wk; nh.sk = BL.ownSword(s).sk; if (H.got != null) nh.got = H.got; if (H.lk) nh.lk = { ...H.lk }; } if (H.armour > 3 && H.look) nh.look = { ...H.look }; if (H.under) nh.under = H.under;   // v7.9.0: the same sword, and it looks the same   // v7.7.1: a sword with a name keeps it
  s.hero = nh; BL.swordsPass(s, k, lines);
  D.usurp = D.liberator = 0; D.regent = null; if (!sib) D.gen++; D.rulers.push({ name: k.name, sex: k.sex, from: s.turn, gen: D.gen, ...(sib ? { sib: 1 } : {}), ...(k.f ? { f: k.f } : {}) });
  // the secret and the Hollow
  if (s.origin && !knows) {
    s.origin = null; s.originBy = null; const n = BL.hollowCount(s);
    s.hollow = { skeleton: 0, ghoul: 0, deathknight: 0, creatures: [], dkNames: [] };
    if (n && sib) lines.push(own ? `Whatever ${his(H)} ${k.sex === "f" ? "sister" : "brother"} knows, the Hollow was ${oldName}'s. ${fmt(n)} dead go back to the earth, and nobody gives the order.` : `${k.name} never knew what ${his(k)} ${rel} was. ${fmt(n)} dead in the Hollow go back to the earth.`);
    else if (n) lines.push(`${k.name} never knew what ${his({ sex: D.rulers[D.rulers.length - 2].sex })} parent was. ${fmt(n)} dead in the Hollow go back to the earth.`);
    if (s.companion && s.companion.alive) { s.companion.alive = false; lines.push(s.origin === null && s.companion.name === "the Pale Envoy" ? own ? "The Pale Envoy leaves the funeral early. It was made with one of you, and it ends with one of you." : "The Pale Envoy leaves the funeral early and isn't seen again. The pact dies with a bloodline that doesn't know it." : `${s.companion.name} leaves the funeral early and isn't seen again.`); }
    if (s.night) s.night.unlocked = 0;
    s.suspicion = /Burned/.test(cause) ? 35 : Math.round(s.suspicion * 0.2);
  } else if (s.origin) {
    // trim the Hollow to what the heir can hold
    const cap2 = BL.dominion(s); let trimmed = 0;
    const kept = []; if (BL.syncDK) BL.syncDK(s); trimmed = trimHost(s, cap2, kept); if (kept.length) s.hollow.asleep = (s.hollow.asleep || []).concat(kept);
    lines.push(`${k.name} knows the secret, and the Hollow answers ${him(k)}${trimmed ? `, ${trimmed > kept.length ? `though ${fmt(trimmed - kept.length)} of the dead go back to the earth` : ""}${kept.length ? `${trimmed > kept.length ? ", and " : "though "}${kept.length === 1 ? kept[0].name : `${fmt(kept.length)} with names of their own`} ${kept.length > 1 ? "lie" : "lies"} down to wait until ${he(k)} can hold them` : ""}` : ""}.`);
    if (s.origin === "pact" && !(BL.envoyGone && BL.envoyGone(s))) lines.push(`The Pale Envoy stands at the back of the funeral and bows to ${k.name}. The pact was made with the blood, not with one of you.`);   // v1.6.9
    if (s.companion && s.companion.alive) s.companion.bond = Math.round(s.companion.bond * 0.6);
    if (s.night && s.night.unlocked) { s.night.unlocked = 0; lines.push("The masked rider is never seen again."); }
    s.suspicion = Math.round(s.suspicion * 0.5);
  }
  s.hero.hp = BL.maxHp(s); s.hero.mana = BL.maxMana(s);
  const rn0 = Math.round(s.renown); s.renown = Math.round(s.renown * 0.5); s.infamy = Math.round(s.infamy * 0.5);
  if (rn0 >= 40) lines.push(`Half of the name was ${oldName}'s and not the house's: renown ${fmt(rn0)}, now ${fmt(s.renown)}.`);   // v5.7.0: said, not found out
  if (/Burned/.test(cause)) s.infamy += 10;
  const passes = lines.length;   // v6.0.0: who died, what passes on, who came: three paragraphs, not one grey block
  // the spouse becomes the dowager; their house is still kin
  if (s.intr && s.intr.spouse && s.intr.spouse.dead) { s.intr.spouse = null; D.dowager = null; }
  if (s.intr && s.intr.spouse) { const p = s.intr.spouse; D.dowager = { name: p.name, house: p.house, ...(p.f ? { f: p.f } : {}), ...(sib ? { of: rel } : {}) }; if (p.house && R.houses[p.house]) R.houses[p.house].op = clamp(R.houses[p.house].op + 5, -100, 100); s.intr.spouse = null; if (BL.refreshMatches) BL.refreshMatches(s); }
  if (k.spouse && s.intr && !s.intr.spouse) { s.intr.spouse = Object.assign({}, k.spouse, { since: k.spouse.since || s.turn }); lines.push(`${k.spouse.name} stands beside ${him(k)}.`); }   // v1.4.3
  // brothers and sisters
  const sibs = (sib ? D.sibs : D.kids).filter(x => x !== k);   // v7.0.0: a brother's brothers are still there
  D.dead = D.dead.concat(D.kids.filter(x => !x.alive).map(x => ({ name: x.name, gen: sib ? D.gen : D.gen - 1, ...(x.f ? { f: x.f } : {}) })));   // the dead ruler's children, by the dead ruler's number
  D.sibs = sib ? sibs : sibs.filter(x => x.alive).map(x => Object.assign(x, { sib: 1 }));
  D.kids = []; D.heir = null;
  // the people around the throne
  const drop = minor ? 15 : retire ? 4 : 8;
  if (R) for (const id of BL.sworn(s)) R.hold[id].lord.op = clamp(R.hold[id].lord.op - drop + (k.traits.includes("silver") ? 4 : 0), 0, 100);
  if (K) { for (const c of Object.values(K.seats)) if (c) { c.op = clamp(c.op - 6, 0, 100); if (c.knows && !knows) c.knows = 0; } for (const w of K.wall) { w.bond = Math.round(w.bond * 0.5); w.knows = knows ? w.knows : 0; } }
  for (const c of s.companies) if (c.captain) c.captain.bond = Math.round((c.captain.bond || 20) * 0.6);
  if (s.crown && !s.crown.revealed) { if (k.edu === "faith" || k.traits.includes("pious")) s.crown.church.gift += 10; }
  if (minor) { D.regent = { until: k.born + C.ADULT * 4, who: D.dowager ? D.dowager.name : K && K.seats.hand ? K.seats.hand.name : "your council" }; lines.push(`${k.name} is only ${s.hero.age}. ${D.regent.who} rules as regent until ${he(k)} comes of age, and your lords are uneasy.`); }
  // a passed-over child
  const rival = wasLaw && wasLaw !== k && wasLaw.alive ? wasLaw : sibs.find(x => x.alive && !x.exiled && x.resent >= 40);
  if (rival) { rival.resent = Math.max(rival.resent, 50); s.queue.push("sibling_claim:" + rival.id); }
  if (BL.onSucceed) BL.onSucceed(s, lines);   // v1.8.3: puppets wake, or wait for the heir's touch
  D.lastSucc = { lines, cut: passes, from: oldName, title, to: k.name, ...(sib ? { sib: rel } : {}) };
  // clear the stage, as death does
  s.pending = null; s.stack = []; s.queue = s.queue.filter(q => /^(sibling_claim|debts_heir$|kept_heir|roll_call$)/.test(q)); s.plan = null;
  if (s.flow === "dead") s.flow = "act";
  X.openEvent(s, "succeeded");
  s.stop = s.stop || "event";
  chron(s, `${k.name} became head of House ${s.house ? s.house.name : BL.heroName(s)}.`, true); if (steel) chron(s, `${steel} passed to ${k.name}.`);
}
BL.sibById = (s, id) => s.dyn && (s.dyn.sibs || []).find(x => x.id === +id);

/* ================= telling the secret, and the Lich's door ================= */
BL.tellSecret = function (s, id) {
  const k = BL.kidById(s, id); if (!k || !k.alive || !s.origin) return "";
  if (k.knows) return `${k.name} already knows.`;
  if (BL.kidAge(s, k) < 12) return `${k.name} is too young to keep it.`;
  const p = clamp(0.35 + k.love / 150 + (k.blood ? 0.2 : 0) - (k.traits.includes("pious") || k.edu === "faith" ? 0.35 : 0) + s.hero.stats.presence * 0.01, 0.05, 0.95);
  if (chance(s, p)) { k.knows = 1; k.love = clamp(k.love + 5, 0, 100); return `You tell ${k.name} everything. ${k.blood ? `${cap(he(k))} isn't even surprised. "I hear them too."` : `${cap(he(k))} is quiet a long time, and then asks to see.`} When you die, the Hollow can pass to ${him(k)}.`; }
  k.love = clamp(k.love - 25, 0, 100); k.knows = 1; k.horror = 1;
  return `${k.name} hears you out, white-faced, and leaves without a word. ${cap(he(k))} knows now, and wishes ${he(k)} didn't. ${gain(s, { suspicion: 5 })}.`;
};
// v1.5.3 (Renzio): one undying at a time. While a Lich waits in the crypt the gift is theirs, and the ruler can ask for it.
BL.lichElder = s => { const E = s.dyn && s.dyn.elder; return E && E.lich && !E.dead ? E : null; };
BL.canLich = s => !!s.origin && BL.artRank(s) >= 5 && !s.hero.lich && !BL.lichElder(s);
C.LICH_DUST_AGE = 80;   // an elder older than this crumbles the moment the gift leaves them
BL.canTakeGift = s => { const E = BL.lichElder(s); if (!E) return "No one holds the gift."; if (!s.origin) return "You don't have the art. The gift won't take."; if (BL.artRank(s) < 5) return "Needs necromancy S, same as the door. The one below can teach you."; if (s.hero.lich) return "You already have it."; if (s.pending || s.dead || (s.flow && s.flow !== "act")) return "Not now."; return ""; };
BL.takeGift = function (s) {
  const why = BL.canTakeGift(s); if (why) return why;
  const E = BL.lichElder(s); E.lich = 0; E.gaveAt = s.turn;
  s.hero.lich = 1; s.hero.lichAt = s.turn;
  if (E.age >= C.LICH_DUST_AGE || E.risen) {   // v8.0.0: somebody who has already died has nothing to go back to
    E.dead = 1; chron(s, `${E.name} ${E.title} gave the undying gift to ${BL.heroName(s)}, and crumbled to dust in the crypt, ${E.age} years old.`, true);
    return `You go down into the crypt and ask. ${E.name} puts a cold hand on your chest, and your heart stops, and you go on. ${E.name} smiles, and is dust before the smile is finished: ${E.age} years caught up in a breath. You will not age again. You will have no more children.`;
  }
  chron(s, `${E.name} ${E.title} gave the undying gift to ${BL.heroName(s)}, and came up out of the crypt mortal again, at ${E.age}.`, true);
  return `You go down into the crypt and ask. ${E.name} puts a cold hand on your chest, and your heart stops, and you go on. ${E.name}'s own heart starts again, slow and old: ${E.age}, mortal, and glad of the sun. You will not age again. You will have no more children.`;
};
BL.openLichDoor = function (s) {
  if (!BL.canLich(s)) return "";
  s.hero.lich = 1; s.hero.lichAt = s.turn;
  chron(s, `${BL.heroName(s)} opened the Lich's door, at ${s.hero.age}.`, true);
  return `You open the last door and walk through it. Your heart stops, and you go on. You will not age again. You will have no more children. And something warm in you is going out, a little more each year.`;
};
function lichSeason(s) {
  if (!s.hero.lich) return;
  for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op - 0.3, 0, 100);
  if (s.companion && s.companion.alive) s.companion.bond = clamp(s.companion.bond - 0.3, 0, 100);
  for (const k of BL.kids(s)) k.love = clamp(k.love - 0.4, 0, 100);
  if (s.crown && !s.crown.revealed) s.crown.church.gift -= 0.5;
  if (s.season === 0) { gain(s, { suspicion: 3 }); if (chance(s, 0.25)) s.queue.push("lich_hunt"); }
}
/* ================= each season ================= */
function dynSeason(s) {
  initDyn(s); const D = s.dyn;
  const p = BL.spouse && BL.spouse(s);
  if (p && !p.dead && s.season === 0) { p.age = (p.age || 25) + 1; if (p.age > 55 && chance(s, (p.age - 53) * 0.015)) { p.dead = 1; s.queue.push("spouse_died:age"); } }
  if (D.regent && s.hero.born == null) {
    s.hero.born = D.regent.until - C.ADULT * 4;
    s.hero.age = Math.floor((s.turn - s.hero.born) / 4);
  }
  births(s);
  schooling(s);
  grownTraining(s);
  elderSeason(s);
  lichSeason(s);
  if (D.regent && s.turn >= D.regent.until) { say(s, `${s.hero.name} is of age, and the regency ends.`); D.regent = null; }
  for (const x of D.sibs || []) if (x.alive && x.resent >= 70 && s.season === 2 && chance(s, 0.15) && !s.queue.some(q => /^sibling_claim/.test(q))) s.queue.push("sibling_claim:" + x.id);
  for (const k of BL.kids(s)) {
    const a = BL.kidAge(s, k);
    if (a < 5 && chance(s, 0.006)) s.queue.push("child_sick:" + k.id);
    if ((s.turn - k.born) / 4 === C.ADULT) s.queue.push("coming_of_age:" + k.id);
    if (k.betrothed && s.realm && (!s.realm.houses[k.betrothed.h] || s.realm.houses[k.betrothed.h].war)) { say(s, `${k.name}'s betrothal to House ${C.HOUSES[k.betrothed.h] ? C.HOUSES[k.betrothed.h].name : "?"} dies with the war between you.`); k.betrothed = null; }
    if (k.betrothed && a >= C.WED_AGE && !k.ward && BL.promiseRipe(s, k)) betrothWed(s, k);   // v3.1.0: the promise kept
    if (k.ward) { const W = s.realm.houses[k.ward]; if (!W || !BL.houseVoice(s, k.ward)) { say(s, `${k.name} comes home: there's nobody left at House ${C.HOUSES[k.ward] ? C.HOUSES[k.ward].name : "?"}'s table to raise them.`); k.ward = null; continue; } if (W.war && !k.warned) { k.warned = 1; s.queue.push("ward_hostage:" + k.id); } if (a >= C.ADULT) { say(s, `${k.name} comes home from House ${C.HOUSES[k.ward].name}, grown.`); k.wardOf = k.ward; k.ward = null; } }
    if (a >= C.ADULT && D.heir && D.heir !== k.id && k.resent > 0 && k.resent < 100) k.resent = clamp(k.resent + 0.5, 0, 100);
  }
  // wards in your hall
  for (const w of D.wards.slice()) {
    const r = s.realm.hold[w.from]; if (!r || r.liege !== "you" || !r.lord) { D.wards = D.wards.filter(x => x !== w); continue; }
    if (r.lord.op < 25) r.lord.op += 1.5;   // a lord with a child at your table thinks twice
    if (s.turn - w.since >= 32) { D.wards = D.wards.filter(x => x !== w); r.lord.op = clamp(r.lord.op + 10, 0, 100); say(s, `${w.name}, grown at your court, goes home to ${hm(w.from)} as one of yours.`); }
  }
}
const hm = id => C.HOLDINGS[id].name.replace(/^the /, "The ");
const _cos = BL.courtSeason;
BL.courtSeason = function (s) { if (_cos) _cos(s); dynSeason(s); };
BL.dynSeason = dynSeason;
// a lord with a child in your hall won't rise against you
const _troubleOk = BL.startTrouble;
if (_troubleOk) BL.startTrouble = function (s, id, kind) { const r = s.realm.hold[id]; if (kind === "rebel" && !r.unseating && (s.dyn && s.dyn.wards.some(w => w.from === id) || BL.quiet(s, r.lord))) return; return _troubleOk(s, id, kind); };

/* ================= events ================= */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const arg = s => s.evArg && s.evArg[0];
const KID = s => BL.kidById(s, arg(s));
ev({ id: "child_sick", valid: s => !!(KID(s) && KID(s).alive), title: s => `${KID(s).name} is sick`,
  text: s => `A fever. ${KID(s).name} is ${BL.kidAge(s, KID(s)) || "not yet a year"}${BL.kidAge(s, KID(s)) ? " years old" : ""}, and burning. The physicians shake their heads.`,
  choices: s => { const k = KID(s); return [
    { t: "The best physicians in Thalmere", hint: "100 gold. The better chance of the two.", req: s2 => s2.gold < 100 ? "Not enough gold." : null, go(s2, h) { s2.gold -= 100; if (h.chance(s2, 0.6)) return `${k.name} pulls through.`; k.alive = 0; k.died = s2.turn; h.chron(s2, `${k.name} died of a fever, aged ${BL.kidAge(s2, k)}.`, true); return `${k.name} dies before dawn.`; } },
    { t: "Pray", hint: "It costs nothing. The worse chance of the two.", go(s2, h) { if (s2.crown) s2.crown.church.gift += 2; if (h.chance(s2, 0.4)) return `${k.name} pulls through. The priests take the credit.`; k.alive = 0; k.died = s2.turn; h.chron(s2, `${k.name} died of a fever, aged ${BL.kidAge(s2, k)}.`, true); return `${k.name} dies with a priest's hand on ${his(k)} brow.`; } },
    { t: "Hold death back yourself", hint: "Your art. It always works. It leaves a mark.", show: s2 => !!s2.origin && BL.artRank(s2) >= 1, req: s2 => s2.hero.mana < 10 ? "Needs 10 mana." : null, go(s2, h) { s2.hero.mana -= 10; k.blood = true; if (!k.traits.includes("gifted")) k.traits.push("gifted"); k.touched = 1; return `You sit by the bed all night with your hand on ${his(k)} chest, and hold the door shut. ${k.name} wakes in the morning, cold to the touch for a week. ${h.gain(s2, { suspicion: 4 })}.`; } }]; } });
ev({ id: "coming_of_age", news: 1, valid: s => !!(KID(s) && KID(s).alive), title: s => `${KID(s).name} comes of age`,
  text: s => { const k = KID(s); return `${k.name} is sixteen. ${k.edu ? `Years of ${C.EDU[k.edu].name.toLowerCase()} show.` : k.wardOf ? `Fostering at House ${C.HOUSES[k.wardOf].name} shows.` : "Nobody taught them much."} ${traitLine(k)}`; },
  choices: s => [{ t: "Welcome them to your table", go(s2, h) { const k = KID(s2); grow(s2, k); return `${k.name} takes a seat among the grown. ${statLine(k)}`; } }] });
function grow(s, k) {
  if (k.grown) return; k.grown = 1;
  const E = k.edu && C.EDU[k.edu], q = k.eduPts || 0;
  if (E && q >= 4 && chance(s, clamp(q / 8, 0.3, 0.9))) { const t = pick(s, E.traits); if (!k.traits.includes(t)) k.traits.push(t); }
  if (k.wardOf && chance(s, 0.5) && !k.traits.includes("silver")) k.traits.push("silver");
  for (const st of C.STATS) k.pot[st] = Math.round(k.pot[st]);
  const f = clamp(q / 8, 0, 1);   // v1.4.2: a great teacher makes a great pupil (an S-rank Pillar or parent can bring an heir near A)
  k.sword = k.edu === "arms" ? Math.round(80 + q * 25 + (k.tSw || 0) * 0.5 * f) : 20; k.necro = k.edu === "arts" ? Math.round(30 + q * 15 + (k.tArt || 0) * 0.3 * f) : 0; k.gen = k.edu === "rule" ? Math.round(q * 10) : k.edu === "arms" ? Math.round(q * 5) : 0;
}
BL.growKid = grow;
const traitLine = k => k.traits.length ? `${cap(he(k))} is ${k.traits.map(t => C.TRAITS[t].name.toLowerCase()).join(" and ")}.` : "";
const statLine = k => `Might ${k.pot.might}, agility ${k.pot.agility}, arcana ${k.pot.arcana}, will ${k.pot.will}, presence ${k.pot.presence}, cunning ${k.pot.cunning}.`;
ev({ id: "child_talks", valid: s => !!(KID(s) && KID(s).alive), title: s => `${KID(s).name} told a friend`,
  text: s => `${KID(s).name} told the stable-master's boy that ${his(KID(s))} parent can talk to dead people, and showed him a dead mouse that walked. The boy told his father.`,
  choices: s => [{ t: "Pay the family to forget it", hint: "60 gold. Most families keep to it.", req: s2 => s2.gold < 60 ? "Not enough gold." : null, go(s2, h) { s2.gold -= 60; return h.chance(s2, 0.8) ? "A purse, and a long talk with your child." : `They took the purse, and talked anyway. ${h.gain(s2, { suspicion: 8 })}.`; } },
    { t: "Laugh it off: children's stories", hint: "Presence.", go(s2, h) { return h.chance(s2, 0.35 + s2.hero.stats.presence * 0.025) ? "Everyone laughs. Children say such things." : `Not everyone laughs. ${h.gain(s2, { suspicion: 10 })}.`; } }] });
ev({ id: "ward_hostage", valid: s => !!(KID(s) && KID(s).ward), title: s => `${KID(s).name} is a hostage now`,
  text: s => `You're at war with House ${C.HOUSES[KID(s).ward].name}, and your child is in their hall. ${C.HOUSES[KID(s).ward].head} sends word: ${KID(s).name} is well, and will stay well, if you make peace.`,
  choices: s => { const k = KID(s), h0 = k.ward; return [
    { t: "Make peace for your child", go(s2, h) { const W = s2.realm.houses[h0]; BL.endWar(W); W.truce = s2.turn + 8; W.op = Math.max(W.op, 0); k.ward = null; h.chron(s2, `Made peace with House ${C.HOUSES[h0].name} to bring ${k.name} home.`, true); return `Peace, and ${k.name} rides home.`; } },
    { t: "Send someone to steal them back", hint: "Your agents or the Pillars. Risky.", go(s2, h) { if (h.chance(s2, 0.5)) { k.ward = null; return `Your people bring ${k.name} home over the walls at night.`; } k.alive = 0; k.died = s2.turn; h.chron(s2, `${k.name} died a hostage of House ${C.HOUSES[h0].name}.`, true); return `It went wrong. ${k.name} is dead.`; } },
    { t: "Let them hold the child", hint: "They might not harm a ward. Might.", go(s2, h) { if (h.chance(s2, 0.75)) return `${C.HOUSES[h0].head} doesn't harm ${k.name}. Not yet.`; k.alive = 0; k.died = s2.turn; h.chron(s2, `${k.name} was killed by House ${C.HOUSES[h0].name}.`, true); s2.infamy += 0; return `${C.HOUSES[h0].head} sends ${k.name} home in a box.`; } }]; } });
ev({ id: "spouse_died", valid: s => !!(s.intr && s.intr.spouse && s.intr.spouse.dead), title: s => `${s.intr.spouse.name} is dead`,
  text: s => arg(s) === "birth" ? `The birth went wrong. ${s.intr.spouse.name} lived long enough to hold the child.` : `${s.intr.spouse.name} died in ${his(s.intr.spouse)} sleep, old and tired.`,
  choices: s => [{ t: "Mourn", go(s2, h) { const p = s2.intr.spouse; h.chron(s2, `${p.name} died.`, true); s2.dyn.widowed = s2.dyn.widowed || []; s2.dyn.widowed.push({ ...(p.f ? { f: p.f } : {}), name: p.name, house: p.house, died: s2.turn }); if (BL.graveMate) BL.graveMate(s2, p); s2.intr.spouse = null; if (BL.refreshMatches) BL.refreshMatches(s2); return `You bury ${p.name}${p.house ? ` and House ${C.HOUSES[p.house].name} grieves with you` : ""}. In time, you could marry again.`; } },
    { t: "Raise them", hint: "Never alone again. Monstrous, if anyone finds out.", show: s2 => !!s2.origin && BL.artRank(s2) >= 2, go(s2, h) { const p = s2.intr.spouse; s2.intr.spouse = null; s2.dyn.widowed = s2.dyn.widowed || []; s2.dyn.widowed.push({ ...(p.f ? { f: p.f } : {}), name: p.name, house: p.house, died: s2.turn }); return BL.raiseMate(s2, p, h); } }] });
// v7.9.1: at the bedside, or from the grave once you can (graves.js)
BL.raiseMate = function (s, p, h) {
  s.hollow.deathknight = (s.hollow.deathknight || 0) + 1; s.hollow.dkNames = s.hollow.dkNames || []; s.hollow.dkNames.push(p.name);
  const at = p.died != null ? p.died : s.turn; BL.dkWas(s, p.name, { k: "mate", sex: p.sex, h: p.house, y: s.year, wed: p.since != null ? Math.floor((at - p.since) / 4) : null });
  const near = (p.bond || 0) >= 80 ? 2 : (p.bond || 0) >= 60 ? 1 : 0; if (near) { (s.hollow.dkXp = s.hollow.dkXp || [])[s.hollow.dkNames.length - 1] = near; }   // v8.0.0: somebody close to you rises a little stronger
  const w = (s.dyn.widowed || []).slice().reverse().find(x => x.name === p.name); if (w) w.raised = 1; for (const k of BL.kids(s)) k.love = clamp(k.love - 15, 0, 100);
  return `${p.grave ? "You fill it in again, so that nobody will know it's empty." : "The coffin they bury is full of stones."} ${p.name} walks in the Hollow now, and ${near ? `knew your step before you spoke. ${cap(he(p))} rose a little stronger for it` : "doesn't know you"}. ${h.chance(s, p.grave ? 0.35 : 0.6) ? `Somebody noticed. ${h.gain(s, { infamy: 4, suspicion: 6 })}` : h.gain(s, { infamy: 4 })}.`; };

ev({ id: "succeeded", valid: s => !!(s.dyn && s.dyn.lastSucc), title: s => `${s.dyn.lastSucc.from} ${s.dyn.lastSucc.title}`,
  text: s => { const L = s.dyn.lastSucc.lines, n = s.dyn.lastSucc.cut; return n ? [L.slice(0, 1), L.slice(1, n), L.slice(n)].filter(x => x.length).map(x => x.join(" ")).join("\n\n") : L.join(" "); },
  choices: s => [{ t: `Rule as ${s.hero.name}`, go(s2) { const D = s2.dyn; const t = `The lords come to kneel to ${s2.hero.name}, head of House ${s2.house ? s2.house.name : s2.hero.name}. Generation ${D.gen}.`; s2.milestones.v04 = 1; return t; } }] });
// the keep you'd miss least: the poorest you hold yourself, but not your seat, nor the keep the house began in
const giveAway = s => { const H = BL.hearth && BL.hearth(s), L = (BL.grantables ? BL.grantables(s) : []).filter(id => id !== (BL.seatOf && BL.seatOf(s)) && !(H && H.id === id)); return L.sort((a, b) => (BL.prosOf ? BL.prosOf(s, a) - BL.prosOf(s, b) : 0))[0] || null; };
const SIB = s => BL.sibById(s, arg(s)) || BL.kidById(s, arg(s));
ev({ id: "sibling_claim", valid: s => !!(SIB(s) && SIB(s).alive), title: s => `${SIB(s).name} wants more`,
  text: s => { const x = SIB(s); return `${x.name} ${x.sib ? "was passed over, and has been dining with your lords" : "says the law made " + him(x) + " the heir, not you"}. ${cap(he(x))} wants land of ${his(x)} own, or ${he(x)}'ll find lords who'll give ${him(x)} more.`; },
  choices: s => { const x = SIB(s); const done = () => { x.resent = 0; }, G = giveAway(s); return [   // v6.0.0: says which keep, and never the one the family began in
    { t: G ? `Grant ${him(x)} ${hm(G)}` : `Grant ${him(x)} a holding`, hint: G ? `${cap(he(x))}'d be its lord, sworn to you.` : "", show: s2 => !!giveAway(s2), go(s2) { const id = G && giveAway(s2) && BL.grantables(s2).includes(G) ? G : giveAway(s2); const r = s2.realm.hold[id]; r.lord = { name: `${x.sex === "f" ? "Lady" : "Lord"} ${x.name} ${s2.house ? s2.house.name : ""}`.trim(), sex: x.sex, traits: ["loyal"], gen: 3, op: 75, opL: 0, house: s2.house ? s2.house.name : x.name, banner: s2.house ? s2.house.sigil : null, granted: 1, kin: 1, born: BL.bornIn(s2, BL.kidAge(s2, x)) }; { const a = BL.kidAge(s2, x); r.lord.die = Math.max(a + 6, 56 + (a * 7 + r.lord.name.length * 5) % 26); } BL.carry(x, r.lord); done(); x.landed = id; return `${x.name} kneels as lord of ${hm(id)}. Kin, and sworn.`; } },
    { t: "Buy them off", hint: "300 gold.", req: s2 => s2.gold < 300 ? "Not enough gold." : null, go(s2) { s2.gold -= 300; x.resent = 20; return `${x.name} takes the gold. For now.`; } },
    { t: "Send them abroad", hint: "Exile, with a purse. Your lords think you cold.", go(s2) { x.alive = 0; x.exiled = 1; for (const id of BL.sworn(s2)) s2.realm.hold[id].lord.op = clamp(s2.realm.hold[id].lord.op - 2, 0, 100); return `${x.name} takes ship for the free cities. You may never see ${him(x)} again.`; } },
    { t: "Ignore it", go(s2, h) { const sw = BL.sworn(s2); if (sw.length && h.chance(s2, 0.5)) { const id = h.pick(s2, sw); s2.realm.hold[id].lord.op = clamp(s2.realm.hold[id].lord.op - 20, 0, 100); return `${s2.realm.hold[id].lord.name} takes ${x.name}'s side. Opinion of you -20.`; } return `${x.name} sulks.`; } }]; } });
ev({ id: "lich_hunt", valid: s => !!s.hero.lich, title: "They know you don't age",
  text: s => `${BL.heroName(s)} has looked ${s.hero.age - Math.floor((s.turn - s.hero.lichAt) / 4)} for ${Math.floor((s.turn - s.hero.lichAt) / 4)} years. A preacher in the market says what everyone is thinking.`,
  choices: [{ t: "Let them talk", go: (s, h) => `${h.gain(s, { suspicion: 6 })}.` },
    { t: "Wear a little grey in your hair", hint: "Cunning.", go: (s, h) => h.chance(s, 0.3 + s.hero.stats.cunning * 0.03) ? "Powder and a stoop. It helps, for a while." : `It fools no one. ${h.gain(s, { suspicion: 8 })}.` }] });

BL._evmap = null;
/* ================= v3.0.6 (Renzio OK'd, 20 Dec): brothers and sisters do something =================
   They used to sit "at court". Now: marry them into a great house (the same matches and kin as your children), grant them a
   keep (a cadet branch, as before, now from their own row), or knight them as a candidate for your Pillars (kin swear at once). */
const sibRank = x => { const xp = x.sword || 0; let r = 0; while (r < 5 && xp >= C.SWORD_XP[r + 1]) r++; return r; };
BL.sibKnight = function (s, id) {
  const x = BL.sibById(s, id), K = s.court; if (!x || !x.alive || x.out || x.landed) return "";
  if (!K || s.title < 4) return "Only a lord keeps Pillars.";
  if (x.knighted) return `${x.name.split(" ")[0]} is already among your Pillars' candidates.`;
  if (BL.kidAge(s, x) < 16) return "Too young to be knighted.";
  const first = x.name.split(" ")[0], house = s.house ? s.house.name : BL.heroName(s).split(" ").slice(-1)[0];
  K.wallC = K.wallC || []; K.wallC.unshift({ id: K.next++, name: `${x.sex === "f" ? "Dame" : "Ser"} ${first} ${house}`, sex: x.sex, age: BL.kidAge(s, x), sword: Math.max(2, sibRank(x)), skill: Math.max(2, Math.round(((x.pot && x.pot.presence) || 9) / 3)),
    con: "honourable", flaw: "none", conKnown: 1, flawKnown: 1, bond: 70, knows: x.knows || 0, since: s.turn, src: `your ${x.sex === "f" ? "sister" : "brother"}`, kin: 1, sibId: x.id, battles: 0 }); BL.carry(x, K.wallC[0]);
  x.knighted = 1; x.resent = Math.max(0, (x.resent || 0) - 15);
  chron(s, `Knighted ${x.sex === "f" ? "your sister" : "your brother"} ${first}.`);
  return `You knight ${first} in front of the hall. ${x.sex === "f" ? "She" : "He"} can swear to your Pillars whenever a seat is open, and will wait until you say.`;
};

// v3.0.7: a marriage as the price of peace (realm.js BL.peaceTerm): into their house, no dowry
BL.peaceMarry = function (s, k, h) {
  const W=s.realm.houses[h];
  if (!W?.war || !BL.peaceWeds(s).includes(k) || !BL.houseHoldings(s,h).length) return "";
  // The treaty itself supplies consent. No ordinary market offer, dowry or opinion fee.
  const r = BL.realKid(s, h, k, 1), m = kidMatch(s, k, { house: h, rel: `${C.HOUSES[h].head}'s kin`, ...(r ? r.o : {}), dowry: 0 });
  W.op = Math.max(W.op, -20, BL.matchNeed ? BL.matchNeed(s) - 10 : 0);
  k.way = k.sex === "f" ? "out" : "in";
  return BL.finishMarriage(s,k,m,{way:k.way,cost:0,gain:0});
};

/* ================= v3.1.0 (Renzio: "Betrothals") =================
   Promise a child of 3 to 15 to a great house: the house thinks better of you at once (+12), counts as kin (they may send men
   when you call the banners), and won't easily march on you. When the child comes of age the wedding happens (your heir marries
   in; another child goes by their way, in or out). Breaking it is an insult (-35, infamy +3; a proud house may march). If the house
   falls or goes to war with you, the promise dies with it. One betrothal to a house at a time. */
BL.betrothHouses = (s, k) => Object.keys(C.HOUSES).filter(h => houseOk(s, h) && !s.realm.houses[h].war && !C.HOUSES[h].crown && !BL.kids(s).some(x => x !== k && x.betrothed && x.betrothed.h === h));
BL.canBetroth = function (s, k) {
  if (!k || !k.alive || k.out || k.spouse || k.ward) return "Not free to promise.";
  if (k.betrothed) return `Already promised to House ${C.HOUSES[k.betrothed.h] ? C.HOUSES[k.betrothed.h].name : "?"}.`;
  const a = BL.kidAge(s, k); if (a < 3) return "Too young even to promise."; if (a >= C.WED_AGE) return "Grown: find them a match instead.";
  if (s.title < 4) return "Great houses only promise their children to lords.";
  return "";
};
BL.betroth = function (s, id, h, uid) {
  const k = BL.kidById(s, id), why = BL.canBetroth(s, k); if (why) return why;
  if (!BL.betrothHouses(s, k).includes(h)) return "That house won't make the promise now.";
  const W = s.realm.houses[h], need = BL.matchNeed ? BL.matchNeed(s) - 20 : 0; if (W.op < need - 30) return `House ${C.HOUSES[h].name} thinks too little of you (${Math.round(W.op)}).`;
  const p = BL.realChild(s, h, k, uid), nm = p.name;   // v7.10.0: a real child of theirs (claim.js)
  k.betrothed = { h, name: nm, at: s.turn, uid: BL.uid(p) }; p.promised = 1; W.op = clamp(W.op + 12, -100, 100); W.truce = Math.max(W.truce || 0, s.turn + 4);
  const D = s.dyn; D.ties = D.ties || []; if (!D.ties.includes(h)) D.ties.push(h);
  chron(s, `${k.name} was promised to ${nm} of House ${C.HOUSES[h].name}.`, true);
  return `Before witnesses, ${k.name} is promised to ${nm} of House ${C.HOUSES[h].name}. They'll marry when they're both eighteen. House ${C.HOUSES[h].name} is kin now (+12).`;
};
BL.breakBetrothal = function (s, id) {
  const k = BL.kidById(s, id); if (!k || !k.betrothed) return ""; const h = k.betrothed.h, W = s.realm.houses[h]; k.betrothed = null;
  if (s.dyn.ties) s.dyn.ties = s.dyn.ties.filter(x => x !== h || BL.kids(s).some(y => y.married && y.married.house === h) || BL.kids(s).some(y => y.spouse && y.spouse.house === h));
  if (!W) return "The promise is broken."; W.op = clamp(W.op - 35, -100, 100); s.infamy += 3;
  chron(s, `Broke ${k.name}'s betrothal to House ${C.HOUSES[h].name}.`, true);
  if (W.op < -20 && BL.houseStrength(s, h) > BL.yourStrength(s) * 0.4 && !BL.bound(s, h) && chance(s, 0.3) && BL.declareWar) { BL.declareWar(s, h, 0, { k: "insult" }); return `You break the promise. House ${C.HOUSES[h].name} calls it what it is, an insult, and calls its banners.`; }
  return `You break the promise. House ${C.HOUSES[h].name} won't forget it (-35). +3 infamy.`;
};
function betrothWed(s, k) {
  const B = k.betrothed, h = B.h, W = s.realm.houses[h]; k.betrothed = null;
  if (!W || !BL.houseVoice(s, h) || W.war) { { const tx = `${k.name}'s betrothal to House ${C.HOUSES[h] ? C.HOUSES[h].name : "?"} died with ${W && W.war ? "the war between you" : "the house"}.`; say(s, tx); if (BL.yearNote) BL.yearNote(s, "betroth", tx); } return; }
  const q = B.uid != null && BL.promisedOf(s, B), m = kidMatch(s, k, { house: h, name: B.name, rel: `promised since ${k.name.split(" ")[0]} was small`, dowry: 0, promise: 1, ...(q ? { age: BL.ageNow(s, q.born), uid: q.uid } : {}) });
  k.mx = { y: Math.floor(s.turn / 4), list: [m] }; const need = BL.matchNeed ? BL.matchNeed(s) - 10 : 0; W.op = Math.max(W.op, need);
  { const tx = BL.wedKid(s, k.id, m.id); say(s, `The promise kept: ${tx}`); if (BL.yearNote) BL.yearNote(s, "betroth", `The promise kept: ${tx}`); }
}

/* ================= v3.1.0 (Renzio: "Raise your heir by hand") =================
   A child of 6 to 15 can be raised by you, not only a tutor: one of your actions a season, once a child a season. Four ways:
   the yard (sword, might, agility), your council (presence, cunning), riding your lands with you (presence, will, and the lords
   see them), and, if you have the pact, the dark (arcana, will; they may let it slip). Every lesson draws them closer (+4 love).
   Four lessons of one kind and they take on its mark: brave, shrewd, strategist or gifted (if they have room for a trait). */
C.HAND = {
  yard: { name: "The yard", desc: "Sword in hand, with you.", stats: { might: 0.35, agility: 0.35 }, sword: 25, trait: "brave", line: "You put a practice sword in their hand and don't let them stop until the light goes." },
  council: { name: "Your council", desc: "At your side, listening.", stats: { presence: 0.35, cunning: 0.35 }, trait: "shrewd", line: "They sit at your elbow through a whole council, and ask the right question after." },
  lands: { name: "Ride your lands", desc: "The lords see them.", stats: { presence: 0.3, will: 0.3 }, trait: "strategist", lords: 1, line: "You ride the bounds together, keep to keep. The lords meet the child who'll rule them one day." },
  dark: { name: "The dark", desc: "In secret: what you are.", stats: { arcana: 0.45, will: 0.25 }, trait: "gifted", secret: 1, line: "Below the chapel stair, by one candle, you show them what the dead will do for you." }
};
BL.canKidHand = function (s, k) {
  if (!k || !k.alive || k.ward || k.out) return "Not here to teach."; const a = BL.kidAge(s, k);
  if (a < 6) return "Too young yet."; if (a >= C.ADULT) return "Grown.";
  if (k.handT === s.turn) return "You spent time with them this season.";
  if (BL.slotsLeft && BL.slotsLeft(s) < 1) return "No actions left this season.";
  return "";
};
BL.kidHand = function (s, id, kind) {
  const k = BL.kidById(s, id), H = C.HAND[kind], why = BL.canKidHand(s, k); if (why) return why; if (!H) return "";
  if (H.secret && !s.origin) return "";
  BL.used(s).h += 1; k.handT = s.turn; k.hand = k.hand || {}; k.hand[kind] = (k.hand[kind] || 0) + 1;
  for (const st in H.stats) k.pot[st] = clamp(k.pot[st] + H.stats[st], 1, 20);
  if (H.sword) k.sword = Math.min(C.SWORD_XP[3], (k.sword || 0) + H.sword + Math.round((s.hero.sword || 0) * 0.01));
  k.love = clamp((k.love || 60) + 4, 0, 100);
  let t = `${H.line} ${k.name.split(" ")[0]} ${k.love >= 80 ? "would follow you anywhere" : "is closer to you for it"}.`;
  if (H.lords && s.realm) for (const id2 of BL.sworn(s)) if (chance(s, 0.3)) BL.sworn && (s.realm.hold[id2].lord.op = clamp(s.realm.hold[id2].lord.op + 1, 0, 100));
  if (H.secret) { k.knows = 1; if (chance(s, 0.08)) { t += ` ${gain(s, { suspicion: 6 })}: a maid saw the light under the door.`; } }
  if (BL.yearHand) BL.yearHand(s, k, kind);
  if (k.hand[kind] === 4 && !k.traits.includes(H.trait) && k.traits.length < 2 && C.TRAITS[H.trait]) { k.traits.push(H.trait); if (BL.yearNote) BL.yearNote(s, "hand", `${k.name} has it in them now: ${C.TRAITS[H.trait].name.toLowerCase()}.`); t += ` It's in them now: ${C.TRAITS[H.trait].name.toLowerCase()}.`; chron(s, `${k.name} became ${C.TRAITS[H.trait].name.toLowerCase()}, raised by your hand.`); }
  return t;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
