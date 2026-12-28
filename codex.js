/* Bloodline v2.2.2 (Bloodline 2.0, phase 3; plan: "A Codex collects the rules you've met, so (i) texts shrink").
   One page per rule of the game, opened once you've met it. Wherever a rule has numbers, the page reads them from the
   game's own tables (titles, suspicion, opinion tiers, rent factors, prosperity, the people), so it can't drift from the code.
   Pure data: BL.codex(s) -> [{ id, topic, title, lines: [string] }] for the pages you've met. The UI draws it (Chronicle). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C;
root.BLCX = 1;
const has = f => { try { return f(); } catch (e) { return null; } };
const lord = s => s.title >= 4;

C.CODEX_TOPICS = [["you", "You"], ["land", "Your lands"], ["court", "Court and lords"], ["dark", "The dark"]];
const PAGES = [
  { id: "season", topic: "you", title: "The season", met: () => true, lines: s => [
    "Each season you take a few actions, then end it. You earn 1 action for every 2 training options you have and 1 for every 3 fight-and-explore options (at least 1 each), and spend them in any mix.",
    "Each training up to three times a season, everything else once. Leading a short job takes one action; a long contract or a big venture takes two; a war takes the whole season.",
    "Each company does one job a season; split them to do more. Free actions (Recruit, the Market, Orders, Send a lord) don't use your season.",
    "With suggestions on in Settings, Home suggests up to 3 actions each season, with the reason. Everything else is under the action groups."] },
  { id: "service", topic: "you", title: "Captains and officers", met: s => (s.companies || []).some(c => c.captain && BL.ownCo(c)), lines: s => [
    "Officers count their battles, and under whom. A lieutenant who was there for three or more of their captain's battles can follow them without the company missing a step; four or more, and one habit carries on.",
    "A stranger leads two worse until they've won twice with the company. Leave the saddle empty instead, and a victory gives the company its captain's name: they fight 8% harder when outnumbered.",
    "They remember what you ask: walls, being sent alone against more, the prisoners, a third of the company lost in a day. Ask too often and one of them will say so. A promise made then is a promise, for two years.",
    "The roll (Army) keeps the fallen, and who took their place."] },
  { id: "wars", topic: "land", title: "Your wars", met: s => s.title >= 4 && !!s.realm, lines: s => [
    "Every war has a page (Home, or Realm > Houses). Say what it's for: one keep, or that nobody loses a gate. You can say it once a year.",
    "When you have it, go home: peace costs half, or nothing if they're tired or beaten, and every captain has one hard thing less to hold against you. One more keep costs you with those who've been asked for a lot.",
    "Hold as you are, press them (gold each season, they tire nearly twice as fast), or pull back (fewer and longer sieges, and they barely tire).",
    "A keep of yours that falls below 40 prosperity may send someone to ask for help. They remember the answer, either way."] },
  { id: "fighting", topic: "you", title: "Fighting", met: () => true, lines: s => [
    "Each exchange, read the tell: parry an attack, feint a guard, take a heavy blow on a parry. Some foes lie with their bodies; cunning sees through more of it.",
    `Clean reads build momentum (◆, up to ${C.MO_MAX || 3}); a hit for an eighth of your health knocks one away. Spend it on techniques: Read them at D rank (1◆, see their true move), your weapon's own move at C (2◆), a Finishing cut at B (3◆, below 40%).`,
    "Weapons fight differently: the longsword binds and cuts back, the arming sword chains feints, the axe smashes a guard open, the spear keeps them at its length, the greatsword staggers. With plain steel you choose yours on the Hero tab. Carry a starfall blade and the move takes its starfall form, harder: Starlit bind, Shadowstep, Star-hook, Falling star, Star-cleave.",
    "Bosses, and anyone with 90 health or more, change at half health: harder blows, more heavy swings, and their tells lie more."] },
  { id: "threats", topic: "you", title: "Threats", met: s => !!(s.thr && (s.thr.cur || s.thr.won.length)), lines: s => [
    "Each kind of chapter brings one threat that should scare you: a bandit king on the climb, a great house's sworn sword once you hold land, the Witchfinder-General (or a pretender's champion) at the crown, the Grey Marshal of the tide, and at the end the Herald of the King Beneath.",
    "Its strength against yours is on Home. Every two years you leave it be, it costs you something. Face it when you choose (free); you'll get the odds first, and the choice to fight, pay it off for three years, or wait.",
    "Ordinary fights can't kill you, but losing one costs you: a captain who covers your retreat, your blade, a kinsman taken for ransom, or gold and renown. Only a threat you were warned about can kill you, and even then you can run or yield.",
    "Beat one and it's gone for good, and the next chapter brings a bigger one. A necromancer of C rank can raise what he kills as a fallen legend (40 mana); not the Herald, who was never alive. Raising the Witchfinder-General brings the Grey Candle back sooner."] },
  { id: "titles", topic: "you", title: "Titles", met: () => true, lines: s => [
    "Nobody → Sellsword: 5 renown and 15 gold to found a company.",
    "Sellsword → Captain: 100 men and 30 renown.",
    "Captain → Warlord: 350 men, 80 renown, and a battle won against 200 or more.",
    "Warlord → Lord: 120 renown, 500 men, and land won (a patron's war, or the keep they promise you, taken by storm).",
    "Lord → High Lord → King: the goals show on Home under Next title; tap one to see how.",
    ...(has(() => BL.titleProgress(s).next) ? [`Now: ${C.TITLES[s.title].name}. Next: ${BL.titleProgress(s).next}.`] : [])] },
  { id: "suspicion", topic: "dark", title: "Suspicion", met: s => !!s.origin, lines: s => [
    "How close the Church is to knowing what you are. Dark deeds raise it; covering your tracks, time and alibis lower it. Being seen with your men or at court covers you well; nights alone don't.",
    "Tiers: " + C.SUSPICION.map((t, i) => `${t.name} ${t.at}${C.SUSPICION[i + 1] ? `-${C.SUSPICION[i + 1].at - 1}` : "+"}`).join(", ") + ".",
    "At Inquiry or worse, Home suggests covering your tracks first."] },
  { id: "rents", topic: "land", title: "Rents", met: lord, lines: s => [
    "A keep's rent each season = its base (its own gold, or 30-40% of its full levies) × its people (how full its levies are) × trouble × every factor below. Each keep's page shows its own sum.",
    "Factors: " + (BL.RENT || []).map(x => typeof x.name === "string" ? x.name : x.key === "land" ? "The land" : x.key === "guild" ? "A guild" : x.key === "trade" ? "A customs house or wool hall" : "Prosperity").join(", ") + ".",
    `Your demesne: keeps you hold yourself pay half again (×${C.RENT_MULT || 1.5}). A keep under a sworn lord pays you 12% tribute, if their opinion of you is 25 or more.`,
    "Land you grant can be held on other terms. By the sword: no dues, every man. By the purse: a third of the rents, half the men. By the blood: the usual dues, and the family stands by your heir.",
    "Markets, mines, customs houses, wool halls and the merchants' and weavers' guilds raise rents by a share, so their price grows with the town: about six seasons of what they add."] },
  { id: "opinion", topic: "court", title: "Your lords' opinion", met: s => lord(s) && BL.sworn(s).length > 0, lines: s =>
    (C.OP_TIERS || []).map(t => `${t.name}${t.at > -999 ? ` (${t.at}+)` : ""}: ${t.does}`) },
  { id: "prosper", topic: "land", title: "Prosperity", met: s => lord(s) && !!BL.prosOf, lines: s => [
    "Each keep has a prosperity from 0 to 100 that moves slowly toward a target: peace sets it at 55; light taxes, light levies, buildings and the people's love raise it; heavy taxes, trouble, a burnt source and the people's anger lower it. Each keep's page says what's pushing it.",
    `It multiplies rents from ×0.60 (0) to ×1.50 (100). Tiers: ${(C.PROS_TIERS || []).map(t => `${t.name} ${t.at}+`).join(", ")}.`] },
  { id: "people", topic: "land", title: "The people's favour", met: s => lord(s) && !!s.pop, lines: s => [
    "What the common folk of your lands think of you: beloved 80+, well liked 62+, tolerated 40+, resented 22+, hated below.",
    "At its best it raises rents by 8% and cuts outlaws by a third; at its worst the opposite."] },
  { id: "men", topic: "you", title: "Your men: love or fear", met: s => s.title >= 1 && !!s.pop, lines: s => [
    "How your men see you, from loved to dreaded. Love lifts their morale in battle (up to +22); fear keeps lords' men from turning on you (up to 60% less often). Both keep men from deserting; the middle does least.",
    "Tiers: loved, liked, respected, feared, dreaded."] },
  { id: "errands", topic: "court", title: "Errands", met: lord, lines: s => [
    "Anyone you send instead of going yourself starts from the Errands board on Court: an agent, a shadow or a Pillar on a mission; a sworn lord with their levies; hired adventurers.",
    "A Pillar's blade work is loud (in your colours); a shadow costs mana; a lord sent alone may lie about losses; adventurers see what you are."] },
  { id: "witchfinder", topic: "dark", title: "The witchfinders", met: s => !!(s.wf && (s.wf.on || (s.wf.hist || []).length)), lines: s => [
    `Once the whispers start (suspicion ${BL.wfArrive ? BL.wfArrive(s) : 20}), a witchfinder of ${C.WF_ORDER} comes for your house. Each takes three steps as suspicion rises: questions (${BL.wfSteps(s)[0]}), a close call (${BL.wfSteps(s)[1]}), then your door (${BL.wfSteps(s)[2]}), where you can kill them, discredit them, give them someone else, or face the hearing. At 100 comes the trial, where you can die.`,
    "However one ends, their apprentice takes up the hunt a year later and remembers your house: each one after a killing or a disgrace comes 10 sooner (at most 20). Giving them someone else to burn sends them home satisfied, with nothing to avenge. One who finds nothing in three years is recalled."] },
  { id: "king", topic: "dark", title: "The King Beneath", met: s => !!(s.arc && s.arc.b >= 3), lines: s => [
    "The Pale Envoy's master rules the realm under the grey. The Gloam is the hunger between his realm and yours, and it guards the only way through: he wants it broken, then he wants to come through.",
    "Your dead are made of his realm's stuff; every one you keep in Thalmere, and every sovereign you raise, opens his door a little (Court > Yours shows how far). Swearing to open it doubles the pace; keeping it shut halves it, and with few dead it slowly closes."] },
  { id: "rumours", topic: "dark", title: "Rumours", met: s => !!(BL.rumours && BL.rumours(s).length), lines: s => [
    "Hidden things show as rumours on Realm > News once you're near them: what people say, and how to follow it up, with the real chance where there is one. A rumour goes once its secret is found."] },
  { id: "hollow", topic: "dark", title: "The Hollow and your dead", met: s => !!s.origin && !!s.hollow, lines: s => [
    "The dead you raise wait in the Hollow until you summon them. How many you can hold is your dominion (your will and your necromancy rank; a crypt adds a tenth).",
    "Summoning is free in the Hollow itself. The Unburied get their own job each season on Home."] }
];

BL.codex = function (s) {
  const out = [];
  for (const P of PAGES) { if (!has(() => P.met(s))) continue; const lines = has(() => P.lines(s)); if (lines && lines.length) out.push({ id: P.id, topic: P.topic, title: P.title, lines }); }
  return out;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
