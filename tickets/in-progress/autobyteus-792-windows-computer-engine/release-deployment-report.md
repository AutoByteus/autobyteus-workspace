# Delivery report — autobyteus-792

## DR-002 · Part A corrective delivery (SR-002)

**Completed: corrected independent merge. DR-001 / d46741823d is
not clearance for Linux or 801.** Linux SR-014 showed that the previous
design matched any pins object without a top-level image, exposing kept
machines to deletion. SR-002 supersedes that rule; no reverting to it.

Small / Low, direct; independent reviews Not Applicable. IR-002:
b6c7c1d558428de8822fea1313fa40e18e2e548c and test-only
5b097d97b5347cc5144d03ff65b84545239997be. API-REV-002 records:
f2a7795ef60879d684d3d36e19f6548bda452147. Both worktrees clean at entry.
Fetched origin/main d46741823d and workspace origin/personal 631ac539d6;
both already ancestors of their respective branches. No new base commits,
conflicts, checkpoint or impact rerun. README only after tested candidate.

### Evidence judgment

Inspected the code and tests, linux-sr014/finding.md and the following
receipts under evidence/. **All Part A criteria proven.** API-REV-002
93.3% repository → 95% final, required broader packed validation completed.
No accepted gap or remaining owner check.

| Criterion | Evidence and result |
| --- | --- |
| AC-A1 | IMP-05-incomplete.log reproduces the prior missing rejection. IMP-08-record.log: all 21 subcases of #14 passed, including injected EIO on engine.json, real EACCES as uid 501, EISDIR, malformed and incomplete records. Identical message for install, status not ready and start. Checked assertions on bytes, disk, image, installed files, zero calls, log and progress. |
| AC-A2 | IMP-08 #11–16 and A-REC-r2.log cover all six reported shapes: three pins missing top-level image with and without replacing, empty pins, wrong key, null image pin, extra pin. No cleanup or transfer on status, start, update or same-version install. #17–21 also reject replacing for a hash, uppercase, short or array hash, and extra top-level field. IMP-06 #5 and #13 and packed ac4ed3d control confirm missing and genuine four-hash 770 still rebuild. |
| AC-A3 | IMP-06 #6–12, #16 and A-REC-r2: no download when unchanged. An interrupted update's actual marker with image removed refused; restoring complete bytes allowed engine-only retry with only engine-2.tgz available. Restart and stop preserved disk sentinel, image, CLI and Lima inode/hash. |
| AC-A4 | IMP-07: 500 effective / 586 nonblank lines, below 600. Only the server module and its tests changed in IR-002. A-REC-r2 SHA-256 58aed841c1c30190da5fdee922e54e00ded94c1b45a0c8a622fb8cb5694d5b91 matches local source. Contract 4 and existing C-2/C-D shapes unchanged. |

IMP-06 passed 29 engine tests; substitute IMP-08 for #14 on the final
test-only delta, not a second run of all 29. The other 37 package tests
stand from IMP-02 by impact. A-ART-r2 licensing and path hygiene passed.
Scripted Lima/Docker, real files and archive handling, not a VM, Windows
or Linux signoff. ENOENT and the exact legacy record intentionally still
allow destructive setup. This fix does not recover lost data or repair a
damaged record. No migration needed.

### Delivery scope

Workspace RELEASE.md at 631ac539d6, independent extensions README and
SR-002, no deviation. Extensions main only, linear as before. No catalog
change, release, signing, publication, deployment or rollout. No app or
Windows PC action. Keep the ticket, branch and worktree in progress for
Part B; no workspace merge, update of personal, or archive in this round.

### DR-002 results — 2026-12-13

- Re-fetched both targets unchanged after verification. Delivery added
  only README on 5b097d97b5. Verified checkout-safe names, git diff
  --check, no manifest or catalog delta, and a clean gitleaks scan of
  origin/main..HEAD with the workspace .gitleaks.toml and --redact
  before each push.
- Pushed codex/autobyteus-792-stamp-read; refreshed main, confirmed
  ancestry and remote SHA, fast-forwarded main from d46741823d to
  **331725ecd9e386cb82401c234de3f1ec026bae31**. Confirmed by
  git ls-remote. This supersedes DR-001 for Linux and 801. No
  workflow for this SHA when checked. No tag or publication.
- /Users/normy/autobyteus_org/autobyteus-extensions on main was clean,
  fast-forwarded with git merge --ff-only origin/main to the same hash,
  status unchanged. Confirmed package and tests equal 5b097d97b5.
  Removed the clean extensions stamp-read worktree and merged branch
  locally and on the remote after verifying identity and ancestry.
  No background tasks. The workspace ticket and worktree remain active
  on codex/autobyteus-792-windows-computer-engine for Part B.

---

## DR-001 · Part A — Computer Engine setup record (former 819)

**Completed: independent extensions main integration.** Small /
Low, direct route. Independent design, source and test reviews: Not
Applicable. SR-001 approved Part A; IR-001 9784eb741cf048fd11589029e6c7c284486cfa9d
and API-REV-001 ae7235e76e02c5f15c7d6442e989c1431de00205 passed.
Part B is separate and draft. Keep the ticket at
tickets/in-progress/autobyteus-792-windows-computer-engine on
codex/autobyteus-792-windows-computer-engine. No archive or personal
merge for this part (implementation-handoff-request.md, design-spec.md).

### Integration and evidence judgment

Fetched origin/main in autobyteus-792-stamp-read (43c5911aff) and
origin/personal in the ticket (631ac539d6). Both worktrees clean at
entry, both targets ancestors, zero incoming commits. No integration
merge, checkpoint or rerun needed. Delivery README is documentation
outside the package. The package code and tests remain byte-identical
to IR-001. No other workspace changes by delivery outside this ticket.

Inspected the source and tests and the following receipts under evidence/.
API-REV-001 93.3% after repository checks, 95% final. The broader
packed-module recovery probe was required and completed.

| Criterion | What the evidence shows | Judgment |
| --- | --- | --- |
| AC-A1 | IMP-01-reproduce.log shows the previous EISDIR deletion attempt. IMP-02-package.log #14–15 and tests/computer-engine.test.mjs:382–422 cover EISDIR, mode 000 at uid 501, invalid JSON, malformed pins and invalid present image. Install and start fail and status reports not ready with the same reason. A valid-record machine query failure still propagates. A-REC.log and A-REC.mjs: EACCES, zero commands or progress, partial file and four identities unchanged. Permission restoration alone returns ready. | Proven before any destructive cleanup. |
| AC-A2 | IMP-02 #3, #5 and #13 exercise setup with all files, interrupted setup with missing record, and a 770 pins object lacking image. #14 distinguishes invalid records. | Proven. Missing or 770 still permits a destructive rebuild by design. Never delete an unreadable record as a recovery measure. |
| AC-A3 | IMP-01 reproduced an unnecessary Lima fetch. IMP-02 #6–12, #16: no unchanged download; Docker Engine 2 only. A-REC: only engine-2.tgz available, interruption marked only engine, retry after eviction fetched that one file. Start/stop succeeded with the disk sentinel, image, CLI and Lima inode/hash unchanged. | Proven for update, no-op and retry. |
| AC-A4 | IMP-03-review.log: only index.mjs and its test at IR-001, 500 effective / 587 nonblank lines under 600. IMP-02 #1–3, #17; A-REC packed server SHA-256 f2cbc79d632f2f56a4fb173442b82cad144d6a465ff2a0598f7c9fd2d5583289 matches local source. | Proven. No C-2/C-D, version, manifest or catalog change. |

IMP-02 passed 66/66, none skipped. A-ART licensing and path hygiene
passed. Real filesystem, permissions, archive extraction and child
processes; scripted machine commands, simulated disk. Not a real VM,
Windows, desktop, hardware I/O fault or publication test. These are not
needed for Part A. No accepted evidence gap or owner check outstanding.
No prior data repair or migration. The old unreadable-record behavior
risks data loss; fix forward rather than restore that behavior.

### Finalization scope

Workspace RELEASE.md at 631ac539d6, AutoByteus Extensions section and
extensions README; follow the existing independent linear main flow as in
808. No release requested or authorized. No tag, version bump, signing,
catalog change, publication, deployment or rollout. No deviation. Leave
the active workspace branch, its worktree and all Part B work in place.

### DR-001 results — 2026-12-13

- After verification, re-fetched both targets unchanged. README-only
  commit on 9784eb741c; confirmed no other delta from tested code and
  checked all three changed paths for checkout portability.
  `git diff --check 43c5911aff HEAD` passed. `gitleaks git` with the
  workspace .gitleaks.toml, --redact and --log-opts=origin/main..HEAD
  passed before the ticket and target pushes.
- Pushed codex/autobyteus-792-stamp-read, fetched main, confirmed
  ancestry and remote hash, fast-forwarded main from 43c5911aff to
  **d46741823de5342f2dc45d77b7072347654e91a3**. Verified main by
  `git ls-remote`. Linux and 801 should use this commit. No workflow
  for the SHA at check; the extension workflows require a package tag
  or manual dispatch. No release or publication.
- /Users/normy/autobyteus_org/autobyteus-extensions on main was clean,
  fast-forwarded with `git merge --ff-only origin/main` to that exact
  hash, still clean. Confirmed no package/test delta from 9784eb741c.
  Removed the clean stamp-read worktree and merged local and remote
  stamp-read branches, verifying the expected SHA before deletion.
- Only Part A complete. All Part A cleanup done; no test tasks left.
  No Windows PC, app or real machine used. Ticket docs remain local
  on the workspace ticket branch. No superrepo push, checkout update
  or cleanup is due from this independent merge.
