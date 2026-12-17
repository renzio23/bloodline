# Bloodline 2.0: the plan

**Approved by Renzio on 17 Dec 2026.** He gave Claude complete control and creative freedom over this plan ("if I gave you complete freedom on improving the game, polishing the UI, making it easier to understand while keeping the complexity and depth, and polishing the plot, the fights, everything, what would you do?"). He read the honest review below, said he took it in completely, and approved the plan. His one condition: **no feature he likes is removed** (the Pillars, lords, starfall weapons, the Hollow, sovereigns, shadows, sieges, the dynasty, chapters…). 2.0 is a series of updates to the same game and the same saves, not a rewrite. If anything ever looks worth cutting, ask him first with the reason; nothing goes without his OK.

Version numbering: phase 1 ships as v2.0.x, phase 2 as v2.1.x, phase 3 as v2.2.x, and so on. Each phase is still several small releases (1-3 changes each), each through the full test gate, each pushed only when he says "push it". The last 1.x release was v1.8.44.

## The honest review (17 Dec, v1.8.44)

**In short:** a great premise and unusual depth for a text game (37 modules, ~17,000 lines, 341 events, systems that touch each other), but right now it's a rich simulation more than a great game. It has grown wide instead of coherent: too easy, too hard to read, and too light on story for how much is in it.

**Good:** the hook (a secret necromancer founding a dynasty while hiding from the Church); the climb from nobody to lord (the best part: a clear ladder); a grounded, consistent tone with original names; a strong test gate and old saves that still load from v1.1.

**Problems:**
1. **Too many systems, too little weight each.** A lord has ~22 actions a season and a dozen meters (gold, food, renown, infamy, suspicion, mana, favour, loyalty, bonds, prosperity, Hollow room, opinions). Most effects are small percentages (+6%, ×0.92) nobody can feel. Overlaps: missions, shadows, Pillar errands, Send a lord and adventurers do similar jobs.
2. **Too easy, little tension.** A simple bot reaches Lord ~85% of the time, wins ~88% of battles, and two thirds of bot lives end as King. Losing is rare, death rarer, and the darkness arrives a generation late.
3. **You can't see why things happen.** Rules live in (i) texts and long reports; odds shown for some actions, not others. Renzio keeps asking "what does +50 do?", "where's Ferrus?", "what happened to the night missions?". Content hides behind random chances (3% a season, events that return 10 seasons later).
4. **The interface grew by accretion.** Four layers of navigation (tabs, section pills, folds, pop-ups); some pop-ups paged, others walls of text; ui.js is ~2,900 lines with 200+ very long lines; almost nothing visual besides heraldry, the map and battle replays.
5. **The story is thin.** The Gloam and the Envoy are framing devices, not a plot. People are stat blocks with names. 341 events repeat over a 100-year life. The best premise (hiding your magic) is just a meter: no cat-and-mouse with a witchfinder you know by name.
6. **Fights are solid but solvable.** Best play is mechanical (parry attacks, feint guards, parry heavies); the sim wins that way and it gets rote. Weapons are tuned within 2 points of each other: balanced, but the choice barely matters. Battles are mostly numbers; you rarely see why a tactic worked.
7. **Pacing sags in the middle.** After the climb everything unlocks at once with no clear goal (chapters, v1.8.43, patch this but don't fix it). Being King has little to do.
8. **Process, including Claude's part.** Almost every release reacts to one playtest message; things are added and almost nothing is cut; some fixes were patches rather than designs (rents ×1.5 and the prosperity multiplier on top of an economy that already didn't add up). Balance comes from bot sims that play nothing like Renzio.

Scores (for a player who isn't Renzio): depth 8, premise 9, clarity 4, challenge 4, story 5, feel and polish 5.

## On "easy" (Renzio's point, and the answer he accepted)
Renzio: the easy feeling is meant to make you feel powerful, like Sung Jinwoo once he got his powers. Agreed on the feeling: Bloodline is a power fantasy with fast progression and big spikes. But Solo Leveling works through **contrast**: the world keeps throwing things that could kill him (the double dungeon, Igris, the Ant King); each power is earned against a bigger threat, and then he crushes what used to terrify him. Today Bloodline gives the power without the resistance, so it feels flat, not powerful. The rule: **easy to win, hard to win cleanly.** You rarely lose, but victories cost men, secrets, people and time; each chapter has a threat that genuinely scares you at first and that you visibly outgrow. Hard costs, not hard failure.

## The plan

### 1. A clear spine: chapters → ambitions → your season
- Four agenda slots a season: **You, Your companies, Your court, Your dead.**
- Each slot shows 3-4 suggested actions tied to your ambitions, plus "Everything else", instead of 22 tiles at once.
- At most **one crisis a season**: a single decision card with 2-4 choices.

### 2. Fewer, bigger levers
- **One Errands board** for missions, shadows, Pillar errands, Send a lord and adventurers. You choose who goes (a spy, a shadow, a Pillar, a lord, adventurers); each keeps what makes it different.
- **Tiers you can feel instead of tiny percentages**: Ruined / Poor / Steady / Thriving, Loyal / Wary / Hostile. If a change wouldn't move a tier, it probably shouldn't exist. The effects stay underneath.
- **Fewer meters on screen**: gold, renown, suspicion, mana and a few relationship tiers; the rest as tiers.
- **Rebuild the economy by design** so rents, wages and prosperity add up without stacked multipliers (remove `C.RENT_MULT` as a patch; fold prosperity into one rent formula). Saves migrate.

### 3. Power with resistance
- **"Arise" moments**: raising a big dead, a rank-up, a sovereign kneeling gets a full-screen moment, then a visible jump in strength.
- **A threat ladder per chapter**: a bandit king → a rival house → a witchfinder general → a tide's general → the Envoy's master.
- **A nemesis who grows with you**: a named witchfinder whose investigation is a cat-and-mouse thread (clues, close calls, a final confrontation), not just the suspicion meter.
- **Power you can see**: "Your strength vs theirs" before a fight; afterwards, "Last year this would have killed you."

### 4. A real story with a cast
- About **10 recurring named characters with arcs**: the Envoy, the witchfinder, a rival heir, your spouse, your eldest child, your First Pillar, a sovereign who argues with you, a Church figure. Each has a voice, wants things, remembers what you did.
- **3-5 story beats per chapter**, triggered by your state, so something is always happening.
- **The Envoy's agenda unfolds across generations**, with a mid-game twist (what his master actually wants).
- **Events stop repeating**: bigger chains, cooldowns per life, variants by chapter.

### 5. Fights you have to read
- **Bosses with phases**: at half health the pattern changes and the tells lie more.
- **Momentum**: clean parries build it; spend it on your sword techniques, so ranks give moves, not just numbers.
- **Weapons as movesets, not stat bumps**: the axe breaks guards, the spear owns the first exchanges, the arming sword chains feints, the greatsword staggers.
- **Battles as three decisions** (the plan, the turning point, the pursuit), then a one-line "why you won".

### 6. The game explains itself
- **Every action previews** cost, odds and what changes before you commit.
- **Every result gives one "why" line.**
- **A Codex** collects the rules you've met, so (i) texts shrink.
- **Rumours instead of hidden chances**: visible leads for hidden content ("Something hammers under the Ashen Reach"), including sovereigns, the night life, lairs.

### 7. Interface rules (no pop-up or page ever feels too long)
1. **One screen per page.** If it doesn't fit ~1.5 phone screens (390×844), split it into tabs or steps.
2. **One card shape everywhere**: title, a one-line summary, at most 3 key facts as chips, then actions; details go in a fold.
3. **Intros are 2 lines at most**; anything longer goes behind (i) or into the Codex.
4. **Lists longer than 6 fold** behind "N more", sorted by what matters now.
5. **Decisions are 2-4 buttons**, each with a one-line consequence. One primary action per page.
6. **The season report is a digest**: the 3 lines that matter, the rest folded by topic.
7. **Two levels of navigation**: tab → page. Section pills and folds used sparingly and the same way everywhere.
8. **One visual language for numbers**: bars for progress, tier chips for state, odds pills for chances.
9. **Length tests**: the phone tests measure page and pop-up heights and fail the build when one is too long.
10. Refactor ui.js into smaller files by tab as part of this (no build step: plain script tags like the other modules).

### 8. Onboarding
The first two years become a guided arc: one new system per season, each introduced by a character, not a wall of text. Existing saves skip it.

### 9. How we work
- Claude pushes back more; every release removes or simplifies something as well as adding.
- A short design note per system (in DESIGN.md) before building it.
- Sims tuned to play more like Renzio, plus a short playtest checklist per release.

## Order

| Phase | Versions | What | Why first |
|---|---|---|---|
| 1 | v2.0.x | Interface rules (incl. length tests), season digest, action previews and "why" lines | Everything after benefits; fixes the most daily pain |
| 2 | v2.1.x | Consolidation: Errands board, tiers, economy rebuild | Cut the clutter before adding anything |
| 3 | v2.2.x | Agenda slots, Rumours, Codex, onboarding | Gives the loop its spine, solves discovery |
| 4 | v2.3.x | Cast, nemesis witchfinder, chapter story beats, the Envoy's arc | The story gets faces |
| 5 | v2.4.x | Fights: phases, momentum, movesets; three-decision battles | Depth where power is felt |
| 6 | v2.5.x | Arise moments and the threat ladder | The Jinwoo feeling, earned |

Phase 2 touches saves: write migrations that convert them (the 61 saves in `saves/` must keep loading). Add a few v2 saves to `saves/` whenever the save format changes.

## Renzio's picks for phases 4-6 (17 Dec 2026, decision cards)
He chose to have all six phases built back to back and to review the design calls at the end. His picks:
- **The Envoy's master (the mid-game twist): a king beneath the Gloam.** The shadow realm's ruler wants a door into Thalmere, and your dead are his doorway. Ties the tides, starfall ore and the sovereigns into one threat.
- **The witchfinder nemesis: an order that passes it on.** Each witchfinder trains an apprentice who remembers your house; beating one leaves a vengeful successor, so the feud spans generations.
- **Hero death: death with a warning.** A chapter's threat can kill your hero, but only after a clear warning and a chance to flee or bargain. Otherwise losing costs men, scars, kin or blades.
