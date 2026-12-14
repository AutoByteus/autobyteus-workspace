#!/usr/bin/env python3
"""Mutation checks for Round 5: each mutation must fail the named check for the right reason, and be reverted."""
import os, re, subprocess, sys

W = os.environ["W"]; D = os.environ["D"]
os.chdir(W)
CORE = "autobyteus-ts/src/memory/llm-request-recovery-trace.ts"
JOURNAL = "autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts"
MODELS = "autobyteus-server-ts/src/agent-memory/domain/models.ts"
CORE_TEST = ["pnpm", "-C", "autobyteus-ts", "exec", "vitest", "run", "tests/unit/memory/llm-request-recovery.test.ts", "--no-watch"]
JOURNAL_TEST = ["pnpm", "-C", "autobyteus-server-ts", "exec", "vitest", "run", "tests/agent-work-journal/rendering/work-journal/work-journal-file-renderer.test.ts", "--no-watch"]
SERVER_SRC_TYPES = ["pnpm", "-C", "autobyteus-server-ts", "exec", "tsc", "-p", "tsconfig.build.json", "--noEmit"]

MUTATIONS = [
    ("M1 core constant value mistyped", CORE, "= 'llm_request_recovery';", "= 'llm_request_recovery_x';",
     [("core recovery test", CORE_TEST, r"Tests\s+\d+ failed", r"llm_request_recovery"),
      ("server journal renderer test", JOURNAL_TEST, r"Tests\s+\d+ failed", r"Record \(llm_request_recovery\)|llm_request_recovery")]),
    ("M2 journal case label for the recovery type mistyped", JOURNAL, "case LLM_REQUEST_RECOVERY_TRACE_TYPE:", 'case "llm_request_recoveryX":',
     [("server journal renderer test", JOURNAL_TEST, r"Tests\s+\d+ failed", r"llm_request_recovery")]),
    ("M3 journal case label for the output-limit type removed", JOURNAL, "    case OUTPUT_LIMIT_RECOVERY_TRACE_TYPE:\n", "",
     [("server journal renderer test", JOURNAL_TEST, r"Tests\s+\d+ failed", r"output_limit_recovery")]),
    ("M4 journal case label for the system instruction removed", JOURNAL, "    case SYSTEM_INSTRUCTION_TRACE_TYPE:\n", "",
     [("server journal renderer test", JOURNAL_TEST, r"Tests\s+\d+ failed", r"system_instruction|System instructions|You are an agent")]),
    ("M5 run-scope source event typed from the wrong constant", MODELS, "sourceEvent: typeof SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT;", "sourceEvent: typeof SYSTEM_INSTRUCTION_TRACE_TYPE;",
     [("server src typecheck", SERVER_SRC_TYPES, r"error TS", r"SYSTEM_INSTRUCTIONS_SUPPLIED|not assignable")]),
]

def iso(cmd):
    inner = "ip link set lo up; exec \"$@\""
    env = {"PATH": os.environ["PATH"], "HOME": f"{D}/home", "TMPDIR": f"{D}/temp", "COREPACK_HOME": "/root/.cache/node/corepack",
           "COREPACK_ENABLE_NETWORK": "0", "NO_COLOR": "1"}
    return subprocess.run(["unshare", "--user", "--map-root-user", "--net", "--", "sh", "-ec", inner, "sh", *cmd],
                          env=env, capture_output=True, text=True)

def git_clean(path):
    subprocess.run(["git", "checkout", "--", path], check=True)

failures = 0
for name, path, old, new, checks in MUTATIONS:
    src = open(path).read()
    assert src.count(old) == 1, f"{name}: pattern found {src.count(old)} times in {path}"
    print(f"## {name}  ({path})")
    open(path, "w").write(src.replace(old, new))
    try:
        for label, cmd, summary_re, reason_re in checks:
            r = iso(cmd)
            out = r.stdout + r.stderr
            has_summary = re.search(summary_re, out) is not None
            has_reason = re.search(reason_re, out) is not None
            killed = r.returncode != 0 and has_summary and has_reason
            print(f"   {label}: exit {r.returncode}; summary '{summary_re}' {'found' if has_summary else 'MISSING'}; reason '{reason_re}' {'found' if has_reason else 'MISSING'} -> {'KILLED' if killed else 'NOT KILLED'}")
            for line in [l for l in out.splitlines() if re.search(r"FAIL|error TS|Tests\s", l)][:4]:
                print("     ", line.strip()[:200])
            if not killed:
                failures += 1
    finally:
        git_clean(path)
    after = subprocess.run(["git", "diff", "--quiet", "--", path]).returncode
    print(f"   reverted: {'yes' if after == 0 else 'NO'}")
    if after != 0:
        failures += 1
dirty = subprocess.run(["git", "status", "--porcelain", "--untracked-files=no"], capture_output=True, text=True).stdout.strip()
print("tracked files changed after all mutations:", dirty or "none")
print("mutation result:", "PASS (all killed for the right reasons)" if failures == 0 and not dirty else f"FAIL ({failures} problem(s))")
sys.exit(1 if failures or dirty else 0)
