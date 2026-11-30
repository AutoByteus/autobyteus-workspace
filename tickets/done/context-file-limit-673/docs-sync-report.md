# Docs Sync Report — autobyteus-673 (context-file-limit-673)

## Scope

- Ticket: `context-file-limit-673` (Project Task `autobyteus-673`, requested by `/project_task_manager` for the founder, who was refused a `.pptx` on his phone: "Remove this limitation completely"; then, in his own words, SR-004: "In general I don't need this limitation"). A context file has **no size limit**, on desktop and phone, composer and Project Task uploads and the Project Task tools' local copies (REQ-001); there is no size setting (REQ-002); no client reads or pre-checks a size and the node publishes none (REQ-003); a full disk answers `507 CONTEXT_FILE_DISK_FULL`, localized, with no partial file, on both upload routes (REQ-005); the docs and tool texts say so (REQ-006).
- Trigger: CRR-004 `Pass` (test-code review) and CRR-005 `Pass` (the Local Fix); API-REV-002 `Pass` (96 %). Source reviews CRR-001 `Pass`, CRR-002 `Fail` (CR-001: a full disk on the Project Task upload answered 400), CRR-003 `Pass`; architecture review ARCH-REV-001 `Fail` (AR-001), ARCH-REV-002 `Pass`. `task_size` `Medium`, `architectural_risk` `High`, route `Code Review` (reviewed).
- Bootstrap base reference: `origin/personal` `8625dd2787`.
- Integrated base reference used for docs sync: `origin/personal` `8625dd2787` (the base has not moved; no merge was needed).
- Post-integration verification reference: `evidence/delivery/` on the ticket branch; the release/deployment report lists it.

## Why Docs Were Updated

- Summary: the ticket wrote the change itself (GLOSSARY "Context-file size", the server's `FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-size`, `projects.md`, `agent_tools_mcp_server.md`; the web's `chat.md`, `projects.md`, `settings.md`, `agent_execution_architecture.md`; design case 21). Delivery's review of the branch against the code found those accurate: the two upload routes and their paths, `CONTEXT_FILE_MULTIPART_FILE_SIZE = Infinity` passed by both routes (`context-files.ts` line 96, `project-task-context-files.ts` line 39), `/upload-file` keeping its own 25 MiB (`upload-file.ts`), the native runtime's inline cap of 25 MiB (`INLINE_MEDIA_MAX_BYTES`), the `415` / `507` codes and envelopes, and the removed route (404). **Delivery's own doc change is one rule in `TESTING.md`** (below).
- Why this should live in long-lived project docs: a later change to the upload routes must keep the explicit multipart cap (an omitted key is the plugin's 1 MiB, AR-001), and a later reader must know that the node's disk, not a setting, is the bound.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; rule 9 (no compatibility between versions: a clean cut), rule 11 (tests follow the code) | No change | The ticket applies them: the settings, the 413 path, the pre-check and the route are removed, not deprecated; stored values are kept, with no migration; the stale e2e case was deleted, not kept |
| `TESTING.md` | Test layers; "Choosing the path"; the gated suites' convention (the gate and command live in the file header) | **Updated by delivery** | One row: a behavior removed or replaced (a limit, a refusal, a status or error code, a default, a route, a pinned field shape) leaves tests that assert it in layers nobody ran; find them by what they assert and run the whole folders. This is the second ticket in a row where the unit and web suites passed and a stale `test:integration` (autobyteus-669) and `tests/e2e` (this ticket) case failed at delivery. Committed on its own as `docs(testing)` |
| `RELEASE.md` | Finalization and release rules | No change | Read from the branch; unchanged by the ticket |
| `GLOSSARY.md` ("Context Files") | The terms | Updated in the ticket (kept) | "Context-file size" replaces the audio/video limit, the other-file limit and the size-limits terms |
| `autobyteus-server-ts/docs/FILE_RENDERING_AND_MEDIA_PIPELINE.md` | The upload flow and its limits | Updated in the ticket (kept) | New section "Context-file size" (anchor `#context-file-size`): no limit, the disk is the bound, the explicit multipart limit and why, the refusals, the writer's drain |
| `autobyteus-server-ts/docs/modules/projects.md`, `agent_tools_mcp_server.md` | The Project Task upload route and the tools' `context_files` | Updated in the ticket (kept) | 415 / 507, "no size limit" |
| `autobyteus-web/docs/chat.md`, `projects.md`, `agent_execution_architecture.md` | The composer, the Task editor and the pick sequence | Updated in the ticket (kept) | no pre-check and no limits read; `ContextFileUploadFailure` reasons (unsupported type, disk full, interrupted, other) |
| `autobyteus-web/docs/settings.md` | The server settings | Updated in the ticket (kept) | The "Context File Size Limits" section is removed |
| `docs/design-cases.md` | Design cases | Updated in the ticket (kept) | Case 21 (a premise checked on a stand-in) gains a bullet: an omitted `fileSize` is not "unbounded", the multipart plugin keeps its 1 MiB default (AR-001) |
| `autobyteus-server-ts/docs/features/memory_sync.md` (line 253) | It says the staged-file change "must be released before or with `autobyteus-workspace-6` (2 GiB context-file uploads)" | No change | A release-order note about an earlier ticket, true as history; it describes no limit this node enforces |
| `autobyteus-server-ts/docs/features/remote_access.md`, `autobyteus-web/docs/remote_access.md` | The phone's context-file uploads and routes | No change | They name context files as a route family and no limit; the removed route was not listed |
| `.github/release-notes/release-notes.md`, `GLOSSARY.md` "Received Files" | The received-file limit (587) | No change | Another limit, unchanged (DEC-003) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Rule | One row in "Choosing the path": a behavior removed or replaced → search every layer's tests by what they assert, rewrite or delete them, run the whole folders those files sit in | DR-001: `project-task-boundaries.e2e.test.ts` CTX-E2E-002 listed a 25 MiB refusal; implementation's checks and API/E2E's cases ran unit, integration, built-server e2e and web, not the `projects` e2e folder |

All statements were checked against the code on the branch: the route files, `context-file-upload-policy.ts`, `upload-file.ts`, `media-input-sanitizer.ts`, `build-studio-server.ts`'s comment, the Task editor screenshot (the 507 line) and API/E2E's probe results (`sizeLimitsRoute 404`, the old keys stored as removable rows, 600 MiB and 3 GiB stored whole).

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The disk is the bound | An upload shares the node's disk with the node's own data; a full disk is a 507 with nothing left behind | `design-spec.md` S-3, S-4; `requirements-doc.md` DEC-002 | `FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-size`, GLOSSARY |
| The explicit multipart limit | A route must pass `CONTEXT_FILE_MULTIPART_FILE_SIZE`; the plugin registered without options caps each file at the body limit (1 MiB) | ARCH-REV-001 AR-001 | `FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-size`, `docs/design-cases.md` case 21 |
| Old keys are ordinary rows | A stored `AUTOBYTEUS_CONTEXT_FILE_*_MAX_MB` is an ignored custom setting, removable in Settings; no migration | DEC-005 | `FILE_RENDERING_AND_MEDIA_PIPELINE.md#context-file-size` |
| Stale tests of removed behavior | Find them by what they assert, in every layer | DR-001 | `TESTING.md` |

## Discrepancies Recorded In The Ticket's Reports

- `api-e2e-test-review-report.md` and the DR-001 handoff cite "TESTING.md rule 11" for the rule that removed behavior's tests are removed, not loosened. It is `DESIGN.md` rule 11 ("Tests follow the code; they never hold it back"). Delivery's own DR-001 record carried the same slip and was corrected. The ticket's reports are archived as written.

## Final Result

- Result: `Updated` (one long-lived doc, `TESTING.md`); the ticket's own doc edits were checked and kept.
- Follow-up needed: `None` for docs.
