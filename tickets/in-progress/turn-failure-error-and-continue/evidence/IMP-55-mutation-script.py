#!/usr/bin/env python3
"""Mutation checks for autobyteus-83 IR-004 (SR-013, SR-014): break one rule in committed code, run the tests that should catch it, restore."""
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
 ("M16", "the Org's Continue asks for the unit root without restoring it (a stopped Org's unit is refused, CR-006)", SERVER,
  "src/services/agent-streaming/agent-org-stream-handler.ts",
  [("run.unitRootOf(target, { restore: true })", "run.unitRootOf(target, { restore: false })")],
  "tests/unit/services/agent-streaming/agent-org-stream-handler.test.ts", ""),
 ("M17", "the feed's offline list of an Org comes from the delegation census again (its rows never read Error, CR-007)", SERVER,
  "src/compositions/run-status-agents.ts",
  [("if (run.rootSubjectKind === \"agent_org\") {", "if (run.rootSubjectKind === (\"never\" as string)) {")],
  "tests/unit/compositions/run-status-agents.test.ts", ""),
 ("M18", "the Team's Continue reaches only a live run (no admission and restore as a message has, CR-008)", SERVER,
  "src/services/agent-streaming/agent-team-stream-handler.ts",
  [("    const root = await this.admitForInput(view);\n    if (\"accepted\" in root) return answer(NOT_CONTINUABLE);\n    const target", "    const root = this.teamRunService.getActiveTeamRun(view.teamRunId) ?? { accepted: false as const };\n    if (\"accepted\" in root) return answer(NOT_CONTINUABLE);\n    const target")],
  "tests/unit/services/agent-streaming/agent-team-stream-handler.test.ts", ""),
 ("M19", "an agent root binds any agent it is asked for, not only its own (the binder checks no holder)", SERVER,
  "src/compositions/live-agent-root-of.ts",
  [("    : id === resolved.root.agentRunId ? await standaloneMemoryDir(id) : null;", "    : await standaloneMemoryDir(id);")],
  "tests/unit/compositions/live-agent-root-of.test.ts tests/unit/compositions/failed-turn-continuation-composition.test.ts", ""),
 ("M20", "a Team member is bound to the standalone folder, not the one its root places it in", SERVER,
  "src/compositions/live-agent-root-of.ts",
  [("resolved.kind === \"agent_team\" ? resolved.root.memberMemoryDirOf(id)", "resolved.kind === \"agent_team\" ? await standaloneMemoryDir(id)")],
  "tests/unit/compositions/live-agent-root-of.test.ts tests/unit/compositions/failed-turn-continuation-composition.test.ts tests/unit/services/agent-streaming/agent-team-stream-handler.test.ts", ""),
 ("M21", "a message with mentions is admitted a second time by the member command (one admission per input is gone)", SERVER,
  "src/services/agent-streaming/agent-team-stream-handler.ts",
  [("const run = admitted ?? await this.admitForInput(view);", "const run = await this.admitForInput(view);")],
  "tests/unit/services/agent-streaming/agent-team-stream-handler.test.ts", ""),
 ("M22", "the unit root's restore flag is ignored (the Org never restores a stopped unit, for a message, a mention or a Continue)", SERVER,
  "src/agent-org-execution/container/live-agent-org-container.ts",
  [("return unit ? this.rootOfUnit(unit.run, options.restore) : null;", "return unit ? this.rootOfUnit(unit.run, false) : null;")],
  "tests/unit/agent-org-execution/container/live-agent-org-container-unit-root.test.ts tests/unit/services/agent-streaming/agent-org-stream-handler.test.ts", ""),
 ("M23", "an interrupt or an approval restores a stopped unit as a message does (every command restores)", SERVER,
  "src/agent-org-execution/container/live-agent-org-container.ts",
  [("this.rootOfUnit(unit.run, command.kind === \"post_message\")", "this.rootOfUnit(unit.run, true)")],
  "tests/unit/agent-org-execution/container/live-agent-org-container-unit-root.test.ts", ""),
 ("M24", "the claim reads the recorder's folder, not the one its target names (a not-started member or unit is not continuable)", SERVER,
  "src/agent-execution/turn-failures/turn-failure-claims.ts",
  [("    const state = turnFailureStateOf(memoryDir, turnId);", "    const state = turnFailureStateOf(this.records.memoryDirOf(runId) ?? \"\", turnId);")],
  "tests/unit/agent-execution/turn-failures/turn-failure-claims.test.ts tests/unit/agent-collaboration/execution/services/failed-turn-continuation.test.ts tests/unit/services/agent-streaming/continue-turn-command.test.ts tests/unit/services/agent-streaming/agent-team-stream-handler.test.ts tests/unit/services/agent-streaming/agent-org-stream-handler.test.ts", ""),
 ("M25", "a standalone run's folder is the layout's default path, not the run's stored one", SERVER,
  "src/compositions/failed-turn-continuation-composition.ts",
  [("getStandaloneLocation({ agentRunId, storedMemoryDir: stored.memoryDir })", "getStandaloneLocation({ agentRunId })")],
  "tests/unit/compositions/failed-turn-continuation-composition.test.ts", ""),
 ("M26", "the continuation does not deliver the notice through its target (the post is skipped)", SERVER,
  "src/agent-collaboration/execution/services/failed-turn-continuation.ts",
  [("target.postNotice(notice)", "Promise.resolve({ accepted: true as const })")],
  "tests/unit/agent-collaboration/execution/services/failed-turn-continuation.test.ts tests/unit/services/agent-streaming/continue-turn-command.test.ts tests/unit/services/agent-streaming/agent-org-stream-handler.test.ts", ""),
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
