owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.6.0** (`72a8d24` on `main`; Renzio said "Push it all", 22 Dec 2026; that covers 5.3.0 to 5.6.0 and nothing later). Save schema 2. All 99 served files checked against the commit.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**5.7.0 is finished on `development` and waits for Renzio's "push it".** Two lives played by hand (a founder; a child heir) and everything they showed fixed; notes at the top of `docs/HANDOFF.md`. When he says so: fast-forward `main`, check the live files, then README, HANDOFF, PROGRESS, roadmap and its artifact. Prices and income are untouched, waiting for his verdict. Asked of him: are four or more scenes in one season (1 in 4 for High Lords and Kings) rich or too much?

## Last tests (22 Dec 2026)
- v5.7.0: full gate on the candidate: 20 phone suites (`length` first failed, the Treasury was 12 px over; shortened, then passed), 29 rule tests, `talecheck 3`, 480 fuzz lives (the last 120 still running when this was saved), 66 old saves, 0 errors; frozen 8,541 taps, nothing froze; `tests/upgrade.js` from 5.6.0 passed; `oddsim` matches. Climb, 50 lives each: reached lord 44 (live 44) at season 28 (live 31), dead 9 (live 9). Money over whole lives level with live (`coinsim life`, only 6 lives).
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
Nothing.
