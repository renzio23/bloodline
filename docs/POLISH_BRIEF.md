# Bloodline: the ultimate polish pass (brief for the next session)

Written 19 Dec 2026 on Renzio's backup account, at v2.8.21 (live). His request is below, word for word. Then come his
preferences and standing rules, what's been found so far, the open questions, and how to do the work. **Start here.** After
this, read `CLAUDE.md`, `docs/HANDOFF.md` (newest first) and `docs/DESIGN.md` as usual.

Status: **not started.** The audit had only just begun when Renzio stopped it to move the work to his main account (this
account's weekly usage was running low). No game code changed for it; v2.8.21 is the last release. The two audit tools that
were written are kept in `tools/audit/` (see "How to do it").

---

## 1. Renzio's words (19 Dec 2026, verbatim, in order)

> I have kinda a big update request. By now u probably have a very clear idea based on the update logs, my prompts, and the progression of how we made this game up to this point, how i myself think and what i like, dont like, etc. ive been updating as i go in my playthrough so theres onviously still a lot of stuff i havent playtested (like being king or the gloam actually approaching etc) but if i were to give u free reign on playtesting as much as u like to literally imagine urself as me with my preferences for content and interface and neatness and cleanliness EVERYTHING COMBINED with ur knowledge and free reihn and logic on how to make this as perfect a game as it can be down to every bug gone, every interface choice logically to my preference and clean and perfect and the most efficient. Still keep the pace of sellsword to lord because i dont really like the sellsword grind to lord. ALSO feel free to ask me anything u are not sure yet about my preference. What do u think of that?

> Im not just talking about the king yesrs to the gloam tho, in talking the WHOLE GAME simmed as many times as u want. This should be the most ultimate polish up to this point we can think of. No new content like naval battle etc yet bit literally the most perfect polish you can do with as many sims as u need to make it happen and free reign. Do u understand what i want?

> And every piece of content too. Like for example the slider fixes i kept asking about earloer today, only sjowing the mana cost for tebnight spies and only showing gold cost for living, ALL of that content can you put urself in my shoes and use ur logic to really fix everything? And loterally polish every pop up, screen, button, to suit the most perfect of my preference and ur logix and complete convenience for the player?

> Also any gold missions, deeds that can get gold, LITERALLY EVERYTHING IN THIS GAME RIGHT NOW COMPLETELY ARRANGE IT OR CHANGE IT OR UPDATE ANYTNING U WANT TO MAKW IT THE BEST VERSION OF IT THAT U CAN KEEPING MY PREFERENCES AND UR LOGIC IN MIND?

> Not just THE GOLD but literally EVERYTHING IN THIS GAME? Do u think u can handle that to make it the best version for me and my preference given every prompt ive guven you thus far? And jow ive updated this game each time?

> Heres my concern, this accounts chats of this progression only covers half and its usage is tunning low for this week. Prep everything i need to continue this ask in the other account. Down to the conclusion of how i prompt here and uodate logs and of course, put the FULL ON INSTRUCTIONS no shortening for the other account to know exactlt what i want accomplished

## 2. The task, in full (no shortening)

Play the **whole game** as Renzio would, as many sims and playthroughs as it takes, from the first season as a nobody
through sellsword, captain, warlord, Lord, High Lord, King, the Gloam rising, the witchfinders, and heirs across 100 years.
Then make it **as perfect as it can be**:

- **Every bug gone.** Engine, numbers, text, edge cases, old saves.
- **Every screen, pop-up and button polished** to his taste and to good logic: neat, clean, efficient, convenient for
  the player. Example of the kind of thing he means (from 19 Dec): a pop-up must show only what applies to the choice
  in front of you (mana for the dead and the Envoy's shadows, gold for living agents; sliders that behave; no "0 gold").
  Hunt this everywhere, not only where he has pointed.
- **Every piece of content reviewed:** gold missions, deeds that earn gold, contracts, rents, trade, the court, war,
  the Hollow and the dead, the dark, dynasty, events. Arrange it, change it or update anything to make it the best
  version of itself, keeping his preferences and good logic in mind.
- **Free rein**: imagine you are him, with his preferences for content and interface and neatness, combined with your
  own knowledge and logic.
- **Keep the pace from sellsword to Lord** (about year 8 since v2.8.13). He doesn't like the sellsword grind; don't
  slow it down.
- **No new content** (no naval war, no Serevan, no new lands). Polish only.
- **Ask him** about anything you're not sure of regarding his preference (a decision card or a short question).

## 3. How he works and what he likes (from the logs and his prompts)

How he prompts and works:
- He plays on his iPhone and sends feedback mid-playthrough, often with screenshots, often several messages in a row.
  Typos are normal; read for intent. He asks "what do you think?" and wants an honest opinion and a recommendation.
- He wants lots of control, honest pushback, and related ideas offered up front. Offer options before big changes to
  the core loop. When he says "go for it" / "all" / "do what you think is best", build it.
- Replies: short, answer first, phone-friendly, plain words. No walls of text.
- **He says "push it" to put work live.** Nothing goes live without it. He often says "push it" for several releases at
  once, sometimes on waking.
- One Bloodline thread at a time (his rule, 18 Dec).

Standing rules (from CLAUDE.md, HANDOFF and his calls):
- Small releases (1-3 changes each), each through the full gate (`sh tools/gate.sh`, plus `talecheck` when events
  change), each updating `docs/HANDOFF.md` in the same commit, `docs/DESIGN.md` when a design call changes, and
  `docs/roadmap.html` (then republish the roadmap artifact on push).
- **Nothing he likes is removed without his OK.** Fold it, hide it behind ⓘ, merge it, but don't cut it.
- **Lore holes and plot holes go to him with a proposed fix** before you change the lore.
- Text only, code-drawn visuals. Original names (war books may use real historical names). No recreations of other games.

His taste, as shown by what he asked for:
- **Interface:** neat and uncluttered. One page should be about one screen; long lists fold or page (the Book of the
  Dead got tabs by rank; the summon screen got fixed Leader/Beside slots because chips that came and went "changed the
  screen size and it's annoying"). People go in tinted tap-rows that open pop-ups, not stacked cards. 5-step font scale
  12/14/16/19/24. Results pop-ups after every action ("Do it again" / "Back"). Closing a pop-up returns you exactly
  where you were. "Are you sure?" before risky things (legend duels). He turned suggested actions off by default.
  He likes clear labels and hates misleading numbers ("0 v 389" when only the dead fought; "0 gold" on a robbery;
  odds that said "Even" when the pass made it hopeless).
- **Power fantasy:** the hero grows fast (the pact; "like Sung Jin-Woo"); Arise moments; dying is rare ("normal
  people shouldn't be able to kill a necromancer"). Losing ordinary fights costs a captain, blade or kinsman instead.
- **The dead:** he loves the Unburied: named death knights, greater dead leading (humanoid warriors only, never beasts;
  warrior sovereigns only), raising killed threats, the Book of the Dead with backstories, dark blade echoes (one per
  blade), the dead as agents (thinking dead by name, bands of 20 mindless), "Send into the dark" on the Night page.
- **Legends and squires:** up to 7 legends at once; ones he trains don't count toward the cap; Hallorans and
  Embertide; squires with talents that lead to legend, captain or a council seat.
- **Pacing:** Lord around year 8; no grind. Deeds stay his own men (no banners on deeds).
- **Economy as designed:** rents cover part of the wages; deeds, contracts, loot and missions pay the rest. He questions
  numbers that look wrong, so every number should explain itself.

## 4. What the audit had found so far (19 Dec, before it stopped)

Run with `tools/audit/saves.js` (6 smart bot lives, seeds 1-6, 400 seasons) plus `crownsim`, `darksim`, `depthsim`:

1. **The Gloam ends the whole game early.** 3 of 6 lives ended in "Lost the realm to the Gloam": two around **year
   22-24** (only 2-4 years after the first tide, seeds 1 and 2), one at year 78. `darksim 20 400`: realm lost in 4 of 20,
   and lines ended in 9 of 20 over 100 years. Cause: `darkness.js gloamSeason` sets `D.lost` when Kingsreach falls or 14
   holdings fall, then `gloam_overrun` kills the hero ("There is no house left to rule"). Little warning reaches the
   player before the end. This clashes with his "death is rare" taste. **Ask him** (open question 1) before changing it.
2. **The "Into the dark" pop-up is far too long late in the game:** 3,568px (s3 King) and 4,144px (s6, year 102) with
   many named dead. It needs grouping and folding (e.g. by kind, or show free ones first and fold the rest).
3. **Arise pop-ups spam late in the game:** one per great beast raised ("Boneyard Tom II", "the Hornback", "The Kneeling
   Tower II", all in one season), stacked 3 deep. They should merge into one card, and fire only for things that matter
   (the first great beast, legendary beasts, sovereigns). Also "the Hornback rises" starts with a lower-case "the"
   (needs a capital).
4. **The bot as Lord sometimes has almost no men** (44-59 men at title 4 in seed 1). Check whether a real player can
   fall into the same wage/upkeep trap, and whether the game warns them.
5. `crownsim` (LORD=1 FOCUS=1, 40 lives): High Lord 33/40 (median season 49), King 21/40 (median season 100).
   `depthsim 12 240`: kings 7/12; end gold median ~41,000 (gold may pile up uselessly late in the game: check sinks).
6. Tool bug only: `darksim` prints "years to break it median -17" (a negative number); fix the stat.

Nothing else was checked yet. The screen walk had just started (about 300 screenshots of 8 saves).

## 5. Open questions (asked 19 Dec; ANSWERED 19 Dec on his main account)

His answers: **1. Survivable** (a lost realm costs land, men, holdings and the crown, with warnings and a road back; no game over). **2. Note it for later** (polish the King years now; new King content after this pass). **3. Yes, merge** screens that do the same job, as long as nothing he uses disappears; say what was merged in each release.


1. **Late-game danger:** should the Gloam and the late threats be able to truly end the house if ignored, or stay hard
   but survivable? (Recommendation: survivable. Instead of ending the game, a lost realm should cost land, men,
   holdings and the crown, with clear warnings and a road back.)
2. **King:** once crowned, does he want new things to do as king (ruling, wars, the realm's problems), or is it fine as
   the "you won" chapter? (Remember: no new content in this pass. If he wants more as king, note it for later.)
3. **Merging screens:** if two screens do the same job, may they be merged, as long as nothing he uses disappears?

## 6. How to do it

1. Read this brief, then CLAUDE.md, HANDOFF and DESIGN. Give Renzio a short summary and the plan, and ask the open
   questions (one card each, or one short message).
2. **Make late-game saves:** `node tools/audit/saves.js 1,2,3 400` and `node tools/audit/saves.js 4,5,6 400` (two at a
   time; about 2 minutes). They write `/tmp/aud/sN-<milestone>.json` (lord, highlord, king, gloam, tide1, witch, gen2,
   gen3, end). Also play lives from every start region and background (`START=kess|winter|sun|dusk`).
3. **Walk every screen:** `WP=0 ... node tools/audit/walk.js <saves>` and `WP=1 ...` in parallel. Then read the issues
   files and look at the screenshots: every tab, section, the Night page, and every pop-up a page opens. Also walk the
   early game (a new life, seasons 1-30) and the flows that need taps (contracts, battles, summons, missions, events).
4. **Run every sim** in CLAUDE.md's Tests list and look for numbers that are off: pacing (`FOCUS=1 sim`), economy,
   battles and odds (`oddsim`, `battlesim`), threats (`threatsim`), dynasty, darkness, depth, legends, unburied, world.
5. **Write the audit** as a ranked list (bugs; misleading numbers; clutter and long screens; words; balance; slow or
   empty stretches), each with a proposed fix. Send Renzio a short summary and the plan before the big fixes.
6. **Fix it in small gated releases** (v2.8.22 onwards, or v2.9.x if he prefers a new number for the pass), backing up
   to the session's side branch. Push live only when he says "push it".

## 7. Where things are (v2.8.21)

Recent releases, all live: v2.8.11-v2.8.15 (no repeated names, Book of the Dead tabs, summon slots, Lord about year 8,
wards and squire talents, trade by rank), v2.8.16 (council seat desks; puppet lords only do open-lord missions), v2.8.17
(the Unburied as agents, "Send into the dark"; `shadows.js`), v2.8.18 (the Night page's own season report; a Battles
pop-up for day and night), v2.8.19 (battle lists count the dead you sent), v2.8.20-v2.8.21 (the dead's and shadows' jobs
priced in mana with the likely haul). Full details per release are in `docs/HANDOFF.md`.

## 8. Renzio's calls, 20 Dec (before he slept)
- Ideas he liked for AFTER the polish pass (in roadmap Later): royal crises and tourneys as King; your dead in open war after the reveal; a rival dynasty; raising your heir by hand; deeds of the house; forged dark arms for your dead. He did NOT want "Same as last season".
- The realm map: redraw it to look like a real realm, same layout (same provinces and keeps where they are): coastlines, terrain, borders as lines, castle/town icons.
- Overnight: hold every release, he pushes in the morning. Retune numbers freely in phase 2 (keep Lord about year 8; list every change before/after). Lore holes and anything worth removing: list them in docs/POLISH_MORNING.md with a proposed fix; don't apply. King gold: tighten it (a full royal army should use most of it; gold still matters).
- Workflow: phase 1 (automated sweep) done as v2.8.22-26; phase 2 system by system (2a money, 2b war, 2c court, 2d the dark, 2e late game); phase 3 tap-through flows; phase 4 merges; phase 5 final pass; phase 6 push on his word.

