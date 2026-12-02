#!/usr/bin/env bash
# Stop hook: if source files changed in this working tree, run the test suite.
# Exit 2 sends the failure back to Claude so it keeps working until tests pass.
set -uo pipefail
input="$(cat)"
# Avoid an endless loop: if we already blocked once this stop, let it go.
if echo "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
  exit 0
fi
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
changed="$(git status --porcelain -- src package.json vite.config.js vitest.config.js 2>/dev/null)"
[ -z "$changed" ] && exit 0
[ -d node_modules ] || npm ci --silent >/dev/null 2>&1
if ! out="$(npm test --silent 2>&1)"; then
  echo "npm test failed after your changes. Fix them before finishing:" >&2
  echo "$out" | tail -60 >&2
  exit 2
fi
exit 0
