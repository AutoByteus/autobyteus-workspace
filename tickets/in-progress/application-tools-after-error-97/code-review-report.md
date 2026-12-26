# Code Review Report (autobyteus-97)

**Result: `Fail` · 9.7/10, category 1 at 7.** One finding, CR-001 (High, `Design Impact`): a team member whose program dies in the middle of a turn, or whose input fails before it was sent, is no longer reported to the application. The base code reported both. The code follows the design; the design's failure table is what misses these errors. Everything else in the change passes, and the reported fault itself is fixed.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Upstream documents (this folder): `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `design-review-report.md`, `architecture-review-revision-record.md`, `implementation-handoff.md`, `implementation-revision-record.md`, `follow-ups.md`; supplement `evidence/reproduction.test.ts.txt`
- Relevant revision IDs: `SR-001` to `SR-003`, `ARCH-REV-001`, `ARCH-REV-002`, `IR-001`; API/E2E and delivery `N/A`
- Code Review Revision Record: `code-review-revision-record.md`; current `CRR-001`
- Current Review Round: 1; Review Scope: `Full Review`; prior round: none; latest authoritative round: 1
- Trigger: implementation complete, HEAD `6c37645412` (code `afae71d2d9`), base `a7fef927d4`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`: confirmed. Source review required: `Yes`. No correction.

## Review Scope

- Reviewed: `git diff a7fef927d4..HEAD -- autobyteus-server-ts docs TEST-CATALOG.md`: eight source files, four documents (with the catalog), eleven test files, each traced into its callers and into every runtime's emitters of a run `ERROR`.
- Not reviewed: the untracked SDK `dist/` folders; autobyteus-98's branch.

## Use Cases And Behavior Basis

- Requirements and design basis understood and confirmed against the code. Behavior-basis status: `Confirmed`. No new use case and no remaining ambiguity in the requirements: REQ-004 already covers CR-001.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | A `diagnostic` member `ERROR` tells nothing (`team-run-lifecycle-observer.ts:43-46`); the gate reads `ATTACHED`. IMP-03, TAE-3 |
| UC-002 | Confirmed | Canonical observer unchanged. TAE-1 |
| UC-003 | Confirmed | Terminal `ERROR` or a native `TURN_FAILED` with status `error` → `WAITING`, `FAILED`; `running` → `ATTACHED`, `WORKING` (`observed-run-lifecycle.ts` `update`); `handleAttached` clears the error and sends nothing. TAE-4 |
| UC-004 | Confirmed | `worked` / `leftError`; `checkEnd` waits while `failed`; `followRun` gives the next `AgentRun`. TAE-2; program gone in the unit test |
| UC-005 | Confirmed | Gate admits `FAILED`; the other member's next `running` attaches. TAE-5 |
| UC-006 | Confirmed as a use case; **broken for two of its failures** | CR-001 |
| UC-007 | Confirmed | `LIVE_STATUSES`; application, binding, producer and live-member checks unchanged. Five statuses in the unit test |
| UC-008 | Confirmed | Gate admits a stored `FAILED`; no migration |

## Supported Product Scenario And Reachability Gate

| ID | Related | Kind | Initiator And Event | Forward Path | Expected | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-001 | UC-006, REQ-004 | System | The Antigravity program of a team member ends by itself in the middle of a turn (a crash, killed for memory) | `AgyAgentRunBackend.handleClose` → `ERROR` `AGY_PROCESS_ERROR` with neither scope nor effect (`agy-agent-run-backend.ts:378-384`), then `TURN_INTERRUPTED` → member event with `errorEffect: null` → team reporter | `FAILED` with its text, one `RUN_FAILED` | The product has its own code and text for it; probe | Supported Normal Scenario | Use |
| SC-002 | UC-006, REQ-004 | System | A member's message fails before it was sent: its runtime session cannot be opened again (Codex or Grok after its tools changed, Antigravity after a Stop) | `ConfiguredAgentExecutionHandle.postMessage` → `createUnsentInputFailureObserver` → `ERROR` "without error evidence" on the team's stream → team reporter | The same | `docs/modules/agent_execution.md:805-809`; `unsent-input-failure-observer.ts` | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Scenario / Contract | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The team reporter takes an `ERROR` that names no effect for a mended one | SC-001, SC-002 | A program that dies or cannot open again happens by itself; one coincidence each | The application is told nothing; the binding stays `ATTACHED` | Probe on base and branch | `Promote` | This ticket | CR-001 |
| C-2 | A late `ATTACHED` could overwrite an ending binding | REQ-005 | — | Every end detaches the observer first and waits for the event in work (`application-orchestration-host-service.ts` `endBinding`, `endAsIdle`); no code writes `TERMINATING` | Read | `Reject` | — | None |
| C-3 | A paused compaction of a native team member: the base told `FAILED` from its passing `ERROR` (`llm-phase.ts:267-269`), the branch tells nothing, a single agent is still told | REQ-002, REQ-004 | A summary fails and the turn waits for the user | The turn has not ended, so REQ-002 reads as "no failure"; the design's overlap table names the paused compaction but says nothing changes | Read, not run | `Reject` as a finding | — | The design should say it on purpose while it is open for CR-001 |
| C-4 | With another member at work, `FAILED` lasts until the run's next status event | UC-005 | — | Accepted by the design; `RUN_FAILED` is journalled | TAE-5 | `Reject` | — | None |
| C-5 | `REMEMBERED_TURNS` moved outside the design's file list | Core Principle 11 | — | It sits beside the event it limits; the team reporter gets no edge to an event processor | Imports | `Reject`: the reason holds | — | None |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | `Fail` | CR-001; all other paths traced above |
| Behavior-defining supplements | 1 | `N/A` | None |
| Data contract | 2 | `Pass` | No shape changes; `ATTACHED` gets one more occasion, documented at its type |
| Persisted-data decision | 2 | `Pass` | Directly usable; no version branch |
| Reusable structures; tightness | 2 | `Pass` | One lifecycle class for both reporters; `MemberFailures` holds two facts, both read |
| Spines preserved | 3 | `Pass` | DS-001 to DS-003 as designed; the binding queue still orders the phases |
| Off-spine concerns | 3 | `Pass` | Key texts through `applicationErrorText` |
| Design health assessment preserved | 4 | `Pass` | Shared rule and move done as decided |
| Ownership; reuse; coordination; duplication | 4 | `Pass` | "Works / failed / works again" only in `ObservedRunLifecycle`; no other builder of the event |
| Empty indirection | 4 | `Pass` | `ObservedRunLifecycle` holds state and rules |
| Authoritative Boundary Rule | 4 | `Pass` | `TeamRunService` gives the reporter the root and its lifecycle subscription |
| Dependency graph | 5 | `Pass` | `check:module-cycles --ticket`, run in this review: 0 new folder pairs. The new file joins the existing file cycle of the server (437 to 438) because it was moved out of a member of it; its edge back to the root is type-only. Disposition accepted. Imports match the design's rules |
| Visible dependencies | 5 | `Pass` | All passed in |
| Interface clarity | 6 | `Pass` | `agentStatus` / `agentFailed` take the agent's run ID; the run ID is fixed at construction |
| Separation of concerns; placement; layout | 7 | `Pass` | `team-run-service.ts` got smaller |
| Naming | 8 | `Pass` | — |
| Patch-on-patch | 9 | `Pass` | — |
| Test scenarios and assertions | 11 | `Pass` | Real transformer, adapter, Codex thread and converter; the base control fails as it should (IMP-08). One line asserts the design row behind CR-001 and changes with it (`team-run-lifecycle-observer.test.ts:31,36`) |
| Fixtures and helpers; stale tests | 11 | `Pass` | One shared helper; the test that asserted the fault is rewritten |
| Test plan: tests outside the picked groups | 11 | `Pass` | None |
| Test placement and names | 11 | `Pass` | `app-runtime`, `agent-runs`, `teams`; the shared rule's unit test sits with its only consumer |
| Catalog | 11 | `Pass` | One folder line; `check:test-catalog` run in this review: OK |
| API/E2E readiness | 11 | `Pass` | After CR-001 |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` delta | SoC, Placement | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `agent-execution/domain/turn-failure-payload.ts` | 51 | 53 | `Pass` | `Pass` | `Pass` | None |
| `…/lifecycle-status/agent-turn-failures.ts` | 122 | 120 | `Pass` | `Pass` | `Pass` | None |
| `agent-execution/services/agent-run-lifecycle-observer.ts` | 78 | 83 | `Pass` | `Pass` | `Pass` | None |
| `agent-team-execution/services/team-run-lifecycle-observer.ts` | 0 | 89 | `Pass` | `Pass` | `Pass` | None |
| `agent-team-execution/services/team-run-service.ts` | 413 | 385 | `Pass` | `Pass` | `Pass` | None |
| `application-orchestration/services/application-run-ownership-service.ts` | 157 | 165 | `Pass` | `Pass` | `Pass` | None |
| `runtime-management/domain/observed-run-lifecycle-event.ts` | 14 | 17 | `Pass` | `Pass` | `Pass` | None |
| `runtime-management/domain/observed-run-lifecycle.ts` | 0 | 59 | `Pass` | `Pass` | `Pass` | None |

## Legacy / Backward-Compatibility Verdict

No compatibility mechanism, no old behavior kept, no dead code left in the touched files: all `Pass`. Items requiring removal: none.

## Docs-Impact Verdict

Yes, and done: `docs/custom-application-development.md`, `application_orchestration.md`, `application_communication_model.md`, design case 80. `application_orchestration.md` ("A team member's failure is a terminal `ERROR` …") changes with CR-001.

## Additional Material Premise Validation

Upstream `MP-001` and `MP-002`: `Confirmed` (unit tests through the real Codex thread, and the late classification). New premises: none beyond SC-001 and SC-002.

## Findings

### CR-001 — a team member's real failure without a named effect is no longer told (High, category 1)

- **Protects:** REQ-004 ("a real failure is still told: `FAILED` with its text and one `RUN_FAILED` per failure, on every runtime, for a team"), UC-006, AC-006. Gate record C-1.
- **Problem:** `team-run-lifecycle-observer.ts:45` returns "no failure" unless `errorEffect` is `terminal`. An error's effect has three values: `diagnostic` (the turn goes on), `terminal`, and `null` (the sender named none). The branch treats `null` as mended. Every runtime sender of a run `ERROR` was read; those that name no effect are real failures:
  1. `agy-agent-run-backend.ts:380-383`: "Antigravity runtime stopped unexpectedly.", the program died in the turn. `TURN_INTERRUPTED` follows, and no `TURN_FAILED`, so no other row of the table catches it.
  2. `unsent-input-failure-observer.ts`: a member's message failed before it was sent.
- **Evidence** (`evidence/code-review/CRR-001-error-without-effect-probe.*`; the real Antigravity backend, transformer, presentation adapter and unsent-input observer, with the team service of each commit; the program's end and the unsent-input fact are scripted):

  | Case | Base `a7fef927d4` | Branch |
  | --- | --- | --- |
  | The program ends in a member's turn | `ATTACHED, WORKING, FAILED(Antigravity runtime stopped unexpectedly.), WAITING` | `ATTACHED, WORKING, WAITING` |
  | A member's input fails before it was sent | `ATTACHED, FAILED(The runtime session could not be opened again.)` | `ATTACHED` |

- **Consequence:** the application gets no `RUN_FAILED`, and its binding reads `ATTACHED` with no error, while the member that should deliver has died. In the first case the turn even reads as interrupted, as if the user had stopped it.
- **Origin:** the design, not the implementation. `design-spec.md:47` defines a mended error as "an `ERROR` whose effect is not `terminal`", and its table says "`ERROR`, any other: No failure" (`:154`). The unit test at `team-run-lifecycle-observer.test.ts:36` asserts that row.
- **Required:** the design decides what an error without an effect is, and the code, the test line and the maintainer document follow. Smallest fix seen: only `diagnostic` is mended; `terminal` and an unnamed effect are failures, told once per turn as now. For the test: the Antigravity program's end through its real backend, and an unsent input. Proportionate: one condition in the owner that already decides it. A change of the runtimes' error classification is out of scope (requirements, Out Of Scope).
- **Please settle in the same revision** (not a finding, C-3): whether a paused compaction of a native team member is deliberately no longer told, since the base told it.
- **Classification and owner:** `Design Impact`, Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.7/10.

## Follow-ups

Follow-ups this review added: None.

## Classification And Recipient

`Design Impact` → `/solution_designer`.

## Residual Risks

- `FAILED` can be too short to be seen by a poll while another member works (accepted by the design).
- No live provider, packaged desktop, macOS or Windows run yet.
- `origin/personal` was still at `402992cdf6` when checked; a trial merge is clean.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: 9.7/10; category 1 at 7 (CR-001)
- Recommended Recipient: `/solution_designer`
- Notes: run in this review: three unit files (27 passed), the module and catalog checks, and the probe. The other recorded results were reused.
