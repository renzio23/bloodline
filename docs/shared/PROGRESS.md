# Progress

`[x]` done and tested · `[~]` built, checks still open · `[ ]` not started. Edit lines, don't rewrite. Version labels are milestones, not promises. The queue below is Codex's plan; older material inside a later milestone may already have a first version, so check before building it twice.

## Released
- [x] **5.0.0**: honest actions and battle counts, minor rulers and inheritance fixed, portable saves, the Home seal, oaths that outlive their maker, winter petitions, regents who teach, royal service, northern aid, War and recruiting controls, searchable history, first phone redesign.
- [x] **5.1.0**: seasonal woodcuts and heraldry, atlas lenses, Chronicle filters, grants by a child ruler, apprenticeships, a captain's company record surviving a land grant, disputed successions, postwar audience, hall endowments, the Wolfgap follow-up, inherited claims, royal guard roster.

## 5.1.1 (in progress)
| | Built | Still to check |
|---|---|---|
| [~] | Gift and jewel previews (`arms.js` `kitWarmth`, `intrigue.js` `jewelEffect`) | no hidden flaw leaks; caps at 100 |
| [~] | Blade swap preview (`ui-home.js` `bladeTrade`) | both Carry paths; never equips |
| [~] | Pillar mentoring (`guards.js` `pillarLessons`, `drillPillars`) | high ranks, old saves |
| [~] | Post changes and release cost (`ui-court.js` `postChange`, `releaseCost`) | away, held, on a mission, sole family guard, First Pillar leaving; farming by switching back and forth |
| [~] | Grant and settlement comparison (`lineage.js` `landTerms`, `landYield`; `estateSeal`, `estateTable`) | sibling grants, captain or castellan lost meanwhile, orders in flight; reading must not change state |
| [~] | Construction ledger (`worksYield`, `worksLedger`) | folded, remeasure v1.1.0-2; full plots, walls, seat and non-seat |
| [~] | War damage repairs (`repairOffers`, `restoreSite`) | fractional prosperity, keep lost and regained, empty stores, prices |
| [~] | Siege supply (`realm.js` `campSupply`, `siege.js` `siegeOutlook`) | agrees with source burning; unknown stays an estimate |
| [~] | Kept surrender terms no longer cost infamy (`siege.js`, `promiseText`) | kept +2 renown, broken +8 infamy and -5 sworn opinion; labels match at caps |
| [~] | Prisoner exchange and captive routes (`ops.js`, `captiveRoutes`) | rescue under way when freed, dead spouse, captor without a keep, no double spending |
| [~] | Trial odds and stakes (`trials.js` `trialChance`, `world.js` `recordHeadFate`) | refusal, hired champions, First Pillar's death, stale choice after reload, same-named heads |
| [x] | Peace under a white flag (`realm.js` `whitePeace`) | decisions + treaty passed; see NOW.md |

Then: launch and storage check, no stale cache, art at 360, 375 and 390 px, release notes, stop for permission.

## Queue
**5.2.0 Land, investment, rulership** (`crown.js` `prosper.js` `sources.js` `lineage.js` `household.js`)
- [ ] Construction, repair and inheritance hold up when owners, home or provinces change.
- [ ] Food and gold shortfalls link straight to a remedy. Next season under current orders, plus a plausible bad one, with assumptions stated. Estate returns kept apart from wages, trade, garrisons, debt.
- [ ] Halls with more identity; royal commissions that change opportunities. Wealth as leverage: loans, land, rebuilding, sponsorship, dowries, aid, backing a claimant. No infinite income.
- [ ] Before any new building, test the existing 19 and improve a matching one first. Candidates: infirmary, baths or wells, siege workshop, watchtowers, protected stores, officer training in barracks, fine mounts from studs, ravenry, prison tower, hidden passages, sanctuary, temple or royal court, tournament ground, merchant exchange, great forge, mausoleum, observatory. Each must add a decision, not a percentage. Seat rooms (chambers, gardens, treasury, knights' hall, throne room, crypts) share the seat view and slots.

**5.3.0 War, service, command** (`army.js` `realm.js` `siege.js` `guards.js` `grudges.js` `duel.js`)
- [ ] Net pay, time, fatigue and risk at contract choice. Reuse a roster with visible exceptions, never silent swaps. An early employer returns later.
- [ ] Captain succession, reserves, flank leaders, standards, spoils, return dates; several wars with their aims in one view. Hold, escalate and withdraw kept distinct.
- [ ] Expertise from recorded service (siege, cavalry, mountain, discipline, supply, raiding, teaching). Earned retirement; a pupil's later service visible.
- [ ] Barracks: local mixes, garrison priority, casualty replacement, limits, only where needed. Keep manual assault, long sieges, surrender to overwhelming strength.

**5.4.0 Politics, households, story** (`kingeye.js` `world.js` `lore.js` `dynasty.js` `charters.js` `intrigue.js` `trials.js` `lineage.js`)
- [ ] The King's attention, public grounds, allies, next legal date and consequence shown apart. Just, weak, grasping, cruel and mad kings answer differently. A path of royal favour as good as rebellion.
- [ ] Rival appointments, suspicious expenses, regents who disagree, spouses with money and kin, siblings and cousins with claims, children raised at real courts, ceremonies that open opportunities.
- [ ] Two accounts of one event: public Chronicle and private family record, with who knew. Test secrecy, lost witnesses, exile.
- [ ] Small callbacks from real history: a ward who knows a keep's paths, a mentor using a childhood name, a song from a true deed, a veteran returning a banner's ribbon. Family tree across cadet branches. Scars with a cause. Quiet reigns with achievements.

**5.5.0 The North, the supernatural, legacy** (`darkness.js` `charters.js` `shadows.js` `deadbook.js` `unburied.js` `starfall.js` `forge.js` `heir.js`)
- [ ] Belief, evidence, convoys, damaged passes, aid and exhaustion shape the next tide. Surviving without magic, and refusing the crown, stay interesting.
- [ ] A council after the tide; rights after exile and restoration; places found through rumour; the named dead guarding descendants, and living kin who object.
- [ ] Human, secret and supernatural options start from the person or place, with cost, time, visibility.
- [ ] A blade's maker, bearers, theft, recovery, disputed inheritance, last resting place. No second pact.

**5.6.0 Art and interaction** (see `VISUAL_SPEC.md`)
- [ ] Every screen revisited with a real task. First: Shadows, late Night, Houses, Garrisons, North, long pickers.
- [ ] Lore route at a rank lock, reasons when repeated training stops, search by person or place, Chronicle filters, optional recap, clear save and export status.

**5.7.0 Integration**
- [ ] Two full critical playthroughs with matched policies, pace and recovery protected, full gate with fixtures, honest release report.

## Ideas on the shelf (not approved, not scheduled)
Mounts as companions, naval travel, map replay of history, a full exile campaign, deeper building tiers, special commissions, starfall armour or crowns, holdings beyond 48.
