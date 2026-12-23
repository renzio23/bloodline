# The consistency hunt (part of 7.0's quiet pass, before the release candidate)

Renzio, 23 Dec 2026, from five minutes as king on a save carried through several updates: five things are wrong, assume many more. Fix these, then hunt every bug of the same kinds over the whole game, in new lives **and** old saves. No release without his "push it".

## Found by him (confirm each cause first)
- [ ] 1. **Watch commander.** `BL.watchReplace` takes 100 gold for a random person and hides whether they're honest. A few named candidates: skill, background, what's known or rumoured of their honesty. Reopening mustn't reroll them for free.
- [ ] 2. **Embertide vanishes.** A beaten Starbearer joins the Pillars (`bonds.js` `joinLegend`) with random arms while `crown.blades.embertide.at` stays "starcrest"; only the legend page hard-codes it. He brings the real blade and every page agrees. Check every way he can join, leave or die.
- [ ] 3. **The Red Spear vanished after an offered seat.** In `legend_free` a refusal (about 1 in 5) is easy to miss and permanent. Make the outcome unmistakable and recorded. A legend who accepts mustn't retire the next season, or be said to have served "years" when he hasn't.
- [ ] 4. **Legends still the King's Crownguard after you're crowned.** `kw_kneel` comes 1 to 4 seasons late and `changeSeason` skips it if `kc.house` was never set. Settle it at the coronation, and once for old saves.
- [ ] 5. **The Red Spear carries a sword.** `newLegend` sets `l.spear`, `BL.armsOf` ignores it and hashes the name; `joinWall` puts the epithet in the name, so the weapon changes again. Store a legend's weapon once and carry it through every role: legend, free, Pillar, duel, battle champion, tournament, gift, death. It agrees with the epithet, the deed, the spear mark and how they fight: every named legend, every generated epithet.

## Hunt by kind
A. Stale world: after a crowning, abdication, succession, marriage, death, a house falling or a keep changing hands, every page, title, office, oath and scene agrees.
B. In transit: name, age, weapon, skill, traits, history and family survive every move between roles. A unique item is in exactly one place.
C. Nothing about a person depends on their displayed name: weapon, build, looks, talents, traits.
D. Nobody leaves without a reason you're told and can find later.
E. Anything that costs you shows what you're choosing, or says plainly it's a gamble.
F. No words claiming time, deeds, places or relationships the save contradicts.
G. No two pages with different facts about the same thing.
H. An offer's promised result happens.

## How
- [ ] An automatic check for A, B, C, D and G, every season over many long lives (kings and heirs too) and over all old saves.
- [ ] Then play as a sellsword, a lord, a king and a second-generation heir, reading every screen.
- Every real bug gets a test that fails before the fix. No test is weakened. Causes, not symptoms. No new systems, balance changes or removed features.
- Old saves: repair only what the save proves. Keep the weapon a person visibly has unless it contradicts who they are; never swap one the player gave.
- [ ] A report at the end: found, fixed, left alone and why.

## Log (what, cause, test)
