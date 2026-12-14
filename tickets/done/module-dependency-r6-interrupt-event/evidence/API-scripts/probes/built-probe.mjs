// API-03/05 built-path probe (cwd = the folder whose node_modules and dist are tested: autobyteus-server-ts, or a deployed copy).
// Loads only BUILT modules: core's new leaf and boundary reader, core's real MemoryManager + FileMemoryStore, the server's built rule.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const require = createRequire(path.join(process.cwd(), "package.json"));
const load = async (spec) => import(pathToFileURL(require.resolve(spec)).href);
let failed = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}: ${name}${detail ? " -- " + detail : ""}`); if (!ok) failed += 1; };
const leafPath = require.resolve("autobyteus-ts/memory/turn-interruption-trace.js");
const leaf = await load("autobyteus-ts/memory/turn-interruption-trace.js");
check("core subpath resolves", leafPath.includes("autobyteus-ts") && leafPath.endsWith("dist/memory/turn-interruption-trace.js"), leafPath);
check("core built constant value", leaf.AGENT_TURN_INTERRUPTED_SOURCE_EVENT === "AgentTurnInterruptedEvent", leaf.AGENT_TURN_INTERRUPTED_SOURCE_EVENT);
const rule = await import(pathToFileURL(path.join(process.cwd(), "dist/agent-memory/domain/tool-result-interruption.js")).href);
const events = await import(pathToFileURL(path.join(process.cwd(), "dist/agent-execution/domain/agent-run-event.js")).href);
const text = fs.readFileSync(path.join(process.cwd(), "dist/agent-memory/domain/tool-result-interruption.js"), "utf8");
check("built rule module imports the core leaf", /autobyteus-ts\/memory\/turn-interruption-trace\.js/.test(text), (text.match(/^import .*turn-interruption-trace.*$/m) ?? [""])[0]);
check("built rule module spells no quoted source event", !/["']AgentTurnInterruptedEvent["']/.test(text));
const { isInterruptedToolResult: rt } = rule;
check("source event alone decides (a reason that is no known text)", rt({ sourceEvent: leaf.AGENT_TURN_INTERRUPTED_SOURCE_EVENT, error: "agreement-test-stop" }) === true);
check("guard: the error alone does not", rt({ error: "agreement-test-stop" }) === false);
check("another source event with that error does not", rt({ sourceEvent: "SomethingElse", error: "agreement-test-stop" }) === false);
check("known error texts still decide", rt({ error: "user_interrupt" }) === true && rt({ error: "Tool execution interrupted." }) === true);
check("runtime events still decide", rt({ sourceEvent: events.AgentRunEventType.TOOL_EXECUTION_INTERRUPTED }) === true && rt({ sourceEvent: events.AgentRunEventType.TURN_INTERRUPTED }) === true);
check("a failed call stays a failure", rt({ sourceEvent: "AgentToolFailed", error: "exit 1" }) === false && rt({ error: "exit 1" }) === false);
// core's real writer, built: the stored record is read as interrupted by the built rule
const { MemoryManager } = await load("autobyteus-ts/memory/memory-manager.js");
const { FileMemoryStore } = await load("autobyteus-ts/memory/store/file-store.js");
const { ToolInvocation } = await load("autobyteus-ts/agent/tool-invocation.js");
const { getOperationBoundaryNoteContent, OPERATION_BOUNDARY_TRACE_TYPE } = await load("autobyteus-ts/memory/operation-boundary-trace.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "api-r6-built-"));
try {
  const store = new FileMemoryStore(dir, "run-1", { agentRootSubdir: "" });
  const manager = new MemoryManager({ store });
  const turnId = manager.startTurn();
  manager.ingestToolIntents([new ToolInvocation("run_bash", { command: "sleep 600" }, "call-open", turnId)], turnId);
  manager.finalizePendingToolCallsForTurn(turnId, "agreement-test-stop");
  manager.appendRawTrace({ turnId, traceType: OPERATION_BOUNDARY_TRACE_TYPE, content: "NOTE-A", sourceEvent: leaf.AGENT_TURN_INTERRUPTED_SOURCE_EVENT });
  manager.appendRawTrace({ turnId, traceType: OPERATION_BOUNDARY_TRACE_TYPE, content: "NOTE-B-other", sourceEvent: "SomethingElse" });
  const stored = store.listRawTraceDicts().find((r) => r.trace_type === "tool_result" && r.tool_call_id === "call-open");
  check("built writer stores the call's result with the owner's source event", stored?.source_event === "AgentTurnInterruptedEvent" && stored?.tool_error === "agreement-test-stop", JSON.stringify({ source_event: stored?.source_event, tool_error: stored?.tool_error }));
  check("built rule reads the built writer's record as interrupted", rt({ sourceEvent: stored.source_event, error: stored.tool_error }) === true);
  const traces = manager.listTurnRawTracesOrdered();
  check("built boundary reader finds the note by type and the owner's source event", getOperationBoundaryNoteContent(traces, turnId) === "NOTE-A");
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
console.log(failed ? `built probe result: FAIL (${failed})` : "built probe result: PASS");
process.exit(failed ? 1 : 0);
