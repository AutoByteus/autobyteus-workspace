# Handoff Summary — peer-runtime-switch (autobyteus-18)

## Summary Meta

- Ticket: `peer-runtime-switch` (Project Task `autobyteus-18`): a run a peer node delegated to this node switches its agent runtime like a local run.
- Date: `2026-11-30`
- Classification: `task_size: Small`, `architectural_risk: Low`.
- Route: direct (no independent architecture or code review): Solution Designer SR-001 → implementation IR-001 → API/E2E API-REV-001 (95%) → delivery DR-001. Test-code review `Not Required` (direct route).
- Current status: `Verified from evidence; finalized on personal; no release`. The post-merge real-node check (requirements DEC-003) is open: it needs this node's desktop app running the merged code (see Residual Risks).
- Branch: `fix/autobyteus-18-peer-runtime-switch`, bootstrapped from `origin/personal` @ `393eb49593`; merged with `origin/personal` @ `812221a828` (76 commits) as `d2a6d13485`. Code commit `1b82e85896`; test commit `262ffa756e`.

## Delivery Summary

- **What changed:** `canSwitchRuntime` no longer excludes runs a peer node started. A stopped, started standalone Agent run that no application or system feature owns may change its agent runtime and model from Settings, whoever delegated it. As a consequence `stoppedRunHandOver` reports `available` for such runs, so a smaller native model is a hand-over instead of the capacity refusal. The refusal for the runs that stay excluded now reads "This run cannot change its agent runtime. Only a started Agent run that no application or system feature owns can." (DEC-002). Nothing after the rule changed: the switch commit, activation and the peer message path are the existing ones.
- **Tests:** unit tests for the peer Agent Save, the hand-over capability, the new refusal text and a peer-started Team Save; a new gated two-server E2E (`tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts`, PRS-01 and PRS-02).
- **Docs:** `run_history.md`, `llm_management.md`, `run_events.md` (implementation); `standalone_agent_run_root.md` and the `run_events.md` test list (delivery). See `docs-sync-report.md`.

## Verification Summary

- Verified from evidence by delivery; no user check is needed for AC-001 … AC-006.
- AC-001, AC-002, AC-003, AC-004: two built servers paired by invite (`evidence/API-03-04-two-node-e2e/`, rerun on the merged state in `evidence/DEL-post-integration/DEL-01-two-node-e2e/`): the Save of Antigravity on beta's peer-delegated run returns `UPDATED` with the approved text and a pending switch, undo clears it, `delegatedFrom` is kept; the 8k model is offered with `unavailableReason: null` and saved as a hand-over; alpha's agent messages the run by run ID and the run answers on Antigravity in the same run (new session, archived native segment, marker "Agent runtime changed from AutoByteus (…) to Antigravity CLI (…)."), the reply reaches alpha from node "beta"; PRS-02 makes four hops (native → AGY → native → AGY → native) with a beta restart between Save and message, notice before text, four markers, `delegatedFrom` unchanged.
- API-05 negative control: with the old rule rebuilt, PRS-01 fails at AC-002 with "The current model's context capacity could not be verified…".
- AC-005, AC-006: unit (their stated verification intent), passing in the integrated unit folders run.
- Integrated state (`d2a6d13485`): server build; two-node E2E 2/2; unit folders agent-execution, agent-team-execution, run-history, llm-management, agent-collaboration 3229 passed / 0 failed; server typecheck PASS (971 test-file errors = baseline); web typecheck PASS (85 = baseline); licensing PASS; contract dist PASS; Secret Gate PASS.
- Final confidence 95% (API/E2E), every applicable category 95%.

## Residual Risks For The User

- **DEC-003 / RSK-002, open:** the real-node check (stop a real peer-delegated run such as `computer_use_operator_8845e931…`, switch it, and have its delegating node `srv_m9VF…` message it) needs this node's desktop app running the merged code. This node runs the installed desktop AppImage, whose server is the packaged release; the merged code reaches it only through a release and the desktop update, which the user decides. Not done in this delivery; routed to the Solution Designer.
- **RSK-001 (accepted in the design):** the peer-started Team member switch is proven by unit tests only.

## Artifacts

- Requirements, investigation, design, revision records, implementation handoff and API/E2E reports: this folder.
- Delivery: `docs-sync-report.md`, `release-deployment-report.md`, `delivery-revision-record.md`, `release-notes.md`, `evidence/DEL-post-integration/`.
