# Bloodline

A text-only medieval dynasty RPG for your phone. Start as a nobody at sixteen, find a forbidden power, master the sword and necromancy in secret, raise the dead into a hidden army, and climb from sellsword to lord.

Play: https://renzio23.github.io/bloodline/ (install it from your browser's share menu to play offline).

## v0.1: one life

- Seven backgrounds (or Random), and an opening event where the Pale Envoy finds you (each background its own way) and offers the pact that gives you the art and your fast growth.
- Seasons: one main action each (train, practise the art, seek lore, take a contract, delve, hunt, drill, study, rest), repeatable for a year or two until something needs you.
- Swordsmanship and necromancy ranks from E to S. Lore caps how far necromancy can go.
- The Hollow: your dead rest in a hidden realm until summoned. Anyone with a soul can be raised; dead that are destroyed are gone for good.
- Suspicion: use magic carelessly and the Church notices. Whispers, an inquisitor, an accusation, a trial.
- Duels and fights you read by the enemy's tell: parry attacks, feint guards, don't stand in front of heavy blows.
- Two delves (the Barrows, the Deep Halls of Wolfgap) and five legendary beasts to hunt and raise.
- A sellsword company: recruit, name companies, re-equip them, drill formations, set standing orders.
- Battles with terrain and five formations from real history (shield wall, Alexander's hammer and anvil, the feigned retreat of Hastings, Thermopylae's hold the pass), scouting, champions' duels, and the option to open the Hollow when all else fails.
- About 60 events, a chronicle of your life, and the road to Lord of Ashford with your own house, sigil and words.
- Autosave every season, three save slots, and backup export/import.

## v0.2a: the realm and war (v0.2.0)

- The Kingdom of Thalmere on a map drawn in code: eight provinces, six great houses and the Crown, about 30 holdings, each with a lord, levies and walls.
- From Lord of Ashford: march to war, call your banners (loyal lords come, resentful ones want paying, some turn in battle), fight for the field, then besiege: starve them, storm the walls, or send the dead over at night.
- Take a lord's oath, ransom him or execute him. Make a great house kneel. Turn lords with gold or fear. Sue for peace or bend the knee.
- Send sworn lords on campaign with one of your captains at their side, or let them go alone and see what they report.
- Garrisons and castellans; houses besiege your holdings back, and the realm turns on you if you grow too strong. High Lord when you hold a province seat with three lords sworn.
- Captains are people now: command, traits (some hidden), bond, and they can fall. Veterans stand out after victories.
- The night identity: ride masked with your dead, one night deed a season. Legend and trail meters, alibis from your day, exhaustion, and unmasking.
- Cover your tracks: rumours, bribes or an alibi.
- Still battle diagrams with unit blocks that crack, shatter and scatter.

## v0.2b: the land and the crown (v0.2.5)

- Land pays: every holding has its own wealth (grain, wool, iron, silver, timber and more), harvests swing each autumn, and war scars a holding's yield for years.
- Laws for the lands you rule directly: taxes, levies, justice and witch trials, each changed once a year.
- Buildings: walls, granary, market hall, deep mine, barracks, roads, library and a hidden crypt for your dead, with build times and upkeep.
- The Church and Hierarch Anselm: it crowns kings, hunts witches and watches you. Gifts help; suspicion, infamy and banning witch trials don't.
- Three roads to the throne, all ending in a coronation: usurp Kingsreach as High Lord, win the war of succession when the old king dies, or be acclaimed by four great houses.
- The reveal: stop hiding and face a holy war.
- Starfall blades: ten named blades that cut the dead. Carry one or give it to a captain.
- Choose who comes out of the Hollow: presets, steppers and beasts, with bigger dead costing more mana.
- Three new war books and tactics: double envelopment (Polybius), line rotation (Livy) and the longbow line (Gesta Henrici Quinti).
- Standing orders for lords: send a lord when you're besieged or trouble starts.

## v0.2.6: two tracks a season

- Each season you get one action for yourself and one for your company, then press Next season. Leading the company yourself (contracts, trouble, war, storming) takes both.
- A captain can take a contract or deal with trouble without you: half the renown, no generalship, nobody raised.
- An idle company hires out for coin and its employers feed it. Repeat plans end each season for you while the company hires out.

## v0.3a: the court (v0.3.0)

- Your council: Steward, Master-at-arms and Spymaster as a lord, a High Justice as High Lord, and a Right Hand and Court Scholar as king. Each seat has a person with skill, opinion and traits, some hidden; wages every season.
- Authority for each seat: ask me, within limits, or full trust. Councillors bring proposals to an approval list on Home, or act alone if you let them. War, arrests, executing nobles and your magic stay yours.
- Audits and rewards. Greedy stewards skim, lazy ones slack, ambitious ones scheme when unhappy (with a warning first), and a spymaster can work out what you are.
- Your companion can sit on the council under a cover post: faster necromancy, lore, and suspicion that fades.
- The Last Wall: three sworn swords as a lord, seven as king, with a Keeper. Vet candidates, earn their bond, take them into battle or send them beside your lords. When one sees the dead, it's their bond and conscience that decide what happens next.
- Hold court: judge two cases a season. Your cells: imprison captured lords and heads of houses; ransom, release or execute them.
- Grant land to a captain, councillor or household knight; make a sworn lord Warden of a province.
- Night March (B necromancy): march unseen, shake their line, delay relief. Wraith Host (A): break their nerve in battle, or haunt a besieged holding.

## Files

- `index.html`: page and styles
- `content.js`: the world as data (backgrounds, origins, places, units, foes, beasts, delves, tactics, war books, heraldry)
- `events.js`: the events
- `engine.js`: the rules (no DOM; runs in node for sims)
- `realm.js`: v0.2a realm, war, sieges, campaigns, captains, the night identity (extends the engine)
- `court.js`: v0.3a council, authority and the approval list, audits, the secret adviser, the Last Wall, holding court, prisoners, grants and wardens, Night March and Wraith Host
- `crown.js`: v0.2b harvests, holding wealth, scars, laws, buildings, the Church, the throne, the reveal, starfall blades
- `map.js`: the realm map and battle diagrams (SVG)
- `ui.js`: the screens
- `sw.js`, `manifest.webmanifest`, `icons/`: offline install
- `tools/play.js`: headless player. `node tools/play.js fuzz 100` looks for crashes; `FOCUS=1 node tools/play.js sim 300` measures how fast lives progress.
- `tools/battlesim.js`: battle calibration against the design targets. `TAC=1` adds a tactic-against-tactic table.
- `tests/ui.js`: Playwright smoke test at phone sizes
- `tests/realm.js`: Playwright walkthrough of the v0.2a screens
- `tests/court.js`: Playwright walkthrough of the v0.3a screens
- `CLAUDE.md`, `docs/HANDOFF.md`, `docs/DESIGN.md`: where things stand and the full plan, for any Claude chat picking this up
- `tests/crown.js`: Playwright walkthrough of the v0.2b screens (summon picker, laws, Church, throne, buildings, blades, reveal, King)

An unofficial, free fan-made game. No affiliation with any book, show or game that inspired it.
