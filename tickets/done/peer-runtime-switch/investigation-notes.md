# Investigation Notes — autobyteus-18 (peer-delegated runs switch their agent runtime)

## Investigation Meta

- Package identifier: `peer-runtime-switch`
- Request / ticket: Project Task `autobyteus-18` (Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`)
- Workspace root: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch`
- Repository mode: `Git`
- Task worktree / branch: `../autobyteus-worktrees/peer-runtime-switch`, branch `fix/autobyteus-18-peer-runtime-switch`
- Resolved base remote / branch / revision: `origin/personal` at `393eb49593` (fetched 2026-11-30 20:41 UTC)
- Finalization target remote / branch: `origin/personal` (no release, per the Task)
- Bootstrap result: worktree created by the previous runtime of this run (Codex App Server), interrupted at checkout; the Project Task Manager completed the checkout (Task comment 2026-11-30: lock and stale `index.lock` removed, clean). Verified clean on resume: `git status` shows `fix/autobyteus-18-peer-runtime-switch...origin/personal`, nothing changed.
- Bootstrap blocker: none
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate; 2026-11-30): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`, templates (requirements doc, investigation notes, solution revision record); project `AGENTS.md`, `TESTING.md` (node pairing and gates section).
- Investigation status: complete for requirements; architecture facts below.

## Initial Request And Clarifications

- Original request: the Task's description (Why, Facts, Direction, Constraints, Done when). The user, 2026-11-30, on a Computer Use Operator run on this Linux node delegated by a software engineering team on a peer node: "does not matter if it's dispatched from another node or from this node, the runtime switch should be independent, just like a task agent or task agent team dispatched from the current node."
- Clarifications received: none needed.
- User-supplied facts and constraints: the delegating node must still reach the run by run ID after the switch; application-owned and system-owned runs keep today's rule; no change on the delegating node expected.
- Initial ambiguity: whether a peer-started Team run's members are blocked too (answer: no, see BEH-002).

## Product And Domain Understanding

- Product area: run Settings of a stopped run (agent runtime and model), cross-runtime resume (autobyteus-316), members and copies (autobyteus-348), remote delegated runs (CM-10 … CM-12).
- Affected actors: the person using this node's app (desktop or phone) on a run another node delegated here; the delegating agent on the peer node, which keeps messaging the run by run ID.
- Terminology: "peer-started" / "peer-delegated" run = a run whose `delegatedFrom.nodeId` is set (`isPeerStarted`, `agent-run-metadata-types.ts:103`). The node that runs it owns it (CM-10).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30 | Code | `autobyteus-server-ts/src/agent-execution/services/standalone-agent-run-eligibility.ts` | The rule the Task names | `canSwitchRuntime = isCollaborationEligibleStandaloneRun && !isPeerStarted && startedAt`; `stoppedRunHandOver` returns `unavailable` for peer-started runs because of it | The one clause to remove |
| 2026-11-30 | Code | `standalone-stopped-run-selection-updater.ts:131-139` | The refusal the user saw | `VALIDATION_FAILED`, "This run cannot change its agent runtime. Only a started standalone Agent run that no peer node started can." | Message must drop the peer clause |
| 2026-11-30 | Code | `standalone-automatic-runtime-switch.ts` (header, `plan`) | Is the switch path itself unsafe for peer runs? | The automatic switch (autobyteus-646) already switches every run the node runs, "a run another node delegated here included (CM-10: its node owns it)"; it uses the same `commitRunRuntimeSwitch` and the same pending-switch activation | Strong evidence the activation path is already exercised for peer runs |
| 2026-11-30 | Code | `standalone-agent-run-lifecycle-service.ts:228-320` (`activateOnce`, `activateSwitched`, `activateInFreshSession`) | Activation of a pending switch | No `delegatedFrom` check; the pending field alone decides | None |
| 2026-11-30 | Code | `standalone-agent-run-root/domain/standalone-agent-run-root.ts:107-215`, `services/delegated-run-idle-shutdown.ts` | MP-1 of autobyteus-316 (registered root through idle shutdown) | Idle shutdown applies to every delegated run, local **or** peer (`options.delegatedFrom`), so local delegated runs (switchable since autobyteus-348) have the same registered-root situation. The stale inherited launch MP-1 worried about is resolved since FU-008: `AgentRunService.updateStoppedSelection` → `standaloneRuns.refreshInheritedLaunch` (`agent-run-service.ts:377-380`, `standalone-agent-run-root-manager.ts:200-205`) | MP-1 no longer distinguishes peer runs |
| 2026-11-30 | Code | `agent-team-execution/services/agent-team-run-manager.ts:292-355`, `team-run-delegated-launch-plan.ts` | Is a peer-started Team's member blocked? | No peer or `delegatedFrom` check in the Team Save plan; member activation has none either (grep of `delegatedFrom` in `agent-team-execution` shows only idle shutdown, worker status, closed-Task fence, handoffs, remote links) | Peer-started Team members already switch by reading; add a test |
| 2026-11-30 | Code | `run-history/services/studio-run-model-config-service.ts:69-75, 98-136` | Model options and Save wrapper | Model options use `stoppedRunHandOver` (peer → `unavailable`, so the model list treats a peer run as unable to hand over); Save refuses only application-owned live runs | Follows the rule change automatically |
| 2026-11-30 | Code | `autobyteus-web/components/run-settings/ExistingRunSettings.vue:82` | Does the web lock the runtime for peer runs? | `:runtime-locked="kind !== 'agent'"`: a peer-started Agent run opened on this node offers runtimes; the server refuses (the user's report) | No web change |
| 2026-11-30 | Code | `remote-collaboration/inbound/remote-message-receiver.ts:124-170`, `standalone-root-message-delivery.ts:133-150` | Delegator's message after the switch | A linked message from the delegating node resolves (or restores) the run's root and makes its agent ready (`whenReady` → lifecycle activation), which is where a pending switch becomes real. The back-link is built from `metadata.delegatedFrom`, which the switch commit keeps | Delegating node reaches the run unchanged |
| 2026-11-30 | Doc | `autobyteus-server-ts/docs/design/collaboration_model.md` CM-7, CM-10 | Governing contract | CM-10: "The node that runs a delegated run owns it: runtime, memory, message log and lifecycle"; CM-7: every delegated run is an ordinary run and a root of its own | Contract basis for the change |
| 2026-11-30 | Doc | `docs/modules/run_events.md:86`, `run_history.md:206-208`, `llm_management.md:240` | Docs naming the peer rule | Three passages describe the exclusion | Update in this ticket |
| 2026-11-30 | Doc | `autobyteus-web/docs/remote_access.md:25` | Delegating node's view | On the delegating node a remote run's Settings say "can be changed only on that node"; `run_events.md:86`: the delegating node shows the new launch on its next summary read | Delegating node needs no change |
| 2026-11-30 | Doc | `tickets/done/cross-runtime-resume/design-spec.md:60` (MP-1), `tickets/done/runtime-switch-members/requirements-doc.md:44` | Why peers were excluded | 316: scope + MP-1 concern; 348: "Delegated runs on a peer node (`nodeId` copies; they run on that node)" out of scope. No product reason | Exclusion was scope only |
| 2026-11-30 | Data | `~/.autobyteus/server-data/memory/agents/computer_use_operator_*/run_metadata.json` | Real peer runs | 4 runs with `delegatedFrom.nodeId = srv_m9VFfqY8fkw96lgKPiQBf4yFB6Et0n6X` (e.g. `computer_use_operator_8845e931…`, antigravity_cli / gemini-4-neon-medium, started 2026-11-30 19:51) | Real target for the final check |
| 2026-11-30 | Data | `~/.autobyteus/server-data/memory/agent_teams/*/team_run_execution_tree.json` | Real peer-started Team runs | None on this node (only local `delegatedFrom` without `nodeId`) | Team path proven by tests, not by a real run |
| 2026-11-30 | Code | `tests/unit/agent-execution/standalone-stopped-run-selection-updater.test.ts:32-33, 99` | Tests asserting the old rule | Two assertions expect a peer-started run to be refused | Rewrite to the approved behavior |
| 2026-11-30 | Doc | `TESTING.md` § node access, gates, scripted AGY CLI | How to prove a two-node case | In-process nodes (`startStudioE2eRuntimeServer`), pairing by invite (`tests/e2e/helpers/pair-nodes.ts`), scripted AGY CLI for runs without provider calls; existing suites in `tests/e2e/remote-collaboration` | Verification intent |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Run Settings Save of a stopped Agent run on this node | Stop the run → Settings → choose another runtime and model → Save | Peer-started run: refused, `VALIDATION_FAILED`, "…that no peer node started can."; local or delegated-here run: pending switch saved; next message switches in the same chat | selection updater, eligibility | Read |
| BEH-002 | User | Team run Settings Save, member's runtime | Stop the Team → member's runtime/model → Save | Allowed for every Team run that is not application-owned, peer-started included (no peer check) | team run manager, launch plan | Read |
| BEH-003 | System | Automatic switch (Model Router, autobyteus-646) | Usage-limit event → quiet stop → commit → continue message | Already includes peer-started runs (CM-10) | automatic switch header | Read |
| BEH-004 | Contract | Delegating node messages the run by run ID (CM-10, CM-11) | Inbound linked message → root resolved/restored → agent made ready → message admitted | Works for a stopped peer run (activation on message); back-link from `delegatedFrom` | remote receiver, root delivery | Read |
| BEH-005 | User | Model list of a stopped run | Settings shows models with hand-over capability | Peer run: `unavailable` → a model that needs a hand-over is refused | `stoppedRunHandOver`, studio service | Read |

## Relevant Codebase And Technical Facts

| Path | Current Responsibility | Requirement Implication | Design Implication |
| --- | --- | --- | --- |
| `standalone-agent-run-eligibility.ts` | The one switch rule (Settings) and hand-over capability | Remove the peer clause | Single owner already; one-line change |
| `standalone-stopped-run-selection-updater.ts` | Save plan and refusal text | Refusal text describes the remaining rule | Text change |
| `standalone-automatic-runtime-switch.ts` | Automatic switch; comment cites the peer rule | — | Comment only |
| `agent-run-metadata-types.ts` `isPeerStarted` | Predicate | Still used by `peerDelegatedFromOf` (back-links) | Keep |
| Docs `run_history.md`, `run_events.md`, `llm_management.md` | Describe the rule | Must state the new rule | Doc sync |

## Structural And Payload Surface Inventory

- Payload surfaces: `run_metadata.json` is written by the existing switch commit; no new field. `delegatedFrom` is kept by the commit (spread of existing metadata).
- Structural surfaces: none new; the GraphQL Save and model-options surfaces are unchanged in shape.
- API or external-contract change: none (peer wire protocol unchanged). Persistence change: none. Security boundary: none (the change is on the node that owns the run; nothing crosses nodes). Concurrency/lifecycle: unchanged (transition lane, idle shutdown). Confirmed absent.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| User report | Settings Save on `computer_use_operator_*` peer run | Refusal text quoted in the Task | Reported by user; matches source text exactly | BEH-001 current behavior | Task description |
| Existing unit test | `canSwitchRuntime` with `nodeId` | Asserted `false` | Read (not run) | Test to rewrite | test file :32-33, :99 |

- Temporary diagnostics: None.
- Reproduction for implementation: the existing unit test `standalone-stopped-run-selection-updater.test.ts` turned to the new rule (it fails on the current code once rewritten).

## External Contracts, Standards, And Dependencies

| Contract | Authority | Relevant Behavior | Evidence | Risk |
| --- | --- | --- | --- | --- |
| CM-10 | `collaboration_model.md` | The hosting node owns a delegated run's runtime and lifecycle | Doc | None: the change aligns the Settings rule with it |
| Peer wire protocol | `remote-requests.ts`, DESIGN.md rule 9 | Unchanged | Read | None |

## Persisted Data And State Facts

- Affected: `run_metadata.json` of peer-started runs gains a `pendingRuntimeSwitch` on Save, exactly as for local runs; existing switch format. No migration. Nothing to preserve beyond what the existing switch preserves (conversation, archive behind marker).

## Product Design Request Context

- Not stated. No UI change: the web already offers the runtime choice for these runs.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Status |
| --- | --- | --- | --- |
| None | — | — | — |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | No real peer-started Team run exists on this node | Team path proven by reading and tests only | Unit test for a peer-started tree Save; two-node E2E covers the Agent case | Accepted (Team path has no peer-specific code) |
| RSK-002 | Risk | The real-node check needs this node's app on the merged code and a message from the peer node's delegating agent | Done-when requires it | Delivery after merge, see DEC-003 | Open, planned |

## Architecture Investigation Findings

- The switch rule has one owner (`canSwitchRuntime`) used by the Save plan and by `stoppedRunHandOver`. Removing the peer clause changes both, which is the intended result (Save allowed; hand-over available).
- The pending switch is made real by the run's lifecycle activation on its next input, whoever sends it (user, delegating peer, local run). The peer-inbound path reaches the same activation (`acceptRemoteMessage` → `whenReady`).
- The registered-root case (idle shutdown) is shared with local delegated runs and handled by `refreshInheritedLaunch` after Save (FU-008 of 316). The Save path through `AgentRunService.updateStoppedSelection` is the same for peer runs.
- `isPeerStarted` stays (used for back-links). After the change `standalone-agent-run-eligibility.ts` no longer imports it.

## Requirement Implications

- The exclusion is scope history, not a product rule; CM-10 supports the user's direction. The change is the Agent-run rule; Team members already behave as the direction asks.

## Notes For Architecture Design

- Scenarios SCN-001 … SCN-004. Keep application/system-owned and never-started runs refused, with a refusal text that no longer mentions peers.
- Verify that no other surface (web, GraphQL, mobile) blocks peer runs: confirmed none.
