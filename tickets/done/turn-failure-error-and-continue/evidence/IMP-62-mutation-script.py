#!/usr/bin/env python3
"""Mutation checks for autobyteus-83 IR-005 (CRR-005 CR-009): break one rule in committed code, run the tests that should catch it, restore."""
import subprocess, sys, os, re, tempfile, datetime
W = "/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue"
SERVER = f"{W}/autobyteus-server-ts"; WEB = f"{W}/autobyteus-web"
PATH = "/tmp/ab88-bin:" + os.environ["PATH"]
def run(cwd, cmd, extra=""):
    home = tempfile.mkdtemp()
    full = f"env -i PATH={PATH} HOME={home} TMPDIR=/tmp {extra} node_modules/.bin/vitest run {cmd} --no-watch --maxWorkers=2 2>&1"
    p = subprocess.run(["bash", "-c", full], cwd=cwd, capture_output=True, text=True)
    return p.returncode, re.sub(r"\x1b\[[0-9;]*m", "", p.stdout)
def git(*a): return subprocess.run(["git", "-C", W, *a], capture_output=True, text=True).stdout.strip()

MUTS = [
 ("M27", "Model Routing's switch on a live root does nothing (liveAgentRootOf no longer switches through the root)", SERVER,
  "src/compositions/live-agent-root-of.ts",
  [("const switching = (actions: RootActions): LiveAgentRoot => ({ switchAgentRuntime: actions.switchAgentRuntime });", "const switching = (_actions: RootActions): LiveAgentRoot => ({ switchAgentRuntime: async () => ({ kind: \"failed\" as const, reason: \"mutated\" }) });")],
  "tests/unit/compositions/live-agent-root-of.test.ts", ""),
 ("M28", "the live root offered to Model Routing can post a notice again (the removed second delivery path returns)", SERVER,
  "src/compositions/live-agent-root-of.ts",
  [("const switching = (actions: RootActions): LiveAgentRoot => ({ switchAgentRuntime: actions.switchAgentRuntime });", "const switching = (actions: RootActions): LiveAgentRoot => actions;")],
  "tests/unit/compositions/live-agent-root-of.test.ts", ""),
 ("M29", "the lookup of live roots does not ask the root that holds the agent to switch (LiveAgentRoots.switchAgentRuntime)", SERVER,
  "src/agent-collaboration/execution/services/live-agent-roots.ts",
  [("    return root.switchAgentRuntime(agentRunId, request);", "    return { kind: \"failed\", reason: \"mutated\" };")],
  "tests/unit/compositions/live-agent-root-of.test.ts", ""),
]
only = sys.argv[1:]
print(f"# commit {git('rev-parse','--short=10','HEAD')}; tree clean before: {git('status','--short','--untracked-files=no')=='' }")
for mid, what, cwd, rel, subs, tests, extra in MUTS:
    if only and mid not in only: continue
    path = f"{cwd}/{rel}"; orig = open(path).read(); mut = orig
    for a, b in subs:
        assert a in mut, f"{mid}: pattern not found in {rel}"
        mut = mut.replace(a, b)
    base_code, base_out = run(cwd, tests, extra)           # unmutated control
    open(path, "w").write(mut)
    try:
        code, out = run(cwd, tests, extra)
    finally:
        subprocess.run(["git", "-C", W, "checkout", "--", path.replace(W + "/", "")])
    fails = sorted(set(re.findall(r"^\s*(?:FAIL|×)\s+(.*)$", out, re.M)))
    summ = [l for l in out.splitlines() if re.match(r"\s*(Test Files|Tests)\s", l)]
    print(f"\n== {mid}: {what}\n   file: {rel}\n   tests: {tests}\n   control (unmutated): exit {base_code}; " + " | ".join(l.strip() for l in base_out.splitlines() if re.match(r"\s*Tests\s", l)))
    print(f"   mutated: exit {code} ({'CAUGHT' if code != 0 else 'NOT CAUGHT'}); " + " | ".join(s.strip() for s in summ))
    for f in fails[:8]: print(f"     failing: {f[:200]}")
print(f"\n# tree clean after: {git('status','--short','--untracked-files=no')==''}")
