set -u
P=autobyteus-server-ts/tests/unit/private-network/zz-probe-no-leak.test.ts
RES=tests/unit/private-network/private-network-resolver.test.ts
PROBE=tests/unit/private-network/zz-probe-no-leak.test.ts
CONSUMERS="tests/unit/remote-access/node-network-service.test.ts tests/unit/remote-collaboration/remote-collaboration/peer-directory.test.ts tests/unit/node-access/network-admission.test.ts tests/unit/private-network/provider-switch.test.ts tests/unit/private-network/private-network-role.test.ts tests/unit/extensions/extension-availability.test.ts tests/unit/extensions/extension-manager.test.ts tests/unit/remote-collaboration/remote-collaboration/node-identity-hold-back.test.ts tests/unit/remote-collaboration/remote-collaboration/peer-pairing.test.ts tests/app-data-migrations/peers-to-node-keys/peers-to-node-keys-migration.test.ts"
cat > $P <<'TS'
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { runsInContainer } from "../../../src/server-addressing/runs-in-container.js";

// Probe of the API/E2E engineer (never committed): the REAL module must answer for this machine in a file that does not mock it.
describe("probe: the stand-in of another file does not reach this one", () => {
  it("the real runsInContainer() equals the machine's /.dockerenv", () => {
    const machine = fs.existsSync("/.dockerenv");
    const answer = runsInContainer();
    console.log(`PROBE real runsInContainer() = ${answer}; fs.existsSync('/.dockerenv') = ${machine}`);
    expect(answer).toBe(machine);
  });
});
TS
cases() { grep -E "^\s*(✓|×)" "$1" | sed -E 's/^\s+//; s/ [0-9]+ms$//' | LC_ALL=C sort; }
vit() { pnpm -C autobyteus-server-ts exec vitest run "$@" --no-watch --reporter=verbose 2>&1; }
echo "=== the machine: fs.existsSync('/.dockerenv') = $(node -e 'console.log(require("node:fs").existsSync("/.dockerenv"))')"
echo; echo "######## X: consumers + probe, WITHOUT the changed file (default isolation)"
vit $CONSUMERS $PROBE > $TMPDIR/x.out; grep -E "PROBE|Test Files|Tests " $TMPDIR/x.out | sed -E 's/^\s+//'
echo; echo "######## Y: the SAME files WITH the changed file, one invocation (default isolation: pool forks, one process per file)"
vit $RES $CONSUMERS $PROBE > $TMPDIR/y.out; grep -E "PROBE|Test Files|Tests " $TMPDIR/y.out | sed -E 's/^\s+//'
echo "file order in Y: $(grep -E '^\s*(✓|×)' $TMPDIR/y.out | sed -E 's/^\s*(✓|×) //; s/ >.*//' | awk '!s[$0]++' | sed -E 's#tests/(unit/|app-data-migrations/)?##' | tr '\n' ' ' | cut -c1-600)"
cases $TMPDIR/x.out > $TMPDIR/x.cases
cases $TMPDIR/y.out > $TMPDIR/y.all
grep -v "tests/unit/private-network/private-network-resolver.test.ts >" $TMPDIR/y.all > $TMPDIR/y.cases
echo "cases in X: $(wc -l < $TMPDIR/x.cases); in Y without the changed file's own six: $(wc -l < $TMPDIR/y.cases); changed file's own cases in Y: $(grep -c 'tests/unit/private-network/private-network-resolver.test.ts >' $TMPDIR/y.all)"
echo "failing in X: $(grep -c '^×' $TMPDIR/x.cases); failing in Y: $(grep -c '^×' $TMPDIR/y.cases)"
echo "the consumers' and the probe's cases are identical with and without the changed file in the run: $(diff $TMPDIR/x.cases $TMPDIR/y.cases > /dev/null && echo yes || echo NO)"
echo; echo "######## Z (control, informational): the same invocation as Y with --no-isolate (the stand-in may now be seen by later files)"
vit $RES $CONSUMERS $PROBE --no-isolate > $TMPDIR/z.out; grep -E "PROBE|Test Files|Tests |×" $TMPDIR/z.out | sed -E 's/^\s+//' | cut -c1-230
rm -f $P; echo; echo "probe file removed: $(test -e $P && echo NO || echo yes); tracked changes: $(git status --porcelain --untracked-files=no | wc -l); untracked in autobyteus-server-ts/tests: $(git status --porcelain autobyteus-server-ts/tests | wc -l)"
