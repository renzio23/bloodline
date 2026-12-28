/* Bloodline v0.7.5: the King's court and the legendary knights (Renzio's calls).
   The King keeps his own Wall (a Lord Commander and five knights) and a council. A handful of legendary knights live
   in the realm: three or four at a time, most of them sworn to a lord or the King. A new one rises about once a
   decade, through the lists or a famous fight; now and then a Halloran of Starcrest rises and carries Embertide.
   You (or your heir) can become one. Winning one over is a rare prize. Loaded after unburied.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
root.BLLG = 1;
const ev = o => E.push(o);
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;

C.EPITHETS = ["the Unbroken", "the Red Lance", "Stormhand", "the Lantern", "Greycloak", "the Quiet Blade", "the Long Shadow", "Ironheart", "the Thornknight", "Ashblade", "the Bell of Harrowgate", "Twice-Crowned", "the Patient", "Swiftwater"];
C.LEGEND_DEEDS = ["won the Harrowgate lists three years running", "held a bridge alone against forty raiders", "has never once been unhorsed", "killed the champion of House Skarde in front of both armies", "walked out of a burning keep carrying their lord", "beat three knights in one afternoon with a broken arm", "won a trial by combat everyone said was lost"];
C.KC_SEATS = { hand: "the King's Right Hand", treasurer: "Treasurer", marshal: "Marshal", spymaster: "Spymaster", justice: "High Justice" };
const LMAX = 7;   // v2.8.7 (Renzio: "make it 7, so my Pillars CAN be made up entirely of legends"; was 4)

/* ================= state ================= */
const knightName = (s, sex) => BL.unlike(s, `${sex === "f" ? "Dame" : "Ser"} ${pick(s, C.NAMES[sex || "m"])} ${pick(s, C.MINOR_SURNAMES)}`, sex);
// v7.0.0: a name that fits the hand. A Halloran fights with a sword, so do you, and whoever already has a weapon is called after that one or none
BL.epithets = (used, p = {}, more = []) => { const own = p.arms && p.arms.kind, hal = p.swordsman || p.halloran || BL.isHalloran(p), L = C.EPITHETS.filter(e => !used.includes(e) && !(hal && /spear|lance/i.test(e)) && !(own && !BL.armsFit({ epithet: e }, own))); return L.concat(["the Bright"], more).filter(e => e === "the Bright" || !used.includes(e)); };
/* v7.10.3 (Renzio: the Starbearer's page crashed): a legend has a conscience, a flaw and a head for command from the day they're made, whoever makes
   them. Only what's missing is filled in, from their own name, so it costs the save no dice and says the same every time. A Halloran is honourable */
const LCON = ["honourable", "honourable", "pragmatic"];
BL.legendWhole = function (l) {
  if (!l || l.at === "hero") return l; let n = 7; for (const c of String(l.name) + "|" + l.id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  if (l.skill == null) l.skill = 4 + n % 4; if (!l.con) l.con = l.halloran ? "honourable" : LCON[(n >>> 5) % 3]; if (!l.flaw) l.flaw = "none"; return l;
};
function newLegend(s, o) {
  const sex = o.sex || (chance(s, 0.15) ? "f" : "m"), used = (s.legends || []).map(l => l.epithet);
  const ep = o.epithet || pick(s, BL.epithets(used, o));
  const l = Object.assign({ id: (s.legendN = (s.legendN || 0) + 1), name: knightName(s, sex), sex, born: s.year - ri(s, 24, 34), sword: 4, epithet: ep, at: "free", deed: BL.freshDeed(s), alive: 1, courted: -99 }, o);
  if (l.spear == null && chance(s, l.at === "h:aurel" ? 0.8 : 0.1)) l.spear = 1;   // v1.1.1: Sunvale's great warriors are mostly spearmen
  return BL.legendKit(s, BL.legendWhole(l));
}
function initLegends(s) {
  if (!s.crown || s.legends) return;
  s.legends = [];
  const lc = newLegend(s, { name: "Ser Edric Vantor", sex: "m", epithet: "the Unbroken", born: s.year - 58, sword: 5, at: "king", deed: "has guarded three kings and never lost a fight in fifty years", lc: 1 });
  s.legends.push(lc);
  s.legends.push(newLegend(s, { name: "Ser Maris Holt", sex: "m", epithet: "the Red Spear", born: s.year - 33, at: "h:aurel", spear: 1, deed: "held the bridge at Goldenfield alone with a spear against forty raiders" }));
  s.legends.push(newLegend(s, { name: "Dame Halla Stane", sex: "f", epithet: "the Long Shadow", born: s.year - 40, at: "h:garrow", deed: "has ridden beyond the Teeth and come back, four times" }));
  if (chance(s, 0.5) && s.crown.blades.embertide && s.crown.blades.embertide.at === "starcrest") s.legends.push(starbearer(s));
  const kc = s.kc = { wall: [], council: {}, lc: lc.id };
  if (s.crown.house === "you") { lc.at = "free"; kc.lc = null; kc.house = "you"; for (const k in C.KC_SEATS) kc.council[k] = councillor(s, 38, 66); return; }   // v7.0.0: a crown that's yours already has no old King's guard round it
  for (let i = 0; i < 5; i++) kc.wall.push({ name: knightName(s, chance(s, 0.15) ? "f" : "m"), born: s.year - ri(s, 24, 50), sword: ri(s, 3, 4) });
  for (const k in C.KC_SEATS) kc.council[k] = councillor(s, 38, 66);
}
function councillor(s, a, b) { const f = chance(s, 0.3); return { name: BL.unlike(s, `${f ? "Lady" : "Lord"} ${BL.freshFirst ? BL.freshFirst(s, f ? "f" : "m") : pick(s, C.NAMES[f ? "f" : "m"])} ${pick(s, C.MINOR_SURNAMES)}`, f ? "f" : "m"), born: s.year - ri(s, a, b) }; }
function starbearer(s) {
  return newLegend(s, { name: BL.unlike(s, `Ser ${pick(s, C.NAMES.m)} Halloran`, "m"), sex: "m", sword: 5, epithet: "the Starbearer", born: s.year - ri(s, 22, 30), at: "starcrest", halloran: 1, deed: "was judged worthy of Embertide by the elders of Starcrest" });
}
BL.initLegends = initLegends;
// v1.3.2: the King's Crownguard (the King's Pillars until v3.2.9) keep a book too: who wore the white cloak, under which King, and for how long
function kingBookSync(s) {
  if (!s.kc) return [];
  const B = s.kc.book = s.kc.book || [], now = BL.kingsWall(s), names = now.map(w => w.name), king = s.crown && s.crown.house != null ? (s.crown.house === "you" ? "you" : (C.HOUSES[s.crown.house] ? `House ${C.HOUSES[s.crown.house].name}` : "")) : "";
  for (const w of now) { let p = B.find(x => x.name === w.name && x.to == null); if (!p) { p = { name: w.name, from: s.year, to: null, king, lc: 0 }; B.push(p); } if (w.lc) p.lc = 1; }
  for (const p of B) if (p.to == null && !names.includes(p.name)) p.to = s.year;
  if (B.length > 60) s.kc.book = B.slice(-60);
  return s.kc.book;
}
BL.kingBook = kingBookSync;
BL.legends = s => { initLegends(s); return (s.legends || []).filter(l => l.alive); };
BL.legendAge = (s, l) => l.at === "hero" && s.hero && l.name === s.hero.name ? s.hero.age : BL.ageNow(s, l.born);
// who they serve, in words
BL.legendWaits = (s, l) => l.at === "you" && !!s.court && !s.court.wall.some(w => w.poolId === l.id || w.legend === l.id) && (s.court.wallC || []).some(w => w.poolId === l.id);
BL.legendServes = (s, l) => BL.legendWaits(s, l) ? "you, waiting for a seat among your Pillars" : l.at === "you" ? "you" : l.at === "king" ? (s.crown && s.crown.house === "you" ? "nobody yet: the old King's Crownguard, waiting for your word" : "the King, in his Crownguard") : l.at === "starcrest" ? "the Hallorans of Starcrest" : l.at.startsWith("h:") ? `House ${HN(l.at.slice(2))}` : l.at.startsWith("m:") ? `House ${l.banner || (C.HOLDINGS[l.at.slice(2)] ? C.HOLDINGS[l.at.slice(2)].minor : "")} of ${C.HOLDINGS[l.at.slice(2)] ? C.HOLDINGS[l.at.slice(2)].name : ""}` : l.at === "hero" ? "they are you" : l.at === "hedge" ? "no lord: a hedge knight" : "no one";
BL.kingsWall = s => { initLegends(s); if (!s.kc) return []; const lc = (s.legends || []).find(l => l.id === s.kc.lc && l.alive && l.at === "king"); return (lc ? [{ name: `${lc.name}, ${lc.epithet}`, lc: 1, legend: 1, born: lc.born, sword: lc.sword }] : []).concat(s.kc.wall.map((w, i) => Object.assign({ lc: !lc && i === 0 ? 1 : 0 }, w))); };

/* ================= the years: legends age, retire, die and rise ================= */
function legendSeason(s) {
  initLegends(s); if (!s.legends || s.season !== 0) return;
  const K = s.crown;
  for (const l of s.legends) {
    if (!l.alive || l.at === "hero") continue;
    const a = BL.legendAge(s, l);
    if (l.at === "you") continue;   // v3.2.9: a legend among your Pillars ages as a Pillar (bonds.js poolSeason)
    if (a >= 64 && chance(s, 0.25)) { l.alive = 0; BL.news && BL.news(s, `${l.name}, ${l.epithet}, has died, aged ${a}. The realm mourns a legend.`); chron(s, `${l.name}, ${l.epithet}, died, aged ${a}.`); if (l.at.startsWith("h:") && BL.houseHist) BL.houseHist(s, l.at.slice(2), `${l.name}, ${l.epithet}, died, aged ${a}.`); continue; }
    if (a >= 58 && !l.retired && chance(s, 0.2)) { l.retired = 1; free(s, l, (chron(s, `${l.name}, ${l.epithet}, laid down the sword, at ${a}.`), 1) && `${l.name}, ${l.epithet}, has laid down ${l.sex === "f" ? "her" : "his"} ${l.at === "king" ? "white cloak in the King's Crownguard" : "sword"}, at ${a}.`); }
  }
  // the Crownguard: an empty Lord Commander's seat goes to the best of the rest; the Wall refills
  if (s.kc && K && !K.vacant && K.house !== "you") {
    const lc = s.legends.find(l => l.id === s.kc.lc); if (!lc || !lc.alive || lc.at !== "king") { const cand = s.legends.find(l => l.alive && l.at === "king"); s.kc.lc = cand ? cand.id : null; }
    s.kc.wall = s.kc.wall.filter(w => BL.ageNow(s, w.born) < 62 || !chance(s, 0.3)); while (s.kc.wall.length < 5) s.kc.wall.push({ name: knightName(s, chance(s, 0.15) ? "f" : "m"), born: s.year - ri(s, 22, 32), sword: ri(s, 3, 4) });
    for (const k in s.kc.council) if (BL.ageNow(s, s.kc.council[k].born) > ri(s, 66, 80)) s.kc.council[k] = councillor(s, 38, 55);
  }
  kingBookSync(s);
  // v2.8.6 (Renzio): when the Starbearer dies, Starcrest names the next worthy Halloran within a few years (outside the four)
  if (!s.legends.some(l => l.alive && l.halloran) && s.crown.blades.embertide && s.crown.blades.embertide.at === "starcrest" && chance(s, 0.3)) {
    const l = starbearer(s); s.legends.push(l); BL.news && BL.news(s, `Starcrest has a new Starbearer: ${l.name}, ${l.deed}.`);
  }
  // v3.2.9: new legends rise in bonds.js poolSeason (always at least seven in the realm; most from small houses)
  heroLegend(s);
}
// a legend set free: retired, or their lord fell. You may offer them a place
function free(s, l, why) {
  l.at = "free"; l.freeAt = s.turn; BL.news && BL.news(s, why);
  if (s.court && BL.wallSeats(s) > s.court.wall.length && s.renown >= 120 && !s.queue.includes("legend_free")) { s.legendOffer = l.id; s.queue.push("legend_free"); }
}
BL.freeLegend = free;
// v6.0.0: nobody living shares a deed while there's another to tell. One roll, as before
BL.freshDeed = s => { const L = C.LEGEND_DEEDS, d = pick(s, L), has = d => (s.legends || []).some(l => l.alive && l.deed === d); if (!has(d)) return d; const i = L.indexOf(d); for (let n = 1; n < L.length; n++) { const x = L[(i + n) % L.length]; if (!has(x)) return x; } return d; };
// you, or your heir: the realm gives you a name when you've earned it
function heroLegend(s) {
  const mine = s.legends.find(l => l.alive && l.at === "hero");
  if (mine && mine.heroName !== s.hero.name) { mine.alive = 0; }
  if (s.legends.some(l => l.alive && l.at === "hero")) return;
  if (BL.swordRank(s) >= 5 && s.renown >= 250 && s.legends.filter(l => l.alive).length < LMAX + 1) {
    const used = s.legends.map(l => l.epithet), ep = pick(s, BL.epithets(used, { swordsman: 1 }));
    s.legends.push({ id: (s.legendN = (s.legendN || 0) + 1), name: s.hero.name, heroName: s.hero.name, sex: s.hero.sex, born: BL.bornIn(s, s.hero.age), sword: BL.swordRank(s), epithet: ep, at: "hero", deed: "rose from nothing to carry a house", alive: 1 });
    s.hero.epithet = ep; sys(s, `[SYSTEM] The realm has a name for you: ${s.hero.name}, ${ep}.`); chron(s, `The realm began to call ${s.hero.name} "${ep}". A legend in their own time.`, true);
    gain(s, { renown: 15 }); if (s.pop) s.pop.fav = clamp(s.pop.fav + 4, 0, 100);
  }
}

/* ================= winning one over ================= */
BL.courtLegendOdds = function (s, l) {
  if (!l || !l.alive || ["you", "hero", "free"].includes(l.at)) return 0;
  let p = 0.04 + Math.min(0.12, s.renown / 4000) + (s.title >= 6 ? 0.05 : 0);
  if (l.at.startsWith("h:")) { const W = s.realm.houses[l.at.slice(2)]; if (W && W.war) p += 0.04; if (W && W.op >= 50) p -= 0.03; }
  if (l.at === "king") p *= 0.5;
  if (l.halloran) p *= BL.bladesAt(s, "you").includes("embertide") || (s.realm.hold.starcrest && s.realm.hold.starcrest.liege === "you") ? 0.5 : 0.2;
  return clamp(p, 0.01, 0.25);
};
BL.canCourtLegend = (s, l) => !s.court ? "You have no court." : BL.wallSeats(s) <= s.court.wall.length ? "Your Pillars have no open seat." : s.gold < 300 ? "It costs 300 gold." : s.turn - (l.courted || -99) < 8 ? "You asked in the last two years." : "";
BL.courtLegend = function (s, id) {
  const l = (s.legends || []).find(x => x.id === id); const why = l ? BL.canCourtLegend(s, l) : "No such knight."; if (why) return why;
  s.gold -= 300; l.courted = s.turn;
  if (!chance(s, BL.courtLegendOdds(s, l))) return `${l.name} hears your envoy out, thanks you, and stays where ${l.sex === "f" ? "she" : "he"} is. ${l.halloran ? "A Halloran's oath is to Starcrest first." : "Their oath holds, for now."}`;
  const from = l.at; if (from.startsWith("h:") && s.realm.houses[from.slice(2)]) s.realm.houses[from.slice(2)].op = clamp(s.realm.houses[from.slice(2)].op - 20, -100, 100);
  return joinWall(s, l, `${l.name}, ${l.epithet}, leaves ${BL.legendServes(s, l)} and kneels to you.`);
};
function joinWall(s, l, t) {
  const K = s.court; if (!K || K.wall.length >= BL.wallSeats(s)) return "Your Pillars have no open seat.";
  l.at = "you";
  const w = { id: K.next++, name: `${l.name}, ${l.epithet}`, sex: l.sex, age: BL.legendAge(s, l), sword: l.sword, skill: l.skill || ri(s, 5, 8), con: l.con || (l.halloran ? "honourable" : pick(s, ["honourable", "honourable", "pragmatic"])), flaw: l.flaw || "none",
    conKnown: 1, flawKnown: 0, bond: 30, knows: 0, since: s.turn, src: `a legend of the realm, who ${l.deed}`, capId: null, battles: 0, legend: l.id };
  w.poolId = l.id; l.wallId = w.id; l.skill = w.skill; l.con = w.con; l.flaw = w.flaw; delete l.retired; BL.legendKit(s, l, w);   // v3.2.9; v7.0.0: the same knight on every page
  K.wall.push(w); K.roll.push(w.name); if (s.title >= 6 && !K.wall.some(x => x.keeper)) w.keeper = 1;
  gain(s, { renown: 10 }); if (s.pop) s.pop.fav = clamp(s.pop.fav + 5, 0, 100);
  chron(s, `${l.name}, ${l.epithet}, swore to your Pillars.`, true); const j = t && BL.kinSecond ? BL.kinSecond(s, w) : "";   // v7.6.0: their house may have a chair at your council already (nobody counts it if you never chose it)
  return `${t} The whole realm hears of it. +10 renown.${j}`;
}
ev({ id: "legend_free", manual: 1, valid: s => { const l = (s.legends || []).find(x => x.id === s.legendOffer); return !!(l && l.alive && l.at === "free"); },
  title: "A legend without a lord",
  text: s => { const l = s.legends.find(x => x.id === s.legendOffer); return `${l.name}, ${l.epithet}${l.deed ? `, the knight who ${l.deed}` : ""}, has no oath to keep any more. ${l.sex === "f" ? "She" : "He"} is ${BL.legendAge(s, l)}${BL.legendAge(s, l) >= 45 ? ", slower than once," : ""} and still better than anyone you have. Half the realm is sending letters.`; },
  choices: [
    { t: "Offer a seat among your Pillars", hint: s => `A legend at your side: renown, and the people love it. ${s.renown >= 300 ? "Four in five would say yes to you" : "It's about even: there are older friends with better offers"}. If it's no, you can ask again in a year.${(w => w ? " " + w : "")(BL.kinWarn ? BL.kinWarn(s, { legend: s.legendOffer }) : "")}`, req: s => s.court && BL.wallSeats(s) > s.court.wall.length ? null : "Your Pillars have no open seat.", go(s) { const l = s.legends.find(x => x.id === s.legendOffer); s.legendOffer = null;
      if (!chance(s, s.renown >= 300 ? 0.8 : 0.55)) { l.askT = s.turn; chron(s, `${l.name}, ${l.epithet}, was offered a seat among your Pillars, and said no.`, true); say(s, `${l.name}, ${l.epithet}, said no to a seat among your Pillars. ${l.sex === "f" ? "She" : "He"} serves nobody now; you can ask again in a year, on the Pillars' Legends tab.`); return `No.\n\n${l.name}, ${l.epithet}, thanks you for the letter, and won't come. There were older friends to see first. ${l.sex === "f" ? "She" : "He"} hasn't sworn to anybody else. You can ask again in a year, from the Legends tab of your Pillars.`; }
      return joinWall(s, l, `Yes.\n\n${l.name} rides in with one squire and an old horse, and kneels.`); } },
    { t: "Let them go", hint: "They'll go their own way. You'd find them again on the Pillars' Legends tab.", go(s) { const l = s.legends.find(x => x.id === s.legendOffer); s.legendOffer = null; if (l) chron(s, `${l.name}, ${l.epithet}, was let go ${l.sex === "f" ? "her" : "his"} own way.`); return l ? `${l.name} rides off up the road with no colours on, and seems to like it. If you change your mind, ${l.sex === "f" ? "she" : "he"} can be found.` : ""; } }
  ] });

/* ================= each great house's key people (Renzio: two or three, not a full council) ================= */
C.HOUSE_STAFF = { arms: "Master-at-arms", steward: "Steward", captain: "Captain of the guard" };
function staffPerson(s) { const sex = chance(s, 0.2) ? "f" : "m"; return { name: BL.unlike(s, `${sex === "f" ? "Dame" : "Ser"} ${pick(s, C.NAMES[sex])} ${pick(s, C.MINOR_SURNAMES)}`, sex), sex, born: s.year - ri(s, 28, 52), sword: ri(s, 2, 4) }; }
function initStaff(s) { if (!s.realm) return; for (const k in C.HOUSES) { const W = s.realm.houses[k]; if (!W || W.staff) continue; W.staff = {}; for (const r in C.HOUSE_STAFF) W.staff[r] = staffPerson(s); W.staff.steward.sword = 1; } }
BL.houseStaff = (s, k) => { initStaff(s); return s.realm.houses[k] && s.realm.houses[k].staff; };
function staffSeason(s) {
  if (s.season !== 0 || !s.realm) return; initStaff(s);
  for (const k in C.HOUSES) { const W = s.realm.houses[k]; if (!W || !W.staff) continue;
    for (const r in C.HOUSE_STAFF) { const p = W.staff[r]; if (p.dead || BL.ageNow(s, p.born) > ri(s, 62, 75)) { const why = p.dead ? `${p.name} was killed` : `${p.name} grew too old`; const n = staffPerson(s); W.staff[r] = n; if (BL.houseHist) BL.houseHist(s, k, `${why}; ${n.name} is the new ${C.HOUSE_STAFF[r].toLowerCase()}.`); } } }
}
// turn a house's steward: you see their books for good, and your agents work better against them
BL.canTurnSteward = (s, k) => { const W = s.realm.houses[k]; return !W || !W.staff ? "No one to turn." : W.staff.steward.yours ? "Their steward is already yours." : s.gold < 250 ? "It costs 250 gold." : s.turn - (W.turnTry || -99) < 8 ? "You tried in the last two years." : ""; };
BL.turnSteward = function (s, k) {
  const why = BL.canTurnSteward(s, k); if (why) return why;
  const W = s.realm.houses[k], st = W.staff.steward; s.gold -= 250; W.turnTry = s.turn;
  const p = clamp(0.3 + s.hero.stats.cunning * 0.02 + (s.court && s.court.seats.spymaster ? 0.1 : 0), 0.15, 0.7);
  if (chance(s, p)) { st.yours = 1; W.dug = 1e9; chron(s, `Bought ${st.name}, steward of House ${HN(k)}.`); return `${st.name} takes the purse. From now on you'll see House ${HN(k)}'s books, and your agents will find their doors open.`; }
  W.op = clamp(W.op - 10, -100, 100); return `${st.name} takes the purse to their lord instead. House ${HN(k)} thinks less of you (−10).`;
};
const _mo0 = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key) {
  let p = _mo0(s, type, ref, key); if (!p || !s.realm) return p;
  const t = BL.missionTargets(s, type).find(x => x.key === key), h = t && t.house, W = h && s.realm.houses[h];
  return W && W.staff && W.staff.steward.yours ? clamp(p + 0.1, 0, 0.95) : p;
};
const _hk = BL.houseKnown;
BL.houseKnown = (s, k) => _hk(s, k) || !!(s.realm.houses[k] && s.realm.houses[k].staff && s.realm.houses[k].staff.steward.yours);

/* ================= what they change ================= */
// killing the King or his heir is harder with his Pillars around him
BL.kingWatch = function (s, key) { if (!s.kc || !(key === "king" || key === "heir")) return 0; const w = BL.kingsWall(s); return (Math.min(6, w.length) * 0.02 + (w.some(x => x.legend) ? 0.05 : 0)) * (key === "heir" ? 0.5 : 1); };   // v7.10.1: shadows.js asks too
const _mo = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key) {
  let p = _mo(s, type, ref, key), w = type === "assassinate" && p ? BL.kingWatch(s, key) : 0; return w || p && s.kc && type === "assassinate" && (key === "king" || key === "heir") ? clamp(p - w, 0.03, 0.9) : p;
};
// a house's legend rides as its champion; the Lord Commander stands for Kingsreach
const _sb = X.startBattle;
X.startBattle = function (s, o) {
  const r = _sb.apply(this, arguments); const b = s.pending;
  if (b && b.type === "battle" && o.war && o.war.id && s.realm && s.realm.hold[o.war.id] && s.legends) {
    const id = o.war.id, h = s.realm.hold[id].liege, K = s.crown;
    const l = (id === "kingsreach" && K && K.house !== "you") ? s.legends.find(x => x.alive && x.at === "king" && x.id === (s.kc && s.kc.lc)) || s.legends.find(x => x.alive && x.at === "king")
      : s.legends.find(x => x.alive && x.at === `h:${h}`) || (h === K.house ? s.legends.find(x => x.alive && x.at === "king") : null);
    const ma = !l && C.HOUSES[h] && BL.houseStaff(s, h) ? BL.houseStaff(s, h).arms : null;
    if (ma && !ma.dead && chance(s, 0.5)) { const f = X.foeFrom(s, "knight", 1); b.them.champion = Object.assign(f, { spear: h === "aurel" ? 1 : 0, name: `${ma.name}, master-at-arms of House ${HN(h)}`, hp: 50 + ma.sword * 6, max: 50 + ma.sword * 6, atk: 8 + ma.sword * 1.5, staff: h }); }
    if (l && chance(s, 0.6)) { const f = X.foeFrom(s, "knight", 1); b.them.champion = Object.assign(f, { spear: l.spear ? 1 : 0, name: `${l.name}, ${l.epithet}`, hp: 70 + l.sword * 10, max: 70 + l.sword * 10, atk: 9 + l.sword * 2.2, def: 4 + (l.sword >= 5 ? 1 : 0), deceit: 0.2, legend: l.id }); }
  }
  return r;
};
const _bd = X.DONE.battleDuel;
X.DONE.battleDuel = function (s, r, d) {
  const b = s.pending, ch = b && b.them && b.them.champion; _bd.call(this, s, r, d);
  if (ch && ch.staff && r === "won") { const W = s.realm.houses[ch.staff]; if (W && W.staff) W.staff.arms.dead = 1; }
  if (ch && ch.legend && r === "won") { const l = s.legends.find(x => x.id === ch.legend); if (l && l.alive) { l.alive = 0; s.renown += 15; chron(s, `Killed ${l.name}, ${l.epithet}, a legend of the realm, in single combat.`, true); BL.news && BL.news(s, `${l.name}, ${l.epithet}, has fallen in single combat to ${BL.heroName(s)}.`); if (l.at.startsWith("h:") && BL.houseHist) BL.houseHist(s, l.at.slice(2), `${l.name}, ${l.epithet}, was killed by ${BL.heroName(s)} in single combat.`); } }
};
// when a seat falls to you, its legend is free; when the crown changes hands, the King's Pillars kneel or scatter
function changeSeason(s) {
  if (!s.legends || !s.realm) return;
  // v7.0.0: a house with nothing left can't keep a legend, whoever took it
  for (const l of s.legends) if (l.alive && l.at.startsWith("h:") && C.HOUSES[l.at.slice(2)] && !BL.houseHoldings(s, l.at.slice(2)).length) free(s, l, `House ${HN(l.at.slice(2))} has no hall left to sit in, and ${l.name}, ${l.epithet}, has no lord.`);
  for (const l of s.legends) if (l.alive && l.at.startsWith("m:") && !(s.realm.hold[l.at.slice(2)])) free(s, l, `${l.name}, ${l.epithet}, has no lord now.`);
  for (const l of s.legends) if (l.alive && l.at.startsWith("h:")) { const H = C.HOUSES[l.at.slice(2)]; if (H && s.realm.hold[H.seat] && s.realm.hold[H.seat].liege === "you") free(s, l, BL.houseStand && BL.houseStand(s, l.at.slice(2)) !== "gone" && BL.houseHoldings && BL.headSits && BL.headSits(s, l.at.slice(2)) ? `House ${H.name} kneels to you now, and ${l.name}, ${l.epithet}, has asked leave to choose who to serve next.` : `With ${C.HOLDINGS[H.seat].name.replace(/^the /, "the ")} in your hands, ${l.name}, ${l.epithet}, has no lord.`); }
  const K = s.crown; if (!K) return;
  if (s.kc && s.kc.house !== K.house) {
    s.kc.house = K.house;
  }
  oldGuard(s);
}
// v7.0.0 (Renzio: "legends still show as the King's Crownguard after I'm crowned"): the white cloaks kneel to you or go home at the coronation
// itself, and once for a crown taken before this. It used to wait for a season's end, and forget if nobody had written down who was king before
const cloaks = s => !!(s.kc && s.crown && s.crown.house === "you" && s.title >= 6 && (s.kc.wall.length || (s.legends || []).some(l => l.alive && l.at === "king")));
function oldGuard(s, first) { if (!cloaks(s) || (s.queue || []).includes("kw_kneel") || s.pending && s.pending.id === "kw_kneel") return; s.kc.house = "you"; s.queue = s.queue || []; if (first) s.queue.unshift("kw_kneel"); else s.queue.push("kw_kneel"); }
BL.oldGuard = oldGuard; BL.lordless = changeSeason; BL.oldGuardWaits = cloaks;
const _bkO = BL.becomeKing; BL.becomeKing = function (s) { const r = _bkO.apply(this, arguments); oldGuard(s, 1); if (s.legends && s.realm) changeSeason(s); return r; };
const guardPick = s => { const n = s.court ? BL.wallSeats(s) - s.court.wall.length : 0, lc = s.legends.find(l => l.alive && l.at === "king" && l.id === s.kc.lc); return n < 1 ? [] : (lc ? [{ name: `${lc.name}, ${lc.epithet}`, sword: lc.sword, born: lc.born }] : []).concat(s.kc.wall.slice().sort((a, b) => b.sword - a.sword)).slice(0, n); };
ev({ id: "kw_kneel", manual: 1, valid: s => !!(s.kc && s.crown && s.crown.house === "you" && BL.kingsWall(s).length), title: "The Crownguard kneels",   // v2.8.24: not when none are left (": ." in the text); v3.2.9: the title was stuck inside this comment
  text: s => { const w = BL.kingsWall(s); return `The white cloaks of the old King's Crownguard stand in the throne room: ${w.map(x => x.name).slice(0, 3).join(", ")}${w.length > 3 ? ` and ${w.length - 3} more` : ""}. They swore to guard the King. You are the ${s.hero.sex === "f" ? "Queen" : "King"} now. They wait to hear what you'll do with them.`; },
  choices: [
    { t: "Keep the best of them", hint: s => { const W = guardPick(s); return W.length ? `They'd fill your Pillars' open seats: ${W.map(x => `${x.name} (sword ${C.RANKS[x.sword]}, ${BL.ageNow(s, x.born)})`).join(", ")}. What they think of you, you'd have to find out.` : ""; }, req: s => guardPick(s).length ? null : "Every seat among your Pillars is taken.", go(s) {
      const K = s.court, w = BL.kingsWall(s); let n = 0;
      const lc = s.legends.find(l => l.alive && l.at === "king" && l.id === s.kc.lc);
      if (lc && K.wall.length < BL.wallSeats(s)) { joinWall(s, lc, ""); n++; }
      for (const x of s.kc.wall.slice().sort((a, b) => b.sword - a.sword)) { if (K.wall.length >= BL.wallSeats(s)) break;
        K.wall.push({ id: K.next++, name: x.name, sex: /^Dame/.test(x.name) ? "f" : "m", age: BL.ageNow(s, x.born), sword: x.sword, skill: ri(s, 3, 6), con: pick(s, ["honourable", "honourable", "pragmatic", "ruthless"]), flaw: chance(s, 0.3) ? pick(s, ["greedy", "zealot", "bitter"]) : "none", conKnown: 0, flawKnown: 0, bond: ri(s, 5, 15), knows: 0, since: s.turn, src: "a knight of the old King's Crownguard", capId: null, battles: 0 }); BL.carry(x, K.wall[K.wall.length - 1]); K.roll.push(x.name); chron(s, `${x.name}, of the old King's Crownguard, swore to the Pillars.`); n++; }
      for (const l of s.legends) if (l.alive && l.at === "king") { free(s, l, `${l.name}, ${l.epithet}, has handed back the white cloak. ${l.sex === "f" ? "She" : "He"} serves nobody now.`); chron(s, `${l.name}, ${l.epithet}, handed back the white cloak.`); }
      s.queue = s.queue.filter(q => q !== "legend_free"); s.kc.lc = null; s.kc.wall = []; return `${n} of them take your oath. The rest hand back their cloaks and ride home.`; } },
    { t: "Dismiss them all", hint: "A new reign, new swords. They'll remember it.", go(s) { for (const l of s.legends) if (l.alive && l.at === "king") { l.sent = s.turn; free(s, l, `${l.name}, ${l.epithet}, has been dismissed from the Crownguard.`); } chron(s, "Dismissed the old King's Crownguard."); s.kc.lc = null; s.queue = s.queue.filter(q => q !== "legend_free"); s.kc.wall = []; return "They hand back their white cloaks and go. Some of them go to your enemies."; } }
  ] });

/* ================= squires (Renzio's calls) ================= */
/* Take squires of about 10 to 12: a lord's son (it binds the father to you) or a promising commoner. Put each with one
   of your knights (or yourself): they learn the knight's sword, and their habits, good or bad. Knighted at 16, or
   earlier for a proven deed in battle. A seat on your Pillars needs a knight of 15 or more; under 18 only with a
   deed, and the old lords grumble. A great house's child fostered with you remembers it when they rule. */
const SQ = s => { s.squires = s.squires || []; return s.squires; };
BL.squires = s => SQ(s).filter(q => !q.done);
BL.squireCap = s => s.court ? Math.max(1, s.court.wall.length + 1) : 1;   // a knighted sellsword: one
BL.sqAge = (s, q) => BL.ageNow(s, q.born);
BL.sqTutor = (s, q) => q.knight === "you" ? { name: BL.heroName(s), sword: BL.swordRank(s), you: 1 } : (s.court && s.court.wall.find(w => w.id === q.knight)) || null;
function squireOffer(s) {
  const camp = s.title < 4 && BL.isKnight && BL.isKnight(s);   // v1.5.6: a knighted sellsword can take one (a commoner)
  if ((!camp && (s.title < 4 || !s.court)) || s.season !== 1 || BL.squires(s).filter(q => !q.kept).length >= BL.squireCap(s) || s.queue.includes("squire_offer") || (s.sqOfferT != null && s.turn - s.sqOfferT < 8) || !chance(s, 0.35)) return;   // v2.7.5: two years between offers
  const sex = chance(s, 0.2) ? "f" : "m", o = { id: (s.sqN = (s.sqN || 0) + 1), sex, born: s.year - ri(s, 10, 12), rank: 0, habits: [], knight: null, deed: 0 };
  const great = Object.keys(C.HOUSES).filter(k => { const W = s.realm.houses[k]; return W && W.fam && !W.war && W.op >= 0 && W.fam.some(p => !p.dead && (p.role === "child" || p.role === "heir") && BL.ageNow(s, p.born) >= 9 && BL.ageNow(s, p.born) <= 13 && !p.fostered && !p.kept); });
  const sworn = BL.sworn(s);
  const roll = X.rnd(s);
  if (camp) Object.assign(o, { name: BL.freshName(s, sex), from: "common", rank: 0.3 });
  else if (great.length && roll < 0.3) { const k = pick(s, great), p = s.realm.houses[k].fam.find(p => !p.dead && (p.role === "child" || p.role === "heir") && BL.ageNow(s, p.born) >= 9 && BL.ageNow(s, p.born) <= 13 && !p.fostered && !p.kept);
    Object.assign(o, { name: p.name, sex: p.sex, born: p.born, from: "house:" + k, heir: p.role === "heir" }); BL.link(s, p, o); }
  else if (sworn.length && roll < 0.75) { const id = pick(s, sworn), L = s.realm.hold[id].lord; Object.assign(o, { name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${L.house || L.name.split(" ").slice(-1)[0]}`, sex), from: "lord:" + id }); }
  else Object.assign(o, { name: BL.freshName(s, sex), from: "common", rank: 0.3 });
  if (o.from.startsWith("lord:") && /Halloran$/.test(o.name)) o.halloran = 1; BL.sqTalent(s, o);
  s.sqOffer = o; s.sqOfferT = s.turn; s.queue.push("squire_offer");
}
const sqFrom = (s, q) => q.from.startsWith("house:") ? ` of House ${HN(q.from.slice(6))}${q.heir ? ", the heir" : ""}` : q.from.startsWith("lord:") ? `, ${q.sex === "f" ? "daughter" : "son"} of ${s.realm.hold[q.from.slice(5)].lord ? s.realm.hold[q.from.slice(5)].lord.name : "a lord"}` : ", a commoner's child who carries a sword like they were born to it";
// v7.0.0 (the recheck, 24 Dec 2026: a squire sent by Lady Agnes Dunmere had "their father" bound to you): whoever sent them, by name
BL.sqBound = (s, q) => { const r = s.realm && s.realm.hold[q.from.slice(5)], L = r && r.lord; return ` ${L ? L.name : "Their family"} would be bound to you by it.`; };
ev({ id: "squire_offer", manual: 1, valid: s => !!s.sqOffer, title: "A squire for your house",
  text: s => { const q = s.sqOffer; return `${q.name}${sqFrom(s, q)}, is ${BL.sqAge(s, q)}, and ${q.from === "common" ? (s.title < 4 ? "has followed your column for a week, asking to serve a knight" : "came to your gates asking to serve") : "has been sent to ask if you'll take them as a squire"}. They'd serve one of your knights, or you, and learn the sword.${q.from.startsWith("house:") ? " A great house's child raised in your hall remembers it when they rule." : q.from.startsWith("lord:") ? BL.sqBound(s, q) : ""}`; },
  choices: [
    { t: "Take them", go(s) { const q = s.sqOffer; s.sqOffer = null; SQ(s).push(q);
      if (q.from.startsWith("house:")) { const k = q.from.slice(6), W = s.realm.houses[k]; W.op = clamp(W.op + 8, -100, 100); const p = W.fam && W.fam.find(x => x.name === q.name && !x.dead); if (p) p.fostered = 1; }
      if (q.from.startsWith("lord:")) { const L = s.realm.hold[q.from.slice(5)].lord; if (L) L.op = clamp(L.op + 10, 0, 100); }
      chron(s, `Took ${q.name} as a squire.`); return `${q.name} carries your shield from today, and learns slowly on their own. Teach them yourself or put them with a knight on the Army tab, and it goes faster.`; } },
    { t: "Not this year", go(s) { const q = s.sqOffer; s.sqOffer = null; if (q && q.from.startsWith("lord:")) { const L = s.realm.hold[q.from.slice(5)].lord; if (L) L.op = clamp(L.op - 3, 0, 100); } return "They go home. Maybe another year."; } }
  ] });
// v1.7.9 (Renzio): a squire's teacher isn't swapped on a whim: once a year
BL.canMoveSquire = (s, q) => q && q.moved != null && s.turn - q.moved < 4 ? `Already moved this year: again in ${4 - (s.turn - q.moved)} season${4 - (s.turn - q.moved) === 1 ? "" : "s"}.` : "";
BL.assignSquire = function (s, sqId, knight) {
  const q = SQ(s).find(x => x.id === sqId); if (!q || q.done) return "";
  if (knight !== "you" && !(s.court && s.court.wall.some(w => w.id === +knight))) return "No such knight.";
  const why = BL.canMoveSquire(s, q); if (why) return why;
  if (q.knight != null && String(q.knight) !== String(knight)) q.moved = s.turn;
  q.knight = knight === "you" ? "you" : +knight; const t = BL.sqTutor(s, q);
  return `${q.name} will squire for ${t.you ? "you" : t.name}.`;
};
function squireSeason(s) {
  try { sqPendCheck(s); } catch (e) { /* never breaks a season */ }
  if (!s.squires) { squireOffer(s); return; }
  for (const q of BL.squires(s)) {
    const t = BL.sqTutor(s, q); if (!t) { q.knight = null; }
    const a = BL.sqAge(s, q);
    // they learn the sword from their knight, faster from a better one
    q.rank = Math.min(5, q.rank + (t ? 0.06 + (t.sword || 0) * 0.035 : 0.025) * tMul(s, q, "sword"));
    for (const k of SQ_SK) skGrow(s, q, k, 0.06);   // v2.8.14: the rest grows slowly on its own; their talent twice as fast
    if (!q.talSeen && s.turn - q.since >= 4 && chance(s, 0.3)) seeTalent(s, q);
    // and their habits: a knight's conscience and flaw rub off, a little each year
    if (t && !t.you && s.season === 2) { if (t.con && !q.habits.includes(t.con) && chance(s, 0.35)) q.habits = q.habits.filter(h => !["honourable", "pragmatic", "ruthless"].includes(h)).concat(t.con); if (t.flaw && t.flaw !== "none" && !q.habits.includes(t.flaw) && chance(s, 0.2)) q.habits.push(t.flaw); }
    if (t && t.you && s.season === 2 && !q.habits.length) q.habits.push(s.hero.traits && s.hero.traits.includes("cruel") ? "ruthless" : "honourable");
    if ((a >= 16 || (q.deed && a >= 14)) && !q.asked && !s.queue.includes("squire_knight")) { q.asked = 1; s.sqKnight = q.id; s.queue.push("squire_knight"); }
  }
  squireOffer(s);
  // a fostered child who rules their house now remembers you
  for (const k in C.HOUSES) { const W = s.realm.houses[k], F = W && W.fam; if (!F) continue; const h = F.find(p => !p.dead && p.role === "head" && p.fostered && !p.fosterNoted);
    if (h) { h.fosterNoted = 1; W.op = clamp(W.op + 25, -100, 100); chron(s, `${h.name}, once your squire, now rules House ${HN(k)}.`, true); say(s, `${h.name}, who carried your shield as a child, is head of House ${HN(k)} now. They write to you first. (+25 opinion)`); if (BL.houseHist) BL.houseHist(s, k, `${h.name}, fostered in your hall as a squire, became head of the house.`); } }
}
// v1.7.9 (Renzio's pick): spar with a squire (one training action), or take them into your battles
BL.canSpar = (s, q) => !q || q.done ? "No squire." : q.hurt > s.turn ? "Can't spar: still healing." : q.spar === s.turn ? "Already sparred with them this season." : BL.slotsLeft(s) < 1 ? "No actions left this season." : "";
BL.sparSquire = function (s, id) {
  const q = SQ(s).find(x => x.id === id), why = BL.canSpar(s, q); if (why) return why;
  BL.used(s).h += 1; q.spar = s.turn; q.rank = Math.min(5, q.rank + (0.2 + BL.swordRank(s) * 0.02) * tMul(s, q, "sword")); if (BL.sqTalent(s, q) === "sword" && !q.talSeen && chance(s, 0.5)) seeTalent(s, q); q.bond = Math.min(100, (q.bond || 0) + 8);
  const g = gain(s, { sword: ri(s, 6, 10) });
  return `You spar with ${q.name} in the yard until both of you are bruised. They're better for it, and fonder of you. ${g}.`;
};
BL.squireRide = function (s, id) { const q = SQ(s).find(x => x.id === id); if (!q) return ""; if (!q.rides && BL.sqAge(s, q) < 12) return "Too young to ride to war: 12 at least."; q.rides = q.rides ? 0 : 1;
  return q.rides ? `${q.name} will ride with you to battle.` : `${q.name} stays behind when you ride out.`; };
/* v2.8.14 (Renzio: "based on the talents of the squire they should train sword very quickly or slowly. Maybe sword isn't their
   talent and it could be diplomacy and they can have a seat at my council"): every squire is born with one talent, hidden at first.
   They learn twice as fast in it and a little slower in the rest, and it decides what they're offered when they come of age. */
C.SQ_TALENTS = {
  sword: { name: "Sword", note: "takes to the sword like nothing you've seen", grows: "a blade: a legend, if you teach them well" },
  command: { name: "Command", note: "has the older squires doing what they say", grows: "a captain men follow" },
  state: { name: "Statecraft", note: "reads your letters faster than your steward, and has opinions", grows: "a Right Hand or a Steward" },
  whisper: { name: "Whispers", note: "always knows who quarrelled in the kitchens before you do", grows: "a Spymaster" },
  letters: { name: "Letters", note: "spends every free hour in the books and corrects the chaplain", grows: "a Scholar or a High Justice" }
};
const SQ_SK = ["command", "state", "whisper", "letters"];
BL.sqTalent = (s, q) => { if (!q.tal) { const w = q.halloran ? [["sword", 55], ["command", 20], ["state", 10], ["whisper", 5], ["letters", 10]] : [["sword", 30], ["command", 25], ["state", 15], ["whisper", 15], ["letters", 15]];
    let r = X.rnd(s) * w.reduce((a, x) => a + x[1], 0); q.tal = w.find(x => (r -= x[1]) < 0)[0] || "sword"; } q.sk = q.sk || { command: 0, state: 0, whisper: 0, letters: 0 }; if (q.since == null) q.since = s.turn; return q.tal; };
BL.sqTalentKnown = (s, q) => { BL.sqTalent(s, q); return !!q.talSeen; };
const tMul = (s, q, k) => BL.sqTalent(s, q) === k ? 2 : 0.6;
const skGrow = (s, q, k, d) => { BL.sqTalent(s, q); q.sk[k] = Math.min(10, (q.sk[k] || 0) + d * tMul(s, q, k)); };
BL.sqSkill = (s, q, k) => { BL.sqTalent(s, q); return Math.round(q.sk[k] || 0); };
// one training action each, like sparring
BL.canSqTrain = (s, q) => !q || q.done ? "No squire." : q.train === s.turn ? "Already trained them this season." : BL.slotsLeft(s) < 1 ? "No actions left this season." : "";
BL.sqCouncil = function (s, id) { const q = SQ(s).find(x => x.id === id), why = BL.canSqTrain(s, q); if (why) return why;
  BL.used(s).h += 1; q.train = s.turn; skGrow(s, q, "state", 0.7); q.bond = Math.min(100, (q.bond || 0) + 4); if (BL.sqTalent(s, q) === "state" && !q.talSeen && chance(s, 0.5)) seeTalent(s, q);
  return `${q.name} stands behind your chair through a long council, and asks sharp questions after. Statecraft ${BL.sqSkill(s, q, "state")}.`; };
BL.sqLetters = function (s, id) { const q = SQ(s).find(x => x.id === id), why = BL.canSqTrain(s, q); if (why) return why;
  BL.used(s).h += 1; q.train = s.turn; skGrow(s, q, "whisper", 0.45); skGrow(s, q, "letters", 0.45); q.bond = Math.min(100, (q.bond || 0) + 4); if (["whisper", "letters"].includes(BL.sqTalent(s, q)) && !q.talSeen && chance(s, 0.5)) seeTalent(s, q);
  return `${q.name} carries your letters for a season: who gets what, and who reads it first. Whispers ${BL.sqSkill(s, q, "whisper")}, letters ${BL.sqSkill(s, q, "letters")}.`; };
// v3.0.8 (Renzio: "a squire whose talent is command benefits most from which action?" There was none of its own)
BL.sqDrill = function (s, id) { const q = SQ(s).find(x => x.id === id), why = BL.canSqTrain(s, q); if (why) return why; if (!s.companies.some(c => c.men > 0)) return "No companies to drill.";
  BL.used(s).h += 1; q.train = s.turn; skGrow(s, q, "command", 0.7); q.bond = Math.min(100, (q.bond || 0) + 4); if (BL.sqTalent(s, q) === "command" && !q.talSeen && chance(s, 0.5)) seeTalent(s, q);
  return `${q.name} spends the season on the drill yard with your sergeants, shouting the lines into order. Command ${BL.sqSkill(s, q, "command")}.`; };
function seeTalent(s, q) { if (q.talSeen) return; q.talSeen = 1; const T = C.SQ_TALENTS[BL.sqTalent(s, q)]; say(s, `You notice it at last: ${q.name} ${T.note}. ${/^(sword|mind)/i.test(T.name) ? `Their talent is the ${T.name.toLowerCase()}` : `Their talent is ${T.name.toLowerCase()}`}.`); chron(s, `${q.name}'s gift showed itself: ${T.name.toLowerCase()}.`); }
// asking a house or a lord for a ward (Renzio: "could I get a Halloran to squire for me?")
BL.wardSource = (s, id) => { const H = s.realm && s.realm.hold[id], L = H && H.lord; if (!L) return null;
  const k = Object.keys(C.HOUSES).find(h => (BL.houseSworn(s, h) ? BL.headSits(s, h) : BL.houseHoldings(s, h)[0]) === id && s.realm.houses[h] && s.realm.houses[h].fam); return k ? { from: "house:" + k, k, L } : { from: "lord:" + id, id, L }; };
BL.wardCost = (s, id) => { const W = BL.wardSource(s, id); return W && W.k ? 200 : 100; };
BL.canAskWard = function (s, id) { const W = BL.wardSource(s, id); if (!W) return "No lord there."; { const r = s.realm.hold[id]; if (r.liege === "you" && r.trouble && r.trouble.kind === "rebel") return "In revolt against you."; } if (s.title < 4 || !s.court) return "Only a lord can foster a ward.";
  if (s.realm.hold[id].liege === "you" && !W.k && false) return ""; if (BL.squires(s).filter(q => !q.kept).length >= BL.squireCap(s)) return `Your squires are full (${BL.squireCap(s)}): each of your Pillars can take one, and you.`;
  s.wardAsk = s.wardAsk || {}; if (s.wardAsk[W.from] != null && s.turn - s.wardAsk[W.from] < 4) return "You asked them this year.";
  if (W.k) { const Wh = s.realm.houses[W.k]; if (Wh.war) return "You're at war with them."; if (Wh.op < 40) return `House ${HN(W.k)} would need to like you more (opinion ${Math.round(Wh.op)} of 40).`;
    if (!Wh.fam.some(p => !p.dead && (p.role === "child" || p.role === "heir") && BL.ageNow(s, p.born) >= 9 && BL.ageNow(s, p.born) <= 13 && !p.fostered && !p.kept)) return "They have no child of the right age (9 to 13)."; }
  else if ((W.L.op || 0) < 30) return `${W.L.name} would need to like you more (opinion ${Math.round(W.L.op || 0)} of 30).`;
  if (s.gold < BL.wardCost(s, id)) return `The gift that goes with the asking costs ${BL.wardCost(s, id)} gold.`;
  return ""; };
BL.askWard = function (s, id) { const why = BL.canAskWard(s, id); if (why) return why; const W = BL.wardSource(s, id); s.wardAsk[W.from] = s.turn; s.gold -= BL.wardCost(s, id);
  const sex = chance(s, 0.25) ? "f" : "m", o = { id: (s.sqN = (s.sqN || 0) + 1), sex, born: s.year - ri(s, 9, 13), rank: 0, habits: [], knight: null, deed: 0, ward: 1 };
  if (W.k) { const p = s.realm.houses[W.k].fam.find(p => !p.dead && (p.role === "child" || p.role === "heir") && BL.ageNow(s, p.born) >= 9 && BL.ageNow(s, p.born) <= 13 && !p.fostered && !p.kept); p.fostered = 1;
    Object.assign(o, { name: p.name, sex: p.sex, born: p.born, from: "house:" + W.k, heir: p.role === "heir" }); BL.link(s, p, o); s.realm.houses[W.k].op = clamp(s.realm.houses[W.k].op + 8, -100, 100); }
  else { const sur = W.L.house || W.L.name.split(" ").slice(-1)[0]; Object.assign(o, { name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${sur}`, sex), from: "lord:" + id }); if (/^Halloran$/.test(sur)) o.halloran = 1; W.L.op = clamp((W.L.op || 0) + 6, 0, 100); }
  BL.sqTalent(s, o); SQ(s).push(o); chron(s, `${o.name} came to your hall as a ward.`);
  return `${o.name}${sqFrom(s, o)}, ${BL.sqAge(s, o)}, arrives with a small chest and a letter from home. Put them with a knight on the Squires page.${o.halloran ? " A Halloran: Starcrest will watch how you raise them." : ""}`; };
// v2.8.14: a squire raised to sword A rises a legend in your Pillars; a Halloran at S, when Starcrest has no Starbearer, is judged worthy of Embertide
function squireLegend(s, q, w) {
  if (!s.legends || Math.floor(q.rank) < 4) return "";
  const star = q.halloran && Math.floor(q.rank) >= 5 && !s.legends.some(l => l.alive && l.halloran && l.epithet === "the Starbearer") && s.crown && s.crown.blades.embertide && s.crown.blades.embertide.at === "starcrest";
  const used = s.legends.map(l => l.epithet), ep = star ? "the Starbearer" : pick(s, BL.epithets(used, { halloran: q.halloran, name: w.name, arms: BL.armsOwn(w) }));
  const l = { id: (s.legendN = (s.legendN || 0) + 1), name: w.name, sex: q.sex, born: q.born, sword: Math.min(5, Math.floor(q.rank)), epithet: ep, at: "you", deed: star ? "was raised in your hall and judged worthy of Embertide by the elders of Starcrest" : "was raised in your hall, and outgrew every knight who taught them", alive: 1, halloran: q.halloran ? 1 : 0, mine: 1 };
  l.own = 1; s.legends.push(l); w.legend = l.id; w.poolId = l.id; l.wallId = w.id; w.sword = 5; w.skill = Math.max(w.skill, 5); BL.rename(w, `${w.name}, ${ep}`); l.sword = w.sword; l.skill = w.skill; l.con = w.con; l.flaw = w.flaw; BL.legendKit(s, l, w); gain(s, { renown: 10 }); if (s.pop) s.pop.fav = clamp(s.pop.fav + 4, 0, 100);
  chron(s, `${w.name.replace(/,.*$/, "")}, your own squire, became a legend of the realm: ${ep}.`, true);
  const twin = s.court.wall.filter(x => /Halloran/.test(x.name)).length >= 2 && !s.flags.twoHall; if (twin) { s.flags.twoHall = 1; chron(s, "Two Hallorans stand among your Pillars.", true); }
  return star ? ` The elders of Starcrest ride in to watch them fight, and kneel: ${w.name}. A Starbearer raised in your hall.` : ` The realm has a new legend: ${w.name}. You raised them.`;
}
BL.squireLegend = squireLegend;
// what a squire's talent fits them for at court
BL.sqSeat = (s, q) => { const t = BL.sqTalent(s, q), S = BL.seatsFor(s); const want = t === "state" ? ["hand", "treasurer"] : t === "whisper" ? ["spymaster"] : t === "letters" ? ["scholar", "justice", "treasurer"] : []; return want.find(k => S.includes(k)) || null; };
// a proven deed in battle: a squire old enough to ride with you may be noticed
const _bc = BL.battleContinue;
if (_bc) BL.battleContinue = function (s) { const b = s.pending, won = b && b.type === "battle" && b.result === "won", lost = b && b.type === "battle" && b.result === "lost", you = b && b.type === "battle" && !b.led; const r = _bc.apply(this, arguments);
  // squires riding at your side: they learn fast and may win a name, but battle is battle
  if (you && (won || lost) && s.squires) { const where = b.name || (C.PLACES[b.place] || {}).name || "the fight"; for (const q of BL.squires(s).filter(x => x.rides && !x.done && !(x.hurt > s.turn))) {
    q.rank = Math.min(5, q.rank + 0.1 * tMul(s, q, "sword")); skGrow(s, q, "command", 0.25); q.bond = Math.min(100, (q.bond || 0) + 3); if (BL.sqTalent(s, q) === "command" && !q.talSeen && chance(s, 0.4)) seeTalent(s, q);
    if (lost && chance(s, 0.03)) { q.done = 1; q.dead = 1; chron(s, `${q.name}, your squire, fell at ${where}, aged ${BL.sqAge(s, q)}.`, true); say(s, `${q.name}, your squire, did not come back from ${where}.`); continue; }
    if (chance(s, lost ? 0.15 : 0.06)) { q.hurt = s.turn + 2; say(s, `${q.name}, your squire, was hurt at ${where}. Half a year to heal.`); continue; }
    if (won && !q.deed && BL.sqAge(s, q) >= 13 && chance(s, 0.25)) { q.deed = 1; chron(s, `${q.name}, a squire of ${BL.sqAge(s, q)}, fought at your side at ${where} and held when grown men broke.`, true); say(s, `${q.name}, your squire, fought beside you and saved a man's life. Everyone saw it.`); }
  } }
  if (won && s.squires) { const q = BL.squires(s).find(x => !x.deed && BL.sqAge(s, x) >= 13 && x.knight); if (q && chance(s, 0.12)) { q.deed = 1; chron(s, `${q.name}, a squire of ${BL.sqAge(s, q)}, held the line when grown men broke.`, true); say(s, `${q.name}, your squire, saved a knight's life in the battle. Everyone saw it.`); } } return r; };
ev({ id: "squire_knight", manual: 1, valid: s => SQ(s).some(q => q.id === s.sqKnight && !q.done), title: "Kneel, and rise",
  text: s => { const q = SQ(s).find(x => x.id === s.sqKnight), a = BL.sqAge(s, q); return `${q.name} is ${a}${q.deed ? `, and has already proven ${q.sex === "f" ? "herself" : "himself"} in battle` : ""}. Sword ${C.RANKS[Math.floor(q.rank)]} rank, taught by ${BL.sqTutor(s, q) ? (BL.sqTutor(s, q).you ? "you" : BL.sqTutor(s, q).name) : "no one in particular"}.${q.habits.length ? ` They've picked up their teacher's ways: ${q.habits.map(h => (C.CONSCIENCE[h] || C.FLAWS[h] || { name: h }).name.toLowerCase()).join(", ")}.` : ""} It's time to knight them, or send them home.`; },
  choices: s => { const q = SQ(s).find(x => x.id === s.sqKnight), a = q ? BL.sqAge(s, q) : 0, wallOk = s.court && BL.wallSeats(s) > s.court.wall.length && a >= 15 && (a >= 18 || q.deed);
    return [
      { t: "Knight them, and give them a seat among the Pillars", hint: a < 15 ? "Too young: 15 at least." : a < 18 && !q.deed ? "Under 18 only with a proven deed." : `${a < 18 ? "The old lords will grumble at one so young. " : ""}${BL.kinWarn ? BL.kinWarn(s, q) : ""}`.trim(), req: () => wallOk ? null : !s.court || !BL.wallSeats(s) ? "The Pillars come when you're a lord." : BL.wallSeats(s) <= s.court.wall.length ? `Every seat is taken (${BL.wallSeats(s)}): a Lord keeps 1, a High Lord 3, a King 7.` : a < 15 ? "Too young: 15 at least." : "Under 18 only with a proven deed.", go(s2) {
        const K = s2.court; q.done = 1; const con = q.habits.find(h => C.CONSCIENCE[h]) || "honourable", flaw = q.habits.find(h => C.FLAWS[h] && h !== "none") || "none";
        K.wall.push({ id: K.next++, name: `${q.sex === "f" ? "Dame" : "Ser"} ${q.name}`, sex: q.sex, age: a, sword: Math.max(2, Math.floor(q.rank)), skill: ri(s2, 2, 5), con, flaw, conKnown: 1, flawKnown: 1, bond: 70, knows: 0, since: s2.turn, src: "your own squire, raised in your hall", capId: null, battles: 0, sqId: q.id }); BL.carry(q, K.wall[K.wall.length - 1]);
        if (a < 18) for (const id of BL.sworn(s2)) { const L = s2.realm.hold[id].lord; L.op = clamp(L.op - 2, 0, 100); }
        chron(s2, `Knighted ${q.name} and gave them a seat among the Pillars, at ${a}.`, true); const lg = squireLegend(s2, q, K.wall[K.wall.length - 1]); return `${q.name} rises a knight, and takes the white oath. They'd die for you; you raised them.${a < 18 ? " Some of the old lords mutter about children in white cloaks." : ""}${lg}${BL.kinSecond ? BL.kinSecond(s2, K.wall[K.wall.length - 1]) : ""}`; } },
      { t: "Knight them, and give them a seat at your council", hint: (() => { const k = BL.sqSeat(s, q); return k ? `${BL.seatName(s, k)}: their talent. ${s.court.seats[k] ? "The seat is taken: they'll wait at court as a candidate." : "The seat is empty."}` : ""; })(), show: () => !!(s.court && BL.sqSeat(s, q)), go(s2) { q.done = 1; const k = BL.sqSeat(s2, q), K = s2.court;
        const c = { id: K.next++, name: q.name, sex: q.sex, age: a, skill: clamp(Math.round(3 + BL.sqSkill(s2, q, BL.sqTalent(s2, q)) * 0.6), 2, 10), traits: ["loyal"], known: ["loyal"], op: Math.max(70, q.bond || 0), src: `your own ward, raised in your hall`, auth: "ask", since: s2.turn, stolen: 0, audited: -99, seat: k, ward: 1, sqId: q.id }; BL.carry(q, c);
        if (q.from.startsWith("house:")) { const W = s2.realm.houses[q.from.slice(6)]; if (W) W.op = clamp(W.op + 6, -100, 100); }
        if (!K.seats[k]) { K.seats[k] = c; chron(s2, `Knighted ${q.name} and made them ${BL.seatName(s2, k)}.`, true); return `${q.name} rises a knight and takes the ${BL.seatName(s2, k)}'s chair. Skill ${c.skill}, and loyal to you: you raised them.`; }
        K.cands[k] = [c].concat(K.cands[k] || []); chron(s2, `Knighted ${q.name}; they wait at court for the ${BL.seatName(s2, k)}'s seat.`); return `${q.name} rises a knight. The ${BL.seatName(s2, k)}'s chair is taken, so they wait at court: appoint them from the seat when you're ready. Skill ${c.skill}.`; } },
      // v3.2.4 (Renzio: "I knighted my squire and gave them a company, and now I can't find them"): they could be given a hired
      // band or levies that later went home, they weren't named Ser (so a merge put them below others and could drop them),
      // and the captain they replaced vanished. Now: one of your own standing companies, captainless first; Ser or Dame; the old
      // captain stays as a lieutenant.
      { t: "Knight them, and give them a company", hint: "You choose the company, and captain or lieutenant.", show: () => BL.postSpots(s).length > 0, go(s2) {
        q.knightPend = 1; s2.sqPost = q.id; s2.sqPostCo = null; s2.queue.unshift("squire_post"); return ""; } },   // v3.2.7: you choose where
      { t: "Knight them, and send them home", hint: q && q.from !== "common" ? "Their family owes you for it." : "", go(s2) { q.done = 1;
        if (q.from.startsWith("lord:")) { const L = s2.realm.hold[q.from.slice(5)].lord; if (L) L.op = clamp(L.op + 15, 0, 100); }
        if (q.from.startsWith("house:")) { const W = s2.realm.houses[q.from.slice(6)]; if (W) W.op = clamp(W.op + 12, -100, 100); }
        if (q.from === "common") { gain(s2, { renown: 2 }); if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 2, 0, 100); }
        chron(s2, `Knighted ${q.name} and sent them home.`); return `${q.name} rides home a knight. ${q.from === "common" ? "The common folk love a story like that." : "Their family won't forget who made them one."}`; } }
    ]; } });

// v3.2.7 (Renzio): a knighted squire goes where you choose: any of your own companies, household included, as captain or
// lieutenant. Two short steps (which company, then which post). Never lost: until placed they stay knightPend and come back.
const sqPend = s => SQ(s).find(q => q.id === s.sqPost && q.knightPend && !q.done);
const sqKnightOf = (s, q) => BL.carry(q, Object.assign(BL.newCaptain(s, { traits: 0, bond: 70 }), { name: `${q.sex === "f" ? "Dame" : "Ser"} ${q.name}`, sex: q.sex, age: BL.sqAge(s, q), sword: Math.min(5, Math.floor(q.rank || 2)), skill: clamp(Math.max(ri(s, 2, 5), Math.round(2 + BL.sqSkill(s, q, "command") * 0.6)), 1, 10), sqId: q.id }));
ev({ id: "squire_post", manual: 1, valid: s => !!sqPend(s) && BL.postSpots(s).length > 0, title: "Where they serve",
  text: s => { const q = sqPend(s), n = `${q.sex === "f" ? "Dame" : "Ser"} ${q.name}`; return BL.voice(s, "squire_post", [`${n} rises a knight. Which of your companies will they serve in?`, `${n} gets up, and then remembers to pick up the sword, and gets up again. Which of your companies will they serve in?`, `It takes one word and the flat of a blade, and there's ${n}, looking exactly the same and standing quite differently. Which company?`, `${n} has already packed. It isn't clear for where. Which of your companies will they serve in?`]); },
  choices: s => BL.postSpots(s).sort((a, b) => (b.house ? 1 : 0) - (a.house ? 1 : 0) || b.men - a.men).slice(0, 8).map(c => ({
    t: c.name, hint: `${c.house ? "Household" : "Sellswords"} · ${fmt(c.men)} ${C.UNITS[c.type] ? C.UNITS[c.type].name.toLowerCase() : "men"} · ${c.captain ? `captain ${c.captain.name}, command ${c.captain.skill || 1}` : "no captain"} · ${(c.lts || []).length}/4 lieutenants`,
    go(s2) { s2.sqPostCo = c.id; s2.queue.unshift("squire_role"); return ""; } })) });
ev({ id: "squire_role", manual: 1, valid: s => !!sqPend(s) && BL.postSpots(s).some(c => c.id === s.sqPostCo), title: "Captain or lieutenant",
  text: s => { const q = sqPend(s), c = s.companies.find(x => x.id === s.sqPostCo); return `${q.sex === "f" ? "Dame" : "Ser"} ${q.name} joins ${c.name}. ${c.captain ? `${c.captain.name} captains them now (command ${c.captain.skill || 1}).` : "They have no captain."}`; },
  choices: s => { const q = sqPend(s), c = s.companies.find(x => x.id === s.sqPostCo); if (!q || !c) return [{ t: "Another company", go(s2) { s2.sqPostCo = null; s2.queue.unshift("squire_post"); return ""; } }]; const full = (c.lts || []).length >= 4;
    const place = role => s2 => { const k = sqKnightOf(s2, q), r = BL.placeOfficer(s2, k, c.id, role); if (!r) return "They can't serve there now.";
      q.done = 1; q.went = "company"; delete q.knightPend; s2.sqPost = null; s2.sqPostCo = null;
      chron(s2, `Knighted ${q.name}, ${role === "lt" ? "a lieutenant" : "captain"} of ${c.name}.`); return `${r} Army tab, ${c.name}.`; };
    return [
      { t: "Make them captain", hint: c.captain ? `${c.captain.name} ${(c.lts || []).length < 4 ? "serves on as a lieutenant" : "steps back among your veterans"}.` : "They lead the company.", go: place("cap") },
      { t: "Make them a lieutenant", hint: c.captain ? `Under ${c.captain.name}.` : "No captain yet: you can raise one later.", req: () => full ? "Four lieutenants already." : null, go: place("lt") },
      { t: "Another company", go(s2) { s2.sqPostCo = null; s2.queue.unshift("squire_post"); return ""; } }
    ]; } });
// a knight left unplaced (an app closed mid-choice, an event that couldn't open) is asked again at the end of the season
const sqPendCheck = s => { for (const q of SQ(s)) if (q.knightPend && !q.done && !(s.queue || []).includes("squire_post") && !(s.pending && /^squire_(post|role)$/.test(s.pending.id || ""))) { s.sqPost = q.id; s.queue = s.queue || []; s.queue.push("squire_post"); break; } };

const _ic = BL.initCrown;
BL.initCrown = function (s) { if (_ic) _ic(s); initLegends(s); initStaff(s); if (s.kc && s.kc.house == null && s.crown) s.kc.house = s.crown.house; };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); if (s.crown) { initLegends(s); if (s.kc && s.kc.house == null) s.kc.house = s.crown.house; } oldGuard(s); try { sqLost(s); } catch (e) { /* never breaks a load */ } try { sqRank(s); } catch (e) { /* never breaks a load */ } try { fellBack(s); } catch (e) { /* never breaks a load */ } };
// v3.2.4: a squire you knighted and gave a company, who since vanished (their company went home, or a merge dropped them), comes back
// v3.2.5 (Renzio: "why is his sword A instead of S?"): a squire knighted into a company was capped at A (and so was one
// brought back by v3.2.4). Once, on load: their captain, candidate or Pillar gets the squire's real rank back.
// v3.3.0 (Renzio: "one of my best Pillars fell because I refused the fight; can you bring him back?"): until v3.3.0 a Pillar
// could "fall covering your retreat" in a battle you declined (no fight at all). Once, on load: any Pillar whose fall the
// chronicle puts at a declined battle comes home, found among the camp followers; the Book's page goes on. Starbearers are S.
function fellBack(s) {
  for (const l of s.legends || []) if (l.halloran && l.epithet === "the Starbearer" && (l.sword || 0) < 5) l.sword = 5;
  s.flags = s.flags || {}; if (s.flags.fellBack330 || !s.court) return; s.flags.fellBack330 = 1;
  const K = s.court, B = BL.bookSync ? BL.bookSync(s) : (K.book || []), out = [];
  for (const c of s.chronicle || []) {
    const m = c && typeof c === "object" && /^(.+) of the Pillars fell at (.+)\.$/.exec(c.t || ""); if (!m) continue;
    const name = m[1], where = m[2], bt = (s.battles || []).find(b => b.result === "declined" && b.date === c.d && C.PLACES[b.place] && C.PLACES[b.place].name === where);
    if (!bt || K.wall.some(w => w.name === name)) continue;
    let p = B.slice().reverse().find(x => x.name === name && x.end);
    // no snapshot in the Book (it wasn't opened while they served): a squire you raised is rebuilt from the squire's record
    const bare = String(name).replace(/^(Ser|Dame) /, "").replace(/,.*$/, ""), q = (s.squires || []).find(x => x.name === bare);
    if (!(p && p.snap) && !q) continue;
    if (!p) { p = { id: null, name, src: "your own squire", battles: 0 }; B.push(p); }
    const S = p.snap || { sword: Math.min(5, Math.floor(q.rank || 3)), skill: clamp(Math.round(2 + (BL.sqSkill ? BL.sqSkill(s, q, "command") : 2) * 0.6), 2, 10), con: (q.habits || []).find(h => C.CONSCIENCE[h]) || "honourable", flaw: (q.habits || []).find(h => C.FLAWS[h] && h !== "none") || "none", sex: q.sex, born: q.born != null ? q.born : s.year - 30 }, w = { id: K.next++, name, sex: S.sex || "m", age: Math.max(18, S.born ? BL.ageNow(s, S.born) : 30), sword: S.sword, skill: S.skill, con: S.con || "honourable", flaw: S.flaw || "none", conKnown: 1, flawKnown: 1, bond: 70, knows: 0, since: s.turn, src: p.src || "your own Pillar, home again", capId: null, battles: p.battles || 0 };
    const l = (s.legends || []).find(x => ["you", "gone"].includes(x.at) && (x.wallId === p.id || (x.own && name.startsWith(x.name)))); if (S.kit) Object.assign(w, S.kit); if (l) { l.alive = 1; l.at = "you"; w.legend = l.id; w.poolId = l.id; l.wallId = w.id; }
    if (K.wall.length < BL.wallSeats(s)) { K.wall.push(w); p.end = null; p.id = w.id; }
    else { w.ownId = -w.id; K.wallC.unshift(w); p.end = { d: BL.date(s), t: "Found alive, waiting at court for a seat." }; }
    out.push(name);
    chron(s, `${name} was not dead after all: found among the camp followers after ${where}, where you never fought, and came home.`, true);
  }
  if (out.length) say(s, `${out.join(" and ")} ${out.length > 1 ? "were" : "was"} never dead: no one fell at a battle you refused. ${out.length > 1 ? "They're" : (K.wall.concat(K.wallC).find(w => w.name === out[0]) || {}).sex === "f" ? "She's" : "He's"} home${K.wallC.some(w => out.includes(w.name)) ? " (waiting at court: free a seat among your Pillars)" : ""}.`);
}
function sqRank(s) {
  if (!s.squires || (s.flags && s.flags.sqRank325)) return; s.flags = s.flags || {}; s.flags.sqRank325 = 1;
  const bare = n => String(n || "").replace(/^(Ser|Dame) /, ""), K = s.court;
  for (const q of s.squires) {
    if (!q.done) continue; const r = Math.min(5, Math.floor(q.rank || 0));
    const fix = p => { if (p && bare(p.name) === q.name && (p.sword || 0) < r) p.sword = r; };
    for (const c of s.companies || []) { fix(c.captain); for (const l of c.lts || []) fix(l); }
    if (K) for (const w of (K.wall || []).concat(K.wallC || [])) fix(w);
    for (const x of (s.realm && s.realm.standouts) || []) fix(x);
  }
}
function sqLost(s) {
  if (!s.squires || !s.companies || (s.flags && s.flags.sqLost324)) return; s.flags = s.flags || {}; s.flags.sqLost324 = 1;
  const ch = (s.chron || s.chronicle || []).map(x => typeof x === "string" ? x : (x.t || x.text || "")), bare = n => String(n || "").replace(/^(Ser|Dame) /, "");
  const here = new Set();
  for (const c of s.companies) { if (c.captain) here.add(bare(c.captain.name)); for (const l of c.lts || []) here.add(bare(l.name)); }
  const K = s.court; if (K) { for (const w of K.wall || []) here.add(bare(w.name)); for (const c of Object.values(K.seats || {})) if (c) here.add(bare(c.name)); for (const L of Object.values(K.cands || {})) for (const c of L || []) here.add(bare(c.name)); }
  for (const x of (s.realm && s.realm.standouts) || []) here.add(bare(x.name));
  for (const q of s.squires) {
    if (!q.done || here.has(q.name)) continue;
    if (!ch.some(l => l.includes(`Knighted ${q.name}, and gave them`))) continue;
    if (ch.some(l => l.includes(q.name) && /fell|died|killed|slain/.test(l))) continue;
    const own = s.companies.filter(c => BL.ownCo(c) && c.men > 0); if (!own.length) continue;
    const k = Object.assign(BL.newCaptain(s, { traits: 0, bond: 70 }), { name: `${q.sex === "f" ? "Dame" : "Ser"} ${q.name}`, sex: q.sex, age: BL.sqAge(s, q), sword: Math.min(5, Math.floor(q.rank || 2)), skill: clamp(Math.round(2 + BL.sqSkill(s, q, "command") * 0.6), 2, 10), sqId: q.id }); BL.carry(q, k);
    const empty = own.find(c => !c.captain);
    if (empty) { empty.captain = k; empty.vacant = 0; }
    else { const big = own.slice().sort((a, b) => b.men - a.men)[0]; const L = [k].concat(big.lts || []); big.lts = L.slice(0, 4); for (const x of L.slice(4)) BL.toStandouts(s, x, big); }
    const where = empty ? `captain of ${empty.name}` : `a lieutenant in ${own.slice().sort((a, b) => b.men - a.men)[0].name}`;
    chron(s, `${k.name}, the squire you knighted, found their way back to your banner: ${where}.`, true);
    say(s, `${k.name}, the squire you knighted, has found their way back to your banner: ${where}.`);
  }
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); if (!s.crown) return; initLegends(s); if (s.kc && s.kc.house == null) s.kc.house = s.crown.house; changeSeason(s); legendSeason(s); staffSeason(s); squireSeason(s); };

/* ================= knighthood (v1.5.6, Renzio's call: an honour you earn, not a rung) ================= */
/* Deeds count toward it: a champion slain in single combat (2), a battle won under a lord's banner (1), the pit
   champion beaten (1), the lists won (3). The Squire background starts two deeds in. At five, a lord who saw it
   offers the accolade. Reach Lord without it and your liege knights you when he grants your land. If your dark arts
   are exposed (Accused, or the crown's secret out) a lord strikes your spurs off, once, in shame. It's the person's:
   an heir starts unknighted. */
C.KNIGHT_DEEDS = 5;
const KN = s => { const h = s.hero; if (h.kd == null) h.kd = h.bg === "squire" ? 2 : 0; return h; };
BL.isKnight = s => !!(s.hero.knight && !s.hero.knight.stripped);
BL.styledName = s => (BL.isKnight(s) ? (s.hero.sex === "f" ? "Dame " : "Ser ") : "") + BL.heroName(s);
const aLord = s => { const L = s.realm && Object.values(s.realm.hold || {}).map(r => r.lord).filter(l => l && !l.dead && l.name); const l = L && L.length ? pick(s, L) : null; s.kSex = l ? l.sex || "m" : "m"; return l ? l.name : "Ser Hollis Brand, a hedge knight"; };
const kHe = s => s.kSex === "f" ? "she" : "he";
// v1.7.9 (Renzio's pick): a knight may dub their own people, for deeds: captains, lieutenants, your council
function dubTarget(s, ref) { const [kind, a, b] = String(ref).split(":"); if (kind === "seat") return s.court && s.court.seats[a] || null;
  if (kind === "vet") return (s.realm && s.realm.standouts || []).find(v => v.id === +a) || null;   // v1.8.3: veterans who stood out can be knighted
  const c = s.companies.find(x => x.id === +a); return !c ? null : kind === "lt" ? (c.lts || [])[+b] || null : c.captain || null; }
BL.canDub = function (s, ref) {
  const p = dubTarget(s, ref); if (!p) return "No one there.";
  if (/^(Ser|Dame) /.test(p.name)) return `${p.name.split(" ").slice(0, 2).join(" ")} is already a knight.`;
  if (!BL.isKnight(s)) return "Only a knight can make a knight.";
  if (BL.minor && BL.minor(s)) return "When you're of age, and can lift the sword.";
  if (s.dubTurn === s.turn) return "You've knighted someone this season already.";
  const served = p.since != null ? s.turn - p.since : 0;
  if (!((p.battles || 0) >= 3 || p.deed || p.from || served >= 8)) return `after 3 battles or 2 years' service (${p.battles || 0} so far)`;
  return "";
};
BL.dubTarget = dubTarget;
// v1.8.3 (Renzio): field = knighted on the field after a battle you won and led (no season limit, the battle is the deed)
BL.dub = function (s, ref, field) {
  const p0 = dubTarget(s, ref);
  const why = field ? (!p0 ? "No one there." : /^(Ser|Dame) /.test(p0.name) ? "Already a knight." : !BL.isKnight(s) ? "Only a knight can make a knight." : BL.minor && BL.minor(s) ? "When you're of age." : "") : BL.canDub(s, ref); if (why) return why;
  const p = p0, old = p.name; if (!field) s.dubTurn = s.turn;
  BL.rename(p, `${p.sex === "f" ? "Dame" : "Ser"} ${p.name}`); BL.sameFolk(s); p.bond = Math.min(100, (p.bond || 0) + 15); p.knighted = s.year; s.renown += 2;
  chron(s, `${BL.styledName(s)} knighted ${old}.`, true);
  return `${old} kneels before your men. You touch your blade to one shoulder, then the other: "Rise, ${p.name}." ${(h => ["The yard roars. H'll remember who knighted M.", "H forgets to. Somebody has to tell M that it's finished.", "H gets up, and is knocked straight down again by the people who are pleased.", "It's very quiet, and then a voice at the back says H's name with the new word on the front of it, to see how it sounds.", "H says thank you to the sword."])().map(t => t.replace(/\bH\b/g, p.sex === "f" ? "She" : "He").replace(/\bM\b/g, p.sex === "f" ? "her" : "him").replace(/says (She|He)'s/, (m, a) => `says ${a === "She" ? "her" : "his"}`))[((s.kdub = (s.kdub || 0) + 1) - 1) % 5]} Bond +15, renown +2.`;
};
BL.knightDeed = function (s, n, how) {
  const h = KN(s); if (s.dead || h.knight || BL.minor && BL.minor(s)) return "";   // v7.0.0: somebody else held the line. The heir was five
  h.kd += n; h.kdLast = how;
  if (h.kd >= C.KNIGHT_DEEDS && !s.queue.includes("knighting") && s.suspicion < 80 && !(s.crown && s.crown.revealed)) { s.kBy = aLord(s); s.queue.push("knighting"); }
  return "";
};
const DEEDTXT = { champion: "cut down their champion in front of both armies", battle: "held the line when it mattered", "the pits": "beat the pit champion", tourney: "unhorsed three champions in the lists" };
ev({ id: "knighting", manual: 1, valid: s => !s.hero.knight && !(BL.minor && BL.minor(s)), title: "Kneel",
  text: s => `${s.kBy || "A lord"} saw you ${DEEDTXT[s.hero.kdLast] || "fight"}, and has heard the rest. After the fighting, in front of your men, ${kHe(s)} draws ${s.kSex === "f" ? "her" : "his"} sword and tells you to kneel.${s.hero.bg === "squire" ? " Your old knight never got the chance. This would finish what he started." : ""}`,
  choices: [
    { t: "Kneel, and rise a knight", hint: "Ser before your name. Renown, and lords think better of you. A squire may come to you.", go(s) {
      const h = s.hero; h.knight = { year: s.year, by: s.kBy || "a lord", how: h.kdLast || "deed" }; s.renown += 8;
      if (s.realm) for (const r of Object.values(s.realm.hold || {})) if (r.lord && !r.lord.dead && r.lord.op != null) r.lord.op = clamp(r.lord.op + 3, 0, 100);
      chron(s, `Knighted by ${h.knight.by}, at ${h.age}.`, true); sys(s, `[SYSTEM] You are a knight: ${BL.styledName(s)}.`);
      return `The flat of the blade on one shoulder, then the other. "Rise, ${h.sex === "f" ? "Dame" : "Ser"} ${h.name}." Your men cheer louder than they did for the battle. +8 renown.`; } },
    { t: "Refuse: you need no one's sword on your shoulder", hint: "No vows to break. The men like it.", go(s) {
      s.hero.kd = 0; s.renown += 2; if (s.pop) s.pop.bond = clamp(s.pop.bond + 4, -100, 100);
      chron(s, `Refused a knighthood from ${s.kBy || "a lord"}.`); return `"Keep your sword on your own shoulder, my ${s.kSex === "f" ? "lady" : "lord"}." ${cap(s.kBy || "The lord").split(",")[0]} goes red; your men roar. +2 renown.`; } }
  ] });
// reaching Lord: your liege knights you at the same ceremony (Renzio: men are knighted before they're made lords)
BL.knightAtLordship = function (s) {
  const h = KN(s); if (h.knight) return;
  h.knight = { year: s.year, by: "your liege", how: "lordship" };
  chron(s, `Knighted by your liege on the day you were given your land.`); say(s, `Before the grant is read, your liege knights you: you kneel a sellsword and rise ${BL.styledName(s)}.`);
};
// exposed: a lord strikes your spurs off, once
function knightShame(s) {
  const h = s.hero; if (!h.knight || h.knight.stripped) return;
  if (!(s.suspicion >= 80 || (s.crown && s.crown.revealed))) return;
  h.knight.stripped = 1; s.renown = Math.max(0, s.renown - 6);
  chron(s, `Stripped of knighthood: your spurs struck off for the dark arts.`, true);
  say(s, `Word of what you do in the dark reaches the lords. In the yard at ${s.realm ? "the high seat" : "the muster"}, a herald strikes your spurs off and breaks them. You are no longer a knight. −6 renown.`);
}
const _rsK = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rsK) _rsK(s); if (s.dead) return; KN(s); knightShame(s);
  if (!s.crown && BL.isKnight(s)) squireSeason(s);   // a knight-sellsword may keep one squire, before there's a court
};

BL._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
