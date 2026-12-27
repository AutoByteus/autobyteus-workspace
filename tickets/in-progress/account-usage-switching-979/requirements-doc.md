# Requirements Document: account-usage-switching-979

## Document Status

- Status: `Draft`: DEC-001 needs the user; the detailed criteria follow his answer
- Current solution revision ID: SR-001
- Request / ticket: Project Task `autobyteus-979`
- Requested by: `/project_task_manager` for the user
- Requirements owner: Solution Designer; 2026-12-27
- Approved by and reference: not yet

## Problem And Desired Outcome

- Problem: with several accounts for a runtime, the manager agent sees the usage limits of the account in use only. The user compares and switches by hand.
- Desired outcome: the manager sees every account's limits and plans with them, and the user no longer looks for the right moment and account himself.

## Use Cases (proposed)

| UC ID | Actor and trigger | Outcome | Status | Depends on |
| --- | --- | --- | --- | --- |
| UC-001 | The manager agent reads what can run now | Each runtime lists all its accounts with what is left and when it resets, and which is in use; an account that is signed out or can't be read says so | New | E-03 |
| UC-002 | The manager sees that another account is better for the waiting work | It asks the user, with the reason; the user switches with one tap, on the desktop or phone | New | DEC-001 |
| UC-003 | The user doesn't answer, or says no | Nothing changes; the manager plans with the account in use | New | DEC-001 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why | What would settle it |
| --- | --- | --- | --- |
| An agent or AutoByteus switches accounts on its own | Unclear | No provider permits it; it may cost the user an account | DEC-001; a provider's written yes |
| Agents on two accounts of one runtime at the same time | Unclear | Closest to pooling | Not asked for |

## Scope Guardrail

- Out of scope: Model Routing after a switch (autobyteus-906); burn-rate forecasts, a queue for heavy runs and pausing teams (by hand in the other Mac's note; not asked for here).
- Preserved: AutoByteus never reads or stores a credential (498 REQ-009); what happens to agents at a switch (959).

## Decisions

| Decision ID | Question | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Who makes the switch? | A: the manager proposes, the user taps. B: the manager switches by itself. `evidence/terms-2026-12-27.md` | **A.** It removes the watching and comparing, and keeps the choice with the user, the clearer side of every provider's terms. B is permitted by none and could cost an account. A changes 498 D-2 (no offer of another account), so it needs his word | User | **Needs user** |

## Readiness Check

- Content ready for approval: `No`. Remaining: DEC-001, then acceptance criteria and the measurement of E-03
