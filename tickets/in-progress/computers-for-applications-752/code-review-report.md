# Code Review Report: Computers for applications (autobyteus-752)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-012, DEC-010 added since round 2)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (IMP-13 collision)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-004, SR-005)
- Design Spec Reviewed As Context: `design-spec.md` (SR-005): Identities/invariants (record write, listing), DS-011, UC-007 walks, O-17, step 7's SR-004/SR-005 tests, Risks
- Supplemental Task Artifacts Reviewed As Context: `handoff-implementation.md` (Release 2), `follow-ups.md` (FU-752-01..08)
- Relevant Solution Revision IDs: SR-004, SR-005
- Design Review Report / Architecture Review Revision Record: `design-review-report.md`, ARCH-REV-004 (Pass)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-003)
- Code Review Revision Record: `code-review-revision-record.md`; Current Code Review Revision ID: `CRR-004`
- Current Review Round: 3 (implementation review; CRR-003 was the API/E2E test review)
- Review Scope: `Full Re-Audit`
- Review Scope Evidence: IR-003 has two parts.
  - A base merge, `45a8905c9a` (origin/personal `098398976e`, autobyteus-80), with three hand-resolved files.
  - `ef8bee5dbf`, which changes shared interfaces: `ApplicationComputerService` gains `removeBindingComputers`, and `ComputerManager`'s deps gain `isRunActive`. It also changes a data-flow spine (DS-011, run deletion) in files beyond the prior findings.
  - The rest of IR-001's code is unchanged since CRR-001/002. Its evidence is carried, and its categories were re-scored on the new scorecard.
- Trigger: `/implementation_engineer`, IR-003. Code `45a8905c9a` and `ef8bee5dbf`; records `d760ca44be` and `79836e5639`. The worktree is clean: only `*/dist` is untracked. I read the commits with `git show`, `git show --remerge-diff` and `git diff`.
- Prior Review Round Reviewed: CRR-002 (Pass, 623b7706bb); CRR-003 (test review, Pass)
- Delivery revision reviewed: DEL-09 (base-refresh Local Fix)

## Round 6 — Full Re-Audit of IR-006 (SR-006, CRR-007)

- Scope: `git show 269868385a`.
  - The new port `application-orchestration/domain/application-computer-removal.ts`.
  - `ApplicationComputerService extends` the port; the Studio and standalone services take the moved types from it.
  - Run control, catalog transition and the host service depend on `Pick<ApplicationComputerRemoval, …>`.
  - The guard test `tests/architecture/application-computers-dependency-rules.test.ts`.
  - One `agent-run-manager.test.ts` case, and the docs.
  - Shared interface locations changed, so I reran every structural check on the changed files. Runtime code is unchanged (type-only), so CRR-004's behavior evidence stands.
- **My review gap.**
  - IR-001 created a direct module cycle: `application-orchestration → application-computers` (run control, catalog transition) and `application-computers → application-orchestration` (lookup store, ingress).
  - CRR-001 judged direction only from `computers/`. CRR-004 compared module edges only between 45a8905c9a and ef8bee5dbf, not from the ticket's base, so it missed the cycle.
  - The Solution Designer found it on its own walk (SR-006). The comparison must run from the ticket's base `7d7e6b621d`, not from the round's previous commit.
- **Dependency graph (TypeScript parser, type-only imports included; base 7d7e6b621d → 38643717ad → ef8bee5dbf → 269868385a).**
  - No `application-orchestration/** → application-computers/**` file edge remains.
  - The port file, the service interface and the manager are in no file-level cycle.
  - At module level (top folders), the base already had one 76-module strongly connected set. IR-001 grew it to 77 by adding `application-computers`, and it stays at 77 after SR-006.
  - It closes only through third modules: `application-computers → application-orchestration → application-platform` or `→ application-engine` (pre-existing, e.g. `application-execution-event-dispatch-service.ts → application-engine-controller.ts`, `application-catalog-transition-service.ts → application-configuration-service.ts`), then back through 752's edges, which follow the spines (`application-platform/runtime/build-application-platform-runtime.ts → application-computers/*` composes the services; `application-engine/services/application-engine-context-capability-handler.ts → application-computer-service.ts`, the backend capability).
  - Judgement: `Pass — deviation recorded, reason holds`. The design records it (Dependency Rules, AR-007), and the designer's FU-752-08 (architecture row) covers the pre-existing closing edges. 752's own edges all point from caller to owner and drive no part of another owner's sequence. The fix belongs to orchestration's pre-existing back edges into platform and engine, outside this ticket.
- **Empty indirection check: Pass.** The port has two implementations through `ApplicationComputerService` (Studio, standalone). It solves a named problem: an interface declared beside its implementer closed a cycle (Principle 11's misplaced-piece case). It is placed with the owners that ask it.
- **The guard test** checks the design's three forbidden edges with `ts.preProcessFile`, type-only imports included. The implementer showed it fails on the old import.
- **The `isRunActive` premise.** An accepted `terminateAgentRun` resolves only after `hasActiveRun` is false, and a backend that stays active rejects. This closes AR-008.
- **Checks reused.**
  - IMP-32: typecheck at baseline.
  - IMP-33: 96 files and 600 tests. The one failure was `tracked-imports`, because the port file was untracked.
  - IMP-34: it passes now; the port file is tracked in 269868385a.
- Every category stays at 10. Result: **Pass**.
- Record note for the Solution Designer: `follow-ups.md` has two rows numbered FU-752-08 (one resolved, one open). The implementer flagged it.

## Round 5 — Targeted Delta Review of IR-005 (CRR-006)

- Scope: `git show 947ce5d1b7`.
  - `applications/computer-desk/package.json`: `"license": "Apache-2.0"` → `"AGPL-3.0-only"`.
  - `applications/computer-desk/LICENSE` (the Apache-2.0 text) deleted.
  - Handoff and evidence.
  - No source code changed.
- Basis: DEC-009, the founder's decision, given in `handoff-implementation.md` "Release 2, addition". `LICENSING.md`, `check_licensing.py` and the other two samples stay unchanged, as instructed.
- **Consistent with the repository's licensing rules.**
  - `LICENSING.md:15` licenses everything not listed as Apache-2.0 as AGPL-3.0-only under the root `LICENSE`. The demo is not in `APACHE_COMPONENTS` (`check_licensing.py:35-44`), so the expected value is AGPL (`:145`).
  - `git grep -i 'apache|license|licence'` in the demo at 947ce5d1b7 finds only the new `package.json` line.
  - IMP-31: "Licensing is consistent." (9512 files). IMP-30: the demo typechecks, packs, and the package is valid.
- Observation, not a finding: the two Apache-2.0 SDK READMEs list the demo's README as the computers example (`autobyteus-application-backend-sdk/README.md:147`, `autobyteus-application-frontend-sdk/README.md:65`). DEC-009 chose AGPL. A docs line for delivery's sync: say that the demo is AGPL-3.0-only, unlike the Apache sample applications.
- Scores unchanged: every category 10. Result: **Pass**.

## Round 4 — Targeted Delta Review of IR-004 (CRR-005)

- Scope: `git show 0fe9f0888c`. It touches three sources (the relay comment, the host service's deps type and import, and the production argument in `create-application-orchestration-services.ts`), three test construction sites, and `follow-ups.md`. Nothing else changed.
- **CR-002 resolved.**
  - `ingressService` no longer appears in `application-orchestration-host-service.ts` (grep: 0), and its type import is gone.
  - The ingress service is still built in `create-application-orchestration-services.ts` for its other users.
  - FU-752-08 is marked resolved in this ticket.
  - IMP-28: the typecheck is at baseline (0 production errors; 871 test-file errors, as before), so no typed construction site broke.
  - IMP-29: the 41 files that build the host service pass, 258 tests.
- **CR-003 resolved.** The relay comment lists `application_removed`, `run_deleted` and `start_failed`.
- Cleanup Completeness 8 → 10. Every category is 10 (overall 10.0). CRR-004's evidence stands for everything else.
- Result: **Pass**.

## Routing Classification Review

- `Large` / `High`, route Implementation Review; independent review required: `Yes`. Confirmed: the change adds a new removal path (run deletion) and a new refusal in the computer tool contract (`COMPUTER_RUN_ENDED`).

## Review Scope

- **Merge `45a8905c9a`:**
  - the hand-resolved `compositions/build-studio-server.ts` and `compositions/studio-application-services.ts`, and `tests/architecture/application-framework-boundaries.test.ts`;
  - the rerun plan, against the four meeting points.
- **`ef8bee5dbf`:**
  - `application-computers/{application-computer-service,studio-application-computer-service,standalone-application-computer-service}.ts`;
  - `application-orchestration-host-service.ts` (`deleteRunBinding`, the removed private members);
  - `create-application-orchestration-services.ts`, `computer-composition.ts`;
  - `computers/{computer-manager,computer-lifecycle,computer-refusal}.ts`;
  - the new integration test, the manager, service and relay tests, and the harness inputs;
  - `computers.md`, `application_orchestration.md`, `GLOSSARY.md` and the one sentence in `custom-application-development.md`.
- Exclusions: none. The code 80 brought in is the base; it is judged only where it meets 752.

## Use Cases And Behavior Basis

- Approved requirements basis understood: `Yes`. AC-012 and DEC-010: deleting a run removes its computers, with no event. AR-006: a `create` still preparing when its run ended writes nothing.
- Design's use cases verified against the implementation: `Yes`.
- Behavior-basis status: `Confirmed`

| UC ID | Status | Implementation path and lifecycle evidence |
| --- | --- | --- |
| UC-001..006 (rounds 1–2) | Confirmed | Unchanged since CRR-001; the merge kept 752's wiring (below) |
| UC-007, run deleted (SR-004, DS-011) | Confirmed | `deleteRunBinding` (`application-orchestration-host-service.ts:349-367`) runs: `endBinding` → `runRemoval` → `computers.removeBindingComputers(app, binding)` → throws on any failure → `deleteBindingLookups` → `deleteBinding`. `StudioApplicationComputerService.removeOwned` filters `owned(app)` by `owner.bindingId` (team members carry the binding in their lookup rows). Reason `run_deleted` is outside the relay's `REPORTED_REASONS`, so there is no event. A repeated delete finishes: `endBinding` returns early for a `TERMINATED` binding, and a run with no history row answers success. |
| UC-007 with a `starting` computer / a `create` still preparing (SR-005, AR-006) | Confirmed | In `ComputerManager.create:171-178`, the serialized step checks `isRunActive(caller.runId)` before the limit and the write. Removers (Stop, delete, package removal) end the runs first: `endBinding` awaits `terminateAgentRun`, which `removeIfCurrent`s from the activation registry before resolving (`agent-run-manager.ts:274-282, 364`). `listComputers` (`:245-250`) now queues behind pending writes, so a write queued before the list is found and claimed. No serialized step calls `listComputers`, so it cannot deadlock. |
| `isRunActive` for every caller kind | Confirmed | `create_computer` takes `runId` from the tool (`computer-tool-manifest.ts:20-41`). There is one process `AgentRunManager`, and `getInstance()` throws if it is not initialized. Team members of the only team backend (`TeamBackendKind.MIXED`) activate through it (`configured-agent-activation-planner.ts:137-195`). Org units go through `AgentRunService`. A remote member's tools run on its own node. `team-agent-tools-mcp-lifecycle.integration.test.ts:244-252` asserts that the member is inactive after an accepted team stop. |
| Merge meeting point (Studio composition) | Confirmed | `studio-application-services.ts` takes 80's inputs (`applicationRunAccess`, `applicationRunRemoval`) and keeps `computers: {kind: "studio", manager}`. `build-studio-server.ts:291-300` binds `releaseApplicationHost` (80) and then starts the sweeps once (752 DS-009). The architecture test pins 80's AR-013 assertions over both composition files. |

## Supported Product Scenario And Reachability Gate (Mandatory)

SCN-001..010 from the approved requirements carry over unchanged. Added: SCN-005/007 with AC-012, where the backend deletes a run through `agentExecution.delete` (autobyteus-80's public SDK call; Supported Normal). Every candidate below uses these scenarios.

### Candidate Finding And Mechanism Gate

The rows for C-01..C-09 (CRR-001) carry: C-01 was resolved in CRR-002, and C-02..C-09 keep their dispositions.

| ID | Observation | Scenario / contract | Path / consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-10 | `ApplicationOrchestrationHostService` still receives `dependencies.ingressService`, and nothing reads it. IR-003 removed its only reader, the unused private getter, and recorded the field as FU-752-08 because removing it "changes every construction site". | Principle 17: dead code in touched files belongs to this ticket, pre-existing code included. It is one of the rules that hold in every context, so a recorded reason does not waive it. | The signature claims a dependency on the event ingress (the journal owner) that the host service does not have. Readers and the overlap check see a second journal writer that does not exist. | `application-orchestration-host-service.ts:69` (`ingressService: …`, never read); it is passed in by `create-application-orchestration-services.ts` (touched here). There are 8 test construction sites, mostly `as never` objects. | Promote → CR-002 | This ticket | Bounded: one type field and one production argument. Typed test sites drop the property. |
| C-11 | The relay's comment lists the internal reasons as "`application_removed`, `start_failed`", but `run_deleted` is now internal too. | Principle 17 (a comment the change made stale) | The comment misleads | `application-computer-event-relay.ts:11`; the code (the `REPORTED_REASONS` set) is correct | Promote → CR-003 | This ticket | One line |
| C-12 | `isRunActive` reads the process `AgentRunManager` through `getInstance()` | Principle 13 | The manager receives `isRunActive` through its deps, so the signature shows it. The lookup sits in the composition root, and a missing manager throws. | `computer-composition.ts:47-49`, `agent-run-manager.ts:67-72` | Reject | — | All three conditions hold; the design planned it |
| C-13 | Run activity is read only at the record write; a run that ends later still has its computer | Design Risks (SR-005) | The removers' claim covers it (the list waits on the queue) | manager unit test "found by the remover's list" | Reject | — | The design rules out a second check |
| C-14 | A run whose termination fails in `endBinding` stays active and can still create a computer | FU-752-07 | Pre-existing 80 behavior | follow-ups.md | Reject (follow-up exists) | Follow-up | Already recorded |
| C-15 | `listComputers` now waits behind every queued step (use writes, claims) | AR-006 | Each serialized step is one record read/write. Docker and readiness run outside the queue. | `computer-manager.ts:431-533` | Reject | — | No material delay |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each changed path | 1 | Pass | UC table above. IMP-27: 7/7 pass; 4 fail without the delete step and 2 without the record-write check. | — |
| Matches approved supplements | 1 | Pass | Release 2 points 1–5 as built. The sentence in `custom-application-development.md` was required by design step 7; "Versions" is untouched. | — |
| Data contract | 2 | Pass | `run_deleted` is added only to the internal `ComputerRemovalReason`; the contracts' reported reasons are unchanged. `COMPUTER_RUN_ENDED` is added to `ComputerRefusalCode` and to `computers.md`. | — |
| Persisted-data decision | 2 | Pass | Record shape unchanged | — |
| Reusable owned structures | 2 | Pass | `removeAll` and `removeBindingComputers` share `removeOwned` | — |
| Shared-structure tightness | 2 | Pass | — | — |
| Data-flow spine preserved | 3 | Pass | DS-011 in the order the design gives (O-17) | — |
| Off-spine concerns | 3 | Pass | — | — |
| Design health preserved | 4 | Pass | — | — |
| Ownership boundaries | 4 | Pass | The delete owns the order; the service decides which computers; the manager removes them. Ownership is still derived only in `ownerOf`. | — |
| Reuse / coordination / duplication | 4 | Pass | One removal loop | — |
| Empty indirection | 4 | Pass | `Pick<ApplicationComputerService, "removeBindingComputers">` is a narrowed type of the real owner | — |
| Authoritative Boundary Rule | 4 | Pass | The host service depends on the service, not on the manager or the lookup for computers | — |
| Dependency graph | 5 | Pass | The project has no dependency checker. I parsed the imports with the TypeScript parser (`ts.preProcessFile`, type-only imports included) for 38643717ad, 098398976e, 45a8905c9a and ef8bee5dbf (script `/tmp/cr752g/graph.cjs`). New file edges in ef8bee5dbf: `application-orchestration-host-service.ts → application-computers/application-computer-service.ts` (planned, design line 664) and `computer-composition.ts → agent-run-manager.ts` (planned, line 652). The merge adds no module edge that neither parent had. The strongly connected component sizes are the same at 45a8905c9a and ef8bee5dbf; the large 397-file cycle comes from 80, at 098398976e. The new edges leave that cycle toward files outside it, so they add no cycle. | — |
| Visible dependencies | 5 | Pass | C-12 | — |
| Interface clarity | 6 | Pass | `removeBindingComputers(applicationId, bindingId)`: explicit compound identity | — |
| SoC / placement / layout | 7 | Pass | Source audit below | — |
| Naming / one vocabulary | 8 | Pass | `run_deleted` and `COMPUTER_RUN_ENDED` fit 80's "delete" and the 739 codes | — |
| Patch-on-patch | 9 | Pass | SR-005 is a single check in the existing serialized step | — |
| Scenarios and assertions | 11 | Pass | Every SR-004/SR-005 test the design lists in step 7 is present (integration: ready, team, starting, failure plus repeat, ended control, held create with delete and with Stop; unit: held create, team member plus active run, written-before-end found by the list; service, standalone and relay) | — |
| Fixtures / structure | 11 | Pass | The integration test uses the real stores, observer, transition, run control, service, relay and manager | — |
| No stale tests | 11 | Pass | Harnesses gained `isRunActive`/`computers`; nothing is stale | — |
| API/E2E readiness | 11 | Pass | AC-012 needs live coverage (the probe package has no delete query yet), and the CFA suite predates the merge | — |

## Source File Size And Structure Audit

| Source File | Before (752 at 38643717ad / 80) | After | `>500` | `>220` delta | Note |
| --- | --- | --- | --- | --- | --- |
| `computers/computer-manager.ts` | 495 / 446 | 499 | Pass | Pass | +4 (check and serialized list); at the limit, so later additions must go elsewhere |
| `application-orchestration-host-service.ts` | — / 476 | 470 | Pass | Pass | +7 for the delete step, −13 for the dead members |
| `compositions/build-studio-server.ts` | 436 / 463 | 412 | Pass | Pass | Merge resolution |
| `compositions/studio-application-services.ts` | 63 | 63 | Pass | Pass | — |
| Other changed 752 files | ≤ 120 | — | Pass | Pass | — |

Files the merge took to 500 (`agent-run.ts`, `process-run-supervisor.ts`) are 80's and not grown by 752.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention | Pass | — |
| Dead code removed in the touched files and modules | Pass (round 4) | CR-002, CR-003 resolved in IR-004 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `ApplicationOrchestrationHostService` deps field `ingressService` (`application-orchestration-host-service.ts:69`) and its argument in `create-application-orchestration-services.ts` | DeadCode (unread dependency) | `grep ingressService` in the file: the declaration only; the getter that read it was removed in `ef8bee5dbf` | Touched file (Principle 17); the signature claims a journal dependency the service does not have | Remove the field and the production argument; drop it from the typed test construction sites; resolve FU-752-08 in `follow-ups.md` |
| `application-computer-event-relay.ts:11` comment | Stale comment | Lists two internal reasons; there are three | The change made it stale | Add `run_deleted` |

## Docs-Impact Verdict

- Docs impact: `Yes`. Done in this round: `computers.md`, `application_orchestration.md`, `GLOSSARY.md`, and the delete sentence in `custom-application-development.md`.
- Still open for delivery:
  - the public skill `autobyteus-computers` refusal table: now both `COMPUTER_REMOVED_WHILE_STARTING` and `COMPUTER_RUN_ENDED` (C-06);
  - the optional reconcile note (C-03);
  - the "Versions" row (DEC-006);
  - TR-001 (CRR-003).

## Additional Material Premise Validation

None new. ARCH-REV-004's premises (team members are covered by `hasActiveRun`, and removers end runs before they list) are confirmed in code; see the UC table.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 (round 4; 8 in round 3) | — (CR-002, CR-003 resolved in IR-004) |
| 11 | Tests And API/E2E Readiness | 10 | — |

- Overall: 10.0 / 10 in round 4, which meets the pass bar. Round 3 scored 9.8 with a `Medium` open in category 10.
- These scores are on the new 11-category scorecard. The rounds 1–2 scores (9.4) used the previous scorecard and are not comparable.

## Findings

### CR-002 — Unread `ingressService` dependency left in the touched host service (Medium, category 10)

- Contract: Principle 17. Dead code in the files a change touches belongs to that change, including code that was already dead; it is listed under "What holds in every context". The case is in Candidate Finding And Mechanism Gate C-10.
- Problem:
  - `application-orchestration-host-service.ts:69` declares `ingressService: ApplicationExecutionEventIngressService` in its dependencies, and nothing reads it. IR-003 removed its only reader, the unused getter.
  - `create-application-orchestration-services.ts`, also touched in this round, still passes it in.
  - The constructor therefore shows a dependency on the event journal's owner that the service does not have.
- Required action:
  - Remove the field and its production argument, and remove the property from the test construction sites that are typed. The `as never` sites may keep it or drop it.
  - Mark FU-752-08 resolved in this ticket in `follow-ups.md`.
  - Rerun the server typecheck and the changed-area tests that build the host service: `IMP-24`'s orchestration/computers subset.
- Proportionate: one field and one argument. The follow-up's reason ("changes every construction site") weighs effort, and Principle 17 does not allow effort as a reason here.
- Classification: `Local Fix`, `implementation_engineer`.

### CR-003 — Stale reason list in the relay's comment (Low, category 10)

- Problem: `application-computer-event-relay.ts:11` says the internal reasons are `application_removed` and `start_failed`. SR-004 added `run_deleted`. The code is right; only the comment is incomplete.
- Required action: add `run_deleted` to the comment.
- Classification: `Local Fix`, `implementation_engineer`.

## Follow-ups

- Follow-ups this review added: None. FU-752-08 is to be resolved in this ticket through CR-002.

## Classification

- Round 4: none (Pass). Round 3 was a `Local Fix` (implementation) for CR-002 and CR-003, both resolved.

## Recommended Recipient

- `/api_e2e_engineer` (round 6 Pass), followed by the informational notice to `/implementation_engineer`.

## Residual Risks

- C-03: an interrupted removal of a ready computer loses its `COMPUTER_REMOVED`; the backend reconciles with `list()`.
- FU-752-07: a failed termination in `endBinding` leaves the run active (80's behavior). FU-752-03: the start-sweep race (pre-existing).
- `computer-manager.ts` is at 499 effective lines; the next addition needs another file.
- API/E2E after this fix:
  - AC-012 live: the backend deletes its run; the page list empties; no `COMPUTER_REMOVED`;
  - CFA-01..10 rerun on the merged tree;
  - a live `COMPUTER_RUN_ENDED` is timing-only, so the integration test is its proof.

## Latest Authoritative Result

- Review Decision: **Pass** (round 6, CRR-007). IR-006 removes the direct module cycle with an asker-owned port. The remaining module cycle closes only through pre-existing edges; that deviation is recorded and its reason holds. The `isRunActive` premise now has a test. Rounds 3–5 stand.
- Review Entry Point: Implementation Review (Full Re-Audit, type-only change)
- Supported Product Scenario Gate: Pass; Material-Premise Gate: Pass (AR-008 premise shown)
- Score: overall 10.0/10; every category 10; no open finding
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - API-REV-002 ran on e166880cf2, before IR-006. IR-006 changes no runtime code: types moved, plus tests.
  - API/E2E decides what its rerun needs. A typecheck and build of the server, plus the changed tests, look sufficient.
  - My review gap in CRR-001/CRR-004 is recorded above.
