// v1.8.16 (Renzio: "why do agents guard me when I have Pillars whose job is to guard me?"; "the First Pillar controls the
// shifts, like a lord commander"): guard posts. Every Pillar not away has a post: at your side (they ride with you in battle
// and stop knives), guarding your family (your heir and your spouse can be targets now), or in the yard (they drill: slow sword
// progress, and your own keep holds out longer under siege). The First Pillar arranges the posts unless you set one yourself;
// a First Pillar with more command makes every guard better. Agents don't stand guard any more: they watch the household,
// catching assassins and moles before they reach you.
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
root.BLGD = 1;

C.POSTS = { you: { name: "At your side", short: "Your side" }, family: { name: "Guarding your family", short: "Family" }, yard: { name: "In the yard", short: "The yard" } };
const K_ = s => s.court;
BL.hasFamily = s => !!((BL.heir && BL.heir(s)) || (BL.spouse && BL.spouse(s)));
BL.keeperOf = s => K_(s) && K_(s).wall.find(w => w.keeper);
BL.postOf = (s, w) => w.held || w.away || (s.ledBy && (s.ledBy["pillar:" + w.id] === s.turn || (w.keeper && s.ledBy.keeper === s.turn))) ? "away" : (w.post && C.POSTS[w.post] ? w.post : "you");   // v1.8.18: a Pillar leading a job this season is away
// the First Pillar (or, without one, the Pillars among themselves) arranges every post you haven't set
BL.arrangePosts = function (s) {
  const K = K_(s); if (!K || !K.wall.length) return;
  const free = K.wall.filter(w => BL.postOf(s,w)!=="away"), fam = BL.hasFamily(s), n = free.length;
  const want = { you: n >= 3 ? 2 : Math.min(1, n), family: fam && n >= 2 ? (n >= 5 ? 2 : 1) : 0 };
  const have = { you: 0, family: 0, yard: 0 };
  for (const w of free) if (w.postSet) { if (w.post === "family" && !fam) w.post = "you"; have[BL.postOf(s, w)]++; }
  const auto = free.filter(w => !w.postSet).sort((a, b) => (b.keeper ? 1 : 0) - (a.keeper ? 1 : 0) || (b.sword || 0) - (a.sword || 0) || (b.skill || 0) - (a.skill || 0));
  for (const w of auto) { const p = have.you < want.you ? "you" : have.family < want.family ? "family" : "yard"; w.post = p; have[p]++; }
  if (!free.some(w => BL.postOf(s, w) === "you") && auto.length) { const w = auto[0]; have[w.post]--; w.post = "you"; }
};
BL.setPost = function (s, id, post) {
  const w = K_(s) && K_(s).wall.find(x => x.id === +id); if (!w || BL.postOf(s,w)==="away") return "";
  if (post === "auto") { w.postSet = 0; BL.arrangePosts(s); return `${w.name}'s post is left to ${BL.keeperOf(s) && !w.keeper ? `${BL.keeperOf(s).name}, your First Pillar` : "the Pillars"}: ${C.POSTS[BL.postOf(s, w)].name.toLowerCase()}.`; }
  if (!C.POSTS[post]) return ""; if (post === "family" && !BL.hasFamily(s)) return "You have no heir or spouse to guard yet.";
  w.post = post; w.postSet = 1; BL.arrangePosts(s);
  return `${w.name}: ${C.POSTS[post].name.toLowerCase()}.`;
};
BL.onPost = (s, post) => K_(s) ? K_(s).wall.filter(w => !w.away && BL.postOf(s, w) === post) : [];
// how good a guard: the best sword on the post, the others beside them, and the First Pillar's command over all of it
BL.guardOdds = function (s, post) {
  const L = BL.onPost(s, post); if (!L.length) return 0; const k = BL.keeperOf(s);
  return clamp(0.45 + Math.max(...L.map(w => w.sword || 0)) * 0.08 + (L.length - 1) * 0.08 + (k ? (k.skill || 0) * 0.015 : 0), 0.3, 0.95);
};
BL.bestOn = (s, post) => BL.onPost(s, post).sort((a, b) => (b.sword || 0) - (a.sword || 0))[0];

/* ---------- battle: only those at your side ride with you ---------- */
// v8.2.1: and somebody who's still a stranger to you puts half as much heart into your men
const _obs = BL.onBattleStart;
BL.onBattleStart = function (s, b) {
  const K = K_(s); const had = b.morale ? b.morale.you : 0;
  if (_obs) _obs(s, b);
  if (!K || b.led || !K.wall.length || !b.wallsworn) return;
  BL.arrangePosts(s);
  const old = Math.min(20, K.wall.length * 4) + (K.wall.some(w => w.keeper) ? 4 : 0), side = BL.onPost(s, "you");
  const neu = Math.min(20, side.reduce((a, w) => a + (w.bond < 25 ? 2 : 4), 0)) + (side.some(w => w.keeper) ? 4 : 0);
  b.morale.you += neu - old; b.wallsworn = side.map(w => w.id);
  const i = (b.log || []).findIndex(l => typeof l === "string" && l.indexOf("The Pillars ride at your side") === 0);
  if (i >= 0) b.log[i] = side.length ? `The Pillars ride at your side: ${side.map(w => w.name).join(", ")}.` : "None of your Pillars ride with you: they're at their posts.";
};
/* ---------- the yard ---------- */
const NEED = r => 60 + 40 * r;
// Pair the yard before any ranks change. One senior sword takes one pupil.
BL.pillarLessons = function (s) {
  const yard = BL.onPost(s, "yard").filter(w => !w.held);
  const teachers = yard.filter(w => w.sword >= 4).sort((a,b) => b.sword - a.sword || a.id - b.id);
  return yard.filter(w => (w.sword || 0) < 4).sort((a,b) => (a.sword || 0) - (b.sword || 0) || a.id - b.id)
    .map((pupil,i) => ({ pupil, teacher: teachers[i], points: teachers[i] ? 14 : 8, need: NEED(pupil.sword || 0) }));
};
BL.drillPillars = function (s) {
  for (const {pupil, teacher, points, need} of BL.pillarLessons(s)) {
    pupil.spx = (pupil.spx || 0) + points;
    if (pupil.spx < need) continue;
    pupil.spx = 0;
    pupil.sword = (pupil.sword || 0) + 1;
    const rank = C.RANKS[pupil.sword];
    say(s, `${pupil.name} reached sword ${rank} in the yard${teacher ? " under " + teacher.name : ""}.`);
    BL.bookDeed(s, pupil, `Rose to sword ${rank} in the yard${teacher ? " under " + teacher.name : ""}.`);
    if (teacher) BL.bookDeed(s, teacher, `Trained ${pupil.name} to sword ${rank} in the yard.`);
  }
};
const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rs) _rs.apply(this, arguments);
  const K = K_(s); if (!K || s.dead) return; BL.arrangePosts(s);
  BL.drillPillars(s);
};
const _ho = BL.holdout;
BL.holdout = function (s, id) { const r = s.realm && s.realm.hold[id], base = _ho(s, id); if (!r || r.liege !== "you" || r.lord) return base; const y = BL.onPost(s, "yard").length; return base + Math.min(2, y); };

/* ---------- agents watch the household ---------- */
BL.setWatch = function (s, ref) {
  const I = s.intr; if (!I) return ""; if (!ref) { I.watch = null; return "No one watches the household in particular."; }
  const a = I.agents.find(x => "ag:" + x.id === ref); if (!a || a.away || a.planted) return "";
  I.watch = ref; return `${a.name} watches the household now: the servants, the kitchens, the gate. Knives will have a harder time getting near you.`;
};
BL.watcher = s => { const I = s.intr; if (!I || !I.watch) return null; const a = I.agents.find(x => "ag:" + x.id === I.watch); return a && !a.away && !a.planted ? a : null; };

/* ---------- knives for your family ---------- */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const AR = s => s.evArg || [];
const who = (s, t) => t === "spouse" ? BL.spouse(s) : BL.heir(s);
ev({ id: "assassin_kin", valid: s => !!(C.HOUSES[AR(s)[0]] && who(s, AR(s)[1])), title: "A knife for your family",
  text: s => { const [h, t] = AR(s), p = who(s, t); return `House ${C.HOUSES[h].name} can't reach you, so they've sent someone for ${t === "spouse" ? "your spouse" : "your heir"}, ${p.name}. A new groom in the stables, a blade in the straw.`; },
  choices: s => { const [h, t] = AR(s), g = BL.bestOn(s, "family"), odds = BL.guardOdds(s, "family"); return [
    ...(g ? [{ t: `${g.name} is with them`, hint: `${Math.round(odds * 100)}% ${g.sex === "f" ? "she" : "he"} stops it.`, go(s2, h2) {
      if (h2.chance(s2, odds)) { g.bond = clamp((g.bond || 0) + 4, 0, 100); if (BL.bookDeed) BL.bookDeed(s2, g, `Killed an assassin of House ${C.HOUSES[h].name} sent for ${who(s2, t).name}.`); s2.realm.houses[h].op -= 5; return `${g.name} saw the groom's hands and knew. It's over in a breath. ${who(s2, t).name} never even saw the knife.`; }
      return hurt(s2, h, t, h2, `He gets past ${g.name}, but not far. `); } }] : []),
    { t: g ? "Trust the house guards instead" : "Hope the house guards are enough", hint: `${g ? "" : "No Pillar is guarding your family. "}Worse than even odds.`, go(s2, h2) { if (h2.chance(s2, 0.45)) return "The house guards catch him in the stable yard. Lucky."; return hurt(s2, h, t, h2, ""); } }
  ]; } });
function hurt(s, h, t, h2, lead) {
  const p = who(s, t); s.realm.houses[h].op -= 5;
  if (t !== "spouse" && h2.chance(s, 0.35) && p && p.id != null) { p.alive = 0; p.died = s.turn; h2.chron(s, `${p.name}, your heir, was murdered by an assassin of House ${C.HOUSES[h].name}.`, true); return `${lead}${p.name} is dead. House ${C.HOUSES[h].name} did this.`; }
  if (p) h2.chron(s, `An assassin of House ${C.HOUSES[h].name} wounded ${p.name}.`, true);
  return `${lead}${p ? p.name : "They"} took the knife in the arm and lived. You'll remember House ${C.HOUSES[h].name}.`;
}
BL._evmap = null;
if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
