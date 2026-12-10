# API/E2E Execution Coverage Report

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation (`api-e2e-coverage-investigation.md`) is the plan; `api-e2e-revision-record.md` is the history across rounds. This file holds the latest complete result (round 2); round 1's result is in the revision record and in the Notes of the cases it proved.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/api-e2e-coverage-investigation.md` (Round 2 section at its end)
- API/E2E revision record and current revision ID: `.../api-e2e-revision-record.md`, `API-REV-002`
- Test progress log (when used): `.../api-e2e-test-progress.md`
- Round and trigger: round 2; implementation handoff IR-003 (SR-004, Solution Designer's DEC-004), HEAD `120e583136` (code commits `7919927519` parsers, `afc4f61649` one e2e assertion). SR-003's attempted change was withdrawn by the Solution Designer and is not in the code.
- Prior round reviewed: round 1 (`API-REV-001`: Pass for IR-001 against SR-002, 94.6%, sent to the Solution Designer because SR-003 revised the implementation)
- Base merged since the prior round: `No` (base `origin/personal` `0d5ff8db68`, not merged)
- Deviations from the investigation's plan, and why: (1) API-14 became partly durable: the two tools that cannot start anything (`send_message_to`, `run_in_computer`) have a durable e2e file; `create_computer` stays a probe because a passing call starts a container on a host with Docker Desktop (TESTING.md: computers only from test-owned hosts). (2) API-07 was rerun, not reused, because `BaseTool` (which it exercises) changed. (3) I added API-04b, my own whole `autobyteus-ts` run, because IMP-12 does not name its failing tests. (4) API-15 ran 92 files in one invocation rather than a hand-picked list; gated files skip and are counted.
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
| ENV-1 | `120e583136` (code `7919927519`, `afc4f61649`) plus my uncommitted test files (`project-task-boundaries.e2e.test.ts` case JTX-E2E-001, new `agent-tools-mcp-json-text-lists.e2e.test.ts`), committed with this report | Linux container (`/.dockerenv`), uid 0, 10 cores, load 2.4-3.7 | Node v22.23.5, pnpm 10.28.2 through a corepack shim; `dist/` rebuilt from the code with one clean `pnpm -C autobyteus-server-ts build` (`BUILD_EXIT=0`, bootstrap smoke passed). No `docker`, no Docker socket, no `sqlite3` | `env -i` with a resolved temporary `HOME`, `TMPDIR=/tmp`; test-owned data roots, ports, credentials; the model is a scripted endpoint; no gate variable set |
| ENV-2 | the three server parser files at `99b5d5457e` (round 1) put back temporarily, everything else at ENV-1 | same machine | vitest on the working tree | for the red runs; each time the files were restored and compared byte-for-byte (`cmp`), and `git status` showed only my test files |
| ENV-3 | `afc4f61649` as run by implementation (the same code as ENV-1: `git diff --name-only afc4f61649 HEAD` holds only `tickets/` files) | Linux container, uid 0, Node v22.23.5 | see the implementation handoff's Checks Run | for the reused cases |

## Cases

Case IDs of round 1 keep their meaning. A round 1 result that still stands is named in Notes.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001; REQ-001 | `BaseTool` coercion | `Reused`: IMP-12 (PRB-001 on the new code) | ENV-3 | Pass | IMP-12 (`IMP-12-sr004-autobyteus-ts.log`) | `Tests  2 passed (2)` (PRB-001) | round 1 reused IMP-01 (red on base, green on the fix); IMP-12 reran it on the moved helper |
| API-02 | UC-001..UC-003; AC-001..AC-004, AC-006; DEC-004 | unit: `BaseTool`, the helper, the wording, `ToolPhase`, the three parsers, the MCP adapters | `Reused`: IMP-12 (`autobyteus-ts` targeted), IMP-13 (server by-impact unit set and its red run) | ENV-3 | Pass | IMP-12, IMP-13 (`IMP-13-sr004-server-unit.log`) | `Tests  82 passed (82)`; `Test Files  168 passed \| 4 skipped (172)`, `exit 0`; red run with the parser sources stashed: `Tests  4 failed \| 124 passed (128)` | I read the changed tests: project-task parity (`"[]"` and list text accepted; `""`, `"not json"`, `"{}"`, `"[1]"` refused with today's wording; Date and non-plain unchanged), computer `argv`/`sharedFolders`/`autobyteus`, `send_message_to` through the MCP adapter |
| API-03 | all (cheap gates) | web typecheck + web guards | `Reused`: IMP-15 (web), IMP-06 (guards) | ENV-3 | Pass | IMP-15 (`IMP-15-sr004-typechecks.log`) | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | no web source changed; the server `src` at HEAD equals what IMP-15 compiled; the web typecheck reads a fixed list of web tests and the server files they import, not my two test files (read `tsconfig.cross-package-tests.json`) |
| API-04 | UC-003; REQ-003 | whole suites | `Reused`: IMP-13 (server unit, by impact), IMP-08 (server integration), IMP-07 (rest of the server unit suite); my own run API-04b | ENV-3, ENV-1 | Pass (with base-red tests FU-002..FU-006) | IMP-13, IMP-08, IMP-07, `evidence/API-04b-r2-autobyteus-ts-whole-suite.log` | API-04b: ` × rejects an existing inaccessible absolute cwd …` (2), ` × repairs non-executable node-pty spawn-helper …`, `Tests  3 failed \| 2599 passed \| 118 skipped (2720)` | I searched the server tests: no integration test imports a changed module or its consumers, and every unit/architecture test that does sits in a folder IMP-13 ran, so IMP-08 and the other part of IMP-07 stand at `99b5d5457e`; the 3 failures are FU-002 and FU-003 (root user; `node-pty` on Linux), in terminal files this ticket does not touch |
| API-04b | UC-003 | whole `autobyteus-ts` suite | `cd autobyteus-ts && env -i PATH=/tmp/api88b-bin:$PATH HOME=<temp> TMPDIR=/tmp node_modules/.bin/vitest run --no-watch` | ENV-1 | Pass (3 base-red) | `evidence/API-04b-r2-autobyteus-ts-whole-suite.log` | `Tests  3 failed \| 2599 passed \| 118 skipped (2720)`, the three named failures above | IMP-12's log does not name its failures, so I ran the suite myself |
| API-05 | UC-002, UC-003 | application tools through a real application host (gated `RUN_NATIVE_APP_TOOL_SEARCH_E2E=1`) | `Reused`: IMP-14 (reran IMP-10 on `afc4f61649`) | ENV-3 | Pass | IMP-14 (`IMP-14-sr004-e2e.log`) | `## native-application-tool-search (RUN_NATIVE_APP_TOOL_SEARCH_E2E=1)` then `Tests  4 passed (4)` | `ApplicationAgentTool` is untouched (FU-012); the gated file skips in API-15 |
| API-06 | UC-001, UC-002, UC-003; FU-007 (covered by SR-004); AC-001..AC-004 | every tool registered for the native runtime, on the rebuilt dist | the vitest probe `probes/api-e2e/api-06-real-tool-sweep.test.ts` copied into `autobyteus-server-ts/tests/unit/api88-probe/` for the run: `env -i PATH=/tmp/api88b-bin:$PATH HOME=<temp> TMPDIR=/tmp TEST_API88_SWEEP_RECEIPT=<file> pnpm -C autobyteus-server-ts exec vitest run tests/unit/api88-probe --no-watch`; appendix: `node` on the built dist for `update_project` / `update_task` | ENV-1 | Pass | `evidence/API-06-r2-real-tool-sweep.log`, `evidence/API-06-r2-real-tool-sweep-receipt.json` (round 1: `API-06-real-tool-sweep.log`) | `API88_SWEEP tools=33 swept=30 accepted=16 plainRefusals=305 ownRefusals=156 textKept=52 … problems=0`; `API88_JSONTEXT create_task.context_files (array) ownPrepare=true: accepted`; `API88_JSONTEXT run_in_computer.argv (array) ownPrepare=true: accepted`; appendix `update_project workspaces "" (still refused)  : Error: {"error":{"code":"PROJECT_TOOL_ARGUMENT_INVALID","message":"workspaces must be an array."}}` | round 1 read `accepted=10` (7 tools); round 2 reads `accepted=16`: the 6 list/object parameters of `create_project`, `create_task` and the computer tools that the generator could reach now accept JSON text, and the appendix shows `update_project` / `update_task` accept it too (`ACCEPTED`), while `""`, `"not json"`, `"a.md"` and a JSON object for a list stay refused with each tool's own wording; the 156 own refusals and 305 plain refusals keep their wording; 52 string parameters keep JSON-looking text |
| API-07 | UC-001, UC-002, UC-003; AC-002, AC-003 | `GenericMcpTool` against a real MCP server over stdio | probe `probes/api-e2e/api-07-*.ts` copied into `autobyteus-ts/tests/` for the run: `env -i PATH=/tmp/api88b-bin:$PATH HOME=<temp> TMPDIR=/tmp API88_MCP_RECEIPT=<file> node_modules/.bin/vitest run tests/integration/tools/mcp/api88-probe-array-object.test.ts --reporter=verbose --no-watch` | ENV-1 | Pass | `evidence/API-07-r2-mcp-real-server.log` (round 1, including red on the base source: `API-07-mcp-real-server.log`) | `Tests  5 passed (5)` | rerun because `BaseTool` now calls the moved helper; the control (FU-008) still crashes for undescribed item properties, as on the base |
| API-08 | UC-002, UC-003; AC-003 | built server: refusal as the model reads it, stream event, trace, real array | the AJT e2e file (round 1 `evidence/API-08-ajt-built-server.log`); round 2: in API-15 and IMP-14 | ENV-1, ENV-3 | Pass | `evidence/API-08-ajt-built-server.log`, `evidence/API-08-ajt-built-server-receipt.json` (round 1); API-15 | API-15 lists `✓ tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts (4 tests)`; IMP-14 `Tests  4 passed (4)` | `BaseTool` changed, so the file reran twice in round 2 (implementation, and in my by-impact run) |
| API-09 | all; AC-005, AC-003, AC-004 | whole server E2E suite | round 1: `cd <repo root> && env -i PATH=… HOME=<temp> TMPDIR=/tmp pnpm test:e2e` on `99b5d5457e`; round 2: the by-impact rerun API-15 | ENV-1 | Pass for every file that reaches the change; 3 files red for machine causes (round 1, FU-009..FU-011 = autobyteus-16) | `evidence/API-09-whole-e2e-suite.log`, `evidence/API-09-whole-e2e-suite.full.log.gz`, `evidence/API-09-failure-causes.log` (round 1) | round 1: `Test Files  3 failed \| 147 passed \| 195 skipped (345)`; the three files are `node-access-model`, `remove-built-in-project-task-manager-startup`, `node-vocabulary-stored-names-startup` | the whole suite runs once per ticket (TESTING.md); the round 2 change does not alter how the E2E layer runs, so I reran the files it reaches (API-15), not the whole suite; the three red files do not reach the changed code and fail for causes in this machine (found, reproduced) |
| API-10 | UC-002, UC-003; REQ-002; DEC-004 | static search of every layer's tests (gated included) and non-test readers | the `grep -rIn` commands in the log headers | ENV-1 | Pass | `evidence/API-10-stale-assertion-search.log` (round 1), `evidence/API-10-r2-stale-assertion-search.log` | round 2: `Result: no assertion of the removed refusal remains; no stale test.` | every hit read: the cases that pass `""`, `"not json"`, `"{}"`, `"[1]"`, a bare path, or array text for an object field expect a refusal and still get it; the cases that expect acceptance are the new ones |
| API-11 | AC-006; UC-004 | the built description of `reference_files` | `node --input-type=module -e` importing the dist contract | ENV-1 | Pass | `evidence/API-11-built-reference-files-description.log` (round 1) | `contains a Python-style quoted list: false` | the contract file is unchanged in round 2 (`git diff --name-only 99b5d5457e HEAD`), so the round 1 result stands |
| API-12 | all (cheap gate) | server typecheck after round 1's test change | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `evidence/API-12-server-typecheck.log` | `production errors: 0; test-file errors: 871 … (baseline 871 …)` | superseded by API-16 |
| API-13 | UC-001, UC-003; DEC-004; AC-001 on both surfaces | `create_task` / `update_task` natively and over the selected MCP session (real HTTP, in-process Studio) | new case JTX-E2E-001 in `project-task-boundaries.e2e.test.ts`: `env -i PATH=/tmp/api88b-bin:$PATH HOME=<temp> TMPDIR=/tmp pnpm -C autobyteus-server-ts exec vitest run tests/e2e/projects/project-task-boundaries.e2e.test.ts --no-watch` (whole file twice; the case by name with `-t JTX-E2E-001 --reporter=verbose`, with and without the three parser changes) | ENV-1, ENV-2 | Pass | `evidence/API-13-jtx-e2e-project-task-boundaries.log` | whole file `Tests  19 passed (19)`; by name `Tests  1 passed \| 18 skipped (19)`; with the round-1 parsers: `→ {"error":{"code":"PROJECT_TOOL_ARGUMENT_INVALID","message":"context_files must be an array of absolute file paths."}}: expected true not to be true`, `Tests  1 failed \| 18 skipped (19)` | `context_files` and `depends_on` written as JSON text are accepted over MCP and natively and give the same acknowledgement and stored Task as the real lists; a files-only patch appends; other text (`notes.md`, `""`, a JSON object, a cut-off array, an entry that is blank, `[7]`) is refused alike on both surfaces with today's wording and writes nothing. **First run failed on my own expectation**: the patch acknowledgement names the Task's existing relations (`project-task-tool-manifest.ts:47`) and I had omitted `dependsOn`, copying CTX-E2E-001 whose Task had none: a test error, product correct, expectation fixed |
| API-14 | UC-001, UC-004; DEC-004; RS-7 | the Agent Tools MCP surface of Codex / Claude / Grok / DeepSeek-harness runs: a real HTTP MCP session; `send_message_to` `reference_files`, `run_in_computer` `argv`, `create_computer` `sharedFolders` + `autobyteus` | durable: new `agent-tools-mcp-json-text-lists.e2e.test.ts` (AMJ-E2E-001, 002), `… vitest run tests/e2e/agent-collaboration/agent-tools-mcp-json-text-lists.e2e.test.ts --reporter=verbose --no-watch`; probe: `probes/api-e2e/api-14-mcp-surface-text-lists.e2e.test.ts` for `create_computer` | ENV-1, ENV-2 | Pass | `evidence/API-14d-mcp-surface-durable.log`, `evidence/API-14-mcp-surface-text-lists.log`, `evidence/API-14-mcp-surface-receipt.json` | durable `Tests  2 passed (2)`; red with the round-1 parsers: `→ expected '{"accepted":false,"code":"INVALID_REF…' to be '{"accepted":false,"code":"COLLABORATI…'` and `→ expected '{"error":{"code":"COMPUTER_ARGUMENT_I…' to be '{"error":{"code":"COMPUTER_NOT_FOUND"…'`, `Tests  2 failed (2)`; probe receipt `create_computer text isError=true {"error":{"code":"COMPUTER_PLATFORM_NOT_SUPPORTED",…}}` equal to the real call's | the text gets exactly the answer the real list gets, and that answer is the tool's domain answer (`COLLABORATION_CONTEXT_REQUIRED`, `COMPUTER_NOT_FOUND`, the platform check), so the argument stage was passed; text that is not JSON of a list is refused at the argument stage with the argument's own code. I first built the `create_computer` probe with empty `agentPackages`, saw both calls stop at the content check, and rebuilt it with valid values so the comparison reaches the platform check. Nothing was created: the host has no Docker and the platform check refuses |
| API-15 | all; AC-005, AC-003, AC-004; UC-001..UC-004 | the E2E files that reach the changed code | `cd autobyteus-server-ts && env -i PATH=/tmp/api88b-bin:$PATH HOME=<temp> TMPDIR=/tmp pnpm exec vitest run <92 files> --no-watch` (every `tests/e2e` file that names the project-task, computer or `send_message_to` tools, their modules, or the Agent Tools MCP surface; no gate variable) | ENV-1 | Pass | `evidence/API-15-by-impact-e2e.log`, `evidence/API-15-by-impact-e2e.full.log.gz` | `Test Files  19 passed \| 73 skipped (92)`, `Tests  103 passed \| 412 skipped (515)`, `IMPACT_EXIT=0` | the 19 that ran include the AJT file (4 tests), `project-task-boundaries` (19), `project-task-search`, `project-task-search-model-unavailable`, `project-mutation-node-locality`, `message-sender-built-server`, `task-delegation-api-surface`, `run-projection-toolcalls-graphql`; the 73 skipped are gated suites (live providers, CLIs, Docker, desktop): a skip is not a pass (see Not Tested). The run was before I added `agent-tools-mcp-json-text-lists.e2e.test.ts`, which I ran by itself (API-14) |
| API-16 | all (cheap gate) | server typecheck after the round 2 test edits and the new file | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `evidence/API-16-r2-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`, `[typecheck] PASS` | `tests/architecture/e2e-node-credential-paths.test.ts` and `tracked-imports.test.ts` also pass with the new file (6 tests, in `API-14d-mcp-surface-durable.log`) |

### Not Tested (round 2)

| Behavior / Boundary | Reason | Consequence |
| --- | --- | --- |
| The gated E2E suites that drive the project-task tools through live runtimes (`project-task-comments-live`, `project-task-parts-live`, `project-task-context-files-delegation`, `ad-hoc-task-delegation`, `get-project-task-worker-scope`, `mixed-task-delegation*`, `mcp-runtime-tool-matrix`) and the live computer suites | they need real provider keys, runtime CLIs or Docker (gates; no credit spent, no key used) | they pass real arrays through live models; the change only affects strings, and the parser they reach is proven directly over the real MCP session and natively (API-13, API-14); low |
| A real Codex / Claude / Grok / DeepSeek run calling these tools | live runtimes; the MCP session the runtimes use is exercised over HTTP (API-13, API-14), not through their CLIs | low; what a live model chooses to write stays unobserved (as in round 1) |
| `create_computer` past its platform check | needs macOS with Docker Desktop and would start a container | its parser is covered by unit tests and by the probe up to the platform check |
| `autobyteus.agentPackages` written as text inside an `autobyteus` object | not in the design (the implementer's note); the computer parser refuses it as before | outside SR-004; reported, not a gap |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-02, API-06 (r2: also the project-task and computer tools), API-13, API-14, API-15 (AJT 001/002) | Proven | — |
| AC-002 | Yes | API-02, API-06, API-07 (r2: a real MCP server received the list of objects and the object from JSON text) | Proven | — |
| AC-003 | Yes | API-02, API-06 (305 plain refusals), API-07, API-08, API-15 (AJT 003: as the model reads it, on the stream, in the trace) | Proven | — |
| AC-004 | Yes | API-02, API-04, API-04b, API-06 (52 string parameters keep text), API-10, API-13 (`""` and non-JSON refused, nothing written), API-14, API-15 (AJT 004: a real array delivers) | Proven | — |
| AC-005 | Yes | API-15 (AJT-E2E-001 local, AJT-E2E-002 peer node, each directly and through `call_tool`; red on the base source per IMP-09) | Proven | — |
| AC-006 | No | API-02 (unit), API-11 (built artifact, round 1; file unchanged) | Proven | — |
| DEC-004 (SR-004 extension: the tools whose own parser runs first; FU-007) | Yes (an approved decision of the current design) | API-02, API-06, API-13 (project-task, both surfaces), API-14 (`send_message_to`, `run_in_computer`, `create_computer` on the MCP surface) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

No broader validation ran this round (decision below: `Not Required`), so the post-repository scores are repeated as the final scores. The last repository-resident step was the targeted one the confidence gap named: the durable MCP-surface file (API-14), added after reading the first probe's receipt.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 96% | 96% | every AC and DEC-004 proven by two or more independent cases (API-01, 02, 06, 07, 13, 14, 15) | none against an approved criterion | — |
| Changed-boundary execution directness | 97% | 97% | the real parsers through the native tool and a real HTTP MCP session (API-13, API-14), `BaseTool` for every registered tool on the built dist (API-06), a real MCP server (API-07), the built server's tool call path (API-15) | none material | — |
| Cross-boundary integration realism and mock gap | 94% | 94% | built nodes and an in-process server with a real MCP HTTP session; real delivery to a peer node (AJT) | the runtimes' own CLIs are not driven; `create_computer` stops at its platform check; a delivery over the MCP surface stops at the domain answer (`COLLABORATION_CONTEXT_REQUIRED`) because the session has no collaboration context | a live Codex or Claude run (credentials, credit; it only shows what a model writes) |
| Environment, configuration, identity, and fixture fidelity | 93% | 93% | `env -i`, test-owned roots and credentials, one clean build of the tested commit (API-15, API-16) | a root-user container: 3 round-1 E2E files red for machine causes, 73 gated files skipped in the by-impact run | the same suites on a non-root, non-container host with Docker |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | `""` refused so it never unlinks every workspace; `"[]"` unlinks as `[]` does; non-JSON and wrong-type text refused alike on both surfaces with nothing written (API-13, API-14); each new test red without the parser change (API-13, API-14) | team and Org member runs not driven (same runtime path); a live model's reaction to the refusal | a member-run refusal case |
| User-surface, browser, and desktop-shell confidence | 93% | 93% | the stream event and the persisted trace carry the plain message (round 1 API-08; AJT reran green in round 2) | the tool card is not rendered (no web source changed) | a look at a refused call's card |
| Durable regression coverage quality and relevance | 96% | 96% | rewritten parity tests, new unit tests, JTX-E2E-001 and AMJ-E2E-001/002 (each shown red without the change), the built-server AJT file | `create_computer` on the MCP surface is a probe and a unit test only | — |

- Overall post-repository confidence: 94.9% ((96 + 97 + 94 + 93 + 95 + 93 + 96) / 7 = 664 / 7)
- Overall final confidence: 94.9% (the same: no broader validation ran)
- Calculation method: simple average of the seven category scores
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94.9%, 0.1 point short). The gaps are a live runtime or model run, a non-root non-container host, and the tool card. Each would show something about the model or the host, not about the parsers; none can be closed by a check available here that would change a verdict. The shortfall hides no failing or unproven criterion.
- Confidence-limiting residual risks: the scripted model and the MCP session instead of the runtimes' CLIs; the root-container host and the gated skips; the three machine-red E2E files (FU-009..FU-011, autobyteus-16); `workspaces: "[]"` now unlinks all links on both surfaces, as `[]` does (designed, DEC-004; `""` still refused); FU-008 (pre-existing MCP schema-builder crash that JSON text now reaches); FU-012 and FU-001 (application tools and the other MCP adapters, left out by design).

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`
- Execution mode: `None`
- Confidence gap or residual risk it addresses, and the expected gain: the remaining gaps (live model or runtime, a non-root host, the card) would not change a verdict about the parsers; round 2 already added the targeted surface the gap named, a real HTTP MCP session for the tools whose parsers are shared with it (API-14).
- Browser validation needed, and why or why not: `No`: no web source changed.
- If `Not Required`: the cases that already exercise the real changed boundary: API-13 and API-14 (the real parsers over a real MCP session and natively), API-15 (the built server and in-process server, 19 files), API-06 (every registered tool), API-07 (a real MCP server).
- If `Blocked`: `N/A`

## Desktop Application Validation (When Applicable)

`N/A — not applicable`.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: none required; API-13 reads the stored Tasks after accepted and refused calls (`dependsOnTaskIds`, `contextFiles`; refused calls write nothing)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: `N/A`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the JSON-text rule has one owner; `BaseTool`'s private copy was removed; SR-003's `protected coerceArgumentTypes` is not in the code)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/projects/project-task-boundaries.e2e.test.ts` (new case JTX-E2E-001; the implementation's rewrite of E-006 stands) | Added | API-13 | N/A |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/agent-tools-mcp-json-text-lists.e2e.test.ts` (AMJ-E2E-001, AMJ-E2E-002) | Added | API-14 | N/A |
| (round 1) `autobyteus-server-ts/tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts` (AJT-E2E-003 gains stream and trace assertions; AJT-E2E-004 added) | Updated, Added | API-08, API-15 | N/A |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (`Not Required — direct low-risk route`)
- Diff or repository evidence supplied for removed paths: `N/A` (nothing removed)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The model (LM Studio endpoint, in the AJT file) | a test-owned HTTP endpoint that streams the scripted call and records every request | no provider credit; deterministic | the model's own choice to write text for a list is replayed from the recorded shape |
| The runtimes' CLIs (Codex, Claude, Grok, DeepSeek harness) | the Agent Tools MCP session they use, called over HTTP with `tools/call` | live CLIs need credentials and spend credit | the session and parsers are real; the CLI's own argument writing is not exercised |
| The recipient agent and the computer (API-14) | none exist, on purpose: the call's domain answer shows the argument stage was passed | nothing may be delivered or started | delivery and container creation are proven elsewhere (AJT-E2E-001/002; the computer suites are gated) |
| Everything else in API-06, API-07, API-13, API-15 | real: parsers, `BaseTool`, MCP server process, in-process and built servers, GraphQL, files | — | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe files copied into `autobyteus-server-ts/tests/{unit,e2e}/api88-probe/` and `autobyteus-ts/tests/{fixtures,integration/tools/mcp}/api88-*` for the runs | Yes | removed after each run; sources kept at `probes/api-e2e/` and committed | done (`git status` shows no file under those paths) |
| The three server parser files put back to `99b5d5457e` for the red runs | Yes | restored from HEAD each time and compared byte-for-byte (`cmp`) | done; `git status` shows only my test files |
| `/tmp/api88b/` (logs, copies), `/tmp/api88b-bin/` (the pnpm shim), `mktemp -d` HOME folders | Yes | removed after the evidence was copied into the ticket | done at the end of the round |
| An early build of mine raced a second one and left `dist` incomplete (the bootstrap smoke could not find `dist/config/app-config-provider.js`) | Yes | I confirmed no build was running, then ran one clean build (`BUILD_EXIT=0`) and tested only that | done; recorded here because the first attempt's log shows a failure |
| Nodes, MCP server, scripted endpoint, in-process servers of the runs | Yes | closed by each file's `afterAll`; none of mine remains | done |
| The implementer's `/tmp/ab88-*` files, the user's server on port 8000 and its data | No | left alone | — |

## Preliminary Classification (On `Fail`)

`N/A`: the result is `Pass`.

## Latest Authoritative Result

- Result: `Pass` (round 2: IR-003 against SR-004)
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`
- Next recipient from `get_handoff_rules`: `/delivery_engineer` (validation passes on the direct route, `Small` / `Low`, no test-code review required, the package is ready for delivery)
- Notes: (1) FU-007 is covered by SR-004: API-06 round 2 reads `accepted=16` (round 1: 10), API-13 and API-14 prove the project-task, computer and `send_message_to` tools on both surfaces. (2) Follow-ups left in `follow-ups.md`: FU-008 (pre-existing MCP schema-builder crash, not urgent), FU-012 and FU-001 (application tools and the other MCP adapters), FU-009..FU-011 (urgent, filed under autobyteus-16), FU-002..FU-006 (implementation's, base-red). (3) The model reads `Error: ` before the plain message (the prompt renderers label every failed result); the Solution Designer judged it (commit `f0faf140d8`). (4) `workspaces: "[]"` unlinks all links on both surfaces, as `[]` does; `""` is still refused. (5) A real model or runtime, a non-root host and the tool card were not exercised; see Not Tested.
