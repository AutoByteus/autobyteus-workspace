# Requirements Document

## Document Status

- Status: `Approved`. SR-001. Requested by `/project_task_manager`, Task autobyteus-101.
- The direction is the founder's own (2026-12-08): "support any types … just give them the path". Approved by the Solution Designer within it, with the user informed.

## Plain-words behavior

- You can attach **any file** as a context file: in chat (desktop and phone) and to a Project Task (the app, and an agent's `context_files`). There is no type list and no size limit.
- **Images** go to the agent as images where the runtime takes them, as today. **Every other file** goes to the agent as its path, on every runtime. The agent reads it as it likes.
- **In the app:** images, PDFs and text still preview. Any other file shows an icon with its name and can be opened or downloaded, never previewed or run.
- **A refusal says why.** The remaining reasons:
  - the file is missing or can't be read (an agent's path);
  - the disk is full;
  - the upload failed or was incomplete.

## Scope Guardrail

- **In scope:** the context-file type checks (chat upload, the Task draft upload, an agent's `context_files`), the stored name, each runtime's delivery of a non-image file, the web's display of a file without a preview, and the texts that name the old rule.
- **Out of scope:**
  - `/upload-file` (avatars and media) and its list;
  - previews for new types;
  - any size limit;
  - stored-data changes or a migration (files stored before keep their names);
  - a release (only on the founder's word).

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | No context-file path refuses a file for its type. Remove `allowedMimeTypes`, the writer's type check and `contextFileMimeTypeForPath`'s list. `UnsupportedContextFileTypeError` and the 415 `CONTEXT_FILE_TYPE_UNSUPPORTED` are no longer produced. The web's `unsupported_type` mapping and its text are removed, or left unreachable only if another product reads it |
| REQ-002 | A stored file keeps **its own extension** (sanitized, as the stem is). The type's extension is used only when the name has none. Its recorded type comes from the extension (`mime-types`), else the declared type, else `application/octet-stream`. The device's declared type never changes the name |
| REQ-003 | Serving is unchanged in its protections: `nosniff`; the chat route's sandbox CSP; the Task route's `inline` only for the four image types and `attachment` for everything else. A file of any type is served with its recorded type, or as `application/octet-stream` |
| REQ-004 | Every runtime (Claude, Codex, ACP, Antigravity, native) gives a non-image context file of any type to the agent as an absolute local path the agent can read. Where one doesn't (for example the native runtime with a `/rest/…` locator), fix it in its input owner |
| REQ-005 | The web shows a file without a preview with its type's icon (or the default icon) and its name. Opening it offers open or download (desktop: open with the system app, or reveal; browser and phone: download). It never shows a broken preview |
| REQ-006 | Every text that states the old rule says the new one: the `create_task` / `update_task` tool descriptions ("Same file types as the app" → "Any file type; no size limit"), and the docs that describe context files |
| REQ-007 | The remaining refusals name their reason: a missing or unreadable path names the path; disk full; incomplete bytes |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 002 | **Red first:** server specs fail on the base and pass after. Chat and Task uploads of `app.log` declared as `application/octet-stream`, `x.patch`, `x.diff`, `x.zip`, `x.tar.gz`, and a name without an extension are accepted. Stored names keep `.log`, `.patch`, `.diff`, `.zip` and `.gz`. An agent's `context_files` with a `.patch` path attaches | Spec logs |
| AC-002 | 003 | Serving specs: a `.html` and a `.svg` uploaded as context are not rendered inline at the app's origin (CSP or `attachment`, plus `nosniff`); a `.zip` is served as an attachment | Specs |
| AC-003 | 004 | Per runtime, a spec or probe of the input sent for a message with `app.log` and an image: the log appears as an absolute path that exists, and the image as today. The native runtime and Antigravity are included. Live runs only where cheap (Grok sparingly; one heavy run at a time) | Spec logs; one built-server probe |
| AC-004 | 005 | Web specs and one rendered check (desktop and phone width): `app.log`, `x.zip` and `x.patch` chips show icon and name. Opening `x.zip` offers download or open; no broken preview | Specs; screenshots |
| AC-005 | 006, 007 | The texts and docs diff; the refusal texts | Diff, specs |
| AC-006 | all | Built server, `env -i`, a synthetic data root: the founder's case end to end. Attach `app.log` in chat and to a Task through the API, then the agent's input carries its path | Probe log |
