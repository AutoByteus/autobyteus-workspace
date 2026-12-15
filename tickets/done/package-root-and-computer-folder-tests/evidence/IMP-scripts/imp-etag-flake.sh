#!/usr/bin/env bash
# IMP-11c: the file's known same-size/same-mtime ETag flake family (autobyteus-55 FU-009), alone, three runs at HEAD:
# a different set of cases fails each time, in a file this change does not touch (git diff against the base is empty).
set -u
source "$D/lib"; set +e; set -u; cd "$W"
F=autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts
echo "## the file against the base: $(git diff --name-only 6e92767800 HEAD -- $F | wc -l) changed file(s) (0 = unchanged)"
for i in 1 2 3; do
  echo; echo "## run $i"
  iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/api/rest/user-files/user-file-routes.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "^ +× |Test Files|Tests " | sed 's/\x1b\[[0-9;]*m//g' | cut -c1-210
done
