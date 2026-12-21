# Handoff Summary — runtime-accounts-498

**State: not finalized. Waiting for the user's check on real accounts (DEC-009).** Nothing is pushed, merged, tagged or released.

## What was built

Several accounts per runtime (Claude, Codex, Grok, Antigravity) on a node: add and sign in from Settings → Agent Runtimes, switch, remove. A Switch stops every agent of that runtime; each continues at its next message in a new conversation, from its work journal.

## Candidate

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498`, branch `codex/runtime-accounts-498`, local only
- Product source: `e3f06aca87`; tests: `0127a5a8f2`; delivery docs commit: `90069e2696` and the delivery record commit after it
- Base: `4f85e08da4`, equal to `origin/personal` on 2026-12-22. No integration needed, nothing rerun
- `task_size` Large, `architectural_risk` High, reviewed route: architecture (ARCH-REV-013), source (CRR-010), API/E2E (API-REV-003, 96.4%), test code (CRR-012), all Pass

## Verification

All 16 acceptance criteria are proven by automated and real-program evidence, except what only real accounts can show: that the vendors accept a second account and that the sign-ins last (AC-001, 003, 004, 005, 009, 012, 014, 015 in part). Details: `release-deployment-report.md`.

- Accepted unverified risk: DEC-004, the real Antigravity program on an added account.
- Not offered: several Antigravity accounts outside macOS (ASM-003).
- Not tested: Windows, Intel and signed builds (release pipeline). The corrected restart test was not rerun on Linux.

## Open before finalization

1. The user's check on real accounts, with the API/E2E engineer, only when he says he is ready. Steps: `requirements-doc.md`, "The Check On Real Accounts". Providers he has no second account for are recorded as Not Tested and he decides about them.
2. His release decision (none, beta, stable). The default is no release.
3. Before any release: terms re-read (QR-002; baseline `evidence/terms-excerpts-2026-12-21.md`).

## Why the merge waits too

A merge into `personal` ships with the next release anyone cuts from it, so merging first would not keep the unchecked feature out of users' hands.

## Watch at finalization

- `process-run-supervisor.ts`, `claude-session.ts`, `root-team-run.ts` are at 500 non-empty lines, the limit. A base merge that adds a line takes one over.
- Known red, not this ticket: `node-access-boundaries` (also on the base), `server-package-contents` (FU-006, with a built `dist`).
- The work exists only on this computer until the branch is pushed.

## Follow-ups

`follow-ups.md`: FU-001, 002 and 006 sent; FU-003 to 005 and 007 to 010 are the Solution Designer's to send when the ticket leaves the team. Delivery added none.
