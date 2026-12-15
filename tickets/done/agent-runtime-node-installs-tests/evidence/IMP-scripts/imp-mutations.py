#!/usr/bin/env python3
"""IMP-06: mutants of the harness's start PATH (node-installs-fixtures.ts) run against the target test file, and a scratch
mutation of the real lookup (src findCommandOnPath: only the first PATH folder is read) run against node-installs-files.test.ts.
The failing cases are read from vitest's json report; each file is restored with `git checkout --` and the tree checked clean.
Usage: imp-mutations.py   (env D, W; the scratch lib at $D/lib)."""
import json, os, subprocess, sys
D, W = os.environ["D"], os.environ["W"]
F = "autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs"
FIX = f"{F}/node-installs-fixtures.ts"
SRC = "autobyteus-server-ts/src/runtime-management/agent-runtime-installs/runtime-shim.ts"
TARGET = "tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts"
FILES = "tests/unit/runtime-management/agent-runtime-installs/node-installs-files.test.ts"
NEW = "startPath: [imageBin, systemBin].join(path.delimiter),"
def sh(cmd): return subprocess.run(["bash", "-c", f"source {D}/lib; cd {W}; {cmd}"], capture_output=True, text=True)
def restore(rel):
    sh(f"git checkout -- {rel}")
    assert sh("git diff --quiet -- . ':!tickets'").returncode == 0, "tree not clean after restore"
def cases(test, tag):
    out = f"{D}/mut-{tag}.json"
    if os.path.exists(out): os.remove(out)
    r = sh(f"iso pnpm -C autobyteus-server-ts exec vitest run {test} --no-watch --reporter=json --outputFile={out}")
    rep = json.load(open(out))
    return [(a["fullName"], a["status"]) for f in rep["testResults"] for a in f["assertionResults"]], r.returncode
def mutate(rel, old, new):
    p = f"{W}/{rel}"; s = open(p).read()
    assert s.count(old) == 1, f"pattern not found exactly once in {rel}: {old[:70]}"
    open(p, "w").write(s.replace(old, new))
def summary(cs): return f"passed {sum(s == 'passed' for _, s in cs)} of {len(cs)}"
print("## the shipped line the harness mutants start from:", NEW)
cs, rc = cases(TARGET, "control")
print(f"## control (unmutated target file): exit {rc}; {summary(cs)}; failed: {[t for t, s in cs if s != 'passed']}")
failing = {}
mutants = [
  ("M1", "the base's start PATH: image-bin, /usr/bin, /bin", 'startPath: [imageBin, "/usr/bin", "/bin"].join(path.delimiter),'),
  ("M2", "image-bin and /usr/bin", 'startPath: [imageBin, "/usr/bin"].join(path.delimiter),'),
  ("M3", "image-bin and /bin", 'startPath: [imageBin, "/bin"].join(path.delimiter),'),
  ("M4", "image-bin alone (control: the empty second folder is only the PATH's shape)", 'startPath: [imageBin].join(path.delimiter),'),
]
for mid, what, new in mutants:
    mutate(FIX, NEW, new)
    try: cs, rc = cases(TARGET, mid)
    finally: restore(FIX)
    failing[mid] = {t for t, s in cs if s != "passed"}
    print(f"\n## {mid} {what}: exit {rc}; {summary(cs)}")
    for t in sorted(failing[mid]): print("   failed:", t[:200])
bad = 0
for mid in ("M2", "M3"):
    if failing[mid] != failing["M1"]: print(f"!! {mid} fails a different set than M1"); bad += 1
if len(failing["M1"]) != 14: print("!! M1 does not fail exactly 14 cases"); bad += 1
if failing["M4"]: print("!! M4 fails cases"); bad += 1
print(f"\n## M1 fails {len(failing['M1'])} cases (the base's 14); M2 and M3 fail the same set: {failing['M2'] == failing['M1'] == failing['M3']}; M4 fails {len(failing['M4'])}")
# the real lookup keeps its own test (AC-003): a scratch mutation of src
cs, rc = cases(FILES, "files-control")
print(f"\n## node-installs-files.test.ts control: exit {rc}; {summary(cs)}")
mutate(SRC, "for (const folder of searchPath.split(path.delimiter)) {", "for (const folder of searchPath.split(path.delimiter).slice(0, 1)) {")
try: cs, rc = cases(FILES, "M5")
finally: restore(SRC)
failed = [t for t, s in cs if s != "passed"]
print(f"## M5 findCommandOnPath reads only the first PATH folder (src, scratch): exit {rc}; {summary(cs)}")
for t in failed: print("   failed:", t[:200])
if not any("finds an image copy on the start PATH" in t for t in failed): print("!! M5 was not caught by the lookup's own test"); bad += 1
print("\n## mutants not caught:", bad or "none")
sys.exit(1 if bad else 0)
