# Investigation Notes

## Meta

- Package: `context-file-limit-673`. Task autobyteus-673 (the founder, 2026-11-29: "Remove this limitation completely. I got blocked when I use my phone to work."), Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-limit-673`
- Branch: `codex/context-file-limit-673`
- Base: `origin/personal` @ `8625dd2787` (2026-11-29). Finalization target: `origin/personal`.
- Authorities read:
  - the solution-designer skill and its references;
  - `DESIGN.md`, `TESTING.md`;
  - the archived `tickets/done/context-file-large-video-upload/` (requirements DEC-001…009, investigation, follow-ups).
- Each finding below is Read (code), unless marked otherwise.

## The limit today

- **Settings** (`config/context-file-size-limit-settings.ts`):
  - `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB`: default 25, range 1–1024.
  - `AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB`: default 2048, range 1–10240.
  - Both are read at each upload; an invalid value falls back to the default.
- **Policy** (`context-files/domain/context-file-upload-policy.ts`): `contextFileMaxBytesFor(mime, limits)`; the multipart cap is `contextFileUploadCapBytes` = the larger limit. `.pptx` is an accepted type, so the founder's file was refused only by size.
- **Writer** (`context-file-upload-writer.ts`): it streams through a counting `Transform` into a `wx` file. Over the limit, it reads to the end, discards and removes the file, and throws `ContextFileTooLargeError`. **Any write error (ENOSPC included) removes the created file.**
- **Route** (`api/rest/context-files.ts:96-136`):
  - `GET /rest/context-files/size-limits` answers `{ otherFileMaxBytes, audioVideoMaxBytes, audioVideoMimeTypes }`;
  - an upload over its limit gets `413 { code: CONTEXT_FILE_TOO_LARGE, maxBytes }`;
  - an unsupported type gets 415;
  - **any other failure, ENOSPC included, gets `400 { detail: <raw message> }`**, which the web shows only as its generic failure.
  - Project Task uploads (`api/rest/project-task-context-files.ts:20`) and the agent tools' local-file copies (`projects/context/project-task-context-store.ts:22`) use the same limits.
- **Readers of the limits:** web `utils/contextFiles/contextFileSizeLimits.ts`, `stores/contextFileUploadStore.ts`, `services/projects/projectTaskContextClient.ts`, and the demo node `demo/rest/contextFiles.ts`. The iOS and Android apps show the web page; no native code reads the limits.

## Why 25 MiB was chosen (the archived ticket) and whether it still holds

- **DEC-001 (the product number):** decided by the manager in 2026-11; the manager's own reasoning concerned video. 25 MiB for other files was simply "today's value".
- **DEC-007 (agent safety):** a provider-neutral inline guard. It is in place: `autobyteus-ts/src/llm/utils/media-input-sanitizer.ts:18` `INLINE_MEDIA_MAX_BYTES = 25 MiB` for **image, audio and video**. A larger file is not inlined, and the agent is told "open it from its path".
  - Claude: images over 20 MiB are not attached (`claude-user-message-builder.ts:14`).
  - Codex: images go by local path.
  - ACP and AGY: every file goes by path.
- **Documents never reach a model inline.** The native runtime lists them in a reference section by path (`multimodal-message-builder.ts:25`, `appendContextFileReferenceSection`); the other runtimes give paths. **So an agent gets a path for any large attachment.**
- **DEC-009 / FU-001 (Memory Sync):** fixed since. `memory-sync-batch-planner.ts` cuts batches by inline and staged byte budgets, and the hub routes take staged pieces (`api/rest/memory-sync.ts:55,94`).
- **Streaming:** P2 of the archived ticket (Measured) uploaded 600 MiB at constant memory (RSS 82 → 180 MiB) on the same multipart and writer path. Nothing buffers the whole file.
- **Proxies:** none in the product.
  - The repository sets no `client_max_body_size`, no Cloudflare and no reverse proxy.
  - Docker nodes publish their ports directly.
  - Tailscale Serve proxies the stream with no body limit (Read: nothing configures one).
  - Fastify's `bodyLimit` does not apply to the multipart stream; routes that set their own are not this one.
- **Conclusion:** no technical reason remains for a default cap on a context file. Disk space is the real bound, so a full disk needs a clear answer.

## Adjacent

- **The native `read_file` tool** (`autobyteus-ts/src/tools/file/read-file.ts:102-117`) reads a whole file into memory:
  - a large binary such as `.pptx` is refused as binary after the read;
  - a text file over about 512 MiB throws when it becomes a string.
  - This is the tool's existing behavior for any workspace file. The agent gets the attachment's path either way, and the outcome is a tool error, not a crash. **Follow-up FU-001**, not this ticket: the upload limit never bounded workspace files.
- `AUTOBYTEUS_RECEIVED_FILE_MAX_MB` (files another node pushes, autobyteus-587) bounds a different trust direction: another node writes into this one. Unchanged.
- The avatar upload `POST /upload-file` (25 MiB, its own rule): unchanged.
