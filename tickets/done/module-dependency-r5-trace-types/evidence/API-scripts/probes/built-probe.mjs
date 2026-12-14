// API-03b probe (api-e2e engineer): run from autobyteus-server-ts (package specifiers resolve from the server folder, as the built server resolves them) against the BUILT server (dist) and core's BUILT dist.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const req = createRequire(path.join(process.cwd(), "package.json"));
const resolveFromServer = (spec) => pathToFileURL(req.resolve(spec)).href;
const cwd = process.cwd();
const results = [];
const check = (name, ok, detail) => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}: ${name}${detail ? " -- " + detail : ""}`); };
const coreUrl = resolveFromServer("autobyteus-ts/memory/llm-request-recovery-trace.js");
const corePath = fileURLToPath(coreUrl);
check("core subpath resolves", corePath.includes(`${path.sep}autobyteus-ts${path.sep}dist${path.sep}memory${path.sep}llm-request-recovery-trace.js`), corePath);
const core = await import(coreUrl);
check("core built constant value", core.LLM_REQUEST_RECOVERY_TRACE_TYPE === "llm_request_recovery", String(core.LLM_REQUEST_RECOVERY_TRACE_TYPE));
const sys = await import(resolveFromServer("autobyteus-ts/memory/models/system-instruction-trace.js"));
const lim = await import(resolveFromServer("autobyteus-ts/memory/output-limit-recovery-trace.js"));
check("core built system-instruction constants", sys.SYSTEM_INSTRUCTION_TRACE_TYPE === "system_instruction" && sys.SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT === "SYSTEM_INSTRUCTIONS_SUPPLIED");
check("core built output-limit constant", lim.OUTPUT_LIMIT_RECOVERY_TRACE_TYPE === "output_limit_recovery");
const journalPath = path.join(cwd, "dist/agent-work-journal/rendering/non-tool-record-lines.js");
const { nonToolRecordLine } = await import(pathToFileURL(journalPath).href);
const rec = (traceType, extra = {}) => ({ scope: "turn", id: "x", ts: 1790056800, traceType, content: "SECRET-PROMPT-TEXT", turnId: "t", seq: 1, ...extra });
for (const t of ["system_instruction", "llm_request_recovery", "output_limit_recovery"]) {
  const r = nonToolRecordLine(rec(t), {});
  check(`built journal omits ${t}`, r.kind === "omitted" && r.reason === "runtime machinery (D5)", JSON.stringify(r));
}
const run = nonToolRecordLine({ scope: "run", id: "r", ts: 1790056800, traceType: "system_instruction", sourceEvent: "SYSTEM_INSTRUCTIONS_SUPPLIED", content: "SECRET-PROMPT-TEXT", turnId: null, seq: null }, {});
check("built journal omits a run-scope system_instruction", run.kind === "omitted", JSON.stringify(run));
const shown = nonToolRecordLine(rec("llm_request_recoveryX"), {});
check("control: an unknown type is shown, with its content", shown.kind === "message" && shown.text === "SECRET-PROMPT-TEXT", JSON.stringify(shown).slice(0, 100));
console.log(results.every(Boolean) ? "built probe result: PASS" : "built probe result: FAIL");
process.exit(results.every(Boolean) ? 0 : 1);
