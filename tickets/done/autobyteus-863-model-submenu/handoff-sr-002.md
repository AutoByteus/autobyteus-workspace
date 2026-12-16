# Handoff — autobyteus-863, SR-002: release added to the requirements

- From: Solution Designer, 2026-12-16
- Package: `autobyteus-863-model-submenu`; worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu`, branch `codex/autobyteus-863-model-submenu`; finalization target `origin/personal`
- Classification: requirements revision (user change). Design unchanged, `Small` / `Low`.

## What changed

The user asked in the Solution Designer's conversation (2026-12-16): "please write the release for this ticket. We need to do release write the release in the requirement". This replaces the Task's "No release" and SR-001's out-of-scope line.

- UC-007, REQ-005, AC-006 (`requirements-doc.md`): after finalization into `personal`, the delivery engineer releases the fix per RELEASE.md. All checks before tagging must pass, the rollout is watched to its published artifacts, and the version, tag, commit and assets are recorded in the release/deployment report.
- DEC-004, the kind: `Needs user`. The Solution Designer recommends **Beta** (next unused at 2026-12-16: `v1.5.18-beta.5`; recompute at tagging). The user may choose Stable instead (curated `release-notes.md` from this ticket). If the user has not answered by verification, delivery asks, as RELEASE.md "Release Decision" says.
- Still out of scope: deploying Docker nodes, changing the release process, and holding back other teams' work already merged into `personal`.

## Effect on the current stages

- Implementation and API/E2E: no change in scope. No code changes and no new checks for you; the earlier results stay valid. Carry the SR-002 documents forward in your handoff.
- Delivery: REQ-005/AC-006 now applies; release with RELEASE.md's procedure.

## Documents

`requirements-doc.md` (SR-002), `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md` (SR-002), this file. Ticket folder: `tickets/in-progress/autobyteus-863-model-submenu/`.

## Route

No handoff rule covers a mid-flight requirements revision without a design change. The ticket's current holder (API/E2E) is told, so the package carries SR-002 forward to delivery. The PTM is informed because its Task said "No release".
