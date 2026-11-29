# Design Spec

## Basis

- **SR-004 (the founder: no limit at all; settings, 413, pre-check and the `size-limits` route removed).** SR-003 (superseded for S-1 and W-3). SR-002 (S-2 corrected after ARCH-REV-001 AR-001; S-6; N-1…N-3). SR-001. Requirements approved within the direction.
- Authorities read: architecture-design, design-principles (13, 17), `DESIGN.md` (rules 9, 11, 12), `TESTING.md`, the archived context-file-large-video-upload design.

## Data Contract (SR-004)

| Surface | Change | Validation |
| --- | --- | --- |
| Settings `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB`, `AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB` | **Removed** from the predefined settings (`server-settings-service.ts`) and from all code. A stored value or environment variable of that name is ignored. Settings lists a stored one as an ordinary custom row the owner can remove. **No stored-data change, no migration** (rows nothing reads are harmless) | Server spec |
| `GET /rest/context-files/size-limits` | **Removed** (404) | Route spec |
| Upload refusals | `413 CONTEXT_FILE_TOO_LARGE` **removed** (composer and Project Task routes, and the tools' local copies). **`507 CONTEXT_FILE_DISK_FULL`** stays, as SR-001…003 designed it | Route specs |

## Task Size And Architectural Risk

- Size: `Medium` (server and web removal, the 507, docs).
- Risk: `Low` after SR-004. It is a removal. The one risk surface (disk as the only bound, the 507, the explicit unbounded multipart limit) was reviewed and passed in ARCH-REV-002, and the server part of it is built and green.
- Escalation trigger: a remaining reader of the removed keys or route.

## Design (SR-004)

| D | Owner | Change |
| --- | --- | --- |
| S-1 | `config/context-file-size-limit-settings.ts` | **Deleted** with its registration in `server-settings-service.ts` |
| S-2 | `context-files/domain/context-file-upload-policy.ts` | `ContextFileSizeLimits`, `contextFileMaxBytesFor` and the per-type limit are removed. **One constant `CONTEXT_FILE_MULTIPART_FILE_SIZE = Number.POSITIVE_INFINITY`**, which both multipart routes pass explicitly: `request.file({ limits: { fileSize: CONTEXT_FILE_MULTIPART_FILE_SIZE } })` (AR-001: never omitted). The audio/video type list stays only if something else reads it; otherwise it is removed |
| S-3 | `context-file-upload-writer.ts` | No counting limit. `ContextFileTooLargeError` removed. `ENOSPC`/`EDQUOT` → `ContextFileDiskFullError` after the created file is removed (as built) |
| S-4 | `api/rest/context-files.ts`, `api/rest/project-task-context-files.ts` | The `size-limits` route is removed; no 413. 507 for disk full (as built) |
| S-5 | `projects/context/project-task-context-store.ts`, `projects/services/project-task-service.ts` | The tools' local copies make no size check. Their texts ("same file types and size limits as the app") become "same file types as the app; no size limit" |
| S-6 | `compositions/build-studio-server.ts:452` | The corrected comment (as built): the plugin's default is the app's body limit (1 MiB), so each multipart route passes its own limit |
| W-1 | `utils/contextFiles/contextFileSizeLimits.ts` (deleted), `stores/contextFileUploadStore.ts`, `composables/useContextAttachmentComposer.ts`, `composables/projects/useProjectTaskDraft.ts`, `services/projects/projectTaskContextClient.ts`, `utils/contextFiles/contextFileUploadFailure.ts`, `contextFileFailureMessage.ts` | No limits fetch and no pre-check. The `too_large` reason and its messages are removed (en, zh-CN). New reason `disk_full` with its localized message (as designed) |
| W-2 | `demo/rest/contextFiles.ts` | The demo's `size-limits` answer is removed (the demo coverage check confirms nothing requests it) |
| D-1 | Docs: `autobyteus-web/docs/settings.md` (the "Context File Size Limits" section removed), `FILE_RENDERING_AND_MEDIA_PIPELINE.md` (the table), `GLOSSARY.md` "Context Files" | "No size limit; the node's free disk is the bound; a full disk answers 507" (N-1) |

## Change Scope

- In scope: the files above and their specs; a built-server E2E (default settings: 600 MiB other-type and 3 GiB video; a set cap at 100 MiB, 99 and 101; ENOSPC); the phone probe (the composer on the phone page, through the phone credential).
- Left alone:
  - the received-file limit;
  - the avatar upload;
  - `read_file` (FU-001);
  - inline guards, streaming and cleanup;
  - the founder's nodes.
- Follow-ups: FU-001.

## Guidance

- **AR-001's spec:** through the real registered plugin (the composition's multipart registration, not a double), under default settings: a 2 MiB and a 40 MiB file give 200 and their bytes on disk. A set cap still refuses one byte over it.
- **N-1:** the docs say that with no cap a large upload shares the node's disk with its own data, and that a full disk answers 507 with nothing left behind.
- **N-3:** the avatar route (`/upload-file`, same plugin) keeps its own explicit 25 MiB limit, unchanged.
- Synthesize the files: sparse or zero-filled, with the right extension and MIME. Never the founder's documents.
- Check free disk before the 3 GiB case, and clean up after.
- Measure the node's RSS during the large upload, as in the archived P2.
- Until a node gets this change, an owner raises the limit there in Settings → Server Settings, advanced list, new-setting row, key `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB`, whole MiB up to 1024. After the change, the key has no effect.
