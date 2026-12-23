owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.7.0** (`83ecbac` on `main`; Renzio said "Push it", 22 Dec 2026; that covers 5.7.0 and nothing later). Save schema 2. All 99 served files checked against the commit.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**6.0 The Living Realm** (Renzio, 23 Dec: all of stages A to F approved, no reviews on the way, no release). Roadmap and acceptance: `docs/shared/LIVING_REALM.md`. Stages A, B and C are built, and Gate 1 passed (`GATES.md`). **Now: D.** Tournaments are built (`lists.js`, `tests/lists.js`, `tools/listsim.js`). Home is built (`hearth.js`, `tests/hearth.js`): one evening a season, the dozen people who matter, what's on the wall, leaving the first keep, and callers who wait at home instead of at the door. **Next:** look at the At home sheet on a phone (360/390), run `depth`, `length`, `living` and `frozen` phone tests, compare unasked scenes with 5.7 again (`tools/scenesim.js`), then tick D in `LIVING_REALM.md` and start E.

## Last tests (23 Dec 2026)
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
Nothing.
