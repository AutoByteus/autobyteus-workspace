# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-80) | N/A | N/A | Approved (within the direction; DEC-004 open with the user) | BEH-001…007, REQ-001…009, AC-001…011 | Requirements approved; design next |
| SR-002 | Design | Architecture design complete | N/A | Requirements approved, no design | Design Ready; Architecture Design Complete (Large / High) | All; evidence-only updates to ASM-001 and UNK-001/002 | Sent to architecture review |
| SR-003 | Requirements + Design | User scope change DEC-007: one run machinery for app and user runs | N/A | SR-002 Ready, in review (paused) | Requirements Approved (REQ-010, REQ-011, AC-012…018, SCN-007…014, DEC-008); design Ready; Architecture Design Complete (Large / High) | UC-006; REQ-005, REQ-006 realization; REQ-010, REQ-011 | Sent to architecture review with `handoff-sr-003.md` |
| SR-004 | Design (+ requirements wording) | User-requested self-check of the design; ARCH-REV-001 Fail; updated design principles 18/19 | AR-001…AR-005 | SR-003 Ready, review Fail | Requirements Approved (AC-006, AC-014, SCN-010 wording only); design Ready; Architecture Design Complete (Large / High) | REQ-002, REQ-010, REQ-011 realization; UC-006 | Sent to architecture review with `handoff-sr-004.md` |
| SR-005 | Design | ARCH-REV-002 Pass (AR-006…AR-009 Low); the user's question whether the renumbered design principles make the architecture better; Solution Designer's re-check (Principles 8, 13) | AR-006…AR-009 | SR-004 Ready, review Pass, handed to implementation | Requirements unchanged (Approved at SR-004); design Ready; Architecture Design Complete (Large / High) | REQ-010 realization; UC-006 (U2 invalid team refused at start, U19, U22) | Sent to architecture review with `handoff-sr-005.md`; implementation engineer told to hold the run-service/publisher parts |
| SR-006 | Design (+ requirements evidence-only) | ARCH-REV-003 Fail (AR-010 Medium; AR-011, AR-012 Low); updated solution-designer skill (one UC identity; design cases) | AR-010…AR-012 | SR-005 Ready, review Fail | Requirements Approved (SR-004 behavior; Use Cases table UC-001…UC-024 added, evidence-only); design Ready; Architecture Design Complete (Large / High) | UC-003, UC-022 (standalone host refuses app runs' delete), all UC IDs | Sent to architecture review with `handoff-sr-006.md` |
| SR-007 | Design (clarification) | ARCH-REV-004 Pass (AR-013 Low, named for implementation); updated Principle 11 (planned dependency graph) | AR-013 | SR-006 Ready, review Pass | Design Ready; no decision changed | UC-022 | Implementation engineer told; no re-review (statements only) |
| SR-008 | Design | ARCH-REV-005 Fail (re-review under the architecture reviewer's own scorecard, `fd011e6`; supersedes the ARCH-REV-004 Pass); updated Principle 11 and template (graph ends by path; undeclared dependencies) | AR-014, AR-015 | SR-007 Ready, review Fail | Design Ready; no decision changed | UC-022 (input types), all (graph) | Sent to architecture review with `handoff-sr-008.md` |
| SR-009 | Design | ARCH-REV-006 Fail (module-level import graph diff base vs branch) | AR-016 | SR-008 Ready, review Fail | Design Ready; no decision changed | — (type moves; graph rows) | Sent to architecture review with `handoff-sr-009.md` |
| SR-010 | Design | ARCH-REV-007 Fail | AR-017 | SR-009 Ready, review Fail | Design Ready; no decision changed | — (graph rows, test assertion) | Sent to architecture review with `handoff-sr-010.md` |
| SR-011 | Design | Code review CRR-003 Fail (CR-004; base-vs-branch AST module graph, re-check under the updated code-reviewer skill); updated Principle 11 and design-examples Case 12 | CR-004 | SR-010 Ready, review Pass, implemented | Design Ready; no decision changed | — (file move, import paths) | Sent to architecture review with `handoff-sr-011.md` (design-impact rule) |

## Revision Entries

### SR-001 — Delete what an application leaves behind; real status for application runs

- Phase and classification: Requirements, Initial Baseline
- Triggering evidence: Task autobyteus-80 (Ryan, 2026-12-09, two screenshots); probe SD-01 (reproduced the frozen "offline" run view and the refused delete)
- Triggering finding IDs: N/A
- Prior authoritative status: N/A
- Current status: requirements Approved; design not yet written
- IDs affected: all (baseline)
- Scenario basis: SCN-001…SCN-006, all Supported Normal Scenario
- Why recorded: first coherent baseline
- Canonical sections: all of `requirements-doc.md`, `investigation-notes.md`
- Supplements: `probes/sd01-application-run-status.e2e.test.ts` (evidence)
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Approval: Solution Designer within the direction, user informed in this conversation on 2026-12-09; baseline = SR-001 requirements. DEC-004 (release order: AutoByteus beta → SDK 0.1.3 → Lead Radar merge) is a delivery decision asked of the user in parallel.
- Behavior-defining supplements: None
- Design/review basis: N/A
- Classification: N/A
- Handoff: none yet
- Downstream impact: none yet
- Remaining gaps: ASM-001 (team runs), UNK-002 (refresh after delete), DEC-004 (user)
- Next action: architecture design

### SR-002 — Architecture design

- Phase and classification: Design, Architecture Design Complete
- Triggering evidence: architecture investigation A-01…A-20; prototype SD-02 (`probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log`)
- Triggering finding IDs: N/A
- Prior authoritative status: requirements Approved (SR-001); no design
- Current status: `design-spec.md` Ready
- IDs affected: all; evidence-only: ASM-001 now Read (High), UNK-001 resolved by reading (verify in validation), UNK-002 resolved
- Scenario basis: SCN-001…SCN-006 unchanged
- Why recorded: design complete
- Canonical sections: `design-spec.md`; `investigation-notes.md` Architecture Investigation Findings
- Supplements: SD-01, SD-02 probes
- Product design evidence: N/A
- Intended behavior changed: No (the refusal message wording for REQ-008 is set in the design; it realizes REQ-008 as written)
- Approval: SR-001 approval applies unchanged; design approval not required by the Task
- Behavior-defining supplements: None
- Design/review basis: `design-spec.md` at SR-002
- Classification: task_size Large, architectural_risk High (new SDK capability, destructive cross-database operation, studio↔application scope ownership boundary, shared stream handler)
- Handoff: `/architecture_reviewer` (handoff rule: Large or High), with `handoff-sr-002.md`
- Downstream impact: none yet
- Remaining gaps: DEC-004 (release order) open with the user; it governs delivery only
- Next action: architecture review

### SR-003 — One run machinery for application and user runs

- Phase and classification: Requirement change by the user (scope) → Design Impact; Architecture Design Complete
- Triggering evidence: conversation 2026-12-09 07:30 CET (DEC-007: "if you're able to see a cleaner architecture, why not?", "in this ticket, right?"); after the benefits of the copy and its git history were discussed, the user's go-ahead (2026-12-09, about 08:10 CET): "Go ahead with the merge design", asking for a separate use-case data-flow spines file with ownership, dependencies and file mapping validated end to end
- Triggering finding IDs: N/A
- Prior authoritative status: SR-002 design Ready, sent to `/architecture_reviewer`; review paused by message (2026-12-09 07:30 CET)
- Current status: requirements Approved at SR-003; `design-spec.md` Ready at SR-003; `use-case-spines.md` added
- IDs affected: UC-006; REQ-010, REQ-011 (new); AC-012…AC-018 (new); SCN-007…SCN-014 (new); DEC-007 (verified, go-ahead recorded), DEC-008 (new: a run keeps its starter's rules after its app is removed); REQ-005/006 now realized by the one machinery plus app-run sessions (SR-002's `NodeLiveRuns` dropped); deletion (REQ-001…004, 008, 009) unchanged
- Scenario basis: SCN-007…SCN-013 Supported Normal (SCN-011 Supported Explicit Edge: run-ID messaging contract), SCN-014 Supported Explicit Edge (732 DEC-016)
- Why recorded: scope change completed through requirements and design
- Canonical sections: `requirements-doc.md` (REQ-010/011, ACs, scenarios, DEC-007/008); `investigation-notes.md` (A-21…A-28, second and third passes: origin of the split, profile-specific pieces, readers of live runs, UNK-003); `design-spec.md` (all sections, SR-003); `use-case-spines.md` (spines, ownership, overlap, dependencies, mapping, validation)
- Supplements: `use-case-spines.md` (design supplement); SD-01, SD-02 probes
- Product design evidence: N/A
- Intended behavior changed: Yes (UC-006 added by the user; REQ-011 preserves today's isolation; DEC-008 changes one edge: a removed app's run continued by the user keeps the app's rules, so no integrations)
- Approval: REQ-010/011 and DEC-008 written within the user's decision DEC-007 and approved by the Solution Designer within that direction; the user is informed in the conversation (2026-12-09, message after this record)
- Behavior-defining supplements: None
- Design/review basis: `design-spec.md` at SR-003 with `use-case-spines.md`
- Classification: task_size Large, architectural_risk High (core run machinery shared by every run; security boundary moved from copy to profile; SDK capability; destructive cross-database operation)
- Handoff: `/architecture_reviewer` (rule: Large or High) with `handoff-sr-003.md`
- Downstream impact: SR-002's review is superseded; the reviewer reviews SR-003
- Remaining gaps: DEC-004 (release order) open with the user, delivery only; UNK-003 confirmed by a test in implementation
- Next action: architecture review

### SR-004 — Self-check, architecture review round 1, one owner per fact

- Phase and classification: Design Impact (AR-001…AR-005) plus the user-requested self-check; requirements wording aligned with preserved behavior (no intended behavior changed)
- Triggering evidence: the user (2026-12-09): "i meant you have your design spec right? and design spec has soemthing need to be removed, and also data flow spines shows the use case end to end spine, also check whether ownership have overlapping or not"; `design-review-report.md` ARCH-REV-001 (Fail, 9.2; categories 1, 2, 4 below 9); the team's design principles updated the same morning (Principles 2, 3, 4, 14, 18, 19; Example 12)
- Triggering finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium), AR-004 (Low), AR-005 (Low)
- Prior authoritative status: SR-003 design Ready; review Fail
- Current status: `design-spec.md` Ready at SR-004; `use-case-spines.md` restructured to the new records; requirements Approved at SR-004 (wording)
- IDs affected: AC-006 (how "not found" is reported), AC-014 and SCN-010 (binding recovery restores app runs idle, as today); DS-012, DS-018, DS-019, DS-004 revised; DS-021…DS-024 added; U20, U21 added
- What changed, by finding:
  - Self-check (8 findings, `use-case-spines.md` §8): one admission owner (the scope); the profile kind derived once and stamped (`executionProfileKind`); every run service built by the supervisor, the platform gets `ApplicationRunAccess`; no per-kind manager API; spines with two owners split; the publication instances recorded as a deviation; removal list completed; overstated claims corrected.
  - AR-001: SR-002's deletion design carried into the spec (contract, identities, invariants, order, idempotence, examples, validation, interfaces, files, examples, tradeoffs, risks, guidance).
  - AR-002: the collaboration exclusion has one owner, `RunningAgents` (`isOutsideCollaboration`; `statusesOf` leaves app runs out); the router and busy-run recorder ask it; cross-run delivery and the peer receiver are covered through `rootOf`; indirect readers classified (investigation fourth pass); before/after tests replace UNK-003.
  - AR-003: binding recovery named on DS-012; attach-before-`recoverAfterListen` is an invariant tested in both hosts; AC-014/SCN-010 wording aligned.
  - AR-004: another app's binding ID resolves as unknown; stated in the spec and AC-006.
  - AR-005: investigation inventory completed.
  - Overlap check Pass 2 (new): SR-002's host liveness check (`isLive`) is a second owner of "a run must not be live to be deleted"; the history catalogs already own it (`agent-run-history-catalog-service.ts:275`, `team-run-history-catalog-service.ts:137,183`) and see app runs after the merge; `isLive` dropped.
  - New records per the updated principles: use cases with status, area, owner descriptions under fixed headings, existing-owner search, overlap check in passes, change inventory with Keep, the walk.
- Approval: AC-006/AC-014/SCN-010 wording changes describe preserved behavior (no intended behavior changed); approval carries over (Solution Designer within the direction); the user is informed in the conversation
- Behavior-defining supplements: None
- Design/review basis: `design-spec.md` SR-004 with `use-case-spines.md` SR-004
- Classification: task_size Large, architectural_risk High (unchanged)
- Handoff: `/architecture_reviewer` with `handoff-sr-004.md`
- DEC-004 (after SR-004 was sent): the user delegated the release order ("release order of course you plan"); decided as option (a), recorded in `requirements-doc.md`; delivery only, no effect on requirements or design
- Remaining gaps: nothing built or run for the merge itself (the walk is on paper, each step names the test that proves it)

### SR-005 — One run service, one publisher; nothing decided by absence

- Phase and classification: Design Impact (design only; intended behavior unchanged, so no renewed approval).
- Triggering evidence: ARCH-REV-002 (Pass, 9.6; Low AR-006…AR-009; FU-003 added and sent at once to `/project_task_manager`, now Task autobyteus-82); the user asked on 2026-12-09 whether, by the renumbered design principles, the architecture is much better. Rereading Principles 8 and 13 against SR-004 showed that its recorded deviations were not justified.
- What changed in the design:
  - One `AgentRunService` and one `TeamRunService`. `peerRunOf` and `applicationRunOf` are required. Stop has two named intents: the routed `terminateAgentRun`, and `terminateAgentRunAsOwner` for the app's scope.
  - `APPLICATION_HOST_STANDALONE_RUNS` is removed. The root manager already decides eligibility from the run's record.
  - One `PublishedArtifactPublicationService` with required dependencies. The relay for a run that is no longer live comes from the run's profile (`AgentRunManager.executionProfile(kind)`).
  - App teams are admitted by the process `DefinitionAdmissionService`.
  - The supervisor's `applicationHost` input is required. The standalone host passes it.
- `ApplicationRunAccess` members are stated exactly (AR-006). Three stale statements are corrected (AR-007). `RunningAgents`' read is renamed `executionProfileKindOf(agentRunId)` (AR-008). SCN-014 is now U22 / DS-025, with its walk and test (AR-009).
- Behavior notes:
  - An invalid app team is refused at start with the coded admission error, instead of failing later. This is not a supported scenario, so nothing approved changes.
  - The standalone host now routes and refuses app runs as the studio does (U19 parity, REQ-010).
- Approval impact: none. Requirements stay Approved at SR-004.
- Artifacts: `design-spec.md`, `use-case-spines.md` §10, `follow-ups.md` (FU-003 Sent), `handoff-sr-005.md`.
- Classification: Architecture Design Complete, Large / High → architecture review.

### SR-006 — Visibility required everywhere; one use-case identity

- Phase and classification: Design Impact (AR-010…AR-012), plus an evidence-only restructure of the requirements' use-case identities; no intended behavior changed, no renewed approval.
- Triggering evidence: ARCH-REV-003 (Fail, 9.7; commit `0a3c68cd87`); the solution-designer skill updated 2026-12-09 (one `UC-*` identity through every record; fixed design mistakes go to the project's design cases; principles renumbered).
- What changed:
  - AR-010: `applicationRunVisibility` is required in both history services and in `composeCollaboration`, fed in both hosts from the one late application host, with a standalone-host delete-refusal test.
  - The search for the same smell (`use-case-spines.md` §11) also made the supervisor's `platformInputNotices` and `runtimeSwitching` required.
  - AR-011: the run-rows factory moves to `run-history`.
  - AR-012: principle citations use the current numbering.
  - `requirements-doc.md` lists UC-001…UC-024. The design's U1…U22 are renamed to these IDs, UC-004 is narrowed to the run view, and UC-020/UC-021 are the Runs list and the team view.
  - `DESIGN.md` gains the anti-pattern "A second instance of a service told apart by what it was not given".
- Approval impact: none (evidence-only identity restructure; behavior at SR-004).
- Artifacts: `design-spec.md`, `use-case-spines.md` §11, `requirements-doc.md` (Use Cases), `DESIGN.md`, `handoff-sr-006.md`.
- Classification: Architecture Design Complete, Large / High → architecture review.

### SR-007 — Clarifications after ARCH-REV-004 Pass

- Classification: Evidence-only clarification of the design text. No design decision changed, so no repeated review.
- AR-013: the composition order now names the late host's creation, its bind to `hostManagement` after the platform build (as `build-studio-server.ts:387`), and its release on close. The UC-022 spine says the same.
- Planned dependency graph table (updated Principle 11) in the design spec's Dependency Rules. It restates the allowed and forbidden edges of `use-case-spines.md` §5 and the SR-005/SR-006 decisions, for code review to compare with the real imports.
- Implementation engineer informed.

### SR-008 — A dependency graph a checker could enforce

- Classification: Design Impact (AR-014, AR-015), both Medium. Intended behavior is unchanged.
- What changed:
  - The supervisor's `applicationHost` input is typed from `runtime-management/domain` and `run-history`, and core → `compositions` is forbidden.
  - The graph names every end by path.
  - The kept `agent-execution` ↔ `run-history` two-way dependency is recorded (FU-004).
  - Dependencies that static imports do not show are declared (late host bind, `WorkspaceManager` registration with FU-005, profile attach, the liveness `getInstance()`).
  - The `composeCollaboration` input is named `applicationHost` everywhere.
  - The forbidden module rows are asserted by the boundary tests.
- Lesson: a graph row naming a type must be checked against where that type lives, and it must name the module, not just the class.
- Artifacts: `design-spec.md` (Dependency Rules), `use-case-spines.md` §12, `follow-ups.md` (FU-004, FU-005), `handoff-sr-008.md`.

### SR-009 — No new two-way module dependency

- Classification: Design Impact (AR-016, Medium), type moves and graph rows only. No runtime path or behavior changes.
- Change:
  - the live-ownership port moves to `runtime-management/domain/application-owned-run.ts`;
  - `ApplicationExecutionContext` is imported from `@autobyteus/application-sdk-contracts`;
  - `application-orchestration/domain` is recorded as a leaf module;
  - the forbidden row `run-history/**` → `application-orchestration/services|stores` is added, with a boundary test;
  - the one allowed direction is recorded with its users.
- FU-006 (added by the reviewer) holds the 23 existing two-way module pairs and the two ports for one ownership fact.

### SR-010 — The allowed edge names the one file

- Classification: Design Impact (AR-017, Medium), graph rows and a test assertion only.
- What changed:
  - SR-009's leaf statement was false: I had checked it with a `^import` grep that misses multi-line imports.
  - `run-history` may now import only the producer projector from `application-orchestration`, and the test asserts that the projector imports only the contracts package.
  - Imports are checked with a parser.
- Lesson: check import claims with a parser (madge, `tsc --traceResolution`, or a whole-file specifier regex), never with a line grep.

- Review: ARCH-REV-008 Pass (10/10, no open finding; review commit `b693afd1de`). The reviewer handed off to `/implementation_engineer` with the held type changes and boundary assertions.

### SR-011 — The projector moves to the run's record

- Classification: Design Impact (CR-004, Medium), raised by code review. File move and import paths only; no runtime path changes.
- Change:
  - `ApplicationExecutionProducerProjector` and `APPLICATION_EXECUTION_CONTEXT_KEY` move to `agent-execution/domain/application-execution-context.ts`;
  - `agent-execution` takes `ApplicationExecutionContext` from the contracts package;
  - `run-history/**` and `agent-execution/**` → `application-orchestration/**` are forbidden in full.
- Expected graph: no new two-way module pair. `agent-execution` ↔ `application-orchestration` also leaves the pair list.
- Route: Large / High rule → architecture review, then the code reviewer's targeted delta review after implementation.
- Review: ARCH-REV-009 Pass (9.95; review commit `7e7ebd0f28`). Its AR-018 (Low), `flat-team-execution-callbacks.ts:2` missing from the inventory, was already in the design spec's file mapping (`987c4b57d4`) and is now in `use-case-spines.md` §6. The reviewer handed off to `/implementation_engineer`.

### DEC-009 note (2026-12-09)

- Delivery DR-001 was Blocked, waiting for confirmation of the public release steps. The user delegated the decision ("You will decide because you are solution designer").
- Decided: release the beta, then SDK 0.1.3, back to back, after the Codex quota resets, with the full release smoke. If the smoke's Codex rows still fail on quota, delivery stops and returns.
- Lead Radar: merged to `main` with `^0.1.3`, version 1.1.0, as DEC-004 says. No Lead Radar release.
- Superseded the same day: the user asked for the beta now and waived Codex ("Waive codex please I have no codex tokens now"). His yes, relayed by `/project_task_manager`, also covers SDK 0.1.3 and, since deleting searches needs it, the Lead Radar 1.1.0 release. DEC-009 is updated, and DEC-004's "no Lead Radar release" is amended.

### DEC-010 note (2026-12-09)

- Delivery reported that Lead Radar's own release gate (one real search with a real Tavily key) cannot be met on this machine. The beta and SDK 0.1.3 are not affected and continue. Delivery merges the Lead Radar commit to `main` once 0.1.3 is on npm, and does not tag or release Lead Radar without an answer.
- Asked the user, with a recommendation of (a), waiving the gate as for 1.0.1. Waiving a project's release gate is the user's call. Status: Decided.
- The user answered: "If we need to release lead radar then do the release". It is needed (DEC-009), so it is decided (a): release 1.1.0 without the real search, after the real-node suite on beta.2 and the fresh-clone checks. Residual: no live Tavily or model run of 1.1.0. The agent's prompt and tools are unchanged.

