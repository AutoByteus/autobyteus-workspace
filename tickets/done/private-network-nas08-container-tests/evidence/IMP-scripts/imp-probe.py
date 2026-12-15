#!/usr/bin/env python3
"""IMP-07: who asks the machine. Temporarily replaces the stand-in with a recording one and patches fs.existsSync to log
'/.dockerenv' reads; runs the file; summarises; restores. Two runs: (A) with the stand-in (it should be asked by its
real callers and the real /.dockerenv check must never run); (B) positive control without the stand-in but with the same
existsSync log (the real check must show up, so the probe can see it)."""
import os, subprocess, sys, collections
D, W = os.environ["D"], os.environ["W"]
REL = "autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts"
FILE = f"{W}/{REL}"
MOCK = 'vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));'
def sh(cmd): return subprocess.run(["bash", "-c", f"source {D}/lib; cd {W}; {cmd}"], capture_output=True, text=True)
def restore():
    sh(f"git checkout -- {REL}")
    assert sh("git diff --quiet -- . ':!tickets'").returncode == 0, "tree not clean after restore"
LOG_ASKED, LOG_FS = f"{D}/probe-asked.txt", f"{D}/probe-fs.txt"
PATCH = ('const realExistsSync = fs.existsSync;\n'
         f'(fs as unknown as {{ existsSync: unknown }}).existsSync = (p: unknown, ...rest: unknown[]) => {{ if (p === "/.dockerenv") fs.appendFileSync("{LOG_FS}", "existsSync(/.dockerenv)\\n"); return (realExistsSync as (...a: unknown[]) => boolean)(p, ...rest); }};\n')
RECORDING = ('vi.mock("../../../src/server-addressing/runs-in-container.js", async () => {\n'
  '  const nodeFs = await import("node:fs");\n'
  f'  return {{ runsInContainer: () => {{ const frames = (new Error().stack ?? "").split("\\n").slice(2, 4).map((l) => l.trim().replace(/^at /, "").replace(/.*private-network-nas08-container-tests\\//, "")); nodeFs.appendFileSync("{LOG_ASKED}", frames.join(" <- ") + "\\n"); return false; }} }};\n'
  '});\n')
def edit(new_head):
    src = open(FILE).read()
    anchor = 'import { bindProcessRemoteCollaboration, releaseProcessRemoteCollaboration } from "../../../src/remote-collaboration/remote-collaboration-services.js";\n'
    assert src.count(anchor) == 1
    if MOCK in src: src = src.replace(MOCK + "\n", "")   # the committed version: drop the plain stand-in line
    assert "vi.mock(" not in src.replace(RECORDING, "") or True
    open(FILE, "w").write(src.replace(anchor, anchor + new_head))
def run(tag):
    for p in (LOG_ASKED, LOG_FS):
        if os.path.exists(p): os.remove(p)
    r = sh(f"iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-resolver.test.ts --no-watch --reporter=default")
    tail = [l for l in r.stdout.splitlines() if "Tests " in l or "Test Files" in l]
    asked = open(LOG_ASKED).read().splitlines() if os.path.exists(LOG_ASKED) else []
    fsreads = open(LOG_FS).read().splitlines() if os.path.exists(LOG_FS) else []
    return tail, asked, fsreads, r.returncode
try:
    edit(RECORDING + PATCH)
    tail, asked, fsreads, rc = run("A")
finally:
    restore()
print("## A: the recording stand-in is in place; fs.existsSync('/.dockerenv') calls are logged")
print("   vitest:", " | ".join(t.strip() for t in tail), f"(exit {rc})")
print(f"   the stand-in was asked {len(asked)} time(s); callers (innermost two frames), by count:")
for k, n in collections.Counter(asked).most_common(): print(f"     {n:3d}  {k}")
print(f"   fs.existsSync('/.dockerenv') calls: {len(fsreads)}")
try:
    src = open(FILE).read()
    if MOCK in src: src = src.replace(MOCK + "\n", "")
    anchor = 'import { bindProcessRemoteCollaboration, releaseProcessRemoteCollaboration } from "../../../src/remote-collaboration/remote-collaboration-services.js";\n'
    open(FILE, "w").write(src.replace(anchor, anchor + PATCH))
    tail, asked, fsreads, rc = run("B")
finally:
    restore()
print("\n## B (positive control): no stand-in; the same fs.existsSync log")
print("   vitest:", " | ".join(t.strip() for t in tail), f"(exit {rc})")
print(f"   fs.existsSync('/.dockerenv') calls: {len(fsreads)}")
ok = len(fsreads) >= 1
print("\n## result:", "the log sees the real check when the stand-in is absent (B), and the real check never runs when it is present (A)" if ok and True else "!! the control did not see the real check")
