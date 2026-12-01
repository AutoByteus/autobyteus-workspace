# Handoff Summary: one-model-routing-switch (autobyteus-675)

- Status: verified from the evidence, archived and finalized on `personal`. No release (the Task: "No release"; the release copy autobyteus-686 follows this merge). The final repository state is in `release-deployment-report.md`.
- Classification: `task_size=Medium`, `architectural_risk=Low`, direct route.
  - Architecture review: `N/A — not applicable`.
  - Code review and test-code review: `N/A — not applicable` (direct low-risk route).
  - API/E2E: API-REV-001 Pass, final confidence 96%, no category below 95%.
- Revisions: SR-002 / IR-001 / API-REV-001 / DR-001.
- Worktree (removed after finalization): `/Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch`, branch `codex/one-model-routing-switch`.

## What Changed

- **One switch.** `AUTOBYTEUS_MODEL_ROUTING_ENABLED` (Settings → Model Routing, off by default) is the only gate of automatic runtime choices. `readModelRoutingEnabled` is its only reader: once per delegation (`ModelRouter.openDelegation`) and at each usage-limit event (detector and switch listener).
  - On: the Model Router chooses for delegated agents with no usable default (autobyteus-32) and for a run whose runtime reached its usage limit (a switch request; history → node → Error as the safety net after 40 s).
  - Off: as before autobyteus-646. No usage-limit event, no exhaustion memory, no switch, no skipped exhausted default; a run at its limit stops in Error with the runtime's message.
- **Removed:** `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` (its reader, normalizer, registration), the status field `usageLimitSwitchEnabled`, the mutation `setUsageLimitSwitchEnabled`, the page's usage-limit row and its i18n keys. No migration: a stored value stays in `.env`, read by nothing, listed under Server Settings as a custom, deletable setting. The removed API shipped only in v1.5.15-beta.4 (no stable release has it).
- **The router answers switch requests:** `submit_runtime_switch` is in its template's tools, and its `agent.md` has the "Switch requests" section the Solution Designer wrote (DEC-005, delegated by the founder).
- Code: `c37f4bc023`, `799bcf62ba`, `ac3008af04`. Implementation docs: `605ea0d6c9`, `e788e74172`. API/E2E: `b95d82451a` (tests), `2182fa6e9b` (reports and evidence).
- Durable tests: `tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` (UL-01…15, UL-16 gated live router), the peer e2e, unit tests for the detector, resolver exhaustion, usability check and router tools, web specs and the decisions probe.
- Docs: `GLOSSARY.md`, `model_routing.md`, `run_events.md`, `settings.md` (implementation); delivery added UL-15/UL-16 to the two test listings (`docs-sync-report.md`).

## Verification

- Judged from the evidence: every row of the design's Data Contract Validation (W1…W9) and the router template are directly proven (`release-deployment-report.md` § Verification).
- No user check: the Task's Done-when asks for none; its "the founder approved the router text (delegated) and the off behaviour" is recorded in the requirements (DEC-005 delegated, DEC-001 decided).
- Delivery smoke rerun on the final state: 15 passed, 1 skipped (`evidence/delivery/DEL-01-usage-limit-e2e-rerun.log`).

## For The Release And The Solution Designer

- **Behavior change (W8, DEC-004):** a node that turned the old usage-limit switch off with Model Routing on now switches at a usage limit. `release-notes.md` says so under "What you need to do", for autobyteus-686.
- **Router text observation (API-03, DEC-005 is the Solution Designer's):** the live haiku router chose `claude_agent_sdk / sonnet` ("a capable writing model on a different runtime") rather than the runtime the agent used before, which step 2 ranks first; that runtime was a scripted fixture model. Valid choice; one run.
- **Known risks carried from the handoff:** with the switch on, a default the runtime's own report shows blocked is skipped as `blocked`, not exhausted (646's behavior); Antigravity's limits read after a terminal error still runs while off.
- **API/E2E incident (no harm found):** one start of a built server inherited the shell's `DATABASE_URL` (the live node's database); Prisma stopped at "database is locked" and nothing was applied. Follow-up FU-002 proposes tightening TESTING.md's clean-environment rule.
- **Open branch affected:** `codex/autobyteus-661-private-network` edits four files that still contain the removed names from its base (`server-settings-service.ts`, `settings.md`, `generated/graphql.ts`, the decisions probe); expect conflicts there at its next base refresh. No open branch adds a new use of the removed names.

## Follow-ups

- FU-001 (exhaustion memory can mark a usable model exhausted): already sent by the Solution Designer; filed under autobyteus-314.
- FU-002 (new, delivery): TESTING.md's clean-environment rule lets a partial unset leave `DATABASE_URL`.
