owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.2.0** on `main` (Renzio said "push it", 22 Dec 2026; that covers 5.2.0 only). `development` matches it. Save schema 2.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**Renzio, 22 Dec, on 5.2: "excellent". Two jobs, in order. No release without his "push it".**

**A. v5.2.1 on `development`** (small; tell him when it's ready, then go straight on to B):
1. [ ] `paper_bought`: re-bought paper "can't be sold". Mark it so that's true.
2. [ ] A kept pledged child: their house really never goes to war with the ruler who kept them while both live. The child becomes a person in the household with a future: service, marriage, divided loyalty, a claim.
3. [ ] Scene balance: `debt_ask` was about 60% of new scenes, `land_ask` 10 in 3,750 bot years. Loans rarer, land reachable, no nagging.
4. [ ] Every other 5.2 hint checked against the code. Found so far: `lord.held` ("won't plot", "no demands") was written in four files and read by nothing. Tests.
- Leave prices and income alone until he has played.

**B. v5.3.0** (`PROGRESS.md`): clearer pay, risk and war screens are the foundation. The heart is people shaped by service: captains whose deaths leave a gap, successors with their own history, an early employer who returns, veterans who remember what was asked of them. Keep the early climb fast, overwhelming wins satisfying, and his control over who goes where. Surprise him. Fit in what 5.2 left: poor towns, the existing-buildings review, construction when owners change.

## Last tests (22 Dec 2026)
- Full gate on this code: 16 phone suites pass (the Treasury was 15px too tall in one save; trimmed, then length and estate rerun clean), 7 rule tests, `talecheck 3`, `fuzz 120` from both starts (480 lives) and 66 old saves: 0 errors.
- Sims: `coinsim` (all four parts), `dynastysim 8 400`, `worldsim 8 400`. Not run: `sim 300`, crown, court and siege sims.
- Numbers (v5.1.1 to v5.2.0): seasons for a work to earn back its price: market 1.8 to 5.9, mine 0.2 to 5.7, customs 0.1 to 5.6, guilds about 0 to 6. Lending flat out: -2% to +1% of rents. Middle ruler's gold after 40 years: about 22,600 before, 9,000 and 23,000 in two sets of 20 lives.
- `tests/length.js` can run in parts: `LENGTH_SAVES=a,b LENGTH_PORT=8781`.
- Not tried: a real iPhone or Safari.

## Half done
Nothing.
