# Bloodline: guide for porting and for new readers

This guide is for anyone, human or AI, who wants to understand how Bloodline is built, or to rebuild it somewhere else (for example as a 3D RPG in Roblox). **This repo is a read-only reference for you.** Don't push to it. Build in your own repo and copy what you need.

## Read in this order
1. **README.md:** what the game is, in a page.
2. **docs/DESIGN.md:** the full design: every system and why it works that way. The inspirations are at the top.
3. **This file:** where each system lives in the code, and how to read the code without missing rules.
4. **docs/HANDOFF.md:** every release in order (newest at the bottom), with the numbers from the simulations and Renzio's decisions. Use it when you need the exact reason behind a rule.
5. **The code** for exact rules and numbers.

Ignore CLAUDE.md's workflow (tests before a push, version bumps, "push it"). It's Renzio's routine for working on this repo.

## The game in short
Bloodline is a text-first medieval dynasty RPG. You start at 16 as a nobody, make a secret pact for forbidden power, and train the sword (ranks E to S) and the hidden arts (necromancy, then Fire and the Mind). You climb from sellsword to Lord, High Lord and King: armies, great houses, a council, spies, marriages, children and heirs. You raise the dead into a hidden army (the Unburied, kept in a shadow realm called the Hollow), and every generation you hold back the Gloam, a dark force that comes in tides. When you die you carry on as your heir. There is no ending.

## How the code is built
- **A static web app.** There's no build step and no framework: plain `<script>` files loaded in order (see `index.html`), plus a service worker (`sw.js`) for offline play.
- **One global object, `BL`,** holds every rule and function. `BL._` holds shared helpers (dice, gain, chronicle, events). `BL._.C` (also `C` inside files) holds every constant table.
- **One save object, `s`,** holds the whole game: a single JSON object, autosaved every season. Its top-level keys include:
  - **You:** `hero` (you), `house`.
  - **Resources and standing:** `gold`, `food`, `renown`, `infamy`, `suspicion`, `title`.
  - **Your forces:** `companies` (your soldiers), `hollow` (your dead).
  - **The world:** `realm` (houses, holdings, lords, wars), `crown`.
  - **Your people:** `court` (council, the Pillars, prisoners), `intr` (spouse, agents, missions), `dyn` (children, heirs, generations), `held` (your people in other houses' cells).
  - **Systems:** `dark` (the Gloam), `dep` (factions, ledger, trade), `sf` (starfall iron).
  - **History:** `chronicle`, `battles`.

  Run a bot life and print `Object.keys(s)` to see everything.
- **Modules wrap each other.** This is the most important thing to know before porting. A later file changes an earlier rule by wrapping it:
  ```js
  const _x = BL.missionOdds;
  BL.missionOdds = function (s, ...a) { let p = _x(s, ...a); /* adjust p */ return p; };
  ```
  The real rule for `BL.missionOdds` is therefore spread over five files (intrigue, starfall, legends, forge, ops). **Never port one file's version of a function alone.** To list every function that more than one file changes, with the chain in load order, run:
  ```
  node tools/wrapmap.js              # all 90 or so
  node tools/wrapmap.js missionOdds  # one
  ```
  The longest chains are:
  - **Every season:** `realmSeason` (15 files) and `courtSeason` (6).
  - **Battles:** `onBattleStart`, `battleRound` and `captainsAfterBattle`.
  - **Duels and summons:** `swordPow`, `summonPower` and `missionOdds`.
  - **Succession:** `onDeath`.
- **Load order matters:** content, events, engine, then the rule modules in the order listed in `modules.js` (v2.8.0: one list; it used to be a chain where each file required the next), then the interface helpers and `ui*.js`. In Node, `engine.js` requires every file in `modules.js`, in order, so `require("./engine.js")` gives you the whole game with no UI. `node tools/modcheck.js` checks that index.html, sw.js and modules.js agree.
- **Dice:**
  - **Game rolls** use a seeded random number generator stored in the save (`s.rng`), so a seed replays exactly.
  - **Generated details** never use the game's dice. A Pillar's weapon, a body build, a height and similar come from a hash the first time they're asked for, and since v7.0.0 the answer is stored on the person and goes with them: names gain titles and epithets, so nothing about a person may be worked out from a displayed name twice. Keep the dice out of it, or old saves and tests will change.
  - **Pictures** never use the game's dice or `Math.random` either, and never read the save. `facts.js` turns the save into plain facts, and the painters (`art-*.js`) get only those. To leave the pictures out of a port, stop at `facts.js`.
- **The season loop:** each season you get a pool of actions (`BL.act(s, id, opt)`: train, contracts, missions and so on). Companies get one job each. Then the season ends (`endSeason` in engine.js calls `BL.realmSeason`, which runs every module's season step), and events queue up. Events (`events.js`, `tales.js`) are objects of the form `{ id, when(s, h), w, title, text, choices: [{ t, req, show, hint, go(s, h) }] }`, where `go` returns the result text.

## Which file holds which system
| File | System |
|---|---|
| content.js | Most constant tables: ranks, stats, traits, backgrounds, origins, units, gear, tactics and matchups, creatures, dungeons, houses, provinces, holdings (the map), names |
| events.js | About 75 core events (the pact, the Church, contracts, the road to lord) |
| engine.js | The core: new game, seasons, actions, duels (the fight round is around `move`), battles, the Hollow and summons, contracts, companies, saving and loading |
| realm.js | The realm: houses, holdings, lords, opinion, wars, sieges, troubles, campaigns, sending lords |
| crown.js | The throne: acclamation, succession, the Church, laws, buildings |
| court.js | The council, the Pillars (an elite sworn guard, called the Wall in the code), knights, prisoners, judgement |
| intrigue.js | Marriage, agents and missions, the spy network, adventurers, the Mind (control over people) |
| dynasty.js | Children, education, fostering, heirs, succession, generations, death titles |
| darkness.js | The Wilds, Fire, the Gloam and its tides (it never ends), fossils |
| depth.js | Agendas, factions, the ledger (debts and favours), rivals, feasts, trade, banks, witches, the cult |
| tales.js | Story events: long chains with choices |
| trials.js | Trials by combat and of magic |
| household.js | Household troops and how many your lands can keep |
| estates.js | Next season's gold and food, prices of rent works, terms of a land grant, people who ask for land (v5.2.0) |
| debts.js | The book of debts: lending, defaults, what a debt buys, matches, claimants, rebuilding (v5.2.0) |
| works.js | Great works and the custom of a hall, with their scenes (v5.2.0) |
| kept.js | A child kept for a debt: the promise that binds their house, and their life in your household (v5.2.1) |
| service.js | Officers with a record: who they served under, what was asked of them, who follows the dead, promises, old captains, first employers, a horse from the stud; what a job is likely to cost (v5.3.0) |
| wars.js | A page, an aim and a stance for each war; what a march risks (v5.3.0) |
| towns.js | What a poor town asks for, and what it does with the answer (v5.3.0) |
| starfall.js | Starfall iron, blades, thieves |
| lore.js | Learning about houses and lords |
| unburied.js | The army of the dead: ranks, the marshal, patrols, the deep Hollow |
| legends.js | Legendary knights, the King's Pillars, stewards, squires |
| forge.js | Forging weapons, smiths, what each weapon is worth |
| army.js | Companies, wages, war bands, captains' perks, wounds |
| fealty.js | Knighting, castellans, Mind and Fire mastery, releasing puppets |
| siege.js | Siege detail: stores, spirit, sickness, keep traits, terms |
| bonds.js | Sparring, bonds, honour, choosing Pillars, the seven legends |
| legion.js | New kinds of dead (archers, riders, wights, giants, revenants), raising your fallen |
| sovereigns.js | The eight Hollow sovereigns: boss-level dead with their own minds |
| arms.js | Named weapons, deeds before the Pillars, why each Pillar was sworn |
| guards.js | Guard posts: at your side, your family, the yard |
| seats.js | Your seat, trading keeps, unseating lords |
| builds.js | Body builds (Slight to Huge) and height, with their effects |
| ops.js | Missions by build, loud Pillar missions, escorts, your people held and rescues |
| map.js | Drawing the plain realm map and the plain battle replays (UI only) |
| bedside.js | v8.0.0: two kinds of death: a last night with somebody who dies slowly, what they said, who heard |
| mourners.js | v8.0.0: a named dead person's own people when they've really seen them; a spouse who covers for you or hates it; who stands beside your dead when the Gloam comes |
| nightwork.js | v8.0.0: "Tonight" on the march page: the missions that help this fight, done before it starts |
| silver.js | v8.0.0: where a rich lord's gold comes from, the story told about it, and who works it out. It never pays |
| risen.js | v8.0.0: Arise in the middle of a battle (`b.aro`) |
| bodies.js | v8.0.0: three questions for a body you can reach; only what's true in the save |
| coldlord.js | v8.0.0: a lord killed unseen and back in his chair by morning (`s.cold`) |
| first.js | v8.2.0: the First, one named servant from early on (`s.first`), kept through battles, tides and heirs |
| remember.js | v8.2.0: what the named dead say about past rulers, read from the Chronicle when asked |
| circle.js | v8.2.0: the five kept close (`s.hollow.near`), and who somebody was on the night they're raised |
| idle.js | v8.2.0: the Hollow as a place: tonight, powers for fun, the evening below, the First's errand, the mask an heir takes up (`s.hollow.tr`, `s.night.kept`) |
| openings.js, openparts.js | v8.2.0: a chance at each of five ranks, put together from parts (the rules, and the words by region); the King's choice and who paid (`s.opn`) |
| wanted.js | v8.2.0: one legend or head of a house you follow, meeting them, their grave (`s.want`) |
| alone.js | v9.1.0: who comes with you (`s.alo.w`, `B.comeWith`), one good sword against a few, danger said before you go (`B.danger`), going down alone (`B.goneDown`, `al_down`), being kept (`al_cell`), settling an easy one (`B.quick`) |
| onehand.js | v9.1.0: one person at a gate: asking, the champion, the bedroom, the walls (`oh_gate`, `oh_bed`), and who holds a castle nobody was left in (`oh_hold`, `r.by`) |
| nightmap.js, nightwords.js | v9.1.0: the realm at night (`s.nm`): lights are real things in the save (`B.lightKind`, `B.nightLights`, `B.nightDone`), one ride free and the rest an action, a camp; and the words for it, never the same twice running (`s.nwt`) |
| chests.js, showy.js | v9.1.0: whose gold a chest is and what you do with it (`B.chestOf`, `ch_gold`), Corran's hoard, "Where is it?"; people see what you spend, never what's in your chest |
| warden.js | v9.1.0: the Warden of the Night (`s.wd`): choosing the mask, three secrets, what leads to you (`B.maskLeads`), found out, the double, the hollow tree, the one you saved, the King's errand, the box |
| nobodys.js | v9.1.0: a castle taken by nobody (`s.nc`, `s.ncl`), and saving it by day |
| shelves.js, oddjobs.js | v9.1.0: what's found, on shelves (`B.shelf`), the sealed chest (`s.seal`), lost and found (`s.nm.fg`); and five more lights out of the houses' own stories and wars |
| whose.js | v8.3.0: who leads, holds, is sworn, commands (`B.regionLead`, `B.regionOath`); leading a region without its capital (`s.wh`) |
| liege.js | v8.3.0: your overlord as a person (`s.ovl`; `B.overMan`); on the Court page |
| houses.js | v8.3.0: five stories between houses, one or two at a time, and what a house remembers of you (`s.hs`, `B.houseMem`) |
| holds.js | v8.3.0: what holds a high lord up, plans, turning his lords, talking to him; the same four for you; asking for a hand (`s.hup`, `lord.sow`). Not `s.hd`: that's silver.js |
| noticed.js | v8.3.0: how people behave now they know the name; a feast, a picture, somebody's gift, an old grave (`s.ntc`; the last word on `B.lastWays`, `B.lastDo`) |
| beasts.js | v8.2.1: great beasts and the named dead in a battle (`C.BEASTS`, `s.bst`; in a battle `b.brk`, `b.bst`); last word on fear, the odds and summon mana |
| places.js | v8.2.0: places people talk about, one every two or three years (`s.far`); the rumours card shows it (rumours.js) |
| lines.js | v8.1.0: who stands ahead of your blood in a great house, births, and the page when your place changes (`s.claim.line`, `houses[h].grown`) |
| friends.js | v8.1.0: friends before vassals, the day they swear, their lord finding out, what a friend writes, the bond's steps and its page (`lord.fr`, `houses[h].ct`, `s.frn`) |
| underroad.js | v8.0.0: the crypt in a siege, a company buried under a road, a dead king's word |
| known.js | v8.0.0: once everybody knows: `B.openly` (what each open use costs), the law on the dead, leagues against you, old soldiers' bones, captains beside the dead |
| afterdeath.js | v8.0.0: a ruler who dies may get up and serve the heir: what the living are told, a yearly answer, one last battle |
| feuds.js | v7.12.0: bad blood: who quarrels with you and over what, its steps, its ends, `B.warRoom` (may anybody start a war with you now) |
| sparks.js | v7.12.0: why the houses fight each other, and what reaches you of it: hunger, weddings, wards, a murder blamed wrongly, two heirs, an untried king |
| allies.js | v7.11.0: asking other houses and lords for swords: who, how many, the price, who leads them, what happens to them, what they ask back |
| legarms.js, art-legends.js | v7.10.3: every legend's weapon is their own. Who gets which design, their arms on the shield; and the drawings: 14 by hand, the rest from parts |
| zeal.js | v7.10.3: believers who are as close as a sworn brother: they stay, what they ask, breaking it, the year's warning, telling somebody yourself |
| win.js | v7.9.2: every way to win one lord, gathered from the modules that own them (no rules or numbers of its own) |
| claim.js, claimtales.js | v7.10.0: a claim by blood. Who married in from a great house, their place in its line, asking, killing, proof, the seat; and the scenes that go with it |
| facts.js, painter.js, paint.js, art-*.js, atlas.js | v7.0: the paintings, and the only bridge from the save to them (UI only) |
| field.js | v7.5: what a battle's record keeps for its picture: who was there, which powers and when, whose colours |
| art-table.js, art-map.js, art-war.js, art-powers.js | v7.7: the war table: the pieces and crests, the ground from above, where every piece is and whose colour, and fire, fog, the dead rising, siege ladders and weather (UI only, loaded with the stage) |
| film.js, stage.js | v7.0: the script of a battle from its record, and the stage that plays it (UI only) |
| keepsake.js, ui-family.js | v7.0: what a life leaves: the chest, a sentence a person, the family tree's places, the rare "somebody of yours was here" (`BL.remembers`); and the pages that show them |
| lasting.js | v7.0: what late wealth can be turned into: `BL.lastWays`, `BL.lastDo`, `BL.lastDone`; places finish in `BL.lastSeason` |
| art-rooms.js | v7.0: the eight places a ruler lives in, and the open chest, from `BLF.home`'s facts |
| moments.js, art-rites.js, ui-rites.js | v7.0: which moment of a life a page is telling (`BL.momentOf`, `BL.momentWords`), its picture, and the page or strip and the sound that show it |
| people.js | v7.0: people stay who they are: `BL.nameKey`, `BL.carry(from, to)` at every change of job, `BL.rename`, one kit for each legend, named blades follow their bearer, nobody leaves unsaid. Loaded last on purpose |
| chairs.js | v7.6: a council chair for one of a noble family: `BL.kinChairs(s)` (the list, by region and house), `BL.kinCard`, `BL.kinFamily(s, c)`, `BL.kinSack`, `L.folk` (a small lord's own people), `BL.chairSeason` |
| ui.js + ui-home.js, ui-hero.js, ui-army.js, ui-court.js, ui-realm.js, ui-fight.js, ui-sheets.js | All screens (UI only, no rules; split by tab in v2.0.3, one shared scope) |
| digest.js, preview.js | The season digest and action previews (UI helpers, v2.0) |

## Where the numbers live
- **content.js:** the big tables (`C.HOUSES`, `C.HOLDINGS`, `C.TACTICS`, `C.MATCHUP`, `C.UNITS`, `C.CREATURES` and so on).
- **Each module** adds its own tables near the top: `C.MISSIONS` and `C.AGENT_KINDS` (intrigue), `C.SEATS` (court), `C.TIDES` (darkness), `C.SOVS` (sovereigns), `C.WEAPONS` (arms), `C.BUILDS` (builds) and so on. Search for `C.NAME =`.
- **Inline numbers** (odds, costs, chances) sit in the functions themselves. Each change has a comment with its version and usually Renzio's words. HANDOFF.md explains the same change with its simulation results.

## Checking a port against the original
- **The bot:** `node tools/play.js fuzz 100` plays random lives. The `tools/*sim.js` files print what normal play looks like (wars won, children raised, tides held back, people taken and rescued, and so on); HANDOFF.md lists them all. If your port's numbers land near these, the balance came across.
- **Old saves:** `saves/` holds 59 saves from many versions (`.json.gz`), so you can see real game states.
- **Phone tests:** the `tests/` folder holds the Playwright tests that tap through every screen. Their screenshots are a good picture of what each screen shows.

## What won't carry over to a real-time 3D game
- **The season loop.** Turns of three months suit text. In a 3D RPG you'll need to decide which things happen live (duels, battles, sieges, exploring, guarding) and which stay as strategy on a slower clock (the realm, the court, the dynasty, the Gloam's tides).
- **ui.js and map.js.** These are text screens and SVG drawings, nothing more.
- **Names:** every name and term in the game is original. The only exceptions are the war books, which use real historical battles and generals. Keep it that way.
