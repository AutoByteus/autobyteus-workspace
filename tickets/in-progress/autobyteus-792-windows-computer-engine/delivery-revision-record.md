# Delivery revisions — autobyteus-792

| Revision | Trigger | Prior | Result | Record |
| --- | --- | --- | --- | --- |
| DR-001 | SR-001 Part A, IR-001, API-REV-001 Pass | None | Completed, independent extensions integration only | release-deployment-report.md, docs-sync-report.md, handoff-summary.md |
| DR-002 | Linux SR-014, SR-002, IR-002, API-REV-002 | DR-001 too broad; do not use d46741823d | Completed, corrective extensions-only integration | release-deployment-report.md, docs-sync-report.md, handoff-summary.md |
| DR-003 | Ubuntu boot, SR-003 / IR-003 / API-REV-003 | DR-002 record protection retained | Completed, independent extensions integration | release-deployment-report.md, docs-sync-report.md, handoff-summary.md |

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
