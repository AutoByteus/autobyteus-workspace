# Handoff — Architecture review of autobyteus-314 (Model Router leftovers)

- **Result:** `Architecture Design Complete`, `task_size: Large`, `architectural_risk: High`, so it goes to independent architecture review.
- **Package:** autobyteus-314 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`); the current solution revision is SR-012.
- **From:** the Solution Designer, 2026-12-16.
- **Route:** the first handoff rule (`Large` or `High` goes to `/architecture_reviewer`).

## Workspace
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback`.
- Branch: `codex/model-router-outcome-feedback`.
- Base: `origin/personal` `d3474a7b99`. autobyteus-771 is merged into it, as the Task's last comment asked.
- The base has since moved to `f504b20997` (64 commits). None of them touches the following paths, so refreshing the base before implementation is safe:
  - server `src/model-routing`, `src/agent-execution`, the GraphQL `model-routing.ts` and `src/app-data-migrations`;
  - web `components/settings/model-routing`, `components/conversation` and `services/agentStreaming`;
  - `docs/model-routing-contract.md`.
- Finalization target: `personal`. No release unless the founder asks.
- Nothing is committed. The ticket folder is untracked, and `docs/design-cases.md` is modified (Case 57).

## Documents (all in `tickets/in-progress/model-router-outcome-feedback/`)
- `requirements-doc.md` (approved at SR-009):
  - baseline REQ-008…REQ-023, AC-008…AC-029 and UC-001…UC-017;
  - decisions D-*, with the founder's and the Solution Designer's decisions marked;
  - the UI section records the approved Product UI (SR-012).
- `investigation-notes.md`:
  - findings F-*, items I-01…I-21 and prototypes P-1…P-3;
  - the supplements list.
- `design-spec.md` (SR-011/012):
  - data contracts A (removals), B (`RouterRequestRecord`), C (status `lastFailedRequest`) and F (the failed-turn card's memory state and the `SWITCH_PROPOSAL_UPDATED` event);
  - one app-data migration, `20261216_remove_old_model_routing_logs`;
  - spines DS-001…DS-009, ownership, interfaces, file mapping, removal plan, sequence steps 1–13, the design walk and risks.
- `solution-revision-record.md`: rows SR-001…SR-012.
- `ui-brief.md`: the Solution Designer's brief to the Product Team. The Product spec governs the layout and texts.
- `follow-ups.md`: FU-001 (native usage and cost management) is open and goes to the PM when the ticket leaves the team. FU-002 was withdrawn.
- `evidence/prototype/`: three tests, each with its run log, all passing:
  - P-1: the contract test with SR-007;
  - P-2: `router-request-contract.test.ts` with `taskKey`;
  - P-3: `switch-proposal-events.test.ts`, 5 tests.

## Approved Product UI (behaviour-defining supplement)
- Spec: `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/model-routing-telemetry-314/tickets/in-progress/model-routing-telemetry-314/ui-ux-spec.md`, at design commit `bbbe7dc9`, branch `design/model-routing-telemetry-314`.
  - When the Product Team integrates it, the same commit stays the reference.
- Approved by the Solution Designer on the founder's delegation (2026-12-16): "You will review the UI ... you should give feedback until you approve ... Afterwards, you can send to architecture reviewer".
- Review rounds: 6–8, the card's rounds 1–2, and SR-011, which settled seven findings: cursor paging with no totals, duration computed as `endedAt − openedAt`, one rule for the few failure words, removal of the inaccurate inactive note, the Task title shown when there is no Task key, the goal wording, and housekeeping.
- What the UI reads: only contracts B, C and F, plus the GraphQL `modelRoutingRequests(limit, before, kind, outcome)`, which returns `{requests, nextBefore}` (SR-011).

## The founder's direction (the standing rules for this ticket)
- The Decisions view shows only the request and its answer (D-19).
- Data with no reader is removed: the decision log, the switch log, the proposal log, the used-up memory (`run-events/`), the statistics/Overview, and `taskKind` (D-5', D-18, D-20, D-21, D-23).
- The failed-turn card follows the router's progress through events. A late screen reads the memory state once. After a restart, the history pick is offered (D-23, D-24).
- No code reads the router's knowledge file.
- There is one behaviour contract file, `docs/model-routing-contract.md`.
- Names must read well to an LLM.
- Tests use synthesized data only. Real provider keys come only through the test vault (`AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`).
- Never test against `~/.autobyteus`. Test servers run under `env -i` with an allowlist.
- The router is tested on Claude Sonnet 5.5.
- Model Routing stays OFF by default.

## What the review should cover (expected output)
- Independent review of the design against the approved requirements and the Product UI. In particular:
  - contract F's event path through the standalone mapper and the collaboration adapter (exhaustive switch);
  - the removal set and the single migration (data continuity);
  - D-13's live-read fallback layering;
  - D-15's in-place router launch switch, with ASM-001 proved by AC-018;
  - cursor paging.
- The design walk against UC-001…UC-017.
- On Pass, route to implementation under your own rules. On Fail or Blocked, return the findings to the Solution Designer.

## Open risks
- ASM-001 (the router run's hand-over in `switchRuntimeInPlaceAsOwner`) is assumed and must be proved by AC-018.
- A real usage-limit switch with Model Routing ON can't be forced. It is watched on the founder's next real limit, as Task comment 2026-12-01 describes.

## Route record
- 2026-12-16: sent to `/architecture_reviewer` (run `architecture_reviewer_0fda00a36595499d940b4fb4017ee06f`) under rule 1. The Product Team was told the UI is approved and asked to integrate `bbbe7dc9` with a merge, then clean up; its delegated Task is closed when it reports that.

## Round 2: SR-013 answers ARCH-REV-001 (2026-12-16)

- Result: `Architecture Design Complete` (revised). The size and risk are unchanged: Large / High. No approved user-visible behaviour changed.
- The reviewer's correction is noted: the last line of the ARCH-REV-001 message ("Done-when … No release without his word") came from autobyteus-771 by mistake and is ignored. Task 314 governs.

### How each finding was resolved (design-spec sections in brackets)

- **AR-001** [F "Read"; validation rows; walk UC-017]
  - With no state, a read answers `asking`, revision 0, when all of these hold:
    - the failure is a usage limit;
    - the action is `propose`;
    - `failure.ts` is at or after `SwitchProposals.startedAt` (the process start);
    - the time is before `askUntil`.
  - Otherwise it answers `ready` with the history pick (and `routerFailure` null).
  - This is today's rule at `switch-proposals.ts:122-129`, so `settledProposalFor` waits as it does today.
- **AR-002** [F "Event"; file mapping; step 10; walk UC-016 team]
  - The strict `SWITCH_PROPOSAL_UPDATED` payload schema goes into `@autobyteus/agent-presentation-contracts`, and its tracked `dist` is rebuilt.
- **AR-003** [DS-006; Ownership `ModelRouterAgent` and `ModelRoutingSettings`; UC-007 row; walk]
  - On a changed launch, `setRouterLaunch` calls `cancelRequests(ROUTER_CHANGED)` and then awaits `routerLaunchChanged(launch)`, which is `ModelRouterAgent.switchStoredRun`.
  - That step is: owner's Stop → `switchRuntimeInPlaceAsOwner` with `from` = the stored launch → `writeState` with the same `runId`. It does not restore the run.
  - It shares the single-flight with `ensureRun`.
  - The mutation waits for it. A failure is logged, the saved setting is kept, and the next `ensureRun` sees that the stored launch differs and runs the same step again.
  - If the switch answers `refused`, `already_switched` or `unchanged`, a new run is created and the old one stays stopped.
  - The step runs whether Model Routing is on or off.
- **AR-004** [F "Lifecycle"; Ownership `TurnFailureClaims`; REQ-023 wording]
  - There is one state per run (`Map<agentRunId, state>`).
  - It is dropped when:
    - `TurnFailureClaims.onContinued` fires (notified by `markContinued`; the run-events composition subscribes `SwitchProposals.dropFor`);
    - the chooser's `stillNeeded` is false;
    - a read finds the turn closed;
    - the run fails again (the new failure replaces it).
  - The map is therefore bounded by the number of runs.
- **AR-005** [Dependency Rules; contract table; Collaborators]
  - Contract F's edges are listed.
  - `switch-proposal-payload.ts` is self-contained.
  - `SwitchProposals` publishes its own state type, and the composition maps it to the payload.
  - `agent-execution/**` → `model-routing/**` is forbidden.
- **AR-006** [file mapping] The three callers are added as Modify.
- **AR-007**
  - (a) `askUntil` is server-only; `ask_until` is off the event and off the GraphQL type.
  - (b) The status's launch is runtime and model, with the reason given in contract C.
- **ASM-001 residual** [Risks; Ownership] `from` = the stored launch, and `already_switched` takes the fallback.
- **Suggestion (adopted)** Candidates carry only `reason: "blocked"`; `usedUp` stays only on `InheritedLaunchVerdict`.

### Evidence and records

- New evidence:
  - P-4: `evidence/prototype/switch-proposal-state-sr013.test.ts`, log `run-20261216-sr013.log`, 5 passed.
  - I-22 in `investigation-notes.md`.
- Requirements: REQ-023, AC-018 and AC-029 are worded more precisely. No user-visible behaviour changes; the Solution Designer decided this within D-24.
- `docs/design-cases.md`: Case 58 added.
- `solution-revision-record.md`: SR-013.

### Route

- Back to `/architecture_reviewer` (rule 1) for round 2.
- 2026-12-16: the Product Team integrated the UI. The spec is now at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/model-routing-telemetry-314/ui-ux-spec.md` (`f23bac8d`), and the worktree path above no longer exists. That delegation created no Task of its own to close, because 314 itself was delegated to this team.
- 2026-12-16: round 2 (SR-013) sent to `/architecture_reviewer`.
- 2026-12-16: ARCH-REV-002 Pass (9.9). The reviewer routed the package to `/implementation_engineer`. AR-009 wording corrected in the design (factual).
- 2026-12-16: the implementation engineer asked about "off by default" and was told to keep the existing rule (771 DEC-007); `requirements-doc.md` was clarified to say so. The built-server probes that this change affects (`usage-limit-switch-built-server`, `model-routing-delegation` and others that assert the removed records or `taskKind`) belong to API/E2E in its stage. The implementation covers the source, the unit tests and the generated outputs.
