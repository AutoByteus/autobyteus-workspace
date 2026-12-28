# Handoff Summary: autobyteus-59, the application chat's message box

## What Changes For The User

In an application's built-in chat, the message box no longer shows a scrollbar while the typed text
fits. It still grows line by line and scrolls past its largest height. An application gets this when
it is built again with application SDK 0.6.1 and installed again; updating AutoByteus alone does not
change an installed application.

## What Changed

- `autobyteus-application-frontend-sdk/src/agent-chat/`: the box is sized by its number of lines
  (rows), not by a measured height (fe159a9ddb).
- Tests: the message-box probe (`autobyteus-web/tests/e2e/app-pages/`), the voice input probe and the
  SDK's fake DOM.
- Documents: `TESTING.md` Rule 16, `TEST-CATALOG.md`; the SDK 0.6.1 compatibility row.

## Integration And Verification

- Merged twice with the advancing `origin/personal`, without conflicts; the cheap gates and the
  secret gate passed on the merged state.
- AC-001, AC-002 and AC-003 are proven by the validation evidence
  (`api-e2e-execution-coverage-report.md`, API-REV-002, confidence 96%).
- No user check was needed.

## Released

- AutoByteus `v1.5.21-beta.5` (no stable): all four builds succeeded.
- Application SDK 0.6.1 on npm (`application-sdk-v0.6.1`).
- A private application rebuilt with it; its package file handed to the user.

## Not Covered

- A physical scaled screen, macOS, Windows, a real iPhone.
- FU-004, FU-005 and FU-006 (the message box, all the same on the base) and FU-007, FU-008 and
  FU-009 (found at delivery) in `follow-ups.md`; none urgent.

Release details are in `release-deployment-report.md`.
