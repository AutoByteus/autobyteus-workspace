#!/bin/bash
# Each target repository's branch against a fresh origin/main (SR-003: every role checks before its handoff).
# usage: base_check.sh <label>=<worktree> ...
# Prints, per repository: origin/main after `git fetch origin`, the branch head, the commits main has that the branch
# lacks (0 = up to date), the branch's own commits, and whether the tree is clean.
echo "# Base check: each branch against a fresh origin/main"
echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
for pair in "$@"; do
  label="${pair%%=*}"; wt="${pair#*=}"
  cd "$wt" || { echo "$label: no worktree"; continue; }
  git fetch -q origin main 2>&1 | sed 's/^/  fetch: /'
  main=$(git rev-parse --short origin/main); head=$(git rev-parse --short HEAD)
  behind=$(git rev-list --count HEAD..origin/main); ahead=$(git rev-list --count origin/main..HEAD)
  dirty=$(git status --short | wc -l | tr -d ' ')
  echo
  echo "## $label"
  echo "branch $(git rev-parse --abbrev-ref HEAD) at $head; origin/main $main"
  echo "main commits not on the branch: $behind; branch commits not on main: $ahead; uncommitted paths: $dirty"
  if [ "$behind" != 0 ]; then git log --oneline HEAD..origin/main | sed 's/^/  missing: /'; fi
done
