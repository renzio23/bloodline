// v1.8.21 (Renzio: "height and weight for captains, knights etc, with being small or big a benefit"): a build for everyone
// who matters (you, your family, captains, lieutenants, Pillars, knights, agents, lords): Slight, Lean, Average, Broad, Huge,
// with a height in centimetres for flavour. Small effects, 5-15%, never more than a sword rank:
//   duels (you): health, the weight of your blows, how easy you are to hit
//   commanders as champions in battle: their worth; a Huge one on the field shakes the enemy's nerve
//   guarding: a Huge Pillar at your side puts knives off; a Slight or Lean agent watching the household is sharper
// Builds are drawn from the person's name (no game dice), except children, who take after a parent.
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
root.BLBUILD = 1;

C.BUILDS = {
  slight: { name: "Slight", cm: [160, 171], hp: 0.92, hit: 0.95, taken: 0.88, champ: 0.93, desc: "Small and quick: hard to hit, but can't take much." },
  lean: { name: "Lean", cm: [170, 181], hp: 0.97, hit: 1, taken: 0.94, champ: 1, desc: "Wiry and fast on their feet." },
  average: { name: "Average", cm: [172, 183], hp: 1, hit: 1, taken: 1, champ: 1, desc: "" },
  broad: { name: "Broad", cm: [178, 190], hp: 1.06, hit: 1.05, taken: 1, champ: 1.07, desc: "Heavy in the shoulder: hits harder and takes more." },
  huge: { name: "Huge", cm: [192, 211], hp: 1.12, hit: 1.1, taken: 1.08, champ: 1.15, desc: "A head taller than anyone in the hall: hits like a horse and frightens men, but easy to hit." }
};
const ORDER = ["slight", "lean", "average", "broad", "huge"];
function hash(str) { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
// 12% slight, 20% lean, 38% average, 20% broad, 10% huge
function fromName(name) { const r = (hash("build:" + name) % 1000) / 1000; return r < 0.12 ? "slight" : r < 0.32 ? "lean" : r < 0.7 ? "average" : r < 0.9 ? "broad" : "huge"; }
const LEGEND_BUILDS = { starcrest: "lean", ox: "huge", widow: "broad", needle: "average", lance: "lean", gilded: "average", pale: "slight", oldshield: "average", hawk: "lean", tall: "huge" };   // v3.2.8: the Tall is the tallest man in any hall
BL.buildOf = function (p) {
  if (!p || !p.name) return "average"; if (p.build && C.BUILDS[p.build]) return p.build;
  if (p.legend && LEGEND_BUILDS[p.legend]) return (p.build = LEGEND_BUILDS[p.legend]);
  const b = fromName(p.nk || p.name); p.build = b; return b;
};
BL.heightOf = function (p) {
  if (!p) return 0; if (p.cm) return p.cm; const B = C.BUILDS[BL.buildOf(p)], f = p.sex === "f" ? -10 : 0, h = hash("cm:" + (p.nk || p.name));
  p.cm = B.cm[0] + f + (h % (B.cm[1] - B.cm[0] + 1)); return p.cm;
};
BL.buildText = p => { const b = BL.buildOf(p); return `${C.BUILDS[b].name}, ${BL.heightOf(p)} cm`; };
function heroB(s) { const h = s.hero; if (!h) return C.BUILDS.average; if (!h.build && (h.traits || []).includes("giant")) h.build = "huge"; if (!h.build) h.build = fromName((h.name || "hero") + ":" + (s.dyn ? s.dyn.gen : 1)); return C.BUILDS[h.build] || C.BUILDS.average; }
BL.heroBuildOf = s => { heroB(s); return s.hero.build; };

/* ---------- you, in a duel ---------- */
const _mh = BL.maxHp; BL.maxHp = s => Math.round(_mh(s) * heroB(s).hp);
const _sp = BL.swordPow; BL.swordPow = s => _sp(s) * heroB(s).hit;
BL.buildTaken = s => heroB(s).taken;
/* ---------- commanders as champions in battle ---------- */
const _cw = BL.champWorth; if (_cw) BL.champWorth = k => Math.round(_cw(k) * (k && k.name ? C.BUILDS[BL.buildOf(k)].champ : 1));
const _obs = BL.onBattleStart;
BL.onBattleStart = function (s, b) {
  if (_obs) _obs(s, b);
  if (!b || !b.morale) return; const huge = [];
  if (!b.led && heroB(s) === C.BUILDS.huge) huge.push("you");
  for (const m of b.cmdrs || []) if (m.name && BL.buildOf({ name: m.name }) === "huge") huge.push(m.name);
  if (huge.length) { b.morale.them = Math.max(0, b.morale.them - Math.min(8, 4 * huge.length)); (b.log = b.log || []).push(`The enemy's front rank sees ${huge[0] === "you" ? "you" : huge[0]} come up the line, a head taller than anyone, and wavers.`); }
};
/* ---------- guarding ---------- */
const _go = BL.guardOdds;
if (_go) BL.guardOdds = function (s, post) { const v = _go(s, post); if (!v) return v; const L = BL.onPost(s, post); return Math.min(0.95, v + (L.some(w => BL.buildOf(w) === "huge") ? 0.04 : 0)); };
const _wa = BL.watcher;
if (_wa) BL.watcher = function (s) { const a = _wa(s); if (!a) return a; const b = BL.buildOf(a); return b === "slight" || b === "lean" ? Object.assign({}, a, { skill: (a.skill || 0) + 1 }) : a; };
/* ---------- children take after a parent ---------- */
BL.inheritBuild = function (s, k) {
  if ((k.traits || []).includes("giant")) return "huge";
  const sp = BL.spouse ? BL.spouse(s) : null, mine = s.hero ? BL.heroBuildOf(s) : "average", theirs = sp ? BL.buildOf(sp) : "average";
  const r = hash("kid:" + k.name + ":" + k.born + ":" + k.id) % 100;
  return r < 45 ? mine : r < 85 ? theirs : ORDER[Math.max(0, Math.min(4, ORDER.indexOf(mine) + (r % 2 ? 1 : -1)))];
};
if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
