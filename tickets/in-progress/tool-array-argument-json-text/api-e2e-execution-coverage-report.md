# API/E2E Execution Coverage Report

The run record and the result. The coverage investigation (`api-e2e-coverage-investigation.md`) is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `.../api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `.../api-e2e-test-progress.md`
- Round and trigger: round 1; implementation handoff IR-001 (direct route, `Small` / `Low`), commit `2c0bf5b821` (code `99b5d5457e`)
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No` (no prior round; base `origin/personal` `0d5ff8db68`, not merged)
- Change upstream during the round: the Solution Designer revised the design to SR-003 (commit `e9807f8f14`, 10:00Z; it folds FU-007's project-task, computer and memory tools into scope, application tools to FU-012), and uncommitted edits for it appeared in the worktree at 10:01:37Z (`base-tool.ts`: `coerceArgumentTypes` protected; the three tool files). I did not make them and did not stage or commit them; every run of this round was on the code of commit `99b5d5457e` (my last run, API-12, finished before the edits).
- Deviations from the investigation's plan, and why: two cases added (API-11 the built description, API-12 the server typecheck after my e2e-file change); API-07 stayed a temporary probe (decision recorded in the investigation); the whole E2E suite's failed files were diagnosed by cause, not rerun on the base (TESTING.md Rule 9).
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/evidence/` (committed on the ticket branch with this report; the commit is in the handoff message)

(`.../` is `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/`.)

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `2c0bf5b821` (code `99b5d5457e`) plus the uncommitted update of `send-message-json-text-reference-files-built-server.e2e.test.ts` (committed with this report) | Linux container (`/.dockerenv`), uid 0, 10 cores, load 2.3-3.0 | Node v22.23.5, pnpm 10.28.2 through a corepack shim; `dist/` of `autobyteus-ts` and the server rebuilt this round from the code (`pnpm -C autobyteus-server-ts build`: 0 TS errors, bootstrap smoke passed) | `env -i` with a resolved temporary `HOME`, `TMPDIR=/tmp`; test-owned data roots, ports and credentials; the model is a scripted LM Studio endpoint; no provider key |
| ENV-2 | `autobyteus-ts` source of base `0d5ff8db68` (`git archive` into a temporary tree with this worktree's `node_modules` linked) | same machine | vitest on that tree | the same probe and fixture as API-07, to show red on the base |
| ENV-3 | `99b5d5457e` as run by implementation | Linux container, uid 0, Node v22.23.5 | see the implementation handoff's Checks Run | for the reused cases (API-01..API-05); `git diff --name-only 99b5d5457e HEAD` lists only `tickets/` files |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001; REQ-001 | `BaseTool` coercion | `Reused`: IMP-01 | ENV-3 | Pass | IMP-01 (`IMP-01-prb-001-base.log`, `IMP-01-prb-001-fixed.log`) | per the IMP-01 row: base `Tests  1 failed \| 1 passed (2)`, fix `Tests  2 passed (2)` | PRB-001 red on the base with the designer's exact error, green on the fix; no file it exercises changed since |
| API-02 | UC-001..UC-003; AC-001..AC-004, AC-006 | unit: `BaseTool`, wording, `ToolPhase`, `send_message_to` schema | `Reused`: IMP-02 | ENV-3 | Pass | IMP-02 (`IMP-02-unit-tests.log`) | per the IMP-02 row: `Tests  183 passed (183)`, `Tests  35 passed (35)` | I read the tests: exact message per refusal kind (list as text, `{}` for a list, `[1]` for an object, missing, enum, integer, pattern, several problems), tool not run, log and diagnostic event keep the prefix |
| API-03 | all (cheap gates) | web typecheck + three web guards | `Reused`: IMP-06 | ENV-3 | Pass | IMP-06 | per the IMP-06 row: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | no web source changed; the file I changed after IMP-06 is not read by the web typecheck (searched). The server typecheck is API-12 |
| API-04 | UC-003; REQ-003 | whole `autobyteus-ts` suite, server unit suite, server integration suite | `Reused`: IMP-03, IMP-07, IMP-08 | ENV-3 | Pass (with base-red tests FU-002..FU-006) | IMP-03, IMP-07, IMP-08 | per their rows: `Tests  3 failed \| 2583 passed`; `Tests  6 failed \| 10212 passed`; `Test Files  101 passed` | every failure has a cause that is the machine (root user, container, `node-pty` on Linux, jsdom load, ETag tick) and is in a file this change does not touch; recorded as FU-002..FU-006 |
| API-05 | UC-002, UC-003 | native runtime, application tools through a real application host (gated `RUN_NATIVE_APP_TOOL_SEARCH_E2E=1`) | `Reused`: IMP-10 | ENV-3 | Pass | IMP-10 | per the IMP-10 row: `Tests  4 passed (4)` | the whole E2E run skips this gated file (`↓ … (4 tests \| 4 skipped)` in API-09); the gated run at the same code is the proof |
| API-06 | UC-001, UC-002, UC-003; AC-001..AC-004; RS-1 | every tool registered for the native runtime: `prepareExecution` with the shapes a model writes | the vitest probe `probes/api-e2e/api-06-real-tool-sweep.test.ts`, copied into `autobyteus-server-ts/tests/unit/api88-probe/` for the run: `env -i PATH=/tmp/api88-bin:$PATH HOME=<temp> TMPDIR=/tmp TEST_API88_SWEEP_RECEIPT=<receipt> pnpm -C autobyteus-server-ts exec vitest run tests/unit/api88-probe --no-watch`; appendix: `node` on the built dist for `update_project` / `update_task` | ENV-1 | Pass for the tools `BaseTool` validates; finding FU-007 for 12 tools | `evidence/API-06-real-tool-sweep.log`, `evidence/API-06-real-tool-sweep-receipt.json` | `API88_SWEEP tools=33 swept=30 accepted=10 plainRefusals=305 ownRefusals=156 textKept=52 longest=358 (submit_launch_choices.choices <- unparsable list text) problems=0`; `API88_JSONTEXT send_message_to.reference_files (array) ownPrepare=false: accepted`; `API88_JSONTEXT create_task.context_files (array) ownPrepare=true: refused by the tool's own check` | 10 list/object parameters of 7 tools take JSON text as the real value (send_message_to, publish_artifacts, submit_launch_choices, the four media tools); 305 refusals all in the specified frame, no `undefined`, `[object`, `NaN`, old wording; 52 string parameters keep `[1,2]`. 12 tools (project-task 8, computer 3, memory 1) run their own parser first: 156 refusals in their own JSON error text, 9 list/object parameters refuse JSON text (appendix: `update_task context_files as JSON text  : Error: {…}`, the real array `ACCEPTED`). Not swept: `delegate_task` (needs a run context), `update_project` and `update_task` in the sweep (their baseline needs a patch field; measured by the appendix instead) |
| API-07 | UC-001, UC-002, UC-003; AC-002, AC-003; RS-2 | `GenericMcpTool` against a real MCP server over stdio (list, list of objects, object) | probe `probes/api-e2e/api-07-mcp-array-object.test.ts` with fixture `api-07-array-object-mcp-server.mjs`, copied into `autobyteus-ts/tests/` for the run: `env -i PATH=/tmp/api88-bin:$PATH HOME=<temp> TMPDIR=/tmp API88_MCP_RECEIPT=<receipt> pnpm -C autobyteus-ts exec vitest run tests/integration/tools/mcp/api88-probe-array-object.test.ts --no-watch`; the same on the base source (ENV-2) | ENV-1, ENV-2 | Pass (fix); red on the base for (a) and (b) | `evidence/API-07-mcp-real-server.log` | fix: `Tests  5 passed (5)`; receipt `"acceptedText": { "list": { "kind": "array", …`; refusal `- items must be a list of objects with index, flag, for example [{"index": 1}]; you sent a string "oops". Send the list itself, not text.`; base: `Tests  2 failed \| 3 passed (5)` with `Expected type compatible with array` | the real server received the real list, list of objects and object from JSON text; wrong values are refused plainly and never reach it. Control: a list of objects whose item properties have no description crashes with `Error: ParameterDefinition 'index' must have a non-empty description` for a real array too, on the fix and on the base: FU-008 |
| API-08 | UC-002, UC-003; AC-003; RS-3, RS-4 | built server (two nodes, scripted model): the model's refusal, the stream `TOOL_EXECUTION_FAILED` event, the persisted trace; a real array | `env -i PATH=/tmp/api88-bin:$PATH HOME=<temp> TMPDIR=/tmp SEND_MESSAGE_JSON_TEXT_E2E_EVIDENCE_DIR=<dir> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts --no-watch` | ENV-1 | Pass | `evidence/API-08-ajt-built-server.log`, `evidence/API-08-ajt-built-server-receipt.json` | `Tests  4 passed (4)`; receipt `refused.directly.streamed`: `send_message_to was not run: its arguments do not fit.\n- reference_files must be a list of strings, for example ["text"]; you sent a string "notes-AJT-REFUSED-DIRECT-…". Send the list itself, not text.\nCall send_message_to again with corrected arguments.`; the model's copy of it begins `Error: ` (the prompt renderer's label) | the stream event carries the plain message with no `Error preparing tool` prefix, and the schema line only for the `call_tool` form; the persisted trace holds it; `reference_files` as a real array delivers its file in both forms (receipt `array`) |
| API-09 | all; AC-005, AC-003, AC-004; UC-001..UC-004 | whole server E2E suite | `cd <repo root> && env -i PATH=/tmp/api88-bin:$PATH HOME=<resolved temp> TMPDIR=/tmp pnpm test:e2e` | ENV-1 | Pass for every file that reaches the change; 3 files red for machine causes (FU-009..FU-011) | `evidence/API-09-whole-e2e-suite.log` (excerpt), `evidence/API-09-whole-e2e-suite.full.log.gz`, `evidence/API-09-failure-causes.log` | `Test Files  3 failed \| 147 passed \| 195 skipped (345)`, `Tests  4 failed \| 676 passed \| 936 skipped (1616)`; `✓ tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts (4 tests)`; `✓ tests/e2e/runtime/autobyteus-native-tool-search.e2e.test.ts (1 test)` | the failed files: `node-access-model` NAS-07/NAS-29 (a container admits every client network, `network-admission-facts.ts:6`), `remove-built-in-project-task-manager-startup` E-002/E-004 (`chmod 0o555` ignored by root), `node-vocabulary-stored-names-startup` (suite fails in setup: `spawnSync sqlite3 ENOENT`). Each cause reproduced on this machine; none reaches a changed file, so no base run (Rule 9). 195 files skipped are gated suites; the gated file that holds an assertion of the new wording is API-05 |
| API-10 | UC-002, UC-003; REQ-002 | static search of every layer's tests (gated included) and non-test readers of the old text | the `grep -rIn` commands in the log header | ENV-1 | Pass | `evidence/API-10-stale-assertion-search.log` | section 1: the only hits are the application tool's own text (`application-agent-tool.ts:98` and its tests), `validateConfig`'s string (`parameter-schema.ts:233` and its test), the new tests and `ToolPhase`'s log text; section 2: `ToolArgumentsError` is read only by `ToolPhase` and the application tool | no assertion of the removed wording remains; no code reads the text |
| API-11 | AC-006; UC-004 | the built artifact's description of `send_message_to`'s `reference_files` | `node --input-type=module -e` importing `autobyteus-server-ts/dist/agent-communication/services/send-message-to-tool-contract.js` | ENV-1 | Pass | `evidence/API-11-built-reference-files-description.log` | `example text: ["/Users/me/project/implementation-handoff.md", "/Users/me/project/test.log"]`, `contains a Python-style quoted list: false` | the example parses as JSON |
| API-12 | all (cheap gate) | server typecheck after API-08 changed a test file | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `evidence/API-12-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`, `[typecheck] PASS` | the baseline is unchanged |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-02, API-06 (`send_message_to.reference_files` accepted, the tool would receive the array), API-09 (AJT-E2E-001/002) | Proven | — |
| AC-002 | Yes | API-02 (object text, nested property, array items), API-06 (the media tools' `generation_config` object accepted), API-07 (a real MCP server received the list of objects and the object from JSON text) | Proven | — |
| AC-003 | Yes | API-02 (exact message per kind through `ToolPhase`), API-06 (305 refusals across real schemas), API-07 (worded from a real server's JSON Schema), API-08 and API-09 (as the model reads it, on the stream, in the trace; both call forms; nothing delivered) | Proven | — |
| AC-004 | Yes | API-02, API-04, API-06 (52 string parameters keep JSON-looking text), API-08 (AJT-E2E-004, a real array delivers), API-09 (whole suite) | Proven | — |
| AC-005 | Yes | API-09 (AJT-E2E-001 local recipient, AJT-E2E-002 peer node, each directly and through `call_tool`); red on the base per IMP-09 (`Tests  3 failed (3)`) | Proven | — |
| AC-006 | No | API-02 (unit), API-11 (built artifact) | Proven | — |

Outside the approved criteria, reported for the Solution Designer's decision (not a criterion; classified under Ambiguities in the investigation): tools that run their own parser before `BaseTool` still refuse JSON text and word refusals their own way (FU-007).

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | every AC proven by two or more independent cases (API-01, 02, 06, 07, 08, 09) | the 12 tools with their own parser (FU-007) are outside the approved Change Scope but inside a wide reading of the Scope Guardrail; reported, not scored as a failed criterion | the Solution Designer's scope decision |
| Changed-boundary execution directness | 97% | 97% | real `BaseTool` through every registered tool's `prepareExecution` (API-06), a real MCP server (API-07), the built server's tool call path (API-08, API-09) | none material | — |
| Cross-boundary integration realism and mock gap | 94% | 94% | built nodes paired as the app pairs them, real delivery to a peer, real MCP server, real HTTP streaming to a scripted LM Studio endpoint (API-08, API-09, API-07) | the model is scripted with the recorded shape; whether a live model writes text for a list is not exercised (the provider's tool-call parsing was investigated upstream as correct) | a live-model run, which only shows what a model chooses to write and spends credit |
| Environment, configuration, identity, and fixture fidelity | 93% | 93% | `env -i`, test-owned roots and credentials, dist rebuilt from the code (API-09, API-12) | the machine is a root-user container: 3 E2E files are red for machine causes and cannot show their own areas here (none reaches this change) | the same suite on a non-root, non-container host |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | refusals of every kind and for every real schema (API-02, API-06), refused call delivers nothing (API-09), the pre-existing MCP crash isolated and shown on the base (API-07 control) | team and Org member runs not driven (same runtime path by reading) | a member-run refusal case |
| User-surface, browser, and desktop-shell confidence | 93% | 93% | the stream `TOOL_EXECUTION_FAILED` event and the persisted trace carry the plain message (API-08) | the tool card is not rendered (no web source changed; the web shows the event's `error` text) | a browser look at a refused call's card |
| Durable regression coverage quality and relevance | 95% | 95% | unit tests per refusal kind and per coercion, built-server e2e for both call forms and both recipients, plus the stream/trace and real-array cases added this round | the real-MCP-server case stays a probe (logic covered by unit tests) | a durable real-MCP case if the Solution Designer widens scope |

- Overall post-repository confidence: 94.6%
- Overall final confidence: 94.6%
- Calculation method: simple average of the seven category scores ((95 + 97 + 94 + 93 + 95 + 93 + 95) / 7)
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94.6%). The gaps are listed above; none can be closed by an executable check available here that would change a verdict: a live model shows only what a model chooses to write, a non-container host is not available, and no web source changed. The 0.4-point shortfall does not hide a failing or unproven criterion.
- Confidence-limiting residual risks: FU-007 scope (12 tools, 9 list/object parameters, never observed to receive text in this node's 716 recorded calls); the scripted model; the machine-caused red E2E files; FU-008 (pre-existing MCP crash now reachable through JSON text).

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`
- Execution mode: `None`
- Confidence gap or residual risk it addresses, and the expected gain: the remaining gaps are a live model's behavior, a non-container host and the card's look; each would add little to a verdict about a `BaseTool` rule that the built server already exercises end to end.
- Browser validation needed, and why or why not: `No`: no web source changed; the event the card shows is read at the stream.
- If `Not Required`: the cases that already exercise the real changed boundary: API-08 and API-09 (AJT-E2E-001..004 on two built, paired nodes with the real tool call path, delivery and trace), API-06 (every registered tool), API-07 (a real MCP server).
- If `Blocked`: `N/A`

## Desktop Application Validation (When Applicable)

`N/A — not applicable`.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: none required; API-08 reads the node's trace of a new refused call, which holds the new text
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: `N/A`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none (earlier refusals in existing traces keep their old text, as any past tool result does)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the old refusal text was replaced, not kept; the unreachable `try/catch` and the two validation helpers were removed)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts` (AJT-E2E-003 gains the stream-event and trace assertions; new AJT-E2E-004 for a real array; header updated) | Updated, Added | API-08, API-09 | N/A |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (`Not Required — direct low-risk route`)
- Diff or repository evidence supplied for removed paths: `N/A` (nothing removed)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The model (LM Studio endpoint) | a test-owned HTTP endpoint that streams the scripted tool call and records every request | no provider credit, deterministic; the change is below the provider | the model's own choice to write text for a list is replayed from the recorded shape |
| The Agent Tools / application host (API-05) | reused gated run with a real application host | — | — |
| Everything else in API-07, API-08, API-09 | real: MCP server process, built `dist/app.js` nodes, pairing, GraphQL, WebSocket, files | — | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe files copied into `autobyteus-server-ts/tests/unit/api88-probe/` and `autobyteus-ts/tests/{fixtures,integration/tools/mcp}/api88-*` | Yes | removed from the test trees after the runs; the sources are kept at `probes/api-e2e/` and committed | done (`git status` shows no file under those paths) |
| Temporary tree of the base source `/tmp/api88/basetree` (with a symlink to this worktree's `node_modules`) | Yes | symlink removed, then the folder | done at the end of the round |
| Temporary `HOME` folders and logs under `/tmp` (`/tmp/api88*`, `mktemp -d` folders) | Yes | removed; evidence copied into the ticket first | done at the end of the round |
| The pnpm shim `/tmp/api88-bin` | Yes | removed | done at the end of the round |
| Nodes, MCP server, scripted endpoint of the runs | Yes | closed by each file's `afterAll`; no process of mine remains (checked) | done |
| `/tmp/ab88-*`, `/tmp/ab88-bin` | No (the implementation engineer's) | left alone | — |

## Preliminary Classification (On `Fail`)

`N/A`: the result is `Pass`.

## Latest Authoritative Result

- Result: `Pass` (IR-001 against SR-002; superseded as a delivery package by SR-003, see Next recipient)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`
- Next recipient from `get_handoff_rules`: `/solution_designer` (the rule for an upstream Design Impact: SR-003 revises the implementation this round validated, so the package is not ready for delivery; the delivery rule's condition "complete validated package is ready for delivery" does not hold). The round-1 verdict on IR-001 against SR-002 is `Pass`; a round 2 on the SR-003 implementation (IR-002) follows from the Implementation Engineer's handoff, with the rerun plan below.
- Notes: (1) Urgent follow-ups FU-009, FU-010, FU-011 (three E2E files red for machine causes) were sent to the Solution Designer when found. (2) For the Solution Designer's decision, FU-007: 12 of 33 tools run their own parser first, so the implementation's statement that every native tool's refusal is one plain message holds for tools `BaseTool` validates (including `send_message_to`, `publish_artifacts`, `submit_launch_choices`, the media tools, `read_file`, `write_file`, `edit_file`, `run_bash`, the search, discovery and runtime tools), not for the project-task, computer and memory tools or the application tools. (3) FU-008 is pre-existing. (4) The model reads `Error: ` before the plain message (the prompt renderers label every failed tool result); the stream event has none; I judge it a shared label, not an internal prefix, and did not fail on it: the Solution Designer can say otherwise. (5) The implementation handoff says the Agent Tools MCP surface is untouched; configured MCP tools served there reach `BaseTool.execute` and now accept JSON text and word refusals the same way (`configured-mcp-registry-tool-adapter.ts:44`); native server tools there are untouched (FU-001).

## Round 2 Rerun Plan (by impact, for the SR-003 implementation)

Read from `git diff --name-only 99b5d5457e <IR-002 commit>` when it exists. The edits observed (not validated) touch `autobyteus-ts/src/tools/base-tool.ts` (visibility only) and the three tool files (`project-task-native-tools.ts`, `computer-native-tools.ts`, `memory-native-tools.ts`). Expected plan:

| Case | Round 2 decision | Why |
| --- | --- | --- |
| API-01, API-02 (IMP-01, IMP-02) | Reused if the diff leaves `base-tool.ts` behavior and the files they exercise unchanged; rerun `base-tool.test.ts` anyway (the file changed) | visibility change only, but cheap |
| API-03 web typecheck + guards | Rerun: server source changed and the web typecheck compiles server source | TESTING.md "Both typechecks" |
| API-04 whole suites | Implementation reruns `autobyteus-ts` suite, server unit and integration (TESTING.md: server source changed); I reuse their records | rerun by impact |
| API-05 (IMP-10) | Reused: application tools are not touched (FU-012) | unchanged code |
| API-06 sweep | Rerun: expect the 9 list/object parameters of `create_project`, `update_project`, `create_task`, `update_task`, `create_computer`, `run_in_computer` to read `accepted`, `search_memory` numbers as text coerced, and the 156 own refusals to keep their wording; the probe source is `probes/api-e2e/api-06-real-tool-sweep.test.ts` | it is the direct proof of SR-003 |
| API-07 | Stands (no `GenericMcpTool` or MCP code changed) | unchanged |
| API-08 (AJT e2e file) | Rerun (`BaseTool` changed; one file, minutes) | shared boundary |
| API-09 whole E2E | Rerun only the E2E files that drive these three tool families (search `create_task`, `update_task`, `create_project`, `create_computer`, `run_in_computer`, `search_memory`, `project-task` under `tests/e2e/`); the rest stands: the change does not alter how the E2E layer runs | TESTING.md "Rerun by impact"; FU-009..FU-011 stay red for machine causes |
| API-10 | Rerun the search for assertions of the three families' text and of a list written as text for their parameters | a refusal now becomes an acceptance for those inputs |
| API-12 server typecheck | Rerun | server source changed |

