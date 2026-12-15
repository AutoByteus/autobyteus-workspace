# Handoff — Architecture Design Complete (autobyteus-771)

- Package `router-pick-at-usage-limit`, Project Task **autobyteus-771** (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; absorbs autobyteus-396): "Usage limit card: two ways to pick the next model, yours or the Model Router's"
- From: Solution Designer (run `solution_designer_ab383b2a28394f6ba52dde1f7083f5bd`); To: Architecture Reviewer
- Date 2026-12-15; revision SR-004; classification **Large / High**
- Task re-read 2026-12-15 (no new comments since the delegation)

## Round SR-016 (delta, answers ARCH-REV-007), 2026-12-15

- Task re-read 2026-12-15: no new comments.
- AR-023 (Medium): fixed as proposed. The router's proposal at a start on another node comes from `CollaboratorLaunchResolver` step 3, the one owner of a start's router request. `DelegationRouting.autoApprove` (the mode `openDelegation` already read). With the `defaults_only` base and auto-approve off: one start request for all uncovered agents, not applied; `CollaboratorNeedsLaunchError` with each uncovered agent's suggestion (the router's choice with `proposedBy`/`reason`; on `failed`/`not_active`, the history pick from the existing `FallbackLaunchPort` with `routerFailure`). B's receiver maps it to `AGENT_NEEDS_LAUNCH`, `why: "auto_approve_off"`. The `inherited` base does not read `autoApprove`. No new edge. The team starter needs no change: it receives already-resolved launches (`remote-team-run-starter.ts:8`) and maps no resolver error. This corrects § SR-015's file list.
- AR-024 (Low): the contract § 5 "Start" row now reads "applied at once on this node (no card exists at a start on this node; on another node see 'Not configured')".
- Where: design-spec § SR-016 (data contract, step 3 branch, receiver, time, dependencies, files, W13…W18); the dependency table has two new rows (the `autoApprove` field; "receiver → `choose`/mode: none"). § SR-015's receiver, Time, Files and Validation bullets are marked "replaced by § SR-016"; its peer contract, card and records stand.
- Open with the founder, not in this revision: whether auto-approve off should also mean "propose only" for starts on this node (W18 keeps today's behaviour). If he chooses that, a later revision throws the same error for the `inherited` base and maps it to the card on this node.

## The founder's decisions (requirements-doc.md DEC-001…DEC-013)

- A strategy only proposes a launch (runtime, model, settings): history while Model Routing is off or the router is not configured; the Model Router while on. With auto-approve off (default) the failed turn's card preselects the proposal and only the person's tap switches; with auto-approve on the run switches by itself (646/675 behaviour).
- Model Routing on by default (absent = on; a stored `false` stays off); off and disabled on the page while the router's runtime/model is not set.
- One router tool `propose_launches` for every case (delegation start and switch), `settings` mandatory, may be `{}`; one "Launch request" format with each agent's reason.
- The router's knowledge is its own (semantic memory); no code reads or names a knowledge file.
- Delegation start order unchanged and automatic.
- Requirements approved by the founder 2026-12-15; the design is the Solution Designer's ("you are responsible for the design … send for review"); no Product round.

**Done when (Task):** he approved the behaviour; with Model Routing on the pick shown comes from the router, with it off as today; merged into personal. No release without his word.

## Review focus

- Data contract (design-spec § Data Contract, validation V1…V18): the proposal store and `SwitchProposals` as the one source for the product card and autobyteus-844's page route; `propose_launches` replacing two tools (clean cut); the default change of `AUTOBYTEUS_MODEL_ROUTING_ENABLED`; the switch record additions.
- The usage-limit path with two modes (listener proposes or switches) and the detector covering application-owned runs (G-10).
- The delegation path: report read only with a router configured; settings applied.
- Overlap: autobyteus-314's items (honest router status, stop the replaced router run, exhaustion-memory fix) touch the same files (`model-router.ts`, the detector); 314 to follow after 771. autobyteus-844 calls `SwitchProposals.proposalFor(agentRunId, turnId)` (coordinated with its Solution Designer, run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`).

## Artifacts (absolute paths)

- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/requirements-doc.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/investigation-notes.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-spec.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/solution-revision-record.md

## Workspace

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit`, branch `codex/router-pick-at-usage-limit`, base `origin/personal` `a3492e07f0` (refresh before building); documents uncommitted. Test rules: `env -i` with an allowlist for every server start; test vault only; synthesized data; one heavy suite at a time.

## Route taken

- 2026-12-15: rule "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer` (run `architecture_reviewer_0fda00a36595499d940b4fb4017ee06f`), delivered.
- 2026-12-15: round 2 (SR-007, with the project contract `docs/model-routing-contract.md`) → `/architecture_reviewer`, delivered.
- 2026-12-15: SR-016 delta (ARCH-REV-007 answers) → `/architecture_reviewer`.
