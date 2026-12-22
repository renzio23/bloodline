owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.2.1** (`94c4051` on `main`; Renzio said "push 5.2.1", 22 Dec 2026; that covers 5.2.1 only). Save schema 2.

| Version | State | Release commit |
|---|---|---|
| **5.3.0** | ready, waiting for "push it" (second candidate; replaces `d7e4b17`) | `5577354` |
| **5.3.1** | ready, waiting for "push it" (contains 5.3.0) | see the row below this table |

5.3.1 candidate: the commit titled "v5.3.1: ready for release (candidate)". Its ID is written here by the next checkpoint.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Tonight (22-23 Dec, Renzio asleep, his orders)
Work through 5.3.0 fixes, 5.3.1, 5.4, 5.5, then 5.6 usability, in that order, each finished before the next. No release, `main` untouched, no questions: best reversible choice, noted. Each version gets a marked candidate commit. Prices and income stay. Full gate once per candidate.

## Exact next task
1. **If he says "push it" for a version**: release that commit exactly, then HANDOFF, README line 3, roadmap (tick its items) and its artifact.
2. **5.4.0** is being built: `council.js` (two councillors argue one real decision), `life.js` (ambitions and closing pages from this ruler's record), `accounts.js` (the Chronicle against the house book). Then the Hierarch, the King's favour, local law, family.
3. For 5.4, from `tools/echo.js`: the eight `court_*` cases, `besieged`, `bd_honour`, `bd_req`, `adv_peril`, `gloam_assault`, `fe_field`, `squire_offer` and `kp_order` read word for word the same every time. Give them voices, and let the court cases have consequences that come back.

## Last tests (22 Dec 2026)
- v5.3.0 candidate 2: full gate: 17 phone suites, 10 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; `tests/frozen.js` 7,628 taps, nothing froze. Words changed after it (poor towns, loans, the captains in the yard): all rule tests, roster, tales and dynasty phone tests, 80 more fuzz lives, 0 errors. `tests/upgrade.js` from the live 5.2.1 passed.
- Sims tonight: `crownsim 30`, `courtsim 20`, `battlesim`, `jobsim`, `oddsim`: nothing out of line after the refits. Climb over 120 lives: lord in season 27-28, as before.
- v5.3.1: full gate on the candidate: 18 phone suites, 11 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors; frozen 8,825 taps, nothing froze; `tests/upgrade.js` from 5.2.1 passed.
- Not tried: a real iPhone or Safari.

## Known and minor
- A hopeless job (strength under 0.8 of theirs) still shows "clears about" 15-25% too high. The chance beside it is right.

## Half done
Nothing in 5.3.1. 5.4.0 starts from it.
