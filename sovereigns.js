// v1.8.13 (Renzio: "big bosses from the Hollow, like Beru was to Jinwoo, the strongest summon at once; intelligent, unlike the
// beasts; each with unique abilities"): the Hollow sovereigns. Beat one, then you get ONE chance to raise it. A raised sovereign
// keeps its name and mind, ranks up in battle, speaks to you, and (v8.0.0) always comes when it's called. An heir without the art can't hold it yet: it lies down and waits.
// Each has: something it always does, something in battle, something it does for you outside battle, and more at its top rank.
// Sources: the First Knight is the deep Hollow's boss; the Gravemother lairs beyond it; Ferrus sleeps under the Ashen Reach;
// every Gloam tide's general can be raised once its tide is broken.
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
root.BLSV = 1;

C.SOVS = {
  firstknight: { name: "the First Knight", short: "the First Knight", foe: "firstknight", power: 60, dom: 40, will: 4, he: "he",
    always: "Every death knight fights a quarter harder (half, at his top rank).", battle: "Hold the line: while he's on the field your dead fight a tenth harder.",
    world: "He drills your death knights: they earn rank without battle.", top: "At Sovereign rank, the death knights' bonus doubles.",
    found: "At the bottom of the deep Hollow, the knight of the First Dark is down, and he isn't getting up. But he isn't gone, either. You can feel him in there, the oldest soul you've ever touched, waiting to see what you'll do." },
  gravemother: { name: "the Gravemother", short: "the Gravemother", power: 80, dom: 60, will: 6, he: "she",
    always: "She breeds ghouls for you every season, more as she ranks up (double at her top rank), as long as there's room.",
    battle: "The brood: win a battle with her on the field, and a tenth of the dead who went out come back as new ghouls.",
    world: "Hungry: go two years without a battle and she starts eating your skeletons.", top: "At Sovereign rank, her broods double.",
    meet: "Past the deep Hollow there's a warm place that shouldn't exist. Something huge lives in it, curled around a thousand pale eggs, and it raises its head when your dead come near. It's been breeding the Hollow's hounds since before there were men." },
  ferrus: { name: "Old Ferrus", short: "Ferrus", power: 40, dom: 35, will: 3, he: "he",
    always: "Every starfall blade you forge comes out one better (two, at his top rank).", battle: "He arms your dead in old steel: a tenth harder when he's on the field.",
    world: "Raw Hollow iron you forge comes out clean: he burns it the old way, and nobody sees.", top: "At Sovereign rank, two better instead of one.",
    meet: "Your diggers break into a forge under the Ashen Reach older than the burnt ring. A man with an anvil for a chest stands at it, hammering nothing, and has been for a thousand years. The Smith of the First Dark. Wendric Halloran learned from his marks." },
  drownedking: { name: "the Drowned King", short: "the Drowned King", power: 70, dom: 45, will: 5, he: "he",
    always: "Your dead fight a fifth harder in marsh, fords and on the coast.", battle: "The tide: a tenth harder when he's on the field.",
    world: "The rivers carry your dead unseen: suspicion falls a little faster every season.", top: "At Sovereign rank, the water bonus is a third.",
    meet: "With the drowned tide broken, its general sits on a sunken barge in the fens, crowned in weed, waiting. He doesn't run. He wants to see who beat him." },
  greyherald: { name: "the Grey Herald", short: "the Grey Herald", power: 55, dom: 40, will: 4, he: "it",
    always: "Your dead fight a fifth harder against the Gloam.", battle: "It knows the Gloam's mind: a tenth harder when it's on the field.",
    world: "Grey bands come down half as often between tides.", top: "At Sovereign rank, a third harder against the Gloam.",
    meet: "The grey tide is broken, but the thing that walked at its head is still standing in the snow on the Teeth, faceless, waiting, as if for orders that stopped coming." },
  shepherd: { name: "the Winter Shepherd", short: "the Shepherd", power: 60, dom: 40, will: 4, he: "he",
    always: "Your dead fight a sixth harder in winter.", battle: "Snow follows him: a tenth harder when he's on the field.",
    world: "No man of yours dies of the cold in a winter tide.", top: "At Sovereign rank, a quarter harder in winter.",
    meet: "The winter tide is broken. Its shepherd, a tall shape in a cloak of frozen hide, still walks its empty fold on the Teeth, crook in hand, counting sheep that aren't there." },
  sexton: { name: "the Sexton", short: "the Sexton", power: 45, dom: 35, will: 3, he: "he",
    always: "He knows every forgotten grave: a few more skeletons every season, more as he ranks up.", battle: "A tenth harder when he's on the field.",
    world: "Dead you raise near your camp are found less often: suspicion from it is halved.", top: "At Sovereign rank, his graves double.",
    meet: "The restless tide is broken. In a churchyard in the middle of your lands, a bent old man in a gravedigger's coat is still filling in a grave nobody dug. He leans on his spade and waits for you." },
  returned: { name: "the Returned", short: "the Returned", power: 65, dom: 45, will: 5, he: "they",
    always: "Your death knights fight a tenth harder: they know your blood.", battle: "A tenth harder when they're on the field.",
    world: "When you die, they keep your sovereigns awake for an heir who can't, so none of them has to lie down and wait.", top: "At Sovereign rank, your death knights a fifth harder.",
    meet: "The tide of your blood is broken. At its head, in the ruins, your own ancestor stands alone, grey-eyed, wearing the face you know from the hall's old portrait. They know your name." }
};
C.SOV_RANKS = [[0, "Risen"], [3, "Bound"], [8, "Sworn"], [15, "Sovereign"]];
// the fights: bosses with a mind
Object.assign(C.FOES, {
  sov_gravemother: { name: "the Gravemother", hp: 260, atk: 24, def: 4, undead: 1, boss: 1, deceit: 0.2 },
  sov_ferrus: { name: "Old Ferrus, Smith of the First Dark", hp: 210, atk: 23, def: 6, undead: 1, boss: 1 },
  sov_drownedking: { name: "the Drowned King", hp: 230, atk: 22, def: 4, undead: 1, boss: 1, deceit: 0.25 },
  sov_greyherald: { name: "the Grey Herald", hp: 200, atk: 21, def: 4, undead: 1, boss: 1, deceit: 0.3 },
  sov_shepherd: { name: "the Winter Shepherd", hp: 220, atk: 22, def: 5, undead: 1, boss: 1 },
  sov_sexton: { name: "the Sexton", hp: 180, atk: 20, def: 3, undead: 1, boss: 1, deceit: 0.2 },
  sov_returned: { name: "the Returned", hp: 230, atk: 23, def: 5, undead: 1, boss: 1, deceit: 0.15 }
});
for (const id in C.SOVS) { const S = C.SOVS[id]; C.CREATURES["sov_" + id] = { name: cap(S.name), wild: 1, dead: 1, sov: 1, dom: S.dom, power: S.power, rank: 4, desc: S.always }; C.SUMMON_MANA["sov_" + id] = 8; }
const TIDE_GEN = { grey: "greyherald", winter: "shepherd", drowned: "drownedking", plague: "sexton", kin: "returned" };

/* ---------- state ---------- */
const SV = s => s.sov || (s.sov = { st: {}, gone: [] });
BL.sovSt = (s, id) => SV(s).st[id];
BL.sovOwned = s => Object.keys(SV(s).st).filter(id => SV(s).st[id].yours && !SV(s).st[id].wait);
BL.sovWaiting = s => s.origin && s.sov ? Object.keys(SV(s).st).filter(id => SV(s).st[id].yours && SV(s).st[id].wait) : [];   // v8.0.0: yours, asleep below until the ruler's art can hold them
BL.sovHas = (s, id) => !!(s.origin && SV(s).st[id] && SV(s).st[id].yours && !SV(s).st[id].wait);
BL.sovRank = (s, id) => { const st = SV(s).st[id]; let r = 0; if (st) C.SOV_RANKS.forEach(([n], i) => { if ((st.xp || 0) >= n) r = i; }); return r; };
BL.sovRankName = (s, id) => C.SOV_RANKS[BL.sovRank(s, id)][1];
BL.sovName = (s, id) => id === "returned" && BL.tideKin ? `${BL.tideKin(s)} the Returned` : cap(C.SOVS[id].name);
const top = (s, id) => BL.sovRank(s, id) >= 3;
const creIdx = (s, id) => s.hollow.creatures.findIndex(c => c.key === "sov_" + id);
const inSel = (s, sel, id) => (sel && sel.creatures || []).some(i => s.hollow.creatures[i] && s.hollow.creatures[i].key === "sov_" + id);
function syncPow(s, id) { const i = creIdx(s, id); if (i >= 0) s.hollow.creatures[i].pw = Math.round(C.SOVS[id].power * (1 + 0.25 * BL.sovRank(s, id))); }
BL.sovMet = (s, id) => !!SV(s).st[id];

/* ---------- finding them ---------- */
BL.sovOffer = (s, id, ev) => offer(s, id, ev);   // v3.5.0: the Hollow board's sovereign's trail
function offer(s, id, ev) { const st = SV(s).st; if (st[id] || !s.origin) return; st[id] = { met: s.turn, xp: 0 }; if (!s.queue.includes(`${ev}:${id}`)) s.queue.push(`${ev}:${id}`); }
// the First Knight: the deep Hollow's boss is down; keep him out of the death-knight list, he's more than that
const _dg = X.DONE.dgFight;
X.DONE.dgFight = function (s, r, d, f) {
  const g = s.pending, deep = g && g.type === "dungeon" && g.site === "deephollow";
  _dg.apply(this, arguments);
  if (deep && r === "won" && f && f.foe && f.foe.boss) { SV(s).deep = 1;
    if (s.origin && BL.artRank(s) >= 2 && !SV(s).st.firstknight) { const i = g.champions.lastIndexOf(f.foe.name); if (i >= 0) g.champions.splice(i, 1); offer(s, "firstknight", "sov_rise"); } }
};
// the Gravemother: beyond the deep Hollow, once you've been to the bottom of it, at B rank
// Ferrus: under the Ashen Reach, when you dig at B rank
const _dig = X.ACT.dig;
if (_dig) X.ACT.dig = function (s, o) { const r = _dig.apply(this, arguments); if (s.origin && BL.artRank(s) >= 3 && !SV(s).st.ferrus && chance(s, 0.08)) offer(s, "ferrus", "sov_found"); return r; };
// each tide's general, when its tide is broken
BL.tideGeneral = function (s, kind) { const id = TIDE_GEN[kind]; if (id && s.origin) { if (BL.artRank(s) >= 2) offer(s, id, "sov_found"); else if (!SV(s).st[id]) SV(s).miss = [...new Set([...(SV(s).miss || []), id])]; } };   // v7.9.1: below C rank it waits for you

/* ---------- what they do ---------- */
const _sp = BL.summonPower;
BL.summonPower = function (s, sel) {
  let p = _sp(s, sel); if (!s.origin || !s.sov) return p;
  const b = s.pending && s.pending.type === "battle" ? s.pending : null, dead = p;
  const dkPow = (sel.deathknight || 0) * C.HOLLOW.deathknight.power;
  if (BL.sovHas(s, "firstknight")) p += dkPow * (top(s, "firstknight") ? 0.5 : 0.25);
  if (BL.sovHas(s, "returned")) p += dkPow * (top(s, "returned") ? 0.2 : 0.1);
  let m = 1;
  for (const id of BL.sovOwned(s)) if (inSel(s, sel, id)) m += 0.1;   // each sovereign on the field lifts the rest
  if (b && BL.sovHas(s, "drownedking") && ["marsh", "ford", "coast"].includes(b.terrain)) m += top(s, "drownedking") ? 0.33 : 0.2;
  if (b && BL.sovHas(s, "greyherald") && b.chain === "gloam") m += top(s, "greyherald") ? 0.33 : 0.2;
  if (BL.sovHas(s, "shepherd") && s.season === 3) m += top(s, "shepherd") ? 0.25 : 0.16;
  return p + dead * (m - 1);
};
const _hp = BL.hollowPower;
BL.hollowPower = function (s) { let p = _hp(s); if (!s.sov) return p; if (BL.sovHas(s, "firstknight")) p += (s.hollow.deathknight || 0) * C.HOLLOW.deathknight.power * (top(s, "firstknight") ? 0.5 : 0.25); return p; };
// a battle's worth of seasoning, in one or out of one. Says so if it makes a rank
BL.sovSeason = function (s, id) { const st = SV(s).st[id]; if (!st) return ""; const r0 = BL.sovRank(s, id); st.xp = (st.xp || 0) + 1; if (BL.sovRank(s, id) === r0) return ""; syncPow(s, id); chron(s, `${BL.sovName(s, id)} rose to ${BL.sovRankName(s, id)}.`, true); return `${BL.sovName(s, id)} is ${BL.sovRankName(s, id)} now.`; };
// after a battle: ranks, the brood, the hunger clock
const _bc = BL.battleContinue;
BL.battleContinue = function (s) {
  const b = s.pending;
  if (b && b.type === "battle" && b.summoned && !b.sovDone && s.sov) { b.sovDone = 1; SV(s).fed = s.turn;
    for (const id of BL.sovOwned(s)) if (inSel(s, b.summonSel, id)) { const t = BL.sovSeason(s, id); if (t) say(s, t); }
    if (b.result === "won" && BL.sovHas(s, "gravemother") && inSel(s, b.summonSel, "gravemother")) { const sel = b.summonSel || {}, room = BL.dominion(s) - BL.hollowUsed(s), n = Math.max(0, Math.min(Math.floor(room / 2), Math.round(((sel.skeleton || 0) + (sel.ghoul || 0)) * 0.1))); if (n) { s.hollow.ghoul += n; say(s, `The Gravemother's brood: ${n === 1 ? "one new ghoul crawls" : `${fmt(n)} new ghouls crawl`} out of the field.`); } } }
  return _bc.apply(this, arguments);
};
// Ferrus: a better blade, and raw iron burned clean
const _fb = BL.forgeBlade;
if (_fb) BL.forgeBlade = function (s, name, from, how, kind) {
  const F = BL.sf ? BL.sf(s) : null, n0 = F ? F.n : 0, fer = BL.sovHas(s, "ferrus");
  const r = _fb.apply(this, arguments);
  if (fer && F && F.n > n0) { const key = Object.keys(F.forged).filter(k => k.startsWith(`forged${F.n}_`))[0]; const B = key && F.forged[key];
    if (B) { B.pow += top(s, "ferrus") ? 2 : 1; const clean = B.tainted && how === "taint"; if (clean) B.tainted = 0; for (const k in F.forged) C.BLADES[k] = Object.assign({ at: "nowhere" }, F.forged[k]);
      return `${r} Old Ferrus takes the hammer for the last fold${clean ? ", and burns the raw iron clean the old way, where nobody sees" : ""}: it comes out better than you could make it.`; } }
  return r;
};
// every season: broods, graves, drills, the rivers, hunger
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rs) _rs(s);
  if (!s.sov || !s.origin || s.dead) return; const H = s.hollow, V = SV(s);
  const room = () => BL.dominion(s) - BL.hollowUsed(s);
  if (BL.sovHas(s, "gravemother")) { const n = Math.max(0, Math.min(Math.floor(room() / 2), (3 + 3 * BL.sovRank(s, "gravemother")) * (top(s, "gravemother") ? 2 : 1))); H.ghoul += n;
    if (V.fed != null && s.turn - V.fed > 8 && H.skeleton > 0) { const e = Math.ceil(H.skeleton * 0.03); H.skeleton -= e; if (!V.hungry || s.turn - V.hungry >= 4) { V.hungry = s.turn; say(s, `The Gravemother is hungry: she ate ${fmt(e)} of your skeletons. She wants a battle.`); } } }
  if (BL.sovHas(s, "sexton")) { const n = Math.max(0, Math.min(room(), (3 + 3 * BL.sovRank(s, "sexton")) * (top(s, "sexton") ? 2 : 1))); H.skeleton += n; }
  if (BL.sovHas(s, "firstknight") && (H.dkNames || []).length) { H.dkXp = H.dkXp || []; for (let i = 0; i < H.dkNames.length; i++) H.dkXp[i] = (H.dkXp[i] || 0) + 0.25 * (1 + BL.sovRank(s, "firstknight")); }
  if (BL.sovHas(s, "drownedking") && s.suspicion > 0) s.suspicion = Math.max(0, s.suspicion - (top(s, "drownedking") ? 2 : 1));
  // the Gravemother, once you've seen the bottom of the deep Hollow
  if (V.deep && BL.artRank(s) >= 3 && !V.st.gravemother && chance(s, 0.03)) offer(s, "gravemother", "sov_found");
  if (V.miss && V.miss.length && BL.artRank(s) >= 2) offer(s, V.miss.shift(), "sov_found");
  // a sovereign waiting to be raised or faced comes back round
  for (const id in V.st) { const st = V.st[id]; if (st.later && s.turn >= st.later && !st.yours && !st.lost) { st.later = 0; s.queue.push(`${st.beaten ? "sov_rise" : "sov_found"}:${id}`); } }
  // v8.0.0: one that lay down when an heir couldn't hold it gets up again the season they can
  if (BL.artRankRaw(s) >= 2) for (const id of BL.sovWaiting(s)) if (room() >= C.SOVS[id].dom) { const st = V.st[id]; delete st.wait; s.hollow.creatures.push({ key: "sov_" + id, name: BL.sovName(s, id), sov: id, pw: C.SOVS[id].power }); syncPow(s, id); say(s, `${BL.sovName(s, id)} is awake. It says it was only resting its eyes, and asks what year it is.`); chron(s, `${BL.sovName(s, id)} woke, and serves House ${s.house ? s.house.name : s.hero.name} again.`, true); }
  // they speak
  const own = BL.sovOwned(s);
  if (own.length && chance(s, 0.04) && !s.queue.some(q => /^sov_counsel/.test(q))) s.queue.push("sov_counsel:" + pick(s, own));
  if (own.length >= 2 && chance(s, 0.025) && !s.queue.some(q => /^sov_quarrel/.test(q))) { const a = pick(s, own), b2 = pick(s, own.filter(x => x !== a)); s.queue.push(`sov_quarrel:${a}:${b2}`); }
};
// Sexton halves the chance of being seen at grave work near camp (traces.js, graveOdds)
// your heir must hold them
const _od = BL.onDeath;
BL.onDeath = function (s, cause) {
  const own = s.sov ? BL.sovOwned(s) : [], keeper = own.includes("returned");
  const r = _od.apply(this, arguments);
  if (r && s.origin) for (const id of own) if (creIdx(s, id) < 0) SV(s).st[id].wait = 1;   // no room for it in a weaker hand: asleep, not lost
  if (r && own.length && !keeper && BL.artRankRaw(s) < 2) {
    const lost = own.filter(id => chance(s, 0.5) && !SV(s).st[id].wait);
    for (const id of lost) { SV(s).st[id].wait = 1; const i = creIdx(s, id); if (i >= 0) s.hollow.creatures.splice(i, 1); }
    if (lost.length) { say(s, `Your art isn't strong enough yet for everything you've been left. ${lost.map(id => BL.sovName(s, id)).join(" and ")} lay down in the Hollow to wait for you. ${lost.length > 1 ? "They're" : "It's"} still yours, and ${lost.length > 1 ? "they'll" : "it'll"} get up when you can hold ${lost.length > 1 ? "them" : "it"} (C rank).`); chron(s, `${lost.map(id => BL.sovName(s, id)).join(" and ")} lay down to wait until ${s.hero.name} is strong enough.`, true); }
  }
  return r;
};

/* ---------- raising: one chance ---------- */
BL.sovOdds = (s, id) => clamp(0.35 + 0.1 * Math.max(0, BL.artRank(s)) + (s.hero.stats.will - 10) * 0.015 - C.SOVS[id].will * 0.04 + (BL.mindRank ? Math.max(0, BL.mindRank(s)) * 0.03 : 0), 0.1, 0.9);
BL.sovCost = id => 25 + C.SOVS[id].will * 3;
// it takes the room it needs: your weakest dead crumble to make way (skeletons first, then ghouls)
const roomFor = (s, id) => BL.dominion(s) - BL.hollowUsed(s) + (s.hollow.skeleton || 0) + (s.hollow.ghoul || 0) * 2 >= C.SOVS[id].dom;
function makeRoom(s, id) { let need = C.SOVS[id].dom - (BL.dominion(s) - BL.hollowUsed(s)), sk = 0, gh = 0; if (need <= 0) return "";
  sk = Math.min(need, s.hollow.skeleton || 0); s.hollow.skeleton -= sk; need -= sk; if (need > 0) { gh = Math.min(Math.ceil(need / 2), s.hollow.ghoul || 0); s.hollow.ghoul -= gh; }
  return ` To make room, ${[sk ? `${fmt(sk)} skeleton${sk > 1 ? "s" : ""}` : "", gh ? `${fmt(gh)} ghoul${gh > 1 ? "s" : ""}` : ""].filter(Boolean).join(" and ")} crumbled to dust.`; }
function rise(s, id, h) {
  const st = SV(s).st[id], S = C.SOVS[id];
  s.hero.mana -= BL.sovCost(id); X.addNecro(s, 80);
  const crumble = makeRoom(s, id);
  if (!h.chance(s, BL.sovOdds(s, id))) { st.lost = 1; chron(s, `Tried to raise ${BL.sovName(s, id)}, and failed. It's gone for good.`, true); return `You reach into the Hollow and take hold of ${BL.sovName(s, id)}, and it's like holding a river. It slips through you and goes where the old dead go. There won't be another chance.`; }
  st.yours = 1; st.since = s.turn; st.xp = 0;
  s.hollow.creatures.push({ key: "sov_" + id, name: BL.sovName(s, id), sov: id, pw: S.power });
  sys(s, `[SYSTEM] ${BL.sovName(s, id)} is yours: a Hollow sovereign.`); chron(s, `Raised ${BL.sovName(s, id)}, a sovereign of the Hollow.`, true);
  return `${BL.sovName(s, id)} rises.${crumble} It looks at you, and you feel it weigh you up: mind, will, blood. Then it kneels. "${{ firstknight: "I held the line for a king once. I'll hold it for you.", gravemother: "Feed me, little lord, and my children are yours.", ferrus: "Bring me iron. I'll show you what it's for.", drownedking: "The water forgets nothing. Neither will I.", greyherald: "I have no master now. Give me one.", shepherd: "Every flock needs a shepherd. Show me yours.", sexton: "I know where they're all buried. All of them.", returned: "You've done well with what we left you. Let me help." }[id]}"`;
}

/* ---------- events ---------- */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const A = s => (s.evArg || [])[0];
ev({ id: "sov_found", valid: s => !!(C.SOVS[A(s)] && SV(s).st[A(s)] && !SV(s).st[A(s)].yours && !SV(s).st[A(s)].lost), title: s => cap(C.SOVS[A(s)].name),
  text: s => `${C.SOVS[A(s)].meet} ${id2he(A(s))} is a sovereign of the Hollow: beat ${id2him(A(s))}, and you'll have one chance to raise ${id2him(A(s))}.`,
  choices: s => [
    { t: "Face it", hint: "A fight to the end, yours and your dead's. Win, and you get one chance to raise it.", req: s2 => s2.hero.hp < BL.maxHp(s2) * 0.6 ? "You're too hurt. Come back when you've healed." : null,
      go(s2, h) { const id = A(s2); SV(s2).st[id].tried = s2.turn; X.H.fight(s2, "sov_" + id, 1, `${cap(C.SOVS[id].name)} comes for you.`, "sov", { sov: id, risk: 0.15 }); return ""; } },
    { t: "Not yet", hint: "It'll still be there in a year.", go(s2) { SV(s2).st[A(s2)].later = s2.turn + 4; return "You back away. It lets you."; } }
  ] });
const id2he = id => cap(C.SOVS[id].he === "she" ? "she" : C.SOVS[id].he === "it" ? "it" : C.SOVS[id].he === "they" ? "they" : "he");
const id2him = id => C.SOVS[id].he === "she" ? "her" : C.SOVS[id].he === "it" ? "it" : C.SOVS[id].he === "they" ? "them" : "him";
const _ef = X.DONE.eventFight;
X.DONE.eventFight = function (s, r, d, f) {
  if (!d || !d.sov) return _ef(s, r, d, f);
  const id = d.sov, st = SV(s).st[id];
  if (r === "won") { st.beaten = 1; s.renown += 10; chron(s, `Beat ${BL.sovName(s, id)}, a sovereign of the Hollow.`, true); say(s, `${BL.sovName(s, id)} is down. +10 renown.`); s.queue.unshift("sov_rise:" + id); return; }
  st.later = s.turn + 4; say(s, `${BL.sovName(s, id)} was too much for you. You got away. It'll still be there.`);
};
ev({ id: "sov_rise", valid: s => !!(C.SOVS[A(s)] && SV(s).st[A(s)] && !SV(s).st[A(s)].yours && !SV(s).st[A(s)].lost), title: s => `Raise ${A(s) === "returned" ? BL.sovName(s, A(s)) : C.SOVS[A(s)].name}?`,
  text: s => { const id = A(s); return `${id === "firstknight" ? C.SOVS.firstknight.found : `${BL.sovName(s, id)} lies beaten.`} You have one chance. If the Hollow won't hold ${id2him(id)}, ${id2he(id).toLowerCase()} goes where the old dead go, for good.\n\nRaised, ${id2he(id).toLowerCase()} keeps ${id === "returned" ? "their" : C.SOVS[id].he === "she" ? "her" : C.SOVS[id].he === "it" ? "its" : "his"} mind. Always: ${C.SOVS[id].always} In battle: ${C.SOVS[id].battle} For you: ${C.SOVS[id].world} ${C.SOVS[id].top}`; },
  choices: s => [
    { t: "Raise it", hint: `${Math.round(BL.sovOdds(s, A(s)) * 100)}% it holds. ${BL.sovCost(A(s))} mana, ${C.SOVS[A(s)].dom} room${BL.dominion(s) - BL.hollowUsed(s) < C.SOVS[A(s)].dom ? " (your weakest dead crumble to make it)" : ""}. One chance.`,
      req: s2 => s2.hero.mana < BL.sovCost(A(s2)) ? `Needs ${BL.sovCost(A(s2))} mana.` : !roomFor(s2, A(s2)) ? `Needs ${C.SOVS[A(s2)].dom} room in the Hollow.` : null,
      go(s2, h) { return rise(s2, A(s2), h); } },
    { t: "Not yet", hint: "Bind it where it lies and come back within the year, with more mana or more room.", show: s2 => (SV(s2).st[A(s2)].waits || 0) < 3 || s2.hero.mana < BL.sovCost(A(s2)) || !roomFor(s2, A(s2)),   // v7.9.1: never lost only because you were short
     
      go(s2) { const st = SV(s2).st[A(s2)]; st.waits = (st.waits || 0) + 1; st.beaten = 1; st.later = s2.turn + 2; return "You bind it where it lies with what you have. It won't hold forever."; } },
    { t: "Let it go", go(s2) { SV(s2).st[A(s2)].lost = 1; return "You let it go back into the grey. Some things should stay dead."; } }
  ] });
const SEAS = "A battle's worth of seasoning for them. The other will do as you say.";
const COUNSEL = {
  firstknight: ["\"Your knights are soft,\" says the First Knight. \"Give me the yard for a season.\"", "Your death knights drill under him all winter.", s => { const H = s.hollow; H.dkXp = H.dkXp || []; (H.dkNames || []).forEach((n, i) => { H.dkXp[i] = (H.dkXp[i] || 0) + 1; }); }],
  gravemother: ["\"I'm hungry,\" says the Gravemother, in the dark behind your eyes. \"Give me fifty.\"", s => s.hollow.skeleton >= 2 ? "She eats them, slowly, and purrs, and in the morning there are half as many ghouls." : "There's nothing to give her but your apologies. She eats those.", s => { const n = Math.min(50, s.hollow.skeleton || 0) & ~1; s.hollow.skeleton -= n; s.hollow.ghoul = (s.hollow.ghoul || 0) + n / 2; }],
  ferrus: ["\"There's iron under the Reach still,\" says Old Ferrus. \"Dig.\"", "He marks the places on a map in soot.", s => { if (s.dark) s.dark.bed = 1; }],
  drownedking: ["\"Your secret leaks,\" says the Drowned King. \"Let the rivers have the ones who talk.\"", "Three men who'd been talking don't come home. Nobody talks for a while.", s => { s.suspicion = Math.max(0, s.suspicion - 6); }],
  greyherald: ["\"It's stirring,\" says the Grey Herald. \"Not yet. But I can hear it.\"", "You know how long the quiet has left.", s => { if (s.dark && s.dark.at && !s.dark.come) s.dark.at = Math.max(s.turn + 4, s.dark.at + 4); }],
  shepherd: ["\"Count your flock,\" says the Shepherd. \"Before the snow does.\"", "Your granaries are full before winter.", s => { s.gold += 60; }],
  sexton: ["\"There's an old battlefield under the barley at Brindle,\" says the Sexton. \"Nobody remembers it. I do.\"", "Forty old soldiers climb out of the barley by night.", s => { const n = Math.max(0, Math.min(40, BL.dominion(s) - BL.hollowUsed(s))); s.hollow.skeleton += n; }],
  returned: ["\"You hold yourself like your grandfather,\" say the Returned. \"Don't make his mistakes.\"", "They tell you the house's old secrets, the ones nobody wrote down.", s => { s.hero.lore = (s.hero.lore || 0) + 1; }]
};
ev({ id: "sov_counsel", valid: s => !!(C.SOVS[A(s)] && BL.sovHas(s, A(s))), title: s => `${BL.sovName(s, A(s))} speaks`,
  text: s => COUNSEL[A(s)][0],
  choices: s => [
    { t: "Do as it asks", go(s2) { const id = A(s2), w = COUNSEL[id][1], t = typeof w === "function" ? w(s2) : w; COUNSEL[id][2](s2); return t; } },
    { t: "Not this time", go(s2) { return `${BL.sovName(s2, A(s2))} bows its head. "It was only a thought," it says. That's all. It'd wait a hundred years to say it again.`; } }
  ] });
ev({ id: "sov_quarrel", valid: s => { const [a, b] = s.evArg || []; return !!(BL.sovHas(s, a) && BL.sovHas(s, b)); }, title: "Your sovereigns quarrel",
  text: s => { const [a, b] = s.evArg; return `${BL.sovName(s, a)} and ${BL.sovName(s, b).replace(/^The /, "the ")} have been at each other in the Hollow for a month. ${a === "firstknight" || b === "firstknight" ? "The First Knight calls the other an animal with no honour." : "Each says the other is wasting your dead."} Both want you to choose.`; },
  choices: s => { const [a, b] = s.evArg; return [
    { t: `Side with ${BL.sovName(s, a).replace(/^The /, "the ")}`, hint: SEAS, go(s2) { const t = BL.sovSeason(s2, a); return `${BL.sovName(s2, b)} says you're wrong, at length, and then does it your way to the letter. ${t}`.trim(); } },
    { t: `Side with ${BL.sovName(s, b).replace(/^The /, "the ")}`, hint: SEAS, go(s2) { const t = BL.sovSeason(s2, b); return `${BL.sovName(s2, a)} says you're wrong, at length, and then does it your way to the letter. ${t}`.trim(); } },
    { t: "Let them settle it, once", hint: "15 mana to hold the roof up. A battle's seasoning for both.", req: s2 => s2.hero.mana < 15 ? "Needs 15 mana." : null, go(s2) { s2.hero.mana -= 15; const t = [BL.sovSeason(s2, a), BL.sovSeason(s2, b)].filter(Boolean).join(" "); return `It goes on for three nights, and dust comes down in the kitchens. On the fourth morning they're standing side by side, looking straight ahead, and neither will say who won. ${t}`.trim(); } }
  ]; } });
// v8.0.0 (Renzio): the dead are always yours. No loyalty, no sulking, and whatever an old save had walk out of the Hollow only lay down
const _mig = BL.migrate; BL.migrate = function (s) { if (_mig) _mig(s); if (s.sov && s.sov.st) for (const id in s.sov.st) { const st = s.sov.st[id]; delete st.loyal; if (st.free || st.yours && !st.lost && !((s.hollow && s.hollow.creatures) || []).some(c => c.sov === id)) { delete st.free; st.wait = 1; } } for (const c of (s.hollow && s.hollow.creatures) || []) if (c.fl) delete c.fl.loyal; };
/* ---------- v1.8.42 (Renzio: "for one-on-ones like beast fights and sovereigns, only a few death knights or beasts; no skeletons or
   ghouls; and let them take the hit"): in a fight with no army, up to C.FIGHT_PLACES of your big dead come: death knights, wights,
   revenants, raised beasts, sovereigns. A bone giant fills two places; the bound companies (bone archers, grave riders) and the
   rank and file stay home. In the Hollow they still come free. If they fall: each death knight, wight or revenant is destroyed
   (gone for good) on a coin toss (40%); beasts and sovereigns are never destroyed, they limp home hurt and sit out 4 seasons. ---------- */
C.FIGHT_PLACES = 3;
const placesOf = c => c.key === "bonegiant" ? 2 : 1;
BL.creHurt = (s, c) => !!(c && c.hurt && c.hurt > s.turn);
const fightOk = c => c && C.CREATURES[c.key] && !C.BIND[c.key] || (c && c.key === "bonegiant");
const _csOne = BL.clampSummon;
BL.clampSummon = function (s, sel, where) {
  const out = _csOne(s, sel, where), H = s.hollow;
  out.creatures = (out.creatures || []).filter(i => !BL.creHurt(s, H.creatures[i]));
  if (where !== "fight") return out;
  out.skeleton = 0; out.ghoul = 0;
  let left = C.FIGHT_PLACES; const keep = [];
  for (const i of out.creatures) { const c = H.creatures[i]; if (!fightOk(c) || placesOf(c) > left) continue; keep.push(i); left -= placesOf(c); }
  out.creatures = keep; out.deathknight = Math.min(out.deathknight || 0, left);
  if (out.deathknight) { out.co = (out.co || []).slice(0, out.deathknight - 1); } else { delete out.lead; delete out.co; }
  return out;
};
BL.fightPlaces = (s, sel) => (sel.deathknight || 0) + (sel.creatures || []).reduce((a, i) => a + (s.hollow.creatures[i] ? placesOf(s.hollow.creatures[i]) : 0), 0);
const _spOne = BL.summonPreset;
BL.summonPreset = function (s, kind, where) {
  if (where !== "fight" || kind === "none") return _spOne.apply(this, arguments);
  if (kind === "last") return BL.clampSummon(s, s.lastSummon || {}, where);
  const H = s.hollow, mana = s.hero.mana, cand = [];
  if (kind !== "beasts") for (let k = 0; k < Math.min(C.FIGHT_PLACES, H.deathknight || 0); k++) cand.push({ dk: 1, pw: C.HOLLOW.deathknight.power, mana: C.SUMMON_MANA.deathknight });
  H.creatures.forEach((c, i) => { if (fightOk(c) && !BL.creHurt(s, c) && (kind !== "beasts" || !C.CREATURES[c.key].dead || C.CREATURES[c.key].sov)) cand.push({ i, pw: BL.crePow(c), mana: C.SUMMON_MANA[c.key] || 10, pl: placesOf(c) }); });
  cand.sort(kind === "cheap" ? (a, b) => a.mana - b.mana : (a, b) => b.pw - a.pw);
  let sel = { skeleton: 0, ghoul: 0, deathknight: 0, creatures: [] }, left = C.FIGHT_PLACES;
  for (const c of cand) { const pl = c.pl || 1; if (pl > left) continue; const t2 = c.dk ? { ...sel, deathknight: sel.deathknight + 1 } : { ...sel, creatures: sel.creatures.concat(c.i) }; if (BL.summonCost(s, t2, where) > mana) continue; sel = t2; left -= pl; }
  return BL.clampSummon(s, sel, where);
};
BL.loseOne = function (s, a) {
  const H = s.hollow, lost = [], hurt = [];
  for (let k = 0; k < (a.used.deathknight || 0); k++) if (chance(s, 0.4)) { H.deathknight = Math.max(0, H.deathknight - 1); lost.push("a death knight"); }
  if (a.used.skeleton || a.used.ghoul) for (const k of ["skeleton", "ghoul"]) if (a.used[k]) H[k] = Math.max(0, H[k] - Math.ceil(a.used[k] * 0.5));
  for (const n of a.cres || []) {
    const c = H.creatures.find(x => x.name === n); if (!c) continue;
    const D = C.CREATURES[c.key];
    if (D.dead && !D.sov && chance(s, 0.4)) { H.creatures = H.creatures.filter(x => x !== c); lost.push(n); }
    else { c.hurt = s.turn + 4; hurt.push(n); }
  }
  BL.syncDK(s);
  if (lost.length) say(s, `Destroyed: ${lost.join(", ")}. Destroyed dead are gone for good.`);
  if (hurt.length) say(s, `${hurt.join(" and ")} limped back into the Hollow, hurt: ${hurt.length > 1 ? "they" : "it"} won't fight for 4 seasons.`);
};
// a sovereign's fight: your dead may come (the rule above), and underground nobody sees; a tide's general is met on the field
const SOV_UNDER = { firstknight: 1, gravemother: 1, ferrus: 1 };
const _hfOne = X.H.fight;
X.H.fight = function (s, key, scale, intro, ev, data) {
  _hfOne.apply(this, arguments);
  const f = s.pending;
  if (data && data.sov && f && f.type === "fight") { f.ctx.summon = true; if (SOV_UNDER[data.sov]) f.ctx.witnesses = false; }
};
BL._evmap = null;
if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
