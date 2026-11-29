# File Rendering and Media Pipeline (TypeScript)

## Scope

This document describes how file/media bytes are served in `autobyteus-server-ts`, with a deliberate distinction between:

- managed app-media storage used for uploads and assistant-message media URLs
- run-scoped browser-uploaded context files that stage under draft ownership and finalize into run/member-owned storage
- run-scoped Artifacts previews that stream current filesystem bytes from indexed file changes

## Core Components

- Media storage service: `src/services/media-storage-service.ts`
- REST media routes: `src/api/rest/media.ts`
- File serving routes: `src/api/rest/files.ts`
- Upload endpoint: `src/api/rest/upload-file.ts`
- Context-file REST routes: `src/api/rest/context-files.ts`
- Context-file storage/services:
  - `src/context-files/store/context-file-layout.ts`
  - `src/context-files/services/context-file-upload-service.ts`
  - `src/context-files/services/context-file-finalization-service.ts`
  - `src/context-files/services/context-file-read-service.ts`
  - `src/context-files/services/context-file-local-path-resolver.ts`
- Runtime-visible context-file reference rendering:
  - `autobyteus-ts/src/agent/message/context-file-reference-section.ts`
  - `autobyteus-ts/src/agent/message/multimodal-message-builder.ts`
  - `src/agent-execution/backends/codex/thread/codex-user-input-mapper.ts`
  - `src/agent-execution/backends/claude/session/claude-session.ts`
- Assistant-message URL transformation:
  - `src/agent-customization/processors/response-customization/media-url-transformer-processor.ts`
- Run-scoped artifact preview route:
  - `src/api/rest/run-file-changes.ts`
- Run file change projection owners:
  - `src/services/run-file-changes/*`
  - `src/run-history/services/run-file-change-projection-service.ts`

## Storage Layout

Managed media is stored under `<app-data-dir>/media`:

- `images/`
- `audio/`
- `video/`
- `documents/`
- `others/`
- `ingested_context/`

`MediaStorageService` creates those directories on initialization.

Browser-uploaded composer attachments use the dedicated context-file layout instead:

- draft uploads live under `<app-data-dir>/draft_context_files/.../context_files/<storedFilename>`
- finalized standalone uploads live under `<memory-dir>/agents/<runId>/context_files/<storedFilename>`
- finalized team-member uploads live under the canonical member memory directory
  resolved from the root TeamRun id, physical ancestor TeamRun ids, rooted
  member address, and AgentRun id

Run-file-change metadata is stored separately under `<run-memory-dir>/file_changes.json`.
The actual artifact/output files remain where the runtime wrote them.

## URL / Serving Strategy

- Managed media URLs are based on `AppConfig.getBaseUrl()` and are typically served from `/rest/files/...`.
- Draft uploaded context files are served from `/rest/drafts/.../context-files/:storedFilename` until send-time finalization.
  A draft locator is the attachment's identity and its address. One draft locator codec in
  `context-files/domain/context-file-owner-types.ts` (`buildDraftContextFileLocator` plus its
  exact inverse `parseDraftContextFileLocator`) owns the path shape of every draft owner kind
  (`agent_draft`, `team_member_draft`, `org_member_draft`; a delegated run uses its own run's
  kind, autobyteus-500). The REST layer registers exactly one
  `GET /rest/drafts/*` and one `DELETE /rest/drafts/*`, which parse the raw request path
  with that codec. `ContextFileLocalPathResolver` resolves draft locators through the same
  codec. Every draft owner kind is therefore both readable and deletable. A new owner kind
  added to the codec gets both routes, and no route or resolver may hold per-kind draft path
  patterns. Both routes share one error mapping:
  - a path that is not a draft locator → `404`
  - an invalid descriptor (`ContextFileDescriptorError`, including
    `ContextFilePathContainmentError`, or `CollaborationContractError`) → `400 {detail}`
  - an unknown owner → `404`
  - a GET for a missing file → `404`
  - a DELETE → `204` whether or not the file existed
  - any other fault → `500`

  Finalized-file routes are still registered per owner kind; they have no delete operation.
- **Owner identity and stored filename rules.** The owner descriptor parsers
  (`parseDraftContextFileOwnerDescriptor`, `parseFinalContextFileOwnerDescriptor`) are the
  trust boundary for every context-file entry point: upload, finalize, draft GET/DELETE,
  final GETs and runtime locator resolution.
  - Every owner ID of every draft and final owner kind (`draftRunId`, `teamDraftId`,
    `runId`, `teamRunId`, `orgRunId`, `agentRunId`) is a safe identity. It
    must be non-empty, have no surrounding whitespace, contain no `/`, `\` or control
    characters, and not be `.` or `..`. IDs are never trimmed into validity. `memberAddress`
    keeps its canonical team-address validation.
  - A descriptor with fields that its owner kind does not define is rejected.
  - A stored filename may contain only `A-Z a-z 0-9 . _ -`. It must not be dot-only or
    contain `..`. The server generates every stored filename (`ctx_<token>__<stem>.<ext>`)
    within that set.
  - Malformed input is answered `400 {detail}`, including on the agent-final route
    `/rest/runs/:runId/context-files/:storedFilename`. Nothing is read, written, moved or
    deleted. Runtime locator resolution treats a malformed locator as unresolved.
  - `resolveSafeChildPath` in `ContextFileLayout` remains as defence in depth. An escaping
    path throws `ContextFilePathContainmentError`, which is answered 400, never 500.
- Finalized uploaded context files are served from
  `/rest/runs/:runId/context-files/:storedFilename` or
  `/rest/team-runs/:teamRunId/agent-runs/:agentRunId/context-files/:storedFilename`.
  The team-member route requires the exact canonical AgentRun ID plus containing TeamRun ID and
  resolves the exact memory location from active runtime context or persisted
  V2 Team execution tree; there is no suffix or route-key fallback.
- The finalize request accepts `attachments[{ storedFilename, displayName }]` so the user-visible filename survives any storage-safe `storedFilename` normalization.
- Artifacts-tab previews do not require copied media URLs; they stream current bytes from the content route of the artifact's owner (`/runs/:runId/file-change-content?path=...` for a standalone run; the team-, org- and copy-scoped routes in [Artifact File Serving](./features/artifact_file_serving_design.md) for members) using run-scoped indexed path resolution.

## Exact Team attachment cutover and operations

Final Team owners are `{ kind: 'team_member_final', teamRunId, agentRunId }`.
`teamRunId` is the immediate containing TeamRun and `agentRunId` is the canonical
application execution ID, not a provider thread, definition ID, or member address.
Repeated member addresses do not select files. Missing/wrong-team IDs fail; no
address fallback, redirect, newest/configured preference, or mixed-version shim
exists. Draft owners retain their separate temporary scope and member address.
Org and standalone contracts and the existing physical execution directories are
unchanged. Both HTTP GET and provider local-path resolution use exact ownership.

### Same-ID migration and startup admission

`20260926_team_context_file_execution_locators_v1` remains the **same existing
startup-only migration**, after Team V2, Org-family and trace-layout prerequisites.
No new migration or successful-ledger replay is added. The ordinary runner skips
`SUCCEEDED` and `SUCCEEDED_WITH_WARNINGS` installations; normal eligible pending or
failed attempts use the corrected converter.

The converter discovers structural owners, then reads and semantically transforms
each typed record source once. It replaces only changed files using the existing
atomic writer. Historical Team references require indexed execution ownership and
physical-file proof; source-trace provenance may disambiguate a matching physical
candidate, otherwise one unique owner is required. It never guesses by member name.
An unavailable reference preserves that entire source and produces a warning;
independent sources continue. True IO/commit failures remain FAILED. Retry reads
the current live old/current records, so previously converted files and newer
current content are not overwritten from old copies. Per-file atomic replacement
is not a multi-file transaction. Prose, attachment blobs and unrelated values stay
unchanged; unchanged JSONL lines/terminators retain their bytes.

The former bespoke journal, hashes, retained whole-file backup creation, preflight
and repeated transforms are removed. A temporary file for atomic replacement is
not a retained backup. Any originals/manifests already under
`<app-data-dir>/app-data-migration-backups/20260926_team_context_file_execution_locators_v1/`
remain inert and untouched: the corrected migration does not read, reconcile,
restore, update or delete them. Runner attempt records/logs remain authoritative.

Studio and standalone retain structural current-package validation at startup and
new-run admission, but do not read all historical traces to audit attachments.
There is no reference dependency closure, persistent audit cache or background
replacement scan. Missing-tree/invalid structural packages remain preserved and
excluded; a broken historical attachment no longer excludes an otherwise valid
conversation or its dependants. Exact ownership and contained regular-file checks
happen on the requested attachment read/provider path; only that operation fails
when unavailable. Runtime never decodes historical address locators.

### Coordinated upgrade checklist

This is an operational procedure, not proof of an installed upgrade.

1. Identify the authorized node, versions, configured origin, data/ledger roots
   and all writers. Stop writers before a pending migration and preserve a
   consistent recoverable installation snapshot through the normal operator
   procedure; this converter no longer creates backup copies for you.
2. Rehearse pending and eligible partial retry against an isolated faithful copy,
   preserving configured-origin semantics and isolating credentials/side effects.
   Do not reset the real ledger to construct a test. Already-terminal installations
   need no replay: verify normal reopen and unchanged terminal record/attempt count.
3. Verify typed-reference-only changes, unchanged attachment bytes, unavailable
   whole-source preservation, existing inert residue and new-work availability.
   Comparison hashes are external test evidence, not migration-runtime work.
   Report true failed attempts honestly; do not delete roots or fabricate success.
4. Deploy matching server/web or Electron together. Verify startup, history and
   exact attachment access; missing requested attachments must fail locally.
   Keep the first-upgrade/backend-process timing distinct from actual Electron
   terminal-startup timing. A browser health result is not shell-startup proof.

### Existing released history and rollback

Retained roots without execution trees are not evidence that all current data is
unusable. Preserve them and existing originals/manifests. Do not move roots out of
discovery, reset completed ledger records, force replay or delete history to make
startup look successful. See the [Data Migration Guideline](design/data_migration_guideline.md)
for predecessor dispositions and the recurring full-history-audit anti-pattern.

Do not blindly restore released backup records over newer live writes. If recovery
is required, stop writers, preserve the current state and use an explicitly approved
coherent snapshot/forward-fix procedure with matching binaries and ledger. Unknown
ownership needs investigation, not address-based reassignment. Candidate test apps
may share the published version label until finalization: use build identity and
checksum, not that label alone, to distinguish them.

## Request Flows

### Managed media / assistant-message flow

1. A file arrives via upload or another managed media path.
2. File category and destination are resolved.
3. The physical file is persisted in the app-data media directory.
4. API responses or response customization return a URL pointing to `/rest/files/...`.

### Composer uploaded context-file flow

1. The browser reads the node's size limits (`GET /rest/context-files/size-limits`), refuses a file over a set limit (a null limit checks nothing), and uploads the rest to `/rest/context-files/upload` with an explicit draft-owner descriptor.
2. `ContextFileUploadService` writes the bytes (`writeContextFileUpload`, streaming, no whole-file buffering) under the draft context-file tree and returns an uploaded descriptor with `storedFilename`, `displayName`, `locator`, and `phase='draft'`.
3. The send owner creates or restores the final run/team-member identity, then posts `/rest/context-files/finalize` with `attachments[{ storedFilename, displayName }]`.
4. `ContextFileFinalizationService` moves the bytes into run/member-owned `context_files/`, returns final locators, and preserves the original uploaded `displayName` instead of deriving it from the sanitized stored filename.
5. Prompt-building, Codex mapping, and Claude session text mapping resolve only the final `/rest/.../context-files/...` locators back to local filesystem paths.
6. If one or more context files resolve to local absolute paths, the runtime-visible current user message text includes one generated `Reference files:` block listing those paths. Native AutoByteus and Codex still preserve their existing media payloads (`image_urls` / `localImage`) in addition to the text block; Claude receives the text reference only.

### Context-file size limits

A context file has **no size limit unless the node's owner sets one** (autobyteus-673). The owner can set one of two limits, chosen by the file's type (terms: [GLOSSARY.md](../../GLOSSARY.md) "Context Files"):

| Limit | Applies to | Setting (whole MiB) | Default | Range |
| --- | --- | --- | --- | --- |
| Audio/video limit | the accepted `audio/*` and `video/*` types (`audioVideoContextFileMimeTypes`) | `AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB` | none | 1–10240, or empty |
| Other-file limit | every other accepted type, images and documents included | `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB` | none | 1–1024, or empty |

- Both are node settings (environment variable or Server Settings). `resolveContextFileSizeLimits()` (`src/config/context-file-size-limit-settings.ts`) reads them at the start of each operation, so a change applies to the next upload without a restart. A limit is `null` (none) when the setting is unset or empty; a value saved empty means no limit; an invalid stored value means no limit and is logged once per distinct value; saving an invalid non-empty value is refused.
- One policy covers every context-file entry: the composer upload (`POST /rest/context-files/upload`), the Project Task upload (`POST /rest/projects/:projectId/task-context-drafts/:draftId/context-files`) and the Project Task agent tools' `context_files` local copies. A file exactly at its limit is accepted; one byte more is refused.
- Each of the two upload routes passes `limits.fileSize` to `request.file()`: `contextFileUploadCapBytes`, the larger limit, or `Infinity` when either type has none. A route must never omit it: the multipart plugin is registered without options, and `@fastify/multipart` then caps each file at the app's body limit, 1 MiB. The writer enforces the file's own limit while streaming. `/upload-file` (avatars and other media) keeps its own 25 MiB limit.
- `GET /rest/context-files/size-limits` answers `200 {otherFileMaxBytes, audioVideoMaxBytes, audioVideoMimeTypes}`, each limit a number of bytes or `null` (no limit), so a client can refuse a file over a set limit before sending it and sends anything when the limit is `null`. It is open to the owner and to paired phones (node access model NA-2).
- Refusals are machine-readable; the English `detail` is for logs and API users, and the web localizes by `code`:
  - composer upload: `413 {code: "CONTEXT_FILE_TOO_LARGE", detail, maxBytes}` (only under a set limit; `maxBytes` is the limit that applied), `415 {code: "CONTEXT_FILE_TYPE_UNSUPPORTED", detail}`, `507 {code: "CONTEXT_FILE_DISK_FULL", detail}` (the write failed with `ENOSPC` or `EDQUOT`); any other failure stays `400 {detail}`;
  - Project Task upload: the same codes in the route group's envelope, `{error: {code, message, maxBytes?}}`.
- Disk: with no limit, an upload shares the node's disk with the node's own data (database, memory, runs). A full disk ends the upload with `507 CONTEXT_FILE_DISK_FULL` and nothing left behind; set a limit to cap what one file may take.
- Writer behavior: a file over its limit, or one the disk has no room for (`ContextFileDiskFullError`), is read to its end and discarded (not cut off), then removed, so the keep-alive connection stays usable; the route also reads the rest of the file before any refusal that comes after `request.file()` (unsupported type, owner-field errors). A client that disconnects mid-upload leaves no file.
- The native AutoByteus runtime never base64-inlines a local image, audio or video file larger than 25 MiB into a model request (`INLINE_MEDIA_MAX_BYTES` in `autobyteus-ts` `media-input-sanitizer.ts`); the path stays in the message's `Reference files:` block and the agent opens the file itself.

### Run-scoped artifact preview flow

1. A runtime writes/edits a file, or a known generated-output tool (`generate_image`, `edit_image`, `generate_speech`, `generate_video`, including the AutoByteus image/audio/video MCP forms) produces an output path.
2. `AgentRunEventPipeline` runs once on the normalized backend event batch before subscriber fan-out.
3. `FileChangeEventProcessor` derives a `FILE_CHANGE` event for explicit file mutations or known generated outputs.
4. `RunFileChangeService` indexes the canonical path and type in the run-scoped projection.
5. The frontend requests the content route of the artifact's owner: `/runs/:runId/file-change-content?path=...` for a standalone run, or the team-, org- or copy-scoped route for a member (see [Artifact File Serving](./features/artifact_file_serving_design.md)).
6. The server streams the current bytes directly from the filesystem if the indexed file still exists.

## Operational Notes

- Conversation media transformation, composer context-file storage, and Artifacts-tab preview serving are intentionally separate concerns.
- Browser-uploaded composer attachments no longer depend on shared `/rest/files/...` media storage for send-time runtime consumption.
- Finalized context-file locators are the only uploaded-file locators that prompt-building, Codex path resolution, and Claude text mapping may translate back to local files.
- Runtime-visible `Reference files:` blocks list complete server-side local paths. This intentionally exposes host filesystem paths to the selected runtime/model provider for the current trusted local/server deployment model so later agents can copy the paths into explicit `reference_files` handoffs when needed.
- HTTP(S) URLs, data URLs, malformed `file:` URLs, empty values, and unresolved context-file locators must not be emitted as local `Reference files:` entries.
- Artifacts preview depends on run-indexed paths, not arbitrary filesystem reads.
- Generic `file_path`/`filePath` fields are not artifact evidence by themselves; generated-output rows require a known output-producing tool plus explicit output/destination metadata or that tool's known result shape.
- Legacy tool-result media-copy processors are no longer part of the Artifacts path.
- Missing current files return an honest `404` from the run-scoped route instead of stale copied media.
