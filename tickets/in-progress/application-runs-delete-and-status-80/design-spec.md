# Design Spec

autobyteus-80 — an application deletes the runs it started; an application's runs show their real status; one run machinery runs the user's and the applications' runs.

## Solution And Approval Basis

- Current solution revision ID: `SR-011` (answers code review CRR-003 CR-004, under the updated Principle 11 "first, whether it is a need at all" and design-examples Case 12: the last `run-history` → `application-orchestration` edge, the producer projector, was a piece in the wrong module, not a need. The projector and `APPLICATION_EXECUTION_CONTEXT_KEY` move to `agent-execution/domain/application-execution-context.ts`, beside the run config that carries the context; `agent-execution` reads `ApplicationExecutionContext` from the contracts package instead of through `application-orchestration/domain/models.ts`. `run-history/**` and `agent-execution/**` import nothing from `application-orchestration/**`. File moves and import paths only; no runtime path changes)
- Earlier: `SR-010` (answers ARCH-REV-007 AR-017: SR-009's "`application-orchestration/domain` is a leaf" was false; the allowed edge is narrowed to the one file `run-history` reads, the producer projector, and the rest of `application-orchestration/**` is forbidden to `run-history`; imports checked with a parser, not a `^import` grep. No runtime path changes)
- Earlier: `SR-009` (answers ARCH-REV-006 Fail AR-016: the new `application-orchestration` ↔ `run-history` two-way dependency is cut by moving two declarations to their right owner: the live-ownership port to `runtime-management/domain/application-owned-run.ts`, and `ApplicationExecutionContext` read from `@autobyteus/application-sdk-contracts`; `application-orchestration/domain` recorded as a leaf module; forbidden row `run-history/**` → `application-orchestration/services/**`. Type moves and graph rows only; no runtime path changes)
- Earlier: `SR-008` (answers ARCH-REV-005 Fail: AR-014 the supervisor's `applicationHost` input typed from `runtime-management/domain` and `run-history`, never the composition root's `LateApplicationHost`, plus a forbidden row core → `compositions`; AR-015 the dependency graph names each end by path, records the kept `agent-execution` ↔ `run-history` two-way dependency (FU-004), declares the dependencies static imports do not show (FU-005), and names the `composeCollaboration` input `applicationHost` everywhere; no design decision changed)
- Earlier: `SR-007` (clarification after ARCH-REV-004 Pass: the late host's bind step in the composition order (AR-013, Low) and the planned dependency graph table the updated Principle 11 asks for; no design decision changed)
- Earlier: `SR-006` (SR-005 plus the answers to ARCH-REV-003 (Fail, Design Impact): AR-010 app-run visibility required in both history services and `composeCollaboration`, from the one late application host in both hosts; AR-011 the run rows move to `run-history`; AR-012 principle numbers. Also the updated skill: the use cases are the requirements doc's `UC-001…UC-024` (the design's U1…U22 renamed), and the mistake is recorded in `DESIGN.md` "Anti-patterns from this repository". No behavior change.)
- Earlier: `SR-005` (SR-004, which passed ARCH-REV-002, plus a design-only revision: the run services and the publisher exist once, the application policy instances and `APPLICATION_HOST_STANDALONE_RUNS` are removed (Principles 8 and 13, `use-case-spines.md` §10); ARCH-REV-002's Low findings AR-006…AR-009 answered. No requirement change.)
- Earlier: `SR-004` (SR-003 plus the design self-check of 2026-12-09, `use-case-spines.md` §8, and the answers to architecture review ARCH-REV-001 AR-001…AR-005, `use-case-spines.md` §9; requirements wording aligned for AC-006, AC-014, SCN-010, no behavior change)
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-004, with SR-006's evidence-only Use Cases table (UC-001…UC-024; no behavior change) (BEH-001…007, REQ-001…011, AC-001…018, SCN-001…014, DEC-001…003, DEC-005…008). REQ-001…009: Solution Designer within the direction (SR-001, user informed 2026-12-09). REQ-010/011: the user's decision DEC-007 and his go-ahead on 2026-12-09 ("Go ahead with the merge design"); written and approved by the Solution Designer within that decision, user informed.
- Behavior-defining supplements and their approval references: none. `use-case-spines.md` is a design supplement (spines, ownership, mapping, validation), not behavior.
- User approval of the design, when the direction requires it: `Not required`. DEC-004 (release order) decided by the Solution Designer on the user's delegation (2026-12-09): platform merge → AutoByteus beta → SDK 0.1.3 on npm → Lead Radar merged on `main`; no Lead Radar release; the beta and the npm publish each confirmed with the user right before they happen.
- Design status: `Ready`
- Canonical investigation-notes path: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md` (A-01…A-28; second and third passes; probes SD-01, SD-02)
- Authorities read (design reading gate; 2026-12-09, reread for SR-003, and the updated `design-principles.md` (Principles 2, 3, 4, 14, 18, 19), `design-examples.md` (Example 12, Patterns 8-11), `design-spec-template.md` and `SKILL.md` for SR-004; the renumbered `design-principles.md` in full (Principles 1–19, in particular 8 "empty indirection; a component whose rules branch on which side it runs in holds two roles" and 13 "no behavior by absence"), `design-examples.md` and `design-spec-template.md` again for SR-005; for SR-006 the updated `SKILL.md`, `design-principles.md` (renumbered; citations in this spec use it), `design-spec-template.md`, `requirements-doc-template.md`; `architecture-design.md` was removed from the skill): `.claude/skills/solution-designer/references/architecture-design.md`, `.claude/skills/solution-designer/references/design-principles.md`, `DESIGN.md` (repository root; rules 4, 5, 9, 11, 13 apply), Lead Radar `DESIGN.md`, `GLOSSARY.md` (application section), `docs/custom-application-development.md`, `RELEASE.md` "Application SDK packages (npm)".
- Project design-principle conflicts with the general principles, or discrepancies: one discrepancy recorded: earlier tickets wrote "General-process and application run managers/sessions remain intentionally distinct" and "Do not merge managers" into their requirements (`universal-application-framework-latest-personal-integration`, `application-execution-scope-boundary-hardening`). Those were ticket scopes, not project rules (DESIGN.md has no such rule); this ticket's DEC-007 supersedes them, and the architecture boundary test that encodes them is rewritten (Removal plan).

## Current-State Read

**One root cause for the status bug.** Since July 2026 (`247795f5f4`, the dual-host foundation) the application platform builds its own copy of the run machinery: an `AgentRunManager`, an `AgentTeamRunManager` and about 25 more owners over the same memory folder (`application-execution-scope-kernel-builder.ts:80-330`). The studio's run view, status projection, team view, run status feed and delete check ask the process managers only (A-01…A-09), so an app's run shows "Offline" and frozen (SD-01). The same blindness hits file changes, team messages, background tasks, the workspace removal guard and run events (investigation third pass, readers of live runs). The original reason for the copy (run apps without a studio) no longer requires it: the standalone host now builds the studio's General run supervisor too (`start-standalone-application-host.ts:245-290`). Later tickets hardened the split instead of revisiting it; the bugs they fixed (BEH-012, BEH-013 of the framework integration) were caused by it.

**What the copy really gives.** Two real guarantees: an app's run never gets the node's integrations and gets the app's tools (the copy's backend factories are built with `integrationRunAccess: null`, `applicationAgentTools`), and the app platform can stop all its runs at once. The rest are per-run rules: only the hand-over notice, never a collaboration root, teams keep their members, artifacts go to the app. Every app run already records who started it (`applicationExecutionContext` on its config and metadata; `applicationBinding` on a team tree), so these rules can be chosen per run from that record.

**Deletion (unchanged from SR-002).** The SDK cannot delete; the user's delete refuses an app's run; the removal behind the user's delete is complete and reusable (A-11, A-12, A-17; SD-02).

Constraints: no contract version change (DEC-003); the read-only rules of autobyteus-732 REQ-011 stay; the Runs list keeps refusing app runs (DEC-001); REQ-011 keeps app runs outside the user's collaboration.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale and supporting evidence: the run creation path of every run (manager, registry, resource manager), the team manager's following rule, the application platform's execution scope (kernel builder replaced by a profile builder), both host compositions, one collaboration exclusion rule (`RunningAgents`, asked by cross-run delivery, the peer receiver, the run-ID router and the busy-run recorder), the binding-recovery ordering invariant, the publication service, the studio's observation of app runs (stream handler, follower, team handler, run status), and SR-002's deletion across server, SDK, web, docs and Lead Radar. About 45 server files changed, 2 added, 1 removed, plus tests; Lead Radar as SR-002.
- Architectural risk: `High`
- Risk rationale and supporting evidence: an ownership change in the core run machinery shared by every run; a security boundary (integrations) moved from "which copy" to "which profile"; a published SDK capability; a destructive cross-database operation.
- Escalation trigger if implementation or validation discovers new impact: an app run activated with the General profile or a user run with the Application profile; any app run reachable by a user agent by run ID or recorded for restart resume; a reader of live runs not classified in `use-case-spines.md` section 4 that changes behavior for app runs; a need to change a contract version; a team removal that leaves member data.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| SD-01 probe | `probes/sd01-application-run-status.e2e.test.ts` | Working app run: stream `offline`, no frames | Status fixed by the one machinery + app-run session | None |
| SD-02 prototype | `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` | User's removal serves an app run; record deletion; idempotent | DS-004 | Team removal not exercised |
| A-01…A-09 | investigation notes | Every studio live-state path asks the process owners | One machinery | None |
| A-21…A-28, second/third pass | investigation notes | Profile-specific pieces are exactly factories, MCP authority, relay, notices (agent) and the membership rule (team); the run records who started it | Run execution profile, chosen from the record | None (UNK-003 answered by the fourth pass) |
| Git history | `247795f5f4`, `54eaac53a6`, framework integration ticket | Why the copy exists; it is no longer needed for the standalone host | DEC-007 holds | None |
| Readers of live runs (25 files) | third pass | Classified: see app runs / must exclude / neutral | Two exclusion rules + planner rule | None |
| A-11, A-12, A-15…A-20 | investigation notes | Deletion facts | DS-004 | None |
| Fourth pass (review AR-002) | `cross-run-message-delivery.ts:247-258`, `running-agents.ts:27-40`, `running-agents-composition.ts:29-33`, `remote-message-receiver.ts:104`, `busy-run-recorder.ts:85-92` | After the merge cross-run and peer messages reach app team members through `RunningAgents` before the router's last step; indirect readers classified | One owner of the collaboration exclusion: `RunningAgents` | None |
| Fourth pass (review AR-003) | `application-orchestration-recovery-service.ts:88-111`, `agent-run-service.ts:207-218`, `server-runtime.ts:249`, `start-standalone-application-host.ts:332` | Binding recovery restores open bindings' runs at startup; a restore error orphans the binding silently | Attach-before-recovery invariant, tested in both hosts | None |

## Intended Change

Run every agent and team run on one run machinery. The run machinery keeps two **run execution profiles**: General (the user's runs, as today) and Application (attached by the application platform, built with the app's tools and no integrations). The manager picks a run's profile from the run's own record every time it activates the run. The application platform keeps its narrow port, its admission of new runs and its profile's lifecycle (stop its runs, close its sessions, detach), but builds no managers, no run services and no publisher: it uses the process's one `AgentRunService`, `TeamRunService` and `PublishedArtifactPublicationService`, handed to it in `ApplicationRunAccess` by the process run supervisor. The app's Stop of its own run calls the run services' owner's terminate (`terminateAgentRunAsOwner`, `terminateTeamRunAsOwner`); everyone else calls the routed terminate, which sends an installed app's run to its host. With all runs in one place, the studio sees app runs; app sessions stay read-only and follow their run by its stream sequence. Add `agentExecution.delete(bindingId)` to the SDK and Lead Radar's delete, as SR-002.

## Change Scope (Mandatory)

- In scope: UC-001…UC-024 (requirements doc, Use Cases; Scope Guardrail). Areas: agent run manager, activation registry, resource manager, team membership planner, process run supervisor (renamed), run services (one instance each, owner's terminate; SR-005), standalone run ports (stub removed), application execution scope and its profile builder, shutdown coordinator, both host compositions, runtime status composition, restart-resume recorder, global run-ID router, publication service and relay, studio observation of app runs (stream handler, follower, team handler, run status), deletion (history services, host, stores, feed, protocol, worker, SDK, web), docs, glossary, Lead Radar delete.
- Derived consumers (Principle 14), when a shared structure changes:
  - `AgentRunManager` live-run set now holds app runs. Every reader is classified in `use-case-spines.md` §4 / investigation third pass: see app runs (status projection, team live projection, team history, team communication projection, file change projection, artifact projection, background task view, workspace removal guard, runtime count, follower, run events) — no change needed or a deliberate correction; must exclude (node collaboration: cross-run delivery, peer receiver, run-ID router's direct post, running-agents listing, running-run recorder, busy-run recorder) — one rule in `RunningAgents`, which the others ask; team definition listener — planner rule; neutral (root port resolver, outgoing files, notice publication, and the readers reached only with an identity a deciding path chose: `CollaborationRootResolver`, collaborator ports, Task status, Org team trees, Model Routing switcher). Indirect readers through `TeamRunService`/`RunningAgents`/`CollaborationRootResolver`/`placeOf`: investigation fourth pass.
  - `AgentRunManagerOptions` changes shape: constructed in the process run supervisor only (and tests).
  - `RunningApplication.agentActivityRevision` (feed): read only by the web's `runningApplicationsStore.revisionOf`; `ApplicationAgentExecution.delete` (SDK): new member of a published type, called only by apps (Data Contract).
  - `RunningAgents.statusesOf` leaves app runs out: read by `rootOf`, the listing and the running-run recorder (all collaboration; none needs app runs).
  - `ApplicationPlatformRuntime.hostManagement.activeAgentRuns` removed: read only by `agent-runtime-status-composition.ts:47`.
- Deliberately left alone: per-app stop (bindings), binding recovery, the app's stream source behavior, the user's own delete and its refusal (DEC-001), archive, app removal, the read-only rules, `StudioRunModelConfigService`, MCP session registry and route, Org machinery, listing `requires` (FU-001), Lead Radar's schema.
- Follow-ups: FU-001 (existing), FU-002 (reviewer, dead accessor), FU-004 (the `agent-execution` ↔ `run-history` two-way dependency, SR-008), FU-005 (`WorkspaceManager` lists every folder when no visibility is registered, SR-008), FU-003 (reviewer, urgent security: an app's run can message the user's agents by run ID; sent 2026-12-09, Task autobyteus-82). None new in SR-005.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC | Trigger Or Contract | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-003, REQ-004; AC-001…004 | Lead Radar Delete | No delete | Search, rows, run deleted | DS-003 → DS-004 |
| BEH-002 | Contract | REQ-001, 002, 009; AC-005, 006, 011 | `agentExecution.delete` | No method | Deletes the caller's binding and runs | DS-004 |
| BEH-003 | User | REQ-008; AC-010 | Runs list Delete of an app run | Refused | Refused; message points to the app | unchanged path; message |
| BEH-004 | User | REQ-005, 007; AC-007, 009 | App run view | Offline, frozen | Real status, live, read-only | DS-001 |
| BEH-005 | User | REQ-006; AC-008 | Runs list | Grey dots | Real status | DS-002 |
| BEH-006 | User | REQ-006; AC-008 | App team view; team rows | Offline | Live | DS-005, DS-021 |
| BEH-007 | User | REQ-001; AC-001, 005 | Agent activity | Lists every binding | Deleted binding leaves | DS-004 → DS-006 |
| UC-006…UC-019, UC-022, UC-024 (machinery) | Contract / Operational | REQ-010, 011; AC-012…018 | App start, tools, artifacts, input/restore, Stop, app stop, platform stop, restart, run-ID messages, definition change, standalone host | Separate copy | One machinery, same outcomes | DS-007…DS-024 |

Decision note on BEH-003 (SR-002, unchanged): message "This run belongs to {app}. Delete it in {app}, or remove the application to delete its runs." (`application-run-visibility.ts`).

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `use-case-spines.md` | Every use case's spine, ownership across spines, overlap check, dependencies, owner→file mapping, validation (works / cleaner) | UC-001…UC-024, DS-001…025 | The design's spine and ownership authority; this spec summarizes and decides | Current (SR-005) |
| `probes/sd01-application-run-status.e2e.test.ts` | Status reproduction | AC-007 | Becomes a server test | Current |
| `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` | Deletion prototype | AC-001, 005 | Validates DS-004 | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Refactor` (run machinery) plus `Larger Requirement` (deletion, status).
- Current design issue found: `Yes`.
- Structural triggers that fire:
  - *Duplicated owners of one concern* (10, 14): two managers, two lifecycle services, two file-change owners, two catalogs, two stores over one folder. Response: one each; the profile holds only what differs.
  - *Behavior decided by placement* (8): today a run's rules are decided by which copy a caller used. Response: an explicit rule, `profileKindOf(config)`, in the manager, from the run's own record.
  - *Several kinds* (1): agent/team, user/app, standalone/member, new/restore, two hosts. Response: each traced in `use-case-spines.md` §3.
  - *Readers of a changed structure* (14): the live-run set now holds app runs. Response: 25 direct readers and the indirect ones (through `TeamRunService`, `RunningAgents`, `CollaborationRootResolver`, `placeOf`) classified; one collaboration rule (`RunningAgents`) and the planner rule.
  - *Late connection* (13): the Application profile attaches after the supervisor exists. Response: conditions in Dependency Rules; a missing profile throws.
  - *Silent fallbacks* (13): the publication service's `?? createGeneralProcess…`/`getInstance` fallbacks. Response: required dependencies, one instance (touched file; SR-005).
  - *Data contract* (3): SR-002's SDK method, protocol operation, feed field, Lead Radar command; the profile is in-memory and derived, recorded in `use-case-spines.md` §2.
  - *Name with a second meaning* (9): `GeneralProcessRunSupervisor` will own both profiles while "general" names one profile. Response: rename to `ProcessRunSupervisor`.
  - *Behavior by absence; one component in two roles* (8, 13; found by SR-005's reading of the renumbered principles): SR-004 kept two instances of `AgentRunService`/`TeamRunService` whose only difference was that the application one was built **without** the optional `peerRunOf`/`applicationRunOf` (`agent-run-service.ts:149-150,155,162`, `team-run-service.ts:142-143,308,311`: `?.(runId) ?? null`) and with the stub `APPLICATION_HOST_STANDALONE_RUNS` (`standalone-run-ports.ts:80-87`), which answers "not eligible" for every run, a second copy of the eligibility rule the root manager already applies from the run's record (`standalone-agent-run-eligibility.ts:8-9`; `standalone-agent-run-root-manager.ts:140,161,219,241,341`). The routing was decided by which instance a caller held, and an instance missing a collaborator behaved differently. The same held for the publisher (`published-artifact-publication-service.ts:61-90`: every dependency optional with a process fallback; two instances differing only by the relay). Response: one instance of each; `peerRunOf` and `applicationRunOf` required; the two callers' intents made explicit by name (routed `terminateAgentRun` for any caller, `terminateAgentRunAsOwner` for the owner, the app's scope); the stub removed; one publisher that takes the relay from the run's profile. `use-case-spines.md` §10. SR-006 (AR-010): the same smell in the history services: `applicationRunVisibility?` read with `?.requireDeletable` / `?? null` (`agent-run-history-service.ts:82-85,202,206,271`; `team-run-history-service.ts:71-73,90-91,137,141`), passed by the studio only (`build-studio-server.ts:361`; `collaboration-composition.ts:198,358,363`; `general-process-run-supervisor.ts:399`), so the standalone host's agent history did not refuse app runs. Response: required in both services and in `composeCollaboration`.
- Deliberate deviations: none (SR-005). Superseded SR-004 deviation, kept for history: "two instances of `AgentRunService` and of `TeamRunService` (studio policy, application policy) over the one machinery. Reason: the studio instance routes an installed app's run to the app's host (`agent-run-service.ts:161-164`); the app is the owner and must not be routed to itself (it would loop), and it is never a root (`APPLICATION_HOST_STANDALONE_RUNS`). The instances hold no state of their own (investigation third pass), so no fact is owned twice; splitting the class into an entry and a core would add a layer for one routing branch. The same holds for two `PublishedArtifactPublicationService` instances, one per MCP session authority (each authority's sessions get their publisher as a capability; the Application one relays to the app for a run that is no longer live, `published-artifact-publication-service.ts:198`); they share the one registry and the process projection and snapshot stores, and write disjoint runs. The run service instances are all built by the process run supervisor; the General publisher by the supervisor, the Application publisher by the profile builder as part of the profile it attaches, because it carries the app's relay (self-check, `use-case-spines.md` §8)." Why it did not hold: the loop exists only if the owner calls the routed terminate, which an explicit owner's terminate avoids without a second instance; "never a root" is already decided by the run's record, so the stub repeated a rule; and the publisher's relay choice is already decided by the run's record (`published-artifact-publication-service.ts:198`), so a second publisher only carried a second copy of the relay reference.
- Architecture review round 2 (ARCH-REV-002, Pass, score 9.6; SR-005 answers): AR-006 `ApplicationRunAccess` members restated exactly (Dependency Rules), and the profile builder no longer builds a publisher, so it needs no stores; the platform receives run rows built by the supervisor, not catalog services; AR-007 three stale statements corrected; AR-008 `RunningAgents`' read named `executionProfileKindOf(agentRunId)`, `profileKindOf(config)` kept for the rule; AR-009 SCN-014 is use case UC-024 with its spine, walk and test.
- Root cause classification: `Boundary Or Ownership Issue` (duplicated run machinery; the studio's views own "what is live" but know one copy) and a missing capability (deletion).
- Refactor needed now: `Yes` (DEC-007).
- Evidence: A-01…A-28; third pass; `use-case-spines.md` §7.
- Design response: profiles in one machinery; spines DS-001…DS-024.
- Architecture review round 1 (ARCH-REV-001, Fail; SR-004 answers): AR-001 deletion design carried into this spec; AR-002 the collaboration exclusion has one owner, `RunningAgents`; AR-003 binding recovery named, attach-before-recovery invariant and test; AR-004 another app's binding ID resolves as unknown; AR-005 investigation inventory completed.
- Self-check of this design (SR-004, on paper; nothing built or run): each spine traced end to end against its owners, each concern checked for a single owner, removal list checked against the code. Eight findings, all corrected here and in `use-case-spines.md` §8: (1) app admission had two owners → the scope's gate only; (2) the profile kind was derived again in the coordinator, recorder and router → the manager stamps `executionProfileKind` once, the others read it; (3) run services built in two places → the supervisor builds them all, the platform gets `ApplicationRunAccess`; (4) `listActiveRuns(kind)` and `closeActivationAdmission(kind)` → not added; (5) spines with two owners → split (DS-005/DS-021, DS-020/DS-022), DS-013's owner is the host; (6) two publication instances not recorded as a deviation → recorded above; (7) removal list missed the publication service's General helpers, the scope's own stores and its build-input fields → added; (8) claims about team messages and file changes overstated (they fall back to saved data) → corrected.
- Refactor rationale: DESIGN.md rule 4 (preserve guarantees, not machinery): the guarantees (no integrations for apps, stop of app runs) are kept by the profile and the scope; the copy is removed.
- Intentional deferrals and residual risk: none for the collaboration rule (UNK-003 answered by reading: not reachable today, reachable after the merge without the rule); the before/after tests prove it.

## Terminology

- **Run execution profile** (new, internal): the rules a run runs with: its runtime backend factories (with or without integrations, with or without app tools), its Agent Tools MCP session authority, its artifact relay, its platform notices. Two profiles: **General** (the user's runs) and **Application** (runs an application started). Chosen from the run's own record (`applicationExecutionContext`), never by the caller.
- **Process run supervisor** (renamed from General process run supervisor): owns the process's one run machinery and the General profile.
- **Application's run** (existing): a run an installed application started, or a member of its team (`applicationRunOf`, ownership now). Distinct from "started by an application" (the run's record, forever).
- SR-002's terms stay: **Delete a binding**, **Agent activity revision**. `NodeLiveRuns` (SR-002) is dropped.
- Glossary (`GLOSSARY.md`, application section): adds **Deleting an application's run** and the Agent activity note (SR-002). "Run execution profile" is internal, not a product word: not added. `GLOSSARY.md` has no entry that describes a separate execution scope (checked), so no rewording there.

## Legacy Removal Policy (Mandatory)

- Obsolete paths removed: the application scope's copy of the run machinery (kernel builder), `NO_TEAM_DEFINITION_FOLLOWING`, the General stub relay, the app runtime-count add-on, the publication service's silent fallbacks, SR-002's `NodeLiveRuns` (never built).
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section (deletion, carried from SR-002); the SDK type in `autobyteus-application-sdk-contracts/src/index.ts`; the developer guide documents it; `use-case-spines.md` §2 (the facts the merge reads and the in-memory profile).
- Shown to the user: the next message to the user leads with the profile (what decides it, its fields) and the deletion contract that stays.

Deletion (SR-002's contract, unchanged):

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ApplicationAgentExecution.delete(bindingId)` | SDK: app backend → node (context capability) | `bindingId: string` | The calling app's binding to delete (from `startAgent`, `get`, `list`, `findByLaunchRequestId`) | App backend | Orchestration host |
| its result | node → app backend | `Promise<void>` | Resolves when the app has no binding with that ID (deleted now, or none); rejects with an `Error` whose message says why the run could not be deleted (still stopping, a delegated run works, storage failure) | Orchestration host | App backend (Lead Radar: shows the message) |
| Engine protocol request | worker → engine host (`ApplicationWorkerContextCapabilityInput`) | `{ capability: "agentExecution", operation: "delete", input: { bindingId } }` | As above | Worker context factory | Capability handler |
| Engine protocol response | engine host → worker | `null` | Completion; errors travel as today's capability errors | Capability handler | Worker context factory |
| `RunningApplication.agentActivityRevision` | node → web (`/ws/applications/running`) | `number` | Changes when the app's Agent activity loses a row other than by a working change; starts at 0 per node start | `RunningApplicationsFeed` | web `runningApplicationsStore.revisionOf` |
| Lead Radar command `deleteSearch` | page → Lead Radar backend | input `{ searchId: string }`; result `null` | Delete one search with everything it stored and its run | Lead Radar page | `SearchDeletionService` |
| Lead Radar notification `search-changed` (existing) | backend → page | `{ searchId }` | Re-read; the page drops a deleted search | `SearchDeletionService` | page |
| Error frame on an app-run session (existing frame type) | node → web (run view / team view socket) | `code: "RUN_OWNED_BY_APPLICATION"`, message "This run belongs to {app}; it is read-only here." | A command was sent to an application's run from the studio; nothing happened | `AgentStreamHandler`, `AgentTeamStreamHandler` | web (shows the message) |

Merge (no stored change; read facts and the in-memory profile):

| Record | Field | Meaning | Written By | Read By (new readers in bold) |
| --- | --- | --- | --- | --- |
| agent run config / metadata | `applicationExecutionContext` | started for an app's binding; fixed for the run's life | provisioning; team callbacks for members | **manager (profile, once)**, relay, tools catalog, eligibility, publication |
| team execution tree | `applicationBinding` | team belongs to an app's binding | team launch | **membership planner**, **app stop listing**, team callbacks |
| `AgentRun` (memory) | `executionProfileKind` | the profile the manager chose for this run; never changes | manager, at construction | **shutdown coordinator**, **`RunningAgents`** (which the router and busy-run recorder ask) |
| `AgentRunExecutionProfile` (memory) | `kind`, `backendFactories`, `runSessions`, `artifactRelay`, `inputPreface`, `lifecycleObserver` | see `use-case-spines.md` §2 | process run supervisor (General), application profile builder (Application) | manager, resource manager |

- Identities and relationships (deletion): an app's binding (`binding_id`, unique; `launch_request_id` unique per app = Lead Radar's search ID) names one agent run (`agent_run_id`) or one team run (`team_run_id`) with member runs; the global lookup holds one row per run ID → (`application_id`, `binding_id`); journal rows refer to the binding by `launch_request_id`. The app owns its own rows that refer to the binding (Lead Radar: `searches.search_id` = launch request ID). The node never reads the app's rows.
- Identities and relationships (profile): one per kind per process; a live run refers to its profile through the resource record and its `executionProfileKind`; nothing stored refers to a profile.
- Invariants and lifecycle (profile): a run's profile kind is a function of its record and never changes; the Application profile exists from the app platform's attach (during the platform build, before binding recovery) to its close; while it is absent, an Application-kind activation throws.
- Invariants and lifecycle (deletion): a binding exists from `startAgent`/`startAgentTeam` until deleted; delete is allowed in every status (an open one is ended first). After a resolved delete: no binding, member, journal or lookup row of it; no history row, run folder, memory-search entry or ad-hoc Task of its runs; no live run of it.
- Deletion order, each step idempotent: **end the binding if open → remove its runs (history services' application entries; the catalogs refuse a run that is still live: `releaseForHistory`, `agent-run-history-catalog-service.ts:275`; `withInactiveHistoryMutation`, `team-run-history-catalog-service.ts:137,183`, which read the one managers after the merge) → delete its lookup rows → delete its binding, member and journal rows in one per-app transaction → tell the feed**. The binding rows go last, so a crash between steps leaves the binding findable and a repeated delete finishes the rest; deleting lookup rows before the binding means no lookup row is ever left without a binding a retry could find.
- Idempotence per step: ending a TERMINATED binding does nothing; removing an agent run that has no history row answers success (SD-02); an absent team run counts as deleted (`deleteApplicationTeamRun` answers success when the catalog reports "not found"); lookup and binding deletes are no-ops when nothing matches.
- Ownership (REQ-002, AC-006): the host looks the binding up only in the calling app's own database. Another app's binding ID is therefore exactly an unknown ID: nothing is found, nothing is deleted, and the call resolves, which is how "reported as not found" is met (the idempotent delete of REQ-001 cannot tell "never existed" from "someone else's", and must not reveal the second). A user run has no binding and cannot be named.
- Examples (profile): `use-case-spines.md` §2 (Lead Radar run → application; user run → general).
- Examples (deletion):
  - Lead Radar, finished search: `await context.agentExecution.delete("73f8ba35-…")` → resolves; rows gone (SD-02 shape: binding 1 row, members 0, journal 2, lookup 1).
  - Running search: same call; the node ends the binding (run stopped, `RUN_TERMINATED` appended), then removes; resolves.
  - Repeat / unknown / another app's ID: `delete("73f8ba35-…")` again → resolves, nothing changes.
  - Refusal: the run delegated to a run that still works → rejects `"This run can't be deleted while a run it delegated to is working (…)…"`; binding and run stay.
  - Feed: `{ applicationId: "lead-radar", state: "RUNNING", workingAgentCount: 0, agentActivityRevision: 3 }`.

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-007 agent | Provisioning writes context; manager reads it at activation | config | — | Yes (`agent-run-provisioning-service.ts:304`, `agent-run-manager.ts:141-160`) |
| SCN-007 team | Members' context from the tree's binding | tree | — | Yes (`team-flat-execution-callbacks.ts:91-99`) |
| SCN-010 restore | Metadata carries the context | metadata | — | Yes (`agent-run-provisioning-service.ts:127`, metadata store) |
| SCN-010 startup | Binding recovery restores open bindings' runs after the attach | binding rows, metadata | — | Yes (`application-orchestration-recovery-service.ts:88-111`; order `server-runtime.ts:249`, standalone host 332) |
| SCN-010 refusal | Restore of an app run with no Application profile attached | config | — | Throws (rule); recovery would orphan the binding, so the order is an invariant with a test |
| SCN-011 | `RunningAgents` reads the live run's stamp (cross-run, peer, router direct post) | `executionProfileKind` | — | Yes |
| SCN-012 | Planner reads the tree | tree | — | Yes (`team-membership-planner.ts:47`) |
| SCN-014 | Removed app's run continued: record still says application | metadata | — | Yes (DEC-008) |
| SCN-001 (ended search) | Lead Radar finds the binding by search ID, calls `delete` | binding by `launch_request_id` | — | Yes |
| SCN-001 | Host removes the agent run | history row, folder | row, folder, Tasks, memory-search entry removed | Yes (SD-02) |
| SCN-001 | Host deletes lookup, binding, members, journal | — | rows deleted | Yes (SD-02) |
| SCN-001 | Lead Radar deletes its rows in one transaction, notifies | — | app rows | Yes (SD-02 by SQL) |
| SCN-002 (running) | Host ends the binding first (existing `endBinding`); the removal refuses while the run is still stopping (catalog liveness over the one managers) → reject, retry completes | live runs | binding TERMINATED, journal event | Yes |
| SCN-002 | A late `RUN_TERMINATED` delivery or stream signal reaches Lead Radar after its rows are gone | — | conditional UPDATE changes nothing (A-18) | Yes |
| SCN-001 (no run) | Search whose launch failed: no binding | `findByLaunchRequestId` → null | app rows only | Yes |
| SCN-003 retry | Second `delete` of the same ID | binding absent | nothing | Yes (SD-02: removal of an absent agent run answers success) |
| SCN-003 team | Team binding: remove team run (members inside its folder); absent team counts as deleted | team row | team removed | Yes (rule in DS-004) |
| SCN-003 refusal | Removal refused (work guard, storage error) | — | nothing more; binding kept | Yes |
| REQ-002 / AC-006 | App B passes app A's binding ID | B's database: none | nothing; resolves | Yes |
| BEH-007 | Agent activity loses the row | feed revision | revision +1 | Yes |
| SCN-004…006 (status) | Run view, Runs list, team view read the one managers; app sessions follow by sequence | live run, sequence | — | Yes (A-01…A-09 cause; SD-01 reproduction) |

- Checks run against real dependencies: SD-01, SD-02 on a built node; the merge's facts by reading (all writers and readers cited).
- Contract changes the validation caused: SR-002's result became `void` (nothing read a returned binding); the Agent activity revision was added after A-14 showed the panel would keep a deleted row. SR-003: the profile choice moved from "the caller passes it" (second pass idea) to "the manager reads the run's record" after the walk showed every activation already carries the record and a caller argument would be a second source of the same fact.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: run metadata, team trees (read only); binding, member, journal, lookup rows, run history, Lead Radar rows (deleted on request).
- Relevant change: none to any stored shape.
- Decision: `Not Affected`.
- Rationale: the merge reads existing fields; existing app runs have `applicationExecutionContext` since the field exists (it gates the relay and eligibility today). A run without it is a user run, as today. Rule 7: a run whose metadata cannot be read is contained as today.

## Use Cases (Mandatory)

Full table with spines: `use-case-spines.md` §3 (Principle 1); the use cases and their IDs are the requirements doc's (UC-001…UC-024).

| UC ID (requirements doc) | Actor / Trigger -> Outcome (including refusals) | Status | Related Requirement / Behavior |
| --- | --- | --- | --- |
| UC-006 | App `startAgent` → run with app tools, no integrations; refused while the platform quiesces/closed | Refactored | REQ-010 |
| UC-007 | App `startAgentTeam` → members with app rules; teammates message each other | Refactored | REQ-010 |
| UC-008 | App agent tool call → app tools, no integrations | Refactored | REQ-010 |
| UC-009 | App agent publishes → the app receives it | Refactored | REQ-010 |
| UC-010 | App input / node start → run restored idle with app rules, binding ATTACHED; refused without the Application profile | Refactored | REQ-010 (AC-014) |
| UC-011 | App or user stops an app run → ended, binding TERMINATED | Refactored | REQ-010 |
| UC-012 | User stops one app → only its runs end | Passing through | REQ-010 |
| UC-013 | Platform stop → all app runs end, user runs keep running | Refactored | REQ-010 |
| UC-014 | User's own run → General rules | Refactored | REQ-010 |
| UC-015 | Definition change → user teams follow, app teams keep members | Refactored | REQ-010 |
| UC-016 | Restart → reminders/resume for user runs only | Refactored | REQ-011 |
| UC-017 | User agent or peer messages a run by ID / lists running agents → app run "not running", not listed | Refactored | REQ-011 (AC-015) |
| UC-018 | Runtime update waits for app agents | Refactored | REQ-010 |
| UC-019 | Workspace removal blocked by an app run using it | Changed | REQ-010 |
| UC-004 | User opens an app run → real status, live, read-only; commands refused | Changed | BEH-004 |
| UC-020 | Runs list status of an app run | Changed | BEH-005 |
| UC-021 | App team view and team rows; commands refused | Changed | BEH-006 |
| UC-001 | Lead Radar Delete → search and run gone; error shown when refused | New | BEH-001 |
| UC-002 | App `delete(bindingId)` → binding and runs gone, Agent activity told; unknown/other app's ID resolves; refused while live or a delegated run works | New | BEH-002, BEH-007 |
| UC-022 | Standalone host runs an app | Refactored | REQ-010 |
| UC-003 | User Deletes an app's run in the Runs list → refused, message points to the app | Changed (message) | BEH-003 |
| UC-023 | User deletes/archives his own run → refused while live | Passing through | — |
| UC-024 | User continues a run of an app he removed (Runs list → run view → send) → the run is restored with the Application rules from its record (no integrations; not reachable by the node's collaboration); refused with `ApplicationExecutionUnavailableError` if the Application profile is not attached | Changed (today it gets the user's integrations) | REQ-010 (SCN-014, DEC-008) |

**Area:** `use-case-spines.md` §4.1; the change inventory over the whole area is §6 there.

## Data-Flow Spine Inventory

Full chains, owners and validation: `use-case-spines.md` §3. Inventory:

| Spine ID | Scope | Behavior / Use Case | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-004 (UC-004) | Run view opens an app run | Live frames until it ends | `AgentStreamHandler` | Status bug |
| DS-002 | Primary | BEH-005 (UC-020) | Runs list holds a run | Real status frames | `RunStatusService` | Runs list dots |
| DS-003 | Primary | BEH-001 (UC-001) | Lead Radar Delete | Search and run gone | `SearchDeletionService` | User request |
| DS-004 | Primary | BEH-002, 007 (UC-002) | `agentExecution.delete` | Binding and runs gone | `ApplicationOrchestrationHostService` | Capability |
| DS-005 | Primary | BEH-006 (UC-021) | Team view opens an app team | Live team view, commands refused | `TeamViewSession` | Team apps |
| DS-021 | Primary | BEH-005, 006 (UC-021) | Runs list lists team rows | Team row active with member statuses | `TeamRunHistoryService` | Team apps |
| DS-006 | Return-Event | BEH-007 | Delete done | Agent activity re-reads | `RunningApplicationsFeed` | Stale row |
| DS-007 | Primary | UC-006 | App `startAgent` | Run live with app rules | `AgentRunManager` (profile rule) | Every app run |
| DS-008 | Primary | UC-007 | App `startAgentTeam` | Team live, members with app rules | `AgentTeamRunManager` | Team apps |
| DS-009 | Bounded local | UC-007 | Member `send_message_to` teammate | Teammate input | `RootTeamRun` | Preserved |
| DS-010 | Secondary | UC-008 | Tool call | App tool / no integration | factory of the run's profile | Security |
| DS-011 | Return-Event | UC-009 | Artifact published | App receives it | Application profile relay | Preserved |
| DS-012 | Primary | UC-010 | App input; binding recovery at startup | Run restored with app rules; binding stays ATTACHED | `AgentRunManager` (restore); `ApplicationOrchestrationRecoveryService` (startup) | Restart |
| DS-013 | Primary | UC-011 | Stop of an app run | Run ended, binding terminated | `ApplicationOrchestrationHostService` | Preserved |
| DS-014 | Primary | UC-012 | Stop one app | Its runs end | `ApplicationRunControlService` | Preserved |
| DS-015 | Primary | UC-013 | Platform stop | All app runs end; user runs untouched | `ApplicationExecutionScope` | Stop-all guarantee |
| DS-016 | Primary | UC-014 | User run | General rules | `AgentRunManager` | Regression guard |
| DS-017 | Primary | UC-015 | Definition change | User teams follow, app teams keep | `TeamMembershipPlanner` | Preserved |
| DS-018 | Primary | UC-016 | Shutdown/restart | Only user runs reminded/resumed | `BusyRunRecorder` (asks `RunningAgents`) | REQ-011 |
| DS-019 | Primary | UC-017 | Run-ID message (local or peer) | App run not reachable | `RunningAgents` (rule); router, cross-run delivery, peer receiver ask it | REQ-011 |
| DS-020 | Primary | UC-018 | Runtime update | Waits for app agents too | runtime status composition | Preserved |
| DS-022 | Primary | UC-019 | Workspace removal | Blocked by an app run using it | `WorkspaceRemovalGuard` | Corrected |
| DS-023 | Primary | UC-003 | Runs list Delete of an app run | Refused with the new message | `AgentRunHistoryService` / `TeamRunHistoryService` | BEH-003 |
| DS-025 | Primary | UC-024 | Studio input to a removed app's stopped run | Run restored with the Application rules | `AgentRunManager` (profile rule) | SCN-014 security boundary |
| DS-024 | Primary | UC-023 | User deletes/archives own run | Refused while live, else removed | history catalogs (`releaseForHistory`, `withInactiveHistoryMutation`) | Passing through; same check serves UC-002 |

## Primary Execution Spine(s)

- DS-007: `App backend → capability handler → ApplicationOrchestrationHostService.startAgent → ApplicationRunBindingLaunchService.startAgentRunBinding → ApplicationExecutionScope.createAgentRun → AgentRunService (the process's one) → AgentRunProvisioningService (writes applicationExecutionContext) → StandaloneAgentRunLifecycleService.activateRunAgent → AgentRunManager.beginActivation (profile = Application) → Application backend factory → AgentRunActivationRegistry publish → AgentRunResourceManager.attach(run, profile) → binding ATTACHED`
- DS-015: `ApplicationPlatformLifecycle.stop → ApplicationExecutionScope.quiesce (state QUIESCED: port refuses new runs, as today; authority blocks new sessions) → … → ApplicationExecutionScope.close → ApplicationExecutionShutdownCoordinator.stopApplicationRuns (live teams with applicationBinding, then live agents whose executionProfileKind is application) → authority close → detach the profile`
- DS-001: `Run view → AgentStreamHandler.connect → applicationRunOf → AgentRunService.getAgentRun (the one manager) → AgentStreamSequences.follow → session bound to the sequence (no input state) → … → stopped`
- DS-003: `Lead Radar page Delete → confirm() → command deleteSearch → SearchDeletionService.delete(searchId) → agentExecution.findByLaunchRequestId → agentExecution.delete(bindingId) [DS-004] → unwatchSearchRun → one BEGIN IMMEDIATE transaction deleting the search's rows → search-changed notification → page re-reads`
- DS-004: `App backend → worker context agentExecution.delete → engine protocol (agentExecution/delete) → capability handler → ApplicationOrchestrationHostService.deleteRunBinding(applicationId, bindingId) [binding looked up in the caller's database; absent → resolve] → endBinding if open → AgentRunHistoryService.deleteApplicationRun / TeamRunHistoryService.deleteApplicationTeamRun [catalog: live → refuse, the host rejects with that message] → ApplicationRunLookupStore.deleteBindingLookups → ApplicationRunBindingStore.deleteBinding (binding, members, journal) → RunningApplicationsFeed.agentActivityChanged(appId) → resolve`
- DS-012 (startup): `platform build attaches the Application profile → listen → recoverAfterListen → resumeApplication → attachBinding → observeAgentRunLifecycle → resolveAgentRun → AgentRunManager.beginActivation (restore, Application) → idle; binding ATTACHED`
- DS-019: `send_message_to(run ID) → router [own root?] → CrossRunMessageDelivery.route → deliverUnrelated → RunningAgents.rootOf [app runs left out] → null → router direct-post lane → RunningAgents.isOutsideCollaboration → "not running"`; peer: `RemoteMessageReceiver.acceptRunMessage → RunningAgents.rootOf → null → not running`
- DS-013 (app's Stop, SR-005): `App backend (terminate) → ApplicationOrchestrationHostService.terminateRunBinding → endRunBinding → ApplicationExecutionScope.terminateAgentRun → AgentRunService.terminateAgentRunAsOwner [no routing: the caller is the owner] → standaloneRuns.stopRoot [null: not eligible, by the run's record] → AgentRunManager.terminateAgentRun → catalog recordRunTerminated → binding TERMINATED`; user's Stop in the run view: `AgentRunService.terminateAgentRun [routed: peer? → its node; applicationRunOf? → owned.terminate() → host.terminateRunBinding → the app's spine above; else local]`
- DS-025 (SCN-014): `Run view of a removed app's run (applicationRunOf → null: ordinary history) → General session → send → AgentRunService.resolveAgentRun → restoreAgentRun → standaloneRuns [not eligible, by the record] → AgentRunManager.beginActivation → profileKindOf(config) = application → Application profile (attached by the running platform; else ApplicationExecutionUnavailableError) → no integrations; stamp application → RunningAgents leaves it out`
- Others: `use-case-spines.md` §3.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-007/008/012/016 | Every activation passes the one manager; it reads who started the run from the run's own config and builds it with that profile's factory and attachments. New, restored, standalone or member: same rule, same place. | run, profile | `AgentRunManager` | profile builder (app), composition (General) |
| DS-015 | The app platform stops admitting runs (its own gate, as today) and new sessions, stops its runs (teams first) from the shared managers by an explicit filter, then detaches its profile. | app runs, profile | `ApplicationExecutionScope` | shutdown coordinator |
| DS-017 | The planner keeps an app team's members (the copy hid app teams from the definition listener). | tree | planner | — |
| DS-018/019 | The node's collaboration (run-ID messages from this node or a peer, the running-agents listing, restart records) leaves an application's run out by one rule in `RunningAgents`; every path that turns a run ID into a target asks it. Inside an app's team, members still reach each other through their own root. | live run's stamp | `RunningAgents` | router, cross-run delivery, peer receiver, recorders |
| DS-012 | At startup the app platform's binding recovery restores open bindings' runs idle; the profile is attached before it in both hosts, so the restore gets the Application rules. | binding, run | recovery service / manager | ordering invariant |
| DS-001/002/005 | The studio finds app runs in the one managers. An app's agent run has no root, so its view and status follow its stream sequence; app sessions refuse commands. | session, sequence | stream handler / status entry / team session | `applicationRunOf`, follower |
| DS-003 | Lead Radar deletes the platform's run first, then its own rows in one transaction, so a failure never shows a search without its run; a retry completes. | search, binding | `SearchDeletionService` | confirm text, notification |
| DS-004 | The host owns the whole deletion sequence and calls each step: end an open binding (existing), remove its runs through the run-history removal (which refuses a run that is still live, as for the user's delete), delete lookup rows, delete the binding's rows, tell the feed. Each step is idempotent, so a repeated delete completes a partial one. | binding, runs | `ApplicationOrchestrationHostService` | history removal, stores, feed |
| DS-006 | After a delete the feed increments the app's `agentActivityRevision` and publishes; the web's revision changes and Agent activity re-reads. | feed entry | `RunningApplicationsFeed` | — |

## Spine Actors / Main-Line Nodes

`AgentRunManager`, `AgentRunActivationRegistry`, `AgentRunResourceManager`, `AgentTeamRunManager`, `TeamMembershipPlanner`, `StandaloneAgentRunLifecycleService`, `AgentRunService`/`TeamRunService` (one each), `ApplicationExecutionScope`, `ApplicationExecutionShutdownCoordinator`, `ApplicationOrchestrationHostService`, `ApplicationRunControlService`, `ApplicationOrchestrationRecoveryService`, `RunningAgents`, `BusyRunRecorder`, `GlobalAgentRunMessageRouter`, `CrossRunMessageDelivery`, `RemoteMessageReceiver`, `AgentStreamHandler`, `RunStatusService`, `TeamViewSession`, `AgentRunHistoryService`/`TeamRunHistoryService` (removal), `ApplicationRunBindingStore`, `ApplicationRunLookupStore`, `RunningApplicationsFeed`, Lead Radar `SearchDeletionService`.

## Ownership Map

Owner descriptions under Principle 6's headings (Decides, Holds or writes, Creates, Starts, Publishes to, Used by, Does not own), existing owners with file and line, modified owners as Now/After: `use-case-spines.md` §4.2. Decisions:

- `AgentRunManager` owns the profile rule and stamps its result on each run (`executionProfileKind`); it holds the General profile from construction and the Application profile between attach and detach. It has no per-profile admission (the scope owns app admission, as today).
- Process run supervisor builds the process's one `AgentRunService`, `TeamRunService` and `PublishedArtifactPublicationService` (all dependencies required, `peerRunOf` and `applicationRunOf` included) and the General profile; nothing else builds them.
- `AgentRunService`/`TeamRunService` own command routing by the caller's intent, stated in the method name: `terminateAgentRun`/`terminateTeamRun` route (peer run → its node; an installed app's run → the app's host; else local), for callers that may not own the run (studio, GraphQL, tools); `terminateAgentRunAsOwner`/`terminateTeamRunAsOwner` stop locally, called only by the run's owner, the app's scope (the host routes there). Root eligibility is not theirs: the standalone root manager decides it from the run's record.
- `AgentRunExecutionProfile` is data (no behavior); built by the process run supervisor (General) and by the application profile builder (Application).
- `ApplicationExecutionScope` owns the Application profile's lifecycle and the app platform's run port; it owns no live-run state.
- `TeamMembershipPlanner` owns "an application's team keeps its members".
- `RunningAgents` owns "an application's run is not running for the node's collaboration" (`isOutsideCollaboration`; `statusesOf` leaves such agents out). The router (before a direct post), cross-run delivery and the peer receiver (through `rootOf`), the listing and both recorders ask it; none of them decides it.
- `ApplicationOrchestrationRecoveryService` owns re-observing open bindings at startup (existing); it relies on the attach-before-recovery invariant.
- `AgentStreamHandler`: owns the session's mode: a General run (unchanged) or an application's run (observer: sequence-bound, no commands). `AgentTeamStreamHandler` refuses commands on an app team's session. `RunStatusEntry`: owns a held run's statuses; gains the application-run source.
- `ApplicationOrchestrationHostService`: owns the deletion sequence and the ownership check (the binding must be in the caller's database). It does not check liveness: the history catalogs own that for every delete (overlap check Pass 2).
- `AgentRunHistoryService` / `TeamRunHistoryService`: own a stored run's removal; two entries each (user: `deleteStoredRun`/`deleteStoredTeamRun`, with the owner refusal; application: `deleteApplicationRun`/`deleteApplicationTeamRun`, without it) share one private removal.
- `ApplicationRunBindingStore`, `ApplicationRunLookupStore`: own their rows' deletion.
- `RunningApplicationsFeed`: owns the Agent activity revision.
- Lead Radar `SearchDeletionService` (new): owns a search's deletion; `SearchRepository` (existing) gains the SQL.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `ApplicationExecutionScope` run port methods | the process's run services (owner's terminate), managers | the app platform's one entry into runs; admission while quiescing | live-run state, profile choice |
| Worker `agentExecution.delete`, capability `case "delete"`, Lead Radar `deleteSearch` entry | host / `SearchDeletionService` | SDK, protocol, backend exposure | any rule |

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `application-execution-scope-kernel-builder.ts` (383 lines) and its test | The copy of the run machinery | `application-execution-profile-builder.ts` + the one machinery | The scope's kernel type is replaced by the profile + `ApplicationRunAccess` |
| `NO_TEAM_DEFINITION_FOLLOWING` | Planner states the rule | `TeamMembershipPlanner.viewFor` returns null for an application-bound tree | — |
| `createGeneralProcessPublishedArtifactRelayService` (stub relay) | General profile has no relay | `artifactRelay: null` | — |
| `APPLICATION_HOST_STANDALONE_RUNS` (`standalone-run-ports.ts:74-87`) and its doc references (`agent-run-service.ts:119-122`) | A second copy of the eligibility rule; one run service now | the process's `StandaloneAgentRunRootManager`, which refuses app runs by their record (`standalone-agent-run-root-manager.ts:140,161,219,241,341`) | SR-005 |
| Optional supervisor input `applicationHost?` (`general-process-run-supervisor-input.ts:62`; read with `?.` at `general-process-run-supervisor.ts:330,350,399`; the standalone host leaves it out, `start-standalone-application-host.ts`, while the studio passes it, `build-studio-server.ts:333`) | Behavior by absence: the standalone host's run services and history visibility do not know app runs | required input; the standalone host passes its late application host as the studio does | SR-005 |
| Optional `applicationRunVisibility?` in `AgentRunHistoryService` (`:82-85`, uses `:202,206,271`), `TeamRunHistoryService` (`:71-73`, uses `:90-91,137,141`) and `composeCollaboration` (`collaboration-composition.ts:198`) | Behavior by absence: the standalone host's agent history did not refuse app runs (AR-010) | required inputs; both hosts pass the late host's `runVisibility` | SR-006 |
| Optional supervisor inputs `platformInputNotices?`, `runtimeSwitching?` (`general-process-run-supervisor.ts:167,193-194,291`, `?? null`) | The General profile's notices are required fields; both hosts already pass both | required inputs | SR-006, found by the search in `use-case-spines.md` §11 |
| `application-platform/execution/application-execution-run-rows.ts` (`createApplicationExecutionRunRows`, `ApplicationExecutionRunRows`) | The supervisor builds the rows; `agent-execution` must not import the platform (AR-011) | `run-history/services/application-run-rows.ts` (`createApplicationRunRows`, `ApplicationRunRows`) | Rename/Move, SR-006 |
| Optional `peerRunOf?`/`applicationRunOf?` and their `?? null` / `?.()` (`agent-run-service.ts:124-127,149-150,155,162`; `team-run-service.ts:129-132,142-143,308,311`) | Behavior by absence (Principle 13) | required constructor inputs; owner's terminate by name | SR-005; tests pass fakes |
| The scope's own run services, its exists-only team admission (`application-execution-scope-kernel-builder.ts:263-347`) | One run service each | the process's `AgentRunService`, `TeamRunService`, `DefinitionAdmissionService` | SR-005; with the kernel builder |
| The Application publisher instance (`application-execution-scope-kernel-builder.ts:133-139`) and its projection service | One publisher | the process's publisher and projection service in `ApplicationRunAccess` | SR-005 |
| Publication service fallbacks (`?? createGeneralProcessActiveRunReader()`, `?? getWorkspaceManager()`, `?? createGeneralProcess…Relay()`, `?? get…Store()`) and `getGeneralProcessPublishedArtifactPublisher` | One explicit instance, built by the supervisor | required constructor deps; relay from the run's profile | DESIGN.md rule 11: tests build it with fakes |
| `ApplicationExecutionScope.countActiveAgentRuns`, `hostManagement.activeAgentRuns`, the add-on in `agent-runtime-status-composition.ts:47` | One manager counts all | `countProcessAgentRuns` | — |
| `ApplicationExecutionScopeKernel.activeAgentRuns`, scope `streamSource` built over its own managers | One machinery | `ApplicationAgentStreamRuntimeSource` over the one managers | — |
| `GeneralProcessRunSupervisor` name | Second meaning of "general" | `ProcessRunSupervisor` | 15 files |
| SR-002 `NodeLiveRuns`, scope live-runs facet, `LateApplicationHost.liveRuns` | One machinery | — | Never built |
| Architecture test rules encoding the split (`application-framework-boundaries.test.ts` run-family constructor rules; `application-platform-runtime-isolation.test.ts`) | The rule changed (DEC-007) | Rule: application platform code constructs no run manager, registry, resource manager or run service; one manager per process | Rewritten, not deleted |
| `createGeneralProcessActiveRunReader`, `getGeneralProcessPublishedArtifactPublisher` (`published-artifact-publication-service.ts:57,287`) | Dead once the fallbacks go: the one publisher is built with its deps | — | Self-check |
| The scope's own `TeamChangeNoticeSource`, `TeamRunExecutionTreeStore`, `TeamCommunicationStore`, `AgentMemoryLocationService`, `RunFileChangeService`, `TokenUsageCapability` instances | Built only by the kernel builder | the process ones | With the kernel builder |
| `ApplicationExecutionScopeBuildInput` fields only the copy used (`memoryDir`, `contextFilePathEnvironment`, `agentTeamDefinitionService`, `modelSelectionValidator`, `delegationIndex`, `workspaceManager`, `bindingReader` for services other than the relay; exact list fixed in implementation against the profile builder's needs) | The copy is gone | `ApplicationRunAccess` + profile ingredients | Not dead (checked): `getDefaultRuntimeSwitchMemory` (`configured-agent-activation-planner.ts:132`). `APPLICATION_HOST_STANDALONE_RUNS` is removed (row above, SR-005) |
| `agent-run-follower.ts` sentence "A run without a standalone root (an application's run) is never told" | App runs follow their sequence | `followApplicationRun` | SR-002 |
| `restart-resume-composition.ts:31` comment "application scopes have their own" | One manager | `RunningAgents` rule | — |
| Per-call `requireDeletable` inside the history services' removal | The removal is shared by two entries | `deleteStoredRun`/`deleteStoredTeamRun` keep it; the application entries do not | SR-002 |

## Return Or Event Spine(s) (If Applicable)

DS-006 (feed), DS-011 (artifact to the app). DS-001's end: `sequence → null → unbind → stopped status`.

## Bounded Local / Internal Spines (If Applicable)

- Manager activation (parent `AgentRunManager`): `request → process admission open? (process close only, unchanged) → config → profileKindOf → profile (General, or Application or throw) → profile.backendFactories[runtimeKind].beginPreparation → registry claim → construct AgentRun (profile.inputPreface, executionProfileKind) → publish → profile.lifecycleObserver.runPublished`.
- Resource attach/release (parent `AgentRunResourceManager`): `attach(run, profile) → file changes → profile.artifactRelay? → memory recorder → stream sequence → work journal`; `release → profile.runSessions.deactivateForRun → run pass → MCP servers → detach in order → profile.lifecycleObserver.runReleased`.
- `followApplicationRun` (parent `AgentStreamHandler`): `sequences.follow(runId) → sequence S (≠ bound) → bind session to S (snapshot connection, no input state) → … → null → unbind after the current sequence ends (as unbindStoppedRun)`. Matters because a restore (an app's input to a stopped run of an ATTACHED binding, or binding recovery after a node restart) gives a new sequence while the view is open.
- App status source (parent `RunStatusEntry`): per own agent `follow → S: set(status from the one manager's live run ?? keep) then frames → AGENT_STATUS → set; null → OFFLINE`.
- Collaboration rule (parent `RunningAgents`): `statusesOf(root) = root kind's statuses − offline − agents whose live run's executionProfileKind is application`; `isOutsideCollaboration(id) = manager.getActiveRun(id)?.executionProfileKind === "application"`.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Application profile builder | DS-007, 015 | scope | builds factories (no integrations, app tools), authority (its sessions get the process's one publisher), relay, notices | one place that knows the app's rules | rules spread over the scope |
| `applicationRunOf` (existing) | DS-001, 002, 005, 013 | studio | installed app owns a run | read-only rule, Stop routing | — |
| Run-history removal | DS-004 | host | Remove stored runs | Same removal as the user's | Copied removal steps |
| Feed revision | DS-006 | host | Tell Agent activity | Stale row | — |
| Command refusal for app sessions | DS-001, DS-005 | handlers | `RUN_OWNED_BY_APPLICATION` error frame | A command would act on an app's run outside its app | — |
| Collaboration exclusion | DS-018, DS-019 | router, cross-run, peer, recorders, listing | `RunningAgents` rule | One answer for every path | — |

## Ownership Boundaries

- The application platform reaches runs only through `ApplicationExecutionScope`; the scope reaches the machinery through `ApplicationRunAccess`: the process's run services, the managers' narrow reads and attach/detach.
- The run machinery never imports application-platform or orchestration services; it reads `ApplicationExecutionContext` (a domain type) from a run's config.
- The studio never commands an application's run (read-only rule); Stop goes through the host (SR-007 of 732).
- The application platform deletes stored runs only through the run-history services' application entries; it never touches catalog files or folders itself. The orchestration host is the only caller of those entries.
- Lead Radar reaches the node only through the SDK.
- Collaboration code never reads `executionProfileKind` itself; it asks `RunningAgents`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `AgentRunManager.beginActivation` | profiles, registry, resource manager | lifecycle service, provisioning (prepare), team factory | a caller picking a profile or calling a profile's factory | extend the manager |
| `ApplicationExecutionScope` | profile, `ApplicationRunAccess`, coordinator | app platform (gateway, host, streaming) | app platform code calling managers or run services directly | add a port method |
| `ApplicationOrchestrationHostService.deleteRunBinding` | stores, history removal, scope | capability handler | handler calling stores or history services | extend the host |
| `AgentRunHistoryService.deleteApplicationRun` / `TeamRunHistoryService.deleteApplicationTeamRun` | catalog, work guard, memory-search catalog, Task service | orchestration host | host calling catalog services | — |
| `RunningAgents` | root directory, root kinds' statuses, the run's stamp | cross-run, peer receiver, router, listing, recorders | a collaboration path testing the stamp or `applicationExecutionContext` itself | add a read to `RunningAgents` |

## Dependency Rules

- Allowed and forbidden: `use-case-spines.md` §5.
- Late connection: `processRunSupervisor.attachApplicationProfile(profile)` returns `detach`. Conditions (Principle 13): (1) nothing activates an Application-kind run before attach: only the app platform creates or restores app runs, including its **binding recovery at startup**, and the attach happens in the platform build, before `recoverAfterListen`, in both hosts (`server-runtime.ts:249`, `start-standalone-application-host.ts:332`; invariant with a test per host, because a restore error there is swallowed and orphans the binding); the node's restart resume skips them (DS-018); the studio's Stop routes to the host; (2) a missing profile throws `ApplicationExecutionUnavailableError` at `beginActivation`, never falls back to General; a second attach throws; (3) no cycle: the manager never calls the platform.
- Composition order (studio and standalone host, same): host definitions → **late application host** (`createLateApplicationHost`, one per host) → agent-tools MCP host → credential proxy (studio only) → process run supervisor (General profile; `applicationHost` = the late host) → collaboration (`applicationHost` = the late host) → application platform runtime (receives `ApplicationRunAccess`; builds the Application profile with its authority from the MCP host, the app tools capability, binding reader and delivery sink; attaches it through `ApplicationRunAccess.attachApplicationProfile`) → **bind the late host to the platform's `hostManagement`** (`lateHost.bind(runtime.hostManagement)`, as the studio does at `build-studio-server.ts:387`), keeping the returned release and calling it when the host closes, after the platform stops. Until it is bound, the late host answers that no app owns a run or folder (`late-application-host.ts:22-38`), so a host that forgets the bind would refuse nothing without an error (review AR-013): the standalone-host refusal test (UC-022) fails in that case.

Planned dependency graph of the area (Principle 11; SR-008 names each end by its module path under `autobyteus-server-ts/src/`, so a checker can enforce it; code review compares the code's real imports with it):

| From (Owner: Path Or Module) | To (Owner: Path Or Module) | Used By (Spine Step Or Off-Spine Concern) | Allowed / Forbidden |
| --- | --- | --- | --- |
| Composition roots: `compositions/build-studio-server.ts`, `standalone-application-host/start-standalone-application-host.ts` | `compositions/late-application-host.ts`, `agent-execution/runtime/process-run-supervisor.ts`, `compositions/collaboration-composition.ts`, `application-platform/runtime/build-application-platform-runtime.ts` | building and binding in the composition order above | Allowed (composition root) |
| Process run supervisor: `agent-execution/runtime/process-run-supervisor.ts` (+ `-input.ts`, `application-run-access.ts`) | `agent-execution/services/*` (managers, run services, lifecycle, provisioning), `agent-team-execution/services/agent-team-run-manager.ts`, `agent-execution/runtime/agent-run-activation-registry.ts`, `services/published-artifacts/*` (publisher, stores), `run-history/services/*` (catalogs, history services, `application-run-rows.ts`, `application-run-visibility.ts` type), `runtime-management/domain/application-owned-run.ts` (`ApplicationRunOf` type) | builds the one machinery, `ApplicationRunAccess` (UC-006…UC-014) | Allowed. Its `applicationHost` input is typed `{ applicationRunOf: ApplicationRunOf; runVisibility: ApplicationRunVisibility }` from those two modules, never `LateApplicationHost` (AR-014) |
| `AgentRunManager`: `agent-execution/services/agent-run-manager.ts` | `agent-execution/runtime/agent-run-execution-profile.ts` (profiles, data), `agent-execution/runtime/agent-run-activation-registry.ts`, `agent-memory/services/agent-run-memory-recorder.ts`, `agent-execution/input/agent-run-provider-input-normalizer.ts`, `credential-proxy/run-pass-revocation.ts` (type) | activation, DS-007/008/012/016/025 | Allowed |
| `AgentRunResourceManager`: `agent-execution/services/agent-run-resource-manager.ts` | the run's profile (`agent-execution/runtime/agent-run-execution-profile.ts`) | attach/release bounded spine | Allowed |
| `AgentTeamRunManager`: `agent-team-execution/services/agent-team-run-manager.ts` | `agent-team-execution/membership/team-membership-planner.ts`; `agent-team-execution/local/flat-team-execution-factory.ts` → `agent-execution/services/agent-run-manager.ts` | UC-007, UC-015 | Allowed |
| `AgentRunService` / `TeamRunService`: `agent-execution/services/agent-run-service.ts`, `agent-team-execution/services/team-run-service.ts` | managers, provisioning, lifecycle, `agent-execution/services/standalone-run-ports.ts` (port type), `collaboration-definition-admission/services/definition-admission-service.ts` (team), `runtime-management/domain/application-owned-run.ts` (`ApplicationRunOf`), `run-history/services/*` catalogs | routed and owner's Stop, create, resolve (UC-004, UC-006, UC-007, UC-010, UC-011, UC-024) | Allowed |
| Publisher: `services/published-artifacts/published-artifact-publication-service.ts` | `agent-execution/services/agent-run-manager.ts` (`getActiveRun`, `executionProfile`), `services/published-artifacts/published-artifact-projection-store.ts`, `-snapshot-store.ts`, `workspaces/workspace-manager.ts` (type) | UC-009 | Allowed |
| App platform: `application-platform/execution/*` (scope, profile builder, coordinator) | `agent-execution/runtime/application-run-access.ts` (type), `agent-execution/runtime/agent-run-execution-profile.ts` (type), `agent-execution/providers/agent-provider-factory-builder.ts`, `agent-tools/mcp/agent-tool-mcp-session-authority.ts`, `application-orchestration/services/application-published-artifact-relay-service.ts`, `run-history/services/application-run-rows.ts` (type) | UC-006…UC-013 | Allowed |
| `RunningAgents`: `agent-collaboration/running/running-agents.ts` | an `executionProfileKindOf(agentRunId)` read passed by `compositions/running-agents-composition.ts` over `agent-execution/services/agent-run-manager.ts` | DS-018, DS-019 | Allowed |
| `agent-communication/services/global-agent-run-message-router.ts`, `agent-collaboration/communication/cross-run-message-delivery.ts`, `remote-collaboration/inbound/remote-message-receiver.ts`, `agent-collaboration/running/running-agents-listing.ts`, `restart-resume/busy-run-recorder.ts`, `restart-resume/running-run-recorder.ts` | `agent-collaboration/running/running-agents.ts` | UC-016, UC-017 | Allowed |
| Studio views: `services/agent-streaming/agent-stream-handler.ts`, `services/agent-streaming/agent-team-stream-handler.ts`, `agent-collaboration/execution/run-status-service.ts` | managers (`agent-execution/services/agent-run-manager.ts`, `agent-team-execution/services/agent-team-run-manager.ts`), `runtime-management/domain/application-owned-run.ts` (`applicationRunOf`), `services/agent-streaming/agent-stream-sequence.ts` | UC-004, UC-020, UC-021 | Allowed |
| History: `run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts` | `run-history/services/*-catalog-service.ts`, `run-history/services/application-run-visibility.ts` (required) | UC-002, UC-003, UC-023 | Allowed |
| `application-engine/services/application-engine-context-capability-handler.ts` → `application-orchestration/services/application-orchestration-host-service.ts` → `application-orchestration/stores/application-run-binding-store.ts`, `application-run-lookup-store.ts`, history application entries (`Pick` types from `run-history/services/*-history-service.ts`, passed in), `application-orchestration/services/running-applications-feed.ts`, the scope | — | UC-002, DS-004, DS-006 | Allowed |
| `autobyteus-web/stores/runningApplicationsStore.ts` | the feed message type (`agentActivityRevision`) | DS-006 | Allowed |
| Lead Radar `src/backend/services/search-deletion-service.ts` | SDK `agentExecution` (context), `src/backend/services/search-run-monitor.ts`, `src/backend/repositories/search-repository.ts` | UC-001 | Allowed |
| `agent-execution/**`, `run-history/**` ↔ each other | — | run services write history rows (catalogs, metadata, `application-run-rows.ts`); history reads live runs (status, liveness, live projections, resume config) | Kept, existing (not added by this change except `application-run-rows.ts` on the forward side): the two modules hold one subject, a run, split into its live and stored sides, and each needs the other's data (Principle 11, "data both need", resolved there by a third owner or one owner). Untangling is outside this ticket: follow-up FU-004 |
| `application-orchestration/services/application-orchestration-host-service.ts` (`ApplicationRunRemoval`, a `Pick` of the history services), `application-orchestration/services/application-agent-activity-service.ts` (`ApplicationRunRows` type) | `run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts`, `application-run-rows.ts` | DS-004 (removal entries), UC-002's Agent activity read | Allowed: the one direction between these two modules (SR-009, AR-016) |
| `run-history/services/studio-run-model-config-service.ts` | `runtime-management/domain/application-owned-run.ts` (`LiveApplicationRunOwnershipReader`: `hasLiveRunOwnership(input)`, with `ApplicationRunOwnershipInput` and `ApplicationRunBindingProvenance`, moved there from `application-orchestration/services/application-run-ownership-service.ts:15-31`) | the studio's run model config refusal (unchanged behavior) | Allowed. `ApplicationRunOwnershipService` implements the port; `requireLiveApplicationToolProducer` stays on the service's own type (AR-016) |
| `run-history/store/agent-run-metadata-types.ts`, `agent-run-metadata-store.ts`; `agent-tools/published-artifacts/publish-artifacts-tool.ts`; `application-orchestration/stores/application-execution-event-journal-store.ts`, `application-orchestration/services/application-agent-target-authorization-service.ts`; `agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.ts` | `agent-execution/domain/application-execution-context.ts` (`ApplicationExecutionProducerProjector`, `APPLICATION_EXECUTION_CONTEXT_KEY`; moved from `application-orchestration/domain/application-execution-producer-projector.ts` and `models.ts:11`); `ApplicationExecutionContext` type from `@autobyteus/application-sdk-contracts` | reading and writing the run's record (`applicationExecutionContext`), the publish tool's producer, the journal and target authorization | Allowed (SR-011, CR-004). The new file imports only `@autobyteus/application-sdk-contracts` (boundary test). Every importer's module already depends on `agent-execution` (`run-history` 14 files, `agent-tools` 8, `application-orchestration` 1), so no module edge is added (checked against the implementation engineer's head graph, `/tmp/ar80/graph/head.json`). `run-history` → orchestration and `agent-execution` → orchestration (its only four imports: `agent-run-config.ts:1`, `agent-run-provisioning-service.ts:25`, `agent-run-execution-profile.ts:7`, the backend factory's key) go away. `agent-tools` → orchestration stays, pre-existing, through `models.js` (`agent-tool-mcp-session.ts`, `publish-artifacts-tool.ts`); it is not part of a pair this change creates. Owner: the run's record carries the context (`agent-run-config.ts`); the shape itself stays the contracts package's |
| `run-history/**` | `application-orchestration/**` | — | Forbidden (back edge; AR-016, CR-004) |
| `agent-execution/**`, `agent-team-execution/**` | `compositions/**` | — | Forbidden (core → composition root: cycle; AR-014) |
| `application-platform/**`, `application-orchestration/**` | constructing `AgentRunManager`, `AgentTeamRunManager`, `AgentRunActivationRegistry`, `AgentRunResourceManager`, `AgentRunService`, `TeamRunService`, `PublishedArtifactPublicationService` | — | Forbidden |
| `application-platform/**` | `run-history/services/*-catalog-service.ts` | — | Forbidden (rows come as `ApplicationRunRows`) |
| `agent-execution/**`, `agent-team-execution/**` | `application-platform/**`, `application-orchestration/**` | — | Forbidden (back edge; SR-011: the context type comes from `@autobyteus/application-sdk-contracts`) |
| Any module outside `application-platform/execution/` | `terminateAgentRunAsOwner`, `terminateTeamRunAsOwner` | — | Forbidden |
| Collaboration paths (`agent-collaboration/**`, `agent-communication/**`, `remote-collaboration/**`, `restart-resume/**`) other than `running-agents.ts` | `AgentRun.executionProfileKind`, `applicationExecutionContext` | — | Forbidden (ask `RunningAgents`) |
| Callers of `AgentRunManager.beginActivation` | a profile argument | — | Forbidden (the run's record decides) |
| `application-orchestration/services/application-orchestration-host-service.ts` | its own liveness check | — | Forbidden (the catalogs refuse a live run) |
| Lead Radar `src/**` | the node other than through the SDK packages | — | Forbidden |

The forbidden module rows (core → `compositions`, `run-history` and `agent-execution` → `application-orchestration`, `agent-execution/domain/application-execution-context.ts` imports only the contracts package, platform → run owners' constructors and catalogs, core → platform, `…AsOwner` callers) are asserted by the rewritten architecture boundary tests (`application-framework-boundaries.test.ts`), because the project has no dependency checker (reviewer's suggestion, adopted).

Dependencies static imports do not show (declared, SR-008):

| Dependency | Wired where | Kind | Principle 13 |
| --- | --- | --- | --- |
| Late application host → platform `hostManagement` | `lateHost.bind(runtime.hostManagement)` in each composition root after the platform build (`build-studio-server.ts:387`; standalone host, new); release on close | connection after construction | startup order: bound before listen; unbound it answers "no app owns it" (test UC-022 catches a missing bind) |
| `ApplicationRunVisibility` → `WorkspaceManager` singleton | `compositions/late-application-host.ts:32` → `workspaces/workspace-manager.ts:61` (`useApplicationRunVisibility`), read at `:206` | registration into a process singleton | Existing. Now done by both hosts. `if (!visibility) return shown` (`:206`) lists every folder when nothing registered: behavior by absence in code this change does not touch; follow-up FU-005 |
| Application profile → `AgentRunManager` | `ApplicationRunAccess.attachApplicationProfile` in the platform build | connection after construction | conditions recorded above (Late connection) |
| `run-history/services/standalone-run-liveness.ts:26-27` → `AgentRunManager.getInstance()` | dynamic `import()` | process-wide lookup | Existing, used by the catalogs' liveness (UC-002, UC-023); it resolves to the one process manager; part of FU-004 |

- `processRunSupervisor.applicationRunAccess` is the platform's one input from the run machinery (SR-005, AR-006), each member with its user:
  - `agentRuns: Pick<AgentRunService, "createAgentRun" | "resolveAgentRun" | "observeAgentRunLifecycle" | "terminateAgentRunAsOwner" | "recordRunTitle">` and `teamRuns: Pick<TeamRunService, "createTeamRun" | "createTeamRunFromRootConfig" | "resolveActiveTeamRun" | "getActiveTeamRun" | "observeTeamRunLifecycle" | "terminateTeamRunAsOwner" | "recordRunTitle">`: the scope's run port (the process's one instances);
  - `agentRunReads: Pick<AgentRunManager, "getActiveRun" | "listActiveRuns" | "terminateAgentRun">`, `teamRunReads: Pick<AgentTeamRunManager, "getActiveTeamRun" | "listActiveTeamRuns" | "terminateTeamRun">`: the shutdown coordinator and the app stream source;
  - `publisher: PublishedArtifactPublisher` (the process's one): the Application authority's sessions and the scope's `publishedArtifactPublisher`;
  - `projections: PublishedArtifactProjectionService` (the process's one): the scope's artifact reads;
  - `memoryLocations: Pick<AgentMemoryLocationService, "resolveTeamMemberLocation">`: the scope's member location read;
  - `runRows: ApplicationRunRows`, built by the supervisor over the process catalogs: Agent activity rows. The factory and type move from `application-platform/execution/application-execution-run-rows.ts` to `run-history/services/application-run-rows.ts` (AR-011), so `agent-execution` imports nothing from the platform; the platform imports the rows type from `run-history`, never a catalog service (the forbidden rule below holds);
  - `attachApplicationProfile(profile): () => void`: the scope.
  The profile builder takes nothing else from the machinery: its factories, authority, relay and notices come from the platform's existing build input (agent provider factory builder, definition service, MCP session authorities, app tools, provider relay access, peer discovery, binding reader, delivery sink, run passes).
- Team definition admission: app teams go through the process's `DefinitionAdmissionService` (it already admits application-owned Teams, `definition-admission-service.ts:131-133,143-165`); the scope's own admission (exists-only, `application-execution-scope-kernel-builder.ts:331-339`) goes with the kernel builder. A valid app team is admitted as today; an invalid one is refused at start with the coded admission error instead of failing later while its members are built.
- Application-run visibility (AR-010): each composition root (studio, standalone host) builds one late application host (`createLateApplicationHost`) and passes it, required, to the supervisor (`applicationHost`: `applicationRunOf` for the run services, `runVisibility` for `TeamRunHistoryService`) and to `composeCollaboration` (its input `applicationHost: { runVisibility: ApplicationRunVisibility }`, the same name as the supervisor's, for `AgentRunHistoryService`; no input named `applicationRunVisibility` on `composeCollaboration`). One source, two construction sites (each history service is built where it is today); `AgentRunHistoryService` and `TeamRunHistoryService` take `applicationRunVisibility` as a required input, with no `?.`/`?? null`. The late host answers "no app owns it" until the platform binds (`late-application-host.ts:34`), an explicit answer, not an absent collaborator.
- `application-orchestration` → run-history services' application entries (narrowed `Pick`), passed into the platform's orchestration services from the composition root (they exist before the platform).
- `RunningAgents` → the manager's `getActiveRun` (an `executionProfileKindOf(agentRunId)` read of the live run's stamp, passed by `running-agents-composition.ts`; `profileKindOf(config)` names only the rule over a config, AR-008); the router and the busy-run recorder → `RunningAgents` (constructor input from their compositions).
- Forbidden: the application platform importing catalog services; a collaboration path reading the stamp itself.
- Publication (SR-005): one `PublishedArtifactPublicationService`, built by the supervisor with every dependency required (the one manager's live-run read, workspace manager, projection and snapshot stores, `profiles: Pick<AgentRunManager, "executionProfile">`). A live run's artifacts reach the app through its resource attachment (`profile.artifactRelay`, as SR-004); for a run that is no longer live (l.198) the publisher relays through `profiles.executionProfile(profileKindOf(context)).artifactRelay`, so the relay is chosen by the run's record, as everywhere else. The Application profile's `artifactRelay` is required; the General one's is `null`.

## Interface Boundary Mapping

| Interface / Method | Subject Owned | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `profileKindOf(config): "general" \| "application"` | rule | which profile | run config | pure function beside the type |
| `AgentRunManager.attachApplicationProfile(profile): () => void` | profile lifetime | attach/detach | — | throws on second attach |
| `AgentRunManager.executionProfile(kind): AgentRunExecutionProfile` | a profile by kind | the profile the manager would build a run with; throws `ApplicationExecutionUnavailableError` for `application` when detached | profile kind | used by `beginActivation` and the publisher (SR-005) |
| `AgentRunService.terminateAgentRun(runId)` / `TeamRunService.terminateTeamRun(teamRunId)` | routed Stop | peer → its node; installed app's run → the app's host; else local | run ID | existing; for callers that may not own the run; `peerRunOf`, `applicationRunOf` now required |
| `AgentRunService.terminateAgentRunAsOwner(runId)` / `TeamRunService.terminateTeamRunAsOwner(teamRunId)` | owner's Stop | local stop (root if eligible, else the manager) and history record, no routing | run ID | new (SR-005); called only by `ApplicationExecutionScope`; `terminateAgentRun` ends in it after routing |
| `AgentRun.executionProfileKind` | the run's profile | read by the coordinator and `RunningAgents` | — | set once by the manager |
| `RunningAgents.isOutsideCollaboration(agentRunId): boolean` | collaboration rule | true for an application's live run | agent run ID | asked by the router and the busy-run recorder; `statusesOf` applies it |
| `ApplicationRunAccess` | the platform's access to runs | see Dependency Rules | — | built by the supervisor |
| `AgentRunResourceManager.attach(run, profile)` | attachments | per-run profile | run + profile | registry passes it |
| `TeamMembershipPlanner.viewFor(tree)` | following | null for app-bound | tree | replaces the constant |
| `ApplicationAgentExecution.delete(bindingId): Promise<void>` | app's binding | delete binding and runs | binding ID | Public SDK |
| `ApplicationOrchestrationHostService.deleteRunBinding(applicationId, bindingId): Promise<void>` | binding | sequence | app ID + binding ID | — |
| `AgentRunHistoryService.deleteApplicationRun(runId)` | stored agent run | removal without owner refusal; absent = deleted | run ID | Caller: host only |
| `TeamRunHistoryService.deleteApplicationTeamRun(teamRunId)` | stored team run | same | team run ID | Absent row = deleted |
| `ApplicationRunBindingStore.deleteBinding(applicationId, bindingId)` | binding rows | delete binding, members, journal rows (by its `launch_request_id`) in one transaction | app + binding | No-op when absent. Journal SQL: if the journal store owns it, the binding store calls the journal store's `deleteBindingEvents(db, launchRequestId)` inside its transaction |
| `ApplicationRunLookupStore.deleteBindingLookups(applicationId, bindingId)` | lookup rows | delete | app + binding | Same SQL as `replaceBindingLookups`' delete |
| `RunningApplicationsFeed.agentActivityChanged(applicationId)` | revision | bump and publish | app ID | — |
| Lead Radar `deleteSearch({ searchId })` | search | delete | search ID | — |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `profileKindOf` | Yes | Yes | Low | — |
| `executionProfileKind` | Yes | Yes | Low | — |
| `delete(bindingId)` | Yes | Yes | Low | — |
| history application entries | Yes | Yes (split agent/team) | Low | — |
| `isOutsideCollaboration` | Yes | Yes | Low | — |
| `terminateAgentRun` vs `terminateAgentRunAsOwner` | Yes (one intent each) | Yes | Medium: a non-owner calling the owner's one would skip the host's binding record | name states the caller; architecture test: only `application-platform/execution` calls `…AsOwner` |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| profile | `AgentRunExecutionProfile`, kinds `general`/`application` | Yes | Yes ("general" already names the user's scope: `scopeIdentity: "general-process"`) | Low | rename the supervisor to free "general" |
| supervisor | `ProcessRunSupervisor` | Yes | Yes | Low | rename |
| app builder | `buildApplicationExecutionProfile` | Yes | Yes | Low | — |
| SDK method | `delete` (beside `terminate`, `get`) | Yes | Yes | Low | — |
| Host method | `deleteRunBinding` (beside `terminateRunBinding`) | Yes | Yes | Low | — |
| History entries | `deleteApplicationRun`, `deleteApplicationTeamRun` (beside `deleteStoredRun`, `deleteStoredTeamRun`) | Yes | Yes | Low | — |
| Feed field | `agentActivityRevision` | Yes | Yes (Agent activity, the glossary word) | Low | — |
| Collaboration rule | `RunningAgents.isOutsideCollaboration` | Yes | Yes | Low | — |
| Owner's Stop | `terminateAgentRunAsOwner`, `terminateTeamRunAsOwner` | Yes | Yes (beside the routed `terminateAgentRun`) | Low | — |
| Live run's stamp read | `executionProfileKindOf(agentRunId)` (`RunningAgents`' input) vs the rule `profileKindOf(config)` | Yes | Yes (AR-008: two names for two inputs) | Low | renamed |
| Lead Radar | `deleteSearch`, `SearchDeletionService` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Who started a run | `applicationExecutionContext`, `applicationBinding` | Reuse | already written and persisted |
| Stop one app | run control via bindings | Reuse | independent of managers |
| Follow an app run | `AgentStreamSequences.follow` | Reuse | Already holds app runs (A-03); peer precedent |
| Remove a stored run | history services | Extend | One removal (A-11, SD-02) |
| End an open binding | host `endBinding` | Reuse | Existing stop semantics |
| Tell Agent activity | running feed | Extend | The web already reloads on its revision |
| Capability transport | engine protocol / handler | Extend | Same as `terminate` |
| "Is this agent running for collaboration" | `RunningAgents` | Extend | Already the node's one answer (autobyteus-492) |
| "A run must not be live to be deleted" | history catalogs (`releaseForHistory`, `withInactiveHistoryMutation`) | Reuse | Found by the search; replaces SR-002's planned host check |

Search record (terms, places, holders found with lines, decision) for every planned item: `use-case-spines.md` §4.3.

## Ownership Overlap Check (Mandatory)

Passes 1–3 recorded in full in `use-case-spines.md` §4.4; Pass 4 (SR-005, against the renumbered Principles 8 and 13) in §10. Pass 3's row "Command policy / publishing / session ledgers" is replaced by Pass 4.

| Pass | Item | Owners (`path:line`) | Verdict | Owner Chosen, Or The Code-Backed Reason And A Requirement Change That Touches Only One | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | App admission | scope `application-execution-scope.ts:47-60`; planned manager per-profile admission | One owner | same rule and input → scope | manager admission not added |
| 1 | "Is this live run an app's" | planned config checks in manager, recorder, router, coordinator | One owner | same value, same input → manager (`executionProfileKind`) | others read the stamp |
| 1 | Building run service instances | supervisor; planned profile builder | One owner | same construction → supervisor | `ApplicationRunAccess` |
| 2 | App run outside the node's collaboration | planned router and recorder rules; `RunningAgents.rootOf` (`running-agents.ts:27-34`) reached first by cross-run (`cross-run-message-delivery.ts:248`) and peer (`remote-message-receiver.ts:104`) | One owner | one rule; "let users message app runs" would need every copy → `RunningAgents` | router and recorder ask it (AR-002) |
| 2 | Run must not be live to be deleted | planned `ApplicationExecutionScope.isLive`; `agent-run-history-catalog-service.ts:275`; `team-run-history-catalog-service.ts:137,183` | One owner | same rule and input after the merge → the catalogs | `isLive` dropped |
| 2 | Startup restore | recovery (`application-orchestration-recovery-service.ts:88-111`); restart resume (`restart-resumer.ts:167`) | Separate owners | bindings re-observed idle vs busy roots continued with a reminder; "resume an app run's interrupted turn" changes only recovery | AR-003 invariant |
| 3 | Command policy / publishing / session ledgers | (SR-004: one class each, two configured instances) | superseded by Pass 4 | — | — |
| 3 | Stopping app runs | run control (`application-run-control-service.ts:59-61`); coordinator (l.17-30) | Separate owners | per-app stop ends bindings, platform stop leaves them for recovery; "platform stop ends bindings" changes only the coordinator | — |
| 3 | "App run" facts | `applicationRunOf` (lookup rows); `executionProfileKind` (run config) | Separate owners | differ after app removal (732 DEC-016, DEC-008); "users may delete a removed app's runs" changes only `applicationRunOf` | — |
| 3 | Admission | scope (l.47-60); supervisor process close (l.442-444) | Separate owners | platform stop vs process exit; "restart the app platform alone" changes only the scope | — |
| 3 | Restart records | `BusyRunRecorder`; `RunningRunRecorder` | Separate owners (existing) | busy turns vs running roots (autobyteus-448/638); both ask `RunningAgents` | — |
| 4 | "An app run is never a collaboration root" | `isCollaborationEligibleStandaloneRun` (`standalone-agent-run-eligibility.ts:8-9`, applied by `standalone-agent-run-root-manager.ts:140,161,219,241,341`); `APPLICATION_HOST_STANDALONE_RUNS` (`standalone-run-ports.ts:80-87`) | One owner | same rule, same input (the run's record) once the instances share the folder → the eligibility rule | stub removed |
| 4 | Where a Stop goes | studio instance's routing (`agent-run-service.ts:155-164`); application instance by missing `peerRunOf`/`applicationRunOf` | One owner | one routing rule; the difference is the caller's intent, now a method name | one `AgentRunService`/`TeamRunService`; `…AsOwner` |
| 4 | Which relay serves a non-live run | the instance a caller holds (two publishers); the run's record (`published-artifact-publication-service.ts:198`) | One owner | same decision → the run's record through the profile | one publisher |
| 4 | App team admission | scope's exists-only admission (`application-execution-scope-kernel-builder.ts:331-339`); `DefinitionAdmissionService` (`definition-admission-service.ts:113-120,143-165`, admits app-owned Teams) | One owner | same question → `DefinitionAdmissionService` | scope's removed; invalid app team refused at start |
| 4 | MCP session ledgers | General authority; Application authority | Separate owners (kept) | each holds its own sessions and is closed with its profile (platform stop closes only the app's); "close the app's sessions at platform stop" changes only the Application one | — |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `agent-execution` (runtime, services) | profile type and rule, manager, registry, resource manager, process run supervisor | DS-007, 012, 013, 015, 016 | Extend |
| `agent-team-execution/membership` | following rule | DS-017 | Extend |
| `application-platform/execution` | scope, profile builder, coordinator | DS-007, 008, 011, 015 | Restructure |
| `agent-collaboration/running` | collaboration exclusion rule | DS-018, 019 | Extend |
| `restart-resume`, `agent-communication` | ask the rule | DS-018, 019 | Extend |
| `services/agent-streaming`, `agent-collaboration/execution` | app-run observation | DS-001, 002, 005 | Extend |
| `run-history/services` | application removal | DS-004 | Extend |
| `application-orchestration`, `application-engine` | deletion sequence, stores, feed, protocol | DS-004, DS-006 | Extend |
| SDK contracts | `delete` type | DS-004 | Extend |
| web `stores` | revision | DS-006 | Extend |
| Lead Radar backend/frontend | deletion | DS-003 | Extend / one new service |

## Draft File Responsibility Mapping

See Final mapping and `use-case-spines.md` §6.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Per-copy run dependencies | `agent-run-execution-profile.ts` | agent-execution | the only differences between the copies | Yes (copy removed) | Yes | a bag of optional fields: every field required except `artifactRelay` (null for General) |
| User/app removal steps | private removal in each history service | run-history | Two entries | Yes | Yes | a second removal copy |

## Shared Structure Tightness Check

| Shared Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `AgentRunExecutionProfile` | Yes | Yes (no copy of shared deps) | Low | shared deps (registry, memory recorder, normalizer, run passes) stay on the manager, not in the profile |

## Final File Responsibility Mapping

Server (`autobyteus-server-ts/src`), merge:

| File | Owner / Boundary | Concrete Concern |
| --- | --- | --- |
| `agent-execution/runtime/agent-run-execution-profile.ts` (new) | profile | type, `profileKindOf(config)`, `ApplicationExecutionUnavailableError` |
| `agent-execution/services/agent-run-manager.ts` | manager | options `{ general, activationRegistry, memoryRecorder, providerInputNormalizer, runPasses }`; attach returning detach; activation uses the run's profile and stamps it |
| `agent-execution/domain/agent-run.ts` | run | `executionProfileKind` |
| `agent-execution/runtime/agent-run-activation-registry.ts`, `agent-execution/services/agent-run-activation-operation.ts` | registry | carry the profile to `resourceManager.attach` |
| `agent-execution/services/agent-run-resource-manager.ts` | resources | per-run sessions, relay, observer from the profile |
| `agent-execution/runtime/general-process-run-supervisor.ts` → `process-run-supervisor.ts`; `-input.ts` | supervisor | General profile; the one publisher (required deps); the one run services with `peerRunOf`/`applicationRunOf` (moved here from the studio composition if built there today); `applicationRunAccess` (members per Dependency Rules) |
| `agent-execution/services/agent-run-service.ts`, `agent-team-execution/services/team-run-service.ts` | run services | `peerRunOf`, `applicationRunOf` required; `terminateAgentRunAsOwner`/`terminateTeamRunAsOwner`; routed terminate ends in it |
| `agent-execution/services/standalone-run-ports.ts` | ports | `APPLICATION_HOST_STANDALONE_RUNS` removed |
| `agent-team-execution/membership/team-membership-planner.ts` | planner | app-bound rule; constant removed |
| `application-platform/execution/application-execution-profile-builder.ts` (new) | profile builder | Application profile (factories, authority over the one publisher, relay, notices) |
| `application-platform/execution/application-execution-scope.ts`, `-contracts.ts`, `application-execution-shutdown-coordinator.ts` | scope | port over `ApplicationRunAccess`; owner's terminate; attach/quiesce/close/detach; stop app runs; run rows from `ApplicationRunAccess` |
| `application-platform/execution/application-execution-scope-kernel-builder.ts` | — | Remove |
| `application-platform/runtime/build-application-platform-runtime.ts`, `application-platform-runtime-contracts.ts` | platform | input `applicationRunAccess`; drop `activeAgentRuns` |
| `compositions/build-studio-server.ts`, `standalone-application-host/start-standalone-application-host.ts` | composition roots | order above; both pass the required `applicationHost` (late application host) and the one publisher (`getGeneralProcessPublishedArtifactPublisher()` calls at `build-studio-server.ts:280`, `start-standalone-application-host.ts:227` replaced by the supervisor's publisher) |
| `compositions/agent-runtime-status-composition.ts` | runtime status | one count |
| `compositions/collaboration-composition.ts`, `compositions/late-application-host.ts` | collaboration composition | input `applicationHost: { runVisibility }` required (one name, AR-015); passes `runVisibility` to `AgentRunHistoryService` (AR-010); imports no `LateApplicationHost` type it does not need |
| `run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts` | history | `applicationRunVisibility` required (AR-010), beside SR-002's application entries |
| `application-platform/execution/application-execution-run-rows.ts` → `run-history/services/application-run-rows.ts` | run rows | moved (AR-011) |
| `runtime-management/domain/application-owned-run.ts` | app-run ports | gains `LiveApplicationRunOwnershipReader`, `ApplicationRunOwnershipInput`, `ApplicationRunBindingProvenance` (moved, AR-016) |
| `application-orchestration/services/application-run-ownership-service.ts` | run ownership | implements the moved port; its own type keeps `requireLiveApplicationToolProducer` |
| `run-history/services/studio-run-model-config-service.ts` | run model config | depends on `LiveApplicationRunOwnershipReader` (type import only) |
| `run-history/store/agent-run-metadata-types.ts`, `agent-run-metadata-store.ts` | metadata | `ApplicationExecutionContext` from `@autobyteus/application-sdk-contracts`; projector from `agent-execution/domain/application-execution-context.ts` |
| `application-orchestration/domain/application-execution-producer-projector.ts` → `agent-execution/domain/application-execution-context.ts` (+ `APPLICATION_EXECUTION_CONTEXT_KEY` from `application-orchestration/domain/models.ts:11`) | run's record codec | Rename/Move (SR-011, CR-004); importers updated: `publish-artifacts-tool.ts`, `application-execution-event-journal-store.ts`, `application-agent-target-authorization-service.ts`, the AutoByteus backend factory, the metadata store. The frozen migration copy (`app-data-migrations/frozen/...`) keeps its own projector, untouched |
| `agent-execution/domain/agent-run-config.ts`, `services/agent-run-provisioning-service.ts`, `runtime/agent-run-execution-profile.ts`; `agent-team-execution/local/flat-team-execution-callbacks.ts:2` | run | `ApplicationExecutionContext` type from `@autobyteus/application-sdk-contracts` |
| `tests/unit/agent-tools/published-artifacts/publish-artifacts-tool.test.ts:2`; `publish-artifacts-tool.ts:9` (the key, in a multi-line import) | tests / tool | key from `agent-execution/domain/application-execution-context.ts` (found by the implementation engineer; no other importers in `src` or `tests` besides the frozen copy) |
| `agent-collaboration/running/running-agents.ts`, `compositions/running-agents-composition.ts` | `RunningAgents` | `isOutsideCollaboration`; `statusesOf` applies it; `executionProfileKindOf(agentRunId)` dependency |
| `compositions/restart-resume-composition.ts`, `restart-resume/busy-run-recorder.ts` | restart | asks `RunningAgents` |
| `agent-communication/services/global-agent-run-message-router.ts` (+ its composition) | router | asks `RunningAgents` before a direct post |
| `services/published-artifacts/published-artifact-publication-service.ts`, `application-orchestration/services/application-published-artifact-relay-service.ts` | publication | one instance; required deps; non-live relay from the run's profile (`executionProfile`); stub removed |
| `application-agent-streaming/services/application-agent-stream-runtime-source.ts` | app stream | built over the one managers |
| Everything else in the 25-reader list | — | no change (see classification) |

Server, studio observation (SR-002 without `NodeLiveRuns`):

| File | Concern |
| --- | --- |
| `services/agent-streaming/agent-stream-handler.ts` | app-run session: owner check at connect (`applicationRunOf`), status at connect from the one manager, sequence-bound binding, command refusal `RUN_OWNED_BY_APPLICATION` |
| `services/agent-streaming/agent-run-follower.ts` | `followApplicationRun(sequences, runId, { ready(sequence), ended })`; remove the sentence "A run without a standalone root (an application's run) is never told" |
| `services/agent-streaming/agent-team-stream-handler.ts` | refuse commands on an app team session (live root already found) |
| `agent-collaboration/execution/run-status-service.ts` | application-run source (sources gain `applicationRunOf`, the one manager's live run, `sequences`) |

Server, deletion (SR-002's design, carried):

| File | Owner / Boundary | Concrete Concern |
| --- | --- | --- |
| `run-history/services/agent-run-history-service.ts` | history | `deleteApplicationRun` (absent = deleted, no owner refusal); shared private removal with `deleteStoredRun` |
| `run-history/services/team-run-history-service.ts` | team history | `deleteApplicationTeamRun` (absent = deleted); shared private removal |
| `run-history/services/application-run-visibility.ts` | visibility | refusal message (BEH-003 note) |
| `application-orchestration/services/application-orchestration-host-service.ts` | host | `deleteRunBinding` sequence (order above) |
| `application-orchestration/stores/application-run-binding-store.ts`, `application-run-lookup-store.ts` | stores | `deleteBinding` (binding, members, journal rows in one transaction), `deleteBindingLookups` |
| `application-orchestration/services/running-applications-feed.ts` | feed | `agentActivityRevision`, `agentActivityChanged` |
| `application-platform/runtime/create-application-orchestration-services.ts` | platform composition | wires the host with the removal entries and the feed |
| `application-engine/runtime/protocol.ts`, `services/application-engine-context-capability-handler.ts`, `worker/application-handler-context-factory.ts` | protocol | `delete` operation |

SDK, web, docs:

| File | Concern |
| --- | --- |
| `autobyteus-application-sdk-contracts/src/index.ts` | `delete: (bindingId: string) => Promise<void>` with a doc comment |
| `autobyteus-web/stores/runningApplicationsStore.ts` (+ its message type) | `revisionOf` = `state:workingAgentCount:agentActivityRevision` |
| `docs/custom-application-development.md` | New section "Delete the runs your application started": what goes, what stays, the order for an app (platform run first, then its own rows), idempotence (unknown or another app's ID resolves), events that may arrive after a delete (ignore unknown bindings), older AutoByteus (the call fails with "not a function"/unknown operation: name your minimum); runs bullet in "When the user leaves…" updated; versions row added at SDK release time by RELEASE.md's step |
| `autobyteus-server-ts/docs/modules/applications.md`, `application_orchestration.md` | Deletion semantics; app runs observed live in the studio |
| `autobyteus-server-ts/docs/modules/agent_execution.md` and every doc that describes the scope's own managers (`run_history.md`, `agent_tools_mcp_server.md`, `mcp_gateway.md`, `skill_update_notices.md`, the runtime docs, `docs/design/data_migration_guideline.md`, `docs/features/artifact_file_serving_design.md`: `grep -ril "execution scope" autobyteus-server-ts/docs`) | One machinery, profiles |
| `GLOSSARY.md` | Entries per Terminology |

Lead Radar (`autobyteus-lead-radar-80`):

| File | Concern |
| --- | --- |
| `src/backend/services/search-deletion-service.ts` (new) | `delete(searchId)`: binding → `agentExecution.delete` → `unwatchSearchRun` → repository delete in one write transaction (`BEGIN IMMEDIATE`) → notify |
| `src/backend/repositories/search-repository.ts` | `deleteSearch(searchId)`: drafts (via leads), leads, companies, tavily_results, tavily_queries, searches |
| `src/backend/index.ts` | `deleteSearch` command entry |
| `src/frontend/app.ts`, `lead-radar-renderer.ts` | Delete button in the search detail (every status), `confirm()` with the REQ text, clear selection and re-read on success, error via the existing `guarded` message |
| `package.json` (+ lock) | SDK packages `^0.1.3`; version 1.1.0 (a new capability for users) |
| `DESIGN.md`, `README.md` | Flow "Delete"; minimum AutoByteus |
| tests | unit (service with a failing context), e2e (real node: done/failed/stopped/running/no-run search) |

Tests: boundary tests rewritten (Removal plan); new unit tests: profile rule and stamp, attach/detach/throw, resource release with the run's profile, planner rule, `RunningAgents` rule with before/after tests (user agent → app team member, user agent → app standalone agent, peer → app team member: not running; app teammate → teammate: delivered; busy app member not in the busy-run record), restart with an open ATTACHED binding (stays ATTACHED, run built with the Application profile; studio and standalone host), owner's vs routed Stop (app's Stop ends locally once and records TERMINATED; user's Stop of an app run reaches the host; a user's own run stops as today; architecture test: only the scope calls `…AsOwner`), app team start through `DefinitionAdmissionService` with a real installed application package (valid admitted, invalid refused with the coded error; the scan validates more than the old exists-only check, ARCH-REV-003 residual), the standalone host refusing the user's delete of an app agent run and of an app team run (AR-010), a non-live app run's publish relays through the Application profile, UC-024 (a removed app's run continued from the studio is restored with `executionProfileKind` application, has no integration variables, and answers "not running" to a user agent), app stop leaves user runs, AC-006 (another app's ID resolves, nothing changes); per-runtime factory test for no integration variables; SD-01 as a server test; SR-002's deletion tests.

## Applied Patterns (If Any)

Strategy-like profile (data selected by a rule, not a class hierarchy); observer (sequence follow) inside `AgentStreamHandler` and `RunStatusEntry`.

## Target Subsystem / Folder / File Mapping

As above; two new server files, one removed; one new Lead Radar file (`services/search-deletion-service.ts`); no folder changes. The change inventory for every file in the area (Add, Modify, Rename/Move, Remove, Keep, with replacements) is `use-case-spines.md` §6.

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `agent-execution/runtime/agent-run-execution-profile.ts` | run machinery domain | Yes | Low | beside the registry and supervisor |
| `application-platform/execution/application-execution-profile-builder.ts` | app platform | Yes | Low | replaces the kernel builder in place |
| Lead Radar `services/search-deletion-service.ts` | Main-line domain control | Yes | Low | One rule owner per service (its DESIGN.md) |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Profile choice | `const profile = this.profileFor(profileKindOf(config));` inside `beginActivation` | `beginActivation({ …, profile: "application" })` from the caller | The run's record is the one fact; a caller argument is a second source and can disagree on restore |
| Missing profile | `throw new ApplicationExecutionUnavailableError(runId)` | `this.application ?? this.general` | Integrations would reach an app's run |
| App stop | `manager.listActiveRuns().map(getActiveRun).filter(r => r?.executionProfileKind === "application")` after the app teams | stopping "all runs"; re-testing `config.applicationExecutionContext` in the coordinator | The user's runs must not stop; one owner derives the kind |
| Exclusion | `if (this.dependencies.running.isOutsideCollaboration(agentRunId)) return [];` in the busy-run recorder; `statusesOf` filtering in `RunningAgents` | each path testing `run.executionProfileKind` or the config itself; relying on the run not being found | One owner (AR-002); behavior by absence (Principle 8) |
| Branch choice in the stream handler | `const owned = await applicationRunOf(id); if (owned) observeApplicationRun(...) else existingPath(...)` | `getAgentRun(id)` then commands on it | Commands must never reach an app's run from the studio |
| Session binding | app session: `connectToActiveRun({ sequence, readInputState: null, ... })` on each new sequence | waiting for `getActiveRun` after the sequence notice (A-04: not yet published) | Restore while open |
| Deletion order | end → remove runs (the catalog refuses a live run) → lookup rows → binding rows → feed | binding rows first | A crash would leave a lookup row no retry can find |
| App's Stop | scope: `terminateAgentRun: (runId) => this.access.agentRuns.terminateAgentRunAsOwner(runId)` | an application `AgentRunService` instance built without `applicationRunOf`, or a `{ routed: false }` flag | The caller's intent is the method; no instance or flag decides by absence (Principles 8, 13) |
| Root eligibility | no port argument; the root manager returns null for an app run by its record | `APPLICATION_HOST_STANDALONE_RUNS` | The rule exists once |
| Lead Radar | `await agentExecution.delete(id)`, `unwatchSearchRun`, then the rows in one `BEGIN IMMEDIATE` transaction | rows first | A search whose run still exists would be invisible to the user |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Keep the copy and add `NodeLiveRuns` (SR-002) | smaller change | Rejected by the user (DEC-007) | one machinery |
| Keep the kernel builder as a thin wrapper | fewer edits | Rejected | profile builder |
| Contract version 7 → 8 | new capability | Rejected (DEC-003) | additive SDK method |
| Feature detection in Lead Radar | older AutoByteus | Rejected | named minimum |
| `getGeneralProcessPublishedArtifactPublisher()` for tests | tests | Rejected (rule 11) | fakes |

## Derived Layering (If Useful)

N/A.

## Design Walk (Mandatory)

Every use case, refusals included, walked through the target spines; full table with evidence and the test for each step: `use-case-spines.md` §7.1.

| Walk (UC / scenario, or check) | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, UC-003, UC-004, UC-006…UC-009, UC-011…UC-015, UC-018…UC-023 (with their refusals) | Pass | — |
| UC-010 startup restore | Fixed | The first version said nothing restores app runs at startup; binding recovery does. Recovery named on DS-012; attach-before-recovery invariant and a restart test in both hosts (AR-003) |
| UC-016, UC-017 (cross-run, peer, direct post, restart records) | Fixed | The rule sat after a path that already delivered; one owner, `RunningAgents`, asked by every path (AR-002) |
| UC-002 still live | Fixed | A second liveness owner (`isLive`) was planned; the removal's own check now sees app runs and serves (overlap Pass 2) |
| UC-002 other app's ID | Fixed | Outcome stated: resolves as unknown, nothing changed; AC-006 wording aligned (AR-004) |
| Dependencies | Fixed | Hidden edge `isLive` removed; missing edge router/busy-run recorder → `RunningAgents` added as constructor input |
| Change inventory | Pass | Every area file with its change; removals name replacements (`use-case-spines.md` §6; Removal plan) |
| Claims | Pass | Statements about code cite file and line (spines file; investigation fourth pass) |
| UC-011 Stop, both callers (SR-005) | Pass | App: host → scope → `terminateAgentRunAsOwner` → local stop. User: routed `terminateAgentRun` → `applicationRunOf` → host → the app's path; no loop, one instance |
| UC-006, UC-007 root eligibility (SR-005) | Pass | `createAgentRun`/`resolveAgentRun`/`refreshInheritedLaunch` ask the one root manager; it returns null for the app run by its record (`standalone-agent-run-root-manager.ts:140,219,241`) |
| UC-007 team admission (SR-005) | Pass, changed for invalid teams | Valid app teams admitted by `DefinitionAdmissionService` as today; invalid refused at start with the coded error |
| UC-009 non-live publish (SR-005) | Pass | One publisher; relay from `executionProfile(application)`; after platform stop the authority is closed, so no session can publish (same outcome as SR-004) |
| UC-022 standalone host (SR-005) | Fixed | The supervisor's `applicationHost` input was optional and the standalone host left it out; required now, so both hosts route and refuse app runs alike |
| UC-022 standalone host, app-run delete refusal (SR-006, AR-010) | Fixed | The agent history's visibility came only through the studio's `composeCollaboration` input; required now in both hosts. Test: in the standalone host, the user's delete of an app agent run and of an app team run is refused |
| Module graph, base vs branch (SR-011, CR-004) | Fixed | The code reviewer's AST graph found one new two-way pair, `application-orchestration` ↔ `run-history`, through the projector. The projector was in the wrong module (Case 12); moved to the run's record. Expected after the move: no new two-way pair; the pre-existing `agent-execution` ↔ `application-orchestration` pair also goes (rerun in the targeted delta review). The boundary test's AR-017 assertion (`tests/architecture/application-framework-boundaries.test.ts:2895`, which names the old path) becomes "`run-history/**` imports nothing from `application-orchestration/**`" plus the new file's contracts-only assertion |
| Dependencies, run rows (SR-006, AR-011) | Fixed | `agent-execution` (supervisor) building rows from an `application-platform` factory was a back edge; the factory moves to `run-history` |
| UC-024 removed app's run (AR-009) | Pass | DS-025; no code beyond the profile rule; test listed |
| Principles 8 and 13 over every new or kept seam (SR-005) | Fixed | Two run-service instances, the stub port and two publishers removed; remaining two-instance owner: MCP session ledgers (separate state, Pass 4) |

## Change / Refactor Sequence

1. Profile type and rule; the run's stamp; manager options, attach/detach; registry and resource manager per-run profile. Unit tests.
2. Process run supervisor (rename) builds the General profile, the one publisher (required deps) and the one run services (`peerRunOf`/`applicationRunOf` required; `…AsOwner` added); exposes `applicationRunAccess`; studio and standalone compositions updated. Existing suites green.
3. Application profile builder; scope over `ApplicationRunAccess` (owner's terminate); coordinator by profile; kernel builder and `APPLICATION_HOST_STANDALONE_RUNS` removed; platform build input; runtime count add-on removed. App platform suites, standalone host suite, boundary tests rewritten.
4. Planner rule; `RunningAgents` rule, then the router and busy-run recorder ask it (before/after tests written first, against the current code). Restart test for binding recovery in both hosts. Publication service deps; stub relay removed.
5. Studio observation of app runs (SR-002 DS-001/002/005 without `NodeLiveRuns`); SD-01 as a server test.
6. Deletion: history services' application entries (shared removal, absent = deleted), refusal message; stores' delete methods; host `deleteRunBinding`; feed revision; protocol, handler, worker; SDK type; web revision; docs; glossary.
7. Lead Radar against the local SDK build; `^0.1.3` once published (DEC-004).

## Key Tradeoffs

- One run service with two named Stops (routed, owner's) instead of two configured instances (SR-005): one more public method each, in exchange for no behavior decided by a missing collaborator.
- App teams now pass the process's definition admission: one scan of the definition sources per team start (as for the user's teams), and an invalid app team is refused at start instead of later.
- The profile is derived on every activation instead of stored on the run: one fact, no drift; the cost is one field read.
- The node's collaboration now states an exclusion the copy gave for free (one rule, `RunningAgents`); in exchange about eight studio readers see app runs without change.
- App-run sessions bind to the sequence with no input state: the read-only view never shows queued input of the app's run. Accepted: the view has no composer (REQ-007), and the peer view already does this.
- `endBinding` on delete still appends `RUN_TERMINATED` before the rows go: an in-flight delivery can reach the app after its rows are gone. Accepted and documented for app developers (handlers ignore unknown bindings; Lead Radar already does, A-18) rather than adding a second stop path.
- Agent activity reload by a revision number rather than a computed fact: the binding count would need an async read on every publish; the number is honest about its purpose.
- A message to an app team's *team* run ID still gets `TARGET_IS_TEAM_RUN` naming the coordinator, as today; the coordinator then answers "not running". Kept: preserved, a refusal, and changing it would touch the root directory's team lookup that Orgs use.

## Risks

- A reader of live runs missed by the classification: mitigated by the escalation trigger and by the boundary test asserting one manager; API/E2E runs the app suites and the studio views on a real node.
- Restore before attach: binding recovery would orphan bindings silently; the attach-before-recovery invariant is tested in both hosts.
- Team-run removal path not prototyped (only agent): covered by server tests; the team catalog fails when a history row exists but the tree file is missing (`team-run-history-catalog-service.ts:142-147`), corrupted data, not a supported scenario.
- A delete racing the app's own new `startAgent` with the same launch request ID: not a supported scenario (apps do not reuse a deleted ID).
- Two databases (the app's and the node's): covered by ordering and idempotence.

## Guidance For Implementation

- Start from `use-case-spines.md` §3 and §7; each "open check" there is a test to write.
- Write the collaboration before/after tests first, against today's code (they pass today: the copy hides app runs), then keep them passing through the merge.
- Prototype for deletion: `probes/sd02-application-run-deletion.e2e.test.ts` shows the real-node walk; the final Lead Radar e2e replaces its SQL steps with the `deleteSearch` command.
- The app-run session must not call any command path; a command frame gets an error frame `RUN_OWNED_BY_APPLICATION` with "This run belongs to {app}; it is read-only here." and nothing else happens.
- Optional, reviewer's suggestion: give the app-run session a narrowed observation type of the run (no command methods) so "never command" is structural.
- The SD-01 reproduction becomes a server test that fails before step 5 and passes after.
- Keep `StudioRunModelConfigService` as is. Keep per-app stop through bindings.
