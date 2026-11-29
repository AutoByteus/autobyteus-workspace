# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-003 (REQ-002 states how an owner returns to no limit; within the direction, user informed)
- Requested by: `/project_task_manager`, for the founder ("Remove this limitation completely", 2026-11-29)
- Approved by: Solution Designer within the direction; the founder is told the meaning in one line before the build (2026-11-29, this conversation).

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

## Requirements

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-001 | Under the default settings no context file is refused for its size: documents, images, audio and video, on desktop and phone | Founder ("completely"); DEC-001 |
| REQ-002 | The two settings stay, now without a default. When unset or **saved empty**, there is no limit. When set to a valid whole number of MiB in the existing range, it limits as today. An owner returns a node to no limit by clearing the field and saving, with no restart. An invalid stored value is ignored (no limit) and logged once. Stored values are kept; no migration | Task; DEC-001; DEC-004 |
| REQ-003 | The node's published limits say "no limit" as `null`. Every client skips its pre-check for a null limit and never reads it as 0 or NaN | Task |
| REQ-004 | When an owner has set a limit, its refusal names the limit and where to change it: "over the 25 MB limit set on this node (Settings → Server Settings)" (localized) | Task |
| REQ-005 | A full disk answers clearly (`507 CONTEXT_FILE_DISK_FULL`, localized: "The node has no free disk space for this file") and leaves no partial file. This holds for composer and Project Task uploads alike | Task; DEC-002 |
| REQ-006 | Docs, GLOSSARY and the settings text describe "no limit unless an owner sets one" | Task |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | Default settings, a real built node: a synthesized 600 MiB `.pptx`-typed file and a 3 GiB video attach from the desktop and from the phone page (the phone through its credential, as the phone does), with no size error. The node's memory stays flat (streamed) | Built-server E2E; phone probe |
| AC-002 | 002 | `AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB=100`: 99 MiB is accepted, 101 MiB refused. Saved empty again: no limit, with no restart | Route spec; E2E |
| AC-003 | 003 | `size-limits` returns `null` for an unset limit; the web pre-check passes any size; a set limit pre-checks as today | Server and web specs |
| AC-004 | 004 | The refusal text names the limit and "Settings → Server Settings" (en, zh-CN) | Web spec |
| AC-005 | 005 | ENOSPC during an upload (a test double for the write stream, or a small full filesystem) gives 507 `CONTEXT_FILE_DISK_FULL`, no file left, and the localized message | Server spec; web spec |
| AC-006 | 006 | `autobyteus-web/docs/settings.md`, `FILE_RENDERING_AND_MEDIA_PIPELINE.md` and `GLOSSARY.md` "Context Files" say so | Doc check |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What "completely" means | The 25 MiB default's reasons no longer hold: inline guards keep large media out of model requests, documents always go by path, Memory Sync batches by size, and uploads stream. The phone cannot change a setting, so any default cap blocks him again at some size. **No default cap on any context file, audio and video included** (a 2 GiB video cap beside unlimited documents would be an arbitrary half-measure). The owner keeps both settings | Solution Designer (within "completely"); founder told in one line | Decided |
| DEC-002 | The real bound | Disk space. A full disk today answers with raw text. **A clear 507 code and localized message**; partial files are already removed | Solution Designer | Decided |
| DEC-004 | How an owner returns to "no limit" (implementation's Requirement Gap) | The two keys are predefined: they cannot be removed, and an empty save was refused, so a set limit was permanent. **An empty value saves as "no limit"** (the normalizers accept blank). Validation and the description stay; no change to the shared settings service. Rejected: making predefined rows deletable (it drops their metadata; a shared-service change) and leaving it to `.env` | Solution Designer | Decided |
| DEC-003 | The received-file limit (587) | Another node writing into this one is a different trust direction, and the founder's case does not touch it. **Unchanged** | Solution Designer | Decided |
