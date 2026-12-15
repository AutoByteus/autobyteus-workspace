# autobyteus-27 · Base integration with origin/personal (2026-12-14)

Owner: Solution Designer. At the founder's request: "make sure our work tree is based on latest remote personal".

## What changed

- Branch `design/autobyteus-27-computer-engine-linux` now contains origin/personal `0de9c32a7c`. It is 0 commits behind; before this it was 625 behind, with merge base `de78c96233`.
- Method: merge, not rebase. Every earlier SHA in the ticket docs stays valid; ba5ed1d174 (SR-036 code) and eda1f548c0 (IR-006 docs) are unchanged.
  - `209ad80924`: the merge of origin/personal. It has two conflicts, both upstream test-file moves into catalog subfolders. Each one keeps this branch's content with the new relative paths:
    - `tests/e2e/applications/application-computers-live.e2e.test.ts` moved to `tests/e2e/applications/computers/`. The Linux x86_64 gate text and the `READY` condition without the darwin-only check are kept.
    - `tests/unit/remote-collaboration/peer-pairing.test.ts` moved to `tests/unit/remote-collaboration/remote-collaboration/`. The SR-036 imports (`RemoteCollaborationSettingsErrorCode`, `…ErrorDetails`) are kept.
  - `d3d3c0084c`: the new base's `check:test-catalog` requires each test in its group folder. `autobyteus-web/tests/e2e/computer-engine-extensions-page-probe.mjs` moved to `autobyteus-web/tests/e2e/extensions/computer-engine-extensions-page-probe.mjs`, and its fixture imports and `webDir` follow the extra folder level. Run it as `node tests/e2e/extensions/computer-engine-extensions-page-probe.mjs …` from `autobyteus-web`.
  - **Correction:** `d3d3c0084c` holds only the rename. The path edits were made after `git mv` and never staged, so they were not committed. The SD's check read the working file, not the commit. API/E2E found the probe failing with ERR_MODULE_NOT_FOUND at the new path and fixed it in `08c8b446bc` (`../fixtures/`, `webDir` `'../../..'`, usage comment). They proved it with a Node run that needs no VM.
  - `6386abf894`: merges these onto eda1f548c0, which the implementation engineer committed during the integration. Only ticket files differ.
- Uncommitted review files in the worktree were not touched: architecture-review-revision-record.md, code-review-report.md, code-review-revision-record.md, design-review-report.md.

## Checks on the merged tree (scratch worktree, fresh `pnpm install --frozen-lockfile`)

- `pnpm -C autobyteus-server-ts typecheck`: PASS. Production 0 errors; test files 848 in 275 files, which equals the baseline.
- `pnpm -C autobyteus-server-ts test:unit`: 1246 files passed, 5 skipped; 10804 tests passed, 10 skipped; exit 0.
- `pnpm check:test-catalog`: OK (3598 test files in 65 groups), after d3d3c0084c.

## What the base brings next to this ticket (for reuse decisions, shared/reusing-test-results.md)

- `src/computers/shared-folders.ts` (autobyteus-792 DS-B3a): a host-mounted shared root. It only applies when `sharedRootFromHost` is set (Windows/WSL). With the Linux default it is unset, so `ensureSharedRoot` still makes the folder and `missing` is false. Unit tests pass. Linux live folder results stand; no rerun is needed for this alone.
- `tests/e2e/computers/computer-desktop-live.e2e.test.ts` and `test-support/live-e2e/run-live-e2e.mjs`: small upstream edits that merged without conflict.
- TESTING.md now has the test catalog (TEST-CATALOG.md, group picks, layer keys). RELEASE.md adds the Windows WSL archive assets. DESIGN.md adds one Windows line. None of these changes the Linux design.
- Root `package.json` and dependencies changed: **run `pnpm install` in this worktree before the next build or test run** (node_modules here predate the new base).

## For the roles

- Code review of IR-006 / SR-036: review against HEAD `6386abf894`. The SR-036 source diff is unchanged by the integration.
- API/E2E: the planned SR-036 retest (rebuild node images, RLY-02 ≥5 times, then RLY-03…07) runs on this base. `pnpm install` and a server build come first. Earlier recorded results stay reusable except where the base meets this work; the only meeting points are listed above, and none of them invalidates a Linux result by itself.
