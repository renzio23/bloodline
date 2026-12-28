#!/bin/sh
# The full gate, for LARGE changes only (AGENTS.md, "Testing by risk"): every phone test in two lists side by side, the rule tests, both fuzzes, then old saves.
# usage: sh tools/gate.sh [talecheck]    (in the background; add "talecheck" when events changed)
cd "$(dirname "$0")/.." || exit 1
export PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-/opt/pw-browsers} NODE_PATH=${NODE_PATH:-$(npm root -g)}
node tools/modcheck.js || exit 1   # v2.8.0: index.html, sw.js and modules.js agree
run() { for t in "$@"; do node tests/$t.js /tmp/shots >/tmp/g_$t.log 2>&1; echo "$t $? $(tail -n1 /tmp/g_$t.log)"; done; }
run ui crown intrigue darkness tales forge siege worldmap living painter steelart homeart ceremony polish maplabels battlebars treeside nozoom swordhand arms words told played graveside winover castles mapsize swords claimpages lesserpage people treaty deadliving battlefit glass showing owedpages crownpages alonepages nightpages wardenpages keeping > /tmp/gA.log &
run realm court dynasty depth replay fealty bonds length estate roster politics legacy mapspeed armies kinseats comfort closeout-phone frozen friendpages hollow overpages holdpages rideout > /tmp/gB.log &
wait
# v7.12.1: the live version takes this one: the save kept, the old cache gone, opens offline
UP=$(mktemp -d); if git archive origin/main 2>/dev/null | tar -x -C "$UP" 2>/dev/null && [ -f "$UP/sw.js" ]; then node tests/upgrade.js "$UP" > /tmp/g_upgrade.log 2>&1; echo "upgrade $? $(tail -n1 /tmp/g_upgrade.log)" >> /tmp/gB.log; else echo "upgrade NOT RUN: no copy of the live version here (git fetch origin main)" >> /tmp/gB.log; fi
cat /tmp/gA.log /tmp/gB.log
sh tools/rules.sh   # rule tests (v5.2.0: all of them; v7.0.0: four at a time, the list is in there)
node tools/play.js fuzz 120 > /tmp/gf1.log 2>&1 & LORD=1 node tools/play.js fuzz 120 > /tmp/gf2.log 2>&1 & wait
tail -n1 /tmp/gf1.log; tail -n1 /tmp/gf2.log
# v2.7.10: an error inside an event choice is caught and printed, not counted by fuzz: count those too (must be 0)
echo "caught errors in fuzz: $(cat /tmp/gf1.log /tmp/gf2.log | grep -c Error)"
node tools/play.js saves saves 2>&1 | tail -n1
# v7.0.0: does the realm agree with itself? People, blades, offices and what two pages say, every season
node tools/truthcheck.js 8 160 > /tmp/gt1.log 2>&1 & LORD=1 FROM=50 node tools/truthcheck.js 8 160 > /tmp/gt2.log 2>&1 & SAVES=saves node tools/truthcheck.js 66 8 > /tmp/gt3.log 2>&1 & wait; tail -qn1 /tmp/gt1.log /tmp/gt2.log /tmp/gt3.log
if [ "$1" = "talecheck" ]; then for i in 0 1 2; do FROM=$i node tools/talecheck.js 1 > /tmp/gc$i.log 2>&1 & done; wait; tail -qn1 /tmp/gc0.log /tmp/gc1.log /tmp/gc2.log; fi   # v7.8.0: the same three sets of lives as talecheck 3, side by side
echo "gate done"
