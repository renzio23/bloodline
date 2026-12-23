/* Bloodline v2.0.1 (Bloodline 2.0, phase 1): every action previews what it costs, its odds and what changes, before you commit.
   Instead of a hand-written guess per action (there are ~60, across 30 modules), the preview plays the action out on copies of
   your game, each with its own luck, and reports what usually happens. So the numbers shown are the game's own rules, and they
   can't drift from what the action really does.
   - BL.preview(s, id, opt, n=12) -> { n, d: { gold: {avg, lo, hi}, ... }, fight: { n, won }, battle: { n, won }, died, event, ms }
     A fight, a battle, a delve or a raising that the action starts is played the plain way (parry the heavy blow, feint a guard,
     strike when the foe is nearly down; the usual battle plan), so fight odds are "playing it plain": a careful player does better.
     An event that asks you something stops that copy there: the preview says something may come up, and never chooses for you.
   - Your own luck is untouched: copies get their own seeds (never your game's next roll), and Math.random is put back after.
   - BL.previewLines(P) -> short lines for the UI ("Gold −3", "Wins about 7 in 10 (playing it plain)").
   - BL.whyLine(s, before, kind) -> one line on why a result went the way it did (v2.0.1, every results pop-up). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C;
root.BLPV = 1;

const KEYS = [["gold", "Gold", s => Math.floor(s.gold)], ["food", "Food", s => Math.floor(s.food)], ["renown", "Renown", s => Math.floor(s.renown)],
  ["men", "Men", s => BL.men(s)], ["hp", "Health", s => Math.round(s.hero.hp)], ["mana", "Mana", s => Math.round(s.hero.mana || 0)],
  ["suspicion", "Suspicion", s => Math.round(s.suspicion || 0)], ["infamy", "Infamy", s => Math.round(s.infamy || 0)],
  ["dead", "The dead", s => BL.hollowCount ? BL.hollowCount(s) : 0], ["lore", "Lore", s => s.hero.lore || 0],
  ["sword", "Sword xp", s => Math.round(s.hero.sword || 0)], ["necro", "Necromancy xp", s => Math.round(s.hero.necro || 0)],
  ["gen", "Generalship xp", s => Math.round(s.hero.gen || 0)], ["mind", "Mind xp", s => Math.round(s.hero.mind || 0)], ["fire", "Fire xp", s => Math.round(s.hero.fire || 0)]];
const snap = s => { const o = {}; for (const [k, , f] of KEYS) { try { o[k] = f(s); } catch (e) { o[k] = 0; } } return o; };
BL.previewSnap = snap;
const mulberry = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// play whatever the action started, the plain way; stop at a question only you should answer
function playOut(s, out) {
  for (let g = 0; g < 300 && s.pending && !s.dead; g++) {
    const p = s.pending;
    if (p.type === "event") { if (p.result != null) { BL.eventContinue(s); continue; } out.event = (out.event || 0) + 1; return; }
    if (p.type === "fight") {
      if (p.over) { out.fight = out.fight || { n: 0, won: 0 }; out.fight.n++; if (p.over === "won") out.fight.won++; BL.fightContinue(s); continue; }
      const M = BL.fightMoves(s).filter(m => m.ok && m.id !== "yield"), has = id => M.some(m => m.id === id);
      const tell = String(p.tell || ""), shown = /guard|waits|defensive|watching|hunkers|coils|crouches behind|paces|beats its wings/i.test(tell) ? "guard" : /heavy|crush|winds|high|rears|rises|lifts|arches|glow|spring|everything/i.test(tell) ? "heavy" : "attack";
      let m = shown === "guard" ? "feint" : "parry";
      if (p.foe && p.foe.hp < BL.swordPow(s) * 1.1 && shown !== "guard") m = "strike";
      if (has("summon") && p.ctx && !p.ctx.witnesses) m = "summon";
      if (s.hero.hp < BL.maxHp(s) * 0.2 && has("flee")) m = "flee";
      if (!has(m)) m = (M[0] || {}).id; if (!m) return;
      BL.fight(s, m); continue;
    }
    if (p.type === "dungeon") {
      const ch = BL.dungeonChoices(s).filter(c => c.ok), hpOk = s.hero.hp > BL.maxHp(s) * 0.55;
      const c = ch.find(x => x.id === "rest") || ch.find(x => ["host", "take", "read", "speak", "pick", "disarm", "fight"].includes(x.id)) || (hpOk ? ch.find(x => x.id === "deeper") : ch.find(x => x.id === "leave")) || ch[0];
      if (!c) return; BL.dungeon(s, c.id); continue;
    }
    if (p.type === "battle") {
      if (p.phase === "setup") { const T = BL.tacticOptions(s).filter(t => t.ok), pref = ["spearhead", "gravetide", "bonewall", "hammer", "feigned", "pass", "shieldwall", "line"];
        const t = pref.map(x => T.find(y => y.id === x)).find(Boolean) || T[0]; if (t) BL.battleSetup(s, "tactic", t.id); BL.battleSetup(s, "scout"); BL.battleSetup(s, "begin"); continue; }
      if (p.phase === "done") { out.battle = out.battle || { n: 0, won: 0 }; out.battle.n++; if (p.result === "won") out.battle.won++; BL.battleContinue(s); continue; }
      const ids = BL.roundChoices(s).filter(c => c.ok).map(c => c.id);
      let c = p.round === 1 ? (ids.includes("loose") ? "loose" : p.att === "them" ? "hold" : "advance") : p.round === 2 ? (ids.includes("feign") ? "feign" : "reserve") : (ids.includes("pursue") ? "pursue" : "press");
      if (ids.includes("summon") && p.hollowHost && !p.summonSel) c = "summon";   // free in the Hollow
      if (!ids.includes(c)) c = ids[0]; if (!c) return; BL.battleRound(s, c); continue;
    }
    if (p.type === "raise") { const I = BL.raiseInfo(s); BL.raise(s, I.dk ? "dk" : I.maxSk > 0 ? "skeleton" : "leave"); continue; }
    if (p.type === "trophy") { const ch = BL.trophyChoices(s).filter(c => c.ok); BL.trophy(s, (ch.find(c => c.id === "raise") || ch[0]).id); continue; }
    out.event = (out.event || 0) + 1; return;   // anything else asks you: the preview stops
  }
}

BL.preview = function (s, id, opt, n) {
  n = n || 12;
  const t0 = Date.now(), json = BL.serialize(s), before = snap(s), R = Math.random, rows = [], out = { n: 0, died: 0, event: 0 };
  try {
    for (let i = 0; i < n; i++) {
      const c = JSON.parse(json), seed = (Math.imul(s.turn + 1, 2654435761) ^ Math.imul(i + 7, 40503) ^ (s.rng || 0)) >>> 0;
      c.rng = (seed ^ 0x5bd1e995) >>> 0; Math.random = mulberry(seed);
      let ok = false; try { ok = BL.act(c, id, opt || {}); } catch (e) { ok = false; }
      if (!ok) { if (!i) return null; continue; }
      const o = {}; try { playOut(c, o); } catch (e) {}
      if (o.fight) { out.fight = out.fight || { n: 0, won: 0 }; out.fight.n += o.fight.n; out.fight.won += o.fight.won; }
      if (o.battle) { out.battle = out.battle || { n: 0, won: 0 }; out.battle.n += o.battle.n; out.battle.won += o.battle.won; }
      if (o.event) out.event++;
      if (c.dead) out.died++;
      rows.push(snap(c)); out.n++;
    }
  } finally { Math.random = R; }
  if (!out.n) return null;
  out.d = {};
  for (const [k] of KEYS) { const v = rows.map(r => (r[k] || 0) - (before[k] || 0)); if (!v.some(x => x)) continue; out.d[k] = { avg: v.reduce((a, x) => a + x, 0) / v.length, lo: Math.min(...v), hi: Math.max(...v) }; }
  out.ms = Date.now() - t0;
  return out;
};

// "7 in 10" reads faster on a phone than 68%
const inTen = p => { const k = Math.round(p * 10); return k >= 10 ? "almost always" : k <= 0 ? "almost never" : `about ${k} in 10`; };
const num = x => { const a = Math.abs(Math.round(x)); return (x > 0 ? "+" : x < 0 ? "\u2212" : "") + BL.fmt(a); };
const range = (lo, hi) => Math.round(lo) === Math.round(hi) ? num(lo) : `${num(lo)} to ${num(hi)}`;
BL.previewLines = function (P) {
  if (!P) return [];
  const L = [];
  if (P.fight && P.fight.n) L.push({ k: "odds", t: `Wins ${inTen(P.fight.won / P.fight.n)}`, sub: "playing it plain" });
  if (P.battle && P.battle.n) L.push({ k: "odds", t: `The battle: won ${inTen(P.battle.won / P.battle.n)}`, sub: "the usual plan" });
  const order = ["gold", "food", "renown", "men", "hp", "mana", "suspicion", "infamy", "dead", "lore", "sword", "necro", "gen", "mind", "fire"];
  const bad = { suspicion: 1, infamy: 1 };
  for (const k of order) { const d = P.d[k]; if (!d || Math.abs(d.avg) < 0.5 && Math.abs(d.hi - d.lo) < 1) continue;
    const name = KEYS.find(x => x[0] === k)[1], good = bad[k] ? d.avg < 0 : d.avg > 0;
    const tight = Math.round(d.lo) === Math.round(d.hi) || (Math.abs(d.hi - d.lo) < Math.abs(d.avg) * 0.15 && Math.round(d.avg) !== 0);
    L.push({ k, t: `${name} ${tight ? num(d.avg) : range(d.lo, d.hi)}`, good }); }
  if (P.died) L.push({ k: "death", t: `You died in ${P.died} of ${P.n} tries`, good: false });
  if (P.event) L.push({ k: "event", t: "Something may come up that needs your answer", good: null });
  return L;
};

/* v2.0.1: why a result went the way it did, in one line. before = BL.previewSnap(s) taken just before the action,
   P = the preview shown (if any). Reads the fight or battle that just ended; otherwise names the biggest change. */
BL.whyLine = function (s, before, P, kind) {
  const b = s.battles[s.battles.length - 1], fresh = before && before.bN != null ? s.battles.length !== before.bN || (b && b.id !== before.bId) : false;
  if (fresh && b && b.start) {
    const r = (b.start.you + (b.start.dead || 0)) / Math.max(1, b.start.them), lostY = Math.max(0, b.start.you - (b.turnMen || 0) - b.end.you), lostT = Math.max(0, b.start.them + (b.turnMen || 0) - b.end.them);
    const ratio = r >= 1.15 ? `You had ${r >= 1.95 ? Math.round(r) + " to 1" : "the bigger host"}` : r <= 0.87 ? `They had ${1 / r >= 1.95 ? Math.round(1 / r) + " to 1" : "the bigger host"}` : "The hosts were about even";
    const t = C.TACTICS && b.tYou && C.TACTICS[b.tYou] ? `, your ${C.TACTICS[b.tYou].name.toLowerCase()}` : "";
    if (b.result === "won") return `${ratio}${t} held, and they broke first: they lost ${BL.fmt(lostT)} to your ${BL.fmt(lostY)}.`;
    if (b.result === "lost") return `${ratio}${t} wasn't enough: you lost ${BL.fmt(lostY)} to their ${BL.fmt(lostT)}.`;
    if (b.result === "withdrew") return `You pulled back before it was decided: ${BL.fmt(lostY)} lost, ${BL.fmt(lostT)} of theirs.`;
  }
  if (before && (s.fightN || 0) > (before.fN || 0)) {
    const hp = Math.round(s.hero.hp), max = BL.maxHp(s), rank = C.RANKS[BL.swordRank(s)];
    if (s.lastFight === "won") return `Your sword (${rank}) carried it${hp < max * 0.35 ? ", but barely: you're down to " + hp + " health" : hp < max * 0.7 ? ", at a cost in blood" : " cleanly"}.${P && P.fight && P.fight.n ? ` Played plain, this fight is won ${inTen(P.fight.won / P.fight.n)}.` : ""}`;
    if (s.lastFight === "fled") return `You got out alive with ${hp} health. Ranks in the sword, a better blade or your dead at your side change these odds.`;
    return `It was stronger than your sword (${rank}) this time. Train, carry a better blade, or bring your dead.`;
  }
  if (!before || !P || !P.d) return "";   // without a fight, a battle or a preview the pop-up's own rows say it all
  const now = snap(s), moved = KEYS.map(([k, n]) => [n, (now[k] || 0) - (before[k] || 0), k]).filter(x => x[1]).sort((a, b) => Math.abs(b[1]) / (Math.abs(before[b[2]]) + 20) - Math.abs(a[1]) / (Math.abs(before[a[2]]) + 20));
  if (!moved.length) return "Nothing in your counts moved this time.";
  // the change that was furthest from usual says why this one went well or badly
  const off = moved.map(([n, d, k]) => { const u = P.d[k]; return [n, d, k, u ? (d - u.avg) / Math.max(1, Math.abs(u.hi - u.lo) / 2 || Math.abs(u.avg) * 0.2) : 0]; }).sort((a, b) => Math.abs(b[3]) - Math.abs(a[3]))[0];
  const u = P.d[off[2]];
  if (!u) return `${off[0]} ${num(off[1])}: that doesn't usually move.`;
  const luck = Math.abs(off[3]) < 0.8 ? "about as usual" : (off[3] > 0) === !(off[2] === "suspicion" || off[2] === "infamy") ? "better than usual" : "worse than usual";
  return `${off[0]} ${num(off[1])}, ${luck} (usually ${range(u.lo, u.hi)}).`;
};
BL.whySnap = s => { const o = snap(s); o.fN = s.fightN || 0; o.bN = s.battles.length; o.bId = (s.battles[s.battles.length - 1] || {}).id; return o; };

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
