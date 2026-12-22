# Handoff Summary — runtime-accounts-498

**State: delivered.** Merged into `personal` and released as the beta `v1.5.20-beta.8` (DEC-011, the user, 2026-12-22); no stable release. Release, pipelines and cleanup: `release-deployment-report.md`.

## What was built

Several accounts per runtime (Claude, Codex, Grok, Antigravity) on a node: add and sign in from Settings → Agent Runtimes, switch, remove. A Switch stops every agent of that runtime; each continues at its next message in a new conversation, from its work journal. A stopped Claude command reads as interrupted in the journal, not as refused by the user.

## Candidate

- Ticket branch `codex/runtime-accounts-498`; product source `8ea9e3270e`; tests `e6334366a8`
- Base `13c0022855` (autobyteus-896), merged in `5f5712e902`; rerun plan in the delivery report
- `task_size` Large, `architectural_risk` High, reviewed route: architecture (ARCH-REV-013), source (CRR-014), API/E2E (API-REV-005, 96.7%), test code (CRR-015), all Pass

## Verification

All 16 acceptance criteria are proven, the central ones on the user's real accounts (DEC-009): all four vendors accept a second account, and steps 1 to 6, Remove included, pass for all four.

- **Not tested:** step 7 (adding an account that is already there; it needs the user's consent) and step 8 (no company workspace); how a sign-in ages over days; Windows, Intel and signed builds (the release pipeline). Linux was not rerun after IR-012.
- **Not offered:** several Antigravity accounts outside macOS (ASM-003).
- Provider terms re-read 2026-12-22 (QR-002): `evidence/terms-recheck-2026-12-22.md`.

## Known and outside this ticket

- FU-014, urgent, sent: with Antigravity 1.6.2 an agent's commands and new files without a full path land in the run's own folder, not the workspace. Users have it now, without this change.
- FU-013, urgent, sent: two Team cases of the lost-session suite fail on the base too.
- Red architecture tests not from this ticket: `node-access-boundaries`, `server-package-contents` (FU-006).
- A sign-in entry of a lost test instance's Claude account is left in the macOS keychain of the test computer; deleting it waits for the user's word.

## Follow-ups

`follow-ups.md`: FU-001, 002, 006, 013, 014 sent; FU-003 to 005, 007 to 010 and 012 are the Solution Designer's to send after `Delivery Completed`; FU-011 withdrawn. Delivery added none.
