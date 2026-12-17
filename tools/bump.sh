#!/bin/sh
# Bump the version everywhere it's declared (engine BL.VERSION, ui APP_VERSION, sw VERSION, the tests' title checks).
# usage: sh tools/bump.sh OLD NEW    e.g. sh tools/bump.sh 1.8.44 2.0.0
cd "$(dirname "$0")/.." || exit 1
O=$(echo "$1" | sed 's/\./\\./g'); N=$2
sed -i "s/^BL.VERSION = \"$O\"/BL.VERSION = \"$N\"/" engine.js
sed -i "s/^const APP_VERSION = \"v$O\"/const APP_VERSION = \"v$N\"/" ui.js
sed -i "s/^const VERSION = \"bl-$O\"/const VERSION = \"bl-$N\"/" sw.js
for f in tests/crown.js tests/court.js tests/intrigue.js tests/dynasty.js tests/darkness.js tests/depth.js tests/tales.js tests/fealty.js tests/siege.js tests/bonds.js; do sed -i "s/text=v$O\"/text=v$N\"/" "$f"; done
grep -c "$N" engine.js ui.js sw.js tests/crown.js tests/court.js tests/intrigue.js tests/dynasty.js tests/darkness.js tests/depth.js tests/tales.js tests/fealty.js tests/siege.js tests/bonds.js | tr '\n' ' '; echo
