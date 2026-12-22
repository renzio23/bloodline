owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.2.0** on `main`. **v5.2.1 is built, tested and saved on `development`, waiting for Renzio's "push it".** Save schema 2.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**A. v5.2.1 is done** (all four jobs, `PROGRESS.md`). If he says "push it": release the commit called "v5.2.1: ready for release", not whatever 5.3 work sits on top of it (`94c4051`). Fill in HANDOFF, README line 3 and the roadmap artifact.
- Prices and income stay as they are until he has played.

**B. v5.3.0** (`PROGRESS.md`): clearer pay, risk and war screens are the foundation. The heart is people shaped by service: captains whose deaths leave a gap, successors with their own history, an early employer who returns, veterans who remember what was asked of them. Keep the early climb fast, overwhelming wins satisfying, and his control over who goes where. Surprise him. Fit in what 5.2 left: poor towns, the existing-buildings review, construction when owners change.

## Last tests (22 Dec 2026)
- Full gate on 5.2.1: 16 phone suites, 8 rule tests (`tests/promises.js` is new), `talecheck 3`, `fuzz 120` from both starts (480 lives) and 66 old saves: 0 errors. Two one-line squire counts changed during the gate; court, realm and `legendsim` rerun after them. `tests/upgrade.js` from the live 5.2.0: save kept, opens offline.
- Sims: `depthsim 6 160` and `worldsim 4 240` beside 5.2.0: nothing out of line. Not run: `sim 300`, crown, court and siege sims.
- Scene mix, 40 lives, about 1,560 years (5.2.0 to 5.2.1): loan requests 400 to 187, land requests 16 to 46. Loans were 57% of the new scenes, now 41%.
- `tests/length.js` can run in parts: `LENGTH_SAVES=a,b LENGTH_PORT=8781`.
- Not tried: a real iPhone or Safari.

## Half done
v5.3.0, on top of the 5.2.1 commit. **Built**: `service.js` (what a job costs, who hired you, a captain's death and who follows, the roll, veterans' memories and promises, old captains' posts, first employers and patron, horses from the stud), `wars.js` (a page, an aim and a stance for each war), `towns.js` (what a poor town asks for and remembers), masons who finish whoever holds the keep. Tests: `tests/service.js`, `tests/wars.js`, `tests/roster.js`, `tools/jobsim.js`. All 19 buildings checked: each does what it says. **Next**: pacing sim against 5.2.1, the gate, docs.
