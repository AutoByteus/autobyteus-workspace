# API-02-faults.py: the script this ticket's API/E2E run used (commit c40c68caa1, 2026-12-29). Paths are those of this worktree and of /var/tmp/api152.
# API-02: put SD-05's faults into the head's watcher and reloader one at a time, run the head's tests, restore.
import os, re, subprocess, sys, datetime

W = "/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-4"
S = W + "/autobyteus-server-ts"
WATCHER = "src/agent-package-definitions/monitor/agent-package-folder-watcher.ts"
RELOADER = "src/agent-package-definitions/services/agent-package-definition-reloader.ts"
U = "tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts"
I = "tests/integration/agent-package-definitions/package-auto-refresh.integration.test.ts"
R = "tests/unit/agent-package-definitions/agent-package-definition-reloader.test.ts"

# fault id -> (source file, [(exact head text, replacement)], test file, expectation)
FAULTS = {
  "M1": (WATCHER, [('    this.clearCatchUp(entry);\n    entry.state = "UNAVAILABLE";', '    entry.state = "UNAVAILABLE";'),
                   (' && entry.state === "WATCHING" && this.entries.get', ' && this.entries.get')], U, "1 failed"),
  "M2": (WATCHER, [('    if (entry.catchUpTimer) clearTimeout(entry.catchUpTimer);\n', ''),
                   ('return !this.closed && generation === entry.generation && entry.state === "WATCHING" && this.entries.get(entry.root.rootPath) === entry;', 'return true;')], U, "7 failed"),
  "M3": (WATCHER, [('if (generation === entry.generation && !this.closed) this.handleEvent(entry, eventName, filePath);', 'this.handleEvent(entry, eventName, filePath);')], U, "1 failed"),
  "M4": (WATCHER, [('  private scheduleCatchUp(entry: PackageFolderEntry): void {\n', '  private scheduleCatchUp(entry: PackageFolderEntry): void {\n    if (entry) return;\n')], I, "0 failed"),
  "R1": (RELOADER, [('const SETTLE_CAP_MS = 3000;', 'const SETTLE_CAP_MS = Number.POSITIVE_INFINITY;')], R, "1 failed"),
  "R2": (RELOADER, [('const SETTLE_CAP_MS = 3000;', 'const SETTLE_CAP_MS = 6000;')], R, "1 failed"),
  "R3": (RELOADER, [('const SETTLE_QUIET_MS = 1000;', 'const SETTLE_QUIET_MS = 500;')], R, "1 failed"),
  "R4": (RELOADER, [('const SETTLE_QUIET_MS = 1000;', 'const SETTLE_QUIET_MS = 2000;')], R, "1 failed"),
  "R5": (RELOADER, [('.then((stats) => stats.isDirectory()).catch(() => false);', '.then((stats) => stats.isDirectory()).catch(() => true);')], R, "1 failed"),
  "R6": (RELOADER, [('if (!await isRootPresent(root.rootPath)) {', 'if (await isRootPresent(root.rootPath)) {')], R, "11 failed"),
  "R6b": (RELOADER, [(".then((stats) => stats.isDirectory()).catch(() => false);", ".then((stats) => !stats.isDirectory()).catch(() => false);")], R, "11 failed"),
}

env = {"HOME": "/var/tmp/api152/home", "TMPDIR": "/var/tmp/api152/tmp", "PATH": "/usr/local/bin:/usr/bin:/bin", "CI": "1", "NO_COLOR": "1"}

def git(*args):
    return subprocess.run(["git", "-C", W, *args], check=True, capture_output=True, text=True).stdout

def run(fault):
    src, edits, test, expected = FAULTS[fault]
    path = os.path.join(S, src)
    original = open(path, encoding="utf-8").read()
    mutated = original
    for old, new in edits:
        if mutated.count(old) != 1:
            sys.exit(f"{fault}: expected exactly one match, found {mutated.count(old)}: {old!r}")
        mutated = mutated.replace(old, new)
    try:
        open(path, "w", encoding="utf-8").write(mutated)
        numstat = git("diff", "--numstat", "--", "autobyteus-server-ts/" + src).strip()
        out = subprocess.run(["node_modules/.bin/vitest", "run", test, "--reporter=verbose"], cwd=S, env=env,
                             capture_output=True, text=True, timeout=600)
    finally:
        open(path, "w", encoding="utf-8").write(original)
    text = re.sub(r"\x1b\[[0-9;]*m", "", out.stdout + out.stderr)
    failed = [line.strip() for line in text.splitlines() if re.match(r"\s*×", line)]
    totals = [line.strip() for line in text.splitlines() if re.match(r"\s*(Test Files|Tests)\s+\d", line)]
    print(f"== {fault} {datetime.datetime.now(datetime.timezone.utc):%FT%TZ} | SD-05 expects {expected} | {test.rsplit('/',1)[1]}")
    print(f"   source diff while running (added removed file): {numstat}")
    for line in failed:
        print("   " + line[:230])
    for line in totals:
        print("   " + line)
    print(f"   vitest exit {out.returncode}; source restored: {git('status', '--porcelain', '--', 'autobyteus-server-ts/src') == ''}", flush=True)

print(f"# code {git('rev-parse', '--short', 'HEAD').strip()}; command per fault: vitest run <file> --reporter=verbose")
for name in sys.argv[1:] or list(FAULTS):
    run(name)
