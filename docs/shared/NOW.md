owner: codex
state: handed-off
turn: 0
since: 2026-12-22T11:52Z

# Now

**Version in progress: v5.1.1** (unreleased, on `development`). Live game: v5.1.0 on `main` (`793f209`). Save schema 2.

## First: Codex's handoff test (once, about 5 minutes, then delete this section)
1. Start from the latest `development`, not an older workspace. `sh tools/relay.sh status` should say `owner: codex · state: handed-off` and "you are on the latest checkpoint".
2. `sh tools/relay.sh claim codex`, then `sh tools/relaytest.sh`.
3. Delete this section, then `sh tools/relay.sh save codex "relay: Codex handoff test"`.
4. Tell Renzio the commit ID, or the exact error. If it couldn't push, follow "If you can't push" in `AGENTS.md`.

## Exact next task
**Prove "peace under a white flag", then fix what the tests find.** Written, never tested. Start with a failing case in `tests/decisions.js`, before any new feature.

Set up: two wars at once, one real exchange (`BL.takeCaptive`, `BL.addPrisoner`, `BL.exchangeCaptive`), a second relative held, and an unrelated relief campaign. Save and reload. Then check:
- [ ] A stale, unaffordable or expired acceptance changes nothing (gold, prisoners, campaigns identical).
- [ ] A valid one spends once, frees only that house's people and yours, and keeps the unrelated relief force marching.
- [ ] Works at turn +3, gone at +4. Survives reload. Wrong `cid` refused. A trial starting between quote and acceptance blocks it.
- [ ] An exchange outside war creates no offer. Three-year truce. No extra ransom, mercy favour or second payment.
- [ ] Price at the floor, an active siege, and empty cells on both sides. "0 more freed" needs better words.
- [ ] **Likely bug (read, not run):** `BL.swearFealty` ends a war without deleting `W.whiteFlag`, so an old flag could count in a new war within four seasons. Check every war-ending route: fealty, a house destroyed, royal peace. The flag doesn't record which war it belongs to.
- [ ] `peaceDone` now drops only relief aimed at the ended war's targets: check a shared target, a second house's threat, a returning army, a keep that changed hands.
- [ ] `peaceWeds` / `peaceHostages`: ages 15 and 16, held, promised, wards, missing records. Eligibility must be certain before the war ends, so a refused match can't end it. Compare `dynasty.js` `kidMatches`, `peaceMarry`, `wedKid`.
- [ ] A second exchange replaces the first offer: decide whether that's right and note it in `DECISIONS.md`.
- [ ] Peace sheet by real taps at 360 px: long families fold, long names wrap, both sides' prisoners and the actual keep are named.

Where: `ops.js` (`exchangeCaptive`, end of `BL.exchangeOffers` block), `realm.js` (`peaceDone`, `whitePeace`, `peaceTerm`), `ui-sheets.js` (`sheetPeace`), `trials.js` (copy).

## After that
1. Build sheet too long: `LENGTH_SAVES=v1.1.0-2 node tests/length.js`. Keep the source project first, the current work, prices and net output on top; fold long explanations and secondary projects. Don't raise the budget or shrink targets.
2. The v5.1.1 closeout checks in `PROGRESS.md`.
3. A playable review for Renzio. Don't bump to 5.2.0.

## Last tests (22 Dec 2026, on the v5.1.1 source as recovered)
- Pass: modcheck, decisions, land, lineage, ultimate (66 old saves), phone start-up at 375x667.
- **Fail: Build sheet** 1,366 px here, 1,343 in Codex's setup (fonts differ); limit 1,266.
- Shared workflow: `sh tools/relaytest.sh` passes (34 scenarios, offline). Live on GitHub: save and automatic backup work from Claude's cloud. Not proven: a push from Codex's cloud, and a backup at a real usage limit.
- Not run on this version: full gate, fuzz, a real iPhone or Safari.

## Half done
Nothing beyond the white flag.
