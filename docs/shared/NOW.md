owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Live game: v5.2.0** on `main` (Renzio said "push it", 22 Dec 2026; that covers 5.2.0 only). `development` matches it. Save schema 2.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**v5.2.0 is out. Start v5.3.0: war, service, command** (list in `PROGRESS.md`), unless Renzio asks for something else first.
1. Fix anything he reports from playing 5.2.0 before building.
2. Watch how rich rulers get: the 40-year gold numbers swing a lot (below). If he feels poor, look at prices first, not income.
3. Left over from 5.2: what a *poor* town asks for, and checking construction and repair when owners change.

What's where: `estates.js` (forecast, remedies, prices by town, terms of a grant, the aid, who asks for land), `debts.js` (the book of debts, stones, matches, claimants, bought paper), `works.js` (great works, the hall's custom). Screens: treasury and build in `ui-sheets.js`, debts in `ui-realm.js`, grant terms in `ui-court.js`.

## Last tests (22 Dec 2026)
- Full gate on this code: 16 phone suites pass (the Treasury was 15px too tall in one save; trimmed, then length and estate rerun clean), 7 rule tests, `talecheck 3`, `fuzz 120` from both starts (480 lives) and 66 old saves: 0 errors.
- Sims: `coinsim` (all four parts), `dynastysim 8 400`, `worldsim 8 400`. Not run: `sim 300`, crown, court and siege sims.
- Numbers (v5.1.1 to v5.2.0): seasons for a work to earn back its price: market 1.8 to 5.9, mine 0.2 to 5.7, customs 0.1 to 5.6, guilds about 0 to 6. Lending flat out: -2% to +1% of rents. Middle ruler's gold after 40 years: about 22,600 before, 9,000 and 23,000 in two sets of 20 lives.
- `tests/length.js` can run in parts: `LENGTH_SAVES=a,b LENGTH_PORT=8781`.
- Not tried: a real iPhone or Safari.

## Half done
Nothing.
