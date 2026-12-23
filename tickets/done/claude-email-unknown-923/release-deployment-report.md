# Delivery / Release / Deployment Report — claude-email-unknown-923

## Release / Publication / Deployment Scope

Delivery round DR-001: finalization into `personal`, then a new beta. No stable release, no deployment (DEC-001).

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, last changed in `a8485b2853`
- Deviations from the guide and why: `origin` on this computer is an SSH host alias, which the release helper's official-remote test refuses. The helper ran with a process-only Git rewrite of that alias to the official HTTPS address; the remote configuration was not changed.
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal`
- Latest tracked remote base reference checked: `0b243f0d3e`
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed`
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed — already current`
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof and cases (API-REV-001, final confidence 95% against a 95% target), the files below

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-03-04-journey.log` | With the base check both screens say "Email unknown"; fixed, on the same node data, both show the stand-in's email and the node's list holds the organization | Proven |
| AC-002 | `API-05-journey-real-claude.log`, `API-03-04-journey.log`, `API-02-real-claude-status.log` | With the installed Claude, a key and no sign-in: "Not signed in" on the phone, Sign in on the desktop | Proven |
| AC-003 | `agent-runtime-strategies.test.ts` on the branch, `API-02-real-claude-status.log` | A login token still counts as signed in without an email, as the installed Claude answers | Proven |

- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`
- Decided by: the user, 2026-12-23: "for this ticket, I think we need to release a new beta version" (DEC-001)

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `No impact` for delivery (the branch's own doc update covers the change)

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`

## Repository Finalization

- Ticket branch commit result: `Completed` (tip `bd556fcdf4`)
- Ticket branch push result: `Completed` (`origin/codex/claude-email-unknown-923`)
- Finalization target: `origin` / `personal`
- Merge into target: `Completed`, `dd3f17beb8` (`--no-ff`, tree identical to the ticket branch)
- Target push: `Completed`, `0b243f0d3e..dd3f17beb8`; then the release commit, `dd3f17beb8..8a5a843427`
- Secret gate: passed on the ticket branch, the merge, the release commit and `v1.5.20-beta.11..HEAD` (23 commits)
- User's checkout: `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, on `personal` with no local commits, fast-forwarded to `dd3f17beb8` with its uncommitted files unchanged. The release commit and this record follow by the same fast-forward after this record's push.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes` (beta)

### Checks before tagging, on the merged state `dd3f17beb8`

- Desktop signing readiness: passed (witness `v1.5.20-beta.11`, run 51158757133, signing code `2be8978256`).
- Extension and application catalogues: keys match the repository; signed files present; built-node application verification `verified`, 2 entries (proofline 0.3.1, lead-radar 1.4.0).
- Install with frozen lockfile, server prebuild and build, licensing, artifact hygiene, Secret Gate: all passed.
- `release_smoke.py`: PASS, 15 of 15 rows (claude, codex, grok 2.0.25, antigravity, autobyteus; models haiku, gpt-5.6-luna, grok-4.7; Grok real CLI 1.0.116 and 2.0.25 against a local model).
- Separate signed-in Grok 2.x check: passed. Grok plan headroom: PASS before and after; on-demand did not increase. Verdicts only; no account values recorded.

### What the tag carries

Since `v1.5.20-beta.11`: this fix, autobyteus-151 (tests only) and the application SDK 0.6.0 merge (the SDK is already published). Nothing needs a separate publish. No iOS or web screen code changed; in `autobyteus-web` only the version number did.

### Release

- Release commit: `8a5a843427` (only `autobyteus-web/package.json`, `1.5.20-beta.11` to `1.5.20-beta.12`); annotated tag `v1.5.20-beta.12`
- Release notes: generated, as the guide sets for a beta, with this ticket's "What you need to do" section added above them (the only ticket since `v1.5.20-beta.11` that asks users to act). `release-notes.md` is kept for the next stable release.

### Pipelines (tag push 05:21 UTC, 2026-12-23)

| Workflow | Run | Result |
| --- | --- | --- |
| Android APK Release | 51255367842 | Success, attempt 1 |
| Server Docker Release | 51255368132 | Success, attempt 1 |
| Desktop Release | 51255368012 | Success, attempt 2 |
| iOS App Store Connect Release | 51255367970 | Success, attempt 2 |

Two jobs failed at the first attempt, both **the platform's**:

| Job | Log line | Why it is the platform's | Action and result |
| --- | --- | --- | --- |
| Desktop, Build macOS ARM64 (cancelled) | "The job was not acquired by Runner of type hosted even after multiple attempts" | No step ran | `gh run rerun 51255368012 --failed`: passed; published 06:17 UTC |
| iOS, Build And Test iOS App (exit 65) | `DemoUITests.swift:140`, `testTheDemoWebViewBlocksTheNetwork`: "Application 'org.autobyteus.mobile' does not have a process ID" (failed after 187.5 s) | The simulator did not launch the app, before any assertion; the other UI and unit tests passed; no iOS code changed since `v1.5.20-beta.11` | `gh run rerun 51255367970 --failed`, once: passed with nothing changed |

The tag was not moved or deleted.

### Published

- https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.12: pre-release, not draft, 30 files, all uploaded. GitHub "Latest" stays `v1.5.19`.
- The four `latest*.yml` (06:17 UTC) are newer than the server packages (05:31 UTC) and name `1.5.20-beta.12`.
- Docker Hub `autobyteus/autobyteus-server`: `1.5.20-beta.12` and `:beta` share one digest (`sha256:c223932df205…`; amd64, arm64); `:latest` unchanged.
- TestFlight: `1.5.20` build 422 uploaded 06:45:51 UTC (Delivery UUID `feb6c96c-1585-498b-9ca4-fc8227c49235`). App Store Connect processing was not checked.
- Deployment or rollout: none beyond the publication.

## Post-Finalization Cleanup

- Done: merged remote branch `codex/claude-email-unknown-923` (tip `bd556fcdf4`, an ancestor of `personal`) deleted; no process running from the ticket worktree.
- After this record's commit: ticket worktree removed with its untracked build output, local branches `codex/claude-email-unknown-923` and `finalize/claude-email-unknown-923` deleted, delivery's temp folder `/tmp/dlv923` removed. Confirmed in the `Delivery Completed` message.

## Escalation / Reroute

- Classification: none

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: not affected; the email is added to the accounts file at the next check, as for the other runtimes
- Delivery action required: `None`

## Notes For The Record

- The fix is in the node. A phone or desktop shows the email once the node it connects to runs `1.5.20-beta.12` (desktop with **Receive beta updates** on, or Docker `:beta`).
- `personal` moved on after the tag: autobyteus-49 (merge `09d9278256`) is not in this beta.
- No real sign-in, sign-out or identity read was run on the user's account, and his settings and running app were not touched. No real email address, key or screenshot is in the ticket.
- Follow-ups FU-923-01 and FU-923-02 (`follow-ups.md`) are the Solution Designer's to send.

## Rollback Criteria

Revert the merge on `personal` and cut a new beta; desktop updates never downgrade, and a published tag is never moved or deleted.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (beta `v1.5.20-beta.12`)
- Applicable safe cleanup complete or not required: `Yes`, with the steps after this record's commit as listed above
- Unresolved blocker: none
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this record is pushed
