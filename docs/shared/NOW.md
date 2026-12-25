owner: claude-4d48f03a
state: active
turn: 5
since: 2026-12-23T10:37Z

# Now

**Live game: v7.0.0** (`main` at `d16989e`; Renzio said "Push it" for exactly that, 24 Dec 2026; it covers 7.0.0 and nothing later). Before it: v6.0.0, `6de94db`. Save schema 2, and a life saved by 7.0 opens in 6.0.0.

**Test from a copy.** Phone tests read the files on disk, so an edit while they run fails them for no reason. `git ls-files -co --exclude-standard | tar c -T - | tar x -C DIR` and run them there.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".


## Exact next task
**7.6 polish round** (the director's review of `dfcd498`, 25 Dec; still 7.6.0, release nothing, don't start 7.7). The design is approved: +10, the floor of 30 and the costs stay. Then the FULL gate: every phone test, `talecheck`, `courtsim 40`.
- [x] 4 a huge army stays huge (`host` and `P.warp` in film.js, `b.wd`/`b.dp`), 5 captains told apart (`F.capLook`, `captain` in art-powers.js), 6 fire and the Wraith Host in the words (`F.powerCaps`). Tests in `tests/field.js`.
- [x] 1 the council chooser: three tabs, "Best for this job", one region at a time, a page a person (ui-court.js, `tests/kinseats.js`); 7 a Pillar and a councillor of one family are two places (`chairs.js`)
- [x] 2 comfort check of every other screen at 360 and 390: Home about a tenth shorter, Send a lord, the Pillars' candidates (a row each, buttons on their page), the Mind, drill, the night's halls, sworn lords, family (`tests/comfort.js`)
- [ ] the FULL gate on the final code, then the one-file build, pictures and report
- [x] 3 no pinch or double-tap zoom (`:where(*){touch-action}` in index.html, the gesture stopped at the top of ui.js; `tests/nozoom.js`)
- [x] 8 House Wace's colours, 9 House Mire's symbol (content.js)

**7.6.0, a council chair for one of a noble family, is built** (Renzio, 25 Dec: "go for it"; `chairs.js`, `tests/chairs.js`, `tests/kinseats.js`). It sits on top of 7.5.0, so releasing 7.6.0 releases 7.0.1 and 7.5.0 with it. Next: Renzio plays it and says which version goes out. Then portraits, 7.7. Nobody independent has reviewed 7.0.1, 7.5.0 or 7.6.0.

**7.5.0, illustrated armies, is finished and tested: how a battle looks, nothing else.** It has arms for the 22 small houses, and every lord with a keep takes arms of their own (Renzio, 25 Dec), so 7.5.0 on its own is exactly `700fd9f`, not `d60825c` or `d466175`. Checked on that code: 57 rule tests, 9 phone tests it could touch, 80 random lives, 66 old saves, truthcheck on 76 lives, 0 faults; 6 lives play exactly as before the arms. Next: Renzio plays it. Whether somebody who built none of it reviews it first is his call. Then his "push it" for an exact version: 7.5.0 holds 7.0.1 as well, or 7.0.1 can go alone. Next to build: 7.6, council seats for the relatives of lords and houses (Renzio, 25 Dec: "go for it"). Portraits move to 7.7. What it's made of: top of `docs/HANDOFF.md`; its rules: `VISUAL_SPEC.md`. His brief and pictures for it are private: never add them here.

**7.0.1 is done and waits for his word.** 7.0.1 is its own checkpoint, so it can go out without any of 7.5. The four repairs, all in `tests/repairs.js` (11 of its 13 checks fail on 7.0.0):
1. The throne page never says "Take Kingsreach" to somebody who has it, and "Not yet" says when they'll ask again (`throneNext` in ui-realm.js; `offerAt` now holds for the acclamation and the marriage road too).
2. What was done with a king at his gate, or in the cells, is the only thing that happened to him: his family page is marked by name, before anything else (`fallenFamily`), and nobody dead heads a house. A king who only lost his city isn't buried by the clerks (`BL.castDown`).
3. An empty throne (`emptyThrone` in crown.js): a year of nothing, a warning with a name and a date, a year to act, then the usual war of succession, his own claim open. Nobody is asked while Kingsreach is his. A king driven out is the first to ask.
4. One age a person: `BL.ageNow`, `BL.bornIn` (engine.js), `B.birthdays` (people.js). Checked every season by `tools/ages.js` in truthcheck.

5. Found by the gate's own `truthcheck` (older than 7.0.1): a son or daughter in a council chair had another weapon, height and build there than at home. One now, theirs (`kin.js`, `B.birthdays`).

**7.0.1 is finished: release exactly `9a0416a`, which has none of 7.5 in it.** Nothing goes live without his "push it" for that exact version.
His brief for 7.0, his save and the reviews are private: never quote them, name their files or add their pictures here.
New lives never go in `saves/`: `lent`, `steel`, `shade`, `service`, `hierarch` and `family` read every save there as one from before them, and `relay.sh save` leaves them out.

**Trap:** `fuzz` can end with "0 errors" while an error inside a scene's choice was caught and only printed. Search the log for `Error` too (`tools/gate.sh` does).

## Last tests (25 Dec 2026)
- **7.6.0**: 58 rule tests (one, `closeout`, found a refused land grant writing something down; mended and run again), 12 phone suites (ui, court, politics, realm, intrigue, depth, dynasty, estate, legacy, polish, length, kinseats), 164 fuzz lives, 66 old saves played on, `truthcheck` on 21 lives and 66 old saves: 0 faults. With the bot asking no families (`NOKIN=1`), two lives compared season by season differ from 7.5.0 only in a background line and a stranger's first name. Not run: the other 21 phone suites, `talecheck`, `courtsim`.
- **7.5.0, everything in the gate** (32 phone suites, `truthcheck` 16 lives and 66 old saves, his king, and `talecheck 3` at `72e534f`; 57 rule tests, 480 fuzz lives and 66 old saves one step earlier at `8fb6804`, which differs only in how fire is painted on a slow phone): 0 failed, 0 errors, 0 finds. 17 lives play exactly as in 7.0.1 (`IGNORE=there,arts,bk,coats node tools/samecheck.js`). `tests/upgrade.js` from the live 7.0.0: save kept, opens offline; `oldopen`: 66 saves written by 7.5 open in 7.0.0. Slowed four times at 390 px, average pictures a second: 37 to 46 in every kind of battle, 100,000 a side 44, the greatest fire 39 (about 20 for its first two seconds). No graphics chip here, so a real phone should do better; not tried on one.
- **7.0.1, full gate with `talecheck` at `b4d9566`** (the code is final there; only notes after it): 31 phone suites, 55 rule tests, 480 fuzz lives, 66 old saves, `truthcheck` (16 lives and 66 old saves, 0 finds), `talecheck 3`: 0 failed, 0 errors. `tests/repairs.js` 16.
- **v7.0.0, live**: all 131 files on https://renzio23.github.io/bloodline/ are the same, byte for byte, as `d16989e`. In a real browser at that address, four 6.0.0 saves (13, 59 and 129 seasons, and a king's) went from 6.0.0 to 7.0.0: name, age, money, land, family, companies, officers and Pillars kept; the only changes were the repairs meant for old saves, each said in the report or the Chronicle. All four opened again offline, the same, with every tab. No page errors. To go back: put `6de94db`'s files on `main` as a new commit (never a force-push) with a new `VERSION` in `sw.js`; 6.0.0 opens 7.0 saves.
- **7.0.0 after the recheck, full gate with `talecheck` at `dc35f64`** (the game's code is final there; only notes after it): 31 phone suites, 54 rule tests (`roles` 243 checks, `names` 43), 480 fuzz lives, 66 old saves, `truthcheck`, `talecheck 3`: 0 failed, 0 errors. `truthcheck` on 126 unused lives (90000 to 90059, `LORD=1` 90500 to 90559, 882003 and 883004 both ways, two more): 0 finds; the runs before it on 74000, 76000 and 78000 found eight rarer cases, all mended, and one false alarm of the checker's own. On Renzio's own save (kept out of here): `truthcheck` 0 finds, `roles` 16 of 16 for six of his people, 864 map views and 30 battles with nothing wrong, 92 screens inside the budget, family tree 135 checks, a season in 20 ms, as before the round. Map at four times slower: 74, 76 and 127 ms at Fit, 1.6x and 2.4x.
- **7.0.0 after the review, full gate with `talecheck` at `8786dd0`**: 30 phone suites, 53 rule tests, 480 fuzz lives, 66 old saves, `truthcheck` (16 lives and 66 old saves, 0 finds), `talecheck 3`: 0 failed, 0 errors. `truthcheck` on 200 more unused lives (27000 to 27099, `LORD=1` 27500 to 27599) at `49d3f17`: 1 find, mended, then 30 more unused lives, 0 finds. On Renzio's own save (kept out of here): 92 screens inside the budget, 864 map views and 30 battles with nothing wrong, family tree 135 checks, `truthcheck` 0 finds.
- **7.0.0 candidate, full gate with `talecheck` at `52e03ef`**: 27 phone suites, 50 rule tests, 480 fuzz lives, 66 old saves, `truthcheck` (82 lives), `talecheck 3`: 0 failed, 0 errors. Also `tests/upgrade.js` from the live 6.0.0, `tools/oldopen.js` (0 failed), `oddsim`, `jobsim`, `marchsim` (all match), `blindcheck KEPT=1` (469 promises kept, 1 false alarm). Speed at four times slower: tabs under 61 ms, the painted map tab 135 ms (6.0: 67 to 86), no painting step over 34 ms. New code is 243 KB compressed; the game is 1.5 MB (6.0: 1.25).
- **7.0, the quiet pass**: all 50 rule tests (`truth` 54, `quiet`); phone suites ui, court, crown, realm, siege, estate, politics, living, tales, homeart, worldmap, quiet, `polish` 45 at three sizes; every tab, section and keep of all 66 old saves and of 50 lives played on 7.0's own rules within 1,266 px; 160 fuzz lives, 66 old saves, 0 errors; `truthcheck` 40 long lives and 66 old saves (two people who left without a record, mended). The climb on 160 equal seeds: lord at season 28 (6.0: 29), 138 of 160 (6.0: 139). `echo` 18 to 20% heard before (6.0: 36%). Unasked scenes a year 6.97 / 5.96 / 6.01 by rank (6.0: 7.6 / 6.6 / 6.8).
- **7.0, ceremonies and the hunt**: `truth` 42 (40 of them fail on the version before), `moments` 18, `ceremony` 197 at 390 and 360; `truthcheck` 68 new lives and 66 old saves, 0 finds; `blindcheck KEPT=1` about 2,000 promises pressed; all 49 rule tests, 40 fuzz lives (+ 40 as a lord), 66 old saves, 0 errors.
- **7.0, Home**: all 47 rule tests (`lasting` 15, `keepsake` 17, `facts` 38); 24 phone suites (`homeart` 152 checks at 390 and 360); page lengths on 7 saves; 160 fuzz lives and 66 old saves, 0 errors; 3 lives play the same as before but for the chest. A quiet rich reign that spends on what lasts ends with about two years of income (median pile 221,821 against 597,957 without; income untouched). Somebody who had never seen the game put five homes in order of money from the pictures alone, 5 of 5, the penniless king fourth. `frozen` found a real crash (leaving a battle before its art had arrived): mended, tested in `tests/replay.js`.
- **7.0, battles**: all 45 rule tests (`tests/battle.js`: 200 to 400 battles against their films); 22 phone suites and page lengths on 7 saves; 140 fuzz lives and 66 old saves, 0 errors; 4 lives play the same as before battles but for what the record now keeps. Slowed four times the film steps itself down and holds 34 to 40 frames a second. Somebody who had never seen the game told five battles apart without words, 5 of 5.
- **7.0, the realm map**: all 44 rule tests; `tests/geography.js` 21, `facts` 29, `marks` 12, `worldmap` 54, `painter` 23; 18 phone suites; 80 + 80 fuzz lives, 66 old saves, 0 errors; 6 lives play the same as before the map but for the marks it keeps. Somebody who had never seen the game matched 8 of 8 unlabelled close views to their provinces and named every ruler at Fit. Slowed four times: the map opens in 0.2 s once the game has had a few seconds, 2.4 to 4 s straight from a cold start (the old map shows meanwhile), no painting step over 45 ms.
- **7.0, weapons**: all 42 rule tests; `tests/facts.js` 21, `tests/steelart.js` 15, `tests/painter.js` 21; 12 phone suites; 80 + 80 fuzz lives, 66 old saves, 0 errors; 24 lives play the same as before the weapons but for one mended bug (below).
- **7.0, the painter**: `tests/painter.js` 17 checks; weapon strips paint in 12 ms steps at most with the processor slowed four times; menu opens in the same time as 6.0.
- **7.0, the family record and the next in line**: all 41 rule tests (`sh tools/rules.sh`, a minute); `tests/nextinline.js` 25, `tests/family.js` over 20 lives of 100 years (nobody lost, 7 to 10 KB a century); 100 lives where brothers and sisters keep inheriting; 24 lives play exactly as in 6.0 (`IGNORE=fam,f,originBy node tools/samecheck.js`); 66 saves written by 7.0 open and play on in 6.0.0 (`tools/oldopen.js`).
- **7.0, after the review of 6.0**: 23 phone suites, 39 rule tests, fuzz 40 + LORD 40, 66 old saves, `talecheck 1`: 0 errors. Numbers to beat: `BASELINE7.md`. What the review found: `GATES.md`, F3.
- **v6.0.0 release**: 23 phone suites, 39 rule tests, `talecheck 3`, `oddsim`, 66 old saves; 960 fuzz lives with 1 crash found (a rival at the gate of a lord with no home), fixed and tested, then 80 more lives clean; frozen 14,346 taps, nothing froze; `tests/upgrade.js` from 5.7.0: save kept, opens offline. After that last fix: ui, court, crown, tales, bonds, living (390, 360), frozen, upgrade and the rule tests it touches.
- 6.0 F2, the crown after the Gloam: 40 lives to season 160 on 5.7 crowned 18; 6.0 crowned 4 (a won battle breaks far more of the host now, so a short war had too few battles to earn the offer). The share of the host you broke counts now (`BL.northPart`, `tests/lent.js`): 18 of the first 37.
- 6.0 F1 finished: `gate2` 13, `cause`, `grants`, `accounts`, `life`, `talecheck 1` three times; fuzz 32 + LORD 32 lives, 66 old saves, 0 errors.
- 6.0 F1, first years of both lives: names of one region said in another, a doubled "the", the same line twice in one melee. All mended. `gate2`, `lists`, `grants`, `talecheck 1`, `oddsim`; fuzz 30 + LORD 30 lives, 0 errors.
- 6.0 after Gate 2 (turn 4): the rule tests touched; fuzz 80 + LORD 80 lives, 66 old saves, 0 errors; phone suites living, roster, fealty; `campaigns.js` 48 wars.
- 6.0 stage E at `5d3d6ad` (turn 4): all 40 rule tests; fuzz 80 + LORD 80 lives, 66 old saves, `talecheck 2`, 0 errors.
- 6.0 stages D and E, up to `17e3bba` and the masons after it: all rule tests; `tests/pledge.js` 30; fuzz 80 + LORD 160 lives, 1 error, then 160 more, 0 errors; 66 old saves twice, 1 error each time. Both kinds of error are found, fixed and tested (`tests/region.js`, `tests/reign.js`): a house tied to yours by a child's match when you've no spouse, and a scene whose every answer costs more than you have; full phone suite on D (`2a5fe16`) passed after three fixes; `length` on 7 saves.
- Relay: `sh tools/relaytest.sh`, 80 checks on a pretend repository.
- 6.0 stages B and C: all rule tests; `living` phone test at 390; `crowncheck` 62 realms unmoved; 66 old saves at `05a0b71`; fuzz 56 lives, 0 errors. `length`, `frozen` and most phone suites not run since stage C.
- 6.0 stage A: `tests/standing.js` 15, all other rule tests, `crowncheck check` against 5.7 (62 realms, nothing moved), 66 old saves, fuzz 80 lives + LORD 80, 0 errors. Phone tests not yet run on it.
- v5.7.0: full gate on the candidate: 20 phone suites (`length` first failed, the Treasury was 12 px over; shortened, then passed), 29 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 8,541 taps, nothing froze; `tests/upgrade.js` from 5.6.0 passed; `oddsim` matches. Climb, 50 lives each: reached lord 44 (live 44) at season 28 (live 31), dead 9 (live 9). Money over whole lives level with live (`coinsim life`, only 6 lives). Seasons no slower than live (5 to 10 ms).
- Not tried: a real iPhone or Safari.

## Known and minor
- A hopeless job (strength under 0.8 of theirs) still shows "clears about" 15-25% too high. The chance beside it is right.

## Half done
- Nothing in code.

## Never tried
A real iPhone or Safari.
