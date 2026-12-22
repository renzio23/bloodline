owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Version in progress: v5.1.1** (unreleased, on `development`). Live game: v5.1.0 on `main` (`793f209`). Save schema 2.

## Exact next task
**Finish the 5.1.1 checks still marked [~] in PROGRESS.md** (gifts and jewels, blades and Build on a phone, post switching, construction ledger, repairs with empty stores, captive routes), each with a small check in `tests/closeout.js`. Then the release-candidate gate and a playable review. Do not bump to 5.2.0. Do not release.

## Last tests (22 Dec 2026)
- On Codex's last commit `37cdf07`: modcheck, decisions, land, lineage, ultimate (66 old saves), phones treaty, bonds, ui, siege, court, and length (77 screens, v1.1.0-2) all pass.
- On this checkpoint: modcheck, the four rule tests and the new `node tests/closeout.js` pass.
- Not run yet on this version: fuzz, held sim, `saves saves`, full gate, a real iPhone or Safari.

## Half done
Nothing. New in this turn: siege forecasts after burning or raids, and people held or away can no longer be given land, gifts or blades.
