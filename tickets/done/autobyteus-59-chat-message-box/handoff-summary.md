# Handoff Summary: autobyteus-59, the application chat's message box

## What Changes For The User

In an application's built-in chat, the message box no longer shows a scrollbar while the typed text
fits. It still grows line by line and scrolls past its largest height. Already-built applications
keep the old box until they are rebuilt with the new SDK.

## What Changed

- `autobyteus-application-frontend-sdk/src/agent-chat/`: the box is sized by its number of lines
  (rows), not by a measured height (fe159a9ddb).
- Tests: the message-box probe (`autobyteus-web/tests/e2e/app-pages/`), the voice input probe and the
  SDK's fake DOM.
- Documents: `TESTING.md` Rule 16, `TEST-CATALOG.md`.

## Integration And Verification

- Base `origin/personal` 13324d3376 (private-network pairing and the 1.5.21-beta.3 version) merged
  cleanly: 6608f62989. The one shared file is `autobyteus-web/package.json` (a version bump and a
  script line). The cheap gates and the Secret Gate passed on the merged commit.
- AC-001, AC-002 and AC-003 are proven by the validation evidence
  (`api-e2e-execution-coverage-report.md`, API-REV-002, confidence 96%).
- No user check is needed.

## Not Covered

- A physical scaled screen, macOS, Windows, a real iPhone.
- FU-004, FU-005 and FU-006 in `follow-ups.md`: all the same on the base, none urgent.

## Release

The user decided on 2026-12-24 that every finished ticket is released. After the merge: an
AutoByteus beta (no stable), then the application SDK 0.6.1 on npm, then a private application is
built again with it. Results are in `release-deployment-report.md`.
