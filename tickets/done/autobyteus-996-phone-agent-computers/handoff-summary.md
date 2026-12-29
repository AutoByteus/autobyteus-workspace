# Handoff Summary: autobyteus-996

The phone's Computers shows and takes over the computers agents create.

- `task_size`: `Medium`. `architectural_risk`: `High`. Route: reviewed (architecture review, source review CRR-001, API/E2E API-REV-001, test-code review CRR-002).
- Ticket branch: `codex/autobyteus-996-phone-agent-computers`. Target: `origin/personal`.
- Base: `aae0b37b50`; `1b88350f44` (autobyteus-998) merged at delivery as `512b30c7e1`, no conflict.

## What changes for the user

A paired phone shows, under a run's ⋮ → Computers, the run's computers and the ones that stay. The user can watch one, take it over, sign in and go back; start a stopped one that stays; and open a new one from the card's **Open** button, which reads Open on the desktop too. Every other change to a computer stays on the desktop. An application's page says a removed computer was removed.

## Verification

Judged `Sufficient` from the evidence; no user check needed. All 8 acceptance criteria are proven, final confidence 96%. Detail: `release-deployment-report.md`, Verification.

## Not tested

- No physical phone and no iPhone (app or Safari): only the user can check these (safe areas, a real finger, the keyboard over a computer).
- One Android emulator; agent turns in the Android journeys were scripted and called the real computer tools.

## Known limits

- A temporary computer is removed after 30 idle minutes, also while the agent waits for the user (DEC-004; FU-001 tells agents to use one that stays).
- A Start that fails after it began goes back to Stopped without a word, as the desktop tab does (FU-002).
- CR-001, CR-002 (`Low`, open): an outdated comment in the frontend SDK and wrong use case numbers in a phone test header.

## Release

Approved by the user (DEC-003): a new beta after the merge, then the application SDK on npm as a patch. No stable release.

Both are published (2026-12-29): beta `v1.5.22-beta.5`, then the four packages at 0.9.1, which need that beta or later. The beta also carries autobyteus-998. The release smoke check passed on all rows, no waiver. GitHub dropped the Mac builds for want of a runner; they passed on rerun. Detail: `release-deployment-report.md`.

## Changed at delivery

- This computer's name was removed from two lines of one evidence log before the first push; the same name is already in about 2,600 files of earlier tickets (FU-006).
- One guide corrected (`docs-sync-report.md`).

## Follow-ups

`follow-ups.md`, FU-001 to FU-006. FU-003 and FU-004 were sent to the Project Task Manager. FU-001, FU-002, FU-005 and FU-006 go out with the Solution Designer's result.

## Documents

`requirements-doc.md`, `design-spec.md`, `implementation-handoff.md`, `code-review-report.md`, `api-e2e-execution-coverage-report.md`, `docs-sync-report.md`, `release-notes.md`, `release-deployment-report.md`, `delivery-revision-record.md`.
