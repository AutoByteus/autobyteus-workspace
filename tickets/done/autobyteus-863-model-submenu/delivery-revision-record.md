# Delivery revision record — autobyteus-863

Small / Low, direct; independent reviews N/A.

| Revision | Trigger | Prior result | Result | Canonical documents |
| --- | --- | --- | --- | --- |
| DR-001 | API-REV-001, SR-002 | N/A | Verified and merged; release blocked on DEC-004 | docs-sync-report.md, handoff-summary.md, release-deployment-report.md, release-notes.md |
| DR-002 | User chose beta (DEC-004) | DR-001 | Partial release; iOS rejected | handoff-summary.md, release-deployment-report.md, evidence/DR-002-* |
| DR-003 | SR-003 / DEC-005(b), CRR-001 | DR-002 | Fix-forward release verified | docs-sync-report.md, handoff-summary.md, release-deployment-report.md, evidence/DR-003-* |

## DR-001 — Verified menu fix, awaiting release channel

First delivery round. Base d3474a7b99 already current; AC-001–005 proven at 95.7% from the execution report and raw evidence. Ticket 51ab00f92d pushed and merged --no-ff into origin/personal 13a824c19e, user's checkout advanced. Pre-tag checks passed after transient read and live-turn recovery. No version or tag; AC-006 and post-release cleanup remain. No rollback taken. Terminal return blocked. Next: Solution Designer to relay the user's DEC-004 choice for delivery to resume on the verified merge or a rechecked successor. Do not repeat the merge.

## DR-002 — Beta.5 partial release

Resumed after the user's “beta”. DR-001 docs sync, verification and merged state unchanged. Tagged b54f904a43 and verified desktop, Android and server. Apple rejected 1.5.18 (406) at upload: marketing version already approved. See release-deployment-report.md and evidence/DR-002-rollout.json. Hand off to API/E2E for deterministic release failure per Recovery; no rerun of this tag. AC-006, cleanup and terminal return remain blocked.

## DR-003 — Fix forward to 1.5.19-beta.1

User approved skipping stable 1.5.18. Resumed on current personal with only recovery records and the release bump. API-07 passed against the known floor; the successor's real App Store Connect upload and all other workflows passed. Beta.5 remains partial. No outstanding release blocker. The release report links the post-push receipt for checkout, cleanup and terminal return to Solution Designer. No public App Store review or Docker node deployment requested.
