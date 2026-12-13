#!/bin/bash
# Prints "<merge> <base>" for a commit C of a ticket branch that later merged into origin/personal: the first-parent merge M
# of origin/personal whose first parent does not contain C, and base = merge-base(M^1, C) (the branch's start or last refresh).
# Usage: ticket_base.sh <repo> <commit> [since-date]
repo=$1; c=$(git -C "$1" rev-parse "$2"); since=${3:-2026-10-01}
for m in $(git -C "$repo" rev-list --first-parent --merges --reverse --since="$since" origin/personal); do
  if git -C "$repo" merge-base --is-ancestor "$c" "$m" && ! git -C "$repo" merge-base --is-ancestor "$c" "$m^1"; then
    echo "$m $(git -C "$repo" merge-base "$m^1" "$c")"; exit 0
  fi
done
echo "no merge found" >&2; exit 1
