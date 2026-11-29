# IMP-004 — SR-004 (no size limit, no setting) and CR-001 (the Project Task route's 507)

- Date: 2026-11-29.
- Tested code before this round: `7d1dc4bd50` (IR-001). API/E2E's round 1 is `d45e70e1f9`.
- Every run used `env -i PATH HOME TMPDIR USER`, one heavy run at a time.

## CR-001 (API/E2E F-1)

- **The fault:** `ProjectTaskContextStore.upload` re-threw only the too-large and unsupported-type errors and wrapped
  `ContextFileDiskFullError` as `TASK_CONTEXT_INVALID`, so a full disk on the Project Task upload answered 400.
- **The fix:** the store now re-throws `UnsupportedContextFileTypeError` and `ContextFileDiskFullError`. The too-large
  error no longer exists.
- **New store spec**, over the real `ProjectTaskContextStore` with a write stream that fails with ENOSPC: "passes a full
  disk through as ContextFileDiskFullError and keeps no part of the file in the draft". It fails on `7d1dc4bd50` and
  passes now.
- **BS-13 (built server, real 64 MiB volume, `RUN_DISK_FULL_CONTEXT_FILE_E2E=1`):** pass. The Project Task route answers
  507 `CONTEXT_FILE_DISK_FULL` in its `{error}` envelope, the draft keeps nothing, and a small file is then accepted.
- **CF-016 (rendered, real volume):** pass. The composer shows the en and zh-CN disk-full lines; the Task editor shows
  "Couldn't attach doc-100m.pdf: the node has no free disk space for this file." with its upload answered 507; nothing
  is left on either volume. Screenshot: `IMP-004-desktop-CF-016-task-editor-disk-full.png`.

## SR-004: removed, kept, rewritten

- **Removed:**
  - `config/context-file-size-limit-settings.ts` and its two predefined registrations;
  - `ContextFileSizeLimits`, `contextFileMaxBytesFor`, `contextFileUploadCapBytes` and the audio/video type list (no
    other reader);
  - `ContextFileTooLargeError` and both 413s;
  - the tools' size checks;
  - `GET /rest/context-files/size-limits`;
  - in the web: `contextFileSizeLimits.ts`, both pre-checks, `readSizeLimits` and `sizeLimits`, the `too_large`
    reason and its en and zh-CN key;
  - the demo's `size-limits` route;
  - the stale `size-limits` stubs in two probes and one spec.
- **Kept:**
  - `CONTEXT_FILE_MULTIPART_FILE_SIZE = Number.POSITIVE_INFINITY`, which both routes pass explicitly;
  - the 507 and the writer's drain;
  - the corrected composition comment (it now names the constant);
  - the web `disk_full` reason and message.
- **Texts:**
  - the four tool texts read "Same file types as the app; no size limit";
  - the docs and GLOSSARY read "no size limit; the node's free disk is the bound; a full disk answers 507";
  - the "Context File Size Limits" settings section is removed;
  - the pipeline section is now "Context-file size", and the links to it are updated.
- **Tests of removed behavior were removed, not loosened (rule 11):**
  - the settings spec, the limits helper and the web limits spec;
  - the writer's per-type limit cases;
  - the set-limit cases in the store, local-copy, integration, composer, draft, client and store specs;
  - MSP-54 (all of it tested the refusals);
  - BS-09, and BS-12's set-limit half (as API/E2E asked);
  - CF-013's stubbed refusal.

## AC-002 and AC-003 (the new checks)

- **AC-002:**
  - Server settings unit: a stored value of either key is listed as a "Custom user-defined setting", editable and
    deletable, and deletes.
  - Integration: with either key set to 1, a 40 MiB document and a 3 MiB video are accepted.
  - Local copies: with both keys set to 1, a 26 MiB video and a 40 MiB PDF are copied.
  - BS-01: a node started with both keys at 1 in its environment stores a 40 MiB PDF and a 9 MiB video whole.
  - BS-03: a value saved through GraphQL is listed `isDeletable`, and 40 MiB is still accepted.
  - CF-014: on the real Settings page the key added with the new-setting row is a custom row with Remove; the open
    zh-CN composer sends the 6 MiB video and the 2 MiB PDF with no line; the row is removed.
- **AC-003:**
  - Integration and BS-02: `GET /rest/context-files/size-limits` answers 404, for the owner and for a paired phone.
  - CF-013 and CF-014: the desktop composer sends no `size-limits` request.
  - MSP-122: the phone reads none; the route answers 404.
  - The demo coverage spec (`mobileBuildChecks.spec.ts`, 8 of 8) passes with the route removed: nothing in the web
    source requests it, and nothing in the demo is stale.

## Red against the tested code (`7d1dc4bd50`)

Method: the changed production files were swapped to `7d1dc4bd50`, the deleted settings module was restored for the
run, then everything was put back. `git status` was compared before and after: unchanged.

| Package | Result |
| --- | --- |
| Server (7 spec files) | `Tests 28 failed \| 183 passed (211)`. Among them: the store's disk-full pass-through (CR-001), `size-limits` 404, the old keys changing nothing, the keys not predefined, the tool texts. Some others fail through the old `limits` signatures |
| Web (12 spec files) | `Tests 22 failed \| 82 passed (104)`. Among them: no limits read and any size sent (composer, draft, component), and the disk-full lines |

## Runs

| Check | Result |
| --- | --- |
| Server typecheck | production 0 errors; tests 972 in 299 files (baseline) |
| `pnpm -C autobyteus-server-ts test:unit` | `Test Files 1116 passed \| 5 skipped (1121)`, `Tests 9292 passed \| 9 skipped (9301)` |
| `test:integration:prepare`, then `test:integration` (whole suite) | `Test Files 93 passed \| 21 skipped (114)`, `Tests 532 passed \| 71 skipped (603)` |
| Built-server E2E with both gates | `Tests 11 passed (11)`. BS-10: 600 MiB in 1 s and 3 GiB in 4 s, with server RSS 329 → 342 MiB. BS-11 and BS-13 pass on a real 64 MiB volume |
| Web typecheck | production 0 errors; tests 85 in 35 files (baseline) |
| `test:nuxt --run` | `Test Files 820 passed (820)`, `Tests 6384 passed \| 2 skipped (6386)` |
| `test:electron --run` | `Test Files 65 passed (65)`, `Tests 543 passed (543)` |
| Guards, `audit:localization-literals`, `check:contract-dist` | pass |
| Phone (`--cases=MSP-53,MSP-55,MSP-122`, after `build:mobile-web`) | Pass, 3 of 3, with no unknown browser error. MSP-122: drafts 629145600 and 3221225472 bytes; Bearer header only; node RSS 322 → 391 MiB; 0 limit reads; `size-limits` 404 |
| Desktop (`--cases CF-013,CF-014`, then `--cases CF-016`) | Pass, 3 of 3 |

No disk image is left attached, and the probe stacks were removed.

## Left for API/E2E

These are their cases, named here so they can adapt them:

- **CF-015:** it still reads `size-limits` and asserts null limits (`largeFilesDefaultSettings`, at its first two
  lines). It runs only when named, and it will fail until that check is dropped or replaced by a 404.
- **MSP-123:** its set-limit half, as they said they would cut it.
