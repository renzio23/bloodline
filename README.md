# Bloodline

A text-only medieval dynasty RPG for your phone. Start as a nobody at sixteen, find a forbidden power, master the sword and necromancy in secret, raise the dead into a hidden army, and climb from sellsword to lord.

Play: https://zio23-byte.github.io/bloodline/ (install it from your browser's share menu to play offline).

## v0.1: one life

- Seven backgrounds (or Random), and an opening event that gives your power its origin: a witch, a cursed book, a bone ring or a pact.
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

## Files

- `index.html`: page and styles
- `content.js`: the world as data (backgrounds, origins, places, units, foes, beasts, delves, tactics, war books, heraldry)
- `events.js`: the events
- `engine.js`: the rules (no DOM; runs in node for sims)
- `ui.js`: the screens
- `sw.js`, `manifest.webmanifest`, `icons/`: offline install
- `tools/play.js`: headless player. `node tools/play.js fuzz 100` looks for crashes; `FOCUS=1 node tools/play.js sim 300` measures how fast lives progress.
- `tools/battlesim.js`: battle calibration against the design targets
- `tests/ui.js`: Playwright smoke test at phone sizes

An unofficial, free fan-made game. No affiliation with any book, show or game that inspired it.
