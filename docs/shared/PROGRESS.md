# Progress

`[x]` done and tested · `[~]` built, checks still open · `[ ]` not started. Edit lines, don't rewrite. Version labels are milestones, not promises. The queue below is Codex's plan; older material inside a later milestone may already have a first version, so check before building it twice.

## Released
- [x] **5.0.0**: honest actions and battle counts, minor rulers and inheritance fixed, portable saves, the Home seal, oaths that outlive their maker, winter petitions, regents who teach, royal service, northern aid, War and recruiting controls, searchable history, first phone redesign.
- [x] **5.1.0**: seasonal woodcuts and heraldry, atlas lenses, Chronicle filters, grants by a child ruler, apprenticeships, a captain's company record surviving a land grant, disputed successions, postwar audience, hall endowments, the Wolfgap follow-up, inherited claims, royal guard roster.
- [x] **5.2.0**: next season in the Treasury, rent works priced by the town, grant terms, the book of debts, great works and hall customs. Full gate and `tests/upgrade.js` (5.1.1 to 5.2.0) passed.
- [x] **5.3.0 to 5.6.0**: released together as 5.6.0 (`72a8d24`), 22 Dec 2026.

## 7.0 (released as 7.0.0, 24 Dec 2026)
- [x] Ground: 6.0 reviewed by a session that built none of it, its findings mended, the numbers to beat written down (`BASELINE7.md`).
- [x] The family record (`family.js`): everybody once, for good; old saves filled in only from what they hold. A brother or sister may inherit (`BL.nextInLine`).
- [x] The painter: brushes, a service with short steps, a cache and a way back, the Pictures setting (`tests/painter.js`).
- [x] Weapons: every kind, every great blade and everything forged, painted; marks with a line in the record; the larger view; gear icons (`art-arms.js`, `art-smith.js`, `art-steel.js`, `facts.js`).
- [x] The realm map: painted land at four zooms, rivers and wild places named, war, season and the Gloam on it, what happened where, and standing on the ground at any place (`atlas.js`, `art-land.js`, `art-seats.js`, `art-ground.js`, `marks.js`).
- [x] Battles: the field on the battle page with the orders on it, a film of every battle told from its record alone, siege walls, the Chronicle's old battles too (`film.js`, `art-field.js`, `stage.js`, `tests/battle.js`).
- [x] Home: a painted room for wherever you live, read from the purse and the keep; mourning; the travelling chest; the family tree and a page a life; what lasts, for late wealth (`art-rooms.js`, `keepsake.js`, `ui-family.js`, `lasting.js`, `tests/homeart.js`).
- [x] Ceremonies and sound: nine moments of a life painted from its own facts, the whole page the first time and a strip after, one tap and never a timer; the sound of a place, made in the browser, a few seconds at a time (`moments.js`, `art-rites.js`, `ui-rites.js`, `tests/moments.js`, `tests/ceremony.js`).
- [x] The quiet pass: the consistency hunt and its checker (`HUNT.md`, `tests/truth.js`, `tools/truthcheck.js`), scenes that wait in the report (`tests/quiet.js`), three lines that open what they're about, more tellings, every page of every save in a screen and a half (`tests/length.js`), finger room, painted menu, first and last pages (`tests/polish.js`), the look of the same thing (`VISUAL_SPEC.md`).
- [x] Release candidate: full gate clean, upgrade from the live 6.0.0, documents
- [x] Independent review by somebody who built none of 7.0, and what it found is mended (`HUNT.md`)
- [x] Renzio said "push it" for `d16989e`, 24 Dec 2026: released as 7.0.0
- [x] 7.0.1 (built 24 Dec 2026, released with 7.6.0): the throne page, executed kings, the empty throne, one age a person (`tests/repairs.js`)

## 9.1.0 (finished 28 Dec 2026, not live; the brief is private: ask Renzio)
States: not started, in progress, built (works, light checks pass), checked (seen happening in play; after milestone 5).
**M1 Alone**
- E1 readiness fixed: checked
- E2 how it grows: checked
- E3 the mask teaches too: checked
- E4 massacres unchanged: checked
- A1 doors open: checked
- A2 who comes: checked
- A3 one-man war: checked
- A4 who holds it: checked
- A5 small groups: checked
- A6 quick wins: checked
- A7 fair danger: checked
- A8 going down alone: checked
- A9 being caught: checked
**M2 The night**
- N1 the map: checked
- N2 real lights: checked
- N3 tap and ride: checked
- N4 how I hear: checked
- N5 how often: checked
- N6 finite: checked
- N7 camps: checked
- N8 as who: checked
- N9 old deeds: checked
- N10 before land: checked
- G1 real chests: checked
- G2 Corran: checked
- G3 where is it: checked
- G4 what I do with it: checked
- G5 things beat gold: checked
- G6 wealth isn't witchcraft: checked
**M3 The mask**
- P1 the name: checked
- P2 choosing it: checked
- P3 three secrets: checked
- P4 no numbers: checked
- P5 becomes what I do: checked
- P6 the double: checked
- P7 the hollow tree: checked
- P8 the one I saved: checked
- P9 others in masks: checked
- P10 the King's errand: checked
- P11 after me: checked
**M4 Castles and keeping**
- C1 nobody's castle: checked
- C2 rescue it from myself: checked
- H1 the shelves: checked
- H2 the sealed chest: checked
- H3 lost and found: checked
**M5 Finish**
- full gate: checked, run once, on `2259a18`, with `talecheck`: 65 phone tests, 9.0.0 to 9.1.0 with the save kept and opening offline, 128 rule tests, 480 lives, the 66 old saves, three parts of `talecheck`: clean but for two finds. (1) `length`: a loyal lord's page with trouble at his keep was 56 px too long, from the new ride button; what you'd ask of him goes side by side now (`pairAsks`, `ui-realm.js`). (2) `truthcheck`: a child offered as a squire wasn't counted as named until you'd answered, so a rider met that season could have the same name (older than 9.1; `coming` in `people.js`). Both mended after the gate; `length` (114 screens), `truthcheck` on the 66 saves, `names waiting roles truth repairs region review91` and the phone tests `rideout comfort words realm kinseats overpages castles` rerun, clean.
- figures: checked (HANDOFF.md)
- phone: checked (six sizes)
- whole lives: checked (eight, on real screens, no faults)
- going down: checked
- old saves: checked (66, and every new scene shut halfway)
- exploits: checked
- repetition: checked (46% of scenes heard before for a bot that rides four times a season; 39% in 9.0.0)
- update and offline: checked (`upgrade`: 9.0.0 to 9.1.0, save kept, old cache gone, opens offline)
- overnight sweep: checked
- independent review: checked (18 findings, all mended: tests/review91.js)
- [x] Renzio, 28 Dec: when a lord of yours rebels, "Ride against him" on his page, at Court and on Home, with the banners; "in revolt against you"; nothing offered that needs him to be loyal; the button stays and says why when you can't. The same for bandits and raiders (`tests/rideout.js`)

## 9.0.0 (released 28 Dec 2026; the brief is private: ask Renzio)
States: not started, in progress, built (works, light checks pass), checked (after milestone 5 only).
**M1 The battle screen**
- S1 order on screen: checked
- S2 no scrolling, the field gets the rest: checked
- S3 powers in two taps: checked
- S4 steady buttons, warnings readable: checked
- S5 summoning: checked
- S6 the plan page: checked
- S7 duels and pits: checked
- S8 every other fight: checked (hunts, trials, the pit, melees, the Gloam, results, delves on one screen; a siege has its own one-screen page, opened from one line on Home)
- S9 the strip at the bottom: checked on a pretended iPhone only (a real one has to say)
- S10 nothing else changed: checked (every power and action is still there; what has a price takes two taps)

**M2 Let them see**
- D1 old rules removed: checked
- D2 knowledge people hold: checked (`learned.js`, `s.kw`)
- D3 three states: checked
- D4 false cures: checked (three cures)
- D5 finding out and acting: checked (one line before a battle, a house's page, four missions)
- D6 lesser houses, help on the road: checked
- D7 battle numbers: checked (`tools/deadsim.js`; every number within a few points of the brief)
- D8 the dead don't break: checked
- D9 death knights and gifts: checked (`gifts.js`)
- D10 army's name, arrival, famous servants: checked (`gifts.js`)
- D11 who walks away: checked (`seen.js`)
- D12 the unveiling: checked (`seen.js`; `B.openBook` is K6)
- D13 the speech: checked
- D14 veterans remember: checked
- D15 telling people: checked
- D16 four circles: checked
- D17 judged by deeds: checked
- D18 the realm's answer: checked (`answers.js`)
- D19 people come to me: checked
- D20 the law: checked
- D21 names: checked

**M3 Still owed**
- O1 lesson: checked (`lesson.js`)
- O2 signature: checked (`signed.js`)
- O3 haunted castle: checked (`haunt.js`)
- O4 dying house: checked (`lastname.js`; lesser houses only: a great house always finds a cousin, so its name never dies)
- O5 two checks: checked. Talking a high lord down was hard, not hidden (half of what holds him up is enough now); a third opening trouble in every region (`openmore.js`), and the ones this phone has had come last

**M4 Crown and dark**
- K1 kings: checked (`kings.js`)
- K2 a king's powers: checked (`ready.js`)
- K3 the dilemma returns: checked (`twoletters.js`)
- K4 the Gloam's time: checked (`years.js`, `s.gt`)
- K5 full years before it: checked (`years.js`, `s.yb`)
- K6 the book opened: checked (`opened.js`)
- K7 history becomes legend: checked (`songs.js`)
- K8 ruling openly: checked (`ruling.js`)
- K9 the Gloam frightening: checked (`doors.js`, `darkness.js`)
- K10 optional: checked (`B.trained` in `doors.js`)

**M5 Finish**
- F1 full gate: run once on `1935a1d`: 60 of 61 phone tests, 118 of 120 rule tests, 240 lives, 66 old saves, truthcheck, talecheck. The two rule tests (`hierarch`, `friends`) were out of date, not the game: the tests mended, no check dropped. `painter` fails on drawing speed alone, and 8.3.0 fails it the same way on the same machine: open
- F2 figures: checked (`HANDOFF.md`, top)
- F3 fullest battle screen: checked (478 checks at seven sizes; a power that moved when another appeared, mended)
- F4 whole lives: checked by script (13 lives, 40 to 110 years; two read in full, the rest in part), their late saves played on by taps on real screens
- F5 old saves: checked (66 open and play on; every new scene with the game shut before and after each answer, and a death before, during and after it)
- F6 repetition: checked (80 years: 41% word for word, 45% in 8.3.0)
- F7 update and offline: checked (`upgrade`: 8.3.0 to 9.0.0, save kept, old cache gone, opens offline)
- F8 overnight sweep: checked
- F9 independent review: checked (16 findings, 15 mended; a ruling scene can come back word for word decades later)

## 8.3.0 Whose realm it is (live 28 Dec 2026, `fc47903`)
- [x] One answer each to who leads, holds, is sworn and commands; High Lord from your own keep (`tests/whose.js`)
- [x] Your overlord as a person (`tests/liege.js`, `tests/overpages.js`)
- [x] Living houses: five stories, and a house that remembers (`tests/houses.js`)
- [x] What holds a high lord up, one good way into each of the four, and the same four for you (`tests/holds.js`, `tests/holdpages.js`)
- [x] The world notices; what gold's for (`tests/noticed.js`)
- [ ] Left out for now: the dead man's signature, the haunted castle, a dying house asking for your child
- [x] Released on Renzio's "push it" for `fc47903`; checked live

## 8.2.1 Pillars for life, and beasts in battle (live 28 Dec 2026, inside 8.3.0)
- [x] A Pillar who left can be won back; saves where they'd left under the old rules are mended (`tests/oath.js`)
- [x] Pillars swear for life; the flaws that made them leave now say something else (`tests/oath.js`)
- [x] Great beasts and the named dead matter in a battle, and the odds shown count them (`tests/beasts.js`)
- [x] Released inside 8.3.0 on Renzio's "push it"

## 8.2.0 The First, the Hollow, and a chance at every rank (live 28 Dec 2026, inside 8.3.0)
- [x] The First: one servant with a name, early, never doubled, never lost (`tests/first.js`)
- [x] They remember the rulers before you, only from what's written (`tests/remember.js`)
- [x] Five kept close; who somebody was, the night they're raised (`tests/circle.js`)
- [x] The Hollow as a place, powers for fun, the mask handed on (`tests/idle.js`)
- [x] A chance at each of five ranks, in all four regions; the King's choice, and who paid for it (`tests/openings.js`)
- [x] One life you follow, and where they lie (`tests/wanted.js`); places worth finding (`tests/places.js`)
- [x] The phone test for all of it (`tests/hollow.js`)
- [x] Released inside 8.3.0 on Renzio's "push it"

## 8.1.0 Friends, lords and heirs (live 27 Dec 2026, `91c7b0a`)
- [x] No heir out of nowhere; your place in a line always told; old saves mended only where they prove it (`tests/lines.js`)
- [x] First Pillar chosen from the Pillars card, with its own page
- [x] A bond you can read, the same everywhere (`tests/friends.js`, `tests/friendpages.js`)
- [x] Friends before vassals; the day they swear; a region's own seat that opens itself
- [x] The high lord finds out, and answers as himself
- [x] Numbers against 8.0.0 (HANDOFF.md)
- [x] The full gate, once, on the final version; three faults found, mended and rerun
- [x] Released on Renzio's "push it" for `91c7b0a`; checked live

## 8.0.0 The dead and the living (live 27 Dec 2026, inside 8.1.0)
- [x] Part 1: the dead are loyal, two kinds of death (`tests/loyal.js`)
- [x] Part 2: the living answer back; night work on the march page; who stands with your dead when the Gloam comes (`tests/mourners.js`)
- [x] Part 3: where the gold comes from (`tests/silver.js`)
- [x] Part 4: Arise in battle, questions for the dead, the lord who didn't die, their own ancestors, the buried army, a dead king's word (`risen bodies coldlord underroad`)
- [x] Part 5: after the secret is out (`tests/known.js`)
- [x] Part 6: you, after death (`tests/afterdeath.js`)
- [x] Every new power tapped through on a phone screen, shut halfway (`tests/deadliving.js`)
- [x] The full gate, once, on the final version
- [x] Released inside 8.1.0 on Renzio's "push it"

## 7.12.1 Lords with sense, and seven repairs (built 27 Dec 2026, live 27 Dec 2026)
- [x] A sworn lord rises only with real hope (friends, your army away, a war you're losing); otherwise he shuts his gates or finds a bigger house to hide behind; one in twenty does it anyway
- [x] Family swords up to half of your own men and banners, other friends a third, never over half together
- [x] Big contracts: 2,200 to 5,800 men, 4,000 on average, same pay on average
- [x] "Surrender: bend the knee" says what you lose; a king never sees it
- [x] No two captains want the same thing in the same words
- [x] The privy seal's tabs match the others
- [x] `treaty`, `closeout-phone` and `upgrade` are in the full gate; `tests/hope.js`
- [x] Released

## 7.12.0 Bad blood, and more reasons for war (built 26 to 27 Dec 2026, live 27 Dec 2026)
- [x] Feuds: a proud sworn lord, or a house that fears your rise; one person, a temper, sometimes a point; five steps, and what each answer costs
- [x] Their heir carries it on, or is sick of it; it ends in peace, respect, a wedding, war or worse
- [x] Sparks between the houses, each with a way to stop it, a side to take or a way to profit
- [x] A succession where every house has its reason
- [x] A warning before every war, a year between them, a line on a house's and a lord's page
- [x] Rule tests `tests/feuds.js`, `tests/sparks.js`; `tools/bloodsim.js` for how often
- [x] Released

## 7.11.0 Allies who march with you (built 26 to 27 Dec 2026, live 27 Dec 2026)
- [x] Castles, shields and names stay on the painted map at any size; taps land where you see them; your sigil on your keeps
- [x] Ask for swords: who might come, how many, how likely and what they'd want, before you ask; for one war or a year
- [x] Somebody real of theirs leads them, and can win glory, quarrel, be hurt, taken or killed; losses and shared wins are remembered
- [x] They ask you too, once a year at most; other houses call their friends against you
- [x] War numbers before and after (`tools/warsim.js`): about the same
- [x] The overnight sweep: four lives page by page, about 45 faults mended (`tests/sweep.js`)
- [x] Full gate on the finished version (three finds, fixed and rerun)
- [x] Released

## 7.10.3 People whole, weapons of their own, zealots who stay (live 26 Dec 2026, `2576f7f`)
- [x] The new Starbearer's page opens; every new legend has a conscience, skill and flaw; old saves filled in once
- [x] A missing detail leaves out one line on every person's page, and still fails a test
- [x] "1 page", and others like it
- [x] Every legend's weapon is their own: 14 by hand, the rest unlike anybody living's; no plain ones; their own arms on the shield
- [x] A zealot who's a sworn brother stays, asks one thing, and warns you a year ahead if it wears thin; the same for whoever you married and your spymaster
- [x] Nobody can sit on your council and marry you as well
- [x] Rule tests `tests/legarms.js`, `tests/zeal.js`, phone test `tests/people.js`
- [x] Released

## 7.10.2 The lesser houses (live 26 Dec 2026, `4c1921f`)
- [x] Realm → Houses: the lesser houses by region, yours first and open, one row each, one tag at most
- [x] A mark on a shut region where somebody needs you or is at war with you
- [x] Back from a keep lands in the same place; what you opened is remembered
- [x] "Houses here" on the map opens the same list at that region
- [x] Rule test `tests/lesser.js`, phone test `tests/lesserpage.js`
- [x] Released

## 7.10.1 Someone in the night (live 26 Dec 2026, `14ebb4f`)
- [x] Shadows and the dead are the better killers, for every killing; the price afterwards (`shadows.js`, `claimtales.js`, `tests/night.js`)
- [x] The button and the list: quiet and loud apart, who can go, a warning, who's out or resting
- [x] One answer for which house a target belongs to; errands keep the odds they left with
- [x] Two of one name in a house; trying for children with nobody there

## 7.10 A claim by blood (7.10.0, live 26 Dec 2026, `7ba5378`)
- [x] Husbands and wives from great houses are on their own house's page, old marriages too; the line under the house's page; matches are real members, eighteen or older (`claim.js`)
- [x] Ways up: waiting, asking, a guardianship or a promise for a child, killing (harder and dearer each time)
- [x] What killing costs: the house, somebody counting, proof, a price, a trial or a war; and what your own husband or wife does (`claimtales.js`)
- [x] The day the seat comes: three choices, each lord answers for himself, somebody passed over remembers; both bloods on shield, tree and page
- [x] Houses inherit from each other, rarely
- [x] The small list: ladies aren't "he"; land and castles from a person's page; a claim on a keep's page; a match from a sworn lord's page
- [x] Long lives measured against war (`tools/claimsim.js`)

## 7.9.2 Every way to win a lord, and castles you can find (live since 26 Dec 2026)
- [x] "Win Lord X over": one page with every way that works on him now, its chance, cost and time, from his keep, his row on the Realm page and the lords' list (`win.js`, `sheetWin`)
- [x] Actions that were missing from the page of the person or place they're about; the unclear ones listed in `NOW.md`
- [x] Raising a sovereign already shows the chance and says there's only one: nothing changed
- [x] The realm map: castles drawn crisp over the paint with the shield at their feet, calm ground round them, seats and your own first, nothing on top of anything (`art-keeps.js`, `atlas.js`, `tests/castles.js`)

## 7.9.1 Graves, health and the old smiths (7.9.1, released 26 Dec 2026, `a33279c`)
- [x] A great beast you can't raise yet leaves a grave (old saves too); the hunt says what raising takes; nothing else rare is lost for being short
- [x] The first smith on the forge page: raise him, what you still need, his name
- [x] Health full each season, up to your wounds; Hardy and Rest to match; before and after numbers
- [x] The first smith and a Halloran make master plate; star steel is his alone
- [x] Forging gold by the weapon; the iron as it was

## 7.9 Your arms and armour (7.9.0, released 26 Dec 2026, `10956c7`)
- [x] Your old sword is a real one: in the armoury, switched, given, lost by name, inherited
- [x] Two swords at S rank, with a moment, a move and its numbers
- [x] Master plate with your sigil; four kinds of armour on a stand; your people's too
- [x] The Hollow look, and nothing that gives you away while it's a secret
- [x] The look of your best gear, chosen by picture (the forge's list of words is gone)
- [x] The proving ground: the living and the dead apart; short names; one Back
- [x] The vision's two answers; one size a kind in the weapon strip

## 7.8 Calmer screens, real weapons, stories that hold (7.8.0, released 26 Dec 2026, `47d049f`)
- [x] 1 Far fewer words on every page and pop-up, with a budget a screen (`tests/words.js`); "Saved armies"
- [x] 2 Every kind of weapon its own look at every quality (`tests/steelart.js`)
- [x] 3A A lost fight costs what its story says, and the button says it first (`tests/stakes.js`)
- [x] 3B Scenes that fit the life they're in (`tests/fits.js`)
- [x] 3C What three lives played by hand found (`tests/played.js`)
- [x] 3D Big outcomes get a page of their own, once (`tests/tidings.js`, `tests/told.js`)
- [x] Renzio's "push it"

## 7.7.2 Legends' duels (released as 7.7.2, 26 Dec 2026, `d0bf256`)
- [x] Losing or yielding to a legend costs a little renown and a wound: no captain, child, blade or gold (`tests/lists.js`)

## 7.7.1 From the playtest (released as 7.7.1, 26 Dec 2026, `eb2923b`)
- [x] One list of what your sword is called; "undefined" at a smith's best is gone (`tests/sword.js`)
- [x] A smith's best can be named: at the smith's, on the Hero page, kept by the heir, lost by name (`tests/sword.js`, `tests/swordhand.js`)
- [x] The melee's last two is a fight with blunt swords, or plays out (`tests/lists.js`, `tools/listsim.js`)
- [x] A blunt bout never costs a captain, a child, a blade or gold (`tests/lists.js`)
- [x] The privy seal says what it is

## 7.7 The war table (released as 7.7.0, 25 Dec 2026, `ae448a0`)
- [x] Renzio approved the look at the Cinder Gorge, then every battle: field, siege, skirmish, the Gloam, beasts, allies, old records (`art-table.js`, `art-map.js`, `art-war.js`, `art-powers.js`)
- [x] The little soldiers and the tilted view are gone. Simple pictures is the same map on plain ground; motion off gives three moments
- [x] Crests for leaders, a tap for who that is, great moments said one at a time
- [x] A ruler is tall (Renzio, 25 Dec): `C.TALL`, `BL.liftRuler`, `tests/tall.js`
- [ ] Tried on a real iPhone

## 7.6.1 Battles show the plan (released 25 Dec 2026, `62fd31d`)
- [x] Every formation its own shape for both sides, 300 to 100,000 men, and the army walks into it when it's chosen (`F.FORMS`, `F.form` in film.js)
- [x] The enemy takes their real shape when the scouts report; a failed scout or none shows a plain line
- [x] Nobody on the cliffs, in the sea or under the trees (`P.fit`), haze with no edges, orders clear of the picture
- [ ] Tried on a real iPhone

## 7.6 A chair for one of the family (released as 7.6.0, 25 Dec 2026)
- [x] Renzio said "Push it" for `11a435b`, 25 Dec 2026: released as 7.6.0, with 7.0.1 and 7.5.0
- [x] Choose a councillor, "Someone from a noble family": regions, then houses with their shields, then who they could send, their skill, and what they are to the lord (`chairs.js`).
- [x] Great houses send the family they've always had; every small lord sworn to you has a few people of their own, kept in the save and passed to the heir.
- [x] The family's opinion rises, a sworn lord keeps faith while one of theirs is with you, sending them home offends, a second chair for one house offends the proud, and they must choose if their family turns on you.
- [x] `tests/chairs.js` (16), `tests/kinseats.js` (phone), and `truthcheck` watches them.
- [x] The director's polish round (25 Dec), nine points: the chooser in three tabs with "Best for this job", one region at a time and a page a person; the busy screens shortened (`tests/comfort.js`); no pinch or double-tap zoom (`tests/nozoom.js`); a huge army stays huge in the charge and the pursuit; every captain told apart; fire and the Wraith Host said in the words; a Pillar and a councillor of one family are two places; House Wace's colours and House Mire's symbol.

## 7.5 Illustrated armies (released with 7.6.0, 25 Dec 2026)
- [x] Painted soldiers in every battle: field, siege, skirmish, every kind of ground; foot, horse, bows, beasts, the raised dead, the Gloam (`art-men.js`, `art-army.js`).
- [x] Size you can feel, on one honest scale for both armies, up to 100,000 a side.
- [x] Everybody in their own house's colours under its real banner; two that look alike told apart by any eyes (`art-coats.js`, `tests/coats.js`).
- [x] Arms for the 22 small houses that had none (Renzio, 25 Dec), for you or against you, and on their keeps' pages.
- [x] Every new lord takes random arms of their own, for life, and their heir's after (Renzio, 25 Dec).
- [x] The people the record says were there, with their own weapon; tap one, or a banner, to hear who it is.
- [x] Fire, the Wraith Host, raised dead, creatures, night marches, star arrows and false camps, each when it was used. New battles write that down; old ones never get one (`field.js`, `tests/field.js`).
- [x] Same results as 7.0.1, 30 pictures a second or better at four times slower (`tests/armies.js`).
- [ ] Portraits: not started; 7.7 became the war table, whose crests leave room for them.

## 6.0 The Living Realm (released as 6.0.0, 23 Dec 2026; stages, checks and gates in `LIVING_REALM.md`)
- [x] A: houses that kneel stay houses (`standing.js`).
- [x] B: roads to land without the war (`grants.js`), High Lord without a seat (`region.js`), who saw grave work (`traces.js`), why wars start and end (`cause.js`).
- [x] C: your word (`reign.js`), and Gate 1 (`GATES.md`).
- [x] D: tourneys, home, people, fewer unasked scenes. - [x] E: council, Gloam, dawn, Gate 2. - [x] F: whole-game checks; the independent review was done at the start of 7.0.

## 5.2.1 (released 22 Dec 2026)
- [x] A debt bought back and sealed can't be sold again (`debts.js`).
- [x] A kept pledged child (`kept.js`): their house can't go to war with the ruler who kept them while both live, by any road; and the child has a place, a marriage, a claim and two loyalties. Children kept in 5.2.0 are found again from the Chronicle.
- [x] Scene balance: loans about half as often, land about three times as often, never nagging (`debts.js`, `estates.js`).
- [x] Every 5.2 choice checked against its code; `lord.held` was written in four files and read by nothing. `tests/promises.js`, in the gate.

## 5.3.1 (released 22 Dec 2026, in 5.6.0)
- [x] The van and the reserve, knacks from recorded service, standards lost and won, three orders of march, garrison first and a chosen company for new men, return dates (`command.js`, `tests/command.js`, `tools/linesim.js`).
- Declined, with reasons, in `DECISIONS.md`.

## 5.3.0 (released 22 Dec 2026, in 5.6.0)
- [x] What a job is likely to cost and clear, live on the board (`service.js` `jobForecast`, measured by `tools/jobsim.js`); who hired you, and first employers who return.
- [x] A captain's death: who follows, what they learned, the empty saddle, the roll. Veterans' memories, promises, old captains' posts, the captains and the heir.
- [x] A page for every war with an aim and hold, press or pull back (`wars.js`); what a march risks (`tools/marchsim.js`).
- [x] From 5.2: what a poor town asks for (`towns.js`), masons who finish whoever holds the keep (`crown.js`), the 19 existing buildings reviewed; barracks and stud improved with people.
- [x] Overnight: measured win chances, a ruler's door (quiet seasons), freeze checks (`tests/frozen.js`), scenes that vary when they come back.

## 5.1.1 (released 22 Dec 2026)
| | Built | Still to check |
|---|---|---|
| [x] | Gift and jewel previews (`arms.js` `kitWarmth`, `intrigue.js` `jewelEffect`) | closeout-phone: captains and councillors leaked a hidden greedy streak, fixed; caps hold |
| [x] | Blade swap preview (`ui-home.js` `bladeTrade`) | closeout-phone: looking never equips, the named move and grip are what you get. The second Carry path only shows if `renameBlade` is missing |
| [x] | Pillar mentoring (`guards.js` `pillarLessons`, `drillPillars`) | decisions: high ranks, held, away; 66 old saves load and play on |
| [x] | Post changes and release cost (`ui-court.js` `postChange`, `releaseCost`) | closeout-phone + decisions: sole guard warns, away locked, switching gains nothing |
| [x] | Grant and settlement comparison (`lineage.js` `landTerms`, `landYield`; `estateSeal`, `estateTable`) | closeout: siblings, stale and repeated orders; held or away people refused (`BL.absent`) |
| [x] | Construction ledger (`worksYield`, `worksLedger`) | closeout-phone: empty, busy, full, walled, seat and not, at 360/375/390 |
| [x] | War damage repairs (`repairOffers`, `restoreSite`) | land + closeout-phone: empty stores show the price, can't buy. Prices await Renzio's feel |
| [x] | Siege supply (`realm.js` `campSupply`, `siege.js` `siegeOutlook`, `siegeEat`) | closeout: 1,056 forecasts hold after burning, raids, assaults, reload |
| [x] | Kept surrender terms no longer cost infamy (`siege.js`, `promiseText`) | closeout: 36 choices match their labels |
| [x] | Prisoner exchange and captive routes (`ops.js`, `captiveRoutes`) | decisions + closeout: paid once, two rescuers turned back, captor without a keep |
| [x] | Trial odds and stakes (`trials.js` `trialChance`, `world.js` `recordHeadFate`) | decisions covers refusal, hires, First Pillar death, stale reload, namesakes |
| [x] | Peace under a white flag (`realm.js` `whitePeace`) | decisions + treaty passed; see NOW.md |

Then: [x] launch, storage and cache (`tests/upgrade.js`, live v5.1.0 to this), [x] release notes (HANDOFF), [x] changed screens at 360, 375 and 390 px, [x] full gate, [x] Renzio said "push it".

## Queue
**5.2.0 Land, investment, rulership, released 22 Dec 2026; open boxes carry over** (`crown.js` `prosper.js` `sources.js` `lineage.js` `household.js`)
- [x] Rent works priced by the town, about six seasons to earn back (`estates.js`). Before: median 1.8 seasons for a market, 0.1-0.2 for a mine, customs house or guild. `tests/coin.js`, `tools/coinsim.js prices`.
- [x] Construction, repair and inheritance hold up when owners change (5.3.0: paid masons finish, for you, your lord or whoever took it; repairs are paid and done at once).
- [x] Next season and a bad one in the Treasury, with reasons and up to three taps that fix it; Home warns. `tests/coin.js` (24 seasons, none off by more than 12% of the money moved), `tests/estate.js`.
- [x] Prosperity you can see locally (Renzio, 22 Dec): great works for thriving towns (5.2.0), what a poor town asks for and remembers (`towns.js`, 5.3.0).
- [x] Wealth as leverage (`debts.js`): loans, defaults, matches, claimants, rebuilding, all inherited. Great works and hall customs that open scenes (`works.js`). Terms for a grant and people who ask for land (`estates.js`). `tests/coin.js`, `tests/works.js`, `tests/estate.js`.
- [~] Before any new building, test the existing 19 and improve a matching one first (5.3.0: all 19 checked against the code and true; barracks and stud improved. No new building yet). Candidates: infirmary, baths or wells, siege workshop, watchtowers, protected stores, officer training in barracks, fine mounts from studs, ravenry, prison tower, hidden passages, sanctuary, temple or royal court, tournament ground, merchant exchange, great forge, mausoleum, observatory. Each must add a decision, not a percentage. Seat rooms (chambers, gardens, treasury, knights' hall, throne room, crypts) share the seat view and slots.

**5.3.0 War, service, command** (`army.js` `realm.js` `siege.js` `guards.js` `grudges.js` `duel.js`)
- [x] Net pay and risk at contract choice, an early employer who returns (5.3.0); reusing a roster with visible exceptions, never silent swaps (5.3.1). Fatigue declined.
- [x] Captain succession, several wars with their aims in one view, hold/press/pull back (5.3.0); reserve, van, standards, spoils, return dates (5.3.1). Left and right flank leaders declined.
- [x] Earned retirement and a pupil's later service (5.3.0); expertise from recorded service (5.3.1: six knacks; supply and teaching left to the marshal and the drillmaster).
- [x] Barracks: garrison priority and casualty replacement (5.3.1). Local mixes and limits declined. Keep manual assault, long sieges, surrender to overwhelming strength.

**5.4.0 Politics, households, story** (`kingeye.js` `world.js` `lore.js` `dynasty.js` `charters.js` `intrigue.js` `trials.js` `lineage.js`)
- [x] (5.4.0 `royal.js`) The King's attention, public grounds, allies, next legal date and consequence shown apart. Just, weak, grasping, cruel and mad kings answer differently. A path of royal favour as good as rebellion.
- [x] (5.4.0 `kin.js` `rites.js`; two regents argue over a child ruler; a sibling who's owed a place may leave with a claim) Rival appointments, suspicious expenses, regents who disagree, spouses with money and kin, siblings and cousins with claims, children raised at real courts, ceremonies that open opportunities.
- [x] (5.4.0 `accounts.js`) Two accounts of one event: public Chronicle and private family record, with who knew. Test secrecy, lost witnesses, exile.
- [x] (5.4.0 `echoes.js` `cases.js`) Small callbacks from real history: a ward who knows a keep's paths, a mentor using a childhood name, a song from a true deed, a veteran returning a banner's ribbon. Family tree across cadet branches. Scars with a cause. Quiet reigns with achievements.
- [x] (5.4.0 `life.js`) **Chapters rework** (Renzio, 22 Dec). Built: `chapters.js` has all five (Climb, Land, Crown, Reign, Tide) with ambitions, a pin and a page turn. Missing: every life gets the same ambitions, and a chapter closes on rank alone. Give each chapter ambitions drawn from this ruler's real promises, debts and enemies, and a closing page written from the record.
- [x] (5.4.0 `council.js`; feuds now grow out of real arguments) **Council that disagrees** (Renzio, 22 Dec). Built: one councillor proposes one thing at a time; feuds are a random event. Missing: two named councillors arguing opposite sides of the same real decision, each for their own reasons, and remembering whom you backed.
- [x] (5.4.0 `hierarch.js`) **Where the Church stands** (Renzio, 22 Dec). Built: a hidden-feeling opinion number, tithes, a holy war after the reveal, a line at the coronation. Missing: a Hierarch who wants something, says so, can be bargained with, dies and is replaced by someone different.
- [x] (5.4.0 `locals.js`) **Laws felt locally** (Renzio, 22 Dec). Built: laws are realm-wide sums. Missing: one keep asking for relief from a law, and what granting it says to its neighbours. (Prosperity's local effects start in 5.2.)
- Declined in 5.4: a keep asking for *harsher* law (nobody would miss it, and it would read as a trap); a separate loyalty number for the council, the Church or the family (they use the ones you know); a spouse's own treasury as a second purse to manage (their money appears when yours is gone).

**5.5.0 The North, the supernatural, legacy** (`darkness.js` `charters.js` `shadows.js` `deadbook.js` `unburied.js` `starfall.js` `forge.js` `heir.js`)
- [x] Belief, evidence, damaged passes and aid shape the next tide (`north.js`). Refusing the crown has its own later scene (`lent.js`).
- [x] A council after the tide (`nth_thaw`, `lent_vote`); rights after exile and restoration (`home.js`, in front of 5.1's exile); a place found through rumour (the Ninth Tower); the named dead guarding a child, and an officer who recognises one (`shade.js`).
- [x] Human options for the North show cost, time and who will see; the dead one starts from the child.
- [x] A blade's bearers, theft, recovery, disputed inheritance and a grave (`steel.js`). No second pact.
- [x] **Does the saviour crown beat every other road?** It's still the commonest (10 of 16 bot lives, which always say yes), but it now takes most of a war, asks for three promises, and is voted on when you die (2 of 8 dynasties gave it back).
- Declined: convoys you steer yourself (they'd repeat the march page); aid as a fifth resource (belief already decides it).

**5.6.0 Usability and the living map** (released 22 Dec 2026)
- [x] Section pills and "i" buttons answer over 44 px (`index.html`, `tests/worldmap.js`).
- [~] Screens revisited with a real task on a big late save: Shadows, Night, Houses, Garrisons, North, Lords, Find, Saves. Still to visit: the long pickers (contracts, war).
- [x] Seek lore at a rank lock, why repeated training stops, search by person or place, backup status. Chronicle filters (5.1.0) and the recap (2.7.7) already existed.
- [x] **The map changes with the world**: war damage, rebuilding, great works, wars, allies, the Gloam, the pass, the Ninth Tower. Same layout.
- [ ] Major art changes: Renzio's, with before-and-after screenshots.

**5.7.0 Integration**
- [x] **Two lives played by hand** (a founder to warlord; a child heir through a tide, a broken realm and his coming of age), everything they showed fixed and tested (`tests/plain.js`). Pace checked against the live game, full gate. Released 22 Dec 2026, `83ecbac`.

## Ideas on the shelf (open to your judgement, not scheduled)
Mounts as companions, naval travel, map replay of history, a full exile campaign, deeper building tiers, special commissions, starfall armour or crowns, holdings beyond 48.
