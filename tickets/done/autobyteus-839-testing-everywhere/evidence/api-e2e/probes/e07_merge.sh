#!/bin/bash
# E-07: merge today's website origin/main into the ticket head, in a throwaway clone, then run the normal test command.
S=/private/tmp/api839.6Qy2FV
C="$S/scripts/clean-env.sh"
SRC=/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/autobyteus-839-testing
rm -rf "$S/work/web-merge"
git clone -q --no-local "$SRC" "$S/work/web-merge" && cd "$S/work/web-merge" || exit 2
git checkout -q -b trial 5705a4f
git fetch -q "$SRC" refs/remotes/origin/main
echo "merging $(git rev-parse --short FETCH_HEAD) into $(git rev-parse --short HEAD)"
git -c user.name=trial -c user.email=trial@invalid merge --no-edit FETCH_HEAD 2>&1 | grep -vE '^ ' | tail -30
echo "merge exit ${PIPESTATUS[0]}"
echo "-- unmerged:"; git diff --name-only --diff-filter=U
echo "-- where the incoming tests landed:"
git diff --name-status 5705a4f HEAD -- tests
[ -n "$(git diff --name-only --diff-filter=U)" ] && exit 3
echo "-- install (frozen) and normal test command"
"$C" yarn install --frozen-lockfile > "$S/logs/e07-install.log" 2>&1; echo "install exit $?"
"$C" npx nuxt prepare > "$S/logs/e07-prepare.log" 2>&1; echo "nuxt prepare exit $?"
"$C" env -u DATABASE_URL yarn test --maxWorkers=2 2>&1 | tail -80
echo "yarn test exit ${PIPESTATUS[0]}"
