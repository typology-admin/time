#!/usr/bin/env bash
# Push main using GitHub CLI credentials (preferred) or SSH deploy key.
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTE_REPO="${GITHUB_REPO:-your-org/your-repo}"
BRANCH="${1:-main}"

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "[time] Not a git repository" >&2
  exit 1
fi

push_with_gh() {
  if ! command -v gh >/dev/null 2>&1; then
    return 1
  fi
  if ! gh auth status >/dev/null 2>&1; then
    echo "[time] gh not logged in — run: gh auth login" >&2
    return 1
  fi
  if ! gh repo view "${REMOTE_REPO}" >/dev/null 2>&1; then
    echo "[time] gh account cannot access ${REMOTE_REPO} — login with a repo account or use SSH key" >&2
    return 1
  fi
  local url="https://github.com/${REMOTE_REPO}.git"
  local current
  current="$(git remote get-url origin 2>/dev/null || true)"
  if [[ "${current}" != "${url}" ]]; then
    echo "[time] Setting origin to ${url} for gh push"
    git remote set-url origin "${url}"
  fi
  git -c credential.helper='!gh auth git-credential' push origin "${BRANCH}"
}

push_with_ssh() {
  if [[ ! -f "${HOME}/.ssh/time" ]]; then
    echo "[time] No ~/.ssh/time deploy key" >&2
    return 1
  fi
  local url="git@github.com:${REMOTE_REPO}.git"
  local current
  current="$(git remote get-url origin 2>/dev/null || true)"
  if [[ "${current}" != "${url}" ]]; then
    git remote set-url origin "${url}"
  fi
  export GIT_SSH_COMMAND="ssh -i ${HOME}/.ssh/time -o IdentitiesOnly=yes"
  git push origin "${BRANCH}"
}

if push_with_gh; then
  exit 0
fi

echo "[time] Falling back to SSH deploy key…" >&2
push_with_ssh
