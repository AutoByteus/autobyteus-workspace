# Handoff Summary: autobyteus-72, an application can require an extension

## What Changes For The User

An application can name the AutoByteus extensions it needs. While one is not installed, turned off or
not ready, the application's page says so before entry, as do its Configure panel and a paired phone.
On the computer a link opens that extension in Settings → Extensions. Nothing is blocked.

## What Changed

- Public contract: the optional `requiredExtensions` key in `application.json` (manifest version 5
  unchanged) and `applicationClient.requiredExtensions.list()`.
- Node: a status service and routes, readable by an application's own page and a paired phone.
- Desktop and phone screens: the notice; the settings link also reaches a not installed extension.
- Sample: `applications/computer-desk` declares Computer Engine.

## Integration And Verification

- `origin/personal` f0dc55a149 (the Docker launcher with Tailscale off) merged without conflicts:
  fade176b4e. One shared file, a design document; both edits are kept.
- The cheap gates passed on the merged commit.
- AC-001 to AC-011, QR-001 and QR-002 are proven by the validation evidence
  (`api-e2e-execution-coverage-report.md`, API-REV-001, confidence 96%).
- No user check is needed.

## Not Covered

- A real phone or iPad; macOS, Windows and Linux arm64 packages; the publish steps of the workflows
  (they ran at this release).
- Follow-ups in `follow-ups.md`.

## Release

An AutoByteus beta (no stable), then the application SDK packages on npm. Results are in
`release-deployment-report.md`.
