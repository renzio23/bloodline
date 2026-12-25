# Bloodline

**v7.7.0 • The war table.** Every battle laid out on a painted map, piece by piece, from a dozen men to a hundred thousand. **v7.6.0 • A chair for one of the family.** Seat a lord's sister or a great house's second son on your council, and see what their family makes of it. **v7.0.0 • Painted.** The realm map, every battle, every named blade and wherever you live, painted by the game itself as you play, from what really happened. A chest that comes with you from the first rented room, with one thing in it from each of your line. A brother or sister can carry the house on. **v6.0.0 • The Living Realm.** A first keep without a war, houses that stay houses when they kneel, a crown with something to do every season, tournaments, a home, and a Gloam where you can name who came. **v5.7.0 • The Ultimate Update.** Captains whose deaths leave a gap, and veterans who remember what you asked of them. A council that disagrees, a Church and a King who want things, and a Chronicle that doesn't always tell the truth. A crown with strings, a North that has to be convinced, blades that remember who carried them, and a map that shows what happened. See [the handoff](docs/HANDOFF.md) for rule changes and limits. Export a copy of your save before trying any new build.

A text-first medieval dynasty RPG for your phone. Start as a nobody at sixteen, make a secret pact for forbidden power, and climb from sellsword to lord to king, while an army of the dead waits in the dark for your call. When you die, you carry on as your heir. There is no ending.

Play: https://renzio23.github.io/bloodline/. You can install it from your browser's share menu and play offline.

## Seasons

Personal actions share one pool. Each pair of training options and each three venture options give one action, with at least one of each. Train the same skill up to three times. A company can serve under its captain while you train. Leading a war or storming a keep commits the whole season.

## What you do
- **Grow:** train the sword (ranks E to S) and the hidden arts: necromancy, then Fire and the Mind. Duels are read by the enemy's tells.
- **Hide:** the Church watches. Use your power carelessly and suspicion rises toward inquisitors, trials and a holy war. Or reveal yourself on your own terms.
- **Lead:**
  - Hire and name companies, choose captains, and train your Pillars, an elite sworn guard of knights with their own weapons, deeds and builds.
  - Fight battles with formations from real history on painted ground, watch them back as a film of what happened, and take keeps by siege.
- **Rule:**
  - Become Lord, High Lord and King of Thalmere: eight provinces, seven great houses including the royal house, 48 holdings.
  - Run a council, hold court, write laws, build, trade and borrow.
  - Turn, unseat or crush your lords.
- **Scheme:** marry for alliances, run agents and missions (spying, theft, assassination, rescue), and bend minds.
- **Raise the dead:** skeletons, ghouls and death knights; beasts and fossils; bone archers, grave riders, wights and giants; your own fallen; and eight Hollow sovereigns with minds of their own. They wait in the Hollow, a shadow realm, until you summon them.
- **Hold the Watch:** the Gloam, a dark force beyond the realm, comes in tides about a generation apart. Each tide is bigger and different, and your bloodline is all that stands against it.
- **Pass it on:** raise and educate children, foster them with great houses, and choose an heir. The house and army endure. Teach your heir the arts or share the secret, or the Hollow slips away. Even an informed heir needs room for the host.

## Inspirations
BitLife (a text life sim where you carry on as your child), Solo Leveling (ranks, a hidden power, an army of the dead), Game of Thrones and Crusader Kings (houses, bannermen, councils, marriages, succession), Shadow of Mordor (rivals who remember you), Demon Slayer (the Pillars), AI Dungeon (the anything-goes feel), real military history, and BazBattles-style battle explainers. All names are original, apart from the war books, which use real historical battles and generals.

## For readers and porters
- `docs/DESIGN.md`: the full design and every decision.
- `docs/PORTING.md`: how the code is built, which file holds which system, and how to read it without missing rules. **Start here if you're rebuilding the game elsewhere.**
- `docs/HANDOFF.md`: every release, with the numbers from the simulations.
- `CLAUDE.md`: Renzio's working rules for AI sessions on this repo.

## Running it
- **The game:** it's a static site with no build step. Serve the folder and open `index.html`.
- **The rules without the UI:** `node -e "require('./engine.js')"` loads the whole game in Node.
- **Bot lives:** `node tools/play.js fuzz 100` (looks for crashes) and the `tools/*sim.js` simulations (balance).
- **Phone tests:** Playwright tests at phone size live in `tests/`. CLAUDE.md lists them all.

An unofficial, free fan-made game. No affiliation with any book, show or game that inspired it.
