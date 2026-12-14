# Delivery revisions — autobyteus-792

| Revision | Trigger | Prior | Result | Record |
| --- | --- | --- | --- | --- |
| DR-001 | SR-001 Part A, IR-001, API-REV-001 Pass | None | Completed, independent extensions integration only | release-deployment-report.md, docs-sync-report.md, handoff-summary.md |
| DR-002 | Linux SR-014, SR-002, IR-002, API-REV-002 | DR-001 too broad; do not use d46741823d | Completed, corrective extensions-only integration | release-deployment-report.md, docs-sync-report.md, handoff-summary.md |
| DR-003 | Ubuntu boot, SR-003 / IR-003 / API-REV-003 | DR-002 record protection retained | Completed, independent extensions integration | release-deployment-report.md, docs-sync-report.md, handoff-summary.md |
| DR-004 | Part B first arrival, CRR-016 | DR-003 | Blocked, Local Fix to implementation; nothing merged or released | None changed |
| DR-005 | Part B final package, API-REV-011, CRR-017/018 | DR-004 blocked | Verified and merged (`b6882cd23a`); beta blocked before tagging on Codex quota | release-deployment-report.md, docs-sync-report.md, handoff-summary.md, release-notes.md |
| DR-006 | Solution Designer, FU-792-11 finished | DR-005 Delivery Completed | Run records in `personal`; worktree and branches removed | release-deployment-report.md |

## DR-001 · Part A only (former 819)

Small / Low, direct. No incoming changes. AC-A1…A4 proven from the
package suite and packed recovery evidence. README aligned. No release.
Part B remains draft; no workspace finalization or archive in this round.

Extensions origin/main d46741823de5342f2dc45d77b7072347654e91a3 verified,
owner checkout updated and extension cleanup complete. No other target.

## DR-002 · Part A correction

Small / Low, direct. All six Linux SR-014 cases now refuse without
cleanup. AC-A1…A4 verified, including the exact historical positive
control and interrupted-update recovery. No release or Part B integration.

Corrected extensions main **331725ecd9e386cb82401c234de3f1ec026bae31**
verified. This replaces DR-001 for Linux and 801. Owner checkout updated
and extension cleanup complete. Workspace in progress.

## DR-003 · Part A2, Ubuntu boot

Small / Low, direct. AC-A5 verified on a real Mac vz disk through first
setup and an engine-only update. DEC-010 authorized the isolated pair,
not a waiver. Prior Part A criteria stand. No release or Windows signoff.

Verified remote extensions main **c279b6aa56a791280c6424fb7d74684b047e7d0b**.
Owner extension checkout updated, netplan cleanup complete. Workspace
ticket and worktree retained.

## DR-004 · Part B, first arrival (CRR-016)

Large / High. The package arrived while finding O-1 waited for a decision, so
finalization was held. A trial merge of the then current personal showed three
conflicts in specs, one delete/modify of `npm-before` and nine test files that
needed a place. Sent to the implementation engineer as a Local Fix; resolved in
IR-014 (merge `17e97c25ce`). O-1 was resolved by SR-031 and IR-014.

## DR-005 · Part B, final delivery

Large / High, reviewed route. Base `a3492e07f0` integrated as `7e3e4b2a23`;
checks passed. Docs synced, evidence judged sufficient, release notes written
with the Windows user actions. Beta release decided by DEC-016.

Result so far: merged to `personal` as `b6882cd23a`. The beta is blocked before
tagging: the release smoke check's Codex cases hit the account's usage limit.
Next: the founder's waiver, or a rerun after 2026-12-19 11:26.

2026-12-14: the founder waived Codex for this beta and asked to wait for
API/E2E's Linux evidence (B-LINUX-012) before tagging.

API-REV-012 (Linux arm64 desktop, upgrade, server container) Pass, 95.0%, was
received and judged sufficient. Tagging follows.

2026-12-14: `v1.5.17-beta.2` tagged at `c1610584f0` and published. All four
pipelines succeeded; Android (Maven Central 429) and Desktop (GitHub upload
timeout) each needed one rerun of the failed job. 30 files, the Windows Linux
archive retrieval and the Docker tags checked; user actions put on the notes.
Result: **Delivery Completed**. Open cleanup: the ticket worktree, in use by
API/E2E for FU-792-11.

## DR-006 · Closing records after FU-792-11 (2026-12-14)

- Trigger: Solution Designer, FU-792-11 finished (API/E2E, steps 0-8).
- Prior result: DR-005, delivered and released as v1.5.17-beta.2.
- Result: the run's records are in `personal`; the ticket worktree and branches are removed. Details: release-deployment-report.md, DR-006.
