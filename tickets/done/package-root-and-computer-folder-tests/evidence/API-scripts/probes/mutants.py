import os, re, subprocess, sys, textwrap
# API-07: mutants of the stand-in in unreadable-package-root.test.ts, each run once, each reverted.
# usage: mutants.py [ids...]   (default: all)
F = "autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts"
HEAD = subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
R4 = '["readdir", "opendir", "readFile", "open"] as const) refuse(name, true);'
S4 = '["stat", "lstat", "access", "realpath"] as const) refuse(name, false);'
PROBE = 'try { readdirSync(folder); return true; } catch { return false; }'
M = {
 "M0": ("control: no change", []),
 "M1": ("no stand-in at all: `denyReads` is never called (as at the base)", [("if (mode === 0o000) denyReads(folder);", "if (mode === 0o000) { /* M1: nothing */ }")]),
 "M2": ("the stand-in is not lifted when the folder is made readable again (the `else` branch removed; only the afterEach restore remains)", [("  else vi.restoreAllMocks();\n", "  else { /* M2: never lifted */ }\n")]),
 "M3": ("the folder's own `readdir`/`opendir`/`readFile`/`open` let through (only below it refused)", [(R4, '["readdir", "opendir", "readFile", "open"] as const) refuse(name, false);')]),
 "M4": ("afterEach restore removed (the chmod(0o755) in afterEach still lifts it)", [("  services.close();\n  vi.restoreAllMocks();\n", "  services.close();\n")]),
 "M4b": ("afterEach restore removed AND the lift in `chmod` removed (the stand-in is never lifted anywhere)", [("  services.close();\n  vi.restoreAllMocks();\n", "  services.close();\n"), ("  else vi.restoreAllMocks();\n", "  else { /* never lifted */ }\n")]),
 "M5": ("only `readdir` refused", [(R4, '["readdir"] as const) refuse(name, true);'), (S4, '[] as const) refuse(name, false);')]),
 "M6": ("everything except `readdir` refused", [(R4, '["opendir", "readFile", "open"] as const) refuse(name, true);')]),
 "M6b": ("`readdir` and `opendir` only (no readFile/open/stat family)", [(R4, '["readdir", "opendir"] as const) refuse(name, true);'), (S4, '[] as const) refuse(name, false);')]),
 "M7": ("the folder itself over-refused for `stat`/`lstat`/`access`/`realpath` (POSIX lets it be stat-ed)", [(S4, '["stat", "lstat", "access", "realpath"] as const) refuse(name, true);')]),
 "M8": ("wrong error: ENOENT instead of EACCES", [('{ code: "EACCES", errno: -13, syscall: "access", path: target }', '{ code: "ENOENT", errno: -2, syscall: "access", path: target }')]),
 "M9": ("probe inverted (true where permissions work, false where they are ignored)", [(PROBE, 'try { readdirSync(folder); return false; } catch { return true; }')]),
 "M10": ("probe forced false (stand-in never active; the base's behavior)", [(PROBE, 'try { readdirSync(folder); return false; } catch { return false; }')]),
 "M11": ("probe forced true (stand-in active even where permissions work)", [(PROBE, 'try { readdirSync(folder); return true; } catch { return true; }')]),
 "M12": ("the stand-in is also put up for 0o755 (`denyReads` for every mode)", [("  if (mode === 0o000) denyReads(folder);\n  else vi.restoreAllMocks();\n", "  denyReads(folder);\n")]),
 "M13": ("`denyReads` does not restore first (spies stack)", [("const denyReads = (folder: string): void => {\n  vi.restoreAllMocks();\n", "const denyReads = (folder: string): void => {\n")]),
 "M14": ("`below` without the separator (prefix match)", [("target.startsWith(`${folder}${path.sep}`)", "target.startsWith(folder)")]),
}
ids = sys.argv[1:] or list(M)
def cases(out):
    rows = []
    for line in out.splitlines():
        m = re.match(r"^\s*(✓|×|↓)\s+(?:\S+ > )+(.*?)(?:\s+\d+ms)?$", line)
        if m: rows.append((m.group(1), m.group(2)[:70]))
    return rows
def summary(out):
    return " | ".join(l.strip() for l in out.splitlines() if re.search(r"^\s*(Test Files|Tests )\s", l))
for i in ids:
    desc, edits = M[i]
    print(f"\n######## {i}: {desc}", flush=True)
    src = open(F).read()
    for old, new in edits:
        if src.count(old) != 1:
            print(f"!! pattern occurs {src.count(old)} times, not 1: {old!r}"); sys.exit(3)
        src = src.replace(old, new)
    open(F, "w").write(src)
    diff = subprocess.run(["git", "diff", "--unified=0", "--", F], capture_output=True, text=True).stdout
    print("mutation diff:", "\n".join(l for l in diff.splitlines() if l[:1] in "+-" and l[:3] not in ("+++", "---")) or "(none)")
    p = subprocess.run(["pnpm", "-C", "autobyteus-server-ts", "exec", "vitest", "run", "tests/unit/agent-package-definitions/unreadable-package-root.test.ts", "--no-watch", "--reporter=verbose"], capture_output=True, text=True)
    out = p.stdout + p.stderr
    print("vitest exit:", p.returncode, "|", summary(out))
    for st, name in cases(out): print("  ", st, name)
    msgs = [l.strip() for l in out.splitlines() if re.search(r"AssertionError|Error: |expected .* to ", l)]
    for m in dict.fromkeys(msgs).keys(): print("   msg:", m[:200])
    subprocess.run(["git", "checkout", "--", "autobyteus-server-ts"], check=True)
print("\nall reverted; tracked changes:", len(subprocess.run(["git", "status", "--porcelain", "--untracked-files=no"], capture_output=True, text=True).stdout.splitlines()), "HEAD", HEAD == subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip())
