# Handoff Summary

## Summary Meta

- Ticket: `claude-self-turn-input` (Project Task `autobyteus-695`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), on the founder's report ("Currently I constantly have this error").
- Date: `2026-12-03`
- Classification: `task_size: Medium`, `architectural_risk: High`.
  - Route: architecture review (ARCH-REV-002, ARCH-REV-003) → implementation (IR-001, IR-002) → code review (CRR-001 Local Fix CR-001, CRR-002 Pass) → API/E2E (API-REV-001 Pass, 94%) → test-code review (CRR-003 Pass) → delivery (DR-001).
- Current Status: `Verified from evidence / finalized on personal; no release` (beta.9 takes it)
- Branch: `codex/claude-self-turn-input`, base `45d6be03be`; integrated by merge of `origin/personal` (154 commits, including beta.8) as `8a2a1a8772`. Source tested at `5faf26657c`; tests `8ced0e2e34`. Finalized: `--no-ff` merge `bfb8727074` pushed to `origin/personal`.

## Delivery Summary

- Every `TURN_STARTED` carries a required `origin`: `input` (opened for a message) or `provider` (the runtime started it itself: Claude after a background task or a Monitor event, Grok Build after a background command).
- The input admission never takes a provider-origin start as a message's turn. The backend's dispatch result decides. A message sent while or right after Claude ran a turn of its own joins that turn or opens a new one, without the founder's error `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION` "Provider input result conflicted with the canonical turn identity.".
- A real conflict (an input-origin start that differs from the result) still fails as before.
- ACP / Grok Build: a message start refused because a provider turn is running is `undeliveredRetryAsStart`. The message keeps its FIFO place, AgentRun's lifecycle holds it until that turn ends, and it is sent then and answered. It is refused at most once per turn.
- Docs: server `agent_execution.md` (input admission) and `grok_build_runtime.md`, from the implementation, confirmed.

## Verification Summary

- Verified from evidence by delivery; no user check needed. Every critical AC (AC-001, 002, 004, 006) is directly proven:
  - `evidence/api-e2e/V-02-sti/`: live, both Claude CLIs, `Tests 9 passed (9)`. STI-01 (standalone, idle and loaded), STI-02 (Team member), STI-03 (Monitor waking the agent while six messages are claimed): all answered, no ERROR, no failed input.
  - `V-03-sti-base/`: on base `45d6be03be`, STI-03 fails with the founder's error.
  - `V-07-grok/`: Grok's late case fails on the base with "Provider rejected input after publishing a canonical turn start." and passes on the head.
  - AC-002 and AC-004 at unit level with the real tracker and admission, the verification the requirements name. AC-004 is mutation-tested (IMP-05b).
- Final confidence 94%. The gaps: AC-002 at unit level; FU-002, one Grok run of the in-order case with replies in reverse, not reproduced in four recorded runs before Grok's quota ran out. AC-005 is proven at its stated level (scripted ACP and AgentRun).
- Integrated state: see `release-deployment-report.md` (rerun plan, four groups).
- Secret Gate PASS; artifact hygiene PASS.

## Residual Risks For The User

- FU-002 (not urgent): rerun the Grok in-order case when Grok's quota allows.
- FU-001 (urgent, already sent): the older live `claude-self-started-turn-lifecycle.e2e.test.ts` fails on the base too (it samples status only on `SEGMENT_CONTENT`; the stream now batches).

## Release

- No release from delivery. The founder's beta.9 takes it from `personal`. `release-notes.md` holds the user-facing notes.
