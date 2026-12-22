owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.2.1** (`94c4051` on `main`; Renzio said "push 5.2.1", 22 Dec 2026; that covers 5.2.1 only). Save schema 2.

| Version | State | Release commit |
|---|---|---|
| **5.3.0** | ready, waiting for "push it" (second candidate; replaces `d7e4b17`) | `5577354` |
| **5.3.1** | ready, waiting for "push it" (contains 5.3.0) | `4387c93` |
| **5.4.0** | ready, waiting for "push it" (contains both) | `d67efdd` |
| **5.5.0** | ready, waiting for "push it" (contains all three) | `c2ecca7` |
| **5.6.0** | ready, waiting for "push it" (contains all four) | `72a8d24` |

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Tonight (22-23 Dec, Renzio asleep, his orders)
Work through 5.3.0 fixes, 5.3.1, 5.4, 5.5, then 5.6 usability, in that order, each finished before the next. No release, `main` untouched, no questions: best reversible choice, noted. Each version gets a marked candidate commit. Prices and income stay. Full gate once per candidate.

## Exact next task
1. **If he says "push it" for a version**: release that commit exactly, then HANDOFF, README line 3, roadmap (tick its items) and its artifact.
2. Otherwise wait: every version up to 5.6.0 is ready. Next build is **5.7.0** (`PROGRESS.md`): two full critical playthroughs and whatever Renzio finds when he plays. Prices and income are still untouched, waiting for him.

## Last tests (22 Dec 2026)
- v5.6.0: full gate on the candidate: 21 phone suites, 28 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 8,475 taps, nothing froze; `tests/upgrade.js` from 5.2.1 passed. Seasons 6.6/4.6/8.3/4.2 ms against live 6.2/4.1/7.7/3.6. Climb, 50 lives each: reached lord 40 (live 41) at season 22-30 (live 27-38), dead 13 (live 10).
- v5.5.0: full gate on `01c4763`: 20 phone suites, 28 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 7,615 taps, nothing froze; one phone test (`darkness`) set up the old crown bar and was updated. After it, wording and one waiting rule changed: all rule tests, 240 fuzz lives, 66 saves, `talecheck` six times, tales/politics/legacy/ui/darkness phone tests, 0 errors. `tests/upgrade.js` from 5.2.1 passed. Seasons 6.5/4.4/8.0/3.3 ms against live 8.4/4.1/7.6/3.2. Sims: crown, court, dynasty, dark.
- v5.4.0: full gate on the candidate: 19 phone suites, 22 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 9,518 taps, nothing froze; `tests/upgrade.js` from 5.2.1 passed. Sims: `keyesim` (found the King's eye reading zero: fixed), `courtsim`, `crownsim`, `intriguesim`, climb over 10 lives (lord in season 25).
- v5.3.0 candidate 2: full gate: 17 phone suites, 10 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; `tests/frozen.js` 7,628 taps, nothing froze. Words changed after it (poor towns, loans, the captains in the yard): all rule tests, roster, tales and dynasty phone tests, 80 more fuzz lives, 0 errors. `tests/upgrade.js` from the live 5.2.1 passed.
- Sims tonight: `crownsim 30`, `courtsim 20`, `battlesim`, `jobsim`, `oddsim`: nothing out of line after the refits. Climb over 120 lives: lord in season 27-28, as before.
- v5.3.1: full gate on the candidate: 18 phone suites, 11 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 8,825 taps, nothing froze; `tests/upgrade.js` from 5.2.1 passed.
- Not tried: a real iPhone or Safari.

## Known and minor
- A hopeless job (strength under 0.8 of theirs) still shows "clears about" 15-25% too high. The chance beside it is right.

- Fixed only from 5.5.0 on, so still in live and in 5.3.0-5.4.0: "Summon the Unburied" can be offered when nobody can answer (does nothing; every other button works), and battles won against the Gloam earn no credit. Also a stray "a son,," and "0 of your men" in 5.4.0.

## Half done
Nothing.
