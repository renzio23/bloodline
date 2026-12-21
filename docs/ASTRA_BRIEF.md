# Bloodline: brief for a fresh pair of eyes (22 Dec 2026, live v3.6.0)

Written by Claude (who has built Bloodline with Renzio since early December) for another AI taking a fresh look.
Everything you need is in this file, the repo, and the files it points to. **Read this whole file first.**

---

## 1. What Bloodline is

- **Renzio's own game**: a text-only medieval dynasty RPG, Game of Thrones in spirit (grounded, political, brutal, with a
  slow-rising supernatural threat). Original names everywhere, except war books, which use real historical names.
- **Live**: https://renzio23.github.io/bloodline/ (a static PWA on GitHub Pages). He plays it **on his iPhone**.
- **Repo (public)**: https://github.com/renzio23/bloodline. Plain JavaScript, no build step: `engine.js` plus 47 rule
  modules (see `modules.js` for load order) and the interface in `ui.js` + `ui-home/hero/army/court/realm/fight/sheets.js`.
  Visuals are drawn in code (no images). Saves live in the browser; Settings can export/import a save file.
- **Scale**: about 100 years of play across generations. A life starts as a nobody, goes sellsword → captain → warlord →
  Lord (about year 8) → High Lord → King, with heirs carrying on after death.

### The big systems (one line each; `docs/PORTING.md` maps each to its files)
- **Seasons and actions**: each season you get several actions (train, contracts, war, court, the night), then a season report.
- **The sword**: ranks D to S, duels with momentum and techniques, weapons (each a unique drawn blade), armour, builds.
- **Companies and war**: hire and lead companies, captains and lieutenants, battles with formations and tactics, marches,
  sieges (stores, spirit, sickness, scouts, relief armies, terms, oaths at the gates), banners from sworn lords.
- **The realm (Thalmere)**: great houses, their lords and keeps, province seats, alliances, house wars, risings, fallen
  houses with claimants, prosperity, trade routes, trouble (bandits, raiders) on your lands.
- **Ruling**: laws, taxes, levies, your seat, granting keeps, castellans, unseating lords, the people's favour, your
  men's love or fear, peace on terms, making an example of a house (the Reyne way).
- **Court**: the small council, the Last Wall/Pillars (your Kingsguard), legends (a pool of exactly seven legendary knights
  in the realm, who age and die), squires, wards, feasts, the proving ground (bouts, tourneys, ladder), seat fights.
- **Family and dynasty**: marriage, children, raising them by hand, fostering, betrothals, siblings, heirs, death titles,
  chapters and ambitions, the Chronicle.
- **The crown**: the King, the King's peace, the King's Eye (v3.4.0: a meter of his unease about you → envoys, demands,
  schemes, a summons, treason and trial by combat), the King's temperament (v3.6.0: just / weak / grasping / cruel / mad),
  the realm's discontent and risings against a bad King, and **your cause** (how the realm judges you turning on the crown,
  by what it can see only). Becoming King yourself: Wardens, royal crises, tourneys, summoning houses to kneel.
- **The night (the hidden arts)**: necromancy (the Hollow, your army of the dead: skeletons to death knights, the Unburied,
  sovereigns you can raise), the Mind (reading and dominating lords, puppets), Fire, the Wilds, the Envoy's shadows,
  secrecy and suspicion, witchfinders and the Church, starfall / Hollow iron and forging, the Hollow board (v3.5.0).
- **The Gloam**: the slow supernatural threat (the dark crossing the Teeth in tides about a generation apart). The secret
  reason the player must one day be King. It can't end the game; the realm breaks instead.
- **Tales and events**: hundreds of events with choices; hearings, trials by combat, intrigue, missions, adventurers.

---

## 2. Who Renzio is and how he likes things

Read `docs/TASTE.md` (short, essential): his playtest notes turned into rules. The core of it:

1. **What you can tap is what you can do.** A button that leads to a refusal is a bug: grey it with the reason, or hide it.
   Nothing busy is offered for something else.
2. **Show it where he looks.** The thing lives on the page of the thing. Tools he uses are one tap away. When something
   happens, the reason is kept and shown.
3. **Westeros logic.** Grounded and medieval. Oaths are sacred. Both sides act. Honours are earned. Ruthlessness is a real
   option with a real price. His dynasty's dark pact is his alone (no rival with the same power).
4. **Control, with choices that matter.** He wants to steer, and to be offered options; he picks.
5. **Realistic, not punishing.** No grind, no exaggerated penalties. He dislikes the sellsword grind: keep the pace to Lord
   (about year 8).
6. **Phone first.** Short pages (there's a test that fails any page over 1.5 phone screens unless listed), clean, neat,
   plain words, no clutter, no "0 gold" lines, a pop-up shows only what applies to the choice in front of you.

**The freedom he gives** is in `docs/TASTE.md` section 7: use his taste to come up with what he'd want before he asks. That is the point of this pass. Fixes and polish are yours to decide; **new content is brainstormed with him first** and built only after his OK.

How he works: he plays on his phone and sends feedback mid-playthrough, often with screenshots and typos (read for intent).
He asks "what do you think?" and wants an honest opinion with a recommendation. He wants honest pushback and related ideas
offered up front. Big core-loop or lore changes go to him first as options. Replies to him: short, answer first.

---

## 3. Your task: the ultimate update, from fresh eyes

This is the same kind of pass Renzio asked of Claude on 19 Dec (his words are in `docs/POLISH_BRIEF.md`, section 1:
read them, they're the spirit of this). Since then the game has grown a lot (v3.0 to v3.6), so it needs it again, and he
wants **a fresh point of view**.

**Play the whole game as Renzio would.** From the first season as a nobody, through sellsword, Lord, High Lord, King,
the Gloam rising, the dark arts, the witchfinders, and heirs across a century. At every screen, ask:
- What would he try here? Does it work? Does it make sense in Westeros logic?
- **What would he want that he doesn't know to ask for yet?** (the most valuable thing you can find)
- Is everything he needs on this screen, in the best place, and nothing he doesn't? Is the most-used thing the easiest to reach?
- Is every number honest, every button doable, every word clear?
- Does the pacing feel right, or is something a grind, too easy, or never reached?

**Then deliver a report**, in this order:
1. **Bugs** (with the save state or steps to reproduce).
2. **Interface**: screen by screen, what to move, merge, cut, rename or show, and why. Mind the phone (390×844).
3. **Things he'd love but doesn't know yet**: depth ideas, small and big, each with why it fits him.
4. **Balance and pacing**: what's too slow, too fast, too punishing, never seen.
5. **Lore and logic holes**: anything a Game of Thrones reader would find wrong.

For each item: what, where (file / screen), why, and how big. Rank by how much it would improve his experience.
**Don't remove anything he likes** without flagging it as a question for him. Mark anything you're unsure of as a
question for Renzio. No new big content areas (naval war, new lands) unless as an idea for later.

If you can change code too: keep changes small and separate, one idea each, and say exactly what each changes. Claude
builds and tests anything that ships (the repo has a full test gate and Renzio's release rules; see `CLAUDE.md`).

---

## 4. Where things are now (v3.6.0, 22 Dec 2026)

Recent releases, newest first (full detail in `docs/HANDOFF.md`, newest at the top):
- **v3.6.0** Every King has a temperament (just, weak, grasping, cruel, mad); the realm's discontent follows it and a bad
  King can face a rising you join, lead or oppose. "Your cause": turning on the crown is judged only by what the realm can
  see (his temperament and wrongs to you, a rising, a royal marriage, the dead walking, your agents' case, the Church,
  your infamy). Righteous / Arguable / Naked ambition decide who joins you, who defects, and Liberator vs Usurper.
- **v3.5.0** The Hollow board: six rungs of fights in the Hollow for a necromancer, paid in bodies, ghouls, a bound death
  knight, star iron shards, and the way to a sovereign. Never gold.
- **v3.4.0** The King's Eye: a meter of the King's unease about you (strength vs the crown, keeps, seats, infamy, deeds),
  envoys, yearly demands (tribute, a child at court, levies, a taken keep, a legend Pillar), schemes, and a summons that
  ends in humbling, a treason trial by combat, or being named a traitor.
- **v3.3.x** Allies ride to break your sieges; duels reach their techniques (quicker momentum) and a trained sword has more
  health; trial by combat at hearings and for outlaw chiefs; gifts for your people (forged weapons, armour, jewellery);
  lords wait for your word on trouble; no one falls in a fight you refused; a better sword lives longer.
- **v3.2.x** One pool of seven legends (they age and die; the King's Crownguard); legends from small houses and hedge
  knights; place officers where you choose; how to become High Lord shown on the goal; unique drawn weapons; the proving
  ground; seat fights and challenges.
- **v3.1.x / v3.0.x** Ruling as King (Wardens, crises, tourneys), betrothals, raising children by hand, the dead at open
  war after a reveal, the siege rework, peace on terms, siblings, Pillars earned, and the 3.0 polish pass.

**Parked ideas (Renzio's, for later)**: "warn the realm" (share the Envoy's vision with houses; each believes you or
not); smarter enemy tactics in battle (enemies never rotate tired troops or envelop); more in the roadmap's "Later" list
(`docs/roadmap.html`).

**Known open questions**: a rare "undefined" in a chronicle line was seen once and never reproduced.

---

## 5. How to play and test it yourself

- **In a browser**: serve the repo folder (`npx http-server .` or `python3 -m http.server`) and open it at phone size
  (390×844). New life starts a game. To jump ahead, use Settings → Import a backup file with a save from `saves/`
  (they're `.json` or `.json.gz`; unzip the `.gz` ones first). Good late-game saves: `saves/v3.2.9-lord-1.json.gz`
  (a King), `saves/v1.5.0-4.json.gz` (a High Lord), `saves/v1.3.8-1.json.gz` (a strong necromancer).
- **In Node (bots that play whole lives)**: `node tools/play.js fuzz 40` (random play), `LORD=1 node tools/play.js fuzz 40`
  (starting as a lord), `FOCUS=1 node tools/play.js sim 120` (a focused bot), `node tools/play.js saves saves` (play on
  from every old save). There's a sim for most systems (listed in `CLAUDE.md` → Tests), e.g. `LORD=1 FOCUS=1 node
  tools/keyesim.js 16 200` for the King's Eye.
- **Phone tests** (Playwright): `node tests/ui.js /tmp/shots` and 14 more in `tests/`, plus `tests/length.js` for page
  lengths. Audit helpers from the last polish pass are in `tools/audit/` (`walk.js`, `taps.js`, `textscan.js` ...).
- **To drive the game from code**: `require("./engine.js")` gives `BL` (all modules load). `BL.newGame`, `BL.act(s, id, opts)`,
  `BL.choose(s, i)` for event choices, `BL.fight(s, move)`, `BL.actions(s)` lists what can be done. In the browser,
  `window.__BL_UI.start(BL.load(text))` loads a save.

---

## 6. Files to read (in this order)

1. This file.
2. `docs/TASTE.md`: what Renzio wants (short; essential).
3. `docs/POLISH_BRIEF.md`: his own words for the "ultimate update" ask (19 Dec), and how that pass was run.
4. `docs/HANDOFF_RECENT.md`: the release log since the 3.0 polish pass (newest first), with numbers and his calls.
   The full log is `docs/HANDOFF.md` (very long).
5. `docs/DESIGN.md`: the design and every decision Renzio made (the "Decisions so far" section first).
6. `README.md`, `docs/PORTING.md` (which file holds which system), `docs/V2_PLAN.md` (the 2.0 plan and interface rules),
   `docs/roadmap.html` (what's shipped and what's parked).
7. `CLAUDE.md`: how Claude works on the repo (release rules, the test gate). For context; you don't have to follow it.
