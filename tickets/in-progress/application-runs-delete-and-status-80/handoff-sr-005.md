# Handoff SR-005: Architecture Design Complete, revised after ARCH-REV-002 (autobyteus-80)

- From: Solution Designer, 2026-12-09.
- To: Architecture Reviewer. Handoff rule: task_size Large, architectural_risk High.
- Task: autobyteus-80 in Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`, assigned by `/project_task_manager`.
- Supersedes: `handoff-sr-004.md`.
- Answers: ARCH-REV-002 (Pass) Low findings AR-006…AR-009, plus a design revision of my own.

## Why a revision after a Pass

The user asked whether the renumbered design principles make the architecture much better. I reread all of them and checked SR-004 against Principles 8 and 13. Your review accepted three SR-004 seams as recorded deviations. By those principles the reasons do not hold:

1. **Two `AgentRunService`/`TeamRunService` instances.**
   - The application instance differed only in being built *without* the optional `peerRunOf`/`applicationRunOf` (`agent-run-service.ts:149-150,155,162`; `team-run-service.ts:142-143,308,311`). That is behavior by absence.
   - It was also built with `APPLICATION_HOST_STANDALONE_RUNS` (`standalone-run-ports.ts:80-87`). That stub is a second copy of the eligibility rule the root manager already applies from the run's record (`standalone-agent-run-eligibility.ts:8-9`; `standalone-agent-run-root-manager.ts:140,161,219,241,341`).
   - The loop exists only if the owner calls the routed Stop. A method named for the owner avoids that without a second instance.
2. **Two publishers.**
   - Every dependency was optional, with a process fallback (`published-artifact-publication-service.ts:61-90`).
   - The relay for a run that is no longer live is already decided by the run's record (l.198).
3. **Found while checking 1:** the supervisor's `applicationHost?` input is optional, and the standalone host leaves it out (`general-process-run-supervisor.ts:330,350,399`; only `build-studio-server.ts:333` passes it).

## What changed (design only; requirements unchanged and Approved at SR-004)

- **Run services:**
  - one `AgentRunService` and one `TeamRunService`, with `peerRunOf` and `applicationRunOf` required;
  - routed `terminateAgentRun`/`terminateTeamRun` for any caller;
  - `terminateAgentRunAsOwner`/`terminateTeamRunAsOwner` for the app's scope, with an architecture test that only `application-platform/execution` calls them.
- **Removed:** `APPLICATION_HOST_STANDALONE_RUNS`.
- **Publisher:** one `PublishedArtifactPublicationService`, built by the supervisor with required dependencies. The relay for a run that is no longer live comes from `AgentRunManager.executionProfile(profileKindOf(context))`.
- **Team admission:** app teams are admitted by the process `DefinitionAdmissionService`, which already admits application-owned Teams. An invalid app team is now refused at start with the coded error.
- **`applicationHost`:** required, and both hosts pass it. U19 parity: the standalone host now routes and refuses app runs.
- **Review findings:**
  - AR-006: `ApplicationRunAccess` members are listed exactly with their users (Dependency Rules). No catalog services; the profile builder needs no stores.
  - AR-007: three stale statements corrected.
  - AR-008: `executionProfileKindOf(agentRunId)` is the name for the live-run read.
  - AR-009: SCN-014 is now U22 / DS-025, with its walk and test.

Where to read it:
- `design-spec.md`: Solution basis, Health Assessment (new trigger; deviations: none), Dependency Rules, Interfaces, Removal plan, Overlap Pass 4, Walk, Sequence, Tradeoffs.
- `use-case-spines.md` §10 (Pass 4), plus U4, U6, U19 and U22.
- `solution-revision-record.md`: SR-005.

## Downstream state

The implementation engineer started from SR-004 on your Pass. I told it to build step 1, deletion, observation and `RunningAgents`, and to hold the run-service and publisher parts of steps 2–3 until SR-005 is reviewed.

FU-003 was sent at once as urgent to `/project_task_manager`. It is now Task autobyteus-82 and waits for the user's decision.

## Workspaces

Unchanged:
- Platform: `/home/autobyteus/workspace/autobyteus-80`, branch `autobyteus-80-application-run-lifecycle`, target `personal`.
- Lead Radar: `/home/autobyteus/workspace/autobyteus-lead-radar-80`, branch `autobyteus-80-delete-searches`, target `main`.
