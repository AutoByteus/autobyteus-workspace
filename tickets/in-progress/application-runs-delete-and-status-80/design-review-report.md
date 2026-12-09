# Design Review Report

autobyteus-80: application runs can be deleted and show their real status, on one run machinery (SR-006).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md`. Approved at SR-004; SR-006 adds the full Use Cases table UC-001…UC-024, with identities only and no behavior change.
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md`. SR-006 only renames the UC references.
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-006)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-006)
- Supplemental Task Artifacts Reviewed:
  - `use-case-spines.md` (SR-006, including §11)
  - `handoff-sr-006.md`
  - `DESIGN.md` "Anti-patterns from this repository" (the new entry)
  - `follow-ups.md`
- Relevant Solution Revision IDs: SR-006. It answers ARCH-REV-003 and supersedes SR-005.
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: `4`
- Trigger: the Solution Designer's handoff `handoff-sr-006.md` (commit `1b9c6c9737`; Large / High).
- Prior Review Round Reviewed: `3` (`ARCH-REV-003`, Fail)
- Latest Authoritative Round: `4`
- Current-State Evidence Basis:
  - Platform worktree at `1b9c6c9737`; its code is still the base. The design is read, not built, and the walks are code readings.
  - The skill was updated twice on 2026-12-09 and this report follows both:
    - `b251783` (one use-case identity): use-case coverage is merged into the basis table, keyed by `UC-*`.
    - `690f336` (ownership and dependencies weighted): dependencies get their own category (5) in an 11-category scorecard, and the planned graph is checked edge by edge. The ownership verdicts, Dependency Direction and the Design Walk were done first, with code evidence.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: unchanged since ARCH-REV-002. The requirements doc's Use Cases table lists UC-001…UC-024. Its traceability table keeps the earlier BEH/SCN IDs beside them.
- Relevant existing behavior and evidence confirmed: ARCH-REV-002/003's basis, plus the statements below.
- Scope guardrail confirmed: In Scope, Out Of Scope, Preserved Behavior Boundary and Review Authority are unchanged. FU-003 is Task autobyteus-82.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes` (no blocking finding).
- Remaining material ambiguity: None.
- Use cases missing from the design, judged against the requirements: None.
  - The design's U1…U22 map one-to-one to UC-001…UC-024 (UC-005 is the documentation use case).
  - The passing-through and refusal use cases from earlier rounds are listed: UC-012 per-app stop, UC-023 the user's own delete, and the refusal columns.
- Statements about existing code the design relies on, opened at their cited lines:
  - **AR-010 seam.** It is as SR-006 describes:
    - `composeCollaboration` declares `applicationRunVisibility?` (`collaboration-composition.ts:198`) and passes it at `:358, :363`.
    - Only the studio passes it (`build-studio-server.ts:361`).
    - Both history services read it with `?.`/`?? null` (the lines cited in ARCH-REV-003).

    Confirmed.
  - **The late host is the one source.** `createLateApplicationHost` builds one `ApplicationRunVisibility` and `applicationRunOf`. Both answer "no app owns it" until `bind(host)` (`late-application-host.ts:22-41`), and the visibility is also handed to Workspaces (`:32`). The studio builds one (`build-studio-server.ts:256`) and binds it after the platform build (`:387`). Confirmed.
  - **The standalone host does not create or bind one today.** The platform is built at `start-standalone-application-host.ts:294-322`, listens at `:331`, and runs `recoverAfterListen` at `:332`. There is no `createLateApplicationHost` and no `bind`. → AR-013.
  - **The supervisor inputs SR-006 makes required.** `platformInputNotices` and `runtimeSwitching` are passed by both hosts (`build-studio-server.ts:329,331`; `start-standalone-application-host.ts:269,275`). Confirmed.
  - **Run rows (AR-011).** `createApplicationExecutionRunRows` imports only `run-history` services and the `DelegationIndex` type (`application-execution-run-rows.ts:1-5`), as `run-history/services/run-last-activity-reader.ts:1` already does. The supervisor holds `memoryDir`, `delegationIndex` (`general-process-run-supervisor-input.ts:31,67`) and both catalogs (`general-process-run-supervisor.ts:198,332`). Building the rows there in `run-history` adds no edge into `application-platform`. The type's readers (`application-agent-activity-service.ts:1`, `create-application-orchestration-services.ts:52`, the scope files) then import it from `run-history`. Confirmed.
  - **Kept `?? getInstance()` defaults.** They resolve to the one process owner, the same one the supervisor passes, so no behavior depends on absence. This meets Principle 13's "an older lookup the change only uses". Confirmed.

| UC ID | Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 (deletion) | New | Pass | Pass | Pass (DS-003, DS-004, DS-006) | Confirmed | — |
| UC-003 (user delete of an app run refused) | Changed | Pass | Pass | Pass (DS-023; history visibility required in both services) | Confirmed | — |
| UC-004, UC-020, UC-021 (view, status, team) | Changed | Pass | Pass | Pass (DS-001, DS-002, DS-005, DS-021) | Confirmed | — |
| UC-005 (developer guide) | New | Pass | Pass | N/A (documentation) | Confirmed | — |
| UC-006…UC-019 (one machinery) | Refactored / Passing through / Changed | Pass | Pass | Pass (DS-007…DS-022) | Confirmed | — |
| UC-022 (standalone host) | Refactored | Pass | Pass | Pass. Visibility comes from one late host in both hosts; the step that binds it in this host is not stated (AR-013, Low) | Confirmed | AR-013 |
| UC-023 (user's own delete) | Passing through | Pass | Pass | Pass (DS-024) | Confirmed | — |
| UC-024 (removed app's run continued) | Changed | Pass | Pass | Pass (DS-025) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `use-case-spines.md` | Pass | Pass | Pass | Pass. The UC renames are consistent, and §4.4 and §10 cite Principle 10 | Pass | — |
| `DESIGN.md` anti-pattern entry | Pass | Pass | Pass | Pass | Pass | — |
| `handoff-sr-006.md`, `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Health now includes SR-006's AR-010 note | — |
| Root-cause classification is explicit and evidence-backed | Pass | Lines above | — |
| Refactor decision is explicit | Pass | Yes, with no deviations | — |
| Refactor decision is supported by the concrete design sections | Pass | Removal plan rows `:334-337`; Dependency Rules `:407, :411`; §11 search table | — |

## Data Contract Verdict

Carried from ARCH-REV-002: `Pass`. No stored or exchanged shape changes in SR-006; `ApplicationRunRows` is the same in-memory read contract under a new home.

## Persisted-Data Transition Verdict

Carried from ARCH-REV-002: `Not Affected`, `Pass`.

## Spine Inventory Verdict

Carried from ARCH-REV-003: `Pass`, with the IDs renamed. SR-006 changes no spine.

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run-history app-run visibility | Pass | Pass | Pass | Pass | AR-010 resolved: a required input with one source, so a forgotten input fails to compile |
| Others (run services, scope, publisher) | Pass | Pass | Pass | Pass | Carried from ARCH-REV-003 |

## Existing Capability / Subsystem Reuse Verdict

Carried: `Pass`. The run rows reuse `RunLastActivityReader` and the catalogs, now from inside `run-history`.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| App-run visibility for history | Late application host per composition root; read by the supervisor (`applicationHost.runVisibility`, team history) and by `composeCollaboration` (agent history) | One source, two construction sites | Pass | None. Both readers get the same object, and neither has a default |
| Run rows | `run-history/services/application-run-rows.ts`, built by the supervisor | One owner | Pass | — |
| Others | — | — | Pass | Carried from ARCH-REV-003 |

## Dependency Direction / Forbidden Shortcut Verdict

The planned graph is `use-case-spines.md` §5 (allowed edges, each with its spine user, and the forbidden ones) plus the design spec's Dependency Rules (`ApplicationRunAccess` members, each with its user). It is a list rather than the design-spec template's new edge table. The template changed after this handoff, the list carries the same information, and the forbidden edges are enforced by the rewritten architecture tests (`tests/architecture/application-framework-boundaries.test.ts`). So the list is enough here. The project has no dependency checker such as dependency-cruiser, madge or knip; code review traces the changed files' imports.

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Each Edge Used By A Spine Step; No Cycle; No Shared Or Core Module Depending On A Feature? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Run machinery ↔ application platform | Pass | Pass | Pass | Pass | Pass | AR-011 resolved. The supervisor → `run-history` rows edge is the existing direction (`general-process-run-supervisor.ts:43,47`). Platform/orchestration → `run-history` is a type only, used by UC-002's Agent activity. The machinery has no edge into the platform |
| Composition roots → late application host | Pass | Pass | Pass | Pass | Pass | Studio and standalone host → `compositions/late-application-host.ts` (the standalone host already imports `compositions/`, l.68). Used by UC-022 and UC-003. The late host → `run-history` visibility edge is existing (`late-application-host.ts:1`) |
| History services → visibility | Pass | Pass | Pass | Pass | Pass | A required constructor input with no new module edge |

Composition root and late connection (Principle 13): `Pass`.
- `applicationHost`, `applicationRunVisibility`, `platformInputNotices` and `runtimeSwitching` are required, and the kept `getInstance` defaults resolve to the one owner.
- The late host meets the conditions:
  - nothing reads it before the platform binds it;
  - its unbound answer is explicit, not a skipped collaborator;
  - no loop is hidden.
- AR-013 asks that the standalone host's bind be stated as a composition step.

## Interface Boundary Verdict

Carried from ARCH-REV-003: `Pass`. Empty indirection (Principle 8): `Pass`.

Statement point, not a finding: the design names the `composeCollaboration` input in two ways, `applicationRunVisibility` (`:335`, handoff) and `applicationHost` (`:560`). Either carries the same object. The implementation should pick one and keep it.

## Subsystem / Capability-Area Allocation Verdict

`Pass`. The run rows move to `run-history` (AR-011).

## Reusable Owned Structures Verdict

Carried: `Pass`.

## Shared Structure Tightness Verdict

`Pass`. Derived consumers (Principle 14): `Pass`; the readers of the moved `ApplicationRunRows` type are listed above. One vocabulary (Principle 9): `Pass`. `ApplicationExecutionRunRows` becomes `ApplicationRunRows`, one name.

## File Responsibility Mapping Verdict

`Pass`. Rows `:558-562` cover both composition roots, `collaboration-composition.ts`, both history services and the moved rows file.

## Subsystem / Folder / File Placement Verdict

`Pass`. `run-history/services/application-run-rows.ts` sits beside `RunLastActivityReader` and the catalogs it reads.

## Removal / Decommission Completeness Verdict

`Pass`. These are removed or replaced, each with its replacement named:
- the optional `applicationRunVisibility?` in three places;
- the optional `platformInputNotices?` and `runtimeSwitching?`;
- `application-execution-run-rows.ts`.

## Legacy / Backward-Compatibility Verdict

Carried: `Pass`.

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–7. Steps 2–3 now include the history inputs, and implementation is holding them | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

Carried: `Pass`.

## Design Walk Verdict

`Pass`, with one Low point (AR-013).

My walks against the code:
- **UC-022 / UC-003 in the standalone host.** The host builds a late host and passes it to the supervisor and `composeCollaboration`. The platform build follows, then `bind(hostManagement)`, then listen and `recoverAfterListen`. A user delete reaches `AgentRunHistoryService.delete`, then `requireDeletable`, then the bound owners, so the app run is refused. Team history refuses the same way.
  - If the bind step is left out, both refusals answer "no app owns it" without any error. That is the case AR-013 asks the design to state.
  - The planned standalone refusal test would catch it.
- **UC-002 run rows.** The scope's `agentActivity` reads `ApplicationRunAccess.runRows`, which the supervisor built from the catalogs. The platform never holds a catalog.
- **Rules left for implementation (Principle 19).** None found. Each rule the walked use cases need has a named owner: profile choice (the manager, from the run's record), collaboration exclusion (`RunningAgents`), app-run ownership and visibility (the bound late host over the platform's run owners), deletion liveness (the catalogs), and the Stop route (`terminate…` vs `…AsOwner` by name). The standalone bind is a composition step, not a rule (AR-013).
- **§11 search.** I reran it over the constructor inputs it lists. The remaining optional collaborators are the `getInstance`/`new X(memoryDir)` defaults and `orgContainers?`. Both resolve to the same process owner or directory, so no rule is skipped.

## Material Premise Validation

None new. MP-001 to MP-003 are carried.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

### AR-013: The standalone host's composition order does not name binding its late application host

- Type: Design Impact (statement). Severity: `Low`. Category 11.
- Protects: UC-022 and UC-003 (REQ-010, AC-010). Within Approved Scope. Changes approved behavior: No.
- Problem:
  - SR-006 has the standalone host build "one late application host … as the studio does". Its walk row for UC-022 (`use-case-spines.md:521`) reads "same composition; attach in the build; recover after listen", and the Dependency Rules (`design-spec.md:411`) list the host's construction and readers.
  - Nowhere does the design state that this host calls `bind(applicationRuntime.hostManagement)` after `buildApplicationPlatformRuntime` (`start-standalone-application-host.ts:294`) and before listen, or that it releases the binding on close. The studio does both: it binds at `build-studio-server.ts:387`.
  - The late host answers "no app owns it" while unbound (`late-application-host.ts:34-35`). If the bind is left out, the new required inputs would again refuse nothing in this host, without any error.
- Required update: add the bind (and its release on close) to the standalone host's composition order and to the UC-022 walk row. The planned refusal test already checks it.
- Why proportionate: one line in two places. The required input is in place, and only its connection step is implicit.
- Recipient: Implementation Engineer may apply it directly. It is named in the handoff, and the Solution Designer is informed.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | carried from ARCH-REV-002 |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | carried from ARCH-REV-003 |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — (AR-010 resolved) |
| 5 | Dependency Graph And Direction | 10 | — (AR-011 resolved) |
| 6 | API / Interface / Query / Command Clarity | 10 | carried from ARCH-REV-003 |
| 7 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 8 | Separation of Concerns and File Placement | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | carried |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Design Actionability | 9 | AR-013 (Low) (AR-012 resolved) |

- Overall: `9.9/10` (11 categories, per the skill update `690f336`).
- No category is below 9.

## Classification

N/A (Pass). AR-013 is a Low statement point for the implementation handoff.

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`), with an informational notice to the Solution Designer.

## Residual Risks

- AR-013: the standalone host must bind and release its late host. The standalone refusal test is the check.
- App-team admission through the process scan must admit a valid real application team. The design's test list now uses a real package.
- Workspaces: creating the late host in the standalone host also gives its `WorkspaceManager` the app-folder visibility (`late-application-host.ts:32`), as in the studio. That is the intended parity, noted because it is new for this host.
- Carried: the merge is read, not built; team-run removal is not prototyped; FU-003 is Task autobyteus-82.

## Latest Authoritative Result

- Review Decision: `Pass`.
- Material-Premise Gate: `Pass`.
- Score: overall `9.9/10`. No category is below 9; category 11 is at 9 (AR-013, Low).
- Notes: round 4 (`ARCH-REV-004`) of SR-006. AR-010, AR-011 and AR-012 are resolved. The package is ready for implementation, including the run-service, publisher and composition parts that were held.
