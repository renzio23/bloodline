/* Bloodline v2.2.3 (Bloodline 2.0, phase 3; plan: onboarding): the first years as a guided arc.
   A new game meets one system a season, each introduced by someone in the world in a few lines, not a wall of text.
   One note a season at most; "Got it" puts it away; the next waits for next season and for the moment it applies
   (no Recruit note before you have a company). After three years, or when every note has been seen, the guide ends.
   Old saves load with the guide already done. Pure data: BL.guideNote(s) -> { id, who, text, where } or null. */
(function (root) {
const BL = root.BL || require("./engine.js");
root.BLGD = 1;
const has = f => { try { return f(); } catch (e) { return null; } };
const friend = s => s.companion && s.companion.alive ? s.companion.name : "A voice in the dark";

const NOTES = [
  { id: "season", when: s => true, who: friend,
    text: "\"One season at a time. Open Train or Fight and explore. Tap a choice to see its cost. Advice is optional in Settings. When you've done what you can, end the season.\"",
    where: "Home: This season" },
  { id: "company", when: s => s.title === 0 && BL.canFound && BL.canFound(s), who: () => "An old sergeant",
    text: "\"Five renown and fifteen gold, and you could have a banner of your own. Men follow a banner.\"",
    where: "Home: Found your company" },
  { id: "recruit", when: s => s.title >= 1, who: () => "An old sergeant",
    text: "\"Hire men in Recruit, then give each company a job: a contract pays, a drill hardens them. Every man needs wages and food each season.\"",
    where: "Home: Recruit, and Your companies" },
  { id: "dead", when: s => !!s.origin && s.hollow && BL.hollowCount && BL.hollowCount(s) > 0, who: () => "The Pale Envoy",
    text: "\"The dead you raise wait in the Hollow. Summon them where no one sees, and they never tire. Mind the witnesses.\"",
    where: "Home: The Unburied" },
  { id: "suspicion", when: s => !!s.origin && s.suspicion >= 10, who: () => "The Pale Envoy",
    text: "\"They're starting to whisper. Every dark deed is remembered; cover your tracks before the whispers become a Church inquiry.\"",
    where: "Home: Suspicion, and Lie low" },
  { id: "chapter", when: s => !!(s.chap && s.chap.cur), who: () => "A chronicler",
    text: "\"Every life is told in chapters. Each has ambitions; pin one and the season's suggestions bend toward it.\"",
    where: "Home: the chapter line at the top" },
  { id: "rumour", when: s => !!(BL.rumours && BL.rumours(s).length), who: () => "A pedlar",
    text: "\"You hear things on the road. Some are true. The ones worth chasing, I'd write down.\"",
    where: "Realm: News, Rumours" },
  { id: "codex", when: s => s.turn >= 4, who: friend,
    text: "\"Anything you've learned the hard way is written down in the Codex, with the real numbers.\"",
    where: "Chronicle: Codex" }
];
const LAST = 12;   // three years

const G = s => s.guide || (s.guide = { done: 1 });
BL.guideNote = function (s) {
  const g = G(s); if (g.done) return null;
  if (s.turn >= LAST || NOTES.every(n => g.seen && g.seen[n.id])) { g.done = 1; return null; }
  if (g.at != null && g.at >= s.turn) return null;   // one a season
  const n = NOTES.find(x => !(g.seen || {})[x.id] && has(() => x.when(s)));
  return n ? { id: n.id, who: has(() => n.who(s)) || "", text: n.text, where: n.where } : null;
};
BL.guideOk = function (s, id) { const g = G(s); g.seen = g.seen || {}; g.seen[id] = 1; g.at = s.turn; return ""; };
BL.guideOff = function (s) { G(s).done = 1; return ""; };

// a new game starts the guide; an old save loads with it done
const _ng = BL.newGame;
BL.newGame = function (o) { const s = _ng.apply(this, arguments); s.guide = { n: 0, seen: {} }; return s; };
const _ld = BL.load;
BL.load = function (json) { const s = _ld.apply(this, arguments); if (!s.guide) s.guide = { done: 1 }; return s; };

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
