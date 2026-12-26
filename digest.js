/* Bloodline v2.0.0 (Bloodline 2.0, phase 1; interface rule 6): the season report as a digest.
   A busy season writes 20-30 lines. The digest picks the 3 that matter most (a death, a war declared on you, men deserting,
   a birth, a new title, a defeat, then victories), and sorts the rest by topic so each can be folded:
   War, Money and lands, Court and lords, Family, The dark, Your growth, Other.
   Routine bookkeeping (wages paid, food bought, rents in, the barracks) never makes the top 3 unless nothing else happened.
   Pure text in, plain data out: the UI draws it (ui.js seasonDigest), and node can test it. */
(function (root) {
const BL = root.BL || require("./engine.js");
root.BLDG = 1;
const fmt = BL.fmt;

/* v1.8.29 (Renzio, 17 Dec): a busy season folds repeated kinds of line into one, with a count and the totals; tap to see each.
   groupLines(lines) -> [{ t } | { n, label, sum, items }] in the order each kind first appeared. */
const GROUPS = [
  [/^\[SYSTEM\]/, "sys", n => `${n} notes on you`],
  [/^(Victory at |.+ led your companies to victory at |.+ and your dead broke the host|Your dead broke the host)/, "won", n => `${n} victories`],
  [/^(Defeat at |Retreat at |.+ was beaten (at|by) |.+ were (thrown back|pulled back))/, "lost", n => `${n} defeats`],
  [/ approved of the victory\.?$/, "approve", n => `${n} times your people approved`],
  [/^Dispatch from (?!.*\bbeaten (at|by)\b)/, "dispatch", n => `${n} dispatches from your lords`],
  [/^Your share of the loot: /, "loot", n => `Your share of the loot, ${n} times`],
  [/^You raised \d[\d,]* (skeletons|ghouls)/, "raise", n => `${n} raisings`],
  [/^.+ took .+ on the contract\. /, "contract", n => `${n} contracts`],
  [/^You turned down .+ at the last moment/, "declined", n => `${n} contracts turned down`]
];
const SUMS = [["gold", "gold"], ["food", "food"], ["renown", "renown"], ["suspicion", "suspicion"], ["infamy", "infamy"], ["lore", "lore"]];
BL.lineSum = lineSum;
function lineSum(items) {
  const tot = {}; let lostY = 0, lostT = 0;
  for (const t of items) {
    for (const [k] of SUMS) { const re = new RegExp(`([+\\u2212-])(\\d[\\d,]*) ${k}\\b`, "g"); let m; while ((m = re.exec(t))) tot[k] = (tot[k] || 0) + (m[1] === "+" ? 1 : -1) * +m[2].replace(/,/g, ""); }
    const m1 = /(?:You|They|The company) lost (\d[\d,]*) (?:men|man)(?: \([^)]*\))?[;,] (?:they|the enemy) lost (\d[\d,]*)/.exec(t); if (m1) { lostY += +m1[1].replace(/,/g, ""); lostT += +m1[2].replace(/,/g, ""); }
  }
  const out = SUMS.filter(([k]) => tot[k]).map(([k, u]) => `${tot[k] > 0 ? "+" : "−"}${fmt(Math.abs(tot[k]))} ${u}`);
  if (lostY || lostT) out.unshift(`lost ${fmt(lostY)} men, they lost ${fmt(lostT)}`);
  return out.join(", ");
}
BL.groupLines = groupLines;
function groupLines(lines) {
  const out = [], at = {};
  const keyOf = t => { for (const [re, k] of GROUPS) if (re.test(t)) return k; return "=" + String(t).replace(/\d[\d,.]*/g, "#").split(/\. /)[0]; };
  for (const t of lines) { if (!t) continue; const k = keyOf(t); if (at[k] != null) out[at[k]].items.push(t); else { at[k] = out.length; out.push({ k, items: [t] }); } }
  // system notes name what moved instead of summing ("4 system notes: Generalship, Sword xp, Necromancy")
  const what = items => [...new Set(items.map(t => t.replace(/^\[SYSTEM\] ?/, "").split(/[\d+:→(.]/)[0].trim()).filter(Boolean))].slice(0, 4).join(", ");
  return out.map(g => { if (g.items.length < 2) return { t: g.items[0] }; const G = GROUPS.find(x => x[1] === g.k); return { n: g.items.length, label: G ? G[2](g.items.length) : `${g.items.length} times: ${plainKind(g.items[0])}`, sum: g.k === "sys" ? what(g.items) : lineSum(g.items), items: g.items }; });
}


// [weight, pattern]: the first that matches wins. Higher matters more.
const WEIGHT = [
  [8, /^(Wages:|Bought \d|Rents and dues|Your council's wages|Trade brought|Your barracks trained|Healers' tents: \d[\d,]* wounded healed|.+ approved of the victory|Your steward acted: No special)/i],
  [100, /\b(died|dies|is dead|was killed|were killed|die|slain|murdered|executed|assassinated|took (his|her) own|lost (his|her) life)\b/i],
  [96, /\b(exposed|unmasked|witchfinder|the Church (knows|has proof)|burned at the stake)\b/i],
  [94, /\b(declared war on you|rose against you|rebels?\b|rebellion|stopped paying his dues|stopped paying her dues|calls up (his|her) men|betray|turned on you|plotting)\b/i],
  [92, /\b(deserted|couldn't pay|could not pay|starv|famine|no food|riot|hostage|in .+'s cells|captured|taken prisoner)\b/i],
  [93, /\bis lost: .+ betrayed you\b/i],
  [82, /^Dispatch from .+ beaten (at|by) /i],
  [90, /\b(born|twins|is sixteen|word comes of|names? .+ a demon|crowned|you are now|became (Lord|High Lord|King|Queen)|a new chapter|ambition fulfilled|is yours|kneels|knighted|knights you|rises again)\b/i],
  [80, /\b[A-S] → [A-S]\b|\bis now (a|an|the)\b/],
  [74, /^(Defeat at|Retreat at)|\b(was beaten|were thrown back|nearly killed|badly wounded|went badly)\b/i],
  [66, /\b(tide is broken|broke the host|Victory at|victory)\b/i],
  [44, /\b(Outlaws|Raiders|bandits|trouble)\b/i],
];
const weight = t => { const x = String(t || ""); if (/^\[SYSTEM\]/.test(x)) { const y = x.replace(/^\[SYSTEM\] ?/, ""); for (const [w, re] of WEIGHT) if (w >= 80 && re.test(y)) return w; return 30; } for (const [w, re] of WEIGHT) if (re.test(x)) return w; return 50; };

const TOPICS = [
  ["growth", "Your growth", t => /^\[SYSTEM\]/.test(t)],
  ["money", "Money and lands", t => /^(Wages:|Bought \d|Rents and dues|Your council's wages|Trade brought|Your steward acted)/.test(t)],
  ["court", "Court and lords", t => /\brose against House\b/.test(t)],   // v7.11.0: "a third of its levies are dead" filed a rising under The dark
  ["family", "Family", t => /\b(born|twins|son|daughter|heir|wife|husband|spouse|child|children|ward|squire|wedding|married|betrothed)\b/i.test(t)],
  ["dark", "The dark", t => /\b(dead|raised|raise|Hollow|Gloam|grey|tide|host in the grey|mana|suspicion|Church|witch|necroman|Unburied|sovereign|death knight|ghoul|skeleton|Envoy|shadow|lore\b|the art)\b/i.test(t)],
  ["war", "War", t => /\b(Victory|Defeat|Retreat|battle|siege|contract|deed|host|raid|march|campaign|levies|war\b|garrison|Outlaws|Raiders|bandits|fallen|wounded|men;|prisoners)\b/i.test(t)],
  ["court", "Court and lords", t => /\b(Lord|Lady|House|opinion|council|spymaster|steward|marshal|right hand|plot|audience|ally|alliance|court|feast|favour|people)\b/.test(t)],
  ["money", "Money and lands", t => /\b(gold|food|Wages|rents?|harvest|prosper|tax|keep|holding|barracks|trade|market)\b/i.test(t)]
];
const topicOf = t => { for (const [k, , f] of TOPICS) if (f(String(t || ""))) return k; return "other"; };
const NAMES = Object.fromEntries(TOPICS.map(x => [x[0], x[1]]).concat([["other", "Other"]]));
const ORDER = ["war", "money", "court", "family", "dark", "growth", "other"];

// BL.digest(lines, n=3) -> { top: [unit], topics: [{ k, name, units: [unit], n }] }. A unit is groupLines' { t } or
// { n, label, sum, items } (three victories fold into one), so the top 3 are never the same kind of line three times.
// v7.8.0: "2 times: Wages: -… gold.: −9,390 gold" is now "2 times: Wages: −9,390 gold"
function plainKind(t) { return String(t).split(/\. /)[0].replace(/: ?[-+\u2212]\d.*$/, "").replace(/\b\d[\d,.]* (?=(gold|food|renown|men|spearmen|archers|cavalry)\b)/g, "").replace(/\d[\d,.]*/g, "…").replace(/\.$/, ""); }
BL.digest = function (lines, n) {
  n = n == null ? 3 : n;
  const L = groupLines((lines || []).filter(Boolean)).map((g, i) => { const its = g.t != null ? [g.t] : g.items; return { g, i, w: Math.max(...its.map(weight)), k: topicOf(its[0]), c: its.length }; });
  const pool = L.filter(x => x.w > 8);
  const top = (pool.length ? pool : L).slice().sort((a, b) => b.w - a.w || a.i - b.i).slice(0, n).sort((a, b) => a.i - b.i);
  const inTop = new Set(top.map(x => x.i)), by = {};
  for (const x of L) if (!inTop.has(x.i)) (by[x.k] = by[x.k] || []).push(x);
  return { top: top.map(x => x.g), topics: ORDER.filter(k => by[k]).map(k => ({ k, name: NAMES[k], units: by[k].map(x => x.g), n: by[k].reduce((a, x) => a + x.c, 0) })) };
};
BL.digestWeight = weight; BL.digestTopic = topicOf;

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
