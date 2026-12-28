# Decisions

One line each, newest at the bottom of its section. Older rulings: search `docs/DESIGN.md`. Changing one needs Renzio.

## Creative freedom (Renzio, 22 Dec 2026, for the whole Ultimate Update)
- 28 Dec 2026 (9.1.0, Renzio): nobody is sized to you, and your title never decides how rich you may be. Suspicion needs somebody who saw, or something to find. Nothing at night is compulsory, has an upkeep or punishes staying in.
- 28 Dec 2026 (9.1.0, Renzio): the name is the Warden of the Night, always in full. Three secrets, kept apart: that he exists, that he commands the dead, that he's you. Only a real thing leads to you, and the game says what it was.
- 28 Dec 2026 (9.1.0, Renzio): no warning, no death. `B.danger` is what the button says and what the rules allow; going down alone is a list of facts, and only somebody who wants you dead, where it said so, can kill you.
- 28 Dec 2026 (9.1.0, Renzio): a masked man never changes who owns a castle. Cheering isn't a deed of ownership.
- 28 Dec 2026 (9.1.0, Renzio): a sealed chest isn't counted, spent, taxed or robbed, and whoever sealed it can't have it back. An heir who doesn't know never hears of it.
- 28 Dec 2026 (9.1.0): a house gets ready on evidence that adds up, and by giving something else up; what it has bought and learned lasts between wars (gear nine years). No timer and no minimum year.
- 28 Dec 2026 (9.1.0): the lights are chosen once the season has turned, so everything on the map is still there when you look.
- 28 Dec 2026 (9.1.0): small fights at night aren't written in the Chronicle, only what they led to. Two a season for eighty years buried everything else, and made the save a sixth bigger.
- 28 Dec 2026 (9.1.0, Renzio): replaces 8.0.0's gold questions: nobody asks a rich lord where it came from. The only silver story left is about a mine with no miners in it; ones already under way end quietly.
- 27 Dec 2026 (8.3.0, Renzio): one answer each to who leads a region, who holds its capital, who a lord is sworn to and who commands in war (`whose.js`). Ask those, never work it out again. Loading an old save changes nobody's lord, title, agreement or war; anything new waits to be asked for.
- 27 Dec 2026 (8.3.0, Renzio): what holds a high lord up is read from what's really happened (`B.holdsUp`): four plain lines, never a meter, nothing to look after. One plan at a time; he's never brought down by himself, and there's always war. The same four hold you up.
- 27 Dec 2026 (8.3.0): a great house gives an heir's hand only to somebody they'd want (`B.heirOffered`), and never by luck. This replaces the one year in five of 7.10.
- 27 Dec 2026 (8.3.0): stories between houses run one or two at a time and knock at your door at most once in seven seasons. A house remembers what you did for it, and the next ruler starts from there.
- 27 Dec 2026 (8.3.0): nothing gold buys in What lasts has an upkeep or earns anything, and none of it is ever needed.
- 27 Dec 2026 (8.3.0): left out, because they didn't feel right yet: the dead man's signature, the haunted castle, and a dying house asking for one of your children.
- 27 Dec 2026 (8.2.1, Renzio): Pillars swear for life. Once sworn, a flaw, a quarrel or low opinion never makes one go; they may still die, be sent away by you, or be taken by the crown's own scene. Anybody who left before it (or wouldn't swear) can be won back. A zealot at 80 still keeps his 7.10.3 word.
- 27 Dec 2026 (8.2.1, Renzio): great beasts and the named dead change a battle: fear is of what came, not only how many; a beast breaks part of a line (`C.BEASTS`), less against a bigger host and hardly at all against the Gloam. The price is mana, everybody who lives having seen it, a year out for a hurt beast, and hosts that have heard of it coming ready. The odds shown count it.
- 27 Dec 2026 (8.2.0): the chances at each rank come in order, one at a time, at least two seasons apart, and are pushed in after three seasons if the door's always busy. A life that starts as a lord, and every old save, gets only the King's choice. Rewards stay small (3 to 6 renown, 20 to 200 gold), so the climb is the climb. A new region needs only parts in `openparts.js`; `tests/openings.js` goes through every combination by itself.
- 27 Dec 2026 (8.2.0): never a King's choice from a child on the throne or a King who's at war with you: it waits.
- 27 Dec 2026 (8.2.0): one life followed at a time (`s.want`); a friend is at most 15 points easier to ask, under the same ceiling as before; heads of great houses can be followed too, and rise as revenants, not as fallen legends.
- 27 Dec 2026 (8.2.0): a place people talk about takes the season's one evening, never an action.
- 27 Dec 2026 (8.2.0): the First lives in his own place in the save (`s.first`), not in the Hollow's lists, so no battle, trim or Gloam can reach him. In an older save the chosen servant stays in the lists and `B.firstKeep` brings him home. What he's good for stays small: he's company, not a strategy.
- 27 Dec 2026 (8.1.0, Renzio): a lesser lord doesn't swear to you while you aren't his high lord or king. Won over, he's a friend: he keeps his lord and pays him. Any new way to bring a lord round goes through `B.winOver`; ask `B.oathNow` before anything makes one swear. Conquest, claims by blood and houses that kneel are as they were, and lords who'd sworn before 8.1 stay sworn.
- 27 Dec 2026 (8.1.0): the lord who sits in a region's own seat (Highgate) can open it, because then you are the high lord there. He needs one more lord there with you. Without this the road to High Lord was twice as long. A High Lord named by the region who doesn't hold its seat gets no friends' oaths: that house keeps its lords.
- 27 Dec 2026 (8.1.0, Renzio): nobody appears on a great house's page already grown and ahead of your blood. Children are born at nought, and every change of place in a line is told. An old save is mended only where it proves the child was made up.
- 27 Dec 2026 (8.1.0, Renzio): one meter and one set of words for every bond (`C.BOND`), and it never promises what the muster or `swordCard` wouldn't do. Don't print a bare opinion number anywhere new: use `bwd`.
- 27 Dec 2026 (8.0.0, Renzio): the dead are always yours; the living are the ones you answer to. Never bring back loyalty, refusal or betrayal for anybody raised. Opinions and quarrels among the dead are character only.
- 27 Dec 2026 (8.0.0, Renzio): suspicion rises only when somebody living saw it or could really find out. If no living witness gets away, it doesn't rise. After the reveal the price is infamy, favour, opinions and wars (`B.openly`), never a new meter.
- 27 Dec 2026 (8.0.0, Renzio): the silver explains a rich lord's gold and must never add to it (within 5% over 25 years: `tools/goldsim.js`).
- 27 Dec 2026 (8.0.0): somebody who died and got up can't become mortal again: when the gift leaves them they're dust. Their one last battle is the end of them too.
- 27 Dec 2026 (7.12.1, Renzio): proud lords aren't stupid. Before anything starts a sworn lord's rising, ask `B.riseHope(s, id)`: he needs a quarter of the strength you have at hand (friends in arms and half of whoever's at war with you count for him; companies away, and a war you're losing, count against you). Without it he does something smarter (`B.smartMove`), and one in twenty rises all the same. The exceptions are your own acts, with the odds on the button: throwing him out by decree, marching on him.
- 27 Dec 2026 (7.12.1, Renzio): family by your marriage or your child's may bring up to half of your own men and sworn banners; other friends a third between them; everybody together never over half. This replaces the flat third of 7.11.0.
- 27 Dec 2026 (7.12.1, Renzio): bending the knee in a war is called a surrender, with what it costs, and a king is never offered it.
- 26 Dec 2026 (7.12.0, Renzio): wars start from quarrels between people too, one quarrel at a time, and always with a warning. Every war still has a cause said out loud (`C.WAR_WHY`), and a new spark must start one of the wars there already are, never a second kind. `B.warRoom` decides whether anybody may start one with you now: ask it before adding another. Size alone can bring a league on you since 7.12.0 (before, it never did), always with a letter first, and never more men than you could stand against.
- 26 Dec 2026 (7.11.0, Renzio): you can ask for swords. What comes without asking (in-laws, a child's match, a favour) stays as the least a house sends, never on top. Friends together are at most a third of your own men and banners (his limit was "never outnumber"; a third is what keeps wars as hard as they were). Nobody under 18 leads. A lesser lord sworn to somebody else can come, and his own lord may hold it against him.
- 26 Dec 2026 (7.11.0): anything drawn on a picture stands at a share of the picture, never at pixels measured once.
- 26 Dec 2026 (7.10.3, Renzio): a zealot at 80 or more stays for certain and keeps the secret; he stays devout and may ask one thing, which hurts badly to break; never a sudden betrayal. No two living legends carry the same weapon, none is plain, and a look stays with its weapon for life. A detail that's missing never closes a page, but a test must still notice.
- 26 Dec 2026 (7.10.2, Renzio): the lesser houses are listed by region on Realm → Houses, and there's only this one list: the map opens it. A row has one tag at most. Settled with the push: a rising comes before "kin" and "sworn", and a great house's branch in somebody else's small keep is listed (it's a keep he'd look for), its seat isn't.
- 26 Dec 2026 (Renzio, with the 7.10.1 push): the King always has blessed doors; the Envoy's own errands keep their old odds.
- 26 Dec 2026 (7.10.1, Renzio): the dead are the better killers, a shadow best and better with necromancy; the price is suspicion, blessed doors for eight years, and being looked at first when a house starts counting. If killing wins too many seats, the price goes up, never the odds against him. The Envoy's own errands stay as deadly as they were. Errands keep the odds they left with.
- 26 Dec 2026 (7.10.0, Renzio): a husband or wife from a great house is a real person in its line; the ways up are patience, persuasion, murder, and for a child in front only a guardianship or a promise for later. Nobody under 18 is a target or a match (matches could be 16 before). The seat comes with a choice and each lord answers for himself. Captains and Pillars still can't be castellans, and only a knight or dame can be given land (today's rules, kept).
- 26 Dec 2026 (Renzio, with the 7.9.2 push): ruins and adventures stay on the adventurers' page only. Land and castellan's posts, claims on a keep, and a lord's marriage go on the page of the person or place too (next update).
- 26 Dec 2026 (7.9.2, Renzio): everything you can do to win a lord is on one page, from his keep or his row; old places stay; no new ways and no changed odds. On the realm map the places you can tap are drawn over the paint, not in it: seats and your own keeps first, the rest as you come closer; yours, your lords' and your enemies' differ by pennant, rim and swords, not only by colour.
- 26 Dec 2026 (Renzio, with the 7.9.1 push): a beast an adventurer killed leaves a grave too; any of the smiths can restyle your best sword; a sovereign's failed roll is final.
- 26 Dec 2026 (7.9.1, Renzio): a season fills health up to what wounds allow, mana half; Rest always closes a wound. What you couldn't raise for want of rank, mana or dominion keeps a grave; what you chose, or a roll that failed, stands. The first smith and a Halloran make master plate too (this widens the line below); while it's a secret nobody hears it was him. Iron per weapon stays; only the gold differs.
- 26 Dec 2026 (Renzio, with the 7.9.0 push): the starfall greatsword keeps its slight edge; master plate needs a master smith; a disguised death knight may ride in a closed helm; raising a fallen lord can reach their family.
- 26 Dec 2026 (7.9.0, Renzio): your own steel is a sword you own; master-forged and better is kept, the rest isn't. Giving it away never weakens a starfall blade. Two swords is a way of fighting, at S rank, not a better one. Master plate is a small step. A look never adds strength.
- 26 Dec 2026 (7.9.0, Renzio): the living fight the living and the dead the dead, unless whoever's living knows, or the secret is out. While it's a secret nothing worn or carried in the dark says whose it is: no arms, colours, crown, or named sword.
- 26 Dec 2026 (Renzio, after 7.8.0): a king's chest keeps the first shirt and half a loaf; Varn, the lordling and the stolen-arms knight stay serious as they are; the vision scene's two answers should lead to different, about equally good, results; a weapon is drawn about the same size at every quality. The last two are for the next small update.
- 26 Dec 2026 (7.8.0): a page shows what matters now and what you can do; about 90 words, the Chronicle 120. Costs, risk of death and what can't be undone always show before the tap. Story scenes, letters and voices aren't cut.
- 26 Dec 2026 (7.8.0): each fight says what's at stake in it (`BL.FIGHTS`). Friendly ones cost a wound, some health and a little renown. Nobody dies for you or is taken who wasn't in the story. A new fight must be listed.
- 26 Dec 2026 (7.8.0): a page of its own is for what you'd be upset to miss, once, when it happens, several together, the worst first. Everything else is the news.
- 26 Dec 2026 (7.7.2): a legend's duel is to the yield and means it: lose it and you lose a little renown, a year's wait and some skin.
- 26 Dec 2026 (7.7.1): only a smith's best and starfall blades have names; a name adds no strength. The melee's last two is fought like the swords, tired and all, or left to play out. Nothing in the lists can cost you a person or a blade.
- 25 Dec 2026 (7.6.1): a formation changes where men stand in the picture and nothing else; an enemy nobody has scouted is always drawn as a plain line until the first round is fought.
- 25 Dec 2026: testing follows the risk of the change, SMALL, MEDIUM or LARGE (`AGENTS.md`, "Testing by risk"). The full gate is for LARGE only, once, on the final version. This replaces "never push without it".
- 25 Dec 2026 (7.7.0): battles are pieces on a map seen from straight above, the only view there is. A piece never says what an unscouted enemy means to do, not even when tapped. Crests, not faces.
- 25 Dec 2026 (7.7.0): the ruler Renzio plays is tall, by build (`C.TALL`). Only for show. A ruler in an old save is lifted once and never shrinks; a child already born keeps the height they had, even if they rule later.
- Claude and Astra both have explicit creative freedom, including beyond the roadmap: invent, expand and redesign individual mechanics wherever we believe he'd love it. "Surprise me."
- This replaces the older "brainstorm new content with him first" rule for the Ultimate Update.
- Ask him first only for: a change to the game's fundamental identity, removing something he loves, a major departure from his preferences, or any release.
- Afterwards tell him what was invented (spoiler-free), the numbers before and after, and what is untested.
- Balance: good rule should still make him rich. Prefer costs and ambitions that grow with a town over cutting income. Granting a rich keep is a real sacrifice, worth making for loyalty, levies, service or legacy.
- A promise on a button is a promise in the rules (Renzio, 22 Dec 2026). If the rule is smaller than the words, fix the rule or the words, and test it (`tests/promises.js`). A promise binds the one who made it, never the player's own choices.
- 22 Dec 2026 (5.3.0): a forecast is measured before it is shown, and its simulator stays in `tools/` with an exit code. Officers remember only what the record shows was asked of them. A war's aim is said by the player, never guessed, and stopping when you said you would is what earns loyalty.
- 22 Dec 2026 (5.3.0, overnight): a ruler has a door. Two scenes a season, then whoever can wait waits, three seasons at most; after three busy seasons it stays shut for one. A scene that costs you something if missed never waits. New scene ids that can wait go in `CAN_WAIT` (`engine.js`) or carry `wait:1`.
- 22 Dec 2026 (5.4.0): the new political and family scenes share one door (`BL.doorFree`, `BL.doorTake`): never two within three seasons. A new optional scene asks it first. Council arguments may come sooner.
- 22 Dec 2026 (5.4.0): a callback may only use something the save recorded when it happened. If it isn't recorded, start recording it; never guess it later.
- 22 Dec 2026 (5.4.0): loyal service has its own ladder (leave, shield, guardian). It ends beside the throne, and taking the crown from a child stays the player's choice.
- 22 Dec 2026 (5.4.0): a new module never takes the name of an existing `BL` function without calling it (`tools/modcheck.js` checks), and checks a new `s.` key isn't already used.
- 22 Dec 2026 (5.5.0): a crown given for saving the realm is lent: promises to real grievances, and a vote on the heir. A crown taken or inherited isn't.
- 22 Dec 2026 (5.5.0): before writing a scene for a situation, search for a rule that already handles it (exile was under the privy seal). A new scene goes in front of the old record, never beside it.
- 22 Dec 2026 (5.5.0): an action is offered only if the same check that runs it would let it through.
- 22 Dec 2026: a scene that comes round again says it another way (`BL.voice`) or remembers the last time. Measure with `tools/echo.js`.
- 23 Dec 2026 (6.0): lordship is recognition, not a battle. Any road needs something done, somebody who says so, and a keep nobody holds; the powers can do the deed, and people decide what it means.
- 23 Dec 2026 (6.0): nobody suspects without a witness, a trace or a finder. Work done unseen leaves something that can be found later, for eight seasons.
- 23 Dec 2026 (6.0): every war keeps its reason and what would end it. Quarrels heal.
- 23 Dec 2026 (6.0): a crowned head starts one thing a season with one person, free, and never has to. What comes of it comes back later and says so. No list to clear.
- 23 Dec 2026 (6.0): a scene you started can lead straight to the next with `X.then(s, "id:arg")` (`grants.js`).
- 23 Dec 2026 (7.0): a mark on a painted blade is there because the blade's record says so, and the record keeps that line for good. Paint never shows what a page doesn't say.
- 23 Dec 2026 (7.0): a longsword or axe forged from now on fights as what it is. Before, every forged blade counted as an arming sword without saying so; those already made keep it.
- 23 Dec 2026 (7.0): the game stops you for a decision, a death, a war on you, or something you asked for. Six scenes that asked nothing are news now (`news: 1`): told whole in the season report, and among its three lines when they matter. The year past is a link in spring, not a pop-up. Kept as pop-ups on purpose: the Arise card (Renzio asked for it), the first word of the Gloam and its turning, a named threat's arrival, the end of a chapter, the beats a life has once (origin, first charter, first court, taking over), and "where you left off" after hours away.
- 23 Dec 2026 (7.0): the Pale Envoy, sent back or lost, is gone: no chair, no lessons, nobody at a funeral. Shadows he taught keep working. Old saves are put right as they open.
- 23 Dec 2026 (7.0): while a Queen has the crown, everything said about the crown says Queen (`BL.crownWord`). Books of the past keep the word that was true then.
- 23 Dec 2026 (7.0): an invisible ring makes small pills 44 px to a finger. Don't grow the pill, and don't add a smaller one.
- 23 Dec 2026 (7.0): the board's odds on big outnumbered jobs looked wrong in three samples and right in three others. Left alone: measure twice on fresh lives before changing a number that's shown.
- A band nobody rides to stops at three times what the place could raise (at most 20,000 over it). It grew for ever, and a neglected keep could never be won back. Twenty to thirty seasons of neglect to get there, so no ordinary reign changes.
- On a busy Home (three things waiting or more) the chapter is one line; with four, it waits in the Chronicle and the room is a little lower. Nothing else moves.

## The experience
- A fast rise from a nobody of sixteen to a ruler whose household remembers where the crown came from. Lord by about year 8-10 for a good player: never pad the opening.
- All of these stay open: stay a captain, serve loyally, refuse the crown, take it by force, hide the pact, reveal it, lose it and found a mortal dynasty.
- Earned power wins cleanly. Pressure comes from what power costs (trust, mercy, promises), not from enemies scaled to the player.
- The model for a good choice is a defeated lord's fate: a few clear options, each tempting, each changing what can happen later.
- Quiet seasons are a reward. Optional stories can be declined.
- One unique pact. Seven living legends. Pillars, legends and rulers are mortal.
- Betrayal is rare and has a reason. An honourable lord refusing an unlawful order beats a random traitor.
- Male-preference succession with women able to inherit; the player's chosen heir and existing women rulers stand.

## Avoid
- Compulsory chores, extra mandatory currencies or offices, new loyalty meters, weapon wear, repeated illness, achievement checklists, growing the map for its own sake, forced rebellions, another early rank, a longer prologue, a rewrite or framework.

## Rules
- 5.0 A charter names its ruler, holding and signatory, and ends with tenure or the first succession.
- 5.0 Secrets are known only by real witnesses; a private memory needs a source; missing history stays unknown.
- 5.1 Royal legends are `BL.crownLegends`; `BL.kingsWall` also holds ordinary knights. Seven seats don't mean seven legends. They can be inspected, not recruited.
- 5.2 Works that multiply rents (market, mine, customs house, wool hall, merchants' and weavers' guilds) cost about six seasons of what they add in that town in an ordinary year. War, fire and strikes don't make them cheaper. Buildings already standing are untouched; poor keeps pay the old price.
- 5.2 A grant has terms, and they pass to the lord's heirs: custom (12% dues), sword (no dues, every man from opinion 25, better armed the richer the land), purse (a third of rents, half the men), blood (usual dues, and they stand by your heir first). One aid in gold per lord's life. Giving away a rich keep warms every captain and Pillar.
- 5.2 Lending is power, not income: flat fees under the bank's, one debt a borrower, four at a time, borrowers only when there's a real need. Lending flat out for 25 years makes 0-2% of rents (`tools/coinsim.js lend`). Keep it that way.
- 5.3.1 Declined: a fatigue meter (it would punish the core loop and slow the climb; a season is already the cost). Left and right flank leaders (interchangeable; the van and the reserve are the two posts that change a battle). Barracks mixes and caps (nobody would open the page twice). Supply and teaching as knacks (the marshal and the drillmaster do that).
- 5.3.1 The van and the reserve are small on purpose (2 to 5 points either way). Leaving both empty is never wrong.
- 5.2 Debts name their maker and borrower, and pass to both sides' heirs. A debtor thinks twice before war, unless the debt is big enough that war is cheaper.
- 5.2 Great works give no gold and no percentage. They bring a named person or a case about once a year, and you choose.
- 5.1.1 Gifts: ordinary +6, greedy or pragmatic +10, once a year, capped at 100. A smith's work is immediate.
- 5.1.1 A mentor (sword A or S) teaches one junior in the yard: 14 points a season instead of 8, up to A. Pairs form by themselves, weakest first; no extra screen or fee.
- 5.1.1 A grant shows a comparison and one seal, with a way back. Direct choices at a keep's fall stay; comparing is optional.
- 5.1.1 "Land income" is seasonal income less garrison pay and upkeep. Trade, ransoms and army pay are outside it, and the screen says so. Current conditions, not a promise.
- 5.1.1 A sworn lord pays 12% dues from 25 opinion. A new grant halves its levies at first, except for an established castellan.
- 5.1.1 Repairs: natural healing is 3 points a season. Masons: 55 gold per remaining season for all of it. Work party: up to 160 food for half, and up to +5 prosperity. One per site per season. Prices await playtesting.
- 5.1.1 An exchanged prisoner counts against the ransom, never below zero, with no change given, no favour earned.
- 5.1.1 A champion beaten in a yield trial still has a 15% chance of dying; a death trial is fatal. The odds shown are the odds rolled.
- 5.1.1 A release improves a hostile house's opinion by 10; it doesn't reset it to neutral.
- 5.1.1 White flag: after an exchange in wartime, four seasons to make peace at 75% of the price, both sides emptying their cells.

- A new exchange replaces the last white flag for that house. One four-season invitation per war at a time, no stacked discounts. Ending the war retires the flag even by fealty.
- Someone in an enemy cell or out on a mission can't be given land, gifts, jewels or a blade, or have one taken back, until they return.
- Gift previews show a range (+6 to +10) until you truly know the person's temper. A councillor always shows the range unless known to be greedy, so the page never hints at a secret.
- First Pillar is a once-per-person bond honour. Reappointment is always possible when present, but cannot farm loyalty. Existing incumbents count as honoured. Unknown old appointments are not invented.

## Fairness (5.7.0)
- One word for one chance: job board, duels and threats share `BL.oddsLabel`. Escorts show the fight's own odds too when they differ.
- Being short costs in proportion (wages and food), and this season's rents count toward this season's bills, meals first.
- A ruler under 16 never fights in person; a champion does. A deed is told as the ruler's who did it (`BL.ruledThen`).
- Advice on screen must open the thing it advises.

## Interface
- Six tabs stay: Home, Hero, Army, Court, Realm, Chronicle. No universal dashboard, no compulsory tutorial.
- Extend the current look. The later art pass unifies it; it isn't a redesign.
- 6.0 (turn 4): doing more than five things for the empty keep brings down the renown its giver needs, ten a time, to 130 at least. Two lives played by hand had nothing left to do for it but wait. The bot's climb didn't move (lord in season 24 to 27).
- 6.0 (turn 4): the crown after the Gloam is offered for battles won and for the share of the host you broke yourself (`BL.northPart`), so a short war earns it too. The share counts for that offer only, not for High Lord, renown or opinion.

- 23 Dec 2026 (7.0): **the family record** (`family.js`) keeps everyone born to, married into or taken into the ruling house, once, for good. Refer to them by that number (`.f` on the game's own people) and store the name as it was. An old save is filled in only from what it holds. What the player doesn't know never goes in it.
- 23 Dec 2026 (7.0, Renzio approved): a brother or sister takes the house when no child is left, by the same succession law, with only what's their own. **The secret goes down, never sideways:** they have it only if they know, and only if somebody they both come from made it. What the dead ruler made ends with the ruler; so does one the save can't trace. `BL.heir` still means children; ask `BL.nextInLine` who follows.

- 23 Dec 2026 (7.0): paintings on canvas are allowed (`paint.js`, `painter.js`, `art-*.js`), always with today's drawing underneath, a setting to turn them off, and no portraits in 7.0. Art files are fetched when first needed, so opening the game costs nothing more.
- 23 Dec 2026 (7.0): **the realm map is painted** from facts anyone could read on a keep's page (`facts.js`), over the same coordinates: no holding, border, road or journey moved. Names of waters and wild places live in `geo.js`. At Fit only your own shields, province seats and at most four signs show; the Houses lens shows every shield. What happened somewhere (great battles, keeps the Gloam took, towns burnt and rebuilt) is kept in `s.marks`, 40 at most, the least important fading first.
- 23 Dec 2026 (7.0): **a battle's film only tells what its record says** (`film.js`, from `BLF.film`): men left each round, orders, who gave ground, who broke, who went after them and with what. Nothing in the rules changed. Old records without a fact go without it. Watching, skipping or never looking leaves the same game. Lengths: a scuffle 4-8 s, a slaughter 8-15, a battle 12-20, a great one 20-30. The old drawn replay stays as Simple pictures.
- 23 Dec 2026 (7.0): battles fought by a lord you sent get no film: they're settled by one roll and keep no rounds, so a film would have to make them up.
- 23 Dec 2026 (7.0): **the room at the top of Home shows the purse and the keep, never the title** (`BLF.home`): a penniless king's hall looks poorer than a rich captain's quarters. The Hollow, a crypt and the pact are never in it. A death changes it for a year and then it's over. Nothing in it is a chore, and nothing in it gives a bonus.
- 23 Dec 2026 (7.0): **the chest holds one thing for each generation**, picked by rule from the family record (`keepsake.js`), stored as written, worth nothing. The player never chooses it.
- 23 Dec 2026 (7.0): **late wealth goes into what lasts** (`lasting.js`): new stone, fields won, graves, blades, one gift to a child, the first hall. Paid once, no upkeep, no way of making more, never asked for. Income wasn't cut. A quiet reign that uses it ends with about two years' income in the chest; one that doesn't still piles it up, and that's allowed.
- 23 Dec 2026 (7.0): the family tree runs the ruling line straight down the left, with the others branching right, at one size of text: it scrolls, and never shrinks to fit.
- 23 Dec 2026 (7.0): **a moment has the whole page once in each life**, then a strip. One tap goes on, never a timer, and it's remembered for each ruler, so an heir gets their own.
- 23 Dec 2026 (7.0): **who somebody is never comes from the name on the page** (`people.js`). Weapon, build, height and what's kept about them hang on the first name they had and move with them (`BL.carry`). New code that gives a person a new job calls it.
- 23 Dec 2026 (7.0): a scene's price is paid in full or the button is refused with the reason. Losses and taxes say what they'll really take.
- 23 Dec 2026 (7.0): councillors over 72 and officers over 64 go home, one in four a year, and say so (they'd never aged before). Renzio to look at.
- 24 Dec 2026 (7.0, Renzio): **as many oaths in a season as there are seats and gold for.** The seat, the gold, renown, bond and a lord's opinion still count. Whoever agrees and has a seat free is sworn in at once.
- 24 Dec 2026 (7.0): **tournaments stop at about a fifth of scenes, not a tenth.** Measured on equal lives they went from 26.5% to 19.5%, and from 4.9 screens each to 3.1. Every one left is a tournament somebody chose to go to, about one a year. Arriving and leaving are 13% by themselves, so a tenth would mean fewer tournaments, or one with nothing in it. No prize, chance or record changed.
- 24 Dec 2026 (7.0, Renzio; replaces "two people never share a name", with its Younger and Elder): **nobody he knows is ever renamed.** A clash is stopped when somebody new gets a name (`BL.unlike`, which every new person goes through). `BL.oneOfEach` only renames a stranger nobody has met, who never served, sat or was written about; in any doubt it does nothing. Two people he knows with one name keep it.
- 24 Dec 2026 (7.0, Renzio): **everybody has one lasting number, `uid`** (`people.js`). A new job passes it on (`BL.carry`, `BL.goes`, `BL.landed`, `BL.comesBack`), and it alone says two records are one person, never a name, house or age. Old saves get it only where the save proves it (`BL.proven`).
- 24 Dec 2026 (7.0): somebody who comes back to you waits at court, on the Pillars' list or for a chair, as themselves: same weapon, years, rank and battles. Those who never held either are among your veterans. They used to vanish "into the household".
- 24 Dec 2026 (7.0): the old king's son is a prince while his house has the crown, and Lord Aldwin Caddoc everywhere once it hasn't.

## Working together
- 22 Dec 2026: `development` is shared work, `main` is approved releases only, one active developer, ownership moves by handoff or by Renzio.
- 22 Dec 2026: the full brief, audit and reference screenshots stay in Renzio's private backup, never in this public repo.
- 23 Dec 2026: Renzio has two Claude accounts, both `claude`. The owner line now names one Claude session (`claude-` and eight characters taken from the session itself). Handoffs still go to a name; the first session to claim has it. A session that isn't the owner, or whose turn has passed, or whose copy is behind, can't save or back up. After a cut-off, his word moves the work and `rescue` brings back the last backup.

## 7.0.1 (24 Dec 2026)
- An empty throne waits a year before anybody asks for it and another before they march, so there's always a year with a name and a date in it. While Kingsreach is Renzio's nobody else is asked. Whoever held it once may press a claim when the war comes.
- Somebody whose birthday isn't known is a year older when Spring is over (`BL.ageNow`), everywhere. New code asks that, never `s.year - born`.

## 7.6 (25 Dec 2026)
- **A lord's brother, sister or child can sit on the council (Renzio, 25 Dec: "Bet go for it").** It mirrors a lord's child among the Pillars: +10 when they're seated, and the lord's opinion never falls under 30 while they serve. −15 to send them home, −30 to the cells (5 and 15 if they were caught stealing). A second chair for one family costs 5 with every proud or ambitious lord. No new meter.
- Who you can ask: a sworn lord at 40 or more (as for Pillars), a great house that isn't sworn at 20 or more. Never at war or in revolt. Houses that won't are listed with the reason, so nothing is hidden. The king's own family isn't asked while he reigns.
- They're real people: a great house's own family page, or `L.folk`, written once for each small lord sworn to you (worked out from the keep and the lord, no dice). One lasting number, so home and council are one person. Skill is in the same range as strangers at court.
- The heir of a great house can be asked, and goes home the day they inherit. A small lord's heir isn't on the list: the family says "younger son" because the elder is staying.
- A stranger's background "a sworn lord's younger brother" is "a knight's younger brother" now: real lords have real brothers. Old saves keep the old words.
- **The director's review of 7.6 (25 Dec): the design stands** (+10, never under 30, and the costs). A Pillar and a councillor of one family count as two places, with the same −5 and the same warning (`B.kinWarn`, `B.kinJealous`).
- Long lists: the few that matter first, the rest behind "N more"; anybody you've already chosen stays in view. What's true of every row is said once, above. A candidate is a row, and what you can do about them is on their page.
- Nothing on a page is under 12px, the map's and the council table's names included. The map keeps its own zoom buttons.
- No browser zoom (the director, Renzio's yes), which takes back v5's rule that a pinch must enlarge the page; `tests/forge.js` checks the opposite now. The game has no text size of its own, so anybody who needs it larger uses the phone's own magnifier.
- House Mire bears a gold dragon on black and green: a skull on a flag means the enemy's dead, so no coat made from now on has one.

## 7.5 (25 Dec 2026)
- Renzio chose painted realism for battles and took back "my side blue, theirs red" for clothes and flags: real house colours and arms everywhere, blue and red only for names, bars and the edge under each formation.
- **Every small house has arms (Renzio, 25 Dec 2026: "Yes u should").** All 24 are in `C.HOLDINGS[id].banner`; no two houses in the realm have the same, and no two small houses bear the same thing. `BL.houseArms(name)` and `BL.lordArms(lord)` find them by the name of the house, so older saves have them with nothing in the save changed. Their men wear and fly them, for you or against you: a host the record says a small lord led ("Lord Osric Bale's host") is that house's, not their liege's, and so are the walls of a keep whose lord is home. The keep's page shows the shield by the lord's name.
- **Every lord with a keep has arms (Renzio, 25 Dec: "New lords not having arms bugs me").** Whoever comes of no house with arms takes some of their own the day they get the keep (`B.raiseArms`, `field.js`), and older saves get theirs when opened. Made from the life's seed, never its dice; kept for life, through a new name, the cells and back; the heir has them after. One family name, one coat. A crown and a falling star are never given. Kin of yours fly yours, whatever it is today.
- Whoever has no keep (hired men, families without one) still has none, and wears plain clothes with your sash under your banner.
- A company's own standard has no recorded design, so it's your banner with a gold edge and a gilded finial.
- **One counter, one letter (the director, 25 Dec 2026).** An id in `B.everyone` starts with a letter that belongs to one counter only, so two people can never share it by chance. A new kind of person gets a new letter.
- What a battle's picture needs is written as it's fought (`there`, `arts`, `coats` in the record). An old battle shows less; nothing is guessed. `coats` keeps your banner as it was that day.
- 28 Dec 2026 (9.0.0, builder's choices, all his to change): a dying house asks for a child only when it's a lesser house (a great house always finds a cousin). Kings' weaknesses belong to kings who aren't you. A family's old preparations each work for one coming of the Gloam. The Gloam's size comes from the realm as the maps have it, never from you. A house that's READY for your dead stays rare, so the trained companies (K10) are too. Old saves keep their dates and their number of knights.
- 28 Dec 2026 (9.0.0): the opened book is read three entries a page, and each is written twice: what everybody thought, then what happened. Nothing on it is ever made up.
- 28 Dec 2026 (9.0.0, Renzio): no screens like a page from a book. Every word counts, buttons too: a page about 90, a new scene or its result 120 at most (aim for 100), and 150 for letting them see, speaking to the army and opening the book. Keep the best line and every cost, risk and warning. Never split a scene into more taps to fit, never shrink the text. Older scenes stay as they are.
- 28 Dec 2026 (9.0.0, builder's): a crown offered can be refused for good, and nobody asks again. Friends can be told the secret like anybody else. Once your dead are known, the Church calls a crusade only when it really hates you (below -45).
