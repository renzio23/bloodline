/* Bloodline v2.2.0 (Bloodline 2.0, phase 3: a spine): the season's agenda.
   A lord has ~22 actions a season. Each slot on Home (You, Your companies) now leads with up to 3 suggestions,
   each with one short reason tied to what you're after (the chapter's pinned ambition) or what needs you now
   (suspicion, wounds, trouble, a siege of yours). Everything else stays one tap away in the action groups.
   Pure data: BL.agenda(s) -> { you: [{ id, why }], cos: [{ id, why }] }. The UI draws it (ui-home.js). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C;
root.BLAG = 1;
const has = f => { try { return f(); } catch (e) { return null; } };

// what each ambition asks of your season: [action id, reason], best first
const FOR = {
  captain: [["contracts", "contracts build your name"], ["pit", "renown in the pits"], ["delve", "renown and loot below"]],
  warlord: [["contracts", "contracts build your name"], ["war", "a war makes a warlord"], ["delve", "renown and loot below"]],
  land: [["war", "land can be won in war"], ["contracts", "renown and gold for the climb"], ["tourney", "a lord's eye at the lists"]],
  men: [["contracts", "contracts pay for more men"], ["drill", "make the men you have count"]],
  sword: [["train_sword", "the sword, three times a season"], ["pit", "real fights teach fastest"]],
  keeps: [["war", "keeps are taken in war"], ["scheme", "turn its lord, and the keep comes too"]],
  sworn: [["scheme", "win a friend who'll swear when you take the seat"], ["war", "take a keep and its lord kneels"]],
  seat: [["war", "march on a province seat"], ["scheme", "turn its lords before you march"]],
  prosper: [["hold_court", "justice and order raise prosperity"], ["feast", "a feast for your lords"]],
  acclaim: [["feast", "win the great houses over"], ["hunt_guest", "a hunt with a great lord"], ["scheme", "turn the doubters"]],
  kingsreach: [["war", "Kingsreach falls only to war"]],
  sovereign: [["hollowexplore", "sovereigns sleep in the deep Hollow"], ["wilds", "some sleep in the Wilds"]],
  thrive: [["hold_court", "justice and order raise prosperity"]],
  years: [["hold_court", "a King is seen to rule"], ["feast", "keep the lords close"]],
  content: [["feast", "a feast for your lords"], ["hold_court", "hear their quarrels"]],
  break: [["gloam", "break the host"], ["hollowexplore", "more dead for the Watch"]],
  dead: [["hollowexplore", "more dead for the Watch"], ["gloam", "take them from the host"]],
  heir: [["hold_court", "keep the realm steady for your heir"]]
};
// what needs you now, whatever the ambition: checked first
const NEEDS = [
  [s => s.suspicion >= 60, "cover", s => `suspicion is ${BL.suspicionTier(s).name.toLowerCase()}`],
  [s => s.hero.wounds >= 2, "rest", () => "you're carrying wounds"],
  [s => s.realm && BL.openTroubles && BL.openTroubles(s).length > 0, "trouble", s => `${BL.openTroubles(s).length === 1 ? "one of your keeps needs" : `${BL.openTroubles(s).length} of your keeps need`} you`],
  [s => s.suspicion >= 40, "cover", s => `suspicion is ${BL.suspicionTier(s).name.toLowerCase()}`]
];
// with nothing else to say: grow the skill closest to its next rank
const GROW = [["train_sword", "sword"], ["train_art", "necromancy"], ["train_mind", "the Mind"], ["train_fire", "fire"]];

BL.agenda = function (s, n = 3) {
  const A = BL.actions(s).filter(a => a.ok), ok = new Map(A.map(a => [a.id, a]));
  const you = [], cos = [], seen = new Set();
  const put = (id, why, amb) => { const a = ok.get(id); if (!a || seen.has(id)) return; seen.add(id); (a.track === "co" ? cos : you).push({ id, why, amb: amb ? 1 : 0 }); };
  for (const [when, id, why] of NEEDS) if (has(() => when(s))) put(id, has(() => why(s)) || "");
  const P = BL.chapPinned ? has(() => BL.chapPinned(s)) : null;
  if (P && FOR[P.id]) for (const [id, why] of FOR[P.id]) put(id, why, 1);
  for (const [id, what] of GROW) if (ok.has(id) && you.length < n) put(id, `grow your ${what}`);
  return { you: you.slice(0, n), cos: cos.slice(0, Math.min(n, 2)), pinned: P || null };
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
