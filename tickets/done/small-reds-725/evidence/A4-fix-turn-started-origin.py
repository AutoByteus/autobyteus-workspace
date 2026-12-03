# autobyteus-725 A4: give every test-built canonical TURN_STARTED run event its `origin` (autobyteus-695 made it required).
# Usage: python3 -I fix-turn-started-origin.py <autobyteus-server-ts/tests dir>
import re, sys

T = sys.argv[1]
INLINE = re.compile(r'(AgentRunEventType\.TURN_STARTED, \{ )([^{}]*?)( \})')

def edit(rel, fn):
    path = f"{T}/{rel}"
    s = open(path, encoding="utf8").read()
    out, n = fn(s)
    assert n > 0 and out != s, rel
    open(path, "w", encoding="utf8").write(out)
    print(f"{n:3d}  {rel}")

def inline(origin="input"):
    def fn(s):
        def rep(m):
            return m.group(0) if "origin" in m.group(2) else f'{m.group(1)}{m.group(2)}, origin: "{origin}"{m.group(3)}'
        return INLINE.subn(rep, s)
    return fn

def exact(*pairs):
    def fn(s):
        n = 0
        for old, new, count in pairs:
            assert s.count(old) == count, (old[:70], s.count(old))
            s = s.replace(old, new); n += count
        return s, n
    return fn

for rel in [
    "e2e/run-history/run-projection-toolcalls-graphql.e2e.test.ts",
    "integration/run-history/codex-mcp-tool-args-projection.integration.test.ts",
    "unit/agent-execution/agent-run-event-time.test.ts",
    "unit/agent-execution/agent-run-input-preface.test.ts",
    "unit/agent-execution/events/agent-run-event-pipeline.test.ts",
    "unit/agent-execution/events/agent-segment-lifecycle-event-transformer.test.ts",
    "unit/agent-execution/events/lifecycle-status-event-transformer.test.ts",
    "unit/agent-memory/runtime-memory-event-accumulator.test.ts",
    "unit/application-agent-streaming/application-agent-stream-subscription.test.ts",
    "unit/run-history/projection/stopped-tool-call-read-back.test.ts",
]:
    edit(rel, inline())

# A notice turn the runtime started on its own (no input) is a provider turn; a turn with a forwarded input is an input turn.
edit("unit/agent-memory/runtime-memory-system-task-notification.test.ts", exact(
    ('event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-2" })', 'event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-2", origin: "provider" })', 1),
    ('event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-1" })', 'event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-1", origin: "provider" })', 1),
    ('event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-3" })', 'event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-3", origin: "input" })', 1),
    ('event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-4" })', 'event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-4", origin: "input" })', 1),
))
edit("agent-work-journal/services/work-journal-run-updater.test.ts", exact(
    ("run.publishEvent(event(AgentRunEventType.TURN_STARTED));",
     'run.publishEvent(event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-1", origin: "input" }));', 1),
))
edit("unit/agent-execution/agent-run-background-task-status.test.ts", exact(
    ("emit([event(AgentRunEventType.TURN_STARTED)]);", 'emit([event(AgentRunEventType.TURN_STARTED, { origin: "input" })]);', 2),
))
edit("unit/agent-execution/events/lifecycle-status-event-transformer.test.ts", exact(
    ("    ({ eventType, runId: \"run-1\", payload: { turn_id: turnId }, statusHint: null });",
     "    ({ eventType, runId: \"run-1\", payload: { turn_id: turnId, ...(eventType === AgentRunEventType.TURN_STARTED ? { origin: \"input\" } : {}) }, statusHint: null });", 1),
))
edit("unit/restart-resume/restart-notice.test.ts", exact(
    ('eventType: AgentRunEventType.TURN_STARTED, runId: "host-1", payload: { turn_id: "turn-9" }',
     'eventType: AgentRunEventType.TURN_STARTED, runId: "host-1", payload: { turn_id: "turn-9", origin: "input" }', 1),
))
edit("unit/services/agent-streaming/agent-stream-handler.test.ts", exact(
    ('eventType: AgentRunEventType.TURN_STARTED, payload: { turnId: "turn-3" }',
     'eventType: AgentRunEventType.TURN_STARTED, payload: { turnId: "turn-3", origin: "input" }', 1),
))
