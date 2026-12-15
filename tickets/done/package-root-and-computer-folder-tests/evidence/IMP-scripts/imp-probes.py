#!/usr/bin/env python3
"""IMP-07 (AC-002, AC-003): probes recording what the two stand-ins do where the machine has the fact and where it has not.
Each probe edits the committed test file temporarily (a log line), runs it, restores it with `git checkout --`, and reads the log.
 U-A  unreadable-package-root as root (private net namespace): the permission probe says "ignored", the stand-in is installed.
 U-B  the same as an ordinary user (uid 65534, `isonobody`): the probe says "permissions work", no stand-in is installed, the real chmod decides.
 R-A  computer-folder-refusals on this machine (no /System): the `/System` case is answered by the test-owned folder (positive control).
 R-B  the same in a private mount namespace with a test-owned /System (`isosys`): the stand-in is never used, the real folder answers.
 R-C  R-B with the stand-in's `existsSync` gate removed (control): the probe sees the stand-in used, so R-B's silence is the gate's work.
Usage: imp-probes.py   (env D, W; $D/lib and $D/lib2). Needs the non-root prepare step of imp-nobody-prepare.sh done."""
import os, subprocess, sys
D, W = os.environ["D"], os.environ["W"]
U = "autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts"
R = "autobyteus-server-ts/tests/unit/computers/computer-folder-refusals.test.ts"
UT, RT = U.replace("autobyteus-server-ts/", ""), R.replace("autobyteus-server-ts/", "")
PROBES = f"{D}/probes"
os.makedirs(PROBES, exist_ok=True); os.chmod(PROBES, 0o777)
def sh(cmd): return subprocess.run(["bash", "-c", f"source {D}/lib; source {D}/lib2; cd {W}; {cmd}"], capture_output=True, text=True)
def restore(rel):
    sh(f"git checkout -- {rel}")
    assert sh("git diff --quiet -- . ':!tickets'").returncode == 0, "tree not clean after restore"
def edit(rel, pairs):
    p = f"{W}/{rel}"; s = open(p).read()
    for old, new in pairs:
        assert s.count(old) == 1, f"pattern not found exactly once in {rel}: {old[:80]}"
        s = s.replace(old, new)
    open(p, "w").write(s)
def vitest(runner, test):
    if runner == "isonobody":
        cmd = f"cd autobyteus-server-ts && isonobody node ./node_modules/vitest/vitest.mjs run {test} --no-watch --reporter=default"
    else:
        cmd = f"{runner} pnpm -C autobyteus-server-ts exec vitest run {test} --no-watch --reporter=default"
    r = sh(cmd)
    out = (r.stdout + r.stderr).splitlines()
    open(f"{PROBES}/last-run.out", "w").write(r.stdout + r.stderr)
    keep = [l.strip() for l in out if "Private net" in l or "Test Files" in l or "Tests " in l]
    return r.returncode, keep
def read(log): return open(log).read().splitlines() if os.path.exists(log) else []

def u_probe(tag, runner, title):
    log = f"{PROBES}/{tag}.txt"
    if os.path.exists(log): os.remove(log)
    open(log, "w").close(); os.chmod(log, 0o666)
    edit(U, [
      ('import { chmodSync, mkdtempSync, readdirSync, rmSync } from "node:fs";',
       f'import {{ appendFileSync, chmodSync, mkdtempSync, readdirSync, rmSync }} from "node:fs";\nconst LOG = "{log}";'),
      ("  await fs.chmod(folder, mode);\n", "  await fs.chmod(folder, mode);\n  appendFileSync(LOG, `chmod mode=${mode.toString(8)} ignoresPermissions=${ignoresPermissions}\\n`);\n"),
      ("const denyReads = (folder: string): void => {\n  vi.restoreAllMocks();\n", "const denyReads = (folder: string): void => {\n  vi.restoreAllMocks();\n  appendFileSync(LOG, `denyReads ${folder}\\n`);\n"),
      ("? Promise.reject(refusal(target as string))", "? (appendFileSync(LOG, `refused ${name} ${target}\\n`), Promise.reject(refusal(target as string)))"),
    ])
    try: rc, keep = vitest(runner, UT)
    finally: restore(U)
    lines = read(log)
    chm = [l for l in lines if l.startswith("chmod")]
    print(f"## {tag} {title}: exit {rc}; {' | '.join(keep)}")
    print(f"   chmod calls (mode, probe answer): {chm}")
    print(f"   denyReads calls: {sum(l.startswith('denyReads') for l in lines)}; refused reads (the stand-in's EACCES): {sum(l.startswith('refused') for l in lines)}")
    kinds = sorted({l.split()[1] for l in lines if l.startswith('refused')})
    print(f"   refused reader kinds: {kinds}")
    return rc, lines

def r_probe(tag, runner, title, gate_removed=False):
    log = f"{PROBES}/{tag}.txt"
    if os.path.exists(log): os.remove(log)
    open(log, "w").close(); os.chmod(log, 0o666)
    pairs = [
      ('  const { existsSync } = await import("node:fs");\n', f'  const {{ appendFileSync, existsSync }} = await import("node:fs");\n  const LOG = "{log}";\n'),
      ('  const machineHasSystem = existsSync("/System");\n', '  const machineHasSystem = existsSync("/System");\n  appendFileSync(LOG, `factory machineHasSystem=${machineHasSystem}\\n`);\n'),
      ('? path.join(systemStandIn.folder, given.slice("/System".length))', '? (appendFileSync(LOG, `mapped ${given}\\n`), path.join(systemStandIn.folder, given.slice("/System".length)))'),
    ]
    if gate_removed: pairs.append(("!machineHasSystem && ", ""))
    edit(R, pairs)
    try: rc, keep = vitest(runner, RT)
    finally: restore(R)
    lines = read(log)
    print(f"## {tag} {title}: exit {rc}; {' | '.join(keep)}")
    print(f"   {[l for l in lines if l.startswith('factory')]}; stand-in used (mapped /System… calls): {sum(l.startswith('mapped') for l in lines)}")
    return rc, lines

bad = 0
rc, lines = u_probe("U-A", "iso", "root, this machine")
if rc != 0 or "chmod mode=0 ignoresPermissions=true" not in lines or not any(l.startswith("denyReads") for l in lines) or not any(l.startswith("refused") for l in lines): print("!! U-A unexpected"); bad += 1
print()
rc, lines = u_probe("U-B", "isonobody", "ordinary user uid 65534")
if rc != 0 or any(l.startswith(("denyReads", "refused")) for l in lines) or "chmod mode=0 ignoresPermissions=false" not in lines: print("!! U-B unexpected"); bad += 1
print()
rc, lines = r_probe("R-A", "iso", "this machine (no /System)")
if rc != 0 or "factory machineHasSystem=false" not in lines or not any(l.startswith("mapped") for l in lines): print("!! R-A unexpected"); bad += 1
print()
rc, lines = r_probe("R-B", "isosys", "private mount namespace with a test-owned /System")
if rc != 0 or "factory machineHasSystem=true" not in lines or any(l.startswith("mapped") for l in lines): print("!! R-B unexpected"); bad += 1
print()
rc, lines = r_probe("R-C", "isosys", "R-B with the existsSync gate removed (control)", gate_removed=True)
if "factory machineHasSystem=true" not in lines or not any(l.startswith("mapped") for l in lines): print("!! R-C unexpected"); bad += 1
print("\n## result:", "all probes as expected" if not bad else f"{bad} UNEXPECTED")
sys.exit(1 if bad else 0)
