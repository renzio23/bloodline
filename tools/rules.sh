#!/bin/sh
# v7.0.0: every rule test, four at a time (the box has four cores). usage: sh tools/rules.sh [names]   prints only what failed, then a count
cd "$(dirname "$0")/.." || exit 1
ALL="alone nightmap warden nobodys shelves oddjobs nightwords review91 decisions land lineage ultimate closeout coin works promises service wars command council life accounts hierarch royal locals kin echoes cases retold rites lent north shade steel home summon plain standing region cause grants reign lists hearth pledge gate2 review6 nextinline family facts marks geography battle keepsake lasting moments truth quiet waiting names wording roles repairs field coats forms tall chairs oneid sword stakes fits tidings proving legarms zeal armoury twoswords looks bones healing firstsmith win claim ladies night lesser allies sweep feuds sparks hope loyal mourners silver risen bodies coldlord underroad known afterdeath lines friends first remember circle idle openings wanted places oath beasts whose liege houses holds noticed learned seen answers gifts owed kings years doors opened ruling outside"
D=$(mktemp -d); T0=$(date +%s); N="${*:-$ALL}"
echo $N | tr ' ' '\n' | xargs -P "${JOBS:-4}" -I{} sh -c "node tests/{}.js > $D/{}.log 2>&1 || echo {} >> $D/failed"
for t in $(cat "$D/failed" 2>/dev/null); do echo "FAIL $t"; grep -iE 'fail|not ok|Error' "$D/$t.log" | head -5; tail -n2 "$D/$t.log"; done
echo "rules: $(echo $N | wc -w) run, $(cat "$D/failed" 2>/dev/null | wc -l) failed, $(( $(date +%s) - T0 ))s"; [ ! -f "$D/failed" ]
