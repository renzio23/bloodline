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

## Drawing (code-drawn SVG only, small, offline)
- **Woodcut** (`ui.js` `woodcut`, 380x82): seeded by place, never by the game's dice. Seasonal sky, moon or sun, layered hills, winding water, warm windows, ink towers, a little heraldic red, few fine strokes. Text stays readable on top. Night and occupation change the palette; the ancestral hall appears where it stands.
- **Landmarks:** Kessmoor windmill, Wintermarch pines and snow, Riverholds bridge, Crownlands skyline, Greyspine crossing, Duskmere bare tree, Sunvale furrows, Saltreach sail. Repairs appear only where the record proves them.
- **Heraldry:** `bannerSVG` with the saved arms; `estateSeal` floats the shield over a print with gold hairlines.
- **Building marks** (`ui-sheets.js` `worksMark`): engraved outlines on a 32 grid, shown at about 27 px. Rarer buildings still share a diamond and need their own.
- **Trial strip** (`ui-fight.js` `trialFrieze`, 320x52): mirrored helms, crossed swords over a disc. Coronation, marriage, funeral, discovery, oath and succession deserve equally restrained compositions. A succession should change the mood of the existing home.
- **Map:** always recognisably Thalmere. Keep coordinates, IDs, links, zoom, lenses, tap targets and the matching list. Engraved forests, peaks, rivers, ports and roads; clear borders and readable names. Damage, rebuilding, allies and the Gloam show without hiding the target.
- No portraits, photorealism, emoji in place of icons, or full-screen interruptions.

## The ten named blades
Readable by silhouette at small size: metal gradients, engraving, leather, guard shape, gems used sparingly. Compare with the existing drawing before redrawing; keep class, lore and owners.

| Blade | Look |
|---|---|
| Embertide | dark rippled steel, ember red, bronze |
| Riverglass | pale blue steel, engraved silver waves |
| Greyveil | smoky silver, restrained black |
| Crownfire | gold guard, crown detail |
| Highwatch | angular mountain fittings, dark leather |
| Mourncall | blackened fittings, fine funerary script |
| Sunder | heavy ironwork, angular silhouette |
| Saltgrief | weathered silver, sea green |
| Redthorn | thorn guard, deep red grip |
| Nameless | ancient, strikingly plain |

## Still to draw
Main menu, character creation, season reports, equipment, companies, battlefield, holdings, court and family, succession, Chronicle, Book of the Pillars, duels, events, the supernatural. The white-flag peace sheet has no approved look yet: borrow from its neighbours.

## Judging your work
Take screenshots at the three sizes and compare with the live screen next to it. The approved reference shots are in Renzio's private backup; ask him for one only if this page isn't enough. Don't commit screenshots.
