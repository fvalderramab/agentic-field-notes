#!/bin/sh
# Stop hook from the agentic-field-notes baseline (item check-gate). Managed:
# /sync-setup replaces it while this project hasn't changed it.
#
# Before Claude ends a turn with changes in the working tree, this runs
# scripts/check. If the check fails, it exits 2 with the end of the output on
# stderr, so Claude keeps working and fixes it (HKS-0002). After MAX_BLOCKS
# failed attempts in one session it lets the turn end and tells you instead,
# so a check Claude can't fix can't loop forever. It skips the run when nothing
# changed since the last passing check in this session.
#
# A hook that crashes or is missing doesn't block anything, so CI on the pull
# request runs the same scripts/check as the backstop (HKS-0003).

MAX_BLOCKS=3
TAIL_LINES=40

input=$(cat)
root=${CLAUDE_PROJECT_DIR:-$(pwd)}
cd "$root" 2>/dev/null || exit 0

# No git repository, or no check yet: nothing to gate.
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
[ -f scripts/check ] || exit 0

# A fingerprint of the working tree's changes: status, tracked diffs and the
# contents of untracked files.
fingerprint=$(
  {
    git status --porcelain=v1 --untracked-files=all
    git diff HEAD 2>/dev/null
    git ls-files --others --exclude-standard -z | xargs -0 cksum 2>/dev/null
  } | cksum | cut -d' ' -f1
)
[ -n "$(git status --porcelain=v1 --untracked-files=all)" ] || exit 0

session=$(printf '%s' "$input" | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([A-Za-z0-9_-]*\)".*/\1/p')
state="${TMPDIR:-/tmp}/stop-check-${session:-no-session}.state"
passed=""
blocks=0
if [ -f "$state" ]; then
  read -r passed blocks <"$state" 2>/dev/null || true
fi
case $blocks in '' | *[!0-9]*) blocks=0 ;; esac
[ "$passed" = "$fingerprint" ] && exit 0

if output=$(sh scripts/check 2>&1); then
  printf '%s 0\n' "$fingerprint" >"$state"
  exit 0
fi

blocks=$((blocks + 1))
if [ "$blocks" -gt "$MAX_BLOCKS" ]; then
  printf 'none 0\n' >"$state"
  printf '{"systemMessage": "scripts/check still fails after %s attempts in this session, so Claude was allowed to stop. Run it yourself before you commit."}\n' "$MAX_BLOCKS"
  exit 0
fi
printf 'none %s\n' "$blocks" >"$state"
{
  printf 'scripts/check fails (attempt %s of %s before you may stop anyway). Fix these problems, then finish:\n\n' "$blocks" "$MAX_BLOCKS"
  printf '%s\n' "$output" | tail -n "$TAIL_LINES"
} >&2
exit 2
