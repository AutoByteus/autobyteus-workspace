# API/E2E Coverage Investigation — autobyteus-18 (`peer-runtime-switch`)

## Investigation Meta

- Requirements Doc: `tickets/in-progress/peer-runtime-switch/requirements-doc.md` (SR-001, Approved)
- Investigation Notes: `tickets/in-progress/peer-runtime-switch/investigation-notes.md`
- Solution Revision Record: `tickets/in-progress/peer-runtime-switch/solution-revision-record.md`
- Design Spec (required on every route): `tickets/in-progress/peer-runtime-switch/design-spec.md` (SR-001, Ready; Small + Low)
- Supplemental Task Artifacts: none
- Design Review Report: `N/A — not applicable` (direct route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `tickets/in-progress/peer-runtime-switch/implementation-handoff.md` (IR-001)
- Implementation Revision Record: `tickets/in-progress/peer-runtime-switch/implementation-revision-record.md`
- Code Review Report: `N/A — not applicable` (direct Small + Low route, Code Reviewer skipped)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `tickets/in-progress/peer-runtime-switch/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001 (commits `1b82e85896` code, `98cdf9395f` handoff/evidence)
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

One rule changed: `canSwitchRuntime` no longer excludes peer-started runs (`delegatedFrom.nodeId`). Its two readers follow it: the Settings Save (`StandaloneStoppedRunSelectionUpdater.plan`) accepts another runtime for a stopped, started, peer-delegated Agent run (AC-001), and `stoppedRunHandOver` reports `available` for it, which the model options and the Save's native capacity check read (AC-002). The refusal text for the runs still excluded is the DEC-002 text (AC-006). Nothing after the rule changed: the commit, the activation on the next input (`activateSwitched`), the remote inbound message path and the back-link are unchanged code that now meets a pending switch on a peer-started run (AC-003 from the delegating agent on the peer node, AC-004 from this node's user). The Team Save needed no change (AC-005, unit). Escalation triggers in the design: activation not reaching `activateSwitched`, the delegator's message refused or unanswered, `delegatedFrom` lost, the Team Save refusing a peer-started tree.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (person on the hosting node stops, saves another runtime, sends a message), SCN-002 (delegating agent on the peer node messages the run by run ID with `node`), SCN-003 (Team member, unit only, per AC-005's verification intent), SCN-004 (excluded runs refused, unit per AC-006's intent).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - SCN-A1: the switch back (TESTING.md Rule 10): the peer-delegated run returns to the runtime it already used, with a restart of the hosting node between the Save and the message of the return (an idle-shut-down or restarted hosting node is real use: delegated runs idle out after the grace period, and the node's app restarts).
  - SCN-A2: the person undoes a saved switch by selecting the previous runtime again (AC-001's alternate), through the same Settings Save.
  - SCN-A3: a native-model replacement of smaller context capacity offered and accepted for the peer run (the observable effect of hand-over `available` at the GraphQL model-options and Save boundary, AC-002).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 Settings Save of a stopped peer-started Agent run with another runtime | Changed (refused → accepted, pending switch) | design DS-001; handoff trace | Unit (IMP-01, reused) + GraphQL Save on the hosting node of a real peer-delegated run (new E2E) |
| BEH-004 hand-over capability of a peer-started run | Changed (`unavailable` → `available`) | design DS-005 | Unit (IMP-01) + GraphQL `agentRunModelOptions` and a capacity-reducing native Save on the real peer run (new E2E) |
| BEH-003 next message (delegator's or user's) makes the switch real; replies reach the delegator | Preserved code, newly reachable state | design DS-002, DS-003; escalation triggers | Two built nodes paired by invite; real `send_message_to` from alpha's agent and real composer message on beta (new E2E) |
| BEH-002 Team Save with peer-started tree | Preserved, newly tested | AC-005 | Unit (IMP-01, reused) |
| BEH-005 refusal for application-/system-owned and never-started runs, new text | Changed text | DEC-002, AC-006 | Unit (IMP-01, reused); no E2E test asserts the old text (searched) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `canSwitchRuntime`, refusal text | IMP-01 unit (86/86) | None for the predicate itself | — |
| API / transport / contract | Yes | GraphQL `updateStoppedAgentRunSelection`, `agentRunModelOptions` on a peer-started run | Unit with fakes only | Real resolver → service → metadata store chain on a real peer-started run | Built-server E2E |
| Frontend component / state | No | Web already offers runtimes for every Agent run (`ExistingRunSettings.vue:82`) | — | — | — |
| Browser integration / user journey | No | Server-side rule only | — | — | — |
| Authentication / session / permissions | No | Peer request signing unchanged | Existing RC suite | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes (newly reachable) | Activation of a pending switch on a peer-started root (restored by the remote inbound message, and after a node restart) | Unit lifecycle tests (local runs) | The peer-inbound restore path meeting a pending switch; restart between Save and message | Two built nodes |
| Persisted-data transition | No | `Not Affected`; existing `pendingRuntimeSwitch`; `delegatedFrom` must be kept | Unit | `delegatedFrom` kept through real commit and activation | Two built nodes (read `run_metadata.json`) |
| Worker / queue / distributed coordination | Yes (newly reachable) | Delegating node → hosting node message by run ID, reply over the back-link after the switch | Existing RC suite (no switch) | The reply path after a switch | Two built nodes |
| External integration | No | Runtimes are scripted (AGY CLI fixture, LM Studio stand-in) | — | Paid inference is not part of the change | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch` (branch `fix/autobyteus-18-peer-runtime-switch`)
- Project type and runtime stack: pnpm monorepo; Node/TypeScript Fastify + GraphQL server (`autobyteus-server-ts`), Nuxt/Electron web
- Project testing guideline path(s): `TESTING.md` (repository root). No closer `TESTING*.md` under `autobyteus-server-ts`.
- Conflicting, missing, or unclear project instructions: `pnpm` not on PATH; `corepack pnpm` via the wrapper `/tmp/peer-runtime-switch-bin/pnpm` (same as implementation). Node 22.23.2 from `~/.nvm`.
- Changed build-input paths: `None` (`git diff --name-only 393eb49593...HEAD`: server `src`, unit tests, docs, ticket files). No fresh-start build case.
- Required environment variables or secrets available: `N/A` (no provider keys; scripted runtimes)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Test layers, Choosing the path | Layers | Server E2E for API journeys; one file with `vitest run <path> --no-watch` |
| `TESTING.md` § Environments (Install and build first, Node version, Clean environment elsewhere, Node credentials, Runtimes without a model, Data) | Setup and isolation | `pnpm -C autobyteus-server-ts build` for `dist/app.js`; Node 22; run E2E with `env -i PATH HOME=<temp> TMPDIR`; built children get `builtServerLaunchEnvironment()`; nodes paired by invite (`tests/e2e/helpers/pair-nodes.ts`); scripted AGY CLI `tests/fixtures/agy-failure-cli.mjs`; own data roots/ports/processes |
| `TESTING.md` § Rules 9, 10 | Failure handling; switch coverage | Find the cause of every failure; a switch case goes A → B → A with a restart between Save and the message of the return |
| `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (header and helpers) | Two-node pattern | Actor helpers (composer message, `CALL_TOOL` real tool calls, `receives`), back-link wake by the delegator's linked message (RC-12/RC-13) |
| `tests/e2e/remote-collaboration/peer-background-task-status.e2e.test.ts` | Compact two-node harness | Built nodes, `setRemoteCollaborationEnabled`, `pairNodes`, delegation via `CALL_TOOL:delegate_task` |
| `tests/e2e/runtime/runtime-switch-native-built-server.e2e.test.ts` | Switch assertions and LM Studio stand-in | Native runtime via `LMSTUDIO_HOSTS` + `reloadProviderModelCatalog`; markers (`system.runtime_handover`), segments, manifest, hand-over notice in the native request |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | worktree root | `pnpm -C autobyteus-server-ts build` | Node 22.23.2 | exit 0, `dist/app.js` | untracked output |
| Node alpha, node beta (built servers) | `autobyteus-server-ts` | spawned by the test: `node dist/app.js --data-dir <tmp>/<node> --host 127.0.0.1 --port <free>` | own data root, DB, HOME, port | GraphQL `{__typename}` | SIGTERM (SIGKILL after 15 s), temp root removed |
| LM Studio stand-in (beta's native runtime) | in test process | `http.createServer` on 127.0.0.1:0 | two models, 32768 and 8192 context | listening | closed in `afterAll` |
| Scripted AGY CLI | — | `ANTIGRAVITY_CLI_COMMAND`, `AGY_FAKE_CASE=linked_skills` | no provider calls | `--version` exit 0 | processes end with their server |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agent definitions (alpha delegator, beta shared worker on the native runtime) | GraphQL `createAgentDefinition` | test-owned DBs only | temp root removed |
| Peer pairing | `pairNodes` (invite) | no invite/secret printed or stored in evidence | temp root removed |
| Peer-started run on beta | alpha's agent calls the real `delegate_task` with `node` | never touches `~/.autobyteus` | temp root removed; receipt kept |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/agent-execution/standalone-stopped-run-selection-updater.test.ts` | Rule, hand-over, peer Save, refusal text (rewritten in IR-001) | AC-001, AC-002, AC-006 | Still Valid | IMP-01 | Reuse |
| `tests/unit/agent-team-execution/team-run-model-selection-save.test.ts` | Peer-started Team Save (added in IR-001) | AC-005 | Still Valid | IMP-01 | Reuse |
| `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | Remote delegation, messages, idle/restore; no switch | REQ-003 preserved | Still Valid (no assertion on the removed rule; searched for "no peer node started", `cannot change its agent runtime`, peer `unavailable`) | grep | None |
| `tests/e2e/runtime/runtime-switch-*-built-server.e2e.test.ts`, `agy-switch-back-built-server.e2e.test.ts`, `stopped-run-model-config-graphql.e2e.test.ts` | Switch of local runs (standalone, delegated copy, members) | Preserved (316/348) | Still Valid (unchanged path for local runs; no peer-started case; no refusal text asserted) | grep | Out of scope to rerun: the change only widens the predicate; local runs' result of `canSwitchRuntime` is unchanged |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-002, AC-005, AC-006 | Server unit | Reused | IMP-01 | Ran on `1b82e85896`; the only later commit `98cdf9395f` changes ticket files only; evidence has header and pass lines |
| API-02 | — (type policy) | Server typecheck | Reused | IMP-02 | Same commit reasoning |
| API-03 | AC-001, AC-002, AC-003, REQ-001, REQ-002, REQ-003 | Two built nodes: GraphQL on beta, alpha agent's real `send_message_to` by run ID, remote inbound restore, activation, back-link reply | Durable | New file `tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts`, case PRS-01: alpha delegates beta's native worker; beta stops it; `agentRunModelOptions` lists the smaller native model; Save to it is `UPDATED` (hand-over, not the capacity refusal); Save to AGY `UPDATED` with the approved message, pending switch, `delegatedFrom` kept; Save back to native cancels the pending switch; Save AGY again; alpha's delegator sends by run ID a message that asks the run to answer it; the run answers on AGY in the same run (marker first in the new file, archived native segment, hand-over notice before the message, earlier conversation, live view and stored projection), the reply reaches alpha's delegator from node beta | Real changed boundary across nodes; repository had no peer-started switch case |
| API-04 | AC-004, REQ-002, REQ-003, Rule 10 | Same two nodes; composer on beta; restart of beta | Durable | Same file, PRS-02: beta stops the run, Saves native, restarts; beta's user message switches it back (native request carries notice before the text; second marker; segments native, AGY); then beta stops/Saves AGY and beta's user message asks the run to answer alpha: third switch, reply reaches alpha; fourth hop: beta Saves native, alpha's delegator messages the run by run ID and that message makes the switch (the LM Studio stand-in records the notice before alpha's message); `delegatedFrom` equal throughout; the chat keeps all four markers | AC-004 from the user's message, with the switch back and a restart; the fourth hop reads the notice on the peer-inbound path (the scripted AGY CLI does not record its input on a tool-call turn) |
| API-05 | AC-002, AC-001 (discrimination) | Same file against a dist built with the base rule | Temporary Probe | `git show 393eb49593:<eligibility file> > <file>`, build, `vitest run … -t PRS-01`; restore with `git checkout`, rebuild | Shows the new E2E fails on the old rule (not vacuous); a temporary source revert is not durable by nature |
| API-06 | — | Server typecheck incl. the new test file | Existing Test | `pnpm -C autobyteus-server-ts typecheck` | IMP-02 predates the new test file |
| API-07 | — | Web typecheck | Existing Test | `pnpm -C autobyteus-web typecheck` | TESTING.md: both typechecks for any TypeScript change; not run by implementation |
| API-08 | AC-001, AC-002, AC-005, AC-006 (regression) | Server unit folders `agent-execution`, `agent-team-execution`, `run-history`, `llm-management` | Existing Test | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution tests/unit/agent-team-execution tests/unit/run-history tests/unit/llm-management --no-watch` | TESTING.md: a replaced refusal → run the whole folders of the tests that asserted it |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-03, API-04 | `autobyteus-server-ts/tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts` (gate `RUN_AGY_FAILURE_E2E=1` with `ANTIGRAVITY_CLI_COMMAND`, as the sibling suites) | The peer-started switch is now product behavior; a later re-introduced peer gate anywhere on the path (Save, activation, inbound) would fail only here |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None (the stale unit assertions were already rewritten in IR-001).

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: build `dist`; the test starts alpha and beta, an LM Studio stand-in for beta, turns remote collaboration on and pairs by invite.
- Environment choices that materially affect the run: `env -i` clean environment, temp HOME; beta `LMSTUDIO_HOSTS=<stand-in>`; both `AGY_FAKE_CASE=linked_skills`; Node 22.23.2.
- Health / readiness checks: GraphQL answers; LM Studio models listed on beta.
- Seed data / fixtures: two definitions per the table above.
- Test identities: launch owner credential from the test setup; peer secrets from pairing (never written to evidence).
- Requirement-linked journeys: PRS-01, PRS-02.
- Evidence to capture: JSON receipt (`PEER_RUNTIME_SWITCH_E2E_EVIDENCE_DIR`), vitest verbose output, beta run metadata, raw trace manifest, marker records.
- Owned processes and temporary state to clean up: two server children, their AGY children, LM stand-in, temp root.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-003 with the real `computer_use_operator_8845e931…` run and its real peer node | DEC-003 assigns it to delivery after merge (needs this node's app on merged code and the real peer) | RSK-002 | No (delivery runs it; asks the user only if it cannot reach the peer node) | Delivery (DEC-003) |
| AC-006 at the GraphQL boundary (application-/system-owned run) | AC-006 verification intent is Unit; the refusal is the same updater branch the Save in API-03 passes through; creating an application-owned standalone run needs an application package and an application-owned launch | Low | No | None |
| Peer-started Team member switch across nodes (SCN-003) | AC-005 verification intent is Unit; RSK-001 accepted by design | Low | No | None |
| Real paid inference | Not part of the change | None | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one new E2E file)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: no build-input change; dist built on Node 22.23.2 (`evidence/API-00-server-build.log`). Updated during execution: API-04 gained the fourth hop; API-05 … API-08 added (see Planned Cases).
