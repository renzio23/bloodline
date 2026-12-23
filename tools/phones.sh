#!/bin/sh
# v7.0.0: phone tests, three at a time (each has its own port). usage: sh tools/phones.sh ui realm living ...   (no names: all of them)
cd "$(dirname "$0")/.." || exit 1
export PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-/opt/pw-browsers} NODE_PATH=${NODE_PATH:-$(npm root -g)}
ALL="frozen length ui crown intrigue darkness tales forge siege realm court dynasty depth replay fealty bonds estate roster politics legacy worldmap living painter steelart homeart ceremony"
D=${OUT:-$(mktemp -d)}; mkdir -p "$D"; T0=$(date +%s)
echo ${*:-$ALL} | tr ' ' '\n' | xargs -P "${JOBS:-3}" -I{} sh -c "s=\$(date +%s); node tests/{}.js $D/shots > $D/{}.log 2>&1; r=\$?; echo \"{} \$r \$((\$(date +%s)-s))s \$(tail -n1 $D/{}.log | cut -c1-160)\""
echo "logs: $D · $(( $(date +%s) - T0 ))s"
