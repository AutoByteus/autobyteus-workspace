#!/usr/bin/env python3
"""IMP-06: mutants of the stand-in in private-network-resolver.test.ts. Each mutant is run against the file in this
container (marker present); the failing case names are read from vitest's json report; the file is restored with
`git checkout --` and the tree is checked clean. Usage: imp-mutations.py   (env D, W; the scratch lib at $D/lib)."""
import json, os, subprocess, sys
D, W = os.environ["D"], os.environ["W"]
REL = "autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts"
FILE = f"{W}/{REL}"
MOCK = 'vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));'
TWO = {"NAS-08 the private network's overview is the owner's: a phone is refused; the owner reads state and machines",
       "NAS-08 REQ-017 joined: the overview names the peers that last looked blocked, read against the current peers"}

def sh(cmd):
    return subprocess.run(["bash", "-c", f"source {D}/lib; cd {W}; {cmd}"], capture_output=True, text=True)

def run_file(tag):
    out = f"{D}/mut-{tag}.json"
    if os.path.exists(out): os.remove(out)
    r = sh(f"iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-resolver.test.ts --no-watch --reporter=json --outputFile={out}")
    rep = json.load(open(out))
    cases = [(a["title"], a["status"]) for f in rep["testResults"] for a in f["assertionResults"]]
    return cases, r.returncode

def mutate(old, new):
    src = open(FILE).read()
    assert src.count(old) == 1, f"pattern not found exactly once: {old[:60]}"
    open(FILE, "w").write(src.replace(old, new))

def restore():
    sh(f"git checkout -- {REL}")
    assert sh("git diff --quiet -- . ':!tickets'").returncode == 0, "tree not clean after restore"

mutants = [
    ("M1", "the stand-in is removed (the real /.dockerenv check answers)", MOCK, ""),
    ("M2", "the stand-in answers true (a container)", "runsInContainer: () => false", "runsInContainer: () => true"),
]
print("## the stand-in line the mutants start from:", MOCK)
cases, rc = run_file("control")
print(f"## control (unmutated): exit {rc}; passed {sum(s=='passed' for _, s in cases)} of {len(cases)}; failed: {[t for t, s in cases if s != 'passed']}")
bad = 0
for mid, what, old, new in mutants:
    mutate(old, new)
    try:
        cases, rc = run_file(mid)
    finally:
        restore()
    failed = {t for t, s in cases if s != "passed"}
    print(f"\n## {mid} {what}: exit {rc}; passed {sum(s=='passed' for _, s in cases)} of {len(cases)}")
    for t in sorted(failed): print("   failed:", t)
    if failed != TWO:
        print(f"   !! {mid}: the failing set is not exactly the two NAS-08 cases"); bad += 1
print("\n## mutants whose failing set is not exactly the two NAS-08 cases:", bad or "none", "(of", len(mutants), ")")
sys.exit(1 if bad else 0)
