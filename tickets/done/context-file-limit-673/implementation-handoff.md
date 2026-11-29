# Implementation Handoff — context-file-limit-673 (autobyteus-673)

## Upstream Package

Paths are relative to the ticket folder `<worktree>/tickets/in-progress/context-file-limit-673`.

- Requirements: `requirements-doc.md`, approved, SR-003 (REQ-001…006, AC-001…006, DEC-001…004).
- Investigation: `investigation-notes.md`. Design: `design-spec.md` (S-1…S-6, W-1…W-3, D-1). History:
  `solution-revision-record.md`. Follow-ups: `follow-ups.md` (FU-001, FU-002).
- Architecture review: `design-review-report.md` (ARCH-REV-002, Pass) and `architecture-review-revision-record.md`.
  These are the reviewer's files; they stay untracked and I left them alone.
- Worktree `<worktree>`, branch `codex/context-file-limit-673`, base `origin/personal` @ `8625dd2787`.

## Summary

**IR-003 (test code only, from delivery DR-001):** CTX-E2E-002 no longer expects the removed 25 MiB tool refusal; it
asserts that 25 MiB and 25 MiB + 1 are copied whole. Both E2E folders, run whole: 58 passed (IMP-005).

**Implementation Complete, IR-002.** This round is SR-004 (the founder: no size limit and no setting) plus Local Fix
CR-001 (CRR-002, from API/E2E F-1). Ready for code review of the whole SR-004 delta, as the reviewer asked; this is not
runtime acceptance or delivery. **IR-002 supersedes the IR-001 description below wherever they differ.** The sections
after this summary describe IR-001 (limits that an owner could set) and are kept for history.

**IR-002 in brief.** Evidence: `evidence/implementation/IMP-004-sr004-and-cr001.md`.
- **Removed:**
  - the two size settings (module and registrations);
  - `ContextFileSizeLimits`, `contextFileMaxBytesFor`, `contextFileUploadCapBytes`, `ContextFileTooLargeError` and both
    413s;
  - the tools' size checks;
  - `GET /rest/context-files/size-limits` (now 404);
  - the web limits module, both pre-checks, `readSizeLimits` and `sizeLimits`, the `too_large` reason and its message;
  - the demo's `size-limits` route;
  - the "Context File Size Limits" docs section.
- **Kept:**
  - `CONTEXT_FILE_MULTIPART_FILE_SIZE = Number.POSITIVE_INFINITY`, passed explicitly by both routes (AR-001);
  - the 507 with its drain and cleanup;
  - the composition comment;
  - the web `disk_full` reason and message.
- **Texts:**
  - the tools read "Same file types as the app; no size limit";
  - the docs and GLOSSARY read "no size limit; the node's free disk is the bound; a full disk answers 507";
  - a stored value of an old key is an ordinary removable custom setting.
- **CR-001:** `ProjectTaskContextStore.upload` re-throws `ContextFileDiskFullError`, so the Project Task route answers
  507 instead of 400 `TASK_CONTEXT_INVALID`. There is a new store spec over the real store with an ENOSPC write. BS-13
  and CF-016 are green.
- **Tests of the removed behavior were removed (rule 11).** These cases were added: AC-002 (either key set: still
  accepted; not predefined) and AC-003 (404; nothing requests the route).
- **Validation:**
  - red against `7d1dc4bd50`: server 28 and web 22 cases fail there;
  - server unit 9292 passed; whole integration 532; built-server E2E 11 of 11 with both gates; web nuxt 6384;
    electron 543;
  - guards, audit, contract-dist and the demo coverage check pass;
  - phone MSP-53/55/122 and desktop CF-013/014/016 pass.
- **For API/E2E:**
  - CF-015 (theirs) still asserts null `size-limits` and needs that line changed;
  - MSP-123's set-limit half, as they said.
- **Classification:** SR-004 is Medium / Low. CR-001 came from the code reviewer, who asked that the next code review
  cover SR-004's whole delta, so this goes to `/code_reviewer`.

A context file has no size limit unless the node's owner sets one, on the desktop and the phone:
- the published limits say so with `null`;
- a set limit refuses as before, and the refusal names the limit and "Settings → Server Settings";
- saving a setting empty returns to no limit;
- a full disk answers 507 `CONTEXT_FILE_DISK_FULL` and leaves nothing.

| Commit | What |
| --- | --- |
| `4d18558ce1` | Server S-1…S-6, web W-1…W-3, the specs, the built-server E2E, the phone case MSP-122, and the desktop probe's CF-013/CF-014 updates |
| `bb2c369118` | Docs (D-1) |
| `ecc62f90a2` | This handoff, the record and the evidence |

Revision: IR-001 in `implementation-revision-record.md`.

## Routing

- `task_size`: Medium; `architectural_risk`: High, unchanged.
- Next: `/code_reviewer`.
- The Requirement Gap I raised (no way back to "no limit") was decided as SR-003 DEC-004 and is implemented.
- The escalation trigger did not fire. No layer with its own body cap was found on the phone path: MSP-122 sends 3 GiB
  through the paired phone's origin. On the Docker path, the node is the same composition.

## What Was Built (by design item)

| D | Files | What it does |
| --- | --- | --- |
| S-1 | `config/context-file-size-limit-settings.ts` | `defaultMb` is gone. A limit is `null` when the setting is unset or blank, or when its stored value is invalid; an invalid value is logged once per distinct key and value (`console.warn`). **DEC-004:** the persistence normalizers return `[true, ""]` for blank input, so saving empty means no limit; a non-blank value is validated as before |
| S-2 | `context-files/domain/context-file-upload-policy.ts` | `ContextFileSizeLimits` fields are `number \| null`; `contextFileMaxBytesFor` returns `number \| null`. `contextFileUploadCapBytes` returns `Number.POSITIVE_INFINITY` when either type has no limit, else the larger limit. Both routes already pass it explicitly as `request.file({ limits: { fileSize } })` |
| S-3 | `context-file-upload-writer.ts`, `context-file-upload-errors.ts` | A null limit counts nothing. New `ContextFileDiskFullError` and `isDiskFullError` (`ENOSPC`, `EDQUOT`). On a full disk the writer drains the rest of the upload and removes the partial file before it throws; see Deviations 1 |
| S-4 | `api/rest/context-files.ts`, `api/rest/project-task-context-files.ts` | `size-limits` publishes the nulls. `ContextFileDiskFullError` gives `507 {code: "CONTEXT_FILE_DISK_FULL", detail}` on the composer route and `507 {error: {code, message}}` on the Project Task route |
| S-5 | `projects/context/project-task-context-store.ts` | One `checkSize` checks only a set limit. Its text is "is larger than the N MiB limit set on this node for its file type (Settings → Server Settings)." |
| S-6 | `compositions/build-studio-server.ts` | The comment now says that the plugin's own file limit is the app's body limit, 1 MiB, and that each multipart route passes its own `fileSize`: Infinity for no cap on the context-file routes, 25 MiB on the avatar route |
| W-1 | `utils/contextFiles/contextFileSizeLimits.ts`, `contextFileUploadFailure.ts`, `contextFileFailureMessage.ts`, `composables/useContextAttachmentComposer.ts`, `composables/projects/useProjectTaskDraft.ts`, `services/projects/projectTaskContextClient.ts`, en/zh-CN `agentInput.generated.ts` | Limits are nullable. A missing field, 0, NaN or Infinity is still malformed, so nothing is ever read as 0 or NaN. A null limit skips the pre-check in both composers. New reason `disk_full`, from 507 `CONTEXT_FILE_DISK_FULL`, in the shared mapping and in the Project Task client, which now passes 507 to it. The size line names the limit and "Settings → Server Settings"; there is a new disk-full line (en, zh-CN) |
| W-2 | `demo/rest/contextFiles.ts` | The demo node publishes `null` for both and refuses nothing for size |
| W-3 | `services/server-settings-service.ts` | Both descriptions: "… Leave empty for no limit; an invalid value means no limit. Applies to the next upload. Allowed range …". English only, as SR-003 decided (FU-002) |
| D-1 | `autobyteus-web/docs/settings.md`, `autobyteus-web/docs/chat.md`, `autobyteus-server-ts/docs/FILE_RENDERING_AND_MEDIA_PIPELINE.md`, `autobyteus-server-ts/docs/modules/projects.md`, `GLOSSARY.md` "Context Files" | The documents say "no limit unless an owner sets one" and that saving empty returns to it. They cover the 507 and the shared-disk note (N-1): with no cap an upload shares the node's disk with its own data. The plugin-cap rule (S-6) is documented. `chat.md` and `projects.md` stated the old defaults too, so they are updated as well |

The avatar route (`upload-file.ts`) is unchanged: its integration test and BS-07 still refuse above 25 MiB.

## Deviations And Implementation Choices

1. **A full disk drains the upload instead of breaking it.** The design said only "the partial file removed as today".
   With a plain pipeline, the write error destroyed the multipart stream, so the rest of the request was never read and
   the 507 never reached the client: the integration case hung until its timeout. The writer now does what it already did
   for an over-limit file. It records the disk-full error, reads the rest of the upload and discards it, removes the
   partial file, and throws `ContextFileDiskFullError`, so the keep-alive connection stays usable. The unit case asserts
   the drain (`readableEnded`, no stream error). BS-11 shows it on a real full disk, where the node then accepts a small
   file.
2. **AC-005 on a real disk, not only a double.** Besides the write-stream double (unit and integration), BS-11 mounts a
   64 MiB disk image as the node's data folder. It is macOS only and gated (`RUN_DISK_FULL_CONTEXT_FILE_E2E=1`).
3. **The phone probe is a new case in the existing module.** MSP-122 is in `mobile-context-file-size-cases.mjs`, beside
   MSP-53…55. Those cases' "restore the defaults" now saves both settings empty.

## Validation

- **IMP-001 (red on the base):**
  - server: 29 of the new and changed cases fail on the base;
  - web: 16 fail on the base;
  - with `request.file()` called without `limits`, the 2 MiB and 40 MiB default-settings cases fail. That proves the
    spec guards AR-001.
- **IMP-002 (checks):**
  - server typecheck and web typecheck: production 0 errors, tests at baseline;
  - server unit: 9315 passed; server integration (whole): 539 passed;
  - web nuxt: 6405 passed, exit 0;
  - web electron: 542 of 543. `PortOwnerInspectorFaults` (FU-001) failed at a load of 142 and passes alone;
  - guards, the literal audit and `check:contract-dist` pass.
- **IMP-003 (E2E and probes):**
  - built server: 11 of 11, including 600 MiB and 3 GiB with flat RSS, and the real full disk;
  - phone: MSP-53…55 and MSP-122 pass. The phone attaches 600 MiB and 3 GiB through its credential, and the header
    carries the key, never the address;
  - desktop: CF-013 and CF-014 pass, including saving empty on the real Settings page.

## Notes For Review

- **The writer's sink.** `writeContextFileUpload` now writes through a small `Writable` in front of the file stream (the
  drain). Every other error still fails the pipeline as before, and `output.destroy()` runs on every failure path.
- **Settings outside the product.** An owner who set a value through the environment (`.env`) keeps it until they edit
  that file; the Settings page can save it empty.
- **Who now enforces a size limit.** With no limit, the node's free disk is the only bound (the design's accepted risk).
  The 24-hour cleanup of unsent drafts is unchanged.
