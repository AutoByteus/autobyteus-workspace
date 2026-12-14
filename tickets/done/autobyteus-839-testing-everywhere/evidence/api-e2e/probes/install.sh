#!/bin/bash
# Installs the three clones' dependencies, one after the other.
S=/private/tmp/api839.6Qy2FV
for r in lr pl; do
  echo "== $r"; (cd "$S/work/$r" && "$S/scripts/clean-env.sh" npm ci --include=dev --no-audit --no-fund) 2>&1 | tail -3
done
echo "== web"; (cd "$S/work/web" && "$S/scripts/clean-env.sh" yarn install --frozen-lockfile) 2>&1 | tail -8
echo "== done"; for r in lr pl web; do git -C "$S/work/$r" status --short | head -5; done
