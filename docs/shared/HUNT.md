# The consistency hunt (part of 7.0's quiet pass, before the release candidate)

Renzio, 23 Dec 2026, from five minutes as king on a save carried through several updates: five things are wrong, assume many more. Fix these, then hunt every bug of the same kinds over the whole game, in new lives **and** old saves. No release without his "push it".

## Found by him (confirm each cause first)
- [x] 1. **Watch commander.** `BL.watchReplace` takes 100 gold for a random person and hides whether they're honest. A few named candidates: skill, background, what's known or rumoured of their honesty. Reopening mustn't reroll them for free.
- [x] 2. **Embertide vanishes.** A beaten Starbearer joins the Pillars (`bonds.js` `joinLegend`) with random arms while `crown.blades.embertide.at` stays "starcrest"; only the legend page hard-codes it. He brings the real blade and every page agrees. Check every way he can join, leave or die.
- [x] 3. **The Red Spear vanished after an offered seat.** In `legend_free` a refusal (about 1 in 5) is easy to miss and permanent. Make the outcome unmistakable and recorded. A legend who accepts mustn't retire the next season, or be said to have served "years" when he hasn't.
- [x] 4. **Legends still the King's Crownguard after you're crowned.** `kw_kneel` comes 1 to 4 seasons late and `changeSeason` skips it if `kc.house` was never set. Settle it at the coronation, and once for old saves.
- [x] 5. **The Red Spear carries a sword.** `newLegend` sets `l.spear`, `BL.armsOf` ignores it and hashes the name; `joinWall` puts the epithet in the name, so the weapon changes again. Store a legend's weapon once and carry it through every role: legend, free, Pillar, duel, battle champion, tournament, gift, death. It agrees with the epithet, the deed, the spear mark and how they fight: every named legend, every generated epithet.
  *(This was ticked too early. It was mended for a legend among your Pillars and not for one still waiting for a seat, or marked as gone. The independent review found it in a real save. Mended 24 Dec, below.)*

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
- [x] An automatic check for A, B, C, D and G, every season over many long lives (kings and heirs too) and over all old saves.
- [x] Then play as a sellsword, a lord, a king and a second-generation heir, reading every screen.
- Every real bug gets a test that fails before the fix. No test is weakened. Causes, not symptoms. No new systems, balance changes or removed features.
- Old saves: repair only what the save proves. Keep the weapon a person visibly has unless it contradicts who they are; never swap one the player gave.
- [ ] A report at the end: found, fixed, left alone and why.

## The checks (run them again after any change to people, names, blades or offices)
- `node tests/truth.js`: 42 checks, one per bug found. `ROOT=dir` runs it on another version; 40 of the 42 fail on the version before the hunt.
- `node tools/truthcheck.js [lives] [seasons]` (`LORD=1`, `FROM=n`, `SAVES=saves`): kinds A, B, C, D and G after every season. In the gate.
- `node tools/blindcheck.js [lives] [seasons]`: kind E, what a button took without saying so. `KEPT=1`: kind H, whether the numbers on a button happen.
- Kind F has no machine: every screen read as a sellsword, a lord, a king and a child heir.

## Found and mended (what, cause)
**People.** The weapon, build and height came from the name on the page, so a knighthood, an epithet or a new job changed them (`BL.nameKey`, `BL.carry`, `BL.legendKit` in `people.js`). A captain made councillor or Pillar lost years, sword rank, wounds. Lieutenants and veterans never aged. Two of your people could share a name. A rider from the lists could be hired twice. A champion of the lists joined with another weapon than the realm's page gave. A knighthood ended a marriage and wiped a yard record, both kept by name (`BL.sameFolk`). A size that scared the enemy was read from the name.
**Leaving.** Veterans, hired officers, agents and Pillars could go without a word. Everyone who goes is said and in the Chronicle (`BL.whoLeft`, `BL.legendsLeft`).
**Blades.** A blade went "home, whoever carried it is gone" when its captain had only changed jobs. Embertide was in two places.
**The crown and the realm.** White cloaks knelt a year late or never. Legends served houses with no hall. What you knew about a dead lord still worked on the next one. Whoever led against you could be a lord who had sworn to you, or died.
**Words the save contradicts.** The Book of the Dead made up lives for people you knew: your wife was "a hedge knight", a champion you cut down "died of a fever". Oswin the Barrow-King could be destroyed twice, once while he was your marshal. A five-year-old ruler was knighted for holding a line, knighted others and was credited with battles. "You ride them down" with no horses. "0 against 1,526" when only the dead fought. Pillars "rode" in the deep Hollow. A councillor of your own blood "was lost on a mission" and was home. A battle in the last season of a chapter was in two chapters. Castle descriptions named owners of year 1.
**Buttons.** About 70 hints added where a choice took something and didn't say so. 36 scenes took "210 gold" from a purse with 63 in it and gave you all of it: now paid in full or refused. The watch commander's candidates.

**Found later, reading every page of a king's, a high lord's and a sellsword's save.** A reigning Queen was "he" and "the King" in the envoy's, the demand's, the summons's and the rising's scenes, on the march page and in reports. The Pale Envoy "went home" and stayed at the council table, taught, and came to a funeral. Captains "fell at Run down the reavers". The covering picker gave two different numbers for the same thing. Two ranks in one season said the same sentence twice. A king was shown a card about whom he's sworn to. Hiring an agent past your limit was greyed out without a word.

**Found on the last read (a new sellsword and a second-generation queen, side by side):**
- Trouble left alone grew 8% a season for ever. One old save had more than a trillion rebels at one keep, and no army could win such a place back. A band stops at three times what the place could raise (twenty to thirty seasons of neglect, so an ordinary reign sees no change). Old saves are brought down to that; the forecast uses the same rule.
- A promise for the next tide, up to twenty years off, kept "Something's coming" on Home beside a page saying the north was quiet. Home says it when it's near. The North page always lists who has promised.
- The Church told a crowned queen whom it wouldn't crown.
- Two people with one first name on the council table couldn't be told apart.
- An heir could be shown her father's unread rank as her own ("Sword: A, from A to A"), and "a year ago" compared her with him.
- Pages were measured only in saves from before 3.3. Lives played on today's rules ran over on Home, Trade and a few keeps. Fixed, with nothing removed.
- Your wife's house was "your allies" on her page and only "Truce" in the list of houses. The list says "Your ally" now.
- A legend you killed in a duel was two great moments, a line apart. One now.
- A king's children, or his fifteen companies, were a bare heading on their own page, because the biggest card always folded first. What a page is about folds last now, shows what fits, and says how many more. The heir is always among them.
- The family page named the heir your law would choose, even when you'd named somebody else. It says both.

## Found by the independent review (24 Dec 2026), and mended
Each has a test that failed first. Renzio's ten numbers.
1. **People promised a place vanished in Spring.** `refreshCands` threw the whole waiting list away every year. Now only strangers go. Anybody who said yes, or was put forward, waits until they're seated, sent away (a button), or leave for a reason that's said and in the Chronicle. The other lists that turn over with the seasons (recruits, matches, adventurers, would-be captains, the watch) only ever hold strangers, or already say who went. `tests/waiting.js`
2. **One oath a season** is gone (Renzio's decision), from the rule, the buttons, the hints, the Codex and the tests. Whoever says yes and has a free seat is sworn in there and then. If something stops it, that scene says what. `tests/waiting.js`
3. **The Red Spear on the waiting list**: a legend who is waiting counts as alive and yours, with the weapon the name says; the Chronicle says he agreed.
4. **Water names over place names**: rivers and seas give way to every keep's name, at every zoom, on four widths. `tests/maplabels.js`
5. **Battle bars** share one scale whatever the names. `tests/battlebars.js`
6. **Long pages**: a page or pop-up over a screen and a half closes up its spacing first; nothing is hidden and no type shrinks. `tests/length.js`
7. **One name, one blade.** Nobody new gets a name somebody else has, and a second copy of a named blade is given a name of its own (never a gift of yours). What this did to people you know was wrong, and is gone: see the recheck, below. A Halloran's nickname and who's in the cells: `tests/names.js`
8. **Tournaments**: see `DECISIONS.md`. `tests/lists.js`
9. **Words**: every line the review named, and what 24 whole lives read by machine turned up besides: "1 new ghouls", "They've come: .", "Wounded (NaN season)", "The yard has The at 88%", sentences starting with a small letter. Lines that came back word for word (the melee, a knighting, the ribbon, the sand) take turns. `tests/wording.js`
10. **The family tree**: the edge is in shadow while there's more past it, and a button under it says who, or how many, and goes there. `tests/treeside.js`

**What the new checks turned up themselves**, over some 300 new lives: two people sharing a name on a life's first morning; doubles when a season stopped for a scene and went on from there; a Pillar's blade renamed because a stranger turned up with the same one (whoever had it first keeps it now); an officer waiting for a seat with two different blades; a new lieutenant with a dead legend's name; and a great house, dead to the last child, that went on with its old war and took a keep six seasons later; a house whose lord you'd beheaded, still holding walls, whose letters went on being signed by the dead lord (whoever's free of the family takes the seat, or a cousin does); a husband called "the lady of the house"; a Pillar who retired without the armour you'd given them; a lady who knelt to your host written down as a lord; a captain who fell, replaced by a new one with the very same name. In old saves: officers half as old as their own family says they are (only those a great house's page can prove), and somebody waiting for a seat who'd left your companies long ago. All in `tests/names.js`.

`truthcheck` looks for all of it now: people promised a place who vanish, shared names, one named blade in two hands, and the dead in cells, offices, keeps or marriages.

## Found by the recheck (24 Dec 2026), and mended
Each has a test that fails on `e76a74b`.
1. **People he knew were renamed.** The game guessed who was one person from name, house and age, and guessed wrong when somebody's job changed. Everybody has one number for life now (`uid`), handed on with every job; nothing is guessed, and nobody known is ever renamed. The same change found more of the kind: a very old rule that gave a Pillar his house's surname at load, a lord who lost his battles in the cells, Pillars and rivals who lost or gained a year in Spring, somebody found alive who was "Dead" when you sent for them, and a jailed councillor who stayed lord of a keep. `tests/roles.js`, `tests/names.js`
2. **One person in two places among the Pillars.** Every road there checks the number now, and an old save with somebody down twice gives the second seat back, says so, and keeps the higher record. `tests/roles.js`
3. **The map** works out where names go once and keeps them until something on it changes. `tests/mapspeed.js`
4. **A Pillar who comes back** has the weapon, rank, years and battles they left with. `tests/roles.js`
5. **Aldwin Caddoc** has one title everywhere, and a squire's sender is bound to you by name. `tests/names.js`
6. **Found by the wider run, same kinds:** a town's eldest, a smith, a merchant who hires you, an heir the crown names and a challenger could each come with a name you knew; a house's head in your cells, and one of a house in a keep you gave back, each counted as two people; a spymaster who left wasn't in the Chronicle; the Quiet Blade once had a morningstar. Then every place in the code that makes up a person's name was read, and the rest of them mended: the three men who step forward for captain, captains and knights for hire, a keep's first lord when he lives elsewhere now, claimants, and whoever stands in your court. `tests/names.js`, `tests/region.js`

`truthcheck` looks for all of it (R, P, U and T), and opens the save again every eighth season. On `e76a74b` it finds both faults (881990 with `LORD=1`: one Pillar twice; 882003 and 883004 with `LORD=1`: "the Younger").

## Left alone, and why
- Two people in an old save who have one name: they're both somebody, so they both keep it.
- Years a lieutenant didn't age in an old save: nothing says how many, unless they came from a great house whose page has the year they were born.
- Old Chronicle lines stay as they were written, right or wrong. Only their grammar is mended (a job's name where a place should be, "0 against 1,373").
- What a house thinks of you and what its lord does are two numbers on purpose; both are labelled.
- The Chronicle and the house book disagree where you chose to write a lie.
- Scenes with a surprise that costs little (under about 4 renown or half a percent of your gold) keep it.

## For Renzio to look at
- Councillors over 72 and officers over 64 now go home (one in four a year). They used to serve for ever, because they never aged.
- Brought in with it: a payment you can't afford is greyed out with the reason, where you used to pay what you had.
