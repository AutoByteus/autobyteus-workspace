# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-004 (the founder's decision, 2026-11-29: "In general I don't need this limitation": no size limit at all, no owner setting)
- Requested by: `/project_task_manager`, for the founder ("Remove this limitation completely", 2026-11-29)
- Approved by: SR-001…SR-003 by the Solution Designer within the direction. **SR-004 by the founder in his own words** (2026-11-29, this conversation): "In general I don't need this limitation", in reply to the owner-settable limit and how to return to no limit.

## Scope Guardrail

- **In scope:** the size limit on context files (composer and Project Task uploads, the Project Task tools' local copies) on desktop and phone; what a full disk answers; the texts.
- **Out of scope:**
  - the received-file limit (587);
  - the avatar upload's limit;
  - `read_file` on huge files (FU-001);
  - the founder's running nodes (the PM's autobyteus-672);
  - any release.
- **Preserved:**
  - an owner can still set either limit (same keys, same ranges, applied to the next upload);
  - a node that stores a value keeps it;
  - allowed types;
  - streaming, cancel and cleanup;
  - the inline guards.

## Requirements (SR-004)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-001 | No context file is refused for its size: documents, images, audio and video, on desktop and phone, composer and Project Task uploads, and the Project Task tools' local copies | Founder ("completely"; "I don't need this limitation") |
| REQ-002 | **No size-limit setting.** `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB` and `AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB` are removed from the product: they are not registered, not read and not documented. A node that stores either keeps a row nothing reads; Settings lists it as an ordinary removable row, with no migration and no stored-data change. An environment variable of that name has no effect | Founder (SR-004); DEC-005 |
| REQ-003 | No client reads a size limit or pre-checks size. The node publishes none (the `size-limits` route is removed) | SR-004 |
| REQ-004 | (Withdrawn in SR-004: there is no limit to name) | — |
| REQ-005 | A full disk answers clearly (`507 CONTEXT_FILE_DISK_FULL`, localized: "The node has no free disk space for this file") and leaves no partial file, for composer and Project Task uploads | Task; DEC-002 |
| REQ-006 | Docs, GLOSSARY, the settings documentation and the agent tool texts describe "no size limit; the node's free disk is the bound" | Task |

## Acceptance Criteria (SR-004)

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | A real built node: a synthesized 600 MiB `.pptx`-typed file and a 3 GiB video attach from the desktop and from the phone page, with no size error; the node's memory stays flat | Built-server E2E; phone probe |
| AC-002 | 002 | With either key in the environment or the stored settings (for example 1), a 40 MiB file is still accepted. The keys are not in the predefined settings list | Server spec; E2E |
| AC-003 | 003 | No size pre-check in the web; `GET /rest/context-files/size-limits` no longer exists (404) and no client requests it | Web and server specs |
| AC-005 | 005 | ENOSPC during an upload gives 507 `CONTEXT_FILE_DISK_FULL`, no file left, and the localized message | Server spec (real full volume); web spec |
| AC-006 | 006 | The docs, GLOSSARY "Context Files" and the agent tools' texts say so | Doc check |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What "completely" means (superseded by DEC-005 for the owner setting) | The 25 MiB default's reasons no longer hold: inline guards keep large media out of model requests, documents always go by path, Memory Sync batches by size, and uploads stream. The phone cannot change a setting, so any default cap blocks him again at some size. **No default cap on any context file, audio and video included** (a 2 GiB video cap beside unlimited documents would be an arbitrary half-measure). The owner keeps both settings | Solution Designer (within "completely"); founder told in one line | Decided |
| DEC-002 | The real bound | Disk space. A full disk today answers with raw text. **A clear 507 code and localized message**; partial files are already removed | Solution Designer | Decided |
| DEC-004 | How an owner returns to "no limit" (implementation's Requirement Gap) | The two keys are predefined: they cannot be removed, and an empty save was refused, so a set limit was permanent. **An empty value saves as "no limit"** (the normalizers accept blank). Validation and the description stay; no change to the shared settings service. Rejected: making predefined rows deletable (it drops their metadata; a shared-service change) and leaving it to `.env` | Solution Designer | Decided |
| DEC-005 | Keep an owner setting? (SR-004) | The founder: "In general I don't need this limitation." **The settings, the 413 path, the size pre-check and the `size-limits` route are removed (clean cut, Principle 7).** DEC-004 is superseded. The upload routes keep passing an explicit unbounded multipart limit (AR-001's lesson: an omitted key is the plugin's 1 MiB) | The founder | Decided |
| DEC-003 | The received-file limit (587) | Another node writing into this one is a different trust direction, and the founder's case does not touch it. **Unchanged** | Solution Designer | Decided |
