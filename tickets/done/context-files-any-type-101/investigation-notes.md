# Investigation Notes

## Meta

- Package `context-files-any-type-101`, Task autobyteus-101, with the PM's two comments of 2026-12-08. The founder said GO.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/context-files-any-type-101`, branch `codex/context-files-any-type-101`, base origin/personal `7d7e6b621d`.
- The founder's screenshot (phone, chat): `founder-phone-app-log-refused.jpg`, "Couldn't attach app.log: this file type isn't supported."
- **Correction from the PM:** there is no size limit (autobyteus-673 SR-004). None is added.

## Where the type is decided (code read, `autobyteus-server-ts`)

| Place | Rule today | Used by |
| --- | --- | --- |
| `context-files/domain/context-file-upload-policy.ts` `allowedMimeTypes` (28 types) | the list | the next two rows |
| `context-files/services/context-file-upload-writer.ts:23` `writeContextFileUpload` | `allowedMimeTypes.has(file.mimetype)`: the type the uploading device **declares**, else `UnsupportedContextFileTypeError` → HTTP 415 `CONTEXT_FILE_TYPE_UNSUPPORTED` | the chat upload (`api/rest/context-files.ts`) and the Task draft upload (`api/rest/project-task-context-files.ts`) |
| `context-file-upload-policy.ts` `contextFileMimeTypeForPath` | the extension's type (`mime-types`) must be in the list | `projects/context/project-task-context-store.ts:30`: an agent's `create_task` / `update_task` `context_files` (local paths) → `TASK_CONTEXT_INVALID` "has a file type the app does not accept as context." |
| `context-file-upload-policy.ts` `buildStoredFilename(name, mimetype)` | the stored extension is the **type's** extension first (`mimeExtension`), then the name's own | every stored context file |
| `api/rest/upload-file.ts` (its own list) | avatars and media (`fileUploadStore`: profile, agent, Team and Org avatar editors) | **not** context files; out of scope |

- **Web:** `utils/contextFiles/contextFileUploadFailure.ts` maps 415 to `unsupported_type`, which gives the founder's message. Neither file input (`ContextFilePathInputArea.vue`, `TaskDescriptionComposer.vue`) has an `accept` filter. `contextAttachmentIcons.ts` has a default icon (`heroicons:document`) for any other type.
- **The stored-name trap:** once any type is accepted, a file whose declared type is generic (`application/octet-stream`) would be stored as `…__app.bin`, because the type's extension wins. The agent would then see a `.bin` path. The name's own extension must win.

## Why the list existed, and what protects instead

| Purpose | What protects it today, without the list |
| --- | --- |
| Serving untrusted bytes | Chat files go through `sendUserFile`: the sandbox CSP plus `nosniff`, with the type from the extension (else `application/octet-stream`). Task files: `inline` only for jpeg, png, gif and webp, `attachment` for everything else, plus `nosniff` |
| The model's inputs | Every runtime gives non-image files as **paths** (below), never as content |
| Preview | The web picks the preview by type; other types get the default icon |
| Running files | Nothing runs or interprets a context file |

So the list protects nothing the serving and input rules don't already protect. **Keep:** the missing-file and unreadable-path errors, the disk-full error, the safe stored name, `nosniff`, the CSP, and inline only for images.

## How each runtime receives a context file (code read; to prove per runtime)

- **Claude** (`backends/claude/session/claude-user-message-builder.ts`): images as image blocks; others under the shared "Reference files:" section by absolute path (`autobyteus-ts` `context-file-reference-section.ts`).
- **Codex** (`backends/codex/thread/codex-user-input-mapper.ts`): images as `localImage` or `image`; others as reference paths. A file without a local path gets `Context file: <uri>`.
- **ACP** (`backends/acp/input/acp-prompt-builder.ts`): every local file, images included, by absolute path.
- **Antigravity** (`backends/antigravity/input/agy-user-message-text.ts`): images by path under "Attached images (open each with view_file…)"; others under "Reference files:".
- **Native** (`autobyteus-ts` `agent/message/multimodal-message-builder.ts`): images, audio and video as media URLs, plus every file under "Reference files:".
  - **To check:** this builder passes no `resolveUri`, and a `/rest/…` locator resolves to no path. Whether the server turns locators into absolute paths before the native runtime (`agent-execution/input/agent-run-provider-input-normalizer.ts`) is not yet proven.
- None of them decides by the file's extension beyond IMAGE, AUDIO and VIDEO, so a `.log`, `.patch` or `.zip` becomes `ContextFileType.UNKNOWN` (or TEXT) and a path reference.
