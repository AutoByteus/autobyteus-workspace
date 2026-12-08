# Design Spec

## Task Size And Architectural Risk

- `task_size`: **Medium**: server policy, writer, store and tool texts; per-runtime checks across five runtimes; web display.
- `architectural_risk`: **Low**: the rule is removed and none added; serving protections are kept; no stored-data, contract or protocol change. **Stop and send a Design Impact** if a runtime needs more than a local fix to get a path.
- Route: **direct**.

## Design

1. **One owner of the rule:** `context-files/domain/context-file-upload-policy.ts`.
   - Delete `allowedMimeTypes`.
   - `contextFileMimeTypeForPath(path)` becomes `contextFileMimeType(nameOrPath, declared?)`: `mime-types` lookup by extension, else a non-empty declared type, else `application/octet-stream`. It never returns null.
   - `buildStoredFilename` takes the name's own extension first (sanitized to `[a-z0-9]`, capped at 16 characters), then the type's extension.
2. **The writer** (`context-file-upload-writer.ts`): remove the type check. Remove `UnsupportedContextFileTypeError` and its 415 branches in both routes.
3. **Task context from an agent** (`project-task-context-store.ts`): remove the type refusal. Keep the missing, unreadable and incomplete errors, each naming the path.
4. **The upload services** record the type from rule 1, not the device's declared type alone.
5. **Serving:** no change in code. Add the AC-002 specs, so the protections the list never gave are pinned down.
6. **Runtimes** (REQ-004): one spec per runtime input builder with an UNKNOWN-type file (`app.log`) and an image. For the native runtime, trace the locator from the server's input normalizer to `buildLLMUserMessage`. If a `/rest/…` locator reaches it unresolved, resolve it to the stored absolute path at the server's input owner (`agent-run-provider-input-normalizer.ts`), the same way the other backends get theirs. Don't add a second resolver.
7. **Web:**
   - remove the `unsupported_type` failure and its texts (en, zh-CN);
   - check that the chip and the Task context list show icon and name for any type;
   - "open" on a non-previewable type: the desktop uses the existing open or reveal action; the browser and phone download it (the Task route already sends `attachment`).
   - Find the one place that decides "previewable" (`contextAttachmentPresentation.ts`) and make the fallback explicit, with no preview attempt.
8. **Texts:** the two tool descriptions and their `context_files` parameter texts, the context-file docs (`autobyteus-server-ts/docs/modules/…`, `autobyteus-web/docs/…`, wherever "accepted types" is stated), and the release-note line: "You can now attach any kind of file, such as logs, patches and archives; agents get it by its path."

## Change Scope

- **Changed:** `context-files/domain/*`, `context-files/services/*`, `api/rest/context-files.ts` and `project-task-context-files.ts` (the 415 branches), `projects/context/project-task-context-store.ts`, `agent-tools/project-tasks/project-task-tool-contract.ts`, the runtime input owner (if needed), the web context-file utils, components and texts, docs, specs.
- **Not changed:** `/upload-file`, serving headers, stored files, contracts, project rule files.

## SR-002: how "open" works for a file the app cannot preview (implementation's question, 2026-12-08)

The facts, from implementation's reading:
- On the desktop, every uploaded chat file except an image goes to `window.open`, which the shell window denies. A PDF, `.log` or `.zip` does nothing.
- On the phone, the viewer's Download action covers only PDF and images.
- The Task context list already downloads any type.

Decision (no new IPC: an open-with-system-app action would be new scope and would work only on the local node):
1. **Chat, desktop and browser** (`contextAttachmentPresentation.openAttachment`), one rule on both surfaces:
   - a file the app's viewer can show (its `fileTypePolicy`: image, PDF, text, including `.log` and `.patch`) opens **in the in-app file viewer**, the path images already take. This also fixes the dead click on the desktop for a PDF or `.log`;
   - any other file (`Unsupported`: `.zip`, `.tar.gz`, no extension, and so on) **downloads** as the Task list does: a fetch with the window's credential, an object URL, and `a[download]=displayName`. On the desktop that is Electron's save dialog.
2. **Phone:** the viewer's Download extends to any type, with `application/octet-stream` when the name gives no type. "This file can't be shown on the phone" then comes with Download.
3. **Specs** for both rules. Add one rendered check per surface (desktop, browser and phone width) to AC-004.

## SR-003: the phone apps' Download (implementation's question, 2026-12-08)

- **Fact:** in the Android and iOS apps, Download goes through the shell bridge's `saveFile`, which accepts only PDF and images (`ShellBridge.kt` `SAVE_FILE_EXTENSIONS`, `ShellFileSaver.swift` `allowed`). A `.zip` would be ignored silently. Widening that needs native changes and an app release, which this ticket can't ship.
- **Decision (b):**
  - **In a phone browser,** Download works for any type: `downloadMimeTypeOf` allows any type, with `application/octet-stream` as the fallback.
  - **In the phone apps,** a type the bridge refuses shows "This file can't be shown on the phone." with **no** Download button; PDF and images keep it. Never show a button that does nothing.
  - **Uploading any type** from the apps (the founder's case) is unaffected and in scope. Only saving a non-PDF, non-image file back onto the phone is left out.
- **Follow-up FU-001 (not urgent):** widen both apps' `saveFile` to any plain file name, with `application/octet-stream` for unknown types. That needs native tests and an app release.
