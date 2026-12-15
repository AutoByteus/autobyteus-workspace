#!/usr/bin/env python3
"""IMP-06 (AC-001, AC-003): mutants of the two stand-ins, each run against its own file with vitest's json reporter, restored with
`git checkout --` and the tree checked clean. Usage: imp-mutations.py   (env D, W; the scratch lib at $D/lib)."""
import json, os, subprocess, sys
D, W = os.environ["D"], os.environ["W"]
U = "autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts"
R = "autobyteus-server-ts/tests/unit/computers/computer-folder-refusals.test.ts"
UT, RT = U.replace("autobyteus-server-ts/", ""), R.replace("autobyteus-server-ts/", "")
def sh(cmd): return subprocess.run(["bash", "-c", f"source {D}/lib; cd {W}; {cmd}"], capture_output=True, text=True)
def restore(rel):
    sh(f"git checkout -- {rel}")
    assert sh("git diff --quiet -- . ':!tickets'").returncode == 0, "tree not clean after restore"
def cases(test, tag):
    out = f"{D}/mut-{tag}.json"
    if os.path.exists(out): os.remove(out)
    r = sh(f"iso pnpm -C autobyteus-server-ts exec vitest run {test} --no-watch --reporter=json --outputFile={out}")
    rep = json.load(open(out))
    res = [(a["fullName"], a["status"], " ".join((a.get("failureMessages") or [""])[0].split())[:150]) for f in rep["testResults"] for a in f["assertionResults"]]
    return res, r.returncode
def mutate(rel, old, new):
    p = f"{W}/{rel}"; s = open(p).read()
    assert s.count(old) == 1, f"pattern not found exactly once in {rel}: {old[:80]}"
    open(p, "w").write(s.replace(old, new))
def summary(cs): return f"passed {sum(s == 'passed' for _, s, _ in cs)} of {len(cs)}"
def show(title, cs, rc):
    print(f"\n## {title}: exit {rc}; {summary(cs)}")
    for t, s, m in cs:
        if s != "passed": print(f"   failed: {t.split(' > ', 1)[-1][:110]} :: {m}")
ok = True
for tag, test in (("U-control", UT), ("R-control", RT)):
    cs, rc = cases(test, tag); show(f"{tag} (the committed file, unmutated)", cs, rc)
    if rc != 0: ok = False
mutants = [
  ("M1", U, UT, "U: the stand-in is never installed (the `0o000` branch only restores)",
   "  if (mode === 0o000) denyReads(folder);\n  else vi.restoreAllMocks();\n", "  vi.restoreAllMocks();\n", 2),
  ("M2", U, UT, "U: the stand-in is never restored when the folder is made readable again",
   "  else vi.restoreAllMocks();\n", "", 1),
  ("M3", U, UT, "U: the stand-in lets the folder's own listing through (`readdir` of the folder itself not refused)",
   "for (const name of [\"readdir\", \"opendir\", \"readFile\", \"open\"] as const) refuse(name, true);",
   "for (const name of [\"readdir\", \"opendir\", \"readFile\", \"open\"] as const) refuse(name, false);", None),
  ("M4", R, RT, "R: the `/System` stand-in is not wired (the mock returns the real module)",
   "  return { ...real, stat, realpath, default: { ...real.default, stat, realpath } };\n", "  return real;\n", 1),
  ("M5", R, RT, "R: the stand-in folder is the test root, an ancestor of the home: `/System` reads containsHome and the whole test root reads as the system folder (identity chains)",
   "  systemStandIn.folder = make(\"system-stand-in\");\n", "  systemStandIn.folder = root;\n", 3),
]
for mid, rel, test, what, old, new, expect_failed in mutants:
    mutate(rel, old, new)
    try: cs, rc = cases(test, mid)
    finally: restore(rel)
    show(f"{mid} {what}", cs, rc)
    nfail = sum(s != "passed" for _, s, _ in cs)
    if expect_failed is not None and nfail != expect_failed:
        print(f"!! {mid}: expected {expect_failed} failed case(s), got {nfail}"); ok = False
    if expect_failed is None and nfail == 0:
        print(f"!! {mid}: expected at least one failed case"); ok = False
print("\n## result:", "every mutant fails the file as expected and the controls pass" if ok else "UNEXPECTED")
sys.exit(0 if ok else 1)
