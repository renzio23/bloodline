owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Version in progress: v5.2.0** (unreleased, on `development`). Live game: v5.1.1 on `main`. Save schema 2.

**Renzio, 22 Dec: full creative freedom for the Ultimate Update** (top of `DECISIONS.md`). No release without his "push it".

## Exact next task
**v5.2.0: all three parts are written and pass their rule tests. Now prove and polish them:**
1. Phone pictures of every new screen and scene (light work: `tests/estate.js`, still to write), `tests/length.js`.
2. Numbers: before and after for prices, ruling against granting, and whether lending can make endless money (`tools/coinsim.js`, still to write).
3. Saves, fuzz (both starts), the phone tests that touch grants, build, trade, home. Then the full gate for a release candidate.
4. Report to Renzio (spoiler-free): what was invented, numbers, what's untested. **No release without "push it".**

What's where: `estates.js` (forecast, remedies, prices by town, terms of a grant, the aid), `debts.js` (the book of debts, stones, matches, claimants, bought paper), `works.js` (great works, the hall's custom). Screens: treasury and build in `ui-sheets.js`, debts in `ui-realm.js`, grant terms in `ui-court.js`.

## Last tests (22 Dec 2026, on this checkpoint)
- `tests/coin.js` and `tests/works.js` pass (every scene and choice, 58 old lord saves). `fuzz 12` and `LORD=1 fuzz 12`: 0 errors.
- Not yet: phone tests, saves, long fuzz, sims, a real iPhone or Safari.

## Half done
Nothing. Docs still to update: HANDOFF, DESIGN, PORTING, roadmap.html.
