owner: claude-b938ccef
state: active
turn: 3
since: 2026-12-23T05:11Z

# Now

**Live game: v5.7.0** (`83ecbac` on `main`; Renzio said "Push it", 22 Dec 2026; that covers 5.7.0 and nothing later). Save schema 2. All 99 served files checked against the commit.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**6.0 The Living Realm** (Renzio, 23 Dec: all of stages A to F approved, no reviews on the way, no release). Roadmap and acceptance: `docs/shared/LIVING_REALM.md`. A, B and C are built and Gate 1 passed (`GATES.md`). D is built (`lists.js`, `hearth.js`). E is built and being checked (`pledge.js`: "Who's coming", the council, what each house promises and does). In this order:
1. Two errors that random lives hit now and then, both listed under "Half done".
2. Finish checking E: every rule test, `fuzz 40` twice, `play.js saves saves`, then the phone suites `darkness realm ui court depth tales replay living crown`, `frozen`, and the new pages at 360 px.
3. Tick D1 to D7 and E1 to E8 in `LIVING_REALM.md`, each only with its evidence.
4. Gate 2: the five reigns again (as in `GATES.md`), eight seasons each on the phone, judged by somebody who didn't build it.
5. Stage F.

## Last tests (23 Dec 2026)
- 6.0 stages D and E, up to `17e3bba` and the masons after it: all rule tests; `tests/pledge.js` 30; fuzz 80 + LORD 160 lives, 1 error, then 160 more, 0 errors; 66 old saves twice, 1 error each time (see "Half done"); full phone suite on D (`2a5fe16`) passed after three fixes; `length` on 7 saves.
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
- `rn_back` (`reign.js`): one old save (`v1.8.2-9`) once ended in "stuck pending event". Six more tries were clean. Find out whether it's a loop or just a long queue.
- `region.js:234` (`realmSeason`): one error in about 200 random lives, the start of its message not kept. Run `LORD=1 fuzz` and keep the whole trace.
- D and E aren't ticked in `LIVING_REALM.md` yet. New tools and tests (`lists hearth pledge`, `listsim`, `pledgesim`, `campaigns`) aren't in `CLAUDE.md`'s list yet.
- Reviewer findings from Gate 1 still open: some lines repeat between reigns; a winning king can't dictate the peace; calling one lord's banners takes too many taps; small text slips.

## Tests still to run on 6.0
Phone suites since `17e3bba` (all of them), `frozen`, `crowncheck`, `LAND=lists` pacing, `scenesim`, Gate 2, and the whole of stage F's gate. Never tried: a real iPhone or Safari.
- (backup check)
