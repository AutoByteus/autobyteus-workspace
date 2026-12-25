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

- A real phone or iPad; the macOS, Windows and Linux arm64 packages were built and published by the
  release but not run.
- Follow-ups in `follow-ups.md`.

## Released

- AutoByteus `v1.5.21-beta.9` (no stable): all four builds succeeded. Its notes also carry the Docker
  launcher action of autobyteus-953.
- Application SDK 0.7.0 on npm (`application-sdk-v0.7.0`), minimum AutoByteus 1.5.21-beta.9.

Release details are in `release-deployment-report.md`.
