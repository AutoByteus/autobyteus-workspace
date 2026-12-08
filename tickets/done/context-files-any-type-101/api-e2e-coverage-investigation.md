# API/E2E Coverage Investigation — autobyteus-101 (any file type as a context file)

- Package: IR-001 (SR-001/002/003), Medium / Low, direct route. Code `a633ebc826`, handoff `1cdbe5c386`, base `7d7e6b621d`.
- Upstream read: `requirements-doc.md` (REQ-001..007, AC-001..006), `design-spec.md` (SR-001..003), `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001, FU-002), `implementation-handoff.md` (IMP-00..12), `implementation-revision-record.md`.
- Validated tree: my own `git clone --no-local` of `codex/context-files-any-type-101` at `1cdbe5c386` in `/private/tmp/api101/clone`.
- Testing guideline: `TESTING.md` (root). Rows used: the surface table (renderer → web unit tests + a browser probe; desktop shell → Electron tests + an isolated desktop instance), "A behavior removed or replaced" (find every test asserting the old refusal in every layer), "Rerun by impact", § Browser probes (warm a cold `nuxt dev`), the phone probe (`test:e2e:mobile-shell`, `build:mobile-web` first).
- Also read: `AGENTS.md`, `autobyteus-server-ts/package.json` and `autobyteus-web/package.json` scripts, `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` (harness, `serverAt`, `--cases`), `mobile-context-file-size-cases.mjs` and `mobile-file-open-cases.mjs` (the patterns the new cases follow).

## Founder's scope decision for this ticket (FDR-101-1)

During this round the founder decided, for this ticket only (not a standing rule; TESTING.md unchanged): no whole-suite runs; test what this ticket changed, added and removed, and the code that imports the changed files. So the whole server `test:e2e` (started at 11:10, stopped at the decision), the whole `test:unit`/`test:integration`, the whole `test:nuxt` and the whole phone probe are not run. They are replaced by the import-selected spec sets below (API-06, API-07) and the ticket's own cases.

## What changed, by boundary

| Boundary | Change | Code |
| --- | --- | --- |
| Chat upload (`POST /rest/context-files/upload`, finalize, read) | No type refusal; type from the extension, else a plain declared type, else `application/octet-stream`; the stored name keeps its own sanitized extension (≤16 chars), else the type's | `context-file-upload-policy.ts`, `context-file-upload-writer.ts`, `context-file-upload-errors.ts`, `api/rest/context-files.ts`, `context-file-upload-service.ts` |
| Task context (draft upload, save, Task read route) | The same rule; serving unchanged (inline only for jpeg/png/gif/webp) | `project-task-context-store.ts`, `project-task-context-files.ts` |
| Agent tools `create_task` / `update_task` `context_files` | No type refusal; texts say "Any file type; no size limit" | `project-task-context-store.ts`, `project-task-tool-contract.ts` |
| Runtime inputs (five runtimes) | None | — |
| Web desktop composer and message chips (SR-002) | A viewable uploaded file opens read-only in the Files panel (text read with the window's credential); any other downloads under its sent name | `contextAttachmentPresentation.ts`, `contextFileDownload.ts`, `fileExplorerContentActions.ts`, `fileExplorerState.ts`, `fileTypePolicy.ts`, `UserMessage.vue`, `ContextFilePathInputArea.vue`, `useContextAttachmentComposer.ts` |
| Phone viewer (SR-003) | A phone browser offers Download for any type; the phone apps only for PDFs and images (FU-001) | `useMobileFileDownload.ts`, `MobileFileViewer.vue` |
| Texts | `unsupported_type` texts removed (en, zh-CN) | localization messages |

Surfaces: API/transport, persisted files (stored names), agent tool, frontend components and stores, browser integration (download, viewer), phone bundle renderer, desktop shell (unchanged code; a download in the Electron window). Persisted data: none changed in shape (existing stored files keep their names). No compatibility path.

## Existing coverage and reuse

The handoff commit `1cdbe5c386` only adds ticket documents to `a633ebc826`, so every IMP result ran on the code validated here:

| Reused | Why it still holds |
| --- | --- |
| IMP-03/04 red first + AC-001/AC-002 server specs | same code |
| IMP-05 five runtime input builders + normalizer | same code; runtimes unchanged |
| IMP-07 server build/typecheck; IMP-10 web typecheck | same code |
| IMP-08 AC-006 built-server probe; IMP-09 built-server context-file E2E | same code |
| IMP-11 touched server areas (655); IMP-06 touched web specs (417); IMP-12 rendered desktop check | same code |

Existing durable tests: the changed specs (`context-files.integration.test.ts`, the Task store specs, `contextFileUploadStore.spec.ts`, `contextFileUploadFailure.spec.ts`, `projectTaskContextClient.spec.ts`, `ContextFilePathInputArea.spec.ts`, `MobileFileViewer.spec.ts`, `useMobileFileDownload.spec.ts`) are `Still Valid` (they state the new rule). Stale-test search (TESTING.md "A behavior removed or replaced"), every layer including gated suites, for `415`, `CONTEXT_FILE_TYPE_UNSUPPORTED`, `unsupported_type`, `Unsupported file type`, refused extensions: no test asserts the old context-file refusal. Remaining matches are a different contract: `agent-tools-mcp-routes.integration.test.ts` (an MCP request's content type) and `upload-file.integration.test.ts` (the avatars/media route `/upload-file`, used only by the profile and definition forms; not a context-file path, `Out Of Scope`).

Gaps no record covers: the phone surfaces on the production phone bundle (browser and app bridge); the desktop window through the real stack as a durable case; adversarial names/types and active content in a real browser; the agent tool's remaining refusals; the code importing the changed files outside the touched specs.

## Planned cases

| ID | What | Surface | Covers | Decision |
| --- | --- | --- | --- | --- |
| API-01 | Whole server E2E | repository suite | — | Not run (FDR-101-1) |
| API-02 | Web guards and localization audit | repository guards | every change | Run |
| API-03 | Boundary probe `api101-boundary-probe.mjs`, built server, `env -i`, synthetic root: A chat-upload 20-name matrix (stored name, served type, sandbox CSP, nosniff, bytes); B the same on Task context + saved Task served (inline only for 4 image types); C agent `create_task`/`update_task` with `.patch`, `.zip`, `NOTES`, `.tar.gz`, and refusals for a missing path, a directory, an unreadable file; D a chat send's agent input paths exist with equal bytes; E Chrome: served `.html`/`.svg`/no-extension `text/html` run walled off (origin `null`, no storage, no credentialed read) and the Task route's `.html` downloads | built server + Chrome | AC-001, AC-002, AC-003, AC-006, REQ-002, REQ-007 | Temporary probe (kept in evidence; the server specs already pin the routes durably) |
| API-04 | New durable cases MSP-101-1..4 in `autobyteus-web/tests/e2e/mobile-any-type-context-files-cases.mjs`, wired in `mobile-shell-probe.mjs`, run with `--cases` | phone probe (production phone bundle) + desktop window (`nuxt dev`) | AC-001, AC-003, AC-004, AC-006, REQ-005, SR-002, SR-003 | Add Durable Coverage |
| API-05 | Whole phone probe | phone probe | — | Not run (FDR-101-1) |
| API-06 | Web specs that import a changed web file, directly or through one importer, plus the localization specs (87 files) | repository | REQ-005, SR-002, SR-003, texts | Run (replaces whole `test:nuxt`, FDR-101-1) |
| API-07 | Server specs that import a changed server file, directly or through one importer (79 files, gated ones run with their gate where the scripted CLI serves them) | repository | REQ-001..007 | Run (replaces whole server suites, FDR-101-1) |

Not planned: live providers (runtime inputs unchanged, pinned per runtime by IMP-05; the requirement allows live runs only where cheap); the packaged Electron window (desktop-shell code unchanged; the download is the window's default handling of an anchor download, residual risk below).
