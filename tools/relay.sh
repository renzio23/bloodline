#!/bin/sh
# The relay: how Codex and Claude take turns on Bloodline without losing or overwriting work. See AGENTS.md.
#   sh tools/relay.sh status                      who owns the work, and is there anything newer anywhere? (read only)
#   sh tools/relay.sh claim codex|claude          take ownership after a handoff (--renzio-approved: he told you to take over)
#   sh tools/relay.sh save codex|claude "message" checkpoint: check, commit, push to development (--wip: save even if checks fail)
#   sh tools/relay.sh handoff codex|claude TO     checkpoint and pass ownership to TO (claude to claude is fine: any Claude session can then claim it)
#   sh tools/relay.sh rescue claude               right after a takeover: put back what the interrupted session hadn't saved
#   sh tools/relay.sh snap [force]                automatic backup to claude/backup-development; never touches development
#   sh tools/relay.sh bg [force]                  the same, detached so it finishes even if the session ends (Claude's hooks use this)
# Two Claude accounts share one name, so the owner is written "claude-1a2b3c4d": the end is that session's own number, which comes from the
# session itself and is never in a file you can fetch. Codex is just "codex".
# It never force-pushes, never writes to main, and only ever stages the project files in allow().
cd "$(dirname "$0")/.." || exit 1
DEV=development; BACKUP=claude/backup-development; NOW=docs/shared/NOW.md; BASE=793f20942e291555e812df4086bd9e02992ee0e9
GITDIR=$(git rev-parse --absolute-git-dir) || exit 1
id() { git -c user.name=renzio23 -c user.email=renzio23@users.noreply.github.com "$@"; }
die() { echo "STOP: $*"; exit 1; }
field() { sed -n "s/^$1: *//p" | head -n1; }                      # reads "owner: x" lines from the top of NOW.md
theirs() { git show "refs/remotes/origin/$DEV:$NOW" 2>/dev/null; }
setf() { sed "s/^$1:.*/$1: $2/" $NOW > "$GITDIR/relay-now" && cat "$GITDIR/relay-now" > $NOW; }
who() { case "$1" in codex|claude) ;; *) die "say who you are: codex or claude";; esac; }
KEY=$GITDIR/relay-session                                         # "number turn", local to this checkout
sid() { if [ -n "$CLAUDE_CODE_REMOTE_SESSION_ID" ]; then printf %s "$CLAUDE_CODE_REMOTE_SESSION_ID" | git hash-object --stdin | cut -c1-8   # the same after a restart
  elif [ -s "$KEY" ]; then cut -d' ' -f1 "$KEY"; else echo "$(date +%s) $$ $GITDIR $(od -An -N8 -tx1 /dev/urandom)" | git hash-object --stdin | cut -c1-8; fi; }
SID=$(sid)
me() { if [ "$1" = claude ]; then echo "claude-$SID"; else echo "$1"; fi; }
hold() { [ "$1" = codex ] || echo "$SID $(field turn < $NOW)" > "$KEY"; }
get() { git fetch -q origin "+refs/heads/$1:refs/remotes/origin/$1" 2>/dev/null; }
send() { for n in 0 2 4 8; do sleep $n; git push -q --atomic origin "$@" 2>"$GITDIR/relay-err" && return 0
  grep -qiE 'reject|denied|40[13]|not permitted' "$GITDIR/relay-err" && return 1; done; return 1; }

# Only project files. No images outside icons/, archives, saves, logs or dotfiles.
allow() { grep -E '^([A-Za-z0-9_-]+\.js|index\.html|manifest\.webmanifest|(README|CLAUDE|AGENTS)\.md|docs/[A-Za-z0-9_/-]+\.(md|html)|(tests|tools)/[A-Za-z0-9_/-]+\.(js|cjs|json|sh)|icons/[A-Za-z0-9_-]+\.(png|svg)|\.claude/settings\.json)$'; }
changed() { { git diff --name-only --no-renames HEAD; git ls-files --others --exclude-standard; } | sort -u; }
# Added lines that look like a key, a token or a personal address. $1 = index file to look at.
leaks() { GIT_INDEX_FILE=$1 git diff --cached -U0 --no-renames HEAD | grep -E '^\+' | grep -vE '^\+\+\+ ' | sed 's/[A-Za-z0-9._-]*@users\.noreply\.github\.com//g; s/noreply@[a-z.]*//g' |
  grep -nE 'gh[pousr]_[A-Za-z0-9]{20}|github_pat_|sk-[A-Za-z0-9_-]{20}|AKIA[0-9A-Z]{16}|xox[abp]-|PRIVATE KEY|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.(com|net|org|io|co|me)' | cut -c1-90; }
stage() { # $1 = index file: stage allowed changes there, print what was left out
  changed | allow > "$GITDIR/relay-files"
  changed | grep -vxFf "$GITDIR/relay-files" | sed 's/^/left out: /'
  while IFS= read -r f; do GIT_INDEX_FILE=$1 git add -A -- "$f"; done < "$GITDIR/relay-files"; }
check() { bad=0; for f in $(changed | grep -E '\.c?js$'); do [ -f "$f" ] && { node --check "$f" >/dev/null 2>&1 || { echo "syntax error: $f"; bad=1; }; }; done
  node tools/modcheck.js || bad=1; return $bad; }

# The interrupted session's last backup, if nothing has been saved since the checkpoint it was made on. Prints "backup base".
unsaved() { b=$(git rev-parse -q --verify "refs/remotes/origin/$BACKUP") || return 1; base=$(git rev-list --parents -n1 "$b" | awk '{print $NF}')
  git merge-base --is-ancestor "$base" "origin/$DEV" 2>/dev/null && git diff --quiet "$base" "origin/$DEV" -- . ":!$NOW" && ! git diff --quiet "origin/$DEV" "$b" -- . ":!$NOW" && echo "$b $base"; }

status() {
  if ! get "$DEV"; then echo "CANNOT REACH GITHUB or no $DEV branch. Don't start: ask Renzio to confirm nothing newer exists."; echo "local: $(git log -1 --format='%h %cI %s')"; return 2; fi
  echo "owner: $(theirs | field owner) · state: $(theirs | field state) · turn $(theirs | field turn)"
  if [ "$CLAUDE_CODE_REMOTE" = true ] || [ -s "$KEY" ]; then case "$(theirs | field state) $(theirs | field owner)" in
    "active $(me claude)") echo "THIS SESSION HAS THE WORK.";;
    active*) echo "NOT THIS SESSION'S WORK ($(me claude)). Change nothing and tell Renzio. Only his word moves it: claim claude --renzio-approved";;
    *" claude") echo "Handed to Claude and free: sh tools/relay.sh claim claude";; esac; fi
  echo "$DEV: $(git log -1 --format='%h %cI %s' origin/$DEV)"
  if [ "$(git branch --show-current)" = main ]; then echo "YOU ARE ON MAIN, the live game. Switch first: git switch $DEV || git switch -c $DEV origin/$DEV"
  elif [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/$DEV)" ]; then echo "you are on the latest checkpoint"
  elif git merge-base --is-ancestor HEAD origin/$DEV; then echo "YOU ARE BEHIND: git merge --ff-only origin/$DEV"
  elif git merge-base --is-ancestor origin/$DEV HEAD; then echo "you have commits not pushed yet: $(git rev-list --count origin/$DEV..HEAD)"
  else echo "YOUR COPY HAS SPLIT from $DEV. Don't force anything: compare, then ask Renzio."; fi
  [ -n "$(changed)" ] && echo "uncommitted files: $(changed | wc -l | tr -d ' ')"
  git fetch -q origin '+refs/heads/*:refs/remotes/origin/*' 2>/dev/null
  git for-each-ref --format='%(refname:lstrip=3)' refs/remotes/origin | while read -r b; do case $b in HEAD|main|$DEV) continue;; esac
    git merge-base --is-ancestor $BASE "origin/$b" 2>/dev/null || continue            # older than the relay: ignore
    n=$(git rev-list --count "origin/$DEV..origin/$b"); [ "$n" -gt 0 ] || continue
    git diff --quiet "origin/$DEV" "origin/$b" && continue
    [ "$b" = "$BACKUP" ] && { (unsaved) >/dev/null || continue; }   # a later save replaced it
    echo "NEWER WORK? $b: $n commits not in $DEV, last $(git log -1 --format='%h %cI %s' "origin/$b")"; done; return 0; }

ready() { # shared guard for claim, save and handoff
  [ "$(git branch --show-current)" = main ] && die "you are on main. Work on $DEV."
  [ -e "$GITDIR/MERGE_HEAD" ] && die "a merge is half done. Resolve it and git commit first."
  OFFLINE=; get "$DEV" || { OFFLINE=1; echo "WARNING: can't reach GitHub. Work can only be committed here, not backed up."; return 0; }
  git merge-base --is-ancestor origin/$DEV HEAD || die "origin/$DEV has work you don't have. Run: git fetch origin $DEV, look at it, merge it, then retry. Never force-push."; }
mine() { ME=$(me "$1"); lo=$(field owner < $NOW); lt=$(field turn < $NOW)
  case "$1 $lo" in "claude $ME") ;; "claude claude-"*) die "another Claude session ($lo) has the work, not this one ($ME). Stand by, and tell Renzio.";; esac
  [ "$lo" = "$ME" ] && [ "$(field state < $NOW)" = active ] || die "$1 has not claimed the work. Run: sh tools/relay.sh claim $1"
  [ -n "$OFFLINE" ] || [ "$(theirs | field owner) $(theirs | field turn)" = "$ME $lt" ] || die "$(theirs | field owner) owns the work now (turn $(theirs | field turn)), not $ME (turn $lt). Stand by, and tell Renzio."
  [ "$1" = codex ] || [ ! -s "$KEY" ] || [ "$(cat "$KEY")" = "$SID $lt" ] || die "this checkout claimed turn $(cut -d' ' -f2 "$KEY"), and it's turn $lt now. Stand by, and tell Renzio."
  hold "$1"; }
commit() { # $1 message
  git diff --cached --quiet || git reset -q                                           # start from a clean index
  stage "$GITDIR/index"; l=$(leaks "$GITDIR/index"); [ -z "$l" ] || { git reset -q; echo "$l"; die "that looks like a key or a personal address. Nothing committed."; }
  git diff --cached --name-only --diff-filter=D -- saves | grep -q . && { git reset -q; die "test fixtures in saves/ would be deleted"; }
  if git diff --cached --quiet; then echo "no file changes"; else printf '%s\n' "$1" ${RELAY_NOTE:+"" "$RELAY_NOTE"} | id commit -q -F - || die "commit failed"; fi; }
publish() { if [ -n "$OFFLINE" ]; then die "committed here as $(git log -1 --format=%h) but NOT on GitHub. See AGENTS.md, 'If you can't push'."
  elif send "HEAD:refs/heads/$DEV"; then get "$DEV"; echo "SAVED to $DEV: $(git log -1 --format='%h %s')"
  else tail -n2 "$GITDIR/relay-err"; die "committed here as $(git log -1 --format=%h) but NOT pushed. See AGENTS.md, 'If you can't push'."; fi; }

snap() { # quiet and harmless by design: own index, own branch, exits 0 whatever happens
  [ "$CLAUDE_CODE_REMOTE" = true ] || return 0
  yours() { [ "$1" = "$(me claude)" ] && [ "$2" = active ]; }
  yours "$(field owner < $NOW)" "$(field state < $NOW)" || return 0
  [ "$(git branch --show-current)" = main ] && return 0
  t=$GITDIR/relay-last; [ "$1" = force ] || [ -z "$(find "$t" -mmin -${RELAY_MINUTES:-10} 2>/dev/null)" ] || return 0
  mkdir "$GITDIR/relay-lock" 2>/dev/null || { [ -n "$(find "$GITDIR/relay-lock" -mmin +2 2>/dev/null)" ] && rmdir "$GITDIR/relay-lock"; return 0; }
  trap 'rmdir "$GITDIR/relay-lock" 2>/dev/null' EXIT; trap 'exit 0' HUP INT TERM
  ix=$GITDIR/relay-index; cp "$GITDIR/index" "$ix"
  ( GIT_INDEX_FILE=$ix git read-tree HEAD; stage "$ix" >/dev/null
    [ -z "$(leaks "$ix")" ] || { echo "$(date -u +%FT%TZ) skipped: looks like a key or address" >> "$GITDIR/relay-log"; exit; }
    tree=$(GIT_INDEX_FILE=$ix git write-tree) || exit
    # only the session that has the work, only its own turn, and only from the latest checkpoint
    skip() { echo "$(date -u +%FT%TZ) skipped: $1" >> "$GITDIR/relay-log"; exit; }
    get "$DEV" || skip "can't reach GitHub"; tip=$(git rev-parse "origin/$DEV")
    yours "$(theirs | field owner)" "$(theirs | field state)" && [ "$(theirs | field turn)" = "$(field turn < $NOW)" ] || skip "$(theirs | field owner) has the work"
    git merge-base --is-ancestor "$tip" HEAD || skip "this checkout is behind $DEV"
    [ "$tree" = "$(git rev-parse "$tip^{tree}")" ] && { touch "$t"; exit; }
    p="-p $(git rev-parse HEAD)"
    if get "$BACKUP"; then [ "$tree" = "$(git rev-parse "origin/$BACKUP^{tree}")" ] && { touch "$t"; exit; }
      git merge-base --is-ancestor "origin/$BACKUP" HEAD || p="-p $(git rev-parse "origin/$BACKUP") $p"; fi
    c=$(echo "auto backup, unchecked: turn $(field turn < $NOW), $(me claude), work in progress on $(git log -1 --format=%h)" | id commit-tree "$tree" $p) || exit
    # sent as one with the checkpoint it's made from: if $DEV has moved since we looked, the backup is refused too
    if send "$c:refs/heads/$BACKUP" "$tip:refs/heads/$DEV"; then touch "$t"; echo "$(date -u +%FT%TZ) pushed $c" >> "$GITDIR/relay-log"
    else echo "$(date -u +%FT%TZ) push failed: $(tail -n1 "$GITDIR/relay-err")" >> "$GITDIR/relay-log"; fi )
  rm -f "$ix"; rmdir "$GITDIR/relay-lock" 2>/dev/null; return 0; }

cmd=$1; [ $# -gt 0 ] && shift
case "$cmd" in
  status) status;;
  snap) snap "$1" >/dev/null 2>&1; exit 0;;
  bg) nohup setsid sh tools/relay.sh snap "$1" >/dev/null 2>&1 </dev/null & exit 0;;
  claim) who "$1"; ready; ME=$(me "$1"); [ -z "$OFFLINE" ] || [ "$2" = --renzio-approved ] || die "can't check who owns the work. Ask Renzio."
    o=$(theirs | field owner); st=$(theirs | field state)
    [ -z "$OFFLINE" ] || { o=$(field owner < $NOW); st=$(field state < $NOW); }
    if [ "$o" = "$ME" ] && [ "$st" = active ]; then echo "you already own turn $(theirs | field turn)"; exit 0; fi
    { [ "$o" = "$1" ] && [ "$st" = handed-off ]; } || [ "$2" = --renzio-approved ] || die "$o has the work ($st). Silence doesn't mean they stopped. Only Renzio can move it: --renzio-approved."
    # a claim starts from the checkpoint and nothing else: old edits or commits lying about here must not ride in with it
    [ -z "$(changed | allow)" ] || { changed | allow | head -n5; die "you have edits here from before. Put them aside first: git stash -u"; }
    [ -n "$OFFLINE" ] || [ "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$DEV")" ] || die "you have commits here that $DEV doesn't. Show Renzio before doing anything with them."
    get "$BACKUP"; u=; [ "$st" != active ] || u=$(unsaved)
    n=$(( $(field turn < $NOW) + 1 )); setf owner "$ME"; setf state active; setf turn $n; setf since "$(date -u +%Y-%m-%dT%H:%MZ)"
    commit "relay: $ME takes turn $n"
    if [ -z "$OFFLINE" ] && ! send "HEAD:refs/heads/$DEV"; then tail -n2 "$GITDIR/relay-err"; git reset -q --keep HEAD~1; die "somebody else claimed or saved first, or the push was refused. Your claim is undone. Run status."; fi
    hold "$1"; publish
    [ -z "$u" ] || { echo "NOT SAVED by $o: backup ${u% *}, made on checkpoint ${u#* }"; git diff --stat ${u#* } ${u% *} | tail -n8; echo "To put it back here: sh tools/relay.sh rescue $1"; };;
  rescue) who "$1"; ready; mine "$1"; get "$BACKUP"; u=$(unsaved) || die "there's no backup newer than the last save."
    [ -z "$(changed | allow)" ] || die "rescue comes first, before any edits of your own"
    o=$(field owner < $NOW); n=$(field turn < $NOW); w=$(field since < $NOW)
    git diff --name-status --no-renames ${u#* } ${u% *} | while read -r k f; do echo "$f" | allow >/dev/null || continue
      if [ "$k" = D ]; then echo "they had deleted $f: still here, look at it"; else git checkout -q ${u% *} -- "$f"; echo "$k $f"; fi; done
    git reset -q; setf owner "$o"; setf state active; setf turn "$n"; setf since "$w"; echo "put back, unchecked. Read NOW.md, run the tests for these files, then save.";;
  save) who "$1"; [ -n "$2" ] || die "say what changed"; ready; mine "$1"; m=$2
    if ! check; then [ "$3" = --wip ] || die "checks failed. Fix it, or add --wip to save unfinished work."; m="[wip, checks failing] $m"; fi
    commit "$m"; publish;;
  handoff) who "$1"; who "$2"; ready; mine "$1"; check || echo "note: handing over with checks failing; say so in NOW.md"
    setf owner "$2"; setf state handed-off; setf since "$(date -u +%Y-%m-%dT%H:%MZ)"; commit "relay: $1 hands over to $2"; publish;;
  *) sed -n '2,14p' "$0";;
esac
