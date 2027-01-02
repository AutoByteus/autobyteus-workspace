# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/requirements-doc.md
- Investigation Notes Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/investigation-notes.md
- Solution Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/solution-revision-record.md
- Design Spec Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/design-spec.md
- Supplemental Task Artifacts Reviewed As Context: `solution-handoff.md`, `follow-ups.md`; `evidence/` SD-01 (compared), the IMP logs in excerpt
- Relevant Solution Revision IDs: SR-001 to SR-004
- Design Review Report Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/design-review-report.md
- Architecture Review Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/architecture-review-revision-record.md
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/implementation-handoff.md
- Implementation Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/implementation-revision-record.md
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/code-review-revision-record.md
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: Implementation Engineer, IR-002; independent review by the user's standing rule
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `No`; required by the user's standing rule
- Classification evidence or correction required: none. The two findings add one source file and keep the change small.

## Review Scope

- Changed implementation and behavior reviewed: base `751733192f` to head `689fb576c2`: 21 source files, 11 test files and helpers.
  - `4e67588732`: its added and removed lines equal `evidence/SD-01-trial.diff`.
  - `fe6fc0f230` (+3/-6, the tool-use coordinator): SR-004.
- Files / areas reviewed: both diffs in full; the touched source files read around and beyond the changes; the callers in `claude-session.ts`, `claude-session-manager.ts` and `claude-session-query-options.ts`; `claude-sdk-session-opening.ts`.
- Explicit exclusions: the files under `evidence/` as code.

## Use Cases And Behavior Basis

- Approved requirements basis understood: `runtime-management` stops importing `agent-execution`; the touched files lose their dead code and their copies of the moved pieces; nothing the node does changes.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-002, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | No file of `runtime-management` names `agent-execution`. The client reads SDK values through `claude-sdk-values.ts`. | — |
| UC-002 | Confirmed | The four readers moved unchanged. `resolveClaudeResultRemainder` answers as the old function did for `result` in each of its cases, read line by line. Interrupt still hands over the cancelled inputs; the session closes through `release()`, which ends the input and closes the query. `turnStarted` still says `input` or `provider`. The status event never had an extra payload. | — |
| UC-003 | Confirmed | Model list, usage and sign-in check load the SDK by the same name. The `DEBUG_CLAUDE_AGENT_SDK` log stays; nobody set the removed `debugFile` option. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-002 | `User` | User | Run an agent on Claude | A message to the agent | `Normal` | SDK frame → streaming session → `ClaudeSession.projectTurnFrame` → content blocks, coordinator, projector → converter | Text, tools, errors as before | requirements UC-002 | `Supported Normal Scenario` | `Use` |
| S-02 | UC-003 | `System` | Node | List models, check the sign-in | Catalog or sign-in request | `Normal` | client → control query → normalizer | As before | requirements UC-003 | `Supported Normal Scenario` | `Use` |
| S-03 | UC-001, REQ-001 | `Contract` | — | One owner per moved piece; no dead code in the touched source files | — | `Normal` | — | — | REQ-001; Scope Guardrail, In Scope; Principles 10 and 17; DESIGN.md rule 11 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `processToolLifecycleChunk` does nothing in production | S-03 | N/A (structure) | Its one caller calls it only when the frame has no content blocks, and it only loops over content blocks | `claude-session.ts:473-481`; coordinator `:137-156` | `Promote` | `This ticket` | CR-001 |
| C-02 | The tool name of an observed call can be `null` by type; nothing ever stores `null` | S-03 | N/A (structure) | Five checks and a fallback that never apply | coordinator `:22,390-392,406,431,452,480` | `Promote` | `This ticket` | CR-001 |
| C-03 | Three optional inputs or defaults that no caller leaves out, tests included | S-03 | N/A (structure) | Defaults that never apply; one of them lost its only other caller in this change | coordinator `:55,238,242`; `claude-session-token-usage.ts:111` | `Promote` | `This ticket` | CR-001 |
| C-04 | Inline copies of `asObject` and `asArray` | S-03 | N/A (structure) | The same test written out again in files that import the reader | see CR-002 | `Promote` | `This ticket` | CR-002 |
| C-05 | `ClaudeSdkClient.setCachedModuleForTesting` is called by tests only | S-03 | N/A (structure) | A test entry in production code | `claude-sdk-client.ts:153`; five test files | `Promote` | `Follow-up` | The same kind as FU-002, which the guardrail puts outside this ticket, but not named there. FU-005 |
| C-06 | The results of `moveCommandToBackground` and `runInClaudeSdkSessionSpawnCriticalSection` are not read | S-03 | N/A (structure) | — | E9 | `Reject` | — | Recorded with a reason that holds: the SDK's own answer; a general queue that returns its operation's result |
| C-07 | Options and defaults that only tests rely on, and exports only their own file uses | S-03 | N/A (structure) | — | my scan; FU-002 | `Reject` | — | Out of scope by the guardrail. FU-002's list also lacks the optional `approval` of `handleToolPermissionCheck` and `queryKind`, `selectedBinding`, `billing` of `buildClaudeTokenUsageEvent`; added to FU-005 |
| C-08 | `if (!payload) return null` after `isClaudeTurnTerminalChunk(chunk)` in `claude-session-output-events.ts` | S-03 | N/A (structure) | Never true, but the compiler needs it to know the type | `resolveClaudeTurnTerminalError` | `Reject` | — | Type narrowing |
| C-09 | `PermissionMode` allows `dontAsk` and `auto` | S-01 | Nobody passes them | Both builders pass `DEFAULT_CLAUDE_PERMISSION_MODE` | `claude-session-bootstrapper.ts:116`, `agent-run-restore-context-factory.ts:43` | `Reject` | — | DEC-002 holds |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | Use-case table above | None |
| Matches approved behavior-defining supplemental artifacts | 1 | `Pass` | `4e67588732` equals SD-01; `fe6fc0f230` is SR-004 | None |
| Data contract followed | 2 | `N/A` | No stored or exchanged shape changes | None |
| Persisted-data transition decision followed | 2 | `N/A` | `Not Affected` | None |
| Reusable owned structures | 2 | `Pass` | The permission type comes from the SDK, its owner | None |
| Shared-structure tightness | 2 | `Pass` | `claude-runtime-shared.ts` keeps only what belongs to a run | None |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-003: same owners, same order | None |
| Off-spine concern clarity | 3 | `Pass` | The readers serve both spines from the client's folder | None |
| Task design health assessment present and preserved | 4 | `Pass` | Design and handoff sections | None |
| Ownership boundaries: no second owner | 4 | `Pass` | No decision, fact, timer or publication changes its owner. The copies are judged below | None |
| Existing capability reuse | 4 | `Pass` | No new helper; the readers moved | None |
| Repeated coordination ownership | 4 | `Pass` | None | None |
| No unjustified duplication | 4 | `Fail` | CR-002 | CR-002 |
| Empty indirection | 4 | `Pass` | Two forwarding loggers and a forwarding method are gone, none added | None |
| Authoritative Boundary Rule | 4 | `Pass` | No caller gained an internal | None |
| Dependency graph | 5 | `Pass` | IMP-06: 75/217/248 → 74/216/247, 0 new pairs, no finding; the pair is gone at depths 1, 2 and 3 | None |
| Visible dependencies | 5 | `Pass` | Only imports of pure functions added | None |
| Interface clarity | 6 | `Pass` | A streaming session has one way to be closed | None |
| Separation of concerns | 7 | `Pass` | The new file has one subject | None |
| File placement | 7 | `Pass` | `claude-sdk-values.ts` sits beside its `claude-sdk-*` neighbours | None |
| Flat-vs-over-split layout | 7 | `Pass` | One small file for two importing folders | None |
| Naming | 8 | `Pass` | `resolveClaudeResultRemainder` says what it returns | None |
| Patch-on-patch complexity | 9 | `Pass` | The old delta function is reduced, not wrapped | None |
| Test scenarios and assertions clear | 11 | `Pass` | Readers, remaining text and `release()` each have a direct case | None |
| Fixtures and helpers reusable | 11 | `Pass` | The shared fake follows the interface; its `requestClose` is its own record (AR-003) | None |
| No stale or compatibility-only tests | 11 | `Pass` | The case of the removed function is gone. Six calls in the coordinator's tests go with CR-001 | With CR-001 |
| Test plan: tests outside the picked groups | 11 | `Pass` | `None` (`claude-runtime`, `work-journal`, `secrets`) | None |
| Test plan: folder and name of added, moved or renamed tests | 11 | `Pass` | `tests/unit/runtime-management/claude/client/claude-sdk-values.test.ts`: folder and name right | None |
| Test plan: catalog entries and check | 11 | `Pass` | IMP-17: 3842 test files in 83 groups, OK | None |
| Test plan: Group Evaluation | 11 | `Pass` | The three groups with changed tests are answered "Still one feature"; the changes bear it out | None |
| API/E2E readiness | 11 | `Pass` | Evidence complete; gaps named under Residual Risks | None |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines. No file is over 500, and none changes by more than 220 lines. Four files gain one line each (an import split in two); `claude-sdk-values.ts` is new with 10. The largest:

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `claude-session-tool-use-coordinator.ts` | 491 | 480 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-session-event-converter.ts` | 468 | 460 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-turn-tracker.ts` | 366 | 364 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-background-task-registry.ts` | 348 | 348 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-sdk-client.ts` | 317 | 311 | `Pass` | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | No re-export, no alias |
| No legacy old-behavior retention in changed scope | `Pass` | None |
| Dead code removed in the touched files and modules (Core Principle 17) | `Fail` | CR-001. E9's ten pieces are gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

All in `autobyteus-server-ts/src/agent-execution/backends/claude/session/`.

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `processToolLifecycleChunk`, `claude-session-tool-use-coordinator.ts:137`, and its call, `claude-session.ts:480` | `DeadCode` | CR-001, 1 | It never does anything in a run | Remove both |
| `null` as tool name, `claude-session-tool-use-coordinator.ts:22,390,392,406,431,452,480` | `DeadCode` | CR-001, 2 | The checks never hold | Make the type `string`; drop the checks |
| Defaults at `claude-session-tool-use-coordinator.ts:55,238,242` and `claude-session-token-usage.ts:111` | `DeadCode` | CR-001, 3 | They never apply | Make the inputs required |

## Docs-Impact Verdict

- Docs impact: `No`
- Why: no doc names the moved or removed pieces.
- Files or areas likely affected: none

## Additional Material Premise Validation (When Required)

None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | None |
| 2 | `Data Contract And Data-Model Tightness` | 10 | None |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | None |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 8 | CR-002 |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 10 | None |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 8 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

- Overall: 9.6/10

## Findings

Neither finding is a bug: a Claude run behaves as before. The move itself is right. Both are about REQ-001, "No dead code stays in the touched source files" and "Each moved piece has one owner".

### CR-001 — Dead code is left in the tool-use coordinator and the token usage file (`Medium`, category 10)

- **Protects:** REQ-001; Principle 17. Candidates C-01 to C-03.
- **Problem:** a reader of these files must account for cases that cannot happen, and six tests check a way in that no run uses.
  1. `processToolLifecycleChunk` (`claude-session-tool-use-coordinator.ts:137`) never does anything in a run. `claude-session.ts:473-481` calls it only when `processOrderedClaudeContentBlocks` returned false, that is, when the frame is no object or has no content blocks. The method then reads the same frame and loops over the same, empty, list. Only the coordinator's own tests give it blocks.
  2. `ObservedClaudeToolInvocation.toolName` is `string | null` (`:22`), but nothing stores `null`. All three calls of `upsertObservedToolInvocation` pass a non-empty name (`:99` falls back to `"unknown_tool"`; the other two return first when there is none). So the four `!observed.toolName` checks (`:406,431,452,480`), the `observed.toolName &&` (`:390`) and the last `?? null` (`:392`) never apply.
  3. Three defaults no caller needs, tests included: `autoApproveReason?` with its `?? null` in `resolveToolApprovalDecision` (`:238,242`), whose only caller without it was `requestToolApprovalDecision`, which this change removes; `reason = null` of `approveTool` (`:55`); `seriesRestart = false` of `emitClaudeTokenUsageEvent` (`claude-session-token-usage.ts:111`).
- **Required action:** remove them. The coordinator's tests then feed frames through `processOrderedClaudeContentBlocks`, as a session does.

### CR-002 — Inline copies of `asObject` and `asArray` stay in files that import the readers (`Medium`, category 4)

- **Protects:** REQ-001 ("Each moved piece has one owner"); Scope Guardrail, In Scope: "in the touched files: … copies of the moved pieces"; Principle 10. Candidate C-04.
- **Problem:** the change makes `claude-sdk-values.ts` the one owner of how an SDK value is read, but seven places in four touched files still write the same test out. The design counts only the copy in `claude-sdk-executable-path.ts`. A change to a reader would miss these seven.
  - `asObject`: `claude-session-output-events.ts:22-25`; `claude-session-tool-use-coordinator.ts:101,176,179`
  - `asArray`: `claude-session-tool-use-coordinator.ts:144` (goes with CR-001, 1); `claude-session-content-block-processor.ts:19`; `claude-sdk-streaming-session.ts:110`
- **Required action:** call the readers.

### Trial of both

`evidence/CRR-001-trial.diff` is a proposal: 6 source and 2 test files, +35/-66. I applied it to the worktree, checked it and took it back; nothing of it is committed as code.

- Server typecheck at baseline: production 0, tests 711 in 242 files.
- 43 test files with 416 tests pass: the Claude backend and SDK client unit folders and three suites that drive a Claude session.

## Follow-ups

- Follow-ups this review added: FU-005

## Classification

`Design Impact`, for both findings. The code follows the reviewed design exactly; the design's lists are incomplete. AC-002 names the only differences allowed in the emitted JavaScript, and a difference outside it is the design's escalation trigger. E9, AC-001, AC-002 and the file list need the additions first, as with DI-01.

One more file is touched: `claude-session.ts`, one line. Principle 17 then covers that file too. My scans of it show:

- two getters nobody reads: `permissionMode` (`:178`, today FU-004) and `workingDirectory` (`:174`);
- a default that never applies: `reason = null` of its `approveTool` (`:258`).
- an option nobody passes, tests included: `listeners` (`:99`, declared in `claude-session-state-input.ts:28`).

They were not in a touched file when I reviewed, so they are no finding. They go with the same revision. The trial does not contain them.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- What I ran myself: the comparison with SD-01, caller searches, my scans for unread members, unread returns and conditions that cannot hold, the designer's three scans on the head, the file sizes, and the trial above. The other results are the implementer's (IMP-01 to IMP-18).
- Nobody ran the live Claude suites that need a key or a signed-in CLI. Two of them have a changed close step that only the typecheck and reading cover.
- Nobody ran macOS or Windows.
- `origin/personal` is at `6db0e7a26c`, document files only; a trial merge is clean.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.6/10; category 4 is 8 (CR-002), category 10 is 8 (CR-001)
- Failure Origin: `N/A`
- Recommended Recipient: `/solution_designer`
- Notes: the committed change is accepted as it is; the findings add to it.
