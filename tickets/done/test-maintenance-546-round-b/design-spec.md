# Design Spec — test-maintenance-546, Round B (REQ-009, REQ-015)

## Solution And Approval Basis

- Package: `test-maintenance-546-round-b` (Project Task `autobyteus-546`, Round B of three; DEC-001)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546-round-b`, `codex/test-maintenance-546-round-b`; base `origin/personal` @ `445f5f2c9f` (Round A merged); finalization target `origin/personal`. Not installed yet.
- Approved requirements: the archived Round A ticket `tickets/done/test-maintenance-546/requirements-doc.md` (SR-001/SR-003): **REQ-009** (remove the test-only GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection`; callers to product paths or service-level helpers; docs) and **REQ-015** (the file-preview probe opens the copy as its own Team run; N-001..N-009 pass). Approved within the direction (the Task's item 1 and DEC-006), user informed. Its investigation notes there hold the verification table.
- Solution revision: `SR-004` (Round B design; the revision record continues in this folder)
- Authorities read: skill `architecture-design.md`, `design-principles.md` (Principles 7, 8, 13, 16; Data Contract 17); project `DESIGN.md` (rule 9: no compatibility between versions; rule 11: tests follow the code), `TESTING.md`.

## Current-State Read (evidence, 2026-11-30)

- `autobyteus-server-ts/src/api/graphql/types/agent-run.ts:257-275` `@Mutation restoreAgentRun(agentRunId)` → `AgentRunService.restoreAgentRun` (the service method stays: product uses it, `agent-run-service.ts:202`). Return type `RestoreAgentRunResult` (`agent-run.ts`).
- `src/api/graphql/types/agent-run-collaboration.ts:51-57` `@Query agentRunCollaborationMemberProjection(runId, memberAddress, agentRunId)` → `getStandaloneRootMemberViewProjectionService().getProjection` (`src/standalone-agent-run-root/services/standalone-root-member-view-projection-service.ts`): answers only a standalone run's **peer** child (autobyteus-278). Its type `AgentRunCollaborationMemberProjectionPayload`. The service's only consumer is this resolver; the composition sets it (`compositions/collaboration-composition.ts:82,339`).
- No product client calls either field: the web's only occurrences are `autobyteus-web/generated/graphql.ts` (codegen) and probes; the web reads a peer run's conversation through its own stream `/ws/peer-run` (`services/peerRuns/peerRunStreams.ts:26`), a local child by its own run (`GetRunProjection`, `GetTeamMemberRunProjection`, `GetRunTree`).
- Callers: `restoreAgentRun` — 38 files (server E2E 30, integration 5, unit 3, web probes 2); `agentRunCollaborationMemberProjection` — 12 server E2E files and 2 web probes (lists in the Round A investigation's command output; re-list with `grep -rln`).
- Docs: `docs/modules/standalone_agent_run_root.md`, `docs/features/artifact_file_serving_design.md`.

## Task Size And Architectural Risk (Mandatory)

- `task_size`: `Medium` — two resolvers, one service and its wiring removed, the generated web client regenerated, two docs; ~55 test/probe files changed mechanically (content volume, not architecture: the content-heavy guardrail).
- `architectural_risk`: `Low` — the removed GraphQL fields have no product client (evidence above); DESIGN.md rule 9 makes the schema change a clean cut; no data, no runtime owner changes.
- Escalation trigger: any product client found using either field, or a test whose purpose cannot be kept on a product path or a service helper → stop, report `Design Impact`.

## Data Contract

Exchanged shape removed: the two GraphQL fields and their payload types (`RestoreAgentRunResult`, `AgentRunCollaborationMemberProjectionPayload`). Readers: none in product (checked). Nothing added.

## Change

1. **Server:** remove `restoreAgentRun` (resolver and `RestoreAgentRunResult` if unused elsewhere), `agentRunCollaborationMemberProjection` (resolver, payload type), `StandaloneRootMemberViewProjectionService` with its process lookup and composition wiring, when nothing else reaches them (Principle 7: prove with grep and the typecheck). Keep `AgentRunService.restoreAgentRun`.
2. **Web:** regenerate `generated/graphql.ts` with the repository's own command (`codegen:local`; `codegen:check` green).
3. **Callers — one rule, recorded per file in a table in the implementation handoff:**
   - In-process server tests (E2E, integration, unit) that need a run restored without input: call the service (`AgentRunService.restoreAgentRun` through the test's own composition/app handle), through one small shared test helper rather than copies (Principle 11).
   - Tests whose behavior is the user's flow (a stopped run continues when the user sends a message, or opens): use that product path (the agent stream's `SEND_MESSAGE`, `GetRunProjection`, `GetRunTree`, `GetTeamMemberRunProjection`).
   - Built-server tests (a separate server process: `restart-reminder-built-server`, `helpers/built-studio-roots.ts`) have no in-process handle: use the product path (the message that restores), and keep each case's assertion about what restore shows; note any case whose meaning changes.
   - Reads of a local child's conversation: by the child's own identity (`getRunProjection(childRunId)` or the team member read). Reads of a **peer** child (`remote-delegation-two-server`): the peer-run stream `/ws/peer-run` as the web does, or the peer node's own `getRunProjection` (the second server is in the test).
   - Unit tests of the removed resolvers are deleted with them; `agent-run.test.ts` keeps its other cases.
4. **Docs:** `standalone_agent_run_root.md` and `artifact_file_serving_design.md` stop naming the removed fields and service.
5. **REQ-015 — file-preview probe** (`autobyteus-web/tests/e2e/event-monitor-file-preview-probe.mjs`): rebuild its journey so the delegated copy opens as its own Team run (resume config + member hydration, as since autobyteus-461), keeping Round A's fixture loading and instance-stop repairs; N-001..N-009 pass on a packaged build.

## Removal Plan

| Item | Why | Evidence required |
| --- | --- | --- |
| `restoreAgentRun` mutation, `RestoreAgentRunResult` | test-only (rule 11) | no product reference; typecheck |
| `agentRunCollaborationMemberProjection` query, payload type | test-only | as above |
| `StandaloneRootMemberViewProjectionService`, its `set…/get…` lookup and composition wiring | only reader was the removed query | grep + typecheck |

## Verification (for implementation and API/E2E)

- Server typecheck and web typecheck at baseline; `codegen:check` green.
- Every changed test file runs and passes (gated ones with their gates; built-server ones after `build`); unit and integration suites green.
- The two web probes that used the fields and the file-preview probe run to a result (N-001..N-009 pass).
- `grep -rn "restoreAgentRun\b" autobyteus-server-ts/src/api autobyteus-web` and `grep -rn "agentRunCollaborationMemberProjection\|StandaloneRootMemberViewProjection"` return nothing outside `tickets/`.

## Guidance

- Install first (`pnpm install --frozen-lockfile`, server `prebuild`, `test:integration:prepare`, `nuxi prepare`) per TESTING.md.
- Isolated data only; no release.
- Round C (items 7, 11, REQ-014, 15, 18) follows on its own branch.
