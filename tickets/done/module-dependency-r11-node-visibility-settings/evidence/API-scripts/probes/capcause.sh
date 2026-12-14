set -u
echo "--- capabilities of this process:"; grep -E "^Cap(Prm|Eff|Bnd|Amb)" /proc/self/status
echo "--- chmod 000 folder, read a file inside it (what the test relies on):"
d=$(mktemp -d); mkdir $d/folder; echo hi > $d/folder/notes.md; chmod 000 $d/folder
cat $d/folder/notes.md >/dev/null 2>&1 && echo "READ OK: permission checks bypassed" || echo "READ REFUSED: permission checks apply"
chmod 700 $d/folder; rm -rf $d
echo "--- the test's own guard (tests/unit/node-files/node-file-reader.test.ts:63):"; sed -n 60,67p autobyteus-server-ts/tests/unit/node-files/node-file-reader.test.ts
echo "--- the test file alone:"
pnpm -C autobyteus-server-ts exec vitest run tests/unit/node-files/node-file-reader.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "^\s*(✓|×) |Test Files|Tests  " | sed -E 's/ [0-9]+ms$//' | cut -c1-230
