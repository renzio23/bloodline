#!/bin/sh
# Self-test for tools/relay.sh in a throwaway folder with a pretend GitHub. No network, never touches this repo. ~40s.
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
export CLAUDE_CODE_REMOTE=true; S="sh tools/relay.sh"; as() { export CLAUDE_CODE_REMOTE_SESSION_ID=$1; }; own() { $H show development:docs/shared/NOW.md | sed -n "s/^owner: *//p" | head -n1; }; as session-one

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
ok "a takeover alone doesn't hide what was never saved" "$S status | grep -q 'NEWER WORK? claude/backup'"
echo "// k" >> prosper.js; $S save codex 'codex goes on' >/dev/null; ok "a backup older than the last save isn't reported" "! $S status | grep -q NEWER"
no "the old owner is then refused" "cd $T/cl && git checkout -q prosper.js && git fetch -q && git merge -q --ff-only origin/development && echo '// e' >> prosper.js; $S save claude stale" "has not claimed"
cd "$T/cl"; $S snap force; ok "and its backups stop" "[ \$(bak) = $B3 ]"
# ---- two Claude accounts, one name
cd "$T/cx"; $S handoff codex claude >/dev/null; git clone -q "$T/hub.git" "$T/a"; git clone -q "$T/hub.git" "$T/b"; up() { git fetch -q && git merge -q --ff-only origin/development; }
cd "$T/a"; as account-one; ok "a handoff to claude is free for any Claude session" "$S status | grep -q 'free: sh' && $S claim claude"; A=$(own)
ok "the owner is one session, not every Claude" "echo $A | grep -qE '^claude-[0-9a-f]{8}\$' && $S status | grep -q 'THIS SESSION HAS THE WORK'"
cd "$T/b"; as account-two; up; ok "the other account is told so, with the newest files" "$S status | grep -q \"NOT THIS SESSION'S WORK\""
echo "// b1" >> prosper.js; B=$(bak); D=$(tip); no "and can't save, though its files say claude" "$S save claude mine" "another Claude session"
no "or hand it over" "$S handoff claude codex" "another Claude session"; no "or claim it without Renzio" "$S claim claude" "Only Renzio"
$S snap force; ok "or back up" "[ \"\$(bak)\" = '$B' ] && [ \$(tip) = $D ]"
sed -i "s/^owner:.*/owner: claude-00000000/" docs/shared/NOW.md; $S snap force; no "a doctored owner line gets nowhere" "$S save claude x" "another Claude session"
sed -i "s/^owner:.*/owner: $(printf account-two | git hash-object --stdin | cut -c1-8 | sed 's/^/claude-/')/" docs/shared/NOW.md; $S snap force; no "nor does writing its own number in" "$S save claude x" "owns the work now"; ok "nothing moved" "[ \"\$(bak)\" = '$B' ] && [ \$(tip) = $D ]"; git checkout -q .
cd "$T/a"; as account-one; echo "// a1" >> prosper.js; ok "the owner saves" "$S save claude a1"; rm -f .git/relay-session; echo "// a2" >> prosper.js; ok "and still does after its container is replaced" "$S save claude a2"
ok "claude hands to claude" "$S handoff claude claude"; no "and the first can't go on" "echo '// a3' >> prosper.js; $S save claude a3" "has not claimed"; $S snap force; ok "nor back up" "[ \"\$(bak)\" = '$B' ]"
cd "$T/b"; as account-two; up; ok "the second claims" "$S claim claude && [ $A != \$(own) ]"; TB=$($H show development:docs/shared/NOW.md | sed -n 's/^turn: *//p')
cd "$T/a"; as account-one; B=$(bak); $S snap force; ok "the first, stale, doesn't back up over it" "[ \"\$(bak)\" = '$B' ]"; no "or save from its old copy" "$S save claude late" "work you don't have"
git checkout -q .; up; echo "// a4" >> prosper.js; $S snap force; ok "or after updating" "[ \"\$(bak)\" = '$B' ]"; no "or save after updating" "$S save claude late" "another Claude session"
no "a takeover won't carry old edits in" "$S claim claude --renzio-approved" "edits here from before"; ok "and nothing was claimed" "[ \$($H show development:docs/shared/NOW.md | sed -n 's/^turn: *//p') = $TB ]"; git checkout -q .
cd "$T/b"; as account-two; echo "// b2" >> prosper.js; echo "// new" > tools/newthing.js; sed -i 's/^## Exact next task.*/## Exact next task (half done: newthing)/' docs/shared/NOW.md; $S snap force; ok "the second works on and backs up" "[ \"\$(bak)\" != '$B' ] && $H log -1 --format=%s claude/backup-development | grep -q 'turn $TB, claude-'"; ok "old backups are all still there" "$H merge-base --is-ancestor $B claude/backup-development"
# ...and is cut off here, with that never saved
cd "$T/a"; as account-one; ok "cut off: the first sees there's more" "$S status | grep -q 'NEWER WORK? claude/backup'"; no "but waits for Renzio" "$S claim claude" "Only Renzio"
ok "with his word it takes over, and is told what wasn't saved" "$S claim claude --renzio-approved | grep -q 'NOT SAVED by claude-'"; ok "and hasn't been given it unasked" "! grep -q '// b2' prosper.js"
ok "rescue puts it back, notes too, and keeps the turn" "$S rescue claude && grep -q '// b2' prosper.js && [ -f tools/newthing.js ] && grep -q 'half done: newthing' docs/shared/NOW.md && [ \$(sed -n 's/^owner: *//p' docs/shared/NOW.md | head -n1) = $A ] && [ \$(sed -n 's/^turn: *//p' docs/shared/NOW.md) = \$(($TB+1)) ]"
no "rescue only once, before anything else" "$S rescue claude" "comes first"; ok "and it saves" "$S save claude rescued && $H show development:prosper.js | grep -q '// b2'"; ok "after which there's nothing left to rescue" "! $S status | grep -q NEWER"
cd "$T/b"; as account-two; B=$(bak); echo "// b3" >> prosper.js; $S snap force; ok "the cut-off session wakes up: no backup" "[ \"\$(bak)\" = '$B' ]"; no "no save" "$S save claude b3" "work you don't have"
git checkout -q .; mkdir "$T/old"; git -C "$R" show 17e3bba:tools/relay.sh > "$T/old/relay.sh" 2>/dev/null && { cp "$T/old/relay.sh" tools/relay.sh; git clean -qfd tools; git checkout -q docs prosper.js; $S snap force; ok "a session still running the old relay can't back up either" "[ \"\$(bak)\" = '$B' ]"; git checkout -q tools/relay.sh; }
# a backup that has passed every check when somebody else saves: both refs go up together or not at all
cd "$T/a"; as account-one; mkdir -p "$T/bin"; G=$(command -v git); printf '#!/bin/sh\nif [ "$1" = push ] && [ -f "%s/race" ]; then rm "%s/race"; %s --git-dir=%s/hub.git update-ref refs/heads/development "$(%s --git-dir=%s/hub.git -c user.name=t -c user.email=t@t commit-tree -p development -m race "development^{tree}")"; fi\nexec %s "$@"\n' "$T" "$T" "$G" "$T" "$G" "$T" "$G" > "$T/bin/git"; chmod +x "$T/bin/git"
echo "// a5" >> prosper.js; B=$(bak); touch "$T/race"; PATH="$T/bin:$PATH" $S snap force; ok "somebody saves in the middle of a backup: the backup is refused" "[ ! -f $T/race ] && [ \"\$(bak)\" = '$B' ] && $H log -1 --format=%s development | grep -qx race"; git checkout -q .; up
touch "$T/race"; echo "// a6" >> prosper.js; D=$(tip); no "somebody saves in the middle of a save: refused, nothing lost" "PATH=$T/bin:\$PATH $S save claude a6" "NOT pushed"; ok "the other save stands" "$H log -1 --format=%s development | grep -qx race && [ \$($H rev-parse development~1) = $D ]"
# the same session comes back in an empty container: its own backup is there for it
cd "$T"; git clone -q hub.git a1; cd a1; echo "// a7" >> prosper.js; $S snap force; cd "$T"; git clone -q hub.git a2; cd a2; ok "the same session in a new container is still the owner, and can rescue its own work" "$S status | grep -q 'THIS SESSION HAS THE WORK' && $S rescue claude && grep -q '// a7' prosper.js && $S save claude a7"
# two sessions claim at once
cd "$T"; git clone -q hub.git c; cd c; as account-one; $S claim claude >/dev/null; $S handoff claude claude >/dev/null; touch "$T/race"; as account-three; no "two claims at once: one wins, the other is undone" "PATH=$T/bin:\$PATH $S claim claude" "claim is undone"; ok "and is clean again" "[ -z \"\$(git status --porcelain)\" ] && git merge-base --is-ancestor HEAD origin/development"
up; ok "then it can try again" "$S claim claude"; unset CLAUDE_CODE_REMOTE_SESSION_ID; git clone -q "$T/hub.git" "$T/d"; cd "$T/d"; no "a session with no number of its own doesn't pass for the owner" "$S save claude x" "another Claude session"
cd "$T/c"; as account-three; ok "claude hands to codex as before" "$S handoff claude codex && [ \$(own) = codex ]"; cd "$T/cx"; git fetch -q; git merge -q --ff-only origin/development; ok "and codex claims and saves with no number at all" "unset CLAUDE_CODE_REMOTE CLAUDE_CODE_REMOTE_SESSION_ID; $S claim codex && [ \$(own) = codex ] && echo '// m' >> prosper.js && $S save codex on && [ ! -f .git/relay-session ]"
cd "$T/cx"; git remote set-url origin "$T/nowhere"; echo "// f" >> prosper.js; $S save codex offline >"$T/off" 2>&1
ok "no push access: committed locally and says so" "grep -q 'NOT on GitHub' $T/off && git log -1 --format=%s | grep -q offline"
ok "main never moved" "[ \$($H rev-parse main) = 793f20942e291555e812df4086bd9e02992ee0e9 ]"
[ $F = 0 ] && echo "relay self-test passed" || echo "relay self-test FAILED"; exit $F
