# 6.0 The Living Realm: roadmap and acceptance

Public-safe version of Renzio's 6.0 brief (23 Dec 2026). The full brief is private: never commit it, quote it or attach it. Reference release: v5.7.0 (`83ecbac`).
`[x]` done, evidence named · `[~]` built, checks open · `[ ]` not started. Tick a box only with evidence beside it (a test, a numbers file, a played reign). `NOW.md` holds the exact next action.

## The vision
A ruler who has everything shouldn't feel powerless, a small lord shouldn't have to attack neighbours to get on, and "Next season" shouldn't be pressed in the hope that something happens. Rise through a society, enjoy the power you earn, unite people who have their own reasons to believe or doubt the Gloam, and remember who came when you called.

**The four questions at the end:** Can I become influential without stealing a castle? Would I choose to spend a peaceful evening here? Do I know why my neighbour drew a sword, and why another put his away? When winter comes, can I name who answered, and what we did for each other?

## Standing rules for 6.0
- All of A to F is approved. No reviews or playtests asked of Renzio on the way; he plays one finished candidate. Park anything that needs his approval and carry on.
- `development` only. Nothing goes to `main` and nothing is deployed (previews included) without his "push it" for that exact version.
- Ask before: changing the game's identity, removing a favourite, leaving his preferences, major art.
- Keep: manuscript look, offline saves, original names, fast early climb, control over who goes where, decisive victories, wealth from good rule, quiet years. General prices and income untouched.
- Never: enemies scaled to the player, compulsory chores, new currencies, universal relationship meters, a hobbies dashboard, weakened tests, edited fixtures.
- Small checkpoints with `relay.sh save`; save before long tests; confirm it reached the remote.

## A. Keep the realm alive (political identity after a coronation)
- [x] A1 5.7 coronations reproduced from identical pre-crown saves; per-house and per-keep comparison kept (`tools/crowncheck.js`) · *62 fixture realms, 5.7 baseline: houses with land 7 to 0, fosterage 7 to 0, trade 4 to 0, credit 7 to 0, the realm's fight 114 to 90*
- [x] A2 Every use of house holdings and strength classified (outside land / affiliation / standing / may do this), indirect wrappers and direct liege checks included (`docs/shared/HOUSE_USES.md`) · *HOUSE_USES.md*
- [x] A3 `liege` still means command and collection; `houseHoldings` and `houseStrength` are NOT widened (a trial of that made subjects into repeat war targets) · *crowncheck check*
- [x] A4 A knelt house keeps its voice: contacts, credit, marriage, family, court, disputes, warnings, northern belief; age, kinship, captivity, legitimacy, secrecy and war limits still hold; no house counted twice; none raids itself; a rising changes status before anyone is a target · *`tests/standing.js`*
- [x] A5 Origin of every keep recorded at future transfers; unmarked transfers explained (seats and the crown's keeps); old saves repaired only from corroborated evidence, otherwise unknown; no invented heads, no revived dynasties · *keeps marked, 11 old crown keeps known and 11 left unknown; a head who kneels at the seat is sworn (`tests/cause.js`)*
- [x] A6 Repair safe on repeated load and export/import; schema 2; previews change nothing and use no random numbers · *`tests/standing.js`*
- [x] A7 Same king, same moment, both versions: rents, dues, answering banners, command unchanged. **Fail:** a fall over 10% in income or banners for any matched king without a recorded player cause · *`crowncheck check`: 62 realms, nothing moved*
- [x] A8 Crowning a convinced coalition no longer erases belief or its men on the field (real battle contribution, not only the forecast); sceptics, no houses, changed heads, mixed loyalties, no-magic ruler tested · *`tests/standing.js`; fight 114 before and after*
- [x] A9 Politics still there after a succession and ten years · *50 crowned lives played on, median 37 years, 41 with a succession: 5-6 houses with a voice (5.7: many 0), wars 26 against about as many*
- [x] A10 Cases: old kings, new crowns, inherited, lent, refused, restored, broken houses, dominated lords, mixed holdings, vacant seats, defections, stale choices, saves mid-event · *`tests/standing.js` (18): a refused crown, one handed back and taken up again, saves in the middle of a scene; a royal head whose hall goes with the crown lives as a guest and keeps their voice*

## B. A believable rise and a reason for war
- [x] B1 Every road to Lord, High Lord and the crown audited, with rank hints and what AI lords want · *every road written down below; hints on Home and the "Win land" and "High Lord" pages name them all; `tools/ways` figures in B12*
- [x] B2 Regional authority with one ancestral keep: commission, service, sworn support, succession, marriage claim, patronage, prosperity, arbitration in believable combinations; the seat's family stays; the page says who must be persuaded, why they agreed or refused; a hostile crown can be got round. Two different peaceful careers and one conqueror shown by play. Serving, kingmaking and refusing stay good lives · *`region.js`, `tests/region.js`: the province's lords, the Crown, the house in the castle, a will or a child heir, those who came back from the north, or holding most of it*
- [x] B3 Hostility, recovery, inheritance and rising audited: lasting identity apart from resentment at being forced; kept promises, fairness, free ties, time and new generations heal; cruelty keeps it alive; no gift routine · *`standing.js`, `cause.js` (kneelSore, risings), tests in both*
- [x] B4 Every war has a recorded incident, cause, instigator, aim and settlement, known or hidden until revealed; no size-only hostility, no first-neighbour picks; truces and allegiance respected · *`cause.js`, `tests/cause.js`: a cause is written before every war, checked over all sources; gold wars ask first*
- [x] B5 An overwhelming host can win terms without a battle; mediation, neutrality, petitions, restitution offered where they fit, never a fixed sequence; a restored claimant isn't treated like a seizure; peace says why it held · *the host in the valley, quarrels, leagues, the shield; peace keeps what made it*
- [x] B6 Matched cohorts against 5.7: Lord near season 28; Lord to High Lord within about 20% between peaceful and military medians; not reached by slowing conquest. 40 peaceful seasons need no upkeep ritual; a cruel ruler can cause a rising; a much weaker neighbour has something better to do than die. Wars reported by cause and strength · *`tools/cohort.sh`, 32 lives a row, usual start: marches 22 seasons from Lord to High Lord, never marches 19 (5.7: 54 and 73). Random start is wider: a conqueror who never helps a neighbour 39 to 76, one who does 21, a peaceful one 31 to 33 (5.7: 88 and 95). 267 wars against 34 (9 begun by the peaceful ones). 40 quiet seasons, the cruel ruler and the weak neighbour in `tests/cause.js`*

### Added by Renzio, 23 Dec (after a joint review by Astra and the Claude director)
Principle: **power does the deed, people decide what it means.** Protect the one pact, secrecy, earned superiority, careers with no magic, and freedom. No universal magic button, compulsory supernatural path or new meter.
- [x] B7 Lordship without the summons war: one shared way land is granted or recognised (service, patronage, tournaments, marriage, inheritance, a debtor's thanks, purchase, heroism). Conquest and the summons stay. Peaceful roads don't need 500 men or a big battle. Everything that assumed `landWon`, `vane_war`, a patron or an army is checked · *`grants.js`: one gift, seven roads (service, kin, lists, marriage, heir, debt, a village); `tests/grants.js`*
- [x] B8 High Lord also by inheritance and by service against the Gloam where it fits; the reported lead of the peaceful road looked into, without delays and without slowing conquest · *`region.js` "kin" and "north"; conquerors were stuck because holding most of a province counted for nothing: "sword"*
- [x] B9 Powers that exist already used in politics, people, war and money, as different solutions with real consequences (the dead guard a road unseen, the Mind learns a motive, the dead tell what they knew, a feat earns a patron). No flat magic bonuses · *land errands, five province troubles, quarrels: each does the deed or finds something out, none raises a chance*
- [x] B10 No suspicion without plausible evidence, a witness or a discovery. Raising the dead after a battle no longer always has a witness. A public deed can be honoured without showing how it was done; masks and anonymous help still work. Concealed, witnessed and found out later are each tested alone · *`traces.js`: seen, unseen, found later, each tested alone; fights with nobody watching no longer count as witnessed*
- [x] B11 The Founder: an empty lordless place, its first people chosen, one real threat beaten (by ordinary or other means), named, and held lawfully. Short. Its founding is remembered for generations. No upkeep chores, no new keeps on the map · *the chimneys: 3 kinds of settler, 6 ways past the riders, 4 names, 3 first buildings; `land_day` years later*
- [x] B12 Shown: at least three different roads to Lord, one of them a life with no major battle; Lord still near season 28 under comparable play; old saves and favourites unharmed · *12 lives on each road alone: marriage 12 of 12 (median season 30), a village 11 (24), a keep asked for 11 (24), tournaments 9 (22), a debt 10 (26), war 10 (28), anything without magic 11 (26). Nine of 12 became lords with no fight over 150 men (28)*
- [x] C5 Powers used where they fit in kingship, royal authority and relationships
- [x] D7 Tournaments lead to patrons and land; founded homes remember their beginnings; powers reach into personal life where it means something · *a boon at the lists can be land or a patron (`tests/grants.js`); a founded town remembers its first people (`founder.js`); the Mind at a child's bedside or in a rider's eye (`tests/hearth.js`, `tests/lists.js`)*
- [x] E8 Bargains, domination, secrecy, the Envoy and other powers touch pledges and the Gloam campaign by their known rules; no automatic punishment, and loyal service still counts · *`tests/pledge.js`: a yes from the Mind isn't a promise and may wake up; the dead beside the living or by the river; the proof the Envoy showed counts for belief; loyal men still count*

## C. The first eight seasons as king
- [x] C1 A coronation changes at once what can be started: people of standing, old rivals, companions, family, northern contacts; authority and outstanding promises shown in existing screens
- [x] C2 Power used for pleasure, loyalty and policy (raise a companion, settle a feud, recognise an heir, reward an ally, ask for a visit); at least one brings an answer from somebody whose life changed
- [x] C3 An early way to prepare the North, if the character knows enough
- [x] C4 Feared, beloved and borrowed crowns play differently; voluntary acts have visible things coming; no permanent queue

**GATE 1 (after C) and GATE 2 (after E).** Five kings (beloved, feared, lent crown, conqueror, peaceful rise), eight seasons each, on the phone screen, with player knowledge and nothing switched off. Per season: what was wanted, chosen, changed, why the season ended. **Fail:** more than two empty seasons in any eight, or reigns that are interchangeable; an interruption doesn't rescue an empty season. Fix, replay, recheck the others; no D until gate 1 passes. The reviewer must not be the builder; if none is available, say "self-review" and leave independent review open as a release blocker. Logs: `docs/shared/GATES.md`.

## D. People, home and tournaments
- [x] D1 About a dozen real people in focus across war, court, visits and home, acting now and then for reasons you can follow; no second roster · *`hearth.js` picks a dozen out of the people you already have, from more than one part of a life; `tests/hearth.js`. It adds nobody: every one of them exists somewhere else first*
- [x] D2 The ancestral home is recognisable: residents, trophies, remembered feasts, works, losses; a few pleasures, some with no reward · *`tests/hearth.js`: the kitchen door with heights on it, a name on a bench, what's on the wall and only if it happened, leaving the first keep; the fire pays nothing*
- [x] D3 A tournament career, local field to royal lists: enter, host and enter, watch, back others, found a yearly one; age, regency, wounds, captivity honoured · *`lists.js`, `tests/lists.js` (25): fields in spring, summer and autumn, hosting, a day you found yourself, an heir who rides, a closed helm, growing old and giving it up*
- [x] D4 One named field, true brackets, honest byes, one set of results and prizes across `depth.js`, `yard.js`, `duel.js`, royal events and the legends; safe mid-round saves · *`tests/lists.js`: one field and one bracket for every tourney, somebody unopposed where the numbers don't come out, nobody paid twice, closing the game between two passes loses nothing*
- [x] D5 Joust (timing, commitment), duel (technique), melee (place, stamina, allies) differ; quick finish for dull rounds; stronger fields, never scaled to the player · *`tests/lists.js`, `tools/listsim.js`: reading a rider pays, the melee is everybody until it isn't, a quick finish; the field never looks at how good you are*
- [ ] D6 Visits by invitation, routine news batched; fewer unasked scenes and four-in-a-row chains than matched 5.7 reigns, with no warning lost

## E. The council, the Gloam and the dawn
- [x] E1 A Great Council can be called, backed or swayed as king, High Lord, guardian or royal friend; other roads for those who serve, refuse, lack magic, come late or don't unite everyone · *`pledge.js`, `tests/pledge.js`: a crowned head (or one holding it for somebody), a High Lord, a king's friend, anybody known for having fought there, or a Hierarch who owes you; or go and see one house a season with no council at all; or nobody*
- [x] E2 Belief, will and means are separate; each house is its own negotiation; part agreement is usable; nothing secret leaks · *`tests/pledge.js`: belief, goodwill and means are three things; seven houses, seven voices; nothing about the pact until you give it*
- [x] E3 Each pledge: who, what, where, when, conditions, how it could fail; uses existing reserves, convoys, laws and keeps; not counted twice; shown on the map · *`tests/pledge.js`: who, what, where, when, for what; counted once; tents on the map; men at a keep are behind that keep's wall and nowhere else*
- [x] E4 Heirs inherit or renegotiate; betrayal and real inability differ; a remedy where one exists; what reached the front, and what it changed · *`tests/pledge.js`: a friend's heir keeps it and anybody else's wonders; broken by what you did is told apart from what nobody could keep; a stuck rider asks once*
- [x] E5 The dead in open war and the reveal extend what exists; one pact; a well-prepared realm can win with ordinary means · *`tests/pledge.js`: shown, or found out, or never known; no power and no pact still has everything that matters. `tools/campaigns.js`: a realm asked in time wins with ordinary men*
- [x] E6 After: who came home, who is remembered, rewards, forgiveness, rebuilding; part victory, defeat, recovery, peace · *`tests/pledge.js`: the list is read, somebody's in a doorway, and who came is remembered next time; losing keeps and winning them back in `tools/pledgesim.js`*
- [ ] E7 Contrasting campaigns run, and changing one earlier decision changes the campaign; gate 2

## F. Whole, edited, ready
- [ ] F1 Two whole critical lives, nobody to aftermath and succession, plus a long reign; played, simulated and inspected reported apart
- [ ] F2 Full gate, 66 saves and new king saves, reload/export, transitions, deterministic comparisons, 480+ lives, 8,541+ taps, 50+ pacing lives, offline, update; 360/375/390 px
- [ ] F3 A reviewer who didn't build it tries to reject it on the original complaints
- [ ] F4 Every line here matched to code and evidence, omissions and reasons named
- [ ] F5 One short spoiler-light report with a private way to play it, then wait for "push it"

Out of scope: heir adventures, naval travel, more holdings, map replay, major visual changes.
