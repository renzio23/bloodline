# Bloodline: game design (draft v11, 15 Dec 2026)

Text-only medieval dynasty RPG with a realm map. Start as a nobody who stumbles on forbidden power, master the sword and the hidden arts, raise an army of the dead in secret, take the throne, rule it in detail (or hand the work to a council you trust), and pass all of it down to your children, while something old wakes in the dark. One long campaign that spans generations.

Inspirations: AI Dungeon (the "anything goes" feel), BitLife (text life sim, carry on as your child), Solo Leveling (status windows, ranks, a hidden power, an army of the dead kept out of sight until summoned, a son who inherits it), Game of Thrones / Crusader Kings (houses, bannermen, army sizes in the tens of thousands, small council, sworn royal guards who are also friends, wards and hostages, tourneys, marriages, betrayal, succession, a threat beyond the realm's politics), Batman (a second identity by night), Shadow of Mordor (rivals who remember you), real military history (formations and strategies from famous battles), BazBattles-style battle explainers (unit blocks on a terrain map; our own art). All names and terms are original: no "Arise", "Shadow Monarch", "shadow extraction", "Gates", "White Book", "Hand of the King", "Master of Whispers", "White Walkers", "Iron Bank", "Kingsguard" or other borrowed terms. Exception: war books use real historical names.

**v11 changes (15 Dec):** the Mind and Fire go to S, Domination is earned, puppets can be released, household knights are your own people (see the end of this file). **v10 changes:** two tracks a season (v0.2.6), v0.2b and v0.3a built, v0.3 split into a and b, Night March and Wraith Host built, the Lich's door moved to v0.4. **v9 changes:** raising rule (replaces the soulless rule), the Last Wall (the Kingsguard's in-game name), real war-book names, Thalmere and its houses, captains as characters, the night identity, Cover your tracks, v0.2 split into v0.2a and v0.2b. `docs/HANDOFF.md` has build details and is newer where they differ.

## v5.0.0 decisions

A charter belongs to a named ruler, holding and signatory. Its life is bounded by tenure and the first succession. Winter relief is optional. Gold, grain and men are existing resources. The personal record is distinct from crown attention. The player chooses the heir. Open NPC successions use known lines, with designated heirs protected.

Keep one labour budget per barracks and one shared household cap. Reuse the decision preview for execution, recalculating against actual funds. A hall expands one site and survives changes of ownership. A royal road pays only for stages actually completed. A pupil inherits an object only from a recorded lesson and loss. Drawing and inspecting steel must never roll dice.

## Decisions so far (Renzio)
- **Text first.** No character art or character animation. UI polish (sounds, haptics, coloured text, typed-out reveals) is fine. **Code-drawn visuals** (realm map, battle diagrams, later animated battle replays) are fine; no outside art tools.
- **Backbone first, big visuals later:** terrain from v0.1, realm map and still battle diagrams in v0.2a (done), animated battle replays only after Renzio approves v1.0.
- **Lots of control, with delegation.** Deep control over ruling, war and court; most of it can be handed to council members, who ask for approval unless told they don't need to.
- **One long campaign save** that carries on through your children, not short roguelite runs.
- **Tone: mix.** A power climb early on (status windows, ranks, loot). Politics gets heavier and harsher once you hold land.
- **Writing: grounded and serious, not jokey.** Still kept short for a phone screen.
- **No AI/API.** All text is written ahead of time or built from templates.
- **Working name: Bloodline.**
- **Background: you pick it, with a Random button.** Female rulers and heirs: yes. No Ironman mode for now. Death titles: yes.
- **Two tracks a season (v0.2.6):** one action for you and one for your company, then Next season. Leading the company yourself takes both; captains can take contracts and trouble alone.
- **The Last Wall** (in-game name for the Kingsguard; members are Wallsworn, the leader is the Keeper of the Wall): the realm's finest warriors, sworn for life, who can become **true friends**. A friend who learns your secret keeps it and protects you anyway.
- **Game of Thrones-style bannermen and army scale**; you can **send lords on campaign** with a co-commander (a captain or a Wallsworn).
- **Small council** with jobs and approval levels, including a **secret magic advisor** under a cover post (built v0.3a).
- **Adventurers:** hireable companies for lairs, ruins and expeditions (v0.3b).
- **Magic is secret.** Rare, feared, hunted by the Church. **No magic schools:** power comes from an **origin** in an opening event in your first year; more arts are found, not studied. **Mind reading: yes** (v0.3b).
- **The Hollow:** your dead rest in a hidden realm and are summoned out of it. You choose who is summoned (presets, counts, beasts); bigger dead cost more mana.
- **Raising rule:** anyone with a soul can be raised, whoever killed them, people and monsters alike. Soulless things can't: your own destroyed dead, creatures of the Hollow and of the darkness (so the darkness can't be farmed). The Hollow's capacity is what stops snowballing.
- **Legendary creatures:** fossils of ancient beasts and living monsters you can kill and raise.
- **Two kinds of enemy:** the politics of the living, and the darkness.
- **Clear roles:** the human army fights human wars; the dead fight the darkness and do secret work, until you reveal yourself.
- **The night identity:** a masked second life that rides with the dead (see its section).
- **Missions:** guards, council and other subjects can be sent as spies, infiltrators, assassins, envoys, bodyguards and more (v0.3b).
- **War books and tactics** from real history, with real names. A smaller, better-led army can beat a bigger one. **Terrain matters.**
- **All 16 extra control features:** laws and edicts, building up holdings, holding court and judging, trade and loans, named companies and gear, supply lines, garrisons and castellans, standing orders, wards and hostages, arranging marriages, feasts/tourneys/hunts, granting titles and land, delegation, a standing spy network, a favours and secrets ledger, house sigil and words.
- **Starfall iron** legendary blades and **House Halloran of Starcrest** (see Heirlooms).
- **The Lich's door** (S necromancy) waits for v0.4, where its price (no more children) bites. **The undying gift (v1.5.3, Renzio):** only one undying at a time. A Lich who steps down waits in the crypt, never ages out, and teaches the art; an heir with S necromancy can ask for the gift, and the elder turns to dust if 80 or older, else lives on mortal.

## Design pillars
1. **Numbers you can feel going up.** Every session should give you at least one level-up, rank-up or unlock. From 20 men to 30,000.
2. **Choices with a cost.** No action is free or obviously best.
3. **The world pushes back.** Houses scheme, bannermen waver, rivals return, inquisitors hunt, the darkness grows, heirs can die, and the realm turns on a power that grows too fast.
4. **Power in the shadows.** For much of the game, your true strength is a secret. Hiding it, and choosing when to reveal it, is part of the game.
5. **Two fronts.** The living fight over the throne; the dark doesn't care who sits on it.
6. **Skill beats size, within limits.** Good tactics, ground and intelligence can overturn bad odds, but numbers still matter.
7. **Control without chores.** You can touch everything, but you never have to.
8. **Your family's story is the reward.** The game writes a running history of your dynasty.
9. **Betrayal is earned, never random.** When something turns on you, the game can always point to why, and it usually warned you first.

## Character creation and the opening
- Pick a **background**, or tap **Random**: farmhand, squire, orphan, noble bastard, temple acolyte, sellsword's child, hedge-witch's apprentice. Each sets starting stats, a trait, a little gold or gear, and a starting hook.
- Pick name and sex (both can rule and inherit).
- **Opening event (first year): the origin of your power.** From v1.6.9 (Renzio) the pact is the only way in: every background meets the Pale Envoy its own way (a door under the hills, a cold vigil, the crypts, a gift in black cloth, a hidden shelf, a dead man who sits up, a knock at the fen), and it is always the same pact and the same Envoy. The pact is what makes the hero grow faster than anyone alive (Solo Leveling-style; his framing, replacing "a prodigy"). It was made with the blood: an heir who is told the secret keeps it (the Envoy bows at the funeral); an heir who isn't loses the art and the Envoy leaves. The witch, barrow book and bone ring (Morwen, Aldous, Ysolde) are no longer offered; their code stays so old saves that have them play on.

## House sigil and words
- Your first company gets a **banner** built in code from parts. As a Lord it becomes your **house sigil** with **house words**. Shown on the main screen, the realm map and the Chronicle. Heirs can change it at a cost in tradition; cadet branches get a variant.

## Main screen
- **Header:** name and title, sigil, age, season and year.
- **Key numbers:** gold (income/wages), food in seasons, men (and banners that would answer), the Hollow (held / capacity), realm held (provinces of 8, holdings, banners, harvest) or progress to the next title, suspicion.
- **Your lands** alerts (sieges, troubles, lords in the field), **Your council asks** (the approval list), the **siege** card while you besiege, the **night** card once you ride.
- **This season:** "You" and "Your company" sections, then **Next season**. Events pop up as cards.
- **Tabs:** Home, Hero, Army (companies, captains, garrisons, buildings, grants, the Hollow), Court (fealty, council, the Last Wall, cells, throne, laws, sworn lords, companion, the rider, the Church, house), Realm (map, provinces and holdings, great houses, news, local places), Chronicle (history, battles with diagrams).

## Core loop and pacing
- **Turn = one season.** One action for you plus one for your company (leading the company yourself takes both), free actions, then **Next season**. **One night deed** on top once you have the night identity, resolved when the season ends.
- Your actions: Train, Practise the art, Seek lore, Study, Delve, Hunt, Fight in the pits, Rest, Cover your tracks, Turn a lord, Hold court. Company actions: Take a contract, Drill, Deal with trouble (lead or send a captain). Both: March to war, storm the walls, the dead or the wraiths over the walls. While besieging, the siege's own actions replace the company's.
- Free actions: recruit, market, standing orders, send a lord, gifts, garrisons, castellans, captains, peace and fealty, laws, buildings, council, the Last Wall, judging prisoners, grants.
- Then **events**, 0–2 a season.
- **Pacing:** commit to a plan ("Train for a year") and seasons pass quickly, stopping automatically when something needs you (Crusader Kings style).
- Life length: start at 16; most rulers die between 45 and 70.

## The character
- **Stats:** Might, Agility, Arcana, Will, Presence, Cunning. Plus Health, Mana, Age. **Traits** 2–4. **Renown** and **Infamy**. **Suspicion** while magic is secret. **Generalship** 1–10. `[SYSTEM]` status window.

## Swordsmanship
Ranks E → S, each unlocking a technique. Your **public** strength while your magic stays hidden.

- **Weapons and the shield (v1.8.44, Renzio):** a shield is your own gear, carried or not, with any one-handed weapon (ordinary steel too); two-handed blades leave no hand for it and hit harder instead. With it you take less, especially from a parried heavy blow, but you're slower (softer feints, harder to run, a little less power). Forged kinds each win their own way: the arming sword is quick (feints, agility), the longsword all-round, the two-handed longsword and greatsword hit hardest, the axe breaks guards, the spear has reach. Tuned so none is simply best.

## The hidden arts
- **Necromancy (signature):** E Raise Dead, Grave Touch → D ghouls, small beasts → C death knights, great beasts → B **Night March** (armies move unseen) → A **Wraith Host** (break their nerve), basilisks → S **the Lich's door** (v0.4). Lore caps the rank.
- **Mind:** Read Thoughts → Memories → Suggestion → Domination → A Iron will → S The forgetting; a strong-willed target may feel it, inquisitors can sense it (v0.3b; A and S in v1.8.3).
- **Fire** (v0.5): Kindle → Firestorm → Wall of flame → the Pyre → A Burning host → S Holy fire (v1.8.3). **Later:** Veil, Blood, Sight.
- More arts come from pages, artifacts, monuments, captured witches, cult secrets, and dead sorcerers you raise and question.

## The Hollow (your army of the dead)
- A hidden realm bound to you. **Capacity = Dominion** (Will × necromancy rank). Skeleton 1, ghoul 2, death knight 10, raised beasts far more.
- **Raising rule:** see Decisions. After a battle, a delve, a night raid or a siege taken by the dead, the fallen can be raised.
- Summoning costs mana by who comes; anyone who sees the dead and lives raises suspicion.
- Bound to your blood: at succession it passes to an heir who can hold it; otherwise some break free.

- **One-on-ones (v1.8.42, Renzio):** in any fight with no army (hunts, delves, the Hollow, sovereigns) up to 3 big dead come (death knights, wights, revenants, beasts, sovereigns; a bone giant takes 2); never skeletons, ghouls or bound companies. Once out they stand in front of you and take your blows, or fight at your side (free to switch). If they fall, knights, wights and revenants can be destroyed for good; beasts and sovereigns limp home and sit out 4 seasons. Sovereign fights allow them; underground nobody sees.

## The night identity (v0.2a, built)
- Unlocks by event once you have a company and 12+ dead: choose a name (the Grey Rider, the Night Warden, the Gravelord, or your own).
- **One night deed a season**, resolved at the end of the season: raid a bandit camp, rob a cruel lord's tax wagon, haunt a rival (three nights and he flees), punish a corrupt official, terrorise an enemy village, burn a besieged holding's supplies, fall on an army camp of a house at war with you.
- **Legend** with a **creed**: protector of the poor ↔ terror in the dark.
- **Trail:** your day is your alibi (contracts, drilling, the pits, holding court, the siege camp are strong; resting or practising alone is weak; an iron alibi from Cover your tracks). Repeating a deed or striking near where you are leaves a clearer trail. Night March makes the trail cool faster. A witchfinder hunts the rider at 60; at 100 you're unmasked.
- **Exhaustion:** too many nights in a row weaken your days.

## Secrecy
- **Suspicion:** magic used carelessly, witnesses, the dead seen walking. Whispers → inquisitor (60) → accusation (85) → trial (100).
- **Lowering it:** Rest and lie low; events; **Cover your tracks** (rumours, bribes, an alibi); a secret adviser on the council; a spymaster who knows.
- **Who might find out:** people close to you, by bond, traits and conscience: Wallsworn who see the dead, a spymaster who traces the rumours, councillors, hired adventurers.
- **The reveal (v0.2b, built):** your choice of moment; the Church calls a holy war, some houses kneel. Can be forced if you're exposed.

## Dungeons
Generated runs of rooms (fight, trap, shrine, treasure, door, rest, ossuary, inscription) and a boss. No witnesses underground. Two tiers now; more later with pages, artifacts, monuments and fossils.

## The realm: Thalmere (names Claude's, Renzio can rename)
- **The Kingdom of Thalmere:** 8 provinces, about 30 holdings, roughly 230,000 swords, and the Wilds beyond the Teeth to the north.
- **Great houses:** Talbrook (Riverholds), Garrow (Wintermarch and the Kessmoor March: the whole north, v3.0.2), Caddoc (Crownlands, the royal house), Orrin (Greyspine), Vael (Duskmere), Aurel (Sunvale, richest), Skarde (Saltreach). **House Halloran of Starcrest** is sworn to Aurel.
- Each holding has a lord, levies, walls, rents, a resource (grain, wool, iron, silver…), and scars from war.
- **Ladder:** Nobody → Sellsword → Captain → Warlord → Lord (Ashford) → **High Lord** (a province seat and 3 sworn lords) → **King** (usurp, war of succession, acclamation; marriage in v0.3b; saving the realm in v0.5).
- **The Church:** Hierarch Anselm; crowns kings, hunts witches, holy war after the reveal.
- AI houses fight each other, holdings change hands, and the realm declares war on a power that grows too fast.

## Army and war
### Scale (Game of Thrones numbers)
| Stage | Your own troops | Bannermen you can call | The Hollow |
|---|---|---|---|
| Sellsword | 10–50 | none | a handful to dozens |
| Captain / Warlord | 200–3,000 | none | dozens to hundreds |
| Lord | 1,000–5,000 | 5,000–20,000 | hundreds to a few thousand |
| High Lord / great house | 3,000–10,000 | 15,000–60,000 | thousands |
| King | 10,000+ royal troops | up to ~100,000 for the richest house | up to tens of thousands |

### Free companies, command and unit roles (v1.4, Renzio's design, 10 Dec)
- **Before lordship** your army is one company of yours (its kinds fight as their own blocks). **After lordship** your men sit under headings: the **Household** (sworn men: barracks, companies that served you before, or long-loyal ones who ask), each **free company** on contract, and any sellswords still on wages. **Household cap (v1.5.1, Renzio chose 5x, scaled like the great houses; v1.5.3 by land):** Lord 2,000, High Lord 5,000, King 12,500, plus for each holding you rule yourself a share of its levies by kind (castle 60%, keep 50%, town/city 40%, at least 300); each barracks trains up to 20% of its holding's levies a season (150 at most), by a mix you set (spear 1 gold, archer 1.5, rider 3; v1.5.2).
- **Free companies** are named sellsword companies with infantry, archers and cavalry, a commander and their own captains for each kind. Offers each season (2, or 3 from High Lord): a lord sees 250–900 men, a High Lord 600–2,000, a King 1,200–4,000. Signed for a season, a year (15% off) or two years (25% off), paid up front at 1.2× wages; no wages while it runs; you still feed them. They warn a season before the end and leave unless renewed (renew in the last two seasons, priced on the men left). Release any time, no refund. They never swear in or ask to. Sellswords hired on wages before keep their wages; loose men can still be hired on wages.
- **The contract board:** pick who leads (you, Marshal, First Pillar, any captain), co-commander toggles, and a slider per kind for the household, each free company and the rest.
- **Command perks:** the leader's captain traits work for the whole army at full strength, co-commanders' at half, the same trait at most 1.5×: steady +8 morale, loyal +4 morale, bold +5% strength, proud +3%, drillmaster +4% in a formation, cautious 15% of losses come back, scout may reveal their formation, butcher more dead in a rout, veteran +1 generalship, greedy +10% loot. Each commander on the field fights as a champion worth 5–15 by sword rank.
- **Commander risk** (this replaced the old captain roll of 1.5% won / 5% lost): commanders die 1% on a win, 4% on a loss, 8% in a rout; captains whose men fought but don't command, half that. Wounds are three times as likely and keep them out a year. Cautious halves it, bold ×1.5, big battles ×1.4. Deaths go in the chronicle; a Pillar who falls goes in the Book of Pillars.
- **Unit roles:** infantry hold a charge (+25% against cavalry in the opening and the clash, full at 30%+ enemy horse); archers loose a free volley before the lines meet (up to 6% of the enemy) but fight at 80% with less than a quarter infantry in front; cavalry run down the beaten (more enemy dead in a rout, double when pursuing) and the enemy's horse does the same to you when you lose. Both sides get the same rules.

- **Muster your own levies (v1.4.1):** up to a quarter of each directly held holding's levies, once a season, half a gold a man; 85% spears, 15% hunters with bows, no horse; rags, green; their own "Levies" heading. While they're away the holdings pay less rent and grow less food and the people grumble; the living go home when the season ends.

### Who fights what
- **Human army → human wars.** **The dead → the darkness, secret work, the night identity**, a last resort in a losing battle, and openly after the reveal. The dead can't govern, garrison or hold land; weaker in daylight; holy ground harms them.

### Your own forces
- **Companies** with gear, veterancy, drilled formations, and a **captain** each.
- **Captains:** named people with command (1–10), sword rank, traits and a bond. They can fall or retire, stand out after victories, lead contracts and trouble without you, co-command lords' campaigns, be granted land, and the best swords can join the Last Wall.

### Bannermen, conquest, sending lords, garrisons (v0.2a, built)
- Calling the banners by opinion; lords who resent you may turn mid-battle. Turning a rival's lords with bribes or threats.
- March to war, field battle, siege (starve, storm, the dead at night, supply), relief armies, fall choices (oath, hold, cells, execute; great seats: kneel, take, execute). Peace, bend the knee, your liege's wars.
- Sending lords with a captain or Wallsworn and orders. Garrisons and castellans; troubles; houses besiege your holdings.

### Tactics and war books
- 8 so far: battle line; shield wall (Vegetius); hammer and anvil (Arrian on Alexander); feigned retreat (William of Poitiers on Hastings); hold the pass (Herodotus on Thermopylae); double envelopment (Polybius on Cannae); line rotation (Livy); longbow line (Gesta Henrici Quinti on Agincourt). Still to come: oblique order, pike ring, avoid battle (Fabius), night attack.

### Battle resolution and balance
- Formation, ground, scouting; three rounds of choices; champions' duels; feints; summoning; the Wraith Host; the Last Wall's morale.
- Effective strength = numbers × quality × morale × tactic matchup × terrain × generalship × captains. Best play is worth about 2–3× your numbers. Sim targets: 1:2 with excellent play ~40–50%; 1:3 ~15–25%; 1:5 almost never; equal armies, outplayed side loses ~75–85%.
- **Still battle diagrams:** unit blocks that crack, shatter and scatter; commander badges with a skull when they fall. Animated replays in v1.1.

## Heirlooms: starfall iron and House Halloran
- (v1.1.1: six blades now, see the end of this file.) About 10–15 legendary **starfall iron** blades, each named and held by a house (10 in now): duel bonus, renown, legitimacy; dowries, ransoms, theft, lost and found; **they cut the dead**. A late quest relearns the forging.
- **Where the iron came from (Renzio's design, corrected v0.7.7):** a star did fall, but its origin is misunderstood. In the First Dark (when the dead came out of the north) a star of black shadow ore fell out of the Hollow and came down at Starcrest; folk believe it fell from heaven. The old smiths (Wendric Halloran first of them) burned it clean in holy fire at the burnt ring in the Ashen Reach and forged the blades; when it ran out they followed its road down into the Hollow for more, which is why their marks are down there. The common folk think the Hollow and the First Dark are nursery tales; an inner circle of the Church knows better; the Hallorans half-believe their own family story. When the Gloam crosses the Teeth, the tales turn out true.
- **New iron is very rare:** only a necromancer can bring it up (a mission once you're a Lord, then at most one find a generation). Raw iron must be cleansed (your Fire, a priest's blessing, or left raw and tainted, which draws the Gloam). Any lord can melt an old blade; Sunder and Greyveil hold iron for two. Raising Wendric gives the old way at once. Gifting a new blade to someone who doesn't know your secret raises questions.
- **No dragons in the living world.** The ash drake bones in the Reach hint at what burned there.
- **House Halloran of Starcrest** (sworn to Aurel; famed swordsmen): **Embertide** goes to the Halloran judged worthy, **the Starbearer**. The burnt ring in the Ashen Reach holds the forging clue (v0.6.9). A Starbearer who learns your secret is your worst enemy or most loyal friend.

## The darkness
- **Monster lands** beyond the Teeth; **the old evil** arrives at a random point in generations 2–4 (signs from the first reign); it can turn weakly bound dead, and its army is soulless. The realm must unite; your hidden legion may be the only answer, and the ideal moment for a reveal. **Built in v0.5 part 1 (v0.5.0):** the Wilds (four lands, raids, legendary beasts, fossils), Fire (found at the burnt ring), the old evil under the working name **the Gloam** (Renzio can rename it), the great council and the Warden of the North, saving the realm as the last road to the throne. Details in HANDOFF.

## Small council (v0.3a, built)
- As a Lord: Steward, Master-at-arms, Spymaster; High Lord adds a High Justice; as King: Right Hand, Treasurer, Spymaster, Marshal, High Justice, Court Scholar, plus the Keeper of the Wall. A **secret magic advisor** under a cover post.
- **Authority levels:** ask me first / act within limits / full trust, with an approval list. Always yours: war, arrests, executing nobles, your heir's marriage, succession law, the reveal, anything touching your magic.
- Delegation has risks (embezzling, ambition, zeal); audits; rewards; vetting. Factions in v0.5.

## The Last Wall (v0.3a, built)
- As a Lord, 3 sworn swords; as King, 7 seats with the Keeper of the Wall. B rank swordsmanship or better.
- Candidates have hidden conscience and flaws; look into them (your spymaster, their old comrades; reading their mind in v0.3b). Sources: your veteran captains, knights of the houses, hedge knights, tourney champions; later adventurers, sworn rivals, a death knight.
- **Bonds:** Stranger → Trusted → Friend → Sworn brother/sister. Friends keep your secret.
- **Loyalty is an oath:** betrayal only from a flaw you didn't uncover or your own crimes, with warnings first. Conscience: honourable, pragmatic, ruthless.
- Duties: ride beside you in battle, co-commanders on lords' campaigns; later duels, missions, castellans, guarding your family. Roll of the Sworn.

## Court and people
- Holding court and judging, prisoners and your cells, granting titles and land, wardens (v0.3a, built). Arranging marriages (v0.3b). Wards and hostages (v0.4). Feasts, tourneys and hunts, where plots strike (v0.5).

## Ruling your lands (v0.2b, built)
- Laws (taxes, levies, justice, witch trials; succession law in v0.4); holdings and buildings (walls, granaries, mines, markets, barracks, roads, libraries, a hidden crypt); harvests; trade and loans with a foreign bank in v0.5 (built; working name **the Ferrant House**).

- **Prosperity (v1.8.38, Renzio: lands that pay more if you rule well):** every holding 0-100; rents ×0.6 (ruined) to ×1.5 (thriving). Each season it moves a tenth of the way to a target: 55, taxes (Low +15, High -15, Crushing -35), levies (Light +5, Heavy -8), +4 a building (up to 4), the people's favour ±10, trouble -25, burnt -40; other lords' lands: trouble, burning, a cruel lord. Your sworn lords' 12% follows their own prosperity. The tax law is the lever; no second tax setting.
- **Deeds, not contracts, once you're a lord (v1.8.39, Renzio: GoT lords live on their lands):** the board holds outlaws (bandits), reavers (raiders), holding the pass and your liege's summons (or, with no liege, riding against a border lord). No caravans. Outlaws and reavers carry the crown's bounty (a sixth of a contract's pay); the pass and the summons pay nothing but loot. A won deed: the people's favour +2; outlaws and reavers make the holding they preyed on richer (+10); the pass and summons please your liege (+4). A lord's companies don't hire out when idle. To pay for it, your own lands' rents ×1.5 (`C.RENT_MULT`). Trimmed on purpose (his "too complicated?"): no scutage choice, no court fines; feudal aids later as dynasty events.

## Intel and secrets
- Standing spy network, missions and adventuring companies (v0.3b); favours and secrets ledger (v0.5).

- **The Pale Envoy's shadows (v1.8.40, Renzio's OK):** dead things that move in the dark, held from necromancy C (1) to S (4). They spy, scout, burn, steal and kill for mana, not gold; never caught, never talk. They can't talk, bribe, plant, turn a lord or carry an envoy's words, and can't cross holy ground (nothing against the Church), so living spies keep their place. A failure (+3, or +6 if it would have been caught) or any kill (+4) leaves signs of magic: suspicion, not a house's anger. Inquisitor on your trail (60+): a fifth less sure. The Envoy commands them outside the council: on your command, or a free hand (he sends idle shadows himself, pays the mana, you hear after; a third of his errands are his master's, and your own sworn lords and allies aren't safe). The Envoy is not your spymaster: a pale thing at the council table would feed suspicion, and he serves his master.

## Rivals
Enemies you beat but don't kill come back changed and remember what happened (v0.5).

## Dynasty (v0.4)
- Marriage and children with inherited traits; raising heirs; passing on the secret; succession by your house's law; everything passes down (titles, holdings, laws, gold and debts, heirlooms, companies, sworn lords, council, the Last Wall, the ledger, the Hollow if the heir can hold it); death titles; Chronicle and family tree; the Lich's door. **Heir (Renzio's call, v0.4):** you can name any child as heir at any time; if you don't, the succession law (eldest, eldest son, the ablest) decides, and a passed-over child may resent it and press a claim. The secret passes only to an heir who knows it. Game over only if the bloodline ends, you're dethroned with no family left, or the darkness overruns the realm.

- **Heirs (v1.4.2, Renzio):** the heir inherits part of your skill (a quarter of your sword and generalship; a fifth of your necromancy if they know), teachers count (an S-rank Pillar or parent can raise an heir near A), grown children keep training while you rule, and you can step down to a grown heir and retire to the hall.

- **Children's marriages (v1.4.3, Renzio):** grown children get yearly matches; marry out (they join that house and take its name, you pay the dowry, they leave the succession unless no one else is left) or marry in (the spouse joins you, brings a dowry, and rules beside them if they inherit). Houses you marry into become kin and answer your banners.

## Chapters and ambitions (v1.8.43)
A never-ending life moves in chapters, like seasons of a show, each opened from where you stand: The Climb, Land, The Crown, The Reign, and a tide whenever one comes; a ruler's death closes one too. The chapter is the why; its 2-5 ambitions are the what next. Pin one (it shows at the top of Home); each fulfilled is +5 renown. A closed chapter gets a Chronicle line and a page-turn pop-up; the Chronicle opens on Chapters. No final chapter: the Envoy's vision (the Gloam never ends) is the thread.

## Events
A few hundred hand-written event cards with conditions and 2–4 choices; event chains for the bigger stories. About 90 now.

## Command box (v0.5)
An optional typed-command box with fixed verbs and names; buttons stay the main way to play.

## Feel
Typed-out text at key moments, synthesized sounds and haptics, rank and house colours, a darkening suspicion meter, a reduced-motion setting.

## Saving
Autosave every season, 3 slots, export/import, home-screen install. Old saves migrate when the format changes.

## Tech
- Static PWA on GitHub Pages, no build step. Repo `renzio23/bloodline` (was `zio23-byte/bloodline` before the 11 Dec 2026 rename). The repo (with `CLAUDE.md` and `docs/`) is the single source of truth across Claude accounts and chats.
- Files: `index.html`, `content.js`, `events.js`, `engine.js` (rules, runs in node), `realm.js`, `crown.js`, `court.js`, `intrigue.js`, `dynasty.js`, `darkness.js`, `map.js`, `ui.js`, `sw.js`, `manifest.webmanifest`.
- Seeded randomness; content as data; battles saved as replay records.
- Testing: node fuzz and balance sims (including lives that start as a lord), battle calibration, Playwright at phone sizes.

## Roadmap
- **v0.1: one life.** Done (v0.1.0–v0.1.3).
- **v0.2a: realm and war.** Done as v0.2.0.
- **v0.2b: throne and Church.** Done as v0.2.5. **v0.2.6:** two tracks a season.
- **v0.3a: the court.** Done as v0.3.0: council and authority, approval list, audits, secret adviser, the Last Wall, holding court, prisoners, grants and wardens, Night March, Wraith Host.
- **v0.3b: marriages and missions.** Built as v0.3.5: marriages and the marriage road (marry the royal child; if the heir dies first, the crown passes to you), arranged matches, agents and eight mission types, the standing spy network and enemy spies, adventurers (lairs, ruins, the Wilds), the Mind (E–B). Details in HANDOFF.
- **v0.4: the dynasty.** Built as v0.4.0: children, education (arms, statecraft, the Church, the art), wards and hostages, naming an heir or the succession law, regencies, sibling claims, passing on the secret, death titles, the family tree, the Lich's door. Details in HANDOFF.
- **v0.5: the darkness and depth** (two parts). **Part 1, the darkness** (Renzio's pick): built as v0.5.0. **Part 2, court depth**: built as v0.5.5 (agendas and factions, the ledger, rivals, feasts/tourneys/hunts, trade/guilds/the bank, witches and the cult, new missions and tactics, the command box). Starfall theft and forging moves to later.
- **v0.6: content and balance.** 300+ events, full tuning. Renzio's call: two parts. **v0.6.0 built:** 178 new events in `tales.js` (306 in all), across the sellsword road, the land, court, family, the art and the Church, the darkness and the crown. **v0.6.5 built:** the balance pass, before the playtest (Renzio's call): events by stage, event gold by rank, the throne (the strongest claim wins a war of succession, yours included; Kingsreach is thinly held during one), and a stronger Gloam. **v0.6.6 built:** phone polish from Renzio's first playtest note (his call, all four): sections inside each tab, a compact Home with action tiles, card intros behind ⓘ, and the council as a table you tap (with symbols per seat; as King the Keeper of the Wall and the Lord Commander of the Lantern Watch sit there too). **The Lantern Watch** (Renzio's idea): Kingsreach's city watch; its commander answers to the High Justice, who brings you its crime reports as council asks. **v0.6.7 built (Renzio's ideas):** trial by combat (nobles, named criminals and you; champions; magic is a crime in the circle), the people's favour (common folk), and love or fear for your army (habits at meals, with spoils, with deserters). **v0.6.8 built:** household men (Renzio's rule: only companies that served before you were a Lord, rare loyal offers, or barracks-trained levies; new sellswords stay sellswords; capped by land and title), a slider for how many men go on a contract, and tourneys that can pick a Wallsworn.
- **v1.0: the backbone, complete.** Built as v1.0.0 after a full health check (Renzio's call: v1.0 before his playtest; fixes come as 1.0.x).
- **v1.1: animated battle replays.** Built as v1.1.0 (Renzio's notes: smooth eased movement; cracks only on the side losing more men, growing with the gap; map-style markers; the loser breaks with a "Retreat!" bubble).
- **Later:** Veil, Blood and Sight arts, more origins, more kingdoms, fleets and naval war, achievements, Ironman mode.

## Open questions
- In-game names still to settle: the Hollow, the darkness (the Gloam), the bank (the Ferrant House), the cult (the Grey Choir).
- Renzio may rename the kingdom and houses.

## The realm's lore and candidate files (v0.6.9, Renzio's calls)
- Each great house has a lore page: family (ages, roles; they age, die and inherit), sworn lords, public starfall blades, rough strength (exact only with a spymaster's dig, an ally or a marriage tie), and a history that grows only on big moments. Some sworn lords secretly lean to another great house; only a spymaster's dig shows it (lore only for now).
- Candidates for council seats and the Last Wall have a file: accolades, the skill the seat needs, why they'd fit, and what people say. No loyalty meter: hidden flaws show only as subtle tells in their story; the spymaster, asking around or the Mind show them plainly.

## The Unburied (v0.7.0, Renzio's calls)
- Your army of the dead is **the Unburied**; they rest in the Hollow (the shadow realm). Death knights earn ranks in battle (Raised, Bound Blade, Grave Captain) and one is named Marshal. You choose how many come with a slider. Inside the Hollow they come free. You can explore the deep Hollow (a knight of the First Dark waits at the bottom) and post patrols there that bring back finds and warnings, but never starfall iron, which burns the dead.
- **v1.5 (Renzio chose all three):** the dead have roles like the living (skeletons hold and soak, ghouls terrify and chase, death knights hunt the champion); a death knight leads each summon with a rank gift (marshal double, two more beside at half); dead raised from armoured men rise armoured and stronger.
- Taming: ordinary beasts can be tamed alive (a dire wolf pup from the den; a pack of war wolves once you hold land). Legendary beasts stay unique and are only ever raised after death.

## The King's court, legends, house people, squires (v0.7.5, Renzio's calls)
- The King keeps a King's Wall (a named Lord Commander and knights) and a council. They make killing the King harder, the Lord Commander fights for Kingsreach, and when the crown changes hands the King's Wall kneels to the new King or scatters.
- Legendary knights are few (3-4 alive, about one a decade), mostly sworn to a house or the King, so winning one over is rare. Retired legends may come free. You or your heirs can become one. Now and then a Halloran of Starcrest rises as the Starbearer with Embertide, the hardest to win.
- Every great house has a master-at-arms, a steward and a captain of the guard. Duel the master-at-arms; buy the steward for their books and easier missions.
- Squires (10-12, a lord's child or a commoner) learn their knight's sword and habits, are knighted at 16 (15 with a proven deed), and can join the Last Wall at 15+ (under 18 only with a deed). A fostered child who comes to rule their house keeps a strong bond.
- The realm house pop-up shows that house's opinion of you as a meter.

## Seasons and starfall blades (v0.7.6, Renzio's calls)
- You take two actions a season; leading the army or a long venture takes both, only one court action a season, and the second action makes less of a name. Each company does one job a season, so with several you can split them (one on a contract, the rest drilling). Your sword and arts grow about twice as fast as before; titles and the throne keep their old pace.
- v1.5.9 (Renzio): the number of actions grows with what you can do: 1 training action per 2 training options, 1 venture action per 3 fight-and-explore options (at least 2 in all). Each option once a season (contracts and trouble excepted; from v1.6.2 a training can be done twice), every action after the first makes half the renown, a big venture or long contract takes 2 venture actions, leading a war still takes the whole season.
- v1.6.6 (Renzio): those actions are pooled. You earn them per kind as above, but spend them on training or fight and explore in any mix (e.g. 5 trainings). Kept: each training up to twice a season (three from v1.6.7, his call: the pact makes the hero grow fast, Solo Leveling-style, so a sword-only life reaching S in ~7 years is fine), each venture once, later actions half renown.
- v1.6.0 (Renzio): screens stay lean. New text goes behind ⓘ or in a fold first; lists longer than ~6 fold the rest; repeated buttons become chips; nothing the player needs is removed, only tucked away.
- Starfall blades are few (v1.1.1, Renzio's call): six in all, five held (Crownfire, Greyveil, Embertide, Highwatch, and Zenith, Aurel's starfall spear) and Mourncall lost; the Saltreach, Riverholds, Kessmoor and Duskmere hold none. Every army's foot are spearmen; Sunvale's champions and legends are mostly spearmen. Provinces are uneven: rich ones crowded (Sunvale 7), poor ones thin (the Saltreach 3). Carrying one matters: much stronger in duels, deadly to the dead, and your men fight harder beside it.
- Every province has at least four sworn lords besides its seat (v0.7.7: ten more, 32 in all; Renzio chose "about 8 more" over 2-3 per region, to keep each lord mattering).
- Forging (v1.1.2, Renzio's call): iron comes in measures (the first find is 2, later ones roll 1, 2 or 3, at most two finds a generation, so a greatsword takes saving); you choose the weapon: dagger, spear, one- or two-handed longsword, axe, greatsword, or arrowheads, each with its own use. Unforged ore is kept in a vault in your keep (thieves, spies) or in the Hollow (safe from thieves, but it draws the dead and only a necromancer heir can reach it).
- Leading (v1.1.3, Renzio's call): leading your company on a short job takes one of your two actions; long contracts (holding a pass, a lords' war) and wars take both; one led job a season.
- Smiths (v1.1.2, Renzio's call): forging starfall needs a smith who knows the old way: your master smith (hired for ordinary steel, cheaper with an iron mine) once your people learn it, a living Halloran of Starcrest (if they like you; raw ore makes him wonder), or one of the old smiths, dead in the deep Hollow where they followed the star's road (found by patrols or iron walks from Lord rank). The dead can't make holy fire.
- The Vorns of Gravenrock (v1.1.2): a family of huge men sworn to Orrin, greatsword champions; their blood can make your children giant-blooded. Some lords and masters-at-arms have nicknames. A greatsword or two-handed sword lets you take a head yourself.
- Start regions (v1.2.0, Renzio's call): you pick Kessmoor, Wintermarch, Sunvale or Duskmere; each has its own town, patron lord, holding to win, rival, beasts and a small perk. Beasts are regional; every old beast stays (his rule: add, don't remove) and each region has one beast you can tame alive.
- Battle replays v1.3 (Renzio's call, built in v1.3.0): zoomed-out commander symbols (helm, or the council seat symbol the commander holds; crests for houses) with unit-square strips, then zoom into the blocks; lines must actually meet before anything cracks; archers stay back.
- The Pillars (v1.3.2, Renzio's call): your sworn guard is the Pillars (was the Last Wall), the King's is the King's Pillars, and their leader the First Pillar. Every Pillar ever sworn gets pages in the Book of Pillars; great ones fill several.
- Recruiting (v1.3.3, Renzio's call): the "pay and feed everyone this season and next" limit is a warning, not a wall: past it you confirm "Hire anyway" with the numbers in front of you.

## Knighthood (v1.5.6)
- An honour, not a rung: titles count your command; "Ser" is a vow earned by deeds (champion slain, battles under a lord, pits, lists). Reaching Lord unknighted means your liege knights you at the grant. A knighted sellsword may keep one squire. Exposed dark arts strip it, once. It belongs to the person, not the house.
- v1.6.8 (Renzio's pick): Hollow warbands. The Hollow isn't only single foes: hosts of shades and hounds meet you army to army, sized to everything you could summon, so free summons no longer mean a sure win. Only you and your dead go down; nothing living sees. The Unburied get their own Home section and job once a season (hunt a host led by your marshal or a death knight, or gather the restless), apart from your actions; the hero's Hollow trips sit there too. Hollow battles look different (grey field, blocks per kind of dead, death knight medal) and have dead-only formations.
- v1.6.9 (Renzio): the default succession law is Eldest son first (old saves on the old default switch once; the law can still be changed). Arcana has surer sources: Seek lore 25% +1, clearing a deep-Hollow floor's boss 40% +1, on top of practising the art or Fire.
- v1.7.2 (Renzio's pick): reasons not to send everyone. Weariness (fought this season = tired next; twice running = worn out; rest or drill clears), a home guard (keep 10% home, lords count a quarter of unmustered levies, or raiders/thieves come), Hollow hosts sized to what your dead send (spoils too), and big hunts stir the grey (breaches onto your lands, or dead dragged back down).
- v1.7.3 (Renzio's idea, replaces most of v1.7.2): no penalties for sending everyone. Instead, men you hold back stay free for other contracts that season (a partly sent company splits; the rest rejoin at season's end), and dead not sent on a host hunt can hunt again. Weariness, the home guard and the grey stirring are gone; hosts still match what you send. The board shows 5-6 contracts a season from Very easy to Deadly. Healers' tents (his pick, like Rise of Kingdoms): 4 in 10 of your fallen are wounded; they lie in your tents if there's room (20/40/80/150 by rank, Lord 400, High Lord 700, King 1,200; Bigger tents x1.75/x2.5/x3.25 for 150/400/900 gold), the rest die; each season the healers return all you can pay for (0.5 gold + 0.5 food a man); unpaid wait, and die after two seasons. Levies go home to heal.
- v1.7.5 (Renzio): one block per kind in each company: same-kind units of the same standing (household / sellswords / free company / levy / offer) merge when not busy and at every season's end; the best captain leads, the others become lieutenants (up to 4), veterancy and gear average by headcount, drills pool. Captains for your OWN men (his Grey Worm idea, his pick 'Raise from the ranks'): new units come with no captain and you lead them; 'Raise a captain' shows 3 of their own men (command 1-3 + veterancy rank, all traits known) to pick; lieutenants optional and step up if the captain falls; a lieutenant can be sent to lead a unit with no captain; you can send a captain back to the ranks. Without a captain a unit gets no command bonus. Free companies and levies bring their own captains; old saves keep theirs.

## The Mind, puppets and your own lords (v1.8.3, Renzio's calls, 15 Dec)
- The Mind and Fire stopped at B only because each was built with four powers. Both now go to S, still capped by lore (the Mind) and Arcana (Fire). Mind A Iron will: Domination takes one less touch and puppets go on missions. Mind S The forgetting: once a generation, suspicion to nothing. Fire A Burning host: Firestorm's big brother. Fire S Holy fire: you clean and forge starfall yourself, no smith, +2 on the blade (the old smiths' fire).
- Domination is earned, not capped (his: we're meant to be overpowered, but not too easy; no permanent caps or penalties on puppets). Groundwork first (read, memories, then suggestions; one touch a target a season, about a year a lord); then it always works. The price rises with each puppet held (25 mana, +5 each), paid once, nothing to keep up. The brakes are risk, not upkeep: an heir without the Mind loses every puppet at the funeral (and they remember), kin notice a head of house who isn't himself, and inquisitors can find puppets once suspicion is 60+.
- Releasing a puppet: wake him gently (Mind C; he never knows), just let go (1 in 3 remembers), or give a last order first (Mind B: step down and give you the keep, send his heir as your ward, or a year's rents). He always keeps his keep and men; his allegiance after waking follows how you got him and his opinion: sworn lords stay sworn (low opinion: the usual turncoat and rebel rules), lords taken from a house can go back with their keep, a head of house can take his whole house with him. Planting real warmth first, a ward at your table, or a marriage tie soften it. A preview shows where he'd land.
- Your lords come from your own people. Household knights are the men and women you knighted (plus anyone already a Ser or Dame in your service); grants and castellans come from them, or from your kin as a cadet branch, with a stranger as the fallback. A new lord has no roots (half the levies at first, all in about two years, unless they already held that keep as castellan); a lord who steps down leaves a claimant; too many convenient ends bring questions from the Church.
- Knighting: one a season at court, plus up to two on the field after a battle you won and led yourself; veterans who stood out can be knighted. Knights outrank non-knights wherever the game picks for you.
- Seeking lore can open the Mind once your lore is 2+ (about 8–15% a time).

## Sieges, audiences, the King's peace, mastery (v1.8.4, Renzio's calls, 15 Dec)
- Strongholds differ: each has one trait from its ground (cliff fort, sea gate, river crossing, fever marsh, old tunnels, crowded walls, deep wells), and some hide a postern gate.
- You don't know a besieged keep's stores or spirit until you learn them: a scout, a spy in their house, the Mind at a parley, prisoners from a sally, or deserters once the siege drags on. Defenders wear down from fresh to hungry to desperate, and sickness comes to long sieges, on both sides.
- Most sieges should end in a deal. Offer terms (generous, hard, or yield), or they offer their own when desperate. A surrender keeps the garrison alive, so the holding keeps its levies for the lord you put there. Keep your word and later keeps surrender more easily; break it and they fight to the last.
- Before any siege you can request an audience: an honest offer, gold or a threat, and the Mind can lean on him. A refusal stays private unless he's loyal enough to tell his liege; reading him first shows you exactly how likely that is.
- The Mind can't be named by people who don't believe in it. Only the Church, witches, the old blood and those who know your secret recognise it; everyone else just feels uneasy around you.
- The King keeps the peace when he's strong: he orders you to stop a war on one of his houses (obey, pay a fine, or defy him) and ends the houses' own wars. As King, the houses bring their quarrels to you.
- Mastery: every rank above a power's own makes it about 15% stronger and 10% cheaper; the Unburied grow 4% stronger and 5% cheaper to call per necromancy rank.

## Bonds and Pillars (v1.8.6, Renzio's calls, 15 Dec)
- Bond grows by living together, not just gold: sparring (and a better sword teaches the worse one, both ways), your choices judged by each person's nature (mercy, hard calls, victories, broken words), an honour at a feast, and one personal request a year across your whole household. It works for Pillars, captains, lieutenants and councillors alike, kept light: no per-person chores, at most one request a year.
- You choose who guards you: your own captains, lieutenants, knights and veterans once they're B with the sword, a sworn lord's son or daughter (the family is honoured and bound to you), or a great house's legendary knight, asked for or beaten in a duel. Random knights are only filler.
- First Pillar can be named at any title.

## Beasts (v1.8.8, Renzio's call, 15 Dec)
- You never adopt the young of a pack you've just killed. Each land's beast comes by its own story (a snared wolf, a cub under an avalanche, a caged kitten, a fen-folk egg); setting one free can bring it back to you later. You name it.

## The endless Gloam (v1.8.11, Renzio's calls, 15 Dec)
- No ending: the game is a continuous life, like BitLife. The Gloam never dies; it comes in tides about a generation apart, each bigger and of its own kind, and your house holds the Watch against it. Between tides the realm forgets and the politics come back.
- The pact's master is truly on your side: it answered you to raise a guardian. Its Envoy shows you the Gloam in your first year; becoming King is the house's mission because only a crown unites the houses.
- Next (agreed): new kinds of dead (v1.8.12) and Hollow sovereigns with unique abilities (v1.8.13); each tide's general becomes a sovereign you can raise.

## New dead and sovereigns (v1.8.12-13, Renzio's calls, 15 Dec)
- Classes of dead beyond skeletons, ghouls and death knights: bone archers, grave riders, wights (drive the lesser dead), bone giants (break walls), revenants (your own fallen, with their names).
- Hollow sovereigns are the Beru tier: unique, intelligent, one chance to raise, unique abilities (always, in battle, for you, top rank). They speak, quarrel and sulk; your heir must be able to hold them. Each Gloam tide's general is one, so every generation can add a legend to the house's army.

## Raising your fallen, the Pillars' page, guard posts (v1.8.14-16, Renzio's calls, 16 Dec)
- Anyone of yours who falls can be raised: on the field if you were there, or you ride out that season. Strength comes from sword and command; the great ones (S sword, legends) rise as fallen legends at sovereign tier. Their families may find out.
- Each Pillar has a page: weapon (plain, mastercrafted and named, or starfall), what they did before, and why and when they were sworn; the Book of Pillars keeps the sworn day, the why and the deeds in service.
- The Pillars are your guard: posts (your side, your family, the yard) held until changed, arranged by the First Pillar unless you set them. Agents don't guard; they watch the household.

## Body builds (v1.8.21, Renzio's call, 16 Dec)
Everyone who matters has a build (Slight, Lean, Average, Broad, Huge) and a height in cm. Each is a trade-off, kept to 5-15% so a build never beats a sword rank: slight is hard to hit but frail, huge has more health and heavier blows but is easier to hit and frightens the enemy's front rank; a huge Pillar at your side puts knives off; a slight agent watches the household better. Drawn from the name (no dice); children take after a parent; giant blood makes you Huge. Weight isn't shown: the build word says it.

## Missions by build, loud Pillars, escorts (v1.8.22, Renzio's call, 16 Dec)
Small men are better at quiet work (spying, theft, knives) and slip away more often; big men are worse. Pillars don't spy (they're famous and armoured); their blade work is done in the open in your colours: surer, but always blamed, and an assassination means war. Instead of spying, a Pillar rides with an agent as escort: better odds, and a chance to cut a caught agent free.

## Your people held (v1.8.23, Renzio's call, 16 Dec)
Captains, Pillars, children, your spouse and wards can be taken by great houses (lost battles, loud jobs gone wrong, snatches in wartime, wards when war comes). Four ways home, each with its own cost: gold (ransom), risk to an agent (quiet rescue), war (the Pillars storm the cells), or an army (take the keep). Peace sends most home in time; a long war can kill a soldier in the cells, never a child or spouse.

## Captains don't take missions (16 Dec, Renzio and Claude)
Agents do quiet work, Pillars do loud work in your name, captains lead companies. Captains get orders from their own page instead (a contract, trouble in your lands, drill), using their company's job for the season.

## Odds, sources (v1.8.29-30, Renzio's calls, 16-17 Dec)
- Every fight you choose shows its odds before you commit: contracts, storming walls, Send a lord, and how long waiting out a siege takes. The odds shown must be the odds the game rolls (checked by tools/oddsim.js).
- Every keep's source matters while you rule it: its own effect and its own building. Gold mines are rare and coveted (houses envy you, and may go to war for one); horse pastures make cavalry cheaper and, with a stud farm, better.
- In a siege you can seize their source (its yield is yours while the siege lasts, and they lose heart) or burn it (they starve sooner, but the keep is poorer for years, even once it's yours).

## The living world (v1.8.32, Renzio's calls, 16-17 Dec)
- Lords grow old and die like the great houses' families; their heirs are new people who may like you more or less.
- Houses marry each other and ally; an alliance fights as one. Their own lords rise against them now and then: back the rising (gold or a lord's levies) or use the moment.
- Taking a great house's seat doesn't end its family. You decide the heir, the lady and the children: kindness softens the house's old lords, harshness makes a grudge, and a claimant at large can take the seat back if nobody stops them.

## Pop-ups in pages (v1.8.33-34, Renzio's call, 17 Dec)
- A pop-up should never be a wall: long lists become pages (tabs) or a list you pick from, then that one thing's page; long lists fold beyond the first few; explanations sit behind (i). Whatever newly opens in a pop-up starts at its top.
- Taking a province's seat makes its lords answer: each swears to you or stays with his house, by his opinion of you against his loyalty; those who refuse are easier to turn while you hold the seat (Renzio, 17 Dec).

## Bloodline 2.0: the interface rules and the season digest (v2.0.0, 17 Dec)
The full plan, the review and the ten interface rules are in `docs/V2_PLAN.md`. Decisions made while building:
- **Length is tested, not hoped for.** `tests/length.js` opens every tab, section and every pop-up one tap away (and every action's picker) in seven old saves and measures them at 390x844. The budget is 1.5 screens (1,266 px). Screens already too long sit in `tests/lengths.json` at their current height and may not grow; each one comes off the list when it's shortened. A new screen over budget fails the gate. 20 screens were over at the start (Home, Send a lord, Recruit, the mission page, several Court and Chronicle sections).
- **The season report is a digest** (digest.js): one strip of five numbers (gold, food, men, renown, the dead, each with its change; food outlined amber or red when it runs short), the three lines that matter, then everything else folded by topic (War, Money and lands, Court and lords, Family, The dark, Your growth, Other). What matters, highest first: a death; exposure; war declared on you, a rising or a plot; desertion, hunger, riots, hostages; a birth, a title, something that's now yours; a rank-up; a defeat; a victory; trouble in your lands. Bookkeeping (wages, food bought, rents, the barracks, the council's pay) never makes the top three unless nothing else happened. Repeats still fold into one line ("3 victories: +1,240 gold"), so the top three are never the same kind of line three times. Home shows the same three lines and "N more, by topic", which opens the report.

## Previews and why-lines (v2.0.1, 17 Dec)
- **Previews come from the rules, not from text.** Each action is played out a dozen times on copies of your game with their own luck, and the preview shows what usually happens (odds first, then the biggest changes, as ranges). Fights are played the plain way, so the odds say "playing it plain": reading tells well beats them. Events that ask you something are never answered for you; the preview just says something may come up. This can't drift from the real rules, and it covers every action at once.
- **Every result says why** in one line: the odds of the hosts and what broke, what your sword did, or the change furthest from usual.

## One screen per page (v2.0.2, 17 Dec)
- A page never asks you to scroll past 1.5 phone screens to find the thing you came for. Tall pages fold their cards (tallest first) into title rows; you open what you want. The actions of the season, the chapter and last season's digest always stay open.
- Lists show six, then "N more". Pop-ups about one person or house come in pages (who they are, their story, what you can do).


## Rents as one sum, tiers you can feel (v2.1.0, 2.0 phase 2)
- A keep's rent = base (its own gold, or 30-40% of its full levies) x its people (square root of how full its levies are) x trouble x a list of named factors, each from the system that owns it. Every factor shows on the keep's page; anything that changes rent must be a named factor (`BL.rentFactor`), never a wrapper on goldMult.
- The old rents x1.5 patch is kept as a design: **your demesne**, the lands you hold yourself, pay you in full and half again; lands under a sworn lord pay you 12% tribute.
- Lord opinion is four tiers (Loyal, Lukewarm, Resentful, Hostile). Rules that depend on a lord's opinion step at those lines, so moving a tier is the change you feel. The tier's line on screen is the rule, written once in `C.OP_TIERS`.
- **One Errands board (v2.1.1).** Every way to send someone else (a mission by an agent, a shadow or a Pillar; a sworn lord's campaign; hired adventurers) starts from one pop-up, which also lists everyone who's out. The kinds stay distinct underneath (a Pillar is loud, a shadow costs mana, a lord may lie about losses, adventurers see what you are); the board only answers "who can I send, and who's away?" in one place.

## The season's agenda (v2.2.0, 2.0 phase 3)
- Each season Home suggests up to 3 actions for you and 2 for your companies, each with a one-line reason. Order: what needs you now (suspicion, wounds, trouble), then what your pinned ambition asks, then training. Suggestions never hide anything: every action stays one tap away under "Everything else". The rules are a table in agenda.js (`NEEDS`, `FOR`), easy to retune.
- Home shows the state meters as tiers (the people, your men, suspicion), and only Health and Mana as bars.
- **Rumours (v2.2.1).** Hidden content gets a visible lead, never a silent roll: what people say, and how to follow it, with the true odds. A new hidden thing must add its rumour to rumours.js (`RUMOURS`).
- **The Codex (v2.2.2).** Chronicle > Codex holds one page per rule, shown once you've met it. Pages read their numbers from the game's own tables. New systems add a page to codex.js (`PAGES`); long (i) texts shrink to two lines and point to the Codex.
- **The guide (v2.2.3).** New games meet one system a season through a short line from someone in the world, with where to look, for up to three years; Skip the guide ends it. Old saves never see it.

## The witchfinder order (v2.3.0, 2.0 phase 4; Renzio's pick)
- A named witchfinder of the Order of the Grey Candle hunts your house once the whispers start, in three steps as suspicion rises (questions, a close call, your door), each a decision. The door is the warning; the trial at 100 is where the hero can die.
- Each ends killed, disgraced, paid off with an innocent's life, or recalled; the apprentice (named from the first day) takes over a year later and remembers your house: arrives 5 sooner and steps 10 sooner per remembered feud (capped). Paying them off ends the feud's memory, at a moral cost (infamy, the people's favour).
- Design calls for Renzio's review: the order's name (the Grey Candle, house at Greyhallow); the three steps' thresholds; that a quiet witchfinder is recalled after three years.

## The Envoy's arc (v2.3.1, Renzio's pick: a king beneath the Gloam)
- The Envoy never lied: his master, the King Beneath, does want the Gloam broken, because it guards the way between their realms. Your dead are the door. Four beats when the state is ready; the twist asks you to open the door, keep it shut, or wait. A generation later the Envoy chooses a side himself.
- Design calls for review: the name "the King Beneath"; that starfall iron and the sovereigns come from his realm (fits the existing shadow-ore lore); the door as a slow meter for phase 6.

## Chapter story beats (v2.3.2, 2.0 phase 4)
- Each kind of chapter (the climb, your lands, the crown, the reign, the tide) has three short scenes, played by people the game already knows: your captain, spouse, heir, First Pillar, sworn lords, Hierarch Anselm, a sovereign who kneels to you, a rival. The first comes half a year into the chapter, the next ones at least a year apart; a scene whose person isn't there waits up to four years, then is skipped. Small, clear stakes (gold, a lord's opinion, the people's favour, a bond, renown). story.js; the Chronicle's chapter card shows "scene n of 3".
- Design calls for Renzio's review: the fifteen scenes themselves and which chapter each sits in (an heir's first sword lesson is in the crown chapter, because heirs are rarely 8 by the time you hold land); the Gilded Hounds and Ser Rennick Ashe as the climb's rival company; the cast is reused rather than adding ~10 new named characters (the plan's first idea), so the faces are the ones you already know.

## Fights you have to read (v2.4.0, 2.0 phase 5)
- Momentum (◆, max 3): parrying an attack or a heavy blow, or feinting a guard, builds one; taking a hit of 12%+ of your health knocks one away. Spent on techniques: Read them (D rank, 1◆, shows their true move, no exchange), your weapon's move (C rank, 2◆), Finishing cut (B rank, 3◆, foe below 40%: 2.5× and you take half of theirs).
- Weapon moves: longsword "Bind and cut" (1.3×, take nothing; 0.8× into a guard), arming sword "Chain of feints" (2.4× into a guard, 1× otherwise), axe "Hook the guard" (1.8× into a guard; next exchange they can't guard), spear "Keep them off" (0.8×, take nothing, reach fresh), greatsword "Staggering blow" (1.5×; they lose their next move). A starfall/forged blade sets the kind; with plain steel you choose on the Hero tab (no other effect than the move).
- Bosses (and foes with 90+ health) change at half health: blows ×1.1, more heavy swings (40/45/15), tells lie 15 points more.
- Design calls for Renzio's review: the five moves and their numbers; that phase 2 makes big fights a little harder while techniques make ordinary ones a little cleaner (duel sim, the Drowned Thane at B rank won 61%→65%, at C rank 56%→51%; knights and the Barrow-King ~same win rate, ~3 points less health lost); the axe's move is the weakest in the sim (~5 points behind).

## Battles as three decisions, and why (v2.4.1, 2.0 phase 5)
- Battles already ran as a plan (formation, scouts) then three calls; the rounds are now named the opening, the turning point and the decision (screen, log, replays). When a battle ends, one line says why it went that way: the two biggest reasons among numbers, formations, ground, generalship, morale, the Hollow, a champion, a turncoat, and the call that swung it most (verdict.js). Kept on the battle record as `why`.
- Design call for Renzio's review: the reasons are an estimate from the battle's own numbers, not a replay of the dice; luck is named only when nothing stands out ("a close day").

## Arise moments (v2.5.0, 2.0 phase 6)
- A jump in power stops the game for one pop-up: a sword rank (D and up), a necromancy rank (the Hollow first answering, then each rank), Warlord / Lord / High Lord / King, your first death knight, a great beast raised (power 50+, a wyvern not a wolf pack), a sovereign kneeling. Title, before → after, one line, and your strength before → after. At most 3 wait at once; old saves start quiet.
- Your strength is one number: √(sword power × health) × 2, remembered each season (the last 12), so a later win can say "a year ago this would have killed you" (v2.5.1).
- Design calls for Renzio's review: which jumps count; the lines; that heirs get their own sword moments as they rise; no moment for ordinary death knights after the first.

## The threat ladder, and death only after a warning (v2.5.1, 2.0 phase 6; Renzio's pick: death with a warning)
- One threat per kind of chapter, a season in: the climb, Black Corran (bandit king); your lands, Ser Malric Dunhallow the Iron Glove (a great house's sworn sword); the crown, Witchfinder-General Odo Vesk (dark houses) or Hollin the Fist (a pretender's champion, clean houses); the tide, the Grey Marshal; the reign, the Herald of the King Beneath once you know of him (stronger as the door opens; if you swore to open it, the Church's champion Ser Aldane the White instead), or Uthred the Claimant before that. Beaten threats are gone for the dynasty.
- Home shows it in one line: their strength, yours, a word (Favoured / Even / Hard / Deadly). Every two years you leave it be it costs you (gold, a lord's opinion, suspicion, renown, men, favour, or the door). Facing it is free: a warning card (the odds, "this can kill you"), then Fight, Pay them off (20 gold × title scale, three quiet years) or Not yet. A win with a year-ago strength that would have been under 40% says "A year ago this would have killed you."
- Strength: yours √(sword power × health) × 2; theirs 47 × (√(blows × health) × 2 / 55)^0.7, so equal numbers ≈ an even fight; odds 1 / (1 + ratio^−5.5). tools/threatsim.js: shown vs real within 6 points on average.
- Death with a warning: an ordinary fight lost no longer kills (v2.6.0: it costs something instead, see below); only the threat fights can (50% if you lose, ×1.4 for a big last blow), and you can still run or yield in them. Events that are deaths by story (an execution) are unchanged.
- Design calls for Renzio's review: the names and the rungs; the top rung is hard (an S-rank sword beats the Herald about 60% of the time); paying off a threat; that ordinary fights can't kill at all now.

## Costs, not deaths (v2.6.0; Renzio, 18 Dec: "dying is still rare; the captain, blade or kinsman getting taken is ok"; "normal people shouldn't be able to kill a necromancer")
- A lost fight you weren't warned about costs one thing, weighted by what fits: a captain falls covering your retreat (35); your starfall blade is carried off (30; buy it back for 25 gold × title scale, hunt the thief in a fight, or let it go; lose the hunt and it's gone) or, with plain steel, your weapon drops a grade (20); a child (3+) or your spouse is taken (20; ransom 20 × scale, ride out and fight for them, or leave them: home in a year, love or bond −20); otherwise 10% of your gold and 4% of renown (15). Fights over a taken blade or kinsman, trials and the pits cost nothing more.
- Numbers (FOCUS, 16 lives × 200 seasons): about 5 costs a life (captains 41, plain steel 14, kinsmen 12, purse 9, blades 7); every life reached Lord; 1 death by the sword (a threat).

## Home in two pills (v2.6.1; Renzio's OK, 18 Dec)
- This season (default): alerts, the guide's note, asks, a siege, the night, the threat, the free row, the season card; this season's report lines while the season is under way. Your house: the chapter line, your numbers and meters, last season's report. Suggestions are one-line buttons and the "Everything else" label is gone. Home is no longer on the long-screens list (2,134px → 1,266 or less).

## Raising the threats (v2.6.2; Renzio, 18 Dec: "I should be able to raise witchfinder generals when I kill them")
- Every threat you kill can be raised as a fallen legend (necromancy C, 40 mana, 30 room), except the Herald (never alive). Strength and gift: Black Corran 55 (the take), the Iron Glove 60 (the challenge), the Witchfinder-General 65 (terror), Hollin the Fist 60 (the challenge), the Grey Marshal 75 (the old command), Ser Aldane 70 (the challenge), Uthred 70 (the old command). Suspicion +9 (+15 for Vesk); Vesk and Aldane start less loyal (30); raising Vesk makes the Order remember (the next witchfinder comes sooner and moves faster). Turn it down and the grave keeps: a Graves row with your dead reopens it any season.
- Children are a choice (v2.6.2, Renzio): "Trying for children" On/Off on the family card; the cap of 7 living children stays.

## Starfall in other hands, and in yours (v2.6.3; Renzio, 18 Dec)
- Pillars can carry starfall (not one who already carries a blade): +5 as a champion, +25 bond; taking it back costs 15 bond; the blade comes home when they're gone.
- A starfall blade gives your weapon's move a starfall form (same cost, harder; names above). Its kind comes from the blade (a forged greatsword gives Star-cleave).

## Who can be Marshal (v2.6.4; Renzio, 18 Dec: "humanoid warrior death knights and greater, sovereigns too")
- A death knight, a fallen legend, a revenant who could command (4+) or a warrior sovereign (First Knight, Drowned King, the Returned). Not beasts or the sovereigns who aren't warriors. No loyalty test (your dead are bound to you); one Marshal at a time.
- Mana keeps growing past S (his pick): practising necromancy after S adds about +2 max mana each time, up to +60.

## The UI redesign (v2.7.x; Renzio, 18 Dec: free rein, after the best text-only games; "I like it, go for it")
- Why: Home said "This season" three times, had three doors to the same trouble, four button shapes on one page, and Next season at the very bottom.
- Rules: Home answers "what needs me?" (Needs you: at most a few cards, one line and one button each) and "what can I do?" (your season as list rows with a ★ suggestion). The stores (gold, food, men, health, mana) live in the top bar. Next season is pinned above the tabs. One button shape: list rows. Nothing is removed; it moves under a row, a fold or "N more".
- Order: v2.7.0 top bar, Needs you, pinned Next, list rows. v2.7.1 Home as one page. Then Day and Night: each season as Day (a few story lines, 2-3 council members suggesting one thing each in their own voice, like King of Dragon Pass's advisors; "Everything else" holds the rest) and Night (a dark violet page for the secret life: the Hollow, the dead, shadows, threats, graves; mana and suspicion on top), Dawn = next season and the digest as a chronicle page.


## The Book of the Dead (v2.7.3; Renzio, 18 Dec)
- Every named one of your dead (death knights and up, and the beasts) has a page like the Book of Pillars: who they were, their temper, when they were raised, what they did. Their past comes from their name, so it never changes.

- v2.8.13 (Renzio, 19 Dec): Lord around year 8, not 11. Warlord 350 men + win vs 200+, Lord 500 men; sellsword contracts pay 25% more until Lord.
- v2.8.14 (Renzio, 19 Dec): squires have one talent (sword/command/statecraft/whispers/letters); legend at sword A on your Pillars, Starbearer at S for a Halloran when none lives; trained legends rise past the cap of 7 (the cap stops random ones only); ask houses/lords for wards.
- v2.8.15 (Renzio, 19 Dec): trade by rank. Lord: lords of your own provinces. High Lord, or holding a province seat: the great houses too (opinion 0+).
- v2.8.17 (19 Dec, his idea, my shape): the Unburied are agents too. Thinking dead go by name (rank sets the odds), mindless go 20 at a time on simple jobs; paid in mana, never talk; a failure is usually driven off, sometimes destroyed; out for the season. Beasts and sovereigns are too big to hide.
- v2.8.22 (Renzio, 19 Dec: "survivable"): the Gloam can't end the game. If Kingsreach or 14 holdings fall, the realm breaks: the house lives, but loses a third of its men, a quarter of its lesser dead and gold, some renown and its sworn lords' goodwill; the fallen keeps come back nearly empty; a King's great houses stop kneeling until won back. A warning comes first, once a tide. Arise moments for beasts only for ones that matter, one card a season.
- v2.8.24 (polish, 20 Dec): a sworn lord defends his own land: bandits, raiders and beasts on it are his to break (about a third of the time a season); you can help for goodwill; risings stay yours. Wages can draw on the season's rents.
- v2.8.28 (Renzio, 20 Dec): a King's gold reflects how well the realm is run. Kingsreach's rents scale x0.5-x1.25 with your lands' prosperity, how many sworn lords are content and the people's favour, shown in the Treasury.
- v2.8.27 (Renzio, 20 Dec): the realm map is drawn like a map (coasts, terrain, roads, castle and town icons), same layout.
- v3.0.2 (Renzio, 20 Dec: "a more clear north", Garrow rules it all): the Kessmoor March is Garrow's, Talbrook keeps the Riverholds. Both northern starts now fight the river lords (Kessmoor: Millbrook across the Kess; Wintermarch: Kettle Cross). Old saves move Talbrook's Kessmoor keeps to Garrow in a quiet season. A house's page lists the ways to win it over, each going to the real deed.
- v3.0.3 (Renzio, 20 Dec): sieges. Lords at a siege can be sent home or fresh ones called in; a lord only minds a siege past its first year (his own, -2 a season after four). Scouts (20 gold a season) turn a blind relief attack into a season's warning with a choice: meet them with every free banner, or hold your lines (they fight at 80%). Oaths are sacred: a false one is rare (2-17% by nature), proud lords often refuse to kneel at all; the Mind, or a network in their house, tells you which before you accept.
- v3.0.4 (Renzio, 20 Dec): anything busy is not offered for something else (armies at a siege, lords in the field or shut in a besieged keep, keeps already targeted). Children: 18% a season when trying (was 9%), a year between births. Taste notes live in docs/TASTE.md.
- v3.0.5 (Renzio, 20 Dec): the Pillars are earned. Seats Lord 1 / High Lord 3 / King 7; a ceremony (100 gold; one a season until v7.0.0, now as many as there are seats); willing candidates only (bond 40, a lord's opinion 50, 150 renown for strangers).
- v3.0.6-7 (Renzio, 20 Dec): siblings marry, hold keeps and can be knighted; peace has a price you choose (gold, a border keep, a hostage child, a marriage).
- v3.1.0 (Renzio, 20 Dec): ruling as King (summon to kneel, a royal tourney, Wardens of four quarters, royal crises), betrothals and raising a child by hand, the dead in open war after the reveal (terror, dead garrisons, the crusade), making an example of a house / breaking it / giving its seat away. No rival dynasty: the pact is his alone. New module rule.js.
- v3.2.0 (Renzio, 20 Dec): the proving ground (bouts, a summary with what each fighter showed, your own tourney, the ladder; wounds only; the dead fight each other and the living, never you). Seats come next: a seat is fought for only if you allow it, and the winner takes it; a beaten claimant is humbled unless proud, bitter or ambitious. A lord's money: his household eats from his kitchens at home (60% wages), his seat brings ~180 more, bounties are a third of a contract, ransoms after beating a lord's host. Battle odds words follow the chance (Easy 78%+, a new Likely 60-77%), with a warning when an unscouted enemy could break your formation.
- v3.2.5-6 (Renzio, 21 Dec): Hallorans fight only with swords (the house of Lastlight). A squire keeps their real sword rank when knighted into a company (S stays S). The High Lord goal explains itself: any seat counts, the weakest seats in reach first, the kneel.
- v3.2.7 (Renzio, 21 Dec): you place officers yourself (a knighted squire, or Move from an officer page): any company of yours, captain or lieutenant. A house with no keeps or swords left is out of the war.
- v3.2.8 (Renzio, 21 Dec): legendary knights come from great houses, small houses and no house at all (hedge knights), like the Kingsguard. Who you ask follows where they come from.
- v3.2.9 (Renzio, 21 Dec): the realm holds exactly seven legends at a time (on the board, won into your Pillars, in the King's Crownguard; your own squires and you are extra). Everyone ages and dies, Pillars too. The King's guard is the Crownguard.
- v3.3.0 (Renzio, 21 Dec): a better sword lives longer: knights at B, A and S die less often in battle (S about a third as often), never impossible. A refused fight can kill no one.
- v3.3.2 (Renzio, 21 Dec): gold buys gifts for your people (master weapons, armour, jewellery) with real effects. Lords no longer clear trouble on their own land unless you allow it in Orders.
- v3.3.4 (Renzio, 21 Dec): duels should reach their techniques, so momentum comes quicker (start with 1 at C rank, a caught heavy blow is 2) and a parry alone hits a little softer; a trained sword has more health (+3 a rank). Trial by combat comes more often from judging (outlaw chiefs taken alive, a few hearings) but never twice within a year and a half.
- v3.3.5 (Renzio, 21 Dec): a besieged keep's allies at war with you can ride to break the siege, alone or together with its house.
- v3.4.0 (Renzio, 21 Dec): the King's Eye. A King watches a lord who grows too strong: a meter fed by strength against the crown's and by what you do, eased by the crown's good opinion. It escalates in steps you can always answer (an envoy, demands, schemes without war, a summons); open war only comes if you refuse the summons. Never for a new lord, never from a weak King.
- v3.5.0 (Renzio, 21 Dec): the Hollow board, a ladder of six fights for a necromancer that pays in the dead's currency (bodies, ghouls, a death knight, star iron shards, the way to a sovereign), never gold. Iron stays rare (two shards a generation).
- v3.6.0 (Renzio, 21 Dec): every King has a temperament (just, weak, grasping, cruel, mad), the realm's discontent follows it, and a bad King can face a rising you join, lead or oppose. Turning on the crown is judged by your cause: only what the realm can see counts (his temperament and wrongs, claims, the dead walking, your own name), never your secret reason.

## Money and power (v5.2.0; Renzio, 22 Dec: "named people, real leverage, defaults and consequences that can outlive a ruler, with no endless money")
- **Gold buys people, not more gold.** Lending earns next to nothing on purpose. The return is a man who can't afford to fight you, a voice, a marriage, a friend inside somebody's walls.
- **Costs grow with the town; income isn't cut.** Fixed prices against growing rents made a mine or customs house repay in one season. Now anything that multiplies rents costs about six seasons of what it adds. Great works cost 30% of a rich town's steady rent for six seasons and pay nothing back in gold.
- **Granting a rich keep hurts, and is worth it.** You lose most of its rent. By the sword you get every man, better armed; by the purse, gold and half the men; by the blood, a family that stands by your heir. Everyone who serves you sees what you gave away.
- **Halls open scenes, not bonuses.** About one a year, always with a choice and a name.
- **Never invent a past.** Stories use people and deeds the save really holds; otherwise the stranger says nothing about it.

## Painted from the record (v7.0.0; Renzio, 23 Dec 2026)
- **A picture says only what the save says.** `facts.js` is the one door between the game and its pictures: painters get plain facts, never the save, and nothing a player couldn't know. A battle's film is told from its record; where the record keeps nothing, there's no film.
- **Pictures never hold anything up.** They're painted in short steps when they're looked at, over the drawing that was there before. If one fails, the drawing stays. One setting turns them off.
- **Text first.** Every picture has words for somebody who can't see it, and no fact lives only in a picture.
- **One line of memory each.** Everybody keeps a page and one sentence. The chest holds one thing for each of your line, chosen by rule from something that happened. No slots, no bonus.
- **Who comes next.** Children and their children first, always. Then a brother or sister, by the law of the house. The pact goes sideways only to somebody who knows the secret and descends from whoever made it.
- **Wealth at the end of a reign** can go into things that last. None of them pays, and none is asked for.


## Fewer words, and moments that count (v7.8.0; Renzio, 26 Dec 2026)
- **A page has one job:** what matters now, then what you can do. About 90 words in view, 120 for the Chronicle. A line nobody needs is removed, not folded. Costs, risk of death and what can't be undone always show before the tap. Scenes, letters and voices are the game; they stay.
- **Each loss belongs to its story.** A friendly fight costs a wound and a little renown. Serious ones say what they could cost before you say yes, and nobody pays who wasn't there.
- **Big news gets its own page, once, when it happens** (`tidings.js`): people you're close to, land, crowns, wars, named blades. Several in a season share a page, the worst first. Everyday things stay in the news.
- **A weapon says what it is and how good it is by its shape**, not only its colour.

## Whose realm it is (v8.3.0; Renzio, 27 Dec 2026)
**Whose.** A region has a leader, a holder of its capital, lords each sworn to somebody, and somebody who'd command in war. They used to be worked out in a dozen places, not always alike; now there's one answer to each (`whose.js`), and the region's page says all four. So you can lead a region from your own keep, by its lords' word, while somebody else sits in the capital, and friends there can swear when you ask them to. Nothing changes hands by itself.
**The lord above you** (`liege.js`) has a face: what he's like, what he wants, what he thinks of you. You find it out by going to see him. He asks for things, and there are several ways of not being his man any more.
**Living houses** (`houses.js`): most news about houses was war. Now one or two stories run between them at a time, in steps, over a year or two, and sometimes one comes to your door. What you did is kept on the house's page, and their next ruler begins from it.
**What holds him up** (`holds.js`): gold, lords, family, and the King's favour, each a plain word with a reason, read from what's really happened. You see what you've found out. One plan at a time; careful men mend twice as fast; what he found out makes the next harder. With three gone you can go and talk to him: he may kneel and keep his castle, hand you the keys, fight, or go to the King, and the button says which. Or you can help him eat his supper. You stand on the same four things.
**The world notices** (`noticed.js`): once he's somebody, people behave as if he is, always over something that's really in the save. **Being rich**: a feast, a picture of a battle, somebody's gift, an old grave, beside what already lasted. No upkeep, no profit, no need.

## Pillars for life, and beasts in battle (v8.2.1; Renzio, 27 Dec 2026)
**Pillars.** Somebody who'd die for you doesn't leave over a mood. A Pillar swears for life (`court.js`, `depth.js`), and from then on no flaw, quarrel or low opinion makes them go. What used to be a threat to leave is now something they say. They can die, you can send them away, a zealot who already knew can keep their word, and somebody past sixty can ask to stop. Anybody who left can be won back, once you've something to say to them.
**Beasts.** The odds used to count what came out of the Hollow only as men. Now (`beasts.js`, `C.BEASTS`): fear is of what came; a great beast breaks a part of one line, by its own way of doing it (looking, flying, ramming, coming up from below); the greatest of the named dead break a piece too. It counts for less against a bigger host, hardly at all against the Gloam, and it shows on the table, in the record and in the odds. It costs mana by size, everybody who lives has seen it, a hurt beast is out for a year, and a host that has heard of yours comes ready for it.

## The First, and a chance at every rank (v8.2.0; Renzio, 27 Dec 2026)
- **Somebody dead with a name stands beside you from the start.** Not strong: company. There's one, he can't be lost, and he outlives you. Five more are kept close; the rest are an army.
- **The dead remember only what's written.** Ask them about a ruler and they answer from the Chronicle, or say that they weren't there.
- **The Hollow is somewhere you go.** An evening there is the same one evening you'd have at home. Powers used for fun are free, pay nothing and change nothing.
- **A chance at every rank he earns, and it always comes.** What it is and how it ends isn't fixed: a trouble, a person, an overlord, a sort of King and a house in need are put together for each life. They cost no action and arrive in the middle of what you were doing. Nothing you do there makes the climb quicker or slower.
- **Somebody in danger can always be got out, and it costs something.** With powers it's cheaper, and somebody may see. Leaving them is a choice too, and it's remembered.
- **Kings choose between two places, and somebody pays.** What was said, what was chosen and who paid is kept (`s.opn.dl`). Neither answer is the right one.
- **An old save keeps the past it has.** Nobody's put into it that you'd have had to meet.
- **You can follow one life at a time.** What you hear is true. When they die you're told where, and raising them costs what it always did.
- **Most places people talk about are ordinary**, and still worth the ride. None comes round twice. The strange ones are rare on purpose.

## Friends, lords and heirs (v8.1.0; Renzio, 27 Dec 2026)
- **Friends before vassals.** A lord has one lord. Until that can be you, he's your friend: he sends men when asked, writes what he hears, and keeps paying the other one. He swears out loud when you hold his region's seat or the crown, when his lord's house has fallen, or in a war between the two of you, where each friend chooses by his bond: join, stay at home, or fight you, and the page says which beforehand.
- **Fear isn't friendship, and the Mind isn't either.** A threatened lord does as he's told while you're three times the stronger. One held by the Mind is yours, and looks like his lord's.
- **His lord is a person too.** He finds out only when somebody could have told him, and answers in his own temper: a friend is hurt and asks to your face; others warn, demand, take a son as a guest, offer more, or march if they've real hope. What it costs is always on the button.
- **The day they swear is one scene, all together.**
- **A bond is read, not guessed.** Six steps, one word, and what that step does. The page behind it says yes, maybe or no to fighting for you, about how many, who never, what's in the way and what would help.
- **A family is what was there yesterday.** Nobody arrives half grown.

## The dead and the living (v8.0.0; Renzio, 27 Dec 2026)
**The dead are always yours. The living are the ones you answer to.**
- **No loyalty for the dead.** Nobody raised refuses, sulks or turns. They keep their voices, opinions and quarrels with each other: that's character, never disobedience. Somebody close to you in life rises a little stronger; nobody rises weaker for having hated you.
- **Two kinds of death.** In battle nobody is asked: you find them on the field, and that's the moment. Slowly, you can sit with them and ask. Whatever they say they serve completely, but anybody living who heard the answer remembers it.
- **Whoever reacts is somebody real**, already in the save, who could really have seen it. No living witness got away: suspicion doesn't move.
- **Unfair, never free.** Every new power costs mana, is rare, and depends on who saw. Arise is once a battle and never over the dead. One cold lord at a time and never the King. A dead king speaks for you once in a life.
- **The body can't lie, and proves nothing to the living.** It says only what's true in this save, or that it doesn't know.
- **The silver explains, it never pays.** The gold a rich lord has came from what the game already pays him.
- **After the reveal there's still a price**, in what there already was: infamy, favour, lords' opinions, wars. A league always has a named leader, a reason true in this life, and real hope of winning.
- **After death you can get up and serve your heir.** One undying at a time, the pact stays in the blood, and the last battle is the last.
- **All of it can be left alone.** A life without the dark arts never sees a word of it.

## Lords who can count (v7.12.1; Renzio, 27 Dec 2026)
"Proud lords aren't stupid." A lord with 3,500 men used to rise against 134,000. Now he rises with friends, while your army's away, or while you're losing a war, and you're told which. Otherwise he shuts his gates and dares you (no tribute, no men, until he thinks better of it or two years pass), or finds a bigger house to hide behind, and taking him back means facing them. Each is one scene with a soft answer, a hard one and leaving it be, and none is free. A doomed rising still happens, about one time in twenty: some people are like that.

## Bad blood, and more reasons for war (v7.12.0; Renzio, 26 Dec 2026)
- **A quarrel is a person.** One lord or one head of a house drives it, with a temper (proud, hot, cold or merry) and sometimes a point, and the point is only ever what the record shows. When they die, their heir may carry it on or be sick of it.
- **It climbs one step at a time:** something small, then riders or rumours, then a glove or a letter, then counting men. Every step can be answered softly or hard, and what works depends on who they are: laughing ends it with a merry one and makes it worse with a proud one. It's never both free and certain.
- **Nobody comes without saying so first.** The last step always gives a season or two. No two new wars in a year unless they're allied, a year's peace after one ends, and nobody starts one in mourning, under a new ruler, or against a sellsword.
- **Every war of the realm's own is over something** (`sparks.js`): hunger, a broken wedding, a child who died in somebody's care, a murder blamed on the wrong house, two heirs and one chair, a house grown too big, a king nobody's afraid of. The game says what. You can stop it, take a side, profit or leave it.
- **One telling each.** These start the wars, risings and leagues the game already had. When the throne's empty it's still the one war of succession; now each house has its reason for whom it follows.

## Allies who march with you (v7.11.0; Renzio, 26 Dec 2026)
- **You can ask, and you know before you ask.** Who might come, about how many, how likely, and what they'd want. Opinion, blood, a shared enemy, trouble at home and what you've done for them before all count. A no has a real reason, in their words.
- **They're people, not a number.** One grown member of the family rides at their head under their own banner. If they fall, their line changes and whoever you married from that house grieves. Put them in the worst of it again and again and the family notices.
- **It goes both ways.** A house you've called on may call on you, once a year at most. A broken promise is remembered.
- **Wars stay as hard as they were.** Friends are at most a third of your own strength (family up to half, and never over half together, since v7.12.1), and other houses call theirs.

## Faith and an oath, and a weapon each (v7.10.3; Renzio, 26 Dec 2026)
- **At 80, people stay.** Whoever is that close keeps your secret for certain, believer or not. A believer pays for it: a scene where faith and oath pull against each other, and one thing asked, that your own dead stay buried. You can say no. Told by you it's easier (+4) than found out (−6). Breaking your word costs 40, and the button says so first.
- **Never a sudden betrayal.** If a believer who stayed ever falls below 50, they come and say so, and give you a year. Then they ask you for a reason, with the chance shown, or you can let them go with your secret safe.
- **A legend's weapon is a character.** Shape before decoration: a sea raider's broad blade, a warden's needle with a lantern in the pommel, a hedge knight's patched and rusted sword. Real medieval parts, no glow. Made legends draw from a pool of parts, always as unlike the living as possible.

## The lesser houses (v7.10.2; Renzio, 26 Dec 2026)
"The great houses are easy to find on Realm → Houses, but the smaller ones are very hard to find." One card under the great houses, a fold for each region, his own first and open. A row is a keep and who holds it: shield, family, keep, swords, the shield of whoever they're sworn to, and one tag at most. It's read from the land each time (`lesser.js`), so it can't fall behind. It never says a lord is unhappy with somebody else unless he's been read within the year. "Houses here" on the map opens this list; there is no second one.

## The dead as killers (v7.10.1; Renzio, 26 Dec 2026)
- **They don't sleep, breathe, tire or talk, so they're the best quiet hands there are.** A shadow first, better with every rank of necromancy; then fallen legends and old death knights; one raised last week is middling. Any of them beats an ordinary living agent. A Pillar by the sword is still the surest, and never quiet.
- **One table for every killing** (`C.DEAD_KILL`, `deadKill` in shadows.js), for an heir, a lord or the King. The one exception is the Envoy's master's own errands, which keep the old odds: your lords are in no more danger than they were.
- **It's paid for before and after.** Great blood costs more mana (40 for a shadow, 50 for the King; the dead 60% of it), and that's what keeps killing from being the best way to every seat. A body with frost on it is magic: +10 suspicion, −12 with the house, and it sends for priests. Behind blessed doors the dead are 25 points worse for eight years; the living aren't. After two deaths somebody starts to count. Frost leaves nobody to name, until people already suspect you (25); then they look at you first, so keeping your name quiet is worth something. A husband or wife who knows what you are works it out sooner. If killing ever wins too many seats, raise the price, not the odds.
- **An errand keeps the chance it left with.** What happens at home after they've gone doesn't change it.
- **Quiet and loud are two numbers.** Somebody loud goes in your colours, and the game says what that can start before you say yes.
- **Two people, one name:** brothers and sisters of a great house never share a first name. In an old save, the one nobody has ever had anything to do with gets another. If in doubt, nothing happens.

## A claim by blood (v7.10.0; Renzio, 26 Dec 2026)
- **A marriage into a great house leads somewhere.** Whoever you or yours marry keeps their own place on their house's page, and it goes to their children. The line is the game's own, written out: next in line, and where yours stand.
- **An old marriage is put exactly where its own words say.** Name, age and everything else stay. A niece is a niece: nobody is invented to bring her closer.
- **Four ways, none quick:** wait; ask somebody to step aside (settled once, rarely yes, never cheap); be kind to a child in front (guardian, or a promise for when they're both eighteen); or kill. Nobody under eighteen is ever a match or a target.
- **One death is bad luck. Three aren't.** Each costs more with the house than the last, they guard their own better, and somebody starts to count. Proof means a price, a place in the line, a trial or a war. A shadow leaves no name, only a cold room.
- **It's somebody's family.** What your husband or wife does about it depends on who they are, what's between you, and what you say. No answer says what will happen.
- **The seat comes with a choice, not a region.** Each lord of the house answers for himself by the rules that were there. Whoever was passed over remembers.
- **Two bloods show:** on the shield, the tree and the page of a life.
- **Other houses inherit from each other too,** when the next in line married away. Rarely.
- **Measured, not guessed** (`tools/claimsim.js`): it has to stay slower than a war and never the way to win every house.

## Winning a lord, and finding his castle (v7.9.2; Renzio, 26 Dec 2026)
- **One lord, one page.** "Win Lord X over" gathers every way there is: an audience, an agent, his rising, gold with his keep as pledge, the Mind, and for a king the whole house on its knees. It shows only what applies, what each costs and its chance, greys out what's close with the reason, and never says a word about the dark arts to somebody without them. It has no rules of its own (`win.js`): the numbers come from the pages it opens.
- **What matters most comes first:** how he feels about his own lord, or "Read him first".
- **An action belongs on the page of the person or place it's about.** Before adding one somewhere else, put it there.
- **The map's places are drawn, its country is painted.** Pale stone, a dark line, a shield at the foot of the wall. Castles before hills, seats before keeps, yours before anybody's. Close up the painted castle comes back, with the same line round it.

## Graves, a season's health, and the old smiths (v7.9.1; Renzio, 26 Dec 2026)
- **Nothing rare is lost for being one rank short.** A great beast's bones stay where it fell, trophy taken or not. The greatest of your own dead, a husband or wife, a tide's general and a beaten sovereign wait too, for as long as you were short of the art, mana or dominion. A choice you made (let them rest, a roll that failed) still stands. Raising later costs the same and pays nothing again.
- **The hunt says what raising takes** before you ride, to somebody who can raise the dead. Nobody else ever hears of graves.
- **A season gives your health back, up to what your wounds allow.** Mana is still half, so magic costs something. Rest is for wounds: it always closes one, fills both and quiets suspicion. Going hungry still takes 5.
- **Hardy** keeps its health, quicker wounds and lower risk of death; a lost fight leaves a hardy hero without a wound one time in four.
- **Master plate can be a master smith's, a Halloran's or the first smith's**, at one price and one strength. Star steel is a finish only he makes. While the secret holds, his name is on your own page and nowhere else.
- **Gold follows the work, iron follows the blade.** A two-handed longsword is 1.25 of the price, a greatsword 1.4, an arming sword 0.85, a dagger 0.8.

## Your arms and armour (v7.9.0; Renzio, 26 Dec 2026)
- Steel you own is a thing, not a number, but the number still decides strength, so no save moved. Only master-forged and better is worth a place on the rack.
- Three ways to fight one-handed or two, each best at something: a shield is hurt least, a greatsword hits hardest, two swords end it soonest and are the worst at stopping a heavy blow.
- Best gear has a look you can choose, by picture. The smith's choice is always there and always good, so nobody has to.
- What you wear in the dark is what you own, changed. While it's a secret it says nothing about you; once it isn't, your sigil is on it in old red.
- The proving ground has two fields. Somebody living only faces the dead if they know, or everybody does, and may say no.

## The night (v9.1.0; Renzio, 28 Dec 2026)
- By day you're whoever your title says. By night there's somewhere to go, with nobody's leave: the same painted map, dark, with at most six lights. A light is something real in the save, it's finite, and when it's done it's done.
- The first ride of a season is free. More take an ordinary action; small and near ones never do. Mana, wounds and distance are the limits; nobody's tired, and nobody loses anything by staying in.
- You can go without a single living man, and say who comes: nobody, the First, a servant, the Order, the ones you choose, or everything. One good sword does a great deal against a few and nothing against thousands.
- Gold was somebody's before it was yours. A chest's size comes from who had it, how long and where, and small takings are never a question.
- The Warden of the Night becomes what he does. No score is ever shown: only what people say.
- A camp's words are chosen when you arrive and not used again until most of the others have been, because somebody who loves this will stand outside three hundred of them.
