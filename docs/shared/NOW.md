owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.2.1** (`94c4051` on `main`; Renzio said "push 5.2.1", 22 Dec 2026; that covers 5.2.1 only). **v5.3.0** is built, tested and saved on `development`, waiting for Renzio's "push it" (the commit called "v5.3.0: ready for release"). Save schema 2.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Tonight (22-23 Dec, Renzio asleep, his orders)
Work through 5.3.0 fixes, 5.3.1, 5.4, 5.5, then 5.6 usability, in that order, each finished before the next. No release, `main` untouched, no questions: best reversible choice, noted. Each version gets a marked candidate commit. Prices and income stay. Full gate once per candidate.

## Exact next task
1. **If he says "push it" for 5.3.0**: release that commit, then HANDOFF, README line 3, roadmap (tick the 5.3.0 items) and its artifact.
2. **What's left of 5.3** (`PROGRESS.md`): fatigue and time on the job board, a reusable roster that shows its exceptions, reserves and flank leaders, expertise from recorded service. Offer it as 5.3.1, or go on to 5.4.0 (politics, households, story) if he prefers.
- Prices and income stay as they are until he has played.

## Last tests (22 Dec 2026)
- v5.3.0: full gate: 17 phone suites, 10 rule tests, `talecheck 3`, 480 fuzz lives, 66 old saves, 0 errors. Two small fixes after it (an old captain by the fire helps the heir; the market gift moves the people's favour): the three rule tests they touch, `tests/roster.js` and 68 more fuzz lives, 0 errors. `tests/upgrade.js` from the live 5.2.1 passed.
- Sims: `dynastysim 4 240`, `depthsim 5 160`, `jobsim`, `marchsim`: in line (one march band 16 points off on 46 fights; the six bigger sets agree). The job board's old win chance is still 10 to 20 points too gloomy in the middle: known, not changed.
- v5.2.1 (`94c4051`): full gate, 480 fuzz lives and 66 old saves with 0 errors, `tests/upgrade.js` from the live 5.2.0 passed.
- `tests/length.js` can run in parts: `LENGTH_SAVES=a,b LENGTH_PORT=8781`.
- Not tried: a real iPhone or Safari. Not run: `sim 300`, crown, court and siege sims.

## Half done
Nothing.
