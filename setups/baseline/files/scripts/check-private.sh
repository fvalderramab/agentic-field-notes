#!/bin/sh
# Fails if git tracks anything under private/ or a .env file (except
# .env.example). Pushed data can't be fully taken back, so this catches it
# before a commit leaves the machine (PRM-0003). scripts/check runs it.
#
# Managed by the agentic-field-notes baseline (item private-data): /sync-setup
# replaces it while this project hasn't changed it.
set -eu
cd "$(git rev-parse --show-toplevel)"

tracked=$(git ls-files -- 'private/*' ':(glob)**/.env' ':(glob)**/.env.*' ':(exclude,glob)**/.env.example')
if [ -n "$tracked" ]; then
  echo "check-private: git tracks private data, which must never be committed:" >&2
  printf '%s\n' "$tracked" | sed 's/^/  /' >&2
  echo "Untrack each with 'git rm --cached <file>', keep it in private/, and rotate any secret it holds." >&2
  exit 1
fi
