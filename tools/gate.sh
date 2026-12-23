#!/bin/sh
# The full gate before every push (CLAUDE.md): 15 phone tests (v2.0.0: + length) in two parallel lists, then both fuzzes in parallel, then old saves.
# usage: sh tools/gate.sh [talecheck]    (~8 minutes on 2 cores; add "talecheck" when events changed)
cd "$(dirname "$0")/.." || exit 1
export PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-/opt/pw-browsers} NODE_PATH=${NODE_PATH:-$(npm root -g)}
node tools/modcheck.js || exit 1   # v2.8.0: index.html, sw.js and modules.js agree
run() { for t in "$@"; do node tests/$t.js /tmp/shots >/tmp/g_$t.log 2>&1; echo "$t $? $(tail -n1 /tmp/g_$t.log)"; done; }
run ui crown intrigue darkness tales forge siege > /tmp/gA.log &
run realm court dynasty depth replay fealty bonds length estate roster politics legacy worldmap frozen living > /tmp/gB.log &
wait; cat /tmp/gA.log /tmp/gB.log
for t in decisions land lineage ultimate closeout coin works promises service wars command council life accounts hierarch royal locals kin echoes cases retold rites lent north shade steel home summon plain standing region cause grants reign lists hearth pledge gate2 review6; do echo "$t $(node tests/$t.js 2>&1 | tail -n1)"; done   # rule tests (v5.2.0: all of them), seconds each
node tools/play.js fuzz 120 > /tmp/gf1.log 2>&1 & LORD=1 node tools/play.js fuzz 120 > /tmp/gf2.log 2>&1 & wait
tail -n1 /tmp/gf1.log; tail -n1 /tmp/gf2.log
# v2.7.10: an error inside an event choice is caught and printed, not counted by fuzz: count those too (must be 0)
echo "caught errors in fuzz: $(cat /tmp/gf1.log /tmp/gf2.log | grep -c Error)"
node tools/play.js saves saves 2>&1 | tail -n1
[ "$1" = "talecheck" ] && node tools/talecheck.js 3 2>&1 | tail -n1
echo "gate done"
