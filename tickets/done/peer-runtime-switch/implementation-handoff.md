# Implementation Handoff — autobyteus-18 (`peer-runtime-switch`)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: `task_size = Small`, `architectural_risk = Low`; the Solution Designer's handoff rules sent the package directly to implementation (no independent architecture review). Implementation handoff rules (2026-11-30): Small/Medium + Low → `/api_e2e_engineer` (direct API/E2E, no Code Reviewer).
- Requirements doc: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/requirements-doc.md` (SR-001, Approved)
- Investigation notes: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/investigation-notes.md`
- Solution revision record: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/solution-revision-record.md`
- Design spec: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/design-spec.md` (SR-001, Ready)
- Supplemental task artifacts: none
- Design review report: `N/A — not applicable` (independent architecture review not selected)
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: `N/A` (initial implementation)

## Current Implementation Summary

`canSwitchRuntime` no longer excludes peer-started runs: a stopped, started standalone Agent run that is not application- or system-owned may switch its agent runtime from Settings, whoever delegated it. Because `stoppedRunHandOver` reads that rule, a started peer-started run's hand-over capability is now `available`. The refusal for the runs that remain excluded uses the DEC-002 text. Unit tests cover the peer Agent Save (AC-001), the hand-over capability (AC-002), the new refusal text (AC-006) and a peer-started Team Save (AC-005). Three module docs and one code comment were synced. Nothing after the rule changed.

- Implementation cycle: `Initial`
- Implementation revision record: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Branch / commits: `fix/autobyteus-18-peer-runtime-switch`; implementation commit `1b82e85896` (code, tests, docs and the Solution Designer's ticket documents); this handoff, the revision record and the evidence are in the commit after it (see `git log -2`).

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md § Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the change is one predicate clause, one refusal string, three comments, two test files and three doc passages (65 insertions / 21 deletions in 8 files). No contract, persistence, wire, concurrency or ownership change. None of the design's escalation triggers fired: the Team Save accepts a peer-started tree without a code change and keeps `delegatedFrom` (AC-005 test); the Agent Save commits through the unchanged `commitRunRuntimeSwitch`. The activation (`activateSwitched`) and the delegator's message path were not changed and are left to the two-node E2E.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes` — reviewed the full diff against the design's Final File Responsibility Mapping, Removal Plan and Change Scope; searched source, tests (gated E2E included), web and docs for the old refusal text, other `canSwitchRuntime` / `stoppedRunHandOver` clients and peer-refusal assertions; none remain.
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 (REQ-001, AC-001) | Settings Save of a stopped peer-started Agent run with another runtime is accepted as a pending switch | `standalone-agent-run-eligibility.ts` `canSwitchRuntime` = `isCollaborationEligibleStandaloneRun(m) && Boolean(m.startedAt)`; `StandaloneStoppedRunSelectionUpdater.plan` → `commitRunRuntimeSwitch` (unchanged) | Implemented. Unit: peer run's Save validates with `handOver: "available"`, commits the switch, returns `UPDATED` "Agent runtime and model saved. The agent runtime changes when you send your next message." |
| BEH-004 (REQ-001, AC-002) | Peer-started run's model options use hand-over `available` | `stoppedRunHandOver` (reads `canSwitchRuntime`) → `studio-run-model-config-service.ts:74` and the Save's validation context | Implemented through the rule; unit asserts `available` for a started peer run, `no_session` for a never-started one, `unavailable` for application/system-owned |
| BEH-003 (REQ-002, REQ-003, AC-003, AC-004) | The next message (delegator's or the user's) makes the pending switch real; replies reach the delegator | No code change: `RemoteMessageReceiver.accept` → `StandaloneAgentRunRoot.acceptRemoteMessage` → `whenReady` → `activateRunAgent` → `activateSwitched` | Not changed; left to the two-node E2E (API/E2E) and the post-merge real-node check (DEC-003) |
| BEH-002 (REQ-004, AC-005) | Peer-started Team member switches as in a local Team | No code change: `AgentTeamRunManager.updateStoppedSelections` | Proven by a new unit test: tree with `delegatedFrom.nodeId`, member Codex → AutoByteus Save is `UPDATED` with the member's `pendingRuntimeSwitch`, and `delegatedFrom` kept. ASM-001 validated |
| BEH-005 (REQ-005, AC-006) | Application-owned, system-owned and never-started runs still refused; text names the remaining rule, no peer mention | `standalone-stopped-run-selection-updater.ts:134` | Implemented (DEC-002 text exactly); field error unchanged; unit asserts nothing is validated or committed and the message does not match `/peer/i` |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-server-ts/src/agent-execution/services/standalone-agent-run-eligibility.ts` — rule clause and `isPeerStarted` import removed; doc comments.
- `autobyteus-server-ts/src/agent-execution/services/standalone-stopped-run-selection-updater.ts` — refusal text.
- `autobyteus-server-ts/src/agent-execution/services/standalone-automatic-runtime-switch.ts` — header comment only.
- `autobyteus-server-ts/tests/unit/agent-execution/standalone-stopped-run-selection-updater.test.ts` — rule assertions rewritten; AC-001, AC-002, AC-006 tests; the peer row removed from the refusal `it.each`.
- `autobyteus-server-ts/tests/unit/agent-team-execution/team-run-model-selection-save.test.ts` — harness takes an optional `delegatedFrom`; AC-005 test.
- `autobyteus-server-ts/docs/modules/run_history.md`, `run_events.md`, `llm_management.md` — rule descriptions synced.

## Important Assumptions

- ASM-001 (peer-started Team members already switch) is confirmed by the AC-005 unit test with no code change.
- The web needs no change: it already offers the runtime for every Agent run (design: `ExistingRunSettings.vue:82`); the refusal text is server-side only and has no web or mobile client matching it (searched).

## Known Risks

- RSK-001 (design): the peer-started Team case is proven by a unit test only.
- RSK-002 (design): the real-node check (DEC-003) needs this node's app running the merged code and a message from the delegating node; it belongs to delivery.
- AC-003 / AC-004 rely on the unchanged activation path; they are not proven by implementation checks and need the two-node E2E.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the rule kept its single owner; the Agent Save, Team Save and automatic switch now agree on peer runs.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` — the `isPeerStarted` import in the eligibility file and the stale peer-refusal assertions. `isPeerStarted` itself stays (used by `peerDelegatedFromOf` and its tests).
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` — eligibility 26 lines, updater 181 lines, automatic switch file +1 comment line; largest delta 14 lines.
- Notes: the design asked the automatic-switch header to keep that `canSwitchRuntime` is the Settings rule without the peer contrast; it now reads "It does not read `canSwitchRuntime`, which is the person's Settings rule."

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md § Persisted Data / State Transition Decision
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: N/A; existing `run_metadata.json` files are read as before.
- Migration implementation and focused checks: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- `pnpm` is not on this machine's PATH; the checks used `corepack pnpm` (pnpm 10.28.2 from `packageManager`) with Node v22.23.2 from `~/.nvm`. A wrapper `/tmp/peer-runtime-switch-bin/pnpm` (`exec corepack pnpm "$@"`) was put first on PATH so package scripts that call `pnpm` work.
- Setup done in the worktree: `pnpm install --frozen-lockfile`, then `pnpm -C autobyteus-server-ts prebuild` (Prisma client and shared packages; unit tests importing the Team manager fail with "Cannot find module '.prisma/client/default'" without it). The prebuild leaves untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/`; they are not committed.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution/standalone-stopped-run-selection-updater.test.ts tests/unit/agent-team-execution/team-run-model-selection-save.test.ts tests/unit/agent-execution/standalone-agent-run-lifecycle-service.test.ts tests/unit/agent-execution/standalone-automatic-runtime-switch.test.ts tests/unit/run-history/services/studio-run-model-config-service.test.ts tests/unit/run-history/store/agent-run-metadata-store.test.ts --no-watch --reporter=verbose` | `1b82e85896` | Linux, Node 22.23.2, pnpm 10.28.2 | `standalone-agent-run-eligibility.ts`, `standalone-stopped-run-selection-updater.ts`, `standalone-automatic-runtime-switch.ts`, standalone lifecycle, Team Save (`AgentTeamRunManager.updateStoppedSelections`), studio model config service, metadata predicates | AC-001, AC-002, AC-005, AC-006; BEH-001, 002, 004, 005 | Pass | `tickets/in-progress/peer-runtime-switch/evidence/IMP-01-focused-unit-excerpt.log`, `IMP-01-focused-unit.log` | `Tests  86 passed (86)`; the seven `autobyteus-18` / "whoever delegated it" test lines marked `✓` |
| IMP-02 | `pnpm -C autobyteus-server-ts typecheck` | `1b82e85896` (source and tests) | Same | Server `src` and `tests` type policy | — | Pass | `tickets/in-progress/peer-runtime-switch/evidence/IMP-02-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)` and `[typecheck] PASS` |

- Reproduction: before the source change, the rewritten updater test file failed 6 of 16 tests (rule, hand-over capability, peer Save, three refusal texts) on the unchanged code; after it, all passed. That red run was observed, not saved as a file.
- Not run, and why:
  - Full `test:unit`, `test:integration`, web typecheck: the change is one server predicate and a string with two server readers; the focused files and the server typecheck cover them. Left to API/E2E if it wants a broader sweep.
  - Two-node E2E (AC-001, AC-003, AC-004 across nodes): owned by API/E2E.
  - Real-node check (DEC-003): owned by delivery after merge.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable` — backend-only change; the web already offers the runtime for every Agent run, and only the server rule and refusal text changed (requirements: UI applicable `No`).

## Downstream Coverage Hints / Suggested Scenarios

- `tests/e2e/remote-collaboration/` has the two-server harness (`remote-delegation-two-server.e2e.test.ts`) with the scripted AGY CLI; the design suggests extending it or adding a sibling file.
- Suggested case (design § Guidance, handoff item 6): alpha delegates an Agent to beta → stop the run on beta → `updateStoppedAgentRunSelection` on beta with another runtime and a valid model (expect `UPDATED`, pending switch in beta's `run_metadata.json`, `delegatedFrom` kept) → alpha's agent sends `send_message_to` by run ID → the run answers on the new runtime in the same run, with the switch marker and earlier conversation, and the reply reaches alpha (AC-003). Repeat with beta's own user message (AC-004).
- Worth asserting on beta after the Save: model options for the run report hand-over `available` (AC-002 at the GraphQL boundary).
- Negative control: an application-owned or system-owned run's Save with another runtime still returns `VALIDATION_FAILED` with "This run cannot change its agent runtime. Only a started Agent run that no application or system feature owns can." (AC-006).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-001 across nodes, AC-003 and AC-004: two-node E2E (API/E2E).
- AC-003 with a real peer-delegated run: post-merge real-node check by delivery (DEC-003, RSK-002).
