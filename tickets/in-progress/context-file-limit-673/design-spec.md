# Design Spec

## Basis

- SR-003 (S-1: an empty value saves as no limit; W-3 English only). SR-002 (S-2 corrected after ARCH-REV-001 AR-001; S-6; N-1…N-3). SR-001. Requirements approved within the direction.
- Authorities read: architecture-design, design-principles (13, 17), `DESIGN.md` (rules 9, 11, 12), `TESTING.md`, the archived context-file-large-video-upload design.

## Data Contract (Principle 17)

| Surface | Change | Validation |
| --- | --- | --- |
| Settings `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB`, `AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB` | **No default.** Unset means no limit. A set value: whole MiB in the existing ranges (1–1024 and 1–10240), refused on save otherwise as today. An invalid stored value means no limit, with one log line per distinct value. Stored values are untouched: **no stored-data change, no migration** | Settings spec |
| Domain `ContextFileSizeLimits` | `{ audioVideoMaxBytes: number \| null; otherFileMaxBytes: number \| null }`; null is no limit | Policy spec |
| `GET /rest/context-files/size-limits` | `otherFileMaxBytes` and `audioVideoMaxBytes` become `number \| null`; `audioVideoMimeTypes` unchanged. Web and node ship together (rule 9) | Route spec; web type |
| Upload refusals (`/rest/context-files/upload`, Project Task context uploads) | 413 `CONTEXT_FILE_TOO_LARGE` with `maxBytes` (unchanged, only when a limit is set). **New: 507 `CONTEXT_FILE_DISK_FULL`** when the write fails with `ENOSPC` (or `EDQUOT`); the partial file is removed as today | Route spec with a failing write stream |

## Task Size And Architectural Risk

- Size: `Medium`. Server: settings, policy, writer and route errors, the Project Task paths. Web: the limits type, pre-check and messages, the demo node. Docs.
- Risk: `High`. It removes a default safety cap: disk becomes the only bound. It also changes a REST response's field type and adds an error code.
- Escalation trigger: a layer with its own body cap found on a real phone or Docker path.

## Design

| D | Owner | Change |
| --- | --- | --- |
| S-1 | `config/context-file-size-limit-settings.ts` | `defaultMb` removed. `resolveBytes` gives null when unset, blank or invalid; an invalid value logs once per distinct raw value. **The persistence normalizers accept a blank value as `[true, ""]`, which means no limit (DEC-004, SR-003).** Any other value must be valid, as today |
| S-2 | `context-files/domain/context-file-upload-policy.ts` (the one owner of the multipart cap) | `contextFileMaxBytesFor` returns `number \| null`. `contextFileUploadCapBytes` returns a `number`: **`Number.POSITIVE_INFINITY` when either limit is null**, else the larger limit as today. Every multipart route passes `request.file({ limits: { fileSize: contextFileUploadCapBytes(limits) } })` explicitly: the composer route and the Project Task route. **Never omit it** (SR-002, ARCH-REV-001 AR-001): `@fastify/multipart` 10.1.6 registers `fileSize: options.limits?.fileSize ?? fastify.initialConfig.bodyLimit` (`index.js:54`), which is 1 MiB here (no app `bodyLimit`, `build-studio-server.ts:428`), and deep-merges per-request limits over it (`:280`). An omitted key keeps 1 MiB; busboy accepts `Infinity` as a number |
| S-3 | `context-file-upload-writer.ts` | A null limit counts nothing. An `ENOSPC`/`EDQUOT` error from the pipeline becomes `ContextFileDiskFullError` (new, beside the other upload errors) after the created file is removed, as today |
| S-4 | `api/rest/context-files.ts`, `api/rest/project-task-context-files.ts` | `size-limits` returns nulls. `ContextFileDiskFullError` gives `507 { code: "CONTEXT_FILE_DISK_FULL" }` (the Project Task route in its `{error:{code,message}}` shape) |
| S-5 | `projects/context/project-task-context-store.ts` | The agent tools' local copies check size only for a non-null limit. The `tooLarge` text names "Settings → Server Settings" |
| S-6 | `compositions/build-studio-server.ts:452` | The comment "No plugin-wide limit" is wrong: the plugin's default is the app's body limit, 1 MiB. Correct it to say so, and that each multipart route must pass its own `limits.fileSize` (Infinity for no cap) |
| W-1 | `utils/contextFiles/contextFileSizeLimits.ts`, `stores/contextFileUploadStore.ts`, `services/projects/projectTaskContextClient.ts` | Limits typed nullable. The pre-check is skipped for null. The size message names the limit and "Settings → Server Settings" (en, zh-CN). New reason `disk_full` with its localized message |
| W-2 | `demo/rest/contextFiles.ts` | The demo node answers nulls (the phone demo then shows the default) |
| W-3 | The two keys' descriptions in `server-settings-service.ts` | "Leave empty for no limit; an invalid value means no limit." **English only:** every server setting's description comes from the server in English, and the web has no localization path for them (implementation, SR-003; FU-002) |
| D-1 | Docs: `autobyteus-web/docs/settings.md`, `autobyteus-server-ts/docs/FILE_RENDERING_AND_MEDIA_PIPELINE.md` (the table near :219), `GLOSSARY.md` "Context Files" (near :451), the agent tool descriptions if they name a number (they say "same limits as the app", which stays true) | The new rule and the 507 |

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
- **N-2:** the settings' text says that an invalid stored value means no limit.
- **N-3:** the avatar route (`/upload-file`, same plugin) keeps its own explicit 25 MiB limit, unchanged.
- Synthesize the files: sparse or zero-filled, with the right extension and MIME. Never the founder's documents.
- Check free disk before the 3 GiB case, and clean up after.
- Measure the node's RSS during the large upload, as in the archived P2.
- How an owner raises the limit on an existing node today: Settings → Server Settings, advanced list, new-setting row, key `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB`, whole MiB up to 1024. After this change the default is none. An owner who set a value returns to no limit by clearing the field and saving.
