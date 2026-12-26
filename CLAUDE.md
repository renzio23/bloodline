# Bloodline: instructions for Claude

@AGENTS.md

**`AGENTS.md` (above) holds the shared rules for Codex and Claude, and wins wherever this file disagrees.** You are `claude` in the relay, and so is Renzio's second Claude account: one session at a time has the work, and `relay.sh status` says whether it's this one. This file adds Claude's own workflow and the test commands. Live game: https://renzio23.github.io/bloodline/

**Visiting from another project (for example a Roblox port)?** This repo is a read-only reference for you: don't push here, and skip the workflow below (it's Renzio's routine for this repo). Read `README.md`, `docs/DESIGN.md` and then `docs/PORTING.md`, which maps every system to its files and explains how modules wrap each other (`node tools/wrapmap.js`).

## Start of every session
Follow "Start here" in `AGENTS.md`. The session hook has already run `relay.sh status`. If the work isn't yours, stand by. If this session started from `main`, first run `git fetch origin development && git switch development` (or `git switch -c development origin/development`).
Your hooks (`.claude/settings.json`) back up unsaved work to `claude/backup-development` while this session has the work (never from an old copy, never once somebody else has claimed). They are a safety net, not a replacement for `relay.sh save`. Log: `.git/relay-log`.

## Workflow (Renzio's rules)
- Build and test (fuzz + sims + Playwright), then tell him what changed and the numbers.
- **Keep releases small and testing tiered** (Renzio, 15 Dec: faster, without losing quality):
  - Releases hold 1-3 changes he checks each round; bigger asks are split into several releases.
  - **Scale tests to the risk of the change and to what the latest tests found** (Renzio; settled 25 Dec 2026, and nothing in this file overrules it):
    - SMALL (words, looks, layout, one rule): only the tests that touch it, plus a quick check that old saves open.
    - MEDIUM (a new screen or feature, or how battles look): the tests for everything it touches, the 66 old saves, and 8 to 16 lives.
    - LARGE (save format, season flow, money, many systems, or several updates at once): the full gate, once, on the final version.
    - A clean run means stop. Never repeat it to be sure.
    - If a test finds a bug, fix it, rerun that test and its neighbours, and move up one level only if the bug shows the change is riskier than thought.
    - Don't rerun anything after changes to notes only.
    - Say the level and the reason in one line in each report.
    - Never weaken or skip a test that fails. Run long tests in the background while replying.
  - **The full gate** (LARGE only): `sh tools/gate.sh`, with `talecheck` if events changed: every phone test in two lists side by side, the rule tests, 480 lives, the 66 old saves, `truthcheck`. Never run the phone tests and the fuzz at the same time (they fight for the cores).
  - Sims only when balance changes (the sim for that system, plus `FOCUS=1 sim 120` if pacing could move). No before/after comparison runs unless he asks.
- **Checkpoints go to `development` with `relay.sh save`. A release (`main`) goes out only when he says "push it".**
- Commit as `renzio23` (`renzio23@users.noreply.github.com`; GitHub user renamed from zio23-byte on 11 Dec 2026), version in the subject line, ending with the Co-Authored-By / Claude-Session lines from the session's attribution.
- A new rule module (v2.8.0): add it to `modules.js` (load order), a `<script>` tag in index.html in the same place, and sw.js `SHELL`; `node tools/modcheck.js` (in the gate) checks they agree. To prove a change plays exactly the same (refactors), `node tools/samecheck.js record /tmp/same.json` before and `check /tmp/same.json` after.
- Helpers: `sh tools/bump.sh OLD NEW` bumps every version declaration below; `sh tools/gate.sh` runs the full gate (add `talecheck` when events changed; LARGE changes only). Run it in the background.
- The interface is ui.js plus ui-home/hero/army/court/realm/fight/sheets.js (v2.0.3: one shared scope; new screens go in their tab's file, shared helpers and taps (`handle`) stay in ui.js).
- Every release: bump `APP_VERSION` in ui.js, `VERSION` in sw.js, `BL.VERSION` in engine.js, and the version strings in tests/crown.js, tests/court.js, tests/intrigue.js, tests/dynasty.js, tests/darkness.js, tests/depth.js, tests/tales.js, tests/fealty.js, tests/siege.js and tests/bonds.js (tests/replay.js and tests/forge.js have none). Bump only those declarations (match `BL.VERSION = `, `APP_VERSION = `, `"bl-`, `text=v`): a blanket `s/1.5.8/1.5.9/` also rewrites old `// v1.5.x` comment tags.
- Push with `git -c push.negotiate=true push`. Check the deploy with WebFetch on `https://renzio23.github.io/bloodline/sw.js?v=<something new>`.
- **Every release commit also updates `docs/HANDOFF.md`** (status, what was built, numbers, decisions, what's next), `docs/DESIGN.md` if a design decision changed, and `docs/roadmap.html` (tick shipped items, then republish it as an artifact). If the session has the claude.ai "Games" project, update `claude/bloodline-handoff.md` there too, but the repo copy is the one that counts.
- He works from his phone: short replies, answer first, phone-friendly. He wants lots of control, honest pushback, and related ideas suggested up front. Offer options before big changes to the core loop.
- Text only, code-drawn visuals. Original names, except war books use real historical names.

## Tests
- `node tools/play.js saves saves [seasons]` (old saves: loads every .json or .json.gz save in a folder and plays on; `saves/` holds 66 from v1.1.0, v1.3.8, v1.4.3, v1.5.0, v1.8.2, v1.8.13, v1.8.23, v1.8.32, v2.1.1 and v3.2.9. Add a few from a new version when the save format changes)
- `node tools/play.js fuzz 100` (`LORD=1` starts as a lord; `HOUSE=0` on any sim stops the bot taking companies into service; `SLOTS=1` plays the old one-action season for comparison)
- `FOCUS=1 node tools/play.js sim 300` (`TRAIN=1`: hero trains while captains take contracts)
- `node tools/battlesim.js` (`TAC=1` adds a tactic table)
- `LORD=1 FOCUS=1 node tools/crownsim.js 60` and `LORD=1 FOCUS=1 node tools/courtsim.js 40` (lives that start as a lord: throne, council, the Last Wall)
- `node tools/intriguesim.js 40` (marriages, missions, adventurers, the Mind; `ROYAL=1` for the marriage road)
- `node tools/dynastysim.js 20 400` (children, heirs, successions, death titles over 100 years)
- `node tools/darksim.js 30 400` (the Wilds, Fire, the Gloam over 100 years; `NODARK=1` turns the bot's darkness play off)
- `node tools/depthsim.js 20 240` (agendas, factions, the ledger, rivals, feasts, trade, witches, the cult; `NODEPTH=1` turns the bot's court play off)
- `LORD=1 FOCUS=1 node tools/popsim.js 40 160` (the people's favour and your men's love or fear; `HABITS=love|fear`)
- `LORD=1 FOCUS=1 node tools/unburiedsim.js 30 240` (the Unburied: ranks, marshal, patrols, the deep Hollow; taming)
- `LORD=1 FOCUS=1 node tools/starsim.js 30 400` (starfall: Hollow iron finds per generation, forging, the smith, thieves)
- `LORD=1 FOCUS=1 node tools/legendsim.js 20 400` (legends, the King's Wall, house stewards, squires)
- `node tools/worldsim.js 20 400` (the living world over 100 years: lords dying, house marriages and alliances, risings, fallen houses' families and claimants)
- `LORD=1 FOCUS=1 node tools/keyesim.js 16 200` (v3.4.0, the King's Eye: seasons in each tier, peaks, envoys, demands, summonses)
- `node tools/threatsim.js 120` (v2.5.1: each threat rung against heroes weak to strong; the odds shown against the real win rate)
- `node tools/duelsim.js` (v2.4.0: one-on-one fights against four foes at C and B sword rank, with momentum techniques; each weapon's move against the Drowned Thane)
- `node tools/oddsim.js 16 25` (do the odds shown for storming, waiting out a siege and Send a lord match what the game rolls; exits 1 if off by more than 8 points)
- `node tools/talecheck.js 6` (every tale event, every choice, from ~70 states) and `node tools/talesim.js 20 240` (how often tales fire; `NOTALES=1` on any sim leaves them out)
- `node tools/coinsim.js prices|grant|lend|life` (v5.2.0: seasons for a rent work to earn back its price, ruling a rich keep against granting it, what lending flat out makes, whole lives; `ROOT=dir` measures another version, `NOCOIN=1` leaves the bot's new play out)
- `node tests/coin.js`, `node tests/works.js` and `node tests/promises.js` (v5.2 rule tests, seconds each; in the gate; promises: what a button says is what the rules do), and the phone test `tests/estate.js`
- `node tests/service.js`, `node tests/wars.js`, `node tests/command.js` (v5.3 rule tests, in the gate) and the phone test `tests/roster.js`
- `node tests/NAME.js` for `council life accounts hierarch royal locals kin echoes cases retold rites` (v5.4 rule tests, seconds each, in the gate) and the phone test `tests/politics.js`
- the same for `lent north shade steel home summon` (v5.5) and the phone test `tests/legacy.js`
- `node tests/plain.js` (v5.7 rule test: what two lives played by hand found, in the gate)
- `node tests/standing.js` (v6.0 rule test: houses that kneel stay houses; in the gate) and `node tools/crowncheck.js` (what a coronation does to 62 realms; `record F` with `ROOT=dir`, then `check F`: money, men and command must not move)
- `node tests/cause.js` (v6.0 rule test: why wars start, what ends them, leagues, the host)
- `node tests/grants.js` (v6.0 rule test: every road to land without the war, who saw you at grave work, what is found later) and `node tests/living.js` (v6.0 phone test; `WIDTH=360`). `LAND=family|wed|village|ask|debt|lists|any` makes the bot take that road on any sim (`DARK=1` with powers, `DARK=0` without, `NOBIG=1` never fights 150 or more before it is a lord)
- `node tests/reign.js` (v6.0 rule test: who a crowned head can send for, what comes back and when)
- `node tests/region.js` (v6.0 rule test: High Lord without taking a seat) and `node tools/risesim.js 12 100` (how a lord rises, and every war by cause and strength; `PEACE=1` never marches; `ROOT=dir`, `FROM=n`)
- `node tests/lists.js`, `node tests/hearth.js`, `node tests/pledge.js` (v6.0 rule tests, in the gate: tournaments; home and who's in it; who's coming when the Gloam comes) and `node tests/gate2.js` (what Gate 2's five reigns found). `node tools/listsim.js` (who wins what at each sword rank, and whether the odds shown are the odds), `node tools/pledgesim.js [saves] [seasons] [seeds]` (does it matter who came) and `node tools/campaigns.js [only] [seeds]` (eight wars in pairs, one earlier decision changed; `V=1` prints each war's own record). On any sim: `NOHOME=1` the bot never sits at home, `NOGC=1` it asks nobody to fight, `GC=ride|hold|other` what it asks for, `NORIDE=1` it never rides against the Gloam itself
- `node tools/play.js fuzz N` prints `SALT=n` with any error: the same `FROM`, `N` and `SALT` play that life again, dice and all (v6.0)
- `node tests/battle.js [200]` (v7.0 rule test, in the gate: the battle film against its record: men, ending, pursuit, arrows, length, secrets) and the stage's own checks in `tests/replay.js`
- `node tests/facts.js`, `node tests/marks.js`, `node tests/geography.js` (v7.0 rule tests, in the gate: what pictures may know; what happened where; rivers, wild places and names, and that no holding, border or road moved)
- `node tests/keepsake.js`, `node tests/lasting.js` (v7.0 rule tests, in the gate: the chest, a sentence a person, the tree's places; what late wealth buys) and `node tests/homeart.js [shots]` (v7.0 phone test at 390 and 360: the room, mourning, the chest, a tree of 60, what lasts). `SPEND=1 node tools/quietsim.js 8 100`: a rich quiet reign that uses what lasts, against one that doesn't
- `node tests/quiet.js` (v7.0 rule test: what stops the game and what waits in the report) and `node tests/polish.js [shots]` (v7.0 phone test at three sizes: the menu, the first and last page of a life, room for a finger)
- `node tests/moments.js` (v7.0 rule test: which moments a life has, and what they may know) and `node tests/ceremony.js [shots]` (phone test; `WIDTH=360`, `ONLY=wed`)
- `node tests/waiting.js`, `node tests/names.js`, `node tests/wording.js` (v7.0 rule tests, in the gate: whoever was promised a place waits; one name and one named blade each, who's in the cells; sentences put together out of pieces) and the phone tests `tests/maplabels.js`, `tests/battlebars.js`, `tests/treeside.js` (names on the map at every zoom, one scale for both armies, a wide family tree)
- `node tests/roles.js` (v7.0 rule test, in the gate: somebody you know through every move the game allows, saved, opened and played on after each: one person, one name, one weapon; `SAVE=file WHO=Name,Name` for one save and its people, `ROOT=dir`, `V=1`) and `node tests/mapspeed.js` (phone test, in the gate: the map works out where names go once, and again only when something on it changes)
- `node tests/repairs.js` (v7.0.1 rule test, in the gate: the throne page, a king put to death, a throne nobody sits in, one age a person; `ROOT=dir`)
- `node tests/field.js`, `node tests/coats.js` (v7.5 rule tests, in the gate: who was on the field, which powers and when, whose colours and banners, two armies never dressed alike) and `node tests/armies.js [shots]` (v7.7 phone test of the war table: formations, taps, plaques, powers, colours, old battles, pictures a second at four times slower; `ONLY=forms,hand,flags,work,ways` runs parts)
- v7.8.0, all in the gate: phone tests `tests/words.js` (words in view on every page and the busiest pop-ups, a budget each, never raise one: cut words; `SAVE=file`; `node tools/words.js DIR` prints the table and takes the pictures), `tests/told.js` (big outcomes on their own page) and `tests/played.js` (what three lives played by hand found); rule tests `tests/stakes.js` (what each lost fight may cost; a new fight must be in `BL.FIGHTS`), `tests/fits.js` (scenes that fit the life they're in) and `tests/tidings.js` (told once, worst first, no flood in old saves). To read, not verdicts: `node tools/choicecheck.js` (answers that do nothing) and `node tools/presentcheck.js` (who's in every scene). `FROM=1 node tools/talecheck.js 1` is one part of `talecheck 3`: run parts side by side
- `node tests/sword.js` (v7.7.1 rule test, in the gate: your own sword at every level, its name broken, taken and inherited) and `node tests/swordhand.js [shots]` (phone test at 390 and 360: the Hero page, Bram, a fight, the melee's last two, the privy seal; `SAVE=file`)
- v7.9.0: rule tests, in the gate: `tests/armoury.js` (your own swords: kept, switched, given, lost, home again), `tests/twoswords.js` (who can, with what, its move, its moment), `tests/looks.js` (master plate, looks, what may show while it's a secret), `tests/proving.js` (who can face whom, before and after the secret is out); the phone test `tests/arms.js [shots]` (390 and 360; `SAVE=file`); `node tools/twosim.js [fights] [foes]` (each way of fighting at S rank; `STAR=1`, `ONLY=regex`, `TWO='{"take":1}'`)
- v7.9.1: rule tests, in the gate: `tests/bones.js` (what you couldn't raise keeps a grave: beasts, great fallen, a spouse, sovereigns; old saves), `tests/healing.js` (health each season, wounds, Rest, Hardy, hunger), `tests/firstsmith.js` (who makes master plate, whose name anybody hears, star steel, forging gold); the phone test `tests/graveside.js [shots]` (390 and 360; `SAVE=file`)
- v7.9.2: `node tests/win.js` (rule test, in the gate: every way to win a lord, each with the numbers its own page shows, nothing hinted at that shouldn't be) and the phone tests `tests/winover.js [shots]` (the page, its Back, its words; `SAVE=file`) and `tests/castles.js [shots]` (the realm map at 390 and 360, every zoom and view, small lord to king: who's shown when, seats largest, nothing on a shield, a finger's room, the picked one lit; `SAVE=file`)
- v7.10.0: rule tests, in the gate: `tests/claim.js` (a claim by blood: old marriages placed, the line, who's never asked or killed, what deaths cost, the seat's choices, rivals, both arms; `SAVE=file`) and `tests/ladies.js` (every lord made a woman, every scene read: nobody calls her he; `SAVES=a,b`, `ROOT=dir`); the phone test `tests/claimpages.js [shots]` (390 and 360; `SAVE=file`); `CLAIM=wait|ask|kill node tools/claimsim.js [lives] [seasons]` (years from a claim to the seat, against war; `PEACE=1`, `FROM=n`)
- `node tests/tall.js` (v7.7 rule test, in the gate: a ruler's height, by build, once per save, never shorter; children born to them from now on)
- `node tests/forms.js` (v7.6.1 rule test, in the gate, 5 seconds: where every piece on the war table lies: each formation its own shape at 300 to 100,000 men, an unscouted enemy gives nothing away, nobody on the cliffs, in the sea or off the page; `V=1`), and `ONLY=forms node tests/armies.js` (the walk from one formation to another, the scout's report, no button over the battle)
- `node tests/chairs.js` (v7.6 rule test, in the gate: a council chair for one of a lord's or a great house's family: who can be asked and why not, one person in both places, what it brings and costs, when their family turns) and `node tests/kinseats.js [shots]` (phone test at 390 and 360; `SAVE=file` tries one save). `NOKIN=1` on any sim: the bot asks no families
- `node tests/oneid.js` (v7.6 rule test, in the gate: two different people never taken for one because a number matches: spouse, in-law, betrothed, ward, match and everybody else; `ROOT=dir`)
- `node tests/comfort.js` (v7.6 phone test, in the gate: the busy screens at 360 and 390: long lists fold, nothing said on every row, no text under 12px, nothing off the side; `SAVE=file`)
- `node tests/nozoom.js` (v7.6 phone test, in the gate: no pinch or double-tap zoom anywhere; scrolling, sliders, map dragging and the map's buttons still work; `SAVE=file`)
- `node tests/truth.js` (v7.0 rule test: people, blades, offices, words and prices that didn't agree; `ROOT=dir`), `node tools/truthcheck.js [lives] [seasons]` (`LORD=1`, `SAVES=saves`: does the realm agree with itself after every season; in the gate) and `node tools/blindcheck.js [lives] [seasons]` (buttons that take something without saying so; `KEPT=1`: numbers on a button that don't happen). Run them after changing people, names, blades, offices or scenes
- `node tests/worldmap.js` (v5.6 phone test: what the map draws and when, Find, backup line, touch sizes)
- `node tools/jobsim.js 10 3` and `node tools/marchsim.js 6 2` (v5.3.0: do the job board and the march page tell the truth; exit 1 if not; `FROM=n` starts at another seed)
- `node tools/linesim.js` (v5.3.1: what the van and the reserve win and cost against the same battle without them)
- `node tests/frozen.js [crawl|play|real]` (v5.3.0 phone test, in the gate: dead buttons, traps, blank pages, slow seasons, double taps, reloads; `FROZEN_SAVES=a,b`, `FROZEN_PORT=n` to run parts side by side)
- `node tools/scenesim.js 10 200 [seed]` (scenes a year and quiet seasons by rank; `NEW=ids` for how often those come) and `node tools/echo.js 6 160 [seed]` (scenes heard word for word before; `TOP=n`)
- `FROM=60 node tools/play.js fuzz 60` is the second half of `fuzz 120`: run halves side by side when there are four cores
- `node tests/length.js` (v2.0.0, a phone test: every page and pop-up in 7 old saves measured at 390x844; over 1.5 screens fails unless listed in `tests/lengths.json` at a height it may not grow past by 10%. Shorten a screen, then take it off the list; `LENGTH_WRITE=1` rewrites the list after a deliberate change)
- `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers NODE_PATH=$(npm root -g) node tests/ui.js /tmp/shots`, and the same for `tests/realm.js`, `tests/crown.js`, `tests/court.js`, `tests/intrigue.js`, `tests/dynasty.js`, `tests/darkness.js`, `tests/depth.js`, `tests/tales.js`, `tests/replay.js`, `tests/forge.js`, `tests/fealty.js`, `tests/siege.js`, `tests/bonds.js` (they share `tests/phone.js` for tiles and section pills; it seeds the game so runs repeat: `SEED=n` tries another game, `SEED=random` real chance)
