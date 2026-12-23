# 6.0 gates: what was played, by whom, and what they said

A gate asks one question after a coronation: is there something you want to do next season? A season is ACTIVE (I chose something because I wanted what would come of it), WAITING (nothing to start, something on its way), REST (chose to do nothing, and liked it) or EMPTY (pressed Next hoping). More than two EMPTY in any eight fails, and so do reigns that could be swapped.

## Gate 1 (stage C), 23 Dec 2026: PASS

**How.** Two independent reviewers (AI sessions that hadn't built any of it and weren't told what to expect) played five crowned heads for eight seasons each by tapping the real screens at 390x844, on a frozen copy of `05a0b71`. The saves are whole lives played by the automated player up to the crown, not by a person. Reviewer A read no source. Reviewer B looked at source twice during play (a button that looked dead, one war's record) and otherwise only after the verdicts. Nobody has played this on a real iPhone.

| Reign | Reviewer | ACTIVE | WAITING | REST | EMPTY | |
|---|---|---|---|---|---|---|
| Conqueror | A | 8 | 0 | 0 | 0 | pass |
| Feared | A | 8 | 0 | 0 | 0 | pass |
| Borrowed crown | A | 6 | 1 | 1 | 0 | pass, thinly |
| Beloved | B | 8 | 0 | 0 | 0 | pass |
| Peaceful | B | 8 | 0 | 0 | 0 | pass |

**What the numbers don't prove.** The conqueror died in a duel in season 4, so seasons 5 to 8 are his son's. The feared king began with two wars and eight keeps in trouble. The peaceful king had started wars in his youth. The borrowed crown is the real test of the old complaint, and "Your word" carries it almost alone: five seasons ended with five or six actions unused and 280,000 gold in the chest.

**How they differed.** Conqueror: a beaten king's sword, an old enemy made Warden, a child on the throne. Feared: nobody will talk to you, a fool hired to do it, a rebellion begun by a look at dinner. Borrowed: three promises with names on them, a ledger turned round to be read, sixty letters, no war. Beloved: a market in the rain, a gate left open and the fisherman who came through it, a garden given back. Peaceful: a town fed, an old king's list, an heir named, a clerk with nothing to write.

**What was wrong, and what happened to it**
- Mended since the frozen copy: the repeated rival, table, toast, supper and "Ours or lent" scenes; lies about the crown, sworn lords, seasons and who took which keep; king who lives at home; quarrels between sworn houses asked too often; one tap to send a lord to each trouble; wins at no health; fleeing passing without a word; allies' and turncoats' dead in the counts; factions that got what they wanted; a rebel's family married and the revolt going on; a kept wedding promise with no scene; no way to use the realm against one named enemy; great works hidden four taps deep.
- To stage D: unasked scenes piled at the turn of the season; the royal tourney (one paragraph, no champion, every action); giving away the first keep; repeated hunts.
- To stage E: the northern war's progress and the page that tells you about it; commitments and money for a quiet king; wars you're winning.

The second gate replays reigns after stage E on the finished game. The repairs above haven't been seen by an outside player yet.

## Gate 2 (after stage E), 23 Dec 2026: PASS, with a caveat about the judge

**How.** Five crowned heads, eight seasons each, tapped on the real screens at 390x844. The player was the session that took over after stage E. It built none of D or E, but it had read the roadmap, so it isn't a blind outside judge: treat the verdicts as an honest self-check. The first 36 seasons were on a frozen copy of `114875f`, before any repair; the conqueror's last and the peaceful queen's last three were on the mended game. The saves are automated lives up to the crown. Nobody has played it on a real iPhone.

| Reign | ACTIVE | EMPTY | What it was about |
|---|---|---|---|
| Conqueror | 8 | 0 | an old king's list and his dog; a final in the lists; two chairs mended by letter; dead in a duel, and a twelve-year-old with a road to build |
| Feared | 8 | 0 | a rival's heir and horses; dead, and a nine-year-old under a regent; a revolt for liberties; sixty winters of letters from the north |
| Borrowed crown | 8 | 0 | a ledger turned round; the king dead in the middle of his own council; "It was lent", and the daughter keeping it |
| Beloved | 8 | 0 | the Gloam at the doors and the promised houses coming, or not; a friend lost after sending the dead; candles in the accounts |
| Peaceful | 8 | 0 | two claims to one keep; dead, and a daughter who jousts better than anybody; the terms of a debt made again |

A strict judge might call three or four of these WAITING. None was a season of pressing Next and hoping. No two reigns could be swapped.

**What the numbers don't prove.** Two of the four deaths in duels were the test script's fault (it fought badly). Quiet reigns still pile up 150,000 to 340,000 gold: great works, the lists and "Your word" take some of it, and general prices were left alone on purpose.

**What was wrong, and mended** (`tests/gate2.js`, `tests/pledge.js`)
- An "Easy" fight was only easy if you spent your momentum, and nothing said so. Over 60 rows of crowned heroes against every threat, 85% shown was 96% won with techniques and 54% without. The page now gives both chances, and the fight says when there's momentum to spend.
- A passed-over child was quietly given the family's first keep. The keep is named now, and is never the seat or the first one.
- Two houses' lists in one season; lists held at a keep the Gloam was walking towards.
- A promise broken by a war or a grudge couldn't be asked about again even when that was over.
- "He said it to undefined"; one lord named and another one thanking you; "wished you dead" of somebody who'd only left; a day from your father's time told as if you'd been there; a town that "needs 60" and has 65; twenty lords' refusals in one paragraph; garbled sums in the report.
- Lines heard twice: the captains in the yard, the end of the lists, the melee, the anniversary, the sword on the lid, a Pillar's oath (at most once in two years now, and never blaming an heir in the first), and "I don't know you".

**One earlier decision changes the campaign** (`tools/campaigns.js all 3`, 48 wars, simulated): asked for help 5 seasons and 2 battles, asked nobody 11 and 7; an heir who signs 7 seasons, one who lets them off 24; went himself 3 of 3 won and 1 keep lost, stayed at home 1 of 3 and 10 lost; men 4 seasons, bread and ships 8. Three wars a side is a direction and not a measurement.

## F1, whole lives (23 Dec 2026)

**How.** Two lives from nobody, on the real screens at 390x844, by the session that took over after stage E (so again not a blind judge). Between the parts played, an auto-player carried them on. In the later played parts the player mostly took the first answer offered and led the fights; it wasn't trying to rule well.

| Life | Played by hand | Simulated |
|---|---|---|
| **Maud**, a knight, Sunvale | nobody to Lady of Dustford (year 7, through the family); the king's death, her own claim, the siege of Kingsreach, crowned without the Church (34-37); her Gloam; her death at 54 and her son Lucan's first two years, the Gloam broken in his name | 7-34 and to the winter before her death |
| **Ned**, an orphan, Duskmere | nobody to Lord of Mirewatch (year 7, he asked his lord); the first Gloam as a weak High Lord (20-23, 27); on one road he never dies and the winter tide breaks the realm (52-56), on the other he dies at 63 and Joan inherits, with no child of her own | 7-20, 23-27, 27-47 |
| **Adela**, third of her line, a long reign carried on from Gate 2 | another 12 seasons of a quiet reign (61-64) | none |

The two natural deaths were found by trying different dice for the same winter. Pressing "next" from there was real.

**What held up.** The same road never came twice: family land against asked-for land, a crown against a man who never wanted one, a Gloam broken against a Gloam lost. The past came to the funerals: a debt forgiven, a paper with six promises on it, the boots by the door. Hild's Well was still keeping Maud's day 41 years on. Leaving troubles alone cost something: Lucan went from "well liked" to "hated" in two years, Adela from "beloved" to "tolerated".

**What was wrong, and mended** (`tests/gate2.js`, `grants.js`, `cause.js`, `accounts.js`)
- "March north" went after the last keep lost, not the grey host. A king who'd been cast down went on signing as king. A Chronicle page said "undefined".
- Your own claim to an empty throne had no reason for war beside it. The first word of land didn't say how much a good word was worth.
- A daughter let go from the council came back to the gate "thinner and older" as an old enemy.
- A sellsword told a crowned queen that hers was "a child's company"; other small-company scenes could reach kings too.
- The page when a ruler dies was one grey block. It's who died, what passes on and who came. "Of old age" at 54 is a fever or a cough now.
- Names of one region said in another; "0 men and 5,000 levies"; the same words for four guards in a row, for souls just gone, and for people who come back.

**Left alone, on purpose.** A quiet, rich crown still piles up gold (Adela 627,000). Prices and incomes are out of bounds for 6.0. It's the first thing to look at after it.

## F3, a hostile read (23 Dec 2026): SELF-REVIEW, independent review still open

By the session that took over after stage E. It built none of D or E, but it mended a lot since, so this isn't an independent review. Renzio said "push it" knowing the review was the session's own. Astra's review is still wanted.

| The complaint | Tried against it | Verdict |
|---|---|---|
| A crown leaves you powerless | 5.7 and 6.0 rulers side by side: seasons with nothing in them 12% then, 1% now; unasked scenes 9.0 a year then, 6.2 now | holds |
| You must attack a neighbour to rise | twelve lives on each road alone; nine of 12 became lords with no fight over 150 men | holds |
| Wars start for no reason | a cause is written before every war, over every source (`tests/cause.js`) | holds |
| Kneeling wipes a house out | 62 coronations, 5-6 houses with a voice a generation later | holds |
| The Gloam is a number | **rejected at first:** a ruler who broke it quickly wasn't offered the crown, 4 crowned of 40 against 18 in 5.7 | mended, 20 of 40 |
| It breaks if you live oddly | **rejected at first:** a rival rode up to the gate of a lord with no home, and the scene crashed; the fuzz printed it but didn't count it | mended, tested |

**Weak spots left in.** Tournaments and the council talks are most of what a busy auto-player sees; a person can skip them. Rich quiet reigns pile up gold. `hh_supper`, `hh_table`, `witch_meet`, `hh_honour` and `adv_peril` could use more tellings. A ruler with no child has no brother or sister to follow them. No real iPhone or Safari was tried.

## F3, the independent review of 6.0 (23 Dec 2026)

By session `claude-4d48f03a`, which built none of 6.0 (a fresh session that started with this review). Against the frozen release `6de94db`.

**How.** The change from 5.7 read through: `standing`, `cause`, `region`, `traces`, `pledge`, `reign`, `hearth`, `lists`, `grants` and what they altered in the older files. Then tried by machine: every scene run about 27,000 times, as played and with things missing (no home, no spouse, no heir, few vassals); 32 whole lives searched for bad numbers, people twice and words that never got filled in; all 66 old saves loaded twice and compared; about 2,900 screens and pop-ups opened with the saved game compared before and after.

**The four questions** (top of `LIVING_REALM.md`): a crown gives something to do every season, land comes without a war, every war has its reason written down, houses that kneel stay. All four hold.

**Serious, all mended** (`tests/review6.js`; four of its five rules fail on 6.0.0)
- A lord whose home is lost could still be sent the scenes about the house itself, and three of them crashed. A quarrel between two sworn lords could open with one lord left.
- The price of a pact could leave a company with half a captain: a name, and no skill or loyalty.
- Work done at night on the road left a mark that nobody could ever tell of; the page said "NaN graves".
- A company whose post you'd left empty got a captain it never asked for each time the game was loaded.

**Smaller, mended:** "1 keeps of 1", "Bone archers II II", "Grey Marshal Marshal".

**Smaller, left alone**
- A lord named Rook of a place called Rook is "Lord Rook Rook".
- An old save's household companies of one kind are joined up on its first load, and that uses dice. Older than 6.0. A second load changes nothing.
- The first look at a few pages in saves from v1.1 to v1.3 fills in what those versions didn't have, with dice. Newer saves: looking changes nothing.
- Tournaments are the slow road to land (`BASELINE7.md`).
- A hopeless job still shows "clears about" too high.

**The weak spots F3 named.** The rich quiet reign is real: a median of 598,000 gold after 25 years of doing nothing. The two last fixes before release (`BL.northPart`, the lord with no home) are right, but the second was only half the fault: see above.
