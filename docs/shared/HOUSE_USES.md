# Who asks what about a great house (6.0, A2)

Until 5.7 every system asked one question, "does this house hold land outside your rule?" (`houseHoldings`, `houseStrength`). A coronation makes the honest answer "no" for almost every house, so a crowned king lost his neighbours: nobody to foster with, marry, lend to, trade with or warn. In 6.0 the question is split (`standing.js`):

| Question | Ask |
|---|---|
| Who commands and collects? | `hold[id].liege`; `BL.houseHoldings`, `BL.houseStrength` = land OUTSIDE your rule. **Never widen these**: a trial of that turned subjects into repeat war targets |
| Whose people are they? | `BL.houseKeeps`, `BL.houseMen`: its own land or, if the whole house knelt, the keeps that knelt with it. Never both, so no man is counted twice |
| How does it stand? | `BL.houseStand`: `free`, `sworn`, `scattered` (its lords kneel, nobody can speak for it), `gone` |
| May it be spoken to? | `BL.houseVoice` (free or sworn), `BL.voices(s)`, `BL.headAt` / `BL.headLord` / `BL.houseHead` |
| Where did this keep come from? | `lord.kneeled` (came in with its house), `lord.head` (this lord is that house's head), `hold.was` (history only) |

A lord who swore to you alone left his house: he isn't one of its `kneltKeeps`. A lord's opinion (`lord.op`) and his house's (`houses[h].op`) are separate things.

## Outside land only (unchanged)
War, raids, borders, targets, transfers of land, peace, and power that isn't yours:
- `realm.js` all: holdings, strength, yearly war rolls, targets, defenders, sieges, seat falls, borders. `declareWar` now refuses a house with no land of its own.
- `crown.js` 178, 194, 251, 274, 331-352: backers, crusade, kneel summons (they need a house still standing apart).
- `wars.js`, `kingeye.js`, `royal.js` (another king's realm), `council.js` (war and border advice), `siege.js` (border judging, false oaths), `rule.js`, `sources.js`, `shadows.js` (raids), `fealty.js` 165, `events.js` 535-566 (kneel offers), `lent.js` 37, 76, 106.
- `depth.js` hostile agendas, faction wars, "lent" outside levies, discord and incitement. `intrigue.js` sabotage, killings, sieges of the mind over a free house. `debts.js` seizing pledges and wars over debt. `dynasty.js` 364, 644, 680: levies from free kin, peace by marriage.
- `ops.js`: cells. A house that kneels opens them. `kept.js` 75-78: putting a ward on a free house's seat.
- `world.js` 122-137, 368, 417: who rides to war, risings, neighbours. `darkness.js` 284, 356; `north.js` 112.
- UI: war pages, Home war card, "Bend the knee", the map's colours.

## The house itself, free or sworn (changed in 6.0)
| Where | Was, for a king | Now |
|---|---|---|
| `debts.js` borrowers, matches, open loans | loans to houses worthless the season you were crowned | the debt stands; a pledge of a keep is dropped with a word why (it's yours to command); help in men means every lord of theirs answers for a year. The house and its own head aren't both listed |
| `depth.js` favours, trade, feasts, asks | "War closed the trade route" with no war | routes and favours go on; no "acclaim" from one already king |
| `dynasty.js` fosterage, matches, betrothal | wards sent home in silence; promises "died with the war between you" | they last; if the house really is gone the message says so |
| `intrigue.js` matches, envoys, spies, networks | no targets | targets, except discord, incitement and robbery |
| `world.js` marriages between houses, alliances | dissolved | kept; only free houses ride to war |
| `north.js` belief, the realm's fight; `darkness.js` allies in the field | a convinced realm forgot on coronation | belief stays; a believing knelt lord who wouldn't come for you still sends what his house would have |
| `lineage.js`, `home.js`, `works.js`, `charters.js`, `hierarch.js`, `accounts.js`, `kin.js`, `kept.js`, `legends.js` wards, `starfall.js`, `lore.js` numbers | empty | the house's people and keeps |
| Realm > Houses | "no lands" | Sworn to you / Scattered, their swords "yours to call", their living head |

## Marks on keeps
- Every keep taken by a coronation is now marked. The crown's own three (`kingsreach`, `brindle`, `hollin`) get `was`, not `kneeled`: they were the crown's, not a house's oath.
- `BL.markHead` marks the lord who is the family's own living head by name. Used whenever a whole house kneels, and on load.
- Old saves (`BL.mendStanding`): the crown's three are marked only if the map and that house's own history agree. 11 such keeps are known in the fixtures, 11 stay unknown. No person is ever created.

## Left for stage B, on purpose
- "Make House X kneel" at a fallen seat marks its head with `head` but not `kneeled`, so that house can never rise again. It counts as knelt everywhere; making it able to rise belongs with the hostility rules (B3), as does the 0.8 a season a knelt lord's opinion falls.

Evidence: `node tests/standing.js`; `node tools/crowncheck.js` (and `record` / `check` against another version with `ROOT=`).
