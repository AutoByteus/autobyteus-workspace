# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/launch-signed-out-detail/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/launch-signed-out-detail/investigation-notes.md` (E1–E13)
- Upstream Solution Revision Record: `tickets/in-progress/launch-signed-out-detail/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/launch-signed-out-detail/design-spec.md` (SR-002, commit `baf9b4d4fb`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (empty), `evidence/SD-01-measure.log`, `evidence/SD-02-test-prototype.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/launch-signed-out-detail/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-124 (Task 98 Round 24), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `f1128b47c5`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/launch-signed-out-detail`, HEAD `baf9b4d4fb` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): SD-01's diff plus the two `export` drops, as one commit;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one function moves unchanged, two `export` keywords are dropped, and one test case is added. The emitted JavaScript changes only by the move.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The edge.** `launch-usability-check.ts:16` is launch-preferences' only import of agent-execution. It is used at `:229`, the `signed_out` verdict in `runtimeVerdict`.

**The function to move.** `runtimeSignedOutDetail` (`runtime-not-signed-in-error.ts:21–29`) is documented as "The launch check's detail … before a run exists". Its only user is the launch check. It needs `agentRuntimeName` and `RuntimeKind`, which the launch check already imports (`:2`, `:15`).

**What stays in agent-execution, with its users:**
- `RUNTIME_NOT_SIGNED_IN`;
- `runtimeNotSignedInText`, the run-time sentence;
- `RuntimeNotSignedInStartError`.

The error file's three imports stay in use.

**The reverse direction is the main line:** `process-run-supervisor.ts:83` builds `LaunchUsabilityCheck`.

**Which runtimes can be signed out:** exactly the five external kinds (`runtime-kind-enum.ts:11–17`, `isExternalProviderRuntimeKind`), plus `available-agent-runtimes-service.ts:224–235` (E11). AutoByteus has no sign-in.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (structure) | Changed | Pass | Pass (E1, E4, E6, reproduced) | Pass | Confirmed | None |
| UC-002 (launch detail reaches refusals, notes and collaborator add) | Passing through | Pass | Pass (E2, E8, E10, E11; literal table) | Pass | Confirmed | None |
| UC-003 (run-time text, start error) | Passing through | Pass | Pass (E3) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E6–E9, E12) | Pass | Pass, reproduced | Pass | None |
| `evidence/SD-02-test-prototype.log` | Pass | Pass (E10) | Pass (results only; the prototype's text is described, not listed) | Pass, reproduced with my own table | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The launch check's own sentence lived in agent-execution's error file (Principle 11, misplaced piece) | None |
| Decision explicit | Pass | DEC-002 to DEC-004 | None |
| Decision supported | Pass | E1–E13, reproduced | AR-001 (two counts) |

## Data Contract Verdict

`N/A`. The text is character-identical, and nothing stored changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Launch, delegation or collaborator add → `LaunchUsabilityCheck.check` → `runtimeVerdict` (availability or node facts say signed out) → `{ signed_out, detail: runtimeSignedOutDetail(kind) }` → the frames embed the detail | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. The moved function becomes module-private: one user, in the same file.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The launch detail sentence | The launch check (after the move) | One owner | Pass | None |
| The run-time sentence | agent-execution (`runtimeNotSignedInText`) | Separate from the launch sentence | Pass (requirement-change test below) | None |
| The settings hint "Settings → Agent Runtimes" in user-facing text | No owner: both sentences, plus web localization | "Not owned by this pair" | Partly: the count is overstated, and the kept overlap is not recorded | AR-001 (Low, writing) |

### The point to judge: the overlap check (E5)

**The two sentences are separate owners. The verdict holds.** I applied the requirement-change test:
- A change to how the launch frames embed the detail touches only the launch sentence. The doc comment records why it has parentheses: the frames strip its period.
- A change to how a running turn or a failed start reports the failure touches only the run-time text. `RuntimeNotSignedInStartError` closes its message with it (DEC-008).
- They describe different situations: "the node this agent runs on" versus "the node the agent would run on".

These are code-backed differences in caller, situation and form, decided apart in autobyteus-22 DEC-010.

**The shared hint: the count is overstated** (AR-001). E5 says the hint "is in 4 server src files … 18 occurrences across server src and web".
- In server `src`, the hint appears in **user-facing text only in these two sentences**, both in `runtime-not-signed-in-error.ts:18` and `:28`.
- The other three files name it in comments only: `api/graphql/types/agent-runtimes.ts:164`, `compositions/agent-runtime-status-composition.ts:36` and `compositions/studio-process-resources.ts:55`.
- The web's user-facing copies are in localization: `localization/messages/en/applications.ts:172`, `updateNotifications.ts:106`.

So the hint is one UI-location fact with no owner, written in user-facing text by these two server sentences and the web's messages. A requirement such as "rename the Settings page" touches all of them.

This change keeps that overlap and does not add a copy: the same two server strings, now in two modules. It is not this ticket's to fix: there is no shared owner across server and web text today, and inventing one is out of scope. But Principle 11 says a break the change only keeps is recorded in one follow-up, and `follow-ups.md` is empty.

## Dependency Graph Verdict

**Reproduced** (project checker):
- `check.mjs --ticket`: d1 84 → 83, with only `agent-execution <-> launch-preferences` gone. D2 stays at 224 and d3 at 258, with 0 new pairs.
- The review reports "no finding".

**The edge removed:** `launch-preferences/launch-usability-check.ts → agent-execution/domain/runtime-not-signed-in-error.ts`.

**The edge added:** none. The moved function uses imports the launch check already has.

**Import claim checked:** the grep is empty on the candidate. `Pass`.

**Rule 12 not triggered:** `Pass`.

## Interface Boundary Verdict

`Pass`. `LaunchVerdict`'s `detail` is unchanged.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/agent-execution/domain/runtime-not-signed-in-error.ts` | Pass | Pass (run-time text, code, start error) | Pass | Pass | |
| `S/src/launch-preferences/launch-usability-check.ts` | Pass | Pass (its own detail sentence, private) | Pass | Pass | |
| `S/tests/unit/launch-preferences/launch-usability-check.test.ts` (one case) | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`.
- **DEC-004 holds.** `LaunchUsabilityResult` and `invalidModelMessage` are named nowhere outside the file (`git grep -lw`, src and tests, frozen copies excluded). They are used inside it.
- `exhaustedDetail`, which I had noted in Round 21 as having no outside reader, now has one (`model-routing/services/model-routing-sessions.ts`). Its `export` is live.
- **Declarations.** Declaration emit with the build tsconfig has 0 errors.

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias or re-export is left in agent-execution.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Literal-table case first → move and `export` drops → cycle check after the commit → typecheck and declaration emit → emitted JS → the 19 files | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The exact function, its placement and the test shape are given.

## Design Walk Verdict

`Pass`. My walk, with my own runs:

**My literal table.** I wrote out the five sentences and ran them through the node's facts path, as at `:94–106`.
- It passes on the base files and on the candidate (1 passed, 7 skipped by `-t`).
- Adding one space to the Grok Build sentence makes it fail.

**Emitted JavaScript** (TypeScript 5.9.3, ESNext, comments removed):
- The error file equals the base output minus exactly the moved statement: 1,093 → 847 bytes.
- The launch check equals the base output minus the import, plus the moved function without `export`, with `invalidModelMessage`'s `export` dropped: 9,065 → 9,198 bytes. That is E8's 9,205 minus the 7 bytes of `export `.

**Typecheck:** the error set is identical at the base and the candidate (848 errors, the same messages), and production is at 0.

**The 19 affected files** (the design's grep): 16 passed and 3 skipped, with 294 tests passed and 8 skipped.
- Of the four e2e files, `grok-build-runtime-replay.e2e.test.ts` runs without a gate and passes.
- The other three skip by their gates.
- E9's "the four e2e files … skip" is one file off (AR-001).

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — Low (writing): the shared hint's count, a kept overlap not recorded, and one e2e count

- **Protects:** the Ownership Overlap Check record (Principle 10) and Principle 11's rule that a kept break is recorded as a follow-up.
- **The problem, in three parts:**
  - **E5 overstates where the hint lives.** In server `src`, the user-facing hint is only in the two sentences of `runtime-not-signed-in-error.ts`. The other three files mention it in comments. The web's user-facing copies are in localization (`applications.ts:172`, `updateNotifications.ts:106`).
  - **The kept overlap is not recorded.** The hint is one UI-location fact with no owner across the server sentences and the web messages. This change keeps it, moved apart into two modules, and `follow-ups.md` is empty.
  - **E9 says all four e2e files are gated and skip,** but `grok-build-runtime-replay.e2e.test.ts` runs and passes without a gate.
- **The structure is not in question.** The two sentences' separate-owner verdict holds, and the move is right.
- **Proportionate response,** by the Solution Designer in passing, with no design change and no re-review:
  - correct E5's count;
  - add a non-urgent follow-up: the "Settings → Agent Runtimes" location named in user-facing text by the server's sign-in sentences and the web's localization has no owner;
  - correct E9's skip count.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 9.5 | AR-001 (Low, writing) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **9.95 / 10** (10 applicable categories). Every category is at least 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`, which fixes AR-001's wording in its records.

## Residual Risks

- **The "Settings → Agent Runtimes" hint has no owner** across server and web user-facing text. This change keeps it, and AR-001 asks for the follow-up to be recorded.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 5 is at 9.5 (AR-001, Low, writing)
- Notes:
  - The two sentences are separate owners: the verdict holds under the requirement-change test.
  - The move and the `export` drops are verified: cycle, typecheck, declaration emit, emitted JS, the literal table on both versions with a mutant, and the 19 files.
