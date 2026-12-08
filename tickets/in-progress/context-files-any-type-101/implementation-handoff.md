# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (Medium/Low); no architecture review. Handoff rule: Small/Medium + Low → `/api_e2e_engineer`.
- Requirements doc: `tickets/in-progress/context-files-any-type-101/requirements-doc.md`
- Investigation notes: `tickets/in-progress/context-files-any-type-101/investigation-notes.md`
- Solution revision record: `tickets/in-progress/context-files-any-type-101/solution-revision-record.md` (SR-001, SR-002, SR-003)
- Design spec: `tickets/in-progress/context-files-any-type-101/design-spec.md` (with the SR-002 and SR-003 sections)
- Supplemental task artifacts: `follow-ups.md` (FU-001), `founder-phone-app-log-refused.jpg`, `release-notes.md` (new)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report: N/A (initial round)

## Current Implementation Summary

Any file can be a context file: in chat (desktop, browser, phone) and on a Project Task (the app and an agent's `context_files`). The type refusal is gone everywhere. A stored file keeps its own extension, and its recorded type comes from the extension, else the declared type, else `application/octet-stream`. Serving is unchanged and now pinned by specs. Every runtime gets a non-image file as an absolute path; no runtime needed a fix. In the web, an uploaded file the viewer can show opens in the in-app viewer; any other file downloads (SR-002). A phone browser can download any file; the phone apps keep Download for PDFs and images only (SR-003).

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/context-files-any-type-101/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001, SR-002, SR-003
- Related architecture-review, code-review, API/E2E, delivery revision IDs: N/A
- Triggering finding IDs: N/A
- Implementation commit: `a633ebc826` (code); the handoff commit adds only ticket documents and evidence.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section: `design-spec.md` § Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: a rule was removed and none added. Serving, stored data, contracts and protocols are unchanged. No runtime needed more than nothing: all five get absolute paths from `AgentRunProviderInputNormalizer` today (the runtime spec, IMP-05). SR-002 and SR-003 stay inside the web's presentation owner, the file explorer store and the phone download composable, with no new IPC and no native change.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed: `Yes` (below)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-001 | No path refuses a file for its type | `context-file-upload-policy.ts` (no `allowedMimeTypes`), `context-file-upload-writer.ts` (no type check), `context-file-upload-errors.ts` (no `UnsupportedContextFileTypeError`), `api/rest/context-files.ts` and `project-task-context-files.ts` (no 415), `project-task-context-store.ts` (no refusal for agent paths); web `contextFileUploadFailure.ts`/`contextFileFailureMessage.ts` and en/zh-CN texts (no `unsupported_type`) | Done. An old 415 from an older node maps to 'other' |
| REQ-002 | Own extension; type from extension, else declared, else octet-stream | `contextFileMimeType(nameOrPath, declared?)`, `buildStoredFilename` (sanitized own extension ≤16 chars, else the type's); used by `context-file-upload-service.ts` and the Task store's `upload`/`localContextSource` | Done. `README` declared octet-stream → `README.bin`; `Makefile` with an unregistered declared type → no extension; `app.log` declared octet-stream → `.log`, `text/plain` |
| REQ-003 | Serving unchanged | No code change; AC-002 specs in `context-files.integration.test.ts` (html, svg, zip, log: sandbox CSP + nosniff + type) and `project-task-boundaries.e2e.test.ts` (Task route: inline only for png, attachment otherwise, nosniff) | Pinned |
| REQ-004 | Every runtime gets an absolute path | No code change (the normalizer already resolves `/rest/…` locators for all runtimes); new `tests/unit/agent-execution/input/context-file-any-type-runtime-inputs.test.ts` builds Claude, Codex, ACP, Antigravity and native inputs from a real normalizer | All five pass. Native: `.log` is a reference path, not inlined; the image is in `image_urls`. Codex lists the image in references too (today's behavior, pinned) |
| REQ-005 | Icon and name; open or download; no broken preview | `contextAttachmentPresentation.openAttachment` + `isViewable` (`fileTypePolicy`); new `utils/contextFiles/contextFileDownload.ts`; `fileExplorerState.CONTEXT_FILE_ACCESS_INTENT` + `fileExplorerContentActions._loadContextFileText` (text read with the credential); `UserMessage.vue`, `ContextFilePathInputArea.vue`/`useContextAttachmentComposer.ts` pass the intent; `fileTypePolicy.ts` adds `.patch`/`.diff` as text; phone `useMobileFileDownload.downloadMimeTypeOf` (browser: any type; app shell: PDF/images) and `MobileFileViewer.vue` | Done (SR-002, SR-003). Task list (`TaskContextFiles.vue`) already shows a document icon and the name and downloads any type: unchanged |
| REQ-006 | Texts state the new rule | `project-task-tool-contract.ts` ("Any file type; no size limit", 4 places); server docs `FILE_RENDERING_AND_MEDIA_PIPELINE.md`, `modules/projects.md`; web docs `chat.md`, `projects.md`, `agent_execution_architecture.md`; `release-notes.md` | Done |
| REQ-007 | Remaining refusals name their reason | Unchanged: missing/unreadable path names the path, disk full (507), incomplete bytes | Kept; the store specs still cover them |

- Changes stayed within the Scope Guardrail: `Yes`. `/upload-file` is untouched (it keeps its own `allowedMimeTypes`). No Kotlin or Swift change.

## Key Files Or Areas

- Server: `src/context-files/domain/context-file-upload-policy.ts`, `context-file-upload-errors.ts`; `src/context-files/services/context-file-upload-service.ts`, `context-file-upload-writer.ts`; `src/api/rest/context-files.ts`, `project-task-context-files.ts`; `src/projects/context/project-task-context-store.ts`; `src/agent-tools/project-tasks/project-task-tool-contract.ts`.
- Web: `utils/contextFiles/contextAttachmentPresentation.ts`, `contextFileDownload.ts` (new), `contextFileUploadFailure.ts`, `contextFileFailureMessage.ts`; `stores/fileExplorerState.ts`, `fileExplorerContentActions.ts`; `components/conversation/UserMessage.vue`; `components/agentInput/ContextFilePathInputArea.vue`; `composables/useContextAttachmentComposer.ts`; `utils/fileExplorer/fileTypePolicy.ts`; `composables/mobile/useMobileFileDownload.ts`; `components/mobile/views/MobileFileViewer.vue` (comment); localization en/zh-CN.
- Specs: listed under Checks Run.

## Important Assumptions

- "Viewable" is the viewer's own `determineFilePreviewType` (image, audio, video, Excel, PDF, text). Audio and video open in the viewer as images did; everything `Unsupported` downloads.
- A viewable uploaded file with no workspace to open the viewer in keeps the old browser-open fallback (unchanged path).
- In the phone browser `downloadMimeTypeOf` returns a type for every file, but the Download button still needs the file's object URL: a text file shown as text has none, so it shows no Download (unchanged).

## Known Risks

- The phone apps can't save a non-PDF, non-image file; they say "This file can't be shown on the phone." with no button (SR-003; FU-001 widens the native bridges).
- On the desktop a download goes through Electron's default save dialog (the shell has no `will-download` handler), the same path the Task list's download already takes. Not rendered in Electron here (see the Frontend section).
- `fileExplorerContentActions.ts` is at 450 effective lines and `ContextFilePathInputArea.vue` at 498 (494 before): near the limit; no further growth there without a split.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: removal of a rule plus a presentation fallback.
- Reviewed root-cause classification: an allow-list that never protected serving (the founder's `.log` refusal).
- Reviewed refactor decision: `No Refactor Needed`.
- Implementation matched the reviewed assessment: `Yes`.
- If challenged, routed as `Design Impact`: `N/A` (the two open questions went to the Solution Designer as SR-002 and SR-003 before coding them).
- Evidence / notes: one owner of the type (`contextFileMimeType`); the store and services call it; no second resolver for runtimes.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files removed: `Yes` (`allowedMimeTypes`, `contextFileMimeTypeForPath`, `UnsupportedContextFileTypeError`, the 415 branches, `unsupported_type` and its texts, the `preferFileViewerForPreviewableImages` option, the composer's console-skip line)
- Dead code found elsewhere, added to `follow-ups.md`: None (FU-002 is a polish follow-up, not dead code)
- Shared structures remain tight: `Yes` (`FilePreviewAccessIntent.source` gains one value; `openFilePreview` gains one `source` argument)
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files within size guardrails: `Yes` (largest: `ContextFilePathInputArea.vue` 498, grown by 4 from 494 and still under 500; no file over 500 grown)
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (stored files and records keep their shape; old records read as before).
- Implementation follows it: `Yes`.

## Environment Or Dependency Notes

- First use of this worktree needed `pnpm install --frozen-lockfile`, `pnpm prepare:shared`, `prisma generate` and, for the web, `nuxi prepare` (IMP-00 to IMP-02).
- The machine's load stayed between 30 and 65 (other agents' runs) during this round. Every check ran with one worker; the build and typecheck ran under `nice`.
- Untracked SDK `dist/` folders are left as they were.

## Checks Run

Evidence folder: `tickets/in-progress/context-files-any-type-101/evidence/implementation/`. macOS 26 (Darwin 25.5), Node v22.23.1.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-00..02 | `pnpm install --frozen-lockfile`; `pnpm prepare:shared`; `pnpm exec nuxi prepare` (web) | base `adc0cb64d8` | local | setup | — | Pass | `IMP-00-install.log`, `IMP-01-prepare-shared.log`, `IMP-02-nuxi-prepare.log` | exit 0 |
| IMP-03 | Red first: `git stash push -- autobyteus-server-ts/src`, then `pnpm exec vitest run --maxWorkers=1 tests/integration/api/rest/context-files.integration.test.ts tests/unit/projects/project-task-context-store.test.ts tests/unit/projects/project-task-local-context-files.test.ts`, then `git stash pop` | the new specs on the base source (`adc0cb64d8` src) | local | upload policy, writer, routes, Task store (base) | AC-001 | Fail as expected | `IMP-03-red-first-base-src.log` | `Tests  13 failed \| 39 passed (52)`: the AC-001 cases and the AC-002 svg/zip/log serving cases (on the base those uploads are refused, so nothing is served) |
| IMP-04 | the same three files on the change | `a633ebc826` tree | local | as above (changed) | AC-001, AC-002 | Pass | `IMP-04-ac001-after.log` | `Tests  52 passed (52)` |
| IMP-05 | `pnpm exec vitest run --maxWorkers=1` writer unit, `context-file-any-type-runtime-inputs`, `task-tool-runtime-parity`, `context-file-size-limits.integration`, `project-task-boundaries.e2e` | `a633ebc826` tree | local | writer, five runtime input builders + normalizer, tool texts, size-limit routes, Task route serving | AC-001..003, AC-005 | Pass | `IMP-05-server-touched-specs.log` | `Tests  57 passed (57)` |
| IMP-06 | web: `pnpm exec vitest run --maxWorkers=1` over 49 spec files (context-file utils, composer, upload store, Task draft/client, file explorer stores, UserMessage*, projects components, fileExplorer utils, phone viewer/download/attachment opening) | `a633ebc826` | local | SR-002/SR-003 web code, removed failure mapping | AC-004, AC-005 | Pass | `IMP-06-web-touched-specs.log` | `Tests  417 passed (417)` |
| IMP-07 | `nice -n 10 pnpm -C autobyteus-server-ts build` | `a633ebc826` | local | server typecheck + build + bootstrap smoke | all server | Pass | `IMP-07-server-build.log` | `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.` |
| IMP-08 | AC-006 probe: `env -i PATH="$PATH" HOME=/tmp TMPDIR=/tmp node evidence/implementation/ac006-built-server-probe.mjs <worktree> evidence/implementation/ac006` | `a633ebc826` (dist from IMP-07) | built server, explicit env allowlist, root `/tmp/imp101` (created and removed), scripted AGY CLI, no provider | chat upload/finalize/send; Task draft upload, save, `delegate_task` by task_id; the agent's raw input | AC-006, AC-001, AC-003 | Pass | `IMP-08-ac006-probe.log`, `ac006/ac006-probe.json`, `ac006/ac006-server.log` | `"result": "Pass"`; chat and Task `"equal": true`; Task `mimeType: "text/plain"`, stored `ctx_…__app.log`; `rootRemoved: true` |
| IMP-09 | `env -i PATH="$PATH" HOME=<mktemp> TMPDIR=/tmp pnpm -C autobyteus-server-ts exec vitest run tests/e2e/context-files/context-file-size-limits-built-server.e2e.test.ts --no-watch` | `a633ebc826` | built server (test bootstrap) | BS-05 any type on the built server, plus the 673 cases | AC-001 | Pass | `IMP-09-built-server-e2e.log` | `Tests  8 passed \| 3 skipped (11)` (BS-10, BS-11, BS-13 are gated) |
| IMP-10 | `nice -n 10 pnpm typecheck` (web) | `a633ebc826` | local | web, Electron main, build scripts, cross-package tests | all web | Pass | `IMP-10-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-11 | server: `pnpm exec vitest run --maxWorkers=1 tests/unit/context-files tests/unit/projects tests/unit/agent-execution/input tests/unit/agent-tools/project-tasks` + three context-file REST integration files | `a633ebc826` | local | the touched server areas | AC-001..003, AC-005, REQ-007 | Pass | `IMP-11-server-area-specs.log` | `Tests  655 passed (655)` |
| IMP-12 | AC-004 rendered probe (see the Frontend section) | `a633ebc826` | built server + `nuxt dev`, explicit envs, root `/tmp/imp101-ui`, headless Chrome | composer items, message chips, `openAttachment` viewer/download, `_loadContextFileText`, `contextFileDownload` | AC-004 | Pass | `IMP-12-ac004-rendered.log`, `ac004/` | `UI-01: Pass`, `UI-02: Pass`, `UI-03: Pass`, `AC-004 rendered Pass; cleanup {"rootRemoved":true,"processesStopped":true}`; `browserErrors: []` |

- Base merged this round: `No`.
- Not run, and why:
  - the full server `test:unit` and the full web suite (left to API/E2E; the touched areas ran in IMP-06 and IMP-11);
  - the phone shell probe (`test:e2e:mobile-shell`) and the Electron desktop window (see the Frontend section);
  - live provider runs (not needed: every runtime's input is pinned by IMP-05, and the end-to-end path by IMP-08 with the scripted CLI).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the chat composer's attached items, a sent message's attachment chips and opening them (viewer or download), the phone file viewer's Download.
- References: design-spec SR-002 and SR-003; requirements AC-004, REQ-005.
- Design system and adjacent surfaces reviewed: the composer list (icon from `getContextAttachmentIcon` + name), message chips, `TaskContextFiles.vue` (its existing download is the pattern SR-002 reuses), `MobileFileViewer.vue`.
- Surface used: TESTING.md § Browser probes. A probe-owned built server and `nuxt dev`, both with explicit environments, and headless Chrome with the probe's owner credential (`ac004-rendered-probe.mjs`).
- States, layouts and interactions inspected: at 1440 px and at 390 px (the same selected page, narrowed):
  - UI-01, the composer: `app.log`, `x.zip` and `x.patch`, picked through the composer's file input, uploaded with no refusal line; each item shows a file icon and its name (`UI-01-composer-items-1440.png`). Opening `x.patch` shows its diff text in the in-app viewer (`UI-01-patch-in-viewer-1440.png`). Opening `x.zip` downloads `x.zip` with the sent bytes.
  - UI-02, a sent message: chips `app.log`, `x.patch` and `x.zip` (`UI-02-message-chips-1440.png`). Opening `app.log` shows its text in the viewer, read with the window's credential (`UI-02-app-log-in-viewer-1440.png`). Opening `x.zip` downloads `x.zip`, and its content never shows in a viewer.
  - UI-03, at 390 px: the chips wrap and stay readable; the composer items stay usable; `x.zip` downloads (`UI-03-message-chips-390.png`).
  - The run shows "Error": that comes from the scripted CLI case the probe uses (`runtime_error`), not from this change.
- Issues found and corrected: none in the rendered pages. One polish gap is recorded, not fixed: the viewer tab shows the stored name (`ctx_5886…`), not `app.log`. Images opened from chat already showed it that way; it needs a display name on the open-file state, outside the design (FU-002 in `follow-ups.md`). Earlier, specs caught two old expectations (a viewer call without the access intent, and `payload.bin` going to `window.open`); both specs were updated to the SR-002 rule.
- Remaining unverified states or limitations:
  - The phone route (`/mobile`, paired phone) and the Android and iOS apps were not rendered. The phone rules are pinned by `MobileFileViewer.spec.ts` (browser: Download for zip, tar.gz, exe, bin; app shell: none for zip and exe, kept for PDF and PNG) and `useMobileFileDownload.spec.ts`. API/E2E's phone shell probe can cover the rendered phone viewer.
  - The Electron desktop window was not launched. The web code is the same; a download in the window goes to Electron's default save dialog, as the Task list's does today.

## Self-Review (direct route)

- Re-read the diff against the design and SR-002/SR-003: one type owner; no type refusal left (searched: `allowedMimeTypes` remains only in `/upload-file`, out of scope; the `unsupported-type` key that remains belongs to the file explorer's local-file feature).
- The viewer's async text load re-finds the reactive open-file state after `await`, as `_loadNodeFile` does, and is keyed to the `context-file` intent, so workspace files and other external URLs are unchanged.
- The download helper uses the window's credential (`fetchAuthorizedResourceBlob`), never a URL with a key.
- The phone app shell is decided by `getShellBridge()`, the one existing signal.
- No compatibility branches; the removed failure code maps to 'other' only because an older node could still send it (no special text).

## Downstream Coverage Hints / Suggested Scenarios

- The founder's case on the phone: attach `app.log` from the phone (browser and app). Expect it to attach and send, and the agent's input to carry its path. MSP-53's shape with a `.log`.
- The phone viewer for an attached `.zip`: in a phone browser, "can't be shown" with a working Download; in the app shell, no Download button.
- A Task with an agent's `context_files` of `.patch`, `.zip` and an extensionless file (the `create_task`/`update_task` tools).
- Opening a `.log`/`.patch` chip on the desktop window (Electron) to confirm the in-app viewer, and a `.zip` to confirm the save dialog.
- A live runtime (one cheap model) with `app.log` attached, if API/E2E wants a provider-backed run; IMP-08 used the scripted CLI.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Executable validation of AC-001 to AC-006 at the API/E2E level, including the phone surfaces and the desktop window, which this round did not render.
