#!/usr/bin/env bash
# Test gate for Stop and SubagentStop.
# If src/ or build config changed (uncommitted, or committed on this branch since main),
# run `npm test`. On failure, exit 2 so Claude keeps working. After MAX_BLOCKS
# consecutive failed stops in one session, let the stop through with a warning
# (CI still blocks the PR) so a stuck agent can't loop forever.
set -uo pipefail
MAX_BLOCKS=3
PATHS=(src package.json package-lock.json vite.config.js vitest.config.js)

input="$(cat)"
field() { printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const v=JSON.parse(s)[process.argv[1]];process.stdout.write(v==null?"":String(v))}catch{}})' "$1"; }
session="$(field session_id)"
cwd="$(field cwd)"

# Test the checkout the agent is actually in (its worktree), not just the project root.
cd "${cwd:-${CLAUDE_PROJECT_DIR:-.}}" 2>/dev/null || exit 0
root="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$root" || exit 0

changed="$(git status --porcelain -- "${PATHS[@]}")"
if [ -z "$changed" ] && base="$(git merge-base HEAD main 2>/dev/null)"; then
  git diff --quiet "$base" HEAD -- "${PATHS[@]}" || changed=committed
fi
[ -z "$changed" ] && exit 0

counter="${TMPDIR:-/tmp}/claude-test-gate-${session:-nosession}-$(printf '%s' "$root" | cksum | cut -d' ' -f1)"

if [ ! -x node_modules/.bin/vitest ]; then
  echo "Test gate: dependencies are not installed in $root. Run \`npm ci\` there, then \`npm test\`." >&2
  exit 2
fi

if out="$(npm test --silent 2>&1)"; then
  rm -f "$counter"
  exit 0
fi

blocks=$(( $(cat "$counter" 2>/dev/null || echo 0) + 1 ))
echo "$blocks" > "$counter"
if [ "$blocks" -gt "$MAX_BLOCKS" ]; then
  rm -f "$counter"
  echo "Test gate: tests still failing after $MAX_BLOCKS attempts; letting this stop through. Report the failure — CI will block the PR." >&2
  exit 0
fi
echo "Test gate ($blocks/$MAX_BLOCKS): npm test failed in $root. Fix it before finishing:" >&2
printf '%s\n' "$out" | tail -60 >&2
exit 2
