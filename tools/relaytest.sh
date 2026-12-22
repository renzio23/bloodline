#!/bin/sh
# Self-test for tools/relay.sh in a throwaway folder with a pretend GitHub. No network, never touches this repo. ~15s.
R=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; F=0
ok() { if (eval "$2") >"$T/o" 2>&1; then echo "ok    $1"; else echo "FAIL  $1"; sed 's/^/      /' "$T/o" | tail -n5; F=1; fi; }
no() { if (eval "$2") >"$T/o" 2>&1; then echo "FAIL  $1 (should have been refused)"; F=1   # $3 = the reason it must give
  elif [ -n "$3" ] && ! grep -q "$3" "$T/o"; then echo "FAIL  $1 (refused for another reason)"; tail -n3 "$T/o"; F=1; else echo "ok    $1"; fi; }
now() { sed -i "s/^owner:.*/owner: $1/; s/^state:.*/state: $2/" docs/shared/NOW.md; }
git clone -q --bare "$R" "$T/hub.git" 2>/dev/null; H="git --git-dir=$T/hub.git"
for b in $($H for-each-ref --format='%(refname:short)' refs/heads); do [ "$b" = development ] || $H update-ref -d "refs/heads/$b"; done
$H update-ref refs/heads/main 793f20942e291555e812df4086bd9e02992ee0e9; $H symbolic-ref HEAD refs/heads/development
git clone -q "$T/hub.git" "$T/cx"; cp "$R/tools/relay.sh" "$T/cx/tools/"
tip() { $H rev-parse development; }; bak() { $H rev-parse -q --verify claude/backup-development; }
export CLAUDE_CODE_REMOTE=true; S="sh tools/relay.sh"

cd "$T/cx" || exit 1; mkdir -p docs/shared; [ -f docs/shared/NOW.md ] || cp "$R/docs/shared/NOW.md" docs/shared/; now codex handed-off
git add -A; git -c user.name=t -c user.email=t@t commit -qm seed; git push -q origin HEAD:development
git clone -q "$T/hub.git" "$T/cl"; cd "$T/cl" || exit 1
no "claude can't claim work handed to codex" "$S claim claude" "Only Renzio"
echo "// x" >> prosper.js; $S snap force; no "claude's backup stays off while codex has the work" "bak"
git checkout -q prosper.js
cd "$T/cx"
no "codex can't save before claiming" "$S save codex early" "has not claimed"
ok "codex claims" "$S claim codex && [ \$(git rev-parse HEAD) = \$(tip) ]"
no "an active owner can't be displaced by silence" "cd $T/cl && git fetch -q && git merge -q --ff-only origin/development && $S claim claude" "Only Renzio"
echo "// a" >> prosper.js; mkdir -p visuals; echo x > visuals/a.png; echo x > mysave.json; echo x > my.zip; rm saves/v1.1.0-0.json.gz
ok "codex saves a small change" "$S save codex 'small change' && [ \$(git rev-parse HEAD) = \$(tip) ]"
ok "images, saves and archives were left out; fixtures kept" "[ \$($H diff --name-only development~1 development) = prosper.js ] && [ \$($H ls-tree --name-only development saves/ | wc -l) = 66 ]"
git checkout -q saves; rm -rf visuals mysave.json my.zip
echo "function (" >> prosper.js; no "broken code isn't saved by accident" "$S save codex broken" "checks failed"
ok "unfinished code can be saved on purpose" "$S save codex half --wip && $H log -1 --format=%s development | grep -q wip"
git checkout -q HEAD~1 -- prosper.js; $S save codex 'fix' >/dev/null
printf '// some%s@gm%s.com\n' one ail >> prosper.js; no "a personal address is blocked" "$S save codex leak" "personal address"; ok "and nothing was committed" "[ \$(git rev-parse HEAD) = \$(tip) ]"; git checkout -q prosper.js
ok "codex hands over" "$S handoff codex claude"
no "codex can't save after handing over" "echo '// b' >> prosper.js; $S save codex late" "has not claimed"; git checkout -q prosper.js

cd "$T/cl"
ok "claude sees it's behind" "$S status | grep -q BEHIND"
no "claude can't claim from an old copy" "$S claim claude" "work you don't have"
git merge -q --ff-only origin/development; ok "claude claims after updating" "$S claim claude"
D=$(tip); echo "// c" >> prosper.js; echo x > notes.zip; I=$(git status --porcelain | cksum); $S snap force; B1=$(bak)
ok "backup pushed, development untouched" "[ -n '$B1' ] && [ \$(tip) = $D ]"
ok "backup has the edit and all fixtures, not the zip" "$H show $B1:prosper.js | tail -n1 | grep -q '// c' && [ \$($H ls-tree --name-only $B1 saves/ | wc -l) = 66 ] && ! $H cat-file -e $B1:notes.zip"
ok "working copy and staging left alone" "[ \"\$(git status --porcelain | cksum)\" = '$I' ]"
$S snap force; ok "no change, no new backup" "[ \$(bak) = $B1 ]"
echo "// d" >> prosper.js; $S snap; ok "waits 10 minutes between backups" "[ \$(bak) = $B1 ]"
touch -d '11 minutes ago' .git/relay-last; $S snap; B2=$(bak); ok "then backs up again, on top of the last one" "[ $B2 != $B1 ] && $H merge-base --is-ancestor $B1 $B2"
echo "// g" >> prosper.js; mkdir .git/relay-lock; touch -d '3 minutes ago' .git/relay-lock; $S snap force; $S snap force; B2b=$(bak); ok "a stale lock clears itself" "[ $B2b != $B2 ]"
echo "// h" >> prosper.js; (sh -c "$S bg force; kill -9 \$\$"); n=0; while [ "$(bak)" = "$B2b" ] && [ $n -lt 40 ]; do sleep .1; n=$((n+1)); done; ok "a backup finishes after its session is killed" "[ \$(bak) != $B2b ]"; sleep .3
echo 'broken(' >> prosper.js; $S snap force; B3=$(bak); ok "half-typed code is backed up too" "[ $B3 != $B2 ]"
printf '// sk-%s\n' abcdefghijklmnopqrstuvwxyz12 >> prosper.js; $S snap force; ok "a key is never backed up" "[ \$(bak) = $B3 ]"
cd "$T"; git clone -q hub.git new; cd new; ok "a fresh session finds the lost work" "$S status | grep -q 'NEWER WORK? claude/backup-development'"
ok "and can restore it" "git checkout -q origin/claude/backup-development -- prosper.js && grep -q '// d' prosper.js"
cd "$T/cx"; git fetch -q; git merge -q --ff-only origin/development; sleep 1
ok "Renzio can move the work himself" "$S claim codex --renzio-approved"
ok "a backup older than the last save isn't reported" "! $S status | grep -q NEWER"
no "the old owner is then refused" "cd $T/cl && git checkout -q prosper.js && echo '// e' >> prosper.js && git fetch -q && git merge -q --ff-only origin/development; $S save claude stale" "has not claimed"
cd "$T/cl"; $S snap force; ok "and its backups stop" "[ \$(bak) = $B3 ]"
cd "$T/cx"; git remote set-url origin "$T/nowhere"; echo "// f" >> prosper.js; $S save codex offline >"$T/off" 2>&1
ok "no push access: committed locally and says so" "grep -q 'NOT on GitHub' $T/off && git log -1 --format=%s | grep -q offline"
ok "main never moved" "[ \$($H rev-parse main) = 793f20942e291555e812df4086bd9e02992ee0e9 ]"
[ $F = 0 ] && echo "relay self-test passed" || echo "relay self-test FAILED"; exit $F
