# Investigation Notes · autobyteus-111 (Task 98 Round 16) · user-file-routes-etag-tests

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests`, branch `codex/user-file-routes-etag-tests`, created right after `git fetch origin personal` from origin/personal `ef1543f079c3517599485a969ea432e2e3b57156` (Round 15's records commit).
- S = `autobyteus-server-ts`. Environment: kernel 6.12.54-linuxkit, CONFIG_HZ=1000, uid 0. `os.tmpdir()` is `/tmp`, on overlayfs. The workspace mount has fine-grained times.
- Setup: install, `prisma generate`, `prepare:shared` (run from S). The untracked `dist/` folders are never committed.

## Initial Request And Clarifications

- Standing user rule "urgent first" (Round 12 FU-001; Tasks 107–112, one at a time). **autobyteus-111**, IN_PROGRESS.
- **DIRECTION, as saved:**
  - "The test fix: … give the ETag cases a controlled mtime so they do not depend on the kernel's timestamp tick."
  - Keep one question: "can two real rewrites of the same size, within one timestamp tick, in place (same inode), give the same ETag on a coarse-timestamp filesystem, so that a client could be served stale content for a short window? … If the answer is yes, that is a product defect: report it to the Project Task Manager at once, with the evidence, as its own Task; do not fix it silently inside this test-only Task and do not hide it behind the new stand-in."
- **CONSTRAINTS, as saved:**
  - as 107/105/103: re-fetch before the merge and tell the manager the merge commit; no rule-file change without the user's yes on the exact wording; no publish, version or tag; no node touched;
  - "Only this test file and the test support it uses; do not change src behaviour in this Task."
- **DONE WHEN, as saved:**
  - "(1) The ETag cases no longer depend on the machine or on timestamp granularity: they pass every time (shown by repeated runs of the file alone and in the whole unit suite) in the build container and on an ordinary machine, with the timestamps controlled by the test.
  - (2) The real case keeps a test of its own (a changed file gets a new ETag, in place or replaced).
  - (3) The question above is answered in the records with evidence (and reported at once if the answer is yes); no src file changes behaviour in this Task.
  - (4) Merged on origin/personal, worktree and branches cleaned up, follow-ups recorded, and the Project Task Manager told so that autobyteus-16 can be updated."

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `S/tests/unit/api/rest/user-files/user-file-routes.test.ts:124–155` (seven route cases F3, F9–F11, F13–F15) is flaky at the base. Three runs of the file alone gave 4, 1 and 2 failures, a different set each time. | Run (SD-02 header) |
| E2 | The ETag is `"size-mtimeMs-ctimeMs-ino"` (`S/src/api/rest/user-file-reply.ts:33–34`), and `If-None-Match` naming it gets 304 (:38–40). The case sets `mtime` to a whole second with `utimesSync`. User space cannot set `ctime`: every write and every `utimes` sets it to the kernel's current time, which steps in ticks. The in-place step's ETag differs from the original only through `ctime`. When the original's `utimes` and the rewrite's `utimes` fall in one tick, the two ETags are equal and the case fails. The replaced step differs by inode. | Read, SD-01 (A) |
| E3 | **The product question: YES.** With real writes and no `utimes`, on `/tmp` (overlayfs, ctime in 1 ms steps), 168–179 of 200 back-to-back same-size in-place rewrites kept size, mtime, ctime and inode identical while the bytes differed. On the workspace mount (fine-grained times) it was 0 of 200. End to end through the real `sendUserFile` (a scratch test, deleted afterwards), 43 of 100 tries of "write `<a/>`, GET, write `<b/>`, GET with If-None-Match" answered **304** although the file held `<b/>`. A client that read between the two writes keeps the old bytes until the file changes again. Not measured: wider ticks (1–2 s on FAT/exFAT, HFS+ or ext3 by their documented resolution), macOS APFS, Windows NTFS. | Run (evidence/SD-01) |
| E4 | **Reported at once** to the Project Task Manager, which created **autobyteus-113** (TODO, not part of 98; needs the user's yes to be dispatched; depends_on 111; this evidence attached). It lists the callers of `sendUserFile`: files.ts, node-files.ts, context-files.ts ×4, collaboration-message-references.ts, definition-avatars.ts. 111 stays test-only and must not hide 113. | Messages 2026-12-15 |
| E5 | **No other test pins each part of the version alone.** `S/tests/unit/api/rest/user-files/user-file-ranges.test.ts:117` tests a rewrite with real times. `S/tests/e2e/node-files/node-files.e2e.test.ts:101` compares against the formula. With a mutation that drops the inode from `versionOf`, the route cases fail only when ctime ties (3 of 5 runs), so their replaced step does not pin the inode reliably at the base either. | `git grep`, mutation (SD-02) |
| E6 | **Feasibility measured** (evidence/SD-02, trial diff included):
- **(a)** The in-place step repeats `utimesSync(second)` until the file's `ctimeMs` differs from the version before. This is bounded by a deadline and followed by an assertion. The replaced step is unchanged.
- **(b)** A new case in the same file sends through the real `sendUserFile` with a stat the test builds (fixed `mtimeMs`/`ctimeMs`, the real size and inode). The same stat keeps the ETag; a change of `mtimeMs`, `ctimeMs` or `ino` alone gives a new one.

Results: 30 of 30 runs of the file pass (25/25 each). The mutations of `versionOf` are each caught in every run: without ctime, 8 failed ×3; without inode, 1–2 failed ×3; without mtime, 1 failed ×3. The server typecheck stays at its baseline (src 0; tests 848 in 275 files = baseline). The trial was reverted. | Run |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- On a filesystem with second-granularity times, step (a) waits up to one tick (about 1–2 s) per in-place step. The deadline is 3 s and vitest's default timeout is 5 s. An ordinary laptop (ext4/APFS) waits ≤ 1 tick of a few ms or not at all.
- The direction said "controlled mtime". mtime is already controlled; ctime cannot be set from user space. So the route cases move past the tick, and the new case controls every time through a test-built stat.

## Requirement Implications

- A test-only change in one file. The product defect is carried by autobyteus-113, and the comment names it.

## Notes For Architecture Design

- Both changes go in `user-file-routes.test.ts`, with comments naming the tick fact and autobyteus-113.
