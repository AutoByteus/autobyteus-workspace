#!/usr/bin/env bash
# IMP-11b: the one case that failed after and not before (user-file-routes F15) belongs to the known flaky family of
# same-size, same-mtime ETag cases (autobyteus-55 FU-009). Run the file alone four times at HEAD and list the failing cases.
set -u
source "$D/lib"; cd "$W"
for i in 1 2 3 4; do
  echo "## run $i"
  iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/api/rest/user-files/user-file-routes.test.ts --no-watch --reporter=verbose 2>&1 \
    | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ +×|Tests +[0-9]" | sed -E 's/ [0-9]+ms$//' | cut -c1-230
done
