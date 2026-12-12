#!/usr/bin/env python3
"""Mutation checks for autobyteus-83 (IMP-15): break one rule in committed code, run the tests that should catch it, restore."""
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
 ("M1", "the live row shows the preface even when the input's notice is its own row (rule always true)", SERVER,
  "src/agent-execution/input/agent-run-input-rows.ts",
  [("prefaceShownWithInput({ recordAsNotice: row.preface.recordAsNotice, originalContent: message.content })", "true")],
  "tests/unit/agent-execution/input-shown-preface.test.ts", ""),
 ("M2", "the external-runtime recorder drops the row's preface from the stored trace (both recorders)", SERVER,
  "src/agent-memory/services/runtime-memory-event-accumulator.ts",
  [("preface: asString(event.payload.preface),", "preface: undefined,")],
  "tests/unit/agent-execution/input-shown-preface.test.ts", ""),
 ("M3", "replay drops the stored preface of a user row", SERVER,
  "src/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts",
  [("          ...(trace.preface ? { preface: trace.preface } : {}),\n        } : { role: \"assistant\" as const }),", "        } : { role: \"assistant\" as const }),")],
  "tests/unit/agent-execution/input-shown-preface.test.ts tests/unit/run-history", ""),
 ("M4", "a failure can be claimed twice (the in-flight claim is no longer checked)", SERVER,
  "src/agent-execution/turn-failures/turn-failure-claims.ts",
  [("    if (this.hasContinued(runId, turnId) || this.claims.get(runId) === turnId) return { kind: \"already_continued\" };\n    const state", "    if (this.hasContinued(runId, turnId)) return { kind: \"already_continued\" };\n    const state")],
  "tests/unit/agent-execution/turn-failures", ""),
 ("M5", "the web's full message is empty (the toggle never has text)", WEB,
  "utils/conversation/fullMessage.ts",
  [("return shown ? `${shown}\\n\\n${text.trim()}` : '';", "return '';")],
  "components/conversation/__tests__/UserMessage.spec.ts components/conversation/segments/__tests__/SystemTaskNotificationSegment.spec.ts components/conversation/segments/__tests__/InterAgentMessageSegment.spec.ts services/agentStreaming/__tests__/inputPreface.spec.ts", "NUXT_TEST=true"),
 ("M6", "a stopped run whose latest turn failed reads Stopped, not Error (display rule ignores the flag)", WEB,
  "utils/runStatusDisplay.ts",
  [("if (status === AgentStatus.Offline && lastTurnFailed === true) return AgentStatus.Error;", "")],
  "utils/__tests__/runStatusDisplay.spec.ts utils/__tests__/runTreeDisplayRowsTurnFailed.spec.ts stores/__tests__/runStatusStoreTurnFailed.spec.ts", "NUXT_TEST=true"),

 ("M7", "the reader takes a switch marker and a system instruction for turn records (a failure is lost behind two switches)", SERVER,
  "src/agent-execution/turn-failures/turn-failure-records.ts",
  [("  if (type === TURN_FAILURE_TRACE_TYPE || type === SYSTEM_INSTRUCTION_TRACE_TYPE) return null;\n  const turnId = turnIdOf(record);\n  return turnId === RUNTIME_SWITCH_MARKER_TURN_ID ? null : turnId;", "  if (type === TURN_FAILURE_TRACE_TYPE) return null;\n  return turnIdOf(record);")],
  "tests/unit/agent-execution/turn-failures/turn-failure-records.test.ts tests/unit/agent-execution/turn-failures/turn-failure-claims.test.ts", ""),
 ("M8", "a continue notice in the next turn no longer marks the failure continued (restart answers 'not continuable')", SERVER,
  "src/agent-execution/turn-failures/turn-failure-records.ts",
  [("    continued: nextTurn !== null && noticeTurns.has(nextTurn),", "    continued: false,")],
  "tests/unit/agent-execution/turn-failures", ""),
 ("M9", "the accumulator writes the failure record before the turn's own segments", SERVER,
  "src/agent-memory/services/runtime-memory-event-accumulator.ts",
  [("    this.flushTurnSegments(failure.turn_id, AgentRunEventType.TURN_COMPLETED);\n    this.input.writer.appendTurnFailure(failure, event.occurredAt);", "    this.input.writer.appendTurnFailure(failure, event.occurredAt);\n    this.flushTurnSegments(failure.turn_id, AgentRunEventType.TURN_COMPLETED);")],
  "tests/unit/agent-memory/runtime-memory-event-accumulator.test.ts", ""),
 ("M10", "a claim does not wait for the recorder's queue (a just-emitted failure is not yet written)", SERVER,
  "src/agent-execution/turn-failures/turn-failure-claims.ts",
  [("    await this.records.whenPersisted(runId);\n    if (this.hasContinued", "    if (this.hasContinued")],
  "tests/unit/agent-execution/turn-failures/turn-failure-claims.test.ts", ""),
 ("M11", "the replay keeps every record of a turn as its own card (no fold by turn id)", SERVER,
  "src/run-history/projection/transformers/turn-failure-replay-placement.ts",
  [("    const seen = this.failures.get(event.turnId);\n    this.failures.set(event.turnId, { event, at: seen?.at ?? eventCount });", "    const key = `${event.turnId}:${event.ts}`;\n    this.failures.set(key, { event, at: eventCount });")],
  "tests/unit/run-history/projection/turn-failure-replay.test.ts", ""),
 ("M12", "a native run's failure is not recorded (the failure-only listener drops it)", SERVER,
  "src/agent-memory/services/agent-run-memory-recorder.ts",
  [("    writer ??= new ExternalRuntimeMemoryWriter({ memoryDir });\n    writer.appendTurnFailure(failure, event.occurredAt);", "    writer ??= new ExternalRuntimeMemoryWriter({ memoryDir });")],
  "tests/unit/agent-memory/agent-run-memory-recorder.test.ts", ""),
 ("M13", "the claim reads the recorder's folder, not the one its caller names (a not-started member is not continuable)", SERVER,
  "src/agent-execution/turn-failures/turn-failure-claims.ts",
  [("    const state = turnFailureStateOf(memoryDir, turnId);", "    const state = turnFailureStateOf(this.records.memoryDirOf(runId) ?? \"\", turnId);")],
  "tests/unit/agent-execution/turn-failures/turn-failure-claims.test.ts tests/unit/agent-collaboration/execution/services/failed-turn-continuation.test.ts tests/unit/services/agent-streaming/agent-team-stream-handler.test.ts tests/unit/services/agent-streaming/agent-org-stream-handler.test.ts", ""),
 ("M14", "an offline run's flag is not its lifecycle state's open failure (the run reads no failure once it stops)", SERVER,
  "src/agent-execution/domain/agent-run.ts",
  [("return status === \"offline\" ? this.lifecycleState.openTurnFailureId !== null : status === \"error\"; }", "return status === \"error\"; }")],
  "tests/unit/agent-execution/agent-run.test.ts", ""),
 ("M15", "the Switch form closes whenever a pending switch ends, a refusal too", WEB,
  "components/conversation/segments/TurnFailureSegment.vue",
  [("watch(open, (value) => { if (!value) pickerOpen.value = false; });", "watch(open, (value) => { if (!value) pickerOpen.value = false; });\nwatch(() => props.segment.pending, (pending, previous) => { if (previous === 'switch' && pending === null) pickerOpen.value = false; });")],
  "components/conversation/segments/__tests__/TurnFailureSegment.spec.ts", "NUXT_TEST=true"),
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
