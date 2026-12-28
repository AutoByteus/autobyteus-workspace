# Handoff Summary: autobyteus-995

A ready-made computer viewer for applications.

- `task_size`: `Medium`. `architectural_risk`: `High`. Route: reviewed (architecture review ARCH-REV-002, source review CRR-001, API/E2E API-REV-001, test-code review CRR-002).
- Ticket branch: `codex/autobyteus-995-computer-viewer-component`. Target: `origin/personal`.
- Base: `cd65def067`, not advanced at delivery.

## What changes for the user

An application shows an agent's computer with the platform's viewer: state, Take over / Give back, Maximize, and what is said when the screen ends, on the desktop and the phone. The application no longer tracks who has control. The sample Computer Desk uses it. Other applications get it when rebuilt with the new SDK.

## Verification

Judged `Sufficient` from the evidence; no user check needed. All 11 acceptance criteria are proven, final confidence 95%. Detail: `release-deployment-report.md`, Verification.

## Not tested

- No physical phone, no iPhone app, no Studio in Safari or Firefox (the browser probe runs the viewer in WebKit).
- One Android emulator; a dropped connection was scripted only.

## Known limits

- Phone: a computer removed while AutoByteus's viewer shows it reads "This computer can't be shown" with a Try again that cannot help; the design accepts it (FU-005).
- Phone: control taken with AutoByteus's own Control button is not reported to the page; it ends when the user leaves that viewer.
- CR-001 (`Low`, open): two outdated comments, `computer-screen-session.ts:77-78` and `application-client.ts:92` in the frontend SDK.

## Release

Approved by the user (DEC-002): a new beta after the merge, then the application SDK on npm. No stable release.

Both are published (2026-12-28): beta `v1.5.22-beta.4`, then the four packages at 0.9.0, which need that beta or later. The user waived Codex in the beta's release smoke check (no usage left). Detail: `release-deployment-report.md`.

## Changed at delivery

- FU-001's row named two private applications; this repository is public. The row is reworded in the commits that carried it, before anything was pushed (map of old to new commit IDs in `release-deployment-report.md`). No product file changed.
- Two web docs corrected (`docs-sync-report.md`).

## Follow-ups

`follow-ups.md`, FU-001 to FU-005. FU-004 was sent to the Project Task Manager; FU-002 and FU-003 it already had. FU-001 and FU-005 go out with the Solution Designer's result.

## Documents

`requirements-doc.md`, `design-spec.md`, `implementation-handoff.md`, `code-review-report.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-review-report.md`, `docs-sync-report.md`, `release-notes.md`, `release-deployment-report.md`, `delivery-revision-record.md`.
