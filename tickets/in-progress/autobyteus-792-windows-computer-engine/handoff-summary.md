# autobyteus-792 — delivery handoff

## DR-003 · Part A2 only — current integration for Linux and 801

SR-003, IR-003 and API-REV-003. Small / Low, direct. Re-fetched both
bases, unchanged. Mac Lima descriptions mark the Ubuntu 26.04 interface
optional at boot. AC-A5 verified on the same real Mac test VM disk:
first boot 15.2278 s, update 6.1062 s; each skipped wait-online.
AC-A1…4 stand. See release-deployment-report.md DR-003 for the paired
receipts and DEC-010. No SKL-11 diagnosis, Linux or Windows signoff.
No release. Linux must rebase, apply the setting to its own description
and verify on Linux. Workspace and ticket remain active for Part B.

Delivered: extensions main **c279b6aa56a791280c6424fb7d74684b047e7d0b**.
Linux and 801 should use this hash. Includes 8b1482dc2b plus README only.
Extension checkout updated, netplan branch and temporary worktree removed.

---

## DR-002 · Prior Part A correction, included in DR-003

**Do not use d46741823d for Linux or 801.** SR-002 / IR-002 /
API-REV-002. Small / Low, direct. Re-fetched both targets unchanged.
Only a missing file or the exact 770 record (sole field pins, exactly
lima, image, engine and cli, all lowercase 64-hex hashes) permits rebuild.
An incomplete current or interrupted record must refuse before cleanup.
All six Linux findings covered; 21/21 refusal cases and packed recovery
passed. See release-deployment-report.md DR-002. No release or platform
signoff. Keep this workspace ticket active for Windows Part B.

Delivered: extensions main **331725ecd9e386cb82401c234de3f1ec026bae31**.
Use this hash for Linux and 801. Includes tested 5b097d97b5 plus docs only.
Owner checkout updated, temporary extension branch and worktree removed.

---

## DR-001 · Historical, superseded by DR-002 · Part A only

Small / Low, direct. SR-001 / IR-001 / API-REV-001. Verified against
extensions origin/main 43c5911aff with no incoming changes. The engine
no longer treats an unreadable setup record as permission to delete the
machine. Update fetches only changed or interrupted programs. A truly
missing record or a 770 record without image still permits rebuild.

All four criteria proven: 66/66 package tests plus the packed recovery
journey; no real VM or Windows action claimed. See release-deployment-report.md
and docs-sync-report.md. No release. The PM needs the extensions main hash
for Linux and 801. The workspace ticket and worktree stay active for Part B.

Delivered: autobyteus-extensions origin/main
**d46741823de5342f2dc45d77b7072347654e91a3**. Use this hash for Linux
and 801. Includes code 9784eb741c plus README only. The owner's extension
checkout is up to date; temporary extension branch and worktree removed.
No workspace merge or Windows validation. Continue Part B separately.
