# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/requirements-doc.md
- Investigation Notes Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/investigation-notes.md
- Solution Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/solution-revision-record.md
- Design Spec Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/design-spec.md
- Supplemental Task Artifacts Reviewed As Context: `solution-handoff.md`, `follow-ups.md`; `evidence/` SD-07 and SD-10 (compared), SD-09, the IMP logs in excerpt
- Relevant Solution Revision IDs: SR-001 to SR-007
- Design Review Report Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/design-review-report.md
- Architecture Review Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/architecture-review-revision-record.md
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/implementation-handoff.md
- Implementation Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/implementation-revision-record.md
- Relevant Implementation Revision IDs: IR-001 to IR-004
- Code Review Revision Record: /home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/code-review-revision-record.md
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Full Re-Audit`
- Review Scope Evidence: SR-006 and SR-007 go beyond the files of CR-003, two of them newly touched
- Trigger: Implementation Engineer, IR-004
- Prior Review Round Reviewed: 2 (CRR-002)
- Latest Authoritative Round: 3
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `No`; required by the user's standing rule
- Classification evidence or correction required: none

## Review Scope

- Changed implementation and behavior reviewed: base `751733192f` to head `c43ab8854a` (last code commit `5a1997c52e`): 25 source files, 15 test files and helpers. New since CRR-002:
  - `b202275d80`: equals `evidence/SD-07-sr006.diff`.
  - `5a1997c52e`: equals `evidence/SD-10-mcp-marker.diff` and the three test defaults of SR-007.
- Files / areas reviewed: both diffs in full; all 25 touched source files for code that never runs, by reading and by the four checks under CR-004.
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
| UC-002 | Confirmed | The four readers moved unchanged. `resolveClaudeResultRemainder` and each function SR-005 to SR-007 rewrite answer as before, read line by line. Interrupt still hands over the cancelled inputs; the session closes through `release()`, which ends the input and closes the query. `turnStarted` still says `input` or `provider`. The status event never had an extra payload. | — |
| UC-003 | Confirmed | Model list, usage and sign-in check load the SDK by the same name. The `DEBUG_CLAUDE_AGENT_SDK` log stays; nobody set the removed `debugFile` option. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-002 | `User` | User | Run an agent on Claude | A message to the agent | `Normal` | SDK frame → streaming session → `ClaudeSession.projectTurnFrame` → content blocks, coordinator, projector → converter | Text, tools, errors as before | requirements UC-002 | `Supported Normal Scenario` | `Use` |
| S-02 | UC-003 | `System` | Node | List models, check the sign-in | Catalog or sign-in request | `Normal` | client → control query → normalizer | As before | requirements UC-003 | `Supported Normal Scenario` | `Use` |
| S-03 | UC-001, REQ-001 | `Contract` | — | One owner per moved piece; no dead code in the touched source files | — | `Normal` | — | — | REQ-001; Scope Guardrail, In Scope; Principles 10 and 17; DESIGN.md rule 11 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

C-01 to C-14 are rounds 1 and 2: what they led to is fixed (CR-001 to CR-003) or in follow-ups.md, and their rulings hold. New in round 3:

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-15 | A branch and a condition that never apply | S-03 | N/A (structure) | Each traced to its one caller | CR-004 | `Promote` | `This ticket` | CR-004 |
| C-16 | DEC-007: what does not count as dead | S-03 | N/A (structure) | — | requirements-doc.md, DEC-007 | `Reject` | — | Accepted, all four kinds. It agrees with my rulings C-12 to C-14 and is the measure for CR-004 |
| C-17 | DEC-008: unread members of `McpEffectiveResultSource` stay in two touched files | S-03 | N/A (structure) | Three other backends write these members | `mcp-tool-source.ts`, `mcp-effective-tool-result-projector.ts`; FU-008 | `Reject` | `Follow-up` | Accepted. Principle 17 names no such exception, but the members are parts of a contract with the Codex, Grok and DeepSeek backends, which the requirements put out of scope. Removing them is that contract's change |
| C-18 | `null` as `workingDirectory` of `ClaudeSdkStreamingSessionOptions`, a blank name in `allowedTools`, and two optional dependencies | S-03 | N/A (structure) | Production never passes them; only a test does | CR-004, checks 2 and 3 | `Promote` | `Follow-up` | The kind of FU-002 and FU-005; added to FU-005 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | Use-case table above | None |
| Matches approved behavior-defining supplemental artifacts | 1 | `Pass` | The source commits equal the designer's diffs | None |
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
| No unjustified duplication | 4 | `Pass` | CR-002 fixed: no inline copy of a reader is left in the touched files | None |
| Empty indirection | 4 | `Pass` | Two forwarding loggers and a forwarding method are gone, none added | None |
| Authoritative Boundary Rule | 4 | `Pass` | No caller gained an internal | None |
| Dependency graph | 5 | `Pass` | IMP-06 on `5a1997c52e`: 74/216/247, 0 new pairs, no finding; the pair is gone at depths 1, 2 and 3 | None |
| Visible dependencies | 5 | `Pass` | Only imports of pure functions added | None |
| Interface clarity | 6 | `Pass` | A streaming session has one way to be closed | None |
| Separation of concerns | 7 | `Pass` | The new file has one subject | None |
| File placement | 7 | `Pass` | `claude-sdk-values.ts` sits beside its `claude-sdk-*` neighbours | None |
| Flat-vs-over-split layout | 7 | `Pass` | One small file for two importing folders | None |
| Naming | 8 | `Pass` | `resolveClaudeResultRemainder` says what it returns | None |
| Patch-on-patch complexity | 9 | `Pass` | The old delta function is reduced, not wrapped | None |
| Test scenarios and assertions clear | 11 | `Pass` | Readers, remaining text and `release()` each have a direct case | None |
| Fixtures and helpers reusable | 11 | `Pass` | The shared fake follows the interface; its `requestClose` is its own record (AR-003) | None |
| No stale or compatibility-only tests | 11 | `Pass` | The MCP marker's test went with the marker; `2f7d10465c` and SR-007 remove only what no test uses | None |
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
| `claude-session-tool-use-coordinator.ts` | 491 | 449 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-session-event-converter.ts` | 468 | 432 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-turn-tracker.ts` | 366 | 363 | `Pass` | Pass | Pass | Pass | — | None |
| `claude-background-task-registry.ts` | 348 | 347 | `Pass` | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | No re-export, no alias |
| No legacy old-behavior retention in changed scope | `Pass` | None |
| Dead code removed in the touched files and modules (Core Principle 17) | `Fail` | CR-004. E9's 30 items are gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

The two places of CR-004, both `DeadCode`. Evidence, reason and action are in the finding.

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
| 10 | `Cleanup Completeness` | 8 | CR-004 |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

- Overall: 9.8/10

## Findings

CR-001 to CR-003 are resolved, checked in the code. One small finding is new. It is no bug: a Claude run behaves as before.

### CR-004 — Two pieces in the touched files never apply (`Medium`, category 10)

- **Protects:** REQ-001 ("No dead code … stays in the touched source files"); Principle 17, by DEC-007's own measure. Candidate C-15.
- **Problem:** both were there in rounds 1 and 2, and I missed them. B = `autobyteus-server-ts/src/agent-execution/backends/claude`.

| # | Where | What | Why it never applies |
| --- | --- | --- | --- |
| 1 | `B/events/claude-session-event-converter.ts:152-154`, and `"ERROR"` in the return type, `:141` | `deriveClaudeAgentRunStatusHint` answers `"ERROR"` for the event `ERROR` | Its one caller, `createEvent` (`:443-444`), asks only when the event type is not `ERROR`. The event `ERROR` is always built with that type (`:376-380`), and its status comes from `:448-451`. It misleads: it says every error ends the run, while the code that decides says only some do |
| 2 | `B/session/claude-session-output-events.ts:88` | The condition on `failure.details` for a not-signed-in failure | The one place that builds such a failure (`:67`) always gives `details`, and it is never empty |

- **Required action:** remove both, as in the trial: `evidence/CRR-003-trial.diff`, 2 source files, +2/-5, no test changes.

**Trial:** applied on the head, checked, taken back. Server source typecheck clean. The Claude, SDK client and Agent Tools MCP unit tests and every integration test that names Claude: 63 files and 586 tests pass, 6 files skip by their gates.

**Why I expect the list to be complete now.** Reading alone missed these, so I measured all 25 files in four ways and judged every lead by DEC-007:

1. Each branch outcome recorded while the server test files of IMP-04 and all Claude unit and integration suites ran. What no test reached, I read against its callers. This found both pieces.
2. Each of the 47 optional inputs and defaults made required: does `src` still compile? With 25 of them it does. They are in FU-002 or FU-005, describe the SDK's own objects, or are `ClaudeSessionEvent.params` (FU-007).
3. The same for each of the 123 declared `null` and `undefined`. Eight are never used; they belong to FU-005 or fall under DEC-008.
4. My scan for conditions that never hold, and `tsc --noUnusedLocals --noUnusedParameters`: nothing.

## Follow-ups

- Follow-ups this review added: more names in FU-005 (C-18)

## Classification

`Design Impact`. AC-002 allows only the removals E9 lists, so E9 needs these two first. No new file is touched. Task size and risk stay Small / Low.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- I ran the comparisons with SD-07 and SD-10 and the checks named under CR-004. The other results are the implementer's (IMP-01 to IMP-20), some of them from `b202275d80`, before the MCP marker went.
- Nobody ran the live Claude suites that need a key or a signed-in CLI. Two of them have a changed close step that only the typecheck and reading cover.
- Nobody ran macOS or Windows.
- `origin/personal` is at `6db0e7a26c`, document files only, not merged (implementer's check).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.8/10; category 10 is 8 (CR-004)
- Failure Origin: `N/A`
- Recommended Recipient: `/solution_designer`
- Notes: the committed change is accepted as it is, with DEC-007 and DEC-008; CR-004 adds to it.
