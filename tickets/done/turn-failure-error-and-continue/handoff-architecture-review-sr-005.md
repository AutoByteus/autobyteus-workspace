# Handoff: Architecture Design Complete (SR-005, answers to ARCH-REV-001)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`; requested by `/project_task_manager` from the user's report (2026-12-09) and his added scope.
- Classification: `Architecture Design Complete`; `task_size` Large; `architectural_risk` High. Route: `/architecture_reviewer`.
- Reviewed basis: ARCH-REV-001 on SR-004 (`design-review-report.md`, Fail, Design Impact). This round: SR-005.
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`.

## Where each finding is answered

- design-spec.md, section "SR-005 revision" (authoritative where it differs from earlier sections), plus in-place fixes to the data contract (`CONTINUE_TURN_RESULT`, the `continued` line), DS-002, DS-005, DS-007, DS-008, overlap/dependency/interface rows and the stale text (AR-011).
- AR-001, AR-004, AR-009: one display rule at named boundaries; internal `offline` unchanged; the live side via `restoreOpenTurnFailure` at attach; web `isActive` from liveness; the Settings badge files; the reads/store split.
- AR-002: DEC-016, a claim shared with Model Routing's listener (`claimOpen`). I judge it within REQ-008 (its switching is unchanged; it only skips a failure the user already continued); tell me if you read it as a Requirement Gap.
- AR-003: DS-002 (active identified turn).
- AR-005: `INTER_AGENT_MESSAGE` in DS-009; one rule function for both input shapes.
- AR-006: `CONTINUE_TURN_RESULT`, `continued`, DEC-017.
- AR-007, AR-008: the existing port plus `isFallbackLaunchConfigured`, and `exclude`.
- AR-010: requirements doc (UC-013, UI section); DEC-016..DEC-018 added.
- Residual risks: one merge of adjacent user messages for all providers, plus one real provider request in validation; the per-row read cost is stated; claims await the write queue.

## Approval basis

Requirements SR-005 (behavior unchanged from SR-004; DEC-016..DEC-018 within the direction, user informed); the Product UI/UX spec `Approved` (design `0ac618ab`).
