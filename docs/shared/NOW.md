owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Version in progress: v5.1.1** (unreleased, on `development`). Live game: v5.1.0 on `main` (`793f209`). Save schema 2.

## Exact next task
**5.1.1 release candidate:** full gate (`sh tools/gate.sh talecheck`) plus decisions, land, lineage, ultimate, closeout, closeout-phone, treaty. Then give Renzio the playable review and **stop for permission**. Do not bump to 5.2.0. Do not release.

## Last tests (22 Dec 2026)
- Codex's last commit `37cdf07`: rule tests and phones treaty, bonds, ui, siege, court, realm, length (v1.1.0-2) all pass.
- This checkpoint: modcheck, decisions, land, lineage, ultimate, `node tests/closeout.js`, `node tests/closeout-phone.js` pass.
- Running next: fuzz 40 both ways, `saves saves`, held sim, then the gate. A real iPhone or Safari has not been tried.

## Half done
Nothing. All 5.1.1 checks in PROGRESS.md are ticked.
