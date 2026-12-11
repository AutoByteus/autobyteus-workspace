#!/usr/bin/env python3
"""Mutation checks for autobyteus-83 IR-006 (SR-015: CR-010, CR-011, DEC-021): break one rule in committed code, run the tests that should catch it, restore."""
import subprocess, sys, os, re, tempfile
W = "/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue"
SERVER = f"{W}/autobyteus-server-ts"; WEB = f"{W}/autobyteus-web"
PATH = "/tmp/ab88-bin:" + os.environ["PATH"]
def run(cwd, cmd, extra=""):
    home = tempfile.mkdtemp()
    full = f"env -i PATH={PATH} HOME={home} TMPDIR=/tmp {extra} node_modules/.bin/vitest run {cmd} --no-watch --maxWorkers=2 2>&1"
    p = subprocess.run(["bash", "-c", full], cwd=cwd, capture_output=True, text=True)
    return p.returncode, re.sub(r"\x1b\[[0-9;]*m", "", p.stdout)
def git(*a): return subprocess.run(["git", "-C", W, *a], capture_output=True, text=True).stdout.strip()

CAT = "src/run-history/services/agent-run-history-catalog-service.ts"
SRV_TESTS = ("tests/unit/standalone-agent-run-root/org-unit-runtime-switch.test.ts tests/unit/run-history/services/agent-run-history-catalog-service.test.ts "
             "tests/unit/agent-execution/standalone-in-place-runtime-switch.test.ts tests/unit/agent-execution/process-run-supervisor-ownership.test.ts")
WEB_TESTS = ("composables/mobile/__tests__/useMobileRunTreeHolds.spec.ts utils/mobile/__tests__/mobileRunListRows.spec.ts "
             "components/runList/__tests__/RunListRow.org.spec.ts")
MUTS = [
 ("M30", "standingOf ignores a unit's containedIn (a unit has no standing: the refusal of CR-010 returns)", SERVER, CAT,
  [("const containedIn = own ? null : (await this.metadataStore.readMetadata(runId.trim()))?.containedIn;", "const containedIn = null as { orgRunId: string } | null;")], SRV_TESTS, ""),
 ("M31", "standingOf reads an archived Org as present (an archived Org's unit would switch)", SERVER, CAT,
  [('return !row ? "absent" : row.archivedAt ? "archived" : "present";', 'return !row ? "absent" : "present";')], SRV_TESTS, ""),
 ("M32", "the commit reads only the run's own row (cataloged/archived from state.rows, as before CR-010): the unit's commit is refused", SERVER, CAT,
  [('      const standing = await this.standingOf(runId);\n', '      const ownRow = this.state.rows.get(runId) ?? null;\n      const standing = !ownRow ? "absent" : ownRow.archivedAt ? "archived" : "present";\n')], SRV_TESTS, ""),
 ("M33", "plan() no longer refuses an archived run", SERVER, "src/agent-execution/services/standalone-in-place-runtime-switch.ts",
  [('    if (standing === "archived") return { kind: "refused", reason: "the run was archived" };\n', '')], SRV_TESTS, ""),
 ("M34", "the supervisor does not give the agent history catalog its Org history", SERVER, "src/agent-execution/runtime/process-run-supervisor.ts",
  [("agentRunManager, orgCatalog: () => agentOrgRunHistoryCatalogService,", "agentRunManager,")], SRV_TESTS, ""),
 ("M35", "standingOf enters the catalog's write queue (the commit, inside the queue, would wait for itself)", SERVER, CAT,
  [("    const own = await this.getCatalogRow(runId);\n    const containedIn", "    const own = await this.enqueueValue(() => this.getCatalogRow(runId));\n    const containedIn")], SRV_TESTS, ""),
 ("M36", "the phone no longer holds each shown run's own state", WEB, "composables/mobile/useMobileRunTree.ts",
  [("  useHeldRunStates(() => runListStore.shownEntries.map(treeRefOf));\n", "")], WEB_TESTS, "NUXT_TEST=true"),
 ("M37", "the phone's Org row ignores an open unit failure", WEB, "utils/mobile/mobileRunListRows.ts",
  [("status: agentOrgRunShowsError(entry.runId) ? AgentStatus.Error : entry.isActive", "status: entry.isActive")], WEB_TESTS, "NUXT_TEST=true"),
 ("M38", "the desktop Org row ignores an open unit failure", WEB, "components/runList/RunListRow.vue",
  [("props.entry.kind === 'org' && agentOrgRunShowsError(props.entry.runId) ? 'workspace.agentOrg.history.error'", "props.entry.kind === 'org' && false ? 'workspace.agentOrg.history.error'")], WEB_TESTS, "NUXT_TEST=true"),
 ("M39", "the Org rule reads the Org run's state under the Team's key (the wrong run kind)", WEB, "components/workspace/history/workspaceHistoryTeamBranchStatus.ts",
  [("displayedRootRunStatus({ kind: 'agent_org', runId: orgRunId })", "displayedRootRunStatus({ kind: 'agent_team', runId: orgRunId })")], WEB_TESTS, "NUXT_TEST=true"),
 ("M40", "the Org rule ignores the open failure flag (a stopped Org with a failed unit reads Stopped again)", WEB, "components/workspace/history/workspaceHistoryTeamBranchStatus.ts",
  [("state?.lastTurnFailed ?? false);\n};", "false);\n};")], WEB_TESTS, "NUXT_TEST=true"),
]
only = sys.argv[1:]
print(f"# commit {git('rev-parse','--short=10','HEAD')}; product dirs clean before: {git('status','--short','--untracked-files=no','--','autobyteus-server-ts','autobyteus-web')==''}")
for mid, what, cwd, rel, subs, tests, extra in MUTS:
    if only and mid not in only: continue
    path = f"{cwd}/{rel}"; orig = open(path).read(); mut = orig
    for a, b in subs:
        assert orig.count(a) == 1, f"{mid}: pattern occurs {orig.count(a)} times in {rel}"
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
print(f"\n# product dirs clean after: {git('status','--short','--untracked-files=no','--','autobyteus-server-ts','autobyteus-web')==''}")
