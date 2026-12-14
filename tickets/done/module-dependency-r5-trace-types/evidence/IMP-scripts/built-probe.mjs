// Built-path probe (rule 12): the built server resolves core's new subpath and the journal's three hidden types are omitted.
import { createRequire } from "node:module";
import { LLM_REQUEST_RECOVERY_TRACE_TYPE } from "autobyteus-ts/memory/llm-request-recovery-trace.js";
import { SYSTEM_INSTRUCTION_TRACE_TYPE } from "autobyteus-ts/memory/models/system-instruction-trace.js";
import { OUTPUT_LIMIT_RECOVERY_TRACE_TYPE } from "autobyteus-ts/memory/output-limit-recovery-trace.js";
import { nonToolRecordLine } from "./dist/agent-work-journal/rendering/non-tool-record-lines.js";
let failed = 0;
const check = (label, ok, detail) => { console.log(`${ok ? "PASS" : "FAIL"}: ${label}${detail ? ` -- ${detail}` : ""}`); if (!ok) failed += 1; };
check("core constant values", LLM_REQUEST_RECOVERY_TRACE_TYPE === "llm_request_recovery" && SYSTEM_INSTRUCTION_TRACE_TYPE === "system_instruction" && OUTPUT_LIMIT_RECOVERY_TRACE_TYPE === "output_limit_recovery",
  [LLM_REQUEST_RECOVERY_TRACE_TYPE, SYSTEM_INSTRUCTION_TRACE_TYPE, OUTPUT_LIMIT_RECOVERY_TRACE_TYPE].join(", "));
for (const traceType of ["system_instruction", "llm_request_recovery", "output_limit_recovery"]) {
  const line = nonToolRecordLine({ scope: "turn", id: "rt_1", traceType, content: "secret prompt text", turnId: "turn_1", seq: 1, ts: 1 }, {});
  check(`built journal omits ${traceType}`, line.kind === "omitted", JSON.stringify(line));
}
const shown = nonToolRecordLine({ scope: "turn", id: "rt_2", traceType: "future_record_type", content: "kept", turnId: "turn_1", seq: 2, ts: 2 }, {});
check("built journal still shows an unnamed type", shown.kind === "message", JSON.stringify(shown));
const dts = createRequire(import.meta.url).resolve("autobyteus-ts/memory/llm-request-recovery-trace.js");
check("subpath resolves into core's built dist", dts.includes("/autobyteus-ts/dist/memory/llm-request-recovery-trace.js"), dts.replace(process.cwd(), "<server>"));
process.exit(failed ? 1 : 0);
