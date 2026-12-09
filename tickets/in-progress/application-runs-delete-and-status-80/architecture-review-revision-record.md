# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, `handoff-sr-003.md` | SR-003 (SR-002 paused, no result) | N/A | Fail | 9.2; categories 2 and 4 at 7 | AR-001, AR-002, AR-003, AR-004, AR-005 |
| ARCH-REV-002 | Round 2, `handoff-sr-004.md` | SR-004 | Fail | Pass | 9.6; categories 1, 4, 6 and 10 at 9 (Low only) | AR-001…AR-005 resolved; AR-006, AR-007, AR-008, AR-009 new (Low) |
| ARCH-REV-003 | Round 3, `handoff-sr-005.md` | SR-005 | Pass | Fail | 9.7; category 4 at 8 | AR-006…AR-009 resolved; AR-010 new (Medium), AR-011 and AR-012 new (Low) |
| ARCH-REV-004 | Round 4, `handoff-sr-006.md` | SR-006 | Fail | Pass | 9.9 (11 categories); category 11 at 9 (Low only) | AR-010…AR-012 resolved; AR-013 new (Low) |
| ARCH-REV-005 | Round 5, the user's request to re-review with the reviewer's own scorecard (`fd011e6`) | SR-007 | Pass | Fail | 9.7 (6 categories); category 5 at 8 | AR-013 resolved; AR-014, AR-015 new (Medium) |
| ARCH-REV-006 | Round 6, `handoff-sr-008.md` | SR-008 | Fail | Fail | 9.7; category 5 at 8 | AR-014, AR-015 resolved; AR-016 new (Medium); FU-006 recorded |
| ARCH-REV-007 | Round 7, `handoff-sr-009.md` | SR-009 | Fail | Fail | 9.7; category 5 at 8 | AR-016 resolved; AR-017 new (Medium) |
| ARCH-REV-008 | Round 8, `handoff-sr-010.md` | SR-010 | Fail | Pass | 10; none below 9.5 | AR-017 resolved; no open finding |
| ARCH-REV-009 | Round 9, `handoff-sr-011.md` (after code review CRR-003 CR-004) | SR-011 | Pass | Pass | 9.95 (11 categories); category 6 at 9.5 (Low only) | AR-018 new (Low); CR-004 answered |

## Revision Entries

### ARCH-REV-001 — First review of SR-003 (one run machinery, deletion, status)

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 1; Solution Designer's Architecture Design Complete for SR-003 (Large / High).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-sr-003.md`; N/A.
- Relevant solution revision IDs: SR-003. SR-002's review was paused at the Solution Designer's request on 2026-12-09 before a result, so no SR-002 review result exists.
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What was established: the merge's core holds. One manager decides a run's profile from its own record, the Application profile keeps integrations out structurally, the scope owns the profile's lifecycle, and the two policy instances are a deviation whose reason holds. Open:
  - SR-002's deletion design exists only in git history (AR-001);
  - a cross-run delivery path reaches app team members after the merge, before the planned router rule (AR-002);
  - the claim that nothing restores app runs at startup is false (AR-003);
  - two Low statement and inventory gaps (AR-004, AR-005).

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium), AR-004 (Low), AR-005 (Low).
- Material classification changes: None.
- Score change: baseline 9.2. Category 1 = 8, category 2 = 7, category 4 = 7, all others 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: team-run removal not prototyped; FU-002 (dead `getAgentRunResumeConfigService`) recorded.

### ARCH-REV-002 — Second review: SR-004 answers ARCH-REV-001

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 2. The Solution Designer's Architecture Design Complete for SR-004 (`handoff-sr-004.md`, commit `f4e4110574`; Large / High).
- Triggering role, report path, and finding IDs: Solution Designer; answers ARCH-REV-001's AR-001…AR-005.
- Relevant solution revision IDs: SR-004 (supersedes SR-003).
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Pass.
- What changed in the review result:
  - All five prior findings are resolved, verified in the current artifacts and at the cited code.
  - SR-004's changes beyond the findings hold against the code:
    - `isLive` dropped in favor of the catalogs' liveness checks;
    - one admission owner;
    - `executionProfileKind` stamped once;
    - the supervisor builds every run service;
    - the spine splits;
    - the publication deviation recorded;
    - the completed removal list.
  - Four Low statement findings are new.
  - Follow-up FU-003 (urgent) records a pre-existing reverse path: an app's agent can message a user's running agent. The change does not alter it.
  - The report follows the team's renumbered principles and the reordered template (2026-12-09). Use Case Coverage now scores in category 1.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004; `design-spec.md` Data Contract, DS-003/DS-004 chains, Interface Boundary Mapping, deletion file tables, examples | The spec now carries the deletion design: `deleteApplicationRun` 6, `deleteBindingLookups` 3, `unwatchSearchRun` 3, `RUN_OWNED_BY_APPLICATION` 4, `BEGIN IMMEDIATE` 3 (all 0 in SR-003); order, per-step idempotence, validation table present |
| AR-002 | Open (High) | Resolved | SR-004; `use-case-spines.md` U12/DS-019, §4.4 Pass 2; investigation fourth pass | `rootOf` is built on `statusesOf` (`running-agents.ts:27-40`), so the filter covers cross-run `deliverUnrelated` (`cross-run-message-delivery.ts:248`) and the peer receiver (`remote-message-receiver.ts:104`); the router asks before the direct post (`global-agent-run-message-router.ts:157-175`); members go through the agent manager (`configured-agent-activation-planner.ts:137`), so the stamp is readable; indirect readers classified and checked; before/after tests planned |
| AR-003 | Open (Medium) | Resolved | SR-004; U5/DS-012; Dependency Rules; AC-014, SCN-010 | Scope built in the platform build (`build-application-platform-runtime.ts:139-141`) before listen; `recoverAfterListen` after listen in both hosts (`server-runtime.ts:238-249`, `start-standalone-application-host.ts:290-332`); invariant stated, restart test per host |
| AR-004 | Open (Low) | Resolved | SR-004; Data Contract "Ownership"; AC-006 | Stated: another app's ID is unknown in the caller's database; resolves, nothing changed |
| AR-005 | Open (Low) | Resolved | SR-004; investigation inventory | Rows for SD-02 and `use-case-spines.md` present (`investigation-notes.md:154-155`) |

- New or remaining finding IDs: AR-006 (Low, category 4), AR-007 (Low, category 10), AR-008 (Low, category 6), AR-009 (Low, category 1).
- Material classification changes: None.
- Score change: 9.2 → 9.6.
  - Category 1: 8 → 9 (AR-003, AR-004 and AR-005 resolved; AR-009 is new and Low).
  - Category 2: 7 → 10 (AR-001 resolved).
  - Category 4: 7 → 9 (AR-002 resolved; AR-006 is new and Low).
  - Category 6: 10 → 9 (AR-008).
  - Category 10: 10 → 9 (AR-007).
  - The others are unchanged at 10.
- Recommended recipient: Implementation Engineer, with the Low findings named; the Solution Designer receives an informational notice.
- Remaining risks or uncertainty:
  - The merge has been read, not built.
  - Team-run removal is not prototyped.
  - FU-003 (urgent, outside this ticket).

### ARCH-REV-003 — Third review: SR-005 (one run service, one publisher, no behavior by absence)

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 3. The Solution Designer's Architecture Design Complete for SR-005 (`handoff-sr-005.md`, commit `448109d6fa`; Large / High), a design-only revision after the ARCH-REV-002 Pass.
- Triggering role, report path, and finding IDs: Solution Designer; answers AR-006…AR-009 and removes SR-004's recorded deviations under the renumbered Principles 8 and 13.
- Relevant solution revision IDs: SR-005 (supersedes SR-004). Requirements unchanged, Approved at SR-004.
- Prior authoritative decision: Pass (ARCH-REV-002).
- Current authoritative decision: Fail (Design Impact).
- What changed in the review result:
  - SR-005's main changes hold against the code:
    - one `AgentRunService` and one `TeamRunService` with required routing (the scope's instances differed only in the stub, the missing routing and the exists-only admission);
    - the stub removed (the root manager refuses app runs from the record, written before activation);
    - `…AsOwner` for the scope's two terminate calls, which removes the loop;
    - one publisher, whose non-live relay comes from the run's profile;
    - app teams admitted by the process `DefinitionAdmissionService`;
    - `applicationHost` required.
  - New Medium AR-010: the same app-run visibility reaches `AgentRunHistoryService` through `composeCollaboration`'s optional `applicationRunVisibility`, which the standalone host does not pass, and both history services keep silent `?.` no-ops. The U19 parity claim and the Pass 4 "Fixed" row do not hold for this seam.
  - New Low AR-011: "`runRows` built by the supervisor" would make `agent-execution` import `application-platform`.
  - New Low AR-012: Pass 4 and §4.4 cite the old principle number 18 for the overlap check (now 10).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open (Low) | Resolved | SR-005; `design-spec.md` Dependency Rules | `ApplicationRunAccess` members listed exactly with their users. Where `runRows` is built is a new point (AR-011) |
| AR-007 | Open (Low) | Resolved | SR-005; `use-case-spines.md` §2, examples | Profile writer and scope row corrected; examples for Stop, root eligibility and deletion order match the code |
| AR-008 | Open (Low) | Resolved | SR-005; Interface Boundary Mapping | `executionProfileKindOf(agentRunId)` is `RunningAgents`' read, distinct from `profileKindOf(config)` |
| AR-009 | Open (Low) | Resolved | SR-005; `use-case-spines.md` U22 / DS-025 (l.203-207) | SCN-014 has its use case, spine, walk row and test |

- New or remaining finding IDs: AR-010 (Medium, category 4), AR-011 (Low, category 4), AR-012 (Low, category 10).
- Material classification changes: None.
- Score change: 9.6 → 9.7.
  - Category 1: 9 → 10 (AR-009 resolved).
  - Category 4: 9 → 8 (AR-006 resolved; AR-010 Medium and AR-011 Low new).
  - Category 6: 9 → 10 (AR-008 resolved).
  - Category 10: 9 → 9 (AR-007 resolved; AR-012 new).
  - The others are unchanged at 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - A valid real application team must still pass the process scan; test with a real package.
  - The late host answers "not an application's run" before binding and after release; unchanged and within Principle 13's conditions.
  - The merge has been read, not built; team-run removal is not prototyped; FU-003 is Task autobyteus-82.

### ARCH-REV-004 — Fourth review: SR-006 answers ARCH-REV-003

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 4. The Solution Designer's Architecture Design Complete for SR-006 (`handoff-sr-006.md`, commit `1b9c6c9737`; Large / High).
- Triggering role, report path, and finding IDs: Solution Designer; answers AR-010, AR-011 and AR-012.
- Relevant solution revision IDs: SR-006 (supersedes SR-005). Requirements stay Approved at SR-004; the Use Cases table UC-001…UC-024 is evidence-only.
- Prior authoritative decision: Fail (ARCH-REV-003).
- Current authoritative decision: Pass.
- What changed in the review result:
  - The three prior findings are resolved, verified at the cited code.
  - The §11 search for optional collaborators holds: `platformInputNotices` and `runtimeSwitching` are required, and the kept `getInstance` defaults resolve to the one owner.
  - New Low AR-013: the standalone host's composition order does not name `bind(hostManagement)` for its new late application host, or its release on close. The studio binds at `build-studio-server.ts:387`. The planned refusal test catches an omission.
  - The report follows the skill updates `b251783` (UC identities; coverage merged into the basis table) and `690f336` (Dependency Graph And Direction is its own category; 11 categories). Scores from this round use the 11-category numbering.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-010 | Open (Medium) | Resolved | SR-006; `design-spec.md:335,411,560-561`; `use-case-spines.md` UC-022, §11; walk row `design-spec.md:681` | `applicationRunVisibility` is required in both history services and `composeCollaboration`, with one late host per composition root feeding the supervisor and collaboration. A standalone delete-refusal test covers an app agent run and an app team run. The bind step is AR-013 |
| AR-011 | Open (Low) | Resolved | SR-006; `design-spec.md:337,407,562` | The factory moves to `run-history/services/application-run-rows.ts`. Its imports are already `run-history` and a `DelegationIndex` type (`application-execution-run-rows.ts:1-5`). The supervisor holds `memoryDir`, `delegationIndex` and both catalogs, so no edge goes into `application-platform` |
| AR-012 | Open (Low) | Resolved | SR-006; `use-case-spines.md:349`, §10 | The overlap check cites Principle 10 and no stale "18" remains in the tables |

- New or remaining finding IDs: AR-013 (Low, category 11, Design Actionability).
- Material classification changes: None.
- Score change: 9.7 (10 categories) → 9.9 (11 categories).
  - Ownership: 8 → 10 (AR-010 resolved).
  - Dependencies: AR-011 resolved. This is now its own category 5, at 10; it was part of category 4.
  - Design Actionability (now 11): 9 → 9 (AR-012 resolved; AR-013 new).
  - The others are at 10.
- Recommended recipient: Implementation Engineer, with AR-013 named; the Solution Designer receives an informational notice.
- Remaining risks or uncertainty:
  - The standalone bind and release (AR-013).
  - Admission of a real application team through the process scan.
  - The standalone host's Workspaces gain app-folder visibility, which is intended parity.
  - The merge has been read, not built; team-run removal is not prototyped; FU-003 is Task autobyteus-82.

### ARCH-REV-005 — Fifth review: SR-007 under the reviewer's own scorecard

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 5.
  - The user asked (2026-12-09) for a re-review with the architecture reviewer's own scorecard (`fd011e6`: six categories, bar 9.5, any real architecture problem at least Medium): "if it's a fail it's a fail".
  - The design under review is SR-007 (`53d21ef7a5`), which the Solution Designer had recorded as a statement-only clarification with no re-review.
- Triggering role, report path, and finding IDs: the user, through the architecture reviewer; AR-013.
- Relevant solution revision IDs: SR-007.
- Prior authoritative decision: Pass (ARCH-REV-004, scored under the previous skill).
- Current authoritative decision: Fail (Design Impact).
- What changed in the review result:
  - AR-013 is resolved: SR-007 states the bind step and the release.
  - With the dependency weight and the planned-graph criteria applied, two Medium findings are new, both in Dependencies And Interfaces:
    - **AR-014.** The planned graph lets `agent-execution/runtime` import the `LateApplicationHost` type from `compositions/`. That makes the run machinery depend on the composition root and forms a cycle. The implementation built it so (`process-run-supervisor-input.ts:26,66`). The base used the lower-level `ApplicationRunOf` and `ApplicationRunVisibility` types.
    - **AR-015.** The graph is not explicit enough to check:
      - the kept `agent-execution` ↔ `run-history` two-way dependency is not recorded;
      - the dynamic-import liveness lookup and the `WorkspaceManager` registration are undeclared;
      - some ends are named by class only;
      - the `composeCollaboration` input has two names.
  - The design's decisions are unchanged.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-013 | Open (Low) | Resolved | SR-007; `design-spec.md` Dependency Rules, composition order; `use-case-spines.md` UC-022 | The composition order names the late host's creation, `lateHost.bind(runtime.hostManagement)` after the platform build, and the release on close, matching `build-studio-server.ts:387` |

- New or remaining finding IDs: AR-014 (Medium, category 5), AR-015 (Medium, category 5).
- Material classification changes: the scorecard changes from 11 categories with a bar of 9 to the reviewer's own 6 categories with a bar of 9.5. Earlier rounds' scores are not comparable category by category.
- Score change: 9.9 (11-category scale) → 9.7 (6-category scale). Dependencies And Interfaces is 8; the others are 10.
- Recommended recipient: Solution Designer. The implementation engineer is told to hold the supervisor input type (AR-014) until the revision.
- Remaining risks or uncertainty:
  - The project has no dependency checker; suggestion: an architecture test for the forbidden rows.
  - Carried: app-team admission with a real package; FU-003 is Task autobyteus-82.

### ARCH-REV-006 — Sixth review: SR-008 answers ARCH-REV-005

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 6. The Solution Designer's Architecture Design Complete for SR-008 (`handoff-sr-008.md`, commit `416427d3bb`; Large / High).
- Triggering role, report path, and finding IDs: Solution Designer; answers AR-014 and AR-015.
- Relevant solution revision IDs: SR-008.
- Prior authoritative decision: Fail (ARCH-REV-005).
- Current authoritative decision: Fail (Design Impact).
- What changed in the review result:
  - AR-014 and AR-015 are resolved in the design.
  - I computed the module-level import graph of base and branch and diffed it. The change creates exactly two two-way module dependencies:
    - `agent-execution` ↔ `compositions`, forbidden now (AR-014);
    - `application-orchestration` ↔ `run-history` (new AR-016, Medium). I missed it in ARCH-REV-005.
  - The cause of AR-016 is ownership:
    - the port `StudioRunModelConfigService` reads (`ApplicationRunOwnershipReader`) is declared inside its implementer in `application-orchestration/services`, while the codebase's other run-ownership ports live in `runtime-management/domain`;
    - `run-history` reads the SDK contract type through `application-orchestration`'s re-export.
  - Fix: move the port and the contract import, and keep the spine-direction edges (orchestration → history for deletion and rows).
  - With the user's agreement, dependency findings cover only breaks this change creates or extends. The 23 pre-existing two-way module pairs go to FU-006 (not urgent), with the industry ratchet: a baseline check that blocks new cycles, then removing old ones by ownership.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-014 | Open (Medium) | Resolved (design) | SR-008; Dependency Rules graph; `use-case-spines.md` §12 | The input is typed from `runtime-management/domain/application-owned-run.ts` and `run-history/services/application-run-visibility.ts`; a forbidden row bars core → `compositions/**`, asserted by the boundary test. The code at `process-run-supervisor-input.ts:26` is held by implementation until this design settles |
| AR-015 | Open (Medium) | Resolved | SR-008; graph by path; hidden-dependency table; FU-004, FU-005 | Every server path exists on the branch; the kept `agent-execution` ↔ `run-history` cycle is recorded with its reason and FU-004; bind, `WorkspaceManager` registration, profile attach and liveness lookup are declared; `composeCollaboration` uses `applicationHost` |

- New or remaining finding IDs: AR-016 (Medium, category 5).
- Material classification changes: None.
- Score change: 9.7 → 9.7. Category 5 stays at 8 (AR-014 and AR-015 resolved; AR-016 new).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: FU-006 (pre-existing module cycles; two ports for one fact); app-team admission with a real package; FU-003 is Task autobyteus-82.

### ARCH-REV-007 — Seventh review: SR-009 answers ARCH-REV-006

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 7. The Solution Designer's Architecture Design Complete for SR-009 (`handoff-sr-009.md`, commit `52e6b23335`; Large / High).
- Triggering role, report path, and finding IDs: Solution Designer; answers AR-016.
- Relevant solution revision IDs: SR-009.
- Prior authoritative decision: Fail (ARCH-REV-006).
- Current authoritative decision: Fail (Design Impact).
- What changed in the review result:
  - AR-016 is resolved:
    - the live-ownership port and its plain input types move to `runtime-management/domain/application-owned-run.ts`, which imports nothing, so no new edge;
    - the contract type is read from `@autobyteus/application-sdk-contracts`;
    - `run-history/**` → `application-orchestration/services|stores/**` is forbidden.
  - New AR-017 (Medium): SR-009 justifies the remaining `run-history` → `application-orchestration/domain` edge by "the folder is a leaf", and plans a boundary test asserting it. The folder is not a leaf:
    - `application-catalog-transition-plan.ts:3` imports `application-bundles/services`;
    - `application-agent-input-validator.ts:11` imports `application-communication-limits.ts`.

    The `^import` grep used to check it cannot see multi-line import paths. As planned, the test fails on current code. The projector file that `run-history` actually reads imports only the contracts package, so the fix is to scope the rule to that file or move the projector.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-016 | Open (Medium) | Resolved | SR-009; Dependency Rules graph rows; file mapping; `use-case-spines.md` §13 | The moved types (`application-run-ownership-service.ts:15-23`) have no imports; `runtime-management/domain/application-owned-run.ts` imports nothing; the contract type comes from the contracts package; the back edge to orchestration services is forbidden and the forward direction is recorded with its users |

- New or remaining finding IDs: AR-017 (Medium, category 5).
- Material classification changes: None.
- Score change: 9.7 → 9.7. Category 5 stays at 8 (AR-016 resolved; AR-017 new).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: FU-006, the pre-existing transitive tangle (about 1,177 files reachable from `application-orchestration/domain`). A parser-based dependency checker would have caught AR-017. Carried items are unchanged.

### ARCH-REV-008 — Eighth review: SR-010 answers ARCH-REV-007

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 8. The Solution Designer's Architecture Design Complete for SR-010 (`handoff-sr-010.md`, commit `ddf99a3f54`; Large / High).
- Triggering role, report path, and finding IDs: Solution Designer; answers AR-017.
- Relevant solution revision IDs: SR-010.
- Prior authoritative decision: Fail (ARCH-REV-007).
- Current authoritative decision: Pass.
- What changed in the review result:
  - AR-017 is resolved.
  - `run-history` may import only `application-orchestration/domain/application-execution-producer-projector.ts`. It is a sink that imports only the contracts package, and the boundary test asserts that.
  - I parsed `run-history`'s imports whole-file. Today there are exactly four into `application-orchestration`; SR-009's moves take away three, which leaves the projector.
  - Both two-way module dependencies this change had created are now removed in the plan.
  - No finding is open.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-017 | Open (Medium) | Resolved | SR-010; Dependency Rules graph rows; boundary-test statement; `use-case-spines.md` §14 | The false leaf statement is corrected. The allow is narrowed to the projector file, whose only import is `@autobyteus/application-sdk-contracts`; the rest of `application-orchestration/**` is forbidden to `run-history`. The frozen migration copy is untouched (it imports its own frozen projector) |

- New or remaining finding IDs: None.
- Material classification changes: None.
- Score change: 9.7 → 10. Category 5: 8 → 10.
- Recommended recipient: Implementation Engineer, with no Low to name; the Solution Designer receives an informational notice.
- Remaining risks or uncertainty:
  - the held type changes and the boundary assertions, whose parsing must handle multi-line imports;
  - app-team admission tested with a real package;
  - FU-003 (urgent, Task autobyteus-82), FU-004, FU-005, FU-006;
  - team-run removal is not prototyped.

### ARCH-REV-009 — Ninth review: SR-011 moves the projector to the run's record

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 9. The Solution Designer's Architecture Design Complete for SR-011 (`handoff-sr-011.md`, commits `9d051d07a7`, `f8b5bd13e2`; Large / High).
- Triggering role, report path, and finding IDs: Solution Designer. Answers code review CRR-003 CR-004 (`code-review-report.md`): the `application-orchestration` ↔ `run-history` two-way pair through the producer projector.
- Relevant solution revision IDs: SR-011.
- Prior authoritative decision: Pass (ARCH-REV-008).
- Current authoritative decision: Pass, with one Low (AR-018).
- What changed in the review result:
  - **Skill.** Reviewed under the reviewer skill as updated on 2026-12-09: eleven categories; the dependency check in Review Sequence step 3; Principle 11's "first, whether it is a need at all" and its scope line ("a cycle is the change's when the change creates it, whichever of its edges is the new one").
  - **ARCH-REV-008's ruling superseded.** It passed `run-history` → the projector file as a sink with "no path back". At module level, the change's new forward edges made the pair two-way. Code review found it with the base-vs-branch AST graph; this round's evidence replaces that ruling.
  - **Graph checked three ways.** AST module graphs of base `1b9c6c9737`, head `f8b5bd13e2`, and head with the SR-011 move applied:
    - no new module edge;
    - `run-history` → `application-orchestration` and `agent-execution` → `application-orchestration` removed;
    - pairs `application-orchestration` ↔ `run-history` and `agent-execution` ↔ `application-orchestration` removed;
    - no new pair against base (82 pairs, against 83 at base).
  - **Ownership.** The cause is the one Case 12 names: a codec in a module that does not own the shape, and a type read through a re-export. The new home, beside the run's record, is the owner every reader already depends on. The contracts package was not taken (DEC-003); the reason holds.
  - **New finding.** AR-018 (Low, category 6): `agent-team-execution/local/flat-team-execution-callbacks.ts:2` is under the new forbidden row but missing from the change inventory.

#### Prior Finding Resolution

None. ARCH-REV-008 had no open finding. Code review's CR-004 is answered by SR-011: verified against the simulated graph, as above.

- New or remaining finding IDs: AR-018 (Low).
- Material classification changes: None.
- Score change: 10 (6 categories) → 9.95 (11 categories). Category 6, Dependency Graph: 9.5 (AR-018).
- Recommended recipient: Implementation Engineer, naming AR-018 to fix in passing; the Solution Designer receives an informational notice.
- Remaining risks or uncertainty:
  - the move, the AR-018 file and the rewritten boundary assertion; the code reviewer reruns the graph after implementation;
  - app-team admission tested with a real package;
  - FU-003 (urgent, Task autobyteus-82), FU-004, FU-005, FU-006.
