# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/requirements-doc.md
- Investigation Notes Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/investigation-notes.md
- Solution Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/solution-revision-record.md
- Design Spec Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/design-spec.md
- Supplemental Task Artifacts Reviewed As Context: `solution-handoff.md`, `follow-ups.md`; `evidence/` SD-04 (compared), SD-05, SD-06, the IMP logs in excerpt
- Relevant Solution Revision IDs: SR-001 to SR-005
- Design Review Report Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/design-review-report.md
- Architecture Review Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/architecture-review-revision-record.md
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/implementation-handoff.md
- Implementation Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/implementation-revision-record.md
- Relevant Implementation Revision IDs: IR-001 to IR-003
- Code Review Revision Record: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/code-review-revision-record.md
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Full Re-Audit`
- Review Scope Evidence: SR-005 goes beyond the files of CR-001 and CR-002 (12 source files)
- Trigger: Implementation Engineer, IR-003
- Prior Review Round Reviewed: 1 (CRR-001)
- Latest Authoritative Round: 2
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `No`; required by the user's standing rule
- Classification evidence or correction required: none

## Review Scope

- Changed implementation and behavior reviewed: base `751733192f` to head `37d94e3f29`: 23 source files, 12 test files and helpers. New since CRR-001:
  - `151dfdc0e4`: its added and removed lines equal `evidence/SD-04-sr005.diff`.
  - `2f7d10465c` (+9/-15): test files only, beyond the design, read in full.
- Files / areas reviewed: both diffs in full, and all 23 touched source files for code that never runs, each against its callers.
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
| UC-002 | Confirmed | The four readers moved unchanged. `resolveClaudeResultRemainder` and each function SR-005 rewrites answer as before, read line by line. Interrupt still hands over the cancelled inputs; the session closes through `release()`, which ends the input and closes the query. `turnStarted` still says `input` or `provider`. The status event never had an extra payload. | — |
| UC-003 | Confirmed | Model list, usage and sign-in check load the SDK by the same name. The `DEBUG_CLAUDE_AGENT_SDK` log stays; nobody set the removed `debugFile` option. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-002 | `User` | User | Run an agent on Claude | A message to the agent | `Normal` | SDK frame → streaming session → `ClaudeSession.projectTurnFrame` → content blocks, coordinator, projector → converter | Text, tools, errors as before | requirements UC-002 | `Supported Normal Scenario` | `Use` |
| S-02 | UC-003 | `System` | Node | List models, check the sign-in | Catalog or sign-in request | `Normal` | client → control query → normalizer | As before | requirements UC-003 | `Supported Normal Scenario` | `Use` |
| S-03 | UC-001, REQ-001 | `Contract` | — | One owner per moved piece; no dead code in the touched source files | — | `Normal` | — | — | REQ-001; Scope Guardrail, In Scope; Principles 10 and 17; DESIGN.md rule 11 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

C-01 to C-09 are round 1: C-01 to C-04 are fixed, the rulings on C-05 to C-09 hold. New in round 2:

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-10 | Code that works on input no caller gives, or whose result never counts | S-03 | N/A (structure) | Eight places, each traced to all its callers or writers | CR-003 | `Promote` | `This ticket` | CR-003 |
| C-11 | `event.method.trim()`, the lead IR-003 left to me | S-03 | N/A (structure) | Every event's `method` is a `ClaudeSessionEventName` constant | converter `:189,199` | `Promote` | `This ticket` | CR-003, 7. The same kind as the trim E9 item 15 removed |
| C-12 | The projector's "generic stream" reading: `extractGenericStreamDelta` and all that follows from it, up to the second half of `resolveClaudeResultRemainder` | S-01 | No installed CLI is known to send such a frame | The SDK's types give text deltas only on `stream_event`, which the session keeps from the projector. In the real-CLI runs 29 frames reached this code, none with text | `claude-text-segment-projector.ts:54-66,131-134`; `claude-session.ts:393-398` | `Promote` | `Follow-up` | It reads what an external CLI sends, and the user chooses the CLI's version, so the installed types do not prove that nothing reaches it. Removing it may change behavior, which this ticket excludes. FU-006 |
| C-13 | Options of `ClaudeSdkStreamingSessionOptions`, `env` of `withClaudeControlQuery`, and the event converter's reading of a tool call without `metadata`, that only tests need | S-03 | N/A (structure) | Production always gives them | `claude-session-query-options.ts`; `claude-sdk-client.ts:173,196` | `Promote` | `Follow-up` | The kind the guardrail puts outside; added to FU-005 |
| C-14 | Checks that refuse a value their own caller has already excluded, for example `isClaudeTurnTerminalChunk` in `resolveClaudeTurnTerminalError` | S-03 | N/A (structure) | The parameter's type allows the value | my reading | `Reject` | — | A function may check its own input; such a check does no work of its own |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | Use-case table above | None |
| Matches approved behavior-defining supplemental artifacts | 1 | `Pass` | The three source commits equal SD-01, SR-004 and SD-04 | None |
| Data contract followed | 2 | `N/A` | No stored or exchanged shape changes | None |
| Persisted-data transition decision followed | 2 | `N/A` | `Not Affected` | None |
| Reusable owned structures | 2 | `Pass` | The permission type comes from the SDK, its owner | None |
| Shared-structure tightness | 2 | `Pass` | `claude-runtime-shared.ts` keeps only what belongs to a run | None |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-003: same owners, same order | None |
| Off-spine concern clarity | 3 | `Pass` | The readers serve both spines from the client's folder | None |
| Task design health assessment present and preserved | 4 | `Pass` | Design and handoff sections | None |
| Ownership boundaries: no second owner | 4 | `Pass` | No decision, fact, timer or publication changes its owner. The copies of CR-002 are gone | None |
| Existing capability reuse | 4 | `Pass` | No new helper; the readers moved | None |
| Repeated coordination ownership | 4 | `Pass` | None | None |
| No unjustified duplication | 4 | `Pass` | CR-002 fixed: no inline copy of a reader is left in the 23 files | None |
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
| No stale or compatibility-only tests | 11 | `Pass` | The coordinator's tests feed frames as a session does; `2f7d10465c` removes only what no test uses | None |
| Test plan: tests outside the picked groups | 11 | `Pass` | `None` (`claude-runtime`, `work-journal`, `secrets`) | None |
| Test plan: folder and name of added, moved or renamed tests | 11 | `Pass` | `tests/unit/runtime-management/claude/client/claude-sdk-values.test.ts`: folder and name right | None |
| Test plan: catalog entries and check | 11 | `Pass` | IMP-17: 3842 test files in 83 groups, OK | None |
| Test plan: Group Evaluation | 11 | `Pass` | The three groups with changed tests are answered "Still one feature"; the changes bear it out | None |
| API/E2E readiness | 11 | `Pass` | Evidence complete; gaps named under Residual Risks | None |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines. No file is over 500, and none changes by more than 220 lines. The largest:

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `claude-session.ts` | 485 | 478 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-session-tool-use-coordinator.ts` | 491 | 453 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-session-event-converter.ts` | 468 | 449 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-turn-tracker.ts` | 366 | 364 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-background-task-registry.ts` | 348 | 348 | `Pass` | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | No re-export, no alias |
| No legacy old-behavior retention in changed scope | `Pass` | None |
| Dead code removed in the touched files and modules (Core Principle 17) | `Fail` | CR-003. E9's 16 items are gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

The eight places of CR-003, all `DeadCode`. Evidence, reason and action are in the finding.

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
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | None |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 10 | None |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 8 | CR-003 |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

- Overall: 9.8/10

## Findings

CR-001 and CR-002 are resolved, checked in the code. One finding is new. It is no bug: a Claude run behaves as before.

### CR-003 — Eight pieces in the touched files never do anything (`Medium`, category 10)

- **Protects:** REQ-001 ("No dead code … stays in the touched source files"); Principle 17. Candidates C-10 and C-11.
- **Problem:** a reader must account for cases that cannot happen. All eight were there in round 1 and I missed them: no scan shows them, and this time I read every touched file against its callers. B = `autobyteus-server-ts/src/agent-execution/backends/claude`.

| # | Where | What | Why it never does anything |
| --- | --- | --- | --- |
| 1 | `B/session/claude-text-segment-projector.ts:110-118` | `processChunk` handles a text chunk and a value that is no object | Its one caller, `claude-session.ts:472`, passes a frame that is an object by type and by `asObject` in the turn tracker |
| 2 | same file, `:212,219-230` | The option `aggregate` with its two cases, and the check for an empty delta | Only whole messages set `aggregate`, and their text part is closed in the same step that writes it. So a part that is still open never has text yet. Left over from the partial stream that `38ea75e93a` removed. Every delta passed in has text |
| 3 | `B/session/claude-background-task-registry.ts:59,168,172` | `nonEmpty` around `asString` | `asString` never returns an empty text |
| 4 | `B/session/claude-turn-tracker.ts:54` | `stream_event` in the list of content frames | `claude-session.ts:393-398` returns before the tracker sees such a frame. Only the tracker's own test uses the entry |
| 5 | `B/session/claude-session-tool-use-coordinator.ts:126` | The second `?? "Tool execution denied by user."` | `resolveToolApprovalDecision` always gives a refusal its reason (`:246`) |
| 6 | `B/events/claude-session-event-converter.ts:449-452` | `interrupted`, `reason`, `failed` and `error` of a segment's end | No Claude event that ends a segment has these fields: the coordinator puts error and reason in `metadata`, the projector sends only text |
| 7 | same file, `:189,199` | `event.method.trim()` | Every `method` is a constant without spaces |
| 8 | `autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.ts:313,318` and `:24,265` | `stderr` and `canUseTool` in `buildQueryOptions`; the parameter `functionName` | Its one caller replaces both values (`:229,236`). All three calls of `resolveFunction` pass `"query"`, the only value the type allows |

- **Required action:** remove them, as in the trial.

### Trial

`evidence/CRR-002-trial.diff` covers all eight: 6 source files and 1 test file, +21/-63. I applied it, checked it and took it back; nothing of it is committed as code.

- Server typecheck at baseline: production 0, tests 711 in 242 files.
- The 110 test files of IMP-04: 88 pass, 21 skip by their gates, 1 failed only because my run had no `pnpm` on its path; with it, that file passes.
- Conversation order: 85 of 85.
- The three real-CLI suites with a scripted model and no network, on a build of the trial: 12 of 12.
- Old against new, with SD-06's comparison: same answers. I left out text chunks (1) and the four fields of item 6, which no producer gives. Without that, the comparison reports item 6, as it should. A fault put into the projector is caught. Refusals with and without a reason also answer as before.

## Follow-ups

- Follow-ups this review added: FU-006; more names in FU-005

## Classification

`Design Impact`. AC-002 allows only the removals E9 lists, so E9, the file list and AC-002's evidence need these eight first. No new file is touched. Task size and risk stay Small / Low.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- I ran the comparison with SD-04, caller searches, my scan for conditions that never hold, and the trial above. The other results are the implementer's (IMP-01 to IMP-20).
- Nobody ran the live Claude suites that need a key or a signed-in CLI. Two of them have a changed close step that only the typecheck and reading cover.
- Nobody ran macOS or Windows.
- `origin/personal` is at `6db0e7a26c`, document files only, not merged (implementer's check).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.8/10; category 10 is 8 (CR-003)
- Failure Origin: `N/A`
- Recommended Recipient: `/solution_designer`
- Notes: the committed change is accepted as it is, including the test cleanup `2f7d10465c`; CR-003 adds to it.
