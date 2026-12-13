# Delivery report — autobyteus-792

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
