# autobyteus-792 — delivery handoff

## DR-002 · Corrected Part A — use this round only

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
