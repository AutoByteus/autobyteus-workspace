# autobyteus-792 — delivery handoff

## DR-005 · Part B — Windows: AutoByteus in its own WSL Linux

**Status: released.** Merged to `personal` (`b6882cd23a`) and published as the
pre-release `v1.5.17-beta.2` (`c1610584f0`). All four release pipelines
succeeded (Android and Desktop on a rerun after platform failures) and the 30
files were checked (release-deployment-report.md DR-005). Codex was waived for
this beta by the founder. The ticket worktree is kept: API/E2E is using it for
FU-792-11.

Large / High, reviewed route. SR-031, IR-014, API-REV-011 (Pass, 95.1%),
CRR-017 (Pass, 9.95) and CRR-018 (test-code review Not Applicable; CRR-016
stands). No open code-review findings.

**What changes for users.** On Windows 11 x64 the app no longer runs AutoByteus
natively and carries no server. It sets up its own WSL Linux from the release's
WSL archive and runs there; agents see only shared Windows folders. macOS and
Linux are unchanged.

**Integrated state.** origin/personal `a3492e07f0` merged as `7e3e4b2a23`.
Server typecheck, test catalog, licensing and hygiene passed. Docs synced
(docs-sync-report.md DR-005). Verified from evidence; no user check needed
(release-deployment-report.md DR-005).

**Release.** DEC-016, the founder: a beta, `v1.5.17-beta.2`, after the merge,
with the WSL archive assets. Windows users must act:
release-notes.md, "What you need to do".

**Accepted unverified risks.** AC-B2 (first start with WSL off) and AC-B10
(uninstall Keep/Remove): DEC-023(c), planned as the founder's clean-machine
check (DEC-027…030, FU-792-11), where his PC leaves AC-B2 unproven (DEC-029)
unless WSL is turned off first (DEC-030). AC-B11 `entrypoint.sh` in a real
container: DEC-026. AC-B15 Docker publishing, Tailscale and an automount Linux:
DEC-024/025, FU-792-12.

**Open after this delivery.** AC-B5's version switch on Windows (needs a beta
newer than this one and a Windows PC: checklist step 5). The new Windows
port-conflict text has not been seen inside the installed app. Computers inside
Windows wait for 800's `linux-x64` engine (UC-B6). FU-792-11 and FU-792-12
before any stable release.

---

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
