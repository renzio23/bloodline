owner: claude
state: active
turn: 2
since: 2026-12-22T13:23Z

# Now

**Version in progress: v5.1.1** (unreleased, on `development`). Live game: v5.1.0 on `main` (`793f209`). Save schema 2.

## Exact next task
**Check blade previews and Build directly on mobile, then finish the remaining 5.1.1 checks in PROGRESS.md.** The new treaty phone test is `node tests/treaty.js`. Do not bump to 5.2.0. Prepare playable review before release.

## Current checks
- White flag passed in decisions and treaty (360/375/390, accepted by touch at 360). Reproduced and fixed a previous war’s discount surviving fealty and relief lost at shared targets. Every war-ending route uses endWar. Campaign orders resolve against current ownership. There is no separate returning stage.
- Reproduced and fixed stale ransom and construction spending. Decisions covers dead spouse, lost house and rescue target invalidation. Land passed with local campaign examples (31 candidates, 5 settlements), lost and regained keep, fractional prosperity, walls.
- Build now folds completed and secondary projects. Length passed 77 screens on v1.1.0-2, realm passed both sizes, 66 saves played on with no errors (peace rules checkpoint). LORD fuzz, held sim and bonds phones pending.

- Decisions now covers stale champion after reload (previously charged 130 gold), champion death, refusal, same-name family records, high rank instruction, held and away orders, one-time First Pillar honour.

## Last tests (22 Dec 2026, on the v5.1.1 source as recovered)
- Pass: modcheck, decisions, land, lineage, ultimate (66 old saves), phone start-up at 375x667.
- **Fail: Build sheet** 1,366 px here, 1,343 in Codex's setup (fonts differ); limit 1,266.
- Shared workflow: `sh tools/relaytest.sh` passes (34 scenarios, offline). Live on GitHub: save and automatic backup work from Claude's cloud. Codex push confirmed at 338ead2. Not proven: a backup at a real usage limit.
- Not run on this version: full gate, fuzz, a real iPhone or Safari.

## Half done
Closeout in progress. White flag implemented.
