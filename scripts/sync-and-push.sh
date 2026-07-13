#!/usr/bin/env bash
# Sync with the current origin remote (remote may have GitHub's initial commit) then push.
set -euo pipefail
cd "$(dirname "$0")/.."

export GIT_SSH_COMMAND="ssh -i ${HOME}/.ssh/time -o IdentitiesOnly=yes"

echo "Fetching origin…"
git fetch origin

echo "Merging remote main (allows unrelated histories if needed)…"
git pull origin main --no-rebase --allow-unrelated-histories --no-edit || {
  echo "Merge conflict — resolve files, then: git add -A && git commit && git push -u origin main"
  exit 1
}

echo "Pushing main…"
git push -u origin main

echo "Done."
