# Handoff Summary: autobyteus-986

The phone shows and takes over an application's computer.

- `task_size`: `Medium`. `architectural_risk`: `High`. Route: reviewed (architecture review ARCH-REV-002, source review CRR-005, API/E2E API-REV-003, test-code review CRR-006).
- Ticket branch: `codex/autobyteus-986-phone-app-computers`. Target: `origin/personal`.
- Integrated base: `adfaad8ee9`, merged as `5d51f9bb55` (the one new base commit is a follow-up row; nothing to rerun).

## What changes for the user

In an application on his iPhone or Android phone he sees the computer the application's agent works on, takes it over (tap, scroll, type, pinch) and gives it back. A paired phone reaches only the computers that the open application's own agents created (DEC-001). The phone's Computers view gets the same zoom and keyboard behavior.

## Verification

Judged `Sufficient` from the evidence; no user check needed. All 13 acceptance criteria are proven, with final confidence 95% (lowest category 94%). Detail: `release-deployment-report.md`, Verification.

## Not tested

- No physical phone and no real outside network. Worth trying on the user's iPhone: scroll with a finger starting on the computer's picture, then tap **Take over** once. That first tap was lost before the fix (CR-005); it is seen fixed on the iOS 26.1 simulator only, and why Apple's web view lost it is unknown.
- One iOS and one Android version.
- The published Marketing and Job Search pages on a phone (their repositories are private).
- The server Docker image and signing before the release.

## Known limits

- With Gboard's floating keyboard, a tap on the picture arrives once and closes the keyboard (O-6).
- Typing on the phone needs an application rebuilt with SDK 0.8.0 (FU-002).

## Release

Decided by the user (DEC-007, DEC-008): a new beta after the merge, then the four application SDK packages on npm. No stable release. SDK version 0.8.0: a new feature with no contract version change, as 0.5.0, 0.6.0 and 0.7.0 were (agreed with the Solution Designer).

Both are published (2026-12-28): beta `v1.5.22-beta.3`, then the four packages at 0.8.0, which need that beta or later. The user waived Grok in the beta's release smoke check (xAI overload). Detail: `release-deployment-report.md`.

## Follow-ups

`follow-ups.md`, FU-001 to FU-008. FU-004 (urgent, a red check on the base) is sent. The others go out with the Solution Designer's result. FU-008 (an intermittent devkit test) was found at release time.

## Documents

`requirements-doc.md`, `design-spec.md`, `implementation-handoff.md`, `code-review-report.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-review-report.md`, `docs-sync-report.md`, `release-notes.md`, `release-deployment-report.md`, `delivery-revision-record.md`.
