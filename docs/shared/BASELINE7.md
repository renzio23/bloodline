# Where 7.0 starts from

Measured on 6.0.0 (`6de94db`), 23 Dec 2026, before any 7.0 code. Later milestones compare with these.

| What | 6.0.0 | How |
|---|---|---|
| Lord, 640 lives each on the same seeds | 5.7: 561, median season 28 · 6.0: 549, median 28. Over all lives 30 and 30, difference between −1 and 1 | climb on equal seeds |
| Lord by road, 80 lives each (two halves) | family 26/24 · wed 26/25 · village 24/23 · debt 26/25 · ask 25/21 · **lists 54/38**, 51 of 80 there by season 60 | `LAND=` |
| Quiet rich reign, 8 reigns of 100 seasons | median pile 597,957 (132,172 to 2,383,165) | `node tools/quietsim.js` |
| Unasked scenes a year | before land 7.3 · lord 6.1 · crown 8.6 | `scenesim 6 160 7` |
| Scenes heard word for word before | 36% of 805 in 51 years | `echo 4 160 5` |
| Commonest | gc_house 514, ty_bout 323, ty_melee 250, ty_end 207, ty_open 195 | `scenesim` |
| Pages over 1,266 px in the largest save | drill 2,191 · contracts 1,854 · the Wall 1,676 · a blade 1,566 | `LENGTH_SAVES=v3.2.9-lord-2 node tests/length.js` |
| Menu ready, at speed and four times slower | 220 ms · 447 ms | `node tools/phonespeed.js` |
| Slowed: Home, Realm, a season, longest hold-up (largest save) | 61 · 97 · 73 · 105 ms | the same |

**The slower climb in 6.0 was chance.** 5.7 and 6.0 on 640 equal seeds land on the same season. The one real difference is by road: somebody who only rides in tournaments takes about twice as long.

`v3.2.9-lord-2` isn't in `tests/length.js`'s default list yet, because it fails today. It goes in when those four pages are short enough (no new allowances).
