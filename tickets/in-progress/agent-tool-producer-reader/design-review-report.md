# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/agent-tool-producer-reader/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/agent-tool-producer-reader/investigation-notes.md` (E1–E17)
- Upstream Solution Revision Record: `tickets/in-progress/agent-tool-producer-reader/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/agent-tool-producer-reader/design-spec.md` (SR-002, commit `bb4bf02cc3`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (none), `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/agent-tool-producer-reader/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-132 (Task 98 Round 26), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `d82f742a4e`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/agent-tool-producer-reader`, HEAD `bb4bf02cc3` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): SD-01's trial diff, 5 files, committed;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: 3 source files, types only, and 2 one-line test edits. Nothing is stored.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**application-agent-tools' imports of application-orchestration:** only the gateway's two `import type` lines (`:9`, `:10`).
- `availability` is `Pick<ApplicationAvailabilityService, "requireApplicationActive">` (`:18`), called at `:34`.
- `ownership` is the combined `ApplicationRunOwnershipReader` (`:20`), of which the gateway calls only `requireLiveApplicationToolProducer` (`:52–53`).

**The combined reader** (`application-run-ownership-service.ts:20–24`) is runtime-management's `LiveApplicationRunOwnershipReader` plus an inline member.
- That member takes agent-tools' own `ApplicationAgentToolExecutionIdentity` and returns the SDK's `ApplicationAgentToolCaller`.
- The service implements the reader (`:66`), with the method at `:116`.
- Its sibling member's port already lives with its consumer's side (`application_orchestration.md:305–315`; `runtime-management/domain/application-owned-run.ts:38`).

**The main line** is orchestration → agent-tools.
- The platform passes `ApplicationAvailabilityService` and `ApplicationRunOwnershipService` to the gateway at `build-application-platform-runtime.ts:219` and `:221`.
- `hostManagement.runOwnership` (`application-platform-runtime-contracts.ts:107`) is read only by `build-studio-server.ts:329`, as a `LiveApplicationRunOwnershipReader`.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (structure) | Changed | Pass | Pass (E1, E7, E8; reproduced) | Pass | Confirmed | None |
| UC-002 (an agent calls an application tool) | Passing through | Pass | Pass (E2, E12; reproduced) | Pass | Confirmed | None |
| UC-003 (Studio live-ownership check) | Passing through | Pass | Pass (E5; reproduced) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E7–E14) | The test set behind "84/85" is not listed (AR-001) | Pass, reproduced | Pass | AR-001 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | agent-tools' input member was declared in orchestration, and the gateway's inputs were typed through orchestration (Principle 11, misplaced piece) | None |
| Decision explicit | Pass | DEC-002 to DEC-004 | None |
| Decision supported | Pass | E1–E17, reproduced | None |

## Data Contract Verdict

`N/A`. Nothing stored or exchanged changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A tool call → `ApplicationAgentToolGateway.invoke` → `availability.requireApplicationActive` (refusal: `APPLICATION_TOOL_UNAVAILABLE`) → catalog freshness → `ownership.requireLiveApplicationToolProducer(route.identity)` → payload validation → worker invocation. The platform supplies both services at `:219` and `:221`. | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| Studio → `hostManagement.runOwnership.hasLiveRunOwnership` → `ApplicationRunOwnershipService` (untouched) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`.
- agent-tools names both inputs it reads.
- The availability input is module-private: one method, one user.
- No orchestration internal crosses into agent-tools.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.
- No producer or availability port existed in agent-tools.
- The identity type and the SDK's `ApplicationAgentToolCaller` are reused.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The producer member (what the gateway reads) | agent-tools (`ApplicationAgentToolProducerReader`, route domain) | Consumer-owned port | Pass | None |
| The live-ownership member | runtime-management (`LiveApplicationRunOwnershipReader`) | Untouched | Pass | None |
| The combined reader | orchestration: the intersection of the two ports | Composed, not re-stated | Pass | None; one declaration of each member remains |
| The availability input | agent-tools, private; fulfilled by `ApplicationAvailabilityService` | Consumer-declared input, compiler-checked | Pass | None |

### The two points to weigh

**The overlap check (E16): composing holds.**
- Today, the producer member's signature is declared once, inside orchestration's reader. After the change, it is still declared once, in agent-tools. Orchestration's reader is `LiveApplicationRunOwnershipReader & ApplicationAgentToolProducerReader`, so neither member is stated twice.
- The requirement-change test passes:
  - How orchestration resolves a producer touches only the service.
  - Agent-tools needing more of the producer touches its own type and the service, as today.
  - The Studio's rule touches only the live-ownership port.
- The availability input states one method again, as a consumer-declared input (the Round 22 ruling). I proved the compiler checks it by mutation (Design Walk).

**DEC-002, the reader in the route domain file: holds.**
- The reader's one parameter is the identity declared in that file.
- The gateway (`:2–4`) and the ownership service (`:5–7`) already import that file, so no file edge is added.
- The port sits with the domain type it takes, the same arrangement as its sibling `LiveApplicationRunOwnershipReader` in `runtime-management/domain/application-owned-run.ts`.
- The gateway file, the alternative, would add an edge from orchestration's service to agent-tools' service file. Rejecting it is right.

## Dependency Graph Verdict

**Reproduced** with the project checker, on the trial commit:
- `check.mjs --ticket`: server d1 83/669/68 → 83/668/67, d2 112 → 111, d3 132 → 131.
- Totals 82/224/258 → 81/223/257. 0 new pairs.
- Gone: `application-agent-tools <-> application-orchestration` at d1, and `application-agent-tools/services <-> application-orchestration/services` at d2 and d3. The review reports "no finding".

**Edges removed:** the gateway's two edges, to `application-availability-service.ts` and to `application-run-ownership-service.ts`.

**Edges added:** none between source files. The route file newly imports the `@autobyteus/application-sdk-contracts` package (see Rule 12).

**Import claims checked:**
- AC-001's grep over `src/application-agent-tools` is empty.
- No emitted `.d.ts` under `application-agent-tools` mentions `application-orchestration`.

**Kept direction:** orchestration → agent-tools, the main line.

### DESIGN.md Rule 12 — triggered, and handled correctly

- The route file's new import of `@autobyteus/application-sdk-contracts` is a build input whatever the path (TESTING.md "Fresh-start build", last bullet).
- The design names what the gate reads (the package's `dist/` through `exports`), its own prepare step (`prepare:shared`, reached by `pretypecheck` and `prebuild` through `prepare:source`), and the release paths that compile the file.
- It requires the fresh-start proof (AC-004): server typecheck, server build and web typecheck.
- The build-only release run is correctly not required. `RELEASE.md:306–319` asks for it only for a release workflow, packaging, a runner image or OS, or a build step or gate, and none of them changes.

## Interface Boundary Verdict

`Pass`. My type probe, compiled with the build config:
- **The combined reader:** the old and new reader are mutually assignable. Their keys and both members are `Equal`.
- **The producer reader:** its method is `Equal` to the old member. The gateway's `ownership` key set is exactly `requireLiveApplicationToolProducer`.
- **The availability input:** its method is `Equal` to the service's, and its key set is exactly `requireApplicationActive`.
- Both services fit the gateway's inputs, and only the negative control errors.
- The narrower `ownership` makes the two test stubs' `hasLiveRunOwnership` an excess property, so dropping it is right (DEC-003).

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`Pass`. Each new type has exactly the one method its consumer calls.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/application-agent-tools/domain/application-agent-tool-route.ts` | Pass | Pass (the route, its identity and the port that takes it) | Pass | Pass | |
| `S/src/application-agent-tools/services/application-agent-tool-gateway.ts` | Pass | Pass | Pass | Pass | |
| `S/src/application-orchestration/services/application-run-ownership-service.ts` | Pass | Pass | Pass | Pass | |
| The two test files (one stub line each) | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`. **The whole-file dead-code check of the 3 source files, reproduced:**
- Exports and their importers:
  - route file: identity 2, producer reader 2, route 6, clone 2;
  - gateway: 6;
  - ownership reader 1 (the platform contracts) and ownership service 5.
- Every import and private name is used. That includes `ApplicationAgentToolCaller` and the identity type in the service, which its method at `:116` still uses.

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias or re-export is left, and the member's old declaration in orchestration is replaced by the composition.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Source and test edits → commit → cycle check → grep → typecheck → declarations → probe → ES-module emit → suites → fresh-start proof | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The exact diff is in SD-01, and the import-layout guidance from Round 25 is carried over.

## Design Walk Verdict

`Pass`, with AR-001. My walk, with my own runs:

**Typecheck:**
- Production has 0 errors.
- The test-file error set is identical to the base: 848 errors in 275 files, same messages, compared with positions stripped.
- Declaration emit has 0 errors.

**Emitted JavaScript:** `ts.transpileModule`, `module: ESNext`, comments removed. All three files are byte-identical to the base: 525, 1,975 and 5,189 bytes.

**Mutation:**
- Changing the producer reader to return `Promise<number>` fails the build at the service (`:113`, TS2416) and where the platform passes it (`build-application-platform-runtime.ts:221`).
- Changing the availability input to take a `number` fails the build at `:219`.
- In both cases the drift is caught where the value is assigned.

**Suites:** all 13 files pass, once the Brief Studio bundle and the server's `dist/` are built.
- The 7 test files whose source names a touched file's path, plus `tests/unit/application-agent-tools`: 8 files, 59 tests passed.
- The test files naming the touched types:
  - `tests/architecture/others/application-framework-boundaries.test.ts`;
  - `application-removed-never-opened-reconciliation.integration.test.ts`;
  - `application-availability-service.test.ts`;
  - `application-execution-event-journal-recovery.test.ts`.
  
  These 4 files: 37 tests passed.
- `brief-studio-agent-tool-mcp`, `brief-studio-imported-package` and the MCP routes integration: 3 files, 5 tests passed.
- **Building them:**
  - **The Brief Studio bundle** needs `pnpm --filter "@autobyteus/application-devkit..." run build`, then `pnpm install --frozen-lockfile --offline`, then `pnpm -C applications/brief-studio build` (TESTING.md `:54`).
  - **Its worker** also needs the server's `dist/`: `npx tsc -p tsconfig.build.json` and `node ./scripts/copy-build-assets.mjs`. Without it, the tool call fails with `APPLICATION_TOOL_EXECUTION_FAILED` because the worker exits.
  - Never commit `dist/`.
- **The test set is not reproducible from the text** (AR-001): E13 and AC-003 say "the 8 test files naming the touched files" and "84 of 85 tests" without listing them. My path grep finds 7.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — Low (writing): AC-003's suite set is not listed

- **Protects:** AC-003 and REQ-004.
- **The problem:** E13 and AC-003 name "the 8 test files naming the touched files" and report "8 of 9 files, 84 of 85 tests", but they do not list the files.
  - A grep for the three files' paths finds 7 test files. With `tests/unit/application-agent-tools`, that is 8 files and 59 tests.
  - A grep for the touched type names finds 4 more files, and `brief-studio-imported-package`.
  - The implementer and API/E2E cannot reproduce the stated count, or know they ran the intended set.
- **The structure is not in question.**
- **Proportionate response,** in passing, with no re-review:
  - The implementer runs the 13 files listed in the Design Walk above, which all pass.
  - The Solution Designer lists the set in E13 and AC-003.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-001 (Low, writing) |

Overall: **9.95 / 10** (10 applicable categories). Every category is at least 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

**Suggestion (not a finding):** `hostManagement.runOwnership` (`application-platform-runtime-contracts.ts:107`) is typed with the combined reader. Its only reader (`build-studio-server.ts:329`) uses it as a `LiveApplicationRunOwnershipReader`.
- Typing it with that port would leave the combined reader used only by the service's `implements` clause.
- This is platform scope, which this round leaves alone, and it is not a dependency break.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 11 is at 9.5 (AR-001, Low, writing)
- Notes:
  - The composition in the overlap check and DEC-002 hold. Rule 12 is triggered and handled correctly.
  - All measurements are reproduced, including the mutations at the assigning sites and the ES-module emit.
  - The suite set needs listing (AR-001).
