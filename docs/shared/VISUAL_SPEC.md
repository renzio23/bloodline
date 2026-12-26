# Visual spec: a living medieval manuscript on a phone

The page feels like a small book a household has kept for centuries. The emotional focus is a name, a promise, a place or an object. If a picture can change with the world, draw it from the game's state. Routine orders take a thumb's movement; a coronation may breathe. Codex set this direction and Renzio loves it: extend it, don't replace it.

## Colour (from `index.html`)
| Use | Value |
|---|---|
| Page, second surface | `#121014` `#18141B` |
| Cards, controls, keyline | `#1F1A24` `#271F2D` `#352C3C`, radius 12, buttons about 10 |
| Text: main, second, dim | `#EFE8EF` `#B3A8B7` `#857A8A` (dim only for optional things) |
| Commitment, seals, urgency | `#6E1222` `#8F1A2E`. Red is reserved for these |
| Bone, gold, header name, copper | `#E9DFC9` `#D8AC3C` `#FFF1D6` `#B88D52` |
| Night, safe, caution, danger | `#A796FF` `#74C487` `#E3A44A` `#EA6767`, always with a word or shape too |
| Comparison tables | captions `#EFD298`, gains `#A5DDBA`, losses `#FFAE8B`, figures right-aligned |

## Type
- Headings: Cinzel 600/700, falling back to Georgia, Times. Line height 1.15, tracking .01em. Header name 20 px, subtitle 13, card titles about 19.
- Body: system sans 16 px / 1.5. Secondary 14. 12 only for short extras. Ledger notes may use Georgia 16 with a thin copper rule. Long text stays in mixed case.
- Late CSS rules override earlier ones: check the computed result, with and without web fonts. Never shrink text to fit a budget.

## Layout
- Check 360x740 (narrow), 375x667 (short), 390x844 (main). One vertical flow; pop-ups scroll inside with a clear way out. Targets 44 px or more. Safe areas, zoom, larger text, focus and reduced motion respected. Decorative SVG is `aria-hidden`.
- **Home:** heraldry and ruler over the seasonal strip; place, season, year, resources, search, settings; then urgent named problems, a decision under the seal, a few shortcuts, the season button by the thumb. Never repeat the immediate decision in a second header.
- **Sheets:** small Back, title, a picture if earned, one readable set of consequences, one primary action, a way back. Return to the same sheet, section, target and scroll.
- **Rosters, laws, factions, missions:** detail on demand. Simple actions stay one tap. Grants, releases, executions and unclear surrenders get a deliberate review.
- Show true cost, timing, who is involved and which post opens up. No "+0", no false precision, a reason on anything disabled.
- Three moods: everyday rule is quick and sparse; danger puts threat and answer within reach; ceremony gets space, a seal and one strong sentence.

## Painting and drawing (all in code: canvas or SVG, no image files, offline)
- **The hand (7.0).** Flat paint, dry ragged edges along the brush, streaks, a dark line heavier on the shadow side, a little paper grain. No models, no worked-out light: each highlight is a shape somebody chose. `paint.js` holds the brushes, and every painted thing uses them.
- **The country (7.0).** Each province keeps its own earth, plants, stone and one landmark (`art-land.js`), and the same ones when you stand in it (`art-ground.js`). Season, war, damage and the Gloam come from real records only. Names stand where they cover the fewest places.
- **The battle (7.7): the war table.** Seen from straight above, like a historian's map: flat pieces on our own painted ground (`art-map.js`), no little soldiers, no tilted view. It replaced 7.5's painted soldiers (Renzio, 25 Dec 2026).
  - **A piece** (`art-table.js`): about twice as wide as it's tall, clear gaps, a black border and a bold black sign from corner to corner. Foot a cross, thick for the well armed, thin for the rest; horse one stroke with the upper left half paler; bows a dot; beasts and each kind of dead their own. It stands for a round number of men, said in the corner. More men, more pieces, more ground, and both armies on one scale.
  - **Whose.** One muted colour a side from its banner. If the two look alike to anybody's eyes the enemy takes another colour of its own. Lords who come to you keep theirs. The dead are bone, the Gloam its own.
  - **What happens.** Pieces slide into formation, press where lines meet, crack as men fall, and spin off when they break. The fallen, ash and turned earth stay on the ground. Fire, fog and the rising dead show only when they were used. Nothing stands on a cliff, in a wood, or in the sea.
  - **Who leads.** A small round crest on their piece: a crown for you, gold and a sword for a Pillar, a steel or bronze ring and their own mark for a captain, a stud for a lieutenant, iron for theirs. One plaque at a time, by a tap or for a great moment, never over the fighting. No faces; there is room for them later.
  - **Work.** Pieces are painted once and kept already turned. A phone that can't keep up gets moving pieces a little less sharp, never late. Simple pictures is the same map on plain ground; motion off gives three moments to choose from.
- **The service.** `painter.js` owns every canvas. A page calls `PT.slot(kind, facts, { w, h, alt, label })`: `alt` is the plain drawing that shows until the painting is ready, and instead of it. Work goes in short steps and stops when the page is left. New art goes in an `art-*.js` file, fetched when first needed, listed in `sw.js`, with `samples` so `tests/painter.js` can try it.
- **Moments (7.0).** Six bright and three dark (`art-rites.js`), on the rooms, fields and map the player already knows. The room changes first; people are small and seen from behind or far off. First time in a life: the whole page, a title, one sentence, one tap. After that: a strip over the words. Never a timer. The supernatural three are the quietest, and the Gloam has no sound.
- **Facts, not the save.** A painter is given only what changes the picture. `facts.js` works that out and is the one place a secret could leak, so it never says what the player doesn't know.
- The same facts always give the same picture. No `Math.random`, none of the game's dice.
- Settings: Painted, Simple, Automatic. Everything below still has to stand on its own as a drawing.
- **Woodcut** (`ui.js` `woodcut`, 380x82): seeded by place, never by the game's dice. Seasonal sky, moon or sun, layered hills, winding water, warm windows, ink towers, a little heraldic red, few fine strokes. Text stays readable on top. Night and occupation change the palette; the ancestral hall appears where it stands.
- **Landmarks:** Kessmoor windmill, Wintermarch pines and snow, Riverholds bridge, Crownlands skyline, Greyspine crossing, Duskmere bare tree, Sunvale furrows, Saltreach sail. Repairs appear only where the record proves them.
- **Heraldry:** `bannerSVG` with the saved arms; `estateSeal` floats the shield over a print with gold hairlines.
- **Building marks** (`ui-sheets.js` `worksMark`): engraved outlines on a 32 grid, shown at about 27 px. Rarer buildings still share a diamond and need their own.
- **Trial strip** (`ui-fight.js` `trialFrieze`, 320x52): mirrored helms, crossed swords over a disc. Coronation, marriage, funeral, discovery, oath and succession deserve equally restrained compositions. A succession should change the mood of the existing home.
- **Places on the map (7.9.2, `art-keeps.js`):** drawn over the paint, never in it. Pale stone, one dark ink line, dark roofs; five shapes (city, seat, castle, town, keep), seats largest. The shield sits on the foot of the wall: dark edge, then a rim (gold yours, bone others, red at war), then the colour, or the arms on a seat. Long split pennant yours, small point a sworn lord's, crossed swords an enemy's. Quiet ground round each. At Fit only seats and your own; names under the shield; stones, graves and fords smaller and beside, never on it.
- **Map:** always recognisably Thalmere. Keep coordinates, IDs, links, zoom, lenses, tap targets and the matching list. Engraved forests, peaks, rivers, ports and roads; clear borders and readable names. Damage, rebuilding, allies and the Gloam show without hiding the target.
- No portraits, photorealism, emoji in place of icons, or full-screen interruptions.

## Weapons
**Kind and quality by shape (7.8.0, `BETTER` in `art-smith.js`):** plain is honest and worn; good has cleaner steel and a better shape; master has brass fittings and a line of runes; a smith's best has gold, engraving and a ruby; starfall is dark star-metal, small jewels and the owner's sigil. No glow. See them all at phone size before changing one.

**The rule:** the whole weapon, lying flat, hilt left and point right, end to end in its strip, true proportions, quiet ground. Never cropped, zoomed or scrolled. A tap may open a larger painting, and only there does the setting tell whose it is.

Six great blades, each known by its outline alone:

| Blade | Look |
|---|---|
| Embertide | dark rippled steel waisted like a flame, a thread of ember, bronze, bright edges, a guard of forged flame |
| Greyveil | broad, heavy and pale, three grooves, short thick guard, lobed pommel, hide grip |
| Crownfire | straight and royal, guard of crown points, gold laid in the steel, orb pommel |
| Highwatch | long and needle-narrow, guard like a mountain ridge, dark leather |
| Mourncall | black, narrow, split by a slot, wings for a guard, a listening raven's head |
| Zenith (`sunder`) | a **spear** of starfall iron, a sun and its rays under the head |

Four more live on in old saves, plainer: Riverglass (clear, slender, a wave for a guard), Saltgrief (pitted, sea green, notched), Redthorn (red in the grain, thorns), the Nameless Blade (leaf-shaped, almost no guard). Forged blades keep the kind, fittings, name and words their owner chose. Quality changes metal and finish, never size or glow. A mark of age or repair needs a line in the blade's own log.

## Armour (7.9)
- On a stand, with no face and nobody in it. Dark fine steel, layered plates, etched edges. Gold trim, never jewels. Knights, not fantasy.
- Leather, mail, plate and master plate are told apart by outline and surface at the size of a thumbnail.
- In the dark: blackened steel, a hood, ribs beaten out of the plate, a still bone mask or your own helm, torn cloth, horns of bone only when the art is strong. Never a skeleton costume. No arms on it while it's a secret.
- `art-armour.js`; a weapon kind lies at the same size at every quality (`SIZE`, art-smith.js).

## Home, the chest and the family tree
- One painted room, edge to edge, 162 px high at 390 wide; the place's name and one line on a dark foot. The room is a button, and so is the chest. No other picture on Home, so the header has none there.
- Wealth is furniture: cup metal, chair, cloth, tapestry, rug, curtains, candles, plaster. Rank is only the building.
- Mourning takes the colour out and the fire away for two seasons, then leaves the empty chair.
- The tree is parchment: ink for the dead, red for the living, a gold line under whoever ruled, a double stroke for a marriage. Names 15 px, years 12 px, 44 px high.
- New stone on the map: clean blue or red roofs, pale towers, long banners; a gilded tower only at the third stage.

## Every screen that had no look of its own (7.0, finished)
| Screen | What it has |
|---|---|
| Main menu | The painted country of the last life's seat, in its season, its arms over it. With no life yet: Highgate in autumn |
| Character creation | The town you'd start from, painted inside the card you've picked |
| Season report | Words first: three lines, each a door. A death keeps its painted strip; nothing else gets one |
| Equipment | The weapon strip, the coat and blade beside their rows, the tap to the laid-down painting |
| Companies | Rows, because there can be twenty of them and you're comparing. A captain's weapon is on the captain's page, your banner in the painted hand on yours |
| Holdings, charters, great works | The keep from the ground, as it stands: scaffold, burnt fields, siege lines, the finished work |
| Court | The round table. It's a control and it reads at a glance, so it stays drawn |
| Family | The parchment tree, and a page a life |
| Succession, the first charter, a wedding, a crown, a death, a great victory, the first secret, the Gloam | A page of their own the first time, a strip after |
| The end of a line | The room with the fire out, the arms, and what the chronicle remembers |
| Book of the Pillars | Names and years, like a book. Weapon and coat are on each person's own page |
| Chronicle | Writing. Its pictures are elsewhere: the Legacy lens on the map, the chest, the films of battles |
| Duels | Words and the tell. Most foes' weapons aren't recorded, and a drawn one would be made up; a legend's is on their own page |
| Other events | Words. A picture of a scene that could show the wrong person or place is worse than none |
| The white flag, and peace | The plain sheet: what it's about, then the usual terms, the price in the button's first line |

**One look for the same thing.** A pop-up starts with Back and a title and ends with Back (nothing changed), Done (you were choosing) or one red button (there's only one way on). The price is in the button's first line, what it does in the second. What you can't do is greyed and says why, on the button or the line under it. Nothing you tap is under 44 px to a finger; a small pill has an invisible ring (`::after`). `tests/polish.js` holds most of this.

## Judging your work
Take screenshots at the three sizes and compare with the live screen next to it. The approved reference shots are in Renzio's private backup; ask him for one only if this page isn't enough. Don't commit screenshots.
