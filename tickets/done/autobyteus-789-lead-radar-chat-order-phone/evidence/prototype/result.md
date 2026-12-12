# Design-phase prototype — autobyteus-789 chat contract (DESIGN.md rule 13)

- Date: 2026-12-12, load 8–9 at start (one heavy run).
- Node: a built isolated node (`dist/app.js` on a test-owned data root under `autobyteus-server-ts/tests/.tmp`, removed afterwards), on a temporary HOME.
- Application: the probe package's single agent (`buildConfigurationProbePackage({ agent: true })`) on the native runtime, with the app tool `search_with_key` added.
- Model: a scripted LM Studio stand-in. No key, no account. The founder's node and installed copy were not touched.
- Code: a minimal patch (`prototype-server.patch`) adding:
  - the projector's tool events;
  - a host `reopenRunBinding` (the observer's `attachBinding` on a TERMINATED binding);
  - the backend capability `agentExecution.reopen`.
  The test is `prototype-789-reopen.e2e.test.ts`. Both were removed from the tree after the run.
- Result: `Test Files 1 passed`, `Tests 1 passed` (`run-summary.txt`). Receipt: `receipt.json`.

| Flow | Observed | Contract decision |
| --- | --- | --- |
| P1 tool activity | `TURN_STARTED → TOOL_STARTED {invocationId, toolName:"search_with_key", arguments:{}} → TOOL_FINISHED {outcome:"FAILED", error:"…Application tool execution failed."} → TEXT_DELTA → TURN_COMPLETED` (the tool failed because no key was configured: the failure path shows) | Event fields as designed; the declared tool name arrives as-is on native |
| P2 end → reopen | `terminate` → TERMINATED; `reopen` → the same binding and run (`agentRunId` unchanged); the binding reads ATTACHED shortly after | **Changed by the prototype:** `reopen` resolved *before* the observer persisted ATTACHED (it returned TERMINATED). Production `reopen` resolves only after the ATTACHED transition is persisted (it awaits the observer's initial ATTACHED handling, without emitting RUN_STARTED) |
| P3 continue with context | After reopen, the model's request held the system prompt, "FIRST hello" and its reply, the tool call and its result, then "SECOND after reopen" | Reopen continues the same conversation with its memory (native runtime). Codex and Claude are checked in validation (AC-011) |
| P4 stored history | One run, turns `turn_0001..turn_0003`: USER_MESSAGE (content, `occurred_at`), TOOL_EXECUTION_STARTED/FAILED (`invocation_id`, `tool_name`, `arguments`, `error`), text SEGMENT_*, TURN_* | The conversation entries (USER_MESSAGE, AGENT_TEXT, TOOL_CALL with turn and time) can be mapped from stored history |
| P5 refusals | Input to an ended binding without reopening: "The application agent target is not available."; reopening an unknown binding: TARGET_NOT_AVAILABLE | As designed |
| Old watch after an end | The backend's earlier subscription closed with `BINDING_ENDED`; a new subscription after reopen received the new turn | Lead Radar watches again after reopening, before sending (DS-L2 order) |
