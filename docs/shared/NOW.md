owner: claude-08f20033
state: active
turn: 4
since: 2026-12-23T05:53Z

# Now

**Live game: v6.0.0** (`main`; Renzio said "Push it", 23 Dec 2026; that covers 6.0.0 and nothing later). Save schema 2.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**7.0, in a fresh Claude session** (Renzio, 23 Dec 2026). 6.0 is out; nothing in 7.0 has been started and no 7.0 brief is in this repo yet: Renzio gives it.
1. First, **review 6.0 independently**. `GATES.md` F3 was the builder's own review, so don't lean on it. Start from the four questions at the top of `LIVING_REALM.md`. Look hardest at "Weak spots left in" (`GATES.md`, F3), and at the last two fixes before release: `BL.northPart` (`darkness.js`) and scenes at the gate of a lord with no home (`hearth.js`, `lists.js`).
2. Then 7.0 as Renzio briefs it. No release without a new "push it" for that version.
3. Suggestions, not approved and not started: something for a rich quiet reign to spend gold on; a brother or sister who inherits when a ruler dies childless; more tellings for `hh_supper`, `hh_table`, `witch_meet`, `hh_honour`, `adv_peril`.

**Trap:** `fuzz` can end with "0 errors" while an error inside a scene's choice was caught and only printed. Search the log for `Error` too (`tools/gate.sh` does).

## Last tests (23 Dec 2026)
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
- v5.6.0: full gate on the candidate: 21 phone suites, 28 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 8,475 taps, nothing froze; `tests/upgrade.js` from 5.2.1 passed. Seasons 6.6/4.6/8.3/4.2 ms against live 6.2/4.1/7.7/3.6. Climb, 50 lives each: reached lord 40 (live 41) at season 22-30 (live 27-38), dead 13 (live 10).
- v5.5.0: full gate on `01c4763`: 20 phone suites, 28 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 7,615 taps, nothing froze; one phone test (`darkness`) set up the old crown bar and was updated. After it, wording and one waiting rule changed: all rule tests, 240 fuzz lives, 66 saves, `talecheck` six times, tales/politics/legacy/ui/darkness phone tests, 0 errors. `tests/upgrade.js` from 5.2.1 passed. Seasons 6.5/4.4/8.0/3.3 ms against live 8.4/4.1/7.6/3.2. Sims: crown, court, dynasty, dark.
- v5.4.0: full gate on the candidate: 19 phone suites, 22 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 9,518 taps, nothing froze; `tests/upgrade.js` from 5.2.1 passed. Sims: `keyesim` (found the King's eye reading zero: fixed), `courtsim`, `crownsim`, `intriguesim`, climb over 10 lives (lord in season 25).
- v5.3.0 candidate 2: full gate: 17 phone suites, 10 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; `tests/frozen.js` 7,628 taps, nothing froze. Words changed after it (poor towns, loans, the captains in the yard): all rule tests, roster, tales and dynasty phone tests, 80 more fuzz lives, 0 errors. `tests/upgrade.js` from the live 5.2.1 passed.
- Sims tonight: `crownsim 30`, `courtsim 20`, `battlesim`, `jobsim`, `oddsim`: nothing out of line after the refits. Climb over 120 lives: lord in season 27-28, as before.
- v5.3.1: full gate on the candidate: 18 phone suites, 11 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 8,825 taps, nothing froze; `tests/upgrade.js` from 5.2.1 passed.
- Not tried: a real iPhone or Safari.

## Known and minor
- A hopeless job (strength under 0.8 of theirs) still shows "clears about" 15-25% too high. The chance beside it is right.

## Half done
- Nothing in code.

## Never tried
A real iPhone or Safari.
