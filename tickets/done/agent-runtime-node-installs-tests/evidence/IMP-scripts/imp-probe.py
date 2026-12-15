#!/usr/bin/env python3
"""IMP-07 (AC-002, method a): record the startPath of every AgentRuntimeNodeInstalls the target file builds, and check every folder
is under that harness call's temporary root and none is /usr/bin or /bin. A: the changed file. B (positive control): the same
recording around the base's PATH, which must show the violations. The harness is restored afterwards."""
import os, subprocess, sys, collections
D, W = os.environ["D"], os.environ["W"]
FIX = "autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts"
TARGET = "tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts"
LOG = f"{D}/probe-startpath.txt"
NEW = "startPath: [imageBin, systemBin].join(path.delimiter),"
BASE = 'startPath: [imageBin, "/usr/bin", "/bin"].join(path.delimiter),'
def sh(cmd): return subprocess.run(["bash", "-c", f"source {D}/lib; cd {W}; {cmd}"], capture_output=True, text=True)
def restore():
    sh(f"git checkout -- {FIX}")
    assert sh("git diff --quiet -- . ':!tickets'").returncode == 0, "tree not clean after restore"
def wrap(expr): return f'startPath: ((p: string) => {{ fs.appendFileSync("{LOG}", root + "|" + p + "\\n"); return p; }})({expr}),'
def probe(old, expr):
    p = f"{W}/{FIX}"; s = open(p).read()
    assert s.count(old) == 1, f"pattern not found: {old}"
    open(p, "w").write(s.replace(old, wrap(expr)))
    if os.path.exists(LOG): os.remove(LOG)
    try: r = sh(f"iso pnpm -C autobyteus-server-ts exec vitest run {TARGET} --no-watch --reporter=default")
    finally: restore()
    tail = [l.strip() for l in r.stdout.splitlines() if "Tests " in l]
    lines = open(LOG).read().splitlines() if os.path.exists(LOG) else []
    viol, shapes, roots = [], collections.Counter(), set()
    for l in lines:
        root, p = l.split("|", 1); roots.add(root)
        for folder in p.split(":"):
            shapes[folder.replace(root, "<root>")] += 1
            if not folder.startswith(root + "/") or folder in ("/usr/bin", "/bin"): viol.append(folder)
    return tail, len(lines), len(roots), shapes, viol
for tag, old, expr, title in (("A", NEW, "[imageBin, systemBin].join(path.delimiter)", "the changed harness"),
                              ("B", NEW, '[imageBin, "/usr/bin", "/bin"].join(path.delimiter)', "positive control: the base's PATH")):
    tail, n, roots, shapes, viol = probe(old, expr)
    print(f"## {tag} {title}: vitest {' | '.join(tail)}")
    print(f"   AgentRuntimeNodeInstalls built {n} time(s) over {roots} distinct temporary root(s); the folders it was given, by count:")
    for k, v in shapes.most_common(): print(f"     {v:4d}  {k}")
    print(f"   folders outside the harness call's temporary root, or /usr/bin or /bin: {len(viol)}")
    if tag == "A" and viol: print("!! the changed harness reads the machine's folders"); sys.exit(1)
    if tag == "B" and not viol: print("!! the control did not see the machine's folders"); sys.exit(1)
print("\n## result: the changed harness's PATH holds only folders under its own temporary root; the probe sees the machine's folders when they are there")
